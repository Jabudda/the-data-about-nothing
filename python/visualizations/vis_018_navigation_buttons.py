"""VIS-018 · Interactive navigation buttons
The Annual Review of Nothing (all five organizations)

Previous and Next buttons step through the quarters without rebuilding the
figure. Run with ``--show`` in a desktop session to click them; the saved image
shows the third quarter. Based on the Matplotlib gallery example "Buttons".
"""
import sys

import matplotlib.pyplot as plt
from matplotlib.widgets import Button

from tdan import EMERALD, INK, MUTED, SERIES, apply_theme, dataset, finish


class QuarterNavigator:
    def __init__(self, fig, ax, rows, start=2):
        self.fig, self.ax = fig, ax
        self.companies = list(dict.fromkeys(row[0] for row in rows))
        self.quarters = list(dict.fromkeys(row[1] for row in rows))
        self.rows = {(row[0], row[1]): row for row in rows}
        self.index = start
        self.top = max(row[2] for row in rows) * 1.12        # fixed scale for every quarter
        previous_axes = fig.add_axes([0.70, 0.045, 0.12, 0.07])
        next_axes = fig.add_axes([0.84, 0.045, 0.12, 0.07])
        look = dict(color="#252a33", hovercolor="#343a46")
        self.previous = Button(previous_axes, "◀  Previous", **look)
        self.next = Button(next_axes, "Next  ▶", **look)
        for button in (self.previous, self.next):
            button.label.set_color(INK)
            button.label.set_fontsize(10)
            for spine in button.ax.spines.values():
                spine.set_edgecolor(EMERALD)
        self.previous.on_clicked(lambda event: self.step(-1))
        self.next.on_clicked(lambda event: self.step(+1))
        self.draw()

    def step(self, change):
        self.index = min(max(self.index + change, 0), len(self.quarters) - 1)
        self.draw()
        self.fig.canvas.draw_idle()

    def draw(self):
        ax, quarter = self.ax, self.quarters[self.index]
        ax.clear()
        revenue = [self.rows[(c, quarter)][2] for c in self.companies]
        bars = ax.bar(self.companies, revenue, width=0.5, color=SERIES[1])
        for bar, company in zip(bars, self.companies):
            row = self.rows[(company, quarter)]
            ax.text(bar.get_x() + bar.get_width() / 2, bar.get_height() + self.top * 0.015,
                    f"${row[2]:,}K", ha="center", fontsize=10, fontweight="bold", color=INK)
        ax.set(ylim=(0, self.top), ylabel="Revenue ($K)")
        ax.yaxis.set_major_formatter(lambda value, _: f"{value:,.0f}")
        ax.grid(axis="x", visible=False)
        ax.tick_params(axis="x", colors=INK)
        ax.set_title(f"Revenue by organization · {quarter}   (period {self.index + 1} of {len(self.quarters)})")
        # Dim a button when there is nowhere further to go.
        self.previous.label.set_alpha(0.35 if self.index == 0 else 1)
        self.next.label.set_alpha(0.35 if self.index == len(self.quarters) - 1 else 1)


def render(start=2):
    apply_theme()
    rows = dataset("annual_review")["table"]["rows"]
    fig, ax = plt.subplots(figsize=(9.2, 5))
    fig.subplots_adjust(left=0.1, right=0.97, top=0.9, bottom=0.2)
    fig._navigator = QuarterNavigator(fig, ax, rows, start)   # keep a reference alive
    fig.text(0.1, 0.07, "The vertical scale is fixed, so bars are comparable between quarters.",
             fontsize=8.5, color=MUTED)
    return fig


def main():
    return finish(render(), "vis-018")


if __name__ == "__main__":
    if "--show" in sys.argv:
        render()
        plt.show()
    else:
        main()
