"""The placeholder aircraft (tools/placeholder.py) and the files tools/make_model.py writes for it: the shape
has the real aircraft's length, span and height, left and right match, the rudder's animation is what the
model's XML asks for, and the files in the repository are the ones the tool writes now."""
import json
import pathlib
import sys
import tempfile
import unittest
import xml.etree.ElementTree as ET
import zlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tests"))
import datasheet  # noqa: E402
import make_model  # noqa: E402
import placeholder  # noqa: E402
from gltf_test import EXTENSIONS_SEEN, SEEN_IN_THE_SAMPLE, key_paths  # noqa: E402
from mesh_test import against_their_faces, open_edges, place, volume  # noqa: E402
from model import mesh, png, reader, rules, shapes, simfiles  # noqa: E402

MODELS = {detail: placeholder.model(detail, "test.bin") for detail in placeholder.DETAIL}
FILES = make_model.files()


def extent(triangles, axis):
    values = [corner[axis] for triangle in triangles for corner in triangle]
    return max(values) - min(values)


class Shape(unittest.TestCase):
    def test_length_span_and_height_are_the_real_aircrafts_to_the_centimetre(self):
        for detail, (document, data) in MODELS.items():
            triangles = reader.triangles(document, data)
            for axis, name in ((2, "geometry.length"), (0, "geometry.wingspan"), (1, "geometry.height")):
                self.assertAlmostEqual(extent(triangles, axis), datasheet.get(name), delta=0.01,
                                       msg="%s of the %s model" % (name, detail))

    def test_the_wing_has_the_real_area(self):
        measures = placeholder.measures()
        self.assertAlmostEqual(shapes.planform_area(placeholder.wing_stations(measures)),
                               datasheet.get("geometry.wing_area"), delta=0.01)

    def test_left_and_right_mirror(self):
        for document, data in MODELS.values():
            places = {place(corner) for triangle in reader.triangles(document, data) for corner in triangle}
            self.assertEqual(places, {(-x + 0.0, y, z) for x, y, z in places})

    def test_normals_are_unit_length_and_face_the_way_their_triangles_do(self):
        for document, data in MODELS.values():
            for name, part in reader.parts(document, data).items():
                self.assertEqual(against_their_faces(part), [], name)
                for normal in part.normals:
                    self.assertAlmostEqual(mesh.dot(normal, normal), 1.0, places=5, msg=name)

    def test_every_part_is_closed_and_faces_outwards(self):
        for document, data in MODELS.values():
            for name, part in reader.parts(document, data).items():
                self.assertEqual(open_edges(part), [], name)
                self.assertGreater(volume(part), 0, name)

    def test_the_parts_have_plain_names_and_the_far_model_is_small(self):
        names = [node["name"] for node in MODELS["near"][0]["nodes"]]
        self.assertEqual(names, ["AIRCRAFT", "FUSELAGE", "WING", "NACELLE_L", "NACELLE_R", "FIN", "TAILPLANE",
                                 "GEAR", "RUDDER_PIVOT", "RUDDER"])
        self.assertEqual(names, [node["name"] for node in MODELS["far"][0]["nodes"]])
        count = {detail: sum(len(part.positions) for part in reader.parts(*model).values())
                 for detail, model in MODELS.items()}
        self.assertLess(count["far"], 500)
        self.assertLess(count["far"] * 4, count["near"])


