"""Where the lights of systems.cfg shine from: numbers for its template beside those of tools/package_values.py.

LIGHTS has metres to the right of the middle, behind the nose and above the fuselage's centre line. A template asks for
{=light_<name>_z .2f}, _x and _y and puts a minus before x for the light on the left. The lamps outside stand where the
3D model has its lamps: when one moves there, move it here too.
"""
from package_values import M, centre, nose

LAMP = "at the lamp of the 3D model, which is placed from photos"
ROOM = "placed by eye in the 3D model's cockpit and cabin"
LIGHTS = {  # name: (right, behind the nose, above the centre line, how it was placed)
    "nav": (10.47, 9.53, 1.28, LAMP), "strobe": (10.47, 9.60, 1.28, LAMP), "tail": (0, 20.92, 0.61, LAMP),
    "beacon": (0, 9.71, -1.62, LAMP), "landing": (1.18, 7.21, -0.86, LAMP), "wing": (1.19, 3.20, 0.0, LAMP),
    "logo": (1.38, 19.91, 4.46, LAMP), "hold": (0, 14.30, 1.04, LAMP),
    "cabin1": (0, 5.00, 0.95, ROOM), "cabin2": (0, 7.50, 0.95, ROOM), "cabin3": (0, 10.00, 0.95, ROOM),
    "cabin4": (0, 12.30, 0.95, ROOM),
    "dome": (0, 3.10, 0.88, ROOM), "compass": (0, 1.97, 0.70, ROOM), "overhead": (0, 2.40, 0.55, ROOM),
    "flood": (0.45, 2.10, 0.41, ROOM), "flood_middle": (0, 2.05, 0.46, ROOM),
    "instruments": (0.45, 1.95, 0.20, ROOM), "instruments_middle": (0, 1.95, 0.20, ROOM),
    "pedestal": (0, 2.25, 0.25, ROOM),
}


def values():
    """name -> (how it is worked out from g, how it was estimated), as package_values.VALUES has them."""
    found = {}
    for name, (right, behind, above, how) in LIGHTS.items():
        found["light_%s_z" % name] = (lambda g, behind=behind: -(nose(g) + behind) * M, how)
        found["light_%s_x" % name] = (lambda g, right=right: right * M, how)
        found["light_%s_y" % name] = (lambda g, above=above: (centre(g) + above) * M, how)
    return found


VALUES = values()
