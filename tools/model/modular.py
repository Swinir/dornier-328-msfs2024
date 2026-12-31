"""Writes the text files that make one aircraft out of the part models. Usage: python tools/model/modular.py [folder]

`folder` is the aircraft's (project/PackageSources/SimObjects/Airplanes/Do328-110 without one). It holds one folder a
part, attachments/swinir/<Part>/model/, with the glTF files that tools/blender/build_aircraft.py wrote. Written are:

  attachments/swinir/<Part>/model/<Part>.xml   the part's levels of detail and its behaviour code
  attachments/swinir/<Part>/attachment.cfg     the tag by which a livery finds the part
  attachments/swinir/<Part>/config/systems.cfg   the lights on a moving part of it, where there are any
  attachments/swinir/Panels/panel/panel.cfg    the pages of avionics/ that fill its screens
  attachments/swinir/Body/panel/panel.cfg      where the simulator writes the registration
  common/model/model.cfg, exterior.xml, interior.xml, Do328_BASE.gltf   the empty base that carries the parts
  config/attached_objects.cfg of the preset    which parts hang on the base

The documentation calls the parts SimAttachments. The base is an empty model: the simulator never hides one, and each
part picks its own level of detail. All parts stand in the aircraft's own axes, so none needs an offset.
"""
import json
import math
import pathlib
import sys

if __package__ in (None, ""):
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from model import behaviours, document, panel_cfg, part_lights, tablet  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
AIRCRAFT = ROOT / "project" / "PackageSources" / "SimObjects" / "Airplanes" / "Do328-110"
COMPANY, PRESET, BASE, NODE = "swinir", "presets/swinir/passenger", "Do328_BASE", "Do328"
PARTS = {  # part -> the model it hangs on
    "Body": "exterior", "Wing": "exterior", "Tail": "exterior", "Nacelle": "exterior", "Propeller": "exterior",
    "Gear": "exterior", "Cockpit": "interior", "Seats": "interior", "Panels": "interior", "Cabin": "interior"}
TEXTURES = "../../../../common/texture/"  # from a part's model folder to the shared textures
# The sim's curve at the setting High: (vertices, smallest height on screen in % at which they may show). Page
# models-and-textures/modeling/lods/lod-selection-system of the 2024 documentation.
CURVE = ((1000, 0), (2500, 1), (5000, 2), (30000, 12), (60000, 24), (150000, 60), (250000, 100), (500000, 141.4))
LEAST = (7, 6, 5, 4, 3, 2, 1)  # the least height that the same page's example gives each level, nearest first


def height(vertices):
    """The smallest height on screen, in %, at which the sim shows a model with this many vertices."""
    for (few, low), (many, high) in zip(CURVE, CURVE[1:]):
        if vertices <= many:
            return max(0.0, low + (high - low) * (vertices - few) / (many - few))
    return CURVE[-1][1] * vertices / CURVE[-1][0]


def vertices_of(model):
    """How many vertices a document's meshes have."""
    return sum(model["accessors"][primitive["attributes"]["POSITION"]]["count"]
               for mesh in model.get("meshes", ()) for primitive in mesh["primitives"])


def levels(folder):
    """The part's levels as [(file, document, smallest height on screen or None for the last)], nearest first."""
    files = sorted(folder.glob("Do328_*_LOD??.gltf"))
    models = [json.loads(file.read_text(encoding="utf-8")) for file in files]
    sizes = [max(math.ceil(height(vertices_of(model))), least) for model, least in zip(models, LEAST)]
    for at in range(len(sizes) - 2, -1, -1):  # each level shows from a greater height than the next
        sizes[at] = max(sizes[at], sizes[at + 1] + 1)
    return [(file.name, model, size) for file, model, size in zip(files, models, sizes[:-1] + [None])]


def lamps_of(model):
    """The nodes whose mesh shines: lamps, lit words of buttons and the panels' lettering."""
    materials = {at for at, material in enumerate(model.get("materials", ()))
                 if material["name"].startswith(("LIGHT_", "DECAL_LEGEND", "DECAL_COCKPIT"))}
    return [node["name"] for node in model["nodes"] if "mesh" in node
            and any(primitive["material"] in materials for primitive in model["meshes"][node["mesh"]]["primitives"])]


