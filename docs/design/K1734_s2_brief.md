# K1734 stage 2: bring the picked highlight (no border of its own) onto today's master

Levi, 2026-12-08: "The traveled-path highlight should not have it's own border", and, shown the sheets,
picked **A (`u_on`)**: branch `k1734-s1` as of 18b1b4795 (handoff ecc7054f1): the olive rim, K1424 s3's band
stroke round turns (`lkRI`) and the double-alpha grey edge all removed; the threads' own borders and gaps
untouched. Stage 1's brief and handoff: `docs/design/K1734_s1_brief.md` on that branch; notes and tools
`.claude/probes/K1734/` there (`notes.md`, `cap.mjs`, `stats.py`, `time_ab.ps1`).

Master has moved since (K1456 S5/S6: gf's full programs are two passes on Direct3D, `gf_halves.ts`; K1738:
the compile starts at page load), so the branch will not merge clean and the look code now runs in pass B.

## This stage

1. New worktree from origin/master; re-apply stage 1's change there (cherry-pick its src commits or re-do
   them by hand; the branch does not hold the old history, check with
   `git merge-base --is-ancestor d39e363fe k1734-s1`, exit 1). It must hold on both paths: the two-pass split
   (Direct3D) and the one-program path (`__knotGfOpts.halves = false`).
2. **Checks:**
   - With the highlight shown on A_4 (`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`, stage 1's route in `cap.mjs`):
     0 px between your build and a build of 18b1b4795 (if 18b1b4795's picture differs from yours only
     because master moved, show that with a master-vs-old-master control and say so).
   - With no highlight: 0 px against master on A_4, L (`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`) and D_1
     (`?1&tlk=border&rp=gf&gfh=1`), `PRELOAD=1`, `&phw=0`, page chrome masked, master-vs-master control
     (`.claude/probes/K1456/s6/px6.ps1`).
   - Stills with the highlight on D4 and L at the places stage 1 used (start, straight, crossing, junction
     turn, head end, under pass, loop end), master beside the change, 4x crops, one sheet per maze, in
     `.claude/probes/K1734/out/` (untracked). View them yourself: no rim, no stroke, no grey edge; thread
     borders and gaps as on master. Report the sheet paths.
   - gf pass time mid-drag with the highlight shown, master against the change (`time_ab.ps1`): within 5%.
   - `npm test` and `npm run build` green; every pin moved named (no golden re-frozen).
3. Not in scope: the hard pixel step where the gold ends at a branch (master's fill look has it too).

**Done:** all checks hold. Otherwise report what failed; nothing lands.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1734-s2 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1734-s2 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Ports
5980 to 5984. No other agent is editing `src/` now.

**The perf lock goes stale at 30 minutes:** hold it at most 25 minutes at a time (`scripts/perf_lock.ps1`);
never delete another owner's lock; wait inside one blocking command.

**Keep your context small:** long output to a file, read at most 40 lines; test and build output to a file,
read the last 15 lines; Get-Content ranges of at most 60 lines; never read a json, log, capture or shader
source whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; a
warmed profile per build so captures do not wait on cold compiles (never
`$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill your
servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Commit
WIP on `k1734-s2` at every milestone, the first within 30 minutes, and after any compaction (`git add -f`
for probe tools, never outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the
phone. Do not remove or thin any thread's black border. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report: verdict first
(landable, yes or no), the pixel counts, the sheet paths, the pass times, pins moved, what is left; then
`Ledger items` and the handle fields.
