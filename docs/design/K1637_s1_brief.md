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
