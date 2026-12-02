# K1643 stage 11: what would a physics-changing collision speedup buy? A measured prototype, not a landing

Performance research with numbers. NOTHING from this stage lands on master. Read first: the `## Handoff` of
`docs/design/K1643_s9_brief.md` and `docs/design/K1643_s10_brief.md`, `.claude/probes/K1643s9/notes.md`, and
the physics lore that attaches when you open `src/physics/forces.ts` (quiescence, sleep, friction: hard-won).

## Known

- The exact levers are used up (stages 2, 8, 9), and WASM buys 6 % on A (stage 10: the cost is the pass's
  own work and its fixed solve order). On A a drag still runs at about 0.7x real time with the physics worker
  100 % busy; collision is 77 % of the step.
- What is left changes which pairs are tested or their order, so positions differ from today's and the
  byte-identity goldens would be re-frozen. Pre-launch that is allowed (CLAUDE.md: re-freeze and name what
  moved; one link must still build one maze on every device within a build, K108: so any new scheme must be
  deterministic and engine-exact), but the physics' behaviour is the product: it has to be shown unchanged
  in feel, not just faster.

## This stage

1. Prototype, in a probe copy of src (as stage 10's `gen.mjs` did) or behind a probe-only switch on your
   branch, the cheapest order- or pair-changing schemes, one at a time: (a) a candidate pair list built once a
   frame (or every k substeps) with a margin and reused across substeps, the solve order kept as the list's;
   (b) the grid rebuilt every k substeps instead of each; (c) anything else the profile suggests that keeps a
   Gauss-Seidel solve. Not Jacobi unless the others fail (it changes convergence).
2. For each, in Node on A, D and L: the whole step's C/M, and how far the result moves from master's: max and
   p99 position difference after the 40-frame bench and at rest (after the settle), whether the knot sleeps and
   when (sim time), and `test/quiescence.regression.test.ts`, `test/physics/sleep.regression.test.ts`,
   `particle_system.test.ts`, `tug.test.ts`, `maze_fabric.test.ts` (which fail, and whether by a pin or by a
   behaviour). Determinism: two runs give the same bits.
3. For the best one, if its C/M on A is at most 0.75: one browser drag on A (k1643.mjs, A B B A, master-master
   control), substeps a second, and a settled screenshot pair of A and D against master (same link, both
   asleep) with the pixel difference.
4. **Done:** a table (scheme, C/M on A D L, drift, sleep, tests), and a recommendation: which scheme is worth
   a landing stage with a golden re-freeze, what its acceptance bars should be, or that none pays.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1643-s11` (`git worktree add -b k1643-s11 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1643s11/`. No other agent runs now. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5854; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1643s11/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.



## Handoff (2026-12-01, 09:56; stage done, measurement only, nothing lands)

**Verdict: no scheme is worth a landing stage as it stands.** The fast one is louder after violent play. The
faithful one buys only +11 % on A's browser drag. On a fast drag both lose their gain, because the list is rebuilt
every substep.

Branch `k1643-s11` (worktree `.claude/worktrees/k1643-s11`). The probe switch lives in the branch's
`src/physics/forces.ts`, generated by `.claude/probes/K1643s11/gen.mjs` from master's file. It covers
`applySegmentCollision` plus new `s11*` helpers, and its default is `none`, which is master bit for bit. The
evidence is `.claude/probes/K1643s11/notes.md` (every number, with its out/ file).

What was measured, per scheme on links A, D and L in Node:
- the whole step's C/M under the perf lock;
- drift from master after 40 frames and at rest;
- sleep time (sim);
- determinism (two runs);
- the five named test files;
- for the finalists: a 7-run wound ensemble, a browser drag on A (A B B A with a master-master control),
  settled shots of A and D, and a fast drag in Node (`dragcount.ts`).

| scheme | C/M A / D / L | drift at rest, max (p99) A; D; L | sleep | wound fails / 7, median | tests failing |
|---|---|---|---|---|---|
| master (control) | 0.99-1.01 | 0 | 6.9 / 5.0 / 5.0 s | 1, 0.008 | none |
| grid kept k=2, 4 | no gain (grid build = 2.1 % of the step) | - | - | - | dropped |
| list k1 m.25 | 0.878 / 0.760 / 0.737 | 0.236; 0.023; 0.004 | A 7.0 | un-nudged run fails (0.187, never quiet) | byte_identity, quiescence (behaviour) |
| list k2 m.2 f1 | 0.713 / 0.620 / 0.639 | 0.253 (0.126); 0.487; 0.712, z 0.28 | A 7.1 | 2, 0.014 | byte_identity |
| list k4 m.4 f1 | ~0.86 / 0.65 / 0.70 (unlocked) | 0.235; 0.490; 1.217, z flip 1.92 | A 7.2 | standing 0.048 oscillation | dropped |
| skin m.8 f2 | 0.790 / 0.641 / 0.636 | 0.16 (0.038); 0.022; 0.028 | A 6.7 | 4, 0.077 | byte_identity, quiescence |
| skin m.5 f2 w.3 (c=0) | **0.735 / 0.592 / 0.635** | 0.163 (0.024); 0.023; 0.003 | = master | 2, 0.060 | byte_identity |
| skin m.5 f2 w.3 c=3 | 0.779 / 0.636 / 0.683 | 0.238 (0.037); 0.015; 0.003 | = master | **0, 0.029** | byte_identity |
| skin m.8 f1 c=1 | 0.820 / 0.681 / 0.664 | 0.80; 0.488; 0.031 | A 7.6 | - | dropped |

Every scheme is deterministic. byte_identity fails on both goldens for every scheme, by a pin. sleep.regression,
particle_system, tug and maze_fabric pass for every scheme tested.

| finalist | A browser drag (control) | D drag | Node fast drag C/M (builds / substep) | settled shots changed, A / D (controls) |
|---|---|---|---|---|
| c=0, 6b22ef125 | **+30.2 %** (+0.4 %) | +0.0 % (already real time) | 0.972 (1.09) | 1.711 % / 0.304 % (0.004 / 0.021) |
| c=3, 3e1066b60 | +11.3 % (-0.9 %) | +0.0 % | 1.336 (1.17) | 2.170 % / 0.183 % (0.000 / 0.031) |

The shots are all asleep. A's changes are sub-width shifts with the same crossings
(`out/shots_c0/A_crop_tr_m1_vs_c.png`).

**Cause.**
- The step's cost is the collision pass's own walk, so the only remaining lever is reusing a candidate list across
  passes. A reused list is cheap only while nothing moves past its skin.
- The Gauss-Seidel outcome depends on which pairs are tested and in what order. A list with master's cells
  (c=0) misses pairs that master's per-pass grid finds once a start crosses a cell. This fits c=0's standing
  0.06-0.11 oscillations after the wound; it is an inference, but c=3, which restores the exact set and order,
  removes them.

**The change (probe only).**
- A skin list: candidate pairs are built at build positions, with the box gap widened by max(0.5 minDist, 0.3).
  Pairs whose exact segment distance exceeds that gap are dropped.
- The list is rebuilt when any coordinate moves more than gap/(2 sqrt 2).
- Each pass re-tests the boxes on current positions and runs master's solve body verbatim. c=3 also keeps only
  master's per-pass cell-adjacent pairs, sorted into master's walk order.

**Findings worth keeping.**
- The quiescence wound test (test 2, window < 0.07) is a chaotic pin. Master nudged by 1e-6 fails it (salt 1,
  0.120), so any physics change re-rolls it. Judge by an ensemble.
- A list without a movement check is unsafe: D 0.49, and L 1.2 with a z flip.
- A, D and L are not chaotic to tiny nudges at load (A 1e-6 gives 0.0007), so the 0.16-0.24 on A is the order
  changing the settled shape. That is within the order floor (0.262, a list rebuilt every pass).

**Proposed acceptance bars for any future landing:**
1. Speed:
   - locked Node C/M on A at most 0.75;
   - A's browser drag at least +20 % beyond the master-master control;
   - the fast drag (`dragcount.ts`) no slower than master.
2. Sleep:
   - sim sleep time on A, D and L within 0.5 s of master;
   - the realistic drag re-sleeps by frame 45.
3. Drift at rest:
   - A max at most 0.26 and p99 at most 0.06;
   - D and L max at most 0.03;
   - no z flip.
4. Wound ensemble of at least 12 runs:
   - fails no more than master's on the same salts;
   - median at most 2x master's;
   - then re-pin test 2, or make it an ensemble.
5. Tests:
   - sleep.regression, particle_system, tug and maze_fabric green;
   - byte_identity re-frozen in the landing commit, naming what moved.
6. Determinism and look:
   - two runs bit-equal, exact ops only (K108);
   - settled A and D crops shown to Levi against master.

Today c=0 fails bar 4 (and the fast-drag half of bar 1, narrowly), and c=3 fails bar 1.

**What is left (if the track continues).**
- Make the rebuild partial: rebuild only the rows of particles that moved past the skin, with master's order
  kept per row. A drag moves a small region but triggers a whole-list rebuild every substep.
- Make c=3's build cheaper: master-size cells plus the skin, and sort only rows that changed.
- Then re-run this table.

Otherwise stop the collision track here: stages 2-11 used up the exact levers, and the physics-changing ones do
not pay on the fast drag.

Handle: branch `k1643-s11`; last commit = this handoff's; evidence `.claude/probes/K1643s11/` (notes.md, gen.mjs,
settle.ts, wound.ts, dragcount.ts, time.ps1, tests.ps1, drags.ps1, shots.ps1; outputs untracked in out/);
next: Levi decides whether to stop the track or brief one stage (the partial rebuild) against the bars above.