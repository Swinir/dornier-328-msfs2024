"""The placeholder aircraft: a rough shape at the Dornier 328's real length, span and height, which proves
that a script can make a model. The real airframe is issue #25.

Length, span, height, wing area and propeller diameter are read from the data sheet. Every other number here
is a proportion chosen by eye to make the shape recognisable: none describes the real aircraft.
The middle of the fuselage's tube is y = 0 and the wing's quarter chord is z = 0.
"""
import pathlib
import sys
from types import SimpleNamespace

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import datasheet  # noqa: E402
from model import gltf, mesh, png, shapes  # noqa: E402

ANIMATION = "rudder_percent_key"  # the name the model's XML gives to the sim's rudder template
RUDDER_TRAVEL = 25.0              # degrees each way; for the look only, not the real travel
HINGE = 0.62                      # the rudder starts at this share of the fin's chord
COLOUR, COMP = "Do328_Placeholder_albd", "Do328_Placeholder_comp"  # the two textures, without ".png"
# How fine each level of detail is: faces round half the fuselage, stations along its nose and along its tail,
# faces over the top of a wing section, faces round half a nacelle or wheel.
DETAIL = {"near": dict(round=16, nose=10, tail=10, chord=10, small=8),
          "far": dict(round=3, nose=2, tail=3, chord=2, small=2)}
