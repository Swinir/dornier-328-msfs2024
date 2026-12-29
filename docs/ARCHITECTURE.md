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
