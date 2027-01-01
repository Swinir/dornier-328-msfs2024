"""Writes the tables of the flight manual and of the quick reference handbook, manual/generated/*.tex, from
data/checklists.json and the data sheet, so that the books cannot say another figure than the aircraft is built from.
`python tools/make_manual.py` writes them; with --check it only says whether they are up to date. The books themselves,
manual/*.tex, are written by hand and take these with \\input."""
import pathlib
import sys

import check_checklists
import datasheet

OUT = pathlib.Path(__file__).resolve().parent.parent / "manual" / "generated"
HEAD = "% Written by tools/make_manual.py. Do not edit by hand.\n"
# what a step of the SDK's list is called as a chapter
CHAPTERS = {"PREFLIGHT": "Before the flight", "FLIGHT": "In flight", "LANDING": "Approach, landing and parking"}
ESCAPES = {"\\": r"\textbackslash{}", "%": r"\%", "&": r"\&", "#": r"\#", "_": r"\_", "$": r"\$", "{": r"\{",
           "}": r"\}", "~": r"\textasciitilde{}", "^": r"\textasciicircum{}", "<": r"\textless{}",
           ">": r"\textgreater{}"}

# Tables of the handbook: a title, then rows of words and the data sheet's name, with the units to print.
MASS, HIGH, PRESSURE = ("kg", "lb"), ("m", "ft"), ("kPa", "psi")
LIMITS = [
    ("Weights", [
        ("Ramp, at most", "weights.max_ramp", MASS), ("Take-off, at most", "weights.max_takeoff", MASS),
        ("Landing, at most", "weights.max_landing", MASS),
        ("Without fuel, at most", "weights.max_zero_fuel", MASS), ("In flight, at least", "weights.min_flight", MASS),
        ("Front baggage hold, at most", "weights.baggage_forward_max", MASS),
        ("Rear baggage hold, at most", "weights.baggage_aft_max", MASS), ("Usable fuel", "fuel.usable", MASS)]),
    ("Airspeeds", [
        ("VMO, up to 20,000 ft", "limits.vmo", ()), ("MMO", "limits.mmo", ()), ("Manoeuvring, VA", "limits.va", ()),
        ("Flaps 12", "limits.vfe_flaps_12", ()), ("Flaps 20", "limits.vfe_flaps_20", ()),
        ("Flaps 32", "limits.vfe_flaps_32", ()), ("Gear, moving", "limits.vlo", ()), ("Gear, down", "limits.vle", ()),
        ("Rough air below 15,000 ft", "limits.vra_below_15000ft", ()),
        ("Rough air from 15,000 to 22,000 ft", "limits.vra_15000_to_22000ft", ()),
        ("Rough air above 22,000 ft", "limits.mra_above_22000ft", ()), ("Tyres", "limits.tyre_speed_max", ()),
        ("Wipers", "limits.wiper_speed_max", ())]),
    ("Where it may be flown", [
        ("Altitude, at most", "limits.max_operating_altitude", HIGH),
        ("Airfield for take-off and landing, at most", "limits.takeoff_landing_altitude_max", HIGH),
        ("Gear and flaps out, up to", "limits.gear_flap_altitude_max", HIGH),
        ("Tailwind, at most", "limits.tailwind_max", ()),
        ("Crosswind, as far as it was shown", "limits.crosswind_demonstrated", ()),
        ("Runway slope, at most", "limits.runway_slope_max", ()),
        ("Pitch at touchdown, at most", "limits.touchdown_pitch_max", ())]),
    ("Engines and propellers", [
        ("Torque at take-off", "engine.torque_max_takeoff", ()),
        ("Torque, continuous, at 100 percent NP", "engine.torque_max_continuous_at_100_np", ()),
        ("ITT at take-off and continuous", "engine.itt_max_takeoff", ()),
        ("ITT at a start", "engine.itt_max_start", ()), ("NH", "engine.nh_max", ()), ("NL", "engine.nl_max", ()),
        ("NP", "engine.np_max", ()), ("Oil pressure, at least", "engine.oil_pressure_min", PRESSURE),
        ("Oil pressure, at most", "engine.oil_pressure_max", PRESSURE),
        ("Oil temperature, at most", "engine.oil_temp_max", ()),
        ("Take-off power, for at most", "engine.takeoff_time_limit", ()),
        ("The same with one engine", "engine.takeoff_time_limit_one_engine", ())]),
]
SPEEDS = [
    ("Take-off, at the highest weight", [
        ("Rotate, as flown on a test flight at 11,710 kg", "performance.vr_test_flight", ()),
        ("V2", "performance.v2_mtow", ()), ("Lowest speed with one engine out, VMCA", "performance.vmca", ())]),
    ("Climb with one engine", [
        ("At least", "performance.single_engine_climb_speed_min", ()),
        ("At most", "performance.single_engine_climb_speed_max", ())]),
    ("Approach", [
        ("Flaps 32, at 11,000 kg", "performance.vref_flaps_32_11000kg", ()),
        ("Flaps 32, at 13,200 kg", "performance.vref_flaps_32_13200kg", ()),
        ("Flaps 20", "performance.approach_speed_flaps_20", ()),
        ("Steep approach", "performance.vref_steep_approach", ())]),
    ("Stall, at the highest take-off weight", [
        ("Flaps up", "performance.stall_speed_clean_mtow", ()),
        ("Flaps 32", "performance.stall_speed_flaps_32_mtow", ())]),
]
WRITTEN = {"kt": "kt", "kg": "kg", "lb": "lb", "ft": "ft", "psi": "psi", "kPa": "kPa", "mach": "", "deg": r"$^\circ$",
           "degC": r"$^\circ$C", "percent": r"\%", "s": "s", "min": "min", "m": "m"}


