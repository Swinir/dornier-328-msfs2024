"""Bakes facts about the scene into arrays: where on the aircraft each pixel of a livery sheet lies, which way it
faces, which object it belongs to, and how much of the sky it sees."""
import bpy
import numpy as np

from blender import paint
from blender.body.surface import paint_line
from blender.materials import MATERIALS

CLEAR = ("glass", "windscreen", "decal", "light")    # they do not shade what lies under them
SHEETS = {"PAINT_BODY": paint.BODY, "PAINT_WINGS": paint.WINGS}    # metres that each livery sheet spans
FAR = 64.0    # metres added to places while they are baked, since nothing can shine less than black


def gather(wanted):
    """All faces of the scene in the aircraft's axes as one set of arrays: triangles' corner points, their UV1 and,
    for each triangle, the number of its object if it has the material `wanted` and -1 if not. Gives the names of the
    objects too. Propellers are left out: they never stand still long enough to shade anything."""
    graph = bpy.context.evaluated_depsgraph_get()
    corners, places, owners, names = [], [], [], []
    # large parts first: where a plate lies on the skin, both share a place on the sheet and the last one counts
    for thing in sorted(bpy.data.objects, key=lambda one: (-round(one.dimensions.length, 1), one.name)):
        kinds = [slot.name.split(".")[0] for slot in thing.material_slots]
        if thing.type != "MESH" or not kinds or "PROPELLER" in kinds:
            continue
        seen = thing.evaluated_get(graph)
        data = seen.to_mesh()
        data.calc_loop_triangles()
        count = len(data.loop_triangles)
        spots, loops, points = (np.empty(size, kind) for size, kind in (
            (count * 3, np.int32), (count * 3, np.int32), (len(data.vertices) * 3, np.float32)))
        slots = np.empty(count, np.int32)
        data.loop_triangles.foreach_get("vertices", spots)
        data.loop_triangles.foreach_get("loops", loops)
        data.loop_triangles.foreach_get("material_index", slots)
        data.vertices.foreach_get("co", points)
        turn = np.array(thing.matrix_world, np.float32)
        points = points.reshape(-1, 3) @ turn[:3, :3].T + turn[:3, 3]
        uv = np.zeros((len(data.loops), 2), np.float32)
        if "UV1" in data.uv_layers:
            data.uv_layers["UV1"].data.foreach_get("uv", uv.ravel())
        seen.to_mesh_clear()
        slots = np.minimum(slots, len(kinds) - 1)
        keep = np.array([MATERIALS.get(kind, ("tile",))[0] not in CLEAR for kind in kinds])[slots]
        own = np.array([kind == wanted for kind in kinds])[slots] & fits(points[spots], uv[loops], SHEETS.get(wanted))
        if own.any():
            names.append(thing.name)
        faces = points[spots].reshape(-1, 3, 3)
        order = np.argsort(from_middle(faces.mean(1)), kind="stable")    # the outermost last
        order = order[keep[order]]
        corners.append(faces[order])
        places.append((uv[loops].reshape(-1, 3, 2) * own[:, None, None])[order])
        owners.append(np.where(own, len(names) - 1, -1)[order])
    return [np.concatenate(one) for one in (corners, places, owners)] + [names]


def from_middle(points):
    """How far points are from the line that the body's skin is unrolled round."""
    backs = np.linspace(0, 22, 221)
    line = np.interp(-points[:, 1], backs, [paint_line(back) for back in backs])
    return np.hypot(points[:, 0], points[:, 2] - line)


