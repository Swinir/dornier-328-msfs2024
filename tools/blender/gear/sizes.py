"""The landing gear's numbers, in metres and degrees.

Places are (outboard, forward, up): outboard from the middle plane of the aircraft, forward from the nose tip, up from
the row of cabin windows. Where a comment names no source, a number was solved from several photos together
(005, 006, 009, 010, 013, 015 and the pictures of the leg on its test rig), good to about 0.02.
"""
import numpy as np


def at(outboard, forward, up):
    return np.array([outboard, forward, up], float)


# ---- main leg: a trailing arm under a casting that swings inboard about a fore and aft trunnion
# Half of the 3.22 m track of the maker's 2006 drawing; hub solved in 005 to 023
MAIN_AXLE = at(1.61, -9.275, -1.917)
MAIN_PIVOT = MAIN_AXLE + at(0, 0.440, 0.061)      # of the trailing arm, parked
# Tyres are round, not pressed flat. The axles stand 0.270 (main) and 0.222 (nose) above the ground in the photos.
# The data sheet's 24 x 7.7 and 19.5 x 6.75-8 give 0.305 and 0.2475 new; 005, 010 and 015 show 5 to 7 % less.
MAIN_TYRE = {"radius": 0.295, "width": 0.196}
MAIN_RIM = {"bead": 0.127, "flange": 0.156, "flange at": 0.088}
MAIN_SPACING = 0.376                       # between the middles of the two wheels
ARM_HANGING, ARM_PARKED = 44.0, 7.85       # degrees below level; 44 to 48 hanging, 44 fits the wheels in 090
ARM_PRESSED = -7.0                         # estimate
TRUNNION = MAIN_PIVOT + at(-0.289, 0, 0.673)
TRUNNION_ENDS = (0.185, -0.600)            # forward of the pivot; the rear end from a picture inside the bay
STAY_LOW = MAIN_PIVOT + at(-0.050, 0.101, 0.132)
STAY_KNEE = MAIN_PIVOT + at(-0.439, 0.101, 0.381)
STAY_TOP = MAIN_PIVOT + at(-0.894, 0.101, 0.655)
LOCK_BRACKET = MAIN_PIVOT + at(-0.695, 0.101, 0.470)
LOCK_JOINT = MAIN_PIVOT + at(-0.643, 0.101, 0.418)
LOCK_TAIL = STAY_KNEE + at(-0.045, 0, -0.076)
SHOCK_TOP = MAIN_PIVOT + at(-0.071, -0.290, 0.573)
SHOCK_ON_ARM = (0.21, 0.112)               # along the arm, above it
# The jack and the downlock assist actuator before it lie across at the trunnion's height in the operating manual's
# drawing (14-01-00 page 1); how far their pins are from the trunnion is an estimate.
JACK_LOW, JACK_TOP = MAIN_PIVOT + at(-0.215, -0.300, 0.455), MAIN_PIVOT + at(-0.860, -0.500, 0.640)
ASSIST_LOW, ASSIST_TOP = MAIN_PIVOT + at(-0.315, -0.130, 0.593), MAIN_PIVOT + at(-0.640, -0.130, 0.660)
# The doors: corners of the open panels from 005, 010 and 015 together (1 to 3 pixels), closed ones from 090.
DOOR_ENDS = (-8.572, -9.526)               # front and rear edge of both door panels
DOOR_SEAM = MAIN_PIVOT + at(0.029, 0, 0.523)         # where the middle and the lower panel meet, open
DOOR_FOOT = MAIN_PIVOT + at(0.597, 0, 0.221)         # lower edge of the lower panel beside the arch, open
DOOR_CREST = MAIN_PIVOT + at(-0.030, 0, 1.020)       # where the middle panel hangs on the upper one, open
# Upper edge of the upper panel: the hole's lit rim in 013 and 015 gives -1.05; so the panel is as long closed as open
DOOR_HIGH = -1.063
DOOR_HIGH_ENDS = (-8.612, -9.490)          # its front and rear edge; the hole is narrower there, 005 and 015
DOOR_ARCH = {"radius": 0.322, "half": 0.3015}        # the lower edge's arch round the tyre, half its length at the foot
DOOR_ROD = MAIN_PIVOT + at(0.020, -0.115, 0.345)     # between leg and shock strut in the manual's drawing (14-01-00)

# ---- nose leg: a telescopic strut that swings forward about a cross trunnion. "Along" is along the leg from the axle,
# "ahead" is forward of the leg's own axis, when parked.
# 7.413 ahead of the main axle, the operating manual's wheelbase; the photos alone give 7.33 to 7.43
NOSE_AXLE = at(0, MAIN_AXLE[1] + 7.413, -1.903)
NOSE_TYRE = {"radius": 0.239, "width": 0.171}
NOSE_RIM = {"bead": 0.1016, "flange": 0.124, "flange at": 0.066}
NOSE_SPACING = 0.342
NOSE_RAKE = 4.0                            # top aft; the photos give 3 to 6
NOSE_HANGING, NOSE_PRESSED = -0.220, 0.050           # strut travel from parked; pressed is an estimate
NOSE_TRUNNION = (0.008, 0.793)             # ahead (operating manual 14-01-00 page 3), along
NOSE_TRUNNION_HALF = 0.368
STEER = {"along": 0.390, "ahead": -0.045, "half": 0.281}
TORQUE_TOP, TORQUE_LOW = (-0.112, 0.249), (-0.070, 0.052)
TORQUE_LINKS = (0.205, 0.235)              # from the knee behind the tyre in 005 and 013
# Drag strut, downlock strut and jack: measured in the side view of the operating manual (14-01-00 page 3), its scale
# from the tyre, in the leg's own axes, as it is drawn leaning 10 degrees. The lower pin and the knee are moved by
# 0.005 so that the knee clears the leg as the strut folds.
DRAG_LOW, DRAG_TOP = (0.107, 0.501), (0.597, 1.003)
DRAG_KNEE_SHARE = 0.285                    # of the way up
DRAG_TOP_HALF = 0.334                      # outer ends of its tube, solved from the photos to 0.014
DRAG_LUG = (0.089, 0.819)                  # of the downlock strut, on the leg close to the trunnion
NOSE_LEVER = (0.071, 0.903)                # of the jack, on the trunnion
NOSE_JACK_TOP = (0.507, 0.976)             # its front pin, on the drag strut's upper half
NOSE_JACK_SIDE = -0.205                    # left, by the lever in a photo from behind, which gives 0.20 to 0.23
LAMP = {"half": 0.198, "ahead": 0.02, "along": 0.455, "radius": 0.057}
NOSE_DOOR_HALF = 0.385                     # hinge from the middle; from the width that gives the 0.36 m height of 005
NOSE_DOOR_ENDS = (-0.620, -1.570, -2.300)  # front end, joint between the pairs, rear end
# Upper and lower edge of the open rear pair in the middle of its length: 005, put 0.015 lower to clear the skin
NOSE_DOOR_TOP, NOSE_DOOR_FOOT = (0.446, -1.360), (0.504, -1.703)
