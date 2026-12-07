# K1713 stage 1: the grey patch under the start marker (rp=gf, border look)

Levi, 2026-12-06: "Remove patch". Under `rp=gf` in the border look (`tlk=border`, or the A links with
`gfh=1`), gf shades a grey patch inside the thread under the start marker, with or without hover; today's
renderer shows none. Record: `docs/design/diag_1206_parity.md` lines 59, 102, 135, 146; pictures
`.claude/worktrees/diag-parity/.claude/probes/diag1206/parity/out/s1/crop_border_400_30_x3.png` and `_x8`
(tool `par.mjs` beside them).

Inferred there, NOT checked: the K1688 shadow of a crossing that the marker covers.

## This stage

1. Reproduce and say what draws the grey pixels, observed (a debug capture that colours by source; the
   `gapLook` background-against-shadow shot the parity notes asked for).
2. Fix by rule, not by masking this one place: the thread under the start (and finish) marker carries no
   grey patch. Levi's rules: never remove a thread's border; gaps render as shadow by default (black cut in
   high contrast): a real crossing's shadow elsewhere must not change.
3. Census: start and finish markers on A_3 to A_7, D_1, D_2, L under gf, border look and fill look: before |
   after crops at x4 on sheets; view every sheet. Whole scene outside those places: 0 px against master on
   A_4 and D_1 at rest, or every changed place shown and classed.

**Done:** no patch at any marker on the census; step 3's 0 px or a classed list; `npm test`, `npm run build`
green, no golden re-frozen (name any pin moved); gf pass time on A_4 level under the perf lock.

Links: A_n = `?<n>.FGH1HtvQeDjm6e4BII&rp=gf`, D_n = `?<n>&tlk=border&rp=gf`, L = `?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf`;
capture tools add `&xp=off&am=instant&gfh=1`.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git worktree add -b k1713-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1713-s1 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1713/`. Ports 5960 to 5964. Other agents edit `foldPair`, `lookForm` and the corner
code in `src/render/gpu_field/` (K1646) and the pulse code (K1139): keep your diff narrow and say which
functions you changed.

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; `npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most
60 lines; never read a json, a log or a capture whole; view composited sheets, one image at a time. Read code
ONLY through the shell; the Read tool only on the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock (`scripts/perf_lock.ps1`; never delete another owner's
lock; wait inside one blocking command; a phone sitting holds it for long stretches tonight); refuse a busy
port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes and delete your preview build
directories under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a
folder that holds a `node_modules` junction.** Commit WIP at every milestone, the first within 30 minutes,
and after any compaction, with notes in `.claude/probes/K1713/notes.md` (`git add -f` for probe tools, never
their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on
sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (ready to show Levi, yes or no), cause (observed apart from inferred), the change, what you saw
on the pictures with their paths, what is left; then `Ledger items` and the handle fields.

## Handoff

Stage 1 stopped at Done for the look, 23:15, branch `k1713-s1`, worktree `.claude/worktrees/k1713-s1`. The fix is
e3722edf6; the last commit is the one that adds this handoff. Notes, numbers and every picture path are in
`.claude/probes/K1713/notes.md`.

- **Verdict:** ready to show Levi the look: yes. The patch is gone and the census is clean. Ready to merge: not
  yet. In the border look the fix makes the main thread re-bake the FX table and run `rebuildFillets` at every
  table build. On A_4 that cuts table builds by about 30% while the load settles, and the knot sleeps later
  (see Timing).
- **Cause, observed:**
  - The grey patch is the travelling light-on choice pulse in gf's border look. The highlight lane draws it
    (`ia = hh.a * cov * (1 - c.w)`). `plc=ff0000` turns it red. `gsh=background` leaves it, so it is not a
    crossing shadow.
  - Today's ribbon lights the same pulse on that stub, but it multiplies its border-look `lookA` by
    `1 - kJunctionCut` and `1 - kJunctionSideCut`. The stub between the start and its junction lies wholly
    inside a wedge's side window, so today draws nothing there.
  - gf had those cuts (`lkJCut`, K1459), but only under the reveal and only on `lkHi`. K1447's `lkFanWin` has a
    3 uH reach and ends short of the stub; the patch sits at 3.1-6.8 uH.
- **Cause, inferred:** none left untested.
- **Change:** three places plus two test pins. Nothing changed in `foldPair`, `lookForm`, the corner code or the
  pulse clock.
  - `gf_look.ts`, the look program's main site: `lkPulseHi` also takes `lkJCut(lab, lq, p, lkFx(lab, lq, 1))`.
    Only the pulse changes; gold route bands (K1424), the rim and the telegraph keep their highlight.
  - `gf_app.ts` `fxSnap`: `jnEntries(r)` also runs in the border look (threadLook 1).
  - `gf_app.ts`, the per-frame look block: in the border look the FX table re-bakes once per new look layout
    (`lkPVer`, kept in `fxJcKey`). Fill and both never read the highlight lane and are untouched.
  - Tests: `gf_fx.test.ts` (the jnEntries pin, plus a new pin on the pulse cut) and `gf_look.test.ts` (K1447's
    pin follows the pulse line). No golden was re-frozen, and no pin moved besides these two text pins.
- **Pictures:** all viewed, all in `.claude/probes/K1713/out/sheets/`.
  - `q_time_fix2.png`, `q_wide_fix2.png`: the A_4 start before | after, six frames 400 ms apart. No patch after.
  - `cb_<maze>.png`, `cf_<maze>.png`: start and finish, border and fill, master | branch, x4, all 8 mazes.
  - `wd_m0_k1_A_4_gf_b2.png`, `wd_m0_k1_A_5_gf_b2.png`: the only whole-scene changes.
  - `a5_today_vs_k1.png`: today vs the branch at the A_5 start, six unpinned frames.
- **Census:**
  - Border changes only at two starts: A_4 (the patch is gone) and A_5 (the pulse past the side window's line is
    gone).
  - Every finish and every other start: 0 px.
  - Fill: 0 px on all 8 mazes.
- **Whole scene vs master** (same physics hash, clocks pinned):
  - A_4 differs by 2234 px and A_5 by 1511 px, each in one region, the start stub.
  - A_3, A_6, A_7, D_1, D_2 and L: 0 px. Every fill: 0 px.
  - Both changes are the same class: the pulse highlight removed inside today's junction cut windows. No shadow,
    border or crossing gap changed.
- **Timing** (A_4 border look, master preview vs branch preview alternating, under the perf lock):
  - gf's GPU pass at rest (`__knotGf.gpuMs`, asleep): master 5.26-5.31 ms, branch 5.26-5.32 ms. Level.
  - The table builds' own ms (`stats.tablesMs`): master 15.5 / 15.6, branch 16.8 / 16.1.
  - While the load settles (in-thread host, `q2.mjs`):
    - by 17 s: master 434 / 448 builds, branch 306 / 312;
    - master is asleep before 32 s (774 builds); the branch is still awake at 32 s (612 / 619) and asleep by
      47 s (806).
  - Inferred: the extra `rebuildFillets` (6.9 ms median on A_4, 31 calls; master 7.0 ms, same code) and the FX
    bake on every build take time from the K147 settle budget.
  - Not measured: the worker host, a drag, or the Pixel.
- **Suite and build:**
  - `npm test` is green: 264 files passed, 2 skipped; 3314 tests passed, 9 skipped.
  - `npm run build`: exit 0, with only the usual chunk-size warning.
- **Left:**
  - **Next, before merge:** cut the border look's per-build CPU cost. Candidates:
    - re-bake only while a pulse is lit (the cut only gates `lkPulseHi`);
    - or bake only the junction margins, not the whole `rebuildFillets`.

    Then re-run `ab2.ps1` (builds and sleep time) and the census (`cap.ps1` + `wdiff.py`, whose expected result is
    the same 2 changes).
  - Every start except A_4's (A_3, A_5, A_6, A_7, D_1, D_2 and L) keeps a light grey pulse wedge between the
    marker and the side window's line, on master and the branch alike. Today draws the same wedge at A_5 (I
    checked only there). If Levi reads it as a patch too, the rule to change is the pulse inside a marker's stub,
    in both renderers.
  - Some of my measurements overlapped K1139's perf lock (about 22:57-23:00): my visual (non-timing) state queries
    ran then, and so did my branch preview's build. Measurements K1139 took in that window may carry my load.

