"""VIS-001 · Multivariate marker scatter plot
The Invention Nobody Needed (Kra-America)

Position carries the two variables that matter most. Marker size, color,
shape and rotation each carry one more. Based on the Matplotlib gallery example
"Mapping marker properties to multivariate data".
"""
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D
from matplotlib.markers import MarkerStyle
from matplotlib.transforms import Affine2D

from tdan import INK, MUTED, ORDINAL, SURFACE, apply_theme, column, dataset, finish

SHAPES = {"Proposed": "^", "In progress": "s", "Launched": "p", "Shelved": "X"}
RISK = dict(zip(["Low", "Medium", "High"], ORDINAL))
LABELED = ["AI-powered complaint classifier", "Inventory-counting automation",
            "Holographic org chart", "Blockchain suggestion box"]


def render():
    apply_theme()
    data = dataset("innovation_portfolio")
    name = column(data, "Project")
    complexity = column(data, "Complexity (1-10)")
    value = column(data, "Est. annual value ($K)")
    cost = column(data, "Cost ($K)")
    risk = column(data, "Risk")
    status = column(data, "Status")
    slip = column(data, "Schedule slip (months)")

    fig, ax = plt.subplots(figsize=(9, 5.6))
    for i in range(len(name)):
        # One MarkerStyle per point: the shape encodes status and the
        # rotation (10 degrees per month) encodes schedule slip.
        marker = MarkerStyle(SHAPES[status[i]],
                             transform=Affine2D().rotate_deg(-10 * slip[i]))
        ax.plot(complexity[i], value[i], marker=marker, linestyle="none",
                markersize=6 + cost[i] ** 0.5 * 1.25,      # area grows with cost
                color=RISK[risk[i]], markeredgecolor=SURFACE, markeredgewidth=1.5)
        if name[i] in LABELED:
            below = name[i] == "Blockchain suggestion box"      # keep two neighbors apart
            gap = 12 + cost[i] ** 0.5 * 0.7
            ax.annotate(name[i], (complexity[i], value[i]), xytext=(0, -gap if below else gap),
                        textcoords="offset points", ha="center", va="top" if below else "bottom",
                        fontsize=8.5, color=INK)

    ax.set(xlim=(0.5, 11), ylim=(-22, 172), xlabel="Implementation complexity (1 = simple, 10 = heroic)",
           ylabel="Estimated annual value ($K)")
    ax.set_title("High value sits in the middle of the complexity scale, not at the top")

    def key(marker, color, label, size=9):
        return Line2D([], [], marker=marker, linestyle="none", markersize=size, color=color,
                      markeredgecolor=SURFACE, label=label)

    risk_legend = ax.legend(handles=[key("o", c, f"{r} risk") for r, c in RISK.items()],
                            title="Color", loc="upper left", bbox_to_anchor=(1.01, 1.0))
    status_legend = ax.legend(handles=[key(m, MUTED, s) for s, m in SHAPES.items()],
                              title="Shape", loc="upper left", bbox_to_anchor=(1.01, 0.70))
    size_legend = ax.legend(handles=[key("o", MUTED, f"${c}K", 6 + c ** 0.5 * 1.25) for c in (25, 100, 300)],
                            title="Size = cost", loc="upper left", bbox_to_anchor=(1.01, 0.42),
                            labelspacing=1.5, borderpad=0.8)
    for legend in (risk_legend, status_legend, size_legend):
        legend.get_title().set_color(MUTED)
        legend._legend_box.align = "left"
    ax.add_artist(risk_legend)
    ax.add_artist(status_legend)
    fig.text(0.805, 0.11, "Rotation = schedule slip\n(10° clockwise per month)", fontsize=8.5, color=MUTED)
    fig.subplots_adjust(left=0.08, right=0.79, top=0.9, bottom=0.12)
    return fig


def main():
    return finish(render(), "vis-001")


if __name__ == "__main__":
    main()
