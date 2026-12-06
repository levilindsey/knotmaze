# K1684 phone sitting (2026-12-06)

Brief: `docs/design/K1684_phone_brief.md` (origin/master 8d9011d43). Agent: K1684 phone agent (claude session
09c7a672), branch `k1684-phone`, worktree `.claude/worktrees/k1684-phone`. Started 12:22:17; stop by 13:52.

## Tools

- `k1684_phone.ps1 -Sha <c> -Label <l> [-Reps 3] [-Cells ...]`: the kit's check, the phone lock, the K156 pass A/A
  on one build (ports 5481-5489), `k1684_phone.mjs`, then the cleanup and the lock's release.
- `k1684_phone.mjs`: cells `cold` (one first load of `?3.FGH1HtvQeDjm6e4BII&snd=none&rp=gf&gfh=1`, default
  appearance: firstFrame, gf switch, first gf pass and composite, first sleep, long tasks to the composite) and
  `<link>:<setting>` (load with `am=instant&snd=none`, wait for sleep, 5 s, a 10 s REST window, then a 20 s CDP
  touch drag from the particle nearest the viewport's centre, then the settle). Drag cells run ABBA over the reps.
  Settings: `today` (no rp), `gf4` (`rp=gf&gfh=1`, `__knotGfOpts = {chanPool: 4}`), `gf0` (`{chanPool: 0}`).
  Links: A4 = `4.FGH1HtvQeDjm6e4BII` (maze A_4, without capseq's `xp=off`), L = `3.FGH1HtvQeDjm6e4BII` (Levi's).
  GPU ms/s is K1643s12's method (TIME_ELAPSED segments of the app's draws outside gf's own query + `__knotGf.gpuMs`);
  it needs EXT_disjoint_timer_query_webgl2. adb samplers as K1369 s4 (clocks 10 Hz, Chrome threads 2 Hz).
- `table.mjs <label>`: median [min-max] per link and setting.

## Phone facts found before the run (read-only adb)

- The GPU devfreq node has `cur_freq`, `trans_stat` (time at each frequency) and `device/uid_time_in_state`, but the
  per-uid GPU time reads `Permission denied` from the adb shell, so no per-app GPU busy time from sysfs. The GPU
  clock (sampled at 10 Hz) is the fallback proxy if the timer extension is absent.

## Results

All on build 8d9011d43 (A/A, both ports one build), served through the kit's tunnels.

### Cold load (K1456), run `smoke` (12:36, the first load of rp=gf on the pass's port after the kit's start)

`?3.FGH1HtvQeDjm6e4BII&snd=none&rp=gf&gfh=1`, default appearance, the phone's Chrome data not cleared:
first frame 577 ms; gf switched at 10131 ms; first gf pass and first composite 10381 ms; first sleep 21329 ms.
Longest long task 361 ms (59 long tasks up to the composite, none longer after it). compileWorker "failed (no
KHR_parallel_shader_compile)", 12 programs issued and ready, compileFirstMs 36. The rAF record has a 10.56 s gap
from 10382 ms (the frame of the first composite) with no long task in it: the on-demand loop drew nothing, not a
block (not checked further). Skin 36.3 C at the start.

### Smoke drag (6 s, A4 gf4): works

Grab hits a particle (2208) every sample; pool 3; the channel's state was read after the release
("closed (pluck, flow or bend)"), so s1 reads it during the drag (`grabbedSamples` = [particle, chan, chanBuilds,
pool]) and takes the drag window's end before the touchEnd. No EXT_disjoint_timer_query_webgl2 on the phone
(gpuTimer false): GPU ms/s and gf pass GPU ms cannot be measured here; the GPU clock is the proxy.

### Sitting s1 (12:43-13:06): 3 ABBA reps of 6 drag cells, 20 s drag, 10 s rest

