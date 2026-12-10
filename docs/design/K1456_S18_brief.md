# K1456 S18: fewer texture load sites in the first programs (the uniform-buffer route)

Levi, 2026-12-08: "We've really got to fix the initial load time"; 2026-12-09: "Let's say 12 seconds ... We
really need to improve this." Cold first picture on A_4 (desktop, Direct3D) is about 19 s; it shows when the
slowest of the three first programs (pass A, pass B, pass C) finishes compiling. S14 priced one lever that has
not been tried: the Direct3D compiler's time grows with the number of texture load sites, and moving small
fixed-size tables out of data textures into a uniform block (a D3D cbuffer) was worth about 1.8 / 2.0 / 2.4 s
per program offline. On the Pixel the same three programs cost 15.7 + 13.8 + 2.7 s at first draw (K1764), so a
cheaper program helps there too.

Read first: `docs/design/K1456_S16_brief.md` Handoffs (item 5 and the cost tables), then S14's handoff
(`git show k1456-s14:docs/design/K1456_S14_brief.md`, its constant-buffer probe and what it measured, tools in
`.claude/probes/K1456/s14/` on that branch), then `docs/design/K1456_S17_brief.md` with its Handoff on branch
`k1456-s17` (the current offline numbers and the in-browser/offline ratios).

## This stage

1. From S14's probe, name which tables can move (size under the limits: WebGL2 guarantees a 16 KB uniform
   block, a D3D11 cbuffer holds 4,096 float4; which are read at the most load sites; which change per frame and
   so need a buffer upload per frame), and what each is worth offline per program. Observed with the offline
   compiler before any app change.
2. Build it: the chosen tables in a uniform block (or plain uniform arrays if the probe says that is as good),
   uploaded from `gf_app.ts` / `gf_pass.ts` / the packers; shader reads changed in the three first programs
   (and the others only where the shared text forces it). Mazes whose tables exceed the block's size must still
   draw: say how (a size check that keeps the texture route for that maze, as a second program variant, is
   acceptable only if the cold path for ordinary mazes takes the block route; state which test mazes fit).
3. If the gain offline is under 1 s per program after a real build, stop, revert, and report the numbers.

**Another agent (K1456 S17) is merging loops in pass A's and pass B's shader text (`gf_glsl.ts`, `gf_halves.ts`,
`gf_look.ts`) and K1762 is in the corner join (`cutJoin`, `tables.ts`, `gf_pack.ts`'s corner record).** Their
work lands first; expect to rebase over it. Keep your shader edits to the table READ helpers and declarations,
do not restructure loops, and name every function you touch.

**Checks:** 0 px at rest on A_4, L, D_1 and the daily against master with a master-vs-master control (K1745's
`cap_a.mjs` in `.claude/probes/K1745/a/`), plus one walked path and one drag frame hash equal; offline compile
of the three first programs before and after (3 runs, median and min); cold first picture on A_4 and the daily,
three fresh profiles per build, interleaved; gf pass time at rest and mid-drag within 3%; one load under
`--use-angle=gl` and one with `gfx=nokhr` draw the same pixels as master there; `npm test` (only under the perf
lock) and `npm run build` green; pins moved named; no golden re-frozen.

**Done:** the three first programs compile at least 1 s faster each offline, the cold first picture is faster,
every check ran.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s18 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s18 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1456/s18/`. Ports 5980 to 5984.

**The perf lock is shared with two other agents and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches; wait for it inside ONE blocking command, polling every
2 to 3 s, for as long as it takes (a busy lock is a wait, never a reason to skip a check). Offline compiler runs
are CPU timings: they need the lock too.

**Keep your context small:** long output to a file, read at most 40 lines; never read a json, log, trace or
shader dump whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; a bare URL is the
daily; `rp=` and `gfh=` no longer exist (gf is the only renderer); a fresh `--user-data-dir` per cold load
(never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and check the listener is your build. Kill
your servers and Chromes and delete your preview builds and profiles under `$env:TEMP` before you stop. **Never
force-remove a git worktree or recursively delete a folder that holds a `node_modules` junction.** Never
terminate the compile worker mid-link. Commit WIP at every milestone, the first within 30 minutes and then at
least every 30 minutes, on YOUR branch (`git add -f` for probe tools, never outputs). Never push, never bare
`git stash`, never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first; keep the last 45 minutes for the checks. A
compaction is not a stop: re-read this brief and `git log`. On stopping: commit, append `## Handoff` here,
commit, and report in under 45 lines: verdict first (landable, yes or no, which commit), the tables moved, the
offline and cold tables, each check, pins moved, what is left; then `Ledger items` and the handle fields.