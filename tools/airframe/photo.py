"""The cameras of the photos in data/airframe-shape.json: where a point of the aircraft shows in a photo, and
how far a line of sight passes from the body's skin.

A point is (left of the middle plane, above the row of cabin windows, behind the nose) in metres; a place in a
photo is (pixels from the left, pixels from the top).
"""
import math


def seen(photo, point):
    """Where a point shows in the photo."""
    camera = photo["camera"]
    away = [a - b for a, b in zip(point, camera["place"])]
    right, down, ahead = (sum(turn * way for turn, way in zip(row, away)) for row in camera["turn"])
    return tuple(size / 2 + camera["zoom"] * side / ahead for size, side in zip(photo["size"], (right, down)))


def sight(photo, at):
    """The line of sight through a place in the photo: the camera's place and a direction of length 1."""
    camera = photo["camera"]
    ways = [(value - size / 2) / camera["zoom"] for value, size in zip(at, photo["size"])] + [1.0]
    line = [sum(ways[row] * camera["turn"][row][axis] for row in range(3)) for axis in range(3)]
    length = math.hypot(*line)
    return camera["place"], [value / length for value in line]


def nearest(photo, at, body, box=((-1.6, 1.6), (-2.0, 1.6)), steps=24):
    """The point where the line of sight through a place in the photo comes closest to the body's skin, or runs
    deepest inside it. None when the line misses the box round the body."""
    start, way = sight(photo, at)
    near, far = 0.0, math.inf
    for from_, along, (low, high) in zip(start, way, (*box, (0.0, body.length))):
        if abs(along) > 1e-12:
            one, other = (low - from_) / along, (high - from_) / along
            near, far = max(near, min(one, other)), min(far, max(one, other))
    if near >= far:
        return None

    def place(share):
        return [a + (near + (far - near) * share) * b for a, b in zip(start, way)]

    low, high = 0.0, 1.0
    for _ in range(3):  # look along the line, then closer round the nearest place
        shares = [low + (high - low) * step / steps for step in range(steps + 1)]
        best = min(shares, key=lambda share: body.outside(place(share)))
        reach = (high - low) / steps
        low, high, steps = max(0.0, best - reach), min(1.0, best + reach), 6
    return place(best)


def gap(photo, at, body):
    """How far the line of sight through a place in the photo passes outside the body's skin, in metres; negative
    when it goes through the body. An outline that fits gives 0. None when the line misses the body by far."""
    point = nearest(photo, at, body)
    return None if point is None else body.outside(point)
