# K1805 s11a: the numbers for the default switch (no switch)

State: s10 landed. Under `gfb=wgpu` every desktop scene meets plan
4.4's bar and the drag holds WebGL's frame time. This stage MEASURES
what plan section 7's s11 asks for, so Levi can give or withhold the
go. It does not change the default and changes no `src/` file unless a
check fails for a reason that is a plain bug (then fix it, say so).

Worktree `.claude/worktrees/k1805-s11a -b k1805-s11a origin/master`
(`npm ci` there). Kits: `.claude/probes/K1805/` s7-s10.

1. **The no-key daily cold load.** Three stages read it later than
   master (s9c +0.63 s, s10 +0.44 s paired, n 5) and one faster (s9d,
   5 of 5). Settle it first: this build's no-key daily against the
   pre-K1805 build (find the last commit before s1 with `git log`),
   n >= 12, alternated, fresh profile each load, perf lock. Report the
   paired differences, not only medians. If it is real, find which
   module-load or start cost carries it (the no-key path should run no
   WebGPU code and fetch no WebGPU chunk: check the network log and
   the bundle) and fix it.
2. **`gfb=auto` cold**, n >= 5 in a fresh profile, A_4 and the daily,
   interleaved with WebGL on the same build: first picture, the
   backend chosen and why. Target: at or under 6 s. Then a SECOND load
   in the same profile for each (what a returning player gets).
3. **The kit under `gfb=auto`** on A_4, D_1, L, the daily: at rest and
   in the drag pose, plus fog, both ripples, pluck, pluck under each
   ripple, ripple over the head glow, the reveal mid-way, a finished
   maze with confetti, the panel open, a window resize, a tab hidden
   and shown again. Table per scene: px beyond 2 levels, max.
4. **Every fallback path** (the `gfw=` faults, device loss, context
   loss) under `gfb=auto`: shows the WebGL picture, time lost, what is
   remembered, what the next load does.
5. **What `auto` would do where WebGPU is absent or blocklisted**
   (Chrome with `--disable-features=WebGPU` or its flag equivalent):
   cold time against WebGL, 0 px.
6. Report: one page Levi can decide from - tables for 1-5, each
   missed bar with its cause, the list of anything that differs to
   the eye with a side-by-side crop you have viewed. `Ledger items`,
   handle fields.

Rules: those of the s7 brief; perf-lock holds under 25 min; do not
touch the phone. Stop when done or at 2 h wall clock (`Get-Date` now
and at each milestone); then commit, append a `## Handoff` here and
report.

## Handoff

Stage agent, 2026-12-15 05:09-07:09 PT, desktop (Radeon RDNA-2, Chrome
158, D3D11 ANGLE). Build under test a77cf4561 (the s10 tip), served
from `$env:TEMP\k1805s7-b\<sha>`; pre-K1805 = 777bc1c0c. No `src/`
change: no check failed for a plain bug. Tools in
`.claude/probes/K1805/s11a/` (committed), outputs in its `out/`
(untracked). Every perf number under `scripts/perf_lock.ps1`, one at a
time; every hold under 25 min.

