# K1680 s1 notes (what is established)

Brief: docs/design/K1680_s1_brief.md. Started 2026-12-01 16:53:25; stop by 18:53.

## Change (WIP, behavior identical to master by default)
- gf_worker.ts: Req.pool / ChanOpen.pool / Chan.pool take `boolean | number`; run() caps the slices at
  `false` -> 0, a number -> that many, true/absent -> POOL_MAX (`n = min(ready, POOL_MAX, cap)`, pooled only if cap >= 2).
- gf_app.ts: const CHAN_SLICES (false = master's slice-free channel); GfOpts.chanPool `boolean | number`;
  chanOpen posts `pool: opts().pool === false ? false : opts().chanPool ?? CHAN_SLICES`.
- Sweep knob: `window.__knotGfOpts.chanPool = N` before load (k1643s12.mjs env GFOPTS='{"chanPool":N}').

## Tools
- Warm Chrome profile copied from k1643-s14's s14warm -> .claude/probes/K1680/prof/warm (outputs untracked).
- Table stand: K1643s12 run.ps1/k1643s12.mjs, PHASES=load,settle,rest,drag, SETTLE_S=60; sum12.mjs for the table.

## Established
- Exactness: see out/chan_exact (A, L x 2,3,4,8 all exact)


## Resumed 2026-12-02 08:26 (login expired 12-01 ~22:48); stop rule restarts: stop by 10:26.

## A's drag, table stand (observed, 12-01 18:01-18:07 under the lock, min :5853 at 35f902bcc, out/tA, 2 runs each, mean)
| chanPool | build p50 | installs/s | gw p50 | substeps/s | fps | main busy |
| 0 (master) | 41.4 | 17.3 | 17.4 | 70.0 | 55.2 | 50.7 |
| 2 | 37.8 | 18.3 (+6 %) | 17.1 | 70.7 | 55.1 | 53.9 |
| 3 | 35.7 | 18.9 (+9 %) | 17.3 | 70.6 | 55.1 | 55.6 |
| 4 | 35.1 | 19.1 (+10.4 %) | 17.6 | 70.5 | 55.0 | 56.3 |
| 8 | 34.5 | 19.4 (+12 %) | 18.1 | 69.9 | 55.0 | 58.1 |
Run-to-run spread at 0: gw 17.5/17.2, substeps 70.5/69.4, installs 17.3/17.3. drag.chan.pool confirms N.

## L's drag and D's (observed, 12-02 08:26-08:36 under the lock, min :5853 at 35f902bcc, out/tLD, 2 runs each, mean)
| L chanPool | build p50 | installs/s | gw p50 | substeps/s | fps | main busy |
| 0 (master) | 35.1 | 18.6 | 11.1 | 118 | 54.9 | 47.2 |
| 2 | 32.3 | 20.6 (+11 %) | 11.0 | 118 | 54.7 | 52.5 |
| 3 | 29.7 | 22.5 (+21 %) | 10.9 | 118 | 54.8 | 55.3 |
| 4 | 29.1 | 22.7 (+22 %) | 11.0 | 118 | 54.7 | 56.6 |
| 8 | 30.2 | 21.8 (+17 %) | 11.4 | 118 | 54.8 | 57.8 |
L's substeps sit at the 118 cap in every run (physics not the limit there). L0s1's load took 116 s to gf (outlier load, its drag row normal).
D (flow on): channel never opens (chan.opens 0, posted builds pool 8) at 0 and 4: installs 20.0 / 19.7, gw 8.4 / 8.3, fps 55.5 / 55.4.

## Decision: CHAN_SLICES = 4 (commit 1acc1ba1d)
A +10.4 %, L +22 %, gw and substeps inside the 0-runs' spread on both; 8 adds 0.3 on A but gw +0.7 ms (A) / +0.3 (L) and fewer on L.

## Profile (observed, out/tP, nomin :5854, PROF=1, A's drag, pA0 vs pA4)
- gf worker busy 81.1 % (14.9 ms/frame) -> 62.8 % (11.8); slices 1-4 each 14.5-16.2 % busy (2.74, 2.76, 3.02, 3.08 ms/frame:
  split within 12 %); slices 5-8 idle (~1 %). Total gf CPU 14.9 -> 23.4 ms/frame for ~10 % more builds.
- What stays serial in the gf worker with 4 slices: gfKeysFor -> gfInheritRows -> nearO/scan/seg/len (~3.5 ms/frame, 30 %
  of its busy), pinReach in assembleGfTables (1.0), pooledBuild's coordinator raw vertices + gfRawChain (1.3), the
  channel's sampleOpenSpline (0.6), w.onmessage (0.4). That is why channel builds with slices stay ~35 ms (A).
- main 9.06 -> 10.36 ms/frame: values / march / gapWindow under gwSnap per install (more installs).
- physics worker 97.8 % / 97.4 % busy, applySegmentCollision 13.1 / 13.2 ms/frame: unchanged.

## Exactness at the default (observed, 12-02 under the lock; branch :5853 = 1acc1ba1d, master :5855 = 2bc4dc994)
- Pixels (exact_px.ps1 -> K1650 exact.mjs/cmp.mjs, out/px0 and out/px1): D, A, L with in-thread physics and A, L with
  the physics worker (phw on): c1, c2, c3 and steady all 0 px of 1,440,000, hashes and views the same. K1682's 1-level
  crossing on L, if drawn, is drawn by master too (0 px apart).
- Tables (exact_chan_default.ps1 -> chan_exact.mjs with no chanPool override, out/chan_exact/*_default.log): A and L,
  the channel's build (pool 4) against main's posted build (pool 8), 94 fields + every chain's samples, at rest, mid-drag
  and as left at the freeze: exact; control rest vs drag differs in every chain.
- Machine: 12 cores / 24 logical.

## Confirmation: master 2bc4dc994 (:5855) vs the branch default (:5853, 1acc1ba1d), A B B A, 12-02 09:27-09:32 (out/tC)
| stand | build p50 | installs/s | gw p50 | substeps/s | fps | main busy |
| A master | 40.6 | 17.2 (17.3, 17.1) | 18.1 | 69.3 | 54.9 | 52.0 |
| A branch | 35.5 | 18.9 (18.9, 18.8) (+9.9 %) | 18.1 | 69.0 | 54.8 | 56.9 |
| L master | 34.7 | 18.5 (18.1, 18.9) | 11.1 | 118 | 55.0 | 46.8 |
| L branch | 29.1 | 22.5 (22.5, 22.5) (+22 %) | 11.0 | 118 | 55.0 | 56.0 |
A over both batches (4 runs each side): 17.25 -> 18.98 installs/s, +10.0 %: at the brief's bar, not past it.
Main's cost per install is level (A 2.93 -> 2.95 % busy per install/s, L 2.54 -> 2.49): busy rises with installs.
npm test (259 files, 3279 tests) and npm run build green at 1acc1ba1d.
