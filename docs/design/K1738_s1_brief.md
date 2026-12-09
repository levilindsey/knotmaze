# K1738 stage 1: gf's compile starts at page load (rp=gf cold wait)

Levi, 2026-12-08: "We've really got to fix the initial load time. Let's focus on perf this week". K1456 S5 and
S6 are on master (c288a4c09): A_4's cold first gf picture is about 50 s on the desktop (fresh profile; S6
measured master at 84 s the same hour, so always measure master beside the change). S5's handoff, step 3
(`docs/design/K1456_S5_brief.md`): today's renderer's six programs are issued at 0.06 s and ready at 8.1 to
10.0 s; the gf app is only created once the frame loop leaves "loading" (`frame_loop.ts` tick returns before
labelFrame), and the compile worker starts 0.4 s later. So the worker's first link starts 8 to 10 s after the
load. Inferred, not measured: starting it at load saves most of those seconds.

Earlier try, before S5/S6: 955de39d (branch `worktree-agent-aca0749f26e28002e`) sent the worker its sources
0.8 s after the load and saw no gain inside a 74 to 132 s noise band. Read its diff first
(`git show 955de39d --stat`, then ranges); it may still apply.

## This stage

1. **One table first, observed:** on one fresh profile on master, the times from navigation start of: the
   worker's creation, its first link's start and end, today's renderer's six programs issued and ready, the
   first gf pass. Say what the worker's first link waits for.
