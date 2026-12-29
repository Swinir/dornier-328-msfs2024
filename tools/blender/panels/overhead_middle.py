"""The overhead's middle column behind the front strip: ELECTRIC, CALLS and APU, PRESSURIZATION and FIRE.

Places in millimetres on places.OVERHEAD: the electric panel from photo 036 (turboprop), the rows behind it, which are
out of that picture, from the proportions of a training poster. Words and positions are those of the turboprop's
operating manual, AOM volume 2, on the PDF pages in PAGES.
"""
from blender.panels.board import LIT
from blender.panels.legends import AMBER, GREEN, crossing, downwards, flow, legend

UNDER = {"at": (0, -14.6)}
# Where the operating manual of the turboprop, AOM volume 2, shows each group.
PAGES = {"ELECTRIC": "227-230", "CALLS": "177", "PRESSURE": "119", "FIRE": "309, 312"}


def source(name, u, v, label, words=("FAIL", "OFF"), above=AMBER, **more):
    """The row of one button of the ELECTRIC panel."""
    return (name, "button", u, v, {"label": label, **UNDER, "legends": legend(*words, LIT, above), **more})


def tie(name, u, v):
    """A bus tie: the level bar is lit when it is closed, the upright one when it is open."""
    return (name, "button", u, v, {"label": "TIE", "at": (0, -13), "wide": 17.0, "legends": crossing(LIT)})


ELECTRIC = [
    source("ELEC_NON_ESS_1", -140, 114.4, "NON-ESS 1", at=(0, 20), legends=flow(1)),
    source("ELEC_NON_ESS_2", 12.5, 114.4, "NON-ESS 2", at=(0, 20), legends=flow(-1)),
    tie("ELEC_DC_TIE", -64, 60.9),
    source("ELEC_GEN_LH", -142, 22.7, "GEN-LH"), source("ELEC_BAT_1", -110, 22.7, "BAT 1"),
    source("ELEC_EXT_DC", -78, 22.7, "EXT", ("AVAIL", "ON"), GREEN, says="EXT power DC"),
    source("ELEC_GEN_APU", -47, 22.7, "GEN-APU", page=None, note="photo 036; with the APU option only"),
    source("ELEC_BAT_2", -16, 22.7, "BAT 2"), source("ELEC_GEN_RH", 15.5, 22.7, "GEN-RH"),
    source("ELEC_ALT_LH", 62, 113.3, "ALT LH"), source("ELEC_ALT_RH", 131, 113.3, "ALT RH"),
    ("ELEC_TRU", "toggle", 97, 110, {"places": ["LH", "NORM", "RH"], "rest": "NORM", "sideways": True, "label": "TRU",
                                     "at": (0, -18.5), "cover": True, "oval": False}),
    source("ELEC_EXT_AC", 61, 73.2, "EXT", ("AVAIL", "ON"), GREEN, says="EXT power AC"),
    tie("ELEC_AC_TIE", 115, 74.3),
    source("ELEC_INV_1", 60, 20.4, "INV 1"), source("ELEC_INV_2", 127, 20.4, "INV 2")]

CALLS = [("CALL_" + name, "button", u, 229.6, {"label": label, **UNDER, "page": "177, 202, 743",
                                                "legends": [("CALL", colour, 0, 2.6, {"boxed": True})]})
         for name, u, label, colour in (("EMERGENCY", -94, "EMG", AMBER), ("CABIN", -66, "CABIN", LIT),
                                        ("GROUND", -38, "GND", LIT))]
JET = {"page": None, "sure": False, "note": "APU option: switches seen in photo 036, words from the jet"}
CALLS += [
    ("APU_MASTER", "button", -131, 189, {**JET, "label": "MASTER", **UNDER, "legends": legend("FAIL", "ON"),
                                         "says": "APU MASTER"}),
    ("APU_STOP", "push", -92, 189, {**JET, "label": "STOP", "at": (0, -12), "radius": 5.0, "high": 7,
                                    "says": "APU STOP"}),
    ("APU_START", "button", -53, 189, {**JET, "label": "START", **UNDER, "says": "APU START",
                                       "legends": [("READY", GREEN, 3.4, 2.4), ("START", LIT, -3.4, 2.4)]}),
    ("DIM_PEDESTAL", "dial", 3, 222.2, {
        "shape": "dimmer", "make": {"radius": 0.0100, "height": 0.0200}, "arc": "white", "sure": False,
        "says": "pedestal light", "page": None,
        "note": "AOM 2, PDF page 741 proves a pedestal light in the overhead; page 94 draws this knob "
                "without words"})]
