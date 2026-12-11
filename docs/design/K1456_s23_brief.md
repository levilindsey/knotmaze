# K1456 S23: the quick first picture has whole borders (no notches), then ships on

Levi, 2026-12-11, on the quick first picture (K1778; S22, `gfx=quick`, `src/render/gpu_field/gf_quick.ts`,
Handoff in `docs/design/K1456_s22_brief.md`): "My main concern for the load time look it's the notches in
the borders. I mean, I guess we should keep it. But it's still awful." His standing rule: never remove a
thread's border, fix the notches in it; no thread-thread contact without a dark line.

## This stage

1. Find every kind of border notch the quick picture shows that the full look does not: capture quick
   (frozen before the swap; S22's tools) against the full look on A_4 (`?4.FGH1HtvQeDjm6e4BII`), the daily
   (`?daily=1`), L (`?3.FCBQ1H6L4-6NPbeg8HHN09w`) and D_1 (`?1&tlk=border`), diff, and sort the changed
   places by kind (junction tips and folds, crossings where the under pass's border is cut or runs through,
   corners, ends). Count each kind.
2. Make the quick picture's borders whole at those places, at the lowest compile cost you can: the quick
   programs must still link cold in time for a first picture within 1.0 s of S22's (3.8 s on A_4). What it
   may still lack: the gap shadow, route bands, pulses, twist ball, explore. What it may not show: a border
   that stops at a flat end, a nick, a spike, or two threads touching with no dark line where the full look
   has one. The technique is yours; the full look's programs must not change (0 px after the swap).
3. Only if step 2 holds: turn the quick tier on by default where it applies today (not under `nokhr`),
   `gfx=full` (or the name that fits the existing switches) turning it off.

Sheets for the coordinator, in your worktree's `.claude/probes/K1456/s23/out/`: per maze, one PNG of S22's
quick | yours | full look at x4 for at least 8 places of each kind, and one whole-maze quick | full pair.
Name every place where yours still differs from the full look in a border.

**Checks:** cold first picture and full look, 3 interleaved loads each of master-with-`gfx=quick` and yours,
A_4 and the daily; warm load within noise; after the swap 0 px against master on the four mazes with a
master-vs-master control (`.claude/probes/K1745/a/cap_a.mjs`, ONE capture at a time); a drag started before
the swap works; `npm test` and `npm run build` green; pins moved named; no golden re-frozen.

**Done:** steps 1 to 3 and the checks. If the borders cannot be whole inside the 1.0 s, stop at step 2 with
the cost table (what each kind costs to fix, in cold seconds) and leave the default off.

Scope: `gf_quick.ts`, the quick programs' wiring in `gf_pass.ts` / `gf_app.ts`, the switch parse, tests.
Another agent (S24) measures compile timing and may edit `gf_compile_worker.ts` and the issue order in
`gf_pass.ts`: leave those parts alone.
## How to work

`Get-Date` first. PowerShell. Own worktree:
`git fetch -q; git worktree add -b k1456-s23 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s23 origin/master`;
`node_modules` as a directory junction to the main checkout's (never `npm install`). Probe tools in
`.claude/probes/K1456/s23/` (`git add -f` tools only, never outputs). Ports 5940 to 5944. Perf lock
(`scripts/perf_lock.ps1`) for timings and `npm test`: holds of at most 20 minutes, release between batches;
a busy lock is a wait inside ONE blocking command (another agent shares it). Captures for looks need no
lock. Real-time Chrome only; never terminate the gf compile worker mid-link; a bare URL is the daily. Cold
loads: S22's kit (`.claude/probes/K1456/s22/cold22.mjs`). Keep context small: long output to files, read at
most 40 lines; code through the shell, the Read tool only just before an Edit and for images. Kill your
servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before stopping (never
`$env:TEMP\k1482s27live-profile-20548`); never force-remove a worktree or recursively delete a folder
holding a `node_modules` junction. Commit WIP within 30 minutes and every 30 after. Never push, never bare
`git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock (the last 40 minutes for checks), whichever first. A
compaction is not a stop: re-read this brief and `git log`. On stopping: commit, append `## Handoff` here,
commit, and report in under 40 lines: verdict first (landable, yes or no), the tables, the picture paths,
each check's numbers, pins moved; then `Ledger items` and the handle fields.

## Handoff

Stopped 2026-12-11 at step 2: the borders are whole, but they miss the budget. S23's quick first picture is
+1.37 s over S22's on A_4 and +1.41 s on the daily, against a budget of 1.0 s. Step 3 was built
(80eb5491e: the quick tier on by default, `gfx=full` turning it off) and then reverted (0a297c4d5), so the
default stays off. The S23 quick programs ship behind `gfx=quick` only. Branch `k1456-s23`; tools and
captures are in `.claude/probes/K1456/s23/` (`out/` is untracked).

**What the S23 quick tier draws** (`gf_quick.ts`, SURF_Q form, `cut`/`qa` options for the cost table):
- Each face is buried at its outline point (`qD`, the distance from the point to its foot) instead of by
  pieceD.
- Sector burial runs without `qOutsideArms`, using one merged arc and tangent-point loop. The corner's own
  arms are excluded.
- GAP_Q is a windowless crossing gap: one loop with the lkCut ramp, the over-corner exception and the cSelf
  skip. In the shadow look, the gap shadow is the dark line at a crossing.
- The over edge is computed inside that same loop (`qOE`).

**Border differences, quick vs the full look** (luminance > 40):

| Maze | S22 | S23 | Breakdown of S23 |
|---|---|---|---|
| A_4 | 98,044 px / 940 blobs | 2,092 / 126 | 90 junction, 35 crossing, 1 end |
| daily | 57,844 / 655 | 522 / 8 | — |
| L | 40,300 / 372 | 9,075 / 698 | 696 crossing: the shadow's hard edge |
| D_1 | 66,128 / 1,052 | 3,936 / 447 | 435 crossing, 11 junction, 1 end |

At luminance > 120 the S23 counts are: A_4 1,189 px, D_1 103, the daily 0, L 0.

Places that still differ, named:
- Junction specks and nubs where the gap shadow meets: D_1 j98, j41, j119; A_4 j91.
- Thicker vertex joins: A_4 j19, j148.
- A pointier corner: A_4 j37.
- Every crossing: the shadow has a hard edge instead of a soft one, because there is no window.
- A_4 (1740,578): a thinner dark wedge and a small notch.

None of these is a flat end, a nick, a spike, or contact without a dark line.

**Cost table** (cold seconds to the quick picture, A_4; cold1 is 2 rounds, coldF is 3 interleaved rounds;
FXC is the compile-time proxy):

| Variant | cold1 | coldF | FXC ms |
|---|---|---|---|
| S22 | 4.98 | 4.36 | 3,887 |
| S23 | 6.30 | 5.73 | 6,565 |
| S23 without the crossing gap (`cut gap`) | 5.99 | — | 5,650 |
| S23 without sector burial (`cut sec`) | 6.96 | — | 7,115 |

What each part costs:
- Crossings (the dark line): about +0.3 s (FXC +0.9 s).
- Outline-point burial (junction tips, folds, corners and ends): about +1.0 s (FXC +1.8 s).
- Sector burial: no saving from removing it. Cutting it is slower and adds far more junction notches
  (A_4 at luminance > 120 goes to 7,207 px, D_1 to 8,573).
- On the daily (coldF): S22 4.13 s, S23 5.54 s.
- The full look (coldF): A_4 29.57 vs 29.58 s; daily 27.61 vs 25.24 s.
- Warm loads, shown: A_4 1.57 vs 1.52 s; daily 1.53 vs 1.50 s.

**Checks:**
- After the swap, master and S23 differ by 0 px in pre, on and nogold on all four mazes:
  - A_4 has the master-vs-master control, also 0 px (`out/onF`);
  - the daily (`out/onF`, `out/onF2`);
  - L (`out/onF3`);
  - D_1 (`out/onF3` against `out/onF4`, two capture sessions).
- A drag started on the quick tier: moved 22 px, held through the swap at 41 s, moved 32 px after it,
  with 0 contexts lost and 0 errors (`out/checks/checks.txt`).
- `npm test`: 264 files and 3,333 tests pass (exit 0).
- `npm run build`: green.
- Pins moved: `gf_quick.test.ts` (the S23 quick text). `gf_status.test.ts` is back to master's. No golden
  re-frozen.

**Sheets:** `out/sheets/<maze>_{junction,crossing,end}_{s22worst,mineworst,sample}.png` and
`<maze>_pair_quick_full.png`. Blobs and places are in `out/mine5/`.

**Next**, one of:
- Cut the burial's compile cost, for example by burying only the faces of a sector that has a corner.
- Re-measure after S24's compile order lands, then revert 0a297c4d5 to turn the default on.