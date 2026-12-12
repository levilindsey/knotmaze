# K1803: start gf's first compiles earlier

Levi, 2026-12-08: "We've really got to fix the initial load time."
Bar: the picture does not change (0 px); an exact change.

S32 (Handoff in `docs/design/K1456_s32_brief.md` on branch `k1456-s32`)
observed on a cold A_4 load: the compile worker posts the first set's
sources at 0.56 s after navigation and FXC starts at 0.63-0.71 s; C, B
and A finish at 8.88 / 9.77 / 11.59 s; first pass at 11.99 s, loader
gone at 12.02 s. So up to about 0.5 s sits before the compiles start and
about 0.4 s after the last one ends.

## This stage (on master's code, not the k1456-s29..s33 branches)

Worktree `.claude/worktrees/k1803 -b k1803 origin/master`.

1. A timeline of what happens between navigation and the first compile
   call, and between the last link's end and the first pass (script
   fetch and parse, worker start, scene build, what the sources wait
   for). Observed, from marks or a trace.
2. Move the first set's compile start as early as it can exactly go
   (for example: sources that do not depend on the scene built and
   posted before the scene is; the worker started from an inline
   preload; the slowest program, A, issued first), and cut any wait
   between the last link and the first pass. No change to what is
   compiled or drawn.
3. Measure: cold first full picture against master, interleaved, n >= 5
   each on A_4 and the daily, `PRE=6000` mode and right after launch
   (the S29 kit's method: `git show k1456-s31:.claude/probes/K1456/s29/`
   has it; copy what you need into `.claude/probes/K1803/`). Accepted as
   a saving: faster in at least 8 of 10 pairs. 0 px on A_4, D_1, L, the
   daily; second-visit load not slower; `npm test`.

Land-ready: the saving as above, 0 px, tests green. If the timeline
shows nothing exact to gain, say so and stop.

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, D_1 `?1&tlk=border`, L
`?3.FCBQ1H6L4-6NPbeg8HHN09w`, daily `?daily=1`.

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked.
- Perf lock through `scripts/perf_lock.ps1`, holds under 25 min.
- Never terminate the gf compile worker mid-link. Never use Chrome's
  `--virtual-time-budget`. No physics golden changes. Never show the old
  renderer. Delete only Chrome profiles your own kit created, by their
  exact names.
- Stop when land-ready or at 2 h wall clock (`Get-Date` now and at each
  milestone). Then commit, append a `## Handoff` here and report: the
  timeline, what moved, the cold table, a `Ledger items` list and the
  handle fields.
