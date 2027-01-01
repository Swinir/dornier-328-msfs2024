"""Packs the pictures of a scheme as a livery beside the aircraft. Usage:

  python tools/model/pack_livery.py PICTURES NAME TITLE [AIRCRAFT]

PICTURES is the folder that `livery.py -- --scheme NAME --out PICTURES` wrote (tools/blender/textures/), NAME the name
of the folder, TITLE what the user reads in the simulator, AIRCRAFT the aircraft's folder of a project (that of
build/project/ without one). Of the pictures only the paint's colour goes in: relief, gloss and the dirt that lies over
every livery stay the aircraft's own, and texture.cfg leads there. Page modular-simobject-project-structure of the 2024
documentation: liveries/<company>/<livery>/ with livery.cfg, texture/ and thumbnails.
The simulator lists liveries only, so beside a painted one the plain white aircraft gets a livery of its own.
"""
import pathlib
import re
import shutil
import sys

if __package__ in (None, ""):
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from blender.export import textures  # noqa: E402
from model import behaviours, install, modular  # noqa: E402

PAINTS = ("PAINT_BODY", "PAINT_WINGS")
THUMBNAILS = ("thumbnail.png", "thumbnail_button.png", "thumbnail_side.png")
FALLBACK = "..\\..\\..\\..\\common\\texture"    # from liveries/<company>/<livery>/texture/


def config(title):
    """livery.cfg: no tags asked for and no careers named, so it is there for every preset."""
    return "\n".join(["; " + behaviours.WRITTEN_BY, "[VERSION]", "major = 1", "minor = 0", "", "[GENERAL]",
                      'name = "%s"' % title, "", "[SPECIALIZATION]", 'dressing_codes = ""']) + "\n"


def empty(aircraft, name, title, thumbnails=None):
    """A livery's folder with its configs and thumbnails (the aircraft's where `thumbnails` has none of its own) and
    no picture of its own. Gives the folder."""
    home = aircraft / "liveries" / modular.COMPANY / name
    shutil.rmtree(home, ignore_errors=True)
    (home / "texture").mkdir(parents=True)
    (home / "thumbnail").mkdir()
    for one in THUMBNAILS:
        own = thumbnails / one if thumbnails else None
        found = own if own and own.is_file() else aircraft / modular.PRESET / "thumbnail" / one
        shutil.copyfile(found, home / "thumbnail" / one)
    written = {"livery.cfg": config(title), "texture/texture.cfg": "[fltsim]\nfallback.1 = %s\n" % FALLBACK}
    for path, text in written.items():
        (home / path).write_text(text, encoding="utf-8", newline="\n")
    return home


def pack(pictures, name, title, aircraft):
    """Writes the livery's folder afresh and gives its path. Until it has pictures of its own, a livery shows the
    thumbnails of the aircraft."""
    if not re.fullmatch(r"[a-z0-9_]+", name) or '"' in title or not title.strip():
        raise ValueError("a name has small letters, digits and _ only; a title is not empty and has no quotes")
    files = [textures.pictures(paint)["ALBD"] for paint in PAINTS]
    missing = [file for file in files if not (pictures / file).is_file()]
    if missing:
        raise ValueError("%s has no %s" % (pictures, ", ".join(missing)))
    home = empty(aircraft, name, title, pictures)
    for file in files:
        for one in (file, file + ".xml"):
            shutil.copyfile(pictures / one, home / "texture" / one)
    empty(aircraft, "white", "White")
    return home


if __name__ == "__main__":
    if len(sys.argv) not in (4, 5):
        sys.exit(__doc__)
    there = pathlib.Path(sys.argv[4]) if sys.argv[4:] else install.COPY / modular.AIRCRAFT.relative_to(install.PROJECT)
    print(pack(pathlib.Path(sys.argv[1]), sys.argv[2], sys.argv[3], there))
