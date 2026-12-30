"""Packs boxes into a square: shelves of boxes, the highest first."""


def pack(sizes, side):
    """The lower left corner (x, y) of each box (width, height) on a square of this side, or None if they do not fit."""
    order = sorted(range(len(sizes)), key=lambda i: (-sizes[i][1], -sizes[i][0], i))
    places, shelves, top = [None] * len(sizes), [], 0
    for i in order:
        wide, high = sizes[i]
        shelf = next((one for one in shelves if one["x"] + wide <= side and one["high"] >= high), None)
        if shelf is None:
            if top + high > side or wide > side:
                return None
            shelf = {"x": 0, "y": top, "high": high}
            shelves.append(shelf)
            top += high
        places[i] = (shelf["x"], shelf["y"])
        shelf["x"] += wide
    return places
