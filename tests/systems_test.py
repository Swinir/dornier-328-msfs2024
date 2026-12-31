"""The aircraft's systems (systems/): the module kept in project/ is that of today's sources, has the functions that the
simulator calls, and asks only for functions that the simulator has. What the systems do is tested with Rust."""
import hashlib
import json
import pathlib
import re
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import build_systems  # noqa: E402
import cfg  # noqa: E402
from build_systems import number  # noqa: E402

# Functions of the SDK's Vars and Events API that vars.rs and stick.rs in systems/sim/src declare.
GIVEN = {"fsVarsGetUnitId", "fsVarsRegisterLVar", "fsVarsLVarGet", "fsVarsLVarSet", "fsVarsGetAVarId", "fsVarsAVarGet",
         "fsVarsAVarSet", "execute_calculator_code", "fsEventsRegisterKeyEventHandler",
         "fsEventsUnregisterKeyEventHandler"}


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


def code(data):
    """The bytes of each function's instructions, without its list of local variables."""
    at = 8
    while at < len(data):
        section, (size, start) = data[at], number(data, at + 1)
        at = start + size
        if section == 10:
            count, here = number(data, start)
            for _ in range(count):
                size, here = number(data, here)
                kinds, first = number(data, here)
                for _ in range(kinds):
                    first = number(data, first)[1] + 1
                yield data[first:here + size]
                here += size


def newer(body):
    """The instructions in a function that the first WebAssembly did not have, but for memory.copy and memory.fill.
    A call through the table whose table number is written long counts too: old compilers want a single 0 there."""
    at, found = 0, []
    while at < len(body):
        what, start, at = body[at], at, at + 1
        if what in (0x02, 0x03, 0x04):                          # block, loop, if: what they give
            if body[at] not in (0x40, 0x7C, 0x7D, 0x7E, 0x7F):
                found.append("a block of several values at %d" % start)
            at = number(body, at)[1]
        elif what in (0x0C, 0x0D, 0x10, 0x20, 0x21, 0x22, 0x23, 0x24, 0x3F, 0x40, 0x41, 0x42):   # one number follows
            at = number(body, at)[1]
        elif what == 0x0E:                                      # br_table: a list of numbers and one more
            count, at = number(body, at)
            for _ in range(count + 1):
                at = number(body, at)[1]
        elif what == 0x11:
            at = number(body, at)[1]
            if body[at] != 0:
                found.append("call_indirect with a long table number at %d" % start)
            at = number(body, at)[1]
        elif 0x28 <= what <= 0x3E:                              # load and store: alignment and offset
            at = number(body, number(body, at)[1])[1]
        elif what in (0x43, 0x44):
            at += 4 if what == 0x43 else 8
        elif what == 0xFC and number(body, at)[0] in (10, 11):
            at += 3 if body[at] == 10 else 2
        elif not (what <= 0x01 or what in (0x05, 0x0B, 0x0F, 0x1A, 0x1B) or 0x45 <= what <= 0xBF):
            return found + ["instruction %#x at %d" % (what, start)]    # how long it is, this does not know
    return found


