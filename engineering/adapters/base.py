"""Reusable base tool adapter recording structured execution telemetry to .mission/events.jsonl."""
from __future__ import annotations

import subprocess
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable

from engineering.harness.state_store import append_jsonl


@dataclass
class ToolExecutionResult:
    task_id: str
    agent_role: str
    operation: str
    start_ts: str
    end_ts: str
    exit_status: int
    output_location: str
    verification_result: str
    stdout: str = ""
    stderr: str = ""


class ToolAdapter:
    adapter_name: str = "generic"

    def __init__(self, repo_root: Path | None = None) -> None:
        self.repo_root = (repo_root or Path(__file__).resolve().parents[2]).resolve()
        self.events_path = self.repo_root / ".mission" / "events.jsonl"
        self.logs_dir = self.repo_root / ".mission" / "logs"
        self.logs_dir.mkdir(parents=True, exist_ok=True)

    def run(
        self,
        cmd: list[str],
        *,
        task_id: str = "SYSTEM",
        agent_role: str = "master-orchestrator",
        operation: str | None = None,
        cwd: Path | None = None,
        timeout: int = 300,
        verifier: Callable[[int, str, str], bool] | None = None,
    ) -> ToolExecutionResult:
        op_name = operation or f"{self.adapter_name}:{' '.join(cmd[:3])}"
        start_dt = datetime.now(timezone.utc)
        start_ts = start_dt.isoformat()
        safe_op = "".join(ch if ch.isalnum() or ch in "-_" else "_" for ch in op_name)[:64]
        log_file = self.logs_dir / f"{start_dt.strftime('%Y%m%dT%H%M%SZ')}_{safe_op}.log"

        try:
            proc = subprocess.run(
                cmd,
                cwd=str(cwd or self.repo_root),
                capture_output=True,
                text=True,
                timeout=timeout,
                check=False,
            )
            exit_status = proc.returncode
            stdout = proc.stdout or ""
            stderr = proc.stderr or ""
        except Exception as exc:
            exit_status = -1
            stdout = ""
            stderr = str(exc)

        end_ts = datetime.now(timezone.utc).isoformat()
        log_file.write_text(
            f"# CMD: {' '.join(cmd)}\n# EXIT: {exit_status}\n\n--- STDOUT ---\n{stdout}\n\n--- STDERR ---\n{stderr}\n",
            encoding="utf-8",
        )
        ok = verifier(exit_status, stdout, stderr) if verifier else (exit_status == 0)
        verification_result = "PASS" if ok else "FAIL"

        res = ToolExecutionResult(
            task_id=task_id,
            agent_role=agent_role,
            operation=op_name,
            start_ts=start_ts,
            end_ts=end_ts,
            exit_status=exit_status,
            output_location=str(log_file.relative_to(self.repo_root)),
            verification_result=verification_result,
            stdout=stdout,
            stderr=stderr,
        )
        event_record = asdict(res)
        event_record.pop("stdout", None)
        event_record.pop("stderr", None)
        event_record["event"] = "tool_adapter_execution"
        event_record["adapter"] = self.adapter_name
        append_jsonl(self.events_path, event_record)
        return res
