"""The kinds of control a panel's table can name. Each function puts one on a board: its fixed parts, its moving
object with the clip CTL_<name>, its letters, and its line in controls.json.

A row of a table is (name, kind, u, v, options), places in millimetres. Common options: `label` (what is written),
`at` (where, relative to the control), `rest` (the position it is parked in), `page` (where the operating manual of
the turboprop, AOM volume 2, shows it: the page of the PDF), `sure` (False when no source proves the words or
positions) and `note` (then the reason).
"""
from blender import kit
from blender.panels import buttons, fasteners, paints, switches
from blender.panels.board import steps, turning, write_down
from blender.panels.legends import MM, lay_in, proof, written
from blender.panels.solids import block
from blender.panels.turned import X, dial, rotary


def button(board, name, u, v, row):
    """A square lit push button in a painted square; `guard` puts the red wire guard over it."""
    size = row.get("wide", 20.0) * MM
    if row.get("painted", True):
        board.fix(buttons.outline(size + 0.0045, size + 0.0045), u, v)
    board.fix(buttons.well(size), u, v)
    cap = board.thing("PANELS_" + name, buttons.cap(size), u, v)
    kit.moves(cap, "CTL_" + name, [[0, {}], [100, {"slide": (0, 0, -buttons.STROKE)}]])
    words = lay_in(board, name, cap, u, v, buttons.HIGH, row.get("legends", ()))
    written(board, u, v, row, (0, -15.2))
    write_down("CTL_" + name, cap, "button", row.get("says", row.get("label", name)), {"OUT": 0, "IN": 100},
               **proof(row), legends=words)
    if row.get("guard"):
        hinge = size / 2 + 0.0030
        guard = board.thing("PANELS_%s_GUARD" % name, switches.wire_guard(size + 0.0040, size + 0.0050), u, v + hinge,
                            0.0036)
        kit.moves(guard, "CTL_%s_GUARD" % name, [[0, {}], [100, {"turn": (X, -85)}]])
        write_down("CTL_%s_GUARD" % name, guard, "guard", row.get("label", name) + " guard", {"CLOSED": 0, "OPEN": 100},
                   **proof(row))


def toggle(board, name, u, v, row):
    """A toggle; `places` are the names from down to up, or from left to right with `sideways`.
    `cover` puts the striped cover over it, `aside` mm to the right and open at the left."""
    places = row["places"]
    angles = {2: (15, -15), 3: (17, 0, -17)}[len(places)]
    rest = angles[places.index(row.get("rest", places[0]))]
    axis, turn = ((0, 1, 0), "Y") if row.get("sideways") else (X, "X")
    if row.get("sideways"):
        angles, rest = [-angle for angle in angles], -rest
    board.fix(switches.toggle_base(), u, v)
    if row.get("oval", True):
        board.fix(switches.oval(), u, v)
    lever = board.thing("PANELS_" + name, switches.toggle_bat(row.get("length", 19.5) * MM, row.get("head", "bat")), u,
                        v, 0.0030, (turn, rest))
    kit.moves(lever, "CTL_" + name, turning(axis, angles, rest))
    for place, where in zip(places, row.get("words", ())):
        if where:
            board.text(place, u + where[0] * MM, v + where[1] * MM, row.get("fine", 2.2) * MM)
    written(board, u, v, row, (0, -13))
    write_down("CTL_" + name, lever, "switch", row.get("says", row.get("label", name)), steps(places),
               **proof(row), rest=steps(places)[row.get("rest", places[0])])
    if row.get("cover"):
        aside = row.get("aside", 0) * MM
        solid = switches.striped_cover(cheeks=(1,) if aside else (-1, 1))
        cover = board.thing("PANELS_%s_GUARD" % name, solid, u + aside, v + 0.0125, 0.0040)
        kit.moves(cover, "CTL_%s_GUARD" % name, [[0, {}], [100, {"turn": (X, -78)}]])
        write_down("CTL_%s_GUARD" % name, cover, "guard", row.get("label", name) + " guard", {"CLOSED": 0, "OPEN": 100},
                   **proof(row))


