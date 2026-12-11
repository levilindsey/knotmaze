# K1456 S27: the whole cold load, timed on a quiet machine

Levi, 2026-12-08: "We've really got to fix the initial load time."
Target: full look 12 s cold on the desktop. No other agent runs during
this stage, so its numbers are the clean ones.

S26 (docs/design/K1456_s26_brief.md, Handoff) landed a uniform block for
passes C and A: per-program cold compiles C 9.24 to 6.86 s, A 10.44 to
9.47 s. The whole cold load was not timed. S24
(docs/design/K1456_s24_brief.md, Handoff; branch k1456-s24 at 7d4f57a04,
unlanded) measured its sequencing switches under load, within noise.

## This stage (measure; change src only in step 3)

1. Whole cold load, fresh profile each run, under the perf lock
   (`scripts/perf_lock.ps1`), interleaved, n >= 5, median and range:
   master now against the commit before S26 (`scripts/preview.ps1 -Ref`),
   on A_4, the daily and L. Report time to the full look and to the first
   picture, and each of full0/full1/full2's compile seconds inside the
   load (S24's stamps).
2. With the three programs compiling together, say which program bounds
   the load now and by how much the next one trails it (observed).
3. Rerun S24's switches that were within noise under load (the 20 fps
   cap during the intro, sending the worker its sources earlier, the warm
   1 s wait: K1783) on this quiet machine, same protocol. Land-ready for
   a switch: its range clears master's, 0 px at rest on A_4, D_1, L and
   the daily, `npm test` green. Cherry-pick from k1456-s24 only what
   clears.
4. `gfx=quick` (off by default): time to the quick picture and to the
   full look with it on, against off, same protocol (K1784).

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, D_1 `?1&tlk=border`, L
`?3.FCBQ1H6L4-6NPbeg8HHN09w`, daily `?daily=1`.

## Rules

- Branch `k1456-s27` in its own worktree off origin/master, PowerShell
  only. Commit WIP at every milestone; never push; never edit LEDGER.md.
  Tools under `.claude/probes/K1456/s27/` (`git add -f`, outputs
  untracked); reuse S24's and S26's kits.
- Never terminate the gf compile worker mid-link. Never use Chrome's
  `--virtual-time-budget`. No physics golden changes, no look changes.
- Stop when steps 1-4 are done or at 2 h wall clock (`Get-Date` now and
  at each milestone). Then commit, append a `## Handoff` here and
  report: the tables (observed, n and ranges; inferred marked so), what
  is land-ready, a `Ledger items` list and the handle fields.

## Handoff

2026-12-11, 05:46 to 06:55. Steps 1-4 are done, and nothing is land-ready.
src on `k1456-s27` equals master (df505a87a): the branch holds only the kit
and this handoff.

**How it was measured.** These numbers are all observed.
- Machine: the desktop. Every run held `scripts/perf_lock.ps1`.
- Profiles: a fresh Chrome profile for each cold load. A warm load reloads
  that same profile.
- Quiet gate: a cold load started only after a 3 s CPU sample read 10% or
  less. All 120 cold loads passed it; the 30 warm loads ran straight after
  their cold load. No context was lost in any of the 150 loads.
- Order: loads were interleaved, and the variant order reversed every other
  round. n = 5 in every cell.
- Times: seconds from navigation, given as median [min-max].
- Terms used below:
  - **first picture**: gf's first pass.
  - **full look**: quick.full with quick on, otherwise the first pass.
  - **own**: one program's time from issue to done on the compile worker's
    clock. It includes any wait for the GPU process's compile threads.
- Builds:
  - **m**: master df505a87a.
  - **b**: 792fe3276, the commit before S26.
  - **s**: a8872f2c3, which is S24's src commit 73474af86 (w2hold, tpre,
    fpoll, cap) on master.
  - **e**: ebb7714b5, srcEarly (step 3).
