# K1139 flip gap: the pulse goes dark on a flipped branch

Levi, 2026-12-06: "Fix flip gap". Since light-on (bc6e2efb2) choice pulses stay lit through a move, except
on a branch whose orientation flips: its crossfade shows NO pulse for about 300 to 450 ms. Record:
`.claude/probes/K1139/lighton/notes.md` (lines 110 to 141; tools `flipscan.mjs`, `strips.mjs` stand
`x4flip`, `rt.mjs`, `run_all.ps1`), `docs/design/K1139_lighton2_brief.md` and its handoff, ledger K1710.
Observed on the x4flip strip (edge 120 from node_378, the 1 s move, 8 crossfading rows): the old ghost glow
is at f2 only, nothing in the crop at f3 and f4 (gf f3 to f5), the new band from f5. Cause not measured.

## This stage

1. Measure the cause: per frame through the flip move, each crossfading row's old and new weight and the
   brightness the shader gives it (page-side numbers, not stills alone), in today's renderer and gf.
2. Fix it so the summed pulse light on a flipping branch never drops below the lower of its before and after
   levels during the move (a crossfade that sums to one, the old ridge fading as the new one rises). Flow
   stays subtle: no flash above either level. Both renderers.
3. Check: the x4flip strip at 60 ms steps, before | after, both renderers, viewed; `rt.mjs`'s crest and
   reversal numbers not worse; the non-flip moves in `run_all.ps1` 0 px or within its noise.
4. If it falls out of the same code, K1710's "ghost of a flipped arm lacks the old ridge fade"; else leave it.

**Done:** step 2's bar holds by number on x4flip and two other flip moves from `flipscan.mjs`; step 3;
`npm test`, `npm run build` green, no golden re-frozen (name any pin moved); pulse pass time level under the
perf lock.

## How to work

`Get-Date` first. PowerShell. **Make your own worktree first:**
`git worktree add -b k1139-flip C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1139-flip origin/master`,
work ONLY there; `node_modules` as a directory junction to the main checkout's (never `npm install`). Probe
tools in `.claude/probes/K1139/flip/`. Ports 5965 to 5969 (and K1139's probe server range 5620 to 5639).
Other agents edit `foldPair`, `lookForm` and the corner code in `src/render/gpu_field/` (K1646) and the
crossing shadow under markers (K1713): keep your diff narrow and say which functions you changed.

**Keep your context small:** never print a tool's whole output: long output to a file, read at most 40 lines
of it; `npm test` and `npm run build` output to a file, read the last 15 lines; Get-Content ranges of at most
60 lines; never read a json, a log or a capture whole; view composited sheets, one image at a time. Read code
ONLY through the shell; the Read tool only on the exact file just before an Edit, and for images.

Real-time Chrome only (never `--virtual-time-budget`); under gf wait for `__knotGf.stats.passes > 0`; every
timing and pixel-exact capture under the perf lock (`scripts/perf_lock.ps1`; never delete another owner's
lock; wait inside one blocking command; a phone sitting holds it for long stretches tonight); refuse a busy
port and check the listener is your build; throwaway Chrome profiles only (never
`$env:TEMP\k1482s27live-profile-20548`); kill your servers and Chromes and delete your preview build
directories under `$env:TEMP` before you stop. **Never force-remove a git worktree or recursively delete a
folder that holds a `node_modules` junction.** Commit WIP at every milestone, the first within 30 minutes,
and after any compaction, with notes in `.claude/probes/K1139/flip/notes.md` (`git add -f` for probe tools,
never their outputs). Never push, never bare `git stash`, never edit LEDGER.md, never touch the phone.
Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief, your notes and `git log`. On stopping: commit WIP, append `## Handoff` here, commit, and report:
verdict first (ready to show Levi, yes or no), cause (observed apart from inferred), the change, what you saw
on the strips with their paths, what is left; then `Ledger items` and the handle fields.

## Handoff (2026-12-06 23:16, claude session session_01SUPGULDxvE5gKXozfaFaFG, stopped at the 2 h cap)

Branch k1139-flip (worktree .claude/worktrees/k1139-flip), not pushed. Fix c24b535ee; numbers and tools after it;
notes and every number in `.claude/probes/K1139/flip/notes.md`.

- Cause (observed, step 1): a flipped row's new distance dG + dot (13.93 at x4flip) is past reach 8, so reachWin cut
  the new row whole, and the ghost shared that cut: XF rows read 0 from the tap to ~500 ms in both renderers.
- Change: mapped XF|GHOST rows carry the old distance (gc + ga dG, `ghostMap` in pulse_match, MAP/MAP_NEG flags,
  PULSE_MAP) and draw (1 - f) old + f new, each with its own reach and end windows (kPulseXF / lkXF), in today's
  shader, its CPU mirror and gf (slot-15 packing in gf_look). K320 budgets moved (SECTION_FRAG, SECTION_EXPLORE,
  STRIP); no golden re-frozen.
- Step 2 bar (CPU mirror): choice:1, choice:2 and fork3's strip move (3 XF rows) hold every class; x4flip holds
  far, but near (min .192 vs before .322 / after .227) and so region fail: the near-junction FLOOR glow follows the
  dot, by the light-on design, and the new-only light dips the same way. Option (a), a static floor crossfade on XF
  rows, would close it but lights the new head's floor before the dot arrives: a look for Levi, not built.
- Step 3: rt equal on both renderers; stills 0 px but A_4 gf (2462 px, 1 level, dark thread pixels, same hash);
  x4flip strips60 both renderers viewed (branch keeps glints, no flash); x4 strips within master-vs-master spread;
  perf level (rest gpuGf 3.18 vs 3.18-3.19 ms); npm test 3315 passed, build green on c142a932e (later commits
  touch probes only).
- Next: show Levi x4flip's sheets and ask option (a); then explain A_4 gf's 1-level still diff (shader rounding,
  untested) before merging. K1710's ghost ridge fade not started.
