# K1456 S10: run the remaining checks on the three-pass split so it can land (rp=gf cold wait)

Branch `k1456-s9` (code 9fb51566f, handoff d8bfea421 in `docs/design/K1456_S9_brief.md` there; tools
`.claude/probes/K1456/s9/`: `r9.ps1`, `t9.mjs`, `cap9.ps1`, `batch2.ps1`, `batch3.ps1`) holds S7's compile
gate plus S9's pass C. Measured: A_4's cold first gf picture 37.88 -> 31.27 s against the gate (master
about 43.7 s), the daily 38.54 -> 31.22 s; A_4 at rest 0 px against master. S9 stopped at its wall clock
with the checks below unrun. S8 (`k1456-s8`, tools `.claude/probes/K1456/s8/`: `fc8.mjs`, `run8.ps1`,
`sheet.mjs`) checked the gate alone. This stage changes code only to fix what a check finds.

## Checks, in this order (all must hold; "master" = origin/master's tip, "change" = k1456-s10's tip)

1. `npm test` and `npm run build` green; pins moved named (no golden re-frozen).
2. **0 px against master at rest** on L (`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`) and D_1
   (`?1&tlk=border&rp=gf&gfh=1`), `PRELOAD=1`, `&phw=0`, master-vs-master control
   (`.claude/probes/K1456/s6/px6.ps1`; one maze per lock hold: each took S9 over 20 minutes because the
   builds compile cold, so warm each build's profile on that link BEFORE taking the lock).
3. **0 px with the traveled-path highlight shown** on A_4 (`cap9.ps1`), and mid-reveal at three fixed reveal
   times if the tools can pin them (else say so).
4. **Overflow:** the new target holds 3 (cfg, entry) pairs per pixel with an overflow bit. Count overflow
   pixels on A_4, L, D_1 and the daily (`?daily=1&rp=gf&gfh=1`): must be 0; say what a pixel draws if it
   overflows.
5. **gf pass time mid-drag** on A_4, master against the change (S6's `drag.ps1`): within 5%. State the new
   pass's own time.
6. **Warm return** on A_4, ten loads each, interleaved: the change's median within 0.1 s of master's.
7. **Every program linked:** time until all are linked, master against the change, one cold run each capped
   at 600 s: the change no worse than +10%.
8. **Frames:** three cold captures per build (`fc8.mjs` long mode) from load to 5 s past the last program
   swap: no blank frame, no frame of today's renderer, no visible change at a swap, and the longest frame at
   the reveal's end and at each swap no longer than master's by more than 50 ms (median of three). View the
   sheets yourself. (A loader blink before 1.1 s is master's, K1749: not this stage's.)
9. Off Direct3D: start Chrome with `--use-angle=gl` (or the tools' equivalent), A_4 once on each build:
   same picture (0 px), `GfPass.halves` false, no new target allocated.

**Done:** all nine hold: report "landable" with the commit. Otherwise report what failed with numbers.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s10 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s10 k1456-s9`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1456/s10/`. Ports 5975 to 5979.

**The perf lock is shared with another agent (K1749) and goes stale at 30 minutes:** hold it at most 20
minutes at a time (`scripts/perf_lock.ps1`), release between batches, wait for it inside ONE blocking
command. Never delete another owner's lock. Plan each hold to fit: build and warm outside the lock.
`npm test` runs while you hold no timing batch.

**Keep your context small:** long output to a file, read at most 40 lines; test and build output to a file,
last 15 lines; Get-Content ranges of at most 60 lines; never read a json, log, trace, capture or shader
source whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Wait for a batch inside ONE blocking command; do not end your turn while one runs.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock; a fresh `--user-data-dir` per cold load (never
`$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill your
servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Never
terminate the compile worker mid-link. Commit at every milestone, the first within 30 minutes
(`git add -f` for probe tools, never outputs). Never push, never bare `git stash`, never edit LEDGER.md,
never touch the phone. Do not change any look. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 60 lines:
verdict first, each check's numbers in order, the sheet paths, pins moved, what is left; then
`Ledger items` and the handle fields.
