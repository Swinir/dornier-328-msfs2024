"""The aircraft's model files: the writer for big models (tools/model/document.py), the levels of detail and XML files
of its parts (modular.py, behaviours.py, controls.py) and the checks on them all (model_files.py, model_keys.py).
Blender is not needed: a small part made here goes through the same writer as the real ones."""
import contextlib
import io
import array
import json
import pathlib
import re
import shutil
import sys
import tempfile
import unittest
import unittest.mock
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tests"))
import cfg  # noqa: E402
import datasheet  # noqa: E402
import package_cameras  # noqa: E402
import package_values  # noqa: E402
from blender.export import looks, textures, tints  # noqa: E402
from blender.materials import MATERIALS  # noqa: E402
from gltf_test import EXTENSIONS_SEEN, SEEN_IN_THE_SAMPLE  # noqa: E402
from model import behaviours, control_list, controls, document, install, model_files, model_keys  # noqa: E402
from model import modular, part_lights, reader, rules, tablet  # noqa: E402

PICTURE = "DO328_TEST_ALBD.PNG"
CONTROLS = {
    "controls": [
        {"clip": "CTL_NAV_LIGHTS", "object": "SWITCH", "kind": "switch", "label": "NAV",
         "positions": [["OFF", 0], ["ON", 100]]},
        {"clip": "CTL_FIRE", "object": "BUTTON", "kind": "button", "label": "FIRE <1>", "positions": []},
        {"clip": "CTL_FIRE_GUARD", "object": "GUARD", "kind": "guard", "label": "",
         "positions": [["SHUT", 0], ["OPEN", 100]]},
        {"clip": "CTL_DIM", "object": "KNOB", "kind": "knob", "label": "DIM", "positions": []},
        {"clip": "CTL_MODE", "object": "MODE", "kind": "knob", "label": "MODE",
         "positions": [["A/B", 0], ["A B", 30], ["+", 100]]},
        {"clip": "CTL_POWER", "object": "POWER", "kind": "lever", "label": "",
         "positions": [["GI", 23], ["MAX", 100]]},
        {"clip": "CTL_TUNE", "object": "TUNE", "kind": "endless", "label": "", "positions": []}],
    "sim": {"NAV_LIGHTS": {"variable": "A:LIGHT NAV, bool", "set": "(>K:NAV_LIGHTS_SET)"},
            "POWER": {"variable": "L:DO328_POWER", "set": "(>L:DO328_POWER)", "type": "PERCENT"}}}


def packed(rows, code="f"):
    return array.array(code, [value for row in rows for value in row]).tobytes()


def strip(count, far=1.0, high=1.0):
    """A flat strip of `count` squares as the attributes and indices of a primitive."""
    points = [(x / count, 0.0, z) for x in range(count + 1) for z in (0.0, 1.0)]
    faces = [corner for x in range(count) for corner in ((2 * x, 2 * x + 1, 2 * x + 3), (2 * x, 2 * x + 3, 2 * x + 2))]
    return ({"POSITION": packed(points), "NORMAL": packed([(0.0, 1.0, 0.0)] * len(points)),
             "TEXCOORD_0": packed([(far * x, high * z) for x, _, z in points])}, packed(faces, "H"))


def part(count, clips, name="PAINT_TEST", far=1.0, high=1.0, nodes=()):
    """A part of `count` squares with a node of its own for each clip."""
    made = document.Document(modular.TEXTURES)
    material = made.material({"name": name, "pbrMetallicRoughness": {
        "baseColorTexture": {"index": made.texture(PICTURE)}}})
    root = made.node("PART")
    made.mesh(root, [(material, *strip(count, far, high))])
    for clip, node in list(clips) + [(None, node) for node in nodes]:
        at = made.node(node, root)
        if clip:
            made.animation(clip, [(at, "translation", [0.0, 1.0], [(0.0, 0.0, 0.0), (0.0, 1.0, 0.0)])])
    return made


class Aircraft(unittest.TestCase):
    """Works on a copy of a small aircraft of one part in three levels that has nothing wrong."""

    def setUp(self):
        self.home = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.home)
        self.folder = self.home / "attachments" / modular.COMPANY / "Tail" / "model"
        self.textures = self.home / "common" / "texture"
        self.textures.mkdir(parents=True)
        for end in ("", ".xml"):
            (self.textures / (PICTURE + end)).write_bytes(b"")
        self.level(0, part(3000, [("RUDDER", "RUDDER_NODE")]))
        self.level(1, part(900, [("RUDDER", "RUDDER_NODE")]))
        self.level(2, part(40, []))
        modular.write(self.home)

    def level(self, number, made):
        name = "Do328_TAIL_LOD%02d" % number
        document.write(self.folder, name, made.finish(name + ".bin"))

    def wrong(self):
        return model_files.problems(self.home)

    def says(self, words):
        found = self.wrong()
        self.assertTrue(any(words in one for one in found), "%r is not in %s" % (words, found))


