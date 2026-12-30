"""Checks the aircraft's model files together: every part's levels of detail, their XML and their textures.

rules.py checks one glTF file against the format. Here are the simulator's own limits and what has to agree between
files. problems() names what is wrong as sentences. Nothing means the files agree with the documentation; it does not
mean that the simulator accepts them. Usage: python tools/model/model_files.py [aircraft folder [texture folder]]
"""
import array
import json
import math
import pathlib
import re
import sys

if __package__ in (None, ""):
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from model import behaviours, controls, modular, reader, rules  # noqa: E402
from model.model_keys import unknown  # noqa: E402

# The documentation's limits for a whole aircraft, nearest level first: triangles inside and outside together, materials
# on each side. Pages models-and-textures/modeling/aircraft/aircraft-modeling-general-principles and airframe/
# airframe-lods. Vertices are limited for each file by its height on the screen: modular.CURVE.
CAPS = ((1500000, 65), (700000, 60), (350000, 40), (100000, 20), (50000, 20))
# The documentation wants few draw calls and names no number: these are ours, a little above what the aircraft has, so
# that it does not grow unseen. One mesh and material is one.
MOST_PIECES = (1900, 600, 330, 200, 110)
MOST_VERTICES = 250000  # of one file: with more it never shows while it is smaller than the screen
LAST = {"triangles": 100, "vertices": 150, "materials": 1}
MOST_LEVELS = 7
CLOSE = 2           # levels that are looked at closely: in the others texture coordinates may be coarse
FARTHEST_UV = 16.0  # 16-bit floats: beyond this a step is over 8 points of a texture 1,024 points wide
UNSEEN = {"COLLISION", "OCCLUDER"}  # materials of helper meshes, for the nearest level only
GLASS = ("WINDSCREEN", "CABIN_WINDOW", "LAMP_GLASS", "SCREEN_GLASS")


def triangles_of(model):
    return sum(model["accessors"][primitive["indices"]]["count"] // 3
               for mesh in model.get("meshes", ()) for primitive in mesh["primitives"])


def pieces_of(model):
    return sum(len(mesh["primitives"]) for mesh in model.get("meshes", ()))


def numbers(model, data, accessor):
    """The numbers of an accessor of floats, as they lie in the .bin."""
    entry = model["accessors"][accessor]
    start = model["bufferViews"][entry["bufferView"]].get("byteOffset", 0) + entry.get("byteOffset", 0)
    return array.array("f", data[start:start + 4 * reader.WIDTHS[entry["type"]] * entry["count"]])


def drawn_on(material):
    """Whether a material shows a picture on the first texture coordinates: a texture, or what the sim draws on a
    screen. The baked shade lies on the second ones."""
    name, text = material["name"], json.dumps(material).replace("extraOcclusionTexture", "")
    return "Texture" in text or name.startswith("SCREEN_") and not name.startswith(GLASS)


def one_file(name, model, data, farthest_uv=FARTHEST_UV):
    """What is wrong inside one glTF file, beyond the format's rules."""
    found = ["%s: %s" % (name, sentence) for sentence in rules.problems(model, data) + unknown(model)]
    for number, entry in enumerate(model.get("accessors", ())):
        if entry["componentType"] == 5126 and not all(map(math.isfinite, numbers(model, data, number))):
            found.append("%s: accessor %d holds something that is no number" % (name, number))
    names = [node["name"] for node in model["nodes"]]
    found += ["%s: two nodes are called %s" % (name, one) for one in sorted({n for n in names if names.count(n) > 1})]
    for mesh in model.get("meshes", ()):
        painted = {model["materials"][primitive["material"]]["name"] for primitive in mesh["primitives"]}
        if any(one.startswith("DECAL_") for one in painted) and any(one.startswith(GLASS) for one in painted):
            found.append("%s: %s has a decal on glass, where the simulator does not draw it" % (name, mesh["name"]))
        for primitive in mesh["primitives"]:
            material = model["materials"][primitive["material"]]
            where = "%s: %s, %s: " % (name, mesh["name"], material["name"])
            far = max(map(abs, numbers(model, data, primitive["attributes"]["TEXCOORD_0"])))
            if far > farthest_uv:
                found.append(where + "texture coordinates reach %.0f, wanted %.0f at most" % (far, farthest_uv))
            if far == 0 and drawn_on(material):
                found.append(where + "all texture coordinates are 0")
    return found


def clips(model):
    return {one["name"] for one in model.get("animations", ())}


