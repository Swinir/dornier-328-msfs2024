"""What stands on the overhead's front strip: engine and propeller controls, lights, signs, dimmers and wipers.

Places in millimetres on places.STRIP, from photo 036 (Aerocardal, turboprop) laid flat, checked with the owner's close
photo of another turboprop's overhead; words and positions from the
turboprop's operating manual, AOM volume 2, on the PDF pages in PAGES.
"""
from blender.panels.legends import AMBER, GREEN, WHITE, legend

PAGES = {"ENGINE": "977, 1001", "LIGHTS": "94, 733-735", "DIMMERS": "731, 732"}
OFF_ON = {"places": ["OFF", "ON"], "words": [(11.5, -6), (11.5, 6)]}
THREE = {"words": [(12.0, -6.5), (12.0, 0), (12.0, 6.5)]}
SEL = {"shape": "selector", "fine": 2.3}

START = {"at": (0, 14.6), "note": "AOM 2, PDF page 977 and 1014: START, and two ignition exciters; the 328JET's button "
         "names them IG1 and IG2; colours are not given", "legends": [("START", GREEN, 3.4, 2.4), (
             "IG1", WHITE, -3.4, 2.2, {"aside": -3.9, "boxed": True}), ("IG2", WHITE, -3.4, 2.2, {"aside": 3.9,
                                                                                                "boxed": True})]}
ENGINE = [
    ("ECU_LH", "button", -137, 118.9, {"label": "LH", "at": (0, 14.6), "says": "ECU LH",
                                       "legends": legend("FAIL", "MAN")}),
    ("ECU_RH", "button", -91, 118.9, {"label": "RH", "at": (0, 14.6), "says": "ECU RH",
                                      "legends": legend("FAIL", "MAN")}),
    ("ENRICH_SOLENOID", "toggle", -137, 84.9, {"places": ["LH", "OFF", "RH"], "rest": "OFF", "sideways": True,
                                                 "words": [(-13.5, 0), None, (13.5, 0)], "label": "ENRICH SOLENOID",
                                                 "at": (1, -14.5)}),
    ("PROP_OVERSPEED_TEST", "toggle", -91, 87.5, {"places": ["LH", "OFF", "RH"], "rest": "OFF", "sideways": True,
                                                    "words": [(-13.5, 0), None, (13.5, 0)], "label": "PROP    OVSPD",
                                                    "at": (0, -18.5), "cover": True, "oval": False}),
    ("ENGINE_START_LH", "button", -44, 117.2, {**START, "label": "LH", "says": "engine start LH"}),
    ("ENGINE_START_RH", "button", 40, 116.3, {**START, "label": "RH", "says": "engine start RH"}),
    ("START_SELECTOR_LH", "rotary", -44, 90, {**SEL, "places": [("START", -45), ("OFF", 0), ("VENT", 45)],
                                              "rest": "OFF", "words": [(-14, 11.5), (0, 13.9), (14, 11.5)],
                                              "says": "engine start selector LH"}),
    ("START_SELECTOR_RH", "rotary", 41, 89.2, {**SEL, "places": [("VENT", -45), ("OFF", 0), ("START", 45)],
                                               "rest": "OFF", "words": [(-14, 11.5), (0, 13.9), (14, 11.5)],
                                               "says": "engine start selector RH"}),
    ("COLD_CROSS", "button", -2, 84.5, {"label": "COLD/CROSS", "at": (0, -14), "says": "COLD/CROSS start",
                                        "legends": legend("", "ON")}),
    ("FEATHER_LH", "button", 86, 116.3, {"label": "LH", "at": (0, 20.5), "says": "FEATHER LH", "guard": True,
                                         "painted": False, "legends": legend("", "MAN")}),
    ("FEATHER_AUTO", "button", 109, 115.5, {"wide": 17.0, "painted": False, "says": "FEATHER AUTO",
                                            "legends": legend("ARM", "OFF", WHITE, WHITE)}),
    ("FEATHER_RH", "button", 133, 116.3, {"label": "RH", "at": (0, 20.5), "says": "FEATHER RH", "guard": True,
                                          "painted": False, "legends": legend("", "MAN")}),
    ("FEATHER_TEST_LH", "button", 88, 81.5, {"says": "feather TEST LH", "legends": [("TEST", WHITE, 0, 2.6)]}),
    ("FEATHER_TEST_RH", "button", 134, 81.5, {"says": "feather TEST RH", "legends": [("TEST", WHITE, 0, 2.6)]})]

