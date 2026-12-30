# Dornier 328-110 for Microsoft Flight Simulator 2024

A Dornier 328-110, the fast 30-seat high-wing turboprop, built for Microsoft Flight Simulator 2024.
When this project started, in December 2026, no add-on of the 328 had been released or announced for the sim.

## Where it stands

Nobody has flown it yet. There is an aircraft package with a first-guess flight model and a placeholder shape; its
first build in the sim is [issue #7](https://github.com/Swinir/MSFS-Plane/issues/7), and
[how to build it](docs/ARCHITECTURE.md#building-it) is written down. The aircraft is built issue by issue, in the order
of the [milestones](https://github.com/Swinir/MSFS-Plane/milestones):

1. **Foundations:** the real aircraft's numbers, a package the SDK builds, checks for its files.
2. **It flies:** flight model, engines and propellers, checked against the published performance.
3. **Systems:** our own simulation of electrics, hydraulics, fuel, air, engine control and their failures.
4. **Cockpit and avionics:** the five screens of the Honeywell Primus 2000 cockpit, flight management, every switch.
5. **Exterior model:** the airframe, its animations and its textures.
6. **Liveries, sound and release.**

## What it will be

The aim is study level: fly it from cold and dark to shutdown with the real checklist, and have every switch, light
and failure behave as in the real aircraft. [Issue #33](https://github.com/Swinir/MSFS-Plane/issues/33) says what
that means here, and in which order it is built.

- A 328-110 for the Community folder: exterior, cockpit, cabin, a few liveries.
- Performance close to the published figures: about 335 kt cruise, 31,000 ft ceiling, short runways.
- Systems simulated by their physics, each part able to fail.
- Flight displays, autopilot and flight management as the crew knows them.
- Not a certified training device. Never use anything here for real flying.

## Working on it

Read [CONTRIBUTING.md](CONTRIBUTING.md). The tests need Python only:

```bash
bash tests/ci.sh
```

The aircraft itself is made by scripts too: shapes, pictures, animations and the sim's files. A fresh clone and
[Blender](https://www.blender.org/) 5.3 are all that is needed. It takes about ten minutes and fills `build/project/`:

```bash
blender -b --factory-startup --python-exit-code 1 -P tools/blender/build_aircraft.py -- --install
```

Building and flying the package needs Microsoft Flight Simulator 2024 on Windows, with Developer Mode and the
SDK. The tests cannot do that, so those checks are issues with the `needs sim` label.

This project is not affiliated with Microsoft, Asobo Studio, Deutsche Aircraft or Dornier.