class ChecksTest(Aircraft):
    def test_nothing_is_wrong_with_the_small_aircraft(self):
        self.assertEqual(self.wrong(), [])

    def test_a_missing_picture_or_side_file(self):
        (self.textures / (PICTURE + ".xml")).unlink()
        self.assertEqual(self.wrong(), ["texture %s.xml: not in texture" % PICTURE])

    def test_a_clip_that_nothing_moves(self):
        self.level(0, part(3000, [("RUDDER", "RUDDER_NODE"), ("NOBODY", "OTHER")]))
        modular.write(self.home)
        self.says("Tail.xml: nothing moves NOBODY")
        self.says("animation NOBODY: no row")

    def test_a_clip_that_the_model_lost(self):
        self.level(0, part(3000, []))
        self.says("Tail.xml: moves RUDDER, which is not in the model")

    def test_a_middle_level_that_does_not_move(self):
        self.level(1, part(900, []))
        self.says("LOD01.gltf: does not move RUDDER")

    def test_levels_that_do_not_shrink(self):
        self.level(1, part(3000, [("RUDDER", "RUDDER_NODE")]))
        self.says("no fewer than the level before it")

    def test_a_farthest_level_that_is_too_heavy(self):
        self.level(2, part(100, []))
        self.says("the farthest level has 200 triangles")
        self.says("the farthest level has 202 vertices")

    def test_a_height_on_screen_that_the_vertices_do_not_allow(self):
        self.level(0, part(30000, [("RUDDER", "RUDDER_NODE")]))
        self.says("Tail.xml: shows Do328_TAIL_LOD00.gltf from")

    def test_an_unknown_key_and_an_unknown_extension(self):
        made = part(3000, [("RUDDER", "RUDDER_NODE")])
        made.materials[0]["shine"] = 1
        made.materials[0]["extensions"] = {"ASOBO_material_nothing": {}, "ASOBO_material_draw_order": {"order": 1}}
        self.level(0, made)
        self.says("unknown key materials[].shine")
        self.says("unknown extension ASOBO_material_nothing")
        self.says("unknown key order in ASOBO_material_draw_order")

    def test_two_nodes_of_one_name(self):
        self.level(0, part(3000, [("RUDDER", "RUDDER_NODE")], nodes=["TWICE", "TWICE"]))
        self.says("two nodes are called TWICE")

    def test_texture_coordinates_too_far_out(self):
        self.level(0, part(3000, [("RUDDER", "RUDDER_NODE")], far=40.0))
        self.says("texture coordinates reach 40")

    def test_something_that_is_no_number(self):
        self.level(0, part(3000, [("RUDDER", "RUDDER_NODE")], far=float("nan")))
        self.says("holds something that is no number")

    def test_a_decal_on_glass(self):
        made = part(3000, [("RUDDER", "RUDDER_NODE")])
        glass, decal = (made.material({"name": name}) for name in ("CABIN_WINDOW", "DECAL_LABELS"))
        made.mesh(made.node("PANE", 0), [(glass, *strip(2)), (decal, *strip(2))])
        self.level(0, made)
        self.says("PANE has a decal on glass")

    def test_a_picture_without_texture_coordinates(self):
        self.level(0, part(3000, [("RUDDER", "RUDDER_NODE")], far=0.0, high=0.0))
        self.says("PART, PAINT_TEST: all texture coordinates are 0")
        screen, pane = ({"name": name} for name in ("SCREEN_PFD1", "SCREEN_GLASS"))
        self.assertTrue(model_files.drawn_on(screen))
        self.assertFalse(model_files.drawn_on(pane))

    def test_baked_shade_needs_no_first_texture_coordinates(self):
        shade = {"ASOBO_extra_occlusion": {"extraOcclusionTexture": {"index": 0, "texCoord": 1}}}
        self.assertFalse(model_files.drawn_on({"name": "CHROME_SHADED", "extensions": shade}))
        self.assertTrue(model_files.drawn_on({"name": "STEEL", "normalTexture": {"index": 0}}))

    def test_an_unseen_helper_in_a_far_level(self):
        for number, count in ((1, 900), (2, 40)):
            self.level(number, part(count, [("RUDDER", "RUDDER_NODE")] if number == 1 else [], name="OCCLUDER"))
            self.says("LOD%02d.gltf: OCCLUDER belongs in the nearest level only" % number)

    def test_too_many_triangles_in_all(self):
        whole = {("exterior", 0): (800000, {"A"}, 1000), ("interior", 0): (800000, {"A"}, 1000),
                 ("interior", 1): (10, set(map(str, range(70))), 9)}
        self.assertEqual(model_files.over_caps(whole), [
            "level 0 of all parts: 1600000 triangles, wanted 1500000 at most",
            "level 0 of all parts: 2000 pieces, wanted 1900 at most",
            "level 1 of the interior: 70 materials, wanted 60 at most"])

    def test_a_control_whose_node_is_gone(self):
        xml = self.folder / "Tail.xml"
        lamp = "\t\t<Component ID=\"LAMP\"><NODE_ID>GONE</NODE_ID></Component>\n\t</CompileBehaviors>"
        xml.write_text(xml.read_text(encoding="utf-8").replace("\t</CompileBehaviors>", lamp), encoding="utf-8")
        self.says("names the node GONE, which is not in the model")


class ModularTest(Aircraft):
    def test_the_curve_of_the_documentation(self):
        for vertices, least in ((500, 0), (2500, 1), (17500, 7), (150000, 60), (500000, 141.4)):
            self.assertAlmostEqual(modular.height(vertices), least)

    def test_levels_show_from_ever_smaller_heights_and_the_last_always(self):
        sizes = [size for _, _, size in modular.levels(self.folder)]
        self.assertIsNone(sizes[-1])
        self.assertEqual(sizes[:-1], sorted(set(sizes[:-1]), reverse=True))

    def test_every_xml_file_can_be_read(self):
        for name, text in modular.files(self.home).items():
            if name.endswith(".xml"):
                with self.subTest(name):
                    ET.fromstring(text.split("?>", 1)[1])

    def test_only_the_parts_that_are_there_are_attached(self):
        text = modular.files(self.home)["presets/swinir/passenger/config/attached_objects.cfg"]
        self.assertEqual(re.findall(r'alias = "(\w+)"', text), ["Tail"])
        self.assertIn("[SIM_ATTACHMENT.0]", text)

    def test_the_base_is_an_empty_model(self):
        made, data = modular.base()
        self.assertEqual(([node["name"] for node in made["nodes"]], data, "meshes" in made),
                         ([modular.NODE, tablet.NODE], b"", False))

    def test_the_tablet_hangs_in_the_cockpit_and_looks_at_the_captain(self):
        self.assertNotIn("Tablet", modular.attached(["Body"]))
        self.assertIn('[SIM_ATTACHMENT.1]\nalias = "Tablet"', modular.attached(["Cockpit"]))
        eye = [e - t for e, t in zip(tablet.EYE, tablet.TABLET)]
        for told, wanted in zip(reader.turned(tablet.turned(), (0, 0, -1)), tablet.sim(tablet.unit(eye))):
            self.assertAlmostEqual(told, wanted, 6)
        self.assertGreater(reader.turned(tablet.turned(), (0, 1, 0))[1], 0.5, "upright")
        self.assertAlmostEqual(reader.turned(tablet.turned(), (1, 0, 0))[1], 0, 6, "level")
        # the cameras count from the same origin: right, up and forward
        origin = package_values.mac(datasheet.get, package_values.ORIGIN) - package_values.nose(datasheet.get)
        x, y, z = tablet.TABLET
        right, up, forward = package_cameras.offset(package_cameras.OUTSIDE, (x, -y, z), origin)
        for told, wanted in zip(tablet.place(), (-right, up, forward)):
            self.assertAlmostEqual(told, wanted, 6)
        self.assertEqual(tablet.EYE, (package_cameras.EYE[0], -package_cameras.EYE[1], package_cameras.EYE[2]))


