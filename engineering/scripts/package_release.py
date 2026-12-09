#!/usr/bin/env python3
"""Package clean release archive `immersive-mart-release.zip` excluding dependencies, caches, build artifacts, and secrets."""
from __future__ import annotations

import os
import zipfile
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_ZIP = REPO_ROOT / "immersive-mart-release.zip"

EXCLUDED_DIRS = {
    ".git",
    "node_modules",
    "dist",
    "target",
    "__pycache__",
    ".pytest_cache",
    "playwright-report",
    "test-results",
    ".cache",
    "coverage",
    ".idea",
    "secrets",
}

EXCLUDED_FILES = {
    ".env",
    ".env.local",
    "immersive-mart-release.zip",
    "supervisor.lock",
}

EXCLUDED_SUFFIXES = (".log", ".pyc", ".pyo", ".pem", ".key", ".class")


def should_include(rel_path: Path) -> bool:
    for part in rel_path.parts:
        if part in EXCLUDED_DIRS:
            return False
    if rel_path.name in EXCLUDED_FILES:
        return False
    if rel_path.name.endswith(EXCLUDED_SUFFIXES):
        return False
    # Exclude runtime logs under .mission/logs except .gitkeep
    if len(rel_path.parts) >= 3 and rel_path.parts[0] == ".mission" and rel_path.parts[1] == "logs" and rel_path.name != ".gitkeep":
        return False
    return True


def main() -> int:
    if OUT_ZIP.exists():
        OUT_ZIP.unlink()

    count = 0
    total_bytes = 0
    with zipfile.ZipFile(OUT_ZIP, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for root, dirs, files in os.walk(REPO_ROOT):
            rel_root = Path(root).relative_to(REPO_ROOT)
            dirs[:] = sorted(d for d in dirs if d not in EXCLUDED_DIRS)
            for fname in sorted(files):
                rel = rel_root / fname if rel_root != Path(".") else Path(fname)
                if not should_include(rel):
                    continue
                full = REPO_ROOT / rel
                zf.write(full, arcname=f"immersive-mart/{rel.as_posix()}")
                count += 1
                total_bytes += full.stat().st_size

    zip_kb = OUT_ZIP.stat().st_size / 1024
    print(f"Created {OUT_ZIP.name}: {count} files ({total_bytes / 1024:.1f} KiB raw -> {zip_kb:.1f} KiB compressed)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
