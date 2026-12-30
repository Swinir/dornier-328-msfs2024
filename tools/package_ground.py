"""Where doors, cable and hose of the parked aircraft are: numbers for the template of flight_model.cfg, beside those
of tools/package_values.py. The simulator's vehicles drive to these points. A template asks for {=entrance_z .2f}, _x
and _y.
"""
import math

from package_values import M, centre, ground, nose, top

# door: side (-1 left), m from the nose to its middle, m from the centre line down to its sill; as in the 3D model
DOORS = {"entrance": (-1, 4.008, 0.783), "cargo": (-1, 14.310, 0.728), "service": (1, 12.558, 0.818)}
DOOR = "placed from photos, as the door of the 3D model"
# Where the vehicle's cable or hose ends: m right of the middle, behind the nose, above the ground. The socket is on the
# left side, 2.525 m behind the nose, the refuelling lid under the right wing, 6.37 to 6.73 m out (the 3D model).
PLUGS = {"cable": (-2.40, 2.525, 0.30), "hose": (6.55, 8.10, 0.30)}
PLUG = "beside the socket or lid of the 3D model; how far from it and how high is a guess"


def door(name, axis):
    """How a door's place is worked out: the middle of its sill, on the skin of a round fuselage."""
    side, back, down = DOORS[name]
    return {"z": lambda g: -(nose(g) + back) * M, "y": lambda g: (centre(g) - down) * M,
            "x": lambda g: side * math.sqrt((top(g) - centre(g)) ** 2 - down ** 2) * M}[axis]


def plug(name, axis):
    """How the end of a cable or hose is worked out."""
    right, back, above = PLUGS[name]
    return {"z": lambda g: -(nose(g) + back) * M, "y": lambda g: (ground(g) + above) * M, "x": lambda g: right * M}[axis]


VALUES = {"%s_%s" % (name, axis): (door(name, axis), DOOR) for name in DOORS for axis in "zxy"}
VALUES.update({"%s_%s" % (name, axis): (plug(name, axis), PLUG) for name in PLUGS for axis in "zxy"})