### Follow-up (cost), 2026-12-06 23:15-00:00

- **Cause, observed in page** (A_4 border look, `stats.jnMs` / `stats.fxMs` via `q3.mjs`):
  - every table build ran `jnEntries` -> `rebuildFillets` (13.9 ms median on the dev server, 797 calls over
    the settle) and the FX bake (3.4 ms median, 800 calls);
  - three pulses stay lit through the whole settle, so a pulse-only gate would cut nothing.
- **Change** (`gf_app.ts`, 86c67297b): the border look re-bakes only when a pulse is lit AND the layout moved
  (`lkPVer`), at most `FX_JC_DUTY` (2%) of the wall clock, or at once when the layout has held still
  `FX_JC_STILL_MS` (120 ms). At rest and with no pulse lit nothing runs. The reveal path is unchanged.
  Over one settle: 30 bakes instead of 800.
- **Bar** (preview builds, perf lock; `ab3.ps1`: q3 alternating, from gf's first pass):

  | | master | fix |
  |---|---|---|
  | builds by +15 s | 408 / 402 | 400 / 394 |
  | asleep (1 s samples) | 26.7 / 26.6 s | 27.7 / 27.7 s |
  | gf pass ms (ring median) | 19.17 / 19.09 | 19.38 / 19.46 |

  `ab2.ps1`: by ~17.5 s master 433 (its other run broke), fix 425 / 423; all asleep by 32 s.
  Census k2: identical to k1 (A_4 2234 px, A_5 1511 px, 0 px elsewhere and in every fill).
  Mid-settle (`mid.mjs` + `middiff.py`, `out/mid_sheet.png`): no patch at A_4's start in any shot while the
  knot moves; master shows the patch. `npm test` and `npm run build` green.
- **Left:** about 2% fewer builds while settling and a sleep up to 1 s later remain, by the duty cycle's design:
  just outside master's narrow A-A spread. `FX_JC_DUTY` is the knob; a lower duty was not measured, and it
  lets the cut lag longer while the knot moves.
