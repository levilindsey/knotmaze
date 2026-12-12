# K1773 s2: is the browser slowing the physics worker, and would WASM collision be exact and faster?

Levi, 2026-12-08: "Let's focus on perf this week". A measurement and
prototype stage: nothing lands unless it is bit-exact and clearly faster.

## Where s1 stopped (`docs/design/K1773_brief.md`, Handoff; landed exact change in forces.ts)

A_4's drag: the worker is 97% busy, sim/wall 0.66, 12.1 ms per substep
in the browser against 10.1 ms in Node. `applySegmentCollision` is 72%
of the worker (broad phase about 40%, narrow about 33%),
`applyRepulsion` 11%. Kit: `.claude/probes/K1773/` (`bench73.ts` with
digests at 16 checkpoints on A and L, `t73.ps1` the browser A/B,
`prof73.mjs`, `nlines73.mjs`).

## This stage

Worktree `.claude/worktrees/k1773 ` (exists; `git checkout -b k1773-s2
origin/master` there). Probes under `.claude/probes/K1773/s2kit/`.

1. **The 2 ms gap.** Find from records why a substep costs 12.1 ms in
   the browser and 10.1 ms in Node: a probe build that pauses gf's slice
   and compile workers' work during the drag (measurement only), the
   worker's CPU profile with and without, V8 flags or tiering
   differences (is the hot function optimized in the worker? deopts?),
   thread placement. If an exact, small change closes part of it (for
   example gf's background work yielding while a drag is active, with
   the same pictures), build it and measure sim/wall, drag fps and 0 px
   at rest after release.
2. **WASM collision, feasibility.** Port `applySegmentCollision` (and
   what it calls in the hot path: the grid walk, box rejects, the
   solves) to WebAssembly working on the same typed-array memory layout
   (AssemblyScript via npm in the probe folder, or hand-written WAT; no
   toolchain installed outside the probe folder). The bar is bit
   equality: `bench73`'s digests equal on A and L at all 16 checkpoints,
   with only f64 add/sub/mul/div/sqrt in the same order (no fused
   multiply-add, no fast-math, `Math.hypot` uses stay as K108 defines
   them). Measure ms per substep in Node and in the browser worker
   against the JS. If memory has to move into WASM linear memory, say
   what that does to the snapshot transfer and the host seam.
3. Report: the gap's cause; whether WASM is exact; its speedup (substep
   and sim/wall); what a production port would touch (build, worker
   start-up time, the in-thread fallback, tests); risks. Do not wire it
   into `src/` beyond a probe build unless it is exact, faster in every
   run and small; then it is land-ready with `npm test` green and the
   goldens untouched.

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, L `?3.FCBQ1H6L4-6NPbeg8HHN09w`.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min.
- Never use Chrome's `--virtual-time-budget`. No physics golden, pin or
  snapshot changes. Nothing added to the repo's package.json. Delete
  only Chrome profiles your own kit created, by their exact names.
- Stop when the questions are answered or at 2 h wall clock (`Get-Date`
  now and at each milestone). Then commit, append a `## Handoff` here and
  report as step 3 says, with a `Ledger items` list and the handle fields.
