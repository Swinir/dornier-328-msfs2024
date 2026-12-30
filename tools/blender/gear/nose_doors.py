"""The four doors under the nose leg. The front pair opens only while the leg passes; the rear pair stays open with the
leg down. Photo 005 shows the rear pair and 015 the closed front pair; the small jacks that move them are a guess.
"""
import math

import numpy as np
from mathutils import Matrix, Vector

from blender.gear import skin
from blender.gear.emit import FIVES
from blender.gear.fold_nose import door_pin, rear_open
from blender.gear.panels import GAP, THICK, inward, panel, patch
from blender.gear.plates import plate, rounded
from blender.gear.sizes import NOSE_DOOR_ENDS, NOSE_DOOR_HALF, at
from blender.gear.solids import Part, curve, unit

X, Y, Z = np.eye(3)
FRONT, REAR = "FRONT", "REAR"
PAN = 0.020                                     # from the skin's outside to the raised inner skin
JACK_AT = {FRONT: -1.310, REAR: -2.150}         # along the aircraft, clear of stay, leg and wheels
JACK_HOLD = (-0.115, 0.052)                    # its pins from the hinge: on the door, on the airframe
JACK_TOP = {FRONT: (-0.075, 0.250), REAR: (-0.040, 0.285)}


def on_line(line, share):
    """The point a share of the way along a flat line of evenly numbered points."""
    line = np.array(line)
    return [float(np.interp(share * (len(line) - 1), range(len(line)), line[:, k])) for k in (0, 1)]


def _pan(part, grid):
    """The raised inner skin with its sloping edges, as the photos of the open rear pair show it."""
    inner = [[grid[i][j] + inward(grid, i, j) * PAN for j in range(1, 7)] for i in range(1, 10)]
    size = len(inner[0])
    rim = [(i, 0) for i in range(9)] + [(8, j) for j in range(1, size)] + [(i, size - 1) for i in range(7, -1, -1)]
    rim += [(0, j) for j in range(size - 2, 0, -1)]
    foot = []
    for i, j in rim:
        away = Y * ((i == 0) - (i == 8)) * 0.022 + unit(grid[i + 1][0] - grid[i + 1][7]) * (
            (j == 0) - (j == size - 1)) * 0.022
        foot.append(grid[i + 1][j + 1] + inward(grid, i + 1, j + 1) * 0.009 + away)
    faces = [(i * size + j, i * size + j + 1, (i + 1) * size + j + 1, (i + 1) * size + j)
             for i in range(8) for j in range(size - 1)]
    start = 9 * size
    for k, (one, other) in enumerate(zip(rim, rim[1:] + rim[:1])):
        faces.append((one[0] * size + one[1], other[0] * size + other[1], start + (k + 1) % len(rim), start + k))
    faces.append(tuple(range(start, start + len(rim)))[::-1])
    part.use("PAINT_GREY").add([point for row in inner for point in row] + foot, faces)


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
        panel(part, grid, 0.010, slant=0.014, inside="PAINT_GREY")
        _pan(part, grid)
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
        part.use("BLACK").washer(hold, self.axis, 0.0100, 0.0175, 0.018)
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
        """A bent flat casting that reaches from the hinge over the hole's edge to the door, with a slot and a hole, and
        a flange with a wavy edge that is screwed to the door."""
        pin, up = self._place(y, (0, 0)), np.cross(X, self.axis)

        def on_door(width, lift):
            place = at(width, y, skin.belly(width, y) + PAN + lift)
            return place - self.axis * np.dot(place - pin, self.axis)

        line = [pin, self._place(y, (-0.034, 0.054)), self._place(y, (-0.072, 0.052)),
                *(on_door(*spot) for spot in ((0.275, 0.026), (0.225, 0.016), (0.165, 0.007)))]
        line = [(float(np.dot(place - pin, X)), float(np.dot(place - pin, up))) for place in curve(line, 2)]
        way = np.gradient(np.array(line), axis=0)
        side = np.stack([-way[:, 1], way[:, 0]], 1) / np.linalg.norm(way, axis=1)[:, None]
        half = np.interp(np.linspace(0, 1, len(line)), (0, 0.2, 0.35, 0.5, 0.7, 1),
                         (0.012, 0.010, 0.012, 0.018, 0.015, 0.006))
        rims = [[tuple(place) for place in line + side * half[:, None] * face] for face in (1, -1)]
        slot, bolt = np.array(on_line(line, 0.56)), np.array(on_line(line, 0.40))
        along = unit(np.array(on_line(line, 0.62)) - slot)
        holes = [tuple(slot + along * x + np.array([-along[1], along[0]]) * z) for x, z in rounded(
            [(-0.020, -0.0075), (0.020, -0.0075), (0.020, 0.0075), (-0.020, 0.0075)], 0.0070)]
        plate(part.use("PAINT_GREY"), rims[0] + rims[1][::-1], [holes], 0.013, pin, X, up)
        toward = self.axis * (1 if y > self.pin[1] else -1)             # the flange looks to the door's nearer end
        near, far = on_door(0.275, 0.002), on_door(0.165, 0.002)
        middle, long = (near + far) / 2, np.linalg.norm(far - near) / 2
        lobes = [(-long, 0), (long, 0), (long, 0.024), (long * 0.55, 0.024), (long * 0.35, 0.014), (long * 0.2, 0.026),
                 (-long * 0.2, 0.026), (-long * 0.35, 0.014), (-long * 0.55, 0.024), (-long, 0.024)]
        if self.name == FRONT:                              # hardly ever seen open: a plain flange without screws
            lobes = [lobes[0], lobes[1], lobes[2], lobes[-1]]
        plate(part, rounded(lobes, 0.006, 1), [], 0.0045, middle, far - near, toward, 0.001)
        screws = part.details("SCREWS", 2).use("STEEL")
        for share in (-0.8, 0.0, 0.8) if self.name == REAR else ():
            place = middle + (far - near) / 2 * share + toward * 0.017
            screws.turn(place + up * 0.0018, up, [(0, 0.0038), (0.0022, 0.0034), (0.0026, 0)], 6)
        eye = pin + X * bolt[0] + up * bolt[1]
        part.use("BLACK").bar(eye - self.axis * 0.010, eye + self.axis * 0.010, 0.0075, 8)
        part.use("PAINT_GREY").washer(pin, self.axis, 0.0060, 0.0170, 0.018)
        part.use("STEEL").bar(pin - self.axis * 0.022, pin + self.axis * 0.022, 0.0062)

    def _jack(self, name, tag):
        y = JACK_AT[self.name]
        self.hold = self.turned([self._place(y, JACK_HOLD)], self.rest)[0]
        self.top = self._place(y, JACK_TOP[self.name])
        rod, cylinder = Part(name + "_ROD" + tag, self.hold, self.door), Part(name + "_CYLINDER" + tag, self.top)
        way, long = unit(self.top - self.hold), float(np.linalg.norm(self.top - self.hold))
        shortest = min(self.reach(angle) for angle in range(0, 101, 5))
        rod.use("STEEL").washer(self.hold, self.axis, 0.0047, 0.0100, 0.014)
        rod.use("CHROME").bar(self.hold + way * 0.008, self.hold + way * (shortest - 0.022), 0.0060)
        start = long - shortest + 0.030
        cylinder.use("PAINT_GREY").turn(self.hold, way, [
            (start, 0.0065), (start, 0.0105), (start + 0.012, 0.0110), (start + 0.016, 0.0095), (long - 0.030, 0.0095),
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
