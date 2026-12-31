"""tools/checks.py finds each kind of fault in an aircraft project and passes a good one.

Every test builds its own small project in a temporary folder: GOOD, with one thing changed. The texts are our
own and hold only what the checks ask for."""
import contextlib
import io
import pathlib
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import check_names  # noqa: E402
import check_tables as tables  # noqa: E402
import checks  # noqa: E402
import datasheet  # noqa: E402

VERSION = "[VERSION]\nmajor = 1\nminor = 0\n\n"
COMMON = tables.AIRCRAFT + "/common/"
PRESET = tables.AIRCRAFT + "/presets/swinir/passenger/"
DEFINITIONS = "PackageDefinitions/" + tables.PACKAGE
AIRCRAFT_CFG = COMMON + "config/aircraft.cfg"
ENGINES_CFG = COMMON + "config/engines.cfg"
PROPELLER = ("beta_feather beta_max beta_min defeathering_accumulators_available fixed_pitch_beta "
             "gear_reduction_ratio low_speed_theory_limit min_gov_rpm min_rpm_for_feather power_absorbed_cf "
             "prop_auto_feathering_available prop_feathering_available prop_tc propeller_blades "
             "propeller_diameter propeller_moi propeller_type").split()
REAL = {"propeller_blades": 6, "propeller_diameter": 11.81}  # what the data sheet holds them to
GOOD = {
    tables.PROJECT_FILE: '<?xml version="1.0" encoding="utf-8"?>\n<Project Version="2" Name="Do328">\n'
                         "\t<Packages>\n\t\t<Package>%s.xml</Package>\n\t</Packages>\n</Project>\n"
                         % DEFINITIONS.replace("/", "\\"),
    DEFINITIONS + ".xml": """<?xml version="1.0" encoding="utf-8"?>
<AssetPackage Version="0.1.0">
	<AssetGroups>
		<AssetGroup Name="Do328-110">
			<Type Version="1">ModularSimObject</Type>
			<AssetDir>PackageSources\\SimObjects\\Airplanes\\Do328-110\\</AssetDir>
			<OutputDir>SimObjects\\Airplanes\\Do328-110\\</OutputDir>
		</AssetGroup>
	</AssetGroups>
</AssetPackage>
""",
    DEFINITIONS + "/ContentInfo/Thumbnail.jpg": "",
    AIRCRAFT_CFG: VERSION + """[GENERAL]
atc_type = "Dornier"
atc_model = "328"
Category = "airplane"
object_class = "Airplane"
icao_type_designator = "D328"
icao_manufacturer = "DORNIER"
icao_model = "328"
icao_engine_type = "Turboprop/Turboshaft"
icao_engine_count = 2
icao_wtc = "M"

[FLTSIM.0]
title = "Swinir Do 328-110"
ui_certified_ceiling = 31000 ; ft
""",
    COMMON + "config/ai.cfg": VERSION,
    COMMON + "config/cameras.cfg": VERSION + "[VIEWS]\neyepoint = -13, -1.5, 10\n",
    COMMON + "config/cockpit.cfg": VERSION,
    ENGINES_CFG: VERSION + "[GENERALENGINEDATA]\nengine_type = 5\nfuel_flow_scalar = 1\nmin_throttle_limit = -0.25\n"
                           "max_contrail_temperature = -39.7\nEngine.0 = 5.1, -11.4, 3.0\n"
                           "Engine.1 = 5.1, 11.4, 3.0\n\n[PROPELLER]\n"
                           + "".join("%s = %s\n" % (key, REAL.get(key, 0)) for key in PROPELLER),
    COMMON + "config/systems.cfg": VERSION,
    COMMON + "model/model.cfg": "[models]\nexterior = exterior.xml\n",
    COMMON + "model/exterior.xml": '<ModelInfo>\n\t<LODS>\n\t\t<LOD ModelFile="shape.gltf"/>\n\t</LODS>\n'
                                   "</ModelInfo>\n",
    COMMON + "panel/panel.cfg": "[VCockpit01]\nsize_mm = 1, 1\n",
    PRESET + "config/aircraft.cfg": VERSION + '[FLTSIM.0]\ntitle = "Swinir Do 328-110 passenger"\n'
                                              "targeted_specializations = COF-PCC\n",
    PRESET + "config/attached_objects.cfg": VERSION + '[SIM_ATTACHMENT.0]\nattachment_file = "model/shape.xml"\n'
                                                      'attach_to_model = "exterior"\nalias = "Shape"\n',
    PRESET + "thumbnail/thumbnail.png": "",
    PRESET + "thumbnail/thumbnail_button.png": "",
    PRESET + "thumbnail/thumbnail_side.png": "",
}
SHEET = {"sources": {}, "values": {
    "geometry.wingspan": {"value": 20.0, "unit": "m", "source": "book", "confidence": "secondary"},
    "engine.count": {"value": 2, "unit": "count", "source": "book", "confidence": "secondary"}}}
