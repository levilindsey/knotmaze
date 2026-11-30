# K1653 stage 1: a song note's site test stays lean under rp=gf

Performance, with an exact bar. No look changes: 0 px, and the same site answers.

## Known (K1648 s1 handoff, `docs/design/K1648_s1_brief.md`; tools `.claude/probes/K1648/`, `.claude/probes/K1643/`)

- K1648 (b1d989e88) keeps the renderer's update lean during a pluck: only gap slots on a plucked chain solve
  in full (`leanFull`, `PluckOverlay.activeChains`, the `computeGapSlot` facade, `leanFlushChain`).
- Left: each song note still runs one full update while the last update was lean: `siteResolver` ->
  `pluckSiteTester` -> `leanFresh` refreshes every chain's footprints to test one chain
  (`src/render/ribbon_renderer.ts`, `src/render/pluck_host.ts`, auto_audio's `siteResolver`).
- The daily's design at rest with the song (`sD` row, k1643.mjs): 27.3-28.1 fps, main rAF 33.2-34.4 ms after
  K1648; 29-33 fps with `snd=none`.

## This stage

1. Measure what the note-time full update costs now (ms per note, notes a second, share of main at `sD`
   rest). If it is under 0.5 ms a frame on average, stop and report: not worth a change.
2. Otherwise narrow the refresh to what the site test reads for the tested chain.
3. **Done:** the site test's answers identical to master's over a recorded song run on the daily's design and
   on link A (same notes, same sites, same order: dump and diff, 0 differences); K1648's pixel sequence
   (`.claude/probes/K1648/pxrun.ps1`) 0 px against master, floor first; K1648's data check still equal;
   `sD` rest fps and main rAF ms, A B A B, with the numbers; `npm test`, `npm run build` green.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1653-s1`,
branch `k1653-s1`, from `origin/master`; `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1653/`. Another agent (K1643 stage 4) edits src/render/gpu_field/gf_app.ts and the gf worker; a Muse run edits gf_look.ts: stay out of both. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; a Muse run and another agent also take it, so do exactness work first and timings in few,
short batches); ports 5830 to 5834; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1653/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.
