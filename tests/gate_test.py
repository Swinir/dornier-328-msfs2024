"""Tests for .github/review/gate.py: when a reviewed pull request may merge by itself."""
import json
import os
import subprocess
import sys
import tempfile
import unittest

GATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".github", "review", "gate.py")
FINE = json.dumps({"verdict": "merge", "summary": "Small and tested."})


def gate(**given):
    values = dict(VERDICT=FINE, FILES="tools/cfg.py\n", LABELS="", DRAFT="false",
                  TESTED_BASE="abc", MAIN_NOW="abc", TOO_BIG="")
    values.update(given)
    with tempfile.TemporaryDirectory() as temp:
        comment = os.path.join(temp, "comment.md")
        done = subprocess.run([sys.executable, GATE, comment], env=dict(os.environ, **values),
                              capture_output=True, text=True, check=True)
        with open(comment, encoding="utf-8") as file:
            return done.stdout.strip(), file.read()


class GateTests(unittest.TestCase):
    def held(self, word, **given):
        decision, comment = gate(**given)
        self.assertEqual(decision, "hold", given)
        self.assertIn(word, comment)

    def test_a_good_pull_request_merges(self):
        decision, comment = gate()
        self.assertEqual(decision, "merge")
        self.assertIn("Small and tested.", comment)

    def test_the_reviewer_can_hold_it(self):
        verdict = json.dumps({"verdict": "hold", "summary": "One bug.", "findings": [
            {"file": "tools/a.py", "line": 12, "problem": "divides by zero"}]})
        self.held("`tools/a.py:12` divides by zero", VERDICT=verdict)

    def test_no_clear_verdict_holds(self):
        for verdict in ("", "not json", "[]", json.dumps({"summary": "?"}), json.dumps({"verdict": "yes"})):
            self.held("no verdict", VERDICT=verdict)

    def test_too_big_to_review_holds(self):
        self.held("too big", VERDICT="", TOO_BIG="true")

    def test_the_gates_are_left_to_a_person(self):
        for path in (".github/workflows/review.yml", ".claude/settings.json", "CLAUDE.md", "CONTRIBUTING.md",
                     "tests/ci.sh", "tests/gate_test.py", "tests/guard_test.py"):
            self.held(path, FILES="tools/cfg.py\n%s\n" % path)
        self.assertEqual(gate(FILES="docs/AIRCRAFT.md\ntests/cfg_test.py\n")[0], "merge")

    def test_a_label_a_draft_or_a_moved_main_holds(self):
        self.held("`hold` label", LABELS="task\nhold\n")
        self.held("draft", DRAFT="true")
        self.held("main has moved", MAIN_NOW="def")
        self.held("main has moved", MAIN_NOW="", TESTED_BASE="")


if __name__ == "__main__":
    unittest.main()
