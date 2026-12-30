"""Pictures for the windscreen and the cabin windows, and the vertex colours that say where they show.

The sim's windshield material takes a mask with scratches (red), ice (green) and smudges (blue), each multiplied by a
vertex colour: red, alpha and blue (documentation, "Windshield And Windows"). A second one holds scratches that run
along u, which the sim turns and repeats. The exporter does not use them yet: make.py writes them only when asked.
"""
import numpy as np

from blender.textures import noise, pictures
from blender.textures.tile import Tile


def windscreen(name):
    """The mask (repeats every 0.5 m), the reflection picture and the fine scratches."""
    tile = Tile(name, 1024, 0.5)
    hair = tile.scratches("hair", 1400, 0.09, 0.45)
    arcs = tile.scratches("arcs", 260, 0.40, 0.5, 0.0, 0.35)    # grit under the wiper
    pits = tile.specks("pits", 900, 0.0003, 0.0009)
    wiped = noise.step(tile.cloud("wiped", 5, 90, 1.1, (3, 0.7)), 0.0, 2.6)
    film = noise.step(tile.cloud("film", 3, 40, 1.6), -0.6, 3.0)
    drops = tile.specks("drops", 160, 0.0015, 0.0050, 0.15)
    rim = np.clip(drops - noise.soften(drops, 2.0), 0, 1)
    scratched = np.clip(hair + 0.8 * arcs + pits, 0, 1)
    smudged = np.clip(0.55 * wiped + 0.35 * film + 0.75 * tile.touches(30) + 0.6 * rim, 0, 1)
    ice = np.clip(0.5 + 0.22 * noise.level(np.abs(tile.cloud("ice", 8, 300, 1.0))), 0, 1)
    dull = 0.02 + 0.10 * film + 0.12 * wiped
    along = noise.scratches(512, (name, "along"), 260, 0.5, 0.02, 0.0, 0.04)
    return [pictures.write(name, "MASK", pictures.bytes_of(np.dstack([scratched, ice, smudged]))),
            pictures.write(name, "COMP", pictures.bytes_of(np.dstack([1 - 0.25 * film, dull, 0 * dull]))),
            pictures.write(name, "SCRA", _bent(-0.00002 * along, 0.25 / 512))]


def cabin(name):
    """Acrylic: finely crazed and scratched by cleaning cloths, greasy where foreheads lean on it."""
    tile = Tile(name, 1024, 0.5)
    polish = tile.scratches("polish", 5200, 0.05, 0.8)
    _, edge, _ = tile.cells("crazing", 300, 0.95, tile.bend(40, 200, 0.002))
    crazed = (1 - noise.step(edge, 0.0, 0.05)) * noise.step(tile.cloud("where", 4, 14, 1.2), 0.4, 2.0)
    grease = np.clip(tile.touches(45) + noise.step(tile.cloud("lean", 6, 50, 1.6), 0.4, 2.6) * 0.6, 0, 1)
    scratched = np.clip(0.8 * polish + 0.4 * crazed, 0, 1)
    film = noise.step(tile.cloud("film", 4, 60, 1.5), -0.8, 3.0)
    return [pictures.write(name, "MASK", pictures.bytes_of(np.dstack([scratched, 0.5 + 0 * film, grease]))),
            pictures.write(name, "COMP", pictures.bytes_of(np.dstack([1 - 0.3 * film, 0.03 + 0.14 * film, 0 * film])))]


def _bent(height, pixel):
    across, up = pictures.slopes(height, pixel)
    return pictures.bytes_of(np.dstack([0.5 - across / 2, 0.5 + up / 2, np.ones_like(up)]))


def shade_panes(things, reach=0.10):
    """Paints the vertex colours of panes: red scratches, green secondary details, blue smudges, alpha ice. Dirt and
    ice gather along a pane's edge, `reach` metres deep; the middle is wiped clean."""
    for thing in things:
        data = thing.data
        used = np.zeros(len(data.edges), int)
        sides = np.empty(len(data.loops), int)
        data.loops.foreach_get("edge_index", sides)
        np.add.at(used, sides, 1)
        ends = np.array([edge.vertices[:] for edge in data.edges])
        points = np.array([vertex.co[:] for vertex in data.vertices])
        rim = points[np.unique(ends[used == 1])] if (used == 1).any() else points[:1] + 9
        far = np.array([np.linalg.norm(rim - point, axis=1).min() for point in points])
        near = 1 - noise.step(far, 0.0, reach)
        colours = np.stack([0.35 + 0.35 * near, near, 0.25 + 0.55 * near, 0.25 + 0.75 * near], 1).astype(np.float32)
        layer = data.color_attributes.get("Color") or data.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
        layer.data.foreach_set("color", colours.ravel())
        data.color_attributes.active_color = layer
