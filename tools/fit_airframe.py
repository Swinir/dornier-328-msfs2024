"""Fits data/airframe-shape.json to its photos: `python tools/fit_airframe.py` says how well the numbers in the
file agree with what was marked in the photos, and with --write moves them to the best agreement.

First the cameras and the named points are moved together until every point shows where it was marked, with the
sizes under "known" held. Then the body's curves are moved until its outline is the one in the photos. After
marking more points or adding a photo with a rough camera, run it with --write. It takes a minute or two.
"""
import json
import math
import statistics
import sys

from airframe import body, photo
from airframe.least import least, soft

ROW = ["left window 1", "left window 2", "left window 3", "left window 10", "left window 11"]
CABIN = (3.6, 12.6)  # behind the nose: the body has one section from here to there
# How far a curve may bend from one knot to the next (its third difference), in metres or powers.
FAIR = {"top": 0.006, "bottom": 0.004, "half width": 0.004, "wing fairing top": 0.015, "power above": 0.05}
# How far one turn moves a knot that no photo shows well: the wing hides most
# of its fairing, and the wheels much of theirs.
LOOSE = {"top": 0.04, "bottom": 0.04, "half width": 0.04, "gear fairing bottom": 0.04}


def turned(turn, by):
    """A camera's turn with a small turn (three angles) after it."""
    size = math.hypot(*by) or 1e-12
    x, y, z = (v / size for v in by)
    s, c = math.sin(size), 1 - math.cos(size)
    more = ((1 - c * (y * y + z * z), c * x * y - s * z, c * x * z + s * y),
            (c * x * y + s * z, 1 - c * (x * x + z * z), c * y * z - s * x),
            (c * x * z - s * y, c * y * z + s * x, 1 - c * (x * x + y * y)))
    return [[sum(row[k] * turn[k][j] for k in range(3)) for j in range(3)] for row in more]


def fit_cameras(data):
    """Moves the cameras and the points."""
    names, photos, known = list(data["points"]), list(data["photos"].values()), data["known"]
    free = [(name, axis) for name in names for axis in range(3) if axis or data["points"][name][0]]
    first = 7 * len(photos)

    def read(values):
        points = {name: list(data["points"][name]) for name in names}
        for (name, axis), by in zip(free, values[first:]):
            points[name][axis] += by
        shots = []
        for i, one in enumerate(photos):
            v, camera = values[7 * i:7 * i + 7], one["camera"]
            shots.append({**one, "camera": {"place": [a + 10 * b for a, b in zip(camera["place"], v[3:6])],
                                            "turn": turned(camera["turn"], v[:3]),
                                            "zoom": camera["zoom"] * math.exp(v[6])}})
        return points, shots

    def misses(values, most=2):
        points, shots = read(values)
        rows = [points[name] for name in ROW]
        middle = statistics.fmean(back for _, _, back in rows)
        sides = [point[0] for name, point in points.items() if " window " in name]
        found = [points["nose"][2] / 0.001, sum(up for _, up, _ in rows) / 0.005,
                 sum(up * (back - middle) for _, up, back in rows) / 0.005,
                 (points["fin top"][2] - points["nose"][2] - known["length"]) / 0.01,
                 (points["wing tip"][0] - known["half span"]) / 0.005,
                 (statistics.fmean(sides) - known["half width at the windows"]) / 0.004]
        found += [(side - known["half width at the windows"]) / 0.03 for side in sides]
        found += [by / 2 for by in values[first:]]
        for shot in shots:
            for name, at in shot["marks"].items():
                place = photo.seen(shot, body.point({"points": points}, name))
                found += [soft((a - b) / 2, most) for a, b in zip(place, at)]
        return found

    # Every miss counts in full at first: a camera that is only roughly right would else pass for a row of bad marks.
    rough = least(lambda values: misses(values, math.inf), [0.0] * (first + len(free)))
    points, shots = read(least(misses, rough))
    data["points"] = {name: [round(v, 3) for v in point] for name, point in points.items()}
    for one, shot in zip(photos, shots):
        camera = shot["camera"]
        one["camera"] = {"place": [round(v, 3) for v in camera["place"]],
                         "turn": [[round(v, 7) for v in row] for row in camera["turn"]],
                         "zoom": round(camera["zoom"], 1)}


