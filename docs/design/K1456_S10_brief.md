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

## Handoff (2026-12-09 10:45, stage stopped: all nine checks run)

**Verdict: not landable on the letter, by 0.1 ms.** At one swap, the median of three of the change's
longest frame is 50.1 ms over master's (the limit is 50). A fourth pair of cold captures brings that swap
to +3.8 ms. Every other check holds. The change is k1456-s10, source d8bfea421; master is 352d60f29.

1. **Test and build.** `npm test` is green: 267 files (2 skipped), 3339 tests (9 skipped). The build is
   green. The one pin that moved is the new uCJ pin in `test/render/gf_pulse_region.test.ts`
   (1716ab2b9). No golden was re-frozen.
2. **At rest** (PRELOAD=1, phw=0): L is 0 px both ways (master against master, and master against the
   change). D_1 is 0 px both ways too.
3. **Path highlight on A_4** (cap10): the master control against the change is 0 px in pre, on and
   nogold. The only other differences:
   - K390's start marker (bbox 483,63..568,149), which flips between loads in every build.
   - A 4 px speck at 1408,593, in master's first load only.

   **Mid-reveal:** the tools cannot pin it. `s6/revpin.ps1` at reveal fractions 0.3, 0.5 and 0.7 gives
   - master against master: 89659, 152289 and 83467 px;
   - master against the change: 89180, 147770 and 94149 px.
4. **Overflow:** 0 px on A_4, L, D_1 and the daily. Each load read the target 875 to 1507 times, and no
   pixel ever filled all three records. If a pixel did overflow, A' would read 0 for that entry, and its
   term would be missing at that pixel.
5. **gf pass mid-drag on A_4** (2 rounds): p50 is 14.95 ms on master and 15.145 ms on the change (+1.3%);
   the mean is +1.0%. Pass C's own time, measured with the `ctime.js` hook (n 253 and 254), is p50
   0.17 ms and p95 0.2 ms.
6. **Warm return on A_4** (ten loads each, interleaved): the change is within 0.1 s on both measures.
   - First pass: median 1.685 s on master, 1.545 s on the change (-0.14 s).
   - Shown: 1.960 s on master, 2.015 s on the change (+0.055 s).
7. **All programs linked** (cold, cap 600 s): the first cold run is 352.35 s on master and 348.36 s on the
   change (-1.1%). The median of four cold runs each is 358.0 s against 344.4 s (-3.8%). These are the
   fl runs, with frame capture on.
8. **Frames** (fc8 long mode, `run10 fl`): three cold captures per build, plus a fourth pair.
   - No blank frame after the first picture. The only blank frames are master's own, during its loader
     fade before 1.1 s (fl2 m 0.46-0.73 s, fl4 m 0.44-0.52 s), which belong to K1749.
   - No frame of today's renderer (nNotLoader 0 in all eight runs).
   - Pixel change 0 in every frame from 0.1 s before to 0.6 s after each ready event that follows the
     first picture.

   Longest page frame in ms, master / change, median of three:

   | Event | Master | Change | Change - master |
   |---|---|---|---|
   | First picture | 177.1 | 155.1 | -22.0 |
   | Reveal end | 87.1 | 124.4 | +37.3 |
   | Swap m[3,4] / s[6] | 76.0 | 70.7 | -5.3 |
   | Seven-link burst | 220.9 | 230.5 | +9.6 |
   | Swap m[12] / s[14] | <40 | 68.9 | +28.9 |
   | **Swap m[13] / s[15]** | **153.0** | **203.1** | **+50.1 (FAIL by 0.1 ms)** |
   | Last swap | 144.7 | 141.2 | -3.5 |

   The change's own two extra ready events take <40 and 44.1 ms. With the fourth pair (median of four):
   reveal end +21.7, burst +22.9, m[12]/s[14] -0.2, and m[13]/s[15] +3.8. The per-run values at that
   swap overlap:
   - master: 136, 191, 153, 186;
   - change: 203, 135, 208, 143.

   One cold load in each build had a reveal-end frame of about 230 ms (change fl3 225.0, master fl4
   236.0). I viewed all 16 sheets in `out/sheets/` (load and swaps for every run): no blank frame, no frame
   of the old renderer, and nothing visible changes at a swap.
9. **ANGLE GL on A_4:** the master control against the change is 0 px, with bit-equal views. The view gate
   refused m's first load because its camera differed. `GfPass.halves` is false. Both builds allocate the
   same single RGBA32UI 3200x1800 target.

**Tools** (`.claude/probes/K1456/s10/`, committed): `hold10.ps1`, `r10.ps1`, `ctime.js`, `crop10.mjs`,
`swapd.mjs`, `sheet10.mjs` and `agg10.mjs`. The outputs are untracked under `out/`, and the aggregates
are in `out/agg10.txt` and `out/agg10-4.txt`.

**Left:**
- The coordinator decides check 8's swap m[13]/s[15]: +50.1 ms as a median of three, +3.8 ms as a
  median of four. A fifth pair, or a look at that ready event's frame, would settle it.
- Mid-reveal pinning needs a tool that fixes the reveal clock.
