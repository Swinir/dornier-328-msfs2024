"""What tools/checks.py asks of the aircraft project. To check one more thing, add a row to a table here.

The complete-check tables hold only what the simulator's documentation calls mandatory; each row ends with the
page that says so, and a failure shows it. A file "of the aircraft" is given from the root of a modular
aircraft's folders (config/aircraft.cfg): the simulator merges common, the attachments and the preset, so a file
or a key may be in any of the three. Names of sections and keys may hold * (FLTSIM.* is every [FLTSIM.N]).
"""
R = "https://docs.flightsimulator.com/msfs2024/retail/"
CFG = R + "content-configuration/cfg-files/"
FORMAT = CFG + "cfg-files-general-information/"
STRUCTURE = R + "content-configuration/modular-simobjects/modular-simobject-project-structure/"

BUILDING = R + "samples-tutorials/tutorials/aircraft-checklist/building-an-aircraft-package/"

# The names issue #4 chose. The folder must be SimObjects/Airplanes/<name>: in any other the package builds
# without an error and the aircraft never shows (BUILDING, "Troubleshooting").
PROJECT_FILE = "Do328.xml"
PACKAGE = "swinir-aircraft-do328"
AIRCRAFT = "PackageSources/SimObjects/Airplanes/Do328-110"

# Folders at the top of the project that the simulator's package tool writes. Nothing in them is checked.
BUILT = ("Packages", "PackagesMetadata", "_PackageInt")

# Every .cfg needs [VERSION] with major at least 1 (FORMAT), but for these: their own pages list no such section,
# and the SDK's sample aircraft has none in them.
NO_VERSION = ("model.cfg", "panel.cfg", "texture.cfg")

# Files of the project: (path under the project, page).
PROJECT_FILES = [
    (PROJECT_FILE, R + "sdk-tools/package-tool/components-and-concepts/"),
    ("PackageDefinitions/%s.xml" % PACKAGE, R + "sdk-tools/package-tool/package-tool-xml-properties/"),
    # "This image is obligatory". The page does not give its name: it is the one in the SDK's sample aircraft.
    ("PackageDefinitions/%s/ContentInfo/Thumbnail.jpg" % PACKAGE,
     R + "devmode/editors/project-editor/the-project-inspector/"),
]

# Files of the aircraft that must be in common, in an attachment or in each preset: (file, page).
MERGED_FILES = [
    ("config/aircraft.cfg", CFG + "aircraft.cfg/"),
    ("config/ai.cfg", CFG + "ai.cfg/"),
    ("config/cameras.cfg", CFG + "cameras.cfg/"),  # called optional, but the pilot's eyes are under the ground without
    ("config/cockpit.cfg", CFG + "cockpit.cfg/"),
    ("config/engines.cfg", CFG + "engines.cfg/"),
    ("config/systems.cfg", CFG + "systems.cfg/"),
    ("model/model.cfg", R + "content-configuration/models/model.cfg/"),
    ("panel/panel.cfg", CFG + "panel.cfg/"),  # without it the aircraft is "passive" and not in the hangar
]

# Files that must be in each preset, or in common for all presets: (file, page).
PRESET_FILES = [
    ("thumbnail/thumbnail.png", STRUCTURE),
    ("thumbnail/thumbnail_button.png", STRUCTURE),
    ("thumbnail/thumbnail_side.png", STRUCTURE),
]

PROPELLER = (  # "mandatory ... this applies to all aircraft": CFG + engines.cfg/#note-mandatory
    "beta_feather", "beta_max", "beta_min", "defeathering_accumulators_available", "fixed_pitch_beta",
    "gear_reduction_ratio", "low_speed_theory_limit", "min_gov_rpm", "min_rpm_for_feather", "power_absorbed_cf",
    "prop_auto_feathering_available", "prop_feathering_available", "prop_tc", "propeller_blades",
    "propeller_diameter", "propeller_moi", "propeller_type")

