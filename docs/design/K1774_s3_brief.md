# K1774 stage 3: the worker gap bake without losing builds per second, then the unrun checks

Stage 2 (branch `k1774-s2`, worktree `.claude/worktrees/k1774-s2`, head 8e3feb55a, code 31a4de25d; read its
Handoff in `docs/design/K1774_s2_brief.md` ON THAT BRANCH first, and that brief's rules: they all apply)
moved the gap table's bake into the build worker, bit for bit. A_4 drag: main 9.83 -> 4.6-4.9 ms per frame,
long tasks 51-56 ms -> none; but the worker's build went 40 -> 60 ms, so installs fell 17.8 -> 13.1 a second:
the picture follows the drag less often. The coordinator will not land that trade.

## This stage

1. **Installs per second at master's rate or better (>= 17.5 on A_4's drag) with main's gain kept** (main
   <= 5.5 ms per frame, no task over 50 ms). The technique is yours; candidates: bake the gap table in a
   second worker from the same snapshot, in parallel with the other tables (the tables install together,
   from one moment); or cut the bake itself (stage 1's profile: `GfGapTable.values`, 16 ms on main). The
   bit-for-bit test (`test/render/gf_gap_worker.test.ts`) must still hold, `gww=false` and `gwVerify` must
   still work, phw=0 and `worker:false` too. The phone has 8 cores and no compile worker: say what a second
   worker costs at load (spawn time, module size) from the desktop numbers.
2. **The three checks stage 2 could not run**, on your final build against master, in lock holds of at
   most 20 minutes: L's stills after the walk, explore mode (`&xp=threads` on A_4), the pluck stills
   (`fz74.mjs ... p150` then `cmp74.mjs`); plus D_1 and the daily with a control. 0 px at rest is the bar.
3. Rebase onto `origin/master` (K1493's rule does not bite: the branch is new history; check with
   `git merge-base --is-ancestor d39e363fe HEAD`, exit 1) and re-run `npm test` (under the lock) and
   `npm run build`.

Work in the existing worktree and branch `k1774-s2` (ports 5970 to 5974). Another agent (K1456 S22) is
using the perf lock in 20-minute holds: a busy lock is a wait inside ONE blocking command, never a stop;
never delete another owner's lock. `Get-Date` first; 2 h wall-clock cap, the last 45 minutes for checks;
commit WIP within 30 minutes and every 30 after; never push, never edit LEDGER.md, never touch the phone;
keep output small; probe outputs stay untracked. On stopping: append `## Handoff stage 3` to this file
(copy it from `git show origin/master:docs/design/K1774_s3_brief.md`), commit, and report in under 40
lines: verdict first (landable, yes or no), the drag table beside master's and stage 2's, each check's
numbers, the frozen mid-drag sheet paths, pins moved; then `Ledger items` and the handle fields.