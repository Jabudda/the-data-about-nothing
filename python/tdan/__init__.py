"""Shared helpers for The Data About Nothing Python examples.

Every example in ``python/visualizations`` imports three things from here:

* ``dataset(key)``  - the synthetic dataset, read from ``registry/datasets.json``
* ``apply_theme()`` - the dark "coffee and dashboards" Matplotlib theme
* ``finish(fig, vis_id)`` - adds the synthetic-data footer and saves PNG/SVG/PDF

The registry is the single source of truth: the website, these examples and the
Excel workbook all read the same JSON files, so they cannot drift apart.
"""
from __future__ import annotations

import json
import math
import os
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REGISTRY = ROOT / "registry"
# Where rendered figures go. Tests point this at a temporary folder.
CHARTS = Path(os.environ.get("TDAN_CHARTS_DIR", ROOT / "public" / "charts"))

# --- Brand palette (taken from the coffee-cup icon) -------------------------
INK = "#f3eee2"          # cream text on dark
MUTED = "#a7adb8"        # secondary text
SURFACE = "#1d2128"      # chart surface
PAGE = "#15181d"         # page behind the chart
GRID = "#2f3540"
AXIS = "#4a515e"
EMERALD = "#1ab062"
BLUE = "#4c94e6"
GOLD = "#c58f16"
GOLD_LIGHT = "#edc666"
PINK = "#e2558f"
VIOLET = "#9a84ee"
CORAL = "#e8663c"
CREAM = "#fcf5e8"
# Categorical order is fixed. It was checked for color-vision-deficiency
# separation on the dark surface; never reorder or cycle it.
SERIES = [EMERALD, BLUE, GOLD, PINK, VIOLET, CORAL]
# Diverging pair for survey sentiment: coral (unfavorable) to blue (favorable)
LIKERT = ["#e8663c", "#a9614f", "#5b616d", "#567fb0", "#4c94e6"]
# Ordinal ramp for low / medium / high
ORDINAL = ["#2f66ad", "#4c94e6", "#a9d0fb"]


@lru_cache(maxsize=None)
def load(name: str):
    """Load one registry file, e.g. ``load("datasets")``."""
    with open(REGISTRY / f"{name}.json", encoding="utf-8") as handle:
        return json.load(handle)


def site_url() -> str:
    """The published site's address, from ``registry/site.json``."""
    return load("site")["url"]


def dataset(key: str) -> dict:
    """Return one synthetic dataset from the registry."""
    return load("datasets")[key]


def column(data: dict, name: str) -> list:
    """Pull one column out of a dataset's ``table``."""
    index = data["table"]["columns"].index(name)
    return [row[index] for row in data["table"]["rows"]]


def frame(key: str):
    """One synthetic dataset as a pandas DataFrame."""
    import pandas as pd

    table = dataset(key)["table"]
    return pd.DataFrame(table["rows"], columns=table["columns"])


def visualization(vis_id: str) -> dict:
    for item in load("visualizations")["items"]:
        if item["id"] == vis_id:
            return item
    raise KeyError(vis_id)


def apply_theme() -> None:
    """Dark theme shared by every example. Call once before creating a figure."""
    import matplotlib as mpl
    from cycler import cycler

    mpl.rcParams.update({
        "figure.facecolor": SURFACE,
        "figure.dpi": 100,
        "savefig.facecolor": SURFACE,
        "savefig.dpi": 160,
        "axes.facecolor": SURFACE,
        "axes.edgecolor": AXIS,
        "axes.labelcolor": MUTED,
        "axes.titlecolor": INK,
        "axes.titlesize": 13,
        "axes.titleweight": "bold",
        "axes.titlelocation": "left",
        "axes.titlepad": 12,
        "axes.labelsize": 10,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "axes.grid": True,
        "axes.axisbelow": True,
        "axes.prop_cycle": cycler(color=SERIES),
        "grid.color": GRID,
        "grid.linewidth": 0.8,
        "xtick.color": MUTED,
        "ytick.color": MUTED,
        "xtick.labelsize": 9,
        "ytick.labelsize": 9,
        "text.color": INK,
        "font.family": "DejaVu Sans",
        "font.size": 10,
        "legend.frameon": False,
        "legend.fontsize": 9,
        "lines.linewidth": 2,
        "lines.solid_capstyle": "round",
        "svg.fonttype": "none",
        "pdf.fonttype": 42,
    })


def finish(fig, vis_id: str, formats=("png", "svg", "pdf"), footer: bool = True,
           out_dir: Path | None = None) -> list[Path]:
    """Add the synthetic-data footer and save the figure in each format."""
    out_dir = Path(out_dir) if out_dir else CHARTS
    out_dir.mkdir(parents=True, exist_ok=True)
    if footer:
        fig.text(0.995, 0.008,
                 f"{vis_id.upper()} · Synthetic data · The Data About Nothing",
                 ha="right", va="bottom", fontsize=7, color=MUTED, alpha=0.9)
    paths = []
    for ext in formats:
        path = out_dir / f"{vis_id.lower()}.{ext}"
        fig.savefig(path, metadata=_metadata(ext, vis_id))
        paths.append(path)
    import matplotlib.pyplot as plt
    plt.close(fig)
    return paths


def _metadata(ext: str, vis_id: str) -> dict:
    title = f"The Data About Nothing {vis_id.upper()} (synthetic data)"
    if ext == "png":
        return {"Title": title, "Software": "Matplotlib"}
    if ext == "pdf":
        return {"Title": title, "CreationDate": None, "ModDate": None}
    if ext == "svg":
        return {"Title": title, "Date": None}
    return {}


MONTH_NAMES = dict(zip(
    ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    ["January", "February", "March", "April", "May", "June", "July", "August",
     "September", "October", "November", "December"]))


# --- Number formatting ------------------------------------------------------
def thousands(value: float, decimals: int = 0) -> str:
    return f"{value:,.{decimals}f}"


def percent(value: float, decimals: int = 0) -> str:
    return f"{value:.{decimals}f}%"


# --- Deterministic random numbers ------------------------------------------
class Mulberry32:
    """Tiny seeded generator, mirrored bit-for-bit in ``src/data/prng.ts``.

    Only +, -, * and / are applied to its output, so the Python and JavaScript
    versions produce identical datasets for the same seed.
    """

    MASK = 0xFFFFFFFF

    def __init__(self, seed: int):
        self.a = seed & self.MASK

    def next(self) -> float:
        m = self.MASK
        self.a = (self.a + 0x6D2B79F5) & m
        a = self.a
        t = ((a ^ (a >> 15)) * (1 | a)) & m
        t = ((t + (((t ^ (t >> 7)) * (61 | t)) & m)) & m) ^ t
        return ((t ^ (t >> 14)) & m) / 4294967296

    def normal(self) -> float:
        """Approximate standard normal: the sum of twelve uniforms minus six."""
        total = 0.0
        for _ in range(12):
            total += self.next()
        return total - 6.0


def round1(value: float) -> float:
    """Round half up to one decimal (identical in Python and JavaScript)."""
    return math.floor(value * 10 + 0.5) / 10


def round0(value: float) -> int:
    return int(math.floor(value + 0.5))