class Format(unittest.TestCase):
    def test_both_models_keep_the_rules_and_hold_no_key_the_sample_does_not(self):
        for document, data in MODELS.values():
            self.assertEqual(rules.problems(document, data), [])
            self.assertEqual(sorted(key_paths(document) - SEEN_IN_THE_SAMPLE), [])
            self.assertLessEqual(rules.extensions(document), EXTENSIONS_SEEN)

    def test_texture_coordinates_stay_inside_the_picture(self):
        for document, data in MODELS.values():
            for name, part in reader.parts(document, data).items():
                for u, v in part.uvs:
                    self.assertTrue(0 <= u <= 1 and 0 <= v <= 1, "%s: (%s, %s)" % (name, u, v))

    def test_on_the_fuselage_the_picture_is_upright_and_reads_from_each_side(self):
        part = reader.parts(*MODELS["near"])["FUSELAGE"]
        left = [(point, uv) for point, uv in zip(part.positions, part.uvs) if point[0] > 0.5]
        right = [(point, uv) for point, uv in zip(part.positions, part.uvs) if point[0] < -0.5]
        highest, lowest = max(left, key=lambda pair: pair[0][1]), min(left, key=lambda pair: pair[0][1])
        self.assertLess(highest[1][1], lowest[1][1], "v = 0 is the top row of the picture")
        front, back = max(left, key=lambda pair: pair[0][2]), min(left, key=lambda pair: pair[0][2])
        self.assertLess(front[1][0], back[1][0], "seen from the left the nose is on the left")
        front, back = max(right, key=lambda pair: pair[0][2]), min(right, key=lambda pair: pair[0][2])
        self.assertGreater(front[1][0], back[1][0], "seen from the right the nose is on the right")

    def test_on_top_of_the_wing_the_pictures_top_is_towards_the_nose(self):
        part = reader.parts(*MODELS["near"])["WING"]
        above = [(point, uv) for point, uv, normal in zip(part.positions, part.uvs, part.normals) if normal[1] > 0.5]
        front, back = max(above, key=lambda pair: pair[0][2]), min(above, key=lambda pair: pair[0][2])
        self.assertLess(front[1][1], back[1][1], "v = 0, the top row, is at the leading edge")
        left, right = max(above, key=lambda pair: pair[0][0]), min(above, key=lambda pair: pair[0][0])
        self.assertLess(left[1][0], right[1][0], "seen from above with the nose up, the right wing is on the right")


class Rudder(unittest.TestCase):
    def setUp(self):
        self.document, self.data = MODELS["near"]
        (self.animation,) = self.document["animations"]
        self.sampler = self.animation["samplers"][0]
        self.keys = reader.rows(self.document, self.data, self.sampler["output"])

    def rear(self, turn):
        """The rearmost point of the rudder when its helper node has this turn."""
        triangles = reader.triangles(self.document, self.data, ["RUDDER"], {"RUDDER_PIVOT": turn})
        return min((corner for triangle in triangles for corner in triangle), key=lambda corner: corner[2])

    def test_the_animation_has_the_name_the_models_xml_asks_for(self):
        self.assertEqual(self.animation["name"], placeholder.ANIMATION)
        tree = ET.fromstring(FILES[make_model.MODEL + "/exterior.xml"])
        self.assertEqual([found.text for found in tree.iter("ANIM_NAME")], [placeholder.ANIMATION])
        target = self.animation["channels"][0]["target"]
        self.assertEqual((self.document["nodes"][target["node"]]["name"], target["path"]), ("RUDDER_PIVOT", "rotation"))

    def test_its_first_key_is_0_percent_and_its_last_100_percent(self):
        times = [row[0] for row in reader.rows(self.document, self.data, self.sampler["input"])]
        self.assertEqual(times[0], 0.0)
        self.assertEqual(len(times), 3)
        self.assertAlmostEqual(times[1], times[2] / 2, places=6, msg="50 % is half way: the rudder is straight there")
        self.assertEqual(place(self.keys[1]), (0.0, 0.0, 0.0, 1.0))
        self.assertEqual(self.document["nodes"][8]["rotation"], [0.0, 0.0, 0.0, 1.0])

    def test_at_0_percent_the_trailing_edge_is_to_the_left_and_at_100_to_the_right(self):
        straight = self.rear(self.keys[1])
        self.assertAlmostEqual(straight[0], 0.0, places=5)
        self.assertGreater(self.rear(self.keys[0])[0], 0.3, "+X is the left wing's side, as in the sample's rudder")
        self.assertLess(self.rear(self.keys[2])[0], -0.3)
        self.assertAlmostEqual(self.rear(self.keys[0])[0], -self.rear(self.keys[2])[0], places=5)

    def test_both_models_move_the_same_way(self):
        far, data = MODELS["far"]
        self.assertEqual(far["animations"][0]["name"], placeholder.ANIMATION)
        self.assertEqual(reader.rows(far, data, far["animations"][0]["samplers"][0]["output"]), self.keys)


