# K1756 stage 1: the cold load's parts that every renderer pays

Levi, 2026-12-08: "We've really got to fix the initial load time. Let's focus on perf this week". K1456 works
on rp=gf's shader compiles. This stage is everything else: on a cold load of the daily (the bare URL; read
`.claude/rules/probes.md`: `?daily=1` avoids a saved attempt) the first picture of the maze comes at about
8.1 s on the desktop with today's renderer (K1749 stage 3, n 12), and a white page with nothing drawn shows
for 0.29 to 0.44 s before the loader's dark page (K1753). Today's renderer is being deleted (K1745), so its
own shader compiles are NOT this stage's target; the parts both renderers pay are.

## This stage

1. **Table first.** One cold daily load on the desktop, today's renderer and `&rp=gf&gfh=1`: from navigation
   to first paint, to the loader's first frame, script download/parse (bundle and chunk sizes), generation
   (lattice, maze plan), scene build, the physics worker's start, the K147 load settle (sim seconds and wall
   seconds), shader compile waits (state them, do not work on them), reveal start, first picture. Say which
   parts run in a row that could overlap, and which are renderer-independent. Repeat the table with 4x CPU
   throttle (DevTools `Emulation.setCPUThrottlingRate`) as a stand-in for a phone; never touch the phone.
