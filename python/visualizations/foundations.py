"""Foundational charts: bar, line, scatter, histogram, box plot and waterfall.

These are the plain forms that the 31 components are compared against. Each
function draws one chart from the registry data with no effects at all.
"""
import statistics

import matplotlib.pyplot as plt
import numpy as np

from tdan import (BLUE, CORAL, EMERALD, GOLD_LIGHT, INK, MUTED, SERIES, apply_theme, column,
                  dataset, finish, frame)


def bar_chart():
    """The Coffee Feud: one panel per KPI, because the units differ."""
    apply_theme()
    rows = dataset("coffee_feud")["table"]["rows"][:2]
    fig, axes = plt.subplots(1, 2, figsize=(9, 4.4))
    for ax, (metric, unit, larry, joe, better) in zip(axes, rows):
        bars = ax.bar(["Latté Larry", "Mocha Joe"], [larry, joe], width=0.45, color=[BLUE, EMERALD])
        for bar, value in zip(bars, (larry, joe)):
            ax.text(bar.get_x() + bar.get_width() / 2, value, f"{value}{'%' if unit == '%' else ' min'}",
                    ha="center", va="bottom", fontsize=11, fontweight="bold", color=INK)
        ax.set_ylim(0, 100 if unit == "%" else 10)       # bars start at zero
        ax.set_title(f"{metric} ({better.lower()} is better)", fontsize=10.5)
        ax.grid(axis="x", visible=False)
        ax.tick_params(axis="x", colors=INK)
    fig.suptitle("Each shop wins one: the answer depends on the KPI", x=0.02, ha="left",
                 fontsize=12.5, fontweight="bold")
    fig.subplots_adjust(left=0.07, right=0.97, top=0.82, bottom=0.09, wspace=0.22)
    return fig


def line_chart():
    """The Forecast Nobody Questioned."""
    apply_theme()
    data = dataset("forecast")
    months = column(data, "Month")
    forecast, actual = column(data, "Forecast (units)"), column(data, "Actual (units)")
    fig, ax = plt.subplots(figsize=(9, 4.6))
    ax.plot(months, forecast, color=BLUE, linestyle=(0, (5, 3)))
    ax.plot(months, actual, color=EMERALD)
    ax.text(11.15, forecast[-1], f"Forecast {forecast[-1]:,}", va="center", fontsize=10, color=INK)
    ax.text(11.15, actual[-1], f"Actual {actual[-1]:,}", va="center", fontsize=10, color=INK)
    ax.set(ylim=(0, 2500), xlim=(-0.3, 13.2), ylabel="Units sold")
    ax.yaxis.set_major_formatter(lambda value, _: f"{value:,.0f}")
    ax.grid(axis="x", visible=False)
    gap = (forecast[-1] - actual[-1]) / actual[-1]
    ax.set_title(f"By December the forecast was {gap:.0%} above actual sales")
    fig.subplots_adjust(left=0.09, right=0.97, top=0.9, bottom=0.09)
    return fig


def scatter_plot():
    """The Unnecessary Meeting Index."""
    apply_theme()
    data = dataset("meeting_index")
    meetings = np.array(column(data, "Weekly meeting hours"))
    delivered = np.array(column(data, "Deliverables per quarter"))
    fig, ax = plt.subplots(figsize=(8.6, 4.8))
    ax.scatter(meetings, delivered, s=60, color=BLUE, edgecolors="#1d2128", linewidths=1.5)
    slope, intercept = np.polyfit(meetings, delivered, 1)
    xs = np.array([meetings.min(), meetings.max()])
    ax.plot(xs, slope * xs + intercept, color=MUTED, linestyle=(0, (6, 4)), linewidth=1.5)
    r = np.corrcoef(meetings, delivered)[0, 1]
    ax.set(xlabel="Weekly meeting hours", ylabel="Deliverables per quarter")
    ax.set_title(f"Meetings and deliverables rise together (r = {r:.2f}). That is not a cause.")
    fig.subplots_adjust(left=0.09, right=0.97, top=0.9, bottom=0.13)
    return fig


