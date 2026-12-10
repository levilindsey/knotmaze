# K1456 S7: a cheaper first program (idx 10), so the cold first gf picture drops again (rp=gf)

Levi, 2026-12-08: "We've really got to fix the initial load time. Let's focus on perf this week". Master:
A_4's cold first gf picture is 42 to 45 s on the desktop (fresh profile). K1744 s1 (handoff in
`docs/design/K1744_s1_brief.md` on branch `k1744-s1`, tools `.claude/probes/K1744/` there) showed where
that time is: the compile worker starts at about 1 s and its program **idx 10** (one fragment shader of
128,638 characters) links 39 to 43 s later; nothing else is on the critical path (today's load programs are
done by 12.7 s and do not measurably delay it; the first gf frame's own links are cache hits, 0.2 s). idx 11
compiles beside it (`COMPILE_PAR` 2). idx 10's own compile varies about 2 s run to run.

S6 (`docs/design/K1456_S6_brief.md`, on master) split the full programs in two passes (`gf_halves.ts`:
pass A up to the look writes an RGBA32UI target, pass B re-runs the scan and reads it). S3/S4 (branch
`k1456-s3`, `docs/design/K1456_S3_brief.md`, `K1456_S4_brief.md`; tools `.claude/probes/K1456/s3/`, `s4/`)
have an offline FXC harness and per-part timings.

## This stage

1. **Observed, one table (at most 30 minutes):** which half idx 10 and idx 11 are; idx 10's cold link
   alone (`__knotGfOpts.cpar = 1`, and with idx 11 delayed) against beside idx 11; and where inside idx 10
   the FXC time goes (S3's offline harness: time the shader with parts stubbed out, the largest three
   contributors named).
2. **Cut it.** You own the technique: a further split (a third pass), a cheaper form of the costliest part
   (FXC's cost is superlinear in function size and loop unrolling: bounded loops, `[loop]`-like forms via
   non-constant bounds, splitting a large function, removing dead branches for the first picture's route), or
   a small "first picture" program that draws the same pixels for the reveal's start while the full one
   compiles behind it. Whatever is chosen draws the same pixels as master.
3. Off Direct3D (`GfPass.halves` false) nothing may get slower or change; say what your change does there.

**Checks:** cold first gf picture on A_4 (`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`) and the daily
(`?daily=1&rp=gf&gfh=1`), five fresh profiles each for master and the change, interleaved, load noted;
warm return no slower (about 1.6 s); 0 px against master at rest on A_4, L
(`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`) and D_1 (`?1&tlk=border&rp=gf&gfh=1`), `PRELOAD=1`, `&phw=0`,
master-vs-master control (`.claude/probes/K1456/s6/px6.ps1`); gf pass time mid-drag on A_4 within 5% of
master (S6's `drag.ps1`); a frame capture from load to 5 s past the first gf picture on a cold profile and
across the reveal's end (no blank frame, no frame of today's renderer, no visible change when a later
program swaps in; view the frames yourself).

**Done:** A_4's cold first gf picture at least 20% sooner than master the same hour (median of five), the
daily no slower, the checks above, `npm test` and `npm run build` green, every pin moved named (no golden
re-frozen). Otherwise nothing lands: report step 1's table and what a next stage would need.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s7 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s7 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1456/s7/`. Ports 5975 to 5979. No other agent is editing `src/` now.

**The perf lock goes stale at 30 minutes:** hold it at most 25 minutes at a time (`scripts/perf_lock.ps1`),
release and re-take between batches. Never delete another owner's lock; wait inside one blocking command.

**Keep your context small:** long output to a file, read at most 40 lines; test and build output to a file,
read the last 15 lines; Get-Content ranges of at most 60 lines; never read a json, log, trace, capture or
shader source whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Wait for a measurement batch inside ONE blocking command; do not end your turn while a batch runs.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock; a fresh `--user-data-dir` per cold load, one build per
profile (never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your
build. Kill your servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before
you stop. **Never force-remove a git worktree or recursively delete a folder that holds a `node_modules`
junction.** Never terminate the compile worker mid-link. Commit WIP on `k1456-s7` at every milestone, the
first within 30 minutes, and after any compaction (`git add -f` for probe tools, never outputs). Never
push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical
work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (landable, yes or no), step 1's table, the change, the cold and warm tables, the pixel
counts, the pass times, the frame capture, pins moved, what is left; then `Ledger items` and the handle
fields.

## Handoff

Stopped 2026-12-08 22:35 (started 21:39), with Done not met. **Not landable**: the change shown below
makes the first picture 13% sooner (the brief's bar is 20%). Tools are in `.claude/probes/K1456/s7/`. Outputs
are untracked, in that folder's `out/` (b1: step 1's cold batch and the worker sources, v: offline FXC
variants, c1 and c2: the A/B).

**Step 1 (observed).** On master A_4, idx 10 is the look+reveal set's pass A (layers side, 128,638
chars) and idx 11 is its pass B (131,785 chars). The worker order is 10, 11, 0, 1, 13, 12, 4-9, 2, 3.

| idx 10 (pass A) cold link | time |
|---|---|
| alone (`cpar` 1), from the worker's start | 30.2 s |
| beside idx 11, then beside idx 0 (the no-reveal pass A, which starts when 11 ends) | 41.5 s |

idx 11 takes 13.2 s alone and 20.6-24 s beside idx 10. Offline FXC of idx 10 (2 lanes, separate CCDs,
`var7.mjs` / `layervar.mjs` / `fxcbatch.ps1`), against a base of 24.7 s:

| Variant | FXC time | Saving |
|---|---|---|
| cutJoin loop + vertex cap removed | 11.1 s | 55% |
| `cutJoin` stubbed | 15.6 s | 37% |
| corner faces loop removed | 18.1 s | 27% |
| `vtx` stubbed | 19.6 s | 21% |
| `fillBur`, `composite`, `armBur` stubbed | 21.5 / 22.9 / 23.3 s | small |
| `foldD` stubbed, cfg loop run once | about 26-28 s | none (the cfg loop is not unrolled) |

**The change (3969571f2, exact: no program text changes).**
- The compile worker gets `first` (`GfPass.firstSources()`: the first picture's spec'd fulls, here idx 10 and 11).
- Until each program in `first` is linked, the worker starts nothing else, so idx 0 no longer starts beside pass A.
- `__knotGfOpts.cgate = false` restores the old behaviour.
- Off Direct3D (`GfPass.halves` false), `firstSources` returns [], and the worker runs exactly as master.

**Cold first gf picture** (pass1, s; interleaved, fresh profiles, CPU load 1-29%):

| Link | master | gate | Change |
|---|---|---|---|
| A_4 (c1) | 44.53 43.95 43.60 40.28 43.69, median **43.69** | 38.42 36.02 36.55 39.44 37.99, median **37.99** | -13.0% |
| A_4 (c1 + c2, six each) | median 43.65 | median 37.80 | -13.4% |
| daily (c2) | 46.75 40.69 40.80 42.91 38.85, median **40.80** | 38.05 37.65 37.77 38.79 37.86, median **37.86** | -7.2% |

- Under the gate, idx 11 links at 22.4-24.6 s and idx 10 at 35.3-38.8 s; on master idx 10 links at 38.2-46.2 s.
- Warm A_4 return, one each: master 1.89 s, gate 1.99 s.
- `npm test` and `npm run build` are green on 3969571f2.
- Not run, because the stage could not land: px6, drag and the frame capture.

**Anomaly, not diagnosed.** t7's "shown" (the loader's opacity read as "0") fired at 0.86 s and 0.84 s on gate
runs c1 #2 and #6: 2 of the 11 gate cold loads, and none of the 15 master cold loads (b1, c1, c2).
- This is before the worker exists (1.1 s). The gate's only new code runs in `startCompileWorker`, so the code
  before it is the same in the two builds.
- Two of 26 cold loads both landing in the gate's 11 has a one-sided Fisher p of 0.17: this is no evidence that
  the gate causes it.
- t7 records only the time, so the record cannot say more (`lup` 1, then `shown` 855.7 ms in
  `out/c1/t7-2-s-a4.json`).
- Inferred: the 20 ms poll caught the loader blink at the pre-settle's start, where lifecycle.ts calls
  `loader.hide()` and then `showLoader()`, which shows it again 120 ms later.
- Check with fcap frames before landing the gate.

**Why scheduling alone stops near 14%.**
- Pass A alone, from the worker's start, is about 31 s.
- Any program beside it adds a third: about 4-7 s for pass B's whole link. Running pass B after A would be
  about 45 s.
- So the best order of these two programs is about 36-37 s, against a 20% bar of 35 s.

**What a next stage needs.** Pass A's own compile has to fall by 3 s or more, exactly, or move into pass B.
Two-way contention runs about 1.33x. Inferred from that factor: halves of equal cost under the gate would
draw at about 30 s, 30% sooner.
- The costly parts are `cutJoin` (and the cutJoin loop) and `vtx`, together 55% offline. Both run per surface
  inside layers(), inside the cfg loop, and feed composite().
- So moving them needs their per-surface results carried between passes, either to B or to a third pass.
- First, measure in the mirror (eval.ts) how many (cfg, surface) pairs per pixel get a nonzero cutJoin or
  vertex value.
- The gate (3969571f2) belongs in that stage, or lands on its own if Levi takes 13%.