PRESSURE = [
    ("PRESS_AUTO_MAN", "button", 51, 187.2, {
        "label": "AUTO/MAN", "at": (0, 15), "legends": [("MAN", LIT, -3.4, 2.4, {"boxed": True})]}),
    ("PRESS_MAN_CAB_ALT", "dial", 97, 187.2, {"shape": "selector", "make": {"radius": 0.0145, "height": 0.0230},
                                              "label": "MAN CAB ALT", "at": (0, 25),
                                              "ends": ("AUTO, below DN", "UP")}),
    ("PRESS_CAB_DUMP", "button", 144, 189, {"label": "CAB DUMP", "at": (0, 17), "guard": True, "painted": False,
                                            "legends": [("DUMP", AMBER, -3.4, 2.4, {"boxed": True})]}),
    ("PRESS_ELV_SET", "toggle", 143, 228.7, {"places": ["-", "HOLD", "+"], "rest": "HOLD", "label": "ELV SET",
                                             "at": (0, 15), "words": [(0, -10.5), None, (0, 10.5)],
                                             "fine": 3.0})]
# The APU's fire controls are an option; photo 036 ends in front of them, so they rest on the APU panel seen there.
OPTION = {"page": None, "sure": False, "note": "APU option, likely: an APU fire detector and bottle have breakers, "
          "AOM 2, PDF page 233; words as on the engines' side"}
FIRE = [("FIRE_" + name, "fire", u, 309, {"label": label, "says": says, "corner": corner, **more})
        for name, u, label, corner, says, more in (
            ("LH", -119, "LH", "ENG", "FIRE LH ENG", {}), ("APU", 0, "APU", "", "FIRE APU", OPTION),
            ("RH", 118, "RH", "ENG", "FIRE RH ENG", {}))]
FIRE += [("FIRE_TEST_" + name, "toggle", u, 321.9, {
    "places": ["FAIL\nAGN", "OFF", "FIRE\nSQUIB"], "rest": "OFF", "words": [(0, -13), None, (0, 12.5)],
    "says": "FIRE TEST " + name, "label": downwards("TEST"), "at": (11, 0), "size": 2.0, **more})
         for name, u, more in (("LH", -74, {}), ("APU", -46, OPTION), ("RH", 71, {}))]
BOTTLE = [("SQUIB", GREEN, 3.0, 2.4), ("DIS", LIT, -3.0, 2.3, {"aside": -3.4}), ("AGN", GREEN, -3.0, 2.3,
                                                                                {"aside": 3.4})]
LOOP = [("LOOP", AMBER, 3.0, 2.4), ("FAIL", AMBER, -3.0, 2.4)]
FIRE += [("FIRE_" + name, "button", u, 270.2, {"legends": lit, "says": "FIRE " + name.replace("_", " "), "wide": 18.0,
                                               "label": downwards(side) if side else "", "at": (13.5 * way, 0),
                                               "size": 2.0, **more})
         for name, u, side, way, lit, more in (
             ("BOTTLE_1_LH", -145, "BTL1", 1, BOTTLE, {}), ("BOTTLE_2_LH", -93, "BTL2", -1, BOTTLE, {}),
             ("LOOP_LH", -69, "", 1, LOOP, {}), ("BOTTLE_APU", -25, "BTL", 1, BOTTLE, OPTION),
             ("LOOP_APU", 27, "", 1, LOOP, OPTION), ("LOOP_RH", 67, "", 1, LOOP, {}),
             ("BOTTLE_1_RH", 91, "BTL1", 1, BOTTLE, {}), ("BOTTLE_2_RH", 144, "BTL2", -1, BOTTLE, {}))]

