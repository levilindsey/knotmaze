# K1646 s3 notes (spike, A_4 1838,661)

Start 20:39:53 (stop by 22:39). Worktree k1646-s3 off 87ed66338. Tools copied
from the k1646-s2 branch (s2 tools in this dir, s1 tools in `s1/`); captures
for mirror work: k1646-s2 worktree `.claude/probes/K1646/s2/out/m/<maze>`
(master 183c455cd).

## Step 1: what the spike is (observed)

- winmap (mirror, colour by source): every ink px at the spike is one term,
  kind1 c40 side +1 (chain 40's band). No corner record anywhere near.
- legs.mts c40: an inverted-U hairpin; left leg v931-935 near vertical,
  right leg v942-946 about 30 deg off it; below the hole tip X (1840,672)
  both legs splay outward. Pure distance: ink band past X up to y 657.
- pix.mts terms per piece (out/pix_spike.txt):
  - (1838,664) paper: p0 = c40 s 75.37 (lo 927 hi 947: BOTH legs, one piece),
    buried by p1 = c40 s 76.64 (lo 948 hi 949): the right leg's run past
    sigma from the left leg's s (|ds| 1.27 > sigma 1.257) is ANOTHER PIECE of
    the same chain on the same surface 120; q inside its tube (dm 0.92).
  - (1838,662) ink: p0 s 75.41 (lo 927 hi 948), p1 (lo 949) dm 1.08: unburied.
  - so the mitre past X is buried where the other leg's nearest run is
    piece p1 and inked where it is folded into p0: the cut follows the sigma
    boundary, not geometry, and leaves the mitre's far end standing (the
    spike) above a paper notch (1837-1839, 664-666).
- A_3 clean Vs (out/pix_a3_*.txt): (1696,231) c2 lo 4..34, (1899,1370) c34
  lo 75..101, (1550,1616) c70 lo 681..701: the whole wedge is ONE piece of its
  chain, no other piece of that chain in the list: the full mitre, unburied.
- Difference a rule can stand on: the spike's fold is SPLIT by sigma (its
  other leg runs on as another piece of the same chain and surface, which
  buries part of the mitre); the clean Vs' folds are whole.

## Step 2: the rule (mirror, eval.ts), 21:20

- What the s27 burial at the notch is: p1 (c40 segs 948-949) is the right
  leg's own continuation past the sigma window (seg 948's nearest point is
  its start vertex, s 76.64 > ps 75.37 + sigma); its capsule holds q where
  p0's segs 946-947 (the same leg) already do. One piece never buries its
  own fold (foldD only at a junction), so the cut is the sigma window's,
  not the geometry's.
- Tried a round cap at the hole's tip X (bury the corner past W of X)
  gated on "the fold is split": (a) contiguous other piece at p: never
  fires at the seam's far end (one piece there); (b) linearized arc gap at
  X > sigma: fires at the spike, but A_3's clean V (1696,231) straddles
  sigma (gX 1.22-1.26) and loses a px at (1697,233); (c) Newton-exact X:
  the spike's gap AT X is 1.13 < sigma (clean V ~1.22): does not fire.
  So "split at X" is not geometry; no threshold-free gate for the far end.
- Rule kept (foldPair, s27 loop): where m is a piece of j's own chain
  contiguous with it (segment arc ranges within sigma) and p sits in the
  corner of the fold they make (foldCorner: X by Newton, p within the
  mitre length W / cos(phi) of X), m buries j's band only by its FILL
  (p within h - W of m), as the one piece would. Only un-buries (the
  union test is inside the outline test), so it cannot remove ink.
- Mirror: A_4 spike: notch filled, the corner is one whole mitre up to
  657 (length ~15 px = 2.3 W, under SVG's default mitre limit 4);
  A_3 clean Vs (1696,231), (1899,1370), (1550,1616): 0 px changed.
  Picture: out/mir_spike2.png (capture | master | foldPair, x6);
  out/mir_spike.png is the round cap (b) for comparison.

## Step 2: GLSL port, 21:20

- gf_glsl.ts: footNear, foldCorner, arcAt, foldPair (after foldD) and the
  s27 line in layers() and KO_PIECES (identical text). Laps are integer only
  (pmod, no floor of a division: paint_ring_lap's reviewed-site test); eval.ts
  changed to the same integer laps (A_4 spike box: 0 bytes changed).
- zb route (ZB_LOOPS[0]) accepts the optional foldPair line: it only lowers
  the burial, so P0's bound stays exact.
- Re-froze gf_home_glsl's two source pins (app 461bd8c8..., probe 440371b5...).
- Previews: 5955 = 87ed66338 (master), 5956 = 360992c59 (candidate), root
  $env:TEMP\k1646s3pv. census.ps1 runs both tags under the perf lock.

## Step 3: census, 21:34

- census.ps1 under the perf lock (owner k1646-s3): tag b = 87ed66338 on
  5955 (21:19-21:26), tag f = 360992c59 on 5956 pinned to b's views and
  hashes (21:27-21:34). All 10 mazes: f's hashes = b's, lost contexts 0.
- places.py b f (out/places_bf.txt): A_4 8 px at 1 place (1838,665); the
  other nine mazes 0 px. cls.py (out/cls_bf.txt): 1 place, class "named
  place: spike", lost 0, gain 7.
- Sheet: out/spike_x8.png (the one changed place; viewed). Before: notch
  (1837-1839, 664-666) under a detached thin spike up to y 660. After: one
  whole pointed mitre, tip at the same y 660, both borders whole.
- crops.py: out/spike_before_x8.png, out/spike_after_x8.png,
  out/a3_cleanV_{before,after}_x8.png and out/spike_vs_cleanV_x8.png
  (before | after | A_3's clean V at (1696,231), all x8): the after is the
  same kind of pointed mitre A_3's clean Vs draw.
- npm test: 264 files passed, 2 skipped (3314 tests). npm run build: built.

## Timing, 21:34-22:17 (perf lock, owner k1646-s3)

- timing.ps1 (passms on A_4, 5955 master vs 5956 candidate, two page orders,
  then tbench): run 1 two rounds (out/lock_t_r2.log), run 2 three rounds
  (out/lock_t.log). gf pass GPU p50, warm rounds: master 7.972-8.098 (8
  runs, about 7.99), candidate 8.036-8.076 (8 runs, about 8.05): +0.06 ms,
  0.75%, the same sign in every pair. Two cold rounds per run read 10-11 ms
  on either side (clock state). Means 9.6-12.7 both sides (the p90 tail,
  16-20 ms both sides): level. compose 0.115 both.
- Table build (tbench, n 40): 25.33 / 24.88 ms, then 24.73 / 24.32 ms
  (master / candidate): level (tables.ts is untouched).
- Servers stopped 22:18, $env:TEMP\k1646s3pv deleted (no junctions left in
  it; main and worktree node_modules checked intact).
