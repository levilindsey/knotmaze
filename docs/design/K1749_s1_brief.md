# K1749 stage 1: the loader blinks off and on during a cold load

K1456 S8 (branch `k1456-s8`, handoff in `docs/design/K1456_S8_brief.md` there; tools
`.claude/probes/K1456/s8/`: `fc8.mjs`, `run8.ps1`, `blink.ps1`, `sheet.mjs`) found, on master and on the
compile-gate branch alike: on a cold load `beginSettle`'s `loader.hide()` (`src/app/lifecycle.ts`, about
line 328) tears down the boot loader at 0.66 to 1.0 s and the lifecycle shows it again about 300 ms later.
When the boot loader's worker has already drawn its first frame this is a visible blink of 140 to 410 ms
(8 of 18 cold A_4 loads under `rp=gf`). Sheets: `.claude/worktrees/k1456-s8/.claude/probes/K1456/s8/out/sheets/`
(`a3_early.png`, `b3m_blink.png`).

## This stage

Confirm the cause from the code and one capture, then fix it: from the boot loader's first frame until the
first picture of the maze, the loader is never hidden and shown again (one continuous loader, its
animation not restarted). Cover `rp=gf` and the default renderer, a cold and a warm load, the daily (bare
URL has an intro: read `.claude/rules/probes.md`) and a design link.

**Checks:** 12 cold loads under `rp=gf` on A_4 (`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`) and 6 without `rp=gf`,
frame capture from load to the first picture: 0 blinks, no blank frame after the loader's first frame, the
trefoil's motion continuous (view the frames yourself); the first picture no later than master (median,
same hour); warm return no slower; the loader still hides normally once the picture is up, and still shows
for a rebuild (a seed change in the panel); `npm test` and `npm run build` green; pins moved named.

**Done:** the checks hold. Otherwise report what failed; nothing lands.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1749-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1749-s1 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Copy
the S8 tools you need from branch `k1456-s8` (`git show k1456-s8:<path>`) into `.claude/probes/K1749/`.
Ports 5985 to 5989. Another agent (K1456 S9) is editing `src/render/gpu_field/`: stay in `src/app/`,
`src/ui/loader.ts` and `main.ts`.

**The perf lock is shared and goes stale at 30 minutes:** hold it at most 20 minutes at a time
(`scripts/perf_lock.ps1`), release between batches, wait for it inside ONE blocking command. Never delete
another owner's lock. `npm test` runs outside the lock only while you hold no timing batch.

**Keep your context small:** long output to a file, read at most 40 lines; test and build output to a file,
last 15 lines; Get-Content ranges of at most 60 lines; never read a json, log, trace or capture whole. Read
code ONLY through the shell; the Read tool only just before an Edit, and for images. Wait for a batch
inside ONE blocking command; do not end your turn while one runs.

