# K1604 stage 14: the soft fade must not end on a hard edge (rp=gf)

Read first: `K1604_s13_brief.md` with its `## Handoff (stage 13)` (on master; the port landed as 40a67f60f:
`src/render/gpu_field/gf_inherit.ts`, `lkGap`/`lkFringe` in `gf_look.ts`; tools in `.claude/probes/K1604/`,
the page builders and frozen-state captures in the `k1604-s11` worktree's `.claude/probes/K1604/s11/`).

## Levi's verdict (2026-11-28, on `rows_1.png` / `rows_2.png`, k1604-s11 worktree `out/pages/`)

- Row 9 (A_3 x73): good. It must not change.
- Row 11 (A_3 x166, about (1321, 1497)): "the fade ends abruptly, it'd be nice if it tapered or ended more
  gradually".
- Row 12 (A_3 x316, about (1854, 1526)): "also has a bit of abruptness, but not as bad".

What the pictures show (observed by the coordinator at x8): row 11's feather starts at full black on a hard
straight edge, detached from the solid border above it, then fades; row 12's feather fades along its length
but stops on a hard square cut at its pale end and has a hard start too. The goal is his words: every end of
a faded border resolves gradually (a taper or a fade to nothing), no hard edge across the border.

## This stage

1. **Cause, observed**: for rows 11 and 12, say which window edge or clip draws each hard edge (the inherited
   window's far end, the fade length running out, a neighbour window, the flagged-arc boundary, the tier
   route). Pixel evidence, not inference.
2. **Fix it in `src/`** so both ends at rows 11 and 12 resolve gradually. You own the technique. Bounds:
   row 9 and rows 2, 5, 6 (A_6 x326, A_3 x37, A_3 x195) keep their look; never remove a thread's border;
   the under pass keeps its width and heading; no `discard` inside a value-returning GLSL function
   (render-gpu-field.md); the bake stays split (rows in the worker, finish on main).
3. **Pages, viewed by you before reporting**: `master now | stage 14` at rows 2, 5, 6, 9, 11, 12, 13, 17 and
   at K1635's places (A_4 x106, A_3 x298, A_4 x61, A_3 x348, A_6 x42), medium x3 and close x8, same frozen
   states; plus a page of every other place where more than 20 px changed on A_3, A_4, A_6. Say for each
   place, in one line, what you see. If a K1635 fault goes away or gets worse, say so; do not chase it.
4. Numbers: px changed against master on and off the flagged arcs (off must be 0); `gwMs` p50 and builds per
   30 s on A_4 against master (within 10%, perf lock); the tier's first draw under 100 ms on a warm load.
5. `npm test` and `npm run build` green.

## Done

Verdict first: ready to land, yes or no. The cause in one or two sentences, the fix in three, the page
paths with your one-line reading of each place, the numbers, tests and build, what is left.

## How to work

`Get-Date` first. PowerShell. New worktree `...\worktrees\k1604-s14`, branch `k1604-s14`, from
`origin/master` (the new history: plain commits are fine here). Copy the untracked tools and captures you
need from the k1604-s11 and k1604-s13 worktrees. `node_modules` as a directory junction to the main
checkout's (never `npm install`). Write only inside your worktree (check your paths). Read code through the
shell in line ranges; the Read tool only just before an Edit, and for images. Real-time Chrome only; every
timing under the perf lock (`scripts/perf_lock.ps1`; read a lock before touching it, never delete another
owner's), one at a time, ports 5710 to 5714; refuse a busy port and check the listener is your build;
throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers, Chromes
and probe processes before you stop. Commit WIP at every milestone, the first within 30 minutes, and after
any compaction (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`,
never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Keep context small.

## Stop rule

Stop when every Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief and `git log`. Order of value: the cause, the fix at rows 11 and 12, the viewed pages, the
numbers. On stopping: commit WIP, append `## Handoff (stage 14)` here, commit, and report as under Done,
plus a `Ledger items` list and the handle fields.
