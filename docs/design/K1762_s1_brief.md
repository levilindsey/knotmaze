# K1762 stage 1: corners whose border is not continuous (gf, gfh=1)

Levi, 2026-12-09, with a phone screenshot of A_4 (`https://levi.dev/knotmaze/?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`):
"I still see instances of corners not having continuous borders, but instead having both [adjacent]
borders end with flat edges that don't [round] together (see screenshot from near the right side top
quarter)." His screenshot: `C:\Users\lsl\Repositories\knotmaze\.claude\probes\K1762_levi_1209_phone.png`
(untracked, main checkout; 891 x 2000, the maze fills y 265..1895; he was zoomed in). Look at it first.

What the coordinator sees in it (screenshot pixels; find them in the maze yourself): sharp corners where
a thread turns and the two border strokes each stop with a flat, square end, leaving a nick or a spike
instead of one border running round the corner: about (640,485), a spiked corner on a hooked thread;
(745,1020), a corner with an open nick; (455,1035), two flat stroke ends side by side; (835,1110), a
pointed leaf with a flat cut; (90,1590), a flat double end at the left edge. Others in the same picture
may be the same fault: list every one you find.

Levi's standing rules for this renderer: never remove a thread's border, fix the notches in it; the jag's
border rounds the corner; no thread-thread contact without a dark line; the under pass keeps its width and
heading; tight turns keep today's ball (K1572); never trade a hook for a point. Do not move gf's border
strokes toward the old renderer's, and do not use the old renderer as the bar: the bar is one continuous
border round each corner.

## This stage

1. Reproduce: Chrome at a phone-like viewport and device pixel ratio (state both), the link above, zoomed
   and panned through the page's own view hooks until the frame matches his screenshot's region; capture
   it and mark each spot with its junction or chain index and what kind of place it is (a thread's sharp
   turn, a junction arm end, a cut end, a kink).
2. Cause, per kind of place, from the shader's own values at those pixels (which stroke ends there, which
   gate ends it flat, why the neighbour's stroke does not meet it). One sentence each, observed.
3. Fix it in gf's border code so the border is continuous round those corners. The technique is yours.
4. Sheets for the coordinator to view: for every spot, master | fix at x8, in one PNG per maze, written
   to `.claude/probes/K1762/out/` in your worktree; and a list of every OTHER place the fix changes on
   A_4, L (`?3.FCBQ1H6L4-6NPbeg8HHN09w`), D_1 (`?1&tlk=border`), the daily (`?daily=1`) and seed 7 (the
   K1424 walk's maze, see `docs/design/K1424_s6_brief.md`), each with a master | fix crop: every changed
   place must be one you can call better or unchanged to the eye. Name any you cannot.

Scope: `src/render/gpu_field/` shader sources and their tests. Other agents: one is editing `gf_app.ts`,
`frame_loop.ts`, `gf_status.ts`, `lifecycle.ts` and the renderer selection (do not touch); `gf_look.ts`
(pass B) has an unlanded compile cut on branch `k1456-s16`: if your fix needs `gf_look.ts`, branch from
that candidate instead and say so.

**Checks:** the sheets above; gf pass time at rest and mid-drag on A_4 within 5% of master (S13's drag
tool, `.claude/probes/K1456/s13/`, under the perf lock); offline compile time of the three first programs
no more than 3% up (`.claude/probes/K1456/s14/` on branch `k1456-s14`: `git checkout k1456-s14 --
.claude/probes/K1456/s14`); `npm test` (only while you hold the perf lock) and `npm run build` green; pins
moved named; no golden re-frozen.

**Done:** every spot in Levi's screenshot shows one continuous border round its corner, no other place
looks worse, checks hold. If two attempts at a kind of place fail, stop on that kind and report it with
its picture.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1762-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1762-s1 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1762/`. Ports 5990 to 5994.

**The perf lock is shared with other agents and goes stale at 30 minutes:** hold it at most 20 minutes at
a time (`scripts/perf_lock.ps1`), release between batches, wait for it inside ONE blocking command. Never
delete another owner's lock. Captures for looks do not need the lock; timings and `npm test` do.

**Keep your context small:** long output to a file, read at most 40 lines; never read a json, log, trace
or shader dump whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for
images. Wait for a batch inside ONE blocking command; do not end your turn while one runs.

Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; a bare URL is
the daily, not a fresh design (`.claude/rules/probes.md`); refuse a busy port and check the listener is
your build. Kill your servers and Chromes and delete your preview builds and profiles under `$env:TEMP`
before you stop (never `$env:TEMP\k1482s27live-profile-20548`). **Never force-remove a git worktree or
recursively delete a folder that holds a `node_modules` junction.** Commit WIP at every milestone, the
first within 30 minutes and then at least every 30 minutes, on YOUR branch (`git add -f` for probe tools,
never outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Helpers
on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 50 lines:
verdict first (landable, yes or no), the spots and their kinds, each cause, the fix, the sheet paths, the
other changed places, each check's numbers, pins moved; then `Ledger items` and the handle fields.
