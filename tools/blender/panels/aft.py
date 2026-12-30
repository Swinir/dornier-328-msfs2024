"""The level rear part of the pedestal: trim, refuelling and test panels, blanks, and the cover of the hand pump.

Places in millimetres on places.AFT from photo 035 laid flat; words and kinds of the switches from the turboprop's
operating manual (AOM volume 2, PDF pages 95, 322 and 324), which has four blank plates.
"""
from blender import kit
from blender.panels import fasteners, guards, paints, switches
from blender.panels.board import Board, make, write_down
from blender.panels.kinds import lay_out
from blender.panels.legends import WHITE, downwards
from blender.panels.places import AFT, AFT_LENGTH, COVER_REAR
from blender.panels.solids import block, bar, level, loft, rect, ring

MM = 0.001
RAISED = 0.0030
LEFT, RIGHT = (-145, -1), (1, 146)
# plates: (left and right edge, front, rear)
PLATES = ((LEFT, 176, 67), (LEFT, 66, 40), (LEFT, 39, 11), (RIGHT, 176, 137), (RIGHT, 136, 99), (RIGHT, 98, 41.5),
          (RIGHT, 40.5, 11))
SCREWS = {-1: (162, 84, 56, 26), 1: (168, 150, 123, 84, 56, 26)}
SMALL = {"size": 2.3}
RESET = {"wide": 17.0, "guard": True, "painted": False}
ROUND = {"radius": 3.8, "high": 5, "paint": paints.GREY}
TABLE = [
    ("RUDDER_TRIM", "dial", -121, 120, {"shape": "trim", "says": "rudder trim, LH / RH"}),
    ("RUDDER_TRIM_OFF", "button", -120, 81, {"wide": 17.0, "says": "RUD OFF",
                                             "legends": [("OFF", WHITE, 0, 2.6, {"boxed": True})]}),
    ("AILERON_TRIM_RESET", "button", -74.5, 155, {
        **RESET, "says": "STBY AIL, PRESS TO RESET",
        "legends": [("STBY", WHITE, 3.2, 2.6), ("AIL", WHITE, -3.2, 2.6, {"joined": True})]}),
    ("ELEVATOR_TRIM_RESET", "button", -74.5, 87, {
        **RESET, "says": "STBY ELEV, PRESS TO RESET",
        "legends": [("STBY", WHITE, 3.2, 2.6), ("ELEV", WHITE, -3.2, 2.6, {"joined": True})]}),
    ("REFUEL_TREND", "toggle", -120, 54, {"places": ["EXCEED", "OFF", "TREND"], "rest": "OFF", "oval": False,
                                          "words": [(0, -11), None, (0, 10.5)], "says": "TREND / EXCEED"}),
    ("REFUEL_INT_FDR", "push", -99, 54, {**ROUND, "says": "INT/FDR", "label": "INT/FDR", "at": (0, -11), **SMALL}),
    ("REFUEL_QTY", "toggle", -76, 55, {"places": ["-", "NORM", "+"], "rest": "NORM", "says": "REFUEL QTY",
                                       "label": "REFUEL QTY", "at": (0, 10.2), "words": [(-10, -5), None, (-10, 5)],
                                       "fine": 3.0, **SMALL}),
    ("RUDDER_LIMIT", "button", -28, 53, {"wide": 17.0, "says": "RUD LIMIT", "page": "324, 355", "legends": [
        ("UN-", WHITE, 2.0, 2.6), ("LIMIT", WHITE, -2.0, 2.6, {"joined": True})]}),
    ("STICK_PUSHER", "button", 113, 78, {"wide": 17.0, "says": "PUSHER", "label": "PUSHER", "at": (0, 13.0), **SMALL,
                                         "legends": [("OFF", WHITE, 0, 2.6, {"boxed": True})]}),
    ("TEST_BACKUP", "lamp", 60, 88, {"radius": 3.0, "label": "BACK UP", "at": (13, 0), **SMALL}),
    ("TEST_EMG", "lamp", 60, 75, {"radius": 3.0, "label": "EMG", "at": (10, 0), **SMALL}),
    ("ELT", "rocker", 34, 70, {"places": ["ARM", "ON"], "words": [(-16, -4), (-16, 4)], "label": "ELT", "at": (0, -15),
                               "size": 2.6, "says": "ELT", "page": "324, 779"})]