class Texture(unittest.TestCase):
    def test_it_is_a_size_the_sim_takes_and_shows_an_arrow_that_points_up(self):
        canvas = placeholder.texture()
        self.assertEqual((canvas.width % 4, canvas.height % 4, canvas.channels), (0, 0, 3))
        self.assertGreaterEqual(min(canvas.width, canvas.height), 8)
        red = [[canvas.at(x, y) == placeholder.ARROW for x in range(placeholder.TILE)] for y in range(placeholder.TILE)]
        rows = [sum(row) for row in red if any(row)]
        self.assertLess(rows[0], max(rows), "the arrow starts with its point")
        self.assertEqual(rows.index(max(rows)) < len(rows) / 2, True, "its widest row, the head, is in its upper half")
        self.assertEqual(rows[-1], min(rows[len(rows) // 2:]), "and it ends with its shaft")

    def test_the_side_files_name_the_slots(self):
        self.assertEqual(simfiles.texture_xml("colour"),
                         "<BitmapConfiguration><BitmapSlot>MTL_BITMAP_DECAL0</BitmapSlot></BitmapConfiguration>\n")
        self.assertIn("<BitmapSlot>MTL_BITMAP_METAL_ROUGH_AO</BitmapSlot><ForceNoAlpha>true</ForceNoAlpha>",
                      simfiles.texture_xml("comp"))


class Files(unittest.TestCase):
    def test_the_files_in_the_repository_are_what_the_tool_writes_now(self):
        self.assertEqual(make_model.main(["--check"]), 0, "run python tools/make_model.py")

    def test_every_file_a_file_names_is_written(self):
        tree = ET.fromstring(FILES[make_model.MODEL + "/exterior.xml"])
        lods = [lod.get("ModelFile") for lod in tree.find("LODS")]
        self.assertEqual(lods, ["Do328_LOD00.gltf", "Do328_LOD01.gltf"])
        self.assertIsNone(tree.find("LODS")[-1].get("minSize"), "the last level of detail is shown however small")
        self.assertIn("exterior = exterior.xml", FILES[make_model.MODEL + "/model.cfg"].decode())
        for lod in lods:
            document = json.loads(FILES[make_model.MODEL + "/" + lod])
            data = FILES[make_model.MODEL + "/" + document["buffers"][0]["uri"]]
            self.assertEqual(rules.problems(document, data), [])
            for image in document["images"]:
                self.assertEqual(image["uri"].split("/")[:2], ["..", "texture"])
                name = make_model.TEXTURE + "/" + image["uri"].split("/")[-1]
                self.assertIn(name, FILES)
                self.assertIn(name + ".xml", FILES)

    def test_the_tool_owns_its_two_folders_and_nothing_else_in_the_project(self):
        project = [name for name in FILES if name.startswith("project/")]
        self.assertTrue(all(name.startswith((make_model.MODEL + "/", make_model.TEXTURE + "/")) for name in project))
        self.assertEqual(make_model.MODEL, "project/PackageSources/SimObjects/Airplanes/Do328-110/common/model")
        self.assertEqual(sorted(name for name in FILES if name.startswith("docs/")),
                         ["docs/media/airframe_front.png", "docs/media/airframe_side.png",
                          "docs/media/airframe_top.png", "docs/media/placeholder_front.png",
                          "docs/media/placeholder_side.png",
                          "docs/media/placeholder_top.png"])

    def test_text_files_end_lines_with_lf(self):
        for name, content in FILES.items():
            if not name.endswith((".png", ".bin")):
                self.assertNotIn(b"\r", content, name)
                self.assertTrue(content.endswith(b"\n"), name)

    def test_check_names_what_is_out_of_date_missing_or_not_the_tools(self):
        with tempfile.TemporaryDirectory() as folder:
            root = pathlib.Path(folder)
            self.assertEqual(len(make_model.stale(FILES, root)), len(FILES), "nothing is written yet")
            make_model.write(FILES, root)
            self.assertEqual(make_model.stale(FILES, root), [])
            cfg = root / make_model.MODEL / "model.cfg"
            cfg.write_bytes(cfg.read_bytes() + b"; edited\n")
            (root / make_model.TEXTURE / "old.png").write_bytes(b"x")
            self.assertEqual(sorted(make_model.stale(FILES, root)),
                             [make_model.MODEL + "/model.cfg", make_model.TEXTURE + "/old.png"])

    def test_a_picture_packed_by_another_zlib_is_still_current(self):
        with tempfile.TemporaryDirectory() as folder:
            root = pathlib.Path(folder)
            make_model.write(FILES, root)
            name = "docs/media/placeholder_front.png"
            width, height, channels, pixels = png.read(FILES[name])
            raw = b"".join(b"\0" + pixels[at:at + width] for at in range(0, len(pixels), width))
            loose = FILES[name][:8]
            for kind, content in (b"IHDR", FILES[name][16:29]), (b"IDAT", zlib.compress(raw, 1)), (b"IEND", b""):
                loose += png.chunk(kind, content)
            (root / name).write_bytes(loose)
            self.assertNotEqual(loose, FILES[name])
            self.assertEqual(make_model.stale(FILES, root), [])
            make_model.write(FILES, root)
            self.assertEqual((root / name).read_bytes(), loose, "a current picture is not written again")


if __name__ == "__main__":
    unittest.main()
