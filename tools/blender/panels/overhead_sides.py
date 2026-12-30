"""The overhead's outer columns: ICE PROTECTION, FUEL and HYD PWR on the left; voice recorder, OXYGEN and ECS on the
right.

Places in millimetres on places.OVERHEAD: FUEL, HYD PWR and the front of ECS from photo 036 (turboprop), the rest, which
is out of that picture, from the proportions of a training poster and the owner's close photo of another turboprop's
overhead. Words and positions are those of the turboprop's
operating manual, AOM volume 2, on the PDF pages in PAGES.
"""
from blender.panels.legends import BAR, BLUE, GREEN, LEVEL, WHITE, crossing, downwards, flow, legend

PAGES = {"FUEL": "399", "HYDRAULIC": "369, 370", "ICE": "424-428", "AIR": "117, 118, 961", "OXYGEN": "931",
         "RECORDER": "184"}
SEL = {"shape": "selector"}
UNDER = {"at": (0, -14.6)}
COVER = {"sideways": True, "cover": True, "oval": False}
COLD = {**SEL, "places": [("BELOW\n-10\u00b0C", -45), ("OFF", 0), ("ABOVE\n-10\u00b0C", 45)], "rest": "OFF",
        "words": [(-14.5, 12), (0, 17), (14.5, 12)], "fine": 1.9}


def pair(name, says, u1, u2, v, words, **more):
    """Two buttons beside each other, for the left and the right side."""
    return [("%s_%s" % (name, side), "button", u, v, {"legends": legend(*words), "wide": 18.0,
                                                      "says": says + " " + side,
                                                      **more}) for side, u in (("LH", u1), ("RH", u2))]


def valve(way):
    """An engine's shut-off valve: the long upright bar is lit when it is open, the short level one when it is shut."""
    return [(BAR, GREEN, 0, 12, {"aside": 4.5 * way}), (LEVEL, GREEN, 0, 4.5, {"aside": -2.5 * way})]


FUEL = [
    ("FUEL_FLOW_LH", "light", -291, 112.2, {"label": "LH\nENGINE", "at": (0, 15), "size": 2.4, "says": "SOV LH ENGINE",
                                            "legends": valve(-1)}),
    ("FUEL_FLOW_RH", "light", -197, 112.2, {"label": "RH\nENGINE", "at": (0, 15), "size": 2.4, "says": "SOV RH ENGINE",
                                            "legends": valve(1)}),
    ("FUEL_XFEED_FLOW", "light", -246, 116.8, {"says": "X-FEED flow", "legends": crossing(GREEN)}),
    ("FUEL_XFEED", "rotary", -245, 86.9, {**SEL, "places": [("LH", -45), ("OFF", 0), ("RH", 45)], "rest": "OFF",
                                          "label": "X-FEED", "at": (0, 17), "size": 2.3, "says": "X-FEED"})]
FUEL += pair("FUEL_ELPMP_AUTO", "ELPMP AUTO", -290, -196, 86.6, ("FAIL", "OFF"), painted=False)
FUEL += pair("FUEL_ELPMP", "ELPMP", -290, -196, 63.2, ("FAIL", "ON"), painted=False, label="ELPMP", at=(0, -13.2),
             size=2.3)
FUEL += pair("FUEL_JETPMP", "JETPMP", -264, -224, 63.2, ("FAIL", "OFF"), label="JETPMP", at=(0, -13.2), size=2.3)
HYDRAULIC = [
    ("HYD_STBY_PUMP", "rotary", -281, 27.4, {**SEL, "places": [("OFF", -45), ("AUTO", 0), ("MAN", 45)],
                                             "says": "HYD STBY", "words": [(-14, 11), (0, 14.8), (14, 11)]}),
    ("HYD_MAIN", "button", -240, 24.2, {"label": "MAIN", **UNDER, "legends": legend("", "OFF"), "says": "HYD MAIN"}),
    ("HYD_VALVE", "toggle", -199, 29.4, {"places": ["ALL", "AUTO", "ROLL"], "rest": "AUTO", **COVER,
                                         "says": "PRIO VALVE",
                                         "words": [None, (0, -17), None], "label": "PRIO VALVE",
                                         "at": (0, -21)})]
