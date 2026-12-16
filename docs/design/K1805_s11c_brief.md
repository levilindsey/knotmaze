# K1805 s11c: the slow WebGPU loads, and the returning load's pipelines

State: s11b landed (its Handoff in `docs/design/K1805_s11b_brief.md`;
tools in `.claude/probes/K1805/s11a/` and `s11b/`). Two findings stand
between the port and Levi's go on the default. Both are diagnoses
first: read the primary records (traces, console, the stored record),
keep observed and inferred apart, test each inference.

Worktree `.claude/worktrees/k1805-s11c -b k1805-s11c origin/master`
(`npm ci` there).

1. **Slow first pictures under WebGPU.** Observed in s11b's scene
   runs: the first `gfb=auto` load of each new program variant took 93
   to 154 s in `same11`, and one fresh-profile A_4 load drew its first
   WebGPU picture at 20.1 s, wrote the "slow first picture" record and
   sent a later load to WebGL (which then did not hold one load on).
   Against that, s11a's and s11b's cold loads are 5.4 to 5.7 s in 20
   of 20. Find out what differs: which variants (probe keys? pinned
   clocks? the reveal, fog, ripple, panel variants a player really
   reaches?), whether other load on the machine was the cause (the
   s11b agent ran the test suite beside two batches), and whether a
   real player can reach a variant whose first compile takes tens of
   seconds, on load or mid-play (what does the page show meanwhile?).
   Reproduce each on a quiet machine under the perf lock. Then: why
   the record was written, and why it stopped applying a load later.
   Fix what is a bug; name what is a cost with its size.
2. **The returning load** is +0.46 to +0.50 s behind WebGL because the
   three pass pipelines take 1.0 to 1.6 s to create even when every
   shader compile is a cache hit. Find out what that time is
   (chrome://gpu and a `--enable-dawn-features` / tracing run:
   `disable_blob_cache`, the D3D12 pipeline blob cache, FXC against
   DXC, pipeline complexity) and whether a returning browser can skip
   it. If not: draw the first frame with the smallest pipeline that
   gives the same picture, or anything else the trace suggests.
   Target: returning load under auto not later than WebGL's (1.36 s);
   cold not later than 5.4 s; the picture unchanged.
3. **Left from s11b**: gl against auto on a window resize and on the
   panel open on A_4.
4. **Checks**: no-key 0 px on A_4, D_1, L, the daily; fallback and
   loss probes; cold and returning loads auto against gl, n 5
   alternated; tsc, `npm test`, `npm run build` (never beside a
   lock-held batch).
5. Report: for 1 and 2 the cause with its evidence, or exactly what
   is still unknown; tables; `Ledger items`; handle fields.

Rules: those of the s7 brief; perf-lock holds under 25 min; do not
touch the phone; do not change the default. Stop when done or at 2 h
wall clock (`Get-Date` now and at each milestone); then commit, append
a `## Handoff` here and report.

## Handoff

(s11c agent, 2026-12-15 08:58 to 10:40 PT; branch `k1805-s11c`; tools in `.claude/probes/K1805/s11c/`
(outputs in its `out/`, untracked).)

### 1. Slow first pictures under WebGPU: a probe sequence, and a bug in the record