TILE, ACROSS, DOWN = 64, 16, 8    # the texture: tiles of 64 pixels, 16 across and 8 down
PAPER, ARROW, INK = ((255, 255, 255), (222, 228, 236)), (200, 30, 30), (20, 40, 90)
ARROW_SHAPE = ["...#...", "..###..", ".#####.", "#######"] + ["..###.."] * 14
LETTERS = {"U": ["#...#"] * 6 + [".###."], "P": ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."]}


def measures(sheet=None):
    """The sizes every part is placed by."""
    length, span, height, area, engines, chord, chord_at, nose_at = (datasheet.get(name, sheet=sheet) for name in (
        "geometry.length", "geometry.wingspan", "geometry.height", "geometry.wing_area",
        "geometry.engine_axes_distance", "geometry.mac_length", "geometry.mac_leading_edge_station",
        "geometry.nose_station"))
    radius = 0.057 * length
    ground = -(radius + 0.72)
    return SimpleNamespace(length=length, span=span, height=height, area=area, radius=radius, ground=ground,
                           top=ground + height, nose=chord_at + 0.25 * chord - nose_at, tile=length / ACROSS,
                           nacelle_x=engines / 2)


def from_the_side(m):
    """Texture coordinates as if the picture hung beside the aircraft: its top up, the nose at its left edge."""
    return lambda point: ((m.nose - point[2]) / m.length, (m.top - point[1]) / (DOWN * m.tile))


def from_above(m, front):
    """Texture coordinates as if the picture lay on the part: its top towards the nose, starting at z = front."""
    return lambda point: (0.5 - point[0] / (ACROSS * m.tile), (front - point[2]) / (DOWN * m.tile))


def fuselage(m, detail):
    stations = [(m.nose, -0.25 * m.radius, 0.0, 0.0)]
    for step in range(1, detail["nose"] + 1):  # a pointed nose, drooping a little, over 18 % of the length
        share = step / detail["nose"]
        size = m.radius * (1 - (1 - share) ** 2)
        stations.append((m.nose - 0.18 * m.length * share, -0.25 * m.radius * (1 - share) ** 2, size, size))
    for step in range(detail["tail"]):         # from 58 % the tube narrows and rises to a point
        share = step / detail["tail"]
        size = m.radius * (1 - share ** 1.6)
        stations.append((m.nose - (0.58 + 0.42 * share) * m.length, 0.75 * m.radius * share ** 2, size, size))
    stations.append((m.nose - m.length, 0.75 * m.radius, 0.0, 0.0))
    return shapes.body(stations, detail["round"])


def wing_stations(m):
    """A straight high wing: one chord to 40 % of the half span, then narrowing to 55 % of it at the tip."""
    root = m.area / (0.865 * m.span)
    return [(0.0, 0.25 * root, m.radius, root), (0.2 * m.span, 0.25 * root, m.radius, root),
            (0.5 * m.span, 0.25 * 0.55 * root, m.radius, 0.55 * root)]


def nacelle(m, detail):
    y = m.radius - 0.38
    stations = [(2.9, y, 0.0, 0.0), (2.5, y, 0.3, 0.33), (1.6, y, 0.42, 0.46), (0.0, y, 0.42, 0.46),
                (-1.2, y, 0.3, 0.3), (-2.2, y + 0.1, 0.0, 0.0)]
    rough = [stations[0], stations[2], stations[3], stations[5]]
    return shapes.body(stations if detail["small"] > 2 else rough, detail["small"])


def wheel(m, z, detail):
    """A blob that stands for a landing gear leg; its lowest point is the ground."""
    y = m.ground + 0.7
    ends = [(0.3, 0.15, 0.52)] if detail["small"] > 2 else []
    stations = [(0.45, 0.0, 0.0)] + ends + [(0.0, 0.2, 0.7)] + [(-at, w, h) for at, w, h in ends] + [(-0.45, 0.0, 0.0)]
    return shapes.body([(z + at, y, wide, high) for at, wide, high in stations], detail["small"])


def tail(m, detail):
    """The fin, the rudder and the tailplane on top of the fin, as left halves, and the rudder's hinge line."""
    plane = shapes.wing([(0.0, m.nose - 0.875 * m.length, 0.0, 0.10 * m.length),
                         (0.16 * m.span, m.nose - 0.905 * m.length, 0.0, 0.058 * m.length)], 0.10, detail["chord"])
    plane = mesh.moved(plane, (0.0, m.top - plane.bounds()[1][1], 0.0))  # its upper side is the highest point
    base = (0.3 * m.radius, m.nose - 0.80 * m.length, 0.165 * m.length)
    tip = (m.top - 0.005 * m.length, m.nose - 0.885 * m.length, 0.105 * m.length)  # inside the tailplane
    share = (1.25 * m.radius - base[0]) / (tip[0] - base[0])
    foot = tuple(a + (b - a) * share for a, b in zip(base, tip))  # where the rudder starts, above the fuselage
    fin = mesh.join(shapes.fin([base, foot], 0.10, detail["chord"]),
                    shapes.fin([foot, tip], 0.10, detail["chord"], stop=HINGE))
    rudder = shapes.fin([foot, tip], 0.10, detail["chord"], start=HINGE)
    hinge = [(0.0, y, front - HINGE * chord) for y, front, chord in (foot, tip)]
    return fin, rudder, plane, hinge


def nodes(detail):
    """The aircraft as a tree of nodes, and the rudder's animation."""
    d, m = DETAIL[detail], measures()
    side = from_the_side(m)

    def whole(half, uv=side):
        return mesh.both_sides(mesh.mapped(half, uv))

    fin, rudder, plane, hinge = tail(m, d)
    left_nacelle = mesh.moved(whole(nacelle(m, d)), (m.nacelle_x, 0.0, 0.0))
    left_wheel = mesh.moved(whole(wheel(m, -0.06 * m.length, d)), (0.85 * m.radius, 0.0, 0.0))
    stations = wing_stations(m)
    parts = [gltf.Node("FUSELAGE", whole(fuselage(m, d))),
             gltf.Node("WING", whole(shapes.wing(stations, 0.16, d["chord"]), from_above(m, stations[0][1]))),
             gltf.Node("NACELLE_L", left_nacelle), gltf.Node("NACELLE_R", mesh.mirrored(left_nacelle)),
             gltf.Node("FIN", whole(fin)),
             gltf.Node("TAILPLANE", whole(plane, from_above(m, plane.bounds()[1][2]))),
             gltf.Node("GEAR", mesh.join(whole(wheel(m, m.nose - 0.13 * m.length, d)), left_wheel,
                                         mesh.mirrored(left_wheel))),
             gltf.Node("RUDDER_PIVOT", translation=hinge[0], rotation=(0.0, 0.0, 0.0, 1.0), children=[
                 gltf.Node("RUDDER", mesh.moved(whole(rudder), tuple(-value for value in hinge[0])))])]
    axis = mesh.sub(hinge[1], hinge[0])
    # 0 % is full left rudder: the trailing edge towards +X, as measured in the SDK sample's own rudder
    swing = gltf.Animation(ANIMATION, "RUDDER_PIVOT", [0.0, 1 / 30, 2 / 30],
                           [gltf.turn(axis, -RUDDER_TRAVEL), gltf.turn(axis, 0.0), gltf.turn(axis, RUDDER_TRAVEL)])
    return gltf.Node("AIRCRAFT", children=parts), [swing]


def model(detail, bin_name):
    """One level of detail ("near" or "far") as (the .gltf document, the bytes of the .bin)."""
    root, animations = nodes(detail)
    material = gltf.Material("Placeholder", "../texture/%s.png" % COLOUR, "../texture/%s.png" % COMP)
    return gltf.build(root, material, animations, bin_name)


def texture():
    """The colour texture: tiles that each show an arrow pointing to the top of the picture and the word UP,
    so that the sim shows which way up, and which way round, a texture is laid on the model."""
    canvas = png.Canvas(TILE * ACROSS, TILE * DOWN, PAPER[0])
    for row in range(DOWN):
        for column in range(ACROSS):
            left, top = column * TILE, row * TILE
            canvas.rect(left, top, left + TILE, top + TILE, PAPER[(row + column) % 2])
            canvas.pattern(ARROW_SHAPE, left + 4, top + 5, 3, ARROW)
            canvas.pattern(LETTERS["U"], left + 29, top + 21, 3, INK)
            canvas.pattern(LETTERS["P"], left + 47, top + 21, 3, INK)
    return canvas


def comp_texture():
    """The second texture, one flat value: no occlusion (red 255), fairly rough (green 150), no metal (blue 0)."""
    return png.Canvas(8, 8, (255, 150, 0))
