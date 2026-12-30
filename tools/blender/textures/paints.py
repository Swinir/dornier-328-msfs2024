"""Painted parts: gloss paint and primer."""
import numpy as np

from blender.textures import noise
from blender.textures.tile import mix, shade

PRIMER = (0.42, 0.45, 0.30)
METAL = (0.55, 0.56, 0.57)


def paint(t, base, rough, peel=0.011, chips=90, worn=0.5, under=PRIMER):
    """Sprayed paint on small parts: orange peel, a few pin-head chips down to primer or metal, fine wiping
    scratches and a little grime. `worn` makes scratches and grime stronger."""
    skin = t.cloud("peel", 60, 230, 0.6)
    broad = t.cloud("broad", 5, 22, 1.2)
    grime = noise.step(t.cloud("grime", 5, 80, 1.8), -0.4, 3.6)
    lines = t.scratches("wipe", 500 * worn, 0.12)
    spots = t.specks("chips", chips, 0.0005, 0.0024)
    deep = t.specks("deep", chips // 4, 0.0003, 0.0010)
    rgb = shade(base, (broad, 0.012), (skin, 0.004))
    rgb = mix(rgb, np.asarray(base) * 0.55 + np.asarray((0.05, 0.045, 0.035)) * 0.45, grime * 0.22 * worn)
    rgb = mix(rgb, under, spots * 0.75)
    rgb = mix(rgb, METAL, deep)
    height = t.relief(skin, peel) - 0.00006 * noise.soften(spots, 0.7) - 0.000015 * lines
    dull = rough + 0.025 * broad + 0.16 * grime * worn + 0.14 * lines + 0.25 * spots
    return dict(rgb=rgb, rough=np.clip(dull, 0.04, 1), metal=deep * 0.9, height=height, occlusion=1 - 0.25 * spots)


def primer(t, base, rough):
    """Zinc chromate primer in bays and wheel wells: dry spray, runs of thinner coat, oil stains."""
    dry = t.cloud("dry", 200, 900, 0.3)
    coat = t.cloud("coat", 4, 26, 1.1, (1, 2.2))
    stain = noise.step(t.cloud("stain", 4, 60, 2.1), 0.2, 3.4)
    lines = t.scratches("lines", 300, 0.10)
    rgb = shade(base, (dry, 0.035), (coat, 0.05))
    rgb = mix(rgb, (0.10, 0.085, 0.05), stain * 0.35)
    rgb = mix(rgb, np.asarray(base) * 1.35, lines * 0.4)
    height = t.relief(dry, 0.045) - 0.00001 * lines
    return dict(rgb=rgb, rough=np.clip(rough + 0.03 * dry - 0.22 * stain, 0.1, 1), metal=0.0, height=height,
                occlusion=np.clip(1 + 0.04 * np.minimum(dry, 0), 0, 1))


MAKERS = {"PAINT_WHITE": paint, "PRIMER": primer}
