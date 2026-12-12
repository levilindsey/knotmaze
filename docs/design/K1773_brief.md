# K1773: the physics worker is saturated in A_4's drag

Levi, 2026-12-08: "Let's focus on perf this week". K1771 observed on
the desktop: while dragging A_4 the physics worker is about 97% busy
(966 ms/s) and sim/wall is 0.5-0.6 on every build
(`.claude/probes/K1771/t71.ps1`). So the knot moves at about half speed
under the finger.

## This stage (measure first, then bit-exact fixes only)

Worktree `.claude/worktrees/k1773 -b k1773 origin/master`. Probes under
`.claude/probes/K1773/`.

1. **Reproduce** K1771's reading on master (A_4, the same drag): worker
   busy ms/s, sim/wall, substeps per second, snapshot rate.
2. **Profile the worker during the drag** (a CPU profile of the worker
   thread, or timers in a measurement build): a table of where its time
   goes per substep (collision broad phase, narrow phase, springs,
   bending, crossings' slide and coupling, repulsion, depth, snapshot
   build and transfer, message handling, GC), self time and call counts.
   Compare with the same scene at rest-awake (no drag) and with the 2026-10-10
   audit's numbers in CLAUDE.md (collision narrow phase 40.3% of drag CPU).
3. **Fix what is exact.** Only changes that keep every physics result
   bit for bit (`test/physics/byte_identity.test.ts`, `physics_host.test.ts`
   and the K87/K108 pins stay green untouched): allocations in the hot
   loop, repeated work, a cheaper but identical broad phase, typed-array
   access patterns, snapshot cost, `Math.hypot` to `Math.sqrt` only where
   the bits are proven equal (K108's rule), work done for sleeping
   chains. Never change the solver's order, never re-freeze a golden.
   List the non-exact levers you see (with an estimate each) for Levi;
   do not build them.
4. **Measure**: busy ms/s and sim/wall in the drag, before and after
   (n >= 3 each, interleaved, under the perf lock); drag frame rate; the
   load settle time on A_4 (sim reaching sleep) before and after;
   `npm test`.

Land-ready: bit-exact (the tests above untouched and green), sim/wall in
the drag higher than master's in every run, nothing else slower.

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, daily `?daily=1`.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min.
- Never use Chrome's `--virtual-time-budget`. No physics golden changes.
  Delete only Chrome profiles your own kit created, by their exact names.
- Stop when land-ready or at 2 h wall clock (`Get-Date` now and at each
  milestone). Then commit, append a `## Handoff` here and report: the
  profile table, what changed, the before/after table, the non-exact
  levers, a `Ledger items` list and the handle fields.

## Handoff (2026-12-11, 17:15, claude agent; stopped at 48 min of 2 h)

**Verdict: NOT land-ready.** The change is bit-exact (digests equal on A
and L, `npm test` green on f65abc356, test/ untouched) and the drag is
about 2 % cheaper in Node. In the browser, though, one of three runs
(f r3, sim/wall 0.657) fell below master's 0.662-0.663, so the bar
(higher in every run) does not hold. I stopped early because the exact
levers left are about 1 % each: below the browser's run-to-run spread.

**Reproduced on master (s1, s2; observed).** A_4 drag, worker host,
5900X: worker busy 966-967 ms/s, sim/wall 0.662-0.663, 79.5-79.7
substeps/s, 12.1 ms per substep, 105-106 snapshots/s, drag fps 55.6-55.8,
first sleep 11.9-12.1 s. At rest the worker sleeps (0.2 % busy). In
Node (`bench73.ts`), settle and drag cost the same per substep (10.1 ms
on A, 5.0 ms on L). So the drag costs the full awake step, nothing
drag-specific.

**Profile (observed).** Worker self time, % of busy, browser drag,
unminified builds (s3):

| Function | Master | Change |
|---|---|---|
| applySegmentCollision | 72.4 | 74.7 |
| applyRepulsion | 10.8 | 11.0 |
| afterPush + refreshSegBox (master) / settleBoxes (change) | 4.9 | 2.7 |
| buildGrid | 1.6 | 1.6 |
| applyDistanceConstraints (springs) | 1.3 | 1.3 |
| crossings | about 2.1 | about 1.9 |
| addDepthTent (depth) | 0.26 | 0.22 |
| GC | 0.49 | 0.26 |
| postMessage | 0.34 | 0.33 |
| writeSnapshot | 0.22 | 0.20 |

- The crossings row sums pointOnChain, ownedByCrossing,
  applyBindingCorrection, slideCrossing, easePassToward, bindingPoint,
  updatePassCover and addWindow.
- The change's own shares rise because the total fell.
- Bending has no frame of its own in the top 30 (each of those is
  over 0.08 %); it may be inlined into `substep` (0.9 %).

Line split inside forces.ts, % of busy, from a Node `--cpu-prof` of
`bench73` A mapped through Vite's SSR sourcemap (`nlines73.mjs`):

| Phase | Region | Master | Change |
|---|---|---|---|
| Broad phase | pass setup | 4.0 | |
| | 3x3 cells + cell boxes | 9.4 | |
| | per-candidate stored boxes | 21.5 | |
| | topology | 5.7 | |
| | broad total | 40.6 | |
| Narrow phase | separating lines | 5.3 | |
| | 2D solve | 8.9 | 3.9 |
| | proper intersection | 1.0 | |
| | collector | 0.5 | |
| | floor | 7.7 | 6.4 |
| | 3D pre + line-line | 1.8 | 4.4 (incl. the moved line-line) |
| | 3D solve | 7.8 | 6.8 |
| | narrow total | about 33 | |
| Repulsion | | 10.6 | |
| Busy ticks | | 24298 | 23688 |

Call counts:
- Per substep: 4 collision passes (2 iterations plus 2 final sweeps)
  and 2 repulsion passes.
- K1704's per-pass funnel on A (not re-measured here): 63.6k
  candidates, 38.2k stored-box rejects, 15.1k separating-line tests,
  485 floor pushes, 4.9k 3D solves and 2.5k 3D pushes; repulsion makes
  40.4k visits and 4.2k pushes per call.

Against the 2026-10-10 audit (narrow phase 40.3 % of main's drag CPU, in
the in-thread era): the worker isolates physics, and collision is now
72 % of a fully busy thread, with the broad phase larger than the
narrow.

**What changed (f65abc356, forces.ts `applySegmentCollision` only;
exact).**
- The proper-intersection divisions now run only where their answer is
  read: the collector and the floor's `rendersAsCrossing`.
- Where the floor cannot act (`par` <= 0, sin > 0.8), the 3D line-line
  reject runs before the 2D closest-point solve. That skips the 2D solve
  for pairs the 3D stage would drop anyway, and the 3D stage does not
  repeat the test (`llDone`).
- Pair order, pushes and their arithmetic are unchanged.

Tried and dropped: i's box pre-widened by gapBox and gapMax in the box
rejects. The digests were equal, but the gain was nil (A drag 0.981, L
drag 0.988 against change 1's 0.970), so it was reverted, uncommitted.

**Before/after (s2, browser, interleaved, under the lock; observed):**

| Run | sim/wall | ms/substep | busy ms/s | snapshots/s | drag fps | first sleep |
|---|---|---|---|---|---|---|
| master r1 | 0.662 | 12.16 | 967 | 105.6 | 55.6 | 11.97 s |
| master r2 | 0.663 | 12.12 | 966 | 105.9 | 55.8 | 12.08 s |
| master r3 | 0.662 | 12.14 | 966 | 104.9 | 55.7 | 11.93 s |
| change r1 | 0.668 | 12.01 | 965 | 106.5 | 55.6 | 12.07 s |
| change r2 | 0.681 | 11.84 | 968 | 108.1 | 55.7 | 11.71 s |
| change r3 | **0.657** | 12.22 | 965 | 105.1 | 55.6 | 12.02 s |

Node, the same trees, medians of 5, change/master: A drag 0.982, A
settle 0.983, L drag 0.970, L settle 0.966. The digests were equal at
all 16 checkpoints on both links.

**Inferred, untested.**
- The browser's 12.1 ms per substep against Node's 10.1 ms may be
  contention: during the drag, gf_worker ran at 67 %, four
  gf_slice_workers at 25-32 % and main at 32 %, on 12C/24T.
- That contention may also widen the browser's run spread.
- gf is the only renderer since K1745, so no link key isolates it.

**Non-exact levers (not built; estimates inferred from the shares
above):**
1. Fewer collision passes or iterations: each of the 4 passes is about
   18 % of the step, so 3 passes would make sim/wall about 1.2x. It
   moves every golden and the final-authority double sweep (P3.26).
2. A WASM narrow phase plus box loop. It could be exact if the same
   float64 ops run in the same order, but it is a large build. About
   2-4x on the 72 % collision slice gives roughly 1.5-2.2x the step.
3. A Verlet pair list reused across the 4 passes, or a different cell
   size. Either changes the pair order (goldens move); it would remove
   most of the 40 % broad phase, about 1.3x.
4. Throttle gf's slice work during a drag (non-physics). Its effect on
   the worker is unknown until measured.
5. hypot to sqrt in grabGate: negligible (under 0.1 %).

**Evidence.**
- Tools (`.claude/probes/K1773/`, tracked): `bench73.ts`, `t73.ps1`,
  `k73.mjs`, `sum73.mjs`, `prof73.mjs`, `nlines73.mjs`, and
  `lines73.mjs` (limited: Chrome's worker profiles are function-level
  only).
- Outputs (untracked): `s1/` (master, profiled), `s2/` (the A/B),
  `s3/` (unminified profiles).
- The build dirs and Node profiles in `%TEMP%` are deleted.

**Next:** Levi picks a non-exact lever (1-3) or parks perf on the
physics side. Change 1 can land on its own as an exact ~2 % if the bar
is relaxed to medians (browser median sim/wall 0.668 vs 0.662).
