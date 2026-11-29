# K1632 stage 1: converging borders beside a junction (rp=gf)

## Levi

2026-11-27, on `pg_rows_1.png` (k1604-s7 worktree, `.claude/probes/K1604/s7/out/pg_rows_*.png`, untracked):
the hook at the top of row 7 "is wrong enough to work on". Row 12 (a square pale end) and row 17 are the same
kind and not judged yet. Where an under thread's border runs alongside another border into a junction, the
two merge into one thick line, a hook or a wedge.

Binding looks: never remove a thread's border; never trade a hook for a point; the under pass keeps its width
and its heading; tight turns keep today's ball; do not move gf's border strokes toward the old renderer's and
do not use the old renderer as a bar. The bar is what Levi approved: plain threads with their own borders
meeting cleanly, as at the good places of `K1604_s16_brief.md`'s handoff.

## Known

No gap switch-off changes rows 7 and 12 (K1604 s7), so it is the junction's joinery, not the crossing gap.
The mazes moved on 2026-11-29 (K1636 a547b40e0, K1626 6e0487a9b): the old capture pixels are gone on master.
`pwsh scripts/preview.ps1 -Port <p> -Ref a547b40e0^` serves the build that still has them.

## This stage

1. On the old build, at row 7's hook: which field terms draw the merged line (which arm's outline, which
   member, which rule in `src/render/gpu_field/`), observed by switching terms off or dumping the field at
   those pixels, not inferred.
2. Find every place of this kind on today's master on A_3, A_4, A_6 and `?3.FCBQ1H6L4-6NPbeg8HHN09w` (a
   numeric finder from step 1's cause: say what it counts). Table: count per maze.
3. Fix it in `src/render/gpu_field/`. You own the technique. A general rule only, no place-by-place tuning.
   No `discard` inside a value-returning GLSL function; the bake stays split.
4. **Done:** the finder's count down by at least half per maze, no place worse; 0 px against master away
   from the found places (real captures, floor first: master against master); `gwMs` p50 and builds per 30 s
   on A_4 within 3% of master (perf lock); `npm test`, `npm run build` green; pages viewed by you, `master |
   stage 1`, medium x3 and close x8, `&rp=gf&gfh=1`: one page for Levi of at most 4 rows (the clearest
   places, including any that got worse or lost border), further pages for the rest, a one-line reading each.

## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the rule in three, the count table, the
page paths with readings, numbers, tests, what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1632-s1`,
branch `k1632-s1`, from `origin/master`; `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1632/`. Another agent
(K1585, stub ends at 3-way junctions) edits the same directory: keep your diff narrow and say which
functions you changed. Read code through the shell in line ranges; the Read tool only just before an Edit,
and for images. Real-time Chrome only (never `--virtual-time-budget`); every timing under the perf lock
(`scripts/perf_lock.ps1`; never delete another owner's), ports 5760 to 5764; refuse a busy port and check
the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop. Commit WIP at every
milestone, the first within 30 minutes, and after any compaction (`git add -f` for probe tools, never their
outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on
sonnet, mechanical work only. Keep context small.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. Order of value: the cause, the finder, the fix, the pages, the cost. On stopping:
commit WIP, append `## Handoff (stage 1)` here, commit, and report as under Done report.

## Handoff (stage 1)

Done holds (2026-11-29, 15:12). Branch `k1632-s1`, worktree `.claude/worktrees/k1632-s1`; the fix is 03bbfd731
(`pinClipDistances` in `src/render/gpu_field/tables.ts`, constant `GF_PIN_END_EPS`), the re-pin cb6eb247e
(`test/render/gf_home_glsl.test.ts`, j_cross's pack digest). Nothing else in `src/` changed.

- Cause: a capped arm's home tail (`max(L, min(ahead, 4h))`, K1438) ends exactly at the crossing pin ahead, and
  `pinClipDistances`' `<=` inside test counted that pin as inside the interval, so both its key windows were clipped
  to `win` though its far-side overlap reaches further. The depth hat ran out mid-overlap, both keys read 0, the dome
  alone ordered the threads and neither border drew: a border cap beside the neighbour's border, the hook.
- Rule: a pin at an interval's far end (within 1e-9 of arc) is inside it only on the side facing the interval; its
  far side is measured like any outside pin. It sits inside master's test, so no window can shrink.
- Finder (`.claude/probes/K1632/finder.mts`), sites master -> stage: A_3 148 -> 0, A_4 170 -> 0, A_6 163 -> 0,
  L 0 -> 0; windows grown 156 / 176 / 169 / 0, shrunk 0.
- Pixels (`cap.ps1`, `diffplace.py`, one session): floor master vs master 0 px on all four; master vs stage A_3 291,
  A_4 22, A_6 137, L 0 px, away from found places 0 everywhere. Most found sites change no pixel (the dome already
  orders the threads there). Ink removed only at A_4 q48 (1075,1437): one column of a stroke edge 20 -> 112 grey over
  ~8 px, not visible at x3, not explained by the CPU mirror (which shows no change there).
- Perf (A_4, M S M S, perf lock): gwMs p50 21.6/21.8 vs 22.0/21.8 (+0.9%), builds per 30 s 807/797 vs 797/806.
- Tests: `npm test` 255 files / 3249 tests passed, `npm run build` green.
- Pages (`.claude/probes/K1632/out/`, untracked): page_levi.png (4 rows), page_r7.png, page_A_3a.png, page_A_3b.png,
  page_A46.png. Readings in notes.md.
- Left: rows 12 and 17 of the K1604 s7 page are unjudged (same kind; not checked against this rule); A_4 q48's
  GPU-only softening is unexplained; the local probe branch `k1632-s1-oldfix` (4c2088c96, the old build + the rule)
  is evidence only, never to land.
