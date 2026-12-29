"""Makes the whole tail in Blender: build() for the aircraft's scene. As a script it also checks and saves it alone."""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "tools"))
from blender import kit, look  # noqa: E402
from blender.tail import details, elevator, fin, lights, rows, rudder, tailplane  # noqa: E402

OUT = ROOT / ".local" / "parts" / "tail"


def build():
    """Everything in the collection "tail"."""
    into = kit.collection("tail")
    fin.build(into)
    rudder.build(into)
    tailplane.build(into)
    elevator.build(into)
    details.build(into)
    lights.build(into)
    rows.build(into)
    return into


if __name__ == "__main__":
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    made = build()
    wrong, triangles = look.problems([thing for thing in made.all_objects if thing.type == "MESH"])
    print("\n".join(wrong) or "no problems")
    print("%d objects, %d triangles" % (len(made.all_objects), triangles))
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "tail.blend"), compress=True)
