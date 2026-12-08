#!/usr/bin/env python3
"""Environment & Antigravity capability discovery for ImmersiveMart."""
from __future__ import annotations

import json
import os
import platform
import shutil
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[2]
OUTPUT_PATH = REPO_ROOT / ".mission" / "capabilities.json"


def run_probe(cmd: list[str], timeout: int = 8) -> dict[str, Any]:
    try:
        proc = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=timeout,
            check=False,
        )
        out = (proc.stdout or proc.stderr or "").strip()
        first_line = out.splitlines()[0] if out else ""
        return {
            "ok": proc.returncode == 0,
            "exit_code": proc.returncode,
            "summary": first_line[:240],
        }
    except Exception as exc:
        return {"ok": False, "exit_code": -1, "summary": str(exc)[:240]}


def find_blender() -> str | None:
    candidates = [
        shutil.which("blender"),
        "/snap/bin/blender",
        "/usr/bin/blender",
        "/usr/local/bin/blender",
    ]
    for pattern_base in [Path("/opt"), Path.home(), Path.home() / "Downloads", Path.home() / "Applications"]:
        if pattern_base.exists():
            try:
                for p in pattern_base.glob("blender*/blender"):
                    candidates.append(str(p))
            except OSError:
                pass
    for c in candidates:
        if c and Path(c).exists() and os.access(c, os.X_OK):
            return str(c)
    return None


def find_chromium() -> str | None:
    env_path = os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH")
    if env_path and Path(env_path).exists():
        return env_path
    for bin_name in ("chromium", "chromium-browser", "google-chrome"):
        found = shutil.which(bin_name)
        if found:
            return found
    pupp_root = Path.home() / ".cache" / "puppeteer" / "chrome"
    if pupp_root.exists():
        for exe in sorted(pupp_root.glob("**/chrome"), reverse=True):
            if exe.is_file() and os.access(exe, os.X_OK):
                return str(exe)
    pw_root = Path.home() / ".cache" / "ms-playwright"
    if pw_root.exists():
        for exe in sorted(pw_root.glob("chromium-*/chrome-linux/chrome"), reverse=True):
            if exe.is_file() and os.access(exe, os.X_OK):
                return str(exe)
    return None


def discover() -> dict[str, Any]:
    tools: dict[str, Any] = {}
    version_cmds = {
        "git": ["git", "--version"],
        "node": ["node", "-v"],
        "npm": ["npm", "-v"],
        "java": ["java", "-version"],
        "mvn": ["mvn", "-version"],
        "python3": ["python3", "--version"],
        "docker": ["docker", "--version"],
        "docker_compose": ["docker", "compose", "version"],
        "psql": ["psql", "--version"],
        "firefox": ["firefox", "--version"],
        "agy": ["agy", "--version"],
        "zip": ["zip", "-v"],
    }
    for name, cmd in version_cmds.items():
        binary = shutil.which(cmd[0])
        if binary:
            probe = run_probe(cmd)
            tools[name] = {"available": True, "path": binary, "version": probe["summary"]}
        else:
            tools[name] = {"available": False, "path": None, "version": None}

    blender_path = find_blender()
    if blender_path:
        bprobe = run_probe([blender_path, "--version"])
        tools["blender"] = {"available": True, "path": blender_path, "version": bprobe["summary"]}
    else:
        tools["blender"] = {
            "available": False,
            "path": None,
            "version": None,
            "fallback": "Deterministic Python glTF 2.0 / GLB + Pillow PBR procedural generator",
        }

    chromium_path = find_chromium()
    tools["chromium"] = {
        "available": chromium_path is not None,
        "path": chromium_path,
        "version": run_probe([chromium_path, "--version"])["summary"] if chromium_path else None,
    }

    docker_daemon = run_probe(["docker", "info", "--format", "{{.ServerVersion}}"])
    pillow_ok = run_probe(["python3", "-c", "import PIL; print(PIL.__version__)"])

    capabilities = {
        "discovered_at": datetime.now(timezone.utc).isoformat(),
        "host": {
            "os": platform.system(),
            "release": platform.release(),
            "machine": platform.machine(),
            "cpu_count": os.cpu_count(),
            "python_version": platform.python_version(),
        },
        "antigravity": {
            "cli_path": tools["agy"]["path"],
            "cli_version": tools["agy"]["version"],
            "supported_features": {
                "custom_subagents_md": ".agents/agents/*.md (subagent: true, mainAgent: false)",
                "runtime_subagents": "define_subagent / invoke_subagent / send_message",
                "skills": ".agents/skills/<name>/SKILL.md (replaces deprecated .agents/workflows/*.md)",
                "dynamic_workflows": "run_workflow Python orchestration tool",
                "lifecycle_hooks": ".agents/hooks.json (SessionStart, PreToolUse, PostToolUse, PreInvocation, PostInvocation, Stop)",
                "headless_cli": "agy --print --mode auto --output-format json --conversation <id>",
                "quota_inspection": "agy usage --json",
                "scheduled_automations": "sidecar.json (requires manual user enablement) + local recovery supervisor",
            },
        },
        "tools": tools,
        "services": {
            "docker_daemon_reachable": docker_daemon["ok"],
            "docker_daemon_summary": docker_daemon["summary"],
            "python_pillow": pillow_ok,
        },
    }
    return capabilities


def main() -> int:
    caps = discover()
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    tmp = OUTPUT_PATH.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(caps, indent=2) + "\n", encoding="utf-8")
    os.replace(tmp, OUTPUT_PATH)
    print(json.dumps(caps, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