# Sections that must be there, with the keys their page marks "Required: Yes": (file of the aircraft, section,
# keys, page). A key written a|b is either of the two.
SECTIONS = [
    ("config/aircraft.cfg", "GENERAL", (
        "atc_type", "atc_model", "Category", "object_class", "icao_type_designator", "icao_manufacturer",
        "icao_model", "icao_engine_type", "icao_engine_count", "icao_wtc"), CFG + "aircraft.cfg/#general"),
    ("config/aircraft.cfg", "FLTSIM.*", ("title", "targeted_specializations", "ui_certified_ceiling"),
     CFG + "aircraft.cfg/#fltsimn"),
    ("config/cameras.cfg", "VIEWS", ("eyepoint",), CFG + "cameras.cfg/#views"),
    ("config/engines.cfg", "GENERALENGINEDATA", (
        "engine_type", "fuel_flow_scalar", "min_throttle_limit", "max_contrail_temperature", "Engine.*"),
     CFG + "engines.cfg/#generalenginedata"),
    ("config/engines.cfg", "PROPELLER", PROPELLER, CFG + "engines.cfg/#note-mandatory"),
    ("model/model.cfg", "models", ("exterior|normal",), R + "content-configuration/models/model.cfg/#models"),
]

# Keys that must be in a section wherever the section is: (file of the aircraft, section, keys, page).
KEYS_WHEN_THERE = [
    ("config/attached_objects.cfg", "SIM_ATTACHMENT.*", ("attach_to_model", "alias"),
     CFG + "attached_objects.cfg/#sim_attachmentn"),
    ("config/attached_objects.cfg", "MERGE_MODEL.*", ("merge_file", "merge_to_model"),
     CFG + "attached_objects.cfg/#merge_modeln"),
]

# Habits from the 2020 simulator that this one does not read: (file name, section, page).
WRONG_SECTIONS = [
    ("aircraft.cfg", "VARIATION", CFG + "panel.cfg/"),  # it is a section of panel.cfg
    ("aircraft.cfg", "LOADING", CFG + "cfg-files-obsolete-parameters/"),
]

# Files that this simulator does not read any more: (file name, what takes its place, page).
WRONG_FILES = [
    ("sound.cfg", "a sound.xml takes its place", R + "content-configuration/sounds/sounds/"),
]

# The same value in several places: (what it is, [(files, section, key, how)]). files is a glob under the project.
# how is "value" (the key's value) or "count" (how many key.N there are). The first place that is there is the
# one the others are held to; a place that is not there is left out.
SAME = [
    ("the number of engines", [
        (AIRCRAFT + "/**/config/aircraft.cfg", "GENERAL", "icao_engine_count", "value"),
        (AIRCRAFT + "/**/config/engines.cfg", "GENERALENGINEDATA", "Engine", "count"),
    ]),
]

# In a named part (Name:LeftPump #Source:LeftWing), the fields that hold the names of other parts of the section.
REFERENCES = ("Source", "Destination", "DestinationLine", "InputOnlyLines", "OutputOnlyLines", "Connection",
              "SupplierCfg", "ConsumerCfg")

# The electrics of systems.cfg: the numbers a supplier of each type must have, and those of which a consumer has two.
ELECTRICS = CFG + "system/modular-electrical-system-information/"
SUPPLIER_KEYS = {"AC": ("Vrms", "PowerRating", "GovernedRPM"), "DC": ("Voltage",), "BATTERY": ()}
# one of alternating current also says how its voltage follows its rpm: by one of the first two, or by two of the last
# three. Without, the simulator only writes an error into its console: seen on 2026-12-31.
SUPPLIER_TURNS = ("TensionDropRPM", "Frequency")
SUPPLIER_POLES = ("ReferenceRPM", "ReferenceFrequency", "NumberOfPoles")
# what the simulator leaves without power, silently, when no circuit of the type is there: seen on 2026-12-31. The key
# before the dot in [RADIOS], and the type
RADIO_CIRCUITS = {"com": "CIRCUIT_COM", "nav": "CIRCUIT_NAV", "adf": "CIRCUIT_ADF_DME", "transponder": "CIRCUIT_XPNDR",
                  "marker": "CIRCUIT_MARKER_BEACON"}
CONSUMER_KEYS = ("Amperage", "Voltage", "Wattage", "Resistance")

# The cameras: the keys that each CAMERADEFINITION.N must have, and the views in the cockpit that must be there.
CAMERAS = CFG + "cameras.cfg/"
CAMERA_KEYS = ("Title", "GUID", "Description", "Category", "SubCategory", "SubCategoryItem", "InitialXyz", "InitialPbh")
CAMERA_GUIDE = CFG + "camera/implementing-cameras/"
CAMERA_ITEMS = ("DefaultPilot", "ClosePilot", "LandingPilot", "CoPilot") + tuple("QuickView%d" % i for i in range(1, 9))

