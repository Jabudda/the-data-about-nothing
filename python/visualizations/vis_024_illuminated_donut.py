"""VIS-024 · Illuminated pie and donut charts
Imports vs. Exports: December revenue (Vandelay Industries)

The same donut twice: flat, then with a lighting filter and a soft shadow.
Lighting is a presentation effect; the angles and labels carry the data.
The lighting idea comes from the Matplotlib gallery example "SVG filter pie".
It is implemented here with the raster filters from "AGG filter" so that it
also appears in PNG output.
"""
import math

import matplotlib.pyplot as plt

from tdan import INK, MUTED, SERIES, SURFACE, apply_theme, dataset, finish
from tdan.effects import LightFilter, add_drop_shadow


def donut(ax, names, values, colors, lit=False):
    total = sum(values)
    wedges, _ = ax.pie(values, colors=colors, startangle=90, counterclock=False,
                       wedgeprops=dict(width=0.42, edgecolor=SURFACE, linewidth=2))
    for wedge, name, value in zip(wedges, names, values):
        if lit:
            wedge.set_agg_filter(LightFilter(sigma=5, fraction=0.55))
            wedge.set_rasterized(True)          # agg filters need pixels in SVG and PDF
            add_drop_shadow(ax, wedge, sigma=6, alpha=0.7, offset=(4, -5))
        # Direct labels: the name outside the wedge, the share inside it.
        middle = math.radians((wedge.theta1 + wedge.theta2) / 2)
        x, y = math.cos(middle), math.sin(middle)
        ax.text(1.12 * x, 1.12 * y, name, ha="left" if x >= 0 else "right", va="center",
                fontsize=10, color=INK)
        ax.text(0.79 * x, 0.79 * y, f"{value / total:.0%}", ha="center", va="center",
                fontsize=10, fontweight="bold", color="white", zorder=6)
    ax.text(0, 0.08, f"${total:,}K", ha="center", va="center", fontsize=17, fontweight="bold", color=INK)
    ax.text(0, -0.16, "December revenue", ha="center", va="center", fontsize=8.5, color=MUTED)
    ax.set(xlim=(-1.8, 1.8), ylim=(-1.22, 1.22))
    ax.set_aspect("equal")


def render(month: int = 11):
    apply_theme()
    table = dataset("trade")["table"]
    categories = table["columns"][1:]
    color_of = dict(zip(categories, SERIES))        # color follows the category, not its rank
    # Largest first, so the order of the wedges means something.
    values, names = zip(*sorted(zip(table["rows"][month][1:], categories), reverse=True))
    colors = [color_of[name] for name in names]
    total = sum(values)

    fig, (flat, lit) = plt.subplots(1, 2, figsize=(11, 4.9))
    donut(flat, names, values, colors)
    flat.set_title("Flat", fontsize=11, loc="center")
    donut(lit, names, values, colors, lit=True)
    lit.set_title("Illuminated: lighting filter and soft shadow", fontsize=11, loc="center")
    shares = dict(zip(names, values))
    fig.suptitle(f"Exports are now the largest part of revenue at {shares['Exports'] / total:.0%}, "
                 f"and {shares['Unclassified'] / total:.0%} of revenue is unclassified",
                 x=0.02, ha="left", fontsize=12.5, fontweight="bold")
    fig.subplots_adjust(left=0.02, right=0.98, top=0.86, bottom=0.04, wspace=0.05)
    return fig


def main():
    return finish(render(), "vis-024")


if __name__ == "__main__":
    main()
