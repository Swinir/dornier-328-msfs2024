"""Puts the nose leg together and gives every part its movement. See fold_nose.py for the angles.

The leg turns up with everything on it; the collar on it steers; the piston in the collar slides; the wheels on the
piston turn. So each of those is an object with one clip.
"""
import numpy as np

from blender.gear import fold_nose, nose_body, nose_fork, nose_lamps, nose_stay
from blender.gear.emit import FIVES, emit, swing_keys
from blender.gear.main_leg import ROLL
from blender.gear.nose_body import UP, X
from blender.gear.nose_doors import doors
from blender.gear.rim import nose_rim
from blender.gear.sizes import NOSE_RIM, NOSE_SPACING, NOSE_TYRE
from blender.gear.tyre import tyre

GROOVES = (0.0185, 0.050)       # on each side of the tread's middle, photos of the tread
STEER = 60.0                    # degrees to each side; the brief's number


def nose_leg(into):
    parts = _parts()
    poses = {percent: fold_nose.swing(percent / 100) for percent in FIVES}
    for name, joint, on in (("body", "leg", None), ("stay lower", "stay lower", "leg"),
                            ("stay upper", "stay upper", None), ("lock upper", "lock upper", "stay upper"),
                            ("lock lower", "lock lower", "leg"), ("jack rod", "jack", "leg"),
                            ("jack cylinder", "jack", "stay upper")):
        parts[name].motion = ("GEAR_NOSE", [
            (percent, {"turn": ((1, 0, 0), pose[joint] - (pose[on] if on else 0.0))}) for percent,
            pose in poses.items()])
    up = tuple(UP.tolist())
    parts["collar"].motion = ("GEAR_NOSE_STEER", [(percent, {"turn": (up, STEER * (1 - percent / 50))})
                                                  for percent in (0, 25, 50, 75, 100)])
    rest = 100 * fold_nose.parked_share()
    parts["piston"].motion = ("GEAR_NOSE_COMPRESS", [
        (percent, {"slide": tuple((UP * fold_nose.press(percent / 100)["slid"]).tolist())})
        for percent in sorted({*FIVES, rest})])
    for name in ("torque upper", "torque lower"):
        parts[name].motion = ("GEAR_NOSE_COMPRESS", swing_keys(
            lambda share, name=name: fold_nose.press(share)[name], axis=(1, 0, 0), extra=(rest,)))
    for name in ("rim left", "rim right"):
        parts[name].motion = ("WHEEL_NOSE", ROLL)
    for part in parts.values():
        emit(part, 1, into)
    for face, tag in ((-1, "_L"), (1, "_R")):
        place = X * face * NOSE_SPACING / 2
        tyre("GEAR_NOSE_TYRE" + tag, NOSE_TYRE, NOSE_RIM, GROOVES, into, parts["piston"].made, place, 0.0058, 0.0065)
        parts["rear door" + tag] = _doors(face, tag, into)
    return parts


def _doors(side, tag, into):
    """Makes the two doors of one side and gives back the rear one, which carries a text."""
    front, rear = doors(tag)
    for door, name in ((front, "front doors"), (rear, "rear doors")):
        door.move(side, lambda share, name=name: fold_nose.swing(share)[name])
        for part in (door.door, door.rod, door.cylinder):
            emit(part, side, into)
    return rear


def _parts():
    body = nose_body.body()
    collar = nose_fork.collar(body)
    piston = nose_fork.piston(collar)
    upper_link, lower_link = nose_fork.torque_links(collar, piston)
    lower, upper = nose_stay.stay(body)
    first, second = nose_stay.locks(body, upper)
    rod, cylinder = nose_stay.jack(body, upper)
    parts = {"body": body, "collar": collar, "piston": piston, "torque upper": upper_link, "torque lower": lower_link,
             "stay lower": lower, "stay upper": upper, "lock upper": first, "lock lower": second, "jack rod": rod,
             "jack cylinder": cylinder}
    parts.update((part.name, part) for part in nose_lamps.lamps(body))
    for name, face, tag in (("rim left", -1, "_L"), ("rim right", 1, "_R")):
        middle = np.array(piston.origin) + X * face * NOSE_SPACING / 2
        parts[name] = nose_rim("GEAR_NOSE_RIM" + tag, middle, face, piston)
    return parts