class Systems(unittest.TestCase):
    def setUp(self):
        self.module = build_systems.MODULE.read_bytes()

    def test_the_module_is_built_from_the_sources(self):
        self.assertEqual(build_systems.BUILT.read_text().split(),
                         [build_systems.sources(), "sources", hashlib.sha256(self.module).hexdigest(), "module"],
                         "run python tools/build_systems.py and commit what it writes")

    def test_it_is_a_module(self):
        self.assertEqual(self.module[:8], b"\0asm\1\0\0\0")

    def test_the_simulator_s_old_compiler_knows_its_instructions(self):
        bodies = list(code(self.module))
        self.assertGreater(len(bodies), 100)
        self.assertEqual([one for body in bodies for one in newer(body)], [])

    def test_newer_instructions_are_found(self):
        self.assertEqual(newer(bytes([0x41, 0x80, 0x01, 0x1A, 0x0B])), [])
        self.assertEqual(newer(bytes([0x41, 0x00, 0xC0, 0x0B])), ["instruction 0xc0 at 2"])      # i32.extend8_s
        self.assertEqual(newer(bytes([0x11, 0x02, 0x80, 0x80, 0x00, 0x0B])), ["call_indirect with a long table number "
                                                                              "at 0"])

    def test_it_has_no_part_that_the_simulator_stumbles_over(self):
        for part in build_systems.UNWANTED:
            self.assertNotIn(bytes([len(part)]) + part, self.module)

    def test_only_unwanted_parts_are_cut(self):
        head, wanted, code = b"\0asm\1\0\0\0", b"\0\4\3abc", b"\x0a\1\0"
        unwanted = b"\0\6\4name\7", b"\0\x13\x11StackSizesSection\1"
        self.assertEqual(build_systems.cleaned(head + unwanted[0] + wanted + unwanted[1] + code), head + wanted + code)

    def test_it_does_not_name_folders_of_the_computer_that_built_it(self):
        self.assertIsNone(re.search(rb"(?<![A-Za-z])[A-Za-z]:[\\/]|/home/|/Users/", self.module))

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

    def test_the_engines_idle_and_reverse_are_those_of_engines_cfg(self):
        config = cfg.read(build_systems.MODULE.parents[1] / "config/engines.cfg")
        code = "".join((ROOT / "systems/core/src/engines" / name).read_text(encoding="utf-8")
                       for name in ("control.rs", "levers.rs"))
        ours = {name: float(value) for name, value in re.findall(r"^pub const (\w+): f64 = (-?[\d.]+);", code, re.M)}
        given = {key: config.number("TURBINEENGINEDATA", key) for key in ("low_idle_n1", "high_idle_n1", "high_n1")}
        given["min_throttle_limit"] = config.number("GENERALENGINEDATA", "min_throttle_limit")
        given["beta"] = config.number("PROPELLER", "min_flight_beta_throttle_pos")
        self.assertEqual(given, {"beta": ours["BETA"] / 100, "low_idle_n1": ours["IDLE"], "high_idle_n1": ours["IDLE"],
                                 "high_n1": ours["FULL"], "min_throttle_limit": ours["REVERSE"] / 100})

    def test_the_engines_have_what_the_simulator_needs_to_keep_them_running(self):
        """Seen in the simulator: without the oil pressure the engines go out, and without the mixture's lock their
        condition levers give no fuel."""
        config = cfg.read(build_systems.MODULE.parents[1] / "config/engines.cfg")
        self.assertEqual(config.number("DISABLED_CONTROLS", "DisableMixtureControls"), 1)
        self.assertEqual(config.number("PROPELLER", "feathering_switches"), 1, "our module feathers by the switch")
        self.assertLess(config.number("PROPELLER", "propeller_moi"), 100, "with 865 a cold engine never turned it")
        self.assertGreater(config.number("TURBINEENGINEDATA", "min_condition_lever_for_combustion"), 0)
        for key in ("oil_press_max", "oil_press_tuning_constant", "oil_press_tc", "itt_peak_temperature"):
            self.assertGreater(config.number("TURBINEENGINEDATA", key), 0, key)
        flows = [config.number("TURBINEENGINEDATA", key)
                 for key in ("idle_fuel_flow", "idle_high_fuel_flow", "high_fuel_flow", "fuel_flow_max")]
        self.assertEqual(flows, sorted(flows))
        self.assertEqual(flows[0], flows[1], "the SDK asks for this with a condition lever")

    def test_the_parts_of_the_fuel_system_are_those_of_flight_model_cfg(self):
        config = cfg.read(build_systems.MODULE.parents[1] / "config/flight_model.cfg")
        code = (ROOT / "systems/sim/src/fuel.rs").read_text(encoding="utf-8")
        numbers = {name: [int(n) for n in re.findall(r"\d+", value)]
                   for name, value in re.findall(r"^const (\w+): (?:\[u32; 2\]|u32) = (.*);", code, re.M)}
        name = {kind: {n: config.hashmap("FUEL_SYSTEM", "%s.%d" % (kind, n))["Name"]
                       for n, _ in config.numbered("FUEL_SYSTEM", kind)} for kind in ("Tank", "Pump", "Valve")}
        for const, kind, part in (("ELECTRIC", "Pump", "ElectricPump"), ("JET", "Valve", "JetValve"),
                                  ("SHUT_OFF", "Valve", "ShutOff")):
            self.assertEqual([name[kind][n] for n in numbers[const]], ["Left" + part, "Right" + part])
        self.assertEqual([name["Valve"][n] for n in numbers["CROSSFEED"]], ["Crossfeed"])
        # systems/sim/src/fuel/reads.rs and avionics/src/kit/fuel.ts count them in this order
        self.assertEqual([name["Tank"][n] for n in range(1, 7)],
                         [side + kind for kind in ("Inner", "Outer", "Feeder") for side in ("Left", "Right")])

    def test_the_electric_fuel_pumps_have_their_circuits(self):
        folder = build_systems.MODULE.parents[1] / "config"
        fuel, power = (cfg.read(folder / name) for name in ("flight_model.cfg", "systems.cfg"))
        circuits = [power.hashmap("ELECTRICAL", "circuit.%d" % n) for n, _ in power.numbered("ELECTRICAL", "circuit")]
        pumps = [fuel.hashmap("FUEL_SYSTEM", "Pump.%d" % n) for n in (3, 4)]
        self.assertEqual([one["Name"] for one in circuits if one["Type"] == "CIRCUIT_FUEL_PUMP"],
                         [one["Index"] for one in pumps])

    def test_the_lines_against_ice_are_those_of_systems_cfg(self):
        config = cfg.read(build_systems.MODULE.parents[1] / "config/systems.cfg")
        code = (ROOT / "systems/sim/src/air/heat.rs").read_text(encoding="utf-8")
        named = re.findall(r'\((\d+), "(\w+)"\)', code)
        self.assertEqual(len(named), 5)
        for line, part in named:
            self.assertEqual(config.hashmap("ELECTRICAL", "line." + line)["Connection"], "MainBus," + part)

    def test_the_lines_of_the_radios_are_those_of_systems_cfg(self):
        config = cfg.read(build_systems.MODULE.parents[1] / "config/systems.cfg")
        code = (ROOT / "systems/sim/src/radios.rs").read_text(encoding="utf-8")
        named = re.findall(r'^    \((\d+), "([\w,]+)"', code, re.M)
        ends = {end.split(",")[1] for _, end in named}
        self.assertGreaterEqual(ends, {"Com1Bus", "Com2", "Nav1", "Nav2", "Transponder", "Marker", "Nav3", "Nav4"})
        for line, end in named:
            self.assertEqual(config.hashmap("ELECTRICAL", "line." + line)["Connection"], end)
        source = re.search(r"const HOT_SOURCE: u32 = (\d+);", code).group(1)
        self.assertEqual(config.hashmap("ELECTRICAL", "generator." + source)["Name"], "HotSource")

    def test_the_sim_s_own_unit_can_follow_ours(self):
        """An auxiliary power unit takes its events only with this section and a circuit of this type."""
        config = cfg.read(build_systems.MODULE.parents[1] / "config/systems.cfg")
        code = (ROOT / "systems/sim/src/apu.rs").read_text(encoding="utf-8")
        line, generator = (re.search(r"const %s: u32 = (\d+);" % name, code).group(1) for name in ("LINE", "GENERATOR"))
        end = config.hashmap("ELECTRICAL", "line." + line)["Connection"]
        self.assertEqual(end, config.hashmap("ELECTRICAL", "generator." + generator)["Name"] + ",MainBus")
        self.assertEqual(config.get("AUXILIARY POWER UNIT", "Available"), "1")
        starter = config.hashmap("ELECTRICAL", "circuit.33")
        self.assertEqual(starter["Type"], "CIRCUIT_APU_STARTER")
        self.assertIn("MainBus," + starter["Name"],
                      [config.hashmap("ELECTRICAL", "line.%d" % n)["Connection"] for n in range(1, 41)])