ICE = [
    ("ICE_PROP_LH", "rotary", -293, 290.5, {**COLD, "says": "PROP de-ice LH"}),
    ("ICE_PROP_RH", "rotary", -253, 290.5, {**COLD, "says": "PROP de-ice RH"}),
    ("ICE_DETECTOR_TEST", "button", -202, 299.8, {
        "wide": 18.0, "label": "DETECTOR", "at": (0, 13.4), "says": "DETECTOR TEST",
        "legends": legend("FAIL", "ICE", boxed=False)}),
    ("ICE_CYCLE", "rotary", -293, 165.9, {**SEL, "places": [("S", -45), ("OFF", 0), ("F", 45)], "rest": "OFF",
                                          "says": "AIRFOIL CYCLE", "words": [(-12, 12), (0, 17), (12, 12)]}),
    ("ICE_SINGLE", "button", -255, 165, {"wide": 18.0, "label": "SINGLE", "at": (0, -13), "says": "AIRFOIL SINGLE",
                                         "legends": legend("", "ON")}),
    ("ICE_PROBE_STBY", "button", -202, 199.2, {"wide": 18.0, "label": "STBY", "at": (17, 0),
                                               "legends": legend("FAIL", "OFF"), "says": "PROBES STBY"})]
ICE += pair("ICE_WINDSHIELD", "WSHLD", -213, -190, 262.8, ("FAIL", "OFF"), painted=False)
ICE += pair("ICE_PROBES", "PROBES", -213, -190, 226.8, ("FAIL", "OFF"), painted=False)
ICE += pair("ICE_HORNS", "HORNS", -214, -191, 163.9, ("FAIL", "ON"), painted=False)
ICE += pair("ICE_INTAKE", "ENGINE INTAKE", -287, -257, 252.7, ("", "ON"))
ICE += pair("ICE_BLEED", "de-ice BLEED", -287, -257, 214.0, (),
            legends=[(LEVEL, WHITE, 3.4, 9), ("OFF", WHITE, -3.4, 2.4, {"boxed": True})])

AIR = [
    ("AIR_CABIN", "button", 201, 144.1, {"label": "CABIN", **UNDER, "legends": legend("", "MAN")}),
    ("AIR_FLOW_MODE", "button", 247, 144.1, {"label": "FLOW\nMODE", "at": (0, -16.4), "legends": legend(
        "", "HIGH", BLUE)}),
    ("AIR_COCKPIT", "button", 294, 144.1, {"label": "COCKPIT", **UNDER, "legends": legend("", "MAN")}),
    ("AIR_RECIRC", "button", 199, 187.1, {"label": "RECIRC", **UNDER, "legends": legend("", "OFF")}),
    ("AIR_EFIS_FAN", "button", 230, 187.1, {"label": "EFIS", **UNDER, "legends": legend("FAIL", "OFF"),
                                            "says": "EFIS fan"}),
    ("AIR_AVIONIC_FAN", "button", 262, 187.1, {"label": "AVIONIC", **UNDER, "legends": legend("FAIL", "OFF"),
                                               "says": "AVIONIC fan"}),
    ("AIR_TEMP_CABIN", "dial", 204, 101.1, {"shape": "selector", "make": {"radius": 0.0120}, "arc": "warm",
                                            "says": "TEMP SEL cabin"}),
    ("AIR_TEMP_COCKPIT", "dial", 289, 101.1, {"shape": "selector", "make": {"radius": 0.0120}, "arc": "warm",
                                              "says": "TEMP SEL cockpit"}),
    ("AIR_PACK_LH", "button", 205, 66.5, {"label": "LH\nPACK", "at": (18, 2), "legends": flow(1), "wide": 18.0,
                                          "says": "LH PACK"}),
    ("AIR_PACK_RH", "button", 288, 66.5, {"label": "RH\nPACK", "at": (-18, 2), "legends": flow(-1), "wide": 18.0,
                                          "says": "RH PACK"}),
    ("AIR_XBLEED", "button", 234.5, 38.4, {"label": "X-BLEED", "at": (0, 13.5), "legends": crossing(WHITE),
                                         "wide": 18.0}),
    ("AIR_BLEED_LH", "button", 205, 18.1, {"label": "LH", "at": (0, -13), "legends": flow(1), "wide": 18.0,
                                           "says": "BLEED LH"}),
    ("AIR_BLEED_APU", "button", 260, 18.1, {
        "label": "APU", "at": (0, -13), "legends": legend("AVAIL", "ON", above=GREEN), "wide": 18.0, "page": None,
        "says": "BLEED APU", "sure": False,
        "note": "APU option: the button and its name in the owner's photo; ON in an equipment list of the 328-100, item "
                "49; AVAIL and the colours in the jet's training manual, page 36-33"}),
    ("AIR_BLEED_RH", "button", 288, 18.1, {"label": "RH", "at": (0, -13), "legends": flow(-1), "wide": 18.0,
                                           "says": "BLEED RH"})]
