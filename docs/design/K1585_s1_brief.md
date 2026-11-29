# K1585 stage 1: stubs at 3-way junctions (rp=gf)

## Levi

2026-11-23, on review tile A_3 b1: at 3-way junctions "part of the fused threads' border runs on too far and
sticks into the junction" (at least 5 on that tile). A class fault he named.

Binding looks: never remove a thread's border; never trade a hook for a point; the under pass keeps its width
and its heading; tight turns keep today's ball; do not use the old renderer as a bar. The bar: at a 3-way
junction each border ends where it meets the next arm's border, with nothing running on into the body.

## Known

K1588's junction rule (140abd573) removed many (K1593), and K1604's soft fade (stage 16) changed stub ends
since; nobody has counted on a build that holds both. The mazes moved on 2026-11-29 (K1636, K1626), so old
tiles' pixels are gone on master: count on today's master.

## This stage

1. Census on today's master, A_3, A_4, A_6 and `?3.FCBQ1H6L4-6NPbeg8HHN09w`, `&rp=gf&gfh=1`, real captures:
   for every 3-way junction, the length of border ink that runs past the point where two arms' borders meet,
   into the body (say exactly how it is measured; check ten by eye against close crops). Table: junctions,
   stubs over 0.15 thread widths, the longest.
2. The cause at the three longest, observed (which field term draws the overrun: switch terms off or dump
   the field there).
3. Fix it in `src/render/gpu_field/`. You own the technique. A general rule only. No `discard` inside a
   value-returning GLSL function; the bake stays split.
4. **Done:** stubs over 0.15 w down by at least half per maze, none longer; 0 px against master away from
   3-way junctions (floor first: master against master); `gwMs` p50 and builds per 30 s on A_4 within 3% of
   master (perf lock); `npm test`, `npm run build` green; pages viewed by you, `master | stage 1`, medium x3
   and close x8: one page for Levi of at most 4 rows (the clearest, plus any place that got worse or lost
   border), further pages for the rest, a one-line reading each. If the census finds under five stubs in
   all, stop there and report: the class is already gone.

## Done report

Verdict first: ready to land, yes or no. The census table, the cause in two sentences, the rule in three, the
page paths with readings, numbers, tests, what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1585-s1`,
branch `k1585-s1`, from `origin/master`; `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1585/`. Another agent
(K1632, borders merging beside a junction) edits the same directory: keep your diff narrow and say which
functions you changed. Read code through the shell in line ranges; the Read tool only just before an Edit,
and for images. Real-time Chrome only (never `--virtual-time-budget`); every timing under the perf lock
(`scripts/perf_lock.ps1`; never delete another owner's), ports 5770 to 5774; refuse a busy port and check
the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop. Commit WIP at every
milestone, the first within 30 minutes, and after any compaction (`git add -f` for probe tools, never their
outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on
sonnet, mechanical work only. Keep context small.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. Order of value: the census, the cause, the fix, the pages, the cost. On stopping:
commit WIP, append `## Handoff (stage 1)` here, commit, and report as under Done report.

## Handoff (stage 1)

Stopped at step 1 by the brief's own rule (2026-11-29, 13:56 to 14:45): **the class is already gone on
today's master.** No `src/` change.

- Measure (`.claude/probes/K1585/census.py`): per 3-way junction, the body is the junction's own arm tubes
  (distance < h to the arm chains near the roots) plus each table corner's fillet fill (triangle from the two
  tangent points to where their tangents meet, minus the ball). Overrun ink is ink deeper than W + 2aa
  inside that body, within 1.2 world of the junction, outside foreign pieces. Each connected piece is a stub,
  its length the path along its ink from the border band it leaves, in thread widths.
- Master fd553cee2 (`&rp=gf&gfh=1`, pinned real captures, 0 px master against master): A_3 159 junctions,
  2 stubs over 0.15 w (longest 0.178 w); A_4 166 / 3 / 0.217 w; A_6 164 / 1 / 0.192 w; L 159 / none (L's
  threads draw filled with no outline in this capture, so it has no border to overrun). Six flagged in all; by
  eye one is a border running on (A_4 j120, a 1 px spike about 4 px past a tight '^' corner), two are sharp V
  points a pixel past where two borders meet (A_3 j6, j46), three are not overruns (A_4 j41 a gap fade, A_4 j10
  and A_6 j36 tips on a continuous border).
- Positive control, fe139583d (before K1588's junction rule, the build behind Levi's 11-23 note), same
  measure: A_3 161 / 11 / 0.543 w, A_4 168 / 11 / 0.330 w; the top ten are the named class by eye.
- Pages: `.claude/probes/K1585/out/dbg/K1585_s1_levi.png` (untracked; rebuild with `compose.py` from
  `tips.py` sheets), `tips_m1_close.png`, `tips_m1_wide.png`, `tips_p0_wide.png`, `sheet_a4_r.png`.
- Left: the one tight-corner spike (A_4 j120); tight corners keep today's ball, so it was not touched.
