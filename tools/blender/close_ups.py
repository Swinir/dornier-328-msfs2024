"""Close-up pictures of the finished cockpit from fixed places, to compare one state of the model with another.

  blender -b --factory-startup --python-exit-code 1 -t 12 -P tools/blender/close_ups.py -- FOLDER [views]
                                                          [--textures FOLDER] [--scene FILE] [--samples 48] [--scale 1]
                                                          [--pose CLIP=PERCENT ...]

It opens the scene that build_aircraft.py saved (.local/parts/aircraft.blend) and gives its materials the drawn
pictures. Views are names of VIEWS, or the first letters of some; all of them without any. The light is Blender's, not
the sim's: a sun from ahead on the left and a plain sky, or for `night` only the lit letters and a weak dome light.
"""
import argparse
import ctypes
import pathlib
import sys

import bpy
from mathutils import Vector

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from blender import kit, look  # noqa: E402
from blender.textures import pictures, preview  # noqa: E402

# open: only the panels under the bare sky, for what the glass mirrors; feet: as by day, for an eye used to the dark
DAY, NIGHT, OPEN, FEET = "day", "night", "open", "feet"
VIEWS = {  # name: (the eye, what it looks at, millimetres of the lens, light)
    "01_pilot": ((-0.455, -2.62, 0.30), (-0.20, -1.60, -0.06), 17, DAY),
    "02_door": ((0.0, -3.25, 0.42), (0.0, -1.80, -0.12), 17, DAY),
    "03_glareshield_end": ((-0.47, -2.32, 0.21), (-0.74, -1.93, 0.06), 32, DAY),
    "04_window_post": ((-0.40, -2.52, 0.30), (-0.66, -2.25, 0.27), 32, DAY),
    "05_side_sill": ((-0.62, -2.72, 0.22), (-0.98, -2.33, 0.02), 32, DAY),
    "06_side_wall": ((-0.52, -2.42, 0.00), (-0.95, -2.00, -0.17), 28, DAY),
    "07_yoke": ((-0.464, -2.47, 0.10), (-0.464, -2.07, -0.075), 32, DAY),
    "08_yoke_horn": ((-0.50, -2.33, 0.13), (-0.585, -2.08, 0.02), 45, DAY),
    "09_yoke_side": ((-0.13, -2.33, 0.02), (-0.42, -2.05, -0.12), 40, DAY),
    "10_levers": ((-0.10, -2.72, -0.06), (0.0, -2.30, -0.30), 34, DAY),
    "11_lever_heads": ((0.16, -2.55, -0.13), (-0.03, -2.27, -0.27), 45, DAY),
    "12_flaps_brake": ((0.02, -2.62, -0.12), (0.11, -2.36, -0.30), 45, DAY),
    "13_displays_sky": ((-0.40, -2.35, 0.12), (-0.33, -1.80, -0.10), 34, OPEN),
    "14_displays": ((-0.30, -2.40, 0.20), (-0.30, -1.80, -0.09), 34, DAY),
    "15_seat": ((-0.03, -2.28, 0.05), (-0.46, -2.62, -0.36), 26, DAY),
    "16_seat_belt": ((-0.33, -2.28, -0.20), (-0.41, -2.49, -0.47), 34, DAY),
    "17_seat_back": ((-0.18, -2.98, 0.20), (-0.45, -2.76, -0.12), 28, DAY),
    "18_lamp_and_air": ((-0.66, -2.12, -0.13), (-0.90, -1.84, -0.32), 40, DAY),
    "19_tiller": ((-0.62, -2.52, -0.05), (-0.90, -2.20, -0.26), 34, DAY),
    "20_breakers": ((-0.66, -2.66, -0.12), (-1.03, -2.75, -0.28), 30, DAY),
    "21_card": ((-0.52, -2.42, 0.30), (-0.655, -2.27, 0.29), 40, DAY),
    "22_pedals": ((-0.50, -1.98, -0.42), (-0.52, -1.47, -0.72), 26, FEET),
    "23_floor": ((-0.66, -2.12, -0.36), (-0.60, -1.72, -1.02), 20, FEET),
    "24_right_side": ((0.42, -2.62, 0.26), (0.86, -1.98, -0.05), 26, DAY),
    "25_right_console": ((0.58, -2.62, -0.02), (0.93, -2.25, -0.33), 28, DAY),
    "26_rear_wall": ((-0.05, -2.45, 0.28), (0.0, -3.50, 0.02), 20, DAY),
    "27_rear_left": ((0.10, -2.75, 0.10), (-0.72, -3.20, -0.12), 26, DAY),
    "28_rear_right": ((-0.10, -2.75, 0.10), (0.72, -3.20, -0.12), 26, DAY),
    "29_overhead": ((-0.15, -2.45, 0.22), (0.0, -2.20, 0.52), 28, DAY),
    "30_ceiling": ((0.0, -2.35, 0.20), (0.0, -2.95, 0.72), 22, DAY),
    "31_rear_breakers": ((0.42, -2.78, 0.27), (0.475, -3.03, 0.150), 18, DAY),
    "32_arm_rest": ((0.07, -2.70, 0.22), (-0.183, -2.90, -0.12), 34, DAY),
    "33_arm_rest_side": ((-0.02, -2.50, -0.02), (-0.183, -2.78, -0.30), 34, DAY),
    "34_flap_lever": ((0.10, -2.56, -0.16), (0.113, -2.34, -0.33), 45, DAY),
    "35_post_foot": ((-0.47, -2.52, 0.24), (-0.74, -2.13, 0.13), 45, DAY),
    "36_side_seal": ((-0.60, -2.62, 0.20), (-1.00, -2.42, 0.06), 45, DAY),
    "37_back_seam": ((-0.80, -2.52, 0.10), (-0.62, -2.72, -0.14), 40, DAY),
    "38_pocket": ((-0.20, -3.05, 0.05), (-0.45, -2.86, -0.26), 34, DAY),
    "39_hand_pump": ((0.0, -2.95, -0.08), (0.0, -2.72, -0.42), 32, DAY),
    "40_night_pilot": ((-0.455, -2.62, 0.30), (-0.20, -1.60, -0.06), 17, NIGHT),
    "41_night_levers": ((-0.10, -2.72, -0.06), (0.0, -2.30, -0.30), 34, NIGHT),
    "42_night_side": ((-0.52, -2.55, 0.05), (-0.95, -2.10, -0.17), 28, NIGHT),
    "43_night_breakers": ((-0.66, -2.66, -0.12), (-1.03, -2.75, -0.28), 30, NIGHT),
    "44_night_breakers_foot": ((-0.66, -2.62, -0.22), (-1.03, -2.75, -0.42), 34, NIGHT),
}


