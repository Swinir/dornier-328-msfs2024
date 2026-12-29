"""Both engine nacelles in place: skin with its gaps and openings, inlet, exhaust, and the small parts on them.

    NACELLE_SKIN_L/R      the painted skin, the front face, the inlet, the exhaust pipe
    NACELLE_FITTINGS_L/R  latches and drains; NACELLE_HOOD_L the hooded outlet (details.py)
    NACELLE_..._L/R       fastener rows, seams and labels (marks.py)

Their origin is where the axes of the propeller's blades meet. They run 30 to 50 mm into the wing.
"""
import pathlib
import sys

import bpy
import numpy as np

TOOLS = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(TOOLS))
from blender import kit, look  # noqa: E402
from blender.nacelle import cowl, details, exhaust, front, holes, marks, openings, shape  # noqa: E402
from blender.nacelle.solid import Solid, livery  # noqa: E402


def outside(side, way):
    """The skin of one nacelle with everything that is one piece with it."""
    skin = cowl.Skin()
    holes.cut(skin, openings.on_side(side, True) + openings.under(), side)
    holes.cut(skin, openings.on_side(side, False), -side)
    skin.build()
    solid = Solid()
    points, normals = skin.solid()
    solid.add(points)
    for corners, slot, outer in zip(skin.faces, skin.slots, skin.outer):
        turns = np.array([skin.corners[corner][1] for corner in corners])
        left = np.median(turns) > np.pi
        uv = []
        for corner, turn in zip(corners, turns):
            aft = skin.corners[corner][0]
            turn = min(turn - 2 * np.pi, -1e-9) if left else turn    # the top belongs to both sides
            turn = turn + 2 * np.pi if turn < -np.pi - 0.01 else turn
            uv.append(livery(side, aft, way(aft, turn)))
        if outer:
            solid.normals[len(solid.faces)] = normals[list(corners)]
        solid.face(corners, slot, uv if slot == cowl.PAINT else None)
    front.nose(solid, skin, points, side, way)
    front.inlet(solid, skin, points, side, way)
    exhaust.pipe(solid)
    exhaust.roof(solid, side, way)
    exhaust.wall(solid, skin, points)
    return solid


def build():
    into, way, made = kit.collection("nacelle"), cowl.girth(), []
    for side, letter in ((-1, "L"), (1, "R")):
        skin = outside(side, way).make("NACELLE_SKIN_" + letter, into, shape.place(side))
        parts = details.make(into, side, letter, way)
        bpy.context.view_layer.update()
        made += [skin, *parts, *marks.make(into, side, letter, skin, parts[1] if side < 0 else None)]
    return made


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    print("problems, triangles:", look.problems())
    folder = TOOLS.parent / ".local" / "parts" / "nacelle"
    folder.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(folder / "nacelle.blend"))


if __name__ == "__main__":
    main()
