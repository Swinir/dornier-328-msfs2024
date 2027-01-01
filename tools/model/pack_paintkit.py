"""Packs the paint kit that painters download. Usage:

  python tools/model/pack_paintkit.py [DRAWN] [OUT]

DRAWN is the folder that tools/blender/textures/paintkit.py wrote (.local/paintkit without one), OUT where the ZIP goes
(DRAWN's parent). In the ZIP: the layered sheets and their layers, LICENSE, a guide and a livery project for the SDK's
project editor, with the side files of the textures and stand-in thumbnails, into which the painter puts two pictures.
No model, no script and no other file of the aircraft goes in (LICENSE).
The SDK built the project with test pictures and the sim offered the livery (version 0.4.0).
"""
import pathlib
import sys
import xml.etree.ElementTree as ET
import zipfile

if __package__ in (None, ""):
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from model import modular, pack_livery  # noqa: E402

PAINTS = pack_livery.PAINTS
DEFINITION = modular.ROOT / "project" / "PackageDefinitions" / "swinir-aircraft-do328.xml"
NAME = "yourname-livery-do328-mylivery"
SIMOBJECT = "SimObjects\\Airplanes\\%s\\" % modular.AIRCRAFT.name
HOME = "livery-project/PackageSources/SimObjects/Airplanes/%s/liveries/yourname/mylivery/" % modular.AIRCRAFT.name

PROJECT = """<?xml version="1.0" encoding="utf-8"?>
<Project Version="2" Name="MyLivery" FolderName="Packages" MetadataFolderName="PackagesMetadata">
	<OutputDirectory>.</OutputDirectory>
	<TemporaryOutputDirectory>_PackageInt</TemporaryOutputDirectory>
	<Packages>
		<Package>PackageDefinitions\\%s.xml</Package>
	</Packages>
</Project>
""" % NAME

PACKAGE = """<?xml version="1.0" encoding="utf-8"?>
<AssetPackage Version="1.0.0">
	<ItemSettings>
		<ContentType>AIRCRAFT</ContentType>
		<Title>Dornier 328-110 - My livery</Title>
		<Manufacturer>Dornier</Manufacturer>
		<Creator>yourname</Creator>
	</ItemSettings>
	<Flags>
		<VisibleInStore>false</VisibleInStore>
		<CanBeReferenced>false</CanBeReferenced>
	</Flags>
	<PackageOrderHint>CUSTOM_SIMOBJECTS</PackageOrderHint>
	<AssetGroups>
		<AssetGroup Name="livery">
			<Type Version="1">ModularSimObject</Type>
			<Flags>
				<FSXCompatibility>false</FSXCompatibility>
			</Flags>
			<AssetDir>PackageSources\\%s</AssetDir>
			<OutputDir>%s</OutputDir>
		</AssetGroup>
	</AssetGroups>
</AssetPackage>
""" % (SIMOBJECT, SIMOBJECT)

GUIDE = """DORNIER 328-110 PAINT KIT, for aircraft version {version}

A later version of the aircraft may move things on the sheets. Its release notes say so when it does.
The terms for repaints are in LICENSE.txt: share them free of charge; no model or script of the aircraft goes with them.

WHAT IS HERE
  sheets/          the two paint sheets as layered PSD files, 8192 by 8192 (GIMP, Photopea, Photoshop),
                   and sheets/layers/ with the same layers as PNG files for other programs
  livery-project/  a project for the SDK's project editor, into which your two pictures go

THE SHEETS
  PAINT_BODY   the fuselage unrolled. The front half is the lower one, the rear half the upper one; they meet
               10.45 m behind the nose, so a stripe along the body continues from one to the other.
               The nose is to the left. The right side of the aircraft stands upside down on the sheet:
               turn lettering for it by 180 degrees.
  PAINT_WINGS  wings, tailplane, fin, dorsal fin and engines, each in its own box with its name.
               Lettering drawn as you read it on the sheet reads the same on the aircraft.

PAINTING
  1. Draw in the layer "your design" or in layers of your own above "paint area".
  2. Leave the boxes "registration - leave free" alone: the simulator writes your registration there.
  3. Before you export, show only "paint area" and your own layers. Hide the shading and every guide.
  4. Export as PNG, 4096 by 4096, with these names:
       DO328_PAINT_BODY_ALBD.PNG
       DO328_PAINT_WINGS_ALBD.PNG

INTO THE SIMULATOR (needs Developer Mode with the SDK; tried once with test pictures, not yet by a painter)
  1. Copy livery-project/ to a place of your own.
  2. Put your two pictures into its folder liveries/yourname/mylivery/texture/, beside the .xml files.
  3. Put your name for "yourname" and the livery's name for "mylivery" (small letters, digits): in the two folder
     names, in the file name in PackageDefinitions, inside that file and MyLivery.xml, and in livery.cfg.
  4. Replace the three pictures in thumbnail/ with your own.
  5. In the simulator: Developer Mode, Tools, Project Editor, open MyLivery.xml, build the package.
  6. Copy the built folder from Packages/ into your Community folder.
"""


def version():
    return ET.parse(DEFINITION).getroot().get("Version")


def entries(drawn, textures, aircraft, release):
    """Everything in the ZIP: its name there, and a file to read or the text itself."""
    sheets = [drawn / ("DO328_%s.psd" % paint) for paint in PAINTS]
    sides = [textures / ("DO328_%s_ALBD.PNG.xml" % paint) for paint in PAINTS]
    thumbnails = [aircraft / modular.PRESET / "thumbnail" / name for name in pack_livery.THUMBNAILS]
    missing = [str(path) for path in sheets + sides + thumbnails if not path.is_file()]
    if missing:
        raise ValueError("not there: %s" % ", ".join(missing))
    yield "READ-ME.txt", GUIDE.format(version=release)
    yield "LICENSE.txt", modular.ROOT / "LICENSE"
    for path in sheets:
        yield "sheets/" + path.name, path
    for path in sorted((drawn / "layers").glob("*.png")):
        yield "sheets/layers/" + path.name, path
    yield "livery-project/MyLivery.xml", PROJECT
    yield "livery-project/PackageDefinitions/%s.xml" % NAME, PACKAGE
    yield HOME + "livery.cfg", pack_livery.config("My livery")
    yield HOME + "texture/texture.cfg", "[fltsim]\nfallback.1 = %s\n" % pack_livery.FALLBACK
    for path in sides:
        yield HOME + "texture/" + path.name, path
    for path in thumbnails:
        yield HOME + "thumbnail/" + path.name, path


def pack(drawn, textures, aircraft, out):
    """Writes the ZIP and gives its path."""
    release = version()
    wanted = list(entries(drawn, textures, aircraft, release))
    out.mkdir(parents=True, exist_ok=True)
    path = out / ("Do328-paintkit-%s.zip" % release)
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as kit:
        for name, source in wanted:
            if isinstance(source, str):
                kit.writestr(name, source)
            else:
                kit.write(source, name)
    return path


if __name__ == "__main__":
    if len(sys.argv) > 3 or any(one.startswith("-") for one in sys.argv[1:]):
        sys.exit(__doc__)
    folder = pathlib.Path(sys.argv[1]) if sys.argv[1:] else modular.ROOT / ".local" / "paintkit"
    built = modular.ROOT / ".local" / "parts" / "export" / "aircraft"    # where build_aircraft.py writes
    print(pack(folder, built / "common" / "texture", modular.AIRCRAFT,
               pathlib.Path(sys.argv[2]) if sys.argv[2:] else folder.resolve().parent))
