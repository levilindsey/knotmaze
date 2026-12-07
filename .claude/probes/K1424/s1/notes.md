# K1424 s1 probe notes

Brief: `docs/design/K1424_s1_brief.md`. Tools here (tracked with `git add -f`); outputs under `out/` (never tracked).

- `cap.mjs` - one maze, one renderer: walk N cheapest moves (k1387/26C walk), pin clocks, freeze the
  fabric re-declare, shoot `on` / `nogold` (spans, caps, routes, traveled all []) / `off` (routes []) / `on2`;
  `census.json` holds the walk and each routed junction's screen centre (today's fieldProbe; gf reuses
  today's census through `CENSUS`, same walk since phw=0 loads agree).
- `run_caps.ps1 -Port <p> -Build <name> [-Mazes s7,A_4,L] [-Modes today,gf] [-Moves 8]` - runs cap.mjs into
  `out/<build>/<maze>/<mode>/`. Run it inside `scripts/perf_lock.ps1 -Cmd`.
- `analyze.py <outRoot> <todayBuild> <gfBuild>[,<gfBuild2>] <mazes> [--tag t]` - gold mask = |on - nogold| > 16,
  per junction box 80x80 around today's centre: today px, gf px, IoU; x4 crop strips
  (today | gf builds | mask diff: white both, red today only, blue gf only); sheets of 5, worst first.

Builds: master = origin/master ab987303e in `%TEMP%\k1424s1-master` served on 5940 (`vite preview`).
- analyze.py now measures a disc per junction (`--rad px`, else R from the census `style`: view.s*(max(L,2fh)+2fh)).
- `dbg_patch.mjs <srcDist> <dstDist> [2]` - debug copy of a build: gf's lkRoute paints each band pixel (cov>0.5) by
  why it did or did not draw (header lists the colours); mode 2 paints drawn pixels as (gold A, gold B, A->B weight).
- `dbg_sheet.py <outRoot> <an_dir> <maze> <gfBuild> <dbgBuild>` - per junction x4: today | gf | debug | mask diff.
- `page.py <an_dir> <pageDir>` - the review page (today | gf before | gf after | after mask diff), worst first.
- cap.mjs `BIG=1`: 2400x1600 viewport for A_4 and L (their bands are 4-6 px at 1200x800).

Master (ab987303e), seed 7, disc R 24 px: today 3306 / gf 3044 px, IoU min 0.805 med 0.863, 0/8 under 0.7.
Debug (s7, observed): red (fan pixel labelled by the third arm, gate refused) at ji147's band flanks; drawn
(white) pixels at ji153/ji159 that still show a purple seam across the gold in the plain gf shot (material read).
- `cmp_off.py <outRoot> <build> <maze> <ji> <out.png> [CH]` - one junction x4: today on | today off | gf on | gf off.
- `spans.mjs <origin> <maze> <out.json>` - per routed junction: arms, their chains' paint spans and caps (today).
- `batch1.ps1` - the masterB (BIG A_4, L) and dbg2 captures, run under the perf lock.

Kind 2 (s7 ji153, observed): gold px today on 748 / off 786, gf on 657 / off 738. gf on has a purple stripe across
the band at the medial line; debug mode 2 shows those pixels read arm A with goldA 0. Both renderers drop routed
arms' caps (paint_state.ts writePaintItems; GfPaintTable.values), spans_s7.json shows the spans end AT the slot
(e.g. chain 63 [58,70], slot 70). Inferred: at tau ~ 0 gf reads sample0 (the joint), where the baked paint table
lerps toward an ungilded sample; today floors its band read at strip texel 1.
masterB (2400x1600): L today 8113 / gf 7963 (0.982), IoU min 0.752 med 0.888, 0/8 under 0.7.
A_4 (tlk=border): IoU min 0.035; today's renderer draws A_4 broken in every shot (warm, on, off, nogold: strokes
cut, gold only in pieces, an unsettled-looking layout); not a valid bar as shot (out/a4_today4.png).

## The fix (b5040c09f, lkRoute only) and its measurements (batch2.ps1, batch3.ps1, perf lock)
- Change 1: a web pixel in a band's fan draws the band whatever arm labels it (`web && (armPixel || inFan)`).
- Change 2: an arm's band read never lerps across its joint (mA/mB clamped to the sample past sA/sB).
- Union totals (analyze.py TOTAL), today | before | after:
  s7 R24: 3306 | 3044 (0.921) | 3217 (0.973); IoU min .805 -> .854, med .863 -> .932, 0/8 under 0.7.
  L BIG (R 65.5): 8113 | 7963 (0.982) | 8093 (0.998); min .752 -> .752, med .888 -> .890, 0/8.
  A_4 BIG vs today FILL look (A_4f, R48): 18938 | 16526 (0.873) | 16526 (0.873); min .761, med .846, 0/8; the fix
  changes nothing on A_4. vs today border look (broken): 4168 | 16526, IoU med .150 (an_aB, not a bar).
- Step 4 (cmp_rest.py, gf at rest, master vs after): A_4 524 px and D_1 524 px, all of it the panel header's build
  SHA text (y 110-116, x 1065-1169): 0 px in the scene. L 8695 px over the whole knot; master vs master (restM2)
  7621 px, so L's rest is not load-deterministic here (no gfh/tlk pin, BIG off). The changed lines sit inside
  `for bi < nB` after `if (nB <= 0 && nD <= 0) return col;`: with no route declared they never run.
- Pass time, A_4 BIG route walked, 480 passes each (time_pass.mjs): master p50 9.034 / 9.015, mean 11.98 / 11.90;
  after p50 9.012 / 9.021, mean 12.12 / 12.00. Level (p50 within 0.02 ms, mean within 1.3 %).
- Sheets (viewed): s7 - the ji147/ji143/ji159 medial stripes and flank seams are gone. L - the joint stripe (ji4)
  and stair notches gone or smaller. Left: s7 ji0 and L (sheet1 row 2) a dull orange-pink stripe across the band
  where the third arm's stem meets it (mode 2: band pixels read arm B's material with gold 0, the A->B mix carries
  it in; why B's baked samples there are ungilded is not attributed); s7 ji153 a sharper inner corner with a purple
  notch at the bend. A_4 (border look, gfh=1): paper-white wedges cut into the band's inner corner at every
  junction, before and after (not a fan-label case: those pixels are not web pixels, inferred, untested).
- Page: out/page/index.html (python page.py out/an_a1,out/an_aL,out/an_aF out/page).
- A_4 kind (batch4.ps1, dbg mode 1 build on 5941, BIG, same walk): observed - no debug colour anywhere; the shot
  differs from master's by at most 5 levels (527,512 px, load noise; master vs after on A_4 is 1033 px, 524 of
  them the header SHA, the rest outside every disc at max 61). Mode 1 darkens every pixel lkRoute returns when a
  route exists, so on A_4 (gfh=1) lkRoute's bands never draw. Inferred, untested: under gfh=1 gf's route table is
  empty or the lk look path is not the one drawing, so a junction shows each arm's own gold and the web's paper in
  the turn's inner corner (the white wedges). out/z_A4_ji15_dbg.png: today fill | master gf | dbg gf.