2. **Cut the largest renderer-independent part**, and the white page if it is cheap (dark background and the
   loader in the HTML before any script, for instance). You own the technique. The maze that appears must be
   the same maze in the same settled state: generation and physics results bit for bit (goldens and
   `byte_identity` stay green, the probe hashes of the settled state equal master's on the daily and A_4).

Stay out of `src/render/gpu_field/` and `src/render/shader_warmup*` and the compile gate (another agent,
K1456 S12, is changing them): if the largest part is there, report it and take the next one.

**Checks:** the before/after table; cold first picture on the daily with today's renderer and with
`&rp=gf&gfh=1`, twelve and six fresh profiles for master and the change, interleaved (K1749's tools:
`.claude/probes/K1749/` `run9.ps1`, `fc9.mjs`, `stats3.ps1`, `sheet2.mjs`); the same at 4x CPU throttle, six
each; warm return no slower (ten each); the white page's length before and after (frame capture); the loader
never blinks and the panel stays hidden until the first picture (K1749's rule, `stats3.ps1`); settled-state
hashes equal; 0 px at rest against master on the daily and A_4 (`?4.FGH1HtvQeDjm6e4BII`) with a
master-vs-master control (mask the DOM chrome band y 20..200, K1755); `npm test` (run it only while you hold
the perf lock) and `npm run build` green; pins moved named (no golden re-frozen).

**Done:** the daily's cold first picture at least 1 s sooner than master the same hour (median of twelve) on
today's renderer and no later under rp=gf, and the checks. If no renderer-independent part is worth 1 s,
nothing lands: report the table and what the numbers say the next stage should be.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1756-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1756-s1 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1756/`. Ports 5980 to 5984.

**The perf lock is shared with another agent (K1456 S12) and goes stale at 30 minutes:** hold it at most 20
minutes at a time (`scripts/perf_lock.ps1`), release between batches, wait for it inside ONE blocking
command. Never delete another owner's lock. Build and warm outside the lock.

**Keep your context small:** long output to a file, read at most 40 lines; test and build output to a file,
last 15 lines; Get-Content ranges of at most 60 lines; never read a json, log, trace or capture whole. Read
code ONLY through the shell; the Read tool only just before an Edit, and for images. Wait for a batch inside
ONE blocking command; do not end your turn while one runs.

Real-time Chrome only (never `--virtual-time-budget`); every timing and pixel-exact capture under the perf
lock; a fresh `--user-data-dir` per cold load (never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy
port and check the listener is your build. Kill your servers and Chromes and delete your preview builds and
profiles under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a
folder that holds a `node_modules` junction.** Commit WIP at every milestone, the first within 30 minutes
(`git add -f` for probe tools, never outputs). Never push, never bare `git stash`, never edit LEDGER.md,
never touch the phone. Do not change any look. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 55 lines:
verdict first (landable, yes or no), the where-the-time-goes tables (plain and throttled), the change, the
cold and warm tables, each check's numbers, pins moved, what is left; then `Ledger items` and the handle
fields.

## Handoff (stage 1, 2026-12-09, 18:44-20:20)

**Verdict: Done does not hold and cannot under this brief. No renderer-independent part is on the critical
path.** Today's renderer: everything renderer-independent is finished by 1.19-1.25 s (2.3-2.6 s at 4x). The first
picture waits on shader warm-up wave 1 until 7.66-7.71 s and comes 30 ms after it. Cutting every
renderer-independent part to zero would move the picture by about 0. The only serial renderer-independent stretch
ahead of the compile is navigation to the warm-up's start: 0.37-0.42 s, or 0.50 s at 4x (script, module run,
`app.init`). Starting the compile at t=0 would save at most that. One change is on the branch, the white page
(K1753). It is measured and checked, but it does not meet this brief's 1 s bar. Land it on its own or leave it.

**Where the time goes**: one cold `?daily=1` load per row, today's renderer, `inst` build (`marks.ps1`). Times
are s from navigation, from `tl.mjs` marks, nav timing and `__knotSettle`/`__knotPerf` at the picture.
`.claude/probes/K1756/` holds the tools; outputs were under `%TEMP%\k1756s1\tbl1` (deleted).

| part | plain (2 loads) | 4x CPU |
|---|---|---|
| first paint (the body's white) | 0.37 / 0.42 | 0.44 |
| loader page dark (fc9 frames, n 12) | 0.71 (0.60-0.77) | - |
| index chunk 548 KB (1.71 MB decoded), fetched | 0.08-0.13 | same |
| module runs (`k:mod`) | 0.22 / 0.30 | 0.33 |
| `app.init` + main up to the warm-up start | 0.23-0.37 / 0.30-0.42 | 0.36-0.50 |
| shader warm-up wave 1 (stated, not worked on) | 0.37-7.66 / 0.42-7.71 | 0.50-9.11 |
| generation on main (`buildSceneGraph`; the worker's prebuild is the same 81 ms in parallel) | 0.49-0.57 / 0.53-0.62 | 1.24-1.65 |
| scene build (`host.build`) to `beginSettle` | 0.57-0.61 / 0.62-0.65 | 1.65-1.89 |
| worker: spawn, ready (its clock), heard by main | 0.22, 0.44, 0.72 / 0.30, 0.49, 0.77 | 0.36, 0.51, 1.99 |
| K147 load settle (0.43 sim s, 456 ms of work, ends by work) | 0.73-1.19 / 0.77-1.23 | 1.99-2.56 |
| idle: settle done, waiting for wave 1 | 1.19-7.66 (6.5 s) | 2.56-9.11 (6.5 s) |
| reveal start (`finishPresettle`), first picture | 7.66, 7.69 / 7.71, 7.74 | 9.11, 9.26 |
| long tasks before the picture | 0.84 s | 3.03 s |

Under `&rp=gf&gfh=1` (two plain loads, one at 4x) the shape is the same. The settle is done at 1.23-1.25 s (2.27 s
at 4x) and wave 1 at 9.8-10.4 s (9.0 s). The first picture is gf's first pass at 27.0-28.3 s (30.3 s): gf's own
compile, K1456's lane.

Renderer-independent: the script, generation, the scene build, the worker and the settle. Renderer-dependent: wave
1, gf's compile, the reveal. In a row: navigation, script, module, `app.init`, warm-up start. That is the only
renderer-independent chain the picture waits on. Main's generation and scene build hold off hearing the worker's
ready by about 0.3 s, but nothing waits on that. At 4x, wave 1 ends 1.4 s later than plain, though its start moves
only 0.13 s. The GPU process is not throttled, so busy main-thread time (3.0 s of long tasks) seems to delay
issuing or polling the compile. That belongs to the compile lane.

**The change (`bd357c374`, src/loader/loader_boot.ts)**: the boot script gives `<html>` the loader's color
(`cfg.bg`, the mirror's or #151b28) when it runs, during parse and before any frame. It clears that color when the
overlay is removed after `hide()`, so the page at rest is master's.

**Checks.** fc9 captures, interleaved master/fix, the bare daily URL unless marked.
- White page (white.ps1). Cold n 12: master 0.30 s (0.24-0.38), first frame 0.42 s and white until 0.71 s; fix
  0.00, first frame 0.43 s already the loader's color. Warm n 10: 0.25 s (0.25-0.29) → 0. gf cold n 6: 0.26 s
  (0.24-0.38) → 0.
- Cold first picture, today's renderer, n 12: fix 8.05 s (7.62-10.20), master 8.24 (7.48-10.08). gf
  (`?daily=1&rp=gf&gfh=1`) n 6: fix 30.13 (27.65-30.85), master 29.33 (28.71-30.03). That reads 0.8 s later in
  the median, inside both spreads, on a path the change does not touch.
- 4x throttle, n 6 each (tl.mjs pic): today's renderer fix 7.99 s (7.59-8.46), master 8.54 (7.35-10.60); gf fix 29.03 (27.90-29.84), master 29.11 (27.73-30.13).
- Warm, n 10: fix 1.06 s (0.93-1.06), master 1.06 (1.04-1.06).
- Blinks 0, blank frames 0, panel rehides 0 and errors 0 on every load (stats3). Chrome-pic was 0.09-0.27 s on
  today's renderer. One load each (master and fix) under gf had |d| > 0.4, so that predates the change.
- Settled hashes at sim 20 s (`px/stills.mjs`, `phw=0`): daily 8e123b18 and A_4 92d5c758 were equal for m, m2 and b.
- At rest, chrome band y 20..200 masked: A_4 0 px for m-m2 and m-b. Daily m-b 4030 px = the m-m2 control's 4030
  px (top-right DOM chrome, y 10..19, on the profile's first load). m2-b: 0 px.
- `npm test` (under the lock): 266 files and 3342 tests green. `npm run build`: green. No pins moved.

**What the numbers say the next stage is.** The daily's first picture is the wave-1 compile (7.3 s of 7.7 s), on
today's renderer and under gf (then gf's compile to about 28 s). The next cold-load stage belongs to the compile
lane (K1456 / K1745), not here. Two smaller renderer-independent items:
- Start the warm-up before `app.init` returns, or from the boot script: at most 0.4 s.
- The 6.5 s the settled maze waits idle for wave 1 could settle further at no cost to the picture. That is a
  physics-state change, so it is a look question for Levi.
