# K1805 s5: the sameness kit (WebGPU against WebGL)

Levi, 2026-12-11: "Port the renderer to WebGPU ... Proceed asap now."
Worktree `.claude/worktrees/k1805-s5 -b k1805-s5 origin/master`
(`npm ci` there). Plan sections 4 and 7 (s5).

Scope, as section 7 says: `scripts/gf_same/` (new) plus a probe hook
if one is missing. Freeze A_4, D_1, L and the daily (a fixed day number)
at rest and in one frozen drag pose; capture gf's packed target raw and
the final canvas on both backends; compare integer lanes exactly, float
lanes as max absolute difference and a histogram, the final RGBA8
against section 4.4's bar (integer lanes exact; within 2 levels at
99.99% of pixels; every pixel beyond that listed with its position and
cut as a crop for Levi); a summary and diff crops; and create every
table entry's pipeline on the real device, reading
`getCompilationInfo`. Until s2 lands, build and run against s2's
branch tip (a detached copy in your worktree); say which commit.

Land-ready: one command runs it and reports on s2's first set; view the
crops yourself and say plainly what differs. Test links: A_4
`?4.FGH1HtvQeDjm6e4BII`, D_1 `?1&tlk=border`, L
`?3.FCBQ1H6L4-6NPbeg8HHN09w`, daily `?daily=1`.

Read the plan first: `docs/design/K1805_webgpu_port.md` (sections named
below), then this stage's paragraph in its section 7, which is the scope.
s2 (the first picture behind `gfb=wgpu`) is being built on branch
`k1805-s2` (worktree `.claude/worktrees/k1805-s2`): read from it with
`git show k1805-s2:<path>` / `git log k1805-s2`, never write there. The
spike's tools: `.claude/probes/K1456/s33/` on branch `k1456-s33` and the
copy under `.claude/probes/K1805/s1/kit/` in worktree
`.claude/worktrees/k1805` (untracked outputs: read and copy, change
nothing there).

## Rules

- PowerShell only. Commit WIP at every milestone; never push; never edit
  LEDGER.md. Probe tools tracked with `git add -f`, outputs untracked
  (never commit a copied `dxcompiler.dll`). Work only in your worktree.
- Timings and GPU measurements only under the perf lock
  (`scripts/perf_lock.ps1`), holds under 25 min; wait for a held lock
  inside one blocking command (other agents are measuring).
- Never use Chrome's `--virtual-time-budget`. Never terminate the gf
  compile worker mid-link. Never wake, unlock or send input to the phone.
  Delete only Chrome profiles your own kit created, by their exact names.
- Stop when land-ready or at 2 h wall clock (`Get-Date` now and at each
  milestone). Then commit, append a `## Handoff` here and report: what
  works, the numbers, what is untested, a `Ledger items` list and the
  handle fields.

## Handoff

2026-12-12 01:31, claude agent of session_01SUPGULDxvE5gKXozfaFaFG, branch
`k1805-s5`. Land-ready on s2's first set: one command runs it, and the
crops were viewed.

**The kit.** `pwsh scripts/gf_same/gf_same.ps1 -Ref <commit>` (default
`k1805-s2`) does the following.
- It checks the ref out as a detached worktree with its own
  node_modules (`kit/src-<sha>`) and builds it (`kit/build-<sha>`).
- It serves the build and captures every scene at rest and in the
  drag pose on each tag (`cap.mjs` + `hooks.js`).
- It compares the pairs (`cmp.mjs`):
  - integer lanes exactly, with the effect of each mismatch;
  - float lanes as max abs diff plus an ulp histogram;
  - out bytes;
  - the canvas against 4.4's bar, with clusters, `<scene>_<pose>_beyond.tsv`
    and crops.
- It runs the float64 field reference at the flagged pixels (`ref.mjs`).
- When the build holds s3's table, it makes every entry's pipeline on
  the device (`pipes.mjs`).

`-CompareOnly` re-runs the comparison and `-PipesOnly` runs only the
pipeline check. Outputs stay untracked under `.claude/probes/K1805/kit/`.