def push(board, name, u, v, row):
    """A small round push button. `states` names its two places when it stays in after a push; `slide` is how far, in
    mm, it is moved up the panel in a slot instead of being pushed."""
    collar, cap = switches.push(row.get("radius", 3.6) * MM, row.get("high", 7.5) * MM, row.get("paint", paints.KNOB))
    way, states = (0, 0, -0.0025), row.get("states", ("OUT", "IN"))
    if "slide" in row:
        way, wide = (0, row["slide"] * MM, 0), row.get("radius", 3.6) * 1.5 * MM
        board.fix(block(wide, wide + abs(way[1]), 0.0, 0.0002, paints.KNOB, 0.0, wide * 0.45), u, v + way[1] / 2)
    else:
        board.fix(collar, u, v)
    made = board.thing("PANELS_" + name, cap, u, v)
    kit.moves(made, "CTL_" + name, [[0, {}], [100, {"slide": way}]])
    written(board, u, v, row, (0, -9))
    write_down("CTL_" + name, made, "button", row.get("says", row.get("label", name)), dict(zip(states, (0, 100))),
               **proof(row))


def rocker(board, name, u, v, row):
    """A rocker in one piece in its bezel; `places` are the names from down to up."""
    places = row["places"]
    board.fix(switches.rocker_base(0.0180, 0.0230), u, v)
    made = board.thing("PANELS_" + name, switches.rocker(0.0120), u, v, 0.0, ("X", 9))
    kit.moves(made, "CTL_" + name, turning(X, (9, -9), 9))
    for place, (du, dv) in zip(places, row["words"]):
        board.text(place, u + du * MM, v + dv * MM, row.get("fine", 2.2) * MM)
    written(board, u, v, row, (0, -14))
    write_down("CTL_" + name, made, "switch", row.get("says", row.get("label", name)), steps(places), **proof(row),
               rest=0)


def key(board, name, u, v, row):
    """A key with its letters on its face."""
    shape = row.get("shape", (8.5, 7.0))
    solid = buttons.round_key(shape[0] * MM) if len(shape) == 1 else buttons.key(shape[0] * MM, shape[1] * MM)
    if row.get("framed"):
        solid = solid + buttons.outline(*(size * MM for size in row["framed"])).moved(z=0.0040)
    made = board.thing("PANELS_" + name, solid, u, v)
    made["detail"] = 1
    kit.moves(made, "CTL_" + name, [[0, {}], [100, {"slide": (0, 0, -0.0012)}]])
    if row.get("face"):
        board.text(row["face"], u, v, row.get("size", 2.6) * MM, 0.0041, made, "PANELS_LEGEND_" + name)
    write_down("CTL_" + name, made, "button", row.get("says", row.get("face", name)), {"OUT": 0, "IN": 100},
               **proof(row))


def lamp(board, name, u, v, row):
    """A round light."""
    rim, lens = fasteners.lamp(row.get("radius", 3.2) * MM, row.get("paint", "LAMP_GLASS"))
    board.fix(rim, u, v)
    made = board.thing("PANELS_LAMP_" + name, lens, u, v)
    written(board, u, v, row, (12, 0))
    write_down("", made, "light", row.get("says", row.get("label", name)), {}, **proof(row))


def light(board, name, u, v, row):
    """A warning light, `shape` = (width, height) in mm, with its words as separate legends."""
    wide, high = row.get("shape", (20, 20))
    made = board.thing("PANELS_LAMP_" + name, buttons.light(wide * MM, high * MM), u, v)
    words = lay_in(board, name, made, u, v, 0.0014, row.get("legends", ()))
    written(board, u, v, row, (0, -15))
    write_down("", made, "light", row.get("says", row.get("label", name)), {}, **proof(row), legends=words)


KINDS = {"button": button, "toggle": toggle, "rotary": rotary, "dial": dial, "push": push, "rocker": rocker,
         "key": key, "lamp": lamp, "light": light}


def lay_out(board, table, page=None):
    """Puts every row of a table on the board. `page` proves the rows that name no page of their own."""
    for name, kind, u, v, row in table:
        KINDS[kind](board, name, u * MM, v * MM, {"page": page, **row} if page else row)
