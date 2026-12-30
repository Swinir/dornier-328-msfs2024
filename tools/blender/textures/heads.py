"""Heads of rivets, screws and bolts for the DECAL_RIVETS sheet. Sizes are estimates from general practice: findings of
the skin give 6 to 8 mm for flush heads, and photo 7751434 at most 8. A head is a function of x, y (metres from its
middle) and a random turn."""
import numpy as np

from blender.textures import noise


def near(far, reach, soft):
    """1 up to `reach`, 0 from `soft` further on."""
    return 1 - noise.step(far, reach, reach + soft)


def ring(far, radius, wide):
    """A soft groove or ridge round the middle: 1 on the radius, 0 half a width away."""
    return 1 - noise.step(np.abs(far - radius), 0, wide / 2)


def flush(x, y, turn, luck):
    """A countersunk rivet under paint: a fine ring, the head a hair proud or sunk and never quite level. So shallow
    that only slanting light shows it: photo 7751434 has faint dots, D-CSNC at 1.6 mm per pixel nothing."""
    far = np.hypot(x, y)
    inside = near(far, 0.0030, 0.0006)
    level = (luck - 0.35) * 0.000015 + 0.003 * (x * np.cos(turn) + y * np.sin(turn))
    dish = -0.00001 * np.clip(1 - (far / 0.0030) ** 2, 0, 1)
    return dict(height=inside * (level + dish) - 0.00002 * ring(far, 0.0034, 0.0012), cover=near(far, 0.0040, 0.0008),
                dark=(0.02 + 0.07 * luck) * ring(far, 0.0034, 0.0009))


def dome(x, y, turn, luck):
    """A round-headed rivet, 8 mm wide and 1.8 mm high, with the flat of the bucking tool on top."""
    far = np.hypot(x, y)
    bow = np.sqrt(np.clip(1 - (far / 0.0041) ** 2, 0, 1)) * 0.0021
    flat = 0.00175 + 0.004 * (x * np.cos(turn) + y * np.sin(turn))
    return dict(height=np.minimum(bow, flat), cover=near(far, 0.0044, 0.0007), dark=0.5 * ring(far, 0.0043, 0.0011))


def cross(x, y, long, wide, deep):
    """A Phillips recess: two tapered slots that meet in a deeper middle."""
    slots = np.zeros_like(x)
    for one, other in ((x, y), (y, x)):
        narrow = wide * (1 - 0.35 * np.clip(np.abs(one) / long, 0, 1))
        slots = np.maximum(slots, near(np.abs(one), long - 0.0003, 0.0004) * near(np.abs(other), narrow / 2, 0.00035)
                           * (1 - 0.45 * np.clip(np.abs(one) / long, 0, 1)))
    return -deep * slots, slots


def turned(x, y, turn):
    return x * np.cos(turn) + y * np.sin(turn), y * np.cos(turn) - x * np.sin(turn)


def screw(x, y, turn, luck):
    """A countersunk cross-head screw, 9 mm wide, its slots with the paint broken out."""
    far = np.hypot(x, y)
    high, slots = cross(*turned(x, y, turn), 0.0026, 0.0014, 0.0010)
    groove = ring(far, 0.0047, 0.0011)
    return dict(height=high - 0.00022 * groove - 0.00006 * near(far, 0.0042, 0.0005), cover=near(far, 0.0054, 0.0008),
                dark=np.maximum(0.55 * groove, 0.85 * slots), metal=near(far, 0.0043, 0.0003) * (0.25 + 0.6 * luck))


def quarter_turn(x, y, turn, luck):
    """A quarter-turn cowling fastener: a slotted stud, 14 mm wide, in a sunk ring."""
    far = np.hypot(x, y)
    one, other = turned(x, y, turn * 0.12)    # locked: the slots of a row stand nearly the same way
    slot = near(np.abs(one), 0.0048, 0.0005) * near(np.abs(other), 0.0009, 0.0004)
    high = 0.0004 * near(far, 0.0058, 0.0009) - 0.0003 * ring(far, 0.0074, 0.0014) + 0.00025 * ring(far, 0.0088, 0.0022)
    return dict(height=high - 0.0011 * slot, cover=near(far, 0.0102, 0.0009),
                dark=np.maximum(np.maximum(0.7 * ring(far, 0.0074, 0.0014), 0.9 * slot),
                                0.25 * ring(far, 0.0100, 0.0012)),
                metal=near(far, 0.0068, 0.0004) * (0.55 + 0.4 * luck))


def bolt(x, y, turn, luck):
    """A hexagon head of 11 mm on a washer of 18 mm, its corners rounded off by the chamfer."""
    far = np.hypot(x, y)
    angle = (np.arctan2(y, x) - turn) % (np.pi / 3) - np.pi / 6
    flat = far * np.cos(angle)
    head = 0.0036 * near(flat, 0.0050, 0.0007)
    chamfer = 0.0036 - 0.55 * np.clip(far - 0.0047, 0, 1)
    washer = 0.0010 * near(far, 0.0086, 0.0005)
    height = np.maximum(np.minimum(head, np.maximum(chamfer, 0)), washer) - 0.0003 * near(far, 0.0022, 0.0004)
    return dict(height=height, cover=near(far, 0.0096, 0.0007), metal=near(far, 0.0090, 0.0004),
                dark=np.maximum(0.55 * ring(far, 0.0094, 0.0014), 0.5 * ring(flat, 0.0058, 0.0012)))


def row(look, x, y, pitch, kind, random, shift=0.0):
    """Adds a row of heads, `pitch` apart, to a pattern: each with a turn and a chance of its own. `shift` moves the
    row along. The row joins itself where the strip repeats: the pattern's length must be a multiple of the pitch."""
    count = round((x[0, -1] + x[0, 0]) / pitch)
    number = np.floor((x - shift) / pitch).astype(int) % count
    turns, luck = random.random(count) * 2 * np.pi, random.random(count)
    head = kind(((x - shift) / pitch % 1 - 0.5) * pitch, y, turns[number], luck[number])
    look["height"] = look["height"] + head["height"]
    for name in ("cover", "dark", "metal"):
        if name in head:
            look[name] = np.maximum(look.get(name, 0), head[name])
