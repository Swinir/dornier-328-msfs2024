"""Builds all panels, instruments, switches and levers of the cockpit into the collection `panels`.

Run as a script it also writes the list of controls, prints what is wrong with the meshes and saves the part.
"""
import json
import pathlib
import sys

import bpy

REPO = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO / "tools"))
from blender import kit, look  # noqa: E402
from blender.panels import (aft, board, breakers, ceiling, glareshield, hand_pump, housings,  # noqa: E402
                            levers, main_panel, marks, overhead, places, radios, rear)

OUT = REPO / ".local" / "parts" / "panels"


def build():
    """Every panel, in the aircraft's axes."""
    into = kit.collection("panels")
    board.CONTROLS.clear()
    for part in (main_panel, glareshield, radios, levers, marks, aft, hand_pump, housings, overhead, ceiling, breakers,
                 rear):
        part.build(into)
    into["controls"] = json.dumps(board.CONTROLS)
    return into


if __name__ == "__main__":
    for thing in list(bpy.data.objects):                    # the cube, lamp and camera of an empty file
        bpy.data.objects.remove(thing)
    made = [thing for thing in build().all_objects if thing.type == "MESH"]
    wrong, triangles = look.problems(made)
    print("\n".join(wrong) or "no problems", "\n%d objects, %d triangles, %d controls and lights" % (
        len(made), triangles, len(board.CONTROLS)))
    OUT.mkdir(parents=True, exist_ok=True)
    board.save(OUT / "controls.json")
    places.write_layout(OUT / "layout.json")
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "panels.blend"))
