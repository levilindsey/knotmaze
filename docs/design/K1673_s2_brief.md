# K1673 stage 2: the cold compile again: the two timed cuts, then layers, cutJoin and vtx

Performance, exact looks (0 px). `src/render/gpu_field/` shader sources and the tests that pin their text.
Read first: the `## Handoff` of `docs/design/K1673_s1_brief.md` and `.claude/probes/K1673/notes.md` (ctime,
flat, make1/make2, apply2.mjs, run2/run3 are yours to reuse), and K1565's handoff for what was tried on
`layers` before.

## Known (observed, stage 1, dafe3437e on master)

- idx 0's cold link alone is now 53-64 s (was 71-95 s): lkGap is inlined once. The look block was about
  77 % of the link; with parts stubbed (stubs overstate): layers 111.5 s of 398, lkGap 216, cutJoin 307,
  vtx 357, lkRoute 364, lkNearOn 366.
- Timed in one parallel batch, unproven: lkNearOn's loop on its own bounds (-n..n, not -40..40) -4 %;
  lkGap's over-thread lookup folded into its inherited-window loop -7 %; both -7 %. The second changes text
  that gf_corner_self.test.ts:41, :64 and gf_inherit.test.ts:269 pin. `apply2.mjs v1|v3|v13` applies them.
- In the app the switch to gf took 114-171 s cold before stage 1; not re-measured since.

## This stage

1. Re-measure the in-app cold switch on master now (A and b.FMKB4DIQ, fresh profile, two runs each,
   `.claude/probes/K1665/cwdiag.mjs`), and which programs the worker links in what order with their seconds:
   if idx 0 is no longer most of the wait, say what is.
2. The two timed cuts, each solo (A B B A against master, cold, alone): keep what is at least 3 % faster
   beyond the control's spread and 0 px.
3. Then the next largest parts by the bisect: the same question as stage 1 for `layers`, `cutJoin` and
   `vtx` (what does FXC inline more than once, which loops unroll to large bodies, what is computed on paths
   that cannot use it) and exact rewrites of what you find.
4. **Done:** every kept change 0 px on A, L and D (`.claude/probes/K1650/exact.mjs`), the gf pass's median
   ms on A's drag within noise, tests that pin shader text updated with the reason, `npm test` and
   `npm run build` green; idx 0's cold link down at least a further 15 %: land-ready. Less but exact and
   faster: land-ready all the same; report the table and what is left.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1673-s2` (`git worktree add -b k1673-s2 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1673s2/`. One other agent may still run on other files (win-frame layout, gf stats arrays): share the perf lock. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5852; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1673s2/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.


