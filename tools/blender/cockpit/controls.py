"""The room's things that a hand moves, listed as panels/board.py lists its controls."""

HALVES = {"L": "left", "R": "right"}
PUSH = {"OUT": 0, "IN": 100}


def listed():
    """[{clip, object, kind, label, positions {name: percent of the clip}}]"""
    rows = []
    for side in HALVES:
        rows += [
            ("CTL_YOKE_ROLL", "YOKE_" + side, "Control wheel", {"left 85 deg": 0, "level": 50, "right 85 deg": 100}),
            ("CTL_YOKE_PITCH", "COLUMN_" + side, "Control column",
             {"pulled back 12 deg": 0, "neutral": 50, "pushed forward 5 deg": 100})]
        for half in ("LEFT", "RIGHT"):
            rows += [("CTL_PEDALS", "PEDAL_%s_%s" % (side, half), "Rudder pedal",
                      {"left pedal forward": 0, "neutral": 50, "right pedal forward": 100}),
                     ("CTL_ARM_REST_%s_%s" % (side, half), "SEAT_%s_ARM_%s" % (side, half), "Arm rest",
                      {"folded behind the seat": 0, "down": 100})]
    rows.append(("CTL_TILLER", "TILLER", "Nose wheel tiller", {"left 60 deg": 0, "straight": 50, "right 60 deg": 100}))
    rows.append(("CTL_TILLER_BUTTON", "TILLER_BUTTON", "Pedals off the steering", {}))
    rows += [("CTL_YOKE_HIDE_" + side, "BOOT_" + side, "Control column away or back", {}) for side in HALVES]
    rows.append(("CTL_TABLET", "TABLET_BUTTON", "Tablet away or back", {}))
    rows.append(("DOOR_COCKPIT", "DOOR", "Cockpit door", {"shut": 0, "open": 100}))
    found = [{"clip": clip, "object": "COCKPIT_" + thing, "kind": "lever" if positions else "button",
              "label": label, "positions": positions} for clip, thing, label, positions in rows]
    for side in HALVES:     # what is on the wheels themselves
        for name, kind, label, positions, more in (
                ("AP_DISC", "button", "AP DISC", PUSH, {}), ("TCS", "button", "TCS", PUSH, {}),
                ("TRIM", "switch", "PITCH TRIM", {"UP": 0, "neutral": 50, "DN": 100}, {"rest": 50})):
            found.append({"clip": "CTL_%s_%s" % (name, side), "object": "COCKPIT_YOKE_%s_%s" % (name, side),
                          "kind": kind, "label": label, "positions": positions, **more})
    return found
