# K1456 S1c: keep the folds that cost no frame time (rp=gf)

S1b (`docs/design/K1456_S1b_brief.md` Handoff on branch `k1456-s1`, last commit 609661e7f; notes and tools
in `.claude/probes/K1456/s1/`) folded the look's helper copies in nine steps (v1..v9): cold link 0.743 of
master's, 0 px on six still pairs, but the gf pass at rest on A_4 got slower (fill 10.7 to 10.9 ms against
7.9 to 9.7; border 8.4 against 8.2), from one load per build, not interleaved. The 0.50 bar is not this
stage's.

## This stage

1. Under the perf lock, an interleaved gf pass-time A/B at rest on A_4, fill look and border look: master
   against v9, at least three alternations, same Chrome, warm. Say whether the slowdown is real.
2. If real, find which steps carry it (bisect v1..v9 by the commits, or revert folds one at a time on v9)
   and drop exactly those; a fold stays only if pass time is level (within the run-to-run spread you
   measured in step 1) in both looks.
3. On the build that remains: cold link against master (`ctime2.mjs`, three interleaved pairs); 0 px against
   master at rest on A_4, L and D_1 in both looks, and through one move on A_4 with the pulse lit (S1b did
   not run this one). Warm profiles and bit-equal `__knotView()` first (`.claude/probes/view_gate.mjs`).

**Done, landable:** pass time level in both looks, 0 px on all seven comparisons, cold link at most 0.85 of
master's, `npm test` and `npm run build` green, no golden re-frozen, every moved text or digest pin listed.
If no set of folds gives 0.85 at level pass time, report the per-step table (link share, pass time) and
stop: nothing lands.

Leave the bodies of `foldPair`, `footNear`, `foldCorner`, `arcAt` alone (branch `k1646-s3` edits them).

## How to work

`Get-Date` first. PowerShell. Work ONLY in the existing worktree
`C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s1` (branch `k1456-s1`; never `npm install`):
`git fetch -q; git rebase -q origin/master` there first (master gained a camera fix, K1718, and
`.claude/probes/view_gate.mjs`). Ports 5970 to 5974. Another agent works in `src/physics/`.

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; `npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most
60 lines; never read a json, a log, a capture or a shader source whole. Read code ONLY through the shell;
the Read tool only on the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock (`scripts/perf_lock.ps1`; never delete another owner's
lock; wait inside one blocking command); refuse a busy port and check the listener is your build; throwaway
Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`). Kill your servers and Chromes and
delete your preview build directories and profiles under `$env:TEMP` before you stop. **Never force-remove a
git worktree or recursively delete a folder that holds a `node_modules` junction.** Commit WIP at every
milestone, the first within 30 minutes, and after any compaction, with notes in
`.claude/probes/K1456/s1/notes.md` (`git add -f` for probe tools, never their outputs). Never push, never
bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (landable, yes or no), step 1's numbers, the folds kept and dropped with their pass times,
the link times, the pixel counts, the pins moved, what is left; then `Ledger items` and the handle fields.

## Handoff

(2026-12-07, stopped at the 2 h wall clock; numbers and tools in `.claude/probes/K1456/s1/notes.md`, "## S1c".)
Not landable yet: step 3 is unrun, c2's fill pass time is unresolved, and 5 pins are red.

- Step 1: the slowdown is real. The A_4 floor (mode of 0.05 ms bins) went from 7.95 ms on master to 8.35-8.40 ms
  on v9, in both looks (+0.40 ms, +5%). The spread within a build was 0.00-0.05 ms. S1b's fill +2.7 ms was a
  first load after a cold compile.
- Step 2 bisect (round 1): v1 +0.10 ms, v2 +0.45-0.50 ms, v3-v9 nothing. Candidate c2 (`d0ce66822`) is v9 with
  v1 and v2 reverted.
  - Border floor 7.85 / 7.85 ms, level with master.
  - Fill floor 10.10 then 7.85 ms: undecided.
  - Cold link 0.768 of master's (v9 0.763 in the same hold).
  - c1 (`b09b7b63b`, v9 without v2 only) is not measured.
- Next, in order:
  1. Move the 5 lkGap pins in `test/render/gf_corner_self`, `gf_gap` and `gf_inherit` back to master's text.
     Then run `npm test` and `npm run build`.
  2. Run 3+ more interleaved m/c2 alternations in both looks (`pt.mjs`; c2 not first in its round).
  3. Step 3 on c2:
     - `stills_tlk.mjs` with TLK=fill, then TLK=border, on LINKS=A_4,L,D_1 with RENDERERS=gf;
     - `mv.mjs`;
     - warm profiles plus the view gate.
- Previews are rebuilt with `scripts/preview.ps1 -BuildOnly -Root <dir> -Ref <sha>` (they were deleted at the
  stop). Serve them with `serve_multi.mjs`.
