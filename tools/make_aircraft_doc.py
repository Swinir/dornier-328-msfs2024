"""Writes docs/AIRCRAFT.md from data/do328-110.json. Usage: python tools/make_aircraft_doc.py [--check]

--check writes nothing and exits 1 when the page is out of date. Never edit the page by hand.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import datasheet  # noqa: E402

PAGE = datasheet.PATH.parent.parent / "docs" / "AIRCRAFT.md"
SHOWN_AS = {"m": "ft", "m2": "ft2", "kg": "lb", "L": "gal", "kW": "hp", "km/h": "kt", "m/s": "ft/min", "kPa": "psi"}
HEAD = """<!-- Written by tools/make_aircraft_doc.py from data/do328-110.json. Do not edit by hand. -->
# The real Dornier 328-110 in numbers

Every number the project knows about the real aircraft, each with its source. Tools and tests read them from
`data/do328-110.json` through `tools/datasheet.py`; this page is that file made readable.

Confidence, best first: **type certificate** (the authority's data sheet), **manufacturer**, **secondary** (a
book or article quoting them), **estimate** (our own, with how it was made).
"""


def number(value):
    if isinstance(value, (list, dict)):
        return str(value).replace("|", "/")
    if isinstance(value, str):
        return value.replace("|", "/")
    return ("%.4f" % value).rstrip("0").rstrip(".") if isinstance(value, float) else str(value)


def cell(text):
    """Text that cannot break a table: no cell divider and no line break."""
    return str(text).replace("|", "/").replace("\n", " ")


def link(text, url):
    return "[%s](%s)" % (text, "<%s>" % url if "(" in url else url)


def row(name, entry, sources):
    value, unit = entry["value"], entry["unit"]
    shown = number(value) if unit in ("text", "name") else "%s %s" % (number(value), unit)
    if unit in SHOWN_AS and isinstance(value, (int, float)):
        other = SHOWN_AS[unit]
        shown += " (%s %s)" % (number(round(datasheet.convert(value, unit, other), 1)), other)
    if entry["confidence"] == "estimate":
        where = "estimate: " + entry["how"]
    else:
        where = "`%s`" % entry["source"]
    notes = [entry["note"]] if entry.get("note") else []
    for other in entry.get("also", []):
        notes.append("%s %s according to `%s`." % (number(other["value"]), unit, other["source"]))
    cells = [name.split(".", 1)[1].replace("_", " "), shown, entry["confidence"], where, " ".join(notes)]
    return "| " + " | ".join(cell(text) for text in cells) + " |"


def operators(sheet):
    """The operators as a table, one row each."""
    rows = [[one["name"], one["country"], one["years"], one.get("note", ""),
             "`%s`" % one["source"] if one.get("source") else ""] for one in sheet["operators"]]
    return ("## Operators\n\nOf the turboprop, past and present. A year is one in which a source shows the "
            "operator flying it.\n\n| Operator | Country | Years | Notes | Source |\n|---|---|---|---|---|\n%s\n"
            % "\n".join("| " + " | ".join(cell(text) for text in cells) + " |" for cells in rows))


def page(sheet):
    groups = {}
    for name, entry in sheet["values"].items():
        groups.setdefault(name.split(".", 1)[0], []).append(row(name, entry, sheet["sources"]))
    parts = [HEAD]
    for group, rows in groups.items():
        parts.append("## %s\n\n| What | Value | Confidence | Source | Notes |\n|---|---|---|---|---|\n%s\n"
                     % (group.replace("_", " ").capitalize(), "\n".join(rows)))
    if sheet.get("operators"):
        parts.append(operators(sheet))
    if sheet.get("references"):
        parts.append("## Drawings and photos\n\nLinks only: nothing is copied from them.\n\n%s\n"
                     % "\n".join("- " + link(one["what"], one["url"]) for one in sheet["references"]))
    listed = ["- `%s`: %s" % (key, link(source["title"], source["url"]) if source.get("url")
                              else source["title"]) for key, source in sheet["sources"].items()]
    parts.append("## Sources\n\n%s\n" % "\n".join(listed))
    if sheet.get("missing"):
        parts.append("## Not found\n\n%s\n" % "\n".join("- " + line for line in sheet["missing"]))
    return "\n".join(parts)


def main(args):
    text = page(datasheet.load())
    if "--check" in args:
        current = PAGE.read_text(encoding="utf-8") if PAGE.exists() else ""
        if current != text:
            print("docs/AIRCRAFT.md is out of date: run python tools/make_aircraft_doc.py")
            return 1
        return 0
    PAGE.write_text(text, encoding="utf-8", newline="\n")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
