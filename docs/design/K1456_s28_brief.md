# K1456 S28: pass B's compile seconds, and why a program compiles slower inside the load

Levi, 2026-12-08: "We've really got to fix the initial load time."
Target: full look 12 s cold on the desktop; it is 14.9 s (S27,
docs/design/K1456_s27_brief.md, Handoff). Bar: the picture does not
change (0 px at rest on A_4, D_1, L and the daily).

## What is known (observed)

- Inside a cold load A and B finish together at 13.1-13.7 s, C at about
  10 s; the full look follows the last link by 0.4 s. Cutting one of A
  and B alone gains at most the gap to the other (0.7-1.5 s).
- Compiled ALONE, cold (S25, S26): A 9.47 s, B about 8.9-9.5 s, C
  6.86 s. So each program takes about 1.4x as long inside the load as
  alone, and 1.6-1.7x more again with the quick tier on (S27).
- Pass A (S25): rearranging loops gives nothing, only removing code;
  S26's uniform block gave A 1.0 s and C 2.4 s and B nothing.
- Pass B (S17/S19, offline): `lkGap` is about 5.7 s of B.

## This stage

1. The 1.4x. Find where the extra seconds go when three programs
   compile together: is the GPU process compiling them on separate
   threads at one core each, or sharing fewer (count busy threads in the
   GPU process during the compile window; ETW or per-thread CPU time
   through `Get-Process`/`Get-CimInstance`, or Chrome tracing's gpu
   categories); is the main thread or the worker blocking a link call;
   does it scale with the number of programs (time 1, 2 and 3 of the
   same program started together with S25's harness)? Report the
   mechanism as observed, then try what it suggests (for example
   compile order or stagger, fewer programs at once, a different
   compile entry point) and time the whole cold load with S27's kit.
2. Pass B's attribution, as S25 did for A (stub one part at a time with
   S25's harness: `lkGap` and its inner loops, the paint library, each
   helper inlined at several sites). A table of seconds per part.
3. For B's costliest part, variants that REMOVE code while drawing the
   same picture (not loop rearrangements: S25 showed those give
   nothing). If none exists, say what the part's code is for, so the
   coordinator can put a look question to Levi with a picture.

Land-ready for any src change: its whole-cold-load range clears
master's (S27's kit, n >= 5, interleaved, perf lock), 0 px at rest
against master on A_4, D_1, L and the daily, 0 px mid-drag on A_4 (S26's
kit), drag frame time not worse, `npm test` green.

Test links: A_4 `?4.FGH1HtvQeDjm6e4BII`, D_1 `?1&tlk=border`, L
`?3.FCBQ1H6L4-6NPbeg8HHN09w`, daily `?daily=1`.

## Rules

- Branch `k1456-s28` in its own worktree off origin/master, PowerShell
  only. Commit WIP at every milestone; never push; never edit LEDGER.md.
  Tools under `.claude/probes/K1456/s28/` (`git add -f`, outputs
  untracked); reuse the s25, s26 and s27 kits.
- Never terminate the gf compile worker mid-link. Never use Chrome's
  `--virtual-time-budget`. No physics golden changes. No look change and
  no removed border: a cheaper picture is Levi's call.
- Stop when land-ready with steps 1-3 done, or at 2 h wall clock
  (`Get-Date` now and at each milestone). Then commit, append a
  `## Handoff` here and report: the mechanism, the tables (observed, n
  and ranges; inferred marked so), what is land-ready, a `Ledger items`
  list and the handle fields.

## Handoff

2026-12-11, 06:51 to 08:05. Steps 1-3 are done, and nothing is
land-ready. src on `k1456-s28` equals master (be2c4e032): the branch
holds only the kit and this handoff.

**How it was measured.** Unless marked inferred, everything below is
observed.
- Machine: the desktop (Ryzen 9 5900X: CCD0 = logical 0-11, CCD1 =
  12-23, SMT siblings 2k and 2k+1; RX 6800 XT, ANGLE D3D11). Every run
  held `scripts/perf_lock.ps1`, and no other agent was running.
- Times are seconds, given as median [min-max].
- **alone**: one program compiled by itself (S25's `one25.mjs`, or S21's
  `par21.mjs` config A, B or C).
- **ABC**: the three compiled at once outside any page (`par21.mjs`).
- **cold load**: S27's protocol (`cold27.mjs`; `cold28.mjs` adds env
  `PRE`, a wait in ms between Chrome's launch and the navigation). Each
  load uses a fresh profile and passes a quiet gate.
  - **own** is a program's issue-to-done time on the compile worker's
    clock.
  - **full** is the full look.
