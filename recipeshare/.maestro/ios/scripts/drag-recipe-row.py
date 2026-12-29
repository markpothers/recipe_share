#!/usr/bin/env python3
"""Drag one New Recipe row below another on the iOS simulator.

Reads both rows' positions from the view hierarchy, then runs a slow Maestro
swipe down the left drag handle. Usage: drag-recipe-row.py "Chicken" "Brown rice"
"""

import json
import os
import re
import subprocess
import sys
import tempfile

DEVICE = os.environ.get("SIM", "0D6313F3-910F-4A8F-9598-1F45E4D83DA7")


def nodes(node):
    yield node.get("attributes", {})
    for child in node.get("children", []):
        yield from nodes(child)


def bounds(attrs):
    return list(map(int, re.findall(r"-?\d+", attrs["bounds"])))


def main():
    source, target = sys.argv[1], sys.argv[2]
    raw = subprocess.check_output(["maestro", "--device", DEVICE, "hierarchy"], text=True)
    tree = json.loads(raw[raw.index("{"):])
    attrs = list(nodes(tree))
    _, _, width, height = bounds(next(a for a in attrs if a.get("accessibilityText") == "Expo Go"))

    def center_y(label):
        match = next((a for a in attrs if a.get("text") == label or a.get("value") == label), None)
        if match is None:
            raise SystemExit(f"{label} is not on screen")
        _, top, _, bottom = bounds(match)
        return (top + bottom) // 2

    start, end = center_y(source), center_y(target)
    # Overshoot the target row so the dragged row lands below it.
    end += (end - start) // 2
    x = width * 6 // 100
    flow = (
        "appId: host.exp.Exponent\n---\n"
        f'- swipe:\n    start: "{x},{start}"\n    end: "{x},{min(end, height - 1)}"\n    duration: 8000\n'
        "- waitForAnimationToEnd\n"
    )
    with tempfile.NamedTemporaryFile("w", suffix=".yaml") as handle:
        handle.write(flow)
        handle.flush()
        subprocess.check_call(["maestro", "test", "--device", DEVICE, handle.name])


if __name__ == "__main__":
    main()