OXYGEN = [
    ("OXY_PAX_SUPPLY", "button", 202, 245.3, {"label": "PAX SUPPLY", "at": (0, -21), "guard": True, "painted": False,
                                              "legends": legend("", "OFF")}),
    ("OXY_DROP_OUT", "toggle", 268, 243.5, {"places": ["AUTO", "MAN"], "label": "DROP-OUT", "at": (4, -14.7), **COVER,
                                            "aside": 8})]
RECORDER = [
    ("CVR_TEST", "push", 276, 312.9, {"radius": 4.6, "high": 5, "label": "TEST", "at": (0, -9.5), "size": 2.3,
                                      "says": "COCKPIT VOICE RECORDER TEST"}),
    ("CVR_ERASE", "push", 302, 312.9, {"radius": 4.6, "high": 5, "label": "ERASE", "at": (0, -9.5), "size": 2.3,
                                       "says": "COCKPIT VOICE RECORDER ERASE"})]

TITLES = [("FUEL", -246, 136.8, 3.4), ("HYD PWR", -240, 41.5, 3.2), ("STBY", -281, 9.8, 2.5),
          ("ICE PROTECTION", -249, 337.6, 3.4), ("PROP", -273, 312.7, 3.0), ("WSHLD", -202, 278.8, 2.8),
          ("1", -213, 275.2, 2.3), ("2", -190, 275.2, 2.3), ("PROBES", -202, 242.8, 2.8), ("1", -213, 239.2, 2.3),
          ("2", -190, 239.2, 2.3), ("LH  HORNS  RH", -202, 177.9, 2.5), ("ENGINE INTAKE", -272, 266.5, 2.8),
          ("BLEED", -272, 230, 2.8), ("LH", -298.5, 232.4, 2.5), ("RH", -245.5, 232.4, 2.5),
          (downwards("ALL"), -213, 28, 2.2), (downwards("ROLL"), -185, 28, 2.2),
          ("AIRFOIL", -272, 190.5, 2.6), ("CYCLE", -293, 150.6, 2.5), (downwards("TEST"), -217, 299.8, 2.1),
          (downwards("SOV"), -277.5, 111, 2.1), (downwards("SOV"), -210.5, 111, 2.1),
          (downwards("AUTO"), -274.5, 85, 2.0), (downwards("AUTO"), -210, 85, 2.0),
          ("ECS", 249, 206.8, 3.2), ("FANS", 230, 202, 2.2), ("TEMP SEL", 246, 101.1, 2.8),
          ("COLD", 189, 86.9, 2.1), ("HOT", 219, 86.9, 2.1), ("COLD", 274, 86.9, 2.1), ("HOT", 304, 86.9, 2.1),
          ("BLEED", 234.5, 25.6, 2.5), ("OXYGEN", 249, 263.8, 3.4), (downwards("AUTO"), 254.5, 243.5, 2.1),
          (downwards("MAN"), 291, 243.5, 2.1), ("COCKPIT VOICE RECORDER", 246, 338.0, 3.0),
          ("HEADSET\n600 OHMS", 289, 280.5, 2.0)]