LIGHTS = [
    ("LIGHT_ANTICOLL", "toggle", -132, 45.9, {**OFF_ON, "label": "ANTICOLL", "at": (0, -13)}),
    ("LIGHT_NAV", "toggle", -98, 45.9, {**OFF_ON, "label": "NAV", "at": (0, -13)}),
    ("LIGHT_STROBE", "toggle", -65, 45.9, {**OFF_ON, "label": "STROBE", "at": (0, -13)}),
    ("LIGHT_LOGO", "toggle", -31, 45.9, {**OFF_ON, "label": "LOGO", "at": (0, -13), "page": None,
                                         "note": "owner's photo of an overhead; breaker Q4, AOM 2, PDF page 292"}),
    ("LIGHT_LAND_LH", "toggle", -131, 17.5, {**OFF_ON, "head": "bar", "says": "LAND LH"}),
    ("LIGHT_LAND_RH", "toggle", -99, 17.5, {**OFF_ON, "head": "bar", "says": "LAND RH"}),
    ("LIGHT_TAXI", "toggle", -65, 17.5, {**OFF_ON, "label": "TAXI", "at": (0, -13)}),
    ("LIGHT_WING", "toggle", -31, 17.5, {**OFF_ON, "label": "WING", "at": (0, -13)}),
    ("LIGHT_COCKPIT", "toggle", 47, 44.3, {"places": ["TIMER", "OFF", "ON"], "rest": "OFF", **THREE, "label": "CKP",
                                           "at": (0, -13)}),
    ("ANNUNCIATOR_BRIGHTNESS", "toggle", 17, 15.1, {"places": ["NIGHT", "DAY"], "words": [(12.5, -6), (12, 6)],
                                                     "label": "ANNUN", "at": (0, -13), "rest": "DAY"}),
    ("LAMP_TEST", "push", 52, 15.9, {"label": "LAMPTEST", "at": (0, -12), "radius": 4.0, "high": 8}),
    ("SIGN_SEAT_BELT", "toggle", 97, 44.3, {"places": ["OFF", "AUTO", "ON"], **THREE, "label": "SEAT BELT",
                                            "at": (0, -13)}),
    ("SIGN_NO_SMOKING", "toggle", 136, 44.3, {"places": ["OFF", "AUTO", "ON"], **THREE, "label": "NO SMOKING",
                                               "at": (0, -13)}),
    ("EMERGENCY_LIGHTS", "toggle", 98, 15.9, {"places": ["OFF", "ARM", "ON"], **THREE, "label": "EMG LIGHTS",
                                               "at": (0, -13), "head": "big"}),
    ("EMERGENCY_LIGHTS_NOT_ARM", "light", 135, 16.7, {"legends": [("NOT\nARM", AMBER, 0, 2.6)], "says": "NOT ARM"})]