def fits(points, uv, metres):
    """Which triangles lie on the sheet at about their true size. The others, torn over it by a mistake in their
    texture coordinates, would hide what belongs there."""
    if metres is None:
        return np.ones(len(points) // 3, bool)
    true, drawn = (np.linalg.norm(one - np.roll(one, 1, 1), axis=2).max(1)
                   for one in (points.reshape(-1, 3, 3), uv.reshape(-1, 3, 2) * metres))
    return drawn < 2 * true + 0.05


class Bakery:
    """A scene of its own with one mesh of all those faces. bake() draws a pass on the wanted ones."""

    def __init__(self, wanted, turned=False):
        """`turned` lays the faces the other way round: where parts lie on each other, the undermost then counts."""
        corners, places, owners, self.names = gather(wanted)
        if turned:
            corners, places, owners = corners[::-1], places[::-1], owners[::-1]
        self.before = bpy.context.window.scene
        self.scene = bpy.data.scenes.new("bakery")
        bpy.context.window.scene = self.scene
        self.scene.render.engine = "CYCLES"
        self.scene.cycles.use_adaptive_sampling = self.scene.cycles.use_denoising = False
        self.scene.world = bpy.data.worlds.new("bakery")
        data = self.data = bpy.data.meshes.new("bakery")
        points, numbers = np.unique(corners.reshape(-1, 3).round(5), axis=0, return_inverse=True)
        data.from_pydata(points, [], numbers.reshape(-1, 3))
        layer = data.uv_layers.new(name="UV1")
        layer.data.foreach_set("uv", places.ravel())
        number = data.attributes.new("owner", "FLOAT", "FACE")
        number.data.foreach_set("value", owners.astype(np.float32))
        data.materials.append(self._material("bakery on", True))
        data.materials.append(self._material("bakery off", False))
        data.polygons.foreach_set("material_index", (owners < 0).astype(np.int32))
        data.shade_smooth()
        data.set_sharp_from_angle(angle=0.6)
        self.thing = bpy.data.objects.new("bakery", data)
        self.scene.collection.objects.link(self.thing)

    @staticmethod
    def _material(name, wanted):
        made = bpy.data.materials.new(name)
        made.use_nodes = True
        tree = made.node_tree
        shader = next(node for node in tree.nodes if node.type == "BSDF_PRINCIPLED")
        picture = tree.nodes.new("ShaderNodeTexImage")
        tree.nodes.active = picture
        if wanted:
            for kind, name in (("ShaderNodeAttribute", "owner"), ("ShaderNodeNewGeometry", "place")):
                tree.nodes.new(kind).name = name
            tree.nodes["owner"].attribute_name = "owner"
            away = tree.nodes.new("ShaderNodeVectorMath")
            away.name, away.inputs[1].default_value = "away", (FAR, FAR, FAR)
            tree.links.new(tree.nodes["place"].outputs["Position"], away.inputs[0])
            shader.inputs["Emission Strength"].default_value = 1.0
        else:
            picture.image = bpy.data.images.new("bakery off", 4, 4, float_buffer=True)
        return made

    def bake(self, kind, size, samples, reach=None):
        """A pass as an array of rows from the top, four numbers a pixel: the last is 1 where there is a face. Kinds:
        "place" (metres), "owner" (an object's number), NORMAL and AO. `reach` is how far away things still shade."""
        image = bpy.data.images.new("bakery on", size, size, alpha=True, float_buffer=True)
        image.colorspace_settings.name = "Non-Color"
        image.generated_color = (0, 0, 0, 0)
        tree = self.data.materials[0].node_tree
        next(node for node in tree.nodes if node.type == "TEX_IMAGE").image = image
        if kind in ("place", "owner"):    # through what the material shines: the pass of positions adds up its samples
            shader = next(node for node in tree.nodes if node.type == "BSDF_PRINCIPLED")
            tree.links.new(tree.nodes["away" if kind == "place" else "owner"].outputs[0 if kind == "place" else "Fac"],
                           shader.inputs["Emission Color"])
        self.scene.cycles.samples = samples
        self.scene.world.light_settings.distance = reach or 1.0
        self.scene.view_layers[0].objects.active = self.thing
        self.thing.select_set(True)
        more = {"normal_space": "OBJECT"} if kind == "NORMAL" else {}
        bpy.ops.object.bake(type=kind if kind.isupper() else "EMIT", margin=0, use_clear=False, **more)
        pixels = np.empty(size * size * 4, np.float32)
        image.pixels.foreach_get(pixels)
        bpy.data.images.remove(image)
        pixels = pixels.reshape(size, size, 4)[::-1].copy()
        pixels[..., :3] = pixels[..., :3] * 2 - 1 if kind == "NORMAL" else pixels[..., :3] - FAR * (kind == "place")
        return pixels

    def close(self):
        """Takes everything away again."""
        bpy.context.window.scene = self.before
        world = self.scene.world
        for made in list(self.data.materials):
            bpy.data.materials.remove(made)
        bpy.data.objects.remove(self.thing)
        bpy.data.meshes.remove(self.data)
        bpy.data.scenes.remove(self.scene)
        bpy.data.worlds.remove(world)
