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

## Handoff (stage 3, Muse run 30B, 2026-11-30 04:02-04:51 -08:00)

Landed as `cff03d480` on master; deploy run 46421252946 green (npm test and build green there too). The gain is under the third and the result is exact, so this landed under Done's fallback sentence, stated plainly here and in the commit.

- **Step 1 (probe build, reverted before landing):** of dAt's segment visits, the share whose 8-segment chunk AABB lower bound is not below the final best — settle, then drag window in parentheses. A 69.1% (69.0%), centre-only 80.8% (81.0%); D 76.9% (76.9%), centre-only 84.6% (84.6%); L 81.3% (81.4%), centre-only 85.8% (85.9%). The 50% gate passed on all three (wantB on 94-95% of calls). Tool: `gap_share.mjs` + `run_share.ps1`.
- **What landed:** in `src/render/gpu_field/gf_look.ts` (CPU gap code only, no GLSL), `gapWindow` chunks the over window's points once per crossing into AABBs of 8 segments grown by 1e-6, `dAt` skips a chunk whose lower bound is not below the best so far for the centre and, when wantB, both borders (index order, strict `<` untouched), and the result returns through a scratch instead of a `{ d, sin }` per call. Tools: `gap_fixtures.ts`, `gap_share.mjs`, `run_share.ps1`, `run_cap.ps1`, `s3batchA.txt`, `cmp_a4.py`.
- **Exactness:** new `test/render/gf_gap_digest.test.ts` (9 tests): `GfGapTable.values` differs by 0 floats from the pre-change code kept verbatim in the test on frozen settled A, D, L (100 × 0.1 s) and a mid-drag A (10 × 0.1 s) — fixtures in `test/render/gf_gap_fixtures/` (recorded on master by `gap_fixtures.ts`; A/D/L: 89/88/85 chains, 363/350/349 crossings), with SHA-256 pins in the test (A `d4a00c51…`, D `247653a1…`, L `867d1141…`, drag `118447ac…`). The reference was also run against the original production code and passed, so the transcription is checked both ways. `gapWindow` is bit-identical on every fixture crossing (centre, per-border rooms, joint-room caps, self passes) and values with joint arcs (pair corner, wedge) bit-identical. Pixels: cap16 on A_4, floor first — master against master 0 px, then candidate against master 0 px on `gf.png` and `gf_b2.png` (max channel diff 0), all three captures at the same frozen hash `264ab6b7`. One disclosure: cap16's scripted A_4 hash predates K1638's physics change, so the captures took each build's first settled hash (`-HashFrom none`, the tool's mode for a physics change); the floor (two master captures, same hash, 0 px) pins the state. No existing pin or digest was re-frozen: `npm test` green before and after the rebase (256 files, 3261 tests, 2 skipped files as on master), `npm run build` green.
- **Perf (`.claude/probes/K1643/k1643.mjs`, A B A B under `scripts/perf_lock.ps1`, link A; master on 5841, this change on 5842):** `gwMs` p50 at rest 21.1/21.6 → 20.6/20.2 ms, in the drag 20.2/20.5 → 19.5/19.6 ms — about 4-5% down, under the third. Installs a second in A's drag up in both rounds: 15.4/14.9 → 15.6/16.0. In Node, `GfGapTable.values` on the fixtures runs 0.94× (settled) and 0.88× (drag state) against master's code. Why under the third: the step-1 share is against the *final* best, but in index order the chunks before the nearest one cannot be skipped (their lower bounds keep beating the best so far), so the effective prune is far below 69%; 4-segment chunks measured worse (1.00× — the extra bound checks eat it), 16-segment within noise (0.91-0.93×), and the brief's 8 was kept. Output is identical float for float, so the smaller win is real but modest.
- **What is left:** `gwMs` on A still sits near 19.6 ms in a drag. Two levers remain outside this brief's prescription and were not touched: indexing `GfGapTable.values`' O(crossings²) neighbour loop by chain (in the perf plan, not in step 2 here), and evaluating dAt's chunks nearest-first with an explicit (distance, first-index) tiebreak, which would let the chunks before the nearest skip too but changes the prescribed index order — a coordinator call, not this run's. Stage 4's brief (`docs/design/K1643_s4_brief.md`, snapshot channel default) already exists on master.
