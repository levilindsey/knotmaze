# K1538 stage 1: a plucked thread's outline turns dull red under rp=gf

## Known (observed 2026-11-19, `.claude/probes/K1524/flip/notes.md`, last section, coordinator worktree)

Under `rp=gf`, while a pluck lives, the plucked thread's outline strokes read dull red (42, 29, 32) against
gf's near black (18, 20, 26). The pale pink blur itself matches the old renderer's. Seen in music mode's auto
plucks on link A. The cause was not looked for. It is part of gate 4 (overlays draw right under gf,
`docs/design/gf_default_gate.md`).

## This stage

1. Reproduce deterministically on today's master: a pluck on a known thread with the clocks pinned (the pluck
   overlay is `src/render/pluck_overlay.ts`, `pluck_model.ts`; a still press is a render-only tap-pluck).
   Numeric: the outline pixels' colour along the plucked thread, at rest and at two pluck phases.
2. The cause, observed (which pass tints the stroke: the pluck strip blended over gf's composite, a tint
   uniform reaching the look pass, the base collapse), by switching it off or dumping, not inferred.
3. Fix it. The bar is numeric: during a pluck the outline pixels outside the blur's own footprint keep gf's
   rest colour (max channel difference <= 2 levels), and the blur's pixels stay within 2 levels of master's.
   Where blur and outline overlap, say what the old renderer shows there and match its ordering (which is on
   top), not its stroke shapes. No `discard` inside a value-returning GLSL function; the bake stays split.
4. **Done:** the numbers of step 3 on two threads of link A and one of A_4; 0 px against master with no pluck
   alive (floor first: master against master); `npm test`, `npm run build` green; one page, viewed by you,
   `master | stage 1` at x4, three rows, a one-line reading each.

## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the fix in two, the numbers, the page
path with readings, tests, what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1538-s1`,
branch `k1538-s1`, from `origin/master`; `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1538/`. Another agent (K1635,
the soft fade) edits `src/render/gpu_field/`: keep your diff narrow and say which functions you changed.
Read code through the shell in line ranges; the Read tool only just before an Edit, and for images. Real-time
Chrome only (never `--virtual-time-budget`); any timing under the perf lock (`scripts/perf_lock.ps1`; never
delete another owner's); ports 5820 to 5824; refuse a busy port and check the listener is your build;
throwaway Chrome profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes
before you stop. **Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a
`node_modules` junction: it empties the main checkout's packages. Stop `scripts/preview.ps1` (its `finally`
unlinks) or `.Delete()` the junction first.** Commit WIP at every milestone, the first within 30 minutes, and
after any compaction (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`,
never edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only. Keep context small.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. Order of value: the repro, the cause, the fix, the page. On stopping: commit WIP, append
`## Handoff (stage 1)` here, commit, and report as under Done report.

## Handoff (stage 1)

2026-11-30, branch `k1538-s1` (worktree `.claude/worktrees/k1538-s1`), fix in f0486eb72. Verdict: ready to land.

**Repro.** `.claude/probes/K1538/pluckshot.mjs` (run by `run.ps1`, the whole sequence `seq.ps1`, under the perf
lock): `phw=0&snd=none&prp=off`, freeze aligned, `__knotStepUntil(20)`, clocks pinned, one seeded `__knotPluck`,
`p.t` set per phase, gf redrawn, a bit-still view; DSF 2, 1600x900, warm profile. Link A
(`3.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1`) chains 0 ctrl 10 and 3 ctrl 6, A_4 (`4.FGH1...`) chain 1 ctrl 8,
phases 0.08 and 0.35. Master: gf's rest outline (18, 20, 26); the swung strokes' median (41, 30, 31) on c0k10,
(42, 31, 28) on c3k6, (37, 29, 41) on A_4: every one over 2 levels.

**Cause (observed).** With the pluck layer hidden (`p_nopl`) the frame equals rest, 0 px, both phases, all three
threads: gf's composite is untouched by a pluck. The layer alone (`_ov`) shows PLUCK_FRAG's border-look strokes in
today's stroke colour S (dull red-brown), drawn over gf's near-black outline: the overlay never learned gf's
darkened stroke Sb (LOOK_COMP_FS's `mix(S, (0.055, 0.07, 0.10), 0.85)`).

**Fix.** `src/render/pluck_overlay.ts`: PLUCK_FRAG gains `uniform float uPluckGf`; under it the border look's
stroke takes gf's Sb (one line, no discard); the uniform group, a `gfLook` field and `tick()` feed it.
`src/render/gpu_field/gf_app.ts`: `attach()` sets `plucks.gfLook = true`, `detach()` clears it (a `gfPlucks`
declaration beside them; nothing else in gpu_field changed). PLUCK_STILL_FRAG, the bake split and the ordering
(ghost over stroke, sheen on top, the same shader as today's renderer) are unchanged.

**Numbers** (`analyze3.py`; per phase 0.08 / 0.35):
- Floor: master against master 0 px on every shot. Stage 1 against master with no pluck alive (rest, end): 0 px
  on all three threads. Today's renderer (`OLD`, link A, both threads): stage 1 against master 0 px on every shot.
- Bar 1, dark rest-outline px outside the blur (whole frame, rest luminance < 40): stage 1 over 2 levels
  0 / 3 (c0k10), 11 / 22 (c3k6), 9 / 24 (A_4), max 13, every one DARKER (the swung stroke's core, gf's own
  colour, over a lighter AA pixel of the rest outline); master 334 / 720, 2286 / 2180, 1854 / 2330, max 24.
  The swung strokes' opaque core: stage 1 median exactly gf's rest outline ((18, 20, 26); A_4 (17, 20, 28)),
  over 2 only on 2-34 partial-coverage edge px of 32-771; master 100% over 2.
- Bar 2, blur px vs master: off the stroke 0 over 2 on all six. Where blur and stroke overlap (the translucent
  ghost and the sheen over a swung stroke) up to 23-24 levels: the stroke beneath changed colour, the order did
  not. Today's renderer shows the same order there (`out/overlap_c3k6.png`: today's | master gf | stage 1).
- The strokes' own motion smear outside the blur (stroke at partial coverage) is up to 24 levels darker than
  master's: gf's stroke swept, not the blur.

**Page:** `.claude/probes/K1538/out/page/page.html` (+ `page.png`, viewed), master | stage 1 at x4, p0.08:
A c0k10 "master's swinging strokes dull red-brown; stage 1's near black, gf's outline; pink ghost alike";
A c3k6 "master's swung arc strokes dull red-brown; stage 1's near black, its grey swept smear a shade darker;
pink ghost alike"; A_4 c1k8 "master's strokes dark plum; stage 1's near black; the lavender ghost alike;
everything off the unit identical".

**Tests:** `npm test` 255 files passed (2 skipped), 3249 tests (8 skipped); `npm run build` exit 0, both on
f0486eb72's source.

**Left:** (1) under gf the plucked unit's base is not collapsed (p_nopl == rest), while today's renderer
collapses it on c3k6 (408 px, max 197; 0 px on c0k10): a separate question, not this item's bar. (2) For the
1-2 frames between gf's `attach()` and the ribbons hiding (hidePending) the strokes already take Sb over
today's ribbons. (3) The pluck-blur program's text changed, so it compiles cold once per profile.
