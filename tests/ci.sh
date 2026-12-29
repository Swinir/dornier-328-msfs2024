#!/usr/bin/env bash
# Runs every test suite and fails on any failure or time-out.
# Usage: tests/ci.sh [suite ...]   (default: all suites)
# A suite is a name and the command that runs it, in RUNS. Suites run one after the other.
# When all suites pass, it stamps the files it tested, which the Claude hooks ask for before a commit.
set -u
LIMIT="${LIMIT:-240}"  # seconds per suite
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
[ $# -gt 0 ] && ORDER=("$@")

# What is about to be tested. A file changed during the run leaves the stamp out of date.
tested=""
[ $# -eq 0 ] && tested="$("$PY" .claude/hooks/guard.py tree)"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

failed=0
for suite in "${ORDER[@]}"; do
	if [ -z "${RUNS[$suite]+x}" ]; then
		echo "::error::no suite called $suite"
		failed=1
		continue
	fi
	log="$work/$suite.log"
	started=$SECONDS
	# shellcheck disable=SC2086
	( set -f; timeout "$LIMIT" ${RUNS[$suite]} ) > "$log" 2>&1
	code=$?
	took=$((SECONDS - started))
	if [ "$code" -eq 124 ]; then
		echo "::error::$suite timed out after ${LIMIT}s"
		failed=1
	elif [ "$code" -ne 0 ]; then
		echo "::error::$suite failed (exit $code)"
		tail -n 60 "$log"
		failed=1
	else
		echo "ok   $suite: $(grep -E '^Ran ' "$log" | tail -n 1) (${took}s)"
	fi
done
[ $failed -eq 0 ] && [ -n "$tested" ] && "$PY" .claude/hooks/guard.py stamp "$tested"
exit $failed
