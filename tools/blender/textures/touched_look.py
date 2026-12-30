"""How the sheet of touched.py is painted: what each spot of a yoke, a lever or a buckle looks like after years of
hands. Every pattern is drawn in the thing's own space, so that it runs on round corners."""
import re

import numpy as np

from blender.materials import MATERIALS
from blender.textures import noise, pictures
from blender.textures.tile import mix

BLOCK = 1 << 20      # places worked on at a time
PRIMER, ALLOY = (0.30, 0.31, 0.25), (0.56, 0.57, 0.58)
DUST, GRIME = (0.30, 0.28, 0.245), (0.030, 0.027, 0.023)
# Where hands lie: name of the thing, middle in its own axes, how far around. Yokes: both horns and the lower bar.
HANDS = ((r"YOKE_[LR]$", (0.150, -0.012, 0.045), 0.060), (r"YOKE_[LR]$", (-0.150, -0.012, 0.045), 0.060),
         (r"YOKE_[LR]$", (0.122, -0.020, 0.115), 0.050), (r"YOKE_[LR]$", (-0.122, -0.020, 0.115), 0.050),
         (r"LEVER_POWER", (0.0, 0.0, 0.385), 0.030), (r"LEVER_COND", (0.0, 0.0, 0.388), 0.030),
         (r"LEVER_BRAKE", (0.006, 0.006, 0.380), 0.050), (r"TILLER", (0.0, 0.08, 0.125), 0.055),
         (r"LEVER_FLAPS", (0.0, 0.0, 0.295), 0.020), (r"HARNESS", (-0.05, 0.14, 0.55), 0.080),
         (r"PEDAL", (0.0, 0.0, 0.490), 0.052),
         (r"PUMP_COVER", (0.0, -0.060, 0.008), 0.110))
TURNED = re.compile(r"LEVER_POWER")          # the grips have fine lines of the lathe round them


def grain(places, wave, name):
    """Soft noise in space with bumps about `wave` metres apart: mean 0, spread 1."""
    size = 64
    box = noise.dice("touched", name).standard_normal((size,) * 3).astype(np.float32)
    made = np.empty(len(places), np.float32)
    for start in range(0, len(places), BLOCK):
        spot = places[start:start + BLOCK] / wave
        low = np.floor(spot).astype(np.int32)
        share = spot - low
        share = share * share * (3 - 2 * share)
        total = 0.0
        for corner in np.ndindex(2, 2, 2):
            weight = np.prod([share[:, i] if corner[i] else 1 - share[:, i] for i in range(3)], axis=0)
            total = total + weight * box[tuple(((low[:, i] + corner[i]) % size) for i in range(3))]
        made[start:start + BLOCK] = total
    return made / max(made.std(), 1e-6)


def cloud(places, wave, name, octaves=3):
    """Several sizes of that noise on top of each other."""
    total = sum(grain(places, wave / 2.1 ** i, "%s %d" % (name, i)) * 0.55 ** i for i in range(octaves))
    return total / total.std()


