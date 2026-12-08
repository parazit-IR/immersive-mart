"""Concrete reusable tool adapters for Git, Blender, Assets, Build, Browser, DB, Docker, and Tests."""
from __future__ import annotations

import shutil
from pathlib import Path

from engineering.adapters.base import ToolAdapter, ToolExecutionResult


class GitAdapter(ToolAdapter):
    adapter_name = "git"

    def status(self, task_id: str = "SYSTEM") -> ToolExecutionResult:
        return self.run(["git", "status", "--short"], task_id=task_id, operation="git:status")

    def rev_parse_head(self, task_id: str = "SYSTEM") -> ToolExecutionResult:
        return self.run(["git", "rev-parse", "HEAD"], task_id=task_id, operation="git:rev-parse")

    def commit(self, message: str, paths: list[str] | None = None, task_id: str = "SYSTEM") -> ToolExecutionResult:
        add_cmd = ["git", "add", *(paths or ["-A"])]
        add_res = self.run(add_cmd, task_id=task_id, operation="git:add")
        if add_res.exit_status != 0:
            return add_res
        return self.run(["git", "commit", "-m", message], task_id=task_id, operation="git:commit")


class BlenderAdapter(ToolAdapter):
    adapter_name = "blender"

    def detect_binary(self) -> str | None:
        candidates: list[str | None] = [shutil.which("blender"), "/snap/bin/blender", "/usr/bin/blender"]
        apps_dir = Path.home() / "Applications"
        if apps_dir.exists():
            for p in sorted(apps_dir.glob("blender*/blender"), reverse=True):
                candidates.append(str(p))
        for candidate in candidates:
            if candidate and Path(candidate).exists():
                return str(candidate)
        return None

    def run_background_script(self, script_path: Path, task_id: str = "SYSTEM") -> ToolExecutionResult:
        binary = self.detect_binary()
        if binary:
            return self.run(
                [binary, "--background", "--python", str(script_path)],
                task_id=task_id,
                agent_role="environment-artist-3d",
                operation=f"blender:run:{script_path.name}",
                timeout=600,
            )
        # Fallback deterministic Python GLB generator
        return self.run(
            ["python3", str(script_path)],
            task_id=task_id,
            agent_role="environment-artist-3d",
            operation=f"python-glb:run:{script_path.name}",
            timeout=600,
        )


class AssetAdapter(ToolAdapter):
    adapter_name = "asset"

    def generate_textures(self, task_id: str = "SYSTEM") -> ToolExecutionResult:
        return self.run(
            ["python3", str(self.repo_root / "assets/blender/generate_textures.py")],
            task_id=task_id,
            agent_role="graphics-rendering-engineer",
            operation="asset:generate-textures",
        )

    def generate_models(self, task_id: str = "SYSTEM") -> ToolExecutionResult:
        return self.run(
            ["python3", str(self.repo_root / "assets/blender/generate_models.py")],
            task_id=task_id,
            agent_role="environment-artist-3d",
            operation="asset:generate-models",
        )


class BuildAdapter(ToolAdapter):
    adapter_name = "build"

    def build_web(self, task_id: str = "SYSTEM") -> ToolExecutionResult:
        return self.run(
            ["npm", "run", "build"],
            task_id=task_id,
            agent_role="frontend-engineer",
            operation="build:web",
        )

    def build_backend(self, task_id: str = "SYSTEM") -> ToolExecutionResult:
        return self.run(
            ["mvn", "-B", "-DskipTests", "package"],
            cwd=self.repo_root / "apps/backend",
            task_id=task_id,
            agent_role="backend-engineer",
            operation="build:backend",
        )


class BrowserAdapter(ToolAdapter):
    adapter_name = "browser"

    def run_playwright(self, test_path: str, task_id: str = "SYSTEM") -> ToolExecutionResult:
        return self.run(
            ["npx", "playwright", "test", test_path],
            task_id=task_id,
            agent_role="qa-engineer",
            operation=f"playwright:{test_path}",
            timeout=600,
        )


class DatabaseAdapter(ToolAdapter):
    adapter_name = "database"

    def check_ready(self, host: str = "127.0.0.1", port: int = 5432, task_id: str = "SYSTEM") -> ToolExecutionResult:
        return self.run(
            ["pg_isready", "-h", host, "-p", str(port)],
            task_id=task_id,
            agent_role="database-engineer",
            operation="db:pg_isready",
        )


class DockerAdapter(ToolAdapter):
    adapter_name = "docker"

    def compose_up(self, services: list[str] | None = None, build: bool = False, task_id: str = "SYSTEM") -> ToolExecutionResult:
        cmd = ["docker", "compose", "up", "-d"]
        if build:
            cmd.append("--build")
        if services:
            cmd.extend(services)
        return self.run(cmd, task_id=task_id, agent_role="devops-engineer", operation="docker:compose-up", timeout=600)

    def compose_down(self, task_id: str = "SYSTEM") -> ToolExecutionResult:
        return self.run(["docker", "compose", "down"], task_id=task_id, agent_role="devops-engineer", operation="docker:compose-down")


class TestAdapter(ToolAdapter):
    adapter_name = "test"

    def run_harness_tests(self, task_id: str = "SYSTEM") -> ToolExecutionResult:
        return self.run(
            ["python3", "-m", "unittest", "discover", "-s", "engineering/tests", "-v"],
            task_id=task_id,
            agent_role="qa-engineer",
            operation="test:harness",
        )

    def run_web_unit_tests(self, task_id: str = "SYSTEM") -> ToolExecutionResult:
        return self.run(
            ["npm", "run", "test:unit"],
            task_id=task_id,
            agent_role="qa-engineer",
            operation="test:web-unit",
        )

    def run_backend_tests(self, task_id: str = "SYSTEM") -> ToolExecutionResult:
        return self.run(
            ["mvn", "-B", "test"],
            cwd=self.repo_root / "apps/backend",
            task_id=task_id,
            agent_role="qa-engineer",
            operation="test:backend",
            timeout=600,
        )