class DocumentTest(unittest.TestCase):
    def test_it_keeps_the_rules_and_reads_back(self):
        made, data = part(5, [("RUDDER", "RUDDER_NODE")]).finish("x.bin")
        self.assertEqual(rules.problems(made, data), [])
        self.assertEqual(len(reader.rows(made, data, made["meshes"][0]["primitives"][0]["attributes"]["POSITION"])), 12)

    def test_the_keys_it_may_write_were_seen_in_the_sample(self):
        inside_extras = {"materials[].extras.ASOBO_material_code"}  # the survey did not look into the extras
        self.assertEqual(model_keys.CORE - SEEN_IN_THE_SAMPLE, inside_extras)
        self.assertEqual(set(model_keys.EXTENSIONS) - EXTENSIONS_SEEN, set())

    def test_bytes_that_are_not_whole_rows(self):
        with self.assertRaises(ValueError):
            document.Store().add("vertex", "f", 3, bytes(16))


class InstallTest(Aircraft):
    """Installs the small aircraft over a placeholder with configs beside it."""

    def setUp(self):
        super().setUp()
        self.project = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.project)
        self.preset = "presets/swinir/passenger/config/"
        self.stays = ["common/config/engines.cfg", self.preset + "aircraft.cfg", "common/panel/panel.cfg",
                      "attachments/swinir/Tail/config/systems.cfg", "common/texture/hand_made.png"]
        self.goes = ["common/model/Do328_LOD00.gltf", "common/model/Do328_LOD00.bin",
                     "common/texture/Do328_Old_albd.png", "attachments/swinir/Gear/model/Gear.xml",
                     "attachments/swinir/Gear/model/Do328_GEAR_LOD00.gltf",
                     "attachments/swinir/Gear/attachment.cfg"]
        for name in self.stays + self.goes + ["common/model/model.cfg"]:
            (self.project / name).parent.mkdir(parents=True, exist_ok=True)
            (self.project / name).write_text("old", encoding="utf-8")

    def test_the_new_model_stands_where_the_old_one_was_and_the_configs_stay(self):
        (self.textures / "DO328_NOBODY_ALBD.PNG").write_bytes(b"not named by any model")
        sizes = install.install(self.home, self.project)
        self.assertEqual(model_files.problems(self.project), [])
        there = {file.relative_to(self.project).as_posix() for file in self.project.rglob("*") if file.is_file()}
        self.assertEqual(there, set(install.wanted(self.home)) | set(self.stays))
        self.assertEqual({(self.project / name).read_text(encoding="utf-8") for name in self.stays}, {"old"})
        self.assertIn(self.preset + "attached_objects.cfg", there)
        self.assertNotEqual((self.project / "common/model/model.cfg").read_text(encoding="utf-8"), "old")
        self.assertEqual(sum(count for count, _ in sizes.values()), len(install.wanted(self.home)))
        self.assertIn("in all", install.told(sizes))

    def test_a_build_with_a_fault_changes_nothing(self):
        (self.textures / PICTURE).unlink()
        with self.assertRaisesRegex(ValueError, "not installed"):
            install.install(self.home, self.project)
        self.assertTrue(all((self.project / name).is_file() for name in self.goes))

    def test_the_propellers_are_named_once_and_other_configs_are_not_touched(self):
        propellers = [{"engine": 1, "slow": "A", "fast": "B"}, {"engine": 2, "slow": "C", "fast": "D"}]
        text = install.name_propellers("[X]\na = 1\n\n[PROPELLER]\nb = 2\n", propellers)
        self.assertEqual(text, "[X]\na = 1\n\n[PROPELLER]\nprop_node.0 = SimAttachmentAlias:Propeller #Nodes:A_MESH, B_MESH\n"
                               "prop_node.1 = SimAttachmentAlias:Propeller #Nodes:C_MESH, D_MESH\nb = 2\n")
        self.assertEqual(install.name_propellers(text, propellers), text)
        self.assertEqual(install.name_propellers("old", propellers), "old")

    def test_the_copy_of_the_project_has_all_but_what_the_sims_tool_wrote(self):
        source, copy = self.project / "project", self.project / "build/project"
        aircraft = modular.AIRCRAFT.relative_to(install.PROJECT)
        for name in (aircraft / "common/config/engines.cfg", "Do328.xml", "Packages/big.bgl", "PackagesMetadata/a"):
            (source / name).parent.mkdir(parents=True, exist_ok=True)
            (source / name).write_text("x", encoding="utf-8")
        with unittest.mock.patch.multiple(install, PROJECT=source, COPY=copy, TILES=self.project / "none"), \
                unittest.mock.patch.object(modular, "AIRCRAFT", source / aircraft), \
                contextlib.redirect_stdout(io.StringIO()) as said:
            self.assertEqual(install.fresh_copy(), copy / aircraft)
        self.assertEqual({file.relative_to(copy).as_posix() for file in copy.rglob("*") if file.is_file()},
                         {(aircraft / "common/config/engines.cfg").as_posix(), "Do328.xml"})
        self.assertIn("without the radar's terrain", said.getvalue())

    def test_the_terrains_tiles_go_beside_the_screens(self):
        source, copy, made = self.project / "project", self.project / "build/project", self.project / "tiles"
        aircraft = modular.AIRCRAFT.relative_to(install.PROJECT)
        (source / aircraft).mkdir(parents=True)
        made.mkdir()
        for name in ("index.json", "N00E000.bin"):
            (made / name).write_text("x", encoding="utf-8")
        with unittest.mock.patch.multiple(install, PROJECT=source, COPY=copy, TILES=made), \
                unittest.mock.patch.object(modular, "AIRCRAFT", source / aircraft):
            install.fresh_copy()
        there = copy / "PackageSources/Copys/Do328-Instruments/terrain"
        self.assertEqual(sorted(file.name for file in there.iterdir()), ["N00E000.bin", "index.json"])

    def test_an_empty_folder_is_not_installed(self):
        with self.assertRaisesRegex(ValueError, "holds no model"):
            install.install(self.project / "nothing", self.project)


