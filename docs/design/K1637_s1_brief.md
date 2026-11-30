# K1637 stage 1: the generator leaves room between a crossing and a junction (src/core/)

Read first: `K1636_s1_brief.md` with its handoff (the loop-mouth rule, the face census) and
`K1626_s7_brief.md`'s handoff (what physics could not move).

## Levi

2026-11-25: "Physics isn't doing a good enough job of keeping these threads apart. This is a recurring problem
in other places too" (a junction arm passing over another thread straight out of the junction). 2026-11-29,
to fixing it in the generator and in physics: "Do both". Physics is done (6e0487a9b): what is left are arms
that sit where the lattice built them, a crossing one lattice step from a junction.

## Known

After K1636 and the physics law, on the A mazes 8 to 11 junction arms per maze still rest under one thread
width from a crossing (K1626 s7's census), one splice on A_6 at (4.5,6.5)|(3.5,5.5) is squeezed (inradius
0.395 against 0.40, not a loop mouth), and 2-segment bridges between two different joints can have their
twist eye pinched against a joint (`?7&gs=6` tears there under a drag).

## This stage

1. Census in Node on A_3..A_d, D_1..D_a and `?3.FCBQ1H6L4-6NPbeg8HHN09w`: per junction arm, the lattice
   distance along the arm to the nearest crossing, against the settled clear distance (centreline, in thread
   widths); which lattice distances end up under 1.0 w after the settle. Tools: `.claude/probes/K1636/`,
   `.claude/probes/K1626/` (census.ts, s6_armroom.ts).
2. The smallest plan rule in `src/core/` that removes them: a splice end is not placed within that lattice
   distance of a crossing on its host (substitute the nearest free candidate at the full spacing floor, as
   K1636 does, else drop it). Include the pinched 2-segment bridge if one rule covers it; otherwise report it.
3. Bounds: the threads ARE the maze paths; determinism (K108: `det_math`, the seeded RNG only); knot mode
   byte-identical; dead ends unchanged; junction count and total optimal length within 5% over dailies 1-120
   (report per-maze spread). Pre-launch: pins may move; re-freeze and name each.
4. **Done:** arms under 1.0 w from a crossing down by at least half on each A maze, crowded faces (K1636's
   census) not up; a unit test in `test/core/` pinning the rule on a seed that made one; `npm test`,
   `npm run build` green; one page viewed by you, `master | stage 1`, `&rp=gf&gfh=1`, x3: six former places
   (found by graph in the moved maze, or "gone") and whole A_3 side by side, a one-line reading each.
## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1637-s1`,
branch `k1637-s1`, from `origin/master`; `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1637/`. Other agents are
working tonight: K1635 in `src/render/gpu_field/`, a Muse run in `src/physics/`, a capture-only agent. Hands off their areas. Read code through the shell in line ranges and write long
outputs to files (print only the lines you need); the Read tool only just before an Edit, and for images.
Real-time Chrome only (never `--virtual-time-budget`); every timing under the perf lock
(`scripts/perf_lock.ps1`; expect to wait inside the call; never delete another owner's), ports 5790 to 5794;
refuse a busy port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); leave any Chrome or server that is not yours alone; kill yours before
you stop. Commit WIP at every milestone, the first within 30 minutes, and after any compaction (`git add -f`
for probe tools, never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch
the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and give the Done report:
verdict first (ready to land, yes or no), cause, rule, tables, absolute page paths with a one-line reading
each, numbers, tests, what is left, a `Ledger items` list and the handle fields.

## Handoff

Stopped 2026-11-30 01:10 (started 00:40). Agent session under coordinator session 09c7a672. Verdict: **not ready
to land: no `src/` change.** Lattice distance can't separate the arms that settle under 1 w, so no splice-end rule
in `src/core/` meets the Done bar within the 5% junction bound. Branch `k1637-s1` carries probe tools only
(`.claude/probes/K1637/`).

**Census, step 1** (`arms.mts`, `agg.mjs`; base = 263f801b1, settle to sleep or 40 sim-s):

| maze | A_3 | A_4 | A_5 | A_6 | A_7 | A_8 | A_9 | A_a | A_b | A_c | A_d |
|---|---|---|---|---|---|---|---|---|---|---|---|
| junctions | 164 | 174 | 167 | 176 | 174 | 177 | 170 | 169 | 178 | 173 | 166 |
| arms < 1 w | 8 | 11 | 14 | 10 | 13 | 10 | 7 | 12 | 12 | 12 | 9 |

- D_1..D_a and L have no arm under 1 w (minimum 1.67 to 2.69 w). The problem belongs to the fat A threads (tw 0.8).
- `arms_t.mts` checkpoints at 10/20/30/40/50/60 sim-s give the same set at every checkpoint on A_3, A_6 and A_a
  (8, 10 and 12). The A mazes never sleep, but these arms are static.

| lattice dist | arms | < 1 w | < 1.5 w |
|---|---|---|---|
| 0.56 (crossing-turn edge midpoint) | 708 | 50 | 291 |
| 0.71 (crossing-crossing edge midpoint) | 2162 | 67 | 879 |
| 1.41 and up | rest | 1 (A_3 J121, a bridge arm whose crossing slid in) | |

- 117 of the 118 are host arms of splices: choice 44, same-strand choice 65, spanning 8.

**Cause.** Every splice end on an edge that touches a crossing starts with a half-edge arm of 0.70 or 0.88 w at
tw 0.8. The settle usually slides that crossing away: arms whose crossing ends more than 2.05 ctrl out give 4 bad
of 1037. Where the crossing stays (2.05 ctrl or less), 113 of 423 end under 1 w. Whether it stays is a physics
outcome that no plan-time feature predicts well. Base rate 8% per half-edge host arm:

| plan-time feature | rate |
|---|---|
| lat 0.56 | 13.9% |
| twist | 12.3% |
| xAng 0.6 | 19.4% |
| beyond-junction | 23% |
| all three of lat 0.56, xAng 0.6 and twist | 25% |
| sameHost | 6 to 8% |

**Per splice end class** (`endcls.cjs`, junctions with a bad arm):

| class | junctions with a bad arm | rate |
|---|---|---|
| XT | 50 of 359 | 13.9% |
| XX | 62 of 470 | 13.2% |
| TT (turn-turn edge, 1.47 to a crossing) | 0 of 93 | 0% |

- XT and XX ends carry the same risk. TT is the only safe class, and the pool has 2 TT+TT candidates per maze
  (`pool.mts`) against about 80 splices per maze.

**Rules measured** (`rule_plan.ts` = src maze_plan + an env-gated candidate filter; `wide_rule.mts` over dailies
1..120; `off` reproduces src exactly, 120/120):

| rule | junctions | optimal length | choice splices |
|---|---|---|---|
| both ends 1 lattice step or more from a crossing (literal) | -91.3% | +213% | -99.7% |
| at least one end 1 step or more | -58.4% | +37% | -67% |
| ban 0.56 ends (D 0.6, both) | -34.5% | +14.9% | -42% |

The 0.56-end ban on the A census (`arms_rule.mts`, out/xt06), arms under 1 w and junctions (base, then rule):

| maze | arms < 1 w | junctions |
|---|---|---|
| A_3 | 8 → 2 | 164 → 107 |
| A_4 | 11 → 10 | 174 → 118 |
| A_5 | 14 → 11 | 167 → 126 |
| A_6 | 10 → 4 | 176 → 114 |
| A_7 | 13 → 7 | 174 → 110 |
| A_8 | 10 → 4 | 177 → 122 |
| A_9 | 7 → 10 | 170 → 119 |
| A_a | 12 → 6 | 169 → 110 |
| A_b | 12 → 7 | 178 → 111 |
| A_c | 12 → 9 | 173 → 116 |
| A_d | 9 → 6 | 166 → 112 |
| total | 118 → 76 | 1864 → 1265 |

- Bad arms fall with the junction count, not per junction, and only 4 of 11 mazes halve.
- Substituting from the remaining pool can't help, because the substitutes carry the same risk.
- The face census was run on the baseline only: crowded 0 on every maze (`out/base/faces.log`).

**`?7&gs=6` pinched bridge.**
- Both pinched arms are XT twist arms at lat 0.559: J1 c0:216 to X3, and J5 c1:38 to X11.
- Only the infeasible XT ban removes them. No feasible rule covers them.

**Left.**
- The lever is physics or rendering, not the plan: a crossing that settles within a half edge of a junction and
  stays there. That covers 113 of 423 stuck crossings on the A mazes.
- One lattice-level idea, not tried: move an XT splice end toward its turn node in `maze_apply`. It changes bridge
  geometry and still leaves the XX ends, which are 62 of 117, so it could not halve the bad arms either.

**Environment incident.**
- About 00:51-00:53, something outside this worktree deleted files from the MAIN checkout's `node_modules`.
  This worktree reaches it through a junction.
- Lost: `.bin`, `.package-lock.json`, `@jridgewell/sourcemap-codec`, `@oxc-project/types`, `@pixi/colord`, and
  `@rolldown/binding-win32-x64-msvc/package.json`.
- Repaired:
  1. `npm pack` of the lockfile versions; each tarball's sha512 matches the lockfile integrity.
  2. Copied only the missing files.
  3. `npm rebuild --ignore-scripts` relinked `.bin`.
- `package-lock.json` is untouched. `.package-lock.json` was not restored.
- Who deleted them is unknown.
