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
