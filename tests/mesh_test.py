"""The mesh helpers (tools/model/mesh.py, shapes.py): parts join and mirror, normals are smooth, of unit length and
point outwards, a lofted body is closed, and a wing has the span and the area it was asked for."""
import math
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from model import mesh, shapes  # noqa: E402

BODY = [(3.0, 0.0, 0.0, 0.0), (2.0, 0.0, 0.6, 0.5), (0.0, 0.1, 1.0, 0.8), (-2.0, 0.2, 0.5, 0.5), (-3.0, 0.3, 0.0, 0.0)]


def place(point):
    return tuple(round(value, 6) for value in point)


def open_edges(part):
    """The edges that do not have exactly one triangle on each side, corners told apart by where they are."""
    seen = {}
    for triangle in part.triangles:
        corners = [place(part.positions[number]) for number in triangle]
        for a, b in zip(corners, corners[1:] + corners[:1]):
            seen[(a, b)] = seen.get((a, b), 0) + 1
    return [edge for edge, count in seen.items() if count != 1 or seen.get((edge[1], edge[0])) != 1]


def volume(part):
    """The volume inside a closed part; positive when its triangles face outwards."""
    total = 0.0
    for a, b, c in part.triangles:
        p, q, r = part.positions[a], part.positions[b], part.positions[c]
        total += mesh.dot(p, mesh.cross(q, r)) / 6
    return total


def against_their_faces(part):
    """The vertices whose normal points away from the front of one of their triangles."""
    wrong = []
    for a, b, c in part.triangles:
        p, q, r = part.positions[a], part.positions[b], part.positions[c]
        face = mesh.cross(mesh.sub(q, p), mesh.sub(r, p))
        wrong += [number for number in (a, b, c) if mesh.dot(face, part.normals[number]) <= 0]
    return wrong


class Combining(unittest.TestCase):
    def setUp(self):
        self.flat = mesh.Mesh([(0, 0, 0), (1, 0, 0), (0, 0, -1)], uvs=[(0, 0), (0.25, 0), (0, 1)],
                              triangles=[(0, 1, 2)])

    def test_join_renumbers_the_triangles(self):
        both = mesh.join(self.flat, self.flat)
        self.assertEqual(len(both.positions), 6)
        self.assertEqual(both.triangles, [(0, 1, 2), (3, 4, 5)])

    def test_mirrored_changes_side_and_turns_the_triangles(self):
        other = mesh.mirrored(mesh.smooth(self.flat))
        self.assertEqual(other.positions[1], (-1.0, 0.0, 0.0))
        self.assertEqual(other.triangles, [(0, 2, 1)])
        self.assertEqual(other.normals[0], (0.0, 1.0, 0.0), "a face lying flat still faces up on the other side")
        self.assertEqual(other.uvs[1], (0.75, 0.0), "the picture is turned so that it reads from that side too")
        self.assertEqual(mesh.mirrored(self.flat, flip_u=False).uvs[1], (0.25, 0.0))

    def test_moved_and_mapped(self):
        self.assertEqual(mesh.moved(self.flat, (0, 2, 0)).positions[2], (0.0, 2.0, -1.0))
        self.assertEqual(mesh.mapped(self.flat, lambda p: (p[0], -p[2])).uvs, [(0.0, 0.0), (1.0, 0.0), (0.0, 1.0)])

    def test_bounds(self):
        self.assertEqual(self.flat.bounds(), ((0.0, 0.0, -1.0), (1.0, 0.0, 0.0)))

    def test_smooth_shares_a_normal_between_vertices_at_one_place(self):
        roof = mesh.Mesh([(0, 1, 0), (0, 1, -1), (1, 0, -1), (1, 0, 0), (0, 1, 0), (0, 1, -1), (-1, 0, -1), (-1, 0, 0)],
                         triangles=[(0, 3, 2), (0, 2, 1), (4, 5, 6), (4, 6, 7)])
        ridge = mesh.smooth(roof).normals
        self.assertEqual(place(ridge[0]), (0.0, 1.0, 0.0))
        self.assertEqual(place(ridge[0]), place(ridge[4]))
        self.assertAlmostEqual(ridge[3][0], math.sqrt(0.5))