class LooksTest(unittest.TestCase):
    """The materials that the exporter writes. looks.py is standard library, so Blender is not needed."""

    def entry(self, name, shade=None):
        made = document.Document(modular.TEXTURES)
        looks.entry(made, name, shade=shade)
        made.node("ROOT")
        table = made.finish("x.bin")[0]
        self.assertEqual(model_keys.unknown(table), [])
        self.files = [str(image) for image in table.get("images", [])]
        return made.materials[0]

    def uses(self, *names):
        for name in names:
            self.assertTrue(any(name in one for one in self.files), (name, self.files))

    def test_every_material_can_be_written_with_keys_that_are_known(self):
        for name in [*MATERIALS, *looks.TYRES, *tints.LENDERS, looks.COLLISION, looks.OCCLUDER]:
            with self.subTest(name):
                self.entry(looks.lamp(name, "NODE") if name.startswith("LIGHT_") else name)

    def test_a_lamp_is_as_bright_as_its_node_says(self):
        for node, bright in (("BODY_LANDING_L_LAMPS", 200000), ("GEAR_NOSE_LAMP_L", 90000), ("WING_LIGHT_NAV_L", 1000)):
            name = looks.lamp("LIGHT_WHITE", node)
            self.assertEqual(looks.base(name), "LIGHT_WHITE")
            self.assertEqual(max(self.entry(name)["emissiveFactor"]), bright)

    def test_a_white_lamp_of_the_panels_is_warmer_than_others(self):
        panels, cabin = (self.entry(looks.lamp("LIGHT_WHITE", node))["emissiveFactor"]
                         for node in ("PANELS_LAMP_TEST_EMG", "CABIN_LAMPS"))
        self.assertEqual(panels, [part * looks.LUMINANCE["PANELS"] for part in (1.0, 0.70, 0.46)])
        self.assertLess(panels[2] / panels[0], cabin[2] / cabin[0])

    def test_a_seam_has_its_own_colour_and_the_rivets_relief(self):
        look = self.entry("DECAL_SEAMS")["extensions"]["ASOBO_material_geometry_decal"]
        self.assertEqual((look["baseColorBlendFactor"], look["normalBlendFactor"]), (1.0, 1.0))
        self.uses("DO328_DECAL_SEAMS_ALBD", "DO328_DECAL_RIVETS_NORM", "DO328_DECAL_RIVETS_COMP")

    def test_every_screen_has_the_picture_of_an_idle_one(self):
        screens = [name for name in MATERIALS if looks.kind(name) == "screen"]
        self.assertLessEqual({"SCREEN_CLEARANCE", "SCREEN_VOLTS", "SCREEN_LANDING", "SCREEN_OUTBOARD"}, set(screens))
        for name in screens:
            with self.subTest(name):
                self.assertEqual(self.entry(name)["emissiveFactor"], [looks.LUMINANCE["SCREEN"]] * 3)
                self.uses("SCREEN_IDLE_ALBD", "SCREEN_IDLE_COMP", "SCREEN_IDLE_EMIS")

    def test_a_pane_has_its_mask_and_only_the_windscreen_fine_scratches(self):
        self.assertIn("scratchesNormalTexture", self.entry("WINDSCREEN")["extensions"]["ASOBO_material_windshield_v3"])
        self.uses("WINDSCREEN_MASK", "WINDSCREEN_COMP", "WINDSCREEN_SCRA")
        self.assertEqual(self.entry("CABIN_WINDOW")["extensions"]["ASOBO_material_windshield_v3"], {"enabled": True})
        self.uses("CABIN_WINDOW_MASK", "CABIN_WINDOW_COMP")

    def test_baked_shade_is_on_the_second_coordinates_of_opaque_materials(self):
        made = self.entry("STEEL", "DO328_GEAR_AO.PNG")
        self.assertEqual(made["extensions"]["ASOBO_extra_occlusion"]["extraOcclusionTexture"]["texCoord"], 1)
        self.assertEqual([looks.shaded(name) for name in ("STEEL", "TYRE_LEFT", "WINDSCREEN", "DECAL_SEAMS")],
                         [True, True, False, False])

    def test_a_white_lamp_of_the_panels_shines_in_a_warm_colour(self):
        red, green, blue = self.entry("LIGHT_WHITE_PANELS")["emissiveFactor"]
        self.assertTrue(red == looks.LUMINANCE["PANELS"] > green > blue)

    def test_a_decal_lies_on_the_aircraft(self):
        self.assertTrue(self.entry("DECAL_LABELS")["extensions"]["ASOBO_material_geometry_decal"]["decalChan2"])

    def test_the_dirt_over_the_paint_is_shown_by_the_choice_on_the_tablet(self):
        text = "\n".join(behaviours.code("exterior", [], nodes=["BODY_STATIC", "BODY_STATIC_WORN"]))
        self.assertIn("<NODE_ID>BODY_STATIC_WORN</NODE_ID>", text)
        self.assertEqual(text.count("ASOBO_GT_Component_Visibility_Template"), 1)
        self.assertIn("(L:DO328_DIRT)", text)

    def test_a_column_goes_out_of_sight_with_all_that_is_on_it_and_leaves_its_boot(self):
        names = [row["object"] for row in controls.load()["controls"]]
        mine = sorted({name for name in names if re.search("COLUMN|YOKE|BOOT", name)} | {"COCKPIT_YOKE_L", "COCKPIT_COLUMN_L"})
        text = "\n".join(behaviours.code("interior", [], nodes=mine))
        for name in mine:
            self.assertEqual("<NODE_ID>%s</NODE_ID>" % name in text, "BOOT" not in name, name)
        self.assertIn("COCKPIT_BOOT_L", mine)
        self.assertIn("(L:DO328_YOKE_HIDDEN_L) !", text)

    def test_the_simulator_s_templates_are_those_of_the_library_that_is_included(self):
        # all names of ASOBO_EX1 end so; those of the older library, which the package tool then does not find, do not
        text = "\n".join(behaviours.code("exterior", [], nodes=["BODY_STATIC_WORN"]))
        for name in re.findall(r'Use(?:Template|ParametersFn) Name="(\w+)"', text):
            self.assertRegex(name, "_(Template|Helper|Parameters)$")

    def test_the_propeller_s_kind_is_in_its_extras(self):
        made = self.entry("PROPELLER")
        self.assertEqual((made["extras"], made["alphaMode"]), ({"ASOBO_material_code": "Propeller"}, "OPAQUE"))

    def test_lamps_get_behaviour_code(self):
        made = document.Document()
        for node, name in (("PANELS_LAMP_FIRE", "LIGHT_RED_PANELS"), ("BODY_BEACON", "LIGHT_RED_BEACON"),
                           ("X", "STEEL")):
            made.mesh(made.node(node), [(made.material({"name": name}), *strip(1))])
        lamps = modular.lamps_of(made.finish("x.bin")[0])
        self.assertEqual(lamps, ["PANELS_LAMP_FIRE", "BODY_BEACON"])
        self.assertIn("(L:DO328_LAMP_FIRE)", "\n".join(behaviours.code("interior", [], lamps)))

    def test_a_legend_is_dark_until_it_is_lit_and_shares_the_lettering_s_picture(self):
        legend = self.entry("DECAL_LEGEND")
        self.uses("DO328_DECAL_COCKPIT_ALBD", "DO328_DECAL_COCKPIT_EMIS")
        self.assertGreater(max(legend["emissiveFactor"]), 0)
        look = legend["extensions"]["ASOBO_material_geometry_decal"]
        self.assertLess(look["baseColorBlendFactor"], 0.2)

    def test_a_white_material_has_the_relief_of_its_lender_and_no_colour(self):
        surface = self.entry("TINT_PLASTIC", "DO328_COCKPIT_AO.PNG")["pbrMetallicRoughness"]
        self.assertEqual(surface["baseColorFactor"], [1.0, 1.0, 1.0, 1.0])
        self.uses("DO328_PLASTIC_BLACK_NORM", "DO328_COCKPIT_AO")
        for lender in tints.LENDERS.values():
            self.assertNotIn("ALBD", textures.pictures(lender))

    def test_only_what_differs_in_colour_alone_becomes_one_material_near_by(self):
        near = {name: tints.family(name, 0) for name in MATERIALS}
        self.assertEqual([near[name] for name in ("RED", "PLASTIC_WHITE", "YOKE_BLUE", "PAINT_WHITE")],
                         ["TINT_PLASTIC", "TINT_PLASTIC", "TINT_PANEL", "TINT_PAINT"])
        for name in ("STEEL", "CHROME", "PANEL", "PROPELLER", "PAINT_BODY", "TYRE", "DECAL_LABELS", "LIGHT_RED"):
            self.assertEqual(near[name], name)
        for name, white in near.items():
            if white != name:
                self.assertEqual(textures.pictures(name), textures.pictures(tints.LENDERS[white]))

    def test_far_away_there_is_paint_and_metal_then_paint_alone(self):
        self.assertEqual([tints.family("STEEL", level) for level in (1, 2, 3)], ["STEEL", "TINT_METAL", "TINT_PAINT"])
        self.assertEqual([tints.family(name, 4) for name in ("CARPET", "PROPELLER", "PAINT_BODY")],
                         ["TINT_PAINT", "PROPELLER", "PAINT_BODY"])

    def test_joined_materials_are_known_and_nearly_the_same(self):
        for name, other in looks.JOINED.items():
            with self.subTest(name):
                (kind, colour, metal, _), (kept, close, shine, _) = MATERIALS[name], MATERIALS[other]
                self.assertEqual((kind, metal), (kept, shine))
                self.assertLess(max(abs(a - b) for a, b in zip(colour, close)), 0.06)
                self.assertNotIn(other, looks.JOINED)


