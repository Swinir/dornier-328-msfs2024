"""Builds the landing gear: both main legs, the nose leg, their doors and the wells they fold into.

Run as a script in Blender it also checks the meshes and saves them to .local/parts/gear/gear.blend.
"""
import pathlib
import sys

import bpy

REPO = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO / "tools"))
from blender import kit, look  # noqa: E402
from blender.gear import marks  # noqa: E402
from blender.gear.emit import emit  # noqa: E402
from blender.gear.main_leg import main_leg  # noqa: E402
from blender.gear.main_well import main_well  # noqa: E402
from blender.gear.nose_leg import nose_leg  # noqa: E402
from blender.gear.nose_well import nose_well  # noqa: E402
from blender.gear.openings import MainHole  # noqa: E402


def build():
    into, hole = kit.collection("gear"), MainHole()
    for side, tag in ((-1, "_L"), (1, "_R")):
        leg = main_leg(side, hole, into)
        emit(main_well(tag, hole), side, into)
        marks.main_marks(side, leg["body"].made, into)
        marks.main_door_marks(side, tag, leg["door lower"].made, hole, into)
    leg = nose_leg(into)
    emit(nose_well(), 1, into)
    marks.nose_marks(leg["body"].made, leg["collar"].made, into)
    for side, tag in ((-1, "_L"), (1, "_R")):
        marks.nose_door_marks(side, tag, leg["rear door" + tag], into)
    return into


if __name__ == "__main__":
    for thing in list(bpy.data.objects):
        bpy.data.objects.remove(thing)
    made = [thing for thing in build().all_objects if thing.type == "MESH"]
    wrong, triangles = look.problems(made)
    print("gear: %d objects, %d triangles, problems: %s" % (len(made), triangles, wrong or "none"))
    bpy.ops.wm.save_as_mainfile(filepath=str(REPO / ".local" / "parts" / "gear" / "gear.blend"))
