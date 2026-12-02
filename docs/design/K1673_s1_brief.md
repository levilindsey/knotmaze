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


