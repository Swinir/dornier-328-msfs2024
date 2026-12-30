"""Both propellers in place on the aircraft: Hartzell HD-E6C-3B with six blades and a spinner.

Both turn clockwise seen from behind (photos 001 and 009), so the right one is not the left one's mirror image. The
simulator turns the propeller and makes its blur itself. It wants the whole propeller in one material, so PROP_L is the
spinner with its pivot at the hub, and the blades PROP_L_BLADE_1 to 6 hang on it, each with its pivot on its pitch axis.
A second, plain set (obj["fast"] = 1) serves at high speed; it is hidden in pictures.
"""
import json
import math
import pathlib
import sys

import bpy

TOOLS = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(TOOLS))
import datasheet  # noqa: E402
from blender import kit, look  # noqa: E402
from blender.propeller import blade, hub, sheet, spinner  # noqa: E402

# The distance between the shafts stands in the operating manual. Height and length of the spinner's tip come from the
# photos' solved cameras, which put the shafts 17 mm nearer to the middle. The blades stand 0.569 m
# behind it: photo 001.
SHAPE = json.loads((TOOLS.parent / "data" / "airframe-shape.json").read_text(encoding="utf-8"))
_, UP, BACK = SHAPE["points"]["spinner"]
SHAFT = datasheet.get("geometry.engine_axes_distance", "m") / 2


def middle(side):
    """Where the blades' axes meet: side is -1 for the left engine and 1 for the right one."""
    return side * SHAFT, -BACK - spinner.PROFILE[-1][0], UP


def body(fast):
    """The spinner and what is fixed to it: points, faces and texture places."""
    points, faces, uv = [], [], []

    def add(made, where):
        base = len(points)
        points.extend(made[0])
        faces.extend(tuple(base + corner for corner in face) for face in made[1])
        uv.extend(where(*place) for places in made[2] for place in places)
    dome = spinner.shell(*((2, 4, False) if fast else (6, 9, True)))
    add((dome.points, dome.faces, dome.places), lambda turn, ahead: sheet.on_spinner(turn + 0.5 / blade.BLADES, ahead))
    if not fast:
        for screw in hub.screws():
            add(screw, lambda across, up: sheet.in_box("screws", across, up))
        for black in (*hub.collars(), hub.cylinder(), hub.lining()):
            add(black, lambda across, up: sheet.in_box("cuff", across, up))
        add(hub.block(), lambda across, up: sheet.in_box("hub", across, up))
    add(hub.plate(12 if fast else 36), lambda across, up: sheet.in_box("plate", across, up))
    return points, faces, uv


def propeller(letter, into, fast=False):
    """One propeller, feathered as it stands when parked."""
    name = "PROP_%s%s" % (letter, "_FAST" if fast else "")
    points, faces, uv = body(fast)
    nose = kit.mesh(name, points, faces, "PROPELLER", into, at=middle(-1 if letter == "L" else 1), uv=uv)
    made = [nose]
    points, faces, places = blade.blade(*((blade.PLAIN, 3) if fast else (blade.FINE, 8)))
    uv = [sheet.on_blade(*place) for corners in places for place in corners]
    for number in range(blade.BLADES):
        one = kit.mesh("%s_BLADE_%d" % (name, number + 1), points, faces, "PROPELLER", into, nose, uv=uv, sharp=50)
        one.rotation_mode = "ZYX"
        one.rotation_euler = (0, math.tau * number / blade.BLADES, math.radians(blade.FEATHER))
        bpy.context.view_layer.update()
        kit.moves(one, "PROP_PITCH_" + letter, [(0, {"turn": ((0, 0, 1), blade.REVERSE - blade.FEATHER)}),
                                                (100, {"turn": ((0, 0, 1), 0)})])
        made.append(one)
    for one in made:
        if fast:
            one["fast"] = 1
            one.hide_render = True
    return made


def build():
    into = kit.collection("propeller")
    return [one for fast in (False, True) for letter in "LR" for one in propeller(letter, into, fast)]


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    made = build()
    print("problems, triangles:", look.problems(made))
    print("one side:", look.problems(made[:7])[1], "at high speed:", look.problems(made[14:21])[1])
    folder = TOOLS.parent / ".local" / "parts" / "propeller"
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "uv.json").write_text(json.dumps(sheet.describe(), indent=1), encoding="utf-8", newline="\n")
    bpy.ops.wm.save_as_mainfile(filepath=str(folder / "propeller.blend"))


if __name__ == "__main__":
    main()