Observed (`out/v1o`, `out/v1n`: `rev=daily=1`, REVPIN 0.5, gl then au on one fresh profile; `cpu.txt` samples the
Chrome processes' CPU every 2 s): after a cold WebGL page closes, Chrome's GPU process keeps about one core busy for
20 to 86 s (v1n: 09:24:15 to about 09:25:13, the gl page closed at 09:24:09). The next page's navigation waits for
it: rev_au's `load` phase came at 67.77 s (v1o) and 63.92 s (v1n) after its newPage. WebGPU's own time, from its
GfWg start to its first composite, was 5.06 s (v1o) and 4.76 s (v1n): a normal cold load. s11b's 93 to 154 s
"first auto loads" and the 20.1 s fresh-profile picture are this wait: same11 shoots gl, then au, on one profile.
No variant (reveal, fog, ripple, panel, pinned clocks, probe keys) is slow itself: cold 4.9 to 5.1 s, returning
about 1.9 s (`out/fog1`, `out/rev2`, `out/pan2`).

The bug: `gf_app.ts` passed the time since NAVIGATION to the slow check, so the wait wrote the record (v1o: recAfter
"slow first picture (73.0 s)") and every auto load for 7 days drew WebGL. s11b's 69.8 s record is that. It "stopped
applying a load later" because the kit's `localStorage.clear()` on daily links erased it (a probe artifact; a
player's record would have held 7 days).

Fix (4639f7eaf): `gfWgPictured(presentedAt - wg.stats.startAt)`, WebGPU's own time; test in
`test/render/gf_backend.test.ts`. Paired check on one link (v1o old against v1n new): old writes the false record
(73.0 s), new writes none (4.76 s own time). Cost: one subtraction.

Can a player reach the wait? Inferred: yes, when a cold WebGL tab of the app closes and an auto tab opens within
about a minute (the GPU process finishes the closed page's FXC work first; K1738: it is never terminated). Only
probes and players switching keys do that today; after a default switch, only a player the record sent to WebGL.
The picture then waits for the GPU process; the cost is WebGL's (K1468/K1738), not WebGPU's, and the fix keeps it
from writing a record.

### 2. The returning load's pipelines: the driver's compile, which the sandbox keeps from caching

exp11c (`exp11c.html` + `.mjs` + `.ps1`: the build's pass WGSL a, b, c (A_4's reveal-route set), created in one
page, `m=par` all at once or `m=seq` one after another; a fresh profile per tag, its first launch cold, the later
ones a returning browser; `out/exp/x0..x4.txt`), ms per pipeline a / b / c:

| run | cold (par) | returning par | returning seq |
|---|---|---|---|
| x0 baseline | 2768 / 3325 / 4479 (all 4594) | 875 / 1176 / 1408 (1529); 873 / 1190 / 1376 | 762 / 1008 / 1152 (3029) |
| x1 `--disable-gpu-sandbox` | 2768 / 3489 / 4592 | 14.9 / 13.3 / 13.8 (all 239) | 6.4 / 5.8 / 7.2 |
| x2 `disable_blob_cache` | 2722 / 3336 / 4533 | 2702 / 3333 / 4550 | |
| x3 FXC (`--disable-dawn-features=use_dxc`) | 54366 / 59223 / 39660 | 976 / 2362 / 1690 | 869 / 2176 / 1470 |
| x4 same browser, 2nd page | 2662 / 3287 / 4411 | new browser 883 / 1173 / 1361; same browser 874 / 1181 / 1382 | |

A one-line fragment shader: 9.9 to 10.2 ms. Observed: Dawn's blob cache works (x2: without it a returning load pays
the whole cold time again), and what is left, 0.9 to 1.4 s, goes to about 15 ms without the GPU sandbox. The AMD
driver's own D3D12 cache (`%LOCALAPPDATA%\AMD\DxcCache`, `.parc` archives) was written only during x1's unsandboxed
cold launch (two archives modified at 09:31:17-18); no sandboxed run wrote it. s11b's trace: InitializeImpl 971 /
1569 / 1340 ms with thread time equal to wall, shader compiles 0.2-0.5 ms (cache hits).

Inferred (strongly supported, not traced inside the driver): the 1 s is the AMD driver compiling DXIL to ISA in
CreateGraphicsPipelineState, which Dawn's cached blob does not skip on this driver, and the driver's persistent
cache is out of the sandboxed GPU process's reach. A player cannot skip it: the sandbox is always on and a reload in
the same browser pays it too (x4). FXC is far worse cold and no better returning; parallel beats sequential (1.5 s
against 3.0 s), so the work spreads across threads.

The page already asks for the pass pipelines at device time (s11b `ab1` na_r1_v2: device 189 ms, pass jobs asked
188 ms, ready 1217 / 1512 / 1724 ms, first composite 1778 ms), so issuing earlier gains nothing. Not done this stage:
a first frame from a cheaper program that gives the same picture (the quick tier, K1456 S22, is another look), or a
WGSL shape the driver compiles faster. Both levers, with exp11c as the bench, go to the ledger.

### 3. Resize and the panel on A_4

