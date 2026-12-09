# K1744 stage 1: gf's first link without the load programs beside it (rp=gf cold wait)

Levi, 2026-12-08: "We've really got to fix the initial load time. Let's focus on perf this week". Master
(4256b444f or later): A_4's cold first gf picture is about 45 s on the desktop (fresh profile). K1738 s1's
handoff (`docs/design/K1738_s1_brief.md`): the compile worker's first links (idx 10, 11) now start at about
1.1 s, beside "wave 1" (today's renderer's six programs, issued at 0.36 s, ready at 8.7 to 9.2 s on master,
1.1 to 1.9 s later with gf beside them); idx 10's link runs about 3.5 s longer beside wave 1's FXC work (43.5
against 40.1 s median). Skipping wave 1 under gf was tried (branch `k1738-exp`, 275c1be71) and was SLOWER:
first pass at 58 to 62 s. Nobody found out why. Levi has also asked for today's renderer to be deleted
(K1745, `docs/design/K1745_plan.md`, stage c removes its programs from wave 1), so what wave 1 does for gf
matters twice.

## This stage

1. **Observed, one table:** the six wave-1 programs by name and owner (today's thread renderer, markers,
   background, loader, other), each one's issue and ready time, and which of them the page needs before gf's
   first picture under `rp=gf` (the loader covers the page until then, K1732).
2. **Why was skipping wave 1 slower?** Reproduce `k1738-exp` once (or read its diff and probe), then find the
   cause from records (compile-worker timings, the page's link times, GPU-process trace if needed): for
   example a shared FXC warm-up, a shader-cache effect, the page's own link of the gf programs, or the
   experiment's own mistake. Say observed or inferred.
3. **Then the change, yours to choose,** aimed at the first link no longer paying for wave 1 and the
   `gfx=compile` fallback no longer 1 to 2 s late: for example only the programs gf's first picture needs
   before it and the rest after, or wave 1 at one program at a time, or gf's worker at par 1 until wave 1 is
   ready. Any path that falls back to today's renderer must still draw it within its normal time (test
   `gfx=compile` and `gfx=lost`).

**Checks:** cold first gf picture on A_4 (`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`) and the daily
(`?daily=1&rp=gf&gfh=1`), three fresh profiles each for master and the change, interleaved, load noted;
warm return no slower (about 1.6 s); A_4 without `rp=gf` no slower to its first picture; `gfx=compile` and
`gfx=lost` first picture times; 0 px against master at rest on A_4 (`PRELOAD=1`, `&phw=0`, master-vs-master
control; `.claude/probes/K1456/s6/px6.ps1`); a frame capture from load to 5 s past the first gf picture on a
cold profile (loader, then gf; no blank frame, no frame of today's renderer; K1738's `fcap.ps1`).

**Done:** A_4's cold first gf picture at least 2 s sooner than master the same hour (median of three), no
checked case slower, `npm test` and `npm run build` green, every pin moved named (no golden re-frozen).
Otherwise nothing lands: report steps 1 and 2, which are wanted either way.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1744-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1744-s1 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1744/` (K1738's and K1456's are on master). Ports 5975 to 5979. No other agent is
editing `src/` now.

**The perf lock goes stale at 30 minutes:** hold it at most 25 minutes at a time (`scripts/perf_lock.ps1`),
release and re-take between batches. Never delete another owner's lock; wait inside one blocking command.

**Keep your context small:** long output to a file, read at most 40 lines; test and build output to a file,
read the last 15 lines; Get-Content ranges of at most 60 lines; never read a json, log, trace, capture or
shader source whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock; a fresh `--user-data-dir` per cold load, one build per
profile (never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your
build. Kill your servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before
you stop. **Never force-remove a git worktree or recursively delete a folder that holds a `node_modules`
junction.** Never terminate the compile worker mid-link (`.claude/rules/render-gpu-field.md`). Commit WIP on
`k1744-s1` at every milestone, the first within 30 minutes, and after any compaction (`git add -f` for
probe tools, never outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the
phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (landable, yes or no), step 1's table, step 2's cause, the change, the cold and warm tables,
the fallback times, the pixel count, the frame capture, pins moved, what is left; then `Ledger items` and
the handle fields.
