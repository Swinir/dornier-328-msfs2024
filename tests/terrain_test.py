"""The tool that makes the radar's terrain tiles, tools/terrain/, on a made-up world of one sample a degree."""
import array
import json
import pathlib
import struct
import sys
import tempfile
import unittest
import zlib

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "tools"))
from terrain import build, shapes, tiff, tiles  # noqa: E402

WIDE, HIGH, BLOCK = 360, 180, 128


def float_tiff(path, heights):
    """A GeoTIFF as NOAA writes ETOPO: tiles of BLOCK, 32-bit floats, deflate, predictor 3."""
    blocks = []
    for top in range(0, HIGH, BLOCK):
        for left in range(0, WIDE, BLOCK):
            block = bytearray()
            for y in range(top, top + BLOCK):
                row = [heights(x, y) if x < WIDE and y < HIGH else 0.0 for x in range(left, left + BLOCK)]
                big = struct.pack(">%df" % BLOCK, *row)
                planes = b"".join(big[plane::4] for plane in range(4))
                block += bytes((now - before) & 255 for before, now in zip(b"\0" + planes, planes))
            blocks.append(zlib.compress(bytes(block)))
    count = len(blocks)
    places, sizes, at = [], [], 8
    for block in blocks:
        places.append(at)
        sizes.append(len(block))
        at += len(block)
    offsets_at = at
    data = b"".join(blocks) + struct.pack("<%dI" % count, *places) + struct.pack("<%dI" % count, *sizes)
    entries = [(256, 4, 1, WIDE), (257, 4, 1, HIGH), (259, 3, 1, 8), (317, 3, 1, 3), (322, 3, 1, BLOCK),
               (323, 3, 1, BLOCK), (324, 4, count, offsets_at), (325, 4, count, offsets_at + 4 * count)]
    directory = struct.pack("<H", len(entries))
    for entry in entries:
        directory += struct.pack("<HHII", *entry)
    head = b"II*\0" + struct.pack("<I", 8 + len(data))
    path.write_bytes(head + data + directory + b"\0\0\0\0")


