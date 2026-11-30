# K1643 stage 5: the snapshot channel as rp=gf's default, the two blockers

Performance, with exact bars. No look changes. Continue on branch `k1643-s4` in its worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1643-s4` (stage 4's handoff is in
`docs/design/K1643_s4_brief.md` there, notes and tools in `.claude/probes/K1643s4/`). Read both first.

## Known (stage 4, 387f5d046, not landed)

- The channel is exact now (arc tables written at install, ec973a62e; closed during the reveal, a pluck, flow,
  splineBend) and gives A's drag 14.9 -> 25.6-26.1 installs a second, L's 15.0-15.7 -> 20.0-20.2.
- Blocker 1, correctness: the overlays' under windows (`r.underWindows`) go stale in a drag with the channel
  open (56 of 56 chains, up to 0.57 ctrl; `uw_stale.mjs`). Gameplay's yarn and markers read them.
- Blocker 2, cost: main's gap-window build costs 5-7 ms more per install on the channel (L 13.3 -> 20.6 ms),
  main busy 54 -> 66 % on L and 58 -> 82 % on A, substeps a second down 1.7-3 %. Not separated: the arc-table
  write's share (time caec55092 against ec973a62e), and whether main rebakes inherited gap rows
  (`stats.inhRows`).

## This stage

1. Blocker 1: with the channel open, everything main's overlays read from the renderer equals the posted
   path's at the same frozen state (`uw_stale.mjs` at 0, and list what else `fabric_maze_renderer` and the
   markers read; check each). Pixels with a walked trail drawn mid-drag: 0 px channel against posted.
2. Blocker 2: find the extra install cost by measurement and remove what is avoidable, exactly (tables digest
   0 diffs).
3. **Done:** steps 1 and 2; stage 4's exactness checks still 0 diffs and 0 px; in the drag on A and L, A B A B
   against master: installs a second up at least 20 %, substeps a second within 1 % of master, main busy % not
   above master's by more than 5 points; D unchanged; `npm test`, `npm run build` green. If the cost bar is not
   reachable, report the measured split and stop: do not trade it away.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. Existing worktree (see above),
branch `k1643-s4`, from `origin/master`; `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1643s4/`. Another agent (K1653) edits src/render/ribbon_renderer.ts and pluck_host.ts; a Muse run edits gf_look.ts: stay out of both. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; a Muse run and another agent also take it, so do exactness work first and timings in few,
short batches); ports 5850 to 5854; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1643s4/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.

