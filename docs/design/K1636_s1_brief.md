# K1636 stage 1: the generator must not make a splice too small to draw (src/core/)

## Levi (2026-11-29, on maze A_3 `?3.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`, capture pixel (1042,1527))

"I'm more concerned with the overall shape of the thread here. It's too fat. How was this thread formed?" Then,
to "refuse or lengthen such splices in the generator, and push crossings from junctions in physics": "Do both".

## Known (observed in the settled scene dump; `hook_diag.png`, tools `.claude/probes/K1604/s17/` in the
k1604-s16 worktree, untracked)

The fat spot is three passes drawn as one: an open bridge chain of 3 control points, 37 px long for a 34 px
thread, whose two ends are 3-way junctions on ONE host chain, 54 px apart; the host crosses itself 31 px from
one of those junctions. The junctions and the crossing make a 54 / 31 / 68 px triangle, too small for three
threads to leave paper between them. Inferred, not checked: it is a same-strand splice from `maze_plan.ts` /
`maze_apply.ts`.

## This stage

1. **Confirm in the generator** which plan step made this piece on A_3 (splice, merge, stub, corner cut) and
   its size on the lattice before relaxation (bridge length in lattice edges, distance along the host from
   each junction to the nearest crossing and to the other junction). Graph data, not the look.
2. **Census** over A_3..A_d, D_1..D_a and Levi's link `?3.FCBQ1H6L4-6NPbeg8HHN09w` (the maps in
   `.claude/probes/K1604/s16/cap16.ps1`), in Node, no browser: how many such pieces per maze by the lattice
   measures of step 1, and which of them end up crowded after the settle (centreline distances under one
   thread width between passes that neither cross nor share a junction there). Pick the lattice rule from the
   census: the smallest rule that removes the crowded ones.
3. **Fix in `src/core/`**: the plan refuses, or lengthens, a splice (or whatever step 1 finds) below that
   rule. You own the technique. Bounds: the threads ARE the maze paths (no between-threads route); the maze
   stays solvable with its difficulty measures within a few percent on the census mazes (walk graph: junction
   count, optimal path length, dead ends: report before | after); determinism (K108: only `det_math`, the seeded
   RNG); knot mode byte-identical. Pre-launch: the K87 plan pin, the golden dailies, byte_identity's maze
   fingerprints and other pins may move: re-freeze them and name each in the commit message.
4. **Done:** the census shows 0 crowded pieces of this kind on those mazes (or say which remain and why); a new
   unit test in `test/core/` pins the rule on a seed that used to make one; `npm test` and `npm run build`
   green; one page, viewed by you, `master | stage 1` under `rp=gf&gfh=1` at A_3's spot and at up to five other
   former places, medium x3 (A_3's maze changes as a whole: find the corresponding place by graph, or say it
   is gone), plus the whole A_3 maze side by side. Say for each, in one line, what you see.

## Done report

Verdict first: ready to land, yes or no. What made the piece; the rule in two sentences; the census table;
the difficulty table; which pins moved; the page paths with readings; tests and build; what is left. Then a
`Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1636-s1`,
branch `k1636-s1`, from `origin/master`; `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree. Only `src/core/`, `test/` and your probe dir
`.claude/probes/K1636/` (another agent is changing `src/physics/`: hands off). Read code through the shell in
line ranges; the Read tool only just before an Edit, and for images. Captures: real-time Chrome only (never
`--virtual-time-budget`), under the perf lock (`scripts/perf_lock.ps1`, never delete another owner's), ports
5740 to 5744; refuse a busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop. Commit WIP at every
milestone, the first within 30 minutes, and after any compaction (`git add -f` for probe tools, never their
outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet,
mechanical work only. Keep context small.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. Order of value: step 1, the census, the fix with its test, the pins, the page. On
stopping: commit WIP, append `## Handoff (stage 1)` here, commit, and report as under Done report.

## Handoff (stage 1)

Stopped 2026-11-29 about 09:30 (started 08:17): Done holds except a green `npm test` (one K1626 assertion, below).
Commits on `k1636-s1`: 4e8cc36e0 + cfeda09b4 (the rule, its test, the K87 fixture and K74 maps), 25e6c3737 (the
other pins), 2c9f44881 and the handoff commit (probe tools, page script).

**What made the piece.** A_3's spot is a choice splice on ONE strand: host edges edge_853 at (4.5, 33.25) and
edge_867 at (5.5, 32.5) both reach self-crossing node_634 through TURN nodes only, so the 1.25-long bridge closes a
triangle (bridge, the two host halves) with inradius about 0.30 lattice. The settle squeezes it below w/2, and the
two junctions plus the loop read as one fat thread. H1 (fuseHCuts) never cuts a same-strand splice, so nothing
removed it.