**Verdict for the go: the s11 bars are met on this desktop for what was
measured** (cold <= 6 s; the kit scenes run, all within 2 levels; every
fallback on WebGL's picture; auto with no WebGPU = WebGL to the pixel).
Some kit scenes were not reached (Not done). Two costs are not bars but
Levi should know them: a returning player's load is 0.6 s slower under
auto than under WebGL, and a WebGPU failure costs 1-5 s on the load
it happens on (once: it is remembered).

### 1. The no-key daily cold load (out/t1, hold11.ps1, n 14, alternated)

| build | median | mean | range |
|---|---|---|---|
| a77cf4561 (tip) | 14.31 s | 14.03 | 12.82-14.95 |
| 777bc1c0c (pre-K1805) | 14.31 s | 14.59 | 12.99-17.21 |

Paired tip - pre: median -0.25 s, mean -0.56, sd 1.16, se 0.31; the tip
faster in 9 of 14. **Not slower; nothing to fix.** The no-key path runs
no WebGPU code: backend gl, why "build default", no adapter request;
both builds fetch the same 20 paths, 3.15 MB, no naga, no
`gf_wgpu_worker`, no `gfw-*` table. The bundle grew: index +8.4 KB,
gf_app +30 KB (raw), the only no-key cost.

### 2. gfb=auto cold (out/t2, n 5 each, fresh profile, interleaved with gl)

| link | auto median | gl median | paired auto - gl | auto faster | backend (why) |
|---|---|---|---|---|---|
| A_4 | 5.65 s | 13.57 s | -7.92 s (sd 0.46) | 5/5 | wgpu (why "auto", no fallback) |
| daily | 5.63 s | 13.60 s | -7.86 s (sd 0.28) | 5/5 | wgpu (auto) |

**Target <= 6 s: met.** Second load, same profile (a returning player):

| link | auto | gl | paired auto - gl |
|---|---|---|---|
| A_4 | 2.03 s | 1.45 s | +0.62 s (sd 0.04), auto slower 5/5 |
| daily | 2.03 s | 1.41 s | +0.63 s, auto slower 5/5 |

No bar is set for the second visit; it is a regression against WebGL.
Observed: WebGPU's three pass pipelines become ready one after another
(about 970, 1275, 1490 ms), while WebGL's programs link together
(1140-1331 ms) from the program cache. Inferred, untested: creating the
pipelines in parallel (or caching them) would close most of it.
auto's first load fetches 34 paths, 5.75 MB (the `gfw-*` tables: 2.76
MB raw, 0.52 MB gzip).

### 3. The kit under auto (gl vs auto on one build, same11/diff11; bar: 99.99% within 2 levels)

One frozen state per scene (physics hash and view bit-equal across the
two tags: same11 logs both), 3.84 M px a shot, `&snd=none`.

| scene | link | px beyond 2 | within 2 | max | crops viewed |
|---|---|---|---|---|---|
| rest | A_4 | 1 | 99.99997% | 3 | `out/nobf/A_4_glau_crop0.png`: same to the eye |
| rest | D_1 | 2 | 99.99995% | 3 | `out/nobf/D_1_glau_crop0.png`: same |
| rest | L | 0 | 100% | 2 | - |
| rest | daily | 0 | 100% | 2 | - |
| fog backdrop (`xp=fog`) | A_4 | 0 | 100% | 2 | - |
| wave ripple, t 0.35 s | A_4 | 4 | 99.9999% | 6 | `out/scenes_1/ripw_glau_crop0..3.png`: same |
| glint ripple, t 0.35 s | A_4 | 4 | 99.9999% | 6 | `out/scenes_1/ripg_glau_crop0..3.png`: same |
| pluck under the wave ripple | A_4 | 27 | 99.9993% | 232 | `out/scenes_1/plk_glau_crop0..3.png`, `plk_max_zoom.png` |
| rest (task3b, cap11) | A_4 | 1 | 99.99997% | 3 | `out/task3b/cap/cmp_gl_au/crops/A_4_rest_659_423.png` |
| drag pose | A_4 | 4 | 99.9999% | 3 | `out/task3b/cap/cmp_gl_au/drag_crops_sheet.png`: same to the eye |
| rest (task3b) | D_1 | 2 | 99.99995% | 3 | `crops/D_1_rest_*.png` |
| drag pose | D_1 | 4 | 99.9999% | 4 | `drag_crops_sheet.png`: same |
| rest / drag pose | L | 0 / 0 | 100% | 2 / 2 | - |
| rest / drag pose | daily | 0 / 0 | 100% | 2 / 2 | - |
| finished maze, banner up (pre) | K1650's `?1rlvzic` | 3 | 99.9998% | 152 | `out/task3b/win/w30_max_zoom.png` |
| + confetti, 1 / 2 / 5 / 30 frames | K1650's | 5 / 7 / 5 / 6 | >= 99.9995% | 110 | `out/task3b/win/win_sheet.png`: same to the eye |
| wave ripple over the head glow, t 0.2 s | A_4 | 4 | 99.9999% | 16 | `out/scenes_3/riph_max_zoom.png`: same to the eye |
| tab hidden 3 s and shown | A_4 | 5 | 99.9999% | 232 | `out/scenes_3/tabA_4_max_zoom.png`: WebGL's notch (below) |

