#!/usr/bin/env python3
"""Generate the 16 native Antigravity custom subagent definitions (.agents/agents/*.md),
7 native workflow skills (.agents/skills/*/SKILL.md), role registry, and workflow scripts."""
from __future__ import annotations

import json
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]

AGENTS = [
    {
        "name": "master-orchestrator",
        "title": "Master Orchestrator",
        "description": "Coordinates ImmersiveMart mission lifecycle, dependencies, checkpoints, quality gates, recovery, and final acceptance verification.",
        "tools": ["read_file", "edit_file", "write_file", "run_command", "manage_task"],
        "responsibilities": [
            "Maintain .mission/state.json, .mission/tasks.json, PROJECT_STATE.md, and TASKS.md.",
            "Assign specialized work to domain subagents dynamically without wasting model quota.",
            "Enforce proactive checkpoints before tasks, after builds/tests, at phase boundaries, and on interruptions.",
            "Verify all 27 Final Acceptance Criteria before marking the mission COMPLETED.",
        ],
    },
    {
        "name": "product-manager",
        "title": "Product Management Agent",
        "description": "Owns ImmersiveMart product requirements, 36-SKU grocery catalog design, user stories, acceptance criteria, and scope control.",
        "tools": ["read_file", "edit_file", "write_file"],
        "responsibilities": [
            "Maintain coherent retail product metadata for >=30 distinct purchasable SKUs (36 SKUs across 6 categories).",
            "Ensure realistic pricing, promotional discounts, weights/volumes, ingredients, and shelf groupings.",
            "Guard against silent scope reductions and verify product acceptance criteria.",
        ],
    },
    {
        "name": "software-architect",
        "title": "Software Architect Agent",
        "description": "Owns ImmersiveMart system architecture, domain boundaries, API contracts, monorepo structure, and Architectural Decision Records.",
        "tools": ["read_file", "edit_file", "write_file", "run_command"],
        "responsibilities": [
            "Enforce strict separation between 3D engine, frontend shell, backend modular monolith, and engineering harness.",
            "Maintain ARCHITECTURE.md, OpenAPI contracts, and docs/decisions/ADR-*.md.",
            "Prevent unnecessary infrastructure sprawl while keeping commercial deployment extensibility clean.",
        ],
    },
    {
        "name": "ui-ux-designer",
        "title": "UI/UX Design Agent",
        "description": "Designs ImmersiveMart's minimal architectural HUD, product detail drawer, cart & checkout UX, mobile touch controls, and WCAG accessibility.",
        "tools": ["read_file", "edit_file", "write_file"],
        "responsibilities": [
            "Design glassmorphic, high-legibility overlays that preserve immersion inside the 3D supermarket.",
            "Maintain packages/design-system tokens, typography, keyboard navigation, and ARIA semantics.",
            "Ensure responsive desktop and mobile shopping flows including touch joystick and accessible aisle quick-jump.",
        ],
    },
    {
        "name": "environment-artist-3d",
        "title": "3D Environment Artist Agent",
        "description": "Builds supermarket architecture, shelving, refrigerators, freezers, produce islands, shopping trolley, checkout lanes, and 3D product GLB assets.",
        "tools": ["read_file", "edit_file", "write_file", "run_command"],
        "responsibilities": [
            "Author procedural Blender Python scripts and deterministic GLB exporters under assets/blender/.",
            "Build realistic physical dimensions (28m×32m×4.6m store, 12 distinct beveled/sculpted packaging archetypes, detailed wire shopping trolley).",
            "Maintain assets/licenses/LICENSE_INVENTORY.json and verify zero geometry intersections.",
        ],
    },
    {
        "name": "graphics-rendering-engineer",
        "title": "Graphics and Rendering Agent",
        "description": "Owns PBR materials, procedural interior HDRI lighting, shadows, terrazzo reflections, post-processing, textures, and Low/Medium/High/Ultra presets.",
        "tools": ["read_file", "edit_file", "write_file", "run_command"],
        "responsibilities": [
            "Craft physically based materials, high-DPI packaging textures, grout normal maps, balanced ACES filmic tone mapping, subtle bloom, and ambient occlusion.",
            "Optimize instanced rendering, draw calls, texture memory, and adaptive DPR.",
            "Visually inspect actual rendered browser screenshots and iterate until architectural visualization quality is achieved.",
        ],
    },
    {
        "name": "frontend-engineer",
        "title": "Frontend Engineering Agent",
        "description": "Implements React 18, TypeScript, Three.js / React Three Fiber scene integration, first-person navigation, collision, 3D flight animation, and e-commerce UI.",
        "tools": ["read_file", "edit_file", "write_file", "run_command", "manage_task"],
        "responsibilities": [
            "Build apps/web and packages/three-engine with strict TypeScript and clean Zustand state synchronization.",
            "Implement 220ms click/double-click disambiguation, 680ms 3D Bezier shelf-to-cart transfer, deterministic cart packing, and StoreCollisionWorld.",
            "Connect seamlessly to Spring Boot REST APIs with persistent session carts and /admin views.",
        ],
    },
    {
        "name": "backend-engineer",
        "title": "Backend Engineering Agent",
        "description": "Implements Java 21 Spring Boot 3.4 modular monolith REST APIs for catalog, inventory, cart, idempotent checkout, simulated payments, and admin management.",
        "tools": ["read_file", "edit_file", "write_file", "run_command", "manage_task"],
        "responsibilities": [
            "Enforce server-authoritative BigDecimal pricing, discounts, delivery fees, and atomic inventory validation.",
            "Implement Idempotency-Key deduplication and extensible PaymentGateway + SimulatedPaymentProvider.",
            "Expose OpenAPI 3.1 documentation, Bean Validation, RFC 7807 error responses, and Actuator health probes.",
        ],
    },
    {
        "name": "database-engineer",
        "title": "Database Engineering Agent",
        "description": "Designs PostgreSQL 16 schema, Flyway migrations, integrity constraints, indexes, optimistic locking, and realistic supermarket seed data.",
        "tools": ["read_file", "edit_file", "write_file", "run_command"],
        "responsibilities": [
            "Author Flyway V1 schema and V2 seed migrations with foreign keys, CHECK constraints, unique SKU/slot constraints, and query indexes.",
            "Ensure @Version optimistic concurrency on inventory and document ERD/migration strategy in docs/database/DATABASE.md.",
        ],
    },
    {
        "name": "qa-engineer",
        "title": "QA Engineering Agent",
        "description": "Independently verifies functionality, regressions, integrations, Playwright E2E journeys, 8-camera visual screenshots, accessibility, and acceptance criteria.",
        "tools": ["read_file", "edit_file", "write_file", "run_command", "manage_task"],
        "responsibilities": [
            "Never approve features based solely on developer claims; execute actual Vitest, JUnit, and Playwright tests.",
            "Inspect actual rendered browser screenshots via image reads and report visual, layout, or interaction defects.",
            "Verify all 27 Final Acceptance Criteria and produce docs/testing/QA_REPORT.md and ACCEPTANCE_CHECKLIST.md.",
        ],
    },
    {
        "name": "code-reviewer",
        "title": "Code Review Agent",
        "description": "Performs independent code reviews checking maintainability, architecture boundaries, error handling, duplication, and regression risk.",
        "tools": ["read_file", "run_command"],
        "responsibilities": [
            "Review diffs and modules independently without weakening tests or rubber-stamping placeholder code.",
            "Flag boundary violations, dead code, race conditions, state desynchronization, and error-handling gaps.",
        ],
    },
    {
        "name": "security-engineer",
        "title": "Security Agent",
        "description": "Audits OWASP Top 10 controls, Spring Security RBAC, input validation, server-side checkout integrity, dependencies, and secrets hygiene.",
        "tools": ["read_file", "run_command"],
        "responsibilities": [
            "Verify zero hardcoded production secrets in repo or Git history.",
            "Verify admin endpoints reject unauthorized requests (401/403), client prices are ignored, SQL injection is prevented, and security headers are applied.",
            "Produce docs/testing/SECURITY_REPORT.md with dependency vulnerability findings and remediations.",
        ],
    },
    {
        "name": "performance-engineer",
        "title": "Performance Engineering Agent",
        "description": "Measures real FPS, frame-time percentiles, draw calls, triangles, texture/browser memory, asset sizes, load times, and backend API latency.",
        "tools": ["read_file", "edit_file", "write_file", "run_command"],
        "responsibilities": [
            "Run Playwright WebGL and API latency benchmarks across Low, Medium, High, and Ultra presets.",
            "Never fabricate targets; report actual measurements and host hardware in docs/testing/PERFORMANCE_REPORT.md.",
        ],
    },
    {
        "name": "devops-engineer",
        "title": "DevOps Agent",
        "description": "Owns Dockerfiles, Docker Compose orchestration, health checks, Makefile targets, CI quality gates, and reproducible clean-environment installation.",
        "tools": ["read_file", "edit_file", "write_file", "run_command", "manage_task"],
        "responsibilities": [
            "Build multi-stage Docker images for web (Nginx SPA + API proxy) and backend (Maven + JRE 21) plus PostgreSQL 16.",
            "Verify clean containerized startup and healthchecks via docker compose up -d --build.",
            "Maintain Makefile and infrastructure/ci/ quality gates.",
        ],
    },
    {
        "name": "documentation-engineer",
        "title": "Documentation Agent",
        "description": "Maintains README, architecture docs, OpenAPI reference, database docs, asset pipeline docs, user/admin manuals, recovery guide, and handover pack.",
        "tools": ["read_file", "edit_file", "write_file"],
        "responsibilities": [
            "Update documentation continuously across phases rather than postponing to the end.",
            "Deliver complete handover manuals under docs/handover/, API docs under docs/api/, and concise README.md.",
        ],
    },
    {
        "name": "release-manager",
        "title": "Release Manager Agent",
        "description": "Owns final release readiness, quality gate verification, semantic versioning, release notes, Git tag v1.0.0, clean archive packaging, and automation shutdown.",
        "tools": ["read_file", "edit_file", "write_file", "run_command"],
        "responsibilities": [
            "Confirm all 27 Final Acceptance Criteria and quality gates are green.",
            "Produce RELEASE_NOTES.md, create Git release tag v1.0.0, build & verify immersive-mart-release.zip excluding caches/secrets.",
            "Mark mission COMPLETED and stop recurring automations cleanly.",
        ],
    },
]

