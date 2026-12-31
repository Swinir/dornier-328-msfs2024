"""Writes the panel.cfg of the part Panels: which page of avionics/ fills which screen of the 3D model, and that of the
part Body, on which the simulator writes the registration.

A part that hangs on the aircraft may bring its own screens: pages modular-simobjects/modular-simobject-merging and
cfg-files/panel-cfg of the 2024 documentation. They stand with the part whose glass they fill. The paths of the pages
count from html_ui/Pages/VCockpit/Instruments/, where the package definition copies them. FlyByWire's A380X, made
for the 2024 simulator, does the same. Ours are not yet seen in it.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
SCREENS = ROOT / "avionics" / "screens.json"
# The registration that the user has chosen in the simulator, written by its own page on the material DECAL_REGISTRATION: page
# modeling/aircraft/airframe/registration-numbers. The picture is four times as wide as high, as the piece in
# tools/blender/body/marks.py. A livery gives another colour through the parameter. CHECK: it works in a part's panel.cfg.
WRITTEN = (1024, 256)
FOLDER = "Do328"        # of our pages, under Instruments/


def screens(path=SCREENS):
    return json.loads(path.read_text(encoding="utf-8"))["screens"]


def text(rows, written_by):
    """One section a screen, numbered from 1 without a gap. The page is drawn in its own units over the whole glass."""
    lines = ["; " + written_by]
    for number, row in enumerate(rows, 1):
        wide, high = row["size"]
        lines += ["", "[VCockpit%02d]" % number, "size_mm = %d, %d" % (wide, high),
                  "pixel_size = %d, %d" % (round(wide * row["sharp"]), round(high * row["sharp"])),
                  "texture = %s" % row["material"], "background_color = 0, 0, 0",
                  "htmlgauge00 = %s/%s.html?Index=%d, 0, 0, %d, %d" % (FOLDER, row["display"], row["side"], wide, high)]
    return "\n".join(lines) + "\n"


def registration(written_by):
    wide, high = WRITTEN
    return "\n".join([
        "; " + written_by, "", "[VPainting01]", "size_mm = %d, %d" % WRITTEN, "texture = DECAL_REGISTRATION",
        "location = exterior",
        "painting00 = Registration/Registration.html?font_color=black, 0, 0, %d, %d" % (wide, high)]) + "\n"
