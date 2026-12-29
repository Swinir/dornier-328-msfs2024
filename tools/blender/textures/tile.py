"""One repeating surface with a true size: patterns are asked for in metres and come out as its pixels."""
import numpy as np

from blender.textures import noise, pictures


class Tile:
    """A square of `metres` drawn with `size` by `size` pixels. `kind` names a pattern, so that each differs."""

    def __init__(self, name, size, metres):
        self.name, self.size, self.metres = name, size, metres
        self.dense = size / metres    # pixels per metre

    def cloud(self, kind, coarse, fine, fall=1.0, stretch=(1.0, 1.0)):
        """Soft noise between `coarse` and `fine` waves per metre. Waves longer than the tile cannot be drawn:
        what is left of them is toned down, or one would see the repeat."""
        first, last = coarse * self.metres, fine * self.metres
        calm = min(1.0, first / 2.5) ** 0.5
        return noise.cloud(self.size, (self.name, kind), max(first, 2.5), max(last, 7.0), fall, stretch) * calm

    def bend(self, coarse, fine, metres):
        """Shifts (across, up) of about this many metres, to make a regular pattern wander."""
        return [self.cloud(("bend", way), coarse, fine, 0.9) * metres / self.metres for way in (0, 1)]

    def cells(self, kind, per_metre, jitter=0.9, bend=None):
        """See noise.cells()."""
        return noise.cells(self.size, (self.name, kind), max(3, round(per_metre * self.metres)), jitter, bend)

    def specks(self, kind, per_area, small, large, ragged=0.35):
        """Ragged spots with radii in metres, `per_area` on a square metre."""
        count = max(3, round(per_area * self.metres ** 2))
        return noise.specks(self.size, (self.name, kind), count, small / self.metres, large / self.metres, ragged)

    def scratches(self, kind, many, longest, bend=0.15, direction=None, spread=np.pi):
        """Hair scratches one pixel wide: the finer the pixels, the more of them there are."""
        return noise.scratches(self.size, (self.name, kind), max(4, round(many * self.metres)),
                               longest / self.metres, bend, direction, spread)

    def relief(self, field, slope):
        """A pattern as heights in metres, scaled so that its slopes have this spread. A picture file holds steps of
        0.008, so what should be felt in a reflection needs a spread of about that at least."""
        across, up = pictures.slopes(field, 1 / self.dense)
        return field * (slope / max(np.sqrt((across ** 2 + up ** 2).mean()), 1e-9))

    def touches(self, per_area):
        """Greasy finger and palm marks: groups of up to four soft ovals, some of them wiped. 0 to 1."""
        random, field = noise.dice(self.name, "touches"), np.zeros((self.size, self.size), np.float32)
        broken = noise.step(self.cloud("broken", 60, 500), -1.2, 0.8)
        for _ in range(max(2, round(per_area * self.metres ** 2))):
            x, y, turn = random.random() * self.size, random.random() * self.size, random.random() * 2 * np.pi
            force, wiped = 0.35 + 0.65 * random.random(), 1 + 2.5 * random.random() ** 3
            for finger in range(random.integers(1, 5)):
                place = finger * 0.021 * self.dense
                wide = (0.0065 + 0.002 * random.random()) * self.dense
                _oval(field, x + np.cos(turn) * place, y + np.sin(turn) * place, wide, wide * 1.35 * wiped, turn, force)
        return field * broken

    def dust(self, strength=1.0):
        """Fine dust: a soft uneven film with grains in it. About 0 to 1."""
        film = noise.step(self.cloud("film", 4, 40, 1.6), -1.0, 3.0)
        grains = noise.step(self.cloud("grains", self.dense / 9, self.dense / 2.4, 0), 1.9, 3.2)
        return np.clip(film * 0.5 + grains * 0.8, 0, 1) * strength


def _oval(field, x, y, wide, long, turn, force):
    """Adds one soft oval to a seamless pattern."""
    size = len(field)
    reach = min(int(long * 1.5) + 2, size // 2 - 1)
    steps = np.arange(-reach, reach + 1)
    dx, dy = np.meshgrid(steps, steps)
    one, other = dx * np.cos(turn) + dy * np.sin(turn), dy * np.cos(turn) - dx * np.sin(turn)
    spot = force * (1 - noise.step(np.hypot(one / wide, other / long), 0.55, 1.15))
    place = np.ix_((int(y) + steps) % size, (int(x) + steps) % size)
    field[place] = np.maximum(field[place], spot)


def shade(base, *layers):
    """A linear colour times (1 + strength x pattern) for each (pattern, strength)."""
    total = sum(field * strength for field, strength in layers)
    return np.clip(np.asarray(base, np.float32) * (1 + total)[..., None], 0, 1)


def mix(rgb, other, share):
    """One colour turned into another where `share` is 1."""
    return rgb + (np.asarray(other, np.float32) - rgb) * np.clip(share, 0, 1)[..., None]
