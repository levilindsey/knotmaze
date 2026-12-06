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

## Handoff

Done 2026-12-06 (Muse run 31B, ~15:00-15:45). Landed on master as `fa03b96d5`; deploy run 47717229045 green (npm test, npm run build, deploy). Exact and faster, but short of the 0.8 bar - landed under the brief's short-of-bar clause.

- Step 1 measurements (all under `scripts/perf_lock.ps1` on master 849e62ab4, shared desktop): baseline `step_bench.ts` A 10.858/10.508, L 5.428/5.877, B 7.123/6.300 ms a substep (same-tree arms; the spread is the noise floor). CPU profile of A's stepping (`.claude/probes/K1704/prof_drive.ts`, node --cpu-prof): self `applySegmentCollision` 74.7 % (78.3 inclusive), `applyRepulsion` 11.8 (12.4), substep 1.9, buildGrid 1.9, settleBoxes 1.7, applyDistanceConstraints 1.4. Inside the pass (captured calls replayed, line ticks): setup 3.0, i-loop/cells 16.7, candidate filters 24.6, 2D solve 18.1, floor 9.0, 3D solve 10.2; repulsion setup 5.1, pairs 7.4 (shares of forces ticks). Funnel per collision pass on A (`.claude/probes/K1704/cap_drive.ts`): 63.6k candidates -> 38.2k stored-box rejects; 3.56k enter the slack band, ~3.53k rejected on the current box; 6.7k topology skips; 15.1k reach the 2D solve; 5.6k separating-line rejects; 485 floor pushes; 8.4k reach 3D, 3.5k line-line skips, ~4.9k 3D solves, 2.5k 3D pushes. Repulsion: 40.4k visits, 4.2k pushes a call. The collector scans ~67k contact tests a collector pass (365 transversal intersections, ~183 contacts each).
- Step 2 landed (same FP operations, same pairs, same order): in `src/physics/forces.ts` - stored-box axis gaps computed once per candidate (bk walks with k), cellBox read once per cell visit; i's segment (p1/d1/segA) and j's (p2/d2) cached across candidate pairs and refreshed after each push, so both solves read the caches; `sqrt(a*e)` shared by the collector and the angle test; the floor reuses `d2dPair` as its distance; i's chainLen/ctrlOf and the cover tables hoisted; `buildGrid` caches each particle's cell between count and fill (Float64, so a NaN cell stays NaN - an Int32 store turned it into cell 0 and admitted a particle the plain walk leaves out; caught in review, fixed before landing); the collector's contact scan replaced by a 0.8-cell dedup grid returning the same boolean (monotone assignment, 5x5 search covers everything within the 0.8 radius; non-finite points and absurd spreads keep the scan). In `src/physics/particle_system.ts`: `updatePassCover` caches segment lengths per substep. `applyRepulsion` reuses doubled indices. Dropped (all exact, none faster): SoA boxes (1.01-1.04), fusing the box setup into buildGrid's fill (0.999-1.006), BOX_SLACK 0.06/0.16 (1.039/1.009), unsigned cell bounds (NaN path), buildPrev caching (rebuildTopology mutates `next` in place), repulsion corner-cell skip (not rigorous: j moves mid-pass), distance-constraint SoA (1.4 % ceiling, wide blast radius). Full record: `.claude/probes/K1704/notes.md`.
- Step 3 tests, all green with nothing re-frozen: `test/physics/byte_identity.test.ts`, the K7 host lockstep tests (`physics_host.test.ts`) and `weld_anneal.test.ts`; the digest check (`.claude/probes/K1704/digest.ts`: 2,000 substeps of a scripted drag on A and on L) equal to master's at every 100th substep; captured passes and full-frame hashes bit-identical; full `npm test` (3292 passed) and `npm run build` green. Speed: collision micro-benchmark 0.990 (15 rounds, both captures, same lock hold); `bench.ts` A C/M 0.992/0.994/0.994 (5/7/9 rounds); `step_bench.ts` A N/O 0.991 (3 rounds) and 1.007 (5) - the shared desktop spreads +-1.5 %, so read A as about 1 % faster; L and B not slower (0.99-1.00). The 0.8 bar needs the candidate count down, and at a fixed Gauss-Seidel pair order exact means cannot shrink it (a finer grid reorders the resolves, K1643 run 30A step 3; K1643 s9 hit the same wall).

What is left: the next real lever on dense links is the WASM narrow phase (IEEE doubles, so it can stay exact; the 2026-10-10 audit's order) or a non-exact cut in collision iterations - both need their own brief. The phone's drag sim/wall (stage 1 in `docs/design/diag_1206_dragcost.md`) is still unmeasured and untouched, as is stage 4 (Pixi's 100 ms cap dropping sim time from `lagS`). LEDGER.md untouched, per the brief.
