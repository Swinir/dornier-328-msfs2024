"""Packs what the sim built into the zip of a release. It changes nothing in the package: the sim refuses a file that
is not in `layout.json` with its size, so every file is compared with that list first.

Usage: python tools/pack_release.py [built package] [folder for the zip]
"""
import json
import pathlib
import sys
import xml.etree.ElementTree as ElementTree
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
NAME = "swinir-aircraft-do328"
DEFINITION = ROOT / "project" / "PackageDefinitions" / (NAME + ".xml")
OWN = ("layout.json", "manifest.json")   # the two that the list leaves out
TERMS = ("LICENSE", "LICENSE-GPL-3.0")   # go into the zip beside the package's folder
TERRAIN = "html_ui/Pages/VCockpit/Instruments/Do328/terrain/index.json"


def version():
    """The aircraft's version. This is the one place where it is written."""
    return ElementTree.parse(DEFINITION).getroot().get("Version")


def problems(package, wanted):
    """Why this package cannot be given to anybody, as sentences; none when it can."""
    missing = [name for name in OWN if not (package / name).is_file()]
    if missing:
        return ["%s is not there: build the package in the sim first" % name for name in missing]
    found = []
    if not (package / TERRAIN).is_file():
        found.append("the radar's terrain is not in the package: python tools/terrain/build.py, then the model's "
                     "build with --install, then the sim's")
    built = json.loads((package / "manifest.json").read_text(encoding="utf-8"))["package_version"]
    if built != wanted:
        found.append("the package was built as version %s, the project says %s" % (built, wanted))
    listed = {entry["path"].lower(): entry["size"]
              for entry in json.loads((package / "layout.json").read_text(encoding="utf-8"))["content"]}
    there = {path.relative_to(package).as_posix().lower(): path.stat().st_size
             for path in package.rglob("*") if path.is_file()}
    for name in OWN:
        there.pop(name)
    found += ["%s is in layout.json but not in the package" % name for name in sorted(set(listed) - set(there))]
    found += ["%s is not in layout.json" % name for name in sorted(set(there) - set(listed))]
    found += ["%s has %d bytes, layout.json says %d" % (name, there[name], listed[name])
              for name in sorted(set(there) & set(listed)) if there[name] != listed[name]]
    return found


def pack(package, folder, wanted):
    """Writes the zip, with the package's folder and the licence files at its top, and tells where it is."""
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / ("%s-%s.zip" % (NAME, wanted))
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as out:
        for file in sorted(package.rglob("*")):
            if file.is_file():
                out.write(file, NAME + "/" + file.relative_to(package).as_posix())
        for name in TERMS:
            out.write(ROOT / name, "%s-%s.txt" % (NAME, name))
    return path


def main(arguments):
    """Checks, then packs."""
    package = pathlib.Path(arguments[0]) if arguments else ROOT / "build" / "project" / "Packages" / NAME
    folder = pathlib.Path(arguments[1]) if len(arguments) > 1 else ROOT / "build" / "release"
    wrong = problems(package, version())
    for line in wrong:
        print("FAIL: " + line)
    if not wrong:
        path = pack(package, folder, version())
        print("%s, %.0f MB" % (path, path.stat().st_size / 1e6))
    return 1 if wrong else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
