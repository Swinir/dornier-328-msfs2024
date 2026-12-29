"""The glTF writer (tools/model/gltf.py) keeps the format's rules, writes only what the sim's own models hold,
and what it writes reads back the same through tools/model/reader.py."""
import json
import math
import pathlib
import struct
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from model import gltf, mesh, reader, rules, shapes  # noqa: E402

# Every key the glTF files of the SDK's own sample aircraft hold (290 files, surveyed 2026-12-29), as paths; [] is
# "each item of the list". The names of vertex attributes and of extensions are listed apart. Material extensions
# are left out: the writer has no business writing one without an issue that says so.
SEEN_IN_THE_SAMPLE = set("""
asset asset.version asset.generator asset.extensions asset.extensions.ASOBO_normal_map_convention
asset.extensions.ASOBO_normal_map_convention.tangent_space_convention
extensionsUsed scene scenes scenes[].nodes scenes[].extensions scenes[].extensions.ASOBO_unique_id
scenes[].extensions.ASOBO_unique_id.id
nodes nodes[].name nodes[].children nodes[].mesh nodes[].skin nodes[].translation nodes[].rotation nodes[].scale
nodes[].extensions nodes[].extensions.ASOBO_unique_id nodes[].extensions.ASOBO_unique_id.id
meshes meshes[].name meshes[].primitives meshes[].primitives[].attributes meshes[].primitives[].indices
meshes[].primitives[].material meshes[].primitives[].mode
accessors accessors[].bufferView accessors[].byteOffset accessors[].componentType accessors[].count
accessors[].max accessors[].min accessors[].name accessors[].type
bufferViews bufferViews[].buffer bufferViews[].byteLength bufferViews[].byteOffset bufferViews[].byteStride
bufferViews[].name buffers buffers[].byteLength buffers[].uri
materials materials[].name materials[].alphaCutoff materials[].alphaMode materials[].doubleSided
materials[].emissiveFactor materials[].emissiveTexture materials[].emissiveTexture.index materials[].extras
materials[].normalTexture materials[].normalTexture.index materials[].normalTexture.scale
materials[].occlusionTexture materials[].occlusionTexture.index materials[].pbrMetallicRoughness
materials[].pbrMetallicRoughness.baseColorFactor materials[].pbrMetallicRoughness.baseColorTexture
materials[].pbrMetallicRoughness.baseColorTexture.index materials[].pbrMetallicRoughness.metallicFactor
materials[].pbrMetallicRoughness.metallicRoughnessTexture
materials[].pbrMetallicRoughness.metallicRoughnessTexture.index materials[].pbrMetallicRoughness.roughnessFactor
textures textures[].name textures[].source images images[].uri
animations animations[].name animations[].channels animations[].channels[].sampler animations[].channels[].target
animations[].channels[].target.node animations[].channels[].target.path animations[].samplers
animations[].samplers[].input animations[].samplers[].interpolation animations[].samplers[].output
skins skins[].inverseBindMatrices skins[].joints skins[].name skins[].skeleton
""".split())
ATTRIBUTES_SEEN = {"POSITION", "NORMAL", "TEXCOORD_0", "TEXCOORD_1", "COLOR_0", "JOINTS_0", "WEIGHTS_0"}
EXTENSIONS_ALWAYS_THERE = ["ASOBO_normal_map_convention", "ASOBO_unique_id"]  # in every one of the 290 files
EXTENSIONS_SEEN = set(EXTENSIONS_ALWAYS_THERE + """
ASOBO_extra_occlusion ASOBO_material_UV_options ASOBO_material_anisotropic_v2 ASOBO_material_clear_coat_v2
ASOBO_material_detail_map ASOBO_material_draw_order ASOBO_material_emissive ASOBO_material_environment_occluder
ASOBO_material_flip_back_face ASOBO_material_geometry_decal ASOBO_material_glass_v2 ASOBO_material_invisible
ASOBO_material_rain_options ASOBO_material_shadow_options ASOBO_material_windshield_v3 ASOBO_occlusion_strength
ASOBO_property_animation ASOBO_sky_portal ASOBO_tags
""".split())


def key_paths(value, path=""):
    """Every key in a glTF document as a path; vertex attribute names are not keys of the format."""
    found = set()
    if isinstance(value, dict):
        for key, inner in value.items():
            if path.endswith(".attributes"):
                continue
            here = (path + "." + key).lstrip(".")
            found |= {here} | key_paths(inner, here)
    elif isinstance(value, list):
        for inner in value:
            found |= key_paths(inner, path + "[]")
    return found


