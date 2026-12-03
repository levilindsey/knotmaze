# K1604 s17 notes

Start 11:14 (2026-12-02), hard stop 13:14. Worktree `.claude/worktrees/k1604-s17`, branch `k1604-s17` off d2f8e1513.

## Step 1: diagnosis at A_3 (1042,1527)

Data: the s16 worktree's captures `s16/out/s16b/A_3` (= master minus K1656 s1) and `m16b/A_3` (pre-s16 master);
the mirror's diag `s16/out/dg16_a3hook.json` (gapmir16 --diag, stage-16 env, mode s14) and bake `s16/out/bake16_A_3.json`.
Tools here: diag17.py (scene near a place), dgsum17.py (which term cuts each border px), labmap17.py (label map).

### Observed (scene_gf.json)

- x182 at px (1088,1526): c43 s46.174 OVER c43 s26.701. The real self-crossing of the hook.
- x181 at (1117,1577): c43 s24.588 OVER c43 s47.697 (self). x180 also a self-crossing further out.
- x61 at (1032,1488): c7 s3.843 OVER c43 s44.508 (different chains).
- x62 at (997,1531): c43 s29.492 OVER c7 s5.159 (different chains).
- j58 (1026,1554): c43 s28.60 through, c23 s0 end. j59 (1060,1513): c43 s45.39 through, c23 s0.87 end.
  j26 (974,1427): c43 s42.51 through, c7 s0 end. c23 is a 0.87-long bridge from j58 to j59.

### Observed (mirror diag on s16b, border px with cut > 0.05)

- Cut 1, the faded stroke at the upper left: c23's upper-left border, arc 0.47..0.98, px x 1034..1045 y 1508..1525,
  cut by the inherited far term of over O=c7 (63 px above the depth gate, 14 px below via the taper).
- Cut 2, the hook-tip curl: c23's lower-right border at its j59 end, arc 0.69..0.85, px x 1062..1070 y 1527..1535,
  cut by the inherited far term of over O=c43 (29 px above the gate, 11 below via the iTp taper, 6 other).
  Pre-s16 master drew a dark curl there, s16 greys it.
- x182's own gap: the slot far term on c43's under pass (lower border, arc 27.47..27.68, px 1064..1071 / 1550..1557, 32 px).
- x61's own gap on c43 near arc 45.0 (slot cS=7); x62's on c7 arc 4.56..4.73.

### Observed (mirror bake, E=23 arms)

- x61 @ j59: O=c7 U=c43, ds -0.885, tLast 1.163, tEnd 0.9, 32 entries, mc 1. -> cut 1 (different threads: keep).
- x63 @ j58: O=c7 U=c43, ds 2.98, tEnd 0.232, 8 entries, mc 0.
- x182 @ j58: O=c43 U=c43, ds -1.901, side L, tLast 1.172, tEnd 0.9, 32 entries, mc 1. -> cut 2.
- x181 @ j59 skipped (E never within reach of O, dMin 1.35).

### Inferred

Cut 2 is the bogus second gap. The arm (x182, j58) gives the bridge c23 a window under O=c43 because c23 starts on
the under pass (c43 s28.6, 1.9 from x182). Its rows reach O only at c23's OTHER end, where c23 joins c43 itself
(j59, c43 s45.39, 0.78 before the over point s46.17): the nearest point on O there is c23's own attachment, the same
thread, not the over pass. So the window measures the thread against itself away from the real crossing.
Cut 1 is c23 inheriting x61 (c7 over c43), a crossing of two different chains: it stays.

## Step 2: the rule

In `gfInheritRows`: an inherited row (an E vertex) whose nearest point on O is E's own attachment to O (a junction
where E ends and O has an arm) is not under O: drop it. To test: which rows of x182@j58 go, and that no arm of a
different-thread crossing changes (diff of the inherit table per arm).

### As built (4d0c9fa15, `gfInheritRows` in gf_inherit.ts)

