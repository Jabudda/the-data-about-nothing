"""VIS-028 · Dual-value chart labeling
Transactions by channel (Chemical Bank)

Every segment is labeled with the actual quantity on the first line and its
percentage on the second, so nobody has to calculate either one. Based on the
Matplotlib gallery example "A pie and a donut with labels".
"""
import math

import matplotlib.pyplot as plt

from tdan import INK, MUTED, SERIES, SURFACE, apply_theme, column, dataset, finish

SMALL = 6.0     # segments below this share get their label outside, with a leader line


def dual_label(value, total):
    """Quantity first (with thousands separators), percentage second."""
    return f"{value:,}\n{value / total:.1%}"


def render():
    apply_theme()
    data = dataset("transactions_by_channel")
    names, values = column(data, "Channel"), column(data, "Transactions")
    total = sum(values)

    fig, ax = plt.subplots(figsize=(8.6, 5.4))
    wedges, _ = ax.pie(values, colors=SERIES[:len(values)], startangle=90, counterclock=False,
                       wedgeprops=dict(width=0.46, edgecolor=SURFACE, linewidth=2))
    for wedge, name, value in zip(wedges, names, values):
        middle = math.radians((wedge.theta1 + wedge.theta2) / 2)
        x, y = math.cos(middle), math.sin(middle)
        share = value / total * 100
        side = "left" if x >= 0 else "right"
        if share >= SMALL:
            ax.text(0.77 * x, 0.77 * y, dual_label(value, total), ha="center", va="center",
                    fontsize=9.5, fontweight="bold", color="white", linespacing=1.3)
            ax.text(1.1 * x, 1.1 * y, name, ha=side, va="center", fontsize=10.5, color=INK)
        else:
            # Too small to hold two lines: move the label out and draw a leader line.
            ax.annotate(f"{name}\n{dual_label(value, total)}", xy=(0.98 * x, 0.98 * y),
                        xytext=(1.32 * x - 0.25, 1.32 * y), ha="right", va="center", fontsize=9.5,
                        color=INK, linespacing=1.3,
                        arrowprops=dict(arrowstyle="-", color=MUTED, linewidth=1, shrinkA=4, shrinkB=0))
    ax.text(0, 0.07, f"{total:,}", ha="center", va="center", fontsize=20, fontweight="bold", color=INK)
    ax.text(0, -0.16, "transactions", ha="center", va="center", fontsize=9.5, color=MUTED)
    ax.set(xlim=(-1.7, 1.7), ylim=(-1.2, 1.35))
    ax.set_aspect("equal")
    fig.suptitle("Count on the first line, share on the second", x=0.03, ha="left", fontsize=12.5,
                 fontweight="bold")
    fig.subplots_adjust(left=0.02, right=0.98, top=0.9, bottom=0.03)
    return fig


def main():
    return finish(render(), "vis-028")


if __name__ == "__main__":
    main()
