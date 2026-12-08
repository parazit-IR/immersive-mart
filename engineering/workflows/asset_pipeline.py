#!/usr/bin/env python3
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from engineering.workflows.runner import main
sys.argv = [sys.argv[0], "asset_pipeline"]
raise SystemExit(main())