2. **Start the worker's first link as early as the page can know its sources and order** (the look, the
   reveal mode and `gfh` come from the URL and stored preferences, not from the scene, if that holds; say so
   if it does not). You own the technique. Two things to measure rather than assume: whether FXC compiling
   today's six programs at the same time slows the gf link (S3: side-by-side FXC compiles slow each other),
   and whether under rp=gf today's renderer's programs can wait until gf has drawn (since K1732 the loader
   covers the page until gf's first picture, so nothing shows them before it). Do not land the second one if
   any path can then show a blank or wrong frame (gf's fallback to today's renderer on a lost context or a
   failed link must still draw at once or within its normal compile time: test it with the loss guard).
3. Off Direct3D the split is off (`GfPass.halves`); keep the change the same on both paths.

**Checks:** cold first gf picture on A_4 (`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`) and the daily
(`?daily=1&rp=gf&gfh=1`), three fresh profiles each for master and the change, interleaved, the machine's
load noted; warm return no slower (about 1.7 s); a load WITHOUT `rp=gf` no slower to its first picture and
creating no gf worker; 0 px against master at rest on A_4 (`PRELOAD=1`, page chrome masked, `&phw=0`, a master
against master control; S6's `px6.ps1` in `.claude/probes/K1456/s6/`); a frame capture from load to 5 s after
the first gf picture on a cold profile (loader, then gf: no blank frame, no frame of today's renderer).

**Done:** A_4's cold first gf picture at least 5 s sooner than master the same hour (median of three), no
checked case slower, the checks above, `npm test` and `npm run build` green, every pin moved named (no golden
re-frozen). Otherwise nothing lands: report step 1's table and why.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1738-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1738-s1 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1738/` (S5's and S6's are on master under `.claude/probes/K1456/`). Ports 5975 to
5979. No other agent is editing `src/` now.

**The perf lock goes stale at 30 minutes and another agent then takes it:** hold it for at most 25 minutes
at a time, release and re-take between batches. Never delete another owner's lock; wait inside one blocking
command.

**Keep your context small:** long output to a file, read at most 40 lines of it; `npm test` and
`npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most 60 lines; never read
a json, a log, a trace, a capture or a shader source whole. Read code ONLY through the shell; the Read tool
only on the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock (`scripts/perf_lock.ps1`); a fresh `--user-data-dir` per
cold load, one build per profile (never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and
check the listener is your build. Kill your servers and Chromes and delete your preview build directories
and profiles under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a
folder that holds a `node_modules` junction.** Commit WIP on branch `k1738-s1` at every milestone, the
first within 30 minutes, and after any compaction (`git add -f` for probe tools, never their outputs).
Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet,
mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (landable, yes or no), step 1's table, the change, the cold and warm tables, the pixel count,
the frame capture, pins moved, what is left; then `Ledger items` and the handle fields.

## Handoff

(Claude agent, 2026-12-08 08:06-09:25, branch `k1738-s1`.) **Landable: yes.** The change is f40c0299d plus
61e00a795's comment (runtime as f40c0299d); every later commit is probes. Times are seconds from navigation,
desktop, fresh profile per cold load, all under the perf lock, CPU load 2-13%.

Step 1 (master, A_4 cold): load 0.33, wave 1 issued 0.36, gf app 0.97, wave 1 ready 8.69-9.23, GfPass made
9.25-9.30, compile worker + sources + first links (idx 10, 11) 9.63, idx 11 done 29.46, idx 10 done 52.10,
page links 52.11-52.40, pass1 52.82, shown 52.94. The first link waited for the GfPass, made only after
finishLoading (wave 1 + the hidden settle).

The change (`gf_app.ts`, `gf_pass.ts`): createGfApp makes the GfPass and starts the compile worker at once
(`startEarly`), ordered by the route it predicts (look and reveal from the pass and the params), unless the
loss guard is off, `opts.early === false`, or the pass cannot be made; `compileEarlyOk` records whether the
first frame's real route matched (true on every run). Stats `compileStart`/`compileStartAt`. Identical on
both paths (the split's halves only change the order). The compile worker is never terminated: 195f274e9
did on a fallback and froze the GPU process until its FXC compiles ended (gfx=compile drew at 33.7-35.2 s
instead of ~11), reverted in 61e00a795.

| Cold pass1 | change | master |
|---|---|---|
| A_4, batch 1 | 45.71, 45.28, 45.05 (med 45.28) | 48.92, 50.66, 50.90 (med 50.66) |
| A_4, 09:17-09:22 on 61e00a795 | 42.33, 47.14, 44.36 (med 44.36) | 51.32, 50.28, 51.13 (med 51.13) |
| daily 1 | 42.10, 40.97, 48.05 (med 42.10) | 49.13, 52.35, 48.49 (med 49.13) |

A_4 is 5.4 s and 6.8 s sooner (two interleaved batches), the daily 7.0 s. The worker starts at ~1.1 s
against ~9.7; idx 10's link runs ~2.5-3.5 s longer beside wave 1's FXC work (43.5 vs 40.1 s median).

| Other cases | change | master |
|---|---|---|
| warm return A_4 (pass1) | 1.61, 1.62, 1.63 | 1.73, 1.71, 2.14 |
| warm return daily | 1.58, 1.56, 1.57 | 1.67, 2.12, 1.68 |
| A_4 without rp=gf (shown) | 9.41, 9.45, 9.22, 9.50, 9.32; no gf worker | median 9.12 |
| gfx=lost (shown) | 9.28, 9.74, 9.05 (no early start) | 9.05, 9.15, 9.19 |
| gfx=compile (shown, today's renderer) | 10.91, 11.15, 11.71 | 9.39, 9.75, 9.90, 9.79 |

Non-gf: the index chunk is identical but for chunk names and the stamp, so its +0.3 s is noise.
gfx=compile is the one slower case: the forced failure fires at the first compilePoll, after wave 1, and
wave 1 is 1.1-1.9 s later beside gf's compiles; the fallback still draws ~0.6 s after wave 1, as on master.
A real failed link is known only when gf's own link ends, which the change brings sooner.
Skipping wave 1 under gf (branch `k1738-exp`, 275c1be71, not for landing) was slower: pass1 58-62 s.

Pixels: `.claude/probes/K1456/s6/px6.ps1` (PRELOAD=1, phw=0, chrome masked), A_4 fill, gf: m vs m2 (master
control) 0 px, m vs b (61e00a795) 0 px over 24, max 0; warm and fill stages, no REFUSED.

Frame capture (`.claude/probes/K1738/fcap.ps1`, cold, 5 s past pass1): 61e00a795 A_4 2547 frames, loader up
1.11, pass1 45.25, loader faded 45.30-45.80; master A_4 3216 frames, pass1 56.98; 61e00a795 daily 2739, pass1
47.79. Every frame between the loader going up and pass1 has the loader's corner colour (21,27,40), so no
frame of today's renderer or of bare paper; no blank frame after the loader went up; no context loss, no page
error; frame gaps median 18 ms, at most 160 ms after the loader (master 143). Before the loader each build
fades white to navy (0.5-0.8 s), before the gf app exists. Viewed: loader, the "Preparing the new renderer"
text, the loader fading over gf's paper, gf mid-reveal, the same as master's.

`npm test` (267 files, 3339 tests) and `npm run build` green on 004eae470 (source as 61e00a795). Pins moved: none.

Left: the early pass could start before the scene build (gf app at ~0.97 s, ~0.6 s); gf's compile at par 1
or behind wave 1 until it is ready would cut the ~2.5 s contention and the gfx=compile delay (measure both).
Evidence: `.claude/probes/K1738/` (t1.mjs, r1.ps1, fcap.mjs, fcap.ps1; untracked outputs in `out/`).