same11c on build 80857b320, gl (`&gfb=gl`) then au (`&gfb=auto`, WebGPU) on one profile, same frozen state (hash
a9cff973, sim 40.0167, bit-equal views), diffed with s11a's `diff11.mjs`:

- Panel open on A_4 (`PANEL=1`, `out/panc`): 3,840,000 px, 141,343 at 1-2 levels, 1 beyond 2 (max 3), 100.0000%
  within 2 levels (plan 4.4: 99.99%). Viewed `panA_4_au.png`, `panA_4_glau_diff.png` (dither spread evenly over
  the paper, the panel's area identical) and `panA_4_glau_crop0.png` (the worst bin, 640,416).
- Resize to 900x700 on A_4 (`RESIZE=900x700 REPIN=1`, `out/rszc2`; both canvases 1800x1400, bit-equal views):
  2,520,000 px, 121,975 at 1-2 levels, 0 beyond 2 (max 2), 100.0000% within 2 levels; both backdrops paper. Viewed
  `rszA_4_gl.png`, `rszA_4_au.png`, `rszA_4_glau_diff.png` (dither spread evenly, the markers identical) and
  `rszA_4_glau_rect.png` (`CROP=220,40,620,340`, the start corner gl | au | diff x16: one look).
  The first run (`out/rszc`, inside `checks11c.ps1`) is void: its gl shot had no paper. Cause (read from the code,
  then tested by the rerun): `__knotPinClocks` replaces the backdrop layer's tick (`L.tick = () => false`), and
  `resize()` (`background.ts` 361) only marks the layer dirty for tick to redraw, so a pinned page's resized
  backdrop stays empty until something redraws it. WebGPU's backdrop draws through gf's own bg pass and was whole.
  same11c's `REPIN=1` pins again after the resize (the pin calls `L.renderTexture()`), and both shots then had
  paper. A probe artifact, not the app's: a live page's tick redraws it. Any kit that pins and then resizes needs
  the re-pin.

### 4. Checks

All under `checks11c.ps1` (each part its own perf-lock hold), build 80857b320 (the fix) against 538ce969b (src =
master).

- No key, Old against New (s11b `nokey11b.ps1`, `s11b/out/nokeyc`): A_4, D_1, L and the daily all 0 px (max 0;
  the PNGs are byte-identical in size). Viewed `n/A_4_gl.png`, `n/D_1_gl.png`, `n/L_gl.png`, `n/daily_gl.png`.
- Loads (s11b `hold11b.ps1 -Second -WaitRv`, `s11b/out/abc/loads.txt`, 10:02-10:13, cells alternated each round,
  n 5; v1 = cold (fresh profile), v2 = the same browser profile's returning visit; under about one core of other
  load, the Paseo node process): seconds to the full picture, medians.

  | cell | cold | returning |
  |---|---|---|
  | na: New A_4 auto | 5.26 | 1.82 |
  | oa: Old A_4 auto | 5.43 | 1.82 |
  | ng: New A_4 gl | 13.14 | 1.35 |
  | nda: New daily auto | 5.37 | 1.79 |
  | ndg: New daily gl | 13.59 | 1.30 |

  Paired (s11b `pair11b.mjs`): na-ng cold -8.23 s mean (-9.26 to -7.24), returning +0.43 (+0.34 to +0.50);
  nda-ndg cold -8.09 (-8.35 to -7.60), returning +0.48 (+0.47 to +0.51); na-oa (the fix against before) cold
  -0.13 (-0.24 to -0.05), returning -0.01 (-0.07 to +0.02). All 50 loads drew the backend their key asked for,
  wrote no record and lost no context. Cold auto meets the 5.4 s target on A_4 (max 5.38) and on the daily
  except one 5.42; returning auto stays 0.43 to 0.48 s behind WebGL (section 2).
- Faults (s11a `fb11.ps1 -Part faults`, `s11a/out/fbc`, A_4 `&gfb=auto`): gl and au wrote no record (au 5.26 s on
  wgpu); noad, soft, fxc, limit, fmt, hang, devhang, ctx, wgsl and pipe each fell back to WebGL (at 0.42 to 1.00 s;
  hang and devhang at their 5 s timeouts, 5.39 / 5.55 s), wrote its record, and the next load went straight to gl
  "remembered" (1.32 to 1.44 s). No flash, no card, no lost context. wgsl's row is blank in `loads.txt` (its reason
  holds newlines, s11b's kit display bug); `wgsl_r1.json`: full 15.89 s, fell back at 0.79 s, gl.
- Loss (s11a `fb11.ps1 -Part loss`, `s11a/out/fblc`, the daily `&gfb=auto&snd=none`): destroy 15/15 (round 1 wgpu
  again in 265 ms, round 2 gl in 18.3 s; record "device lost (destroyed: ...)"; next load gl remembered, 13.00 s),
  uncaptured 15/15 (240 ms; 19.3 s; next load gl, 13.07 s). Walk and attempt kept, a move worked after each round,
  the loop never suspended, no page errors. Mid-reveal WebGL loss (lossrv_webgl): lost at 5.27 s, then "Execution
  context was destroyed": the designed one reload (K1550), as in s9d, s11a and s11b; this run's record also has
  four "PixiJS Error: Could not retrieve shader source (WebGL context may be lost)" and two "Could not initialize
  shader" console errors before the navigation (s11a's and s11b's records hold only the navigation). n 1: not
  rerun this stage.
- Mid-reveal device loss (lossrv_device, `s11a/out/fblc`) fell back to WebGL ("falling back to WebGL: device lost
  (destroyed...)", the record written) where s11a's and s11b's runs logged "lost after the first picture (1)" and
  drew WebGPU again on a new device. Not the fix. Paired reruns (s9d `lossrv9d.ps1`, the daily `&gfb=auto&snd=none`):
  - `s9d/out/lossrvc` (m = Old, s = New, 3 rounds): Old 3/3 new device (first draw +493 to +556 ms, 8/8 jobs
    ready), New 3/3 fell back (gl within 7 ms of the destroy).
  - `s9d/out/lossrvd` (slots swapped: m = New, s = Old, 2 rounds): round 1 BOTH builds fell back, round 2 BOTH drew
    on a new device (+465 / +519 ms).
  Over all 11 runs: New 5 gl / 1 wgpu, Old 1 gl / 4 wgpu (one-sided Fisher p about 0.07). The built chunks differ
  only by the one subtraction (`gf_app-*.js`: `I(At)` against `I(At-l.stats.startAt)`, 16 bytes; every other chunk
  equal or renamed), and `wgDrew = true` precedes that call. Observed in every run: the probe destroys the device
  2 ms after WebGPU's first draw (`before.draws` 1). Inferred, not traced: that is one composite before gf's
  presented mark (`stats.composites > compositesAtSwitch + 1` sets `wgDrew`), so the outcome is a race between
  Dawn's lost promise and the next frame. The poll after the destroy returned in 7 ms on every fallback and in
  57 ms on every recovery. Both outcomes are the designed policy (a loss before the first picture demotes; one
  after it gets one new device). The probe tests whichever side it lands on; to test the after-picture path it
  must wait for the presented mark before it destroys.
- Suite: `npx tsc --noEmit -p .` clean; `npm test` 291 files / 3579 tests passed (9 skipped); `npm run build`
  clean (10:32-10:35, no lock held).

### What is left

- The returning load's pass pipelines (section 2): 0.9-1.4 s each, the AMD driver's compile, which the sandbox
  keeps from its cache. Levers: a first frame from a cheaper program with the same picture, or a WGSL shape the
  driver compiles faster; exp11c is the bench. Returning auto stays 0.43-0.48 s behind WebGL until one lands.
- The GPU process's busy minute after a cold WebGL page closes (section 1) is WebGL's cost (K1468/K1738); the fix
  only keeps it from writing WebGPU's record.
- Probe lore: `__knotPinClocks` and a later resize leave WebGL's backdrop empty; a kit re-pins after a resize
  (`same11c.mjs` REPIN=1).
- lossrv9d's device case races the first-picture boundary (above): give it a wait for gf's presented mark, or
  have it report which side it hit, so it tests what it names.
- The four PixiJS shader errors in the mid-reveal WebGL loss record (n 1): rerun lossrv_webgl to see whether they
  repeat, and whether they come from the restore or from shaders compiled during the loss.
