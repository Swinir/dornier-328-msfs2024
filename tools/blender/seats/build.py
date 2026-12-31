"""Builds the three seats of the cockpit in the collection "seats": a part of its own, because the sim takes no more than
250,000 points a file and the cockpit's room is full of small things. Their scripts are the room's, in ../cockpit/."""
from blender import kit
from blender.cockpit import jump_seat, places, seats


def build():
    """Both pilots' seats and the observer's."""
    into = kit.collection("seats")
    jump_seat.build(into)
    for side in places.SIDES:
        seats.build(into, side, (side * places.SEAT[0], places.SEAT[1], places.FLOOR))
    return into
