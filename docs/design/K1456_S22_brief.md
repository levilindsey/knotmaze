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

## Handoff

Branch `k1456-s22` (worktree `.claude/worktrees/k1456-s22`), source at 7286b8003; base master c9864e3d4.

**What it is.** `gfx=quick` (also `gfx=quick,<fault>`; read from the query the page loaded with, since main.ts's
daily rewrite drops `gfx`) turns on one quick program, `gf_quick.ts` `quickForm`: a source transform of the
unsplit look + reveal program, so the scan, keys, membership, corners, reveal widths and composite are the full
text. It drops: fold cuts, corner tips, cut joints, the vertex cap (layersQ, burial from the pixel's own
distances); the crossing gap and its shadow, route bands, rim, pulses, telegraph, twist ball, marker gaps, the
fringe gap and the explore view (stubs); the gold paint takes the label's own thread only. Off by default; off,
no program, worker order or draw changes. On: the compile worker links it beside the route's first full set
(`cquick` "with", the default since 7286b8003; "alone" = first and alone), gf_pass draws it until a full set
has drawn, then the full set takes over on one frame (`swapDue` forces the frame at rest; no blank or
half-drawn frame: the quick program draws until the full set is linked in the app, never after). Warm: a quick
link under 300 ms (`qwarm`) drops the quick tier. Not under `nokhr` (no parallel compile: no quick tier).

**Cost (offline FXC, par 2, median of 3, `out/c1/cost.txt`).** full look+reveal 71.9 s; quick (q_b, chosen)
2.54 s; q_a 2.17 s (more cut, uglier); layers-only cut 16.9 s; look-only cut 26.3 s. In the page the quick link
takes 2.3-2.5 s alone, 2.9-3.4 s beside the full set.

**Cold table (s; 3 loads each, interleaved, order reversed by round; `out/cold2/loads.txt`, `table22.py`).**
m = master, q = quick "alone", w = quick "with". Columns: first picture | full look | loader gone | route's
full set linked (its last program).
A_4  m 18.81 | 18.81 | 18.92 | 18.32   q 3.37 | 24.41 | 3.58 | 24.34   w 3.82 | 22.60 | 4.04 | 22.42
day  m 18.20 | 18.20 | 18.28 | 17.76   q 3.58 | 24.25 | 3.68 | 24.15   w 4.40 | 22.10 | 4.51 | 21.91
Round 1 ran master at 15.5 / 15.2 s (rounds 2-3: 18.8 / 18.5): round-to-round spread is about 3 s. Every
program of the build: not linked in 100 s in any variant (round 1, capped: 9-10 of 16-17 linked at 85-100 s).
So the full look arrives 3.8-3.9 s later than master with "with", 5.6-6.1 s later with "alone".
Warm pair (same profile, second load): m 1.49 / 1.44, w 1.47 / 1.42, q 1.50 / 1.46 first picture = full look;
the quick tier never showed (its link read 59-62 ms: dropped as warm). Level.
Inferred, not tested: the quick tier's drawing (and the intro it lets start) slow the full set's FXC compile
(18.3 -> 22.4 s for the set). Test: step22 kind `n` (quick compiled, never drawn: `qwarm` 1e9) against w.

**Pictures (`.claude/probes/K1456/s22/out/pics/`, untracked; 2400x1600, quick held by `qhold`, then the full
look of the same frozen state).** `A_4_side.png`, `daily_side.png` (quick | full, native); x4 crops:
`A_4_crop2.png` (busy crossings, 1248,1392), `A_4_crop1.png` (junction + crossing, 1728,528),
`daily_crop1.png` (fill-look crossings). Differ (> 2 levels): A_4 173,358 px (4.5%), daily 99,674 (2.6%).
What a player sees at the swap: the layout never moves. On A_4's border look, a soft shadow appears under every
over thread at once, and junction points change: the quick tier draws sharp V points, small spurs and ticks
where the full look has round corners and hooks. On the daily's fill look, the dark gap at every crossing
appears at once: before it, threads of similar colour run into each other at crossings and the weave reads
flat. The cold swap lands at about 22 s, after the intro ends (first picture about 4 s + 12.8-15.3 s of intro),
so it changes a still maze in front of the player: noticeable at a glance.

**Checks.** Switch on, after the swap, at rest: 0 px against master on A_4 and the daily (pre, on, nogold;
`out/on/`). Switch off: 0 px against master on A_4 and the daily (pre, on, nogold), master against master 0 px
(`out/off/`). Drag (`out/checks/`): pressed at 3.7 s on the quick tier, held 12.5 s through the swap, the grabbed
point followed (24 px at the swap, 19 px 3 s after), 892 passes, no fallback, no context loss, no page error.
`gfx=quick,nokhr`: no quick tier by design, the full look at 93.4 s, no loss. `--use-angle=gl`: quick tier at
3.75 s, the full set 88 ms later (GL links fast), drag kept, no fallback or loss. `npm test` (under the lock) green:
263 files, 3328 tests; `npm run build` green (the preview builds).

**Pins.** No pin moved, no golden re-frozen; the full programs' text is unchanged.

**Left.** Levi's pick from the pictures (ship the quick tier, change what it drops, or not). The 3.8 s later
full look (test the contention inference above). gf_look.ts was not touched (K1774).