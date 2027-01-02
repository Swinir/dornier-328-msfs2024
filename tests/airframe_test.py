"""The measured shape of the real aircraft (data/airframe-shape.json): the solved cameras put every point where it
was marked in the photos, the sizes agree with the data sheet, the body's outline is the one in the photos, and
its skin is closed. No photo is needed: the marks and outlines are in the file."""
import copy
import json
import math
import pathlib
import statistics
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tests"))
import datasheet  # noqa: E402
import fit_airframe  # noqa: E402
from airframe import body, least, photo  # noqa: E402
from blender.body import flats  # noqa: E402
from mesh_test import against_their_faces, open_edges, volume  # noqa: E402
from model import mesh  # noqa: E402

DATA = json.loads(body.DATA.read_text(encoding="utf-8"))
BODY = body.Body(DATA)
POINTS, PHOTOS = DATA["points"], DATA["photos"]


def point(name):
    return body.point(DATA, name)


def fairing_top(back):
    """The height where the gear fairing leaves the round body: down the side, to where it stands 2 cm off it."""
    s = BODY.section(back)
    for step in range(1, 900):
        turn = math.pi / 2 + step * math.pi / 1800
        far = BODY.radius(back, turn, s)
        if far - BODY.tube(s, turn) >= 0.02:
            return s["widest at"] + far * math.cos(turn)
    return None


class GearFairing(unittest.TestCase):
    def test_its_top_edge_is_as_low_as_in_the_photo(self):
        # a side photo of the real aircraft, measured with a camera solved from 15 points of it (issue 140): metres
        # below the middle of the cabin windows, which is the height 0, at metres behind the nose
        seen = {6.9: 0.95, 7.4: 0.89, 7.9: 0.85, 8.4: 0.85, 9.7: 0.85, 10.7: 0.87, 11.7: 0.93, 12.25: 0.98}
        for back, below in seen.items():
            self.assertAlmostEqual(-fairing_top(back), below, delta=0.05, msg="%s m behind the nose" % back)


class Cameras(unittest.TestCase):
    def test_every_point_shows_where_it_was_marked(self):
        for name, one in PHOTOS.items():
            misses = {mark: math.dist(photo.seen(one, point(mark)), at) for mark, at in one["marks"].items()}
            self.assertLess(statistics.median(misses.values()), 2.0, "photo %s, pixels" % name)
            worst = max(misses, key=misses.get)
            self.assertLess(misses[worst], 8.0, "photo %s, %s, pixels" % (name, worst))

    def test_a_line_of_sight_goes_back_through_the_point(self):
        for one in PHOTOS.values():
            start, way = photo.sight(one, photo.seen(one, point("nose")))
            along = mesh.dot(mesh.sub(point("nose"), start), way)
            self.assertLess(math.dist([a + along * b for a, b in zip(start, way)], point("nose")), 1e-4)

    def test_every_photo_says_where_it_is_from(self):
        for one in PHOTOS.values():
            self.assertTrue(one["page"].startswith("https://commons.wikimedia.org/wiki/File:"))


class Sizes(unittest.TestCase):
    def test_length_and_span_are_the_data_sheets(self):
        self.assertAlmostEqual(POINTS["fin top"][2] - POINTS["nose"][2], datasheet.get("geometry.length"), delta=0.01)
        self.assertAlmostEqual(POINTS["wing tip"][0], datasheet.get("geometry.wingspan") / 2, delta=0.03)

    def test_the_cabin_fits_inside_the_body(self):
        s = BODY.section(9.0)
        for outside, name in ((2 * s["half width"], "cabin.max_width"), (s["top"] - s["bottom"], "cabin.height")):
            self.assertGreater(outside - datasheet.get(name), 0.08, name)  # the walls on both sides
            self.assertLess(outside - datasheet.get(name), 0.75, name)     # and the floor and what is under it


class Shape(unittest.TestCase):
    def test_the_outline_is_the_one_in_the_photos(self):
        for name, one in PHOTOS.items():
            gaps = [photo.gap(one, at, BODY) for at in one["outline"][::3]]
            middle = statistics.median(abs(gap) for gap in gaps if gap is not None)
            pixel = math.dist(one["camera"]["place"], point("nose")) / one["camera"]["zoom"]  # metres
            self.assertLess(middle, max(0.04, 3 * pixel), "photo %s, metres" % name)

    def test_the_windows_lie_on_the_skin(self):
        for name in POINTS:
            if " window " in name:
                self.assertLess(abs(BODY.outside(POINTS[name])), 0.03, name)

    def test_a_curve_runs_through_its_knots_without_a_kink(self):
        for name, curve in BODY.curves.items():
            for back, value in DATA["body"]["curves"][name]:
                self.assertAlmostEqual(curve(back), value, places=6, msg=name)
        wave = body.Curve([(back, math.sin(back)) for back in range(11)], 10.0)
        before, after = ((wave(5 + side + 1e-3) - 2 * wave(5 + side) + wave(5 + side - 1e-3)) / 1e-6
                         for side in (-2e-3, 2e-3))
        self.assertAlmostEqual(before, after, delta=0.05)

    def test_the_skin_is_closed_smooth_and_faces_outwards(self):
        half = BODY.skin(along=80, around=36)
        self.assertGreaterEqual(min(x for x, _, _ in half.positions), 0.0)
        whole = mesh.both_sides(half)
        self.assertEqual(open_edges(whole), [])
        self.assertEqual(against_their_faces(whole), [])
        self.assertGreater(volume(whole), 0)
        low, high = whole.bounds()
        self.assertAlmostEqual(high[2] - low[2], BODY.length, places=6)


