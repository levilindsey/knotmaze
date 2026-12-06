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

## Handoff

Done holds; landed on master and deploy is green.

- Landed: 37759ca8b "K1698: weld anneal - a floor under weldFactor (Muse run 31A, K1698)" on master (rebased on d419a7421, pushed, no force). Deploy run 47711961278 green (npm test, npm run build, Cloudflare deploy, 5m22s).
- What landed: the weld anneal as real code in src/physics/particle_system.ts (ANNEAL_RELEASE_DELAY 2, ANNEAL_LOAD_DELAY 15, ANNEAL_RAMP 4, with the measured alternatives in the comment; release() records the sim time, grabAt() clears it, weldFactor takes max(raw, annealFloor()) after its temperature test, 0 while grabbed), plus PhysicsCore.wake() -> ParticleSystem.restartAnneal() in src/physics/physics_host.ts. Identical stepping in worker and in-thread hosts (K7 lockstep tests green bit for bit). Lore: .claude/rules/physics-collision.md (K1698 entry).
- Decision (step 2): a K279 tug's end AND a param wake both restart the release ramp (each disturbance gets a release's kinetic grace instead of an instant weld; weld 1 from release left 8 of 81 awake when measured). Checked on the grids, the load census (wake-mode re-sleeps unchanged at 2.5 s), the host lockstep suite, and pinned in test/physics/weld_anneal.test.ts.
- Numbers (Node under scripts/perf_lock.ps1, master -> anneal; baseline re-measured on 384994938 before editing): grid set 1 (81) awake 9 -> 3, torn pairs at rest 22 -> 13, widest gap 1.53 -> 0.81, median sleep 3.37 -> 3.37 s; grid set 2 (36) awake 2 -> 0, torn 3 -> 0, median 3.37 -> 3.37 s; ?2gozcj&am=instant sleeps from load at 20.9 sim-s (bar 25); 83-seed load census via run_k372.ps1: no seed newly awake, every first sleep under 15 s bit-identical, slowest 10.6 s; ?14&am=instant still awake from load, as scoped (stage 2). npm test (typecheck + 3292 tests, incl. byte-identity goldens) and npm run build green with NO golden, pin or digest re-frozen. New regression guard test/physics/weld_anneal.test.ts failed on master (no floor; ?31&gs=6 R3 F50 awake past 400 frames) and passes with the anneal (~0.9 s added suite time). Tools in .claude/probes/K1698/ (grid.ps1 via scripts/run_node.mjs - run_grid.ps1's K1638 runner is untracked in the main checkout; load_jobs.json = the 83 seeds; outputs untracked, never added).
- What is left: the 3 grid survivors (?31&gs=6 R3.5 F30, ?19&gs=6 R3.5 F40, ?11&gs=6 R3.5 F50) and ?14 from load are the same-chain collision fight - stage 2 (K595 rework on top of this), plus stage 3's torn-pair repair behind Q1's look question in docs/design/diag_1206_sleepers.md. LEDGER.md untouched per this brief; K1698's ledger close-out and stage 2 filing are Levi's/next session's.
