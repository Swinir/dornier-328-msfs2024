"""Puts a finished build into a project in place of the model that stood there. Usage:

  python tools/model/install.py BUILT [AIRCRAFT]

BUILT is what tools/blender/build_aircraft.py wrote, AIRCRAFT the aircraft's folder of a project. Without one, a fresh
copy of project/ is made in build/project/, which git ignores, and the model goes there: its pictures are too big for
the repository. So do the radar's terrain tiles, which tools/terrain/build.py made before. Copied are the glTF files, the pictures that they name, the parts' XML and tag files, the base model and
attached_objects.cfg. Of the old model only its own files go: those called Do328_* in the folders of models and
textures, and the XML and tags of parts that are no more. Of the configs only engines.cfg changes: it gets the lines
that name the propellers' nodes. A build with faults is not installed.
"""
import pathlib
import shutil
import sys

if __package__ in (None, ""):
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from model import behaviours, model_files, modular  # noqa: E402

PROJECT, COPY = modular.ROOT / "project", modular.ROOT / "build" / "project"
TILES = modular.ROOT / ".local" / "terrain" / "tiles"                                   # tools/terrain/build.py
LEFT = ("Packages", "PackagesMetadata", "PackageInt", "_PackageInt", "_PublishingGroupInt")  # what the sim's tool wrote
PARTS = "attachments/%s/" % modular.COMPANY
OLD = ("common/model/Do328_*", "common/texture/Do328_*", PARTS + "*/model/*.gltf", PARTS + "*/model/*.bin",
       *(PARTS + part + end for part in modular.PARTS for end in ("/model/%s.xml" % part, "/attachment.cfg")))


def wanted(built):
    """The paths of everything that belongs to the model, from the aircraft's folder."""
    found = set(modular.files(built))
    for part in modular.PARTS:
        folder = PARTS + part + "/model/"
        for name, model, _ in modular.levels(built / folder):
            found |= {folder + name} | {folder + one["uri"] for one in model.get("buffers", ())}
            found |= {"common/texture/" + image["uri"].rsplit("/", 1)[-1] + end
                      for image in model.get("images", ()) for end in ("", ".xml")}
    return sorted(found)


def fresh_copy():
    """Copies project/ to build/project/ and gives the aircraft's folder there. What an earlier run left goes."""
    shutil.rmtree(COPY, ignore_errors=True)
    shutil.copytree(PROJECT, COPY, ignore=shutil.ignore_patterns(*LEFT))
    if (TILES / "index.json").is_file():
        shutil.copytree(TILES, COPY / "PackageSources" / "Copys" / "Do328-Instruments" / "terrain")
    else:
        print("without the radar's terrain: python tools/terrain/build.py makes it")
    return COPY / modular.AIRCRAFT.relative_to(PROJECT)


def name_propellers(text, propellers):
    """engines.cfg with the nodes that the sim turns: first the fine propeller, then the plain one for high speed. They
    are the nodes that carry the mesh: with their parents' names the simulator (1.9.37.0) left the propellers still."""
    if "\nprop_node.0" in text or "\n[PROPELLER]\n" not in text:
        return text
    line = "prop_node.%d = SimAttachmentAlias:Propeller #Nodes:%s_MESH, %s_MESH"
    lines = [line % (one["engine"] - 1, one["slow"], one["fast"]) for one in propellers]
    return text.replace("\n[PROPELLER]\n", "\n[PROPELLER]\n" + "\n".join(lines) + "\n")


def install(built, aircraft):
    """Copies the build and takes the old model away. Gives {kind of file: (how many, bytes)}."""
    wrong = model_files.problems(built)
    if wrong or not any(modular.levels(built / PARTS / part / "model") for part in modular.PARTS):
        raise ValueError("not installed:\n  " + "\n  ".join(wrong or ["%s holds no model" % built]))
    found, sizes = wanted(built), {}
    for pattern in OLD:
        for old in list(aircraft.glob(pattern, case_sensitive=False)):
            old.unlink()
    for name in found:
        (aircraft / name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(built / name, aircraft / name)
        kind = "textures" if "/texture/" in name else "models" if name.endswith((".gltf", ".bin")) else "XML and cfg"
        count, size = sizes.get(kind, (0, 0))
        sizes[kind] = count + 1, size + (aircraft / name).stat().st_size
    engines = aircraft / "common/config/engines.cfg"
    if engines.is_file():
        text = name_propellers(engines.read_text(encoding="utf-8"), behaviours.load()["propellers"])
        engines.write_text(text, encoding="utf-8", newline="\n")
    return sizes


def told(sizes):
    """The sizes as lines to print."""
    rows = [*sorted(sizes.items()), ("in all", tuple(map(sum, zip(*sizes.values()))))]
    return "\n".join("installed %-12s %4d files %7.1f MB" % (kind, count, size / 1e6) for kind, (count, size) in rows)


if __name__ == "__main__":
    print(told(install(pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]) if sys.argv[2:] else fresh_copy())))