GAUGE = (246, 304)          # the round meter of the voice recorder
GRILLE = (203, 304)         # of the cockpit loudspeaker
JACK = (289, 291)
LINES = [(((-320, 148.5), (-180, 148.5)), "white", 2.0, False), (((-320, 46.3), (-180, 46.3)), "white", 2.0, False),
         (((-295.5, 99.4), (-264, 99.4), (-264, 120.2), (-258.5, 120.2)), "green", 1.8, False),
         (((-233.5, 120.2), (-228, 120.2), (-228, 99.4), (-192.5, 99.4)), "green", 1.8, False),
         (((-264, 99.4), (-264, 76.0)), "green", 1.8, False), (((-228, 99.4), (-228, 76.0)), "green", 1.8, False),
         (((-272, 217.4), (-272, 197.5)), "white", 1.4, False),
         (((-275.5, 217.4), (-268.5, 217.4)), "white", 1.4, False),
         (((188, 202), (222, 202)), "white", 0.8, False), (((238, 202), (272, 202)), "white", 0.8, False),
         (((-231, 157.3), (-231, 328.4)), "white", 1.4, True),
         (((-300, 252.7), (-304, 252.7), (-304, 217.4), (-300, 217.4)), "white", 1.0, False),
         (((-244, 252.7), (-240, 252.7), (-240, 217.4), (-244, 217.4)), "white", 1.0, False),
         (((180, 212.1), (320, 212.1)), "white", 2.0, False),
         (((180, 166.8), (320, 166.8)), "white", 1.4, True),
         (((202, 54), (202, 30.6)), "white", 1.4, False), (((291, 54), (291, 30.6)), "white", 1.4, False),
         (((202, 86), (202, 79)), "white", 1.4, False), (((291, 86), (291, 79)), "white", 1.4, False),
         (((202, 41.8), (222, 41.8)), "white", 1.4, False), (((247, 41.8), (291, 41.8)), "white", 1.4, False),
         (((260, 41.8), (260, 30.6)), "white", 1.4, False),
         (((-225, 285.6), (-181, 285.6)), "white", 1.0, True), (((-225, 248.3), (-181, 248.3)), "white", 1.0, True),
         (((-225, 184.2), (-181, 184.2)), "white", 1.0, True),
         (((-256.5, 103), (-259, 103)), "white", 0.7, False), (((-235, 103), (-232.5, 103)), "white", 0.7, False)]
# One painted frame round several buttons: u, v, u, v.
FRAMES = [(-224.5, 251.3, -178.5, 274.3), (-224.5, 215.3, -178.5, 238.3), (-225.5, 152.4, -179.5, 175.4),
          (-301.5, 51.7, -278.5, 98.1), (-207.5, 51.7, -184.5, 98.1)]
ARROWS = [(-272, 197.0, 180), (-260.2, 103, -90), (-231.3, 103, 90)]    # u, v, degrees clockwise from the front
PLATES = [(-329, -176, -0.1, 343.1), (176, 329, -0.1, 269.3), (176, 329, 272.1, 343.1)]
FASTENERS = [(-181, 9), (-181, 181.5), (-181, 245), (-181, 333), (-324, 9), (-324, 157), (-324, 262), (-324, 333)]
FASTENERS += [(u, v) for u in (181, 324) for v in (9, 157, 203.8, 261.9, 335.8)]
