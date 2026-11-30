# K1653 s1 notes (what is established)

Brief: `docs/design/K1653_s1_brief.md`. Worktree `.claude/worktrees/k1653-s1`,
branch `k1653-s1`. Started 2026-11-30 04:39 (2 h stop about 06:39).

## Tools

- `serve.ps1`, `run.ps1`: copies of K1648's (run.ps1 drives `k1653.mjs`).
- `k1653.mjs`: K1643's probe plus `NOTECOST=1`: wraps the renderer's
  `leanFresh`, `pluckSiteTester`, `pluck`, `update` over the rest window
  and stores `rest.noteCost` (full refreshes by caller, their ms, lean
  update count and ms).
- `cost.txt`: batch (w0 warm-up load, c1/c2 with NOTECOST=1).
- Outputs (`builds/`, `out/`, `prof/`) are never committed.

## Step 1: the note-time full update on master (34fc63aec)

sD `196lh5l&rp=gf&gfh=1`, warm profile, perf lock held, 04:42-04:46.

| run | frames | full refreshes (all siteTester) | notes/s | ms/note | ms/frame | share of rAF | fps | rAF ms | lean update ms |
|---|---|---|---|---|---|---|---|---|---|
| c1 | 279 | 18 | 1.79 | 15.4 (13.7-20.4) | 0.99 | 3.0% | 27.8 | 33.69 | 10.5 |
| c2 | 277 | 18 | 1.79 | 14.6 | 0.95 | 2.8% | 27.6 | 33.98 | 10.9 |

Above the 0.5 ms/frame bar: step 2 goes ahead. update() runs every
frame at sD rest (lean), so the note's full refresh is a second update
in the same frame; pluck()'s leanFresh is then a no-op.

## What the site test and the pluck read

- `siteTester` -> `wouldPluck(nodes, total, closed, arc)` -> `tapLobes`
  / `vibratingSpan`: node `arc` and `hide` only (not footNeg/footPos).
  arc = paintArcAt(chainSamples, renderCtrl), hide = style constants /
  junction arcs: both are fresh after a lean update.
- `PluckOverlay.add` + `layout` read footPos/footNeg (lobe footA/footB,
  pinchCap): the pluck needs the full footprints of the plucked chain's
  slots, which the lean update leaves stale (over march skipped).

## Step 2 design (05:05)

- Site test (`pluckSiteTester`): no refresh when the update's inputs
  (positions, per-crossing renderCtrl + chains, flowStrength/flowTime,
  widths, fadeLength) match the last lean update's stamp, fxLive off,
  no explore pieces: arc and hide are then exactly what a full update
  would write. Otherwise leanFresh (full) as before.
- Pluck: same stamp check, then `CrossingGaps.footprintSlot` (solveUnder
  + the over march, moved verbatim to `overCover`) for each crossing on
  the plucked chain whose chains are not leanFull: writes only the four
  pluck-host footprint arrays. Still plucks (reduced motion, they read
  gap ids) keep the full refresh.
- crossing_gaps.ts: `overCover` extracted (computeGapSlot same numbers),
  `footprintSlot` added. tsc green at 05:07 (commit 487877fa6).

## Finding that changes the design (05:20)

- Frame order (`src/app/frame_loop.ts`): advanceClocks 568 (flowTime
  moves) -> autoAudioTick 576 (the note: site test + pluck) -> host.frame
  865 (physics) -> renderer.update() 889 (lean).
- So at note time flowTime has already moved since the last lean update:
  the stamp above never matches under flow (sD rests with flow on), and
  master's note refresh is a full update at the NEW flowTime, whose
  samples the site test and the pluck both read. A narrowed site test
  must re-sample the tested chain; the pluck also needs footprints and
  under windows of its chain at the new flowTime, so narrowing the site
  test alone moves the full refresh into pluck() (same cost).
- New plan (approach G): keep the note-time full refresh as master has
  it (site answers identical by construction) and SKIP the frame's lean
  update() at 889 when it would run on exactly the refresh's inputs
  (positions, every pass's renderCtrl, emergent rows, flowStrength,
  flowTime, widths, fadeLength, look scalars; fxLive off, no reveal, no
  explore). The full refresh wrote a superset of what that lean update
  writes, with the same values (K1387); the skip sets leanStale as the
  lean update would. Saves the ~10.5 ms lean update per note frame.
- The pixel risk (lean leaves non-plucked chains' gap ids / slot rows
  empty or stale; geomRev and updateCount advance once, not twice) is
  what K1648's pxrun checks.

