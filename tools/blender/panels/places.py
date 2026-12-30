"""Where the pilots' panels are, in the aircraft's axes (x right, y forward, z up, metres).

Measured from four cockpit photos solved together: CC-ACG (big/031), a 328JET in flight (032), I-AIRX (035) and the
Aerocardal overhead (036). Size comes from the screens (tube part 7 x 8 inches) and the 146 mm radio racks, place and
tilt from the windscreen's edges in data/airframe-shape.json. The photos agree within about 10 mm; what only one
photo shows, or none, is marked estimate.
"""
import json
import math

from mathutils import Matrix, Vector


class Frame:
    """A flat panel's own axes: u to the right as the pilot reads it, v to the top of the letters, w out of it."""

    def __init__(self, origin, across, up):
        self.origin = Vector(origin)
        self.across = Vector(across).normalized()
        up = Vector(up)
        self.up = (up - self.across * up.dot(self.across)).normalized()
        self.out = self.across.cross(self.up)

    def at(self, u, v, w=0.0):
        """A place on the panel in the aircraft's axes."""
        return self.origin + self.across * u + self.up * v + self.out * w

    def matrix(self, u=0.0, v=0.0, w=0.0):
        """The transform of a thing standing on the panel: its x = u, y = v, z = w."""
        turn = Matrix((self.across, self.up, self.out)).transposed().to_4x4()
        return Matrix.Translation(self.at(u, v, w)) @ turn

    def moved(self, u=0.0, v=0.0, w=0.0):
        """The same axes with their origin somewhere else on, or above, the panel."""
        return Frame(self.at(u, v, w), self.across, self.up)


def sloped(origin, degrees):
    """A panel across the aircraft; its letters' top points forward and up by `degrees` from level."""
    angle = math.radians(degrees)
    return Frame(origin, (1, 0, 0), (0, math.cos(angle), math.sin(angle)))


# v = 0 at the upper edge of the bezels. Leans 19.3 degrees forward.
MAIN = sloped((0, -1.749, -0.013), 70.7)
MAIN_BOTTOM, MAIN_TOP = -0.252, 0.043
MAIN_OUTLINE = [(0.895, -0.252), (0.866, -0.200), (0.803, -0.140), (0.711, -0.069), (0.600, 0.004), (0.560, 0.043)]
# v = 0 at the lower edge of the glareshield's blue face.
GLARE = sloped((0, -1.985, 0.112), 77.5)
GLARE_HEIGHT = 0.116
BROW = [(0.0, -2.028, 0.243), (0.247, -2.011, 0.240), (0.672, -2.205, 0.172)]
BROW_THICK, BROW_THIN = 0.030, 0.012    # at the middle and at the ends
FACE_TIP = (0.651, -1.959, 0.106)
# The pedestal's front slope: v = 0 at its upper edge, just under the main panel.
SLOPE = sloped((0, -1.880, -0.250), 35.0)
SLOPE_LENGTH = 0.240
# The drum of the levers: part of a circle seen from the side. Angles from straight up towards the rear.
DRUM_CENTRE, DRUM_RADIUS = (-2.185, -0.624), 0.300
DRUM_FRONT, DRUM_REAR = -4.0, 39.6
DRUM_HALF = 0.147
# The level rear part: v = 0 at its rear end, where the light blue cover starts.
AFT = sloped((0, -2.560, -0.401), 2.5)
AFT_LENGTH = 0.176
COVER_REAR = -2.690                     # estimate: photo 031 loses it at the picture's edge
PEDESTAL_HALF = [(-1.880, 0.2310), (-1.950, 0.2300), (-2.000, 0.2225), (-2.060, 0.2050), (-2.130, 0.1845),
                 (-2.220, 0.1690),
                 (-2.390, 0.1570), (-2.690, 0.1570)]
FLOOR = -1.02                           # estimate: cabin height 1.88 m under the ceiling
# The overhead: letters' top towards the rear, u to the right as the pilot looks up. Its front strip is steeper than
# the rest, or the square buttons in photo 036 would not come out square.
STRIP = sloped((0, -2.003, 0.456), 156.7)
STRIP_LENGTH = 0.1415
OVERHEAD = sloped(STRIP.at(0, STRIP_LENGTH), 162.5)
OVERHEAD_LENGTH = 0.345                 # electric panel from photo 036, the rows behind it from a poster's proportions
OVERHEAD_SEAM, OVERHEAD_HALF = 0.173, 0.330
# The breaker panel behind it lies flatter, so that it clears the roof. Tilt: estimate.
BREAKERS = sloped(OVERHEAD.at(0, OVERHEAD_LENGTH + 0.002), 170)
BREAKERS_LENGTH = 0.205
# Breaker panels on the side walls: the maker's drawing shows them beside and behind the seats; place: estimate.
SIDE_RIGHT = Frame((1.030, -2.750, -0.300), (0, -1, 0), (0.035, 0, 1))
SIDE_LEFT = Frame((-1.030, -2.750, -0.300), (0, 1, 0), (-0.035, 0, 1))
SIDE_SIZE = (0.380, 0.420)
# The breaker panel on the front of the right avionics rack, beside the doorway: AOM volume 1, PDF page 53, shows it
# there at the height of the head. Its exact place is an estimate; the rack's front is at y -3.040.
REAR = Frame((0.475, -3.028, 0.145), (-1, 0, 0), (0, 0, 1))
REAR_SIZE, REAR_THICK = (0.216, 0.352), 0.0125
EYE = (0.455, -2.480, 0.300)            # both pilots' heads in photo 032
YOKE = (0.464, -2.086, -0.100)          # middle of the hub's pad, controls neutral or a little forward
YOKE_HORN = (0.600, -1.994, 0.018)      # top of the outer horn
SEAT = (0.455, -2.610, -0.500)          # estimate: 0.80 m under and 0.13 m behind the eye
COMPASS = (0.0, -1.907, 0.426)


