"""VIS-026 · Stacked area charts
Imports vs. Exports (Vandelay Industries)

Bands stacked on each other show the total and what it is made of, month by
month. The second panel rescales every month to 100% so shares can be compared
directly. Based on the Matplotlib gallery example "Stackplots and streamgraphs".
"""
import matplotlib.pyplot as plt
import numpy as np

from tdan import INK, MUTED, SERIES, SURFACE, apply_theme, finish, frame


def stacked(ax, months, series, names, share=False):
    values = np.array(series, dtype=float)
    if share:
        values = values / values.sum(axis=0) * 100
    # The surface-colored edge separates the bands: a gap, not an outline.
    ax.stackplot(range(len(months)), values, colors=SERIES[:len(names)], edgecolor=SURFACE,
                 linewidth=1.5, alpha=0.92)
    # Name each band at its right-hand end instead of using a legend.
    tops = np.cumsum(values[:, -1])
    for name, top, height in zip(names, tops, values[:, -1]):
        ax.text(len(months) - 0.85, top - height / 2, name, va="center", fontsize=9.5, color=INK)
    ax.set_xticks(range(len(months)), months)
    ax.set_xlim(0, len(months) + 1.6)
    ax.grid(axis="x", visible=False)


def render():
    apply_theme()
    trade = frame("trade").set_index("Month")           # a pandas DataFrame, one column per type
    months = list(trade.index)
    names = list(trade.columns)
    series = [trade[name].tolist() for name in names]
    totals = trade.sum(axis=1).tolist()

    fig, (absolute, share) = plt.subplots(1, 2, figsize=(11.4, 4.9))
    stacked(absolute, months, series, names)
    absolute.set(ylabel="Revenue ($K)", ylim=(0, 760))
    absolute.set_title("Revenue: the total and its parts", fontsize=11)
    for i in (0, len(months) - 1):
        absolute.text(i, totals[i] + 14, f"${totals[i]}K", ha="left" if i == 0 else "center",
                      fontsize=9.5, fontweight="bold", color=INK)

    stacked(share, months, series, names, share=True)
    share.set(ylabel="Share of revenue", ylim=(0, 100))
    share.yaxis.set_major_formatter(lambda value, _: f"{value:.0f}%")
    share.set_title("The same data as shares of 100%", fontsize=11)
    first, last = series[0][0] / totals[0], series[0][-1] / totals[-1]
    fig.suptitle(f"Revenue grew {totals[-1] / totals[0] - 1:.0%} while imports fell from "
                 f"{first:.0%} of it to {last:.0%}", x=0.02, ha="left", fontsize=12.5, fontweight="bold")
    fig.text(0.02, 0.02, "Only the bottom band sits on a flat baseline. Judge the others by thickness.",
             fontsize=8.5, color=MUTED)
    fig.subplots_adjust(left=0.07, right=0.985, top=0.85, bottom=0.13, wspace=0.2)
    return fig


def main():
    return finish(render(), "vis-026")


if __name__ == "__main__":
    main()
