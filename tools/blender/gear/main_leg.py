"""Puts a main leg together and gives every part its movement. See fold_main.py for the angles.

On what each part hangs decides how it moves: the arm on the casting, the wheels on the arm, the piston of the shock
strut on the casting and its cylinder on the arm. So no object needs two clips.
"""
import math

import numpy as np
from mathutils import Matrix, Vector

from blender.gear import fold_main, main_arm, main_body, main_doors, main_hoses, main_stay
from blender.gear.emit import FIVES, emit, swing_keys
from blender.gear.fold import turned
from blender.gear.rim import main_rim
from blender.gear.sizes import (
    ASSIST_LOW, ASSIST_TOP, JACK_LOW, JACK_TOP, MAIN_AXLE, MAIN_RIM, MAIN_SPACING, MAIN_TYRE, TRUNNION, at)
from blender.gear.tyre import tyre

GROOVES = (0.0195, 0.056)       # on each side of the tread's middle, photos of the tread
JACKS = {"jack ": (JACK_LOW, JACK_TOP), "assist ": (ASSIST_LOW, ASSIST_TOP)}      # pins on the leg, on the airframe
ROLL = [(percent, {"turn": ((1, 0, 0), -3.6 * percent)}) for percent in FIVES]


def main_leg(side, hole, into):
    """`side` is 1 for the right leg and -1 for the left."""
    tag, clip = ("_R", "GEAR_RIGHT") if side > 0 else ("_L", "GEAR_LEFT")
    parts = _parts(tag, hole)
    poses = {percent: fold_main.swing(percent / 100, hole.doors) for percent in FIVES}
    for name, joint, on in (("body", "leg", None), ("stay upper", "stay upper", None),
                            ("stay lower", "stay lower", "leg"), ("lock upper", "lock upper", "stay upper"),
                            ("lock lower", "lock lower", "stay lower"), ("door upper", "door upper", None),
                            ("door middle", "door middle", "door upper"), ("door lower", "door lower", "door middle"),
                            ("door rod", "door rod", "leg")):
        keys = [(percent, {"turn": ((0, 1, 0), -side * (pose[joint] - (pose[on] if on else 0.0)))})
                for percent, pose in poses.items()]
        parts[name].motion = (clip, keys)
    for name, pins in JACKS.items():
        for piece in ("rod", "cylinder"):
            parts[name + piece].motion = (clip, _jack_keys(poses, side, piece == "rod", *pins))
    rest = 100 * fold_main.parked_share()
    for name, joint, on in (("arm", "arm", None), ("shock cylinder", "strut", "arm"), ("shock piston", "strut", None)):
        parts[name].motion = (clip + "_COMPRESS", swing_keys(
            lambda share, joint=joint: fold_main.press(share)[joint],
            (lambda share, on=on: fold_main.press(share)[on]) if on else None, axis=(1, 0, 0), extra=(rest,)))
    for name in ("rim outer", "rim inner"):
        parts[name].motion = ("WHEEL_RIGHT" if side > 0 else "WHEEL_LEFT", ROLL)
    for part in parts.values():
        emit(part, side, into)
    for name, face in (("OUTER", 1), ("INNER", -1)):
        place = MAIN_AXLE + at(face * MAIN_SPACING / 2, 0, 0) - parts["arm"].origin
        tyre("GEAR_MAIN_TYRE_%s%s" % (name, tag), MAIN_TYRE, MAIN_RIM, GROOVES, into, parts["arm"].made,
             place * [side, 1, 1])
    return parts


def _parts(tag, hole):
    body = main_body.body(tag)
    main_hoses.hoses(body)
    arm = main_arm.arm(tag, body)
    cylinder, piston = main_arm.shock(tag, body, arm)
    upper, lower = main_stay.upper(tag), main_stay.lower(tag, body)
    first, second = main_stay.locks(tag, upper, lower)
    rod, cylinder_of_jack = main_stay.jack("JACK", tag, body, *JACKS["jack "], 0.395)       # leg up: 0.413
    assist_rod, assist_cylinder = main_stay.jack("ASSIST", tag, body, *JACKS["assist "], 0.255, 0.8, pipes=False)
    door_upper = main_doors.upper(tag, hole)
    door_middle = main_doors.middle(tag, hole, door_upper)
    parts = {"body": body, "arm": arm, "shock cylinder": cylinder, "shock piston": piston, "stay upper": upper,
             "stay lower": lower, "lock upper": first, "lock lower": second, "jack rod": rod,
             "jack cylinder": cylinder_of_jack, "assist rod": assist_rod, "assist cylinder": assist_cylinder,
             "door upper": door_upper, "door middle": door_middle,
             "door lower": main_doors.lower(tag, hole, door_middle),
             "door rod": main_doors.rod(tag, body, hole.doors)}
    for name, face in (("outer", 1), ("inner", -1)):
        place = MAIN_AXLE + at(face * MAIN_SPACING / 2, 0, 0)
        parts["rim " + name] = main_rim("GEAR_MAIN_RIM_%s%s" % (name.upper(), tag), place, face, arm)
    return parts


def _jack_keys(poses, side, on_leg, low, top):
    """The jack's ends are not in one plane across the aircraft, so it turns about a slanting axis that changes."""
    rest, keys = Vector(top - low), []
    for percent, pose in poses.items():
        x, z = turned((low[0], low[2]), (TRUNNION[0], TRUNNION[2]), pose["leg"])
        turn = rest.rotation_difference(Vector(top - at(x, low[1], z)))
        if on_leg:
            turn = Matrix.Rotation(math.radians(pose["leg"]), 3, "Y").to_quaternion() @ turn
        axis, angle = turn.to_axis_angle()
        mirrored = (axis.x, axis.y * side, axis.z * side)
        keys.append((percent, {"turn": (tuple(np.round(mirrored, 7).tolist()), math.degrees(angle))}))
    return keys
