"""VIS-030 · Intelligent label placement and formatting
Missing units by location (Vandelay Industries)

Each value label is measured after drawing. If it fits inside its bar with
padding, it goes inside in a contrasting color; otherwise it goes just outside.
Numbers are formatted once, by one function. Based on the Matplotlib gallery
example "Bar chart with labels".
"""
import matplotlib.pyplot as plt

from tdan import BLUE, INK, MUTED, apply_theme, column, dataset, finish

PADDING = 8      # pixels of breathing room on each side of a label


def units(value: float) -> str:
    """One formatter for every label: thousands separators, no decimals."""
    return f"{value:,.0f} units"


def place_labels(ax, bars, values, formatter=units):
    """Put each label inside its bar when it fits, outside when it does not."""
    fig = ax.figure
    renderer = fig.canvas.get_renderer()
    placements = []
    for bar, value in zip(bars, values):
        y = bar.get_y() + bar.get_height() / 2
        label = ax.text(0, y, formatter(value), va="center", fontsize=10, fontweight="bold")
        text_width = label.get_window_extent(renderer).width
        bar_width = bar.get_window_extent(renderer).width
        if text_width + 2 * PADDING <= bar_width:
            label.set(x=bar.get_width(), ha="right", color="white")
            label.set_position((bar.get_width() - _to_data(ax, PADDING), y))
            placements.append("inside")
        else:
            label.set(ha="left", color=INK)
            label.set_position((bar.get_width() + _to_data(ax, PADDING), y))
            placements.append("outside")
    return placements


def _to_data(ax, pixels):
    """Convert a horizontal distance in pixels to data units."""
    (x0, _), (x1, _) = ax.transData.inverted().transform([(0, 0), (pixels, 0)])
    return x1 - x0


def render():
    apply_theme()
    data = dataset("missing_inventory")
    places, missing = column(data, "Location"), column(data, "Units missing")

    fig, ax = plt.subplots(figsize=(9.2, 4.6))
    bars = ax.barh(places, missing, height=0.5, color=BLUE)
    ax.invert_yaxis()
    ax.set(xlim=(0, max(missing) * 1.04), xlabel="Units missing at year end")
    ax.set_xticks(range(0, 20001, 5000))
    ax.xaxis.set_major_formatter(lambda value, _: f"{value / 1000:.0f}K" if value else "0")
    ax.grid(axis="y", visible=False)
    ax.tick_params(axis="y", colors=INK, length=0)
    share = (missing[0] + missing[1]) / sum(missing)
    ax.set_title(f"Two warehouses hold {share:.0%} of the {sum(missing):,} missing units")
    fig.subplots_adjust(left=0.14, right=0.96, top=0.88, bottom=0.24)
    fig.canvas.draw()                       # sizes are only known after a draw
    placements = place_labels(ax, bars, missing)
    fig.text(0.14, 0.06, f"Label rule: inside when it fits with {PADDING}px padding, otherwise outside. "
             f"Here: {placements.count('inside')} inside, {placements.count('outside')} outside.",
             fontsize=8.5, color=MUTED)
    return fig


def main():
    return finish(render(), "vis-030")


if __name__ == "__main__":
    main()
