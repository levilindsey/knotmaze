# Ledger done

Done items moved out of `LEDGER.md` by the ledger diet (K353, from
2026-10-15), verbatim, under their ID: every entry resolved before
2026-10-12 or undated, and the full text of the newer ones, which the
ledger keeps as a one-line entry. New entries go at the bottom.

## K257 (Done 2026-10-14)

- **K257** · K76 section 10's questions: Levi took every
  recommendation (2026-10-14 about 23:55); K76 2c builds them.

## K286 (Done 2026-10-14)

- **K286** · K268's draw order in a fading crossing: kept as built
  (Levi took the recommendation, 2026-10-14 about 23:55).

## K288 (Done 2026-10-14)

- **K288** · K279's pluck picks: glint is the default ripple (`prp`),
  the rest stays as built, and the wave keeps bending the markers, trail
  and fog (Levi, 2026-10-14 about 23:55). K279 stage 2 builds them.

## K329 (Done 2026-10-14)

- **K329** · The arrow keys at a 4-way junction (Levi, 2026-10-14
  about 22:15). Cause: K120's `keyMap` settled a tied key only by giving
  it a run no clear key had claimed, so at an X whose four arms all sit
  near diagonals every key tied (1 of 45 junctions in Levi's maze; K7 not
  involved). Now each run gets at most one key: at an X each key takes
  the diagonal arm clockwise of it, elsewhere the assignment minimizes
  the worst key's error, and differences under KEY_TIE are ignored so it
  doesn't flicker. Calls for Levi (reversible): clockwise, the 80 ms
  chord window, and a lone press waiting only when a chord would pick
  another run. `src/ui/key_moves.ts`, `src/main.ts`; lore: TIE CYCLES,
  CHORDS AND THE MOVE WAIT in `gameplay-moves.md`; probes
  `.claude/probes/K329/`. Leftovers: K348-K350. Done in 97f2840..2014dd0 (2026-10-14
  23:38).

## K333 (Done 2026-10-14)

- **K333** · Diagonal chords (Levi, 2026-10-14 about 22:20): two
  adjacent keys within 80 ms pick from the four diagonals, a held chord
  holds, opposite keys never chord, and the move pad chords the same
  way. Built with K329. Done in 97f2840..2014dd0 (2026-10-14 23:38).

## K334 (Done 2026-10-14)

- **K334** · No snap on a second press (Levi, 2026-10-14 about 22:20
  and 22:50): a key, pad press, tap or click during a move waits
  (`MoveWait`: the latest wins, the hover shows its pick) and is taken on
  the arrival frame, and a held arrow chains at the next junction with no
  gap. The real-time chase keeps its own queue;
  `__knotKeyMoves().setTapsWait(false)` restores the snap for A/Bs.
  Built with K329. Done in 97f2840..2014dd0 (2026-10-14 23:38).

## K335 (Done 2026-10-14)

- **K335** · The confetti rain's top edge (Levi, 2026-10-14 about
  22:22): the rain's releases taper over 2.2 s (rate
  (m+1)/W·(1-t/W)^m, m = 4), so the opening wave keeps its weight and
  the rain runs out with no hard stop, and a later piece starts up to
  0.12 screen heights higher, so the wave's top thins out raggedly
  instead of ending in a line. Counts, the spray and the sim's per-frame
  cost are unchanged; knot mode animates 0.3-0.6 s longer after a finish
  (median; 0.9 s at most), by design. `src/render/confetti_model.ts`;
  lore: "The rain's taper (K335)" in `render-confetti.md`; sheets in
  `.claude/probes/K335/sheet/`. K336 and K337 stay deferred. Done in
  a7eb4a5..38b81d5 (2026-10-14 23:32).

## K325 (Done 2026-10-14)

- **K325** · The snoring cat on the panel's credit link (Levi,
  2026-10-14 about 22:05): the snore (Levi's own recording, 22:50: "It's
  a recording I made.", from hopnbop's `single_cat_snore.wav` as a
  64 kbps mono MP3, 7.8 KB) plays on hover and on touch-down, and a touch
  holds the link open briefly so it can play (desktop Chrome needs no
  delay). `src/audio/snore_sfx.ts`, `src/ui/snore_link.ts`; lore: THE
  SNORING CAT LINK in `gameplay-audio.md`. Leftovers: K342, K343. Done
  in 3adc864..e02bcc7 (2026-10-14 22:53).

## K298 (Done 2026-10-14)

- **K298** · The hover glow, its own stage (Levi, 2026-10-14 about 19:13
  and 20:25): `hoverGlowLength` (`hgl`, codec 131, default 3, master's
  effective length, so no default frame moved), `hoverGlowFade` (`hgf`,
  132, 0.2 instead of `RIM_END_FADE` 0.75), the thickness (`hgw`)
  relabeled, the glow also on a hovered choice, and mouse pick margins in
  screen px: `pickMargin` (`pkm`, 133, 4 CSS px past the drawn edge;
  master's 0.7 world was about 9.6 px) and `pickChoiceRatio` (`pkr`, 134,
  1.5). Touch keeps today's margins (K331). Same-state A/B: only the
  hovered choice and the end fade moved; GPU time within noise. Left
  over: K327 (labels), K328 (the rows at strength 0), K330 and K331.
  `docs/design/K298_hover_glow.md` ("Stage 1 handoff"). Done in
  55c7a16..526b16b (2026-10-14 22:20).

## K317 (Done 2026-10-14)

- **K317** · More confetti by default (Levi, 2026-10-14 21:37: "We should
  show more confetti by default, both from the top, but especially from
  the finish marker."): the rain per amount 140 -> 280 and the finish's
  spray 40 -> 160; reduced motion keeps its 16 pieces. The phone's frame
  rate at the finish rides K156's next pass. Done in 46d9cf4 (2026-10-14
  21:53).

## K253 (Done 2026-10-14)

- **K253** · K193's portrait A/A floor, taken on a quiet phone (Levi lent
  it at about 20:33: "The phone will be untouched for 40 minutes"):
  `aa4`, master f3ab684 against itself, 20:37-21:02, 3 reps, no trip, 36
  of 36 samples at the emulated 411x753 @2.625. Installed as
  `scripts/phone_pass/noise.json` by `scripts/phone_pass/install_floor.mjs`;
  the landscape floor is kept as `noise.landscape.json`. The phone warmed
  from 29.4 to 40.0 C (skin), so the load floors are mostly heat;
  fabric@13 sat on the finish (K300). Lore: `probes-phone.md` ("THE
  PORTRAIT FLOOR"); evidence `.claude/probes/K253/aa4/`. Done in 54ef27a
  (2026-10-14 21:24).

## K193 (Done 2026-10-14)

- **K193** · The phone pass's orientation (Levi, 2026-10-14 about 11:10,
  email 4.1: "b seems best"): the pass emulates a 411x753 portrait
  viewport over CDP and leaves the phone as it sits. Stage 1 merged in
  d0bbfad..7b17da5 (14:10): `-Viewport portrait|native`, the proof
  (`scripts/phone_pass/emulation.mjs`) and viewport-clipped screenshots,
  which fixed K195's strip. Its A/A tripped on a touch twice (13:59,
  19:37); K253 took the portrait floor. Left over: K300 and K254-K256.
  `docs/design/K193.md` ("Stage 1 handoff"). Done in 54ef27a (2026-10-14
  21:24).

## K302 (Done 2026-10-14)

- **K302** · K7's 11 calls (`docs/design/K7_worker.md`, "Design
  handoff", "Levi's calls"; recommended yes on each; asked at 20:15): (1)
  the worker becomes the default after the phone pass, with `phw=0` and
  an automatic fallback; (2) no SharedArrayBuffer and no COOP/COEP; (3)
  no pointer-led grab at first (the grab trails by about 40-50 ms); (4)
  the hidden pre-settle and the trefoil move into the worker; (5) physics
  pauses while main is frozen (the daily sleeps at about 12 s, not 7-8);
  (6) FYI: dense stays render-bound at about 30 fps, so a priority call on
  K8; (7) the phone pass gates the default; (8) K8/K9's warm-up next,
  beside stage 2, starting with a trace; (9) `phw` as a daily-exempt link
  param; (10) five stages instead of four; (11) FYI: 0.76x real time at
  gs 18. Answers, 2026-10-14: (8) at about 20:43, "Let's prioritize this
  too." (K307); yes to (1), (2), (4), (7), (8) and (9) at 20:58-21:05;
  "What?" to (3), (5), (10) and (11), explained at 21:08 with (2), then
  "All these recommendations sound good" at about 21:18. (6)'s "Yes." is
  read as noted, so K8 keeps its place. Levi's question on multithreaded
  WASM was answered at about 21:20 (K316), and (4) led to K313. Closed
  2026-10-14 21:18: all yes.

## K299 (Done 2026-10-14)

- **K299** · The choice pulses and the trail misdrawn at one junction
  (Levi, 2026-10-14 about 19:15, on `?qoietk.KSIeBoGlf4-`). Cause:
  `kArcOfCtrl` wrapped a closed chain's ctrl through a float division
  that the GPU rounds (ANGLE D3D11 gave `floor(k*n/n)` = k-1 in 3275 of
  16384 pairs, n = 28 among them), so ctrl 28 at a chain's seam read the
  next chain's header as its arc; the float64 mirror divides exactly.
  Fixed with integer-corrected laps (`kLapOf`, `kWrap`) in
  `paint_glsl.ts`, `paint_math.ts`, `arm_strip.ts` and
  `ribbon_renderer.ts`, guarded by `test/render/paint_ring_lap.test.ts`
  (a source scan with a `ROUNDED_QUOTIENTS` allowlist). Named change: a
  full-lap run's choice pulse now draws (such runs are in 49 of dailies
  1-300). Levi's link's A/B went from 6967 px off to 42 (all at 1/255).
  Done in e452556..34031a4 (merged 2026-10-14 20:45). Lore:
  `render-paint.md` ("RING LAPS"); sheets `.claude/probes/K299/sheet/`;
  `docs/design/K299_choice_pulse_bug.md` ("Stage 1 handoff").

## K264 (Done 2026-10-14)

- **K264** · The hover rim's width becomes a slider (Levi, 2026-10-14
  about 15:46, verbatim: "Rim width,0.4 is good, make it a slider., and
  personal setting."; read as a width slider, `hoverGlow` staying 0.4,
  both personal). Done in 80042d9..169835a (2026-10-14, K111 stage 4):
  `hoverGlowWidth` (`hgw`, codec v5 index 130, daily-exempt), default
  0.85, range 0.3-1 in steps of 0.05, the "Hover glow width" row under
  "Hover glow". `docs/design/K111.md` ("Stage 4 handoff"). Levi's 19:13
  follow-up (its own length, a shorter end fade, thickness, the glow on
  choices, a pick margin) is K298.

## K273 (Done 2026-10-14)

- **K273** · What a minotaur catch resets (Levi, 2026-10-14 about
  15:46, verbatim: "We should also have a toggle to conditionally reset
  the level/Minotaur/fog when dying to the Minotaur."). Done in
  40f74d1..dea013f (2026-10-14), on both clocks: `minoRestart` (`mrs`,
  off) restarts the level on a catch (the path, fog, fuse and clock; the
  tallies carry over), `minoLair` (`mlr`, on) off leaves the minotaur
  where it caught you, and `minoRefog` stays the fog's toggle (minoLair
  and minoRefog hide while minoRestart is on). `docs/design/K80_turns.md`
  ("Stage 2 handoff").

## K272 (Done 2026-10-14)

- **K272** · The turn minotaur's sliders at 0: roam 0 stood still while
  roaming, and territory 0 was a random walk (K80 turns stage 1). Done in
  40f74d1..dea013f (2026-10-14): both start at 1 (`MINO_RUNS_MIN`,
  `src/ui/url_state.ts`) in the panel, the codec reader and the
  key=value readers. Roam 0 as a sentry is K296.

## K283 (Done 2026-10-14)

- **K283** · The real game's end banners after K274, from a live solve.
  Done in K80 turns stage 2 (40f74d1..dea013f, 2026-10-14): its copy of
  `probe_stars.mjs` passed every run in a headed, hardware-GPU Chrome
  with real taps (checks by run: design 16, design at 411x753 touch 16,
  daily 32, caught 18, realtime 17, turnmino 21, turnmino with `&mrs=1`
  21; no page errors). `.claude/probes/K80/turns2/banner/`; the original
  probe's two stale checks are K295.

## K274 (Done 2026-10-14)

- **K274** · Explain each stat behind the win banner's info button (Levi,
  2026-10-14 about 16:01). Done in 63a72c6..1c42943 (2026-10-14): a `STATS`
  table in `src/game/maze_stats.ts` (one plain line per row id; a test
  fails on a row without its line or a line without its row), the end
  banners' "What the numbers mean" list (the Burnt banner and an unrated
  win get the info button too) and the daily stats view's legend. Its
  lines are in `docs/design/K274_K277.md` ("Stage 1 handoff") for Levi's
  review. Follow-ups: K282, K283.

## K277 (Done 2026-10-14)

- **K277** · Credit the research and techniques on the credits page
  (Levi, 2026-10-14 about 16:07). Done in 63a72c6..1c42943 (2026-10-14): eleven
  `RESEARCH` entries in `notices/credits.ts`, shown in the page's
  "Research and techniques" section, each with its citation, its use and
  the files that carry its mark (tested), worded as use, never as
  endorsement. Follow-ups: K284, K285.

## K275 (Done 2026-10-14)

- **K275** · Junction joints and dead-end caps fade with their thread
  under thread reveal (K76). Levi, 2026-10-14 about 16:50: "Yes" to the
  recommendation (fade, so a cap and K268's shaped cut read one
  coverage, section 10's premultiplied strip alpha; not 2b's pop at vis
  0.98). K268 stage 2 and K76 stage 2c build it. `docs/design/K76.md`
  ("Stage 2b handoff", "For stage 2c").

## K237 (Done 2026-10-14)

- **K237** · The hover rim's strength: Levi, 2026-10-14 about 15:46:
  "0.4 is good ... and personal setting." `hoverGlow` stays 0.4 and
  daily-exempt (K57), as built in 3de7cdb.

## K269 (Done 2026-10-14)

- **K269** · The turn hunter's catch rates on today's mazes (K80 turns
  stage 1: 14% of dailies for an attentive explorer, 32% at 80%, against
  the research's 1% and 13%). Levi, 2026-10-14 about 15:34: "Retune."
  Done in 40f74d1..dea013f (2026-10-14): sight 4 -> 2 and accuracy 0.9 ->
  0.3 take the hunter from 18% / 36% on today's H1 mazes to 1.0% / 13.1%
  (64 reps). The stalker and the treelike and dead-end sets paid for it:
  K294.

## K248 (Done 2026-10-14)

- **K248** · Levi's highlight pick (2026-10-14 about 13:28): the choices
  keep the pulses and a hovered choice keeps today's look;
  `highlightMode` and its glow, rims and contrast modes went (codec
  index 108 `hm` removed, CODEC_VERSION 5); a hover away from the
  choices gets K145's rim reshaped, brightest at the thread's edge and
  fading toward its center (`RIM_EDGE` 0.85), with K236's (c) short-run
  fade and (d) view 5. Done in d199033..3de7cdb (2026-10-14 14:58, K111
  stage 3; 835 tests, same-state A/B 0 px, census max 0.61/255, no GPU
  cost). Its calls are K264 (width), K265 (High contrast) and K237
  (strength). Lore `render-paint.md` (HOVER GLOW); brief
  `docs/design/K111.md` ("Stage 3 handoff"); evidence
  `.claude/probes/K111/stage3/`; the worktree
  `.claude/worktrees/agent-a39facd348b84a113` is kept.

## K249 (Done 2026-10-14)

- **K249** · K111's rims and contrast modes stopped hard at junction
  webs and fans. Dropped 2026-10-14: the modes were removed in d199033
  (K111 stage 3), and the rim stays inside its run by design (K248).

## K250 (Done 2026-10-14)

- **K250** · An idle-render skip for the steady highlight modes.
  Dropped 2026-10-14: the modes were removed in d199033 (K111 stage 3).

## K198 (Done 2026-10-14)

- **K198** · The fit camera's pan and the off-screen indicators, decided
  (Levi, 2026-10-14 about 07:53, on K148 + K149's calls): "camera: I
  just want to be able to pan such that the right edge of the maze is
  shown to the left of the left edge of the panel. Flash: not sure what
  you're describing. Markers should have settings, and I guess we should
  prevent the excess pan." The coordinator's reading, emailed to Levi
  2026-10-14 to correct: (1) the pan clamp (K149, `src/ui/view_clamp.ts`)
  lets the maze's right edge reach the open panel's left edge (on the
  phone the panel covers x 81-401 of 411), in place of 0.3 of the screen
  on every side, and allows no more; with the panel closed the pan stops
  at the maze's edges, as before 10-13; (3) the edge indicators (finish,
  head, minotaur) get panel settings: show/hide, a size or both is email
  call 6.1 (K98 plans marker sizes); (2) the head indicator's flash in
  follow mode, a short delay or not, is call 6.2. Parts (2) and (3)
  touch main.ts, offscreen_indicators.ts, head_indicator.ts and
  tweakpane_panel.ts (stage 2 runs beside K111 stage 2 and K174, in
  other panel folders). Records:
  `docs/design/K148_K149.md` ("Stage 1 handoff"), `gameplay-indicators.md`
  THE HEAD and `gameplay-camera.md` FIT CAMERA PAN RANGE. Since K98
  (merged 2026-10-14) `markerSize` sizes the in-game markers; the edge
  indicators keep their own sizes until part (3).
  - stage 1 MERGED in 6d3774a..2f5c3fb (2026-10-14 09:31): the pan range
    (`src/ui/view_clamp.ts`: `panRange`, `clampFitView`,
    `easeIntoRange`; 16 tests). With the panel open, the maze's right
    edge (its threads, or a shown start, head or exit disc) may reach
    10 px left of the panel's left edge and no further; closing the
    panel, a resize or fit drift eases back in at 0.15 a frame and never
    snaps. Checked at 1000x800, 800x700, 1400x900 and 411x753. Lore
    `gameplay-camera.md` (FIT CAMERA PAN RANGE); handoff
    `docs/design/K198.md`; probes `.claude/probes/K198/`; follow-ups
    K221-K224.
  - parts (2) and (3), decided (Levi, 2026-10-14 about 11:10, email 6):
    6.1 "both": each edge indicator (finish, head, minotaur) gets a
    show/hide switch and a size; 6.2 "yes": the head's disc shows only
    once the head has been off screen for a moment. Added in the same
    reply: "The panel limit should tween as the panel is toggled.
    Similarly, I want displaced off-screen indicators to also have their
    panel-offset positions tween as needed." (Stage 1 already eases the
    view back into range at 0.15 a frame when the panel closes; whether
    the range itself follows the panel's slide is for the brief to
    check.) The reading of part (1) stands: Levi corrected nothing.
  - stage 2 brief: `docs/design/K198.md` ("Stage 2", fa656e3): a
    show/hide switch for the head and minotaur indicators beside the
    finish's, one size slider for all three, the head's delay, and
    time-based tweens for the panel limit and the displaced indicators.
  - Done in cf7010f..36f9ea7 (2026-10-14 14:03): stage 2. The panel's edge
    of the pan range tweens over 0.25 s (`PANEL_TWEEN_S`, smoothstep;
    `stepRange` eases against last frame's openness and clamps to this
    frame's, so a view at the limit rides the panel's edge), and a
    displaced edge indicator slides along the screen's perimeter to its
    panel-offset place; the Tweakpane panel itself still snaps. New Maze
    rows: `headIndicator`, `minotaurIndicator` (real time only) and
    `indicatorSize` (0.6-1.8, one size for all three discs; K98's
    `markerSize` stays separate). The head's disc shows after 0.45 s
    off screen (`HEAD_SHOW_DELAY_S`; showing only, hiding is
    immediate; the finish and minotaur discs have no delay). Reduced
    motion jumps instead of tweening. A switched-off indicator is not
    drawn and takes no taps. Closing at the limit: 35 frames / 1042 ms
    before, 9 / 238 ms after; 806 tests passed at the merge (797 on the
    branch). The disc's slide across
    the open panel is K251, the residuals K252. Lore
    `gameplay-indicators.md`, `gameplay-camera.md`; handoff
    `docs/design/K198.md` ("Stage 2 handoff"); sheet and probes
    `.claude/probes/K198/stage2/` (`out/contact_sheet.png`; stage 1's
    `pan.mjs` closing check is superseded by stage 2's glide check).

## K111 (Done 2026-10-14)

- **K111** · Accessibility (Levi, 2026-10-13). Reduced motion also
  stills the flow undulation, but not the intros or the pulses next to
  the player. Those pulses get a dropdown of alternative highlight modes,
  which also serves high contrast. An Accessibility group near the top of
  the panel holds "High contrast" and "Reduced motion" master checkboxes
  that override every relevant setting (today's Motion setting is
  `src/ui/motion.ts`, K79). Brief `docs/design/K111.md` (37cc4b0): stage
  1 is the group, reduced motion and high contrast as far as today's
  settings reach (merged 2026-10-14 11:58, 698aba5..1da3cbc:
  `src/ui/accessibility.ts`, the Accessibility folder first in the
  panel; lore `gameplay-motion.md` ACCESSIBILITY GROUP and
  `gameplay-panel.md` ACCESSIBILITY FOLDER; Levi's review is K238).
  Stage 2, the highlight modes, ran 12:02-12:52 (brief 5df62e6).
  - Done in ce66042..a2b2f1a (2026-10-14 13:03): stage 2, the highlight
    modes. `highlightMode` (`hm`, codec index 108) is a dropdown of
    pulses (today's look), glow (0.75, a steady whitening of the
    thread's color), rims (a white edge band) and contrast (pure white
    with a black center line), set in `handRendererLook()`. Undo now
    applies `hoverGlow` live (`LIVE_EFFECTS.onTrailChange`, a K236 gap;
    test in `test/ui/undo_stack.test.ts`). 779 tests pass. Which modes
    stay is K248, the junction-web edges K249, the idle-render idea
    K250; stage 1's calls are K238. Lore `render-paint.md` (HIGHLIGHT
    MODES) and `gameplay-links.md` (HIGHLIGHT MODE PARAM); sheets
    `.claude/probes/K111/stage2/out/sheets/`; brief `docs/design/K111.md`
    ("Stage 2 handoff").

## K174 (Done 2026-10-14)

- **K174** · K80 stage 1's calls, decided (Levi, 2026-10-14 about
  11:10, email 2.x; play: https://levi.dev/knotmaze/?7&clk=realtime):
  2.1 the chase pace stays 0.7 of the player's, "let's try 0.7, but this
  should be a slider"; 2.2 detection stays 15 (the coordinator's reading
  of "fine, slider"); 2.3 the minotaur shows through fog always, as
  built (the reading of "fine, drop-down"); 2.4 a catch re-fogs the
  explored maze, "yes, but checkbox toggle control"; 2.5 the caught row
  stays visible with the stat rows off, "yes" (as built); 2.6 the
  minotaur roams toward the player (K179's bias), "roam toward, but
  again, add a control to toggle". The pace and detection sliders and
  the fog dropdown exist (the Minotaur folder). The work: the paces as
  fractions of `playerPace` (hunt 0.7, wander 0.5), a re-fog-on-catch
  checkbox (on) and a roam-toward checkbox (on) tuned on the K80 sim,
  plus K177's open checks. Brief `docs/design/K174.md` (824e090).
  - Done in 52a4e53..f258161 (2026-10-14 12:53): the paces are
    fractions of `playerPace` (`mwp` wander 0.5, `mhp` hunt 0.7; panel
    sliders 0-2, "(x your pace)"); `minoToward` (`mtw`, on) roams toward
    the player (roamPull 0.5 and a "nearer" roam pick); `minoRefog`
    (`mrf`, on) re-fogs the explored maze on a catch (`respawn(refog)`,
    a `refogs` counter). Codec indices 106-107. On the K80 sim, games
    where the minotaur meets the player rose from 56% to 63% and catches
    from 1.32 to 1.68 a game; 74% of games end with 0-2 catches. Three
    of K177's four checks passed (K177 keeps the phone one). roamPull's
    strength is K245, the residuals K246, the ideas K247. Lore
    `gameplay-minotaur.md` (THE MINOTAUR'S CONTROLS); brief
    `docs/design/K174.md` ("Stage 1 handoff").

## K235 (Done 2026-10-14)

- **K235** · Taps inside junction cores make no sound (Levi, 2026-10-14
  about 11:10, on K194's 5.2: "Probably shouldn't.").
  - Done in f0268b2..8960c18 (2026-10-14 12:44): `tapLobes()`
    (`pluck_model.ts`) finds the tapped lobe; a core tap (its vibrating
    span under `LOBE_MIN_LEN`) draws nothing and `tapPluck` returns
    before the synth. Real mouse and touch taps, master vs branch: every
    core tap is silent (21 of 1124 fabric taps, 51 of 2336 dense, at
    1400x900 and 411x753) and every thread tap sounds once. Auto plucks
    and a drag's release are unchanged (K244). Lore `render-pluck.md`;
    brief `docs/design/K235_K239.md` ("Stage 1 handoff").

## K239 (Done 2026-10-14)

- **K239** · A fresh static page drew its first frame before the
  renderer had its fade and flow (about 28k px off a refreshed frame;
  found by K111 stage 1).
  - Done in f0268b2..8960c18 (2026-10-14 12:44): `handRendererLook()`
    (main.ts) hands the renderer every look param `update()` reads
    (fade, flow, cusp radius, the pulse and glow params, the FX style)
    before every `renderer.update()`. Static first frames now match a
    refreshed frame (0 px in five cases, from 18-31k px); physics-on
    pages are unchanged (0 px, six cases). Lore `gameplay-motion.md`
    (the rule for new renderer fields). A paused page with the instant
    intro is K243.

## K191 (Done 2026-10-14)

- **K191** · K169's two calls, decided (Levi, 2026-10-14 about 11:10,
  email 3.x): 3.1 "fade out": a web that stops being full fades its gold
  out over the same 0.25 s instead of losing it at once; 3.2 "yes":
  reduced Motion keeps the fade (as built).
  - Done in 07bb21b..72faa82 (2026-10-14 12:04): `web_fade.ts` keeps a
    ramp per junction (fade-out levels 1 / 0.53 / 0 at 0 / 0.12 / 0.25
    s; a reversal continues from the current level and takes the full
    0.25 s); no shader or mirror change; frames from 0.25 s on match
    stage 1 (0 px). A web that leaves the routes too (a reset) still
    drops at once (K241). Lore `render-web-fade.md`; brief
    `docs/design/K154_K169.md` ("Stage 2 handoff").

## K145 (Done 2026-10-14)

- **K145** · A subtle hover glow on runs that aren't choices (Levi,
  2026-10-13 about 16:00 and 16:12, verbatim in
  `docs/design/levi_notes_2026-10-13.md`): in the maze, hovering any run
  that isn't a choice at the player's junction (the choices keep their
  stronger hover) lights a glow along both edges of the thread, inside
  its bounds, fading quickly toward the center line and fading out with
  distance from the hover point and toward the run's junctions; the
  reach can borrow the choices' length param (`pulseReach`, which K93
  makes the hover's reach). A touch press shows it too, until the finger
  lifts (the tap-pluck still fires on release) or the press becomes a
  tug or a pan. For the brief: the pointer move in `src/main.ts` asks
  `fabric.edgeAt`, which picks only choosable runs, `setHover` tracks
  one run, and a touch press on a thread sets `pendingPluck` with no
  hover at all; the glow is a new G2 paint term plus its `paint_math`
  mirror (the hovered run and the hover point's arc position), measured
  along the thread like the pulses; a strength param (0 = off), proposed
  daily-exempt (K57). Stage 2 of `docs/design/K93_K145.md` (K93's stage 1
  merged in c2eefd5).
  - Done in d0503b9..c795b42 (2026-10-14 11:55): `hoverGlow` (`hg`,
    codec index 105, default 0.4, daily-exempt), a G2 rim term with its
    `paint_math` mirror (the GPU within 0.6/255 of it); with no hover, or
    at strength 0, frames equal master's; GPU +0.04-0.05 ms. Lore
    `render-paint.md` HOVER GLOW; handoff `docs/design/K93_K145.md`
    ("Stage 2 handoff (resumed)"); sheets `.claude/probes/K145/sheet2/`.
    The WIP commit's message says codec index 104; the code holds 105.
    Residuals: K236. The default and the exemption: K237.

## K219 (Done 2026-10-14)

- **K219** · Since K93 the choice hover stops at `pulseReach` in every
  path mode, and at reach 0.5 it lights very little: does it need a
  floor? Asked 2026-10-14 about 09:33 with
  `.claude/probes/K93/K93_hover_sheet.png`.
  - Answered 2026-10-14 about 10:57, in session: "Hover should honor the
    slider." No floor and nothing to change: since K93 the hover stops at
    `pulseReach` in every path mode. (Emailed at 10:11 as 8.1, just
    before.)

## K92 (Done 2026-10-14)

- **K92** · Undo and redo for design changes (Levi, 2026-10-13). Two
  buttons beside the panel's open/close button, shown only while the
  panel is open, each enabled only when it can act; the mode badge moves
  to a row below them. An undo stack of design changes, including the
  "Free play" badge's tap (today it replaces the link, so an unshared
  design is lost). Levi's call (2) stands: under fog, a tap on the finish
  indicator only shows a toast. Files: `src/ui/tweakpane_panel.ts`,
  `src/main.ts`, `src/ui/mode_badge.ts`, `src/ui/url_state.ts`;
  `.claude/rules/gameplay-badge.md` (MODE BADGE). Brief
  `docs/design/K92.md` (one stage), plus K224 (the move pad over the open panel).
  - K80 (113ae4d): real time has no move undo (`undoAllowed(clock)`); if K92's buttons ever reach maze moves, they consult it.
  - Done in 4e61570..525819d (2026-10-14 10:08), with K224: a 100-step in-memory
    history (`src/ui/undo_stack.ts`), the buttons on the hamburger's row
    (`src/ui/undo_buttons.ts`), the badge on its own row below them, and
    the move pad hidden while the panel is open. Lore:
    `gameplay-panel.md`, `gameplay-badge.md`, `gameplay-moves.md`;
    handoff `docs/design/K92.md`; probe `.claude/probes/K92/undo.mjs`
    (desktop 27/27, daily 7/7, phone emulation 9/9). The panel's lower
    top is K229.

## K224 (Done 2026-10-14)

- **K224** · On the phone (411x753) the K120 move pad drew over the open
  panel. K92 hides the pad while the panel is open (the keyboard still
  moves the player). Done in 4e61570..525819d (2026-10-14 10:08).

## K98 (Done 2026-10-14)

- **K98** · Marker sizes and two new glyphs (Levi, 2026-10-13). A
  `markerSize` slider (`mks`, codec index 104, daily-exempt): the black
  disc's diameter in thread widths, 0.25-3, default 1.08 (the pre-K83
  head dot), with every in-game marker at that size, the minotaur too
  (K80's 1.15x and its floor are gone). Colored dots are back at the
  start and finish (radius max(0.95 tw, r + 0.41 tw)); a horns glyph for
  the minotaur, and a spider glyph with no mesh yet (K226). Lore:
  `render-markers.md`; handoff: `docs/design/K98.md`; sheet:
  `.claude/probes/K98/sheet_k98.png`. Done in f036998..c9df8c9
  (2026-10-14 10:03); the default size is K225.

## K93 (Done 2026-10-14)

- **K93** · Trail fade and hover reach (Levi, 2026-10-13: "Trail fade,
  yes; Hover vs pulseReach, hover should stop at pulseReach (and
  fade-out toward the end, same as pulseReach)"). The trail piece that
  holds the fade start splits in two (`src/render/trail_paint.ts`,
  `buildTrail`): solid gold out to the fade start, then the fade. The
  choice hover stops at `pulseReach` and fades over its end in every
  path mode (kPulseV's `kReachWin`, mirrored in `paint_math.ts`).
  Handoff `docs/design/K93_K145.md` ("Stage 1 handoff"); probes and the
  sheets sent to Levi in `.claude/probes/K93/`; follow-ups K217-K220;
  stage 2 is K145. Done in 2577ae2..c2eefd5 (2026-10-14).

## K173 (Done 2026-10-14)

- **K173** · Split the `.claude/rules/` lore by topic (Levi, 2026-10-14
  about 07:53: "Splitting the rules files seems worthwhile."). 32 new
  topic files with narrow `paths:` lists; the area files keep the general
  lore. Passages moved verbatim by a re-runnable script
  (`scripts/split_rules.mjs`), indexed in `docs/lore_index.md`. Lore
  attached per read: median 37.3 KB before, 5.8 after. Brief and handoff
  `docs/design/K173.md`, probes `.claude/probes/K173/`; follow-ups K214
  and K216, idea K215. Done in 484ecd6..0f9c8fe (2026-10-14).

## K132 (Done 2026-10-14)

- **K132** · Drop link and daily back-compat (Levi, 2026-10-13; CLAUDE.md
  "Pre-launch: no back-compat"). One live codec table (`CODEC_PARAMS`,
  still version 4, defaults from `PARAM_DEFAULTS`): an all-default design
  writes `?<seed>`, a token of another version reads as its seed at
  today's defaults with one warning, `?daily=<n>.<x>` opens day n, and a
  daily is today's defaults on the day's seed (`DAILY_DEF` 2). Removed:
  CODEC_V1-V4, the delta blobs, `LEGACY_BASE`, `mc` / `trm` and
  DAILY_V1. Every short key still works after a token, pinned with the
  links sent to Levi (`?7.J` now rewrites to `?7`). No pin moved: DAILY_V1
  differed from today's defaults only in trailLength (render-only). Brief
  and handoff `docs/design/K132.md`, probes `.claude/probes/K132/`;
  follow-ups K210-K212. Done in cf5bcde (2026-10-14).

## K100 (Done 2026-10-14)

- **K100** · The fog of war resets on a restart only (Levi, 2026-10-13).
  The controller counts restarts and the renderer clears the stamps when
  the count moves; walking back, a daily's Reset path and a K80 catch
  keep the fog (a catch used to clear it, against the K80 lore). A
  restore re-explores every tap in travel direction, as live play does
  (exact on a static daily; IoU 0.977 with physics). After a backtrack
  the fog-fit camera keeps framing the explored area. Brief and handoff
  `docs/design/K100.md`, probes `.claude/probes/K100/`; follow-ups
  K206-K209. Done in 354fadc (2026-10-14).

## K61 (Done 2026-10-14)

- **K61** · `encodeDelta` (the old `?daily=N.<delta>` writer), used only
  by tests. Done in cf5bcde (2026-10-14): K132 removed it and the delta
  reader.

## K203 (Done 2026-10-14)

- **K203** · K120's calls (`docs/design/K120.md`): the move pad on by
  default on coarse pointers, bottom right at 132 px, the 15 deg tie rule
  and the 200 ms hold, confirmed by Levi ("ok", 2026-10-14 about 07:53).
  Nothing to change (K120 merged in 47d9223).

## K200 (Done 2026-10-14)

- **K200** · K146 + K151's calls (`docs/design/K146_K151.md`): (1) free
  play's X always shows, on the desktop too; (2) the practice banner and
  share text, the daily badge's tap, the labels' daily numbers,
  History's rows and v2's late results, confirmed by Levi ("ok",
  2026-10-14 about 07:53). Done in 35bf7e1 (2026-10-14).
(items move here with the commit that resolved them)

## K120 (Done 2026-10-14)

- **K120** · Faster, smoother input (Levi, 2026-10-13): hold an arrow
  key to keep advancing, taking the branch that matches the key at each
  junction, and a quick control on phones.
  - Done in 26a2319..47d9223 (2026-10-14): arrow keys and WASD move by
    direction (`src/ui/key_moves.ts`: a key matches a run within 70 deg,
    runs within 15 deg of each other tie, a hold goes on 200 ms after each
    arrival; thresholds from a census of 4259 junctions) and the move pad
    (`src/ui/move_pad.ts`: bottom right, 132 px, on for coarse pointers,
    a panel row). 674 tests at the merge; the key and pad probes all
    pass, and `pad.mjs indicator` 4/4 and `keys.mjs guards` 11/11 again
    on the merged code. Probes `.claude/probes/K120/` (`out/`,
    `census_report.txt`); worktree
    `.claude/worktrees/agent-a320fe823ac44486d` kept. Calls: K203; idea:
    K204; residuals: K205.

## K146 (Done 2026-10-14)

- **K146** · Past dailies, playable without credit (Levi, 2026-10-13
  about 16:15 and 16:25: "There should be some way to play previous
  dailys, but not get credit for them." / "Stats view is enough of a way
  in."). One agent with K151.
  - Done in 5a51164..a8bbb5f (2026-10-14): daily store v3 (an attempt
    begun after its day finishes as practice, outside every aggregate);
    History lists every past daily, unplayed ones included (month
    headers, All / Played / Not played chips past 10 rows); a practice
    finish has its own banner and share title. 642 tests at the merge;
    the free, daily, practice and history probes all OK, each also at
    phone size. Probes `.claude/probes/K146_K151/` (`shots/`); worktree
    `.claude/worktrees/agent-acbc2283475ab72df` kept. Calls: K200;
    residuals: K201, K202.

## K151 (Done 2026-10-14)

- **K151** · The mode badge (Levi, 2026-10-13 about 16:30, verbatim in
  `docs/design/levi_notes_2026-10-13.md`).
  - Done in 5a51164..a8bbb5f (2026-10-14, with K146): one badge always
    shows (`src/ui/mode_badge.ts`: Free play, Daily #N, replay,
    practice), the HUD's title row is gone, and free play's X fades in on
    hover and always shows on coarse pointers (`MODE_BADGE_X_ON_COARSE`).
    Calls: K200.

## K148 (Done 2026-10-14)

- **K148** · An off-screen indicator for the player (Levi, 2026-10-13
  about 16:25: "When panning away from the current position, we should
  also show an offscreen indicator for it."). One agent with K149.
  - Done in 818ad90..18b76be (2026-10-14): the head is K73's third
    indicator client (`src/ui/head_indicator.ts`; K83's head glyph; a tap
    returns the camera to the head), and indicator glyph dots no longer
    inherit the icon's stroke (the head's dot and the minotaur's eyes had
    been white blobs). 625 tests; page probes fit 22/22, follow 13/13,
    slack 9/9, solve 7/7, fog 5/5, phone and pinch included. Probes
    `.claude/probes/K148_K149/` (`out/*.png`); worktree
    `.claude/worktrees/agent-a9228d5ef5178136e` kept. Calls: K198; idea:
    K199.

## K149 (Done 2026-10-14)

- **K149** · Room to pan the maze partly off screen at the fit zoom
  (Levi, 2026-10-13 about 16:25).
  - Done in 818ad90..18b76be (2026-10-14, with K148):
    `src/ui/view_clamp.ts` (`PAN_SLACK`, 0.3 of the screen per side at
    every zoom); a reset from a slack-panned view eases instead of
    snapping. Calls: K198 (the phone's open panel).

## K180 (Done 2026-10-14)

- **K180** · K104's tuning calls as params, so Levi can try them by
  playing: pluckWhole (`pw`, 0-1.5, default 0.5), pluckCrossings (`pcx`:
  through | ride | pinch) and pluckGlow (`pgl`: off | instead | with |
  fallback); codec v4 appends 101-103, daily-exempt.
  - Done in d6795ca..85541bc (2026-10-14): 0 px against master at the
    defaults in 8 A/B cases; 605 tests. Probes `.claude/probes/K180/`
    (sheets `sheet/sheet_desktop.png`, `sheet_phone.png`); worktree
    `.claude/worktrees/agent-a5a195592e9da8700` kept. Calls: K194;
    residual: K196.

## K192 (Done, undated)

- **K192** · Probes that pin `paintClock` saw K169's gold web at fade
  level 0. Done in f054bbb (`scripts/phone_pass/walk.mjs` `pinAll()` sets
  `webFade.seconds = 0`; K81's untracked kits `g2lib.mjs`, `k83_ab.mjs`
  and `phone/k81phone.mjs` got the same line).

## K154 (Done 2026-10-14)

- **K154** · Our own hash in place of PCG2D, whose credit goes (Levi,
  2026-10-14 about 00:22, `docs/design/levi_notes_2026-10-14.md` item 10:
  "a, yes. b, swap in our own. c, none."): the Perlin and Scarborough Fair
  credits stay, and no technique gets a line. One agent with K169.
  - Done in acdd1f9..e03bbd2 (2026-10-14): `src/render/hash2d.ts` (a
    multiply-add per lane, then three multiply and xorshift rounds, its
    constants from a seeded search) replaces PCG2D, and the `pcg2d-hash`
    credit is gone. Avalanche, uniformity, lag, bijection and spectral
    tests in `test/render/hash2d.test.ts`; GPU parity 0 of 524288 words
    off; 598 tests. Desktop cost: the drifting backgrounds' programs
    +37-60% (K190). Probes in `.claude/probes/K154_K169/`
    (`out/sheets/sheet_bare.png`); worktree
    `.claude/worktrees/agent-a6caa78542c463088` kept.

## K169 (Done 2026-10-14)

- **K169** · Fade K127's gold web in over about 0.25 s instead of
  turning it gold in one frame (Levi, 2026-10-14 about 00:22,
  `docs/design/levi_notes_2026-10-14.md` item 9: "Fade.";
  `docs/design/K81.md`, "Stage 3d results"). One agent with K154.
  - Done in acdd1f9..e03bbd2 (2026-10-14): `src/render/web_fade.ts`, a
    0.25 s smoothstep from the untraveled base to the gold one (written
    into the junction record, no fillet rebuild); from 0.25 s on, 0 px
    against K127. Its two calls: K191; probes that pin `paintClock`:
    K192. Sheets: `.claude/probes/K154_K169/out/fade_zoom_desk.png` and
    `fade_zoom_phone.png`. Play: https://levi.dev/knotmaze/?7

## K140 (Done 2026-10-14)

- **K140** · Finish confetti (Levi, 2026-10-13 about 15:35, verbatim
  in `docs/design/levi_notes_2026-10-13.md`): a gratuitous confetti rain
  from the top of the screen when you finish the maze, and a smaller
  spray from around the finish spot, on every finish. Render-only: no
  physics wake, and the frame loop runs only while pieces live
  (`sceneAnimating()` in `src/main.ts`; K24). With the Motion setting
  reduced (`src/ui/motion.ts`), a small burst or none. Params: on/off
  and amount, proposed daily-exempt (K57). The phone gate checks fps
  during the effect. Small; Opus. After K80's real-time mode.
  - Done in 8b18498..9df308a (2026-10-14; deployed with 6b25b50): a rain
    from the top plus a spray from the finish, render-only; `cf` and
    `cfa` at codec 99-100, daily-exempt; 574 tests. Desktop frame cost
    within noise (amount 1: 9.71 ms of JS a frame, master 9.79); the
    phone's fps goes to the round pass (K156). Probes in
    `.claude/probes/K140/`; worktree
    `.claude/worktrees/agent-a0b46db1354c23e20` kept. Levi's calls: K186;
    residuals: K188 and K189. Play: https://levi.dev/knotmaze/?7
    (`&cfa=3` for the most, `&cf=0` for none).

## K155 (Done 2026-10-14)

- **K155** · A star rating for each finish (Levi, 2026-10-13 about
  18:06, verbatim in `docs/design/levi_notes_2026-10-13.md`): stars from
  the run's time, backtracking, efficiency or a mode's own metric, with a
  phone-friendly explanation of where they come from; efficiency alone
  is likely clearest for the default solve. Proposed: three stars, with
  thresholds from simulated solvers (K74's greedy solver's median is
  3.12x the shortest route); K80's mode rates its catches; shown on the
  win banner and in the daily stats, explained on tap (phones have no
  hover), and in the daily share text (K20; Levi, 2026-10-13 about 21:15:
  "Stars appearing in the share text makes sense."). With K140 (the same
  finish screen).
  - Done in 32df850..5d5b549 (2026-10-14): stars from the distance walked
    over the shortest route: three at 1.5x or less and never caught, two
    at 4x or less, one for any finish. 551 tests. Probes in
    `.claude/probes/K155/`; worktree
    `.claude/worktrees/agent-aa916ee7fa628963f` kept. Levi's calls: K184;
    the History rows' hover-only explanation: K187.

## K104 (Done 2026-10-14)

- **K104** · Plucks you can see at a glance (Levi, 2026-10-13: "Even
  maxing pluckSize to 3, I can't tell when some segments are plucked"):
  a set-amount vibration of the whole plucked segment with today's local
  lobes on top (Levi likes the locality); a gentler collapse than
  `COLLAPSE_ROUND`'s 1 h ("better, but still a bit too acute"; K77's
  A/B: 0.5 h left shoulders, 2 h erased most of the thinning); its own
  reduced-motion version (K79's Motion setting). K105 folds in (goal 4).
  - Done in 77225b0 (2026-10-14): stage 1c merged as 8bcd032..77225b0 on
    54ce560 (539 tests). Probes in `.claude/probes/K104/` (3595 files);
    worktree `.claude/worktrees/agent-a33278775816855b8` kept for
    follow-ups. The tuning calls went to K180 (with the `k79_motion.mjs`
    checks), the still pluck's cold-link stall to K185, its residuals to
    K181.

## K183 (Done 2026-10-14)

- **K183** · The phone was asleep and locked at 23:14 (2026-10-13). K156
  3c and the round's phone pass wait for Levi to unlock it and leave it
  awake on its charger; the coordinator never wakes or unlocks it.
  - Done 2026-10-14: Levi left the phone awake and unlocked on its
    charger; read-only checks found it ready at 00:44 and 00:47
    (`.claude/probes/K183/phone_wait.log`), and K156 3c launched at about
    00:56.

## K152 (Done 2026-10-14)

- **K152** · Leaner verification (proposed 2026-10-13, when Levi asked
  which careful testing could be deferred or combined): (1) one scripted
  phone pass per merge round instead of a gate per feature (K156); (2)
  small UI items (K140, K146, K148, K149, K151) get unit tests and a
  screenshot, no perf lock, phone or sleep sweep, and K148, K149 and K151
  share one agent; (3) render prototypes skip the CPU mirror and parity
  tests until Levi picks a look, and the merge stage adds them; (4) the
  pins and goldens, sleep checks for physics and generation, and parity
  for the GPU pipeline stay. Levi approved (1) on 2026-10-13 at 17:56
  ("sgtm"), and (2) and (3) on 2026-10-14 at about 00:22 ("Yes to
  both.", `docs/design/levi_notes_2026-10-14.md` item 4); the Next intro
  carries them. Decided 2026-10-14 (no code).

## K171 (Done 2026-10-14)

- **K171** · The phone pass's retry never wakes or unlocks the phone
  (`retry_quiet.ps1`, K156 3a), so with the phone asleep or off its
  charger the retry exits 3 and the pass stops. Accept that (a person
  restarts it), or should a pass wait for one?
  - Dropped: folded into K156 3c, which builds a read-only wait for the
    phone (Levi chose (b), a pass that waits, 2026-10-14 about 00:22,
    item 5).

## K81 (Done 2026-10-13)

- **K81** · The traveled highlight at junctions: a smooth gold arc from
  the arrival arm to the departure arm instead of the angular blend's flat
  nub (`src/render/junction_routes.ts`), and K127's fully traveled web.
  Checks: same-state A/Bs (only full webs change; a full web matches
  master outside its bands, 0 px in 10 of 11), the GPU against its CPU
  mirror (max 0), the fan's cost (+0.055 ms floor, +0.34 ms or about 9%
  at 15-20 moves), and 504 tests on master. Its phone gate stopped twice
  (a home swipe, then a power-button press); the round's phone pass
  (K156) takes over its frame check and looks. At j62, where two routes
  share an arm, the band's shade differs from master by up to 19, by
  design. Record: `docs/design/K81.md`; probes in `.claude/probes/K81/`.
  Residuals K166-K168, Levi's call K169. Done in fd05619 (2026-10-13).

## K127 (Done 2026-10-13)

- **K127** · Fill a web with gold when every arm is traveled (K81's
  decision 4): built in K81's stage 3d. Done in 8133bdf (2026-10-13), with
  K81 (fd05619).

## K147 (Done 2026-10-13)

- **K147** · A smooth intro on load. The first settle's catch-up spiral
  (each slow frame asked for more substeps on the next) is gone: a
  per-frame physics budget (`src/physics/settle_budget.ts`) holds from
  the first visible frame to the first sleep, and the hidden pre-settle
  runs in chunks behind the loader. Params `settleBudget` (`stb`, 12 ms,
  0 = off) and `loadSettle` (`lds`, 0.45 s; its max, 5, settles first),
  codec v4 indices 82-83, daily-exempt; `VisibleClock` caps; the
  `window.__knotSettle()` hook. On the desktop: intro p95 159 -> 31 ms
  (719 -> 159 ms at 4x CPU throttle), the knot on screen at 2.6 s instead
  of 4.3 s, and the first sleep later (11.6 -> 21 s; at 4x, 40 -> about
  100 s). Fixed in passing: `root.visible` after an interrupted
  physics-off load. Its phone probe (`phone_k147.mjs`) was written, not
  run; the round pass's load scenario covers it (K156). Levi's calls
  K162; residuals K163-K165; its two stepped panel rows join K130.
  Record: `docs/design/K147.md`; probes in `.claude/probes/K147/`. Done in
  b1897da (2026-10-13).

## K122 (Done 2026-10-13)

- **K122** · Third-party license notices (K117): the build emits
  `licenses.html` ("Credits and licenses") from the packages the bundle
  really contains, the panel's credit line links to it ("Licenses"), and
  the build and `npm test` fail on a package with no license text or
  outside `ALLOWED_LICENSES`. Hand-written credits, V8's BSD notice for
  `hypot2` among them, live in `notices/credits.ts`; Levi's calls on them
  are K154. Live: https://levi.dev/knotmaze/licenses.html redirects (308)
  to `/knotmaze/licenses` (200, with the V8 credit). The panel link and
  the page get a look in the round's phone pass (K156). Record:
  `docs/design/K122.md`, `.claude/rules/notices.md`; probes in
  `.claude/probes/K122/`. Done in 75d6fed (2026-10-13).

## K79 (Done 2026-10-13)

- **K79** · Backgrounds: speed, params, colors, Motion. Stage A
  (4a89e63, 2026-10-13 07:15): `backgroundSpeed` (codec v4 index 70,
  `bgs=`; -1 = auto, each effect's pre-K79 pace; 0 = static), vellum
  drift through its own lazily built program, and the Motion setting
  (`src/ui/motion.ts`, K53). Stage B: per-effect params and custom colors
  as ten codec v4 appends at 72-81 (`bgsz`, `bgdt`, `bgfb`, `bggr`,
  `bgan`, `bgcm`, `bgc0`-`bgc3`), and the speed's max 3 -> 8 (Levi, about
  16:30: "Max backgroundSpeed should be like x8"; `BACKGROUND_SPEED_MAX`,
  larger link values clamp). The all-default token stays `.J`. Checks:
  tsc, 421 tests, the A/B 19/19 at 0 px, the motion, smoke and speed-8
  probes, and B3's phone gate (59.5-60.5 fps; the -x programs cost at
  most 0.28 ms a frame). Record: `docs/design/K79.md`; probes in
  `.claude/probes/K79/` (`_b` suffixes on the stage B copies that
  clashed). Residuals K157-K159, idea K160. Done in bbd71dc (2026-10-13).

## K110 (Done 2026-10-13)

- **K110** · Join every piece of the maze to the start (Levi,
  2026-10-13). One join per unreachable piece (a splice or a merge;
  splices whose bridge would cross another are skipped), else the exit
  moves to the next-nearest edge. Over 3780 designs, 331 had unreachable
  pieces and 0 do now (210 joined, 121 exits moved); no daily and no
  default-anchor rect moved, and every other plan is byte-identical. The
  K87 pin is re-frozen and its commit names the moved designs. Probes
  copied to `.claude/probes/K110/`; worktree
  `.claude/worktrees/agent-aaf7c3f05e4b74d9c` kept. Done in 98c4023
  (2026-10-13).

## K129 (Done 2026-10-13)

- **K129** · K79 stage B's two calls (Levi, 2026-10-13: "For color
  defaults, sure. For vellum scale, whatever is best."): the custom
  colors keep their proposed defaults (base #151b28; accents #7ab8cd,
  #cdb17a, #aa7acd). Vellum keeps its fiber floor (shrinking the fibers
  would alias), and the scale's max drops from 3 to 2: at 3 the wash and
  contours are nearly empty and the fibers read as long hatching (sheets
  in `.claude/probes/K79/out/view/`). Done in 28a5a64 and e936e48
  (2026-10-13), with K79 stage B (bbd71dc).

## K121 (Done 2026-10-13)

- **K121** · The player's disc hides the start of each move pulse
  (K98's call 4). Dropped: Levi keeps it as is (2026-10-13: "This is fine
  as-is.").

## K86 (Done 2026-10-13)

- **K86** · Long dead ends (Levi: "ensure longer dead end paths with
  no junctions"). Dropped: folded into K74 stage 1 (Levi's decision 5,
  2026-10-13).

## K105 (Done 2026-10-13)

- **K105** · Scale a pluck's sympathetic lobes from the tapped lobe's
  capped amplitude (K77 finding). Dropped: folded into K104 (its goal 4),
  2026-10-13; done in f883c75 on K104's branch, landing with K104's
  merge.

## K49 (Done 2026-10-13)

- **K49** · Kink eye size: Levi kept 2.6 widths (2026-10-13) over 2.8,
  which opened every eye but widened the whole population instead of
  closing the tail (`.claude/probes/K49/`). Decided 2026-10-13, no
  change; the 2.8 one-liner stays on branch
  `worktree-agent-ac664e8a9e271757a` (3b97e25), its worktree removed.

## K52 (Done 2026-10-13)

- **K52** · Default background: Levi kept `vellum` (2026-10-13), still
  static at auto speed. Decided 2026-10-13, no change. Vellum's drift,
  when on, costs 2.1 ms per pass (0.35 ms per 60 Hz frame) on the
  desktop at 3200x1800 (K79 B2b); its phone cost comes from K79's B3
  gate.

## K94 (Done 2026-10-13)

- **K94** · The mouse wheel still zooms on Levi's hardware
  (2026-10-13), so the fractional-delta test in `src/main.ts` stays.
  Decided 2026-10-13, no change.

## K109 (Done 2026-10-13)

- **K109** · Every maze has a route from the start to the exit. Small
  shaped designs could be built without one (K108's snapshot: 29 of
  3355 plans, optimal length Infinity): the exit's cut also split the
  entrance's loop into two arcs that nothing joined. A piece model
  (`planTailsJoined`) predicts the walk graph's verdict before surgery;
  a plan whose tails meet is kept byte-identical (every daily and every
  solvable link), any other is rebuilt with `repairTailRoute` after
  spanning. 1110 designs: model = walk graph on all, 0 solvable plans
  moved, 20/20 repaired with one splice. Test:
  `test/core/maze_solvable.test.ts`. Done in fcad57d (2026-10-13;
  `.claude/probes/K109/`). Follow-up K110.

## K108 (Done 2026-10-13)

- **K108** · Generation now builds the same maze in every browser. It
  uses only spec-exact operations plus `src/util/det_math.ts` (`hypot2`
  = V8's Math.hypot, built from exact ops), so no Chrome-built maze
  moved (a 3355-entry snapshot: 0 differ), and Firefox, which built a
  different plan for 31 of the first 60 dailies, now matches (real
  Chrome vs Firefox: 0 of 144 designs differ). The star mask folds by
  reflections. Guards: `test/core/deterministic_math.test.ts`,
  `test/util/det_math.test.ts`. The codec's integer `2 **` powers stay
  (exact in practice). Done in 5402a45 (2026-10-13;
  `.claude/probes/K108/`). Follow-up K109.

## K87 (Done 2026-10-13)

- **K87** · The maze plan's `pickFarthest` rescanned every candidate
  against every placed point on every pick (~88% of the plan). It now
  keeps a running minimum per candidate, pick-for-pick identical: 415 of
  415 whole plans in `.claude/probes/K87/identity.ts`, and the CI pin
  `test/core/maze_plan_identity.test.ts` against the frozen pre-K87
  module. Plan build at gs 24 defaults 174 -> 6.9 ms median (1.4 s ->
  30 ms worst), dense maps 1.7 s -> 25 ms (15.4 s -> 104 ms worst). Done
  in d4564a4 (2026-10-13). Follow-up K108.

## K77 (Done 2026-10-13)

- **K77** · Plucks showed sharp, wedge-like depressions (Levi): the base
  collapse met its limits (footprint ramps, tight bends, gap fades) in
  min()s. `roundCollapse` now opens the collapse depth with raised-cosine
  bumps, so the narrowed edge bends no tighter than 1 h; same-state worst
  second difference -5.7 -> -0.98 (bound -1). Cost per pluck layout
  (desktop, `.claude/probes/K77/k77_cost.ts`): 0.02-0.3 ms; a whole chain
  at full depth costs n x h/per (1 ms at n 2000, h/per 8). Done in
  5091ff3 + 4c9eba4 (2026-10-13; `.claude/probes/K77/`). Follow-ups
  K104-K107.

## K101 (Done 2026-10-13)

- **K101** · Music mode timed its notes from `performance.now()` in the
  render tick, so onsets landed up to a frame late and the tempo
  stretched (1.8% at 60 fps, 13.4% with 150 ms frames). Notes are now
  scheduled 0.3 s ahead on the audio clock and start sample-accurately
  in the worklet; measured at 60 fps and 150 ms frames, the interval
  error is at most 0.02 ms and the stretch is 0. Done in a913d58
  (2026-10-13; `.claude/probes/K101/`). Residual in K103.

## K83 (Done 2026-10-13)

- **K83** · Placeholder marker icons (Levi): black discs with white
  stroked glyphs for the start, finish and head; the finish's off-screen
  indicator wears the same glyph. Phone gate passed (K10, 2026-10-13).
  Done in 21a525e + 2c4c603 (2026-10-13; `.claude/probes/K83/`).
  Follow-ups K98, K99.

## K96 (Done 2026-10-13)

- **K96** · The follow camera reaches the head at the same real speed at
  any frame rate: it steps by real elapsed time in substeps of at most
  0.05 s. t95 at 151 ms frames went 8.6 s -> 4.4 s; 60 Hz is unchanged.
  Done in a24f104 (2026-10-13; `.claude/probes/K96/`). Follow-up K103.

## K99 (Done 2026-10-13)

- **K99** · The fog of war lifts at fixed stations along a move's run,
  the same at any frame rate, move speed or mid-flight tap (ff33b24,
  2026-10-13; `.claude/probes/K99/`). Follow-up K100.

## K73 (Done 2026-10-13)

- **K73** · Levi's UI batch: pathViz labels read fullPath / recentPath
  (0a9e57b); codec v4, recentPath lights twice as far, trailLength
  5 -> 10, dailies keep 5 (f136d42); the mode badge, "Free play" off the
  daily and "Replay · not scored" (1cc7896); off-screen indicators, the
  finish points the way (7a6bba2). Done 2026-10-13; follow-ups K92, K94,
  K95, K96.

## K75 (Done 2026-10-13)

- **K75** · recentPath's yellow pulse banding: pulses now brighten the
  thread's own paint (a1e1cc1); `pulseReach` ends the junction's pulse
  trains a set distance out, default 3 (ecd6b22). Done 2026-10-13; phone
  gate in K10; follow-up K93.

## K67 (Done 2026-10-13)

- **K67** · G2's visible changes (`docs/design/G2_shader_paint.md` 3.8,
  plus the fan fix's one-strip-step edge ramps): signed off by Levi on
  2026-10-13. No change needed.

## K64 (Done 2026-10-13)

- **K64** · Sleep window: Levi kept the recommended 2.5 sim-s
  (2026-10-13). No change needed; K91 is the physics-off follow-up.

## K58 (Done 2026-10-13)

- **K58** · Reset path inside a daily stays a timed backtrack with one
  backtrack per retracted run (Levi, 2026-10-13). No change needed.

## K48 (Done 2026-10-13)

- **K48** · Desktop Share keeps copying to the clipboard (Levi,
  2026-10-13). No change needed.

## K53 (Done 2026-10-13)

- **K53** · Reduced motion: Levi chose an in-app Motion setting (follow
  system / full / reduced, a viewer preference) on 2026-10-13. Built in
  K79.

## K45 (Done 2026-10-12)

- **K45** · CLAUDE.md slimmed from 2,250 lines (about 39k tokens) to
  about 240 (about 5k). History moved verbatim to `docs/history.md`, and
  subsystem lore to six path-scoped `.claude/rules/` files (physics,
  render, render-gaps, gameplay, generation, probes; the largest about
  7.6k tokens), which load only when matching files are touched.
  `.claude/rules/` is tracked; the rest of `.claude/` is ignored. Done in
  77e1aad and 73d2365 (2026-10-12).
  - 717 of 720 old sentences sit in exactly one new file; the other 3
    are pointer rewrites (`.claude/probes/K45/verify.py`).
  - Rules load checked in a `claude -p` transcript; vitest 315.

## K4 (Done 2026-10-12)

- **K4** · G2: per-sample color work runs in the shaders. Section colors,
  the reveal and its FX, and gameplay paint are evaluated per pixel from
  data textures (CPU mirror: `src/render/paint_math.ts`), and junction
  fans read per-arm material strips rendered once per frame
  (`src/render/arm_strip.ts`). Done in bfa17d8..77a1e8f (2026-10-12).
  - Phone (Pixel 11, on K63): 59.5 fps with flow, 60.3 flow off (master
    59.5 / 59.3). Without the strips the fans had cost 60 -> 44 fps.
  - Desktop GPU (3200x1800, 5 moves): draw phase 2.07 (master) -> 2.14
    ms; fans 0.59 ms. CPU at rest: tickPaint 0.19 -> 0.01 ms, uploads
    151 -> 0 KB/frame.
  - Censuses against the CPU mirror within 2/255; vitest 315. Record:
    `docs/design/G2_shader_paint.md` section 7; probes
    `.claude/probes/K4/`. Sign-off of the visible changes: K67. G2.4
    (GPU particles) is K23.

## K63 (Done 2026-10-12)

- **K63** · The sleep gate counted 45 still FRAMES, so every real settle
  (physics-bound under 10 fps, frames capped at 0.1 s) slept at exactly
  sim 7.0. It now counts 2.5 SIMULATED seconds of quiet
  (`src/physics/sleep_gate.ts`), on every device. Done in f308bb9,
  01b5c26 and fdc7772 (2026-10-12).
  - Sleep at about 5.0 sim-s on every set (8 seeds x default, fat, tw
    .64, and the five shapes at their daily sizes); desktop wall 12.3 ->
    8.9 s at the default; phone 13.0 -> 8.8 s.
  - The window is the shortest with no false sleep in about 250 harness
    settles and 130 gestures, each frozen state compared with a run that
    kept stepping, plus a margin (K64 is the speed trade).
  - Gap scans and kink censuses identical before and after; gesture
    battery 45/45 re-slept. Guarded by `test/physics/sleep_gate.test.ts`
    and the sleep regression test (a 10 vs 60 fps check).

## K21 (Done 2026-10-12)

- **K21** · Shader noise backgrounds: `background` dropdown (none,
  vellum, mist, wash, silk, aurora, contours) and an intensity slider;
  screen-fixed, low-res and low-rate, colors from the design's gamut;
  fog draws the background in fogged areas; `none` is pixel-identical to
  master. Each effect adds 0.24-0.34 ms of GPU per frame at 3200x1800.
  Done in 66e80e9 (2026-10-12). Probes and contact sheets:
  `.claude/probes/K21/out/final/`.

## K41 (Done 2026-10-12)

- **K41** · Since the kink eyes (9920fab), Levi's rect link and the fat
  link never slept (93-95 ms of physics per frame at rest). Done in
  0e98804 and cb73eb5 (2026-10-12):
  - the capsule test solves its closest points in 3D (its 2D solve
    double-pushed twist-eye pairs, a cycle that predates the kink eyes);
  - the eye pressure follows a chord law, 2.6 widths;
  - ratchets intersect at every pass with both a joint and a twist twin;
  - crossing coverage continues through fused joints.

## K40 (Done, undated)

- **K40** · The lane-cut limiter stack (likely a no-op). Done in 99443cb:
  G1 deleted it along with the erase grid.

## K1 (Done 2026-10-11)

- **K1** · GPU migration G1: per-pixel crossing gaps. Done in 99443cb
  (casing masks in the ribbon fragment shader replace the erase grid,
  over-fills and fade strip; per-pixel protect for cyclic triangles,
  far-branch smooth-min for concave creases) and 0f25f0f (fused-tip cap
  cover) (2026-10-11). User URL: overcut 1098 -> 1 px and naked 510 -> 5
  (asleep, df373b5), draw calls 419 -> 47, update() 12.0 -> 5.7 ms; GPU
  0.79 -> 1.78 ms/frame at 3200x1800; phone defaults 39 -> 60 fps.
  History: "PER-PIXEL CROSSING GAPS" in `.claude/rules/render-gaps.md`.

## K31 (Done, undated)

- **K31** · Levi's phone collapsed crossing 305 (`?k88dtb.oHFEfg`) to
  3.37 ctrl. Re-checked on the phone (Pixel 11, USB) with the kink fix
  (9920fab): 305 rests at 8.58 ctrl with an open eye and a clean
  gap-faded crossing; all 22 kinks 8.0-15.0 ctrl (median 8.69); asleep
  at sim 7.0 s, wall 10.1 s. Closed in the commit that moved this item
  here (probe: `.claude/probes/probe_k31.mjs`).

## K28 (Done, undated)

- **K28** · Intro vs physics settle: Levi chose option (b) - no interim
  settle-first loader; the intro stays over the live settle until K7's
  worker lets it run at full frame rate (folded into K7's acceptance).

## K25 (Done, undated)

- **K25** · Pluck size default: Levi chose bigger. Done in the commit that
  moved this item here - pluckSize defaults to 1.75 (codec v3; v2 links
  keep 1), panel max 2 -> 3.

## K2 (Done, undated)

- **K2** · Kink loops squished shut. Done in 9920fab: an eye ratchet (7
  thread widths of rest length, rising at the twist-ratchet rate), eye
  pressure across each loop, and no fairing inside kink loops. Every
  kink eye at rest is now >= 0.8 thread widths on the five census URLs
  (user URL: min 0.17 -> 0.97, 16/21 -> 0 under target); fat + default
  sweeps 16/16 asleep (was 13/16).

## K18 (Done, undated)

- **K18** · vitest rewrote the byte-identity snapshot's line endings on
  Windows. Done in the commit that moved this item here: `.gitattributes`
  keeps `*.snap` LF in the working tree.

## K3 (Done, undated)

- **K3** · Render-only plucks plus a physics-off mode (settle, stop
  simulating, then the appear animation; pluck only, no tug). Done in
  df373b5.

## K17 (Done, undated)

- **K17** · Deep URLs such as `levi.dev/knotmaze/foo/bar` failed (the SPA
  fallback served the page under the wrong relative base). Done in the
  commit that moved this item here: `public/404.html` turns off Pages'
  SPA fallback and sends any unknown path to the app root, keeping the
  link's token.

## K19 + K20 (Done 2026-10-12)

- **K19 + K20** · Maze stats (time, efficiency, junctions, dead ends) in
  the HUD and win banner, and a Wordle-style daily maze: `?daily`, Daily
  #1 = 2026-10-12, pinned by the frozen `DAILY_V1`, results and streaks
  in localStorage, emoji-grid share. Also: the last three MazeParams
  joined the codec, and the app now starts with storage blocked. Done in
  3b3e028 and 29b42a1 (2026-10-12). Probes: `.claude/probes/K19-K20/`.

## K41 (Done 2026-10-12)

- **K41** · Since the kink eyes (9920fab), Levi's rect link and the fat link never slept: the capsule test now solves its closest points in 3D, the eye pressure follows a chord law (2.6 widths), ratchets intersect at every pass, and crossing coverage continues through fused joints (`test/physics/sleep.regression.test.ts`). Done in 0e98804 and cb73eb5 (2026-10-12).

  Results: both links asleep at sim 7.0-7.3, and frame cost at rest
  111-119 -> 5.0-7.5 ms. Browser sweeps 32/32 asleep and gesture battery
  48/48. Guarded by `test/physics/sleep.regression.test.ts`.

## K21 (Done 2026-10-12)

- **K21** · Shader noise backgrounds: a `background` dropdown (none, vellum, mist, wash, silk, aurora, contours) and an intensity slider; screen-fixed, low-res and low-rate, and `none` is pixel-identical to master. Done in 66e80e9 (2026-10-12).

## K47 + K56 (Done 2026-10-12)

- **K47 + K56** · Saved daily attempts, and the daily as the front door.
  Done in 359b458 and b3f96c9 (2026-10-12).
  - A bare URL opens today's daily; any other query, or a non-exempt
    panel edit, leaves it with a "your attempt is saved" toast.
  - The attempt (its taps, fingerprinted) is saved on every move and on
    hide, and restored with a paused clock. Reset path inside a daily is
    a timed backtrack.
  - Schema v2 with v1 migration; exempt preferences persist across
    dailies.
  - Verified: vitest 287, and 99/99 browser checks across 18 modes.
    Probes: `.claude/probes/K19-K20/` (results in `results_K47/`).

## K63 (Done 2026-10-12)

- **K63** · The sleep gate counted 45 still frames, so every real settle slept at exactly sim 7.0; it now counts 2.5 simulated seconds of quiet (`src/physics/sleep_gate.ts`), on every device. K64 is the speed trade. Done in f308bb9, 01b5c26 and fdc7772 (2026-10-12).

## K4 (Done 2026-10-12)

- **K4** · G2: per-sample color work runs in the shaders. Section colors, the reveal and its FX, and gameplay paint are evaluated per pixel from data textures (CPU mirror `src/render/paint_math.ts`), and junction fans read per-arm material strips (`src/render/arm_strip.ts`); record `docs/design/G2_shader_paint.md` section 7. Sign-off K67; G2.4 (GPU particles) is K23. Done in bfa17d8..77a1e8f (2026-10-12).

## K45 (Done 2026-10-12)

- **K45** · CLAUDE.md slimmed from 2,250 lines (about 39k tokens) to about 240 (about 5k): history moved verbatim to `docs/history.md`, subsystem lore to path-scoped `.claude/rules/` files. Done in 77e1aad and 73d2365 (2026-10-12).

## K53 (Done 2026-10-13)

- **K53** · Reduced motion: Levi chose an in-app Motion setting (follow system / full / reduced, a viewer preference); built in K79. Done (2026-10-13).

## K48 (Done 2026-10-13)

- **K48** · Desktop Share keeps copying to the clipboard (Levi); no change needed. Done (2026-10-13).

## K58 (Done 2026-10-13)

- **K58** · Reset path inside a daily stays a timed backtrack with one backtrack per retracted run (Levi); no change needed. Done (2026-10-13).

## K64 (Done 2026-10-13)

- **K64** · Sleep window: Levi kept the recommended 2.5 sim-s, no change needed (K91 is the physics-off follow-up). Done (2026-10-13).

## K67 (Done 2026-10-13)

- **K67** · G2's visible changes (`docs/design/G2_shader_paint.md` 3.8, plus the fan fix's one-strip-step edge ramps): signed off by Levi, no change needed. Done (2026-10-13).

## K75 (Done 2026-10-13)

- **K75** · recentPath's yellow pulse banding: pulses now brighten the thread's own paint, and `pulseReach` ends the junction's pulse trains a set distance out (default 3). Follow-up K93. Done in a1e1cc1 and ecd6b22 (2026-10-13).

## K73 (Done 2026-10-13)

- **K73** · Levi's UI batch: pathViz labels, codec v4 (recentPath lights twice as far, trailLength 5 -> 10, dailies keep 5), the mode badge, and off-screen indicators (the finish points the way). Follow-ups K92, K94, K95, K96. Done in 0a9e57b, f136d42, 1cc7896 and 7a6bba2 (2026-10-13).

## K99 (Done 2026-10-13)

- **K99** · The fog of war lifts at fixed stations along a move's run, the same at any frame rate, move speed or mid-flight tap. Follow-up K100. Done in ff33b24 (2026-10-13).

## K96 (Done 2026-10-13)

- **K96** · The follow camera reaches the head at the same real speed at any frame rate (real elapsed time, substeps of at most 0.05 s). Follow-up K103. Done in a24f104 (2026-10-13).

## K83 (Done 2026-10-13)

- **K83** · Placeholder marker icons: black discs with white stroked glyphs for the start, finish and head; the finish's off-screen indicator wears the same glyph. Follow-ups K98, K99. Done in 21a525e + 2c4c603 (2026-10-13).

## K101 (Done 2026-10-13)

- **K101** · Music mode timed its notes from the render tick, so onsets landed up to a frame late and the tempo stretched; notes are now scheduled 0.3 s ahead on the audio clock. Residual in K103. Done in a913d58 (2026-10-13).

## K77 (Done 2026-10-13)

- **K77** · Plucks showed sharp, wedge-like depressions: `roundCollapse` now opens the collapse depth with raised-cosine bumps, so the narrowed edge bends no tighter than 1 h. Follow-ups K104-K107. Done in 5091ff3 + 4c9eba4 (2026-10-13).

## K87 (Done 2026-10-13)

- **K87** · The maze plan's `pickFarthest` rescanned every candidate against every placed point; it now keeps a running minimum per candidate, pick-for-pick identical (CI pin `test/core/maze_plan_identity.test.ts`). Follow-up K108. Done in d4564a4 (2026-10-13).

## K108 (Done 2026-10-13)

- **K108** · Generation builds the same maze in every browser: only spec-exact operations plus `src/util/det_math.ts` (`hypot2` = V8's Math.hypot), guarded by `test/core/deterministic_math.test.ts` and `test/util/det_math.test.ts`. Follow-up K109. Done in 5402a45 (2026-10-13).

## K109 (Done 2026-10-13)

- **K109** · Every maze has a route from the start to the exit: a piece model (`planTailsJoined`) predicts the walk graph's verdict before surgery, and a plan whose tails do not meet is rebuilt with `repairTailRoute` (`test/core/maze_solvable.test.ts`). Follow-up K110. Done in fcad57d (2026-10-13).

## K94 (Done 2026-10-13)

- **K94** · The mouse wheel still zooms on Levi's hardware, so the fractional-delta test in `src/main.ts` stays. Decided, no change (2026-10-13).

## K52 (Done 2026-10-13)

- **K52** · Default background: Levi kept `vellum`, static at auto speed. Decided, no change (2026-10-13).

## K49 (Done 2026-10-13)

- **K49** · Kink eye size: Levi kept 2.6 widths over 2.8 (`.claude/probes/K49/`); the 2.8 one-liner stays on branch `worktree-agent-ac664e8a9e271757a` (3b97e25). Decided, no change (2026-10-13).

## K105 (Done 2026-10-13)

- **K105** · Scale a pluck's sympathetic lobes from the tapped lobe's capped amplitude (K77 finding). Dropped: folded into K104 (its goal 4), done in f883c75 (2026-10-13).

## K86 (Done 2026-10-13)

- **K86** · Long dead ends (Levi: "ensure longer dead end paths with no junctions"). Dropped: folded into K74 stage 1 (Levi's decision 5, 2026-10-13).

## K121 (Done 2026-10-13)

- **K121** · The player's disc hides the start of each move pulse (K98's call 4). Dropped: Levi keeps it as is (2026-10-13).

## K129 (Done 2026-10-13)

- **K129** · K79 stage B's two calls: the custom colors keep their proposed defaults, and the vellum scale's max drops from 3 to 2 (the fiber floor stays). Done in 28a5a64 and e936e48 (2026-10-13), with K79 stage B (bbd71dc).

## K110 (Done 2026-10-13)

- **K110** · Join every piece of the maze to the start: one join per unreachable piece (a splice or a merge), else the exit moves to the next-nearest edge; the K87 pin was re-frozen. Done in 98c4023 (2026-10-13).

## K79 (Done 2026-10-13)

- **K79** · Backgrounds: `backgroundSpeed` (`bgs`, max 8), vellum drift, the Motion setting (`src/ui/motion.ts`, K53), and per-effect params and custom colors as codec v4 appends 72-81 (`docs/design/K79.md`). Residuals K157-K159, idea K160. Done in bbd71dc (2026-10-13).

## K122 (Done 2026-10-13)

- **K122** · Third-party license notices (K117): the build emits `licenses.html` from the packages the bundle really contains, the panel's credit line links to it, and the build and `npm test` fail on an unlicensed package; hand-written credits live in `notices/credits.ts` (`docs/design/K122.md`, `.claude/rules/notices.md`). Levi's calls on them: K154. Done in 75d6fed (2026-10-13).

## K147 (Done 2026-10-13)

- **K147** · A smooth intro on load: a per-frame physics budget (`src/physics/settle_budget.ts`) from the first visible frame to the first sleep, and the hidden pre-settle in chunks behind the loader (`stb`, `lds`; `docs/design/K147.md`). Calls K162; residuals K163-K165. Done in b1897da (2026-10-13).

## K127 (Done 2026-10-13)

- **K127** · Fill a web with gold when every arm is traveled (K81's decision 4), built in K81's stage 3d. Done in 8133bdf (2026-10-13), with K81 (fd05619).

## K81 (Done 2026-10-13)

- **K81** · The traveled highlight at junctions: a smooth gold arc from the arrival arm to the departure arm (`src/render/junction_routes.ts`) and K127's fully traveled web (`docs/design/K81.md`). Residuals K166-K168, call K169. Done in fd05619 (2026-10-13).

## K171 (Done 2026-10-14)

- **K171** · The phone pass's retry never wakes or unlocks the phone, so with the phone asleep it exits 3. Dropped: folded into K156 3c, which builds a read-only wait for the phone (Levi chose a pass that waits, 2026-10-14).

## K152 (Done 2026-10-14)

- **K152** · Leaner verification: one scripted phone pass per merge round (K156), small UI items without a perf lock or phone gate, render prototypes skipping the CPU mirror until a look is picked; the pins, sleep checks and GPU parity stay. Levi approved all of it; the Next intro carries it. Done (2026-10-14).

## K183 (Done 2026-10-14)

- **K183** · The phone was asleep and locked at 23:14 (2026-10-13); Levi left it awake and unlocked on its charger and K156 3c launched at about 00:56. Done (2026-10-14).

## K104 (Done 2026-10-14)

- **K104** · Plucks you can see at a glance: a set-amount vibration of the whole segment with today's local lobes on top, a gentler collapse and its own reduced-motion version. Tuning calls went to K180, the cold-link stall to K185, residuals to K181. Done in 77225b0 (2026-10-14).

## K155 (Done 2026-10-14)

- **K155** · A star rating for each finish: stars from the distance walked over the shortest route (three at 1.5x or less and never caught, two at 4x or less, one for any finish). Calls K184; the History rows' hover-only explanation K187. Done in 32df850..5d5b549 (2026-10-14).

## K140 (Done 2026-10-14)

- **K140** · Finish confetti: a rain from the top plus a spray from the finish, render-only; `cf` and `cfa` at codec 99-100, daily-exempt. Calls K186; residuals K188, K189. Done in 8b18498..9df308a (2026-10-14).

## K169 (Done 2026-10-14)

- **K169** · Fade K127's gold web in over about 0.25 s: `src/render/web_fade.ts`, a smoothstep from the untraveled base to the gold one. Calls K191; probes that pin `paintClock`: K192. Done in acdd1f9..e03bbd2 (2026-10-14).

## K154 (Done 2026-10-14)

- **K154** · Our own hash in place of PCG2D, whose credit goes: `src/render/hash2d.ts` (tests in `test/render/hash2d.test.ts`; GPU parity 0 of 524288 words off). The desktop cost is K190. Done in acdd1f9..e03bbd2 (2026-10-14).

## K180 (Done 2026-10-14)

- **K180** · K104's tuning calls as params: pluckWhole (`pw`), pluckCrossings (`pcx`) and pluckGlow (`pgl`), codec v4 indices 101-103, daily-exempt; 0 px against master at the defaults. Calls K194; residual K196. Done in d6795ca..85541bc (2026-10-14).

## K149 (Done 2026-10-14)

- **K149** · Room to pan the maze partly off screen at the fit zoom (`src/ui/view_clamp.ts`, `PAN_SLACK`). Calls K198. Done in 818ad90..18b76be (2026-10-14, with K148).

## K148 (Done 2026-10-14)

- **K148** · An off-screen indicator for the player: the head is K73's third indicator client (`src/ui/head_indicator.ts`; a tap returns the camera to the head). Calls K198; idea K199. Done in 818ad90..18b76be (2026-10-14).

## K151 (Done 2026-10-14)

- **K151** · The mode badge: one badge always shows (`src/ui/mode_badge.ts`: Free play, Daily #N, replay, practice) and free play's X fades in on hover. Calls K200. Done in 5a51164..a8bbb5f (2026-10-14, with K146).

## K146 (Done 2026-10-14)

- **K146** · Past dailies, playable without credit: daily store v3 (a late attempt finishes as practice, outside every aggregate), a History listing every past daily, a practice banner and share title. Calls K200; residuals K201, K202. Done in 5a51164..a8bbb5f (2026-10-14).

## K120 (Done 2026-10-14)

- **K120** · Faster, smoother input: arrow keys and WASD move by direction (`src/ui/key_moves.ts`: 70 deg match, 15 deg tie, 200 ms hold) and a touch move pad (`src/ui/move_pad.ts`). Calls K203; idea K204; residuals K205. Done in 26a2319..47d9223 (2026-10-14).

## K200 (Done 2026-10-14)

- **K200** · K146 + K151's calls (`docs/design/K146_K151.md`): free play's X always shows, and the practice banner, share text, badge tap, labels' daily numbers, History's rows and v2's late results; Levi confirmed ("ok"). Done in 35bf7e1 (2026-10-14).

## K203 (Done 2026-10-14)

- **K203** · K120's calls (`docs/design/K120.md`): the move pad on by default on coarse pointers, bottom right at 132 px, the 15 deg tie rule and the 200 ms hold; Levi confirmed ("ok"), nothing to change. Done (2026-10-14).

## K61 (Done 2026-10-14)

- **K61** · `encodeDelta` (the old `?daily=N.<delta>` writer), used only by tests. Done in cf5bcde (2026-10-14): K132 removed it and the delta reader.

## K100 (Done 2026-10-14)

- **K100** · The fog of war resets on a restart only (walking back, a daily's Reset path and a K80 catch keep it): the controller counts restarts and the renderer clears the stamps when the count moves (`docs/design/K100.md`). Follow-ups K206-K209. Done in 354fadc (2026-10-14).

## K132 (Done 2026-10-14)

- **K132** · Drop link and daily back-compat: one live codec table (`CODEC_PARAMS`), CODEC_V1-V4, the delta blobs and DAILY_V1 removed, an all-default design writes `?<seed>`; no pin moved (`docs/design/K132.md`). Follow-ups K210-K212. Done in cf5bcde (2026-10-14).

## K173 (Done 2026-10-14)

- **K173** · Split the `.claude/rules/` lore by topic: 32 new topic files with narrow `paths:`, moved verbatim by `scripts/split_rules.mjs` and indexed in `docs/lore_index.md` (`docs/design/K173.md`). Follow-ups K214, K216; idea K215. Done in 484ecd6..0f9c8fe (2026-10-14).

## K93 (Done 2026-10-14)

- **K93** · Trail fade and hover reach: the trail piece holding the fade start splits in two (`src/render/trail_paint.ts`), and the choice hover stops at `pulseReach` and fades in every path mode (`docs/design/K93_K145.md`). Follow-ups K217-K220; stage 2 is K145. Done in 2577ae2..c2eefd5 (2026-10-14).

## K98 (Done 2026-10-14)

- **K98** · Marker sizes and two new glyphs: a `markerSize` slider (`mks`, codec 104, daily-exempt, default 1.08), colored dots back at the start and finish, a horns glyph for the minotaur (lore `render-markers.md`; `docs/design/K98.md`). The spider glyph is K226, the default size K225. Done in f036998..c9df8c9 (2026-10-14).

## K224 (Done 2026-10-14)

- **K224** · The K120 move pad drew over the open panel on the phone; K92 hides the pad while the panel is open. Done in 4e61570..525819d (2026-10-14).

## K92 (Done 2026-10-14)

- **K92** · Undo and redo for design changes: a 100-step history (`src/ui/undo_stack.ts`), buttons beside the panel button (`src/ui/undo_buttons.ts`), the badge on its own row (lore `gameplay-panel.md`, `gameplay-badge.md`; `docs/design/K92.md`). The panel's lower top is K229. Done in 4e61570..525819d (2026-10-14).

## K219 (Done 2026-10-14)

- **K219** · Whether the choice hover needs a floor at low `pulseReach`: Levi, "Hover should honor the slider." No floor; nothing to change. Done (2026-10-14).

## K145 (Done 2026-10-14)

- **K145** · A subtle hover glow on runs that aren't choices: `hoverGlow` (`hg`, codec 105, default 0.4, daily-exempt), a G2 rim term with its `paint_math` mirror (lore `render-paint.md`, HOVER GLOW; `docs/design/K93_K145.md`). Residuals K236; the default and exemption K237. Done in d0503b9..c795b42 (2026-10-14).

## K191 (Done 2026-10-14)

- **K191** · K169's two calls: a web that stops being full fades its gold out over the same 0.25 s, and reduced Motion keeps the fade (`web_fade.ts`; lore `render-web-fade.md`; `docs/design/K154_K169.md`). Done in 07bb21b..72faa82 (2026-10-14).

## K239 (Done 2026-10-14)

- **K239** · A fresh static page drew its first frame before the renderer had its fade and flow: `handRendererLook()` in `main.ts` now hands the renderer every look param before each `update()` (lore `gameplay-motion.md`). A paused page with the instant intro is K243. Done in f0268b2..8960c18 (2026-10-14).

## K235 (Done 2026-10-14)

- **K235** · Taps inside junction cores make no sound (`tapLobes()` in `pluck_model.ts`; lore `render-pluck.md`; `docs/design/K235_K239.md`). Done in f0268b2..8960c18 (2026-10-14).

## K174 (Done 2026-10-14)

- **K174** · The minotaur's controls (Levi's K80 stage 1 calls): the paces as fractions of `playerPace` (`mwp` 0.5, `mhp` 0.7), and `minoToward` (`mtw`) and `minoRefog` (`mrf`) checkboxes, tuned on the K80 sim (lore `gameplay-minotaur.md`; `docs/design/K174.md`). Follow-ups K245-K247. Done in 52a4e53..f258161 (2026-10-14).

## K111 (Done 2026-10-14)

- **K111** · Accessibility: an Accessibility folder first in the panel with High contrast and Reduced motion master checkboxes (`src/ui/accessibility.ts`; stage 1 698aba5..1da3cbc, review K238); stage 2's highlight modes were later removed (K248). Done in ce66042..a2b2f1a (2026-10-14).

## K198 (Done 2026-10-14)

- **K198** · The fit camera's pan and the off-screen indicators: the pan range lets the maze's edge reach the open panel's edge (`src/ui/view_clamp.ts`), the finish, head and minotaur indicators get show/hide switches and one size slider, the head's disc waits 0.45 s off screen, and the panel limit and displaced indicators tween (lore `gameplay-camera.md`, `gameplay-indicators.md`; `docs/design/K198.md`). The disc's slide across the panel is K251, residuals K252. Stage 1 6d3774a..2f5c3fb. Done in cf7010f..36f9ea7 (2026-10-14).

## K250 (Done 2026-10-14)

- **K250** · An idle-render skip for the steady highlight modes. Dropped: the modes were removed in d199033 (2026-10-14).

## K249 (Done 2026-10-14)

- **K249** · K111's rims and contrast modes stopped hard at junction webs and fans. Dropped: the modes were removed in d199033 (2026-10-14).

## K248 (Done 2026-10-14)

- **K248** · Levi's highlight pick: the choices keep the pulses and a hovered choice keeps today's look; `highlightMode` and its modes went (CODEC_VERSION 5), and a hover off the choices gets K145's rim reshaped (lore `render-paint.md`, HOVER GLOW; `docs/design/K111.md`, "Stage 3 handoff"). Calls: K264, K265, K237. Done in d199033..3de7cdb (2026-10-14).

## K269 (Done 2026-10-14)

- **K269** · The turn hunter's catch rates on today's mazes: Levi said retune; sight 4 -> 2 and accuracy 0.9 -> 0.3 take the hunter to 1.0% / 13.1% on H1 mazes. The stalker and the treelike sets paid for it: K294. Done in 40f74d1..dea013f (2026-10-14).

## K237 (Done 2026-10-14)

- **K237** · The hover rim's strength: `hoverGlow` stays 0.4 and daily-exempt (K57), as built. Done in 3de7cdb (2026-10-14).

## K275 (Done 2026-10-14)

- **K275** · Junction joints and dead-end caps fade with their thread under thread reveal (K76): Levi said yes to the fade (`docs/design/K76.md`, "Stage 2b handoff"); K268 stage 2 and K76 stage 2c build it. Done (2026-10-14).

## K277 (Done 2026-10-14)

- **K277** · Credit the research and techniques on the credits page: eleven `RESEARCH` entries in `notices/credits.ts`, worded as use, never endorsement. Follow-ups K284, K285. Done in 63a72c6..1c42943 (2026-10-14).

## K274 (Done 2026-10-14)

- **K274** · Explain each stat behind the win banner's info button: a `STATS` table in `src/game/maze_stats.ts`, the banners' "What the numbers mean" list and the stats view's legend (`docs/design/K274_K277.md`). Follow-ups K282, K283. Done in 63a72c6..1c42943 (2026-10-14).

## K283 (Done 2026-10-14)

- **K283** · The real game's end banners after K274, checked from a live solve (`.claude/probes/K80/turns2/banner/`; the original probe's two stale checks are K295). Done in 40f74d1..dea013f (2026-10-14).

## K272 (Done 2026-10-14)

- **K272** · The turn minotaur's sliders at 0 (roam 0 stood still, territory 0 was a random walk): both now start at 1 (`MINO_RUNS_MIN`); roam 0 as a sentry is K296. Done in 40f74d1..dea013f (2026-10-14).

## K273 (Done 2026-10-14)

- **K273** · What a minotaur catch resets: `minoRestart` (`mrs`, off) restarts the level, `minoLair` (`mlr`, on) off leaves the minotaur where it caught you, `minoRefog` stays the fog's toggle (`docs/design/K80_turns.md`, "Stage 2 handoff"). Done in 40f74d1..dea013f (2026-10-14).

## K264 (Done 2026-10-14)

- **K264** · The hover rim's width becomes a slider: `hoverGlowWidth` (`hgw`, codec 130, daily-exempt, default 0.85); Levi's follow-up is K298 (`docs/design/K111.md`, "Stage 4 handoff"). Done in 80042d9..169835a (2026-10-14).

## K299 (Done 2026-10-14)

- **K299** · The choice pulses and the trail misdrawn at one junction: `kArcOfCtrl` wrapped a closed chain's ctrl through a float division the GPU rounds; fixed with integer-corrected laps (`kLapOf`, `kWrap`; lore `render-paint.md`, RING LAPS; `docs/design/K299_choice_pulse_bug.md`). Done in e452556..34031a4 (2026-10-14).

## K302 (Done 2026-10-14)

- **K302** · K7's 11 calls (`docs/design/K7_worker.md`, "Levi's calls"): all yes, as recommended; Levi's multithreaded-WASM question went to K316 and call (4) led to K313. Done (2026-10-14).

## K193 (Done 2026-10-14)

- **K193** · The phone pass's orientation: it emulates a 411x753 portrait viewport over CDP (`-Viewport portrait|native`, `scripts/phone_pass/emulation.mjs`; stage 1 d0bbfad..7b17da5); K253 took the portrait floor. Left over: K300, K254-K256; `docs/design/K193.md`. Done in 54ef27a (2026-10-14).

## K253 (Done 2026-10-14)

- **K253** · K193's portrait A/A floor, taken on a quiet phone (`aa4`, 36 of 36 samples at 411x753), installed as `scripts/phone_pass/noise.json` (lore `probes-phone.md`, THE PORTRAIT FLOOR; evidence `.claude/probes/K253/aa4/`). Done in 54ef27a (2026-10-14).

## K317 (Done 2026-10-14)

- **K317** · More confetti by default (the rain per amount 140 -> 280, the finish's spray 40 -> 160; reduced motion keeps its 16 pieces); the phone's frame rate rides K156's next pass. Done in 46d9cf4 (2026-10-14).

## K298 (Done 2026-10-14)

- **K298** · The hover glow, its own stage: `hoverGlowLength` (`hgl`), `hoverGlowFade` (`hgf`), the glow also on a hovered choice, and mouse pick margins in screen px (`pickMargin` `pkm`, `pickChoiceRatio` `pkr`; touch keeps today's, K331). Left over: K327, K328, K330, K331; `docs/design/K298_hover_glow.md`. Done in 55c7a16..526b16b (2026-10-14).

## K325 (Done 2026-10-14)

- **K325** · The snoring cat on the panel's credit link: Levi's own recording plays on hover and touch-down (`src/audio/snore_sfx.ts`, `src/ui/snore_link.ts`; lore `gameplay-audio.md`, THE SNORING CAT LINK). Leftovers K342, K343. Done in 3adc864..e02bcc7 (2026-10-14).

## K335 (Done 2026-10-14)

- **K335** · The confetti rain's top edge: the rain's releases taper over 2.2 s and a later piece starts up to 0.12 screen heights higher, so the wave thins out raggedly (`src/render/confetti_model.ts`; lore `render-confetti.md`). K336 and K337 stay deferred. Done in a7eb4a5..38b81d5 (2026-10-14).

## K334 (Done 2026-10-14)

- **K334** · No snap on a second press: a key, pad press, tap or click during a move waits (`MoveWait`, the latest wins) and is taken on the arrival frame; built with K329. Done in 97f2840..2014dd0 (2026-10-14).

## K333 (Done 2026-10-14)

- **K333** · Diagonal chords: two adjacent keys within 80 ms pick from the four diagonals, opposite keys never chord, and the move pad chords the same way; built with K329. Done in 97f2840..2014dd0 (2026-10-14).

## K329 (Done 2026-10-14)

- **K329** · The arrow keys at a 4-way junction: each run now gets at most one key (at an X, the diagonal arm clockwise of the key; differences under KEY_TIE ignored), in `src/ui/key_moves.ts` (lore `gameplay-moves.md`, TIE CYCLES, CHORDS AND THE MOVE WAIT). Leftovers K348-K350. Done in 97f2840..2014dd0 (2026-10-14).

## K288 (Done 2026-10-14)

- **K288** · K279's pluck picks: glint is the default ripple (`prp`), the rest stays as built, and the wave keeps bending the markers, trail and fog; K279 stage 2 builds them. Done (2026-10-14).

## K286 (Done 2026-10-14)

- **K286** · K268's draw order in a fading crossing: kept as built (Levi took the recommendation). Done (2026-10-14).

## K257 (Done 2026-10-14)

- **K257** · K76 section 10's questions: Levi took every recommendation; K76 2c builds them. Done (2026-10-14).

## K344 (Done 2026-10-15)

- **K344** · The pluck blur's sharp cusp in a self-crossing loop: an under node's clip now stops short of the loop's own over pass. Done in c76a367..ec114b4 (2026-10-15).

## K353 (Done 2026-10-15)

- **K353** · The ledger diet: `scripts/ledger_diet.mjs` shortened the open items and made Done one-liners; the originals are in `docs/ledger_notes.md` and `docs/ledger_done.md`. Done in 82d31e7..477e48f, applied in a543dd3 (2026-10-15).

## K279 (Done 2026-10-15)

- **K279** · Plucks you can see, feel and hear: the ripple (glint by default), vibration, an optional tug, quieter auto plucks. Done in 2600523, c6f15f9 and 823f44e..faaa5e2 (2026-10-15); follow-ups K365-K369.

## K24 (Done 2026-10-15)

- **K24** · Render on demand when the scene is static. Dropped: folded into K6-3 (`docs/design/K5_K6_split.md`, 5.4), 2026-10-15.

## K381 (Done 2026-10-15)

- **K381** · The K83 PIN recipe (`probes.md`) and `k83_ab` pin the fabric's explore clock. Done in 2012623 (2026-10-15).

## K357 (Done 2026-10-15)

- **K357** · Is K344's cusp gone? Answered by Levi (2026-10-15 07:04, on the phone): not quite, a seam and a pinch remain at a loop's tip; K395 carries it.

## K383 (Done 2026-10-15)

- **K383** · K290 3a's calls. Answered by Levi (2026-10-15): as built, except the start marker hides once its thread has burnt (sent to stage 3b); 3b draws unseen fronts as nothing; recorded in `K114_burn.md` ("Stage 3a handoff").

## K377 (Done 2026-10-15)

- **K377** · K5/K6's seven calls. Answered by Levi (2026-10-15): all seven recs taken; recorded in `K5_K6_split.md` 8.

## K362 (Done 2026-10-15)

- **K362** · K76 2c's calls. Answered by Levi (2026-10-15): recs taken; recorded in `K76.md` ("Stage 2c handoff"); the start view's widening is in K76's next.

## K361 (Done 2026-10-15)

- **K361** · G3/G4's calls. Answered by Levi (2026-10-15): recs taken except the spline bend (q13), which stays open in K90; recorded in `G3G4_sdf_geometry.md` §6.

## K311 (Done 2026-10-15)

- **K311** · Pixi's aGap/aGapId/aUV warnings at load. Dropped: duplicate of K212 (2026-10-15).

## K293 (Done 2026-10-15)

- **K293** · K80 turns stage 2's residuals: (a), (c), (e) fixed in 40d947d; (b), (g), (h) needed no code; (d), (f) kept by design and written into lore. Done in 43457c1 (2026-10-15).

## K294 (Done 2026-10-15)

- **K294** · Per-model minotaur defaults: guard sight 4, accuracy 0.3; stalker accuracy 0.45; the hunter keeps 2 and 0.3 (stalker call K421). Done in 875b05a (2026-10-15).

## K418 (Done 2026-10-15)

- **K418** · ledger_diet.mjs archives undated Done items silently. Dropped: superseded by CC65's `ledger.mjs archive` (claude-config fdbcf79), which leaves undated entries in place and warns (2026-10-15).

## K423 (Done 2026-10-15)

- **K423** · Levi: dots (c), always two sized to fit; the vibration stops at the stub's solid end. Done in 556b8ee (2026-10-15).

## K430 (Done 2026-10-15)

- **K430** · The underWindows step (K268 3a): when a crossing's over pass reaches vis 0.5, the under thread's junction web retracts in one frame while the gap fades in. Dropped: Levi picked the ramp (2026-10-15); K268's next stage builds it (`docs/design/K268.md`, Stage 3a handoff, item 1) (2026-10-15).

## K408 (Done 2026-10-15)

- **K408** · The start marker fades out once the fire passes its thread point (K114 s2). Done in e60821a (2026-10-15).

## K411 (Done 2026-10-15)

- **K411** · A phone window for K8's bench: Levi lent the phone 2026-10-15 13:45 (K395, K8). Done.

## K449 (Done 2026-10-15)

- **K449** · K397 stage 2's looks: Levi keeps the cap and two dots, and the fade tap's pluck ("If we make a pluck sound, then we should show the pluck effect"); their 13:39 report is K397's and K459. Done in 1039c5d (2026-10-15).

## K395 (Done 2026-10-15)

- **K395** · Pluck blur seam and heart pinch at a kink loop's tip; the phone check passed on live 3e5717c. Done in 4c730f0 (2026-10-15).

## K440 (Done 2026-10-15)

- **K440** · Real-time fire defaults: real time plays its own pair, 0.2 / 20 (`fsr`, `fdr`); turn kept 0.75 / 0
  then (0.6 / 0 since K280, 2026-10-20); speed floor 0.1. Done in 395756b (2026-10-15).

## K448 (Done 2026-10-15)

- **K448** · Real-time fire tooltips give seconds: the delay its head start (20 is about 1.7 s, 40 about 3.3 s), the speed its units a second (K440). Done in 395756b (2026-10-15).

## K467 (Done 2026-10-15)

- **K467** · Mobile row help: show each row's tooltip text on touch (Levi 2026-10-15 ~15:58). Done in d973369 (2026-10-15).

## K468 (Done 2026-10-15)

- **K468** · Settings menu full screen on mobile (Levi 2026-10-15 ~15:58): a top bar with close, undo and redo; Android back closes it; phones in landscape too. Done in d973369 (2026-10-15).

## K465 (Done 2026-10-15)

- **K465** · Thread reveal: show the finish marker and its off-screen indicator by default (Levi 2026-10-15 15:49); K76 decision 6 hides both until the exit's thread is seen (drawMarkers, main.ts finishIndicator, EXPLORE_MARKER_VIS). Done in 1159902 (2026-10-15).

## K466 (Done 2026-10-15)

- **K466** · Thread reveal: emphasize unexplored thread ends more, especially ends that lie under a crossing (Levi 2026-10-15 15:49). Done in dc96a82 (2026-10-15).

## K479 (Done 2026-10-15)

- **K479** · Taps prefer the outgoing runs (Levi 2026-10-15: taps meant for the next run take the arrival run): in `edgeAt` the arrival run should win only by a clear margin, and the hover must pick what a tap takes. Done in 8651d59 (2026-10-15).

## K492 (Done 2026-10-15)

- **K492** · Thread reveal ends (K466): Levi kept A (`rvg=bright`, `rve=under`) as the default; B stays opt-in (K494). Done in dc96a82 (2026-10-15).

## K496 (Done 2026-10-15)

- **K496** · Tap preference (K479): Levi kept all three calls as built (the retraced run stays an ordinary choice, a tap inside both ribbons at a crossing goes outgoing, ARRIVAL_BIAS 1.5 for both pointers). Done in 8651d59 (2026-10-15).

## K488 (Done 2026-10-15)

- **K488** · The finish indicator's tap became a peek: zoom out to frame the exit, hold 2.5 s, ease back; the label says so. Done in 4454643 (2026-10-15).

## K483 (Done 2026-10-15)

- **K483** · Phone sheet font 13 px under SHEET_QUERY only (the side panel stays at 11). Done in 41d6d67 (2026-10-15).

## K482 (Done 2026-10-15)

- **K482** · Desktop panel: row-help labels are buttons only on coarse pointers and in the sheet (the desktop keeps the title tooltip, one Tab stop per row). Done in 41d6d67 (2026-10-15).

## K463 (Done 2026-10-15)

- **K463** · K5 R2's unrun checks under the perf lock (a9e8040 vs 2a688a6): fog phw=0 PASS (same-state cross-build 0 px; branch spread was capture noise, K390); cross-build threads round trip FAIL filed as K507 (capture transfer faithful, render differs). Done (probes only, HEAD 2a688a6, 2026-10-15).

## K471 (Done 2026-10-15)

- **K471** · K6-1's unrun checks: &phw=0 PHYS clear at rest on both hosts; the fabric/chase/reduced non-tug was a loop_shadow probe bug (pressed the entrance choice run), fixed in the probe; m2_input_ab's pins fixed (pluck clock, syncExplore, fogTime, waitStill) - controls now 0 px. Done in ced002e (2026-10-15).

## K507 (Done 2026-10-16)

- **K507** · K507 isolated: a9e8040-vs-b88376c round trip 0 px both ways (R2 cleared); the 43,385 px vs 2a688a6 bisects to K466's 2856678 (new `rve`/`rvg` defaults), and pins to 0 px with `&rve=under&rvg=soft` - intentional, not a code-move regression; follow-up K512. Done (probes only, this commit, 2026-10-16; evidence `.claude/probes/K5/R2/checks/k507/`, original pairing preserved in `checks/k463_c22_3166/`).

## K505 (Done 2026-10-16)

- **K505** · K5 M5 same-state pixel proof (e30edb8 vs 2a688a6, perf lock, scripted input): knot 0 px, fabric 0 px, fog 43 px vs 8,555 px control, threads load-state 0 px (post-move divergence in the same-build control's range); hook inventory identical (50 `__knot*` hooks, renderer prototype/own surface, 153 params, panel labels). No regression. Done (probes only, 2026-10-16; evidence `.claude/probes/K5/K502K505/`).

## K502 (Done 2026-10-16)

- **K502** · K5 R5 same-state pixel proof (b8d28ca vs c6444e6, perf lock, &phw=0): knot 0 px, fabric 0 px, fog 258 px vs 283 px same-build control, threads load-state 0 px (post-move divergence 572,889 px below its 604,864 px control - follow-camera non-repeatability, K428); rebuildFillets(true) on fabric 4.23 -> 4.30 ms mean (+1.6%), median 4.355 = 4.355 ms. No regression. Done (probes only, 2026-10-16; evidence `.claude/probes/K5/K502K505/`).

## K499 (Done 2026-10-16)

- **K499** · Gamepad support: d-pad + left stick (deadzone, eight sectors) feed the key picker as held keys, held-at-arrival like keys; A/confirm is a tap-class step (no mid-move queue). Pure mapping `src/ui/gamepad.ts`, lore GAMEPAD in `gameplay-moves.md`; unprobed on real hardware. Done in 15f1a00 (2026-10-16).

## K510 (Done 2026-10-16)

- **K510** · K5 M6: pointer input, auto audio and keys moved to `src/app/input_pointer.ts`, `auto_audio.ts`, `input_keys.ts` (pure move; tsc clean, 1333 tests, scripted-input A/B knot/fabric 0 px, fog/threads within same-build controls, k7_frames rest+drag within noise on both hosts). Done in 1161cd5 (2026-10-16).

## K509 (Done 2026-10-16)

- **K509** · K6-1 Q2 sleep-trip GEOM miss measured 0 px (knot fw=0 with worker, first-sleep shot vs after invalidate(), controls 0 px, before and after K6-2) - GEOM gating loses nothing. Done in 4e3781e (2026-10-16; evidence `.claude/probes/K6/K6-2/`).

## K513 (Done 2026-10-16)

- **K513** · Phone-pass frames gate: the 88-row flat strip was Android capture tiling (landscape surface 2125x1017 repeated every 1017 rows), not a blank render; `emulation.mjs` re-checks a strip at dpr 1 and frames then ran A/A 2 reps on 8fe3d20 within noise. Done (this commit, 2026-10-16; evidence `.claude/probes/K513/`, `.claude/probes/rounds/2026-10-16-65a7787/`).

## K480 (Done 2026-10-16)

- **K480** · Multi-run taps (Levi 2026-10-15): stage 2, the light - pulses and hover branch through short runs to `pulseReach` (`litArms` in route_plan.ts; `kPulseV` phases by global distance in shader + CPU mirror), and a hover lights the whole route its tap would take. Done (stage 2, this commit, 2026-10-16; stage 1 in 2bcf771; evidence `.claude/probes/K480/stage2/`). Residuals K500, look K515.

## K6 (Done 2026-10-16)

- **K6** · One frame loop driven by what-changed flags: K6-1 shadow flags, K6-2 skip-CPU (4e3781e), K6-3 (= K24) skip-draw/stop-ticker/30 fps rest cadence, screen-aware CAMERA scale bound, continuous `__knotLoop` + pre-load global, idle stamp refresh, diag `idle`. Done in c8156fe (2026-10-16; evidence `.claude/probes/K6/K6-3/`). Residual K516.

## K523 (Done 2026-10-16)

- **K523** · census2d ported census3a's `attributedUW` underWindows swap + `fadeModel` and an exit-aware MARKERS rule (K465's lifted exit passes at vis 0); m10 recipe 30/30 (was 17/29), joints' product side stays K268's K430 ramp after G3-1. Done in this commit (2026-10-16; `docs/design/K397.md` Stage 6 handoff).

## K522 (Done 2026-10-16)

- **K522** · census2d taught the measured flicker floor (hard diffs >1 level, `FLOOR_CLIP_PX` 23 from K519, edge/colour tolerance, contemporaneous restore references; first-frame diff is a drift report, K528). Done in this commit (2026-10-16; probe + docs only, evidence `.claude/probes/K76/stage2d/out_k522_m10e/`).

## K501 (Done 2026-10-16)

- **K501** · K481 by-length difficulty answered by Levi (2026-10-16): add a travel scale, tuned on the turn sim toward today's nine-cell catch rates, not a by-length-only retune and not shipping it deadlier; K481 stage 2 tunes it. Evidence `.claude/probes/K481/sweep_length_32.md`.

## K517 (Done 2026-10-16)

- **K517** · K385's branches answered by Levi (2026-10-16): ship (b) late enable in K307 stage 3 proper and file crbug (d); (a) was probe-only, (c) parked. Evidence `.claude/probes/K307/stage3/`.

## K399 (Done 2026-10-16)

- **K399** · G3-1's launch gates answered by Levi (2026-10-16): G3-1 before K268 item 4 and never beside it; a gap slot over 64 SAMP points strides at most 3, never a cut reach; GAP stays one slot a row, K398 clamps links. G3-1 unlocked.

## K519 (Done 2026-10-16)

- **K519** · K518's census leftovers attributed (no product bug; no `src/` change): visible cuts, hidden leaks, c214's restore and visitAll/off-again are one-level capture flicker (slot bytes identical off/on); JOINTS (2d) is census3a's attributedUW case; MARKERS i1 is K465's lifted exit by design; the 1,633 px attribution restore reads 0 px now. Done in this commit (2026-10-16; evidence `.claude/probes/K397/stage5/`, `docs/design/K397.md` Stage 5 handoff). Residuals K522, K523.

## K518 (Done 2026-10-16)

- **K518** · K397/K76 census ported after K6-3 (continuous `__knotLoop` + freeze of the per-frame slot re-derivation during mutation shots; stale PROOF_UNTIL default removed) and re-run on master: dots-cut PROOF PASS non-vacuous (32 shaped slots, 11,381 px, ghosts/under 0, dots p95 err 0.059). Done (probes + docs only, 2026-10-16; evidence `.claude/probes/K397/stage4/out_k518_m10c/`, `docs/design/K397.md` Stage 4 handoff). Residuals K519; phone/Levi link still owed under K397.

## K516 (Done 2026-10-16)

- **K516** · K6-3 phone cadence check: knot fw=0 draws 0/s at rest (ticker stopped), fabric ambient cadence 23.8 drawn/s (rAF p95 16.9 ms, smooth), continuous mode 60.2 / 44.0 drawn/s; load first sleep 10.5-12.9 s. Done in 5accab1 (2026-10-16; `.claude/probes/K516/results.md`). Residual K520.

## K514 (Done 2026-10-16)

- **K514** · Looks screenshots no longer tile with the phone sitting in landscape: `shotViewport` captures at a surface-fitting scale on the page's emulation CDP session (464x850 for 411x753). Done in this commit (2026-10-16).

## K76 (Done 2026-10-16)

- **K76** · Thread-reveal mode, stage 2: criterion 2 fixed (applyExploreGaps re-derives underWindows/pluck footprints from the last solve ungated slot data, no update() per move; phone gate2 fw=0: 0 updates/move, was 1-5), K362 start view widened to 2x(revealDistance+2), HC phone shot taken (capture tiles, K513 path). Done in 28f4c2f (2026-10-16; evidence .claude/probes/K76/stage2e/).

## K284 (Done 2026-10-16)

- **K284** · K74's sources credited (Pullen; Zhao and Marquez 2013) in `src/` and RESEARCH. Done in 83d4405 (2026-10-16).

## K402 (Done 2026-10-16)

- **K402** · K74 stage 3's questions, built as recommended (corridor 24, away flank, exit taper off; codec 152-155, never daily-exempt). Done in 83d4405 (2026-10-16).

## K270 (Done 2026-10-16)

- **K270** · K80 turns 3b diagnosed the lavender band: a stale pre-catch telegraph/glow frame at the catch site; turnCaught now re-syncs the minotaur in the same call. Done in 6d8bb4a (2026-10-16).

## K521 (Done 2026-10-16)

- **K521** · K74 stage 3 items 7-8 measured: prototype port byte-identical 640/640 (K109/K110 exception list empty); greedy bar fails on dailies 1-240 (gF median 2.86x, 20.0% within 1.5x vs the 15% bar) - owned by stage 4's search (K527), not a stage-3 retune. Done in c79bb74 (2026-10-16; evidence `.claude/probes/K74/stage3/out/results_k521.md`).

## K524 (Done 2026-10-16)

- **K524** · K80 turns 3b's real-phone contact sheet: shot 2026-10-16 on the real Pixel 11 at 411x753 (master bc1b4f9, PowerVR Vulkan; roam turn 2, hunt turn 47, caught turn 48, all checks pass). `.claude/probes/K80/stage3b/contact_sheet_real.png` beside the emulated sheet; frames + look notes in `shots/phone_real/` (probe `turns_phone_real.mjs`). Done 2026-10-16 (probe evidence only, no commit).

## K398 (Done 2026-10-16)

- **K398** · Link values clamp to the panel ranges (PARAM_RANGES in param_codec.ts: on encode, and in url_state's readers; the codec's decode stays lossless, hueShift/background sentinels/junctionBlend's floor keep their pins), so a gs 66+ knot link can no longer overflow the GAP texture. Done in this commit (2026-10-16).

## K346 (Done 2026-10-16)

- **K346** · A NaN displacement now raises the frame's max move (particle_system's Verlet loop), so maxMove reads non-finite and the physics halt fires on a NaN state. Done in this commit (2026-10-16).

## K314 (Done 2026-10-16)

- **K314** · Same defect as K436 (the watchdog comment now holds). Done in this commit (2026-10-16).

## K469 (Done 2026-10-16)

- **K469** · Same defect as K436. Done in this commit (2026-10-16).

## K454 (Done 2026-10-16)

- **K454** · Same defect as K436. Done in this commit (2026-10-16).

## K436 (Done 2026-10-16)

- **K436** · Regenerate clears the frame loop's halted flag on the main thread (lifecycle beginLoading/beginSettle), so a halted page recovers without a reload; K454, K469 and K314 were the same defect. Done in this commit (2026-10-16).

## K373 (Done 2026-10-16)

- **K373** · Boot fixes: safeAreaInsets is cached and read lazily on the first indicator update (was a forced layout at boot), and formatDayDate reuses one Intl formatter per locale. Done in this commit (2026-10-16).

## K526 (Done 2026-10-16)

- **K526** · Footsteps pan by screen x: KnotSynth gains a StereoPanner pan on pluck (clampPan), and the turn minotaur's footstep pans by its vertex's screen x (footstepPan in mino_feedback). Done in this commit (2026-10-16).

## K461 (Done 2026-10-16)

- **K461** · rt_page.mjs (and perf_batch/perf_attr via its default) now pass the realtime pair &fsr=0.3&fdr=40, not the turn pair. Done 2026-10-16 (probe only, .claude/probes/K114/stage2/; no commit).

## K500 (Done 2026-10-16)

- **K500** · The realtime chase's multi-run tap is page-probed: real clicks walk the whole route in order, uncaught, with the hover glow on the tapped beyond run (desktop; build 1bc13b4). Done 2026-10-16 (probe only, .claude/probes/K500/; no commit). Touch-press half is K529.

## K82 (Done 2026-10-16)

- **K82** · Manually override the daily maze for a given day. Done: folded into K531 (2026-10-16; frozen per-day override table, published days immutable).

## K323 (Done 2026-10-16)

- **K323** · Game folder / `gameMode` answered by Levi (2026-10-16, with K339): all recommendations taken. Done (answered 2026-10-16); Stage A (panel rebuild, codec 7) unlocked as K534.

## K339 (Done 2026-10-16)

- **K339** · The settings panel's audit answered by Levi (2026-10-16): all recommendations taken. Done (answered 2026-10-16); Stage A unlocked as K534, K340's nested-folder look follows (rec. look F).

## K210 (Done 2026-10-16)

- **K210** · Daily determinism answered by Levi (2026-10-16): past dailies reconstructible as (app version -> frozen PARAM_DEFAULTS) merged with per-day overrides; post-launch changes must not significantly alter previous dailies. Done (answered 2026-10-16); the implementation item is K531 (folds K82, launch prep).

## K366 (Done 2026-10-16)

- **K366** · The first-tap residual measured and attributed on the shipped K307 stage 3 build (a7e199e): the 35-54 ms frame reproduces only on fabric (39 ms, ripple off; ~50 ms first pointerup handling), so it is not a shader link (inferred first-pluck allocation / paint re-declare; no fix this stage). Done in a7e199e (2026-10-16); the fix is K535.

## K536 (Done 2026-10-16)

- **K536** · G3-1's browser verification: brute vs pruned 0 px on all 10 G1 links (phw=0) and on def/user/ring on the worker host; G1 census unchanged parent vs 93a231f (naked 0 on the clean set, overcut within ~1%); census2d 23/30 parent vs 24/30 G3-1 (same fail families, PROOF passes only on G3-1), census3a 21/30 on G3-1 within K537's pre-existing set; held still pluck (still:true) and routed web (6 moves) brute 0 px on both builds, cross-build diffs single-level casing edges (gt8 = 4 px); GAP GL readback GPU == CPU mirror exactly (25-texel rows, 4 links x worker + phw=0, gl.getError 0, no lost context); frame bench at rest unchanged (default p50 0.2 ms both, dense mean 5.32 vs 5.24 ms). Section cold compiles equal; the cold first-visible gap is K540 and the phone half is K539. Done 2026-10-16 (verification only, no code commit; evidence `.claude/probes/K8/G3-1/`).

## K534 (Done 2026-10-16)

- **K534** · Panel Stage A1 (K323 stage 1 + K339 merges, codec 7): `gameMode` (classic/minotaur/burn) in a new Game folder after Design, exploration in Game, Real time as a checkbox over `clock` (`clockOf`), burn as a mode, `minoPull` slider for `minoToward`, minotaur without off, confetti/deadEnds/snappiness/fire codec entries gone (density 0 = braided, amount 0 = none), K340 look F CSS, K263 closed. Golden dailies and K74 pins unchanged (no default moves a maze). Done in this commit (2026-10-16); the rest of Stage A is K541.

## K532 (Done 2026-10-16)

- **K532** · K527 answered in full by Levi (2026-10-16): all calls taken, every threshold a slider beside `greedyTrap`. Done in b728fbf (2026-10-16).

## K527 (Done 2026-10-16)

- **K527** · K74 stage 4 build half (`docs/design/K74_stage4.md`): greedy-trap search shipped H1-in-loop only behind `greedyTrap`. Done in b728fbf (2026-10-16).

## K481 (Done 2026-10-16)

- **K481** · Turns by length (toggle `minoByLength`, stages 1-3): stage 3 done in 610ef96 (K530); item complete - close or keep only the K545 look call. Done in 610ef96 (2026-10-16).

## K530 (Done 2026-10-16)

- **K530** · K481 stage 3: telegraph hover/press + wait tick, phone ticks/tint, toggle-off A/Bs. Done in 610ef96 (2026-10-16).

## K541 (Done 2026-10-16)

- **K541** · Panel Stage A2: remaining moves, word labels (at most 23 chars) on every row, desktop width 320 px, inventory rerun. Done in e77c974 (2026-10-16).

## K369 (Done 2026-10-18)

- **K369** · Favicon linked relatively (./favicon.svg) in index.html. Done in 2a42c8e (2026-10-18).

## K489 (Done 2026-10-18)

- **K489** · Dead finishIndicator.gate() hook removed (visible() composes the hold; never wired). Done in 2a42c8e (2026-10-18).

## K243 (Done 2026-10-18)

- **K243** · Paused instant intro draws no threads: beginSettle instant branch now draws its first frame. Done in 2a42c8e (2026-10-18).

## K161 (Done 2026-10-19)

- **K161** · Disk cleanup: profiles and 78 worktrees swept 2026-10-15; the last three worktrees, the empty folder and two dead branches went 2026-10-19 (`.claude/probes/K161/cleanup.log`). Profiles return until K150 lands. Done in this commit (2026-10-19).

## K551 (Done 2026-10-19)

- **K551** · Crossing gaps gone on every half-float GPU since 2026-10-18 (K320's split turned on by capability and drew no gaps on D3D11): the split stays dark, the warm-up follows the draw flag. Done in 7b8f068 (2026-10-19).

## K553 (Done 2026-10-19)

- **K553** · K320's split drew no gaps off dsf 1: the gap mask was sized in CSS px but read by gl_FragCoord in device px; gap_prepass sizes it in device px (fitGapTarget), guarded by gap_split.test.ts and k553_probe.mjs splitAssert. Done in be5a079 (2026-10-19).

## K558 (Done 2026-10-19)

- **K558** · Text crossings follow pen order (the later stroke over; penReverse, pnr=1, reverses it); maze and emblem crossings keep alternation. Done in 05c935b (2026-10-19).

## K552 (Done 2026-10-19)

- **K552** · Dailies draw no title thread by default; dailyTitleThread (dtt=1) draws it over the same maze (maze-form attempts, title moves off the share grid, the row disabled off a daily). Done in aa3106c (2026-10-19).

<!-- K812, K813, K815-K827, K833-K843: recovered 2026-10-27 from their commits; no ledger line ever parsed for them (LEDGERS.md inbox, 2026-10-23). -->

## K812 (Done 2026-10-22)

- **K812** · Preview win/loss effect buttons in the panel; threadLook hides fill-only Look rows. Done in 704e26bd (2026-10-22).

## K813 (Done 2026-10-22)

- **K813** · Border look keeps fill-area highlights; highlight colors/widths as params. Done in 0fdbafb3 (2026-10-22).

## K815 (Done 2026-10-22)

- **K815** · Junction fans draw outline only in border look (rim + flanks, seal silent). Done in e438bae6 (2026-10-22).

## K816 (Done 2026-10-22)

- **K816** · SDF ribbons behind rp=sdf (G3-2 steps 2-3). Done in 70e2fe12 (2026-10-22).

## K817 (Done 2026-10-22)

- **K817** · Gap search rounds negative kStart half up (K592). Done in 7dc79767 (2026-10-22).

## K818 (Done 2026-10-22)

- **K818** · Shape-injection param collection (K814 stages 1-3). Done in 43f0c443 (2026-10-22).

## K819 (Done 2026-10-22)

- **K819** · CannonSpread param (wider side-cannon fan) + backdrop/path colors join LOOK_KEYS. Done in d2ce8e94 (2026-10-22).

## K820 (Done 2026-10-22)

- **K820** · BorderWidth/borderColor/goldTextureStrength params. Done in 9aa64b6a (2026-10-22).

## K821 (Done 2026-10-22)

- **K821** · Panel order Maze before Game; End effects subfolder; Thread look above its rows; Path color beside the gold rows. Done in 1c161acc (2026-10-22).

## K822 (Done 2026-10-22)

- **K822** · Panel subfolders Text & emblem, Exit traps, Exploration, Burn race, Classic rules. Done in af3e6310 (2026-10-22).

## K823 (Done 2026-10-22)

- **K823** · Bespoke trefoil favicon/icon set + web app manifest (K36). Done in 8f1cc74b (2026-10-22).

## K824 (Done 2026-10-22)

- **K824** · Bespoke inline trefoil loader (K313 stage 1). Done in 63e70d45 (2026-10-22).

## K825 (Done 2026-10-22)

- **K825** · SDF ribbons get the thread-reveal explore variant. Done in 184127ef (2026-10-22).

## K826 (Done 2026-10-22)

- **K826** · SDF mitered silhouette at joints (sdMiterQuad). Done in 2f6d0ceb (2026-10-22).

## K827 (Done 2026-10-22)

- **K827** · Grab chase rate try key (gcr, K792) and the cap raised 0.6 -> 0.8 (K610). Done in 1db9f2dd (2026-10-22).

## K833 (Done 2026-10-22)

- **K833** · No disc rims inside border junctions; semicircle dead-end caps. Done in f99d4693 (2026-10-22).

## K834 (Done 2026-10-22)

- **K834** · Intro chrome gating on loader persistence + reset confirmation. Done in d5aefd25 (2026-10-22).

## K835 (Done 2026-10-22)

- **K835** · Path irregularity + excursion sliders (string sag, hand-drawn fills). Done in 16689838 (2026-10-22).

## K836 (Done 2026-10-22)

- **K836** · The cursive a as tangent attachments on the undisturbed oval. Done in 791a4f4b (2026-10-22).

## K837 (Done 2026-10-22)

- **K837** · Offset link-look chip below dropped mode badge. Done in 9477616a (2026-10-22).

## K838 (Done 2026-10-22)

- **K838** · A hint lasts until the next move; one hint at a time. Done in 7f683b43 (2026-10-22).

## K839 (Done 2026-10-22)

- **K839** · 'Show shortest path' checkbox draws the whole route. Done in 3199c9af (2026-10-22).

## K840 (Done 2026-10-22)

- **K840** · Fragile runs break at the ends too. Done in 0484e32f (2026-10-22).

## K841 (Done 2026-10-22)

- **K841** · The loader's followed rotation turns one way only. Done in 952e37b9, c62ea5f0 (2026-10-22).

## K842 (Done 2026-10-22)

- **K842** · Overlays dive where their thread passes under. Done in 8c82ff73 (2026-10-22).

## K843 (Done 2026-10-22)

- **K843** · Junction flares - fat at the junction, tapering away. Done in 387c373a (2026-10-22).

## K568 (Done 2026-10-20)

- **K568** · Confetti retune (Levi, 2026-10-20): the rain from the top lasts a bit longer; the finish spray gets smaller pieces, twice the top speed, a wider speed spread and twice the pieces. Done in 2550d4e (2026-10-20).

## K563 (Done 2026-10-20)

- **K563** · K552's C4, the title-loop walk: Levi (2026-10-20) took (a) as built and (d), a tree title, with K115's redesign (now in `docs/design/K115_stage9.md`, "No title loops"). Done in aa3106c (2026-10-20).

## K570 (Done 2026-10-20)

- **K570** · Spray gravity: the finish spray falls under gravity (Levi, 2026-10-20). Done in d63a45e (2026-10-20).

## K559 (Done 2026-10-20)

- **K559** · K115's glyph call 3: Levi took the looped hand with no spread turns, a junction and a dead-end spur where one would go (K115_glyphs.md section 11). Done in b7b8fa1 (2026-10-20).

## K561 (Done 2026-10-20)

- **K561** · K320 2c's pre-flip checks. Dropped: K550 kills the split, Levi's call (2026-10-20).

## K544 (Done 2026-10-20)

- **K544** · Phone timing for searched designs (round 2026-10-20): median 125 ms, p90 260, max 364 with greedyTrap on vs 67 ms off, 1.7x the desktop's median. Done in 4bd5bd4 (2026-10-20).

## K539 (Done 2026-10-20)

- **K539** · G3-1's phone half (round 2026-10-20): pruned = brute at 0 px, GL clean, no context loss; the head's 1.5-3.7x render cost went to K572. Done in 4bd5bd4 (2026-10-20).

## K447 (Done 2026-10-20)

- **K447** · The real-time fire on the phone (round 2026-10-20): escaped, 3 stars, 47.6 fps in the race vs 49.5 at rest; the burn costs about 2 fps (0.23 ms a frame). Done in 4bd5bd4 (2026-10-20).

## K572 (Done 2026-10-20)

- **K572** · The phone's render regression is G3-1's gap search (`93a231f`): 57 ms a frame on the phone where the old search cost 10; K320 stage 1 adds about 4 ms; K568's own confetti costs about 2 fps. Done in 71d4b6f (2026-10-20).

## K550 (Done 2026-10-20)

- **K550** · K320's gap split killed: its six code commits reverted, Stage 1 kept (211cc24); 0 px in 8 A/B cells, 27 of 29 programs byte-identical (two vertex shaders lose a dead vChain). Done in 38cedd0 (2026-10-20).

## K320 (Done 2026-10-20)

- **K320** · Split section-rgb: killed by K550 (revert 24ea5cb); Stage 1's slim kept (211cc24). Done in 24ea5cb (2026-10-20).

## K291 (Done 2026-10-20)

- **K291** · CI's actions moved to their Node 24 releases (checkout v7, setup-node v7, wrangler-action v4); the deploy passed on `ubuntu-latest` with no Node 20 warning, so no runner pin. Done in 776055c (2026-10-20).

## K337 (Done 2026-10-20)

- **K337** · Confetti shine: one light from the upper left; foil pieces flash, paper ones sheen (`cfh` strength 1, `cff` foil share 0.3); strength call K586. Done in aaff92b (2026-10-20).

## K470 (Done 2026-10-20)

- **K470** · No app-level WebGL context-loss handling: only `probe_hooks.ts` listens for `webglcontextlost`, to count losses. Dropped: duplicate of K456 (2026-10-20).

## K372 (Done 2026-10-20)

- **K372** · Fabric ?b's after-drag non-sleep is a same-chain collision limit cycle (fix K595, residual K596). Done in 061735b (2026-10-20).

## K456 (Done 2026-10-20)

- **K456** · A lost WebGL context: the loop suspends, a cover (message + Reload after 3 s) blocks input, the restore redraws exactly. Done in 88ecf93 (2026-10-20).

## K573 (Done 2026-10-20)

- **K573** · G3-1's phone gap search: step 1 (cec6d6a) plus step 2, a per-slot curvature stride (knot gs24 search 60.7 -> 19.3 ms on the phone; fixes K591). Done in 4c7f4db (2026-10-20).

## K591 (Done 2026-10-20)

- **K591** · The gap search dropped a gap run's tail past 65 SAMP points: fixed by K573 step 2. Done in 4c7f4db (2026-10-20).

## K90 (Done 2026-10-20)

- **K90** · Min bend radius (1a-1b merged b6635b4..be9cdba): ship, tune or stop (rec. stop; the design doc says tune, then ship)? Dropped: Levi 2026-10-20 (report card): stop. The bound stays parked, off and console-only; G3-2 builds on today's points (2026-10-20).

## K213 (Done 2026-10-20)

- **K213** · Before K90's bend bound ships: the min regression (hard clamp worsens 24 of 585 scans, soft 4; `k90_minrows.mjs`), `controlArcLengths`, tests and a CPU mirror, hit tests on moved samples, the phone's rebuild cost (`docs/design/K90.md`, Stage 1b handoff). Dropped: K90 stopped (Levi 2026-10-20), so the bend bound never ships (2026-10-20).

## K282 (Done 2026-10-20)

- **K282** · The HUD's stats have no explanation during play (only the end banners explain them). Dropped: Levi 2026-10-20: leave it; the end banners explain the stats (2026-10-20).

## K194 (Done 2026-10-20)

- **K194** · four defaults (pluck glow fallback, marker size 2, fire speed 0.6, stalker accuracy 0.3) and peakEstimate deduped (0.11-0.16 ms a tap). Done in e5ec489 (2026-10-20).

## K225 (Done 2026-10-20)

- **K225** · Levi 2026-10-20: the markers' default size (`markerSize`) goes 1.08 -> 2 (1.08 is about 5 CSS px on the phone). Done in e5ec489 (2026-10-20).

## K280 (Done 2026-10-20)

- **K280** · Levi 2026-10-20: the turn clock's burn race cools, `fireSpeed` 0.75 -> 0.6 with `fireDelay` 0 (real time keeps `fsr`/`fdr`). Done in e5ec489 (2026-10-20).

## K421 (Done 2026-10-20)

- **K421** · Levi 2026-10-20: the stalker's accuracy default (`minoStalkerAccuracy`) goes 0.45 -> 0.3 (0.45 caught 27.9% at 80% against a 20% target). Done in e5ec489 (2026-10-20).

## K603 (Done 2026-10-20)

- **K603** · `src/app/frame_loop.ts` (about line 307): `stepUnflagged = false;` sits after a `return`, so K6-1's observer flag never resets once set (predates K456). Done in e012cfe (2026-10-20).

## K410 (Done 2026-10-20)

- **K410** · The fire's FRONT and SMOLDER paint items into `paint_math`'s mirror and the parity tests, once K409 settles the look (K152 item 3; `K114_burn.md` 3b handoff). Done in cf70caa (2026-10-20).

## K599 (Done 2026-10-20)

- **K599** · `.claude/rules/render-explore.md` THE BURN (and a test comment) says the dark band draws under Char only; it draws under Gone too (K409's card). Done in cf70caa (2026-10-20).

## K290 (Done 2026-10-20)

- **K290** · Burnt threads, a toggle (Levi, 2026-10-14): `burnt` (`fbt`), gone (default: cut out of the reveal's pieces, so gaps close and fans drop the arm) or char (CHAR items in the explore programs). Done in cf70caa (2026-10-20).

## K578 (Done 2026-10-20)

- **K578** · While confetti falls, every frame redraws the whole maze (phone 60 -> 45 fps, K572, before K573). Dropped: the phone's fall is ~50 fps and not CPU-bound (a tenfold CPU cut gave +0.5 fps), and the cache never engages in the maze (PAINT_AMBIENT every frame). Branch kept; K634 (2026-10-20).

## K244 (Done 2026-10-20)

- **K244** · No junction-core plucks: auto plucks pick only drawn sites and a release in a core is silent (0 of 844 notes undrawn). Done in 56b8ebc (2026-10-20).

## K336 (Done 2026-10-20)

- **K336** · Side cannons and streamers (codec 178-180), with K186 (none under reduced motion, every banner throws). Done in afc47fc (2026-10-20).

## K186 (Done 2026-10-20)

- **K186** · K140's confetti calls: none under reduced motion, every win banner throws. Done in afc47fc (2026-10-20).

## K525 (Done 2026-10-20)

- **K525** · The telegraph lights the route's rims by default (mtl at codec 181; the line stays an option); follow-ups K649-K654. Done in 629c242 (2026-10-20).

## K637 (Done 2026-10-20)

- **K637** · The minotaur sim's 1.66 to 2.50 greedy catches is 83d4405 (K74 s3's trap-zone finish), intended; harness ruled out; 2.50 is the baseline (`.claude/probes/K637/`). Done in d25327b (2026-10-20).

## K653 (Done 2026-10-20)

- **K653** · syncMinotaur fog-bleed layer flip fixed (no lift-back while it bleeds): 0 moves in 208 syncs, was 209 of 209; K650 b and K645 a done (K653_checks.md Handoff). Done in 032e4e7 (2026-10-20).

## K139 (Done 2026-10-20)

- **K139** · collapse mode (cl, codec 190): every run collapses once crossed; finish and free; score = share collapsed against a 20k-step par; calls K681, residuals K682-K685. Done in a76071a (2026-10-20).

## K587 (Done 2026-10-20)

- **K587** · Confetti shine on the Pixel (round 2026-10-20): shine 0 vs 2 both 24% of frames over 25 ms, no measurable cost (`.claude/probes/K662/results.md`). Done in 5a0a7b4 (2026-10-20).

## K651 (Done 2026-10-20)

- **K651** · Pixel sheet for K525 rims (round 2026-10-20): red edges and the destination circle read well; the fog glow is a dim dot (K649). Done in 5a0a7b4 (2026-10-20).

## K644 (Done 2026-10-20)

- **K644** · Phone pass for K580 glyphs (round 2026-10-20): 16 stills at xh 2 and 3, all asleep by 5.9 s; the J smooth, no s2 regression; the a stem notch is K676. Done in 5a0a7b4 (2026-10-20).

## K646 (Done 2026-10-20)

- **K646** · Phone pass for K336 + K186 (round 2026-10-20): six banner paths show 1 burst each; frames flat in amount (23-26% over 25 ms, max 34 ms, hot and with audio on); daily paths 2b/3 and a quiet rerun in K687. Done in 5a0a7b4 (2026-10-20).

## K631 (Done 2026-10-20)

- **K631** · K244 on the phone (round 2026-10-20): auto plucks with nothing drawn 0 of 372 on the K244 builds (base 8 of 186); drawn releases 47 of 47; taps alike on both builds. Done in 5a0a7b4 (2026-10-20).

## K662 (Done 2026-10-20)

- **K662** · The phone sitting (2026-10-20, 20:06-20:50): parts 1-4 ran (K631, K646, K587, K651, K644 closed); Levi took the phone back before the daily paths (K687). Done in 5a0a7b4 (2026-10-20).

## K620 (Done 2026-10-20)

- **K620** · the glyph root paints as a blend of the stroke section colours from R to the spur at J (CPU mirror, KGEOM and KSTATIC data, GLSL); maze and burn moved 3-5 px of one level (the vertex block). Done in 0594ace (2026-10-20).

## K324 (Done 2026-10-20)

- **K324** · the real-time telegraph: lead, whole runs, ring on the real-time clock; uKTeleAt (K654); no line look over hidden thread (K652, K271); panel rows on both clocks. Done in af0f823 (2026-10-20).

## K697 (Done 2026-10-20)

- **K697** · maze_plan_identity and the physics_host lockstep test run near the 30 s timeout under parallel agent load (45 and 60 s a file loaded, 11 and 24 s clean): raise their timeouts before they flake an agent merge or CI (K324 s2 report). Done in d31ecd9 (2026-10-20).

## K675 (Done 2026-10-20)

- **K675** · K580 s3 partial round blends: the a J2 at xh 2 (113.5 deg) is only partly round (1.824 h to 1.389 h), the i joint sample at xh 3 (110.8 deg) barely. Done in 789c13b (2026-10-20).

## K676 (Done 2026-10-20)

- **K676** · Open-end crescents beside spur tips (the a stem bite, the notaper J bites, about 0.1 LU) in the K580 s3 fills-only raster; the Pixel shows the a stem notch by its foot disc too (K662). Done in b52cd63 (2026-10-20).

## K703 (Done 2026-10-21)

- **K703** · Overnight phone sitting 1: K687 paths 2b and 3 pass, K114 cut 15 of 15, the K324 s2 telegraph sheet (K695), K698 confirmed; Part 4 (K177) lost to an adb death. Done in 55b3efb (2026-10-21).

## K717 (Done 2026-10-21)

- **K717** · Phone sitting 2 (2026-10-21 00:04-00:55): kit silenced (K704), adb reconnect built (K709), lives, the walker, K177 and K687 ran; findings in K698, K715, K720. Done in 080d1ad (2026-10-21).

## K704 (Done 2026-10-21)

- **K704** · Phone kit links all carry snd=none (K578 kit, phone_conf, k578_confetti, lib717; K717) plus the GOTCHA in probes-phone.md; the app side is K720. Done in 43b8b66 (2026-10-21).

## K177 (Done 2026-10-21)

- **K177** · Minotaur indicator on the Pixel (K717): shown at the edge; a real tap frames the minotaur (scale 31.6 to 7.5 in 0.9 s), holds past 3 s, and the follow camera eases back by 5 s. Done in 080d1ad (2026-10-21).

## K687 (Done 2026-10-21)

- **K687** · Quiet confetti cell (K717, build c9de592, thermal 0, audiobook paused): 97 of 308 frames over 25 ms (31%, none over 34) vs 23% hot and playing (K662), so neither explains the misses; the cost is K645. Done in 080d1ad (2026-10-21).

## K708 (Done 2026-10-21)

- **K708** · lives and sword sims: 3 hearts bite only blind real-time play; at swordMoves 8 the sword is a breather (slays in 0.5% even for a seeker); K708.md Handoff. Done in c7bcf22b (2026-10-21).

## K720 (Done 2026-10-21)

- **K720** · sound off opens no audio: no AudioContext until sound is on and something plays (plucks, song, snore; the minotaur sounds now obey Muted and none too); switching sound on works without a reload; K720.md Handoff. Done in 389a8ce1 (2026-10-21).

## K643 (Done 2026-10-21)

- **K643** · lintGlyph takes the taper part; bulge and crotch probe flags; both bounds kept (taperBulgeLU 0.01; forkMaxLU 1.2, crotches proven to 0.79 LU). Done in adc6535b (2026-10-21).

## K726 (Done 2026-10-21)

- **K726** · Phone sitting 3 (02:16-03:02, tested build dbd95f5b): the K718 glyph pages and sheets, the sword on real touches on both clocks (0 failures), K720 silence verified (0 AudioContexts); sword toasts over the pad went to K698; `.claude/probes/K726/out/`. Done in dbd95f5b (2026-10-21).

## K698 (Done 2026-10-21)

- **K698** · Toasts clear the bottom controls (src/ui/toast_place.ts: 10 px above the highest control in their column, re-placed on resize; controls found by class km-control and the known control classes); with K713: the walker glow, no move pad in Lead or Delay, par at most P for an upper-bound Lead par. Done in 2f8f8346 (2026-10-21).

## K713 (Done 2026-10-21)

- **K713** · K114 walker leftovers: the walker glow (K739 asks Levi about its size), no move pad in Lead or Delay, par at most P for an upper-bound par; in K698. Done in 2f8f8346 (2026-10-21).

## K749 (Done 2026-10-21)

- **K749** · Phone sitting 4 (04:23-04:41, tested build cdd3ed53): K698 toasts clear every control on real touches (settled gap 9.9 css px, none cut off); ice slides and both color rules pass with backtracks; sprint passes on both clocks; K738 confirmed as a real overlap and K744 blips seen at real size; `.claude/probes/K749/out/`. Done in cdd3ed53 (2026-10-21).

## K767 (Done 2026-10-21)

- **K767** · Phone sitting 5 on real touches (turnstiles, hidden runs, the beat rider): all three play; found the beat-plus-hunter catch bug (K774) and the hidden runs HUD overflow (K775); K764 unsettled; sheets in .claude/probes/K767/out/. Done in 045ec6cb (2026-10-21).

## K764 (Done 2026-10-21)

- **K764** · A press on a hidden, burnt or cut run grabs and tugs the unseen thread instead of panning, which gives its position away (from the code: `grabAt`/`onThread` in `src/app/input_pointer.ts` skip none of them; fix: skip them there). Dropped: not reproduced (K138 s3, desktop, both hosts): a press on an unrevealed hidden run pans, since every unseen span reaches the ribbons as explore pieces (exploreOn true) and the pickers skip it; cut, broken and burnt runs share that code; touch goes to K784 (2026-10-21).

## K774 (Done 2026-10-21)

- **K774** · Beat rider catches land exactly once (moveAlong lands a pending catch before the next departure; test/app/beat_catch.test.ts). Done in 2d0ffd69 (2026-10-21).

## K777 (Done 2026-10-21)

- **K777** · Refreshed the open-work report (K585) to v7: 68 decision cards (41 confirm, 25 open), 18 tests to mark and a What changed block, built from the ledger at c6d2a3d8; pipeline and gaps in the `docs/design/K777.md` Handoff. Done in 025ecce8 (2026-10-21).

## K793 (Done 2026-10-21)

- **K793** · Settings panel search (fuzzy over row names, tags, folders and options) with collapse and expand all. Done in 9b2a4ea7 (2026-10-21).

## K795 (Done 2026-10-21)

- **K795** · Panel rows for every param, the beat timing toggle and four tunables. Done in d338bab4 (2026-10-21).

## K794 (Done 2026-10-21)

- **K794** · Walked gold stays gold (the gold derives from the taps). Done in d508d6d3 (2026-10-21).

## K796 (Done 2026-10-21)

- **K796** · String burns away with its thread in the burn race (burntAt in explore_view.ts; drawYarn hides burnt stations). Done in 48468919 (2026-10-21).

## K798 (Done 2026-10-21)

- **K798** · Border-at-a-time intros (edges / edgesAll sequences). Done in 903d7cbb (2026-10-21).

## K799 (Done 2026-10-21)

- **K799** · The traveled path's look (goldWidth + goldTexture). Done in c26d5cf4 (2026-10-21).

## K800 (Done 2026-10-21)

- **K800** · Looks set by the link (LOOK_KEYS exempt; Link look chip). Done in 7e97bc4b (2026-10-21).

## K828 (Done 2026-10-22)

- **K828** Loader params: loaderSpeed/loaderMove (codec 243-244, LOOK_KEYS), gap/threadWidth/pathColor/backgroundBase drive the loading trefoil, keep-loading-animation preview switch. Done in 32bc3d67 (2026-10-22).

## K829 (Done 2026-10-22)

- **K829** The tapered glyph root leans onto its swept-disc envelope (K718 call 1: the a's-J 0.031-0.059 LU scoop; `gln=0` keeps the square offset for A/B). Done in 238a78a3 (2026-10-22).

## K792 (Done 2026-10-22)

- **K792** · A try key for the K610 grab chase rate: `?gcr=` (0, 2] sets PhysicsTuning.grabChase (default in MAX_SLIDE_GRABBED). Done in 1db9f2dd (K827) (2026-10-22).

## K36 (Done 2026-10-22)

- **K36** · Add to home screen: a trefoil icon set from the loader's geometry (favicon.svg, icon-192/512, apple-touch-icon, manifest.webmanifest); template leftovers deleted. Done in 8f1cc74b (K823) (2026-10-22).

## K852 (Done 2026-10-23)

- **K852** · Loader motion dropdown + loader-only look params (Levi, by 2026-10-23: the move param becomes a 3-way dropdown and the loader gets its own gap/thread-size/colors/fill/marker params, separate from the maze's): `loaderMove` gains `"above"` (codec-appended option; old links unaffected) - the threads still move around the centered marker, but the knot turns so its strand centroid (arc-weighted, `shapeCentroid`) stays directly above the marker every frame (exact angle per frame via `rotationForCentroidAbove`, accumulated continuously, no following lag). New codec-appended params (defaults reproduce the pre-K852 drawing exactly): `loaderGap` 0.6, `loaderThreadWidth` 0.42, `loaderThreadColor` #eccc41, `loaderBgColor` #151b28, `loaderIndicatorSize` 1, `loaderFill` solid/outline/flat, `loaderTrail` 2.6 - `loaderCfgFromParams` no longer reads the maze's gap/threadWidth/pathColor/backgroundBase, so tuning the maze's look no longer dresses the loader (the pre-K852 loader on an old link with a non-default maze look now shows the loader defaults instead; accepted, recorded here). Marker size scales the head glyph and its K851 dive margin in both moving modes and head mode. Verified: full suite 2306 passed; probe `.claude/probes/K852/` - pixel centroid in `above` mode x≈320-324 vs marker 319.4 in every frame (maze control wanders ±130 px), marker still dives 2/8 frames, flat/outline/pink stills + Loading rows in the DOM. Done in 405320d3 (2026-10-23).

## K853 (Done 2026-10-23)

- **K853** · Loader fourth motion + speed cap (Levi, by 2026-10-23): `loaderMove` gains `"spin"` (codec-appended) - the knot's centroid stays pinned at the screen centre, the knot spins around it (exact rotation per frame via `rotationForHeadBelowCentroid`, accumulated continuously), and the marker stays directly below the centroid at the head's own distance, diving at under crossings as in the other modes. Loading-speed range max 3 -> 9 (x3, Levi). Verified: geometry tests (below-centroid rotation + duality with the above mode), full suite 2307 passed; probe `.claude/probes/K852/check_spin.mjs` - pixel centroid pinned ~(322, 307) of 640 across 8 frames, marker x≈319.5 riding y 378-490 below centre. (Headless probes must seed `knotmaze.motion=full`: headless Chrome reports reduced motion and the boot then never spawns the loader worker.) Done in 8e8199a3 (2026-10-23).

## K854 (Done 2026-10-23)

- **K854** · Border-mode junction outline, fixed as measured (Levi, by 2026-10-23: borders still ran across junctions and around them "awful"; probes `.claude/probes/K854/`, classifier = K849's silhouette judge upgraded to joinery's exact armReach + cubic rim, physics frozen `phy=0` so geometry can't drift mid-measurement): (1) the ribbon side-cut window now reaches the FLANK TIP (`max(capsule-exit, armReach - 0.05)` in joinery's entries; K849's capsule-exit alone was 0.39 world vs the 0.97 tip at cr 3 - the border redrew beside every rim: double strokes + interior spokes; the -0.05 overlaps the rim's tangent departure so the two solid strokes merge); (2) the fan rim band is SOLID (it was a `smoothstep(0.05, 0.95)` gradient across the whole band = pale crescents beside the ribbons' solid strokes), as wide as the ribbons' band (`borderWidth x casingHalf`), inset PERPENDICULAR to the rim (the apex-ward inset collapsed the band to a point at tips), with an outer ring so the band straddles the rim line like the ribbons' band straddles their edge (drawn only in border look; `vLook 2`, discarded otherwise - knot-mode byte identity stays green); (3) rim tips carry the arc's own flank value (0.75) and the flank fade steps in ~1px at 0.79, so arcs land on the borders instead of fading short or tonguing where the rim doubles back along the edge. Numbers (seed 3, core = junction disc, "interior" = stroke >0.05 world inside the union silhouette): ji96 937->620, ji100 833->566 (strip, upgraded oracle; fan-owned share at ji100 89->49), ji144 590->359; SDF path 1562/1589/1110 -> 1226/1259/719 (still worse than strip - pre-existing: SDF ribbons draw wider than the strip silhouette; the flip stays Levi-gated). Full suite 2307 passed incl. byte identity; K320 junction-frag budget raised 29,940 -> 30,650 with the measured note. RESIDUALS: deep strokes owned by ribbons at CROSSINGS just outside the junction core (crossing gap windows, the K849 class - not the junction outline; visible in classifier deep counts ji100 170), and ~0.03-world tip notches at 300px/world inspection zoom (subpixel at playing zoom). Border islands between a junction cut and a nearby dive gap remain by design (they are silhouette there) and now connect at both ends. Done in 3a8fde68 (2026-10-23).

## K855 (Done 2026-10-23)

- **K855** · Loader marker clips partially at crossings (Levi, by 2026-10-23: only the portion overlapping the thread/gap clips; the rest keeps rendering): K851's whole-glyph dive (hide while inside gap + radius) replaced by an even-odd canvas clip: the band along the OVER pass's line through the crossing, half-width casing/2 + gapSamples x sin(crossing angle), cut out of the glyph in all four motion modes (device px in the moving modes, world units inside the head-mode transform). New pure geometry: `TrefoilShape.crossings` (under pass's arc/point + both headings) and `nearestUnderCrossing`, both tested. Verified: frame bursts in maze mode now show marker white counts between full (1844) and 0 (355..1765, 10 partial frames of 60) instead of binary full/gone, stills `.claude/probes/K854/clip/`; full suite 2309 passed. (At the exact crossing centre the band is wider than the glyph, so it still fully covers there - that IS the overlap.) Done in df32e1d2 (2026-10-23).

## K856 (Done 2026-10-23)

- **K856** · In-game markers clip partially at crossings, same rule as the loader's K855 (Levi, by 2026-10-23: "and the in-game markers should behave the same"): the head's and minotaur's MarkerMesh discs are cut by a band along the over pass (only the overlapping slice; the K842 whole-marker alpha dip is retired for these two). `RibbonRenderer.underClipBand(chain, arc, rWorld)` measures the strip (over casing/2 + gap x sin(crossing angle), the K855 form) at the under crossing nearest the marker's arc; `MarkerMesh.setClipBand` converts it to the disc frame (`src/render/clip_band.ts`, pure + tested) and MARKER_FRAG discards inside it. The band's shader half length covers every disc fragment so the across test alone decides (a fixed length let fragments escape at shallow angles). Station markers (start/exit/sword/extras/ticks) sit at vertices and keep the old rule. Verified: `test/render/clip_band.test.ts` (7 tests), full suite 2316 passed; probes `.claude/probes/K856/` - head: 865 band frames in bounded runs while walking seed 7's solution, white-core counts 39 (deepest) / 209-270 (partial) / ~520 (whole); burst21 shows the head sliced along the over thread with the rest rendering; minotaur (turn clock): 1707 band frames, mino_burst2/6 show the disc cut along the pink over thread. Done in 54556322 (2026-10-23).

## K857 (Done 2026-10-23)

- **K857** · Borders running across junctions (across the joining thread's end), fixed (Levi, by 2026-10-23, after K854): ROOT CAUSE - joinery skipped every wedge flatter than FILLET_MAX_WEDGE (2.6 rad ≈ 149°): no rim AND no side-cut. That skip is only correct between one chain's own two arms (the near-straight pass-through side, whose ribbon already draws both edges through). A wide wedge between DIFFERENT chains is a real outline corner: skipping it left both facing ribbon edges uncut, so the through thread's border ran straight across the joining arm's mouth. Audit (`.claude/probes/K857/audit.mjs`, frozen seed 3): 5 such junctions of 166 (gaps 150-163°). Fix: the skip now requires `A.chain === B.chain`; wide different-chain wedges get flanks, rim and cuts like any other wedge (one line in `src/render/ribbon/joinery.ts` + comments). Verified: cut entries at j164 flip to left/right true on the previously uncut flanks; the before/after pixel diff at j164 (792 px) is exactly the removed cross-mouth stroke with the rim completing the outline (`.claude/probes/K857/out/j164_diff_crop.png`); same class fixed at a neighbour junction in j110's frame. Classifier (K854 oracle upgraded to mirror the new skip rule, baseline rebuilt via stash): j164 boundary 1048 -> 1250 (outline completed), interior 598 -> 557; j110 interior unchanged (its deep pixels are the crossing-window class). No regression at the K854 trio: interior 620/566/359, identical to K854. Full suite 2316 passed; fill look at j164 shows no fan bulge. The K854 residuals stand (crossing-gap-window strokes near junctions; SDF path still denser, gated). Done in 91bc9b49 (2026-10-23).

## K859 (Done 2026-10-23)

- **K859** · Rim curve extracted and measured; the research's premise corrected (curves research §3.2): the wedge rim's math moved verbatim into pure `src/render/ribbon/rim_curve.ts` (pinned by `test/render/rim_curve.test.ts`, frozen-maze diff vs the pre-extraction build = 0 px). Measurement overturned the plan: the corner-projection cubic (K846, "tangent rims") fires only when the edge-line corner lies beyond BOTH flank tips along their tangents - at cuspRadius 3 that needs wedges under ~29°, and on the frozen seed-3 maze the projection is negative on at least one side at 392/392 wedges (`.claude/probes/K859/fallback_count.mjs`, spot-checked ji0: tips ~0.59 out, corner ~0.25). The de-facto rim is the quadratic through the corner (union-outline-exact; G0 joins softened by K854's straddling band). A tangent-Hermite replacement (arc-fit lengths, G1 by construction) was implemented, unit-tested, and measured WORSE - outward bulge overshooting into neighbouring threads at tight junctions, 163k px churn on the frozen maze (`.claude/probes/K857/out/old_site1.png` vs `k859_site1.png`) - so it stays out and `rim_curve.ts` documents why. `rimCurvePoints` is the seam for the next candidate (a biarc through the corner region). Curves §3.1 was already shipped semantics (K854/K857); §3.3 (field-shaded border band) remains deferred insurance. Full suite 2320 passed. Done in badb6bd9 (2026-10-23).

## K860 (Done 2026-10-23)

- **K860** · Cursive fairness measurement (cursive research shortlist 1, measurement half): new pure `src/core/glyphs/glyph_fairness.ts` (K108-exact: densePath's signed curvature only) reports per path: min radius, curvature sign flips (deadbanded), monotone-κ pieces (swing-split), total κ variation, excess variation (ripple the piece skeleton cannot explain), max |dκ/ds|; `FAIR` targets (0 flips / ≤3 pieces / ≤0.004 excess) as a report, not a lint gate; synthetic tests (straight/arc/S/wiggle/jittered arc) in `test/core/glyph_fairness.test.ts`. Measured on the shipped K850 data (`.claude/probes/K860/measure.mts`): lint-clean (0 errors xh 2/3) but measurably unfair - a body: 5 sign flips, 10 pieces, excess 0.0339, minR 11.2 GU; a spur: 4 flips, 8 pieces; i body: 4 flips, 6 pieces, excess 0.0085; i stem spur clean (1 deadband flip). Intrinsic flips (entry blend, exit/bottom sweeps) account for ~2 of the body's - the rest is the lumpiness Levi rejected, now a number. Re-authoring registered as K861 with per-path targets pre-registered from this measurement. Done in a00fb6d5 (2026-10-23).

## K830 (Done 2026-10-23)

- **K830** · Junction corner style (Levi, 2026-10-22): one `cornerRoundShare` slider (`crs`) that rounds broad gaps first and keeps narrow points sharp; stills `.claude/probes/K830/`. Done in a89f8203 (2026-10-23).

## K831 (Done 2026-10-23)

- **K831** · Cursive a/i redesign (Levi, 2026-10-22), with its follow-up after Levi rejected the first stills (`docs/design/K831.md`). Done in 1c6eb062 (2026-10-23).

## K832 (Done 2026-10-23)

- **K832** · SDF + border residuals (Levi, 2026-10-22): SDF gaps bound to the scene's gap table, junction interiors cut in the border look, SDF border darkness; the G3-3 SDF-by-default flip stays gated on Levi's phone look. Done in 4b02e2dc (2026-10-23).

## K592 (Done 2026-10-22)

- **K592** · Gap search rounded a negative kStart the wrong way: kStart can go negative (ring seam crossings, pinned in gap_mask.test.ts), and its three decodes use floor(x + 0.5) now (K817). Done in 7dc79767 (2026-10-22).

## K862 (Done 2026-10-26)

- **K862** · G1 fillet rims (two Hermite halves through the old rim's midpoint). Dropped: never committed; parked at 060151d7 (`park/muse-2026-10-26`), superseded by K868 (2026-10-26).

## K864 (Done 2026-10-26)

- **K864** · K862 follow-up: cosine-warped rim samples, per-side side-cut windows. Dropped: never committed; parked at 060151d7 (`park/muse-2026-10-26`), superseded by K868 (2026-10-26).

## K865 (Done 2026-10-26)

- **K865** · SDF union-field junction border, ?sfb=1. Dropped: superseded by K868; never committed, code parked at 060151d7 (branch park/muse-2026-10-26) (2026-10-26).

## K866 (Done 2026-10-26)

- **K866** · Global union-field border, ?fbd=1. Dropped: superseded by K868 (its global union fused crossings too, then un-fused them with gates); never committed, code parked at 060151d7 (branch park/muse-2026-10-26) (2026-10-26).

## K861 (Done 2026-10-26)

- **K861** · Fair re-authoring of a/i against K860's targets. Dropped: rejected by Levi ('they are bad'), superseded by K863's clean slate; its re-fit (c6e1c326) stays the live a/i data until K863 lands (2026-10-26).

## K858 (Done 2026-10-26)

- **K858** · Research adoption round: curves 3.2 became K859, cursive K860/K861; curves 3.3 (one field-shaded border) is now K868. Done in badb6bd9 (K859) and a00fb6d5 (K860) (2026-10-26).

## K869 (Done 2026-10-26)

- **K869** · K868 S1a: the scene exporter (`__knotSceneExport`, `scripts/export_scene.mjs`) and 21 real scenes (65 variants) for S1b. Done in 329324f3 (2026-10-26).

## K870 (Done 2026-10-26)

- **K870** · K868 S1b: the CPU oracle (`src/render/field/geom.ts`, `oracle.ts`, `checks.ts`), checks 1-9 and 11, 12 synthetic scenes, contact sheets A-D. Done in 7b278662 (2026-10-26).

## K882 (Done 2026-10-27)

- **K882** · K868 S2b, only if K881 picked G2: why both G2 curves cross a side at acute corners. Dropped: K881 kept G1 (2026-10-27).

## K879 (Done 2026-10-27)

- **K879** · K863 tracer v2: crossing repair where a letter crosses itself, and the eight answer combinations for K878. Dropped: superseded by K886; v2 was delivered untracked (`.claude/probes/K863/trace/out5*`, all 13 crossings true X) and never uploaded (2026-10-27).

## K874 (Done 2026-10-27)

- **K874** · K868 S1b sheets B and C. Answered by Levi (2026-10-27): B, the oracle's look is right but misses some borders; C, the corner rule is taken and the `cr` slider stays, now scaling the approved corner. Both go to K883.

## K878 (Done 2026-10-27)

- **K878** · Cursive trace v2's three questions. Answered by Levi (2026-10-27): ss02's `p.jmc` (the retraced stem, with an exit and no pen lift), joins generated per letter pair, the font's proportions at x-height 120; K886 builds v3.

## K881 (Done 2026-10-27)

- **K881** · K868 sheet E: G2 corners against G1's rolling-ball arcs. Answered by Levi (2026-10-27): "In sheet E, I don't see any difference with G1 vs the others"; G1 stays, K882 dropped.

## K883 (Done 2026-10-27)

- **K883** · K868 oracle: the K883 span rule (no group holds both passes of a crossing) and the `cr` mapping; missing border samples 1540 to 208; follow-ups K891, K898-K900. Done in 972228b5 (2026-10-27).

## K886 (Done 2026-10-27)

- **K886** · K863 cursive v3: letter bodies with join frames, G2 connectors per letter pair, template and word sheet. Done 2026-10-27 (no commit; outputs in `.claude/probes/K863/trace/out6/`, template on Drive `K863/`; follow-ups K901-K903).

## K891 (Done 2026-10-27)

- **K891** · K883's sheets B2 / F / worst12. Answered 2026-10-27: B2 shows about twice the blue-marked misses (census undercounts; K900 redirected), F lgtm (cr 0-6, default 3).

## K893 (Done 2026-10-27)

- **K893** · Phone round 2026-10-27b: G3-1 undone at head by hand wins 14.5 / 15.9 / 11.2 ms (dense / max-fabric / knot) but is not clean; the week's steps are K573 1b (knot -21.4), K620's root GLSL (+22.6 max-fabric) and K854's outline (+15.3). Done in 6319be72 (2026-10-27).

## K900 (Done 2026-10-27)

- **K900** · Oracle holes: crossing 292 fixed (same-chain joins refused, crossing cut at L + h), census positions, two independent checks (geometric truth, image free ends), sheet B3; handoff in its brief. Done in cd025b84 (2026-10-27).

## K902 (Done 2026-10-27)

- **K902** · Cursive v4 (probe-only, untracked `.claude/probes/K863/trace/` `out7/`): join frames by a walk to the font's connector (smooth-end angle mean 22.1 -> 4.7 deg), calibration mean 3.218 -> 2.175 u, test-word pairs over 4 u 22 -> 10, a's fused entry (0.3 u); r after high exits and the variants measured; two-mode design in its brief's ## Results. Done in 482f259 (2026-10-27).

## K910 (Done 2026-10-27)

- **K910** · K900's sheet B3: do the magenta free border ends cover every missing border on muse_hash? Answered by Levi (2026-10-27): "Yes, I think so"; the free-end image check judges K909.

## K905 (Done 2026-10-27)

- **K905** · Root paint GLSL compiled out unless a root is drawn (K_ROOT): phone render sync -18.9 dense, -25.7 max-fabric, -12.3 ms knot; pixels unchanged. Done in e2d379ca (2026-10-27).

## K909 (Done 2026-10-27)

- **K909** · Geometric junction groups behind groups: "geo" (free ends 228 to 227, so k883 stays the default), truth geo's crossing order, the hookLook switch and sheet G; leftovers in its handoff. Done in 5d85a213 (2026-10-27).

## K907 (Done 2026-10-27)

- **K907** · The phone kit tracked: scripts/phone_pass/ (12 files with headers), tested on the phone in round 2026-10-27c; k539_g31.mjs and pixdiff_g31.mjs only parse-checked. Done in 9383defc (2026-10-27).

## K906 (Done 2026-10-27)

- **K906** · Phone round 2026-10-27c: T1 = K525's TELE paint item (`9d23dab1`, dense +11.0 ms), T2 = K137's fray (`d8675df1`, dense -13.1 ms); `docs/design/K156.md` round 27c. Done in 9383defc (2026-10-27).

## K904 (Done 2026-10-27)

- **K904** · Cursive v5: a, c, d, g, o and q fused at 60 u, the high entry mode, every split a G2 blend (peak curvature ratio max 120.5 -> 4.8), r after a high exit both ways; steps 4-5 moved to K916. Done in 0d0e8797 (2026-10-27).

## K901 (Done 2026-10-27)

- **K901** · Cursive: r after a high exit dips, as the font's does (Levi: "dip"); `docs/design/K863_trace.md` ## Levi's calls. Done in ebf1fef2 (2026-10-27).

## K915 (Done 2026-10-27)

- **K915** · Borders from the visible surface: oracle `ink` surface and label (free ends 228 to 100 on the real scenes, extra ink 71 to 94; d1-d4 close with angular cuts), `hookLook` seam, form B rejected, S3 as two passes, sheet H; verdict adapt; follow-ups under K868. Done in 150ac009 (2026-10-27).

## K918 (Done 2026-10-27)

- **K918** · K909's oracle leftovers (extra ink, #16's group on top, sheet F's spur, hairlines, seam and speck, S3's far pieces, geo's shorter spans). Dropped: superseded by K924: K915's label ink removes S3's far pieces and most group-on-top ends; the rest moved to K924 (2026-10-27).

## K916 (Done 2026-10-27)

- **K916** · Cursive v5.1: whole-stroke fairing (`--split fair`), leads into a/c/d/g/o/q from the left, the join refit, the K917 sheet; leftovers in K925-K928 and K917. Done in fc44d084 (2026-10-27).

## K917 (Done 2026-10-27)

- **K917** · Cursive junction heights. Answered by Levi (2026-10-27): "sgtm"; 60 u for a, c, d, g and q; o at 86 u, chosen on the sheet ("Seems better than the other two sets"). `K863_trace.md` ## Levi's calls. Done in eae3a581 (2026-10-27).

## K923 (Done 2026-10-27)

- **K923** · S3's Pixel bench (K868): as specified 4.8-5.5 ms at fit and 2x, over the 4 ms budget; with a screen-space LOD and a packed 32-bit label 1.6-2.7 ms at every zoom (p95 at most 3.43); a disc search 4.5-6.75 ms against G3-1's 24.5-48. `K923_s3_bench.md` ## Handoff. Done in 4dbd9e98 (2026-10-27).

## K922 (Done 2026-10-27)

- **K922** · K868 stage: depth over the whole overlap, endSnap (a float bug; real free ends 105 to 83) and extent part, behind switches that default off; sheet I. Brief ## Results, ## Handoff. Done in f8881166 (2026-10-27).

## K925 (Done 2026-10-27)

- **K925** · Cursive v5.2: the a/c/d/g/q dip fixed (eye check a 9.27 to 1.91, q 8.09 to 1.92), one eye scale, o's junction at 86 u (its joins stay inside the font's fill). `K925_cursive_v52.md` ## Handoff. Done in 05ccdb2f (2026-10-27).

## K924 (Done 2026-10-27)

- **K924** · Label ink artifacts traced to their rules (M1 cap cut, M2 fill over a foreign tube, M6 fill z, M3 tie; S, a crossing inside a cluster, is a K868 design call); five diagnostic flips in OracleParams, off by default; rule changes ranked. `K924_label_artifacts.md` ## Results, ## Handoff. Done in 1f48441b (2026-10-27).

## K930 (Done 2026-10-27)

- **K930** · Cursive v5.3: few-node G2 strokes (m 157 to 26 nodes, a 109 to 19; bodies a median 13 nodes, within 0.94 u of v5.2); the `--from-svg` hold is prototyped, not wired (K944). `K930_cursive_smooth.md` ## Handoff. Done in 8d5cb66e (2026-10-27).

## K929 (Done 2026-10-27)

- **K929** · Cursive: a word-final e draws its exit, cut where it has risen as far as the m/n/y/d tails (51.1 u, ending 1.46 u from the font's exit; the cut rule is K950). Done in e1c9ad64 (2026-10-27).

## K926 (Done 2026-10-27)

- **K926** · Cursive v5.4: e's two high entries from the font (o entry after b o v w, g entry after c g j y z; be 31.17 to 2.89 u off the font's connector, ve 31.17 to 3.46, ze 12.45 to 2.05), en 7.08 to 1.15 u, er 8.35 to 2.36. `K926_cursive_e.md` ## Handoff. Done in e1c9ad64 (2026-10-27).

## K940 (Done 2026-10-27)

- **K940** · Label ink rule fixes behind switches, all off (`labFill: "yieldOrder"` with `labYieldChain`, `labCapReach`): the crossed yield form is right where plain yield was 82% wrong; change 2 hides crossing lines. Sheet J and S's crops. `K940_label_fixes.md` ## Results. Done in c8e9f622 (2026-10-27).

## K934 (Done 2026-10-27)

- **K934** · K868 re-count: the free-end check counts runs of ink (31 free ends, not 83); the settled rules are the oracle defaults (K942); extent part; sheet K at play size. Done in 5bbe3790 (2026-10-27).

## K942 (Done 2026-10-27)

- **K942** · Label ink's settled rules are the oracle's defaults (the crossed yield order, unit-tested; labTie "surface"); its other switches removed. Done in 5bbe3790 (2026-10-27).

## K928 (Done 2026-10-27)

- **K928** · Cursive: `--split fair` is the default (v5.5); reading Levi's edited template as drawn is K944. Done in d8e369a8 (2026-10-27).

## K939 (Done 2026-10-27)

- **K939** · Cursive: the a/g/q stem tops are corners at the font's V (0.13, 0.26 and 0.00 u from it; d starts at its cusp), no U. `work13/vtops/vtops.png`. Done in d8e369a8 (2026-10-27).

## K945 (Done 2026-10-27)

- **K945** · Cursive v5.5: the centreline is the medial axis of the font's thinnest outline (on the font's axis, 0.00-0.57 u in the moved runs; v5.4 0.4-2.8 u), fair is the default, the roughness ceilings tightened; leftovers K959-K963. `K945_cursive_v55.md` ## Handoff. Done in d8e369a8 (2026-10-27).

## K959 (Done 2026-10-28)

- **K959** · Cursive v5.6's exit ends: each body faired 40 fu past its smooth cuts, its end frames re-taken from the faired centreline; o's hook and e's flick gone. `K959_cursive_v56.md` ## Handoff. Done in c011bc49 (2026-10-28).

## K960 (Done 2026-10-28)

- **K960** · Cursive v5.6's eye flags over 3 (r@669, w@618, k@2136): gone in v5.7, none new; the looser band clears w and k, the junction stretches r. Done in 5af5ed72 (2026-10-28).

## K965 (Done 2026-10-28)

- **K965** · Cursive v5.6's peaks and ceilings: in v5.7 every stroke is at or below its v5.6 peak (x2 0.13 -> 0.16 aside), k, q, r, y and i under v5.4's, q and r under the ceilings; f's hook stays in K963, o's exit in K969. `K965_cursive_v57.md` ## Handoff. Done in 5af5ed72 (2026-10-28).

## K963 (Done 2026-10-28)

- **K963** · Cursive f's hook: v5.8's new fair peaks 3.85 (v5.7 5.21), its S and the bottom-loop lobe gone; three close nodes stay (K977). Done in 17ff48ef (2026-10-28).

## K968 (Done 2026-10-28)

- **K968** · Cursive's checker read one-cubic strokes as 0: `rough_k969` reads x 1.40, x2 0.17, t2 0.26; v5.7's one-curve x kept. Done in 17ff48ef (2026-10-28).

## K969 (Done 2026-10-28)

- **K969** · Cursive v5.7's small comb bumps: a's, k's crotch ripple, y's exit corner and b's spike gone in v5.8; o's exit is K976, the rest K977. Done in 17ff48ef (2026-10-28).

## K970 (Done 2026-10-28)

- **K970** · Cursive tools: `eye`, `fid_cmp`, `nodes_pairs`, fewnode's G2 tally and the `--end-budget` header, fixed in the `_k969` copies. Done in 17ff48ef (2026-10-28).

## K944 (Done 2026-10-28)

- **K944** · Cursive `--from-svg` reads Levi's edits as drawn: an Inkscape save reads back within 6.05e-7 u, the build from it matches v5.8's byte for byte, nine scripted edits read back exactly (`work17/dbg/build_from_svg.ps1`). Done in e347eb16 (2026-10-28).

## K983 (Done 2026-10-28)

- **K983** · The docs name Levi instead of the old pronouns: 211 of 225 hits fixed in 66 files under `docs/` and `.claude/rules/`; the 14 left are quotes, named other people, game characters and one letter pair. Done in 3698078a (2026-10-28).

## K981 (Done 2026-10-28)

- **K981** · Cursive retrace rule: a smooth fork's departing handle stays collinear, so n's far fork no longer turns (G1 only: K987; rough still fails n: K986). Done in 7c7248dc (2026-10-28).

## K980 (Done 2026-10-28)

- **K980** · Cursive J1: every derived piece local (v5.8's shared fits frozen in the map), the e variants a continuous fit; K944's nine edits pass with untouched pieces at 0 u (baseline up to 5.12 u). Done in 7c7248dc (2026-10-28).

## K950 (Done 2026-10-28)

- **K950** · Cursive word-final e tail: long (Levi, 2026-10-28: "Long tail on e seems goood"), already the default of J1's `build_from_svg.ps1` (7c7248dc). Done (2026-10-28).

## K975 (Done 2026-10-28)

- **K975** · Cursive v5.8, Levi's review: another pass before the hand edits: o's exit (K976), the a k p f bodies (K990), the b h t p entries (K991). Answered 2026-10-28.

## K988 (Done 2026-10-28)

- **K988** · Cursive: maze's z exit hook (the capped comb spike) gone in J2, ze 2.28 u; a seam micro-hook, like the J1-kept sets still at the floor (K948). Done in 0a5712e7 (2026-10-28).

## K946 (Done 2026-10-28)

- **K946** · Cursive generator hooks: d's entry fixed in J2 (nd and lead d, no hooks); b's lead spike gone (its knee is K995); the hippo lead-in is K991, na and nq (unmeasured) K998. Done in 0a5712e7 (2026-10-28).

## K962 (Done 2026-10-28)

- **K962** · Cursive joins J2: one frozen setting per key, nothing fitted at build time; hooks 28 to 10, comb spikes 62 to 16; minimum's m tail, hippo's po, ma and la smooth (fo's burst is f's body, K996; h's entry K991). Done in 0a5712e7 (2026-10-28).

## K996 (Done 2026-10-28)

- **K996** · Cursive body edits J2 measured: p's end and h's start done in B1; f's loop end continues as K990, the b, v and w exits as K948. Done in 1522a265 (2026-10-28).

## K995 (Done 2026-10-28)

- **K995** · Cursive b's lead-in as one even curve: B1 took out the knee (score 0.0357 to 0.0004; 3.20 u off the font's lead). Done in 1522a265 (2026-10-28).

## K976 (Done 2026-10-28)

- **K976** · Cursive o's exit as an abrupt cusp, then a slight overstroke (Levi): built in B1 (v6.0); whether it looks right is K1004. Done in 1522a265 (2026-10-28).

## K1004 (Done 2026-10-28)

- **K1004** · Cursive o and a after B1: Levi likes a's top corner; o's exits are bad, and J3 takes them (K1009). Answered 2026-10-28.

## K1012 (Done 2026-10-28)

- **K1012** · Cursive B2: g and q take a's top-right corner, one point with two tangents (v6.2; Levi's request); g's top is K1020. Done in 5b084d1a (2026-10-28).

## K1013 (Done 2026-10-28)

- **K1013** · Cursive o's join, by look: Levi picked B (a point at o's top, then a short run back: "B for o's exit"); J3b builds it and fixes its dips and the oe crossing (K1009). Recorded in 3f2fd5c5 (2026-10-28).

## K1019 (Done 2026-10-28)

- **K1019** · Cursive reader: frames carried by true arclength (B3's `asdrawn_k1019.py`): ba, va, wa 6.8-7.0 -> 2.5-2.6 u, bq, vq, wq 22.9-23.3 -> 5.0-5.4 u; the census measures a solved join at its own ends (K1028). Done in e3d89333 (2026-10-28).

## K1020 (Done 2026-10-28)

- **K1020** · Cursive g's top refit to curve evenly from the corner, like a's and q's (B3, v6.3; largest |dk/ds| 6.66e-3 -> 7.07e-4 /u^2); the joins into g it moved are K1026. Done in e3d89333 (2026-10-28).

## K1025 (Done 2026-10-28)

- **K1025** · Cursive v6.3, by look: Levi likes g's new top (2026-10-28); a's and q's tops follow (K1029), the joins into g go to J3c (K1026). Done in 2bcbf84a (2026-10-28).

## K1026 (Done 2026-10-28)

- **K1026** · Cursive joins into g after B3's refit: Levi likes bg and vg where v6.3 lands them (2026-10-28); J3c keeps that attach, wg's with them. Done in 4d082218 (2026-10-28).

## K1028 (Done 2026-10-28)

- **K1028** · Cursive tools for J3b: own-ends census and sheets, the run-on font reference, bg/wg/vg census words; b0 built through B3's reader (`work24/b0_build.log`). Done in 7c382e05 (2026-10-28).

## K1030 (Done 2026-10-28)

- **K1030** · Cursive og: Levi kept v6.4's (o meets g's left shoulder at 50.5 u). Done in 0f532318 (2026-10-28).

## K1034 (Done 2026-10-28)

- **K1034** · Cursive v6.4 looks: Levi picked b0's joins out of o, ot's tangent entry (Ht) and v6.4's og. Done in 0f532318 (2026-10-28).

## K868 (Done 2026-10-28)

- **K868** · Border look, junctions done right: one field renderer with exact G1 fillets, checked against a CPU oracle (`K868_field_border.md`). Dropped: superseded by K1040, which carries its goals (F1, F6, F7); worktree `k868-s3a` kept (oracle30, the recordings) (2026-10-28).

## K992 (Done 2026-10-28)

- **K992** · K868 corner rules continuous in the geometry: the corner march (stage 4's c23w landed in 27a183b9). Dropped: superseded by K1040, whose corners are closed form (F2, F6); worktree `k992-corners` kept (the census kit) (2026-10-28).

## K1007 (Done 2026-10-28)

- **K1007** · K868 S3a8c, S3a8a's leftovers (window range records, the near test, the p95 spread). Dropped: moot, K1040 replaces the CPU label path they measure (F6) (2026-10-28).

## K1010 (Done 2026-10-28)

- **K1010** · K868 S3a8d, the switch lines found on the GPU. Dropped: moot, K1040's label has no switch lines (F6) (2026-10-28).

## K1015 (Done 2026-10-28)

- **K1015** · K868 label: passReach steps by h/8. Dropped: moot, K1040's depth needs no passReach walk (F6) (2026-10-28).

## K1022 (Done 2026-10-28)

- **K1022** · K992's c23w makes the label's CPU build 1.75x master's. Dropped: moot, the corner march goes and K1040's corners are closed form (F6) (2026-10-28).

## K979 (Done 2026-10-28)

- **K979** · K868 S3a4's measurement leftovers. Dropped: moot, the per-frame FieldModel they measured leaves the frame (K1040 F6) (2026-10-28).

## K984 (Done 2026-10-28)

- **K984** · K868's readback call before S3a10. Dropped: moot, K1040 reads nothing back and rules out S3a10 (F4) (2026-10-28).

## K964 (Done 2026-10-28)

- **K964** · K868's label residue after S3a2. Dropped: moot, the S3a label path goes (K1040 S8); its class B is K1040 S1's question 1 (2026-10-28).

## K971 (Done 2026-10-28)

- **K971** · K868's label rebuild with `lbi` at 0.44 s a frame. Dropped: moot, K1040 drops the per-frame FieldModel (F4) (2026-10-28).

## K1011 (Done 2026-10-28)

- **K1011** · K868 label's GPU band edges (BORROW, sub-float32 pieces). Dropped: moot, K1040's band strips borrow no clusters (F7) (2026-10-28).

## K1016 (Done 2026-10-28)

- **K1016** · K992 stage 3's tracked foot hops at a concave vertex. Dropped: moot, the march goes (K1040); S1's recordings gate covers a foot at a vertex (2026-10-28).

## K1017 (Done 2026-10-28)

- **K1017** · K992's census, the unexplained classes. Dropped: moot, K1040 S6 recensuses the new field and master's path goes at S8 (2026-10-28).

## K1018 (Done 2026-10-28)

- **K1018** · K868 flip_0, a 13 px row that differs between the label paths. Dropped: moot, both label paths go (K1040 S8) (2026-10-28).

## K1023 (Done 2026-10-28)

- **K1023** · K992 stage 4's untraced spots. Dropped: moot, the march goes (K1040) (2026-10-28).

## K1031 (Done 2026-10-28)

- **K1031** · K992 stage 5's branch rule leftovers. Dropped: moot, the march goes (K1040) (2026-10-28).

## K1038 (Done 2026-10-28)

- **K1038** · K992's F19 landing-bound residual. Dropped: moot, the march goes (K1040) (2026-10-28).

## K1029 (Done 2026-10-29)

- **K1029** · Cursive v6.5's a and q tops (B4): approved by Levi's look, with g's, 2026-10-29 (untracked `K863/trace/work25/base`, no commit).

## K994 (Done 2026-10-29)

- **K994** · audit clean: vitest ^4.1.12, @xmldom 0.8.15 (npm audit fix). Done in 5982aa16 (2026-10-29).

## K788 (Done 2026-10-29)

- **K788** · placement rejects trapping one-way draws (ruleHasTrap); census 42/50+44/50 -> 0/50. Done in f35f6725 (2026-10-29).

## K743 (Done 2026-10-29)

- **K743** · planRouteRuled plans ruled taps; renderer targetAt uses it; the real-time chase's tap does not yet (K1054). Done in 34c31872 (2026-10-29).

## K762 (Done 2026-10-29)

- **K762** · backtrack remembers retraced run; turnstile re-entry allowed. Done in ba8aaccc (2026-10-29).

## K763 (Done 2026-10-29)

- **K763** · hidden counter only when a hidden run was placed. Done in 6e27a088 (2026-10-29).

## K747 (Done 2026-10-29)

- **K747** · sword takenAt/slainAt count player moves (inputs.length). Done in bfa3a639 (2026-10-29).

## K807 (Done 2026-10-29)

- **K807** · nine constants to panel rows (follow, sword/sleeper rings, nearHops, routeWeight). Done in f641fc0a (2026-10-29).

## K810 (Done 2026-10-29)

- **K810** · shipped 44/44, Fuse 35, uFuzzy 31, fuzzysort 34 (.claude/probes/K810/results.md). Done in 5add2671 (2026-10-29).

## K393 (Done 2026-10-29)

- **K393** · Option B: probe:types groundwork shipped (92 errors/32 files), gates unchanged. Done in 9a8a6e7a (2026-10-29).

## K1050 (Done 2026-10-29)

- **K1050** · Muse batch 1 (8828b9e2..3f68b7c5), reviewed: K994, K788, K743/K762/K763, K747, K807, K810, K393, K414 and K932 landed; K783/K728 reopened (42a1e8ed measured other things); left K1052, K1054 (K743's chase tap), K1055 (K414's preload); batch 2 is K1053. Done in 3f68b7c5 (2026-10-29).

## K414 (Done 2026-10-29)

- **K414** · static worker preload dropped; phw=0 downloads no worker chunk, and default pages lost K7 s7's head start (back in K1055). Done in b6cd031d (2026-10-29).

## K932 (Done 2026-10-29)

- **K932** · bench_frame readPixels sync; K923 runner folded to scripts/k923 (.claude/probes/K932/results.md). Done in f7839f4e (2026-10-29).

## K728 (Done 2026-10-29)

- **K728** · real-time seeker measured: taken 99.9-100%, slew/banish 4.4-8.9% vs blind 0.2-0.7% (docs/design/K708.md). Done in 80d5c354 (2026-10-29).

## K1052 (Done 2026-10-29)

- **K1052** · test type errors fixed 92 -> 0 in 4 batches; tsconfig.tests.json folded into npm run typecheck. Done in ce1961e2 (2026-10-29).

## K1054 (Done 2026-10-29)

- **K1054** · no K138 rule can be on in a realtime chase (fabricRulesOf zeroes them outside classic; chase needs minotaur), so handleChaseTap needs no ruled twin; gate pinned in url_codec.test.ts. Done in df40887c (2026-10-29).

## K1055 (Done 2026-10-29)

- **K1055** · Worker preload back for worker pages: an inline head script modulepreloads the worker chunk unless phw=0 (hello about 26 ms sooner on first loads). Done in 1c8fe970 (2026-10-29).

## K1059 (Done 2026-10-29)

- **K1059** · K1055's request count. Dropped: decided by Claude: count network downloads. The worker fetch is served from the HTTP cache, so K1055's check holds (1c8fe970) (2026-10-29).

## K783 (Done 2026-10-29)

- **K783** · a chase starts with 2 lures and 1 snare (PARAM_DEFAULTS; sliders already existed); url_codec defaults pin 0/0 -> 2/1 only, page checks in .claude/probes/K783/ passed. Done in 3e42d9cf (2026-10-29).

## K1057 (Done 2026-10-29)

- **K1057** · scripts/run_node.mjs tracked (was .claude/probes/K708/run_node.mjs); rules recipes rewritten to it, no vite-node left in rules; burn_sim and par_census run through it. Done in 00a7bc0e (2026-10-29).

## K1060 (Done 2026-10-29)

- **K1060** · workerPreloadScript moved to src/loader/worker_preload.ts (default derived from PARAM_DEFAULTS.physicsWorker); test/loader/worker_preload.test.ts pins its decision against parseParams (probe forms, seeded writer links, overrides, other version, garbage). Done in 2a347a53 (2026-10-29).

## K1061 (Done 2026-10-29)

- **K1061** · run_node --config; last vite-node recipes pointed at it, panel/fold runs pass. Done in 7f802e12 (2026-10-29).

## K396 (Done 2026-10-29)

- **K396** · scripts/dev.ps1 LAN dev server, checks verified on 5531. Done in 179ecd64 (2026-10-29).

## K1053 (Done 2026-10-29)

- **K1053** · Muse batch 2, runs A-F, reviewed on master. Done in 9b9ea6be (2026-10-29).

## K650 (Done 2026-10-29)

- **K650** · the TELE census, GPU vs mirror with the riding lead (K324 s2). Done in 9cfe77af (2026-10-29).

## K654 (Done 2026-10-29)

- **K654** · the moving lead rides uKTeleAt, no texel rewrite (K324 s2). Done in 754f06a8 (2026-10-29).

## K1056 (Done 2026-10-30)

- **K1056** · Real-time lure lasts until the target (run G, K1062): detect() no longer re-spots a lured monster, both clocks suggest the shipped 2 lures / 1 snare. Done in ab055498 (2026-10-30).

## K321 (Done 2026-10-30)

- **K321** · Credits page: licenses.html became credits.html, Levi header first, Scarborough Fair in Music and sound, Built with Claude Code below art/music. Done in 9de9d25e (2026-10-30).

## K658 (Done 2026-10-30)

- **K658** · K137 page gaps checked: 155 checks in docs/design/K658_page_checks.md, FAILs K1064-K1074, sounds K1075. Done in 7d00fc06 (2026-10-30).

## K814 (Done 2026-10-30)

- **K814** · Text & emblem rows built from SHAPE_INJECTION_PARAMS. Done in 82dd37a5 (2026-10-30).

## K441 (Done 2026-10-30)

- **K441** · Owed same-state rerun done: 8/8 stands asleep at both ends, tick gap +4.24 ms (1x) / +13.16 ms (4x) vs +0.23/+1.85 prediction in docs/design/K441_fire_frame.md. Done in 8308ea15 (2026-10-30).

## K645 (Done 2026-10-30)

- **K645** · K140 frame A/B on one build 72bff312: cannons cost unresolved at 1x, +3.2/+5.6 ms at 4x (K653_checks.md). Done in 295d28c4 (2026-10-30).

## K1062 (Done 2026-10-30)

- **K1062** · Muse batch 3, runs G and A-F, reviewed on master. Done in 5debde5a (2026-10-30).

## K1064 (Done 2026-10-30)

- **K1064** · K658 check: exempt tail crossing. Dropped: stale check, K840 (0484e32f) breaks run ends too (K658_page_checks.md) (2026-10-30).

## K1066 (Done 2026-10-30)

- **K1066** · K658 check: exempt tail crossing. Dropped: stale check, K840 (0484e32f) breaks run ends too (K658_page_checks.md) (2026-10-30).

## K1067 (Done 2026-10-30)

- **K1067** · K658 check: exempt tail crossing. Dropped: stale check, K840 (0484e32f) breaks run ends too (K658_page_checks.md) (2026-10-30).

## K1068 (Done 2026-10-30)

- **K1068** · K658 check: exempt tail crossing. Dropped: stale check, K840 (0484e32f) breaks run ends too (K658_page_checks.md) (2026-10-30).

## K1069 (Done 2026-10-30)

- **K1069** · K658 check: exempt tail crossing. Dropped: stale check, K840 (0484e32f) breaks run ends too (K658_page_checks.md) (2026-10-30).

## K1065 (Done 2026-10-30)

- **K1065** · K658 check: fog IoU 0.9613 after Undo. Dropped: inside K137's 0.956-0.981 spread, the 0.97 line is too tight (K658_page_checks.md) (2026-10-30).

## K1070 (Done 2026-10-30)

- **K1070** · K658 check: real-time Undo. Dropped: by design, the real-time Stranded banner offers Restart only (K658_page_checks.md) (2026-10-30).

## K1071 (Done 2026-10-30)

- **K1071** · K658 check: real-time Undo. Dropped: by design, the real-time Stranded banner offers Restart only (K658_page_checks.md) (2026-10-30).

## K1072 (Done 2026-10-30)

- **K1072** · K658 check: real-time Undo. Dropped: by design, the real-time Stranded banner offers Restart only (K658_page_checks.md) (2026-10-30).

## K1073 (Done 2026-10-30)

- **K1073** · K658 check: real-time Undo. Dropped: by design, the real-time Stranded banner offers Restart only (K658_page_checks.md) (2026-10-30).

## K1074 (Done 2026-10-30)

- **K1074** · K658 check: c4 stub. Dropped: stale check, K840 leaves snap no exempt stub; c5 covers snap (K658_page_checks.md) (2026-10-30).

## K785 (Done 2026-10-30)

- **K785** · Lore attach cost: the hubs now attach only their own lore (re-measured 2026-10-30: frame_loop.ts 2 rules files, 3k tokens, was 11 / 28k; K774's five files 7, 30k, was about 60k, 16k of it the minotaur lore for minotaur_turns.ts). Done in 65c4e1bd (2026-10-30).

## K327 (Done 2026-10-30)

- **K327** · Labels that say what they size: 'Off-screen arrow size' and 'Maze marker size' (K534, 2605bf6b), word labels for the rest (K541); the panel inventory at HEAD shows no row labelled with its key. Done in e77c9746 (2026-10-30).

## K331 (Done 2026-10-30)

- **K331** · touch picks in pixels (touchPickMargin); with K330 glow on press. Done in 20b66f6e (2026-10-30).

## K330 (Done 2026-10-30)

- **K330** · touch press on a choice lights its hover glow at once. Done in 20b66f6e (2026-10-30).

## K549 (Done 2026-10-30)

- **K549** · Text scenes fit beside the open panel (fitArea/fitPlacement in view_clamp, camera reads panel only for params.text); probe .claude/probes/K549/. Done in 48cf34fa (2026-10-30).

## K486 (Done 2026-10-30)

- **K486** · Touch help for the panel's nine buttons (K467's mechanism on buttons); probe .claude/probes/K486/. Done in 4935f769 (2026-10-30).

## K1077 (Done 2026-10-30)

- **K1077** · prof5-prof8 attribute the residual: 82% of +4.24 x1, 87% of +13.16 x4; three clusters (button-tick rects, fillet rebuild, gap-slot pass) filed as K1081-K1083. Done in d21a05d2 (2026-10-30).

## K412 (Done 2026-10-30)

- **K412** · preload verified on real network: through levi.dev proxy chunk downloads once, worker fetch transfer 0 (5 fresh + 5 warm per origin, desktop Chrome); pages.dev revalidates (max-age=0), fix filed K1084. Done in c24d5801 (2026-10-30).

## K1079 (Done 2026-10-30)

- **K1079** · Muse batch 4: A K331+K330 20b66f6e, B K549 48cf34fa, C K486 4935f769, D K1077 d21a05d2, E K412 c24d5801; all passed review (K1081, K1083, K1084 amended; residuals K1085, K1086 filed). Done in c24d5801 (2026-10-30).

## K1087 (Done 2026-11-02)

- **K1087** · The phone's network path off USB (5555 over Tailscale closes on every reboot). Dropped: decided 2026-11-02: re-arm 5555 over USB after each phone reboot, automated; the job is claude-config CC132 (2026-11-02).

## K715 (Done 2026-11-02)

- **K715** · adb deaths: Godot's shutdown_adb_on_exit is now false (claude-config Setup-GodotAndroid.ps1 step 5; applied on the desktop). Done in claude-config f914c3a4 (2026-11-02).

## K1051 (Done 2026-11-02)

- **K1051** · Turn on Dependabot for knotmaze. Done by Levi in the repo settings: alerts and security updates on (2026-11-02).

## K896 (Done 2026-11-02)

- **K896** · Confetti recheck on the phone (round 2026-10-30): master 45.0/45.3 fps vs 8fe3d20 60.1/60.3 over the 8 s fall, both orders; cost reproduced. Done in 7ef119c5 (2026-11-02).

## K309 (Done 2026-11-02)

- **K309** · K299 ring-lap fix on the PowerVR: 319/16384 division misses (all k-1); every seam case 0 px on master. Done in 7ef119c5 (2026-11-02).

## K485 (Done 2026-11-02)

- **K485** · Pixel sheet pass on the phone: 34/34 portrait checks ok on master (keys, landscape, live skipped). Done in 7ef119c5 (2026-11-02).

## K671 (Done 2026-11-02)

- **K671** · Remove 16 merged, clean agent worktrees with K161's cleanup.ps1. Dropped: already gone: removed after 10-27 without a K161 run (inferred: Claude Code's sweep of old clean worktrees); branches kept, all merged; the open items' probes were copied at merge (2026-11-02).

## K1089 (Done 2026-11-02)

- **K1089** · Cursive J3c's look calls: Levi kept v6.6 on all four (oe, ot's dip, the dips into m n v x z, the entries into i j p s u w y; `K863_trace.md` Levi's calls). Done in 54900768 (2026-11-02).

## K1078 (Done 2026-11-02)

- **K1078** · Hand K1040's gated stages to Muse. Dropped: Levi (2026-11-02) left Claude agents or Muse to the coordinator per task; the junction stages stay with Claude agents (S3 runs as K1097's agent) (2026-11-02).

## K1085 (Done 2026-11-02)

- **K1085** · Reduced motion snaps the camera's fit on a jump and its range ease (9e7fd3f8). Done in 9e7fd3f8 (2026-11-02).

## K228 (Done 2026-11-02)

- **K228** · pointerleave clears the choice hover too (probe K228 before 0 stays, after -1; guard held). Done in e5408241 (2026-11-02).

## K442 (Done 2026-11-02)

- **K442** · walked/fire lead lines true under both fire clocks; tests pin old phrases gone. Done in 715049f5 and 91b54050 (2026-11-02).

## K741 (Done 2026-11-02)

- **K741** · cutRules(upper) drops 'fewest cuts' for upper-bound par; exact-par pinned. Done in 221b5ad5 (2026-11-02).

## K1084 (Done 2026-11-02)

- **K1084** · hashed /assets/* now max-age=31536000 immutable on Pages; worker fetch cache-served 10/10, levi fresh hello 941->347 ms. Done in a4cc20ee (2026-11-02).

## K1063 (Done 2026-11-02)

- **K1063** · run_node.mjs server.ws false; parallel probes no longer print Port 24678 error. Done in a869f4a6 (2026-11-02).

## K593 (Done 2026-11-02)

- **K593** · preview.ps1 junctions main node_modules into bare worktrees or fails naming npm ci. Done in f0a871a9 (2026-11-02).

## K775 (Done 2026-11-02)

- **K775** · HUD's hidden-runs row wraps inside the box (shots at 411x753, 360x740 and 320x640 matched the rects: `.claude/probes/K775/shots/sheet.png`). Done in 1a6823ea (2026-11-02).

## K738 (Done 2026-11-02)

- **K738** · Free play badge re-fits (icon only, beside or below the menu button) when the HUD grows; clear of the HUD in all 8 shot states (`.claude/probes/K775/shots/`). Done in 1a6823ea (2026-11-02).

## K1096 (Done 2026-11-02)

- **K1096** · Levi checked the HUD's before/after sheet in place of the phone check: fine (`.claude/probes/K775/shots/sheet.png`). Done in 1a6823ea (2026-11-02).

## K443 (Done 2026-11-02)

- **K443** · Two panel rows labelled `clock`. Dropped: the rows already read Clock and Fire clock (tweakpane_panel.ts 1270, 1276, 1917; K1094) (2026-11-02).

## K404 (Done 2026-11-02)

- **K404** · Inferred: the hover path ignores onHead. Dropped: hover and click both gate on inWaitZone (input_pointer.ts:766, main.ts:3277, 6b5b88df; K1094) (2026-11-02).

## K801 (Done 2026-11-02)

- **K801** · K138 s4 slice 2 calls (keys at core junctions, placeholder icons). Dropped: duplicate of K789 (K1094) (2026-11-02).

## K1098 (Done 2026-11-02)

- **K1098** · Look check: reduced motion's panel and resize snap. Dropped: nothing to see on a maze: there a panel toggle or a resize does not move the fit at all (K1085's probe, cases a and c, the same before and after); the text-scene toggle measured 89 -> 2 frames under reduce (`.claude/probes/K1085/`) (2026-11-02).

## K1094 (Done 2026-11-02)

- **K1094** · Ledger hygiene from the K1091 planner: K443, K404, K801 dropped, K497 reworded, the Next narrative moved to docs/history.md; K604 stays (still true: `mf` is outside the codec until K326 drops knot mode) and K1081-K1083 keep K1077 as their origin (their pointers hold). Done in 4e26f8a0 (2026-11-02).

## K1092 (Done 2026-11-02)

- **K1092** · Form B's Lcut reach: S1f's quadratic reach (the default) is continuous by construction, ending the phantom reach at near-tangent passes (`K1040_s1f_reach.md` F1). Done in b4b036e7 (2026-11-02).

## K1027 (Done 2026-11-02)

- **K1027** · Cursive: the six high joins of b, v and w into a and q solved in v6.7 (J3d), replacing the presets; the look call is K1102. Done in 4e88a54f (2026-11-02).

## K1039 (Done 2026-11-02)

- **K1039** · K868's gate-tool leftovers: S3's verdict runner requests no favicon (a data: URL) and drops any favicon request from its error count; same24, same28 and raster26 are K868's, superseded by K1040. Done in 15d0ea13 (2026-11-02).

## K1091 (Done 2026-11-02)

- **K1091** · Muse batch 5, runs 5A-5E (1a6823ea..a1a7e12a), reviewed; Claude fixed K442's fire-lead line (91b54050); K1086, K1095 and K1099-K1101 stay open. Done in a1a7e12a (2026-11-02).

## K343 (Done 2026-11-02)

- **K343** · Snore decoded on OfflineAudioContext before the gate (KnotSynth.decodeOffline, SnoreSfx falls back to context decode); first touch plays it. Probe .claude/probes/K343/snore.mjs: decodes 1 before input, one tap plays 1, never stacked. Done in 2b539fc8 (2026-11-02).

## K130 (Done 2026-11-02)

- **K130** · Reset to defaults writes the exact default for backgroundIntensity, pulseReach, settleBudget and loadSettle (step removed, edits keep 2 decimals / whole numbers). Done in 9e617d7a (2026-11-02).

## K495 (Done 2026-11-02)

- **K495** · End glow row shows only under thread reveal with the halo or beacon look. Done in 9e617d7a (2026-11-02).

## K1102 (Done 2026-11-02)

- **K1102** · Cursive a/q joins: Levi chose v6.6's ("aq: definitely 6.6", 2026-11-02); J3e restored them exactly for ba, va, wa, bq, vq and wq. Done in 636bd685 (2026-11-02).

## K1104 (Done 2026-11-02)

- **K1104** · Cursive v6.7 (J3d): the joins into a and q attach on their lower bounds; the after-high stretch's [0, 90] was picked by a sweep with 85 tying; b's, v's and w's other high exits are still presets (`K1027_cursive_j3d.md` ## Handoff). Dropped: folded into K1113: the six are v6.6's presets again (K1102), so their attach bounds and the sweep's stretch are moot, and b's, v's and w's other high exits are K1113's scope (2026-11-02).

## K128 (Done 2026-11-02)

- **K128** · marker aUV slot dropped from the geometry and the dead declaration removed; PixiJS aUV warning gone (probe .claude/probes/K212/). Done in ae6316fe (2026-11-02).

## K212 (Done 2026-11-02)

- **K212** · pluck strip split into one geometry per program (blur vs still); all eight attribute warnings (aGap, aGapId, aUV, aEnv, aCol, aClipA/B/F) gone, pictures pixel-identical. Done in ae6316fe (2026-11-02).

## K490 (Done 2026-11-02)

- **K490** · explained, not reproduced: no 404 on master dev or preview build across the brief's links, a K466-style xp=threads load or a panel open; every file index.html/manifest names serves 200, and K466's log never recorded the URL. Done in ae6316fe (2026-11-02).

## K787 (Done 2026-11-02)

- **K787** · whole-game beat test lands catches (respawn+restAt+refuse), asserts every turn result, sees K774 (b). Done in be6e15a3 (2026-11-02).

## K584 (Done 2026-11-02)

- **K584** · already guarded: SCENE_FIELDS Record<keyof SceneParams> fails tsc TS2741 on optional field; name-build tests round-trip. Done in be6e15a3 (2026-11-02).

## K112 (Done 2026-11-02)

- **K112** · cross-tab sync only; the camera half is K1109. Done in 758dfe1e (2026-11-02).

## K1113 (Done 2026-11-02)

- **K1113** · Cursive b, v and w (J3f, v6.9): ends rounded out (about -8°; the font's -12 to -16°), exit ports, every join out of them solved, their presets deleted; out of b/v/w hooks 43→0, spikes 49→3, rough 47→27. Levi's look: K1119. Done in 4d0fc282 (2026-11-02).

## K1033 (Done 2026-11-02)

- **K1033** · form B names a surface by its covering pieces only (`labelBy: "cover"`, S3b F1-F2): the census reads 0 DEFECT and 0 fade on all 12 scenes (was 137 and 216). Done in 239fba3f (2026-11-02).

## K403 (Done 2026-11-03)

- **K403** · abbott comment stage 4, codec citation by name, K74 stage 3 sections 4.2-4.3 and handoff files. Done in cb9e6fdb (2026-11-03).

## K263 (Done 2026-11-03)

- **K263** · lore and K80 brief no longer cite undoAllowed (removed 2605bf6b/K534). Done in 5316c39a (2026-11-03).

## K600 (Done 2026-11-03)

- **K600** · gameplay-links.md gains gm key and K534 entry. Done in 6ef60f05 (2026-11-03).

## K609 (Done 2026-11-03)

- **K609** · pluck docs point at chain 2 key 427, rechecked live on 5585. Done in b4d15403 (2026-11-03).

## K462 (Done 2026-11-03)

- **K462** · K323 table and undo list updated to shipped burn rows (2026-11). Done in 7760bf01 (2026-11-03).

## K1125 (Done 2026-11-03)

- **K1125** · K309 control from failing (k, n) pairs (seed 4 chain 7 n 82: pre-fix 359-389 px, master 0 px) and rimSeam whole-frame diff explained as a first-capture blank frame (K156 round 2026-11-03). Done in e7ebb1c4 (2026-11-03).

## K1124 (Done 2026-11-03)

- **K1124** · K895 (b): installer refuses finish samples (fa39d0bd, test test/phone_pass/install_floor.test.ts); portrait A/A retaken at -Moves 0,7,11 and installed as scripts/phone_pass/noise.json (d4c1dc41). Done in d4c1dc41 (2026-11-03).

## K895 (Done 2026-11-03)

- **K895** · phone_pass kit (K156 round 2026-11-02): (a) the median averages at even n and (d) a phase refuses once its pass has `state/watchdog.trip` (452cf61b, test `test/phone_pass/k895.test.ts`); (c) servers and watchdog start detached through WMI (f8c7669e). (b), the A/A floor, continues as K1124. Done in f8c7669e (2026-11-03).

## K1107 (Done 2026-11-03)

- **K1107** · Muse batch 6: runs A-F passed their gates (2026-11-02 20:20 to 2026-11-03 00:28) and closed all 14 items (K343, K130, K495, K128, K212, K490, K787, K584, K112, K403, K263, K600, K609, K462); Levi checks K1110, K1111 and K1118. Done in b4d15403 (2026-11-03).

## K368 (Done 2026-11-03)

- **K368** · High contrast wears the ring. Done in 89836d3b (2026-11-03).

## K1100 (Done 2026-11-03)

- **K1100** · non-breaking joins in the hidden row. Done in 22b5ebab (2026-11-03).

## K748 (Done 2026-11-03)

- **K748** · no focus ring after a pointer click; phone pass and fragile check split out. Done in 70a1a43b (2026-11-03).

## K1109 (Done 2026-11-03)

- **K1109** · probed: the taps jump. Done in 977ad2f8 (2026-11-03).

## K1099 (Done 2026-11-03)

- **K1099** · reset snaps; jump threshold checked; follow spring to Levi. Done in 977ad2f8 (2026-11-03).

## K1101 (Done 2026-11-03)

- **K1101** · 119 pairs merged under one heading. Done in e5996c10 (2026-11-03).

## K426 (Done 2026-11-03)

- **K426** · index rows complete; scripts/lore_index_check.mjs. Done in 13906317 (2026-11-03).

## K437 (Done 2026-11-03)

- **K437** · rules name frame_loop.ts; half rate added. Done in 13906317 (2026-11-03).

## K1108 (Done 2026-11-03)

- **K1108** · Muse batch 7: runs A-F passed their gates (2026-11-03 00:29 to 03:06) and closed K368, K1100, K748, K1109, K1099, K1101, K426, K437; filed K1126, K1127, K1129 (Levi) and K1128. Done in 13906317 (2026-11-03).

## K332 (Done 2026-11-03)

- **K332** · key hints after the first direction press. Done in 698a2924 (2026-11-03).

## K657 (Done 2026-11-03)

- **K657** · win banner shows snapped and par rows. Done in 85decf22 (2026-11-03).

## K1081 (Done 2026-11-03)

- **K1081** · one panel rect read a frame (camera cache). Done in ac42b67a (2026-11-03).

## K1082 (Done 2026-11-03)

- **K1082** · incremental burn declare; fillets split out. Done in e0ec49f3 (2026-11-03).

## K1115 (Done 2026-11-03)

- **K1115** · one general Reset fix in row/doReset. Done in 0ad79ddc (2026-11-03).

## K1131 (Done 2026-11-03)

- **K1131** · Muse batch 8: K332, K657, K1081 and K1115 done, K1082's declare half; K1083 and K1133 were measured with `fw=0`, not on K1077's flow-on stand (the brief's error), so both retrace. Done in 0ad79ddc (2026-11-03).

## K1134 (Done 2026-11-03)

- **K1134** · Gap slots stand pat on the K1083 burn stands (cause none on 120/120 frames; 0 updates and 0 gap solves a frame, realtime and turn, on master and pre-K1082 alike), so K1077 cluster 3 does not reproduce there; solves still run per awake update (drag 287/frame) (split from K1083). Dropped: its stands were `fw=0`, which removes K1077's flow trigger; folded into K1083's retrace (the drag stand's re-solve per awake update is expected: the geometry moves) (2026-11-03).

## K1110 (Done 2026-11-03)

- **K1110** · Levi heard the snore on the phone's first touch (2026-11-03: 'The snore sound is good'). Done in 2b539fc8 (2026-11-03).

## K1083 (Done 2026-11-03)

- **K1083** · retraced with the flow on: no realtime extra. Done in 0451032c (2026-11-03).

## K1135 (Done 2026-11-03)

- **K1135** · behavior test on a real Pane, plus a warn-once. Done in d18d0be3 (2026-11-03).

## K1111 (Done 2026-11-03)

- **K1111** · Levi 2026-11-03: the finer-step sliders feel right ("Pulse reach is good"; "Settle params are probably good for now"). Done in 9e617d7a (2026-11-03).

## K1118 (Done 2026-11-03)

- **K1118** · Levi 2026-11-03: Motion follows across tabs without a reload. Done in 758dfe1e (2026-11-03).

## K1129 (Done 2026-11-03)

- **K1129** · With Reduced motion on and the camera following the player, the view still glides after every move. Dropped: Levi 2026-11-03: "camera glide with reduced motion is fine", so the view keeps gliding (2026-11-03).

## K1137 (Done 2026-11-03)

- **K1137** · Muse batch 9: A, K1132's key-hint pictures; B, K1083 closed and K1133 kept open on the flow-on retrace; C, K1135's Reset test; D, batch 10's draft (K1141). Done in ff87d810 (2026-11-03).

## K1141 (Done 2026-11-03)

- **K1141** · Muse batch 10: A, K1138's backdrop tuning (6aa02f19; the slider's top waits on Levi); B, batch 11's draft, reviewed into K1146 with its Run B dropped. Done in 39d47cce (2026-11-03).

## K1142 (Done 2026-11-03)

- **K1142** · Phone kit guard: one shared read-only readiness check (`scripts/phone_pass/phone_ready.mjs`: screen on, unlocked, the launcher in front, 120 s without a touch) that every tracked phone runner calls before opening anything. Done in d773eb10 (2026-11-03).

## K234 (Done 2026-11-03)

- **K234** · `scripts/phone_pass.ps1`'s `-Phase check` and `-WaitReady` called a phone in use ready: K1142's shared check (`scripts/phone_pass/phone_ready.mjs`) now needs the launcher in front and 120 s without a touch. Done in d773eb10 (2026-11-03).

## K804 (Done 2026-11-03)

- **K804** · beat indicator dropdown: pulse and ring at the dot; dots split out. Done in 4f6ff982 (2026-11-03).

## K1146 (Done 2026-11-03)

- **K1146** · Muse batch 11: K252 (a), the pan range's ease by time (0bbdc36b); K144's accounts doc (61a24a82); K804's beat ring (4f6ff982); K207's fog dedupe, partial (16b1c56f); K688's healing-cuts doc (182cfc8d). Done in 55df4231 (2026-11-03).

## K202 (Done 2026-11-03)

- **K202** · an unstarted floating daily rolls to the new day at midnight. Done in 20ee92c0 (2026-11-03).

## K201 (Done 2026-11-03)

- **K201** · the Played chip counts the tile's days; a practice row shows its count. Done in 9cf52379 (2026-11-03).

## K125 (Done 2026-11-03)

- **K125** · Scarborough Fair loops on whole bars (closing rest 3). Done in 26455925 (2026-11-03).

## K165 (Done 2026-11-03)

- **K165** · a halted load keeps its HALTED stamp; the load wall clock split out. Done in 0efcead7 (2026-11-03).

## K170 (Done 2026-11-03)

- **K170** · scripts/phone.ps1 wakes the phone only under -Wake. Done in 620ddf93 (2026-11-03).

## K308 (Done 2026-11-03)

- **K308** · the contours' fifth line counts exactly (integer-corrected). Done in cd1f0087 (2026-11-03).

## K1153 (Done 2026-11-03)

- **K1153** · Muse batch 12: K202's midnight rollover (20ee92c0); K201's Played chip (9cf52379); K125's whole bars (26455925); K165 (a)'s HALTED stamp (0efcead7, K1154 split off); K170's opt-in wake (620ddf93); K308's exact fifth contour (cd1f0087). Done in 57b60232 (2026-11-03).

## K1152 (Done 2026-11-03)

- **K1152** · phone_ready.mjs states its check in its own words (no deleted file, no rebased hash). Done in 1bb70ac1 (2026-11-03).

## K1148 (Done 2026-11-03)

- **K1148** · --ready guards bench_frame --cdp, k923 sync --target phone and close_tabs; the adb fold split out. Done in 1bb70ac1 (2026-11-03).

## K1155 (Done 2026-11-03)

- **K1155** · scripts/phone.ps1 finds the phone among online android peers; -TailscaleHost is the override, default empty. Done in 2e188c47 (2026-11-03).

## K1154 (Done 2026-11-03)

- **K1154** · the physics-off load's wall cap and reported time count visible time (both hosts). Done in 746284a4 (2026-11-03).

## K351 (Done 2026-11-03)

- **K351** · the panel inventory's Read by follows url_state's *Of builders. Done in 0a16e218 (2026-11-03).

## K685 (Done 2026-11-03)

- **K685** · a respawn into stranded or out of strokes shows its banner without a tap. Done in 630da3c0 (2026-11-03).

## K1156 (Done 2026-11-03)

- **K1156** · Muse batch 13: B K1152+K1148 (1bb70ac1), C K1155 (2e188c47), D K1154 (746284a4), E K351 (0a16e218), F K392's seam half (e611bc2e), G K685 (630da3c0); all reviewed. Done in b3ca3046 (2026-11-03).

## K1160 (Done 2026-11-03)

- **K1160** · scripts/phone_pass.ps1 finds the phone among online android peers; -TailscaleHost is the override, default empty. Done in 0904b7ce (2026-11-03).

## K1159 (Done 2026-11-03)

- **K1159** · adb lookup folded into phone_ready.mjs (findAdb picker); phone_pass.ps1 delegates with --find-adb; phone.ps1's own lookup left beside them. Done in 0904b7ce (2026-11-03).

## K710 (Done 2026-11-03)

- **K710** · a real-time catch (and an extra's, and the sword's touch) cannot land through a broken run; contact counts tails but not broken runs. Done in 4b347cad (2026-11-03).

## K1161 (Done 2026-11-03)

- **K1161** · Muse batch 14: runs B-F landed K1160+K1159, K710, K711 (c), K732's desktop half and K740's first gap. Done in e11beadd (2026-11-03).

## K1114 (Done 2026-11-03)

- **K1114** · S1i: corner rounding back at the junction roots (rootBand 0.5). Done in 8b436272 (2026-11-03).

## K1138 (Done 2026-11-03)

- **K1138** · The backdrop speed slider tops out at 16x (Levi's call, 2026-11-03). Done in 56e6262f (2026-11-03).

## K628 (Done 2026-11-03)

- **K628** · Confetti (Levi 2026-11-03): the finish spray throws no streamers (as built); GPU confetti (K579) goes after K318 stage 1, where it is queued. Done in this commit (2026-11-03).

## K1164 (Done 2026-11-03)

- **K1164** · Master's history rewritten without the device addresses (force-pushed 2026-11-03; 2,456 commits from 7645fe67 on) and 3,823 quoted SHAs remapped; the old history is mirrored in ~/Backups, the map is `.claude/probes/K1164/commit-map`; leftovers K1166, K1167. Done in 82aa5072 (2026-11-03).

## K1170 (Done 2026-11-03)

- **K1170** · The key hints show the d-pad button that takes each run (Levi 2026-11-03: the arrows point along the runs, mostly diagonals no pad button presses; `hintMap` picks the smallest err). Done in 81081ab9 (2026-11-03).

## K778 (Done 2026-11-03)

- **K778** · an Undo button in the HUD's rules row; ruleUndos 0-5 (default 1) sets how many a run gets; the Stranded banner's Undo unchanged. Done in 82537593 (2026-11-03).

## K1158 (Done 2026-11-03)

- **K1158** · K1040's label pass keeps GL state from Pixi's tracking, without draw()'s queries (S3f step 1). Done in 1aac725b (2026-11-03).

## K1132 (Done 2026-11-03)

- **K1132** · key hints (the d-pad button that takes each run, K1170) sit out past the head marker; the reach placement and __knotKeyHintPlace are gone. Done in 415d131f (2026-11-03).

## K1162 (Done 2026-11-04)

- **K1162** · Doc and item-text errata from the ask-card pass, all 15 checked: Muse run 15C fixed the docs (b2ca45af; claims 4, 11 and half of 8 were wrong), Claude applied its seven item-text lines (K440, K626, K1128, K887, K656, K693 and the K207 note). Done in b2ca45af (2026-11-04).

## K1169 (Done 2026-11-04)

- **K1169** · Muse batch 15 (`docs/design/K1169_muse_batch15.md`): runs A (K1139 S2), B (K778) and C (K1162) done, each reviewed against its report and CI. Done in 95f8f0b0 (2026-11-04).

## K1171 (Done 2026-11-04)

- **K1171** · One Rules dropdown, Fragile runs: off, crack, snap, collapse, collapse (free); one link param (codec v10, `&cl=` gone); the Par rows disabled under the collapse options (Muse run 15E; shots checked). Done in 9a655597 (2026-11-04).

## K1173 (Done 2026-11-04)

- **K1173** · A Tug threads checkbox in Touch & feel (per browser, on by default, never in a link): off, a drag pans wherever it starts and a tap still plucks (Muse run 15F). Done in d41a02c9 (2026-11-04).

## K435 (Done 2026-11-04)

- **K435** · probes.md's FX-off burn pin waits two frames and says container.visible = false does not stop the burn FX; THE BURN's under-both-looks line was already corrected by K599. Done in 08e2165e (2026-11-04).

## K390 (Done 2026-11-04)

- **K390** · probes.md's fog A/B recipe passes &phw=0 (same-build controls about 700 px instead of 4054-7979); the start marker's two states stay unexplained, and the recipe says so. Done in 08e2165e (2026-11-04).

## K69 (Done 2026-11-04)

- **K69** · String mode (`pv=string`) on pre-G2.3 builds drew a 1-px diagonal sliver from the start to the exit marker (`?b.c&pv=string`, 6 moves); G2.3 doesn't show it, never attributed (G2 doc section 7, Follow-ups). Dropped: moot: G2.3 and later never showed the sliver, and since K83 (21a525e) that Graphics draws only the win ring (2026-11-04).

## K511 (Done 2026-11-04)

- **K511** · K334/K348 note (2026-10-15): K334's pointer queueing is superseded by Levi's correction in 2bcf771; K348's mid-move wait-tap leftover is now intentional for pointers. Dropped: a note, not open work: K334's queueing was superseded by 2bcf771 and K348's leftover is intentional (2026-11-04).

## K701 (Done 2026-11-04)

- **K701** · Section shader lengths rose again, limits now 47,750 / 64,150 characters (K324 s2: +85 each; `test/render/k320_slim.test.ts`). Dropped: a record, not open work: k320_slim.test.ts pins the section shader limits (57,430 and 73,850 today) (2026-11-04).

## K1166 (Done 2026-11-04)

- **K1166** · After the history rewrite (K1164), two things only you can do: send GitHub Support the drafted request so closed PR #1 stops serving the old commits, and reset the laptop's knotmaze copy before its next use. Dropped: Levi 11-04: “let's ignore this”: the Support request is not sent; the laptop reset is Residual K1181 now (2026-11-04).

## K1163 (Done 2026-11-04)

- **K1163** · Corner rounding's softer root gate (the root band scaled by the tip factor, Muse batch 16 Run H): the ten near-straight cusp corners now match S1f; row 15's corner goes on in K1180. Done in ab7cad9a (2026-11-04).

## K1175 (Done 2026-11-04)

- **K1175** · key hints recompute while the flow is on, so a disc never names a stale key on a bisector run. Done in 2a856876 (2026-11-04).

## K999 (Done 2026-11-04)

- **K999** · probes.md's paths narrowed to the probe scripts; K863's trace and data reads no longer carry it. Done in 2b302a3f (2026-11-04).

## K178 (Done 2026-11-04)

- **K178** · K79, K99 and K104 private-cache wrappers load the config with loadConfigFromFile, as K1139's tracked copy does. Done in 1a02e2b8 (2026-11-04).

## K1178 (Done 2026-11-04)

- **K1178** · Muse batch 16 (runs A-L, `docs/design/K1178_muse_batch16.md`), each through the chain's gate; the open leftovers stay on their own items (K484, K648, K1179). Done in 20453e7c (2026-11-04).

## K1179 (Done 2026-11-04)

- **K1179** · Thread geometry (Levi 11-04: rethink how thread bodies, junction rounds and gaps are built, maybe as a skin on the thread centres): reviewed (`docs/design/K1179_geometry_review.md`), no simulated skin; its one-rule outline failed the spike five times (S1-S1e, `docs/design/K1179_s1e.md`), so no rebuild. Done in b6174b00 (2026-11-04).

## K1183 (Done 2026-11-04)

- **K1183** · .claude/rules/render-field.md covers src/render/field/ and test/render/field/ with narrow paths, distilling only the binding form B and field-scene grammar from the design docs and code headers; no open K1179 question settled. Done in 9ebf6ace (2026-11-04).

## K1184 (Done 2026-11-04)

- **K1184** · Muse batch 17 (runs B-G: K1183 rules file, K711 b, K737 fire piece, K782 follower, K188 restart, K292 dog-ears gated for the look) reviewed by Claude. Done in 06a41d1d (2026-11-04).

## K292 (Done 2026-11-04)

- **K292** · the panel's corner marks and key line show for everyone, Seed row marked too (Levi 2026-11-04: yes as shown). Done in 38116577 (2026-11-04).

## K1187 (Done 2026-11-04)

- **K1187** · Fire with breaking runs: a broken anim run's unswept stretch draws its burn again (Muse batch 18 run D; Claude scoped the cut to a broken run in 222452e3). Done in 0a776aa0 (2026-11-04).

## K1188 (Done 2026-11-04)

- **K1188** · scripts/preview.ps1 reproduced and fixed: a -Root whose -Ref worktree files pass 260 chars is refused before creating anything (git 2.33: GIT_DIR too big); a killed -Ref server's temp worktree is cleaned by the next run under the same -Root, junction unlinked first, live siblings untouched (Claude read the cleanup: src-* under that root only, any doubt kept). Done in f5035e0d (2026-11-04).

## K1189 (Done 2026-11-04)

- **K1189** · Muse batch 18: K292 corner marks (38116577), K782 toast (8ba8dc69), K711 chase tap (ee46522e), K1187 burn (0a776aa0, scoped by 222452e3), K1188 preview.ps1 (f5035e0d). Done in f5035e0d (2026-11-04).

## K1192 (Done 2026-11-04)

- **K1192** · Muse batch 19 (`docs/design/K1192_muse_batch19.md`): K1186's flip count, K1182's biarc and Run F's look at its corners, K1191's examinations, K782's waiting follower. Done in 3ddaec22 (2026-11-04).

## K1182 (Done 2026-11-05)

- **K1182** · 19C's biarc rim, its rimCurveBiarc flag and their tests removed; the header beside K859's Hermite says why it stays out (the quadratic reads smooth, the biarc notched at all four targets). Done in b05e7a5a (2026-11-05).

## K1199 (Done 2026-11-05)

- **K1199** · Muse batch 20 (`docs/design/K1199_muse_batch20.md`): K1139 S5 (B), K1202's cause (C), K1186's crops (D), K1201's GPU step (E), K1196's timing (F), K1198's Plc1m and ij (G). Done in c3ab0a46 (2026-11-05).

## K1202 (Done 2026-11-05)

- **K1202** · cyc e210's kymograph step at the other band's cover edge: Muse's wider ramp (5e0d5914) changed nothing visible at 1x and stays off; the step is the two fields' mismatch, not the edge (K1190's fronts; notes). Done in 5e0d5914 (2026-11-05).

## K1203 (Done 2026-11-05)

- **K1203** · A pulse band ignored its child arm's end window: Run D's fix (a0f1d634, behind a switch) judged on by a GPU positive control, its `table_cyc.mjs` copy reads BAND EXTENT past the arm (notes); K1207 makes the window the only path. Done in a0f1d634 (2026-11-05).

## K1206 (Done 2026-11-05)

- **K1206** · Batch 22's Run A brief (`docs/design/K1208_muse_batch22_run_a.md`) has its draft check every path it cites, quote each number from the file that holds it, and list the paths in its report. Done in 76f3dbc6 (2026-11-05).

## K1186 (Done 2026-11-05)

- **K1186** · Fill look: no hold-and-fade, a layer-vote flip draws 0 px (21E). Done in 080d4b49 (2026-11-05).

## K1204 (Done 2026-11-05)

- **K1204** · Muse batch 21 (Runs B to G) ran through the chain, and Claude judged each run. Done in e43b2cfc (2026-11-05).

## K1119 (Done 2026-11-05)

- **K1119** · Cursive v7.0: Levi chose v6.8 on every sheet. Done in f7be8548 (2026-11-05).

## K1197 (Done 2026-11-05)

- **K1197** · Cursive c joins: Levi kept the old hand-set joins. Done in f7be8548 (2026-11-05).

## K1207 (Done 2026-11-05)

- **K1207** · In Muse batch 22 (K1208): remove Run C's switch (`setPulseCoverRamp`, 5e0d5914, off by K1202) and make Run D's end window (`setPulseBandEndWindow`, a0f1d634, on by K1203) the only path, re-freezing the pins it moves; it also says whether 21D's twin point is a fan pixel (K1203's notes). Done in 0af054cc (2026-11-05).

## K1190 (Done 2026-11-05)

- **K1190** · K1139 Stage 4's look calls (card `docs/asks/K1190.md`; sheets t4, t6 in `.claude/probes/K1139/out/s4/sheets/`): soften the sharp fronts (ji 33, ji 149); smooth ji 33's straight edges; ji 149's gold edge round again; fill the notch. Dropped: superseded by K1211 (Levi 2026-11-05: the light inside a junction must read as one seamless unit) (2026-11-05).

## K1200 (Done 2026-11-05)

- **K1200** · Light on loops (K1139 S4): pulses entering a loop from both ends meet halfway and fade out in pairs; Levi 2026-11-05: "Fine as is". Done in 4ac52bb0 (2026-11-05).

## K1126 (Done 2026-11-05)

- **K1126** · High contrast shows the ring ripple whatever ripple was picked (K368); Levi 2026-11-05: "It reads well". Done in 89836d3b (2026-11-05).

## K1001 (Done 2026-11-05)

- **K1001** · Corners where two threads split: Levi kept K830's rule (broad gaps round, narrow points sharp), so a split stays sharp. Done in 73186e5c (2026-11-05).

## K1196 (Done 2026-11-05)

- **K1196** · Two-ended pulses (K1139 S4) cost nothing measurable on the desktop (22E: head-base within the +0.22 ms drift between builds timed one after another; S4 alone +0.15 at rest, ~0 in play), so no Pixel run; the frame-tail watch is K1214 (notes). Done in 34d1e863 (2026-11-05).

## K1198 (Done 2026-11-05)

- **K1198** · Cursive ij: i and j on v6.8 (22G: the font's type-4 ligature lookups emptied, calt kept; only ij moved, 712 pieces equal); the six pins stay, each moves without it; the kit adopts it in K863's next stage (notes). Done in 5f5025de (2026-11-05).

## K1120 (Done 2026-11-05)

- **K1120** · Cursive v6.9 joins out of b, v and w (J3f): into b, f, h, k and l a straight climb to the 100 u attach limit, 53-57 u from the font (next: an entry rule after high exits); br, vr and wr meet r's cusp in a V; be and we show small repeated spikes; e after b/v/w has its own rule, landing up to 60 u into e (keep it, or fold it into K948's e-after-o rule, which moves oe) (`K1113_cursive_j3f.md` ## Handoff). Dropped: superseded: Levi kept v6.8's joins (K1119) and its c (K1197), so v6.9 to v7.2 are not used (2026-11-05).

## K1121 (Done 2026-11-05)

- **K1121** · Cursive v6.9 gates (J3f): locality fails, 157 of 1448 untouched pieces moved by up to 0.33 u (b's, v's and w's whole strokes were refitted; next: refit only the exit's stretch); seven rows newly fail rough (bt, vt, wt, ba, wa, and the ba and wa in bad and wave); 41 of the 78 joins sit at a bound; b/v/w font distance about 24 u (was about 3) (`K1113_cursive_j3f.md` ## Handoff). Dropped: superseded: Levi kept v6.8's joins (K1119) and its c (K1197), so v6.9 to v7.2 are not used (2026-11-05).

## K1144 (Done 2026-11-05)

- **K1144** · Cursive v7.0's leftovers (K1119's Handoff in `docs/design/K1119_cursive_j3g.md`): br, vr and wr dip into r as a tighter V (br newly fails roughness); five of six a/q joins fail it; q's low point is 0.4 u above the band; be, ve and we sit 40.8-42.0 u from the font (Levi: the v7.0 or the e60 column). Dropped: superseded: Levi kept v6.8's joins (K1119) and its c (K1197), so v6.9 to v7.2 are not used (2026-11-05).

## K1193 (Done 2026-11-05)

- **K1193** · Cursive c (v7.1, J3h): 14 of the 26 c joins sit at the 10 u bound of c's exit port (`docs/design/K1112_cursive_j3h.md`, Handoff). Dropped: superseded: Levi kept v6.8's joins (K1119) and its c (K1197), so v6.9 to v7.2 are not used (2026-11-05).

## K1145 (Done 2026-11-05)

- **K1145** · Cursive x5 (`R_DX=22 R_A1=-15 R_L1=10`): a steeper b, v and w exit (about -22 deg), if Levi wants v7.0's exits further down (K1119's Handoff). Dropped: superseded: Levi kept v6.8's joins (K1119) and its c (K1197), so v6.9 to v7.2 are not used (2026-11-05).

## K1209 (Done 2026-11-05)

- **K1209** · Retire the fillet layer vote (one fan layer; K1186), Muse Run I (22I): no pin moved; 0 px but the accepted fat11 ji104 drag3 (23/14 px). Done in cb5a7301 (2026-11-05).

## K1212 (Done 2026-11-05)

- **K1212** · K863's trace kit: g2 reads the angle, census rows keyed by id, word lists each id once (J3k). Done in 0136f455 (2026-11-05).

## K647 (Done 2026-11-05)

- **K647** · Path 8 (K336): Reset path during the winning move records the result but shows no card. Done in adee40a6 (2026-11-05).

## K744 (Done 2026-11-05)

- **K744** · Junction blips under the rule colors: gone on master at K749's junctions, alternate and cycle (desktop; Run K, 22K). Done in 0f63e3d5 (2026-11-05).

## K734 (Done 2026-11-05)

- **K734** · The hairline seam inside the i fork at xh 3: gone on master (Run K, 22K); the fork's pale disc and steps are K1220. Done in 0f63e3d5 (2026-11-05).

## K15 (Done 2026-11-05)

- **K15** · A joint's fan ahead of its arm during a reveal: gone, the fan follows the joint gate's knotFanAlpha (Run K, 22K). Done in 0f63e3d5 (2026-11-05).

## K218 (Done 2026-11-05)

- **K218** · Trail-mode junction caps' flat p step: gone at 7 stands, routed junctions skip the caps (Run K, 22K). Done in 0f63e3d5 (2026-11-05).

## K678 (Done 2026-11-05)

- **K678** · A K81 cover strip with fewer than 9 pairs of room drops a round join arc (falls back to the sample pair); no A/B scene reaches it (`RibbonMesh.coverPairs`, the joinery.ts cover loop; K580 s3). Dropped: unreachable today: cover strips exist only at routed fabric junctions, which carry no round join, and text scenes have joins but no routes (Run K, 22K: 50 seeds, 35,288 calls, 0 fallbacks) (2026-11-05).

## K987 (Done 2026-11-05)

- **K987** · Cursive: a G2 rule at a smooth node's retrace follower (n's kinks). Dropped: gone on v6.8: 22L (734c55b9) found n's smooth nodes at 0 deg turns and 0 jumps, 0 internal kinks in 713 census rows (2026-11-05).

## K927 (Done 2026-11-05)

- **K927** · Cursive fits stopping at nfev 600. Dropped: superseded: v6.8's bodies come from the few-node writer, with no trace fit (a 0.40, q 0.42 u off the trace; 22L, 734c55b9) (2026-11-05).

## K912 (Done 2026-11-05)

- **K912** · Cursive o and b exits per class, f's exit walk, per-left sets (K902). Dropped: superseded: v6.8 solves each join per pair from its port, no per-left sets or exit walk (22L, 734c55b9); ok's distance is K1090's (2026-11-05).

## K938 (Done 2026-11-05)

- **K938** · Cursive v5.2: zo at 142 u, five crossings into o. Dropped: gone on v6.8 (22L, 734c55b9): zo 2.96 u; ob, of, oh, ok and ol cross a body once each, as allowed (2026-11-05).

## K948 (Done 2026-11-05)

- **K948** · Cursive: the e after o, b, v and w (an elbow). Dropped: superseded on v6.8 (22L, 734c55b9): oe solved anew with no hook (its 12.69 u is K998's); be, we, ve keep the presets Levi kept (K1112) (2026-11-05).

## K990 (Done 2026-11-05)

- **K990** · Cursive f ends its lower loop in a corner into its exit, no curl (J3e, v6.8; 22L measured it, 734c55b9). Done in 636bd685 (2026-11-05).

## K1219 (Done 2026-11-05)

- **K1219** · Loop ji 12's dark triangle: slot 28's casing fade on ch5's gold (22O; `gap_mask.ts:802`, K1218 S1's). x4 ji 149's teal notch: not the mask, the fan's untraveled web past the gold band's round edge (`junction_field.ts:358`): after K1211 S5, in its file; notes `## K1218 (2026-11-05, 22O reviewed)`. Dropped: folded into K1218 S2 (docs/design/K1218_s2_fused_junctions.md) (2026-11-05).

## K1208 (Done 2026-11-05)

- **K1208** · Muse batch 22: runs B to P through the chain; Run D dropped, since K1211 S6 removed the pulse bands it crossfaded. Done in 27d103d1 (2026-11-05).

## K1213 (Done 2026-11-05)

- **K1213** · Cursive v6.8: word-final s and p run on in a flat tongue, the i and j dots are dashes, the q tail steps at 5x; J3k's S2, P1, D2 and Q1 follow the font, each local. Dropped: Levi answered 2026-11-05: "all word-end letters should have a tail, but both the s and p tails are currently bad. Tails should match the curvature they pass by and swoop up more. D2 for [the dots] is good. ... Q1 is good." K863 J3l builds it (docs/design/K863_cursive_j3l.md) (2026-11-05).

## K1218 (Done 2026-11-06)

- **K1218** · Every junction one fused unit (Levi, window 84): S2 fused the gold, S3 smoothed the gap edges, S4 the gold path's edge, and S5-S7's swept arcs (a web paints each arm at its own ribbon's arc) took out the lines, creases and staircases inside the junctions; K1227-K1231 hold what is left. Done in e4075024 (2026-11-06).

## K1225 (Done 2026-11-06)

- **K1225** · Cursive word-end tails: s and p as J3l or J3lc, and the new b, v, w, o and f tails (`docs/asks/K1225.md`; K863 J3l, 6c4ae88b). Dropped: Levi answered 2026-11-06: J3l for s and p; b, v and w should turn out of their cusp about ESE and swoop up (at a word's end and into high-entry letters; into low-entry ones the sharp cusp stays, the swoop starts later); o's tail hugs the o about 10 deg further; f's tail reaches the baseline and leaves along its pre-cusp stroke, to fuse into a spur. K863 J3m builds it (docs/design/K863_cursive_j3m.md) (2026-11-06).

## K1228 (Done 2026-11-06)

- **K1228** · Cross ji 51's inner-turn notch: a run of folding samples collapses its inner vertices onto the legs' inner-offset crossing, so R < h turns cover the half-width (0 background px, 0 strip flips on cross, loop and x4; pinned by test/render/ribbon_inner.test.ts). Done in ffbd64f3 (2026-11-06).

## K1239 (Done 2026-11-06)

- **K1239** · K868's scene export checked against the old ink: accurate. On-screen anchored ends now get their caps. The field's crossings differ from the old ink by K868's design (no gaps), so IoU against the old ink was the wrong target; the one stroke the field drops went to K1040 S4d. Done in b5d9c9c5 (2026-11-06).

## K1246 (Done 2026-11-06)

- **K1246** · Corner radius now follows the frame: V feet are the builder's global footArm (estD ± 4h) search and r is the 32-node gate integral recomputed per frame (margin/steep/slack/root). Moved def: 386 corners, 0 with |Δr|/|Δq| > 0.005 vs fresh (was 132); frame integral matches builder r bit-for-bit on the diagnosed corner. Residual moved over2 is exposure partition, filed separately. Done in 4db4a713 (2026-11-06).

## K1236 (Done 2026-11-09)

- **K1236** · Cursive J3m's looks (card K1236). Levi, 2026-11-09: b, v and w's exits a little more downward; f's word-end tail shorter, flatter and smooth, p's shorter and flatter; o, q and a fine. Goes to K863 J3n (brief 42d4c9f7). Done in 42d4c9f7 (2026-11-09).

## K1244 (Done 2026-11-09)

- **K1244** · A pulse crosses a junction as one soft glow (K1211 S6). Levi, 2026-11-09: kept, 'I guess it's ok, but it still isn't perfectly smooth'; the smoothness is K1250's. Done in 13aab452 (2026-11-09).

## K1211 (Done 2026-11-09)

- **K1211** · One seamless light inside each junction for pulses and the gold path (S6), kept on K1244; fire and collapse are K1210, the remaining smoothness K1250. Done in 13aab452 (2026-11-09).

## K1253 (Done 2026-11-09)

- **K1253** · WASM vs JS on the outline's kernels: 1.6-1.8x on footNearM and marginOfC replayed alone, bit-exact, but no measurable gain swapped into def's frame; no port now (docs/design/K1247_wasm_kernel.md handoff). Done in e60dff3a (2026-11-09).

## K1251 (Done 2026-11-09)

- **K1251** · J3n's looks (K863, card K1251). Levi, 2026-11-09: the variant everywhere (b, v and w at a word's end and into high-entry letters, f, p); the kit's build is work38/cand/J3NV. Done in 15cb9922 (2026-11-09).

## K1040 (Done 2026-11-09)

- **K1040** · Junction renderer redesign (K868's goals): the label, borders and corners as a per-pixel function of the frame on the GPU, in two raster passes (a depth-tested label, band strips MAX-blended), checked against form B's float64 reference. Dropped: superseded by K1240 (Levi, 2026-11-09: keep the redesign, no fallback to K1040's GPU field); its open checks (the pop census, the fades in motion, check #13) fold into K1240 when the outline reaches the app (2026-11-09).

## K1257 (Done 2026-11-09)

- **K1257** · form B grows corners with the outline's closed-form pieces (src/render/field/corner_cf.ts): 71 corners over 0.5 device px from the outline's -> 0 (max 0.026 px); outside corners bit-identical (k1257_same.ts, 27 scenes); form_b.test.ts's acute pair re-frozen (r 0.170935 -> 0.170801 h); Claude re-ran sliver, same and the field tests and viewed the crops and the fbb shot. Verify's 48 are the stale base tables, not form B. Done in 0656cf58 (2026-11-09).

## K1097 (Done 2026-11-09)

- **K1097** · K1040 S3, the label pass (F7 of `docs/design/K1040_junction_field.md`): the depth-tested label on the GPU, gated by oracle30's verdicts on the 12 scenes (0 DEFECT closes K1033), the recordings' pops and the Pixel's 2 ms. Dropped: superseded by K1240 with K1040 (Levi, 2026-11-09: keep the redesign, no fallback to K1040's GPU field); its owed Pixel batch picked levers for that field's label pass (2026-11-09).

## K252 (Done 2026-11-09)

- **K252** · the head's 0.45 s show delay checked on the Pixel (round 2026-11-09b): 222 taps, 11 off-screen episodes, every blip 103-378 ms hidden, every excursion 638-1039 ms shown (pending 424-480 ms), none between; agrees with the desktop, no change. Done in aca6b86a (2026-11-09).

## K1263 (Done 2026-11-10)

- **K1263** · k1247c_final.ps1 exits nonzero when a step fails; k1247s10_base.ps1 re-makes the baselines from master's outline. Done in 0de40350 (2026-11-10).

## K1271 (Done 2026-11-10)

- **K1271** · Redesign outline (K1247 s11): the shallow-crossing under-thread edge keeps its new end (Levi, 2026-11-10); the look there is still wrong in both versions, see K1279. Done in 3e50c773 (2026-11-10).

## K1279 (Done 2026-11-10)

- **K1279** · Redesign crossings match form B away from junctions: census 2916 crossings, differing 1584 -> 458, 0 worse, 0 off-junction (ghost pieces, form B's burial fade on edge lines, longer pass spans); junctions left to K1283. Done in f2231a19 (2026-11-10).

## K1277 (Done 2026-11-10)

- **K1277** · the fill is plain triangles fixed at structure (fill_tri.ts: strips, cap fans, tail strips, junction ring fans; draw order = item index; over/under by form B's per-pixel depth key; no stencil). At rest every scene beats master (def fill/paper 200/406 -> 44/60, muse_hash 422/2021 -> 241/267); def motion topology constant, fill 32069 -> 548 px, paper 78508 -> 66; cut 273 pink as form B; K1273 speck 2 -> 0 px. Claude viewed the crops. Left: K1283 end-arm sliver, K1285, K1286. Done in 4d168bb4 (2026-11-10).

## K1273 (Done 2026-11-10)

- **K1273** · K1247 s14 leftover, the 2 px speck at muse_hash (26.86, 22.32): closed by K1277's triangle fill (a fold overdraws instead of dropping out), 2 -> 0 px, loop eyes stay paper. Done in 4d168bb4 (2026-11-10).

## K1282 (Done 2026-11-10)

- **K1282** · the outline's draw order from positions: nothing draws by regionsPhaseC's depthAtC sort since K1277 (fill order = structural item index, over/under per pixel); the sort is dead weight in outline.ts, remove it when stage 16 frees the file. Done in 4d168bb4 (2026-11-10).

## K1280 (Done 2026-11-10)

- **K1280** · K1240 outline jumps where a station's s crosses a centreline vertex: the tie spread gives each tie run a continuous s; def j47 1.243, j146 1.007, j158 0.264 px -> no jump (K1247 s16). The jitter-check crossings (muse_hash x61, x182, ...) now 0 jump px in k1279_motion. Done in 541d22fb (2026-11-10).

## K1290 (Done 2026-11-10)

- **K1290** · answered, not adopted: forward corner-arc ends cut def jump pairs 66 -> 4 (muse_hash 33 -> 14) but census vs form B +1.8%, frame() +6%, concentric corners (j55, j156) still switch roots, and the corner-foot bites stay; follow-up in K1281. Done in 97f4f2e2 (2026-11-10).

## K1293 (Done 2026-11-10)

- **K1293** · outline_port.test.ts's second frame (a rigid 0.3 rad turn) leaves every corner degenerate, so its pins there exercise no arc; give it a frame with real corners (K1283 handoff, docs/design/K1283_junctions.md). Done in fe4dd895 (2026-11-10).

## K1321 (Done 2026-11-12)

- **K1321** · the census reference draws the approved rounded look at classes (a)/(c) and the fillet yield (census_k1321c: stray_ink 25 -> 12, nothing new). Done in a8bab56a (2026-11-12).

## K1322 (Done 2026-11-12)

- **K1322** · The record fill keys every strip as fillFrame does (K1247 s26), tied by test/render/rec_tie.test.ts. Done in caceed3a (2026-11-12).

## K1332 (Done 2026-11-12)

- **K1332** · c8's quad and stair edge cleared in both fills (fan mid-mouth key + FLOOR_EDGE, K1247 s27, with 5b345bd9). Done in 809d8421 (2026-11-12).

## K1327 (Done 2026-11-12)

- **K1327** · the GPU record fill within 0.0016 px of its CPU twin on every census scene (span-end ties, exact column rule; brought in by 49afe511). Done in 45257b7e (2026-11-12).

## K1328 (Done 2026-11-12)

- **K1328** · a tracked mirrored fixture in rec_tie (g41_user_tw64, c32's strip). Done in 7d4018a9 (2026-11-12).

## K1331 (Done 2026-11-12)

- **K1331** · muse_hash x22's twist-eye smear cleared by a self-pass burial rule in draw.ts tieAlpha and its BAND_FS twin (self_bury.test.ts); the census now counts form B's own smear there (K1324 s2). Done in 943ae592 (2026-11-12).

## K1333 (Done 2026-11-12)

- **K1333** · one shared form B cache for every checkout in the main checkout's .claude/probes/K1314/out/fb, fbf (tmp + rename writes, length-checked reads, rename-aside pruning; two concurrent runs matched one run) (K1325 s1). Done in 21dad33d (2026-11-12).

## K1334 (Done 2026-11-12)

- **K1334** · Census reference smears where a chain crosses itself: muse_hash x22 (414 px), x345 (19.996, 3.944) 225 px, j116 (25.518, 13.825) 696 px, x58 (0.113, 15.187) 527 px. rp=outline draws them whole since 943ae592, so census_k1324s2a counts form B's flaw (stray_ink 7 -> 10). Dropped: folded into K1325 s2 (docs/design/K1325_s2_self_crossing_reference.md) with x304 (2026-11-12).

## K1325 (Done 2026-11-12)

- **K1325** · the census reference draws x304, j30 and muse_hash's five self-crossings (x304, x22, x345, j116, x58) whole; census m1 -> k1325s2: stray_ink 9 -> 4, total 22 -> 17, nothing else moved. Done in 3026bfc3 (2026-11-12).

## K1324 (Done 2026-11-12)

- **K1324** · no contact pass inside one junction group (s1), muse_hash x22's self pass buried whole (s2, selfBury + BAND_FS), and the census band's lower-join seam at x22 (s3, draw.ts bandData splits edges where the tie bends); c8's hard edge is K1315's end, c8's dotted seam is K1346. Done in 0a9119cd (2026-11-12).

## K1338 (Done 2026-11-12)

- **K1338** · frame/band speed (s29: tailFoot boxes, fill reuses band feet; s30: what changes per frame, the 1.75x was machine load (quiet master def worker 72 ms, frame 38.2), KF_INC prototype off by default, the six-stage plan to ~7-9 ms in docs/design/K1247_s30_path_to_gate.md). Done in 8c31261b (2026-11-12).

## K1344 (Done 2026-11-12)

- **K1344** · j116's crease: cutTailHooks cuts a tail walk's hook at a swallowtail narrower than its step (6 of 187 tail_look finds were this fold, 0 after; bar kinds unchanged). Done in d49c248d (2026-11-12).

## K1346 (Done 2026-11-12)

- **K1346** · outline folds cut to 0 in all 12 census scenes (c8 fan seam, fill walk K1350, sub-pixel turn-backs); fold checks cost 0.5-0.7 ms per def frame. Done in 48add3d8 (2026-11-12).

## K1350 (Done 2026-11-12)

- **K1350** · fill walk and sub-pixel turn-backs cut with K1346 (turn-backs 0, fill folds 0 in all 12 census scenes). Done in 48add3d8 (2026-11-12).

## K1341 (Done 2026-11-12)

- **K1341** · K1247 s28's exact cuts: zChains 23% faster on def, 20% on muse_hash, 43% on fat, bit-identical (s2, 1da71a35); def fill's apparent +1-2.7% was a slot bias in the A/B harness (Muse s3: null test, swap-averaged k1341s3_ab.ts), no src change; muse_hash fill/band residual K1358. Done in 96edc35e (2026-11-12).

## K1352 (Done 2026-11-12)

- **K1352** · Span-local L/Lcut addressing (s30 plan stage 4, first half): an arm's reach samples its crossing partners by arc length (reachOf), so one moving chain re-dirties its partners' corners: corner cache hits stay at 39% def, 19% muse_hash with the snap on (K1247 s31 handoff, `docs/design/K1247_s31_snap_phase_caches.md`). Dropped: superseded by K1247 s35 (docs/design/K1247_s35_route_review.md): the incremental frame stops (its ceiling misses the bar, and under a pool each model sees only every Kth frame), so span-local addressing for its caches is not needed (2026-11-12).

## K1356 (Done 2026-11-12)

- **K1356** · K1247 s33's jlocal fixpoint costs 18.8 ms p50 / 88.6 ms p95 on def whenever the snap is on (inert while KF_INC.snap is off; s34 step 4 targets ~1 ms). Dropped: superseded by K1359: the snap (KF_INC.snap) stays off and is being removed with the incremental route (K1247 s35) (2026-11-12).

## K1319 (Done 2026-11-12)

- **K1319** · The K1045 open eye at muse_hash j73 in rp=outline: its ink ring closes round at the right tip, where form B cuts it off at an angle (form B's j73 corner takes the same far meet as j74's and never rounds it). Dropped: Levi, 2026-11-12: 'the round version of course'. rp=outline already draws it round; no change. The census's j73 stray_ink spike (262 px) is form B's flaw, not a bar find (2026-11-12).

## K1357 (Done 2026-11-12)

- **K1357** · rp=outline's drag feel: Levi, 2026-11-12, 'unacceptable' at 9-10 Hz; the pool (s36) lags more (250-340 ms), so no clip re-ask; the route changes (K1362). Done in b3ea2ad4 (2026-11-12).

## K1366 (Done 2026-11-13)

- **K1366** · K1362 tables lane: buildTables (tables.ts) at or under 2 ms on def, output unchanged (digest vs master), beside K1362 s4's shader work (brief docs/design/K1362_t1_muse_tables.md). Done in e216acb0 (2026-11-13).

## K1370 (Done 2026-11-13)

- **K1370** · Muse t2: exact corner reuse is impossible (0.000 of vertices bit-identical between consecutive drag frames); a bit-identical slice-worker pool shipped, gated to junction-free builds because its serial prefix (6-8 ms) made muse_hash slower, so def/muse_hash/fat still run the single build (def 10.5 ms). Follow-up K1374. Done in 682a1afa (2026-11-13).

## K1372 (Done 2026-11-13)

- **K1372** · rp=gf: stage 5 tile routes removed by s6 (keys per bin made per-tile bounds moot). Done in c55d015b (2026-11-13).

## K1382 (Done 2026-11-14)

- **K1382** · K1362 course check answered: Levi (2026-11-14) - 30 fps in motion acceptable, 60 better, the intro physics first; next is K1369 s1 (intro settle + drag on the Pixel, CPU clocks). Done in 1b69ce1b (2026-11-14).

## K1383 (Done 2026-11-14)

- **K1383** · rp=gf reveals the intro (gf_reveal.ts mask table + reveal program variants; channel closed until the reveal ends). Done in 03102199 (2026-11-14).

## K1388 (Done 2026-11-15)

- **K1388** · the site tester refreshes lean first (pluckSiteTester), footprintsWrong 0 in k1387_exact (K1387 s1). Done in 119249c0 (2026-11-15).

## K1399 (Done 2026-11-15)

- **K1399** · rp=gf's colour table is static (rebuilt only when colour inputs change): 27,081 colours (41% of the cap), no lag, look 0.19-0.21 ms/frame in the drag (K1389 s2). Done in 38b73e87 (2026-11-15).

## K1404 (Done 2026-11-15)

- **K1404** · rp=gf's default intro draws the reveal sparks but no ribbons, while today's look draws them (at rest both show the fog, so the empty end is parity); K1383's 11-14 sheet drew ribbons through it, so a later stage regressed it, also on s1 119249c0 (`.claude/probes/K1387/out/s2h_def_sheet.png`, `k1387_sheet.mjs`). Done in f1e70048 (2026-11-15).

## K1405 (Done 2026-11-15)

- **K1405** · rp=gf in play draws no gold traveled path (today's look does), also on s1 (`.claude/probes/K1387/out/play7_gf_head.png` against `play7_today_head.png`). Done in 58f8a9ca (2026-11-15).

## K1398 (Done 2026-11-15)

- **K1398** · rp=gf crossing gaps clear to the background where today's paint a flat dark casing colour: in the border look gf's outline reads redder and fainter (today 11k-21k pixels darker than the background, gf about 1.4k), and in fill today shades the under-thread softly where gf draws a crisp line (K1389 s1 handoff, .claude/probes/K1389/out/z_pair.png). Done in 2830d103 (2026-11-15).

## K1374 (Done 2026-11-15)

- **K1374** · rp=gf build worker: make the slice pool (gf_slice_worker.ts, Muse t2) win on junction builds, or remove it: partition pins by chain and the chunk merge by cell range, or transfer the scene to the slices as typed arrays, so the coordinator's 6-8 ms serial prefix goes. Done in 84863c99 (2026-11-15).

## K1408 (Done 2026-11-16)

- **K1408** · Muse batch 23: six runs landed, all deploys green: K1407 census 239 -> 61 (bb4a74f1, 45f0e838; regressions vs Levi's bar K1416), K1404 (f1e70048), K1405 (58f8a9ca), K1398 (2830d103; dashes K1417), K1374 pool -41%/-37% on junction builds (84863c99). Done in 9f23f7d1 (2026-11-16).

## K1417 (Done 2026-11-16)

- **K1417** · rp=gf border look: the gap-band casing dashes removed; the border draws the faint outline (24A). Done in 24ae5489 (2026-11-16).

## K1415 (Done 2026-11-16)

- **K1415** · rp=gf crossing-gap fade scaled by the crossing angle, today's max(sin, 0.2) (24A). Done in 24ae5489 (2026-11-16).

## K1416 (Done 2026-11-16)

- **K1416** · rp=gf against Levi's bar at K1315 ends: c1's six stubs (rows 5-10) and spots 2, 12, 13 now end at the over thread's outline (K1407 c2's fillBur); the eye continues under K1407 c3. Done in 46c4f05b (2026-11-16).

## K1396 (Done 2026-11-16)

- **K1396** · rp=gf: the K76 thread reveal (explore view) is not handled; only the appearance reveal is (docs/design/K1383_s1_gf_reveal.md handoff). Done in 0a5e2d1c (2026-11-16).

## K1433 (Done 2026-11-16)

- **K1433** · rp=gf step back trial: the union field is not the fix (every variant draws stray ink or turns the corner into a deep V; no spot better by eye); step 4 stays; the open spots and about 2,030 smudges come from per-pixel grouping and tie order, which the graph knows at table time (K1435; test v2 K1436). Done in eee0b835 (2026-11-16).

## K1435 (Done 2026-11-16)

- **K1435** · rp=gf table-time grouping probe: membership from each junction arm's home interval with a depth ramp (mode tgr) removes the ghost threads and smudges (tie+ramp finds 2030 to 547 over 12 scenes; spot 16 and smudge 1 clean, 25 spots unchanged; Claude checked sheet_spots_1 and sheet_variants_worst_1); order stays per pixel (crisp graph order leaves stubs); src stages K1438, K1439. Done in 02c2e598 (2026-11-16).

## K1440 (Done 2026-11-16)

- **K1440** · rp=gf look: where a thread dives under a junction, K1435's membership ramp fades it in softly; rp=outline cuts it crisply, and the crisp variants (tgm) leave stubs elsewhere. Dropped: answered by Levi 2026-11-16: not a fixed look; the fade where a thread dives under a junction follows the crossing fade parameter (fadeLength), adjustable live, 0 = crisp. A Done of K1438's brief (2026-11-16).

## K1427 (Done 2026-11-16)

- **K1427** · rp=gf spot 16 and spot 6 (form B's demoted-arm V): member()'s second loop skips an arm rooted with the first loop's arm (the other half of a through pass); both match rp=outline at 4x (Claude checked), census 16/0/11/14 with 32 new exceptions (form B's V), bench within 5%. Done in e3297511 (2026-11-16).

## K1438 (Done 2026-11-16)

- **K1438** · rp=gf junction membership from the arms' home intervals in tables.ts + eval.ts, behind a switch that is off (GF_HOME / buildTables home:true); the fade follows fadeLength live; CPU scan tie+ramp 1797 -> 435 finds, 28 of 29 spots clean; table size unchanged, off = master's digest. Done in ca42a4de (2026-11-16).

## K1439 (Done 2026-11-16)

- **K1439** · rp=gf home membership mirrored in the shader behind gfh=1 (off by default, acts only with rp=gf); fade follows fadeLength live with no rebuild; GPU = mirror on def, 3 px past 1e-2 on muse_hash (float ties); flag off pinned by shader/keys/pack digests; no measurable frame cost on the desktop. Done in c11be7ae (2026-11-16).

## K1423 (Done 2026-11-17)

- **K1423** · K1415 residual (24A): rp=gf shallow-crossing fade still off at eye walls (seed3 ci346 err 0.110, seed5 ci248 0.481; ci77 0.033, ci345 0.063 pass): window-end and along-eye behaviour plus section-colour contamination of the scan, not fadeP width; needs a window-aware gap or a direct edge scan (.claude/probes/K1417/out/24A/fade_*.txt). Done in 72620196 (2026-11-17).

## K1418 (Done 2026-11-17)

- **K1418** · Muse batch 24 (rp=gf look matches today): 24C, 24E, 24G landed whole; 24D, 24F, 24H, 24I in part; leftovers K1424, K1431, K1434, K1446, K1447 go to batch 25 (K1448). Done in fc861dea (2026-11-17).

## K1449 (Done 2026-11-17)

- **K1449** · home leftovers (gfh=1 only): the home ramp is full to the tie depth; fadeLength 0 is a crisp cut (690 -> 203 finds); default 435 -> 368, short of 250 (rest in K1451); flag-off pixels equal (0 px). Done in 7657e03b (2026-11-17).

## K1450 (Done 2026-11-17)

- **K1450** · rp=gf's maze blinked: its render callback skipped any frame drawn into a filter texture, and a live pluck ripple (K279) filters the world, so music mode's auto plucks hid the maze most of the time (since adac76dd); it now draws to the screen and restores the filter's target; guard: .claude/probes/K1450/hold.mjs (ordinary load, 60 frames). Done in dcf4b082 (2026-11-17).

## K1458 (Done 2026-11-17)

- **K1458** · rp=gf fades the under thread before a crossing as today's does and follows the live slider (gf baked the gap only inside the pixel's candidate list; joint window cap, per-side clearance scales and a re-bake on a sleeping knot ported); panel rewrites keep rp/gfh. Live on c5fc87d1: hold.mjs 60/60 on both links, real slider drags change the fade at 0.14/0.28/0.62/1.2 in gf and gf+gfh. Done in c5fc87d1 (2026-11-17).

## K1455 (Done 2026-11-17)

- **K1455** · the border look (tlk=border) under rp=gf: gf's thick near-black strokes on both edges stay; today's thin section-tinted strokes are not the bar. Dropped: decided, no work: Levi 2026-11-17 "Keep gf as it is" (recorded in .claude/rules/render-gpu-field.md) (2026-11-17).

## K1434 (Done 2026-11-17)

- **K1434** · rp=gf: under a burn (K290) the explore shader's char/ember/smolder shading is not ported, and corner gates read the declared pieces rather than the burn gate pieces; gf draws the pieces' visibility (burnt-gone holes included) but no char darkening (K1396 24E handoff). Done in 44d54de8 (2026-11-17).

## K1460 (Done 2026-11-17)

- **K1460** · rp=gf crossing-fade leftovers: stages 1-4 fixed the dotted line, the kink-loop tick, the radial bands and the long-fade seams; stage 5 found today's protect term makes no visible difference at 4x at any fade (d23f3473 tried, e25d042f reverted) and junction B matches today once gf's thread colour is mapped to today's (sheets .claude/probes/K1460/out/s5/jb_*.png): the colour goes to K1474. Done in 7fe4b9c6 (2026-11-17).

## K1454 (Done 2026-11-17)

- **K1454** · rp=gf: a pluck ripple (K279) draws over the maze instead of bending the threads (K1450's fix draws the maze to the screen past the ripple's filter); the full fix composites into the filter texture through Pixi's projection, in gf_pass.ts / gf_look.ts composite shaders (Handoff K1450). Done in b01cc37b (2026-11-17).

## K1481 (Done 2026-11-18)

- **K1481** · gf's compile poll waits on a 250 ms timer, so it no longer asks for a full rebuild on every frame while programs compile (251 of 251 rest frames before, 46 per 10 s after); the frames left are the link's own ambient paint, which today's renderer runs at the same rate without gf. The cold wait stays with K1456. Done in 0fc195b8 (2026-11-18).

## K1474 (Done 2026-11-18)

- **K1474** · gf fill matched today: the composite kept destination alpha, so a transparent backdrop added its colour (21,27,40) to every section colour; fill look now writes coverage alpha (border/both keep old blend). Strict interiors max 1/4/0 on ?3/?7/?b, border 0 px outside panel. Done in 649de0f4 (2026-11-18).

## K1492 (Done 2026-11-18)

- **K1492** · rp=gf's border outline fades over the crossing gap's whole ramp and follows the Crossing fade slider; seen on Levi's live link at fl 0.14 and 1.2 (.claude/probes/K1492/live/crop_014_vs_12.png). Done in 79b64bd8 (2026-11-18).

## K1495 (Done 2026-11-18)

- **K1495** · rp=gf's crossing fade equals today's on Levi's link: both ramp about 12 px at fl 1.2, held there by today's own junction limits, which gf copies (table and sheets: .claude/probes/K1495/out/sheet_reach.png, prof_cause.txt); no src change. Done in 39c29aad (2026-11-18).

## K1498 (Done 2026-11-18)

- **K1498** · Crossing fade on dense mazes (both renderers): on Levi's link the fade at 1.2 runs about 12 device px, not the ~51 the value asks for, because today's fade is held back near junctions (crossing_gaps.ts: FADE_JOINT_FLOOR's clearance scale, and the gap window's end about 43 px from the crossing); with the clearance scale off it reaches 14.5 px, and the window is the harder stop (K1495, .claude/probes/K1495/out/prof_cause.txt). Dropped: Levi, 2026-11-18: keep as is. A high fade keeps today's junction limits in both renderers (2026-11-18).

## K1476 (Done 2026-11-18)

- **K1476** · Muse 26G: a never-clearing gap window ends at the joint room; the long line is gone on muse_default_tw and muse_hash (a short speck remains at its left end, K1503; other scenes' changed sides: K1501). Done in 5dfb8810 (2026-11-18).

## K1477 (Done 2026-11-18)

- **K1477** · rp=gf: the under thread's border stroke tapers to a point and stops past a crossing at ring x68 (19.4, 20.0; 963 px in K1436's screen scan), g41_ring_tw64 j24 (the same spot, 660 px) and x67 (18.0, 20.6; 296 px); today's stroke runs through, the fill matches. Dropped: cause found by Muse 26H (no fix landed); continued as K1502 (2026-11-18).

## K1500 (Done 2026-11-18)

- **K1500** · rp=gf fades the thread away from the marker discs like today (Muse 26K, handoff b323cc2b; tiles viewed). Done in 8a48e50a (2026-11-18).

## K1513 (Done 2026-11-18)

- **K1513** · K1502 follow-up (Muse 26L, 2026-11-18): on Levi's link (?3.FGH1HtvQeDjm6e4BII&xp=off&am=instant&rp=gf&gfh=1, hash fff8c9e5, .claude/probes/K1482/cap.mjs) list the sites whose border ink changes by more than 8 px with the home-off reach key windows (K=1.0) against master, each on a 4x tile master|new named better/same/worse; the muse_hash j49 tail-join class (26L5 bar, 17 px) is the one to watch - no site may turn worse. Dropped: answered by K1482 stage 11's recount on ad89a560: K1502 moved 10 sites on Levi's link by more than 8 px and broke none (out/s11/classes_base.txt); the x68 cut:plain class stays described in K1502 (2026-11-18).

## K1501 (Done 2026-11-18)

- **K1501** · Muse 26M: every changed window side better or same on screen (def, ring, g41_ring_tw64, lightpaper 0 px; g41_user_tw64 9 clusters, fill viewed); no source change. Border look of two of them: K1518. Done in 0286d168 (2026-11-18).

## K1507 (Done 2026-11-18)

- **K1507** · Muse 26O. Done in d3164dc2 (2026-11-18).

## K1508 (Done 2026-11-18)

- **K1508** · Muse 26O. Done in d3164dc2 (2026-11-18).

## K1509 (Done 2026-11-18)

- **K1509** · Muse 26O. Done in d3164dc2 (2026-11-18).

## K1511 (Done 2026-11-18)

- **K1511** · Muse 26O. Done in d3164dc2 (2026-11-18).

## K1512 (Done 2026-11-18)

- **K1512** · K1482 j49's tick needs how far a fused joint's fan reaches along the OVER thread (today's fan paints the over's outline across the under's faded tip); the window bake carries only the under thread's joints, so it is a new baked number, after Muse Run M leaves the bake (docs/design/K1482_s10_borders.md handoff, out/s10/pixels.txt). Dropped: folded into K1482 stage 15 (the baked per-crossing flag) (2026-11-18).

## K1520 (Done 2026-11-18)

- **K1520** · the K1436 bar never prunes: one ~1 GB build + src worktree per compared commit under TEMP\k1436s3-prev (10 GB) filled the disk 2026-11-18 21:13 and ended Muse Run P's checks; prune at start, refuse under 6 GB free (Muse Run Q part 1, docs/design/K1464_muse_batch26.md). Done in 1d678482 (2026-11-18).

## K1499 (Done 2026-11-18)

- **K1499** · rp=gf fades the thread away from the start and exit markers as today's does: Muse run 26K did this work and recorded it under K1500 (the run's brief carried the wrong ID); the dives item that K1500 held is re-filed as K1525. Done in b323cc2b7 (2026-11-18).

## K1521 (Done 2026-11-19)

- **K1521** · rp=gf, Crossing fade at joints: since K1482 s15/s18 an outline cut beside a fused joint (flagged crossing sides, about 1000+ slots on link A) starts at the over thread's edge and fades over 0.3 of the slider's length, so at a large fade (1.2) those outlines run nearly up to the over thread while ordinary crossings fade over the full length (29k px on link A; picture .claude/worktrees/agent-a077003d003b40d70/.claude/probes/K1482/out/s18/sheets/fl12_top.png). Dropped: Levi 2026-11-19: keep. Joint-side outlines keep the short 0.3 fade at every Crossing fade setting; no change (2026-11-19).

## K1490 (Done 2026-11-19)

- **K1490** · rp=gf border look at sharp V's (K1482 stage 3): where two threads' outlines converge at a sharp angle the ink runs together into a dark wedge, or leaves a light sliver under a pixel wide (wedge sites j15 j50 j82 j143 j158 t23e t59s t73e t84e, slivers j95 j147 t43s t56s: 13 of the 46 faulted sites). Dropped: answered, Levi 2026-11-19: 'Fix the wedges and notches, accept the slivers'. The 14 sites (wedge j15 j50 t23e t59s t81s t84e; notch j4 j14 j41 j47 j59 t4s t45s t58e) are K1482 stage 20; the 5 slivers (j71 j95 j147 t43s t56s) are accepted (2026-11-19).

## K1522 (Done 2026-11-19)

- **K1522** · rp=gf, the last two joint-side sites (j29, j49) are ordinary under-pass gaps ending next to a joint; closing them means joining the under thread's outline to the over thread's (no gap) at about 74 other crossings (u19) or about 11-17 under-tail and junction gaps (v19 / w19, a dot left at j50), which removes the over/under cue there. Dropped: Levi 2026-11-19: 'Keep today's gaps'. j29 and j49 stay as ordinary crossing-gap endings; the u19/v19/w19 joining rules are not landed (patches stay in .claude/probes/K1482/s19/) (2026-11-19).

## K1515 (Done 2026-11-19)

- **K1515** · At fused junctions today's renderer draws straight fan strokes through the junction where rp=gf's border look follows the threads' curves (j55, j36, j87, t16e, t2s on his link; K1482 stage 12). Dropped: Levi 2026-11-19: 'Keep the curves'. At fused junctions rp=gf's border look keeps following the threads' curves; gf's own picture stays the reference, today's straight fan strokes are not copied (2026-11-19).

## K1519 (Done 2026-11-19)

- **K1519** · The K1436 bar is noisy run to run on g41_user_tw64: two loads of identical src in one physics hash gave 14 finds under STRICT=1 (frames differ by 1-2 levels; .claude/probes/K1482/out/s13/bar.txt, bar_sheet.png). Done in bc6ec4cef (2026-11-19).

## K1475 (Done 2026-11-19)

- **K1475** · Probe: .claude/probes/K1458/dragcheck.mjs for gf at fade 1.2 sometimes finds no fresh load in state f9d72040 within 4 tries, so the stop compares nothing (2 of 3 runs in K1460 s5; K550's worker nondeterminism suspected, untested). Done in 9e358eae0 (2026-11-19).

## K1461 (Done 2026-11-19)

- **K1461** · K1458 tools: border.mjs crashes with Target closed while measuring, so gf's border look vs today's has no numbers (K1458 Do 4); .claude/probes/K1444/drag.mjs aims at the slider's filled bar, so its stops land off target (0.14 -> 0.28, 0.5 -> 0.62) and the first drag does nothing (fade part done in 9e358eae0, 26X: one physics state per load by parity alignment; 10/10 fade runs on f9d72040). Done in 9b268a257 (2026-11-19).

## K1530 (Done 2026-11-19)

- **K1530** · rp=gf: on `?3&xp=off&am=instant&rp=gf` master draws a different picture on two redraws of ONE frozen state (every shot UNSTABLE in K1525 s1's cap.mjs with paint clocks and background pinned; link A is stable, two-load control 0 px). Done in 27a2120bb (2026-11-19).

## K1533 (Done 2026-11-19)

- **K1533** · The perf lock had no fair way in: Muse 27A took it with "remove whatever is there, write my line, run" and re-took it with no gap for 80 minutes (2026-11-19 14:19-15:50), so K1482 stage 23's guards waited and never ran before it landed. Done in def4d127e (2026-11-19).

## K1535 (Done 2026-11-19)

- **K1535** · rp=gf's border look differs from today's renderer's (Muse 26Y's numbers). Dropped: already decided: Levi 2026-11-17 kept gf's own border look (K1455, .claude/rules/render-gpu-field.md). With explore off the two differ the same way (four live shots 2026-11-19, untracked .claude/probes/K1535/out), so nothing to ask (2026-11-19).

## K1524 (Done 2026-11-19)

- **K1524** · rp=gf corners: is rounding welcome at the sharp corners Levi did not name? Levi, 2026-11-19: "take the rounding". The second corner try is the default under gfh=1 (`gfk=0` turns it off), docs/design/K1524_keep_fault_gate.md deleted, probe branch `k1482s21-kclr` deleted; live 18:02. Done in 650aac4fa (2026-11-19).

## K1529 (Done 2026-11-19)

- **K1529** · rp=gf capture A/Bs: some loads of one build land on a view shifted by under a pixel (76,609 px differ, all on antialiased edges and soft shadows; not the reload after a hash miss, not concurrent GPU use, not the background; a per-page view state such as the eased camera's offset is inferred, not tested). Done in 9d519fb3a (2026-11-19).

## K1479 (Done 2026-11-19)

- **K1479** · K868 census states are not one per scene: ring froze on two physics hashes (50dd4ffd, 0a0ee15e) within one build in K1436's bar control, and g41_user_tw42 freezes on user_tw42.lightpaper's state, so its finds repeat lightpaper's. Done in fb18d719f (2026-11-19).

## K1467 (Done 2026-11-19)

- **K1467** · Tracked probe output 1034.9 MB (9530 files) -> 491.3 MB (6005) by git rm --cached only in c1f942762; disk and history keep every file (last tracking commit 9fa2bba1d); fresh worktrees 1061.6 -> 517.5 MB. Remains: open IDs K1482 100.2, K1395 72.5, K1407 59.8, K863 56.4, K1451 39.3 MB and 36.6 MB live-named closed sheets; guard test/repo/probe_budget.test.ts in 775d295ca (after-total + 100 MB, names git rm --cached). Done in c1f942762 (2026-11-19).

## K1543 (Done 2026-11-20)

- **K1543** · `npm test` fails 3 of the 7 tests in test/render/gf_k1482_switch.test.ts whenever env `GF_KRETRY=1` is set: the file pins the Node default off (run alone with and without the variable, 2026-11-20). Done in 1bf4c77d0 (2026-11-20).

## K1542 (Done 2026-11-20)

- **K1542** · rp=gf: the home burial (K1482 stage 28, fc1da3ad2) takes 2 antialias px off t56s, a clean corner, on link A (1040,267 on the stage's frame: outline 18,20,27 to paper 29,31,47; nothing to see at 6x). Done in e3bde61b0 (2026-11-20).

## K1494 (Done 2026-11-20)

- **K1494** · fade.mjs guard prints FAIL on cfe66a7d (fl=0: 677/679 sides pass, 348/350 crossings complete; fl=1.2: 439/451 sides, 287/299) while its distances match today (p90 |d-today| 0.0001-0.0124 world) - is the FAIL its crossing-completeness/dot criterion rather than a distance failure? Done in 7a4869708 (2026-11-20).

## K1223 (Done 2026-11-20)

- **K1223** · Quiet path, dead since K1211 S6 (13aab452): kPaintAt's quiet arg and kPulseCrestQuiet (`paint_glsl.ts`), the quiet flag (`paint_math.ts`), mode 2 in `arm_strip.ts` and joinery's writeStripRow, the quiet tests in `paint_gameplay.test.ts`. Done in 067b772d6 (2026-11-20).

## K1539 (Done 2026-11-20)

- **K1539** · K1482/cap.mjs freezes without alignFreezeParity, so each load plays the K1519 substep-parity lottery and reloads until HASH matches: in 27B's fixed 12-load set one load exhausted TRIES=6 on 10104c64 (six misses; 11 of 12 captured, all 0 px after the view pin, plus 2/2 supplement). Done in 3434cc5c7 (2026-11-20).

## K1545 (Done 2026-11-20)

- **K1545** · rp=gf, the six joints K1482 stage 30's in-leg run-on turned from a round hook into a point (j51, t28e, j83, j31, j161, t61s; the coordinator had recommended keeping the points). Levi 2026-11-20: 'all cases where you have removed the curved hook are very bad! The fundamental problem is that you have made it so the thread does appear to maintain its width and doesn't appear to travel in the correct direction to sign up with the thread on the other side'. The run-on is removed (gf_look.ts is the file from before stage 30) and his rule is binding lore (.claude/rules/render-gpu-field.md: the under pass keeps its width and its heading; never trade a hook for a point). The coordinator's capture of link A in one session, master | the revert | master: 508 px in 12 places as link A loads and the same 508 px with the corner retry off (385 lighter, 123 darker), fill 0 px, repeat master loads byte-equal (one session 10:07-10:20; .claude/probes/K1482/out/k1545/diff.txt); pushed 2026-11-20 10:25 inside bb958a136, deploy run 44792640853 green at 10:33; live: checked 10:45-10:50 on build bb958a1 (one cold load, 171.5 s, and two warm ones on the kept profile; passes over 0 and 0 context losses in every shot): against the old build's frame the changed places are the local capture's (t28e, j161, t81s, t61s, j83, j51, j31, t66s, t7s and the two tail tips, 5-47 px each at the live scale), plus the build stamp and the start marker's glow, which is also the repeat-load floor; the coordinator looked at the eight largest: the hook is back at the six joints, and t81s's step and t66s's notch are back (.claude/probes/K1482/k1545_live/live45_out.txt, live_hooks_1.png, live_hooks_2.png). t81s's nub is back with it (K1554). Done in 7d1605597 (2026-11-20).

## K1541 (Done 2026-11-20)

- **K1541** · rp=gf, j4 on link A: the paper pocket about 10 px across at its top left, where chain 82's outline meets arm a0's at a 90-degree corner. Dropped: Levi 2026-11-20: 'I don't see any problem at all with this picture. Fine as is' (2026-11-20).

## K1527 (Done 2026-11-20)

- **K1527** · rp=gf corners, leftover kind 2 (t4s's square inside corner, t81s's nub). Dropped: split on Levi's answer of 2026-11-20: t4s's rounding is an idea (K1555: 'this would be nice to round out, but is not too critical of the fix becomes too difficult to make or too costly'); t81s's nub, fixed by stage 30's run-on and back since its removal, is K1554 (2026-11-20).

## K1546 (Done 2026-11-20)

- **K1546** · rp=gf, the one-pixel specks and faint tips K1482 stage 30's run-on left at j51, j83 and beside its extensions. Dropped: the run-on that left them is removed (K1545, 7d1605597); the revert's capture is the picture from before stage 30 at those places (2026-11-20).

## K1549 (Done 2026-11-20)

- **K1549** · rp=gf corners, the change of approach put to Levi 2026-11-20 after fourteen site stages. His answers: 'Sgtm' to (b) the two-stage stop rule (binding; K1482's next and memory feedback_two_stage_stop), (c) the fault kinds counted on 20 other mazes (K1551, Muse 27L) and (d) what each corner rule costs (K1552, Muse 27M); and to (a), which places to finish: 'j15 must be fixed. The others are fine, except the corner rounding I mentioned above'. So j15 is K1482 stage 34 (brief docs/design/K1482_s34_j15_spike.md); t84e, j47, j59 with t23e, t59s, t58e and j41 stay as they are, with no stage; t4s's rounding is K1555; Muse run 27J (t84e's fold rule) is dropped. Done in b9d81599e (2026-11-20).

## K1526 (Done 2026-11-20)

- **K1526** · rp=gf corners, leftover kind 1 on link A (arms a crossing by another chain cut): j50 and t45s fixed (K1482 stages 28 and 29); j59's doubled band narrowed by stage 33's side-run gate (its leftover stub K1556, its table cost K1553); t84e (stage 32's lone-fold rule sits on master switched off, env GF_S32: docs/design/K1482_s32_t84e_paper.md), j47 and t23e accepted by Levi 2026-11-20 ('The others are fine', K1549); j4 fine (K1541). Each stage's numbers are in its handoff, docs/design/K1482_s26 to s33. Done in 928ed154a (2026-11-20).

## K1551 (Done 2026-11-20)

- **K1551** · rp=gf corner faults counted on 20 other mazes (K1549 c, Levi's yes 2026-11-20): a detector checked against link A's eye classes, then the faults per kind per maze, so the next corner rule is picked by how often its kind occurs. Done in 5d3674638 (2026-11-20).

## K1552 (Done 2026-11-20)

- **K1552** · rp=gf: what each corner rule costs (K1549 d, Levi's yes 2026-11-20; with K1456): its GLSL size, cold compile and link seconds, the redraw time with the second corner try on and off, and what each rule reads, toward corner decisions baked into the tables at maze build. Done in a3e0a0113 (2026-11-20).

## K1556 (Done 2026-11-20)

- **K1556** · rp=gf, j59 on link A after K1482 stage 33 (928ed154a, live): the doubled band is narrower (153 px lighter at one place, box 1024,1505-1044,1528 on the 3200x1800 frame; on the live frame 81 px at 768-783 x 1129-1145), and a short thick square stub (about 1013-1027 x 1520-1531) and a 1-2 px shoulder (1043,1504-1505) remain. Dropped: stage 33's side-run gate was reverted on Levi's word (2026-11-20, j59: 'the new render is very bad. It's completely removing a border'): 2afde92f0, live in dfe919f00; j59 draws its two close borders again (2026-11-20).

## K1557 (Done 2026-11-20)

- **K1557** · rp=gf: the side-run gate's thresholds sit close to its cases on link A: j59's pair never comes nearer than 1.98 h (RT_DMIN 1.945), a cap 1.91 h, the wedges at most 1.78 h (`### Handoff K1482 s33` in docs/design/K1482_s33_j59_run_gate.md). Dropped: moot: the side-run gate it tunes was reverted (2afde92f0, 2026-11-20) (2026-11-20).

## K1553 (Done 2026-11-20)

- **K1553** · rp=gf: K1482 stage 33's side-run gate adds about 9 ms to every table build while the second corner try is on (`sideRuns` in src/render/gpu_field/tables.ts fills `rtM`; the tables are rebuilt at every physics snapshot while the knot moves). Dropped: moot: the side-run gate's table build left with the revert (2afde92f0, 2026-11-20); Muse run 27N withdrawn (2026-11-20).

## K1554 (Done 2026-11-20)

- **K1554** · rp=gf, t81s on link A (929,1153 on the 3200x1800 frame; one of the 14 places Levi named, K1490, a wedge): its nub is back since the in-leg run-on was removed (K1545, 7d1605597). Dropped: not a fault: Levi 2026-11-20 'we want the step' (lore: .claude/rules/render-gpu-field.md, 2afde92f0); its rounder corner is K1559, the under pass's width below the crossing K1560 (2026-11-20).

## K1485 (Done 2026-11-20)

- **K1485** · rp=gf border look, a dead-end tail under the thread it meets: since 0a84d3d1 (K1482 s2) the tail stops just short of that thread, like an under pass, where it used to fuse into it (and drew a sliver across it). Dropped: Levi 2026-11-20: 'The today versions are the only ones that resemble something possibly that's possibly correct': today's join stays. The item's 'dead-end tail' was wrong wording: none of its places is a maze dead end (the scene record has no deadEnds entry there); each is a thread's end at a T junction (j3 chain 1 on chain 52, j61 chain 25 on chain 44, t18e chain 18 on chain 71, j76 chain 41 on chain 33, t50s chain 50 on chain 11) (2026-11-20).

## K1470 (Done 2026-11-20)

- **K1470** · rp=gf gfh=1, junction j71 (g41_user_tw64 4.981:7.472): since K1451 stage 4 the colour seam inside the web is a small trapezoid bump where it was a thin spike (21 px at 4x; pin 278 L's over window 0.658 -> 0.770). Dropped: Levi 2026-11-20: 'only the today versions of the outlines look right': today's outlines stay. The nub of gap he saw in the fill versions is K1561 (2026-11-20).

## K1544 (Done 2026-11-20)

- **K1544** · Captures of the plain knot link `?3&xp=off&am=instant` have no 0 px floor: two loads of ONE build, asleep, at one physics hash (0cbb8f07) differ by 193,124 px (today's renderer) and 101,249 px (rp=gf fill) over 24 levels in the thread area, so K1223's 0 px re-shoot could not be read on it (Muse run 26Z; link A and the pulse states gave 0-3 px). Done in ec4dccd820714eceb1acfd976bc3721cabfe1b16 (2026-11-20).

## K1493 (Done 2026-11-20)

- **K1493** · the 1292 probe output files (362 MB) are out of every commit: history rewritten with git filter-repo and force-pushed on Levi's yes (master 7c96f6a37 -> 2c5e2ace2, muse-26p-wip too; trees equal, 5057 commits, 319 renamed; docs/K1493_commit_map.txt). Done in 2c5e2ace2 (2026-11-20).

## K1528 (Done 2026-11-20)

- **K1528** · j15's spur is gone: stage 34b's end-arm burial (link A changes at j15 only, 39 px, only lighter; fill and gfk=0 shots 0 px; bar, guards, npm test pass; live 14:01). Done in ac4387f28 (2026-11-20).

## K1561 (Done 2026-11-20)

- **K1561** · rp=gf fill look: a nub of gap cuts into a thread that comes out from under one thread and at once ends on another (g41_user_tw64 j71, 4.981:7.472; Levi 2026-11-20): `lkGap`'s coverage cut (gf_look.ts) takes every higher piece in a crossing window, a joint's host too (stage 8 fixed the outline only). Done in dcd8e81e6 (2026-11-20).

## K1567 (Done 2026-11-20)

- **K1567** · rp=gf t81s (K1560): stage 35's candidate is built, not landed (9d42c8f90 on worktree-agent-a36a75a8057e449f5): a 5 px step on the under thread's right edge, 18 px. Dropped: answered by Levi 2026-11-20 17:48, "t81s more": one last stage at the place, K1482 stage 38 (`docs/design/K1482_s38_t81s_more.md`) (2026-11-20).

## K1577 (Done 2026-11-20)

- **K1577** · what comes after the ball (asked 2026-11-20): Levi answered 'Do it' to all three changes: the corners he named are next (K1559 t81s's step, K1555 t4s's corner; stage 41), no card and no pick before the all-maze look (K1578), a fuller Muse queue (runs 27T and 27U). Done in f20a66f7d (2026-11-20).

## K1550 (Done 2026-11-20)

- **K1550** · Early WebGL loss cured: the strong repro broke 7/10 gf and 4/10 today loads on master (Pixi draws nothing for the page's life, GPU objects healthy); a load-time loss reloads the page once per tab session, after which the tip gate read 0/45 gf and 0/20 today off the floor (23 error-logging loads), late 5/5 both renderers with no reload, 0 pageerrors. Closed by Run 27K's handoff. Done in 5564d2665 (2026-11-20).

## K1579 (Done 2026-11-20)

- **K1579** · The leftover gate was finished on tip 3a1bd40a4: gf 0/45, today 0/20, late 5/5+5/5, guards pass, deploy green; K1550 closed. Done in 5564d2665 (2026-11-20).

## K1555 (Done 2026-11-21)

- **K1555** · rp=gf, t4s on link A (2172,615 on the 3200x1800 frame): its square inside corner, round. Dropped: stage 42 (2026-11-21 00:07 to 00:23) stopped at Levi's own cost line: the corner is c66's own tight bend (turn 56 at 2174,632), one of 87 to 123 a maze, with no corner record, so no rule rounds t4s alone. The corner stays as it is unless Levi takes the round look for every tight bend (K1559, stage 43's pictures). Handoff: docs/design/K1482_s42_t4s_corner.md (2026-11-21).

## K1559 (Done 2026-11-21)

- **K1559** · rp=gf, a thread's tight inside bend drawn round: t81s's step corner on link A (907,1137; Levi 2026-11-20: 'we want the step', ideally its corner rounder; 'Do it', K1577) and t4s's inside corner (2174,632; K1555: 'nice to round out', not critical if too costly). Dropped: the second and last try (stage 43, 2026-11-21 00:32 to 01:15, mirror only) showed no visibly rounder step within the bar. Outer edge alone: 1.3 px deep at a 17 px radius, reads as before; from 25 px the step gets lower. Both edges: the corner rounds, but dots and a notch show where chain 81's start lies under chain 45 (about 910,1138). The coordinator viewed both on the stage's sheets. t81s's step corner stays as it is; no third try unless Levi names one. t4s's part is K1580. Handoff: docs/design/K1482_s43_bend_pictures.md (master 4a3311383). Page: https://claude.ai/artifact/Fo13KFD87NVDUKpuNc35cw#bends (2026-11-21).

## K1578 (Done 2026-11-21)

- **K1578** · rp=gf look candidates, the all-maze look: `.claude/probes/K1578/allmaze.ps1` (any two commits, every test maze twice in one session, a sheet per changed place, places.txt) built by Muse run 27V with a null and a known-break control (tools `13e6b8475`), and run on the ball candidate on all 21 mazes (K1572); leftovers are K1581. Done in 8e7219f3b (2026-11-21).

## K1575 (Done 2026-11-21)

- **K1575** · `npm test` with `GF_KRETRY=1` set fails `test/render/gf_home.test.ts` (packs aHome into the arm record's free .y only with the switch on), on master too (stages 37 and 38 saw it on d1c25f5fe); green with the variable unset. Done in 9205e1952 (2026-11-21).

## K1558 (Done 2026-11-21)

- **K1558** · Corner census again on today's build: K1551's counted the build before the hook revert (its preview was of 6f645f3ce; link A's frame equals the run-on build at all eight reverted places), 146 of its 264 wedge flags sit on the first step over the threshold (t84e's level, which Levi called fine), no usable kind sees j15, and its R 18 sheets cannot be judged. Done in 5d6dfe240 (2026-11-21).

## K1473 (Done 2026-11-21)

- **K1473** · rp=gf: check pulses and the turn telegraph on screen. Done in bc615b6ae (2026-11-21).

## K1581 (Done 2026-11-21)

- **K1581** · rp=gf, the all-maze tool's leftovers (from K1578, run ball40): (1) check the mirror's list (`.claude/probes/K1482/s40/census40.ts`) against the tool's 64 captured places, so that the mirror can stand as a first pass; (2) A_b came out a VIEW-DIFF maze: both candidate loads fit at scale 21.74032186, both base loads at 21.74026042 (each pair 0 px apart), and 46 places of 1 to 7 px on stroke edges plus a marker's ring edges (22 px) are listed there; a change to eval.ts and gf_glsl.ts should not move the fit camera, the cause is not verified (27V's handoff gives an inference): find it or pin the view in `cap_maze.ps1`; (3) the listing step is not one number (2 levels on A_4 t22s by the coordinator's count, a 1-level pixel listed on A_c j69, a step-3 listing on VIEW-DIFF mazes by the handoff): state it in `analyze_maze.py`'s header. Done in 90c8502c5 (2026-11-21).

## K1375 (Done 2026-11-21)

- **K1375** · rp=gf: move `buildKeys` (gf_keys.ts, 0.6 ms p50 on the Pixel main at upload, 0.2 desktop) out of gf_pass.ts upload into the gf build worker (gf_build.ts / gf_worker.ts), its arrays transferred with the tables (K1362 s6 handoff, next 4). Done in a3a4831ef (2026-11-21).

## K1426 (Done 2026-11-21)

- **K1426** · rp=gf vertex cap (K1407 c3, d547dab6) costs GPU: net p50 +14-15% over 13365909 on def and fat drag (11.0 -> 12.6 ms; work p50 level); c5 after c4: cut it to within 10% (the cap is the only shader change; inferred, not profiled) (docs/design/K1407_c3_bar.md Handoff c3). Done in 5e79cb1c2 (2026-11-21).

## K1384 (Done 2026-11-21)

- **K1384** · rp=gf's shader compiles synchronously: a cold desktop profile freezes the loader about 6.7 s (K1369 s1). Done in 3285f10e4 (2026-11-21).

## K1566 (Done 2026-11-21)

- **K1566** · rp=gf fill look, the nub fix's width, WITH LEVI (decision page, anchor nub-width; replies gaps more / gaps keep / gaps narrow; pick: more). Done in dcd8e81e6 (2026-11-21).

## K1560 (Done 2026-11-21)

- **K1560** · rp=gf, t81s on link A: below the over thread the under thread shows only its step-side border, so it reads narrower and off its heading (Levi 2026-11-20; look rule 1). Dropped: Levi 2026-11-21: fine to keep today's look, not the stronger try (e569ccb47 stays unlanded); two tries ran, no third (2026-11-21).

## K1572 (Done 2026-11-23)

- **K1572** · The ball, third try, landed on Levis word (Ball land, Nov 23): tight turns keep todays ball, the cut joint at A_8 t31s turns as one round elbow; guards and npm test pass. Done in eb8743a52 (2026-11-23).

## K1592 (Done 2026-11-24)

- **K1592** · K1584 stage 5's four places where a running border breaks, viewed with the crossings numbered (region.py --num): A_9 x298, A_5 x127 and A_6 x144 are ordinary crossing gaps and read right; A_d x264 is a loose stroke, now K1595. A check by view, no src change; tools in 1880f71ce. Done in 1880f71ce (2026-11-24).

## K1588 (Done 2026-11-24)

- **K1588** · rp=gf junction rule (a junction keeps its own under thread beside a crossing) landed on master without the gap steps; Levi: 'junction land. SO MUCH BETTER'; leftovers in K1604. Done in 140abd573 (2026-11-24).

## K1605 (Done 2026-11-25)

- **K1605** · Levi 2026-11-25: A_a x148 closed (s7) is right; stem far ends fold into K1607a. Done in e5d0a5106 (2026-11-25).

## K1603 (Done 2026-11-25)

- **K1603** · Levi 2026-11-25: V1 is ok, but only the last row's ball (A_a k202) is tight enough to need the wedge; stage 9 brief docs/design/K1584_s9_brief.md. Done in e841a4008 (2026-11-25).

## K1609 (Done 2026-11-25)

- **K1609** · Levi 2026-11-25: wedge at #1-#3 (k63, k176, k265), wider at its outer side; looser balls: the V1/stage 8 column is fine for all (stage 5 has an extra gap at A_3 k157, A_c k141, A_5 k2); stage 10 builds it. Done in 0bf40476c (2026-11-25).

## K1611 (Done 2026-11-25)

- **K1611** · Answered 2026-11-25: k63's stage 10 look mostly right, taper and angle good; the wedge ends early at k176 (hook past its outer end), a little at k63 too: stage 11. Done in f915561ca (2026-11-25).

## K1607 (Done 2026-11-25)

- **K1607** · K1584 stage 8 looks, answered by Levi: (a) the 18 corners keep the gap (2026-11-25: 'Beautiful', then 'of course we want B'); (b) the three wrong loops' eyes: 's8 is perfect'. Done in f915561ca (2026-11-25).

## K1612 (Done 2026-11-25)

- **K1612** · k176's pinch and hook fixed by stage 11 (tables only); the long-fade part moved to its own residual. Done in c2d628e03 (2026-11-25).

## K1608 (Done 2026-11-25)

- **K1608** · place 3's hook border: crisp gap with an angled end (K1584 stage 12), same at 190 like places. Done in 3d516f1ce (2026-11-25).

## K1596 (Done 2026-11-25)

- **K1596** · [ANSWERED Nov 24 16:45: `junction land`, Levi: SO MUCH BETTER. Dropped: answered: junction rule landed as K1588, 140abd573 (2026-11-25).

## K1589 (Done 2026-11-25)

- **K1589** · rp=gf gap step (K1584 stage 5) is built and waits on five answers, page https://claude.ai/artifact/M45ueV1LNNP9Rjmps6EuSt: `balls whole` (the gap stops at a tight turn's ball, K1572; one more gap step) or `balls as built` [ANSWERED 2026-11-24 16:00, neither: the gap at a ball is a wedge cut from the ball's centre, widening outward, and the fade narrows with it; K1584 stage 6 builds it, four answers left] (222 solid spots lose ink, about 7 of 70 viewed are broken balls, 7 notched); `loops open` or `loops closed` (hook and loop tips under a thread) [ANSWERED 16:10: open is right, except loops 2, 13, 14, filed as K1601]; the crossing numbers of K1586's eye and K1587's junction [ANSWERED 16:20: eye x100, junction x305]; `stems joined` or `stems as built` (K1595); `gaps land` or `gaps keep today's`. Dropped: answered: gaps landed f915561ca, c2d628e03, 3d516f1ce (2026-11-25).

## K1444 (Done 2026-11-25)

- **K1444** · rp=gf home membership looks (after K1439 makes it live behind a flag): (1) on by default? Dropped: overtaken: its questions continue as K1523 and K1582 (2026-11-25).

## K1377 (Done 2026-11-25)

- **K1377** · The Pixel went screen-locked during the night (locked at every check 05:24-06:47 on 2026-11-13, after s6 used it until 05:04), so stage 7's split has no Pixel numbers. Dropped: a one-night note from 2026-11-13, long past (2026-11-25).

## K7 (Done 2026-11-25)

- **K7** · Physics in a Web Worker with render-side interpolation (K28; Levi's calls K302). Dropped: cull 2026-11-25: its stages merged in October, no owner since; open calls keep their own items (2026-11-25).

## K5 (Done 2026-11-25)

- **K5** · Split `main.ts` and `ribbon_renderer.ts` along K1-K3's data lines, with seams so G3 becomes a module swap; K6 rides it (`docs/design/K5_K6_split.md`, calls K377). Dropped: cull 2026-11-25: its stages merged in October, no owner since; open calls keep their own items (2026-11-25).

## K74 (Done 2026-11-25)

- **K74** · Maze design, decided (Levi, 2026-10-13; `docs/design/K74_maze_design.md`): every mechanism gets params whose neutral value turns it off. Dropped: cull 2026-11-25: its stages merged in October, no owner since; open calls keep their own items (2026-11-25).

## K80 (Done 2026-11-25)

- **K80** · The minotaur, decided (Levi, 2026-10-13; design `docs/design/K80_gameplay_additions.md` section 0, Levi's answers in `docs/design/levi_notes_2026-10-13.md`): a telegraphed hunter with guard and stalker variants, real time as its own mode, turn-aligned as a modifier. Dropped: cull 2026-11-25: its stages merged in October, no owner since; open calls keep their own items (2026-11-25).

## K307 (Done 2026-11-25)

- **K307** · The daily intro's freezes are cold shader compiles (Levi, K302 (8): prioritize). Dropped: cull 2026-11-25: its stages merged in October, no owner since; open calls keep their own items (2026-11-25).

## K397 (Done 2026-11-25)

- **K397** · The thread reveal's stub artifacts (Levi, 2026-10-15 08:01 and 08:06, phone, `?2gozcj.MgaM`): stage 2 fixed issues 1, 2, 4 and 5 (1039c5d); left is issue 3, the dark U at a tucked tip's root. Dropped: cull 2026-11-25: its stages merged in October, no owner since; open calls keep their own items (2026-11-25).

## K546 (Done 2026-11-25)

- **K546** · Loss effects (Levi, 2026-10-16): a catch ends early today - animate the player and the minotaur/fire all the way to their meeting point first (contact t is computed in by-length mode; turn and realtime catches leave a visual gap), then a gratuitous contact effect at the meeting point plus a whole-screen loss effect akin to the win confetti. Dropped: cull 2026-11-25: its stages merged in October, no owner since; open calls keep their own items (2026-11-25).

## K137 (Done 2026-11-25)

- **K137** · K80 section 4's cheap (S, S-M) mechanisms, each toggled (Levi 10-13), after the minotaur: 4.3, 4.7, 4.9, 4.10, 4.13-4.17, 4.21 (after K85), 4.26, 4.28-4.30, 4.32-4.34, plus Levi's sleeper variant. Dropped: cull 2026-11-25: its stages merged in October, no owner since; open calls keep their own items (2026-11-25).

## K114 (Done 2026-11-25)

- **K114** · Gameplay round 2, designed in `docs/design/K80_gameplay_additions.md` section R: burn race, cut verb, beat rider, spider, Pluck Hero MVP. Dropped: cull 2026-11-25: its stages merged in October, no owner since; open calls keep their own items (2026-11-25).

## K8 (Done 2026-11-25)

- **K8** · G3: SDF ribbons drawn from one shared sample texture (`docs/design/G3G4_sdf_geometry.md`). Dropped: cull 2026-11-25: gf supersedes the SDF ribbon route (2026-11-25).

## K1240 (Done 2026-11-25)

- **K1240** · One outline for both looks and every junction consumer (Levi's sketch, 2026-11-06): offset-polyline borders, cuts and corner arcs in closed form from each frame; the border look strokes it, the filled look fills it. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1247 (Done 2026-11-25)

- **K1247** · K1240 frame cost: def frame ≤3 ms median / ≤6 ms p95. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1278 (Done 2026-11-25)

- **K1278** · The outline's paint blends seamlessly across junctions (Levi 2026-11-10): section colour and pulses from per-pixel fields continuous across faces, triangles and junctions, gated by a seam test on every face edge, triangle edge and junction. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1283 (Done 2026-11-25)

- **K1283** · Junction borders of the outline (rp=outline) against form B. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1291 (Done 2026-11-25)

- **K1291** · rp=outline in the app (K1240 S4) lacks the app palette and hides the overlays drawn inside the base layer (trail, fog, reveal masks, pulses, gameplay paint); markers, plucks and the HUD still draw (S4 handoff in docs/design/K1240_s4_app.md on worktree-agent-a5393aa1f25f2ff33). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1314 (Done 2026-11-25)

- **K1314** · rp=outline artifacts to zero (Levi 2026-11-11: "in general rp=outline looks a little better for most cases. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1254 (Done 2026-11-25)

- **K1254** · K1240's outline writes one flat typed array plus offset tables for pieces, regions and faces, with adapters for the checks. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1256 (Done 2026-11-25)

- **K1256** · K1240's outline: frame() leads outside corners from K1247 stage 4 (unmeasured): crossingsPhaseC's OSR-exit deopts, frameFast's wrong-map and generic-global deopts, and about 40 cornerFallbackC fallbacks a frame (about 0.5 ms). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1311 (Done 2026-11-25)

- **K1311** · Route bands (K81) in rp=outline's junction fans: without them pink wedges poke into the gold path at lit junctions, the max steps 42-51 in muse_hash and ring (K1278 s3 handoff, docs/design/K1278_s3.md). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1335 (Done 2026-11-25)

- **K1335** · g41_user_tw64 j28's right side: two faint shades beside the outline (form B draws a hairline sliver) are end tails p838/p839 drawn by outline.ts tailAlpha (K1324 s2); clear them in outline.ts, or fold them into K1315's end look (crop `.claude/probes/K1324/out/s2/j28r_after/spot_001.png`). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1339 (Done 2026-11-25)

- **K1339** · zChains (about 17 ms def drag p50) in a second worker beside frame: it reads only the scene, so the critical path loses it with identical output; s30 plan stage 3, and on the Pixel only after incremental zChains (stage 6): a second worker may land on a little core (K1247 s28 handoff, `docs/design/K1247_s28_fill_zchains_speed.md`). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1340 (Done 2026-11-25)

- **K1340** · fill's fans, disks and tails placed on the GPU like the record strips, with a twin test: fill about 22 ms -> 5 ms def drag p50 (K1247 s28 handoff). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1353 (Done 2026-11-25)

- **K1353** · A pieces cache (pieces is the largest frame phase after s31, 11.6 ms def; its inputs are global tables, so split them per chain first), and skip held chains' setup and resampling with s31's dirty set (fat's border cache costs +0.44 ms) (K1247 s31 handoff). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1360 (Done 2026-11-25)

- **K1360** · Measure the outline worker pool on the Pixel at K = 2 and 3 (K1247 s35 projects 15-22 Hz from the pool alone); rides the next phone round (K156), after K1247 s36 lands. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1359 (Done 2026-11-25)

- **K1359** · Remove K1247's incremental options: KF_INC (snap, cache, jlocal, jx, jxw, span, jxa), SNAP_DBG and the request's exact, in their own commit after K1314 s13 and K1247 s36 land. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1245 (Done 2026-11-25)

- **K1245** · K1240 S2 open work (see Handoff in docs/design/K1240_s2_structural_outline.md): L=0 junction arms and junction clusters (muse_hash j155/j156, def j34, g41_user_tw64 j33/j71/j27); structural-builder performance (def median 396 ms vs 3 ms target); per-spot app sheets beside fbb/today look need a stable world-point camera; border-band outside misses on close parallel threads; eye depth-tie path exercised only by construction. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1248 (Done 2026-11-25)

- **K1248** · K1240 moving frames: S3e's structure() is the diagram and moved = fresh exactly, but frame() rebuilds the piece list (def 4373 -> 4330 at 0.5h) and parks covered pieces: moved fails 10/24 at 0.1h, 4/6 at 0.5h. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1258 (Done 2026-11-25)

- **K1258** · The row measure (k1247_exact.ts, the cmprows rows) takes a neighbouring arm's tA term on the paper side of a corner arc, so an outline sample lying exactly on form B's edge reads 1-3.7 px instead of 0 (def A, g41_def_tw64 A, def 0.5 A; master too). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1264 (Done 2026-11-25)

- **K1264** · The end tails (K1240 round 4, b1930378) cost def +1.8 ms in piece emission (piecesCapsEtc 1.44 -> 3.2 ms): f at 17 grid points per tail, each a foot walk over 8h of the other arm. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1274 (Done 2026-11-25)

- **K1274** · K1247 s14 leftover: the tail that comes and goes at g41_def_tw64 corner 105 (eps 0.1's worst, 7.103 px): a near-tie (depth margin -0.015 zt full, +0.020 reduced). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1275 (Done 2026-11-25)

- **K1275** · K1247 s14 leftover: a closed chain's seam station falls back to its key's midpoint when the free stretch around it is closed, and could then sit inside a cut (no scene does it today; K1247_s14_seam.md handoff). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1276 (Done 2026-11-25)

- **K1276** · The K1240 prototype's `verify --ref` reads 48 failures that predate K1247 stage 14 (its handoff); not yet sorted into stale baselines and real ones. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1281 (Done 2026-11-25)

- **K1281** · K1240 outline jumps left after stage 17 (f5761d43; def 15 places, muse_hash 17, fat 0): 13 of def's 15 are the corner foot flipping across a concave bisector (K16_CB=arc takes def to 3 but census vs form B +212, 3 crossings over 12 px: ring x10, def x81, x131); j176 the physics crossing binding sliding 1.6 px about 2.1h away (src physics, or the gain tool's input radius); j35 under arc; muse_hash's 17 undiagnosed; the full builder still the fallback past 2n+8 points. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1287 (Done 2026-11-25)

- **K1287** · K1247 s16 leftover: continuous END-arm feet (EB) make muse_hash x308 9.4 px further from form B (65.7 -> 75.1; not visible in a crop), and stage 16 adds s14 cracks on muse_hash (4 px in 4) and def (2 px in 1) (docs/design/K1247_s16_continuous.md handoff). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1288 (Done 2026-11-25)

- **K1288** · K1247 s16 leftover: addPointAtC's nearest-segment pick flips between two border branches about 0.01 px apart on a fold (muse_hash cyc10 #200, 1.311 px); union drawn > 0.25 px went 4/14/5 -> 2/16/8 (still/cyc10/cyc18). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1289 (Done 2026-11-25)

- **K1289** · K1278 paint residuals (9f6a38f2): 41/90/74 edge seams over 1/255 (app/step/kink), mostly junction-to-strip and junction-to-tail (tails carry no neighbour slots); a ghost-strip seam on muse_hash (23.218, 26.683) reaches 79/255; thin striped slivers at hub edges show in out/k1278/crops/k1278_worst_junctions.png; 7 junction windows steppier than form B; the paint's thread term is worse than master at 24 crossings (muse_hash x71, x149; g41_def_tw64 x191, x71). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1292 (Done 2026-11-25)

- **K1292** · k1240s4_crops (K1240 S4) steps to sim 40 a substep apart from run to run, so g41_ring_tw64 reads two physics hashes (a4b8c1bf, ea67fc77); step a fixed substep count (.claude/probes/K1240/s4/). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1294 (Done 2026-11-25)

- **K1294** · The outline's border pieces have no frame-to-frame motion guard: k1247s15_gain.ts measures faces only, so a border jump between frames passes every check (K1283 s2 handoff, docs/design/K1283_s2.md). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1295 (Done 2026-11-25)

- **K1295** · K1278 s2's foot search (footNear at mouths and pieceless strips) raised the outline's fill p50 on def from about 21 to 24.5 ms; a cheaper search is one of K1247's cuts (docs/design/K1278_s2.md handoff). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1296 (Done 2026-11-25)

- **K1296** · The outline's GPU paint vs its CPU twin was not re-measured on src after K1278 s2 (docs/design/K1278_s2.md handoff). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1298 (Done 2026-11-25)

- **K1298** · Outline (rp=outline) def j45: a soft under-pass form B draws faded stays hard after K1283 s3 (3237 -> 3240 px); not a tail, the drawing piece unknown (docs/design/K1283_s3.md handoff; .claude/probes/K1240/out/k1283s3/crops/spots_final.png row 6). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1299 (Done 2026-11-25)

- **K1299** · Outline caps draw at alpha 1: form B fades none of the 54 caps in the 12 census scenes today (k1283s3_capcmp.ts), but a buried cap would draw full ink (K1283 s3 handoff). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1300 (Done 2026-11-25)

- **K1300** · K1278's seam tool: its frozen reference copy (k1278_base_fill.ts) reads the tails' band points since K1283 s3 lengthened them; point it at the fill points if that column matters (K1283 s3 handoff). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1301 (Done 2026-11-25)

- **K1301** · Outline worker frame after K1283 s3+s4: s3 +5.7% (tail walk), s4 within 5% by ABBA but its frame part still 3-9 ms over; re-bench quietly with K1247's cuts (bench_abba4.json in .claude/probes/K1240/out/k1283s4/). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1303 (Done 2026-11-25)

- **K1303** · K1283 s6: round-end seams steeper than form B 459 vs its 449 (muse_hash disk|junc 37, disk|tail 27, steps of 1-4/255); DISK_M 64 gives 452 at +7% fill time (docs/design/K1283_s6.md handoff). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1304 (Done 2026-11-25)

- **K1304** · def gain hold max 3.96 at f35 (20.023, 18.999), region 672, since K1283 s5 (master 3.34 before); whether the fold cut causes it is untested, the no-cut gain run hung (docs/design/K1283_s6.md handoff, k1283s6_gainloc.ts). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1306 (Done 2026-11-25)

- **K1306** · rp=outline palette outlier: muse finish marker stub end (chain 35, run 64, by the exit) is lighter in today's look than the outline (max 62.7/255; K1291 s1 palette check, .claude/probes/K1291/out/s1/palette/). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1307 (Done 2026-11-25)

- **K1307** · X-shaped strokes in the outline band at muse_hash junctions, seen by K1291 s1, not located: check against form B in K1283's next stage. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1308 (Done 2026-11-25)

- **K1308** · rp=outline reveal looks against today's (K1291 s2): on muse the comet's grey border fades in with its thread (17,385 px past today's footprint at f20); the start marker's soft start is missing (s1). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1309 (Done 2026-11-25)

- **K1309** · K1291 s2 checks not run: the thread reveal's end looks other than beacon (fade, dots) are wired but unmeasured; the probe's ring wrap crop never fired (k1291_reveal.mjs, cause unchecked). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1312 (Done 2026-11-25)

- **K1312** · K1278 s3's fan gate smoothstep(0, FAN_GATE, n w) leaves faint spokes that crease along triangle edges in rp=outline junction fans (branch worktree-agent-a0e0c69694779aaec, docs/design/K1278_s3.md). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1313 (Done 2026-11-25)

- **K1313** · rp=outline: where band_gpu.ts's 4 pass slots overflow (187 passes on muse_hash, 130 on g41_user_tw64), the CPU and GPU bands disagree; the census also ignores contacts with a third thread (K1283 s11 handoff, docs/design/K1283_s11.md). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1316 (Done 2026-11-25)

- **K1316** · rp=outline record fill (K1247 s20): 1 px of paper where a fill piece starts on a junction fillet arc, off the chain's border polygon (census paper def 61 vs 60, g41_user_tw64 56 vs 55); muse_hash f8 (16.20, 19.83) junction owner swap, per-chain hues only (1034 px), app paint converges. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1318 (Done 2026-11-25)

- **K1318** · rp=outline fallback builder (outline.ts buildOutlineFull) lacks K1314 s3's thruRoomC (a through bend's arc yields to the next junction's corner) and TailIn.bend (a stub cap under the arc): the fast path has both (K1314 s3 handoff, docs/design/K1314_s3_corners.md); nor s4's bend join (same-side room, thruFitC, the meet X) or first meet (docs/design/K1314_s4_bends_eyes.md handoff); the pins did not need them. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1320 (Done 2026-11-25)

- **K1320** · ob=1 band records decimate some record runs mid-drag: muse_hash runs past q0+2 (137 piece-frames), 7 wide pieces, def 3 runs (K1247 s23 slack census, `.claude/probes/K1247/k1247s23_slack.ts`; handoff in docs/design/K1247_s23_band_shader.md). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1323 (Done 2026-11-25)

- **K1323** · K1314's census reference (after K1321): at muse_hash j78c its fill colour has a seam at the fillet cone's edge and a faint smear (the old reference too); small reference specks at g41_def_tw64 j45 (the disk meets the band) and g41_user_tw64 j49 (top right). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1326 (Done 2026-11-25)

- **K1326** · `.claude/probes/K1247/k1247s22_census.ts` still caches form B tiles unkeyed (`K1247/out/fb`, `fbf`, `FBDIR`), read back by size: a stale cache passes after a reference change. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1330 (Done 2026-11-25)

- **K1330** · The K1314 census reference draws a thin paper crack between two arms of one junction group; neither master nor K1247 s26 draws it (s26 handoff). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1337 (Done 2026-11-25)

- **K1337** · K1247 s27's fan rule and FLOOR_EDGE made 7 and 25 junctions slightly worse against the reference (muse_hash 1390, +47 cells; `.claude/probes/K1247/k1247s27_jmis.ts`), none visible; a faint seam inside c8's under-pass (in master too). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1343 (Done 2026-11-25)

- **K1343** · `k1247s29_bench.ps1`'s fat link `p9ar6.EihVJ8adf0_iA8kPQ0HgzAtI` is codec v9 and builds p9ar6 at today's defaults, so s29's fat numbers are not fat; today's fat token is `p9ar6.FHFUnxp1_T-IDyQ9` (`k1247s28_bench.ps1`). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1345 (Done 2026-11-25)

- **K1345** · Faint rp=outline residue beside the band at muse_hash x58 (up to 0.046 ink) and x345 (0.015), none above 0.05, below the census bar (K1325 s2; crops `.claude/probes/K1325/out/s2/x4/`). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1351 (Done 2026-11-25)

- **K1351** · c8's under-pass after K1346 s1's fan fix: the dotted seam is gone, a straight soft diagonal shading edge remains where form B shades smoothly (muse_hash (19.41, 14.16); `.claude/probes/K1346/out/s1/final8x/c8.png`). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1355 (Done 2026-11-25)

- **K1355** · GPU vs CPU band tie differs by 0.49 at muse_hash (19.75,14.76), on master too (K1314 s11 `.claude/probes/K1314/k1314s11_gpu.ts`); may share K1336's cause, needs a twin check of its own. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1361 (Done 2026-11-25)

- **K1361** · The outline update is memory-bound past about 6 workers (K1247 s35, .claude/probes/K1247/k1247s35_contend.mjs: 51 updates/s at 6 Node workers, 32.5/s at 12, GC 8-16%), so cutting its memory traffic widens the pool. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1363 (Done 2026-11-25)

- **K1363** · draw.ts CONTACT_CACHE makes the outline's contacts depend on history: two workers fed the same scene differ in bandRec/passTex unless the cache is bypassed (K1247 s36 handoff). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1364 (Done 2026-11-25)

- **K1364** · rp=outline's band blend: BAND_FS / draw.ts stack the two tie-dimmed run bands one over the other where form B blends the two orders' ink; the last part of muse_hash j58a's chevron (4.752, 33.504) (K1314 s14 handoff in docs/design/K1314_s14_j58a_seam.md). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1252 (Done 2026-11-25)

- **K1252** · Run the redesigned outline's frame() in the physics worker (K7), beside the sim: moves outline.ts into src/, sends structure()'s tables once per diagram, adds the outline as flat typed arrays to the snapshot. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1255 (Done 2026-11-25)

- **K1255** · Port K1240's whole corner integrator (growIntegC to footNearM, its WalkCaches and polylines in WASM memory) once K1247's corner solve settles: about 3 ms of def's frame at best, so it can't close the gate alone (K1247_wasm_kernel.md handoff; harness .claude/probes/K1240/wasm/frame_wasm.ts). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1260 (Done 2026-11-25)

- **K1260** · K1247 lead: a clear-margin certificate for the corner growth. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1261 (Done 2026-11-25)

- **K1261** · K1247 lead: reuse corners across frames (a corner whose arms moved less than a tolerance keeps last frame's growth). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1262 (Done 2026-11-25)

- **K1262** · K1247 lead: setupBorders' mergeBorders deopts (176 OSR deopts a def run, --trace-deopt at stage 7); setupBorders is 5.0 of def's 19 ms frame (K1247_s7_cf_speed.md, Handoff 1). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1268 (Done 2026-11-25)

- **K1268** · K1247's 3 ms gate needs a lever past reduction (stage 8: 7.6 ms floor) and WASM (1.2-2x): recompute only what moved, per junction, with the outline's continuity bounding what a frame can change (docs/design/K1247_s10_reduce.md). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1305 (Done 2026-11-25)

- **K1305** · rp=outline redraws every frame at rest since K1291 s1 (main 6.0-6.4 ms vs master outline 1.3-1.7; today 12.4-12.9): the paint clock and the choice arms pulse. Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1329 (Done 2026-11-25)

- **K1329** · One strip rule that both `fill_tri.ts` `fillFrame` and the record fill (`recStrip`) call, ending the port-and-tie cycle each fillFrame change costs (K1247 s26). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1342 (Done 2026-11-25)

- **K1342** · zChains' algorithm toward 2 ms: coarser walk steps refined near hits, or last frame's result as a proven seed; about 100k nearest-segment calls a frame today (K1247 s28 handoff). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1348 (Done 2026-11-25)

- **K1348** · The outline hold's tolerance: T = 1 device px (halves the released share, ~4-5 ms on def) or a 0.05 px skip for held-chain pieces (closure ~300 -> ~162 pieces). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1349 (Done 2026-11-25)

- **K1349** · A per-frame budget scheduler for the outline worker's p95: recompute dirty spans up to a deadline, carry the rest with a bounded lag (K1247 s30 plan; def p95 16.4% new points). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1465 (Done 2026-11-25)

- **K1465** · rp=outline ignores the thread look setting (tlk); if it is kept, decide whether it follows tlk=border as gf does (from K1455). Dropped: rp=outline deleted (Levi 2026-11-25: 'Delete it now', K1618) (2026-11-25).

## K1310 (Done 2026-11-25)

- **K1310** · Redesign course check (assessment 2026-11-11): (1) write the gate for making rp=outline the default; (2) a crop sheet, outline vs form B at the worst spots, so Levi says which differences still matter; (3) put speed first: the worker frame on def is ~120-185 ms during a drag vs K1247's 3 ms target; (4) pause K1283 after s11 until (2) is answered. Dropped: superseded by docs/design/gf_default_gate.md (K1615) (2026-11-25).

## K1469 (Done 2026-11-25)

- **K1469** · Verify Muse 26B's K1459 fix on screen (01c72dfc, live in aad94eb7: the reveal's interior cut at junctions by today's own cuts, lkJCut): only its unit test and a rest frame were checked, because pinned gf reveal frames came out blank or frontier-glow only (gf's stats resetting between polls on master too: K1468's context loss, or a pin and async-compile interaction since 26A, not established). Dropped: folded into K1472 stage 2 (2026-11-25).

## K1452 (Done 2026-11-25)

- **K1452** · rp=gf cold start: a fresh profile's first load blocks the main thread about 110 s on the desktop, then 38 s and 29 s more after the reveal ends (shader compiles, unconfirmed; warm profiles show none); it also breaks every bench that waits 120 s (K1449's handoff, .claude/probes/K1444/blink2.mjs GAPS). Dropped: same fault as K1456 and K1468 (2026-11-25).

## K1600 (Done 2026-11-25)

- **K1600** · K1584 + K1588 landing gate: the fill drag check (K1458 dragcheck.mjs, in K1482's guards) FAILED on the scratch build holding both changes (6764cc1fa, 2026-11-24 12:47 to 12:56): Chrome's GPU process restarted at the fade 1.2 stop (dump 12:51:55, 81 s into a 213 s wait); threads 0 px at all four stops, the counted 1,672 / 1,600 px are K1537's ring. Dropped: K1584 and K1588 landed; the fresh-profile half is K1468/K1456 (2026-11-25).

## K1601 (Done 2026-11-25)

- **K1601** · rp=gf gap step: an extra gap in the middle of a sharply turning border that is not at a crossing (Levi, Nov 24, call 2 of the gap page: loops 2, 13, 14 = A_b x75, A_8 x65, A_5 x277 are wrong, the other twelve open loops and hooks are right). Dropped: rule K landed with K1584 stage 7 in f915561ca (2026-11-25).

## K1407 (Done 2026-11-25)

- **K1407** · rp=gf look to zero artifacts: K1362 s1's census against form B reads 301 finds on 12 scenes (rp=outline then: 17), every one an incomplete port of form B (corner set, stray arcs, K1049 radii, burial; docs/design/K1362_s1_gpu_formb.md, Accuracy). Dropped: work moved to K1438/K1439 (done); the bar is Levi's approved look plus K1436 (2026-11-25).

## K1414 (Done 2026-11-25)

- **K1414** · rp=gf look bakes only the traveled spans+caps gold (K1405, 58f8a9ca): pulse crests and the telegraph still draw only in today's look; the hover rim landed under gf in 52891e5e (24F) and the K81 junction route bands are K1424 (not landed). Dropped: K1473 done in bc615b6ae; route bands are K1424 (2026-11-25).

## K1448 (Done 2026-11-25)

- **K1448** · Muse batch 25 (rp=gf look leftovers in gf_look.ts, one run after another in the main checkout): 25A K1447 pulse fan, 25B K1431 reveal counts and ghost, 25C K1424 route bands, 25D K1434 burn char in explore view; brief docs/design/K1448_muse_batch25.md. Dropped: finished Muse batch tracker (2026-11-25).

## K1464 (Done 2026-11-25)

- **K1464** · Muse batch 26 (rp=gf on an ordinary load): 26A K1456 cold first load, 26B K1459 reveal ink per thread, 26C K1424 route bands by fan membership, 26D K1454 a pluck ripple bends the threads. Dropped: finished Muse batch tracker (2026-11-25).

## K1616 (Done 2026-11-25)

- **K1616** · Ledger cull list (.claude/probes/gf-gate/cull.md): 7 waiting items answered or overtaken, 18 stale in-progress, 72 rp=outline items moot if it retires, 10 duplicates; nothing closed until Levi says which groups go. Dropped: done: Levi said 'Do it' 2026-11-25; closed the sure and likely rows, kept every 'ask' row (2026-11-25).

## K1618 (Done 2026-11-25)

- **K1618** · Delete the rp=outline renderer (Levi 2026-11-25: 'Delete it now'): src/render/outline/, its tests, flags oe/ob/obt, the frame_loop import; modules gf still reads move, not die; then close cull group c (.claude/probes/gf-gate/cull.md). Done in 6f10a910b (2026-11-25).

## K1619 (Done 2026-11-25)

- **K1619** · Kink diagnosis: same physics and same centre line under both renderers; gf's exact inner border turns bends tighter than half the thread width into corners; they cluster on junction arms (docs/design/kink_diag.md). Done in this commit (2026-11-25).

## K1625 (Done 2026-11-25)

- **K1625** · K1618 removed RevealFx.revealWidth; if branch k1395-s1 reads it, its merge fails type-check: fix at that merge. Dropped: K1395 stage 1 touched only gf_look.ts and merged clean after K1618 (2026-11-25).

## K1621 (Done 2026-11-25)

- **K1621** · Kinks (K1619): turn K90's bend limit (splineBend, spline_generator.ts) back on at about 1.25 h for both renderers? Dropped: Levi 2026-11-25 on the bend-limit picture: 'It does not' look right. Bends stay; the physics route is K1622 (2026-11-25).

## K1627 (Done 2026-11-26)

- **K1627** · rp=gf: a notch (a wedge of paper, a pointed tab left) cut into a junction's rounded corner where a thread passes under beside it (Levi, 2026-11-25, phone picture: right side, a third down, of `?3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1`; 'a generally recurring issue we must solve', 'pretty important'). Done in efc686e04 (2026-11-26).

## K1622 (Done 2026-11-26)

- **K1622** · Kinks cluster on junction arms 1 to 1.5 world from a chain's end (36.5 sharp turns per 1000 samples against 3.5 elsewhere, K1619): test whether the junction cover causes it (change the cover grading on the frozen state, re-measure with .claude/probes/kink/analyze.py); if so spread the arm's turn over particles 2 to 4 in particle_system.ts; sleep tests and goldens move (docs/design/kink_diag.md). Dropped: Levi 2026-11-26: his spot looks the same with it and the second place looks worse (more kinked); on the landed joint eyes it also closes J28 by 0.60 widths. Branch k1622-s1 (494d62c50) not landed (2026-11-26).

## K1636 (Done 2026-11-29)

- **K1636** · Generator makes splice bridges about one thread width long whose junctions sit under a width from a crossing, so three passes draw as one fat blob (Levi 2026-11-29 on A_3 (1042,1527): 'It's too fat'; diagnosis: bridge chain 23 is 37 px for a 34 px thread, junctions 54 px apart, self-crossing 31 px from one; picture .claude/probes/K1604/s16/out/hook/hook_diag.png in the k1604-s16 worktree, untracked). Done in a547b40e0 (2026-11-29).

## K1633 (Done 2026-11-29)

- **K1633** · 28B cut the per-build bake: fixA + exact last-build memos (rows in the worker, finish/pack on main, drag hold) and miss-path cuts in gf_inherit + GfGapTable.values. Rest Done passes: gwMs 19.6 vs pre 19.3, builds 879-880 vs 895 (x2 alternated SEC30); drag 18.5/252 vs master 19.7/251; rest pixels 0/0 A_3 A_4 A_6 both looks. First draws (K1634, draw13, n=1 each): master 0.0/22.6/51.1 ms, fixed 0.0/2.5/87.6 ms - one early slow draw each, no added stall. Mid-drag closed 2026-11-29 by deterministic capture (dragcap28c: parity-aligned freeze to c4e98293, fixed particle 137, StepUntil drags): master-vs-master floor and fixed both 0 px / max 0 at drag1/2/3 and settle, state hashes identical. Done in 8d06b4155 (2026-11-29).

## K1585 (Done 2026-11-29)

- **K1585** · rp=gf: stubs at 3-way junctions - part of the fused threads border runs on too far and sticks into the junction (Levi, Nov 23: at least 5 on review tile A_3 b1). Dropped: the class is already gone on master fd553cee2 (census, k1585-s1 6c4cc546e: 6 flags over 0.15 w on A_3/A_4/A_6, 1 real, against 22 before K1588's rule); no fix needed (2026-11-29).

## K1632 (Done 2026-11-29)

- **K1632** · rp=gf converging borders beside a junction: where an under thread's border runs alongside another border into the junction the two merge into a hook or wedge (K1604 rows 7 top and 12; no gap switch-off changes them, so it is joinery, not the gap). Done in f8699df0d (2026-11-29).

## K1631 (Done 2026-11-30)

- **K1631** · 36 small paper islands on the 21 test mazes under rp=gf (fork crotches, pinholes in thin crossing gaps on A_6/A_8/A_b/A_c, inside marker rings): another cause than K1627's corner specks, untouched, cause not found. Dropped: Levi 2026-11-30 on look_isl_1/2.png: the thin slivers between two near-touching borders are fine; the rest is K1642 (2026-11-30).

## K1639 (Done 2026-11-30)

- **K1639** · The A test mazes (A_3, A_4, A_6, A_9, A_c) do not sleep within 90 s wall in the page: in Node to sim 60 none slept on master - all sat under QUIET_EPS from ~sim 3, held awake by 1-7 standing anti-riding violation rows beside fused joints. Done in 7535b5236 (2026-11-30): parked riders stop counting in ridersPending; all five sleep at sim 6.8-7.2 in Node. Page re-check at Levi's next look.

## K1538 (Done 2026-11-30)

- **K1538** · rp=gf: while a pluck lives, the plucked thread's outline strokes turn dull red (42, 29, 32) against gf's near black (18, 20, 26); the pale pink blur matches today's render. Done in fa145296c (2026-11-30).

## K1648 (Done 2026-11-30)

- **K1648** · rp=gf perf: a live pluck (the song, default sound mode) turns the renderer's lean update off, about 18 ms a frame on main; the daily at rest runs 19 fps against 29-33 with snd=none (K1643 plan lever 11). Done in b1d989e88 (2026-11-30).

## K1635 (Done 2026-11-30)

- **K1635** · K1604 follow-up, two faults of the chosen soft fade seen in real captures (k1604-s11 worktree out/pages/diff_1.png, newfail_1.png): the border fades out then returns solid (A_4 x106, A_3 x298, A_4 x61, A_3 x348); a grey dashed hairline is left where a wedge was (A_6 x42, A_5 x17, x286). Dropped: Levi 2026-11-30: the hairline 'doesn't look great, but I think it's mostly doing the right thing': kept. His remaining worry, the abrupt step from the faded part of a border to the unfaded part beside it, is the new item filed with this commit (2026-11-30).

## K1657 (Done 2026-12-01)

- **K1657** · the five fade strips Levi named (K1646 tiles 6, 7, 14, 27, 62) read clean: lkFringe flagged fallback + lkCornerArm (gf_look.ts); every changed cluster on 8 mazes viewed; handoff docs/design/K1657_s2_brief.md. Done in 22f7aff0a (2026-12-01).

## K1654 (Done 2026-12-01)

- **K1654** · GfGapTable.values a third cheaper, exact: gwMs p50 on A_4 21.4 -> 14.8 ms (-31 %). Done in b883b505f (2026-12-01).

## K1658 (Done 2026-12-01)

- **K1658** · K1643 s5 leftovers, first one: chanGaps() is RibbonRenderer.chanUpdate() beside update() (the rest moved to a new item). Done in 59f844199 (2026-12-01).

## K1665 (Done 2026-12-01)

- **K1665** · the link b.FMKB4DIQ does switch to gf: its cold compile takes 114-171 s (A 118 s), nothing fails; gfdiag.mjs gave up at 90 s. New stale under-window check .claude/probes/K1665/uw_px.mjs: 0 px on A with explore off and on, controls 842 and 743 px (needs pv=string and 12 moves). No src change. Done in this commit (2026-12-01).

## K1650 (Done 2026-12-01)

- **K1650** · win frame: confetti warmed (9f807fdfb), the banner's text laid out at idle and gf's per-pass stats bounded (378ada5a5): win callback D 56.5 -> 31.4 ms, T 48.0 -> 23.3 ms, 0 px. Done in 378ada5a5 (2026-12-01).

## K1673 (Done 2026-12-01)

- **K1673** · gf's cold compile: lkGap inlined once, idx 0's cold link about -28 %, in-app cold switch 114-171 s -> 81-98 s. Stage 2 (branch k1673-s2, 73e28afb5, not landed) found nothing more that pays. Done in dafe3437e (2026-12-01).

## K1680 (Done 2026-12-02)

- **K1680** · channel tables build on 4 slices, exact; installs/s A +10 %, L +22 %. Done in ee4851e71 (2026-12-02).

## K1682 (Done 2026-12-02)

- **K1682** · cause: frozen burn-reveal smoke in the capture, not gf and not s14; pin hook clears it, recipes wait. Done in d80f4976b (2026-12-02).

## K1656 (Done 2026-12-02)

- **K1656** · eased fade (rule f4) landed, Levi 2026-12-02 '1 eased'; post-merge check: A_5 94 px, A_4 13 px, A_3 and A_6 0, no other place. Done in 21845e385 (2026-12-02).

## K1659 (Done 2026-12-02)

- **K1659** · Levi 2026-12-02: 'The right version seems better' - keep what master draws; closed with K1656's ease. Done in 21845e385 (2026-12-02).

## K1604 (Done 2026-12-03)

- **K1604** · stage 17 twist rule landed (Levi 2026-12-03: all cases better). Done in ee15842d6 (2026-12-03).

## K1649 (Done 2026-12-03)

- **K1649** · stages 1 and 2 landed: pulses redraw their region, flow's sway in the shader (leftovers K1689, K1692, K1693). Done in a8b447d8f (2026-12-03).

## K1688 (Done 2026-12-03)

- **K1688** · crossing gaps draw as a shadow by default (look c, Levi 2026-12-03), old look behind gapLook=background; dotted edge line fixed. Done in 735584142 (2026-12-03).

## K1687 (Done 2026-12-03)

- **K1687** · the jag's border rounds the corner (A_5 (1197,469)); far corner kept only at notches, 2 places change on ten mazes. Done in 8b7fb1eaf (2026-12-03).

## K1696 (Done 2026-12-06)

- **K1696** · the owed pictures captured on master 00d487145 (branch k1696-pics, tools and notes only, not merged): ring, specks and spike present; K1641's edge and K1586's two eye loops not visible; cards 2 and 3 on the decision page ask Levi. Done in 0b48b7015 (2026-12-06).

## K1694 (Done 2026-12-06)

- **K1694** · the hook at A_3 (1042,1527): Levi 2026-12-06 'both left and right pairs look good' (shadow default and gsh=background); nothing to change. Done in 735584142 (2026-12-06).

## K1641 (Done 2026-12-06)

- **K1641** · softened stroke edge at A_4 (1075,1437) no longer visible on master (K1696 picture); Levi 2026-12-06: close. Done in 4b707b217 (2026-12-06).

## K1626 (Done 2026-12-06)

- **K1626** · A_6 J12 as master draws it: Levi 2026-12-06: close (K1696 picture). Done in 4b707b217 (2026-12-06).

## K1586 (Done 2026-12-06)

- **K1586** · eye loop with a border gap: the recount (K1646) no longer finds Levi's place and the two loops it listed with a short missing border (A_4 x190, A_3 x14) draw complete on master (K1696 pictures); Levi 2026-12-06: close. Done in 4b707b217 (2026-12-06).

## K1201 (Done 2026-12-06)

- **K1201** · Dropped as out of date: no step at a ridge near a joint in either renderer (largest gradient 0.035 today, 0.018 gf, level with the arms; docs/design/diag_1206_pulses.md). Done in 22946b836 (branch diag-pulses) (2026-12-06).

## K1684 (Done 2026-12-06)

- **K1684** · Pixel sitting 2026-12-06: 4 table workers against 0 on a 20 s drag differ inside the reps' spread both ways (sim/wall 0.245-0.259, installs 5.6-5.9/s), at a throttled clock: keep 4 (.claude/probes/K1684/notes.md). Done in 711b21a4a (branch k1684-phone) (2026-12-06).

## K1689 (Done 2026-12-06)

- **K1689** · Pixel at rest under rp=gf: 59.4-59.6 fps, 23-24 gf passes/s; GPU ms/s cannot be measured there (no GPU timer extension), pulses' sleep not checked. Done in 711b21a4a (branch k1684-phone) (2026-12-06).

## K1468 (Done 2026-12-06)

- **K1468** · No GPU hang, kill or context loss in four cold loads on 2026-12-06 nor four on 11-20. Done in 45d4f0025 (branch diag-coldload) (2026-12-06).

## K1698 (Done 2026-12-06)

- **K1698** · Weld anneal landed (Muse run 31A): drags never sleeping 9 to 3 of 81 and 2 to 0 of 36, torn pairs 22 to 13, ?2gozcj asleep from load at 20.9 sim-s, no load seed newly awake, no golden re-frozen. Done in 37759ca8b (2026-12-06).

## K1704 (Done 2026-12-06)

- **K1704** · Collision cost, exact means (Muse run 31B): bit-identical, about 1 % faster on A (bar 0.8 missed: at a fixed resolve order exact means cannot cut the candidate count); profile: applySegmentCollision 74.7 %, applyRepulsion 11.8 %. Done in fa03b96d5 (2026-12-06).

## K1706 (Done 2026-12-06)

- **K1706** · high contrast wears the black cut (Levi: 'use the black cut in high contrast'); the grey patch moved to its own item. Done in c0a9787b1 (2026-12-06).

## K1701 (Done 2026-12-06)

- **K1701** · cool Pixel, both orders, A_4: rp=gf does not lower the core clock or sim/wall (gf 0.85-0.89, today 0.82; 22 fps against 8.5); last sitting's 0.25 was a hot phone (inferred: 38-44 C then, 29-37 C now); .claude/probes/K1701/notes.md. Done in 0acf41b46 (2026-12-06).

## K1713 (Done 2026-12-06)

- **K1713** · gf border look: the grey patch under the start marker (the choice pulse past the junction cut) is gone. Done in ddbfaf35f (2026-12-06).

## K1715 (Done 2026-12-07)

- **K1715** · diagnosed: capture noise, the fit camera stops 2e-4 px short after a slow cold settle (docs/design/K1715_diag_brief.md Handoff on k1715-diag); fix and capture rule are K1718. Done in 35a1a2654 (2026-12-07).

## K1718 (Done 2026-12-07)

- **K1718** · fit camera rests exactly on its target (cold vs warm A_4 0 px); capture tools gate on __knotView(); not checked: follow-camera mode, phone. Done in ff4ba7874 (2026-12-07).

## K1717 (Done 2026-12-07)

- **K1717** · KINK EYES 0.91 at tw .64 in the rules is stale (written a253ca112, 2026-10-12; designs and physics moved since), today's worst eye 0.495 on 3zz2a1: same measurement. Rules figure still to correct when physics.md is next edited. Done in 38478f1c0 (2026-12-07).

## K1646 (Done 2026-12-07)

- **K1646** · spike at a fold corner ends in a clean point (Levi: pointed). Done in 93a24245f (2026-12-07).

## K1139 (Done 2026-12-07)

- **K1139** · flip gap fixed; Levi keeps the small near-junction dip (2026-12-07). Done in 3fe63da09 (2026-12-07).

## K1725 (Done 2026-12-07)

- **K1725** · rp=gf says which renderer draws and why (panel + stamp line); Levi 2026-12-07: the Claude app on the phone shows the new renderer on and whole borders, so the broken look there was the cold compile (K1456). Done in a054cce7b (2026-12-07).

## K1732 (Done 2026-12-08)

- **K1732** · under rp=gf the loader holds (trefoil, counting line, old-renderer button) until gf's first picture; today's renderer is never shown meanwhile. Done in ec4bc921a (2026-12-08).

## K1733 (Done 2026-12-08)

- **K1733** · gap shadow one width along a crossing (lkGap takes the wider of the two borders' coverage scales in the shadow look; A_4 44 crossings, seed 7 37, L 0). Done in 2fc081af7 (2026-12-08).

## K1738 (Done 2026-12-08)

- **K1738** · gf's compile worker starts at page load: cold first picture 5-7 s sooner on the desktop. Done in 9baf12445 (2026-12-08).

## K1746 (Done 2026-12-08)

- **K1746** · Levi 2026-12-08: failure card 'Sure. But let's really fix this to not happen?'; cursive continues, so label ink is NOT deleted (it is ported to gf); stage a still waits on the phone (K1740). Done in this commit (2026-12-08).

## K1749 (Done 2026-12-09)

- **K1749** · loader no longer blinks on a cold load; panel hidden until the maze's first picture (Levi's pick). Done in aedd07542 (2026-12-09).

## K1753 (Done 2026-12-09)

- **K1753** · white page before the loader gone (0.30 s -> 0). Done in 24acf4f4d (2026-12-09).

## K1756 (Done 2026-12-09)

- **K1756** · stage 1's table: on a cold daily load everything but shader compiles is done by 1.25 s (2.6 s at 4x CPU); the first picture waits on today's renderer's wave-1 compile (7.3 of 7.7 s), under rp=gf on gf's own (docs/design/K1756_s1_brief.md Handoff). Load time is the compile lane's (K1456, K1745); only the white-page fix landed. Done in 24acf4f4d (2026-12-09).

## K1297 (Done 2026-12-09)

- **K1297** · Answered by Levi 2026-12-09 on the review sheet: 1 the word-end o's tail should sweep down further along the o's border before sweeping up and away; 2-8 good as they are. One o-tail stage (brief 76b46d629), then the template export (K863). He also asked whether he still needs to hand-edit the SVG at all. Done in 76b46d629 (2026-12-09).

## K1752 (Done 2026-12-09)

- **K1752** · A load that throws before the first picture lifts the panel's hidden state; LOADER_FADE_MS one constant. Done in 20216284d (2026-12-09).

## K1759 (Done 2026-12-09)

- **K1759** · stats.compileRouteAt stamps when the route's programs are linked (the worker's all is unchanged). Done in 20216284d (2026-12-09).

## K1757 (Done 2026-12-09)

- **K1757** · Dropped: not reproduced by S15 (4x throttle delays the worker's start 1.1 s but neither wave 1 nor the first picture). Done in 20216284d (2026-12-09).

## K1740 (Done 2026-12-09)

- **K1740** · Pixel under gf measured: warm first picture 1.5-1.6 s (today 1.25-1.35), mid-drag 20 fps (today 8), one pass 11% faster than two; cold is K1764. Done in 565cb0f61 (2026-12-09).

## K1729 (Done 2026-12-10)

- **K1729** · gfh=1 (the border join fix) is on for every link since the flip; Levi 2026-12-09 'Fine.'; the corners he still sees are K1762. Done in 3fece77c8 (2026-12-10).

## K1730 (Done 2026-12-10)

- **K1730** · the renderer toggle is deleted. Done in 3fece77c8 (2026-12-10).

## K1764 (Done 2026-12-10)

- **K1764** · the Pixel's freeze after the maze shows is gone (17.5 s to 0.3 s); the cold wait before it is shader cost, K1456. Done in ee90b416b (2026-12-10).

## K1771 (Done 2026-12-10)

- **K1771** · Not a regression: the drag probes ran physics in-thread (phw=0); four builds level on the default link; tools fixed. Done in 02307e9da (2026-12-10).

## K1763 (Done 2026-12-10)

- **K1763** · Cursive word-end o tail: Levi picked J3NW_a (parts a quarter down), 2026-12-10; template at .claude/probes/K863/trace/out39/cursive_template.svg. Done in 28edcb22e (2026-12-10).

## K1774 (Done 2026-12-10)

- **K1774** · Drag: the gap table bakes in the workers (main 9.7 -> 5.3 ms/frame, 53-58 ms tasks gone; installs 18.0 -> 16.7/s accepted by the coordinator). Done in 3de278fa4 (2026-12-10).

## K1778 (Done 2026-12-11)

- **K1778** · Quick first picture: Levi 2026-12-11 keeps it, but its border notches are 'awful' and the full look must still get faster; S23 fixes the notches then ships it on, S24 goes after the full look's seconds. Done in none (2026-12-11).

## K1792 (Done 2026-12-11)

- **K1792** · K1784 quick first picture: on a quiet machine it shows at 4.8 s but the full look comes 4-9 s later (A_4 23.7 vs 14.9 s; each full compile 60-70% slower beside it; the 20 fps cap does not recover it; S27 Handoff). Dropped: decided, Levi 2026-12-11: 'Off is fine'; gfx=quick stays off by default (2026-12-11).

## K1793 (Done 2026-12-11)

- **K1793** · K1456 target: does 12 s cold mean a page opened in a browser already running (12.8 s today) or right after launching Chrome (14.6 s; Chrome's own start-up work costs 1.8 s, outside the page's control)? Dropped: superseded by K1795: Levi 2026-12-11 wants 6 s, not 12 (2026-12-11).

## K1803 (Done 2026-12-11)

- **K1803** · K1456: start gf's compiles earlier (sources posted at 0.56 s, FXC starts 0.63 s): up to about 0.5 s cold, exact (S32). Done in 88c35e160 (2026-12-11).

## K1773 (Done 2026-12-11)

- **K1773** · A_4's drag on desktop: the physics worker is about 97% busy (966 ms/s) and sim/wall is 0.5 to 0.6, on every build (K1771, .claude/probes/K1771/ t71.ps1). Done in 21e149a57 (2026-12-11).

## K1808 (Done 2026-12-11)

- **K1808** · K1773 s2 (look call): may gf pause or slow its background slice work while a thread is dragged? Dropped: Levi 2026-12-11: 'Yes'. The work is K1812 (2026-12-11).

## K1805 (Done 2026-12-11)

- **K1805** · K1456 S33 (WebGPU spike, Handoff in docs/design/K1456_s33_brief.md on k1456-s33): port the renderer to WebGPU? Dropped: Levi 2026-12-11: 'Port the renderer to WebGPU ... Sgtm'. The work is the new In progress item (2026-12-11).

## K1813 (Done 2026-12-11)

- **K1813** · Architecture options for perf, offered 2026-12-11 (none measured unless marked): load - WebGPU port (K1805, measured 4.0 s cold compile), or move the per-pixel searches (layers, lkGap, carry) out of the fragment programs into tables computed on workers so FXC has little to compile (spike offered); drag - simulate only the chains near the grab (sleep islands), the whole substep in WASM, the pair list (K1807) (spikes offered). Dropped: Levi answered 2026-12-11: WebGPU port K1814, small shaders K1815, substep in WASM K1816, islands K1817; the pair list stays K1807 (2026-12-11).

## K1796 (Done 2026-12-11)

- **K1796** · Capitals, computed joins (K931 s3): review the pictures (named letters, pairs, words). Dropped: Levi 2026-12-11: 'all the lead-ins seem fine now ... My main concern is to make it be continuous curvature'. The entries stay; the work is the new In progress item (2026-12-11).

## K1815 (Done 2026-12-11)

- **K1815** · Spike: small shaders - gf's per-pixel searches (layers, lkGap, carry) moved to tables so FXC has little to compile (Levi 2026-12-11: 'Let's try it'; offered in K1813). Dropped: spike failed its gate: with all three searches stubbed to lookups the first set still compiles in 4.4-4.6 s (per-segment records 6.4 s; measured under load, today's set 13.8 s), program B's non-search code is the floor (4.7 s alone); realistic first picture 6-6.6 s inferred, no better than WebGPU and it changes the picture. Handoff on branch k1815 (9858af2cb) (2026-12-11).

## K1812 (Done 2026-12-12)

- **K1812** · gf's background work yields while a thread is dragged (Levi 2026-12-11: 'Yes' to K1808), for the drag's sim/wall (A_4 0.70). Dropped: measured, not land-ready (branch k1808, 2494f728e, Handoff in docs/design/K1808_brief.md there): no yield raised A_4's drag sim/wall in every run without lag; with all gf builds paused sim/wall only reaches .75-.76 vs .70, so the ceiling is 5-9%; the shortfall is the physics' own substep cost (K1816, K1817) (2026-12-12).

## K1816 (Done 2026-12-12)

- **K1816** · The rest of the physics substep in WebAssembly, exact (repulsion, grid, box upkeep; Levi 2026-12-11: 'sgtm'; offered in K1813). Done in f87e98d34 (2026-12-12).

## K1827 (Done 2026-12-12)

- **K1827** · K1805 sameness, first run (scripts/gf_same/gf_same.ps1 -Ref <commit>; s2 at 92a629cc6): WebGPU vs WebGL is 99.94-99.98% within 2 levels on A_4, D_1, L, daily, rest and drag; the big clusters are the markers under s2's overlay canvas (fix the stacking, re-run); the rest are single-byte flips at float thresholds (ink differing 1e-5..1e-4) that the composite turns into 3-4 levels, so 4.4's bars 1-2 as written cannot hold: K1820's bar becomes 'flips only where the float input is within epsilon of its threshold, and no pixel beyond 2 levels outside those' unless Levi says otherwise. Dropped: superseded by the s5b run: its findings are in K1820 and the items filed with this commit (2026-12-12).

## K1833 (Done 2026-12-12)

- **K1833** · K1805 s8 must include: a timeout and WebGL fallback on requestAdapter/requestDevice (gf_wgpu.ts start(); one load hung 900 s when the GPU process died mid-request). Done in this commit (K1805 s7+s8) (2026-12-12).

## K1838 (Done 2026-12-12)

- **K1838** · K1805 s9a: draw the under-weave layer (fabric.underContainer: head glow, reveal halo) in gf's WebGPU canvas between the backdrop and the knot; under gfb=wgpu it now draws over the threads (start clusters 100-1050 px, fog fills 7269 px; hidden-layer test: fog 2 px, L 348). Done in the K1805 s9a commit (2026-12-12).

## K1839 (Done 2026-12-12)

- **K1839** · K1805 after s7: gfb=wgpu vs WebGL still below 4.4's bar with the under-weave layer hidden (A_4 534, D_1 871, daily 408 px beyond 2 levels): about 530 paper-grain specks (translated grain shader's precision, not diagnosed) and about 230 px of edge strokes in the wave ripple (sub-pixel offset, not diagnosed); docs/design/K1805_s7_brief.md Handoffs. Done in the K1805 s9a commit (edge-colour tie fixed; the rest moved to the new K1805 residual) (2026-12-12).

## K1843 (Done 2026-12-14)

- **K1843** · K1805 s9b: gfb=wgpu vs WebGL after s9a: L, daily, fog meet 4.4's bar; A_4 (529 px) and D_1 (871 px) stay 3-5 levels off on thread edges from a 1-level field-pass difference (trace one A_4 edge pixel's field terms GLSL vs WGSL); wave ripple edge strokes (756 px before the tie fix, reshoot); under-weave layer drawn unbent under a live ripple; integer lanes cj.w / half.w differ; one 232-level pixel at an A_4 V tip not reproduced. docs/design/K1805_s9a_brief.md Handoff. Done in the K1805 s9b commit (field pass fixed; the ripple moved to the new item) (2026-12-14).

## K1844 (Done 2026-12-15)

- **K1844** · K1805 s9c: under gfb=wgpu the wave ripple still differs from WebGL on 248 px (two lines along the plucked thread): the pluck overlay is bent by Pixi's filter on Pixi's canvas and the knot separately in gf's composite. Done in the K1805 s9c commit (2026-12-15).

## K1840 (Done 2026-12-15)

- **K1840** · K1805 after s8 (docs/design/K1805_s8_brief.md Handoff): Android's rgba8unorm canvas format refuses WebGPU until gf's composites accept it (blocks s9 on the Pixel); pipeline/shader fallbacks cost 3-4 s; the failed-device drop relies on a global holding the last device; a device recovered after a loss rebuilds without the reveal variant; the remembered outcome is written under gfb=wgpu but read only under gfb=auto; one unexplained 29.6 s no-key daily load (did not repeat); gf_same.ps1 -Pairs fixed in s7 (K1837). Done in the K1805 s9d commit (format and s8's three leftovers; the rest moved to the new residual) (2026-12-15).
