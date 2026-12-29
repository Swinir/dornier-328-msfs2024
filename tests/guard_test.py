"""Tests for .claude/hooks/guard.py, run the way Claude Code runs it: JSON on stdin, JSON back."""
import json
import os
import subprocess
import sys
import tempfile
import unittest

GUARD = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".claude", "hooks", "guard.py")


class GuardCase(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        self.addCleanup(temp.cleanup)
        self.temp = os.path.realpath(temp.name)
        self.repo = self.make_repo("plane")

    def make_repo(self, name):
        repo = os.path.join(self.temp, name)
        os.makedirs(os.path.join(repo, "tests"))
        self.write(repo, "tests/ci.sh", "# stamps with .claude/hooks/guard.py\n")
        self.write(repo, "aircraft.cfg", "[VERSION]\n")
        self.write(repo, "README.md", "# Plane\n")
        self.git(repo, "init", "-q", "-b", "main")
        self.git(repo, "add", "-A")
        self.git(repo, "commit", "-q", "-m", "start")
        self.git(repo, "switch", "-q", "-c", "work")
        return repo

    def git(self, repo, *args):
        who = ["-c", "user.name=test", "-c", "user.email=test@example.com"]
        subprocess.run(["git", "-C", repo, *who, *args], check=True, capture_output=True)

    def write(self, repo, path, text):
        with open(os.path.join(repo, path), "w", encoding="utf-8") as file:
            file.write(text)

    def guard(self, *args, data=None):
        env = dict(os.environ, CLAUDE_PROJECT_DIR=self.repo)
        done = subprocess.run([sys.executable, GUARD, *args], input=json.dumps(data) if data else "",
                              capture_output=True, text=True, env=env, cwd=self.repo, check=True)
        return done.stdout.strip()

    def decide(self, tool, tool_input, cwd=None):
        out = self.guard(data={"hook_event_name": "PreToolUse", "tool_name": tool, "tool_input": tool_input,
                               "cwd": cwd or self.repo})
        return json.loads(out)["hookSpecificOutput"]["permissionDecision"] if out else "pass"

    def run_command(self, command, tool="Bash", cwd=None):
        return self.decide(tool, {"command": command}, cwd)

    def passed_tests(self):
        self.guard("stamp", self.guard("tree"))


class CommitTests(GuardCase):
    def test_refused_until_the_tests_passed_on_these_files(self):
        self.write(self.repo, "aircraft.cfg", "[VERSION]\nmajor = 1\n")
        self.assertEqual(self.run_command('git commit -am "change"'), "deny")
        self.passed_tests()
        self.assertEqual(self.run_command('git commit -am "change"'), "pass")
        self.write(self.repo, "engines.cfg", "[VERSION]\n")
        self.assertEqual(self.run_command('git add -A && git commit -m "change"'), "deny")

    def test_markdown_alone_needs_no_test_run(self):
        self.write(self.repo, "README.md", "# Plane, now with words\n")
        self.write(self.repo, "notes.md", "More words\n")
        self.assertEqual(self.run_command('git add -A && git commit -m "docs"'), "pass")
        self.write(self.repo, "aircraft.cfg", "[VERSION]\nmajor = 1\n")
        self.assertEqual(self.run_command('git commit -am "docs and code"'), "deny")

    def test_changes_made_in_the_same_command_are_explained(self):
        command = 'echo "More words" >> README.md && git commit -am "docs"'
        out = self.guard(data={"hook_event_name": "PreToolUse", "tool_name": "Bash",
                               "tool_input": {"command": command}, "cwd": self.repo})
        said = json.loads(out)["hookSpecificOutput"]
        self.assertEqual(said["permissionDecision"], "deny")
        self.assertIn("own command", said["permissionDecisionReason"])
        self.assertNotIn("ci.sh", said["permissionDecisionReason"])
        self.write(self.repo, "README.md", "# Plane\nMore words\n")
        self.assertEqual(self.run_command('git commit -am "docs"'), "pass")

    def test_staging_does_not_spoil_the_stamp(self):
        self.write(self.repo, "engines.cfg", "[VERSION]\n")
        self.passed_tests()
        self.git(self.repo, "add", "engines.cfg")
        self.assertEqual(self.run_command('git commit -m "change"'), "pass")

    def test_never_on_main(self):
        self.passed_tests()
        self.assertEqual(self.run_command('git switch main && git commit -m x'), "deny")
        self.git(self.repo, "switch", "-q", "main")
        self.passed_tests()
        self.assertEqual(self.run_command('git commit -m x'), "deny")
        self.assertEqual(self.run_command('git switch -c fix main && git commit -m x'), "pass")

    def test_never_skips_hooks(self):
        self.passed_tests()
        self.assertEqual(self.run_command('git commit --no-verify -m x'), "deny")
        self.assertEqual(self.run_command('git commit -nm x'), "deny")
        self.assertEqual(self.run_command('git commit -m "-n is only words"'), "pass")

    def test_found_behind_wrappers_and_options(self):
        for command in ('rtk git commit -m x', 'cd tests && git commit -m x',
                        f'git -C "{self.repo}" -c user.name=a commit -m x', 'FOO=1 git commit -m x'):
            self.assertEqual(self.run_command(command), "deny", command)

    def test_words_in_a_message_are_not_commands(self):
        self.assertEqual(self.run_command('echo "git commit; git push --force"'), "pass")
        self.passed_tests()
        message = 'git commit -m "$(cat <<\'EOF\'\nDon\'t git push --force\nEOF\n)"'
        self.assertEqual(self.run_command(message), "pass")
        here = "git commit -m @'\nDon't git push --force\n'@"
        self.assertEqual(self.run_command(here, "PowerShell"), "pass")

    def test_a_branch_from_before_the_hooks_asks(self):
        self.write(self.repo, "tests/ci.sh", "# old\n")
        self.assertEqual(self.run_command('git commit -am x'), "ask")

    def test_other_repositories_are_left_alone(self):
        other = self.make_repo("other")
        self.write(other, "aircraft.cfg", "changed\n")
        self.assertEqual(self.run_command('git commit -am x', cwd=other), "pass")
        self.assertEqual(self.run_command(f'cd "{other}" && git push --force'), "pass")

    def test_worktrees_of_this_repository_are_judged(self):
        tree = os.path.join(self.temp, "second")
        self.git(self.repo, "worktree", "add", "-q", tree, "-b", "second")
        self.assertEqual(self.run_command('git push -f', cwd=tree), "deny")


class PushTests(GuardCase):
    def test_force_is_refused(self):
        for command in ("git push --force", "git push -f origin work", "git push --force-with-lease",
                        "git push origin +work", "git push -uf origin work", "git push --mirror"):
            self.assertEqual(self.run_command(command), "deny", command)

    def test_main_is_refused(self):
        for command in ("git push origin main", "git push origin work:main", "git switch main && git push"):
            self.assertEqual(self.run_command(command), "deny", command)

    def test_a_plain_push_passes_and_a_merge_asks(self):
        self.assertEqual(self.run_command("git push -u origin work"), "pass")
        self.assertEqual(self.run_command("git push", "PowerShell"), "pass")
        self.assertEqual(self.run_command("gh pr merge 12 --merge"), "ask")

    def test_a_command_it_cannot_read_asks(self):
        self.assertEqual(self.run_command('git push "origin'), "ask")
        self.assertEqual(self.run_command('echo "open'), "pass")


class GitHubTests(GuardCase):
    def test_issues_need_labels(self):
        self.assertEqual(self.run_command('gh issue create --title x --body y'), "deny")
        self.assertEqual(self.run_command('gh issue create --title x --label task --body y'), "pass")
        self.assertEqual(self.run_command('gh issue create --web'), "pass")

    def test_pull_requests_name_their_issue(self):
        self.assertEqual(self.run_command('gh pr create --title x --body y'), "deny")
        self.assertEqual(self.run_command('gh pr create --title x --body "Closes #12"'), "pass")
        self.write(self.repo, "body.txt", "Closes #12\n")
        self.assertEqual(self.run_command('gh pr create --title x --body-file body.txt'), "pass")


class MarkdownTests(GuardCase):
    def write_to(self, path, tool="Write"):
        return self.decide(tool, {"file_path": path})

    def test_new_markdown_is_refused(self):
        self.assertEqual(self.write_to(os.path.join(self.repo, "docs", "specs", "plan.md")), "deny")
        self.assertEqual(self.write_to(os.path.join(self.repo, "NOTES.MD"), "Edit"), "deny")

    def test_the_rest_is_left_alone(self):
        self.assertEqual(self.write_to(os.path.join(self.repo, "README.md")), "pass")
        self.assertEqual(self.write_to(os.path.join(self.repo, "engines.cfg")), "pass")
        self.assertEqual(self.write_to(os.path.join(self.repo, ".github", "new.md")), "pass")
        self.assertEqual(self.write_to(os.path.join(self.temp, "memory.md")), "pass")


class ReminderTests(GuardCase):
    def test_sessions_and_subagents_are_told(self):
        for event in ("SessionStart", "SubagentStart"):
            out = json.loads(self.guard(data={"hook_event_name": event}))["hookSpecificOutput"]
            self.assertEqual(out["hookEventName"], event)
            self.assertIn("CONTRIBUTING.md", out["additionalContext"])


if __name__ == "__main__":
    unittest.main()
