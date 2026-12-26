"""VIS-029 · Direct category labeling
The Secret Cost of Free Refills (Mocha Joe)

Each segment's name sits beside it, joined by a leader line, so there is no
legend to consult and no color to match. Based on the Matplotlib gallery
example "A pie and a donut with labels".
"""
import math

import matplotlib.pyplot as plt

from tdan import INK, MUTED, SERIES, SURFACE, apply_theme, column, dataset, finish


def spread(positions, gap):
    """Nudge label heights apart so that neighbors are at least ``gap`` apart."""
    order = sorted(range(len(positions)), key=lambda i: positions[i])
    placed = list(positions)
    for previous, current in zip(order, order[1:]):
        if placed[current] - placed[previous] < gap:
            placed[current] = placed[previous] + gap
    return placed


def render():
    apply_theme()
    data = dataset("refills")
    names, costs = column(data, "Cost component"), column(data, "Monthly cost ($)")
    total = sum(costs)

    fig, ax = plt.subplots(figsize=(9, 5.4))
    wedges, _ = ax.pie(costs, colors=SERIES[:len(costs)], startangle=90, counterclock=False,
                       wedgeprops=dict(width=0.42, edgecolor=SURFACE, linewidth=2))
    angles = [(wedge.theta1 + wedge.theta2) / 2 for wedge in wedges]
    points = [(math.cos(math.radians(a)), math.sin(math.radians(a))) for a in angles]
    # Work out label heights for each side separately, then keep them from colliding.
    heights = [1.25 * y for _, y in points]
    for side in (1, -1):
        members = [i for i, (x, _) in enumerate(points) if (1 if x >= 0 else -1) == side]
        for i, height in zip(members, spread([heights[i] for i in members], 0.34)):
            heights[i] = height
    for (x, y), middle, height, name, cost in zip(points, angles, heights, names, costs):
        side = 1 if x >= 0 else -1
        # An elbow connector: out from the wedge, then level to the label.
        ax.annotate(f"{name}\n{cost / total:.0%}", xy=(x, y), xytext=(1.4 * side, height),
                    ha="left" if side > 0 else "right", va="center", fontsize=10, color=INK,
                    linespacing=1.35,
                    arrowprops=dict(arrowstyle="-", color=MUTED, linewidth=1, shrinkA=6, shrinkB=1,
                                    connectionstyle=f"angle,angleA=0,angleB={middle}"))
    ax.text(0, 0.07, f"${total:,}", ha="center", va="center", fontsize=20, fontweight="bold", color=INK)
    ax.text(0, -0.16, "a month", ha="center", va="center", fontsize=9.5, color=MUTED)
    ax.set(xlim=(-2.4, 2.4), ylim=(-1.4, 1.7))
    ax.set_aspect("equal")
    per_refill = total / data["refills_poured"]
    fig.suptitle(f"Free refills cost ${total:,} a month, about {per_refill * 100:.0f} cents each. "
                 "The largest part is labor.", x=0.03, ha="left", fontsize=12.5, fontweight="bold")
    fig.subplots_adjust(left=0.02, right=0.98, top=0.9, bottom=0.03)
    return fig


def main():
    return finish(render(), "vis-029")


if __name__ == "__main__":
    main()