def sample_model(limit=gltf.LIMIT):
    """A body with a wing on a turning helper node, one material with two textures, one animation."""
    wing = gltf.Node("WING", mesh.both_sides(mesh.mapped(shapes.wing([(0, 0.5, 0, 1.0), (3, 0.5, 0, 1.0)], 0.12, 4),
                                                         lambda p: (0.5 - p[0] / 8, 0.5 - p[2] / 2))))
    pivot = gltf.Node("WING_PIVOT", children=[wing], translation=(0.0, 1.0, -0.5), rotation=(0.0, 0.0, 0.0, 1.0))
    body = gltf.Node("BODY", mesh.both_sides(shapes.body([(2, 0, 0, 0), (1, 0, 0.5, 0.5), (-2, 0, 0.5, 0.5),
                                                          (-3, 0, 0, 0)], 6)))
    root = gltf.Node("ROOT", children=[body, pivot])
    material = gltf.Material("Paint", "../texture/Paint_albd.png", "../texture/Paint_comp.png")
    turn = gltf.Animation("wing_turn_key", "WING_PIVOT", [0.0, 1 / 30, 2 / 30],
                          [gltf.turn((0, 1, 0), -30), gltf.turn((0, 1, 0), 0), gltf.turn((0, 1, 0), 30)])
    return gltf.build(root, material, [turn], "sample.bin", limit)


class Rules(unittest.TestCase):
    def setUp(self):
        self.document, self.data = sample_model()

    def test_the_sample_model_keeps_the_rules(self):
        self.assertEqual(rules.problems(self.document, self.data), [])

    def test_each_broken_rule_is_named(self):
        def broken(change, data=None):
            document = json.loads(json.dumps(self.document))
            change(document)
            return " ".join(rules.problems(document, self.data if data is None else data))
        self.assertIn("buffer 0 says", broken(lambda d: None, self.data + b"\0"))
        self.assertIn("past the end of its buffer", broken(lambda d: d["bufferViews"][0].update(byteLength=10 ** 6)))
        self.assertIn("not aligned", broken(lambda d: d["accessors"][1].update(byteOffset=2)))
        self.assertIn("past the end of its view", broken(lambda d: d["accessors"][1].update(count=10 ** 6)))
        self.assertIn("min and max do not match", broken(lambda d: d["accessors"][1].update(max=[9.0, 9.0, 9.0])))
        self.assertIn("no min and max", broken(lambda d: [d["accessors"][1].pop(key) for key in ("min", "max")]))
        self.assertIn("names accessor 999", broken(lambda d: d["meshes"][0]["primitives"][0].update(indices=999)))
        self.assertIn("names material 5", broken(lambda d: d["meshes"][0]["primitives"][0].update(material=5)))
        self.assertIn("names node 77", broken(lambda d: d["scenes"][0].update(nodes=[77])))
        self.assertIn("names texture 9", broken(lambda d: d["materials"][0]["occlusionTexture"].update(index=9)))
        self.assertIn("names image 4", broken(lambda d: d["textures"][0].update(source=4)))
        self.assertIn("ASOBO_unique_id", broken(lambda d: d["nodes"][1].pop("extensions")))
        self.assertIn("more than once",
                      broken(lambda d: d["nodes"][1]["extensions"]["ASOBO_unique_id"].update(id="ROOT")))
        self.assertIn("extensionsUsed", broken(lambda d: d["extensionsUsed"].pop()))
        self.assertIn("two parents", broken(lambda d: d["nodes"][2].update(children=[1])))

    def test_an_index_past_the_vertices_is_named(self):
        view = self.document["bufferViews"][self.document["accessors"][0]["bufferView"]]
        data = bytearray(self.data)
        struct.pack_into("<H", data, view.get("byteOffset", 0), 60000)
        self.assertIn("index 60000", " ".join(rules.problems(self.document, bytes(data))))

    def test_buffer_views_start_on_four_bytes_and_fill_the_buffer(self):
        end = 0
        for view in self.document["bufferViews"]:
            self.assertEqual(view.get("byteOffset", 0) % 4, 0)
            self.assertGreaterEqual(view.get("byteOffset", 0), end, "views do not overlap")
            end = view.get("byteOffset", 0) + view["byteLength"]
        self.assertEqual(len(self.data) % 4, 0)
        self.assertEqual(self.document["buffers"], [{"uri": "sample.bin", "byteLength": len(self.data)}])
        self.assertLess(len(self.data) - end, 4)

    def test_accessor_bounds_are_those_of_the_data(self):
        for number, accessor in enumerate(self.document["accessors"]):
            if "min" in accessor:
                rows = reader.rows(self.document, self.data, number)
                self.assertEqual(accessor["min"], [min(row[at] for row in rows) for at in range(len(rows[0]))])
                self.assertEqual(accessor["max"], [max(row[at] for row in rows) for at in range(len(rows[0]))])

    def test_indices_are_16_bit_floats_32_bit_and_there_are_no_tangents(self):
        for part in self.document["meshes"]:
            for primitive in part["primitives"]:
                self.assertEqual(set(primitive["attributes"]), {"POSITION", "NORMAL", "TEXCOORD_0"})
                self.assertEqual(self.document["accessors"][primitive["indices"]]["componentType"], 5123)
                self.assertEqual(primitive["mode"], 4)
                for accessor in primitive["attributes"].values():
                    self.assertEqual(self.document["accessors"][accessor]["componentType"], 5126)


