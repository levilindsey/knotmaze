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
