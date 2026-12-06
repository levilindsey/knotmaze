# K1646 stage 1: the three stray marks go

Look fix, rp=gf. `src/render/gpu_field/` (most likely `gf_look.ts` and the tables that feed it).
Tools to reuse: `.claude/probes/K1696/` on branch `k1696-pics` (runner + crop script, the three places'
pictures in its untracked `out/` in worktree `.claude/worktrees/k1696-pics`), `.claude/probes/K1687/s1|s2/`
(kcount, places, page, jacmp, cap, tdiff, timing) and `.claude/probes/K1688/s2/` (dbg.mjs + `peek_hook.ts.txt`
for a readback of the packed target).

## What Levi said (2026-12-06, of the three pictures on the decision page)

"K1646: Fix all."

## The places (today's master, capture pixels at device scale 2, default settings)

1. **Ring**, A_6 (2153,676): a small slanted closed dark ring with a pale hole, standing alone on the fill,
   touching no border.
2. **Specks**, A_3 (875,614): two small dark specks about 5 px wide just below the end of a border, apart
   from it, under its shadow.
3. **Spike**, A_4 (1838,661), junction j120 at (1821,663): a thin dark spike about 5 px long past the tip of a
   teardrop loop where its two borders meet (K1640).

Not established for any of them: which piece draws the ink (a corner, a cap, a joint arc, a gap edge, a far
corner). Find out from the scene and a debug capture before changing anything; observed and inferred apart.
The three may have three causes.

## This stage

1. Per mark: the pieces there and the code path and table entry that draws the ink.
2. The fix: the mark is gone and the borders around it stay as master draws them. You own the technique.
   Rules that stand: never remove a thread's border; never trade a hook for a point; the under pass keeps its
   width and heading; tight turns keep today's ball (K1572); the shadow gap (K1688), the one-gap twist rule
   (K1604 s17) and the jag's rounded corner (K1687: A_5 (1197,469) and (1191,513)) keep their looks.
3. Every place the fix changes on A_3, A_4, A_5, A_6, A_7, A_a, A_c, A_d, D_1 and L: changed px per maze
   (threshold 8 levels) and a page (`.claude/probes/K1646/s1/out/page/index.html`, untracked), one row per
   changed place (before x3 and x8, after x3 and x8), the three named marks first. View every row and class
   it: a named mark / a mark of the same kind (stray ink touching no border, or a spike past a tip, gone
   after) / anything else (a miss: fix or report). A clean V, square, bevel, round or cap that changes is a
   miss. If more than about 20 places change, report the count and the three clearest examples instead of
   forcing it. A mark you cannot remove without a miss stays, reported with its cause.
4. **Done:** the three marks are gone in your pictures; no miss row; a same-build pair is 0 px; `npm test`,
   `npm run build` green; gf pass timing on A_4 level against master under the perf lock.

## Done report

Verdict first: ready to show Levi, yes or no. Per mark: the cause in two sentences, the change in two. The
changed places with counts per class, the page's path, tests, what is left. Then a `Ledger items` list and the
handle fields.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree before anything else:**
`git worktree add -b k1646-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1646-s1 origin/master`,
then work ONLY there (not in the folder you start in); `node_modules` as a directory junction to the main
checkout's (never `npm install`). Probe tools in `.claude/probes/K1646/s1/`. Another agent (K1695) changes
`solveGfCorners`' far solve in `tables.ts` at the same time, on ports 5870 to 5874: yours are ports 5880 to
5884; keep your diff narrow, stay out of the far solve unless a mark's cause is there (then say so), and say
which functions you changed.

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; `npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most
60 lines; never read a json, a log or a capture whole; view composited sheets (five rows a sheet), one image
at a time. Read code ONLY through the shell (Select-String, Get-Content ranges); the Read tool only on the
exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); look shots pass `&snd=none` and wait for
`__knotGf.stats.passes > 0`; every timing and pixel-exact capture under the perf lock
(`scripts/perf_lock.ps1`; never delete another owner's lock); refuse a busy port and check the listener is
your build; throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers
and Chromes and delete your preview build directories under `$env:TEMP` before you stop. **Never `git worktree
remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction.** Commit WIP at every
milestone, the first within 30 minutes, and after any compaction, with a short
`.claude/probes/K1646/s1/notes.md` (`git add -f` for probe tools, never their outputs). Never push, never bare
`git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Do not move
gf's border strokes toward the old renderer's, and do not use the old renderer's strokes as a bar.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here (copy this brief into your
branch first), commit, and report as under Done report.
