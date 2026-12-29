"""The two windscreen wipers, parked along the lower edge of the front panes (photos 005, 009, 015).

Pivot, joint and tip were measured through the solved cameras of those photos. How far they sweep is an estimate: up to
beside the middle post."""
from mathutils import Vector

from blender import kit
from blender.body import flats, surface
from blender.body.shapes import Pieces, frame

PIVOT, JOINT, TIP = (0.490, -1.400, 0.015), (0.555, -1.565, 0.080), (0.815, -1.935, 0.088)
SWEEP = 62.0  # degrees


def _wiper(side, into):
    letter = "L" if side < 0 else "R"
    foot, _ = surface.onto((side * PIVOT[0], *PIVOT[1:]))
    corners = [Vector((side * x, y, z)) for x, y, z in flats.FRONT_PANE]
    out = (corners[1] - corners[0]).cross(corners[3] - corners[0]).normalized()
    out = out if out.y > 0 else -out
    head = foot + out * 0.030

    def level(place):
        near = Vector((side * place[0], *place[1:]))
        return near + out * (head - near).dot(out)  # in the plane the wiper turns in
    joint, tip = level(JOINT), level(TIP)
    base = Pieces()
    base.turned([(0.021, -0.012), (0.021, 0.003), (0.014, 0.007), (0.009, 0.010), (0.009, 0.026), (0.0, 0.026)], foot,
                out, "BLACK", 16)
    base.made("BODY_WIPER_BASE_" + letter, into, detail=1)
    arm = Pieces()
    way = (joint - head).normalized()
    arm.turned([(0.0, -0.006), (0.017, -0.006), (0.017, 0.006), (0.011, 0.011), (0.0, 0.011)], head, out, "BLACK", 16)
    arm.tube([head - way * 0.012, head + way * 0.05, joint], [0.013, 0.012, 0.006], "BLACK", flat=0.55, up=out)
    middle = joint.lerp(tip, 0.42)
    arm.tube([joint - way * 0.004, middle], 0.0055, "BLACK", flat=0.7, up=out)
    arm.box(middle, (0.020, 0.034, 0.016), "BLACK", frame(tip - joint, out))
    arm.tube([joint.lerp(tip, 0.02) - out * 0.007, tip - out * 0.007], 0.0045, "BLACK", sides=6, up=out)
    blade = [joint.lerp(tip, share) for share in (0.02, 1.0)]
    arm.plate([blade[0] - out * 0.008, blade[1] - out * 0.008, blade[1] - out * 0.019, blade[0] - out * 0.019],
              frame(tip - joint, out).col[0] * 0.003, "RUBBER")
    thing = arm.made("BODY_WIPER_" + letter, into, at=head, bevel=0.0008)
    thing["detail"] = 1
    turn = -SWEEP * side  # from the outer corner over the glass to the middle post
    kit.moves(thing, "WIPER_" + letter, [(0, {}), (50, {"turn": (tuple(out), turn / 2)}),
                                         (100, {"turn": (tuple(out), turn)})])


def build(into):
    for side in (-1, 1):
        _wiper(side, into)
