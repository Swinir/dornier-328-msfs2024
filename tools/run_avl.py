"""Runs AVL on the aircraft and holds what it says against known figures (issue #141):

    python tools/run_avl.py path/to/avl [folder] [--no-body]

AVL (GPL, https://web.mit.edu/drela/Public/web/avl/) is not in this repository: build it and give its path. It is a
vortex lattice method: no viscosity, no stall, no propeller wash, and a body of which it makes only a rough estimate.
The first run is an elliptical wing, whose answer theory knows: it shows that the program and the reading of it work.
"""
import math
import pathlib
import re
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import avl_model  # noqa: E402
import check_performance  # noqa: E402
import datasheet  # noqa: E402
import package_values as values  # noqa: E402

CONTROLS = avl_model.CONTROLS
# derivative -> the name it goes by here when AVL calls it d01, d02, d03 for the controls in the order of the file
PLAIN = ("CLa", "CYb", "Clb", "Cma", "Cnb", "CLq", "Cmq", "Clp", "Cnr", "Clr", "Cnp", "CYr", "Xnp", "e", "CLtot",
         "CDind", "Alpha")
NEEDED = ("CLa", "Clb", "Cma", "Cnb", "Clp", "Xnp", "e")
ORDER = ("aileron", "elevator", "rudder")  # AVL numbers the controls as the file names them first
NUMBER = r"\s*=\s*(-?\d+\.?\d*(?:[eE][+-]?\d+)?)"
KT = 1852 / 3600


def read_derivatives(text):
    found = {}
    for name in PLAIN:
        match = re.search(r"(?<![\w'/])%s%s" % (name, NUMBER), text)
        if match:
            found[name] = float(match.group(1))
    for number, control in enumerate(ORDER, 1):
        for name in ("CLd", "Cld", "Cmd", "Cnd"):
            match = re.search(r"%s0%d%s" % (name, number, NUMBER), text)
            if match:
                found["%s_%s" % (name, control)] = float(match.group(1))
    missing = [name for name in NEEDED if name not in found]
    if missing:
        raise ValueError("AVL's output has no %s" % ", ".join(missing))
    return found


def static_margin(neutral, centre, g):
    """How far the neutral point lies behind this centre of gravity, as a share of the MAC."""
    return (neutral - centre) / g("geometry.mac_length")


def roll_time(per_degree, damping, aileron, speed, span, degrees):
    """Seconds to roll through `degrees` at the steady rate that this aileron deflection gives."""
    rate = abs(per_degree * aileron / damping) * 2 * speed / span
    return math.radians(degrees) / rate


def sideslip(per_degree, stability, rudder):
    """Degrees of sideslip that hold the yawing moment of this rudder deflection, in straight lines."""
    return math.degrees(abs(per_degree * rudder / stability))


def balance_speed(moment, per_degree, rudder, area, span):
    """The speed at sea level at which the rudder's yawing moment is this one, in N m."""
    return math.sqrt(abs(moment) / (values.RHO / 2 * area * span * abs(per_degree * rudder)))


def engine_out_speed(thrust, arm, per_degree, rudder, area, span):
    """The speed at which the rudder alone holds one engine whose thrust, in N, depends on the speed."""
    speed = 60.0
    for _ in range(30):
        speed = (speed + balance_speed(thrust(speed) * arm, per_degree, rudder, area, span)) / 2
    return speed


def take_off_thrust(g):
    """Speed -> thrust in N of one engine at take-off power at sea level, as the performance check works it out."""
    aircraft = check_performance.read(check_performance.load())
    turns = g("operations.propeller_rpm_takeoff")
    power = aircraft.power(0, turns)
    return lambda speed: aircraft.thrust(power, speed, 0, turns)


def elliptical(ratio):
    """A flat wing of elliptical planform and this aspect ratio, as AVL input."""
    span = 10.0
    root = 4 * span / (math.pi * ratio)
    sections = []
    for step in range(11):
        out = math.sin(step / 10 * math.pi / 2)
        chord = root * max(math.sqrt(1 - out ** 2), 0.05)
        sections.append(avl_model.section(-chord / 4, out * span / 2, 0.0, chord, 0.0))
    area = span ** 2 / ratio
    text = ["elliptical wing", "0.0", "0 0 0.0", "%.4f %.4f %.1f" % (area, area / span, span), "0 0 0", "0.0"]
    return "\n".join(text + avl_model.surface("wing", True, sections, 10, 40)) + "\n"


