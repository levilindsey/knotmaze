# K1456 S12: under rp=gf, today's ribbon programs compile after gf's first picture (rp=gf cold wait)

Branch `k1456-s11` (change 326e3a9ce, handoff 995041b04 in `docs/design/K1456_S11_brief.md` there; tools
`.claude/probes/K1456/s11/`: `t11.mjs`, `r11.ps1`, `sum11.mjs`, `prb_worker.patch`,
`ribbon_defer_probe.patch`) links the first picture's three programs side by side: cold first gf picture
28.60 -> 25.69 s on A_4, 27.30 -> 24.05 s on the daily (bar was 4 s; not landed). Its probe build on top
(`ribbon_defer_probe.patch`): today's two big ribbon programs left out of the K307 warm-up's wave 1 and
today's ribbons hidden at gf's held switch: 27.42 -> 21.63 s on A_4, 28.47 -> 20.89 s on the daily.

## This stage

Build that lead properly on top of 326e3a9ce, per the S11 handoff's "What a next stage needs":

- Under the gf hold, on Direct3D only, the ribbon-only programs (section-rgb, arm-strip and their explore
  variants; pick by registry name, not by length) leave wave 1 for a later group. The 39k program drawn
  outside the ribbon layers stays in wave 1.
- That group is submitted once gf's first composites have presented, or at once if the hold is dropped or gf
  gives up.
- After a dropped hold or a fallback, the show waits for that group (no freeze on cold blocking links, and
  never a frame of today's renderer before gf's first picture when gf is healthy).
- Today's ribbons stay hidden at the held switch (the loader covers them).
- The extras if cheap and exact: poll every 16 to 30 ms instead of 250 ms while the first programs are gated
  cache hits; start the compile worker before the scene build.

Without `rp=gf`, and off Direct3D, nothing may get slower or change. You own the technique.

**Checks:** cold first gf picture on A_4 (`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`) and the daily
(`?daily=1&rp=gf&gfh=1`), six fresh profiles each for master and the change, interleaved; cold first picture
WITHOUT rp=gf on the daily, six each (no later than master by more than 0.3 s); time until every program is
linked (no worse than +10%); warm return within 0.1 s (ten each); 0 px against master at rest on A_4, L
(`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`) and D_1 (`?1&tlk=border&rp=gf&gfh=1`) with a master-vs-master
control, and with the path highlight shown on A_4; gf pass time mid-drag within 5%; three long frame
captures per build (S8's `fc8.mjs` long mode, S10's `run10 fl`): no blank frame after the loader's first
frame, no frame of today's renderer, 0 px across each swap, and no frame longer than master's worst by more
than 50 ms (median of three; if within noise, run a fourth and say so); a forced gf failure and a dropped
hold (the tools' or `__knotGfOpts` equivalents) each still reach a picture of today's renderer with no
freeze over 1 s after the loader; `npm test` (run it only while you hold the perf lock), `npm run build`
green; pins moved named (no golden re-frozen).

**Done:** A_4's cold first gf picture at least 4 s sooner than master the same hour (median of six), the
daily too, and the checks. Otherwise nothing lands: report the tables and what a next stage needs.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s12 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s12 k1456-s11`,
then `git rebase origin/master` there (master gained K1749: `src/app/chrome_gate.ts`, `frame_loop.ts`,
`lifecycle.ts`, `main.ts`); work ONLY there; `node_modules` as a directory junction to the main checkout's
(never `npm install`). Probe tools in `.claude/probes/K1456/s12/`. Ports 5970 to 5974. Another agent (K1745
a0) is deleting `rp=sdf` and `gln`: do not touch those paths.

**The perf lock is shared with that agent and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches, wait for it inside ONE blocking command. Never
delete another owner's lock. Build and warm outside the lock.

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
brief and `git log`. If the cap comes with the change built but checks unrun, say exactly which are unrun.
On stopping: commit, append `## Handoff` here, commit, and report in under 60 lines: verdict first
(landable, yes or no), the change, the cold and warm tables, each check's numbers, the sheet paths, pins
moved, what is left; then `Ledger items` and the handle fields.

## Handoff

2026-12-09, 19:10, claude session_01SUPGULDxvE5gKXozfaFaFG (stopped at the 2 h cap). Not landable: the timings meet Done, but checks are unrun and one failed.

The change (b2858d682, on S11's fpar 312c49dcc): under rp=gf on Direct3D (`gfDefersRibbons`, `__knotGfOpts.rdefer` overrides it), wave 1 leaves out section-rgb* and junction-field* (`gfRibbonOnlyProgram`). That group links later as a child ShaderWarmup on its own OffscreenCanvas WebGL2 context, with its own late enable, so the binary still persists (a later load links it in 0.01-0.18 s). It is submitted once gf has presented, or the hold is dropped, or gf goes off (`gfReleasesRibbons`). gf_app keeps root children 0 and 1 hidden while gf awaits its present. lifecycle.ts's show waits on `ribbonsReady()` (`gfPresented() || warmup.deferDone`). arm-strip stays in wave 1, because it draws outside root children 0 and 1.

Measured (probes in `.claude/probes/K1456/s12/`, outputs in `out/`, untracked):
- Cold first gf picture, six each, interleaved (`out/cold/sum-h1.txt`, `sum-h1d.txt`): A_4 master 27.62 s, the change 20.84 (6.78 s sooner); the daily 28.13 against 21.58 (6.55 s sooner). Without gf, the daily is shown at 7.67 against 7.44.
- Warm return, ten each (`out/h2-warm.log`): pass1 1.51 against 1.49; shown 1.78 against 2.06 (+0.28 s, over the 0.1 s bar: open).
- A forced failure and a dropped hold, three on the change and one on master each (`out/h2-fault.log`): each reached today's renderer. On the change, gapAfterShown was 0-163 ms and maxGap 292-346 ms, with no freeze over 1 s.
- Long captures, one per build of three (`out/fl/*/fc.json`, `out/fl-sum.txt`): both capped at 300 s, with gf's "all" never arriving. nNotLoader 0, nBlank 0, lost 0. Worst frame 238.9 ms (master) against 270.5 ms (+31.6 ms). gf's last link was at 276.4 s against 281.6 s (+1.9%).
- 0 px at rest (`out/h3-cap.log`): A_4's control is not 0 (3073 px in bbox 483,63..568,149), and master against the change matches it (3075-3080), so it reads as noise. L FAILS: master against master is 480 px with max 1, master against the change is 622 px with 502 over 24 and max 44, in bbox 477,108..514,145 (pre, on and nogold all show it). It is not attributed. D_1 was not captured (killed at the 8-minute cap).
- `npm test`: green after the lifecycle test's warm-up fake gained `deferDone` (7da0056e3). `npm run build`: green.

Unrun: long captures 2 and 3 per build; "no frame of today's renderer" and 0 px across each swap (fc12's root and progs fields were never read); D_1's pixels; drag (the gf pass mid-drag); the all-linked time (master capped, so there is nothing to compare).

Next: attribute L's 37x37 px difference (bbox 477,108..514,145: a marker or a junction field's first frames?) and fix it. Find why the warm return's shown time is +0.28 s; inferred, not tested: the show waits for the deferred child's first poll. Then rerun D_1's pixels, three long captures with a longer cap, and drag.
