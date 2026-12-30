"""Hard and rubbery surfaces: cockpit panel paint, moulded plastics, the glare shield, rubber and de-icing boots."""
import numpy as np

from blender.textures import noise
from blender.textures.tile import mix, shade


def panel(t, base, rough):
    """Instrument panel paint: a fine satin texture sprayed on metal, felt by a finger rather than seen, polished by
    hands, with a trace of dust in its valleys."""
    folds = 1 - np.abs(t.cloud("folds", 1300, 3200, 0.4)) * 1.3
    wander = t.cloud("wander", 120, 500, 0.8)
    crackle = np.clip(folds + 0.10 * wander, -1, 1)
    broad = t.cloud("broad", 4, 18, 1.2)
    hands = t.touches(26)
    lines = t.scratches("lines", 700, 0.05)
    nicks = t.specks("nicks", 30, 0.0002, 0.0007)
    valley = noise.step(-crackle, -0.4, 0.7)
    rgb = shade(base, (broad, 0.020), (crackle, 0.018), (hands, -0.07))
    rgb = mix(rgb, (0.42, 0.40, 0.36), valley * t.dust(0.06))
    rgb = mix(rgb, np.asarray(base) * 1.5 + 0.03, lines * 0.35)
    rgb = mix(rgb, (0.50, 0.50, 0.48), nicks * 0.8)
    dull = rough + 0.05 * valley - 0.17 * hands - 0.03 * broad + 0.06 * lines
    return dict(rgb=rgb, rough=np.clip(dull, 0.15, 1), metal=nicks * 0.6,
                height=t.relief(crackle, 0.030) - 0.00002 * nicks, occlusion=1 - 0.05 * valley)


def plastic(t, base, rough):
    """Moulded plastic with the fine grain of a spark-eroded mould, finger grease and hair scratches."""
    grain = t.cloud("grain", 450, 1500, 0.2)
    broad = t.cloud("broad", 4, 20, 1.2)
    hands = t.touches(30)
    lines = t.scratches("lines", 900, 0.06)
    film = t.dust(0.05)
    rgb = mix(shade(base, (grain, 0.012), (broad, 0.018)), np.asarray(base) * 1.5 + 0.025, lines * 0.30)
    rgb = mix(rgb, (0.35, 0.33, 0.30), film)
    dull = rough + 0.02 * grain - 0.14 * hands + 0.09 * lines + film
    return dict(rgb=rgb, rough=np.clip(dull, 0.12, 1), metal=0.0, height=t.relief(grain, 0.045) - 0.000006 * lines,
                occlusion=1.0)


def trim(t, base, rough):
    """Light cabin and cockpit lining: finely grained vinyl over board, a little yellowed and greyed."""
    bend = t.bend(80, 500, 0.0005)
    _, edge, mark = t.cells("pebble", 1100, 0.9, bend)
    pebble = noise.step(edge, 0.02, 0.34)
    aged = t.cloud("aged", 3, 18, 1.3)
    smear = noise.step(t.cloud("smear", 4, 40, 2.0), 0.0, 3.8)
    rgb = shade(base, (pebble - 0.7, 0.018), (mark - 0.5, 0.006), (aged, 0.012))
    rgb = mix(rgb, np.asarray(base) * (0.80, 0.76, 0.66), smear * 0.35)
    return dict(rgb=rgb, rough=np.clip(rough - 0.07 * pebble + 0.04 * aged - 0.10 * smear, 0.2, 1), metal=0.0,
                height=t.relief(pebble, 0.032), occlusion=0.96 + 0.04 * pebble)


def glareshield(t, base, rough):
    """Black flocked cover above the panel, which the sun has greyed and which holds dust."""
    pile = t.cloud("pile", 500, t.dense / 2.2, 0.0)
    brushed = t.cloud("brushed", 6, 40, 1.1, (1, 2))
    rgb = shade(base, (pile, 0.22), (brushed, 0.12))
    rgb = mix(rgb, (0.26, 0.24, 0.21), t.dust(0.13))
    return dict(rgb=rgb, rough=np.clip(rough + 0.03 * pile, 0, 1), metal=0.0, height=t.relief(pile, 0.11),
                occlusion=np.clip(0.95 + 0.05 * pile, 0, 1))


def rubber(t, base, rough):
    """Seals, hoses and mats: matt, slightly grainy, with grey scuffs, bloom and fine dry cracks."""
    grain = t.cloud("grain", 250, 1500, 0.3)
    _, edge, _ = t.cells("cracks", 110, 0.95,
                             t.bend(20, 200, 0.005))
    old = noise.step(t.cloud("old", 5, 30, 1.2), 0.5, 2.0)
    crack = (1 - noise.step(edge, 0.0, 0.035)) * old
    bloom = noise.step(t.cloud("bloom", 4, 120, 1.7), -1.2, 3.4)
    scuff = t.scratches("scuff", 1500, 0.05, 0.2)
    rub = noise.step(t.cloud("rub", 12, 300, 1.0, (1, 3)), 1.3, 2.8)
    rgb = mix(shade(base, (grain, 0.10), (crack, -0.5)), (0.115, 0.112, 0.105), bloom * 0.30 + scuff * 0.30)
    rgb = mix(rgb, (0.10, 0.098, 0.09), rub * 0.30)
    return dict(rgb=rgb, rough=np.clip(rough + 0.03 * grain + 0.10 * bloom - 0.18 * rub, 0.3, 1), metal=0.0,
                height=t.relief(grain, 0.055) - 0.00012 * crack - 0.00001 * scuff, occlusion=1 - 0.5 * crack)


def boot(t, base, rough):
    """The rubber of the de-icing boots: smooth, dressed with a gloss coat that wears off, patched here and there."""
    skin = t.cloud("skin", 40, 200, 0.7)
    dull = noise.step(t.cloud("dull", 4, 50, 1.8, (1.6, 1)), -1.4, 3.0)
    pits = t.specks("pits", 240, 0.0004, 0.0016)
    lines = t.scratches("lines", 260, 0.06)
    rgb = mix(shade(base, (skin, 0.05)), (0.075, 0.073, 0.068), dull * 0.35 + pits * 0.5 + lines * 0.2)
    return dict(rgb=rgb, rough=np.clip(rough + 0.03 * skin + 0.20 * dull + 0.2 * pits + 0.1 * lines, 0.2, 1), metal=0.0,
                height=t.relief(skin, 0.016) - 0.00004 * pits, occlusion=1 - 0.3 * pits)


MAKERS = {"PANEL": panel, "PLASTIC_BLACK": plastic, "TRIM_LIGHT": trim, "GLARESHIELD": glareshield,
          "RUBBER": rubber, "DEICE_BOOT": boot}
