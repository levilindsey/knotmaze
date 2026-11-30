# Recount on today's master: four open look items (captures only, no src change)

The mazes moved on 2026-11-29 (K1636 a547b40e0, K1626 6e0487a9b) and K1632 (f8699df0d) changed borders at
crossings beside arm ends. Four items name places on older builds. For each, show whether the fault still
exists on today's master, `&rp=gf&gfh=1`, with large crops (x3 and x8). You judge nothing: you find, capture,
measure and describe what is on screen in one plain line per crop.

1. **K1586** (Levi, Nov 23): an eye loop a little larger than the balls with a gap in its border on one side
   (was beside crossing x100 on A_3). Find every small eye loop (a kink eye up to twice the ball size) on A_3,
   A_4, A_6; measure the longest stretch of missing border around each loop that is not a crossing gap; page
   of the 12 worst.
2. **K1587** (Levi, Nov 23): a junction with a crossing just above it, where before the crossing only one
   thread's border shows where two should (was beside x305 on A_3). Find junction arms with a crossing within
   1.5 thread widths; page of the 12 where the least border ink lies between junction and crossing.
3. **K1642**: pinholes of paper inside ink (islands of at most 6 px fully enclosed by ink) and the two odd
   kinds (a grey smudge beside a junction; a small closed loop of border under 0.6 w across). Finder:
   `.claude/probes/K1627/` in the k1627-s3 worktree (copy what you need). Count on A_3..A_d; page of all.
4. **K1641**: K1604 s7's rows 12 and 17 (k1604-s7 worktree, `.claude/probes/K1604/s7/out/pg_rows_*.png`): an
   under thread's border running alongside another border into a junction, ending in a square pale end or a
   wedge. First show the two old places on `a547b40e0^` with and without f8699df0d's rule (branch
   `k1632-s1-oldfix`, 4c2088c96, holds the old build plus the rule); then the 8 most alike places on master.

**Done:** four pages (at most 12 rows each, labelled with maze, pixel and the measure), viewed by you, with a
count table per item; master against master 0 px first. No `src/` or `test/` change.
## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\recount-1130`,
branch `recount-1130`, from `origin/master`; `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/recount_1130/`. Other agents are
working tonight: K1635 in `src/render/gpu_field/`, K1637 in `src/core/`, a Muse run in `src/physics/`. Hands off their areas. Read code through the shell in line ranges and write long
outputs to files (print only the lines you need); the Read tool only just before an Edit, and for images.
Real-time Chrome only (never `--virtual-time-budget`); every timing under the perf lock
(`scripts/perf_lock.ps1`; expect to wait inside the call; never delete another owner's), ports 5800 to 5804;
refuse a busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); leave any Chrome or server that is not yours alone; kill yours before
you stop. Commit WIP at every milestone, the first within 30 minutes, and after any compaction (`git add -f`
for probe tools, never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch
the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 1 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and give the Done report:
verdict first (ready to land, yes or no), cause, rule, tables, absolute page paths with a one-line reading
each, numbers, tests, what is left, a `Ledger items` list and the handle fields.

## Handoff (recount agent, 2026-11-30 01:30)
Captures: master 263f801b1 A_3..A_d (out/m0), pinned rerun out/m1: 0 px differ on all 11 mazes. Old builds on A_3/A_4 pinned to the K1604 m0 hash+view.
Tools: `.claude/probes/recount_1130/` (item1..4.py, page.py, grid.py, cap.ps1, runall2.ps1). Outputs untracked under its out/.
Open: item 4's alikeness measure (pale-gap px near a junction-adjacent crossing) ranks the two old places only 42/483 and 112/483, so the 8 master picks are weak; the old places did not show the wedge at my crop centre. Pages 1,2,4 were viewed at reduced size.
