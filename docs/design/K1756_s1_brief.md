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
