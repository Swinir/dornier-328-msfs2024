"""Writes the cockpit's alarm sounds, one WAV file each. Usage: python tools/make_sounds.py [folder]

No manual says what the alarms of the 328 sound like. Each of these is our own imitation: every pitch, rhythm and
length here is an estimate. Those of the two chimes were measured in the sounds of a freeware X-Plane 328 that the
owner gave (issue 85); nothing shows that they were recorded in a real one. The others are the usual sound of their
kind. The chimes last as long as systems/core's player gives them (src/warnings/sounds.rs). Another file of the same
name takes a sound's place; this tool must then leave it alone.

The clicks of the switches are not made here: they are recordings, see LICENSE.txt beside them. Standard library only.
"""
import array
import math
import pathlib
import random
import sys
import wave

FOLDER = pathlib.Path(__file__).resolve().parents[1] / \
    "project/PackageSources/SimObjects/Airplanes/Do328-110/presets/swinir/passenger/sound"
RATE = 44100  # samples a second
RAMP = 0.005  # seconds in which a tone comes and goes, so that it does not click


def silence(seconds):
    return [0.0] * round(seconds * RATE)


def add(into, start, part):
    """Adds a part from `start` seconds on. What passes the end comes back at the start: the file is played in a loop."""
    at = round(start * RATE)
    for number, value in enumerate(part):
        into[(at + number) % len(into)] += value


def tone(seconds, partials, decay=None):
    """Sines as (hertz, strength), steady or dying away with `decay` seconds."""
    length = round(seconds * RATE)
    part = []
    for number in range(length):
        time = number / RATE
        level = min(1.0, time / RAMP, (length - 1 - number) / RATE / RAMP)
        if decay:
            level *= math.exp(-time / decay)
        part.append(level * sum(strength * math.sin(2 * math.pi * hertz * time) for hertz, strength in partials))
    return part


def knock(seconds, decay, hertz, noise, source):
    """A short dry sound: a tone and noise that die away together, coming in within a millisecond."""
    return [min(1.0, number / RATE / 0.001) * math.exp(-number / RATE / decay)
            * (math.sin(2 * math.pi * hertz * number / RATE) + noise * (2 * source.random() - 1))
            for number in range(round(seconds * RATE))]


def chimes(hertz, starts, length, seconds, decay):
    """Beeps with strong odd overtones that fade, one from each of `starts` on."""
    sound = silence(seconds)
    beep = tone(length, ((hertz, 1.0), (3 * hertz, 0.93), (5 * hertz, 0.24), (7 * hertz, 0.05)), decay=decay)
    for start in starts:
        add(sound, start, beep)
    return sound


def fire_bell():
    sound, strike = silence(1.0), tone(0.4, ((750, 1.0), (1780, 0.7), (2440, 0.4)), decay=0.08)
    for number in range(12):
        add(sound, number / 12, strike)
    return sound


def takeoff_horn():
    sound, blast = silence(1.0), tone(0.3, ((310, 1.0), (930, 0.45), (1550, 0.25), (2170, 0.12)))
    add(sound, 0.0, blast)
    add(sound, 0.5, blast)
    return sound


def gear_horn():
    """High, low."""
    sound = silence(0.8)
    add(sound, 0.0, tone(0.4, ((620, 1.0), (1860, 0.3))))
    add(sound, 0.4, tone(0.4, ((460, 1.0), (1380, 0.3))))
    return sound


def overspeed():
    """A clacker."""
    sound, source = silence(1.0), random.Random(328)
    for number in range(7):
        add(sound, number / 7, knock(0.05, 0.007, 1150, 0.8, source))
    return sound


def stick_shaker():
    """The rattle of the column."""
    sound, source = silence(1.0), random.Random(110)
    for number in range(24):
        add(sound, number / 24, knock(0.04, 0.009, 170, 0.6, source))
    return sound


def clock_alarm():
    sound, beep = silence(1.0), tone(0.1, ((2050, 1.0),))
    add(sound, 0.0, beep)
    add(sound, 0.2, beep)
    return sound


SOUNDS = {  # file name -> (samples, loudest sample)
    "do328_stick_shaker": (stick_shaker, 22000),
    "do328_fire_bell": (fire_bell, 26000),
    "do328_takeoff_horn": (takeoff_horn, 22000),
    "do328_overspeed": (overspeed, 24000),
    "do328_gear_horn": (gear_horn, 20000),
    "do328_triple_chime": (lambda: chimes(912, (0.0, 0.47, 1.255, 1.725, 2.51, 2.98), 0.465, 3.45, 0.45), 22000),
    "do328_single_chime": (lambda: chimes(809, (0.0,), 0.65, 0.65, 0.58), 22000),
    "do328_clock_alarm": (clock_alarm, 12000),
}


def alarms():
    """name -> the samples of each, 16 bits, one channel."""
    found = {}
    for name, (make, loudest) in SOUNDS.items():
        sound = make()
        scale = loudest / max(map(abs, sound))
        found[name] = array.array("h", (round(value * scale) for value in sound))
    return found


def main(folder=FOLDER):
    for name, data in alarms().items():
        if sys.byteorder == "big":
            data.byteswap()
        with wave.open(str(folder / (name + ".wav")), "wb") as file:
            file.setnchannels(1)
            file.setsampwidth(2)
            file.setframerate(RATE)
            file.writeframes(data.tobytes())


if __name__ == "__main__":
    main(pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else FOLDER)