class LightsTest(unittest.TestCase):
    """The lights on moving parts, and that the tables of the model fit the aircraft's systems.cfg."""

    @classmethod
    def setUpClass(cls):
        cls.table, cls.cockpit = behaviours.load(), controls.load()
        cls.systems = cfg.read(modular.AIRCRAFT / "common/config/systems.cfg", "systems.cfg")
        cls.lights = [cls.systems.hashmap("LIGHTS", "lightdef.%d" % number)
                      for number, _ in enumerate(cls.systems.numbered("LIGHTS", "lightdef"))]

    def test_a_part_with_such_a_lamp_brings_its_light(self):
        text = part_lights.config(self.table, ["GEAR_NOSE_LAMP_L", "X"], "Written")
        self.assertIn("lightdef.0 = Name:TaxiLeft #Type:6 #Index:1 #", text)
        self.assertIn("#Node:GEAR_NOSE_LAMP_L #", text)
        self.assertNotIn("lightdef.1", text)
        self.assertIsNone(part_lights.config(self.table, ["X"], "Written"))

    def test_its_potentiometer_follows_the_part(self):
        text = "\n".join(behaviours.code("exterior", [], nodes=["GEAR_NOSE_LAMP_L", "GEAR_NOSE_LAMP_R"]))
        ET.fromstring(text)
        self.assertEqual(text.count("14 (&gt;K:2:LIGHT_POTENTIOMETER_SET)"), 1)
        for row in self.table["part_lights"]["rows"]:
            self.assertEqual(depth(row["when"]), 1)

    def test_every_potentiometer_of_a_light_is_turned_by_something(self):
        turned = {int(hit) for row in self.cockpit["sim"].values()
                  for hit in re.findall(r" (\d+) \(>K:2:LIGHT_POTENTIOMETER_SET\)", row.get("set", ""))}
        used = {int(light["PotentiometerIndex"]) for light in self.lights} - {0}
        self.assertEqual(used - turned, set())
        self.assertFalse(turned & {row["potentiometer"] for row in self.table["part_lights"]["rows"]})

    def test_every_circuit_that_a_lamp_or_a_switch_asks_for_is_there(self):
        """With its number, which counts the circuits of one type; the name of the pedestal's is the simulator's own."""
        kinds = [self.systems.hashmap("ELECTRICAL", "circuit.%d" % (number + 1))["Type"]
                 for number, _ in enumerate(self.systems.numbered("ELECTRICAL", "circuit"))]
        codes = " ".join([row["code"] for row in self.table["lamps"]]
                         + [row.get("variable", "") for row in self.cockpit["sim"].values()])
        asked = re.findall(r"A:LIGHT ([A-Z]+)(?: ON)?(?::(\d+))?,", codes)
        self.assertGreater(len(asked), 12)
        for kind, number in asked:
            self.assertGreaterEqual(kinds.count("CIRCUIT_LIGHT_" + kind), int(number or 1), kind)

    def test_the_emergency_lights_do_not_hang_on_the_cabin_s_circuit(self):
        for node in ("CABIN_EMERGENCY_LAMPS", "BODY_EMERGENCY_LAMPS"):
            self.assertEqual(behaviours.lamp_code(self.table, self.cockpit, node),
                             "(L:DO328_EMERGENCY_LIGHTS_LIT)")
        self.assertIn("LIGHT CABIN", behaviours.lamp_code(self.table, self.cockpit, "CABIN_LAMPS"))


