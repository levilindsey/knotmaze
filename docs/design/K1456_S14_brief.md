# K1456 S14: make the first picture's three programs cheap for FXC to compile (offline stage)

Levi, 2026-12-08: "We've really got to fix the initial load time. Let's focus on perf this week". K1756's
table (2026-12-09): on a cold load everything except shader compiles is done by 1.25 s; the first picture
waits only on compiles. Under rp=gf, with S11/S12 (branch `k1456-s12`, being finished by S13 on
`k1456-s13`; not on master yet), the cold first picture is about 21 s: three programs (pass C, A', B)
compiling side by side, each 11 to 13 s alone in the browser, 8.7 / 11.3 / 11.7 s in offline FXC. Today's
renderer, which gf replaces (K1745), shows its first picture at about 7.7 s. gf has to get under that.

This stage is OFFLINE: it finds what makes FXC slow on these three programs and restructures the GLSL so
each compiles much faster while computing the same values. No browser timing is needed until the end.

Tools: `.claude/probes/K1456/s7/` (`fxc.ps1`, `hlsl.mjs` dumps the HLSL ANGLE hands to FXC, `callgraph.mjs`;
S7's per-function table in `docs/design/K1456_S7_brief.md`: corner faces loop 27%, `vtx` 21% of the old
pass A), `s9/` (the split), `s11/`.

## This stage

1. Dump the three programs' HLSL from the tip of `k1456-s12` and time each in FXC (three runs, median).
2. Find the cost: per function (stub one out at a time, or bisect), and per construct. Known FXC costs to
   test, each by a timed experiment, not by belief: loops FXC unrolls (constant bounds; try bounds FXC cannot
   unroll, e.g. a uniform bound with a break, and compare), gradient instructions or texture sampling inside
   loops or branches (forces unrolling/flattening: `texelFetch`/`textureLod` instead, or hoist), large
   functions inlined at many call sites (call once, pass results), big constant arrays, long `if` chains that
   flatten, matrix/struct copies. State a table: construct, where, seconds saved when changed.
3. Apply the changes that keep the values identical (same operations in the same order on the same inputs;
   where an exact proof is not obvious, say so and leave it for the pixel check). Re-time.

Stay inside the shader sources and their builders (`src/render/gpu_field/gf_glsl.ts`, `gf_halves.ts` and
what they import). Do not touch the compile worker, the gate or the warm-up (S13 is changing them).

**Checks:** the offline table before and after for the three programs, and for the full (non-first) programs
if the same change applies to them; then ONE browser confirmation under the perf lock: cold first gf picture
on A_4 (`?4.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`), three fresh profiles for `k1456-s12`'s tip and the change,
interleaved (S11's `t11.mjs`/`r11.ps1`); 0 px at rest between the two on A_4 and L
(`?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`) with a same-build control (S6 `px6.ps1`; name any box that flips
within a build: start markers K390, the DOM chrome band y 20..200 K1755); gf pass time mid-drag within 5%
(S10 `drag10`); `npm test` (only while you hold the perf lock) and `npm run build` green; pins moved named.

**Done:** the three programs' summed offline FXC time at least 40% lower, 0 px, drag within 5%. Otherwise
report the cost table and the largest remaining construct: that table is the stage's product either way.
Landing is the coordinator's, after S13.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s14 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s14 k1456-s12`,
work ONLY there (do not rebase: S13 will); `node_modules` as a directory junction to the main checkout's
(never `npm install`). Probe tools in `.claude/probes/K1456/s14/`. Ports 5960 to 5964.

**The perf lock is shared with another agent (S13) and goes stale at 30 minutes:** offline FXC timings and
browser timings both take it; hold it at most 20 minutes at a time (`scripts/perf_lock.ps1`), release
between batches, wait for it inside ONE blocking command. Never delete another owner's lock.

**Keep your context small:** long output to a file, read at most 40 lines; never read an HLSL or GLSL dump,
json, log or trace whole (search it, read ranges of at most 60 lines). Read code ONLY through the shell;
the Read tool only just before an Edit, and for images. Wait for a batch inside ONE blocking command; do not
end your turn while one runs.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; a
fresh `--user-data-dir` per cold load (never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and
check the listener is your build. Kill your servers and Chromes and delete your preview builds and profiles
under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a folder that
holds a `node_modules` junction.** Never terminate the compile worker mid-link. Commit WIP at every
milestone, the first within 30 minutes and then at least every 30 minutes (`git add -f` for probe tools,
never outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone. Do not
change any look. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 55 lines:
verdict first, the cost table (construct, where, seconds), the changes made, the offline before/after, the
browser numbers, each check, pins moved, the largest remaining cost and what would cut it; then
`Ledger items` and the handle fields.
