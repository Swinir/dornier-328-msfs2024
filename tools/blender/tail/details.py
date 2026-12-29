"""What sits on the outside of the tail: vortex generators, antennas, static dischargers, tab rods, studs and lights.
What stands on the fin and the rudder has the livery's colours there (photo 101)."""
import math

from mathutils import Vector

from blender import kit
from blender.tail import shape, solids
from blender.tail.fin import RUDDER
from blender.tail.rudder import TAB, TAB_TRAVEL
from blender.tail.tailplane import HINGE
from blender.tail.unfold import Views

LEVEL = shape.LEVEL


def add(name, shapes, material, into, parent=None, detail=1, views=None):
    """One object from shapes given in the aircraft's axes, with its origin in the middle of its first shape. `views`
    gives it places on the livery sheet."""
    points, faces = solids.joined(*shapes)
    first = shapes[0][0]
    origin = sum((Vector(point) for point in first), Vector()) / len(first)
    base = parent.matrix_world.translation if parent else Vector()
    made = kit.mesh(name, [Vector(point) - origin for point in points], faces, material, into, parent, origin - base,
                    uv=views.places(points, faces) if views else None)
    if detail:
        made["detail"] = detail
    return made


def on_fin(x, height, side, lift=0.0):
    """A place on the skin of the fin or rudder; side is 1 on the right."""
    return Vector((side * (shape.rudder_half(x, height) + lift), -x, height))


def on_stab(x, out, sign, side, lift=0.0):
    """A place on the tailplane: sign is 1 on the right half, side is 1 above."""
    return Vector((sign * out, -x, LEVEL + side * (shape.stab_half(x, out) + lift)))


def fin_plates(into, views):
    """The swept vane near the top of the fin, the plate half way up and the three small vanes, on each side."""
    for side, name in ((1, "R"), (-1, "L")):
        # photos 005, 009, 013, 015, 019, 020 and 023, placed by crossing their sight lines
        ends = [Vector((side * out, -x, height)) for out, x, height in ((0.235, 19.02, 3.985), (0.24, 19.17, 3.982))]
        top = [on_fin(18.955, 3.985, side, -0.02), *ends, on_fin(19.285, 3.98, side, -0.02)]
        add("TAIL_FIN_VANE_" + name, [solids.plate(top, (0, 0, 1), 0.012, 0.004)], "PAINT_WINGS", into, views=views)
        # photos 005, 010, 013, 023 and the drawing; the operating manual names it the VOR/LOC antenna
        corners = ((0.315, 18.50), (0.328, 18.54), (0.328, 18.68), (0.31, 18.72))
        ends = [Vector((side * out, -x, 2.33)) for out, x in corners]
        middle = [on_fin(18.47, 2.33, side, -0.02), *ends, on_fin(18.77, 2.33, side, -0.02)]
        add("TAIL_FIN_ANTENNA_" + name, [solids.plate(middle, (0, 0, 1), 0.022, 0.006)], "PAINT_WINGS", into,
            views=views)
        small = []
        for x, height in ((19.27, 4.105), (19.08, 3.90), (18.99, 3.785)):  # photos 005, 013, 019
            front, rear = on_fin(x, height, side, -0.004), on_fin(x + 0.075, height + 0.012, side, -0.004)
            tip = on_fin(x + 0.066, height + 0.011, side, 0.026)
            small.append(solids.plate([front, tip, rear], (0, 0.15, 1), 0.004, 0.001))
        add("TAIL_FIN_SMALL_VANES_" + name, small, "PAINT_WINGS", into, views=views)


def under_vanes(into):
    """Four stubby black vanes under each root of the tailplane: photos 005, 009, 010, 015."""
    for sign, name in ((1, "R"), (-1, "L")):
        shapes = []
        for out, x in ((0.25, 19.43), (0.345, 19.455), (0.44, 19.48), (0.545, 19.505)):
            feet = [on_stab(x + 0.02 * k, out + 0.008 * k, sign, -1, -0.004) for k in (-1.5, 1.5)]
            ends = [on_stab(x + 0.02 * k, out + 0.008 * k, sign, -1, 0.026) for k in (1.3, -0.7)]
            shapes.append(solids.plate(feet + ends, (1, -0.4 * sign, 0), 0.010, 0.003))
        add("TAIL_STABILISER_VANES_" + name, shapes, "BLACK", into)