class BehavioursTest(unittest.TestCase):
    def test_every_row_can_be_written(self):
        table = behaviours.load()
        text = "\n".join(behaviours.code("exterior", table["animations"], ["NAV_LAMP"], ["PROP_L", "PROP_L_FAST"],
                                         table, CONTROLS))
        ET.fromstring(text)
        self.assertNotIn("{", text)
        for name in table["animations"]:
            self.assertIn("<ANIM_NAME>%s</ANIM_NAME>" % name, text)
        self.assertIn("<NODE_VISIBLE_AT_HIGH_RPM>PROP_L_FAST<", text)
        self.assertNotIn("PROP_R", text)

    def test_the_groups_the_brackets_and_the_stack_of_every_code(self):
        table = behaviours.load()
        for name, row in list(table["animations"].items()) + [(row["node"], row) for row in table["lamps"]]:
            with self.subTest(name):
                self.assertEqual(depth(behaviours.filled(row["code"])), 1)

    def test_the_stack_of_every_light_and_every_knob_s_lettering(self):
        table, cockpit = behaviours.load(), controls.load()
        for name, code in behaviours.lights(table, cockpit).items():
            with self.subTest(name):
                self.assertEqual(depth(behaviours.filled(code)), 1)
                shining = behaviours.lamp_code(table, cockpit, "PANELS_LAMP_" + name)
                self.assertEqual(depth(behaviours.filled(shining)), 1)
        clips = {control["clip"] for control in cockpit["controls"]}
        for row in table["lettering"]["knobs"]:
            self.assertTrue(not row["knob"] or "CTL_DIM_" + row["knob"] in clips, row)
        self.assertEqual(depth(behaviours.lamp_code(table, cockpit, "PANELS_LETTERS_OVERHEAD")), 1)

    def test_what_shines_has_the_power_of_its_own_breakers(self):
        table, cockpit = behaviours.load(), controls.load()
        written = (ROOT / "systems/sim/src/supplies.rs").read_text(encoding="utf-8")
        for node, power in (("PANELS_LEGEND_ELEC_GEN_LH_FAIL", "DIMMER"), ("PANELS_LETTERS_OVERHEAD", "DIMMER"),
                            ("PANELS_LEGEND_WARN_LH_FIRE_LH_ENG_FIRE", "WARN_PANEL"),
                            ("PANELS_LETTERS_STBY", "STBY_LETTERS")):
            self.assertIn("(L:DO328_POWER_%s) or" % power, behaviours.lamp_code(table, cockpit, node))
            self.assertIn('("%s", ' % power, written)
        self.assertIn("(L:DO328_POWER_COM1_HOT) or", behaviours.lamp_code(table, cockpit, "PANELS_LEGEND_COM1_HOT_HOT"))
        self.assertIn('"DO328_POWER_COM1_HOT"', written)
        names = {control["clip"]: control["label"] for control in cockpit["controls"]}
        for breaker, word in (("C08", "WARN"), ("C09", "WARN"), ("D03", "DIMMER"), ("A03", "STBY INST LTS")):
            self.assertIn('"%s"' % breaker.replace("0", ""), written)
            self.assertIn(word, names["CTL_BREAKER_" + breaker])
        for word in table["lights"]["from_plug"]:
            self.assertNotIn("POWER", behaviours.lamp_code(table, cockpit, "PANELS_LEGEND_" + word))

    def test_a_legend_a_lamp_and_lettering_find_their_code(self):
        table, cockpit = behaviours.load(), dict(CONTROLS, sim={"PACK": {"toggle": ["OFF"], "else": ["BAR"]}})

        def code(node):
            return behaviours.lamp_code(table, cockpit, node)
        self.assertTrue(code("PANELS_LEGEND_PACK_OFF").startswith("(L:DO328_PACK) (L:DO328_LAMP_TEST) or"))
        self.assertTrue(code("PANELS_LEGEND_PACK_BAR").startswith("(L:DO328_PACK) ! (L:DO328_LAMP_TEST) or"))
        self.assertTrue(code("PANELS_LAMP_NOBODY").startswith("(L:DO328_LAMP_NOBODY) "))
        self.assertIn("DO328_DIM_OVERHEAD", code("PANELS_LETTERS_OVERHEAD"))
        self.assertEqual(code("PANELS_STATIC"), "")
        self.assertIsNone(code("SOMETHING"))

    def test_a_click_on_a_door_s_leaf_turns_its_variable_over(self):
        nodes = ["CABIN_DOOR_LAVATORY", "CABIN_DOOR_LAVATORY_FOLD"]
        text = "\n".join(behaviours.code("interior", ["DOOR_LAVATORY"], nodes=nodes))
        ET.fromstring(text)
        self.assertIn("<ANIM_NAME>DOOR_LAVATORY</ANIM_NAME>", text)
        self.assertEqual(re.findall(r"<NODE_ID>(\w+)<", text), nodes)
        # The sim's build fails without the name: the click's template then takes one from a parameter that we lack.
        for click in text.split("ASOBO_CT_Simple_Interaction_Template")[1:]:
            self.assertIn("<ANIM_NAME>DOOR_LAVATORY</ANIM_NAME>", click.split("</UseTemplate>")[0])
        self.assertEqual(text.count("<ON_EVENT>(L:DO328_DOOR_LAVATORY) ! (&gt;L:DO328_DOOR_LAVATORY)</ON_EVENT>"), 2)
        for name, row in behaviours.load()["animations"].items():
            self.assertEqual(depth(row.get("click", {"code": ""})["code"]), 0, name)

    def test_only_the_part_with_the_clip_drives_the_cockpit_s_door(self):
        def text(clip):
            return "\n".join(behaviours.code("interior", [clip], nodes=["COCKPIT_DOOR"]))
        self.assertIn("<NODE_ID>COCKPIT_DOOR<", text("DOOR_COCKPIT"))
        self.assertNotIn("DOOR_COCKPIT", text("DOOR_LAVATORY"))

    def test_a_part_without_anything_that_moves_has_no_code(self):
        self.assertEqual(behaviours.code("exterior", []), [])


