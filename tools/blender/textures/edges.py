"""Rubbed edges of the blue panels: hands and shoes have polished them, so they are a little lighter and smoother than
the faces beside them (photo 035). Their bevels are narrow faces already; they get the paint of the yokes, which is
just that. So the edges cost no new material, no texture and no triangles."""
import math

import bmesh

from blender import kit

FROM, TO = "PANEL_BLUE", "YOKE_BLUE"
NARROW, LONG = 0.006, 4     # a bevel's greatest width in metres, and how many times longer than wide it is at least
BEND = math.radians(40)     # how far the surface turns from one side of the bevel to the other, at least


def bevel(face):
    """Whether a face is the bevel of an outer edge: narrow, and the surface falls away on both long sides."""
    sides = sorted(face.edges, key=lambda edge: edge.calc_length())
    if len(sides) != 4 or sides[1].calc_length() > NARROW or sides[2].calc_length() < LONG * sides[1].calc_length():
        return False
    turns = [edge.calc_face_angle_signed(0) for edge in sides[2:]]
    return min(turns) > 0 and sum(turns) > BEND


def polish(things):
    """Gives the bevels of the objects' blue faces the smoother paint. Returns how many there are."""
    count = 0
    for data in {thing.data.name: thing.data for thing in things if thing.type == "MESH"}.values():
        names = [material.name if material else "" for material in data.materials]
        if FROM not in names:
            continue
        work = bmesh.new()
        work.from_mesh(data)
        found = [face for face in work.faces if names[face.material_index] == FROM and bevel(face)]
        if found and TO not in names:
            data.materials.append(kit.material(TO))
            names.append(TO)
        for face in found:
            face.material_index = names.index(TO)
        work.to_mesh(data)
        work.free()
        count += len(found)
    return count
