"""The repeating textures: which function makes which material. How many metres a tile covers and which maps a
material has stands in the exporter's table, export/textures.py."""
from blender.export.textures import TEXTURES
from blender.materials import MATERIALS
from blender.textures import cloth, metals, paints, pictures, plastics
from blender.textures.tile import Tile

MAKERS = {**paints.MAKERS, **metals.MAKERS, **cloth.MAKERS, **plastics.MAKERS}
SIZES = {"FABRIC": 2048, "LEATHER": 2048, "PANEL": 2048, "TRIM_LIGHT": 2048}    # pixels, 1024 for the others


def make(name):
    """Writes the pictures of one repeating material: those the exporter's table asks for."""
    row, (_, base, _, rough) = TEXTURES[name], MATERIALS[name]
    tile = Tile(name, SIZES.get(name, 1024), row["tile"] or 0.5)
    return pictures.surface(name, maps=row["maps"], pixel=1 / tile.dense, **MAKERS[name](tile, base, rough))
