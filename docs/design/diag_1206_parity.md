# diag 1206 lane A: what stands between rp=gf and the default (parity)

Lane A of `docs/design/diag_1206_brief.md`, on master c5a0d7bda (built and served on 5890). Probe:
`.claude/probes/diag1206/parity/par.mjs` (+ `run.ps1`, which holds the perf lock; `pairs.py` for the diff table
and the x3 / x8 crops). Outputs are untracked under `.claude/probes/diag1206/parity/out/` (the `out/` paths below).
Desktop, headed Chrome (d3d11), 1600x900 at DSF 1, link A_4 `?4.FGH1HtvQeDjm6e4BII` (its blob carries
`tlk=border`). Each row was loaded once per renderer, with the physics frozen and the clocks pinned before the
shot. Today's renderer = no `rp`; gf = `&rp=gf&gfh=1`. Taken 2026-12-06, 12:36-13:50, all under the lock.

## Verdict

On the desktop, nothing today's renderer draws or does is missing under rp=gf. Thirty loads covered 22 rows:
- the looks (link, fill, both, colours, mono, high contrast)
- fog, the thread reveal, play, knot mode with a pluck, the burn and rainbow reveals
- a context loss, resize to 1100 px and to DPR 1.5, gf's worker off, no Worker API at all

gf switched in on every load (1.77-1.88 s warm), with no fallback, no page error and no lost context it did not
recover from. Two looks differ in a way Levi should see: **high-contrast crossings** (gf draws a thin grey seam
where today's cuts a wide black gap) and **the rainbow reveal's front** (white bulbs and dark blots). One gap is
common to both renderers: the border look in high contrast is nearly invisible.

What stands between gf and the default is not parity. The shortest list:
1. Levi's look answers: K1615's gate and its three questions; K1395, the reveal colours (Q2 below); the
   high-contrast crossing (Q1).
2. Gate 4's overlay residuals on the desktop: K1424 route bands (IoU 0.366, bar 0.7) and K1447 pulse mask
   (0.61-0.80, bar 0.8).
3. Gate 6: K1523, land or drop the home build.
4. Gate 7: republish the K1583 review page, then Levi's pass.
5. Gate 2: the cold first visit, 100.3 s here against the 30 s bar (lane B's plan).
6. Gate 3: the phone drag rate (lane C's plan, plus a Pixel sitting).
7. Gate 8 on a fresh profile, then gate 9's flip, which removes K1620's toggle.

**First stage: K1424 route bands under gf to IoU ≥ 0.7** (the first open gate in Levi's order that has a desktop
bar and no pending decision).

## 1. State today (measured on c5a0d7bda)

### Parity matrix

- **works**: draws the same thing; the style may differ.
- **differs**: a picture pair a person should see.
- **missing**: gf does not draw it or do it.
- **chg**: pixels whose largest channel difference is over 24.
- **ink**: gf's ink divided by today's ink.

| Row | gf | Numbers | Evidence (`out/`) |
|---|---|---|---|
| Link look (border) | works: continuous outlines with K1688 shadow gaps; today's strokes are broken into fragments (not a bar, per the brief) | chg 166,896, ink 1.120x | `s1/pair_border.png`, `s1/zoom_looks.png` |
| Fill (`tlk=fill`) | works: the same fills; today cuts the crossings, gf shades them (K1688, Levi's pick) | chg 70,303, ink 1.005x | `s2/crop_tfill_700_350_x3.png` |
| Fill + border (`both`) | works: today's has dark scribbles inside the fills, gf's are clean | chg 152,227, ink 1.001x | `s1/pair_both.png` |
| Section colours, fill (`cs=strands&pal=jewel`) | works: the same colours | chg 78,087, ink 0.994x | `s2/sheet_colfill_hcfill_loss.png` (left) |
| Section colours, border | works: faint in both. Link look to colours changes 854 px in each renderer; ink chroma goes 11.1 to 18.9 today, 9.0 to 11.3 in gf | chg 162,117 | `s1/zoom_colours_mono.png` |
| Mono | works | chg 169,898, ink 1.120x | `s1/pair_mono.png` |
| High contrast, fill (prefers-contrast: more) | **differs**: today cuts a wide black gap at each crossing; gf draws a thin grey seam with a shadow, so threads run together | chg 80,992, ink 1.019x | `s2/crop_hcfill_700_350_x3.png`, `_x8` |
| High contrast, border | **differs, and a defect in both**: on black, the threads peak at 42/255 today (pink) and 28/255 in gf (blue-grey) | chg 70,734 | `s1/zoom_hc_x4bright.png` (brightened x4) |
| Fog (`xp=fog`, 3 moves) | works: the same fog extent and markers | chg 47,581, ink 1.067x | `s1/sheet_hc_fog.png` |
| Thread reveal (`xp=threads`, 3 moves) | works | chg 32,138, ink 1.040x | `s1/sheet_threads_play_hover.png` |
| Play: trail, head, markers (4 moves) | works: identical markers (FabricMazeRenderer layers in both); gf's trail is one continuous ribbon | chg 169,130 | `s1/crop_play_380_40_x3.png` |
| Under the start marker | differs (minor): gf shades a grey patch inside the thread, with or without hover | - | `s1/crop_border_400_30_x3.png`, `_x8` |
| Knot mode (`mf=0`) + pluck | works: the pluck strip draws in both | chg 146,963, ink 1.070x (two settled states) | `s2/sheet_pluck120.png` |
| Burn reveal (forced `midReveal`) | works: gf now carries the burn tint (K1395 s2) | at 3 s: ink 1.103x | `s2/sheet_reveals3000.png` (top) |
| Rainbow reveal (forced `midReveal`) | **differs**: the stripes draw; the front grows white bulbs and dark blots | at 3 s: ink 0.984x | `s2/crop_rainbow3000_880_100_x3.png`, `_x8` |
| Context loss on a settled page + restore | works: gf stays on, 53 composites in the 2 s after, no fallback, the same picture as before | ink 1.119x | `s2/pair_loss.png` |
| Resize to 1100x800, then DPR 1.5 | works: full maze at both | ink 1.152x / 1.272x | `s2/pair_resizedpr15.png` |
| gf worker off (`gfWorkerOff`) | works: the same picture as the worker path | chg 166,896 (= border row) | `s2/pair_noworker.png` |
| No Worker API + `phw=0` | works: gf in-thread, physics on main | chg 166,870 | `s2/pair_noWorkerApi.png` |
| Hover and choice pulses | not measured here: the probe hovered the start marker, which pulses in neither; lane E owns the pulses | - | `s1/zoom_hover_vs_border.png` |

Not exercised: a second loss while gf compiles (code path: `GfLossGuard` falls back for the tab session) and the
load-time loss reload (K1550). With the physics worker on, a load settles in one of two states (66c0bada or
264ab6b7). The mono, hc border, play and hover pairs straddle the two, so their chg counts include geometry; the
crops compare like with like.

### Gate criteria (gf_default_gate.md)

| Gate | Today | Differs from the ledger? |
|---|---|---|
| 1 look + colours (S) | Desktop met: every look and colour row works. Open: the hc crossings (Q1) and K1389's Pixel run | new: the hc rows |
| 2 first visit (L), bar ~30 s | 100.3 s to switch on a fresh profile (one load, under the lock); warm 1.77-1.88 s over 9 loads | the ledger has 115.3 / 116.9 s under load and 33.9 s with one program changed. Lane B owns this gate |
| 3 phone drag (L) | NOT MEASURABLE TODAY (phone). Ledger: sim/wall 0.29-0.32 against 0.62-0.71 (K1369) | - |
| 4 overlays (M) | K1387 is exact on the desktop; its Pixel ABBA is pending. K1424 IoU 0.366 (bar 0.7) and K1447 0.61-0.80 (bar 0.8) are ledger figures, not re-measured | - |
| 5 reveal (M) | burn tint drawn; the rainbow front differs. K1395 waits on Levi; K1431 ink 1.10-1.31x and K1472's differences 1, 2, 4, 5 are open. gf never takes over mid-reveal, so a first visit's reveal is always today's renderer; gf draws a reveal only one that starts after it switched in | burn now carries its tint |
| 6 highlights + home (M) | K1523 parked (bar FAIL, 10 new); K1451 368 finds (target 250); K1462 open | - |
| 7 review (M) | K1584's named places closed (K1585, K1586, K1604); K1583's page not republished | - |
| 8 checks (S) | npm test green on CI for the current src (f3f16e3c4; no src or test change since); guards not re-run here | - |
| 9 flip (S) | not started | - |

## 2. Causes, ranked

1. **Cold compile (gate 2), OBSERVED.** 100.3 s to the first switch on a fresh profile. Lane B has the cause.
2. **Phone drag rate (gate 3), not measurable today.** Lane C (desktop drag cost) and a Pixel sitting.
3. **Overlay residuals (gate 4), OBSERVED in the ledger.** K1424 and K1447 sit at about half of their bars.
4. **Looks only Levi can pick, OBSERVED.**
   - Q1: in high contrast, gf keeps the K1688 shadow gap. OBSERVED: `HIGH_CONTRAST_OVERRIDES`
     (`src/ui/accessibility.ts`) widens `gap` but never sets `gapLook`, and gf shades the widened gap
     (`gf_app.ts` ~1323) rather than cutting it. On black, the shade barely separates the threads.
     The check (`out/s3`, the same hc load with `&gsh=background`) brings back a black cut like today's. Near-black
     pixels in the maze: today 166,640; gf shadow 156,675; gf cut 192,566. The fix would be one override line.
   - Q2: the rainbow front (K1395, K1472).
5. **High contrast with the border look, OBSERVED, both renderers.** The outlines stay dark on the black page.
   This is not a gf gap; it is an accessibility residual.
6. **The grey patch under the start marker, INFERRED.** Probably the K1688 shadow of a crossing the marker
   covers. Not checked (it needs a `gsh=background` border shot).

Ruled out, OBSERVED: context loss on a settled page, resize and DPR, the worker paths, knot mode and pluck, fog,
the thread reveal, the play trail and markers, colours in both looks, the warm switch, page errors (none in 30
loads).

## 3. Plan (in Levi's gate order; one stage each)

| # | Stage | Bar | Win | Risk | Who |
|---|---|---|---|---|---|
| 1 | **K1424 route bands under gf** | band IoU ≥ 0.7 against today's on the K1424 probe | closes gate 4's largest desktop residual | K1523 landing changes the membership the bands read | agent (a look with a numeric bar) |
| 2 | K1447 pulse mask | ≥ 0.8 at the head (lane E's plan supersedes) | gate 4 | lane E | agent |
| 3 | Q1 answer (a): `gapLook: () => "background"` in the hc overrides | A_4 hc fill under gf: near-black px ≥ today's 166,640 (the s3 check: 192,566) | gate 1 | the look outside hc must not change (golden pins) | Muse (numeric) |
| 4 | Q2 / K1395 answer: rainbow front, K1472 | per Levi's pick | gate 5 | looks | agent |
| 5 | K1523 land or drop | K1482 bar: 0 new faults | gate 6 | re-measure gates 4-5 if it lands | agent |
| 6 | K1583 review page, republished | Levi marks no place | gate 7 | - | agent + Levi |
| 7 | Gates 2, 3 (lanes B, C), gate 8 fresh, gate 9 flip | their bars in the gate doc | default | phone | per lane; the flip is Muse |

## 4. Questions for Levi (looks only)

Pictures: today's renderer above, gf below. Paths are under `.claude/probes/diag1206/parity/out/`.

- **Q1. High contrast crossings.** Today cuts a wide black gap where a thread goes under; gf draws a thin grey
  seam and a shadow, so the threads run together. (a) Use today's black cut in high contrast only. (b) Keep gf's
  seam.
  Pictures:
  - today above gf: `s2/crop_hcfill_700_350_x3.png`, `_x8.png`
  - today above gf with the cut: `s3/crop_hccut_700_350_x3.png`, `_x8.png`
  - all three side by side: `s3/sheet_hc_today_gf_gfcut.png`
- **Q2. Rainbow reveal front.** gf's front grows white bulbs and dark blots that today's does not draw.
  (a) Match today's front. (b) Keep gf's. This is K1395's question with a current picture.
  Pictures: `s2/crop_rainbow3000_880_100_x3.png`, `_x8.png`; the whole sheet is `s2/sheet_reveals3000.png`.
- **Q3. The grey patch under the start marker** (border look). (a) Remove it. (b) Keep it.
  Pictures: `s1/crop_border_400_30_x3.png`, `_x8.png`.

## 5. Ledger items and handle

The coordinator files these; this lane edits no ledger.

New items:
- **Waiting on Levi: high-contrast crossings under gf (Q1).** gf keeps the K1688 shadow gap in high contrast,
  where today's cuts a wide black gap. `HIGH_CONTRAST_OVERRIDES` does not set `gapLook`; with `gsh=background`,
  gf cuts like today's. Evidence: `s2/crop_hcfill_700_350_x3.png`, `s3/sheet_hc_today_gf_gfcut.png`.
- **Waiting on Levi: the grey patch inside the thread under the start marker, border look (Q3).** Evidence:
  `s1/crop_border_400_30_x3.png`.
- **Residual, both renderers: high contrast with the border look is nearly invisible.** The threads peak at
  42/255 (today) and 28/255 (gf) on the black page. The override sets the page and the palette, not the outline
  tone. Evidence: `s1/zoom_hc_x4bright.png`.

Updates to existing items:
- **K1395.** Re-measured 2026-12-06: gf draws the burn tint, and the rainbow front grows white bulbs and dark
  blots (Q2). Pictures: `s2/sheet_reveals3000.png` and `s2/crop_rainbow3000_880_100_x3.png`.
- **K1389.** Desktop re-verified 2026-12-06 on c5a0d7bda: the fill, border, both and colour rows all work; only the
  Pixel run is left.
- **K1615.** This file answers "what stands between": parity is met on the desktop, and the gates are what
  remains. The gate doc's measured numbers are re-measured in section 1.

Nothing is closable on this evidence alone.

Handle:
- owner: lane A agent of claude session 09c7a672-a414-402a-97da-b3176839a2e5 (stopped)
- branch: `diag-parity`, worktree `.claude/worktrees/diag-parity`; last commit: see `git log -1 diag-parity`
- evidence: `.claude/probes/diag1206/parity/` (par.mjs, run.ps1, pairs.py; outputs untracked under `out/`)
- next: stage 1, K1424 route bands under gf, IoU ≥ 0.7
