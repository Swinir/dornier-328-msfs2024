"""The aircraft's systems (systems/): the module kept in project/ is that of today's sources, has the functions that the
simulator calls, and asks only for functions that the simulator has. What the systems do is tested with Rust."""
import hashlib
import pathlib
import re
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import build_systems  # noqa: E402
import cfg  # noqa: E402

# Functions of the SDK's Vars API that systems/sim/src/vars.rs declares.
GIVEN = {"fsVarsGetUnitId", "fsVarsRegisterLVar", "fsVarsLVarGet", "fsVarsLVarSet", "fsVarsGetAVarId", "fsVarsAVarGet",
         "fsEventsTriggerKeyEvent"}


def number(data, at):
    """An unsigned LEB128 number of the binary format, and the place after it."""
    value = shift = 0
    while True:
        value |= (data[at] & 127) << shift
        shift, at = shift + 7, at + 1
        if data[at - 1] < 128:
            return value, at


def text(data, at):
    size, at = number(data, at)
    return data[at:at + size].decode(), at + size


def limits(data, at):
    kind, at = data[at], at + 1
    for _ in range(1 + (kind & 1)):
        _, at = number(data, at)
    return at


def surface(data):
    """The names that a module takes from outside, each with where from, and those it gives."""
    taken, given, at = [], [], 8
    while at < len(data):
        section = data[at]
        size, start = number(data, at + 1)
        at = start + size
        if section not in (2, 7):
            continue
        count, here = number(data, start)
        for _ in range(count):
            name, here = text(data, here)
            if section == 7:
                given.append(name)
                _, here = number(data, here + 1)
                continue
            item, here = text(data, here)
            taken.append((name, item))
            kind, here = data[here], here + 1
            if kind == 0:
                _, here = number(data, here)
            elif kind == 3:
                here += 2
            else:
                here = limits(data, here + (kind == 1))
    return taken, given


class Systems(unittest.TestCase):
    def setUp(self):
        self.module = build_systems.MODULE.read_bytes()

    def test_the_module_is_built_from_the_sources(self):
        self.assertEqual(build_systems.BUILT.read_text().split(),
                         [build_systems.sources(), "sources", hashlib.sha256(self.module).hexdigest(), "module"],
                         "run python tools/build_systems.py and commit what it writes")

    def test_it_is_a_module(self):
        self.assertEqual(self.module[:8], b"\0asm\1\0\0\0")

    def test_it_gives_what_the_simulator_calls(self):
        given = surface(self.module)[1]
        name = self.system()["SystemName"]
        wanted = [name + "_system_" + end for end in ("init", "update", "kill")]
        for one in (*wanted, *build_systems.EXPORTS, "memory", "__indirect_function_table"):
            self.assertIn(one, given)

    def test_it_takes_only_what_the_simulator_has(self):
        for source, name in surface(self.module)[0]:
            self.assertIn(source, ("env", "wasi_snapshot_preview1"))
            if source == "env":
                self.assertIn(name, GIVEN)

    def system(self):
        config = cfg.read(build_systems.MODULE.parents[1] / "config/systems.cfg")
        return {key: config.get("WASM_SYSTEM.0", key) for key in ("ModulePath", "SystemName")}

    def test_systems_cfg_names_the_module(self):
        inside = build_systems.MODULE.relative_to(ROOT / "project/PackageSources").as_posix()
        self.assertEqual(self.system()["ModulePath"], inside)

    def test_the_lines_of_the_lights_are_those_of_systems_cfg(self):
        config = cfg.read(build_systems.MODULE.parents[1] / "config/systems.cfg")
        code = (ROOT / "systems/sim/src/lines.rs").read_text(encoding="utf-8")
        named = {int(line): light for line, light in re.findall(r'^    \((\d+), "(\w+)"', code, re.M)}
        lights = {}
        for number, _ in config.numbered("ELECTRICAL", "line"):
            end = config.hashmap("ELECTRICAL", "line.%d" % number)["Connection"].split(",")[1]
            if end.startswith("Light"):
                lights[number] = end
        self.assertEqual(named, lights)


if __name__ == "__main__":
    unittest.main()
