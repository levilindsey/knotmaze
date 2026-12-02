# K1650 stage 3: the win frame's floor (the mode badge's 26-30 ms layout) and the unbounded telemetry arrays

Performance, same pixels. `src/ui/mode_badge.ts` and its caller on the win path; `src/render/gpu_field/gf_app.ts`
and `gf_pass.ts` for part 2 (stats arrays only: another agent works on the gf shader sources, not these lines).
Read first: the `## Handoff` of `docs/design/K1650_s2_brief.md` and `.claude/probes/K1650s2/notes.md`
(win.mjs, winsum.mjs, prof_tree.mjs, heap*.mjs are yours to reuse).

## Known (observed, K1650 stage 2)

- The win frame is 50-58 ms (median, links D and today's daily design). Inside it the mode badge's `fit()`
  forces a layout that costs 26-30 ms (first-time text shaping), the renderer update 7-12 ms, on D the gf
  field 14-16 ms; the confetti is down to 2.3-2.6 ms.
- Main's heap grows 0.08-0.32 MB a minute after GC, all of it per-pass telemetry arrays never trimmed:
  `__knotGf.stats.cpuPassMs`, `.px`, `showAt` (gf_app.ts near 1289) and gf_pass's `gpuMs`, `emptyMs`
  (gf_pass.ts near 980).

## This stage

1. **The badge.** Profile the win frame's layout: what `fit()` measures, why it forces a synchronous layout,
   and what makes it 26-30 ms (a font's first shaping, the whole document's layout being dirty from other
   win-frame DOM writes, the win banner). Then take it off the win frame with the same result on screen:
   measure ahead (at idle after load, as the confetti warm does: `idleThen` in main.ts), batch the frame's
   DOM writes before its reads, or defer the fit to the next frame if nothing visible depends on it this
   frame. The badge and the banner look and animate exactly as now (screenshot pairs at the win's frames
   1, 2, 5 and 30 with a pinned clock: 0 px, or name the px and why they are unavoidable).
   Bar: the win frame's median down at least 20 ms on both links, five wins each, A B B A under the lock.
2. **The arrays.** Make each a fixed-size ring (or a running summary) sized for what reads it: find every
   reader first (probes in `.claude/probes/` and `scripts/` read some of them: keep their reads working, or
   update the tracked ones in `scripts/`; list the untracked probes that would need a longer window).
   Bar: the A-asleep series' after-GC slope under 0.02 MB a minute over 10 minutes.
3. **Done:** both parts land-ready (`npm test`, `npm run build` green), with the before and after tables.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1650-s3` (`git worktree add -b k1650-s3 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1650s3/`. One other agent runs now on other files: share the perf lock, and expect its timings to hold it for minutes. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5853 to 5856; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1650s3/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.