TABLE += [("TEST_" + name, "push", u, 57, {**ROUND, "says": "TEST " + label, "label": label, "at": (0, -9.5),
                                           "size": 2.0})
          for name, label, u in (("BAT", "BAT", 62), ("TO_CONF", "T/O CONFIG", 82), ("STALL_LH", "LH STALL", 103),
                                 ("STALL_RH", "WARN RH", 124))]


def build(into):
    """The rear part of the pedestal: its plates, switches, words and cover."""
    board = Board("PANELS_AFT", AFT, into)
    board.fix(block(0.294, AFT_LENGTH, -0.0060, 0.0, paints.KNOB), 0, AFT_LENGTH / 2)
    for (left, right), front, rear in PLATES:
        board.fix(block((right - left) * MM, (front - rear) * MM, 0.0, RAISED, paints.DARK, 0.0008, 0.0008),
                  (left + right) / 2 * MM, (front + rear) / 2 * MM)
    board.finish()
    front = Board("PANELS_AFT_FRONT", AFT.moved(0, 0, RAISED), into)
    lay_out(front, TABLE, "322, 324")
    for way in (-1, 1):
        for v in SCREWS[way]:
            for u in (5, 142):
                front.fix(fasteners.dzus(25 * way + v, paints.DARK), way * u * MM, v * MM, small=True)
    lettering(front)
    trims(front)
    front.finish()
    cover(into)


def lettering(front):
    """Words and lines that belong to no single switch."""
    for words, u, v, height, turn in (
            ("TRIM", -141, 122, 0.0032, 90), ("RUD", -120, 97, 0.0028, 0), ("LH", -129, 172, 0.0024, 0),
            ("AIL", -113, 173.5, 0.0024, 0), ("RH", -98, 172, 0.0024, 0), ("PRESS\nTO\nRESET", -74.5, 121, 0.0024, 0),
            ("ELEV", -40, 73, 0.0028, 0), ("DN", -24, 77.5, 0.0024, 0), ("UP", -24, 72, 0.0024, 0),
            ("STBY TRIM", -9.5, 124, 0.0034, 90), ("TEST", 93, 43.4, 0.0022, 0),
            (downwards("RUDLIMIT"), -14.5, 53, 0.0019, 0), ("LH", -53, 171, 0.0024, 0),
            ("AIL", -37, 173.0, 0.0024, 0), ("RH", -21, 171, 0.0024, 0)):
        front.text(words, u * MM, v * MM, height, upright=turn)
    for v, way in ((78, 1), (71.5, -1)):
        front.line([(-0.0185, (v - 1.5 * way) * MM), (-0.0185, (v + 1.5 * way) * MM)], 0.0012)
    front.line([(-0.0745, 0.100), (-0.0745, 0.112)], 0.0004)
    front.line([(-0.0745, 0.130), (-0.0745, 0.141)], 0.0004)
    front.line([(0.056, 0.0434), (0.088, 0.0434)], 0.0004)
    front.line([(0.098, 0.0434), (0.132, 0.0434)], 0.0004)


def split_trim(front, name, u, v, across, says, places):
    """A pair of rockers side by side that must be moved together; `across` ones tip left and right."""
    offsets = ((0, 0.0053), (0, -0.0053)) if across else ((-0.0053, 0), (0.0053, 0))
    axis = (0, 1, 0) if across else (1, 0, 0)
    for number, (du, dv) in enumerate(offsets, 1):
        half = front.thing("PANELS_%s_%d" % (name, number), switches.rocker(across=across), u * MM + du, v * MM + dv)
        clip = "CTL_%s_%d" % (name, number)
        turn = 9 if across else -9
        kit.moves(half, clip, [[0, {"turn": (axis, -turn)}], [50, {}], [100, {"turn": (axis, turn)}]])
        write_down(clip, half, "switch", says, places, rest=50, note="AOM 2, PDF page 322")


