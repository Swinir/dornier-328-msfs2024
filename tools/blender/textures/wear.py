"""What flying leaves on the paint: dirt, streaks, soot, chips and footmarks. It is a layer of its own that lies over any
livery, so that one picture serves them all and the sim can show more or less of it."""
import numpy as np

from blender import paint
from blender.nacelle import exhaust, shape
from blender.propeller import build as propeller
from blender.textures import noise, sources, streaks
from blender.textures.places import DRAGS, LAPS, RIBS, RINGS, RUNS
from blender.textures.tile import mix

DUST, GRIME = (0.215, 0.205, 0.185), (0.066, 0.063, 0.057)
OIL, SOOT = (0.050, 0.034, 0.019), (0.016, 0.015, 0.014)
PRIMER, ALLOY = (0.30, 0.33, 0.20), (0.50, 0.51, 0.52)


COATS = 3    # the dirt of an aircraft that was not washed for long; the sim shows a trace of it on a clean one


def panels(atlas):
    """How panels painted at different times differ a trace: by what their colour is multiplied, and what is added to
    their roughness."""
    aside, wing = np.abs(atlas.side), atlas.belongs(lambda name: name.startswith("WING"))
    ring = np.where(wing, np.searchsorted(RIBS, aside), np.searchsorted(RINGS, atlas.back))
    lap = np.where(wing, np.searchsorted((8.0, 9.2), atlas.back), np.searchsorted(LAPS, atlas.up))
    number = (atlas.owner.astype(int) * 31 + ring * 7 + lap * 3 + (atlas.side > 0) * 113) % 257
    chance = noise.dice("panels").standard_normal((2, 257)).astype(np.float32)
    cloud = noise.cloud(atlas.size, "panel cloud", 8, 500, 1.35)
    return 1 + 0.008 * chance[0][number] + 0.004 * cloud, 0.015 * chance[1][number] + 0.012 * cloud