ENGINES = [("the number of engines", [
    (AIRCRAFT_CFG, "GENERAL", "icao_engine_count", "value"),
    (tables.AIRCRAFT + "/**/config/engines.cfg", "GENERALENGINEDATA", "Engine", "count")])]


class Fixture(unittest.TestCase):
    def build(self, change=None, remove=(), files=GOOD):
        """A project folder with the files of GOOD, some changed, added (change) or left out (remove)."""
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        project = pathlib.Path(temp.name) / "project"
        for name, text in dict(files, **(change or {})).items():
            if name not in remove:
                (project / name).parent.mkdir(parents=True, exist_ok=True)
                (project / name).write_text(text, encoding="utf-8", newline="\n")
        return project

    def one(self, found, *parts):
        """Exactly one problem, which holds every one of these texts."""
        self.assertEqual(len(found), 1, found)
        for part in parts:
            self.assertIn(part, found[0])


class WellFormed(Fixture):
    def test_a_good_project_passes(self):
        self.assertEqual(checks.well_formed(self.build()), [])

    def test_a_key_twice(self):
        found = checks.well_formed(self.build({AIRCRAFT_CFG: GOOD[AIRCRAFT_CFG] + 'TITLE = "again"\n'}))
        self.one(found, "project/%s:20: [FLTSIM.0] TITLE is already on line 18" % AIRCRAFT_CFG)

    def test_a_section_twice(self):
        found = checks.well_formed(self.build({AIRCRAFT_CFG: GOOD[AIRCRAFT_CFG] + "[general]\n"}))
        self.one(found, "project/%s:20: section [general] is already on line 5" % AIRCRAFT_CFG)

    def test_xml_that_does_not_parse(self):
        found = checks.well_formed(self.build({tables.PROJECT_FILE: "<Project>\n<Packages>\n</Project>\n"}))
        self.one(found, "project/%s:3: is not well-formed XML: mismatched tag" % tables.PROJECT_FILE)

    def test_json_that_does_not_parse(self):
        text = '{\n"Title": "Do 328"\n"Other": 1}\n'
        found = checks.well_formed(self.build({DEFINITIONS + "/PackageMetadata.json": text}))
        self.one(found, "project/%s/PackageMetadata.json:3: is not valid JSON" % DEFINITIONS)

    def test_a_json_key_twice(self):
        text = '{"Strings": {"TITLE": "Do 328", "TITLE": "Dornier 328"}}\n'
        found = checks.well_formed(self.build({COMMON + "localization/aircraft.loc": text}))
        self.one(found, "project/%slocalization/aircraft.loc: \"TITLE\" is twice in one object" % COMMON)

    def test_good_json_passes(self):
        text = '{"Strings": {"TITLE": "Do 328"}, "Other": {"TITLE": "Dornier 328"}}\n'
        self.assertEqual(checks.well_formed(self.build({COMMON + "localization/aircraft.loc": text})), [])

    def test_a_cfg_without_a_version(self):
        found = checks.well_formed(self.build({ENGINES_CFG: "[GENERALENGINEDATA]\nengine_type = 5\n"}))
        self.one(found, "project/%s: [VERSION] major: found nothing, wanted 1 or more" % ENGINES_CFG, "https://")

    def test_a_version_below_one(self):
        found = checks.well_formed(self.build({ENGINES_CFG: "[VERSION]\nmajor = 0\nminor = 9\n"}))
        self.one(found, "project/%s:2: [VERSION] major: found 0, wanted 1 or more" % ENGINES_CFG)
        found = checks.well_formed(self.build({ENGINES_CFG: "[VERSION]\nmajor = one\n"}))
        self.one(found, "project/%s:2: [VERSION] major: found one, wanted 1 or more" % ENGINES_CFG)

    def test_the_files_that_have_no_version(self):
        for name in tables.NO_VERSION:
            self.assertEqual(checks.well_formed(self.build({COMMON + "texture/" + name: "[fltsim]\n"})), [], name)

    def test_what_the_package_tool_writes_is_not_read(self):
        built = {folder + "/swinir/layout.json": "{broken" for folder in tables.BUILT}
        self.assertEqual(checks.well_formed(self.build(built)), [])


