"""The picture maker (tools/model/views.py): a model drawn from the side, from above and from the front has the
right size, shows its near side, and hides what is behind."""
import pathlib
import sys
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from model import views  # noqa: E402


def box(wide, high, long):
    """The twelve triangles of a box about the origin, facing outwards: wide along x, high along y, long along z."""
    x, y, z = wide / 2, high / 2, long / 2
    corners = [(sx * x, sy * y, sz * z) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    faces = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return [tuple(corners[number] for number in picked) for a, b, c, d in faces for picked in ((a, b, c), (a, c, d))]


class Pictures(unittest.TestCase):
    def test_each_view_has_the_size_of_what_it_shows(self):
        triangles = box(2, 1, 4)
        sizes = {name: views.picture(triangles, name, scale=10, margin=3) for name in views.VIEWS}
        self.assertEqual((sizes["side"].width, sizes["side"].height), (46, 16), "4 m long and 1 m high")
        self.assertEqual((sizes["top"].width, sizes["top"].height), (46, 26), "4 m long and 2 m wide")
        self.assertEqual((sizes["front"].width, sizes["front"].height), (26, 16), "2 m wide and 1 m high")

    def test_the_model_is_drawn_and_the_margin_is_left_white(self):
        canvas = views.picture(box(2, 1, 4), "side", scale=10, margin=3)
        self.assertEqual(canvas.at(0, 0), (255,))
        self.assertEqual(canvas.at(45, 15), (255,))
        self.assertLess(canvas.at(23, 8)[0], 255)
        self.assertLess(canvas.at(3, 3)[0], 255, "the box reaches its corner")
        self.assertEqual(canvas.at(2, 3), (255,))

    def test_light_falls_from_above(self):
        facing_the_sky = [((0, 0, 0), (0, 0, -1), (-1, 1, -0.5))]    # seen from the left, leaning back
        facing_the_ground = [((0, 0, 0), (0, 0, -1), (1, 1, -0.5))]  # leaning forward
        up = views.picture(facing_the_sky, "side", scale=20, margin=0)
        down = views.picture(facing_the_ground, "side", scale=20, margin=0)
        self.assertLess(down.at(10, 13)[0], up.at(10, 13)[0])
        self.assertLess(up.at(10, 13)[0], 255)

    def test_what_is_nearer_hides_what_is_farther_whatever_the_order(self):
        far = ((0, 0, 0), (0, 0, -2), (0, 2, 0))        # upright, facing the viewer on the left
        near = ((1, 0, 0), (1, 0, -2), (1.6, 2, 0))     # in front of it, leaning back: brighter
        one = views.picture([far, near], "side", scale=20, margin=0)
        other = views.picture([near, far], "side", scale=20, margin=0)
        self.assertEqual(bytes(one.pixels), bytes(other.pixels))
        alone = views.picture([near, ((1, 0, 0), (1, 0, 0), (1, 0, 0))], "side", scale=20, margin=0)
        self.assertEqual(one.at(5, 30), alone.at(5, 30))

    def test_a_triangle_seen_from_behind_is_not_drawn(self):
        back = [((0, 0, 0), (0, 2, 0), (0, 0, -2)), ((0, 0, 0), (0, 0, 0), (0, 0, 0))]
        self.assertEqual(set(views.picture(back, "side", scale=20, margin=2).pixels), {255})

    def test_the_nose_is_on_the_left_from_the_side_and_from_above(self):
        fin = [((0, 0, 3), (0, -1, 0), (0, 1, 0))]  # upright on the middle plane, its point at the nose
        side = views.picture(fin, "side", scale=10, margin=0)
        self.assertLess(side.at(2, 10)[0], 255, "the point at +Z is at the left edge, half way up")
        self.assertEqual(side.at(2, 2), (255,))
        self.assertLess(side.at(29, 2)[0], 255)
        wing = [((0, 0, 3), (1, 0, 0), (0, 0, 0))]  # lying flat, its point at the nose, its base out to the left
        top = views.picture(wing, "top", scale=10, margin=0)
        self.assertLess(top.at(29, 9)[0], 255, "the left wing (+X) is at the bottom of the picture")
        self.assertEqual(top.at(15, 9), (255,))
        self.assertLess(top.at(15, 1)[0], 255)

if __name__ == "__main__":
    unittest.main()
