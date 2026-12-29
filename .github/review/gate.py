"""Whether a reviewed pull request may merge by itself. Prints "merge" or "hold" and writes the comment
to the file named. The workflow runs main's copy of this file, never the pull request's.

Given by the workflow: VERDICT (the review as JSON), TOO_BIG, FILES and LABELS (one per line), DRAFT,
TESTED_BASE (main as the tests saw it) and MAIN_NOW.
"""
import json
import os
import sys

# What decides how things get into main. A person merges changes to these.
GATES = (".github/", ".claude/", "CLAUDE.md", "CONTRIBUTING.md", "tests/ci.sh", "tests/gate_test.py",
         "tests/guard_test.py")


def review_of(text):
    try:
        review = json.loads(text)
    except ValueError:
        return {}
    return review if isinstance(review, dict) and review.get("verdict") in ("merge", "hold") else {}


def reasons(review, given):
    """Why this must wait for a person. Nothing means it may merge."""
    found = []
    if given.get("TOO_BIG") == "true":
        found.append("The change is too big to review automatically.")
    elif not review:
        found.append("The review gave no verdict.")
    elif review["verdict"] == "hold":
        found.append("The review asks to hold it.")
    gates = [f for f in given.get("FILES", "").splitlines() if f.startswith(GATES)]
    if gates:
        found.append("It changes what guards main: %s." % ", ".join("`%s`" % f for f in gates))
    if "hold" in given.get("LABELS", "").split("\n"):
        found.append("It has the `hold` label.")
    if given.get("DRAFT") == "true":
        found.append("It is a draft.")
    if not given.get("TESTED_BASE") or given.get("TESTED_BASE") != given.get("MAIN_NOW"):
        found.append("main has moved since the tests ran: update the branch.")
    return found


def comment(review, found):
    blocks = ["### Claude review"]
    if review:
        problems = []
        for item in review.get("findings") or []:
            where = item.get("file", "?") + (":%s" % item["line"] if item.get("line") else "")
            problems.append("- `%s` %s" % (where, item.get("problem", "")))
        blocks += [str(review.get("summary", "")), "\n".join(problems)]
    if found:
        blocks += ["**Not merged. A person decides:**", "\n".join("- " + why for why in found)]
    else:
        blocks.append("**Merging.**")
    return "\n\n".join(b for b in blocks if b) + "\n"


def main(path):
    review = review_of(os.environ.get("VERDICT", ""))
    found = reasons(review, os.environ)
    with open(path, "w", encoding="utf-8") as file:
        file.write(comment(review, found))
    print("hold" if found else "merge")


if __name__ == "__main__":
    main(sys.argv[1])
