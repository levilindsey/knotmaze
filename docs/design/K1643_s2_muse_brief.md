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

## Handoff (stage 2)

Done 2026-11-30 (Muse run 30A, ~03:02-03:55). Landed on master as `393598ea9`; deploy run 46411858581 green (npm test, npm run build, deploy).

- Step 1: the exact AABB reject is in `applySegmentCollision` (`src/physics/forces.ts`), counters dropped. Lines checked for the no-write claim (post-edit numbering): emergent collector writes (~352-357) need a proper intersection (distance 0); the 2D floor's violation records (~479-482) and pushes (~491-498) need `d2d < minDist*par`, `par <= 1`; the 3D capsule pushes (~576-587) sit behind the `d2dPair >= minDist` and `dist >= minDist` gates. A rejected pair (axis gap > minDist + 1e-6, a lower bound on the closest distance) fails all of them; `passCover`/`jnCover`/`contacts` are read-only on those paths.
- Step 2: `npm test` green (255 files, 3250 tests); `test/physics/byte_identity.test.ts`, the K87 and K108 pins and the golden dailies unchanged, no re-freeze. `cull_bench` (master `25c21fb03` vs this tree, `3 40`, under `scripts/perf_lock.ps1`): positions bit-identical on A, D, L; C/M A 0.725, D 0.794, L 0.830 (stage 1: 0.745 / 0.813 / 0.833). `k1643.mjs` drags (`s2batchA.txt`/`s2batchD.txt`, warm profile, A B A B, under the lock): link A substeps/s master 34.3, 42.7 (mean 38.5) -> cull 47.9, 52.9 (mean 50.4) = 1.31x (bar: 1.25x); link D 64.3, 80.4 -> 79.0, 99.3 = 1.23x. `npm run build` green. Desktop was shared with other agents; interleaved ratios are the readings.
- Step 3 (attempted, dropped): a finer grid (`cellSize = minDist` in `applySegmentCollision`) measured C/M 0.469 on A but positions DIFFER on A (`b1ed0f76` vs `2e9fe68e`) and D, identical only on L - the finer grid changes the Gauss-Seidel pair order, so it is not exact. Reverted; nothing of it landed.

What is left: the plan's broad-phase follow-up (a candidate walk that does not emit the rejected pairs) is still open, and any walk that changes pair order moves bits and would need a re-freeze decision outside this run's authority - the exact form must preserve the current pair order. After that, per the plan, WASM on what the reject leaves. LEDGER.md untouched, per the brief.
