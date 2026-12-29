"""How a main leg folds: every joint's angle at each moment, from the lengths between the pins.

Angles are counted from the parked position in the plane (outboard, up). A `share` runs from 0, up and locked, to 1,
down. For the strut a share runs from 0, hanging, to 1, fully pressed.
"""
import math

import numpy as np

from blender.gear import skin
from blender.gear.fold import ease, far, heading, meet, turned, wrap
from blender.gear.sizes import (
    ARM_HANGING, ARM_PARKED, ARM_PRESSED, DOOR_ARCH, DOOR_CREST, DOOR_ENDS, DOOR_FOOT, DOOR_HIGH, DOOR_ROD,
    DOOR_SEAM, LOCK_BRACKET, LOCK_JOINT, LOCK_TAIL, MAIN_PIVOT, MAIN_SPACING, MAIN_TYRE, SHOCK_ON_ARM, SHOCK_TOP,
    STAY_KNEE, STAY_LOW, STAY_TOP, TRUNNION)

ARM_LENGTH = math.hypot(0.440, 0.061)


def flat(point):
    """A place on the main leg in its plane of folding."""
    return np.array([point[0], point[2]], float)


def side_of(one, other, corner):
    """Which side of the way from one place to another a corner lies on, as fold.meet wants it."""
    way, to = np.asarray(other) - one, np.asarray(corner) - one
    return 1 if way[0] * to[1] - way[1] * to[0] > 0 else -1


def main_wheel_up(angle):
    """The middle of the outer main wheel with the leg swung up by an angle and the strut hanging."""
    drop = ARM_LENGTH * math.sin(math.radians(ARM_HANGING))
    return turned(flat(MAIN_PIVOT) + (MAIN_SPACING / 2, -drop), flat(TRUNNION), -angle)


def main_wheel_forward():
    return MAIN_PIVOT[1] - ARM_LENGTH * math.cos(math.radians(ARM_HANGING))


def main_swing(sunk=0.018):
    """How far the main leg swings: until its outer tyre lies `sunk` inside the belly (082, 089, 090: flush)."""
    low, high = 70.0, 100.0
    for _ in range(40):
        angle = (low + high) / 2
        middle = main_wheel_up(angle)
        out = np.array([math.cos(math.radians(angle)), -math.sin(math.radians(angle))])
        face = middle + out * MAIN_TYRE["width"] / 2
        if skin.belly(face[0], main_wheel_forward()) - face[1] > -sunk:
            low = angle
        else:
            high = angle
    return (low + high) / 2


SWING = main_swing()


class MainDoors:
    """The three panels of a main door. Closed they lie in the skin, so their shape comes from there; open they stand
    as the photos show. The manual's drawing names them: the upper one hinges on the hole's edge and turns up against
    the fairing, the middle one hangs on it, and the lower one, which hangs on the middle one, is moved by a rod from
    the leg. That upper and middle one turn evenly with the leg is a guess."""

    def __init__(self):
        middle = sum(DOOR_ENDS) / 2
        wheel = main_wheel_up(SWING)
        foot = skin.at_width(middle, wheel[0] + math.sqrt(DOOR_ARCH["radius"] ** 2 - DOOR_ARCH["half"] ** 2))
        self.seam_run = self._up_from(middle, foot, far(flat(DOOR_SEAM), flat(DOOR_FOOT)))
        self.seam = skin.place(middle, self.seam_run)
        self.top = skin.place(middle, self._up_from(middle, self.seam_run, far(flat(DOOR_SEAM), flat(DOOR_CREST))))
        self.foot = skin.place(middle, foot)
        self.hinge = skin.place(middle, skin.at_height(middle, DOOR_HIGH))
        self.crest = meet(self.hinge, far(self.hinge, self.top), flat(DOOR_SEAM), far(self.top, self.seam),
                          side_of(self.hinge, flat(DOOR_SEAM), flat(DOOR_CREST)))
        self.upper_open = (heading(self.hinge, self.crest) - heading(self.hinge, self.top)) % 360
        self.middle_open = wrap(heading(self.crest, flat(DOOR_SEAM)) - heading(self.top, self.seam))
        self.lower_open = wrap(heading(flat(DOOR_SEAM), flat(DOOR_FOOT)) - heading(self.seam, self.foot))
        self.rod_top = flat(DOOR_ROD)
        self.rod_low = self._rod_low()

    @staticmethod
    def _up_from(forward, run, chord):
        """The place along the section whose straight distance to `run` is `chord`, further up."""
        start = skin.place(forward, run)
        for back in np.arange(chord, chord * 1.4, 0.001):
            if far(skin.place(forward, run - back), start) >= chord:
                return run - back
        raise ValueError("the door is longer than the skin")

    def _rod_low(self):
        """Where the rod meets the lower panel, open: the place on its inside that is as far from the leg's end of
        the rod closed as open."""
        leg_up = turned(self.rod_top, flat(TRUNNION), -SWING)
        found = []
        for along in np.arange(0.10, 0.25, 0.0005):
            low = self.on_lower(along, 0.050)
            low_up = turned(low - flat(DOOR_SEAM), (0, 0), -self.lower_open) + self.seam
            found.append((abs(far(leg_up, low_up) - far(self.rod_top, low)), along, low))
        self.rod_miss, self.rod_along, low = min(found, key=lambda one: one[0])
        return low

    def on_lower(self, along, inside):
        """A place on the open lower panel, `along` metres of skin from the seam and `inside` its outer face."""
        middle = sum(DOOR_ENDS) / 2
        here, next_ = (skin.place(middle, self.seam_run + run) for run in (along, along + 0.001))
        way = (next_ - here) / far(here, next_)
        inward = np.array([way[1], -way[0]])
        if np.dot(inward, flat(TRUNNION) - here) < 0:
            inward = -inward
        return turned(here + inward * inside - self.seam, (0, 0), self.lower_open) + flat(DOOR_SEAM)

    def angles(self, share, leg):
        """The three panels and the rod at a moment, `leg` being the leg's angle then."""
        upper, middle = (-angle * (1 - ease(share)) for angle in (self.upper_open, self.middle_open))
        seam = turned(flat(DOOR_SEAM) - self.crest, (0, 0), middle) + turned(self.crest, self.hinge, upper)
        top = turned(self.rod_top, flat(TRUNNION), leg)
        reach, rod = far(flat(DOOR_SEAM), self.rod_low), far(self.rod_top, self.rod_low)
        low = meet(seam, reach, top, rod, side_of(flat(DOOR_SEAM), self.rod_top, self.rod_low))
        return {"door upper": upper, "door middle": middle,
                "door lower": wrap(heading(seam, low) - heading(flat(DOOR_SEAM), self.rod_low)),
                "door rod": wrap(heading(top, low) - heading(self.rod_top, self.rod_low))}