def node(tree, kind):
    return next(one for one in tree.nodes if one.type == kind)


def light(kind):
    """Sun, sky and lamps of one kind of light."""
    world, sun = look.scene(16, 16), bpy.data.objects["look_sun"]
    tree = world.world.node_tree
    if "sky ramp" not in tree.nodes:
        places, height = tree.nodes.new("ShaderNodeTexCoord"), tree.nodes.new("ShaderNodeSeparateXYZ")
        ramp = tree.nodes.new("ShaderNodeValToRGB")
        ramp.name = "sky ramp"
        marks = ramp.color_ramp.elements
        marks[0].position, marks[0].color = 0.0, (0.16, 0.15, 0.13, 1)
        marks[1].position, marks[1].color = 1.0, (0.20, 0.38, 0.80, 1)
        for place, colour in ((0.49, (0.22, 0.21, 0.18, 1)), (0.51, (0.85, 0.92, 1.0, 1)),
                              (0.65, (0.45, 0.63, 0.95, 1))):
            marks.new(place).color = colour
        half = tree.nodes.new("ShaderNodeMapRange")
        half.inputs["From Min"].default_value = -1.0
        for one, other in ((places.outputs["Generated"], height.inputs[0]), (height.outputs[2], half.inputs[0]),
                           (half.outputs[0], ramp.inputs[0]), (ramp.outputs[0], node(tree, "BACKGROUND").inputs[0])):
            tree.links.new(one, other)
        dome = bpy.data.objects.new("dome", bpy.data.lights.new("dome", "AREA"))
        dome.data.size, dome.data.color, dome.location = 0.12, (1.0, 0.78, 0.55), (0.0, -2.95, 0.74)
        fill = bpy.data.objects.new("fill", bpy.data.lights.new("fill", "AREA"))    # the sim's light from all sides
        fill.data.size, fill.data.color, fill.location = 1.2, (1.0, 0.97, 0.93), (0.0, -3.05, 0.60)
        fill.rotation_euler = Vector((0, -1, 0.45)).to_track_quat("Z", "Y").to_euler()
        for lamp in (dome, fill):
            world.collection.objects.link(lamp)
    dark = kind == NIGHT
    node(tree, "BACKGROUND").inputs[1].default_value = 0.002 if dark else 1.6
    sun.data.energy, sun.data.angle = 0.0 if dark else 6.0, 0.01
    sun.rotation_euler = Vector((-0.42, 0.62, 0.62)).to_track_quat("Z", "Y").to_euler()
    bpy.data.objects["dome"].data.energy = 3.5 if dark else 0.0
    bpy.data.objects["fill"].data.energy = 0.0 if dark else 16.0
    world.cycles.max_bounces, world.cycles.use_adaptive_sampling, world.cycles.adaptive_threshold = 5, True, 0.05
    world.view_settings.view_transform = "AgX"
    world.view_settings.look = "AgX - Medium High Contrast"
    world.view_settings.exposure = {NIGHT: 0.9, OPEN: 0.0, DAY: 1.1, FEET: 3.6}[kind]
    for name in ("cockpit", "seats", "body", "cabin"):
        if name in bpy.data.collections:
            bpy.data.collections[name].hide_render = kind == OPEN
    for material in bpy.data.materials:
        if material.use_nodes and any(one.type == "TEX_IMAGE" and one.image and "EMIS" in one.image.name
                                      for one in material.node_tree.nodes):
            node(material.node_tree, "BSDF_PRINCIPLED").inputs["Emission Strength"].default_value = 1.6 if dark else 0.6