- The kit is in `.claude/probes/K1456/s28/` (each header gives its
  usage):
  - `step1_28.ps1`: bare and real runs, with samplers.
  - `cr28.ps1`: S27's whole-cold-load runner, plus PRE and affinity.
  - `chain28.ps1`, `chain28b.ps1`, `chain28c.ps1` and `chain28d.ps1`:
    the lock holds.
  - `clk28.mjs`: logical processors busy, SMT pairs and CCDs, per second.
  - `tl28.mjs`: other busy threads.
  - `tr28.mjs`: the trace's long tasks beside the compiles.
  - `fl28.mjs`: the scene flags a link writes.
  - `sp28.mjs`: flag-specialized sources.
  - `st28.mjs`: step 2's one-part stubs of B.
  - `val28.mjs`: checks that each source passes ANGLE's translator.

  Outputs stay untracked in `out/`:
  - `s1`, `s1b` and `s1c`: step 1;
  - `pre/loads.txt`: the PRE A/B;
  - `flags.txt`;
  - `spB.*` and `spAC.*`.

### Step 1: the 1.4x (mechanism)

**Observed.** One cold load's 1.4x has two parts.

| program | alone | ABC, no page | cold load, 6 s PRE: own | cold load, fresh launch: own |
|---|---|---|---|---|
| C | 6.56 [6.49-6.76] n4; 6.72, 6.64 | 8.62, 8.99 | 8.84 [8.61-9.48] n15 | 10.22 [9.47-12.46] n15 |
| A | 8.92 [8.79-9.03] n4; 8.99, 9.12 | 12.43, 11.13 | 11.89 [11.44-12.54] n15 | 13.33 [12.43-17.77] n15 |
| B | 8.46 [8.40-8.48] n4; 8.61, 8.89 | 11.03, 10.69 | 11.71 [11.12-12.36] n15 | 13.20 [11.67-19.92] n15 |

**Part 1: three FXC compiles at once on one CCD, about 1.3x.**
- ABC with no page at all is already 1.25-1.39x over alone.
- With the 6 s PRE wait, the cold load's own times fall inside that
  range (1.33-1.38x).
- Windows put every compile thread on CCD0, in every clk sample of every
  load (`clk28`: ccd1 0 throughout).
- Two B's at once:

  | placement | B times |
  |---|---|
  | two cores on different CCDs (0x1001) | 8.77-9.78 |
  | two cores on one CCD (0x5) | 9.56-11.04 |
  | SMT siblings (0x3) | 13.87-16.50 |

- Inferred: the shared-CCD cost is the CCD's L3 (cross-CCD is nearly
  free). The page cannot set the GPU process's affinity.

**Part 2: a fresh Chrome launch, about 1.12x on top (1.8 s of whole
load).**

The PRE A/B, master be2c4e032, `cr28.ps1`, n = 5 per cell, interleaved
and reversed every round:

| link | fresh launch: full look | 6 s PRE: full look |
|---|---|---|
| A_4 | 14.91 [14.61-19.18] | 13.14 [12.82-13.37] |
| daily | 14.51 [14.25-21.14] | 12.77 [12.52-13.47] |
| L | 14.59 [14.45-15.33] | 12.65 [12.38-13.38] |
| all 15 | 14.61 [14.25-21.14] | 12.82 [12.38-13.47] |

The ranges do not overlap on any link. The traced pair (`out/s1c`,
A_4) showed the following:
- **Fresh launch** (full 15.37): the compiles ran 0.88-11.74 (C),
  0.96-13.56 (B) and 0.90-14.93 (A) s into the trace.
  - At 3.93 s the browser process ran its deferred start-up tasks:
    - `system_cpu/cpu_probe_win.cc Update`, 330 ms on each of two
      threads;
    - `MigrateTaskbarPins`;
    - `PredictorDatabase`;
    - `LoadBlockList`.
  - From 1 to 4.2 s, 5.0-6.0 cores were busy, against 3.9-5.2 cores in
    the PRE load.
  - From 6.2 to 10.3 s, two compile threads sat on logical 6 and 7, one
    physical core (`smtPairs 1` in five samples). Alone on a core, a
    compile is 1.4-1.9x faster (the BB 0x3 row against 0x1001).
- **6 s PRE** (full 12.78): no SMT pair in any sample, and 2.3-5.2 cores
  busy.
