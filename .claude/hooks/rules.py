"""What CONTRIBUTING.md allows. Each check returns ("deny" or "ask", why), or None when all is well."""
import os
import re
import shutil
import subprocess
import tempfile

STAMP = "ci-passed"


def git(where, *args, env=None):
    done = subprocess.run(["git", "-C", where, *args], capture_output=True, encoding="utf-8",
                          errors="replace", env=env)
    return done.stdout.strip() if done.returncode == 0 else ""


def read(path):
    try:
        with open(path, encoding="utf-8", errors="replace") as file:
            return file.read()
    except OSError:
        return ""


def stamp_path(where):
    return os.path.join(git(where, "rev-parse", "--absolute-git-dir"), STAMP)


def tree(where):
    """A hash of every file git would commit from this working copy, as it is now."""
    with tempfile.TemporaryDirectory() as temp:
        index = os.path.join(temp, "index")
        real = os.path.join(git(where, "rev-parse", "--absolute-git-dir"), "index")
        if os.path.exists(real):
            shutil.copy2(real, index)
        env = dict(os.environ, GIT_INDEX_FILE=index)
        top = git(where, "rev-parse", "--show-toplevel")
        git(top, "add", "-A", env=env)
        return git(top, "write-tree", env=env)


def ours(where, project):
    """Whether a folder belongs to this repository or one of its worktrees."""
    def common(folder):
        found = git(folder, "rev-parse", "--path-format=absolute", "--git-common-dir")
        return os.path.normcase(os.path.realpath(found)) if found else ""
    return common(where) != "" and common(where) == common(project)


def path_from(base, text):
    drive = re.match(r"^/([a-zA-Z])(/.*)?$", text)  # Git Bash spells C:\ as /c/
    if drive and os.name == "nt":
        text = "%s:%s" % (drive[1], drive[2] or "/")
    return os.path.normpath(os.path.join(base, os.path.expanduser(text)))


def has_short(args, letter, take_value):
    """Whether a flag such as -f is in a cluster such as -uf."""
    for arg in args:
        for char in arg[1:] if re.match(r"^-[A-Za-z]+$", arg) else "":
            if char == letter:
                return True
            if char in take_value:
                break
    return False


def changed_files(top, now):
    """The files that differ between the last commit and this working copy."""
    return git(top, "diff-tree", "-r", "--name-only", "HEAD", now).splitlines()


def docs_only(changed):
    """Whether these files are only Markdown: no code or data, so no tests to run."""
    return bool(changed) and all(name.lower().endswith(".md") for name in changed)


def check_commit(where, args, branch):
    if "--no-verify" in args or has_short(args, "n", "mFCct"):
        return "deny", "Never skip the git hooks (--no-verify)."
    if branch == "main":
        return "deny", "No commits on main. One branch per issue: git switch -c <short-name> main."
    top = git(where, "rev-parse", "--show-toplevel")
    if "guard.py" not in read(os.path.join(top, "tests", "ci.sh")):
        return "ask", "This branch's tests/ci.sh predates the hooks. Did the whole of it pass on these files?"
    now = tree(where)
    changed = changed_files(top, now)
    if docs_only(changed):
        return None
    if read(stamp_path(where)) == now:
        return None
    if not changed:
        return "deny", ("Nothing differs from the last commit yet. The hook checks a command before it runs, so it "
                        "cannot see changes the same command makes first. Make the changes, then commit as its "
                        "own command.")
    return "deny", ("tests/ci.sh has not passed on these files. Run the whole of it (no suite names) as "
                    "its own command, then commit.")


def check_push(args, branch):
    if (any(a.startswith(("--force", "+")) or a == "--mirror" for a in args) or has_short(args, "f", "o")):
        return "deny", "Never force-push."
    refs = [a for a in args if not a.startswith("-")][1:] or [branch]
    targets = [branch if r == "HEAD" else r.split(":")[-1].removeprefix("refs/heads/") for r in refs]
    if "main" in targets:
        return "deny", "main only changes through a pull request."
    return None


def switched(where, args):
    """The branch a `git switch` or `git checkout` leads to, or "" when it does not change one."""
    for flag in ("-c", "-C", "-b", "-B", "--create"):
        if flag in args[:-1]:
            return args[args.index(flag) + 1]
    names = [a for a in args if not a.startswith("-")]
    if "--" in args or not names or not git(where, "rev-parse", "--verify", "refs/heads/" + names[0]):
        return ""
    return names[0]


def check_gh(args, command, where):
    what, flags = args[:2], args[2:]
    if what == ["pr", "merge"]:
        return "ask", "Merge only when the person you work with says so, after someone has looked."
    if "--web" in flags or "-w" in flags:
        return None
    if what == ["issue", "create"] and not any(a.startswith(("--label", "-l")) for a in flags):
        return "deny", "Label the issue (kind and area, see CONTRIBUTING.md) and put it on the board."
    if what == ["pr", "create"]:
        for at, flag in enumerate(flags[:-1]):
            if flag in ("--body-file", "-F"):
                command += read(path_from(where, flags[at + 1]))
        if not re.search(r"#\d+", command):
            return "deny", 'Name the issue in the pull request ("Closes #12"), as the template asks.'
    return None


def check_new_markdown(path, project):
    if not path.lower().endswith(".md") or os.path.exists(path):
        return []
    folder = os.path.dirname(os.path.abspath(path))
    while not os.path.isdir(folder):
        folder = os.path.dirname(folder)
    top = git(folder, "rev-parse", "--show-toplevel")
    if not top or not ours(folder, project):
        return []
    inside = os.path.relpath(os.path.realpath(path), os.path.realpath(top)).replace(os.sep, "/")
    if inside.startswith(".github/") or git(top, "check-ignore", inside):
        return []
    return [("deny", "No new Markdown files: ideas, designs and plans go in GitHub issues (see CLAUDE.md).")]
