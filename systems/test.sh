#!/usr/bin/env bash
# The tests of the systems: the form of the sources, clippy's warnings, then every test. tests/ci.sh calls it.
set -euo pipefail
cd "$(dirname "$0")"      # rustup reads rust-toolchain.toml from here
cargo fmt --check
cargo clippy --locked --quiet --all-targets -- -D warnings
cargo test --locked --quiet 2>&1 | tee /dev/stderr | awk '/^test result/ { ran += $4 + $6 } END { print "Ran " ran " tests" }'