Drag pose (cap11.mjs + `scripts/gf_same/cmp.mjs`, full 2400x1600
frame): every pixel beyond 2 is isolated, 3-4 levels on an outline's
edge. cmp's internal lane check flags `cj.w` on A_4 (11 rest, 17 drag)
and D_1 rest (7): the output bytes and the canvas are the same at every
one of them.

Finished maze (winpix11.mjs, K1650 s3's pinned win frames, banner and
confetti in shot, 1600x900; `&gfb=gl`, `&gfb=auto`, and `&gfb=auto`
again as the control): every pixel beyond 2 between gl and auto is
there between the two auto loads too, at the same places and sizes, and
gl against the second auto load is **0 beyond 2** in every shot. So it
is the first auto load's own load-to-load difference (single pixels on
a ribbon's edge; the 152 and 110 are one pixel each), not the backend.

The pluck's max: 4 px (1408-1409, 593-594) at a cusp tip at the far
end of the plucked run, where WebGL's picture has a 2x2 paper notch and
WebGPU's is solid outline (`plk_max_zoom.png`, 12x: left gl, right
auto). Observed: the same 2x2 notch is on WebGL's picture in the tab
hidden-and-shown shot, which has no pluck (`tabA_4_max_zoom.png`, 4 of
its 5 beyond-2 px); in the rest, fog and ripple shots of the same
state both backends fill the tip. So it is not the pluck: something in
WebGL's path leaves a one-fragment-quad hole at that cusp tip in some
frames and not others. Cause not found. WebGPU draws the tip solid in
every shot. The pluck's other 23 beyond 2 are 3-7 levels on the plucked
run's edges. Not visible at 1x.

### 4. Every fallback under auto

Faults (out/fb, fb11.ps1, A_4, n 3; gl median 13.73 s):

| fault (gfw=) | full median | lost vs gl | fell back at (r1) | next load (r1) |
|---|---|---|---|---|
| none (auto) | 5.66 s | -8.06 | - | wgpu, 2.02 s |
| noad: no adapter | 14.56 | +0.83 | 0.75 s | gl "remembered: no WebGPU adapter", 1.39 s |
| soft: fallback adapter | 13.73 | +0.00 | 0.93 | gl remembered, 1.33 |
| fxc: no f16, no subgroups | 13.79 | +0.06 | 0.82 | gl remembered, 1.33 |
| limit: UBO 16384 | 13.69 | -0.04 | 0.86 | gl remembered, 1.40 |
| fmt: rgba16float canvas | 13.94 | +0.21 | 0.92 | gl remembered, 1.40 |
| ctx: no webgpu canvas context | 15.04 | +1.31 | 0.93 | gl remembered, 1.47 |
| wgsl: WGSL parse error | 16.91 | +3.18 | (uncaptured) | gl remembered, 1.33 |
| pipe: pipeline error | 16.23 | +2.50 | 1.18 | gl remembered, 1.40 |
| hang: requestAdapter never | 18.23 | +4.50 | 5.39 (5 s timeout) | gl remembered, 1.35 |
| devhang: requestDevice never | 19.08 | +5.35 | 5.92 (5 s timeout) | gl remembered, 1.34 |

(gl's own next load: 1.47 s. `rgba`, the eleventh fault, is a success
path since s9d, not a fallback, and was not run.)

Every load drew gf (passes > 0), no page errors, no context loss; each
fallback wrote its record (`knotmaze.gfWgpu`: build, browser, reason)
and the next load went straight to gl. Contact sheet viewed:
`out/fb/faults_sheet.png`, every picture normal. Inferred, untested:
wgsl/pipe/ctx lose 1.3-3.2 s more than the others because WebGPU's
pipelines are still compiling when WebGL's compiles start (dropDevice
defers the destroy, s9d).

