"""Makes the terrain of the radar from public data. Usage: python tools/terrain/build.py [--again]

Downloads once, into .local/terrain/src/, and checks each file against its sum:
  ETOPO 2022 at 30 arc-seconds, ice surface, NOAA NCEI, CC0 1.0, doi:10.25921/fd45-gt74 (1.6 GB)
  land, lakes and urban areas of Natural Earth 1:10m, public domain
and writes the tiles (tiles.py) into .local/terrain/tiles/, from where tools/model/install.py takes them into
build/project/. It runs only when the tiles are not there or this tool has changed; --again makes them anyway.
Standard library only; on four cores it takes about ten minutes and 2 GB of memory."""
import hashlib
import json
import pathlib
import shutil
import sys
import urllib.request
import zipfile

if __package__ in (None, ""):
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from terrain import shapes, tiff, tiles  # noqa: E402

HOME = pathlib.Path(__file__).resolve().parents[2] / ".local" / "terrain"
TILES = HOME / "tiles"
PER_DEGREE, SIDE = 120, 3
NOAA = "https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/30s/30s_surface_elev_gtif/"
EARTH = "https://naciscdn.org/naturalearth/10m/"
ETOPO = "ETOPO_2022_v1_30s_N90W180_surface.tif"
SOURCES = {
    ETOPO: (NOAA + ETOPO, "8630abc401cc6bdd30b507a68d3eb9eda5b65f5636f7199e4b1eefd476b5a9e2"),
    "ne_10m_land": (EARTH + "physical/ne_10m_land.zip", "e547d749445eaa0964aba76738090ec88f5e63c4585122170f98c67a7ea922dc"),
    "ne_10m_lakes": (EARTH + "physical/ne_10m_lakes.zip", "0803a06f9c3cb4671d89b68c48b142aad9366ba40f665245e12a913fbc61722a"),
    "ne_10m_urban_areas": (EARTH + "cultural/ne_10m_urban_areas.zip", "2c593114e954ce1adb297ddee5465f05d9e81fa0a26deb13f8500d58a00d7051"),
}


def total(path):
    done = hashlib.sha256()
    with path.open("rb") as file:
        while piece := file.read(1 << 20):
            done.update(piece)
    return done.hexdigest()


def fetch(url, path, wanted):
    """The file at `path`, downloaded if it is not there, and only if its sum is the one wanted."""
    if not path.is_file():
        path.parent.mkdir(parents=True, exist_ok=True)
        part = path.with_name(path.name + ".part")
        with urllib.request.urlopen(url, timeout=120) as answer, part.open("wb") as file:
            shutil.copyfileobj(answer, file, 1 << 20)
        if total(part) != wanted:
            part.unlink()
            raise ValueError("%s has not the expected checksum: not taken" % url)
        part.replace(path)
    return path


def made():
    """A sum of this tool, which index.json keeps, so that changed tiles are made again."""
    done = hashlib.sha256()
    for path in sorted(pathlib.Path(__file__).parent.glob("*.py")):
        done.update(path.read_bytes().replace(b"\r\n", b"\n"))
    return done.hexdigest()


def fresh(folder):
    index = folder / "index.json"
    return index.is_file() and json.loads(index.read_text(encoding="utf-8")).get("made") == made()


def main(args):
    if fresh(TILES) and "--again" not in args:
        print("the terrain is made: %s" % TILES)
        return 0
    got = {name: fetch(url, HOME / "src" / url.rsplit("/", 1)[-1], sum_) for name, (url, sum_) in SOURCES.items()}
    land, lakes, urban = (shapes.polygons(zipfile.Path(got[name], name + ".shp"))
                          for name in ("ne_10m_land", "ne_10m_lakes", "ne_10m_urban_areas"))
    shutil.rmtree(TILES, ignore_errors=True)
    part = HOME / "tiles.part"
    shutil.rmtree(part, ignore_errors=True)
    tiles.build(tiff.rows(got[ETOPO]), part, PER_DEGREE, SIDE, land, lakes, urban,
                told=lambda text: print(text, flush=True))
    index = json.loads((part / "index.json").read_text(encoding="utf-8"))
    (part / "index.json").write_text(json.dumps({**index, "made": made()}), encoding="utf-8", newline="\n")
    part.replace(TILES)
    size = sum(path.stat().st_size for path in TILES.iterdir())
    print("%d tiles, %.1f MB: %s" % (index["tiles"].count("1"), size / 1e6, TILES))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
