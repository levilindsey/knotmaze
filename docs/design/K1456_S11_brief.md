# K1456 S11: the next cut of the first gf picture's compile, exactly (rp=gf cold wait)

Levi, 2026-12-08: "We've really got to fix the initial load time. Let's focus on perf this week". Landed on
master (0aabaa434): S7's compile gate and S9's three-pass split. A_4's cold first gf picture is about 29 s
on a quiet desktop (master before: about 44 s). Offline FXC now: pass A' 11.3 s, pass C 8.7 s, pass B
11.7 s (S9's handoff in `docs/design/K1456_S9_brief.md`; S7's table in `docs/design/K1456_S7_brief.md`:
of the old pass A, the corner faces loop was 27%, `vtx` 21%). Tools: `.claude/probes/K1456/s7/` (offline
FXC harness `fxc.ps1`, `hlsl.mjs`, `callgraph.mjs`), `s9/` (`r9.ps1`, `t9.mjs` cold loads, `cap9.ps1`),
`s10/` (`warm10`, `drag10`, `ov10`, `run10`, `agg10.mjs`, `gl10`), `s6/px6.ps1`.

## This stage

First, measure where the 29 s goes now on one cold A_4 load (`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`): time
from navigation to worker start, each of the three first programs' compile start and link end (do they
compile in parallel or in a row? how many compile at once?), the time from the last link to the first
picture, and everything before the worker starts (scene build, settle). State the table. Then cut the
largest part, drawing the same pixels. You own the technique. Leads: the three programs in parallel if they
are not; the largest function left in the slowest of the three (time candidates offline first, minutes
each); anything on the main thread that delays the worker's start.

Off Direct3D (`GfPass.halves` false) nothing may get slower or change.

**Checks:** the offline table before and after; cold first gf picture on A_4 and the daily
(`?daily=1&rp=gf&gfh=1`), six fresh profiles each for master and the change, interleaved; time until every
program is linked (no worse than +10%); warm return within 0.1 s (ten each); 0 px against master at rest on
A_4, L (`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`) and D_1 (`?1&tlk=border&rp=gf&gfh=1`) with a
master-vs-master control, and with the path highlight shown on A_4; gf pass time mid-drag within 5%; three
long frame captures per build: no blank frame, no frame of today's renderer, 0 px across each swap; GPU
memory of any new target stated; `npm test`, `npm run build` green; pins moved named (no golden re-frozen).

**Done:** A_4's cold first gf picture at least 4 s sooner than master the same hour (median of six), the
daily no slower, and the checks. Otherwise nothing lands: report the tables and what a next stage needs.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s11 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s11 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1456/s11/`. Ports 5970 to 5974.

**The perf lock goes stale at 30 minutes:** hold it at most 20 minutes at a time (`scripts/perf_lock.ps1`),
release between batches, wait for it inside ONE blocking command. Never delete another owner's lock. Build
and warm outside the lock. Offline FXC timings also take the lock.

**Keep your context small:** long output to a file, read at most 40 lines; test and build output to a file,
last 15 lines; Get-Content ranges of at most 60 lines; never read a json, log, trace, capture or shader
source whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Wait for a batch inside ONE blocking command; do not end your turn while one runs.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock; a fresh `--user-data-dir` per cold load (never
`$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill your
servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Never
terminate the compile worker mid-link. Commit WIP at every milestone, the first within 30 minutes
(`git add -f` for probe tools, never outputs). Never push, never bare `git stash`, never edit LEDGER.md,
never touch the phone. Do not change any look. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 60 lines:
verdict first (landable, yes or no), the where-the-time-goes table, the offline table, the change, the cold
and warm tables, each check's numbers, pins moved, what is left; then `Ledger items` and the handle fields.
