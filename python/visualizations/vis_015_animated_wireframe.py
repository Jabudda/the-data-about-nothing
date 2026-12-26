"""VIS-015 · Animated 3D wireframes
The Great Coffee Rush, month by month (Mocha Joe)

Each frame redraws the demand surface as a wire mesh for one moment between
January and June. Saves an animated GIF and a still of three key months, which
is the static alternative. Based on the Matplotlib gallery example
"Animate a 3D wireframe plot".
"""
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.animation import FuncAnimation, PillowWriter

from tdan import CHARTS, EMERALD, GRID, INK, MONTH_NAMES, MUTED, SURFACE, apply_theme, dataset, finish

STEPS_BETWEEN_MONTHS = 6
HOLD_FRAMES = 5


def blend(cube, position):
    """Demand surface at a fractional month index, e.g. 2.5 = halfway March to April."""
    low = int(np.floor(position))
    high = min(low + 1, len(cube) - 1)
    share = position - low
    return cube[low] * (1 - share) + cube[high] * share


def setup(ax, data, top):
    ax.set_xticks(range(0, 12, 2), data["hours"][::2])
    ax.set_yticks(range(7), data["days"])
    ax.set_zlim(0, top)
    ax.set_box_aspect((12, 7, 5))
    ax.view_init(elev=30, azim=-60)
    for axis in (ax.xaxis, ax.yaxis, ax.zaxis):
        axis.set_pane_color(SURFACE)
        axis.line.set_color(GRID)
        axis._axinfo["grid"]["color"] = GRID
    ax.tick_params(colors=MUTED, labelsize=7)


def animate(path=None):
    apply_theme()
    data = dataset("coffee_rush")
    cube = np.array(data["cube"], dtype=float)
    x, y = np.meshgrid(np.arange(12), np.arange(7))
    fig = plt.figure(figsize=(6.4, 4.6), dpi=80)
    ax = fig.add_axes([0.0, 0.0, 1.0, 0.9], projection="3d")
    setup(ax, data, cube.max())
    ax.set_zlabel("Orders per hour", color=MUTED, fontsize=8)
    title = fig.text(0.04, 0.93, "", fontsize=12, fontweight="bold", color=INK)
    fig.text(0.985, 0.012, "VIS-015 · Synthetic data · The Data About Nothing", ha="right",
             fontsize=6.5, color=MUTED)

    positions = []
    for month in range(len(cube)):
        positions += [float(month)] * HOLD_FRAMES
        if month < len(cube) - 1:
            positions += [month + s / STEPS_BETWEEN_MONTHS for s in range(1, STEPS_BETWEEN_MONTHS)]
    wire = None

    def update(frame):
        nonlocal wire
        if wire is not None:
            wire.remove()                      # replace the previous frame's mesh
        position = positions[frame]
        wire = ax.plot_wireframe(x, y, blend(cube, position), rstride=1, cstride=1,
                                 color=EMERALD, linewidth=0.9)
        title.set_text(f"Orders per hour · {MONTH_NAMES[data['months'][int(round(position))]]}")
        return (wire,)

    animation = FuncAnimation(fig, update, frames=len(positions), interval=110)
    path = path or CHARTS / "vis-015.gif"
    animation.save(path, writer=PillowWriter(fps=9))
    plt.close(fig)
    return path


def render_still():
    """Three key months side by side with a shared height scale."""
    apply_theme()
    data = dataset("coffee_rush")
    cube = np.array(data["cube"], dtype=float)
    x, y = np.meshgrid(np.arange(12), np.arange(7))
    fig = plt.figure(figsize=(12, 4.4))
    for i, month in enumerate((0, 2, 5)):
        ax = fig.add_subplot(1, 3, i + 1, projection="3d")
        ax.plot_wireframe(x, y, cube[month], rstride=1, cstride=1, color=EMERALD, linewidth=0.9)
        setup(ax, data, cube.max())
        ax.set_title(MONTH_NAMES[data["months"][month]], fontsize=11, pad=0)
    fig.suptitle("January to June: the morning ridge moves earlier and the afternoon hill grows",
                 x=0.02, y=0.97, ha="left", fontsize=12.5, fontweight="bold")
    fig.subplots_adjust(left=0.0, right=0.99, top=0.86, bottom=0.03, wspace=0.02)
    return fig


def main():
    return finish(render_still(), "vis-015") + [animate()]


if __name__ == "__main__":
    main()
