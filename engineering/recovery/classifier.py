"""Failure classification and conservative backoff calculation for the recovery supervisor."""
from __future__ import annotations

import random
import re
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from engineering.harness.models import (
    FailureClass,
    NON_RETRYABLE_FAILURE_CLASSES,
    RETRYABLE_FAILURE_CLASSES,
)

RETRY_AFTER_SECONDS_RE = re.compile(r"retry[-_\s]?after[:=\s]+(\d+)", re.IGNORECASE)
RETRY_ISO_RE = re.compile(r"(20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))")


@dataclass
class ClassificationResult:
    failure_class: FailureClass
    retryable: bool
    retry_delay_seconds: float | None
    reason: str


def classify_failure(exit_code: int, stdout: str = "", stderr: str = "") -> FailureClass:
    combined = f"{stdout}\n{stderr}".lower()

    if any(k in combined for k in ("human approval", "requires approval", "authorization required", "manual approval")):
        return FailureClass.HUMAN_APPROVAL_REQUIRED
    if any(k in combined for k in ("401", "403", "unauthorized", "unauthenticated", "invalid credentials", "login required", "api key invalid")):
        return FailureClass.AUTHENTICATION_FAILURE
    if any(k in combined for k in ("quota exceeded", "usage limit", "exhausted", "daily limit", "credit balance", "resource_exhausted")):
        return FailureClass.EXHAUSTED_MODEL_QUOTA
    if any(k in combined for k in ("429", "rate limit", "rate_limit", "too many requests", "throttl")):
        return FailureClass.TEMPORARY_RATE_LIMIT
    if any(k in combined for k in ("connection refused", "econnreset", "timed out", "temporary failure in name resolution", "network is unreachable", "enotfound", "502 bad gateway", "503 service unavailable")):
        return FailureClass.NETWORK_FAILURE
    if any(k in combined for k in ("invalid configuration", "schema validation failed", "missing required config", "syntax error in config")):
        return FailureClass.PERMANENT_CONFIGURATION_FAILURE
    if any(k in combined for k in ("command not found", "no module named", "cannot find package", "dependency resolution failed")):
        return FailureClass.DEPENDENCY_FAILURE
    if any(k in combined for k in ("compilation failure", "build failed", "tsc exited", "vite build failed", "mvn build error")):
        return FailureClass.APPLICATION_BUILD_FAILURE
    if any(k in combined for k in ("assertionerror", "test failed", "tests failed", "failing tests", "playwright failed")):
        return FailureClass.TEST_FAILURE
    if exit_code != 0:
        return FailureClass.AGENT_FAILURE
    return FailureClass.AGENT_FAILURE


def parse_explicit_retry_seconds(text: str, now: datetime | None = None) -> float | None:
    now_dt = now or datetime.now(timezone.utc)
    m_sec = RETRY_AFTER_SECONDS_RE.search(text)
    if m_sec:
        return float(max(1, int(m_sec.group(1))))
    m_iso = RETRY_ISO_RE.search(text)
    if m_iso:
        raw = m_iso.group(1).replace("Z", "+00:00")
        try:
            target = datetime.fromisoformat(raw)
            delta = (target - now_dt).total_seconds()
            if delta > 0:
                return min(delta, 86400.0)
        except ValueError:
            pass
    return None


def compute_backoff_seconds(
    failure_class: FailureClass,
    attempt: int,
    *,
    raw_output: str = "",
    base_seconds: float = 30.0,
    max_seconds: float = 3600.0,
    rng: random.Random | None = None,
) -> float | None:
    if failure_class in NON_RETRYABLE_FAILURE_CLASSES:
        return None

    explicit = parse_explicit_retry_seconds(raw_output)
    if explicit is not None:
        return explicit

    r = rng or random.Random()
    if failure_class == FailureClass.EXHAUSTED_MODEL_QUOTA:
        base = max(base_seconds, 300.0)
    elif failure_class == FailureClass.TEMPORARY_RATE_LIMIT:
        base = max(base_seconds, 60.0)
    else:
        base = base_seconds

    exp_delay = min(max_seconds, base * (2 ** max(0, attempt)))
    jitter = r.uniform(0.0, min(60.0, exp_delay * 0.25))
    return round(exp_delay + jitter, 2)


def analyze_failure(
    exit_code: int,
    stdout: str = "",
    stderr: str = "",
    *,
    attempt: int = 0,
    rng: random.Random | None = None,
) -> ClassificationResult:
    fclass = classify_failure(exit_code, stdout, stderr)
    retryable = fclass in RETRYABLE_FAILURE_CLASSES
    delay = (
        compute_backoff_seconds(fclass, attempt, raw_output=f"{stdout}\n{stderr}", rng=rng)
        if retryable
        else None
    )
    return ClassificationResult(
        failure_class=fclass,
        retryable=retryable,
        retry_delay_seconds=delay,
        reason=(stderr.strip() or stdout.strip() or f"Process exited with code {exit_code}")[:300],
    )
