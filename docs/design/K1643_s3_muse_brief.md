# K1643 stage 3, Muse run 30B: gf's gap window, exactly cheaper (src/render/gpu_field/gf_look.ts, gap code only)

A fix run with numeric tests only. No look is judged here: the output must be identical, float for float.
This brief is the authority.

## Known (`docs/design/K1643_perf_plan.md`, lever 1 and "The first three stages"; tools `.claude/probes/K1643/`)

- Under rp=gf, `GfGapTable.values` (gf_look.ts:851) runs on every install and is 40-62 % of main's time;
  `gwMs` p50 is 20-25 ms a build on A, 14-16 on D, 16-18 on L.
- 47 % of it is `dAt` (593), which projects each march point onto every over segment of the crossing's
  window (`gapWindow` 573, `gapPointAt` 557). The gain is inferred from the profile, not measured.
- K1635 (the soft fade's hairline) left `gf_look.ts` unchanged; nobody else edits it tonight. Do not touch its
  GLSL (`lkGap`, `lkInhAt`, `lkCut`): only the CPU gap code.

## This run

1. Measure first, in a probe build that never lands: a counter for the share of `dAt`'s segment visits whose
   chunk AABB (8 segments) has a lower bound not below the final best, for the centre and, when `wantB`, both
   borders. **If under 50 % on A, D and L, stop and report.**
2. Otherwise: per crossing, chunk the over window's points once into AABBs; in `dAt` skip a chunk whose lower
   bound is not below the best so far for every point it serves, keeping index order and the strict `<` (the
   first index wins ties); return through a scratch instead of a `{ d, sin }` object per call.
3. Tests, all required:
   - A new digest test of `GfGapTable.values` on settled states of A, D and L (frozen positions: the K1362
     tables digest's fixtures or a recorded snapshot) and one mid-drag state: 0 differing floats against the
     unchanged function, kept verbatim inside the test as the reference.
   - 0 px against master at a frozen state on A_4 (`cap16.ps1`), floor first (master against master 0 px).
   - Under `scripts/perf_lock.ps1`, A B A B with `.claude/probes/K1643/k1643.mjs`: `gwMs` p50 down by at
     least a third on A, and installs a second in A's drag up.
   - `npm test` and `npm run build` green; no existing pin or digest re-frozen (a re-freeze means it is not
     exact: stop and report).

**Done** = step 3 green, the numbers in the commit message, landed on master, deploy green. If the gain is
under a third but the result is exact and faster, land it and say so.

## How to work

`Get-Date` first. PowerShell. Worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\muse-k1633`
(exists: check `git status` is clean, `git fetch`, then `git checkout --detach origin/master`; its
`node_modules` is a directory junction to the main checkout's, never `npm install`). Only
`src/render/gpu_field/gf_look.ts` (CPU gap code), `test/render/`, `.claude/probes/K1643/` (tools by `git add
-f`, never outputs) and this brief. Another agent (K1648) edits `src/render/ribbon_renderer.ts` and the pluck
path. Real-time Chrome only (never `--virtual-time-budget`); throwaway Chrome profiles; ports 5840 to 5844.
Commit suffix `(Muse run 30B, K1643)`. When Done holds: rebase on `origin/master`, push to `master`, watch the
deploy run to green, then append `## Handoff (stage 3)` here (numbers, what is left) in a second commit. Do
not edit LEDGER.md. Never force-push; never bare `git stash`; never touch the phone; every timing under
`scripts/perf_lock.ps1` (never delete another owner's lock; wait inside one blocking command). Cap: 3 h of
wall clock; at the cap commit what is exact, write the handoff and stop.
