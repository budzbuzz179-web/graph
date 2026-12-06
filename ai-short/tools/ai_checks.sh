#!/usr/bin/env bash
# The AI Short's numeric checks (framing + stillness). Writes out/ai_checks.txt; exit 1 on any issue.
set -uo pipefail
cd "$(dirname "$0")/.."
mkdir -p out/dbg
npx --no-install esbuild tools/ai_checks.ts --bundle --platform=node --outfile=out/dbg/ai_checks.js --log-level=error || exit 2
node out/dbg/ai_checks.js > out/ai_checks.txt 2>&1; rc=$?
grep "^STILL" out/ai_checks.txt | sed "s/^STILL    /STILL  /" > out/check_still.txt
tail -n 40 out/ai_checks.txt
exit $rc
