"""VIS-008 · Dynamic multi-style text
The Coffee Feud, in one sentence (Latté Larry)

A sentence assembled from separate text objects, so each number can take its
own weight and color according to a rule. Based on the Matplotlib gallery
example "Concatenate text objects with different properties".
"""
import matplotlib.pyplot as plt

from tdan import INK, MUTED, apply_theme, dataset, finish

GOOD = "#0aac23"       # status colors are reserved for status and always
SERIOUS = "#f18a59"    # paired with a symbol, never used as color alone
TARGETS = {"Customer satisfaction": 95, "Average wait time": 5, "Order accuracy": 98}


def styled_line(ax, x, y, parts, size=17):
    """Write ``parts`` end to end. Each part is (text, dict of text properties)."""
    text = None
    for string, props in parts:
        if text is None:
            text = ax.text(x, y, string, fontsize=size, va="bottom", **props)
        else:
            # Anchor each piece to the lower-right corner of the previous one.
            text = ax.annotate(string, xy=(1, 0), xycoords=text, va="bottom",
                               fontsize=size, **props)
    return text


def metric_parts(value_text, on_target):
    """The rule: on target = bold with a check, off target = bold with a warning."""
    if on_target:
        return [(value_text, dict(color=INK, fontweight="bold")), (" ✓", dict(color=GOOD, fontweight="bold"))]
    return [(value_text, dict(color=SERIOUS, fontweight="bold")), (" ▲", dict(color=SERIOUS, fontweight="bold"))]


def render():
    apply_theme()
    table = dataset("coffee_feud")["table"]
    rows = {row[0]: row for row in table["rows"]}
    satisfaction = rows["Customer satisfaction"][2]
    wait = rows["Average wait time"][2]
    accuracy = rows["Order accuracy"][2]
    rival_wait = rows["Average wait time"][3]
    plain = dict(color=INK)

    fig, ax = plt.subplots(figsize=(9.4, 4.5))
    ax.axis("off")
    ax.text(0.0, 0.93, "LATTÉ LARRY · WEEKLY SUMMARY", fontsize=9, fontweight="bold", color=MUTED,
            transform=ax.transAxes)

    styled_line(ax, 0.0, 0.74, [("Order accuracy is ", plain)]
                + metric_parts(f"{accuracy}%", accuracy >= TARGETS["Order accuracy"])
                + [(f"  against a target of {TARGETS['Order accuracy']}%.", plain)])
    styled_line(ax, 0.0, 0.57, [("Customer satisfaction is ", plain)]
                + metric_parts(f"{satisfaction}%", satisfaction >= TARGETS["Customer satisfaction"])
                + [(f"  against a target of {TARGETS['Customer satisfaction']}%.", plain)])
    styled_line(ax, 0.0, 0.40, [("The average wait is ", plain)]
                + metric_parts(f"{wait} minutes", wait <= TARGETS["Average wait time"])
                + [(f"  against a target of {TARGETS['Average wait time']}.", plain)])
    styled_line(ax, 0.0, 0.23, [("That is ", plain),
                                (f"{wait / rival_wait:.0f}× Mocha Joe's wait", dict(color=INK, fontweight="bold")),
                                (f" ({rival_wait} minutes).", plain)])

    ax.text(0.0, 0.02, "Rule: a number is flagged only when it misses its target. "
            "✓ on target   ▲ off target", fontsize=9, color=MUTED, transform=ax.transAxes)
    fig.subplots_adjust(left=0.05, right=0.97, top=0.95, bottom=0.08)
    return fig


def main():
    return finish(render(), "vis-008")


if __name__ == "__main__":
    main()