def tex(words):
    """Words as LaTeX takes them; only plain ASCII gets through."""
    if not words.isascii():
        raise ValueError("a letter that LaTeX may not know: %r" % words)
    return "".join(ESCAPES.get(letter, letter) for letter in words)


def figure(value, unit):
    """A figure as the books write it: thousands set apart, altitudes in whole hundreds of feet."""
    if unit == "mach":
        return "M %.2f" % value
    if unit == "ft":
        value = round(value, -2)
    # a limit such as NP 102.5 percent keeps its decimal
    whole = unit in ("kg", "lb", "ft", "m", "psi", "kPa") or value == round(value)
    number = format(round(value), ",") if whole else "%g" % round(value, 1)
    gap = "" if unit in ("deg", "percent") else "~"
    return number + gap + WRITTEN[unit]


def value(name, units, sheet):
    own = sheet["values"][name]["unit"]
    if not units:
        return figure(datasheet.get(name, sheet=sheet), own)
    first, *others = [figure(datasheet.get(name, unit, sheet), unit) for unit in (units[-1],) + units[:-1]]
    return first + "".join(" (%s)" % one for one in others)


def table(rows):
    body = "".join("%s & %s \\\\\n\\hline\n" % (left, right) for left, right in rows)
    return "\\begin{longtable}{>{\\raggedright}p{0.62\\linewidth}>{\\raggedright\\arraybackslash}p{0.32\\linewidth}}\n\\hline\n%s\\end{longtable}\n" % body


def figures(parts, sheet):
    return HEAD + "".join("\\subsection{%s}\n%s" % (tex(title), table(
        (tex(words), value(name, units, sheet)) for words, name, units in rows)) for title, rows in parts)


def checklists(data):
    found, chapter = [HEAD], None
    for page in data["pages"]:
        now = CHAPTERS[page["step"].split("_")[0]]
        if now != chapter:
            chapter = now
            found.append("\\section{%s}\n" % now)
        found.append("\\subsection{%s}\n%s" % (tex(page["page"]), table(
            (tex(item["item"]), tex(item["state"])) for item in page["items"])))
    return "".join(found)


def files(data=None, sheet=None):
    """file name under manual/generated -> text."""
    data, sheet = data or check_checklists.load(), sheet or datasheet.load()
    return {"checklists.tex": checklists(data), "limits.tex": figures(LIMITS, sheet),
            "speeds.tex": figures(SPEEDS, sheet)}


def main(args):
    stale = []
    for name, text in files().items():
        path = OUT / name
        if "--check" in args:
            if not path.exists() or path.read_text(encoding="utf-8") != text:
                stale.append(name)
        else:
            OUT.mkdir(parents=True, exist_ok=True)
            path.write_text(text, encoding="utf-8", newline="\n")
    if stale:
        print("manual/generated is out of date (%s): run python tools/make_manual.py" % ", ".join(stale))
    return 1 if stale else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
