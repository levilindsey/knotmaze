# K1673 stage 1: rp=gf's cold compile takes two to three minutes: find what costs it and cut it exactly

Performance, exact looks (0 px). The gf shader sources and their builder in `src/render/gpu_field/` and the
GLSL they include. Read first: the `## Handoff` of `docs/design/K1665_s1_brief.md`,
`.claude/probes/K1665/notes.md` (cwdiag.mjs, cpu_sample.ps1), and K1565 and K1456 in the ledger
(`node $HOME/Repositories/claude-config/tools/ledger.mjs show K1565 K1456 --repo .`) with the handoffs they
point to: K1565 bisected this once (the three corner loops in `layers` cost 14.7 s of about 50 s).

## Known (observed)

- On a fresh desktop profile the compile worker links idx 0 first, the full program (110k characters), and
  that one link takes 114-171 s on one GPU-process thread at about 1 CPU-second a second (b and A; the 12
  shader sources are byte-identical across the test links). Warm: 1.3 s. At K1565 the largest program took
  about 50 s. Until it links, the player sees today's renderer.
- Inferred, not tested: the time is FXC (HLSL compile under ANGLE D3D11).

## This stage

1. **Where the time goes.** Time the link of idx 0 cold, alone, on a quiet machine (the perf lock; fresh
   `--user-data-dir` each run, or the shader cache disabled, so every run is cold; say which). Then bisect as
   K1565 did: variants of the program with one part stubbed (each loop, each large function, each table
   lookup family, the define sets), each timed cold, until the parts that cost more than 5 s are named, with
   seconds. Also `git log` the shader builder since K1565's date to see which commits grew it, and time the
   program at two or three of those commits if the bisect leaves the growth unexplained.
2. **Cut it exactly.** For the expensive parts, in order of seconds: rewrite so FXC has less to do with the
   same arithmetic per pixel (bounded loops with constant trip counts and early `break` replaced by masks or
   the reverse, whichever FXC unrolls less; shared code in functions instead of repeated inline; fewer
   dynamic-index paths; splitting a rarely-true branch out), or link a small first program sooner (the
   compile order: a program that can draw this design first, the full one after) if the code already
   supports per-design programs. Every change 0 px against master on A, L and D after the switch
   (`.claude/probes/K1650/exact.mjs`: read its notes on the fit camera and the flow clock) and no slower per
   frame (gf pass ms within noise on A).
