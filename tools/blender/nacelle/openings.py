"""The openings and pockets in each nacelle's skin, by side. Places: metres behind the propeller and above its axis.

Outboard sides were read from the side views 019 and 020 (3 cm) and drawn from the close views 001, 005 and 115.
No close photo shows the inboard sides: only the latches are repeated there, because the cowls must open there too.
The sides differ on the real aircraft: the right one has the scoops of the oil and starter cooling.
"""
from blender.nacelle import cowl
from blender.nacelle.holes import Opening, rounded, triangle

LATCH = (0.118, 0.024)            # photo 005: 0.12 by 0.025
POCKET = 0.007                                        # estimate
LATCHES = {  # (aft, z) of the lying ones, then of the upright ones: photos 019, 020
    1: ((0.71, 1.05, 1.33), -0.350, (1.93, 2.28), -0.27), -1: ((0.69, 1.04, 1.32), -0.350, (1.92, 2.26), -0.24)}
SINGLE = {1: (1.64, -0.045), -1: (1.62, 0.0)}         # one more lying latch, outboard: photos 001, 005
DRAIN_HOLE = (2.64, -0.50)                            # photos 001, 005
DRAINS = ((1.44, 0.10), (1.82, -0.12))                # stubs under the belly: photos 001, 005, 006
PLATES = {1: (2.62, 0.06), -1: (2.58, 0.07)}          # the round plate with a vent in the middle: photos 005, 013


def latches(side, outboard):
    """Where the latches sit on one flank of a nacelle: (aft, z, upright)."""
    lying, low, upright, high = LATCHES[side]
    single = [(*SINGLE[side], False)] if outboard else []
    return [(aft, low, False) for aft in lying] + [(aft, high, True) for aft in upright] + single


def pocket(aft, z, size):
    return Opening(aft, z, rounded(*size, 0.0045, 2), POCKET, POCKET, cowl.DARK)


def on_side(side, outboard):
    """The openings on one flank of one nacelle: `side` is which nacelle, `outboard` which flank."""
    found = [pocket(aft, z, LATCH[::-1] if upright else LATCH) for aft, z, upright in latches(side, outboard)]
    if not outboard:
        return found
    found.append(Opening(*PLATES[side], rounded(0.045, 0.048, 0.0215, 4), 0.01, 0.01, cowl.DARK))
    found.append(Opening(*DRAIN_HOLE, rounded(0.018, 0.018, 0.0089, 2), 0.02, 0.02, cowl.DARK))
    if side == 1:
        found += [Opening(0.78, 0.005, rounded(0.150, 0.110, 0.012), 0.0, 0.050),          # photos 001, 006, 115
                  Opening(1.24, 0.005, rounded(0.062, 0.140, 0.028, 4), 0.004, 0.030),
                  Opening(1.775, 0.085, triangle(0.110, 0.130), 0.0, 0.038)]
    else:
        found.append(Opening(0.70, -0.190, triangle(0.154, 0.124), 0.0, 0.034))            # photos 005, 010, 123
    return found


def under():
    """The outlets under the belly: photos 081, 101, 119 and 123 show their dark edges; sizes are estimates."""
    return [Opening(0.97, None, rounded(0.150, 0.340, 0.02), 0.055, 0.0),
            Opening(2.20, None, rounded(0.090, 0.240, 0.015), 0.035, 0.0)]
