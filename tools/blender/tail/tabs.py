"""Tabs on the rear edge of a control surface, and the hollow each one turns in."""
from blender.tail.hinged import line


def tab_cove(shell, hinge, spots):
    """The hollow in the parent surface ahead of a tab's nose."""
    aft = (*hinge.aft, 0.0)
    for pair in zip(spots, spots[1:]):
        for side in (1, -1):
            coves = [hinge.cove(spot, side) for spot in pair]
            shell.patch([[cove[0], (*cove[3][:2], cove[0][2] * 0.6), cove[3]] for cove in coves], aft, side=side)


def tab(shell, hinge, rows, parts=3):
    """A tab with a round nose: `rows` are (place on its hinge, rear edge)."""
    aft = (*hinge.aft, 0.0)
    for i in range(len(rows) - 1):
        for side in (1, -1):
            shell.patch([hinge.nose(spot, side) for spot, _ in rows[i:i + 2]], hinge.outward, side=side)
            shell.patch([line(hinge.half, spot, rear, parts, side) for spot, rear in rows[i:i + 2]], (0, 0, side))
        shell.patch([[(*rear, up * hinge.half(*rear)) for up in (1, -1)] for _, rear in rows[i:i + 2]], aft)
    for (spot, rear), facing in ((rows[0], -1), (rows[-1], 1)):
        shell.bridge(hinge.nose(spot, 1) + line(hinge.half, spot, rear, parts, 1)[1:], (0, facing, 0))
