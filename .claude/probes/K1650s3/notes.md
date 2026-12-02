# K1650 stage 3 notes (what is established)

Brief: docs/design/K1650_s3_brief.md. Worktree .claude/worktrees/k1650-s3,
branch k1650-s3 from 3e5574509. Start 2026-12-01 11:12:41, cap 13:12:41.

## Part 1, the badge

- Stage 2's trace (k1650-s2 .claude/probes/K1650s2/out/D_win_trace1.trace.json,
  layout_agg.mjs here): the win task's forced layout (UpdateStyleAndLayout
  under modeBadge.fit's getBoundingClientRect) is 34.3 ms; Layout 33.8 ms
  over 44 of 123 dirty objects, of which 24.75 ms is 16
  InlineNode::ShapeTextIncludingFirstLine calls plus 14 "Receive mojo
  reply" events (font IPC to the browser process). Style is 0.5 ms.
- Inferred cause: first use of the banner's fonts: the heading's emoji
  U+1F389 and the stars' ★/☆ fall back to other fonts, plus first use of
  sans 650 15px / 600 13px / mono 13px / 18px sans-serif. Deferring fit()
  cannot help (the shown banner is laid out in this frame anyway).
- Change: WinBanner.show -> fill(el, w) + warm() (maze_hud.ts): a sample
  banner, visibility:hidden, laid out once and removed; main.ts warmBanner
  runs it at idle after warmup wave 1 (as warmConfetti does).
- To check: the trace on the branch, five-win A B B A on D and T under
  the lock (win.mjs now reports LoAF winLoaf and the next interval winIv),
  a late win, pixel pairs at frames 1, 2, 5, 30.
- PIXELS (11:44, winpix.mjs + pixrun.ps1, under the lock): the win walked one
  pinned frame at a time on ?1rlvzic&am=instant&snd=none&phw=0&fw=0&xp=off, DOM
  included: m1, m2, b1, b2 all 0 px against each other at pre, w1, w2, w5, w30
  (banner + confetti in shot, footprint 97.8k-160k px). Shots in out/wpix.

- WINS (12:18-12:27, winabba.ps1: ab1 = m1 b1 b2 m2 m3, ab2 = b3 b4 m4 m5 b5,
  each batch its own perf-lock hold; win.mjs, one warmed profile per link and build
  (out/prof_{D,T}_{m,b}, kept across its five runs); summary
  out/winsum_s3.txt). Win callback (first3[0].ms) median, five wins each:
  D master 56.5 (55.5-112.3), branch 31.4 (30.7-48.9): -25.1 ms.
  T master 48.0 (35.7-53.1), branch 23.3 (10.4-25.3): -24.7 ms. Bar (>= 20) met
  on both. Win frame interval (winIv) median: D 54.1 -> 36.1, T 35.5 -> 18.0
  (one vsync fewer on each at 60 Hz). LoAF (frames >= 50 ms only): master's win
  frame forced layout 24.9-31.8 ms in the 4 of 10 runs whose frame reached 50 ms;
  the branch's win frame never reached 50 ms.
- TRACE (ab3, T, TRACE=1, layout_agg.mjs): master's win task 40.5 ms holds a
  26.07 ms forced layout, 16 ShapeTextIncludingFirstLine = 19.80 ms; the
  branch's 25.3 ms task has 0.85 ms of style recalc and 0.46 ms of layout
  (17 shapes, 0.24 ms).
- LATE (ab3, T, LATE_S=120: the win two minutes after the load): master 35.3 ms,
  branch 12.6 ms. The warm holds; nothing later evicts the shaped fonts.
- WARM COST (12:36-12:37, warmcost.mjs, branch 5854, fresh profiles, under the lock): the warm's one
  getBoundingClientRect takes 26.2-31.0 ms (T 28.8, 31.0, 30.8; D 26.2, 27.2) at 7.98-9.48 s after navigation,
  state live, inside no long task or LoAF. Not measured: whether it drops a frame while the knot animates.

## Part 2, the arrays

- src/util/stat_ring.ts (statRing; GF_STAT_RING 8192 in gf_pass.ts): gf_app
  stats px, cpuPassMs, showMs, showAt (2x), gf_pass gpuMs, emptyMs. Readers
  are all untracked probes (none in src, test, scripts); their windows are
  4-120 s, inside 136 s. npm test green at 0550db608 (257 files, 3266 tests).
- heap.mjs empties k1650perf's __k43 recorder before each GC (CLEAR=0 keeps it).
- Profiles: s2's warmed ones copied to out/prof_{D,T}_{m,b}, profH_{m,b}.
- HEAP (11:49-11:59, heaprun.ps1, under the lock, both builds at once): A asleep
  10 min, the probe's own __k43 recorder emptied before each GC (~6,730 entries
  per 30 s). main after-GC slope 60-600 s: master -0.089 MB/min (2nd half
  0.043), branch -0.101 (2nd half -0.166). Both under 0.02: the bar does not
  tell the builds apart. Inferred, not run this stage: s2's 0.083 was mostly the
  recorder (6,730 doubles / 30 s = 0.108 MB/min). Master's own per-pass arrays
  add cpuPassMs + px per pass (29 passes/s asleep, 17,714 at 10 min) and
  showMs + 2 showAt per show: about 0.02-0.03 MB/min, under the series'
  noise (2 MB after-GC spikes at single samples). npm run build exit 0.
- Readers (sonnet scan of the main checkout's probes): every windowed read fits
  (longest: K1643/K1650/K1653 game window ~100 s = 6,000 passes; K1369 phone
  intros <= 45 s = 5,400 at 120/s). K1362 benches (8 files) slice gpuMs/emptyMs at
  absolute indices from stats.passes over a 5 s window: the ring keeps indices
  absolute, so they still read exactly (the scan called them broken; they are not).
  K1362/k1362s2_render.mjs reports gpuMs.length, which stays the absolute count.
  None needs a longer window.

## Links

D `?196lh5l&rp=gf&gfh=1&snd=none`, T `?1rlvzic&snd=none`,
A `?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf&snd=none` (+`&fw=0`
asleep). Serve on http://[::1]:5853 (master) / 5854 (branch).
