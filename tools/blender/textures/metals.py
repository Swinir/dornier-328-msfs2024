"""Bare metals: rolled sheet, machined and cast steel, plating, and the hot exhaust."""
import numpy as np

from blender.textures import noise
from blender.textures.tile import mix, shade


def sheet(t, base, rough):
    """Aluminium sheet: faint lines of the rolling mill, hand polishing, dull oxide in patches."""
    rolled = t.cloud("rolled", 110, t.dense / 3, 0.35, (26, 1))
    polish = t.scratches("polish", 3000, 0.16, 0.5)
    oxide = noise.step(t.cloud("oxide", 4, 90, 1.7), -0.6, 3.0)
    pits = t.specks("pits", 160, 0.0004, 0.0013)
    rgb = mix(shade(base, (rolled, 0.014)), np.asarray(base) * 0.72, oxide * 0.55 + pits * 0.5)
    dull = rough + 0.012 * rolled + 0.10 * polish + 0.20 * oxide + 0.2 * pits
    height = t.relief(rolled, 0.002) - 0.00001 * polish - 0.00002 * pits
    return dict(rgb=rgb, rough=np.clip(dull, 0.08, 1), metal=1 - 0.25 * oxide - 0.4 * pits, height=height,
                occlusion=1 - 0.3 * pits)


def steel(t, base, rough):
    """Turned and ground steel parts: tight tool lines, a thin film of oil with dirt, a hint of rust in pores."""
    tool = t.cloud("tool", 200, t.dense / 2.4, 0.1, (22, 1))
    cast = t.cloud("cast", 150, 900, 0.4)
    oil = noise.step(t.cloud("oil", 4, 60, 2.0), -1.0, 3.0)
    rust = t.specks("rust", 90, 0.0005, 0.0022, 0.8)
    rgb = mix(shade(base, (tool, 0.03), (cast, 0.012)), (0.17, 0.145, 0.11), oil * 0.4)
    rgb = mix(rgb, (0.22, 0.10, 0.045), rust * 0.6)
    dull = rough + 0.045 * tool + 0.13 * oil + 0.3 * rust
    return dict(rgb=rgb, rough=np.clip(dull, 0.1, 1), metal=np.clip(1 - 0.3 * oil - 0.7 * rust, 0, 1),
                height=t.relief(tool, 0.018) + t.relief(cast, 0.010), occlusion=1 - 0.25 * rust)


def cadmium(t, base, rough):
    """Yellow passivated plating on bolts and fittings: gold that runs into olive, rose and grey where it is worn."""
    drift, drift2 = (t.cloud(kind, 6, 60, 1.2) for kind in ("one", "two"))
    grain = t.cloud("grain", 250, t.dense / 2.5, 0.2)
    worn = noise.step(t.cloud("worn", 9, 200, 1.1), 0.9, 2.3)
    rgb = mix(shade(base, (grain, 0.03)), (0.52, 0.52, 0.29), noise.step(drift, 0.0, 3.0) * 0.5)
    rgb = mix(rgb, (0.66, 0.48, 0.33), noise.step(drift2, 0.0, 3.0) * 0.45)
    rgb = mix(rgb, (0.54, 0.52, 0.42), worn * 0.6)
    return dict(rgb=rgb, rough=np.clip(rough + 0.03 * grain + 0.05 * drift + 0.06 * worn, 0.1, 1), metal=1.0,
                height=t.relief(grain, 0.020), occlusion=1.0)


def exhaust(t, base, rough):
    """Dark grey steel under a film of soot, thicker in clouds. Heat has left hardly any colour: photo 2315835."""
    warm = t.cloud("warm", 2, 24, 1.5, (2.2, 1))
    scale = t.cloud("scale", 60, 420, 0.6)
    bare = 0.20 + 0.65 * noise.step(t.cloud("soot", 3, 140, 1.6, (1, 2.5)), -1.2, 2.6)
    metal = mix(shade(base, (scale, 0.05)), np.float32((1.06, 1.0, 0.93)) * np.float32(base) * 0.85,
                noise.step(warm, 0.0, 2.4))
    rgb = mix(shade((0.020, 0.0195, 0.019), (scale, 0.07), (warm, 0.08)), metal, bare)
    return dict(rgb=rgb, rough=np.clip(rough + 0.24 - 0.26 * bare + 0.04 * scale, 0.2, 1), metal=0.20 + 0.75 * bare,
                height=t.relief(scale, 0.030), occlusion=1.0)


MAKERS = {"BARE_METAL": sheet, "STEEL": steel, "CADMIUM": cadmium, "EXHAUST": exhaust}
