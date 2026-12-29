"""Writes the aircraft's 3D model, its textures and pictures of it. Usage: python tools/make_model.py [--check]

The model is the placeholder of tools/placeholder.py, made with the helpers in tools/model/. It writes, and owns:
  <aircraft>/common/model/    model.cfg, exterior.xml, Do328_LOD00.gltf + .bin (near), Do328_LOD01.gltf + .bin (far)
  <aircraft>/common/texture/  the two textures and their .png.xml side files
  docs/media/placeholder_side.png, _top.png, _front.png: the near model as its own files describe it
  docs/media/airframe_side.png, _top.png, _front.png: the real body so far (tools/airframe/), not in the model yet
where <aircraft> is project/PackageSources/SimObjects/Airplanes/Do328-110. Never edit these files by hand.

--check writes nothing and exits 1 when a file is out of date or missing, or when one of the two folders holds
a file this tool does not write. A picture counts as current when its pixels are: zlib versions pack differently.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import placeholder  # noqa: E402
from airframe import body  # noqa: E402
from model import gltf, mesh, png, reader, rules, simfiles, views  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
AIRCRAFT = "project/PackageSources/SimObjects/Airplanes/Do328-110"
MODEL, TEXTURE, MEDIA = AIRCRAFT + "/common/model", AIRCRAFT + "/common/texture", "docs/media"
# the levels of detail: how fine, the file, and the smallest height on screen in % at which it shows
LODS = (("near", "Do328_LOD00", 20), ("far", "Do328_LOD01", None))
RUDDER = ("ASOBO_ET_HANDLING_Rudder_Template", {"ANIM_NAME": placeholder.ANIMATION})


def files():
    """Every file this tool writes, as {path from the repository's top: bytes}."""
    found = {}
    for detail, name, _ in LODS:
        document, data = placeholder.model(detail, name + ".bin")
        wrong = rules.problems(document, data)
        if wrong:
            raise ValueError("%s.gltf breaks the format's rules: %s" % (name, "; ".join(wrong)))
        found[MODEL + "/%s.gltf" % name] = gltf.text(document).encode("utf-8")
        found[MODEL + "/%s.bin" % name] = data
        if detail == "near":
            triangles = reader.triangles(document, data)
            for view in views.VIEWS:
                found[MEDIA + "/placeholder_%s.png" % view] = views.picture(triangles, view).png()
    skin = mesh.both_sides(body.Body().skin(along=160, around=64))
    faces = [[skin.positions[corner] for corner in face] for face in skin.triangles]
    for view in views.VIEWS:
        found[MEDIA + "/airframe_%s.png" % view] = views.picture(faces, view, scale=48).png()
    lods = [(name + ".gltf", size) for _, name, size in LODS]
    found[MODEL + "/exterior.xml"] = simfiles.model_xml(lods, [RUDDER]).encode("utf-8")
    found[MODEL + "/model.cfg"] = simfiles.model_cfg("exterior.xml").encode("utf-8")
    for kind, name, canvas in (("colour", placeholder.COLOUR, placeholder.texture()),
                               ("comp", placeholder.COMP, placeholder.comp_texture())):
        found[TEXTURE + "/%s.png" % name] = canvas.png()
        found[TEXTURE + "/%s.png.xml" % name] = simfiles.texture_xml(kind).encode("utf-8")
    return found


def current(path, content):
    """Whether the file at path already holds this content."""
    if not path.is_file():
        return False
    there = path.read_bytes()
    return there == content or (path.suffix == ".png" and png.same_picture(there, content))


def stale(found, root=ROOT):
    """The paths that are out of date or missing, and the files in the tool's folders that it does not write."""
    wrong = [name for name, content in found.items() if not current(root / name, content)]
    for folder in (MODEL, TEXTURE):
        if (root / folder).is_dir():
            wrong += ["%s/%s" % (folder, path.name) for path in sorted((root / folder).iterdir())
                      if path.is_file() and "%s/%s" % (folder, path.name) not in found]
    return wrong


def write(found, root=ROOT):
    """Writes what is not current and removes what the tool no longer writes from its two folders."""
    for name in stale(found, root):
        path = root / name
        if name in found:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(found[name])
        else:
            path.unlink()


def main(args):
    found = files()
    if "--check" in args:
        wrong = stale(found)
        for name in wrong:
            print("%s is out of date: run python tools/make_model.py" % name)
        return 1 if wrong else 0
    write(found)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