**Run.** s2 at `92a629cc6`. s2's tip `0911087e8` changed only a probe
script. s2 has since moved to `050d680d9`, which has not been run. The
run dir is `kit/run1-92a629cc6`, filled by three invocations:
- A_4, D_1, L with tags gl,wg,gl2,wg2;
- the daily with the same tags;
- A_4, D_1, L with tag gl3, for the tables.

The pipeline check ran on master `68c521575` (s3), in `kit/pipes-68c521575`.

**Numbers (observed), gl against wg:**

| scene | pose | cj.w | half.w | within 2 lv | beyond 2 | clustered | max lv |
|---|---|---|---|---|---|---|---|
| A_4 | rest | 158 | 10 | 99.9374% | 1381 | 851 | 236 |
| A_4 | drag | 92 | 10 | 99.9429% | 1252 | 847 | 236 |
| D_1 | rest | 102 | 11 | 99.9513% | 1022 | 191 | 119 |
| D_1 | drag | 85 | 4 | 99.9614% | 804 | 174 | 119 |
| L | rest | 1 | 17 | 99.9756% | 509 | 158 | 126 |
| L | drag | 0 | 4 | 99.9763% | 494 | 164 | 126 |
| daily | rest | 91 | 12 | 99.9718% | 591 | 177 | 126 |
| daily | drag | 48 | 1 | 99.9713% | 601 | 186 | 126 |

**Controls.**
- gl:gl2 and gl:gl3 are exact on every lane and on the canvas, for every
  scene and pose captured.
- wg:wg2 is exact for A_4, D_1 and the daily.
- L's wg2 load failed. Chrome logged "Failed to create WebGPU Context
  Provider" and there was no gf pass in 900 s. The cause is unknown.

Every WebGPU load compiled 9 modules (0 errors, 0 warnings) and made 8
pipelines (0 rejected).

**The bar (observed).**
1. Integer lanes: fail in every scene.
2. 99.99% within 2 levels: fail in every scene.
3. Field half: `ref.mjs` (GfEval float64 against ink and cov) passes
   at every judged pixel (0 fails in 8 scene-poses).
   - Caveat: GfEval is more than 0.01 from both backends at 20-50% of
     sampled inked pixels. The lane is always below f64 there, mostly
     at half.w kind 1, and both backends agree with each other to
     2.2e-4. Those pixels are reported as "void", not judged.
   - The colour half (paint_math + composite) is not wired.
4. Crops: I viewed the cluster crops of every scene and several
   isolated crops by eye.

Pipelines: all 26 entries of s3's table give a clean module (no
getCompilationInfo messages) and a pipeline. The device was AMD RDNA2
(D3D12) and each entry was paired with a kit stub. The per-entry ms in
`pipes.txt` were taken without the perf lock, so they are not
measurements.

**What differs (observed in the crops; causes marked inferred).**
- **Markers.** WebGPU draws the thread's end over the start marker and
  the finish flag:
  - A_4: a dark U-loop over the start disc and an arc over the flag;
  - D_1: a faint arc;
  - L and the daily: a grey crescent beside the start dot;
  - L: a mauve patch over the flag.

  WebGL draws the marker over the thread. These are all the large
  clusters. Inferred: s2's overlay canvas (`position:fixed`, prepended
  to body) stacks above Pixi's whole canvas. Pixi draws the markers
  after gf, so they end up under the field. s2's handoff (`06cc6dee9`)
  also reports "but for the markers".
- **Composite-only.** Some pixels have every packed lane identical but
  a different canvas: L drag (820,827) by 19 levels, A_4 rest
  (1870,1446) by 30. Inferred: the browser compositing the overlay
  differs from Pixi's blend.
- **Isolated pixels.** Most of them have one byte of o0 off by 1: ink
  differs by about 1e-5 to 1e-4 across a rounding boundary. The canvas
  then differs by 3-4 levels, about 3.5 times the byte step. I could
  not see them by eye.

  half.w kind 0/1 flips at ink about 0.5 and cj.w flips at M 0/1 are
  the same effect on an integer lane: a float compare at its threshold.
- **o0 by 178.** At A_4 rest (1165,205) and D_1 rest (1057,1391), o0
  differs by 178 where half.z (the look float) differs (-0.338 against
  0.787 at A_4). The canvas there is within 2 levels. Not investigated.

