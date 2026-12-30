"""Places on the livery sheet for the small painted things that stand on the tail. Seen from the fin's side their front
and upper faces would be a line on the sheet, so each thing gets flat views of its own in the zone "small parts"."""
from mathutils import Vector

from blender import paint

GAP = 0.03  # metres between two views, so that far levels of the texture do not mix them


class Views:
    """The zone of the small parts, filled row by row."""

    def __init__(self):
        self.across, self.up, self.high = 0.0, 0.0, 0.0

    def _room(self, wide, high):
        """The lower left corner of a free place."""
        if self.across + wide > paint.ZONES["small parts"][2]:
            self.across, self.up, self.high = 0.0, self.up + self.high + GAP, 0.0
        corner = self.across, self.up
        self.across, self.high = self.across + wide + GAP, max(self.high, high)
        return corner

    def places(self, points, faces):
        """A pair for each corner of each face. Faces that look mostly the same way share one view in true size."""
        groups, places = {}, {}
        for number, face in enumerate(faces):
            normal = sum(((Vector(points[b]) - Vector(points[a])).cross(Vector(points[c]) - Vector(points[a]))
                          for a, b, c in ((face[0], b, c) for b, c in zip(face[1:], face[2:]))), Vector())
            axis = max(range(3), key=lambda i: abs(normal[i]))
            groups.setdefault((axis, normal[axis] > 0), []).append(number)
        for (axis, _), numbers in sorted(groups.items()):
            one, other = ((1, 2), (1, 0), (0, 2))[axis]
            flat = {i: (points[i][one], points[i][other]) for number in numbers for i in faces[number]}
            low = [min(place[k] for place in flat.values()) for k in (0, 1)]
            wide, high = (max(place[k] for place in flat.values()) - low[k] for k in (0, 1))
            left, bottom = self._room(wide, high)
            for number in numbers:
                places[number] = [paint.flat("small parts", left + flat[i][0] - low[0], bottom + flat[i][1] - low[1])
                                  for i in faces[number]]
        return [place for number in range(len(faces)) for place in places[number]]
