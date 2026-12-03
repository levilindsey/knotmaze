# K1682 stage 1: why one crossing on L differs by 1 level on some loads (diagnosis only)

Diagnosis: **no src/ change lands from this stage** (another agent edits `src/render/gpu_field/`). Read first
the `## Handoff` of `docs/design/K1643_s14_brief.md` and `.claude/probes/K1643s14/notes.md` (lrep.ps1,
exact14.ps1, exact_s.mjs, samples.mjs are yours to reuse).

## Known (observed, K1643 s14)

- Link L under rp=gf&gfh=1: on 3 of 10 loads of the s14 build, one crossing near the finish flag differs
  from master by 1 colour level (31-63 px); 7 loads are 0 px; 0 of 11 loads of the build before s14 differ.
  One-sided Fisher p about 0.09: suggestive, not conclusive.
- The samples (positions, tangents, totalLength, controlArcLengths of every chain) hash identical on every
  one of those loads. s14 changed only `src/geometry/spline_generator.ts` (same bits, faster).
- Inferred, NOT tested: the s14 build's frames are faster (about 548 frames before gf's shaders are released
  against 509), and some timing-dependent gf path reaches that crossing's gap differently.

## This stage

1. Reproduce on today's master (ab1e42965 or later) and on the build before s14 (182a1a6a4): 20 loads each,
   same capture point. Report the counts. Then the build before s14 with frames sped up and slowed (a rAF
   busy-wait or throttle, `lrep.ps1 -Alt`): does it vary too?
2. On a differing load and a matching load of the SAME build, find the first gf input that differs: the
   physics hash and view, the gap table (`GfGapTable.values`) at that crossing, the uploaded table rows
   and uniforms for it, the install the capture drew from, which program tier drew the pixel. Name the
   field and the two values.
3. Say what the cause is (observed) and what an exact fix would be (which function, what it should read
   instead), or what the next cheapest test is if the cause is still inferred. State plainly whether
   it predates s14.
4. **Done:** the counts, the differing input named with its values, the cause, the proposed fix; tools in
   `.claude/probes/K1682/`. No fix.
## Done report

Verdict first: ready to land, yes or no. The cause in two sentences, the change in three, the numbers, tests,
what is left. Then a `Ledger items` list and the handle fields.

## How to work

