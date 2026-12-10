# K1745 stage a: the flip (gf is the only renderer; today's never draws)

Levi, 2026-12-09, asked whether to wait for gf's cold first picture to match today's renderer before
deleting it: "Delete now--the old is worse than [showing] nothing at all. Let's say 12 seconds. Idk. We
really need to improve this." And on the `gfh=1` borders: "Fine." So the flip no longer waits on the phone
measurement (K1740) or on the cold wait; both stay open as their own work. Earlier (2026-12-08): "we
should delete the old rendered logic entirely. It is unusably broken"; the old renderer must never be
shown while gf compiles; the failure card is the last resort ("But let's really fix this to not happen?").

Read `docs/design/K1745_plan.md` first: section 0 (gf reads today's `RibbonRenderer` as its data model, so
this is a split, not a file deletion), section 2 (every place today's renderer is chosen or fallen back
to), the stage table's row "a flip", and the risks. Stage a0 (dead variants) has landed.

## This stage (the plan's row "a flip")

1. gf is the only thread path on every link: drop the `rp` choice (a link's `rp=` is ignored), imply
   `gfh=1` everywhere (delete the flag's off path where that is small; otherwise pin it on and file the
   deletion), delete the renderer toggle and its panel box.
2. Today's renderer is lean from frame 0 and never draws a frame: no hold-escape to it, `fallback()` and
   the loss guard's limit end at the card, never at today's drawing. Risk 3 of the plan: anything gf reads
   that lean mode skips before attach must still be fresh at gf's first frame; prove it with the pixel check.
3. Harden each failure cause before the card: a lost context restores and redraws; a failed link or
   compile retries once; the card (with Reload) only when those fail. Exercise each `gfx=` fault and say
   what the player sees.
4. If, after the flip, today's ribbon-only programs are never drawn, stop compiling them at load (the
   pluck overlay's and any other still-used program stays: plan risk 5). If that is not a small change,
   leave it for stage c and say so.

Out of scope: deleting the drawing code itself (stage b), the shader libraries (stage c), the cold
compile cost (K1456: another agent is editing `src/render/gpu_field/gf_glsl.ts`, `gf_halves.ts` and
`gf_look.ts`; do not touch those three files), any look change. `label/` leftovers and the field
label/band code stay as the plan says.

**Checks:** 0 px at rest between master with `&rp=gf&gfh=1` and the change with the bare link, start dot
masked (S13's `cap13.ps1` in `.claude/probes/K1456/s13/`), with a master-vs-master control, on A_4
(`?4.FGH1HtvQeDjm6e4BII`), L (`?3.FCBQ1H6L4-6NPbeg8HHN09w`), D_1 (`?1&tlk=border`) and the daily
(`?daily=1`), plus the path highlight shown on A_4; `diag_screenshot` of the daily, an ordinary maze, knot
mode, explore, fire and minotaur under the change, each viewed by you (nothing blank, nothing missing);
one long frame capture of a cold load: no blank frame after the loader's first frame, no frame of today's
renderer; cold first picture on A_4 and the daily, three fresh profiles each, master (`rp=gf&gfh=1`)
against the change, under the perf lock (no later than master by more than run-to-run spread; say the
spread); warm return likewise on one shared profile; drag gf pass time within 5%; each `gfx=` fault's
outcome; `npm test` (only while you hold the perf lock) and `npm run build` green; every pin moved named
(the codec pin and shader-text pins may move: name each; the physics goldens must NOT move: if
`byte_identity` changes, stop and report).

**Done:** all of the above hold and the bare site runs gf with no way to reach today's drawing. If time
runs out, land-ready means a state where the suite is green and the bare link works end to end; say what
is left.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git fetch -q; git worktree add -b k1745-a C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1745-a origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1745/a/`. Ports 5980 to 5984.

**The perf lock is shared with other agents and goes stale at 30 minutes:** hold it at most 20 minutes at
a time (`scripts/perf_lock.ps1`), release between batches, wait for it inside ONE blocking command. Never
delete another owner's lock. Build and warm outside the lock.

**Keep your context small:** long output to a file, read at most 40 lines; test and build output to a
file, last 15 lines; Get-Content ranges of at most 60 lines; never read a json, log, trace, capture or
shader source whole. Read code ONLY through the shell; the Read tool only just before an Edit, and for
images. Wait for a batch inside ONE blocking command; do not end your turn while one runs.

Real-time Chrome only (never `--virtual-time-budget`); wait for `__knotGf.stats.passes > 0`; a fresh
`--user-data-dir` per cold load (never `$env:TEMP\k1482s27live-profile-20548`); refuse a busy port and
check the listener is your build. Kill your servers and Chromes and delete your preview builds and
profiles under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a
folder that holds a `node_modules` junction.** Never terminate the compile worker mid-link. Commit WIP at
every milestone, the first within 30 minutes and then at least every 30 minutes, on YOUR branch (`git add
-f` for probe tools, never outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch
the phone. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 55 lines:
verdict first (landable, yes or no), what was deleted and what was pinned on, each fault's outcome, each
check's numbers, the screenshot paths, pins moved, what is left for stage b; then `Ledger items` and the
handle fields.

## Handoff (2026-12-10 00:45, stop at the cap: Done not fully held)

**Verdict: landable, yes**: the suite is green and the bare link draws gf end to end. Two checks are short: the
pixel A/B on L, D_1 and the daily (below). Branch `k1745-a`, change `e244a95cf`, last `0c441717f`. Base
`08c929315`; master has moved since then in docs and the ledger only.

**Deleted:** the `rp` choice (a link's `rp=` and `gfh=` are ignored; `gfh=1` is the only rule),
`src/ui/renderer_toggle.ts` with its panel box and test, the hold-escape to today's drawing, and `fallback()`
and the loss guard's limit falling back to today's drawing. **Pinned on:** `app/scene.ts` makes the renderer
lean and hides root children 0 and 1 at construction. The hold keeps the loader up until gf's first pass. A
failure retries once (`gfRestart`), then shows the card with Reload. GfLossGuard's limit shows the card, and
its Reload clears the count. Shader warm-up skips `section-rgb*` and `junction-field*`; the pluck overlay's
programs stay.

**Faults** (`out/faults.txt`, `out/faults/`). These are what the player sees:
- `compile`: one retry, then the card "could not build the shaders" + Reload, at 11 s.
- `compile1` and `load1`: the retry draws.
- `nogl2`: the card at once ("WebGL 2 are off or missing").
- `lost`: two losses while compiling, then the card ("stopped responding").
- `load`: one retry, then the card ("Part of the page failed to load").
- `worker`: gf draws with in-thread builds, and no card.
- `hang`: the loader and "Preparing the renderer, N s" still up at 40 s, with no cap.
- A loss 2.7 s after the first picture: K1550's one reload, the loader again, then gf at 8.0 s.

**Checks:**
- **Pixel A/B, A_4** (`out/capAL.txt`): master `rp=gf&gfh=1` against the change, masked: 0 px at rest, 0 px
  with the path highlight (after a 22-move walk) and 0 px with no gold. Unmasked: 153-180 px at 1 level, all
  inside the start-dot box. The master-vs-master control is 0 px masked (3070-3080 px unmasked: the dot ring).
- **Pixel A/B, L:** the control is 0 px masked. **Not run:** L against the change, D_1 and the daily. The perf
  lock queue ran out the time.
- **Long frame capture**, cold A_4 (`out/fl/`): 3306 frames; the loader is up at 0.66 s and gf's first pass is
  at 24.30 s. 0 blank frames after the loader, 0 frames of today's renderer, 0 non-loader frames before the
  fade, 0 losses.
- **Cold first picture** (seconds, fresh profiles):
  - A_4: master 23.26, 21.53, 21.73 (mean 22.17, spread 1.73); change 23.16, 22.17, 21.24 (22.19, 1.92).
  - Daily: master 24.62, 24.52, 22.86 (24.00, 1.76); change 24.82, 23.50, 24.51 (24.28, 1.32).
  - Both within the spread. Skipping the ribbon programs did not slow the load, unlike K1738's
    `k1738-exp`.
- **Warm return**, A_4: master 1.50 s, change 1.49 s.
- **Drag:** the gf pass is 12.8 ms on both (52.9 vs 53.0 s), within 5%; 53.2 fps on both; main 20.1 vs 19.9.
- **Shots** (`out/shots/`: daily, maze, knot, explore, fire, mino; `out/shots_sheet.png`): every one is gf,
  with 462-755 passes, no fallback and no loss. Viewed: nothing blank, nothing missing; explore shows its
  start stub as designed.
- **`npm test`**, under the lock: 1 failed, 3346 passed. The failure was `lean_mode.test.ts`'s source pin on
  gf_app's lean toggle. I fixed it in `0c441717f`, and the file passes alone. The full suite was not rerun;
  `byte_identity` passed. **`npm run build`:** green.

**Pins moved:**
- `test/render/gf_hold.test.ts`: the loader note's text and the hold rules.
- `test/render/gf_status.test.ts`: rewritten.
- `test/ui/renderer_toggle.test.ts`: deleted.
- `test/render/lean_mode.test.ts`: lean is now pinned in scene.ts.
- Not moved: the codec pin, the shader-text pins and the physics goldens.

**Left for stage b:**
- Delete the drawing code: base fills, fans, fillets, erases, label ink and the field band, all unreachable
  now.
- The `gfh` off path in `gf_glsl.ts` and `gf_look.ts` (the other agent's files).
- `deferGroup`, unused (stage c).
- Rerun the full suite, and the pixel A/B on L, D_1 and the daily.

### Landing checks (2026-12-10 00:53-01:16, under the perf lock)

- **Landable: yes.** The full suite and the pixel A/B on L, D_1 and the daily pass, with no new changes to the code.
- **`npm test` on 9791e60c5:** passed. 265 files passed, 2 skipped; 3347 tests passed, 9 skipped (typecheck included,
  135 s; `out/npmtest2.txt`).
- **Pixel A/B:** master 6ac6a392a (src identical to 5d85c4425) with `rp=gf&gfh=1` against 9791e60c5's bare link.
  - Both use `&snd=none&phw=0&prp=off&fw=0`. There is a warm second load, then freeze at sim time 40, the intro wait
    below, pinned clocks, and 22 moves replayed from the master side's walk. Each side gives three stills:
    pre, on and nogold.
  - **L, D_1 and the daily:** 0 px in all 9 still pairs, start dot masked and unmasked alike.
  - **Physics hash on both sides:** L f97b469f, D_1 0ea3e2ee, daily 47e9c2f3. The views matched.
  - Earlier A_4 runs differed at the start dot when unmasked; nothing differed here unmasked. The intro wait is the
    likely reason, since the dot no longer animates mid-shot, so the masks were not needed.
- **How the daily's two sides reach the same state:**
  - `?daily=1` with localStorage cleared before every navigation, so there is no saved attempt and no prefs.
  - `rp` and `gfh` are link flags, not params, so master's `&rp=gf&gfh=1` stays on Daily #1's design. The other keys
    are on both sides.
  - The appearance intro (trace, then burn) runs on wall time even with the sim frozen. `cap_a.mjs` therefore waits,
    sim frozen, until `__knotReveal()` reads done with no motes alive, and only then pins clocks and shoots.
  - Both sides waited out the intro: clock about 1.2-1.5 of 15.33 s when the wait began, then done with 0 motes.
  - The daily's walk ended back at the entrance (`mentr_b`), so its paint covers about 4.5k px of the still. It is
    the same on both sides.
- **How it ran:**
  - One hold: builds, the test and the capture (`hold_f.ps1`). It ran past its 16-min cap before the daily's change
    side.
  - The change side ran in a second, 2-min hold into the same folder: `out/capLD2/`, log `cap_f.log` + `cap.log`.
  - Builds, profiles, servers and Chromes are removed.
