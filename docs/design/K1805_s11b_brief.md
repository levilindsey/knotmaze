# K1805 s11b: the returning load, and the kit's unreached scenes

State: s11a measured the default switch (its Handoff in
`docs/design/K1805_s11a_brief.md`; tools in
`.claude/probes/K1805/s11a/`). Two things are left before Levi's go.

Worktree `.claude/worktrees/k1805-s11b -b k1805-s11b origin/master`
(`npm ci` there).

1. **The returning load.** A second load in the same profile is
   slower under `gfb=auto`: 2.03 s against WebGL's 1.45 s (A_4 and the
   daily, 5 of 5). Observed: WebGPU's three pass pipelines become
   ready one after another (about 970, 1275, 1490 ms). Find where the
   time really goes (trace it; the sequence is an observation, the
   cause is not yet shown), then close it: pipelines created together
   (`createRenderPipelineAsync` for all at once), nothing awaited in
   series that need not be, and whatever else the trace names.
   Target: the returning load under auto not later than WebGL's. The
   cold load must not get later (5.65 s) and the picture must not
   change.
2. **The unreached scenes**, gl against auto, the table as s11a's:
   pluck under the glint ripple, pluck with no ripple, the reveal
   pinned half-way, the panel open, a window resize; and on D_1, L
   and the daily: fog, both ripples, a pluck (`run11.ps1 -Only ...`).
   View a crop of every scene with a pixel beyond 2 levels.
3. **Checks**: no-key 0 px on A_4, D_1, L, the daily; s8's fallback
   and loss probes; cold and returning loads, auto against gl, n 5
   alternated; tsc, `npm test`, `npm run build`.
4. Report the tables, what is left, `Ledger items`, handle fields.

Rules: those of the s7 brief; perf-lock holds under 25 min; do not
touch the phone; do not change the default. Stop when done or at 2 h
wall clock (`Get-Date` now and at each milestone); then commit, append
a `## Handoff` here and report.

## Handoff (2026-12-15, the s11b agent, 07:00 to 09:00)

Branch `k1805-s11b`. The default is unchanged (gl): everything below
sits behind `gfb=wgpu` / `gfb=auto`. Tools are in
`.claude/probes/K1805/s11b/` (each header gives its usage); outputs are
in its `out/` (untracked). Builds: `$env:TEMP\k1805s7-b\<sha>`, before =
a77cf4561 (master's code), after = 538ce969b (this stage's code; the
later commits add only tests, tools and this text).

### 1. The returning load: traced, cut by 0.30 s, target not met

**Trace** (`cold11b.mjs TRACE=`, `ana11b.mjs`, `pipe11b.mjs`; `out/tr1`,
`out/tr2`; A_4 `&gfb=auto`, second visit on the same profile):

- tr1, before (full 2.13 s): the adapter came at 0.50 s and the device
  at 0.52 s. The three pass pipelines were issued TOGETHER (within
  23 ms, at 0.53 to 0.55 s), not one after another, and were ready at
  1.50, 1.80 and 2.03 s; the first draw was at 2.06 s.
