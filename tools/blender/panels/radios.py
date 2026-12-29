"""The pedestal's front slope: two audio panels, two radio units and the flight management unit with its keys.

Places in millimetres on places.SLOPE, read from photo 035 laid flat; photo 031 (turboprop) shows the same units."""
from blender.panels import fasteners, paints, screens, test_panels
from blender.panels.board import LIT, Board
from blender.panels.kinds import lay_out
from blender.panels.legends import AMBER
from blender.panels.places import SLOPE
from blender.panels.solids import block, octagon, rect, ring

MM = 0.001
RAISED = 0.0060
# The plate narrows towards the levers; its edges run along the pale flanges (photo 035).
HALF = [(0.187, -0.238), (0.1935, -0.215), (0.2035, -0.170), (0.2200, -0.070), (0.2212, 0.004)]
# Reversionary panel: name, place, and its words left and right of NORM.
SOURCES = (("MFD1", -42, -190, "PFD1", "EICAS"), ("SG", -1, -190, "1", "2"), ("MFD2", 40, -190, "EICAS", "PFD2"),
           ("ATT/HDG", -42, -218.5, "1", "2"), ("DAU", -1, -218.5, "1B", "2B"), ("ADC", 40, -218.5, "1", "2"))
# The keys row by row; a dot leaves a place empty (AOM 2, PDF page 810).
FMS_LETTERS = ("ABCDEF", "GHIJKL", "MNOPQR", "\u2022STUVW", "\u2022XYZ")
FMS_NUMBERS = ("123", "456", "789", ".0", "-/")
FMS_LAMPS = (("DSPLY", LIT), ("DR", AMBER), ("DGRAD", AMBER), ("MSG", LIT), ("OFFSET", LIT), ("APRCH", LIT))


def build(into):
    """The sloping front of the pedestal with its radios."""
    board = Board("PANELS_SLOPE", SLOPE, into)
    board.fix(test_panels.plate(HALF))
    for side, shift in (("L", 0), ("R", 293)):
        audio(side, shift, into)
    radio("1", -135.5, -181, -92, into)
    radio("2", 135.5, 90, 179, into)
    flight_management(into)
    sources(into)
    test_panels.build(into)
    board.finish()


def audio(side, shift, into):
    """An audio panel: seven transmit buttons, rows of small volume knobs, and the speaker and headphone knobs."""
    board = Board("PANELS_AUDIO_" + side, SLOPE, into)
    middle = (-146.5 + shift) * MM
    board.fix(block(0.146, 0.071, 0.0, RAISED, paints.DARK, 0.0010, 0.0010), middle, -0.0320)
    board.finish()
    front = Board("PANELS_AUDIO_FRONT_" + side, SLOPE.moved(0, 0, RAISED), into)
    rows, small = [], {"shape": "small", "size": 2.0}

    def add(name, kind, u, v, **row):
        rows.append(("%s_%s" % (name, side), kind, u + shift, v, row))
    for name, u in zip(("VHF1", "VHF2", "AUX", "HF", "INT", "PA", "EMER"), (-199, -182, -165, -148, -130, -112, -94)):
        add("MIC_" + name, "key", u, -4.5, shape=(12, 8), says="transmit on " + name)
        if name != "EMER":
            front.text(name, (u + shift) * MM, -0.0110, 0.0020)
        if name not in ("PA", "EMER"):
            add("VOL_" + name, "dial", u, -18, shape="small", says=name + " volume")
    add("MIC_MASK", "push", -96, -18, radius=3.4, high=6, states=("MASK", "MIC"), says="MIC / MASK, in for MIC")
    for name, u in zip(("NAV1", "NAV2", "ADF1", "ADF2", "DME", "MLS"), (-199, -182, -165, -148, -130, -112)):
        add("VOL_" + name, "dial", u, -34.5, label=name, at=(0, 6.8), **small)
    add("ID_VOICE", "rotary", -96, -34.5, places=[("ID", -45), ("BOTH", 0), ("VOICE", 45)], rest="BOTH", shape="small",
        fine=1.8, words=[(-7.5, 3.0), (0, 6.8), (8.0, 3.0)], says="ID / BOTH / VOICE")
    big = {"shape": "dimmer", "make": {"radius": 0.0062, "height": 0.0150}, "size": 2.0}
    add("SPEAKER", "dial", -192, -51, label="SPEAKER", at=(0, -11), **big)
    add("SIDETONE", "dial", -174, -51, label="ST", at=(0, 7), says="sidetone; pushed in, the speaker is off", **small)
    add("MARKER", "dial", -156, -51, label="MKR", at=(0, 7), says="marker volume", **small)
    add("MARKER_MUTE", "dial", -138, -51, label="MUTE", at=(0, 7), press="\u2022", says="marker LO SENS / HI SENS",
        make={"radius": 0.0036, "height": 0.009}, **small)
    add("HEADPHONE", "dial", -106, -51, label="HEADPHONE", at=(0, -11), **big)
    lay_out(front, rows, "181, 182, 183")
    for words, u, v in (("MIC", -103.5, -18), ("MASK", -87.5, -18), ("SPKR\nON", -181.5, -56.5),
                        ("SPKR\nOFF", -166.5, -56.5), ("LO\nSENS", -147, -56.5), ("HI\nSENS", -129.5, -56.5)):
        front.text(words, (u + shift) * MM, v * MM, 0.0015)
    for words, left, right in (("MICROPHONE", -208, -105), ("EMER", -102, -86)):
        half = 0.0015 * 0.42 * len(words) + 0.0008
        left, right, u = (left + shift) * MM, (right + shift) * MM, ((left + right) / 2 + shift) * MM
        front.line([(left, -0.0030), (left, 0.0015), (u - half, 0.0015)], 0.0004)
        front.line([(u + half, 0.0015), (right, 0.0015), (right, -0.0030)], 0.0004)
        front.text(words, u, 0.0015, 0.0015)
    for u in (-215, -78):
        for v in (-7, -53):
            front.fix(fasteners.dzus(rim=paints.DARK), (u + shift) * MM, v * MM, small=True)
    front.finish()


