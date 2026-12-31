"""Where things stand in the cockpit, in the aircraft's axes.

Seats, yokes, floor, eyes and the panels come from the layout that the panels part solved from photos 031, 032, 035
and 036. The rest was measured through the same cameras, or read off the plan drawing in the crew manual (nose to
front wall 3.56 m, scale from the body's width), as each line says.
"""
FLOOR = -1.02
SEAT = (0.455, -2.610)          # where back and cushion meet; plan drawing: seats 0.50 m from the middle
HUB = (0.464, -2.050, -0.120)   # turning axis of a wheel, behind its pad
KNEE = 0.800                    # inner face of the side consoles: plan drawing 0.81, photo 035 0.80
STEP_Y = -2.500                 # behind it the consoles are lower, for the breaker panels: estimate
AFT_TOP = -0.535
FACE_TOP, FACE_FOOT = (-1.800, -0.266), (-1.870, -0.388)   # slanted face with lamp and air lever: photo 035
RACK_Y, WALL_Y = -3.040, -3.500  # front of the avionics racks and of the cabin's front wall: plan drawing
DOORWAY = 0.330                 # half its width: plan drawing
CEILING_DOOR = 0.620            # top of the doorway: as high as leaves the door room to slide inside the body
SIDES = (-1, 1)
EYE = (-0.455, -2.480, 0.300)   # the captain's, as in ../panels/places.py
TABLET = (-0.800, -2.320, -0.100)   # middle of the glass of the captain's tablet, which looks at the eye: our choice
TABLET_SIZE = (0.140, 0.198)    # the 8.3 inch one with its frame, as it stands in the sim: measured on a photo


def console_top(y):
    """Height of the front part of a console: it falls towards the nose (photos 031 and 035)."""
    return -0.347 - 0.1405 * (y + 2.160)
