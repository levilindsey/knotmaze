# K1456 s1 notes

Brief: docs/design/K1456_S1_brief.md. Worktree .claude/worktrees/k1456-s1, branch k1456-s1 from origin/master eddc14582.

## Tools (tracked; outputs under out/ are not)
- dump.ptest.ts + vitest.probe.config.ts: today's 12 compile-worker sources with no GPU (GfPass with gf_app's options
  {home, pack, kRetry} under gfh=1; fakeGl from test/render/gf_compile.test.ts). `$env:OUT='<dir>'; npx vitest run
  --config .claude/probes/K1456/s1/vitest.probe.config.ts` (default out/src). idx 3 is byte-identical to the lane's.
- b4.ps1: the lane's b4 (diag1206/coldload) on today's sources: idx 0, the ten stubs.mjs groups, idx 3, linked at once
  in one Chrome (ctime2.mjs, LATE=1, fresh profile + nonce per source). Under scripts/perf_lock.ps1.
- b4b.ps1: repeat with idx 0 x2, s.gap x2, s.all, idx 3.
- fnlist.mjs: rough function list (brace matching trips on #ifdef; use K1673 flat.mjs + diag1206 expand.mjs instead).

## Step 1 (07:27-07:33, lock held, 12 programs at once, Ryzen 9 5900X)
link ms | variant | frag chars | HLSL chars
 341989 | idx 0 (today)        | 124393 | 351311
 342218 | stub rim             | 123461 | 346687
 335694 | stub qs              | 123493 | 347949
 333778 | stub near            | 123165 | 347477
 323299 | stub marker          | 123597 | 347775
 321777 | stub route           | 116489 | 321995
 321722 | stub fringe          | 122360 | 344309
 295473 | stub inh             | 122445 | 340381
 289713 | stub cut             | 123672 | 348663
 232252 | stub gap (lkGap)     | 115130 | 305323
 109269 | stub all look        |  98668 | 255639
  60778 | idx 3 (plain gf)     |  57475 | 165669
lkGap stubbed saves 109.7 s = 32.1% of idx 0's link (47% of the look's 232.7 s). Borderline vs the brief's third: repeat.

## Step 1 repeat (b4b.ps1, 07:35-07:38, lock held, 6 programs at once)
link ms | variant
 215201 | idx 0
 206976 | idx 0 (second copy, own nonce)
 158230 | stub gap
 155134 | stub gap
  83474 | stub all look
  47298 | idx 3
lkGap stubbed saves 54.4 s of 211.1 s = 25.8% (the 12-at-once run: 32.1%). Below the brief's third in both runs.

## Verdict (07:40): stop per the brief, no restructure
- No single look function holds a third of idx 0's link: lkGap 26-32%, the next (stub inh = lkInhAt + both taper
  walks, which lkGap alone calls) 13.6%, cut 15% (stubbing lkCut makes most of lkGap dead code, so it overlaps gap),
  route 6%, every other group under 6%. Only the whole look (15 functions) clears it: 60-68%.
- The 50% bar is out of reach through lkGap: idx 0 with lkGap REMOVED links in 68% (12 at once) / 74% (6 at once) of
  idx 0. A restructure that keeps every pixel can only save less than removal does.
- Planned but not done (for a later stage that targets lkGap anyway, worth roughly 10-15% by the expand counts): one
  job loop over the candidate pieces, the slot's far term and the inherited far terms, so lkNearOn 2->1, exAt 3->1,
  lkTanS 3->2, lkCut 6->2, depth 4->2 (lkInhRz + lkInhRzOn as one walker with each variant's step arithmetic kept
  literal per branch, so no mad fuses differently); the far job runs exAt + lkCut before its walk (pure; the walk
  restores mz). Text pins that would move: gf_gap.test.ts:32,37, gf_inherit.test.ts:269-270,
  gf_corner_self.test.ts:39,41,61,64.

## S1b (started 07:41:59, 2026-12-07)

