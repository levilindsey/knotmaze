# K1715 diagnosis: gf draws A_4 differently after a cold shader load

Observed (`.claude/probes/K1139/flip/notes.md`, tools `ctl.ps1`, `pxgrid.mjs`, `stills.mjs` beside it and in
`.claude/probes/K1139/lighton/`): master against itself, rp=gf, link A_4
(`?4.FGH1HtvQeDjm6e4BII&rp=gf&xp=off&am=instant&gfh=1`), no move: a load whose gf programs compile cold
(settle lag about 21 s) differs from a warm load (lag about 1 s) by 2,462 px, 1,458 of them by one level, max
7, spread over the whole maze, same physics hash. D_1 (`?1&tlk=border&rp=gf`): 0 px. Cause not found.

## This stage (diagnosis only: change no file under `src/` on your branch's final commit)

1. Reproduce three times each way under the perf lock; say whether cold loads agree with each other.
2. Find what differs, observed: the tables gf uploads (hash each data texture and uniform block after the
   knot sleeps, cold against warm), the sim time or build count at which each table was last baked, any
   time-fed uniform (flow, pulse clock, background drift) still running at capture, a look or table baked
   while today's renderer was still on screen. Debug builds in throwaway preview directories are fine.
3. Name the term and class it: a real defect (a table baked from mid-settle state and never refreshed: say
   which and the one-line fix) or capture noise (a clock: say how a capture tool should pin it).

**Done:** the term named with the numbers that show it, or the list of what was ruled out with numbers.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git worktree add -b k1715-diag C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1715-diag origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1715/`. Ports 5975 to 5979. Another agent (K1456 S1) holds the perf lock for long
cold compiles this morning: wait inside one blocking command, and do your reading while you wait.

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; Get-Content ranges of at most 60 lines; never read a json, a log, a capture or a shader source whole;
view composited sheets, one image at a time. Read code ONLY through the shell; the Read tool only on the
exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock (`scripts/perf_lock.ps1`; never delete another owner's
lock); refuse a busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes and delete your preview build
directories and profiles under `$env:TEMP` before you stop. **Never force-remove a git worktree or
recursively delete a folder that holds a `node_modules` junction.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with notes in `.claude/probes/K1715/notes.md` (`git add -f` for
probe tools, never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the
phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
the term (observed apart from inferred), its class, the proposed fix or capture rule, what was ruled out;
then `Ledger items` and the handle fields.
