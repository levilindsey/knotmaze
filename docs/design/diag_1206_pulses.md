# diag 1206, lane E: pulses (K1139, K1201, K1220, K649, K345)

Brief: `docs/design/diag_1206_brief.md`, lane E. Tools: `.claude/probes/diag1206/pulses/` (each tool's header says how to run it). Base: master c5a0d7bda, k111 at `am=instant&fw=0&snd=none&pr=8`, today's renderer and `rp=gf`.
Pictures: `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\diag-pulses\.claude\probes\diag1206\pulses\out\sheets\`
(below: `sheets\`). Strips are x3 with 8 frames over one pulse period; `big_*` crops are x8.

## Verdict: what is wrong today, most visible first

1. **Every move blanks all the pulse light.** On the tap frame the light goes out everywhere, stays out
   while the dot travels, and fades back in over about half a second after it arrives. Both renderers do it.
   It breaks Levi's Q3 ("straight through your own junction with no dim moment") on every single move.
   A 1.4 s run is dark for its whole length.
2. **Underneath the fade, the light's pattern jumps.** Each crest is placed by its distance from your junction,
   so every move shifts every crest by the run's length (modulo 2.5 world). On the arm you just walked, the
   light also turns around: it ran away from you, and now it runs toward you. The fade (paint_state's "appear too
   abruptly" fix) exists to hide this jump, which is why simply deleting the fade would trade the blackout
   for a pop.
3. **At your own junction the light is hidden under the head marker.** The marker is about 0.5 world across,
   so the pass through your own junction (Q3) never shows. The light appears from the marker's edge.
4. **On the walked (gold) path the light is faint.** It whitens by the same weight as everywhere else (84-93%),
   but gold is already light, so the visible step is small. This is a look question, not a fault.
5. **No dips.** The dips a first pass read past crossings and at gf's merge centre were the measure's
   floor. The brightest each spot gets is flat through crossings and merges, in both renderers (cause 5).

**Asked for and correct today, in both renderers:** speed (1.64 world/s measured, 1.6 nominal), the split at
forks (every child arm lights at once and in phase, Q1), the light behind you running toward you (Q2), and
the brightness through 3-arm and 4-arm joints (no step or notch). **The fault is in time, not in space.**
On one frame the field is right. Across a move it is not.

## 1. The state today, re-measured, against the ledger

- **Real time, under load** (`rt.mjs`, today's renderer, 3 forward moves; `out/rt_today.json`):
  - The fade term `uKPulse.w` reads 0.00 on the first frame after every tap.
  - It reaches 0.5 at 330 and 507 ms and 0.9 at 464 and 641 ms. The moves' own animations end at 99 and 277 ms.
  - On the first move (a 1.44 s run) it stays at 0 throughout.
  - `pulseBorn` resets **twice per move**: at the tap, because the tree re-roots at the committed head, and at
    arrival, because the tree grows from 1 to 3 to 5 arms as the new arms are shown.
  - The paint clock holds still while the dot moves: 5.967 for 1.44 s, and 6.034 over 255 ms.
  - gf multiplies by the same term (`gf_look.ts` 2600, `uKPulseU.w`), so the pop is the same there.
    OBSERVED for today's renderer; for gf it is the same code (not run in real time).
- **Pinned clocks, 16 frames per period** (`strips.mjs` plus `kymo.py` with `NORM=1`, which divides by
  255 − base, the room left to whiten):
  - Whitening weight at the crests is 83.2-84.1% beyond dG 2 and 92.8-93.5% near the head, on every arm on
    both sides of every joint, in both renderers.
  - The model predicts 83.9% and 93.2%. Measured stands: fork3 j3out e61>e62/e64, j3in e237>e236/e171,
    x4 j3out e175>e79/e176, j3in e178>e125/e126, j4out e174>e120/e121/e173.
  - The ledger's earlier raw-luminance "brightness ramps" (13-89%) are the base colour, not the pulse.
- **Graph census** (`degrees.mjs`): k111's walk graph has 5 ends, 167 degree-3 and 4 degree-4 vertices, and no
  degree-2 vertex. There is no true two-arm junction. The nearest case is a 3-arm junction with one arm
  gated (the arrival).
- **K1201** (the ridge of a two-ended arm stepping near a joint):
  - Neither stand and none of 30 scanned moves put a ridge within 0.5 world of a joint (the ridges found sat
    1.35-5 world from the arm ends). K1218 S2 found no step either.
  - One state does put one there: `twoscan.mjs`, moves 0,236,237,61, edge 20's ridge 0.21 world from mnode_52.
    Captured under the lock (`run_two.ps1`, both renderers, 16 pinned phases). OBSERVED: **no step.** The
    largest gradient of the pulse's own weight within 0.35 world of the joint is 0.035 (today) and 0.018 (gf)
    per 0.01 world, against 0.027 on the arms. A K1201-sized step (0.39 across 2 px) would read about 0.2.
    The ridge reads as a smooth dark V where the two crests meet, as designed
    (`out/sheets_two/delta_two_today_f3.png`). K1201 is stale.
- **K1220, K649, K345 are not pulse-motion items**:
  - K1220: the junction fan's geometry (text forks), paused behind K1240.
  - K649: tuning of the telegraph rim.
  - K345: the hover rim stops `rimGap()` short of junctions. That is still by design (`paint_state.ts` 79,
    `gf_look.ts` 1480).
  - None of the three changes how a pulse moves.

## 2. Causes, ranked

1. **OBSERVED: the fade restarts on every pulse-key change.**
   - Where: `src/render/ribbon/paint_state.ts` 505-516 (key = `pulses[0].chain : round(cJunction*4)`;
     `pulseBorn = paintClock` on change) and 843-848 (`uKPulse[3] = smoothstep((clock − born) / 0.45)`).
   - The key changes at the tap (`fabric_maze_renderer.ts` 4121, `pulseTree(..., controller.head, ...)`;
     the head commits at once) and again at arrival (`gate`'s `shownAt` admits the new arms, 4108).
   - The "kept" test at 4133-4149 only spares re-declarations that change nothing.
   - Record: `out/rt_today.json`.
2. **OBSERVED: the crest phase is relative to the head.**
   - `kPulseCrest` (`paint_math.ts` 1520-1541; gf `gf_look.ts` 2595) places crests at `dG ± travel`,
     with dG measured from the head junction.
   - A move changes dG by the run length L on every kept arm, so the crests jump by L mod 2.5 world.
   - It also flips `inward` on the traveled arm.
   - Check (`phase.py`, today's renderer): the fork3 stand shot before and after its last move (e237,
     L 1.16), at one pinned paint clock. On every arm lit in both (e0, e61, e62, e64, e167) the crests
     moved 1.12-1.16 world: L itself, about half the 2.5 spacing, so crests land where troughs were.
3. **OBSERVED: the head marker covers the head's 0.5 world.**
   - fork3 e237 at 0.3 world reads 26% (the marker's edge).
   - The argmax stalls on the arrival arm (x4 e178 near 1.0, fork3 e237 at 0.52-0.56).
4. **OBSERVED, by design: headroom on gold.**
   - The colour step is (255 − base)·w (`kComposePaint`, `paint_math.ts` 2114-2128).
   - Gold and yellow leave little room, so the same weight barely shows.
5. **Ruled out (OBSERVED): the "dips" past a crossing and at gf's merge centre.**
   - The crest tracker read 65-75% 0.9 world past a crossing, and 76% (gf) against 83% (today) at the x4
     merge centre. Those were the tracker's floor: one point's maximum over 16 phases can sit up to
     0.08 world off a crest.
   - The envelope (each pixel's maximum over 16 phases, the most in each 0.2 world) is flat.
     - Along e61 and e174 it reads 82-84% on both sides of every crossing, in both renderers. Near the
       head it rises to 93%, as designed.
     - It is 0 only where the arm passes under the other thread (covered, as it should be), with a 0.2 world
       ramp at the cover's edge (67% today, 52% gf).
     - At the x4 merge (mnode_161), p90 is 81-83% from the centre out to 0.7 world, in both renderers
       (centre: 82.1 today, 83.3 gf).
   - Debug view 5 (today's renderer, `dbgband.py`): the pulse value reaches 0.89-0.99 on e61 on both sides
     of its crossings.

**Ruled out, and how.**
- Speed: kymograph slopes give 1.64 world/s on every arm.
- Arms lit out of order: every child arm's crest starts in the same frame and stays in phase (kymo pairs).
- Brightness jumps at joints: the headroom-normalised weight is continuous within 1% through every joint.
- Seams: the SEAM disc/ring p99 shows no step except under the marker.
- Specks at the 4-arm centre: the pulse's own delta (frame − base) there is smooth, 61-80 levels across the
  centre disc. It is identical in both renderers.
- The near-white pixels sit 0.6 world away, on another thread, in the base frame too.
- K1201's step at a ridge 0.21 world from its joint: gradient check, section 1.

## 3. The plan

1. **Stage 1 (first): keep the light on across a move.** Muse suits it: the bar is numeric.
   - Do not restart the fade on a move. Instead, shift the pulse clocks by the run length L, so every crest on
     an arm in both trees keeps its world position.
   - Fade per arm only the arms that join or leave the tree, and the traveled arm whose direction flips.
     This needs a born time per item in the pulse rows (KPAINT and gf's dyn table).
   - Keep the paint clock running while the dot moves.
   - **Bar:** `rt.mjs` (extended to read the per-arm fade) reads ≥ 0.95 on every frame from 100 ms before to
     1 s after each of 5 moves, for every arm in both trees.
   - Second bar: pinned before/after frames show the crests of kept arms moving ≤ 0.05 world across the tap,
     in both renderers.
   - Expected win: fault 1 gone, and fault 2 hidden without a blackout.
   - Risk: the traveled arm's flip still shows as a local fade. Its look is stage 2's.
2. **Stage 2: the head, after Levi's answers (questions A-B).** An agent, because it is a look.
   - The traveled arm's turn-around, the pass under the marker, and the gold path's light.
   - Bar: the pictures Levi picks.
(No stage for the dips: the envelope check in cause 5 found none.)

## 4. Questions for Levi (looks only)

- **A. The pass through your own junction is under the head marker.** Should the light show through or around
  the marker, or keep as is?
  - x3: `sheets\strip_x4_head.png`, `sheets\strip_fork3_head.png`
  - x8: `sheets\big_x4_head_today_f0.png`, `sheets\big_x4_head_gf_f0.png`
- **B. The light on the path you have walked (gold) is faint.** Should it be brighter there, or keep as is?
  - x3: `sheets\strip_fork3_head.png` (arrival arm e237)
  - x8: `sheets\big_fork3_head_today_f0.png`, `sheets\big_fork3_head_gf_f0.png`
- **C. The light through a 4-arm junction.** Is this right, or keep as is? (The numbers say it is even.)
  - x3: `sheets\strip_x4_j4out.png`
  - x8: `sheets\big_x4_j4out_today_f0.png`, `sheets\big_x4_j4out_gf_f0.png`

(The traveled arm's turn-around gets its own question once stage 1 can show it in a picture.)

## 5. Ledger items

- **NEW (Next): the pulse light blanks on every move**, both renderers. Fix: stage 1 above.
  Evidence: `out/rt_today.json`, `rt.mjs`; `paint_state.ts` 505-516 and 843-848.
- **NEW (Waiting on Levi): head-marker pass, gold-path light and the 4-arm look (questions A-C).**
- **K1139: stays open.** Next: stage 1. Q1, Q2 and the speed are met; Q3 fails on every move.
- **K1201:** close as stale. No step at a ridge 0.21 world from its joint, in either renderer (section 1).
- **K1220, K649, K345:** no pulse-motion finding. Leave them as they are, outside the pulse lane.
