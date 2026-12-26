"""VIS-022 · Advanced visual effects
The Battle of the Baristas, with the lights on

The same bar chart twice: plain, then with a gradient fill, a Gaussian drop
shadow and a lighting filter. Each effect is one optional argument. Based on
the Matplotlib gallery example "AGG filter".
"""
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import LinearSegmentedColormap

from tdan import BLUE, EMERALD, INK, MUTED, apply_theme, column, dataset, finish
from tdan.effects import LightFilter, add_drop_shadow

SHOP_COLOR = {"Latté Larry": BLUE, "Mocha Joe": EMERALD}


def draw(ax, names, shops, values, gradient=False, shadow=False, lighting=False):
    order = np.argsort(values)[::-1]
    for position, i in enumerate(order):
        color = SHOP_COLOR[shops[i]]
        bar = ax.bar(position, values[i], width=0.56, color=color, zorder=3)[0]
        if gradient:
            fade = LinearSegmentedColormap.from_list("fade", ["#1d2128", color])
            image = ax.imshow(np.linspace(0.25, 1, 64).reshape(-1, 1), origin="lower",
                              extent=(position - 0.28, position + 0.28, 0, values[i]),
                              cmap=fade, vmin=0, vmax=1, aspect="auto", zorder=4)
            image.set_clip_path(bar)
        if lighting:
            bar.set_agg_filter(LightFilter(sigma=4, fraction=0.5))
            bar.set_rasterized(True)          # agg filters need pixels in SVG and PDF
        if shadow:
            add_drop_shadow(ax, bar, sigma=5, alpha=0.75, offset=(4, -4))
        ax.text(position, values[i] + 0.6, f"{values[i]}", ha="center", fontsize=10,
                fontweight="bold", color=INK, zorder=6)
    ax.set_xticks(range(len(names)), [names[i] for i in order], color=INK)
    ax.set(xlim=(-0.6, len(names) - 0.4), ylim=(0, max(values) * 1.18))
    ax.grid(axis="x", visible=False)


def render():
    apply_theme()
    data = dataset("baristas")
    names, shops = column(data, "Barista"), column(data, "Shop")
    values = column(data, "Drinks per hour")

    fig, (plain, enhanced) = plt.subplots(1, 2, figsize=(11.2, 4.8), sharey=True)
    draw(plain, names, shops, values)
    plain.set_title("Plain", fontsize=11)
    plain.set_ylabel("Drinks per hour")
    draw(enhanced, names, shops, values, gradient=True, shadow=True, lighting=True)
    enhanced.set_title("With gradient, Gaussian shadow and lighting", fontsize=11)
    for k, (shop, color) in enumerate(SHOP_COLOR.items()):
        fig.text(0.07 + k * 0.13, 0.035, "■", color=color, fontsize=12, va="center")
        fig.text(0.085 + k * 0.13, 0.035, shop, fontsize=9.5, color=INK, va="center")
    fig.text(0.36, 0.035, "Same data and scale in both panels. Only the styling differs.",
             fontsize=8.5, color=MUTED, va="center")
    fig.suptitle("Effects add presence. Check whether you can still see exactly where each bar ends.",
                 x=0.02, ha="left", fontsize=12.5, fontweight="bold")
    fig.subplots_adjust(left=0.07, right=0.98, top=0.85, bottom=0.16, wspace=0.06)
    return fig


def main():
    return finish(render(), "vis-022")


if __name__ == "__main__":
    main()
