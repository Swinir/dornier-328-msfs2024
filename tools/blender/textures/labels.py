"""Draws the lettering that decals.label() asked for: one sheet for each decal material, each distinct text once.

make() goes over all objects with obj["label"], packs their patches into a sheet, moves their texture coordinates
there and writes the pictures. It may run again on the same scene: the place given to an object is remembered.
"""
import json

import bpy
import numpy as np

from blender.textures import letters, noise, pictures
from blender.textures.packing import pack
from blender.textures.tile import mix

EDGE = 4            # pixels kept free round a patch, so that neighbours do not bleed in when it is seen from afar
LARGEST = 4096
RED, PLATE, LIGHT = (0.62, 0.015, 0.012), (0.012, 0.012, 0.013), (0.80, 0.80, 0.77)
# pixels per metre wanted: at least so many, and at least so many for the height of a capital
SHARP = {"DECAL_COCKPIT": (8000, 24), "DECAL_LABELS": (1000, 48)}


def gather(material):
    """The scene's labels on this material: {what it says and looks like: [objects]}, in a fixed order."""
    found = {}
    for thing in sorted(bpy.data.objects, key=lambda one: one.name):
        if "label" in thing and any(slot.name == material for slot in thing.material_slots):
            found.setdefault(thing["label"], []).append(thing)
    return dict(sorted(found.items()))


def arrange(material, looks):
    """Places every patch on the smallest square sheet that holds them. Gives the sheet's size and a list of
    (left, bottom, width, height) in pixels, less sharp than wanted if even the largest sheet is too small."""
    dense, least = SHARP[material]
    shrink = 1.0
    while True:
        sizes = []
        for look in looks:
            scale = max(dense, least / look["height"]) * shrink
            sizes.append(tuple(int(min(LARGEST - 2 * EDGE, round(side * scale))) + 2 * EDGE for side in look["size"]))
        side = 256
        while side <= LARGEST:
            places = pack(sizes, side)
            if places:
                return side, [(x + EDGE, y + EDGE, w - 2 * EDGE, h - 2 * EDGE)
                              for (x, y), (w, h) in zip(places, sizes)]
            side *= 2
        shrink *= 0.95


def lines(look, place):
    """The pieces of text of one patch, as letters.draw() takes them."""
    left, bottom, width, height = place
    capital = look["height"] * height / look["size"][1]
    room = width - capital * (0.5 if look["style"] in ("plain", "lit") else 0.85)
    for number, text in enumerate(look["text"].split("\n")):
        if text.strip():
            yield dict(text=text, x=left + width / 2, high=capital, wide=room, bold=0.5,
                       y=bottom + height - capital * (1.45 * (number + 0.5) + 0.175))


def frame(shape, thick, corner):
    """How far each pixel of a patch lies inside its rounded edge, and a line of this thickness along the edge."""
    high, wide = shape
    x = np.abs(np.arange(wide) + 0.5 - wide / 2)[None, :] - wide / 2 + corner
    y = np.abs(np.arange(high) + 0.5 - high / 2)[:, None] - high / 2 + corner
    out = np.hypot(np.maximum(x, 0), np.maximum(y, 0)) + np.minimum(np.maximum(x, y), 0) - corner
    inside = np.clip(-out, 0, 1)
    return inside, inside * np.clip(out + thick + 0.5, 0, 1)


def paint(look, text, capital):
    """Colour, opacity and light of one patch from the cover of its letters. sheet() gives the light the look's
    colour, or its `light` where that differs at night."""
    colour, style = np.float32(look["colour"]), look["style"]
    rgb, alpha, shine = np.empty((*text.shape, 3), np.float32), text, np.zeros_like(text)
    rgb[:] = colour
    if style in ("boxed", "red box"):
        _, line = frame(text.shape, max(1.5, capital * 0.11), capital * 0.18)
        alpha = np.maximum(text, line)
        if style == "red box":
            inside = frame(text.shape, capital * 0.24, 0)[1] > 0
            rgb = mix(rgb, RED, np.clip(noise.step(-text, -0.5, 0.0) * inside, 0, 1))
    elif style == "placard":
        inside, line = frame(text.shape, max(1.0, capital * 0.06), capital * 0.22)
        light = colour if colour.mean() > 0.25 else np.float32(LIGHT)
        rgb[:] = PLATE
        rgb = mix(rgb, light, np.maximum(text, 0.6 * line))
        alpha = inside
    elif style == "lit":
        shine = text
    return rgb, alpha, shine


def move(thing, place, side):
    """Puts an object's texture coordinates on its patch. They run from 0 to 1 over the patch when it is made."""
    layer = thing.data.uv_layers["UV1"]
    pairs = np.empty(len(layer.data) * 2, np.float32)
    layer.data.foreach_get("uv", pairs)
    pairs = pairs.reshape(-1, 2)
    before = np.float32(thing.get("label place", (0, 0, 1, 1)))
    after = np.float32(place) / side
    pairs = np.clip((pairs - before[:2]) / before[2:], 0, 1) * after[2:] + after[:2]
    layer.data.foreach_set("uv", pairs.ravel())
    thing["label place"] = [float(one) for one in after]


def sheet(material):
    """Writes the pictures of one decal material. Gives their paths: none when there is nothing to read."""
    found = gather(material)
    if not found:
        return []
    looks = [json.loads(one) for one in found]
    side, places = arrange(material, looks)
    text = letters.draw([line for look, place in zip(looks, places) for line in lines(look, place)], side, side)
    rgb, alpha = np.zeros((side, side, 3), np.float32), np.zeros((side, side), np.float32)
    shine = np.zeros((side, side, 3), np.float32)
    rgb[:] = 0.05
    moved = set()
    for look, (left, bottom, width, height), things in zip(looks, places, found.values()):
        patch = np.s_[side - bottom - height:side - bottom, left:left + width]
        wide = np.s_[side - bottom - height - EDGE:side - bottom + EDGE, left - EDGE:left + width + EDGE]
        drawn, cover, light = paint(look, text[patch], look["height"] * height / look["size"][1])
        rgb[wide] = np.pad(drawn, ((EDGE, EDGE), (EDGE, EDGE), (0, 0)), "edge")
        alpha[patch], shine[patch] = cover, light[..., None] * np.float32(look.get("light", look["colour"]))
        for thing in things:
            if thing.data.name not in moved:
                moved.add(thing.data.name)
                move(thing, (left, bottom, width, height), side)
    worn = noise.cloud(side, (material, "worn"), side / 40, side / 6, 0.5)
    alpha = alpha * (1 - 0.35 * noise.step(worn, 1.6, 3.0)) if material == "DECAL_LABELS" else alpha
    rough = 0.45 + 0.03 * worn
    made = [pictures.colour(material, rgb, alpha), pictures.comp(material, 1.0, rough, 0.0)]
    return made + ([pictures.light(material, shine)] if material == "DECAL_COCKPIT" else [])


def make():
    """Draws all lettering of the scene. Gives the paths of the pictures."""
    return [path for material in SHARP for path in sheet(material)]
