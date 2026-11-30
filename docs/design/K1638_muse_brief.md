# K1638 / K1639, Muse run 29A: why the A mazes and a third of scripted drags never sleep (src/physics/)

A fix run with numeric tests only. No look is judged here.

## Known (primary records: `K1626_s7_brief.md` and `K1626_s8_brief.md` handoffs; tools `.claude/probes/K1626/`,
s6_gestures.ps1 and s8_sleep.mjs on branch `k1626-s7`, d9f3a845d)

- Scripted drag gestures that never re-sleep in Node: 29 of 81 before K1636, 26 after, 28 with the K1626 law;
  the failing set changes completely between builds. One traced cause: the clamp that keeps a pass clear of a
  fused joint (jnSep) holds a torn crossing's pass off its true intersection.
- In the page, A_3, A_4, A_6, A_9, A_c are not asleep after 90 s of wall clock (4 to 20 sim s reached; the
  load settle runs at 3 to 11 fps), on builds before and after the law; L, D_1..D_4 sleep at sim 5.0 to 5.3 s.
  Not known: whether the A mazes sleep later, and whether Node to sim 40 agrees.

## This run

1. Node, each A maze to sim 60 from load, no gesture: asleep or not, and when. For each that is not: the
   particles still moving at sim 60, the constraint phase that moves them (wrap `ps.probe()`), the crossing or
   joint they belong to. Table.
2. The same attribution for ten never-sleeping gestures of the 81-grid on master.
3. Group the causes; fix the largest group in `src/physics/`. Bounds: read the constants' comments and
   `.claude/rules/physics*.md` before touching MIN_PASS_SEPARATION, DEPTH_WINDOW or the 2.0 corridor pitch; no
   perceptible deadband; knot mode byte-identical (byte_identity's knot hashes); kink eyes keep their census
   (`.claude/rules/physics-kinks.md`); K1626's crowded-place census (census.ts) not up.
4. **Done (all, else land nothing in `src/` and write the tables and a patch into `## Handoff (29A)`):** A
   mazes asleep by sim 60: at least three more than master; never-sleeping gestures on the 81-grid down by at
   least a third on two different seeds of the grid; sleep.regression and quiescence tests green; settled
   positions of the mazes that already slept move by under 0.05 w (max); step cost within 3% on a frozen
   state (perf lock); `npm test`, `npm run build` green; CI green after your push.

## How to work

`Get-Date` first. PowerShell. Worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\muse-k1638`
(create from `origin/master`, detached; `node_modules` as a directory junction to the main checkout's, never
`npm install`). Only `src/physics/`, `test/physics/`, `.claude/probes/K1638/` and this brief; other agents
own `src/core/` and `src/render/` tonight. Commit suffix `(Muse run 29A, K1638)`. When Done holds: rebase on
`origin/master`, push to `master`, watch the deploy run to green, then one ledger commit closing or updating
K1638 and K1639. Never force-push; never bare `git stash`; never touch the phone; perf timings under
`scripts/perf_lock.ps1`. Cap: 4 h of wall clock; at the cap write the handoff and stop.
