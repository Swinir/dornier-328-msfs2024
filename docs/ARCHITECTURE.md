# Layout of the repository

This describes the files as they are now. When a pull request adds or moves files, it changes this page too.

| Path | What it holds |
|---|---|
| `README.md` | What the project is and where it stands. |
| `CONTRIBUTING.md` | How the work is done: issues, claiming, tests, review, working rules. |
| `CLAUDE.md` | What a Claude session reads first. It points to `CONTRIBUTING.md`. |
| `docs/` | Pages that describe the files in the repository. |
| `docs/AIRCRAFT.md` | The real aircraft's numbers as tables. Written by `tools/make_aircraft_doc.py`; never edited by hand. |
| `data/do328-110.json` | The real aircraft's numbers, each with its source and confidence. The one place they are typed. |
| `tools/datasheet.py` | Reads the data sheet and converts units: `get("geometry.wingspan", "ft")`. |
| `tools/make_aircraft_doc.py` | Writes `docs/AIRCRAFT.md` from the data sheet; `--check` says whether it is up to date. |
| `tools/cfg.py` | Reads the simulator's `.cfg` files: sections, keys, lists, tables and numbered entries, with their lines. |
| `tools/checks.py` | Checks the aircraft project's files without the simulator: `python tools/checks.py` lists what is wrong. |
| `tools/check_files.py` | The two checks on the files as they stand: each one parses, and what is mandatory is there. |
| `tools/check_tables.py` | What the checks ask for, as tables. One more thing to check is one more row. |
| `tools/make_model.py` | Writes the 3D model, its textures and three pictures of it; `--check` says whether they are up to date. See [How a model is made](#how-a-model-is-made). |
| `tools/placeholder.py` | The placeholder aircraft: its shape, its texture and its rudder's animation. |
| `tools/model/` | What a model is made with: `mesh.py` and `shapes.py` (surfaces), `gltf.py` (the writer), `reader.py` and `rules.py` (reading back and checking), `png.py` and `views.py` (pictures), `simfiles.py` (the sim's side files). |
| `project/PackageSources/SimObjects/Airplanes/Do328-110/common/model/` | The model: `model.cfg`, `exterior.xml` and the glTF files. Written by `tools/make_model.py`; never edited by hand. |
| `project/PackageSources/SimObjects/Airplanes/Do328-110/common/texture/` | The model's textures, each with its `.png.xml` side file. Written by `tools/make_model.py`; never edited by hand. |
| `docs/media/` | Pictures these pages and pull requests show. `placeholder_*.png` are written by `tools/make_model.py`. |
| `tests/ci.sh` | Runs every test suite. The Claude hooks ask for it before a commit. |
| `tests/*_test.py` | The `python` suite: one `unittest` file per thing it checks. |
| `.claude/` | The Claude Code hooks that hold a session to `CONTRIBUTING.md`. |
| `.github/ISSUE_TEMPLATE/` | The forms for an idea, a task and a bug. |
| `.github/workflows/` | `tests.yml` runs the tests; `review.yml` reviews and merges pull requests. |
| `.github/review/gate.py` | Decides whether a reviewed pull request may merge by itself. |

## The aircraft package

There is none yet. Its layout is decided in the issues of milestone `1. Foundations` and is described here once
it exists.

## Tests

`tests/ci.sh` runs suites; each suite is a name and a command in its `RUNS` table. Today there is one:

| Suite | What it runs |
|---|---|
| `python` | Every `tests/*_test.py`, with `python -m unittest`. |

When all suites pass, `ci.sh` stamps the files it tested (`.claude/hooks/guard.py stamp`). The commit hook
compares that stamp with the files about to be committed.

## Numbers of the real aircraft

A number that describes the real aircraft is typed once, in `data/do328-110.json`, with its unit (SI), its
source and its confidence. Everything else reads it through `tools/datasheet.py`, which converts to the unit a
config file wants. `tests/datasheet_test.py` checks the file's shape and that `docs/AIRCRAFT.md` is up to date.

## Checks for the config files

`tools/checks.py` reads the aircraft project (the folder `project/`, once it exists) and lists what is wrong
with its files. It reads them only: it cannot say that the simulator accepts them.

| Check | What it asks |
|---|---|
| Well formed | Every `.cfg`, `.xml`, `.json` and `.loc` parses. No section or key is there twice. A `.cfg` has `[VERSION]` with `major` 1 or more. |
| Complete | The files, sections and keys that the SDK documentation calls mandatory are there. |
| Consistent | What is written in several places, such as the number of engines, is the same in all of them. |
| True to the aircraft | A value that the data sheet holds equals it in the key's unit, within a tolerance. |
| Generated files | Each file a tool writes is what the tool writes now. |

A problem names the file, the line, the section, the key, the value found and the value wanted:
`project/.../aircraft.cfg:14: [GENERAL] icao_engine_count: found 3, wanted 2 (...)`.

The simulator merges a modular aircraft from `common`, the attachments and a preset. So a mandatory file or key
may be in any of the three, and is looked for once for each preset.

`tests/package_test.py` runs every check on the real project and is skipped while there is none.
`tests/checks_test.py` builds a small good project and breaks it once for each kind of fault.

To check one more thing, add a row to a table in `tools/check_tables.py` and a broken project for it in
`tests/checks_test.py`. A row of the complete check ends with the SDK page that calls the thing mandatory. A new
kind of check is a function that takes the project folder and returns sentences, added to `CHECKS` in
`tools/checks.py`.

## How a model is made

A script writes the 3D model; no modelling program is used. `python tools/make_model.py` writes every file
below, and `python tools/make_model.py --check` (run by `tests/placeholder_test.py`) fails when one is out of
date. Today the model is a placeholder: a rough shape with the real length, span and height from the data
sheet. The real airframe is issue #25.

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