class Complete(Fixture):
    def test_a_good_project_passes(self):
        self.assertEqual(checks.complete(self.build()), [])

    def test_each_mandatory_file_is_missed(self):
        optional = ("attached_objects.cfg", "exterior.xml", "aircraft.cfg")  # aircraft.cfg: see the next test
        mandatory = [name for name in GOOD if not name.endswith(optional)]
        self.assertEqual(len(mandatory), 13)
        for name in mandatory:
            found = checks.complete(self.build(remove=[name]))
            self.one(found, "project/%s: found no such file, wanted" % name, "https://")
        found = checks.complete(self.build(remove=[AIRCRAFT_CFG, PRESET + "config/aircraft.cfg"]))
        self.one(found, "project/%s: found no such file, wanted it in common, an attachment or the preset "
                 "swinir/passenger" % AIRCRAFT_CFG)

    def test_a_file_only_in_the_preset_is_asked_for_everything(self):
        name = PRESET + "config/aircraft.cfg"
        found = sorted(checks.complete(self.build(remove=[AIRCRAFT_CFG])))
        self.assertEqual(len(found), 2, found)
        self.assertIn("project/%s: [GENERAL]: found no such section" % name, found[0])
        self.assertIn("project/%s:5: [FLTSIM.0] ui_certified_ceiling: found nothing" % name, found[1])

    def test_a_file_may_be_in_the_preset_or_an_attachment_instead(self):
        moved = {PRESET + "panel/panel.cfg": GOOD[COMMON + "panel/panel.cfg"],
                 tables.AIRCRAFT + "/attachments/swinir/engine/config/engines.cfg": GOOD[ENGINES_CFG],
                 COMMON + "thumbnail/thumbnail.png": ""}
        gone = [COMMON + "panel/panel.cfg", ENGINES_CFG, PRESET + "thumbnail/thumbnail.png"]
        self.assertEqual(checks.complete(self.build(moved, gone)), [])

    def test_a_thumbnail_of_an_attachment_is_not_the_preset_s(self):
        moved = {tables.AIRCRAFT + "/attachments/swinir/engine/thumbnail/thumbnail.png": ""}
        found = checks.complete(self.build(moved, [PRESET + "thumbnail/thumbnail.png"]))
        self.one(found, "project/%sthumbnail/thumbnail.png: found no such file, wanted it here or in common" % PRESET)

    def test_a_missing_key(self):
        text = GOOD[AIRCRAFT_CFG].replace('icao_wtc = "M"\n', "")
        found = checks.complete(self.build({AIRCRAFT_CFG: text}))
        self.one(found, "project/%s:5: [GENERAL] icao_wtc: found nothing, wanted a value" % AIRCRAFT_CFG, "https://")

    def test_a_missing_section(self):
        text = GOOD[AIRCRAFT_CFG].replace("[GENERAL]", "[GENERALLY]")
        found = checks.complete(self.build({AIRCRAFT_CFG: text}))
        self.one(found, "project/%s: [GENERAL]: found no such section, wanted one" % AIRCRAFT_CFG, "https://")

    def test_a_key_of_a_numbered_section_may_be_in_common_or_in_the_preset(self):
        common = GOOD[AIRCRAFT_CFG].replace("ui_certified_ceiling = 31000 ; ft\n", "")
        preset = GOOD[PRESET + "config/aircraft.cfg"]
        found = checks.complete(self.build({AIRCRAFT_CFG: common}))
        self.one(found, "project/%s:17: [FLTSIM.0] ui_certified_ceiling: found nothing" % AIRCRAFT_CFG,
                 "the preset swinir/passenger")
        both = {AIRCRAFT_CFG: common, PRESET + "config/aircraft.cfg": preset + "UI_Certified_Ceiling = 31000\n"}
        self.assertEqual(checks.complete(self.build(both)), [])

    def test_every_numbered_section_needs_its_keys(self):
        text = GOOD[AIRCRAFT_CFG] + '\n[FLTSIM.1]\ntitle = "Swinir Do 328-110 cargo"\nui_certified_ceiling = 31000\n'
        found = checks.complete(self.build({AIRCRAFT_CFG: text}))
        self.one(found, "project/%s:21: [FLTSIM.1] targeted_specializations: found nothing" % AIRCRAFT_CFG)

    def test_each_preset_is_checked(self):
        cargo = tables.AIRCRAFT + "/presets/swinir/cargo/"
        added = {cargo + "config/aircraft.cfg": VERSION + '[FLTSIM.0]\ntitle = "Swinir Do 328-110 cargo"\n',
                 cargo + "thumbnail/thumbnail.png": "", cargo + "thumbnail/thumbnail_side.png": ""}
        found = sorted(checks.complete(self.build(added)))
        self.assertEqual(len(found), 2, found)
        self.assertIn("[FLTSIM.0] targeted_specializations: found nothing", found[0])
        self.assertIn("the preset swinir/cargo", found[0])
        self.assertIn("project/%sthumbnail/thumbnail_button.png: found no such file" % cargo, found[1])

    def test_keys_asked_for_only_where_the_section_is(self):
        name = PRESET + "config/attached_objects.cfg"
        self.assertEqual(checks.complete(self.build({name: VERSION})), [])
        found = checks.complete(self.build({name: GOOD[name].replace('alias = "Shape"\n', "")}))
        self.one(found, "project/%s:5: [SIM_ATTACHMENT.0] alias: found nothing, wanted a value" % name)
        found = checks.complete(self.build({name: GOOD[name] + '[MERGE_MODEL.0]\nmerge_file = "a.gltf"\n'}))
        self.one(found, "project/%s:9: [MERGE_MODEL.0] merge_to_model: found nothing" % name)

    def test_one_of_two_keys(self):
        name = COMMON + "model/model.cfg"
        self.assertEqual(checks.complete(self.build({name: "[models]\nNormal = shape.xml\n"})), [])
        found = checks.complete(self.build({name: "[models]\ninterior = shape.xml\n"}))
        self.one(found, "project/%s:1: [models] exterior or normal: found nothing" % name)

    def test_a_numbered_key(self):
        text = GOOD[ENGINES_CFG].replace("Engine.0", "Motor.0").replace("Engine.1", "Motor.1")
        found = checks.complete(self.build({ENGINES_CFG: text}))
        self.one(found, "project/%s:5: [GENERALENGINEDATA] Engine.*: found nothing" % ENGINES_CFG)

    def test_no_preset(self):
        found = checks.complete(self.build(remove=[name for name in GOOD if name.startswith(PRESET)]))
        self.one(found, "project/%s/presets: found no preset, wanted a folder presets/" % tables.AIRCRAFT, "https://")

    def test_the_aircraft_in_another_folder(self):
        moved = {name.replace("/Airplanes/", "/SimObject/"): text for name, text in GOOD.items()}
        found = checks.complete(self.build(files=moved))
        self.assertEqual(len(found), 2, found)
        self.assertIn("project/%s/common: found no such folder" % tables.AIRCRAFT, found[0])
        self.assertIn("project/%s/presets: found no preset" % tables.AIRCRAFT, found[1])


