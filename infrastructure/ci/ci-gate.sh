#!/usr/bin/env bash
set -euo pipefail

echo "=== [1/6] Harness & Recovery Simulation Tests ==="
python3 -m unittest discover -s engineering/tests -v

echo "=== [2/6] TypeScript Typecheck & Vitest Unit Suite ==="
npm run typecheck
npm run test:unit

echo "=== [3/6] Frontend Production Build ==="
npm run build

echo "=== [4/6] Backend Integration Tests & JAR Package ==="
docker compose up -d postgres
mvn -B -s apps/backend/.mvn/settings.xml -f apps/backend/pom.xml test package

echo "=== [5/6] Full-Stack Playwright E2E & Accessibility Suite ==="
./engineering/scripts/run_fullstack_playwright.sh tests/e2e/full_journey.spec.ts

echo "=== [6/6] Secret Hygiene Check ==="
if git grep -nE '(AKIA[0-9A-Z]{16}|-----BEGIN (RSA|EC|OPENSSH) PRIVATE KEY-----|sk_live_[0-9a-zA-Z]+)' -- ':!engineering/tests/*' ':!docs/testing/*' 2>/dev/null; then
  echo "ERROR: Potential secret detected in repository!" >&2
  exit 1
fi

echo "ALL IMMERSIVEMART CI QUALITY GATES PASSED."
