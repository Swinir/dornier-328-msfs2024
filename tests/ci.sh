#!/usr/bin/env bash
# Runs every test suite and fails on any failure or time-out.
# Usage: tests/ci.sh [suite ...]   (default: all suites)
# A suite is a name and the command that runs it, in RUNS. The suites run side by side.
# When all suites pass, it stamps the files it tested, which the Claude hooks ask for before a commit.
set -u
LIMIT="${LIMIT:-900}"  # seconds per suite; the Rust tests need most of them on GitHub, where they build from zero
cd "$(dirname "$0")/.."

PY="$(command -v python3 || command -v python || true)"
if [ -z "$PY" ]; then
	echo "::error::Python is not installed"
	exit 1
fi

declare -A RUNS=(
	[python]="$PY -m unittest discover -s tests -p *_test.py"
)
ORDER=(python)  # how the suites run and are listed
# The tests of the screens and of the tablet need Node 24 or newer, which reads TypeScript as it is. Without it they
# are left out, loudly, except on GitHub, where it is always there.
NODE="$(command -v node || true)"
if [ -n "$NODE" ] && [ "$("$NODE" -p 'process.versions.node.split(".")[0] >= 24')" = true ]; then
	RUNS[avionics]="$NODE --test avionics/test/*.test.ts"
	RUNS[tablet]="$NODE --test tablet/test/*.test.ts"
	RUNS[module]="$NODE --test systems/module.test.mjs systems/scenes.test.mjs"
	ORDER+=(avionics tablet module)
elif [ -n "${GITHUB_ACTIONS:-}" ]; then
	echo "::error::Node 24 or newer is not installed"
	exit 1
else
	echo "left out: the tests of avionics/, of tablet/ and of the built module need Node 24 or newer"
fi
# The systems' tests need Rust. The same rule.
if command -v cargo > /dev/null; then
	RUNS[systems]="bash systems/test.sh"
	ORDER+=(systems)
elif [ -n "${GITHUB_ACTIONS:-}" ]; then
	echo "::error::Rust is not installed"
	exit 1
else
	echo "left out: the tests of systems/ need Rust"
fi
[ $# -gt 0 ] && ORDER=("$@")

# What is about to be tested. A file changed during the run leaves the stamp out of date.
tested=""
[ $# -eq 0 ] && tested="$("$PY" .claude/hooks/guard.py tree)"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

run() {  # the suite's log, then its exit code and its seconds
	local started=$SECONDS
	# shellcheck disable=SC2086
	( set -f; timeout "$LIMIT" ${RUNS[$1]} ) > "$work/$1.log" 2>&1 < /dev/null
	echo "$? $((SECONDS - started))" > "$work/$1.end"
}
for suite in "${ORDER[@]}"; do
	[ -n "${RUNS[$suite]+x}" ] && run "$suite" &
done
wait

failed=0
for suite in "${ORDER[@]}"; do
	if [ -z "${RUNS[$suite]+x}" ]; then
		echo "::error::no suite called $suite"
		failed=1
		continue
	fi
	log="$work/$suite.log"
	read -r code took < "$work/$suite.end"
	if [ "$code" -eq 124 ]; then
		echo "::error::$suite timed out after ${LIMIT}s"
		failed=1
	elif [ "$code" -ne 0 ]; then
		echo "::error::$suite failed (exit $code)"
		tail -n 60 "$log"
		failed=1
	else
		echo "ok   $suite: $(grep -E '^Ran | tests [0-9]+$' "$log" | tail -n 1) (${took}s)"
	fi
done
[ $failed -eq 0 ] && [ -n "$tested" ] && "$PY" .claude/hooks/guard.py stamp "$tested"
exit $failed