class Windscreen(unittest.TestCase):
    """The skin round the panes, which flats.py changes from the fitted shape (issue 161)."""

    @staticmethod
    def fitted(back, angle=None):
        return BODY.curves["widest at"](back) if angle is None else BODY.radius(back, angle)

    def skin(self, back, angle):
        return self.fitted(back, angle) + flats.drawn_in(back, angle, self.fitted)

    def test_the_nose_runs_smoothly_onto_the_front_panes(self):
        # lines along the body from the nose into the front pane: how much the slope changes from one 5 cm to the next
        for degrees in (0, 10, 20, 30):
            far = [self.skin(0.6 + 0.05 * i, math.radians(degrees)) for i in range(29)]
            slopes = [(b - a) / 0.05 for a, b in zip(far, far[1:])]
            for i, (a, b) in enumerate(zip(slopes, slopes[1:])):
                self.assertLess(abs(b - a), 0.1, "%d degrees, %.2f m behind the nose" % (degrees, 0.65 + 0.05 * i))

    def test_the_panes_are_flat(self):
        for flat in flats.FLATS:
            for across in (0.1, 0.5, 0.9):
                for up in (0.1, 0.5, 0.9):
                    x, y, z = flat.at(across, up)
                    height = z - self.fitted(-y)
                    self.assertAlmostEqual(self.skin(-y, math.atan2(x, height)), math.hypot(x, height), delta=0.002)

    def test_the_wiper_blade_lies_on_the_windscreen_all_through_its_sweep(self):
        # the right wiper, turned from where it is parked up to beside the middle post (issue 162)
        out, joint, tip = flats.parked_wiper()
        for sweep in (0, flats.SWEEP / 4, flats.SWEEP / 2, flats.SWEEP * 3 / 4, flats.SWEEP):
            turn = math.radians(-sweep)
            for share in (0.0, 0.25, 0.5, 0.75, 1.0):
                arm = [j + (t - j) * share - p for j, t, p in zip(joint, tip, flats.PIVOT)]
                side, along = mesh.cross(out, arm), mesh.dot(out, arm)
                x, y, z = (p + a * math.cos(turn) + s * math.sin(turn) + o * along * (1 - math.cos(turn))
                           - o * 0.019 for p, a, s, o in zip(flats.PIVOT, arm, side, out))  # the rubber's edge
                height = z - self.fitted(-y)
                angle = math.atan2(x, height)
                gap = math.hypot(x, height) - self.skin(-y, angle)
                where = "swept %d degrees, %.2f along the blade" % (sweep, share)
                self.assertLess(abs(gap), 0.008, where)
                if sweep:  # off its rest on the frame, on the pane
                    across, up, _ = flats.FLATS[0].ray(-y, self.fitted(-y), angle)
                    self.assertTrue(0 <= across <= 1 and 0 <= up <= 1, where)


class Fit(unittest.TestCase):
    def test_least_squares_finds_the_line_through_points(self):
        line = least.least(lambda v: [v[0] + v[1] * x - (3 + 2 * x) for x in range(5)], [0.0, 0.0])
        self.assertAlmostEqual(line[0], 3, places=5)
        self.assertAlmostEqual(line[1], 2, places=5)

    def test_a_far_miss_counts_less(self):
        self.assertEqual(least.soft(1.0, 2), 1.0)
        self.assertAlmostEqual(least.soft(-200.0, 2), -20.0)

    def test_the_cameras_are_at_their_best_and_a_moved_one_comes_back(self):
        moved = copy.deepcopy(DATA)
        moved["photos"]["010"]["camera"]["place"][0] += 0.5
        moved["photos"]["010"]["camera"]["zoom"] *= 1.02
        moved["points"]["wing tip"][1] += 0.1
        fit_airframe.fit_cameras(moved)
        for name in POINTS:
            self.assertLess(math.dist(moved["points"][name], POINTS[name]), 0.03, name)
        # Farther away with more zoom looks nearly the same, so what counts is where the points show.
        for name, one in moved["photos"].items():
            for mark in one["marks"]:
                shows = photo.seen(one, body.point(moved, mark))
                self.assertLess(math.dist(shows, photo.seen(PHOTOS[name], point(mark))), 3, (name, mark))

    def test_two_turns_take_out_most_of_a_dent(self):
        def gaps(data):
            shape = body.Body(data)
            return statistics.fmean(abs(photo.gap(one, at, shape)) for one in data["photos"].values()
                                    for at in one["outline"])
        dented = copy.deepcopy(DATA)
        dented["photos"] = {name: {**PHOTOS[name], "outline": PHOTOS[name]["outline"][::3]} for name in ("005", "013")}
        whole = gaps(dented)
        for knot in dented["body"]["curves"]["bottom"][6:18]:
            knot[1] += 0.1
        dent = gaps(dented) - whole
        self.assertGreater(dent, 0.01)
        fit_airframe.fit_body(dented, 2)
        self.assertLess(gaps(dented) - whole, dent / 2)

    def test_the_file_is_as_the_tool_writes_it(self):
        self.assertEqual(body.DATA.read_text(encoding="utf-8"), fit_airframe.text(DATA) + "\n")


if __name__ == "__main__":
    unittest.main()
