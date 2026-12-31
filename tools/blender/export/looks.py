"""What each kind of material in materials.py becomes in the sim: the material entries of the glTF files.

The sim's own shaders are asked for by extensions. Where the documentation and the SDK's sample aircraft disagree on a
name, the sample's is written (its list is in tests/gltf_test.py); the names of keys are those the SDK's own exporter
writes. Every choice that only the sim can confirm has a comment that starts with CHECK. Standard library only.
"""
from blender.export import textures, tints
from blender.materials import LENS_ALPHA, MATERIALS

# What shines in another colour than it has: the panels' white lamps, as photos of the dimmed cockpit show them.
GLOW = {"LIGHT_WHITE_PANELS": (1.0, 0.70, 0.46)}
# How bright a thing shines, in candela per square metre: the sim takes emissiveFactor as colour times this. Estimates
# from the documentation's examples. The screens' dimmers start at half, which leaves about half of this light; at 1000
# a grey veil lay over the picture by day, and at 3000 it was hard to read in the sun (seen in the sim, 2026-12-30 and
# 31). At night brightness() in avionics/src/kit/sim.ts takes most of it back, by the sim's light sensor. The words in
# the buttons and the panels' lamps could hardly be told from dark ones by day at 1000 (seen on 2026-12-31); NIGHT on the
# switch ANNUN dims them.
# CHECK: tune them in the sim, readable at noon and not blinding at night.
LUMINANCE = {"SCREEN": 12000.0, "LETTERING": 1000.0, "LEGEND": 5000.0, "LAMP": 1000.0, "PANELS": 5000.0,
             "BEACON": 1000.0, "STROBE": 1000.0, "TAXI": 90000.0, "LANDING": 200000.0}
# Word in a lamp's node -> its row above. A lamp's material is LIGHT_<COLOUR>_<ROW>, one for each brightness.
LAMPS = {"LANDING": "LANDING", "NOSE_LAMP": "TAXI", "TAXI": "TAXI", "BEACON": "BEACON", "STROBE": "STROBE",
         "PANELS_": "PANELS"}
NOT_REPEATING = {"clampUVX": True, "clampUVY": True}
REPEATING = {"clampUVX": False, "clampUVY": False}
ALONG_U = {"clampUVX": False, "clampUVY": True}   # rows of rivets, the tread of a tyre
# How strongly a decal changes what lies under it: colour, metal, roughness, relief, shine, occlusion.
RELIEF_ONLY = (0.0, 0.0, 0.0, 1.0, 0.0, 0.0)      # painted rivets: the documentation's own numbers
ALL = (1.0, 1.0, 1.0, 1.0, 0.0, 1.0)              # seams: opaque only where there is dirt or bare metal
ALL_BUT_RELIEF = (1.0, 1.0, 1.0, 0.0, 1.0, 0.0)   # lettering: the skin's relief stays
DIRT = (1.0, 0.0, 1.0, 0.0, 0.0, 0.0)
WORN = (1.0, 1.0, 1.0, 0.0, 0.0, 0.0)             # chips show bare metal
# A word behind the dark face of a button: nearly unseen until it shines. The share of its colour is an estimate.
# CHECK: the sim adds its light in full although so little of its colour is laid on.
DARK_UNTIL_LIT = (0.05, 0.0, 0.0, 0.0, 1.0, 0.0)
FACTORS = ("baseColorBlendFactor", "metallicBlendFactor", "roughnessBlendFactor", "normalBlendFactor",
           "emissiveBlendFactor", "occlusionBlendFactor")
LIES_ON = {"decalChan0": True, "decalChan1": False, "decalChan2": True}  # scenery, terrain, aircraft: one must be on
DECALS = {  # material -> (factors, draw order: higher lies on top)
    "DECAL_RIVETS": (RELIEF_ONLY, 0), "DECAL_SEAMS": (ALL, 1), "DECAL_LABELS": (ALL_BUT_RELIEF, 10),
    "DECAL_COCKPIT": (ALL_BUT_RELIEF, 10), "DECAL_LEGEND": (DARK_UNTIL_LIT, 10), "DECAL_DIRT": (DIRT, 20),
    "DECAL_REGISTRATION": (ALL_BUT_RELIEF, 11),    # CHECK: the sim writes the aircraft's registration on it
    "DECAL_WORN_BODY": (WORN, 15), "DECAL_WORN_WINGS": (WORN, 15)}
