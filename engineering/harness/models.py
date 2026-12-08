"""Core data models and explicit task state machine for the ImmersiveMart harness."""
from __future__ import annotations

from dataclasses import asdict, dataclass, field
from enum import Enum
from typing import Any


class TaskState(str, Enum):
    PENDING = "PENDING"
    READY = "READY"
    IN_PROGRESS = "IN_PROGRESS"
    IMPLEMENTED = "IMPLEMENTED"
    TESTING = "TESTING"
    REVIEW = "REVIEW"
    REWORK = "REWORK"
    VERIFIED = "VERIFIED"
    COMPLETED = "COMPLETED"
    RETRY_SCHEDULED = "RETRY_SCHEDULED"
    BLOCKED = "BLOCKED"
    FAILED = "FAILED"


VALID_TRANSITIONS: dict[TaskState, set[TaskState]] = {
    TaskState.PENDING: {TaskState.READY, TaskState.BLOCKED, TaskState.FAILED},
    TaskState.READY: {TaskState.IN_PROGRESS, TaskState.BLOCKED, TaskState.RETRY_SCHEDULED},
    TaskState.IN_PROGRESS: {
        TaskState.IMPLEMENTED,
        TaskState.TESTING,
        TaskState.RETRY_SCHEDULED,
        TaskState.BLOCKED,
        TaskState.FAILED,
    },
    TaskState.IMPLEMENTED: {
        TaskState.TESTING,
        TaskState.REVIEW,
        TaskState.REWORK,
        TaskState.RETRY_SCHEDULED,
    },
    TaskState.TESTING: {
        TaskState.REVIEW,
        TaskState.VERIFIED,
        TaskState.REWORK,
        TaskState.RETRY_SCHEDULED,
        TaskState.FAILED,
    },
    TaskState.REVIEW: {
        TaskState.VERIFIED,
        TaskState.REWORK,
        TaskState.RETRY_SCHEDULED,
        TaskState.BLOCKED,
    },
    TaskState.REWORK: {
        TaskState.IN_PROGRESS,
        TaskState.IMPLEMENTED,
        TaskState.TESTING,
        TaskState.RETRY_SCHEDULED,
        TaskState.FAILED,
    },
    TaskState.VERIFIED: {TaskState.COMPLETED, TaskState.REWORK},
    TaskState.COMPLETED: set(),
    TaskState.RETRY_SCHEDULED: {TaskState.READY, TaskState.IN_PROGRESS, TaskState.BLOCKED, TaskState.FAILED},
    TaskState.BLOCKED: {TaskState.READY, TaskState.IN_PROGRESS, TaskState.FAILED},
    TaskState.FAILED: {TaskState.READY, TaskState.REWORK, TaskState.RETRY_SCHEDULED},
}


class FailureClass(str, Enum):
    TEMPORARY_RATE_LIMIT = "TEMPORARY_RATE_LIMIT"
    EXHAUSTED_MODEL_QUOTA = "EXHAUSTED_MODEL_QUOTA"
    AUTHENTICATION_FAILURE = "AUTHENTICATION_FAILURE"
    NETWORK_FAILURE = "NETWORK_FAILURE"
    DEPENDENCY_FAILURE = "DEPENDENCY_FAILURE"
    APPLICATION_BUILD_FAILURE = "APPLICATION_BUILD_FAILURE"
    TEST_FAILURE = "TEST_FAILURE"
    AGENT_FAILURE = "AGENT_FAILURE"
    PERMANENT_CONFIGURATION_FAILURE = "PERMANENT_CONFIGURATION_FAILURE"
    HUMAN_APPROVAL_REQUIRED = "HUMAN_APPROVAL_REQUIRED"


RETRYABLE_FAILURE_CLASSES: set[FailureClass] = {
    FailureClass.TEMPORARY_RATE_LIMIT,
    FailureClass.EXHAUSTED_MODEL_QUOTA,
    FailureClass.NETWORK_FAILURE,
    FailureClass.AGENT_FAILURE,
    FailureClass.TEST_FAILURE,
    FailureClass.APPLICATION_BUILD_FAILURE,
}


NON_RETRYABLE_FAILURE_CLASSES: set[FailureClass] = {
    FailureClass.AUTHENTICATION_FAILURE,
    FailureClass.PERMANENT_CONFIGURATION_FAILURE,
    FailureClass.HUMAN_APPROVAL_REQUIRED,
    FailureClass.DEPENDENCY_FAILURE,
}


@dataclass
class TaskRecord:
    task_id: str
    phase: int
    title: str
    agent: str
    dependencies: list[str] = field(default_factory=list)
    status: str = TaskState.PENDING.value
    acceptance_criteria: list[str] = field(default_factory=list)
    modified_files: list[str] = field(default_factory=list)
    test_results: str = "Not run"
    review_results: str = "Pending"
    git_commit: str | None = None
    remaining_issues: list[str] = field(default_factory=list)
    retry_count: int = 0
    last_failure_reason: str | None = None
    next_retry_at: str | None = None
    updated_at: str | None = None

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "TaskRecord":
        return cls(**data)