class Traps(Fixture):
    """What the simulator takes without a word and then does not show, or leaves out."""
    PACKAGE = DEFINITIONS + ".xml"

    def test_a_good_project_passes(self):
        self.assertEqual(checks.traps(self.build()), [])

    def test_the_aircraft_is_built_into_another_folder(self):
        text = GOOD[self.PACKAGE].replace("<OutputDir>SimObjects\\Airplanes", "<OutputDir>SimObjects\\Aircraft")
        self.one(checks.traps(self.build({self.PACKAGE: text})), "project/%s: OutputDir" % self.PACKAGE,
                 "found SimObjects\\Aircraft\\Do328-110\\, wanted SimObjects\\Airplanes\\Do328-110\\", "never shows")

    def test_the_aircraft_is_taken_from_another_folder(self):
        text = GOOD[self.PACKAGE].replace("<AssetDir>PackageSources\\", "<AssetDir>")
        self.one(checks.traps(self.build({self.PACKAGE: text})), "AssetDir", "found SimObjects\\Airplanes")

    def test_a_package_without_the_aircraft(self):
        text = GOOD[self.PACKAGE].replace("ModularSimObject", "SimObject")
        self.one(checks.traps(self.build({self.PACKAGE: text})), "found no asset group of the type ModularSimObject")

    def test_a_project_that_does_not_name_the_package(self):
        text = GOOD[tables.PROJECT_FILE].replace(tables.PACKAGE, "another")
        self.one(checks.traps(self.build({tables.PROJECT_FILE: text})), "project/" + tables.PROJECT_FILE,
                 "wanted PackageDefinitions\\%s.xml" % tables.PACKAGE)

    def test_sections_of_the_2020_simulator(self):
        for section in ("VARIATION", "LOADING"):
            found = checks.traps(self.build({AIRCRAFT_CFG: GOOD[AIRCRAFT_CFG] + "[%s]\nkey = 1\n" % section}))
            self.one(found, "project/%s:20: [%s]: found this section, wanted none" % (AIRCRAFT_CFG, section), "https://")

    def test_a_variation_is_right_in_panel_cfg(self):
        text = GOOD[COMMON + "panel/panel.cfg"] + "[VARIATION]\noverride_base_container = 1\n"
        self.assertEqual(checks.traps(self.build({COMMON + "panel/panel.cfg": text})), [])

    def test_the_old_sound_file(self):
        found = checks.traps(self.build({PRESET + "sound/sound.cfg": VERSION}))
        self.one(found, "project/%ssound/sound.cfg: found this file, wanted none" % PRESET, "sound.xml")

    def test_a_missing_or_broken_definition_is_left_to_the_other_checks(self):
        self.assertEqual(checks.traps(self.build(remove=[self.PACKAGE, tables.PROJECT_FILE])), [])
        self.assertEqual(checks.traps(self.build({self.PACKAGE: "<AssetPackage>"})), [])