def trims(front):
    """The aileron trim, and the standby trims of ailerons and elevators, each behind an upright shield. All photos show
    both shields, always upright; the operating manual draws none. Nothing proves that they fold: they stand still."""
    front.fix(switches.rocker_base(0.0250, 0.0280), -0.113, 0.157)
    split_trim(front, "AILERON_TRIM", -113, 157, True, "AIL trim", {"LH": 0, "neutral": 50, "RH": 100})
    front.fix(switches.rocker_base(0.0250, 0.0280), -0.037, 0.153)
    split_trim(front, "STBY_AILERON_TRIM", -37, 153, True, "STBY TRIM AIL", {"LH": 0, "neutral": 50, "RH": 100})
    front.fix(switches.rocker_base(0.0250, 0.0230), -0.037, 0.105)
    split_trim(front, "STBY_ELEVATOR_TRIM", -37, 105, False, "STBY TRIM ELEV", {"UP": 0, "neutral": 50, "DN": 100})
    for name, v, cheeks in (("STBY_AILERON_TRIM_GUARD", 168.0, 0.0), ("STBY_TRIM_GUARD", 121.5, 0.0290)):
        front.thing("PANELS_" + name, guards.trim_shield(cheeks=cheeks), -0.037, v * MM)
    front.fix(ring(rect(0.0400, 0.0530, 0.0030), rect(0.0392, 0.0522, 0.0026), 0.0, 0.0002, paints.WHITE), -0.037,
              0.107)


def cover(into):
    """The pale cover behind the panels, under which the hand pump lies: step warnings and a blue plate."""
    long = AFT.origin.y - COVER_REAR
    wide = 0.2930                                           # it lies between the folded edges of the sides
    solid = loft([[(x, y, z) for x, y in rect(wide - 2 * cut, long - 2 * cut, 0.0070 - cut, 6)] for z, cut in
                  ((-0.030, 0.0), (0.0040, 0.0), (0.0056, 0.0003), (0.0069, 0.0011), (0.0077, 0.0024),
                   (0.0080, 0.0040))], paints.SIDES)
    frame = AFT.moved(0, -long / 2 - 0.0010, 0.0)
    make("PANELS_PUMP_COVER", solid, into, matrix=frame.matrix())
    board = Board("PANELS_PUMP_COVER_MARKS", frame.moved(0, 0.010, 0.0080), into)
    for way in (-1, 1):
        u = way * 0.112
        stripes(board, u, 0.0, 0.064, 0.0165)
        board.text("NO STEP", u, 0.0, 0.0075, 0.0004, style="plain", colour=(0.45, 0.06, 0.04))
    board.fix(loft([level(rect(0.104, 0.0260, 0.0125, 4), 0.0), level(rect(0.104, 0.0260, 0.0125, 4), 0.0006)],
                   paints.BLUE))
    board.fix(ring(rect(0.100, 0.0220, 0.0105, 4), rect(0.0988, 0.0208, 0.0099, 4), 0.0006, 0.0008, paints.WHITE))
    board.text("UNLOCK COVER\nFOR HAND PUMP ACCESS", 0, 0, 0.0048, 0.0006, style="plain")
    board.finish()


def stripes(board, u, v, wide, high):
    """A border of slanting orange dashes on white."""
    board.fix(block(wide, high, 0.0, 0.0003, paints.WHITE), u, v)
    for way in (-1, 1):
        for i in range(12):
            x = u - wide / 2 + wide * (i + 0.5) / 12
            y = v + way * (high / 2 - 0.0011)
            board.fix(bar((x - 0.0010, y - 0.0009, 0), (x + 0.0010, y + 0.0009, 0), 0.0014, 0.0003, paints.ORANGE,
                          0.0002))
        for i in range(3):
            x, y = u + way * (wide / 2 - 0.0011), v - 0.0042 + 0.0042 * i
            board.fix(bar((x - 0.0009, y - 0.0010, 0), (x + 0.0009, y + 0.0010, 0), 0.0014, 0.0003, paints.ORANGE,
                          0.0002))
