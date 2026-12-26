"""VIS-014 · Multi-plane 3D heatmaps
The Great Coffee Rush as a data cube (Mocha Joe)

Three flat heatmaps on the floor and two walls of an open cube. Each plane
summarizes the same month x weekday x hour cube a different way and has its
own color scale. Based on the Matplotlib gallery example "2D images in 3D".
"""
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.cm import ScalarMappable
from matplotlib.colors import Normalize

from tdan import GRID, INK, MUTED, SURFACE, apply_theme, dataset, finish


def imshow3d(ax, array, value_direction="z", pos=0, norm=None, cmap=None):
    """Draw a 2D array as a flat image on one plane of a 3D axes.

    ``value_direction`` is the axis perpendicular to the plane. Indexing follows
    the Matplotlib example: 'x' takes array[z, y], 'y' takes array[x, z] and
    'z' takes array[y, x].
    """
    norm = norm or Normalize()
    colors = plt.get_cmap(cmap)(norm(array))
    if value_direction == "x":
        nz, ny = array.shape
        zi, yi = np.mgrid[0:nz + 1, 0:ny + 1]
        xi = np.full_like(yi, pos)
    elif value_direction == "y":
        nx, nz = array.shape
        xi, zi = np.mgrid[0:nx + 1, 0:nz + 1]
        yi = np.full_like(zi, pos)
    elif value_direction == "z":
        ny, nx = array.shape
        yi, xi = np.mgrid[0:ny + 1, 0:nx + 1]
        zi = np.full_like(xi, pos)
    else:
        raise ValueError(f"Invalid value_direction: {value_direction!r}")
    ax.plot_surface(xi, yi, zi, rstride=1, cstride=1, facecolors=colors, shade=False,
                    edgecolor=SURFACE, linewidth=0.4)


def render():
    apply_theme()
    data = dataset("coffee_rush")
    cube = np.array(data["cube"], dtype=float)          # [month, weekday, hour]
    n_month, n_day, n_hour = cube.shape
    planes = [
        # (label, array, direction, position, colormap)
        ("Floor: hour × weekday (all months)", cube.mean(axis=0), "z", 0, "viridis"),
        ("Left wall: weekday × month (all hours)", cube.mean(axis=2), "x", 0, "magma"),
        ("Rear wall: hour × month (all weekdays)", cube.mean(axis=1).T, "y", n_day, "plasma"),
    ]

    fig = plt.figure(figsize=(10.4, 6.2))
    ax = fig.add_axes([0.0, 0.02, 0.74, 0.9], projection="3d")
    for i, (label, array, direction, position, cmap) in enumerate(planes):
        norm = Normalize(vmin=array.min(), vmax=array.max())   # each plane has its own scale
        imshow3d(ax, array, direction, position, norm, cmap)
        cax = fig.add_axes([0.76, 0.74 - i * 0.2, 0.2, 0.028])
        bar = fig.colorbar(ScalarMappable(norm=norm, cmap=cmap), cax=cax, orientation="horizontal")
        bar.outline.set_visible(False)
        bar.ax.tick_params(labelsize=8, colors=MUTED, length=2)
        cax.set_title(label, fontsize=8.5, color=INK, loc="left", pad=5, fontweight="normal")
        cax.set_xlabel("Average orders per hour", fontsize=7.5, color=MUTED, labelpad=2)

    ax.set_xticks(np.arange(0, n_hour, 2) + 0.5, data["hours"][::2])
    ax.set_yticks(np.arange(n_day) + 0.5, data["days"])
    ax.set_zticks(np.arange(n_month) + 0.5, data["months"])
    ax.set_xlabel("Hour of day", color=MUTED, fontsize=9, labelpad=6)
    ax.set_ylabel("Weekday", color=MUTED, fontsize=9, labelpad=6)
    ax.set_zlabel("Month", color=MUTED, fontsize=9, labelpad=2)
    ax.set(xlim=(0, n_hour), ylim=(0, n_day), zlim=(0, n_month))
    ax.set_box_aspect((n_hour, n_day * 1.25, n_month * 1.1))
    ax.view_init(elev=24, azim=-56)
    for axis in (ax.xaxis, ax.yaxis, ax.zaxis):
        axis.set_pane_color(SURFACE)
        axis.line.set_color(GRID)
        axis._axinfo["grid"]["linewidth"] = 0
    ax.tick_params(colors=MUTED, labelsize=8)
    fig.suptitle("One cube, three views: when in the day, when in the week, and how it is changing",
                 x=0.02, y=0.97, ha="left", fontsize=12.5, fontweight="bold")
    fig.text(0.76, 0.1, "Colors can be compared\nwithin a plane, never\nbetween planes.",
             fontsize=9, color=MUTED, linespacing=1.4)
    return fig


def main():
    return finish(render(), "vis-014")


if __name__ == "__main__":
    main()