DOUBLE = {"shape": "dimmer", "make": {"radius": 0.0098, "height": 0.0200}, "inner": True, "fine": 2.3, "arc": "white"}
SINGLE = {"shape": "dimmer", "make": {"radius": 0.0092, "height": 0.0240}, "arc": "white"}
UNDER = {"at": (0, -14.5), "size": 2.5}
DIMMERS = [
    ("DIM_EFIS1", "dial", -253, 118.5, {**DOUBLE, **UNDER, "label": "EFIS 1",
                                         "says": "EFIS 1: MFD; the inner knob PFD"}),
    ("DIM_EICAS", "dial", -222, 118.5, {**SINGLE, **UNDER, "label": "EICAS"}),
    ("DIM_STBY", "dial", -189, 118.5, {**SINGLE, **UNDER, "label": "STBY"}),
    ("DIM_FLOOD_LH", "dial", -185, 88.5, {**SINGLE, "label": "FLOOD", "at": (-20, 0), "size": 2.5}),
    ("DIM_INSTRUMENTS", "dial", 187, 117.5, {**DOUBLE, **UNDER, "label": "INSTRUMENTS",
                                             "says": "INSTRUMENTS: captain's side; the inner knob first officer's"}),
    ("DIM_OVERHEAD", "dial", 219, 117.5, {**SINGLE, **UNDER, "label": "OVERH"}),
    ("DIM_EFIS2", "dial", 251, 117.5, {**DOUBLE, **UNDER, "label": "EFIS 2",
                                        "says": "EFIS 2: MFD; the inner knob PFD"}),
    ("DIM_INSTRUMENTS_CENTER", "dial", 185, 88.5, {**SINGLE, "says": "INSTRUMENTS: centre panel"}),
    ("WIPER_LH", "rotary", -190, 50.1, {
        **SEL, "places": [("OFF", 0), ("S", -45), ("F", -90)], "says": "WIPER LH", "page": "428, 731",
        "words": [(0, 17), (-12, 12), (-16.5, 0)], "label": "WIPER", "at": (0, 21.5)}),
    ("WIPER_RH", "rotary", 188, 50.1, {
        **SEL, "places": [("OFF", 0), ("S", 45), ("F", 90)], "says": "WIPER RH", "page": "428, 732",
        "words": [(0, 17), (12, 12), (16.5, 0)], "label": "WIPER", "at": (0, 21.5)})]
KEYS = [(-255, 92), (249, 92)]                         # the sign under each EFIS dimmer: PFD inside, MFD outside

# Titles: (words, u, v, height in mm)
TITLES = [("ECU", -114, 131, 3.2), ("ENGINE \u2013 PROP", -2, 132.7, 4.1), ("START", -2, 120.6, 3.7),
          ("FEATHER", 111, 98.5, 3.0), ("AUTO", 109, 131, 2.8), ("TEST", 111, 81.5, 3.0),
          ("EXT-LIGHTS", -98, 60.8, 3.4),
          ("LH   LAND   RH", -115, 3.6, 2.6), ("INT-LIGHTS", 28, 60.8, 3.4), ("SIGNS", 118, 60.8, 3.4),
          ("INT-LIGHT DIM", -222, 136.2, 3.2), ("INT-LIGHT DIM", 219, 136.2, 3.2)]
# Lines: ((u, v), (u, v), ...), paint, width in mm, dashed
LINES = [(((-166, 65.7), (165, 65.7)), "red", 2.4, False), (((-166, 137), (-166, 65.7)), "red", 2.9, False),
         (((165, 65.7), (165, 137)), "red", 2.9, False), (((-68, 68.2), (-68, 136.2)), "red", 2.9, True),
         (((63, 68.2), (63, 136.2)), "red", 2.9, True), (((-1, 2.4), (-1, 61.6)), "white", 1.6, True),
         (((79, 2.4), (79, 61.6)), "white", 1.6, True), (((-166, 2.4), (-166, 61.6)), "white", 1.6, False),
         (((165, 2.4), (165, 61.6)), "white", 1.6, False),
         (((175.5, 126), (171.5, 122), (171.5, 92), (175.5, 88)), "white", 0.6, False)]  # joins both INSTRUMENTS knobs
FRAMES = [(73.5, 103.8, 145.5, 128.8)]                      # one painted frame round several buttons: u, v, u, v
FASTENERS = [(-159, 124), (-159, 12.7), (158, 124), (158, 12.7), (-296, 131), (296, 131)]
