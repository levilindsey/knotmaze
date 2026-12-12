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

## Handoff (2026-12-11, branch k1803, final code 49697f3b4)

Not pushed, not merged. Kit: `.claude/probes/K1803/` (`cr.ps1` cold A/B,
`tl.mjs` timeline from a trace, `cap.ps1`/`cap.mjs`/`pix.ps1` 0 px);
outputs untracked under its `out/` (`tl*`, `ab_pre`, `ab_launch`,
`ab_launch2`, `cap-*`). Builds: `$env:TEMP\k1803-b\<sha>`.

### Timeline (observed, one traced A_4 cold load per build, PRE 6000)

| | master 134ad0dbe | 49697f3b4 |
|---|---|---|
| compile worker created | 0.56 s | 0.23 s |
| first FXC compile starts | 0.63 s | 0.32 s |
| link-backs idx 11 / 13 / 12 | 9.51 / 12.74 / 13.70 | 9.84 / 11.87 / 13.06 |
| first pass | 14.07 | 13.29 |

- Start side (observed): master spawns the worker after main's boot. The
  gf_app chunk is parsed by 0.11 s but instantiated only between main's
  tasks, and Chrome starts the worker thread and delivers its first
  message only when main is idle. So a worker spawned early (5c8d42776)
  still began linking at 0.61 s. The fix needs a 50 ms bounded yield for
  the module, plus a wait of at most 80 ms for the worker's new
  `{ issued }` message before main's boot long task.
- End side (observed): on master, B (idx 13) linked at 12.74 but was
  issued only after A was ready at 13.71, because pollPrograms issues one
  program at a time. The path from the last link-back to the first pass
  runs: the app's gated links (cache hits, 36-101 ms each on the GPU
  main thread), then the table switch (about 0.10 s), then the pass
  tick.

### What moved (no change to what is compiled or drawn)

1. `main.ts`: `gfBootGlobals` and an `import()` of gf_app before
   `app.init`. After init comes a yield of at most 50 ms for the module,
   then `gfPrestart` (the worker job posted before the scene), then a
   wait of at most 80 ms for `{ issued }`. If the module is late, the
   prestart runs whenever it lands, and main does not wait.
2. `gf_app.ts`: `gfPrestart` returns the promise of the worker's first
   message. `startCompileWorker` adopts the prestarted worker and replays
   what it heard.
3. `gf_compile_worker.ts`: posts `{ issued }` once, after the first
   links are issued. The app ignores it.
4. `gf_pass.ts` `pollPrograms`: before the first picture, every
   worker-linked full program of the routed set is issued together.
   Before, they went one at a time.

### Cold table (observed; first full picture, pass1 s; m = master, s = 49697f3b4; interleaved, fresh profile per load)

| mode | link | m median | s median | s faster |
|---|---|---|---|---|
| PRE 6000, r1-5 | A_4 | 13.37 | 12.79 | 4/5 |
| PRE 6000, r1-5 | daily | 13.06 | 12.44 | 5/5 |
| launch, r1-5 | A_4 | 13.12 | 12.84 | 3/5 |
| launch, r1-5 | daily | 13.05 | 12.77 | 4/5 |
| launch, r6-10 (extra set) | A_4 | 13.12 | 12.41 | 5/5 |
| launch, r6-10 (extra set) | daily | 13.17 | 12.94 | 3/5 |

- The bar (8 of 10 pairs):
  - Met with PRE 6000: 9/10.
  - Missed right after launch, in the set the bar names: 7/10.
  - A second launch set, run afterwards and shown here as extra
    evidence, not as a re-roll, went 8/10. That makes 15/20 across both
    launch sets.
- From these loads' compile log (observed):
  - First FXC start: master median 0.55 s (PRE) and 0.80 s (launch); the
    change 0.18 s and 0.44 s. That is about 0.36 s earlier in both modes.
  - Last link to first pass: master median 0.34-0.36 s; the change
    0.23-0.24 s. That is about 0.11 s cut, in all 30 loads of each
    build.
- The slowest link's own time, mean (observed): with PRE, m 12.30 s and
  s 12.33 s; at launch, m 12.16 s and s 12.40 s.
- Inferred, not isolated: at launch, the earlier start overlaps the
  compiles with main's boot and Chrome's own start-up work, so each
  compile runs slower and eats part of the head start. Link variance
  between loads (over 1 s, e.g. A's FXC at 13.80 s own in launch r1)
  swamps a 0.3-0.5 s gain in some pairs.
- Second visit (observed, launch set, warm load on the same profile):
  - pass1 median m 1.44 s and s 1.39 s, with s faster in 9/10 pairs.
  - First set linked: m 0.56 s, s 0.40 s.
  - Not slower.

### Checks

- 0 px (observed): `pix.ps1`, the S29 method (preload, freeze at sim 40,
  pinned clocks, 22-move walk; pre, on and nogold views, unmasked).
  - A_4, D_1, L and the daily: 0 px master vs master, and 0 px master
    vs 49697f3b4, in every view.
  - Same state hash per link, stamps confirmed, no fallback.
- `npm test`: tsc, then 265 files and 3341 tests, all passed.

### Open

- Land or not, a call on the launch-mode result: 7/10 in the bar's set,
  8/10 in the extra set.
- The 50 ms and 80 ms bounds are tuned on localhost. On levi.dev, where
  the chunk and the worker script come over the network, a late module
  or a late `{ issued }` costs up to 0.13 s of boot for nothing
  (inferred; not measured on a network or on the Pixel).
- The together-issue (item 4) is exact. The 0.11 s end-side cut is
  measured. Crediting it to item 4 is an inference, since items 1-3
  touch only the start; no A/B separates them.
