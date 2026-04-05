#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

run_gradle() {
  if [ -x "./kmp/calc-engine/gradlew" ]; then
    ./kmp/calc-engine/gradlew --no-daemon --project-dir ./kmp/calc-engine "$@"
  else
    gradle --no-daemon --project-dir ./kmp/calc-engine "$@"
  fi
}

if command -v java >/dev/null 2>&1 && { [ -x "./kmp/calc-engine/gradlew" ] || command -v gradle >/dev/null 2>&1; }; then
  run_gradle "$@"
else
  nix shell nixpkgs#jdk21 nixpkgs#gradle --command gradle --no-daemon --project-dir ./kmp/calc-engine "$@"
fi
