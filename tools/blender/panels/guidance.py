"""The guidance panel in the glareshield: a display controller for each pilot and the autopilot's keys between them.

Places in millimetres on places.GLARE, read from photo 036 (Aerocardal, turboprop) laid flat."""
from blender import kit
from blender.panels import paints
from blender.panels.board import Board, write_down
from blender.panels.kinds import lay_out
from blender.panels.legends import AMBER, mark
from blender.panels.places import GLARE
from blender.panels.solids import block, lathe, prism, rect, ring
from blender.panels.fasteners import screw

MM = 0.001
RAISED = 0.0050
PUSH = {"shape": "tuning", "make": {"radius": 0.0070, "height": 0.0140}, "endless": True}
RINGED = {"shape": "tuning", "make": {"radius": 0.0070, "height": 0.0170}, "endless": True}
KEY = {"shape": (15, 10), "framed": (10.5, 5.5), "size": 2.8}
MODES = (("HDG", -51, 75), ("NAV", -51, 62), ("APP", -51, 48), ("BC", -51, 34), ("BANK", -29, 75), ("STBY", -29, 62),
         ("FLCH", -6.5, 75), ("VS", -6.5, 62), ("ALT", -6.5, 48), ("VNAV", -6.5, 34))


def controller(side, shift, second):
    """The rows of one pilot's display controller; the first officer's has the height knob in place of the speed's."""
    rows = [("CRS_" + side, "dial", -183, 70, {**PUSH, "press": "PUSH\nDIR", "label": "CRS", "at": (0, 12.8)}),
            (second + "_SELECT", "dial", -134, 70, {
                "shape": "plain", "make": {"radius": 0.0085, "height": 0.0150, "paint": paints.KNOB}, "endless": True,
                "label": second, "at": (0, 12.8)}),
            ("HDG_" + side, "dial", -87, 70, {**PUSH, "press": "PUSH\nSYNC", "label": "HDG", "at": (0, 12.8)}),
            ("DH_MDA_" + side, "dial", -184, 36, {**RINGED, "outer": 0.0090, "press": "PUSH\nPRE", "says": "DH / MDA"}),
            ("BARO_" + side, "dial", -87, 35, {**RINGED, "outer": 0.0090, "press": "PUSH\nSTD",
                                               "says": "BARO, IN / hPa"})]
    for name, face, says, u, v in (("FMT", "FMT", "PFD format", -155, 49),
                                   ("BRG_1", "O", "bearing pointer 1", -133, 49),
                                   ("BRG_2", "<>", "bearing pointer 2", -112, 49), ("V_L", "V/L", "VOR/LOC", -155, 35),
                                   ("MLS", "MLS", "MLS", -133, 35), ("FMS", "FMS", "FMS source", -112, 35)):
        rows.append(("%s_%s" % (name, side), "key", u, v, {**KEY, "face": face, "says": says}))
    return [(name, kind, u + shift, v, row) for name, kind, u, v, row in rows]


def build(into):
    """Three plates side by side with all their keys and knobs."""
    board = Board("PANELS_GUIDANCE", GLARE, into)
    for left, right in ((-199, -67.4), (-66.6, 64), (64.8, 197)):
        board.fix(block((right - left) * MM, 0.0665, 0.0, RAISED, paints.DARK, 0.0008, 0.0015),
                  (left + right) / 2 * MM, 0.05275)
    board.finish()
    front = Board("PANELS_GUIDANCE_FRONT", GLARE.moved(0, 0, RAISED), into)
    lay_out(front, controller("L", 0, "IAS") + controller("R", 268, "ALT"))
    for shift in (0, 268):
        lettering(front, shift)
    middle(front)
    for u in (-195, -71, -63, 60.5, 68, 193):
        for v in (23.5, 82):
            front.fix(screw(0.0017), u * MM, v * MM, small=True)
    front.finish()


def lettering(front, shift):
    """The words and lines round one controller's knobs."""
    for words, u, v in (("PFD", -155, 60.6), ("BRG", -122, 60.6), ("DH", -193, 50), ("MDA", -172, 50),
                        ("BARO", -87, 54.5),
                        ("IN", -96, 49.5), ("hPa", -76.5, 49.5)):
        front.text(words, (u + shift) * MM, v * MM, 0.0022)
    for start, end in ((-163, -159), (-151, -147), (-141, -126), (-118, -103)):
        front.line([((start + shift) * MM, 0.0606), ((end + shift) * MM, 0.0606)], 0.0004)


def middle(front):
    """The autopilot's keys, their amber bars, and the pitch wheel."""
    rows = [("AP_" + name, "key", u, v, {"shape": (17, 11.5), "framed": (9.5, 5.5), "face": name, "size": 2.6})
            for name, u, v in MODES]
    rows += [("AP_ENGAGE", "key", 42.6, 75, {**KEY, "shape": (17, 11.5), "face": "AP"}),
             ("YD_ENGAGE", "key", 42.6, 61.5, {**KEY, "shape": (17, 11.5), "face": "YD"}),
             ("CPL", "key", 42.6, 34, {**KEY, "shape": (17, 11.5), "face": "CPL"})]
    lay_out(front, rows)
    for name, u, v in MODES:
        bar = mark("PANELS_LAMP_AP_" + name, rect(0.0013, 0.0050), [(0, 1, 2, 3)],
                   front.frame.moved((u - 6.8) * MM, v * MM, 0.0040), front.into, AMBER)
        write_down("", bar, "light", name + " engaged", {})
    for name, v in (("AP", 75), ("YD", 61.5), ("CPL", 34)):
        for side, u, way in (("L", 30, -1), ("R", 55.2, 1)):
            arrow = [(0.0018 * way, 0), (-0.0018 * way, 0.0035), (-0.0018 * way, -0.0035)][::way]
            front.fix(prism(arrow, 0, 0.0004, paints.ORANGE), u * MM, v * MM)   # painted, and lit from behind
            made = mark("PANELS_LAMP_%s_%s" % (name, side), arrow, [(0, 1, 2)],
                        front.frame.moved(u * MM, v * MM, 0.0004), front.into, AMBER)
            write_down("", made, "light", "%s engaged, %s half" % (name, "left" if side == "L" else "right"), {})
    front.fix(ring(rect(0.0125, 0.0370, 0.0015), rect(0.0100, 0.0340, 0.0010), 0.0, 0.0016, paints.KNOB, 0.0004),
              0.0206, 0.0565)
    wheel = lathe([(0.0150, -0.0040), (0.0158, -0.0032), (0.0158, 0.0032), (0.0150, 0.0040)], paints.KNOB, 28)
    ribs = [block(0.0078, 0.0010, 0.0155, 0.0163, paints.GREY).turned("X", i * 360 / 28) for i in range(28)]
    solid = wheel.turned("Y", 90)
    for rib in ribs:
        solid = solid + rib
    made = front.thing("PANELS_PITCH_WHEEL", solid, 0.0206, 0.0565, -0.0105)
    # the clip runs with the mouse, and up on the mouse is nose down: the face then rolls up, towards NOSE DN
    kit.moves(made, "CTL_PITCH_WHEEL", [[25 * i, {"turn": ((1, 0, 0), -90 * i)}] for i in range(5)])
    write_down("CTL_PITCH_WHEEL", made, "knob", "NOSE DN / NOSE UP", {"one full turn towards NOSE DN": 100})
    front.text("NOSE\nDN", 0.0206, 0.0795, 0.0020)
    front.text("NOSE\nUP", 0.0206, 0.0325, 0.0020)