def fit_body(data, turns=6):
    """Moves the knots of the body's curves, a few times over: the places where the outline touches move too."""
    curves = data["body"]["curves"]
    ends = {(name, i) for name in ("top", "bottom", "widest at", "half width") for i in (0, len(curves[name]) - 1)}
    free = [(name, i) for name in curves for i in range(len(curves[name])) if (name, i) not in ends]
    skin = [point for name, point in data["points"].items() if name.split()[0] in ("left", "right", "side", "front")]
    for _ in range(turns):
        now = body.Body(data)
        touch = []
        for one in data["photos"].values():
            pixels = one["camera"]["zoom"] / math.hypot(*one["camera"]["place"])  # for a metre
            found = [photo.nearest(one, at, now) for at in one["outline"]]
            touch += [(point, pixels / 2) for point in found if point]

        def misses(values):
            moved = {name: [list(knot) for knot in knots] for name, knots in curves.items()}
            for (name, i), by in zip(free, values):
                moved[name][i][1] += by
            shape = body.Body({"body": {**data["body"], "curves": moved}})
            found = [soft(shape.outside(point) * share, 1.5) for point, share in touch]
            found += [soft(shape.outside(point) / 0.012, 2) for point in skin]
            for (name, i), by in zip(free, values):
                still = name in ("top", "bottom", "half width") and CABIN[0] < curves[name][i][0] < CABIN[1]
                found.append(by / (0.012 if still else LOOSE.get(name, 0.01)))
            for name, knots in moved.items():
                for a, b, c, d in zip(knots, knots[1:], knots[2:], knots[3:]):
                    nose = 4 if b[0] < (4.2 if name == "half width" else 1.2) else 1
                    more = 10 if name == "top" and b[0] < 2.7 else nose  # the windscreen's lower and upper edge
                    found.append((d[1] - 3 * c[1] + 3 * b[1] - a[1]) / (FAIR.get(name, 0.02) * more))
            for name in ("top", "bottom", "half width"):
                cabin = [value for back, value in moved[name] if CABIN[0] < back < CABIN[1]]
                found += [(b - a) / 0.0015 for a, b in zip(cabin, cabin[1:])]
            return found

        for (name, i), by in zip(free, least(misses, [0.0] * len(free), 1e-4, 2)):
            curves[name][i][1] = round(curves[name][i][1] + by, 4)


def text(value, deep=0):
    """The file's text: a line for each point, curve and list of marks."""
    if not isinstance(value, dict) or deep > 3:
        return json.dumps(value, ensure_ascii=False)
    line = "\n" + " " * (deep + 1)
    lines = [line + json.dumps(key) + ": " + text(one, deep + 1) for key, one in value.items()]
    return "{" + ",".join(lines) + line[:-1] + "}"


def report(data):
    """How far the marks and outlines are off, a line for each photo."""
    shape = body.Body(data)
    for name, one in data["photos"].items():
        pixel = math.hypot(*one["camera"]["place"]) / one["camera"]["zoom"]
        marks = [math.dist(photo.seen(one, body.point(data, mark)), at) for mark, at in one["marks"].items()]
        gaps = [abs(gap) for gap in (photo.gap(one, at, shape) for at in one["outline"]) if gap is not None]
        print("photo %s: marks %.1f pixels off, outline %.1f cm (%.1f pixels)" % (
            name, statistics.median(marks), 100 * statistics.median(gaps), statistics.median(gaps) / pixel))


def main(arguments):
    data = json.loads(body.DATA.read_text(encoding="utf-8"))
    report(data)
    if arguments == ["--write"]:
        fit_cameras(data)
        fit_body(data)
        body.DATA.write_text(text(data) + "\n", encoding="utf-8", newline="\n")
        print("after the fit:")
        report(data)


if __name__ == "__main__":
    main(sys.argv[1:])
