"""VIS-023 · SVG post-processing
A Meeting to Reduce Meetings, with a glow (Kra-America)

Matplotlib writes the chart as SVG. This script then edits that SVG as XML:
it adds a filter definition and attaches it to the line by its ID. The filter
is an SVG feature that Matplotlib cannot draw itself, and the result stays a
scalable vector. Based on the Matplotlib gallery example "Apply SVG filter to a line".

Outputs: vis-023-before.svg (as rendered), vis-023.svg (post-processed), plus
the usual PNG and PDF of the unfiltered chart.
"""
import io
import xml.etree.ElementTree as ET

import matplotlib.pyplot as plt

from tdan import CHARTS, CORAL, EMERALD, INK, MUTED, apply_theme, column, dataset, finish

SVG_NS = "http://www.w3.org/2000/svg"
GLOW_FILTER = f"""
<defs xmlns="{SVG_NS}">
  <filter id="glow" x="-20%" y="-40%" width="140%" height="180%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur"/>
    <feMerge>
      <feMergeNode in="blur"/>
      <feMergeNode in="blur"/>
      <feMergeNode in="SourceGraphic"/>
    </feMerge>
  </filter>
</defs>"""


def render():
    apply_theme()
    data = dataset("meetings")
    months = column(data, "Month")
    meetings = column(data, "Meetings held")
    eliminated = column(data, "Unnecessary meetings eliminated")

    fig, ax = plt.subplots(figsize=(8.6, 4.8))
    line, = ax.plot(months, meetings, color=CORAL, linewidth=3, marker="o", markersize=7,
                    markeredgecolor="#1d2128", markeredgewidth=1.5)
    line.set_gid("meetings-line")          # a stable ID the post-processor can find
    ax.plot(months, eliminated, color=EMERALD)
    ax.text(5.12, meetings[-1], f"Meetings held: {meetings[-1]}", va="center", fontsize=10, color=INK)
    ax.text(5.12, 2.5, "Unnecessary meetings\neliminated: 0", va="center", fontsize=10, color=INK)
    ax.set(ylim=(0, 55), xlim=(-0.3, 7.2), ylabel="Count")
    ax.grid(axis="x", visible=False)
    growth = (meetings[-1] - meetings[0]) / meetings[0] * 100
    ax.set_title(f"The committee increased meeting production by {growth:.0f}%")
    fig.text(0.09, 0.02, "The outcome line is the one that matters, and it has not moved.",
             fontsize=8.5, color=MUTED)
    fig.subplots_adjust(left=0.09, right=0.97, top=0.9, bottom=0.12)
    return fig


def add_filter(svg_text: str, element_id: str = "meetings-line") -> str:
    """Insert the glow filter and attach it to one element of a Matplotlib SVG."""
    ET.register_namespace("", SVG_NS)
    ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")
    root = ET.fromstring(svg_text)
    root.insert(0, ET.fromstring(GLOW_FILTER))
    target = root.find(f".//*[@id='{element_id}']")
    if target is None:
        raise LookupError(f"No element with id {element_id!r} in the SVG")
    target.set("filter", "url(#glow)")
    return ET.tostring(root, encoding="unicode")


def main():
    fig = render()
    fig.text(0.995, 0.008, "VIS-023 · Synthetic data · The Data About Nothing", ha="right",
             va="bottom", fontsize=7, color=MUTED, alpha=0.9)
    buffer = io.StringIO()
    fig.savefig(buffer, format="svg", metadata={"Date": None})
    before = CHARTS / "vis-023-before.svg"
    before.write_text(buffer.getvalue(), encoding="utf-8")
    after = CHARTS / "vis-023.svg"
    after.write_text(add_filter(buffer.getvalue()), encoding="utf-8")
    return finish(fig, "vis-023", formats=("png", "pdf"), footer=False) + [before, after]


if __name__ == "__main__":
    main()