class TheSimsForm(unittest.TestCase):
    def setUp(self):
        self.document, self.data = sample_model()

    def test_it_writes_no_key_the_sample_does_not_hold(self):
        self.assertEqual(sorted(key_paths(self.document) - SEEN_IN_THE_SAMPLE), [])
        for part in self.document["meshes"]:
            for primitive in part["primitives"]:
                self.assertLessEqual(set(primitive["attributes"]), ATTRIBUTES_SEEN)

    def test_the_two_extensions_are_there_and_no_other(self):
        self.assertLessEqual(rules.extensions(self.document), EXTENSIONS_SEEN)
        self.assertEqual(self.document["extensionsUsed"], EXTENSIONS_ALWAYS_THERE)
        self.assertNotIn("extensionsRequired", self.document)
        self.assertEqual(self.document["asset"]["extensions"],
                         {"ASOBO_normal_map_convention": {"tangent_space_convention": "DirectX"}})
        for node in self.document["nodes"]:
            self.assertEqual(node["extensions"], {"ASOBO_unique_id": {"id": node["name"]}})

    def test_one_texture_serves_roughness_metal_and_occlusion(self):
        material = self.document["materials"][0]
        self.assertEqual(material, {"pbrMetallicRoughness": {"baseColorTexture": {"index": 0},
                                                             "metallicRoughnessTexture": {"index": 1}},
                                    "occlusionTexture": {"index": 1}, "name": "Paint"})
        self.assertEqual(self.document["textures"], [{"source": 0, "name": "Paint_albd"},
                                                     {"source": 1, "name": "Paint_comp"}])
        self.assertEqual(self.document["images"], [{"uri": "../texture/Paint_albd.png"},
                                                   {"uri": "../texture/Paint_comp.png"}])

    def test_a_material_without_the_second_texture_has_factors(self):
        document, _ = gltf.build(gltf.Node("ROOT", shapes.body([(1, 0, 0, 0), (0, 0, 1, 1), (-1, 0, 0, 0)], 3)),
                                 gltf.Material("Plain", "Plain_albd.png", roughness=0.5))
        self.assertEqual(document["materials"][0]["pbrMetallicRoughness"],
                         {"baseColorTexture": {"index": 0}, "metallicFactor": 0.0, "roughnessFactor": 0.5})
        self.assertNotIn("animations", document)
        self.assertEqual(rules.problems(document, _), [])

    def test_the_animation_is_named_and_runs_from_the_first_key_to_the_last(self):
        (animation,) = self.document["animations"]
        self.assertEqual(animation["name"], "wing_turn_key")
        self.assertEqual(animation["samplers"], [{"input": animation["samplers"][0]["input"],
                                                  "interpolation": "LINEAR",
                                                  "output": animation["samplers"][0]["output"]}])
        target = animation["channels"][0]["target"]
        self.assertEqual((self.document["nodes"][target["node"]]["name"], target["path"]), ("WING_PIVOT", "rotation"))
        times = reader.rows(self.document, self.data, animation["samplers"][0]["input"])
        self.assertEqual(times[0], (0.0,))
        self.assertAlmostEqual(times[-1][0], 2 / 30)
        keys = reader.rows(self.document, self.data, animation["samplers"][0]["output"])
        self.assertAlmostEqual(keys[0][1], -math.sin(math.radians(15)))
        self.assertAlmostEqual(keys[2][1], math.sin(math.radians(15)))

    def test_the_last_bits_of_a_calculation_do_not_reach_the_file(self):
        # sums come out with different last bits on different machines: 0 on one, 1.9e-30 on the next
        flat = mesh.Mesh([(0, 0, 0), (1.00000004, 0, 0), (0, 0, -1)], [(1.8784356467948044e-30, 1.0, -0.0)] * 3,
                         triangles=[(0, 1, 2)])
        node = gltf.Node("FLAT", flat, translation=(0.1 + 0.2, 0, 0), rotation=gltf.turn((0, 1, 0), 1e-12))
        document, data = gltf.build(node, gltf.Material("Paint", "Paint_albd.png"))
        part = reader.parts(document, data)["FLAT"]
        self.assertEqual(part.normals, [(0.0, 1.0, 0.0)] * 3)
        self.assertEqual(part.positions[1], (1.0, 0.0, 0.0))
        self.assertNotIn("-0.0", str(part.normals), "no minus zero either")
        self.assertEqual(document["nodes"][0]["translation"], [0.3, 0.0, 0.0])
        self.assertEqual(document["nodes"][0]["rotation"], [0.0, 0.0, 0.0, 1.0])

    def test_two_nodes_of_one_name_are_refused(self):
        with self.assertRaises(ValueError):
            gltf.build(gltf.Node("A", children=[gltf.Node("A")]), gltf.Material("Paint", "Paint_albd.png"))

    def test_the_same_model_is_written_byte_for_byte_the_same(self):
        again, data = sample_model()
        self.assertEqual(gltf.text(again), gltf.text(self.document))
        self.assertEqual(data, self.data)
        self.assertTrue(gltf.text(again).endswith("}\n"))
        self.assertNotIn("\r", gltf.text(again))


