# K1650 s2 notes (what is established; tools)

Brief: `docs/design/K1650_s2_brief.md`. Branch `k1650-s2`, worktree `.claude/worktrees/k1650-s2` (node_modules junction:
`.Delete()` it before any worktree removal). Started 09:56:33, cap 11:56.

## Links
- D = `?196lh5l&rp=gf&gfh=1&snd=none` (K1643 links.txt; daily #50's seed).
- T = today's daily design as an ordinary link: `?1rlvzic&snd=none` (daily #51, 2026-12-01; dailySeed(n) =
  mix32((n + 0x6b6e6f74) >>> 0), seed base 36; #50 = 196lh5l checks it). Default renderer, so both renderers are covered.
- A = `?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none`; flowStrength defaults to 0.3, so "A asleep" adds
  `&fw=0` and "A with flow" is A as is.

## Builds and servers
- master build: `builds/master` (vite build of 22d994608), served by vite preview on 5850 (pid in pids.txt); branch build
  `builds/branch` (0e5474b83) on 5851. GOTCHA: K1665 s1 started its own master preview on 127.0.0.1:5850 three
  seconds after mine took [::1]:5850, so `localhost:5850` can reach either. Both serve the same entry
  (`index-DmLvrzEB.js`), so the earlier runs hold, but every run from 10:37 uses `http://[::1]:<port>`; win.mjs
  now records the entry script and stamp in `build`.
- Part 1 change (0e5474b83): `ConfettiLayer.warm()` at idle after the load (main.ts `warmConfetti`, via
  `warmup.afterWave1` + requestIdleCallback): a burst at the centre on a private LCG (Math.random untouched),
  three steps and syncs, then every slot reset invisible (alpha 0, scale 0), all four containers attached and
  `update()`d, and `active` held true until pixi has built each container's `_gpuData` (or 30 ticks), whose
  geometry and buffers get `autoGarbageCollect = false`; `warmEnd()` then empties the containers. The real burst
  later finds pixi's buffers, VAOs, generated update code, the paper texture and the JIT warm.

## Tools
- `win.mjs <base> <query> <out.json>`: the win's frames. MODE=win walks the fewest-moves route (choiceMoves), watches
  the solving move: per frame callback ms, GPU from the first draw, draws, confetti bursts, GL calls (compile, link,
  status, buffer and texture uploads) with ms; PROF=1 CPU profile (busy runs >= 12 ms); TRACE=1 a Chrome trace.
  MODE=burst throws `__knotConfettiBurst()` at rest (no banner).
- `heap.mjs <base> <query> <out.json>`: heap series (pre-GC and post-GC heap of main and every worker every 30 s, GPU
  tex/rb bytes, GL buffers); DRAG=1 the slow drag loop; SNAPS main heap snapshots.
- `batch.ps1 -Batch <file> [-Base <url>]`: runs batch lines `name | query | ENV=v;...` (TOOL=heap picks heap.mjs,
  BASE= a line's server) into `out/<name>.json`. Batch files: diag1.txt (profiles, trace), heap_*.txt (the series).
- `prof_top.mjs <out.json>`, `prof_tree.mjs <x.cpuprofile> [rank] [minMs] [depth]` (the call tree of the k-th longest
  busy run), `trace_long.mjs <trace.json> [tasks] [minMs]` (renderer main-thread events inside the longest tasks).

## Findings
- THE WIN FRAME ON MASTER (one profiled win each; D cold-profile callback 79.1 ms, T 57.4 ms; D warm trace 72.4 ms):
  the mode badge's `fit()` (getBoundingClientRect, a FORCED LAYOUT, from the HUD refresh in the solve handler)
  31.9 ms on D, 36.4 on T; the trace splits it: UpdateStyleAndLayout 34.3 ms (44 of 123 objects dirty), of which
  first-time text shaping (InlineNode::ShapeTextIncludingFirstLine) 18.3 + 4.0 ms. D only: the gf field 16.9 ms,
  the ribbon's open spline 11.5 ms; T only: rebuildFillets 4.9 ms. CONFETTI: burst 5.6-6.2 ms (attach 2.3 + 1.5,
  sim.burst 1.7), tick 2.0-2.2 ms, and in pixi's render (7.4 / 5.4 ms) the first ParticleContainer execute 4.7 / 2.6 ms
  (update 2.9, _initBuffer 1.2, the paper texture's first upload 0.6). GL at the burst frame: 14 bufferData (545 KB),
  2 texImage2D, 4 createVertexArray. GPU at the burst frame: D warm 5.0 ms, D cold 52.5 ms, T 9.1 ms.
- So confetti is ~14-16 ms of the long frame; its first-use part (pixi's buffers and generated update code, the paper
  upload, cold JIT of burst/sync) can be paid ahead. The forced layout (~34 ms) is DOM chrome, outside part 1's scope,
  and D's ordinary gf frame is ~25 ms: the 20 ms bar is not reachable in scope on D.

## Heap (part 2), established 10:30-10:40
- Series (`heap_slope.mjs out/H_*.json`, from 60 s): post-GC main A asleep 30.01 -> 31.29 MB (0.083 MB/min, 2nd half
  0.147), A flow 29.98 -> 31.24 (0.123 / 0.130), D drag 33.28 -> 37.17 (0.324 / 0.262); pre-GC 0.619 / 0.194 / 0.218.
  Workers on A flat (physics 2.47, gf 2.89, slices 0.26 MB post-GC); D's gf_worker pre-GC 9.27 -> 28.92 MB but post-GC
  flat at 1.72 (garbage between GCs). GPU textures constant (A 25 / 95.2 MB, D 27 / 93.9), GL buffers 656 -> 22 at
  ~90 s (pixi's GC), renderbuffers +12.4 MB once at ~513 s on both A series, none lost.
- Owners (`heap_growth.mjs`, snapshots 180 s and 540 s, by owner signature): A asleep net +0.73 MB, D drag +4.56 MB
  self (D's extra is gf table sets: 4 vs 5 `cellChList` owners, one more table set in flight at 540 s, plus moved
  owners; `heap_owner.mjs`). The growth that repeats: per-frame telemetry arrays, +8 B a frame each (capacity steps):
  - the PROBE's own recorder `window.__k43` (k1650perf INIT, injected by heap.mjs): ft, fms (+191 KB each in 6 min),
    gseg, gsegT (+127 KB), fn (+95 KB) - not app memory;
  - the APP's: `__knotGf.stats.cpuPassMs` (gf_app.ts:1289) and `.px` (:1291), gf_pass `gpuMs` / `emptyMs`
    (gf_pass.ts:980-981), and on D `stats.showAt` (+137 KB): one entry per gf pass, never trimmed. A asleep ran
    17347 gf passes in 600 s (29 frames/s with one pass each while asleep at fw=0; D drag 47/s).
- Verdict: no leak of scene, GPU or worker memory; main grows ~0.1-0.3 MB/min post-GC, all of it unbounded
  per-pass telemetry arrays (the app's own ~0.07 MB/min on A asleep, ~4 x 8 B per gf pass; the rest the probe's).
- New tools: `pix.mjs` + `pixcmp.mjs` + `pix.ps1` (the first confetti frames at a pinned clock and seed, master vs
  branch with same-build controls), `winsum.mjs` (a line per win run and group medians), `win_ab1.txt` /
  `win_ab2.txt` + `wins.ps1` (the five-win A/B on D and T under the lock, then the late wins and `loopwhy.mjs`).

## Part 1 results, established 10:46-11:07 (all on [::1]: master 5852, branch 5851)
- PIXELS (`pix.ps1`, `pixcmp.mjs`; daily #51's design `?1rlvzic&am=instant&snd=none&phw=0&fw=0&xp=off`, page clock
  stepped 1/60 s a frame, physics frozen, clocks pinned 100, Math.random seeded at the burst): master m1 vs m2, m2 vs
  b1, m2 vs b2, m1 vs b1 and b1 vs b2 all 0 px at pre, f1, f30 and f90; confetti footprints 1534, 66671 and
  134784 px in every run (rain 988, spray 320, cannon 564, streamers 142).
- WIN A/B (`wins.ps1`, five wins a link a build, under the lock; `winsum.mjs out/[wb][DT]*_*.json`): win-frame callback
  median/max D master 65.4/86.6 -> branch 57.6/77.1 ms, T 53.6/69.7 -> 50.4/61.3. GL first use at the win frame:
  master bufferData 14, texImage2D 2, createVertexArray 4; branch bufferData 2, texImage2D 1, none (the 12 buffers,
  4 VAOs and the paper texture are the confetti's; the other 2 + 1 are the win's own). Late wins (120 s settle,
  branch) D 61.7, T 47.4 ms, same GL list: pixi's GC did not undo the warm. Burst only (`MODE=burst`, T, two each):
  master createVertexArray 4 + bufferData 12 + texImage2D 1 at the burst frame, branch none.
- PROFILED WINS (`diag2.txt`, one a link a build, `prof_tree.mjs`): confetti inside the win frame master D 9.9 ms
  (burst 5.9, tick 2.8, _initBuffer 1.15), T 7.5 (4.9, 1.4, 1.1) -> branch D 2.3 (burst 1.4, tick 0.8), T 2.6
  (2.2, 0.4), no pipe init. The rest of the frame is unchanged: badge `fit()` forced layout 28.5-29.5 (D) /
  25.8-26.9 (T), D's gf field 14-16, the renderer update 7-12. Ordinary frames before the win: D p50 ~24 ms, T
  ~17.5 (the flow alternates ~20 ms and ~1.5 ms frames on T).
- LOAD: first draw median of runs 2-5 (warm profile) D 379 -> 368 ms, T 360.0 -> 359.9; the run-1 cold profiles
  (683/693 master, 775/768 branch) differ as much in FCP (748/764 vs 848/832), which precedes app code. The warm
  cannot run before the first draw: `warmConfetti` re-queues itself while `life.state` is "loading" (readyS 1.0 s
  warm, 7.2 s cold; first draw 0.35-0.77 s).
- LOOP on A asleep at fw=0 (`loopwhy.mjs`, out/loop_A_sleep.json): 280 frames in 10 s of 555 rAFs, PAINT_AMBIENT on
  all 280 (sole on 246; GEOM 34): the pulses' ambient paint at half rate, by design (loop_flags.ts:31). gf had not
  compiled on that new profile (passes 0); in the heap series, compiled, each of those frames ran one gf pass.
