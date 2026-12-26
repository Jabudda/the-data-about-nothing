"""VIS-021 · Figure lifecycle events
Session housekeeping for a Chemical Bank report

Callbacks attached to a figure's draw, resize and close events keep an audit
log and save the reader's view when the figure closes. The saved image shows
the report beside the log those callbacks produced. Based on the Matplotlib
gallery example "Close event".
"""
import json
import tempfile
from pathlib import Path

import matplotlib.pyplot as plt
from matplotlib.backend_bases import CloseEvent, ResizeEvent

from tdan import BLUE, INK, MUTED, apply_theme, column, dataset, finish


class ReportSession:
    """Records what happens to a figure and saves its state when it closes."""

    def __init__(self, fig, name, folder):
        self.fig, self.name, self.folder = fig, name, Path(folder)
        self.log, self.draws = [], 0
        self.record("figure opened", "session started")
        canvas = fig.canvas
        canvas.mpl_connect("draw_event", self.on_draw)
        canvas.mpl_connect("resize_event", self.on_resize)
        canvas.mpl_connect("close_event", self.on_close)

    def record(self, event, action):
        self.log.append((len(self.log) + 1, event, action))

    def on_draw(self, event):
        self.draws += 1
        self.record("draw_event", f"render {self.draws} recorded")

    def on_resize(self, event):
        width, height = self.fig.get_size_inches()
        self.record("resize_event", f"layout recalculated at {width:.1f} × {height:.1f} in")

    def on_close(self, event):
        state = {"report": self.name, "size_inches": list(self.fig.get_size_inches()),
                 "renders": self.draws}
        (self.folder / "view_state.json").write_text(json.dumps(state))
        self.record("close_event", "view saved, audit entry written")
        (self.folder / "audit_log.txt").write_text(
            "\n".join(f"{n}\t{event}\t{action}" for n, event, action in self.log))


def build_report(fig, ax):
    data = dataset("transactions_by_channel")
    channels, counts = column(data, "Channel"), column(data, "Transactions")
    ax.barh(channels, counts, height=0.5, color=BLUE)
    for y, count in enumerate(counts):
        ax.text(count + 700, y, f"{count:,}", va="center", fontsize=9.5, color=INK)
    ax.invert_yaxis()
    ax.set(xlim=(0, 58000), xlabel="Transactions")
    ax.xaxis.set_major_formatter(lambda value, _: f"{value / 1000:.0f}K" if value else "0")
    ax.grid(axis="y", visible=False)
    ax.tick_params(axis="y", colors=INK)
    ax.set_title("Transactions by channel")


def run_session():
    """Open a report, use it and close it. Returns the log the callbacks wrote."""
    with tempfile.TemporaryDirectory() as folder:
        fig, ax = plt.subplots(figsize=(6, 4))
        session = ReportSession(fig, "Transactions by channel", folder)
        build_report(fig, ax)
        fig.canvas.draw()                                        # fires draw_event
        fig.set_size_inches(9, 5)
        # A desktop window fires resize and close events by itself. This script runs
        # without a window, so it sends the same events through the same registry.
        fig.canvas.callbacks.process("resize_event", ResizeEvent("resize_event", fig.canvas))
        fig.canvas.draw()
        fig.canvas.callbacks.process("close_event", CloseEvent("close_event", fig.canvas))
        plt.close(fig)
        saved = sorted(p.name for p in Path(folder).iterdir())
    return session.log, saved


def render():
    apply_theme()
    log, saved = run_session()
    fig, (ax, panel) = plt.subplots(1, 2, figsize=(11, 4.8), gridspec_kw={"width_ratios": [1.05, 1]})
    build_report(fig, ax)
    panel.axis("off")
    panel.text(0.0, 1.0, "SESSION LOG (written by the callbacks)", fontsize=9, fontweight="bold",
               color=MUTED, va="top")
    for row, (number, event, action) in enumerate(log):
        y = 0.88 - row * 0.115
        panel.text(0.0, y, f"{number}", fontsize=10, color=MUTED, va="top")
        panel.text(0.07, y, event, fontsize=10, color=INK, va="top", family="DejaVu Sans Mono")
        panel.text(0.42, y, action, fontsize=10, color=INK, va="top")
    panel.text(0.0, 0.88 - len(log) * 0.115 - 0.04, f"Files written on close: {', '.join(saved)}",
               fontsize=9, color=MUTED, va="top")
    fig.suptitle("The chart is ordinary. The housekeeping around it is the feature.",
                 x=0.02, ha="left", fontsize=12.5, fontweight="bold")
    fig.subplots_adjust(left=0.09, right=0.98, top=0.84, bottom=0.14, wspace=0.12)
    return fig


def main():
    return finish(render(), "vis-021")


if __name__ == "__main__":
    main()
