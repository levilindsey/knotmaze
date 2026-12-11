# K1456 S22: a quick first tier: a simplified first picture in a few seconds, the full look swapped in

Levi's target for a cold first picture is 12 s. Where we are (desktop, A_4, cold): 17.3 to 20.7 s on one
build (S21: interleave, 3 loads or more). What is closed: the D3D optimizer cannot be switched off (S20); no
exact rewrite of pass B under about 8.1 s (S19); ordering cannot help, the three first programs already
compile at once and slow each other 1.6 to 1.8x on one CCD (S21; alone they take B 8.8 to 10.1, C 8.7 to 9.2,
A 10.1 to 11.6 s). So the exact look cannot be on screen before about 11 to 12 s even with nothing competing,
and three at once make it 17 to 20.

The remaining route: draw the FIRST picture with programs that are cheap to compile, and swap to the full
programs when they are ready. Unlike S20 this tier is not pixel-identical: it is a simplified look, so
whether it ships is Levi's pick from pictures. This stage builds it behind a switch, OFF by default, and
produces the numbers and pictures for that pick.

Read first: the Handoffs of `docs/design/K1456_S21_brief.md` (on master), of
`git show k1456-s19:docs/design/K1456_S19_brief.md` (what each part of A and B costs to compile: lkGap is
5.06 s of B; the offline compile tool) and of `docs/design/K1764_s1_brief.md` (the first-program routing).

## This stage

1. **What is cheap.** With S19's offline tool, find the simplest programs that still draw the maze so a
   player recognizes it and can start: threads with their fill colors and dark borders, over/under readable
   at crossings if that is affordable, junctions closed. Candidates to cost, cheapest first: (a) fill +
   border from the distance field only, no gap search, no corner or junction finesse, no look effects;
   (b) a plus a crude over/under (the over thread's border drawn across the under one, no shadow gap);
   (c) the full pass A with a cut-down B. For each: offline compile time alone and all together, and a
   picture. Target: the whole tier compiles in under 3 s alone; say what each feature costs.
2. **The two tiers**, behind `gfx=quick` (off by default): the quick tier's programs compile FIRST and alone
   (S21: a compile beside others slows 1.2 to 1.8x), the first picture shows from them, then the full
   programs compile and each pass swaps when its full program is ready (one swap frame, no blank or
   half-drawn frame, no flicker back). Say how much later the full look arrives than today (the quick
   tier's compile is added in front; if starting the full compiles at once and letting the quick ones share
   the cores gets both sooner, measure both orders and pick by the numbers). Warm loads (programs cached)
   must not show the quick tier at all if the full programs are ready within a frame or two.
3. **Tables.** Cold A_4 and the daily, 3 loads each, interleaved, master against `gfx=quick`: first picture
   (quick tier), full look ready, loader gone, last program of the full set ready. Warm pair: level.
4. **Pictures for Levi's pick**, written to `.claude/probes/K1456/s22/out/` (untracked): for A_4 and the
   daily, at the default view, quick tier | full look side by side at native resolution, one PNG per maze,
   plus one x4 crop pair at a busy crossing area and one at a junction. Look at them yourself and say
   plainly what a player would notice at the swap.

Branch from `origin/master`. Files: `src/render/gpu_field/` (new shader text for the quick tier in its own
file; the full programs' text must not change: their source pins stay green untouched), `gf_app.ts` /
`gf_pass.ts` / the compile worker for the tiering. Another agent (K1774) is cutting a per-frame CPU call in
`src/render/gpu_field/` (gf_look.ts's CPU side and its caller): do not touch gf_look.ts's CPU functions.

**Checks:** with the switch OFF, 0 px against master with a control on A_4 and the daily
(`.claude/probes/K1745/a/cap_a.mjs`, ONE capture at a time) and the cold table level; with it ON, after
the swap, 0 px against master at rest on both; the tables and pictures above; `gfx=nokhr` and
`--use-angle=gl` still draw with the switch on; a drag started during the quick tier works and survives the
swap; `npm test` (only under the perf lock) and `npm run build` green; pins moved named; no golden re-frozen.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1456-s22 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1456-s22 origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1456/s22/`. Ports 5980 to 5984.

**The perf lock is shared with other agents and goes stale at 30 minutes:** hold it at most 20 minutes at a
time (`scripts/perf_lock.ps1`), release between batches; wait for it inside ONE blocking command, polling every
2 to 3 s, for as long as it takes (a busy lock is a wait, never a reason to skip a check). Compile timings
are worthless without it.

**Keep your context small:** long output to a file, read at most 40 lines; never read a json, log, trace or
shader dump whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for images.
Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; a bare URL is the
daily; a fresh `--user-data-dir` per cold load (never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy
port and check the listener is your build. Kill your servers and Chromes and delete your preview builds and
profiles under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a
folder that holds a `node_modules` junction.** Never terminate the compile worker mid-link. Commit WIP at
every milestone, the first within 30 minutes and then at least every 30 minutes, on YOUR branch (`git add -f`
for probe tools, never outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the
phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when the tables and pictures exist with every check run, or after 2 h of wall clock, whichever first;
keep the last 45 minutes for the checks and pictures (the pictures and the cold table come before any
polish). A compaction is not a stop: re-read this brief and `git log`. On stopping: commit, append
`## Handoff` here, commit, and report in under 45 lines: verdict first (landable with the switch off, yes or
no, which commit), what the quick tier draws and leaves out, the cost table, the cold and warm tables, the
picture paths, each check, pins moved, what is left; then `Ledger items` and the handle fields.