PAIRS = ("+", "-", "*", "/", "%", "<", ">", "<=", ">=", "==", "!=", "max", "min", "and", "or")  # two values make one
ONE = ("abs", "dnor", "!", "r", "flr", "ceil")  # one value in, one out


def depth(code, left=0, block=False):
    """How many values a piece of the sim's reverse Polish code leaves behind when it finds `left` of them. `code` may
    also be the words still to come, up to the end of a block."""
    words = code if block else iter(re.findall(r"\([^)]*\)|\S+", code))
    before = None  # the values there were before the last if{, for its els{
    for word in words:
        if word == "}":
            return left
        if word == "if{":
            before, left = left - 1, depth(words, left - 1, True)
            alone = left == before
            continue
        if word == "els{":
            other = depth(words, before, True)
            assert other == left, "%s: the two ways leave different numbers of values" % code
            alone = True
            continue
        assert before is None or alone, "%s: an if{ without els{ changes the number of values" % code
        needs = 2 if word in PAIRS or word.startswith("(>K:2:") else 1 if word in (*ONE, "d") or \
            word.startswith("(>") else 0
        assert left >= needs, "%s: nothing to work on at %s" % (code, word)
        left += {**dict.fromkeys(ONE, 0), "d": 1}.get(word, -1 if word in PAIRS else -needs or 1)
    assert not block, "a block has no end"
    return left


