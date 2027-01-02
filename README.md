# Dornier 328-110 for Microsoft Flight Simulator 2024

A Dornier 328-110, the fast 30-seat high-wing turboprop, built from nothing for Microsoft Flight Simulator 2024: its
shape, cockpit, screens and systems are our own. When this project started, in December 2026, no add-on of the 328 had
been released or announced for the sim.

![In cruise at sunset](docs/media/sim_sunset.jpg)

| | |
| --- | --- |
| ![The cockpit](docs/media/sim_cockpit.jpg) | ![The cockpit at dusk](docs/media/sim_dusk.jpg) |
| ![The take-off](docs/media/sim_takeoff.jpg) | ![In the climb](docs/media/sim_climb.jpg) |
| ![An engine and its propeller](docs/media/sim_engine.jpg) | ![On the approach](docs/media/sim_landing.jpg) |
| ![The screens](docs/media/sim_screens.jpg) | ![The tablet in its holder](docs/media/sim_tablet.jpg) |
| ![Around a thunderstorm](docs/media/sim_storm.jpg) | ![The radios and the flight management unit](docs/media/sim_radios.jpg) |

All pictures are from the simulator.

## Where it stands

**An early test version, 0.5.0.** The aim is study level, and this is not there yet. The version is meant for a flight
from one airport to another by hand, by the autopilot, and by VOR and ILS, without the flight management system.

It was flown that way in the simulator, with version 0.2.0: Oberpfaffenhofen to Friedrichshafen, with the sim's
autopilot in `HDG`, `FLCH`, `ALT`, `VS` and `APP`, an ILS, a landing by hand and a full stop. The Dornier's own
autopilot, new in 0.3.0, had its first test flights: take-off and go-around modes, `HDG`, `FLCH`, `VS`, the capture of
an altitude, an ILS and the route of the flight management unit.

What is in it:

- **Outside:** the whole airframe with its gear, doors, stairs, flaps, propellers and lights; a white livery in 8K and one
  in colours of our own.
- **Cockpit:** every switch, button and circuit breaker of the panels, lit for the night. A click on the rubber boot at
  the foot of a control column, or on the tablet's page Aircraft, puts the column out of sight and brings it back.
- **Screens:** both flight displays, both multi-function displays with twelve system pages, the engine page with its
  messages, the radio units, clocks and standby instruments.
- **Weather radar:** its own picture of the ground from real elevation data, with tilt and shadows; the rain is the sim's.
- **Systems of our own:** electrics, hydraulics, fuel, bleed air and pressurisation, ice protection, oxygen, engine
  control, the APU, crew, ground proximity and traffic warnings, worked out part by part in Rust. Parts can fail.
- **Tablet app:** the state of the electrics, fuel, hydraulics, air and engines, the ground services, a load sheet
  (by hand or from your SimBrief plan), a calculator for take-off and landing, more than 230 failures to choose (now,
  at a moment of the flight or by chance), how dirty the aircraft looks, which autopilot flies, and whether the
  rudder pedals work the nose wheel's tiller.
- **Autopilot:** the Dornier's own flight guidance, with the modes and limits of the real one. The tablet's page
  Autopilot shows what it asks for.
- **State saving:** a flight that starts cold on the ground finds the switches, breakers and fuel as this livery left them.
  Failed parts are kept only when you switch that on.
- **Checklists:** the normal ones, from the flight deck preparation to the securing.

What does not work yet:

- **The flight management system** is half there. A route with airways, departure, arrival, approach and holds can be
  entered on its unit, and the maps draw it. Its vertical path is flown by `VNAV`. Direct to a place of the plan is on
  the page of `DIR`. The autopilot follows a route that was entered there, in `NAV`.
- **The autopilot** is new and has had only a few test flights. `VNAV` has had one: it needs `PERF INIT` confirmed,
  the altitude selector has the last word, and with power left on in the descent it stays above the path. The PFD now
  shows that with the pointer of the path beside the ball; that and the other marks of `VNAV` are not tried in the sim.
  Seen in the tests: below 400 ft on an ILS it sank about 30 ft under the glideslope in a strong wind, and `ALT` pushed
  in a fast climb goes 200 to 400 ft past and comes back.
- **The alarms and the clicks** make no sound. The engines sound like the sim's King Air 350i.
- **The voices** of the traffic warning (TCAS) and the ground proximity warning are not recorded yet. Both draw and
  decide. In the sim the traffic showed up on the display and an approach gave no false warning; no real warning has
  been flown there yet.
- **The weather radar** draws its own ground picture with tilt and shadows; the weather in it is the sim's, which the
  tilt does not change, and it finds no targets.
- Some of the real aircraft's caution and advisory messages, many of them of optional equipment, and some audio
  panel buttons.
- A flight that starts on a runway shows `FLAP CTRL FAIL`, `ALT FAIL` and `AC VOLT FAIL` for about a minute, until
  the propellers are at speed. They go by themselves.
- The performance follows the published figures, but not all of it was measured in the sim.

