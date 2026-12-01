# K1643 stage 8: the collision pass's candidate enumeration, exactly cheaper

Performance, bit-identical physics. `src/physics/forces.ts` (`applySegmentCollision`) and what it needs in
`src/physics/` only. Lever 3's second half in `docs/design/K1643_perf_plan.md` (read that section and the
Handoff of `docs/design/K1643_s2_muse_brief.md`).

## Known

- The physics worker is 100 % busy in every drag; `applySegmentCollision` is 64-86 % of its self time. A drag
  on A runs about 59 substeps a second (0.5x real time): the knot moves in slow motion.
- Stage 2 (393598ea9) rejects a candidate pair on its AABB gaps before the closest-point solve: 84 % of the
  solves gone, but only a quarter of the step, because the time is the enumeration itself (the cell walk, the
  pair loop, the per-pair loads).
- A finer grid (`cellSize = minDist`) measured C/M 0.469 on A but positions DIFFER: it changes the
  Gauss-Seidel pair order. Whatever you do must apply the surviving pairs in exactly today's order.

## This stage

1. Profile first (`.claude/probes/K1643/cull_bench.ts` in Node is the fast loop; a CPU profile of it): where
   inside the pass the time goes now (hash build, cell walk, duplicate tests, per-pair loads, the reject).
2. Make the enumeration cheaper with the SAME surviving pairs in the SAME order. Candidates, in the order the
   profile says: flat typed-array cell lists (counting sort, no per-step allocation); per-segment AABBs
   computed once a pass and the reject run on them before any other per-pair load; a finer or second grid
   used only as a filter (a pair the coarse walk visits is tested against it, never re-ordered); skipping
   whole neighbour cells by cell-AABB distance. No change to what a surviving pair does.
3. **Done:** `test/physics/byte_identity.test.ts`, the K87 and K108 pins and the golden dailies green with no
   re-freeze (a re-freeze means it is not exact: stop and report); `cull_bench.ts <master> <yours> 3 40` under
   the lock prints "bit-identical" on A, D and L with C/M at most 0.80 on A; then `k1643.mjs` drags on A and
   D, A B B A with a master-master control: substeps a second on A up at least 20 %; `physics_host.test.ts`
   (both hosts in lockstep) green; `npm test`, `npm run build` green. Under 20 % but exact and faster: land-ready
   all the same; report the number and what the rest of the time is.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1643-s8` (`git worktree add -b k1643-s8 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1643s8/`. One other agent runs now, in src/render/gpu_field/ only (K1650 stage 1): share the perf lock, and expect its timings to hold it for minutes. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5854; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1643s8/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.

## Handoff

Stopped 2026-12-01 ~07:05, Done holds. Ready to land: branch `k1643-s8` (worktree
`.claude/worktrees/k1643-s8`), code in 824fce8ee + 004dc1dce, tools and notes after them; no old history (a
plain merge or a squash is fine). Evidence and tools: `.claude/probes/K1643s8/` (`notes.md` first).

**Cause.** On master the pass spent its time walking candidates, not solving them: per pass on A 201k cell
entries, half of them j <= i, 77k AABB rejects computed from four position loads each, for 15k solves. The
AABB reject itself (its max/min lines) was a quarter of the function.

**Change** (`src/physics/forces.ts`: `applySegmentCollision`, plus module-level `walk` scratch and the helpers
`refreshSegBox`, `afterPush`, `buildPrev`; `applyRepulsion` untouched). The grid keeps its cells and order;
the walk now holds a Float32 box per grid entry and a union box per cell, skips a whole neighbour cell when its
union is farther than minDist from i's box, starts each cell at a cursor past j <= i, and tests the entry's
box before any position load. After every 2D or 3D push the boxes of the moved segments the walk can still
read (start > i) are refreshed, so every test sees today's positions; a separating-line test then rejects a
pair whose one segment lies wholly on one side of the other's line, farther than minDist, before the solve.
Every skip is a pair whose 2D closest distance is >= minDist, which today's code visits without side effects;
the surviving pairs run in today's order with today's code.

**Numbers.** cull_bench under the lock (3 rounds, 40 frames), step C/M: A 0.731 (180.6 -> 132.0 ms), D 0.750,
L 0.801, "bit-identical" on all three; bench.ts (every frame's positions, zPos, emergent and violation rows)
bit-identical, A 0.759 / D 0.748 / L 0.801. The pass alone (pmicro, recorded passes): A 0.693, D 0.650, L
0.708, every pass exact. Browser drags (k1643.mjs, warm profile, A B B A, one lock hold), substeps a second:

| maze | master | yours | yours/master | master-master control (slots 2,3 / 1,4) |
|---|---|---|---|---|
| A | 58.8, 58.4 | 80.6, 80.1 | 1.371 (+37.1 %) | 1.013 |
| D | 105.2, 106.6 | 117.7, 118.1 | 1.113 (+11.3 %) | 0.999 |

D now runs at about real time (the worker's physics ms a second falls 970 -> 822); A is still worker-bound
(986 ms a second) at 0.67x real time.

**Tests.** byte_identity, maze_plan_identity (K87), deterministic_math + det_math (K108), daily_link (golden
dailies), physics_host: 63/63, no re-freeze. `npm test` 3261 passed (256 files), `npm run build` green.

**Left.** A drag on A is still 0.67x real time. Per pass on A the walk now visits 20k cells and 58k entries;
21.6k pass the box test; of the pairs that reach the solve, 1.0k end far in 2D and 5.9k far in 3D, and the box
refreshes cost 11.5k segment updates. The next levers inside the pass: the 3D far rejects (5.9k solves that end
with no push: a cheaper exact z bound before the 3D solve), and the per-push refresh (refresh lazily, on read).
Outside it, the other ~25 % of the step (constraints, passes, clamps) is untouched.


