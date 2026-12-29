"""The body's painted skin with real holes for the windscreen, the cabin windows, the doors and the wheels."""
from blender import paint
from blender.body import grid, openings, ports, sheets, wheels


def holes():
    """Every opening of the skin as a flat outline, by name."""
    made = {"DOOR_" + name: openings.door(name) for name in openings.DOORS}
    for side, letter in ((-1, "L"), (1, "R")):
        for name in ("FRONT", "SIDE"):
            made["PANE_%s_%s" % (name, letter)] = openings.pane(name, side)
        for i, middle in enumerate(openings.WINDOWS_LEFT if side < 0 else openings.WINDOWS_RIGHT):
            made["WINDOW_%d_%s" % (i + 1, letter)] = openings.window(middle, side)
    return {name: grid.flat(outline) for name, outline in made.items()} | ports.outlines() \
        | wheels.outlines()


def build(into, cuts):
    """The skin in two objects, cut where the livery sheet is cut, and the glass of the tail light as its tip.
    `cuts` are flat outlines to leave out."""
    faces = grid.net(grid.columns(), grid.rows(), cuts)
    middle = [sum(place[0] for place in face) / len(face) for face in faces]
    tip = [face for face, back in zip(faces, middle) if back > grid.LAMP]
    front = [face for face, back in zip(faces, middle) if back < paint.HALF]
    rear = [face for face, back in zip(faces, middle) if paint.HALF <= back < grid.LAMP]
    return [sheets.lay("BODY_SKIN_FRONT", front, "PAINT_BODY", into),
            sheets.lay("BODY_SKIN_REAR", rear, "PAINT_BODY", into),
            sheets.lay("BODY_TAIL_LAMP_GLASS", tip, "LAMP_GLASS", into)]
