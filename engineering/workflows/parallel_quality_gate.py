"""Antigravity run_workflow script for parallel independent quality gates (Code Review, Security, QA)."""
# Execute via Antigravity `run_workflow(ScriptPath=...)` during Phase 8 quality review.
phase("Parallel Independent Quality Gate")

checks = [
    ("code-reviewer", "Review apps/web, packages/three-engine, and apps/backend for architecture boundaries, error handling, dead code, and maintainability. Return concise findings."),
    ("security-engineer", "Audit apps/backend and apps/web for OWASP Top 10, server-authoritative pricing, idempotency, RBAC on /api/v1/admin/**, and zero hardcoded secrets. Return findings."),
    ("qa-engineer", "Audit tests/ and docs/screenshots/ evidence against all 27 Final Acceptance Criteria in MISSION.md. Return pass/fail summary."),
]

results = await parallel(
    checks,
    lambda item: agent(
        item[1],
        schema={"type": "string"},
        role=item[0],
        type_name="research",
        model="flash",
    ),
)

for (role_name, _), report in zip(checks, results):
    log(f"=== {role_name} ===")
    log(report)
