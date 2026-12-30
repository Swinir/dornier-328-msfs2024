"""How the nose leg folds and presses: every joint's angle at each moment, from the lengths between the pins.

Angles are counted from the parked position in the plane (forward, up). A `share` runs from 0, up and locked, to 1,
down; for the strut from 0, hanging, to 1, fully pressed.
"""
import functools
import math

import numpy as np

from blender.gear import skin
from blender.gear.fold import ease, far, heading, meet, turned, wrap
from blender.gear.sizes import (
    DRAG_KNEE_SHARE, DRAG_LOW, DRAG_LUG, DRAG_TOP, NOSE_AXLE, NOSE_DOOR_ENDS, NOSE_DOOR_FOOT, NOSE_DOOR_HALF,
    NOSE_DOOR_TOP, NOSE_HANGING, NOSE_JACK_TOP, NOSE_LEVER, NOSE_PRESSED, NOSE_RAKE, NOSE_TRUNNION, TORQUE_LINKS,
    TORQUE_LOW, TORQUE_TOP)

SWING = 93.5           # degrees: until the wheels clear the closed doors by about 0.02
RAKE = math.radians(NOSE_RAKE)
UPWARDS = np.array([-math.sin(RAKE), math.cos(RAKE)])     # along the parked leg, in (forward, up)
AHEAD = np.array([math.cos(RAKE), math.sin(RAKE)])
FRONT_DOORS = ((0.00, 0.20), (0.84, 1.00))      # shares while the front pair opens and closes; estimate
LEG_MOVES = (0.16, 0.86)
FRONT_OPEN = 95.0      # degrees, estimate


def place(spot, pressed=0.0):
    """A place on the parked leg, given (ahead, along), in the plane (forward, up)."""
    return NOSE_AXLE[1:] + AHEAD * spot[0] + UPWARDS * (spot[1] + pressed)


def knee():
    """The knee of the drag stay lies on the straight line between its ends when the leg is down."""
    low, top = np.array(DRAG_LOW), np.array(DRAG_TOP)
    return tuple(low + (top - low) * DRAG_KNEE_SHARE)


def lock_joint():
    """The joint between the two links of the downlock strut, near the knee and a little off their straight line."""
    one, other = np.array(knee()), np.array(DRAG_LUG)
    way = other - one
    return tuple(one + way * 0.305 - np.array([-way[1], way[0]]) * 0.04)


def _side(one, other, corner):
    way, to = np.asarray(other) - one, np.asarray(corner) - one
    return 1 if way[0] * to[1] - way[1] * to[0] > 0 else -1


def swing(share):
    """Every angle of the nose leg and its doors at a share of the way down."""
    leg = SWING * (1 - ease(share, *LEG_MOVES))
    pin, top = place(NOSE_TRUNNION), place(DRAG_TOP)
    low, bend = place(DRAG_LOW), place(knee())
    low_now = turned(low, pin, leg)
    knee_now = meet(low_now, far(low, bend), top, far(bend, top), 1)
    lug, joint = place(DRAG_LUG), place(lock_joint())
    lug_now = turned(lug, pin, leg)
    joint_now = meet(knee_now, far(bend, joint), lug_now, far(joint, lug), _side(bend, lug, joint))
    lever, jack = place(NOSE_LEVER), place(NOSE_JACK_TOP)
    upper = wrap(heading(top, knee_now) - heading(top, bend))
    jack_now = turned(jack, top, upper)
    opened, closing = (ease(share, *when) for when in FRONT_DOORS)
    return {"leg": leg,
            "stay lower": wrap(heading(low_now, knee_now) - heading(low, bend)),
            "stay upper": upper,
            "lock upper": wrap(heading(knee_now, joint_now) - heading(bend, joint)),
            "lock lower": wrap(heading(lug_now, joint_now) - heading(lug, joint)),
            "jack": wrap(heading(turned(lever, pin, leg), jack_now) - heading(lever, jack)),
            "front doors": FRONT_OPEN * opened * (1 - closing),
            "rear doors": rear_open() * opened}


@functools.lru_cache(maxsize=None)
def rear_open():
    """How far the rear doors stand open: from lying in the skin to where the photos show their lower edge."""
    forward = sum(NOSE_DOOR_ENDS[1:]) / 2
    hinge = np.array([NOSE_DOOR_HALF, skin.belly(NOSE_DOOR_HALF, forward)])
    middle = np.array([0.0, skin.belly(0.0, forward)])
    return abs(wrap(heading(NOSE_DOOR_TOP, NOSE_DOOR_FOOT) - heading(hinge, middle)))


@functools.lru_cache(maxsize=None)
def door_pin():
    """The rear doors' hinge pin (outboard, up) from the hole's edge: the place about which the door's upper edge
    turns from that edge to where the photos show it. The front pair gets the same."""
    forward = sum(NOSE_DOOR_ENDS[1:]) / 2
    edge = np.array([NOSE_DOOR_HALF, skin.belly(NOSE_DOOR_HALF, forward)])
    across = np.array(NOSE_DOOR_TOP) - edge
    away = np.array([-across[1], across[0]]) / (2 * math.tan(math.radians(rear_open()) / 2))
    return across / 2 + away


def press(share):
    """How far the strut has slid up from parked, and the torque links' angles then."""
    slid = NOSE_HANGING + (NOSE_PRESSED - NOSE_HANGING) * share
    top, low, low_now = place(TORQUE_TOP), place(TORQUE_LOW), place(TORQUE_LOW, slid)
    rest, now = torque_knee(), meet(top, TORQUE_LINKS[0], low_now, TORQUE_LINKS[1], -1)
    return {"slid": slid, "torque upper": wrap(heading(top, now) - heading(top, rest)),
            "torque lower": wrap(heading(low_now, now) - heading(low, rest))}


def torque_knee():
    """The knee of the torque links, parked, behind the leg."""
    return meet(place(TORQUE_TOP), TORQUE_LINKS[0], place(TORQUE_LOW), TORQUE_LINKS[1], -1)


def parked_share():
    """How far the strut is pressed when the aircraft is parked."""
    return -NOSE_HANGING / (NOSE_PRESSED - NOSE_HANGING)