**For Levi (inferred).** Items 1 and 2 as written cannot hold between
two shader compilers without bit-exact floats:
- integer lanes packed from float compares flip at thresholds;
- one o0 byte step becomes 3-4 canvas levels.

Even with the markers fixed, within-2 stays at about 99.96-99.98%. The
decision is Levi's. Options:
- allow an integer-lane flip when its float input sits within epsilon
  of the threshold (the kit already lists each flip with its effect);
- count the composite's gain on one byte step as one level.

**Untested.**
- The colour half of item 3.
- L's wg2 control.
- s2's newer tip.
- Why GfEval misses the ink lane at the void pixels.
- The table's pipelines in s2's real pairing (s2 does not import the
  table yet).

**Next.**
1. After s2 fixes the marker layering, run `gf_same.ps1 -Ref k1805-s2`
   again.
2. Find the void cause: compare GfEval's ink with gf_glsl.ts's half.x
   for kind 1.
3. Wire the colour half.
4. Get Levi's call on items 1-2.

**Commits.** `cc44dc01a`, `395bea513`, `686e697bc`, `5894ca53a`,
`23c91f137` and this handoff. The kit's detached worktrees
`kit/src-92a629cc6` and `kit/src-68c521575` stay for re-runs; remove them
with `git worktree remove`.

## Handoff s5b

Ran 01:32 to 03:03 (Claude agent, session_01SUPGULDxvE5gKXozfaFaFG) on
branch `k1805-s5b` in worktree `.claude/worktrees/k1805-s5`, against run1's
captures (`.claude/probes/K1805/kit/run1-92a629cc6`, build `92a629cc6`).
Everything below is observed unless it says inferred. Probe tools are in
`.claude/probes/K1805/s5b/`, and its `task.md` has the full log.

**1. The look lane at A_4 rest and D_1 rest.**
- o0's byte 3 is lkE, the border look's edge fade, measured from the
  pixel's chosen label: 0.7 ss(.62, .85, |p - lkFt| / uH). It is written,
  not left uninitialised.
- The difference of 178 is a label decision at eval.ts:775's cover test
  `pd[j] < h`, where the second piece sits at |d - h| of about 4e-7 world
  (A_4 (1165,205)) and 8e-7 (D_1 (1057,1391)), about 1e-4 aa.
- Neither backend is always right. f64 picks GL's label at A_4
  (1165,205), A_4 (809,359) and D_1 (1334,1410), and WebGPU's at D_1
  (1057,1391) and A_4 (1610,249).
- Each backend is deterministic (gl = gl2 = gl3, wg = wg2).
- On screen, lkE only scales the highlight (hh.a cov (1 - lkE)), and o2
  is 0 at these pixels, so the canvas is equal there (74,73,74 on both at
  A_4).
- The same flip also moves o1 (label colour) and oSh (shadow gap), and
  those reach the screen as one isolated pixel at a thread edge. At D_1
  rest (1334,1410), GL shows 18,20,26 and WebGPU 14,15,22.
- Inferred: f32 noise of d at world coordinates near 10 (ulp about 1e-6).
- Tools: `pix.mjs`, `canvasat.mjs`.

**2. The f64 reference's void.**
- Cause: eval.ts (GfEval) mirrors form B's band,
  1 - ss(W - aa, W + aa, D). The drawn program is the look form, whose
  lookForm sites (gf_look.ts) rewrite band, band2 and the vertex cap to
  1 - ss(W - max(3 aa, 0.02 h), W, D). The reference therefore missed
  every border's inner edge by up to a pixel.
- Fix: ref.mjs applies the same rewrite to eval.ts's four sites before
  bundling. Each site must match exactly once; `LOOKBAND=0` gives the old
  reference.
- Result on run1: 0 void on all eight scene/poses (was 20-50%), with
  sanity p99 about 1e-4 on both backends.
- One FAIL remains, unexplained: A_4 drag (1425,793), canvas beyond 2,
  f64 .506456, GL .506359, WebGPU .520715.

