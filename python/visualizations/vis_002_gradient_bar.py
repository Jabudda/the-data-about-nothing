"""VIS-002 · Gradient bar chart
The Coffee Feud: Latté Larry's KPI scorecard

Each bar is an image of a color gradient, stretched to the bar's extent. The
gradient is decoration only: bar length carries the value. Based on the
Matplotlib gallery example "Bar chart with gradients".
"""
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import LinearSegmentedColormap

from tdan import EMERALD, INK, MUTED, apply_theme, column, dataset, finish

# One hue, dark to bright. A red-to-green fade would wrongly suggest
# good and bad zones along the bar.
FADE = LinearSegmentedColormap.from_list("emerald_fade", ["#125c38", EMERALD])


def gradient_bar(ax, left, right, center, height, cmap=FADE):
    """Draw one horizontal bar as a left-to-right gradient image."""
    ramp = np.linspace(0, 1, 256).reshape(1, -1)
    ax.imshow(ramp, extent=(left, right, center - height / 2, center + height / 2),
              cmap=cmap, aspect="auto", zorder=2, interpolation="bicubic")


def render(target=100.0):
    apply_theme()
    data = dataset("ll_scorecard")
    rows = sorted(zip(column(data, "Attainment (%)"), column(data, "KPI"),
                      column(data, "Actual"), column(data, "Target"), column(data, "Unit")))
    fig, ax = plt.subplots(figsize=(9, 4.6))
    for y, (attainment, kpi, actual, goal, unit) in enumerate(rows):
        gradient_bar(ax, 0, attainment, y, 0.5)
        ax.text(attainment + 1.5, y, f"{attainment:.0f}%", va="center", fontsize=10,
                fontweight="bold", color=INK)
        ax.text(-2, y - 0.02, kpi, va="center", ha="right", fontsize=10, color=INK)
        shown = "%" if unit == "%" else f" {unit}"
        ax.text(-2, y - 0.33, f"{actual:g}{shown} vs target {goal:g}{shown}", va="center", ha="right",
                fontsize=8, color=MUTED)

    # Reference line: dashed, in the secondary text color, never a series color.
    ax.axvline(target, color=MUTED, linestyle=(0, (6, 4)), linewidth=1.5, zorder=3)
    ax.text(target + 1.2, -0.62, f"Target = {target:.0f}%", ha="left", va="center",
            fontsize=9, color=MUTED)

    ax.set(xlim=(0, 122), ylim=(-0.75, len(rows) - 0.2), yticks=[],
           xlabel="Attainment: actual as a percentage of target (inverted where lower is better)")
    ax.grid(axis="y", visible=False)
    ax.spines["left"].set_visible(False)
    ax.set_title("Four KPIs are near target. Wait time reaches 61% of it.")
    fig.subplots_adjust(left=0.27, right=0.97, top=0.88, bottom=0.16)
    return fig


def main():
    return finish(render(), "vis-002")


if __name__ == "__main__":
    main()
