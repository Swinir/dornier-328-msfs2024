"""The aircraft's cameras: common/config/cameras.cfg, which tools/make_package.py writes with the other config files.

Places are those of the 3D model: metres to the right of the middle, behind the nose, and above the row of windows. A
camera looks at a place, or in a direction: (degrees up, degrees to the right). A new view is a new row of CAMERAS.

What the documentation leaves open is read from aircraft that fly in the simulator:
- the eye point is in feet from the datum, forward, right, up. It says "from the center of the aircraft model", but an
  aircraft with its datum 83.5 ft ahead of that centre only has its eyes in the cockpit when counted from the datum;
- a camera's place is in metres, right, up, forward: in the cockpit from the eye point, else from the model's origin;
- its first angle is positive upwards, though the documentation says downwards of it.
The documentation asks for the four pilot views, the eight quick views and at least four views fixed to the aircraft.
"""
import math
import uuid

import datasheet
import package_values
from package_values import M

NAME = "common/config/cameras.cfg"
PAGE = "https://docs.flightsimulator.com/msfs2024/retail/content-configuration/cfg-files/cameras.cfg/"
HEAD = "; Written by tools/make_package.py from tools/package_cameras.py and the data sheet. Do not edit by hand."
WINDOWS = 0.257                 # the row of windows above the fuselage's centre line: tools/blender/export/scene.py
EYE = (-0.455, 2.480, 0.300)    # the captain's: EYE in tools/blender/panels/places.py, from photos
FIRST_OFFICER = (-EYE[0],) + EYE[1:]
GAME = "TT:GAME.PANEL_CAMERA_"  # the simulator's own names for the views that every aircraft has

PILOT, PANEL, QUICK = ("Cockpit", "Pilot"), ("Cockpit", "Instrument"), ("Cockpit", "QuickView")
OUTSIDE, INSIDE = ("FixedOnPlane", "FixedOnPlaneExtern"), ("FixedOnPlane", "FixedOnPlaneIntern")

# (title, kind, item, name in the simulator, place, what it looks at or (up, right) in degrees, zoom). The first one
# must be the pilot's. The places are chosen by eye, in pictures of the 3D model.
CAMERAS = (
    ("Pilot", PILOT, "DefaultPilot", GAME + "PILOT_VFR", EYE, (-8, 0), 0.5),
    ("ClosePilot", PILOT, "ClosePilot", GAME + "PILOT_IFR", (-0.440, 2.420, 0.230), (-16, 3), 0.4),
    ("LandingPilot", PILOT, "LandingPilot", GAME + "PILOT_LANDING", (-0.455, 2.450, 0.350), (-7, 0), 0.4),
    ("CoPilot", PILOT, "CoPilot", GAME + "PILOT_COPILOT", FIRST_OFFICER, (-8, 0), 0.5),
    ("Left displays", PANEL, "None", "Left displays", (-0.386, 2.300, 0.060), (-0.386, 1.780, -0.110), 0.35),
    ("Centre panel", PANEL, "None", "Centre panel", (0, 2.350, 0.080), (0, 1.780, -0.110), 0.35),
    ("Guidance panel", PANEL, "None", "Guidance panel", (0, 2.400, 0.260), (0, 1.975, 0.165), 0.3),
    ("Right displays", PANEL, "None", "Right displays", (0.386, 2.300, 0.060), (0.386, 1.780, -0.110), 0.35),
    ("Radios and FMS", PANEL, "None", "Radios and FMS", (0, 2.260, 0.050), (0, 1.980, -0.320), 0.35),
    ("Levers", PANEL, "None", "Levers", (0, 2.750, 0.150), (0, 2.230, -0.320), 0.35),
    ("Rear pedestal", PANEL, "None", "Rear pedestal", (0, 2.700, 0.100), (0, 2.480, -0.400), 0.3),
    ("Overhead", PANEL, "None", "Overhead panel", (0, 2.520, 0.050), (0, 2.290, 0.560), 0.4),
    ("Ceiling breakers", PANEL, "None", "Ceiling breakers", (0, 2.750, 0.200), (0, 2.590, 0.650), 0.35),
    ("Left breakers", PANEL, "None", "Left breakers", (-0.550, 2.330, 0.080), (-1.030, 2.750, -0.300), 0.4),
    ("Tablet", PANEL, "None", "Tablet", (-0.640, 2.390, 0.090), (-0.820, 2.260, -0.100), 0.4),
    ("QuickView_Up", QUICK, "QuickView1", GAME + "QUICKVIEWS_UP", EYE, (30, 0), 0.4),
    ("QuickView_Back", QUICK, "QuickView2", GAME + "QUICKVIEWS_BACK", (-0.250, 2.480, 0.300), (-5, 165), 0.4),
    ("QuickView_L1", QUICK, "QuickView6", GAME + "QUICKVIEWS_L1", EYE, (-3, -60), 0.4),
    ("QuickView_L2", QUICK, "QuickView4", GAME + "QUICKVIEWS_L2", EYE, (-3, -90), 0.4),
    ("QuickView_L3", QUICK, "QuickView5", GAME + "QUICKVIEWS_L3", EYE, (-3, -120), 0.4),
    ("QuickView_R1", QUICK, "QuickView7", GAME + "QUICKVIEWS_R1", EYE, (-3, 60), 0.4),
    ("QuickView_R2", QUICK, "QuickView3", GAME + "QUICKVIEWS_R2", EYE, (-3, 90), 0.4),
    ("QuickView_R3", QUICK, "QuickView8", GAME + "QUICKVIEWS_R3", EYE, (-3, 120), 0.4),
    ("Tail", OUTSIDE, "None", "Tail", (0, 19.100, 5.300), (0, 6.000, 0.900), 0.5),
    ("Left wing", OUTSIDE, "None", "Left wing", (-9.300, 9.900, 1.900), (-0.500, 3.500, 0.300), 0.5),
    ("Right wing", OUTSIDE, "None", "Right wing", (9.300, 7.900, 1.900), (0, 19.000, 2.500), 0.5),
    ("Belly", OUTSIDE, "None", "Belly and gear", (0, 4.300, -1.700), (0, 12.000, -1.900), 0.5),
    ("Left engine", OUTSIDE, "None", "Left engine", (-1.350, 3.900, 0.750), (-4.000, 7.500, 0.700), 0.5),
    ("Nose", OUTSIDE, "None", "Nose gear", (0, 7.000, -1.750), (0, 1.500, -1.700), 0.5),
    ("Jump seat", INSIDE, "None", "Behind the pilots", (0, 3.250, 0.400), (0, 1.800, 0), 0.5),
    ("Cabin front", INSIDE, "None", "Cabin, front", (-0.248, 4.600, 0.500), (-0.150, 11.000, -0.300), 0.5),
    ("Cabin rear", INSIDE, "None", "Cabin, rear", (-0.248, 11.900, 0.500), (-0.150, 4.500, -0.300), 0.5),
    ("Left seat", INSIDE, "None", "Seat on the left", (-0.620, 6.820, 0.180), (-13, -72), 0.5),
    ("Right seat", INSIDE, "None", "Seat on the right", (0.620, 8.950, 0.180), (-13, 72), 0.5),
    ("DEFAULT_CHASE", ("Aircraft", "None"), "None", "", (0, 30.000, 5.500), (0, 9.000, 0.500), 0.6),
)


