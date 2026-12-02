# K1682 stage 1: why one crossing on L differs by 1 level on some loads (diagnosis only)

Diagnosis: **no src/ change lands from this stage** (another agent edits `src/render/gpu_field/`). Read first
the `## Handoff` of `docs/design/K1643_s14_brief.md` and `.claude/probes/K1643s14/notes.md` (lrep.ps1,
exact14.ps1, exact_s.mjs, samples.mjs are yours to reuse).

## Known (observed, K1643 s14)

- Link L under rp=gf&gfh=1: on 3 of 10 loads of the s14 build, one crossing near the finish flag differs
  from master by 1 colour level (31-63 px); 7 loads are 0 px; 0 of 11 loads of the build before s14 differ.
  One-sided Fisher p about 0.09: suggestive, not conclusive.
- The samples (positions, tangents, totalLength, controlArcLengths of every chain) hash identical on every
  one of those loads. s14 changed only `src/geometry/spline_generator.ts` (same bits, faster).
- Inferred, NOT tested: the s14 build's frames are faster (about 548 frames before gf's shaders are released
  against 509), and some timing-dependent gf path reaches that crossing's gap differently.

## This stage

1. Reproduce on today's master (ab1e42965 or later) and on the build before s14 (182a1a6a4): 20 loads each,
   same capture point. Report the counts. Then the build before s14 with frames sped up and slowed (a rAF
   busy-wait or throttle, `lrep.ps1 -Alt`): does it vary too?
2. On a differing load and a matching load of the SAME build, find the first gf input that differs: the
   physics hash and view, the gap table (`GfGapTable.values`) at that crossing, the uploaded table rows
   and uniforms for it, the install the capture drew from, which program tier drew the pixel. Name the
   field and the two values.
3. Say what the cause is (observed) and what an exact fix would be (which function, what it should read
   instead), or what the next cheapest test is if the cause is still inferred. State plainly whether
   it predates s14.
4. **Done:** the counts, the differing input named with its values, the cause, the proposed fix; tools in
   `.claude/probes/K1682/`. No fix.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1682-s1` (`git worktree add -b k1682-s1 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1682/`. One other agent runs on other files: share the perf lock. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5852; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1682/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.


