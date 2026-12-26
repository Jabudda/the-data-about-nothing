"""VIS-010 · Styled text boxes and callouts
Process errors by month (Chemical Bank)

Routine months stay quiet. Exceptions get a boxed note with an arrow, and the
recommended action gets its own arrow-shaped box. Based on the Matplotlib
gallery examples "Styling text boxes" and "Drawing fancy boxes".
"""
import statistics

import matplotlib.pyplot as plt

from tdan import BLUE, GOLD_LIGHT, INK, MUTED, SURFACE, apply_theme, dataset, finish

NOTES = {      # month: (note text, where to put the box in data coordinates)
    "Mar": ("Quarter-end close:\nvolumes up, reviews rushed", (0.75, 625)),
    "Sep": ("Quarter-end close again,\nplus a new form released\nthe same week", (5.6, 650)),
}


def render():
    apply_theme()
    monthly = dataset("org_monthly")["orgs"]["chemical-bank"]
    metric = next(m for m in monthly["metrics"] if m["key"] == "errors")
    months, errors, target = monthly["months"], metric["values"], metric["target"]

    # The rule for "exception": more than 1.5 standard deviations above the median.
    limit = statistics.median(errors) + 1.5 * statistics.pstdev(errors)
    exceptions = [i for i, v in enumerate(errors) if v > limit]

    fig, ax = plt.subplots(figsize=(9.4, 5))
    bars = ax.bar(months, errors, width=0.5, color=BLUE)
    for i in exceptions:
        bars[i].set_color(GOLD_LIGHT)                    # emphasis, repeated by the callout text
        ax.text(i, errors[i] + 8, f"{errors[i]}", ha="center", fontsize=10, fontweight="bold", color=INK)
        ax.annotate(
            NOTES[months[i]][0], xy=(i, errors[i] + 34), xytext=NOTES[months[i]][1],
            fontsize=9.5, color=INK, ha="center", va="center", linespacing=1.4,
            bbox=dict(boxstyle="round,pad=0.6,rounding_size=0.8", facecolor="#252a33",
                      edgecolor=GOLD_LIGHT, linewidth=1.2),
            arrowprops=dict(arrowstyle="-|>", color=GOLD_LIGHT, linewidth=1.3,
                            connectionstyle="arc3,rad=-0.2", shrinkB=2))

    ax.axhline(target, color=MUTED, linestyle=(0, (6, 4)), linewidth=1.5)
    ax.text(11.7, target, f"Target\n{target}", ha="left", va="center", fontsize=9, color=MUTED,
            clip_on=False)

    # An arrow-shaped box carries the recommended action.
    ax.text(0.985, 0.94, "Action: add a second reviewer in the last week of each quarter",
            transform=ax.transAxes, ha="right", va="center", fontsize=10, color=SURFACE,
            fontweight="bold",
            bbox=dict(boxstyle="rarrow,pad=0.45", facecolor=GOLD_LIGHT, edgecolor="none"))

    ax.set(ylim=(0, 820), ylabel="Process errors", xlim=(-0.7, 11.6))
    ax.grid(axis="x", visible=False)
    ax.set_title("Errors spike at quarter end; every other month is routine")
    fig.subplots_adjust(left=0.08, right=0.93, top=0.9, bottom=0.09)
    return fig


def main():
    return finish(render(), "vis-010")


if __name__ == "__main__":
    main()
