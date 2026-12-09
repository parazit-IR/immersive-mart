#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO_ROOT"

# Ensure local loopback traffic bypasses any host proxy settings
export NO_PROXY="127.0.0.1,localhost,::1"
export no_proxy="127.0.0.1,localhost,::1"
unset http_proxy https_proxy HTTP_PROXY HTTPS_PROXY ALL_PROXY all_proxy || true

JAVA_PID=""
WEB_PID=""

cleanup() {
  if [ -n "$WEB_PID" ]; then kill "$WEB_PID" 2>/dev/null || true; fi
  if [ -n "$JAVA_PID" ]; then kill "$JAVA_PID" 2>/dev/null || true; fi
}
trap cleanup EXIT

java -Dspring.profiles.active=dev -jar apps/backend/target/immersivemart-backend-1.0.0.jar >/tmp/im-backend.log 2>&1 &
JAVA_PID=$!

for i in $(seq 1 60); do
  if curl --noproxy '*' -sf --max-time 2 http://127.0.0.1:8080/actuator/health | grep -q '"status":"UP"'; then
    break
  fi
  sleep 0.5
done

if ! curl --noproxy '*' -sf --max-time 2 http://127.0.0.1:8080/actuator/health | grep -q '"status":"UP"'; then
  echo "Backend failed to start. Tail of /tmp/im-backend.log:" >&2
  tail -n 40 /tmp/im-backend.log >&2
  exit 1
fi

# Export live OpenAPI 3.1 specification
mkdir -p docs/api
curl --noproxy '*' -sf --max-time 5 http://127.0.0.1:8080/v3/api-docs | python3 -m json.tool > docs/api/openapi.json

npx --workspace=@immersive-mart/web vite preview --host 127.0.0.1 --port 4173 >/tmp/im-web.log 2>&1 &
WEB_PID=$!

for i in $(seq 1 40); do
  if curl --noproxy '*' -sf --max-time 2 http://127.0.0.1:4173 >/dev/null; then
    break
  fi
  sleep 0.5
done

npx playwright test "$@"
