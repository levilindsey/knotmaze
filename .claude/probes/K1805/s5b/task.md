# K1805 s5b task (my notes; re-read after a compaction, then `git log`)

Start: 2026-12-12 01:32:24 local. Stop at 03:32 (2 h) or when items 1-4 are answered.
Worktree: C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1805-s5, branch k1805-s5b (from k1805-s5 @ 21e1db512).
NEVER touch .claude/worktrees/k1805-s2 (another agent). Work only here + kit's own detached worktrees under it.
Evidence to keep: .claude/probes/K1805/kit/ (run1-92a629cc6 etc.).
Plan: `git show origin/master:docs/design/K1805_webgpu_port.md` (sec 4.4 = sameness bar).
Brief + first Handoff: end of docs/design/K1805_s5_brief.md.

Answer from records, in order:
1. Look-lane byte differing by 178 at A_4 rest (1165,205) and D_1 rest (1057,1391) (look -0.338 vs 0.787), canvas within 2 levels:
   which backend right vs CPU reference, why differ (uninit / don't-care lane? decision diff masked later?), can it reach screen.
2. Why float64 ref (GfEval) misses both backends' ink by >0.01 at 20-50% sampled inked pixels while backends agree:
   ref wrong/stale vs today's shader, or sampling off (pixel centre, y-flip, lane decode)? Fix kit so bar 3 field half
   judges every sampled pixel, or say exactly what blocks it.
3. Isolated flips: every integer-lane mismatch in run1 -> float input distance from threshold; epsilon covering all;
   with "flips allowed only within epsilon" + markers masked: pixels beyond 2 levels per scene, each remaining cluster
   (view crops myself). Add as selectable bar in cmp.mjs (strict bar stays default); report both.
4. L's second WebGPU load ("Failed to create WebGPU Context Provider", no frame in 900 s): reproduce n>=3 loads; kit
   (two Chrome instances, profile reuse, GPU process limits) or app?
5. If time: colour half of bar 3.

Rules: never push; never edit LEDGER.md; no src/ change (kit + probe files only; scripts/gf_same tracked normally,
probe tools `git add -f`, outputs untracked); commit WIP each milestone; read code via shell, Read tool only before
Edit and to view pictures (view every crop before describing); observed vs inferred apart. Timed captures: perf lock
via scripts/perf_lock.ps1 (<25 min holds; wait inside one blocking command). Pixel captures w/o timing: no lock, one
Chrome at a time, free port. Never --virtual-time-budget; never kill gf compile worker mid-link; delete only Chrome
profiles my kit created, by exact name.

End: commit, `## Handoff s5b` at end of docs/design/K1805_s5_brief.md on my branch, report: answers+evidence, both
bars' tables, crop paths, `Ledger items` list, handle fields (owner, branch, last commit, evidence, next, brief).

## Progress log
- 01:44 item 2 DONE: cause = eval.ts mirrors form B band (W +- aa); drawn program is the look form (gf_look.ts lookForm
  SITES rewrite band/band2/fV to 1 - ss(W - max(3aa, .02h), W, D)). ref.mjs now bundles eval.ts with that rewrite
  (gfeval-<src>-look.mjs; LOOKBAND=0 = old). Result run1: 0 void on all 8 scene/poses (was 444/361/514...), sanity p99
  ~1e-4 both backends. 1 FAIL: A_4 drag (1425,793) canvas>2: f64 .506456, gl .506359, wg .520715 -> look at it.
  Old ref.txt saved as cmp_gl_wg/ref_formB_s5.txt.
- 01:50 item 1 ANSWERED (observed unless marked): o0 byte 3 = lkE, the border look's edge fade measured from the
  CHOSEN label's centreline (0.7*ss(.62,.85,|p-lkFt|/uH)); it is written, not uninitialised. A_4 rest (1165,205):
  f64 label chain 34 = GL's (idx34 lkJb0), WG idx46 lkJb1. D_1 rest (1057,1391): f64 label 46 = WG's. Others: A_4
  (1610,249) WG right; A_4 (809,359) GL right (kind 0, f64 no label); D_1 (1334,1410) GL right. So neither backend is
  right consistently: each is a real label decision on eval.ts:775's cover test pd[j] < h with the second piece at
  |d - h| ~4e-7 (A_4) / ~8e-7 (D_1) world = ~1e-4 aa (inferred: f32 noise of d at world coords ~10, ulp ~1e-6).
  Each backend is deterministic (gl=gl2=gl3, wg=wg2). Screen: lkE only scales the highlight's alpha in the border
  look (hh.a*cov*(1-lkE)); o2 = 0 at these pixels, so masked there (canvas 74,73,74 both at A_4). The same flip moves
  o1 (label colour; weight ~0.0225 in border, full in fill/both) and oSh (shadow gap): D_1 rest (1334,1410) canvas gl
  18,20,26 vs wg 14,15,22 (oSh.x 0 vs 57). So a flip reaches the screen as an isolated pixel at a thread edge where
  both answers sample one tie. Tools: pix.mjs, canvasat.mjs.
- 02:20 item 3 DONE. margin.mjs (now scripts/gf_same/margin.mjs) -> s5b/margin1/margin.tsv: 646 mismatches (577 cj.w,
  69 half.w), each with its deciding float input's distance from its threshold (gate and positional, world/px/aa).
  EPS 1e-3 world (~0.04 px) covers 645; the one beyond is L rest cj.w (957,1362) at 1.30e-2 world (an ill-conditioned
  vtx pair, det 1.6e-3; f64 agrees with GL; out bytes and canvas identical). cmp.mjs BAR=eps (strict stays default;
  verified unchanged) with EPS=1e-3, MARGIN=<abs>\s5b\margin1\margin.tsv and
  MASKS={"A_4":[[503,83,564,161],[1842,1481,1888,1516]],"D_1":[[486,103,519,148],[1859,1487,1898,1516]],"L":[[481,112,505,141],[1893,1462,1917,1490]],"daily":[[486,112,516,148]]}
  (the strict run's marker cluster boxes + 8 px; crops viewed: WG draws thread over the start marker and the flag).
  Eps bar: integer lanes PASS on 7/8 (L rest: that one pixel); canvas FAIL on all 8, by two classes:
  tie (L, daily: all of it; A_4/D_1: 28-56) = an unlabelled fringe pixel whose nearest-labelled-neighbour search
  (gf_look.ts, first found in texture-row order) picks another label from the screen top than from the bottom: GL's
  targets are bottom-up, WG's top-down. classt.mjs: at split ties beyond 2 the canvas gl-wg sign follows
  label(bottom-first) - label(top-first) in 547/547 channels (L rest) and 684/684 (daily drag); 352 of L rest's
  beyond-2 fringe pixels split vs 12 not. byte1 (A_4/D_1, 374-782 px) = the border look's ink gain on a 1-byte o0
  step (mostly labelled pixels). 1 out>1 at A_4 drag (1425,793) = item 2's reference FAIL. Without tie and byte1
  nothing else counts. Clusters (crops viewed): A_4/D_1 2-px pairs on outline stroke edges (byte1, max 3-4);
  L drag and daily drag 2-5 px where two differently coloured threads meet at a background sliver's tip (tie).
- 02:30 item 4: wgload1 (wgload.ps1 under the perf lock, 02:22:47-02:23:45, build 92a629cc6, link L): fresh x3 (a
  new browser + profile each) and same x4 (one browser): 14 of 14 navigations ok, backend wgpu, fail null, adapter
  0.4-1.1 s, device 0.5-1.2 s, 0 "Context Provider" warnings, no other chrome.exe browser before/between/after; the
  chrome_debug logs hold no GPU/Dawn error. NOT reproduced. Run1 itself (cap.log): one browser, one profile, a new page
  per load (cap.mjs), unlocked; the failure was the 6th WebGPU page (L wg2) at 1484 s, ~116 s after the page opened
  (where the other wg pages logged their adapter); for 900 s neither a gf pass nor __knotGfWg.fail. The app's start()
  (gf_wgpu.ts 85-110 at 92a629cc6) fails on a null adapter or a rejection, so a set `fail` was expected had
  requestAdapter/requestDevice settled: inferred, a request that never settled, and the app has no timeout on it.
  No System/Application event (Display, dxgkrnl, TDR) 00:23-01:07. Second check caprep1 (caprep.ps1: run1's sequence
  A_4,D_1,L x gl,wg,gl2,wg2 in one browser, unlocked, CHROME_LOG=1, browsers + lock sampled every 30 s) started 02:27.
- item 5 (colour half of bar 3): not started; no time inside the 2 h after items 1-4.

## 03:05 item 4 result
- caprep1 (02:28-02:53, run1's sequence, one browser, CHROME_LOG=1): 12/12 loads ok, L wg2 gf pass 1484.5 s, no Context Provider.
  chrome_debug: 6 GPU process exits (exit_code=2, restart 124-136 ms), one per GL page close, each 86-114 s after the gl/gl2
  page's last capture, ~1 s before the next WebGPU page's adapter; at the 6th "CompositorAnimationObserver is active for too
  long (113.5 s)" for the new tab. No stall after a WebGPU page closes. Profile gfsame-k1805s5b-caprep-022759 deleted.
- seq1 (seqload.ps1 -> wgload.mjs SEQ=gl,gl,wgpu,wgpu, link L, 02:57-03:00): gaps between pages 20.4 s (gl->gl, no exit),
  92.6 s (gl->wgpu, exit_code=2, "too long (92.7 s)"), 0.1 s (wgpu->wgpu). The stall sits in page.close()/newPage(),
  before the next URL is built. All 4 loads ok.
- run1: L wg2's Context Provider warning at 1484.2 s = 116.4 s after L_drag_gl2 (1367.8 s); its 5 ok wg pages got
  adapters 95-128 s after the GL page before.
- Verdict: closing a GL page stalls the GPU process 20-116 s, usually ending in exit 2 (inferred: watchdog kill,
  RESULT_CODE_HUNG; K1468's signature, other trigger). Run1 = the kill landing during the WebGPU adapter request, which
  that time never settled. Not two Chromes / profile reuse; not WebGPU. Trigger: the app's GL teardown or Chrome/ANGLE
  below it (cause unknown), exposed by the kit's one-browser sequence; the app's missing requestAdapter/Device timeout
  made it a 900 s hang.
- Item 5 not started.
