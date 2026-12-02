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