**3. Isolated flips, and a selectable bar.**
- `scripts/gf_same/margin.mjs` gives each integer-lane mismatch its
  deciding float's distance from its threshold. Output:
  `s5b/margin1/margin.tsv`, 646 mismatches (577 cj.w, 69 half.w).
- cj.w flips are vtx ties near 1e-15 world. half.w flips are |pd - h|
  ties near 1e-6.
- EPS = 1e-3 world (about 0.04 px) covers 645 of the 646. The exception
  is L rest cj.w (957,1362) at 1.30e-2: an ill-conditioned vtx pair
  (det 1.6e-3). There f64 agrees with GL, and the out bytes and canvas are
  identical.
- `cmp.mjs` now takes `BAR=eps`. It forgives flips within EPS, masks the
  markers, and classes the remaining beyond-2 pixels (flip, tie,
  composite, byte1, out>1) into `<scene>_<pose>_eps_beyond.tsv` under
  `cmp_gl_wg_eps/`.
- Strict stays the default, and its output is unchanged. Command:

```
$env:BAR = "eps"; $env:EPS = "1e-3"; $env:MARGIN = "<abs path>\.claude\probes\K1805\s5b\margin1\margin.tsv"
$env:MASKS = '{"A_4":[[503,83,564,161],[1842,1481,1888,1516]],"D_1":[[486,103,519,148],[1859,1487,1898,1516]],"L":[[481,112,505,141],[1893,1462,1917,1490]],"daily":[[486,112,516,148]]}'
node scripts/gf_same/cmp.mjs .claude/probes/K1805/kit/run1-92a629cc6 gl:wg
```

The masks are the strict run's marker clusters plus 8 px.

Strict bar (run1, gl against wg; FAIL on all eight):

| Scene/pose | cj.w | half.w | Beyond 2 | Within 2 |
|---|---|---|---|---|
| A_4 rest | 158 | 10 | 1381 | 99.9374% |
| A_4 drag | 92 | 10 | 1252 | 99.9429% |
| D_1 rest | 102 | 11 | 1022 | 99.9513% |
| D_1 drag | 85 | 4 | 804 | 99.9614% |
| L rest | 1 | 17 | 509 | 99.9756% |
| L drag | 0 | 4 | 494 | 99.9763% |
| daily rest | 91 | 12 | 591 | 99.9718% |
| daily drag | 48 | 1 | 601 | 99.9713% |

The largest strict clusters are the markers; at A_4 rest the start
marker's cluster is 636 px, max 236 levels.

Eps bar (EPS 1e-3, markers masked):

| Scene/pose | Integer lanes | Beyond 2 (classes) | Within 2 | Clusters | Canvas |
|---|---|---|---|---|---|
| A_4 rest | PASS | 526 (byte1 486, tie 40) | 99.9761% | one pair (873,451), max 4 | FAIL |
| A_4 drag | PASS | 403 (byte1 374, tie 28, out>1 1) | 99.9816% | one pair (1877,845), max 4 | FAIL |
| D_1 rest | PASS | 838 (byte1 782, tie 56) | 99.9600% | 7 byte1 pairs, max 3-4 | FAIL |
| D_1 drag | PASS | 627 (byte1 578, tie 49) | 99.9698% | none | FAIL |
| L rest | FAIL (1 px, 957,1362) | 351 (tie 351) | 99.9832% | none | FAIL |
| L drag | PASS | 335 (tie 335) | 99.9839% | 3 px (587,151) max 4; 2 px (819,827) max 19 | FAIL |
| daily rest | PASS | 410 (tie 410) | 99.9804% | none | FAIL |
| daily drag | PASS | 422 (tie 422) | 99.9798% | 5 px (887,518) max 11; 2 px (898,476) max 14; 2 px (1468,713) max 27 | FAIL |

What still fails, by class (nothing else counts):
- **tie** (all of L and daily; 28-56 px on A_4 and D_1). An unlabelled
  fringe pixel takes its nearest labelled neighbour within 5x5
  (gf_look.ts), the first one found in texture-row order. GL's targets
  run bottom-up and WebGPU's top-down, so at a tie the two backends take
  neighbours from opposite screen edges.
  - `classt.mjs` shows the canvas gl - wg sign follows label(bottom-first)
    - label(top-first) in 547 of 547 channels (L rest) and 684 of 684
    (daily drag).
  - At L rest, 352 beyond-2 fringe pixels are split ties against 12 that
    are not.
  - Fix, on the app side in s2: break the tie in screen order, or by label
    value, the same way on both backends.
