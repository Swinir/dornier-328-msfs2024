# Claude in this repo

Read [CONTRIBUTING.md](CONTRIBUTING.md) first and follow its flow and working rules.

- Ideas, decisions, designs and plans go in GitHub issues, not in new Markdown files. A task's design and plan
  are written in its issue. Record design talk with the person you work with as comments on the issue it
  belongs to, or open an `idea` issue.
- The docs in the repo (`README.md`, `docs/*.md`) describe the files. Update them in the same pull request as
  the files they describe.
- You cannot run the simulator. Never say that something works in the sim unless a person built it and flew it
  there: say what the tests checked, and list what is left to check in the sim.
- Work on your own and ask only when truly blocked.
- Run `tests/ci.sh` before every commit (a commit of Markdown files alone may skip it). Work on a branch per
  issue and open a pull request. Never force-push. Push your branch and open the pull request on your own.
  Merge only when the person you work with says so.
