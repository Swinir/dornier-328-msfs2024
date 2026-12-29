"""Draws streaks on a livery sheet: single runs from a place, and dirt smeared out of thousands of places at once."""
import numpy as np

from blender.textures import noise


def run(layer, atlas, place, direction, long, wide, force, random):
    """One run of dirt: starts dark at a place, goes `long` metres in a direction of the aircraft, wanders, widens
    from `wide` metres and fades. Laid into `layer`, where the darker wins."""
    start = atlas.find(place, 0.16)
    if start is None:
        return
    ahead = atlas.way(start, direction)
    dense = np.linalg.norm(ahead)
    if dense < 0.2 / atlas.pixel:
        return
    ahead = ahead / dense
    reach = int(long * dense) + 8
    low = np.maximum(np.array(start) + np.minimum(0, (ahead * reach).astype(int)) - 14, 0)
    high = np.minimum(np.array(start) + np.maximum(0, (ahead * reach).astype(int)) + 14, atlas.size)
    rows, columns = np.meshgrid(np.arange(low[0], high[0]), np.arange(low[1], high[1]), indexing="ij")
    down = ((rows - start[0]) * ahead[0] + (columns - start[1]) * ahead[1]) / dense
    aside = ((columns - start[1]) * ahead[0] - (rows - start[0]) * ahead[1]) * atlas.pixel
    turns = random.random(4)
    aside = aside - 0.004 * np.sin(9 * down + 7 * turns[0]) - 0.002 * np.sin(31 * down + 7 * turns[1])
    share = np.clip(down / long, 0, 1)
    spread = wide * (0.7 + 0.6 * turns[2]) * (1 + 1.7 * share)
    drawn = np.exp(-(aside / spread) ** 2) * (1 - share) ** 0.9 * (down > -0.004)
    core = (aside - 0.6 * spread * (turns[3] - 0.5)) / (0.35 * spread)
    thread = np.exp(-core ** 2) * (1 - share) ** 0.5 * (down > 0)
    window = np.s_[low[0]:high[0], low[1]:high[1]]
    same = atlas.painted[window]
    layer[window] = np.maximum(layer[window], force * np.clip(0.75 * drawn + 0.35 * thread, 0, 1) * same)


def smeared(atlas, places, along, flow, tail=0.11):
    """Dirt from many places: a dark trace on each and a tail that the air drags backwards, torn by `flow`."""
    size, random = atlas.size, noise.dice("smeared")
    spots, last = np.zeros((size, size), np.float32), None
    for place, force in places:
        pixel = atlas.find(place, 0.03)
        luck = force * (0.25 + 1.5 * random.random() ** 3)
        if pixel is not None and pixel != last:
            spots[pixel] = max(spots[pixel], luck)
            last = pixel
    if last is None:
        return spots
    total = 2.2 * noise.soften(spots, 1.3) * 2
    for flows, axis in ((along, 1), (1 - along, 0)):
        rear = atlas.back - np.roll(atlas.back, 2, axis)
        for sign in (1, -1):
            part = spots * flows * (np.sign(rear) == sign)
            if part.any():
                total += _tail(part, axis, sign, tail / atlas.pixel)
    torn = noise.step(flow, -1.0, 1.8)
    return np.clip(total * (0.35 + 0.65 * torn), 0, 1) * atlas.painted


def _tail(spots, axis, sign, long):
    """Every spot drawn out along an axis of the picture, fading over `long` pixels."""
    size = len(spots)
    steps = np.arange(size, dtype=np.float32)
    fade = np.exp(-steps / long) * (steps < 6 * long)
    fade = fade if sign > 0 else np.roll(fade[::-1], 1)
    thin = noise.soften(spots, 0.9)
    shape = (1, -1) if axis == 1 else (-1, 1)
    drawn = np.fft.irfft(np.fft.rfft(thin, axis=axis) * np.fft.rfft(fade).reshape(shape), size, axis=axis)
    return np.maximum(drawn, 0).astype(np.float32) * 1.4
