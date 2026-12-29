"""The check for the traps: what the simulator's package tool takes without a word, and then the aircraft never
shows or a file is not read. tools/checks.py runs it with the others. The lists are in tools/check_tables.py.
"""
import pathlib
import sys
import xml.etree.ElementTree

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import check_tables as tables  # noqa: E402
from check_files import fits, named, own_files, problem, sections  # noqa: E402


def read_xml(path):
    """The file's root element; None when it is not there or does not parse, which other checks report."""
    try:
        return xml.etree.ElementTree.parse(path).getroot()
    except (OSError, xml.etree.ElementTree.ParseError):
        return None


def text_of(element, tag):
    return (element.findtext(tag) or "").strip()


def package_path(project):
    """The project names the package, and the package takes and puts the aircraft where the simulator looks."""
    found = []
    wanted = "PackageDefinitions\\%s.xml" % tables.PACKAGE
    root = read_xml(project / tables.PROJECT_FILE)
    if root is not None:
        packages = [(package.text or "").strip() for package in root.iter("Package")]
        if wanted not in packages:
            found.append(problem(named(project, project / tables.PROJECT_FILE), "Package: found %s, wanted %s"
                                 % (", ".join(packages) or "none", wanted)))
    path = project / "PackageDefinitions" / (tables.PACKAGE + ".xml")
    root = read_xml(path)
    if root is None:
        return found
    groups = [group for group in root.iter("AssetGroup") if text_of(group, "Type") == "ModularSimObject"]
    if not groups:
        found.append(problem(named(project, path), "found no asset group of the type ModularSimObject, wanted one "
                             "(%s)" % tables.STRUCTURE))
    taken = tables.AIRCRAFT.replace("/", "\\") + "\\"
    for group in groups:
        for tag, folder in (("AssetDir", taken), ("OutputDir", taken.partition("\\")[2])):
            if text_of(group, tag) != folder:
                found.append(problem(named(project, path), "%s: found %s, wanted %s: in another folder the package "
                                     "builds and the aircraft never shows (%s)"
                                     % (tag, text_of(group, tag) or "nothing", folder, tables.BUILDING)))
    return found


def traps(project):
    """Nothing is there that the simulator silently ignores or that silently hides the aircraft."""
    found = package_path(project)
    for file, pattern, page in tables.WRONG_SECTIONS:
        found += [problem(config.name, "found this section, wanted none (%s)" % page, section.name, line=section.line)
                  for config, section in sections(project, "**/" + file, pattern)]
    for path in own_files(project, ".cfg"):
        found += [problem(named(project, path), "found this file, wanted none: %s (%s)" % (instead, page))
                  for file, instead, page in tables.WRONG_FILES if fits(path.name, file)]
    return found
