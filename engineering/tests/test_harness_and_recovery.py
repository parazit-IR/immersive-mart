"""Automated verification tests for ImmersiveMart harness, state machine, hooks, and recovery supervisor."""
from __future__ import annotations

import json
import random
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from engineering.adapters.base import ToolAdapter
from engineering.harness.checkpoints import create_checkpoint, load_latest_checkpoint
from engineering.harness.models import FailureClass, TaskRecord, TaskState
from engineering.harness.recovery import reconcile_mission
from engineering.harness.state_store import MissionStateStore
from engineering.recovery.classifier import analyze_failure, classify_failure
from engineering.recovery.supervisor import FileLock, MissionSupervisor, SupervisorLockError


class HarnessAndRecoveryTests(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.root = Path(self._tmp.name)
        self.store = MissionStateStore(self.root)
        self.tasks = [
            TaskRecord(
                task_id="T-001",
                phase=0,
                title="Simulated smoke task",
                agent="frontend-engineer",
                dependencies=[],
                acceptance_criteria=["Artifact exists"],
            ),
            TaskRecord(
                task_id="T-002",
                phase=0,
                title="Dependent verification task",
                agent="qa-engineer",
                dependencies=["T-001"],
                acceptance_criteria=["Follow-up verified"],
            ),
        ]
        self.store.init_mission(self.tasks, overwrite=True)

    def tearDown(self) -> None:
        self._tmp.cleanup()

    def test_state_machine_enforces_verification_before_completion(self) -> None:
        # T-001 starts READY; T-002 starts PENDING
        tasks = {t.task_id: t for t in self.store.load_tasks()}
        self.assertEqual(tasks["T-001"].status, TaskState.READY.value)
        self.assertEqual(tasks["T-002"].status, TaskState.PENDING.value)

        self.store.transition_task("T-001", TaskState.IN_PROGRESS)
        with self.assertRaises(ValueError):
            self.store.transition_task("T-001", TaskState.COMPLETED)

        self.store.transition_task("T-001", TaskState.IMPLEMENTED)
        self.store.transition_task("T-001", TaskState.TESTING)
        self.store.transition_task("T-001", TaskState.REVIEW)
        self.store.transition_task("T-001", TaskState.VERIFIED, test_results="PASS", review_results="APPROVED")
        self.store.transition_task("T-001", TaskState.COMPLETED)

        # Dependency T-002 must automatically promote to READY
        tasks_after = {t.task_id: t for t in self.store.load_tasks()}
        self.assertEqual(tasks_after["T-002"].status, TaskState.READY.value)

    def test_simulated_interruption_checkpoint_and_recovery_without_duplication(self) -> None:
        # Start T-001, write partial artifact, checkpoint, simulate sudden crash
        self.store.transition_task("T-001", TaskState.IN_PROGRESS)
        partial_file = self.root / "partial_output.txt"
        partial_file.write_text("work-in-progress", encoding="utf-8")
        cp = create_checkpoint(self.store, reason="pre_crash", label="CP-SIM-1")
        self.assertEqual(cp["checkpoint_id"], "CP-SIM-1")

        # Re-open from fresh MissionStateStore instance (zero in-memory state)
        fresh_store = MissionStateStore(self.root)
        report = reconcile_mission(fresh_store)
        self.assertIn("T-001", report["interrupted_tasks"])
        self.assertEqual(report["next_eligible_task"], "T-001")
        self.assertTrue(partial_file.exists())
        self.assertIsNotNone(load_latest_checkpoint(fresh_store))

        # Resume and complete T-001 -> T-002 becomes next without repeating T-001
        fresh_store.transition_task("T-001", TaskState.IMPLEMENTED)
        fresh_store.transition_task("T-001", TaskState.TESTING)
        fresh_store.transition_task("T-001", TaskState.VERIFIED)
        fresh_store.transition_task("T-001", TaskState.COMPLETED)
        nxt = fresh_store.select_next_task()
        self.assertIsNotNone(nxt)
        self.assertEqual(nxt.task_id, "T-002")

    def test_failure_classification_and_explicit_retry_after(self) -> None:
        res_429 = analyze_failure(
            1,
            stderr="HTTP 429 Too Many Requests: Rate limit exceeded. Retry-After: 120",
            attempt=1,
            rng=random.Random(42),
        )
        self.assertEqual(res_429.failure_class, FailureClass.TEMPORARY_RATE_LIMIT)
        self.assertTrue(res_429.retryable)
        self.assertEqual(res_429.retry_delay_seconds, 120.0)

        res_quota = analyze_failure(
            1,
            stderr="RESOURCE_EXHAUSTED: model usage limit quota exceeded",
            attempt=0,
            rng=random.Random(42),
        )
        self.assertEqual(res_quota.failure_class, FailureClass.EXHAUSTED_MODEL_QUOTA)
        self.assertTrue(res_quota.retryable)
        self.assertGreaterEqual(res_quota.retry_delay_seconds or 0, 300.0)

        res_auth = analyze_failure(1, stderr="401 Unauthorized: login required")
        self.assertEqual(res_auth.failure_class, FailureClass.AUTHENTICATION_FAILURE)
        self.assertFalse(res_auth.retryable)
        self.assertIsNone(res_auth.retry_delay_seconds)

        self.assertEqual(
            classify_failure(1, stderr="Permanent schema validation failed: invalid configuration"),
            FailureClass.PERMANENT_CONFIGURATION_FAILURE,
        )
        self.assertEqual(
            classify_failure(1, stderr="Human approval required before proceeding"),
            FailureClass.HUMAN_APPROVAL_REQUIRED,
        )

    def test_supervisor_handles_quota_retry_and_permanent_halt_and_auto_stop(self) -> None:
        sup = MissionSupervisor(self.root, max_retries_per_task=3)

        # 1. Simulate quota exhaustion -> task transitions to RETRY_SCHEDULED
        def fake_quota_fail(_cmd, _task):
            return (1, "", "RESOURCE_EXHAUSTED: quota exceeded, Retry-After: 90")

        r1 = sup.run_single_cycle(command_runner=fake_quota_fail)
        self.assertEqual(r1["action"], "RETRY_SCHEDULED")
        self.assertEqual(r1["failure_class"], FailureClass.EXHAUSTED_MODEL_QUOTA.value)
        t1 = {t.task_id: t for t in self.store.load_tasks()}["T-001"]
        self.assertEqual(t1.status, TaskState.RETRY_SCHEDULED.value)
        self.assertEqual(t1.retry_count, 1)

        # 2. Force retry ready & simulate permanent auth failure -> halts and blocks without infinite loop
        self.store.transition_task("T-001", TaskState.READY, force=True)

        def fake_auth_fail(_cmd, _task):
            return (1, "", "401 Unauthorized: invalid credentials")

        r2 = sup.run_single_cycle(command_runner=fake_auth_fail)
        self.assertEqual(r2["action"], "HALT_NON_RETRYABLE")
        self.assertEqual(self.store.load_state()["mission_status"], "BLOCKED")

        # 3. Complete all tasks -> supervisor automatically stops with STOP_COMPLETED
        state = self.store.load_state()
        state["mission_status"] = "IN_PROGRESS"
        self.store.save_state(state)
        for tid in ("T-001", "T-002"):
            self.store.transition_task(tid, TaskState.VERIFIED, force=True)
            self.store.transition_task(tid, TaskState.COMPLETED, force=True)
        r3 = sup.run_single_cycle()
        self.assertEqual(r3["action"], "STOP_COMPLETED")
        self.assertFalse(self.store.load_state()["auto_continue"])

    def test_file_lock_prevents_duplicate_supervisors(self) -> None:
        lock_path = self.root / ".mission" / "supervisor.lock"
        lock1 = FileLock(lock_path)
        lock2 = FileLock(lock_path)
        lock1.acquire()
        try:
            with self.assertRaises(SupervisorLockError):
                lock2.acquire()
        finally:
            lock1.release()
        lock2.acquire()
        lock2.release()

    def test_tool_adapter_records_structured_telemetry(self) -> None:
        adapter = ToolAdapter(self.root)
        res = adapter.run(["python3", "-c", "print('hello-adapter')"], task_id="T-001", agent_role="qa-engineer")
        self.assertEqual(res.exit_status, 0)
        self.assertEqual(res.verification_result, "PASS")
        lines = (self.root / ".mission" / "events.jsonl").read_text(encoding="utf-8").splitlines()
        last = json.loads(lines[-1])
        self.assertEqual(last["task_id"], "T-001")
        self.assertEqual(last["agent_role"], "qa-engineer")
        self.assertEqual(last["verification_result"], "PASS")
        self.assertTrue((self.root / last["output_location"]).exists())

    def test_hooks_script_valid_json_contracts(self) -> None:
        hook_script = REPO_ROOT / "engineering" / "harness" / "hooks.py"
        for event, payload in [
            ("session-start", {"conversationId": "test-conv"}),
            ("post-tool-use", {"toolCall": {"name": "run_command", "args": {"CommandLine": "echo hi"}}}),
            ("stop", {"terminationReason": "NO_TOOL_CALL", "continuationActive": True, "executionNum": 1}),
        ]:
            proc = subprocess.run(
                ["python3", str(hook_script), event],
                input=json.dumps(payload),
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(proc.returncode, 0, proc.stderr)
            parsed = json.loads(proc.stdout)
            self.assertIsInstance(parsed, dict)


if __name__ == "__main__":
    unittest.main()
