"""The small parts on a nacelle: latches of the cowls in their pockets, the grille's slats, drain stubs under the belly
and the hooded outlet low on the left flank. Photos 001, 005, 006, 081, 115 and 123; heights are estimates.
The hood is proven on the left engine only; the right one has it because the cowls are the same part."""
import math

import numpy as np

from blender.nacelle import cowl, openings, shape
from blender.nacelle.holes import rounded
from blender.nacelle.solid import Solid, livery

MATERIALS = [*cowl.MATERIALS, "STEEL"]
STEEL = len(cowl.MATERIALS)
SLATS, SQUARE = 4, ((-0.5, -0.5), (0.5, -0.5), (0.5, 0.5), (-0.5, 0.5))
HOOD = (1.69, -0.545, 0.34, 0.170, 0.045)   # aft, z, length, height, how far it stands out: photos 005 and 123


def frame(aft, z, side):
    """A place on the skin and the directions there: backwards, upwards and out. On the belly (`z` None) up is right."""
    turn = math.pi if z is None else float(shape.turn_at(aft, z, side))
    spot, out = shape.skin(aft, turn), shape.normal(aft, turn)
    back = shape.skin(aft + 0.005, turn) - shape.skin(aft - 0.005, turn)
    back = back - out * (back @ out)
    back /= np.linalg.norm(back)
    up = np.cross(back, out)
    if (up[2] if z is not None else up[0]) < 0:
        up = -up
    return spot, back, up, out


def plate(solid, place, outline, top, bottom, slot):
    """A flat plate with a bevelled edge. Heights are metres over the skin at the place."""
    spot, back, up, out = place
    if np.cross(back, up) @ out < 0:
        outline = outline[::-1]
    rows = []
    for height, share in ((bottom, 1.0), (top - 0.001, 1.0), (top, None)):
        rows.append(solid.add([spot + out * height + back * (a - (math.copysign(0.0008, a) if share is None else 0))
                               + up * (b - (math.copysign(0.0008, b) if share is None else 0)) for a, b in outline]))
    for one, other in zip(rows, rows[1:]):
        solid.band(other, one, slot, closed=True)
    solid.face(rows[-1], slot)


def latch(solid, flank, aft, z, upright):
    """A flush latch: the long handle and the short trigger beside it, just under the skin."""
    long, high = openings.LATCH
    for middle, length in ((-0.0125, long - 0.031), (long / 2 - 0.0145, 0.023)):
        outline = [(a + middle, b) for a, b in rounded(length, high - 0.006, 0.003, 1)]
        if upright:
            outline = [(b, a) for a, b in outline][::-1]
        plate(solid, frame(aft, z, flank), outline, -0.0012, -0.006, STEEL)


def grille(solid):
    """The upright slats in the opening on the right flank: photo 8634859 shows four."""
    aft, z, long, high = openings.GRILLE
    spot, back, up, out = frame(aft, z, 1)
    for k in range(SLATS):
        place = spot + back * long * ((k + 0.5) / SLATS - 0.5), back, up, out
        plate(solid, place, [(a * 0.004, b * (high - 0.004)) for a, b in SQUARE], -0.003, -0.029, cowl.GREY)


def stub(solid, aft, across, length=0.045, wide=0.007):
    """A drain: a short pipe that leans back."""
    spot, back, up, out = frame(aft, None, 1)
    spot = shape.skin(aft, math.pi - across / 0.6)
    way = out + 0.5 * back
    turns = np.arange(10) * math.tau / 10
    ring = [back * math.cos(turn) + up * math.sin(turn) for turn in turns]
    if np.cross(ring[0], ring[1]) @ out > 0:
        ring = ring[::-1]
    rows = [[spot + way * far + one * size for one in ring]
            for far, size in ((-0.01, wide), (length, wide), (length, wide * 0.7), (length * 0.3, wide * 0.7))]
    solid.face(solid.loops(rows, STEEL)[-1][::-1], cowl.DARK)


def hood(side, way):
    """The outlet's hood: it rises gently from the skin and is open at the rear."""
    solid = Solid()
    aft, z, long, high, rise = HOOD
    turn, across = float(shape.turn_at(aft, z, -1)), np.linspace(-1, 1, 11)
    along = np.array([0.0, 0.08, 0.2, 0.35, 0.5, 0.65, 0.8, 1.0])
    rows, uv = [], []
    for u in along:
        climb = min(1.0, u / 0.65)
        lift = rise * climb * climb * (3 - 2 * climb) * (1 - np.abs(across) ** 3.5) - 0.0005
        narrow = high / 2 * (0.80 + 0.20 * climb)
        backs = aft + long * (u - 0.5) - 0.05 * np.abs(across) ** 3 * (u - 0.5)
        turns = turn + across * narrow / 0.55
        rows.append(solid.add(shape.skin(backs, turns) + shape.normal(backs, turns) * lift[:, None]))
        signed = turns - math.tau if turn > math.pi else turns
        uv.append([livery(side, back, way(back, one)) for back, one in zip(backs, signed)])
        last = backs, turns, lift
    for one, other, a, b in zip(rows, rows[1:], uv, uv[1:]):
        solid.band(one, other, cowl.PAINT, (a, b))
    backs, turns, lift = last
    lip = solid.add(shape.skin(backs, turns) + shape.normal(backs, turns) * np.maximum(lift - 0.004, -0.0005)[:, None])
    deep = solid.add(shape.skin(backs - 0.05, turns) + shape.normal(backs - 0.05, turns)
                     * np.maximum(lift - 0.008, -0.0005)[:, None])
    foot = solid.add(shape.skin(backs - 0.05, turns))
    for one, other, slot in ((rows[-1], lip, cowl.PAINT), (lip, deep, cowl.DARK), (deep, foot, cowl.DARK)):
        solid.band(one, other, slot, None if slot else (uv[-1], uv[-1]))
    return solid


def make(into, side, letter, way):
    """The objects of one nacelle."""
    fittings = Solid()
    for flank in (1, -1):
        for place in openings.latches(flank):
            latch(fittings, flank, *place)
    grille(fittings)
    for aft, across in openings.DRAINS:
        stub(fittings, aft, across)
    stub(fittings, *openings.LIP, 0.012, 0.012)
    small = fittings.make("NACELLE_FITTINGS_" + letter, into, shape.place(side), MATERIALS)
    small["detail"] = 1
    return [small, hood(side, way).make("NACELLE_HOOD_" + letter, into, shape.place(side))]
