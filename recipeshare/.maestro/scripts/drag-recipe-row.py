#!/usr/bin/env python3
"""Drag one New Recipe row onto another on the Android emulator.

Maestro swipe starts moving immediately, so the row never lifts. This holds the
left handle, then moves it onto the target row. Usage:
  drag-recipe-row.py "Chicken" "Brown rice"
"""

import re
import subprocess
import sys
import time

DEVICE = "emulator-5554"
DUMP = "/sdcard/uidump.xml"


def adb(*args):
    subprocess.check_call(["adb", "-s", DEVICE, *args])


def hierarchy():
    adb("shell", "uiautomator", "dump", DUMP)
    return subprocess.check_output(["adb", "-s", DEVICE, "shell", "cat", DUMP], text=True)


def text_bounds(xml, label):
    match = re.search(rf'text="{re.escape(label)}"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', xml)
    if not match:
        raise SystemExit(f"row text not visible: {label}")
    return tuple(map(int, match.groups()))


def handle_center(xml, label):
    _x1, y1, _x2, y2 = text_bounds(xml, label)
    mid_y = (y1 + y2) // 2
    handles = []
    for match in re.finditer(
        r'content-desc="([^"]*)"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',
        xml,
    ):
        desc, hx1, hy1, hx2, hy2 = match.group(1), *map(int, match.groups()[1:])
        if hx2 <= 200 and hy1 <= mid_y <= hy2 and hx1 < 40:
            handles.append((hx1, hy1, hx2, hy2, desc))
    if not handles:
        raise SystemExit(f"drag handle not visible for: {label}")
    hx1, hy1, hx2, hy2, _desc = handles[0]
    return (hx1 + hx2) // 2, (hy1 + hy2) // 2


def main():
    if len(sys.argv) != 3:
        raise SystemExit('usage: drag-recipe-row.py "Chicken" "Brown rice"')
    source, target = sys.argv[1], sys.argv[2]
    xml = hierarchy()
    sx, sy = handle_center(xml, source)
    tx, ty = handle_center(xml, target)
    adb("shell", "input", "motionevent", "DOWN", str(sx), str(sy))
    time.sleep(0.8)
    mid_y = (sy + ty) // 2
    adb("shell", "input", "motionevent", "MOVE", str(sx), str(mid_y))
    time.sleep(0.15)
    adb("shell", "input", "motionevent", "MOVE", str(tx), str(ty))
    time.sleep(0.3)
    adb("shell", "input", "motionevent", "UP", str(tx), str(ty))
    time.sleep(0.6)


if __name__ == "__main__":
    main()