class Lights(Fixture):
    """Lights and their circuits. Index counts the circuits of the light's own type."""
    SYSTEMS = COMMON + "config/systems.cfg"
    LEFT = ("lightdef.0 = Name:Left #Type:5 #Index:1 #LocalPosition:-28,-3,5 #LocalRotation:7,0,0 "
            "#EffectFile:FX #PotentiometerIndex:0\n")
    RIGHT = LEFT.replace("lightdef.0 = Name:Left", "lightdef.1 = Name:Right").replace("-28,-3", "-28,3").replace(
        "Index:1", "Index:2", 1)
    TEXT = VERSION + """[ELECTRICAL]
circuit.1 = Name:Panel #Type:CIRCUIT_GENERAL_PANEL
circuit.2 = Name:LandingLeft #Type:CIRCUIT_LIGHT_LANDING
circuit.3 = Name:LandingRight #Type:CIRCUIT_LIGHT_LANDING

[LIGHTS]
""" + LEFT + RIGHT

    def found(self, old="", new="", more=None):
        self.assertIn(old, self.TEXT)
        return checks.lights(self.build({self.SYSTEMS: self.TEXT.replace(old, new, 1), **(more or {})}))

    def test_good_lights_pass(self):
        self.assertEqual(self.found(), [])
        self.assertEqual(checks.mirrored(self.build({self.SYSTEMS: self.TEXT})), [])

    def test_the_number_of_the_circuit_instead_of_the_number_within_its_type(self):
        self.one(self.found("Index:2", "Index:3"), "project/%s:12: [LIGHTS] lightdef.1: Index: found 3, wanted 1 to 2"
                 % self.SYSTEMS, "CIRCUIT_LIGHT_LANDING")

    def test_an_index_that_joins_the_general_group(self):
        self.one(self.found("Index:2", "Index:0"), "Index: found 0, wanted 1 to 2")
        self.one(self.found(" #Index:2", ""), "Index: found nothing, wanted 1 to 2")

    def test_a_light_without_a_circuit_of_its_type(self):
        self.one(self.found("Name:Left #Type:5", "Name:Left #Type:6"), "lightdef.0", "CIRCUIT_LIGHT_TAXI")

    def test_an_ambient_light_needs_no_circuit(self):
        self.assertEqual(self.found("Name:Left #Type:5 #Index:1", "Name:Left #Type:13"), [])

    def test_a_type_that_there_is_not(self):
        self.one(self.found("Name:Left #Type:5", "Name:Left #Type:14"), "Type: found 14, wanted 1 to 13")

    def test_a_missing_key_and_a_missing_sign_between_two(self):
        self.one(self.found(" #EffectFile:FX", ""), "found no EffectFile")
        self.one(self.found("Name:Left #Type:5", "Name:Left Type:5"), "lightdef.0: found no Type")

    def test_a_part_s_light_uses_the_circuits_of_the_whole_aircraft(self):
        gear = tables.AIRCRAFT + "/attachments/swinir/Gear/config/systems.cfg"
        self.assertEqual(self.found(more={gear: VERSION + "[LIGHTS]\n" + self.LEFT}), [])
        self.one(self.found(more={gear: VERSION + "[LIGHTS]\n" + self.LEFT.replace("Index:1", "Index:3", 1)}), gear)


class Cameras(Fixture):
    """The pilot's eyes and the views. In the first flight there were none, and the pilot looked from under the map."""
    FILE = COMMON + "config/cameras.cfg"
    TEXT = VERSION + "[VIEWS]\neyepoint = -13, -1.5, 10\n" + "".join("""
[CAMERADEFINITION.%d]
Title = "View %d"
GUID = "{%d}"
Description = ""
Category = "Cockpit"
SubCategory = "%s"
SubCategoryItem = "%s"
InitialXyz = 0, 0.5, -1
InitialPbh = -8, 0, 0
""" % (i, i, i, "QuickView" if "Quick" in item else "Pilot", item) for i, item in enumerate(tables.CAMERA_ITEMS))

    def found(self, old="", new=""):
        self.assertIn(old, self.TEXT)
        return checks.cameras(self.build({self.FILE: self.TEXT.replace(old, new, 1)}))

    def test_good_cameras_pass(self):
        self.assertEqual(self.found(), [])

    def test_the_eyes_have_a_place(self):
        self.one(self.found("-13, -1.5, 10", "-13, -1.5"), "[VIEWS] eyepoint: found -13, -1.5, wanted three numbers")
        self.assertTrue(checks.complete(self.build({self.FILE: VERSION})))

    def test_a_view_that_is_not_there_is_named(self):
        self.one(self.found('"QuickView3"', '"None"'), "found no camera for QuickView3")

    def test_the_first_camera_is_the_pilot_s(self):
        self.one(self.found('"Pilot"', '"Instrument"'), "[CAMERADEFINITION.0] Category: found Cockpit and Instrument")

    def test_each_camera_is_whole_and_has_its_own_names(self):
        self.one(self.found('GUID = "{1}"\n', ""), "[CAMERADEFINITION.1] GUID: found none")
        self.one(self.found('"{1}"', '"{0}"'), "GUID: found the one of CAMERADEFINITION.0")
        self.one(self.found("0, 0.5, -1", "0, 0.5"), "InitialXyz: found 0, 0.5, wanted three numbers")


