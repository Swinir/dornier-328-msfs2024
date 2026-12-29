"""Movements of the Blender scene as keys of glTF animations.

The sim plays an animation by percentage: its first key is 0 %, its last 100 %, straight in between. Every channel
here has a key at both ends, so that all channels of a clip span the same time.
"""
import math

import numpy as np
from mathutils import Matrix

from blender import kit
from blender.export import shapes

SECONDS = 100 / 30           # of a whole clip: a percent is one frame at 30 frames a second, as the sim's tools count
STEP = 30.0                  # degrees that a turn may span between two keys
JOINED = ("GEAR_NOSE", "GEAR_LEFT", "GEAR_RIGHT")  # with <clip>_COMPRESS: first half down, second half pressed


def spans(clip):
    """(name of the animation, its part from, to) that a Blender clip fills, as shares of the whole."""
    if clip in JOINED:
        return clip, 0.0, 0.5
    if clip.endswith("_COMPRESS") and clip.removesuffix("_COMPRESS") in JOINED:
        return clip.removesuffix("_COMPRESS"), 0.5, 1.0
    return clip, 0.0, 1.0


def percents(keys):
    """Where to put keys: the script's own, and more where a turn between two of them is wide."""
    places = sorted({0.0, 100.0} | {float(at) for at, _ in keys})
    found = [places[0]]
    for one, other in zip(places, places[1:]):
        turn = kit.between(keys, one).to_quaternion().rotation_difference(kit.between(keys, other).to_quaternion())
        parts = max(1, math.ceil(min(math.degrees(turn.angle), 360 - math.degrees(turn.angle)) / STEP - 1e-6))
        found += [one + (other - one) * part / parts for part in range(1, parts + 1)]
    return found


def quaternion(block):
    """The turn of a placement as (x, y, z, w)."""
    turn = Matrix(np.asarray(block)[:3, :3].tolist()).to_quaternion()
    return np.array((turn.x, turn.y, turn.z, turn.w))


def channels(place, clip, keys):
    """The keys of one node that stands at `place` on its parent at rest: (animation's name, times, turns, shifts).
    Turns or shifts are None when they never change."""
    name, start, end = spans(clip)
    times, turns, shifts = [], [], []
    for at in percents(keys):
        pose = place @ shapes.turned(kit.between(keys, at))
        turn = quaternion(pose)
        if turns and np.dot(turns[-1], turn) < 0:
            turn = -turn
        times.append(round((start + (end - start) * at / 100) * SECONDS, 5))
        turns.append(turn)
        shifts.append(pose[:3, 3])
    whole = round(SECONDS, 5)
    if times[0] > 0:
        times, turns, shifts = [0.0] + times, turns[:1] + turns, shifts[:1] + shifts
    if times[-1] < whole:
        times, turns, shifts = times + [whole], turns + turns[-1:], shifts + shifts[-1:]
    still = [np.ptp(np.array(rows), axis=0).max() < 1e-6 for rows in (turns, shifts)]
    return name, times, None if still[0] else turns, None if still[1] else shifts


def collect(branches):
    """All animations of a tree: {name: [(branch, "rotation" or "translation", times, rows)]}, moving nodes only."""
    found = {}
    for branch in branches:
        if branch.item is None or branch.item.clip is None:
            continue
        name, times, turns, shifts = channels(branch.place, branch.item.clip, branch.item.keys)
        rows = [(branch, path, times, keys) for path, keys in (("rotation", turns), ("translation", shifts))
                if keys is not None]
        if rows:
            found.setdefault(name, []).extend(rows)
    return found
