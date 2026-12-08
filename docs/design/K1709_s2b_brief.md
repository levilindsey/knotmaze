# K1709 sleepers stage 2b: narrow the rest-material gate, class what stays awake

Stage 2 (`docs/design/K1709_s2_brief.md` Handoff; `.claude/probes/K1709/notes.md` on branch `k1709-s2`,
gate in 0c691b96d) fixed `?14` and the three grid survivors but left four newly awake. Its switch test
(gate on and off mid-run from the same state) showed one is the gate's doing: `?27`, open chain 87 slots
69-72 at its tip beside fused junction J152 (lattice rest 0.559 under the 0.603 floor). The other three
(`?13`, `?31&gs=6` R3 F40, `?37&gs=6` R3.5 F40) stay awake with the gate off: pump and rider states master
already has, which the changed resting shapes land in. Those belong to stage 3 (torn-pair repair), not here.

## This stage

1. Narrow the gate so it no longer wakes `?27`, without losing `?14` or the three grid survivors. Start
   from what the switch test showed (the pair at an open chain's tip beside a fused junction); you own the
   rule. Prefer a rule stated in rest material over one stated in slot counts.
2. Re-run both grids, the 83-seed census and the KINK EYES census. For EVERY case awake under the gate that
   sleeps on master, run the switch test and class it: gate-caused (still a failure) or an existing pump or
   rider state (name the chain and pair; goes to stage 3).
3. `weld_anneal.test.ts` (`?31` R3 F50 slept at 10.57 s against a 10 s guard under stage 2): say what it
   sleeps at now. Do not move the guard.

**Bar:** `?14&am=instant` sleeps by 15 s; the three grid survivors sleep; zero gate-caused awake cases by
the switch test; KINK EYES counts as on master (same tool); `npm run build` green; `npm test` green apart
from the physics goldens and, if it still fails, the anneal guard (report its number).

**The goldens.** Do NOT re-freeze them and do not weaken any test. Leave them red; redo stage 2's table
(sleep time, max and mean displacement per golden link) and its two sheets (`gshots.ps1`, `gsheet.ps1`),
and add for `USER_RECT_LINK` an x3 crop pair chosen by eye at a place where the layout visibly differs.
The coordinator shows Levi before anything lands.

Also, one paragraph, no fix: stage 2 measured master's KINK EYES at tw .64 as worst eye 0.495 with 12 eyes
under 0.8, against the rules file's published min 0.91. Say whether the tool measures something else or
the rules figure is stale (which commit moved it, if cheap to find).

If step 1 cannot hold both `?27` and the four targets, stop and report the table; MIN_PASS_SEPARATION,
DEPTH_WINDOW and the corridor pitch are not yours to move.

## How to work

`Get-Date` first. PowerShell. Work ONLY in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1709-s2` (branch `k1709-s2`; never `npm install`):
`git fetch -q; git rebase -q origin/master` there first. Probe tools in `.claude/probes/K1709/`. Ports 5980
to 5984. Another agent works in `src/render/gpu_field/` and holds the perf lock for long stretches: your
Node censuses need no lock; a browser timing does (`scripts/perf_lock.ps1`, wait inside one blocking
command).

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; `npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most
60 lines; never read a json, a log or a capture whole; view composited sheets, one image at a time. Read code
ONLY through the shell; the Read tool only on the exact file just before an Edit, and for images.

Throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); real-time Chrome only (never
`--virtual-time-budget`); refuse a busy port; kill your servers and Chromes and delete your preview build
directories under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a
folder that holds a `node_modules` junction.** Commit WIP at every milestone, the first within 30 minutes,
and after any compaction, with notes in `.claude/probes/K1709/notes.md` (`git add -f` for probe tools, never
their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on
sonnet, mechanical work only.

## Stop rule

Stop when the bar holds and the pictures exist, or after 2 h of wall clock, whichever first. A compaction is
not a stop: re-read this brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here,
commit, and report: verdict first (bar met, yes or no), the rule, the bar's table, the class of every awake
case, the golden table and picture paths, what is left for stage 3; then `Ledger items` and the handle
fields.

## Handoff

(agent of the coordinating session, 2026-12-07; branch `k1709-s2`; evidence `.claude/probes/K1709/notes.md`,
section "s2b", and `out/*_short8.*`)

**Verdict: bar NOT met (stop rule).** `?14`, `?27`, `?11` R3.5 F50 and every census hold; `?31` R3.5 F30 and
`?19` R3.5 F40 stay awake, bit-for-bit master's state. No gate subset can sleep them: with the full stage-2
gate switched on at the release (or at +10 s) they stay awake; stage 2 slept them only because the gate
from the build changed the gesture's trajectory. They are master's existing pump/rider states (stage 3).

**The rule** (`forces.ts`, `SHORT_CHAIN_FLOORS = 8`, commit b4f0a0397): the rest-material gate skips a
same-chain pair under one floor (`sameChainRest`) only on an OPEN chain whose whole rest (seam excluded) is
under 8 floors. The pumping chains sit at 5.2-5.7 floors (?14 c81, open L7, both ends fused junctions;
?11 R3.5 F50 c1, open L9); ?27's c87 that the stage-2 gate woke sits at 64. Closed chains are never gated.

| case | master | stage-2 gate | short8 |
|---|---|---|---|
| `?14&am=instant` (by 15 s) | awake | 5.0 | 5.3 |
| `?27&am=instant` | 5.0 | awake | 5.0 |
| `?13&am=instant` | 5.0 | awake | 5.0 |
| `?31&gs=6` R3.5 F30 | awake (mv 0.144) | 3.48 | awake (mv 0.144) |
| `?19&gs=6` R3.5 F40 | awake (mv 0.097) | 3.77 | awake (mv 0.097) |
| `?11&gs=6` R3.5 F50 | awake | 3.13 | 5.97 |
| grid1 awake / 81 | 3 | 2 (?31 R3 F40, ?37 R3.5 F40) | 2 (the two above) |
| grid2 awake / 36 | 0 | 0 | 0 |
| 83-seed load census awake | 1 (?14) | 2 (?13, ?27) | 0 |
| KINK EYES t64 min / under 0.8 | 0.495 / 12 | - | 0.499 / 12 (every set as master) |
| `weld_anneal` (?31 R3 F50, guard 10 s) | 6.48 | 10.57 | 6.48 |
| build / npm test | - | - | green / 1 failed of 3324: byte_identity `fat` only |

**Classes of the awake cases** (no case is awake under short8 that sleeps on master: zero gate-caused).
- `?31&gs=6` R3.5 F30: torn pair + riders on the long closed chain c0, the K13 loud-attractor shape:
  riders c0:104 (0.19 deep), c0:105; torn X6 (over c0:151.1, under c0:39.4, sep 0.42, clampLag 1.27) and
  X20 (over c0:102.8, under c0:149.5, sep 0.39, lag 0.83); fastest c0:109 / c0:105 at (4.6, 4.2-4.5).
  Same-chain pairs there sit at 52-96 floors: no gate class.
- `?19&gs=6` R3.5 F40: a three-thread squeeze at the hard line, no torn crossing: riders c0:54 (0.089),
  c0:58; c0:28-31 x c0:55-57 at 0.012-0.015 (rest 19-24 floors) and c0:32 x c1:28 at 0.015.

**Goldens** (left red, not re-frozen; `golden_dump.ts` at sleep, in-thread):

| link | sleeps master / short8 | max displacement | mean | particles over a quarter width |
|---|---|---|---|---|
| `?7&gs=8` | 5.0 / 5.0 | 0 (bit-identical) | 0 | 0 |
| USER_RECT_LINK | 6.0 / 6.23 | 1.244 (1.94 w) at c0:27 (8.85, 1.93) | 0.305 (0.48 w) | 397 |

USER_RECT with rigid motion removed: rotation -1.29 deg, max 1.18, 299 over a quarter width. Stage 2's gate
for comparison: `?7` max 0.142; USER_RECT max 3.32, mean 0.78, 444 over. Sheets (master 58c01b885 | short8
b4f0a0397, `&phw=0`): `.claude/probes/K1709/out/shots_s2b/g7_sheet.png`, `gur_sheet.png`. Every picture
is asleep: g7 5.0 / 5.0, USER_RECT 6.0 / 6.2 sim-s (node at 1/60 s frames: 5.95 / 6.18). The USER_RECT
pair chosen by eye (the sheet's third row) follows ONE thread, c0:27, each crop at that particle's own place
in its build (master 8.86, 1.94; short8 8.41, 0.79; `pairpick.ts` on the two settled states): the same
world point lands on other material after the knot's -1.29 deg turn and shift (the second row). There
master's green thread hooks open into an S above the crossing, and short8's closes into a round loop, with
the purple runs below it reshaped. Two more pairs were shot and not chosen (`gur_*_p2_x3.png` c3:39 and
`p3` c10:5: mostly moved, alike in shape). One load did NOT sleep: the first short8 USER_RECT shot
(`gur_short8_awake_x1.png`, stamp sim 4.1 s at wall 41.9 s, mv 1.1e-2, 56 fps); a sim clock trace of three
later loads (`simtrace.mjs`, `out/shots_s2b/trace_*.txt`) slept at 5.96 (master), 6.19 and 6.18 (short8)
by wall 18.9, and the re-shoots slept. Observed only: that load's physics ran about 4 sim-s in 42 wall-s.
Not tested: K147's settle budget in slow motion under load (the in-thread host's budget phase; other
agents' builds were running), or anything else. Nothing points at the gate: the same build slept in all 4
later loads.

**KINK EYES 0.91.** The tool measures the same thing; the rules figure is stale. "tw .64 0.91/1.23" was
written by a253ca112 (2026-10-12, the K41 entry) and carried verbatim through 77e1aadb6 (K45) and 484ecd678
(K173). `scripts/fold_census.ts`'s eye census (25a043e55, K90 1a, 2026-10-13) ports the K41 harness with the
same hole (2 x (largest circle in the loop's rendered centerline - half width), in widths). What moved is
the designs and the build: the t64 set is `.J` links at tw .64, which since K132 read today's
PARAM_DEFAULTS, and two months of physics changes since (K1626 s6, 2026-11-29, removed the through-joint
cover that K41 added for 3zz2a1's lattice-forced joint). The worst eye today is 3zz2a1 (0.495), the seed
K41 named; the same K41 entry already lists tw .64 boxed kinks at 0.64-0.74 (K29), so 0.91 was probably
also the unboxed minimum. Not re-run at a253ca112. Per seed t64 minima: 1471kin 0.973, 2b5fq1 0.753,
1q2w3e 0.657, 3zz2a1 0.495, k88dtb 0.726, 9xk2m0 0.774, 7h7h7h 0.618, 5kinky 0.7.

**Stage 3**: the two sites above (master states, beyond the gate); Levi's call on USER_RECT's re-freeze (the
coordinator shows the sheet). The gate stays in forces.ts on this branch (b4f0a0397), not landed.