class TheCockpitsKnobs(unittest.TestCase):
    """A knob with named places gives 0, 1, 2 and so on, one without gives percent. Both sides must mean the same."""

    def test_the_audio_panels_have_the_keys_and_knobs_that_the_systems_read(self):
        cockpit = json.loads((ROOT / "data" / "cockpit-controls.json").read_text(encoding="utf-8"))
        there = {control["clip"][4:]: control for control in cockpit["controls"]}
        code = (ROOT / "systems/sim/src/audio.rs").read_text(encoding="utf-8")
        keys, knobs = (re.search(r"const %s: .*?\n\];" % name, code, re.S).group(0) for name in ("KEYS", "KNOBS"))
        names = re.findall(r'^    \("(\w+)", ', keys + knobs, re.M)
        self.assertEqual(len(names), 20)
        for name in names:
            for side in "LR":
                self.assertIn("%s_%s" % (name, side), there)
                row = cockpit["sim"].get("%s_%s" % (name, side), {})
                self.assertEqual(row.get("variable", "L:DO328_%s_%s" % (name, side)), "L:DO328_%s_%s" % (name, side))
        self.assertEqual([word for word, _ in there["MIC_MASK_L"]["positions"]], ["MASK", "MIC"])
        self.assertEqual([word for word, _ in there["ID_VOICE_R"]["positions"]], ["ID", "BOTH", "VOICE"])

    def test_the_cabin_altitude_by_hand_is_a_smooth_knob(self):
        sys.path.insert(0, str(ROOT / "tools" / "model"))
        import controls
        table = json.loads((ROOT / "data" / "cockpit-controls.json").read_text(encoding="utf-8"))
        rows = [row for part in table.values() if isinstance(part, list) for row in part]
        places = {row["object"]: controls.states(row, table["sim"]) for row in rows if "clip" in row}
        self.assertEqual(places["PANELS_PRESS_MAN_CAB_ALT"], [])
        self.assertEqual(places["PANELS_FUEL_XFEED"], ["LH", "OFF", "RH"])


if __name__ == "__main__":
    unittest.main()
