"""The main instrument panel: five displays, the warning lights over them, standby instruments, clearance radio head,
gear lever and the placards. Places in millimetres on places.MAIN, read from photos 031 (CC-ACG, turboprop) and 035
(I-AIRX, 328JET) laid flat; both aircraft have the same panel. The words on the unlit lights come from the operating
manual of the turboprop (AOM volume 2), whose PDF pages the tables name."""
from blender.panels import buttons, fasteners, paints, screens, standby
from blender.panels.board import Board
from blender.panels.gear_lever import gear_panel
from blender.panels.kinds import lay_out
from blender.panels.legends import AMBER, RED, WHITE
from blender.panels.painted import turn_arrows
from blender.panels.places import MAIN, MAIN_BOTTOM, MAIN_OUTLINE, MAIN_TOP
from blender.panels.solids import block, circle, flat, lathe, prism, rect, ring

MM = 0.001
UNITS = (("PFD1", -487, False), ("MFD1", -284, True), ("EICAS", 0, True), ("MFD2", 284, True), ("PFD2", 487, False))
# The red warning panel: (name, u, upper words, lower words). Every cell is red.
WARNINGS = (
    ("LH_FIRE", -106, "LH ENG\nFIRE", None), ("L_OIL_PRS", -79, "L OIL PRS", "BAT1 OVHT"),
    ("OXYGEN", -52.7, "OXYGEN", "APU FIRE"), ("CAB_ALT", -26.3, "CAB ALT", "GAL FIRE"),
    ("TO_CONF", 0, "T/O CONF", None),
    ("LAV_FIRE", 26.3, "PFD", "LAV FIRE"), ("DOORS", 52.7, "DOORS", "CARG FIRE"),
    ("R_OIL_PRS", 79, "R OIL PRS", "BAT2 OVHT"), ("RH_FIRE", 106, "RH ENG\nFIRE", None))
SMALL = {"wide": 20.0, "painted": False}
TCAS = {**SMALL, "says": "TCAS ALERT", "page": "789, 885", "legends": [("TCAS", AMBER, 3.2, 3.0),
                                                                       ("ALERT", AMBER, -3.2, 3.0, {"joined": True})]}


def single(says, upper, lower, page, colour=WHITE, boxed=True):
    """The options of a single button: a word that is always lit over the state."""
    return {**SMALL, "says": says, "page": page, "legends": [
        (upper, WHITE, 3.4, 2.6), (lower, colour, -3.4, 2.4, {"boxed": boxed})]}


# The turboprops of the photos have three more buttons left of FLAPS OVR: later options whose words nobody could read.
LIGHTS = [
    ("TCAS_ALERT_L", "button", -283, 19, TCAS), ("TCAS_ALERT_R", "button", 283, 19, TCAS),
    ("FLAPS_OVERRIDE", "button", -162, 23, single("FLAPS OVR", "FLAPS", "OVERR", "797, 895", AMBER)),
    ("COM1_HOT", "button", 159, 26, single("COM1 HOT", "COM 1", "HOT", "188", WHITE, False)),
    ("NWS", "button", 116, -87, single("NWS", "NWS", "OFF", "706")),
    ("ANTI_SKID", "button", 167, -87, single("ANTI SKID", "A-SKID", "OFF", "706"))]
PILLS = (("TCAS ALERT", -283, 35), ("TCAS ALERT", 283, 35), ("FLAPS OVR", -162, 6), ("COM1 HOT", 159, 10),
         ("NWS", 116, -105), ("ANTI SKID", 167, -105))
# Beside each pilot's display, places from photo 035 and a photo of the turboprop HC-CFC, which agree. Wording from
# photos 031 and 035. Numbers: flaps and gear from the type certificate data sheets, the flaps also from AOM 2, PDF
# page 328; propeller from EASA TCDS A.096, 7.1. VMO, VA, FL 180 and the load factors are likely ones.
PLACARDS = (
    ("PROP LIMITS\nAVOID STABILIZED GROUND\nOPERATION WITH TAILWIND\nABOVE 25 KTS BETWEEN\n57.7 AND 71.2 %NP", 702,
     -137, 73, 36, 3.6),
    ("MAX. CABIN\nDIFFERENTIAL\nPRESSURE\nFOR LANDING\n0.4 PSIG (28 MBAR REL.)", 702, -179, 73, 39, 3.6),
    ("RADIO CALL", 702, -216, 73, 27, 4.2))
