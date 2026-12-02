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

## Handoff (2026-12-01, claude K1650 s3: stopped at Done)

Branch `k1650-s3` (worktree `.claude/worktrees/k1650-s3`), from 3e5574509. src/ and test/ are unchanged since
0550db608 (npm test green there: 257 files, 3266 tests; `npm run build` exit 0). The branch touches no file that
origin/master's K1673 s1 (dafe3437e, 3c8782e8d) touched. Evidence: `.claude/probes/K1650s3/` (notes.md, the tools;
outputs untracked in out/).

**Part 1, the badge: ready to land.**
- Cause: modeBadge.fit's getBoundingClientRect is the win frame's first layout read after the banner is filled and
  shown, so it forces a layout that shapes the banner's text for the first time. Master's traced win task (T):
  40.5 ms, of which the forced layout is 26.07 ms and 16 `InlineNode::ShapeTextIncludingFirstLine` calls 19.80 ms.
  Warming only a banner sample removes it, which confirms the banner's text was the cost (glyph runs vs the
  fallback fonts for 🎉 and ★/☆: not separated).
- Change: `WinBanner.show` is split into `fill` (writes the rows) and `show`; `WinBanner.warm()` fills a hidden
  sample (`visibility:hidden`, `aria-hidden`) with `WARM_WIN`, appends it to the body, reads its rect and removes
  it; main.ts runs it at idle after warmup wave 1 (`warmBanner`, as `warmConfetti`), retrying while loading and
  skipped once a banner shows. The badge's fit is untouched.
- Win callback (`first3[0].ms`), five wins each, A B B A under the perf lock (m1 b1 b2 m2 m3 | b3 b4 m4 m5 b5),
  one warmed profile per link and build:

  | link | master median (range) | branch median (range) | drop | win frame interval, master -> branch |
  |---|---|---|---|---|
  | D | 56.5 (55.5-112.3) | 31.4 (30.7-48.9) | -25.1 ms | 54.1 -> 36.1 ms |
  | T | 48.0 (35.7-53.1) | 23.3 (10.4-25.3) | -24.7 ms | 35.5 -> 18.0 ms |

  Bar (>= 20 ms on both) met. Traced branch win (T): a 25.3 ms task with 0.85 ms of style recalc and 0.46 ms of
  layout (17 shapes, 0.24 ms). A win 120 s after the load: master 35.3, branch 12.6 ms.
- Pixels: the win walked one pinned frame at a time, DOM included, two loads of each build: 0 px at pre, w1, w2,
  w5 and w30, every pair (physics hash 7d53e8e6).
- The warm's own cost (warmcost.mjs, branch, fresh profiles, under the lock): one getBoundingClientRect of 26.2-31.0 ms
  (T 28.8, 31.0, 30.8; D 26.2, 27.2), 7.98-9.48 s after navigation, state live, inside no long task (>= 50 ms) or
  LoAF. The cost moves to an idle callback once a load; whether it costs a frame while the knot animates was not
  measured.

**Part 2, the arrays: ready to land; the bar does not separate the builds.**
- Cause: gf_app's `cpuPassMs` and `px` (per pass), `showMs` and `showAt` (per show) and gf_pass's `gpuMs` and
  `emptyMs` (per timer result) were plain arrays that grew for the page's life. Measured with the probe's own
  frame recorder emptied before each GC, master's after-GC slope is already under the bar: s2's 0.083 MB/min was
  mostly that recorder (about 6,730 entries per 30 s, 0.108 MB/min; inferred from the count, not re-run with it on).
- Change: `src/util/stat_ring.ts` (`statRing`) is a Proxy over [] holding the last N values in a lazily allocated
  Float64Array; `length` and indices stay absolute (an evicted index reads NaN), so probes that slice from a
  window's start index read exactly as before. N = `GF_STAT_RING` 8192 (136 s at 60 passes/s; `showAt` 2 x 8192),
  at most about 448 KB for the six. Readers: all untracked probes, none in src, test or scripts; the longest window
  is about 100 s (K1643/K1650/K1653's game window), so none needs a longer one.
- A asleep, 10 min, both builds at once under the lock, main's after-GC slope over 60-600 s:

  | build | slope | second half | passes at 10 min |
  |---|---|---|---|
  | master 3e5574509 | -0.089 MB/min | +0.043 | 17,714 |
  | branch | -0.101 MB/min | -0.166 | 17,716 |

  Master's per-pass arrays add about 0.02-0.03 MB/min by count, under the series' noise (2 MB single samples).

**Left (Ledger items):**
- gf_app's per-REBUILD stats arrays still grow: exportMs, tablesMs, keysMs, workMs, chanGatherMs, latencyMs,
  verifyMs, mismatch, lkPosMs, ptMs, gwMs, dynMs, rtMs, packMs, uploadMs, mainMs, postDepth, gatherMs, rvMs,
  rvKnots, rvActive, lkMs, exMs, exKnots (about 24). Nothing asleep, but up to about 50 rebuilds a second in a
  drag: roughly 0.5 MB/min while moving (by count, not measured). `statRing` fits them; their readers need the
  same scan.
- The A-asleep bar could not show a difference: a heap bar for a fix this size needs a longer or a moving series.

Handle: branch k1650-s3, last commit: this handoff's commit (`git log -1 k1650-s3`), evidence `.claude/probes/K1650s3/` (notes.md, out/), next: the
coordinator merges k1650-s3 (both parts), then the per-rebuild arrays as their own item.
