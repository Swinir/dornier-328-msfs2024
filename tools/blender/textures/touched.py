"""One sheet for all that the pilots hold: yokes, columns, tiller, levers, buckles. Each spot of these things has a
place of its own on it, so that its wear, its rounded edges and the dirt in its corners are where they belong, and no
pattern shows a seam: the patterns are drawn in space, not on the sheet (touched_look.py).

make() may run again on the same scene: what each face was painted with is remembered in the mesh.
"""
import math
import re
import time

import bpy
import numpy as np

from blender.textures import noise, touched_look
from blender.textures.atlas import nearest
from blender.textures.touched_faces import NAME, SHIFT, gather, hand_back, wanted

SIZE = 4096
AFAR, COARSER = re.compile(r"COLUMN|PEDAL"), 0.5      # things farther from the eye, and their share of pixels
ROUND = 0.0009       # metres: the radius that the sheet gives to edges which the mesh leaves sharp
WEAR = 0.0022        # and that of the band along them which hands rub


class Table:
    """A scene of its own with that mesh, unrolled, to bake from."""

    def __init__(self, mesh, coarse):
        self.before = bpy.context.window.scene
        self.scene = bpy.data.scenes.new("touched")
        self.scene.world = bpy.data.worlds.new("touched")
        self.scene.render.engine = "CYCLES"
        self.scene.cycles.use_adaptive_sampling = self.scene.cycles.use_denoising = False
        bpy.context.window.scene = self.scene
        self.mesh, self.thing = mesh, bpy.data.objects.new("touched", mesh)
        self.scene.collection.objects.link(self.thing)
        self.scene.view_layers[0].objects.active = self.thing
        self.thing.select_set(True)
        mesh.uv_layers.new(name="UV1")
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=5.0 / SIZE, margin_method="ADD",
                                 area_weight=0.6)
        bpy.ops.object.mode_set(mode="OBJECT")
        self.coarse = coarse
        self.shrink(coarse)
        self.material = bpy.data.materials.new("touched")
        self.material.use_nodes = True
        mesh.materials.append(self.material)
        self.tree = self.material.node_tree
        self.shader = next(node for node in self.tree.nodes if node.type == "BSDF_PRINCIPLED")
        self.shader.inputs["Emission Strength"].default_value = 1.0
        self.picture = self.tree.nodes.new("ShaderNodeTexImage")
        self.tree.nodes.active = self.picture

    def shrink(self, coarse):
        """Gives the pieces of what stands farther off fewer pixels, for the good of all others."""
        layer = self.mesh.uv_layers["UV1"].data
        places = np.empty(len(layer) * 2, np.float32)
        layer.foreach_get("uv", places)
        layer.foreach_set("uv", np.where(coarse.repeat(2), places * COARSER, places))
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.select_all(action="SELECT")
        bpy.ops.uv.pack_islands(margin=5.0 / SIZE, margin_method="ADD", rotate=True, scale=True)
        bpy.ops.object.mode_set(mode="OBJECT")

    def pixel(self):
        """Metres that one pixel of the sheet is wide on the parts that are near to the eye."""
        places = np.empty(len(self.mesh.loops) * 2, np.float32)
        self.mesh.uv_layers["UV1"].data.foreach_get("uv", places)
        self.mesh.calc_loop_triangles()
        corners = np.array([one.loops for one in self.mesh.loop_triangles])
        near = ~self.coarse[corners[:, 0]]
        a, b, c = (places.reshape(-1, 2)[corners[:, i]] for i in range(3))
        flat = np.abs((b - a)[:, 0] * (c - a)[:, 1] - (b - a)[:, 1] * (c - a)[:, 0])[near].sum() / 2
        true = sum(one.area for one, good in zip(self.mesh.loop_triangles, near) if good)
        print("touched: %.2f square metres near to the eye, %.1f pixels a centimetre" %
              (true, 0.01 * SIZE * math.sqrt(flat / true)), flush=True)
        return math.sqrt(true / flat) / SIZE

    def bevel(self, radius):
        """The way out that a rounded edge would have."""
        node = self.tree.nodes.new("ShaderNodeBevel")
        node.samples, node.inputs["Radius"].default_value = 8, radius
        return node

    def attribute(self, name):
        node = self.tree.nodes.new("ShaderNodeAttribute")
        node.attribute_name = name
        return node.outputs["Vector"]

    def bake(self, kind, samples, shine=None, reach=0.03):
        """One pass as rows from the top, four numbers a pixel; the last is 1 where there is a face."""
        image = bpy.data.images.new("touched", SIZE, SIZE, alpha=True, float_buffer=True)
        image.colorspace_settings.name, image.generated_color = "Non-Color", (0, 0, 0, 0)
        self.picture.image = image
        if shine:
            self.tree.links.new(shine, self.shader.inputs["Emission Color"])
        self.scene.cycles.samples = samples
        self.scene.world.light_settings.distance = reach
        started = time.time()
        bpy.ops.object.bake(type=kind, margin=0, use_clear=False, **({"normal_space": "TANGENT"} if kind == "NORMAL"
                                                                     else {}))
        print("touched: %s baked in %.0f s" % (kind, time.time() - started), flush=True)
        pixels = np.empty(SIZE * SIZE * 4, np.float32)
        image.pixels.foreach_get(pixels)
        bpy.data.images.remove(image)
        return pixels.reshape(SIZE, SIZE, 4)[::-1].copy()

    def edges(self):
        """How much a rounded edge would turn the surface here: 0 on what is flat."""
        rounded, plain = self.bevel(WEAR), self.tree.nodes.new("ShaderNodeNewGeometry")
        both = self.tree.nodes.new("ShaderNodeVectorMath")
        both.operation = "DOT_PRODUCT"
        self.tree.links.new(rounded.outputs[0], both.inputs[0])
        self.tree.links.new(plain.outputs["Normal"], both.inputs[1])
        return both.outputs["Value"]

    def close(self):
        bpy.context.window.scene = self.before
        world = self.scene.world
        places = np.empty(len(self.mesh.loops) * 2, np.float32)
        self.mesh.uv_layers["UV1"].data.foreach_get("uv", places)
        bpy.data.objects.remove(self.thing)
        bpy.data.meshes.remove(self.mesh)
        bpy.data.materials.remove(self.material)
        bpy.data.scenes.remove(self.scene)
        bpy.data.worlds.remove(world)
        return places.reshape(-1, 2)


