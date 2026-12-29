#!/usr/bin/env python3
"""Claude Code hooks that hold a session to CONTRIBUTING.md: the hook's JSON on stdin, a decision back.

`guard.py tree` prints a hash of the working copy and `guard.py stamp <hash>` records that every test
passed on it. tests/ci.sh does both. This guards against mistakes, not against working around it.
"""
import json
import os
import re
import shlex
import sys

from rules import (check_commit, check_gh, check_new_markdown, check_push, git, ours, path_from,
                   stamp_path, switched, tree)

BREAKS = ";&|()\n"
WRAPPERS = {"rtk", "bypass", "command", "env", "time", "sudo", "then", "do", "else", "if", "while", "!", "{"}
HEREDOC = re.compile(r"""(<<-?[ \t]*(['"]?)(\w+)\2[^\n]*\n).*?^[ \t]*\3[ \t]*$""", re.S | re.M)
HERESTRING = re.compile(r"""@(['"])\r?\n.*?\r?\n\1@""", re.S)
REMINDER = """This repository holds every Claude session and subagent to CONTRIBUTING.md. Read it before you \
change anything and follow it to the letter: an issue with an agreed design for the work, claimed with the \
agent comments; one branch per issue; no new Markdown files; the whole of tests/ci.sh before every commit; a \
pull request. The tests cannot run the simulator: never say something works in the sim unless a person flew it. \
Push your branch and open the pull request on your own; merge it only when the person you work with says so."""


def segments(command, tool):
    """The commands in a shell line, each as its words. Heredoc bodies and comments are not commands."""
    text = HERESTRING.sub("''", HEREDOC.sub(r"\1", command))
    text = re.sub(r"(?m)^[ \t]*#.*$", "", text.replace("\\\n", " "))
    if tool == "PowerShell":
        text = text.replace("\\", "/")
    lex = shlex.shlex(text, posix=True, punctuation_chars=BREAKS)
    lex.whitespace, lex.whitespace_split, lex.commenters = " \t\r", True, ""
    found = [[]]
    for word in lex:
        if set(word) <= set(BREAKS):
            found.append([])
        elif found[-1] or not (word in WRAPPERS or re.match(r"^[A-Za-z_]\w*=", word)):
            found[-1].append(word)
    return [words for words in found if words]


def check_command(tool, command, cwd, project):
    try:
        found = segments(command, tool)
    except ValueError:
        if re.search(r"\bgit\b.*\b(commit|push)\b", command, re.S):
            return [("ask", "Could not read this command. Check that it keeps to CONTRIBUTING.md.")]
        return []
    verdicts, where, branches = [], cwd, {}
    for words in found:
        name, args = os.path.basename(words[0]).lower().removesuffix(".exe"), words[1:]
        if name in ("cd", "pushd", "set-location") and args and "$" not in args[-1]:
            where = path_from(where, args[-1])
        elif name == "gh" and "-R" not in args and "--repo" not in args and ours(where, project):
            verdicts.append(check_gh(args, command, where))
        elif name == "git":
            folder, at = where, 0
            while at < len(args) and args[at].startswith("-"):
                if args[at] == "-C" and at + 1 < len(args):
                    folder = path_from(folder, args[at + 1])
                at += 2 if args[at] in ("-C", "-c", "--git-dir", "--work-tree") else 1
            if at >= len(args) or not ours(folder, project):
                continue
            sub, rest = args[at], args[at + 1:]
            branch = branches.get(folder) or git(folder, "branch", "--show-current")
            if sub in ("switch", "checkout"):
                branches[folder] = switched(folder, rest) or branch
            elif sub == "commit":
                verdicts.append(check_commit(folder, rest, branch))
            elif sub == "push":
                verdicts.append(check_push(rest, branch))
    return [v for v in verdicts if v]


def main(args):
    if args[:1] == ["tree"]:
        print(tree("."))
        return
    if args[:1] == ["stamp"]:
        with open(stamp_path("."), "w", encoding="utf-8") as file:
            file.write(args[1])
        return
    data = json.loads(sys.stdin.buffer.read().decode("utf-8"))
    event, said = data.get("hook_event_name"), {}
    if event in ("SessionStart", "SubagentStart"):
        said = {"additionalContext": REMINDER}
    elif event == "PreToolUse":
        cwd = data.get("cwd") or "."
        project = os.environ.get("CLAUDE_PROJECT_DIR") or cwd
        tool, given = data.get("tool_name"), data.get("tool_input", {})
        if tool in ("Bash", "PowerShell"):
            verdicts = check_command(tool, given.get("command", ""), cwd, project)
        else:
            verdicts = check_new_markdown(given.get("file_path", ""), project)
        if verdicts:
            worst = "deny" if any(v[0] == "deny" for v in verdicts) else "ask"
            why = " ".join(dict.fromkeys(v[1] for v in verdicts if v[0] == worst))
            said = {"permissionDecision": worst, "permissionDecisionReason": why}
    if said:
        print(json.dumps({"hookSpecificOutput": {"hookEventName": event, **said}}))


if __name__ == "__main__":
    main(sys.argv[1:])