- Variants with quick on:
  - **w**: m with `&gfx=quick`.
  - **sq**: s with `&gfx=quick`.
  - **cq**: m with `&gfx=quick` and `__knotGfOpts {cap: 20}` (S24's c1).
- Links: A_4, the daily and L, each with `&snd=none`.
- The kit is in `.claude/probes/K1456/s27/`:
  - `st27.ps1`: the runner, with its usage in the header.
  - `cold27.mjs`: one load.
  - `ana27.mjs <loads.txt> [--warm]`: the tables.
  - `bound27.cjs <loads.txt>`: step 2.
  - `src27.mjs <out dir> [kind regex]`: the start-up gap.

  Outputs stay untracked: `out/main/` holds 90 cold and 30 warm loads, and
  `out/early/` holds 30 cold loads.

### Step 1: the whole cold load, master against the commit before S26 (observed)

| link | build | first picture = full look | C (full0) own | A (full1) own | B (full2) own |
|---|---|---|---|---|---|
| A_4 | b | 15.66 [15.28-18.40] | 12.01 [10.79-12.42] | 14.42 [14.00-17.13] | 12.87 [11.53-15.53] |
| A_4 | m | 14.94 [14.54-16.34] | 9.67 [8.92-10.88] | 13.67 [13.17-14.29] | 13.39 [11.65-15.10] |
| daily | b | 15.23 [14.70-15.33] | 10.71 [10.65-13.39] | 13.95 [13.15-14.15] | 13.12 [12.77-13.56] |
| daily | m | 14.94 [13.69-15.63] | 10.39 [10.16-12.29] | 13.23 [12.44-14.46] | 13.12 [12.33-13.78] |
| L | b | 15.18 [14.66-17.40] | 12.06 [10.63-12.31] | 13.42 [13.13-16.19] | 13.94 [13.36-15.68] |
| L | m | 14.92 [14.73-15.02] | 10.30 [8.89-10.49] | 12.11 [11.91-13.72] | 13.51 [12.88-13.68] |

- Without quick, gf draws nothing until all three programs are in, so the
  first picture is the full look.
- Master's median is lower than b's by 0.72 s on A_4, 0.29 s on the daily
  and 0.26 s on L. On every link the two ranges overlap.
- The full look is 2.9-3.0 s over the 12 s target on all three links.
- A second master run 30 minutes later (`out/early`, same protocol) gave
  these full looks:
  - A_4: 14.74 [14.51-15.61];
  - daily: 14.96 [13.57-17.25];
  - L: 15.78 [14.27-16.49].

### Step 2: which program bounds the load (observed, master)

| link | C done | A done | B done | last of the three (of 5) | A - B (+ = A later) | C ahead of the last | full look - last link |
|---|---|---|---|---|---|---|---|
| A_4 | 10.53 [9.81-11.74] | 14.40 [14.03-15.15] | 14.27 [12.39-15.96] | A 3, B 2 | +0.17 [-0.84..+2.01] | 4.27 [2.91..4.34] | 0.39 [0.38..0.46] |
| daily | 11.23 [10.96-13.07] | 14.04 [13.29-15.25] | 13.93 [13.18-14.60] | A 4, B 1 | +0.11 [-1.01..+1.23] | 2.82 [2.18..3.37] | 0.39 [0.34..0.42] |
| L | 11.16 [9.75-11.38] | 12.98 [12.78-14.58] | 14.38 [13.75-14.56] | B 3, A 2 | -1.54 [-1.63..+0.83] | 3.36 [2.92..4.83] | 0.41 [0.35..0.45] |

- Since S26, A and B finish together and either one can be last:
  - In `out/early`'s master runs, A - B was -0.01 [-0.48..+1.04] on A_4,
    -0.01 [-1.15..+0.72] on the daily and +1.53 [-0.53..+1.81] on L.
  - On L the sign flipped between the two runs.
  - Before S26, A bounded A_4 in 5 of 5 loads (+1.59 [0.82..2.47]).
- C finishes 2.8-4.3 s before the last program.
- The full look comes 0.4 s after the last link.
- Inferred: to reach 12 s, both A and B must lose about 3 s of compile
  time. Cutting only one gains at most the gap to the other: by
  `ana27`'s trail column, 0.81 s on A_4, 0.68 s on the daily and 1.54 s on
  L.

### Step 3: S24's three switches on a quiet machine (observed)

| link | variant | quick picture | full look |
|---|---|---|---|
| A_4 | m / s (cold) | - | 14.94 [14.54-16.34] / 15.06 [14.27-18.66] |
| daily | m / s (cold) | - | 14.94 [13.69-15.63] / 14.53 [14.02-15.93] |
| L | m / s (cold) | - | 14.92 [14.73-15.02] / 14.32 [13.53-15.32] |
| A_4 | m / s (warm) | - | 1.46 [1.43-1.47] / 1.46 [1.46-1.48] |
| daily | m / s (warm) | - | 1.41 [1.37-1.43] / 1.39 [1.38-1.44] |
| L | m / s (warm) | - | 1.39 [1.36-1.40] / 1.40 [1.39-1.41] |
| A_4 | w / sq / cq | 4.93 [4.63-5.03] / 4.50 [4.44-4.82] / 4.77 [4.67-5.00] | 23.70 [22.32-26.11] / 22.86 [21.59-23.35] / 22.20 [21.47-22.80] |
| daily | w / sq / cq | 4.79 [4.76-4.93] / 4.89 [4.58-5.02] / 4.79 [4.72-5.12] | 20.46 [19.78-21.22] / 20.92 [20.22-21.40] / 19.87 [18.88-20.91] |
| L | w / sq / cq | 4.81 [4.69-4.90] / 4.89 [4.67-4.99] / 4.92 [4.83-5.12] | 18.94 [17.71-20.00] / 18.15 [17.49-20.38] / 19.09 [18.21-19.80] |
| A_4 | m / e (cold) | - | 14.74 [14.51-15.61] / 14.58 [14.34-15.02] |
| daily | m / e (cold) | - | 14.96 [13.57-17.25] / 14.84 [14.31-18.01] |
| L | m / e (cold) | - | 15.78 [14.27-16.49] / 14.70 [14.38-14.86] |

**Verdict.** No switch's range clears master's on any link, so there was
nothing to cherry-pick. The 0 px checks and `npm test` are for land-ready
switches only, so neither was run.

**The 20 fps cap (cq).**
- It acts only while gf draws during the load, so it was timed with quick
  on, as S24's c1 was.
- It took effect: gf drew 336-349 passes during the load, against 641-748
  for w on A_4.
- The main thread's long-task total (about 3.6-3.9 s) and machine CPU did
  not change.

**Sources earlier.**
- S24 never built this ("post the sources before the scene build;
  untested").
- S27 built it as srcEarly (ebb7714b5):
  - `gfPreload()` at the top of `main()` starts the gf module's import;
  - `createFrameLoop` makes the gf app if the module is already in, which
    starts the compile worker and posts the sources before the first scene
    build;
  - a switch, `__knotGfOpts.srcEarly = false`, turns it off.
- The sources were posted earlier on every link:
  - A_4: 0.82 [0.77-0.85] to 0.57 [0.48-0.58];
  - daily: 0.83 [0.79-0.88] to 0.64 [0.59-0.67];
  - L: 0.76 [0.71-0.84] to 0.57 [0.56-0.59].
- The first GL link is still at about 0.41 s, so 0.15-0.24 s of gap
  remains.
- The full look stayed inside master's range on all three links.
- Inferred: an earlier post can now gain at most about 0.2 s. That is below
  the run-to-run spread, and the load is A's and B's 13 s of compiling.

**The warm 1 s wait (K1783): tpre and fpoll, the s build on warm loads.**
- There is no change (table above).
- The worker has linked all three programs by 0.56-0.58 s (own 0.06, 0.07
  and 0.12 s), but the first picture comes at 1.39-1.46 s.
- One warm load was read in full (`a4_m_r2_warm.json`):
  - the worker had linked by 0.55 s;
  - main's own links of the three programs were at 1.089, 1.141 and
    1.199 s;
  - main-thread long tasks were at 0.854 s (242 ms) and 1.308 s (94 ms);
  - the first pass was at 1.446 s.
- Inferred, from one load: main-thread work fills the warm wait, not
  compiling. The next check is a main-thread profile of a warm load from
  0.55 s to 1.45 s.

**w2hold** does nothing without quick. The sq variant covers it.

### Step 4: `gfx=quick` on against off (K1784, observed)

| link | off: first picture = full look | on: quick picture | on: full look | full look, on - off (medians) |
|---|---|---|---|---|
| A_4 | 14.94 [14.54-16.34] | 4.93 [4.63-5.03] | 23.70 [22.32-26.11] | +8.76 |
| daily | 14.94 [13.69-15.63] | 4.79 [4.76-4.93] | 20.46 [19.78-21.22] | +5.52 |
| L | 14.92 [14.73-15.02] | 4.81 [4.69-4.90] | 18.94 [17.71-20.00] | +4.02 |

- Both the earlier quick picture and the later full look clear their
  ranges on all three links.
- With quick on, each full program's own time grows on A_4:
  - C: 9.67 to 16.18 s;
  - A: 13.67 to 22.75 s;
  - B: 13.39 to 21.75 s.
- Machine CPU during the load rises from 15-18% to 28-36%.
- Inferred, not isolated: with quick on, the full compiles share the GPU
  process with a page that draws every frame.

### Commits on k1456-s27

| commit | what it holds |
|---|---|
| a8872f2c3 | S24's switches and the kit (the s build) |
| 17f024785 | ana27 and src27 |
| 48acb6550 | src back to master; st27's Get-Counter retry |
| ebb7714b5 | srcEarly (the e build) |
| dceeb566f | src back to master; bound27 |
| this commit | the handoff |
