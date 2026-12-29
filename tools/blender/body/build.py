"""Builds the body: `build()` makes everything in the collection "body". Run as a script it also checks the meshes and
saves .local/parts/body/body.blend."""
import pathlib
import sys

REPO = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO / "tools"))
from blender import kit, look  # noqa: E402
from blender.body import (  # noqa: E402
    antennas, cabin, doors, ice_plates, marks, ports, probes, seams, skin, tail, trims,
    wheels, windows, windscreen, wing_root, wipers)


def build():
    """The whole body in place on the aircraft."""
    into = kit.collection("body")
    holes = skin.holes()
    skin.build(into, list(holes.values()))
    cabin.build(into, [outline for name, outline in holes.items() if name.startswith(("DOOR", "WINDOW"))])
    ports.build(into, holes)
    wheels.build(into, holes)
    windows.build(into)
    windscreen.build(into)
    wipers.build(into)
    for part in (wing_root, ice_plates, probes, antennas, tail, trims):
        part.build(into)
    doors.build(into)
    seams.build(into, holes)
    marks.build(into)
    return into


if __name__ == "__main__":
    import bpy
    for thing in list(bpy.data.objects):
        bpy.data.objects.remove(thing)
    made = [thing for thing in build().all_objects if thing.type == "MESH"]
    wrong, count = look.problems(made)
    print("\n".join(wrong) or "no problems", "\n%d objects, %d triangles" % (len(made), count))
    bpy.ops.wm.save_as_mainfile(filepath=str(REPO / ".local" / "parts" / "body" / "body.blend"))
