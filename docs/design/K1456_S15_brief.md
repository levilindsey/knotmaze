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

## Handoff (2026-12-09, about 22:55; agent of claude session 09c7a672, stopped)

**Verdict: not Done.** Items 1 and 2 did not bring either cold first gf picture sooner. Land-ready: **items 3 and 4
alone**, branch `k1456-s15-34` (8a8962736, then probe commits). Items 1-4 together, as evidence only: branch
`k1456-s15` (304c3e1ce items 1+3+4, 04b62a3db item 2). Pins moved: none.

- **Item 3 (K1752):** `LOADER_FADE_MS` lives in `src/ui/loader.ts`, and the loader's transitions read it.
  `src/app/chrome_gate.ts` re-exports it and adds `liftOnFailure(gate, classList, target)`, which lifts `km-intro`
  on the first `error` or `unhandledrejection` before the first picture. `main()`'s catch removes the class too.
  Test: `test/app/chrome_gate.test.ts` (12 tests, 5 of them new).
- **Item 4 (K1759):** `GfPass.routeSources()` lists the active set's fulls, the cell-routed tier and the reveal's
  set. `stats.compileRouteAt` is stamped once the worker has linked each of them. It is a stat only: the worker's
  `all` is unchanged. On a cold A_4 load the route was stamped at 263.8 s, and `all` never came.
- **Item 1 marks** (cold, medians of 6):
  - compile worker created: master 0.82-0.83 s, items 1-4 0.29-0.30 s;
  - first link start: master 0.82-0.83 s (its sources message), items 1-4 0.81-0.85 s (l0), so unchanged.
- **Item 2:** a 20 ms poll (`pollCompileFast`):
  - 9.5-10 polls and 53-54 ms of main before the first picture;
  - heard to pass1: 0.38-0.39 s, against master's 0.33-0.45 s;
  - main-thread COMPLETION_STATUS reads before the first picture: on a4, master 444 / 590 ms and items 1-4
    471.5 / 540 ms; on dy, master 451.5 / 385 ms and items 1-4 496 / 401 ms.
- **K1757:** master plain against 4x, interleaved, 3 each:
  - worker created 0.76 to 1.89 s;
  - wave 1 0.35-8.95 to 0.49-7.48 s;
  - pass1 23.29 to 22.82 s.

  So the throttle delays issuing the compile by about 1.1 s, but it does not delay wave 1 or the first picture,
  and the 1.4 s later wave 1 did not reproduce. Nothing of ours to fix.

**Cold plain, pass1 medians (s) and paired change minus master:**

| Build | Link | Master | Change | Paired |
|---|---|---|---|---|
| items 1-4, 6 each | a4 | 27.66 | 27.95 | +0.79 |
| items 1-4, 6 each | dy | 27.71 | 29.04 | +1.59 |
| items 3+4, 3 each (22:43-22:49) | a4 | 26.64 | 24.01 | -4.93 |
| items 3+4, 3 each (22:43-22:49) | dy | 24.26 | 24.73 | -0.53 |

Loads ranged from 21 to 37 s.

**4x throttle, items 3+4, 3 each:**

| Link | Master | Change | Paired | Wave 1 done, paired |
|---|---|---|---|---|
| a4 | 23.61 | 21.59 | -2.02 | -0.67 |
| dy | 22.06 | 23.26 | +0.35 | +0.86 |

**Other checks:**
- Daily without gf, 6 each: shown 7.72 s against 7.48 s, paired -0.23 s (pass).
- Warm return, one shared profile, 10 each after a dropped warm-up pair: pass1 1.60 s against 1.59 s, paired
  -0.02 s (pass).
- Pixels at rest against master, start dot masked:
  - A_4: 4 px against the control's 4 px, at the same place (1408-1409, 593-594);
  - L: 0 px, with a control of 0 px;
  - pass.
- Long capture on A_4, one per build, master then items 3+4:
  - blank frames after the loader's first: 0 and 0 (master's one blank frame was at the loader's own first
    frame);
  - frames of today's renderer: 0 and 0;
  - worst frame: 198.7 ms against 198.8 ms (pass).
- `npm test`: 3352 passed, 9 skipped. `npm run build`: green.

**What is left:**
- Merge `k1456-s15-34`, then close K1752 and K1759 with it.
- The cold first picture is the GPU process's compile, heard at 21-28 s. Everything around it adds up to under
  1 s: worker start 0.3-0.8 s, heard to pass1 0.3-0.45 s. Only cheaper programs (S14, S16) can move it.
- A 0.5 s change cannot be resolved this way: cold loads drift by the hour, and paired differences spread ±3-5 s.
- Item 1's early worker and item 2's fast poll gain nothing. Leave them on `k1456-s15` and do not land them.