- **byte1** (A_4 and D_1, 374-782 px). One o0 byte step (border ink)
  times the border look's gain, a = clamp((min(ink/m, 1) - 0.36) 3.5, 0,
  1) m, makes 3-4 canvas levels. These are mostly labelled pixels on the
  anti-aliased edges of the dark outline strokes.
  - Levi's call: count one byte step as one level, or widen bar 2 for the
    border look.
- **Markers** (masked in the eps bar). WebGPU draws thread strokes, shadow
  arcs or a grey crescent over the start and finish markers, and GL keeps
  the markers on top. This is s2's layering.

Crops, all viewed by me:
- Strict crops: `kit/run1-92a629cc6/cmp_gl_wg/crops/` (`*_cluster_*`).
- Eps crops: `kit/run1-92a629cc6/cmp_gl_wg_eps/crops/*_eps_cluster_*`
  (14 files).
- Outside the marker crops, the GL and WebGPU panels cannot be told
  apart by eye.
  - byte1 pairs sit on the outline strokes' anti-aliased edges.
  - Tie clusters sit where two differently coloured threads, or a thread
    and its shadow band, meet at the tip of a white or background sliver.

**4. L's second WebGPU load ("Failed to create WebGPU Context Provider").**
- Run1's record (`kit/run1-92a629cc6/cap.log`):
  - cap.mjs used one Chrome and one profile, with a new page per load,
    unlocked.
  - The failing page was the run's 6th WebGPU page (L wg2). Its "Failed
    to create WebGPU Context Provider" warning came at 1484 s, about
    116 s after the page opened.
  - For 900 s after that, neither a gf pass nor `__knotGfWg.fail`
    appeared. That cap.mjs predates `686e697bc`, so the timeout ended the
    run instead of recording the page state.
- Windows logged no Display, dxgkrnl or TDR event between 00:23 and
  01:07.
- App code at `92a629cc6` (gf_wgpu.ts 85-110): `start()` fails on a null
  adapter, a missing feature or a rejected request, and `fail` sets
  `__knotGfWg.fail`. A request that settled would have ended the wait.
  - Inferred: `requestAdapter` or `requestDevice` never settled, and the
    app sets no timeout on either.
- Reproduction 1, wgload1 (`s5b/wgload.ps1`, under the perf lock, 02:22-02:24, build `92a629cc6`, link L):
  - Fresh: three loads, each in a new browser and profile.
  - Same: four loads in one browser.
  - Results: 14 of 14 navigations ok on backend wgpu, adapter in 0.4-1.1 s,
    device in 0.5-1.2 s. No "Context Provider" warning.
  - No other Chrome was running, and Chrome's own logs show no GPU or
    Dawn error.
- Reproduction 2, caprep1 (`s5b/caprep.ps1`, 02:28-02:53): run1's
  sequence (A_4, D_1, L x gl, wg, gl2, wg2) in one browser, unlocked like
  run1, with `CHROME_LOG=1` (new in cap.mjs) and a sampler of the
  browsers and the lock holder every 30 s.
  - All 12 loads passed, L wg2 included (gf pass at 1484.5 s). No
    "Context Provider" warning.
  - Chrome's log (`caprep1/chrome_debug.log`) shows six GPU process exits
    (`GPU process exited unexpectedly: exit_code=2`, restarted in
    124-136 ms), one per GL page. Each came 86-114 s after a gl or gl2
    page's last capture, about 1 s before the next page's WebGPU adapter.
    At the sixth, Chrome also logged "CompositorAnimationObserver is
    active for too long (113.5 s)" for the new tab: the browser's
    compositor was stuck from the moment that tab opened.
  - Closing a WebGPU page causes no stall: the next GL page's gf pass
    came within 2 s (run1 too: 1073.4 to 1075.4 s, 1309.8 to 1311.7 s).
  - Other GPU work ran beside it: K1805 s6's capture browsers from 02:29,
    and K1816 and K1817 s2 held the perf lock in 10 of 52 samples.