def radio(number, middle, keys_left, keys_right, into):
    """A radio management unit: a screen with six line keys at each side, eight keys and a double knob under it."""
    board = Board("PANELS_RMU" + number, SLOPE.moved(middle * MM, -0.140), into)
    outer, rim = octagon(0.106, 0.124, 0.012), octagon(0.066, 0.089, 0.0025)
    glass = octagon(0.063, 0.086, 0.0020)
    lift = [(x, y + 0.010) for x, y in rim]
    board.still += screens.loft([screens.level(outer, 0.0), screens.level(outer, 0.0070),
                                 screens.level([(x * 0.982, y * 0.985) for x, y in outer], 0.0080),
                                 screens.level(lift, 0.0080), screens.level([(x, y + 0.010) for x, y in glass],
                                                                            0.0050)],
                                paints.DARK, cap=False)
    screens.face("PANELS_SCREEN_RMU" + number, "SCREEN_RMU" + number, glass, SLOPE.moved(middle * MM, -0.130, 0.0050),
                 into)
    front = Board("PANELS_RMU_FRONT" + number, SLOPE.moved(0, 0, 0.0080), into)
    rows = []
    for side, u in (("L", keys_left), ("R", keys_right)):
        for i, v in enumerate((-103, -115, -127, -139, -151, -163)):
            rows.append(("RMU%s_%s%d" % (number, side, i + 1), "key", u, v, {
                "shape": (8, 6.5), "face": "\u2013" if i else "\u2194", "size": 2.6,
                "says": "RMU %s line key %d %s" % (number, i + 1, "left" if side == "L" else "right")}))
    names = (("SQ", "DIM", "1/2", "STO"), ("ID", "PGE", "TST", "DME"))
    for v, line in zip((-184, -195), names):
        for i, name in enumerate(line):
            rows.append(("RMU%s_%s" % (number, name.replace("/", "_")), "key", middle - 29.5 + 13 * i, v,
                         {"shape": (9.5, 7), "face": name, "size": 2.0}))
    rows.append(("RMU%s_TUNE" % number, "dial", middle + 29, -188.5, {
        "shape": "tuning", "make": {"radius": 0.0060, "height": 0.0170}, "outer": 0.0090, "endless": True,
        "says": "tuning"}))
    lay_out(front, rows, "185")
    front.fix(fasteners.sensor(), (middle + 41) * MM, -0.087)
    front.text("TUNE", (middle + 33) * MM, -0.1755, 0.0020)
    front.text("Honeywell", (middle - 28) * MM, -0.0815, 0.0022, style="plain")
    front.finish()
    board.finish()