Real-time Chrome only (never `--virtual-time-budget`); a fresh `--user-data-dir` per cold load (never
`$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill your
servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Commit
WIP at every milestone, the first within 30 minutes (`git add -f` for probe tools, never outputs). Never
push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical
work only.

## Stop rule

Stop when Done holds or after 1.5 h of wall clock, whichever first. A compaction is not a stop: re-read
this brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 40
lines: verdict first, the cause, the change, each check's numbers, the frame paths, pins moved; then
`Ledger items` and the handle fields.

## Handoff

Stopped 2026-12-09 01:22 at the stop rule's clock, with Done not shown: the blink fix holds in every capture, but
"first picture no later than master" is not established.

- Cause (confirmed in frames): beginSettle's `loaderShownAt = -1; loader.hide()` tore down the boot loader (its
  worker terminates); the lifecycle's showLoader re-showed it 140-200 ms later, restarting the trefoil. It blinks
  only when the boot loader reached opacity 1 before beginSettle (its 300 ms timer often fires late on a busy main
  thread), so master blinks on some loads, not all.
- Change (aac8c0f60): main.ts's loader wrapper gains `upSince()` (the boot loader's `__knotLoaderT0` when it is up,
  else the wrapper's own show time, else -1); lifecycle.ts's two beginSettle sites call `keepOrHideLoader()`: a
  loader already up is kept and `loaderShownAt` takes its show time (LOADER_MIN_MS counts from it), and only a
  loader not yet up is hidden as before. Tests: 3 new in test/app/lifecycle.test.ts.
- Side effect to flag: the wrapper's hide also removes km-intro, so the panel chrome now stays hidden until the
  real picture instead of appearing at the early hide (about 0.86 s on master).
- Checks (b1-b3, A/B interleaved, same hour; tables out/t2.txt, out/t3.txt):
  - Blinks: fix 0 blinks, 0 frames without the trefoil in 33 captures (boot loader up before beginSettle in 9
    of them); master 5 blinks in 33 (b1/mdf-c4, b2/mdf-w2, b2/mdy-c1, b2/mgf-w3, b3/mgf-c8). Blank frames 0.
  - First picture, medians: default A_4 cold 8.86 vs 9.21 s (b2, n 6; b1's pic was root.visible, invalid);
    rp=gf A_4 cold 51.0 vs 46.9 s (n 9 each, spread 42-144 s; fix b1/fgf-c4 had no gf pass in 200 s, compile
    worker still compiling, as master's 144 s run nearly did); daily cold 14.6 vs 10.1 s (n 6; both builds
    bimodal at 9.5-10.4 or 14.4-15.1 s, fix 4 of 6 slow vs master 2; fix b2/fdy-c2 28.7 s: the screen froze
    12.5 s with the loader up, no screencast frames, while K1456 s10's Chromes ran).
  - Warm return medians: default 1.88 vs 2.59 s, gf 2.21 vs 2.32 s (n 3).
  - Hide at the picture: normal on both (gf: picture at pic+0.12, loader gone by pic+0.23-0.31). Rebuild (seed
    change): shows at +200-290 ms, hides at +640-1330 ms, the same on both.
  - `npm test` green (267 files, 3342 tests), `npm run build` green. Pins moved: none.
- Frames: .claude/probes/K1749/out/b1, b2, b3 (untracked); sheets out/sheet_mdf-c4_blink.png (master blink),
  out/sheet_fdf-c4_settle.png, out/sheet_fgf-c5_early.png, out/sheet_fgf-c5_pic.png (fix, continuous).
- Next: an A/B of the daily (n 12 per build, one batch) to tell the bimodal split from the fix, and gf cold to
  n 12 per build; if the daily's slow mode follows the fix, check whether keeping the loader up delays the
  intro's start (km-intro, LOADER_MIN_MS from the boot loader's T0).

## Handoff (stage 2)

Done 2026-12-09 11:45, on a quiet machine (no other agent), branch rebased onto origin/master bd24e0cb9 (fix
1c38c95c0; master = bd24e0cb9). Done holds: 0 blinks with the fix, and no median first picture later than
master's.

- Cold first picture, A/B interleaved, under the perf lock (out/s2/stats.txt, tables out/s2/ta.txt, tg.txt):

  | link | n per build | fix median (range) | master median (range) |
  |---|---|---|---|
  | daily (bare URL) | 12 | 7.77 s (7.30-8.94) | 8.19 s (7.60-8.76) |
  | A_4 `rp=gf&gfh=1` | 12 | 28.65 s (26.96-30.60) | 29.49 s (27.77-31.00) |
  | A_4 default renderer | 6 | 8.31 s (7.68-8.64) | 8.54 s (8.31-8.83) |

- The daily's two clusters are gone in both builds (unimodal, 0 of 12 slow in each), so the fix's share does
  not differ. They were not the base either: stage 1's master base 445830186, rerun now against bd24e0cb9
  (batch o, 6 cold each), is unimodal too (8.41 s, 7.63-9.14, vs 8.58 s). Stage 1's 10 s / 15 s split came
  from the machine being busy then (K1456 S10's Chromes ran beside those batches); nothing in the records
  points at LOADER_MIN_MS or the intro's start (the presettle ends by `work` in every load, the reveal starts at
  the picture in both builds).
- Blinks: fix 0 in 30 captures (no frame without the trefoil); master 4 in 30 (a/mdy-c5, c7, c12, g/mgf-c10),
  plus 1 of 6 in batch o, and the old base 2 of 6. Every master blink is a load whose boot loader was up before
  the settle began (up at 0.41-0.43 s). Blank frames after the trefoil's first frame: 0 in all 72 captures.
- Correction to stage 1's "chrome stays hidden until the picture": html.km-intro is lifted by any loader hide.
  Master lifts it at 0.50-0.66 s in 30 of 30 loads (the settle's early hide). The fix lifts it there only when
  the boot loader is not up yet when the settle begins (14 of 30, the same as master); otherwise (16 of 30) it
  stays until the real hide, and the chrome appears with the picture (daily and default 0.12-0.38 s before
  it, gf 0.02-0.22 s after). So the fix makes the chrome's timing a race on the boot loader's 300 ms timer.
  Sheet for Levi: out/s2/sheet_chrome_daily.png (columns master | fix | master | fix: loader up early, then
  late; rows 0.6-1.6 s and the first picture; each cell says whether km-intro was on). Master's early column
  also shows its blink at 1.0 s.
- `npm test` green (267 files, 3342 tests), `npm run build` green.
- Probe tools: fc9.mjs now records the lifecycle state (with `__knotSettle()` at each change), km-intro's add
  and remove at the call, and the reveal; ki.mjs traces who adds and removes km-intro; stats2.ps1 summarizes
  per label; sheet2.mjs makes the labelled sheet. Frames in out/s2/a, g, o (untracked).
- Next: Levi picks the chrome's timing during a cold load (shown at about 0.6 s as on master, or hidden until
  the picture); either is a small change at `keepOrHideLoader` and main.ts's loader wrapper (lift km-intro in
  both branches, or let the not-yet-up branch hide the loader without lifting it), then land the fix.
## Handoff (stage 3)

Levi's pick (2026-12-09): the panel stays hidden until the maze picture. Branch k1749-s1, rebased onto
ca783896a; the change is ed0f66181 (930bc7ba7 was a first cut it replaces).

- The rule: `src/app/chrome_gate.ts`. The lifecycle still asks for the lift at each first picture's show
  (`liftChromeGate`, right after `loader.hide()`), but the class (km-intro) now comes off only with the
  frame loop's first render of the visible scene (`afterRender`, called after each `app.render()`). When the
  show's hide took down a loader that was up, the gate waits out its 0.25 s fade (`LOADER_FADE_MS`, loader.ts's
  `.25s`): 930bc7ba7 lifted at the hide, and the capture showed the panel over a still-opaque trefoil
  0.1-0.3 s before the maze. A 1000 ms fallback lifts a request no visible render meets. Nothing re-adds the
  class (main.ts adds it once, at startup), so a rebuild from the panel never hides it. The settle's early
  hide of a loader that is not up yet no longer lifts it: no race on the boot loader's 300 ms timer.
- Tests: `test/app/chrome_gate.test.ts` (7) and `test/app/lifecycle.test.ts` (the gate kept through a
  settle's start with the loader up or not, lifted at the pre-settle's, the warm-up hold's and the
  physics-off load's first picture and on a halt, hide before lift, the class added once in src/, at
  main.ts). `npm test` 268 files / 3355 tests green, `npm run build` green. No pins moved.
- Measured (desktop, quiet but for K1456 S11 sharing the perf lock; master ca783896a interleaved, fresh
  profile per cold load; out/s3/b1, bg, b2, untracked; `stats3.ps1 <dirs>`). First picture, cold median
  (range), fix vs master: daily (n 12) 8.10 s (7.67-10.21) vs 8.16 (7.58-8.62); A_4 rp=gf&gfh=1 (n 6) 28.18
  (27.08-30.16) vs 28.34 (28.04-30.22); A_4 default (n 6) 8.11 (7.71-8.54) vs 8.15 (7.75-8.98). Warm (n 3):
  1.04 vs 1.10, 1.55 vs 1.60, 1.06 vs 1.13.
- The chrome against the picture, on screen (the first screencast frame after the lift minus the first frame
  whose corner shows the vellum through the fading loader): fix +0.16..+0.29 s in all 35 loads (daily
  +0.16..+0.25, gf +0.16..+0.29, default +0.16..+0.25, warm included), never before the maze. In JS terms
  (lift minus fc9's pic) +0.09..+0.15 daily and default, +0.30..+0.52 gf (fgf-c6's 0.52: its first gf frame
  reached the screen 0.35 s after pic; on screen +0.18). Master lifts at 0.51-0.67 s cold and 0.31-0.33 s
  warm, before the maze in 35 of 35.
- Blinks: fix 0 of 35, master 4 of 35 (mdy-c7, c9, c11, mgf-c6). Blank frames after the trefoil's first
  frame: 0 in all 70. Seed change (dice, 5 s after the picture): the panel stays (no km-intro add) and the
  loader goes up, 2 of 2 on each build.
- Sheet for Levi: `.claude/probes/K1749/out/s3/sheet_chrome_s3.png` (untracked, like s2's): master | fix,
  loader up early (mdy-c9, fdy-c9), then late (mdy-c1, fdy-c1); rows 0.7, 1.0, 1.6 s, the picture -0.2 s,
  the first picture, +0.3 s. sheet2.mjs now takes rows relative to the picture (`p`, `p+0.3`).
- Seen, not this item: every cold load of both builds holds a white page with no presented frame for
  0.29-0.44 s before the loader page goes dark (dark at 0.54-0.84 s); fix-late's 0.7 s cell shows it.
- Residuals: a load that throws before its first picture never asks for the lift, so the panel stays hidden
  (master showed it at the settle's start); LOADER_FADE_MS copies loader.ts's `.25s` by hand.
- Next: land k1749-s1 (ca783896a + 9 commits: the s1 and s3 src, tests, probe tools and this brief;
  origin/master has moved 1 commit since; the base is past K1493's rewrite, so a rebase is safe).
