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
