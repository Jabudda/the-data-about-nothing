"""VIS-009 · Text paths and textured typography
The Pending Transaction (Chemical Bank)

A numeral converted to a vector outline and used as a window onto an image.
The image is a strip showing work time and waiting time in true proportion.
Based on the Matplotlib gallery example "Using a text as a Path".
"""
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import to_rgb
from matplotlib.font_manager import FontProperties
from matplotlib.patches import PathPatch, Rectangle
from matplotlib.textpath import TextPath

from tdan import BLUE, CREAM, GOLD_LIGHT, INK, MUTED, apply_theme, dataset, finish


def proportion_strip(work_share: float, width: int = 680, height: int = 120) -> np.ndarray:
    """An RGB image: blue for the share of time spent working, gold for waiting.

    Diagonal stripes on the waiting part add texture without changing the split.
    """
    yy, xx = np.mgrid[0:height, 0:width]
    work = xx < work_share * width
    stripes = ((xx + yy) // 9) % 2 == 0
    gold = np.array(to_rgb(GOLD_LIGHT))
    image = np.empty((height, width, 3))
    image[:] = gold * np.where(stripes, 1.0, 0.78)[..., None]
    image[work] = to_rgb(BLUE)
    return image


def render():
    apply_theme()
    rows = dataset("pending_transaction")["table"]["rows"]
    total = rows[-1][3]
    work = sum(end - start for _, kind, start, end in rows if kind == "Work")
    waiting = total - work

    fig, ax = plt.subplots(figsize=(9, 4.6))
    numeral = TextPath((0, 0), f"{total:.0f}", size=1, prop=FontProperties(weight="bold"))
    box = numeral.get_extents()
    image = ax.imshow(proportion_strip(work / total),
                      extent=(box.x0, box.x1, box.y0, box.y1), aspect="auto")
    outline = PathPatch(numeral, transform=ax.transData, facecolor="none",
                        edgecolor=CREAM, linewidth=1.5)
    ax.add_patch(outline)
    image.set_clip_path(outline)       # show the image only inside the letterforms

    ax.set(xlim=(box.x0 - 0.05, box.x1 + 1.75), ylim=(box.y0 - 0.38, box.y1 + 0.22))
    ax.set_aspect("equal")
    ax.axis("off")
    x_text = box.x1 + 0.12
    ax.text(x_text, box.y1 - 0.02, "hours", fontsize=30, fontweight="bold", color=INK, va="top")
    ax.text(x_text, box.y1 - 0.30, "from request to posting,\nfor one transfer", fontsize=13,
            color=MUTED, va="top", linespacing=1.4)
    for row, (color, label) in enumerate([(BLUE, f"{work:.0f} hours of work"),
                                          (GOLD_LIGHT, f"{waiting:.0f} hours of waiting")]):
        y = box.y0 + 0.19 - row * 0.15
        ax.add_patch(Rectangle((x_text, y - 0.035), 0.09, 0.07, color=color))
        ax.text(x_text + 0.14, y, label, fontsize=12, color=INK, va="center")
    ax.text(box.x0, box.y0 - 0.2,
            "The fill is drawn to scale: the blue sliver at the left edge is the working time.",
            fontsize=9, color=MUTED, va="top")
    fig.subplots_adjust(left=0.04, right=0.98, top=0.97, bottom=0.06)
    return fig


def main():
    return finish(render(), "vis-009")


if __name__ == "__main__":
    main()