LACQUER = {"clearcoatRoughnessFactor": 0.08, "clearcoatNormalFactor": 0.3}  # estimate: washed, not new
PANE_ALPHA = {"WINDSCREEN": 0.01, "CABIN_WINDOW": 0.03}  # the documentation starts at 0.01; cabin panes a little darker
COLLISION, OCCLUDER = "COLLISION", "OCCLUDER"  # of helper meshes that nobody sees: not in materials.py
SHADED = "_SHADED"  # ends the name of a material that also has the part's baked shade
# Materials whose colour is nearly another's, painted as that one: each material costs the sim a draw call a part.
JOINED = {"BLACK": "PLASTIC_BLACK", "LINE_RED": "RED", "PANEL": "PLASTIC_GREY"}
JOINED_INSIDE = {**JOINED, "CADMIUM": "STEEL", "REFLECTOR": "CHROME", "RUBBER": "GLARESHIELD"}  # there on small things
TYRES = {"TYRE_NOSE": "TYRE", "TYRE_LEFT": "TYRE", "TYRE_RIGHT": "TYRE"}  # one each: their textures turn apart


def lamp(name, node):
    """The material of a lamp, by its colour's material and the node it is on."""
    return "%s_%s" % (name, next((row for word, row in LAMPS.items() if word in node), "LAMP"))


def base(name):
    """The material of materials.py behind one that the exporter made: a tyre's, a lamp's, a seam's, a lit word's or
    one of the white ones."""
    if name.startswith("LIGHT_"):
        return "_".join(name.split("_")[:2])
    return {"DECAL_SEAMS": "DECAL_RIVETS", "DECAL_LEGEND": "DECAL_COCKPIT", **TYRES, **tints.LENDERS}.get(name, name)


def kind(name):
    return name if name in (COLLISION, OCCLUDER) else MATERIALS[base(name)][0]


def shaded(name):
    """Whether a material can have the part's baked shade: only what is opaque."""
    return kind(name) in ("tile", "strip", "paint")


def pictured(document, entry, name):
    """Adds the material's pictures, and its colour, metal and roughness where it has none."""
    colour, metal, rough = MATERIALS[name][1:] if name in MATERIALS else ((1, 1, 1), 0.0, 1.0)
    found = {place: document.texture(file) for place, file in textures.pictures(name).items()}
    surface = entry["pbrMetallicRoughness"] = {}
    if "ALBD" in found:
        surface["baseColorTexture"] = {"index": found["ALBD"]}
    else:
        surface["baseColorFactor"] = [round(value, 4) for value in colour] + [1.0]
    if "COMP" in found:
        surface["metallicRoughnessTexture"] = {"index": found["COMP"]}
        entry["occlusionTexture"] = {"index": found["COMP"]}
    else:
        surface.update(metallicFactor=float(metal), roughnessFactor=float(rough))
    if "NORM" in found:
        entry["normalTexture"] = {"index": found["NORM"]}
    if "EMIS" in found:
        entry.update(emissiveTexture={"index": found["EMIS"]},
                     emissiveFactor=[LUMINANCE["LEGEND" if name == "DECAL_LEGEND" else "LETTERING"]] * 3)


def painted(document, entry, name):
    pictured(document, entry, name)
    entry["extensions"] = {"ASOBO_material_clear_coat_v2": dict(LACQUER), "ASOBO_material_UV_options": NOT_REPEATING}


def tiled(document, entry, name):
    pictured(document, entry, base(name))
    if name in tints.LENDERS:
        entry["pbrMetallicRoughness"]["baseColorFactor"] = [1.0, 1.0, 1.0, 1.0]
    if name in TYRES:
        # The tyre's animation moves UVOffsetU, so the key must be there. CHECK: tread and rim turn the same way.
        entry["extensions"] = {"ASOBO_material_UV_options": dict(ALONG_U, UVOffsetU=0.0)}
    elif textures.pictures(base(name)):
        repeats = textures.tile(base(name)) is not None
        entry["extensions"] = {"ASOBO_material_UV_options": REPEATING if repeats else NOT_REPEATING}


def propeller(document, entry, name):
    """The sim's own shader turns and blurs what has this material: its kind is written in the extras."""
    pictured(document, entry, name)
    entry.update(alphaMode="OPAQUE", extras={"ASOBO_material_code": "Propeller"}, extensions={
        "ASOBO_material_UV_options": NOT_REPEATING, "ASOBO_material_shadow_options": {"noCastShadow": True}})


