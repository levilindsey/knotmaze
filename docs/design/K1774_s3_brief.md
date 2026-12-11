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
## Handoff stage 3

2026-12-10, a Claude agent of claude session 09c7a672-a414-402a-97da-b3176839a2e5, stopped at the stage's end (wall-clock cap 12:19).

**Verdict: not landable.** Goal 1 is missed: 16.7 installs a second on A_4's drag against 17.5. Master measured 17.9-18.1 in the same batch. The main-thread gain holds: 5.30-5.39 ms a frame against master's 9.7, and the longest task is 50 / 0 ms against master's 53-58. Every check in goal 2 is 0 px. Goal 3 is done: the branch is rebased onto origin/master cb6a98519 (the K1493 check exits 1), and the suite is green.

### What stage 3 did

No second worker. The gap bake reuses the existing slice pool, which has n = 4 slices on the desktop and also 4 on the phone (POOL_MAX 5, CHAN_SLICES 4).

- `gf_gap.ts` splits the bake by under chain:
  - `gfGapGroups` sorts the chains into groups (LPT);
  - each slice runs `gfGapPartOf` on its group;
  - the coordinator's `gfGapBakeFrom` assembles the parts, bit for bit over any split.
- `gf_worker.ts` `gapSplit` posts the groups right after `pooledBuild`. Posting needs the corner tables, because J needs them. The coordinator runs `gfKeysFor` meanwhile, then awaits and assembles the parts.
- The slices get their input in two packed buffers:
  - `gfGapPack`: one ArrayBuffer, a float64 head plus a float32 tail of the positions;
  - `gfGapJointsPack`: one Float64Array.
- Unchanged code paths:
  - an unpooled build still bakes in the worker (`gfKeysFor` with gw, stage 2's path);
  - `gww=false`, `worker:false` and phw=0 do not reach `gapSplit`.
  - None of these were re-run in a browser this stage.
- `test/render/gf_gap_worker.test.ts` holds, with the wire now going through pack, structuredClone and unpack.
- `gf_app.ts` and the shader text are untouched.

### A_4 drag (worker host, `.claude/probes/K1774/k74.mjs`, logs in `out/t3g`)

| build | installs/s | work ms | main ms/frame | longest task ms |
|---|---|---|---|---|
| master c817a3186 (two runs) | 18.1 / 17.9 | 38.2 / 38.3 | 9.69 / 9.75 | 58 / 53 |
| stage 2 (its handoff) | 13.1 | 59.6 | 4.64 / 4.93 | - |
| stage 3, 1e1b9f86a (two runs) | 16.7 / 16.7 | 44.8 / 45.0 | 5.39 / 5.30 | 50 / 0 |

The steps on the way measured 15.8 / 15.9 (eee2ea0bd), 16.2 / 16.0 (be24afc45) and 16.3 (b0cb51181).

Where the +6.7 ms of work goes. The timings are gwx, from G[6..13], in ms from the gap's t0:

| part | time | cost vs master |
|---|---|---|
| posting the groups | 1.0-1.1 | +1.1 |
| keys | end at 15.5-15.8 | +2.1, contention with 4 busy slices |
| last reply | 17.1 | +1.4 after the keys end, unexplained (the snapshot apply is too cheap) |
| assembly | 0.5 | +0.5 |
| table stage | - | +1.3 |

- The slices take 10.4-10.6 ms and are all in by 11.5-11.8, so they are off the critical path. In Node the same split takes about 3 ms (`gap.bench74.test.ts`).
- The install period is about work + 15-17 ms, because the credit depth is 1. Reaching 17.5 a second therefore needs work of about 41-42 ms, 3 ms less than now.

Options, which are Levi's call:

- (a) Credit depth 2 during a drag. This is a `gf_app.ts` design change; installs would follow the work, but with a frame of extra latency.
- (b) Overlap more: post the gap inside `pooledBuild` right after the corner solve, before the bins. This would save part of the post and the tail. It is not measured and is likely still short of 17.5 on its own.
- (c) Shave the coordinator: give the keys fewer contending slices (n = 3 for the gap), and find the 1.4 ms tail.

### Load cost (desktop, `npm run build` sizes; `sp74.mjs` spawn times)

- No new worker.
- Module sizes:
  - `gf_slice_worker`: 29,617 to 47,058 B (+17.4 KB);
  - `gf_worker`: 144,652 to 165,003 B (+20.4 KB);
  - all JS: +41,147 B;
  - the index chunk and the compile worker are unchanged.
- Spawn time is the time for 8 slice workers to say hello, the max over the 8, one cold round then five warm:

  | build | cold ms | warm ms |
  |---|---|---|
  | master | 32.4 | 15.4-17.5 |
  | stage 3 | 28.7 | 16.2-17.5 |

  The difference is not measurable.

### Checks (1e1b9f86a, z, against master c817a3186)

Master was run twice: b, and c as the control. The stills are cap_a's pre, on (after the walk) and nogold; px counts pixels over 24 levels, plain and with the start dot masked.

| check | b vs c (control) | b vs z | source |
|---|---|---|---|
| L, all three stills | 0 px | 0 px | b3b |
| D_1, all three stills | 0 px | 0 px | b3b |
| explore (A_4 `&xp=threads`), all three stills | 0 px | 0 px | b3c, b3e |
| daily | 0 px | 0 px | b3e |

- `vw74` (gwVerify) on z: mismatches 0, last=1 at rest, errors 0.
- Frozen mid-drag sheets, master beside mine at sim +1.5, +3 and +4.5 s: `.claude/probes/K1774/out/fz3/side_1.5.png`, `side_3.png` and `side_4.5.png`. The gaps and crossings are the same.
- Pluck (fz74 p150, cmp74): `.claude/probes/K1774/out/fz/side_pluck.png`. The shapes are the same; the pluck overlay's phase differs with the capture's sim time (155.7 against 154.5 s).
- `npm test` on 99c4e202a, under the lock: 264 test files pass (2 skipped), 3333 tests pass (9 skipped).
- `npm run build` passes (exit 0); the slice asset `gf_slice_worker-GhiqijGu.js` (47.05 kB) has the same hash as in 1e1b9f86a.
- Pins moved: none. Goldens re-frozen: none.

### Next

Levi picks an option above (or drops the split and keeps stage 2's 13.1 a second). Stage 4 then runs that option and re-measures with `k74.mjs` against master in the same batch.

The probe tools are in `.claude/probes/K1774/`:

- `b3b.ps1`, `b3c.ps1`, `b3d.ps1`, `b3e.ps1` (the batches, run under `scripts/perf_lock.ps1`);
- `k74.mjs`, `vw74.mjs`, `sp74.mjs`, `fz74.mjs`, `cmp74.mjs`;
- `gap.bench74.test.ts`.

The previews were built with `scripts/preview.ps1` into `$env:TEMP\k1774-sm` and were deleted at the stop.
