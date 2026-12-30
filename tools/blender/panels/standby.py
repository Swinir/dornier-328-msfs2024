"""The two standby instruments left of the engine display, 88 mm square with their corners cut (photos 031 and 035).

The horizon's face is a screen, since the simulator draws it best; the altimeter and airspeed indicator has real
pointers over a real scale.
"""
import math

from blender.panels import paints, screens
from blender.panels.board import Board
from blender.panels.kinds import lay_out
from blender.panels.solids import bar, block, circle, flat, lathe, level, loft, octagon

SIZE, CUT = 0.088, 0.018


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
    """Height above, on a round scale of 100 feet a mark of ten; speed below, on an arc."""
    board, dial = case("PANELS_STANDBY_ALTIMETER", u, v, frame, into)
    board.fix(flat(dial, 0.0030, paints.KNOB))
    face = Board("PANELS_STANDBY_ALTIMETER_FACE", frame.moved(u + 0.001, v, 0.0030), into)
    middle, low = 0.0140, -0.0120                           # hubs of the two pointers over the middle of the dial
    for i in range(50):
        angle, long = 2 * math.pi * i / 50, 0.0030 if i % 5 == 0 else 0.0018
        ends = [(r * math.sin(angle), middle + r * math.cos(angle), 0) for r in (0.0215 - long, 0.0215)]
        face.fix(bar(*ends, 0.0004, 0.0001, paints.WHITE, 0.0002))
    for i in range(10):
        angle = 2 * math.pi * i / 10
        face.text(str(i), 0.0160 * math.sin(angle), middle + 0.0160 * math.cos(angle), 0.0026, style="plain")
    face.line([(-0.034, -0.0095), (0.034, -0.0095)], 0.0005)
    for i in range(25):
        angle, long = math.radians(115 + 130 * i / 24), 0.0030 if i % 4 == 0 else 0.0018
        ends = [(r * math.sin(angle), low + r * math.cos(angle), 0) for r in (0.0195 - long, 0.0195)]
        face.fix(bar(*ends, 0.0004, 0.0001, paints.WHITE, 0.0002))
    face.fix(block(0.016, 0.0058, 0.0, 0.0004, paints.GREY), 0, middle + 0.0055)
    for words, x, y, high in (("ALT", 0, middle - 0.007, 0.0020), ("MB", -0.026, 0.002, 0.0014),
                              ("IN HG", 0.026, 0.002, 0.0014), ("1013", -0.026, -0.0015, 0.0022),
                              ("29.92", 0.026, -0.0015, 0.0022), ("IAS", -0.012, low - 0.004, 0.0018),
                              ("KNOTS", 0.012, low - 0.004, 0.0014)):
        face.text(words, x, y, high, style="plain")
    screens.needle("PANELS_NEEDLE_ALT", face.frame.moved(0, middle), into, 0.0200, "GAUGE_STANDBY_ALT", 360, "height")
    pointed = face.frame.moved(0, low, 0.0002)
    turn = math.radians(-115)
    pointed = type(pointed)(pointed.origin, pointed.across * math.cos(turn) + pointed.up * math.sin(turn),
                            pointed.up * math.cos(turn) - pointed.across * math.sin(turn))
    screens.needle("PANELS_NEEDLE_IAS", pointed, into, 0.0185, "GAUGE_STANDBY_IAS", 130, "speed")
    front = Board("PANELS_STANDBY_ALTIMETER_FRONT", frame.moved(u, v, 0.0100), into)
    lay_out(front, [("STANDBY_BARO", "dial", -29.5, -33, {"shape": "tuning", "endless": True, "says": "BARO",
                                                          "make": {"radius": 0.0068, "height": 0.013}})])
    front.fix(lathe([(0.0034, 0), (0.0034, 0.0008), (0.0022, 0.0014)], paints.METAL, 12), 0.0345, 0.030)
    front.finish()
    face.finish()
    board.finish()
