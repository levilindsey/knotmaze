# K1654 stage 1: a cheaper GfGapTable.values, exactly

Performance, exact. No look changes. `GfGapTable.values` (src/render/gpu_field/, find it with Select-String)
is the gap-window build: 19.5 of 22.7 ms an install on A in a drag on main (K1643 s5), 26 of 29 ms a bake in a
worker profile (K1643 s6), `dAt` 12.6 of that. Muse 30B's chunk AABB skip (cff03d480) took only 4-5 %; its
handoff is in `docs/design/K1643_s3_muse_brief.md`. Test links A, L, D and the timing tools are in the
K1643 briefs (`docs/design/K1643_s5_brief.md`) and, on branch `k1643-s4`, `.claude/probes/K1643s4/`
(read with `git show k1643-s4:<path>`; do not check that branch out or edit it).

## This stage

1. Profile first (a CPU profile of a drag on A; a Node microbenchmark of `values` on a frozen A scene is the
   fast loop): where inside `values` the time goes.
2. Then, in the order the profile says: (a) index the O(crossings^2) neighbour loop by chain; (b) `dAt` visits
   chunks nearest-first with an explicit (distance, first index) tiebreak so chunks before the nearest skip
   too; (c) whatever else the profile shows, allocation included.
3. **Done:** `test/render/gf_gap_digest.test.ts` at 0 differing floats, unchanged; 0 px on A and L against
   master; gwMs p50 on A down at least 30 % against master in balanced order (A B B A, with a master-master
   control: K1657's harness read +3.6 % for its second slot); `npm test`, `npm run build` green. Below 30 %:
   land-ready all the same if exact and faster; report the number and what the rest of the time is.

## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1654-s1`
(`git worktree add -b k1654-s1 <path> origin/master`); `node_modules` as a directory junction to the main
checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1654/`. No other agent runs now. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5854; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1654/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.

## Handoff

Stopped 2026-12-01 at about 04:30 (start 03:08), with every Done item met. The branch is `k1654-s1`; its last
code commit is 21884d1f4. Ready to land. Only `src/render/gpu_field/gf_look.ts` changes; `test/` is untouched.

- **Cause.** `values` scanned every crossing for its neighbours (O(crossings^2)). It rebuilt a chain's raw
  table per crossing, and `gapWindow`'s `dAt` tested its 8-segment chunks in index order, so the chunks before
  the nearest one never skipped. The rest of the time went to fmod in the closed-chain wraps and to per-call
  allocation.
- **Change.**
  - The functions changed are module scratch `gwS`, `gapWindow` and `dAt`, and in `GfGapTable.values` the
    `passOn` index, the `rawOf` memo, `offOf` and the tmp max loop.
  - `dAt` visits chunks from the last call's nearest outward, with the exact (distance, first index)
    tiebreak.
  - The wraps skip fmod while |off| < T. For |off| < T, y = off + T, and fmod(y, T) is y, y - T (Sterbenz)
    or +0. This holds bit for bit.
- **Numbers.**
  - Node bench of A_rest and A_drag1 vs master: 19.1-19.3 -> 12.3 ms (-35.7 to -36.5 %).
  - Page gwMs p50 on A_4 (`perf.ps1 -Tag p3`, M B B M plus an M M M M control): M 21.4, B 14.7, B 14.9, M 21.5,
    which is **-31.0 %**. The control's middle slots read +0.9 %, which gives -31.6 % corrected. The earlier
    builds read -29.2 % (p1) and -29.9 % (p2), and a run-to-run p50 spread of about 1.5 % is normal.
- **Exactness.**
  - `gf_gap_digest.test.ts` passes 9/9, unchanged.
  - `bench.ts check` reads EXACT on A_rest and A_drag1 against the page's sha.
  - On A_4 and L: 0 px (gf.png and gf_b2.png), and the gw_gf.json dumps are byte-identical to master.
- **Suite.** `npm test`: 256 files passed. `npm run build`: green.
- **What is left.**
  - About 2.1-2.5 ms of gwMs is outside `values`: the crossings map and gfInheritGw. That number is inferred
    from gwMs less Node's `values` time.
  - Inside `values`, `dAt` is about half: the segment projections for three points and its two Math.hypot,
    which must stay because hypot is not sqrt bit for bit. Next come `values`' own body (the tmp loop and the
    pushes), then march, the descent's d2 and gapWindow.
  - Tried and slower:
    - a per-segment precompute;
    - 4- and 16-segment chunks;
    - a hoisted d2;
    - a shared wrap helper.
- **Evidence.** `.claude/probes/K1654/`: notes.md, bench.ts, capture.mjs, cap.ps1, cmp.py, perf.ps1 and
  profsum.mjs. The outputs in `out/` are untracked.
- **Worktrees.** `.claude/worktrees/k1654-m` is a detached master checkout (c864f695b) for the bench and holds a
  `node_modules` junction, and so does this worktree. `.Delete()` both junctions before removing either one.
- **Next.** Merge `k1654-s1` to master. It is built on the post-K1493 history, so a plain merge or a cherry-pick
  both work. Then push.

