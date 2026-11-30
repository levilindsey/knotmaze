# K1643 stage 2, Muse run 30A: the collision narrow-phase's exact early reject (src/physics/forces.ts)

A fix run with numeric tests only. No look is judged here. This brief is the authority.

## Known (`docs/design/K1643_perf_plan.md`, lever 3 and "The first three stages"; tools `.claude/probes/K1643/`)

- Under rp=gf the physics worker is 97-100 % busy and `applySegmentCollision` (forces.ts:219) is 64-86 % of it;
  link A runs at 0.36x real time.
- Stage 1 prototyped an exact reject (`.claude/probes/K1643/cull.patch`, 14 lines, with counters behind
  `globalThis.__k43cull` that the landed code drops): before the segment-segment closest-point solve, skip a
  candidate pair whose two segments' AABBs are more than `minDist` apart on x or on y. Every effect of a pair
  needs its 2D distance under `minDist`, so such a pair does nothing. Node bench: step cost 0.745x on A, 0.813x
  on D, 0.833x on L, positions bit-identical.

## This run

1. Apply the reject in `applySegmentCollision` from `cull.patch`, without the counters. Check by reading the
   code that every path a rejected pair would have taken writes nothing (positions, depths, contact records,
   counters other code reads): say which lines you checked.
2. Tests, all required:
   - `npm test` green with `test/physics/byte_identity.test.ts`, the K87 and K108 pins and the golden dailies
     unchanged. **No re-freeze: a re-freeze means the reject is not exact; stop and report.**
   - `node scripts/run_node.mjs .claude/probes/K1643/cull_bench.ts <master build> <yours> 3 40` under
     `scripts/perf_lock.ps1`: "bit-identical" for A, D and L, and C/M per link (stage 1: 0.745 / 0.813 / 0.833).
   - `.claude/probes/K1643/k1643.mjs` drags on A and D (links in `links.txt`; usage in `run.ps1`), A B A B
     under the lock: substeps a second on A at least 1.25x master's.
   - `npm run build` green.
3. Only if all of step 2 holds and time remains: the plan's follow-up, a cheaper candidate walk (broad phase),
   under the same exactness tests, as a second commit. If it is not bit-identical, drop it and say so.

**Done** = step 2 green, the numbers in the commit message, landed on master, deploy green.

## How to work

`Get-Date` first. PowerShell. Worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\muse-k1638`
(exists, clean: `git fetch`, then `git checkout --detach origin/master`; its `node_modules` is a directory
junction to the main checkout's, never `npm install`). Only `src/physics/forces.ts`, `test/physics/`,
`.claude/probes/K1643/` (tools by `git add -f`, never outputs) and this brief; other agents own `src/render/`
tonight. Commit suffix `(Muse run 30A, K1643)`. When Done holds: rebase on `origin/master`, push to `master`,
watch the deploy run to green, then append `## Handoff (stage 2)` here (numbers, what is left) in a second
commit. Do not edit LEDGER.md. Never force-push; never bare `git stash`; never touch the phone; every timing
under `scripts/perf_lock.ps1` (never delete another owner's lock; wait inside one blocking command). Cap: 3 h of
wall clock; at the cap commit what is exact, write the handoff and stop.
