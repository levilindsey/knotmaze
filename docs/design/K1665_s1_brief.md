# K1665 stage 1: a link that never switches to gf, and the channel's unprobed corners

Diagnosis first, then the fix. `src/render/gpu_field/` (gf_app.ts, the compile worker and what they need).
Read first: the `## Handoff` of `docs/design/K1643_s7_brief.md` and `docs/design/K1650_s1_brief.md`, and
`.claude/probes/K1643/` (chan_exact.mjs, gfdiag.mjs, trail_px.mjs).

## Known (observed)

- chan_exact.mjs's default link `b.FMKB4DIQ` never switches to gf on a fresh Chrome profile, on master too:
  gfdiag.mjs shows the compile worker still compiling after 100 s. Links A, L and D do switch (A cold in about
  123 s, D 135 s since 12e5f6702). Whether this link is merely slower, stuck, or failing silently is not known.
- trail_px.mjs cannot catch stale under windows on the channel: its stale control reads 0 px.
- Explore windows on the channel are unprobed (the links ran xp=off).

## This stage

1. **The link that never switches.** Reproduce on a fresh throwaway profile and on a warm one. Find from
   primary records (the compile worker's messages, GL errors, the program's link log, timings per shader
   variant) which of these it is: still compiling (how long until it does, and why this design's shader is
   so much more expensive: which define or table size), a failed or lost compile that nobody reports, or a
   poll that never sees completion. Keep observed and inferred apart. Fix it if the fix is in gpu_field and
   exact (0 px on A, L, D after the switch, as K1650's exact.mjs measures); if the honest answer is "this
   design's program takes N minutes to compile", report N and the cause and stop there.
2. **If time remains:** a pixel check that does catch stale under windows on the channel (a control that
   reads more than 0 px when the windows are deliberately held stale), and one run of it with explore on
   (xp on) for A.
3. **Done:** the cause with its record; a fix landed-ready with `npm test`, `npm run build` green and 0 px on
   A, L, D, or the measured reason there is none; the new check's control and result if reached.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1665-s1` (`git worktree add -b k1665-s1 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1665/`. One other agent runs now on other files: share the perf lock, and expect its timings to hold it for minutes. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5854; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1665/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.


