"""Reads the simulator's .cfg files: sections, key = value, comments, lists, tables and numbered entries.

    config = cfg.read(path)                         # or cfg.parse(text, name)
    config.get("GENERAL", "icao_model")             # the text without its quotes; None when it is not there
    config.number("GENERAL", "icao_engine_count")   # 2
    config.list("FLTSIM.0", "targeted_specializations")
    config.table("PROPELLER", "prop_efficiency_table")   # [(0, 1.0), (0.5, 0.9)] from 0:1.0, 0.5:0.9
    config.hashmap("LIGHTS", "lightdef.0")          # {"Type": "1", "Index": "0"} from Type:1 #Index:0
    config.numbered("CONTACT_POINTS", "point")      # [(0, "..."), (1, "...")] from point.0, point.1
    config.numbered_sections("FLTSIM")              # [(0, section)] from [FLTSIM.0]
    config.problems                                 # what is wrong with the file's form, as sentences

Names of sections and keys are compared without regard to case and keep the file's spelling. A comment starts
with ; outside quotes; // is read as one too, though the format's page names only the semicolon:
https://docs.flightsimulator.com/msfs2024/retail/content-configuration/cfg-files/cfg-files-general-information/
"""
import collections
import pathlib
import re

Entry = collections.namedtuple("Entry", "key value line")  # value: as written, without its comment
NUMBER = re.compile(r"[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?")
BOM = b"\xef\xbb\xbf"


class Section:
    def __init__(self, name, line):
        self.name, self.line, self.entries = name, line, []

    def entry(self, key):
        """The first entry with this key, or None."""
        return next((entry for entry in self.entries if entry.key.lower() == key.lower()), None)


class Config:
    def __init__(self, name):
        self.name, self.sections, self.problems = name, [], []

    def section(self, name):
        """The first section with this name, or None."""
        return next((section for section in self.sections if section.name.lower() == name.lower()), None)

    def entry(self, section, key):
        found = self.section(section)
        return found.entry(key) if found else None

    def has(self, section, key=None):
        return self.section(section) is not None and (key is None or self.entry(section, key) is not None)

    def line(self, section, key):
        entry = self.entry(section, key)
        return entry.line if entry else None

    def get(self, section, key, default=None):
        """The value as text, without quotes around the whole of it."""
        entry = self.entry(section, key)
        return unquote(entry.value) if entry else default

    def value(self, section, key, convert, missing):
        """An entry's value through convert; a value it refuses is an error that names the place."""
        entry = self.entry(section, key)
        if entry is None:
            return missing
        try:
            return convert(entry.value)
        except ValueError as error:
            where = "%s:%d: [%s] %s" % (self.name, entry.line, self.section(section).name, entry.key)
            raise ValueError("%s: %s" % (where, error)) from None

    def number(self, section, key):
        return self.value(section, key, lambda value: number(unquote(value)), None)

    def list(self, section, key):
        """The items between commas, each without its quotes."""
        return self.value(section, key, lambda value: [unquote(item) for item in split(value)], [])

    def numbers(self, section, key):
        return self.value(section, key, lambda value: [number(unquote(item)) for item in split(value)], [])

    def table(self, section, key):
        """A curve such as 0:1.0, 0.5:0.9 as tuples of numbers."""
        return self.value(section, key, lambda value: [tuple(number(cell) for cell in split(item, ":"))
                                                      for item in split(value)], [])

    def hashmap(self, section, key):
        """A hash map such as Type:1 #Index:0 as a dict of texts."""
        def convert(value):
            pairs = (item.partition(":") for item in split(unquote(value), "#"))
            return {name.strip(): text.strip() for name, _, text in pairs if name.strip()}
        return self.value(section, key, convert, {})

    def numbered(self, section, prefix):
        """The entries prefix.N (or prefixNN) of a section as (N, value), in the order of N."""
        found = self.section(section)
        return sorted((at, unquote(entry.value)) for entry in (found.entries if found else [])
                      for at in index(entry.key, prefix))

    def numbered_sections(self, prefix):
        """The sections [PREFIX.N] (or [PrefixNN]) as (N, section), in the order of N."""
        return sorted(((at, section) for section in self.sections for at in index(section.name, prefix)),
                      key=lambda found: found[0])