`Get-Date` first. PowerShell. New worktree `C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1682-s1` (`git worktree add -b k1682-s1 <path> origin/master`); `node_modules` as a directory junction to the main checkout's (never
`npm install`). Write only inside your worktree; probe tools in `.claude/probes/K1682/`. One other agent runs on other files: share the perf lock. Keep your
diff narrow and say which functions you changed. Read code ONLY through the shell (Select-String, Get-Content
ranges of at most 80 lines, long output to a file); the Read tool only on the exact file just before an Edit,
and for images: each Read of a src/render file re-attaches large rules at every compaction. Real-time Chrome
only (never `--virtual-time-budget`); every timing under the perf lock (`scripts/perf_lock.ps1`; never delete
another owner's; do exactness work first and timings in few,
short batches); ports 5850 to 5852; refuse a busy port and check the listener is your build; throwaway Chrome
profiles only (never `$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes before you stop.
**Never `git worktree remove --force` or `Remove-Item -Recurse` a folder that holds a `node_modules` junction:
stop `scripts/preview.ps1` or `.Delete()` the junction first.** Commit WIP at every milestone, the first
within 30 minutes, and after any compaction, with a short `.claude/probes/K1682/notes.md` of what is
established (`git add -f` for probe tools, never their outputs). Never push, never bare `git stash`, never
edit LEDGER.md, never touch the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report as
under Done report.



## Handoff

Stage 1 done (2026-12-02, claude agent; diagnosis only, no src/ change). Tools and notes: `.claude/probes/K1682/`
(`notes.md` holds the run-by-run record; outputs in `out/`, untracked).

- **Cause (observed).** The 1-level difference is not a gf, gap or spline difference: it is burn-reveal smoke
  (AppearFxSystem, the ParticleContainer drawn after gf's composite) frozen in the capture. `__knotPinClocks`
  runs tickPaint at dt 0, so whatever motes are alive at the pin stay in every later frame, and the recipe
  (K1643s14 `exact_s.mjs` / `samples.mjs` / `today.mjs`, K1650 `exact.mjs`) waits for `!fxLive && !revealOn`
  but not for the pool to drain. A mote paints only when its alpha byte is >= 1 (pixi `Particle._updateColor`:
  `alpha * 255 | 0`), i.e. alpha >= 3.92e-3; when the pin lands is wall-clock and frame-pacing dependent.
- **Counts.** Normal pacing: master 2bc4dc994 1/20 (m20_4, 25 px, max 1), pre-s14 182a1a6a4 1/20 (p20_16, 47 px,
  max 1); master FXTEST 0/6. Pre-s14 slowed (BUSY 12 ms) 3/6 (52-58 px, max 1); sped up (FAST) 3/6 (520-1273 px,
  max 3, also at a second spot near x 600). It predates s14; s14's 3/10 vs 0/11 was this, by chance and pacing.
- **Differing input.** No gf input: m20_3 vs m20_4 have identical gf inputs (gap table hash gwV 0628548a in all
  loads, tables, textures, GL state) and an identical gf target uC; pbusy_3 vs pbusy_4 have identical pixels in
  the crossing's box after gf, arm-strip, bg-blit, batch and composite, and first differ after the particle draw.
  The field is the frozen smoke mote's alpha (the particle vertex colour's alpha byte): p20_16 4.47e-3 (byte 1)
  at (1120.1, 785.8) on its differing pixels vs <= 2.05e-3 (byte 0) in every matching p20 load; pbusy_4 5.27e-3
  (byte 1) vs pbusy_3 1.48e-3 (byte 0).
- **Tests.** The "nofx" capture (container renderable false) is 389138bf in all 22 FXTEST loads, differing ones
  included; `predict.mjs` (a mote with alpha byte >= 1 <=> the frame differs) agrees in 54/54 loads, and every
  painting mote overlaps its diff box. The drain wait gives alive 0 and 389138bf in 4/4 master, 6/6 pre-s14 FAST
  and 6/6 pre-s14 BUSY loads.
- **Proposed fix (not landed).** (a) Recipes: wait for `!r.fxLive && !r.revealOn && r.appearFxAlive() === 0`
  before the pin (the four files above; adds at most a smoke life, about 2.4 s); this works on old refs too, so
  cross-build A/Bs need it. (b) Hook: `__knotPinClocks` (src/app/probe_hooks.ts) also drops the pool through a
  new `RibbonRenderer.clearAppearFx()` -> `RevealFx`'s `appearFxSys?.clear()` (which hides the container), so no
  pinned frame carries motes on builds that have it (74 probe files use the pin).
- **Residual, observed, no pixel effect.** gf's `uFxPh`, its `uFx` texture and `uKFx.xyz` differ between loads
  (the burn FX clock's wall-clock residue) but are gated off at the pin (`uKFx.w` = 0); nofx pixels match.

## Handoff (stage 2)

Stage 2 done (2026-12-02, claude agent; branch k1682-s1, fix commit 4798f308e, tools 40f5aba95 and the commit
holding this handoff). Both proposed fixes are written; nothing else in src/ changed.

- **The change.** (b) `RibbonRenderer.clearAppearFx()` (new, ribbon_renderer.ts, after `appearFxAlive`) calls
  `revealFx.appearFxSys?.clear()`; `__knotPinClocks` (src/app/probe_hooks.ts) calls it after wrapping tickPaint at
  dt 0, so a pinned frame never carries a mote. (a) The INTRO wait in K1643s14 `exact_s.mjs`, `samples.mjs`,
  `today.mjs` and K1650 `exact.mjs` also waits for `appearFxAlive() === 0` (skipped on a build without the method),
  so A/Bs against refs without (b) are safe too.
- **Measured** (desktop, perf lock; master 2bc4dc994 on 5850, branch build 4798f30 on 5852):
  - L with the UNCHANGED old recipe under FAST pacing (stage 1's worst, 3/6 differing on pre-s14): 10/10 at the
    reference 389138bf (physics 5de3ca76). The pool at the pin held 12-19 motes in 6 of the 10; (b) emptied it.
  - L with the drain recipe, normal pacing: 6/6 at 389138bf, pool already empty at the pin.
  - K1650's exact check (drain recipe), master vs branch: D (intro) 85774907 both, A (am=instant) 264ab6b7 both;
    c1, c2, c3 and steady 0 px (max delta 0) in both.
- **Tests.** npm test green (259 files, 3277 tests); npm run build green; no test/ file or golden changed
  (`git diff 2bc4dc994 --stat -- src test`: probe_hooks.ts +4, ribbon_renderer.ts +4).
- **Left.** Other probe recipes that pin after an intro without the drain wait are covered by (b) on builds from
  this one on; an A/B against an older ref still needs (a)'s wait in its own recipe (74 probe files call the pin;
  only the four above were edited). The burn FX clock's wall-clock residue (uFxPh, uFx, uKFx.xyz) is unchanged and
  still pixel-free at the pin.
