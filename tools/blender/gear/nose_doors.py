"""The four doors under the nose leg. The front pair opens only while the leg passes; the rear pair stays open with the
leg down. Photo 005 shows the rear pair and 015 the closed front pair; the small jacks that move them are a guess.
"""
import math

import numpy as np
from mathutils import Matrix, Vector

from blender.gear import skin
from blender.gear.emit import FIVES
from blender.gear.fold_nose import door_pin, rear_open
from blender.gear.panels import GAP, THICK, inward, panel, patch, rib
from blender.gear.plates import plate, rounded
from blender.gear.sizes import NOSE_DOOR_ENDS, NOSE_DOOR_HALF, at
from blender.gear.solids import Part, curve, oval, unit

X, Y, Z = np.eye(3)
FRONT, REAR = "FRONT", "REAR"
JACK_AT = {FRONT: -1.330, REAR: -2.150}         # along the aircraft, clear of stay, leg and wheels
JACK_HOLD, JACK_TOP = (-0.115, 0.052), (-0.040, 0.300)      # its pins from the hinge: on the door, on the airframe


class NoseDoor:
    """One right-hand door and its jack, made in the parked position."""

    def __init__(self, name, tag):
        self.name = name
        joint = NOSE_DOOR_ENDS[1]
        ends = (NOSE_DOOR_ENDS[0], joint) if name == FRONT else (joint, NOSE_DOOR_ENDS[2])
        self.front, self.rear = ends[0] - GAP, ends[1] + GAP
        out, high = door_pin()
        first, last = (at(NOSE_DOOR_HALF + out, y, skin.belly(NOSE_DOOR_HALF, y) + high) for y in ends)
        self.axis = unit(first - last)                              # forward along the hinge
        self.pin = (first + last) / 2
        self.rest = 0.0 if name == FRONT else rear_open()
        self.door = self._door("GEAR_NOSE_DOOR_%s%s" % (name, tag))
        self.rod, self.cylinder = self._jack("GEAR_NOSE_DOOR_%s_JACK" % name, tag)

    def turned(self, points, degrees):
        """Points turned open about the hinge."""
        turn = np.array(Matrix.Rotation(math.radians(-degrees), 3, Vector(self.axis)))
        return (np.asarray(points, float).reshape(-1, 3) - self.pin) @ turn.T + self.pin

    def _door(self, name):
        part = Part(name, self.pin)
        stations = np.linspace(self.front, self.rear, 11)
        grid = patch(stations, lambda y: (skin.at_width(y, NOSE_DOOR_HALF - GAP), skin.at_width(y, GAP / 2)), 8)
        panel(part, grid, 0.010, slant=0.014)
        for i in (1, 3, 7, 9):
            rib(part.use("PAINT_WHITE"), [(grid[i][j], inward(grid, i, j)) for j in range(1, 7)], Y, 0.016, 0.022,
                0.010)
        for j in (1, 6):
            rib(part, [(grid[i][j], inward(grid, i, j)) for i in range(1, 10)], X, 0.012, 0.018, 0.010)
        self._seal(part, grid)
        if name.startswith("GEAR_NOSE_DOOR_REAR"):
            self._towing_mark(part, grid)
        for y in (self.front - 0.110, self.rear + 0.110):
            self._gooseneck(part, y)
        hold = self._place(JACK_AT[self.name], JACK_HOLD)
        foot = skin.belly(hold[0], hold[1]) + THICK - 0.002 - hold[2]
        for face in (-1, 1):
            ear = rounded([(-0.034, foot), (0.034, foot), (0.012, 0.012), (-0.012, 0.012)], 0.008)
            plate(part.use("PAINT_GREY"), ear, [], 0.006, hold + self.axis * face * 0.013, X, Z)
        part.use("STEEL").bar(hold - self.axis * 0.020, hold + self.axis * 0.020, 0.0045)
        part.livery = [tuple(point) for point in part.points]
        for one in (part, *part.small):
            one.points = list(self.turned(one.points, self.rest))
        return part

    def _place(self, y, offset):
        """A place in the plane square to the hinge, (outboard, up) from it, with the door closed."""
        on_hinge = self.pin + self.axis * (y - self.pin[1]) / self.axis[1]
        return on_hinge + X * offset[0] + np.cross(X, self.axis) * offset[1]

    def _seal(self, part, grid):
        """A rubber strip along the middle edge, held by a row of screws."""
        rows = range(len(grid))
        lines = [[grid[i][-1] * (1 - share) + grid[i][-2] * share + inward(grid, i, 7) * high
                  for share, high in ((0.02, 0.009), (0.55, 0.009), (0.55, 0.014), (0.02, 0.014))] for i in rows]
        part.use("RUBBER").loft(lines)
        screws = part.details("SCREWS", 2).use("STEEL")
        for share in np.linspace(0.02, 0.98, 14):
            spot = share * (len(grid) - 1)
            i = min(int(spot), len(grid) - 2)
            middle = [(line[0] + line[1]) / 2 for line in lines]
            up = inward(grid, i, 7)
            place = middle[i] + (middle[i + 1] - middle[i]) * (spot - i) + up * 0.0048
            screws.turn(place, up, [(0, 0.0042), (0.0014, 0.0040), (0.0026, 0)], 6)

    @staticmethod
    def _towing_mark(part, grid):
        """The red mark on the outside at the lower edge, beside the wheel: 005, 006 and 013."""
        near, far = (grid[4][j] * 0.45 + grid[5][j] * 0.55 for j in (-1, -2))
        down, along = far - near, unit(grid[4][-1] - grid[5][-1])
        corners = [near + down * share + along * side - Z * 0.0008
                   for share, side in ((0.04, -0.010), (0.04, 0.010), (0.75, 0.010), (0.75, -0.010))]
        part.use("RED").sheet(corners, [(0, 1, 2, 3)])

    def _gooseneck(self, part, y):
        """A bent arm that reaches from the hinge over the hole's edge to the door and runs along it."""
        pin = self._place(y, (0, 0))
        line = [pin, self._place(y, (-0.030, 0.046)), self._place(y, (-0.066, 0.040))]
        for width, lift in ((0.275, 0.016), (0.225, 0.006), (0.165, 0.006)):
            line.append(at(width, y, skin.belly(width, y) + THICK + lift))
        line, rings = curve(line, 3), []
        for i, place in enumerate(line):
            way = unit(line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)])
            rings.append(oval(place, np.cross(self.axis, way), self.axis, 0.0125 if i < 9 else 0.008, 0.008, 5, 8))
        part.use("PAINT_GREY").loft(rings)
        part.washer(pin, self.axis, 0.0060, 0.0170, 0.018)
        part.use("STEEL").bar(pin - self.axis * 0.022, pin + self.axis * 0.022, 0.0062)

    def _jack(self, name, tag):
        y = JACK_AT[self.name]
        self.hold = self.turned([self._place(y, JACK_HOLD)], self.rest)[0]
        self.top = self._place(y, JACK_TOP)
        rod, cylinder = Part(name + "_ROD" + tag, self.hold, self.door), Part(name + "_CYLINDER" + tag, self.top)
        way, long = unit(self.top - self.hold), float(np.linalg.norm(self.top - self.hold))
        shortest = min(self.reach(angle) for angle in range(0, 101, 5))
        rod.use("STEEL").washer(self.hold, self.axis, 0.0047, 0.0100, 0.014)
        rod.use("CHROME").bar(self.hold + way * 0.008, self.hold + way * (shortest - 0.022), 0.0060)
        start = long - shortest + 0.030
        cylinder.use("PAINT_GREY").turn(self.hold, way, [
            (start, 0.0065), (start, 0.0150), (start + 0.014, 0.0160), (start + 0.018, 0.0135), (long - 0.030, 0.0135),
            (long - 0.012, 0.0080)])
        cylinder.use("STEEL").washer(self.top, self.axis, 0.0047, 0.0110, 0.014)
        cylinder.bar(self.top - self.axis * 0.020, self.top + self.axis * 0.020, 0.0045)
        return rod, cylinder

    def reach(self, degrees):
        """The jack's length with the door open by an angle."""
        return float(np.linalg.norm(self.top - self.turned([self.hold], degrees - self.rest)[0]))

    def move(self, side, opened):
        """Gives door and jack their keys. `opened(share)` is how far the door is open, in degrees."""
        axis = tuple(float(value) for value in self.axis * (1, side, side))
        rest, keys = self.top - self.hold, {"door": [], "rod": [], "cylinder": []}
        for percent in FIVES:
            open_by = opened(percent / 100) - self.rest
            now = self.top - self.turned([self.hold], open_by)[0]
            jack = math.degrees(math.atan2(np.dot(np.cross(rest, now), self.axis), np.dot(rest, now)))
            for name, angle in (("door", -open_by), ("rod", jack + open_by), ("cylinder", jack)):
                keys[name].append((percent, {"turn": (axis, float(angle))}))
        for part, name in ((self.door, "door"), (self.rod, "rod"), (self.cylinder, "cylinder")):
            part.motion = ("GEAR_NOSE", keys[name])


def doors(tag):
    return NoseDoor(FRONT, tag), NoseDoor(REAR, tag)
