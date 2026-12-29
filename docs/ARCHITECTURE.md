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