def flight_management(into):
    """The flight management unit: its screen, line keys, function keys, letters and round number keys."""
    board = Board("PANELS_FMS1", SLOPE, into)
    board.still += ring([(x, y - 0.087) for x, y in rect(0.146, 0.182, 0.0020)],
                        [(x, y - 0.055) for x, y in rect(0.114, 0.076, 0.0030)], 0.0, 0.0070, paints.DARK, 0.0010)
    board.still += ring([(x, y - 0.055) for x, y in rect(0.114, 0.076, 0.0030)],
                        [(x, y - 0.055) for x, y in rect(0.098, 0.064, 0.0020)], 0.0, 0.0062, paints.KNOB)
    screens.face("PANELS_SCREEN_FMS1", "SCREEN_FMS1", rect(0.100, 0.066, 0.0020), SLOPE.moved(0, -0.055, 0.0040), into)
    board.finish()
    front = Board("PANELS_FMS1_FRONT", SLOPE.moved(0, 0, 0.0070), into)
    rows = [("FMS1_LINE_%s%d" % (side, i + 1), "key", u, v, {"shape": (9, 7), "face": "-", "says": "line key %d %s" % (
        i + 1, "left" if side == "L" else "right")}) for side, u in (("L", -65), ("R", 65))
            for i, v in enumerate((-33, -48, -63, -77))]
    for name, u in zip(("PERF", "NAV", "PREV", "NEXT", "FPL", "PROG", "DIR"), (-63, -45, -27, -9, 10, 28, 46)):
        rows.append(("FMS1_" + name, "key", u, -101, {"shape": (15.5, 8), "framed": (13, 6), "face": name,
                                                      "size": 2.3}))
    for line, v in zip(FMS_LETTERS, (-118, -131, -144, -157, -170)):
        for letter, u in zip(line, (-65, -50, -34.5, -19, -4, 11)):
            if letter != "\u2022":
                rows.append(("FMS1_" + letter, "key", u, v, {"shape": (11, 9.5), "framed": (7.5, 7), "face": letter,
                                                             "size": 4.0}))
    for line, v in zip(FMS_NUMBERS, (-118, -131, -144, -157, -170)):
        for figure, u in zip(line, (32, 47, 62)):
            name = {".": "POINT", "-": "PLUS_MINUS", "/": "SLASH"}.get(figure, figure)
            rows.append(("FMS1_" + name, "key", u, v, {"shape": (10.5,), "size": 2.8 if figure == "-" else 4.0,
                                                       "face": "+/\u2013" if figure == "-" else figure}))
    rows += [("FMS1_" + name, "key", u, -170, {"shape": (11, 9.5), "framed": (9, 7), "face": name, "size": 2.6})
             for name, u in (("DEL", -4), ("CLR", 11))]
    rows += [("FMS1_" + name, "light", -42.5 + 17 * i, -7.5, {"shape": (15, 6), "says": name,
                                                              "legends": [(name, colour, 0, 2.2)]})
             for i, (name, colour) in enumerate(FMS_LAMPS)]
    rows.append(("FMS1_BRT", "dial", 64.5, -87.5, {"shape": "tuning", "make": {"radius": 0.0046, "height": 0.010},
                                                 "label": "BRT", "at": (0, -7), "size": 1.8, "says": "brightness"}))
    lay_out(front, rows, "810, 924, 925")
    front.text("Honeywell", -0.040, -0.0132, 0.0016, style="plain")
    for way in (-1, 1):
        front.fix(fasteners.sensor(), way * 0.0590, -0.0065)
        front.fix(fasteners.screw(0.0022), way * 0.0690, -0.0060, small=True)
    front.finish()


def sources(into):
    """The reversionary panel: six slim selectors that choose which computer or display feeds which side."""
    board = Board("PANELS_SOURCES", SLOPE, into)
    board.fix(block(0.146, 0.054, 0.0, RAISED, paints.DARK, 0.0010, 0.0010), 0, -0.2060)
    board.finish()
    front = Board("PANELS_SOURCES_FRONT", SLOPE.moved(0, 0, RAISED), into)
    rows = [("SOURCE_" + name.replace("/", "_"), "rotary", u, v, {
        "shape": "pointer", "places": [(left, -45), ("NORM", 0), (right, 45)], "rest": "NORM", "label": name,
        "at": (0, -10.8), "words": [(-8 - len(left) * 0.7, 5.5), (0, 9.2), (8 + len(right) * 0.7, 5.5)], "size": 2.3})
            for name, u, v, left, right in SOURCES]
    lay_out(front, rows, "509, 510")
    for u in (-67, 67):
        for v in (-188, -224):
            front.fix(fasteners.dzus(rim=paints.DARK), u * MM, v * MM, small=True)
    front.finish()