At a SELF-crossing only (O == U): a row of E whose nearest point on O lies nearer, along O, to one of O's arcs at a
junction where E and O both have an arm (E's own attachment to O) than to the crossing's over point oS is not in
reach. The per-(E, C) junction arcs are gathered once per call (`ownAt`); the arm memo keys on them too (`own`).
A first version applied it to every O: inh17 showed it changed arms at two-chain crossings (A_3 x104, A_4 x20 x72
x141 x173 x185 x245 x258 x335, A_6 x99 x114 x117 x329 x345), against the brief: restricted to O == U.

inh17.mts on the s16b captures (rows old -> new; every changed arm SELF; cache path = no-cache path):
- A_3 arms 92 -> 89: x182 c43 E c23 32 -> 0 (1045,1535) THE HOOK; x57 c6 E c24 30 -> 0 (873,696) (near Levi's
  "leave them" A_3 (870,704)); x71 c9 E c27 28 -> 3 (877,1037); x337 c75 E c78 30 -> 0 (1844,1306).
- A_4 arms 106 -> 102: x41, x47, x193 (1972,1291, near "leave them" A_4 (1950,1287)), x337, x343, x359, x360.
- A_6 arms 105 -> 102: x45, x217, x332, x346, x347, x355.

npm test green (3279 passed, 8 skipped); npm run build green.

## Step 3: captures (run17.ps1 under the perf lock)

Before d2f8e1513 (b17: A_3/A_4/A_6 at m0's views and hashes, the rest at their first hash), after b328cf0d0 (a17,
pinned to b17's views and hashes), a17r = after again on A_3, A_4; gw on A_4 B A B A (gwms12, 30 s).

Hold 1 (lock 11:38:13-11:55:41; A_5 A_6 A_7 A_a A_c A_d L, gw): before/after hashes and views equal on all 7.
m0's s14 hashes for A_3/A_4 (2dd49148, c4e98293) are no longer reachable (the build lands on 9df9cb02 / 264ab6b7 and
the pinned capture reload-looped): m0 cap.log renamed cap_s14.log, so A_3/A_4/A_6 pin the view only. A_3, A_4 and the
D mazes re-queued as hold 2.

| maze | px > 8 | px > 0 | places | changed arms |
|---|---|---|---|---|
| A_5 | 71 | 126 | 2 | SELF only |
| A_6 | 0 | 0 | 0 | |
| A_7 | 0 | 0 | 0 | |
| A_a | 36 | 48 | 2 | SELF only |
| A_c | 0 | 0 | 0 | 4 SELF arms, no px |
| A_d | 47 | 54 | 3 | SELF only |
| L | 0 | 0 | 0 | |

0 misses (no place without a changed SELF arm within 60 px). A_4 gap window (gwms12, gwMs p50/p90): before 12.4/15.2
and 12.6/15.5, after 12.5/15.8 and 12.6/14.9: level.

Rows viewed (pages/part_1.png, part_2.png):
- A_5 (1665,569) x323, A_d (1819,1163) x55: darker after: a bogus grey fade on a bridge's border becomes solid ink,
  like the A_3 target (the V corner joins; the hook's end is solid).
- A_a (1720,575) x332: a small notch inside a curl changes (10 px darker). A_d (905,1456) x306: 1 px.
- A_5 (1020,557) x30, A_a (2114,922) x217, A_d (2155,209) x102: LIGHTER after (more cut). See "The lighter places".

## Hold 2 (lock 12:02:43-12:09:43): A_3, A_4, D_1..D_a on master's maze

A_3's link no longer builds the hook's maze on master: K1636 (a547b40e0, "the generator never builds a loop-mouth
splice") changed A_3's generation after s16 (85 chains, 349 crossings, 164 junctions against s16b's 86 / 350 / 166;
landed hash 9df9cb02, not m0's 2dd49148), so b17/A_3 at (1042,1527) is a different picture. A_4 likewise (264ab6b7).
The hook therefore gets its own A/B on probe builds without K1636's src (below).

diff17 on all 19 mazes (out/diff17_master.txt; places17_master.json): 22 places, 0 misses (every place within 60 px
of a dropped SELF arm), hashes and views equal on all, same-build repeat a17r vs a17 on A_3 and A_4: 0 px.
D_1 13 px > 8, D_2 1, D_3 1, D_4 0, D_5 2, D_6 0, D_7 1, D_8 3, D_9 2, D_a 4; A_3 6, A_4 5. No changed px at
Levi's "leave them" places on master's mazes (their arms are not in master's A_3 / A_4 any more).

Sheet: out/pages/master.html (master_1..4.png), all 22 rows viewed:
- Darker, the target class (a bogus break or grey fade on a bridge's border becomes solid ink): A_5 (1665,569) the
  V joins; A_d (1819,1163) the hook's break closes; D_1 (1564,470) a break in one thread with nothing over it closes.
- 1-10 px, not visible at x8: A_3 x3, A_4 (2008,277), A_a (1720,575), A_d (905,1456), D_2, D_3, D_5, D_7, D_8 x2,
  D_9 x2, D_a x2.
- Lighter: the three below.

## The lighter places (observed in the mirror, gapmir17 + cmpdg17, K17_OWN 0 vs 1)

All three are the hook's shape: a short bridge E (c7 1.02 long on A_d, c29 0.90 on A_5, c16 0.87 on A_a) joining
two junctions on one chain O, with two self-crossings of O at its two ends (A_d: x102 over near j21, under near j22;
x103 under near j21). The dropped arm (x102 / x30 / x217) had a ZERO window (wm 0..0.1, mc 0) on E's border at the
other end; in the mirror's per-over-chain inherited map it held O's slot there. With it gone, the window of the
OTHER self-crossing (x103 / x31 / x225, mc 1) supplies O's slot on those pixels and cuts (A_d: 21 px moved, all
x102 -> x103; A_5: 23 px, x30 -> x31; A_a: 60 px, x217 -> x225, some darker, some lighter).
Inferred, from the crops: that window is the far side of a real self-crossing's under gap (E branches off U 0.84-1.05
from that crossing's under point), so after the change both sides of that gap fade (A_d: the hook's end reads as
passing under the diagonal stroke instead of ending). It follows the rule as written; whether it reads right is
Levi's call.

## Hold 3 (lock 12:11:31-12:14:55): the hook's maze, on builds without K1636

Before 1a5f63138 (d2f8e1513 with K1636's src reverted), after 2bf3d7118 (b328cf0d0 the same): A_3 lands 136095e9
and A_4 bcd978e9 on both, views equal; repeat a17hr vs a17h 0 px on both. inh17 on b17h: A_3 arms 94 -> 91
(x57, x71, x182 THE HOOK 30 -> 0 rows, x337), A_4 106 -> 99 (x24, x41, x47, x193, x337, x343, x359, x360), all SELF.
diff17 (out/diff17_hook.txt, places17_hook.json): 10 places, 0 misses, 0 lighter px anywhere but 3 (A_4).
Sheet out/pages/hook.html (hook_1, hook_2), all 10 rows viewed:
- A_3 (1042,1527) the hook, first row: 8 px darker. With K1656 s1 on master, cut 2 was already down to a small grey
  notch on the curl's inner edge (s16b, without K1656, greyed 32 px there); the notch closes. The hook now draws one
  gap at its real self-crossing x182 (the under border's fade at (1068,1553)); the other fade nearby is x61, c7 over
  c43, two threads: kept. out/dov_hook_A3.png.
- A_4 (850,707) x360, 50 px, and A_4 (1305,1629) x337, 49 px: two fades at one twist become one (the bogus one at
  the corner joins solid): the target class, visible at x3.
- Levi's "leave them" places: A_3 (866,719) x57 7 px darker (the V's inner join; the stroke-end fade stays),
  A_4 (1956,1282) x193 12 px darker (a notch at the curl's top closes; the left fade stays). Both change, slightly.
- 1-4 px: A_3 (869,1021), A_3 (1830,1294), A_4 (946,580), (842,1545), (949,1636).
