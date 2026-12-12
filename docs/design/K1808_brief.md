# K1808: gf's background work yields while a thread is dragged

Levi, 2026-12-11, asked "may the renderer pause or slow its background
work while a thread is dragged?": "Yes". Purpose: the drag's sim/wall
(A_4: 0.70 after the WASM collision, 21e149a57).

K1773 s2 observed (Handoff in `docs/design/K1773_s2_brief.md`, kit
`.claude/probes/K1773/s2kit/`): Chrome's own busy threads (gf's 8 slice
workers, gf_worker, the compile worker, main, the GPU process) share
cores with the physics worker; with gf paused during the drag a substep
went 14.0 -> 12.1-12.8 ms (a measurement build, not a look anyone saw).

## This stage

Worktree `.claude/worktrees/k1808 -b k1808 origin/master` (node_modules:
run `npm ci` there, no junction). Probes under `.claude/probes/K1808/`.

1. **What is gf doing during a drag, and what does the picture need?**
   From records: which gf work runs per frame in a drag (slice workers,
   gf_worker, table rebuilds, uploads), what each costs in CPU, and what
   on screen depends on each (the threads following the finger, gaps,
   crossings, junctions, borders, the path highlight, effects).
2. **Build the yield.** While a drag is active, gf does only what the
   picture under the finger needs, and defers or slows the rest; on
   release it catches up at once. Try the candidates and measure each:
   fewer slice workers active, a lower refresh rate for the parts that
   tolerate it, deferring work the drag does not change. The drag must
   still look right: threads follow the finger with no added lag, no
   holes, no stale gaps or crossings that pop, borders continuous, no
   flash on release. Prefer the variant with the largest sim/wall gain
   among those with no visible difference; a variant with a visible
   difference is not land-ready, it goes in the report with pictures.
3. **Measure** (interleaved with master, n >= 3, perf lock): ms per
   substep, sim/wall and drag fps on A_4 and L; frames from the drag at
   the same sim state on master and the change (pixel difference, crops
   of where they differ, a short frame sequence across a release); 0 px
   at rest after release; nothing slower outside a drag; `npm test`,
   `npm run build`.

Land-ready: sim/wall in A_4's drag higher in every run, drag fps not
lower, no visible difference in the drag frames you viewed yourself (say
what the pixel difference is and show crops), 0 px at rest, tests green.

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, L `?3.FCBQ1H6L4-6NPbeg8HHN09w`,
daily `?daily=1`.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min.
- Never use Chrome's `--virtual-time-budget`. No physics changes. Never
  remove a thread's border; no look change at rest. Never terminate the
  gf compile worker mid-link. Delete only Chrome profiles your own kit
  created, by their exact names.
- Stop when land-ready or at 2 h wall clock (`Get-Date` now and at each
  milestone). Then commit, append a `## Handoff` here and report: step
  1's table, the variants and their numbers, the picture comparison with
  file paths of the crops, a `Ledger items` list and the handle fields.