Device loss on the daily (out/loss, loss11.mjs, two rounds each):

| case | round 1 | round 2 | checks | record / next load |
|---|---|---|---|---|
| destroy | wgpu again in 275 ms | gl in 18.2 s | 15/15 | "device lost (destroyed)"; next load gl remembered, 12.66 s |
| uncaptured | wgpu again in 219 ms | gl in 18.6 s | 15/15 | "uncaptured error: ..."; next load gl remembered, 13.18 s |

Walk and attempt kept, a move worked after each round, the loop never
suspended. s8 measured round 2 at 28.4 / 23.9 s; the cover stays up
through WebGL's cold compile (s8's open look call). Shots viewed:
`out/loss/loss_sheet.png` (before, after each round, end): the maze
and the walked path every time.
Mid-reveal device loss (lossrv_device): the new device's first draw
+525 ms, still wgpu, 8 of 8 jobs ready, 0 misses.
Mid-reveal WebGL context loss (lossrv_webgl): the page navigated
under the probe ("Execution context was destroyed"). Observed: the
loss came at 5.5 s, inside `GF_EARLY_MS` (10 s); main.ts's onRestored
reloads the page once per tab session after a load-time loss (K1550),
so this is that designed reload, as in s9d ("ends on gl or reloads").
What the reloaded page drew was not recorded.

### 5. auto where WebGPU is absent or blocklisted

