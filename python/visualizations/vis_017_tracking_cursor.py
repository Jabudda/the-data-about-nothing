"""VIS-017 · Annotated tracking cursors
The Forecast Nobody Questioned (Vandelay Industries)

A crosshair that snaps to the nearest month and reports forecast, actual and
the gap. Run this module with ``--show`` in a desktop session to move it with
the mouse; the saved image shows the cursor parked on April. Based on the
Matplotlib gallery examples "Annotated cursor" and "Cross-hair cursor".
"""
import sys

import matplotlib.pyplot as plt

from tdan import BLUE, EMERALD, GOLD_LIGHT, INK, MUTED, apply_theme, column, dataset, finish


class TrackingCursor:
    """Crosshair plus readout that follows the pointer and snaps to the data."""

    def __init__(self, ax, labels, forecast, actual):
        self.ax, self.labels, self.forecast, self.actual = ax, labels, forecast, actual
        style = dict(color=GOLD_LIGHT, linewidth=1, linestyle=(0, (4, 3)))
        self.vertical = ax.axvline(0, **style)
        self.horizontal = ax.axhline(0, **style)
        self.dots, = ax.plot([], [], linestyle="none", marker="o", markersize=8,
                             markerfacecolor=GOLD_LIGHT, markeredgecolor="#1d2128", markeredgewidth=1.5)
        self.readout = ax.annotate(
            "", xy=(0, 0), xytext=(14, 14), textcoords="offset points", fontsize=9.5, color=INK,
            linespacing=1.5, bbox=dict(boxstyle="round,pad=0.6", facecolor="#252a33",
                                       edgecolor=GOLD_LIGHT, linewidth=1))
        ax.figure.canvas.mpl_connect("motion_notify_event", self.on_move)

    def on_move(self, event):
        if event.inaxes is self.ax and event.xdata is not None:
            self.move_to(int(round(min(max(event.xdata, 0), len(self.labels) - 1))))
            self.ax.figure.canvas.draw_idle()

    def move_to(self, index):
        forecast, actual = self.forecast[index], self.actual[index]
        gap = (forecast - actual) / actual * 100
        self.vertical.set_xdata([index, index])
        self.horizontal.set_ydata([actual, actual])
        self.dots.set_data([index, index], [forecast, actual])
        self.readout.xy = (index, forecast)
        self.readout.set_text(f"{self.labels[index]}\nForecast  {forecast:,}\nActual      {actual:,}\n"
                              f"Gap          {gap:+.1f}%")


def render(park_on=3):
    apply_theme()
    data = dataset("forecast")
    months = column(data, "Month")
    forecast = column(data, "Forecast (units)")
    actual = column(data, "Actual (units)")
    x = range(len(months))

    fig, ax = plt.subplots(figsize=(9.2, 4.9))
    ax.plot(x, forecast, color=BLUE, linestyle=(0, (5, 3)))
    ax.plot(x, actual, color=EMERALD)
    ax.text(11.15, forecast[-1], "Forecast", color=INK, fontsize=10, va="center")
    ax.text(11.15, actual[-1], "Actual", color=INK, fontsize=10, va="center")
    ax.set_xticks(list(x), months)
    ax.set(ylim=(0, 2500), xlim=(-0.3, 12.3), ylabel="Units sold")
    ax.yaxis.set_major_formatter(lambda value, _: f"{value:,.0f}")
    ax.grid(axis="x", visible=False)
    ax.set_title("By April the forecast was already 21% too high")
    cursor = TrackingCursor(ax, months, forecast, actual)
    cursor.move_to(park_on)
    fig._tracking_cursor = cursor            # keep a reference so callbacks stay alive
    fig.text(0.09, 0.02, "Interactive in a desktop session: the crosshair follows the pointer.",
             fontsize=8.5, color=MUTED)
    fig.subplots_adjust(left=0.09, right=0.97, top=0.9, bottom=0.13)
    return fig


def main():
    return finish(render(), "vis-017")


if __name__ == "__main__":
    if "--show" in sys.argv:
        render()
        plt.show()
    else:
        main()