## Approach G implemented (05:25)

- `src/render/ribbon_renderer.ts` only (crossing_gaps.ts back to master):
  leanFresh() ends with `freshTake()` (a stamp of the refresh's inputs:
  positions, every pass's ctrl + displayF, emergent rows, 15 scalars
  (flow, widths, fade, cusp, looks, mask flags, counts), the style/ps/
  fx/explore/kData/markerOccluders objects and every style value).
  update() starts with `freshSkip()`: lean, no fxLive, no reveal, no
  explore, every stamped input equal -> count `leanSkips`, set
  leanStale, return. Any update() clears the stamp.
- Harness: `sites.mjs` (one frozen state, a scripted song run in one
  synchronous evaluate: clocks, note = site answers for every chain at
  STEP + seeded pick + __knotPluck, tickPlucks, update) and
  `sitediff.mjs` (notes, picks, order, every answer).

## The skip never fired until 05:49 (kData wrapper)

- b88e44a39's freshObjs stamped `kData()`, which builds a NEW wrapper
  `{stat, geom, reveal, paint}` per call (paint_model.ts:117), so the
  object compare always failed: leanSkips 0 on every run, the fix a
  no-op (Df/Af below are no-op builds). skipwhy.mjs (stamp parts that
  differ after tester, pluck, tick) read `obj4` at every step.
- Fixed: freshObjs stamps kd.stat, kd.geom, kd.reveal, kd.paint.
- Site dumps on the NO-OP build (05:45-05:48, lock): Dm1 = Df (20 notes,
  238000 answers, 0 diffs), Am1 = Af (241120 answers, 0 diffs), Am1 =
  Am2 (control). Must rerun Df/Af on the kData-fixed build (skips > 0).
- npm test (3252 pass, 8 skip) and build green on the no-op source;
  rerun after the kData fix.
- Cold gf compile on a new profile can exceed 5 min: reuse
  out\sites\prof_Dm1 (sites_batch.ps1 -Profile, pxrun.ps1 -Profile).

## After the kData fix (builds/f = 6a98f7bf2 on 5831; run3.ps1, one lock window from 05:50)

- skipwhy (sD): the stamp matches after tester, pluck and tick; the
  update after each of 3 notes skipped (1 each).
- Site dumps on the fix build: Dg / Ag skips 20 of 20 notes. Dm1 vs Dg:
  238000 answers, 0 differences; Am1 vs Ag: 241120, 0 differences.
- Pixel sequence (prof_Dm1, warm): fmA1 vs fmA2 (floor) 20 shots, 0 px;
  fmA1 vs ffA 20 shots, 0 px. The rest (A4 pair, mA/fA, efA/efA4 data
  check) running at 06:03. pxdiff needs `python` without -I (PIL is in
  the user site); outputs out\px\diff_<a>_<b>.txt.
- npm test on the fixed source: 3252 passed, 8 skipped. Build green.

## Exactness complete; A B A B timing (06:13-06:15, under the lock)

- Pixels (pxdiff, plain python): fmA1/fmA2 20 shots 0; fmA1/ffA 20 shots 0;
  fmA4/ffA4 10 shots 0; mA/fA 14 shots 0.
- Data check (efA, efA4 on the fix): chains 0, 3 and 1: nodesDiff 0,
  idsEqual, winEqual, leanNow true.
- sD rest, A B A B (ab.txt, warm profile, song playing):
  abm1 fps 29.1, rAF 32.2; abf1 28.8, 32.7; abm2 29.9, 31.4; abf2 29.5, 31.8.
  Note refresh 13-15 ms in all four (18 notes); lean updates ~10.2 ms (m)
  vs ~10.6 ms (f). LIVE SKIPS 0 on the fix: in the real frame loop the
  stamp never matches, so the fix changes nothing live. The scripted
  runs (sites.mjs, skipwhy) skip because they call update() straight
  after the note. livewhy.mjs wraps update() live to name the input that
  moves between the note and update().

## Why the skip never fires live (livewhy.mjs, fix build, 06:19, under the lock)

- 20 notes in 12 s; at the update() after each, the stamp was still valid
  and only num1 (flowTime) differed: +0.009 or +0.018, one or two frames'
  flow advance. The note's refresh runs at one flowTime and the next
  update() at a later frame's, so the stamp cannot match. The scripted
  probes (sites.mjs, skipwhy) call update() right after the note with
  the clocks pinned and never see this.
- So approach G is exact but inert live. Stopped at 06:20 (cap 06:38):
  no time for a new technique plus its exactness reruns.
