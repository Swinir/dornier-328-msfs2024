"""The body's skin as the gear needs it: sections across the aircraft, and places on them."""
import functools
import math

import numpy as np

from airframe.body import Body


@functools.lru_cache(maxsize=None)
def body():
    return Body()


@functools.lru_cache(maxsize=4096)
def section(forward, steps=720):
    """The skin's left half at a place along the aircraft: points (outboard, up) from its top round to the belly."""
    curves = body().section(-forward)
    line = []
    for part in range(steps + 1):
        turn = math.pi * part / steps
        far = body().radius(-forward, turn, curves)
        line.append((far * math.sin(turn), curves["widest at"] + far * math.cos(turn)))
    return np.array(line)


@functools.lru_cache(maxsize=4096)
def lengths(forward):
    """How far along the section each of its points is."""
    steps = np.hypot(*np.diff(section(forward), axis=0).T)
    return np.concatenate([[0.0], np.cumsum(steps)])


def place(forward, run):
    """The point of the section that lies `run` metres along it from the top."""
    line, far = section(forward), lengths(forward)
    return np.array([np.interp(run, far, line[:, 0]), np.interp(run, far, line[:, 1])])


def at_height(forward, up):
    """How far along the section its side passes a height."""
    return float(np.interp(-up, -section(forward)[:, 1], lengths(forward)))


def at_width(forward, outboard):
    """How far along the section the belly passes a distance from the middle plane."""
    line, far = section(forward), lengths(forward)
    low = int(line[:, 0].argmax())
    return float(np.interp(-outboard, -line[low:, 0], far[low:]))


def belly(outboard, forward):
    """The height of the belly there."""
    return float(place(forward, at_width(forward, outboard))[1])


def outside(point):
    """How far a point (outboard, forward, up) lies outside the skin; negative inside."""
    return body().outside((abs(point[0]), point[2], -point[1]))
