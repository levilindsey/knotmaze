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