SPEEDS = (                                                  # the blocks of the tall one: words, v, height in mm
    ("SPEED\nLIMITATIONS", -64, 3.9),
    ("MAX. OPERATING SPEED\nVMO  270 KIAS\nMANEUVERING SPEED\nVA  180 KIAS\nMAX. FLAP\nEXTENDED SPEED\n"
     "FLAPS 12\u00b0  200 KIAS\nFLAPS 20\u00b0  180 KIAS\nFLAPS 32\u00b0  160 KIAS\nMAX. ALT WITH\n"
     "FLAP EXTENDED\nFL 180\nMAX. LDG GEAR\nOPERATING SPEED\n200 KIAS", -112, 3.4),
    ("MAX. MANEUVERING\nLOAD FACTORS", -156.5, 3.9), ("FLAPS UP  2.7 g\nFLAPS DOWN  2.0 g", -170.5, 3.1))


def build(into):
    """The whole panel."""
    board = Board("PANELS_MAIN", MAIN, into)
    outline = MAIN_OUTLINE + [(-u, v) for u, v in reversed(MAIN_OUTLINE)]
    board.fix(prism(outline, -0.015, 0.0, paints.BLUE, 0.0010))
    for u in (-588, -388, -186, 186, 388, 588):              # joints between the plates
        board.fix(block(0.0010, MAIN_TOP - 0.004 - MAIN_BOTTOM if abs(u) < 500 else 0.246, 0, 0.0002, paints.KNOB),
                  u * MM, (MAIN_BOTTOM + MAIN_TOP) / 2 if abs(u) < 500 else -0.127)
    for u in (-570, -386, 386, 570):
        for v in (-245, 14 if abs(u) == 386 else 8):
            board.fix(fasteners.dzus(), u * MM, v * MM, small=True)
    for name, u, keys in UNITS:
        screens.big_screen(name, u * MM, MAIN, into, keys)
    warning_bar(into)
    lay_out(board, LIGHTS)
    for words, u, v in PILLS:
        board.pill(words, u * MM, v * MM, 0.027)
    standby.horizon(-0.1445, -0.041, MAIN, into)
    standby.altimeter(-0.143, -0.134, MAIN, into)
    board.placard("DURING MANUAL APU SHUT OFF\nIGNORE EICAS CAUTION\nAPU FAIL", -0.142, -0.198, 0.082, 0.024, 0.0030)
    board.placard("FUEL\nINDICATION IN KG", -0.142, -0.2245, 0.082, 0.023, 0.0038)
    clearance_head(into)
    gear_panel(MAIN, into)
    for side, way in (("L", -1), ("R", 1)):
        outboard(board, side, way)
    board.finish()


def warning_bar(into):
    """The red warning panel over the middle display."""
    board = Board("PANELS_WARNINGS", MAIN.moved(-0.001, 0.026), into)
    board.fix(block(0.252, 0.032, 0.0, 0.0060, paints.DARK, 0.0010, 0.0020))
    front = Board("PANELS_WARNINGS_FRONT", MAIN.moved(-0.001, 0.026, 0.0060), into)
    rows = []
    for name, u, upper, lower in WARNINGS:
        if abs(u) > 100:
            rows.append(("WARN_" + name, "light", u, 0, {"shape": (22, 19), "says": upper.replace("\n", " "),
                                                         "legends": [(upper, RED, 0, 3.2)]}))
            continue
        rows.append(("WARN_" + name, "light", u, 5, {"shape": (24, 9), "says": upper,
                                                     "legends": [(upper, RED, 0, 2.7)]}))
        rows.append(("WARN_%s_LOWER" % name, "light", u, -5, {
            "shape": (24, 9), "says": lower or "blank", "legends": [(lower, RED, 0, 2.7)] if lower else []}))
    lay_out(front, rows, "647")
    front.text("NOT USED", 0, -0.0050, 0.0018, 0.0014, style="plain")
    for u, v in ((-92.5, -13), (92.5, -13), (-66, 13), (66, 13)):
        front.fix(fasteners.screw(0.0020), u * MM, v * MM, small=True)
    front.finish()
    board.finish()


