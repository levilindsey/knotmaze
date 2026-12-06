# K1704, Muse run 31B: a cheaper physics substep on dense links, bit for bit

A fix run with numeric tests only. No look is judged here: the physics must stay bit-identical. This brief
is the authority.

## Known (`docs/design/diag_1206_dragcost.md`; tools `.claude/probes/diag1206/dragcost/`)

- A drag's sim/wall is set by the cost of one physics substep on the worker's core, not by the renderer.
  Desktop link A: the worker is 97 % busy at 11-12 ms a substep, sim/wall 0.68-0.73 under both renderers.
  Pixel (2026-12-06, `.claude/probes/K1684/notes.md`): 13.4 ms a substep at 2150 MHz, about 32 at 921 MHz,
  drag sim/wall about 0.25 hot.
- K1643's profile of A's drag (2026-12-01, `docs/design/K1643_perf_plan.md`): `applySegmentCollision` 73 % of
  the worker, `applyRepulsion` 11 %. Not re-profiled today.
- Run 30A (393598ea9) already added an exact AABB early reject in `applySegmentCollision`; read its handoff
  in `docs/design/K1643_s2_muse_brief.md` first so you do not repeat it. Run 31A (37759ca8b) added the weld
  anneal in `particle_system.ts` today.

## This run

1. Measure first, under `scripts/perf_lock.ps1`: `step_bench.ts` on links A, L and B on master (three runs,
   median and spread), then a CPU profile of A's stepping (Node `--cpu-prof` or the lane's `prof.mjs`):
   the self-time table of the top 15 functions and, inside `applySegmentCollision` and `applyRepulsion`,
   where the time goes (broad phase, pair tests that reject, pair tests that resolve, the final pass).
2. Cut cost only by exact means: the same floating-point operations in the same order on the same pairs
   (skipping work proven to have no effect, hoisting, scratch reuse, tighter loops, better broad-phase
   bookkeeping that yields the same pairs in the same order). No reordering of resolves, no tolerance change,
   no `Math.fround`, no parallelism (never color the Gauss-Seidel solver).
3. Tests, all required:
   - `test/physics/byte_identity.test.ts`, the K7 host lockstep tests and `weld_anneal.test.ts` green with
     nothing re-frozen. A re-freeze means it is not exact: stop and report.
   - A digest check you add (probe or test): 2,000 substeps of a scripted drag on A and on L, the position
     arrays' hash equal to master's at every 100th substep.
   - `step_bench.ts` under the lock, A B A B: A's ms a substep at most 0.8 of master's; L and B not slower.
   - `npm test` and `npm run build` green.

**Done** = step 3 green, the numbers in the commit message, landed on master, deploy green. If the result is
exact and faster but short of 0.8, land it and say so. Nothing exact found: report the profile and stop.

## How to work

`Get-Date` first. PowerShell. Worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\muse-k1638`
(exists: check `git status` is clean, `git fetch`, then `git checkout --detach origin/master`; its
`node_modules` is a directory junction to the main checkout's, never `npm install`). Only `src/physics/`,
`test/physics/`, `.claude/probes/K1704/` and `.claude/probes/diag1206/dragcost/` (tools by `git add -f`,
never outputs) and this brief. Other agents edit `src/render/` today; stay out of it. Every timing under
`scripts/perf_lock.ps1` (never delete another owner's lock; wait inside one blocking command). Commit suffix
`(Muse run 31B, K1704)`. When Done holds: rebase on `origin/master`, push to `master`, watch the deploy run
to green, then append `## Handoff` here (numbers, what is left) in a second commit. Do not edit LEDGER.md.
Never force-push; never bare `git stash`; never touch the phone; never `git worktree remove --force` or
`Remove-Item -Recurse` a folder holding a `node_modules` junction. Cap: 3 h of wall clock; at the cap commit
what is exact, write the handoff and stop.