- Inside each Dawn `CreatePipelineAsyncEvent` (about 1.0 to 1.6 s on
  Dawn's worker threads) the shader compiles are blob-cache hits of
  0.2 to 0.5 ms. Nothing else named in the trace covers the rest of the
  span. Inferred, not isolated: the rest is the D3D12 driver creating
  the pipeline state objects.
- `exp11b` (the build's three pass shaders on a bare page, several
  Chrome launches on one profile; `out/exp/e2.txt`): on a returning
  browser the three together are ready 1.48 s after the page starts
  (each 0.87 to 1.37 s); in series 2.98 s; one alone 0.74 s; a 400 ms
  busy block on main delays the three to 1.87 s. So issuing them
  together, as the app already did, is the best order. What could move
  was the time before the issue, and main's own work during the
  pipeline creation.

**The change** (538ce969b): the loader's boot (`src/loader/loader_boot.ts`)
calls `gfWgEarly(location.search)` (`gf_backend.ts`). Only under a
`gfb=wgpu` / `gfb=auto` key, with no `gfw=` fault and no young record,
it asks for the adapter and device at once (at the 65536 uniform need)
and keeps them in `globalThis.__knotGfWgEarly`. `openWgDevice`
(`gf_wgpu.ts`) takes them; `gfStartBackend` starts them or, on a WebGL
start, destroys them. Under wgpu, `gfPrestart` returns `wg.issued()`
(the pipelines are issued before main's boot task), and main waits
`GF_WG_ISSUE_WAIT_MS` 250 under wgpu (80 otherwise, as before). The
loader grew from 18,039 to 20,459 bytes. Five tests in
`test/render/gf_backend.test.ts`.

tr2, after (full 1.91 s): adapter 0.21 s, device 0.21 s; Dawn's three
pipeline creations start at 0.237, 0.244 and 0.249 s and last 972,
1,570 and 1,341 ms; ready at 1.28, 1.59 and 1.81 s; first draw 1.84 s.
Their only traced children are two `ShaderModuleD3D12::Compile` each
(0.1 to 0.5 ms) and `DawnCachingInterface::CacheHit`
(`out/tr2/pipe11b.txt`).

**Loads** (`hold11b.ps1`, n 5, cells alternated and rotated per round,
fresh profile per round, v1 = cold, v2 = the same profile's next load;
`full` in s; `pair11b.mjs`; `out/ab1`, `out/ab2`; one hold each, nothing
else running):

| cell | v1 median | v2 median | device v2 |
|---|---|---|---|
| A_4 auto, after (na) | 5.38 | 1.82 | 0.21 |
| A_4 auto, before (sa) | 5.68 | 2.13 | 0.50 |
| A_4 `gfb=gl`, after (ng) | 13.80 | 1.36 | |
| A_4 `gfb=gl`, before (sg) | 13.54 | 1.36 | |
| daily auto, after (nda) | 5.61 | 1.91 | 0.21 |
| daily auto, before (sda) | 5.84 | 2.20 | 0.52 |
| daily `gfb=gl`, after (ndg) | 13.93 | 1.39 | |
| A_4 no key, after / before (n0 / s0) | 13.52 / 14.11 | 1.37 / 1.38 | |
| daily no key, after / before (nd0 / sd0) | 13.70 / 13.19 | 1.43 / 1.38 | |

| pair (paired by round) | v1 mean (range) | v2 mean (range) |
|---|---|---|
| A_4 auto after - before | -0.26 (-0.37 to -0.19) | -0.30 (-0.35 to -0.27) |
| daily auto after - before | -0.42 (-1.12 to -0.21) | -0.31 (-0.36 to -0.24) |
| A_4 auto - gl, after | -8.49 | **+0.46 (0.37 to 0.56)** |
| daily auto - gl, after | -8.39 | **+0.50 (0.45 to 0.53)** |
| A_4 `gfb=gl` after - before | +0.54 (0.26 to 0.88) | 0.00 (-0.04 to 0.06) |
| A_4 no key after - before | -0.70 (-1.64 to -0.21) | -0.01 (-0.11 to 0.07) |
| daily no key after - before | +0.30 (-0.86 to 1.23) | +0.06 (-0.03 to 0.14) |

- Auto got faster on both visits: -0.30 s returning, -0.26 to -0.42 s
  cold. The cold load did not get later.
- **Target not met:** the returning load under auto is still 0.46 to
  0.50 s later than gl's (5 of 5 on both links).
- Cold gl loads (13 to 14 s) swing by about 0.5 s with the sign
  flipping between runs (A_4 `gfb=gl` +0.54 in ab1, A_4 no key -0.70 in
  ab2). The new code does nothing under gl or without a key. n 5 does
  not resolve a cold-load change below about 0.5 s there.
- The no-key daily's returning load read +0.06 s (4 of 5 later); A_4's
  read -0.01. Without a key the only change is the loader's 2.4 KB and
  one early-returning call. Not resolved: it needs a longer paired run
  of the no-key daily, before against after.

### 2. The unreached scenes (gl against auto, build 538ce969b)

`run11b.ps1` (s11a's `same11.mjs` + `diff11.mjs`; `out/scenes_1`,
`out/scenes_2`). Each picture is 3,840,000 px. The physics hashes of gl
and au match in every pair (D_1 0ea3e2ee, L f97b469f, the daily
47e9c2f3). Crops are `<name>_glau_crop<k>.png` in the run's folder
(gl | au | amplified diff), viewed as contact sheets (`sheetA/B/C.png`).

| scene | link | beyond 2 | within 2 | max | crops viewed |
|---|---|---|---|---|---|
| fog, D_1 | `?1&tlk=border&xp=fog` | 2 | 99.9999% | 3 | fogD_1 crop0-1 |
| fog, L | `?3.FCBQ1H6L4-6NPbeg8HHN09w&xp=fog` | 4 | 99.9999% | 3 | fogL crop0-2 |
| fog, daily | `?daily=1&xp=fog` | 2 | 99.9999% | 3 | fogdy crop0-1 |
| wave ripple t 0.35, D_1 | `?1&tlk=border` | 2 | 99.9999% | 4 | ripwD_1 crop0-1 |
| wave ripple, L | `?3.FCBQ1H6L4-6NPbeg8HHN09w` | 0 | 100% | 2 | none |
| wave ripple, daily | `?daily=1` | 11 | 99.9997% | 4 | ripwdy crop0-2 |
| glint ripple t 0.35, D_1 | | 2 | 99.9999% | 4 | ripgD_1 crop0-1 |
| glint ripple, L | | 0 | 100% | 2 | none |
| glint ripple, daily | | 15 | 99.9996% | 4 | ripgdy crop0-3 |
| pluck under the wave ripple, D_1 | | 2 | 99.9999% | 4 | plkD_1 crop0-1 |
| pluck under the wave ripple, L | | 3 | 99.9999% | 3 | plkL crop0-1 |
| pluck under the wave ripple, daily | | 6 | 99.9998% | 4 | plkdy crop0-2 |
| plkg: pluck under the glint ripple, A_4 | `?4.FGH1HtvQeDjm6e4BII` | 22 | 99.9994% | 14 | plkg crop0-3 |
| plkn: pluck, no ripple, A_4 | | 3 | 99.9999% | 3 | plkn crop0-1 |
| rev: reveal pinned at 0.5, daily | `?daily=1` | 0 | 100% | 2 | none |
| panel open, A_4 | | REFUSED | | | panA_4 crop0-3 |
| panel open, daily | | 0 | 100% | 2 | none |
| resize 900x700, A_4 | | not run | | | |

Scenes 2 (`out/scenes_2`, sheet `sheetD.png`): plkg's 22 are single
pixels inside the pluck's blur (the pinned pluck phase: gl 0.1609, WebGPU
0.1611). **panA_4 compared gl with gl:** its au load came up on WebGL,
"remembered: slow first picture (20.1 s)", so diff11 refused the pair
(its crops: the panel's scrollbar thumb sits elsewhere, the panel's
backend line being longer). Observed: an earlier au load on that fresh
profile drew its first WebGPU picture at 20.1 s, past `SLOW_MS` 15 s
(the first au loads of new variants took 93 to 154 s here, as in
scenes 1), and wrote the record; the load after panA_4 (pandaily) was
on WebGPU again. Which load wrote it, and why the record no longer held
one load later (`RETRY_MS` is 7 days), was not traced. **resize was not
run** (the 8 min budget ran out). The chain's first scenes 2 call
failed on an unquoted `-Only` list (mine) and was re-run after loss.

- What differs: single pixels in the paper's texture, along ribbon and
  crossing-shadow edges, and inside the pluck's blur. The picture is
  the same. The pinned pluck phase differs a little between backends
  (D_1: gl 0.1616, WebGPU 0.1588).
- The first au load of a new program variant took 97 to 136 s (all of
  fog3, and ripwD_1), against about 42 s for gl and for later au loads.
  Inferred, not traced: cold compiles of the variant's pipelines.
- `same11.mjs` prints `errs 1` on every au load: that is the adapter's
  `console.info` line (it counts every console line naming K1805),
  present on master too. No page error, no lost device.

### 3. Checks

- **No key, 0 px** (`nokey11b.ps1 -Old a77cf4561 -New 538ce969b`,
  `out/nokey`): A_4, D_1, L and the daily are 0 px, max 0, the physics
  hashes equal (a9cff973, 0ea3e2ee, f97b469f, 47e9c2f3). Sheet viewed:
  `out/nokey/sheet_nokey.png`.
- **Fallbacks** (s11a's `fb11.ps1 -Part faults -Rounds 1`,
  `s11a/out/fb11b`; A_4 `&snd=none`, n 1, so the column against gl is
  within cold gl's ±0.5 s noise except for the timeouts and wgsl; gl's
  own load 13.29 s, its next 1.34 s):

  | fault (gfw=) | full (r1) | vs gl | fell back at | next load |
  |---|---|---|---|---|
  | none (auto) | 5.52 s | -7.77 | - | wgpu, 1.85 s (device 0.19 s) |
  | noad: no adapter | 14.62 | +1.33 | 0.57 s | gl "remembered: no WebGPU adapter", 1.36 s |
  | soft: fallback adapter | 13.93 | +0.64 | 0.42 | gl remembered, 1.36 |
  | fxc: no f16, no subgroups | 14.27 | +0.98 | 0.43 | gl remembered, 1.36 |
  | limit: UBO 16384 | 13.67 | +0.38 | 0.52 | gl remembered, 1.34 |
  | fmt: rgba16float canvas | 13.86 | +0.57 | 0.53 | gl remembered, 1.36 |
  | ctx: no webgpu canvas context | 12.92 | -0.37 | 0.54 | gl remembered, 1.40 |
  | wgsl: WGSL parse error | 15.09 | +1.80 | 0.59 | gl remembered, 1.34 |
  | pipe: pipeline error | 14.28 | +0.99 | 0.80 | gl remembered, 1.34 |
  | hang: requestAdapter never | 17.61 | +4.32 | 5.31 (5 s timeout) | gl remembered, 1.47 |
  | devhang: requestDevice never | 17.43 | +4.14 | 5.43 (5 s timeout) | gl remembered, 1.38 |

  All 24 loads drew gf (passes 15 to 31), no page errors, no lost
  context or device, `fallback` empty; each fault wrote its record and
  the next load went straight to gl. The fallbacks came at 0.42 to
  0.80 s, against s11a's 0.75 to 1.18 s (observed; not traced: the
  early ask is off under a `gfw=` fault). wgsl's reason holds
  newlines, so fb11's `loads.txt` row breaks across lines (its numbers
  are from `wgsl_r1.json`); a kit display bug only. Contact sheet
  viewed: `s11a/out/fb11b/faults_sheet.png`, every picture a normal
  maze. au_r1 is shot about 8 s earlier in its load than the others
  and shows another paint phase (a pink pulse on the start loop;
  crop viewed: `fb11b/start_gl_au.png`); these are live loads, not a
  same-state comparison.