class Coat:
    """The layer while it grows: how much it hides, and its colour, roughness and metal, each times that share."""

    def __init__(self, atlas):
        self.atlas, shape = atlas, atlas.up.shape
        self.share, self.rough, self.metal = (np.zeros(shape, np.float32) for _ in range(3))
        self.rgb = np.zeros((*shape, 3), np.float32)
        self.along = atlas.across_rows()    # 1 where the air flows along the picture's rows
        self.cloud = noise.cloud(atlas.size, "livery cloud", 8, 500, 1.35)
        self.fine = noise.cloud(atlas.size, "livery fine", 200, 1400, 0.5)
        rows, columns = (noise.cloud(atlas.size, "livery flow %d" % way, 24, 900, 0.75, stretch)
                         for way, stretch in enumerate(((14, 0.6), (0.6, 14))))
        self.flow = np.where(self.along > 0, rows, columns)    # streaks that follow the air

    def cover(self, share, colour, rough):
        """Lays dirt over all that is there already where `share` is 1."""
        share = np.clip(share, 0, 1).astype(np.float32)
        self.rgb = mix(self.rgb, colour, share)
        self.rough += (rough - self.rough) * share
        self.metal *= 1 - share
        self.share += (1 - self.share) * share

    def finished(self):
        """The layer's own colour, roughness and metal, and how much it hides after COATS times the same dirt."""
        whole = np.maximum(self.share, 1e-4)
        seen = self.share > 0.002
        rgb = np.where(seen[..., None], self.rgb / whole[..., None], GRIME)
        rough, metal = np.where(seen, self.rough / whole, 0.55), np.where(seen, self.metal / whole, 0)
        return rgb, rough, metal, 1 - (1 - self.share) ** COATS

    def weather(self):
        self.film()
        self.gaps()
        self.runs()
        self.engines()
        self.feet()
        self.chipped()

    def film(self):
        """A thin film everywhere, thicker on the belly, behind the wheels and towards the tail."""
        atlas = self.atlas
        under = noise.step(-atlas.facing[..., 2], 0.25, 0.95)
        low = noise.step(-atlas.up, 0.7, 1.4) * under
        rear = noise.step(atlas.back, 2.0, 20.0)
        spray = low * (np.exp(-(atlas.side / 0.42) ** 2) * noise.step(atlas.back, 2.2, 2.8)
                       + np.exp(-((np.abs(atlas.side) - 1.1) / 0.45) ** 2) * noise.step(atlas.back, 9.4, 10.2))
        torn = noise.step(self.flow + 0.5 * self.cloud, -1.2, 2.6)
        self.cover(torn * (0.045 + 0.055 * under + 0.035 * rear + 0.16 * low), DUST, 0.48)
        self.cover(torn * 0.62 * np.clip(spray, 0, 1), GRIME, 0.62)
        # what the air has not torn: seen from afar it is this that tells a dirty belly from a clean one
        self.cover(0.10 * low + 0.14 * np.clip(spray, 0, 1), GRIME, 0.58)
        self.cover(0.035 * noise.step(self.cloud, 0.5, 3.0), DUST, 0.42)

    def gaps(self):
        """Dirt that stays in corners and gaps, and that the air drags out of seams and fasteners."""
        shut = noise.step(1 - self.atlas.shade, 0.25, 0.95)
        self.cover(shut * (0.42 + 0.14 * self.cloud), GRIME, 0.62)
        seams = streaks.smeared(self.atlas, sources.seams(), self.along, self.flow, 0.20)
        self.cover(0.58 * seams, GRIME, 0.58)

    def runs(self):
        """Rain runs under openings, dirt dragged from drains, grease thrown out of hinges."""
        rain, drag, grease = (np.zeros_like(self.rough) for _ in range(3))
        random = noise.dice("runs")
        for place, long, force in RUNS:
            streaks.run(rain, self.atlas, place, (0, -0.10, -1), long, 0.007, force, random)
        for place, long, force in DRAGS + sources.drains():
            streaks.run(drag, self.atlas, place, (0, -1, -0.03), long, 0.013, force, random)
        for place in sources.hinges():
            streaks.run(grease, self.atlas, place, (0, -1, 0), 0.10 + 0.32 * random.random(), 0.012,
                        0.35 + 0.4 * random.random(), random)
        broken = 0.75 + 0.25 * noise.step(self.fine, -1, 1)
        self.cover(rain * broken * 0.85, GRIME, 0.50)
        self.cover(np.minimum(1.25 * drag, 1) * broken, GRIME, 0.55)
        self.cover(grease * broken, OIL, 0.38)

    def engines(self):
        """Grey stains behind the vents of the cowls, and soot where the exhaust's plume touches the fairing on the
        flap and the wing. The nacelle itself is clean right up to the exhaust's metal band: photo 2315835."""
        atlas, soot, grey = self.atlas, np.zeros_like(self.rough), np.zeros_like(self.rough)
        for side in (-1, 1):
            x, y, z = propeller.middle(side)
            aft, up = atlas.back + y, atlas.up - z
            for vent, level, high, long, force in sources.STAINS:
                run = (aft - vent) / long
                wide = high / 2 * (1.05 + 0.6 * np.clip(run, 0, 1))
                stain = np.exp(-(np.minimum(np.abs(up - level) / wide, 5)) ** 3) * np.clip(1 - run, 0, 1) ** 1.3
                grey = np.maximum(grey, force * stain * noise.step(aft - vent, 0.0, 0.012) * (atlas.side > x + 0.2))
            middle = shape.curve(shape.BARREL, 3.8)
            behind = aft - np.clip(shape.cut(up), 3.59, 3.99) - exhaust.OUT_TOP
            wide = 0.45 + 0.20 * np.clip(behind, 0, 9)
            fade = np.exp(-np.abs(behind) / np.where(behind > 0, 1.9, 0.03))
            soot = np.maximum(soot, np.exp(-np.minimum(np.hypot(atlas.side - x, up - middle) / wide, 9) ** 2.4) * fade)
        self.cover(grey * noise.step(self.flow + self.cloud, -3.0, 1.2), GRIME, 0.50)
        self.cover(0.8 * soot * noise.step(self.flow + 0.8 * self.cloud, -2.6, 2.0), SOOT, 0.80)

    def feet(self):
        """Mechanics walk on the wing's root and the fairing over the cabin."""
        atlas = self.atlas
        level = noise.step(atlas.facing[..., 2], 0.80, 0.95) * noise.step(atlas.up, 0.85, 1.0)
        middle = level * (1 - noise.step(np.abs(atlas.side), 1.0, 2.4))
        middle = middle * noise.step(atlas.back, 6.8, 7.6) * (1 - noise.step(atlas.back, 10.2, 11.2))
        worn = noise.step(noise.cloud(atlas.size, "feet", 25, 300, 1.5) + 0.5 * self.flow, -1.0, 3.0)
        self.cover(middle * (0.05 + 0.18 * worn), GRIME, 0.50)

    def chipped(self):
        """Paint chipped by hail, sand and stones in front, and by hands and steps at the edges of doors."""
        atlas = self.atlas
        ahead = noise.step(atlas.facing[..., 1], 0.35, 0.95)
        rim = atlas.edges(lambda name: "DOOR" in name or "FLAP" in name or "SPOILER" in name)
        edge = (rim > 0) * np.clip(1 - (rim - 1) / 4, 0, 1)
        edge[np.abs(atlas.back - paint.HALF) < 0.04] = 0    # the cut of the sheet runs through a door
        self.cover(edge * noise.step(self.cloud + 0.6 * self.fine, -0.6, 2.0) * 0.40, GRIME, 0.5)
        chance = self.fine + 0.3 * self.cloud
        spots = np.maximum(noise.step(chance + 1.5 * edge, 3.6, 4.0), noise.step(chance + 0.9 * ahead, 4.2, 4.5))
        self.cover(spots * atlas.painted * 0.85, PRIMER, 0.55)
        bare = noise.step(chance + 1.5 * edge, 4.4, 4.7) * atlas.painted
        self.cover(bare, ALLOY, 0.40)
        self.metal += bare * (1 - self.metal)
