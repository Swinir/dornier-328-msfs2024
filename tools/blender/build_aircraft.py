"""Builds the whole aircraft in Blender and writes the simulator's model files. Run from the repository's top:

  blender -b --factory-startup --python-exit-code 1 -P tools/blender/build_aircraft.py -- [parts] [--out FOLDER]
                                                                            [--keep] [--no-textures] [--install]

Parts are names of PARTS, all of them without any. A part whose script is missing or fails is reported and left out.
Saved are .local/parts/aircraft.blend and, into FOLDER (.local/parts/export/aircraft without one), what goes into the
aircraft's folder of the project: the parts' glTF files, their XML, the base model and the textures. Livery, labels and
baked shade are drawn anew each time, the others when they are missing or older than the scripts that draw them.
--keep opens the saved aircraft.blend instead of building the parts; a build of only some parts saves neither
it nor the list of controls in data/cockpit-controls.json.
--install then puts the result into a copy of the project, build/project/ (tools/model/install.py), unless something
failed or the checks find a fault.
"""
import argparse
import importlib
import json
import pathlib
import sys
import time
import traceback

import bpy

TOOLS = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(TOOLS))
from blender import look  # noqa: E402
from blender.export import parts, scene  # noqa: E402
from blender.export.looks import PANE_ALPHA  # noqa: E402
from blender.export.textures import SHADED, TEXTURES, file_name  # noqa: E402
from model import behaviours, control_list, controls, install, model_files, modular  # noqa: E402

LOCAL = TOOLS.parent / ".local" / "parts"
SCENE, OUT = LOCAL / "aircraft.blend", LOCAL / "export" / "aircraft"
PARTS = {"body": "Body", "wing": "Wing", "tail": "Tail", "nacelle": "Nacelle", "propeller": "Propeller",
         "gear": "Gear", "cockpit": "Cockpit", "seats": "Seats", "panels": "Panels", "cabin": "Cabin"}  # folder -> part


def build(names):
    """Runs the parts' scripts into the open scene; returns why each part that failed did."""
    failed = {}
    for name in names:
        started = time.time()
        try:
            importlib.import_module("blender.%s.build" % name).build()
            print("%-10s built in %.0f s" % (name, time.time() - started), flush=True)
        except Exception as error:  # one part's fault must not stop the others
            if isinstance(error, ModuleNotFoundError) and error.name == "blender." + name:
                print("%-10s has no script yet" % name)
                continue
            traceback.print_exc()
            failed[name] = "%s: %s" % (type(error).__name__, error)
    return failed


def draw_sheets(folder):
    """Draws the textures that need no scene, where they are missing or older than the scripts."""
    from blender.textures import make
    newest = max(file.stat().st_mtime for file in pathlib.Path(make.__file__).parent.glob("*.py"))

    def old(name):
        files = [folder / file_name(name, end) for end in TEXTURES[name]["maps"]]
        return any(not file.is_file() or file.stat().st_mtime < newest for file in files)
    names = [name for name in make.WANTED if old(name)]
    if names:
        make.main([*names, "--out", str(folder)])


def draw_textures(folder):
    """Draws all textures; those of the finished scene last. It also paints the panes' vertex colours, moves the labels'
    texture coordinates to their sheet and gives the shaded parts a second set. Returns the steps that failed
    and why."""
    from blender.textures import bake, edges, glass, labels, livery, pictures, touched
    pictures.folder = folder
    everything = [thing for name in PARTS.values() for thing in parts.things_of(name) if thing.type == "MESH"]
    for thing in everything:
        thing.hide_render = thing.hide_render or bool(scene.helper(thing.name))  # must not cast a shade
    edges.polish(everything)
    panes = [one for one in everything if any(slot.name in PANE_ALPHA for slot in one.material_slots)]
    steps = {"sheets": lambda: draw_sheets(folder), "panes": lambda: glass.shade_panes(panes),
             "livery": livery.make, "labels": labels.make, "touched": touched.make}
    failed = {}
    for sheet, users in SHADED.items():
        things = [one for part in users for one in parts.things_of(part) if one.type == "MESH"]
        if things:
            steps["shade of " + sheet] = lambda sheet=sheet, things=things: bake.to_texture(sheet, things)
    for name, step in steps.items():
        started = time.time()
        try:
            step()
            print("%-18s drawn in %.0f s" % (name, time.time() - started), flush=True)
        except Exception as error:  # the model can be written without its pictures
            traceback.print_exc()
            failed[name] = "%s: %s" % (type(error).__name__, error)
    return failed


def take_controls(keep):
    """The names of the controls that all parts' scripts have listed and that move: the lists are JSON in the parts'
    collections, so that the saved scene has them too. With `keep` they are copied into data/cockpit-controls.json."""
    lists = [bpy.data.collections[name].get("controls", "[]") for name in PARTS if name in bpy.data.collections]
    found = [control for one in lists for control in json.loads(one)]
    if found and keep:
        table = controls.load()
        table["controls"] = control_list.adopted(found, behaviours.load()["animations"])
        controls.TABLE.write_text(control_list.text(table), encoding="utf-8", newline="\n")
        print("controls taken:", len(table["controls"]))
    return {control["object"] for control in found if control["clip"]}


def main(args):
    reader = argparse.ArgumentParser(prog="build_aircraft.py")
    reader.add_argument("parts", nargs="*", help="of %s" % ", ".join(PARTS))
    reader.add_argument("--out", type=pathlib.Path, default=OUT)
    reader.add_argument("--keep", action="store_true")
    reader.add_argument("--no-textures", action="store_true")
    reader.add_argument("--install", action="store_true")
    asked = reader.parse_args(args)
    names, failed, textures = asked.parts or list(PARTS), {}, asked.out.resolve() / "common" / "texture"
    if asked.keep:
        bpy.ops.wm.open_mainfile(filepath=str(SCENE))
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        failed = build(names)
    if not asked.no_textures:
        failed |= draw_textures(textures)
    if not asked.no_textures if asked.keep else not asked.parts:
        SCENE.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(SCENE), compress=True)
    wrong, count = look.problems()
    print("%d triangles in the scene, %d problems%s" % (count, len(wrong), "".join("\n  " + one for one in wrong[:20])))
    clickable = take_controls(not asked.parts)
    for name in names:
        started = time.time()
        rows = parts.write(PARTS[name], asked.out, clickable)
        for file, triangles, vertices in rows:
            print("%-26s %8d triangles %8d vertices, from %5.1f %% of the screen" % (
                file, triangles, vertices, modular.height(vertices)))
        print("%-10s %s" % (name, "exported in %.0f s" % (time.time() - started) if rows else "NOTHING TO EXPORT"))
    modular.write(asked.out)
    for name, why in failed.items():
        print("FAILED %s: %s" % (name, why))
    for sentence in model_files.problems(asked.out):
        print("CHECK", sentence)
    if asked.install:
        if failed:
            raise ValueError("not installed: %s failed" % ", ".join(failed))
        print(install.told(install.install(asked.out, install.fresh_copy())))


if __name__ == "__main__":
    main(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
