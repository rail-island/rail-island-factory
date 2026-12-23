#!/bin/bash
# heavy.sh <command...>: waits for one of two machine-wide slots, then runs the command with at most two test workers.
# heavy.sh --master <command...>: the coordinating session's own checks, on a third slot.
# Keeps a machine with 4 cores and 16 GB alive while several agents work (redraw-queue.md).
D="${REDRAW_DIR:-/tmp/redraw}"; mkdir -p "$D"
export VITEST_MAX_FORKS=2 VITEST_MIN_FORKS=1 VITEST_MAX_THREADS=2 VITEST_MIN_THREADS=1
if [ "$1" = --master ]; then shift; exec 7>"$D/.slot3"; flock 7; "$@" 7>&-; exit $?; fi
exec 8>"$D/.slot1" 9>"$D/.slot2"
while :; do
  if flock -n 8; then exec 9>&-; "$@" 8>&-; exit $?; fi
  if flock -n 9; then exec 8>&-; "$@" 9>&-; exit $?; fi
  sleep 1
done
