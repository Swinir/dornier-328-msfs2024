"""Draws lettering: Blender text objects seen from straight above, as how much of each pixel the letters cover.

The font is Inter, which comes with Blender (datafiles/fonts/Inter.woff2) under the SIL Open Font License 1.1. Only
pictures of its letters go into the textures, never the font, so no licence text has to travel with them.
"""
import pathlib
import tempfile

import bpy
import numpy as np

CAPITAL = 0.7273    # height of Inter's capitals, as a share of the font's size


def font():
    path = pathlib.Path(bpy.utils.system_resource("DATAFILES")) / "fonts" / "Inter.woff2"
    return bpy.data.fonts.load(str(path), check_existing=True)


def draw(pieces, width, height, samples=48):
    """`pieces` are dicts: text (one line), x and y of its middle in pixels from the lower left, high (pixels of a
    capital), wide (the most it may take: longer lines are squeezed), and maybe turn (radians) and bold (0 to 1).
    Gives an array of `height` rows from the top, 0 to 1."""
    before = bpy.context.window.scene if bpy.context.window else bpy.context.scene
    scene = bpy.data.scenes.new("letters")
    made = [_piece(scene, piece) for piece in pieces]
    scene.view_layers[0].update()
    for thing, piece in zip(made, pieces):
        _fit(thing, piece)
    _camera(scene, width, height)
    picture = _render(scene, width, height, samples)
    for thing in list(scene.objects):
        data = thing.data
        bpy.data.objects.remove(thing)
        (bpy.data.cameras if isinstance(data, bpy.types.Camera) else bpy.data.curves).remove(data)
    world = scene.world
    bpy.data.scenes.remove(scene)
    bpy.data.worlds.remove(world)
    if bpy.context.window:
        bpy.context.window.scene = before
    return picture


def _white():
    """A material that shines white, whatever the light."""
    if "letters white" in bpy.data.materials:
        return bpy.data.materials["letters white"]
    made = bpy.data.materials.new("letters white")
    made.use_nodes = True
    tree = made.node_tree
    tree.nodes.clear()
    shine, out = tree.nodes.new("ShaderNodeEmission"), tree.nodes.new("ShaderNodeOutputMaterial")
    tree.links.new(shine.outputs[0], out.inputs[0])
    return made


def _piece(scene, piece):
    data = bpy.data.curves.new("letters", "FONT")
    data.body, data.font = piece["text"], font()
    data.size = piece["high"] / CAPITAL
    data.offset = data.size * 0.022 * piece.get("bold", 0.4)
    data.space_character = 1.04
    data.materials.append(_white())
    thing = bpy.data.objects.new("letters", data)
    scene.collection.objects.link(thing)
    return thing


def _fit(thing, piece):
    """Squeezes a line to its width and puts the middle of its capitals on its place."""
    low, high = thing.bound_box[0][0], thing.bound_box[6][0]
    squeeze = min(1.0, piece.get("wide", 1e9) / max(high - low, 1e-6))
    turn = piece.get("turn", 0.0)
    aside, down = -(low + high) / 2 * squeeze, -piece["high"] / 2
    thing.scale = (squeeze, 1, 1)
    thing.rotation_euler = (0, 0, turn)
    thing.location = (piece["x"] + aside * np.cos(turn) - down * np.sin(turn),
                      piece["y"] + aside * np.sin(turn) + down * np.cos(turn), 0)


def _camera(scene, width, height):
    data = bpy.data.cameras.new("letters")
    data.type, data.ortho_scale, data.sensor_fit = "ORTHO", max(width, height), "AUTO"
    eye = bpy.data.objects.new("letters camera", data)
    eye.location = (width / 2, height / 2, 10)
    scene.collection.objects.link(eye)
    scene.camera = eye


def _render(scene, width, height, samples):
    """The picture as an array. It goes through a file, since Blender does not hand out a finished render."""
    scene.world = bpy.data.worlds.new("letters")
    scene.world.use_nodes = True
    back = next(node for node in scene.world.node_tree.nodes if node.type == "BACKGROUND")
    back.inputs[1].default_value = 0
    scene.render.engine = "CYCLES"
    scene.cycles.samples, scene.cycles.use_denoising, scene.cycles.use_adaptive_sampling = samples, False, False
    scene.cycles.max_bounces, scene.cycles.filter_width = 0, 1.2
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = width, height, 100
    scene.render.image_settings.file_format = "OPEN_EXR"
    scene.render.image_settings.color_mode = "RGB"
    with tempfile.TemporaryDirectory() as folder:
        scene.render.filepath = str(pathlib.Path(folder) / "letters.exr")
        bpy.ops.render.render(write_still=True, scene=scene.name)
        image = bpy.data.images.load(scene.render.filepath)
        pixels = np.empty(width * height * image.channels, np.float32)
        image.pixels.foreach_get(pixels)
        shown = pixels.reshape(height, width, image.channels)[::-1, :, 0].copy()
        bpy.data.images.remove(image)
    return np.clip(shown, 0, 1)