class Look:
    """The known pixels of the sheet as lists, and what lies on them."""

    def __init__(self, place, marks, edge, shade, bent, things, paints, known, pixel):
        self.place, self.owner, self.paint = place.astype(np.float32), marks[:, 0], marks[:, 1]
        self.shade, self.bent, self.known, self.pixel = shade, bent, known, pixel
        self.things, self.paints = things, paints
        self.edge = noise.step(edge, 0.050, 0.24) * noise.step(shade, 0.62, 0.90)       # outer edges only
        self.corner = noise.step(1 - shade, 0.32, 0.85)
        rows = np.array([(*MATERIALS[name][1], *MATERIALS[name][2:]) for name in paints], np.float32)[self.paint]
        self.rgb, self.metal, self.rough = rows[:, :3].copy(), rows[:, 3].copy(), rows[:, 4].copy()
        self.height = np.zeros(len(place), np.float32)
        self.hands = self._hands()
        self.lines = noise.scratches(known.shape[0], "touched lines", 9000, 0.020, 0.4)[known]
        self.broad, self.fine = cloud(self.place, 0.030, "broad"), cloud(self.place, 0.0035, "fine")

    def of(self, *starts):
        """1 where the paint's name begins like this."""
        good = np.array([name.startswith(starts) for name in self.paints])
        return good[self.paint].astype(np.float32)

    def _hands(self):
        """How much each spot is held, 0 to 1."""
        held = np.zeros(len(self.place), np.float32)
        for name, middle, reach in HANDS:
            mine = np.array([bool(re.search(name, thing)) for thing in self.things])[self.owner]
            far = np.linalg.norm(self.place[mine] - np.float32(middle), axis=1) / reach
            held[mine] = np.maximum(held[mine], 1 - noise.step(far, 0.55, 1.5))
        return held

    def cover(self, share, colour, rough=None, metal=None):
        share = np.clip(share, 0, 1).astype(np.float32)
        self.rgb = mix(self.rgb, colour, share)
        for name, value in (("rough", rough), ("metal", metal)):
            if value is not None:
                before = getattr(self, name)
                setattr(self, name, before + (value - before) * share)

    def painted(self):
        """Sprayed metal: a trace of orange peel, polish and hair lines where it is held, bare metal along the edges."""
        here = self.of("YOKE", "PANEL", "TRIM", "PAINT")
        self.rgb *= (1 + here * (0.030 * self.broad + 0.010 * self.fine))[:, None]
        self.height += here * 0.0000022 * grain(self.place, 0.0017, "peel")
        rub = here * np.clip(0.75 * self.hands * noise.step(self.broad, -1.6, 1.2) + 0.55 * self.edge, 0, 1)
        self.cover(0.22 * rub, np.float32((0.085, 0.150, 0.290)))
        self.rough -= 0.12 * rub
        chance = 0.6 * self.fine + 0.6 * self.broad + 1.9 * self.edge * (0.55 + 0.6 * self.hands)
        chance -= 1.10 * (1 - self.edge) * (1 - 0.6 * self.hands)          # hardly a chip where nothing knocks
        primer, bare = noise.step(chance, 2.10, 2.35) * here, noise.step(chance, 2.35, 2.60) * here
        self.cover(primer, PRIMER, 0.50)
        self.cover(bare, ALLOY, 0.34, 0.95)
        self.height -= 0.000012 * np.maximum(primer, bare)
        self.cover(here * self.lines * (0.10 + 0.40 * self.hands), (0.20, 0.27, 0.40), 0.42)

    def moulded(self):
        """Plastic: the fine grain of the mould, smooth and shiny where it is held, grey on its edges."""
        here = self.of("PLASTIC", "LEVER", "BLACK", "RED", "LINE", "RUBBER", "GLARE", "ORANGE")
        self.rgb *= (1 + here * (0.014 * self.broad + 0.014 * self.fine))[:, None]
        polish = np.clip(self.hands * noise.step(self.broad, -2.6, 0.6) + 0.6 * self.edge, 0, 1)
        self.height += here * (1 - 0.75 * polish) * 0.0000030 * grain(self.place, 0.00055, "mould")
        self.rough += here * (0.03 * self.fine - 0.15 * polish)
        lighter = self.rgb * 1.6 + 0.035
        self.cover(here * self.edge * noise.step(self.fine + 0.6 * self.broad, -0.8, 1.6) * 0.60, lighter)
        self.cover(here * self.lines * 0.30, lighter, 0.50)
        turned = np.array([bool(TURNED.search(thing)) for thing in self.things])[self.owner] * self.of("LEVER")
        self.height += turned * 0.0000035 * np.sin(self.place[:, 0] * 2 * np.pi / 0.00080)

    def plated(self):
        """Metal: fine brushing, dull and dark where nobody touches it, bright on the edges."""
        here = self.of("STEEL", "CHROME", "BARE", "BRONZE", "COPPER", "CADMIUM")
        brushed = grain(self.place * np.float32((1, 1, 0.08)), 0.0006, "brushed")
        self.height += here * 0.0000012 * brushed
        dull = here * noise.step(self.broad + 0.4 * self.fine, 0.0, 2.6) * (1 - self.edge)
        self.cover(0.35 * dull, (0.23, 0.22, 0.20))
        self.rough += here * (0.03 * brushed + 0.16 * dull - 0.05 * self.edge + 0.10 * self.lines)

    def soiled(self):
        """Finger grease, and dust and grime that nobody gets out of the corners."""
        grease = self.hands * noise.step(cloud(self.place, 0.012, "grease"), 0.2, 1.8)
        self.rough += 0.10 * grease * (self.rough < 0.45) + 0.02 * self.broad
        self.cover(0.55 * self.corner * noise.step(self.fine + self.broad, -1.8, 1.2), GRIME, 0.72, 0.0)
        speck = noise.step(grain(self.place, 0.0011, "speck"), 2.1, 3.0)
        self.cover((0.16 * self.corner + 0.10 * speck) * (1 - self.hands), DUST, 0.80)

    def write(self, name, fill):
        """Paints it and writes the pictures. `fill` says which pixel each one takes, past the edges of the pieces."""
        for step in (self.painted, self.moulded, self.plated, self.soiled):
            step()

        def sheet(rows, empty=0.0):
            whole = np.full((*self.known.shape, *rows.shape[1:]), empty, np.float32)
            whole[self.known] = rows
            return whole[fill]
        across, up = pictures.slopes(sheet(self.height), self.pixel, (False, False))
        bent = np.maximum(sheet(self.bent[:, 2], 1.0), 0.25)
        across, up = across - sheet(self.bent[:, 0]) / bent, up - sheet(self.bent[:, 1]) / bent
        for one in (across, up):
            np.clip(one, -1.5, 1.5, out=one)
        occlusion = sheet(0.35 + 0.65 * noise.step(self.shade, 0.0, 0.92), 1.0)
        return [pictures.colour(name, sheet(np.clip(self.rgb, 0, 1), 0.05)),
                pictures.comp(name, occlusion, sheet(np.clip(self.rough, 0.12, 1), 0.5), sheet(self.metal)),
                pictures.normal(name, across, up)]
