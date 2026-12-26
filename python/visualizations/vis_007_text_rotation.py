"""VIS-007 · Data-aligned text rotation
The Decline of the Loyalty Card (Mocha Joe)

Labels that follow the slope of the line, with the angle computed from the
data so it stays right when the figure is resized. Based on the Matplotlib
gallery example "Text rotation angle in data coordinates".
"""
import math

import matplotlib.pyplot as plt

from tdan import EMERALD, INK, MUTED, apply_theme, column, dataset, finish


def label_along(ax, x0, y0, x1, y1, text, lift=0.0, **kwargs):
    """Place ``text`` at the middle of a segment, rotated to the segment's slope."""
    angle = math.degrees(math.atan2(y1 - y0, x1 - x0))       # angle in DATA units
    ax.text((x0 + x1) / 2, (y0 + y1) / 2 + lift, text, ha="center", va="bottom",
            rotation=angle, rotation_mode="anchor",
            transform_rotates_text=True,                      # convert to a screen angle at draw time
            **kwargs)


def render(figsize=(9, 4.8)):
    apply_theme()
    data = dataset("loyalty")
    months = column(data, "Month")
    active = column(data, "Active members")
    event = data["event"]["index"]
    x = list(range(len(months)))

    fig, ax = plt.subplots(figsize=figsize)
    ax.plot(x, active, color=EMERALD, marker="o", markersize=5, markeredgecolor="#1d2128",
            markeredgewidth=1.5)
    ax.axvline(event, color=MUTED, linestyle=(0, (6, 4)), linewidth=1.5)
    ax.text(event + 0.15, 1480, data["event"]["label"], fontsize=9, color=MUTED, va="top")

    peak = active.index(max(active))
    label_along(ax, x[0], active[0], x[peak], active[peak],
                f"Slow growth: +{active[peak] - active[0]} members", lift=-95, fontsize=10, color=INK)
    drop = (active[-1] - active[peak]) / active[peak] * 100
    label_along(ax, x[event + 1], active[event + 1], x[-1], active[-1],
                f"After the change: {drop:.0f}% in {len(x) - 1 - peak} months",
                lift=28, fontsize=10, color=INK, fontweight="bold")

    ax.text(x[-1] + 0.2, active[-1], f"{active[-1]:,}", va="center", fontsize=10, color=INK)
    ax.text(x[peak], active[peak] + 45, f"{active[peak]:,}", ha="center", fontsize=10, color=INK)
    ax.set_xticks(x, months)
    ax.set(ylim=(0, 1500), xlim=(-0.4, 11.9), ylabel="Active loyalty members")
    ax.grid(axis="x", visible=False)
    ax.set_title("Loyalty membership fell every month after the stamp change")
    fig.subplots_adjust(left=0.09, right=0.97, top=0.9, bottom=0.1)
    return fig


def main():
    return finish(render(), "vis-007")


if __name__ == "__main__":
    main()
