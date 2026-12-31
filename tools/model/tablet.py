"""The simulator's own tablet on the captain's holder: the node that carries it, in the base model, and its section
of attached_objects.cfg. tools/blender/cockpit/tablet.py builds the holder at the same place.

The documentation's page "Adding an EFB" gives the section, but its folder lacks the size at the end: with that name the
simulator dropped the whole aircraft (seen on 2026-12-31). It does not say which way the tablet's model looks, nor where
its origin is. Taken here, as for a gauge in a panel, and not seen in the sim: at rest it stands upright, its glass looks
towards the tail and its origin is in the middle. TURN and MOVE correct that without a new model."""
import math

import datasheet
import package_values
from blender.cockpit.places import EYE, TABLET

NODE = "ATTACH_POINT_EFB"
FILE = r"SimAttachments\Instruments\Asobo_Tablet_Generic_8_3\model\TABLET_Generic_8_3.xml"
MOVE = (0, 0, 0)        # attach_offset
TURN = (0, 0, 0)        # attach_pbh: pitch, bank, heading
WINDOWS = 0.257         # the row of windows, from which places.py counts heights, above the model's origin


def unit(way):
    length = math.hypot(*way)
    return tuple(part / length for part in way)


def cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def sim(way):
    """A direction with x to the right, y forward and z up in the sim's axes: +X left, +Y up, +Z forward."""
    return (-way[0], way[2], way[1])


def turned():
    """The node's rotation as glTF has it (x, y, z, w): from its rest, with the glass towards the tail, to the eye."""
    out = unit(tuple(e - t for e, t in zip(EYE, TABLET)))
    right = unit(cross((0, 0, 1), out))
    ways = [sim(tuple(-part for part in right)), sim(cross(out, right)), sim(tuple(-part for part in out))]
    (xx, xy, xz), (yx, yy, yz), (zx, zy, zz) = ways         # what the node's X, Y and Z become
    w = math.sqrt(1 + xx + yy + zz) / 2
    return (yz - zy) / (4 * w), (zx - xz) / (4 * w), (xy - yx) / (4 * w), w


def place():
    """Where the node stands, from the model's origin."""
    behind = package_values.mac(datasheet.get, package_values.ORIGIN) - package_values.nose(datasheet.get)
    return sim((TABLET[0], TABLET[1] + behind, TABLET[2] + WINDOWS))


def section(number):
    """Its section of attached_objects.cfg. The base has no level of detail to speak of, so any size will do."""
    return ["", "[SIM_ATTACHMENT.%d]" % number, 'alias = "Tablet"', 'attachment = "%s"' % FILE,
            'attach_to_model = "interior"', "attach_to_model_minsize = 0", 'attach_to_node = "%s"' % NODE,
            "attach_offset = %g, %g, %g" % MOVE, "attach_pbh = %g, %g, %g" % TURN]
