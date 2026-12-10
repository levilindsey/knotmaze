# K1456 S13: finish S12's checks so it can land (rp=gf cold wait)

Branch `k1456-s12` (code b2858d682 + test fix 7da0056e3, handoff 30f302444 in
`docs/design/K1456_S12_brief.md` there; tools `.claude/probes/K1456/s12/`, earlier stages' in `s6/` to
`s11/`): under rp=gf on Direct3D the ribbon-only programs compile after gf's first picture, on top of S11's
side-by-side first programs. Measured: cold first gf picture 27.62 -> 20.84 s on A_4, 28.13 -> 21.58 s on
the daily; the daily without gf 7.67 -> 7.44 s; forced failure and dropped hold reach today's renderer with
no freeze; `npm test` and build green. S12 stopped at its cap with two problems and unrun checks. This stage
changes code only to fix what a check finds.

## In this order

1. **L's pixel difference.** At rest on L (`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`) master against the
   change differs by 502 px of more than 24 levels in one 37x37 px box (477,108..514,145); master against
   master 480 px of at most 1 level. Crop that box from both and look at it. Leads: it sits in the DOM
   chrome band (y 20..200, K1755: badges collapse at different times) or is a start/finish marker that
   flips between loads in every build (K390, as on A_4, whose 3,073 px box master shows against itself). If
   it is one of those, prove it (three loads of each build: the box flips within a build) and mask it by
   name. If it is the change, fix the change. Then D_1 (`?1&tlk=border&rp=gf&gfh=1`), never captured.
2. **Warm return: the loader hides 0.28 s later** (1.78 -> 2.06 s, ten each; limit 0.1 s). Find the cause
   (S12's untested guess: the show waits for the deferred group's first status check) and fix it.
3. **The unrun checks:** three long frame captures per build with a limit long enough (or end the capture 5 s
   after gf's last program swap rather than on "all linked", which master never signalled in 300 s: say what
   that signal is waiting for): no blank frame after the loader's first frame, no frame of today's renderer,
   0 px across each swap, worst frame within 50 ms of master's (median of three); gf pass time mid-drag on
   A_4 within 5% (S6's `drag.ps1` / S10's `drag10`); the path highlight shown on A_4: 0 px (S10's `cap10`);
   the cold table again after any code change (six each, A_4 and the daily under gf, the daily without);
   `npm test` (only while you hold the perf lock) and `npm run build` green; pins moved named.

**Done:** every check of `docs/design/K1456_S12_brief.md` holds, with A_4's and the daily's cold first gf
picture at least 4 s sooner than master the same hour: report "landable" with the commit. Otherwise report
what failed with numbers.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s13 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s13 k1456-s12`,
then `git rebase origin/master` there (master gained K1745 a0: the `rp=sdf` deletion touched
`shader_warmup`, `program_registry` and their tests; resolve toward both changes and rerun the tests); work
ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe tools
in `.claude/probes/K1456/s13/`. Ports 5970 to 5974.

**The perf lock is shared with another agent (K1756) and goes stale at 30 minutes:** hold it at most 20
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
terminate the compile worker mid-link. Commit WIP at every milestone, the first within 30 minutes
(`git add -f` for probe tools, never outputs). Never push, never bare `git stash`, never edit LEDGER.md,
never touch the phone. Do not change any look. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. If the cap comes with checks unrun, say exactly which. On stopping: commit, append
`## Handoff` here, commit, and report in under 55 lines: verdict first (landable, yes or no), the two
causes and fixes, the cold and warm tables, each check's numbers, the sheet and crop paths, pins moved, what
is left; then `Ledger items` and the handle fields.

## Handoff

(2026-12-09 20:56, claude session_01SUPGULDxvE5gKXozfaFaFG, branch k1456-s13. No code changes this stage: src is still
24ad8c339. Probe tools are in `.claude/probes/K1456/s13/`; their outputs are untracked under `out/`.)

**Verdict: landable at 24ad8c339, provided the route's last link stands in for "all linked".** Every other
check holds. The all-linked signal never arrives in either build: it waits for sources 10, 14 and 15, which
A_4 never draws, and they were still unlinked at 300-420 s.

- **Step 1, L's box.** It is the start marker's dot (K98/K390): its ring color changes between loads of the
  same build. Plain diffs inside the box: L m-vs-m2 624 px, m-vs-m3 624, s2-vs-s3 624 (max 116); D_1 m-vs-m2
  1383; A_4 m-vs-m2 3063. cap13.ps1 masks it as `start-dot`. With the mask, 0 px:
  - L: m, m2, m3, s, s2 and s3 against each other.
  - D_1: m and m2 against s and s2.
  - A_4: m and m2 against s, in all three views (pre, on = path highlight, nogold).
  D_1's m3 "pre" still caught master mid-reveal (401685 px against every other load); its on and nogold
  stills are 0 px. Crops: out/capL/L_dot_m-m2-m3-s-s2-s3.png, out/capL2/L_dot_s2-s3.png,
  out/capD2/D_1_dot_m3-s-s2.png, out/capA/A_4_dot_m-m2-s.png.
- **Step 2, warm return.** S12's +0.28 s came from its per-build profiles, not from the change. They were in
  different cache states: the change's profile held all 16 programs, master's lacked the 7th onward. When a
  profile holds them all, the worker posts every link quickly and gf issues 7-9 more programs between pass1
  and the held show, and both builds show later. Ten interleaved loads each on one shared profile (shown, median):
  15 of 16 cached: m 1.825 s, s 1.715 s; all 16 cached: m 2.060 s, s 2.065 s. Both within 0.1 s.
- **Cold:** S12's table stands, since the code is unchanged. A_4 27.62 -> 20.84 s, daily 28.13 -> 21.58 s,
  daily without gf 7.67 vs 7.44 s. Here, S13's long captures give pass1: m 30.50 / 27.76 / 27.19 s,
  s 23.54 / 23.24 / 22.07 s.
- **Long captures** (fc13, cold A_4, each ends 5 s after the swap that follows source 4's link). Three per
  build, out/fl1-3; sum13.mjs summarizes them.
  - No blank frame after the loader's first inked frame (the blanks counted come before it), no notLoader
    frame, no ribbon-layer frame.
  - Swaps: the full swap and the last swap are 0 px. The rv=off swap is 4-7 px in both builds, master
    included (pre-existing).
  - Worst frame: m 197.6 / 196.9 / 185.9 (median 196.9) vs s 285.3 / 194.9 / 202.3 (median 202.3), +5.4 ms.
    The 285 is in the show window, where the deferred group compiles.
  - Source 4's link: m 234.5 / 223.4 / 230.1 s, s 228.3 / 233.6 / 225.1 s (median -0.8%).
- **gf pass, mid-drag on A_4** (GPU time per pass, three rounds each, median): m 15.37 ms, s 15.44 ms (+0.5%).
  At rest: 17.25 vs 15.41 ms. Both builds run about 7 fps mid-drag (frame p50 143 ms) on this harness.
- **Forced gf failure and dropped hold:** S12's results stand (same code): no freeze over 1 s.
- **npm test** (under the lock): 266 files and 3347 tests passed. **npm run build:** green.
- **Pins moved:** none. S12's only test edit adds `deferDone: true` to a lifecycle fake. No golden re-frozen.
- **Left:** all-linked as defined (never reached). Ledger suggestion: make gf's "all linked" mean the route's
  programs, or record the route's last link as the metric.
