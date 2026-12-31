"""Where things stand in the cabin, in the aircraft's axes (x to the right, metres behind the nose, height above the row
of windows).

Sources: PLAN and SECTION are the seat plan and the cross-section of the 32-seat cabin on the manufacturer's support
sheet of 2006; MANUAL is the operating manual of the 328-100, volume 2, 02-04-00, with its layout of 30 seats; photos
124 to 127 show four cabins, those in .local/parts/research/photos_inside many more. The plan's places along the body
do not agree with the doors as photos show them, by up to 0.3 m at the rear, so everything is set from the doors and
keeps the plan's sizes and gaps. """
LINING = 0.108              # from the skin to the lining: SECTION, cabin 2.172 m wide
AISLE_FLOOR = -1.037        # just above the entrance door's sill
PLATFORM = AISLE_FLOOR + 0.065  # the seats stand higher than the aisle: SECTION
AISLE = (-0.484, -0.012)    # the sunken aisle, left of the middle: SECTION

FRONT = 3.614               # rear face of the front partition: as far ahead as the entrance door lets it stand
WINDBREAK = (4.415, 4.445)  # partition behind the entrance: PLAN and photos 124 to 126
GALLEY = (11.800, 12.200)   # ends at the service door
LAVATORY = 12.925           # its front wall, behind the service door
REAR = 13.745               # front face of the rear partition, just ahead of the baggage door. PLAN: 0.18 m more
HOLD = (13.760, 15.950)     # baggage compartment; its end is where it holds the 6.4 m3 of the data sheet
NET = 15.050                # the net across it: a line in PLAN and in MANUAL
HOLD_FLOOR = -0.972         # just above the baggage door's lower edge
STEP = 14.872               # behind the baggage door the floor steps up to a platform: photo of a stripped 328-100
RAISED = HOLD_FLOOR + 0.350  # its height, read off that photo against the door's frame, about 5 cm

DOORWAY = 0.330             # half the width of the cockpit's doorway: tools/blender/cockpit/places.py
DOORWAY_TOP = 0.620
DOORWAY_CUT = 0.185         # its upper right corner is cut off by so much each way: read off two photos, about 2 cm
LAVATORY_SIDE = 0.160       # its side beside the aisle: PLAN
GALLEY_SIDE = 0.070
WINDBREAK_SIDE = -0.500
BEAM = -0.655              # the beam from the front partition to the windbreak, over the entrance: photos

SEAT_DEPTH = 0.655          # front of the cushion to the back's rear: PLAN
SEATS_RIGHT = tuple(4.020 + 0.7874 * row for row in range(10))      # fronts; pitch 31 in: PLAN
SEATS_LEFT = tuple(4.800 + 0.762 * row for row in range(7)) + (10.735, 11.515, 12.295)  # 30 in, then 31 in: PLAN
SEATS_LAST = 13.070         # the double seat on the left, at the end of the aisle: PLAN
# Middles of the seats. SECTION: seats and armrests; the aisle between the armrests is 0.456 m wide.
CENTRES_RIGHT, ARMS_RIGHT = (0.250, 0.740), (0.005, 0.495, 0.985)
CENTRES_LEFT, ARMS_LEFT = (-0.746,), (-0.501, -0.991)
CENTRES_LAST, ARMS_LAST = (-0.695, -0.205), (-0.940, -0.450, 0.040)  # further in: the body tapers there

# Outlines of what hangs under the ceiling, seen from the rear, as (x, height), from the side wall inwards: SECTION.
BINS = ((0.875, 0.434), (0.600, 0.470), (0.300, 0.510), (0.200, 0.525), (0.135, 0.552), (0.105, 0.600), (0.085, 0.700),
        (0.072, 0.846))
SERVICE_DUCT = ((-0.885, 0.415), (-0.653, 0.443), (-0.590, 0.478), (-0.556, 0.535), (-0.544, 0.590), (-0.546, 0.640))
