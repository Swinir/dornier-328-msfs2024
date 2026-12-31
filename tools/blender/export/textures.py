"""Which pictures each material has, how large one repeat is, and what the files are called. The exporter names the
files from this table, tools/blender/textures/ draws them and the checks look for them: change a material here only.

A file is DO328_<MATERIAL>_<MAP>.PNG with its side file DO328_<MATERIAL>_<MAP>.PNG.xml. The maps:
  ALBD  colour (sRGB); its fourth channel is how opaque a decal is
  COMP  occlusion (red), roughness (green), metal (blue), all linear
  NORM  relief, the DirectX way: green points down
  EMIS  where a lamp or a letter shines
  MASK  of a pane: scratches (red), ice (green), smudges (blue); its COMP has the reflection in the red channel
  SCRA  of a pane: the relief of fine scratches
  AO    of a whole part, not of a material: the shade in its corners, on the second texture coordinates (SHADED)
A material without ALBD takes the colour of materials.py, one without COMP its metal and roughness.

`tile` is the metres that one repeat of the picture covers. The exporter divides the texture coordinates (metres) by
it. None: the picture is a sheet and the coordinates (0 to 1) are left alone. `borrow` takes a map of another
material, so that plastics of three colours share one relief: the colour is then the material's own.
This file uses the standard library only: the checks read it outside Blender.
"""
from blender.materials import SCREENS

ALL = ("ALBD", "COMP", "NORM")
RELIEF = ("COMP", "NORM")
DARK = ("ALBD", "COMP", "EMIS")
# the pictures DO328_<NAME>_AO.PNG, baked on the finished scene -> the parts that share each
SHADED = {"GEAR": ("Gear",), "COCKPIT": ("Cockpit", "Seats")}


def entry(maps=(), tile=None, borrow=None, borrowed=RELIEF):
    """One row: the maps of its own, the size of a repeat, and the material that lends the maps in `borrowed`."""
    return {"maps": tuple(maps), "tile": tile, "borrow": borrow, "borrowed": tuple(borrowed) if borrow else ()}


TEXTURES = {
    # sheets
    "PAINT_BODY": entry(ALL),
    "PAINT_WINGS": entry(ALL),
    "PROPELLER": entry(ALL),              # one sheet for blades and spinner: tools/blender/propeller/sheet.py
    "TYRE": entry(ALL),                   # one straight strip: u once round the wheel, v from side wall to side wall
    "TOUCHED": entry(ALL),                # yokes, levers, buckles: tools/blender/textures/touched.py
    "DECAL_RIVETS": entry(ALL),           # rows of decals.ROWS: repeats along u, never along v
    "DECAL_SEAMS": entry(("ALBD",), None, "DECAL_RIVETS"),  # the same rows: dirt in the gaps, bare metal
    "DECAL_LABELS": entry(("ALBD", "COMP")),
    "DECAL_COCKPIT": entry(("ALBD", "COMP", "EMIS")),
    "DECAL_LEGEND": entry((), None, "DECAL_COCKPIT", ("ALBD", "COMP", "EMIS")),  # the lit words of buttons: same sheet
    "DECAL_DIRT": entry(("ALBD", "COMP"), 1.0),
    "DECAL_WORN_BODY": entry(("ALBD", "COMP")),    # on the texture coordinates of PAINT_BODY
    "DECAL_WORN_WINGS": entry(("ALBD", "COMP")),
    "DECAL_REGISTRATION": entry(("ALBD",)),     # nothing to see: the sim puts its own picture there
    "SCREEN_IDLE": entry(DARK),           # a display that is switched off, for all screens
    # panes
    "WINDSCREEN": entry(("COMP", "MASK", "SCRA"), 0.5),
    "CABIN_WINDOW": entry(("COMP", "MASK"), 0.5),
    # repeating, outside
    "PAINT_WHITE": entry(RELIEF, 0.5),
    "PAINT_GREY": entry((), 0.5, "PAINT_WHITE"),
    "PRIMER": entry(ALL, 0.5),
    "BARE_METAL": entry(ALL, 0.5),
    "STEEL": entry(ALL, 0.25),
    "CHROME": entry(),
    "CADMIUM": entry(ALL, 0.25),
    "EXHAUST": entry(ALL, 0.5),
    "RUBBER": entry(ALL, 0.25),
    "DEICE_BOOT": entry(ALL, 0.5),
    "BLACK": entry((), 0.25, "PLASTIC_BLACK"),
    "RED": entry((), 0.25, "PLASTIC_BLACK"),
    "ORANGE": entry((), 0.25, "PLASTIC_BLACK"),
    "REFLECTOR": entry(),
    # repeating, cockpit and cabin
    "PANEL": entry(ALL, 0.25),
    "PANEL_BLUE": entry((), 0.25, "PANEL"),
    "YOKE_BLUE": entry((), 0.25, "PANEL"),
    "PANEL_DARK": entry((), 0.25, "PANEL"),
    "TRIM_LIGHT": entry(ALL, 0.5),
    "TRIM_TURQUOISE": entry((), 0.5, "TRIM_LIGHT"),
    "LINE_YELLOW": entry((), 0.25, "PLASTIC_BLACK"),
    "LINE_GREEN": entry((), 0.25, "PLASTIC_BLACK"),
    "LINE_BLUE": entry((), 0.25, "PLASTIC_BLACK"),
    "LINE_RED": entry((), 0.25, "PLASTIC_BLACK"),
    "COPPER": entry((), 0.25, "STEEL"),
    "LEVER_GREY": entry((), 0.25, "PLASTIC_BLACK"),
    "PLASTIC_BLACK": entry(RELIEF, 0.25),
    "PLASTIC_GREY": entry((), 0.25, "PLASTIC_BLACK"),
    "PLASTIC_TEAL": entry((), 0.25, "PLASTIC_BLACK"),
    "PLASTIC_WHITE": entry((), 0.25, "PLASTIC_BLACK"),
    "GLARESHIELD": entry(ALL, 0.25),
    "FABRIC": entry(ALL, 0.25),
    "SHEEPSKIN": entry(ALL, 0.25),
    "LEATHER": entry(ALL, 0.5),
    "BELT": entry(ALL, 0.10),
    "CARPET": entry(ALL, 0.5),
}
TEXTURES.update({"SCREEN_" + name: entry((), None, "SCREEN_IDLE", DARK) for name in SCREENS})
# Everything else (glass, lamps) has no picture: its look is numbers only.

MAPS = ("ALBD", "COMP", "NORM", "EMIS", "MASK", "SCRA", "AO")


def file_name(material, name):
    """The picture's file name."""
    return "DO328_%s_%s.PNG" % (material, name)


def shade(part):
    """The file with a part's baked shade, by the part's name in capitals; one without any never asks for it."""
    return file_name(next((sheet for sheet, users in SHADED.items() if part.title() in users), part), "AO")


def pictures(material):
    """The material's pictures as {map: file name}, its own and the borrowed ones."""
    row = TEXTURES.get(material)
    if row is None:
        return {}
    found = {name: file_name(material, name) for name in row["maps"]}
    found.update({name: file_name(row["borrow"], name) for name in row["borrowed"]})
    return found


def own_files():
    """Every picture that has to be drawn, as {file name: (material, map)}."""
    return {file_name(material, name): (material, name) for material, row in TEXTURES.items() for name in row["maps"]}


def tile(material):
    """The metres one repeat covers, or None for a sheet."""
    return TEXTURES.get(material, {}).get("tile")
