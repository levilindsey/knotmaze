# Knotmaze ledger

The to-do surface for work that isn't done yet: follow-ups, known
residuals, decisions waiting on Levi, and ideas. Claude Code sessions and
their agents keep it current (the convention lives in claude-config,
`rules/ledger.md`). Add an item the moment something is deferred,
proposed, or left over. Close it by moving it to **Done** with the commit
that resolved it. The daily transcript audit reconciles against this file.

Binding rules stay in `CLAUDE.md`; history and measurements live in
`docs/history.md` and the commit messages, subsystem lore in the
path-scoped `.claude/rules/` files, and design documents in
`docs/design/`. IDs are stable (`K<n>`)
and never reused.

Items stay short (the diet, K353, 2026-10-15): one to three lines; an
In progress handle is its six fields, one line each; a Done entry is
one line, `- **K<n>** · <what>. Done in <commit> (<date>).` Shortened
items keep their full text in `docs/ledger_notes.md`, and older Done
entries move to `docs/ledger_done.md`.

Next free ID: K1854.

## Urgent

## Waiting on Levi

- **K867** · Plain-HTTP links (no AudioWorklet) fall back to the legacy synth, which played out of
  tune. Muse's in-tune voice is parked at 5ae5a1d1, awaiting Levi's timbre verdict (cherry-pick or
  drop); its 5319 server stopped with Muse, so re-serve it with `scripts/preview.ps1` (ledger_notes).
- **K623** · K409's glow covers the dark band under Gone (only a browner tail shows): A as merged, B
  the glow down the middle only, C a faster glow fade, D a longer band (1.0 ctrl) with a dark rim
  past the glow. Rec: D. Sheet: `.claude/probes/K409/out/options/K409_glow_band_options.png`.
- **K617** · HIGH_CONTRAST_MARKER_MIN (1.5) now sits under the default markerSize 2 (K225), so High
  contrast no longer enlarges the markers. Rec: raise it to about 2.75 (the old 1.4x ratio).
  `src/ui/accessibility.ts`; `docs/design/K194_defaults.md` (Handoff).
- **K585** · Mark picks in the open-work report (https://claude.ai/artifact/63Q6FoNk7Bux3BhYQBt5g2):
  Sooner marks, answers, test results and notes save to its db (`picks/<id>`, `tests/<id>`,
  `notes/general`). Read them with ArtifactData, then reorder the ledger. Refresh it from the
  `docs/design/K777.md` Handoff: next when K138 s4 slice 2 merges (the K789 try link) or after
  the next marks from Levi.
- **K261** · K74 stage 2's two calls, built as rec. (Levi may change either): the H-cut share is 1;
  a partial share cuts an even stride. `greedyTrap` is off, so dailies 1-240 sit at 20.0% within
  1.5x (bar 15%). `docs/design/K74.md` ("Calls for Levi").
- **K260** · The burn race's calls 2-4 (K114), built as rec.: Reset keeps the fire (fuse relit); the
  fire and the turn minotaur are exclusive (structural since K534's `gameMode`); fog stays its own
  param. `docs/design/K114_burn.md` ("Calls for Levi").
- **K251** · A displaced edge indicator crosses the open phone panel in a 0.25 s slide (K198): keep
  it, or fade the disc out and back in? `docs/design/K198.md` ("Stage 2 handoff"); sheet
  `.claude/probes/K198/stage2/out/contact_sheet.png`. The phone half is moot since K468's
  full-screen sheet: desktop and tablet only.
- **K245** · How hard should the minotaur roam toward the player (K174)?
  K534's `minoPull` slider defaults to 0.5 (63% of games meet it); only
  that default needs confirming. `docs/design/K174.md`.
- **K241** · Should a reset's gold webs fade out too (K191's call 1)?
  Only a backtrack fades; a fade needs a second shader base.
  `docs/design/K154_K169.md` ("Stage 2 handoff").
- **K238** · K111 stage 1's four calls, for review: High contrast's look, the Accessibility folder
  first, "Reduced motion" driving Motion, OS reduced motion stilling the flow. `docs/design/K111.md`
  ("Stage 1 handoff"); screenshots `.claude/probes/K111/out/`.
- **K229** · K92's badge row puts the open panel's top at 90 px (100 on
  phones, was 50). Accept it, or move the badge elsewhere while the
  panel is open? `.claude/probes/K92/out/phone_open.png`. The phone side is moot since
  K468's full-screen sheet: only the desktop and tablet side panel loses the row.



- **K162** · K147's calls: the slow-motion first settle, the defaults (`settleBudget` 12 ms,
  `loadSettle` 0.45 s), daily-exempt, a drag budget. Levi plays first. Since K7 the budget runs
  only in-thread (`phw=0` or a failed worker): calls 1-3 cover that fallback. `docs/design/K147.md`.
- **K184** · K155's star calls, built as noted: exactly two stars for
  greedy solves; catches cap a finish at two; "2.2× the shortest route",
  not a percent. `docs/design/K155.md` ("Stage 1 handoff").
- **K185** · The still pluck's cold-link stall (about 340 ms, first use): (a) accept it (rec.),
  (b) `KHR_parallel_shader_compile`, or (c) warm it at load? Probably moot: a later shader warm-up
  links its program early (unmeasured). `docs/design/K104.md` ("Stage 1c handoff").



- **K394** · The overnight of 2026-10-14/15 (`docs/design/overnight_2026-10-15.md`): eight
  calls (F1-F8), each built as recommended (rec: keep all). Its six questions are answered
  (2026-10-15) except the spline bend (K90; asked in K339 and K361).
- **K400** · K114 s2 (`docs/design/K114_stage2.md` "Questions"; recs build unless Levi objects):
  realtime dot at constant pace, moveSpeed unused (rec. (a)); one fireSpeed/fireDelay (K440 split it:
  `fsr`/`fdr`); lose when the fire reaches you; realtime queues taps; `fireClock` a Burn race row (K323).
- **K401** · K80 turns s3 (`docs/design/K80_turns_stage3.md` "Questions"), all six built as rec.;
  only the chevrons wait (on K696): 3a, 3b after K290 3b; guard/stalker rows per model (rec. (c));
  wait keys `.`, Space; pad center waits; turn pull own param (0); K293 (d), (f) stay lore.
- **K406** · K395's CAP_ROUND: 1.5 (as built, = COLLAPSE_ROUND) or 3 (tip inner edge turns +19° to
  +42° not +31° to +56°, flat arch, 0.02-0.03 world less inner swing; 6 looks like 3). Live as
  `PluckOverlay.capRound`; sheets `.claude/probes/K395/out/`. Stays 1.5; decide with K405 (same tip).

- **K515** · K480 stage 2's look, built as recommended (Levi may change): a hovered tap's whole route at the hover breath, its tapped run keeping the rim glow, non-route branched arms keeping their trains; plus page-probing the hover route with a real pointer (desktop, and in K500's phone pass). `docs/design/K480.md` ("Stage 2 handoff"). The page probe is partly done: desktop by K500, the touch half in K529.

- **K545** · K481 stage 3's look for Levi (built as recommended in 610ef96): lit tick + moved ring on hover/press, phone bigger ticks with the caught-choice tint at the head (desktop ticks alone); the real-phone sheet is in (round 2026-10-20, `.claude/probes/rounds/2026-10-20-d0406df/k545/sheet_k545.png`: a press lights choice 0, the lit tick subtle on a still) and Levi's call whether the tint should show on desktop too. `docs/design/K481.md` (Stage 3 handoff); `.claude/probes/K481/stage3/`.
- **K571** · The title is part of the maze (Levi 2026-10-20: "a fundamental maze-model-altering
  setting"): `dtt` leaves the daily-exempt set and the saved prefs, turning it on makes an ordinary
  design (fresh progress, no daily credit), and the daily is the plain form. Asked: what a titled
  custom design's thread says (rec. "Knotmaze"). The build revisits K565, K566 and K552's C1-C3
  (K581). `docs/ledger_notes.md` (K571).
- **K581** · K558's C1 (lifted-pen strokes after the whole text's body, left to right) and C2 (pnr
  exempt from the daily, a look preference) stand as built unless vetoed (`docs/design/K558.md`,
  Calls). K552's C1-C3 are revisited by K571's build.
- **K586** · Confetti shine strength (`cfh`, default 1, range 0-2) and foil share (`cff`, default
  0.3): pick from `.claude/probes/K337/sheet/strengths_phone.png` or `strengths_desk.png`, or try
  `&cfh=` / `&cff=` live. Built at the defaults (K337); nobody has watched it live yet.
- **K601** · K456's three cover calls, built as rec. (Levi may change any): the ink cover hides the
  HUD and panel for the whole loss; its message and Reload wait 3 s of visible loss; no automatic
  reload, so a failing GPU cannot loop the page. `docs/design/K456.md` (Handoff).
- **K606** · K580's rest: Q3, the wider i and a (i 40 -> 58 GU, a 104 -> 120; built so, reversible);
  and my reading of Q2: the fork rule (15 deg, 1.2 LU) stays for ordinary forks, waived for tangent
  joins. `docs/design/K115_stage9.md` (Handoff).
- **K610** · Grab chase rate, a feel call: K827 raised the cap 0.6 -> 0.8 on measures (daily drag
  frame p50 72.3 ms at 0.6, 55.1 at 0.8 and at 1.0). Levi's feel call on the drag stays open;
  `&gcr=1.0` tries the higher cap. `docs/design/K370.md`; full text: `docs/ledger_notes.md`, K610.
- **K624** · The lit fuse keeps the ember on both sides and no band under both looks (K409; Levi's
  calls don't cover it). Give it Gone's shape too? Rec: yes, one fire look.
- **K625** · K137's calls (`sooner_20261020.md`): (a) stages s2 helpers, s3a/s3b minotaur, s4 looks;
  (b) a broken run blocks the minotaur and fire; (c) strict par's slack: K155's middle profile
  strict half the time; (d) dead ends exempt from snaps. Rec: all yes.
- **K626** · K525's telegraph styles (`mtl`): rims, line, both (or a fourth), in red or white like the hover.
  Red can't pass for your hover but reads worse on a red section. Rec: the three, in red; K525's sheet is red
  only; white rims are still unshot (K525 handoff, What's left).
- **K627** · K114's spider (call 7): S, the minotaur engine with its own icon, or M, which adds
  spinning webs. Rec: S first.
- **K629** · K546's Q1-Q7 (`K546_loss_effects.md`) set stages 2-4. Levi (2026-10-22): the recs stand; for the side cannons Levi wants more spread (K812 follow-up in the param batch). Rec, the design's: sparks; contact, 0.35 s, ~1 s, no
  skip; ash + vignette; a `lossAmount` slider; fire ends Burnt at the beat's end; full beat, then
  restart; dull pluck + thump (fire too).
- **K630** · K244: should a press in a junction core also silence its release when the grabbed
  particle's site draws? Today 8 of 12 core presses pluck a drawn neighbour. Rec: no; what sounds
  always draws, at the grabbed site.
- **K636** · K324 s1's two calls (`docs/design/K324_s1.md`, Handoff): (a) hunt pace 0.9 of yours
  restores the greedy player's catches, the fleers within 4-5 points; rec keep (revert: `git revert
  ce95d40`); (b) five panel labels cut to 23 characters; rec keep.
- **K655** · K137's slack default: shipped 1 in [0, 1] (greedy makes strict par 30%, careful 89%);
  the brief's half-of-greedy target needs 3 in [0, 4] (48% / 100%). Rec: 3 in [0, 4].
  `docs/design/K137_s1.md` Handoff.
- **K656** · K137's snap strands 40 of 50 greedy and explorer games (pre-K840; not re-measured; crack: none;
  the design expected about 2 in 3): healing runs, a hard label, or a way out under the chase or fire (no Undo
  there). Rec: the hard label.
- **K664** · K74 s3's trap-zone finish (83d4405, K637) lengthens greedy games: 3+ catches 23% to
  33%, solve p90 181 to 310 s, 6% of no-minotaur greedy walks unfinished at 900 s; the dailies ship
  it. Wanted? Rec: keep (it is the trap).
- **K667** · K324 s3's real-time defaults: stalker accuracy 0.45, guard sight 20 / 30 u, guard
  accuracy 0.4 (the turn clock's: 0.3, 30 / 40, 0.3). Rec: keep; greedy catches then match the
  hunter's, 2.5-2.7 a game (sim table: `docs/design/K324_s3.md` Handoff).
- **K680** · Streamer coverage: on desk the K336 streamers cover a fair part of the knot at 2-3 s
  (K653 sheets; the Pixel's at 0.35 and 0.85 s: `.claude/probes/K662/out/sheet_conf.png`). Keep, or
  thin them? Rec: keep; on the Pixel the cost is flat in the amount, so thinning buys no frames.
- **K681** · K139 collapse mode, six calls, each built as recommended (`docs/design/K139.md`,
  Design): score by length collapsed; free ends only when stranded; a finish strand = Stranded +
  Undo; overrides fragile and par; chase and fire allowed (Restart only); snap look + sound (plays
  every move).
- **K693** · K620: per-side stroke effects on the glyph root, not only the colours? 3fa7aab had them, but its
  shader compiled slowly (45-54 s loads against 20-30 s for A). Rec: no, keep the colour blend
  (`docs/design/K620.md`)
- **K694** · K114 cut calls, built as rec (`docs/design/K114_cut.md` Handoff): 1 scissors and Undo
  bottom left, U undoes (Z also moves on AZERTY); 2 a cut tapped mid-move waits for the move; 3 a
  cut counts only toward the cuts row and the share tag. Phone (K703): 15 of 15 checks pass
- **K695** · K324 s2 is live: real-time games show the minotaur next move by default (mtg=0 off).
  Brightness: built B, the lead and the first whole run full, later runs half; A counts the lead as
  run 1. Rec B (`docs/design/K324_s2.md` Handoff). Phone sheet: `.claude/probes/K703/out/rt_p34b/sheet.png`
- **K696** · K324 question 9 (`docs/design/K324_realtime_minotaur.md` section 7): K80 2.7 flowing
  chevrons for both telegraphs, now that stage 2 is live? The last open look piece of K80. Rec:
  decide after seeing stage 2 on the phone
- **K705** · K137 s3a calls (docs/design/K137_s3a.md, Calls for Levi): 1 a minotaur on a breaking
  run finishes it; 2 a catch under lives returns you to the entrance; 3 the sword in real time, runs
  or seconds; 4 a pale-blue flee telegraph; 5 sprint reach in by-length mode; 6 the hearts tag shows
  with no heart lost
- **K706** · K114 walker calls, built as rec (docs/design/K114_walker.md, Calls for Levi): 1 the
  walker keeps right at a strand end; 2 Lead is a puzzle, Go locks the cuts; 3 the whole route
  shows, the next run full; 4 Lead stars 3 at par, 2 at par+1, else 1; 5 in Delay each cut or pass
  is a turn; 6 nothing special for par 0. R.6.2 phone strip: `.claude/probes/K717/out/walker/r62_sheet.png`
- **K707** · Keep it in balance (K114 walker probe): R.3.9 says moat 3 tips it to the walker, but
  the cutter wins 30 of 30 at radius 0-3 at one run a turn, 27-29 of 30 at two; pick the knob and
  define moat (.claude/probes/K114/walker/balance.md). Levi 2026-11-03 added several walkers to the mode, a third knob (K1172)
- **K718** · K580 s5 calls (`docs/design/K580_s5.md` Handoff): the tapered a J bite (0.031-0.059
  LU): accept the square-offset root outline, or lean it (a taper change)? Waist spikes vs T
  (0.012-0.023): accept U as the target? The notaper J seam colour: glyph-only fix (joinery.ts) or
  leave to G4? K643 measured against the bounds (K643.md Handoff): the J bite is 3.1-5.9x the 0.01
  bound but broad, and smooth in stills; the waist spikes are 1.2-2.3x vs T, 0.001-0.003 vs U.
  Phone (K726, Pixel real size): the J bite shows only on ai xh2 tapered (~7 device px); the notaper
  disc is a faint ellipse at xh2; waist spikes 1-4 device px, invisible at 1x; aland at a xh3 has a
  2 px tooth, a hairline arc seam and a 1-3 px waist ledge. Sheets: `.claude/probes/K726/out/glyph/`
- **K721** · K137 sword calls (s3a calls 3, 4), built as recommended: in real time the flee counts
  runs walked (alt: seconds); while it flees the telegraph turns pale blue 0x8fd0ff (alt: no
  telegraph, the glow alone). `K137_s3b.md` Handoff, The calls
- **K722** · The sword glyph is a placeholder (`marker_glyphs.ts` sword, K137 s3b) until Levi
  designs it
- **K724** · K138 plan questions 1-6, all rec yes: rules start in classic play (minotaur and fire in
  s6); an ice backtrack undoes the whole slide; color rule alternate first, then cycle; par rates
  the best legal route; only 4.31 changes generation; turnstiles and tides step on the move clock.
  `K138_plan.md` Questions
- **K727** · K708 defaults call: lives 3 (rec keep: about a third of blind real-time games reach 3
  catches; the turn clock bites only at 2) and swordMoves 8 (a turn-clock breather: a seeker touches
  the minotaur in 0.5%, 19.3% at 20; real-time seeker (K728): taken ~100%, touches 4.4-8.9%;
  if it should slay, change the flee rule or its pace) (docs/design/K708.md, 'K783 and K728')
- **K730** · K720 call 1: the minotaur sounds (catch notes, growl, heartbeat, footsteps) ignored
  Muted and none and played under both; they are now silent with sound off like every other sound.
  Keep that (rec), or give them their own setting? (docs/design/K720.md Handoff)
- **K731** · K720 call 2: the daily address-bar rewrite drops snd, so a reload of a snd=none daily
  plays music. Options: keep snd (or every DAILY_EXEMPT_KEYS preference) in the rewritten daily
  address; save the sound mode per viewer the way Motion is saved; or document it
  (docs/design/K720.md Handoff)
- **K736** · K137 s2 calls, built as rec (docs/design/K137_s2.md Handoff): 1 the spool holds par
  runs plus a 0.3 slack (seed 7: 17 runs); 2 the compass is its own setting (cmp, off), not an
  endless hint; 3 on the phone Hint and Chalk sit bottom left above the cut buttons; 4 the chalk
  tick glyph is a placeholder
- **K739** · K698 walker glow (K713): the minotaur highlight in the walker cyan under the head, at
  its hunting size (3.8 radii) and full opacity, since the plain size read as a faint fringe. Right
  size and opacity? Stills `.claude/probes/K698/shots/` (`docs/design/K698_polish.md` Handoff)
  - Real phone sheet (K749): `.claude/probes/K749/out/glow/sheet_glow.png`; on seed 7 the
    minotaur's start marker sits about 5 css px from the start dot, so its glow is partly hidden
- **K742** · K138 s1 calls (`docs/design/K138_s1.md` Handoff): call 5 built differently, the rules
  turn off while the spool is on (alt: a slide pays its whole length to the spool); hints and the
  compass follow the best legal route; refusals go through K480 targetAt, not a
  refused-runs-in-reach check; cycle glyphs on the head runs deferred (call 4). No grayscale or
  colorblind review of the rule colors yet (alternate 0.8/0.3, cycle 0.8/0.5/0.22)
- **K746** · K137 sprint calls (`docs/design/K137_s3c.md` Handoff, alternatives there): by length
  the pair turn travels half their summed length; in real time a press arms the next two runs, not
  the one under way; key F (Q sits on A in AZERTY); a catch while armed spends it; a restart gives
  it back
- **K753** · K114 beat: the default turn fire burns a hesitant beat player at 0:14 (every forced
  move steps it; `fsp=0.1&fdl=40` passed 12/12). Want a beat-specific fire pace? (Handoff of
  `docs/design/K114_beat.md`)
- **K754** · K114 beat: feel the tempo at 80, 100 and 132 bpm and L 2 vs 3
  (`?7&clk=beat&btp=<bpm>&btl=<L>&am=instant`); at L 2 about a quarter of runs hit the 4-beat cap
  (`btc`). Calls 1-10 in the Handoff of `docs/design/K114_beat.md`
- **K759** · K138 s2 calls 1-5, built as recommended (Handoff of `docs/design/K138_s2.md`): the
  turnstile clock is the move count in every mode, real time too; each turnstile starts at its own
  seeded phase; only a pluck on the same note within 3 runs reveals a hidden run (taps and
  music-mode auto plucks do not); Undo past a reveal hides the run again; par, strict mode and stars
  rate the maze without hidden runs
- **K766** · K114 beat x K138 rules: ice, the color rule, turnstiles and hidden runs pass through
  under `clk=beat` (`fabricRulesOf`), never designed or played against the rider (a refused
  auto-move may stall it). Drop the rules under the beat, or have the rider take the next legal arm?
  (`docs/design/K114_beat.md` decision 7 drops only the cut, the walker and Undo)
- **K768** · K137 s3d calls 1-4 and 8, built as recommended (Handoff of `docs/design/K137_s3d.md`,
  The calls): a catch resets everything but keeps the woken count; no warning before the extra
  monsters move; the follower waits 1-2 moves with a 0.25 shortcut chance (the harshest piece: the
  greedy sim player goes from 2.22 to 9.40 catches a game, 15% unfinished at 600 moves); the
  follower looks like a sleeper asleep, amber waiting, red awake; the share tag shows N woken
  whenever a sleeper plays, 0 included
- **K779** · K137 s4 lures and snares: 20 calls built as recommended, alternatives in the
  docs/design/K137_s4.md Handoff. The weightiest: both tools take no turn; a lure carries 6 runs and
  a cut or broken run blocks it; a lured minotaur drops its hunt; a snare goes only on a run at your
  junction and holds 3 turns; a held monster can still catch you; stocks refill only on a level
  restart
- **K789** · Locks and keys calls (K138 s4 slice 2: built, not page-checked or merged yet): a
  backtrack drops a key its move took, so keys sit only at core junctions; an open lock is hidden
  rather than drawn open; the key and padlock glyphs are placeholders for you to replace
  (`docs/design/K138_s4.md`, its Handoff)
- **K790** · Turnstile dim call (K138 s4 slice 1, live at 91c8d32b): arriving at a turnstile by its
  closed arm leaves the dimmed arm as the only legal move, and the yarn covers the dim. Keep it that
  way? (`docs/design/K138_s4.md`, its Handoff)
- **K806** · K795 beat timing default: one beat per run as built (your first ask: every run takes
  the same time, so the dot speed varies with the run), or whole beats by run length (an even speed;
  junctions still land on beats)? Both stay, as a panel toggle; its options read "same per run" and
  "by run length" (Beats per run goes 1-4), a one-line rename. Rec: one per run (`docs/design/K795.md`)
- **K808** · K795's audit: which constants become params? The beat note's loudness (0.8; rec: a
  param), FIRE_V_REF (12), the sprint's count and factor (2, 2), BY_LENGTH_TRAVEL_SCALE (0.65),
  LAIR_TELL (0.5; rec: no param) (the audit table in `docs/design/K795.md`, on K795's branch)
- **K809** · Panel search on your phone (K793): typing in the box must not jump or zoom the maze, the
  keyboard must not cover the box, results scroll under the sticky bar, and Enter closes the keyboard
  and outlines the best row (an inferred risk, not seen; `docs/design/K793.md`)
- **K1075** · K137 sounds unchecked: the snap pluck and the strand glissando need an ear (left by K658; K658
  doc Findings filed).
- **K1080** · On the phone, zoom in and out and tap threads and junction choices: do the tap targets feel
  right? They now stay the same finger size at every zoom (K331, 20b66f6e).
- **K1127** · On a narrow phone, the hidden-runs line in the corner panel now wraps in whole phrases (no lone
  'them', no dot at a line's end). Does it read well? Pictures: .claude/probes/K1100/out/k1127/stills/ (360x740 and 320x640, stats off and on; K1100, 22b5ebab)
- **K1150** · Under the beat, a new Beat indicator choice: the pulse you have today, a crisp ring that spreads
  from your marker on each beat, or off. Does the ring read well? Pictures: .claude/probes/K804/shots/ (K804,
  4f6ff982)
- **K688** · Healing cuts against monsters (Levi took R.3.5, decision 6): a cut closes again after a few
  moves. The design doc is done (`docs/design/K688_healing_cuts.md`, 182cfc8d). Its five questions wait on
  Levi: the heal count, the charges, the trapdoor, par beside cuts, the fire.
- **K207** · Fog on a path you walk back over: it used to clear a little more with each pass (crisp edges);
  since 16b1c56f it stays as the first walk left it (soft edges, a bit tighter). Keep the new look? Pictures:
  `.claude/probes/K207/shots/k207_fog_pair.png`.
- **K1140** · Memory modes, brainstormed 2026-11-03 at Levi's request (show the route, hide it, walk it):
  Glimpse (the base; a wrong move is one that does not shorten distToExit), Shuffle (a shake re-settles the
  knot after the glimpse; check it moves enough, else rotate or mirror the view), the myth (K80 4.23) plus a
  Retrace encore, Echo (Simon by pitch; needs K1139's route pulse), Beacons (K80 4.17 plus route beacons),
  memory hints (`hints.ts`: the next 3-4 runs, then fade). Rec: Glimpse first, with Shuffle as its hard
  setting. Levi's picks pending.
- **K1172** · Walker modes, Levi's brainstorm (2026-11-03): guide it, program it, a flock, stop them (and a tower
  defense), steer it live, bend and tilt. Which family first? (`docs/design/K1172_walker_modes.md`; full text:
  `docs/ledger_notes.md`)
- **K365** · The phone ripple's size floor, 56 (master) or 68 (probe commit 8f89db59, refs/probes/K365-floor68):
  Levi picks from the pair (docs/asks/K365.md). The phone dropped no frames at either (round 2026-11-09b,
  aca6b86a), so no bbox replay; the pick lands as one constant, RIPPLE_FLOOR_CSS.
- **K1367** · rp=gf at dpr 1 (411x753 on the Pixel, the only size under 8 ms so far: 6.9 / 7.3 ms with a
  reduced program): it reads blurry and the outlines mostly vanish. Keep full resolution (recommended) or take
  the blur for speed? Pictures: .claude/probes/K1362/out/s4/dpr1_def.png, dpr1_muse_hash.png (K1362 s4).
  Measured at dpr 1.5 (617x1130, 2026-11-13, t32r): def 12.6, muse_hash 16.4, fat 7.7 ms; the s7 split
  did not help there. Half of def's time does not scale with pixels (K1376), so a smaller canvas buys less
  than its pixel count; hold this until s8 explains that fixed cost.
- **K1562** · The laptop's knotmaze clone, after K1493's history rewrite (2026-11-20): on a clean tree run
  `git fetch`, then `git reset --hard origin/master` (or clone afresh). Do not `git pull` there first: a pull
  merges the old history, and a push after it brings the 362 MB back (docs/ledger_notes.md `## K1493`)
- **K1615** · rp=gf default gate (proposal, docs/design/gf_default_gate.md): adopt it or change it; its three
  questions (how long a first-visit wait is acceptable, must gf carry the reveal colours before the flip,
  phone first or desktops first); the rp=outline recommendation (freeze now, delete after the flip). Closes
  K1310 when adopted
- **K1395** · rp=gf reveal look: gf draws the reveal's widths and fronts but not its colours (burn tint,
  rainbow stripes, materialize alpha) or the rainbow's swell and white bulb; carry them, or keep the plain
  fill (sheets .claude/probes/K1383/out/b_J_*_sheet.png; docs/design/K1383_s1_gf_reveal.md handoff)
  - owner: nobody since 2026-11-25 23:41: stage 2 landed in e119402d5, two stages used
  - branch: mainline (k1395-s2 merged; worktree kept); last commit: `e119402d5`
  - evidence: .claude/probes/K1395/s2/ (sheets.ps1, counts.py, sheet.py, crop.py); sheets untracked in the k1395-s2 worktree out/sh/
  - next: Levi looks at the reveals under rp=gf. Left: comet and burn colour 0.74 to 0.85x of today's at two frames near the front (untested causes: the composite's border fade thresholds alpha; the junction cuts at the front). A third stage only if he names it
- **K1700** · Pulse looks, not asked yet (cards owed, pictures in worktree diag-pulses
  .claude/probes/diag1206/pulses/out/sheets): A the light through the head's own junction is hidden under the
  head marker; B the light on the gold walked path is faint; C the 4-arm junction look (numbers say even). Ask
  after K1139 stage 1 lands (docs/design/diag_1206_pulses.md section 4)
- **K1790** · K1456: passes A, B and C have no exact compile cuts left in the burial loop (S25, S26: every
  helper reads the pixel's own point or pieces). More seconds there need a look or design change, e.g. K1788's
  cheaper burial for the first frames. Show Levi a picture before building
- **K1795** · K1456 6 s target (Levi 2026-12-11: '6 would really be better than 12'): exact cuts are nearly
  spent (12.8 s open browser, 14.6 s fresh launch). Asked: A split the three programs into more, smaller ones
  compiling in parallel (rec, first), B a plainer first picture that does not delay the full look, C drop
  costly look parts (gap search 5 of B's 8.5 s); B and C need a picture first. Page: decisions_1211 artifact
- **K1801** · K1456 S29-S31 (branch k1456-s31, b2cbd44bb): land or hold? Cold first picture about 0.7 s sooner
  (10 of 10 pairs; A_4 12.47 vs 13.25 s), 0 px, tests green. Cost, cold loads only: a rule turned on from the
  panel in the first 16-17 s after the first picture (thread reveal, burn, fragile, cut, hidden) takes effect
  up to about 14 s late (master: at once); the maze stays live meanwhile, but hidden runs stay drawn for that
  time. Warm: at once. Claude's pick: hold until the 6 s work shows whether this stays
- **K1802** · K1795 update 2026-12-11 (S32, docs/design/K1456_s32_brief.md Handoff on k1456-s32): 6 s cold is
  not reachable on WebGL by an exact route; about 11 of 12 s is FXC on three programs (A 8.6, B 6.9, C 6.2 s
  alone), floor about 9 s. Routes that could: WebGPU (DXC compiled the same HLSL offline in 0.24-0.42 s; spike
  S33 running), or cutting first-picture code Levi names. Routes A/B/C on the decisions page are superseded by
  this
- **K1807** · K1773 levers that change physics results (goldens move; not built; estimates from the profile in
  docs/design/K1773_brief.md): 3 collision passes instead of 4 (about 1.2x sim/wall in A_4's drag, now 0.66),
  or a pair list reused across the passes (about 1.3x). Pick one, or park them. The exact WASM route is being
  measured (K1773 s2)
- **K1820** · WebGPU port: the sameness bar replacing 0 px (floats cannot match bit for bit across the two
  APIs): thread and junction decisions exact, the picture within 2 levels of 255 at 99.99% of pixels, every
  pixel beyond shown to Levi as crops before the default switch (docs/design/K1805_webgpu_port.md 4.4; working
  assumption until he says otherwise)
- **K1822** · Capitals: the entry's turn at the top of B D H I K O P R W (stage 3 drew a sharp cusp; stage 4 a
  small smooth hairpin within 0.5 pen of it, tighter than the thread's own half width, 2.3-5.5/pen): keep the
  small hairpin, a wider turn or small loop (at least 1 pen wide), or the cusp? Picture:
  .claude/probes/K863/caps/out/s4/cusp_1-3.png in worktree k931-s3 (sent 2026-12-12)
- **K1830** · WebGPU sameness, what is left after s5b (WebGPU vs WebGL, 8 scene/poses; crops viewed: away from
  the markers the two cannot be told apart by eye): (a) accept thread/junction decision flips where the float
  input is within 1e-3 world of its threshold (645 of 646 flips; neither backend is the right one, each
  repeats itself); (b) count one step of the border ink byte, which the border look's gain turns into 3-4
  levels, as within the bar. With both, 335-840 px per 2.1M-px picture stay beyond 2 levels, all edge ties
  that K1831 should clear (docs/design/K1805_s5_brief.md, Handoff s5b; refines K1820)
- **K1841** · WebGPU, after a second device loss: the 'Graphics paused' cover stays up through WebGL's whole
  cold compile (24-28 s). Keep the cover (now), or lift it early onto a plainer picture that then jumps to the
  full look? Needs a picture before asking (K1805 s8)
- **K1849** · K1805 s11: go or no-go on WebGPU as the desktop default (gfb=auto). s11a's numbers
  (docs/design/K1805_s11a_brief.md Handoff): cold 5.65 s vs WebGL 13.6 s (5/5); returning load 2.03 vs 1.45 s
  (s11b fixes); kit within plan 4.4 on every scene measured; fallbacks all draw WebGL, +0 to +5.4 s once per
  browser; absent/blocklisted WebGPU within noise of WebGL

## In progress

- **K863** · Cursive clean slate: trace a real school model's lowercase (Playwrite US Trad, OFL;
  credit it in `notices/credits.ts` if traced data ships) into `cursive_template.svg`'s format, for
  Levi to edit instead of drawing all 26 (Levi, 2026-10-26). Muse's prototype parked at abc135e7.
  - owner: nobody since 2026-12-11 03:00: stage 40 done
  - branch: k863-s40, worktree .claude/worktrees/k863-s40; last commit: `50ae61a01`
  - evidence: .claude/probes/K863/otail/ (tools, on the branch); untracked .claude/probes/K863/trace/work39/, out39/ in the main checkout
  - next: after Levi's look at K1780: K1249 port of J3NW_a into src (the app still draws Hershey / K115 glyphs); 76 pieces over the 2.5 u budget and 27 rough FAILs ranked in docs/design/K863_s40_brief.md Handoff; j missing from 'fghij' on the kit word sheet
  - brief: `docs/design/K863_s40_brief.md`
- **K115** · Cursive text (Hershey Script Simplex + Greek; `docs/design/K115_cursive_text.md`). Stages 1b-6c done
  2026-10-18: 1b cacf586..19c585c, walk 90dd0da, title 1f8cd12, cartouche 879abee, emblems 171f49e+64d27dd,
  capitals 6351ff3, accents a5d858b, Greek 6d317d3 (suite 1521 green). Levi (2026-10-19, Daily #8): redesign first.
  - owner: nobody since 2026-10-20 13:01 (stage 9 merged at 55b30d1; waits on Levi's calls, K580)
  - branch: mainline; last commit: `55b30d1`
  - evidence: .claude/probes/K115/stage9/ (main checkout since the merge: stills shots1-4, the a search, suite_final.log); stage 8's .claude/probes/K115/stage8/
  - next: Levi's calls (K580); then the rest of the set under the lint, the class-pair lint and items 5-7 (reveal, metrics, sheets); then Levi's look, the final ς (K582), stage 7's live dates, K557, K569
  - brief: `docs/design/K115_stage9.md`
- **K156** · The round phone pass, `scripts/phone_pass.ps1` (K152 (1),
  from K81's gate kit): two builds run interleaved through a frame bench
  and a JSON looks list into a summary and sheets. Stages 3a-3c merged
  (737ac58..9ab8a01); rounds 2026-10-14, 14b and 14c are done (14c
  merged 772e48a..e1c2a80).
  - owner: nobody since 2026-11-11 15:21 (merged; agent `a785e71cf6c686198` of claude session 09c7a672-a414-402a-97da-b3176839a2e5)
  - branch: mainline; last commit: `cbc32d02`
  - evidence: `.claude/probes/rounds/2026-11-11/`
  - next: rerun round 2026-11-11 (steps 1-7) when Levi leaves the phone unlocked on its charger with the launcher in front; step 3 first ports k1240s4b_bench.mjs to the pass tab as k1310_phone_bench.mjs, and adds rp=outline ob=0 vs the default (ob on since K1247 s25, e69fa795); also run .claude/probes/K1247/k1247s30_engine.html there for the outline code's own phone/desktop CPU ratio (K1247 s30 plan)
  - brief: docs/design/K156.md (Round 2026-11-11)
  - env: the phone on its charger, reached over adb 5555 through Tailscale (`adb connect`; not the desktop's USB, Levi 2026-11-02); the pass builds and serves both builds itself (ports 5480-5489); nobody else uses the phone during the pass (K234)
- **K268** · Shaped crossing gaps under thread reveal (K76; Levi, 2026-10-14):
  no gap until the over thread is seen, a dynamic gap for a stub's overlap and
  dead ends. Stages 1-2 merged (stage 2: 2fb3362..0fd6282; MAX fixed, joints fade).
  - owner: nobody since 2026-11-10 05:01 (far-flag fix merged; waits on K156's phone window)
  - branch: mainline; last commit: `0c1fc78e`
  - evidence: .claude/probes/K268/proof/ (run_census.ps1, census3a.mjs, far_scan.mjs, lock_take.ps1); test/render/paint_explore.test.ts; outputs untracked in proof/out/
  - next: Phone census passed 31/31 (K156 round 2026-11-10d rerun, 08b65e81): PROOF rows pass (fade and beacon ghosts 0, under-cuts 0), far_scan 0 visible far-branch pixels. Left: read in census3a.mjs which beacon figure the gate means (its before field still reads 449 ghosts, the final row 0), then close; PROOF coverage of a visible far branch is K1272
  - brief: docs/design/K268.md (Far-flag fix handoff)
- **K459** · A pluck at a stub stops short of its end: Levi wants the vibration on the whole solid
  stub, its rounded cap included (2026-10-15 13:39, `?2gozcj.MgaM`, `.claude/probes/K397/levi_1339.png`).
  With K397's truncated dots and Levi's rule that a pluck sound shows the pluck effect (`docs/design/K459.md`).
  - owner: nobody since 2026-10-15 16:30 (merged; agent `a21ef2f5cb56d9def` of claude session 05e60da0)
  - branch: mainline; last commit: `8ea62ef`
  - evidence: `.claude/probes/K459/`
  - next: item 1 CLOSED 2026-10-21 (hypothesis (iii) rejected, 0-px slot-reject diff; no truncation reproduced at 20 moves - see the Handoff's Open list) and item 3's silence landed in 9a32835b. Left: the free cap's checks (K477: base collapse, tip AA, pinned cap) and the phone free-end look, both Wave 5/eye work
  - brief: `docs/design/K459.md`
- **K580** · The a's J join, Levi's call (2026-10-20): tangent, its shared stretch a TAPERED spur that
  leaves the junction as wide as both merging strokes and narrows to normal where they turn collinear.
  Open calls: K606; the paint stage is K620. `docs/design/K580.md`; stage 9's handoff `docs/design/K115_stage9.md`.
  - owner: nobody since 2026-10-21 00:58 (merged; agent `a01b18429832678fd` of claude session 91b19e11-7759-4638-ba60-4705b011b94f)
  - branch: mainline; last commit: `c9fb508`
  - evidence: `.claude/probes/K580/s5/`
  - next: Levi calls K718 and K606, then a stage for the chosen fixes; K643 lint upkeep; a phone glyph look
  - brief: `docs/design/K580_s5.md`
- **K138** · K80 section 4's M mechanisms (Levi 10-13, `docs/design/levi_notes_2026-10-13.md`),
  after K137: 4.1, 4.2, 4.4 (then 4.5), 4.6 (simulate first), 4.11, 4.12, 4.18-4.20, 4.23, 4.24,
  4.27, 4.31; 4.1, 4.2, 4.4, 4.11, 4.24, 4.31 change generation. M-L, L: K141. Plan it after K137 s2.
  - owner: nobody since 2026-10-21 10:36 (agent ac3462d3821227d69 of claude session 91b19e11-7759-4638-ba60-4705b011b94f; paused at the end of slice 2 per Levi)
  - branch: mainline; last commit: `436286de`
  - evidence: `.claude/probes/K138/s4/` (census/, page/ with locks_page.mjs and out/, the test and build logs)
  - next: locks vs the minotaur/fire once rules leave classic (slices 3 shortcut + 4 colors done 2026-10-21, Handoffs in docs/design/K138_s4.md)
  - brief: `docs/design/K138_s4.md` (Relaunch 3 Handoff and its Remainder)
  - env: vite with `.claude/probes/K138/s4/vite.private-cache.config.ts` on port 5402
- **K1220** · Text forks: a disc with a round edge inside, steps where the arms' straight cuts meet it
  (22N, 655eb6a9): glyph arms under 0.15 world get no field record, so a host-axis disc draws the fork.
  S2 runs on master's fused junctions (`docs/design/K1220_s2_text_forks.md`); S1's WIP 25a5c501 is a lead; notes.
  - owner: nobody since 2026-11-06 17:25: S6 (muse session 01a1b31a-c83b-7ef1-b907-ce34d877ca3d, Paseo c1a4b659) hit its cap unpushed; paused for K1240 S2's verdict and Levi's call on the seam lanes
  - branch: worktree .claude/worktrees/muse-k1220-s6 kept, detached at 73ecbeb6 with S6's fix uncommitted (copy: .claude/probes/K1220/s6/fix.patch); S5's worktree removed (its change is s5/s5_src.patch); last commit: `a5f8192a`
  - evidence: .claude/probes/K1220/s6/ (tracked tools; untracked fix.patch, out/sheets rebuilt from the final shots, statemask.txt). S6's Handoff and Claude's view end docs/design/K1220_s6_fan_footprint.md: the teeth are gone and the fans stay in pluck and flow, but dark seams show at the cut edges and the fill east of the stem is paler than the stem. S4 (291780c5 + 331f425d) stays on master
  - next: When K1240 S2 reports and Levi decides: if the forks move onto the outline, close K1220 and fold its checks into K1240; if not, S6b from fix.patch (the fan paints the ribbons' rims and continues the stem's paint; Done 3's reshoot; then S6's Done 5). Then the 1 px jog in ia at xh 2 and the reveal's bare-ribbon moment (a at xh 3, 40%)
  - brief: `docs/design/K1220_s6_fan_footprint.md`
- **K1362** · Render split: per pixel on the GPU (form B's distance, from closed-form crossing and junction
  tables the CPU builds in under 1 ms) instead of the outline mesh built on the CPU each frame (65-117 ms on
  def). Reverses the 2026-11-09 call (K1040 dropped for K1240). The main speed route (Levi, 2026-11-12: very bullish
  on it); dropped only on a proof it cannot work (brief: "How the result is judged"). Analysis in docs/ledger_notes.md.
  - owner: nobody since 2026-11-14 18:37 PT (s15's depth classes lost on the Pixel: def +1.65, muse_hash +1.8, fat -1.25 ms at 822, p15b; GF_TIERS unchanged)
  - branch: mainline; last commit: `71bf979e`
  - evidence: .claude/probes/K1362/ (k1362s14_*, k1362s15_*), out/s14/, out/s15/
  - next: Paused behind K1369: in motion the Pixel is CPU-bound (the knot moves at gf's build rate, the GPU idles at 499-748 MHz). Revisit the pass after K1369 s2 lifts the build rate
  - brief: `docs/design/K1362_s15_program_shape.md`
- **K1369** · rp=gf: on the Pixel the physics runs at half its sim rate during a drag (sim/wall 0.29-0.32
  against 0.62-0.71 for today's look), on master and on K1362 c1 alike; not diagnosed. Record the CPU clocks
  beside the GPU clock through the kit's drag (docs/design/K1362_c1_cpu_off_main.md handoff).
  - owner: nobody since 2026-11-14 22:12 (merged; agent `a8a51a9e8bd8bb6e7` of claude session 01SUPGULDxvE5gKXozfaFaFG)
  - branch: mainline; last commit: `25a0ff19`
  - evidence: `.claude/probes/K1369/`
  - next: Stage 5 (not launched): cut the 16-28 ms build or split it across workers for 60/s (K1386); the channel through the reveal (K1390-K1392). Depth stays by gesture: K1383 s1 measured depth 1 outside the reveal at 19.5 builds/s vs 50-54
  - brief: `docs/design/K1369_s4_snapshot_channel.md`
- **K1389** · rp=gf ignores the thread look ('border' and the section colors): on b.FMKB4DIQ every today-vs-gf
  A/B compares outlines with filled threads, so the rows are not like for like (K1369 s3)
  - owner: nobody since 2026-11-15 08:42: s2 done on the desktop, the Pixel part waits for the phone's screen to be on (never wake it)
  - branch: mainline (s2 merged at 38b73e87); last commit: `38b73e87`
  - evidence: `.claude/probes/K1389/` (`k1389s2_desk.mjs`, `k1389s2_phone.ps1`, `out/crop_s2drag_r1.png`)
  - next: the Pixel run (`k1389s2_phone.ps1 -Shas 2b1cffe1,38b73e87`) when the phone's screen is on; then a look-form path (second target, composite) in the K1362 bench and its numbers, fill and border
  - brief: `docs/design/K1389_s2_colour_table.md` (handoff appended)
- **K1387** · rp=gf lean (K1369 s3): underWindows stay empty, so under rp=gf the maze's under-gap hiding stops
  for reveal sparks, telegraph rim ends, burn sparks, the yarn, underClipBand (fabric_maze_renderer.ts) and
  joinery.ts:1575; needed before rp=gf default-on (K1369_s3_lean_default.md handoff)
  - owner: nobody since 2026-11-15 09:06 (merged; agent `ac4acaf6a0d8a3088` of claude session 01SUPGULDxvE5gKXozfaFaFG)
  - branch: mainline; last commit: `e12eba40`
  - evidence: `.claude/probes/K1387/`
  - next: the Pixel ABBA (k1387_phone.ps1; base 2b1cffe1 against the s2 merge, rp=gf) when the phone's screen is on: main ms/frame, gf builds/s, the drag's sim/wall (s2 handoff, Next)
  - brief: `docs/design/K1387_s2_lazy_march.md` (s1: `K1387_s1_lean_consumers.md`)
- **K1451** · gfh=1 after K1449: default fadeLength reads 368 finds (target 250): 246 are crossing-tie
  wedges/dashes the flag-off renderer has too, 122 the fade's outline taper where a diving arm leaves its
  junction (a look, K1444); fadeLength under about 0.066 (0.1 win) draws one hard cut, a dead zone at the
  slider's bottom; the bench never settled (two more rounds of k1449_bench.ps1 alone). Handoff K1449 in
  docs/design/K1449_home_leftovers.md, sheets .claude/probes/K1449/out/ (worktree agent-a02a2023ec92cd84f)
  - owner: nobody since 2026-11-17 18:39 (merged; agent `aa84d5035d75f3084` of claude session 09c7a672-a414-402a-97da-b3176839a2e5)
  - branch: mainline; last commit: `7c739b42`
  - evidence: .claude/probes/K1451/ (k1451_26e_*.ts, out_26e_*; handoff 26E in docs/design/K1464_muse_batch26.md)
  - next: FIRST: K1482 stage 4 found the page never built with home (gfh=1 only set homeOn at upload), so stage 3/4's pin clip (1329b88d, 97d33ae9: spots 5 and 7) was verified in Node only and has not drawn on screen, and Muse 26E's home-on build time (190.6 against 162.4 ms over 12 scenes, +17%) measured a path the page does not run. K1482 stage 5 turned the home build on at gfh=1 (3b2bde03, on its branch): spots 5 and 7 are fixed on screen, page tablesMs 15.9 against 19.9 ms median (one load each, spread as large); stage 6 lands it once x154's ragged cut is fixed; then re-measure the page's build time and decide whether 2 ms a scene matters (the next lever is fewer pins, not a faster pin)
  - brief: `docs/design/K1451_s4_spots_5_7.md`
- **K1436** · rp=gf bar test v2: K1433's reference-free test (.claude/probes/K1433/k1433_scan.ts) misses ink
  dips shallower than about 0.4 (the d547dab6 def notches) and its plain class is 0 of 9 real; add a
  band-profile check along each exposed edge and a crossing exemption, then replace the form-B census bars
  with it (Handoff K1433)
  - owner: nobody since 2026-11-17 21:13 (stage 3 stopped at its 2 h cap, 2026-11-17 21:08: table and work list done, precision 75%, bar control passed once; agent `a383f38542edaf5e1` of claude session 09c7a672-a414-402a-97da-b3176839a2e5)
  - branch: mainline; last commit: `573dc5bf`
  - evidence: .claude/probes/K1436/out/s3/ (table.md: screen finds 62 at gfh=1, 77 at gfh=0, the same finds both ways; worklist_named.tsv; sheets/), out/bar/self1/bar.txt (control PASS once)
  - next: stage 4 from Handoff K1436 s3: raise the screen scan's precision from 75% to the 85% bar (a minimum find area for the 4-5 px cuts at crossings, drop cuts that differ from today only in stroke style, tighten vdip:plain at crossings (0 of 2 real), V-shaped junction ends read as rstray:tie) and re-sample 40; make STRICT=1 the bar's default and fail a pair whose physics hashes differ; run the known-FAIL pair (17053a36 against a3a9a6b4) and a second control; capture g41_def_tw64 at gfh=1 alone; item 3 (K1460's link on c5fc87d1, --disable-gpu-watchdog and a warm pass first, and on master) on a quiet machine; residuals: vdip:ramp near white, a spots mode for def's seam notches
  - brief: `docs/design/K1436_s3_screen_bar.md`
- **K1472** · rp=gf on Levi's own link (`?3.FGH1HtvQeDjm6e4BII&rp=gf&gfh=1`: the trace/burn reveal plays,
  unlike every checked link). Live fc520c2d: no blink, but gf needs two programs before it composes (cold
  151-282 s under load), shows only fragments meanwhile and stray dashes and outlines after; today's reveal
  also barely moves in the probe (page or probe not yet told apart)
  - owner: nobody since 2026-11-18 00:37 (2026-11-18 00:22: stage 3 merged; the reveal work waits behind K1456 unless Levi says otherwise; agent `af888a799cf269dde` of claude session 09c7a672-a414-402a-97da-b3176839a2e5)
  - branch: mainline; last commit: `b42aa13f`
  - evidence: .claude/probes/K1472/out/s3/ (pin2 sheets, spots_counts.txt, xpoff/)
  - next: paused after stage 3 (the coordinator's plan of 2026-11-17 23:40, Levi may overrule: the reveal's differences wait behind the first visit's wait, K1456). Landed: gf never takes over in the middle of a reveal (takeover jump warm 38-49k px -> 0.6-10k; 0 px at rest against master). Still open: differences 1, 2, 4, 5 against today's reveal (all 13 spots same as master), the 01c72dfc (lkJCut) verdict, the ?b.FMKB4DIQ sheets, hold.mjs 60/60. To resume: shoot today's renderer at f4 with the burn effect off; if the strands join, compare gf's burn term (gf_look.ts ~1032) with paint_glsl.ts; then a live check of Levi's link on visits 1 and 2 (liveshots.mjs)
  - brief: `docs/design/K1472_s3_reveal_parity.md`
- **K1482** · rp=gf's border look on Levi's own link at rest (3.FGH1HtvQeDjm6e4BII, gfh=1), junction by
  junction against his approved look: sweep every junction and under-tail end at 4x, class each fault (break,
  stub, wedge, tick, notch, sliver, dot, stray dash), fix the largest classes. Stage 1 (merged e063ee09, no source change): 327 sites, 242 clean, sliver 33,
  wedge 19, notch 11, dot 7, tick 5, dash 4, break 3, stub 3; the sliver class (and 9 wedges) is an open
  end's round cap drawn across the neighbour it should pass under (the end piece takes its junction group's
  flat depth key); a 2x2 opening of the border alpha was tried and reverted (cut 1-px strokes at 14 sites).
  Stage 2 (merged 16e0c573, fix 0a84d3d1: such an end sinks one pass): 54 of 327 faulted (sliver 14, wedge 11,
  notch 9, dot 6, tick 5, dash 4, stub 3, break 2); it left one hard dark block in the fill look at census
  `ring` (1.77, 15.26).
  Stage 3 (merged 3b524da2, fix 059b5a04: the sink tapers over the tail's last half width, so no key step at the
  tip): 46 of 327 (wedge 11, notch 9, sliver 7, dot 6, tick 5, dash 3, stub 3, break 2); ring's block and the
  hairlines at j77/t64e, j102/t62e, t30e gone; the K1436 bar's one new find (def 23.55, 13.09, 3 px) is K1485's
  look. The wedges and four slivers are two outlines converging at a sharp V (K1490, card sent).
  Stage 4 (merged 9f2c226f, no source change, sweep still 46): on the page gfh=1 builds its tables with home off
  (`buildTables(scene, { aa })` in gf_app.ts, gf_worker.ts, gf_build.ts; gf_pass.ts only sets homeOn at upload), so
  K1451 s3/s4's pin clip has never drawn on screen; the notches are a crossing pin cutting a T's through arm to
  Lcut ~0, the corner solve rejecting the pair and home still joining the arm (longer corner arms, KEXT 1.5,
  round j14 j47 t58e and the sharp-V sites in the mirror: waits on K1490 and home-keyed corners); the dots,
  ticks and dashes sit where the look's crossing gap cuts an under thread's border, which eval.ts does not
  model (screen lacks mirror ink at 187 of 327 sites). The page-exact mirror is HOME1=2 in
  .claude/probes/K1482/scene_tables.ts; notes .claude/probes/K1482/s4/notes.md.
  Stage 5 (probes and handoff on master d39e363f; its src 3b2bde03 held on branch
  `worktree-agent-a5dca968eeb3d79f3`): the page builds with home at gfh=1 (tables equal Node's home build in all
  58 arrays; 0 px without gfh=1); link A 45 (t18e's stub gone), spots 5 and 7 fixed on screen; not landed: the
  STRICT bar fails on g41_user_tw64 x154 (the cut's fill edge turns ragged, 59 px) and j25, and three tails
  (t18e, t50s, muse_hash j49) join as a T or Y (K1485's question). The look's gap is NOT what leaves the dots,
  ticks and dashes (gap terms off: 0-2 px), and with home tables the mirror equals the screen there (stage 4's
  claim came from home-off tables); j58/t23s is chain 43's side stroke inside chain 23 at a T with no corner.
  Delete the local probe branch `k1482-gwoff` once its evidence is no longer needed. Levi 2026-11-17: "I still see
  plenty of border artifacts". The stub past a crossing is K1477 (Muse 26H). Stage 6 (2026-11-18, stopped at its time limit, nothing
  landable): the home build is PARKED on branch `worktree-agent-ad03e8b65a2afa540`, last commit 67d8d743 (bc1b986f
  the build, 8822c9b9 a candidate GF_REACH_K 1.15 -> 1.0; handoff in that branch's docs/design/K1482_s6_borders.md,
  sheets .claude/probes/K1482/out/s6/). x154's ragged edge is the look's crossing gap shaving chain 23 where home
  widens chain 30's pin key window (0.81 against 0.658) past the overlap's end; the candidate cuts it from 59 to
  6 px (teeth remain), j25's step and muse_hash j49's joined tail stay, and on link A home changes 206 small
  areas (some worse: a Y turned T at 22.2:34.84, a wedge lost at 30.65:19.82; some cleaner). To resume it: clamp
  the key window to the overlap's end, key windows at a thread's end for j49, then the STRICT bar and the sweep.
  Stage 7 works on master's tables instead (the fragments: the j58/t23s T triangle, then dots, ticks, dashes,
  stubs, breaks)
  - owner: claude session 09c7a672-a414-402a-97da-b3176839a2e5; stage 43 (a tight bend drawn round in the mirror, pictures only; K1559's second and last try): nobody since 2026-11-21 01:15, stopped at its own stop line (no visibly rounder step within the bar; started 00:32); stage 42 (t4s's inside corner, K1555): nobody since 2026-11-21 00:23, stopped at its cost line without a candidate; stage 41 (the corners Levi named, the first try): nobody since 2026-11-21 00:00, ended without a candidate (K1559); stage 40 (the ball, its second and last try): nobody since 2026-11-20 22:48, finished with candidate `4925aa786` (K1572); stage 39 (checks, no source change): nobody since 2026-11-20 20:55, stopped at its 1 h cap; stage 37: nobody since 19:28, its candidate not to land as built (K1572); stage 38: nobody since 19:35, its candidate waiting on Levi (K1560); stage 35: superseded by stage 38; stage 36: a classing, merged
  - branch: mainline; stages 42 and 43 on worktree-agent-aaaeec79b5cca150f (.claude/worktrees/agent-aaaeec79b5cca150f), started from `fefdcdb1f`: stage 42's last commit `77ac869d6` (tools and handoff, no src), stage 43's last commit `2e901a750` (its mirror-only change to eval.ts and tables.ts sits behind GF_BEND, off by default, and never lands), no old history, not pushed; stage 41 on worktree-agent-ae50be733665178ff (.claude/worktrees/agent-ae50be733665178ff), started from `ef6dacb53`: its last commit `402821c54`, its rule's code `deb148a96` (never to land), no old history, not pushed; stage 40 on worktree-agent-ac98db1b4872d612b (.claude/worktrees/agent-ac98db1b4872d612b; it merges stage 39's branch, which holds stage 37's): candidate `4925aa786`, its last commit `7374bd8f1`, no old history, not pushed; stage 39 on worktree-agent-ad0904a323c8cdfe0 (.claude/worktrees/agent-ad0904a323c8cdfe0), its last commit `5b915117e`, no src or test change against `6254a1006`; stage 37 on worktree-agent-a014587de769261dc (.claude/worktrees/agent-a014587de769261dc): candidate src `df2e1c8bb`, pins `fa3e90967`, its last commit `6254a1006`; stage 38 on worktree-agent-a796b4f93cdebf0b2 (.claude/worktrees/agent-a796b4f93cdebf0b2; it holds a merge of stage 35's branch, so it lands only by cherry-pick or squash): candidate src `e569ccb47`, its last commit `6526a370b`; stage 35 on worktree-agent-a36a75a8057e449f5 and stage 36's worktree .claude/worktrees/agent-a02a2591885b583a9 kept; last commit: 4a3311383 (master: stage 43's tools and handoff); stages 42 and 43's branch 2e901a750; stage 41's branch 402821c54; the ball candidate 4925aa786 on its branch (7374bd8f1)
  - evidence: stage 39: tools .claude/probes/K1482/s39 (tracked on its branch), outputs .claude/probes/K1482/out/s39 (untracked, in its worktree: places.txt, mazes.txt, 17 sheets, guards/summary.txt); stage 40: tools .claude/probes/K1482/s40 (on master since `ef6dacb53`, with s37 and s39), outputs .claude/probes/K1482/out/s40 in its worktree (places.txt, mazes.txt, 4 sheets, raw/ with the m and c captures of A_b, A_a and A_4, census/, guards/); stage 43: tools .claude/probes/K1482/s43 (on master since `4a3311383`; they need the branch's mirror change), outputs .claude/probes/K1482/out/s43 in the stage 42 worktree (sheets/ t81s and t4s in stage 39's layout, pic/ zoom strips, cnt/ counts per A maze); stage 42: tools .claude/probes/K1482/s42 (on master since `edd3f7b2f`), outputs .claude/probes/K1482/out/s42 in its worktree (start/ link A's start frames and t4s crops, mir/t4s_win.png, bend/ a list per A maze, scenes/); stage 41: tools .claude/probes/K1482/s41 (on master since `fefdcdb1f`), outputs .claude/probes/K1482/out/s41 in its worktree (census/ per A maze, diff_raw/diffseq_A_3.txt, sheets/ of t81s, t84e and t2s); stage 37: tools .claude/probes/K1482/s37 (tracked on its branch), outputs out/s37 in its worktree (pics, diff_raw, census, guards/summary.txt, barmirror/bar.txt); stage 38: s38 and out/s38 (pics, sisgpu, diff/diffseq.txt, guards) in its worktree; stage 36: out/s36 in its worktree; the page pictures' cut scripts are not kept (re-cut from the stages' sheets: rows 2, 4 and 3 of each 1616x3320 sheet); earlier stages: their handoffs in docs/design/K1482_s*.md, and K1571 for the worktrees the disk cleanup kept
  - next: MUSE RUN 27Z4 ENDED 2026-11-21 14:17, NOTHING LANDED (06dafebf4: probes and its handoff only; Handoff 27Z4 in docs/design/K1531_muse_batch27.md): a tight-turn gate (R/h at most 0.20 and the end arm turning at least 65 degrees within 2h) fires at A_4 t32s and A_5 t30e only, with margin; A_8 t31s is not separable from the eight clean places on any measure tried, so no narrowing exists and the candidate 4925aa786 stays unlanded. K1572 WAITS ON LEVI AGAIN since 14:40 (page card ball-next): ball try = a third stage, Claude, aimed at A_8 t31s only (the ball gone with the two border tips level, no cut), then the gate for the two tight turns and all 17 places shown before landing; ball keep = close K1572 with today's look. No third stage without his word. Muse run 27Z5 (K1582) runs. EARLIER TEXT, superseded where it differs: NO CLAUDE STAGE RUNS. MUSE RUN 27Z4 RUNNING since 2026-11-21 13:43 (K1572, the ball per Levi's answer; the chain before it ended 12:51: run 27Z moved buildKeys into the build worker, K1375; run 27Z2 measured the vertex cap at under 3 percent, K1426 closed with no cut; run 27Z3 found a cold visit inside the bar, K1384 closed; run 27Y mended the all-maze tool: 47 of ball40's 64 places were view landings and 17 are real; run 27X found pulses and telegraph drawing under rp=gf on master with no source change, run 27P counted the corners again and names no new place, run 27U left the fade dot rule unchanged, run 27T fixed K1575, run 27S did not land the narrowed nub fix), and TWO LOOK ANSWERS FROM LEVI (he answered gaps keep on 2026-11-21: the live nub fix dcd8e81e6 stays, K1566 closed, no run 27W): the ball (K1572: ANSWERED 2026-11-21, neither keep nor take as built; his words are in Run Z4's brief: the tight-turn ends A_4 t32s and A_5 t30e should keep a rounding that reads as a ball, the cut at A_8 t31s is not acceptable, most of the later balls should not be drawn; Muse run 27Z4 builds the candidate with those three places kept as today); t81s is ANSWERED too (2026-11-21: keep, K1560 closed, no third try). The all-maze look at the ball candidate `4925aa786` is done (2026-11-21 03:05; K1572 holds every place: 8 clean, a bitten ball on A_4, a ragged corner on A_8, a ball that only shrinks on A_5, 53 with no visible difference), so by the all-maze rule it is not as built and Claude's pick is keep; stage 40 was the second and last try, no third ball stage unless Levi names it. On ball keep or ball no: close K1572 with the look kept. On ball take: first the K1436 bar (new 0, grown 0), guards panelopen, dragcheck_b and dragcheck, fill and gfk=0 on the sister mazes (K1573), then a squash of the branch's src onto master, guards on the merge and the deploy check. On ball more: one stage as he names it, aimed at A_4 t32s (937,1627), A_8 t31s (1149,1576) and A_5 t30e (1233,254), its candidate through `.claude/probes/K1578/allmaze.ps1` and the coordinator's own look (`look_sheets.py`) before any card. Stage 43 ended 2026-11-21 01:15 at its own stop line: no rule rounds t81s's step corner visibly within the bar, so K1559 is closed with the look kept; stage 42 (ended 00:23) had dropped K1555. Both corners Levi named are done with unless he names a new try. The one offer left is K1580 (t4s's wedge end rounder by a maze-wide outer round; keeping is the default, no stage unless Levi says t4s round). No new rule stage for a kind of place Levi has not named. K1560 (t81s): on t81s keep, close it; on t81s take, K1574's checks on `e569ccb47` first, landing by cherry-pick or squash; no third t81s stage unless Levi names it. If two candidates land, guards and the bar re-run on the two together. At run 27S's end: read its handoff against primary records, view its crops, check the deploy. Before any launch `claude -p /usage` (2026-11-21 03:11: week 90%; stop line 100% until Nov 23, then 92%); the watcher runs while an agent runs
  - brief: stage 43: `docs/design/K1482_s43_bend_pictures.md` with its handoff, on master since `4a3311383`; stage 42: `docs/design/K1482_s42_t4s_corner.md` with its handoff, on master since `edd3f7b2f`; stage 41: `docs/design/K1482_s41_step_corners.md` with its handoff, on master since `fefdcdb1f`; the ball: `docs/design/K1482_s40_ball_narrow.md`, `docs/design/K1482_s39_ball_checks.md` and `docs/design/K1482_s37_tangent_ball.md`, each with its handoff, on master since `ef6dacb53`; stage 38's handoff on its branch only: `docs/design/K1482_s38_t81s_more.md`; stage 36's classing: `docs/design/K1482_s36_wedge_class.md`; stage 35: `docs/design/K1482_s35_t81s_under_pass.md` on its branch only
- **K1456** · cut rp=gf's cold first load (K1452: 105 s main-thread block, six 40-63k-char programs at 4-19 s
  each): KHR_parallel_shader_compile with today's renderer on screen until gf is ready, compile only the first
  frame's program, then smaller programs (.claude/probes/K1450/cold.mjs, Handoff K1450)
  Stage 2 (merged 0fc195b8): one program gates the first composite, the look's full program (78.7k
  characters), linked by the worker in 40-96 s; the first composite came 55-106 s after the load (under load).
  Nearly all of it is the corner code of layers() (143 s whole, 18 s with layers() stubbed), so a smaller first
  program does not help; the worker also starts 8-10 s after the load and links one program at a time
  (Handoff K1456 s2 in docs/design/K1456_s2_first_visit.md)
  Stage 3 (probes and handoff on master, src held on the branch): cold, interleaved, under load, stage 2's merge
  made no measurable change (0fc195b8 median 80.9 s, its parent 84.1 s). Starting the compile in the loading
  phase (955de39d: the worker gets its sources 0.8 s after the load, not 8-13 s) did not bring the first
  composite sooner (early 77-93 s, master 74-132 s); a second worker for the gating program was slower. What
  bounds the wait is that one program's own FXC compile, 56-123 s under load (Handoff K1456 s3)
  - owner: nobody since 2026-12-11 15:00: S33 done, the WebGPU port is Levi's call (K1805)
  - branch: k1456-s33 off k1456-s32 (holds S29-S33), worktree .claude/worktrees/k1456-s29; last commit: 92e3e7d5e (S33 Handoff, no src change)
  - evidence: .claude/probes/K1456/s29..s33/ on the branch
  - next: Levi: port to WebGPU or not (K1805); land S29-S31 or not (K1801)
  - brief: `docs/design/K1456_s33_brief.md`
- **K1525** · rp=gf fill look where a thread dives under a junction, against today's on link A (`&tlk=fill`):
  at fl 0 a dark block, gap lines that loop on around the thread and small triangles where today's draws one
  thin line; at fl 0.5 and 1.2 straight hard edges across the ramp (.claude/probes/K1495/out/sheet_dives.png,
  four dives, 2026-11-18). Filed as K1500 on 2026-11-18 and overwritten by 26K's close; re-filed 2026-11-19.
  Stage 1 (2026-11-19, no src change): the four dives are the FIELD's, not the look's: where gf is dark and
  today's draws ink the raw coverage is 0 and the px carry no label (d1 336 px, d2 45, d3 30; the nearest piece
  sits 1.02-1.44 h away; d4 129 px at coverage 0..1, part cut by a gap). lkGap from the over chain only and
  skipping lkFringe both moved nothing. K1419 and K1463 went back to their own items
  - owner: nobody since 2026-11-19 12:49 (agent `a63f2fb4fcbd5d82d` of claude session 09c7a672-a414-402a-97da-b3176839a2e5 (opus, started 2026-11-19 10:57, 2 h cap ~12:57); stage 1 stopped 2026-11-19 12:46 with no src change: the dives are the field's, which K1482's stage holds)
  - branch: `worktree-agent-a63f2fb4fcbd5d82d`, worktree `.claude/worktrees/agent-a63f2fb4fcbd5d82d` (kept; its node_modules junction needs .Delete() before the worktree is removed); last commit: `f202e73d9`
  - evidence: .claude/probes/K1525/s1 (tools, notes.md, run_checks.ps1, k1419_attempts_dbg.patch: on master); outputs untracked in the agent's worktree under .claude/probes/K1525/out/s1 (sheets_final/dives_tip2.png: d1-d4 at fl 0, 0.14, 0.5, 1.2, today's | master gf | attempt) and .claude/probes/K1436/out/bar/k1525s1/bar.txt
  - next: a field stage, once K1482's corner stage has stopped (one agent in tables.ts / eval.ts / gf_glsl.ts): make coverage reach the px beside a dive where today's draws ink (d1 1968,432; d2 2224,976; d3 1904,1136; d4 1248,1104 in link A's fill capture; counts in the class table of the handoff), then re-shoot the four dives at the four fades against today's. The look side is ruled out
  - brief: `docs/design/K1525_s1_fill_dives.md`
- **K1531** · Muse batch 27 (captures and guards that can be trusted): 27A K1530 two redraws of one frozen
  state agree, 27B K1529 every load lands on one view, 27D K1479 one physics state per census scene, 27C K1494
  the fade guard's verdict. Probe runs first; hands off tables.ts, eval.ts, gf_keys.ts, gf_glsl.ts,
  gf_look.ts, gf_pass.ts (K1482's agent)
  - owner: muse session, the K1053 chain (.claude/probes/K1053/chain.log names each run's agent); coordinating claude session 01SUPGULDxvE5gKXozfaFaFG
  - branch: mainline; last commit: `3285f10e4`
  - evidence: .claude/probes/K1053/chain.log, done.txt
  - next: NO MUSE RUN: 27Z6 ended 2026-11-21 19:28 (clean, see K1572), queue empty, its agent archived. BEFORE THIS: RUNNING: 27Z6 (K1572, probes only: stage 41s build N vs master on all 21 mazes) since 2026-11-21 17:27; at its end: its table checked, sheets of changed places outside the 17 viewed, its agent archived. NO MUSE RUN: the chain ended 2026-11-21 16:38 with its queue empty (27Z5 done, K1582; its agent 4c2d1228 archived). Next Muse work: the all-maze confirmation of K1572 stage 41 if it reports a build. EARLIER TEXT, superseded where it differs: RUNNING: 27Z5 (K1582) since 2026-11-21 14:32; at its end its sheets in .claude/probes/K1582/out/27Z5/ viewed and shown to Levi, its idle agent archived. MUSE RUN 27Z4 ENDED 2026-11-21 14:17, NOTHING LANDED (06dafebf4: probes and its handoff only; Handoff 27Z4 in docs/design/K1531_muse_batch27.md): a tight-turn gate (R/h at most 0.20 and the end arm turning at least 65 degrees within 2h) fires at A_4 t32s and A_5 t30e only, with margin; A_8 t31s is not separable from the eight clean places on any measure tried, so no narrowing exists and the candidate 4925aa786 stays unlanded. K1572 WAITS ON LEVI AGAIN since 14:40 (page card ball-next): ball try = a third stage, Claude, aimed at A_8 t31s only (the ball gone with the two border tips level, no cut), then the gate for the two tight turns and all 17 places shown before landing; ball keep = close K1572 with today's look. No third stage without his word. The 27Z4 agent (78a1742f) is idle: archive it. EARLIER TEXT, superseded where it differs: RUNNING: 27Z4 (K1572: the ball candidate 4925aa786 narrowed to Levi's answer of 2026-11-21, brief Run Z4 at the end of the brief doc; it lands only if its pixel equalities hold: the eight clean places as the candidate, A_4 t32s, A_8 t31s and A_5 t30e as master) since 2026-11-21 13:43 under a new chain (start.ps1). QUEUED behind it: 27Z5 (K1582, probes only: K1444's two spots recaptured on today's master and the commit that closed the tail ends named; at its end its sheets in .claude/probes/K1582/out/27Z5/ viewed and shown to Levi). At 27Z4's end: its handoff against the records, its 17 sheets in .claude/probes/K1572/out/27Z4/ viewed, the sheets shown to Levi, K1572 filed, its idle agent archived. Before it: the chain started 03:39 ended by itself at 2026-11-21 12:51 with its queue empty (no chain process). Its last three runs passed their gates and closed their items: 27Z (K1375, `a3a4831ef`: buildKeys in the gf build worker, same picture, the upload's main-thread pack p95 1.4/1.3 to 0.8/0.8 ms on the desktop; deploy of a3a4831ef green, seen by the coordinator), 27Z2 (K1426, `5e79cb1c2`, probes only: the vertex cap costs 2.5 to 2.7% of GPU net p50 on today's shader, under the 5% bar, no cut), 27Z3 (K1384, `3285f10e4`, probes only: a cold rp=gf visit's longest task or frame gap exceeds its control's by at most 222 ms, under the 250 ms bar, no source change). The coordinator read the three handoffs and the deploy list; it did not re-run their measurements. Their Paseo agents are archived. NEXT: brief more bounded numeric fix runs (candidates: K1359, K611, K890, K579 with K1088; fresh tags, a section each at the end of the brief doc in Run Z's form, a queue line each), then `pwsh -NoProfile -File .claude/probes/K1053/start.ps1` in the main checkout; `claude -p /usage` first (the week stood at 95% at 12:59, line 100% until Nov 23 10:59). Tag 27W stays unused (Levi answered gaps keep on 2026-11-21: K1566 closed, the live fix stays). K1565 (the corner loops' cold compile) stays unqueued until the ball's candidate is decided (K1572): both edit the same loops. The page: https://claude.ai/artifact/Fo13KFD87NVDUKpuNc35cw
  - brief: `docs/design/K1531_muse_batch27.md`
- **K1582** · rp=gf outlines, K1444's two spots (muse_hash 5.88,8.50; g41_user_tw64 17.80,9.55; picture
  .claude/probes/K1485/out/o_spots.png): Levi 2026-11-21: the first two columns (Nov 18 master, the parked
  home build) read better than the third (Nov 19 master), where the gap for the under thread of a crossing is
  lost (the open outline ends are joined by a cap); the first two have wedge and notch artifacts. Named by
  Levi. Muse run 27Z5 (brief Run Z5 in docs/design/K1531_muse_batch27.md) recaptures both spots on today's
  master and names the commit that closed the ends; then fresh pictures to Levi and a fix try at these two
  spots only (a look: a Claude stage, the two-stage stop applies). K1444 stays open until then
  - owner: nobody since 2026-11-21 16:38: Muse run 27Z5 ended; the fix stage waits for the ball agent (same files)
  - branch: mainline; last commit: `085085336`
  - evidence: .claude/probes/K1492/handoffs/27Z5_DONE.md (the run wrote its handoff there, not in the brief), .claude/probes/K1582/ (tools; out/27Z5/ sheets untracked)
  - next: Run 27Z5 found no single commit: the ends close in three steps (K1492 fade 3d7acffe4, stage 8 363b69487 at g41, stage 18 cf38cf6bb completes the Nov 19 picture; today equals d136ec526 on); todays sheets viewed by Claude 2026-11-21: both spots still show the joined ends, shown to Levi on the page (section parked). NEXT: after K1572 stage 41 reports (same files, one agent per area) and if the week allows, a Claude stage at these two spots only: the under thread keeps its gap, without Nov 18s wedges and notches; brief it under docs/design; two-stage stop applies.
- **K1584** · rp=gf: crossing gaps are missing at a very high rate all over the maze (Levi, Nov 23, review
  tile A_3 b1). Muse run 27Z8 counts no-gap crossing sides on all 21 mazes and bisects Nov 17 to 22 for the
  commits that lost them (27Z5 named 3d7acffe4, 363b69487, cf38cf6bb at two spots; K1582 is likely the same
  fault). Then one Claude fix stage for the class, checked by the census
  - owner: nobody since 2026-11-25 18:40: stages 1 to 12 landed, gap polish stopped (Levi: Proceed on the gf default gate, K1615)
  - branch: mainline; last commit: `3d516f1ce`
  - evidence: .claude/probes/K1584/s11/ (tools tracked; outputs in worktree .claude/worktrees/k1584-s11)
  - next: none unless Levi names a place; open leftovers are K1614, K1613, K1604 and the part-gap residual
  - brief: docs/design/K1584_s12_brief.md, docs/design/K1604_s1_brief.md
- **K1620** · Temporary panel checkbox 'New renderer' that reloads with or without rp=gf&gfh=1 (Levi,
  2026-11-25); remove it at the rp=gf flip
  - owner: nobody, since 2026-11-25: landed, waits for the flip
  - branch: mainline; last commit: this commit
  - evidence: src/ui/renderer_toggle.ts, test/ui/renderer_toggle.test.ts
  - next: at the rp=gf flip (gate 9) delete renderer_toggle.ts, its test and the row in tweakpane_panel.ts (the row's key is a variable so param_tags.test.ts skips it)
- **K1643** · Perf pass (Levi 2026-11-30: 'if you finish with budget left, proceed to identifying and trying
  to improve perf. Do take the time for a proper analysis and plan of approach'): after the night's
  junction/outline queue. First a measured analysis (where the frame goes under rp=gf at rest, mid-drag, first
  load, on desktop and from the phone records; K1456, K1468, K1634, K1633's numbers) and a written plan in
  docs/design/, then fixes in the plan's order
  - owner: nobody since 2026-12-02 09:45: K1680 landed, levers 4 and 5 wait on Levi
  - branch: mainline (stage 13 182a1a6a4, stage 14 ab1e42965; worktrees k1643-s12, -s13, -s14 kept); last commit: `ab1e42965`
  - evidence: docs/design/K1643_perf_plan.md section 'Re-measure, 2026-12-01', .claude/probes/K1643s12/, K1643s13/, K1643s14/
  - next: levers 4 and 5 wait on Levi's picks (decision page of 2026-12-02); exact follow-ups K1681, K1683; note: the L crossing difference recorded at stage 14 was frozen reveal smoke (K1682), not s14
  - brief: `docs/design/K1643_perf_plan.md`
- **K1697** · Diagnosis day 2026-12-06 (Levi: 'really put some effort into diagnosing the high-level issues
  around any of our largest remaining issues'): five diagnosis-only lanes, no src lands: parity (gf vs
  default, K1615), coldload (K1456/K1468), dragcost (K1369/K1643), sleepers (K1638), pulses (K1139); each
  delivers docs/design/diag_1206_<lane>.md on branch diag-<lane>
  - owner: claude session 09c7a672 (five diagnosis agents: diag-parity, diag-coldload, diag-dragcost, diag-sleepers, diag-pulses)
  - branch: diag-<lane>, worktrees .claude/worktrees/diag-<lane>; last commit: none yet
  - evidence: docs/design/diag_1206_<lane>.md on each branch; tools .claude/probes/diag1206/<lane>/
  - next: the lanes run (2 h cap); the coordinator lands each findings file on master, files their ledger items, puts their questions and a summary on the decision page, and starts the first recommended stage of the strongest lanes
  - brief: `docs/design/diag_1206_brief.md`
- **K1424** · K1414 route bands under rp=gf: Muse 26C baked fan membership and landed the bands on it
  (e820cadd), bars still unmet on the seed 7 walk: gf 721 px vs today 747 (ratio 0.965), IoU 0.366 against
  0.7, Done 2 fails at every junction. Coordinator's read of .claude/probes/K1414/out/26C/crop_ji*.png
  (today | master gf | new gf): ji80 closer to today, ji156 unchanged (a hard seam breaks the band), ji0 and
  ji157 show a new dull patch on the band. Next: off the route, gf reads its nearer arm only where today
  blends the two bracketing arms by angle; teach lkRoute that blend, then re-measure per junction and look
  at ji0 and ji157 first (Handoff 26C, docs/design/K1464_muse_batch26.md)
  - owner: nobody since 2026-12-10 02:40 (s7 landed: junction 109's cover fixed)
  - branch: mainline; k1424-s7 kept; last commit: `b64c3157e`
  - evidence: .claude/probes/K1424/s7/ (crops untracked in out/z/)
  - next: Levi looks at junction 109 on A_4 live; the item's older bars (seed 7 walk against the old renderer) no longer apply since the old renderer is gone (K1745): restate or close at the next status
  - brief: docs/design/K1424_s7_brief.md (Handoff)
- **K1709** · Sleepers stage 2: K595 rework on top of the anneal (police same-chain collision by rest
  material): `?14&am=instant` sleeps from load by 15 s and the 3 grid survivors sleep (?31&gs=6 R3.5 F30,
  ?19&gs=6 R3.5 F40, ?11&gs=6 R3.5 F50), nothing newly awake on either grid or the 83-seed census, KINK EYES
  census holds; a golden re-freeze goes to Levi with numbers and a before/after picture first
  (docs/design/diag_1206_sleepers.md section 3; tools .claude/probes/K1698/,
  .claude/probes/diag1206/sleepers/)
  - owner: nobody since 2026-12-07 12:30: stages 3 and 3b landed
  - branch: mainline; last commit: `0b7053a0a`
  - evidence: .claude/probes/K1709/ (notes.md; out/s3b/crops/ untracked in worktree k1709-s3)
  - next: ?1w&am=instant first sleep 9.1 s (7.8 before stage 3): the ownership rule covers chain 53's end across chain 40 within 0.8 of X171's contact (c40:33 x c53:0, 344 substeps); fix there, then close
  - brief: `docs/design/K1709_s3b_brief.md`
- **K1734** · rp=gf gfh=1: Levi 2026-12-08 'The traveled-path highlight should not have it's own border'. s1:
  find the band's own edge, remove it, thread borders and gaps untouched (docs/design/K1734_s1_brief.md)
  - owner: nobody since 2026-12-09 23:00: Levi 'Keep current look' for the start pulse
  - branch: k1734-s2, worktree .claude/worktrees/k1734-s2; last commit: `9616180b7`
  - evidence: `.claude/probes/K1734/`
  - next: stage 3: border removal with the start pulse as master (composite variant); launch after S16 lands (gf_look)
  - brief: `docs/design/K1734_s2_brief.md`
- **K1745** · Delete today's (pixi ribbon) renderer entirely; gf becomes the only renderer, no fallback to the
  old one (Levi 2026-12-08: 'we should delete the old rendered logic entirely. It is unusably broken'). Stage
  0: inventory + staged plan (docs/design/K1745_s0_brief.md)
  - owner: nobody since 2026-12-10 08:00 (stage b landed; the next stage is not briefed)
  - branch: mainline; k1745-b kept (worktree .claude/worktrees/k1745-b); last commit: 598057363 (stage b on master)
  - evidence: `.claude/probes/K1745/b/`
  - next: brief stage c: the thread-model split (gf and gameplay read RibbonRenderer directly), then the fans, junction_field GPU, arm_strip, explore_gaps GPU; samp_table and crossing_gaps GPU after the pluck overlay is ported off the SAMP tables. The fire capture is not repeatable master against master (87,864 px with FXPIN=1): pin the ash clock in cap_b before using fire as a 0 px check
  - brief: docs/design/K1745_b_brief.md (Handoff), docs/design/K1745_plan.md
- **K1777** · Pixel cold load (K1740 round 2, build 4596d50): gf's first pass at 1.9-2.6 s, then no frame for
  14-26 s: one blocking getProgramParameter on Pixi's batch program inside a rAF (Geometry chunk); loader gone
  16-29 s (was 37). Inferred, not shown: it waits behind gf's 10 queued compiles (no parallel compile on the
  phone). Try: link/warm the batch program before queueing gf's later programs, or queue those only after the
  loader goes, one per idle slice. Warm 1.7/1.8 s, drag 19.6 fps unchanged (docs/design/K1740_round2_brief.md
  Handoff round 2; kit .claude/probes/K1740/)
  - owner: nobody since 2026-12-11 02:15: fix landed, the rest is K-new (GPU-side freeze)
  - branch: mainline (k1777-s1, k1777-s2 kept); last commit: `cf1ef3f30`
  - evidence: .claude/probes/K1777/, .claude/probes/K1740/
  - next: phone still draws no frame for 7-14 s cold while the main thread is free (the first program compiling GPU-side): build a quick first picture that works without the extension, after K1456 S23 lands
  - brief: `docs/design/K1777_s2_brief.md`
- **K1780** · Cursive entries bumpy (Levi 2026-12-11, on the J3NW_a sheet): 'Entry segments ... look
  discontinuous and bumpy' on i j k p u v m h r w n s x t y; and audit every letter for bumpiness or
  discontinuity where there should be none. Runs inside K863 stage 40 (docs/design/K863_s40_brief.md; handle
  on K863); supersedes K991's wording
  - owner: nobody since 2026-12-11 03:00: refit done, waits on Levi's look at the before/after page
  - branch: mainline (k863-s40 kept); last commit: `50ae61a01`
  - evidence: .claude/probes/K863/s40/, .claude/probes/K863/trace/out39/cursive_template_s40.svg
  - next: Levi compares Before/After on https://claude.ai/artifact/WuwSKXMru85Dmp7BvDm5Sj; left: k (needs a moved attach port), m and n first-downstroke wave (approved body, his call), word-end tails of g h i k l n t u z, small bumps on w p t; if adopted, port fair_s40's rule in K1249
- **K931** · Cursive capitals, once the lowercase settles: traced from the same font, entering from
  above or below, or from a direction kept within rules (Levi, 2026-10-27).
  `K863_trace.md` ## Levi's calls, "Capitals, later".
  - owner: nobody since 2026-12-11: s3 reported, waiting on Levi's review of the computed joins
  - branch: mainline (s3 squashed; worktree .claude/worktrees/k931-s3 kept for its sheets); last commit: this commit
  - evidence: docs/design/K931_procedural_joins.md, .claude/probes/K863/caps/{procjoin.py,sheets_s3.py,doc_pics.py}
  - next: Levi's answer on the lead-in question, then a rule stage on the listed faults
  - brief: `docs/design/K931_s3_brief.md`
- **K1814** · WebGPU port of the gf renderer, WebGL kept as fallback (Levi 2026-12-11: 'Port the renderer to
  WebGPU'; purpose: cold first picture 12.5 s toward 6 s, K1795). Spike: branch k1456-s33
  - owner: nobody since 2026-12-15 13:30: s7-s11e landed, the default switch waits on Levi (K1849)
  - branch: mainline; last commit: `679c45dd1`
  - evidence: .claude/probes/K1805/s11a/ to s11d/; Handoffs in docs/design/K1805_s11c_brief.md and K1805_s11d_brief.md; the phone's link and console reads in the s9d Handoff
  - next: Levi's go on the default (K1849, decisions page card 5), then stage s11 of the plan (auto as the desktop default); the phone (Levi unlocks it and says yes, card 6); optional: the remaining 0.13 s of the returning load (K1853)
  - brief: docs/design/K1805_webgpu_port.md section 7 (s11)
- **K1817** · Spike: simulate only what the drag can reach (sleep islands; changes physics results, lands
  nothing; Levi 2026-12-11: 'sgtm'; offered in K1813)
  - owner: nobody since 2026-12-12 02:37 (s2 done; paused for the weekly budget and because the browser result is in doubt)
  - branch: k1817-s2, worktree .claude/worktrees/k1817; last commit: 97262d101 (isl off by default; fixed obstacles + baseline tracking end the wake/sleep flicker)
  - evidence: .claude/probes/K1817/ (tools tracked; out/br2, out/br3 untracked)
  - next: not land-ready. First: why the browser drag barely moves the knot under isl=1 (3k px change against master's 70k between drag shots): export the island wake/sleep counters to the page and read them in a k17 drag; the 3x browser speedup may be a smaller motion. Then standing riders (A hard +0.52 s, D_1 hard +5.56 s to sleep; must never sleep on a merge), then the WASM island walk. Settled shape differs 0.665 world in the drag region (control 0.07)
  - brief: docs/design/K1817_s2_brief.md (Handoff, on the branch)
- **K1818** · Capitals: entries and joins curvature-continuous (Levi 2026-12-11: 'My main concern is to make
  it be continuous curvature'; stage 3's lead-ins accepted). K931 s4, prototype only
  - owner: nobody since 2026-12-12 03:10 (s6 done; with Levi)
  - branch: k931-s6, worktree .claude/worktrees/k931-s3; last commit: 86056ae2f (s6: 140 of 141 capital exits within 0.1 pen of the font's ink, at most one curvature sign change; prototype only, no src/)
  - evidence: .claude/probes/K863/caps/ on the branch (records_s6.py, s6lib.py, sheets_s6.py, measure_s6.py); sheets untracked under out/s6/a0.90/ and out/s6/lowa/
  - next: Levi looks at the s6 sheets (sent 2026-12-12). Left: a short tight bend where the exit leaves J/Y/Z, a short hook into the e after C/E, a small step where J/Y/Z's exit meets l (Yln 0.104 pen out), za in pizza off the gray (needs the z record); whether the moved a entry (a0.90) goes into the stored record is his call (moves za, fa, oa slightly)
  - brief: docs/design/K931_s6_brief.md on the branch (Handoff)

## Next, in order

Binding for every stage:
- It merges after desktop verification. The phone checks each merge
  round in one scripted pass (K152); small UI items get unit tests and a
  screenshot only; render prototypes skip the CPU mirror and parity
  tests until Levi picks a look.
- The phone stays on its charger, awake and unlocked. A pass checks the
  lock first, and its watchdog stops on any touch.
- At most three code agents at once; research and docs agents run on
  top. Briefs are one stage each, with a wall-clock cap (opus 2 h,
  sonnet 1 h; a compaction is not a stop).
- Pre-launch, when two stages append to the link codec, the second to
  merge renumbers.
- Usage: pause at 92% of the week (Levi, 2026-10-15): launch nothing
  new, and pause running agents with their WIP committed.

Running agents are listed under In progress, each with its own next step.
- **K1587** · rp=gf: A_3 b1 near the top-right, a junction with a crossing just above it - before the crossing
  only one threads border shows where two should (Levi, Nov 23: the two threads may also sit too close, but it
  looks wrong). Located by Levi Nov 24: the junction beside crossing x305. After
  K1584 (same files)
- **K1315** · Junction under-tail ends in rp=outline: a bug, not a choice. Levi, 2026-11-12, on k1315_now.png: "Not a
  single tile in the image shows an acceptable scenario" (form B's round dots and the outline's square stubs both
  fail). Bar: no ink past the over thread's outline, no dot, no stub. K1314 group 1, 18 census finds (e.g. muse_default_tw j150, g41_user_tw64 j63/j64, x134); sheet
  `.claude/probes/K1314/out/s1/crops/sheets/broken_ink_01.png` (form B | today | rp=outline). Asked
  2026-11-11. Also muse_hash j78's hard edge (5.88, 8.50): c79's open start under c33 (K1314 s6 handoff),
  and muse_hash c8's open end (19.41, 14.16; `.claude/probes/K1314/out/s7/efafter/spot_005.png`).
  Since K1314 s9 (b9db678f) about 19 such ends fade in instead (`out/s9/after/spot_004.png`, `spot_011.png`); keep, or back to square.
  K1314 s10 traced muse_hash j36 (2816 px; a self-crossing 0.445 from the root leaves arm 111 empty, c11's border ends square) and g41_def_tw64 j97 (319 px) to these ends (`.claude/probes/K1314/out/s10/before4x/spot_001-002.png`).
  - next: Waits on K1362 (Levi 2026-11-12: very bullish on the GPU distance route): its renderer must meet this bar (brief lists K1315); if K1362 proves it cannot, K1314 s15 fixes the ends in rp=outline. 15 of the 17 census bar finds (census_k1314s12b: the 12 broken_ink, j78 hard edge, g41_user_tw64 j63/j64 spikes) are these ends
- **K875** · K868 S1b, master's side: on Muse's link master registers only 58-80% with the oracle at
  j49/j123 and #6 finds every band end off (18/18, 19/19; cause untested: gaps or a reveal/fog state);
  its sdf and strip silhouettes differ in width; joinery.ts:1469-1471's comment is stale. s1b_oracle.md.
- **K876** · K868 oracle image probe: auto ink (pink on light paper) and markers/arrowheads count as ink,
  so sheet D fails every image check. Rerun D on the dsf 3 shots, dark paper and cr/fl variants, add
  exact-field checks on S1a's scenes and a bounded reach; compare the END tuck with §3.6.
- **K784** · Phone sitting 6 on real touches: one-way runs (K138 s3, ow), lures and snares (K137 s4,
  lur and snr; emulated only so far), the K775 overflow, and a touch press on an unrevealed hidden
  run (the K764 case); plus the beat rider's catch (K774: `.claude/probes/K774/beat_phone.mjs`
  check B, unrun on the phone); and the turnstile dim on a real phone (K138 s4 slice 1, 91c8d32b;
  K760)
- **K579** · GPU confetti: upload each launch once, move the pieces in a vertex shader, no per-frame
  CPU sim or upload. Pays if K318 raises the counts (Levi asked 10-20); needs K307's warm-up;
  streamers need a CPU sim. The phone's fall isn't CPU-bound (K578). K628.
- **K797** · Paper look, one param per stage (Levi 2026-10-21, `docs/design/levi_notes_2026-10-21.md`; sooner list; sequence `docs/design/pickup_sequence_2026-10-21.md`): stage a (paper backdrop) done in 3be91436, b (fill/border/both prototype) in de9ed5e9; c (gap 0) done in 546e2c73, fans/plucks follow the look in d077eb6c; next d (textures, perf-gated):
  a white paper background (from `vellum`); a thread look of fill, border or both (an edge stroke on each side; over,
  under and joins read from the strokes); the Crossing gap row down to 0 (its floor is 0.04; the codec takes 0); solid
  or textured fills and borders (pencil), if fast enough.
- **K409** · Levi's burn calls 1-3 merged (115eb34..cf70caa). Left: step 4, the ember over the smoke
  (NOT BUILT in `render-explore.md`), after K525 (paint files) and K623/K624. The phone sheet passed
  (K631 part 1, 10-20). `docs/design/K409.md`.

Every other item below waits on the trigger it names.

- **K557** · `RUN_FLAG.TEXT`: one text color for the cursive, optionally a reading-order gradient, plus a paint
  override for lent segments (`docs/design/K115_cursive_text.md` 572-583; deferred by `K115_stage4.md` 252-266).
  After K115's redesign.




- **K531** · Daily determinism at launch (K210 answered by Levi, 2026-10-16): past dailies must be deterministically reconstructible as (app version -> that version's frozen PARAM_DEFAULTS) merged with (daily-specific params/custom overrides for that day); post-launch changes must not significantly alter previous dailies. Implementation: frozen per-version defaults table + per-day override table, published days immutable; folds K82 in; lands at launch prep.
- **K533** · Backend daily precomputation (Levi, 2026-10-16, future): regularly precompute and cache daily designs on the backend and serve current + previous dailies, moving daily-calculation logic server-side so future dailies cannot be anticipated client-side. Explore/design/implement later alongside accounts/logins/data persistence (K144). Depends on K531's determinism design.
- **K345** · The hover rim stops `rimGap` (0.975 world) short of junctions; Levi (2026-10-14) wants it
  to follow the fillets. Rides K868/K9's field (it gives junctions an across coordinate); fan work
  now is wasted.
- **K240** · High contrast for the DOM chrome (K111 follow-up): a CSS layer on
  `:root[data-contrast="high"]` (already set) for the panel, HUD and badge (TS-injected styles).
  Small; after K238's review.
- **K46** · Daily variety: no weekly arc; THEMES (constraint sets); per-day overrides later (K82).
  Engine-exact (K108); memory-trail themes: trailLength 5 (K73). `docs/design/K46_daily_variety.md`
  (10edc14), `docs/design/K46.md`, `.claude/probes/K46/`, branch `worktree-agent-a78c73cec4770a14d`.
- **K78** · The Knotmaze handbook: algorithms, architecture, decisions, a per-param reference,
  figures; written once the churn settles. Public Markdown, later Levi's Blogger devlog: standalone
  figures, no repo links or internal IDs (Levi 10-13). `docs/design/K78_handbook_plan.md`.

- **K297** · A pared-down panel for most players (Levi, 2026-10-14): most rows move behind an
  advanced view, a short set stays in front. Which rows, and how the advanced view opens, come after
  the churn; K292's marks and K84 / K57 feed it.
- **K340** · Nested folders that look distinct from their parents (Levi 10-14). Looks: K339's stage
  (`docs/design/K339_panel_audit.md` section 5, its sheet), rec. look F (K339 call 3). Once Levi
  picks, build its CSS first, check under High contrast; with K339's rebuild.
- **K341** · The second panel audit after the design iteration (Levi 10-14): rerun K339's inventory
  (`scripts/panel_inventory.ts`, `docs/design/K339_inventory.md`) and checklist, feed K297's
  pared-down set (`docs/design/K339_panel_audit.md` item 8).
- **K9** · G4: junctions from one field, not fans and joinery. The border look goes first (K868); K9
  follows its integration: the fill look on the same field, the traveled route as the union of the
  traveled pieces (K81), G1's x160 leftover (`.claude/rules/render-gaps.md`), then the fan deletion.
- **K116** · Pluck instruments, accompaniment, lowest priority (`docs/design/K116_instruments.md`,
  04ebd28, `docs/design/levi_notes_2026-10-13.md`): skeleton (drone, bass, `pluckVoice` presets),
  then marimba, bells; `pvc`, `acc`, `acl` daily-exempt; Pixel audio probe first; loop K125.
- **K10** · Phone benchmark after every stage (Pixel 11; baseline 2026-10-11: 30 fps at rest, 51
  with `fw=0`; K79 stage A 60). Rerun `scripts/preview.ps1` per ref, `scripts/phone.ps1 -Ports ...`,
  `.claude/probes/K10/phone_bench.mjs`; numbers `.claude/probes/K10/bench_*.txt`.
- **K265** · High contrast's own highlight (K111 s5; Levi 10-14): white rim on both edges, hard
  inner edge; looks 1-3 go (`hcl`, `__knotHcLook`). After K298; never beside K299, K76 2c, K268 s2.
  `docs/design/K111.md` ("Levi's pick", "For stage 5"); looks `.claude/probes/K111/stage4/sheet/`.
- **K312** · Add K299's lesson to claude-config `rules/lessons.md` (WebGL): GPU float division is
  approximate (ANGLE D3D11 `floor(k*n/n)` = k-1 in 3275 of 16384 pairs), so ring and lap math must
  be integer-corrected. Held while Levi is away (config edits wait for approval).
- **K313** · A loader that looks like the maze (`docs/design/K313_loader.md`): stage 1 (desktop)
  done in K824. Left: stage 2's phone measures in K156's next pass, then camera and trail tuning
  with Levi. Full text: `docs/ledger_notes.md`, K313.
- **K326** · Drop knot mode (`mazeFabric`; `docs/design/K323_game_mode.md` s4-5): A done, the maze
  golden (e67826e9); B deletes (after K323 s1, K307 s2, K329), retargets `scripts/fold_census.*`,
  `test/physics/byte_identity.test.ts`; optional C: knot paint (after B, K111 s5).
- **K328** · Hover rim profile (Levi, 10-14): an opaque outer band, then a
  fade from further in; High contrast reuses it at fade 0. Paint library
  only (K8 s1), with K111 s5 and K265; and hide the glow at strength 0 (K298).
- **K318** · Win effects (Levi 10-14): one show, many themes; thirteen themes in a Win effects
  folder (Theme dropdown, Party default), built in twelve stages. Stage 1 after the confetti stage
  and K111 s5. `docs/design/K318_win_effects.md` ("Build stages").



- **K376** · Look at the reveal's intro close-in, joints now fading with their
  arms (K268 s2, desktop only so far), on the desktop and the phone; fix any of
  the stage's four small residuals that show (`docs/design/K268.md`, "Stage 2 handoff").
- **K543** · K74 stage 4's before/after sheet of three finishes (searched vs shipped, dailies 1-3) was not made in the build stage; make it from `.claude/probes/K74/stage4/build_measure.ts` output or a diag_screenshot pair when Levi wants the look check. Sheet: `.claude/probes/K74/stage4/sheet/contact_sheet.png` (`notes.md` beside it).

- **K548** · Overnight runner has no usage gate: the 92% weekly pause (Next binding rule) is checked by hand only; 2026-10-15/16 runs 1-6 launched at 88% (under the line, audit 2026-10-18) but nothing stops a launch over it. Add a /usage check to the runner before each batch, or a ledger-stamped usage line per run close.
- **K569** · After K115 stage 9 (Levi, 2026-10-20): some lifted-pen strokes (dots, bars, accents)
  become maze threads, each a separate thread through the point, forced crossings at both ends with
  it underneath so it ends where the glyph wants. `docs/design/K115_glyphs.md` section 11, call 2.
- **K582** · Final ς gets its own glyph (Levi took stage 6's rec, 2026-10-19); live Greek still
  draws σ. Build it in the stage 9+ glyph set after K580 (`docs/design/K115_glyphs.md`).
- **K590** · G3-1's phone gap search, the rest: with K573 step 2 knot is still 2.0x the pre-G3-1
  build (19.3 vs 9.7 ms). Three untried levers; measure what lies outside the walk first.
  `docs/design/K573.md` ("Next, if knot must reach 1.5x"); full text `docs/ledger_notes.md`.
- **K595** · Police same-chain collision by rest material, not a fixed 2-slot skip
  (`src/physics/forces.ts` ~272): fixes K596. Census the kink loops and eyes first; regression
  `?b&am=instant` + 5 s drag sleeps within +5 s. `docs/ledger_notes.md` (K595), `docs/design/K372.md`.
- **K611** · Main's drag frame is 19-26 ms (a drag runs at 30 fps); `RibbonRenderer.update` is 63%
  (gap slots 28%, splines 22%, tickPaint 17%). K370's 50 ms needs it under 12 ms. Overlaps K5
  R3/R4 and G3-2. `docs/design/K370.md` ("The gap to 50 ms", 2).
- **K649** · K525's tuning: rim strengths 0.6/0.8/1 and fades 0.2/0.3; junction-end gaps (runs under
  1.95 world get no rims; try gap 0 at interior junctions); the ticks' touch alphas vs the line's
  0.7; the fog glow (a dim dot on the Pixel, K662); the sheet extras. `docs/design/K525_telegraph.md` Handoff.
- **K690** · K620 checks not run: the root-pixel census (GPU against the CPU mirror), CPU-mirror
  tests on the real a (xh 2 and 3, tp52 and tp60), a cold-compile time with `trace_intro.mjs`
  (`docs/design/K620.md`)
- **K709** · Phone kit hardening: the adb reconnect is built (K717, `.claude/probes/K578/phone/`
  adb_reconnect*.ps1 and watchdog_reconnect.ps1, on by default) but only its healthy-link no-op is
  tested; lib703 END cannot cross midnight; run_k717 skips a late probe; walker_phone takes 1 candidate
- **K786** · When K138 makes monsters obey one-way runs (its stage 6), the lure hop matrix and the
  snare runs (K137 s4, 0697d9a0) need the directed graph; today one-way binds only the player
  (inferred by the K137 s4 rebase)
- **K873** · K868 integration needs flow (`fw`) as its own scene input: fw moves the drawn samples,
  so every K868 scene so far is `fw=0`. `docs/design/K868_s1a_notes.md`.
- **K887** · Refresh the open-work report (K585's artifact): v7 (2026-10-21 09:27) predates the K138 slice 2,
  K809, K794, K795 and K137 s5 merges. List every test, as Levi asked; re-parse the ledger, don't re-run
  patch_items.mjs (`docs/design/K777.md` Handoff).
- **K890** · Move the K863 tracer into tracked `scripts/` (trace_k879.py, review_k879.py, K886's
  join_k886.py, the venv's requirements), without the chart or its crops, once K886 lands.
- **K919** · K525's TELE paint item costs the phone +11.0 ms on dense (+2.8 max-fabric, +3.1 knot;
  T1 `9d23dab1`, round 2026-10-27c): try a K905-style compile-out (no TELE item on pages that draw
  no telegraph; an analogy, unverified) and measure it. `docs/design/K156.md` round 27c.
- **K935** · K922's follow-ups (endSnap is unconditional since K934): the 23 crossing-cut free ends; the 9 span-end
  triples the walk never starts; d2-d4's fill-outline and z-tie cuts; probe fixes (fe_mech R = 2W, K915's `h.ts`
  FULL_DIR). `K922_junction_extent.md` ## Handoff.
- **K937** · Cursive joins into o on v6.8 (22L): the per-pair port solves give ho 6.10, no 4.79, do 5.97 u off
  the font, past the 3.0 budget (J2's one `cnct.mod_n_o` set: 2.76-2.89); ro 2.89 (J2's preset), to 2.97,
  io 4.58, mo 2.46, ng 5.73; judge each by eye against v6.8 (K1112). `.claude/probes/K863/audit_22l/`.
- **K941** · K924's follow-ups: trace F, the fill's paper edge at muse_hash #5's 9 sites (corner prims at
  (4.2, 12.1) and (11.9, 15.75)); attribute the 2 unattributed missing stretches; check that group ink's 106
  broken lines are S's; N's 7 extra (open-chain starts) go to the extent walk. `K924_label_artifacts.md` ## Handoff.
- **K961** · Cursive v5.8: 8 of 30 body strokes have more than 12 nodes (m 21, k 18, h 16, w 16, y 15, p 14, a 13,
  n 13; f is down to 12): k and p are at the fewest any candidate has, fewer-node h and n peak above their caps, m, y
  and w fall outside the 10% peak window, and a's 13th node holds its bowl top. `work16/fewnode/` in K863's probes.
- **K949** · Cursive joins still off the font on v6.8 (22L): fe 13.62 u, bk 7.31 (check the reference cut near
  k's loop entry), ee 8.29 in coffee (3.22 as a pair), br 5.18, y's final tail 3.55; fe, bk, ee censused now.
  `K926_cursive_e.md`, `K962_cursive_joins.md` ## Handoff; `.claude/probes/K863/audit_22l/SUMMARY.md`.
- **K1009** · Cursive J3: letters declare ports and each join is solved per pair, replacing the join presets (Levi,
  2026-10-28: "more flexible and procedural and less preconfigured"). J3a built the ports and o's three exits (v6.1,
  `b59a72b2`); J3b solved o's exit B on all 26 joins and ot at the crossbar (v6.4, `7c382e05`); J3c gave o b0's joins,
  all converged, with og from v6.4 and ot's tangent entry (v6.6, `6079b195`; looks K1089, residuals K1090); the rest, K1014.
- **K991** · Cursive entries (Levi, v5.8 review, 2026-10-28): cusp entries (t, p; also i j r s u w y) meet
  the stem from one side at its tangent, never crossing it. On v6.8 (22L) none crosses (sides 0.00-0.61 u),
  but they arrive at 142.7-179.2°, not tangent. `.claude/probes/K863/audit_22l/SUMMARY.md`.
- **K1006** · Cursive leads and tails on v6.8 (22L): the knees fell to e 0.0152, f 0.0153, l 0.0097 (were
  0.034-0.040), h 0.0017, k 0.0103, with no hook; tail0q's exit keeps its 151° hook (dk 10.57, facet 1.233
  fails), which K1213's Q1 redraws. `K990_cursive_bodies.md` ## Handoff; `.claude/probes/K863/audit_22l/`.
- **K997** · Cursive joins: the take rule (`joinfit_k962`, `freeze_k962`) should read the census's peak away from the
  seam, with the hook as its own term. J2 took fo and tail t for losing J1's hooks though that peak rose (fo 0.114 to
  0.146, tail t 0.044 to 0.169); t's tail shows a red burst in v5.9. `K962_cursive_joins.md` ## Handoff.
- **K998** · Cursive census coverage on v6.8 (22L): fe, bk and ee are in the words now; add na, nq, to, io, mo
  and ng (as pairs 6.20, 5.29, 2.97, 4.58, 2.46, 5.73 u); then explain or re-choose the pieces over budget: ot
  15.98-17.35, oe 12.69, fo 7.79, tail t 6.53-6.87, lead f 6.46, br 5.18. `.claude/probes/K863/audit_22l/`.
- **K943** · K868: draw the over thread's line where two threads of one junction cross (about 110 spots; both inks
  fuse them now; Drive `K868/sheets/K943_crossing_in_junction.png`), behind a flag for Levi to compare. The oracle
  needs simLab to split a crossing's two passes (K940 step 5, `S/`); the app needs 1-2 label bits (S3). Under extent part this is label ink's largest class (#16 50/8, missing 41/16; K934).
- **K952** · K940's follow-ups under crossed: trace #16's 6 missing stretches (`checks_ab.ts` needs a flag that
  lists positions); check the 35 missing rows (inferred: tubes the table puts under the cluster); the 4 wrong
  cells, crossed's extra #7 break, m8's sliver (ch54 past J57, x233). `K940_label_fixes.md` ## Handoff.
- **K953** · K868: a tube past its span, under a member, in a junction core (M1: 24 member/member rows in every
  K940 candidate) needs a junction-core rule; labCapReach was the wrong tool. `K940_label_fixes.md` ## Handoff.
- **K955** · K868: free ends at tight loops show at play size in both inks: muse_hash (3.07, 28.27), a line
  stopping 2-3 px short of a small closed loop, and (4.78, 33.44), a 4x8 px spur (sheet K d1/d2, Drive
  `K868/sheets/K_recount.png`). After S3a, fix in the oracle and the passes. `K934_recount.md` step 5.
- **K956** · K868: where a band runs into its own group's union and the census expects its over line, label ink
  closes the band's end into a point and group ink leaves two loose line ends (#16 "the chain's group on top",
  16/9 in label ink; sheet K h1/h2). Both are wrong (§2 goals 2-3). After S3a, fix in the oracle and the passes.
- **K1088** · K568's confetti fall costs the Pixel 11 about 15 fps on master (round 2026-10-30 step 2:
  45.0/45.3 fps, 119-122 of ~360 frames over 25 ms, none over 50, against 8fe3d20's 60.1/60.3, two runs a
  build in both orders, thermal status 0). Trim the piece counts or per-piece cost, or accept it.
  docs/design/K156.md round 2026-10-30 handoff.
- **K1112** · Cursive: one join rule for every pair, re-scoped 2026-11-05: c keeps v6.8's presets (K1197), and b, v and w theirs until
  K863 J3m reshapes their exits (Levi's K1225 answer, 2026-11-06); the other exits are ported letter by letter, and a preset goes only when its port draws
  v6.8's join, judged by eye (`K863_trace.md`; notes). m and u keep v6.8's presets: Run P's ports failed its gate on every pair (27d103d1).
- **K1149** · Beat dots: dots at the beat points inside multi-beat runs, along threads and at junctions, that
  pop with a ring when the dot eats them; the dropdown and the pulse and ring at the dot are done (split from
  K804). Builds toward K805.
- **K1143** · K1040 S3g (K1097), after S3f: F4's merge scan; F6's SNAP class (within 0.01 px: accept or
  tighten eps); F8's sharp joints; F9, lr 2's upsample class (DEFECT, its 1.9x rate unexplained); F12, a
  float64 mirror pin against labelAt. F10 went to S3d (`docs/design/K1040_s3d_tent.md`).
- **K1168** · K144 stage 1: Google sign-in and per-account sync of the daily results, on a Cloudflare Worker +
  D1 (`docs/design/K144_accounts.md` sections 9-10; brief to write). Built and tested locally first; deploying
  needs a Google OAuth client and the Worker + D1 on the Cloudflare account, from Levi.
- **K1176** · Remove the merged, clean agent worktrees (50 on 11-03; 3 hold closed items' WIP, K372, K578 and
  K441's old briefs: ask Levi) after K1058, since a removal can empty node_modules. First copy `k868-s3a`'s
  `.claude/probes/S3a/` scripts to main (its seq13 recordings already are). Also delete the empty dirs that removed Muse
  worktrees leave while Paseo holds them as its cwd (muse-k1220-s3, -k1040-s4a2, -k1228, -k1220-s4, -k1040-s4c,
  -k1040-s4d, -k1220-s5; -k1239 still holds a whole tree, its orphan vite stopped 11-06): after a Paseo restart with
  nothing running.
- **K1180** · Form B: let a round's feet run past an arm's root onto the neighbouring arm, so no null band is
  left there (row 15's class: j124, r 1.967h, 0.274h after K1163's softer gate, ab7cad9a). K1179's spike ended
  with no rebuild, so this goes ahead on form B (review section 4).
- **K1210** · Fire and collapse across junctions, like the highlights (Levi 2026-11-05; notes).
  Run H (d31f08c6; `.claude/probes/K1210/`): both break up inside the fused shape at 3 and 4 arms: fire in
  straight wedges with spikes, collapse as a bite or a ragged cut. The fix follows K1211's pick, S6's one glow (13aab452): a junction stage after K1218 S2 and K1220.
- **K1214** · K1139's cost in play (22M, 04ff7cad; desktop, fabric 7 moves): S3+S4 add p95 +1.13 ms
  (spread 0.20), S5 and master nothing; the fan's fragment shader carries 2/3-3/4 (GPU 6.15→6.82 ms). Next:
  re-time after K1211's S5 rewrites the fan's light, and the phone in K1097's pass. `.claude/probes/K1214/`
- **K1231** · Dark edges inside junctions step at MSAA coverage levels: loop ji 123's and x4 ji 101's eye
  edges, and cross ji 65's, loop ji 64's and 106's dark edges, alike in 7474d09b, master and K1218 S6's
  branch; and x4 ji 101's violet sliver at the eye's upper left, in all three. Unattributed (K1218 S6's
  handoff, `docs/design/K1218_s6_swept_arcs.md`, sheets in its worktree's `s6/out/sheets/`).
- **K1045** · Junction eyes, DECIDED (Levi 2026-11-11: "form B's open eye"); rp=outline must draw it in a K1314 fix stage: where two junctions sit close, their threads close in a
  small eye of paper. Form B leaves a dot about 0.16 across, today's look a thin lens (0.67 x 0.12), or it
  could be covered (`docs/design/K1040_s1b_holes_fades.md` F1). The outline
  (rp=outline) closes them: muse_hash j74/j73, form B an open bordered eye, the outline two black flecks
  (`.claude/probes/K1240/out/k1283s7/crops/colour10.png` rows 1-2, form B | master | after).
- **K1049** · Through-pass bends, DECIDED (Levi 2026-11-11: "Rounded corner", S1b/S1c's fillet); rp=outline must draw it in a K1314 fix stage: where a thread passes through a junction and bends, form B
  now draws today's sharp inner corner; S1b and S1c rounded it (`docs/design/K1040_s1d_corner.md` F2, and F6's Look
  with crops)
- **K1409** · K1407 residual (from run 23A): rp=gf broken_ink at 90 - port form B's closed-form corner growth
  (corner_cf) into the gf tables or close the r gap, foot-term burial/selfW weights, through-eye (win=5)
  overwrites at r>=0.16h, plateau self-tie depth at self-crossings (14 finds), vround discs (6). Census reads:
  .claude/probes/K1362/out/s1/census_fix23a.txt (+fix23b), baseline census_base23a.txt; attribution
  .claude/probes/K1407/k1407_attr2.ts.
- **K1410** · K1407 residual (from run 23A): stray_ink rose +1 on muse_default_tw / g41_ring_tw42 /
  g41_ring_tw64 and paper +1 on g41_ring_tw64 vs master-CPU census after the null-corner fix (single 40-55px
  finds; not through eyes - the 0.16h floor cleared g41_def_tw64). Find their mechanism before the stray_ink
  category run (K1407 order: broken, then stray).
- **K1419** · rp=gf paint at junction spots: hard run-colour wedges where the dots were (.claude/probes/K1407/out/c2/
  c2_sheet_fixed.png rows 1-4, 11, 13), where today's is smooth: gf_look.ts steps the colour label between chains
  (K1407 Handoff c2); blend it across the switch. K1525 s1 (2026-11-19): the wedge is the boundary between
  two chains' piece labels (mdt r1: chains 77/68), not the corner bisector; blending the other corner arm's
  colour or the nearest other-chain piece left every wedge (px off today's 453 -> 436, 740 -> 732, 515 -> 506,
  493 -> 502; patch .claude/probes/K1525/s1/k1419_attempts_dbg.patch), because the distances the look reads
  come from the last ramp configuration and the label from the best. Next: capture the partner piece inside
  layers() where the label is set (gf_glsl.ts ~1324), carry it out with the best configuration as gf_look.ts
  ~2417 carries lkJ/lkS, blend the two composed colours by the distance difference (Handoff K1525 s1,
  docs/design/K1525_s1_fill_dives.md). Touches gf_glsl.ts and gf_look.ts: after K1482's stage stops
- **K1430** · Phone pass for rp=gf after K1407 c3: the vertex cap's shader compiles and its cost on the Pixel
  (scripts/phone.ps1; d547dab6 onward)
- **K1431** · rp=gf reveal bars (K1395 leftovers; 24I partial): rainbow stripes fixed in 83de5130 (see
  docs/design/K1418_muse_batch24.md Run I handoff). Residual: sheet ink counts 1.10-1.31x at f4-f7 (bar
  within 15 percent), ghost (Done 2 sense) 2.2-5.9% vs floor 1.39% at f5, burn R +13-17 on all-ink
  means at f2-f3. gfOnly sits mostly within 4 px of today's ink, concentrated at junctions/crossings
  (f4 diffmap Y-blobs) and bright edges. ink-dust/trace-roots pins (t=10.16, phw=0): counts 1.23-1.25x,
  colours pass; bloom-comet unmeasured (its reveal ends before that pin time; needs its sheet). Ruled
  out (measured, no movement): composite premult form (fixed anyway), burn-age shifts, and the FX word's
  component order - the baked word is (pRain, alpha, burnAge, solidity) (GfFxTable.values) and the
  shader reads (lkBurn f0.z, ink *= f0.y, lkHi f0.w) match it; do not swap them. Next angles: corner
  surfaces vs today's fan gate (jointGate tOn + knotFanAlpha), and the field's edge profile vs the
  border stroke ramp. Sheets/pins/crops: .claude/probes/K1395/out/24I*, tools k1431_*.mjs there;
  patient tool k1395_sheet.mjs (the stock k1387_sheet 60 s waits starve under current load)
- **K1432** · rp=gf smudges (muse_hash 5.88,8.50 extra 1243; 19.41,14.16 extra 752): composite()'s equal-depth
  tie blend smears dark into the fill where today's fill shows none; narrowing the window everywhere fails the
  bar (37 new wedges), so it needs a discriminator (K1407 c5; docs/design/K1407_c4_bar.md Handoff c4)
- **K1457** · every gf brief's Done list (Muse and agents) runs the ordinary-load guard: node
  .claude/probes/K1450/hold.mjs <url> <outDir> <profileDir> 60 250 5000 on ?3&xp=off&am=instant&rp=gf and the
  border link, no prp=off / snd=none; forced-frame probes missed a blink that stood since 2026-11-12
- **K1459** · K1431 follow-up: 25B's junction window (b42188db) is reverted in 0a4482e9: it met the ink count
  by dropping thread runs today's reveal draws as thin strokes (crop_def_f5_new.png, crop_jn_f4_new.png under
  .claude/probes/K1395/out/25B/). The next run's bar is per-thread, not a pixel count: each partly revealed
  run gf draws has today's stroke width within 1 px and no run today draws is missing; Handoff 25B's mechanism
  (today hands the fill to the fan rim inside the junction cut) stands
- **K1462** · rp=gf's cfg dashes: the weighted configuration mix of a ramping piece in member() / homeRamp
  fades the over outline into straight-ended dashes (90 finds, 3584 px, plus the 52 tie finds the reach window
  relabels ramp); its own stage after K1451 s2, same files (Handoff K1451,
  .claude/probes/K1451/out/tie_causes.png)
- **K1463** · rp=gf: a small notch where the pink arm meets the blue thread at ?3 (lower right of
  .claude/probes/K1458/live/zoom_a.png): the look's colour/fill, present before K1458, the field is clean
  there (Handoff K1451). Same-state sheet since K1530 (27A, state f9d72040, fades 0.14 and 1.2, today | gf):
  untracked .claude/probes/K1530/out/27A/k1463_sheet.png. Seen at 16x by the coordinator: where the pink
  tail fades under the blue thread, gf ends it at a harder lower-right corner and leaves about five single
  faint pink pixels along the blue thread's upper edge; today's has neither. Waits for the gpu_field slot
- **K1478** · rp=gf: the rest of K1436 s3's work list of screen faults (each tile viewed;
  .claude/probes/K1436/out/s3/worklist_named.tsv, sheets/worklist_h1_*.png and worklist_h0_*.png): muse_hash
  j81 wedge and stray arc (25.2, 23.5); g41_def_tw64 j148 smear plus three specks (13.0, 10.3; gfh=0 only, no
  gfh=1 capture) and j24 dash (25.4, 0.8); g41_def_tw42 j132 wedge and dash, j89 notch and dash; g41_ring_tw42
  j8 notch; lightpaper j29 wedge, j7 dash and notch, j27 smear, j23 notch and dash; muse_hash j144 tick. One
  bounded Muse run per site or cause once 26G and 26H show the pattern
- **K1504** · rp=gf j64 on Levi's link: a pinhole about 0.1 wide where chains 28 and 56 of one surface part
  (in the CPU mirror too, so geometry, not the look: .claude/probes/K1482/out/s7/j64_gm.png). Fill holes in
  one surface's union narrower than about a stroke width (Handoff K1482 s7)
- **K1514** · K1482 mask case at j55, j36, t70s: today hides those stretches with the over thread's
  silhouette; map the slot's over polyline and hO into frame coordinates against gf's window
  (.claude/probes/K1482/out/s11/mask.txt); waits on stage 12's check of the today reference
- **K1518** · rp=gf border look on g41_user_tw64 at x70 and x130: since 5dfb8810 the under thread's outline
  runs into the over's as a hard T with a ragged edge where the parent cut it short
  (.claude/probes/K1501/out/26M/tile_g41_user_tw64_x70_border.png, _x130_border.png, parent | fix; Muse viewed
  fill only). Same class as K1482's joint-side sites: judge after stage 13's rule
- **K1523** · rp=gf home build, land or drop (K1444's question 1, technical): branch
  worktree-agent-ad03e8b65a2afa540 (67d8d743, K1482 s5; parked since 2026-11-18, its bar FAIL: new 10, gone 7;
  stages 7-19 then took link A from 36 faulted to 22 without it). After K1482 s20 lands: one bounded Claude
  agent stage rebases it on that day's master and reads link A's sweep class table and the K1436 bar; land
  only if the faulted count falls with no new find, else delete the branch. Every spot it visibly changes gets
  a three-version sheet (.claude/probes/K1485/wide4.py layout)
- **K1565** · rp=gf cold compile (K1456): of the corner rules on master only the three corner loops in
  `layers` (label, arc, tangent) cost compile time over the floor: 14.7 s of the largest program's about 50 s,
  for 3,351 chars; master's program is 13.9 s over 0007c8df's (Muse run 27M, its handoff in
  docs/design/K1531_muse_batch27.md, tools `.claude/probes/K1552/`). Candidate: one loop over the corners in
  place of three, or per-corner terms moved to the table build; 0 px on the bar's scenes, compile seconds
  saved over the floor. A Muse fix run, once the ball's candidate (K1572)
  is decided (the bend look, K1559, closed 2026-11-21 with the look kept): all three work in the same loops
- **K1583** · rp=gf review page: all 21 test mazes, todays renderer beside the new one as labelled tiles, for
  Levi to mark every place still wrong in one pass (Levi, Nov 23: review page). Muse run 27Z7 captures; the
  coordinator builds and publishes the page, then files one fix item per marked place
  - owner: nobody since 2026-11-23: Levi stopped at A_3 b1 (not ready for a full review)
  - branch: mainline; last commit: `ad4cf2d96`
  - evidence: .claude/probes/K1583/ (review_tiles.py and review_page.py build the page from out/27Z7, untracked); page https://claude.ai/artifact/GX7vem1oaafgo3vsNQ9Yvk (175 tiles, new renderer only: todays renderer drew too faint in the capture recipe to serve as a reference)
  - next: republish the review page after K1584, K1585 and K1586 land, and only once the coordinator has viewed every tile first
- **K370** · Worker input latency, p50 (target 50 ms). Stage 1 merged (918c824): raw pointer
  input on; desktop means daily 118 -> 110 ms, knot 93; phone about 185 (before 4c7f4db). 50 ms
  needs fewer or cheaper substeps (K610, K316), main's drag frame under 12 ms (K611), and B.
  - owner: nobody since 2026-10-20 15:55 (merged; agent `aa8bfad6d1cc3d6bf` of claude session 91b19e11-7759-4638-ba60-4705b011b94f)
  - branch: mainline; last commit: `918c824`
  - evidence: `.claude/probes/K370/`
  - next: stage 2 briefed (`docs/design/K370_s2.md`); desktop half done 2026-10-21: the worker substep premium does not reproduce (daily +4%, knot +4% per substep; no lever built; Handoff in the brief). Left: the phone half in the Wave 5 window (re-measure post-`4c7f4db`, cpu6 clock, paused-render drag)
  - brief: `docs/design/K370.md`
- **K1624** · Carry K1315's ends bar (no ink past the over thread's outline, no dot, no stub) over to gf as a
  check: an under-tail-end class in .claude/probes/K1436/k1436_screen_scan.ts or the mirror probe
  K1433/eval_u.ts (gf_default_gate.md:139). K1315, K1045, K1049 and K1250 still name rp=outline, deleted in
  K1618: read them as gf
- **K1642** · rp=gf paper islands, what is left of K1631 after Levi's 'fine' on the slivers (2026-11-30):
  pinholes inside ink blobs (Nov 28 rows 3, 8, 9: A_6 2158,661; A_a 1254,1323; A_a 1788,171) and two odd
  places (A_c 1677,345 a grey smudge beside a junction; A_d 1048,860 a small closed loop of border). The mazes
  moved on 11-29 and K1632 landed since: recount on master first (finder: k1627-s3 worktree
  .claude/probes/K1627/)
- **K1645** · Main checkout node_modules was partly deleted 2026-11-30 00:51:52 by an agent's 'git worktree
  remove --force' on a preview worktree (the junction trap in probes.md) and repaired by hand by two agents
  (packages re-packed and sha-checked, @puppeteer copied from another worktree; .package-lock.json not
  restored; npm ls clean, build green). When no agent or Muse run is using it: 'npm ci' in the main checkout.
  Also: make the trap harder to hit (a scripts/ helper that removes a preview worktree safely, named in the
  agent brief template)
- **K1653** · rp=gf perf: each song note's site test (siteResolver -> pluckSiteTester -> leanFresh) runs one
  full update of every chain to test one; narrow it to the tested chain's slots
  (src/render/ribbon_renderer.ts, src/render/pluck_host.ts, auto_audio's siteResolver; K1648 s1 handoff,
  docs/design/K1648_s1_brief.md). Bar: 0 px and the same site answers
  - owner: nobody since 2026-11-30 06:21 (stage 1 stopped: exact but no effect live)
  - branch: k1653-s1, worktree .claude/worktrees/k1653-s1 (do not merge); last commit: `a73b01a03`
  - evidence: .claude/probes/K1653/ (livewhy.mjs first)
  - next: the doubled update costs about 1 ms a frame of 32 on the daily's design (13-15 ms a note). Stage 1's skip never fires live: flowTime moves between the note and the frame's update. Routes: run the site test in the frame's update at the same flowTime, or narrow leanFresh to the tested chain. Check live skips with livewhy.mjs before exactness. Small gain: after K1643
  - brief: docs/design/K1653_s1_brief.md (## Handoff)
- **K1705** · Cold load after K1456 S1/S2: S3 compile the 11 later gf programs two or three at a time (over 10
  min one by one today); S4 keep shader text stable when look constants change (each such deploy re-costs
  every visitor the cold wait). Idea needing a picture for Levi first: draw gf's plain form, then the look
  when it compiles (`__knotGfOpts.look = false`). Compare compiles only side by side in one Chrome (one
  compile swings 76-195 s with load). Pixel cold: 10.4 s to first gf composite (K1702)
  (docs/design/diag_1206_coldload.md)
- **K1708** · Default gate, in order (parity lane, 2026-12-06: gf draws everything today's renderer draws on
  the desktop, 22 rows / 31 loads on A_4, no fallback, recovers a context loss; hover/choice pulses not
  measured): K1424 route bands under gf (IoU >= 0.7 vs today's; first stage, agent), K1447 pulse mask, K1523
  home build land or drop, K1583 review page republished, cold first visit (K1456; 100 s vs 30 s bar), phone
  drag (K1701), gate 8 fresh profile, gate 9 flip. K1389: desktop looks and colours re-checked on c5a0d7bda,
  all match, only the Pixel run left. K1395: gf draws the burn tint now; the rainbow front differs (Q2
  pictures in out/s2) (docs/design/diag_1206_parity.md)
- **K1711** · Drag physics on dense links, the next lever after K1704's exact pass gave 1 %: a WASM narrow
  phase for applySegmentCollision (IEEE doubles, same pair order, so it can stay bit-identical; 74.7 % of A's
  drag worker). Bar: step_bench.ts A at most 0.8 of master's ms a substep, digests equal, goldens untouched; a
  brief first (docs/design/K1704_muse_brief.md Handoff, docs/design/diag_1206_dragcost.md,
  .claude/probes/K1704/)
- **K1742** · total compile time of all of gf's split programs against the unsplit set (K1456 S6 measured only
  the first picture's), and how long the last program set is ready after load
- **K1747** · Cursive: run the kit's climb.txt on J3NV (it measures J3N only) before any stage on sheet
  problem 4 (b/v/w dips; docs/design/K863_status.md)
- **K1762** · gf: corners whose border is not continuous (Levi 2026-12-09, phone screenshot of A_4 with gfh=1,
  'near the right side top quarter': 'corners not having continuous borders, but instead having both
  [adjacent] borders end with flat edges that don't [round] together'). His screenshot: main checkout
  .claude/probes/K1762_levi_1209_phone.png (untracked). Stage after K1456 S16 lands (same shader files).
  - owner: nobody since 2026-12-11 03:38 (stage 3 landed: the tcn setting, default sharp)
  - branch: mainline; k1762-s3 worktree kept (.claude/worktrees/k1762-s3); last commit: `d2843176f`
  - evidence: .claude/probes/K1762/s3/ (sheets in the worktree's out/sheets, out/sheets_s7)
  - next: Levi picks sharp, round or mixed in the border look (A_4 &tcn=mixed); then the fill look's rounding (the K1762-left item)
  - brief: `docs/design/K1762_s3_brief.md`
- **K1767** · K1762 spot 1 kind: at a T where a thread ends on another, the corner solve
  (src/render/gpu_field/tables.ts) drops the corner when its sag passes 0.35h (A_4: chain 54 on 62, sag
  0.467h), so the two border sides meet in a V. Idea: cap the radius at the sag limit instead of dropping;
  moves the tables pins and about 40 dropped corners on A_4, each to be viewed. Also: Levi's spots 2, 4, 5 did
  not reproduce on desktop; capture them from the phone's own state. Evidence: docs/design/K1762_s1_brief.md
  Handoff (branch k1762-s1).
- **K1769** · scripts/perf_lock.ps1 starves a waiter: twice on 2026-12-10 an owner released and another waiter
  took the lock within 1 s, ahead of one polling for 30 min; a hold also ran past 20 min. Give it a FIFO
  ticket and a hold-length warning. (K1762 s2 report.)
- **K1770** · K1456, Pixel: the first picture's programs cost 15.7 s + 13.8 s + 2.7 s at first draw on the
  PowerVR driver cold (loader gone 20-30 s). The lever is cheaper first programs or a smaller first-picture
  program for drivers without parallel compile, not the queue. Evidence: docs/design/K1764_s1_brief.md
  Handoff.
- **K1781** · Phone cold load after K1777's fix (cf1ef3f30): 7-14 s with no frame drawn while the main thread
  is free (inferred: first-drawn program compiling in the GPU process). gfx=quick is off without
  KHR_parallel_shader_compile; options: a quick tier that works there, or a cheaper first program
  (docs/design/K1777_s2_brief.md handoff)
- **K1784** · K1456 S23 left: quick first picture (gfx=quick) is 0.37-0.41 s over its budget (outline-point
  burial costs about 1.0 s of compile), so it is off by default; cut the burial's compile cost or re-measure
  after S25, then show Levi the quick/full sheets before the default flips (the flip is 80eb5491e on
  k1456-s23). Small faults left: grey nubs at D_1 j98 j41 j119 and A_4 j91, thick joins A_4 j19 j148, notch
  A_4 j37 (1740,578), hard-edged crossing shadows (.claude/probes/K1456/s23/)
- **K1787** · K1762 left: tcn round/mixed change nothing in the default fill look (seed 7, the daily: 0 px at
  every capped corner). Every corner the cap adds is a retry corner (kExt 1), which changes ink only, and the
  fill look paints coverage only (gf_look.ts LOOK_COMP_FS). For the rounding to show there a retry corner must
  fill coverage. Evidence: .claude/probes/K1762/s3/cpx.mts on k1762-s3 (e694ae3f7), sheets out/sheets_dy,
  out/s7b
- **K1797** · K931 computed joins, rule faults from s3's sheets: Y-to-u lifts by 0.02 pen (stage 2 joined it)
  and F's smooth entry misses by 0.02 pen (tier margin); D's 169 deg hairpin and O's entry arcing over the
  bowl (over-the-letter test, max cusp turn); I's tight hook; W cusp vs V smooth at a 6 u limit; long climbs
  after lowercase (McKay, LaToya, LeBron, DeVos); T depends on its neighbour
  (docs/design/K931_procedural_joins.md, Handoff in K931_s3_brief.md)
- **K1798** · K931 computed joins: precompute the joins per letter pair for the app (the Python prototype
  takes 5-20 s per entry); needed before K1249 wires capitals in (.claude/probes/K863/caps/procjoin.py)
- **K1810** · K1773 phone check: on the Pixel 11 confirm __knotCollision reads wasm/wasm and time A_4's drag,
  master against the WASM collision (the s3 kit .claude/probes/K1773/s3kit/ has no phone mode yet)
- **K1831** · WebGPU fringe tie-break: an unlabelled edge pixel takes its nearest labelled neighbour, and GL's
  bottom-up targets against WebGPU's top-down pick opposite sides at a tie (sign matches in 547/547 and
  684/684 channels); break the tie in screen order or by label on both backends, then rerun scripts/gf_same
  with BAR=eps (after K1805 s6, which fixes the marker layering)
- **K1832** · Closing a WebGL page of this build stalls Chrome's GPU process 20-116 s, usually ending in 'GPU
  process exited unexpectedly: exit_code=2' (6 of 6 GL page closes in one browser, k1805 s5b caprep1/seq1;
  WebGPU-only loads: 0 of 14). Inferred: the GPU watchdog (K1468's signature). Untested and possibly
  user-facing: master's live build and a real tab close. Find what teardown does (context loss with compiles
  in flight? the compile worker?)
- **K1835** · K1832 follow-up, live build 6ceb68c (2026-12-12, script-driven headed Chrome, fresh profiles):
  after closing a knotmaze tab the page in the other tab keeps drawing, but Chrome's own UI and the next tab
  open block 60-90 s (4 of 5 second-visit runs; GPU process exit_code=2 in 3); closing 3 s into a load gaps
  the other tab 15 s (2 of 2). Untested: a tab opened after a FIRST-visit close, gfb=wgpu, another WebGL site,
  Levi's real Chrome, what the GPU process does during the stall (trace). Probe and logs:
  .claude/probes/K1832/ (close_probe.mjs, warm_4..8.log)
- **K1836** · K1805: on the daily under gfb=wgpu one pass pipeline takes about 8.3 s to create and is ready
  0.8 s after the reveal ends (5 of 5; on A_4 it ends 0.5 s before): find which program and whether the rest
  form waits on it. And the WebGPU second visit is 0.7-0.8 s behind WebGL (2.24 vs 1.39 s), inferred from
  pipeline creation: a pipeline cache across loads, or fewer/smaller first programs (.claude/probes/K1805/s6/,
  Handoffs in docs/design/K1805_s6_brief.md)

## Residuals (known, not fixed)

- **K1638** · Never-sleeping drag gestures, torn-crossing group: after 7535b5236 the 81-grid's never-sleepers are 9 of 81 (master 28; a second seed set 13 -> 2), all with maxMove above QUIET_EPS - the standing limit cycle at a jnSep-clamped torn crossing (K1626 s7's tear). The parked-rider group (19 of 28, quiet but ridersPending > 0) sleeps now. Evidence: `.claude/probes/K1638/`; brief: `docs/design/K1638_muse_brief.md` (2026-11-30).
- **K1633 tip stall** · On master tip 692ce4098 the A_4 gf page bakes forever and never composites: `__knotGf.stats` passes 0 / composites 0 / switchedMs -1 after 90 s while gwMs grows (~21 ms a bake), draw13 sees no gf program draw. The fixed build 182fd21da at the same link composites (393 passes in 20 s). Landed after the 28B fix: K1636 a547b40e0, K1626 law 6e0487a9b. Repro: `.claude/probes/K1633/gfcheck.mjs` on `?4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&rp=gf` (2026-11-29, Muse run 28B).

- **K1548** · fade.mjs's dot rule (27C, 7a4869708) has no real control: Muse runs 27H and 27U could not make
  it fail 1de01c120, the build with K1460's dotted line, on fade's link or on link A (`LINKA=1` read,
  0b322645f: both rules count the same on all three builds). Rule unchanged; a control needs a capture where
  that build visibly draws the line (handoffs in docs/design/K1531_muse_batch27.md)
- **K1537** · After a WebGL context loss and restore the glow ring around the start marker is missing. Seen
  once, 2026-11-19 17:42, build 650aac4fa, in the fill drag check (.claude/probes/K1458/dragcheck.mjs, link
  `?3&xp=off&am=instant&prp=off&phw=0&fw=0&bg=none&snd=none&fl=1.2&rp=gf&gfh=1`): the probe Chrome's GPU process
  restarted during a cold gf compile (K1468; crash dump 17:42:07), the page error `Cannot read properties of
  undefined (reading 'stats')` followed 26 s later (gf disposed and rebuilt), and from then on the dragged page
  differed from a fresh load by 1672 and 1600 px, all in one ring at device px x 745-826, y 78-159 (css 372,39
  to 413,80), levels <= 28, threads 0 px. Not established: which sprite it is (first suspect: the walker's glow,
  fabric_maze_renderer.ts `WALKER_GLOW_TEX`, a canvas texture cached at module level), whether today's renderer
  loses it too, and whether it is the app's or the probe's (the probe pins `advanceClocks`, `paintClock` and
  `pulseBorn` on a renderer the restore may have rebuilt). Repro to try: lose and restore the app canvas's
  context with `WEBGL_lose_context`, then compare that ring with a shot from before. Muse run 27G is queued for
  it (docs/design/K1531_muse_batch27.md, 2026-11-20): it tries that repro first (numeric: the ring's px against
  the shot before the loss). Evidence, untracked in the coordinator worktree
  .claude/worktrees/agent-af52b1a95572b7c1a: .claude/probes/K1524/flip (dcf_marker_stops.png, dcf_diff_1.2.png,
  dcf_diff_0.14.png, dcf_diff.py, notes.md, the two GPU-process dumps)
  27G (2026-11-20, 47 loads, docs/design/K1531_muse_batch27.md): a loss on a settled page restores at the
  floor, 10 of 10 (5 gf, 5 today); an early loss breaks far more than this sighting showed (K1550: the marker
  itself gone, the whole 91x91 box at levels up to 234, 14,107 px outside it). This sighting's own shape (a
  thin ring, about 1,600 px, levels <= 28, the marker still there) and its `stats` error appeared in none of
  the 47, so it is not reproduced, and whether K1550's fix covers it is not known; run 27K reports any load
  that shows it.
  Second sighting 2026-11-24 12:51 (K1600): the same check on scratch build 6764cc1fa, the same ring, the same
  1,672 and 1,600 px, the same `stats` error, a GPU-process dump at 12:51:55.
- **K1536** · rp=gf: a Node build still leaves the second corner try OFF (tables.ts `GF_KRETRY` reads env
  `GF_KRETRY=1`) while the page has it on since K1524 (650aac4fa, frame_loop.ts sets `__knotGfKRetry` unless
  `gfk=0`). So every Node probe and the K1436 bar's mirror scan need `$env:GF_KRETRY = '1'` to match the page,
  and test/render/gf_k1482_switch.test.ts pins the Node default off. After K1482 stages 26 and 27: make the
  Node default match the page and re-freeze the pins it moves, or remove the `gfk` switch
- **K1130** · K309 inject probes: a run's first normal screenshot can come back dark and nearly blank (round 2026-11-02 rimSeam, 3848 bytes against 628314; round 2026-11-03 handoff step 3b). Take a throwaway first shot, or shoot each state twice and diff the repeat, before believing a pair.
- **K1048** · K1040's probe gaps (`docs/design/K1040_s1c_handoff_pops.md` F5; `K1040_s1d_corner.md` F1, Handoff 5):
  q5holes skips a hole with a partly OWN rim; q4's g41 crop holds no ink on the g41 rings; the free ends' oracle
  column is K900's census (fe_own.ts is like for like); omega_rate.ts, corner_ab.ts, omega_census.ts import stale form Bs.
- **K1047** · Scene changes in K1040's recordings: a chain resampled (48 pops / 728 px) or a junction's arms
  changed (5 / 54) between frames, and form B can't be continuous across them
  (`docs/design/K1040_s1c_handoff_pops.md` F3). In the app, does a resample visibly move the outline? (K992)
- **K1046** · Form B's residuals (`docs/design/K1040_s1b_holes_fades.md` ### Residuals): R2 a tie jump inside
  one top, R3 sliver fills' bound and evalPoint's rV, R4 the ω fade's width in motion (0.05h approved; S4b),
  R5 #1's unattributed px (156 after S1d, its F5's +9: `K1040_s1d_corner.md` Handoff), R6 q4's outer/none px on def.
- **K1000** · K868 label: V's folds and live/unsolved flips (class 1) still pop. K1040 carries it (F3's fades) and it
  closes at K1040 S4b. Stage 1's continuous caps landed with K992 in 27a183b9 (`K1000_continuous_caps.md` ## Handoff).
- **K1002** · K868's corner balls are never checked against other threads (master, b16 and c17 alike): a large r can
  enclose a neighbour (j139/2 t23: chains 46/84 sit 0.82-0.88h from q inside b16's 1.80h ring), which shows only once
  the neighbour reaches the fill between the arc and V. `K992_s2_continuous_stops.md` G2 (branch `k992-corners`).
- **K1003** · K868 label: a V apex can draw as a fan of white hairlines (c17 at the neighbour's apex by j139/2 t23;
  master at another corner). Stage 2's census never attributed it; untraced. `K992_s2_continuous_stops.md` G2.
- **K954** · K940's probe caveats: `ydiff.ts` lists a self-crossing by its first pass only (`yjudge.mjs`
  inherits it; d4's x252); the census prints #16 stretches without a point (K934's `at_s.ts` finds it). `.claude/probes/K940/`, `.claude/probes/K934/`.
- **K957** · K868's free-end check (the runs count, K934) misses site I (an overshoot tail shorter than the
  inner ring), a V under 0.45 rad, an L joined by an arc 0.35W inside the ring and an L filled solid past the
  inner ring; spur ends (site F, u3) are invisible to both counts. `K934_recount.md` step 1, `.claude/probes/K934/`.
- **K958** · K868 extent part's residuals (K934 step 3, `ext3/`): a crescent sliver at muse_hash (20.30, 1.40);
  an island under K955's free end (m4); a lens wedge with a free end at g41_def_tw64 (0.90, 14.40); a notch (r1);
  spur ends (u3); a 1 px hairline island at g41_user_tw64 (9.79, 12.93).
- **K966** · K868 with `labelInk` on: the ink ignores the thread reveal, fog, the appearance reveal and plucks, is one
  low-contrast colour over every layer (S3a3), and cuts or crosses the trail. Fix before the flag becomes the default.
  S3a2's and S3a3's handoffs; `gp7/`, `gp11/` crops on `k868-s3a`.
- **K967** · K868's label app fixes ctrlArc at 0.47 and the corner radius at 3, and its camera assumes no rotation
  or pivot; the panel's labelInk checkbox does not refresh after the 255 fallback. S3a2's handoff on `k868-s3a`.
- **K972** · K868's band ink against the oracle (S3a3 R1-R3): tube-against-tube switches are not found (twist eyes;
  g41_user_tw64's V diagonal), small closed islands are missing (sheet K a1), and loop tips draw an open hook where
  the oracle closes a teardrop (d1; K910's free-end rule makes the teardrop right). `K868_s3a3_ink.md` ## Handoff.
- **K973** · K868's band ink against the oracle (S3a3 R4-R6): a line along a tube is missing inside a loop (def at
  26.225, 1.436); junction ticks are missing (sheet K c1, c3) and junctions get extra segments (64 cells on the tw42
  user scenes); more free ends than the oracle on 11 of 12 scenes (def 27/1, muse_hash 75/10). S3a3's handoff.
- **K974** · K868 probes: S3a2's `label7` has no def row; the dev server's build stamp shows the SHA at the server's
  start, not the current one. S3a3's handoff (K320's budgets landed in S3a4).
- **K982** · Cursive K944 leftovers: loop crossings are recorded, never read; Inkscape's rewrite loses up to 4.4e-4 u.
  J1 fixed "fox" and p's entry turn (`K980_cursive_local.md` ## Handoff).
- **K977** · Cursive v5.8's leftovers: b's bottom notch (1.77 -> 0.46) and z's descender notch (0.43 -> 0.25) still
  show; b's upstroke has comb steps at two nodes (unmeasured); k's peak rose to its fair's own 2.71; f's hook keeps
  three nodes about 13 u apart (the font's shape). `K969_cursive_v58.md` ## Handoff; `work16/combs/crops/`.
- **K978** · Cursive's few-node writer has no guard against very short control arms: b's v5.7 spike at 568 u came
  from a 4.3 fu arm (v5.8's jump weight removed it; nothing guards it). `fewnode_k969.py`; K969's handoff.
- **K951** · Cursive v5.4's residual: b, f, p, v, o, s and w end without a final tail, as the font's do (v5.5
  fixed the titles and the rerun order). `.claude/probes/K863/trace/NOTES.md` ## v5.4.
- **K947** · Cursive v5.3's residuals on v6.8 (22L): f's after_o and after_b frames still share a node
  (s 787.2 fu); `bodies.json` is 3.0 MB (was 4.5); the ot crossing is gone. `K930_cursive_smooth.md`
  ## Handoff; `.claude/probes/K863/audit_22l/SUMMARY.md`.
- **K936** · K922's residuals: what holds an arm 7h+ under "part"; d1's crescent stub; #5's band (a spike under
  depth, a notch and an end under the extent); g41_user_tw64's free ends 20 to 23; #14's crossing whose passes
  never overlap. `K922_junction_extent.md` ## Handoff.
- **K933** · S3's open inputs from K923: the uniform LOD's look (facets on kink loops, twist eyes?);
  the packed label's budget (255 chains and clusters, 2048 s steps, 32 z; no fill/cap/closed flags);
  stand-in switch strips; no view culling at 6x. For the S3 brief; `K923_s3_bench.md` ## Handoff.
- **K914** · Root pages (`#glyphs2`, text in the first scene) also link plain `section-rgb` in wave
  1, unused: desktop cold first frame +0.1 / +4.8 s, phone none; decide `rootPaint` before wave 1.
  K620's probe link is now `7&txt=ai#glyphs2`. `docs/design/K905_root_glsl_gate.md`.
- **K892** · G3-1 costs the Pixel 11 +24.5 to +48 ms of render sync (K156 round 2026-10-27); K893's hand
  revert (`k893-g31-revert` 197c0a2c, not clean, never merge) wins 14.5 / 15.9 / 11.2 ms. Kept until K868
  settles the gap search (Levi, 2026-10-27), then port the revert or replace G3-1. `docs/design/K156.md`.
- **K877** · K868 oracle residuals: 1 of muse_hash's 342 corner solves fails (j58/1, no V: K883); #2
  fails acute r=0 corners by ε·cot θ (0.017, 0.027 px); 0.0038h of a −0.0061h clearance unattributed;
  inset match ±0.022h on polyline arms; kink's 1x #5/#9; long renders' vitest RPC timeout exits 1.
- **K836 follow-ups** (Levi look needed, 2026-10-23): (a) the i stem still shows a step/flap at J and the K843 flare magnitudes (peak 6 GU, len 30/34 GU) are first guesses - tune by eye at xh2/xh3, incl. the flat dead-end cap. (b) In border mode the i tittle draws as a serrated ring with center speckles (aib still); the fill look is a clean disc. (c) Pale seam discs: K1220 (stills `.claude/probes/K836/`, `.claude/probes/K843/`).
- **K834 follow-up**: the stuck-on-loader report - the keep-loading flag is localStorage (`knotmaze.loaderStays`), so Chrome's clear-cache alone does not revert it (clear site data does); the K834 gating should keep the panel reachable under the permanent loader, but the real-phone panel-not-shown case (short landscape sheet) was never reproduced - retest on the phone.

- **K413** · The phone lock (`.claude/probes/agents/phone_lock_take.ps1`) is one line, owner | time |
  what, with no waiter field, so the briefs' "release it between items when K290 or K395 waits"
  never triggers (K7 s7 handoff). Add a waiter line, or drop the rule; claude-config CC62.
- **K416** · `docs/design/K5_K6_split.md` is stale beyond §2.3 (R1 updates its table): §1.3 ranges
  (0810b6a), the strip block, §5.1 pins (`paint_explore.test.ts`, `paint_ring_lap.test.ts`), §5.3
  and §6 sequencing, `__knotRenderer`'s move to `src/app/probe_hooks.ts` (K5 R1 brief).
- **K417** · R lane vs the probes (K5 R1 brief): ~80 probes call the sampling helpers through the
  renderer and break as R moves them; the probes that edit `ribbon_renderer.ts` are K425.



- **K271** · The turn telegraph is unchecked under K76's thread reveal:
  `syncMinotaur` hides the minotaur until `revealQuery` >= 0.98, but its
  line may still draw over hidden thread. For K76 2c (K257 (2)).
- **K266** · The hover rim's short-run limits (K248): runs under 2 x rimGap never glow, and a short
  run lit under a crossing's over thread shows nothing; `census_rim.mjs`'s open-chain terminal
  sample (k = 235) reads a probe triangle. `docs/design/K111.md` ("Stage 3 handoff").
- **K267** · Stale `highlightMode` mentions after K248 in `docs/design/` (K76, K76_reveal_mode,
  K174, K193, K198, levi_notes_2026-10-13), and v4 `.J` probe links in rules files (gameplay-motion,
  probes-phone, render-pluck, probes.md (K80)), play links in K174, K180, K198, brief templates.
- **K262** · K132 (530dfdc) broke two harnesses: K80's `.claude/probes/K80/lib.ts` (removed
  `codecDefaults(3)`; see `.claude/probes/K174/rt/rt_lib.ts`) and K100's `vite.fogdaily.config.ts`
  (removed `DAILY_V1`). K114 fixes its copy (`docs/design/K114_burn.md`).
- **K258** · K76 s2a's residuals: (a) in flight, KPAINT items are redeclared per frame and the
  per-slot refs shift (check `lastPaintUpload` in 2d); (b) so is growth, 0.45 s after each arrival;
  (c) the model is probe-only until 2c. `docs/design/K76.md` ("Stage 2a handoff", "Residuals").
- **K276** · K76 s2b's residuals (a)-(e): a visited END at growth 0 shows nothing at its tip; the
  census may miss a long shallow gap's far end; the mode-off-again failure is unexplained; mode-on
  costs are up slightly. `docs/design/K76.md` ("Stage 2b handoff", "Residuals").
- **K278** · K74 s2's residuals: (a) done in 83d4405 (H1 exit guard); (b) generation ~30% slower; (d)
  heart and ring designs cut no bridges; (e) H1 can shorten the optimal route; (f) ad7f030 says
  codec 108, it is 117; (c) done 40f74d1..dea013f. `docs/design/K74.md` ("Stage 2 handoff").
- **K285** · Citation details K277 left out until a record confirms them: Jakobsen's venue, Müller
  et al.'s volume and pages, Jaffe and Smith's pages, the Elias DOI, the editor of Perlin's course
  notes. `docs/design/K274_K277.md` ("Stage 1 handoff").
- **K281** · The burn race's s1 residuals (K114): (a) `drawFire` costs ~2.5 ms a frame; (b) it
  ignores K76's reveal; (c) char stroke draws over crossing gaps ((a)-(c) wait for s3's shader
  look); (d)-(h) small (c014a83: codec is 118-120). `docs/design/K114_burn.md` ("Stage 1 handoff").
- **K254** · K193 s1's phone-pass residuals (`docs/design/K193.md`, "Stage 1 handoff"): (a) desktop
  `-Dry -Looks scripts/phone_pass/looks.example.json` unrun, check `looks_report.json`; (b) docked
  landscape unverified (`-Viewport portrait`); (c) is K234.
- **K246** · K174's residuals (`docs/design/K174.md`, "Stage 1 handoff"): pace links unclamped (old
  `mhp=25` = 25x pace); K80 rt probes (`.claude/probes/K80/rt/`) lack K132's `rt_lib.ts` fix;
  `rt_chase.mjs` uses OS temp (fixed in `.claude/probes/K174/rt/`); panel labels clip `mino*` keys.
- **K242** · K191's residuals (`docs/design/K154_K169.md`, "Stage 2 handoff"): the fan program's GPU
  cost during fades and stage 1's phone hash cost are unmeasured; the tap-time fade-out and a full
  web restored on load are unit-tested only; the knot and fog A/B against stage 1 was not rerun.
- **K236** · K145's hover glow, now K248's rim: a pluck's overlay hides it (`pluckColor` has no
  across coordinate; fix: an across varying in the overlay strip and mirror compose). Other gaps
  settled in 46115c6. `docs/design/K111.md` ("Stage 3 handoff"), `docs/design/K93_K145.md`.
- **K232** · Round 2026-10-14b (K156): the default link's load (`?b.J`, d402ade vs f2fc583) is
  borderline worse: p95 33.4 -> 50.0 ms, first sleep 18.4 -> 19.6 s (2 reps). Rerun with 3 reps once
  the floor matches (K193, K195, K197); pre-worker numbers. `.claude/probes/rounds/2026-10-14-48da84d/pass/summary.md`
- **K230** · K92 did not check the badge's last fit level (bare icon) with the panel open; its phone
  checks were desktop emulation, so K156's next phone pass covers K92 (`gameplay-badge.md`). No
  phone look reaches the badge's fit levels at 411 px: use an emulated narrower viewport.
- **K226** · K98's spider glyph and role have no mesh (`MeshRole` excludes
  it in `src/render/marker_glyphs.ts`) until K114's call 7 decides what
  the spider marks.
- **K223** · Tooling after K198: K149's `.claude/probes/K148_K149/probe.mjs slack` checks the old
  0.3-screen rule and fails by design (`.claude/probes/K198/pan.mjs` replaces it); K173's
  `scripts/split_rules.json` still anchors on the old FIT CAMERA PAN SLACK entry.
- **K222** · K198's maze edge leaves out the win ring (~5 px past the disc), the head's glow and the
  minotaur, and the range ignores the panel's height (`docs/design/K198.md`, The calls).
- **K221** · K198's range reads the maze's right edge, which creeps while the knot settles (~0.3 fit
  px per 200 ms): at the left limit the gap to the open panel shrinks 0.2-1.2 px
  (`docs/design/K198.md`).
- **K220** · Tooling: K75's `census_fan.mjs` misreads routed joints since K81 (`fieldProbe.at`
  without `px` and `strip`: 0.21 where the fans agree to 0.006). Use K169's `census_k81.mjs` or
  K93's `census_k81h.mjs` (`.claude/probes/K93/`); fix or retire it.
- **K217** · K93's trail split is placed linearly in ctrl but the trail measures lattice length and
  the paint is linear in arc, so the fade start sits slightly off; a fading part under a pixel
  blends at the split (`docs/design/K93_K145.md`, Stage 1 handoff). Pre-existing.
- **K216** · The rules split's hand-kept parts: `docs/lore_index.md` and
  each area file's topic list are maintained by hand, and 26 design docs
  still name the area files, one hop from the topic (`docs/design/K173.md`).
- **K214** · `particle_system.ts` and `forces.ts` still attach 30.8 KB of
  lore after the split: all the physics lore is about them, so only
  trimming the text would cut it (`docs/design/K173.md`).
- **K208** · `restoreYarn` keeps its own copy of the travel-direction
  rule; it could share `travelOrder` / `moveEnds` (`src/render/fog_arc.ts`,
  K100).
- **K206** · A restored attempt stamps its fog right after the intro, while the threads re-settle,
  so with physics it differs from the live fog (IoU ~0.96). Option: stamp after the first sleep
  (`docs/design/K100.md`, Stage 1 handoff).
- **K205** · K120's leftovers (`docs/design/K120.md`): the follow camera doesn't keep the dot clear
  of the move pad (K148, K149); small maze at the phone's fit zoom; a 411 px toast can overlap the
  pad; an arrow after clicking the panel's empty area still moves; a hold could loop runs.
- **K197** · The phone's load settles later over af88b89..d402ade (K156, 2026-10-14): first sleep
  8.0 -> 19.3 s, p95 33 -> 50 ms; likely K147's settle budget (23bccd4..b1897da): attribute with the
  frames phase `-Base 23bccd4~1 -Head b1897da`. Is 19 s acceptable? Levi's call. Pre-worker numbers: remeasure on the K7 host first.
- **K190** · Unmeasured costs from K154+K169 (e03bbd2): the new hash adds 37-60% to the drifting
  backgrounds on the desktop; the phone and the fan program in a web fade are unmeasured. Measure at
  K79's K52 phone gate, vellum-drift first (`docs/design/K154_K169.md`, "Stage 1 handoff").
- **K195** · Phone pass gaps (K156 3c, `docs/design/K156.md`, "Stage 3c handoff"): noise floor is
  one 3-rep A/A pass for `-Moves 0,7,13` (rerun if orientation, phone or load changes); knot-mode
  render swings 7.5-20.5 ms in A/A; K80's indicator look never tapped. Fixed: K193, K253 (54ef27a).
- **K196** · K180's crossings options at phone scale: `ride` and `pinch` leave most taps unreadable
  in the census (dense `ride` 93.8%, fabric `pinch` 71.1%); `through` reads best
  (`docs/design/K180.md`, "Stage 1 handoff"; `.claude/probes/K180/`).
- **K123** · `.claude/probes/K10/phone_bench.mjs` drives the first visible `http://localhost:` tab
  on any port, so it can navigate one of Levi's own tabs. Use `.claude/probes/K79/phone/bench.mjs`
  (ports 5371-5374 only), or filter by port.
- **K124** · Marker gaps keep their CPU reveal gate, so they still pop
  during the reveal (pre-existing; G2 agent a7d1f998's report,
  2026-10-12 18:43; from the LEDGERS inbox).
- **K131** · Phone probe kit (`.claude/probes/K79/phone/`, untracked): `drift.mjs` and `frames.mjs`
  take slow full-size PNG shots (10-25 s; use JPEG or clipped); `bench.mjs`'s `thermal()` reads the
  stale temperatures block (`.claude/probes/K81/phone/lib.mjs` reads the live one).
- **K11** · Ring + gridAlign: buckles lopsided below strength ~1.8e-3,
  wanders without sleeping at 5e-4..1.6e-3, never sleeps at ga=1.
- **K12** · Shaped-lattice sleep failures: star with e-w anchors sleeps on 6/8 seeds; K46's scans at
  gs 20-24: star 4/60 never sleep, tree 4/60, fish 2/60; heart, ring, rect clean. The circle at gs
  18 with n/s anchors: 3 of 7 seeds never sleep. Repro: `?4.c&shp=circle&sa=n&xa=s&am=instant`.
- **K62** · The `branchDensity` and `fourWayFraction` rows do nothing at the default
  `junctionSpacing` 2 (K46 finding; K74: 0.2-0.6 and 0.4-0.7 build the identical maze). They look
  broken: rescale, relabel or hide them; `junctionSpacing` is the real density knob.
- **K13** · Post-violent-play loud attractor at fat params (the open P3
  problem; fingerprint in `.claude/rules/physics-collision.md`).
- **K14** · Latent seam-window wraps on open chains
  (applyTransversality's window, the slide/project windows,
  updatePassCover's +-12 slots): agent-measured, unfixed.
- **K16** · Settle is slow: 100-190 ms/frame at gs 18, 7 sim-s in 14 s on the phone (sleeps at ~5
  sim-s since K63). K279's wake check (`.claude/probes/K279/wake/`): every wake (drag, tap, bare)
  spirals to the 100 ms cap. K162 (4): do drags get K147's budget? K7's worker is the full fix.
- **K65** · Low-gridAlign knots (`ga=0`) creep under the quiet threshold (a fresh settle ~1.5 world
  over ~50 s, a cinch up to 0.9 world/s) and every sleep gate freezes them mid-creep. A
  net-displacement test would catch it but keep them awake for tens of seconds. Related: K11 (K63).
- **K29** · Boxed kinks at tw 0.64: 3 of ~152 kinks (8 seeds) rest at 0.56-0.78 thread widths of eye
  hole, boxed by a fused joint and the 1.6 corridor floor; eye pressure 2.6, 2.8 doesn't lift them;
  smaller since K41. K49 is the size decision. `.claude/rules/physics-kinks.md` ("KINK EYES").
- **K30** · Very wide threads (tw >= 0.72) never sleep, standing riders; after K41, 7/8 seeds sleep
  at tw .72 (was 4/8). Seed 1q2w3e's kink X360 cycles material through its crossing at mv ~0.09;
  turning eye pressure off doesn't stop it. The slider reaches 0.8.
- **K50** · The riders gate measures overlap before the fusion snap, so
  a resting overlap of up to about 0.04 at joints can go unflagged;
  measure the end-of-substep state instead (K41 agent idea).
- **K59** · Two visible windows with interleaved moves on one daily end with the last writer's
  attempt winning: a tab adopts a newer saved attempt only when it comes into view. Adopting on the
  `storage` event fixes it but rebuilds the other window (intro included) on every move.
- **K54** · Background contrast varies with the palette: ember roughly
  halves mist's (luma spread 11.4 -> 6.1). Normalizing the accents'
  brightness would even it out.
- **K51** · Knot-mode braids: where one pass sits between two twist
  twins, the two ratchets still clamp one after the other. K41's
  ratchet-intersection rule could apply there; no failure seen yet.
- **K26** · Plucks at tight loops, zoomed in: only the concave side of the swing is capped, so a
  loop's eye gets a slightly ragged, enlarged rim during the ring. A symmetric cap fixed the eye but
  lumped every hook's outer blur at normal zoom, so it was rejected.
- **K27** · Plucks near junctions. Lobes inside a junction's fillet-web footprint (~1 world at cr 3)
  keep their base intact, so they ring as a crisp thread with a halo rather than a blur, as crossing
  footprints already do.
- **K42** · Silhouette-level cyclic overlaps: three ribbons over one pixel, each over the next (user
  links x170/x93 after repeated cinches, x134/x135). G1's per-pixel protect can't break a cycle; it
  needs a per-pixel winner.
- **K43** · A fused tail riding its host (user link tips 0/1) is still
  sensitive to draw order. Predates G1.
- **K44** · Probe tooling quirks: the gap census drifts between captures of one frozen state; a hold
  probe must move past the 4 CSS px tug threshold (df373b5; `.claude/probes/K41/` moves 12 px); A/B
  at `fw=0`; pair `phy=0` builds on one side of K63; 4x throttle is for ratios.
- **K95** · Below about 340 px wide, the mode badge drops below the
  hamburger and covers the header of an open panel (K73; the fit levels
  are measured in `.claude/rules/gameplay-badge.md`, MODE BADGE).
- **K103** · Below 10 fps the fit camera, moves, paint clock and pluck overlay still slow down
  (fixed fit ease; `tickAnim`, paint and `tickPlucks` read Pixi's capped `deltaMS`). K96 (a24f104)
  moved only the follow camera. Since K101 (a913d58) a note's string trails its sound.
- **K106** · A dark spike inside a hook's tight bend while it rings (the
  ribbon's inner corner). Present with the base collapse off, so not
  K77's: `.claude/probes/K77/out/s2r/s2r_hookspike.png`.
- **K107** · A dark "X" at the center of big knot-mode attack-lobe blurs,
  also present with the collapse off:
  `.claude/probes/K77/out/abknot/sheet_zoomL.png`.
- **K133** · Crossed join bridges: plans built before K110 can hold two crossing join bridges (108
  plans, 20 dailies); K110's joins skip such a splice, older code doesn't. Fixing moves those plans;
  first see whether a crossing reads wrong (`.claude/probes/K110/verify_run3.txt`).
- **K136** · A gs 6 tree maze with dead ends never sleeps (140 s of sim) on 70dbc6c and ade3537
  alike, so not K110's doing; maybe the K13 attractor. Repro `?12l&gs=6&shp=tree` (K74's agent saw
  it at the new defaults too); `.claude/probes/K110/sheet/results_run1_tree_awake.json`.
- **K142** · The A/B harness's first case in a fresh browser can read nonzero (1 of 11 runs: K79
  B2b's `none_desk`, specks on thread edges); cause not found (a cold server or GPU cache?). Rerun
  before trusting it; a warm-up case is untested (`docs/design/K79.md`, "The 18/19 run").
- **K143** · Vellum's fibers read as long crossing hatching near scale
  2, the slider's max (K129; merged in bbd71dc). A look for K156's phone
  pass (sheets in `.claude/probes/K79/out/view/`).
- **K150** · Probes clash across agents (fix: claude-config `rules/lessons.md`): one Chrome profile
  (`scripts/diag_screenshot.mjs`), TEMP builds unless `-Root` (`scripts/preview.ps1 -Ref`, K156 s1,
  46019dd), tmpdir profiles (`scripts/bench_frame.mjs`, `probe_gpudraw.mjs`).
- **K157** · K79 B's color rows on the phone (B3): accent 3's picker opens 8 px below the viewport
  until the panel scrolls, and a second tap on a swatch doesn't close Tweakpane's popup (check the
  older color rows too). `docs/design/K79.md` ("Stage B3 results").
- **K158** · Switching a design to custom colors isn't
  byte-identical: up to 2/255 on 5.3% of a strip (suspected: hex rounding
  of the design's colors). (`docs/design/K79.md`, "Stage B3 results")
- **K159** · K79's probe residuals: the `__knotSetBackgroundParams`
  hook doesn't sanitize its input; B2's sheet script has a first-frame
  wobble; B3's mist A/B got 1 rep of 3. (`.claude/probes/K79/`)
- **K163** · A first-frame hitch after load: two long tasks of about
  1.6 s, likely shader compilation; compile behind the loader instead.
  Found by K147 (`docs/design/K147.md`).
- **K164** · At 4x CPU throttle, rendering alone costs about 76 ms a
  frame, so the intro stays slow there whatever physics does. Found by
  K147 (`docs/design/K147.md`).
- **K166** · K81's render residuals (`docs/design/K81.md`, "Residuals to report"): the pluck overlay
  draws over the gold band; band edge cases (cover cap past a non-route arm, varying-width ribbons,
  non-adjacent routes, skipped wedges); setPaint runs a frame ahead of tickPaint at a tap.
- **K167** · K81's fan costs a +0.055 ms floor (+0.34 ms, about 9%, at
  15-20 moves); the early-out and the strip trim were deferred
  (`docs/design/K81.md`).
- **K168** · K81's untested ranges: more than 20 routed records, zoomed in, and a full web on the
  phone (the gate walks the cheapest route, so a full web was certified on the desktop only). K156's
  looks can cover some.
- **K172** · K156's screenshot sheets have no text labels, and its drift
  looks show drift only inside the intro window (3c checked the speed-8
  looks on the phone: they show motion).
- **K175** · K80's UI gaps (113ae4d): a queued tap has no visual; the
  choice pulses go quiet during a move; the bull glyph is a placeholder
  (K98); its off-screen indicator ignores `finishIndicator` (K84).
- **K176** · K80's entrance-tail trap: after losing a player on the
  entrance tail, the minotaur pauses at that tail's junction and catches
  them about 3 s later (`.claude/probes/K80/rt/results.md`).
- **K181** · K104's residuals: the phone's "can't tell" share stays high in fabric and dense (26%,
  41%); sound-only and hide-zone taps show only through a cue; G1's soft edge shows the under ribbon
  at 80-90 degrees. `docs/design/K104.md` ("Stage 1b handoff", "Stage 1c handoff").
- **K188** · K140's residuals (`docs/design/K140.md`, "Stage 1 handoff"): a solve restart drops the
  pieces since 4b17c554; the open desktop panel covers the spray when the exit is at the lower
  right; the rain takes 5.5-6.2 s to fall out, longer below 10 fps.
- **K189** · Fabric at defaults never rests: while music mode's auto plucks ring (the default
  sound) every frame draws; with sound off, the flow and choice pulses still draw at K6-3's
  30 fps cadence. K140's 10 ms of JS a frame predates K6-3: measure on the phone first (K156).
- **K287** · K268 s1 residuals (a)-(g): full proof sweep unrun; MAX case and an over thread's tip
  lack GPU checks; no mode-off A/B after the K114 rebase; phone slot proof needs `__knotExplore`
  (K156 10-14c census passed). `docs/design/K268.md` ("Not done in stage 1", Calls).
- **K289** · K279 stage 1's last residual: (g) no webm clips of the plucks.
  Stage 2 closed a, c (a cull, not a bounded filterArea), d, i, j and k; (e)
  is K368. `docs/design/K279.md` ("Stage 2 handoff").
- **K295** · `.claude/probes/K155/probe_stars.mjs` is stale: it expects 4 rules lines in the stars
  popover (stat lines follow since K274) and today among the History rows (own row since K146). Only
  `.claude/probes/K80/turns2/banner/probe_stars.mjs` is fixed.
- **K300** · `scripts/phone_pass.ps1`'s `-Moves` default 0,7,13 now hits the finish (K74 s2: `?b.J`
  solves on move 12), so fabric@13 times the stars and confetti. Change it to 0,7,11 with the next
  A/A (K253's floor). `docs/design/K156.md` ("Round 2026-10-14c handoff", Step 7).
- **K301** · The phone pass tab flips from 411x753 to 412x755 CSS px after its first tap or move
  (K193's CDP emulation), shearing same-state baselines and crops (K279's run 1 was invalid). Cause
  unknown; re-pin after a tap. `docs/design/K156.md` ("Round 2026-10-14c handoff", call 6).
- **K303** · 48 probe files freeze the sim with the `__knotPS().step`
  patch, which a worker will not honor; K7's stage 4 ports the
  load-bearing ones (`docs/design/K7_worker.md`, "Design handoff").
- **K304** · `.claude/probes/K73/probe_follow.mjs` calls
  `__knotExitPointer`, which no build defines (found by K7's design).
- **K305** · In the daily's intro, k7_frames' frame-callback p50 (24.7 ms) exceeds its rAF-interval
  p50 (18 ms), unexplained; K7's summaries report fps, interval p95 and render alone
  (`docs/design/K7_worker.md`, "What was measured").
- **K315** · `__knotPhys` calls `sys.readSlideStats()`, which resets the counters it reads; under
  K7's mirror it needs the diagnostic bridge or a worker-side count (decide in K7 s2 or s4).
  `docs/design/K7_worker.md` ("Stage 1 handoff", "For stage 2").
- **K319** · ANGLE's Vulkan backend lacks `KHR_parallel_shader_compile` (K307 s1) and phones may
  too: K307's warm-up then links blocking and stalls for the longest compile (section-rgb, ~2.8 s
  cold on D3D11). The phone's answer rides K156's next pass.
- **K342** · The snore link (K325) is verified on desktop Chrome, and Levi heard it on the phone's first
  touch (2026-11-03, K1110). Unchecked: Android Chrome (the touch delay's feel, a tab switch cutting the sound; rides K156's next phone pass),
  Safari/iOS, other desktop browsers. `gameplay-audio.md`, THE SNORING CAT LINK.
- **K348** · Key-move edges left by K329/K333/K334: the X assignment switches only past KEY_TIE, a
  hold shorter than HOLD_DELAY pauses at the first junction, a wait tap mid-move isn't queued, and
  four smaller ones. Lore: TIE CYCLES, CHORDS AND THE MOVE WAIT in `gameplay-moves.md`.
- **K349** · K120's key probe (`.claude/probes/K120/keys.mjs`, old copy `keys.pre-k329.mjs`) lags
  K329: "a held key keeps adding inputs" fails on master too; poll the queued-run check in the page.
  A first-press miss was not reproduced (`.claude/probes/K329/k120/out/keys-run2.log`).
- **K354** · A dark three-armed star in a kink loop's eye under the pluck blur, the uncovered middle
  (a thin Y with the concave-side cap off); K77's "dark X" family? `docs/design/K344_pluck_cusp.md`
  (stage 1 handoff). K395 (2026-10-15): the X became a rounded square, still there.
- **K355** · Zoomed in, the wide outer pluck blur shows staircase bands (inferred: affine
  interpolation over wide quads), before and after K344 and untouched by K395 (2026-10-15).
  `docs/design/K344_pluck_cusp.md`.
- **K356** · At another chain's crossing, the pluck clip's straight line
  misses a curving over thread: zoomed in, a blur sliver shows over it
  (`.claude/probes/K344/out/nc/`). Fix: an arc clip, or over passes on top.
- **K358** · The physics worker's modules reach the notices collector
  before main's `generateBundle` (inferred in K7 stage 3, nothing depends
  on it yet): add a check when a worker-only package arrives.
- **K363** · K76 2c's residuals (`K76.md` "Stage 2c handoff"): a K47 restore
  shows a caught partial's run whole and ignores refogs; the minotaur's
  telegraph can draw over hidden thread; the fit box is cached per declaration.
- **K364** · Master's fog intro (`fow=1&fwi=1`) zooms out to s 11.7 before
  it closes in (seen in K76 2c's probes; not investigated).
- **K367** · Ripple burst oddities (K279 s2): the wave phase reads +0.4-0.5 ms
  outside the ripple's draws (one unpinned run per build; rerun interleaved),
  and every ripple phase has a 9.5-10.7 ms worst frame (4.2-5.1 without).
- **K374** · 31 freeze-patch probes and 6 timing wrappers still patch `ps.step` and run
  only with `&phw=0` (`.claude/probes/K7/stage4/ports/FREEZE_PATCH_FILES.md`), and K8's
  `g3_probe.mjs` (496, 553) and `g3_probe_batch4.mjs` (470) throw on a default build. Port each when next needed.
- **K375** · The reveal's sheet probe (`k76_probe.mjs`): pin the halo breath as
  `census.mjs` now does, and find the 192 px by which a mode-off frame differs
  from the frame before it, master too (K268 s2). Rec: a small sonnet probe.
- **K378** · Main's long task about 0.36 s into the load grew 30-40 ms between
  `f4c1d5f` and `8d051ae` (K7 s5, observed; the merge is unknown, K279 s2's ripple
  warm-up a guess); on the desktop main hears the worker's `ready` only at ~600 ms. Rec: bisect (K373 nearby).
- **K379** · No phone cold start on levi.dev yet: K7 s5 skipped it, since `phone_lib`
  clears the origin's storage and would wipe Levi's daily records. Rec: a mode
  that keeps storage, then one cold load of the live site.
- **K380** · G3-0's small residuals (`docs/design/K8_stage1.md`, stage 2 handoff):
  dense update() +0.2-0.3 ms, at its +0.3 limit; the desktop bench's branch means
  +0.04-0.16 ms, unattributed; uploads 0.23/0.44 MB against 0.19/0.35 estimated. Rec: only if G3-1's budget needs it.
- **K382** · A fire race's frames are measured (K290 3b: frame interval unchanged; drawFire 0.18-0.21 ms
  desktop, 0.85-0.89 at 4x throttle, master 0.06 and 0.26). Still untimed: the first burn on a cold cache
  and the grown section explore variant's cold link (`trace_intro.mjs`). Realtime's: K114 s2 item 6.
- **K384** · K290 3a's small residuals: picking uses pickThread for the rest of a race
  once anything burns, even under char; `pieceVis`'s ring unwrap is ill-defined past
  n - 2 fade (pre-existing; a guard and a test); 13 Pixi attribute warnings at load (master too).
- **K385** · K307 s2: links under KHR_parallel_shader_compile skip Chrome's disk cache, so warm-up links block. (b) late enable shipped in a7e199e (K307 s3); crbug (d) drafted at `.claude/probes/K307/stage3/crbug.md` for Levi to submit.


- **K386** · K307 s2's small residuals (gateOpenAt stamping fixed by the s3 poll path in a7e199e; remainder open): 131/212 ms frames after visible (parallel build);
  Pixi's Graphics program unregistered (<45 ms cold); `report()` stamps the blocking read's
  start; the pre-settle relink (8-26 ms a program); stray cache entries from one run.
- **K387** · With the flow on, its half-rate `update()` at rest costs about 20 ms a call on
  the phone (9.8 ms a frame mean, reveal on or off; K76 2d's gate run 1). CLAUDE.md's perf
  lever (2), now measured on the phone; the full fix is shader displacement.
- **K388** · K76 2d's probe residuals: gate2's in-page `arriveS` races the tap (use CDP
  arrivals; rAF stamps can hide a late Android frame); census2d says PROOF FAILED when off; k290_ab
  compares stamps, not SHAs; k111.L's shaped-slot count varied; `restoreScene` may keep HC's x = 2.
- **K391** · K5 M1's probe residuals: `k83_ab` has no knot-mode path (exits 1 at :149); diag's 12 s
  capture vs the worker's first sleep (about 9.9 s; recheck); `probe_daily` `front` fails 10/14
  (expects `#maze-hud .km-title`; its `?daily=1.aBMge` and `?1471kin.c` predate K132).
- **K392** · K5 M1's code residual: 46 lines of `src/app/probe_hooks.ts` pass 80 columns (the host seam's nested
  and element-access blind spots closed in e611bc2e).
- **K405** · After K395, a "M" at a kink loop's tip: the inner edge turns +31° to +56° (stations
  75-89, `?7` chain 9) as the 5-station circumradius follows the control spacing. Try a smooth
  radius envelope or wider min window. `.claude/rules/render-pluck.md` ("Pluck loop tip (K395)").
- **K407** · K344's probe link `?qoietk.KIiHgRRXwRlRt8fGrST4sf` builds another design since later
  default changes (its chain 21 no longer self-crosses), so probes and lore citing that loop no
  longer reproduce it; K395 used `?7&am=instant&snd=none&fw=0`, chain 9 (key 133). Re-pin them.
- **K420** · `.claude/probes/K19-K20/probe_daily.mjs front` fails 10 of 14 checks on every build: it reads
  `#maze-hud .km-title` (gone from src) and expects `?daily=1.aBMge` and `?1471kin.c` to stay tokens (seen in K5 M2 and M3).
- **K422** · Two K120 probe checks fail on master too (K80 3a): keys.mjs realtime "a held key keeps
  adding inputs" (the seed-7 maze may have changed) and pad.mjs desktop "the stored choice shows it"
  (the pad hides under the open panel since K224, 918c929). `.claude/probes/K80/stage3/rerun/K120/`.
- **K424** · Thread reveal: some junctions stay hidden while an arm turns visible 0.5-1 ctrl out, so
  their webs are missing beside thread about to show (`docs/design/K397.md` Stage 1). Still on master
  (22K): the joint gate (`exploreJointShown`) waits for every arm. `.claude/probes/K1208/run_k/SUMMARY.md`
- **K425** · Probes editing `ribbon_renderer.ts`: `K290/stage3b/dump_variants.ts` + copies (K76 2d,
  K290 3a), `variant_build.ps1` (`g2/`, `K4/`), `K154_K169/edit_rr2.ps1`, `edit_rr3.ps1`. Repoint to
  `src/render/ribbon/ribbon_shader.ts` (R1's copy `.claude/probes/K5/R1/dump_variants.ts`); R2's gap files too (notes).
- **K427** · `warmup.mjs`'s unregistered-program check works only on a dev build
  (checkLinks defaults to `import.meta.env.DEV`), so a prod A/B cannot catch an
  unregistered program (K5 R1 handoff, `checks/`).
- **K428** · Thread-reveal same-state A/Bs don't repeat: captures land 17-67551 px apart (k83_ab
  with K381's explore-clock pin, `k5ab&phy=0&am=instant&fw=0&snd=none&xp=threads`); a clock is
  unpinned, so take several per build (K5 R1 `checks/`, `checks2/pairs_threads3.txt`).
- **K431** · Probes' three-decimal `viewStill` isn't pixel-still under cam=follow (frames change for 0.6-1 s more; bit-exact stop ~10 s later, K268 3a). Narrowed in 19d97f1: the bit-exact wait is ported to census3a's prepare (plus the probes.md lore line); other probes with three-decimal `viewStill` remain.


- **K432** · A pinned backdrop went black with no `webglcontextlost` in 2 of 3 unlocked k76 sheets
  (K268 3a, beside K290 3c's phone run). Rerun the sheet alone under the perf lock to attribute it;
  until then pixel-exact sheets take the lock (probes.md, K76 2b). Add a lore line.
- **K433** · Master's compositing isn't monotone in a gap's strength by one 8-bit level
  at some AA pixels (crossing 100; 84 px in census3a's KSWEEP=100 clip; K268 3a).
  census3a allows one level; which layer rounds is unattributed.
- **K439** · The G3-0 probe hooks (g3DataState, g3TableRows, g3Expected, captureScene, restoreScene; ribbon_renderer.ts
  4924-5182 at 034cec9) stay on the renderer's facade through K5 R2; R5 gives them a part, e.g. `ribbon/scene_probe.ts`
  (`docs/design/K5_R2.md`, Questions 1).
- **K444** · K408's start-marker fade: the gap slot moves in one frame when the fade starts, and the
  exit marker still hides without a fade (K114 s2; `.claude/rules/render-markers.md`).
- **K445** · K114 s2's real-time burn sim (`.claude/probes/K114/stage2/burn_sim_rt.ts`) models
  neither pauses at forced vertices nor queued taps, and real players' junction think times are
  unmeasured; K440's proposal rests on it.
- **K446** · The real-time fire clock is not re-synced after a replay; unreachable today, since only
  dailies replay and they run with the fire off (K114 s2).
- **K450** · K279's tug (`ptg`, default 0) ignores the thread reveal (K397 stage 2;
  `docs/design/K397.md`, Stage 2 handoff, Residuals).
- **K451** · Plucks under the reveal (K397 stage 2's frets): a fretted lobe's node end doesn't
  follow drift (stored arcs); a re-pluck after the stub grows rings both keys ([a,b], [a,-1]); a
  fade tap's pluck point clamps to BETA_MIN/MAX (`docs/design/K397.md`, Stage 2 handoff).
- **K452** · The stub dots' cap is 0.5 tw per side, the thread's half-width only while hO = 0.5 tw:
  under a width multiplier it would meet the edge at a step (inferred, not seen; render-explore.md,
  THE DOTS).
- **K453** · K397's survey flags 1x2y3z f1 and f6 in stages 1 and 2: the dots end at about 0.85 of
  the fade. Inferred occlusion, not inspected (`.claude/probes/K397/stage2/out_s2/`).
- **K455** · At fw=0 the worker's exact sleep state is never drawn: gateFrame applies the snapshot
  after that frame's geometry pass (inferred; K6-1 measures it, K6-2's GEOM gating would draw it).
- **K457** · `probe_daily.mjs` (K19-K20) has stale front expectations (K6-1's brief research).
- **K458** · K6-3's stopped ticker must keep the wall-clock animations: the camera's follow delay
  and tween hold (camera.ts 153), tickFireFx (fabric 1443), the key hold and step timers (main
  3133-3339). K6-1's wall-clock audit lists them all (`docs/design/K6_1.md`).
- **K460** · Phone probe tooling: `phone6.ps1` holds the phone lock while it waits for perf and
  logs the tailnet address unmasked; `scripts/phone.ps1` wakes the phone, leaves a 9222 forward;
  `phone_run.ps1` hardcodes owner and hosts (live variant: K395's `phone_run_live.ps1`).
- **K464** · K5 R2's leftovers (`docs/design/K5_R2.md`, Stage R2 handoff): the G3 and
  FILLET_REACH_PER_HALF facade getters (with R4 or G3's data plane), stale facade comments, the G3-0
  hooks' home (R5), GapSource solve() (R3 or G3-1).
- **K473** · Unverified: `fusedTips`' `hostOf` takes the group's first other member, so at a joint
  of 3+ threads the host can be a stub (K397 s3; `docs/design/K397.md`, Stage 3 handoff).
- **K474** · An 18 px notch at stub 79's joint (host 56), which K397 s3's fix removes, has no gap
  slot of its own; not attributed (`docs/design/K397.md`, Stage 3 handoff).
- **K475** · Unconfirmed: the third slash band at the left edge of Levi's 08:06 shot of 2026-10-15
  (`docs/design/K397.md`, Stage 3 handoff).
- **K476** · `census_fan.mjs` (via g2lib, `.claude/probes/K397/stage3/g2/`) never deletes its Chrome
  profile (K161).
- **K477** · K459's free cap, narrowed by the phone pass (2026-10-16, 6d8bb4a): the free-cap look is seen on the phone (chain 48 fade pluck, lobe keyB -1, blur reaches the cap tip at t 0.06) and a reveal-off pluck draws unfretted on the phone. Still open: the base collapse under a free cap (this stub's swing never engages it; overlay-hidden diff 0 px), a strict reveal-off 0-px A/B against a pre-K459 build, the rounded tip's AA along the strip's end, and a cap a node pins staying still, as in K397
  (`docs/design/K459.md`, Handoff; phone evidence `.claude/probes/K397/stage6/out/`).

- **K484** · Sheet history (K467): a live switch to the sheet with the panel open pushes an entry
  without a gesture, which Chrome may skip on Back (the stale-on-load and fast close-then-reopen
  entries were fixed in 072b5ae5) (docs/design/K467.md Handoff)
- **K487** · The shipped probes .claude/probes/K92/undo.mjs and K198/stage2/pan.mjs predate the
  phone sheet; sheet-aware copies are in .claude/probes/K467/
- **K491** · K465's exit marker over unseen thread is pixel-verified only at 2600x1600 `&gs=4` (the
  exit is never on screen unseen at 411x753); no phone walk brings it on screen
- **K494** · K466 B (`rve=past|back`): up to 4.67 ctrl of unexplored thread shows; three covered
  ends do not move, and 1x2y3z f0 stays flagged after a 3.27 ctrl move (undiagnosed); a moved fade
  changes its length and its dots' size; the keep-out cache can go stale after a tug or a settle;
  the pad may count the gap's fade twice (docs/design/K466.md Handoff).
- **K497** · Tap preference (K479) on touch: a real touch tap and touch hover/tap parity are
  unverified on a phone (a touch press lights the glow since K330, 20b66f6e); a mid-flight tap ahead of
  the dot is empty space, and `setGlowRun` may center the glow in that stretch (cosmetic).
  docs/design/K479.md Handoff.
- **K498** · Tap preference (K479) limits: HEAD_EXCLUDE caps the bias at the dot (28.7% of
  inside-both taps still backtrack); sample-based distances break the inside-one-ribbon rule on
  0.066% of taps; no mid-move census (gameplay-camera.md TAP PREFERENCE).


- **K503** · The G3-0 probe hooks (g3DataState, g3TableRows, g3Expected, captureScene, restoreScene) still sit on the RibbonRenderer facade; R5 left them there because they read reveal/paint state R3/R4 have not homed yet - give them a part (e.g. ribbon/scene_probe.ts) once R3/R4 land.
- **K504** · K425 - a variant_build.ps1 -Subst naming ribbon_renderer.ts for joinery code (rebuildFillets, cpuJunctionField, the FILLET constants) must now name src/render/ribbon/joinery.ts; normArc likewise lives in ribbon/sampling.ts.
- **K506** · Stage M4 handoff leftovers not folded into M5 (filed, not done): FrameLoopDeps still reads physState/settleWall0/warmHoldFrom through main.ts getters instead of taking life; ProbeCtx could take life/scene/audioMap whole; stale lore prose in physics-settle.md and render-shaders.md still names main.ts for lifecycle code; the A/B harness physon step should wait for asleep, not frozen.
- **K512** · The cross-build threads round trip's 0 px expectation only holds across builds whose threads defaults match: K466 (2856678) added `rve`/`rvg` with new defaults, so a9e8040-vs-post-K466 pairings differ by 43,385 px unless the query pins the legacy look (`&rve=under&rvg=soft`, 0 px both ways, K507). Future prescribed pairings spanning 2856678 must pin both, or expect the frontier diff.
- **K508** · K5 R2's checks_r2.ps1/checks_threads.ps1 hardcode the deleted worktree agent-a695f82540244625a and cannot rerun as-is; K463's repo-relative k463_checks.ps1 supersedes them for these two checks.
- **K520** · K516's legacy timing harnesses not rerun in continuous mode: k7_latency (stage-5 batch setup), K174/K114 perf (rt_page first needs K461's fsr/fdr fix), k96_cam (desktop-Chrome launcher). Continuous-mode frame timings were measured instead (`.claude/probes/K516/results.md`); rerun the harnesses when next needed.

- **K528** · census2d's long-sequence drift against the FIRST mode-off frame (K522): 11,343 exact px (1,077 hard) over the m10 census while visitAll vs the contemporaneous mode-off-again frame is exactly 0 px; candidates are the follow-camera tail and one-level backdrop flicker (K519) - localize only if it grows (`.claude/probes/K76/stage2d/out_k522_m10e/`, `docs/design/K397.md` Stage 6 handoff).
- **K535** · First-tap residual after K366's attribution (K307 stage 3): fabric tap 1 costs one ~39 ms callback frame (27 ms with glint) and ~50 ms of first pointerup handling on desktop, knot unaffected, ripple program not involved; inferred first-pluck allocation and the fabric paint's first re-declare, not traced to a function. Traced 2026-10-18 (`.claude/probes/K307/stage2/k535_results.md`): ~25 ms first-gesture AudioContext creation in `KnotSynth.ensure()` + ~14 ms first fabric paint re-declare (rebuildFillets/computeGapSlot). Fix candidates listed there; not yet fixed.
- **K540** · Cold first-visible is ~0.7-0.9 s later on 93a231f than on its parent a7e199e in two interleaved trace_intro pairs (3.36/3.45 s vs 4.10/4.22 s, fresh profiles, phw=0), while section-rgb(-explore) link-status times are equal (43.7-48.3 vs 46.0 ms; explore 61.4 vs 51.7 ms, one run) - unattributed (not the section compile); bisect the load path before calling it a regression. Evidence `.claude/probes/K8/G3-1/` (`k536*` trace runs) and `.claude/probes/K307/runs/k536*/`. Attributed 2026-10-18: real cold-only regression, +0.39 s mean over 8 interleaved pairs (median +0.51, 7/8 positive; K536's pairs overstated it — the parent's own spread is 1.2 s); the wave-1 gate waits on the cold FXC compile of G3-1's enlarged gap-search shaders (section-rgb fs +1,117 chars), warm restart and Vulkan show no gap. Full record `.claude/probes/K8/G3-1/k540_results.md`; fixing (trimming the GAP search's GLSL cost) is the K8 lane's call.
- **K537** · census3a's 9 pre-existing fails on master (probe sanity 21-23/29 vs 80% bar; solid crossings' mode-on cuts 0-14px vs 109-142 off; slot restore; three 434px attribution restores; visitAll/mode-off-again ~11.3k px lower-half bbox; PROOF vacuous since G3-1) - identical on baseline 93a231f (22/31 with the K430 ramp vs 20/31 without; ramp-specific judgements pass). Next census owner ports census2d's K522/K523 judgements wholesale or retires census3a for census2d; may share K432's backdrop mechanism.
- **K538** · Pluck footprints (overHalf/eraseExtent) still step binary at vis 0.5; only underWindows ramp (by design in the K430 stage). Evidence `.claude/probes/K268/stage3a/out/census_ramp6/`.
- **K547** · The far-branch blend has no isolating GPU census yet: census3a's shaped slots cut 0 px at reach 2.5 in its state (PROOF vacuous since G3-1, K537), so it is proved by the farBlendCut formula tests, shader-text pins and the 22/31 no-regression census, not a pixel diff at a tight over bend with one branch shown and the other hidden. Build that state (a shaped slot whose over polyline bends back within farK, one branch across a frontier) and judge hidden (no dip) vs shown (master's blended cut, weighted). Evidence .claude/probes/K268/stage3a/out/census_far1/. Census attempt 2026-10-18 (build 2a42c8e, far_census.mjs, out/far_k547/, results_K547.md): state unbuildable in the walked state - bend-back pairs and 1-vs-0 cover splits exist (0.53-0.83 world), but medial fragments are never mid-fade inside the window (CPU joint count 0; GPU both-shown vs sminK=0 = 0 hard px on 10 candidates, incl. fl=0.3 and over-branch cinch attempts), and every bend candidate's reject control is 0 px (neighbour-covered cuts). No defect found; the blend remains formula/text-pin proved only. Missing: a strong slot whose over chain rides parallel at 0.66-0.75 (e.g. fat-thread adjacent-corridor state or a held tug).
- **K542** · PROTECT's biting-triangle GPU census is still owed: in walked fabric states at rest the waiver's range is empty (protect intervals overlap slot windows on 137/570 sides, but no on-screen fragment sits in the margin band over B - the triangles are not world-squeezed until a cinch/tug), so the protect stage proved the chain by the CPU census (706 sides, factors = vis(B) exactly, incl. 544 hidden / 22 shown) plus the shader-text unit tests, and a manufactured bite changed 0 px for the same reason. Build a squeezed state (a cinched cyclic triangle under the reveal, e.g. a physics tug on fabric) and judge hidden (on == waiver-off) vs shown (on == waiver-full) there. Evidence .claude/probes/K268/stage3a/out/protect_final/ + census_protect2/ (22/31, the ramp baseline). Census attempt 2026-10-18 (build 2a42c8e, protect_bite.mjs, out/protect_k542/, results_K542.md): shown state marginally built - cinching B onto A at off* on slot 3 side 0 (sin ~ 1) yields 6 faithful bite points (first non-zero in this state family); judged on == waiver-full (5 hard px vs 2 A/A churn, correct direction) but on vs waiver-off also only 5 px, below the decisive bar. Hidden state unbuildable here (no on-screen over-shown + A-shown + perpendicular slot with B hidden). No defect found; decisive census still owed - needs a bigger bite (held tug, iterated cinch), a zoomed bite clip and differing A/B section colors.
- **K555** · K115 residuals its redesign must absorb or re-check: the joins λγ λη λθ λψ τυ meet a glyph stroke
  (`docs/design/K115_stage6.md` 971-975), 6a's five CAPITAL_OVERRIDES (800-809), the digit-6 conflict
  (`docs/design/K115_stage3.md` 376-381), and 1b's same-slash crossings that rely on overFirst alone. K558 adds (c) a connector touching
  a lifted stroke's end makes a junction (Daily #12's #) and (d) the loops and bars of l, e and t are junctions
  (`docs/design/K558.md` Handoff). K552 adds: glyph waypoints
  land on cursive crossings (`text_graph.ts` `nearestNode`), so every title has self-loops and parallel runs. Stage 8's design absorbs them (`docs/design/K115_glyphs.md`); close when stage 9 lands.
- **K556** · K115 emblems: a shape under MIN_EMBLEM_DIA (6 LU) is refused silently
  (`docs/design/K115_stage5.md` 261, 620), and the triquetra shows gap slivers (594-596).
- **K560** · Decorative text threads never show under the thread reveal (today's accents; K115's
  lifted strokes next), and a hidden thread on top cuts no gap in the thread under it
  (`docs/design/K115_glyphs.md`, kill criterion 2: visible strokes plus a two-pass crossing lint).
- **K562** · K558's residuals (`docs/design/K558.md` Handoff): (a)+(b) spur pen order is untested (a
  spur taken for a lifted stroke; a spur attached before the pass it crosses needs a retrace-spur
  fixture); (e) "20" makes a three-pass node that keeps alternation (#20 on 2026-10-31, #120,
  #200-209, #220, #320): K115 stage 9's two-pass lint or a planarizer fix; (f) the panel tooltip's
  and the rule comment's examples come true only with K115's glyphs.
- **K564** · Titled dailies 6, 16 and 26 each log "Knot invariants violated; generation bug." once;
  untitled builds never do (K552, `.claude/probes/K552/invariant_warns.*`).
- **K565** · Leaving a titled daily by a live edit does not rebuild: the title stays, so fire,
  minotaur and fog start from the word (read from code, not exercised; stage 3a, K552 Handoff).
  K552's row tooltip ("your attempt is kept") also overstates: a move on the other form drops the
  raw loop walk (C4).
- **K574** · K320 stage 1 (`211cc24`) costs about 4 ms of phone render sync (ABBA 69.9 vs 74.1 ms,
  same sign in both pairs, inside one p10-p90 band; K572).
- **K575** · `f25defa` (K115 1b-B) does not build, a hazard for any bisect across it (K572; not
  diagnosed).
- **K576** · On the worker host (K7) two loads of one link freeze at different sim times (4.967-5.017
  s), so their rest states differ; in-thread they match, so probes pin `&phw=0` or `&phy=0`. Fix
  idea (untested): sleep only on a fixed substep grid. `docs/design/K550_kill.md` (Handoff).
- **K583** · K115 stage 9's glyphs: the i's dot draws as a rotated square; an untraced notch under
  the a's J spur and at the i's fork (`.claude/probes/K115/stage9/shots4/ai_land_xh2.png`); a crotch
  hairline at xh 3 (`LINT.forkMaxLU`).
- **K588** · The confetti palette's warm white (0xfff4e0) reads as a foil flash in still frames;
  dropping or tinting it would make the flashes stand out (K337 handoff).
- **K594** · Phone kit flakes in K573's run: adb died 3x (unexplained), a foreground kit start hangs
  the tool, `cleanup.mjs` timed out after a watchdog trip, two reverse tunnels stayed on the phone.
  `.claude/probes/K573/logs/`; full text `docs/ledger_notes.md`.
- **K596** · Fabric `?b` (today's defaults) can stay awake forever after a drag: a six-substep limit
  cycle at max move 0.0197 per substep, above QUIET_EPS 0.015; 1 of 23 fabric seeds,
  history-dependent (5 of 6 grab points re-sleep). Fix: K595. `.claude/probes/K372/results.md`.
- **K602** · K456 loose ends (untested): `KHR_parallel_shader_compile` stays off after a restore; a
  failed WebGL start after Reload is unhandled; scheduled notes ring out after a loss; a focused
  panel field still takes keys; no phone pickup watch. `docs/design/K456.md` (Handoff).
- **K604** · Reloading an `mf=0` link comes back in maze mode: `mf` left the link codec in K323
  Stage A. Probes that reload knot mode pass `mf=0` again; moot once K326 drops knot mode (K456
  handoff).
- **K605** · K456 step 1 flake: master's never-returns run died once with Execution context was
  destroyed, 19 s after load and before any loss; nothing in `src/` navigates; not seen again.
  `.claude/probes/K456/results.md` (One flake).
- **K607** · Probes: a clipped page.screenshot taken after a zoom or a pluck lost the pluck blur and
  backdrop (K406's sheet) and drifted the view about (+291, +342) CSS px (K515's); full-frame shots
  never did. Cause unproven (puppeteer's clip path suspected). Workaround: one full-frame shot per
  state, crops cut in a second page. `.claude/probes/K406/sheet/notes.md`,
  `.claude/probes/K515/hover/notes.md`.
- **K608** · K515's hover route: in the zoom-3 diff, a thin sliver is darker with the hover, at the
  seam between the route's two lit stretches. Undiagnosed.
  `.claude/probes/K515/hover/zoom3/sheet_diff.png`.
- **K612** · The desktop worker's substeps cost 1.2x in-thread ones on the same page (13.4 against
  10.8 ms on the daily); not attributed, maybe the phone's 2.1-2.9x cause. Rides K370's next stage.
  `docs/design/K370.md`.
- **K613** · Re-measure raw pointer input's knot jitter (K370 lever B): the final pass read
  0.22-0.24 against 0.08-0.16 with it off, the lever pass 0.13 against 0.13. `docs/design/K370.md`
  (Verdicts).
- **K614** · The phone's 53 ms input queue (CDP touch, so a lower bound for a real finger): not
  attributed; main's drag frames overrunning the vsync are the likely cause (K611).
  `docs/design/K370.md` (Phone).
- **K615** · The in-thread host (the fallback) takes 240-600 ms a drag step: real-time stepping
  spirals to 12 substeps a frame (K279's WAKE COST), and only cheaper substeps help it.
  `docs/design/K370.md`.
- **K619** · K194 timed music-mode auto plucks with physics off; the live-physics link went untimed.
  `docs/design/K194_defaults.md` (Handoff).
- **K621** · K580's taper reaches only the ribbon width, the fans and the end cap; hit tests and
  plucks, crossing gaps (they quote h), trail paint, RADII, the reveal, fog and physics ignore it
  (#glyphs2 only). `docs/design/K580.md` (Handoff).
- **K622** · K580's root takes stroke-order keys just before J's, so a stroke-order reveal would
  draw the whole root the moment J draws; nothing orders by them yet.
  `src/core/glyphs/glyph_graph.ts`.
- **K632** · K244: under the thread reveal the pluck overlay clips (`fret: true`, K397), so a
  mid-reveal chain can still sound with nothing drawn; pass `exploreSolidSpan` to the site tester
  (`ribbon_renderer.ts`, after K525).
- **K633** · K244: a site is tested at schedule time but drawn up to 0.3 s later (0 misses in 844
  notes); no headless release test (`input_pointer.ts` needs pixi and a canvas).
- **K638** · K324 s1: the queued fleer escapes 76-83% of hunts against 75% at baseline, at every
  hunt pace tried up to 1.0 (`docs/design/K324_s1.md`, Handoff).
- **K639** · The main checkout's `.claude/probes/{K80,K174,K155}/rt/rt_lib.ts` (line 42) read
  `deadEnds`, removed in 2605bf6, so re-runs build mazes with no dead ends (K637: 4.16 catches
  against 2.50). Make them fail loudly, or build through `buildSceneGraph` as K324's copy does.
- **K640** · K546 s1's travel window: while a runs catch travels, the HUD's mode, the head's glow
  and the close-calls and seen rows already show the after-catch state (only caught waits), and a
  wait queued then lands on the landing frame (`docs/design/K546_s1.md`).
- **K641** · Older catch quirks K546 s1 found: an empty by-length route shows the minotaur at its
  lair during the travel; `turnCaught`'s pluck takes the entrance's pitch; `minoRestart` shows no
  burst (`docs/design/K546_s1.md`).
- **K642** · K580 s2 leftovers (`docs/design/K580_s2.md` Handoff, "Left"): tp60 draws a dark bite at
  the top of J at xh 2 (tp60 not used); the root's inner edge hooks at R at xh 2 (edge cos -0.883,
  hidden in the bowl); the taper reads TAPER_THREAD_LU 0.52, not the live tw.
- **K648** · K336 leftover: on the phone the closest cannon arc tops out 0.081 w from its edge
  (median 0.26 w); the streamers' sag holds across frame rates since 20453e7c.
- **K652** · The telegraph line draws over unrevealed threads under the thread reveal (K525 report;
  the line is master's).
- **K659** · K155's star thresholds look stale (K137's sim): the greedy median is 4.98 against
  K155's 2.57, and the star split moved from 28/52/19 to 56/32/12.
- **K660** · K155's sim kit (`.claude/probes/K155/rt/`) is stale: `rt_lib.buildMaze` lacks K74
  s2-4's params, and its codecDefaults call broke with K132 (K137 report).
- **K663** · K244 leftovers (K631): the unfretted predicate under the thread reveal needs
  `ribbon_renderer.ts` (free once K525 merges); a site tested at schedule time draws up to
  MUSIC_LOOKAHEAD (0.3 s) plus output latency later, unobserved; no headless release test.
- **K665** · K137's fog check after Undo varies run to run: IoU 0.956-0.981 over 8 runs, lowest on
  the phone; the rerun used a 0.95 bar. The guessed cause, K100's live-vs-restore noise, is untested
  (`.claude/probes/K137/rerun/`).
- **K668** · K324's stalker hunts only while charging: seen and closing in, it reads wander in the
  HUD and in the plan's `hunting` flag. Follow-up: a distinct stalk state (`src/game/minotaur.ts`).
- **K669** · K324's guard routes only over runs with both ends in its territory, so it skips a
  shorter route that leaves and comes back (`src/game/minotaur.ts`).
- **K670** · K324's page probe (`.claude/probes/K324/k324_page_s3.mjs`, untracked): in the
  stand-still phase a caught player stands unseen on the entrance, and its hunted-the-walking-player
  label is wrong.
- **K673** · An awake knot frame is 19.3 ms at 1x (110 at 4x CPU) against 9.5-9.9 (47) slept, and
  the first sleep takes about 5 sim-s (9-24 s wall on the worker host): phones pay it through the
  settle and the first moves. Likely K611; K441 Handoff.
- **K677** · aland only: a_x3_l cusp spike (0.075 LU) and a_x2_l square-step bites (0.089, 0.060),
  the same on master and K580 s4 (not a regression); K675 removed its 0.108 stem-foot thorn. Not
  investigated (`docs/design/K580_s4.md` real-render table).
- **K679** · K653 fix (eb7e471) has no still pair, pixel A/B or test: nothing in test/ reaches
  syncMinotaur and the frozen-scene probe never shows the glow; a headed real-GPU real-chase probe
  at mfg=never would (`docs/design/K653_checks.md` Handoff).
- **K682** · Collapse par always reads with >=: the 20k-step longest-trail search (and 200k) runs
  out on every measured maze (dailies 1-60, 20 grid-24); proving the maximum needs a stronger bound
  (`docs/design/K139.md` Handoff).
- **K683** · Collapse UI leftovers (K139): the win banner still shows path/optimal, backtracked,
  junctions and dead ends (optimal means nothing in free); the exit marker shows in free mode; a
  Burnt loss in free mode shows no score.
- **K684** · Collapse par runs synchronously on the main thread at its first read: desk at most 38
  ms, phone estimated near 190 ms (unmeasured; next phone pass). A worker or idle-time slice would
  hide it (K139).
- **K689** · Since K620, the root vertex block moves maze and burn 3-5 px of one level (no root
  pixels; guess: compiler rounding). Test a constants-only block, or accept (`docs/design/K620.md`
  Handoff)
- **K691** · K620 root looks: (a) the seam scallops along the strip triangles (fix idea: an exact
  sideways distance via the unread E1 texels), (c) a pink tab at R at xh 2, (d) a light streak along
  the seam at R with strand colours, seed 9 (`docs/design/K620.md`)
- **K692** · A light band across the glyph root at J, on master before K620 too (K620 residual b;
  `.claude/probes/K620/sheets/k620_zoom.png`)
- **K699** · Two visibility rules side by side: the K120 move pad hides while the panel is open, the
  K114 scissors show beside the desktop side panel (`src/ui/move_pad.ts`, `src/ui/cut_buttons.ts`)
- **K700** · K324 s2 GPU census skips the non-riding lead and the hunt strength (the CPU parity test
  covers both); a ride filter in tapAndFind would add them
  (`.claude/probes/K324/census/census_tele.mjs`)
- **K711** · K137-b edges (K137_s3a.md Residuals d-f; b fixed in e5e75477, the chase tap's broken
  runs in ee46522e): refire is O(V^2) per breaking move; broken-run counts need main.ts to report
  every accepted run (safeArms and fireTrapped count broken arms gone since c7e6329a)
- **K712** · Lives (K137 s3a): hearts are in neither Undo nor saved attempts, and default 3 when
  switched on is tooltip advice only (a toggle or a 0-to-3 snap would make it real; K137_s3a.md
  Residuals g). First half checked bfa3a639: no Undo or saved attempt can hold hearts today.
- **K714** · K114 balance probe: its cutter keeps cutting once the walker is inside the fence;
  dailies 1, 12, 23, 28 and 29 have a one-run fence at radius 1, so Keep it in is trivial there
- **K719** · K580 s5 leftovers: an unidentified gap-mask slot bites the a bowl in ai at xh 2 (0.059
  vs 0.031); the 0.15 arm-drop rule leaves every glyph junction recordless at xh 2; the stadium is
  unmeasured on a glyphs2 maze title; U spikes over 0.01 in ai (0.014, 0.017).
  `docs/design/K580_s5.md`.
- **K723** · K137 s3a page checks unrun: a broken run turning the minotaur plan and the fire, and
  the finish banner hearts row (`K137_s3a.md` Handoff); the sword has had no real-phone pass (phone
  sitting 3)
- **K729** · K708 sim gaps: lives modelled off (run-outs and restarts unsimulated), the turn clock
  has hunter rows only, and the seeker is a greedy chaser, not a flee-tree predictor
  (docs/design/K708.md, Left over)
- **K732** · K720 residuals, iOS only: a context created outside a tap waits for the next tap, and a
  suspended context keeps the song on the wall clock and skips the 1.2 s lead-in, both unverified
  on iOS (docs/design/K720.md Handoff). The snore's offline decode landed with K343 (2b539fc8); the
  snore and fabric read silent under snd=none in a desktop browser (7274aae4's message).
- **K737** · K137 s2 residuals (K137_s2.md Handoff; list in docs/ledger_notes.md): the spool can
  dead-end at its limit under fragile runs or collapse; a lit hint hides the minotaur warning up to
  2 s; five small aid gaps (path row, catch restart, walkers, saved attempts, compass mint)
- **K740** · Toast placement gaps (K698 Handoff): the panel and the phone settings sheet are not
  avoided; the aids group is found by its class, not the indicators avoid list; No hints left is
  unreachable by tap (Hint disables at 0). A showing toast re-places when a control appears or
  leaves since 742078db.
  - K749: after a walked pickup on the real phone, all three sword toasts clear the pad
- **K750** · Lives on the phone (K749): one read gave hearts {left:3, of:3} beside catches 1 while
  the toast said 2 hearts left; a lagging hearts state or the probe read timing; the HUD hearts row
  after a catch was not checked (`.claude/probes/K749/notes.md`)
- **K751** · Phone coverage gaps after K749: the F key and its focus-visible outline (K137 s3c),
  sprint with the sword or lives, the K747 off-by-one after a sprint, and the cut refusal for no way
  to the exit (seed 7 has none in free play); for the next phone pass
- **K755** · K114 beat: a note can land up to the audio output latency plus one frame late
  (`src/app/beat_frame.ts`)
- **K756** · K114 beat: no wait action under the beat, and the pause has no key
  (`src/ui/beat_pause.ts`)
- **K757** · K114 beat: the audio gate in `src/app/auto_audio.ts` guards a bug inferred from the
  code, not observed; whether manual mode dropped notes before it was not measured, and random sound
  mode was not run
- **K758** · The bottom-left corner has no layout of its own: the beat pause rises 60 px above the
  sprint button by hand (`65c4f78a`), and a third control there would need the same (compare K738 at
  the top)
- **K760** · K138 s2: turnstile bands show the next phase while a move animates, and the contrast of
  a band depends on the section colors (`src/game/turnstiles.ts`). Real phone (K767,
  `.claude/probes/K767/out/turnstile/`): a band reads only with the head away from the vertex (the
  head disc and gold trail cover it there), and it is weak over pale lavender
- **K761** · K138 s2: the rule search models waiting detours of up to 4 taps, so the fewest and par
  can overstate a maze that rewards a longer wait at a turnstile (`src/game/rule_search.ts`)
- **K769** · K137 s3d: with the minotaur traveling by length, the extra monsters still step one run
  a move; under `clk=beat` the sleeper rows show and the extras are laid (read from the code,
  untested)
- **K770** · K137 s3d: the s3b Decided 2 look is not met: the sleep look is static, and awake extras
  draw at the minotaur size
- **K771** · K137 s3d: the extra monsters have no off-screen indicator, the fog hunting setting
  keeps them fogged while they hunt, and the K481 catch tint ignores them
- **K772** · K137 s3d: an extra monster catch while the minotaur flees the sword sends it to its
  lair and leaves the sword fleeing (as built, untested); saved attempts do not cover the extra
  monsters
- **K773** · K137 s3d: the probe hooks are only on `__knotTurnMino()`, and the build stamp of
  `.claude/probes/K137/s3d/monsters_page.mjs` reads null
- **K780** · K138 s3 one-way traps, inferred from the rules, not seen: a slide over ice crosses
  several runs, and nothing checks that every vertex still reaches the exit under ice plus one-way
  (the census checks the start only); at a turnstile whose open pair leaves out a one-way arrival,
  the refused backtrack can leave no move (docs/design/K138_s3.md, Residuals). K138 s4 census: one-way plus
  ice traps the player on 42 of 50 seeds without keys, 44 of 50 with 2 keys (K778: no Undo to get out).
- **K781** · K138 s3 one-way chevrons: a placeholder design, each its own mesh and draw call (116 at
  seed 7, ow 0.4; not timed), unchecked under the fog and the thread reveal. With the color rule
  leaving no solvable draw (seed 1, alternate, 0.4) nothing is one-way and the HUD row reads 0
- **K782** · K137 s4 lure and snare residuals (K137_s4.md Handoff; list in docs/ledger_notes.md; the toast
  fixed in 8ba8dc69, the waiting follower's mud cut in b806f9fb): a live switch to travel by length keeps dead
  snares drawn; plus hover, a late lure clear, clk=beat, the glyph
- **K791** · Locks and keys (K138 s4 slice 2, unmerged): ky 2 with the alternate color rule bites on
  only 41 of 50 seeds, taking up to 32 draws; the lock dim covers only a stretch at each end of a
  lock run, not the whole run; the census trap check skips clocked configs (turnstiles)
  (`docs/design/K138_s4.md`, its Handoff)
- **K802** · K138 s4: locks and keys work only in the classic game; under the Minotaur or Burn game their rows
  hide and a keys link plays without them (from the code, untested). Needs stage 6, then a closed lock handled
  like a broken run (K137-b) (`docs/design/K138_s4.md`, Handoff)
- **K803** · K138 s4: the key and padlock markers and the closed-lock dim are not checked on a page
  with the fog or the thread reveal on.
- **K871** · K868 S1a exporter residuals: captures landed a step apart between loads (sim 40.00833
  vs 40.01667, `phw=0&stb=0`); near-duplicate samples ~1e-4 apart; automatic ink written as
  "#000000"; export servers share the `.vite` cache (`docs/design/K868_s1a_notes.md`).
- **K872** · K868 S1a alignment check gaps: `def` reads 0.509 px at dsf 1 (limit 0.5; 0.172 at dsf
  3), unattributed; dark paper gives no rays (needs an inner-edge measure); rays near junctions are
  not cut at each arm's fillet reach. `docs/design/K868_s1a_notes.md`.
- **K884** · K868 S1a exporter: muse_hash's crossing 15 disagrees with its geometry (#14's one
  failure outside a cluster), and `look.ctrlArc` is not exported (the oracle's depth window then
  assumes 1). `docs/design/K868_s2_g2.md` Check numbers.
- **K885** · K863 trace v2 residuals (`.claude/probes/K863/trace/NOTES.md` v2): k's buckle traced as
  a 61° X where the font's passes run ~3° apart; coverage up to 4.3 u where a stroke touches back
  (f, q) and 1-3 u at retrace forks; stem p kinks at (166,244); repair windows in template units.
- **K888** · K138's rule colours (alternate 0.8/0.3, cycle 0.8/0.5/0.22) have had no grayscale or
  colour-blind contrast review (`docs/design/K138_s1.md` Handoff).
- **K889** · K138's ice colour rule is placed by retrying draws (5% of draws at seed 14, 41.8%
  pooled; cf. K781, K791): plant the legal route over the ice moves instead. Census helper:
  `.claude/probes/K889/d_diag.ts`.
- **K894** · Max-fabric (`b&gs=24&wd=1&brd=1&ded=1&del=40&jsp=.5`) never sleeps on the Pixel 11: 87
  s at 6 fps with a 600 ms frame (rounds 2026-10-20 and 10-27). `docs/design/K156.md`, round
  2026-10-27 handoff, step 4.
- **K897** · Load on the Pixel 11 at head: -7.4 fps (default) and -11.8 (slow) against `d96de6e` in
  both orders, 2-3x the frames over 50 ms, first frame 130 ms sooner; the same gap as round
  2026-10-20 (-7.6, -15.3). `docs/design/K156.md`, round 2026-10-27 handoff, step 3.
- **K898** · K883 oracle: extra ink rose (muse_hash 13 to 22, g41_user_tw64 2 to 14; the census
  should record positions), and sheet F shows a spur at cr 3, hairlines and a thick seam at cr 4.5
  and a speck at cr 6 where an arm is cut short. `docs/design/K883_oracle_borders.md` handoff.
- **K899** · K883 oracle checks still failing: #14's crossing 15 on muse_hash (the S1a export holds
  the passes apart), #16 on 9 scenes (at most 65 samples), 1-2 failed corner solves a scene,
  j_pair_cross #2 and muse_hash #2 (26.75 px / 86.6 deg). `docs/design/K883_oracle_borders.md`.
- **K903** · Cursive v3: k's X traced at 61.3 deg (the font's passes: 3.2 deg), unchanged on v6.8 (22L);
  coverage 4.3 u in f; p's stem has no kink now. v4 (K902) moved the b, e and z X's into bodies.
  `.claude/probes/K863/trace/NOTES.md`; `.claude/probes/K863/audit_22l/SUMMARY.md`.
- **K908** · Max-fabric's frozen cell draws a different frame run to run (base vs base 2587 px; K905's
  master vs master: desktop 2080, phone 1093 px), so its pixel diffs need another control.
  `docs/design/K156.md`, round 2026-10-27b handoff.
- **K911** · Sheet A's field-vs-EDT check fails on curved (6.751 px) and j_hook_cross (6.805 px)
  since its K900 regeneration (`7c972033`); not run at `972228b5`, so it may predate K900.
  `.claude/probes/K868/oracle/checks_synthetic.md`.
- **K913** · Cursive v4: a's fused junction at the font's 47.5 u (frame in the kink, 30.2 vs 52.6
  deg); the a body includes the up pass; d's after-o retrace frame at 36.3 deg; v3's rerun checker
  runs v4's commands; `--guides centreline` unrun. `.claude/probes/K863/trace/NOTES.md` ## v4.
- **K920** · K620's `df8b80c3` costs the phone +5.2 ms on max-fabric (about 2 ms of K905's gap;
  round 2026-10-27c). `docs/design/K156.md` round 27c.
- **K985** · K868 S3a5's leftovers: a chain's point count changes between recorded frames (cause unverified); knot
  mode and the settle were never recorded (the GPU stages' checks must cover both); the 8x zoom is assumed (S3a6
  checks it). `K868_s3a5_incremental.md` 11.6, 11.9, 11.10.
- **K986** · Cursive: rough fails word-final n tails on v6.8 (22L, facet 0.0078); the stock n body passes
  (facet 0.0008; K944's edited build was not rerun). Untraced. `K980_cursive_local.md` ## Handoff;
  `.claude/probes/K863/audit_22l/SUMMARY.md`.
- **K989** · Cursive: frames with a bk (after_o with s: b f h k l x z; s_fused: a c d g o q) still go through K944's
  node alignment, not a rule on the drawn curve (h's node add moved them 1e-4 u); edits are emulated, never made in
  the GUI. `K980_cursive_local.md` ## Handoff.
- **K993** · K868 census blind spots: `label_pops.ts` does not track pieces or switch lines (def drag's eye flicker is
  unexplained), co-located events take the nearest event's label, and muse's frames show stray 1-2 px dark specks.
  `K868_s3a6_motion.md` F3, F6, ## Handoff.
- **K1008** · K868 label's GPU path: a fill-program compile failure skips the fills silently (the `gf` guard in
  `label_pass.ts`), both fill programs compile, the GPU tube program has no K320 budget, and G7's GL error shows
  only on muse (unexplained). `K868_s3a8a_fills.md` ## Handoff, Residuals.
- **K1014** · Cursive J3a's leftovers on v6.8 (22L): 0 u cusp entries (hi er es ai ar as nr ns di dr ii ir);
  er, es and ee stop at maxfev 3000 as pairs; 36 census rows at a floor; ea and et 2.1 and 1.8 u below the
  baseline; ne and he at the 30 u bound. `K1009_cursive_ports.md`; `.claude/probes/K863/audit_22l/`.
- **K1021** · Cursive B2's measures, reported: g's and q's corners sit 1.96 and 1.89 u above a's (each at its own
  stem top); the new tops run 9.2-9.3 u off the font (a's 8.0); q's junction stretch 0.31 to 0.92 u (within 3.0);
  og's dmax 19.91 to 20.74 u (rough before and after). `K1012_cursive_gq_corner.md` ## Handoff.
- **K1024** · K868 S3a8b3's open points: at one muse_drag point only the GPU's cut root lies on its line, so the
  mirror's root is the odd one (`pops24/same24_fold.md`); lbp's GPU tube program has no fallback (a compile error turns
  the label off, as on master; the edge program falls back to CPU edges), and the cut line lengthened it. Its Q3, Q7.
- **K1032** · K992's continuity tests are slow under full-suite load: the short (D) and (E) 9.1 s and 6.6 s, K1000's (D)
  22.6 s, against 60 s timeouts, so CI has little margin. The short (D) misses F11's jump at u 0.5175-0.52; only the full
  sweep (`SWEEP=1`) and the path test cover it. `K992_s5_branch.md` F16-F17.
- **K1037** · K992's census and test tools (stage 6's leftovers): label_pops calls j56/1's def_flow@w1 pops "none" (nearest
  event 473-719 px away); `oracle_m25dbg.ts` keys on `__dbg25`, so `march27.ts` can't print master's nodes; SWEEP=1 vitest
  ends in "Timeout calling onTaskUpdate"; the census takes 2x its estimate (c27z 34 min). `K992_s6_tie.md` F20, ## Handoff.
- **K1035** · Cursive J3b's leftovers (v6.4): oi switches between two minima as o's top moves (13.71 u, as on does,
  K1014); the corners into i j p s u w y sat at the 30° low end, os skipped the font's dip, b f h k l at the 100 bound,
  oe crossed once (K948). NOTES `## K1009b` N4-N7. v6.6 took b0's joins (oe fixed); the rest is K1090.
- **K1036** · Cursive J3b's census and checks: port-cusp entries at s = 0 (hi, er, es) count as 180° seams; the
  own-ends reference is cut at each build's own attach, so it ranks og's b0 (4.35 u) above v6.4 (7.12 u), which
  looks nearer; the i and u continuity sweeps move nothing (sweep the stem-top node). NOTES `## K1009b` N1, N6, N7.
- **K1041** · K992's corner march, the switches stage 7 left: the hop onto a far piece across a deep ridge (feet, footMax,
  extent), the fit's sharp fallback, unfaded Newton refusals, the part walk's start gate, boolean cluster roots, rc's J,
  the restart's steep weight. Input to K1040. `K992_s7_recover.md` F23 and ## Handoff (untraced extras), on `k992-corners`.
- **K1042** · `SWEEP=1` exits 1 on vitest's "Timeout calling onTaskUpdate" with 11 of 11 tests passing (seen on
  `k992-corners` under load; likely the file runs over 60 s synchronously, not traced). npm test and CI skip it.
- **K1043** · K868's label band can flip a long run on one edge decision under eps: at muse_flow@w0 t14 one label
  pixel, 6.0e-4 px inside chain 58's edge (eps 1e-3), decides 33 band pixels. S3a8b6's oracle limits: a hairpin tighter
  than h reads as a fold; fills carry no margins. Input to K1040. `K868_s3a8b6_oracle.md` Q17, ## Handoff, on `k868-s3a`.
- **K1044** · Cursive v6.5's leftovers on v6.8 (22L): a's largest |dk/ds| 8.4e-4 /u² at the hand-over (g's
  0.8e-4); fa 9.52 and fq 9.60 u off the font, censused now; oa and oq attach 38.21 and 35.71 u from the
  corner, lowest 18.8 and 20.4 u below the x-height. `K1029_cursive_b4.md`; `.claude/probes/K863/audit_22l/`.
- **K1058** · Removing a worktree can empty the main checkout's node_modules: each `.claude/worktrees/*`
  links node_modules by junction, and `git worktree remove --force` deletes through it (2026-10-29 20:18,
  remover unknown). The worktrees sit inside the checkout, so Node finds packages upward: try no junction.
- **K1086** · K412 probe: each warm profile's first reload starts main ~3.4 s (levi.dev) / ~3.7 s (pages.dev) late vs
  57-116 ms later; navigation timing (Muse 5D) puts it after responseEnd (~85 ms, unload instant), in the parser's wait
  for domInteractive. Next: a performance trace of that reload (`.claude/probes/K412/`; full text `docs/ledger_notes.md`).
- **K1090** · Cursive v6.6 (J3c) o joins: the oi oj os ou ow oy corners at the +40° bound, op at the side-margin
  tolerance (-0.05); ob of oh ok ol attach at [0, 100]'s end, oe at [0, 90]'s, oc od at their lower bounds (as b0); os, oh,
  ok farthest from the font (34.8-36.2 u); the words sheet lacks b0. `K1009_cursive_j3c.md` ## Handoff.
- **K1093** · Junction form B, c1's merge blend leftovers: a partial blend at |Δs| in (σ/2, σ); the fold's
  far-piece weight at |Δs| in (σ, 2σ) is S1b's; a steep u ramp at shallow barriers; S4a's foot strips need d_A
  and the barrier m, neither local (`K1040_s1e_bends.md` F1, Residuals).
- **K1095** · K775/K738 residual (1a6823ea): at 320x640, stats on, sword slain / all-grown, the HUD value
  column extends 17.8 px past the box [10,10,246,286.2] (badge clear, gap 22). Layout call for Levi. Probe
  .claude/probes/K775 (hud775.mjs, out/before|after). In the shots (`.claude/probes/K775/shots/`) the last
  glyph of each value straddles the painted border (~6 px past it); a fix: let the sword row's value wrap
  like the hidden row, or shrink the column gap.
- **K1103** · Junction form B after S1f: F2's e* is steep as kappa -> 0; member() reaches back to |Lcut| +
  lambda; group 21's hook stroke and the free end at chain 22 s 27.608; j55's arc 5 px inside its label; 597's
  discrete corner existence vs the labels (`K1040_s1f_reach.md` F2, F3, F6).
- **K1105** · Junction S3: form B merges a piece only into kept candidates, while the label scan drops a
  fragment against any nearer candidate; the two could disagree, not seen in the census (`K1040_s3_label.md`).
- **K1116** · Cursive v6.8 (J3e): fm, fn, fv and fz sit farther from the font than v6.7's presets (6.41,
  10.29, 6.59, 11.46 u against 3.23, 3.17, 3.15, 10.09), their attaches and fe's on a bound; Levi judged the
  new f better (2026-11-02: "The new f is better"), so these are reported, not fixed per pair. f's exit at its
  2.00 u bound; fr and fs need a 2 u lower bound on r's and s's entries; fj's and fw's side_min slightly
  negative; bq, vq and wq hook back (v6.6's, Levi's choice) (`K990_cursive_j3e.md` ## Handoff).
- **K1117** · Junctions S1g (form B's gates): the d-edge's span step at d = 0; the jj30 probe's 0.51 step; q4
  AA misses up to 0.84; S1f's r step of 0.0065; q5holes exits 1 in a worktree and misclassifies an eye whose
  rim is a chain's own surface; the rb05 tag clash (`K1040_s1g_gates.md` ## Handoff).
- **K1122** · Junction label pass (S3b): the scan's remaining cost (desktop muse_hash 2.08 of 3.87 ms; the
  Pixel about half of muse_hash's 41 ms) and the span walk, never timed alone; `buildLabelB`'s prep takes
  9-128 ms on the desktop and 11-104 ms on the Pixel (S5's `nbWindows`) (`K1040_s3b_label.md` ## Handoff).
- **K1123** · `s3.mjs` and `phone_time.mjs` (`.claude/probes/K1040/s3/`) append to their summary files on
  every run, so the tracked `phone_time_summary.md` grows with each rerun (S3b's Handoff).
- **K1128** · Sprint: the s3a fragile page check is weak on the hunter, and the fire side is unit-tested only
  (split from K748). The real-phone pass landed in K749 (2026-10-21, build cdd3ed53).
- **K1133** · Burn re-declare: fillet rebuilds on front-crossing frames, retraced with the flow on
  (K1137 Run B, K1077 stand): realtime 71/119 vs turn 59/119 (burn cross-check 0.56 vs 0.50 a frame); the
  12 without an update split uwRev 8, joint-key 4; a fix needs incremental fillets (joinery), not the declare.
- **K1147** · K1142's guard protects a person, not another agent's pass: the `scripts/` phone runners never
  take the phone lock (`.claude/probes/agents/phone_lock_take.ps1`), and the watchdog arms only after the `am
  start`, a few unwatched seconds (arm it first; `docs/design/K1142_phone_guard.md`, Handoff).
- **K1151** · Invalidating the S3 label pass's sampled D32F depth after its draws adds 31-34 ms a pass on the
  Pixel (s3d2), where K923's invalidated D24 renderbuffer cost nothing; the mechanism is untested
  (`docs/design/K1040_s3d_tent.md`, Handoff). S3e tries the renderbuffer (K1097).
- **K1165** · S1i leftovers (`docs/design/K1114_s1i_rounding.md` Handoff): sites 03/04 sit 2 px off S1f (another
  corner's root gate); `dEdgeK` unused once `dEdgeTip` > 0; S1g's doc quotes gate699 as 0.125/0.0006 (probe:
  0.1270/0.0007); q5 blobs 448 vs S1f's 451 (no g1 baseline); `s1i_angles.ts` misaligns its "today r" column.
- **K1167** · Pre-rewrite knotmaze SHAs quoted in other repos (claude-config's ledgers, notes and memory;
  levi.dev; hex-grid) name commits GitHub no longer serves. `.claude/probes/K1164/commit-map` (a copy in
  ~/Backups) translates them; `remap.mjs` beside it rewrote this repo's (K1164).
- **K1174** · `run_locked.ps1` (the K1040 s3 kit) releases the perf lock in its `finally` but leaves node
  running, so a pipeline stopped early (`Select-Object -First n`) times unlocked; S3f did it twice, 2026-11-03
  20:34-20:36. Kill the child in the `finally` (`docs/design/K1040_s3f_draw.md`, Handoff, Commands).
- **K1177** · K907's `scripts/phone_pass/k539_g31.mjs` and `pixdiff_g31.mjs` are only parse-checked, never run
  on the phone: round 2026-10-30's brief (b581f620) left them out. The next K156 round runs each once.
- **K1181** · The laptop's knotmaze checkout still has the pre-rewrite history (K1164): before its next use
  there, fetch, then reset to origin/master (after saving any local work); never pull, which would merge the
  old history back (Levi 11-04 dropped K1166).
- **K1191** · K1139 Stage 4 leftovers (`docs/design/K1139_s3b_fix.md`): the full model's 12/6/11 threshold
  flips; no arc-true tau rate or obliqueness in the classifier; ji 147 arm 1's bright GPU colours (gk as
  recorded doesn't make them: 22F, 4c7867da, `.claude/probes/K1191/gk147.md`). 19D: the rest blocks no merge.
- **K1194** · Cursive v7.0: c's lead-in is rough FAIL in c-initial words (facet 0.0098), and the er and es
  solves stop at MAXFEV 3000 (`docs/design/K1112_cursive_j3h.md`, Handoff)
- **K1195** · `scripts/preview.ps1` (K1188, f5035e0d): a src-* folder that `git worktree remove` half-deletes
  (a file held open) loses its `.git`, so the fallback keeps it and later -Ref runs of that sha under that
  -Root are refused as a live run until it is cleared by hand
- **K1205** · A warm Pixel draws fabric at rest at 30 fps: at thermal status 1 (skin 39-40 C) 0 moves read p50
  33.1 (builds 36aed2d5 and fbc1b212) while 7 moves held 16.7; cool, 0 moves holds 16.7 (K1139's passes
  `.claude/probes/rounds/2026-11-05-k1139s5`, `-s5b`). Cause untested (notes)
- **K1215** · Run I's first ab22c run (22I): the retired page lost its backdrop from fat11 f13 on, threads
  pixel-identical; two reruns clean, the flaked files overwritten. Cause unknown; if an A/B shows it again,
  keep the run (`.claude/probes/K1186/batch22i.txt`).
- **K1217** · Reset path during the winning move (K647, adee40a6) stops the clock at the press, up to one
  move's travel before the arrival a live finish records, so a press can shave that off a daily's time (22J's
  report). Fix: record the arrival's time.
- **K1221** · K1211 S3's leftovers (66752e75): the web light takes the turn's inside from a sign that can flip
  on a near-straight band (a flicker, untested); loop ji 88's lit edge dips 4.9 luma at k0 (in master too); x4
  ji 125 bumps 4.6 at k7. `docs/design/K1211_s3_lit_edge_web.md` ## Handoff
- **K1222** · K1211 S4's leftovers (42e2a7cc, unmerged): an off-route arm near the joint centre takes up to
  0.31 of the pulse colour (junctionBase's min-width blend); the sharp fork's step off the gold edge grew
  0.098 to 0.135 (model). S5 reports both. `docs/design/K1211_s4_soft_light.md` ## Handoff
- **K1224** · Pulse timing against 7474d09b: about 1/8 period later at cross ji 33, and loop ji 113 shows 6
  pulses where 7474d09b shows 7 (S4 and S5's arm pulse-tree changes for Levi's K1139 looks; K1211 S6's
  sheets).
- **K1226** · K863 J3l's leftovers: l's word-end stub is short and steep (fix in l's tail form; add l to the
  locality spots); o's tail lifts little; f's tail ends below the tie stroke; z's tail-start kink and q's body
  kink near the baseline are v6.8's; Q1s's facet 0.006 vs the 0.0053 bar; fiji's ij keeps v6.8's dots (K1198)
  (`work36/NOTES_k863l.md`)
- **K1227** · Cross ji 112's lip at (1086,195) and cross ji 155's grey-teal sliver: a web rim's near-level edge drawn
  in 4x MSAA coverage steps, as a ribbon's own edge is; left as is unless Levi wants it softer (fix: an analytic edge ramp on the web's
  rim; K1218 S4's handoff, `docs/design/K1218_s4_route_edge.md`).
- **K1229** · Where a gold band leaves a cover strip, master's edge sits 1.0-1.35 px inside 7474d09b's with a
  0.4-0.5 px kink (loop ji 122 at x <= 828, x4 ji 149); S4's ramp moves it under 0.03 px; unattributed (K1218
  S5's handoff).
- **K1230** · K1218 S5's swept arcs grow JUNCTION_FRAG from 32,884 to 34,759 B (on its branch); the junction
  shader's and its explore variant's cold compiles (K307's warm-up links both) are not timed.
- **K1232** · Text joints keep the settled paint during the trace reveal: K1220 S2's fans and master's discs
  alike show a darker band under the trace's bright tint (ai at 20%); inferred from the sheets, not traced
  (K1220 S2's handoff, `docs/design/K1220_s2_text_forks.md`)
- **K1233** · A dark V at the crotch's end on the casing band at the a's J in ai: a gap-mask slot, the one
  K580 s5 left unidentified, not the fork's material (K1220 S2's handoff)
- **K1234** · A stepped colour edge near the i's root, on master and K1220 S2 alike; likely the root's paint
  (K620), not attributed (K1220 S2's handoff)
- **K1235** · K1040's band pass (S4a, f294dc08): its CPU prep takes 14-162 ms per scene on top of the label's
  8-102 (S5's scope), and its tables copy the label pass's PTS/CHAIN/SPAN instead of sharing them (Handoff in
  docs/design/K1040_s4a_band.md)
- **K1237** · K863 J3m's leftovers: o's word-end tail has a small notch where it parts from the o and fails
  the census's rough check (J3L's tail did too); f's spur was viewed only at the sheets' 9.2 u pen
  (`.claude/probes/K863/trace/work37/NOTES_k863m.md`)
- **K1238** · ia at xh 2, the i fork: a dark arc and a small dark triangle on the stem above the fused joint,
  the crossing gap where the body's dome passes over the stem (about 1.7 fh along the tip arm). A fix needs
  fan rims reaching the tip's centreline there, or crossing_gaps treating the own-junction crossing as a joint
  pair (K1220 S3's Handoff, `docs/design/K1220_s3_i_forks.md`).
- **K1241** · K1220 S6's untracked `.claude/probes/K1220/s6/crop.mjs` sizes its output from argv unchecked: a
  call with the out path second (`crop.mjs rest.png out.png 1140 1000 260 200`) asked Buffer.alloc for
  1000·200 × 260·200 × 3 = 31 GB, and node reached 15.5 GB at 16:10 on 2026-11-06. Commit memory fell to 2.2
  GB free and Claude Code reaped a background shell. Fix: validate the numbers and cap the output (the tracked
  copies under K1139/K1208/K1220 too).
- **K1250** · A pulse's glow inside a junction is not perfectly smooth (Levi on K1244, 2026-11-09: 'I guess
  it's ok, but it still isn't perfectly smooth'). K1240 repaints it on one junction polygon (paint on the
  outline's geometry, Levi 2026-11-06); recheck on K1244's sheets (.claude/probes/K1211/out6/) when the
  outline reaches the app.
- **K1265** · rp=sdf at max fabric has no same-state pair: it never sleeps, so its pages froze in different
  states. Restore one captured state on both pages (captureScene / restoreScene) and pair them (K8 Handoff 1)
- **K1266** · rp=sdf: where a curve folds tighter than the ribbon's half-width, two quads may still both draw
  a hair-thin strip; sdf_gap_bind.test.ts checks only for holes there (K8 Handoff 1)
- **K1267** · Form B (src/render/field/) jumps under 0.01 px jitter where the outline no longer does (K1247 stage 9, ad313cd7):
  def corners 34/35 r 2.0 -> 0.765 h, muse_hash 105 3.325 -> 1.168 h, no V at g41_user_tw64 63/105. The outline keeps the
  fixes; port them only if form B stays the reference in motion (k1247s9_formb.ts; docs/design/K1247_s9_continuity.md)
- **K1270** · Max fabric's weave shows a light blob inside one dark eye, (780,960) of a 2400x1350 shot, on the
  default path and rp=sdf alike, so it predates K8's fix; not attributed
  (.claude/probes/K8/sdf_cost/out/crops/maxfab_weave.png, untracked)
- **K1284** · K1279 leftovers: a pass span that runs into a junction keeps the straight reach, a choice from
  positions that can snap (not seen in the jitter runs); fade steps under the bar (max 0.04 at d 0.001) from
  the span walk's h/4 steps; cut 273 spot b keeps a 79 px sliver at 0.74 ink where form B is solid
  (docs/design/K1279_crossings.md handoff)
- **K1285** · K1277 leftover: muse_hash keeps 58 px of fill cracks at rest in 49 spots, worst 5 px at (31.11,
  1.22) and 4 px at (20.32, 20.34) (k1277_cracks.ts --near; docs/design/K1277_triangles.md handoff)
- **K1286** · K1277 leftover: up to 16 dense border pieces on def use fill_tri's equal-fraction fallback, and
  def's chain point counts change on 7 recorded frames with the same diagram (chain 16: 34 to 36 at frame 25),
  a count from positions (docs/design/K1277_triangles.md handoff)
- **K1302** · scripts/phone_pass idle_wait.ps1 exits at once with 'no phone connected' when the wireless adb
  link has dropped though the phone is up; it could adb connect once before giving up (K156 round 2026-11-10d
  rerun handoff, docs/design/K156.md)
- **K1336** · band_gpu.ts alphaCpu lacks K1324 s2's self-pass burial term (draw.ts selfBury, BAND_FS zAtS), so
  that CPU mirror disagrees with the GPU at self-crossings like muse_hash x22 (943ae592)
- **K1347** · Census vs app at g41_user_tw64 (5.19, 17.60): the census band gives .888 where the app gives 1.0
  (on master before K1324 s3 too); the census crop shows a needle and a hard diagonal there
  (`.claude/probes/K1324/out/s3/moved8x/spot_003.png`)
- **K1354** · K1346's fold checks (bandFoldScan, bandFoldsClean) cost 0.5-0.7 ms per def frame; the fast exit
  could reuse the band builder's inner points (about 0.5 ms). One app ABBA (K1346 s2 run 2) put def band +0.85
  ms over a 0.5 spread while Node's band is equal; one quiet app ABBA settles it
  (docs/design/K1346_s2_fold_speed.md handoff)
- **K1358** · K1341 s3 residual: muse_hash fill/band pool +0.33+-0.26 / +0.65+-0.37 ms in swap-averaged A/B
  (per-pair intervals include zero in 2 of 3 pairs; def gates hold). If pursued, bisect wrapL sites in
  zAtC/footNear/dSC or the GC shift with k1341s3_ab.ts swap pairs, not the s2 tool.
- **K1371** · rp=gf's drawn tables trail the physics by one build (18-19 ms desktop, 34 ms Pixel) since they
  build in gf_worker.ts; and buildFieldSceneLean skips diag-only fields, so a buildTables read of one is
  caught only by gf_build.test.ts and the in-app verify, not the digest (K1362 c1).
- **K1373** · Pixel GPU: a program behind a stencil EQUAL class+1 test is not rejected before shading (EQUAL 0
  is); cause not isolated (docs/design/K1362_s5_tiles.md, lever 2).
- **K1376** · rp=gf pass: a fixed per-size cost of unknown cause. Pixel t32r over three sizes (2026-11-13): def
  about 8 ms + 6.6 per Mpx, muse_hash 9-10 + 10, fat 3-4 + 6; desktop 617 keeps 74% of 822's time at 56% of
  the pixels. K1362 s8 starts here (docs/design/K1362_s8_intercept.md; s7 addendum "Pixel results").
- **K1379** · rp=gf probes: a K1362 bench cfg with `cover: true` leaves GL error 1282 at the scene level on
  the desktop (t32rlgyc3 alone shows it; every pass reads 0, the cmp is unaffected). Not chased
  (K1362_s11_layer_state.md handoff, Checks).
- **K1380** · rp=gf: the per-frame program choice (GF_TIERS t32rlgyjfc3, K1362 s12) compiles one more program
  at startup. Measure the Pixel's first-frame compile before rp=gf goes on by default
  (K1362_s12_corners_faces.md handoff).
- **K1385** · rp=gf: after gf detaches (a failed attach or a fallback), a sleeping knot can show stale fans,
  gaps and fill meshes until its next awake update, because gf turned the fans off and skipped
  renderer.update() while attached (K1369 s2 handoff, docs/design/K1369_s2_motion_rate.md)
- **K1390** · rp=gf snapshot channel (K1369 s4, opt-in __knotGfOpts.chan): it builds every crossing, while
  main's path skips crossings the reveal has not shown (GATE_LEAD), so tables may differ during a reveal; the
  exact check ran only at am=instant
- **K1391** · rp=gf snapshot channel (K1369 s4): builds use the newest physics snapshot, not main's
  interpolated state; while it is open, main's updateCount and the reveal effects' lifecycle stop advancing
- **K1392** · rp=gf snapshot channel (K1369 s4): closes for a live pluck, flow above 0 and splineBend (those
  fall back to main's path)
- **K1393** · rp=gf depth 2 (K1369 s4): intro-i sim/wall 0.03-0.07 below today's on the Pixel (the gf worker
  lands on cpu6 15-50% of the time). Depth 1 outside the reveal (K1383 s1) fixed sim/wall (.87-.91) but cut
  intro-i to 19.5 builds/s against 50-54, so depth stays 2 at rest; the fix is a cheaper build (K1386)
- **K1394** · Pixel A/B rests: 120 s rests left the second rep at thermal 1 in two of four K1369 s4 runs (s4b,
  s4d); rest longer or to a skin temperature (.claude/rules/probes-phone.md)
- **K1397** · rp=gf reveal approximations: the tables lag the masks by the build depth; pieceD unscaled in the
  ko forms; tip glow from the live mirror; a corner shows only once both arms are full; edge AA scales with
  the mask; the Pixel runner (k1383_motion.mjs) stops at sim sleep (K1383 s1 handoff)
- **K1400** · rp=gf: a form B fillet joining arms of different sections takes the nearer arm's colour; today
  has no counterpart; and at muse_hash the both look outlines every thread with smudges at crossings, where
  today outlines merged junction silhouettes (K1389 s1 handoff)
- **K1401** · rp=gf: a frozen state can show the previous build: the frame loop skips the update while a build
  is in flight and nothing marks the frame for redraw (b.J fill at SIMT=20, 29k px; K1389 s2 handoff)
- **K1402** · rp=gf look (K1389 s2): in channel mode the colour positions are computed on main at install; the
  colour target is 8-bit (1/255 steps); a layout change between gather and install indexes the previous
  build's positions for one frame (not seen) (K1389_s2_colour_table.md handoff)
- **K1406** · Lean under xp=threads and fi=fuse: applyExploreGaps flushes every chain, so lean pays s1's full
  under-march cost there (K1387 s2 handoff, `docs/design/K1387_s2_lazy_march.md`)
- **K1411** · GPU census (k1362s2_census.ps1) probe pages die with 'Execution context was destroyed
  (navigation)' when src/ files change mid-run (Vite full reload); two fix23a runs died this way. Census reads
  for K1407 run 23A used the CPU mirror (s1; proven equal to GPU in K1362 s2). Run the GPU census with no
  other work in flight; check the dev server + perf lock first.
- **K1412** · K1407 stray residual (23C): 23 stray remain (census fix23c total 61 vs base 239). By kind/owner:
  9 arc (7 r/q still off, 2 same-r) + 10 side + 4 thru; the side block cluster is g41_user_tw64 j54/j55 (9 of
  23 there, 7 'side B term none' + foot) tied to gf's straight-reach aLcut vs form B's quad reach (arm a=2 of
  j55: aLcut -19.0 / aL 0 vs form B 2.74 / 2.13: member2's ramp is poisoned to 0 so pieces split into own
  surfaces unburied), and the arc remainder to CF reading gf's w (sample marginAt, straight-reach arm windows)
  where form B reads marginOf exact over arm windows + quad lengths. References:
  .claude/probes/K1407/out/23C/handoff.md. Next: port quad reach + arm hosting into gf (or give CF w an exact
  marginOf) and re-attribute; the bench-speed constraint binds that work.
- **K1413** · K1407 corner speed residual (23C): the exact-V + closed-form growth (corner_cf in
  gpu_field tables) costs more per rebuild than the tracked integral it replaced. Same-server (5483)
  k1362c1_bench.mjs drag spans: master tables p50 def 14.5 / fat 10.4 -> new 17.8-18.5 / 16.9-17.0 (work p50
  16.3/12.4 -> 19.5-20.2/18.7-18.8), over Done 4's +10%. Node phase medians (def census scene): corners 14.4
  master -> 18.0 new (solveV 3 + CF grow 7 ms warm; w memo + w(V)=0 skip already in, digest unchanged). Next:
  cut CF per-corner cost (arm-piece reuse across a junction's corners, or a cheaper w) and re-bench.
- **K1420** · rp=gf bench baseline: preview builds read p50 def 15.7 / fat 15.45 ms per rebuild on master
  (K1407 c1, out/c1/bench_c1*.json) against 23F's dev-server 11.6 / 12.0; cause not measured (matters for
  K1413)
- **K1421** · test/render/field/g2.test.ts exceeds its 120 s timeout when the machine is loaded (K1407 c1,
  during two censuses); 67 s alone
- **K1422** · K1417 residual (24A): rp=gf border look, dark-mask dilated IoU 0.21 against today (counts 2,268
  / 2,398 pass; 2830d103 0.14): dashes gone, outline faint; centre-sampled field ink speckles against today's
  MSAA mesh coverage, so 0.5 likely needs area-averaged sampling (wider outline sample, MSAA chain), not
  another threshold (.claude/probes/K1417/out/24A/)
- **K1425** · rp=gf in the border look (tlk=border) does not draw the pulse/telegraph indications in the
  cleared interior: today's border branch composes them over an empty base with their own coverage
  (ribbon_shader hiRgb/hiA), while gf's LOOK_COMP_FS border draws only the stroke over form B ink, and o1
  carries colour with no indication-coverage channel (24C, K1414 part 2). Fill (the default) matches today; a
  fix needs the pulse/tele strength in a coverage channel through the look pass and composite.
- **K1428** · K1407 seam metric (k1407c2_check.ts) cannot separate the g41_def_tw64 notches (dip 0.06 at
  30.84,12.46 and 30.93,12.33) from ordinary concave V corners (0.05-0.09), so those cannot be called fixed by
  it; the def ones (0.10-0.22) it catches (Handoff c3)
- **K1429** · K1407 c3's GPU census lost its WebGL context once (GL error 37442, group 1) while preview builds
  ran on the machine; inferred cause, not isolated; the group re-run alone was clean
  (.claude/probes/K1407/out/c3/census_c3g.log)
- **K1437** · rp=gf: about 2,030 tie- and ramp-class smudge finds on master over the 12 census scenes (11 of
  11 sampled real by eye; 431 dstray:tie in muse_hash alone); per-scene counts in
  .claude/probes/K1433/out/scan/summary.txt; K1435 is the fix path
- **K1441** · rp=gf after K1435's tgr: lie-along and overlap sites unchanged (ring 19.63,20.34; g41_ring_tw64
  19.78,20.37; muse_hash 22.09,34.40); worse than master at g41_user_tw64 17.80,9.55 (soft dark band); a new
  soft nub at muse_hash 34.29,18.93; smudge 2's 6 px wedge (same on master and rp=outline); thin ramp finds 20
  to 285, mostly invisible at 4x
- **K1442** · rp=gf census: K1407 c5's 32 new exceptions (form B's demoted-arm V) now hide a sliver at
  g41_def_tw64 21.27,10.81, a wedge at user_tw42.lightpaper / g41_user_tw42 16.68,5.59, a tick at
  g41_user_tw64 1.63,17.29, extra ink at def 20.75,33.19 and g41_def_tw64 20.58,28.72, and seams in
  g41_ring_tw64; K1436's reference-free test should replace the census (Handoff c5); also an unexplained bench
  reading (p9ar6 round 2, 4.78 ms GPU over 271 frames)
- **K1443** · rp=gf home membership (K1438) leftovers: fadeLength 0 brings back tie bands (690 finds vs 435 at
  default); muse_hash 31.56,7.41 untouched in every variant, plus test flags at g41_def_tw64 11.21,8.29, def
  9.06,6.41, g41_ring_tw64 16.43,2.90, muse_hash 33.64,9.23; spot 5 (muse_hash 19.41,14.16) keeps 6 px of tie
  that rp=outline also shows; probe-only option: start the fade at the tie depth (K1438_Z0 in
  .claude/probes/K1438/)
- **K1445** · rp=gf gfh=1 (K1439) open checks: flag-off pixels against master never compared (rerun
  .claude/probes/K1439/k1439_offab.ps1 -Branch 963029e8 under the perf lock; first try sat in 'loading' 120 s,
  cause unknown); fadeLength 0's hard step is float-sensitive at a depth tent's foot (1 px muse_hash; 2 px at
  0.14, one unexamined): maybe keep a tiny ramp at 0; parity not cross-checked with gpucensus_cmp; Pixel cost
  unmeasured (desktop GPU net pins at 13 ms); the census g41 link settles in two different physics states
  across loads (0d51331b / c1b63637)
- **K1446** · K1423 follow-up: gf's baked gap window (GfGapTable) carries no junction-clearance scales
  (margin/fade per side), no protect waiver and no joint window cap - the measured shallow slots carried
  scales of 1, and junction-adjacent fades are the K1407 lane; bake them if a junction-adjacent shallow
  crossing measures off (.claude/probes/K1417/out/24G/)
- **K1447** · K1425 pulse residual (24H): in the border look gf's pulse mask still misses today's at the head
  junction fan (IoU 0.61-0.80 vs bar 0.8; t100_45 count 1.34x): the field label at fan pixels is an arm piece
  whose crest runs to the junction, where today's fan fills dark with no pulse in border. Needs a fan-area
  pulse suppression in the look (corner/fan reach), not more window tuning. Telegraph in border is done
  (1.017, IoU 0.958). Probe: .claude/probes/K1414/k1414h_ab.mjs + mask_h.mjs, state seed 7 10 moves clocks
  100/100.45/101.3 tlk=border.
- **K1453** · Muse batch 25 overwrote a held perf lock at 06:45 and 07:45 (2026-11-17) during K1449's parity
  and bench runs: the batch's lock step must wait on another owner's lock, not replace it (K1448 brief's How
  to work, chain.ps1)
- **K1466** · the gf census tools (k1407c1_bar.ps1, the GPU census) die with 'Fatal process out of memory:
  Zone' when six scene groups run at once; two at a time complete. Give them a throttle (Handoff K1451 s3,
  docs/design/K1451_s3_home_on_bar.md)
- **K1471** · rp=gf's packed target (K1468): the write's fp16-truncate-then-round is calibrated on the
  desktop's AMD GPU only (0 wrong of 696,613 values, .claude/probes/K1468/exact.mjs). Another GPU (the phone's
  above all) may show a 1-bit residual: run exact.mjs there before gf is judged on it
- **K1480** · rp=gf: programs linked by the compile worker (62964f14) change 169 px at rest by at most 17
  levels against the app's own links (scattered single pixels; 0 px with the worker blocked). Cause not found;
  candidate: the worker's GL context at link time differs from the app's (no float-colour extension, default
  attributes). .claude/probes/K1472/restab.mjs, out/s2/rest/
- **K1483** · rp=gf: today's renderer on Levi's link (3.FGH1HtvQeDjm6e4BII, border look) draws fragmentary
  strokes whose geometry differs from gf's, so it cannot serve as the "where a stroke runs" reference there: a
  border fault on that link is judged against Levi's approved look alone (K1482's sweep,
  `.claude/probes/K1482/out/master/sheets/faults_00..03.png`, left tile of each pair)
- **K1484** · rp=gf pluck ripple after Muse 26D (b01cc37b, K1454): its handoff (c609eadd) says the guards were not measured. Coordinator's
  measure from its saved frames (`.claude/probes/K1454/out/26D/final2/`, pixels over 30 levels from the
  prp=off frame inside 110 px of the pluck): gf against today's count 0.74 / 0.85 / 0.89 at ages 0.12 / 0.3 /
  0.55 s (master 0.52 / 0.43 / 0.52), IoU 0.65 / 0.74 / 0.72 (master 0.49 / 0.41 / 0.50), 0 px with no ripple.
  Not re-run: hold.mjs 60/60 with the ripple on and music mode's auto plucks, DRAG=1, dragcheck; age 0.12 s is
  1% short of the 25% bar
- **K1486** · rp=gf's per-program GPU timers read 16-19 ms each while the GPU is shared with other Chromes
  (K1468 s2 run 2), so they cannot attribute frame time on a loaded machine
- **K1487** · probe captures are not pixel-stable, so a whole-frame A/B cannot prove 0 px:
  .claude/probes/K1482/cap.mjs differs 35-46k px (1-2 levels, stroke edges and the start marker) between two
  loads of one build; the reveal pin does not hold appear_fx's smoke and ember particles (40-624 px between
  builds mid-reveal); the bare ?3 design moves between captures (146k px master vs master). K1468's pixel A/B
  of af53913c is still owed and needs a noise-free capture
- **K1488** · scripts/preview.ps1 -Ref fails from an agent worktree whose node_modules lacks packages: it
  junctions the worktree's node_modules instead of the main checkout's (K1482 s2)
- **K1489** · rp=gf at rest on Levi's link (live 16e0c573, 2026-11-18): a moving highlight lights a few
  strands brown to pink over the black border look, 300-900 px a frame, in a different place every few
  seconds; today's renderer on the same link shows the same travelling highlight on its brown lines (about
  1,000 px change between rest frames 4 s apart). Inferred, not checked: the link's idle effect, drawn by gf
  in today's colours. Open: which setting it is, and whether brown on the black border look is the wanted
  colour (a look for Levi once named). Frames: scratchpad only (liveshots.mjs on the live link, times 10-40 s,
  visit 2 or later)
- **K1491** · rp=gf probe tools that no longer match the page (K1482 stage 4): K1451's `gpu.mjs` live/full
  variants read all black on lookable passes (harness bug); `mirror_caps.py` and the older K1482 mirror tools
  build home-off tables, which match the gfh=1 page only until the page builds with home (K1482 stage 5 item
  0): then they need `HOME1=1`. Fix or retire each when next used (.claude/probes/K1451/gpu.mjs,
  .claude/probes/K1482/)
- **K1496** · K1492's outline fade at crossings x75 and x103 on link A reads 2-7 px at fl 1.2 against the
  fill's 11 (the probe may be at fault: the outline runs beside the over thread; not looked at on tiles), and
  at some crossings the outline fades over a longer stretch than the fill (x104: 28 and 21 px against 18).
  .claude/probes/K1492/out/t_prof.json. K1495 (2026-11-18): x75 and x103 are real and not a fault (the outline there is the corner of a junction
  the under thread dives beneath; today's fill cuts within about 3 px at the same edge); what remains is the
  outline fading over a longer stretch than the fill at x104 and x63
- **K1497** · K1436 bar tool: a scene's master and candidate captures can settle in different physics states
  after its 4 retries (K1482 s6: g41_user_tw64 c1b63637 against 0d51331b), which makes that pair's finds
  meaningless; the bar should fail the scene, or retry until the hashes match
  (.claude/probes/K1436/k1436_bar.ps1, out/bar/k1482s6/ on branch worktree-agent-ad03e8b65a2afa540)
- **K1502** · K1477 next angle (Muse 26H, 2026-11-18): the border stub past a crossing (ring x68,
  g41_ring_tw64 j24/x67) is form B's surface key order: past the crossing both pins' depth hats read 0 (feet
  0.88/1.20 arc past pins, WL/WR = win 0.658), so the under surface wins by centreline distance and buries the
  over edge ink (values in Handoff 26H, docs/design/K1464_muse_batch26.md). Fix in the K1451/K1482 lane: bake
  K1451's pinReach key windows (GF_REACH_SEP 2h, ~1.9-2.2 arc at x68) with home off, watching the census stray
  rise recorded at tables.ts:578 (16 -> 231 without home membership); then k1436_bar.ps1 -Scenes
  ring,g41_ring_tw64 at HomeFlag 1 and 0. The scan's cut find is separately the lkGap centreline cut outside
  the scan's legit zone, where gf's fill already equals today's.
  - owner: nobody since 2026-11-18 19:14 (merged)
  - branch: mainline; last commit: `1dfe82a8`
  - next: Muse 26N cut the build time (bit-identical tables; home on at or under b323cc2b, home off def +3%, muse_hash +13%, ring +11%, fat +50%: the walk itself). Open: that home-off residue, the census form-B stray at x68/j24/x67
- **K1503** · K1476 leftover (seen in .claude/probes/K1476/out/26G/tile_fix_1.png): after 5dfb8810 a short
  dark speck remains in the fill at the left end of where j64's line was, on muse_default_tw (a short dash)
  and muse_hash (a dot); today's fill has none. Check with K1501
- **K1505** · K1482 s7's STRICT bar: one find gone in the CPU mirror at muse_hash 4.73,33.55 (probably the
  fold fix 204aa6db), not looked at; view it at 4x (.claude/probes/K1436/out/bar/k1482s7/bar.txt, raw frames
  untracked beside it)
- **K1506** · rp=gf's 'both' look now takes stage 8's outline cut and master's coverage cut (lkGap's two
  results, 6dd647e0): consistent, but nobody has looked at it on screen
- **K1510** · K1436 bar noise: census scene g41_user_tw64 settles to different physics hashes run to run
  (0d51331b, c1b63637), so its screen finds can move without a source change
- **K1516** · Today's renderer: its junction field draws some arms straight for up to about 3 world units from
  the joint where the thread curves (j55, j36, j49, t65s, t70s, t16e, t2s on link A); cause not pinned
  (candidate: the arm's radial profile runs straight past its grid, joinery.ts near 1191, profArc in
  junction_field.ts, fits only j36 and t2s). Next probe: dump junction 55's profile rows against its thread's
  centreline (.claude/probes/K1482/out/s12/step1_fans.png)
- **K1517** · (renumbered from Muse's duplicate K1515; Handoff 26M calls it K1515) K1503 follow-up (26M): the j64 speck's remaining 51 of 83 px (speck box x 4.95..5.25, y
  3.00..3.20, muse_default_tw; 18 px muse_hash) are form B's own fan/burial seam, not the look's gap: mirror
  ink 0.00 at (4.86,3.09) where today draws fill, lkGap-off viz removes only 32 px, gap=0/fl=0/cr=10 leave it
  unchanged. Fix belongs in the junction field (tables/eval/gf_glsl fan coverage at j64's fan edge, chain
  56/28 ride), hands off in batch 26. K1503 stays open for it. Run P (26P, Handoff 26P in
  docs/design/K1464_muse_batch26.md): cause pinned to the near-null corner at j64 (r = 0 / 0.0064 <= 2aa);
  a seam fill (eval seamFill / GLSL seamIn, hole narrower than a stroke) zeroes the speck box in the
  mirror on both muse scenes, but bar 26P5 FAILS (new 358, mostly def): the gate fires at generic
  r <= 2aa corners and ink moves through the composite. Not landed, per the run's Done 8; the WIP is
  on branch muse-26p-wip (cb42d0ab, pushed) with gf_k1517.test.ts; narrow the gate to corners whose
  sector fill is actually absent, then re-bar. K1504's pinhole is the same seam (wider parting).
- **K1532** · rp=gf with the corner retry on (C1, K1482 s22; gfk=1 after stage 23): the fill look on link A
  differs from the start build at 29 px by 1 level of 255, spread over the frame. Two fill-neutral probe
  builds give 0 px, so the 29 are C1's own; cause untested (`### Handoff K1482 s22`, Numbers, in
  docs/design/K1482_s22_landable_corners.md)
- **K1534** · rp=gf capture floor between sessions: two loads of master on link A (`bgs=0`, 1600x900, DSF 2,
  hash fff8c9e5, one view) shot in different capture sessions differ by 26 px at 1 level in the fill look;
  loads of one session agree at 0 px (border and fill). Cause not found. Until it is, compare only loads of
  one session (`### Handoff K1482 s23`, docs/design/K1482_s23_corner_switch.md; cap23.mjs in the s23
  worktree's .claude/probes/K1482/s23)
- **K1563** · K1493's rewrite left 34 local branches and 58 worktrees on the old history (desktop; none still
  carries the files in its tip tree): each lands only by cherry-pick or `git merge --squash` (CLAUDE.md,
  Commit Policy), and the local object store keeps the 362 MB while they live (claude-config CC157 decides the
  unmerged ones). Nothing enforces the rule: claude-config `tools/agent_merge.ps1` rebases and would push the
  old history back (CC159)
- **K1564** · rp=gf: stage 34b (ac4387f28) left probe-only code in eval.ts and tables.ts: the w / c / p / o /
  q probe modes, the `s34n` / `s34w` fields, the unpacked `aCutC` / `aCutS`. Remove it with no look change
  (captures of one session 0 px, `npm test`; first check nothing else reads `aCutC` / `aCutS`). Handoff s34b
  in docs/design/K1482_s34_j15_spike.md
- **K1568** · rp=gf, stage 36's classing of A_5, A_7, A_8: two fault blobs with no cause read (A_5 j117, a
  vertex-cap ball; A_7 j37+t28s, a flag-headed stub) and 10 borderline blobs with no verdict (`### Handoff
  K1482 s36` in `docs/design/K1482_s36_wedge_class.md`; sheets in the s36 worktree,
  `.claude/probes/K1482/out/s36/`)
- **K1570** · stage 35 and 36 probe leftovers in `$env:TEMP`: `km-s35` (preview builds), Chrome profiles
  `k1482s34b-s35m`, `k1482s34b-s35c`, `k1482s36-m`, and `k1482s36` (a REGISTERED git worktree `src-a52f098bd`
  plus its build: `git worktree remove`, not a folder delete). The s36 worktree lost its node_modules
  junction: recreate it before running probes there
- **K1571** · What claude-config CC157 (the disk cleanup of 2026-11-20) left here, all local and never pushed:
  twelve WIP commits on old-history branches. Eleven `worktree-agent-*` branches carry one commit `WIP before
  worktree removal (CC157): probe scripts kept` (351 force-added probe scripts that existed nowhere else; 181
  on worktree-agent-af9d422422ea42e42 under K1240/proto_g13); seven of them also hold 122 Vite pre-bundles
  (`.claude/probes/<ID>/vite-cache/deps/`), which are outputs: never push or merge those commits as they are,
  cherry-pick the scripts if one is wanted. `cc157-wip-muse-k1220-s6` (738c2f404) holds muse-k1220-s6's 6
  uncommitted tracked changes: land or drop with K1220; that worktree is slimmed (skip-worktree on its tracked
  probe files) and keeps 2.8 GiB of untracked K1220 output. Worktrees CC157 kept by rule: seven that open
  items name (4.0 GiB), agent-abc94fe39cb25940c (K1139's notes), two locked (agent-a0f22901bb5fca4a4 and a
  running stage's). Not examined: three unregistered folders under .claude/worktrees (muse-k1239,
  agent-ab9da9e8941a20b97, muse-k1362-t2) and the 33 registered worktrees outside it. Records: claude-config
  `.claude/probes/CC157/` (run.log, result.json, untracked).
- **K1573** · rp=gf, left open by the ball candidates (K1572): A_5 j68+t30e keeps a ball (1.93 to 1.65
  strokes: its disc lies 2.00 px inside its own arm, the eye points that must keep theirs 1.3 px, a 0.7 px
  margin under the burial's 1 px ramp); no unit test pins the mirror's new burial (the 15 fixture scenes
  change 0 px: it needs a fixture such as a cut-out around A_7 j159); A_7's 1 px at 1707,1132 repeats in a
  fresh session (stage 39) and is unexplained; never run on a ball candidate: the K1436 bar, mazes A_c, A_d
  and the ten D mazes, fill and `&gfk=0` on A_5, A_7, A_8 (handoffs on their branches:
  `docs/design/K1482_s37_tangent_ball.md`, `K1482_s39_ball_checks.md`)
- **K1574** · rp=gf, stage 38's t81s candidate (K1560), only if Levi takes it: the bar and 17 mazes are
  unchecked on it; `cornerDepth` adds 2.2 ms to link A's table build (15.5 to 17.7 ms); one soft partial pixel
  at (937, 1144); on its branch the END-ARM BURIAL lore line and a `gf_pack.ts` comment carry stage 35's old
  `a34` formula (handoff: `docs/design/K1482_s38_t81s_more.md` on its branch)
- **K1576** · Stage 38's probe leftovers in `$env:TEMP` (stage 37's are gone: stage 39 removed them, checked
  2026-11-20 20:58): `k1482s38p` (builds, registered worktrees `src-d1c25f5fe` and `src-67f8756f2`),
  `k1482s38p_631*.log`, `k1482s38_*.py`, Chrome profiles `k1482s34b-s38m`, `k1482s34b-s38c`, `k1482s36-s38m`,
  `k1482s36-s38c`. They go once K1560 is answered. Registered worktrees go by `git worktree remove`; never the
  kept profile `k1482s27live-profile-20548`
- **K1590** · K1584 stage 5 cut ends, from the place-by-place sweep of what it changed since stage 4 (all 853
  places viewed: 530 ok, 323 flagged, about 149 of them rough cut ends; gap worktree
  `.claude/probes/K1584/s5/sweep/sweep_A.jsonl`, `sweep_B.jsonl`). Four read poorly: A_a x344, D_9 x239,
  A_d x182, A_b x84. Not a stage unless Levi names them (`docs/ledger_notes.md`)
- **K1591** · K1584: 25 under-border sides stay closed on screen through every gap stage with no junction
  beside them (the border runs on): A_3 x221; A_4 x121 x247 x295 x304; A_5 x135 x138 x303; A_6 x160; A_7 x84
  x280 x353; A_8 x4 x198 x277 x304; A_9 x116 x198; A_b x9 x145 x352; A_c x133 x270; A_d x24 x194. Cause not
  found (`.claude/probes/K1584/screen/screen.py` counts them)
- **K1593** · K1584 stage 5 leaves K1585's junction stubs standing alone (sweep class `float`: 40 of the 853
  places, most on D mazes; the stub is on today's build too). K1588's junction rule removes them: all 8 viewed
  on the scratch build of both, and 48 sides go from gap to no border. Closes when K1588 lands (notes)
- **K1594** · K1584: 107 of the sides still closed on screen have a junction right beside the crossing, and
  K1588's junction rule does not open them (closed sides on stage 4: 441 to 439; on stage 5: 132 to 130;
  scratch build `k1588-comb` 6764cc1fa). Cause not found; with K1591's 25 they are all that stays closed. No
  stage unless Levi names places (`docs/ledger_notes.md`)
- **K1595** · K1584 stage 5: a border cut twice beside a junction, at the crossing's gap (wanted) and again at
  the junction's rounded corner, which leaves a loose stem. 7 found on the A mazes (device x,y: A_a 1600,1619;
  A_c 1585,1359; A_6 1362,1615; A_5 1270,747; A_b 1370,554; A_6 1269,326; A_d 2199,952 = x264). Cause not
  found; K1588's rule leaves all 7 unchanged. ANSWERED by Levi Nov 24 16:35: at all of them today's picture is correct and both later columns (stage 4 and stage 5) are broken, so the bar is today's look inside each ring: the stem stays joined to the cup, no cut there at all (my page text that a gap at the crossing is wanted there was wrong). Read-only diagnosis agent started 16:40 (worktree .claude/worktrees/k1595-diag, branch k1595-diag at 9894c1091, findings docs/design/K1595_findings.md there); DIAGNOSED 16:55 (f4f616890 on k1595-diag, docs/design/K1595_findings.md): the cup is the rounded corner joining the crossing's own under and over threads at a junction, and the gap's far term runs on round it (not an under border at a crossing); 50 places of 5 px or more on 12 mazes at stage 5, 7 at stage 4, 0 today. Rule (findings Q4): a crossing's gap on a border stops at the junction corner its two threads share, tangent point minus one arc step; mirror: the seven go to 0 px, 942 px change in all. Goes into K1584 stage 7 with K1601's rule K. Open look for Levi with stage 7's pictures: stage 4 also opens a short gap at the stem's far end, a real crossing 0.8-0.9 arc from the junction, where today has none (stem reads detached at 4 of the 7): zero as today, or a short gap (notes)
- **K1597** · rp=gf, seen while viewing K1588 and already on K1584 stage 4: a stray dash at A_c x303 (device
  1527,447); a 1 px light slit at A_3 x195; slivers between two close borders (A_8 x320 a 28 px island, A_6
  x77, A_4 x45, A_6 x2). K1588's rule skips an arm that passes OVER its crossing, so those junction sides keep
  stage 4's look (the A_b x130, A_a x195 kind)
- **K1598** · Probe tools: K1584's `framediff.py` tests luminance and misses a border change on a dark fill
  (use K1588's `fdiff.py`); `.claude/probes/K1584/screen/screen.py` aligns on its FIRST capture, so two runs
  with a different first capture differ by a half pixel on one maze and by 1 to 4 sides in the totals (stage 5
  closed: 133 or 132). Compare counts only within one run
- **K1602** · rp=gf, from K1601's diagnosis (docs/design/K1601_findings.md on k1584-s7): (a) K1586's eye A_3
  x100 on today's build - the over thread's upper border ends 4-5 px short of the ring before any gap pass
  (probably what Levi saw; own diagnosis needed), and gap stage 4 adds a 10 px slit in the ring that rule K
  leaves (a side-by-side contact, not a crossing); (b) gf_look.ts about lines 581-597 (K1476 tail): comment
  says a no-end border keeps its room, code gives the full window; (c) A_b x76 gains 25 px at stage 5 from the
  near-crossing term, unviewed
- **K1606** · K1584 stage 7/7b leftovers: A_3 x100, A_5 x258, A_8 x41, D_3 x100 went back to the stage 4 look;
  A_8 x304 gains a gap (no border removed); K1595's corner count (50) was too high; probe faults: pxdiff's 14
  px box misses outline pixels at 3x (use 40), the changed-places tool's 0 px miss at A_5 x277, cap7.ps1 has
  no retry on a frame timeout and needs warm profiles (warm7.ps1), wcap.ps1 logs carry no build stamp; a stray
  k1436s3-prev vite preview listens on port 5652 (look before stopping)
- **K1610** · K1584 stage 9 leftovers: A_3 k63 keeps a 149 px loose piece (today 156); stage 5's loose pieces
  are back at loose-side balls A_3 k103, A_5 k185, A_a k101, A_a k202, A_c k141 (29-77 px); A_9 k43 1 px
  unexplained vs stage 5; A_a x344 reads bare (docs/design/K1584_s9_brief.md handoff, branch
  worktree-agent-a2dfb242b056cf793)
- **K1613** · K1584 landing (f915561ca): about 470 px on the 21 mazes where the junction rule (K1588) applies
  only partly at joint corners and border stub ends beside stage 8's cut ends (up to 23 levels, a few px a
  place, 8 to 21 a maze on the A mazes); no gap changes. Sheets
  .claude/probes/K1584/land8/out/sheet/dev_1..3.png, miss_1.png in worktree k1584-land8; numbers cmp4_t1.json
  there. Also: K1584_s3_brief.md lines 62 and 95 link an untracked counts_s3.md
- **K1614** · K1584: at fade 1.2 a tight wedge's ball keeps less ink than stage 8 did (k63 57 against 76 px,
  k176 56 against 83); fades 0.14 and 0.5 about equal. A narrowing confined to the ball cuts a loose centre
  dot (stage 11 fix 2, reverted b6d87aaf3): a fix must spread over the wedge's 3 radii and pass
  .claude/probes/K1584/s11/dot11.py. Also k63's ball centre is its own ink piece in today's look too (156 px
  today, 127 now). (docs/design/K1584_s11_brief.md handoff)
- **K1617** · K1584 s12: at A_3 x254 and A_9 x320 the new crisp gap leaves only 1 to 2 light px at the cut's
  acute corner (screen.py reads part); widen only if Levi marks them (.claude/probes/K1584/s12/band12.py)
- **K1623** · Today's renderer draws the border thread look with broken-up borders across the maze interior on
  ?3.FGH1HtvQeDjm6e4BII (master 843e32370); gf draws the same state cleanly. Moot at the flip (K1619's side
  finding, docs/design/kink_diag.md)
- **K1628** · gf reveal: jnEntries rebuilds the junction cut list every revealing frame, about 7 ms of main on
  the desktop, Pixel unmeasured; measure in gate 1's phone run, cache if it shows (K1395 s2, gf_app.ts)
- **K1629** · gf reveal checks: rainbow's colour bar cannot be measured while the sparks differ per load (pin
  or mask them); K1395 s2's sheet.py crashes on am=instant; dbg.py needs a reverted debug shader edit
- **K1630** · K1626 joint eyes (landed 3a799f7f2): an eye short of arm material at a thread-width change stops
  pushing until the next width change (openings of released eyes after a jump unmeasured; closest pair 1.75 w
  on Levi's link, 1.58 w on ?1), and an eye stuck after a grab is never released; eyes limited by arm material
  stay under 2 w (J64 1.84, ?4 J5xX19 1.47, ?7 J115xX178 at 44% of its bound); ?8 sharp turns 3 -> 7; stage
  1's lengthening is off at widths >= 0.7; no build sleeps at tw 0.75 within 40 s on his link
  (docs/design/K1626_s3_brief.md handoff)
- **K1634** · rp=gf: a look program's first draw occasionally takes 0.5-1.2 s with no GL error (1 of 2
  one-browser runs after K1604's fix; s11 and a no-discard variant too; master 2-3 ms in the same sequence).
  Cause unknown; probe .claude/probes/K1604/s13/cdraw13.mjs times first draws on a fresh profile
- **K1640** · rp=gf: a 1 px spike about 4 px long past a tight corner at A_4 j120 (capture pixel 1838,661;
  K1585 s1 census, .claude/probes/K1585/). Tight corners keep today's ball, so it needs Levi's look before
  anyone touches it
- **K1637** · After K1636 (a547b40e0): one squeezed splice left on A_6, (4.5,6.5)|(3.5,5.5), radius 0.395
  against 0.40, not a loop mouth, cause untested; sharp outline tips at the new A_3 and A_7 spots
  (page_k1636_s1.png in the k1636-s1 worktree, asked Levi 2026-11-29); idea from K1626 s7: a generator rule
  for 2-segment bridges between two different joints whose twist eye is pinched against a joint (where ?7&gs=6
  tears)
  - owner: claude session 09c7a672 (opus agent, stage 1, started 2026-11-30 00:50)
  - branch: k1637-s1, worktree .claude/worktrees/k1637-s1; last commit: none yet
  - evidence: `.claude/probes/K1637/`
  - next: the agent's report: view its page, land by squash merge, send Levi the page
  - brief: `docs/design/K1637_s1_brief.md`
- **K1644** · K1637 s1 result (2efc225e9 on k1637-s1, handoff in docs/design/K1637_s1_brief.md): no generator
  rule can clear junction arms resting under 1 w from a crossing. 117 of 118 are splice host arms half a
  lattice edge from a crossing, at tw 0.8 only (D and L mazes have none); whether the crossing slides away in
  the settle decides it (113 of 423 that stay within 2.05 ctrl end bad, 4 of 1037 otherwise). Banning such
  ends costs 34-91% of junctions. Lever left: physics or render for a crossing that stays within half an edge
  of a splice junction; idea: move a crossing-to-turn splice end toward its turn in maze_apply (cannot fix the
  62 crossing-to-crossing ends); ?7&gs=6's pinched bridge uncovered. Do not rerun the generator rule
- **K1647** · rp=gf: during a pluck the plucked section's own thread stays drawn under the overlay; today's
  renderer hides it on link A chain 3 ctrl 6 (408 px) but not on chain 0 ctrl 10. Also 1-2 frames after gf
  attaches the pluck strokes already use gf's colour over today's ribbons (K1538 s1 handoff,
  docs/design/K1538_s1_brief.md; evidence .claude/probes/K1538/, out/ untracked in the k1538-s1 worktree)
- **K1651** · rp=gf: A_3 (1762,971), a grey line where thread 74 ends on thread 66, 46 px from junction j143;
  not the inherited window, and stage 1's ring-ink candidate is ruled out (p7, p5); inferred: a narrow wedge
  in the ordinary crossing cut (K1635 s2 handoff, docs/design/K1635_s2_brief.md)
- **K1652** · npm test under machine load times out k895 phone_pass, paint_fx's reveal mask and
  corner_continuity (B); all pass unloaded (seen by K1635 s2, 2026-11-30)
- **K1655** · rp=gf opt-in snapshot channel (__knotGfOpts.chan) on master draws the look from stale arc tables
  (KGEOM, kcv: main skips renderer.update while it is open; 300,154 px on L, 24,900 on A_4 against main's path
  at one frozen state) and leaves the overlays' under windows stale in a drag. Fix for the first: ec973a62e on
  k1643-s4; both land with K1643 stage 5
- **K1660** · K1657 perf.ps1 A/B harness favours its first slot: master against master reads +3.6% gwMs p50 in
  slot 2 (A_4). A cost gate needs balanced order (ABBA) or a per-slot control. perfP.ps1 (one-build patched
  A/B) measures nothing: the 84 s compile outlasts its 30 s window (.claude/probes/K1657/)
- **K1661** · K1656 probe tools: the debug readout draws only paper when a capture compiles two programs, and
  the step finder is too loose (flags places with 0 changed px) (.claude/probes/K1656/,
  docs/design/K1656_s2_brief.md handoff)
- **K1662** · K1643 s6 (branch k1643-s4): the gf worker bundle goes 131 KB -> 283 KB once it imports gf_look
  (pulls in pixi): split gf_look's pure parts before any worker bake lands; the tablesMs stat reads +15 ms
  with chanGw on where the CPU profile shows +1.4 ms; the same bake is 1.7x slower in the worker than on main
  (unexplained); cap_s4 with -HashFrom/-PinFrom wm1 read hash 66c0bada six times on A_4, not followed up
- **K1664** · Worktrees to remove once follow-ups are done (delete each node_modules junction with .Delete()
  first; removal waits on Levi's yes per CC160): .claude/worktrees/k1654-s1 and the detached master checkout
  .claude/worktrees/k1654-m
- **K1667** · K1650 s1: cold D runs 34.6 fps against master's 38.8 in the 5 s after gf's switch-in (it
  switches in about 125 s earlier; warm D matches at 39.6 / 39.4), cause not measured; before the switch-in
  main on D is held by today's renderer's flow frames (about 24 ms a frame, inferred, not traced); the
  midReveal option is not exactness-tested (not a default)
- **K1672** · quiescence.regression test 2 (the wound window < 0.07) is a chaotic pin: master nudged by 1e-6
  fails it (0.120), so any physics change re-rolls it. Make it an ensemble or re-pin it when the physics next
  changes (.claude/probes/K1643s11/notes.md, wound.ts)
- **K1675** · K1650 s2 leftovers: a one-time +12.4 MB renderbuffer step at about 513 s in both 10-minute A
  series, cause unknown; no confetti warm when confetti is off or reduced motion is on at load, so a first
  burst after turning it on later stays cold; the warm keeps about 1.4 MB of GPU buffers resident; at rest
  with flow off A still draws about 28 frames a second (the pulses' ambient-paint flag, K1643 lever 5, waits
  on Levi) (.claude/probes/K1650s2/notes.md)
- **K1676** · gf_app's about 24 per-rebuild stats arrays (exportMs, tablesMs, keysMs, workMs, latencyMs, rv*,
  lk*, ex* ...) still grow without bound: nothing while asleep, about 0.5 MB/min in a drag (estimated from
  counts). statRing (src/util/stat_ring.ts) fits them once their probe readers are scanned (K1650 s3 handoff,
  docs/design/K1650_s3_brief.md)
- **K1677** · WinBanner.warm's 26-31 ms idle task (once per load, 8-9.5 s after navigation) is not checked for
  a dropped frame while the knot still animates; D's win callback is still 31 ms (gf field, ribbon). A heap
  bar for small leaks needs a moving knot or a longer series: 10 min asleep cannot tell builds apart
  (docs/design/K1650_s3_brief.md handoff)
- **K1679** · A's drag reads 69.5 substeps/s from a settled knot and 87.0 right after the load on one build
  (K1643 s12): every A-drag number must name its stand; why a settled knot costs more per substep and per gap
  window (20.8 vs 13.3 ms) is not tested. Also untested: GPU pass 18.1 ms on asleep A at 29 passes/s against
  6.9 at 56 (GPU clocking down?) (docs/design/K1643_perf_plan.md, Re-measure)
- **K1686** · Probe captures: only four recipes wait for the reveal's smoke to drain before the pin (K1682);
  an A/B against a ref older than K1682's hook fix needs that wait in its own recipe
  (.claude/probes/K1682/notes.md). Also gf's uFxPh/uFx/uKFx.xyz differ between loads but are off at the pin
  (no pixel effect)
- **K1690** · Disk cleanup of 2026-12-02 (Levi: 'Do cleanup A B and C'; C: 4.4 -> 89.8 GB free): worktree
  k1395-s2 was removed by mistake, so K1395's untracked sheets (out/sh/) are gone; regenerate with the tracked
  tools in .claude/probes/K1395/s2/ before showing Levi the strip. 2026-12-07 (Levi: 'Clean before nov 28'):
  5,100 pre-Nov-28 probe pictures of closed items (4.5 GB), the K212 preview worktree and the leftover folders
  agent-ab9da9e8941a20b97, muse-k1239, muse-k1362-t2 deleted; 35.3 GB of older pictures under open items' K
  folders and 11 older worktrees open items name are kept; unregistered folder k1395-s2 (Dec 2) remains. 2026-12-10 (Levi: 'delete'): 36,171 untracked pre-Nov-28 probe pictures deleted (30.8 GB; main checkout and 13 worktrees), keeping the K863 and K1395 folders and every tracked picture; the worktrees stay
- **K1691** · K1604 s17's probe mirror gapmir17.mts (env K17_OWN) lacks K1656's ease, and K1636 (a547b40e0)
  moved A_3 and A_4 off the stage-16 pictures: Levi's hook shows only on builds with K1636's src reverted
  (k1604-s17 1a5f63138, 2bf3d7118)
- **K1693** · With the shader flow (k1649-s2, not landed) the reveal-effect particles still bake the sway and
  fabric.update still runs per flow tick (K1649 s2 handoff)
- **K1695** · K1687's far solve costs about +1.3 ms per gf table build on A_4 and A_5 (+0.1 to 0.2 on D_1, L)
  and on A_4 every corner it makes is thrown away: a cheap check before the far solve (can this pair make a
  notch corner?) would win it back (numbers: .claude/probes/K1687/s2/notes.md; tables.ts solveGfCorners,
  farNotches)
  - owner: nobody since 2026-12-06 13:30: stage 1 hit its cap, bar missed; parked by the coordinator (on the pooled build the page runs, master is only about 0.2-0.4 ms over the pre-K1687 build, by difference)
  - branch: k1695-s1, worktree .claude/worktrees/k1695-s1; last commit: 3408ecb13 (k3 = d8605dbeb: bit-identical tables on ten mazes, A_5 0 px, cold build still +0.54-0.95 ms over 25b91eeec)
  - evidence: .claude/probes/K1695/s1/ (notes.md, tbuild.mts, tpool.mts, tlock.ps1, cap.ps1)
  - next: only if table build time matters again: shrink the far try's 1 h margin by a proven bound (measured max 0.223 h), or keep the far try in the pool slices; re-run tlock, cap, tdiff
  - brief: docs/design/K1695_s1_brief.md (## Handoff on branch k1695-s1)
- **K1702** · Today's renderer runs about 8 fps at rest and 6-8 fps in a drag on the Pixel (frames 117-150 ms,
  no long task, looks GPU-bound, not diagnosed); rp=gf runs 59.5 at rest and 20 in a drag on the same links.
  Cold rp=gf load there: first gf composite 10.4 s, longest block 361 ms, no KHR_parallel_shader_compile
  (K1456) (.claude/probes/K1684/notes.md)
- **K1703** · Pixi's 100 ms frame cap drops sim time without counting it in `lagS` (`frame_loop.ts:866`): a
  drag with main frames over 100 ms loses sim/wall invisibly. Also for probes.md: CDP CPU throttling reaches
  only the main thread (workers refuse it), so a 4x/6x 'phone proxy' models a slow main thread, not a slow
  phone (docs/design/diag_1206_dragcost.md)
- **K1707** · High contrast with the border look is nearly invisible in both renderers: outlines peak at
  42/255 (today) and 28/255 (gf) on the black page (docs/design/diag_1206_parity.md)
- **K1710** · Pulses after K1139 light-on: 3 crests on the smaller side of a two-ended row (e167) are not
  carried through a move; the ghost of a flipped arm lacks the old ridge fade; two-ended rows that are fading
  out ignore psi (already so before); the flip move shows no pulse in its crop for about 300 to 450 ms, cause
  not measured (.claude/probes/K1139/lighton/notes.md, flipscan.mjs)
- **K1712** · gf route bands: a third arm's own colour shows in a notch on the band's inner side at seed 7
  ji151, 152, 153, 159 (cause apart from K1424 s2's sample-index fix); stage 1's lkRoute change moved 509 px
  outside the junction discs on A_4 with a route walked (load noise measured 0 px, so real; not located)
  (.claude/probes/K1424/s2/notes.md)
- **K1716** · K1713's junction-cut re-bake costs A_4's load settle about 2 % under gf's border look with a
  pulse lit (asleep 27.7 s against 26.7 s; FX_JC_DUTY in gf_app.ts; a lower duty lags the cut while the knot
  moves, unmeasured; .claude/probes/K1713/notes.md, ab3.ps1)
- **K1719** · one in-thread USER_RECT_LINK browser load (K1709 S2b build) sat at 4.1 sim s after 42 s of wall
  time, still moving; 4 of 4 later loads slept at 6.2 s; cause unknown (.claude/probes/K1709/notes.md on
  k1709-s2, out/shots_s2b/gur_short8_awake_x1.png)
- **K1720** · scripts/preview.ps1: two previews sharing one -Root and started together break: each sweeps
  leftover builds and one unlinks the other's node_modules junction (K1709 S2b; shots_s2b.ps1 starts them one
  at a time)
- **K1721** · gf look debug colours written before the look's shading read back distorted (K1424 s4: a 'nearer
  which junction' reading came out opposite to the measured gate); a diagnostic colour has to be written after
  the shading
- **K1722** · torn crossings left visible at rest after hard drags: grid 2 ?41&gs=6 F30 X4, ?47 F40 X4 X8 X9,
  ?47 F50 X18 (separations 0.33 to 0.74; each also reached before K1709 s3 at a nearby gesture); crops in
  worktree k1709-s3 .claude/probes/K1709/out/s3b/crops/
- **K1723** · L_2gozcj first sleep 21.3 -> 22.7 s after K1709 s3/s3b, not examined; atPass / ownedByCrossing
  measure ctrl distance cyclically on open chains too (no case seen)
- **K1724** · rp=gf keeps load state outside the physics hash: a shot whose first gf pass followed a cold
  compile draws A_4 fill's stripe at (865-877, 219-239) of 3200x1800 differently from a warm load (12 px, max
  1, master against master); cause not found; pixel probes preload (PRELOAD=1) and should mask the page
  chrome, whose text antialiasing changes between shots (K1456 S1e notes)
- **K1726** · rp=gf has no compile timeout: a cold load that never finishes (K1468's loop) reads 'compiling'
  for as long as it lasts, with no fallback (gf_app.ts canDraw; K1725 s1 handoff)
- **K1727** · K1725's status line reads a stale 'on' while the WebGL context is lost or gf is disposed and not
  yet re-created (gf_app.ts onGlLost, dispose; frame_loop.ts); a real double context loss is untested
  (gfx=lost fakes the count)
- **K1735** · FXC compiles run side by side slow each other 3 to 4 times even pinned to separate cores (K1456
  S3, 2026-12-08): any plan that compiles gf programs in parallel must allow for it
  (.claude/probes/K1456/s3/notes.md on k1456-s3)
- **K1736** · scripts/perf_lock.ps1 takes a lock older than 30 min as stale while its owner still measures
  (twice on 2026-12-08, K1733's lock taken by K1456 S3): let the owner refresh it, or check the owner is alive
- **K1737** · K1732 leftovers: a regenerate under rp=gf after gf is on does not hold again; on a fresh profile
  the Show-it-with-the-old-renderer button waits about 22 s for today's renderer's own cold compile (idea:
  compile it in the background during the hold); the note can sit over the trefoil in a wide window;
  gfTakesReveal stays on for the whole page load (src/render/gpu_field/gf_status.ts, src/ui/gf_hold_note.ts)
- **K1739** · rp=gf: one 150 ms frame when look first draws after the post-reveal fallback (master 67 ms
  mid-reveal), picture unchanged; perhaps draw look once off-screen when it links. Also a page program from
  load keeps drawing beside gf about 4 s after the first pass (master too) (K1456 S5 Handoff)
- **K1744** · rp=gf cold load: gf's first link runs beside today's renderer's six load programs (gf link +3.5
  s, the gfx=compile fallback +1.1-1.9 s): try one gf program at a time, or gf behind them, measured both ways
  (K1738 s1 Handoff; skipping the six was slower, branch k1738-exp)
  - owner: nobody since 2026-12-08 21:37 (stage 1 done, not landable)
  - branch: k1744-s1, worktree .claude/worktrees/k1744-s1 (k1744-exp 17a8e9424: the wave-1-skip experiment); last commit: `a7b17f4d8`
  - evidence: .claude/probes/K1744/ on the branch (t2.mjs, r2.ps1, sum.mjs, fcap.ps1); handoff in docs/design/K1744_s1_brief.md on the branch
  - next: Finding: wave 1 does not delay gf's first link; the wait is idx 10's 39-43 s compile (K1456 S7 takes that). Earlier worker start gave A_4 -0.9 s, daily +1.4 s (noise): not landed. Separable, moot once K1745 deletes today's renderer: gfx=compile fallback 8.2-8.7 s vs 10.2-11.8 s (b2c56c568); today's layers kept hidden at the switch frame
  - brief: `docs/design/K1744_s1_brief.md`
- **K1748** · K1745: gf draws no tapered stroke ends (only today's ribbon renderer does,
  ribbon_renderer.ts:235-246); in-game text is Hershey threads on every renderer (text_graph.ts), so stage b
  needs taper in gf or Levi's yes to lose it. src/render/label/ holds no cursive code
  (docs/design/K863_status.md)
- **K1750** · No tool pins a mid-reveal frame: .claude/probes/K1456/s6/revpin.ps1 at reveal fractions
  0.3/0.5/0.7 differs master vs master by 83k-152k px, so reveal pixels cannot be compared across builds
  (K1456 S10); needs a fixed reveal clock
- **K1751** · rp=gf cold load: about one load in four has a ~230 ms frame at the reveal's end, on master and
  on the three-pass build alike (K1456 S10: 225.0 and 236.0 ms; median 87-124 ms)
- **K1754** · K1745 a0 leftovers: RADII and RANGES' reach (RANGE_REACH 64) are still written but nothing reads
  them (dropping them changes gf's tables: needs its own 0 px check); src/render/samp_table.ts's header still
  says 'the SDF ribbons will read'
- **K1755** · probe lore: today's renderer can differ by ~50.8k px between two loads of one build, all in the
  DOM chrome band (y 20..200: the Free play badge collapses at different times); pixel checks should mask that
  band or pin the badge (K1745 a0, .claude/probes/K1745/a0/)
- **K1760** · gf: the rv=off program swap changes 4-7 px (on master before S12 too). Probes: compare warm
  returns only on one shared, equally warmed profile (cache state alone moves the show 0.3 s); cap12's 'pre'
  still can catch the maze mid-reveal; the drag harness runs about 7 fps mid-drag at full view (K1456 S13)
- **K1761** · K1456 S15: starting the compile worker at 0.3 s instead of 0.8 s and a 20 ms link poll gain
  nothing (first link still starts at 0.8 s; evidence on k1456-s15, 304c3e1ce and 04b62a3db). Cold
  first-picture loads spread 21 to 37 s within an hour, so six runs cannot show a 0.5 s change; master
  measured 24 to 28 s there against 21 s earlier the same evening (cause not found).
- **K1765** · K1740 phone run sent its drag as DevTools touch events into its own tab, not through page hooks
  as briefed (no device input, Levi's tabs untouched). Whether ?daily=1 with gf flags still counts as the
  daily on the phone is unchecked: the mode badge read back empty.
- **K1766** · gf failure paths after the flip (K1745 a): a compile that hangs never gives up (the loader note
  stays; gfx=hang at 40 s); after a context restore on a settled page the threads are blank while the shaders
  recompile; a failed compile worker falls back to in-thread builds silently. Evidence:
  .claude/probes/K1745/a/ (faults.txt untracked), docs/design/K1745_a_brief.md Handoff.
- **K1768** · Pixel without parallel shader compile (after K1764): switching mode (explore, fire, pluck)
  compiles that mode's programs at that moment and blocks for seconds (not measured); an INVALID_OPERATION is
  pending before the first draws of four programs on the Pixel only (0 errors on desktop with the extension
  hidden, not attributed). Evidence: docs/design/K1764_s1_brief.md Handoff, .claude/probes/K1764/.
- **K1775** · On a warm profile gf's compile worker is still warming programs 51 s after load (14 warmed),
  alongside play (K1771, lost71 tools): check it costs the drag nothing, or pace it.
- **K1776** · Cold loads in the real page run 1.3 to 3.2 s slower than the same three links in a bare page,
  not physics (phy=0 kept the gap); and one bare BB pair took 24.8 s against 11.5 s, not repeated (K1456 S21
  handoff).
- **K1782** · K1777 residuals on the phone: warm loads get a 0.23-0.25 s frame gap about 8 s in (deferred
  program compiling while idle); 4 of 10 back-to-back cold loads stall 7-14 s before the first pass on master
  and the fix alike, cause unknown (docs/design/K1777_s2_brief.md)
- **K1783** · K1456 S24 residuals (docs/design/K1456_s24_brief.md Handoff, branch k1456-s24): the quick intro
  burns 7-8 cores while the programs compile (about 3 of them V8 recompiling, functions unknown) and delays
  the full look; a 20 fps cap during the compiles measured 41.0 vs 46.8 s (n=2, inside noise; changes the
  intro's look, so Levi's call if it proves real); warm load waits 1 s between programs linked (0.7-0.8 s) and
  first pass (1.7-1.9 s); idea: send the compile worker its sources before the scene build (~0.5 s)
- **K1785** · Probe loads that never reach a first gf pass: the daily with tcn=round on k1762-s3 (14 min) and
  master's D_1 in .claude/probes/K1762/s3 cap_a3.mjs; cause not diagnosed (the tool now records page state on
  timeout). Maybe the same as K1782's stalls. Also L's mazeRight varies between loads (955.09 vs 961.04)
- **K1786** · Cursive: the lowercase word build places the letter after a capital left of where the font does
  (E3 misses of 6-14 u after I J R U Y; .claude/probes/K863/caps/out/still_failing.md in the k931-s1 worktree)
- **K1789** · K931 s2 left (docs/design/K931_s2_brief.md Handoff): A B K Y keep stage 1's inexact stem retrace
  (K's P3 19.5 u; exact retrace broke B S5, K E1, Y S3); fork crotch F1/F2 misses on B M N P U W Y declared,
  not fixed; S3 wiggles A B E F I P R; F2 on I 1.0 and J 1.4; J E1, Z C2; U's E3 7.7 to 9.8 (K1786)
- **K1791** · K1456 S26 kit: hold26.ps1's pixel and drag steps hang (node inside a PowerShell Start-Job prints
  nothing; caps26.ps1 works around it with hidden pwsh). Cold-profile loads beside other agents: four captures
  never loaded in 16 min, one cold load took 288 s and lost its context (K1468 kind)
- **K1794** · K1456 S28: two fresh-launch cold loads took 19.18 s (A_4) and 21.14 s (daily) on a quiet
  machine, unexplained (17 and 20 CPU-seconds against 14-15). Three FXC compiles land on one CCD and cost
  1.3x; only Chrome or ANGLE can place the threads
- **K1800** · The kept Chrome profile k1482s27live-profile-20548 is no longer in %TEMP% (seen missing
  2026-12-11 11:30; no Chrome uses it; what removed it is not found: the K1456 s30 kit deletes only
  k1456s30-prof-* names). K1482 s37-s41 capture scripts seed from it and need a new seed profile if they run
  again
- **K1804** · 16 Chrome profiles %TEMP%\k1456s3_hlsl_* left by the K1456 S7 hlsl.mjs kit (it never deletes its
  profile); deleting them needs Levi's yes
- **K1806** · K1803's boot waits (50 ms for the gf module, 80 ms for the worker's issued message, main.ts)
  were tuned on localhost: on a slow network or the phone a late one costs up to 0.13 s of boot for nothing;
  not measured there
- **K1809** · A_4's in-app drag substep measured 12.1 ms in K1773 s1 and 14.0-14.4 ms in s2 on the same
  desktop and code (inferred: thread placement; untested). And one WASM probe run printed no sleep time though
  the knot was asleep (s2kit out app2/w-r2; not investigated)
- **K1811** · WASM collision fallbacks barely exercised (K1773 s3): no test makes the module trap mid-call
  (state after a trap unchecked), the worker's failed fetch was never blocked (only in-thread), and JS/WASM
  agreement is run on V8 only (Firefox, Safari unchecked; the K108 op scan is the guard). Also: a probe
  profile's first cold load is 1 px off warm loads at rest on A_4, so 0 px checks should warm the profile
  (.claude/rules/physics-wasm.md)
- **K1821** · WebGPU port: detecting an adapter that would compile with FXC (36.8 s load) is inferred, not
  tested (plan 3.2; stage s8 confirms)
- **K1823** · Drag-frame A/Bs past the first drag step compare nothing: pointer moves reach the physics worker
  at timing-dependent substeps, so two loads of one build diverge. A same-state drag A/B needs the moves
  replayed into the worker at fixed sim times (K1808 Handoff, branch k1808)
- **K1826** · K1805 s3: the WGSL table adds 26 gfw-*.json assets (8.9 MB) to every deploy, quick-tier entries
  included, fetched only under WebGPU (the fetch in a browser, also from the gf worker's chunk, is untested
  until s2 adopts it); test/render/field/g2.test.ts's clothoid test ran 158 s against its 120 s limit once
  under load
- **K1828** · K1805 s4: after the lazy-call rewrite pass A still draws 1.19x WebGL's time, +0.55 ms in the
  segment scan (unsplit: run h4, about 4 min under the lock, k1805-s4:.claude/probes/K1805/s4/out/h4_cmd.txt);
  B and C untimed. D3D12 does not fuse multiply-add under Dawn's strict float flag: the cause of nearly all
  WebGPU-vs-WebGL pixel flips (310012 -> 625 px on pass A with the flag off), not fixable in shader text
  (feeds K1820, K1827)
- **K1834** · scripts/gf_same: cap.mjs should give each load its own browser (avoids K1832's stall, saves
  about 10 of 25 min) and record the marker rects for the eps bar's masks; the colour half of bar 3 is not
  wired (ref.mjs); unexplained: A_4 drag (1425,793) beyond 2 levels (f64 .506456, GL .506359, WebGPU .520715)
  and L rest (957,1362), a near-parallel vertex pair 1.3e-2 from its threshold
- **K1837** · K1805 after s6: no check yet that nothing flashes when gf's WebGPU canvas takes over from the
  loader under the key; scripts/gf_same/gf_same.ps1 splits a single -Pairs value into characters (fix:
  $pairList = @($Pairs -split ',' | Where-Object { $_ })); the kit's master daily WebGPU capture once failed
  with 'Failed to create WebGPU Context Provider' (GPU process crash count 3); the kit's canvas check cannot
  pass under the key until s7 draws the backdrop
- **K1842** · scripts/perf_lock.ps1 removes a lock older than 30 min even while its owner still runs
  (2026-12-12: s8's waiter took s7's 41-min hold, two loads overlapped); check the owner's process, or have
  long kits split their holds
- **K1845** · K1805: gfb=wgpu integer lane cj.w differs from WebGL on 11 / 7 / 2 px (A_4, D_1, daily) with no
  effect on output bytes or the canvas; not pursued (s9b Handoff)
- **K1846** · WebGL (default renderer): a 2x2 px paper pinhole at A_4's V tip (1408,593) shows in 5 of 9 loads
  and in no WebGPU load; older than K1805 s9c, cause not traced (.claude/probes/K1805/s9c/spk9c.mjs). Also
  from s9c: the daily's no-key cold load read +0.63 s vs master in one n-5 run (A_4 -0.39 s; no new code runs
  without the key), not rerun
- **K1847** · K1805 after s9d (docs/design/K1805_s9d_brief.md Handoff): pipeline/shader fallbacks to WebGL
  cost 3-4 s; a WebGL context loss under gfb=wgpu is unmeasured (probe inconclusive on both builds); the
  reveal variant on a pass built new mid-reveal is unmeasured; the 5 s adapter/device timeouts and 15 s slow
  threshold are desktop-derived, check on the Pixel; the one 29.6 s no-key daily load has not recurred in 36
  cold loads
- **K1848** · K1805 after s10 (docs/design/K1805_s10_brief.md Handoff): WebGPU's drag costs +0.36 ms (A_4) /
  +0.59 ms (daily) main-thread time a frame over WebGL at the same 18 ms frame: writeTexture re-sends every
  table's full width (0.5 ms; upload changed rows only, skip unchanged small tables), getBoundingClientRect
  per composite (0.2 ms; cache only with a pixel check), no tier/depth/stencil routing in the WebGPU passes
  (GPU 12.2 vs 11.6 ms a frame on A_4). Cleanup: .claude/probes/K1805/kit/src-e9e447400 is a detached worktree
  whose node_modules is a junction into the s10 worktree (unlink the junction before removing either)
- **K1850** · K1805 after s11a (docs/design/K1805_s11a_brief.md Handoff): under gfb=auto a blocklisted first
  load fetches 1.39 MB of gfw-* tables it never uses; fallbacks cost +1.3 to +3.2 s (ctx/pipe/wgsl) and
  +4.5/+5.4 s (hang/devhang, the 5 s watchdog), once per browser; what the page draws after K1550's reload on
  a mid-load WebGL context loss is not captured. Probe lore to file in .claude/rules: Chrome 158 keeps WebGPU
  under --disable-features=WebGPU (use WebGPUService for no adapter); about:blank has no navigator.gpu
- **K1851** · K1805 after s11b (docs/design/K1805_s11b_brief.md Handoff): kit fixes owed (same11.mjs counts
  the adapter's console line as an error; fb11's loads.txt row breaks on a reason with newlines); fallbacks
  came at 0.42-0.80 s against s11a's 0.75-1.18 s, untraced; the no-key daily's returning load read +0.06 s (4
  of 5 later, n 5), needs a longer paired run; the agent ran npm test and the build while its pixel-check
  batches (fog, wave ripple) held the perf lock, no timings reported from them
- **K1852** · K1805 after s11c (docs/design/K1805_s11c_brief.md Handoff): WebGPU's returning load is
  +0.43-0.48 s behind WebGL: each pass pipeline costs 0.9-1.4 s, 14 ms with the GPU sandbox off (inferred: the
  AMD driver's DXIL compile, whose DxcCache the sandboxed GPU process cannot write); other GPU vendors
  unmeasured; FXC instead of DXC costs 40-59 s per pipeline cold. After a cold WebGL page closes, Chrome's GPU
  process stays busy 20-86 s and holds the next navigation (64-68 s seen; K1468/K1738). lossrv9d.mjs destroys
  the device 2 ms after the first draw and races the first-picture mark (fell back or recovered by build slot,
  p 0.07). Four 'PixiJS Error: Could not retrieve shader source' in one mid-reveal WebGL loss record, not
  rerun. Probe lore: pinning clocks then resizing leaves WebGL's backdrop empty (same11c.mjs REPIN=1)
- **K1853** · K1805 after s11d/s11e (Handoffs in docs/design/K1805_s11d_brief.md): WebGPU's returning load is
  +0.13-0.15 s behind WebGL after wgRollLoops (was +0.40); next cuts by size: lkGap in pass B (600 ms of 1,100
  driver-only), a same-picture form for the private array copies (33-48%), cutJoin in C; a fourth pass is the
  only cheaper-first-frame option not ruled out. Rolled loops cost A_4's field pass #1 +0.13 ms GPU (3.08 to
  3.21, +4%), frame time unchanged on the desktop, phone unmeasured. Rolling every program moved the paper
  backdrop up to 10 levels (cause not isolated): only MAXP programs are rolled, and a new one needs a
  gl-against-auto check. The WebGL-loss probe logs six PixiJS shader console errors before its reload (2 of 2
  runs). The injected WGSL fault sits at line 358, was 57. dragq control run not done

## Approved, to schedule (2026-10-11)

- **K22** · Dynamic resolution scaler (2x up to 3x when frame time
  allows; down when struggling). Part of K6, refined after G3.
- **K23** · GPU particles (G2.4), GPU fog-of-war accumulation, the yarn as
  a gap-masked ribbon (G3-5).
- **K322** · Art, sound and music by people (Levi, 2026-10-14 21:47): commission or license better
  icon art, sound effects and music before launch; credit each artist on the credits page (K321)
  with their terms (`notices/credits.ts`).
- **K805** · Dot-eater mode (Levi 2026-10-21; after the paper look K797-K800, once there is budget):
  eat dots for points; wandering enemies (not ghosts: a shape of our own) send you to the start (the
  hit recorded, dots stay eaten, the trail erased); big dots flip who eats whom (you speed up,
  enemies score); enemies enter at a third marker (its own icon and placement param, its last run
  closed to you); turns or real time. Builds on K804 dots, K80, K114, K83, K138 one-way runs
  (`docs/design/levi_notes_2026-10-21.md`)
- **K144** · Accounts and shared stats, a stretch goal (Levi 10-13; `docs/design/K144_accounts.md`, 61a24a82).
  Levi answered Q1-Q5 on 11-03 and 11-04 (recorded in the doc's Questions section, 12048678): Workers + D1,
  Google sign-in first, results synced first. Stage 1 is K1168.

## Ideas (not scheduled)

- **K1569** · K1551's census is no fault finder (Muse run 27P, `5d6dfe240`: on 20 mazes its 24 highest wedge
  sites are tail-end balls, K1572, and the wanted side-by-side borders; on link A it flags the kept hooks at
  j59 and t23e, the wanted step at t81s and the fine t84e). Census-picked stages stay stopped (K1577). Only if
  a census is wanted again: recalibrate `.claude/probes/K1551/census.py` on Levi's verdicts or drop the wedge
  kind
- **K259** · With explore mode on, a chain with any visible piece draws its whole mesh, so hidden
  fragments still run the shader; drawing only the visible index range is cheaper. Not needed yet
  (`docs/design/K76.md`, "Stage 2a handoff").
- **K255** · Fold K193's `wait_then_aa.ps1` (`.claude/probes/K193/`) into `scripts/phone_pass.ps1`
  as `-WaitQuiet`: it tolerates touches until a full quiet window can no longer end before a
  deadline; `retry_quiet.ps1` gives up at the first touch that leaves less than one.
- **K256** · The phone warms ~6 C in a pass's first rep, so cells run at different temperatures
  (K193's A/A). A warm-up, or a temperature column in the summary, would separate heat from noise
  (`docs/design/K193.md`, "Stage 1 handoff").
- **K247** · K174's ideas: readable labels in the Minotaur folder (`mino*` keys clip, K246); a catch
  toast saying the fog came back; homing or the rejected "closest" roam pick, if over ~2/3 of games
  should meet the minotaur. `docs/design/K174.md` ("Stage 1 handoff").
- **K233** · The phone pass's full spec (26 looks, 3 reps) takes ~55-60 min. Trim it per round, or
  add a spec `deadline` so no look starts after it (`pass/state/watchdog.trip` already stops a pass;
  `docs/design/K156.md`, "Round 2026-10-14b handoff").
- **K231** · Keyboard shortcuts for K92's undo and redo (Ctrl+Z,
  Ctrl+Shift+Z / Ctrl+Y), proposed by K92's agent (`src/main.ts`,
  `src/ui/undo_buttons.ts`).
- **K227** · The head's glow stays a fixed 4.2 world units across; it
  could follow K98's `markerSize`, so a small player dot doesn't sit in
  a large glow (`render-markers.md`, K98).

Offers from 2026-10-10 that Levi hasn't answered yet (filed from the
audit inbox; the first-tap sound offer is done, 82b6b6b).

- **K32** · Bigger tap targets for maze choices on touch screens; choices
  are tight at full-maze zoom on a small phone.
- **K33** · A general "share this design" button that opens the phone's
  native share sheet with the link (the link holds the whole design);
  the daily's result share shipped with K20.
- **K34** · The settings panel as a bottom sheet in portrait on phones.
- **K35** · A short vibration on pluck (Android only; `navigator.vibrate`).
- **K37** · Fog-of-war edge wobble: stronger, or a slider (Stage 25b wobbles
  about 14 screen px).
- **K38** · Focus fade: softer, longer gap fades near the player's dot
  (depth-of-field feel), prototyped with a strength slider.
- **K39** · A manual battery/quality toggle for phones (fewer intro
  particles, lower resolution); may fold into K22's automatic scaler.
- **K60** · The panel's Daily button always opens today's daily. After
  leaving an older day, the way back is its stats-history row or
  `?daily=N`; the button could name the day you left.
- **K55** · An optional parallax background mode: it pans and zooms at a
  fraction of the camera, for depth. Today it is screen-fixed on
  purpose. (K21 agent idea.)
- **K66** · Why do bridges at joints, open tails and kink neighborhoods end the settle ramp near an
  unstable point (a snap to a new rest 3.5-5 s in forces K63's 2.5 s window; fixing it could make
  0.75 s safe, K64)? Harness `.claude/probes/K63/`.
- **K84** · After the churn, a pass over every param (Levi, 2026-10-13): viewer preference or design
  param, in its concept's folder, marked (K292); audit worth, names, tooltips; place
  `finishIndicator`, `tapToPan` (K73), Motion (K79), High contrast (K111). Meets K57, feeds K78.
- **K85** · Replay links (Levi, 2026-10-13): record a playthrough in a link and replay it with the
  path animating, to watch a finished session or pick up an unfinished one. Builds on K47 (tap list
  plus walk-graph fingerprint); the link needs the design token, the taps and per-move timing.
- **K91** · A shorter quiet window for physics-off loads (they never wake): hidden settle from 5.0
  toward 3.25 sim-s. Cost: ~4% of designs lay out 1-4 px differently from physics-on, which K57's
  exempt physics toggle assumes is the same (K64 follow-up).
- **K88** · Validate K74's difficulty measures (greedy walks, route
  turns, decision counts) against real daily solves: moves, backtracks
  and time. Only local results exist today. (K74 idea.)
- **K89** · Fisher-style pacing: loops in series with mid-maze
  bottlenecks, then a calm home stretch. Needs strand cuts and its own
  prototype (`docs/design/K74_maze_design.md`). (K74 idea.)



- **K68** · If junction-web edges look soft at deep zoom (about 4x), size the arm material strip
  rows from the camera's world-per-pixel (re-packed on zoom) instead of raising the 64-texel width
  for everyone (K4 agent idea).
- **K70** · A more dramatic hero settle (P2 polish): splines round the lattice corners from frame
  one, so the settle reads as a gentle tightening, not zigzags turning into curves. Blend sampled
  positions toward the control polyline while progress is low (`docs/history.md`, Follow-ups).
- **K71** · Wobbly threads at slack ~0 (P2 polish): waviness along runs and rope-tight twist chains.
  Candidate knobs: constraint iterations, pullOnly bending, repulsion/structural balance
  (`docs/history.md`, Follow-ups).
- **K72** · Twist-eye openness as a user param instead of a constant
  (MIN_PASS_SEPARATION is the main compactness lever; P3.17,
  `docs/history.md`).
- **K97** · Promote K49's `kinkCensusPage` (`.claude/probes/K49/lib.mjs`,
  an in-page port of K41's kink census, within 0.009 of the node
  harness) to tracked `scripts/` for same-state browser A/Bs of eye size.
- **K102** · `src/audio/songs.ts` holds one song (Scarborough Fair): a
  small library of public-domain tunes would serve K80's melody path and
  a song per day (K80 doc section 3).
- **K113** · Two-layer vellum: render the fibers and grain once into a static texture (1 texel per
  CSS px) and drift only the mottling in a low-res pass; the drift pass costs about 2.1 ms at
  1600x900 today (K79, `.claude/probes/K79/out/gpu_k79.log`).
- **K118** · Native mobile apps, eventually (Levi, 2026-10-13): not
  before everything else is iterated and finished. The mobile web app
  stays alongside them.
- **K119** · i18n, at the end (Levi, 2026-10-13): there is little text, and an LLM will drive the
  translations. Strings are mostly in `src/ui/` and `src/game/share_text.ts`; text drawn as threads
  is K115's question.
- **K126** · The K21 background breathes with the band's bass, gated
  by the Motion setting, once K116's accompaniment exists
  (`docs/design/K116_instruments.md`).
- **K134** · Forbid equal start and exit anchors in the panel: they
  cause most of K110's exit re-picks and rect moves.
- **K135** · Keep the start/exit pair when a join reaches the other
  flank of an untrimmed cut: 98 tiny designs (gs 2-4) got a longer
  optimal under K110, typically 4.563 -> 5.270.
- **K141** · K80 section 4's costlier mechanisms, deferred (Levi, 2026-10-13): 4.8 sentries (call
  9's "validated sentries"), 4.22 two-player (M hot-seat, L networked), 4.25 over-under swap
  (`docs/design/K80_gameplay_additions.md`). The M ones are K138.
- **K153** · Licenses page extras (K122's ideas): list the packages in
  the dev server too (it shows a placeholder; the module graph has the
  list), and a diffable `licenses.txt` beside the page.
- **K160** · The background speed slider is linear over 0-8; a curve like gridAlign's
  (`src/ui/grid_align_curve.ts`) would give the slow end room. At 8x the 10-15 Hz texture pass may
  look steppy (unchecked on the phone): then scale the re-render rate with speed. A look for K156.
- **K179** · K80 ideas: reversing mid-run in the real-time mode. (The
  roaming bias toward the player was decided on 2026-10-14 and is part
  of K174's work.)
- **K182** · K104 ideas: G1's exact mask for moving plucks too (today
  only still plucks use it), the curvature-aware clip as its fallback;
  check the still strip's concave-side clamp.
- **K57** · Confirm the daily's exempt settings (`src/ui/daily_link.ts`), parked with K46, K84
  (Levi; `docs/design/levi_notes_2026-10-14.md` item 13). Open: `settleBudget`, `loadSettle` (K162
  (3)), confetti settings, `markerSize`; stale comment at `daily_link.ts:153` (K237, K264).
- **K117** · Repo visibility (`docs/design/levi_notes_2026-10-13.md`): private on Levi's word,
  parked until near launch (rest done in d2adf8a: `LICENSE`, `package.json`): `gh repo edit
  --visibility private --accept-visibility-change-consequences` (reversible). K122 needed anyway.
- **K187** · K155's History rows explain their stars only on hover, which
  phones lack; add a tap to explain (`docs/design/K155.md`, "Stage 1
  handoff").
- **K199** · A follow camera that holds a panned-away view: today it has
  no pan clamp and returns to the head 2.2 s after a gesture (K148's
  handoff). A new decision for Levi, not a fix.
- **K204** · A key press that matches nothing or ties gives no feedback
  (K120; in its census presses match nothing 1.9% of the time and tie
  9.4%): maybe a nudge or a toast.
- **K209** · Fog of war on dailies? Off today; since K132 a daily is
  today's defaults, so turning it on is a default change or a daily
  override. A call for Levi whenever they want it (raised by K100).
- **K211** · Drop the retired `snappiness` from `CODEC_PARAMS` at the
  next codec version bump; removing it now would bump the version (K132).
- **K215** · Move the per-feature probe recipes (K73, K79 B, K80, K104,
  K140, K146 + K151, K147, K100) out of `probes.md` (15.5k chars, attached
  by every script or probe read) into narrow files (K173).
- **K296** · Roam 0 as a "sentry": the turn minotaur stands guard while
  it roams, a meaning for 0 instead of K272's minimum of 1. K80 turns
  stage 2's handoff ("For stage 3").
- **K306** · Dead surface in `particle_system.ts`: `twistFillBias`,
  `hasCarve`, and `chainArcLength` (used only by tests). Found by K7's
  design.
- **K310** · K299's leftover shots: its seam sheet shows two pulse
  phases, not three or four, and its rim was injected rather than a real
  hovered choice (K298 builds that). `.claude/probes/K299/sheet/`.
- **K316** · Single-threaded WASM for the collision narrow-phase (~40% of a drag's physics; the
  audit's 2-4x takes gs 18 from 0.76x to real time), only if K7 s5's phone numbers show physics, not
  rendering, as the limit. No threads (Gauss-Seidel can't be colored; SAB needs COOP/COEP).
- **K554** · K115 6d: Greek tonos and dialytika (dropped today) and glyphs for U+03AA/03AB/03CA/03CB, or
  Cyrillic (`docs/design/K115_cursive_text.md` C6, 520-526). `docs/design/K115_stage6.md` 6c items 1 and 3 (917-942).
- **K338** · K324's side ideas (`docs/design/K324_realtime_minotaur.md`):
  a real-time close-calls stat (section 5), a Search speed knob (4.4),
  and a real-time sentry (roam 0, K296's analog).
- **K347** · Type-check the tests in `npm test` or CI: the root tsconfig
  includes only `src`, so a test's type errors go unseen. K7 stage 2's
  `.claude/probes/K7/stage2/tsconfig.tests.json` shows how.
- **K350** · Key-move ideas from K329: 8-way sectors on the move pad
  (diagonals are chords today), and a re-run of K120's 24-maze census
  under the new rules (`censusPress()` covers one maze).
- **K352** · Type `LIVE_EFFECTS`'s keys (`src/ui/undo_stack.ts`) as
  `keyof UrlParams`, so a renamed param fails the build (from K339).
- **K359** · Replace the pre-settle's spent-prediction shim
  (`presettleFrame`, K7 stage 3) with an explicit "settling in the worker"
  signal from the physics host.
- **K360** · Ledger diet pass 2 (K353's handoff): CC67 (fc34d0e) cut the 165 long open items. Left:
  long In progress items (`ledger.mjs lint`), Done one-liners to ~160 bytes, the "Approved" heading;
  then drop `docs/ledger_diet/`, keep `scripts/ledger_diet.mjs`.
- **K371** · Let the worker run ahead of main's frames in the pre-settle, so it settles through
  K307's compile freezes (K7 s4); watch its phone saturation (97% busy, lagS 1.04 s by 8 s). K7 s7's
  name build could start it (scene ready ~0.15 s in); drop that settle when `prebuild` is `differs`.
- **K415** · Spawn K7's worker before the main chunk evaluates (main spawns it 80-106 ms after
  the chunk lands on the desktop): a small entry reads the link and spawns first; the name then
  needs the link's params (the codec there, or the raw query for the worker to parse). K7 s7 handoff.
- **K389** · Keep comments out of shader text (K76 2d): a comment edit in `EXPLORE_VIS_GLSL`
  changes the strip-explore program, so every returning player links it cold (K307). Move it into TS.
- **K419** · `computeFitTarget` reads `scene.ps` through the SceneRef getter three times per particle
  (`src/app/camera.ts` 64-66); hoist `const ps = scene.ps` at a stage that allows logic edits. No cost
  measured (K5 M2 handoff).
- **K429** · Pixi warns `Attribute aGap / aGapId is not present in the shader` once per
  pluck-overlay pool mesh (its geometry carries them, pluck_overlay.ts 692-693; pluck-blur's program
  doesn't declare them): 1-4 pairs of console noise per probe (K5 R1 handoff).
- **K434** · Snap the follow camera's spring tail (`src/app/camera.ts` 395-420) below
  ~1e-3 px of offset and speed, so the view stops bit-exactly instead of easing on ~10 s
  by sub-pixel steps (K268 3a). It changes every follow camera's tail: Levi's call.
- **K438** · ProbeCtx takes the frame loop itself (its four getters, `invalidate`,
  `wake`, `frameCost`, `revealCost`), with frame_loop.ts exporting `type FrameLoop =
  ReturnType<typeof createFrameLoop>` (`docs/design/K5_K6_split.md`, Stage M3 handoff).
- **K472** · Should forces.ts's emergent collector skip fused-joint pairs too? Today only the
  renderer does (K397 s3: `crossing_gaps.ts` `isJointPair`; forces.ts l.316-347 has no junction
  exclusion; `docs/design/K397.md`, Stage 3 handoff).
- **K478** · A fade tap whose nearer lobe is under LOBE_MIN_LEN is silent since K459; it could pluck
  the next lobe inward (`docs/design/K459.md`, Handoff).
- **K493** · Thread reveal ends, candidate C (K466): draw an end through the over thread at its
  crossing. Needs shader text, so every explore variant would compile cold (render-explore.md THE
  ENDS; docs/design/K466.md Handoff).

- **K529** · K500's other half: a touch press on a beyond run lighting its glow, in the realtime chase (desktop mouse hover verified; touch unprobed).
- **K566** · Skip the intro replay on a title toggle (K552: ready 13.5 s after turning the title on,
  6.9 s after off; the clock pauses meanwhile).
- **K567** · If K320's split is revived (K550): draw with it only while cold, then swap to a combined program
  pre-compiled off-thread; or the cheaper try forms. All untested (`docs/ledger_notes.md` K567).
- **K577** · Worker-host A/Bs: try `__knotStepUntil(5)` after the freeze to make them reproducible,
  and promote the K550 kill's `ab_probe.mjs` to a tracked `scripts/` probe if more A/Bs follow
  (`docs/design/K550_kill.md`, Handoff).
- **K589** · A sheet of other foil flash sizes: sharper foil (p 128) halves the flashing time,
  softer (p 32) doubles it; so far only counted (K337 handoff).
- **K597** · Census: how many seeds and gestures leave same-chain pairs under the collision floor on
  compressed material (K372's mechanism), to size K595. Harness: `.claude/probes/K372/` (`drag.ts`,
  `cycle.ts`).
- **K598** · K372's open questions: what couples chains 56 and 45 on `?b`; chain 53's hot site at
  p1238-1240; why the drag history picks the awake basin. `.claude/probes/K372/results.md`.
- **K616** · K370's lever A (`grabExact`, off: the newest snapshot while grabbed) saves about 9 ms
  on the daily but doubles the jitter; revisit only with a jitter fix. `docs/design/K370.md`
  (Verdicts).
- **K618** · peakEstimateOf: hoist `Math.exp` out of the per-station loop, only if 0.11-0.16 ms a
  tap ever matters (K194 timings). `src/render/pluck_model.ts`.
- **K634** · The confetti fall's late frames on the phone (~50 fps, 1 in 5 frames at 33 ms): GPU or
  compositor? A tenfold CPU cut gave +0.5 fps. Measure with `scripts/bench_frame.mjs --cdp`; data in
  `.claude/probes/K578/phone/`.
- **K635** · Phone kit: a read-only idle gate before a pass (awake, unlocked, no touch for 30 s),
  `.claude/probes/K578/phone/wait_idle.ps1`. A 31 s gate still lost 6 cells to a touch 3.5 min in
  (K578's phone check).
- **K661** · A HUD popover for K137's rows (strokes, par, snapped).
- **K666** · Sim runs report the greedy player's catches per 100 s of play and the fleers' escapes
  beside raw catches: the trap lengthens greedy games, so raw catches move with game length (K637).
- **K672** · K441 s2: incremental `ExploreGaps.setExplore` (re-declare only the chains whose burn
  changed) saves at most 0.23 ms a frame at 1x, 1.85 at 4x CPU, in the real-time burn race only.
  Only if that race matters on phones; after K139. `docs/design/K441_fire_frame.md` Handoff.
- **K674** · Profile `tickPlucks` while plucks decay after a move: K441 inferred about 15 ms a frame
  at 4x CPU, against 1.6 asleep (untested). With K189.
- **K686** · Star thresholds for collapse games (K139 shows a percentage against par, no stars).
- **K702** · K114 cut: a long carried chain of collapsed runs animates run by run; make it one glide
  (`carryStep` in main.ts)
- **K716** · Smarter walker and cutter strategies for the K114 balance probe
  (.claude/probes/K114/walker/balance.ts)
- **K725** · K138 flourishes: a note per color for the color rule (`src/audio/`, after K720),
  glitter on ice runs, turnstiles and tides timed to the beat (`K138_plan.md` Handoff)
- **K733** · Sound off, further (K720): count volume 0 as sound off (the first input still creates a
  context today), and suspend the context when sound turns off after one exists (a running context
  costs battery and audio focus like the original bug) (docs/design/K720.md Handoff)
- **K735** · K643 leftovers: a crotch injection that keeps the minimum radius, to prove forkMaxLU
  1.2 past 0.79 LU; test/render/ribbon_round.test.ts hard-codes TOL 0.01 instead of importing
  LINT.taperBulgeLU
- **K745** · Frost on icy runs is a flat color; a texture would read better (K138 s1)
- **K752** · A cutPluck counter or last-pluck stamp in the probe hooks, so a refusal pluck is
  checkable at snd=none (K749: cutPluck is synth-only)
- **K765** · CLAUDE.md Project Structure lists about half of `src/game`, `src/ui` and `src/app`
  (2026-10-21: 23 game, 12 ui and 17 app files unlisted, among them K138's rules, K114's beat and
  K137's monsters). List them all (about 50 lines against the 400-line budget), or point at the
  headers as the `app/` line already does? Untouched until then
- **K776** · K767 look notes: the turnstile refusal and hidden reveal toasts sit 9.9 px above the
  move pad; the beat pause screen is near-white and full screen (a dark one?)
- **K811** · Panel search: when the mode hides matches (e.g. "minotaur" in classic shows only Game
  mode), say so in the status, like "3 more in other modes" (K793)
- **K880** · K863 tracer: trace Playwrite US Trad's stylistic sets as alternatives beside v2 (ss01-07
  change 4-19 lowercase each, ss19/20 none; survey `.claude/probes/K863/trace/work5/ss_table.txt`,
  `ss_sheet.png`; ss01's p is wired up as `--p stem`).
- **K921** · Phone A/B of shader variants of one commit: shader text alone moved a cell by about 10
  ms either way (T1, T2 and S2 in round 2026-10-27c), so a probe that A/Bs variants could find a
  cheaper program for every link. `docs/design/K156.md` round 27c.
- **K1076** · K814 stage 5 (optional): fold SHAPE_FNS (src/core/shapes.ts, line 68) into the SHAPE_REGISTRY
  entries (src/core/shape_injection.ts, line 158), so a pre-defined shape is added in one spot.
- **K1106** · A build check that every `dist/assets/` file name carries a content hash: `public/_headers`
  caches `/assets/*` immutable for a year (K1084, a4cc20ee), so a file put in `public/assets/` would stay stale
  in browsers.
- **K1136** · Phone A/A floor: fabric@0 reads loose (fps ±8.3, frames over 25 ms ±33) from one outlier rep; a
  later A/A may tighten it (`docs/design/K156.md`, Round 2026-11-03 handoff, Left over 2).
- **K1157** · K1040 label pass, a lever for S5's live integration: x,y from K8's SAMP, at most a quarter of the
  moving upload (0.3 of the Pixel's 1.3 ms; needs both tent shaders rewritten and a vertex-to-sample map). S3f2
  dropped one texture: the bytes cost, not the calls (`docs/design/K1040_s3f2_levers.md`).
- **K1185** · V-pinned rounds, if K1179's outline is revisited: S1e's failure is the probe point on a curved
  arm, off the medial axis, so a successor needs a new rule (a medial correction to q_k, or feet by centreline
  arc), costed only in a rebuild (`docs/design/K1179_s1e.md`, What comes next).
- **K1216** · K863's census: a per-row p95, or one that leaves the candidate's spot out, so the census itself
  checks a change's locality (J3k; `local_k863k` does it per piece today). `docs/design/K863_cursive_j3k.md`
  Handoff.
- **K1242** · Architecture debt that follows K1240 (Levi's question, 2026-11-06): write paint once and test it
  by rendering, retiring `paint_math.ts`'s CPU copy; split `fabric_maze_renderer.ts` (5.3k lines) into one
  file per overlay on the outline. Both wait for the outline in the app (notes).
- **K1243** · One tested probe toolkit in `scripts/probe/` (crop, sheets, compare, perf lock, scene loading,
  the form-B reference) that briefs point at, instead of per-run copies (master tracks seven `crop.mjs`;
  K1241); plus a sweep of worktrees whose items have closed (about 40 on disk, 2026-11-06).
- **K1249** · Cursive in the app: one glyph source in src/ (J3M's alphabet as data, one join rule, Hershey only
  for missing characters), with the K863 kit's checks as tracked tests. None of the 152 cursive commits since
  10-25 touches src/. Proposed to Levi 2026-11-07; after K1236 (notes).
- **K1259** · Time form B's build with K1257's closed-form corners under the perf lock (the same growth in the
  outline took 7.3-7.5 ms against the old growth's 6.5); form B is the probes' float64 reference and the fbb
  flag's path (from K1257)
- **K1269** · K8 rp=sdf: a tighter trapezoid per segment (lever (a)), and an fw=0 bench_frame to time the SDF
  pass alone on dense and max fabric, where the desktop frame is CPU-bound (docs/design/K8_sdf_cost.md,
  Handoff 1)
- **K1272** · K268 PROOF coverage: on the census's 10-move frame only c100 has in-between pixels; the other
  shaped slots judge 0 px (under thread hidden at the crossing). Find frames or seeds where more shaped slots
  show their under thread (with K547's visible far branch), including one where `far_scan.mjs` reads farVisible > 0, so the GPU shows the far-flag fix (0c1fc78e). docs/design/K268.md (Proof stage and Far-flag fix handoffs)
- **K1317** · An app scene-replay hook (load a captured physics scene into the app), so the app's paint can be
  compared same-state mid-drag across builds; K1247 s20 could compare only at rest.
- **K1365** · K156 kit: sample the Pixel GPU clock (devfreq cur_freq, read-only) beside every phone timing;
  K1362 s3 showed a short pass at one per frame runs at 460 MHz against 1286 back to back
  (.claude/probes/K1362/k1362s3_gpuclk.mjs could move into scripts/phone_pass/)
- **K1368** · rp=gf's best small tier depends on the GPU (K1362 s4 picked p3/k2 with ramps for the Pixel; the
  desktop differs): choose GF_TIERS per device at startup from a short timed probe, if the default ever costs
  a device a pass.
- **K1378** · rp=gf: s8's burial early exit (bx, t32rb) with a conservative margin in its check might be exact
  on the Pixel (it was 8-97 px off on 11 of 12 scenes there, 0 px on the desktop); gain only 0.1-1.2 ms at 822
  (K1362 s8 handoff, gf_glsl.ts burialExit)
- **K1381** · rp=gf: t32rlgypjfc3, the one-pass face loop (fj) in the corner-free program only. Exact;
  fat-only, -0.1 to -0.2 ms at 822 and -0.4 to -0.9 at 1079 on the Pixel (K1362_s12_corners_faces.md handoff).
- **K1386** · rp=gf at 60 moves/s on the Pixel (after K1369 s3): a build is 22.7 ms in the worker (tables
  20.0, 12.5 on main: a slower core, inferred), so one worker caps near 44/s. Levers: round-robin whole builds
  across two gf workers on the idle mid cores (throughput, not latency); the K1369 snapshot channel so main
  stops sampling splines; faster tables (the corner solve) under a new digest gate. Also bounded by main's
  per-frame cost, the physics' own sim/wall and thermals (K1362_c1_cpu_off_main.md, K1369_s2_motion_rate.md)
- **K1403** · rp=gf look: move the per-build colour position compute (0.4 ms on the desktop, now the look's
  main cost) to the gf worker (K1389 s2 handoff)
- **K1540** · rp=gf: GF_KXO (K1482 stage 28's first try, WIP 13184cdd2, undone in
  4798557a2: in master's history, not in the code) turns 22 V points on link A, where a tail end's outline meets
  a crossing thread's, into rounds: 11 clean (t56e t63e t59e t29e t39e t36e t54s t83e t58e t4s j143), 4 faulty
  (t10e a spur, j95 and t77s a step, t44e a stub), 7 not judged. Levi never named these points. A look
  question for him (round or today's point, with pictures) only once the four are clean; sheets
  out/s28/g1.png, g4.png, g5.png under .claude/probes/K1482 of worktree agent-a1c1c68a332de8029
- **K1547** · rp=gf: look at K1482 stage 30's in-leg run-on (`lkRun`) on more mazes. It fires at 14 groups on
  link A and was judged only there and on the bar's four mazes (ring, def, muse_hash, g41_user_tw64); another
  maze could hold a run-on that reads worse. `.claude/probes/K1482/s30/runs30.ts` lists the groups of a maze;
  a sweep needs a switch that turns the run off (none exists) to capture each group both ways
- **K1580** · rp=gf, t4s's inside corner on link A (2177,641): a maze-wide outer round of a thread's tight
  inside bend makes the pale wedge's square end visibly rounder at a 17 px radius (stage 43, mirror only:
  GF_BEND=1 with OTHER=0.6 on the local branch worktree-agent-aaaeec79b5cca150f, `2e901a750`; sheets
  .claude/probes/K1482/out/s43/sheets/t4s_1_outer_rf8.5.png and t4s_2_outer_rf17.png in its worktree). The
  coordinator's look at those two sheets (2026-11-21): the corner itself is clean in the close row at both
  radii, and barely rounder at 8.5 px; in the wide row at 17 px the loop just above t4s fills in at its inside
  corner and its border there gets about twice as thick, which weighs against. The rule fires at 40 to 84
  places a maze at 17 px (71 on link A; 67 to 109 at 8.5 px), none of the others viewed, and a real build
  needs a bend table and a sector term in every program variant that computes membership. Told to Levi on the
  page 2026-11-21 (version 15) as no question, keeping is the default (his cost line, K1527): no stage unless
  he says 't4s round'. Then first a review page of every changed place on link A for him to mark, and the
  all-maze look (K1578) before any card. Handoff: `### Handoff K1482 s43` in
  `docs/design/K1482_s43_bend_pictures.md`. Page: https://claude.ai/artifact/Fo13KFD87NVDUKpuNc35cw#bends
- **K1599** · Add a light-fill maze to the rp=gf test set: on the 21 dark-fill test mazes a 1 px border line
  that stops short of a junction cannot be seen; on a light fill it may read as a slit (K1588 stage 1: about
  23 trimmed ends, inferred, not shot)
- **K1663** · K1654 leftovers: about 2.1-2.5 ms of gwMs sits outside values (the crossings map, gfInheritGw;
  inferred from gwMs minus the Node bench, not measured in the page); inside values dAt is about half (segment
  projections, two Math.hypot that must stay for exact bits). Four tries were slower and dropped
  (.claude/probes/K1654/notes.md)
- **K1666** · K1643 stage 6's worker-built gap windows are parked on local branch k1643-s6-gw (c6b3d9d44):
  exact, but serial in the gf worker (installs -24 % L / -35 % A). Only worth reviving as a bake parallel to
  the next build if main busy in the drag becomes the limit again
- **K1668** · probes.md: add the cross-build exactness recipe for rp=gf on an intro link (fit-camera refit of
  9 input frames, __knotPinClocks(100), flowTime pinned; without them two loads of D differ by about 230k px):
  .claude/probes/K1650/exact.mjs
- **K1669** · K1643 s9 leftovers, exact, about 1-2 % of the physics step each: hoist i's segment data out of
  applySegmentCollision's pair loop; a corner-cell skip in applyRepulsion. Tried and not faster: per-cell
  boxes in repulsion, an expanded i box, entry-order position copies (.claude/probes/K1643s9/notes.md).
  Preview builds left in the temp folder k1643s9p (delete its node_modules junctions before removing it)
- **K1670** · K1643 s10: the WASM collision pass is dropped (bit-identical, but the whole step on A is 0.956
  of master's, D and L within noise; AssemblyScript port in .claude/probes/K1643s10/wasm/). Unmeasured exact
  alternative: a struct-of-arrays copy of the pass in JS, expected a few percent (A's arrays already fit in
  L2)
- **K1671** · K1643 s11: a physics-changing collision speedup (a skin pair list reused across substeps) does
  not pay yet: c=0 gives A's drag +30 % but leaves standing oscillations after a wound and no gain in a fast
  drag; c=3 (master's pair set and order) is clean but +11 % and slower in a fast drag. If reopened: rebuild
  only rows that moved past the skin, in master's order, judged by the six bars in
  docs/design/K1643_s11_brief.md's handoff (golden re-freeze, settled A and D crops to Levi)
- **K1674** · K1665 leftovers: run uw_px.mjs on L and D and make it a standing channel guard; the phone's
  slice-free channel builds unmeasured; the explore keep-out (K466) is cached until the explore state changes,
  so stale windows cannot reach it; old temp profiles k1643s4-* from before 2026-12-01 05:15 left in place
- **K1678** · gf cold compile, further: idx 0's link is still about 91 % of the 81-98 s cold switch. Stage 2's
  three gf_look.ts loop cuts gain nothing measurable together (quiet A B B A: 0.0 %); the vtx and cutJoin loop
  cuts save 3.5-4 % of the link each but cost the pass +6.6 % (they sit in every tier program; parked at
  a19268fbf on k1673-s2). A next try stays inside the look program (layers was 111 s of 398 stubbed) and times
  pass ms per cut (docs/design/K1673_s2_brief.md handoff on branch k1673-s2, .claude/probes/K1673s2/notes.md)
- **K1681** · rp=gf gap window, further exact levers (K1643 s13 handoff, docs/design/K1643_s13_brief.md): on D
  the table build is gap window 45 %, descent 20 %, tmp loop 12 %, per-crossing setup 11 %. Ranked: store each
  segment's dx, dy, length2 once per install; reuse values and drop the per-crossing closure in the descent;
  an exact envelope for the tmp loop; cheaper chunk box tests. Tried, no: a wider bound over neighbour
  segments (exact, slower); reuse across installs (flow moves every chain)
- **K1683** · main's spline cost left after K1643 s14: the arc-length resample in sampleOpenSpline (about 1.8
  ms a frame on D's flow), updateGaps (0.7; 2.7 under the song), fillSegment 0.37; bit-identical only. Also:
  measure stages 13 + 14 together on D at rest (docs/design/K1643_s14_brief.md handoff)
- **K1685** · rp=gf channel builds: gfInheritRows' nearO scan stays serial in the gf worker, about 30 % of its
  busy time on A's drag (K1680 notes, .claude/probes/K1680/notes.md): split it across the slices or speed it
  up
- **K1692** · Flow at rest still redraws the whole gf frame 31 times a second (D: GPU 484 ms/s on k1649-s2 vs
  69 with flow off): try a lower rate or resolution for flow-only frames (K1649 s2 handoff)
- **K1699** · Torn-pair repair (sleepers stage 3): after the anneal 6 grid jobs sleep with a crossing's two
  points 0.3-0.8 apart; needs x3/x8 crops with and without the anneal for Levi first. Stage 2 is K595's
  same-chain skip rework (`?14&am=instant` never sleeps from load) (docs/design/diag_1206_sleepers.md)
- **K1714** · thermal_wait.mjs finds its adb config itself (the K1701 sitting had to pass K1387's old pass
  config.json by hand; .claude/probes/K1684/thermal_wait.mjs)
- **K1728** · show the stamp's 'New renderer' line under rp=gf even with Stats readout off (today only the
  panel line always shows; K1725)
- **K1731** · Small notches left under rp=gf&gfh=1, only if Levi names them: A_4 j120, L j97, seed 7
  j27/j79/j84/j49; a marker shows only under gfh=1 at seed 7 j0 and L j73, not investigated (K1729 s1 sheets,
  .claude/probes/K1729/)
- **K1741** · pin the reveal's dust puffs (seed + clock) so a mid-reveal A/B can be 0 px (K1456 S6 compared
  viewed frames; .claude/probes/K1456/s6/revpin.ps1)
- **K1743** · rp=gf: make the early GfPass before the scene build (about 0.6 s, inferred; K1738 s1 Handoff)
- **K1758** · the settled maze idles about 6.5 s waiting on the first compile; it could settle further
  meanwhile (changes the physics state at first picture: a look question for Levi) (K1756 s1)
- **K1772** · K1456 S18, uniform-block route for the Ch, KC and K tables (branch k1456-s18, route at
  d83b55465, reverted at the offline gate): a ONE-member block (ANGLE makes it a StructuredBuffer) gains 1.93
  s on pass C, 1.17 s on A, 0.17 s on B offline; a two-member block is a real cbuffer and compiles 10 to 13 s
  SLOWER. Revive only once B is no longer the slowest: then measure cold A_4 with it.
  (docs/design/K1456_S18_brief.md Handoff on the branch.)
- **K1779** · K1774 follow-up: win back the drag's installs per second (16.7 vs 18.0 on master before K1774;
  build work 38 -> 45 ms): two table builds in flight, gap work started right after the corner solve, or 3
  workers for the gap; an unexplained 1.4 ms wait between the keys finishing and the last worker reply
  (docs/design/K1774_s3_brief.md Handoff stage 3). Also: the two worker fixtures are 1.1-1.2 MB each
- **K1788** · gf first frames with a cheaper burial in pass A (without outsideArms and foldCorner, about 2.5 s
  of compile by S25's stubs, not measured jointly), swapped for the full program when ready. A look call for
  Levi, with a picture (docs/design/K1456_s25_brief.md Handoff)
- **K1799** · Computed joins for the lowercase letters too, replacing their stored entries and exits
  (docs/design/K931_procedural_joins.md section 6)
- **K1819** · Small shaders for the WebGL fallback players, after the WebGPU port (K1814): fold pass C into A
  with point records from GfEval, A's burial records, B's gap records; first re-time on a quiet machine and
  find whether B's remaining code (keys, lkRoute, lkCornerMix, lkBall, lkWalk; 4.7 s alone) can move to tables
  (K1815 Handoff, branch k1815, kit .claude/probes/K1815/kit/)
- **K1824** · gf's full per-pixel pass costs 14.4 ms per frame in A_4's drag (about 80% GPU busy) and the
  snapshot channel builds 16/s at 72 ms until shown (K1808 s1 table, branch k1808): the drag's picture lag is
  gf's build latency, a separate lever from sim/wall
- **K1825** · After K1816 the WASM collision is 71% of the worker in A_4's drag: only a cheaper narrow phase
  (fewer pairs; K108 rules out SIMD) or K1817's islands moves sim/wall much further. Unexplained: keeping
  inputs in WASM memory across a substep was byte-equal but slower in the app (6172147cb on k1816)
- **K1829** · Report upstream: naga's GLSL front end evaluates a call on the right of && / || eagerly (K1805
  s4; wrong for callees with side effects, 1.4x draw cost here)

## Done

- **K1840** · K1805 after s8 (docs/design/K1805_s8_brief.md Handoff): Android's rgba8unorm canvas format refuses WebGPU until gf's composites accept it (blocks s9 on the Pixel); pipeline/shader fallbacks cost 3-4 s; the failed-device drop relies on a global holding the last device; a device recovered after a loss rebuilds without the reveal variant; the remembered outcome is written under gfb=wgpu but read only under gfb=auto; one unexplained 29.6 s no-key daily load (did not repeat); gf_same.ps1 -Pairs fixed in s7 (K1837). Done in the K1805 s9d commit (format and s8's three leftovers; the rest moved to the new residual) (2026-12-15).
- **K1844** · K1805 s9c: under gfb=wgpu the wave ripple still differs from WebGL on 248 px (two lines along the plucked thread): the pluck overlay is bent by Pixi's filter on Pixi's canvas and the knot separately in gf's composite. Done in the K1805 s9c commit (2026-12-15).
- **K1843** · K1805 s9b: gfb=wgpu vs WebGL after s9a: L, daily, fog meet 4.4's bar; A_4 (529 px) and D_1 (871 px) stay 3-5 levels off on thread edges from a 1-level field-pass difference (trace one A_4 edge pixel's field terms GLSL vs WGSL); wave ripple edge strokes (756 px before the tie fix, reshoot); under-weave layer drawn unbent under a live ripple; integer lanes cj.w / half.w differ; one 232-level pixel at an A_4 V tip not reproduced. docs/design/K1805_s9a_brief.md Handoff. Done in the K1805 s9b commit (field pass fixed; the ripple moved to the new item) (2026-12-14).
- **K1839** · K1805 after s7: gfb=wgpu vs WebGL still below 4.4's bar with the under-weave layer hidden (A_4 534, D_1 871, daily 408 px beyond 2 levels): about 530 paper-grain specks (translated grain shader's precision, not diagnosed) and about 230 px of edge strokes in the wave ripple (sub-pixel offset, not diagnosed); docs/design/K1805_s7_brief.md Handoffs. Done in the K1805 s9a commit (edge-colour tie fixed; the rest moved to the new K1805 residual) (2026-12-12).
- **K1838** · K1805 s9a: draw the under-weave layer (fabric.underContainer: head glow, reveal halo) in gf's WebGPU canvas between the backdrop and the knot; under gfb=wgpu it now draws over the threads (start clusters 100-1050 px, fog fills 7269 px; hidden-layer test: fog 2 px, L 348). Done in the K1805 s9a commit (2026-12-12).
- **K1833** · K1805 s8 must include: a timeout and WebGL fallback on requestAdapter/requestDevice (gf_wgpu.ts start(); one load hung 900 s when the GPU process died mid-request). Done in this commit (K1805 s7+s8) (2026-12-12).
- **K1827** · K1805 sameness, first run (scripts/gf_same/gf_same.ps1 -Ref <commit>; s2 at 92a629cc6): WebGPU vs WebGL is 99.94-99.98% within 2 levels on A_4, D_1, L, daily, rest and drag; the big clusters are the markers under s2's overlay canvas (fix the stacking, re-run); the rest are single-byte flips at float thresholds (ink differing 1e-5..1e-4) that the composite turns into 3-4 levels, so 4.4's bars 1-2 as written cannot hold: K1820's bar becomes 'flips only where the float input is within epsilon of its threshold, and no pixel beyond 2 levels outside those' unless Levi says otherwise. Dropped: superseded by the s5b run: its findings are in K1820 and the items filed with this commit (2026-12-12).
- **K1816** · The rest of the physics substep in WebAssembly, exact (repulsion, grid, box upkeep; Levi 2026-12-11: 'sgtm'; offered in K1813). Done in f87e98d34 (2026-12-12).
- **K1812** · gf's background work yields while a thread is dragged (Levi 2026-12-11: 'Yes' to K1808), for the drag's sim/wall (A_4 0.70). Dropped: measured, not land-ready (branch k1808, 2494f728e, Handoff in docs/design/K1808_brief.md there): no yield raised A_4's drag sim/wall in every run without lag; with all gf builds paused sim/wall only reaches .75-.76 vs .70, so the ceiling is 5-9%; the shortfall is the physics' own substep cost (K1816, K1817) (2026-12-12).
- **K1815** · Spike: small shaders - gf's per-pixel searches (layers, lkGap, carry) moved to tables so FXC has little to compile (Levi 2026-12-11: 'Let's try it'; offered in K1813). Dropped: spike failed its gate: with all three searches stubbed to lookups the first set still compiles in 4.4-4.6 s (per-segment records 6.4 s; measured under load, today's set 13.8 s), program B's non-search code is the floor (4.7 s alone); realistic first picture 6-6.6 s inferred, no better than WebGPU and it changes the picture. Handoff on branch k1815 (9858af2cb) (2026-12-11).
- **K1796** · Capitals, computed joins (K931 s3): review the pictures (named letters, pairs, words). Dropped: Levi 2026-12-11: 'all the lead-ins seem fine now ... My main concern is to make it be continuous curvature'. The entries stay; the work is the new In progress item (2026-12-11).
- **K1813** · Architecture options for perf, offered 2026-12-11 (none measured unless marked): load - WebGPU port (K1805, measured 4.0 s cold compile), or move the per-pixel searches (layers, lkGap, carry) out of the fragment programs into tables computed on workers so FXC has little to compile (spike offered); drag - simulate only the chains near the grab (sleep islands), the whole substep in WASM, the pair list (K1807) (spikes offered). Dropped: Levi answered 2026-12-11: WebGPU port K1814, small shaders K1815, substep in WASM K1816, islands K1817; the pair list stays K1807 (2026-12-11).
- **K1805** · K1456 S33 (WebGPU spike, Handoff in docs/design/K1456_s33_brief.md on k1456-s33): port the renderer to WebGPU? Dropped: Levi 2026-12-11: 'Port the renderer to WebGPU ... Sgtm'. The work is the new In progress item (2026-12-11).
- **K1808** · K1773 s2 (look call): may gf pause or slow its background slice work while a thread is dragged? Dropped: Levi 2026-12-11: 'Yes'. The work is K1812 (2026-12-11).
- **K1773** · A_4's drag on desktop: the physics worker is about 97% busy (966 ms/s) and sim/wall is 0.5 to 0.6, on every build (K1771, .claude/probes/K1771/ t71.ps1). Done in 21e149a57 (2026-12-11).
- **K1803** · K1456: start gf's compiles earlier (sources posted at 0.56 s, FXC starts 0.63 s): up to about 0.5 s cold, exact (S32). Done in 88c35e160 (2026-12-11).
- **K1793** · K1456 target: does 12 s cold mean a page opened in a browser already running (12.8 s today) or right after launching Chrome (14.6 s; Chrome's own start-up work costs 1.8 s, outside the page's control)? Dropped: superseded by K1795: Levi 2026-12-11 wants 6 s, not 12 (2026-12-11).
- **K1792** · K1784 quick first picture: on a quiet machine it shows at 4.8 s but the full look comes 4-9 s later (A_4 23.7 vs 14.9 s; each full compile 60-70% slower beside it; the 20 fps cap does not recover it; S27 Handoff). Dropped: decided, Levi 2026-12-11: 'Off is fine'; gfx=quick stays off by default (2026-12-11).
- **K1778** · Quick first picture: Levi 2026-12-11 keeps it, but its border notches are 'awful' and the full look must still get faster; S23 fixes the notches then ships it on, S24 goes after the full look's seconds. Done in none (2026-12-11).
- **K1774** · Drag: the gap table bakes in the workers (main 9.7 -> 5.3 ms/frame, 53-58 ms tasks gone; installs 18.0 -> 16.7/s accepted by the coordinator). Done in 3de278fa4 (2026-12-10).
- **K1763** · Cursive word-end o tail: Levi picked J3NW_a (parts a quarter down), 2026-12-10; template at .claude/probes/K863/trace/out39/cursive_template.svg. Done in 28edcb22e (2026-12-10).
- **K1771** · Not a regression: the drag probes ran physics in-thread (phw=0); four builds level on the default link; tools fixed. Done in 02307e9da (2026-12-10).
- **K1764** · the Pixel's freeze after the maze shows is gone (17.5 s to 0.3 s); the cold wait before it is shader cost, K1456. Done in ee90b416b (2026-12-10).
- **K1730** · the renderer toggle is deleted. Done in 3fece77c8 (2026-12-10).
- **K1729** · gfh=1 (the border join fix) is on for every link since the flip; Levi 2026-12-09 'Fine.'; the corners he still sees are K1762. Done in 3fece77c8 (2026-12-10).
- **K1740** · Pixel under gf measured: warm first picture 1.5-1.6 s (today 1.25-1.35), mid-drag 20 fps (today 8), one pass 11% faster than two; cold is K1764. Done in 565cb0f61 (2026-12-09).
- **K1757** · Dropped: not reproduced by S15 (4x throttle delays the worker's start 1.1 s but neither wave 1 nor the first picture). Done in 20216284d (2026-12-09).
- **K1759** · stats.compileRouteAt stamps when the route's programs are linked (the worker's all is unchanged). Done in 20216284d (2026-12-09).
- **K1752** · A load that throws before the first picture lifts the panel's hidden state; LOADER_FADE_MS one constant. Done in 20216284d (2026-12-09).
- **K1297** · Answered by Levi 2026-12-09 on the review sheet: 1 the word-end o's tail should sweep down further along the o's border before sweeping up and away; 2-8 good as they are. One o-tail stage (brief 76b46d629), then the template export (K863). He also asked whether he still needs to hand-edit the SVG at all. Done in 76b46d629 (2026-12-09).
- **K1756** · stage 1's table: on a cold daily load everything but shader compiles is done by 1.25 s (2.6 s at 4x CPU); the first picture waits on today's renderer's wave-1 compile (7.3 of 7.7 s), under rp=gf on gf's own (docs/design/K1756_s1_brief.md Handoff). Load time is the compile lane's (K1456, K1745); only the white-page fix landed. Done in 24acf4f4d (2026-12-09).
- **K1753** · white page before the loader gone (0.30 s -> 0). Done in 24acf4f4d (2026-12-09).
- **K1749** · loader no longer blinks on a cold load; panel hidden until the maze's first picture (Levi's pick). Done in aedd07542 (2026-12-09).
- **K1746** · Levi 2026-12-08: failure card 'Sure. But let's really fix this to not happen?'; cursive continues, so label ink is NOT deleted (it is ported to gf); stage a still waits on the phone (K1740). Done in this commit (2026-12-08).
- **K1738** · gf's compile worker starts at page load: cold first picture 5-7 s sooner on the desktop. Done in 9baf12445 (2026-12-08).
- **K1733** · gap shadow one width along a crossing (lkGap takes the wider of the two borders' coverage scales in the shadow look; A_4 44 crossings, seed 7 37, L 0). Done in 2fc081af7 (2026-12-08).
- **K1732** · under rp=gf the loader holds (trefoil, counting line, old-renderer button) until gf's first picture; today's renderer is never shown meanwhile. Done in ec4bc921a (2026-12-08).
- **K1638 (parked-rider group)** · 19 of the 81-grid's 28 never-sleeping gestures on master were quiet but rider-blocked; Done in 7535b5236 (2026-11-30). The torn-crossing remainder stays in Residuals.
- **K1005** · Cursive joins out of B1's o start low. Dropped: superseded by K1009 (solved joins replace the re-fit).
- **K851** · Permanent-loader escape, fixed properly (`.claude/probes/K851/`): the open settings panel was invisible over the kept loader because the desktop `.tp-dfwv` had z-index auto (its 28 lived only in the sheet media query) under the opaque loader overlay (z 15) — the base rule now carries z-index 28; and any page refresh (soft or hard — the page cannot tell them apart) forgets `knotmaze.loaderStays` and lets the intro finish, which the checkbox help now says. The loader's head glyph also dives at under crossings (loader_geometry `underGapAt`: the strand's gap window extended by the glyph's world radius, both motion modes), verified by frame sampling (glyph absent in the 3 dive frames per lap).
- **K850** · Cursive a/i measured rework (`.claude/probes/K850/measure.mts` + the lint as oracle, iterating endpoint curvature cross/handle³): the a's topmost point moved from x=49 (flat top, bowl 28..80) to x≈60-66 at y 75-77 with a one-way heading turn from L through the apex (soft, R ≥ 11 GU by lint) and a steep right descent to R; the spur lands at L within ~5° of the body tangent with monotone heading (no hook) and leaves R colinear with the descent; flares shortened to the arcs they dress (40/34). The i's entry control points climb monotonically into J (colinear with the stem by construction), the bottom sweeps one wide arc (was R ≈ 5 GU), the stem flare now reaches plain width at the tip, and the dot is the clean ellipse. Glyph lint clean at xh 2/3; stills `.claude/probes/K850/after/ai2.png`, `ai3.png`. AWAITING Levi's look verdict (K847's was rejected). Residual: pale seam discs inside the a at L and R (taper-root/joinery machinery, not the centerline), and a small notch at the i stem base.
- **K848** · Link-look chip docks against the mode badge on the shared (dropped-badge) row — right-aligned with an 8 px gap, re-laid-out on every badge re-fit (open/close, resize, label change) plus deferred re-fits at load, when the panel starts open; the sheet keeps its top-bar layout. Revises K844's screen-left placement (Levi: not against the screen's left edge; butt it against the row's other chip). Probe `.claude/probes/K848/`.
- **K849** Border-junction strokes, measured (`.claude/probes/K849/analyze.mjs`: CPU union silhouette vs settled stills, layer attribution): the K846 side cut now packs WORLD arc (it was spline-sample units against the strip shader's ctrl units, so it almost never fired), its window is the neighbour-capsule exit extent per side, and the fans' border band is baked into the fan geometry as an inner rim ring (pushFan bandIn = borderWidth × fillHalf) stroking the rim arc alone on wedges. Deep interior strokes at three 4-arm junctions: 569 → 357 device px (fan share 279 → 39); residuals sit at arm crossings (gap windows), plus a small curved-arm residue at one junction.

- **K268 (stage 2 item 2, PROTECT part)** · The protect waiver scales by the covered thread B's visibility per side under the thread reveal: computeGapSlot records B's chain/pass per slot side (slotProtChain/slotProtCtrl), applyExploreGaps writes the clamped vis as a per-slot factor into spare gap texels (texel 3.x / 9.w, solved at 1; GapMaskTable.setProtVis/protVisOf), and only the explore shader variants multiply the waiver by it (EXPLORE_PROT_GLSL; master's gap text and mode-off cost untouched, fans never run it). Mode off restores 1. Proof: unit tests (gap table texels, protVisScale, shader texts incl. fan/still undo), CPU census in a walked fabric state (706 sides, 0 mismatches; 544 hidden / 22 shown / 4 partial), protect probe 5/5 and census3a 22/31 = the K430 ramp baseline (the 3 extra fails in one run moved off on rerun - variance inside K537). The biting-triangle GPU census is K542; the far-branch smooth-min is the item's remaining part. Done in this commit (2026-10-16); evidence .claude/probes/K268/stage3a/out/protect_final/ + census_protect2/.
- **K268 (stage 2 item 2, FAR-BRANCH part - item 2 complete)** · The far-branch smooth-min blends vis-weighted cuts instead of distances in the explore programs only: each branch's geometric cut times its own coverage (the far branch's at its own projection through exploreCutCover), combined as the stronger weighted cut plus the smooth-min dip scaled by the visibility both branches share (farBlendCut; equal coverages reproduce master's blended cut weighted, a hidden branch contributes nothing). Dots frontiers and non-shaped slots keep master's path; master's gap text and mode-off cost untouched. Proof: farBlendCut + shader-text/undo unit tests, all explore variants compile in WebGL2, census3a 22/31 = the ramp/PROTECT baseline (same 9 K537 fails, 0 page errors). With this, K268 stage 2 item 2 is complete. Done in this commit (2026-10-16); evidence .claude/probes/K268/stage3a/out/census_far1/ + far_variants/.
