# K1604 stage 15: keep version 1's gradual fade, stop it cutting borders it should not (rp=gf)

Read first: `K1604_s14_brief.md` with its `## Handoff (stage 14)` on branch `k1604-s14` (211fb5f44). Your
base is **version 1, d8312b3a9** (`lkInhRz`: the inherited far term tapers in below its depth gate), not the
branch tip (versions 2 and 3 are dropped: removing cut only moves the hard edge). Tools:
`.claude/probes/K1604/s14/` (captures, sheets, on/off-arc counts, digit maps, the mirror's `--diag`).

## Known (stage 14; pages viewed by the coordinator)

Version 1 turns the hard steps into gradual fades at rows 11, 13, 17 and at K1635's A_4 x106, A_3 x298,
A_4 x61, A_3 x348, and at most other changed places. It also adds cut where master had none, which removes
border that must stay (a rule: never remove a thread's border):
A_3 (870,704) V corner, (1042,1527) hook; A_4 (2035,150) loop bite, joins (1221,563), (1778,1579),
(2022,543); A_6 (899,843), (883,1015), (1500,1098), (1274,1156), (883,1544); suspicious: A_4 (1103,162),
(1950,1287), A_6 (2288,653). Depth and piece kind do not separate these from the good places (handoff).

## This stage

1. **Find what does separate them, observed**: at each broken place and at each good place (rows 11, 13, 17,
   the four K1635 places), what the far term does just above the gate on the same thread, how far along the
   arc the place is from the crossing, which thread the cut border belongs to, whether a hard step existed
   on master there. State the separating signal with its values at every listed place in one table.
2. **Guard version 1 in `src/`** so it adds cut only where it continues a fade that master already starts
   (the hard step), and nowhere else. Done when: the good places keep version 1's look within noise; every
   broken and suspicious place equals master (0 px over 6 levels within 60 px); rows 2, 5, 6, 9 unchanged;
   0 px against master off the flagged arcs.
3. **Pages, viewed by you**: `master | stage 15`, medium x3 and close x8, at rows 2, 5, 6, 9, 11, 12, 13, 17,
   the five K1635 places, every broken and suspicious place above, and every other place over 20 px changed
   on A_3, A_4, A_6. One line each on what you see. Row 12's square pale end (shared with rows 5 and 6) is
   out of scope: leave it.
4. Numbers: on/off-arc px against master; `gwMs` p50 and builds per 30 s on A_4 (within 10%, perf lock); the
   tier's first draw under 100 ms warm. `npm test` and `npm run build` green.

Bounds: no `discard` inside a value-returning GLSL function; the bake stays split; the under pass keeps its
width and heading. If no signal separates the places, say so with the table and stop: do not ship a guard
tuned place by place.

## Done

Verdict first: ready to land, yes or no. The signal in two sentences, the table, the page paths with your
readings, the numbers, tests and build, what is left.

## How to work

`Get-Date` first. PowerShell. New worktree `...\worktrees\k1604-s15`, branch `k1604-s15`, from
`origin/master`; bring version 1 with `git checkout d8312b3a9 -- src test` and the tools with
`git checkout k1604-s14 -- .claude/probes/K1604/s14 .claude/rules` (check `git diff origin/master --stat`
shows only those). Copy the untracked captures you need from the k1604-s14 worktree's `out/`.
`node_modules` as a directory junction to the main checkout's (never `npm install`). Write only inside your
worktree. Read code through the shell in line ranges; the Read tool only just before an Edit, and for
images. Real-time Chrome only; every timing under the perf lock (`scripts/perf_lock.ps1`; read a lock
before touching it, never delete another owner's), one at a time, ports 5715 to 5719; refuse a busy port and
check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers, Chromes and probe processes before you stop.
Commit WIP at every milestone, the first within 30 minutes, and after any compaction (`git add -f` for probe
tools, never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the
phone. Helpers on sonnet, mechanical work only. Keep context small.

## Stop rule

Stop when every Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief and `git log`. Order of value: the signal table, the guard, the viewed pages, the numbers. On
stopping: commit WIP, append `## Handoff (stage 15)` here, commit, and report as under Done, plus a
`Ledger items` list and the handle fields.

## Handoff (stage 15)

**Verdict: not ready to land. No signal separates the places, so no guard was built (the brief's no-signal
stop).** `src/` is version 1 (d8312b3a9) unchanged; tools in `.claude/probes/K1604/s15/` (committed),
outputs in its `out/` (untracked).

The signal. Five of the broken places are joins (a4j1221, a4j1778, a4j2022, a6_883a, a6_1274): E merges
into O there. They match the good places on every measured quantity: master's hard step on E's ink, sin
E,O 0.24 to 0.40, the arc from the crossing, the depth margin, and every bake field (a4j1778's bake record
is within 0.06 of r11's on sinE, dJ, cJ and ds). Two principled rules separate the other nine broken or
suspicious places: no master cut nearby (a4loop, a6_899, a6_1500, a6_883b, a4_1103, a6_2288), and E and O
inks touching (dEO, E's centreline to O's, below 2H = 0.8: a3V, a3hook, a4_1950). The joins' dEO overlaps
the good places' (0.67 to 0.85 at version 1's adds vs 0.80 to 0.92). Five small groups at broken places
(a3V-O64, a3hook-O7, a6_883b-O83, a6_1274-x272, a6_2288) match the good places on every column.

Table (`tab15.py` > `out/tab15.md`; mirror `gapmir15 --diag` in mode s14 = d8312b3a9, HF 30, against the
stage 14 captures `s14/out/{mnow,s14}`). Column meanings:
- "v1 px": real pixels where version 1 differs from master by more than 2 levels, for this group.
- "master cut": master's cut px (cut0 >= 0.25, e > 0), and in brackets the px that would be ink without
  the cut (ink0 > 0.5) and are pale in master.
- "hard step": master cut px next to a gate-blocked px (cut0 >= 0.25), with the same on-ink count.
- t: the arc along E. "arc O": |sN - sX|. The cut border is always E's (the end arm), on the side facing x
  along U.

| place | class | E / O / x | v1 px | master cut (on ink) | hard step (on ink) | t | arc O | sin E,O | dEO at master cut | dEO at v1 adds |
|---|---|---|---|---|---|---|---|---|---|---|
| r11 A_3 (1321,1497) | good | E20/O44/x166 | 15 | 71 (48) | 5 (3) | 0.26-0.34 | 0.73 | 0.23 | 0.81 | 0.86-0.88 |
| r12 A_3 (1854,1526) | good | none | 2 | | | | | | | |
| r13 A_4 (1299,225) | good | E38/O59/x301 | 95 | 47 (36) | 8 (7) | 0.00-0.37 | 0.96 | 0.15 | 0.80 | 0.80-0.85 |
| r17 A_4 (2264,439) | good | E56/O3/x22 | 73 | 64 (38) | 8 (6) | 0.11-0.42 | 0.99 | 0.19 | 0.81 | 0.82-0.88 |
| k106 A_4 (2111,374) | good | E20/O36/x118 | 48 | 18 (7) | 3 (1) | 0.47-0.85 | 0.91 | 0.06 | 0.91 | 0.88-0.90 |
| k106 A_4 (2111,374) | good | E20/O36/x106 | 29 | 93 (56) | 5 (3) | 0.41-0.58 | 0.82 | 0.28 | 0.85 | 0.88-0.92 |
| k298 A_3 (1693,617) | good | none | 0 | | | | | | | |
| k61 A_4 (1290,1615) | good | E26/O5/x61 | 96 | 65 (43) | 8 (6) | 0.27-0.67 | 0.95 | 0.14 | 0.82 | 0.82-0.88 |
| k348 A_3 (1380,835) | good | E38/O84/x348 | 36 | 98 (64) | 6 (4) | 0.44-0.61 | 0.90 | 0.15 | 0.84 | 0.86-0.89 |
| r2, r5, r6, r9 | keep | none | 0 | | | | | | | |
| a3V A_3 (870,704) | broken | E24/O6/x57 | 37 | 13 (11) | 8 (7) | 0.53-0.78 | 0.78 | 0.88 | 0.27 | 0.26-0.48 |
| a3V | broken | E24/O64/x56 | 8 | 11 (3) | 3 (1) | 0.45-0.49 | 0.72 | 0.11 | 0.91 | 0.90 |
| a3hook A_3 (1042,1527) | broken | E23/O7/x61 | 14 | 46 (18) | 3 (1) | 0.41-0.54 | 0.68 | 0.06 | 0.90 | 0.90 |
| a3hook | broken | E23/O43/x182 | 9 | 34 (23) | 10 (6) | 0.61-0.83 | 0.71 | 0.97 | 0.42 | 0.34-0.56 |
| a4loop A_4 (2035,150) | broken | E10/O46/x245 | 51 | 0 | 0 | 0.55-0.70 | 0.89 | 0.72 | - | 0.21-0.32 |
| a4j1221 A_4 (1221,563) | broken | E61/O1/x7 | 40 | 134 (34) | 10 (7) | 0.71-0.90 | 0.88 | 0.40 | 0.68 | 0.74-0.80 |
| a4j1778 A_4 (1778,1579) | broken | E18/O41/x94 | 62 | 83 (8) | 10 (1) | 0.21-0.64 | 0.97 | 0.24 | 0.67 | 0.67-0.78 |
| a4j2022 A_4 (2022,543) | broken | E49/O36/x121 | 74 | 117 (42) | 9 (8) | 0.64-0.89 | 0.75 | 0.30 | 0.75 | 0.78-0.85 |
| a6_899 A_6 (899,843) | broken | E80/O79/x346 | 49 | 0 | 0 | 0.27-0.51 | 0.88 | 0.96 | - | 0.48-0.71 |
| a6_883a A_6 (883,1015) | broken | E15/O52/x228 | 41 | 42 (27) | 10 (8) | 0.24-0.45 | 0.84 | 0.29 | 0.81 | 0.74-0.79 |
| a6_883a | broken | E15/O79/x347 | 27 | 19 (3) | 2 (1) | 0.23-0.47 | 0.99 | 0.64 | 0.88 | 0.56-0.79 |
| a6_1500 A_6 (1500,1098) | broken | E17/O75/x332 | 49 | 0 | 0 | 0.62-0.85 | 0.83 | 0.91 | - | 0.27-0.48 |
| a6_1274 A_6 (1274,1156) | broken | E14/O79/x231 | 93 | 61 (24) | 9 (4) | 0.20-0.64 | 0.93 | 0.31 | 0.73 | 0.73-0.85 |
| a6_1274 | broken | E14/O79/x272 | 15 | 2 (0) | 0 | 0.31-0.59 | 0.89 | 0.20 | 0.95 | 0.90-0.95 |
| a6_883b A_6 (883,1544) | broken | E16/O52/x217 | 44 | 0 | 0 | 0.40-0.57 | 0.88 | 0.98 | - | 0.35-0.52 |
| a6_883b | broken | E16/O83/x221 | 8 | 18 (4) | 1 (0) | 0.18-0.26 | 0.59 | 0.05 | 0.92 | 0.92-0.93 |
| a4_1103 A_4 (1103,162) | susp | E16/O83/x185 | 30 | 0 | 0 | 0.31-0.46 | 0.84 | 1.00 | - | 0.43-0.57 |
| a4_1950 A_4 (1950,1287) | susp | E22/O46/x193 | 27 | 13 (10) | 8 (6) | -0.07-0.16 | 0.91 | 0.67 | 0.73 | 0.52-0.74 |
| a6_2288 A_6 (2288,653) | susp | E49/O74/x303 | 16 | 0 | 0 | 0.65-0.80 | 1.19 | 0.09 | - | 0.93-0.94 |

What the brief's proposed rule ("only where it continues master's hard step") would do: it clears the six
places with no master cut and nothing else. Every join has a hard step, on ink, like the good places.

The best principled candidate, estimated in the mirror only (`guard15.py 0.788 0.812`). The rule: multiply
the taper by ss(2H - aa, 2H + aa, dEO), so version 1 may widen a paper gap between E and O but never cut a
seam where their inks touch.
- Good places keep 80 to 100% of version 1's added cut (r13 80%, the others 100%).
- These go to 0: the crossing groups (a3V-O6, a3hook-O43, a4_1950), the no-master-cut places except
  a6_2288, and a4j1778 and a6_883a.
- Still left:
  - a4j1221: 3 px, max 0.16.
  - a4j2022: 55 px, max 0.84, a patch detached from master's step past the crotch.
  - a6_1274: 25 px, max 0.42.
  - Five small good-type groups unchanged: a3V-O64, a3hook-O7, a6_883b-O83, a6_1274-x272 and a6_2288, 8 to
    22 px each, max 0.30 to 0.75.

So 7 of the 14 broken or suspicious places would still differ from master. That fails Done.
- The cheap shader stand-in for dEO (d + dE) fails at crossings: it keeps 30 to 57% at a3V, a4loop, a6_899,
  a6_1500 and a6_883b.
- So the rule would need a second near search on O, from E's foot, in the taper branch.

Pictures (all viewed):
- `out/s15_good_vs_joins.png`: master | version 1 at r13, r17, k61, k348, r11 and the five joins.
- Earlier maps (master | v1 | far-term map | labels): `out/v_e.png` (r17, a4j1778, k61, a6_1274) and
  `out/v_f.png` (r13, a4j2022, a4j1221, a3hook).

Readings:
- Good places: master shows a hard pale wedge at a thread end beside a paper gap. Version 1 lengthens it
  into a smooth fade (r13, r17, k61, k348; r11 slightly).
- a4j1221: master's thread meets the arc in solid ink. Version 1 greys its last pixels, so it reads as
  detached.
- a4j1778, a6_1274: a solid merge in master. Version 1 lays a grey streak in the crotch.
- a4j2022: a solid merge with a faint pale sliver below. Version 1 puts a grey streak inside the merging
  thread at the junction.
- a6_883a: master has pale fades at the lower thread's end. Version 1 runs grey up into the join.

Numbers, tests, build: none taken. No guard was built, and `src/` equals d8312b3a9.

What is left, a decision for Levi with `out/s15_good_vs_joins.png`. This is the second stage (14, 15) that
did not land the gradual fade. Options:
- (a) keep master, with no gradual fade;
- (b) the contact guard above, accepting partial residue at a4j2022, a6_1274 and the five small groups;
- (c) Levi names what makes a join wrong, beyond "E merges into O", so a stage can test it.
