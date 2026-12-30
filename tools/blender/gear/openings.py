"""The outlines the gear needs in the body's skin: one hole for each main leg and one for the nose leg, and the lines
where its doors meet. The doors are cut from the same outlines, so that they fill the holes.

Run as a script (any Python with numpy) it writes them to a file for the script that makes the body.
"""
import json
import math
import pathlib
import sys

import numpy as np

REPO = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO / "tools"))
from blender.gear import skin  # noqa: E402
from blender.gear.fold_main import SWING, MainDoors, main_wheel_forward, main_wheel_up  # noqa: E402
from blender.gear.sizes import (  # noqa: E402
    DOOR_ARCH, DOOR_ENDS, DOOR_HIGH, DOOR_HIGH_ENDS, NOSE_DOOR_ENDS, NOSE_DOOR_HALF)

ARCH, ARCH_HALF = DOOR_ARCH["radius"], DOOR_ARCH["half"]
# Of the hole next to the middle: 090 shows a thin strip of skin between the two holes
INBOARD_RADIUS = 0.310
CORNERS = (0.050, 0.010)           # how much further outboard than the arch's foot the lower edge ends, 005, 010, 090


class MainHole:
    """The hole for a main leg: under the three door panels, and the round place for the tyre inboard of them."""

    def __init__(self):
        self.doors = MainDoors()
        self.wheel, self.forward = float(main_wheel_up(SWING)[0]), float(main_wheel_forward())
        self.radius = ARCH
        self.top, self.seam = float(self.doors.top[1]), float(self.doors.seam[1])

    @staticmethod
    def high_run(forward):
        """The hole's upper edge, that of the upper panel."""
        return skin.at_height(forward, DOOR_HIGH)

    def top_run(self, forward):
        """Between the upper panel and the middle one."""
        return skin.at_height(forward, self.top)

    def seam_run(self, forward):
        return skin.at_height(forward, self.seam)

    def low_width(self, forward):
        """How far outboard the lower panel's edge runs: straight at both ends, round over the tyre."""
        away = forward - self.forward
        foot = self.wheel + math.sqrt(self.radius ** 2 - ARCH_HALF ** 2)
        if abs(away) <= ARCH_HALF:
            return self.wheel + math.sqrt(self.radius ** 2 - away ** 2)
        end, corner = (DOOR_ENDS[0], foot + CORNERS[0]) if away > 0 else (DOOR_ENDS[1], foot + CORNERS[1])
        share = (abs(away) - ARCH_HALF) / (abs(end - self.forward) - ARCH_HALF)
        return foot + (corner - foot) * share

    def low_run(self, forward):
        return skin.at_width(forward, self.low_width(forward))

    def stations(self, arch=24):
        """The places along the aircraft where the lower edge needs a point, front to rear."""
        round_part = [self.forward + ARCH_HALF * math.cos(math.pi * i / arch) for i in range(arch + 1)]
        front = np.linspace(DOOR_ENDS[0], round_part[0], 5)[:-1]
        rear = np.linspace(round_part[-1], DOOR_ENDS[1], 5)[1:]
        return [float(y) for y in (*front, *round_part, *rear)]

    def edge(self, forward, start, stop, steps):
        """Points down the skin at one place along the aircraft, between two lengths from the top."""
        return [on_skin(forward, run) for run in np.linspace(start, stop, steps)]

    def outline(self):
        """The hole's edge on the skin, (outboard, forward, up), in order: top, rear, belly, front."""
        front, rear = DOOR_ENDS
        front_high, rear_high = DOOR_HIGH_ENDS
        points = [on_skin(y, self.high_run(y)) for y in np.linspace(front_high, rear_high, 25)]
        points += self.edge(rear_high, self.high_run(rear_high), self.top_run(rear_high), 9)[1:]
        points += self.edge(rear, self.top_run(rear), self.low_run(rear), 25)
        stations = self.stations()
        points += [on_skin(y, self.low_run(y)) for y in stations[::-1] if y < self.forward - ARCH_HALF - 1e-6][1:]
        foot = math.asin(ARCH_HALF / self.radius)
        for turn in np.linspace(-foot, foot - 2 * math.pi, 41):
            share = (1 + math.cos(turn)) / (1 + math.cos(foot))
            radius = INBOARD_RADIUS + (self.radius - INBOARD_RADIUS) * share
            outboard = self.wheel + radius * math.cos(turn)
            forward = self.forward + radius * math.sin(turn)
            points.append((outboard, forward, skin.belly(outboard, forward)))
        points += [on_skin(y, self.low_run(y)) for y in stations[::-1] if y > self.forward + ARCH_HALF + 1e-6]
        points += self.edge(front, self.low_run(front), self.top_run(front), 25)[1:]
        points += self.edge(front_high, self.top_run(front_high), self.high_run(front_high), 9)[:-1]
        return points

    def seams(self):
        """The lines between the panels, and the lower panel's edge over the tyre."""
        return {"under the upper panel": [on_skin(y, self.top_run(y)) for y in np.linspace(*DOOR_HIGH_ENDS, 25)],
                "between the panels": [on_skin(y, self.seam_run(y)) for y in np.linspace(*DOOR_ENDS, 25)],
                "lower edge": [on_skin(y, self.low_run(y)) for y in self.stations()]}


def on_skin(forward, run):
    outboard, up = skin.place(forward, run)
    return float(outboard), float(forward), float(up)


def nose_outline(steps=36):
    """The nose hole's edge on the skin, in order: left side to the rear, across, right side to the front, across."""
    front, _, rear = NOSE_DOOR_ENDS
    along, half = np.linspace(front, rear, steps), NOSE_DOOR_HALF
    across = np.linspace(-half, half, 17)
    points = [(-half, y) for y in along] + [(x, rear) for x in across[1:-1]]
    points += [(half, y) for y in along[::-1]] + [(x, front) for x in across[::-1][1:-1]]
    return [(float(x), float(y), skin.belly(abs(x), y)) for x, y in points]


def nose_seams():
    front, joint, rear = NOSE_DOOR_ENDS
    return {"middle": [(0.0, float(y), skin.belly(0.0, y)) for y in np.linspace(front, rear, 36)],
            "between front and rear": [(float(x), joint, skin.belly(abs(x), joint))
                                       for x in np.linspace(-NOSE_DOOR_HALF, NOSE_DOOR_HALF, 17)]}


def everything():
    """All openings in the aircraft's axes: x to the right wing, y forward, z up."""
    hole = MainHole()
    found = {"GEAR_NOSE": {"outline": nose_outline(), "door lines": nose_seams()}}
    for name, side in (("GEAR_LEFT", -1), ("GEAR_RIGHT", 1)):
        found[name] = {"outline": [(side * x, y, z) for x, y, z in hole.outline()],
                       "door lines": {line: [(side * x, y, z) for x, y, z in points]
                                      for line, points in hole.seams().items()}}
    return found


if __name__ == "__main__":
    text = json.dumps(everything(), indent=1, default=lambda value: round(float(value), 5))
    pathlib.Path(sys.argv[1]).write_text(text, encoding="utf-8")
