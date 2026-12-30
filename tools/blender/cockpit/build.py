"""Builds the cockpit's room in the collection "cockpit". Run as a script it also checks and saves it."""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "tools"))
import bpy  # noqa: E402

from blender import kit, look  # noqa: E402
from blender.cockpit import (bulkhead, cards, ceiling, column, compass, consoles, controls, dirt,  # noqa: E402
                             door, equipment, floor, helpers, jump_seat, lining, masks, pedals, places, posts, roof,
                             seats, tiller, walls)


def build():
    """Every part of the room."""
    into = kit.collection("cockpit")
    for part in (lining, walls, cards, posts, roof, ceiling, compass, consoles, tiller, masks, floor, pedals, column,
                 bulkhead, door, dirt, jump_seat, equipment, helpers):
        part.build(into)
    for side in places.SIDES:
        seats.build(into, side, (side * places.SEAT[0], places.SEAT[1], places.FLOOR))
    into["controls"] = json.dumps(controls.listed())
    return into


if __name__ == "__main__":
    for thing in list(bpy.data.objects):
        bpy.data.objects.remove(thing)
    made = [thing for thing in build().all_objects if thing.type == "MESH"]
    wrong, count = look.problems(made)
    print("\n".join(wrong) or "no problems", "\n%d objects, %d triangles" % (len(made), count))
    target = ROOT / ".local" / "parts" / "cockpit" / "cockpit.blend"
    target.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(target))