def inside(kind):
    """Whether cameras of this kind stand in the cockpit and count from the eye point."""
    return kind[0] == "Cockpit"


def direction(place, target):
    """(degrees up, degrees to the right) of a look from a place at a target, or of one given so."""
    if len(target) == 2:
        return target
    right, back, up = (there - here for here, there in zip(place, target))
    return math.degrees(math.atan2(up, math.hypot(right, back))), math.degrees(math.atan2(right, -back))


def offset(kind, place, origin):
    """A camera's place as the file has it: right, up, forward, from the eyes or from the model's origin."""
    start = EYE if inside(kind) else (0, origin, -WINDOWS)
    return place[0] - start[0], place[2] - start[2], start[1] - place[1]


def numbers(*values):
    return ", ".join("%g" % (round(value, 3) + 0.0) for value in values)


def section(number, camera, origin):
    title, kind, item, name, place, target, zoom = camera
    up, right = direction(place, target)
    chase = kind[0] == "Aircraft"
    return """[CAMERADEFINITION.%d]
Title = "%s"
GUID = "{%s}"
Description = ""
UITitle = "%s"
Origin = "%s"
Category = "%s"
SubCategory = "%s"
SubCategoryItem = "%s"
InitialXyz = %s
InitialPbh = %s
InitialZoom = %g
SnapPbhAdjust = "Swivel"
SnapPbhReturn = %d
PanPbhAdjust = "Swivel"
PanPbhReturn = 0
AllowZoom = 1
XyzAdjust = 1
MomentumEffect = %d
Transition = 0
NoSortTitle = 0
""" % (number, title, str(uuid.uuid5(uuid.NAMESPACE_URL, "swinir-aircraft-do328/" + title)).upper(), name,
       "Virtual Cockpit" if inside(kind) else "Center", *kind, item, numbers(*offset(kind, place, origin)),
       numbers(up, 0, right), zoom, chase, not chase)


def text(sheet=None):
    """The whole file."""
    def get(entry, unit=None):
        return datasheet.get(entry, unit, sheet)
    nose, centre = package_values.nose(get), package_values.centre(get)
    origin = package_values.mac(get, package_values.ORIGIN) - nose      # metres behind the nose
    eyes = -(nose + EYE[1]) * M, EYE[0] * M, (centre + WINDOWS + EYE[2]) * M
    head = """%s
; %s
[VERSION]
major = 1
minor = 0

[VIEWS]
eyepoint = %.3f, %.3f, %.3f ; ft forward, right and up from the datum, estimate: the captain's eyes, from photos
""" % ((HEAD, PAGE) + eyes)
    return "\n".join([head] + [section(number, camera, origin) for number, camera in enumerate(CAMERAS)])
