"""Executable workflow entrypoints for ImmersiveMart (bootstrap, feature_dev, asset_pipeline, visual_qa, bug_fix, recovery, release)."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from engineering.adapters.adapters import (
    AssetAdapter,
    BrowserAdapter,
    BuildAdapter,
    DockerAdapter,
    TestAdapter,
)
from engineering.harness.checkpoints import create_checkpoint
from engineering.harness.recovery import reconcile_mission
from engineering.harness.state_store import MissionStateStore
from engineering.orchestrator.backlog import default_backlog
from engineering.orchestrator.orchestrator import sync_markdown_views
from engineering.scripts.discover_capabilities import main as discover_main


def run_bootstrap() -> int:
    discover_main()
    store = MissionStateStore(REPO_ROOT)
    store.init_mission(default_backlog(), overwrite=False)
    sync_markdown_views(store)
    res = TestAdapter(REPO_ROOT).run_harness_tests(task_id="TASK-003")
    create_checkpoint(store, reason="workflow_bootstrap_complete")
    return 0 if res.verification_result == "PASS" else 1


def run_asset_pipeline() -> int:
    adapter = AssetAdapter(REPO_ROOT)
    r1 = adapter.generate_textures(task_id="TASK-006")
    if r1.verification_result != "PASS":
        return 1
    r2 = adapter.generate_models(task_id="TASK-006")
    return 0 if r2.verification_result == "PASS" else 1


def run_visual_qa() -> int:
    res = BrowserAdapter(REPO_ROOT).run_playwright("tests/visual/capture_store_views.spec.ts", task_id="TASK-019")
    return 0 if res.verification_result == "PASS" else 1


def run_recovery() -> int:
    store = MissionStateStore(REPO_ROOT)
    rep = reconcile_mission(store)
    sync_markdown_views(store)
    print(json.dumps(rep, indent=2))
    return 0


def run_release_checks() -> int:
    tests = TestAdapter(REPO_ROOT)
    for res in (tests.run_harness_tests("TASK-025"), tests.run_web_unit_tests("TASK-025"), tests.run_backend_tests("TASK-025")):
        if res.verification_result != "PASS":
            return 1
    build = BuildAdapter(REPO_ROOT)
    if build.build_web("TASK-025").verification_result != "PASS":
        return 1
    if build.build_backend("TASK-025").verification_result != "PASS":
        return 1
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="ImmersiveMart Engineering Workflow Runner")
    parser.add_argument(
        "workflow",
        choices=["bootstrap", "feature_dev", "asset_pipeline", "visual_qa", "bug_fix", "recovery", "release"],
    )
    args = parser.parse_args()
    if args.workflow == "bootstrap":
        return run_bootstrap()
    if args.workflow == "asset_pipeline":
        return run_asset_pipeline()
    if args.workflow == "visual_qa":
        return run_visual_qa()
    if args.workflow == "recovery":
        return run_recovery()
    if args.workflow == "release":
        return run_release_checks()
    if args.workflow in {"feature_dev", "bug_fix"}:
        store = MissionStateStore(REPO_ROOT)
        nxt = store.select_next_task()
        print(json.dumps({"workflow": args.workflow, "next_task": nxt.to_dict() if nxt else None}, indent=2))
        return 0
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