- **Device loss** (`fb11.ps1 -Part loss`, `s11a/out/loss11b`, the
  daily `&gfb=auto&snd=none`):

  | case | round 1 | round 2 | checks | record / next load |
  |---|---|---|---|---|
  | destroy | wgpu again in 240 ms | gl in 18.2 s | 15/15 | "device lost (destroyed: ...)"; next load gl remembered, 12.51 s |
  | uncaptured | wgpu again in 221 ms | gl in 17.6 s | 15/15 | "uncaptured error: Entry point ..."; next load gl remembered, 12.44 s |

  Walk and attempt kept, a move worked after each round, the loop never
  suspended, no page errors. Mid-reveal device loss (lossrv_device):
  destroyed at 5.42 s, the new device's first draw +405 ms, still wgpu,
  8 of 8 jobs ready, 0 misses (s11a: +525 ms). Mid-reveal WebGL loss
  (lossrv_webgl): lost at 5.36 s, then "Execution context was
  destroyed": the designed one reload (K1550), as in s11a and s9d.
  Shots viewed: `s11a/out/loss11b/loss_sheet.png` (before, after each
  round, end): the maze and the walked path every time.
- **tsc, `npm test`, `npm run build`** on the code of 5b69050b7 (no src
  change since): tsc clean; 291 files passed (2 skipped), 3,578 tests
  passed (9 skipped); the build exit 0.