def clearance_head(into):
    """The small radio head at the right of the middle display: two lines for the radios, three keys and two knobs."""
    board = Board("PANELS_CLEARANCE", MAIN.moved(0.141, -0.0335), into)
    board.fix(block(0.064, 0.071, 0.0, 0.0080, paints.DARK, 0.0010, 0.0030))
    front = Board("PANELS_CLEARANCE_FRONT", MAIN.moved(0.141, -0.0335, 0.0080), into)
    front.fix(buttons.display(0.050, 0.024), 0, 0.0165)
    front.fix(flat(rect(0.050, 0.024), 0.0004, paints.KNOB), 0, 0.0165)
    screens.face("PANELS_SCREEN_CLEARANCE", "SCREEN_CLEARANCE", rect(0.050, 0.024),
                 front.frame.moved(0, 0.0165, 0.0008), into)
    lay_out(front, [
        ("CLEARANCE_SWAP", "key", -17, -4.5, {"shape": (11, 6.5), "face": "\u2194", "size": 3.0,
                                              "says": "transfer: the knobs tune COM or NAV"}),
        ("CLEARANCE_SQ", "key", 0, -4.5, {"shape": (11, 6.5), "face": "SQ", "size": 2.2, "says": "squelch"}),
        ("CLEARANCE_NAV", "key", 17, -4.5, {"shape": (11, 6.5), "face": "NAV\nAUDIO", "size": 1.8}),
        ("CLEARANCE_TUNE", "dial", 15, -20, {"shape": "tuning", "make": {"radius": 0.0060, "height": 0.014},
                                            "outer": 0.0068, "endless": True, "says": "tuning"}),
        ("CLEARANCE_MODE", "dial", -17, -20, {"shape": "tuning", "make": {"radius": 0.0058, "height": 0.012},
                                             "endless": True, "says": "MODES: normal or emergency"})], "188, 189")
    turn_arrows(front, -0.017, -0.020, 0.0085)
    front.text("MODES", -0.017, -0.0100, 0.0016)
    front.text("CLR DLY", -0.017, -0.0315, 0.0030)
    front.finish()
    board.finish()


def outboard(board, side, way):
    """What lies outboard of a pilot's display: an air outlet, placards, a flat box with a slot and a chart clip. Photo
    031 shows a square instrument over the outlet, a terrain display that came with a later retrofit."""
    vent = lathe([(0.0195, 0.0), (0.0195, 0.0040), (0.0165, 0.0085), (0.0140, 0.0085), (0.0115, 0.0030)], paints.COPPER,
                 28,
                 False)
    board.fix(vent, way * 0.633, -0.2070)
    ball = board.thing("PANELS_VENT_" + side, lathe([(0.0115, 0.0), (0.0110, 0.0050), (0.0080, 0.0085),
                                                     (0.0045, 0.0095),
                                                     (0.0040, 0.0030)], paints.COPPER, 24), way * 0.633, -0.2070)
    ball["note"] = "fresh-air outlet, AOM 2, PDF pages 89 and 138"
    for words, u, v, width, height, letters in PLACARDS:
        board.placard(words, way * u * MM, v * MM, width * MM, height * MM, letters * MM)
    outer, inside = rect(0.068, 0.126, 0.007, 4), rect(0.0662, 0.1242, 0.0061, 4)
    board.fix(ring(outer, inside, 0.0, 0.0002, paints.WHITE), way * 0.626, -0.1190)
    for words, v, letters in SPEEDS:
        board.text(words, way * 0.626, v * MM, letters * MM, style="plain")
    frame = ring(rect(0.088, 0.046, 0.0050), rect(0.074, 0.030, 0.0030), 0.0, 0.0050, paints.KNOB, 0.0015)
    board.fix(frame + flat(rect(0.074, 0.030, 0.0030), 0.0006, paints.DARK), way * 0.788, -0.2070)
    chart_clip(board, way * 0.483, 0.0145)


def chart_clip(board, u, v):
    """The sprung clip for a chart over the pilot's display (photo 031)."""
    board.fix(block(0.062, 0.017, 0.0, 0.0070, paints.KNOB, 0.0015, 0.0050), u, v)
    board.fix(block(0.040, 0.006, 0.0070, 0.0095, paints.GREY, 0.0010, 0.0020), u, v - 0.003)
    for way in (-1, 1):
        board.fix(ring(rect(0.010, 0.012, 0.002), rect(0.006, 0.008, 0.001), 0.0070, 0.0085, paints.METAL),
                  u + way * 0.024, v)
    board.fix(prism(circle(0.0022, 10), 0.0095, 0.0105, paints.METAL), u, v - 0.003)
