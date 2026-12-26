"""VIS-019 · Custom interactive menus
A reporting portal for Chemical Bank

A menu drawn from rectangles and text. Hovering highlights an item and clicking
it switches the chart to that report. Run with ``--show`` to use it; the saved
image shows one item selected and another under the pointer. Based on the
Matplotlib gallery example "Menu".
"""
import sys

import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle

from tdan import BLUE, EMERALD, INK, MUTED, apply_theme, dataset, finish


class ReportMenu:
    """A vertical menu living in its own axes. Calls ``on_select(key)`` on click."""

    def __init__(self, ax, items, on_select, selected=0):
        self.ax, self.items, self.on_select = ax, items, on_select
        self.selected, self.hovered = selected, None
        ax.set(xlim=(0, 1), ylim=(len(items), 0))
        ax.axis("off")
        self.boxes, self.labels, self.marks = [], [], []
        for i, (key, label) in enumerate(items):
            box = Rectangle((0.0, i + 0.08), 1.0, 0.84, facecolor="#252a33", edgecolor="none")
            ax.add_patch(box)
            self.boxes.append(box)
            self.marks.append(ax.text(0.06, i + 0.5, "", va="center", fontsize=10, color=EMERALD,
                                      fontweight="bold"))
            self.labels.append(ax.text(0.16, i + 0.5, label, va="center", fontsize=9.5, color=INK))
        canvas = ax.figure.canvas
        canvas.mpl_connect("motion_notify_event", self.on_move)
        canvas.mpl_connect("button_release_event", self.on_click)
        self.refresh()

    def item_at(self, event):
        if event.inaxes is not self.ax or event.ydata is None:
            return None
        index = int(event.ydata)
        return index if 0 <= index < len(self.items) else None

    def on_move(self, event):
        hovered = self.item_at(event)
        if hovered != self.hovered:
            self.hovered = hovered
            self.refresh()
            self.ax.figure.canvas.draw_idle()

    def on_click(self, event):
        index = self.item_at(event)
        if index is not None:
            self.selected = index
            self.refresh()
            self.on_select(self.items[index][0])
            self.ax.figure.canvas.draw_idle()

    def refresh(self):
        for i, box in enumerate(self.boxes):
            selected, hovered = i == self.selected, i == self.hovered
            box.set_facecolor("#1f3a2d" if selected else "#343a46" if hovered else "#252a33")
            box.set_edgecolor(EMERALD if selected else "none")
            self.marks[i].set_text("✓" if selected else "")      # not color alone
            self.labels[i].set_fontweight("bold" if selected else "normal")


def render(selected="resolution", hovered="errors"):
    apply_theme()
    monthly = dataset("org_monthly")["orgs"]["chemical-bank"]
    metrics = {m["key"]: m for m in monthly["metrics"]}
    items = [(key, m["label"]) for key, m in metrics.items()]

    fig = plt.figure(figsize=(10, 5))
    menu_axes = fig.add_axes([0.02, 0.1, 0.25, 0.74])
    chart = fig.add_axes([0.36, 0.12, 0.61, 0.72])
    fig.text(0.02, 0.9, "REPORTS", fontsize=9, fontweight="bold", color=MUTED)

    def show(key):
        metric = metrics[key]
        chart.clear()
        chart.plot(monthly["months"], metric["values"], color=BLUE, marker="o", markersize=5,
                   markeredgecolor="#1d2128", markeredgewidth=1.5)
        if metric["target"] is not None:
            chart.axhline(metric["target"], color=MUTED, linestyle=(0, (6, 4)), linewidth=1.5)
            chart.text(11.3, metric["target"], f"Target {metric['target']:g}", ha="right", va="bottom",
                       fontsize=9, color=MUTED)
        low, high = min(metric["values"]), max(metric["values"])
        if metric["unit"] in ("count", "$", "hrs") and low > 0:
            chart.set_ylim(0, high * 1.15)
        chart.yaxis.set_major_formatter(lambda value, _: f"{value:,.0f}" if high > 100 else f"{value:g}")
        chart.grid(axis="x", visible=False)
        chart.set_ylabel(f"{metric['label']} ({metric['unit']})")
        change = (metric["values"][-1] - metric["values"][0]) / metric["values"][0] * 100
        chart.set_title(f"{metric['label']}: {change:+.0f}% from January to December")

    menu = ReportMenu(menu_axes, items, show, [key for key, _ in items].index(selected))
    menu.hovered = [key for key, _ in items].index(hovered)       # as if the pointer were here
    menu.refresh()
    show(selected)
    fig._menu = menu
    return fig


def main():
    return finish(render(), "vis-019")


if __name__ == "__main__":
    if "--show" in sys.argv:
        render(hovered="resolution")
        plt.show()
    else:
        main()
