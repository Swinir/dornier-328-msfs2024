"""Dust and scuffs where shoes get to: the foot of the side consoles, of the racks beside the entrance and of the door.
Photo 031 shows the knee walls and the pedestal's foot grey with it. Each is a patch of the DECAL_DIRT sheet that is
thickest along its first line and thins out away from it."""
import bpy
from mathutils import Vector

from blender import decals, kit
from blender.cockpit.places import DOORWAY, FLOOR, KNEE, RACK_Y, SIDES, WALL_Y
from blender.textures import dirt

STEP, ROWS = 0.10, 3      # metres between the points of a patch along its line, and its rows away from it


def patch(name, line, way, onto, into, parent=None, start=0.0):
    """Dirt along a line of places on `onto` that reaches as far as `way`. `start` moves the picture along, so that two
    patches do not look the same."""
    points, run = decals.along(line, STEP)
    tree, way = decals.surface(onto), Vector(way)
    low, high = dirt.ROWS["soot"]       # soft clouds; the streaks of the others are of rain
    corners, uv, faces = [], {}, []
    for j in range(ROWS + 1):
        for i, point in enumerate(points):
            near, normal, _, _ = tree.find_nearest(point + way * j / ROWS)
            uv[len(corners)] = (start + 1.4 * run[i], high - 0.004 - (high - low - 0.008) * j / ROWS)
            corners.append(near + normal * decals.LIFT)
    wide = len(points)
    for j in range(ROWS):
        for i in range(wide - 1):
            faces.append((j * wide + i, j * wide + i + 1, (j + 1) * wide + i + 1, (j + 1) * wide + i))
    first = [corners[i] for i in faces[0]]
    if (first[1] - first[0]).cross(first[3] - first[0]).dot(tree.find_nearest(first[0])[1]) < 0:
        faces = [face[::-1] for face in faces]
    if parent:
        bpy.context.view_layer.update()
        back = parent.matrix_world.inverted()
        corners = [back @ corner for corner in corners]
    made = kit.mesh(name, corners, faces, "DECAL_DIRT", into, parent, uv=[uv[i] for face in faces for i in face],
                    sharp=180)
    made["detail"] = 1


def build(into):
    """All of them; what they lie on must be there already."""
    bpy.context.view_layer.update()
    rear, front = RACK_Y + 0.02, -1.76
    for side in SIDES:
        tag = "L" if side < 0 else "R"
        start = 0.0 if side < 0 else 0.37
        foot = FLOOR + 0.064
        patch("COCKPIT_DIRT_KNEE_" + tag, [(side * KNEE, front, foot), (side * KNEE, rear, foot)], (0, 0, 0.150),
              bpy.data.objects["COCKPIT_CONSOLE_" + tag], into, start=start)
        patch("COCKPIT_DIRT_RACK_" + tag, [(side * DOORWAY, RACK_Y - 0.03, FLOOR + 0.002),
                                           (side * DOORWAY, WALL_Y + 0.03, FLOOR + 0.002)], (0, 0, 0.180),
              bpy.data.objects["COCKPIT_BULKHEAD"], into, start=start + 0.5)
    door = bpy.data.objects["COCKPIT_DOOR"]
    y = door.matrix_world.translation.y
    patch("COCKPIT_DIRT_DOOR", [(-0.318, y, FLOOR + 0.028), (0.306, y, FLOOR + 0.028)], (0, 0, 0.066), door, into, door,
          start=0.2)