def lifting_line(ratio):
    """Lift slope per radian of an elliptical wing by Prandtl's lifting line."""
    return 2 * math.pi * ratio / (ratio + 2)


def run(avl, folder, name, case):
    """The text of AVL's stability derivatives for one flight case: ("A", degrees) or ("C", lift coefficient)."""
    out = folder / "derivatives.txt"
    out.unlink(missing_ok=True)
    keys = "PLOP\nG F\n\nOPER\nA %s %g\nX\nST\n%s\n\nQUIT\n" % (case[0], case[1], out.name)
    done = subprocess.run([str(pathlib.Path(avl).resolve()), name], input=keys, cwd=folder, capture_output=True,
                          text=True, timeout=120)
    if not out.exists():
        raise RuntimeError("AVL wrote no derivatives:\n%s" % done.stdout[-2000:])
    return out.read_text(encoding="utf-8")


def report(found, g):
    """(what, ours, the figure to hold it against) for each thing that can be compared."""
    span, area = g("geometry.wingspan"), g("geometry.wing_area")
    ratio = span ** 2 / area
    rows = [("Lift slope, per rad", "%.2f" % found["CLa"], "5.24 (the simulator's estimate)"),
            ("Span efficiency", "%.2f" % found["e"],
             "%.2f from the polar's k of 0.0336" % (1 / (math.pi * ratio * 0.0336))),
            ("Neutral point, % MAC", "%.0f" % (100 * static_margin(found["Xnp"], values.mac(g, 0), g)), "")]
    for label, limit in (("forward", "cg.forward_limit_flight_light"), ("aft", "cg.aft_limit_flight")):
        margin = static_margin(found["Xnp"], values.mac(g, g(limit) / 100), g)
        rows.append(("Static margin, %s CG limit, %% MAC" % label, "%.0f" % (100 * margin), "above 0: stable"))
    aileron = (g("controls.aileron_up") + g("controls.aileron_down")) / 2
    seconds = roll_time(found["Cld_aileron"], found["Clp"], aileron, 200 * KT, span, 60)
    rows.append(("Aileron for 30 to 30 deg in 4 s at 200 kt, deg", "%.1f" % (aileron * seconds / 4),
                 "the manual's 4 s; full is %.1f, and roll spoilers help above 4" % aileron))
    rudder = g("controls.rudder_left")  # the smaller of the two sides
    rows.append(("Sideslip, full rudder, deg", "%.0f" % sideslip(found["Cnd_rudder"], found["Cnb"], rudder),
                 "about 13 at 145 kt"))
    speed = engine_out_speed(take_off_thrust(g), g("geometry.engine_axes_distance") / 2, found["Cnd_rudder"], rudder,
                             area, span)
    rows.append(("Rudder alone holds one engine at take-off, kt", "%.0f" % (speed / KT),
                 "%.0f (Vmca; bank, which the rule allows, lowers it)" % g("performance.vmca")))
    rows.append(("Pitch damping Cmq", "%.1f" % found["Cmq"], ""))
    rows.append(("Spiral: Clb Cnr / (Clr Cnb)", "%.2f" % (found["Clb"] * found["Cnr"] / (found["Clr"] * found["Cnb"])),
                 "above 1: stable"))
    return rows


def main(arguments):
    body = "--no-body" not in arguments
    arguments = [one for one in arguments if one != "--no-body"]
    if not arguments:
        print(__doc__)
        return 2
    avl = arguments[0]
    folder = pathlib.Path(arguments[1]) if len(arguments) > 1 else avl_model.ROOT / "build" / "avl"
    avl_model.write(folder, body=body)
    (folder / "ellipse.avl").write_text(elliptical(11.0), encoding="utf-8", newline="\n")
    check = read_derivatives(run(avl, folder, "ellipse.avl", ("A", 4)))
    print("Elliptical wing of aspect ratio 11: lift slope %.2f (lifting line %.2f), span efficiency %.3f (1.000)"
          % (check["CLa"], lifting_line(11.0), check["e"]))
    found = read_derivatives(run(avl, folder, "do328.avl", ("C", 0.5)))
    g = datasheet.get
    print("\nDornier 328-110 at a lift coefficient of 0.5, %s the fuselage:" % ("with" if body else "without"))
    for what, ours, known in report(found, g):
        print("  %-46s %8s   %s" % (what, ours, known))
    print("\n" + "  ".join("%s %.5g" % (name, value) for name, value in sorted(found.items())))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