def between_levels(part, side, rows):
    """What is wrong between the levels of one part."""
    found, sizes = [], [modular.vertices_of(model) for _, model, _ in rows]
    if len(rows) > MOST_LEVELS:
        found.append("%s: %d levels of detail, the simulator takes %d" % (part, len(rows), MOST_LEVELS))
    for (file, _, _), one, other in zip(rows[1:], sizes, sizes[1:]):
        if other >= one:
            found.append("%s: %d vertices, no fewer than the level before it (%d)" % (file, other, one))
    found += ["%s: %d vertices, wanted %d at most" % (file, count, MOST_VERTICES)
              for (file, _, _), count in zip(rows, sizes) if count > MOST_VERTICES]
    file, model, _ = rows[-1]
    counts = {"triangles": triangles_of(model), "vertices": sizes[-1], "materials": len(model.get("materials", ()))}
    found += ["%s: the farthest level has %d %s, wanted %d at most" % (file, counts[what], what, most)
              for what, most in LAST.items() if counts[what] > most]
    for file, model, _ in rows[1:]:
        helpers = UNSEEN & {material["name"] for material in model.get("materials", ())}
        found += ["%s: %s belongs in the nearest level only" % (file, one) for one in sorted(helpers)]
    for file, model, _ in rows[1:-1] if side == "exterior" else ():
        lost = clips(rows[0][1]) - clips(model)
        if lost:
            found.append("%s: does not move %s" % (file, ", ".join(sorted(lost))))
    return found


def xml_and_model(part, xml, rows):
    """What the XML and the glTF files do not agree on."""
    found, names = [], {node["name"] for _, model, _ in rows for node in model["nodes"]}
    there = set(re.findall(r"<ANIM_NAME>(\w+)</ANIM_NAME>", xml))
    here = clips(rows[0][1])
    found += ["%s.xml: moves %s, which is not in the model" % (part, one) for one in sorted(there - here)]
    found += ["%s.xml: nothing moves %s" % (part, one) for one in sorted(here - there)]
    used = set(re.findall(r"<(?:NODE_ID|NODE_VISIBLE_AT_\w+)>(\w+)<", xml))
    found += ["%s.xml: names the node %s, which is not in the model" % (part, one) for one in sorted(used - names)]
    listed = re.findall(r'<LOD (?:minSize="([\d.]+)" )?ModelFile="([^"]+)"/>', xml)
    if [file for _, file in listed] != [file for file, _, _ in rows]:
        found.append("%s.xml: its levels are not the files of the folder" % part)
    for (size, file), (_, model, _) in zip(listed, rows):
        least = modular.height(modular.vertices_of(model))
        if size and float(size) < least:
            found.append("%s.xml: shows %s from %s %%, its vertices allow it from %.1f %%" % (part, file, size, least))
    return found


def textures(models, folder):
    """The pictures that the models name and the folder lacks, or that lack their side file."""
    named = {image["uri"].rsplit("/", 1)[-1] for model in models for image in model.get("images", ())}
    return ["texture %s: not in %s" % (one + end, folder.name) for one in sorted(named) for end in ("", ".xml")
            if not (folder / (one + end)).is_file()]


def over_caps(whole):
    """Where the parts together have too much. `whole` is {(side, level): (triangles, names of
    materials, pieces)}."""
    found = []
    for number, (triangles, materials) in enumerate(CAPS):
        count = sum(own for (_, level), (own, _, _) in whole.items() if level == number)
        if count > triangles:
            found.append("level %d of all parts: %d triangles, wanted %d at most" % (number, count, triangles))
        pieces = sum(own for (_, level), (_, _, own) in whole.items() if level == number)
        if pieces > MOST_PIECES[number]:
            found.append("level %d of all parts: %d pieces, wanted %d at most" % (number, pieces, MOST_PIECES[number]))
        found += ["level %d of the %s: %d materials, wanted %d at most" % (number, side, len(names), materials)
                  for (side, level), (_, names, _) in whole.items() if level == number and len(names) > materials]
    return found


def problems(aircraft, texture_folder=None):
    """Everything that is wrong with the parts in an aircraft's folder, as sentences."""
    found, models, whole = [], [], {}
    for part, side in modular.PARTS.items():
        folder = aircraft / "attachments" / modular.COMPANY / part / "model"
        rows = modular.levels(folder)
        if not rows:
            continue
        for number, (file, model, _) in enumerate(rows):
            data = folder / file.replace(".gltf", ".bin")
            found += one_file(file, model, data.read_bytes() if data.is_file() else b"",
                              FARTHEST_UV if number < CLOSE else math.inf)
            models.append(model)
            if number < len(rows) - 1:
                triangles, names, pieces = whole.get((side, number), (0, set(), 0))
                whole[side, number] = (triangles + triangles_of(model),
                                       names | {one["name"] for one in model.get("materials", ())},
                                       pieces + pieces_of(model))
        xml = folder / (part + ".xml")
        nearest = rows[0][1]
        found += between_levels(part, side, rows) + behaviours.loose_ends(clips(nearest), modular.lamps_of(nearest))
        found += xml_and_model(part, xml.read_text(encoding="utf-8"), rows) if xml.is_file() else [
            "%s: has no %s" % (part, xml.name)]
    if (aircraft / "attachments" / modular.COMPANY / "Panels").is_dir():
        there = set().union(*map(clips, models))
        found += ["control %s: its animation is in no model" % one["clip"] for one in controls.load()["controls"]
                  if one["clip"] not in there]
    return found + over_caps(whole) + textures(models, texture_folder or aircraft / "common" / "texture")


if __name__ == "__main__":
    wrong = problems(*map(pathlib.Path, sys.argv[1:3] or [modular.AIRCRAFT]))
    print("\n".join(wrong) or "The model files agree.")
    sys.exit(bool(wrong))
