"""Soft things of cockpit and cabin: seat fabric, sheepskin, leather, belts and carpet."""
import numpy as np

from blender.textures import noise
from blender.textures.tile import mix, shade


def threads(size, count, over):
    """A weave of `count` threads each way. `over(across, up)` says which crossings show the thread that runs up.
    Gives height from 0 to 1, whether the upright thread is on top, and the thread's number."""
    x, y = noise.grid(size)
    column, row = np.floor(x * count).astype(int), np.floor(y * count).astype(int)
    s, t = x * count - column - 0.5, y * count - row - 0.5
    top = over(column, row)
    across, along = np.where(top, s, t), np.where(top, t, s)
    round_ = np.sqrt(np.clip(1 - (across * 1.9) ** 2, 0, 1))
    return round_ * (0.72 + 0.28 * np.cos(along * np.pi)), top, np.where(top, column, row)


def fabric(t, base, rough):
    """Upholstery in a two-by-two twill of heathered yarn, 1 mm a thread, with fuzz and a sat-on sheen."""
    random = noise.dice(t.name, "yarn")
    count = t.size // 8
    high, top, number = threads(t.size, count, lambda i, j: (i + j) % 4 < 2)
    yarn = random.standard_normal((2, count)).astype(np.float32)[top.astype(int), number]
    heather = t.cloud("heather", 150, 1500, 0.3)
    fuzz = t.cloud("fuzz", 900, 3000, 0.0)
    sat = noise.step(t.cloud("sat", 3, 14, 1.2), 0.0, 2.0)
    rgb = shade(np.where(top[..., None], np.float32(base), np.float32(base) * (1.35, 1.25, 1.1)),
                (yarn, 0.08), (heather, 0.13), (high - 0.6, 0.55))
    rgb = mix(rgb, (0.30, 0.29, 0.27), t.dust(0.05) + 0.03 * np.maximum(fuzz, 0))
    return dict(rgb=rgb, rough=np.clip(rough + 0.02 * fuzz - 0.10 * sat * high, 0, 1), metal=0.0,
                height=t.relief(high + 0.10 * fuzz, 0.30), occlusion=np.clip(0.50 + 0.55 * high, 0, 1))


def strands(grain, turn, steps):
    """Fibres that follow a field of directions: a grain smeared along them, `steps` pixels each way."""
    size = len(grain)
    total, (column, row) = np.zeros_like(grain), np.meshgrid(np.arange(size), np.arange(size))
    for way in (1, -1):
        x, y = column.astype(np.float32), row.astype(np.float32)
        for _ in range(steps):
            i, j = np.rint(y).astype(int) % size, np.rint(x).astype(int) % size
            total += grain[i, j]
            x, y = x + way * np.cos(turn[i, j]), y + way * np.sin(turn[i, j])
    return noise.level(total)


def sheepskin(t, base, rough):
    """Seat covers of short curly fleece: curls of about 10 mm made of finer wisps, warm shade deep between them."""
    swirl = (t.cloud("swirl", 14, 75, 0.7) * 2.4).astype(np.float32)
    curl = strands(t.cloud("curl", 70, 210, 0.2), swirl, int(0.008 * t.dense))
    wisp = strands(t.cloud("wisp", 400, 1500, 0.0), swirl + 0.5 * curl, int(0.006 * t.dense))
    clump = t.cloud("clump", 8, 60, 1.0)
    high = noise.level(curl + 0.45 * wisp + 0.55 * clump)
    deep = noise.step(-noise.soften(high - 0.35 * clump, 0.0006 * t.dense), -0.2, 2.4)
    rgb = shade(base, (wisp, 0.07), (high, 0.06), (clump, 0.03))
    rgb = mix(rgb, np.asarray(base) * (0.40, 0.33, 0.25), deep * 0.9)
    return dict(rgb=rgb, rough=np.clip(rough - 0.02 * wisp, 0.85, 1), metal=0.0,
                height=t.relief(noise.soften(high, 0.0005 * t.dense), 0.28) + t.relief(wisp, 0.12),
                occlusion=1 - 0.65 * deep)


def leather(t, base, rough):
    """Leather with a natural grain of 2 to 5 mm, a few long creases, gloss where hands and legs rub."""
    bend = t.bend(20, 160, 0.0022)
    _, small, mark = t.cells("small", 330, 0.95, bend)
    _, large, _ = t.cells("large", 62, 0.95, [one * 2.5 for one in bend])
    grain = noise.step(small, 0.0, 0.24) * (0.85 + 0.15 * mark)
    crease = 1 - noise.step(large, 0.0, 0.035)
    crease = crease * noise.step(t.cloud("where", 3, 14, 1.0), -0.2, 1.4)
    pores = t.cloud("pores", 700, 1900, 0.0)
    rubbed = noise.step(t.cloud("rubbed", 3, 24, 1.3), 0.0, 2.2)
    rgb = shade(base, (grain - 0.7, 0.28), (mark - 0.5, 0.07), (pores, 0.03), (crease, -0.35))
    rgb = mix(rgb, np.asarray(base) * 1.9 + 0.012, rubbed * grain * 0.30)
    height = t.relief(grain - 0.9 * crease, 0.13) + t.relief(pores, 0.025)
    return dict(rgb=rgb, rough=np.clip(rough + 0.10 * (1 - grain) + 0.03 * pores - 0.16 * rubbed * grain, 0.2, 1),
                metal=0.0, height=height, occlusion=np.clip(0.72 + 0.30 * grain - 0.3 * crease, 0, 1))


def belt(t, base, rough):
    """Seat-belt webbing: a tight herringbone, polished along the ribs."""
    x, y = noise.grid(t.size)
    count = t.size // 16
    side = np.abs((x * count / 4) % 1 - 0.5) * 4
    rib = 0.5 + 0.5 * np.cos((y * count + side) * (2 * np.pi))
    yarn = t.cloud("yarn", 300, 2200, 0.2)
    rub = noise.step(t.cloud("rub", 4, 40, 1.2), 0.2, 2.4)
    rgb = mix(shade(base, (rib - 0.5, 0.5), (yarn, 0.08)), (0.16, 0.16, 0.16), rub * rib * 0.25)
    return dict(rgb=rgb, rough=np.clip(rough + 0.03 * yarn - 0.12 * rub, 0, 1), metal=0.0,
                height=t.relief(rib, 0.24) + t.relief(yarn, 0.05), occlusion=0.65 + 0.35 * rib)


def carpet(t, base, rough):
    """Short looped pile, heathered in three tones, with crumbs of dust trodden in."""
    bend = t.bend(30, 200, 0.0012)
    far, _, mark = t.cells("loops", 400, 0.75, bend)
    loop = np.clip(1.0 - far * 1.35, 0, 1)
    trodden = t.cloud("trodden", 4, 20, 1.2)
    rgb = shade(base, (loop - 0.5, 0.8), (np.where(mark > 0.82, 1.0, np.where(mark < 0.2, -0.6, 0.0)), 0.55),
                (trodden, 0.05))
    crumbs = t.specks("crumbs", 60, 0.0005, 0.0016)
    rgb = mix(rgb, (0.24, 0.21, 0.17), crumbs * 0.6 + t.dust(0.07))
    return dict(rgb=rgb, rough=np.full(loop.shape, rough, np.float32), metal=0.0, height=t.relief(loop, 0.38),
                occlusion=np.clip(0.42 + 0.75 * loop, 0, 1))


MAKERS = {"FABRIC": fabric, "SHEEPSKIN": sheepskin, "LEATHER": leather, "BELT": belt, "CARPET": carpet}