class Electrics(Fixture):
    """Sources and loads. The simulator crashed on a file in which some lacked a number."""
    SYSTEMS = COMMON + "config/systems.cfg"
    TEXT = VERSION + """[ELECTRICAL]
supplier.1 = Name:Cells #SType:Battery #BatteryType:NiCd
consumer.1 = Name:Charge #CType:Battery #Capacity:40 #Voltage:24 #Amperage:4
battery.1 = Name:Battery #SupplierCfg:Cells #ConsumerCfg:Charge
generator.1 = Name:Generator #Vrms:28 #PowerRating:11 #GovernedRPM:2000 #TensionDropRPM:300
externalpower.1 = Name:Plug #SType:DC #Voltage:28
externalpower.2 = Name:Other #SupplierCfg:Cells
bus.1 = Name:Main
circuit.1 = Name:Pump #Type:CIRCUIT_FUEL_PUMP #ConsumerCfg:Charge
circuit.2 = Name:Lamp #Type:CIRCUIT_LIGHT_NAV #Voltage:28 #Wattage:50
line.1 = Name:One #Connection:Battery,Main
line.2 = Name:Two #Connection:Diode(Main,Lamp)
"""

    def found(self, old="", new=""):
        self.assertIn(old, self.TEXT)
        return checks.electrics(self.build({self.SYSTEMS: self.TEXT.replace(old, new, 1)}))

    def test_good_electrics_pass(self):
        self.assertEqual(self.found(), [])
        self.assertEqual(self.found("#Voltage:28 #Wattage:50", "#Voltage:28 #ResistanceMin:1 #ResistanceMax:2"), [])

    def test_direct_current_needs_its_voltage_by_that_name(self):
        self.one(self.found("DC #Voltage:28", "DC #Vrms:28"), "project/%s:10: [ELECTRICAL] externalpower.1: found no "
                 "Voltage" % self.SYSTEMS)

    def test_alternating_current_is_what_a_source_without_a_type_gives(self):
        self.one(self.found(" #GovernedRPM:2000", ""), "generator.1: found no GovernedRPM", "type AC")
        self.one(self.found("SType:DC", "SType:Direct"), "SType: found Direct")

    def test_alternating_current_says_how_its_voltage_follows_its_rpm(self):
        drop = " #TensionDropRPM:300"
        self.one(self.found(drop, ""), "generator.1: found no TensionDropRPM, wanted one, or two of ReferenceRPM")
        self.one(self.found(drop, " #ReferenceRPM:2000"), "generator.1: found no TensionDropRPM")
        self.assertEqual(self.found(drop, " #ReferenceRPM:2000 #NumberOfPoles:12"), [])

    def test_a_load_needs_two_numbers(self):
        self.one(self.found(" #Wattage:50", ""), "circuit.2: found Voltage, wanted two of")
        self.one(self.found(" #Amperage:4", ""), "consumer.1: found Voltage, wanted two of")
        self.one(self.found("Capacity:40", "Size:40"), "consumer.1: found no Capacity")

    def test_a_radio_and_the_autopilot_need_a_circuit_of_their_type(self):
        more = "\n[RADIOS]\nCom.1 = 1, 1\n[AUTOPILOT]\nautopilot_available = 1\n"
        self.assertEqual(len(self.found("Diode(Main,Lamp)\n", "Diode(Main,Lamp)\n" + more)), 2)
        for kind in ("COM", "AUTOPILOT"):
            circuit = "circuit.3 = Name:New #Type:CIRCUIT_%s #Voltage:28 #Wattage:5\ncircuit.2 =" % kind
            text = self.TEXT.replace("circuit.2 =", circuit) + more
            left = checks.electrics(self.build({self.SYSTEMS: text}))
            self.assertEqual(len(left), 1)

    def test_a_circuit_s_type_is_a_name_alone(self):
        self.one(self.found("CIRCUIT_FUEL_PUMP", "CIRCUIT_FUEL_PUMP:1"), "circuit.1: Type: found CIRCUIT_FUEL_PUMP:1")
        self.one(self.found(" #Type:CIRCUIT_FUEL_PUMP", ""), "circuit.1: found no Type")

    def test_only_a_bus_is_on_two_lines(self):
        self.one(self.found("Diode(Main,Lamp)", "Diode(Main,Battery)"), "line.2: Connection: Battery is on another line")