The [issues](https://github.com/Swinir/dornier-328-msfs2024/issues) hold the rest of the list, and
[issue #33](https://github.com/Swinir/dornier-328-msfs2024/issues/33) says what study level means here.

## Installing it

1. Download `swinir-aircraft-do328-<version>.zip` from the
   [releases](https://github.com/Swinir/dornier-328-msfs2024/releases) or from
   [flightsim.to](https://flightsim.to/addon/124380/dornier-328-110).
2. Unpack it into the sim's `Community2024` folder, so that the file
   `Community2024/swinir-aircraft-do328/manifest.json` is there. The folder lies in the
   sim's `Packages` folder, which the sim's General options name.
3. Start the sim again. The aircraft is under **Dornier 328-110**.

To remove it, delete that folder. The sim's own King Air 350i has to be installed for the engine sounds.

## A first flight

Follow the checklists in the sim's tablet. Without the flight management system, and with either autopilot:

1. Tune the VOR or the ILS on the radio unit, and set the course on the display's panel.
2. Take off with flaps 12, and rotate at about 110 kt.
3. Above 500 ft push `YD` and `AP`, turn the heading and altitude knobs, then push `HDG` and `FLCH`.
4. `NAV` follows the VOR and `APP` the ILS. `ALT` holds the height, `VS` a rate of climb or descent.
5. Land with flaps 32 at about 100 to 110 kt, by weight. Take the autopilot off by 200 ft: it does not land
   the aircraft.

## With SimBrief

The tablet app's page `Load` takes passengers, baggage and fuel from your latest SimBrief plan. It asks for your Pilot
ID once, keeps it on your computer, and sends it to SimBrief only.

SimBrief has no Dornier 328 in its list (December 2026). Plan with a similar turboprop, and give that aircraft these
figures in SimBrief first:

| | lb | kg |
|---|---|---|
| Empty weight, with two pilots | 20,039 | 9,090 |
| Zero fuel weight at most | 27,800 | 12,610 |
| Take-off weight at most | 30,843 | 13,990 |
| Landing weight at most | 29,167 | 13,230 |
| Fuel at most | 7,596 | 3,445 |

Seats: 32, and 189 lb (86 kg) for a passenger. Fuel burn and times then still are those of the other type.

## Hardware power levers

The sim's own control settings set your levers, as on any aircraft. If your throttle quadrant does not match the
aircraft's places, calibrate it: on the tablet's page Aircraft, **Calibrate**, hold each lever at full reverse, ground
idle, flight idle and full power and tap the place, then turn the calibration on. Keep the axes bound in the sim. It is
off unless you turn it on, and not yet tried with real hardware.

## A CDU on your desk

The flight management unit shows its page on a WinCtrl (WinWing) CDU through [MobiFlight](https://www.mobiflight.com):
have MobiFlight running before you start the flight. Nothing to install in the sim. Not yet tried with a real device.

The keys are set up in MobiFlight: a key sets `L:DO328_FMS1_<KEY>` to 1 while it is pressed and to 0 when it is
released (for example `1 (>L:DO328_FMS1_A)`). `<KEY>` is:

| CDU key | `<KEY>` |
|---|---|
| Line keys 1 to 4 | `LINE_L1` to `LINE_L4`, `LINE_R1` to `LINE_R4` |
| Letters and digits | `A` to `Z`, `0` to `9` |
| Point, slash, plus/minus | `POINT`, `SLASH`, `PLUS_MINUS` |
| Pages | `PERF`, `NAV`, `FPL` (F-PLN), `PROG`, `DIR`, `PREV`, `NEXT` |
| Delete, clear | `DEL`, `CLR` |

## Manual and handbook

A first flight manual and a quick reference handbook (checklists, limits, speeds) are made from [manual/](manual/).
The `build` workflow keeps both as PDFs under a run's Artifacts.

## Working on it

Read [CONTRIBUTING.md](CONTRIBUTING.md) and [how it is built](docs/ARCHITECTURE.md). The tests need Python; those of the
screens and of the systems also need Node 24 and Rust, and are left out without them:

```bash
bash tests/ci.sh
```

The aircraft itself is made by scripts too: shapes, pictures, animations and the sim's files. A fresh clone and
[Blender](https://www.blender.org/) 5.3 are all that is needed. It takes about an hour, and 2 GB of downloads for the
radar's terrain the first time, and fills `build/project/`:

```bash
python tools/terrain/build.py
blender -b --factory-startup --python-exit-code 1 -P tools/blender/build_aircraft.py -- --install
```

Building and flying the package needs Microsoft Flight Simulator 2024 on Windows, with Developer Mode and the
SDK. The tests cannot do that, so those checks are issues with the `needs sim` label.

## Licence

Two licences, by folder; [LICENSE](LICENSE) has the exact list and terms.

- **The 3D model, its textures and the scripts that make them: all rights reserved.** You may fly the released
  aircraft, share pictures and videos of it, and make repaints and share them free of charge. Otherwise copying,
  changing or reusing the model needs written permission. For repaints there is a
  [paint kit](docs/ARCHITECTURE.md#the-paint-kit).
- **Everything else: [GPL-3.0](LICENSE-GPL-3.0).**

## Good to know

- Not a certified training device. Never use anything here for real flying.
- Most of the code, the model and the textures were made with the help of AI, checked against the aircraft's manuals and
  published data. [The numbers and their sources](docs/AIRCRAFT.md) are written down; estimates are marked as such.
- This project is not affiliated with Microsoft, Asobo Studio, Deutsche Aircraft or Dornier.
