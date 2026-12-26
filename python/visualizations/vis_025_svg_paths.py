"""VIS-025 · SVG-to-Matplotlib path integration
The Unnecessary Meeting Index, with icons (Kra-America)

SVG path data from the shared icon library is parsed into Matplotlib ``Path``
objects and used as scatter markers. The same strings draw the icons on the
website. Based on the Matplotlib gallery example "Dolphins", which also builds
a ``Path`` from SVG path data.
"""
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.patches import PathPatch
from matplotlib.transforms import Affine2D

from tdan import BLUE, GOLD_LIGHT, INK, MUTED, apply_theme, column, dataset, finish, load
from tdan.svgpath import icon_path, icon_paths


def render():
    apply_theme()
    data = dataset("meeting_index")
    size = np.array(column(data, "Team size"))
    meetings = np.array(column(data, "Weekly meeting hours"))
    delivered = np.array(column(data, "Deliverables per quarter"))

    fig, ax = plt.subplots(figsize=(9.4, 5.4))
    people = icon_path("people")                 # one compound Path, usable as a marker
    ax.scatter(meetings, delivered, s=size * 26, marker=people, facecolors="none",
               edgecolors=BLUE, linewidths=1.3)
    slope, intercept = np.polyfit(meetings, delivered, 1)
    xs = np.array([meetings.min(), meetings.max()])
    ax.plot(xs, slope * xs + intercept, color=MUTED, linestyle=(0, (6, 4)), linewidth=1.5)
    r = np.corrcoef(meetings, delivered)[0, 1]
    ax.text(xs[1], slope * xs[1] + intercept + 0.7, f"r = {r:.2f}", ha="right", fontsize=10, color=INK)
    ax.set(xlabel="Weekly meeting hours", ylabel="Deliverables per quarter")
    ax.set_title("More meetings, more deliverables? Icon size is team size.")

    for s in (5, 12, 20):
        ax.scatter([], [], s=s * 26, marker=people, facecolors="none", edgecolors=BLUE,
                   linewidths=1.3, label=f"{s} people")
    legend = ax.legend(title="Team size", loc="upper left", labelspacing=1.3, borderpad=0.9)
    legend.get_title().set_color(MUTED)

    # A strip showing the whole library, drawn from the same path strings.
    icons = load("icons")
    strip = fig.add_axes([0.08, 0.015, 0.84, 0.085])
    strip.set(xlim=(-0.6, len(icons["icons"]) - 0.4), ylim=(-0.62, 0.62))
    strip.set_aspect("equal")
    strip.axis("off")
    fig.canvas.draw()
    (x0, _), (x1, _) = strip.transData.transform([(0, 0), (1, 0)])
    stroke = icons["strokeWidth"] / icons["grid"] * (x1 - x0) * 72 / fig.dpi
    for i, name in enumerate(icons["icons"]):
        for path in icon_paths(name):
            strip.add_patch(PathPatch(path, transform=Affine2D().translate(i, 0) + strip.transData,
                                      facecolor="none", edgecolor=GOLD_LIGHT, linewidth=stroke,
                                      capstyle="round", joinstyle="round"))
    fig.text(0.08, 0.115, "The icon library in registry/icons.json, parsed from SVG path data:",
             fontsize=8.5, color=MUTED)
    fig.subplots_adjust(left=0.08, right=0.97, top=0.92, bottom=0.25)
    return fig


def main():
    return finish(render(), "vis-025")


if __name__ == "__main__":
    main()
