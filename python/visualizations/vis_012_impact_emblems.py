"""VIS-012 · Dynamic business impact emblems
Kra-America's results, as badges

A badge built from vector parts: two rings, a symbol parsed from SVG path data,
a number and text set around a circle. The symbols are interchangeable.
Inspired by the Matplotlib gallery example "Matplotlib logo", which also builds
a mark entirely from artists.
"""
import math

import matplotlib.pyplot as plt
from matplotlib.patches import Circle, PathPatch
from matplotlib.transforms import Affine2D

from tdan import EMERALD, GOLD_LIGHT, INK, MUTED, SURFACE, apply_theme, dataset, finish
from tdan.svgpath import icon_paths


def points_per_unit(ax) -> float:
    """How many points one data unit covers, for sizing strokes in data units."""
    fig = ax.figure
    fig.canvas.draw()
    (x0, _), (x1, _) = ax.transData.transform([(0, 0), (1, 0)])
    return (x1 - x0) * 72 / fig.dpi


def ring_text(ax, text, center, radius, color, size=8.5, top=True):
    """Set text around a circle, one rotated character at a time."""
    step = math.radians(5.4 * size / 8.5)
    start = (len(text) - 1) / 2 * step
    for i, char in enumerate(text):
        if top:
            angle = math.pi / 2 + start - i * step
            rotation = math.degrees(angle) - 90
        else:
            angle = -math.pi / 2 - start + i * step
            rotation = math.degrees(angle) + 90
        ax.text(center[0] + radius * math.cos(angle), center[1] + radius * math.sin(angle), char,
                ha="center", va="center", rotation=rotation, fontsize=size, color=color,
                fontweight="bold")


def emblem(ax, center, symbol, value, label, kind, color, scale):
    """Draw one badge. ``kind`` is 'Realized' or 'Estimated' and changes the ring."""
    estimated = kind.lower() == "estimated"
    ax.add_patch(Circle(center, 1.0, facecolor="#252a33", edgecolor=color, linewidth=2.5,
                        linestyle=(0, (4, 3)) if estimated else "solid"))
    ax.add_patch(Circle(center, 0.70, facecolor=SURFACE, edgecolor=color, linewidth=1))
    # The symbol keeps its proportions: one uniform scale, then a translation.
    place = Affine2D().scale(0.52).translate(center[0], center[1] + 0.24) + ax.transData
    for path in icon_paths(symbol):
        ax.add_patch(PathPatch(path, transform=place, facecolor="none", edgecolor=color,
                               linewidth=2 / 24 * 0.52 * scale, capstyle="round", joinstyle="round"))
    ax.text(center[0], center[1] - 0.25, value, ha="center", va="center", fontsize=19,
            fontweight="bold", color=INK)
    ring_text(ax, label.upper(), center, 0.85, INK, top=True)
    ring_text(ax, kind.upper(), center, 0.85, color if not estimated else MUTED, top=False)


def render():
    apply_theme()
    metrics = {m["key"]: m for m in dataset("org_monthly")["orgs"]["kra-america"]["metrics"]}
    latest = {key: m["values"][-1] for key, m in metrics.items()}
    badges = [
        ("dollar", f"${latest['savings_real']}K", "Cost savings", "Realized", EMERALD),
        ("dollar", f"${latest['savings_est']}K", "Cost savings", "Estimated", GOLD_LIGHT),
        ("clock", f"{latest['time_saved']} hrs", "Time saved a month", "Estimated", GOLD_LIGHT),
        ("robot", f"{latest['automations']}", "Tasks automated", "Realized", EMERALD),
    ]
    fig, ax = plt.subplots(figsize=(10, 3.9))
    ax.set(xlim=(-1.25, 3 * 2.45 + 1.25), ylim=(-1.55, 1.35))
    ax.set_aspect("equal")
    ax.axis("off")
    fig.subplots_adjust(left=0.01, right=0.99, top=0.93, bottom=0.02)
    scale = points_per_unit(ax)
    for i, (symbol, value, label, kind, color) in enumerate(badges):
        emblem(ax, (i * 2.45, 0), symbol, value, label, kind, color, scale)
    ax.text(-1.05, -1.38, "Solid ring = realized result.   Dashed ring = estimate, not yet earned.",
            fontsize=9.5, color=MUTED)
    return fig


def main():
    return finish(render(), "vis-012")


if __name__ == "__main__":
    main()