def dimmer(name, place):
    """Which knob of the overhead dims the lettering of a board at a place: DIM_ and this. The manual gives each side,
    the centre panel, overhead and pedestal a knob; where the sides end, and the guidance panel's, are estimates."""
    if place[2] > STRIP.origin[2] - 0.05:
        return "OVERHEAD"
    if place[2] < SLOPE.origin[2]:
        return "PEDESTAL"
    if "STANDBY" in name:
        return "STBY"
    if "GUIDANCE" in name or abs(place[0]) < 0.186:     # the joints beside the middle display
        return "INSTRUMENTS_CENTER"
    return "INSTRUMENTS" if place[0] < 0 else "INSTRUMENTS_INNER"


def drum(degrees, x=0.0, above=0.0):
    """A place on the lever drum, `above` metres over its surface."""
    angle, far = math.radians(degrees), DRUM_RADIUS + above
    return Vector((x, DRUM_CENTRE[0] - far * math.sin(angle), DRUM_CENTRE[1] + far * math.cos(angle)))


def write_layout(path):
    """The places for whoever builds the shell round the panels."""
    def plain(vector):
        return [round(value, 4) for value in vector]

    def corners(frame, half, low, high):
        return [plain(frame.at(u, v)) for u, v in ((-half, low), (half, low), (half, high), (-half, high))]

    def describe(frame):
        return {"origin": plain(frame.origin), "across": plain(frame.across), "up": plain(frame.up),
                "out": plain(frame.out)}

    both = {"right": (1, 1, 1), "left": (-1, 1, 1)}

    def pair(place):
        return {side: [round(a * b, 4) for a, b in zip(place, turn)] for side, turn in both.items()}

    data = {
        "about": "Axes as in CONTRACT.md. Corners: lower left, lower right, upper right, upper left as the pilot reads "
                 "the panel. Everything listed here is built by tools/blender/panels, with its sides and backs, except "
                 "eyes, yokes, seats, floor and compass, which are for the shell.",
        "accuracy": "about 10 mm where photos show it; floor, seats, side breakers, breaker tilt are estimates",
        "main_panel": {**describe(MAIN), "lean_forward_degrees": 19.3, "depth_behind_face": 0.10,
                       "corners_of_the_middle": corners(MAIN, 0.56, MAIN_BOTTOM, MAIN_TOP),
                       "outline_right_half_xyz": [plain(MAIN.at(u, v)) for u, v in MAIN_OUTLINE]},
        "glareshield": {**describe(GLARE), "face_corners": corners(GLARE, 0.247, 0.0, GLARE_HEIGHT),
                        "face_tip_right": plain(FACE_TIP), "padded_edge_right_half": [plain(p) for p in BROW],
                        "underside_meets_main_panel": plain(MAIN.at(0, MAIN_TOP)),
                        "top_runs_forward_to": [[0.0, -1.42, 0.10], [0.72, -2.02, 0.10]]},
        "pedestal": {"slope": {**describe(SLOPE), "corners": corners(SLOPE, 0.220, -SLOPE_LENGTH, 0.0)},
                     "aft": {**describe(AFT), "corners": corners(AFT, 0.147, 0.0, AFT_LENGTH)},
                     "half_width_by_y": PEDESTAL_HALF, "rear_end_y": COVER_REAR, "sides_down_to_floor_z": FLOOR},
        "lever_drum": {"centre_yz": DRUM_CENTRE, "radius": DRUM_RADIUS, "half_width": DRUM_HALF,
                       "degrees_front_to_rear": [DRUM_FRONT, DRUM_REAR], "levers_stand_above_surface": 0.12},
        "overhead": {"front_strip": describe(STRIP), "rest": describe(OVERHEAD), "slopes_degrees": [23.3, 17.5],
                     "outline_right_half_xyz": [plain(STRIP.at(OVERHEAD_SEAM, 0)),
                                                plain(STRIP.at(OVERHEAD_HALF - 0.008, STRIP_LENGTH)),
                                                plain(OVERHEAD.at(OVERHEAD_HALF, 0.004)),
                                                plain(OVERHEAD.at(OVERHEAD_HALF, OVERHEAD_LENGTH))],
                     "depth_above_face": 0.045, "knobs_hang_below_face": 0.045},
        "breakers_ceiling": {**describe(BREAKERS),
                             "corners": corners(BREAKERS, OVERHEAD_HALF, 0.0, BREAKERS_LENGTH),
                             "depth_above_face": 0.05},
        "breakers_side": {"right": {**describe(SIDE_RIGHT), "corners": corners(SIDE_RIGHT, SIDE_SIZE[0] / 2,
                                                                               -SIDE_SIZE[1] / 2, SIDE_SIZE[1] / 2)},
                          "left": {**describe(SIDE_LEFT), "corners": corners(SIDE_LEFT, SIDE_SIZE[0] / 2,
                                                                             -SIDE_SIZE[1] / 2, SIDE_SIZE[1] / 2)}},
        "breakers_rear": {**describe(REAR), "corners": corners(REAR, REAR_SIZE[0] / 2, -REAR_SIZE[1] / 2,
                                                               REAR_SIZE[1] / 2)},
        "eye_points": pair(EYE), "yoke_hub_pad": pair(YOKE), "yoke_outer_horn_top": pair(YOKE_HORN),
        "yoke_column": "straight and upright at the hub's x, y about -2.08, down to the floor",
        "seat_reference_points": pair(SEAT), "floor_z": FLOOR, "standby_compass": COMPASS,
    }
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=1), encoding="utf-8", newline="\n")