def decal(document, entry, name):
    pictured(document, entry, name)
    factors, order = DECALS[name]
    lying = dict(zip(FACTORS, factors), blendSharpnessFactor=1.0, mode="default", **LIES_ON)
    repeats = {"DECAL_RIVETS": ALONG_U, "DECAL_DIRT": REPEATING}.get(name, NOT_REPEATING)
    entry.update(alphaMode="BLEND", extensions={
        "ASOBO_material_geometry_decal": lying, "ASOBO_material_draw_order": {"drawOrderOffset": order},
        "ASOBO_material_UV_options": repeats})


def glass(document, entry, name):
    colour, metal, rough = MATERIALS[name][1:]
    entry.update(alphaMode="BLEND", pbrMetallicRoughness={
        "baseColorFactor": list(colour) + [LENS_ALPHA.get(name, 0.15)], "metallicFactor": metal, "roughnessFactor": rough})
    # glassWidth is millimetres / 100. 0, the exporter's own start value: thin panes that bend nothing.
    entry["extensions"] = {"ASOBO_material_glass_v2": {"glassWidth": 0.0},
                           "ASOBO_material_shadow_options": {"noCastShadow": True}}


def windscreen(document, entry, name, inside):
    pictured(document, entry, name)
    entry["alphaMode"] = "BLEND"
    entry["pbrMetallicRoughness"].update(baseColorFactor=[1.0, 1.0, 1.0, PANE_ALPHA[name]])
    files = textures.pictures(name)
    # The panes' vertex colours say where the mask shows. No insects or wiper mask yet: their pictures are not drawn.
    # CHECK: scratches, smudges and ice show, and the scratches are as fine as on the real panes.
    scratches = {"scratchesNormalTexture": {"index": document.texture(files["SCRA"])}, "microScratchesTiling": 1.0,
                 "microScratchesStrength": 0.5} if "SCRA" in files else {"enabled": True}
    entry["extensions"] = {
        "ASOBO_material_windshield_v3": scratches,
        "ASOBO_material_detail_map": {"UVScale": 1.0, "detailColorTexture": {"index": document.texture(files["MASK"])}},
        "ASOBO_material_UV_options": REPEATING,
        "ASOBO_material_rain_options": {"rainDropScale": 1.0, "rainDropSide": inside},
        "ASOBO_material_shadow_options": {"noCastShadow": True}}


def shining(document, entry, name, screen):
    """A lamp or a screen: dark by itself. The behaviour code turns a lamp on and off, from 0 to this brightness."""
    if screen:  # its pictures show it switched off, until the sim draws on it
        pictured(document, entry, name)
        entry.update(emissiveFactor=[LUMINANCE["SCREEN"]] * 3, extensions={"ASOBO_material_UV_options": NOT_REPEATING})
        return
    colour = [float(value) for value in MATERIALS[base(name)][1]]
    entry["pbrMetallicRoughness"] = {"baseColorFactor": colour + [1.0], "metallicFactor": 0.0,
                                     "roughnessFactor": MATERIALS[base(name)][3]}
    bright = LUMINANCE[name.split("_")[-1]]
    entry["emissiveFactor"] = [round(value * bright, 3) for value in GLOW.get(name, colour)]


def entry(document, name, inside=False, shade=None):
    """The number of the material in the document, made when it is not there yet. `inside` is for panes that are
    looked at from the cockpit, `shade` the picture of the part's baked shade."""
    made, what = {"name": name}, kind(name)
    if name == "PROPELLER":
        propeller(document, made, name)
    elif what == "paint":
        painted(document, made, name)
    elif what in ("tile", "strip", "plain"):
        tiled(document, made, name)
    elif what == "decal":
        decal(document, made, name)
    elif what == "glass":
        glass(document, made, name)
    elif what == "windscreen":
        windscreen(document, made, name, inside)
    elif what in ("light", "screen"):
        shining(document, made, name, what == "screen")
    elif what in (COLLISION, OCCLUDER):
        made["pbrMetallicRoughness"] = {"baseColorFactor": [1.0, 1.0, 1.0, 1.0]}
        made["extensions"] = {"ASOBO_material_invisible": {"enabled": True}, "ASOBO_tags": {"tags": ["Collision"]}} \
            if what == COLLISION else {"ASOBO_material_environment_occluder": {"enabled": True}}
    else:
        raise ValueError("%s: nothing is written for a material of the kind %s" % (name, what))
    if shade:
        made["name"] += SHADED
        made.setdefault("extensions", {})["ASOBO_extra_occlusion"] = {
            "extraOcclusionTexture": {"index": document.texture(shade), "texCoord": 1}}
    return document.material(made)