class Body(unittest.TestCase):
    def setUp(self):
        self.body = mesh.both_sides(shapes.body(BODY, 8))

    def test_it_is_closed(self):
        self.assertEqual(open_edges(self.body), [])

    def test_its_normals_are_unit_length_and_point_outwards(self):
        for normal in self.body.normals:
            self.assertAlmostEqual(math.sqrt(mesh.dot(normal, normal)), 1.0, places=9)
        self.assertGreater(volume(self.body), 0)
        self.assertEqual(against_their_faces(self.body), [])
        widest = max(range(len(self.body.positions)), key=lambda number: self.body.positions[number][0])
        self.assertGreater(self.body.normals[widest][0], 0.9)

    def test_it_reaches_its_tips_and_its_widest_station(self):
        low, high = self.body.bounds()
        self.assertEqual((low[2], high[2]), (-3.0, 3.0))
        self.assertAlmostEqual(high[0], 1.0)
        self.assertAlmostEqual(low[0], -1.0)
        self.assertAlmostEqual(high[1], 0.9)

    def test_the_seam_between_the_halves_does_not_show(self):
        on_the_seam = [normal for point, normal in zip(self.body.positions, self.body.normals) if point[0] == 0]
        self.assertGreater(len(on_the_seam), 10)
        self.assertEqual({normal[0] for normal in on_the_seam}, {0.0})
        self.assertEqual(place(mesh.smooth(self.body).normals[0]), place(self.body.normals[0]),
                         "smoothing both halves together gives the same")

    def test_left_and_right_mirror(self):
        places = {place(point) for point in self.body.positions}
        self.assertEqual(places, {(-x + 0.0, y, z) for x, y, z in places})

    def test_a_loft_faces_ring_direction_cross_loft_direction(self):
        strip = mesh.smooth(shapes.loft([[(0, 0, 0), (0, 0, 1)], [(1, 0, 0), (1, 0, 1)]]))
        self.assertEqual(place(strip.normals[0]), (0.0, 1.0, 0.0))


class Wing(unittest.TestCase):
    def setUp(self):
        self.stations = [(0.0, 0.5, 1.0, 2.0), (5.0, 0.5, 1.0, 2.0), (10.0, 0.25, 1.2, 1.0)]
        self.wing = mesh.both_sides(shapes.wing(self.stations, 0.15, 6))

    def test_span_and_thickness(self):
        low, high = self.wing.bounds()
        self.assertEqual((low[0], high[0]), (-10.0, 10.0))
        self.assertAlmostEqual(high[2], 0.5)
        self.assertAlmostEqual(low[2], -1.5)
        self.assertAlmostEqual(high[1], 1.2 + 0.075, delta=0.005, msg="half the thickness above the raised tip")

    def test_it_is_closed_and_faces_outwards(self):
        self.assertEqual(open_edges(self.wing), [])
        self.assertGreater(volume(self.wing), 0)
        self.assertEqual(against_their_faces(self.wing), [])

    def test_the_area_of_a_planform(self):
        self.assertAlmostEqual(shapes.planform_area(self.stations), 2 * (5 * 2.0 + 5 * 1.5))

    def test_the_section_is_thickest_near_a_third_of_the_chord_and_closed_at_the_back(self):
        self.assertAlmostEqual(shapes.thickness(0.3, 0.12), 0.06, places=3)
        self.assertEqual(shapes.thickness(1.0, 0.12), 0.0)
        self.assertEqual(shapes.thickness(0.0, 0.12), 0.0)


class Fin(unittest.TestCase):
    def test_a_fin_is_closed_and_a_part_of_it_ends_at_the_shares_asked_for(self):
        stations = [(0.0, 0.0, 2.0), (3.0, -1.0, 1.0)]
        whole = mesh.both_sides(shapes.fin(stations, 0.12, 6))
        self.assertEqual(open_edges(whole), [])
        self.assertGreater(volume(whole), 0)
        self.assertEqual(against_their_faces(whole), [])
        back = mesh.both_sides(shapes.fin(stations, 0.12, 6, start=0.6))
        low, high = back.bounds()
        self.assertAlmostEqual(high[2], -1.2, msg="the front of the part is at 60 % of the chord at its base")
        self.assertAlmostEqual(low[2], -2.0)
        self.assertEqual(open_edges(back), [])
        front = mesh.both_sides(shapes.fin(stations, 0.12, 6, stop=0.6))
        self.assertAlmostEqual(volume(front) + volume(back), volume(whole), delta=0.05 * volume(whole))


if __name__ == "__main__":
    unittest.main()
