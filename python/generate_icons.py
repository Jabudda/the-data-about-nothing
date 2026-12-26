"""Build the shared icon library as SVG path data.

Run:  python python/generate_icons.py

Writes ``registry/icons.json``. The website draws these paths as inline SVG and
the Matplotlib examples parse the very same strings into ``Path`` objects
(see VIS-012 and VIS-025), so both use one original icon set.

Icons are drawn on a 24 x 24 grid as strokes (no fills), using only the path
commands M, L, C and Z so that the small parser in ``tdan/svgpath.py`` can read
them. Circles are written as four cubic Bezier curves.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tdan import REGISTRY  # noqa: E402

K = 0.5522847498  # control-point offset for a quarter circle


def n(value: float) -> str:
    text = f"{value:.2f}".rstrip("0").rstrip(".")
    return text if text else "0"


def circle(cx, cy, r):
    k = K * r
    return (f"M{n(cx + r)} {n(cy)} "
            f"C{n(cx + r)} {n(cy + k)} {n(cx + k)} {n(cy + r)} {n(cx)} {n(cy + r)} "
            f"C{n(cx - k)} {n(cy + r)} {n(cx - r)} {n(cy + k)} {n(cx - r)} {n(cy)} "
            f"C{n(cx - r)} {n(cy - k)} {n(cx - k)} {n(cy - r)} {n(cx)} {n(cy - r)} "
            f"C{n(cx + k)} {n(cy - r)} {n(cx + r)} {n(cy - k)} {n(cx + r)} {n(cy)} Z")


def round_rect(x, y, w, h, r):
    k = K * r
    return (f"M{n(x + r)} {n(y)} L{n(x + w - r)} {n(y)} "
            f"C{n(x + w - r + k)} {n(y)} {n(x + w)} {n(y + r - k)} {n(x + w)} {n(y + r)} "
            f"L{n(x + w)} {n(y + h - r)} "
            f"C{n(x + w)} {n(y + h - r + k)} {n(x + w - r + k)} {n(y + h)} {n(x + w - r)} {n(y + h)} "
            f"L{n(x + r)} {n(y + h)} "
            f"C{n(x + r - k)} {n(y + h)} {n(x)} {n(y + h - r + k)} {n(x)} {n(y + h - r)} "
            f"L{n(x)} {n(y + r)} "
            f"C{n(x)} {n(y + r - k)} {n(x + r - k)} {n(y)} {n(x + r)} {n(y)} Z")


ICONS = {
    "dollar": {
        "label": "Dollar sign", "meaning": "Financial impact",
        "paths": ["M12 2 L12 22",
                  "M17 7 C16 5.6 14.3 5 12 5 C8.9 5 7 6.5 7 8.5 C7 10.6 8.8 11.5 12 12 "
                  "C15.2 12.5 17 13.4 17 15.5 C17 17.5 15.1 19 12 19 C9.7 19 8 18.4 7 17"],
    },
    "clock": {
        "label": "Clock", "meaning": "Time saved",
        "paths": [circle(12, 12, 9), "M12 7 L12 12 L15.5 14"],
    },
    "growth": {
        "label": "Growth arrow", "meaning": "Growth",
        "paths": ["M3 17 L9 11 L13 15 L21 7", "M15 7 L21 7 L21 13"],
    },
    "people": {
        "label": "People", "meaning": "People and customers",
        "paths": [circle(9, 8, 3),
                  "M3 20 C3 16.4 5.5 14 9 14 C12.5 14 15 16.4 15 20",
                  "M15.5 5.4 C17.2 5.6 18.5 6.9 18.5 8.5 C18.5 10.1 17.2 11.4 15.5 11.6",
                  "M17.5 14.3 C19.7 14.9 21 16.9 21 20"],
    },
    "shield": {
        "label": "Shield", "meaning": "Risk and quality",
        "paths": ["M12 3 L20 6 L20 11.5 C20 16.5 16.6 20 12 21.5 C7.4 20 4 16.5 4 11.5 L4 6 Z",
                  "M8.5 12 L11 14.5 L15.5 9.5"],
    },
    "robot": {
        "label": "Robot", "meaning": "Automation",
        "paths": [round_rect(5, 8, 14, 11, 2.5), "M12 8 L12 5", circle(12, 3.8, 1.2),
                  circle(9.3, 12.5, 1.1), circle(14.7, 12.5, 1.1),
                  "M9.5 16 L14.5 16", "M2.5 12 L2.5 15", "M21.5 12 L21.5 15"],
    },
    "target": {
        "label": "Target", "meaning": "Goal achieved",
        "paths": [circle(12, 12, 9), circle(12, 12, 5), circle(12, 12, 1.2)],
    },
    "cup": {
        "label": "Coffee cup", "meaning": "The brand mark",
        "paths": ["M5 9 L17 9 L16.2 17.5 C16 19.1 15 20 13.6 20 L8.4 20 C7 20 6 19.1 5.8 17.5 Z",
                  "M17 11 C19.6 11 20.5 12 20.5 13.3 C20.5 14.7 19.3 15.6 16.6 15.6",
                  "M9 3 C8.2 4.2 9.8 4.9 9 6.2", "M13 3 C12.2 4.2 13.8 4.9 13 6.2"],
    },
    "columns": {
        "label": "Bank columns", "meaning": "Chemical Bank",
        "paths": ["M3 9 L12 4 L21 9 Z", "M6 11 L6 17", "M10 11 L10 17", "M14 11 L14 17",
                  "M18 11 L18 17", "M3 20 L21 20"],
    },
    "crate": {
        "label": "Shipping crate", "meaning": "Vandelay Industries",
        "paths": ["M4 8 L12 4 L20 8 L20 16 L12 20 L4 16 Z", "M4 8 L12 12 L20 8", "M12 12 L12 20"],
    },
    "bulb": {
        "label": "Light bulb", "meaning": "Kra-America",
        "paths": ["M9 17 C9 15 6.5 13.5 6.5 10 C6.5 6.7 9 4.5 12 4.5 C15 4.5 17.5 6.7 17.5 10 "
                  "C17.5 13.5 15 15 15 17 Z", "M9.5 20 L14.5 20", "M12 1.5 L12 2.5",
                  "M3.5 10 L4.5 10", "M19.5 10 L20.5 10"],
    },
    "clipboard": {
        "label": "Clipboard", "meaning": "Latté Larry policies",
        "paths": [round_rect(5, 5, 14, 16, 2), round_rect(9, 3, 6, 4, 1),
                  "M8.5 11 L15.5 11", "M8.5 14.5 L15.5 14.5", "M8.5 18 L13 18"],
    },
}

if __name__ == "__main__":
    payload = {
        "grid": 24, "strokeWidth": 2,
        "note": "Original icons. Stroke-only paths using M, L, C and Z, shared by the website and the Matplotlib examples.",
        "emblemSymbols": ["dollar", "clock", "growth", "people", "shield", "robot", "target"],
        "icons": ICONS,
    }
    (REGISTRY / "icons.json").write_text(json.dumps(payload, indent=1) + "\n", encoding="utf-8")
    print(f"Wrote {len(ICONS)} icons to registry/icons.json")
