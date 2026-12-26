"""VIS-005 · Annotated heatmap
The Great Coffee Rush (Mocha Joe)

Color finds the pattern; the number printed in each cell gives the precision.
Based on the Matplotlib gallery example "Annotated heatmap".
"""
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import LinearSegmentedColormap

from tdan import MONTH_NAMES, MUTED, SURFACE, apply_theme, dataset, finish

# Sequential scale: one hue, dark (few orders) to bright (many orders).
SEQUENTIAL = LinearSegmentedColormap.from_list(
    "emerald_seq", ["#20282b", "#17583a", "#1ab062", "#8fe6b4", "#e3fbec"])


def annotated_heatmap(ax, matrix, row_labels, col_labels, cmap=SEQUENTIAL, vmax=None):
    image = ax.imshow(matrix, cmap=cmap, vmin=0, vmax=vmax or matrix.max(), aspect="auto")
    ax.set_xticks(range(len(col_labels)), col_labels)
    ax.set_yticks(range(len(row_labels)), row_labels)
    ax.tick_params(top=True, bottom=False, labeltop=True, labelbottom=False, length=0)
    # Thin surface-colored lines separate the cells (a gap, not an outline).
    ax.set_xticks(np.arange(matrix.shape[1] + 1) - 0.5, minor=True)
    ax.set_yticks(np.arange(matrix.shape[0] + 1) - 0.5, minor=True)
    ax.grid(which="minor", color=SURFACE, linewidth=2)
    ax.grid(which="major", visible=False)
    ax.tick_params(which="minor", length=0)
    for spine in ax.spines.values():
        spine.set_visible(False)
    # Text color flips at the midpoint so every number stays readable.
    threshold = image.norm(matrix.max()) * 0.55
    for i in range(matrix.shape[0]):
        for j in range(matrix.shape[1]):
            dark_cell = image.norm(matrix[i, j]) < threshold
            ax.text(j, i, f"{matrix[i, j]:.0f}", ha="center", va="center", fontsize=9,
                    color="#f3eee2" if dark_cell else "#0d1a13",
                    fontweight="bold" if matrix[i, j] >= 0.8 * matrix.max() else "normal")
    return image


def render(month: int = 5):
    apply_theme()
    data = dataset("coffee_rush")
    matrix = np.array(data["cube"][month], dtype=float)
    fig, ax = plt.subplots(figsize=(9.4, 4.9))
    image = annotated_heatmap(ax, matrix, data["days"], data["hours"])
    bar = fig.colorbar(image, ax=ax, pad=0.02, fraction=0.035)
    bar.set_label("Average orders per hour", color=MUTED)
    bar.outline.set_visible(False)
    peak = np.unravel_index(matrix.argmax(), matrix.shape)
    hour = data["hourValues"][peak[1]]
    clock = f"{hour if hour <= 12 else hour - 12} {'a.m.' if hour < 12 else 'p.m.'}"
    fig.suptitle(f"{MONTH_NAMES[data['months'][month]]}: orders peak at {clock} on {data['days'][peak[0]]}day, "
                 "with a second wave mid-afternoon",
                 x=0.02, ha="left", fontsize=13, fontweight="bold")
    fig.subplots_adjust(left=0.07, right=0.985, top=0.82, bottom=0.06)
    return fig


def main():
    return finish(render(), "vis-005")


if __name__ == "__main__":
    main()
