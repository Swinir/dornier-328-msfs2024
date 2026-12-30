"""Checks the aircraft project's files without the simulator. Usage: python tools/checks.py [project folder]

Each check takes the project folder and returns what is wrong as sentences. A sentence names the file (from the
folder that holds the project, so project/Do328.xml), the line, the section, the key, the value found and the
value wanted. What the checks ask for is in tools/check_tables.py: to check one more thing, add a row there.
The checks read the files. They cannot say that the simulator accepts them.

    well_formed(project)        every .cfg, .xml and .json parses, nothing is there twice     (check_files.py)
    complete(project)           the mandatory files, sections and keys are there              (check_files.py)
    traps(project)              nothing the simulator ignores or that hides the aircraft      (check_traps.py)
    lights(project)             each light is on a circuit that is there, by its number        (check_lights.py)
    electrics(project)          each source and load has the numbers that it needs      (check_electrics.py)
    cameras(project)            the pilot's eyes have a place, and the views are there   (check_cameras.py)
    names(project)              each tank, pump and bus has its own name, and names join up  (check_names.py)
    mirrored(project)           what is on the left is on the right too                      (check_names.py)
    consistent(project)         what is written in several places is the same in all
    true_to_aircraft(project)   what the data sheet holds equals it
    generated_current()         what a tool writes is what it writes now
    run(project)                all of them
"""
import pathlib
import subprocess
import sys

TOOLS = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(TOOLS))
import cfg  # noqa: E402
import check_tables as tables  # noqa: E402
import datasheet  # noqa: E402
from check_cameras import cameras  # noqa: E402
from check_electrics import electrics  # noqa: E402
from check_files import complete, problem, sections, short, well_formed  # noqa: E402
from check_lights import lights  # noqa: E402
from check_names import mirrored, names  # noqa: E402
from check_traps import traps  # noqa: E402

PROJECT = TOOLS.parent / "project"


def consistent(project, same=tables.SAME):
    """What is written in several places is the same in all of them."""
    found = []
    for what, places in same:
        seen = []  # (value, file, section, key, line), the first is the one the others are held to
        for files, pattern, key, how in places:
            for config, section in sections(project, files, pattern):
                entry = section.entry(key)
                if how == "count":
                    seen.append((len(config.numbered(section.name, key)), config.name, section.name, key + ".N",
                                 section.line))
                elif entry:
                    text = cfg.unquote(entry.value)
                    value = cfg.number(text) if cfg.NUMBER.fullmatch(text) else text
                    seen.append((value, config.name, section.name, entry.key, entry.line))
        for value, file, section, key, line in seen[1:]:
            wanted, first_file, first_section, first_key, first_line = seen[0]
            if value != wanted:
                found.append(problem(file, "found %s, wanted %s as in %s:%d [%s] %s (%s)" % (
                    short(value), short(wanted), first_file, first_line, first_section, first_key, what),
                    section, key, line))
    return found


def true_to_aircraft(project, rows=tables.DATA_SHEET, sheet=None):
    """Each value the data sheet holds equals it, in the key's unit and within the row's tolerance."""
    found = []
    sheet = sheet or datasheet.load()
    for files, pattern, key, name, unit, tolerance in rows:
        wanted, real = datasheet.get(name, unit, sheet), sheet["values"][name]
        for config, section in sections(project, files, pattern):
            entry = section.entry(key)
            text = cfg.unquote(entry.value) if entry else ""
            if entry and not (cfg.NUMBER.fullmatch(text) and abs(cfg.number(text) - wanted) <= tolerance):
                margin = ", give or take %s" % tolerance if tolerance else ""
                found.append(problem(config.name, "found %s, wanted %s%s%s (%s in the data sheet: %s %s)" % (
                    text, short(wanted), " " + unit if unit else "", margin, name, short(real["value"]),
                    real["unit"]), section.name, entry.key, entry.line))
    return found


def generated_current(project=None, generated=tables.GENERATED, tools=TOOLS):
    """Each file a tool writes is what the tool writes now."""
    found = []
    for module, args in generated:
        done = subprocess.run([sys.executable, str(tools / (module + ".py"))] + args, capture_output=True,
                              encoding="utf-8", errors="replace")
        if done.returncode:
            said = (done.stdout + done.stderr).strip().splitlines()
            found.append(problem("tools/%s.py %s" % (module, " ".join(args)), "exit code: found %d, wanted 0%s"
                                 % (done.returncode, ": " + said[-1] if said else "")))
    return found


CHECKS = (well_formed, complete, traps, lights, electrics, cameras, names, mirrored, consistent,
          true_to_aircraft, generated_current)


def run(project=PROJECT):
    """Every problem every check finds."""
    return [found for check in CHECKS for found in check(pathlib.Path(project).resolve())]


def main(args):
    found = run(args[0] if args else PROJECT)
    print("\n".join(found) if found else "no problems found")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