- s1b's pinned fresh loads, one logical processor per core (0x555 and
  0x555555): 14.06-14.90 s, against 15.50 and 16.58 unpinned (n = 2
  each).
- Inferred: part 2 is the fresh launch's own work, plus the scheduler
  pairing compile threads on SMT siblings while that work runs. A
  browser that is already open (most returning users) skips it.

**What the mechanism suggests, and what was tried.**
- Neither part is the page's to change. Affinity and Chrome's launch
  work sit outside it.
- Inferred: fewer at once (S24's cap) or a stagger trades part 1's 1.3x
  for a longer serial chain: A + B alone is 17.4 s.
- S27's S24-switch whole-load runs already cover order and stagger, and
  none cleared. S28 timed no new app-side order variant.
- The lever that does reach the whole load is less code per program
  (step 3).

### Step 2: pass B's seconds per part

Stubbed B, compiled alone with S25's `one25.mjs` (n = 4). "Saves" is
the same batch's base minus the stub.

Inferred: savings are not additive. Each stub also lets FXC drop
whatever only that part fed.

- Batch 1, base 8.49 [8.40-8.77]:

  | stub | wall s | saves |
  |---|---|---|
  | lkGap returns 0 | 3.47 [3.45-3.50] | 5.02 |
  | lkGap's merged loop removed | 3.74 [3.70-3.82] | 4.75 |
  | piece trips skipped | 7.88 | 0.61 |
  | window-own and inherited trips skipped | 7.35 | 1.14 |
  | inherited trips only | 8.42 | 0.07 |
  | depth() | 8.05 | 0.44 |
  | lkWinSl (2 sites) | 6.93 | 1.56 |
  | lkInhAt (2 sites) | 7.09 | 1.40 |
  | lkNearOn | 8.24 | 0.25 |
  | lkCut | 8.29 | 0.20 |
  | lkInhRzT | 7.66 | 0.83 |
  | corner mix | 6.72 | 1.77 |
  | route | 6.48 | 2.01 |
  | rim | 8.31 | 0.18 |
  | ball | 7.29 | 1.20 |
  | corner arm | 7.89 | 0.60 |
  | marker | 8.20 | 0.29 |
  | fringe | 7.90 | 0.59 |
  | over edge | 8.25 | 0.24 |
  | explore look | 8.10 | 0.39 |

- Batch 2, base 8.64 [8.53-9.28]:

  | stub | wall s | saves |
  |---|---|---|
  | paint | 7.58 | 1.06 |
  | pulse | 8.13 | 0.51 |
  | fx | 8.28 | 0.36 |
  | walk | 7.44 | 1.20 |
  | colourW | 8.61 | 0.03 |
  | arc | 8.72 | none |
  | tanS | 8.58 | 0.06 |
  | lookQ | 8.35 | 0.29 |
  | foot2 | 8.63 | 0.01 |
  | exAt (5 sites) | 7.64 | 1.00 |
  | rvM | 8.41 | 0.23 |
  | rd | 8.76 | none |
  | keys (member, depth, tipSink) | 6.67 | 1.97 |
  | inSector | 8.54 | 0.10 |

- The costliest part is **lkGap's merged loop**: 4.75 of B's 8.5 s
  (gf_look.ts 2294-2541).
  - Inferred from the stub rows: most of its cost is the tail every trip
    kind shares, which runs on each piece, window-own and inherited trip:
    - `exg = uExLive>0.5 ? exAt(..) : 1`;
    - the lkCut pair;
    - lkInhRzT.

    Removing any one trip kind saves little.

### Step 3: removals that draw the same picture

**Scene-flag specialization: uniform to constant.** This removes code.
The picture is the same only on scenes whose flags match.

`fl28.mjs` records every value each test link writes in its first 3 s
after gf's first pass:

| link | uExLive | uGwLive | uGi | uGapSh |
|---|---|---|---|---|
| A_4 | 0 | 1 | 26624 | 0.45 |
| D_1 | 0 | 1 | 24576 | 0.45 |
| L | 0 | 1 | 24576 | 0.45 |
| daily | 0 | 1 | 26624 | 0.45 |

Alone (`one25.mjs`, n = 4, wall s):

| variant | C | A | B |
|---|---|---|---|
| base | 6.56 [6.49-6.76] | 8.92 [8.79-9.03] | 8.46 [8.40-8.48] |
| noEx (uExLive = 0) | 6.12 [6.08-6.18] | 8.40 [8.38-8.64] | 6.87 [6.86-6.87] |
| noInh (uGi = 0) | 6.52 [6.51-6.80] | 8.82 [8.80-8.84] | 6.64 [6.63-6.64] |
| noInhEx | 6.13 [6.10-6.15] | 8.40 [8.37-8.45] | 5.37 [5.34-5.38] |
| noGw (uGwLive = uGi = 0) | - | - | 6.38 [6.36-6.39] |

- **noEx matches all four links**: uExLive is 0, and every explore site
  reads 1 (gf_explore.ts's header).
  - Inferred: noEx is the same picture there. That needs the 0 px check.
  - It cuts B by 1.59 s, A by 0.52 s and C by 0.44 s alone.
  - Inferred: since S26, A and B end together, so the whole load would
    gain roughly A's share × 1.35 ≈ 0.7 s. That leaves B well clear of A.
  - It is not land-ready, because the explore code is needed whenever
    the renderer declares pieces (gf_app.ts 1500-1527: the thread
    reveal and the K1434 burn). A src version needs:
    - a second program set, compiled when a scene first declares
      pieces;
    - or the flag known before the 0.81 s source post. Today the
      sources are scene-independent.

    Not checked: whether any of the four links declares pieces later in
    play.
- **noInh does not match.** uGi > 0 on all four links: the K1604
  inherited windows are live. Its B saving (1.82 s) would be a look
  change. noGw does not match either.

**No removal draws the same picture on every scene.** What lkGap's
merged loop does, for a look question if the coordinator wants one:
- The **piece trips** are the thread's own gap cut at each crossing: lookQ, lkArc,
  with the cSelf and oC skips.
- The **window-own trip** (w0, K1458) is the far-reach cut of a window
  slot's own over (lkNearOn).
- The **inherited trips** (K1604 s11/s14/s16) are the cuts that over
  threads hand to a neighbouring window (depth(), and br 3's inner loop
  over iO).
- The **named-over branch** (br 2, K1482 s8 / K1561) and the second
  lkCut (c2, K1482 s16 joints) close a window's cut at a named over.
- The **shared tail** applies the thread reveal's visibility (K1396
  exAt), the sinT tangent and the K1604 rz fade.
- The **preamble** holds:
  - lkWinSl / lkInhAt (the window slot and the inherited list);
  - the slot border codes (K1584 s4/s7/s10, K1482 s16);
  - the K1733 shadow scA;
  - the K1627 / K1627 s3 corner rules.

### Land-ready

Nothing. src equals master. No src change was made, so no picture or
drag check was needed.

### Ledger items

- **K1456 S29 (Next):** specialize gf's programs to the explore flag.
  - Compile them without the explore code (uExLive constant 0) when the
    scene declares no pieces, and compile a second set on the first
    `setExplore` with pieces.
  - Measure with S27's kit (n ≥ 5).
  - Checks: 0 px against master on A_4, D_1, L and the daily; 0 px
    mid-drag on A_4; drag frame time; `npm test`.
  - Expected, inferred: about 0.7 s of whole load.
  - Evidence: `out/flags.txt`, `out/spB.*`, `out/spAC.*`.
- **K1456 measurement condition (Waiting on Levi):** S27's kit launches
  Chrome and navigates at once, so it counts Chrome's fresh-launch work.
  - That is 1.8 s median: 14.61 against 12.82 with a 6 s PRE wait, over
    15 loads each.
  - Which condition does the 12 s target mean: a cold browser, or a
    cold page in a running browser? `cold28.mjs` env `PRE=6000` is the
    switch.
- **K1456 residual:** two fresh-launch loads in round 4 of the PRE A/B
  took 19.18 s (A_4) and 21.14 s (daily), against 14.3-15.3 for the
  others. Quiet gate 10% and 4%, CPU 17 and 20 s against 14-15.
  Unexplained.
- **Idea:** two FXC compiles on one CCD cost about 1.1-1.3x each over
  alone, against about 1.0-1.1x across CCDs (the BB rows).
  - The page cannot place them.
  - A Chrome or ANGLE flag that spreads compile threads would be a
    question for upstream, not this repo.

### Handle fields

- owner: the coordinator's claude session (this agent: K1456 S28,
  finished)
- branch: `k1456-s28`, worktree
  `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s28`
- last commit: this handoff's commit on `k1456-s28`
- evidence: `.claude/probes/K1456/s28/` (tools tracked, `out/` untracked)
- next: S29, per the first ledger item
- brief: `docs/design/K1456_s28_brief.md`
