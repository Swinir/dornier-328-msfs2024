"""The paint sheets: a painter's picture stands on the aircraft as drawn, never as its mirror image."""
import pathlib
import sys
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "tools"))
from blender import paint  # noqa: E402


def turning(a, b, c):
    """Positive where the way from a over b to c goes anticlockwise."""
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])


class WingSheetTest(unittest.TestCase):
    def test_no_face_of_either_wing_is_mirrored(self):
        for side in (-1, 1):
            # three places of one wing, metres: x to the right, y forward
            corners = [(side * 2.0, -9.0, 1.5), (side * 6.0, -9.0, 1.5), (side * 2.0, -8.0, 1.5)]
            seen_from_above = turning(*corners)
            for zone, outside in (("top", seen_from_above), ("bottom", -seen_from_above)):
                with self.subTest(side=side, zone=zone):
                    sheet = [paint.wing(point, zone) for point in corners]
                    self.assertGreater(turning(*sheet) * outside, 0)

    def test_each_face_keeps_its_box(self):
        for side, wing in ((-1, "left"), (1, "right")):
            for zone in ("top", "bottom"):
                left, bottom, width, height = paint.ZONES["wing %s %s" % (wing, zone)]
                for out in (0.01, 10.49):
                    u, v = paint.wing((side * out, -9.0, 1.5), zone)
                    with self.subTest(wing=wing, zone=zone, out=out):
                        self.assertTrue(left <= u * paint.WINGS <= left + width)
                        self.assertTrue(bottom <= v * paint.WINGS <= bottom + height)


if __name__ == "__main__":
    unittest.main()