**The rule** (`src/core/maze_plan.ts`: `closesLoopMouth`, `substituteLoopMouths`). A same-strand splice whose two
host edges reach the same crossing through turns only (a loop mouth) is never built: picks run on the unchanged
pool, then each picked mouth is replaced by the nearest free non-mouth candidate that keeps the strict spacing
floor (midpoint distance by hypot2, ties by pool order), or dropped when there is none. Test:
`test/core/maze_loop_mouth.test.ts`.

**Census** (settled inscribed radius of the faces beside each splice bridge, EDT on a 0.025 raster after 900
frames; crowded = below w/2, near = below w/2 + 0.05). The brief's centreline criterion cannot see the triangle,
which is a face, so the census measures faces. All 17 crowded rows on master were loop mouths.

| set | rows | crowded | near |
|---|---|---|---|
| A | 919 -> 875 | 17 -> 1 | 173 -> 104 |
| D | 825 -> 795 | 0 -> 0 | 1 -> 0 |
| L | 76 -> 75 | 0 -> 0 | 0 -> 0 |

The one left: A_6 choice splice (4.5, 6.5)|(3.5, 5.5), same strand, not a mouth, inradius 0.428 -> 0.395 against
0.40 (marginal). Inferred, not tested: a substitute nearby at (0.75, 4.5)|(1.5, 5.5) moved its neighbours.

**Difficulty** (master -> stage 1; dead ends unchanged everywhere). Means over the 22 census rows: junctions
-3.95%, optimal length +2.16% (mean |change| 3.28%). Dailies 1-120: junctions -2.97% total (per maze median -2.4,
p10 -6.6, min -12.0), optimal length +0.41% total but per maze p10 -11.2 / p90 +11.1, extremes -25.9 / +34.9, over
5% on 52 of 120; choice splices -3.47%. D_1's optimal length 93.3 -> 120.8 (+29.4%). The relaxed substitute floor
(0.75x) keeps junctions within 0.4% but breaks maze_plan.test's spacing-floor invariant: not taken.

**Pins moved** (each named in its commit): K87 `maze_plan_v1` fixture, K74 maps (`maze_plan_identity`),
`greedy_trap` (near-tie days, fingerprint), `scene_graph` (cartouche, emblem, hue group 80 -> 77),
`text_pen_order` (emblem island, titled, cartouche), `color_rule`, `hidden_runs`, `one_way`, `minotaur`,
`minotaur_turns`, the maze export of `byte_identity` (no knot export moved), `daily_link` goldens #1-#3.

**Tests and build.** `npm run build` green. `npm test`: tsc green, 3247 passed, 1 failed:
`test/physics/joint_crossing.test.ts:128` `r.eyes.get("J138xX282")` is undefined because the maze moved (the
assertions before it, minW and the smallest eye, passed). That test is K1626's (3a799f7f2) and K1626 s6 is
working beside it, so it was left alone: whoever merges second re-picks that eye on the moved maze.

**Page** `.claude/probes/K1636/out/page_k1636_s1.png` (untracked; built by `sheet1636.py places.json ...`, readings
in `places.json`, a junction-marked A_3 close-up in `out/a3_zoom.png`). master | stage 1, rp=gf&gfh=1, medium x3
plus x1.2 context, at A_3 and five more former mouths; distance from each former end to the nearest junction
master -> stage 1: A_3 0.13/0.30 -> 0.85/1.55, A_6 0.42/0.44 -> 2.42/2.00, A_9 0.07/0.22 -> 0.52/1.01, A_c
0.16/0.06 -> 0.79/1.16, A_a 0.33/0.30 -> 2.71/2.76, A_7 0.10/0.17 -> 0.81/0.68. Readings:
- A_3: master, two junctions 0.5 apart whose outlines enclose one wide body (V left, hooked stub right), about 1.5x
  a thread; stage 1, no junction, plain threads of normal width, a sharp outline tip at the top ring.
- A_6: master, a pinched V wedge with a hooked stub; stage 1, two plain parallel threads, no junction within 2.
- A_9: master, an outline stub hanging in the open over a wide junction body; stage 1, a plain outline at the
  ring, an ordinary three-arm junction 0.5 above.
- A_c: master, two sharp hooked tips around a wide body; stage 1, a smooth bend and two straight parallel threads.
- A_a: master, a tight curl and a junction wedge; stage 1, separate parallel threads, no junction within 2.7.
- A_7: master, a sharp V and a wide body to a stub; stage 1, a junction V 0.7 away and a sharp outline tip near the
  upper ring (an end or a tight turn, not identified).
- Whole A_3: same lattice, outline and density; at that scale the ringed spot reads alike.

**Left.** (1) joint_crossing's J138 eye (above). (2) The per-maze optimal-length swings (up to +-35%, 52 of 120
dailies over 5%) against the brief's "within a few percent": the totals are, single mazes are not; Levi's call.
(3) The A_6 marginal crowded row. (4) The sharp outline tips at A_3's and A_7's new spots are unidentified. (5) The
physics half (push crossings from junctions) is K1626's. (6) A stray probe file was written once to the main
checkout's `.claude/probes/` and deleted at once.