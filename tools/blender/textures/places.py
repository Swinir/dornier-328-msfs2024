"""Where dirt comes from: places on the aircraft's skin in metres (x right, y forward, z up).

Read from photos through their solved cameras: the numbers in the comments are the photos. Forces run from 0 to 1.
"""
SILL = -0.19        # the lower edge of the cabin windows: 005, 009
WINDOWS_LEFT = (5.12, 5.92, 6.71, 7.49, 8.29, 8.88, 9.73, 10.46, 11.36, 12.48, 13.22)    # behind the nose: 005 to 020
WINDOWS_RIGHT = (3.90, 5.10, 5.88, 6.65, 7.43, 8.24, 8.81, 9.78, 10.59, 11.43)            # 001, 006, 009, 019

# Water runs down from these when the aircraft stands in the rain: (place, length, force)
RUNS = [((side * 1.19, -back + shift, SILL), 0.42, 0.26) for side, row in ((-1, WINDOWS_LEFT), (1, WINDOWS_RIGHT))
        for back in row for shift in (-0.075, 0.07)]
RUNS += [
    ((-1.14, -2.86, 0.02), 0.60, 0.40), ((1.14, -2.86, 0.02), 0.60, 0.40),      # side windows' rear corners: 005, 009
    ((-0.86, -2.02, 0.10), 0.55, 0.45), ((0.86, -2.02, 0.10), 0.55, 0.45),      # the post between the panes: 010
    ((-0.81, -13.62, 0.62), 0.70, 0.45), ((-0.80, -14.99, 0.56), 0.80, 0.50),   # ends of the cargo door's gutter: 005
    ((0.99, -13.09, 0.42), 0.70, 0.45), ((0.99, -12.25, 0.43), 0.70, 0.40),     # of the service door's gutter: 019
    ((-0.95, -3.70, -1.08), 0.40, 0.50), ((-0.93, -4.30, -1.08), 0.45, 0.55),   # sill of the entrance door: 005
    ((-0.88, -13.95, -1.00), 0.40, 0.50), ((-0.76, -14.72, -1.00), 0.45, 0.55),  # of the cargo door: 005
    ((0.95, -12.35, -1.06), 0.40, 0.50), ((0.91, -12.83, -1.07), 0.40, 0.45),   # of the service door: 009
    ((-1.16, -4.00, -0.66), 0.35, 0.35), ((-1.03, -14.35, -0.67), 0.35, 0.40),  # door handles: 005
    ((1.14, -12.58, -0.66), 0.35, 0.35), ((-1.18, -10.46, -0.49), 0.30, 0.25),
    ((1.18, -3.93, -0.47), 0.30, 0.25),                                         # handles of the emergency exits: 001
    ((-1.07, -2.20, -0.24), 0.40, 0.30),                                        # round cover on the nose: 005
    ((-1.18, -4.65, -0.58), 0.45, 0.45), ((-1.18, -10.95, -0.52), 0.40, 0.40),  # round ports: 005, 020
    ((1.17, -12.03, -0.60), 0.45, 0.45), ((1.07, -3.23, -0.92), 0.35, 0.60),    # 009, the black port: 001
    ((-0.51, -18.90, 0.30), 0.50, 0.35), ((0.49, -18.97, 0.02), 0.40, 0.45),    # oval inlet at the tail: 009
]
# The air drags dirt backwards from these: (place, length, force)
DRAGS = [
    ((-0.24, -8.00, -1.69), 1.20, 0.80), ((0.0, -2.40, -1.42), 1.60, 0.75),     # drain mast 005, nose wheel bay 001
    ((-1.49, -9.62, -0.95), 0.60, 0.60), ((-1.49, -9.76, -0.97), 0.55, 0.55),   # vents of the gear fairing: 005, 020
    ((-1.48, -10.00, -1.02), 0.70, 0.65), ((-1.46, -10.05, -1.15), 0.60, 0.60),
    ((-1.18, -10.66, -1.41), 0.90, 0.60),                                       # grille: 005, 020
    ((-0.38, -18.66, -0.20), 0.80, 0.70), ((0.38, -18.66, -0.20), 0.60, 0.50),  # drain stubs: 010, 006
    ((-0.60, -2.58, -1.32), 0.40, 0.35), ((0.60, -2.58, -1.32), 0.40, 0.35),    # small blade aerials: 005, 009
    ((-0.45, -5.55, -1.41), 0.60, 0.55), ((-0.62, -6.32, -1.36), 0.50, 0.40),   # black mast, T aerial: 005, 015
    ((-1.08, -1.90, -0.53), 0.30, 0.30), ((-0.93, -1.70, -0.91), 0.30, 0.30),   # pitot heads: 005
    ((0.95, -1.72, -0.89), 0.30, 0.30), ((-1.06, -2.02, -0.26), 0.25, 0.25), ((1.06, -2.02, -0.25), 0.25, 0.25),
    ((-0.83, -7.02, 0.84), 0.50, 0.40), ((0.83, -7.02, 0.84), 0.50, 0.40),      # roof inlets: 010, 006
    ((-0.64, -4.54, 0.85), 0.35, 0.30), ((0.64, -4.54, 0.85), 0.35, 0.30),
]
for _side in (-1, 1):
    # rear edge of the main wheel bays (082, 090), and the engine's drains under the nacelle (estimate)
    DRAGS += [((_side * x, -9.75, -1.40), 1.50, 0.70) for x in (0.45, 0.75, 1.05, 1.30)]
    DRAGS += [((_side * 3.555 + aside, -back, -0.02), long, 0.75)
              for aside, back, long in ((-0.05, 7.2, 0.9), (0.08, 7.45, 1.1), (0.02, 7.75, 0.8), (-0.12, 8.0, 0.7))]

# Rings where the body's sheets or parts meet, metres behind the nose: radome and joint behind window 4 are measured,
# the others are estimates. They only part panels of slightly different tone.
RINGS = (0.58, 2.95, 5.00, 7.68, 10.10, 11.95, 13.70, 15.10, 17.90, 20.90)
LAPS = (-0.63, 0.41)      # long joints of the cabin skin: heights, from the NASA report in findings.md
RIBS = (0.0, 1.25, 2.90, 4.21, 5.57, 6.81, 8.40, 9.97)    # ends of the wing's sheets, metres from the middle: estimate
FRAME, FRAME_23 = 0.3935, 8.035       # pitch of the frames, and one of them: findings of skin and drawings
STRINGER = 0.165                      # estimate
RIB = 0.330                           # rib 5 stands at 1.650
