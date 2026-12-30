"""What flying does to the clean livery: tones of repainted panels, dirt, streaks, soot, chips and footmarks."""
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


class Coat:
    """The paint while it ages: colour, roughness, metal, and where it is chipped."""

    def __init__(self, atlas, rgb, gloss):
        self.atlas, self.rgb = atlas, rgb
        self.rough = np.full(atlas.up.shape, gloss, np.float32)
        self.metal, self.chips = np.zeros_like(self.rough), np.zeros_like(self.rough)
        self.along = atlas.across_rows()    # 1 where the air flows along the picture's rows
        self.cloud = noise.cloud(atlas.size, "livery cloud", 8, 500, 1.35)
        self.fine = noise.cloud(atlas.size, "livery fine", 200, 1400, 0.5)
        rows, columns = (noise.cloud(atlas.size, "livery flow %d" % way, 24, 900, 0.75, stretch)
                         for way, stretch in enumerate(((14, 0.6), (0.6, 14))))
        self.flow = np.where(self.along > 0, rows, columns)    # streaks that follow the air

    def cover(self, share, colour, rough):
        """Lays dirt over the paint where `share` is 1."""
        share = np.clip(share, 0, 1)
        self.rgb = mix(self.rgb, colour, share)
        self.rough += (rough - self.rough) * share

    def weather(self):
        self.panels()
        self.film()
        self.gaps()
        self.runs()
        self.engines()
        self.feet()
        self.chipped()

    def panels(self):
        """Panels painted at different times differ a trace in tone and gloss."""
        atlas = self.atlas
        aside, wing = np.abs(atlas.side), atlas.belongs(lambda name: name.startswith("WING"))
        ring = np.where(wing, np.searchsorted(RIBS, aside), np.searchsorted(RINGS, atlas.back))
        lap = np.where(wing, np.searchsorted((8.0, 9.2), atlas.back), np.searchsorted(LAPS, atlas.up))
        number = (atlas.owner.astype(int) * 31 + ring * 7 + lap * 3 + (atlas.side > 0) * 113) % 257
        chance = noise.dice("panels").standard_normal((2, 257)).astype(np.float32)
        self.rgb *= (1 + 0.011 * chance[0][number] + 0.006 * self.cloud)[..., None]
        self.rough += 0.018 * chance[1][number] + 0.020 * self.cloud

    def film(self):
        """A thin film everywhere, thicker on the belly, behind the wheels and towards the tail."""
        atlas = self.atlas
        under = noise.step(-atlas.facing[..., 2], 0.25, 0.95)
        low = noise.step(-atlas.up, 0.7, 1.4) * under
        rear = noise.step(atlas.back, 2.0, 20.0)
        spray = low * (np.exp(-(atlas.side / 0.42) ** 2) * noise.step(atlas.back, 2.2, 2.8)
                       + np.exp(-((np.abs(atlas.side) - 1.1) / 0.45) ** 2) * noise.step(atlas.back, 9.4, 10.2))
        torn = noise.step(self.flow + 0.5 * self.cloud, -1.2, 2.6)
        self.cover(torn * (0.020 + 0.025 * under + 0.015 * rear + 0.10 * low), DUST, 0.46)
        self.cover(torn * 0.42 * np.clip(spray, 0, 1), GRIME, 0.60)
        self.cover(0.035 * noise.step(self.cloud, 0.5, 3.0), DUST, 0.42)

    def gaps(self):
        """Dirt that stays in corners and gaps, and that the air drags out of seams and fasteners."""
        shut = noise.step(1 - self.atlas.shade, 0.25, 0.95)
        self.cover(shut * (0.30 + 0.12 * self.cloud), GRIME, 0.62)
        seams = streaks.smeared(self.atlas, sources.seams(), self.along, self.flow)
        self.cover(0.55 * seams, np.minimum(0.55 * self.rgb, GRIME), 0.58)    # on any paint a little darker than it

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
        self.cover(rain * broken * 0.60, GRIME, 0.50)
        self.cover(drag * broken * 0.85, GRIME, 0.55)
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
        self.cover(0.5 * soot * noise.step(self.flow + 0.8 * self.cloud, -2.6, 2.0), SOOT, 0.80)

    def feet(self):
        """Mechanics walk on the wing's root and the fairing over the cabin."""
        atlas = self.atlas
        level = noise.step(atlas.facing[..., 2], 0.80, 0.95) * noise.step(atlas.up, 0.85, 1.0)
        middle = level * (1 - noise.step(np.abs(atlas.side), 1.0, 2.4))
        middle = middle * noise.step(atlas.back, 6.8, 7.6) * (1 - noise.step(atlas.back, 10.2, 11.2))
        worn = noise.step(noise.cloud(atlas.size, "feet", 25, 300, 1.5) + 0.5 * self.flow, -1.0, 3.0)
        self.cover(middle * (0.04 + 0.17 * worn), GRIME, 0.60)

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
        self.chips = spots * atlas.painted
        self.cover(self.chips * 0.85, PRIMER, 0.55)
        bare = noise.step(chance + 1.5 * edge, 4.4, 4.7) * atlas.painted
        self.cover(bare, ALLOY, 0.40)
        self.metal = np.maximum(self.metal, bare)
