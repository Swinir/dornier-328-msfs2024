"""The two standby instruments left of the engine display, 88 mm square with their corners cut (photos 031 and 035).

Both faces are screens, since the simulator draws them best: avionics/src/small/standby.ts and altimeter.ts.
"""
import math

from blender import kit
from blender.panels import paints, screens
from blender.panels.board import Board
from blender.panels.kinds import lay_out
from blender.panels.solids import block, circle, flat, lathe, level, loft, octagon, prism

SIZE, CUT = 0.088, 0.018
BEND, WAY = 0.085, 8.0        # of an inclinometer: radius of its tube, degrees that the ball goes to each side


def case(name, u, v, frame, into, radius=0.038):
    """The eight-sided front with its round window. Returns a board on the front and the frame of the dial."""
    board = Board(name, frame.moved(u, v), into)
    outer = octagon(SIZE, SIZE, CUT)
    corners = sorted(circle(radius, 32), key=lambda p: math.atan2(p[1], p[0]))
    # the round window needs as many points as the eight-sided edge: each corner is given to four of them
    edge = [_meet(outer, math.atan2(y, x)) for x, y in corners]
    dial = [(x * 0.97, y * 0.97) for x, y in corners]
    board.still += loft([level(edge, 0.0), level(edge, 0.0090), level([(x * 0.98, y * 0.98) for x, y in edge], 0.0100),
                         level(corners, 0.0100), level(dial, 0.0030)], [paints.DARK] * 3 + [paints.KNOB] * 2, cap=False)
    return board, dial


def _meet(outline, angle):
    """Where a ray from the middle crosses an outline."""
    dx, dy = math.cos(angle), math.sin(angle)
    for (ax, ay), (bx, by) in zip(outline, outline[1:] + outline[:1]):
        across = (bx - ax) * dy - (by - ay) * dx
        if abs(across) < 1e-12:
            continue
        share = (ay * dx - ax * dy) / across
        far = (ax + share * (bx - ax)) * dx + (ay + share * (by - ay)) * dy
        if -1e-6 <= share <= 1 + 1e-6 and far > 0:
            return far * dx, far * dy
    raise ValueError("the outline does not go round the middle")


def horizon(u, v, frame, into):
    """The standby horizon with its cage knob."""
    board, dial = case("PANELS_STANDBY_HORIZON", u, v, frame, into)
    screens.face("PANELS_SCREEN_STANDBY", "SCREEN_STANDBY", dial, frame.moved(u, v, 0.0030), into)
    for side in (-1, 1):                                    # the fixed aeroplane in front of the ball
        board.fix(block(0.013, 0.0014, 0.0, 0.0006, paints.YELLOW, floor=True), side * 0.0155, 0, 0.0052)
        board.fix(block(0.0014, 0.0040, 0.0, 0.0006, paints.YELLOW, floor=True), side * 0.0092, -0.0020, 0.0052)
    board.fix(block(0.0018, 0.0018, 0.0, 0.0006, paints.YELLOW, floor=True), 0, 0, 0.0052)
    front = Board("PANELS_STANDBY_HORIZON_FRONT", frame.moved(u, v, 0.0100), into)
    lay_out(front, [("STANDBY_HORIZON_CAGE", "push", 30.5, -33, {
        "radius": 5.5, "high": 14, "says": "PULL TO CAGE", "paint": paints.GREY})])
    front.text("PULL TO\nCAGE", 0.0185, -0.0405, 0.0014)
    front.finish()
    board.finish()


def altimeter(u, v, frame, into):
    """The altimeter and airspeed indicator with its own BARO knob; upper right the screw that adjusts its datum."""
    board, dial = case("PANELS_STANDBY_ALTIMETER", u, v, frame, into)
    screens.face("PANELS_SCREEN_ALTIMETER", "SCREEN_ALTIMETER", dial, frame.moved(u, v, 0.0030), into)
    front = Board("PANELS_STANDBY_ALTIMETER_FRONT", frame.moved(u, v, 0.0100), into)
    lay_out(front, [("STANDBY_BARO", "dial", -29.5, -33, {"shape": "tuning", "endless": True, "says": "BARO",
                                                          "make": {"radius": 0.0068, "height": 0.013}})])
    front.fix(lathe([(0.0034, 0), (0.0034, 0.0008), (0.0022, 0.0014)], paints.METAL, 12), 0.0345, 0.030)
    front.finish()
    board.finish()


def inclinometer(side, u, v, frame, into):
    """The slip ball over a pilot's flight display (AOM volume 2, PDF page 582; its shape from photos 031 and 035, where it
    is small, so that its details are estimates). The ball runs on a circle and turns round that circle's middle."""
    board = Board("PANELS_INCLINOMETER_" + side, frame.moved(u, v), into)

    def bent(high, first, last, count=6):
        """The outline of a piece of the bent case, from one angle to another in degrees from the bottom."""
        angles = [math.radians(first + (last - first) * i / count) for i in range(count + 1)]
        return [(r * math.sin(one), BEND - r * math.cos(one))
                for r, way in ((BEND + high / 2, 1), (BEND - high / 2, -1)) for one in angles[::way]]
    board.fix(prism(bent(0.0125, -21.5, 21.5, 14), 0.0, 0.0050, paints.KNOB, 0.0008))
    for way in (-1, 1):                                     # the plates that hold the ends of the tube
        first, last = sorted((way * 10.6, way * 20.4))
        board.fix(prism(bent(0.0092, first, last), 0.0050, 0.0058, paints.GREY, 0.0003))
        first, last = sorted((way * 2.7, way * 3.3))        # the two wires between which the ball belongs
        board.fix(prism(bent(0.0070, first, last, 1), 0.0050, 0.0056, paints.KNOB))
    board.fix(flat(bent(0.0070, -10.4, 10.4, 8), 0.0051, paints.DARK))
    board.fix(flat(bent(0.0070, -2.9, 2.9, 2), 0.0052, paints.WHITE))
    ball = lathe([(0.0030, 0.0051), (0.0029, 0.0062), (0.0022, 0.0074), (0.0011, 0.0080)], paints.KNOB, 18)
    made = board.thing("PANELS_SLIP_BALL_" + side, ball.moved(0, -BEND, 0), 0, BEND)
    kit.moves(made, "GAUGE_SLIP", [[0, {"turn": ((0, 0, 1), -WAY)}], [100, {"turn": ((0, 0, 1), WAY)}]])
    board.finish()
