"""The openings and pockets in a nacelle's skin, by flank. Places: metres behind the propeller and above its axis.

Both engines wear the same cowls, not mirrored: the right flank of either nacelle has the scoop and the grille, the left
flank the triangular inlet at the front (photos 8634859, c046, c060, c097 and p061). A flank is 1 for the right one and
-1 for the left one.
The right flank was measured on photo 019 (3 cm) and drawn from 001, 115 and 8634859, the left one on 020 and drawn
from 005. The round plate is proven on the outboard flanks only; it is repeated because the rest is the same part.
"""
from blender.nacelle import cowl
from blender.nacelle.holes import Opening, rounded, triangle

LATCH = (0.118, 0.024)            # photo 005: 0.12 by 0.025
POCKET = 0.007                                        # estimate
LATCHES = {  # (aft, z) of the lying ones, then of the upright ones: photos 019, 020
    1: ((0.71, 1.05, 1.33), -0.350, (1.93, 2.28), -0.27), -1: ((0.69, 1.04, 1.32), -0.350, (1.92, 2.26), -0.24)}
SINGLE = {1: (1.64, -0.045), -1: (1.62, 0.0)}         # one more lying latch: photos 001, 005
DRAIN_HOLE = (2.64, -0.50)                            # photos 001, 005
DRAINS = ((1.44, 0.10), (1.82, -0.12))                # stubs under the belly: photos 001, 005, 006
LIP = (2.83, -0.17)                                   # a short drain in the belly's square cover: photo 2315835
PLATES = {1: (2.62, 0.06), -1: (2.58, 0.07)}          # the round plate with a vent in the middle: photos 005, 013
GRILLE = (1.24, 0.005, 0.062, 0.140)                  # aft, z, length, height: photos 001, 8634859


def latches(flank):
    """Where the latches sit on one flank: (aft, z, upright)."""
    lying, low, upright, high = LATCHES[flank]
    return [(aft, low, False) for aft in lying] + [(aft, high, True) for aft in upright] + [(*SINGLE[flank], False)]


def pocket(aft, z, size):
    return Opening(aft, z, rounded(*size, 0.0045, 2), POCKET, POCKET, cowl.DARK)


def on_flank(flank):
    """The openings on one flank."""
    found = [pocket(aft, z, LATCH[::-1] if upright else LATCH) for aft, z, upright in latches(flank)]
    found.append(Opening(*PLATES[flank], rounded(0.045, 0.048, 0.0215, 4), 0.01, 0.01, cowl.DARK))
    found.append(Opening(*DRAIN_HOLE, rounded(0.018, 0.018, 0.0089, 2), 0.02, 0.02, cowl.DARK))
    if flank == 1:
        return found + [Opening(0.78, 0.005, rounded(0.150, 0.110, 0.012), 0.0, 0.050),          # photos 001, 006, 115
                        Opening(*GRILLE[:2], rounded(*GRILLE[2:], 0.012, 3), 0.030, 0.030, cowl.DARK),
                        Opening(1.775, 0.085, triangle(0.110, 0.130), 0.0, 0.038)]
    return found + [Opening(0.70, -0.190, triangle(0.154, 0.124), 0.0, 0.034)]                   # photos 005, 010, 123


def under():
    """The outlets under the belly: photos 081, 101, 119 and 123 show their dark edges; sizes are estimates."""
    return [Opening(0.97, None, rounded(0.150, 0.340, 0.02), 0.055, 0.0),
            Opening(2.20, None, rounded(0.090, 0.240, 0.015), 0.035, 0.0)]
