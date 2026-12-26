"""VIS-027 · Connected composition drill-down
The Complaint About the Complaint (Chemical Bank)

A pie of all requests, with the exceptions slice pulled out and connected to a
stacked bar that breaks it into causes. The connecting lines make the change of
base visible. Based on the Matplotlib gallery example "Bar of pie".
"""
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.patches import ConnectionPatch

from tdan import BLUE, GOLD_LIGHT, INK, MUTED, SURFACE, apply_theme, dataset, finish

CAUSE_COLORS = ["#edc666", "#cfa645", "#a9842f", "#7d6124"]     # one hue, ordered by size


def render():
    apply_theme()
    rows = dataset("complaints")["table"]["rows"]
    top = [(r[1], r[2]) for r in rows if r[0] == "All requests"]
    detail = [(r[1], r[2]) for r in rows if r[0] == "Exceptions"]
    total = sum(v for _, v in top)
    exceptions = dict(top)["Exceptions"]

    fig, (pie_ax, bar_ax) = plt.subplots(1, 2, figsize=(10.6, 5.2), gridspec_kw={"width_ratios": [1.15, 1]})
    fig.subplots_adjust(left=0.02, right=0.98, top=0.86, bottom=0.08, wspace=0.0)

    # Rotate the pie so the exceptions slice faces the bar.
    sizes = [exceptions, total - exceptions]
    angle = -180 * sizes[0] / total
    wedges, *_ = pie_ax.pie(sizes, startangle=angle, colors=[GOLD_LIGHT, BLUE], explode=[0.1, 0],
                            wedgeprops=dict(edgecolor=SURFACE, linewidth=2))
    pie_ax.text(-0.45, 0.05, f"Resolved\n{total - exceptions:,}\n{(total - exceptions) / total:.0%}",
                ha="center", va="center", fontsize=11, color="white", fontweight="bold", linespacing=1.4)
    pie_ax.text(0.68, 0.0, f"Exceptions\n{exceptions:,}\n{exceptions / total:.0%}", ha="center",
                va="center", fontsize=9.5, color="#0b0b0b", fontweight="bold", linespacing=1.3)
    pie_ax.set_title(f"All {total:,} service requests", fontsize=11, loc="center")

    bottom, width = 0.0, 0.22
    for (name, value), color in zip(detail, CAUSE_COLORS):
        bar_ax.bar(0, value, width, bottom=bottom, color=color, edgecolor=SURFACE, linewidth=2)
        bar_ax.text(width / 2 + 0.03, bottom + value / 2,
                    f"{name}: {value:,}", va="center", fontsize=10.5, color=INK, fontweight="bold")
        bar_ax.text(width / 2 + 0.03, bottom + value / 2 - 62,
                    f"{value / exceptions:.0%} of exceptions · {value / total:.1%} of all requests",
                    va="center", fontsize=8.5, color=MUTED)
        bottom += value
    bar_ax.set_title(f"The {exceptions:,} exceptions, by cause", fontsize=11, loc="center")
    bar_ax.axis("off")
    bar_ax.set(xlim=(-2.2 * width, 5.2 * width), ylim=(-60, exceptions + 60))

    # Connect the edges of the wedge to the top and bottom of the bar.
    theta1, theta2 = wedges[0].theta1, wedges[0].theta2
    center, radius = wedges[0].center, wedges[0].r
    for theta, bar_y in ((theta2, exceptions), (theta1, 0)):
        x = radius * np.cos(np.radians(theta)) + center[0]
        y = radius * np.sin(np.radians(theta)) + center[1]
        line = ConnectionPatch(xyA=(-width / 2, bar_y), coordsA=bar_ax.transData,
                               xyB=(x, y), coordsB=pie_ax.transData, color=MUTED, linewidth=1.2)
        bar_ax.add_artist(line)

    data_issues = detail[0][1]
    fig.suptitle(f"Data issues are {data_issues / exceptions:.0%} of exceptions "
                 f"but {data_issues / total:.0%} of all requests: same {data_issues} requests, two bases",
                 x=0.02, ha="left", fontsize=12.5, fontweight="bold")
    return fig


def main():
    return finish(render(), "vis-027")


if __name__ == "__main__":
    main()
