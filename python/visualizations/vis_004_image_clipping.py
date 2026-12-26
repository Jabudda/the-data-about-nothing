"""VIS-004 · Image clipping and masking
The Great Coffee Rush, as a poster (Mocha Joe)

An image is drawn normally, then shown only where it falls inside a vector
shape. Here the image is the real orders-per-hour heatmap and the shape is a
coffee cup. Based on the Matplotlib gallery example "Clipping images with patches".
"""
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import LinearSegmentedColormap
from matplotlib.patches import Ellipse, PathPatch, Wedge
from matplotlib.path import Path

from tdan import CREAM, GOLD_LIGHT, MUTED, apply_theme, dataset, finish

HEAT = LinearSegmentedColormap.from_list("crema", ["#143d2a", "#1ab062", "#edc666", "#fcf5e8"])


def cup_path() -> Path:
    """A cup, handle and saucer as one compound path, in data coordinates."""
    body = Path(
        [(2.0, 7.0), (10.0, 7.0), (9.4, 3.4), (9.1, 2.0), (8.2, 1.4), (7.0, 1.4),
         (5.0, 1.4), (3.8, 1.4), (2.9, 2.0), (2.6, 3.4), (2.0, 7.0)],
        [Path.MOVETO, Path.LINETO, Path.LINETO, Path.CURVE4, Path.CURVE4, Path.CURVE4,
         Path.LINETO, Path.CURVE4, Path.CURVE4, Path.CURVE4, Path.CLOSEPOLY])
    handle = Wedge((10.1, 4.6), 1.75, -100, 100, width=0.6)      # an open ring
    handle_path = handle.get_transform().transform_path(handle.get_path())
    saucer = Ellipse((6.0, 0.9), 10.6, 0.9)
    saucer_path = saucer.get_transform().transform_path(saucer.get_path())
    steam = []
    for x in (4.6, 6.0, 7.4):
        steam.append(Path(
            [(x, 7.7), (x - 0.7, 8.6), (x + 0.7, 9.2), (x, 10.2),
             (x + 0.45, 10.2), (x + 1.1, 9.2), (x - 0.25, 8.6), (x + 0.45, 7.7), (x, 7.7)],
            [Path.MOVETO, Path.CURVE4, Path.CURVE4, Path.CURVE4,
             Path.LINETO, Path.CURVE4, Path.CURVE4, Path.CURVE4, Path.CLOSEPOLY]))
    return Path.make_compound_path(body, handle_path, saucer_path, *steam)


def render(month: int = 5):
    apply_theme()
    data = dataset("coffee_rush")
    matrix = np.array(data["cube"][month], dtype=float)

    fig, ax = plt.subplots(figsize=(7.2, 6.4))
    image = ax.imshow(matrix, cmap=HEAT, extent=(0.4, 12.4, 0.2, 10.6), aspect="auto",
                      interpolation="bicubic")
    mask = PathPatch(cup_path(), transform=ax.transData, facecolor="none",
                     edgecolor=CREAM, linewidth=1.2, alpha=0.55)
    ax.add_patch(mask)
    image.set_clip_path(mask)          # the one line that does the clipping

    ax.set(xlim=(0, 12.8), ylim=(-0.4, 11.4))
    ax.axis("off")
    fig.text(0.5, 0.955, "THE GREAT COFFEE RUSH", ha="center", fontsize=20, fontweight="bold",
             color=GOLD_LIGHT)
    fig.text(0.5, 0.905, "Mocha Joe · June orders per hour, by weekday and hour", ha="center",
             fontsize=10, color=MUTED)
    fig.text(0.5, 0.05, "Illustration only. The fill is the real heatmap; the outline hides part of it.\n"
             "Use the annotated heatmap (VIS-005) to read values.", ha="center", fontsize=8.5, color=MUTED)
    fig.subplots_adjust(left=0.04, right=0.96, top=0.88, bottom=0.1)
    return fig


def main():
    return finish(render(), "vis-004")


if __name__ == "__main__":
    main()