Tools added: `callers.mjs <flat> name...` (M and callers), `tree.mjs <flat> [root] [depth]` (callees with inlined
subtree chars), `showfn.mjs <flat> name...` (function text).

Inlined chars (expand.mjs): idx 0 190902, stub all 115889, stub gap 152621, idx 3 65261. A 50 % link needs
roughly a 30 % cut in inlined chars if cost ~ size^2 (fits from S1 run 1.6 to 2.3).

main's biggest callees (inlined subtree chars): layers 44650, lkGap 38301, lkPulse 14185 (lkXF x3 = 12159),
lkRoute 11021, lkCornerArm 8318, lkCornerMix 7551, lkFringeCut 5080, gfFlowWarp 4226, lkFringeSel 3880,
lkFoot x4 3040. No loop in the HLSL carries [loop]/[unroll]: FXC decides; a fold needs a uniform bound.

Plan by expected payoff: lkPulse's three lkXF to one; main's repeated lkFoot(lab,lq) and lkFx(lab,lq,1)
once; single-loop lkGap; lkMarker's exAt; lkArmS x4.

### S1b per-step table (inlined chars of idx 0's main, expand.mjs; time ratios from b5.ps1 when measured)

| step | chars | / master | what |
|---|---|---|---|
| master | 190902 | 1.000 | |
| v1 8857f1899 | 175764 | 0.921 | lkPulse one lkXF, far terms one loop, main's lkFoot once |
| v2 88c58d205 | 167823 | 0.879 | lkGap one job loop (pieces, slot, inherited), lkInhWalk one depth walker |
| v3 | 155391 | 0.814 | corner arms read once (lkQa/lkQb), rim inline, lkRd (foot, arc, tangent once), lkJCut(tn, ft), lkF1 once |
| v4 | 149774 | 0.785 | lkMarker once (main's lkMk, fringe's lkAr), lkFringeCut one cover scan, lkFringeSel one lkWinM loop |

Pitfall: GLSL overloads share a name, so tree/callers lump them: a new helper named lkAt (an existing
vec3 lkAt(int, float)) read as lkColour 1130 -> 1948. Name helpers uniquely.
b5.ps1 now measures every step in out\b5\next.txt in the same lock hold.

