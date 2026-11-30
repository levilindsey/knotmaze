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

## Handoff

Stopped 2026-11-30 06:21 (started 04:39), before the 2 h cap: Done's checks all hold, but the change does
nothing in live play, and a new technique would not fit in the time left with its exactness reruns.

- **Step 1** (master, sD, song on): a note's site test costs 0.95-0.99 ms/frame (13-15 ms each, 18 notes
  in 10 s), over the 0.5 ms bar, so step 2 ran.
- **What was built** (branch k1653-s1, `src/render/ribbon_renderer.ts` only, +124; test fake +6): leanFresh
  still runs master's full update at a note, then stamps its inputs (freshTake: positions, pass ctrls,
  emergent rows, 15 numbers, the object inputs and style fields; kData()'s four mirrors, because kData()
  returns a new wrapper per call). update() skips itself (leanSkips++, leanStale = true) while the stamp
  holds (freshSkip). It skips the lean update after the note's refresh; it does not narrow the refresh.
- **Exact** (builds/m = 34fc63aec on 5830, builds/f = 6a98f7bf2 on 5831; one lock window):
  - site answers: daily design 238000 answers, link A 241120, 0 differences; master vs master control 0.
    The scripted runs skip 20 of 20 notes.
  - K1648's pixel sequence: floor fmA1/fmA2 0 px (20 shots); fmA1/ffA 0 (20); fmA4/ffA4 0 (10);
    mA/fA 0 (14).
  - K1648's data check on the fix: nodesDiff 0, ids and windows equal (chains 0, 3, 1).
  - npm test: 3252 passed, 8 skipped; npm run build green.
- **Inert live.** sD rest, song on, A B A B: fps 29.1 / 28.8 / 29.9 / 29.5, rAF 32.2 / 32.7 / 31.4 /
  31.8 ms (m f m f); note refresh 13.8 / 14.2 / 14.2 / 13.9 ms; live skips 0 on the fix. livewhy.mjs:
  at the update() after each of 20 live notes only flowTime differs from the stamp (+0.009 or +0.018,
  one or two frames' flow advance), so the refresh is at one frame's flow time and the update at a
  later one's. Lean updates read about 0.4 ms higher on the fix in both pairs (10.6 / 10.35 vs
  10.2 / 9.9 ms); unattributed (freshSkip returns at its first test off a note).
- **Next.** Either run the note's site test in the same frame and at the same flowTime as that frame's
  update() (find where the live update falls relative to autoAudioTick; then G's skip can fire), or
  narrow the refresh to what the site test reads for the tested chain (step 2 as written). Check any
  new version with livewhy.mjs (live skips) before the exactness reruns: the scripted probes pin the
  clocks and miss this.
- **Evidence:** `.claude/probes/K1653/` (notes.md; sites.mjs + sitediff.mjs + sites_batch.ps1, run3.ps1
  for the lock window, pxrun.ps1, skipwhy.mjs, livewhy.mjs, k1653.mjs + run.ps1 + ab.txt for timings,
  serve.ps1). Outputs stay untracked under `out/` in this worktree.
