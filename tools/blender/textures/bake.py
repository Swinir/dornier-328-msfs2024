"""Bakes how much of the sky each spot of a part sees (ambient occlusion), for parts whose materials repeat.

The 2024 documentation gives every opaque material a grey "Occlusion (UV2)" picture with texture coordinates of its
own, so to_texture() is the way for the sim. It says nothing of occlusion in vertex colours for the standard material:
to_corners() is for pictures made in Blender, or for a material that is known to read them.
Both take objects of the open scene and let all other visible objects cast their shade. They bake one joined copy, so
the time hardly depends on the number of objects. Objects that share a mesh share its result: the first one counts.
"""
import bpy
import numpy as np

from blender.materials import MATERIALS
from blender.textures import noise, pictures
from blender.textures.atlas import nearest

CLEAR = ("glass", "windscreen", "decal", "light", "screen")


def solid(thing):
    """Whether an object is an opaque mesh that is drawn: glass and decals neither shade nor need shading."""
    kinds = [MATERIALS.get(slot.name.split(".")[0], ("tile",))[0] for slot in thing.material_slots]
    return (thing.type == "MESH" and not thing.hide_render and len(thing.data.polygons) > 0
            and any(kind not in CLEAR for kind in kinds))


class Studio:
    """A scene with one joined copy of the wanted objects and one of all others that shade them."""

    def __init__(self, things, samples, reach):
        self.things = list({one.data: one for one in reversed(things) if solid(one)}.values())[::-1]
        others = [one for one in bpy.context.scene.objects if solid(one) and one not in self.things]
        self.before = bpy.context.window.scene
        self.scene = bpy.data.scenes.new("studio")
        self.scene.world = bpy.data.worlds.new("studio")
        self.scene.world.light_settings.distance = reach
        self.scene.render.engine, self.scene.cycles.samples = "CYCLES", samples
        self.scene.cycles.use_adaptive_sampling = self.scene.cycles.use_denoising = False
        self.material = bpy.data.materials.new("studio")
        self.material.use_nodes = True
        bpy.context.window.scene = self.scene
        self.joined = [self._join(group) for group in (others, self.things) if group]
        self.thing = self.joined[-1]
        self.scene.view_layers[0].objects.active = self.thing
        for one in self.joined:
            one.select_set(one is self.thing)

    def _join(self, things):
        copies, count = [], 0
        for thing in things:
            copy = bpy.data.objects.new("studio", thing.data.copy())
            copy.matrix_world = thing.matrix_world
            data = copy.data
            data.materials.clear()
            data.materials.append(self.material)
            data.polygons.foreach_set("material_index", np.zeros(len(data.polygons), np.int32))
            for layer in [*data.uv_layers, *data.color_attributes]:
                data.attributes.remove(data.attributes[layer.name])
            origin = data.attributes.new("origin", "INT", "CORNER")
            origin.data.foreach_set("value", np.arange(count, count + len(data.loops), dtype=np.int32))
            count += len(data.loops)
            self.scene.collection.objects.link(copy)
            copies.append(copy)
        meshes = [copy.data for copy in copies]
        with bpy.context.temp_override(active_object=copies[0], selected_editable_objects=copies):
            bpy.ops.object.join()
        for data in meshes[1:]:
            bpy.data.meshes.remove(data)
        return copies[0]

    def hand_back(self, values):
        """Yields each wanted mesh with its share of `values`, one row for each corner of the joined copy."""
        origin = np.empty(len(self.thing.data.loops), np.int32)
        self.thing.data.attributes["origin"].data.foreach_get("value", origin)
        sorted_values, at = np.empty_like(values), 0
        sorted_values[origin] = values
        for thing in self.things:
            count = len(thing.data.loops)
            yield thing.data, sorted_values[at:at + count]
            at += count

    def close(self):
        bpy.context.window.scene = self.before
        world = self.scene.world
        for one in self.joined:
            bpy.data.meshes.remove(one.data)
        bpy.data.scenes.remove(self.scene)
        bpy.data.worlds.remove(world)
        bpy.data.materials.remove(self.material)


def to_corners(things, samples=32, reach=0.5, name="Color"):
    """Occlusion as vertex colours, white where nothing is near. Only as fine as the mesh."""
    studio = Studio(things, samples, reach)
    layer = studio.thing.data.color_attributes.new("shade", "FLOAT_COLOR", "CORNER")
    studio.thing.data.color_attributes.active_color = layer
    studio.scene.render.bake.target = "VERTEX_COLORS"
    bpy.ops.object.bake(type="AO")
    values = np.empty(len(studio.thing.data.loops) * 4, np.float32)
    studio.thing.data.color_attributes["shade"].data.foreach_get("color", values)
    for data, share in studio.hand_back(values.reshape(-1, 4)):
        layer = data.color_attributes.get(name) or data.color_attributes.new(name, "BYTE_COLOR", "CORNER")
        layer.data.foreach_set("color", share.ravel())
        data.color_attributes.active_color = data.color_attributes[name]
    studio.close()


def to_texture(name, things, size=2048, samples=48, reach=0.5):
    """Unwraps the objects together into UV2, bakes their occlusion into one sheet and writes DO328_<name>_AO.PNG,
    grey. Gives the picture's path."""
    studio = Studio(things, samples, reach)
    studio.thing.data.uv_layers.new(name="UV2")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=2.0 / size, margin_method="ADD")
    bpy.ops.object.mode_set(mode="OBJECT")
    image = bpy.data.images.new("studio", size, size, alpha=True, float_buffer=True)
    image.colorspace_settings.name = "Non-Color"
    image.generated_color = (0, 0, 0, 0)
    node = studio.material.node_tree.nodes.new("ShaderNodeTexImage")
    node.image = image
    studio.material.node_tree.nodes.active = node
    bpy.ops.object.bake(type="AO", margin=0, use_clear=False)
    pixels = np.empty(size * size * 4, np.float32)
    image.pixels.foreach_get(pixels)
    places = np.empty(len(studio.thing.data.loops) * 2, np.float32)
    studio.thing.data.uv_layers["UV2"].data.foreach_get("uv", places)
    for data, share in studio.hand_back(places.reshape(-1, 2)):
        layer = data.uv_layers.get("UV2") or data.uv_layers.new(name="UV2", do_init=False)
        layer.data.foreach_set("uv", share.ravel())
    studio.close()
    bpy.data.images.remove(image)
    pixels = pixels.reshape(size, size, 4)[::-1]
    known = pixels[..., 3] > 0
    shade = np.where(known, pixels[..., 0], 1.0)[nearest(known, 6)]
    return pictures.write(name, "AO", pictures.bytes_of(noise.soften(shade, 0.6)))
