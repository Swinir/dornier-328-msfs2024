"""Hoses, pipes and wires on the main leg's casting. The brake hoses loop round the front of the fork, as in the side
picture of the left wheel; they end in the arm's pivot, where the arm's own hoses begin."""
from blender.gear.main_body import UP, Y, near, on_leg
from blender.gear.plates import block


def hoses(body):
    part = body.details("HOSES")
    for x, loose in ((0.045, 0.0), (0.058, 0.010), (0.071, 0.002)):
        part.use("BLACK").pipe([near(x - 0.040, 0.062 + loose, 0.215), near(x - 0.010, 0.092 + loose, 0.150),
                                near(x, 0.100 + loose, 0.070), near(x, 0.090 + loose, -0.020),
                                near(x * 0.9, 0.045, -0.056), near(x * 0.8, 0.0, -0.030)], 0.0058, 2)
        part.use("STEEL").bar(near(x - 0.040, 0.062 + loose, 0.205), near(x - 0.036, 0.056 + loose, 0.235), 0.0075, 6)
        part.pipe([near(x - 0.037, 0.057 + loose, 0.232), on_leg(0.034, 0.34, 0.062 + x * 0.3),
                   on_leg(0.020, 0.45, 0.056 + x * 0.3),
                   on_leg(-0.040, 0.55, 0.050 + x * 0.3), on_leg(-0.080, 0.63, 0.044 + x * 0.3)], 0.0032, 2)
    for up, forward, out in ((0.40, 0.026, 0.068), (0.52, -0.020, 0.062)):
        block(part.use("PAINT_GREY"), on_leg(forward, up, out), Y, UP, 0.030, 0.014, 0.030, 0.0015)
    part.use("ORANGE").pipe([on_leg(-0.10, 0.640, -0.044), on_leg(-0.060, 0.560, -0.058), on_leg(-0.030, 0.430, -0.066),
                             on_leg(-0.030, 0.300, -0.086), near(-0.100, -0.030, 0.165), near(-0.136, -0.020, 0.060),
                             near(-0.142, 0.010, -0.020), near(-0.120, 0.010, -0.034)], 0.007, 2)
    for up in (0.30, 0.43, 0.55):
        part.use("BLACK").washer(on_leg(-0.030 - 0.10 * max(0, up - 0.43), up, -0.068 - (0.018 if up < 0.35 else 0)),
                                 UP + Y * 0.02, 0.0068, 0.0092, 0.006, 8, 0.0008)
    return part