def index(name, prefix):
    """[N] when name is prefix.N or prefixNN, else []."""
    match = re.fullmatch(re.escape(prefix) + r"\.?(\d+)", name, re.IGNORECASE)
    return [int(match[1])] if match else []


def number(text):
    text = text.strip()
    if not NUMBER.fullmatch(text):
        raise ValueError("%r is not a number" % text)
    return int(text) if re.fullmatch(r"[+-]?\d+", text) else float(text)


def unquote(text):
    """The text without the quotes that enclose all of it."""
    return text[1:-1] if len(text) > 1 and text[0] == text[-1] == '"' and '"' not in text[1:-1] else text


def scan(text, signs):
    """Where the first of these signs is outside quotes (or -1), and whether a quote is left open."""
    quoted = False
    for at, char in enumerate(text):
        if char == '"':
            quoted = not quoted
        elif not quoted and text.startswith(signs, at):
            return at, False
    return -1, quoted


def split(text, separator=","):
    """The parts between separators that are outside quotes, without the spaces around them."""
    parts = []
    while text.strip():
        at, _ = scan(text, separator)
        if at < 0:
            return parts + [text.strip()]
        parts.append(text[:at].strip())
        text = text[at + len(separator):]
        if not text.strip():
            parts.append("")
    return parts


def parse(text, name="<text>"):
    """A Config from the text of a .cfg file. name is how its problems call the file."""
    config = Config(name)
    section, first = None, {}  # first: where each section name was first seen

    def problem(line, what):
        config.problems.append("%s:%d: %s" % (name, line, what))

    for line, raw in enumerate(text.split("\n"), 1):
        at, open_quote = scan(raw, (";", "//"))
        content = (raw if at < 0 else raw[:at]).strip()
        key, equals, value = (part.strip() for part in content.partition("="))
        header = re.fullmatch(r"\[\s*([^\[\]]*?)\s*\]", content)
        if not content:
            continue
        if content.startswith("["):
            section = Section(header[1] if header and header[1] else content, line)
            if section.name == content:  # what follows it belongs to no section that can be asked for
                problem(line, "%r is not a [section]" % content)
                continue
            config.sections.append(section)
            if section.name.lower() in first:
                problem(line, "section [%s] is already on line %d" % (section.name, first[section.name.lower()]))
            first.setdefault(section.name.lower(), line)
        elif section is None:
            problem(line, "%s is before the first [section]" % (key or repr(content)))
        elif not equals:
            problem(line, "[%s] %r is not a [section], a key = value or a comment" % (section.name, content))
        elif not key:
            problem(line, "[%s] %r has no key" % (section.name, content))
        else:
            if section.entry(key):
                problem(line, "[%s] %s is already on line %d" % (section.name, key, section.entry(key).line))
            if open_quote:
                problem(line, "[%s] %s: a quote is not closed" % (section.name, key))
            section.entries.append(Entry(key, value, line))
    return config


def read(path, name=None):
    """A Config from a file. A byte order mark or bytes that are not UTF-8 are problems, not errors."""
    data = pathlib.Path(path).read_bytes()
    found = []
    if data.startswith(BOM):
        data = data[len(BOM):]
        found.append((1, "starts with a byte order mark: save it as UTF-8 without one"))
    try:
        data.decode("utf-8")
    except UnicodeDecodeError as error:
        found.append((data.count(b"\n", 0, error.start) + 1, "is not UTF-8"))
    config = parse(data.decode("utf-8", errors="replace"), str(path) if name is None else name)
    config.problems[:0] = ["%s:%d: %s" % (config.name, line, what) for line, what in found]
    return config
