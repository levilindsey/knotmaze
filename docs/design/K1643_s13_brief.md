# K1643 stage 13: the gap window on install, exactly cheaper again

Performance, exact (0 px, the same table values bit for bit). Files: the gap window's code under
`src/render/gpu_field/` (`gwSnap`, `GfGapTable.values`, `dAt`, `gapPointAt` and what they call). Stay out of
`src/geometry/` and `src/render/ribbon*` (another agent). Read first: `docs/design/K1643_perf_plan.md`
section "Re-measure, 2026-12-01" (item 2 and the attributions), then the handoffs of the two earlier gap
window stages (cff03d480's Muse run 30B and `docs/design/K1654_s1_brief.md`) for what is already done and
what was tried.

## Known (observed, stage 12, 0a030a6bc)

- Per install, main's gap window p50 is 8.5-20.8 ms: 9.3-10.4 ms a frame on D's flow rows (33-39 % of main,
  which is 96-99 % busy there), 58 % of main on A's drag (20.8 ms an install from a settled knot; 13.3 right
  after the load).
- Profile, gameplay D: `dAt` 4.1 ms self, `values` 3.9 self, `gapPointAt` 1.2.

## This stage

1. Profile the window on D at rest with flow and on A's drag from a settled knot (nomin build): where
   `dAt` and `values` spend, how many candidates each query visits, how much of one install's work
   repeats the last install's (flow moves every chain a little; a drag moves a few chains a lot).
2. Exact levers in the order your numbers give: what is recomputed that did not change (per chain, per
   crossing), queries a bound can answer, a better visiting order, memory layout. No approximation, no rate
   cap, no change to which install computes it.
3. **Done:** the window's p50 per install down at least 30 % on D at rest with flow AND on A's drag (A B B A
   under the lock, same stand), table values bit-identical on real scenes (a test), 0 px on A, L and D
   (`.claude/probes/K1650/exact.mjs`), `npm test` and `npm run build` green: land-ready. Less but exact
   and faster: land-ready all the same; report the numbers and what is left.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1643-s13` (`git worktree add -b k1643-s13 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1643s13/`. One other agent runs on other files: share the perf lock. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5852; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1643s13/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.



## Handoff

(claude, 2026-12-01 16:25; branch `k1643-s13` from origin/master 978dad133, worktree
`.claude/worktrees/k1643-s13`; tools and every number in `.claude/probes/K1643s13/notes.md`.)

**Ready to land: yes, exact and faster, but short of Done's 30 % on D.** The gap window's p50 per install fell
3.5 % on D at rest with the flow on and 21.2 % on A's drag.

**Cause.** Each march step in `gapWindow` ran a full nearest-segment scan (`dAt`) for the centre and both
borders. That happened even when the step could not fire, either because the asked point lay far past every level
still pending, or because only one of the three points was asked for. On A's drag most of the window is such far steps. On D the
bound skips only a third of the calls (34 % against A's 56 %). Inferred: the steps it skips there are ones whose
scans the chunk boxes already made cheap.

**Change (only `src/render/gpu_field/gf_look.ts`).**
- `gapWindow`'s `dAt` takes which points to measure (`wC`, `wL`, `wR`).
- With `lazy`, `dAt` first bounds each asked point's distance from above, by its distance to the segment that was
  nearest to it last time. This is the scan's own d2 arithmetic, times 1 + 1e-9, in the new helper `ub`.
- `dAt` returns without scanning when every bound is below its pending level (`lC`, `lL`, `lR`). The march loop
  re-measures the previous step exactly whenever a step after a skip fires. The clean loop asks only the centre.
- The tangent sine moved to `sinAt`, computed only where `all` fires.
- `gapPointAt`'s two `% count` wraps became compares, which is exact because fi lies in [0, count].

**Exactness.**
- Node: master and branch give bit-identical tables on all 12 page captures (D rest and A drag, 6 each, fed in
  order to one table).
- `test/render/gf_gap_page.test.ts` pins `GfGapTable.values` on two live page states with joints: D at rest with
  the flow on and A mid-drag. Each pin is the page's own SHA-256, checked on a fresh table and on a reused table
  and buffer. `gf_gap_digest.test.ts` is unchanged and passes.
- The page shows 0 px of 1,440,000 on D, A and L at the 1st, 2nd and 3rd composite and at steady state. The
  hashes and views are equal (`exact13.ps1`, minified builds).

**Numbers.** These are page runs under the perf lock, ordered M B B M, on minified `vite preview` builds: master
978dad1 on 5850, branch fd163a7 on 5851. Each value is gwMs p50 per install.

| Stand | Master (ms) | Branch (ms) | Change |
|---|---|---|---|
| D at rest with the flow on | 9.9, 10.0 | 9.6, 9.6 | -3.5 % |
| A's drag, settled knot then drag | 20.9, 21.6 | 16.5, 17.0 | -21.2 % |
| A's settle | 14.0, 14.0 | 11.5, 11.5 | -17.9 % |

- On A's drag, main busy fell from 56 % to 49 %, and rAF p95 from 28.9 ms to 24.2 ms. Substeps per second and
  installs per second did not change.
- Every master run is slower than every branch run, on every stand.
- `npm test` passes (258 files, 3,268 tests) and `npm run build` succeeds.

**What is left, exact levers ranked.** The shares come from Node on the branch, from the timer copy
`ctr/gf_look_tim.ts` with a fresh table per call. Absolute times read high there; the shares hold.
- On D, values() splits as: `gapWindow` 45 %, the descent with its `ent.o` writes 20 %, the flags plus tmp loop
  12 %, the per-crossing pre-window 11 %, setup 5 %. A splits about the same.
1. The scans left near a level, which dominate D. Per segment, keep dx, dy and l2 in scratch arrays built once per
   over chain per install, so a scan does no subtraction twice. Exact as long as the same doubles feed the same
   expression.
2. In the descent, reuse d2 at probes already evaluated, and drop the per-crossing closure.
3. An exact envelope for the tmp loop, so it skips samples that cannot set a flag. This is the most complex of
   the four.
4. Cheaper chunk box tests: test the centre first, and the borders only while the centre's box is within reach
   plus fillHalf.
- Rejected, measured: widening the bound to the neighbour segments is exact but slower (notes). Reuse across
  installs is not available: on both stands the flow moves every chain between installs.

**Cleanup.** The master reference checkout `.claude/worktrees/k1643-s13m` has been removed; its junction was
deleted first. To repeat the page A/B:
1. Recreate the checkout with `git worktree add --detach .claude/worktrees/k1643-s13m <ref>`.
2. Junction its `node_modules` to the main checkout's.
3. Run `serve13.ps1 -Build`, then `exact13.ps1`, then `t13.txt` through `..\K1643s12\run.ps1`, all under the lock.
4. Run `serve13.ps1 -Stop`.

No servers or Chromes of this stage are left running.