Links: A4 = `?4.FGH1HtvQeDjm6e4BII`, L = `?3.FGH1HtvQeDjm6e4BII` (Levi's), both `&am=instant&snd=none`; gf4/gf0 add
`&rp=gf&gfh=1` with `chanPool` 4 / 0. Median [min-max] of 3 reps (`table.mjs s1`):

```

REST (K1689): 10 s window 5 s after sleep
link:setting | n | fps | frame p50 | GPU ms/s | gf pass GPU p50 | passes/s | gf cpu pass p50 | gpu clk p50 MHz | gpu clk p90 | pulses | asleep end | substeps
A4:today | 3 | 8.0 [7.5-8.5] | 133.5 [116.8-150.3] | - | - | - | - | 1094 [940-1286] | 1094 [940-1286] | 3 [3-3] | 1 [1-1] | 0 [0-0]
A4:gf4 | 3 | 59.6 [59.5-59.7] | 16.7 [16.7-16.7] | - | - | 23.8 [23.8-23.9] | 0.30 [0.30-0.30] | 748 [691-940] | 1190 [1017-1190] | 3 [3-3] | 1 [1-1] | 0 [0-0]
A4:gf0 | 3 | 59.5 [59.5-59.6] | 16.7 [16.7-16.7] | - | - | 23.9 [23.2-24.2] | 0.30 [0.30-0.30] | 691 [556-748] | 1190 [1094-1190] | 3 [3-3] | 1 [1-1] | 0 [0-0]
L:today | 3 | 7.6 [7.2-8.2] | 133.7 [133.5-150.2] | - | - | - | - | 1017 [940-1017] | 1017 [940-1094] | 1 [1-1] | 1 [1-1] | 0 [0-0]
L:gf4 | 3 | 59.4 [59.3-59.6] | 16.7 [16.7-16.7] | - | - | 23.2 [23.1-23.3] | 0.30 [0.30-0.40] | 460 [460-460] | 460 [460-460] | 1 [1-1] | 1 [1-1] | 0 [0-0]
L:gf0 | 3 | 59.6 [59.6-59.6] | 16.7 [16.7-16.7] | - | - | 23.3 [22.8-23.6] | 0.30 [0.30-0.40] | 460 [460-460] | 460 [460-460] | 1 [1-1] | 1 [1-1] | 0 [0-0]

DRAG (K1369 / K1684): 20 s CDP touch drag
link:setting | n | sim/wall | ms/substep | worker busy ms/s | fps | frame p90 | installs/s | gf pass GPU p50 | gf cpu pass p50 | gf work p50 | main ms/s | longest task | gpu clk p50 | skin C
A4:today | 3 | 0.247 [0.240-0.594] | 32.72 [13.39-33.57] | 967 [953-970] | 7.4 [6.2-8.2] | 166.8 [150.0-183.6] | - | - | - | - | 321 [284-820] | 88 [88-129] | 1094 [940-1286] | 43.8 [40.0-44.1]
A4:gf4 | 3 | 0.259 [0.249-0.288] | 31.35 [28.20-32.72] | 975 [974-976] | 20.3 [18.1-21.1] | 66.7 [66.7-66.8] | 5.8 [5.4-6.8] | - | 0.10 [0.10-0.10] | 127.90 [104.00-128.90] | 251 [232-274] | 90 [90-113] | 1190 [1017-1286] | 44.1 [41.7-44.7]
A4:gf0 | 3 | 0.253 [0.250-0.254] | 32.23 [32.03-32.53] | 975 [974-977] | 19.7 [18.1-20.1] | 66.8 [66.8-66.8] | 5.6 [5.0-5.8] | - | 0.10 [0.10-0.10] | 128.70 [126.60-134.00] | 232 [215-233] | 106 [85-118] | 1190 [1094-1190] | 44.2 [42.4-44.7]
L:today | 3 | 0.256 [0.254-0.261] | 31.38 [31.05-31.71] | 967 [964-974] | 6.8 [6.4-7.1] | 167.0 [166.8-183.5] | - | - | - | - | 292 [279-305] | 104 [96-114] | 1017 [940-1017] | 43.8 [42.9-44.4]
L:gf4 | 3 | 0.245 [0.238-0.259] | 33.10 [31.29-34.08] | 972 [971-972] | 20.2 [19.5-21.7] | 66.7 [50.1-66.8] | 5.9 [5.9-6.2] | - | 0.10 [0.10-0.20] | 118.30 [118.10-120.70] | 244 [242-247] | 97 [89-115] | 1190 [1094-1190] | 43.9 [43.2-44.5]
L:gf0 | 3 | 0.256 [0.252-0.258] | 31.76 [31.49-32.29] | 974 [974-975] | 20.3 [19.8-21.3] | 66.7 [50.1-66.7] | 5.6 [5.4-6.3] | - | 0.10 [0.10-0.10] | 136.10 [116.80-137.50] | 220 [211-244] | 95 [94-105] | 1190 [1190-1286] | 43.8 [43.7-44.0]
```

Per drag run, in run order (the big core's clock is [p10, p50, p90] over the drag, 10 Hz):

```
0 A4 today | sim/wall 0.594 | ms/sub 13.39 | big core MHz [1843,2150,3782] | status 1->1 | skin 38.1->40.0
0 A4 gf4 | sim/wall 0.288 | ms/sub 28.2 | big core MHz [788,1056,1689] | status 1->1 | skin 40.0->41.7
0 A4 gf0 | sim/wall 0.25 | ms/sub 32.53 | big core MHz [788,921,1689] | status 1->1 | skin 41.7->42.4
0 L today | sim/wall 0.261 | ms/sub 31.05 | big core MHz [921,921,921] | status 1->2 | skin 42.4->42.9
0 L gf4 | sim/wall 0.238 | ms/sub 34.08 | big core MHz [788,921,1689] | status 2->2 | skin 42.9->43.2
0 L gf0 | sim/wall 0.256 | ms/sub 31.76 | big core MHz [788,921,1689] | status 2->2 | skin 43.2->43.7
1 L gf0 | sim/wall 0.258 | ms/sub 31.49 | big core MHz [921,921,1689] | status 2->2 | skin 43.7->44.0
1 L gf4 | sim/wall 0.245 | ms/sub 33.1 | big core MHz [788,921,1689] | status 2->2 | skin 44.0->44.5
1 L today | sim/wall 0.256 | ms/sub 31.38 | big core MHz [921,921,921] | status 2->2 | skin 44.5->44.4
1 A4 gf0 | sim/wall 0.253 | ms/sub 32.23 | big core MHz [921,921,1689] | status 2->2 | skin 44.4->44.7
1 A4 gf4 | sim/wall 0.259 | ms/sub 31.35 | big core MHz [921,921,1689] | status 2->3 | skin 44.7->44.7
1 A4 today | sim/wall 0.247 | ms/sub 32.72 | big core MHz [921,921,921] | status 3->3 | skin 44.7->44.1
2 A4 today | sim/wall 0.24 | ms/sub 33.57 | big core MHz [788,921,921] | status 3->3 | skin 44.1->43.8
2 A4 gf4 | sim/wall 0.249 | ms/sub 32.72 | big core MHz [921,921,1689] | status 3->3 | skin 43.8->44.1
2 A4 gf0 | sim/wall 0.254 | ms/sub 32.03 | big core MHz [921,921,1689] | status 3->3 | skin 44.1->44.2
2 L today | sim/wall 0.254 | ms/sub 31.71 | big core MHz [921,921,921] | status 3->3 | skin 44.2->43.8
2 L gf4 | sim/wall 0.259 | ms/sub 31.29 | big core MHz [921,921,1689] | status 3->3 | skin 43.8->43.9
2 L gf0 | sim/wall 0.252 | ms/sub 32.29 | big core MHz [921,921,1689] | status 3->3 | skin 43.9->43.8
```

### Verdicts (build 8d9011d43)

- **K1684: keep 4 on the phone.** Drag sim/wall with chanPool 4 against 0: A4 0.259 [0.249-0.288] vs 0.253
  [0.250-0.254]; L 0.245 [0.238-0.259] vs 0.256 [0.252-0.258]. The differences go both ways and sit inside the
  reps' spread; installs/s 5.8 / 5.9 vs 5.6 / 5.6 (overlapping). The channel was "open" at all 7 samples of every
  gf drag (chanBuilds rising 15-20 per second of drag), pool 3 seen with 4 and 0 with 0. Caveat: 16 of the 18
  cells ran with the big core at 921 MHz p50 (thermal status 2-3), so this is "no slowdown at the throttled clock".
- **K1689: fps yes, GPU ms/s unmeasurable.** At rest under rp=gf (substeps 0): 59.5 fps (A4) and 59.6 (L) median,
  frame p50 16.7 ms, 23-24 gf passes/s, against the desktop's 55.2 fps (K1649 s1). No timer extension on the phone,
  so no GPU ms/s; the GPU clock sat at 460-748 MHz p50 at rest under gf. Not the same conditions as K1649 s1: its
  link `3.FCBQ1H6L4-6NPbeg8HHN09w` and a 60 s settle; here 5 s after sleep, the pulses list held 3 (A4) / 1 (L)
  entries, not checked to be asleep.
- **K1369: today's look 0.247 (A4) / 0.256 (L) median, not 0.62-0.71; rp=gf 0.245-0.259, inside or just under the
  ledger's 0.29-0.32.** The ledger's gap shows only in the first, cool cell: rep 0 A4 today 0.594 at a big-core p50
  of 2150 MHz (skin 38.1 C), then A4 gf4 0.288 at 1056 MHz (40.0 C). From the fourth cell on (skin 42.4 C, status
  2 then 3) the big core sat at 921 MHz and every setting ran 0.24-0.26 at 31-34 ms per substep. The worker's
  ms/substep tracks the big core's clock (13.4 at 2150, 28.2 at 1056, ~32 at 921). Not separated: whether rp=gf
  lowers the big core's clock by itself or the order and heat did (the cool gf-first pair below did not run).

### Observed, not diagnosed

- Today's look at rest renders at 8.0 (A4) / 7.6 (L) fps: frames 117-150 ms, no long task, the GPU clock at
  940-1286 MHz; its drag 6-8 fps (frame p90 167-184 ms). rp=gf: 59.6 at rest, 20 during the drag.
- After release, the knot slept within the 15 s settle window only in the first cell (11.8 s).

### Not measured

- GPU ms/s and gf pass GPU ms anywhere: no EXT_disjoint_timer_query_webgl2, per-uid GPU time permission-denied.
- A cool-start pair with gf first (`-Label cool -Cells "A4:gf4,A4:today" -Reps 1` after
  `node thermal_wait.mjs out/pass/config.json 38.5 30`): at 13:27 the readiness check refused, the screen had
  turned off by itself after the sitting (the phone was never woken). Lane C's phone probe (diag-dragcost
  402b7b997, `.claude/probes/diag1206/dragcost/phone/phone.ps1`) did not run for the same reason.

### The phone as left (13:28)

Probe tab closed, watchdog gone, both servers stopped, this sitting's tunnels removed (another session's 5173
tunnel and the earlier 9222 forward remain), the phone lock released. The kit's cleanup leaves Chrome in front
(no probe tab); no HOME key was sent. The screen then turned off on its own timeout. Thermal status 1, skin 38.2 C
at 13:24.
