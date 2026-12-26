"""Check that every external link in the registry still resolves.

Run:  python python/check_links.py

Uses only the standard library. It reads the Matplotlib gallery references and
the resources list from the registry and requests each address once. Sites that
refuse automated requests are reported as "could not check", not as failures.
"""
from __future__ import annotations

import sys
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tdan import load  # noqa: E402

AGENT = "Mozilla/5.0 (compatible; link-checker)"


def links() -> dict[str, str]:
    found = {}
    vis = load("visualizations")
    found[vis["galleryUrl"]] = "Matplotlib gallery"
    for item in vis["items"]:
        for ref in item["matplotlib"]:
            found[ref["url"]] = f"{item['id']} {ref['title']}"
    for resource in load("reference")["resources"]:
        if resource["url"]:
            found[resource["url"]] = resource["title"]
    return found


def check(url: str) -> tuple[str, str]:
    request = urllib.request.Request(url, headers={"User-Agent": AGENT})
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            return ("ok", str(response.status))
    except urllib.error.HTTPError as error:
        return ("blocked" if error.code in (401, 403, 429) else "broken", str(error.code))
    except Exception as error:  # timeouts, DNS, TLS
        return ("unreachable", type(error).__name__)


if __name__ == "__main__":
    results = {url: check(url) for url in links()}
    labels = links()
    for url, (state, detail) in sorted(results.items(), key=lambda item: item[1]):
        if state != "ok":
            print(f"{state.upper():12s} {detail:8s} {labels[url]}\n{'':21s} {url}")
    counts = {state: sum(1 for s, _ in results.values() if s == state) for state in ("ok", "blocked", "unreachable", "broken")}
    print(f"\n{len(results)} links: {counts}")
    sys.exit(1 if counts["broken"] else 0)
