"""Pictures and checks of what a script built, in Blender: plain views, views through a photo's solved camera, and
a list of what is wrong with the meshes."""
import json
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

from blender.kit import TOOLS
from blender.materials import MATERIALS


def scene(width, height, samples=32):
    """A plain daylight scene to draw in."""
    world = bpy.context.scene
    world.render.engine = "CYCLES"
    world.cycles.samples, world.cycles.use_denoising = samples, True
    world.render.resolution_x, world.render.resolution_y = width, height
    world.view_settings.view_transform = "Standard"
    if "look_sun" not in bpy.data.objects:
        sun = bpy.data.objects.new("look_sun", bpy.data.lights.new("look_sun", "SUN"))
        sun.data.energy, sun.data.angle = 3.0, 0.05
        sun.rotation_euler = (math.radians(40), math.radians(15), math.radians(-60))
        world.collection.objects.link(sun)
        world.world = world.world or bpy.data.worlds.new("sky")
        world.world.use_nodes = True
        back = next(node for node in world.world.node_tree.nodes if node.type == "BACKGROUND")
        back.inputs[0].default_value, back.inputs[1].default_value = (0.62, 0.70, 0.80, 1), 0.7
    return world


def camera(place, turn, lens):
    if "look_camera" not in bpy.data.objects:
        made = bpy.data.objects.new("look_camera", bpy.data.cameras.new("look_camera"))
        bpy.context.scene.collection.objects.link(made)
    eye = bpy.data.objects["look_camera"]
    eye.matrix_world = Matrix.Translation(place) @ turn.to_4x4()
    eye.data.lens, eye.data.sensor_width, eye.data.sensor_fit = lens, 36.0, "HORIZONTAL"
    eye.data.clip_start, eye.data.clip_end = 0.02, 2000
    bpy.context.scene.camera = eye
    return eye


def shot(path, eye, target, width=1400, height=900, lens=50, samples=32):
    """A picture from one place towards another."""
    scene(width, height, samples)
    camera(Vector(eye), (Vector(target) - Vector(eye)).to_track_quat("-Z", "Y").to_matrix(), lens)
    bpy.context.scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def through(photo, path, scale=1.0, samples=24, box=None):
    """A picture through the solved camera of a photo in data/airframe-shape.json, to lay over or beside that photo.
    `box` = (left, top, width, height) in the photo's pixels draws that part only, `scale` times as large."""
    data = json.loads((TOOLS.parent / "data" / "airframe-shape.json").read_text(encoding="utf-8"))["photos"][photo]
    width, height = data["size"]
    world, eye = scene(round(width * scale), round(height * scale), samples), data["camera"]
    right, down, ahead = (Vector((-row[0], -row[2], row[1])) for row in eye["turn"])
    left, up, back = eye["place"]
    camera(Vector((-left, -back, up)), Matrix((right, -down, -ahead)).transposed(), eye["zoom"] / width * 36.0)
    world.render.use_border = world.render.use_crop_to_border = box is not None
    if box:
        x, y, w, h = box
        world.render.border_min_x, world.render.border_max_x = x / width, (x + w) / width
        world.render.border_min_y, world.render.border_max_y = 1 - (y + h) / height, 1 - y / height
    world.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    world.render.use_border = False


def problems(things=None):
    """What is wrong with the meshes, and how many triangles there are."""
    wrong, count = [], 0
    for thing in things or [one for one in bpy.data.objects if one.type == "MESH"]:
        work = bmesh.new()
        work.from_mesh(thing.data)
        count += sum(len(face.verts) - 2 for face in work.faces)
        for what, number in (("loose points", sum(not v.link_faces for v in work.verts)),
                             ("edges with three or more faces", sum(len(e.link_faces) > 2 for e in work.edges)),
                             ("faces without area", sum(f.calc_area() < 1e-10 for f in work.faces))):
            if number:
                wrong.append("%s: %d %s" % (thing.name, number, what))
        work.free()
        wrong += ["%s: material %s is not in materials.py" % (thing.name, slot.name)
                  for slot in thing.material_slots if slot.name not in MATERIALS]
        if any(abs(scale - 1) > 1e-6 for scale in thing.scale):
            wrong.append("%s: its scale is not applied" % thing.name)
        if "UV1" not in thing.data.uv_layers:
            wrong.append("%s: no UV1" % thing.name)
    return wrong, count
