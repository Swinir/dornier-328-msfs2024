"""The checks on the project's files as they stand: each one parses, and what is mandatory is there.

tools/checks.py runs these with the checks that compare values; start there. This file also holds what all
checks share: how a problem is worded, how a file is called, how a name fits a pattern.
"""
import fnmatch
import json
import pathlib
import sys
import xml.etree.ElementTree

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import cfg  # noqa: E402
import check_tables as tables  # noqa: E402


def problem(file, what, section=None, key=None, line=None):
    where = file + (":%d" % line if line else "")
    if section:
        where += ": [%s]" % section + (" " + key if key else "")
    return "%s: %s" % (where, what)


def named(project, path):
    """A path as the problems call it."""
    return path.relative_to(project.parent).as_posix()


def fits(name, pattern):
    """Whether a section or key has this name; * stands for anything and a|b for either."""
    return any(fnmatch.fnmatchcase(name.lower(), choice.lower()) for choice in pattern.split("|"))


def short(value):
    return ("%.4f" % value).rstrip("0").rstrip(".") if isinstance(value, float) else str(value)


def own_files(project, *endings):
    """The project's files with these endings, without what the package tool writes."""
    return sorted(path for path in project.rglob("*") if path.is_file() and path.suffix.lower() in endings
                  and path.relative_to(project).parts[0] not in tables.BUILT)


def sections(project, files, pattern):
    """(config, section) for each section that fits the pattern, in the files that fit the glob."""
    for path in sorted(project.glob(files)):
        config = cfg.read(path, named(project, path))
        yield from ((config, section) for section in config.sections if fits(section.name, pattern))


def json_problems(file, path):
    twice = []

    def pairs(items):
        keys = [key for key, _ in items]
        twice.extend(sorted(set(key for key in keys if keys.count(key) > 1)))
        return dict(items)
    try:
        json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=pairs)
    except ValueError as error:  # also raised for bytes that are not UTF-8
        return [problem(file, "is not valid JSON: %s" % error, line=getattr(error, "lineno", None))]
    return [problem(file, '"%s" is twice in one object' % key) for key in twice]


def well_formed(project):
    """Every .cfg, .xml and .json (and .loc, which is JSON) parses, nothing is there twice, [VERSION] is right."""
    found = []
    for path in own_files(project, ".cfg"):
        config = cfg.read(path, named(project, path))
        found += config.problems
        major, needed = config.get("VERSION", "major"), path.name.lower() not in tables.NO_VERSION
        if needed if major is None else not (major.isdigit() and int(major) >= 1):
            found.append(problem(config.name, "found %s, wanted 1 or more (%s)" % (major or "nothing", tables.FORMAT),
                                 "VERSION", "major", config.line("VERSION", "major")))
    for path in own_files(project, ".xml"):
        try:
            xml.etree.ElementTree.parse(path)
        except xml.etree.ElementTree.ParseError as error:
            found.append(problem(named(project, path), "is not well-formed XML: %s" % error, line=error.position[0]))
    for path in own_files(project, ".json", ".loc"):
        found += json_problems(named(project, path), path)
    return found


def keys_missing(project, folders, file, pattern, keys, needed, where):
    """What a file of the aircraft lacks, read as the simulator merges it from these folders."""
    configs = [cfg.read(folder / file, named(project, folder / file))
               for folder in folders if (folder / file).is_file()]
    merged = {}  # a section's name in lower case -> [(config, section)], in the order of the folders
    for config in configs:
        for section in config.sections:
            if fits(section.name, pattern):
                merged.setdefault(section.name.lower(), []).append((config, section))
    if configs and needed and not merged:
        return [problem(configs[0].name, "found no such section, wanted one " + where, pattern)]
    return [problem(places[0][0].name, "found nothing, wanted a value " + where, places[0][1].name,
                    key.replace("|", " or "), places[0][1].line)
            for places in merged.values() for key in keys
            if not any(fits(entry.key, key) for _, section in places for entry in section.entries)]


def complete(project):
    """The files, sections and keys that the documentation calls mandatory are there."""
    aircraft = project / tables.AIRCRAFT
    common, presets = aircraft / "common", sorted(path for path in aircraft.glob("presets/*/*") if path.is_dir())
    shared = [common] + sorted(path for path in aircraft.glob("attachments/*/*") if path.is_dir())
    found = [problem(named(project, project / file), "found no such file, wanted one (%s)" % page)
             for file, page in tables.PROJECT_FILES if not (project / file).is_file()]
    if not common.is_dir():
        found.append(problem(named(project, common), "found no such folder, wanted one (%s)" % tables.STRUCTURE))
    if not presets:
        found.append(problem(named(project, aircraft / "presets"), "found no preset, wanted a folder "
                             "presets/<company>/<preset> (%s)" % tables.STRUCTURE))
    for preset in presets:
        folders, where = shared + [preset], "the preset %s" % "/".join(preset.parts[-2:])
        found += [problem(named(project, common / file), "found no such file, wanted it in common, an attachment "
                          "or %s (%s)" % (where, page))
                  for file, page in tables.MERGED_FILES if not any((folder / file).is_file() for folder in folders)]
        found += [problem(named(project, preset / file), "found no such file, wanted it here or in common (%s)" % page)
                  for file, page in tables.PRESET_FILES if not ((preset / file).is_file() or (common / file).is_file())]
        for needed, rows in ((True, tables.SECTIONS), (False, tables.KEYS_WHEN_THERE)):
            for file, pattern, keys, page in rows:
                found += keys_missing(project, folders, file, pattern, keys, needed,
                                      "here, in an attachment or in %s (%s)" % (where, page))
    return found