def clear():
    """The panes let nearly all light through, as in the sim, and what nobody sees is not drawn."""
    for name in ("WINDSCREEN", "CABIN_WINDOW"):
        if name in bpy.data.materials:
            shader = node(bpy.data.materials[name].node_tree, "BSDF_PRINCIPLED")
            shader.inputs["Alpha"].default_value = 0.03
    for thing in bpy.data.objects:
        if thing.type == "MESH" and any(slot.name in ("WINDSCREEN", "CABIN_WINDOW") for slot in thing.material_slots):
            thing.visible_shadow = False


def calm():
    """Lets other programs go first: the simulator may be running."""
    if sys.platform == "win32":
        kernel = ctypes.windll.kernel32
        kernel.GetCurrentProcess.restype = ctypes.c_void_p
        kernel.SetPriorityClass(ctypes.c_void_p(kernel.GetCurrentProcess()), 0x40)


def main(args):
    reader = argparse.ArgumentParser(prog="close_ups.py")
    reader.add_argument("folder", type=pathlib.Path)
    reader.add_argument("views", nargs="*")
    reader.add_argument("--textures", type=pathlib.Path, default=pictures.FOLDER)
    reader.add_argument("--scene", type=pathlib.Path, default=ROOT / ".local" / "parts" / "aircraft.blend")
    reader.add_argument("--samples", type=int, default=48)
    reader.add_argument("--scale", type=float, default=1.0)
    reader.add_argument("--pose", nargs="*", default=[], help="CLIP=PERCENT: arm rests down, a cover open")
    asked = reader.parse_args(args)
    calm()
    bpy.ops.wm.open_mainfile(filepath=str(asked.scene.resolve()))
    pictures.folder = asked.textures.resolve()
    preview.dress()
    clear()
    kit.pose({clip: float(percent) for clip, percent in (one.split("=") for one in asked.pose)})
    folder = asked.folder.resolve()
    folder.mkdir(parents=True, exist_ok=True)
    bpy.context.scene.render.use_persistent_data = True
    wanted = [name for name in VIEWS if not asked.views or name.startswith(tuple(asked.views))]
    for name in sorted(wanted, key=lambda one: VIEWS[one][3]):
        eye, target, lens, kind = VIEWS[name]
        light(kind)
        look.shot(folder / (name + ".png"), eye, target, round(1280 * asked.scale), round(800 * asked.scale), lens,
                  asked.samples)
        print("drawn", name, flush=True)


if __name__ == "__main__":
    main(sys.argv[sys.argv.index("--") + 1:])