class Named(Fixture):
    """Tanks, pumps and lines, joined by their names."""
    MODEL = COMMON + "config/flight_model.cfg"
    FUEL = VERSION + """[FUEL_SYSTEM]
Tank.1 = Name:LeftWing #Capacity:500 #Position:-3,-10,2
Tank.2 = Name:RightWing #Capacity:500 #Position:-3,10,2
Line.1 = Name:Cross #Source:LeftWing #Destination:rightwing
"""

    def fuel(self, old="", new=""):
        return self.build({self.MODEL: self.FUEL.replace(old, new)})

    def test_good_parts_pass(self):
        self.assertEqual(checks.names(self.fuel()), [])
        self.assertEqual(checks.mirrored(self.fuel()), [])

    def test_a_name_twice(self):
        found = checks.names(self.fuel("Name:Cross", "Name:LeftWing"))
        self.one(found, "project/%s:8: [FUEL_SYSTEM] Line.1: the name LeftWing is already on line 6" % self.MODEL)

    def test_a_name_that_is_not_there(self):
        self.one(checks.names(self.fuel("Source:LeftWing", "Source:LeftWnig")),
                 "[FUEL_SYSTEM] Line.1: Source: found LeftWnig, wanted the name of a part")

    def test_each_name_of_a_list_is_looked_for(self):
        text = VERSION + "[ELECTRICAL]\nbus.1 = Name:Main\nline.1 = Name:Wire #Connection:Main,Lamp\n"
        self.one(checks.names(self.build({COMMON + "config/systems.cfg": text})), "Connection: found Lamp")

    def test_a_tank_that_is_not_mirrored(self):
        for old, new in (("-3,10,2", "-3,11,2"), ("-3,10,2", "-4,10,2"), ("-3,10,2", "-3,-10,2")):
            self.assertEqual(len(checks.mirrored(self.fuel(old, new))), 2, new)  # neither has its other half

    def test_an_engine_that_is_not_mirrored(self):
        text = GOOD[ENGINES_CFG].replace("Engine.1 = 5.1, 11.4", "Engine.1 = 5.1, 11.5")
        found = checks.mirrored(self.build({ENGINES_CFG: text}))
        self.assertEqual(len(found), 2, found)
        self.assertIn("Engine.0: Engine.0 is at 5.1, -11.4, 3, wanted another at 5.1, 11.4, 3", found[0])

    def test_the_real_project_has_parts_to_check(self):
        seen = [place[2] for place in check_names.places(checks.PROJECT)]
        for key in ("station_load.0", "point.1", "Tank.1", "Engine.0", "lightdef.0"):
            self.assertIn(key, seen)


class Consistent(Fixture):
    def test_the_same_value_everywhere_passes(self):
        self.assertEqual(checks.consistent(self.build(), ENGINES), [])
        self.assertEqual(checks.consistent(self.build()), [])

    def test_a_count_that_differs(self):
        text = GOOD[ENGINES_CFG].replace("Engine.1 =", "Engine.1 = 0, 0, 0\nEngine.2 =")
        found = checks.consistent(self.build({ENGINES_CFG: text}), ENGINES)
        self.one(found, "project/%s:5: [GENERALENGINEDATA] Engine.N: found 3, wanted 2" % ENGINES_CFG,
                 "as in project/%s:14 [GENERAL] icao_engine_count" % AIRCRAFT_CFG, "the number of engines")

    def test_a_value_that_differs(self):
        rows = [("the type", [(AIRCRAFT_CFG, "GENERAL", "icao_model", "value"),
                              (tables.AIRCRAFT + "/presets/*/*/config/aircraft.cfg", "FLTSIM.*", "ui_type", "value")])]
        name = PRESET + "config/aircraft.cfg"
        self.assertEqual(checks.consistent(self.build({name: GOOD[name] + 'ui_type = "328"\n'}), rows), [])
        found = checks.consistent(self.build({name: GOOD[name] + 'ui_type = "328JET"\n'}), rows)
        self.one(found, "project/%s:8: [FLTSIM.0] ui_type: found 328JET, wanted 328" % name, "the type")

    def test_numbers_are_compared_as_numbers(self):
        rows = [("the engines", [(AIRCRAFT_CFG, "GENERAL", "icao_engine_count", "value"),
                                 (ENGINES_CFG, "PROPELLER", "engines", "value")])]
        text = GOOD[ENGINES_CFG] + "engines = 2.0\n"
        self.assertEqual(checks.consistent(self.build({ENGINES_CFG: text}), rows), [])

    def test_a_place_that_is_not_there_is_left_out(self):
        self.assertEqual(checks.consistent(self.build(remove=[ENGINES_CFG]), ENGINES), [])
        self.assertEqual(checks.consistent(self.build(remove=[AIRCRAFT_CFG, ENGINES_CFG]), ENGINES), [])