# The lights of systems.cfg: the keys that each lightdef.N must have, and which circuits its Type stands for. Type 13,
# an ambient light, has none (SYSTEMS, "[LIGHTS]").
SYSTEMS = CFG + "systems.cfg/#lights"
LIGHT_KEYS = ("Name", "Type", "LocalPosition", "LocalRotation", "EffectFile", "PotentiometerIndex")
LIGHT_CIRCUITS = {1: "BEACON", 2: "STROBE", 3: "NAV", 4: "PANEL", 5: "LANDING", 6: "TAXI", 7: "RECOGNITION", 8: "WING",
                  9: "LOGO", 10: "CABIN", 11: "PEDESTAL", 12: "GLARESHIELD"}
AMBIENT = 13

# What must be on both sides of the aircraft: (files of the aircraft, section, key of key.N, the field of a named
# part that holds the position or None for the whole value, how many numbers come before z, x, y).
PLACES = [
    ("/**/config/flight_model.cfg", "WEIGHT_AND_BALANCE", "station_load", None, 1),
    ("/**/config/flight_model.cfg", "CONTACT_POINTS", "point", "Properties", 1),
    ("/**/config/flight_model.cfg", "FUEL_SYSTEM", "Tank", "Position", 0),
    ("/**/config/engines.cfg", "GENERALENGINEDATA", "Engine", None, 0),
    ("/common/config/systems.cfg", "LIGHTS", "lightdef", "LocalPosition", 0),  # those of a part count from its node
]

# Values that the data sheet (data/do328-110.json) holds: (files, section, key, data sheet name, unit of the
# key, tolerance in that unit). unit None is the data sheet's own unit. A file or key that is not there is left
# out: whether it must be there is the business of the tables above.
DATA_SHEET = [
    (AIRCRAFT + "/**/config/aircraft.cfg", "GENERAL", "icao_engine_count", "engine.count", None, 0),
    (AIRCRAFT + "/**/config/aircraft.cfg", "FLTSIM.*", "ui_certified_ceiling", "limits.max_operating_altitude",
     "ft", 1),
] + [(AIRCRAFT + "/**/config/flight_model.cfg",) + row for row in [
    ("WEIGHT_AND_BALANCE", "max_takeoff_weight", "weights.max_takeoff", "lb", 1),
    ("WEIGHT_AND_BALANCE", "max_landing_weight", "weights.max_landing", "lb", 1),
    ("WEIGHT_AND_BALANCE", "max_zero_fuel_weight", "weights.max_zero_fuel", "lb", 1),
    ("WEIGHT_AND_BALANCE", "empty_weight", "weights.empty", "lb", 1),
    ("AIRPLANE_GEOMETRY", "wing_area", "geometry.wing_area", "ft2", 0.1),
    ("AIRPLANE_GEOMETRY", "wing_span", "geometry.wingspan", "ft", 0.01),
    ("AIRPLANE_GEOMETRY", "fuselage_length", "geometry.length", "ft", 0.01),
    ("REFERENCE SPEEDS", "max_indicated_speed", "limits.vmo", "kt", 0),
    ("REFERENCE SPEEDS", "max_mach", "limits.mmo", None, 0),
    ("REFERENCE SPEEDS", "full_flaps_stall_speed", "performance.stall_speed_flaps_32_mtow", "kt", 0),
    ("REFERENCE SPEEDS", "flaps_up_stall_speed", "performance.stall_speed_clean_mtow", "kt", 0),
]] + [(AIRCRAFT + "/**/config/engines.cfg",) + row for row in [
    ("TURBOPROP_ENGINE", "rated_shaft_hp", "engine.takeoff_power", "hp", 1),
    ("PROPELLER", "propeller_diameter", "propeller.diameter", "ft", 0.01),
    ("PROPELLER", "propeller_blades", "propeller.blades", None, 0),
]]

# Files a tool writes: (module in tools/, arguments with which it exits 0 when its file is up to date).
GENERATED = [
    ("make_aircraft_doc", ["--check"]),
    ("make_model", ["--check"]),
    ("make_package", ["--check"]),
]
