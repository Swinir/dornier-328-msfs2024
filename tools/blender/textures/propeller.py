"""The propeller's sheet: both sides of a blade, the spinner unrolled, screws, cuffs and hub. Where each lies stands in
blender/propeller/sheet.py. Stations and chords are in inches, as there."""
import numpy as np

from blender.propeller import blade, sheet, spinner
from blender.textures import noise, pictures
from blender.textures.tile import Tile, mix, shade

SIZE = 2048
BLACK, WHITE = (0.030, 0.031, 0.034), (0.74, 0.74, 0.72)
BOOT, NICKEL, STEEL = (0.017, 0.017, 0.018), (0.50, 0.47, 0.42), (0.50, 0.50, 0.51)
GREASE = (0.030, 0.024, 0.016)


def box(name, field):
    """The part of a picture that belongs to a box of the sheet, as a view into it."""
    left, bottom, width, height = sheet.BOXES[name]
    rows = slice(round((1 - bottom - height) * SIZE), round((1 - bottom) * SIZE))
    return field[rows, round(left * SIZE):round((left + width) * SIZE)]


def band(value, low, high, soft):
    """1 between two values with soft edges."""
    return noise.step(value, low - soft, low + soft) * (1 - noise.step(value, high - soft, high + soft))


class Paint:
    """The four pictures while they are drawn. All patterns are made for the whole sheet once."""

    def __init__(self, name):
        tile = Tile(name, SIZE, sheet.LENGTH * blade.INCH)
        self.peel = tile.cloud("peel", 60, 260, 0.6)
        self.streak = noise.cloud(SIZE, (name, "streak"), 5, 220, 0.9, (6, 0.5))
        self.film = noise.step(tile.cloud("film", 3, 60, 1.7), -0.8, 3.0)
        self.ragged = tile.cloud("ragged", 60, 500, 0.9)
        self.pits = tile.specks("pits", 800, 0.0004, 0.0014)
        self.lines = tile.scratches("lines", 700, 0.06)
        self.rgb = shade(BLACK, (self.peel, 0.02), (self.film, 0.12))
        self.rough = 0.36 + 0.02 * self.peel + 0.12 * self.film + 0.10 * self.lines
        self.metal = np.zeros((SIZE, SIZE), np.float32)
        self.occlusion = self.metal + 1
        self.height = tile.relief(self.peel, 0.011)
        u, v = noise.grid(SIZE)
        self.station, self.v = sheet.START + u * sheet.LENGTH, v

    def cover(self, name, share, colour, rough, metal=0.0, high=0.0):
        """Lays a coat over the part of a box where `share` is 1."""
        rgb, dull, bright, tall = (box(name, one) for one in (self.rgb, self.rough, self.metal, self.height))
        rgb[:] = mix(rgb, colour, share)
        dull += (rough - dull) * share
        bright += (metal - bright) * share
        tall += high * share

    def side(self, name):
        """One side of the blade: boot, erosion strip, stripes, worn edges and grease thrown outwards."""
        station = box(name, self.station)
        ahead = (box(name, self.v) - sheet.AXIS[name[6:]]) * sheet.LENGTH * (1 if name == "blade back" else -1)
        inward = np.interp(station, blade.FINE, [blade.edges(one)[0] for one in blade.FINE]) - ahead
        ragged, streak = box(name, self.ragged), box(name, self.streak)
        white, black, last = sheet.STRIPES
        for low, high in ((white, black), (last, 99)):
            self.cover(name, band(station, low, high, 0.03), WHITE, 0.34, high=0.00004)
        self.cover(name, band(station, *sheet.BOOT, 0.04) * (1 - noise.step(inward, sheet.BOOT_WIDE - 0.04,
                   sheet.BOOT_WIDE + 0.04)), BOOT, 0.62, high=0.0007)
        wires = band(station, sheet.BOOT[0] + 0.5, sheet.BOOT[1] - 0.5, 0.2) * band(inward, 0.2, 2.9, 0.1)
        box(name, self.height)[:] += 0.00004 * wires * np.cos(2 * np.pi * inward / 0.30)
        strip = band(station, sheet.STRIP[0], 99, 0.05)
        # sand and rain wear the paint behind the strip and towards the tip
        worn = np.clip(1.6 - inward / 0.9, 0, 1) * noise.step(station, 30, 70) * strip
        self.cover(name, noise.step(ragged + 2.2 * worn, 2.5, 2.9), (0.20, 0.20, 0.20), 0.55)
        edge = inward + 0.05 * ragged * noise.step(station, 50, 70)
        end = 1 - noise.step(edge, sheet.STRIP[2] - 0.03, sheet.STRIP[2] + 0.05)
        self.cover(name, strip * end, NICKEL, 0.34, 1.0, 0.0002)
        hits = box(name, self.pits) * np.clip(1.5 - inward / 2.6, 0.12, 1)
        self.cover(name, hits, (0.33, 0.32, 0.30), 0.5, high=-0.00008)
        thrown = noise.step(streak, 0.3, 2.6) * np.clip((34 - station) / 22, 0, 1)
        self.cover(name, 0.55 * thrown, GREASE, 0.25)
        dust = noise.step(streak + 0.4 * ragged, 0.6, 3.2) * noise.step(station, 20, 60)
        self.cover(name, 0.10 * dust, (0.22, 0.21, 0.19), 0.6)

    def spin(self):
        """The spinner: satin black, wiped, with grease out of the blade holes that the air drags back."""
        left, bottom, width, height = sheet.BOXES["spinner"]
        rear, tip = spinner.PROFILE[0][0], spinner.PROFILE[-1][0]
        u = (box("spinner", self.station) - sheet.START) / sheet.LENGTH
        ahead = rear + (box("spinner", self.v) - bottom) / height * (tip - rear)
        aside = ((u * blade.BLADES) % 1 - 0.5) * 2 * np.pi * 0.30 / blade.BLADES
        ragged = box("spinner", self.ragged)
        behind = np.clip((spinner.HOLE_AT - ahead) / 0.12, 0, 1)
        far = np.hypot(aside, ahead - spinner.HOLE_AT) - spinner.HOLE
        self.cover("spinner", 0.6 * (1 - noise.step(far + 0.006 * ragged, 0.0, 0.022)), GREASE, 0.30)
        drag = np.exp(-(aside / 0.055) ** 2) * behind * noise.step(np.roll(ragged, 7, 1), -1.0, 2.0)
        self.cover("spinner", 0.45 * drag, GREASE, 0.28)
        nose = noise.step(ahead, 0.40, 0.56)
        self.cover("spinner", box("spinner", self.pits) * (0.10 + 0.4 * nose), (0.30, 0.30, 0.28), 0.5, high=-0.00006)

    def small(self):
        """Screw heads, rubber cuffs and the hub behind the spinner."""
        ragged, film = self.ragged, self.film
        self.cover("screws", 1 + 0 * box("screws", film), STEEL, 0.36, 1.0)
        self.cover("cuff", 1 + 0 * box("cuff", film), BOOT, 0.7)
        self.cover("hub", 1 + 0 * box("hub", film), (0.36, 0.36, 0.35), 0.42, 0.85)
        self.cover("hub", 0.7 * noise.step(box("hub", self.streak) + 0.3 * box("hub", ragged), -0.5, 3.0), GREASE, 0.30)


def make(name):
    """Writes the sheet's pictures."""
    paint = Paint(name)
    paint.side("blade front")
    paint.side("blade back")
    paint.spin()
    paint.small()
    return pictures.surface(name, paint.rgb, np.clip(paint.rough, 0.1, 1), paint.metal, paint.height, paint.occlusion,
                            sheet.LENGTH * blade.INCH / SIZE)