def calm(field, known, pixels=1.1):
    """A baked field without the grain of its few samples; what is not painted does not mix in."""
    weight = known.astype(np.float32)
    return noise.soften(field[..., 0] * weight, pixels) / np.maximum(noise.soften(weight, pixels), 1e-3)


def make():
    """Draws the sheet and gives the paths of its pictures."""
    things = sorted((thing for thing in bpy.data.objects if wanted(thing)), key=lambda one: one.name, reverse=True)
    things = list({thing.data.name: thing for thing in things}.values())[::-1]      # a shared mesh lies there once
    if not things:
        return []
    mesh, origin, paints = gather(things)
    coarse = np.array([bool(AFAR.search(thing.name)) for thing in things])[origin[:, 0]]
    table = Table(mesh, coarse)
    pixel = table.pixel()
    place = table.bake("EMIT", 1, table.attribute("local"))
    marks = table.bake("EMIT", 1, table.attribute("marks"))
    known = marks[..., 3] > 0
    edge, shade = (calm(one, known) for one in (table.bake("EMIT", 4, table.edges()), table.bake("AO", 16)))
    table.tree.links.new(table.bevel(ROUND).outputs[0], table.shader.inputs["Normal"])
    bent = table.bake("NORMAL", 6)
    hand_back(things, origin, table.close())
    look = touched_look.Look(place[known][:, :3] - SHIFT, np.rint(marks[known][:, :2]).astype(int),
                             1 - np.clip(edge[known], 0, 1), shade[known], bent[known][:, :3] * 2 - 1,
                             [thing.name for thing in things], paints, known, pixel)
    return look.write(NAME, nearest(known, 10))