Chrome 158 keeps WebGPU under `--disable-features=WebGPU` and under
`--disable-blink-features=WebGPU` (gpucheck11.mjs on a localhost page,
and t5b's 10 auto loads: all wgpu at 5.7 s). `--disable-webgpu` keeps
it too. What does take it away: `--disable-features=WebGPUService`,
`--use-webgpu-adapter=swiftshader` and `--disable-gpu` leave
navigator.gpu but no adapter (the blocklisted case); no switch removes
navigator.gpu, so the absent case removes it in the page before any
script (NOGPU=1).

| case | auto median | gl median | paired auto - gl | backend (why) | fetches |
|---|---|---|---|---|---|
| absent, A_4 (t5c) | 13.74 s | 13.28 | +0.26 (sd 0.73, se 0.33), 2/5 faster | gl ("no navigator.gpu") | = gl: 20 paths, 3.15 MB |
| absent, daily (t5c) | 13.55 | 13.32 | +0.37 (sd 0.89, se 0.40), 2/5 faster | gl | = gl |
| blocklisted, A_4 (t5d) | 13.29 | 13.65 | -0.41 (sd 0.76, se 0.34), 3/5 faster | gl ("WebGPU fell back: no WebGPU adapter") | 27 paths, 4.54 MB: + the gfw tables |

Not slower than WebGL (every difference within about one se). Pixels,
absent case (out/nogpu, same state): A_4 and the daily **0 px, max 0**
(diff11 prints REFUSED there only because its au tag expects wgpu).
The blocklisted case writes the record on its first load ("no WebGPU
adapter"), so later loads skip the adapter request; that first load
fetches 1.39 MB of `gfw-*` tables it never uses.

### Missed bars and costs

- None of plan s11's bars missed in what was measured: cold 5.65 /
  5.63 s (<= 6); every scene within 2 levels on >= 99.9993% of pixels,
  the beyond-2 pixels isolated and their crops the same to the eye
  (the one 4 px spot that differs, a cusp tip, is WebGL's notch);
  every fallback drew WebGL's picture; auto with no WebGPU = WebGL, 0 px.
  Drag frame time: s10's measurement, not repeated. Scenes not reached
  are listed under Not done: the kit bar is met for the scenes run,
  not shown for those.
- Second visit +0.6 s under auto (no bar; observed cause above).
- Fallback costs: wgsl/pipe/ctx +1.3-3.2 s, hang/devhang +4.5/+5.4 s
  (the 5 s watchdog), once per browser (remembered after).
- Round-2 device loss: WebGL's picture after 18 s under the cover.

### Not done

- Task 3 scenes not reached in the 2 h: a pluck under the glint ripple
  (plkg), a pluck with no ripple (plkn), the reveal pinned half-way
  (rev), the panel open (A_4, the daily) and the window resize (A_4),
  and every task 3 scene on D_1, L and the daily other than rest, the
  drag pose and the finish. run11.ps1 has each batch ready
  (`-Chg a77cf4561 -OutName scenes_2 -Only 'plkg,plkn,rev,panel,resize'`,
  about 3 min a batch under the lock; delete `out/scenes_2/SKIP*` first).
- What the page draws after K1550's reload when WebGL's context is lost
  mid-load under auto (lossrv_webgl): the probe does not follow the
  navigation.
- Drag frame time under auto: not re-measured here; s10 (a77cf4561)
  measured WebGPU's drag at WebGL's frame time.
- Task 1 at n 14 and task 2 at n 5 (the brief's minimums met); the
  phone: not in this stage.

### Ledger items

For the coordinator to file (agents do not edit LEDGER.md):
- Waiting on Levi: the go or no-go on `gfb=auto` as the default (s11's
  bars met on the desktop; this Handoff is the evidence).
- Next: s11b, the task 3 scenes listed under Not done, if the go wants
  them first.
- Residual: under auto a returning player's load is +0.6 s against
  WebGL (2.03 vs 1.45 s, n 5, 5/5); the three pass pipelines become
  ready one after another (about 970, 1275, 1490 ms). Idea: create them
  in parallel, or warm them from a cache.
- Residual: when the adapter request returns null (blocklisted), the
  first load still fetches the `gfw-*` tables (+1.39 MB raw) it never
  uses; fetch them after the adapter passes.
- Residual: a WebGPU failure after the adapter (wgsl, pipe, ctx) costs
  +1.3 to +3.2 s on that load, hang/devhang +4.5/+5.4 s (the 5 s
  watchdog); once per browser, since the record is remembered.
  Inferred, untested: WebGPU's pipelines still compiling beside
  WebGL's.
- Residual (WebGL, not WebGPU): a 2x2 paper notch at one cusp tip of
  A_4, in the pluck shot and in the tab hidden-and-shown shot (no
  pluck), not at rest (`out/scenes_1/plk_max_zoom.png`,
  `out/scenes_3/tabA_4_max_zoom.png`); WebGPU draws the tip solid.
  Cause not found.
- Next: follow K1550's reload after a WebGL context loss mid-load under
  auto and shoot what the reloaded page draws.
- Lore (probes): Chrome 158 keeps WebGPU under `--disable-features=WebGPU`,
  `--disable-blink-features=WebGPU` and `--disable-webgpu`;
  `--disable-features=WebGPUService` gives navigator.gpu with a null
  adapter (the blocklisted case); no switch removes navigator.gpu
  (cold11.mjs's `NOGPU=1` does, in the page). about:blank has no
  navigator.gpu at all (not a secure context).
- Already open (s8): the second device loss shows the cover for about
  18 s before WebGL's picture.

### Handle

- owner: nobody since 2026-12-15 07:09 PT (s11a stopped at its 2 h
  cap; it was the stage agent of claude session
  01SUPGULDxvE5gKXozfaFaFG)
- branch: k1805-s11a, worktree `.claude/worktrees/k1805-s11a`; last
  commit: the commit that appends this Handoff (the branch tip)
- evidence: `.claude/probes/K1805/s11a/` (tools, committed; `out/`
  untracked in that worktree: t1, t2, t5b-t5d, nobf, nogpu, fb, loss,
  scenes_1, scenes_3, task3b)
- next: Levi's go or no-go on `gfb=auto` as the default; if the go
  wants the unreached kit scenes first, an s11b runs them with
  run11.ps1 (Not done)
- brief: `docs/design/K1805_s11a_brief.md` (this Handoff)
