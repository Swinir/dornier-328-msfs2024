"""What is written on and beside a control, and which source proves it.

The lit words and marks in a button or a light are rows of a table. A row is (text, colour, shift up in mm, height in
mm) and, if needed, a dict: `boxed` puts it in a thin lit frame, `aside` shifts it to the right in mm, `joined` lights
it together with the row above. The texts BAR, LEVEL, DOWN and SPOTS stand for a flow bar that is upright or level, for
a triangle that points down and for two round spots side by side; their height is the length of the mark.

Each row has a light of its own: an object PANELS_LEGEND_<control>_<WORD> with the property "glow" = "LEGEND". What
lights with it, its frame and the joined rows, hangs on it. tools/blender/export/scene.py makes a node of each.
"""
import json
import math
import re

from mathutils import Matrix

from blender import decals, kit
from blender.panels.solids import circle, rect

MM = 0.001
# The lamps behind the words: white ones shine warm and amber ones deep orange in every photo; the tints are estimates.
WHITE, AMBER, GREEN = (1.0, 0.89, 0.66), (1.0, 0.36, 0.05), (0.15, 0.95, 0.30)
RED, BLUE = (1.0, 0.08, 0.05), (0.35, 0.65, 1.0)
BAR, LEVEL, DOWN, SPOTS = "upright bar", "level bar", "triangle down", "two round spots"
THICK = 0.0018                                  # of a flow bar
LINE = 0.0004                                   # of a frame
MARKS = {BAR: "BAR", LEVEL: "LEVEL", DOWN: "DOWN", SPOTS: "SPOTS"}
GLOW = "LEGEND"                                 # what a lamp of its own lights: a word or mark of a button or light


def legend(upper="", lower="", colour=WHITE, above=AMBER, boxed=True):
    """The usual two words of a button: a fault above, the state in a frame below."""
    rows = [(upper, above, 3.4, 2.4)] if upper else []
    if lower:
        rows.append((lower, colour, -3.4 if upper else 0.0, 2.4 if upper else 2.6, {"boxed": boxed}))
    return rows


def flow(way):
    """An upright white flow bar and the word OFF written downwards in its frame, at the right of it or at the left."""
    return [(BAR, WHITE, 0, 11, {"aside": -3.0 * way}), ("O\nF\nF", WHITE, 0, 2.2, {"aside": 3.0 * way, "boxed": True})]


def crossing(colour, across=(0, 3.4), upright=(0, -3.4)):
    """Two flow bars, of which one is lit: the level one and the upright one, each at (aside, up)."""
    return [(LEVEL, colour, across[1], 9, {"aside": across[0]}), (BAR, colour, upright[1], 5.5, {"aside": upright[0]})]


def downwards(word):
    """A word with its letters one below the other."""
    return "\n".join(word)


def in_one_line(text):
    """The words as somebody says them."""
    lines = text.split("\n")
    return ("" if max(map(len, lines)) == 1 else " ").join(lines)


def word_of(text):
    """A word as the end of an object's name: capitals, digits and _."""
    return MARKS.get(text) or re.sub(r"[^A-Z0-9]+", "_", in_one_line(text).upper()).strip("_")


def written(board, u, v, row, default):
    """The control's name beside it."""
    label = row.get("label", "")
    if label:
        du, dv = row.get("at", default)
        board.text(label, u + du * MM, v + dv * MM, row.get("size", 2.8) * MM, upright=row.get("upright", 0.0))


def proof(row):
    """Whether a row's words and positions are proven, and by which page or why not."""
    note = row.get("note", "AOM 2, PDF page %s" % row["page"] if "page" in row else "")
    return {"sure": row.get("sure", True), **({"note": note} if note else {})}


def mark(name, points, faces, frame, into, colour, parent=None):
    """A lit shape on a panel. It borrows its light from the middle of a letter I in the sheet of the lettering, so
    that it shines like the words: `points` are (across, up) in metres on the frame."""
    corners = [frame.at(x, y, decals.LIFT) for x, y in points]
    if parent:
        back = Matrix(parent.matrix_basis).inverted()
        corners = [back @ corner for corner in corners]
    wide, high = (max(abs(point[i]) for point in points) or 1.0 for i in (0, 1))
    spots = [(0.5 + 0.02 * x / wide, 0.5 + 0.10 * y / high) for x, y in points]
    made = kit.mesh(name, corners, faces, "DECAL_COCKPIT", into, parent, uv=[spots[i] for face in faces for i in face],
                    sharp=180)
    made["label"] = json.dumps({"text": "I", "height": 0.004, "size": (0.0060, 0.0072), "colour": colour,
                                "style": "lit"})
    made["detail"], made["glow"] = 2, GLOW
    return made


def frame_shape(wide, high):
    """The points and faces of a thin frame."""
    points = rect(wide, high) + rect(wide - 2 * LINE, high - 2 * LINE)
    return points, [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)]


def shape(text, size):
    """The points and faces of a flow bar, of the triangle or of the two spots, `size` metres long."""
    if text == SPOTS:
        dot, off = circle(0.0008, 10), size / 2 - 0.0008
        return [(x + way * off, y) for way in (-1, 1) for x, y in dot], [tuple(range(10)), tuple(range(10, 20))]
    if text == DOWN:
        half = size / math.sqrt(3)
        return [(0, -size / 2), (half, size / 2), (-half, size / 2)], [(0, 1, 2)]
    return rect(*((THICK, size) if text == BAR else (size, THICK))), [(0, 1, 2, 3)]


def lay_in(board, name, thing, u, v, high, rows):
    """Makes the words and marks on the face of a button or light, `high` over the panel. Gives {object, text} each."""
    names, lamp = [], None
    for text, colour, up, tall, *more in rows:
        extra = more[0] if more else {}
        x, y, tall = u + extra.get("aside", 0) * MM, v + up * MM, tall * MM
        word = "PANELS_LEGEND_%s_%s" % (name, word_of(text))
        spot = board.frame.moved(x, y, high)
        if text in MARKS:
            made = mark(word, *shape(text, tall), spot, board.into, colour, thing)
        else:
            made = board.text(text, x, y, tall, high, thing, word, "lit", colour, glow=GLOW)
        parts = [made]
        if extra.get("boxed"):
            lines = text.split("\n")
            size = (tall * (0.85 * max(map(len, lines)) + 0.9), tall * (1.45 * len(lines) + 0.45))
            parts.append(mark(word + "_BOX", *frame_shape(*size), spot, board.into, colour, thing))
        lamp = lamp if extra.get("joined") else made
        for part in parts:
            if part is not lamp:            # a word's own axes are the button's, so its place there stays the same
                part.parent = lamp
        names.append({"object": lamp.name, "text": in_one_line(text)})
    return names
