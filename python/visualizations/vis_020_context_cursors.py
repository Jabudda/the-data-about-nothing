"""VIS-020 · Context-sensitive cursors
Vandelay Industries revenue dashboard

The mouse pointer changes as it crosses regions of the figure, telling the
reader what each region does. Run with ``--show`` to feel it; the saved image
labels each region with the cursor it sets. Based on the Matplotlib gallery
example "Mouse Cursor".
"""
import sys

import matplotlib.pyplot as plt
from matplotlib.backend_tools import Cursors

from tdan import GOLD_LIGHT, INK, MUTED, SERIES, apply_theme, dataset, finish

# region name: (cursor, what the cursor promises)
REGIONS = {
    "plot": (Cursors.SELECT_REGION, "Crosshair: read values here"),
    "legend": (Cursors.HAND, "Hand: click a name to show or hide it"),
    "range": (Cursors.RESIZE_HORIZONTAL, "Resize arrows: drag to change the months shown"),
    "total": (Cursors.WAIT, "Busy: this total is being recalculated"),
}


def render():
    apply_theme()
    table = dataset("trade")["table"]
    months = [row[0] for row in table["rows"]]
    names = table["columns"][1:]

    fig = plt.figure(figsize=(10, 5.2))
    axes = {
        "plot": fig.add_axes([0.08, 0.3, 0.6, 0.56]),
        "legend": fig.add_axes([0.73, 0.5, 0.25, 0.36]),
        "range": fig.add_axes([0.08, 0.09, 0.6, 0.09]),
        "total": fig.add_axes([0.73, 0.09, 0.25, 0.3]),
    }
    plot = axes["plot"]
    for k, name in enumerate(names):
        plot.plot(months, [row[k + 1] for row in table["rows"]], color=SERIES[k])
    plot.set_ylabel("Revenue ($K)")
    plot.grid(axis="x", visible=False)
    plot.set_title("Revenue by shipment type")

    for name, ax in axes.items():
        if name != "plot":
            ax.set(xticks=[], yticks=[], xlim=(0, 1), ylim=(0, 1))
            ax.grid(visible=False)
            for spine in ax.spines.values():
                spine.set_visible(True)
                spine.set_edgecolor("#343a46")
        # A label in each region says which cursor it sets and why.
        ax.text(0.03, 0.04 if name != "plot" else 0.95, REGIONS[name][1], transform=ax.transAxes,
                fontsize=8.5, color=GOLD_LIGHT, va="bottom" if name != "plot" else "top")

    for k, name in enumerate(names):
        y = 0.86 - k * 0.17
        axes["legend"].plot([0.06, 0.16], [y, y], color=SERIES[k], linewidth=3)
        axes["legend"].text(0.22, y, name, va="center", fontsize=10, color=INK)
    axes["range"].barh([0.62], [0.72], left=[0.14], height=0.3, color="#343a46")
    for edge in (0.14, 0.86):
        axes["range"].plot([edge, edge], [0.4, 0.84], color=INK, linewidth=3)
    axes["range"].text(0.5, 0.62, "Jan to Dec", ha="center", va="center", fontsize=9, color=INK)
    total = sum(table["rows"][-1][1:])
    axes["total"].text(0.5, 0.62, f"${total}K", ha="center", va="center", fontsize=24,
                       fontweight="bold", color=INK)
    axes["total"].text(0.5, 0.36, "December revenue", ha="center", va="center", fontsize=9, color=MUTED)

    def on_move(event):
        # The whole technique: look up the region under the pointer, set its cursor.
        for name, ax in axes.items():
            if event.inaxes is ax:
                fig.canvas.set_cursor(REGIONS[name][0])
                return
        fig.canvas.set_cursor(Cursors.POINTER)

    fig.canvas.mpl_connect("motion_notify_event", on_move)
    fig.suptitle("Each region sets its own cursor (a cursor is a hint, so each region is labeled too)",
                 x=0.02, y=0.97, ha="left", fontsize=12, fontweight="bold")
    return fig


def main():
    return finish(render(), "vis-020")


if __name__ == "__main__":
    if "--show" in sys.argv:
        render()
        plt.show()
    else:
        main()