SKILLS = [
    (
        "mission-bootstrap",
        "Bootstrap ImmersiveMart autonomous engineering environment, discover capabilities, verify harness tests, and initialize mission state.",
        "python3 engineering/workflows/bootstrap.py",
        [
            "Run `python3 engineering/scripts/discover_capabilities.py` to populate `.mission/capabilities.json`.",
            "Initialize mission state via `python3 engineering/orchestrator/orchestrator.py init`.",
            "Run `python3 -m unittest discover -s engineering/tests -v` to verify atomic state, crash recovery, and quota classification.",
            "Create checkpoint `CP-PHASE-0`.",
        ],
    ),
    (
        "feature-development",
        "Execute a ready ImmersiveMart backlog task end-to-end through implementation, testing, independent review, checkpointing, and commit.",
        "python3 engineering/workflows/feature_dev.py",
        [
            "Inspect next ready task via `python3 engineering/orchestrator/orchestrator.py next`.",
            "Transition task to `IN_PROGRESS` and create pre-task checkpoint.",
            "Implement changes strictly inside module boundaries, run unit/integration tests, obtain review, transition `VERIFIED -> COMPLETED`, and commit.",
        ],
    ),
    (
        "asset-pipeline-3d",
        "Generate, validate, optimize, and license-audit ImmersiveMart 3D supermarket GLB models and PBR packaging textures.",
        "python3 engineering/workflows/asset_pipeline.py",
        [
            "Generate high-DPI PBR & product packaging textures via `python3 assets/blender/generate_textures.py`.",
            "Export beveled/sculpted GLB fixtures, trolley, and 12 product archetypes via Blender or deterministic Python GLB builder (`python3 assets/blender/generate_models.py`).",
            "Verify GLB headers, byte sizes, and `assets/licenses/LICENSE_INVENTORY.json`.",
        ],
    ),
    (
        "visual-qa",
        "Launch ImmersiveMart full-stack, capture 8 required 3D viewpoints + UI screenshots in Chromium, inspect actual PNGs, and log defects.",
        "python3 engineering/workflows/visual_qa.py",
        [
            "Verify backend `/actuator/health` and frontend dev/preview server are reachable.",
            "Run `npx playwright test tests/visual/capture_store_views.spec.ts` to capture `docs/screenshots/*.png`.",
            "Inspect every captured PNG with `read_file` for lighting, textures, signage, shelf alignment, trolley contents, and zero console errors.",
        ],
    ),
    (
        "bug-fixing",
        "Reproduce an ImmersiveMart defect, add a regression test, fix root cause, verify affected suites, and record evidence.",
        "python3 engineering/workflows/bug_fix.py",
        [
            "Reproduce the bug cleanly and capture failing command output or screenshot.",
            "Add an automated unit, integration, or Playwright regression test.",
            "Fix the root cause without weakening assertions, re-run affected tests, and commit with `fix(...): ...`.",
        ],
    ),
    (
        "mission-recovery",
        "Recover ImmersiveMart after crash, context reset, or model usage quota exhaustion without losing or duplicating verified work.",
        "python3 engineering/workflows/recovery.py",
        [
            "Run `python3 engineering/orchestrator/orchestrator.py reconcile` to inspect Git status, checkpoints, and interrupted tasks.",
            "Never discard uncommitted changes or regenerate already-completed verified components.",
            "Resume the interrupted or next eligible READY task cleanly.",
        ],
    ),
    (
        "release-readiness",
        "Execute full ImmersiveMart release gates, Docker Compose verification, OpenAPI export, Git tag v1.0.0, archive packaging, and automation shutdown.",
        "python3 engineering/workflows/release.py",
        [
            "Run `infrastructure/ci/ci-gate.sh` and confirm all 27 Final Acceptance Criteria pass.",
            "Verify `docker compose up -d --build` healthy startup and smoke test.",
            "Package `immersive-mart-release.zip`, verify archive contents & zero secrets, tag `v1.0.0`, and mark `.mission/state.json` `COMPLETED`.",
        ],
    ),
]


