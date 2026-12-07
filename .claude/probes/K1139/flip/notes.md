# K1139 flip gap - notes (brief: docs/design/K1139_flip_brief.md)

Worktree `.claude/worktrees/k1139-flip`, branch `k1139-flip` from aaee56b65.
Dev server: `npx vite --config .claude/probes/K1139/flip/vite.private-cache.config.ts --port 5965`.

## Tools

- `measure.mjs <out.json> <base> [today|gf] [x4flip|plan:<i>|choice:<i>]` - walks the
  x4flip stand (BFS plan to node_378), taps, and per frame (-200..+1400 ms) records every
  row (flags, born, psi, d0, f), the uniforms (pIn, pOut, s, fi, head, fade clock, dot,
  reach) and the mirror's v at points every 0.05 along every row's run three ways: drawn,
  old weight 1 (fade clock = born) and new weight 1 (fade clock 1e6). Writes `<out>.txt`
  (one line per frame over the XF rows' region: mean drawn/old/new, lit share, max, f).

## Step 1: cause (2026-12-06 21:4x, today's renderer, out/m_today_x4flip.*)

Observed (page-side numbers):
- x4flip's move (edge 120, node_378 -> mnode_26) has 8 XF rows (12, 55 x3, 64 x2, 37 x2),
  born = the tap's fade clock, f rises 0 -> 1 over 0..444 ms as designed.
- Region (the XF rows' 805 samples): mean v 0.255 (lit share 0.61) before the tap,
  0.226 (0.45) after the move. From the first frame after the tap to 495 ms the mean
  AND the max are 0.000 - drawn, old-weight-1 and new-weight-1 alike. Light returns from
  ~510 ms (max 0.02), mean 0.04 at 1000 ms, 0.20 at 1330 ms, level at the move end (1367).
- Uniforms: reach 8 (pr=8), reach fade 1, dot (uKHead.z) 13.93 at the tap falling to 0
  at 1367 ms; dot < 8 from ~470 ms.
- So the crossfade weights are not the cause: both trains are cut whole by the reach
  window. kPulseCrest's dF = kDotDist(dG) = dG + dot for an XF row (not WALK, not OUT),
  and the ghost and the new train share it. On a move whose run is longer than the reach,
  dG + dot > reach on the whole branch until the dot comes within reach of the new head.
  gf's lkCrest/dynPulseCrest are the same formula (lkDot = x + uKPulse2U.y), so gf has
  the same gap (gf run of measure.mjs: see below).

Inferred: the old train was lit at its OLD distance x_old from the old head (dot 0 before
the tap); after the tap the ghost is windowed at the NEW distance plus the dot, which is
discontinuous for a flipped row (a kept row's dG + dot equals its old distance at the tap,
a flipped row's does not), so the old light vanishes at the tap; the new train stays dark
until the dot is within reach.

Plan: window the ghost by its old distance (static, as OUT rows are), carried from
pulse_match as a linear map of the new row's gA; window the new train by its static dG
(its after-move level) while the floor keeps following the dot. Sum = (1-f) old + f new,
pointwise between the two levels.

## Step 2 result (c24b535ee), today's renderer, by number

measure.mjs (CPU mirror r.paintMirror(), real-time Chrome, 1200 ms before the tap, to 2600 ms).
Classes over the XF rows' samples: far = dG >= 2.2 and old distance xO >= 2.2 (the crest
trains, past the floor glow); near = the rest. Bar: during the move (dot > 0 or XF rows
fading) min >= min(before min, after min) - 0.005 and max <= max(before max, after max) + 0.005.
min / mean / max:

| move | class | bar | before | during | after |
|---|---|---|---|---|---|
| x4flip (edge 120, 8 XF rows, 805 samples) | far 450 | HOLDS | .175/.198/.226 | .156/.184/.199 | .152/.175/.201 |
| | near 355 | FAILS | .322/.341/.359 | .192/.219/.291 | .227/.251/.275 |
| | region | FAILS | .253/.261/.270 | .173/.199/.239 | .190/.209/.233 |
| choice:1 (edge 121, 6 XF rows, 651) | far, near, region | HOLDS all | far min .191 | far min .103 | far min .097 |
| choice:2 (edge 173, 5 XF rows, 585) | far, near, region | HOLDS all | | | far after 0 (out of reach) |

- No frame of any class drew below min(old-only, new-only) (worst d - min(o, n) = -0.000);
  max <= 1.00 everywhere (no flash).
- x4flip's near dip: the new-only column dips the same way (0.180). It is the floor glow
  (kFl) following the moving dot (dG + dot), which every non-WALK row does on every move;
  the old light near the old head is a static floor that fades out with (1 - f). So the
  pulse trains hold the bar; the near-junction floor does not, by the existing light-on design.
- Option (a), not built: crossfade the floor statically on XF rows,
  (1 - f) kFl(xO) + f kFl(dG). Near would then hold too, but the new head's floor would
  light before the kept rows' floors arrive with the dot: a look for Levi, with a picture.
- gf: measure.mjs's gf mode reads today's mirror; gf's own numbers come from the
  dyn parity test (dynPulseV vs kPulseV/kPulseV2 on a mapped XF row) and the strips.

## Step 3 (branch c142a932e = 21b84ae8f's code vs master aaee56b65; previews 5967 / 5966)
- Hold 1 (perf lock, 22:21-22:44, out/hold1.log): stills (lighton/stills.mjs, no move, frozen, paintClock 100):
  A_4 today 0 px, L today 0 px, L gf 0 px; A_4 gf 2462 px, over24 0, max 7 (same physics hash 264ab6b7):
  2458 px at 1 level, 4 at 3-7 (1413,1327; 1889,1322; 1297,995; 1059,1017), dark thread pixels spread over the
  whole maze (bbox 784..2413 x 118..1689, 596 tiles), none on a lit pulse (pxlist.mjs). Lighton's bar had A_4 gf at
  0 px on this stand, so the change moved them. The GLSL for an unmapped row is the same expressions (lkXF returns
  lkCrest unless MAP and XF are set; pf has no bits above 11 there). Inferred, not tested: the D3D compiler emits
  different float code for the changed program (lkXF inlined into lkPulse). Invisible at 1 level; not chased.
- rt.mjs (5 moves, both renderers, m and b): FADE min 1.000 on every move, 0 below 0.95, in all four runs;
  CREST kept-arm worst 0.001 (0 over 0.05), XF arms 0/1/3/4/6 with old crests to ghost worst 0.0000 and
  "other-side crests not carried" 3 on e167 in all four. Branch = master on every number: not worse.
- strips60.mjs's first version shot page screenshots (~150 ms each: frames at -43, 9, 161, 313 ms...); it now reads
  the clip back in the page after each rAF (readPixels on the default framebuffer, same task as the render): gf b
  read 104 frames over 1.3 s, frames at -54, -4, 66, 135, 191, 242 ... 1207 ms, 480x320 (canvas resolution 2).
- npm test (c142a932e): 264 files passed (2 skipped), 3315 tests passed (9 skipped); npm run build green.

## Step 3, hold2-hold4 (2026-12-06 22:3x-23:09, perf lock each)

strips60 x4flip (in-page readback, 99-108 rAF frames, err null, no missing frame), clip mean luma (lumseries.mjs):
- today: master 210.34 -> 206.39 in the move, back ~966 ms; branch 210.36 -> min 209.83, holds 210.8-211.
- gf: master 207.83 -> 203.73, back ~968 ms; branch 207.85 -> min 207.47, holds 207.5-208.
- No branch frame above its own pre-tap level by more than ~0.7 (the after level is brighter than before): no flash.
Sheets viewed one at a time (out/sheets/x4flip_{today,gf}_f{0-7,8-15,16-21}.png): master's flipped branches go plain
from 21 ms (today) / 66 ms (gf) to ~1 s; the branch keeps glints at the f0 level through the move; both converge by
~1.1-1.2 s. No bright flash in any frame.

Non-flip strips (lighton strips.mjs, screenshot frames, 8 per run), px over 24 levels, m vs b against a master-vs-master
control m2 (hold4):
- fork3 gf: m-vs-b 0 on f0, f2-f7, 550 on f1; m-vs-m2 0-4. Within noise except f1 (2 ms after the tap).
- x4 today / x4 gf: m-vs-b inside the m-vs-m2 spread on every frame (today 23-31k both ways; gf 0-7.7k both ways).
- fork3 today: NOT within noise. m-vs-b 5033 (f1), 8083 (f3), 13423 (f4), 19543 (f5), 20644 (f6); m-vs-m2 0-260.
  Observed: mean luma follows one curve in m, m2 and b at their frame times (min ~218.34-218.40, no dip, no flash);
  sheet out/sheets/fork3_today_f5_m2b.png shows the same number of glints, at shifted places along the threads.
  Not isolated: f1 and f3 differ at equal frame times (3/3 ms, 332/328 ms), so frame timing alone does not explain it.
  Candidates, untested: fork3's shot move (edge 237 off node_16) carries mapped XF rows (gf's f1 550 px points there),
  or the pulse phase depends on the load's paint clock. Next: run measure.mjs's row dump on the fork3 stand.

Perf, A_4 gf rest gpuGf ms (k1643s12, 10 s rest, asleep, 0 lost), mean / p50 / p95:
- round h2: m 2.22 / 3.15 / 3.32, b 3.19 / 3.18 / 3.39 (m's mean has idle frames; p50 level)
- round 1: m 3.18 / 3.17 / 3.38, b 3.18 / 3.17 / 3.38
- round 2: m 3.18 / 3.17 / 3.39, b 3.19 / 3.17 / 3.38
Level. Settle p50/p95 level.

Tools added: pxlist.mjs (level-step histogram + top pixels of a pair), lumseries.mjs (per-frame mean luma).

### fork3 resolved (hold5, 23:12)
measure.mjs gained `fork3` (strips.mjs's stand). Observed: fork3's shot move (edge 237 off node_16, the move the
strips shoot) carries 3 XF|GHOST rows (fx 96: 62:66.00:54.00, 24:2.00:0.00, 62:54.00:38.00), so it is a FLIP move,
not a non-flip one: its m-vs-b strip difference is the crossfade acting. Its bar on the branch (CPU mirror, today):
region HOLDS (before min 0.150, during min 0.089, after min 0.089), far HOLDS, near HOLDS. With x4flip's choice:1 and
choice:2 that is a third flip move holding every class. The only non-flip stand in run_all.ps1 is x4: within the
master-vs-master spread on both renderers.

### A_4 gf still diff explained (follow-up, 23:14-23:31)
Tools: ctl.ps1 (lighton's stills.mjs, gf only, tags m=5966 n=5968 master aaee56b65 twice, b=5967 branch 2de775951;
stills.mjs gained D_1), pxgrid.mjs (where a pair differs, on a coarse grid). Profile k1139flip-prof2, new, under the lock.
- The old 2,462 px were spread evenly over the whole maze (pxgrid: ~30-60 px in every cell of the maze's bbox), not near
  the player's pulse arms, and lkPulse's output is gated `if (lkv > 0.0)`: no pulse term could draw them.
- out\ctl (cold profile): A_4 m vs n (master vs master) 2,462 px, hist {1:2458,3:2,4:1,7:1}, max 7, same physics hash;
  A_4 m vs b 0 px. D_1 m vs n 0, m vs b 0.
- out\ctl2 (same profile, now warm): A_4 m vs n 0, m vs b 0.
- The two A_4 images are the load state: the stamp's settle lag is ~21 s on a load whose gf programs compile cold
  (wall ~121 s) and ~1 s on a warm one. Cold m (ctl) vs warm m (ctl2): the same 2,462 px. The original run's shots:
  m warm (lag 1.2 s), b cold (lag 21.5 s); its warm m = ctl2's warm b (0 px), its cold b = ctl's cold m (0 px).
- Verdict: master against master, same tool, gives the 2,462 px; it is load-state noise in master, not the branch. With
  both loads in the same state the branch is 0 px against master on A_4 and D_1 under gf. No src change.
- Not tested (residual on master): which gf term depends on a cold load's ~21 s settle lag. A stills A/B must compare
  like-state loads (warm the profile on every build first).