3. **Done:** the table of parts and seconds; the cold link of idx 0 down at least 30 % with 0 px and
   `npm test`, `npm run build` green: land-ready. Less than that but exact and faster: land-ready all the
   same, with what is left and why. If the cost is spread evenly with nothing to cut: say so with the table.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1673-s1` (`git worktree add -b k1673-s1 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1673/`. One other agent runs now on other files: share the perf lock, and expect its timings to hold it for minutes. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5852; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1673/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.

## Handoff

(Stage 1, 2026-12-01 11:12-12:21, stopped on Done. Branch `k1673-s1`, worktree
`.claude/worktrees/k1673-s1`; the code is one commit, 369c9652a; tools and numbers in
`.claude/probes/K1673/` (notes.md).)

**Ready to land: yes.** It is exact (0 px), it links faster cold, the pass ms are level and the tests are green.
Pooled over two sessions the cut is -28.5 %, just under the 30 % target: -32 % in one session, -24 % in the
other.

**Cause (observed by a timed bisect, inferred shares).**
- The look block is about 77 % of idx 0's cold link.
- Inside it, lkGap, the gap cut with its candidate loop, the over-thread far term and the inherited-window loop,
  was inlined twice: once in main's lkgI loop and once inside lkFringe.
- FXC inlines every call, so lkFringe's copy cost about 25 % on its own.

Bisect: each part's time is with that part stubbed, compared with control links in the same parallel batch; a stub
lets FXC drop what feeds it, so it overstates its own part.

| part stubbed | time | controls in batch |
|---|---|---|
| look block (all) | 90.8 s | 397.6 / 400.0 |
| layers | 111.5 s | 397.6 / 400.0 |
| lkGap | 216.1 s | 397.6 / 400.0 |
| cutJoin | 306.6 s | 397.6 / 400.0 |
| vtx | 357.2 s | 397.6 / 400.0 |
| lkRoute | 364.0 s | 397.6 / 400.0 |
| lkNearOn | 366.1 s | 397.6 / 400.0 |
| depth | 382.5 s | 397.6 / 400.0 |
| member | 390.4 s | 397.6 / 400.0 |
| two 24-step ex loops | 394.4 s | 397.6 / 400.0 |
| lkGap + lkRoute + lkFringe | 115.0 s | 333.5 / 333.0 |
| lkCut | 225.9 s | 333.5 / 333.0 |
| lkFringe | 250.3 s | 333.5 / 333.0 |
| lkInh | 262.0 s | 333.5 / 333.0 |
| lkGap's candidate loop (`j < np`) | 294.2 s | 333.5 / 333.0 |
| main's lkgI loop as one lkGap call | 318.9 s | 333.5 / 333.0 |

**The change (gf_look.ts only: lookForm's swap string, lkFringe).**
- lkFringe is split into `lkFringeSel` (which piece the fringe pixel reads) and `lkFringeCut` (the fringe cut from
  a gap it is given).
- The look block computes the gap query on the labelled path or the fringe path, and calls lkGap at one site
  (main's lkgI loop).
- POST hands that one result to `lkFringeCut`.
- The arithmetic per pixel is the same: lkGap takes its arguments by value, lookQ is pure, lkBs and lkTw are reset
  after the loop, and LKDK is empty without TIER.
- Tests updated: gf_ball, gf_look (the lkGap( count) and gf_corner_self:42.

**Numbers (observed).** Idx 0 linked cold and alone in a bare WebGL page (`ctime.mjs`, SERIAL=1, a fresh profile
per link, under the perf lock):

| session | master m1 / m2 | branch b1 / b2 | change |
|---|---|---|---|
| t1 | 82.0 / 94.7 s | 56.3 / 63.6 s | -32 % |
| t2 | 71.4 / 71.4 s | 53.1 / 55.5 s | -24 % |

- The master controls spread 15 % within t1 and 0.03 s within t2, and master's level moved 88 to 71 s between the
  two sessions.
- Exactness (K1650's exact.mjs and cmp.mjs): A, L and D each 0 px on c1, c2, c3 and steady, with the same hashes
  and views.
- gf pass GPU ms in a 10 s drag of A:

  | run | p50 | mean |
  |---|---|---|
  | master | 6.46, 6.50 | 9.93, 11.38 |
  | branch | 6.29, 6.30 | 11.35, 11.17 |

  The means follow the drag's rebuild count.
- npm test: 3261 tests passed. npm run build: green.

**What is left.**
1. The two second-cut candidates in make2.mjs. In one parallel batch with controls 205.2 / 198.5 s:
   - v1, lkNearOn's `-40..40` loop on its own `-n..n` bounds (the same iterations): -4 %.
   - v3, lkGap's over-thread site folded into the inherited loop as i = -1, so one site each for lkNearOn, lkArc,
     depth and exAt: -7 %.
   - Both together: -7 %.

   Each is about twice the control spread, so not proven. v3 rewrites text that gf_corner_self.test.ts:41 and 64
   and gf_inherit.test.ts:269 pin. `apply2.mjs v1|v3|v13` applies either to gf_look.ts. Next, for either one:
   - the solo m b b m timing (`t1.ps1 -B <dir>`);
   - exact.ps1 on A, L and D;
   - the pass ms, npm test and npm run build.
2. Untimed: the in-app 114-171 s (idx 0 with the other programs compiling alongside), measured after the cut.
   - On one profile, A's switch came at 141.6 s on master (all programs cold) and at 106.8 s on the branch.
   - The branch's load compiled cold only the programs the cut changed, so that pair is not an A/B.
3. Not tried: layers (about 70 % when stubbed, but the stub also kills the look block through `lab`), cutJoin and
   vtx.

Worktree cleanup: `(Get-Item node_modules).Delete()` before any `git worktree remove`.


