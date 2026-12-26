"""VIS-003 · Likert-scale stacked bar chart
The Rules Nobody Read (Latté Larry)

A diverging stacked bar: disagreement extends left of the center line and
agreement extends right, with neutral split across the middle. Based on the
Matplotlib gallery example "Discrete distribution as horizontal bar chart".
"""
import textwrap

import matplotlib.pyplot as plt
import numpy as np

from tdan import INK, LIKERT, MUTED, SURFACE, apply_theme, dataset, finish

OPTIONS = ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"]


def render():
    apply_theme()
    table = dataset("survey")["table"]
    statements = [row[0] for row in table["rows"]]
    values = np.array([row[2:] for row in table["rows"]], dtype=float)
    unfavorable = values[:, 0] + values[:, 1]
    favorable = values[:, 3] + values[:, 4]
    # Shift every bar so the middle of "Neutral" sits on zero.
    starts = -(unfavorable + values[:, 2] / 2)

    fig, ax = plt.subplots(figsize=(10, 5))
    y = np.arange(len(statements))
    left = starts.copy()
    for k, option in enumerate(OPTIONS):
        bars = ax.barh(y, values[:, k], left=left, height=0.56, color=LIKERT[k], label=option,
                       edgecolor=SURFACE, linewidth=2)   # the edge is a gap, not an outline
        for rect, value in zip(bars, values[:, k]):
            if value >= 8:                                 # label only where it fits
                ax.text(rect.get_x() + rect.get_width() / 2, rect.get_y() + rect.get_height() / 2,
                        f"{value:.0f}", ha="center", va="center", fontsize=8.5, color="white")
        left += values[:, k]

    for i in range(len(statements)):
        ax.text(-88, i, f"{unfavorable[i]:.0f}%", ha="right", va="center", fontsize=10,
                fontweight="bold", color=INK)
        ax.text(88, i, f"{favorable[i]:.0f}%", ha="left", va="center", fontsize=10,
                fontweight="bold", color=INK)
    ax.text(-88, -0.75, "Unfavorable", ha="right", fontsize=8.5, color=MUTED)
    ax.text(88, -0.75, "Favorable", ha="left", fontsize=8.5, color=MUTED)

    ax.axvline(0, color=MUTED, linewidth=1)
    ax.set_yticks(y, [textwrap.fill(s, 26) for s in statements], color=INK, fontsize=9.5)
    ax.invert_yaxis()
    ax.set(xlim=(-100, 100), xlabel="Percentage of respondents")
    ax.set_xticks(range(-75, 76, 25), [f"{abs(t)}%" for t in range(-75, 76, 25)])
    ax.grid(axis="y", visible=False)
    ax.tick_params(axis="y", length=0)
    ax.spines["left"].set_visible(False)
    ax.legend(ncols=5, loc="lower center", bbox_to_anchor=(0.5, 1.0), columnspacing=1.2,
              handlelength=1.1, handleheight=1.1)
    fig.suptitle("Customers like the staff and reject the wait; two rules split the room",
                 x=0.02, ha="left", fontsize=13, fontweight="bold")
    fig.subplots_adjust(left=0.23, right=0.97, top=0.83, bottom=0.13)
    return fig


def main():
    return finish(render(), "vis-003")


if __name__ == "__main__":
    main()
