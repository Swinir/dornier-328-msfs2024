"""Makes meshes that lie on the body's skin or beside it: the skin itself, doors, panes, the cabin's lining, and
the walls that run from the edge of an opening inwards."""
import math

import bpy
from mathutils import Vector

from blender import kit, paint
from blender.body import grid, openings, surface


def panel(outline, holes=(), step=0.12):
    """Faces over one closed flat outline, for a door or a pane: free points inside, holes left out."""
    low, high = min(x for x, _ in outline), max(x for x, _ in outline)
    down, up = min(y for _, y in outline), max(y for _, y in outline)
    wide, tall = max(1, round((high - low) / step)), max(1, round((up - down) * grid.ROUND_METRES / step))
    lines = [outline, *holes]
    free = []
    for i in range(1, wide):
        for j in range(1, tall):
            place = (low + (high - low) * i / wide, down + (up - down) * j / tall)
            if grid.inside(place, outline) and not any(grid.near(place, line, step * 0.45) for line in lines) \
                    and not any(grid.inside(place, hole) for hole in holes):
                free.append(place)
    edges = []
    if low < paint.HALF < high:
        on_cut = sorted({place for line in lines for place in line if place[0] == paint.HALF}, key=lambda p: p[1])
        for a, b in zip(on_cut, on_cut[1:]):
            if not any(grid.inside((paint.HALF, (a[1] + b[1]) / 2), hole) for hole in holes):
                parts = max(1, round((b[1] - a[1]) * grid.ROUND_METRES / step))
                cut = [a, *((paint.HALF, a[1] + (b[1] - a[1]) * i / parts) for i in range(1, parts)), b]
                edges += zip(cut, cut[1:])
        free = [place for place in free if abs(place[0] - paint.HALF) > step * 0.3]
    return grid.triangles(edges, lines, free, lambda centre: grid.inside(centre, outline)
                          and not any(grid.inside(centre, hole) for hole in holes))


def spot(place, depth=0.0):
    """A flat place in space, `depth` metres inside the skin (a number or depth(place)), and the direction outwards."""
    back, around = place[0], surface.signed(place[1])
    depth = depth(place) if callable(depth) else depth
    out = surface.facing(back, around)
    return surface.place(back, around) - out * depth, out


def lay(name, faces, material, into, depth=0.0, inwards=False, parent=None, at=(0, 0, 0), origin=None,
        find=None):
    """An object from flat faces, `depth` inside the skin, shaded as the exact skin is. `inwards` turns it to face
    the cabin. PAINT_BODY gets its place on the livery sheet. `at` is where the object's origin lies in its parent's
    axes, `origin` where it lies on the aircraft, when that differs. `find(place)` may give
    the point and direction itself, for something that does not follow the skin."""
    origin = Vector(at if origin is None else origin)
    points, number, shaped, normals, uv = [], {}, [], [], []
    for face in faces:
        centre = [sum(place[k] for place in face) / len(face) for k in (0, 1)]
        corners, outs, sheet = [], [], []
        for place in face:
            point, out = find(place) if find else spot(place, depth)
            key = tuple(round(value, 6) for value in point)
            if key not in number:
                number[key] = len(points)
                points.append(point - origin)
            if number[key] in corners:  # the net's rings close to one point at the nose and the tail
                continue
            corners.append(number[key])
            outs.append(-out if inwards else out)
            sheet.append(_livery(place, centre))
        if len(corners) < 3:
            continue
        a, b, c = (points[i] for i in corners[:3])
        if (b - a).cross(c - a).dot(outs[0]) < 0:
            corners, outs, sheet = corners[::-1], outs[::-1], sheet[::-1]
        shaped.append(corners)
        normals += outs
        uv += sheet
    made = kit.mesh(name, points, shaped, material, into, parent, at, uv=uv if material == "PAINT_BODY" else None)
    made.data.normals_split_custom_set([tuple(normal) for normal in normals])
    return made


def _livery(place, centre):
    """The livery sheet's place of a corner, on the same side as the middle of its face."""
    return _on_sheet(surface.place(place[0], surface.signed(place[1])), 1 if centre[1] < 1 else -1,
                     centre[0] > paint.HALF)


def _on_sheet(point, side, rear):
    """The livery sheet's place of a point in the aircraft's axes, kept on the side (1 right, -1 left) of its face."""
    x, y, z = point
    return paint.body((math.copysign(max(abs(x), 1e-7), side), y, z), surface.paint_line(-y), rear)


def livery(made):
    """Lets the livery run on from the skin over a solid that stands on it, by where each corner really is. The
    object's origin must be the aircraft's."""
    painted = made.data.materials.find("PAINT_BODY")
    for face in made.data.polygons:
        if face.material_index == painted:
            for corner, point in zip(face.loop_indices, face.vertices):
                made.data.uv_layers["UV1"].data[corner].uv = _on_sheet(
                    made.data.vertices[point].co, face.center.x, -face.center.y > paint.HALF)
    return made


