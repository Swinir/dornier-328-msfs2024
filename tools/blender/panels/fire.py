"""The big guarded fire buttons of the overhead: dark, 50 mm wide, under a red window in an orange-red frame."""
from blender import kit
from blender.panels import buttons, guards, paints
from blender.panels.board import make, write_down
from blender.panels.legends import RED, lay_in, proof
from blender.panels.solids import block

HIGH, WIDE = 0.0420, 0.0500


def fire(board, name, u, v, row):
    """The button lies in a black well; its cover is hinged at the edge farther from the windscreen. A push lets it
    come out, and it stays out: that is the clip's end."""
    board.fix(buttons.display(WIDE, HIGH), u, v)
    body = block(WIDE - 0.0010, HIGH - 0.0010, 0.0005, 0.0070, paints.KNOB, 0.0010, 0.0020)
    cap = board.thing("PANELS_" + name, body + block(0.0440, 0.0350, 0.0070, 0.0074, paints.LENS, 0.0002), u, v)
    kit.moves(cap, "CTL_" + name, [[0, {}], [100, {"slide": (0, 0, 0.0025)}]])
    words = lay_in(board, name, cap, u, v, 0.0074, [
        ("FIRE", RED, 11.5, 4.2, {"aside": 13.5}), (row["label"], RED, 0, 10.5, {"joined": True}),
        ("PUSH", RED, -11.5, 4.2, {"joined": True}),
        *([(row["corner"], RED, 11.5, 4.2, {"aside": -13.5, "joined": True})] if row["corner"] else ())])
    write_down("CTL_" + name, cap, "button", row["says"], {"IN": 0, "OUT": 100}, **proof(row), legends=words)
    frame, pane = guards.fire_guard()
    guard = board.thing("PANELS_%s_GUARD" % name, frame, u, v + 0.0230, guards.PIN)
    kit.moves(guard, "CTL_%s_GUARD" % name, [[0, {}], [100, {"turn": ((1, 0, 0), -78)}]])
    make("PANELS_%s_GUARD_GLASS" % name, pane, board.into, guard)
    write_down("CTL_%s_GUARD" % name, guard, "guard", row["says"] + " guard", {"CLOSED": 0, "OPEN": 100}, **proof(row))
