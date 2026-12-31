"""Builds the cabin: `build()` makes everything in the collection "cabin". Run as a script it also checks the meshes and
saves .local/parts/cabin/cabin.blend."""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "tools"))
import bpy  # noqa: E402

from blender import kit, look  # noqa: E402
from blender.cabin import (emergency, ends, entrance, floor, galley, hold, lavatory, lining, overhead, seats,  # noqa: E402
                           signs)


def build():
    """The whole cabin in place on the aircraft."""
    into = kit.collection("cabin")
    for part in (lining, floor, overhead, seats, entrance, ends, galley, lavatory, signs, emergency, hold):
        part.build(into)
    return into


if __name__ == "__main__":
    for thing in list(bpy.data.objects):
        bpy.data.objects.remove(thing)
    made = [thing for thing in build().all_objects if thing.type == "MESH"]
    wrong, count = look.problems(made)
    print("\n".join(wrong) or "no problems", "\n%d objects, %d triangles, %d seats" % (len(made), count, seats.count()))
    target = ROOT / ".local" / "parts" / "cabin" / "cabin.blend"
    target.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(target))