- v5 (2026-12-07): two-copy call sites folded into 2-trip loops (lkCornerMix's arms, lkRoute's lkMat pair, lkCornerArm's lkWinM pair, lkGap's lkCut pair): main inlined 144322 chars (0.756 of master).
- v6: one segment walk per pixel (lkWalk -> vec4 w = (b+k, b+k+1, u, valid)) shared by lkColourW, lkPaintW, lkDyn, lkPulse, lkTele, lkFanWin, lkFx; lkRoute's dot reads lkOwnC; one lookQ for the label's or the fringe's junction (lkQ0): 139141 chars (0.729).
- v7: layers' vtx: pieceF pair in a 2-trip loop, the pair's pieceD outline test folded into the burial scan's loop (n2 from -2); lkCornerMix's arm walks once: 136316 chars (0.714).
- v8: cutJoin's second pieceF folded into its `it` loop (second trip after the fP gate), and pieceD(m, Q) as the burial loop's first trip: 134733 chars (0.706)
- v9: gfFlowWarp's two gfNoise reads in one 2-trip loop; main's keep scan reads inSector once (a through corner's gate and its sec): 132681 chars (0.695)

Compile ratios (b5.ps1: ctime2, master idx 0 against the step's, three interleaved pairs at once in one Chrome; mean
step / mean master; master's own time moves 211-326 s between runs, so compare ratios, not times):

| step | master ms (3) | step ms (3) | ratio |
|---|---|---|---|
| v2 | 311621 316544 311608 | 265377 268143 269153 | 0.854 |
| v3 | 326104 321632 324178 | 289736 287783 280164 | 0.882 |
| v4 | 231395 231211 231279 | 189873 158945 190913 | 0.778 |
| v5 | 214812 219304 219879 | 170232 169420 173743 | 0.785 |
| v6 | 211396 219282 217016 | 168243 172708 163799 | 0.779 |
| v8 | 220672 219525 219285 | 165518 160879 168636 | 0.751 |
| v9 | 213870 211538 207137 | 152738 157319 159638 | 0.743 |

Pins re-texted for v9 (11 files, 116 tests; gf_home_glsl's two source hashes re-frozen); npm test 3315 passed, build green.

90-minute check (09:12): best measured build v9 at 0.743 of master (not above 0.75): the stage runs on to its 2 h stop.
v1 and v7 were not timed alone. Time does not track chars step for step (v4 0.785 chars 0.778 time, v6 0.729 / 0.779,
v9 0.695 / 0.743: time ~ chars^0.8 end to end); 50 % would need roughly 0.42 of master's chars (~80k).

Pixel A/B: `px.ps1` (under the lock) warms one throwaway profile on both builds (A_4 fill, discarded), then
`stills_tlk.mjs` (K1139's stills.mjs + env TLK, gpuMs in the json) on A_4, L, D_1, gf, fill and border.
Builds: `scripts/preview.ps1 -BuildOnly -Root $env:TEMP\k1456s1b_prev` (master 5cb5604f6, branch working tree),
served by `npx vite preview --outDir <build> --port 5970|5971 --strictPort`.
Pixel A/B of v9 (ae25eb659 working tree = v9 + pins) against master 5cb5604f6, 09:10-09:24 under the lock, one
throwaway profile warmed on both builds first (A_4 fill, also 0 px), RENDERERS=gf SIMT=20 DSF=2, stills at rest:

| link | fill | border |
|---|---|---|
| A_4 | hash same, 0 px | hash same, 0 px |
| L | hash same, 0 px | hash same, 0 px |
| D_1 | hash same, 0 px | hash same, 0 px |

gf pass time at rest (`__knotGf.gpuMs`, last 24 frames, min / median ms; one load per build, not interleaved):
A_4 fill master 7.93 / 8.22 (warm load 9.70 / 9.73), v9 10.66 / 10.92 (warm 10.66 / 11.33);
A_4 border master 7.93 / 8.24, v9 8.36 / 8.47. L and D_1 medians are bimodal (frames ~4-5 and ~15-17 ms), no read.
So v9 is SLOWER at rest on A_4: fill +10 to +34 %, border +3 to +5 % (inferred cause, untested: the 2-trip loops
and the job loop run as loops where master's straight copies were scheduled together; a register or occupancy cost).
The move A/B on A_4 (pulse lit) was not run (out of time).

## S1c (started 09:26:52, 2026-12-07; brief docs/design/K1456_S1c_brief.md)

Rebased on origin/master c1e63da4d (K1718 camera fix, view_gate.mjs). Step commits after the rebase: v1 9a4078b41,
v2 f52a241a5, v3+v4 cca7b770b, v5-v7 80e3ae013, v8 152481596, v9 d70db2e2f (953996024 = pins, 7a2042aa6 = handoff).
Builds: `scripts/preview.ps1 -BuildOnly -Root $env:TEMP\k1456s1c_prev -Ref <sha>`; m on 5970, v9 on 5971 (vite
preview), the step builds on 5972 under /v1/ /v2/ ... (`serve_multi.mjs`).

Tools: `pt.mjs` (one Chrome, one throwaway profile; warm loads of every build x look first, then REPS rounds, the
build order flipping each round; each load: stills_tlk's rest recipe, then `__knotGfOpts.redraw` and N passes of
`__knotGf.gpuMs`); `ptsum.mjs` (per load the FLOOR = mode of 0.05 ms bins; the passes' long tail at 13-21 ms is
GPU-process stalls, it moves the median 0.6 ms between loads of one build, so the floor is the read).

### Step 1 (09:27-09:56, lock held; pt1 = warm + 1 round, pt2 = warm + 4 rounds, same profile, A_4, N 90)
All loads bit-equal view 412.3274541525571 / 61.79675291997904 / 21.56684638155116.

| look | build | floors (r1 pt1, r1-r4 pt2) | medians | 
|---|---|---|---|
| fill | master | 7.95 7.95 7.95 7.95 7.95 | 8.01-8.65 (mean 8.34) |
| fill | v9 | 8.35 8.40 8.35 8.35 8.35 | 8.47-8.59 (mean 8.53) |
| border | master | 7.95 7.95 7.95 7.95 7.95 | 7.98-9.14 (mean 8.40) |
| border | v9 | 8.35 8.40 8.35 8.35 8.35 | 8.41-8.56 (mean 8.47) |

The slowdown is REAL and the same in both looks: floor +0.40 ms (+5.0 %), spread within a build 0.00-0.05 ms (one
bin). S1b's fill 10.7-10.9 was a first-load-after-compile reading (pt1's warm loads: m 9.74, v9 11.24; every later
load sits at the floor). Level = floor within 0.05 ms of master's.

### Step 2 (bisect by the step commits; pt3 = warm loads 09:58-10:12, pt4 = round 1, 10:12-10:29; round 2 cut to
keep the hold under 25 min)
A_4 floors (ms), round 1:

| build | fill | border | cold link (S1b) |
|---|---|---|---|
| master | 7.95 | 7.95 | 1 |
| v1 | 8.05 | 8.05 | not timed (fxc 0.921) |
| v2 | 8.55 | 8.50 | 0.854 |
| v4 | 10.20 (one elevated load) | 8.50 | 0.778 |
| v7 | 8.40 | 8.40 | not timed |
| v8 | 8.40 | 8.40 | 0.751 |
| v9 | 8.40 | 8.35 | 0.743 |

v2 (lkGap's one job loop + lkInhWalk) carries +0.45-0.50; v1 (lkPulse's one lkXF call, lkGap's far-term loop)
+0.10; v3-v9 add nothing (border v4 = v2) and take 0.10-0.15 back. Candidates on v9:
- c1 b09b7b63b = v9 without v2 (`git revert f52a241a5`; the conflict in lkGap resolved to the pre-v2 side, so v5's
  lkCut pair loop in lkGap goes too).
- c2 d0ce66822 = c1 without v1's lkXF call and far-term loop (`git revert 9a4078b41`; both conflicts resolved to
  HEAD, since v3's lkRd already holds v1's "main look's foot once"; the revert's rainbow anchor text fixed after).
Both compile and draw (`cc.mjs`, first loads 124-200 s). Frag sizes: m 124347, v9 128217, c1 127395, c2 127208.
out\m0\0.frag is still master's (a fresh dump of c1e63da4d, out\m0c, is byte-identical).

### c2 measured (one hold 10:48-11:05: pt5 = 2 alternations m/c2/v9, then b5 c2 and a v9 control)
A_4 floors: m fill 7.95 7.95, border 7.95 7.95; v9 fill 8.35 8.35, border 8.35 8.35; c2 border 7.85 7.85 (level),
c2 fill 10.10 then 7.85. The 10.10 load has no pass under 10.0 (38 of 60 in 10.0-10.5); the 7.85 load has 17 in
7.5-8.0, like master's. Same shape as pt4's v4 fill r1 (10.20). Unresolved: c2 fill needs 3+ more alternations,
c2 not first in its round, before it is called level.
Cold link (ctime2, 3 pairs): m0 201.7 195.8 191.2 s, c2 154.1 152.8 145.0 s: pairs 0.764 0.780 0.758, mean 0.768.
v9 control right after: m0 226.6 203.7 227.4, v9 170.2 157.3 174.4: 0.751 0.772 0.767, mean 0.763. So v1 + v2 are
worth about 0.005 of the link on top of v3-v9, and dropping them takes v9's +0.40 ms pass time back.
npm test on c2 (d0ce66822): 5 failed in 3 files (gf_corner_self 2, gf_gap 1, gf_inherit 2): pins S1b's 953996024
moved to v2's text (lkInhWalk, the one job loop); they go back to master's lines for lkGap. Not done. Build not run.
Step 3 not started.
## S1d (started 11:15:08, 2026-12-07; brief docs/design/K1456_S1d_brief.md)

Rebased on origin/master 6a91b0eed (K1646 s3 93a24245f in). The only conflict was gf_home_glsl's digest pin (the
rebase committed it with markers, fixed in c25bfd12f). foldPair, footNear, foldCorner, arcAt in gf_glsl.ts are
byte-identical to master's (fnbody.mjs). c2 after the rebase = 9ba7122e1 (step 1's pins).

### Step 1 (11:16-11:24)
Pins moved back to master's lines: gf_inherit.test.ts whole (2 tests), gf_corner_self.test.ts (SKIP, KEYT gone, LOOP,
NEAR: master's; the v4 fringe line kept as S1b's two lines), gf_gap.test.ts (the job-loop lines: master's; the
fringe ink *= ... aS line kept as S1b's). gf_home_glsl's two digests re-frozen for c2 (app fb16069f..., probe
46017b54...). npm test 265 files / 3318 tests green, npm run build green. No golden touched.
Builds: scripts/preview.ps1 -BuildOnly -Root $env:TEMP\k1456s1d_prev (6a91b0eed, 9ba7122e1); serve_multi.mjs:
m on http://localhost:5970/m, c2 on http://localhost:5971/c2 (stamps checked in the bundles).

### Step 2 (perf lock 11:32-11:47 seq A, 11:52-12:01 seq B; s1d_pt.ps1 -> pt.mjs, A_4, N 90, SIMT 20, DSF 2, profile $env:TEMP\k1456s1d_prof)
Floor = mode of 0.05 ms bins over 90 passes (ptsum.mjs out\s1d_ptA out\s1d_ptB). Order within a round is per look.

| load | order | fill m | fill c2 | border m | border c2 |
|---|---|---|---|---|---|
| A warm r0 | m, c2 | 10.90 HIGH (min 10.87) | 10.85 HIGH (min 10.84) | 8.00 | 7.90 |
| A r1 | m, c2 | 8.00 | 7.90 | 8.00 | 7.90 |
| A r2 | c2, m | 8.00 | 7.90 | 8.00 | 7.90 |
| B r1 | m, c2 | 8.00 | 7.90 | 8.00 | 7.90 |
| B r2 | c2, m | 8.00 | 7.90 | 8.00 | 7.90 |

Four alternations, spread 0.00 on every build and look: c2 sits 0.10 ms under master in every load, both looks.
The one high pair is the warm round's first look (fill), on master (position 1) and c2 (position 2) alike: the
load's (first loads on the profile), not the shader's. Medians (stall-polluted): fill m 8.44 / c2 8.15, border
m 8.56 / c2 8.61 (means of four).

### Step 3 (perf lock 12:06-12:34; s1d_px.ps1, kept profile, RENDERERS=gf SIMT=20 DSF=2; view gate passed on every pair)
Stills at rest (stills_tlk.mjs, m = 6a91b0eed, b = c2 9ba7122e1), out\s1d_px\{fill,border}:

| link | fill | border |
|---|---|---|
| A_4 | hash same, **12 px**, over24 0, max 1 | hash same, **4 px**, over24 3, max 27 |
| L | hash same, 0 px | not shot (run hit its 10 min cap on L's c2 load) |
| D_1 | not shot (run hit its 10 min cap on D_1's master load) | not shot |

A_4 fill: 12 px on a diagonal stripe (865,219)-(876,239) of 3200x1800, inside a purple thread (166/123/179), c2 +1
in one channel each. A_4 border: 3 px at (1837-1838, 664-665) master 21/27/40 (ground), c2 39/47/67 (+18/+20/+27),
plus (1838,666) +0/+1/+1: c2 draws ink at one spot where master does not (pxwhere.mjs).
Move on A_4 with the pulse lit (mv.mjs, clocks 100 / 100.25 / 100.5 / 100.78, both looks; LIT: the pulse moves
883-7647 px between clocks): all eight pairs hash same, **0 px**.
The two caps: L's c2 border load and D_1's master fill load did not finish in the time left (both builds' L/D_1
loads finished in S1b's run on one profile); not diagnosed.

Repeat (s1d_rep.ps1 inside the b5 hold, 12:51-13:00; master, c2, master again in one Chrome, kept profile):
A_4 fill m-c2 **12 px max 1, the same 12 pixels**, m-m2 0 px: c2's, reproducible. A_4 border m-c2 0 px, m-m2
0 px: the first run's 4 px did not come back (a one-off of that run, cause not found).
Cold link not re-measured: the lock queue (K1424 s5 held 12:34-12:51) left no time for b5's ~17 min (dumps for it are
out\m0d and out\c2d via vitest.probe.config.ts; run `b5.ps1 -Step c2d -Base m0d` under the lock).

## S1e (2026-12-07, from 13:01; branch rebased onto 2a2a6e79d, npm test green)

### Step 2: which fold moves the 12 px (perf lock 13:17-13:35; s1e_run.ps1, profile $env:TEMP\k1456s1e_prof, new)
Builds (s1e_build.ps1, served by serve_multi.mjs on 5970): m = 2a2a6e79d, c2 = f570f2a76, A = c2 - v9 (db2dad62b),
B = A - v8 (8995df89c), C = B - v5..v7 (637ea44bc; lkGap conflict kept c2's side), m2 = master again, one Chrome.
A_4 fill at rest, every shot against m (pxcells.mjs: 200 px cells):

| pair | field px | chrome px (2853-3193 x 20-198) |
|---|---|---|
| m vs c2 | 0 | 0 |
| m vs A, B | 0 | 9681 |
| m vs C | 1 (1300,431 max 1) | 9681 |
| m vs m2 (master twice) | **12, the stripe (865-877, 219-239) max 1** | 9681 |

No fold moves the 12 px: master moves them against itself. stripe.mjs reads the stripe in every still so far; it
has exactly two states, sum 129485 (S) and 129498 (H, +1 in one channel each). S1d: master S, c2 H, master again S
(both runs). S1e: m, c2, A, B, C all H, master again S. So master has rendered both, and c2 has shown only H.
In S1e the five H shots were each a cold compile (first gf pass 77-176 s after load) and the S shot loaded its
program from the profile cache (1.9 s); S1d's profile was kept, so whether that split holds there is unknown.
The chrome px: the "Free play" badge and "Link look" toast's text antialiasing, same words (crops viewed); it
changed between shot 2 and shot 3 whatever the build, so it is the page chrome, not the field.

What decides the stripe: the stamp. All five H shots: wall 99-186 s, settle lag 18.6-30.0 s (S1d's c2 shots: wall 128-130 s,
lag 20.6-29.0 s); all S shots: wall 32-34 s, lag 1.0 s. A cold shader compile stalls the frames, the load settle
drops sim time (K147), and gf's first pass comes late; the physics hash at SIMT 20 is the same either way, so the
render keeps some state from the load outside the hashed physics (not found; ledger residual).
**The sentence:** no fold moves the 12 px; they follow the load, not the build: a shot whose first gf pass came after
a cold compile draws the stripe one way, a shot whose program loaded warm the other, master against master included.
Fix in the probe, not the shader: stills_tlk.mjs PRELOAD=1 (s1e_run.ps1 sets it) loads each page to its first gf pass,
then loads it again, so every shot takes the warm path. The cold A/B of both builds is bis1's m vs c2: 0 px.

### Step 3 stills (PRELOAD=1; s1e_seq.ps1 holds; profile $env:TEMP\k1456s1e_prof)
h1 (lock 13:48-): A_4 fill: m vs c2 **0 px**, m vs m2 0 px; all three S, lag 1.0-1.1 s. (Preloads were cold again,
85-98 s: the profile cache had not kept them; the reload's first pass came 1.2 s after load.)
h1 cont.: A_4 border m vs c2 **0 px**; L fill m vs c2 **0 px** (view gate passed, hash same; stamps lag 0.8-1.1 s,
all warm). Lock released 14:03:23. mv.mjs got PRELOAD=1 as well (same warm-path load).
Checks on the candidate (HEAD src = c2 = f570f2a76's): npm test green after the rebase (265 files, 3318 tests);
npm run build green (14:0x); foldPair / footNear / foldCorner / arcAt bodies IDENTICAL to master's (fnbody.mjs).
Shader dumps: out\c2e (today's c2) equals out\c2d byte for byte, all 12 programs, and master's render/core/ui
source is unchanged since 6a91b0eed, so b5 runs on out\m0d against out\c2d.
h2 (lock 14:03:26-14:14:39): L border m vs c2 **0 px**; D_1 fill **0 px**; D_1 border **0 px** (hash same, view gate
passed). No load hit its cap. Load path in every h1/h2 run: master's preload reached its first gf pass in 1.7-2.0 s
(program from the profile cache), c2's in 79-86 s (a cold compile, in every new Chrome on the same profile), and
each reload 1.5-1.9 s after; in A_4 fill master again AFTER c2 was cold too (98 s). So the profile cache keeps
master's program across Chromes but not c2's, and c2's compile evicts master's within a Chrome (hold 4's order
check loads c2 first). With PRELOAD every shot is a warm-path load either way.
**Stills at rest, all six: 0 px** (A_4, L, D_1 x fill, border).

### Cold link (b5.ps1 -Step c2d -Base m0d: idx 0, three interleaved pairs linked at once, new profile)
r1 (lock 14:14:41-14:18:47), ms: m0d 245105, 244214, 229754 (mean 239691); c2d 206606, 205946, 209726 (mean
207426). **Ratio 0.865** (pairs 0.843, 0.843, 0.913). Bar: at most 0.85. S1c's c2 vs m0 (older master, idx 0 4052
bytes shorter): m0 201700, 195751, 191166 (196206); c2 154139, 152778, 144984 (150634): 0.768. Both builds grew
by the same 4052 bytes of master's source, master by 33 s and c2 by 57 s. r2 (c2d again) and a control (S1c's c2 vs
m0, today) queued: s1e_b5x2.ps1 (out\b5\c2d_r1.txt, c2d_r2.txt, c2_s1e.txt; c2_s1c.txt is S1c's).

### Hold 4 (lock 14:18:52-): A_4 move with the pulse lit (mv.mjs, PRELOAD=1)
Move e197 (mentr_b -> node_279), pulses 3 -> 3, views bit-equal. Lit: master's frames differ across clocks (fill
4511 / 6564 / 7647 px, border 883 / 1611 / 2258 px against t100). **m vs c2: 0 px on all eight pairs** (fill and
border x t 100, 100.25, 100.5, 100.78; hash same). mv took 10.6 min (14:18:52-14:29:31).
Floor pass-time A/B (s1d_pt.ps1 -Warm 0 -Reps 2, 90 passes per load; ptsum.mjs; 14:29:31-14:38:43). Floors (mode of
0.05 ms bins), r1 / r2: **border c2 7.90 / 7.90, m 8.00 / 8.00; fill c2 10.85 / 7.90, m 10.90 / 8.00.** r1 fill's
raised floor is both builds' (the alternation right after c2's cold compile, ready 76 s); within every alternation c2
is at or under master. Level in both looks, as S1d (7.90 vs 8.00). Order check skipped (no room left in the hold).
r2 (lock 14:38:47-14:42:53): m0d 245225, 242892, 242506 (mean 243541); c2d 208317, 205336, 200407 (mean 204687):
**0.840** (pairs 0.849, 0.845, 0.826). **r1 + r2, six pairs: m0d 241616, c2d 206057: ratio 0.853** (mean of pair
ratios 0.853). Control (14:42:53-14:46:39), S1c's own pair c2 vs m0 today: m0 223476, 224813, 222297 (223529); c2
194570, 185217, 193856 (191214): **0.855**, against 0.768 in S1c. So today's conditions moved the same two sources'
ratio by 0.09; c2d's 0.853 is the same as today's 0.855 for S1c's pair: the new master code costs c2 no more than
master, and the bar (0.85) sits inside the ratio's day-to-day drift. Cause of the drift not found (inferred: other
load on the machine while six programs link at once; S1c's master took 196 s, today's 224 s for the same source).

## S1f (started 14:49:23, 2026-12-07; brief docs/design/K1456_S1f_brief.md; source unchanged from b18e569ff)

Tools: visits.mjs (N new headed Chromes on one profile, each loads A_4 fill rp=gf to `__knotGf.stats.passes > 0`,
closes cleanly, waits 10 s, measures the profile's cache folders; "a,b" bases alternate builds per visit),
s1f_run.ps1 (one run, fresh profile `$env:TEMP\k1456s1f_p_<tag>_r<rep>` or refuses), s1f_seq.ps1 (one perf-lock
hold per run), s1f_table.mjs (rows below). Builds in `$env:TEMP\k1456s1f_b`: m = 2a2a6e79d (master), c2 = b18e569ff,
served by serve_multi.mjs: m alone on 5970, c2 alone on 5971, both on 5972 (index.html checked byte-equal to the build).

### Step 1: each build alone in its own fresh profile and origin (lock 14:52:28-15:03:20)
Time from goto to the first gf pass, s (load event in brackets); GPUCache after the visit.

| run | v1 | v2 | v3 | GPUCache |
|---|---|---|---|---|
| m r1 (5970) | 101.92 cold | 2.344 | 2.286 | 5.98 MB, 12 files |
| c2 r1 (5971) | 88.863 cold | **2.087** | **2.025** | 6.02 MB, 12 files |
| m r2 (5970) | 94.83 cold | 1.982 | 1.991 | 6.07 MB, 13 files |
| c2 r2 (5971) | 84.287 cold | **2.111** | **2.039** | 5.94 MB, 12 files |

Bar: c2's v2 and v3 within 1.5x of master's warm mean in the same repeat: r1 3.47 s (c2 0.90x, 0.87x), r2 2.98 s
(c2 1.06x, 1.03x). **Done holds: c2 keeps its program across Chromes, as master does.** Every visit: worker
'compiling', warmed 1, ready 1/1. GPUCache sizes are the blockfile cache's preallocated files (data_3 4.01 MB in
every profile), so they do not measure the programs; the largest external entry is 145 KB (m) / 137 KB (c2).

### Extra: both builds in ONE fresh profile and ONE origin (5972), visits alternate (lock 15:04:06-15:07:49)
| run | v1 m | v2 c2 | v3 m | v4 c2 | GPUCache |
|---|---|---|---|---|---|
| mc r1 | 96.42 cold | 79.149 cold | **2.373** | **2.375** | 6.15 MB, 14 files |

Observed: two builds sharing one profile and one origin keep both programs; each is warm on its second visit.
So S1e's "c2 cold in every new Chrome, master warm" does not come from c2, and not from two builds sharing a
cache as such. S1e's profile (`k1456s1e_prof`, deleted) had held m, c2, A, B, C and master again (A_4/L/D_1, fill and
border) before h1. Inferred, not tested: with that many programs in one profile, Chrome drops some on load (the
GPU process's in-memory program cache, 6 MB by default, filled from disk in a fixed order), and c2's was among the
dropped. Test if it matters: replay S1e's build set into one fresh profile, then visit m and c2 again.
