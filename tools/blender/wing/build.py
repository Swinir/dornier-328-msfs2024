"""Builds the wing: collection `wing`. Run in Blender: -P tools/blender/wing/build.py"""
import pathlib
import sys

TOOLS = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(TOOLS))
import bpy  # noqa: E402

from blender import kit, look  # noqa: E402
from blender.wing import ailerons, box, details, flaps, lights, marks, spoilers, supports  # noqa: E402


def build():
    into = kit.collection("wing")
    for part in (box, supports, flaps, spoilers, ailerons, lights, details, marks):
        part.make(into)
    return into


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    made = [thing for thing in build().all_objects if thing.type == "MESH"]
    wrong, count = look.problems(made)
    print("%d objects, %d triangles" % (len(made), count), *wrong, sep="\n")
    where = TOOLS.parent / ".local" / "parts" / "wing" / "wing.blend"
    where.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(where))
