"""Small things used all over the cockpit: screws, labels, webbing pockets, hooks."""
import bpy
from mathutils import Vector

from blender import decals
from blender.cockpit.shapes import place

PALE, DARK, REDDISH = (0.82, 0.81, 0.76), (0.04, 0.04, 0.05), (0.70, 0.03, 0.04)


def screw(solid, at, size=0.0048, material="STEEL", turn=20):
    """A quarter-turn screw in its cupped washer, as on all lining panels (photos 033, 035): a low dome with a slot
    that is worn bright along its edges."""
    solid.lathe([(size * 1.42, -0.0004), (size * 1.30, 0.0009), (size * 1.01, 0.0002), (size * 0.90, 0.0016),
                 (size * 0.55, 0.0022), (0, 0.0024)], material, at, 20 if size > 0.004 else 12,
                soft=True)
    solid.mark(size * 1.62, 0.0011, "BLACK", at @ place((0, 0, 0.0026), z=turn))


def text(into, name, words, height, at, style="plain", colour=PALE, parent=None, onto=None, width=None):
    """A decal with lettering at a matrix whose z axis points out of the surface and y axis up the letters."""
    turn = at.to_3x3()
    made = decals.label("COCKPIT_TEXT_" + name, words, height, at.translation, turn @ Vector((0, 0, 1)),
                        turn @ Vector((0, 1, 0)), None, into, "DECAL_COCKPIT", colour, style, parent, width)
    return lay(made, onto) if onto else made


def lay(label, onto, step=0.006, lift=0.0009):
    """Lays a flat label on a curved thing. The shared kit does that in pieces of 50 mm, whose middles sink into a
    surface as round as the ceiling or a cushion; here they are `step` long."""
    bpy.context.view_layer.update()
    tree, place_, back = decals.surface(onto), label.matrix_world, label.matrix_world.inverted()
    low, right, left = (place_ @ label.data.vertices[i].co for i in (0, 1, 2))
    across, up = right - low, left - low
    wide, high = (max(1, round(way.length / step)) for way in (across, up))
    points, faces, uv = [], [], []
    for j in range(high + 1):
        for i in range(wide + 1):
            near, normal, _, _ = tree.find_nearest(low + across * i / wide + up * j / high)
            points.append(back @ (near + normal * lift))
    for j in range(high):
        for i in range(wide):
            a = j * (wide + 1) + i
            faces.append((a, a + 1, a + wide + 2, a + wide + 1))
            uv += [((i + x) / wide, (j + y) / high) for x, y in ((0, 0), (1, 0), (1, 1), (0, 1))]
    data = bpy.data.meshes.new(label.name)
    data.from_pydata([tuple(point) for point in points], [], faces)
    data.materials.append(label.data.materials[0])
    data.uv_layers.new(name="UV1").data.foreach_set("uv", [one for pair in uv for one in pair])
    data.shade_smooth()
    old, label.data = label.data, data
    bpy.data.meshes.remove(old)
    return label