- Reproduction 3, seq1 (`s5b/seqload.ps1`: wgload.mjs with `SEQ`, link
  L, one browser, 02:57-03:00, none of my other runs beside it), loading
  gl, gl, wgpu, wgpu:
  - From GL page 2's close to page 3's first line: 92.6 s, ending in a
    GPU process exit (exit_code=2, "active for too long (92.7 s)").
  - GL page 1 to page 2: 20.4 s, no exit logged. WebGPU page 3 to page
    4: 0.1 s.
  - The stall was inside page.close() / newPage(), before the next page's
    URL was even built, so the next page's backend does not start it.
  - All four loads then passed.
- Run1 fits the pattern: its L wg2 warning came at 1484.2 s, 116.4 s
  after L gl2's last capture (1367.8 s), and each of its five passing wg
  pages got its adapter 95-128 s after the GL page before it.
- Verdict:
  - Observed: closing a GL page of this build stalls Chrome's GPU process
    for 20-116 s, usually until the process exits with code 2.
  - Inferred: the exit is the GPU watchdog's kill (Chromium's
    RESULT_CODE_HUNG is 2). It has K1468's signature (cold-load hangs,
    `render-gpu-field.md`), but the trigger here is a page close on a warm
    profile.
  - Run1's failure is that kill landing while the WebGPU page asked for
    its adapter. In caprep1 and seq1 the page recovered
    (`kTransientFailure` on CreateCommandBuffer, then a normal adapter).
    In run1, Chrome logged "Failed to create WebGPU Context Provider" and
    (inferred) `requestAdapter` never settled.
  - So it is neither the kit's named suspects nor WebGPU. Run1 used one
    Chrome with one fresh profile, and the stall reproduces with nothing
    of mine beside it. wgload1's seven WebGPU pages never stalled, and no
    page after a WebGPU page stalled.
  - The trigger is the app's GL page teardown, or Chrome/ANGLE below it
    (cause not identified). The kit's one-browser sequence exposes it, and
    the app's missing timeout on `requestAdapter`/`requestDevice` turned
    the kill into a 900 s hang.
  - The stalls also cost about 10 of run1's 25.6 minutes (six of about
    100 s).
  - Inferred, untested: if closing a user's tab does the same, that
    user's whole Chrome stops drawing for up to two minutes.

**5. The colour half of bar 3.** Not started. ref.mjs's header still
says it is not wired (paint_math for the look pass and the composite).

**Untested.**
- s2's newer tip.
- Why A_4 drag (1425,793) is beyond 2 and off f64 on WebGPU (item 2's
  FAIL, the eps bar's one out>1).
- A tie-break fix's effect on the canvas (needs an s2 change).
- The GL teardown stall:
  - what the GPU process does during it (a GPU-thread trace, K1468's
    `gfts.mjs` / `gputhreads.ps1`, or a run with `--disable-gpu-watchdog`);
  - whether master's live build stalls the same way;
  - whether a user's own tab close stalls (only puppeteer's
    `page.close()` was tried).
- Why GL page 1's close in seq1 cost 20 s without an exit.

**Next.**
1. s2: break the fringe tie the same way on both backends, and draw the
   markers on top. Then rerun `gf_same.ps1 -Ref k1805-s2` with
   `BAR=eps`. Inferred: the L and daily residual should drop to 0, and A_4
   and D_1 to byte1 only.
2. Levi: accept EPS 1e-3 world for integer-lane flips, and decide byte1
   (one byte step as one level).
3. Kit: give each load its own browser in cap.mjs (wgload's fresh mode
   does), or make each GL load the browser's last. That avoids the
   teardown stall and saves about 10 minutes a run.
4. App: find the GL teardown stall (see Untested). Separately, s2 should
   add a timeout on `requestAdapter`/`requestDevice` that calls `fail`, so
   a request that never settles ends in a recorded failure.
5. Wire the colour half (paint_math) into ref.mjs.

**Commits.** `a885a4b38`, `48de09b94`, `6288ea077`, `552d47a55`,
`109f9c1be` and this handoff. Branch only, not pushed.