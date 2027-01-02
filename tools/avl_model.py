"""Writes the aircraft as the input of AVL, Drela and Youngren's vortex lattice program (issue #141):

    python tools/avl_model.py [folder]        # build/avl by default: do328.avl, do328.mass and body.dat

The surfaces are placed by the formulas that place them in flight_model.cfg (tools/package_values.py), and their
angles and sweeps are read from that template, so that AVL and the simulator work from the same numbers. Metres, in
AVL's axes: x behind the type certificate's datum, y to the right, z above the datum.
"""
import json
import math
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import cfg  # noqa: E402
import datasheet  # noqa: E402
import package_values as values  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
FLIGHT = ROOT / "tools" / "package" / "common" / "config" / "flight_model.cfg"
SHAPE = ROOT / "data" / "airframe-shape.json"
CONTROLS = ("aileron", "elevator", "rudder")
ground = values.ground


def guess(key):
    """A number of [AIRPLANE_GEOMETRY] that is written in the template itself."""
    return cfg.read(FLIGHT).number("AIRPLANE_GEOMETRY", key)


def hinge_of(g, surface):
    """Share of the chord ahead of the hinge, from the area the config gives the control."""
    part = values.VALUES["%s_area" % surface][0](g) / values.M ** 2
    whole = g("geometry.horizontal_tail_area" if surface == "elevator" else "geometry.vertical_tail_area")
    return 1 - part / whole


def wing_chord(g, out):
    """At this share of the half span: constant over the inner wing, then tapering."""
    root = values.root_chord(g)
    along = max(0.0, out - values.INNER_WING) / (1 - values.INNER_WING)
    return root * (1 - along * (1 - g("geometry.wing_taper_ratio_outer")))


def aileron_start():
    return 1 - guess("aileron_span_outboard")


def aileron_hinge(g):
    """So that the two ailerons have the area the config gives them."""
    start = aileron_start()
    one = g("geometry.wingspan") / 2 * (1 - start) * (wing_chord(g, start) + wing_chord(g, 1)) / 2
    return 1 - values.VALUES["aileron_area"][0](g) / values.M ** 2 / 2 / one


def section(x, y, z, chord, incidence, control=None, hinge=0.0, sign=1.0):
    text = ["SECTION", "%.4f %.4f %.4f %.4f %.3f" % (x, y, z, chord, incidence)]
    if control:
        text += ["CONTROL", "%s 1.0 %.4f 0 0 0 %.1f" % (control, hinge, sign)]
    return text


def surface(name, mirrored, sections, chordwise, spanwise):
    text = ["SURFACE", name, "%d 1.0 %d -2.0" % (chordwise, spanwise)]
    if mirrored:
        text += ["YDUPLICATE", "0.0"]
    return text + [line for one in sections for line in one]


def wing(g):
    half, quarter = g("geometry.wingspan") / 2, values.mac(g, 0.25)
    incidence, twist, height = guess("wing_incidence"), guess("wing_twist"), values.top(g)
    sections = []
    for out in (0.0, values.INNER_WING, aileron_start(), 1.0):
        chord = wing_chord(g, out)
        aileron = ("aileron", aileron_hinge(g), -1.0) if out >= aileron_start() else ()
        sections.append(section(quarter - chord / 4, out * half, height, chord, incidence + twist * out, *aileron))
    return surface("wing", True, sections, 10, 30)


def tailplane(g):
    half = g("geometry.horizontal_tail_span") / 2
    root, tip = g("geometry.horizontal_tail_root_chord"), g("geometry.horizontal_tail_tip_chord")
    lead = values.tail_end(g) - values.TAIL_TRAILS[0] - root
    height = values.ground(g) + g("geometry.horizontal_tail_height")
    sweep = math.tan(math.radians(guess("htail_sweep")))
    sections = [section(lead + out * half * sweep, out * half, height, root + out * (tip - root),
                        guess("htail_incidence"), "elevator", hinge_of(g, "elevator")) for out in (0.0, 1.0)]
    return surface("tailplane", True, sections, 8, 14)


def fin(g):
    span = values.fin_span(g)
    root, tip = g("geometry.vertical_tail_root_chord"), g("geometry.vertical_tail_tip_chord")
    lead = values.tail_end(g) - values.TAIL_TRAILS[1] - root
    foot = values.ground(g) + g("geometry.height") - span
    sweep = math.tan(math.radians(guess("vtail_sweep")))
    sections = [section(lead + out * span * sweep, 0.0, foot + out * span, root + out * (tip - root), 0.0,
                        "rudder", hinge_of(g, "rudder")) for out in (0.0, 1.0)]
    return surface("fin", False, sections, 8, 12)


def body_profile(g, shape=SHAPE):
    """The fuselage's side view as AVL wants it: from the tail over the top to the nose and back underneath. Its
    height is placed so that the middle of the cabin lies on the centre line."""
    curves = json.loads(pathlib.Path(shape).read_text(encoding="utf-8"))["body"]["curves"]
    top, bottom = curves["top"], curves["bottom"]
    # the measured heights are above the row of cabin windows: the highest and lowest give the cabin's middle
    middle = (max(point[1] for point in top) + min(point[1] for point in bottom)) / 2
    lift = values.centre(g) - middle
    nose = values.nose(g)
    outline = list(reversed(top)) + bottom[1:]
    return "\n".join(["fuselage"] + ["%.4f %.4f" % (nose + x, lift + z) for x, z in outline]) + "\n"


def geometry(g, body=True):
    reference = "%.1f %.3f %.3f" % (g("geometry.wing_area"), g("geometry.mac_length"), g("geometry.wingspan"))
    centre = "%.4f 0.0 %.4f" % (values.mac(g, values.EMPTY_CG), values.centre(g) + values.CG_HEIGHT)
    text = ["Dornier 328-110", "0.0", "0 0 0.0", reference, centre, "0.0"]
    for part in (wing(g), tailplane(g), fin(g)):
        text += part
    if body:
        text += ["BODY", "fuselage", "40 1.0", "BFILE", "body.dat"]
    return "\n".join(text) + "\n"


def mass(g, kg):
    """One point with the whole mass: the moments of inertia are the config's, which are the empty aircraft's."""
    inertia = [values.moi(g, axis) / values.SLUG_FT2 for axis in ("roll", "pitch", "yaw")]
    row = "%g %.4f 0.0 %.4f %.0f %.0f %.0f" % (kg, values.mac(g, values.EMPTY_CG),
                                               values.centre(g) + values.CG_HEIGHT, *inertia)
    return "\n".join(["Lunit = 1.0 m", "Munit = 1.0 kg", "Tunit = 1.0 s", "g = 9.80665", "rho = 1.225", row]) + "\n"


def write(folder, kg=12000, body=True):
    folder = pathlib.Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    g = datasheet.get
    files = {"do328.avl": geometry(g, body), "do328.mass": mass(g, kg), "body.dat": body_profile(g)}
    for name, text in files.items():
        (folder / name).write_text(text, encoding="utf-8", newline="\n")
    return folder / "do328.avl"


def main(arguments):
    print(write(arguments[0] if arguments else ROOT / "build" / "avl"))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
