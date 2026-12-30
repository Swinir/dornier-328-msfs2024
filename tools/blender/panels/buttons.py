"""Square lit push buttons, keys, warning lights and small displays."""
from blender.panels import paints
from blender.panels.solids import block, flat, level, loft, rect, ring, shrunk

STROKE = 0.0018     # how far a button goes in
HIGH = 0.0046       # its face over the panel


def outline(width, height, line=0.0005):
    """The thin white square painted round a button."""
    outer, inside = rect(width, height, 0.0014), rect(width - 2 * line, height - 2 * line, 0.0010)
    return ring(outer, inside, 0.0, 0.0002, paints.WHITE)


def well(size=0.0190, high=0.0020):
    """The frame a square button sits in."""
    outer, inside = rect(size, size, 0.0012), rect(size - 0.0024, size - 0.0024, 0.0006)
    return ring(outer, inside, 0.0, high, paints.KNOB, 0.0005) + flat(rect(size - 0.0020, size - 0.0020), 0.0002,
                                                                      paints.KNOB)


def cap(size=0.0190, high=HIGH):
    """The button itself: a dark translucent face in a frame. Its legends lie on z = `high`."""
    wide = size - 0.0032
    body = block(wide, wide, 0.0006, high - 0.0004, paints.KNOB, 0.0006, 0.0006)
    face = rect(wide - 0.0024, wide - 0.0024)               # sloped edges only: its foot is hidden in the frame
    return body + loft([level(face, high - 0.0004), level(shrunk(face, 0.0003), high)], paints.LENS)


def key(width=0.0085, height=0.0070, high=0.0040, paint=paints.KNOB, radius=0.0008):
    """A key of a keyboard or a screen's edge."""
    return block(width, height, 0.0, high, paint, min(0.0008, width * 0.25), min(radius, width * 0.4))


def round_key(size=0.0084, high=0.0040):
    """The round key of the FMS's number pad."""
    return block(size, size, 0.0, high, paints.KNOB, 0.0008, size * 0.42)


def light(width, height, rim=paints.KNOB):
    """A warning light that is not pressed: a frame and a dark lens."""
    outer, inside = rect(width, height, 0.0010), rect(width - 0.0022, height - 0.0022, 0.0005)
    return (ring(outer, inside, 0.0, 0.0024, rim, 0.0005)
            + flat(rect(width - 0.0020, height - 0.0020), 0.0014, paints.LENS))


def display(width, height, rim=paints.KNOB):
    """The frame round a small display."""
    outer, inside = rect(width + 0.0050, height + 0.0050, 0.0014), rect(width, height, 0.0006)
    return ring(outer, inside, 0.0, 0.0030, rim, 0.0006)