def wick(start, long=0.13):
    """A static discharger pointing straight back from a trailing edge: its holder and its rod."""
    start = Vector(start)
    back = Vector((0, -1, 0))
    holder = solids.rod([start - back * 0.03, start - back * 0.01, start + back * 0.02], (0.0045, 0.0055, 0.0045), 6)
    return solids.joined(holder, solids.rod([start + back * 0.015, start + back * long], (0.0025, 0.0016), 5))


def wicks(into, surfaces):
    """Three on the rudder (photos 005, 013, 015, 020) and four on each elevator (photos 010, 084, 103)."""
    shapes = [wick((0, -shape.on_line(shape.TRAIL, height)[0], height)) for height in (4.83, 4.63, 4.44)]
    add("TAIL_RUDDER_WICKS", shapes, "BLACK", into, surfaces["TAIL_RUDDER"])
    for sign, name in ((1, "R"), (-1, "L")):
        shapes = [wick((sign * out, -shape.between(shape.STAB_TRAIL, out), LEVEL)) for out in (2.05, 2.88, 3.17, 3.32)]
        add("TAIL_ELEVATOR_WICKS_" + name, shapes, "BLACK", into, surfaces["TAIL_ELEVATOR_" + name])


def tab_rods(into, surfaces, views):
    """The two blisters on the left side of the rudder (photos 005, 013, 015), with the rods to the tabs in them."""
    rudder = surfaces["TAIL_RUDDER"]
    along, up = Vector((0, -0.985, -0.17)), Vector((0, -0.17, 0.985))
    for name, x, height, long, near in (("UPPER", 19.975, 2.462, 0.235, 2.42), ("LOWER", 19.285, 0.722, 0.215, 0.688)):
        tab = surfaces["TAIL_RUDDER_TAB_" + name]
        shell = solids.blister(on_fin(x, height, -1), along, up, (-1, 0, 0), long, 0.115, 0.055)
        add("TAIL_RUDDER_ROD_FAIRING_" + name, [shell], "PAINT_WINGS", into, rudder, views=views)
        end = on_fin(x + long * 0.985, height - long * 0.17, -1)
        corners = ((-0.05, -0.004), (0.05, -0.004), (0.035, 0.035), (0, 0.046), (-0.035, 0.035))
        wall = [end + up * a - Vector((b, 0, 0)) - along * 0.02 for a, b in corners]
        add("TAIL_RUDDER_ROD_HOLE_" + name, [solids.plate(wall, along, 0.004, 0.001)], "BLACK", into, rudder)
        hinge = TAB.at(near)
        horn = Vector((-shape.rudder_half(*hinge) - 0.026, -hinge[0] - 0.012, hinge[1]))
        rod = solids.rod([end - along * 0.06 - Vector((0.024, 0, 0)), horn], (0.006, 0.006))
        made = add("TAIL_RUDDER_ROD_" + name, [rod], "STEEL", into, rudder)
        reach = along * (-horn.x * math.sin(math.radians(TAB_TRAVEL)))
        clip = "RUDDER_TRIM" if name == "UPPER" else "RUDDER_SPRING_TAB"
        kit.moves(made, clip, [(at, {"slide": tuple(reach * way)}) for at, way in ((0, -1), (50, 0), (100, 1))])
        foot = horn + Vector((0.03, -0.03, 0))
        bracket = [horn + Vector((-0.012, 0.012, 0)), horn + Vector((-0.012, -0.01, 0)), foot + Vector((0, -0.03, 0)),
                   foot + Vector((0, 0.03, 0))]
        add("TAIL_RUDDER_TAB_HORN_" + name, [solids.plate(bracket, (0, 0, 1), 0.012, 0.003)], "PAINT_WHITE", into, tab)


def tab_hinges(into, surfaces):
    """The dark slots of the upper tab's hinges."""
    slots = []
    for height in (3.215, 3.435, 1.72, 1.98):  # photo 005; the lower two are faint
        for side in (1, -1):
            x, z = TAB.beside(TAB.from_edge(height), -0.02)
            spots = [on_fin(x + 0.383 * k + d, z + 0.92 * k, side, 0.0008) for k, d in ((-0.03, -0.006), (0.03, -0.006),
                                                                                    (0.03, 0.007), (-0.03, 0.007))]
            slots.append(solids.plate(spots, (side, 0, 0), 0.003, 0.0005))
    add("TAIL_RUDDER_TAB_HINGES", slots, "BLACK", into, surfaces["TAIL_RUDDER"], 2)