TITLES = [("\u2013 DC \u2013", -126, 151.8, 3.2), ("ELECTRIC", 0, 151.8, 3.9), ("\u2013 AC \u2013", 125, 151.8, 3.2),
          ("BUS 1", -112, 135.4, 2.8), ("BUS 2", -16, 135.4, 2.8), ("ESSENTIAL", -64, 106.6, 2.8),
          ("V", -64, 85.5, 3.0),
          ("BUS 1", 44.5, 134.3, 2.8), ("BUS 2", 148, 134.3, 2.8), ("115V", 60, 45.2, 2.3), ("26V", 82, 45.2, 2.3),
          ("26V", 105, 45.2, 2.3), ("115V", 128, 45.2, 2.3), ("\u2013 CALLS \u2013", -66, 247.1, 3.2),
          ("\u2013 APU \u2013", -92, 207.5, 3.2), ("\u2013 PRESSURIZATION \u2013", 97, 246.2, 3.2),
          ("LAND ELEV", 97, 237, 2.5),
          ("FT", 125, 223.1, 2.3), ("DN", 77.5, 181, 2.3), ("UP", 116.5, 181, 2.3),
          ("\u2013 FIRE \u2013", 41, 339.4, 3.4)]
A, B = 129.9, 65.4
LINES = [(((-119, A), (-105, A)), "bus", 2.2, False), (((-23, A), (-9, A)), "bus", 2.2, False),
         (((-112, A), (-112, 37.3)), "white", 1.7, False), (((-16, A), (-16, 37.3)), "white", 1.7, False),
         (((-93, 114.4), (-35, 114.4)), "bus", 2.2, False), (((-111, 114.4), (-98, 114.4)), "white", 0.9, False),
         (((-17, 114.4), (-30, 114.4)), "white", 0.9, False), (((-147, B), (20, B)), "bus", 2.2, False),
         (((-140, 100), (-140, 37.3)), "white", 1.7, False), (((12.5, 100), (12.5, 37.3)), "white", 1.7, False),
         (((-78, B), (-78, 37.3)), "white", 1.7, False), (((-47, B), (-47, 37.3)), "white", 1.7, False),
         (((-88.5, 71), (-88.5, B)), "white", 1.7, False), (((-39, 71), (-39, B)), "white", 1.7, False),
         (((31, 4.4), (31, 149.6)), "white", 1.4, True), (((37, 128.8), (52, 128.8)), "bus", 2.2, False),
         (((141, 128.8), (154, 128.8)), "bus", 2.2, False), (((62, 96), (62, 87.7)), "white", 1.7, False),
         (((44.5, 127.7), (44.5, 93.3), (148, 93.3), (148, 127.7)), "white", 1.7, False),
         (((131, 96), (131, 93.3)), "white", 1.7, False), (((37, 51.9), (154, 51.9)), "white", 1.4, True),
         (((97, 127.7), (97, 145.2), (-64, 145.2), (-64, 119.9)), "white", 1.7, False),
         (((52, 38.4), (138, 38.4)), "bus", 2.2, False), (((60, 38.4), (60, 35.1)), "white", 1.7, False),
         (((127, 38.4), (127, 35.1)), "white", 1.7, False)]
ARROWS = [(-64, 119.9, 180), (-97, 114.4, -90), (-31, 114.4, 90)]    # u, v, degrees clockwise from the front
# Green number windows: name, u, v, width, height
WINDOWS = [("VOLTS_1", -88.5, 83.8, 41, 19), ("VOLTS_2", -39, 83.8, 40, 19), ("LAND_ELEV", 97, 223.1, 44, 13)]
# Each window's material and the part of its picture, from left to right: both voltmeters share one.
PICTURES = {"VOLTS_1": ("SCREEN_VOLTS", (0.0, 0.5)), "VOLTS_2": ("SCREEN_VOLTS", (0.5, 1.0)),
            "LAND_ELEV": ("SCREEN_LANDING", (0.0, 1.0))}
PLATES = [(-168, 168, -0.1, 162.8), (-168, -17, 166.8, 250.8), (-15.5, 21.5, 166.8, 250.8), (23, 168, 166.8, 250.8),
          (-168, 168, 254.5, 343.1)]
FASTENERS = [(way * 163, v) for way in (-1, 1) for v in (9, 154, 174.2, 243.5, 261.9, 335.8)]
FASTENERS += [(-10, 174.2), (-10, 243.5), (16, 174.2), (16, 243.5), (28, 174.2), (28, 243.5), (-22, 174.2),
              (-22, 243.5)]
