# K1456 S15: the waits around the compile (start it sooner, hear it sooner, never hide the panel for good)

Levi, 2026-12-08: "We've really got to fix the initial load time. Let's focus on perf this week". Master
(7169ee2c5, S11-S13) shows the cold first gf picture at about 21 s; the three first programs compile side
by side in the compile worker. K1756's table (`docs/design/K1756_s1_brief.md` Handoff): everything but
compiles is done by 1.25 s. Another agent (S14) is making the three programs themselves cheaper, in
`src/render/gpu_field/gf_glsl.ts` and `gf_halves.ts`: do not touch those files. This stage is what sits
around the compile.

## This stage, in this order

1. **Start the compile sooner.** S11 measured the compile worker created at 0.9 to 1.0 s and the first
   program's link starting at about 1 s; K1756 measured today's warm-up starting at 0.37 to 0.42 s (script,
   module, `app.init`). Find what the worker's start and its first `compileShader` wait on (the scene build?
   the route? source strings built late?) and start them as early as the inputs exist: the first three
   programs' sources should not depend on the maze. State the before/after marks.
2. **Hear it sooner.** The gate polls link status every 250 ms while the first programs are pending (S11's
   extra): poll every 16 to 30 ms (or on the worker's message) once a link is plausible, without burning main
   time for 20 s. K1757: at 4x CPU throttle today's wave 1 ends 1.4 s later though it starts only 0.13 s
   later; find whether a busy main thread delays issuing or noticing the compile, under gf too, and fix it if
   it is ours.
3. **K1752:** a load that throws before the first picture leaves the panel hidden forever (K1749's gate
   lifts `km-intro` only at the first visible render); lift it on that failure path too, and fold the
   duplicated `LOADER_FADE_MS` into one constant. Test it.
4. **K1759, if cheap:** gf's "all linked" signal waits for programs the maze never draws (10, 14, 15 on
   A_4) and never arrives; make it mean the route's programs.

**Checks:** cold first gf picture on A_4 (`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`) and the daily
(`?daily=1&rp=gf&gfh=1`), six fresh profiles each for master and the change, interleaved (S11's `t11.mjs` /
`r11.ps1`, S13's tools in `.claude/probes/K1456/s13/`); the same at 4x CPU throttle, three each; the daily
without gf no later than master by more than 0.2 s (six each); warm return within 0.1 s on ONE shared,
equally warmed profile (ten each: S13's rule); 0 px at rest against master on A_4 and L
(`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`), start dot masked (S13 `cap13.ps1`), with a master-vs-master
control; one long capture per build: no blank frame after the loader's first frame, no frame of today's
renderer, worst frame within 50 ms; main-thread time spent polling before the first picture (ms, before and
after); `npm test` (only while you hold the perf lock) and `npm run build` green; pins moved named.

**Done:** both cold gf first pictures at least 0.5 s sooner than master the same hour (median of six) with
the checks, and item 3 fixed with a test. If items 1 and 2 are worth less than that, land-ready is still
items 3 and 4 alone with their checks: say which you are reporting.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s15 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s15 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1456/s15/`. Ports 5950 to 5954.

**The perf lock is shared with another agent (S14) and goes stale at 30 minutes:** hold it at most 20
minutes at a time (`scripts/perf_lock.ps1`), release between batches, wait for it inside ONE blocking
command. Never delete another owner's lock. Build and warm outside the lock.

**Keep your context small:** long output to a file, read at most 40 lines; test and build output to a file,
last 15 lines; Get-Content ranges of at most 60 lines; never read a json, log, trace, capture or shader
source whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Wait for a batch inside ONE blocking command; do not end your turn while one runs.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock; a fresh `--user-data-dir` per cold load (never
`$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill your
servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Never
terminate the compile worker mid-link. Commit WIP at every milestone, the first within 30 minutes and then
at least every 30 minutes, on YOUR branch (`git add -f` for probe tools, never outputs). Never push, never
bare `git stash`, never edit LEDGER.md, never touch the phone. Do not change any look. Helpers on sonnet,
mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 55 lines:
verdict first (landable, yes or no, and which items), the before/after marks, the cold, throttled and warm
tables, each check's numbers, pins moved, what is left; then `Ledger items` and the handle fields.