class ControlsTest(unittest.TestCase):
    def setUp(self):
        functions, components = controls.code(CONTROLS, [one["clip"] for one in CONTROLS["controls"]])
        self.text = "<A>%s</A>" % "\n".join(functions + components)
        self.names = [one.get("ID") for one in ET.fromstring(self.text).iter("Component")]

    def test_the_repository_s_list_is_in_order(self):
        """A row may be ahead of the list, which only the next full build writes, when a panel has its control."""
        panels = "".join(file.read_text(encoding="utf-8") for file in (ROOT / "tools/blender/panels").glob("*.py"))
        found = [re.sub(r"^sim: CTL_(\w+) is no control$", lambda hit: "" if '"%s"' % hit[1] in panels else hit[0], one)
                 for one in controls.problems(controls.load())]
        self.assertEqual([one for one in found if one], [])

    def test_a_guard_becomes_the_cover_of_its_control(self):
        self.assertEqual(self.names, ["DO328_" + name for name in (
            "NAV_LIGHTS", "FIRE", "DIM", "MODE", "POWER", "TUNE")])
        self.assertIn("ASOBO_Add_Cover_Helper", self.text)

    def test_the_sim_s_event_or_our_own_variable(self):
        self.assertIn("1 (&gt;K:NAV_LIGHTS_SET)", self.text)
        self.assertIn("(&gt;L:DO328_DIM)", self.text)

    def test_positions_get_names_that_the_templates_take(self):
        self.assertEqual(controls.states(CONTROLS["controls"][4]), ["A_B", "A_B_1", "POS"])
        self.assertIn("<POS_1_ANIM_PERCENT>30</POS_1_ANIM_PERCENT>", self.text)

    def test_a_lever_with_marks_that_moves_smoothly_and_a_knob_without_an_end(self):
        self.assertNotIn("DO328_POWER_Settings", self.text)
        self.assertIn('<UseTemplate Name="ASOBO_CT_Knob_Infinite_Template">', self.text)
        self.assertIn("<VALUE_TYPE>NUMBER</VALUE_TYPE>", self.text)

    def test_the_scripts_lists_are_turned_into_the_table_s_form(self):
        def one(clip, kind, positions):
            return {"clip": clip, "object": "X", "kind": kind, "label": "", "positions": positions, "sure": True}
        found = control_list.adopted([
            one("CTL_A", "lever", {"MAX": 100.0, "MIN": -0.0}), one("CTL_B", "button", {"OUT": 0, "IN": 100}),
            one("CTL_C", "knob", {"one full turn clockwise": 100}), one("", "light", {}), one("RUDDER", "lever", {}),
            one("CTL_D", "lever", {"0": "up", "100": "down"})], {"RUDDER": {}})
        self.assertEqual([(row["clip"], row["kind"], row["positions"]) for row in found], [
            ("CTL_A", "lever", [["MIN", 0], ["MAX", 100]]), ("CTL_B", "button", []), ("CTL_C", "endless", []),
            ("CTL_D", "lever", [["up", 0], ["down", 100]])])
        self.assertEqual(json.loads(control_list.text({"about": "", "controls": found, "sim": {"A": {}}})),
                         {"about": "", "controls": found, "sim": {"A": {}}})

    def test_the_stack_of_every_control_s_code(self):
        table = controls.load()
        for control in table["controls"]:
            name = controls.name_of(control)
            if name not in table["sim"]:
                continue
            with self.subTest(name):
                row, (get, put, _) = table["sim"][name], controls.driven(control, table["sim"])
                self.assertEqual(depth(get), 1)
                self.assertEqual(depth(put, 0 if {"once", "toggle"} & set(row) else 1), 0)
                self.assertEqual(depth(row.get("start", "1")), 1)
                self.assertEqual(depth(row.get("release", "")), 0)

    def test_a_button_that_turns_our_variable_over_and_what_follows(self):
        table = {"controls": CONTROLS["controls"][1:2],
                 "sim": {"FIRE": {"toggle": ["ON"], "after": "(L:DO328_FIRE) (>K:PUMP)"}}}
        self.assertEqual(controls.problems(table), [])
        text = "\n".join(controls.code(table, ["CTL_FIRE"])[1])
        self.assertIn("<ON_EVENT>(L:DO328_FIRE) ! (&gt;L:DO328_FIRE) (L:DO328_FIRE) (&gt;K:PUMP)"
                      " (L:DO328_CLICK_BUTTON) ! (&gt;L:DO328_CLICK_BUTTON)</ON_EVENT>", text)
        self.assertNotIn("ON_RELEASE", text)

    def test_the_start_button_turns_the_engine_only_while_it_is_held_at_vent(self):
        """Quick reference handbook, PDF page 40."""
        for side, vent, engine in (("LH", 2, 1), ("RH", 0, 2)):
            table = controls.load()
            text = "\n".join(controls.code(table, ["CTL_ENGINE_START_" + side])[1])
            self.assertIn("<ON_RELEASE>(L:DO328_START_SELECTOR_%s) %d == if{ 0 (&gt;K:STARTER%d_SET) }</ON_RELEASE>"
                          % (side, vent, engine), text)
            selector, = [one for one in table["controls"] if one["clip"] == "CTL_START_SELECTOR_" + side]
            self.assertEqual(selector["positions"][vent][0], "VENT")

    def test_our_own_variables_start_where_the_controls_stand(self):
        table = {"controls": [dict(CONTROLS["controls"][4], rest=30), dict(CONTROLS["controls"][3], rest=40),
                              CONTROLS["controls"][0]],
                 "sim": {"NAV_LIGHTS": {"variable": "L:DO328_NAV_LIGHTS", "set": "(>L:DO328_NAV_LIGHTS)",
                                        "start": "(A:LIGHT NAV, bool)"}}}
        text = " ".join(controls.start(table["controls"], table["sim"]))
        for words in ("1 (&gt;L:DO328_MODE)", "40 (&gt;L:DO328_DIM)", "(A:LIGHT NAV, bool) (&gt;L:DO328_NAV_LIGHTS)"):
            self.assertIn(words, text)
        self.assertEqual(controls.start(CONTROLS["controls"], CONTROLS["sim"]), [])
        table["sim"] = {name: dict(row, placed=True) for name, row in table["sim"].items()}
        text = " ".join(controls.start(table["controls"], table["sim"]))
        self.assertNotIn("(A:LIGHT NAV, bool)", text, "the systems' module places this one")

    def test_the_sim_hears_where_a_knob_of_our_own_starts(self):
        row = {"variable": "L:DO328_DIM", "set": "(>L:DO328_DIM) 1 (>K:LAMP)", "start": "50", "send": True}
        text = " ".join(controls.start(CONTROLS["controls"], {"DIM": row}))
        self.assertIn("50 (&gt;L:DO328_DIM) 1 (&gt;K:LAMP)", text)

    def test_a_spring_loaded_switch_goes_back(self):
        """The cabin pressure panel's ELV SET; the sim's template lets it go."""
        table = controls.load()
        self.assertEqual(table["sim"]["PRESS_ELV_SET"]["springs"], "HOLD")
        text = "\n".join(controls.code(table, ["CTL_PRESS_ELV_SET"])[0])
        for place, count in (("POS", 1), ("POS_2", 1), ("HOLD", 0)):
            line = "<POS_%s_MOMENTARY_RELEASE_TARGET>HOLD</" % place
            self.assertEqual(text.count(line), count, place)
        self.assertNotIn("MOMENTARY", self.text, "the others stay where they are put")

    def test_faults_in_the_list(self):
        broken = json.loads(json.dumps(CONTROLS))
        broken["controls"][0]["kind"] = "wheel"
        broken["controls"][1]["clip"] = "CTL_DIM"
        broken["sim"]["NOBODY"] = {}
        broken["sim"]["MODE"] = {"toggle": [], "springs": "AWAY"}
        found = "\n".join(controls.problems(broken))
        for words in ("springs back to AWAY", "wheel is not one of", "CTL_DIM: is there twice", "CTL_NOBODY is no control"):
            self.assertIn(words, found)


class Brake(unittest.TestCase):
    def test_its_lever_can_be_pulled_part_of_the_way(self):
        # it brakes as far as it is pulled (AOM volume 2, PDF page 723). The module, the checklists and a saved state
        # know 0 as off, 1 as MAX and 2 as PARK
        data = pathlib.Path(__file__).resolve().parent.parent / "data"
        read = lambda name: json.loads((data / name).read_text(encoding="utf-8"))
        lever = next(c for c in read("cockpit-controls.json")["controls"] if c["clip"] == "CTL_BRAKE")
        values = read("cockpit-controls.json")["sim"]["BRAKE"].get("values", range(len(lever["positions"])))
        self.assertEqual({label: value for (label, _), value in zip(lever["positions"], values)},
                         {"OFF": 0, "LIGHT": 0.33, "MEDIUM": 0.66, "MAX": 1, "PARK": 2})
        places = [percent for _, percent in lever["positions"]]
        self.assertEqual(places, sorted(places))


if __name__ == "__main__":
    unittest.main()