def rim(name, outline, profile, material, into, parent=None, at=(0, 0, 0), slots=None, away=False, origin=None,
        share=None):
    """Walls along a closed flat outline. `profile` is a list of (inwards, depth, turn): metres from the outline
    towards the middle of the opening, metres inside the skin, and where the wall faces there: 0 out of the skin,
    90 towards the opening's middle, 180 into the cabin. The same place twice makes a hard edge. `away` turns
    it round for the edge of a door, which faces away from its middle. `slots` gives a material per step, `origin`
    is as in lay(). `share(place)` makes the walls shallower from place to place, for a ramp. Walls of PAINT_BODY lie
    on the livery sheet folded out beside the outline."""
    origin = Vector(at if origin is None else origin)
    ends = [spot(place) for place in outline]
    middle = sum((point for point, _ in ends), Vector()) / len(ends)
    rings, turned, walls = [], [], []
    for i, (point, out) in enumerate(ends):
        along = (ends[(i + 1) % len(ends)][0] - ends[i - 1][0]).normalized()
        inward = out.cross(along).normalized()
        if inward.dot(middle - point) < 0:
            inward = -inward
        wall = -inward if away else inward
        walls.append(wall)
        part = share(outline[i]) if share else 1.0
        rings.append([point + inward * far - out * deep * part - origin for far, deep, _ in profile])
        turned.append([out * math.cos(math.radians(turn)) + wall * math.sin(math.radians(turn))
                       for _, _, turn in profile])
    runs = [0.0]
    for one, other in zip(ends, ends[1:] + ends[:1]):
        runs.append(runs[-1] + (other[0] - one[0]).length)
    downs = [0.0]
    for one, other in zip(profile, profile[1:]):
        downs.append(downs[-1] + math.hypot(other[0] - one[0], other[1] - one[1]))
    size = len(profile)
    faces, normals, uv, kinds = [], [], [], []
    for i in range(len(ends)):
        j = (i + 1) % len(ends)
        for k in range(size - 1):
            if profile[k][:2] == profile[k + 1][:2]:
                continue
            corners = [(i, k), (j, k), (j, k + 1), (i, k + 1)]
            a, b, c = (rings[m][n] for m, n in corners[:3])
            if (b - a).cross(c - a).dot(turned[i][k] + turned[i][k + 1]) < 0:
                corners.reverse()
            faces.append([m * size + n for m, n in corners])
            normals += [turned[m][n] for m, n in corners]
            if ([material] if isinstance(material, str) else material)[slots[k] if slots else 0] == "PAINT_BODY":
                centre = (ends[i][0] + ends[j][0]) / 2
                uv += [_on_sheet(ends[m][0] + walls[m] * downs[n], centre.x, -centre.y > paint.HALF)
                       for m, n in corners]
            else:
                uv += [(runs[i + 1] if m == j else runs[i], downs[n]) for m, n in corners]
            kinds.append(slots[k] if slots else 0)
    points = [point for ring in rings for point in ring]
    made = kit.mesh(name, points, faces, material, into, parent, at, slots=kinds, uv=uv)
    bpy.context.view_layer.update()
    made.data.normals_split_custom_set([tuple(normal) for normal in normals])
    return made


def at(back, z, side):
    """The flat place at a height above the windows' middle on one side (-1 left, 1 right)."""
    return back, surface.at_height(back, z, side)[1] % 2.0


def raised(name, outline, height, material, into, parent=None, origin=None, holes=(), edge=0.0015, step=0.07):
    """A cover lying on the skin, `height` metres thick, with a small round edge; PAINT_BODY gives it the livery."""
    top = lay(name, panel(outline, holes, step=step), material, into, -height, parent=parent, origin=origin)
    for i, line in enumerate((outline, *holes)):
        way = edge if i else -edge
        profile = [(0.0, -height, 0), (way, -height * 0.6, 80), (way, 0.002, 90)]
        rim("%s_EDGE_%d" % (name, i), line, profile, material, into, top, away=not i, origin=origin)
    return top


def corners(places, side, radius=0.035, inside=0.0):
    """A panel's flat outline with straight sides and round corners, from corners given as (metres behind the nose,
    height); or a line `inside` metres within it. It is drawn on a plane that touches the skin at the panel's middle
    and laid on the skin square to that plane: lines of the net itself are not straight where the fairings bulge."""
    points = [surface.place(*surface.at_height(back, z, side)) for back, z in places]
    middle, out = surface.onto(sum(points, Vector()) / len(points))
    along = (Vector((0, -1, 0)) + out * out.y).normalized()
    up = out.cross(along)
    plan = [((point - middle).dot(along), (point - middle).dot(up)) for point in points]
    plan = openings.rounded(openings.grown(plan, -inside), max(radius - inside, 0.010), 8)
    made = []
    for right, high in openings.fine(plan, 0.030):
        spot = middle + along * right + up * high
        for _ in range(12):
            near, facing = surface.onto(spot)
            spot += out * ((near - spot).dot(facing) / max(out.dot(facing), 0.3))
        back, around = surface.sheet(spot)
        made.append((back, around % 2.0))
    return made
