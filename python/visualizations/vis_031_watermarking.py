"""VIS-031 · Dynamic figure watermarking
The Extremely Confidential Coffee Report (all five organizations)

One function stamps a report's status across any figure. The status comes from
a fixed list, so it is set by the reporting workflow rather than typed by hand.
A watermark is a label, not a lock: it does not replace permissions, validation
or approval controls. Based on the Matplotlib gallery example "Text watermark".
"""
import matplotlib.pyplot as plt

from tdan import BLUE, CHARTS, INK, MUTED, apply_theme, column, dataset, finish

# status: (text color, opacity). Approved is deliberately the quietest.
STATUSES = {
    "Draft": ("#f3eee2", 0.16),
    "For Review": ("#edc666", 0.18),
    "Approved": ("#1ab062", 0.14),
    "Confidential": ("#e8663c", 0.20),
    "Internal Use Only": ("#f3eee2", 0.15),
    "Preliminary Data": ("#edc666", 0.18),
    "Sample Data": ("#4c94e6", 0.22),
    "Superseded": ("#a7adb8", 0.22),
}


def apply_watermark(fig, status: str, angle: float = 28):
    """Stamp ``status`` across the whole figure, above the data but translucent."""
    if status not in STATUSES:
        raise ValueError(f"Unknown status {status!r}. Choose from: {', '.join(STATUSES)}")
    color, alpha = STATUSES[status]
    size = min(64, 560 / len(status))                    # longer words get smaller type
    return fig.text(0.5, 0.5, status.upper(), ha="center", va="center", rotation=angle,
                    fontsize=size, fontweight="bold", color=color, alpha=alpha, zorder=10)


def coffee_chart(ax, compact=False):
    data = dataset("confidential_report")
    companies, cups = column(data, "Company"), column(data, "Cups per employee per day")
    ax.barh(companies, cups, height=0.5, color=BLUE)
    for y, value in enumerate(cups):
        ax.text(value + 0.1, y, f"{value}", va="center", fontsize=8 if compact else 10,
                fontweight="bold", color=INK)
    ax.invert_yaxis()
    ax.set(xlim=(0, 8.2))
    ax.grid(axis="y", visible=False)
    ax.tick_params(axis="y", colors=INK, length=0, labelsize=7 if compact else 10)
    if not compact:
        ax.set_xlabel("Cups of coffee per employee per day")


def render(status="Sample Data"):
    apply_theme()
    fig, ax = plt.subplots(figsize=(9, 4.6))
    coffee_chart(ax)
    ax.set_title("Kra-America drinks 2.5 times as much coffee per person as Vandelay")
    fig.subplots_adjust(left=0.2, right=0.96, top=0.88, bottom=0.2)
    apply_watermark(fig, status)
    fig.text(0.2, 0.03, f"Report status: {status}. A watermark is a label, not a lock.",
             fontsize=8.5, color=MUTED)
    return fig


def render_all_statuses():
    """A contact sheet: the same chart under every available status."""
    apply_theme()
    fig = plt.figure(figsize=(12, 6))
    subfigures = fig.subfigures(2, 4, wspace=0.02, hspace=0.04)
    for subfigure, status in zip(subfigures.flat, STATUSES):
        ax = subfigure.subplots()
        coffee_chart(ax, compact=True)
        ax.tick_params(axis="x", labelsize=7)
        ax.set_title(status, fontsize=10, loc="center")
        subfigure.subplots_adjust(left=0.42, right=0.94, top=0.84, bottom=0.14)
        color, alpha = STATUSES[status]
        subfigure.text(0.5, 0.5, status.upper(), ha="center", va="center", rotation=28,
                       fontsize=min(22, 190 / len(status)), fontweight="bold", color=color,
                       alpha=alpha, zorder=10)
    return fig


def main():
    paths = finish(render(), "vis-031")
    sheet = render_all_statuses()
    path = CHARTS / "vis-031-statuses.png"
    sheet.savefig(path)
    plt.close(sheet)
    return paths + [path]


if __name__ == "__main__":
    main()
