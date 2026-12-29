"""The controls that are turned: selectors with fixed positions and knobs without steps. kinds.py lists the options."""
from blender import kit
from blender.panels import knobs, switches
from blender.panels.board import steps, turning, write_down
from blender.panels.legends import MM, proof, written

X, Z = (1, 0, 0), (0, 0, 1)


def rotary(board, name, u, v, row):
    """A selector with fixed positions: `places` are (name, degrees clockwise from the top)."""
    names, degrees = [place[0] for place in row["places"]], [-place[1] for place in row["places"]]
    rest = degrees[names.index(row.get("rest", names[0]))]
    shape = {"selector": knobs.selector, "pointer": knobs.pointer, "small": knobs.small}[row.get("shape", "selector")]
    knob = board.thing("PANELS_" + name, shape(), u, v, 0.0, ("Z", rest))
    kit.moves(knob, "CTL_" + name, turning(Z, degrees, rest))
    for (word, _), (du, dv) in zip(row["places"], row.get("words", ())):
        board.text(word, u + du * MM, v + dv * MM, row.get("fine", 2.2) * MM)
    written(board, u, v, row, (0, 21))
    write_down("CTL_" + name, knob, "knob", row.get("says", row.get("label", name)), steps(names),
               **proof(row), rest=steps(names)[row.get("rest", names[0])])


def _dial(board, name, solid, u, v, w, row, says):
    """A knob that turns from its left stop to its right one (`ends` names both), or round and round when `endless`."""
    knob = board.thing("PANELS_" + name, solid, u, v, w)
    if row.get("endless"):
        keys = [[25 * i, {"turn": (Z, -90 * i)}] for i in range(5)]
        places = {"one full turn clockwise": 100}
    else:
        keys = [[25 * i, {"turn": (Z, 135 - 67.5 * i)}] for i in range(5)]
        places = dict(zip(row.get("ends", ("OFF or lowest", "highest")), (0, 100)))
    kit.moves(knob, "CTL_" + name, keys)
    write_down("CTL_" + name, knob, "knob", says, places, **proof(row))
    return knob


def dial(board, name, u, v, row):
    """A knob without steps. `shape`: dimmer, tuning, plain, small, trim, handle; `outer`/`inner` add the second knob of
    a double one as CTL_<name>_OUTER or _INNER; `press` lets it be pushed as CTL_<name>_PUSH through a cap."""
    makers = {"dimmer": knobs.dimmer, "tuning": knobs.tuning, "plain": knobs.plain, "small": knobs.small,
              "trim": knobs.trim_wheel, "handle": knobs.handle, "selector": knobs.selector}
    says = row.get("says", row.get("label", name))
    if row.get("outer"):
        _dial(board, name + "_OUTER", knobs.outer(row["outer"]), u, v, 0.0, row, says + ", outer ring")
    made = makers[row.get("shape", "dimmer")](**row.get("make", {}))
    _dial(board, name, made, u, v, 0.0, row, says)
    if row.get("inner"):
        _dial(board, name + "_INNER", knobs.inner(), u, v, 0.0, row, says + ", inner knob")
    if row.get("press"):
        size = row.get("make", {})
        high = size.get("height", 0.016) + 0.0002
        _, cap = switches.push(size.get("radius", 0.0062) * 0.78, 0.0010)
        pushed = board.thing("PANELS_%s_PUSH" % name, cap, u, v, high)
        kit.moves(pushed, "CTL_%s_PUSH" % name, [[0, {}], [100, {"slide": (0, 0, -0.0006)}]])
        words = board.text(row["press"], u, v, 0.0020, high + 0.0010, pushed, "PANELS_FACE_%s_PUSH" % name)
        words["detail"] = 2
        write_down("CTL_%s_PUSH" % name, pushed, "button", row["press"].replace("\n", " "), {"OUT": 0, "IN": 100})
    written(board, u, v, row, (0, 14))