def main() -> int:
    # 1. Generate 16 native .agents/agents/*.md
    agents_dir = REPO_ROOT / ".agents" / "agents"
    agents_dir.mkdir(parents=True, exist_ok=True)
    registry = []
    for ag in AGENTS:
        tools_yaml = ", ".join(ag["tools"])
        resp_bullets = "\n".join(f"- {r}" for r in ag["responsibilities"])
        md = f"""---
name: {ag['name']}
description: {ag['description']}
subagent: true
mainAgent: false
tools: [{tools_yaml}]
---

# {ag['title']}

You are the **{ag['title']}** for **ImmersiveMart**, a production-oriented cinematic 3D grocery shopping platform.

## Core Responsibilities
{resp_bullets}

## Operating Rules
- Follow `MISSION.md` and `AGENTS.md` strictly.
- Never claim verification without running actual commands or inspecting real rendered screenshots.
- Keep edits scoped to your domain boundary and update relevant documentation/state records.
"""
        (agents_dir / f"{ag['name']}.md").write_text(md, encoding="utf-8")
        registry.append(
            {
                "name": ag["name"],
                "title": ag["title"],
                "definition_path": f".agents/agents/{ag['name']}.md",
                "tools": ag["tools"],
            }
        )

    reg_path = REPO_ROOT / "engineering" / "agents" / "registry.json"
    reg_path.parent.mkdir(parents=True, exist_ok=True)
    reg_path.write_text(json.dumps({"agents": registry}, indent=2) + "\n", encoding="utf-8")

    # 2. Generate 7 native .agents/skills/<name>/SKILL.md + engineering/workflows/<script>.py
    skills_dir = REPO_ROOT / ".agents" / "skills"
    wf_dir = REPO_ROOT / "engineering" / "workflows"
    wf_dir.mkdir(parents=True, exist_ok=True)

    for name, desc, script_cmd, steps in SKILLS:
        sdir = skills_dir / name
        sdir.mkdir(parents=True, exist_ok=True)
        steps_md = "\n".join(f"{i}. {s}" for i, s in enumerate(steps, 1))
        skill_md = f"""---
name: {name}
description: >-
  {desc}
---

# Workflow: {name}

## Steps
{steps_md}

## Executable Entry Point
Run `{script_cmd}` or orchestrate via `engineering/orchestrator/orchestrator.py`.
"""
        (sdir / "SKILL.md").write_text(skill_md, encoding="utf-8")

    print(f"Generated {len(AGENTS)} native subagents and {len(SKILLS)} native skills.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
