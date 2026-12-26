"""Render every Matplotlib reference visualization.

Run:  python python/generate_assets.py            (all examples)
      python python/generate_assets.py vis-005     (one or more by ID)

Each module in ``python/visualizations`` exposes ``main()``, which saves its
figure(s) to ``public/charts``. This script runs them with the headless Agg
backend and writes ``public/charts/manifest.json`` listing every file made.
"""
from __future__ import annotations

import importlib
import json
import sys
import time
from pathlib import Path

import matplotlib

matplotlib.use("Agg")

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from tdan import CHARTS  # noqa: E402


def discover():
    modules = sorted(p.stem for p in (HERE / "visualizations").glob("vis_*.py"))
    return modules + ["foundations"]


def module_id(name: str) -> str:
    return "foundations" if name == "foundations" else "vis-" + name.split("_")[1]


def run(selected=None):
    produced = {}
    failures = []
    for name in discover():
        vis_id = module_id(name)
        if selected and vis_id not in selected:
            continue
        started = time.time()
        try:
            module = importlib.import_module(f"visualizations.{name}")
            paths = module.main() or []
        except Exception as error:  # keep going so one failure does not hide others
            failures.append((vis_id, repr(error)))
            print(f"FAILED {vis_id}: {error!r}")
            continue
        produced[vis_id] = sorted(f"charts/{Path(p).name}" for p in paths)
        print(f"{vis_id:12s} {len(paths)} files  {time.time() - started:4.1f}s")
    return produced, failures


def write_manifest(produced):
    path = CHARTS / "manifest.json"
    manifest = json.loads(path.read_text()) if path.exists() else {}
    manifest.update(produced)
    sized = {}
    for vis_id, files in sorted(manifest.items()):
        sized[vis_id] = [f for f in files if (CHARTS / Path(f).name).exists()]
    path.write_text(json.dumps(sized, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    chosen = {arg.lower() for arg in sys.argv[1:]} or None
    made, failed = run(chosen)
    write_manifest(made)
    print(f"\n{sum(len(v) for v in made.values())} files from {len(made)} modules "
          f"in {CHARTS} ({len(failed)} failed)")
    sys.exit(1 if failed else 0)