def swing(share, doors):
    """Every angle of a main leg at a share of the way down."""
    leg = -SWING * (1 - ease(share))
    low, top = turned(flat(STAY_LOW), flat(TRUNNION), leg), flat(STAY_TOP)
    lower, upper = far(flat(STAY_LOW), flat(STAY_KNEE)), far(flat(STAY_KNEE), top)
    knee = meet(low, lower, top, upper, -1)
    found = {"leg": leg,
             "stay lower": wrap(heading(low, knee) - heading(flat(STAY_LOW), flat(STAY_KNEE))),
             "stay upper": wrap(heading(top, knee) - heading(top, flat(STAY_KNEE)))}
    found.update(_lock_links(found, low, top))
    found.update(doors.angles(share, leg))
    return found


def _lock_links(stay, low, top):
    """The two small links between the stay's halves: straight when it is locked, folded with it."""
    bracket = turned(flat(LOCK_BRACKET) - flat(STAY_TOP), (0, 0), stay["stay upper"]) + top
    tail = turned(flat(LOCK_TAIL) - flat(STAY_LOW), (0, 0), stay["stay lower"]) + low
    first, second = far(flat(LOCK_BRACKET), flat(LOCK_JOINT)), far(flat(LOCK_JOINT), flat(LOCK_TAIL))
    side = side_of(flat(LOCK_BRACKET), flat(LOCK_TAIL), flat(LOCK_JOINT))
    joint = meet(bracket, first, tail, second, side)
    return {"lock upper": wrap(heading(bracket, joint) - heading(flat(LOCK_BRACKET), flat(LOCK_JOINT))),
            "lock lower": wrap(heading(tail, joint) - heading(flat(LOCK_TAIL), flat(LOCK_JOINT)))}


def shock_low(arm):
    """The lower pin of the shock strut (forward, up) with the arm `arm` degrees below level."""
    down, along, above = math.radians(arm), *SHOCK_ON_ARM
    pivot = np.array([MAIN_PIVOT[1], MAIN_PIVOT[2]])
    return pivot + np.array([-along * math.cos(down) - above * math.sin(down),
                             -along * math.sin(down) + above * math.cos(down)])


def press(share):
    """Arm and shock strut at a share of the strut's travel, in the plane (forward, up). The share is one of the
    axle's height."""
    high, low = (math.sin(math.radians(arm)) for arm in (ARM_PRESSED, ARM_HANGING))
    arm = math.degrees(math.asin(low + (high - low) * share))
    top = np.array([SHOCK_TOP[1], SHOCK_TOP[2]])
    strut = heading(shock_low(arm), top) - heading(shock_low(ARM_PARKED), top)
    return {"arm": arm - ARM_PARKED, "strut": wrap(strut), "strut length": far(shock_low(arm), top)}


def parked_share():
    """How far the strut is pressed when the aircraft is parked."""
    high, low, now = (math.sin(math.radians(arm)) for arm in (ARM_PRESSED, ARM_HANGING, ARM_PARKED))
    return (now - low) / (high - low)