class TrueToTheAircraft(Fixture):
    SPAN = [(COMMON + "config/flight_model.cfg", "AIRPLANE_GEOMETRY", "wing_span", "geometry.wingspan", "ft", 0.01)]
    COUNT = [(tables.AIRCRAFT + "/**/aircraft.cfg", "GENERAL", "icao_engine_count", "engine.count", None, 0)]

    def span(self, value):
        text = VERSION + "[AIRPLANE_GEOMETRY]\nwing_span = %s ; ft\n" % value
        return checks.true_to_aircraft(self.build({self.SPAN[0][0]: text}), self.SPAN, SHEET)

    def test_a_value_within_the_tolerance_passes(self):
        self.assertEqual(self.span("65.62"), [])
        self.assertEqual(self.span("65.61"), [])
        self.assertEqual(self.span('"65.617"'), [])

    def test_a_value_outside_the_tolerance(self):
        self.one(self.span("65.64"), "project/%s:6: [AIRPLANE_GEOMETRY] wing_span: found 65.64, wanted 65.6168 ft, "
                 "give or take 0.01 (geometry.wingspan in the data sheet: 20 m)" % self.SPAN[0][0])
        self.one(self.span("20.0"), "found 20.0, wanted 65.6168 ft")

    def test_a_value_that_is_not_a_number(self):
        self.one(self.span("wide"), "[AIRPLANE_GEOMETRY] wing_span: found wide, wanted 65.6168 ft")

    def test_a_count(self):
        self.assertEqual(checks.true_to_aircraft(self.build(), self.COUNT, SHEET), [])
        text = GOOD[AIRCRAFT_CFG].replace("icao_engine_count = 2", "icao_engine_count = 4")
        found = checks.true_to_aircraft(self.build({AIRCRAFT_CFG: text}), self.COUNT, SHEET)
        self.one(found, "project/%s:14: [GENERAL] icao_engine_count: found 4, wanted 2 "
                 "(engine.count in the data sheet: 2 count)" % AIRCRAFT_CFG)

    def test_a_file_or_key_that_is_not_there_is_left_out(self):
        self.assertEqual(checks.true_to_aircraft(self.build(), self.SPAN, SHEET), [])
        text = VERSION + "[AIRPLANE_GEOMETRY]\nwing_area = 430\n"
        self.assertEqual(checks.true_to_aircraft(self.build({self.SPAN[0][0]: text}), self.SPAN, SHEET), [])

    def test_the_real_table_passes_on_the_good_project(self):
        self.assertEqual(checks.true_to_aircraft(self.build()), [])

    def test_the_real_table_catches_a_wrong_ceiling(self):
        text = GOOD[AIRCRAFT_CFG].replace("31000", "25000")
        found = checks.true_to_aircraft(self.build({AIRCRAFT_CFG: text}))
        self.one(found, "[FLTSIM.0] ui_certified_ceiling: found 25000, wanted 31000 ft",
                 "limits.max_operating_altitude")

    def test_every_row_of_the_real_table_names_what_the_data_sheet_holds(self):
        for _, _, key, entry, unit, tolerance in tables.DATA_SHEET:
            self.assertIsInstance(datasheet.get(entry, unit), (int, float), key)
            self.assertGreaterEqual(tolerance, 0, key)


class Generated(Fixture):
    def tools(self, **scripts):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        for name, text in scripts.items():
            (pathlib.Path(temp.name) / (name + ".py")).write_text(text, encoding="utf-8")
        return pathlib.Path(temp.name)

    def test_a_tool_whose_file_is_current_passes(self):
        tools = self.tools(make_page="import sys\nsys.exit(0 if sys.argv[1:] == ['--check'] else 2)\n")
        self.assertEqual(checks.generated_current(None, [("make_page", ["--check"])], tools), [])

    def test_a_tool_whose_file_is_out_of_date(self):
        tools = self.tools(make_page="import sys\nprint('docs/PAGE.md is out of date')\nsys.exit(1)\n")
        found = checks.generated_current(None, [("make_page", ["--check"])], tools)
        self.one(found, "tools/make_page.py --check: exit code: found 1, wanted 0: docs/PAGE.md is out of date")

    def test_a_tool_that_is_not_there(self):
        found = checks.generated_current(None, [("make_nothing", ["--check"])], self.tools())
        self.one(found, "tools/make_nothing.py --check: exit code: found 2, wanted 0")

    def test_the_real_tools_are_listed(self):
        self.assertIn(("make_aircraft_doc", ["--check"]), tables.GENERATED)
        for module, _ in tables.GENERATED:
            self.assertTrue((ROOT / "tools" / (module + ".py")).is_file(), module)


class All(Fixture):
    def test_a_good_project_passes_every_check(self):
        self.assertEqual(checks.run(self.build()), [])

    def test_every_check_runs(self):
        changed = {AIRCRAFT_CFG: GOOD[AIRCRAFT_CFG].replace("icao_engine_count = 2", "icao_engine_count = 3\ntitle")}
        found = checks.run(self.build(changed, [COMMON + "config/ai.cfg"]))
        for part in ("is not a [section], a key = value or a comment", "ai.cfg: found no such file",
                     "Engine.N: found 2, wanted 3", "icao_engine_count: found 3, wanted 2 (engine.count"):
            self.assertEqual(len([problem for problem in found if part in problem]), 1, (part, found))
        self.assertEqual(len(found), 4, found)

    def test_a_folder_that_is_not_there(self):
        found = checks.run(pathlib.Path(self.build()) / "nowhere")
        self.assertIn("nowhere/%s: found no such file" % tables.PROJECT_FILE, found[0])

    def test_the_command_line(self):
        said = io.StringIO()
        with contextlib.redirect_stdout(said):
            self.assertEqual(checks.main([str(self.build())]), 0)
            self.assertEqual(checks.main([str(self.build(remove=[tables.PROJECT_FILE]))]), 1)
        self.assertIn("project/%s: found no such file" % tables.PROJECT_FILE, said.getvalue())


if __name__ == "__main__":
    unittest.main()
