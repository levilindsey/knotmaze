# K1698, Muse run 31A: the weld anneal (knots that never sleep, stage 1)

A fix run with numeric tests only. No look is judged here. This brief is the authority.

## Known (`docs/design/diag_1206_sleepers.md`, sections 2 and 3; tools `.claude/probes/diag1206/sleepers/`)

- On master c5a0d7bda, 9 of 81 drags of grid set 1 and 2 of 36 of set 2 never sleep, and 2 of 83 mazes never
  sleep from load (`?2gozcj&am=instant`, `?14&am=instant`).
- Observed cause 1: the friction weld never closes at the awake sites (weld 0 to 0.09, contact speed 0.03 to
  0.07), so the standoff keeps pumping. Same state with weld forced to 1: 5 of 8 sleep and the torn pairs
  close.
- The trial that worked, as a throwaway hook (`DIAG_ANNEAL=2:6`, `DIAG_ANNEAL_LOAD=15:19` in the lane's
  tools; the hook itself is on branch `diag-sleepers`, worktree `.claude/worktrees/diag-sleepers`: read it
  with `git diff origin/master...diag-sleepers -- src/`, and if that is empty the hook was applied by
  `setdiag.mjs`): `release()` records the sim time and a grab clears it; `weldFactor`, after its temperature
  test, returns `max(raw, clamp((simTime - releaseT - 2) / 4))`, and before any release
  `max(raw, clamp((simTime - 15) / 4))`. Result: set 1 9 to 3 awake, set 2 2 to 0, torn pairs 22 to 13,
  `?2gozcj` asleep from load, the goldens untouched.
- Other timings did worse (1 to 3 s left 5 awake, 4 to 10 s left 4; weld 1 from release left 8).
- `?14` is not this stage's (it needs the same-chain collision rework, K595).

## This run

1. Make the anneal real code in `src/physics/` (no env hook): the release time and the ramp constants named
   and commented where `weldFactor` lives, with the measured alternatives in the comment. It must run the
   same in the worker and in thread (the K7 lockstep tests stay bit for bit).
2. Decide by the checks, and say which you chose: whether a K279 tug's end and a param wake restart the
   ramp (a grab always clears it).
3. Tests, all required:
   - `run_grid.ps1`: set 1 at most 3 of 81 awake, set 2 none awake.
   - `?2gozcj&am=instant` asleep from load by 25 sim-s.
   - `run_k372.ps1` (the 83 load seeds): no seed newly awake against master, first sleeps that were under
     15 s unchanged.
   - Torn pairs at rest at or below master's on both grids; median sleep time within 0.1 s of master's.
   - A new regression test in `test/physics/` pinning one grid sleeper that the anneal puts to sleep (a
     short one; keep the suite's run time within a few seconds of today's).
   - `npm test` and `npm run build` green with NO golden, pin or digest re-frozen. A re-freeze means stop and
     report: it needs Levi's eyes first.

**Done** = step 3 green, the numbers in the commit message, landed on master, deploy green. If the grids
meet the bar only with a re-freeze, or miss it, do not land: commit on a branch `muse-k1698`, write the
handoff and stop.

## How to work

`Get-Date` first. PowerShell. Worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\muse-k1638`
(exists: check `git status` is clean, `git fetch`, then `git checkout --detach origin/master`; its
`node_modules` is a directory junction to the main checkout's, never `npm install`). Only `src/physics/`,
`test/physics/`, `.claude/probes/diag1206/sleepers/` and `.claude/probes/K1698/` (tools by `git add -f`,
never outputs), `.claude/rules/physics*.md` (a short entry for the anneal) and this brief. Two other agents
edit `src/render/` today; stay out of it. The grids are Node runs: take `scripts/perf_lock.ps1` for any
timing you report, never delete another owner's lock, wait inside one blocking command. Commit suffix
`(Muse run 31A, K1698)`. When Done holds: rebase on `origin/master`, push to `master`, watch the deploy run
to green, then append `## Handoff` here (numbers, what is left) in a second commit. Do not edit LEDGER.md.
Never force-push; never bare `git stash`; never touch the phone; never `git worktree remove --force` or
`Remove-Item -Recurse` a folder holding a `node_modules` junction. Cap: 3 h of wall clock; at the cap commit
what holds, write the handoff and stop.
