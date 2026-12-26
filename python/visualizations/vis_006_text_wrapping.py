"""VIS-006 · Dynamic text wrapping
The Automation That Created More Work (Kra-America)

An insight paragraph that rewraps itself to fit its column at any figure size.
Based on the Matplotlib gallery example "Auto-wrap text".
"""
import matplotlib.pyplot as plt
from matplotlib.text import Text

from tdan import BLUE, EMERALD, INK, MUTED, apply_theme, column, dataset, finish


class ColumnText(Text):
    """Text that wraps to a fixed column width instead of the figure edge.

    ``wrap=True`` normally wraps at the figure boundary. Overriding the width
    Matplotlib asks for lets the same mechanism wrap inside a narrower column.
    (``_get_wrap_line_width`` is a private hook: re-check it when upgrading.)
    """

    def __init__(self, *args, column_width=0.3, **kwargs):
        super().__init__(*args, wrap=True, **kwargs)
        self.column_width = column_width          # as a fraction of figure width

    def _get_wrap_line_width(self):
        return self.column_width * self.figure.bbox.width


def insight_text(before, after, activity):
    saved = max(zip([b - a for b, a in zip(before, after)], activity))
    added = [(a - b, name) for b, a, name in zip(before, after, activity) if a > b]
    extra = " and ".join(f"{name.lower()} added {hours}" for hours, name in sorted(added, reverse=True))
    return (f"The automation removed {saved[0]} hours a week of {saved[1].lower()}. "
            f"But {extra}. The team's week went from {sum(before)} hours to {sum(after)}: "
            f"a net increase of {sum(after) - sum(before)} hours. "
            "Measure the whole workflow, not only the step that was automated.")


def render(figsize=(9.6, 4.8)):
    apply_theme()
    data = dataset("automation")
    activity = column(data, "Activity")
    before = column(data, "Hours per week before")
    after = column(data, "Hours per week after")

    fig, ax = plt.subplots(figsize=figsize)
    y = range(len(activity))
    ax.barh([i - 0.19 for i in y], before, height=0.34, color=BLUE, label="Before")
    ax.barh([i + 0.19 for i in y], after, height=0.34, color=EMERALD, label="After")
    for i in y:
        ax.text(before[i] + 0.3, i - 0.19, f"{before[i]}", va="center", fontsize=9, color=INK)
        ax.text(after[i] + 0.3, i + 0.19, f"{after[i]}", va="center", fontsize=9, color=INK)
    ax.set_yticks(list(y), activity, color=INK)
    ax.invert_yaxis()
    ax.set(xlabel="Hours per week", xlim=(0, 16.5))
    ax.grid(axis="y", visible=False)
    ax.legend(loc="lower right")
    ax.set_title("Hours per week, before and after the automation")
    fig.subplots_adjust(left=0.24, right=0.62, top=0.88, bottom=0.14)

    fig.text(0.66, 0.86, "WHAT IT MEANS", fontsize=9, fontweight="bold", color=MUTED)
    note = ColumnText(0.66, 0.80, insight_text(before, after, activity), column_width=0.30,
                      ha="left", va="top", fontsize=11, color=INK, linespacing=1.45)
    fig.add_artist(note)
    return fig


def main():
    return finish(render(), "vis-006")


if __name__ == "__main__":
    main()