class ReadingBack(unittest.TestCase):
    def test_what_is_written_reads_back_the_same(self):
        document, data = sample_model()
        document = json.loads(gltf.text(document))
        parts = reader.parts(document, data)
        self.assertEqual(sorted(parts), ["BODY", "WING"])
        wing = mesh.both_sides(shapes.wing([(0, 0.5, 0, 1.0), (3, 0.5, 0, 1.0)], 0.12, 4))
        stored = [struct.unpack("<3f", struct.pack("<3f", *gltf.rounded(point))) for point in wing.positions]
        self.assertEqual(parts["WING"].positions, stored, "as written: at six decimals, in 32 bits")
        self.assertEqual(parts["WING"].triangles, wing.triangles)
        self.assertEqual(len(parts["WING"].normals), len(wing.normals))
        self.assertEqual(len(parts["WING"].uvs), len(wing.uvs))

    def test_triangles_in_the_world_follow_their_nodes(self):
        document, data = sample_model()
        heights = [corner[1] for triangle in reader.triangles(document, data, ["WING"]) for corner in triangle]
        self.assertAlmostEqual(max(heights), 1.06, delta=0.01, msg="the helper node lifts the wing by 1 m")
        turned = reader.triangles(document, data, ["WING"], {"WING_PIVOT": gltf.turn((0, 1, 0), 90)})
        self.assertAlmostEqual(max(corner[2] for triangle in turned for corner in triangle), 2.5, places=4,
                               msg="a quarter turn about the upright axis brings the right tip to the front")


class Splitting(unittest.TestCase):
    def test_a_part_with_too_many_vertices_becomes_several_primitives(self):
        document, data = sample_model(limit=40)
        self.assertEqual(rules.problems(document, data), [])
        counts = [document["accessors"][primitive["attributes"]["POSITION"]]["count"]
                  for part in document["meshes"] for primitive in part["primitives"]]
        self.assertGreater(len(counts), 2)
        self.assertLessEqual(max(counts), 40)
        whole, _ = sample_model()
        before = reader.triangles(*sample_model())
        self.assertEqual(sorted(reader.triangles(document, data)), sorted(before))
        self.assertEqual(len(whole["meshes"]), len(document["meshes"]))

    def test_a_grid_of_ninety_thousand_vertices_is_split_under_the_16_bit_limit(self):
        side = 300
        grid = mesh.Mesh([(x, 0, -z) for z in range(side) for x in range(side)],
                         triangles=[corners for z in range(side - 1) for x in range(side - 1)
                                    for corners in ((z * side + x, z * side + x + 1, (z + 1) * side + x + 1),
                                                    (z * side + x, (z + 1) * side + x + 1, (z + 1) * side + x))])
        document, data = gltf.build(gltf.Node("GRID", grid), gltf.Material("Paint", "Paint_albd.png"))
        self.assertEqual(rules.problems(document, data), [])
        counts = [document["accessors"][primitive["attributes"]["POSITION"]]["count"]
                  for primitive in document["meshes"][0]["primitives"]]
        self.assertEqual(len(counts), 2)
        self.assertLessEqual(max(counts), 65535)
        self.assertEqual(len(reader.triangles(document, data)), len(grid.triangles))


if __name__ == "__main__":
    unittest.main()
