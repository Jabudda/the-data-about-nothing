"""VIS-013 · 3D surface plots and hillshading
The Great Coffee Rush as a landscape (Mocha Joe)

Height is orders per hour. A simulated light source shades the surface so its
shape is easier to see. The flat heatmap beside it is the version to read
values from. Based on the Matplotlib gallery example
"Custom hillshading in a 3D surface plot".
"""
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import LightSource

from tdan import GRID, MONTH_NAMES, MUTED, SURFACE, apply_theme, dataset, finish

from .vis_005_annotated_heatmap import SEQUENTIAL, annotated_heatmap


def refine(matrix, factor=4):
    """Linear interpolation onto a finer grid. It adds no peaks of its own."""
    rows, cols = matrix.shape
    fine_c = np.linspace(0, cols - 1, (cols - 1) * factor + 1)
    fine_r = np.linspace(0, rows - 1, (rows - 1) * factor + 1)
    wide = np.array([np.interp(fine_c, np.arange(cols), row) for row in matrix])
    full = np.array([np.interp(fine_r, np.arange(rows), wide[:, j]) for j in range(wide.shape[1])]).T
    return fine_c, fine_r, full


def style_3d(ax):
    for axis in (ax.xaxis, ax.yaxis, ax.zaxis):
        axis.set_pane_color(SURFACE)
        axis.line.set_color(GRID)
        axis._axinfo["grid"]["color"] = GRID
    ax.tick_params(colors=MUTED, labelsize=8)


def render(month: int = 5):
    apply_theme()
    data = dataset("coffee_rush")
    matrix = np.array(data["cube"][month], dtype=float)
    hours, days, z = refine(matrix)
    x, y = np.meshgrid(hours, days)

    fig = plt.figure(figsize=(11.4, 5.2))
    ax = fig.add_subplot(1, 2, 1, projection="3d")
    light = LightSource(azdeg=300, altdeg=50)
    # shade() blends the color for each height with the hillshade intensity.
    rgb = light.shade(z, cmap=SEQUENTIAL, vert_exag=0.06, blend_mode="soft", vmin=0, vmax=matrix.max())
    ax.plot_surface(x, y, z, rstride=1, cstride=1, facecolors=rgb, linewidth=0,
                    antialiased=False, shade=False)
    ax.set_xticks(range(0, 12, 2), data["hours"][::2])
    ax.set_yticks(range(7), data["days"])
    ax.set_zlabel("Orders per hour", color=MUTED, fontsize=9)
    ax.set_zlim(0, matrix.max())
    ax.view_init(elev=34, azim=-62)
    ax.set_box_aspect((12, 7, 5))
    style_3d(ax)
    ax.set_title("3D surface: the shape of the week", fontsize=11, pad=0)

    flat = fig.add_subplot(1, 2, 2)
    annotated_heatmap(flat, matrix, data["days"], data["hours"])
    flat.set_title("2D alternative: the same data, readable", fontsize=11, pad=28)

    fig.suptitle(f"{MONTH_NAMES[data['months'][month]]}: one tall morning ridge and a lower afternoon hill",
                 x=0.02, y=0.975, ha="left", fontsize=12.5, fontweight="bold")
    fig.text(0.02, 0.045, "Synthetic data. The surface is linearly interpolated between the hourly values.",
             fontsize=8.5, color=MUTED)
    fig.subplots_adjust(left=0.0, right=0.985, top=0.80, bottom=0.09, wspace=0.08)
    return fig


def main():
    return finish(render(), "vis-013")


if __name__ == "__main__":
    main()