def histogram():
    """The Customer Service Black Hole."""
    apply_theme()
    waits = column(dataset("wait_times"), "Minutes on hold")
    mean, median = statistics.mean(waits), statistics.median(waits)
    over = sum(1 for w in waits if w > 15) / len(waits)
    fig, ax = plt.subplots(figsize=(9, 4.6))
    ax.hist(waits, bins=np.arange(0, 58, 2), color=BLUE, edgecolor="#1d2128", linewidth=1.5)
    for value, label, color, y in ((median, f"Median {median:.1f} min", EMERALD, 0.9),
                                   (mean, f"Mean {mean:.1f} min", GOLD_LIGHT, 0.78)):
        ax.axvline(value, color=color, linestyle=(0, (6, 4)), linewidth=1.5)
        ax.text(value + 0.6, ax.get_ylim()[1] * y, label, fontsize=10, color=INK)
    ax.axvspan(15, 56, color=CORAL, alpha=0.08)
    ax.text(35, ax.get_ylim()[1] * 0.4, f"{over:.0%} of contacts\nwait over 15 minutes", ha="center",
            fontsize=10, color=INK)
    ax.set(xlabel="Minutes on hold", ylabel="Contacts", xlim=(0, 56))
    ax.grid(axis="x", visible=False)
    ax.set_title("Most contacts are answered fast. The average is set by the ones that are not.")
    fig.subplots_adjust(left=0.08, right=0.97, top=0.9, bottom=0.13)
    return fig


def box_plot():
    """Hold times by channel."""
    apply_theme()
    waits = frame("wait_times")                       # a pandas DataFrame
    names = ["Phone", "Branch", "Chat"]
    by_channel = waits.groupby("Channel")["Minutes on hold"]
    groups = [by_channel.get_group(name).to_numpy() for name in names]
    fig, ax = plt.subplots(figsize=(9, 4.4))
    ax.boxplot(groups, vert=False, widths=0.45, patch_artist=True,
               boxprops=dict(facecolor="#25405f", edgecolor=BLUE, linewidth=1.5),
               medianprops=dict(color=GOLD_LIGHT, linewidth=2),
               whiskerprops=dict(color=BLUE, linewidth=1.5), capprops=dict(color=BLUE, linewidth=1.5),
               flierprops=dict(marker="o", markersize=4, markerfacecolor=CORAL, markeredgecolor="none",
                               alpha=0.7))
    ax.set_yticks([1, 2, 3], names, color=INK)
    ax.invert_yaxis()
    ax.set(xlabel="Minutes on hold")
    ax.grid(axis="y", visible=False)
    ax.set_title("Typical waits are similar by channel. Phone has the most long waits.")
    fig.text(0.09, 0.055, "Box = middle half of contacts, gold line = median, dots = waits beyond 1.5 box lengths.",
             fontsize=8.5, color=MUTED)
    fig.subplots_adjust(left=0.09, right=0.97, top=0.9, bottom=0.24)
    return fig


def waterfall():
    """The Invisible Inventory."""
    apply_theme()
    rows = dataset("inventory")["table"]["rows"]
    fig, ax = plt.subplots(figsize=(9, 4.8))
    running = 0
    for i, (name, units, kind) in enumerate(rows):
        if kind == "Total":
            bottom, height, color = 0, units, SERIES[1]
            running = units
        else:
            bottom, height = running + units, -units
            color = CORAL if "Unexplained" in name else MUTED
            ax.plot([i - 1 + 0.28, i + 0.28], [running, running], color=MUTED, linewidth=1)
            running += units
        ax.bar(i, height, bottom=bottom, width=0.56, color=color)
        ax.text(i, bottom + height + 14, f"{units:+,}" if kind == "Change" else f"{units:,}",
                ha="center", fontsize=10.5, fontweight="bold", color=INK)
    ax.set_xticks(range(len(rows)), [r[0].replace(" ", "\n", 1) for r in rows], color=INK, fontsize=9)
    ax.set(ylim=(0, 1120), ylabel="Units")
    ax.yaxis.set_major_formatter(lambda value, _: f"{value:,.0f}")
    ax.grid(axis="x", visible=False)
    unexplained = abs(next(r[1] for r in rows if "Unexplained" in r[0]))
    decline = rows[0][1] - rows[-1][1]
    ax.set_title(f"{unexplained} of the {decline} units lost have no explanation: {unexplained / decline:.0%} of the decline")
    fig.subplots_adjust(left=0.09, right=0.97, top=0.9, bottom=0.15)
    return fig


CHARTS_BY_ID = {
    "foundation-bar": bar_chart, "foundation-line": line_chart, "foundation-scatter": scatter_plot,
    "foundation-histogram": histogram, "foundation-box": box_plot, "foundation-waterfall": waterfall,
}


def main():
    paths = []
    for chart_id, build in CHARTS_BY_ID.items():
        fig = build()
        fig.text(0.995, 0.008, f"{chart_id.upper()} · Synthetic data · The Data About Nothing",
                 ha="right", va="bottom", fontsize=7, color=MUTED, alpha=0.9)
        paths += finish(fig, chart_id, footer=False)
    return paths


if __name__ == "__main__":
    main()
