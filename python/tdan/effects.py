"""Raster effects for Matplotlib artists: Gaussian blur, drop shadow, lighting.

Adapted from the Matplotlib gallery example "AGG filter"
(https://matplotlib.org/stable/gallery/misc/demo_agg_filter.html), which is
distributed under the Matplotlib license. The filters use only NumPy.

An "agg filter" is a function ``f(image, dpi) -> (image, offset_x, offset_y)``
that Matplotlib calls with an artist's rendered RGBA pixels. Attach one with
``artist.set_agg_filter(filter)``. When saving to SVG or PDF, also call
``artist.set_rasterized(True)`` so the artist is drawn as pixels.
"""
from __future__ import annotations

import numpy as np
from matplotlib.colors import to_rgb


def _smooth1d(x, window_len):
    s = np.r_[2 * x[0] - x[window_len:1:-1], x, 2 * x[-1] - x[-1:-window_len:-1]]
    w = np.hanning(window_len)
    y = np.convolve(w / w.sum(), s, mode="same")
    return y[window_len - 1:-window_len + 1]


def _smooth2d(a, sigma=3):
    window_len = max(int(sigma), 3) * 2 + 1
    a1 = np.array([_smooth1d(x, window_len) for x in np.asarray(a)])
    a2 = np.transpose(a1)
    a3 = np.array([_smooth1d(x, window_len) for x in a2])
    return np.transpose(a3)


class BaseFilter:
    def get_pad(self, dpi):
        return 0

    def process_image(self, padded_src, dpi):
        raise NotImplementedError

    def __call__(self, im, dpi):
        pad = self.get_pad(dpi)
        padded_src = np.pad(im, [(pad, pad), (pad, pad), (0, 0)], "constant")
        tgt_image = self.process_image(padded_src, dpi)
        return tgt_image, -pad, -pad


class GaussianFilter(BaseFilter):
    """Blur an artist and flatten it to one color: the basis of a soft shadow."""

    def __init__(self, sigma, alpha=0.5, color=(0, 0, 0)):
        self.sigma = sigma
        self.alpha = alpha
        self.color = to_rgb(color)

    def get_pad(self, dpi):
        return int(self.sigma * 3 / 72 * dpi)

    def process_image(self, padded_src, dpi):
        tgt_image = np.empty_like(padded_src)
        tgt_image[:, :, :3] = self.color
        tgt_image[:, :, 3] = _smooth2d(padded_src[:, :, 3] * self.alpha,
                                       self.sigma / 72 * dpi)
        return tgt_image


class LightFilter(BaseFilter):
    """Light an artist as if it were a raised, bevelled shape.

    The artist's blurred outline is treated as a height map. Edges that face
    the light are brightened and edges that face away are darkened. Flat
    interior areas keep their exact color, so the fill still means what the
    legend says it means.
    """

    def __init__(self, sigma, fraction=0.6, light_from=(-1.0, -1.0)):
        self.gauss_filter = GaussianFilter(sigma, alpha=1)
        self.fraction = fraction
        direction = np.asarray(light_from, dtype=float)      # (x right, y down); default upper left
        self.light = direction / np.hypot(*direction)

    def get_pad(self, dpi):
        return self.gauss_filter.get_pad(dpi)

    def process_image(self, padded_src, dpi):
        elevation = self.gauss_filter.process_image(padded_src, dpi)[:, :, 3]
        slope_y, slope_x = np.gradient(elevation)
        # The surface normal leans away from "uphill"; compare it with the light direction.
        relief = -(slope_x * self.light[0] + slope_y * self.light[1])
        peak = np.abs(relief).max()
        if peak > 0:
            relief = relief / peak
        rgb = padded_src[:, :, :3]
        alpha = padded_src[:, :, 3:]
        lit = np.clip(rgb + self.fraction * relief[..., None], 0, 1)
        return np.concatenate([lit, alpha], -1)


def add_drop_shadow(ax, patch, sigma=5, alpha=0.6, offset=(3, -4), color="black"):
    """Draw a blurred copy of ``patch`` underneath it, offset in points."""
    import copy

    from matplotlib import transforms

    shadow = copy.copy(patch)
    shadow.set_agg_filter(GaussianFilter(sigma, alpha, color))
    shadow.set_rasterized(True)
    shadow.set_zorder(patch.get_zorder() - 0.1)
    # get_data_transform() excludes the patch's own shape transform, which the
    # copy applies again by itself when it draws.
    shadow.set_transform(patch.get_data_transform() + transforms.ScaledTranslation(
        offset[0] / 72, offset[1] / 72, ax.figure.dpi_scale_trans))
    shadow.set_label("_nolegend_")
    ax.add_artist(shadow)
    return shadow
