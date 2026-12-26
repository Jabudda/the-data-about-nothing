"""Turn SVG path data into Matplotlib ``Path`` objects.

Matplotlib has no built-in SVG reader, but an SVG path is only a list of
drawing commands, and those map directly onto ``Path`` codes. This parser
handles M, L, H, V, C, Q and Z in absolute or relative form, which covers the
icon library in ``registry/icons.json``. (It does not handle arcs.)

The approach follows the Matplotlib "Dolphins" gallery example, which builds a
``Path`` from SVG path data by hand.
"""
from __future__ import annotations

import re

import numpy as np
from matplotlib.path import Path

from . import load

_TOKENS = re.compile(r"[MLHVCQZmlhvcqz]|-?\d*\.?\d+(?:[eE][-+]?\d+)?")
_ARITY = {"M": 2, "L": 2, "H": 1, "V": 1, "C": 6, "Q": 4, "Z": 0}


def parse_svg_path(d: str, grid: float = 24.0) -> Path:
    """Parse one SVG path string.

    The result is centered on the origin and scaled so the icon grid spans
    -0.5 to 0.5, with y flipped (SVG's y axis points down, Matplotlib's up).
    """
    tokens = _TOKENS.findall(d)
    vertices, codes = [], []
    current = np.zeros(2)
    start = np.zeros(2)
    i = 0
    command = None
    while i < len(tokens):
        if tokens[i].isalpha():
            command = tokens[i]
            i += 1
        if command is None:
            raise ValueError("Path data must start with a command")
        kind = command.upper()
        relative = command.islower()
        count = _ARITY[kind]
        values = np.array([float(t) for t in tokens[i:i + count]])
        i += count
        if kind == "Z":
            vertices.append(start.copy())
            codes.append(Path.CLOSEPOLY)
            current = start.copy()
            command = None
            continue
        if kind == "H":
            point = np.array([values[0] + (current[0] if relative else 0), current[1]])
            vertices.append(point)
            codes.append(Path.LINETO)
        elif kind == "V":
            point = np.array([current[0], values[0] + (current[1] if relative else 0)])
            vertices.append(point)
            codes.append(Path.LINETO)
        else:
            points = values.reshape(-1, 2) + (current if relative else 0)
            point = points[-1]
            if kind == "M":
                vertices.append(point)
                codes.append(Path.MOVETO)
                start = point.copy()
                command = "l" if relative else "L"   # later pairs are line-tos
            elif kind == "L":
                vertices.append(point)
                codes.append(Path.LINETO)
            elif kind == "C":
                vertices.extend(points)
                codes.extend([Path.CURVE4] * 3)
            elif kind == "Q":
                vertices.extend(points)
                codes.extend([Path.CURVE3] * 2)
        current = np.asarray(point, dtype=float).copy()
    verts = np.array(vertices, dtype=float)
    verts = (verts - grid / 2) / grid
    verts[:, 1] *= -1
    return Path(verts, codes)


def icon_paths(name: str) -> list[Path]:
    """All sub-paths of one icon from the registry."""
    icons = load("icons")
    return [parse_svg_path(d, icons["grid"]) for d in icons["icons"][name]["paths"]]


def icon_path(name: str) -> Path:
    """One compound ``Path`` for an icon: usable as a scatter marker."""
    return Path.make_compound_path(*icon_paths(name))
