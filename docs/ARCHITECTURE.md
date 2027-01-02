# Layout of the repository

This describes the files as they are now. When a pull request adds or moves files, it changes this page too.

| Path | What it holds |
|---|---|
| `README.md` | What the project is and where it stands. |
| `LICENSE` | Which files are all rights reserved (the 3D model and its scripts) and which are GPL-3.0. |
| `LICENSE-GPL-3.0` | The GNU General Public License, version 3. |
| `CONTRIBUTING.md` | How the work is done: issues, claiming, tests, merging, working rules. |
| `CLAUDE.md` | What a Claude session reads first. It points to `CONTRIBUTING.md`. |
| `docs/` | Pages that describe the files in the repository. |
| `docs/AIRCRAFT.md` | The real aircraft's numbers as tables. Written by `tools/make_aircraft_doc.py`; never edited by hand. |
| `data/do328-110.json` | The real aircraft's numbers, each with its source and confidence. The one place they are typed. |
| `tools/datasheet.py` | Reads the data sheet and converts units: `get("geometry.wingspan", "ft")`. |
| `data/airframe-shape.json` | The real aircraft's outside shape, measured from photos. See [How the real shape is measured](#how-the-real-shape-is-measured). |
| `tools/fit_airframe.py` | Says how well that shape agrees with the photos; `--write` fits it again. |
| `tools/airframe/` | The measured shape at work: `body.py` (the curves and the body's surface), `photo.py` (where a point shows in a photo), `least.py` (least squares). |
| `tools/make_aircraft_doc.py` | Writes `docs/AIRCRAFT.md` from the data sheet; `--check` says whether it is up to date. |
| `manual/` | The flight manual (`manual.tex`) and the quick reference handbook (`qrh.tex`), written by hand in LaTeX with our own words; `build.yml` makes the PDFs. |
| `tools/make_manual.py` | Writes their tables, `manual/generated/`, from the checklists and the data sheet; `--check` says whether they are up to date. |
| `tools/cfg.py` | Reads the simulator's `.cfg` files: sections, keys, lists, tables and numbered entries, with their lines. |
| `tools/checks.py` | Checks the aircraft project's files without the simulator: `python tools/checks.py` lists what is wrong. |
| `tools/check_performance.py` | Works out from the config files what the aircraft can do and compares it with the published figures. See [Checking the performance](#checking-the-performance). |
| `tools/performance/` | The sums behind it: `air.py` (the standard atmosphere), `aircraft.py` (lift, drag, power and thrust as the files give them), `flight.py` (stall, level flight, climb, take-off), `figures.py` (one function for each figure), `seen.py` (what was read in the sim). |
| `data/performance-targets.json` | The figures of that check, their tolerances, the ones known to be off, the assumptions, and what was read in the sim. |
| `tools/make_package.py` | Writes the aircraft's config files from the templates and the data sheet; `--check` says whether they are up to date. See [The aircraft package](#the-aircraft-package). |
| `tools/terrain/` | Makes the radar's terrain tiles from public data: `build.py` (downloads and runs), `tiff.py` and `shapes.py` (reading them), `tiles.py` (the format). See [The weather radar](#the-weather-radar). |
| `tools/pack_release.py` | Packs the built package into the zip of a release. See [Packing a release](#packing-a-release). |
| `tools/make_sounds.py` | Writes the alarm sounds, WAV files of the preset's `sound/` folder. See [The sounds](#the-sounds). |
| `tools/package_values.py` | The numbers of the config files that are worked out, and the guesses behind them. |
| `tools/avl_model.py`, `tools/run_avl.py` | The aircraft as input for AVL, and what AVL says of it. |
| `tools/package_lights.py` | Where the lights of `systems.cfg` stand, from the 3D model. |
| `tools/package_ground.py` | Where doors, fuel hose and ground power cable are, from the 3D model: the simulator's vehicles drive there. |
| `tools/package_cameras.py` | The aircraft's cameras: where each one stands and what it looks at. Writes `cameras.cfg`. |
| `data/checklists.json` | The normal checklists: step, page, item, state and what must hold. See [The checklists](#the-checklists). |
| `tools/check_checklists.py` | What is wrong with that data. |
| `tools/package_checklists.py` | Writes the sim's checklist files from it. |
| `tools/package_performance.py` | The flight planner's file, from the data sheet and the flight model. Writes `flight_performance.cfg`. See [The flight planner's file](#the-flight-planners-file). |
| `tools/package/` | The templates of the config files. |
| `project/` | The aircraft project the sim's Project Editor opens. See [The aircraft package](#the-aircraft-package). |
| `tools/check_traps.py` | The check for what the sim takes without a word and then does not show. |
| `tools/check_lights.py` | The check that each light is on a circuit of its own type. |
| `tools/check_cameras.py` | The check that the pilot's eyes have a place and that the views a cockpit must have are there. |
| `tools/check_names.py` | The checks on named parts (tanks, pumps, buses) and on left mirroring right. |
| `tools/check_files.py` | The two checks on the files as they stand: each one parses, and what is mandatory is there. |
| `tools/check_tables.py` | What the checks ask for, as tables. One more thing to check is one more row. |
| `tools/make_model.py` | Writes the 3D model, its textures and three pictures of it; `--check` says whether they are up to date. See [How a model is made](#how-a-model-is-made). |
| `tools/placeholder.py` | The placeholder aircraft: its shape, its texture and its rudder's animation. |
| `tools/model/` | What a model is made with: `mesh.py` and `shapes.py` (surfaces), `gltf.py` (the writer), `reader.py` and `rules.py` (reading back and checking), `png.py` and `views.py` (pictures), `simfiles.py` (the sim's side files). For the real aircraft: `document.py` (the writer for big models), `modular.py` (levels of detail, the parts' XML, the files that join them), `behaviours.py`, `controls.py` and `control_list.py` (what moves, lights up and can be clicked), `model_files.py` and `model_keys.py` (the checks). |
| `data/model-behaviours.json` | What drives each animation and lamp of the model in the sim, when each light on the panels shines, and which knob dims which lettering. |
| `data/cockpit-controls.json` | The cockpit's controls, and which variable and event of the sim stand behind them. |
| `tools/blender/build_aircraft.py` | Builds all parts in Blender and exports them. See [From Blender to the sim](#from-blender-to-the-sim). |
| `tools/blender/export/` | The exporter: `scene.py` and `shapes.py` (read the scene), `clips.py` (movements), `looks.py`, `tints.py` and `textures.py` (materials and their pictures), `tiles.py` (texture coordinates), `levels.py` and `far.py` (levels of detail), `files.py` and `parts.py` (the glTF files). |
| `tools/blender/close_ups.py` | Draws the finished cockpit from fixed places close by, by day and at night, to compare two states of the model. It shows Blender's light, not the sim's. |
| `avionics/` | The cockpit's screens, in TypeScript. See [The screens](#the-screens). |
| `tools/model/panel_cfg.py` | Writes the `panel.cfg` that puts the screens' pages on their glass, from `avionics/screens.json`, and the one that has the sim write the registration on the body. |
| `tools/model/pack_livery.py` | Packs the pictures of a painted scheme as a livery beside the aircraft. See [A livery](#a-livery). |
| `tools/model/pack_paintkit.py`, `tools/model/psd.py` | Pack the ZIP for painters and write its layered pictures. See [The paint kit](#the-paint-kit). |
| `project/PackageSources/Copys/Do328-Instruments/` | The screens' pages. Written by `npm run build` in `avionics/`; never edited by hand. |
| `tablet/` | The app for the sim's tablet, in TypeScript. See [The tablet](#the-tablet). |
| `tools/make_tablet_loading.py` | Writes the figures of the app's load sheet, `tablet/src/pages/loading.json`, from `flight_model.cfg` and the data sheet. |
| `tools/make_tablet_breakers.py` | Writes the app's list of circuit breakers, `tablet/src/pages/electrics/breakers.json`, from the systems and the 3D panels. |
| `project/PackageSources/Copys/Do328Systems/` | The built app. Written by `npm run build` in `tablet/`; never edited by hand. |
| `project/PackageSources/SimObjects/Airplanes/Do328-110/common/model/` | The model: `model.cfg`, `exterior.xml` and the glTF files. Written by `tools/make_model.py`; never edited by hand. |
| `project/PackageSources/SimObjects/Airplanes/Do328-110/common/texture/` | The model's textures, each with its `.png.xml` side file. Written by `tools/make_model.py`; never edited by hand. |
| `systems/` | The aircraft's systems, in Rust. See [The systems](#the-systems). |
| `tools/build_systems.py` | Builds them into the module that the sim loads. Needs the sim's development kit. |
| `project/PackageSources/SimObjects/Airplanes/Do328-110/common/wasm/do328.wasm` | That module. Never edited by hand. |
| `docs/media/` | Pictures these pages and pull requests show. `placeholder_*.png` and `airframe_*.png` are written by `tools/make_model.py`; `aircraft_*.png` are drawn by hand in Blender from the scene that `build_aircraft.py` leaves. `sim_*.jpg` are photos taken in the simulator, for the README. |
| `tests/ci.sh` | Runs every test suite. The Claude hooks ask for it before a commit. |
| `tests/*_test.py` | The `python` suite: one `unittest` file per thing it checks. |
| `.claude/` | The Claude Code hooks that hold a session to `CONTRIBUTING.md`. |
| `.github/CODEOWNERS` | Who must approve a change before it can reach `main`: the owner. |
| `.github/ISSUE_TEMPLATE/` | The forms for an idea, a task and a bug. |
| `.github/workflows/` | `tests.yml` runs the tests; `build.yml` builds the aircraft's project with the real model and keeps it as a ZIP. |

## The aircraft package

`project/` is the project the sim's Project Editor opens. It is a native Microsoft Flight Simulator 2024 aircraft in
the modular layout: the sim merges `common/` with a preset. The sim builds it, and it has flown there.

```
project/
  Do328.xml                               the project file: names the package
  PackageDefinitions/
    swinir-aircraft-do328.xml             the package: what is built, and into which folders
    swinir-aircraft-do328/ContentInfo/    Thumbnail.jpg, the package's picture (a photo from the simulator)
  PackageSources/SimObjects/Airplanes/Do328-110/
    common/config/                        what every preset shares:
      aircraft.cfg                          the type's name, designator and ceiling
      flight_model.cfg                      weights, wheels, fuel tanks, geometry, aerodynamics, flaps, speeds
      engines.cfg                           the two turboprops and their propellers
      systems.cfg                           electricity, lights and the least of the other systems
      cameras.cfg                           the pilot's eyes, and the views inside and outside
      ai.cfg                                mandatory, nearly empty
      cockpit.cfg                           three separate altimeters, horizons and airspeed indicators
    common/panel/panel.cfg                empty, but without it the sim hides the aircraft: the screens stand with
                                          the part that holds their glass (tools/model/panel_cfg.py)
    common/wasm/do328.wasm                the systems' own simulation: see "The systems"
    common/model/, common/texture/        the 3D model: see "How a model is made"
    presets/swinir/passenger/             the one preset: title, seats, thumbnails (a photo from the simulator, and side views drawn in Blender), an empty panel, and the sounds (see "The sounds")
  PackageSources/Copys/Do328-Instruments/  the screens' pages, copied as they are to html_ui/ (see "The screens")
```

The autopilot is our flight guidance, for which the sim's own (`[AUTOPILOT]` in `systems.cfg`) only moves the surfaces:
see "Who flies". The sim itself moves the gear and the flaps without hydraulics: our module adds them, see "The systems".

Seen in the sim on 2026-12-31: without a circuit of its own type (`CIRCUIT_AUTOPILOT`, `CIRCUIT_COM`, …) the autopilot
or a radio has no power, and nothing says so: `tools/checks.py` looks for that. The sim's autopilot steers the pitch by
the trim alone unless `pitch_use_elevator_only` is set: ours then swung ever wider. So it has the elevator, with a pitch
loop of its own (`ai.cfg`), and the module trims for it, slowly (`trims.rs`). The sim puts it on by itself after it has
loaded a flight, so the module takes it off on the ground (`places.rs`).

### The sounds

The preset's `sound/` folder holds plain 16-bit WAV files and a `sound.xml` that plays them without Wwise, in the slots
that the sim keeps for this (`WwiseData="false"`, `custom_…_sound_NN`): one per alarm, triggered by its
`L:DO328_SOUND_…`, looped while that is 1 (the chimes play once), and three clicks for the controls. `python
tools/make_sounds.py` writes the alarms, which are our own imitations and estimates: no manual says what they sound
like. The clicks are CC0 recordings, with their source in `LICENSE.txt` beside them. A file of the same name takes a
sound's place (then take it out of the tool).

**Engines, gear, flaps and wheels are the King Air 350i's,** the simulator's own twin turboprop: `sound` in
`common/config/aircraft.cfg` names that aircraft's folder, and nothing of it is copied. The path starts at the preset's
own `sound/` folder: put a preset at another depth and the engines are silent. Its engines were heard in the sim on
2026-12-31, by the level that Windows shows for the program.

**The alarms and clicks are not heard yet.** With the borrowed folder the sim reads that aircraft's `sound.xml`, not
ours. With our own folder it read ours, but played none of the WAV files, whatever the slot, the kind of variable or the
place (preset, `common/`, an attachment). The SDK calls that way legacy; its own way is a Wwise sound bank, which has to
be made on Windows with a free licence.

### Where the numbers come from

The `.cfg` files and the preset's `.xml` files are **written by `python tools/make_package.py`; never edit them by
hand**. For each there is a template of the same path in `tools/package/`:

- `{weights.max_takeoff lb .0f}` in a template is filled in from the data sheet, in that unit and with those decimals.
- `{=main_z .2f}` is a value worked out in `tools/package_values.py`, which holds the formulas and names every guess
  once, with how it was made.
- A number typed in a template is a setting of the sim, or an estimate whose comment says `estimate:`.

The written line's comment names the data sheet entries in `[brackets]`. So to correct a number: change the data
sheet (with its source), the guess in `tools/package_values.py` or the template, run the tool, and commit both.
Positions are in feet from the type certificate's datum; `tests/make_package_test.py` checks that the wheels, nose
and tail are where the 3D model has them. Passengers and baggage are payload stations that start empty; their places
come from the airline's loading disc, and `tests/payload_test.py` holds the centre of gravity of a full cabin to the
limits. `tests/tanks_test.py` compares the tanks with the data sheet and does the same from full tanks to empty ones.

Besides the wheels, the nose and the tail, `flight_model.cfg` has scrape points at the propeller tips, the wing tips
and the belly between the main wheels, so that a leg that is up or a wing dipped too far ends on something.
`tests/scrape_points_test.py` tips the aircraft about its wheels and holds the order of touching to the handbook.
`tests/gear_test.py` holds the wheels themselves to the data sheet: how far apart they are, the tyres, the attitude
the legs stand at and the propellers' clearance.

### Building it

This needs Microsoft Flight Simulator 2024 on Windows with Developer Mode on. The steps are the SDK's
([the Project Editor](https://docs.flightsimulator.com/msfs2024/retail/devmode/editors/project-editor/the-project-editor/),
[building an aircraft package](https://docs.flightsimulator.com/msfs2024/retail/samples-tutorials/tutorials/aircraft-checklist/building-an-aircraft-package/)):

1. Stay in the main menu, not in a flight: only then does the aircraft appear in the hangar after the build.
2. In the Developer Mode menu, open the project `project/Do328.xml`.
3. In the Project Editor, press **Build All In Project**. Errors are in the Console.
4. The built package is in `project/Packages/swinir-aircraft-do328/`. The build also adds it to the running sim, but
   only until the sim closes.
5. To keep it, copy that folder into `Community2024` (not `Community`, which is for the 2020 sim). Developer Mode opens
   it: **Tools > Virtual File System > Packages Folders > Open Community 2024 Folder**.

What the build writes (`Packages/`, `PackagesMetadata/`, `_PackageInt/`) is ignored by git.

### Packing a release

The version stands in one place, `Version` in `project/PackageDefinitions/swinir-aircraft-do328.xml`; the systems'
`Cargo.toml` has to say the same, which a test checks. After a build in the sim, `python tools/pack_release.py` compares
every built file with the package's `layout.json` and writes `build/release/swinir-aircraft-do328-<version>.zip`. The
sim refuses a package whose files do not match that list, so nothing is added to the package's folder or changed in it:
the two licence files go beside it in the zip. The radar's terrain has to be in the package: run
`python tools/terrain/build.py` before the model's build (`--install`), or the packing is refused.

### The checklists

`common/Checklist/Library.xml` and `Normal.xml` are **written by `python tools/make_package.py`** from
`data/checklists.json`; its `about` says how a row is written. `tools/check_checklists.py` holds the data to the
cockpit's controls, and nothing is written while it finds something. A new or corrected item is one row of the data.

- An item's `test` becomes one line of the sim's code (`Val Code`), which reads our own variables as well as the
  sim's. By the documentation a checkpoint is validated by its test, and one without a test by itself, in every
  mode but manual. The research note in issue #18 says the EFB only shows the text: the sim has to tell.
- The texts are written as they are, without a translation file.
- Each item that points at a control names that panel's camera and the control's `Instrument`: `DO328_` and the
  control's name, which `tools/model/controls.py` gives the part in the model's code (`PART_ID`). An item may name
  several; the documentation does not say whether the EFB lights up more than one.
- Nothing is done for the pilot by a copilot.

Nothing of this has been seen in the sim.

### The flight planner's file

`common/config/flight_performance.cfg` is what the EFB and the sim's flight planner work out time and fuel from; it
does not change how the aircraft flies. `tools/package_performance.py` writes it: climb, two cruise profiles and a
descent from the `planner.*`, `performance.*` and `operations.*` rows of the data sheet, landing distances with flaps
32, the one take-off distance that is known, and the lift and drag that `flight_model.cfg` gives. `tests/flight_performance_test.py` plans the operating
manual's four trips from the file and holds fuel and time to 5 %.

The climb tables are estimates from the model of `tools/performance/`: make them anew when the flight model is
tuned. Nothing of this has been seen in the sim.

## Tests

`tests/ci.sh` runs suites; each suite is a name and a command in its `RUNS` table:

| Suite | What it runs |
|---|---|
| `python` | Every `tests/*_test.py`, with `python -m unittest`. |
| `avionics` | Every `avionics/test/*.test.ts`, with Node's own test runner. Needs Node 24 or newer and nothing from npm; without Node it is left out and `ci.sh` says so, except on GitHub, where that is an error. |
| `tablet` | Every `tablet/test/*.test.ts`, in the same way. |
| `module` | `systems/module.test.mjs` loads the built module with a made-up sim (`systems/sim.mjs`) and runs it; `systems/scenes.test.mjs` checks that it has every variable the tablet asks for. Needs Node, as above. |
| `systems` | `systems/test.sh`: the form of the Rust sources, clippy's warnings, every Rust test. Needs Rust; without it it is left out in the same way. |

When all suites pass, `ci.sh` stamps the files it tested (`.claude/hooks/guard.py stamp`). The commit hook
compares that stamp with the files about to be committed.

## The systems

What the sim's own systems cannot show is simulated in `systems/`, in Rust:

| Path | What it holds |
|---|---|
| `systems/core/` | The simulation. It knows nothing of the sim, steps in even steps of a twentieth of a second (`clock.rs`), and gives the same results for the same inputs. |
| `systems/core/src/network.rs` | Solves a direct current circuit: volts of each bus, amperes through each part. |
| `systems/core/src/electrics.rs` and `systems/core/src/electrics/` | The electrics: batteries, starter/generators, relays and what controls them, alternating current, loads, the circuit breakers (`breakers.rs`), the lit words of the buttons. Each number has its source, or is called an estimate. |
| `systems/core/src/hydraulics.rs` and `systems/core/src/hydraulics/` | The hydraulics: reservoirs, the two pumps, the accumulators, the priority valve, the hand pump, and what they move: gear, flaps, roll spoilers, brakes with their heat (`heat.rs`), nose wheel. `weight.rs` is what the aircraft is told of the weight on its wheels. `notes.rs` has the conditions of the messages with their times. |
| `systems/core/src/engines.rs` and `systems/core/src/engines/` | The control of the engines and propellers: the start (`start.rs`), the electronic engine control and what the engine does without it (`control.rs`), the levers' ranges (`levers.rs`), oil (`oil.rs`), the propeller's oil, feathering and overspeed governor (`propeller.rs`), autofeather (`autofeather.rs`) and the synchroniser (`sync.rs`). `gauges.rs` has what the gauges show of each engine. `parts.rs` has the inputs and the breakers. |
| `systems/core/src/fuel.rs` and `systems/core/src/fuel/` | The fuel: pumps and their pressures, valves, AUTO and the warnings (`watch.rs`, `signals.rs`), gauges, refuelling. |
| `systems/core/src/apu.rs` | The auxiliary power unit: its control unit with the start and the automatic shutdowns, its fire, speed, exhaust gas and fuel. Its starter/generator is in `electrics/unit.rs`, its bleed air in `air/bleed.rs`. |
| `systems/core/src/fire.rs` | Fires in the engines, the loops that find them, the extinguishers and the fire panel, also for the auxiliary power unit. |
| `systems/core/src/air.rs` and `systems/core/src/air/` | Bleed air with its valves (`bleed.rs`, `valve.rs`), packs and fans, temperatures (`rooms.rs`), the cabin as a volume of air with its leak and outflow valves (`cabin.rs`), the pressure controller, the knob and the backup sensor (`control.rs`), the standard atmosphere (`sky.rs`). |
| `systems/core/src/ice.rs` and `systems/core/src/ice/` | Ice protection: the boots with their timers, the electric heaters, the detector. |
| `systems/core/src/guidance.rs` and `systems/core/src/guidance/` | The flight guidance: what the buttons and knobs do (`panel.rs`), autopilot and yaw damper on and off (`engage.rs`), the modes (`modes.rs`, in roll `lateral.rs`, in pitch `vertical.rs`), the laws that fly to a heading, an altitude, a speed, a radio beam or a glideslope (`laws/`), the radios' modes with their captures and the cone over a VOR (`beam.rs`, `glide.rs`, `rate.rs`), what it works out of the sensors for them (`feel.rs`), which units give them and to which side (`sensors.rs`), its test and restart (`computer.rs`), what it gives up and notices by itself (`watch.rs`), how far and how fast it may tilt the aircraft (`limits.rs`), and the numbers by which the screens will know the words of the modes (`words.rs`). `tests/aircraft.rs` is a small aircraft that the tests fly the laws with and `tests/beacons.rs` its VOR and ILS; neither is the sim's. |
| `systems/core/src/oxygen.rs` | The bottle, the passengers' masks, the low pressure warnings. |
| `systems/core/src/warnings.rs` and `systems/core/src/warnings/` | The crew warnings: the red words and the MASTER buttons (`master.rs`), the take-off configuration (`configuration.rs`) and phase (`phase.rs`), the gear horn (`gear.rs`), the tests of stick shaker and pusher (`stall.rs`), and the one player for all sounds (`sounds.rs`). |
| `systems/core/src/ground_proximity.rs` and `systems/core/src/ground_proximity/` | The ground proximity warning: its curves as data with the one function that looks at them (`curves.rs`), what it remembers of the flight, such as a take-off or a go-around (`flight.rs`), its voices, their lengths and the self test (`voice.rs`), and in the file above how often something is said, the buttons and the calls of the approach. |
| `systems/core/src/smoke.rs` | Smoke and fire in the lavatory and the baggage compartment, their detectors, and the air that clears them. |
| `systems/core/src/controls.rs` | The flight controls that fail: a jam with its disconnect unit, the two speeds and the two tabs of the elevator's trim. |
| `systems/core/src/cabin_lights.rs`, `systems/core/src/trim_test.rs` | The signs at AUTO, the ceiling lamp at TIMER and the emergency lights with their batteries (in the model: `tools/blender/cabin/emergency.py` and the lamps outside in `tools/blender/body/ports.py`); the buttons TRIM TEST and TEST TAB LOCK. |
| `systems/core/src/power.rs` | Asks for a system whether a breaker's place or an alternator's bus has power. |
| `systems/core/src/radios.rs` | Which radios and audio panels work, by bus, breaker, failure and the button COM 1 HOT. |
| `systems/core/src/audio.rs` | The two audio panels: their keys, and what is heard of the radios in the player's seat. |
| `systems/core/src/calls.rs` | The buttons EMG, CABIN and GND: calls from and to the cockpit, and the chimes in the cabin. |
| `systems/core/src/faults.rs` | What can fail, by name. |
| `systems/core/examples/scene.rs` | Prints the volts and amperes of a scene: `cargo run --example scene` in `systems/`. |
| `systems/sim/` | The module that the sim loads: `lib.rs` has the three functions that the sim calls, `vars.rs` the link to its variables, declared from the SDK's documentation. `reads.rs` and `writes.rs` say which variable is what, `tablet.rs` has what only the tablet shows, `places.rs` where the switches stand (and whether the autopilot is on) when a flight begins at the gate, on the runway or in the air, `resets.rs` which button clears which failure, `apu.rs` that of the auxiliary power unit, `fire.rs` that of the fire panel, `smoke.rs` that of the smoke detectors, `failures.rs` the failures that come at a planned moment or by chance, `supplies.rs` which bus and breaker feeds the panels' lights, `lines.rs` which feeds the lights that shine on something, `radios.rs` which feeds the radios, `audio.rs` sets their loudness by the audio panels, `calls.rs` has the call buttons. `engines.rs` and `engines/` are the engines' link, `fuel.rs` and `fuel/` the fuel system's, `air.rs` and `air/` that of air, ice protection and oxygen, `hydraulics.rs` and `hydraulics/` that of the hydraulics, `warnings.rs` and `warnings/` that of the crew warnings, with `warnings/ground.rs` for the ground proximity warning, `cabin.rs` that of signs and cabin lights, `trims.rs` that of the two tests of the flight controls. |
| `systems/sim.mjs`, `systems/module.test.mjs` | A made-up sim, and the tests that run the built module in it. |
| `systems/scenes.mjs`, `systems/scenes.test.mjs` | The tablet's made-up flights, and the check that the module writes all that the tablet asks for. |
| `systems/built.txt` | The sums of the sources and of the module built from them. |

The sim finds the module through `[WASM_SYSTEM.0]` in `systems.cfg`. To change the systems, with Rust and the sim's
development kit (its installer sets `MSFS2024_SDK`):

```
bash systems/test.sh
python tools/build_systems.py              # or with the kit's folder as its argument; commit what it writes too
```

The systems read the switches and the sim's engines, and write variables of ours: `L:DO328_DC_ESS_VOLTS` and the like for
the screens, `L:DO328_ELEC_GEN_LH_FAIL` and the like for the lit words. Setting `L:DO328_FAIL_<NAME>` to 1, with a name
from `faults.rs`, makes that part fail for good. At 2 it fails until the crew does the reset of the quick reference
handbook, such as a button OFF and ON again: `systems/sim/src/resets.rs` has the table. 3 to 6 are plans, which turn
into 2 in five minutes, at 90 kt on the take-off run, at 1,000 ft above the ground or at 10,000 ft. By chance come
`L:DO328_FAIL_RATE` failures in an hour in the air; never both of a pair, no hole in the cabin, no fire in the baggage and no engine that goes
out or burns, no propeller that runs away and no jammed control, by itself. The tablet's page of the failures sets all of these. `systems/sim/src/drills/` flies the
handbook's drills through the whole module, a file for each chapter: a part fails, the lamp tells it, the crew's switches
cure it or make it safe.

Blocked pitot probes and static ports (`PITOT_LH`, `_RH`, `_STBY`, and `STATIC_` the same) leave the sim's air as it
is. `systems/core/src/probes.rs` works out what each instrument shows with the pressure that it kept, and
`systems/sim/src/probes.rs` writes it to `L:DO328_ADS_<side>_BLOCKED`, `_IAS`, `_MACH` and `_OFF`. The main displays,
the multifunction display and the standby instrument take these. The engine display, the flight management and radio
units and both autopilots still see the true air.

The sim keeps a small electrical system of its own in `systems.cfg`, with one bus, for what it must know itself: its
lights, its starters, its electric fuel pumps and its radios.

Each of the 224 breakers of the cockpit hangs on its real bus, and a pulled one takes its load off. Rows S and T hang
behind the inverters (`Line::Inverter`), which take more the more hangs on them. Those of the inverters, of the
generators' control units, of the ground unit for alternating current, of the small buses and of the bars in the DC TIE
and NON ESS buttons also stop their part; the others stop what they feed, where we simulate it. A new system asks
`power.fed("C10")`, or for two feeds `power.fed("X3") || power.fed("E16")`. The head of `breakers.rs` lists those of rows
S to Z that only carry their load, since what they feed is not simulated. `tests/breakers_test.py` compares the table
with the 3D panels and the screens.

A dead bus or a pulled circuit breaker of ours darkens the
screens (`avionics/src/kit/supply.ts`), and the lit words and lettering of the panels (`systems/sim/src/supplies.rs`).
A trim whose signal has no power loses its pointer (`avionics/src/kit/trim.ts`), a rudder limiter without power stays
as it is (`avionics/src/kit/limiter.ts`), and a wiper stops
(`data/model-behaviours.json`).
For the lights that shine on something the module opens their line in the sim's own electrics with the event
`ELECTRICAL_LINE_CONNECTION_SET` (`systems/sim/src/lines.rs`, by the numbers of `line.N` in `systems.cfg`). While the
module does not run, the sim's circuit feeds them all.

### The radios

The frequencies are the sim's, and so are the signals. Which radio works is ours: `systems/core/src/radios.rs` has the
bus, the breaker and the failure of each, and `systems/sim/src/radios.rs` opens the line of a dead one in `systems.cfg`.
The screens ask the same buses, breakers and failures by themselves (`avionics/src/kit/health.ts`), so a radio
management unit shows dashes and the EICAS its INOP line also if the sim should go on feeding a radio. The sim has one
transponder, which works while either of the two units does.

COM 1 hangs on a small bus of its own, for it has two ways to live: line 32 from the main bus, and line 41 from a source
that stands for battery 2, closed while it lives by the button COM 1 HOT alone. The button also feeds the clearance
delivery head and the first officer's audio panel, and drains battery 2 in a dark aircraft. Its word HOT has a supply of
its own, `L:DO328_POWER_COM1_HOT`: the dimmer, or battery 2.

Failures: `COM_1`, `NAV_1`, `ADF_1`, `DME_1`, `ATC_1`, `RMU_1`, `AUDIO_1`, and the same with 2.

**The audio panels.** One rule says whose panel the player hears: that of the seat in which he sits, by the cockpit view
that he has chosen; outside he stays in the last one. While that panel is dead he hears the other one by its loudspeaker,
if that is on, and its microphone keys count for him. What he hears is a channel's knob times the headphone's or the
loudspeaker's, the louder of the two. EMER leaves COM 1 alone, at the loudness of HEADPHONE, also on a dead panel. The
cockpit's knobs cannot be pushed in, so 0 is off.

| Variables | What they are |
|---|---|
| `L:DO328_VOL_<CHANNEL>_L`, `_R`, `L:DO328_SPEAKER_L`, `L:DO328_HEADPHONE_L` and so on | The knobs from 0 to 100. The module puts them where the COM radios are heard and the stations' morse code is not. |
| `L:DO328_AUDIO_HEARD` | Whose panel is heard: 0 nobody's, 1 the captain's, 2 the first officer's. |
| `L:DO328_AUDIO_KEY_L`, `_R` | The microphone key that is in: 0 VHF 1, 1 VHF 2, 2 AUX, 3 HF, 4 INT, 5 PA, 6 EMER. AUX, HF, INT and PA leave the sim without a transmitter. |
| `L:DO328_CLEARANCE_NAV_AUDIO` | NAV AUDIO of the clearance delivery head: NAV 1 is heard whatever its knob says. |

The sim has no loudness for the marker beacons and for a DME that is not held, so their knobs switch only: the DME knob has DME 1 on its
left half and DME 2 on its right. It does not split a station's speech from its morse code, so the selector ID, BOTH,
VOICE has no filter: VOICE takes the morse code away, and that is all. It does not say when somebody transmits, so the
sidetone is not lowered then. AUX, HF and MLS are not in the aircraft: their knobs only turn. MUTE takes the sound of one
marker beacon away.

**DME HOLD.** The sim measures distances by its NAV receivers alone. So `systems.cfg` has a third and a fourth one, which
the aircraft does not have: they stand for DME 1 and DME 2 while the key DME of a radio management unit holds these on a
channel of their own. `L:DO328_DME_HOLD_1` and `_2` are the frequencies in MHz, 0 for none; `avionics/src/kit/dme.ts` has
the orders, and gives every screen the right distance. The PFD and the MFD put an amber H beside it.

**The calls.** EMG, CABIN and GND call the cabin or the ground crew. The first push lights the button and sounds a chime
there, a second one ends the call. The simulator has nobody in the cabin, so the module answers after some seconds, the
ground crew only on the ground. A call to the cockpit flashes in its button with a chime, and a push connects. The
attendant calls on EMG when smoke has been found in the lavatory. Nothing of this works without the breaker of the
passenger address system. All times are estimates.

| Variables | What they are |
|---|---|
| `L:DO328_CALL_EMERGENCY_CALL`, `L:DO328_CALL_CABIN_CALL`, `L:DO328_CALL_GROUND_CALL` | The lights in the buttons. |
| `L:DO328_CALL_REQUEST` | Set it to 1 (EMG), 2 (CABIN) or 3 (GND), and somebody calls the cockpit there. The module takes it back to 0. |
| `L:DO328_CALL_ANSWER` | The line on which somebody speaks to the crew now, 1 to 3, or 0. **There are no recordings yet.** |
| `L:DO328_SOUND_CALL_CHIME`, `_CABIN_CHIME`, `_GROUND_CALL` | 1 for a second: a call to the cockpit; one to the cabin, a sign that comes on, or the key PA; the sounder outside. **There are no recordings yet, so `sound.xml` does not play them.** |

### The crew warnings

They run after the other systems and read their red words. `systems/sim/src/warnings/results.rs` lists what they write:

| Variables | What they are |
|---|---|
| `L:DO328_WARN_<LAMP>` | The words of the red panel, named as its lamps. The systems that own BAT OVHT, OXYGEN and CAB ALT write those themselves. GAL FIRE has no cause yet. |
| `L:DO328_SMOKE_LAV`, `_CARGO`, `L:DO328_FIRE_LAV`, `_CARGO`, `L:DO328_SMOKE_LAV_FAIL`, `_CARGO_FAIL` | Smoke found in the lavatory or the baggage compartment, a fire there, and a detector that does not work. |
| `L:DO328_MASTER_WARNING` | 1 while the red halves of the MASTER buttons flash. A button sets `L:DO328_MASTER_PRESSED` to 1, and the module takes that back. |
| `L:DO328_SOUND_STICK_SHAKER`, `_FIRE_BELL`, `_TAKEOFF_HORN`, `_OVERSPEED`, `_GEAR_HORN`, `_TRIPLE_CHIME`, `_SINGLE_CHIME` | 1 for as long as the sound should be heard, in the order of their importance; never two at a time. `sound.xml` plays a file for each. |
| `L:DO328_SOUND_CLOCK_ALARM` | The alarm of the captain's clock, while the clock has power and no other sound is heard. The clock sets `L:DO328_CLOCK_ALARM_L`. |
| `L:DO328_CLICK_SWITCH`, `_BUTTON`, `_KNOB` | Turned over by the behaviour code at each click of such a control (guards are switches, knobs include the endless ones); any change plays the click. Levers and knobs without positions are silent. |
| `L:DO328_TEST_BAT`, `L:DO328_TEST_BACKUP_LAMP` | 1 while TEST BAT is held, and 1 when BACK UP shines for it: both power packs hold 24 V and the aircraft has no other power. |
| `L:DO328_LAMP_GEAR_LEVER` | The lamp in the gear lever flashes, with the gear horn. |
| `L:DO328_PHASE_TAKEOFF`, `L:DO328_TO_CONF_FLAPS`, `_TRIM`, `_PROPS`, `_BRAKE`, `_FEATHER` | The take-off phase and what is wrong for a take-off, for the engine display's messages. |
| `L:DO328_GPWS_VOICE` | What the ground proximity warning says now, 0 for nothing: 1 sink rate, 2 whoop whoop pull up, 3 terrain, 4 don't sink, 5 too low gear, 6 too low terrain, 7 too low flaps, 8 glideslope (soft), 9 glideslope (loud), 10 one thousand, 11 five hundred, 12 minimum. It gives way to the stick shaker and the fire bell, and no other sound is heard with it. **There are no recordings yet, so `sound.xml` does not play it.** |
| `L:DO328_GPWS_WARNING`, `_BELOW_GLIDE`, `_FAIL` | The ground proximity warning's red word, its amber one, and that it has failed. |
| `L:DO328_GPWS_FLAPS_OVERRIDE` | The lamp in the button FLAPS OVRR: it is pressed in and has power. |
| `L:DO328_GS_CNCL_L`, `_R` | The two GS CNCL buttons and their lamps. A push turns one over; the module sees the difference, and gives both the state that the computer holds. |
| `L:DO328_SHAKER_LH`, `_RH`, `L:DO328_PUSHER` | The stall warning's test on the ground; the pusher from 0 to 1. |
| `L:DO328_PUSH_RESET_FAIL` | The pusher has not come back 3 s after it was let go (failure `PUSHER_RESET`). `PUSHER_ICE` and `AOA_DIFF` give `PUSHER NO ICE` and `AOA MISCOMPARE`; the second takes the pusher too. |

The ground proximity warning reads the decision heights of the primary flight displays, `L:DO328_DH_SET_L` and `_R` (0
for none), and the key GPWS of the TEST menu, `L:DO328_TEST_MFD1` or `2` at 5.

The engine display sets `L:DO328_NEW_CAUTION` to 1 with each new amber message, for the single chime. Without power of
the red panel or of the tone generators nothing flashes or sounds, and what is there when the power comes is new.
`tests/warnings_test.py` compares the limits with the data sheet and the names with the panel's lamps.

### The traffic warning

The simulator tells of its traffic only to pages in JavaScript. The captain's multifunction display asks once a second,
also while its screen is dark (`avionics/src/kit/traffic.ts`), and passes on up to twelve others. The module follows
them, decides who is a danger and gives the commands (`systems/core/src/traffic.rs`). When it does so follows the
public booklet of the FAA on TCAS II; what is seen and heard is that of the operating manual.

| Variables | What they are |
|---|---|
| `L:DO328_TCAS_<1 to 12>_ID`, `_LAT`, `_LON`, `_ALT` | One of the others: a number of our own (0 for nobody), degrees, and feet over the sea. |
| `L:DO328_TCAS_TIME` | The simulator's time of these, written last: a new one is news. Without news for 10 seconds the warning fails. |
| `L:DO328_TCAS_<1 to 12>_SEEN` | What the module makes of it: 0 not shown, 1 other, 2 near, 3 traffic advisory, 4 resolution advisory; plus 0 when it descends, 10 when it does neither, 20 when it climbs. |
| `L:DO328_TCAS_STATE` | 0 TCAS OFF, 1 TA ONLY, 2 it works in full, 3 TCAS TEST, 4 TCAS FAIL. |
| `L:DO328_TCAS_RED_LOW`, `_RED_HIGH`, `_GREEN_LOW`, `_GREEN_HIGH` | The bands on the vertical speed scale in feet a minute; both ends 0 for none. |
| `L:DO328_TCAS_ALERT_L_TCAS`, `_R_TCAS` | The lamps in the TCAS ALERT buttons. |
| `L:DO328_TCAS_VOICE` | What it says now, 0 for nothing: 1 traffic traffic, 2 monitor vertical speed, 3 climb, 4 descend, 5 climb crossing climb, 6 descend crossing descend, 7 reduce climb, 8 reduce descent, 9 climb climb now, 10 descend descend now, 11 increase climb, 12 increase descent, 13 clear of conflict, 14 TCAS test, 15 TCAS test pass, 16 TCAS test fail. It is silent while the ground proximity warning speaks. **There are no recordings yet, so `sound.xml` does not play it.** |

It reads the transponder's mode, `L:DO328_TCAS_MODE` (0 no traffic, 1 TA ONLY, 2 TA/RA), and the key TCAS of the TEST
menu, `L:DO328_TEST_MFD1` or `2` at 3.

### The weather radar

`systems/core/src/radar.rs` is the box in the nose: its breaker F5, 45 seconds of warm-up, the forced standby on the
ground, and its failure. It tells `L:DO328_WXR_STATE`. The pilots choose on their multifunction displays
(`avionics/src/mfd/radar.ts`), which draw the words and the test picture (`avionics/src/kit/test_pattern.ts`) and tell
`L:DO328_WXR_MODE_1`, `RANGE`, `TILT`, `GAIN`, `SECTOR`, `TARGET` and `REACT`. The arc of the primary display of the
same side shows what these say (`avionics/src/pfd/radar.ts`).

The picture lies under the screen's canvas, which is cut open there, so the screens have no black background of their
own under the radar. It has two parts:

- **The weather is the simulator's** (`avionics/src/kit/weather.ts`): it draws a map with rain into an image.
- **The ground is ours** (`avionics/src/kit/terrain/`), on a canvas between the two. In `GMAP` it takes the place of the
  simulator's map; in `WX` it lies over the rain, as ground clutter does.

| File | What it does |
|---|---|
| `avionics/src/kit/terrain/ground.ts` | Reads the height and the kind (water, land, town) of any place out of the tiles, loading them as the beam reaches them. |
| `avionics/src/kit/terrain/inflate.ts` | Unpacks them: the screens have nothing that does. |
| `avionics/src/kit/terrain/echo.ts` | What comes back along one direction: the beam's pattern, the tilt, hills that hide what is behind them, how much each surface gives back, the range. |
| `avionics/src/kit/terrain/sweep.ts` | The antenna: 120 degrees twelve times a minute, 60 twenty-four times with `SECT`. |
| `avionics/src/kit/terrain/paint.ts` | Paints one line of the picture. |
| `avionics/src/kit/terrain/scope.ts` | Brings the three together on a screen. |

The tiles are made by `python tools/terrain/build.py` from NOAA's ETOPO 2022 (30 arc-seconds, about 900 m) and the
land, lakes and urban areas of Natural Earth 1:10m: 3 by 3 degrees each, heights in 8 m steps and the kind of each
sample, deflated (`tools/terrain/tiles.py` has the format), with `index.json` to say which there are. Tiles of open sea
are left out. They are not in git. `tools/model/install.py` copies them into `build/project/`, beside the screens'
pages, and `tools/pack_release.py` refuses a package without them. A screen that cannot read them shows the
simulator's ground map instead, coloured by height.

From the Primus 660 pilot's manual: the colours of `GMAP` (cyan, yellow, magenta), the sweep and the tilt of 15 degrees
up and down. Estimates, marked in `echo.ts`: the antenna (12 in, a beam of 7.9 degrees), the decibels of each surface
and colour, the gain's range and how far the receiver makes up for the range.

What this cannot do:

- The weather itself is still the simulator's: the tilt does not change it, and the calls for a screen know no antenna.
- The simulator does not tell how strong an echo is, so TGT can be armed but never finds a target.
- Single buildings, trees and other aircraft give nothing back; the antenna's side lobes and the limits of its
  stabilisation are left out. The data is not the simulator's scenery, so a coast can be some hundred metres off.

### The autopilot's buttons and knobs

The cockpit leaves what the crew does in variables of ours, for the flight guidance to read while it is the one that
flies.
The rows are in `data/cockpit-controls.json`; all names begin with `L:DO328_`. `tests/guidance_cockpit_test.py` runs
their code.

| Variable | What it holds |
|---|---|
| `AP_HDG_PRESSED` and the same for `AP_NAV`, `AP_APP`, `AP_BC`, `AP_BANK`, `AP_STBY`, `AP_FLCH`, `AP_VS`, `AP_ALT`, `AP_VNAV`, `AP_ENGAGE`, `YD_ENGAGE`, `CPL` | How often the button was pushed. `CPL` still turns `CPL` over too. |
| `AP_DISC_PRESSED`, `GA_PRESSED` | The same for the disconnect buttons on both wheels and the go-around buttons on both power levers. |
| `TCS_L`, `TCS_R` | 1 while the button on that wheel is held. |
| `TRIM_L`, `TRIM_R` | The pitch trim switch on that wheel: 0 nose up, 1 neutral, 2 nose down. It moves the sim's trim one step, unless breaker B9 is out. |
| `PITCH_WHEEL` | Clicks of the wheel, counted up for nose up. |
| `HDG_BUG_L`, `HDG_BUG_R`, `IAS_SELECT`, `ALT_SELECT` | What the knobs hold. The altitude steps 100 ft, or 10 ft up to 1,000 ft above a set minimum descent altitude, which the PFDs tell in `MDA_SET_L` and `MDA_SET_R`, as they tell the ground proximity warning the decision height in `DH_SET_L` and `DH_SET_R`. A selected speed over VMO (MMO counted in knots) is moved down to it by the PFDs, and stays there: `pulled` in `avionics/src/pfd/speed.ts`. |

While `L:DO328_FGC_RUNS` is 0, which is until the module runs, the buttons also send the sim's events and
the knobs step and set the sim's own selectors, so the sim's autopilot flies the aircraft. A button of a mode also
brings the flight director when it is off, `BANK` changes between the two bank limits of `systems.cfg`, and `STBY` takes
the modes off. `VNAV`, `TCS` and go-around do nothing then. Estimates: one push of a wheel's trim switch is one step of the sim's elevator trim, the place
of the TCS button (where the jet has it) and the buttons' travel.

### Who flies

Our flight guidance, which is new: it had its first test flights in the sim on 2027-01-01. It takes the sim's autopilot
over in the module's first step, which takes it off, and from then on the sim's only moves the surfaces. There is no
choice between the two any more. `systems/sim/src/guidance.rs` is the link:

| File | What it does |
|---|---|
| `systems/sim/src/guidance/reads.rs` | The buttons, the flight and the radios, with the signs turned round: the sim has nose down and left bank positive, the core the opposite. Each PFD tells in `NAV_SOURCE_L` and `_R` which radio it shows (1, 2, or 3 for the FMS), and the guidance flies to the one on the coupled side; in `NAV_PREVIEW_L` and `_R` whether it previews its radio beside the FMS. On a dual approach (both PFDs show the same localizer frequency, the SG knob on NORM, localizer and glideslope tracked) it flies the mean of both, and `FGC_COUPLED` is 2. |
| `systems/sim/src/guidance/knobs.rs` | Our knobs and the sim's own selectors follow each other, so the player's hardware can turn them. The altitude's is the sim's slot 1. |
| `systems/sim/src/guidance/servo.rs` | The muscles, behind four functions so that servos of our own can take their place: the sim's autopilot in plain pitch hold and bank hold. `AUTOPILOT BANK HOLD REF` goes out in every picture. The pitch goes out as `AUTOPILOT PITCH HOLD REF`, which the SDK does not call settable, or by the event `AP_PITCH_REF_SET`: the tablet changes that (`L:DO328_AP_BY_EVENT`). The variable worked in the sim. The sim's autopilot catches the selected altitude of the slot it tracks and holds it against every order, so it tracks slot 2, parked far from the aircraft. |
| `systems/sim/src/guidance/results.rs` | `L:DO328_FGC_...` for the screens and the lamps. |

When the sim's autopilot or yaw damper changes without our order, a key or a button of the player's did it, and that
counts as a press of the cockpit's: on is the button `AP`, off the disconnect button on the wheel. A mode of the sim's
that comes on meanwhile is taken off again. The go-around buttons, both trim switches of the elevator and the stick
shaker take the autopilot off (AOM volume 2, PDF pages 158 and 171). What it holds with the elevator for long goes into
the trim as with the sim's own, `trims.rs`.

**Preview and transition.** With the FMS shown and a radio previewed beside it, `APP` and `BC` arm that radio, while
`LNAV` or `HDG` goes on being flown (AOM volume 2, PDF page 166). At the capture the radio becomes the PFD's source:
`L:DO328_FGC_NAV_TAKEOVER` says of which side, 1 left, which the module does by the sim's `GPS DRIVES NAV1`, and 2
right, which the screens do.

**Take-off and go-around.** `T/O` comes on the ground with the take-off data of the EICAS menu, once V1, VR and V2 are
set (PDF pages 539 and 540), `GA` with the button on either power lever (page 171): wings level and 8 degrees nose up,
with the bars on both PFDs at once. `HDG` can be flown with either. Our own rules, which no manual gives: neither
captures a selected altitude below the aircraft, and an altitude knob turned during a capture out of them goes back to
pitch hold. A go-around also empties the EICAS menu, but for VREF, and moves the torque bug to that of the landing (page
694). The player's own key for take-off power counts as the button too: the sim does nothing with it on an aircraft
without an autothrottle, so one screen intercepts it (`hearToga` in `avionics/src/kit/sim.ts`).

**What it notices.** When it gets power it tests itself, 60 s on the ground and 20 s in flight (`FGC SYSTEM TEST`; a
flight that begins with power on does not). It gives a mode up by itself and tells which kind: 2 s after the heading or
the air data of the coupled side are gone, 30 s after the beam (`FGC LAT MODE OFF`, `FGC VERT MODE OFF`,
`FGC HDG HLD OFF`, until a mode is chosen again or a MASTER button is pushed). With one attitude unit it goes on, and
without both autopilot and yaw damper go off. With the autopilot on it watches the surfaces for `AIL MISTRIM` with its
green arrow, `EL MISTRIM NOSE UP` and `DN`, `EL TRIM FAIL` and `ELEV DISC LOAD HI`; after a trim failure it begins
again for 20 s, with `FGC FAIL`, once the autopilot is off. The tablet can make it tell nothing (`FGC DATA FAIL`).
Estimates, which no manual gives: a third of the elevator's way held for 5 s is a mistrim, or a fifth of the ailerons'
(the sim's autopilot cannot hold much more), 5 s without the trim moving is its failure, and the waiting times but for the heading's and the beam's, which are the jet's.

**LNAV.** With the FMS as the source of the coupled side, `NAV` arms the route and flies the heading bug until the leg
is within a mile or the turn onto it is due (PDF page 162). The unit tells the line to fly, whoever follows its legs:
`L:DO328_FMS_STEER`, `_TRK` and `_XTK` (`avionics/src/small/fms_send.ts`). The unit begins the turn to the next leg
early. Round a holding pattern, and without two places in the plan, it tells no line: after 2 s `FGC LAT MODE OFF`.
Estimates: the mile, the gains and the 27 degrees of bank at most.

**VNAV.** The unit tells a vertical profile once `PERF INIT` is confirmed (`avionics/src/small/fms_perf.ts`):
`L:DO328_FMS_VNAV` and `_CLIMB`, `_FALL`, `_PATH`, `_SINK`, `_SPEED`. The button flies it as `VFLCH`, `VASEL`, `VALT`
and `VPTH`, never past the altitude selector (PDF pages 167 and 170). It climbs at the FMS's speed, `FLCH` in `VNAV`
keeps the speed of the moment, and the path of the descent goes to the destination at the angle of `PERF INIT` and under
the limits of the arrival and the approach. The button again, another mode in pitch or 2 s without a profile ends it.
Estimates: 100 ft to be on the path, and 5 ft a minute more sink for each foot above it, 1,000 at most.

On the PFD (`avionics/src/pfd/vnav.ts`; PDF pages 516, 519, 530, 535 and 927):

- **Armed, in white:** `VNAV` while the path will be taken once it is reached, which needs the selector below us;
  `AL-VN` when the selected altitude is armed too.
- **The pointer:** magenta, inside the scale at the right of the ball, below the middle when we are above the path. It
  is there with the FMS as the PFD's source or with `VNAV` on, from 1,000 ft under the path, and goes without a profile.
- **`VTA`:** flashes above that scale, with `VNAV` on, for the 60 s before the path comes down to us.
- **The targets:** while a `VNAV` mode flies, the FMS's altitude in magenta at the upper left of the altitude tape,
  boxed near it, with a hollow bug, whatever the selector holds it at; and a hollow bug for the FMS's speed.

Estimates: the second dot is 500 ft, and the 1,000 ft from which the pointer shows.

Not built yet: what the FMS pages show of `VNAV`, `VTA` before a climb that the FMS starts again, the hand-over from the
FMS to the ILS (PDF page 166), the dual approach and the categories of the ILS. Issues 16 and 152 have the lists.

### The hydraulics

The electrics' results feed the hydraulics: the main pump runs on either bus of alternating current, the standby pump
on direct current. `systems/sim/src/hydraulics.rs` links them to the sim, `reads.rs` and `results.rs` beside it say
which variable is what.

**The sim owns the movement, the module corrects it.** The sim moves the gear and the flaps by their levers, in the
times that `flight_model.cfg` gives. The module works out how far the pressure would have brought them, and sets the
sim's position only where the two differ. So with good pressure it writes nothing, and without the module the gear and
the flaps still move. It treats these variables of the sim so:

| Variable | When the module sets it |
|---|---|
| `GEAR LEFT POSITION`, `CENTER`, `RIGHT` | a leg moves slower than the sim's, hangs, or falls after the emergency lowering |
| `TRAILING EDGE FLAPS LEFT PERCENT`, `RIGHT` | the flaps stand still, move slowly, or are locked |
| events `AXIS_LEFT_BRAKE_SET`, `AXIS_RIGHT_BRAKE_SET` | the accumulator cannot give what the pedals ask for, the emergency brake is pulled, or a wheel slides because the anti-skid is off or has failed. `BRAKE LEFT POSITION` and `RIGHT` are only read: a write to them was seen to brake in full, and 0 not to release. The emergency brake moves the axes in the first third of their travel only: from there on the sim's tyres are at their limit |
| `NOSEWHEEL MAX STEERING ANGLE` | on the ground without steering: 0. The simulator takes the number as degrees, though the SDK says radians: written as "radians", which passes it as it is, and read as "degrees" |
| event `PARKING_BRAKE_SET` | the parking brake's accumulator is empty: off, and on again once it is filled |

Two failures last longer than their cause, as in the handbook: a tripped flap control unit and flaps locked apart are
reset only once the aircraft stands on the ground. `HYD_SENSOR` is a dead pressure sensor: the gauge reads 0, both pumps
look failed and the flap control unit stops, while the pressure is there.

The sim has no switch for its own anti-skid. So without ours a wheel locks in the module when the pedal goes beyond a
limit (less above 80 kt than under it), and brakes half until the pedal is let go. The sim's own brake temperatures are
not used while the module runs: `L:DO328_BRAKE_HEAT_1` to `_4` (left outer, left inner, right inner, right outer) and
`L:DO328_BRAKE_TREND_1` to `_4`, the change in a minute that the HYDR page draws in magenta. `BRAKE_PROBE_FAIL_1` to
`_4` say that a probe is dead. The standby pump's motor loads the electrics while it turns.

The levers stay the pilot's. Our variables begin with `L:DO328_HYD_`, and there are `SPOILER_L`, `SPOILER_R` (percent),
`GEAR_UPLOCK_FAIL`, `ANTI_SKID_FAIL`, `ANTI_SKID_INOP`, `NWS_FAIL`, `NWS_BYPASS_FAIL`, `NWS_PWR_UP_FAIL`,
`PROXI_LEV_FAIL`, `PROXI_LOCK_FAIL`, `PROXI_WOW_FAIL`, `PROXI_BYPASS_FAIL`, `PROXI_SYS_FAIL`, `WOW_1_INOP`,
`WOW_2_INOP`, `WOW_WRONG`, `FLAP_CTRL_FAIL` and `FLAP_ASYM`. The screens read them through
`avionics/src/kit/hydraulics.ts`; while `L:DO328_SYSTEMS_STEPS` is 0 they estimate from the switches. The model's roll
spoilers read theirs too. What the spoilers do to the flight is not theirs: the sim moves its own with the ailerons
(`spoilerons_available` in `flight_model.cfg`), so those work with the hydraulics off. They need
`min_flaps_for_spoilerons = 0` written out, for the aircraft has no leading-edge flap: without it they stayed in. The sim
tells where they are as `SPOILERONS LEFT POSITION` and `SPOILERONS RIGHT POSITION`; with the line they went to 99.9
percent at full aileron, on the side of the turn, flaps up, at 12 and at 32 (2027-01-02).

Whether the aircraft stands is not the same for all. `systems/core/src/hydraulics/weight.rs` says what it is told by the
two systems of switches at the wheels and the proximity switch unit. `FAIL_WOW_1` and `_2` leave a system at what it tells
when it fails, `FAIL_PROXI_WOW` breaks one switch, and `FAIL_PSEU` kills the unit. The aircraft counts as standing only if
both systems say so and no switch has failed. While `L:DO328_WOW_WRONG` is 1, that is not the truth:

| What | When it is told to fly on the ground |
|---|---|
| Brakes, steering | with the anti-skid on the pedals do nothing, and the nose wheel does not steer |
| Cabin | the controller holds the schedule of the flight, so on a high field some pressure stays until CAB DUMP |
| Take-off configuration, stall tests, messages and menus for the ground | not there |
| Ground proximity and traffic warning | they keep the truth, as no manual shows what they would do |

While either system tells the ground in flight, the module puts the gear lever back to DN, until ten seconds after
DN LCK REL (`L:DO328_GEAR_LOCK_RELEASE`). A dead unit also takes the gear's normal way, its lamps and horn, the priority
valve's AUTO and all its other messages. Estimates: that a dead unit tells the air, that it stops the normal way for sure
(the handbook says that it may), that one failed switch counts for more than the brakes, and the ten seconds.

The hand pump is under the cover behind the pedestal: `L:DO328_HANDPUMP_COVER` (1 open), `L:DO328_HANDPUMP_SELECTOR`
(1 pulled up: it charges the parking brake) and `L:DO328_HANDPUMP_LEVER` (0 stowed, 1 left, 2 right; each click is a
stroke). The cover closes only over a stowed lever and a selector that is pushed down. The sim's event
`GEAR_EMERGENCY_HANDLE_TOGGLE` opens the cover and pumps too.

With `L:DO328_LEVER_CAL` at 1, `systems/sim/src/levers.rs` puts the power levers where the player's throttle axes say,
by the raw values that the tablet kept at each place (`L:DO328_LEVER_<n>_REV`, `_GI`, `_FI`, `_MAX`, and `_HAS`).
`stick.rs` hears the axes, `systems/core/src/engines/calibration.rs` has the mapping.

`L:DO328_TILLER_BUTTON` is held to part the pedals from the nose wheel. With `L:DO328_PEDALS_REAL` at 1, the tablet's
option, the pedals have their 10 degrees until the tiller is turned; else they work the tiller too. The gust lock, `L:DO328_GUST_LOCK`, is in
`systems/sim/src/gust_lock.rs`: it holds the sim's ailerons in the middle and its elevators down once the crew has
brought them there, and the throttles at flight idle or below.

`systems/sim/src/controls.rs` stands between the pilot's stick and the sim, but sets nothing while all is well. A jam
(`JAM_AILERON`, `JAM_ELEVATOR`, `JAM_RUDDER`) holds `AILERON POSITION`, `ELEVATOR POSITION` or `RUDDER POSITION` where it
stood. As the real aircraft has no handle for it, the disconnect unit of ailerons and elevators opens when the stick is
held far from there for a second: `L:DO328_AIL_DISCONNECT`, `L:DO328_ELEV_DISCONNECT`. While the module holds a control,
the sim's variable does not show the stick, so `systems/sim/src/stick.rs` hears the stick's own key events. Then the sim's control stands in
the middle between the free surface and the stuck one, as the sim has one place for both. The model shows both at that
place too; the FLIGHT CONTROL page reads each one, percent of the way up, in `L:DO328_AIL_UP_LH`, `_RH`, `ELEV_UP_LH` and
`_RH`. The unit closes when the failure is gone and the aircraft stands. A roll spoiler that runs out or is stuck
(`SPOILER_RUN_LH`, `SPOILER_JAM_LH`, `_RH`) moves the ailerons' place by an estimated part of its roll.

The cockpit's trim switches move the sim's trims themselves. `trims.rs` puts one back whose normal motor has failed,
unless its standby switches have taken over. It halves a movement of the elevator's trim above 200 knots, where its
slow motor runs; `TRIM_SPEED` keeps the motor that ran when it came. It halves a movement again for `TRIM_ELEV_ASYM`, whose tabs are `L:DO328_TRIM_TAB_LH` and `_RH`. The messages read `L:DO328_TRIM_ASYM`,
`TRIM_FAST`, `TRIM_SLOW` and `PUSHER_DISARMED`.

### The engines and propellers

The engines are the sim's: thrust, torque, the speeds NH (its N1) and NP, fuel flow. Our module gives them orders, and
works out what the sim's simple engine cannot show, in `L:DO328_ENG_...`: the temperature until NH is past 72 %, oil
pressure and temperature, ignition, the propellers' oil. The screens read those and fall back to the sim's values while
the module does not run (`ours` in `avionics/src/kit/supply.ts`). Each order goes out only when the sim's engine does
something else, and again after a second if nothing came of it (`systems/sim/src/engines/tell.rs`):

| Order | How |
|---|---|
| Starter off (the buttons on the panel start it) | `STARTER1_SET` 0, `SET_STARTER1_HELD` 0 |
| Ignition | `TURBINE_IGNITION_SWITCH_SET1` |
| Fuel on, once the engine has lit, and off | `TURB ENG CONDITION LEVER POSITION`, written; the sim takes no notice of `CONDITION_LEVER_1_SET`. The fuel valve is not touched |
| Feather and back | `TOGGLE_FEATHER_SWITCH_1` |
| NH, only while it is not what the sim's linear law gives | `TURB ENG COMMANDED N1 OVERRIDE ACTIVE` and `TURB ENG COMMANDED N1` |
| Blade angle, only for the pitch lock, the overspeed governor, the guard against low pitch in flight and the failures of these | `PROP BETA FORCED ACTIVE` and `PROP BETA FORCED POSITION` |
| Both propellers at one speed | `TOGGLE_PROP_SYNC` |
| Power lever, only in the air below flight idle, where its latch stops it | `GENERAL ENG THROTTLE LEVER POSITION` |

The two engines read a little differently, as real ones do: `gauges.rs` takes a small fixed amount from the left one's
torque, NH, ITT, oil pressure and fuel flow and adds some to its oil temperature. Only the shown values differ, in
`L:DO328_ENG_TORQUE_LH`, `_NH_`, `_ITT_`, `_OIL_HEAT_`, `_OIL_PRESS_` and `L:DO328_FUEL_BURN_LH_PPH` and `_KGH`. So
everything that shows one of them, or warns by it, has to read these and not the sim's; `avionics/test/supply.test.ts`
holds the screens to that. Thrust, the engine control and autofeather use the true values, and NP is equal.

With a start selector at VENT the start button turns the engine only while it is held: `release` in the button's row of
`data/cockpit-controls.json`.

While `L:DO328_SYSTEMS_STEPS` is 0 the condition levers, the feather and fire buttons and the start selectors in
`data/cockpit-controls.json` send the sim's events themselves, so the engines start without the module too. A condition
lever that a key or the sim's own start moves takes ours along. Ground idle, full NH, full reverse and the end of the
lever's range that sets the blades stand in `engines.cfg` and in the module; `tests/systems_test.py` compares them.

A flight that begins on the runway or in the air is loaded cold, and a moment later the sim sets its engines running with
its own condition levers at 0. The module takes such engines over as they are, with their fuel valves open. Their
propellers stand nearly still then, and take most of a minute to get to speed. The module writes 74 percent to
`PROP RPM` in the first moment, and the sim (1.9.37.0) does not take it: on 2027-01-01 they still climbed slowly. Three
things in
`engines.cfg` were found in the sim (1.9.37.0) and not in its pages: without `DisableMixtureControls` the condition levers
give no fuel, without `oil_press_max` the engines run down although they burn, and without `min_flight_beta_throttle_pos`
the blades stay at ground idle on the ground and push backwards at any power.

The module sends the sim's key events as calculator code, `1 3 (>K:2:FUELSYSTEM_PUMP_SET)`. The sim (1.9.37.0) was seen
to ignore every event that the module sent by its number, whichever of the SDK's functions it used.

More was seen there with the propellers. The feather switch does nothing without `feathering_switches = 1` in
`engines.cfg`, and with it the blades still stop halfway on the ground, so `propeller.rs` holds the angle itself while a
propeller is feathered. `beta_max` would stop that angle at 50 degrees: only `beta_forced_prop_pitch_rate = 0` lets it
past. Without `power_absorbed_cf` a feathered propeller has no drag and overspeeds. And with the SDK's default for
`propeller_moi`, 865 slug ft2, the propeller of a cold engine never begins to turn.

`flight_model.cfg` has 71 keys of the simulator's old flight model, all neutral. The modern flight model does not use
them, but without them the sim (1.9.37.0) throws the lift table away without a word: `LINEAR CL ALPHA` reads 0, the tail
makes no force and the aircraft stays on the runway at any speed. `tests/make_package_test.py` has the list.

### Air, ice protection and oxygen

Who owns what:

| Ours, in `systems/` | The sim's |
|---|---|
| Bleed air, packs, fans, temperatures, the pressure in the cabin, the timing of the boots, what each heater and valve does without power, the detector, oxygen, every message and lamp of these | The ice that grows and what it does to the flying, a pitot probe that freezes, and the switches of bleed air, engine intakes, probes and dump, which we read |

The sim also works out a cabin pressure of its own from `[PRESSURIZATION]` in `systems.cfg`. Nothing of ours reads it,
except the screens while the module does not run.

So that a dead heater of ours is felt, the sim's pitot heat, propeller heat and structural de-icing each hang on a line
of `systems.cfg`, which `systems/sim/src/air/heat.rs` opens and closes by its number, as with the lights. The airframe
sheds ice only while the boots go through a turn with air behind them; the sim calls that kind of de-icing electrical,
the only one that hangs on a circuit. Two things follow the button alone, for the sim has no circuit for them: the
windshield and the engine intakes. And the sim has one switch for both propellers, so one that works keeps both free.

What other systems get and give:

| Variable or field | Meaning |
|---|---|
| `L:DO328_BLEED_LH_FLOW`, `_RH_FLOW`; `taken` in `systems/core/src/air/bleed.rs` | Air taken from each engine in kg/s, for engine control. One pack takes 0.17 in the economy mode. |
| `speed` in the inputs of `systems/core/src/air.rs` and `systems/core/src/ice.rs` | Percent of each gas generator's speed. `bleed::ports` makes pressure and heat of both bleed ports from it, until engine control gives them. |
| `apu_ready` in the inputs of `systems/core/src/air.rs`, `apu_taken` in `systems/core/src/air/bleed.rs` | Our auxiliary power unit can give air, and how much is taken from it in kg/s. |
| `L:DO328_CABIN_ALT`, `_CABIN_RATE`, `_CABIN_PSI`, `_CABIN_TEMP`, `_COCKPIT_TEMP` | What the screens show. |
| `L:DO328_LAND_ELEV`, `L:DO328_LAND_ELEV_SET` | The window of the pressure panel sends both; the second is 1 once an elevation is chosen, and NO VALID LAND ELEV goes. After a loss of power the window shows them again. |

A pilot breathes from the bottle while MIC / MASK on his audio panel stands at MASK (`L:DO328_MIC_MASK_L` and `_R` at 0).
That is an estimate: the cockpit has no masks to put on, and no separation valve between the crew's oxygen and the
passengers' either.

`systems/sim/src/air/results.rs` lists every variable that they write. The screens read them through
`avionics/src/kit/air.ts`; while the module does not run, they estimate from the switches as before.

The kit is needed to build the module only, for its C library. `tests/systems_test.py` fails when the module is older
than its sources, or asks for something that the sim does not have.

The sim compiles the module once more, with a compiler that is older than Rust's. It stumbled over three things, one
after the other, which `tools/build_systems.py` now avoids and `tests/systems_test.py` looks for: instructions that are
newer than the first WebAssembly, the part `StackSizesSection` from the kit's library, and a name for the module that
Rust's linker writes. The sim's console tells what is wrong: search it for `WASM`. It has to end with `Module
do328.wasm initialized`, and the variable `L:DO328_SYSTEMS_STEPS` then grows by 20 a second. Seen on 2026-12-30.

### The fuel

The sim keeps the fuel, burns it and works out weight and balance; our systems decide what moves it. `[FUEL_SYSTEM]` in
`flight_model.cfg` has the six tanks, the two jet pumps, the two electric pumps and the five valves of the aircraft, and
fuel runs there from the inner to the outer tank and on to the feeder. An engine starves in the sim when no pump of an
open valve reaches it.

| Who | What |
|---|---|
| The sim | Pounds in each tank, fuel flow, starving. Its fuel menu and its own start and stop work as usual. |
| The core | Which pump has pressure and which valve is open, by switches, buses, breakers, engine speed and failures. |
| `systems/sim/src/fuel.rs` | Tells the sim's pumps 3 and 4 (electric) and valves 1 to 5 (jet pumps, shut-off, crossfeed) with `FUELSYSTEM_PUMP_SET` and `FUELSYSTEM_VALVE_SET`, only when one is not as the core has it. Nothing else may switch them. The numbers are those of `flight_model.cfg`; `tests/systems_test.py` compares them. |

Three things write into the sim's tanks: refuelling on the ground, a leak (`FUEL_LEAK_WING_LH`, `FUEL_LEAK_ENG_LH` and
the right ones of `faults.rs`), and once a second what the auxiliary power unit has burnt, out of the feeder that feeds
it. A leak in a nacelle ends with the shut-off valve, one in a wing goes on. While the low level sensors of a side have
failed and its feeder tank is low, `L:DO328_FUEL_VMO_LOW` is 1: the overspeed clacker then starts at 225 KIAS or
Mach 0.49. The panel under the wing is not in the 3D model yet; its
switches are the variables `L:DO328_REFUEL_MASTER`, `L:DO328_REFUEL_TRUCK` (a truck is coupled), `L:DO328_REFUEL_VALVE_LH`
and `_RH` (1 refuel, 2 defuel) and `L:DO328_REFUEL_TRANSFER` (1 to the left wing, 2 to the right one). The amount is set
with the cockpit's REFUEL QTY switch. The tablet's page Fuel sets `MASTER` and `TRANSFER` on a parked aircraft
(`tablet/src/pages/refuel.ts`).

The engines' shut-off valves follow the condition levers, `L:DO328_CONDITION_L` and `_R`, open from 10 percent, until the
engine control gives the order itself (`wanted` in `parts.rs`), and the fire buttons. Results are `L:DO328_FUEL_...`,
listed in `systems/sim/src/fuel/results.rs`: `L:DO328_FUEL_PRSS_LH` is the pressure at the left engine. The screens
read them through `avionics/src/kit/fuel.ts`, which names what they read of the sim's while the module does not run.

Seen in the sim (1.9.37.0): the pumps and valves obey the two events, the electric pump hands over to the jet pump after
the start, and an engine without fuel pressure goes out. Not tried yet: whether fuel runs from tank to tank as fast as the
lines say.

### The fire panel

`systems/core/src/fire.rs` runs it for both engines and the auxiliary power unit. The sim lets nobody light its engine
fire from outside, so ours comes from `L:DO328_FAIL_FIRE_ENG_LH` and `_RH`; a fire that the sim lights itself starts ours
as well, and is put out in the sim when ours is.

| What | Where |
|---|---|
| Switches | `L:DO328_FIRE_LH`, `_RH`, `_APU` (1 is out), `L:DO328_FIRE_BOTTLE_1_LH` and so on (set to 1, the module takes them back), `L:DO328_FIRE_TEST_LH` and so on (0 FAIL AGN, 1 OFF, 2 FIRE SQUIB). |
| Buttons | Out, a button arms the extinguishers, shuts the fuel, the bleed air and the generator off and feathers the propeller. Back in, the fuel stays shut until the condition lever has been at FUEL OFF, and generator and bleed air stay off until their own buttons are pressed. |
| Extinguishers | Two for each engine, one for the unit. Most fires end with the first, some with the second, a few go on; with fuel still flowing none ends. The shares are estimates. |
| Loops | One break in a loop still finds a fire, and only the test shows it. A short circuit lights LOOP FAIL by itself and finds no fire. |
| Breakers | C17, C21 and C19 for the loops, C18, C22 and C20 for the extinguishers. |
| Results | `L:DO328_FIRE_ALARM_LH` and so on for the red words and the bell, `L:DO328_ENG_FIRE_LH` and `_RH` while it burns, and the words of the buttons by the names of their lamps. |
| Failures | `FIRE_ENG_LH`, `FIRE_SHORT_LH`, `FIRE_OPEN_LH`, the same for `_RH`, `APU_FIRE`, `FIRE_SHORT_APU`, `FIRE_OPEN_APU`, `BOTTLE_LH_1`, `_LH_2`, `_RH_1`, `_RH_2` and `BOTTLE_APU`. A repair fills the extinguishers again. |

### The auxiliary power unit

Our core runs it (`systems/core/src/apu.rs`), and the sim's own unit, `[AUXILIARY POWER UNIT]` in `systems.cfg`, only
follows it: for its sound, and for whatever else asks the sim. Nothing of ours reads the sim's unit but to see whether
it follows.

| What | Where |
|---|---|
| Switches | `L:DO328_APU_MASTER` (1 on), `_APU_START_PRESSED` and `_APU_STOP_PRESSED` (set to 1, the module takes them back), `_ELEC_GEN_APU` (1 is OFF), `_AIR_BLEED_APU` (1 on), `_FIRE_APU`, `_FIRE_BOTTLE_APU`. |
| Control | It needs bus 2 with breaker Y2, fuel pressure from the right electric pump and an altitude within its limits. It starts, watches speed, heat, oil and the time of the start, and shuts the unit down by itself. MASTER off and on again clears that. |
| Electricity | Its starter/generator starts it from main bus 2. With GEN APU in, it feeds a main bus that no engine generator feeds, the right one first, and closes the tie when neither has one. Ground power and the engines' generators go before it. |
| Air | With BLEED APU in and the unit up to speed it fills the right duct, when the right engine does not; the left one gets it through the crossbleed valve. |
| Fuel | Out of the right side, through a shut-off valve of its own. |
| Results | `systems/sim/src/apu.rs` lists them: `L:DO328_APU_STATE` is 0 off, 1 starts, 2 runs, 3 runs down. |
| Failures | `APU_OIL`, `APU_OVERSPEED`, `APU_HOT_START`, `APU_NO_LIGHT`, `APU_FIRE`, `FUEL_SOV_APU`, `GEN_APU`, `GEN_APU_HOT`, `BLEED_SOV_APU`, `BLEED_LEAK_APU`. |

While its generator is on a bus, the module closes line 40 of `systems.cfg`, which joins a third generator to the bus of
the sim's small electrical system. No manual that we have tells the times of a normal start, the heat at idle, the fuel
flow or which generator goes first: these are estimates, marked in the code. Seen in the sim (2026-12-31): it starts, gives
power and air, and refuses a start while it coasts. Its fire and its other failures have not been tried there.

## The screens

The fourteen glasses of the cockpit are pages that the sim's JavaScript engine draws. `avionics/` holds them:

| Path | What it holds |
|---|---|
| `avionics/screens.json` | Which page fills which `SCREEN_` material, for which side, how big and how sharp. |
| `avionics/src/kit/` | What all share: `display.ts` (what a screen is), `pen.ts`, `letters.ts` and `colours.ts` (drawing), `sim.ts` (the link to the sim; an MFD that a reversion knob makes a PFD or the EICAS screen changes there), `supply.ts` (power from the buses), `trim.ts` (the degrees of the elevator trim), `air.ts` (what air, ice protection and oxygen tell), `fuel.ts` (the fuel system's results), `route.ts`, `planned.ts`, `facilities.ts`, `geo.ts` and `flown.ts` (the flight plan, see below), `hydraulics.ts` (what the hydraulics tell), `health.ts` (which avionics unit works), `apart.ts` (when two units disagree), `limiter.ts` (the rudder limiter), `cross.ts` (the X over what has no data), `numbers.ts`. |
| `avionics/src/pfd/`, `avionics/src/mfd/`, `avionics/src/eicas/`, `avionics/src/small/` | The screens themselves; `avionics/src/displays.ts` lists them. |
| `avionics/tools/build.mjs` | Builds one page and one script a screen into `project/PackageSources/Copys/Do328-Instruments/`. |
| `avionics/tools/framework.mjs` | Cuts out of Microsoft's framework what the flight management unit needs, see below. `avionics/tools/framework_licence.txt` is its licence, which the build writes at the head of `fms.js`. |
| `avionics/tools/picture.mjs` | Draws a screen with made-up values in a headless browser, to look at it without the sim. |
| `avionics/test/` | The tests, for Node's test runner. `avionics/test/fake.ts` is a canvas that only writes down what it is told. |

A screen has two halves. `step` turns the sim's values into a plain picture, and holds every decision; `draw` puts that
picture on a canvas. So the first is tested without a sim or a browser. `sim.ts` alone knows the sim: it reads the
values a screen lists in `sources`, calls `step` and `draw`, sends what `step` asks for, dims the picture by the
cockpit's knob and leaves the glass dark without supply. A variable that our systems write may name others that are read
while they do not run. Supplies and failures are many and seldom change, so `sim.ts` reads them twice a second.

**The avionics units** behind the screens can be gone. `kit/health.ts` names them, with the bus, the breaker and the
failure of each: air data computers, attitude units, radio altimeters, the channels of the data acquisition units, the
symbol generators and warning computers in the two avionics computers, display controllers, radios. The sim has one set
of values, so `pfd/sensed.ts` and `mfd/sensed.ts` give each side those of the units that its reversion knobs choose,
with what is gone taken away. The screens and our flight guidance know these failures, `pfd/sensed.ts` and
`systems/core/src/guidance/sensors.rs`; the sim's autopilot and the stick shaker do not, but for those of the radios.

| What is gone | What shows it |
|---|---|
| An air data computer | Red X on the tapes of its side, dashes for SAT and TAS on its MFD. |
| An attitude unit | ATT FAIL and HDG FAIL on the screens of its side; radio unit pages use the first one. |
| A symbol generator or its avionics computer | A red X over the whole of its screens, the EICAS screen too for the first. |
| A channel of a data acquisition unit | Amber dashes for its engine until the DAU knob takes the other channel; both units: no messages, trims, flaps or cabin, and an amber X on the MFD's system pages (estimate). |
| The warning computer in use | An amber X in the message window. |
| A radio | Dashes for its frequencies, and its keys and knobs do nothing. |
| A radio management unit | It is dark and its keys are dead; the 1/2 key of the other one tunes its radios. |
| Both display controllers | Dashes for all that is chosen there; the EICAS menu keeps its last choices. |

**The comparison monitor**: `L:DO328_FAIL_ADC_WRONG_1` and its like let a unit answer wrongly, by an offset a little
beyond the limit of the manual (`kit/apart.ts`, the offsets are estimates). Both PFDs then flash and hold ATT, HDG, IAS,
ALT, LOC, GS, RA or ENG in amber (`Comparison` in `pfd/sensed.ts`). On the EICAS screen channel B of a data acquisition
unit is channel A until `L:DO328_FAIL_DAU_DIFF_...` adds to it: an amber ? at the value and a MISCMP line
(`eicas/monitor.ts`; the limits of ITT and fuel are estimates). With `L:DO328_FAIL_FWC_DIFF` the engine screen's window
lacks the cautions while FWC2 MSG on the right MFD still lists them, and both PFDs show FWC, from `L:DO328_FWC_APART`.
Which of the two computers has lost them, and where the word stands, are estimates.

**The air temperature** comes from a double probe, one sensor for each air data computer. `L:DO328_FAIL_TAT_PROBE_1` or
`_2` takes the temperature, the true airspeed and the Mach number from the pilot who reads that computer; with both gone
the oxygen's quantity and the automatic torque go too.

**The messages** of the EICAS screen are tables in `eicas/cautions.ts`, `advisories.ts` and `messages_*.ts`.
`eicas/holds.ts` has the manual's tables of what keeps a message away while an engine stands or a bus is dead, so that a
dead bus makes one line. Lines added there without a page are marked as estimates. Radio unit 2 opens its engine page by
itself when the EICAS screen has lost its picture or its data (`dark` in `small/rmu_watch.ts`).

**The screens talk to each other** by variables of ours:

| Variable | Meaning |
|---|---|
| `L:DO328_PAGE_CALL` | From the EICAS screen: a warning was answered with the master button, or the APU starts or stops. The key SYSTEM of both MFDs gets a frame in the warning's colour and opens its page (`eicas/calls.ts`). |
| `L:DO328_FWC2_1` to `_3` | From the EICAS screen: the 12 highest messages, for FWC2 MSG on the right MFD (`mfd/second.ts`). |
| `L:DO328_INHIBIT_CANCEL` | From an MFD: stopped engines and dead buses keep no message away. |
| `L:DO328_SYSTEM_MAINT` | From an MFD: a line on SYS MAINT that nobody has looked at (`mfd/sys_maint.ts`). |

Each MFD records by itself when an engine value turns red, and shows the last event with EXCEED on the ground
(`mfd/exceed.ts`). The APU page (`mfd/sys_apu.ts`) has no picture in the manual: its look is an estimate.

**The flight plan** of the maps is that of the flight management unit, when it has one, else the sim's. For the sim's
`kit/route.ts` asks every five
seconds, first for the route of the 2024 sim's flight bag (`GET_EFB_ROUTE` of `JS_LISTENER_PLANNEDROUTE`), and when that
gives nothing the older `GET_FLIGHTPLAN`. The first one has names only, so `kit/planned.ts` works out the places of its
procedures, airways and approach from the sim's navigation data (`kit/facilities.ts`). Whatever goes wrong there leaves
the map without legs, and nothing else. Two variables a screen say which source answered:

| Variable | Meaning |
|---|---|
| `L:DO328_ROUTE_SOURCE_MFD_1`, `_MFD_2`, `_FMS_1` | 1 the flight bag's route, 2 the older call, 3 the flight management unit, 0 none. The unit itself shows 2 or 0: it takes the flight bag's route by its own way. |
| `L:DO328_ROUTE_PLACES_MFD_1`, `_MFD_2`, `_FMS_1` | How many places the plan has. |

The page's console has the same in a line, `DO328 MFD_1 flight plan: GET_EFB_ROUTE, 12 places`, when it changes. The
legs are magenta on the arc, the compass rose and the north-up plan. The manual has none on the rose: that is our wish.
When neither the unit nor the sim's GPS flies the route, the maps take the leg nearest to the aircraft as the active one
(`nearest` in `kit/route.ts`).

**The flight management unit** holds a plan of its own and lets the pilot enter and change it (`avionics/src/small/`):

| File | What it does |
|---|---|
| `avionics/src/small/fms.ts`, `avionics/src/small/fms_pad.ts`, `avionics/src/small/fms_page.ts`, `avionics/src/small/fms_draw.ts` | The keys, the scratch pad with its stack of messages, what a page is, and how it is drawn. |
| `avionics/src/small/fms_plan_page.ts`, `avionics/src/small/fms_choose.ts`, `avionics/src/small/fms_pages.ts`, `avionics/src/small/fms_more.ts` | The pages: the plan; the lists, review and `ACTIVATE` of departure, arrival and approach; progress; all others. |
| `avionics/src/small/fms_brain.ts` | Owns the plan: takes entries and routes, decides whose plan counts, follows the legs. It goes on while the unit's screen is dark. |
| `avionics/src/small/fms_base.ts` | What a plan, a leg and the navigation data are, and the words of refusal. |
| `avionics/src/small/fms_route.ts` | Every change of a plan: insert, delete, gaps, procedures, alternate. Pure functions. |
| `avionics/src/small/fms_entry.ts` | The forms of an entry (`FRI`, `Z55.SPR`, `FRI/090/10`, `FRI/360/WIL/270`, `N4630.0E00700.0`, `120/7000A`) and what they mean. |
| `avionics/src/small/fms_procs.ts` | The runways and procedures of an airport and their legs. |
| `avionics/src/small/fms_tablet.ts`, `avionics/src/small/fms_load.ts` | The route of the sim's tablet: asking for it, and turning it into a plan and back. |
| `avionics/src/small/fms_steer.ts`, `avionics/src/small/fms_send.ts`, `avionics/src/small/fms_plan.ts` | Where the aircraft is on the plan, what goes to the other screens, and the figures of the pages. |
| `avionics/src/small/fms_perf.ts`, `avionics/src/small/fms_perf_pages.ts`, `avionics/src/kit/airspeed.ts` | Speeds, times, fuel and the top of the descent, the pages `PERF INIT` and `PERF DATA`, and the sums between indicated, true and Mach speed. |
| `avionics/src/small/fms_stored.ts`, `avionics/src/small/fms_offset.ts` | Plans that are kept between flights with their pages, and flying beside the plan. |
| `avionics/src/small/fms_hold.ts`, `avionics/src/kit/holds.ts` | Holding patterns: their page and the way out of them, and the racetrack that the map draws. |
| `avionics/src/small/fms_msfs.ts`, `avionics/src/small/fms_paper.ts` | The two worlds behind the brain: Microsoft's framework in the sim, a few made-up places for tests and pictures. |

`avionics/src/small/fms_msfs.ts` alone uses **Microsoft's avionics framework**, the npm package `@microsoft/msfs-sdk` in the exact version
of `avionics/package.json`; its source is https://github.com/microsoft/msfs-avionics-mirror. Its flight planner holds
the legs and its facility loader reads the navigation data. The licence (MIT with an addendum) allows its use in
Microsoft Flight Simulator only. The package is not in git: `npm ci` fetches it for the build. `avionics/tools/framework.mjs`
keeps the parts that are needed, and they go into `fms.js` alone. Left out is the calculator of flown paths, which the
guidance of issue 16 may want. For another version: change the number, build, and let `avionics/test/fms_page.test.ts`
run, which works the built page in a made-up sim.

**Two plans** can be there at once, the unit's and the one that the sim's GPS flies. Which one counts:

| The unit has | The list of places | The active leg, distances and needles |
|---|---|---|
| no plan (fewer than two places) | the sim's | the sim's GPS, or else the nearest leg |
| the sim's route, its places unchanged, and the sim's GPS flies to one of them | the unit's | the sim's GPS; the unit goes along with it |
| any other plan: entered, changed, or not known to the sim's GPS | the unit's | the unit's own |

A route comes into the unit in three ways. The one planned in the tablet is looked at every five seconds and taken
while the pilot has entered nothing. One that the pilot sends from the tablet to the avionics always replaces the plan.
A plan that only the sim's GPS knows is taken place by place. In the air a route from outside starts at the leg nearest
to the aircraft. In the other direction the tablet gets the unit's plan when its pilot asks for it. An entry that
changes the active leg in the air waits for a yes.

**In the third case the sim's autopilot does not follow the unit.** In `NAV` on the FMS it goes on along the sim's own
route, or nowhere, while maps and needles show the unit's plan. Our own guidance flies the unit's plan (issue
16).

**Performance** works by the pilot's speeds and fuel flow, the second of the real unit's three ways. After `PERF INIT`,
where only the cruise altitude has to be typed, times and fuel come from the table of trips in volume 1 of the
operating manual (`avionics/test/fms_perf.test.ts` flies that table: fuel within 1 percent, time within 3). Before it,
and in the mode `CURRENT GS/FF`, they come from the speed and the fuel flow of the moment. `SPD CMD` on the first page of
the plan shows what the unit asks for in each part of the flight, or `SPD INTV` with a speed that was typed over it.
Nothing flies these speeds yet (issue 16). With an alternate, the fuel from the destination to it is reckoned as a trip
from the ground at the cruise height in still air (an estimate on the side of more), `FUEL REQ` counts it, and page 2 of
`PERF DATA` shows what is left there. On the approach with the flaps at 20 or 32, `SPD CMD` is the VREF of that setting (`avionics/src/kit/vref.ts`, shared with
the tablet). Step climbs and the real unit's learned table are missing.

**Stored plans** are kept by the simulator's own store for scripts, whose calls come with `/JS/dataStorage.js`; the page
of the unit loads it. A closed plan can be saved on the ground under a name of 6 to 10 letters, without procedures and
limits, and recalled from `FPL LIST` and `FPL SEL`, also the other way round. Where several places have the name that was
typed, `WAYPOINT SELECT` shows the three nearest. `PROGRESS` 3 takes an offset such as `R5`; the needle then leads beside
the plan, until one of the rules in `fms_offset.ts` ends it.

**Holding patterns** begin with `HOLD` on the page PATTERNS and the line key of a place. The unit then leads: at that
place the plan stops, and the inbound course and the miles stay until EXIT is chosen. The way round and the way in are
the pilot's to fly, by the heading; the map shows the racetrack.

The other screens read the plan as plain numbers, with names packed into them by `pack` in `kit/flown.ts`:

| Variable | Meaning |
|---|---|
| `L:DO328_FMS_PLAN` | Counts up with each change of the list, 0 without a plan. |
| `L:DO328_FMS_LEADS` | 1 in the third case above: the values below stand for those of the sim's GPS. |
| `L:DO328_FMS_COUNT`, `L:DO328_FMS_ACTIVE` | How many places are told, 16 at most, and which is flown to. The first one is behind the aircraft. |
| `L:DO328_FMS_NAME_n`, `_LAT_n`, `_LON_n`, `_FEET_n`, `_LIMIT_n`, `_GAP_n`, `_HOLD_n` | Place n from 0: name, degrees, height and its kind (1 at, 2 above, 3 below), 1 when no leg leads there; tenths of a mile times 1000 plus the true course of a holding pattern, negative for left turns. |
| `L:DO328_FMS_TOC`, `_TOD` | Miles along the plan to the end of the climb and the start of the descent, 0 for none; the maps mark both. |
| `L:DO328_FMS_NEXT`, `_PREV`, `_NEXT_LAT`, `_NEXT_LON`, `_NEXT_FEET` | The active place and the one before it. |
| `L:DO328_FMS_DIST`, `_ETE`, `_DTK`, `_BRG`, `_XTK`, `_CDI` | Miles, seconds, magnetic track and bearing, miles to the right of the leg, needle from -127 to 127. |
| `L:DO328_FMS_CURSOR`, `_CURSOR_LAT`, `_CURSOR_LON` | From a display: the key `XFER` counts up and gives the place under the cursor, which the unit writes into its scratch pad (that it goes there is an estimate). |
| `L:DO328_LAMP_FMS1_MSG`, `L:DO328_LAMP_FMS1_OFFSET` | The lamps `MSG`, a message waits in the scratch pad, and `OFFSET`. |

The needle's full scale (2, 1 and 0.3 miles), the lead of a turn, the names of the pilot's own places, the page of a
gap, of the alternate and of the choice of procedures are estimates, marked in the code. Seen in the sim (2026-12-31):
a route typed in with departure and arrival, drawn on both maps. Airways, holds, the offset, stored plans and the
performance pages have not been tried there yet.

**The rudder limiter** is in two halves that do not know each other. The rudder's travel falls with speed past the
locking of its spring tab (`rudder_elasticity_table` in `flight_model.cfg`, worked out in `tools/package_values.py`).
`kit/limiter.ts` works out from airspeed, power and failures what the screens say of it; no failure changes how far the
rudder moves. The button TEST TAB LOCK, held for 5 seconds, lights ACTR GO (`L:DO328_TEST_TAB_LOCK_ACTR`, from the
systems module) and has the screens show RUDDER LIMITED until 5 seconds after it is let go. Three failures are read by the screens alone, as those of the avionics are:

| Variable | Meaning |
|---|---|
| `L:DO328_FAIL_RUDDER_LIMIT_STUCK` | The limiter stays as it is: amber words below 155 or above 160 knots. |
| `L:DO328_FAIL_RUDDER_LIMIT` | It stops halfway: RUDDER LIMIT FAIL. |
| `L:DO328_FAIL_DOOR_SWITCH` | The switch of a door is broken: DOOR SWITCH FAIL, once airborne. |

**The reference data** chosen on the EICAS menu (`eicas/refs.ts`) goes to the other screens by variables, beside the
speeds (`L:DO328_V1` and so on). The flight displays colour their speed bugs by them:

| Variable | Meaning |
|---|---|
| `L:DO328_REF_RATING` | The part of the flight: 0 none, 1 take-off, 2 climb, 3 cruise, 4 landing, 5 single engine. |
| `L:DO328_REF_FLAPS` | The flaps chosen for the take-off or the landing in degrees, else 0. |
| `L:DO328_REF_TORQUE` | The torque it asks for in percent, 0 for none. |

**The radio management units** both show NAV 1, ADF 1 and heading 1 on their navigation page, as the manual has it. What
one of them watches on any page stands in `small/rmu_watch.ts`: the engine colours and cautions, and whether the EICAS
is dark, for then unit 2 shows the engines by itself. How each shows the traffic is for the map of its own side:
`L:DO328_TCAS_VIEW_1` and `_2` (0 normal, 1 above, 2 below), `L:DO328_TCAS_ABSOLUTE_1` and `_2` (1 for flight levels).
No map reads them yet.

The stored frequencies of each unit, its code and its ADF frequency are kept by the simulator's store for scripts
(`avionics/src/kit/shelf.ts`, which the stored plans use too), under `DO328_RMU_MEMORY_1` and `_2`. The page loads
`/JS/dataStorage.js` for it. That they outlive a flight is an estimate; not tried in the simulator.

**The cockpit of each livery** is kept the same way, under `DO328_STATE:` and the livery's name. The page of the
voltmeters holds a keeper (`avionics/src/kit/state.ts`), also while it is dark. It waits until the flight runs (the
loading and "Ready to fly" screens count for nothing: there a parked aircraft is not yet on the ground), then 8 seconds
of it, and
if the aircraft then stands with cold engines it puts back what `avionics/src/kit/saved.ts` lists: our own switches,
knobs, guards and breakers, signs, volumes, screen dimmers, six exterior lights and the battery and generator switches, and the gallons of each of the six tanks. From then on it writes once a second when
something has changed. With `L:DO328_STATE_FAILURES` at 1 the parts that have failed (`FAULTS` in that list, held to
`systems/core/src/faults.rs` by a test) are kept too; wear is not modelled. `L:DO328_STATE_OFF` at 1 switches it off, `L:DO328_STATE_FORGET` at 1 drops the livery's record
and writes no more in this flight; the tablet sets both. Switches that tell the simulator of themselves by code of
their own (start selectors, cockpit and flood lights, landing lights, de-icing, feathering) are not kept yet. Not tried in the
simulator.

**The flight guidance on the screens and lamps:** the PFD's words, bars, bugs and targets, the bug and altitude of the
MFD, and the lamps of the guidance panel (`lights` in `data/model-behaviours.json`) show what our guidance says, in the
variables `L:DO328_FGC_...` and those of the knobs. `L:DO328_FGC_RUNS` is the switch. As long as it is 0, all of them
show the sim's own autopilot, as
before the module runs. `systems/sim/src/guidance/results.rs` writes them. `pfd/ours.ts`
reads our guidance, `pfd/modes.ts` the sim's, and `pfd/words.ts` has the words by their number; a test compares them with
`systems/core/src/guidance/words.rs`.

The letters are strokes of our own: no font file is needed.

To change a screen, with Node 24 or newer, in `avionics/`:

```
npm ci                                     # once: the TypeScript compiler and the bundler
npm run picture -- pictures pfd            # pfd1_cruise.png and the others, one a sample
npm test
npm run build                              # checks the types and writes the pages; commit them too
```

The built pages are in git, so the aircraft builds without Node. `tests/avionics_test.py` compares the sum in their
`sources.txt` with today's sources and fails when they are out of date. All fourteen screens draw in the sim on
our own power, seen on 2026-12-30. The sim takes a new picture of a page only when a style or an element of it changes:
paint on a canvas does not count, so `kit/sim.ts` changes a style after each picture.

## The tablet

The app "Do 328 systems" shows on the sim's own tablet (EFB) what the systems do. It works nothing out itself: every
state and number is a variable that `systems/sim/` writes. Only the pages for the ground, the load and the runway show
states of the simulator's own (`GIVEN` in `ground.ts`, `LOADED` in `load.ts`, `AROUND` in `runway.ts`). The load sheet changes the simulator's stations and
tanks at once, and only while the aircraft is parked. The simulator's own tablet page of the weights is known not to
follow such a change ([its forum](https://devsupport.flightsimulator.com/t/17939)).

**The page Runway** says what speeds a take-off or a landing has and how much runway it needs. Its sums are in
`tablet/src/runway.ts`, the torque in `avionics/src/kit/torque.ts`, which the torque bug of the engine screen uses too.
The landing is read off the charts of the operating manual. For the take-off no chart was found: the sum is fitted to the
one known distance and to the manual's example of an airport table, which it gives back within 2.5 %. The speeds between
the few known ones are estimates, and so is that VREF of flaps 20 is 8 kt over that of flaps 32.

| Path | What it holds |
|---|---|
| `tablet/src/app.ts` | The app as the tablet takes it. `tablet/src/sim.ts` reads and writes the sim's variables and stored settings. |
| `tablet/src/frame.ts`, `tablet/src/screen.ts` | The frame round the pages as plain data, and what puts it on the glass. |
| `tablet/src/kit/` | The drawing kit: `scheme.ts` (what a schematic is), `geometry.ts` and `draw.ts` (its picture), `details.ts` (what a tap opens), `letters.ts` (what fits into a box), `breakers.ts` (the breakers, and what has power), `sides.ts` (left and right as in a mirror), `tree.ts` (data to elements), `alive.ts` (whether the module runs). |
| `tablet/src/pages/` | The pages; `index.ts` lists them. `electrics/`, `fuel.ts`, `hydraulics.ts`, `air.ts` and `engines.ts` are schematics, `ground.ts` with its picture `ground_plan.ts` has the doors and the airport's vehicles, `load.ts` with its picture `load_picture.ts` is the load sheet, `brief.ts` with `src/simbrief.ts` its load from SimBrief, `runway.ts` with `src/runway.ts` works out take-off and landing, `failures.ts` with its list `failure_list.ts` breaks and repairs parts, `aircraft.ts` is the choice between clean and dirty. |
| `tablet/tools/` | `build.mjs` builds the app, `picture.mjs` draws it in a headless browser, `preview.mjs` makes a page to click through. |
| `tablet/test/` | The tests. `stands.ts` has made-up stands for the page about the ground, `answers.ts` a made-up answer of SimBrief, `scenes.json` made-up flights, written by the built module: `TABLET_SCENES=1 node --test systems/scenes.test.mjs`. |

**A new page** is a schematic as data: parts with their place on a grid, wires with their corners, and for each the
variables that tell its state. Write it as `tablet/src/pages/fuel.ts` does and give it to its page in
`tablet/src/pages/index.ts` as `scheme`. The tests then check it for wires without an end, boxes that cover each other,
words that do not fit, and variables that the module does not write. What the page needs and the module does not write
yet goes into that system's `results.rs` in `systems/sim/src/`: the app must not work out what a system does.

**States** have a colour, a sign and a word each: live, ready, dead, fault. Each page has its own words for the first
three (`words`). In fuel, oil and air (`flows`) a line is live only when something moves through it. What has no
electric power is off, not broken, whatever the lit words in the cockpit say. The app also says when the module does
not run (`L:DO328_SYSTEMS_STEPS` is 0) or stands still.

**The ground.** A button gives the simulator an order: the doors by `INTERACTIVE POINT GOAL`, vehicles by its events.
Which vehicles may come stands in `[SERVICES]` of `aircraft.cfg`: one that is not named there never does. There are no
jetway and no steps, since the passenger door has its own stairs. The simulator does not say where fuel truck, baggage
loader and catering are, so the page shows a call for two minutes and then forgets it.

**Clean or dirty** is `L:DO328_DIRT`, 0 or 1. The app writes it, and stores the choice in the sim under `do328.dirt`. It
sets it when the tablet starts, not only when somebody opens the app.

To change the app, with Node 24 or newer, in `tablet/`:

```
npm ci                                     # once
npm run picture -- pictures                # one picture a state
npm run preview                            # pictures/preview.html, for a normal browser
npm test
npm run build                              # checks the types and writes the app; commit it too
```

The tablet looks for apps in `html_ui/efb_ui/efb_apps/`. Folder, script and the app's internal name have to be the same,
`Do328Systems`, or it leaves the app out. It is shown for aircraft with our `atc_model` only (`compatibleAircraftModels`).
The app keeps to the
[public contract](https://docs.flightsimulator.com/msfs2024/retail/programming-apis/efb/electronic-flight-bag-api/) of
the tablet's app class and uses the two globals that the tablet has; it brings no library along.

**The tablet in the cockpit** is the simulator's own, the 8.3 inch one, on a holder at the captain's side wall. By the
[documentation](https://docs.flightsimulator.com/msfs2024/retail/models-and-textures/modeling/aircraft/cockpit/adding-an-efb/)
it hangs on a node. Three files share its place, `TABLET` in `tools/blender/cockpit/places.py`:

- `tools/blender/cockpit/tablet.py` builds the holder. It is 5 cm from the wheel at any travel and 3 cm from what else
  is there. The tablet stands upright, about 140 by 198 mm.
- `tools/model/tablet.py` puts the node `ATTACH_POINT_EFB` into the base model and the section into
  `attached_objects.cfg`. `TURN` and `MOVE` there change its place; run `python tools/model/modular.py` after that. No
  new model is needed. The library's folder is `Asobo_Tablet_Generic_8_3`, not `Asobo_Tablet_Generic` as the page has
  it. A name that the simulator does not know makes it leave out the whole aircraft, though the build says "0 failed":
  search the console for "SimAttachment".
- `CTL_TABLET`, the button on the tab above the glass, puts the tablet away and brings it back. It turns the
  simulator's own variable over, the one its templates for the tablet use.

A click on the rubber boot at the foot of a control column puts that column with its wheel out of sight, or back, so
that it does not cover the screens: `L:DO328_YOKE_HIDDEN_L` and `_R`. The page Aircraft of the tablet app has a button
for each too. The rows `hidden` in `data/model-behaviours.json` say which nodes go.

The view "Tablet" looks at the tablet (`tools/package_cameras.py`). In the simulator it is
in its holder and its pages work by touch. The button has not been tried there yet.

## Numbers of the real aircraft

A number that describes the real aircraft is typed once, in `data/do328-110.json`, with its unit (SI), its
source and its confidence. Everything else reads it through `tools/datasheet.py`, which converts to the unit a
config file wants. `tests/datasheet_test.py` checks the file's shape and that `docs/AIRCRAFT.md` is up to date.

## Checking the performance

`python tools/check_performance.py` reads `flight_model.cfg` and `engines.cfg`, works out the figures a pilot would
notice (stall, cruise, climb, ceiling, fuel flow, range, take-off) and prints each beside the published one, in about a
second. **It is not the simulator:** it shares the simulator's inputs, not its physics.

- **To try a number** without changing a file, write it behind the command as `SECTION/key=value`:
  `python tools/check_performance.py AERODYNAMICS/drag_coef_zero_lift=0.03`. More than one is fine.
- **For a pull request** that tunes numbers, `--markdown` prints the table to paste under "Tuning", before and after.

`data/performance-targets.json` holds what it compares:

| Part | What it holds |
|---|---|
| `figures` | The figures. `target` is a name in the data sheet, where the value and its source are; without one there is nothing published to compare with, and `point` picks the value out of a table there. `tolerance` is in percent; with `at_least` the published figure is a limit, and more is right too. Each figure is worked out at the weight, speed and propeller setting of the published one. |
| `known_off` | The figures that are known to be outside their tolerance, each with the issue it belongs to and the reason. `tests/performance_test.py` fails when a figure goes out that is not here, and when one that is here comes back in. A tolerance is not widened to get rid of an entry. |
| `assumptions` | What neither the config files nor the SDK's pages give, each with how it was estimated. |
| `sim` | What was read in the sim, to see how far the check can be trusted. If the two disagree, the sim is right, and the check is what must change. |

What the check knows and does not know:

- **Engine:** the SDK's formula for the torque of a turboprop, with the tables and scalars of `engines.cfg`, or the
  SDK's defaults where a key is missing. Fuel is one assumed amount for each hp and hour.
- **Propeller:** `engines.cfg` has no table of its efficiency, and the SDK does not give the formula that the sim uses
  without one. So it is the ideal propeller of momentum theory with assumed losses. With `prop_uselegacytables` the
  check stops and says that it cannot read those tables.
- **One engine:** a feathered propeller and the rudder add one assumed amount of drag (`one_engine_drag`), worked out
  from the manual's level speeds. So the level speeds on one engine test the shape of the drag, not that amount.
- **Landing:** approach, flare and braking by textbook assumptions, from 50 ft to standing still.
- **Left out:** trim drag, the drag of the propellers at ground idle, the propellers' wash over the wing, wind, and the
  distance to stop in a take-off that is broken off.

## Checking the aerodynamics with AVL

`python tools/run_avl.py path/to/avl` writes the aircraft as the input of AVL (`tools/avl_model.py`), runs it and holds
the result against known figures. AVL is Drela and Youngren's vortex lattice program (GPL); it is not in this repository
and the CI does not have it. It builds from source with gfortran and X11's development files, and runs without a
display.

- **Shared inputs:** the surfaces are placed by the formulas of `tools/package_values.py` and take their angles and
  sweeps from the template of `flight_model.cfg`.
- **First an elliptical wing:** theory knows its answer, so a wrong build or a wrong reading shows there.
- **Left out:** viscosity, the stall, the propellers' wash, flaps, gear and natural modes; the fuselage is a round body
  that AVL only estimates, so `--no-body` runs without it.
- The derivatives are in the data sheet (`aero.avl_derivatives`) as estimates. Nothing in the config uses them.

## Checks for the config files

`tools/checks.py` reads the aircraft project (the folder `project/`) and lists what is wrong
with its files. It reads them only: it cannot say that the simulator accepts them.

| Check | What it asks |
|---|---|
| Well formed | Every `.cfg`, `.xml`, `.json` and `.loc` parses. No section or key is there twice. A `.cfg` has `[VERSION]` with `major` 1 or more. |
| Complete | The files, sections and keys that the SDK documentation calls mandatory are there. |
| Traps | The package takes and puts the aircraft in `SimObjects/Airplanes/Do328-110`, and nothing is left from the 2020 sim (`[VARIATION]` or `[LOADING]` in `aircraft.cfg`, a `sound.cfg`). The sim reports none of these. |
| Lights | Each light in `systems.cfg` has the keys it needs, and its `Index` is there. `Index` counts the circuits of the light's own type; it is not the number of the `circuit.N`. With 0 or none, every light circuit switches the light. |
| Electrics | Each supplier, generator, external power, consumer and circuit in `systems.cfg` has the numbers that the SDK documentation calls required, and only a bus is on more than one line. The simulator crashed on a file that lacked some. |
| Names | Each tank, pump, line and bus has a name of its own, and a name that another part refers to is there. |
| Mirrored | A seat, wheel, tank, engine or light on one side has its other half at the same place on the other side. |
| Consistent | What is written in several places, such as the number of engines, is the same in all of them. |
| True to the aircraft | A value that the data sheet holds equals it in the key's unit, within a tolerance. |
| Generated files | Each file a tool writes is what the tool writes now. |

A problem names the file, the line, the section, the key, the value found and the value wanted:
`project/.../aircraft.cfg:14: [GENERAL] icao_engine_count: found 3, wanted 2 (...)`.

The simulator merges a modular aircraft from `common`, the attachments and a preset. So a mandatory file or key
may be in any of the three, and is looked for once for each preset.

`tests/package_test.py` runs every check on the real project.
`tests/checks_test.py` builds a small good project and breaks it once for each kind of fault.

To check one more thing, add a row to a table in `tools/check_tables.py` and a broken project for it in
`tests/checks_test.py`. A row of the complete check ends with the SDK page that calls the thing mandatory. A new
kind of check is a function that takes the project folder and returns sentences, added to `CHECKS` in
`tools/checks.py`.

## How a model is made

A script writes the 3D model; no modelling program is used. `python tools/make_model.py` writes every file
below, and `python tools/make_model.py --check` (run by `tests/placeholder_test.py`) fails when one is out of
date. Today the model is a placeholder: a rough shape with the real length, span and height from the data
sheet. The real airframe is issue #25; its body is measured (see the next part) but not in the model yet.

![The placeholder from the side](media/placeholder_side.png)
![The placeholder from above](media/placeholder_top.png)
![The placeholder from the front](media/placeholder_front.png)

The three pictures are drawn by `tools/model/views.py` from the written glTF files, not by the sim.

**Axes**, as measured in the SDK's sample aircraft: **+Y is up, the nose points to +Z, the left wing to +X**,
in metres. A triangle's front is the side from which its corners run counter-clockwise. In the placeholder the
middle of the fuselage's tube is y = 0 and the wing's quarter chord is z = 0.

| File | What it is |
|---|---|
| `project/PackageSources/SimObjects/Airplanes/Do328-110/common/model/model.cfg` | Names `exterior.xml` as the outside model. There is no inside model yet. |
| `project/PackageSources/SimObjects/Airplanes/Do328-110/common/model/exterior.xml` | The levels of detail, nearest first, and the sim's rudder template with `ANIM_NAME` `rudder_percent_key`. |
| `project/PackageSources/SimObjects/Airplanes/Do328-110/common/model/Do328_LOD00.gltf`, `project/PackageSources/SimObjects/Airplanes/Do328-110/common/model/Do328_LOD00.bin` | The near model. |
| `project/PackageSources/SimObjects/Airplanes/Do328-110/common/model/Do328_LOD01.gltf`, `project/PackageSources/SimObjects/Airplanes/Do328-110/common/model/Do328_LOD01.bin` | The far model: the same parts with fewer triangles. |
| `project/PackageSources/SimObjects/Airplanes/Do328-110/common/texture/Do328_Placeholder_albd.png` | The colour texture: arrows and the word UP. |
| `project/PackageSources/SimObjects/Airplanes/Do328-110/common/texture/Do328_Placeholder_comp.png` | Occlusion (red), roughness (green) and metal (blue), one flat value. |
| `project/PackageSources/SimObjects/Airplanes/Do328-110/common/texture/*.png.xml` | One side file per texture: the slot of the material it fills. |

- **The format** is glTF 2.0 as a `.gltf` and one `.bin`, in the form the SDK's sample aircraft has: 32-bit float
  positions, normals and texture coordinates, 16-bit indices (a part with more than 65,535 vertices is split),
  `ASOBO_normal_map_convention` on the asset, `ASOBO_unique_id` on every node, one standard material without
  an extension. `tests/gltf_test.py` holds the keys and extensions seen in the sample and fails when the writer
  emits another.
- **Parts** are nodes with plain names: `AIRCRAFT` holds `FUSELAGE`, `WING`, `NACELLE_L`, `NACELLE_R`, `FIN`,
  `TAILPLANE`, `GEAR` and `RUDDER_PIVOT`, which holds `RUDDER`. Each shape is built as its left half and
  mirrored (`tools/model/shapes.py`).
- **A moving part** is an animation that turns a helper node, and its name is the `ANIM_NAME` in `exterior.xml`.
  The sim plays it by percentage: the first key is 0 %, the last 100 %. The rudder's keys are full left
  (trailing edge towards +X), straight, full right, as in the sample's own rudder.
- **The texture** shows which way round the sim lays it. As the files are written, the arrows point to the sky
  on the sides of the fuselage and of the fin, where UP reads normally from either side, and to the nose on top
  of the wing and of the tailplane.
- **The same input gives the same bytes.** Numbers are rounded to six decimals before they are stored, because
  the last bits of a calculation differ between machines.

The tests check the format's rules and the shape. They cannot tell whether the sim accepts the files or how it
shows them: that is the first build, issue #7.

## From Blender to the sim

![The aircraft with its doors open](media/aircraft_doors.png)
![The aircraft with its wheels up](media/aircraft_flight.png)
![The cockpit](media/aircraft_cockpit.png)

The pictures are from Blender, with the textures that the sim gets.

The real aircraft is modelled by scripts in Blender, one per part (`tools/blender/<part>/build.py`). This builds all of
them and writes the sim's files:

```
blender -b --factory-startup --python-exit-code 1 -P tools/blender/build_aircraft.py -- [parts] [--out FOLDER] [--install]
```

Without `--out` the files go to `.local/parts/export/aircraft/`, laid out as the aircraft's folder in `project/`. With
`--install` they then take the placeholder's place in a fresh copy of the project, `build/project/`
(`tools/model/install.py` does the same alone). Open `build/project/Do328.xml` in the sim to build the package with the
real model. Git ignores that folder: the pictures are far bigger than all the rest of the repository, and the scripts
make them again. `project/` keeps the placeholder. Only the model's own files are replaced: glTF files, pictures, their
XML and `attached_objects.cfg`; of the other configs only `engines.cfg` changes, by the lines that name the propellers.

- The simulator draws only the side that a face looks to, Blender's pictures show both. The build therefore counts
  closed shapes that are inside out (`tools/blender/look.py`); open sheets it cannot judge.
- **One model per part.** The sim picks a level of detail by its number of vertices, so a heavy aircraft in one file
  would show its best level only when it fills the screen. Each part (body, wing, tail, nacelle, propeller, gear,
  cockpit, seats, panels, cabin) is a SimAttachment with its own levels in `attachments/swinir/<Part>/model/`, and
  `attached_objects.cfg` hangs them on an empty base model. The seats are apart from the cockpit's room only because
  one file may hold 250,000 vertices; both share the room's picture of baked shade.
- **Levels of detail.** `levels.py` leaves out small objects and decals and thins the rest; `far.py` makes the last
  level, a few smooth lumps of at most 100 triangles. `modular.py` works out from the vertices at which height on
  screen a level may show.
- **Propellers** become one skinned mesh a side with a bone for each blade. `install.py` names the mesh nodes in
  `engines.cfg`, and the sim turns and blurs them. **Gear legs** get one animation: up to down in the first half, hanging
  to pressed in the second. **Tyres** stay still and their texture slides.
- **Drawn on the finished scene.** Livery, lettering, the panes' vertex colours and the baked shade of gear and cockpit
  room need all parts, so `build_aircraft.py` makes them last. The shade is a picture on a second set of texture
  coordinates, in the nearest level only; `textures/bake.py` keeps its pieces apart and evens out where they
  meet. All other pictures come from `tools/blender/textures/make.py`, which the build runs for those that are missing or
  older than its scripts.
- **What hands touch.** Yokes, columns, tiller, pedals, levers, the lever drum, the hand pump's cover and the belts'
  buckles share one picture `TOUCHED`, on which each of their faces has a place of its own. `textures/touched.py` lays it
  out and bakes edges and corners, `touched_look.py` paints wear, grease and dirt where they belong. Its grain is drawn
  in space, so there are no seams. Add a thing to `WANTED` in `touched_faces.py` to put it there; all share the same
  pixels.
- **Smooth from close by.** The lining, the yokes and the cushions take their normals from the shape they were made of
  (`cockpit/smooth.py`), not from their triangles, and are unrolled for an even grain.
- **A seal where two parts meet.** The glareshield's face runs into the lining. `panels/seal.py` finds the line where
  they cut each other in the finished scene and lays a rubber bead on it, so the cockpit is built before the panels.
- **Dust where shoes get to.** `cockpit/dirt.py` lays patches of `DECAL_DIRT` at the foot of the consoles, the racks and
  the door. They are always there: `L:DO328_DIRT` is for the outside.
- **Paint and dirt are apart.** `livery.py` draws the clean paint in one of the schemes of `design.py`: `blank`, all
  white, is what the aircraft wears without a livery, `house` is an example with colours. The dirt of `wear.py` is a
  picture of its own on the same texture coordinates, so that it fits every livery. It lies 0.3 mm over the paint as
  a node `<NODE>_WORN` in the three nearest levels, farther off on large parts only. `L:DO328_DIRT` says how much of
  it shows: 0 clean, 1 dirty (`dirt` in `data/model-behaviours.json`). The pictures have 4096 pixels a side, about
  4 mm each. `livery.py --fine` draws the colour in 8192 for computers with much video memory.
- **The registration is the sim's.** On each side of the rear body lies an empty piece (`marks.py`) of the material
  `DECAL_REGISTRATION`, on which the sim writes the registration that its user has chosen. No livery has marks painted
  in. The exact place and size are an estimate.
- **Few materials.** Every material costs the sim time, and the documentation allows 65 for the whole interior. `JOINED`
  and `JOINED_INSIDE` in `looks.py` list those that are painted as another of nearly the same colour. Inside, a material
  that covers little of a part has no baked shade, so that it is one with that of the panels and the cabin.
- **Few pieces.** Each material on each node is a draw call. `tints.py` makes one white material of all that differ in
  colour only, such as the plastics, and gives the vertices the colour. From the third level on all paints are one and
  all metals another, later there is one for both. `model_files.py` counts the pieces of each level.
- **Behaviour code** is written from the two tables in `data/`. A control that the sim knows nothing of keeps its state
  in a variable `L:DO328_<NAME>`. The `about` texts in the tables explain the fields of a row.
- **Lights on the panels.** Each word or mark that lights by itself is an object `PANELS_LEGEND_<CONTROL>_<WORD>` with
  the property `glow` = `LEGEND` and becomes a node of its own; it is nearly black until it is lit. Its code is a row of
  `lights` in `data/model-behaviours.json`, follows from `toggle` of its button, or reads `L:DO328_<CONTROL>_<WORD>`.
- **Lettering** that stands still is one node for each knob that dims it, `PANELS_LETTERS_<KNOB>`; `dimmer()` in
  `tools/blender/panels/places.py` says which knob that is. Lettering on a moving part follows the rows of
  `lettering`. At night the overhead shines orange and the breakers' name strips yellow-green, with their white lines:
  `night.py` there gives each label its `light`, and `labels.py` draws it into the emissive picture.
- **Which side makes light.** The lamps in the model only glow: they light up nothing. Their code reads
  `LIGHT ... ON` of their circuit. The light that falls on the ground, the wing, the fin, the panels and the cabin
  comes from the `lightdef` lines of `systems.cfg`, one for each lamp and in the same place (`tools/package_lights.py`:
  move both together). None of them names a mesh to make glow, so nothing shines twice. The dimmer knobs send their
  place to potentiometers 1 to 13. Lettering glows by our own variable of the knob; the light that it throws hangs on
  the potentiometer. The lamps on the nose leg and in the steps move, so the part brings their `lightdef` in a
  `systems.cfg` of its own, with the node it hangs on: `part_lights` in `data/model-behaviours.json`. Potentiometers 14
  to 16 put them out while the gear is up or the door is shut. The two on the nose leg share the simulator's one taxi
  circuit, but each asks for its own breaker's feed: `L:DO328_POWER_TAXI_LH` and `_RH`.
- **Doors inside.** A click on the leaf of the cockpit's or the lavatory's door turns `L:DO328_DOOR_COCKPIT` or
  `L:DO328_DOOR_LAVATORY` over: `click` in the row of the animation.
- **Checks.** `python tools/model/model_files.py <folder> [texture folder]` lists what does not agree between glTF,
  XML and textures. It knows the documentation, not the sim: `check` in the table and `CHECK` in `looks.py` mark what
  a person has to look at in the sim.

### A livery

1. Add a scheme to `SCHEMES` in `tools/blender/textures/design.py`: a function that gives the colour of each place on
   the aircraft. A real operator's name or colours need the owner's yes in an issue first.
2. Draw it on the saved scene:
   `blender -b FILE.blend -P tools/blender/textures/livery.py -- --scheme house --out FOLDER`
3. Pack it into the project: `python tools/model/pack_livery.py FOLDER house "House colours"`

The livery stands in `liveries/swinir/<name>/` of the aircraft with its `livery.cfg`, its two colour pictures and three
thumbnails, which are the aircraft's own until `FOLDER` has some of these names. All other pictures come from
`common/texture/`. The simulator lists liveries only, so the packer also writes `liveries/swinir/white/`, without
pictures: the plain white aircraft stays a choice beside the painted one.

### The paint kit

What painters download: `Do328-paintkit-<version>.zip`, which every build of the project keeps beside it
(`.github/workflows/build.yml`).

1. Draw the sheets from the built aircraft (about 10 minutes on four cores):
   `blender -b .local/parts/aircraft.blend -P tools/blender/textures/paintkit.py`
2. Pack them: `python tools/model/pack_paintkit.py`

In the ZIP: for each sheet a PSD of 8192 by 8192 pixels with the paint area, an empty layer to draw in, shade, metre
grid, faces, seams, windows, part edges, the places of the registration and the parts' names, and the same layers as
PNG files; `LICENSE`; a guide; and a livery project for the SDK's project editor. An agent built that project with test
pictures in the simulator, which then offered the livery; no painter has used the kit yet. The guide's words are in
`pack_paintkit.py`.

**The sheets' layout is a promise to painters.** A change to `tools/blender/paint.py` or to the texture coordinates of
a painted part moves their work: say so in the release notes. Every box of the wings' sheet is drawn as seen from its
side with the nose up, so that lettering reads as drawn; on the body's sheet the right side stands upside down.

## How the real shape is measured

No plan of the outside is free to use, so `data/airframe-shape.json` holds a shape measured from photos on
Wikimedia Commons. The photos are not in the repository; the file has the page of each one.

![The measured body from the side](media/airframe_side.png)
![The measured body from above](media/airframe_top.png)
![The measured body from the front](media/airframe_front.png)

- **Points** are places that are easy to find on every aircraft: cabin windows, corners of the windscreen, wing
  tip, wheels. Each has (metres left of the middle plane, above the row of windows, behind the nose).
- **Marks** are where those points were seen in each photo, in pixels, read by eye.
- **Cameras** are solved, not known: `python tools/fit_airframe.py --write` moves the cameras and the points
  together until every point shows at its mark. Three sizes are held, under `known`: the certified length and
  half span, and the width at the windows (from the cabin section the manufacturer printed).
- **Outlines** are up to 90 places a photo on the edge between the body and what is behind it. They were found
  outside the repository, as the strongest edge near the body's outline.
- **Curves** describe the body: its top, bottom and half width, how square its section is, and the same for the
  fairings over the wing and round the main landing gear. The same tool moves their knots until the body's
  outline runs through the outlines of all photos. Where no photo shows the skin (under the wing's root, behind
  the wheels) they are a smooth guess. Where the wing's fairing ends was read from the manufacturer's printed
  plan, because the start of the fin hides it in the photos.

To add a photo, add its page, size and marks with a rough camera, then run the tool. `tests/airframe_test.py`
checks that marks, outlines and sizes agree with the file. It cannot tell what no photo shows.

The model's skin differs from these curves round the windscreen (`tools/blender/body/flats.py`). The four panes
are flat between their corners, and round them the skin bends as little as it can between the panes and the
curves. The same file says where the wipers are parked on the frame and how far they sweep.
`tests/airframe_test.py` measures the smoothness, the panes and the blade against that skin.
