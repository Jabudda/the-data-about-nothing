"""VIS-011 · Custom Matplotlib Artists
The Policy Policy: a workflow diagram (Latté Larry)

A process map drawn from basic shapes: rounded boxes, circles, rectangles and
arrows, laid out by code from the step list. Based on the Matplotlib gallery
example "Reference for Matplotlib artists".
"""
import textwrap

import matplotlib.pyplot as plt
from matplotlib.patches import Circle, FancyArrowPatch, FancyBboxPatch, Rectangle

from tdan import EMERALD, GOLD_LIGHT, INK, MUTED, SURFACE, apply_theme, dataset, finish

COLUMNS = 3
BOX_W, BOX_H, GAP_X, GAP_Y = 3.0, 1.5, 0.9, 0.75


def step_box(ax, x, y, number, name, kind, seconds, longest):
    value_adding = kind == "Value-adding"
    color = EMERALD if value_adding else GOLD_LIGHT
    ax.add_patch(FancyBboxPatch(
        (x, y), BOX_W, BOX_H, boxstyle="round,pad=0.02,rounding_size=0.16",
        facecolor="#1f3a2d" if value_adding else "#252a33",
        edgecolor=color, linewidth=2.2 if value_adding else 1.2,
        linestyle="solid" if value_adding else (0, (5, 3))))
    ax.add_patch(Circle((x + 0.34, y + BOX_H - 0.34), 0.21, facecolor=color, edgecolor="none"))
    ax.text(x + 0.34, y + BOX_H - 0.35, str(number), ha="center", va="center", fontsize=9,
            fontweight="bold", color=SURFACE)
    ax.text(x + 0.66, y + BOX_H - 0.34, textwrap.fill(name, 23), va="center", fontsize=9, color=INK,
            linespacing=1.15)
    # A time bar inside the box: length is proportional to the step's duration.
    track = BOX_W - 0.5
    ax.add_patch(Rectangle((x + 0.25, y + 0.24), track, 0.14, facecolor="#343a46", edgecolor="none"))
    ax.add_patch(Rectangle((x + 0.25, y + 0.24), track * seconds / longest, 0.14,
                           facecolor=color, edgecolor="none"))
    ax.text(x + 0.25, y + 0.52, f"{seconds} s", fontsize=9, fontweight="bold", color=INK)


def arrow(ax, start, end, bend=0.0):
    ax.add_patch(FancyArrowPatch(start, end, arrowstyle="-|>", mutation_scale=13, color=MUTED,
                                 linewidth=1.3, connectionstyle=f"arc3,rad={bend}",
                                 shrinkA=3, shrinkB=3))


def render():
    apply_theme()
    rows = dataset("policy_workflow")["table"]["rows"]
    longest = max(row[2] for row in rows)
    total = sum(row[2] for row in rows)
    value = sum(row[2] for row in rows if row[1] == "Value-adding")

    fig, ax = plt.subplots(figsize=(9.8, 6.2))
    positions = []
    for i, (name, kind, seconds) in enumerate(rows):
        row_index = i // COLUMNS
        # Serpentine layout: odd rows run right to left, so each wrap is one short arrow.
        column_index = i % COLUMNS if row_index % 2 == 0 else COLUMNS - 1 - i % COLUMNS
        x = column_index * (BOX_W + GAP_X)
        y = -row_index * (BOX_H + GAP_Y)
        positions.append((x, y))
        step_box(ax, x, y, i + 1, name, kind, seconds, longest)
    for i in range(len(rows) - 1):
        (x0, y0), (x1, y1) = positions[i], positions[i + 1]
        if y0 != y1:                                    # down to the next row
            arrow(ax, (x0 + BOX_W / 2, y0), (x1 + BOX_W / 2, y1 + BOX_H))
        elif x1 > x0:                                   # left to right
            arrow(ax, (x0 + BOX_W, y0 + BOX_H / 2), (x1, y1 + BOX_H / 2))
        else:                                           # right to left
            arrow(ax, (x0, y0 + BOX_H / 2), (x1 + BOX_W, y1 + BOX_H / 2))

    width = COLUMNS * BOX_W + (COLUMNS - 1) * GAP_X
    bottom = min(y for _, y in positions)
    ax.text(0, bottom - 0.55, "■", color=EMERALD, fontsize=12, va="center")
    ax.text(0.3, bottom - 0.55, f"Value-adding: 3 steps, {value} seconds", fontsize=10, color=INK, va="center")
    ax.text(width / 2 - 0.3, bottom - 0.55, "■", color=GOLD_LIGHT, fontsize=12, va="center")
    ax.text(width / 2, bottom - 0.55, f"Policy steps (dashed): 6 steps, {total - value} seconds",
            fontsize=10, color=INK, va="center")
    ax.set(xlim=(-0.2, width + 0.2), ylim=(bottom - 0.95, BOX_H + 0.2))
    ax.set_aspect("equal")
    ax.axis("off")
    fig.suptitle(f"One coffee, nine steps, {total / 60:.1f} minutes: {value / total:.0%} of the time adds value",
                 x=0.03, ha="left", fontsize=13, fontweight="bold")
    fig.subplots_adjust(left=0.03, right=0.97, top=0.92, bottom=0.03)
    return fig


def main():
    return finish(render(), "vis-011")


if __name__ == "__main__":
    main()