def studs(into):
    """Bright studs on the fin's boot (photos 010, 013, 015, 019), the black knob where its edge bends back (013, 015),
    and the bolt at the end of the rudder's lowest bracket (005, 013, 019)."""
    shapes = []
    for height in (2.56, 3.88, 3.95, 4.26, 4.49):
        x = shape.fin_lead(height) + 0.012
        for side in (1, -1):
            spot = on_fin(x, height, side)
            shapes.append(solids.rod([spot, spot + Vector((side * 0.0035, 0.0025, 0))], (0.008, 0.006)))
    add("TAIL_FIN_BOOT_STUDS", shapes, "BARE_METAL", into, None, 2)
    knob = Vector((0, -19.425, 4.655))
    add("TAIL_FIN_KNOB", [solids.rod([knob, knob + Vector((0, 0.012, 0.03)), knob + Vector((0, 0.014, 0.036))],
                                     (0.013, 0.012, 0.007))], "BLACK", into)
    x, height = RUDDER.at(0.862, 0.186)
    ends = [[on_fin(x, height, side, lift) for lift in (-0.03, -0.004)] for side in (1, -1)]
    bolts = [solids.rod(pair, (0.011, 0.011)) for pair in ends]
    add("TAIL_RUDDER_ARM_BOLTS", bolts, "CADMIUM", into, None, 2)


def hinge_pods(into, surfaces):
    """The leaf-shaped fairing under each elevator's innermost hinge: the front half on the tailplane, the rear half on
    the elevator, ending ahead of the tab. Photos 084, 103 and 113 give its place, 109 and 118 its shape."""
    front = ((0.0, 0.0, 0.0), (0.015, 0.03, 0.02), (0.045, 0.055, 0.045), (0.09, 0.075, 0.068), (0.14, 0.083, 0.08),
             (0.183, 0.085, 0.085))
    rear = ((0.0, 0.085, 0.085), (0.06, 0.083, 0.078), (0.13, 0.07, 0.06), (0.20, 0.048, 0.036), (0.25, 0.022, 0.014),
            (0.28, 0.0, 0.0))
    out = 0.39
    hinge = HINGE.at(out)[0]
    for sign, name in ((1, "R"), (-1, "L")):
        for part, begin, stations, parent in (("FRONT", hinge - 0.075 - front[-1][0], front, None),
                                              ("REAR", hinge, rear, surfaces["TAIL_ELEVATOR_" + name])):
            foot, end = (on_stab(x, out, sign, -1) for x in (begin, begin + stations[-1][0]))
            along = (end - foot).normalized()
            down = Vector((1, 0, 0)).cross(along).normalized()
            down = down if down.z < 0 else -down
            shape_of_pod = solids.pod(foot, along, (1, 0, 0), down, stations)
            add("TAIL_HINGE_POD_%s_%s" % (part, name), [shape_of_pod], "PAINT_WHITE", into, parent)


def drains(into, surfaces):
    """The small dark holes under each elevator (photo 090)."""
    for sign, name in ((1, "R"), (-1, "L")):
        shapes = []
        for k in range(14):
            out = 0.55 + 0.19 * k
            x = HINGE.at(out)[0] + 0.13
            corners = ((0.006, 0), (0, 0.006), (-0.006, 0), (0, -0.006))
            spots = [on_stab(x + a, out + b, sign, -1, 0.0006) for a, b in corners]
            shapes.append(solids.plate(spots, (0, 0, -1), 0.002, 0.0003))
        add("TAIL_ELEVATOR_DRAINS_" + name, shapes, "BLACK", into, surfaces["TAIL_ELEVATOR_" + name], 2)


def build(into):
    """Every small part. The moving surfaces must be there already."""
    surfaces, views = {thing.name: thing for thing in into.all_objects}, Views()
    fin_plates(into, views)
    under_vanes(into)
    wicks(into, surfaces)
    tab_rods(into, surfaces, views)
    tab_hinges(into, surfaces)
    studs(into)
    hinge_pods(into, surfaces)
    drains(into, surfaces)