def xml(rows, code=()):
    """A model's XML from [(file, smallest height or None)] and the lines of its behaviour code."""
    lines = ['<?xml version="1.0" encoding="utf-8"?>', "<ModelInfo>", "\t<!-- %s -->" % behaviours.WRITTEN_BY,
             "\t<LODS>"]
    for file, size in rows:
        lines.append('\t\t<LOD %sModelFile="%s"/>' % ("" if size is None else 'minSize="%g" ' % size, file))
    return "\n".join(lines + ["\t</LODS>"] + list(code) + ["</ModelInfo>"]) + "\n"


def part_xml(found, side):
    nearest = found[0][1]
    clips = [one["name"] for one in nearest.get("animations", ())]
    names = [node["name"] for node in nearest["nodes"]]
    return xml([(file, size) for file, _, size in found], behaviours.code(side, clips, lamps_of(nearest), names))


def attached(parts):
    """attached_objects.cfg: the sections are numbered from 0. The base has no level of detail to speak of, so the
    smallest size of a level that carries parts, 10 by default, has to be 0. An offset counts from the node when one is
    named, from the datum of flight_model.cfg otherwise: the base's node stands at the model's origin.

    always_execute_model_behavior stays at its default, 0: the code of Cockpit and Panels moves, lights and clicks only
    what is seen there, so it may rest while they are hidden. The wipers' code is in a part of the outside. Code that
    has to run always, such as a system, does not belong in a model."""
    lines = ["; " + behaviours.WRITTEN_BY, "[VERSION]", "major = 1", "minor = 1"]
    for number, part in enumerate(parts):
        lines += ["", "[SIM_ATTACHMENT.%d]" % number, 'alias = "%s"' % part,
                  'attachment_root = "SimObjects/Airplanes/Do328-110/attachments/%s/%s"' % (COMPANY, part),
                  'attachment_file = "model/%s.xml"' % part, 'attach_to_model = "%s"' % PARTS[part],
                  "attach_to_model_minsize = 0", 'attach_to_node = "%s"' % NODE, "attach_offset = 0, 0, 0"]
    if "Cockpit" in parts:
        lines += tablet.section(len(parts))
    return "\n".join(lines) + "\n"


def base():
    """The empty model on which the parts hang, with the node for the captain's tablet."""
    made = document.Document()
    made.node(tablet.NODE, made.node(NODE), tablet.place(), tablet.turned())
    return made.finish(BASE + ".bin")


MODEL_CFG = "\n".join([
    "; " + behaviours.WRITTEN_BY, "[model.options]", "withExterior_showInterior=true",
    "withExterior_showInterior_hideFirstLod=true", "withInterior_forceFirstLod=true", "withInterior_showExterior=true",
    "", "[models]", "exterior = exterior.xml", "interior = interior.xml"]) + "\n"


def files(aircraft):
    """Every text file, as {path from the aircraft's folder: text}, for the parts that are there."""
    found, present = {}, []
    for part, side in PARTS.items():
        rows = levels(aircraft / "attachments" / COMPANY / part / "model")
        if rows:
            present.append(part)
            home = "attachments/%s/%s/" % (COMPANY, part)
            found[home + "model/%s.xml" % part] = part_xml(rows, side)
            found[home + "attachment.cfg"] = "; %s\n[VERSION]\nmajor = 1\nminor = 1\n\n[TAGS]\ntag.0 = %s\n" % (
                behaviours.WRITTEN_BY, part.lower())
            lights = part_lights.config(behaviours.load(), {node["name"] for node in rows[0][1]["nodes"]},
                                        behaviours.WRITTEN_BY)
            if lights:
                found[home + "config/systems.cfg"] = lights
            if part == "Panels":
                found[home + "panel/panel.cfg"] = panel_cfg.text(panel_cfg.screens(), behaviours.WRITTEN_BY)
            if part == "Body":
                found[home + "panel/panel.cfg"] = panel_cfg.registration(behaviours.WRITTEN_BY)
    for side in ("exterior", "interior"):
        found["common/model/%s.xml" % side] = xml([(BASE + ".gltf", None)])
    found["common/model/%s.gltf" % BASE] = json.dumps(base()[0], indent="\t") + "\n"
    found["common/model/model.cfg"] = MODEL_CFG
    found[PRESET + "/config/attached_objects.cfg"] = attached(present)
    return found


def write(aircraft=AIRCRAFT):
    found = files(aircraft)
    for name, text in found.items():
        (aircraft / name).parent.mkdir(parents=True, exist_ok=True)
        (aircraft / name).write_text(text, encoding="utf-8", newline="\n")
    return found


if __name__ == "__main__":
    for written in write(*map(pathlib.Path, sys.argv[1:2])):
        print(written)