def shapefile(polygons):
    """A .shp of polygons, each a list of rings of (longitude, latitude)."""
    records = b""
    for number, rings in enumerate(polygons, 1):
        points = [point for ring in rings for point in ring]
        starts = [sum(map(len, rings[:i])) for i in range(len(rings))]
        content = struct.pack("<i4d2i%di" % len(rings), 5, 0, 0, 0, 0, len(rings), len(points), *starts)
        content += b"".join(struct.pack("<2d", *point) for point in points)
        records += struct.pack(">2i", number, len(content) // 2) + content
    return struct.pack(">i20xi", 9994, (100 + len(records)) // 2) + b"\0" * 72 + records


def square(west, south, east, north):
    return [(west, south), (west, north), (east, north), (east, south), (west, south)]


class Reading(unittest.TestCase):
    def test_a_geotiff_gives_its_rows_from_north_to_south(self):
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder, "world.tif")
            float_tiff(path, lambda x, y: x - 100.5 + 1000 * y)
            rows = list(tiff.rows(path))
        self.assertEqual((len(rows), len(rows[0])), (HIGH, WIDE))
        self.assertEqual((rows[0][0], rows[0][359], rows[179][200]), (-100.5, 258.5, 179099.5))

    def test_a_shapefile_gives_its_polygons_as_rings(self):
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder, "land.shp")
            path.write_bytes(shapefile([[square(0, 0, 10, 10), square(2, 2, 4, 4)], [square(20, 0, 21, 1)]]))
            polygons = shapes.polygons(path)
        self.assertEqual([len(rings) for rings in polygons], [2, 1])
        self.assertEqual(polygons[1][0][2], (21.0, 1.0))

    def test_a_polygon_fills_the_samples_whose_middle_is_inside_and_not_its_holes(self):
        # a window of 10 rows from 10 degrees north downwards, one sample a degree, west edge at 0
        mask = bytearray(WIDE * 10)
        shapes.fill(mask, [[square(0, 0, 6, 10), square(2, 2, 4, 4)]], 1, top=HIGH // 2 - 10, per_degree=1)
        rows = [bytes(mask[y * WIDE + 180:y * WIDE + 187]) for y in range(10)]
        self.assertEqual(rows[0], b"\1\1\1\1\1\1\0")
        self.assertEqual(rows[7], b"\1\1\0\0\1\1\0")           # 2.5 degrees north: in the hole
        self.assertEqual(sum(mask), 60 - 4)

    def test_a_polygon_is_kept_for_a_band_that_any_of_its_rings_reaches(self):
        # Natural Earth's largest polygon begins with a small ring far from most of it
        polygon = [square(50, 40, 52, 45), square(0, 0, 90, 70)]
        self.assertEqual(shapes.within([polygon], north=60, south=57), [polygon])
        self.assertEqual(shapes.within([polygon], north=80, south=77), [])


class Tiles(unittest.TestCase):
    def test_a_tile_is_named_by_its_south_west_corner(self):
        self.assertEqual(tiles.name(45, 6), "N45E006")
        self.assertEqual(tiles.name(-3, -180), "S03W180")

    def test_a_packed_tile_holds_the_steps_along_each_row_and_then_the_kinds(self):
        packed = tiles.pack(array.array("h", [0, 100, 99, -5, -5, 300]), bytes([0, 1, 1, 2, 0, 1]), 3)
        plain = zlib.decompress(packed, -15)
        high, low, kinds = plain[:6], plain[6:12], plain[12:]
        steps = [a << 8 | b for a, b in zip(high, low)]
        self.assertEqual(steps, [0, 100, 65535, 65531, 0, 305])
        self.assertEqual(kinds, bytes([0, 1, 1, 2, 0, 1]))

    def test_the_bytes_that_the_screens_test_reads_are_what_the_tool_packs(self):
        # avionics/test/terrain.test.ts holds this same tile
        packed = tiles.pack(array.array("h", [0, 100, -5, 300]), bytes([0, 1, 2, 1]), 2)
        written = (pathlib.Path(__file__).resolve().parents[1] / "avionics/test/terrain.test.ts").read_text("utf-8")
        self.assertIn('const PACKED = "%s";' % packed.hex(), written)


class Build(unittest.TestCase):
    def test_sea_is_left_out_and_land_lakes_and_towns_are_told_apart(self):
        def heights(x, y):                              # sea 4000 m deep, but for a block of land at 500 m
            lon, lat = x - 180 + 0.5, 90 - y - 0.5
            if 1 < lon < 2 and 1 < lat < 2:
                return 100.0                              # the bed of a lake
            return 500.0 if 0 < lon < 6 and 0 < lat < 6 else -4000.0

        with tempfile.TemporaryDirectory() as folder:
            source, out = pathlib.Path(folder, "world.tif"), pathlib.Path(folder, "tiles")
            float_tiff(source, heights)
            tiles.build(tiff.rows(source), out, per_degree=1, side=3,
                        land=[[square(0, 0, 6, 6)]], lakes=[[square(1, 1, 2, 2)]], urban=[[square(3, 3, 8, 8)]])
            index = json.loads((out / "index.json").read_text(encoding="utf-8"))
            there = sorted(path.stem for path in out.glob("*.bin"))
            plain = zlib.decompress((out / "N00E000.bin").read_bytes(), -15)
        self.assertEqual(there, ["N00E000", "N00E003", "N03E000", "N03E003"])
        self.assertEqual((index["step"], index["side"], index["samples"], len(index["tiles"])), (8, 3, 3, 60 * 120))
        self.assertEqual(index["tiles"].count("1"), 4)
        self.assertEqual(index["tiles"][30 * 120 + 60], "1")       # row of 0 degrees north, column of 0 degrees east
        kinds = list(plain[18:])                        # rows from the north: 2.5, 1.5, 0.5 degrees
        self.assertEqual(kinds, [1, 1, 1, 1, 0, 1, 1, 1, 1])
        self.assertEqual(plain[9], 62)                  # 500 m in steps of 8 m
        self.assertEqual((plain[4], plain[13]), (255, 194))  # the lake: a step of -62, its bed is not stored

    def test_a_town_outside_the_land_stays_water_and_an_island_that_the_land_lacks_is_land(self):
        with tempfile.TemporaryDirectory() as folder:
            source, out = pathlib.Path(folder, "world.tif"), pathlib.Path(folder, "tiles")
            float_tiff(source, lambda x, y: 40.0 if (x, y) == (180, 89) else -10.0)
            tiles.build(tiff.rows(source), out, per_degree=1, side=3, land=[], lakes=[], urban=[[square(0, 0, 3, 3)]])
            plain = zlib.decompress((out / "N00E000.bin").read_bytes(), -15)
        self.assertEqual(list(plain[18:]), [0, 0, 0, 0, 0, 0, 2, 0, 0])

class Fetch(unittest.TestCase):
    def test_a_file_is_taken_once_and_only_with_its_checksum(self):
        with tempfile.TemporaryDirectory() as folder:
            source, kept = pathlib.Path(folder, "there"), pathlib.Path(folder, "src", "here")
            source.write_bytes(b"abc")
            good = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
            self.assertEqual(build.fetch(source.as_uri(), kept, good).read_bytes(), b"abc")
            source.unlink()
            self.assertEqual(build.fetch(source.as_uri(), kept, good), kept)
            source.write_bytes(b"abd")
            kept.unlink()
            with self.assertRaisesRegex(ValueError, "checksum"):
                build.fetch(source.as_uri(), kept, good)
            self.assertFalse(kept.exists())


if __name__ == "__main__":
    unittest.main()