- **A rule broken:** `npm test` and the build ran from 08:03:41 to
  08:07:07, while scenes_1's batches (fog3, ripw3) held the perf lock.
  Those batches are pixel checks with pinned clocks, every picture
  stayed within 2 levels and no device was lost, and none of their load
  times is reported as a timing. They were not re-shot.

### What is left

- **The returning load under auto, +0.46 to +0.50 s against gl.** What
  remains is the driver's pipeline creation: one pass pipeline alone
  takes 0.74 s on a returning browser, the three together 1.48 s, with
  Dawn's shader cache hitting. No ordering of the JS removes it. Ways
  on, none tried: draw the first picture with a smaller program
  (WebGL's quick tier has no WebGPU twin), so the first draw waits on a
  cheaper pipeline; or find out why a returning browser pays the PSO
  again (whether Chrome keeps D3D12 pipeline caches at all). Or Levi
  decides that the cold load (5.4 s against 13.8 s, what a new player
  gets) outweighs a returning player's 0.5 s.
- The slowest pass pipeline (ready at about 1.81 s) sets the first draw.
- The no-key daily's returning +0.06 s (see the loads above).
- The slow first au load of a new variant in `same11` (93 to 154 s),
  and the slow-first-picture record it can write (20.1 s, past
  `SLOW_MS` 15 s), which sent one probe load to WebGL; why the next load
  was on WebGPU again is untraced. Whether a real cold first visit can
  pass 15 s to its first WebGPU picture is the question for the switch.
- Not run: resize (900x700) gl against auto; panel on A_4 under WebGPU
  (refused, see above).
- Kit: `same11.mjs` counts the adapter's `console.info` as an error;
  fb11's loads.txt row breaks on a reason holding newlines.

### Next

Levi's call on the switch with the returning load as it is. If he
wants the gap closed first: a brief to try a small first-frame
pipeline under WebGPU (the trace kit is `cold11b.mjs TRACE=` +
`pipe11b.mjs`; `exp11b` times pipelines on a bare page).
