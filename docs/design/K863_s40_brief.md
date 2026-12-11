# K863 stage: cursive, where it stands on J3NW_a and its worst joins fixed

Levi, 2026-12-11: "please fix any remaining cursive issues" (cursive was paused since 2026-11-11; this
resumes it). He picked the word-end o tail J3NW_a on 2026-12-10; its template is tracked at
`.claude/probes/K863/trace/out39/cursive_template.svg` (he may hand-edit it: read it, never rewrite it
wholesale). Lore: `docs/design/K863_trace.md`, `docs/design/K863_o_tail_brief.md` (Handoff on branch
`k863-otail`), ledger notes `## K863`, `## K1112` in `docs/ledger_notes.md` (read the LAST section of each
only), and the open items K937 (joins into o), K949 (fe, bk off the font), K1006 (leads and tails), K991
(cusp entries), K1112 (one join rule), K1747 (run climb.txt on the current sheet first), K977, K998.
The cursive kit and its unlanded pipeline live in the main checkout's untracked
`.claude/probes/K863/` (`C:\Users\lsl\Repositories\knotmaze\.claude\probes\K863\`): copy what you need, do
not edit it in place.

## This stage

1. State of play, observed: what the app draws for cursive text today (which data, which version) against
   J3NW_a; whether the pipeline reads the tracked template; what it takes to make the app draw J3NW_a. If
   that is wiring only (no look change beyond adopting the picked sheet), do it.
2. Run the kit's measures (K1747's climb.txt and the join census) on J3NW_a over the review words plus
   K998's missing pairs. Rank every join and letter fault by size.
3. Fix the worst ones, numerically bounded: joins whose offset from the font exceeds the kit's own bound
   (K937, K949), knees and notches over bound (K1006, K977). Never change a letter body's shape beyond what
   the measure requires; b, v, w, c, m, u keep their presets (K1112's re-scope). Levi's approved looks stand:
   every join you touch must measure closer to the font AND look no worse at x4 beside the approved sheet.
4. A review sheet for the coordinator and Levi: the review words on J3NW_a before | after, each changed join
   circled, plus a list of what still measures over bound and was left (with its number).

**Checks:** the kit's measures before and after as one table; `npm test` green if any `src/` or tracked data
changed (take `scripts/perf_lock.ps1` for it; other agents time loads); nothing else in the app moves (0 px
on a maze without text).

**Done:** steps 1 to 4. Two failed attempts on one join: leave it, list it.

## How to work

`Get-Date` first. PowerShell. Own worktree:
`git fetch -q; git worktree add -b k863-s40 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k863-s40 origin/master`;
`node_modules` as a directory junction to the main checkout's (never `npm install`). Tools in
`.claude/probes/K863/s40/` (`git add -f` tools only, never outputs). Ports 5930 to 5934. Keep context small:
long output to files, read at most 40 lines; code through the shell, the Read tool only just before an Edit
and for images. Kill your servers and Chromes before stopping; never force-remove a worktree or recursively
delete a folder holding a `node_modules` junction. Commit WIP within 30 minutes and every 30 after. Never
push, never bare `git stash`, never edit LEDGER.md. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 2 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 40 lines:
state of play first, then the table, what was fixed, what was left, the sheet paths; then `Ledger items` and
the handle fields.

## Handoff

(2026-12-11 03:00, after the 01:30 restart; K1780 took first priority, per the coordinator.)

**State of play.** The app draws cursive from Hershey Script Simplex in `src/core/text_graph.ts`, and from
K115's set (`src/core/glyphs/glyph_data.ts`) with `glyphs2`. No K863 data is in `src/`, so adopting J3NW_a is
the K1249 port, not wiring. Nothing in `src/` changed: npm test was not needed, and a maze without text moves 0 px.
The tracked template matches the kit's `out39/cursive_template_a.svg` apart from CRLF.

**K1780 (Levi's bumpy entries).**
- Audit: `s40/audit_s40.py` checks every letter by part. The table is in `s40/audit_before.txt` and
  `audit_after.txt`. Every named entry flags before.
- Cause: the solve leaves an unforced S-wave in the connector. It changes curvature sign 2 or 3 times
  where the end frames force 0 or 1.
- Rule: `s40/fair_s40.py` refits the connector between the same frames to the forced sign changes, under
  the solve's guards. It adds a pull toward the solved connector (`K1780_PULL`, 30), so the refit stays near the font.
- Result: `trace/out39/cursive_template_s40.svg` (new; the tracked sheet is untouched). 22 context paths differ:
  - entries of b e f h i j l n p r s t u v w x y;
  - exits of a d h i n.
- Audit: 177 flags before, 138 after. No entry or exit has an unforced wave left. k's S is forced by its ports.
  The word-end tails of g h i k l n t u z still wave: they are not solved joins, so they were left.

| measure | before | after |
|---|---|---|
| census: over budget | 111 | 110 |
| census: rough FAIL | 27 | 27 |
| census: kinks, hooks, spikes, seams not G2, at floor | 0, 2, 11, 39, 4 | same |
| climb (b, v, w presets) | | 0 lines differ |

All 18 solved joins the rule changes in the 44 census words plus 10 more review words measure closer to
the font, in both dmax and mean. Examples:
- J0-2hi: 9.98 -> 5.52 u;
- J4-6nt: 16.06 -> 8.70 u;
- J2-4it: 16.07 -> 10.46 u.

The full lists are in `s40/out/census_cmp_final.txt` and `census_cmp_words2.txt` (untracked). In the x4 crops
each changed join is one smooth stroke.

**Left, with its number:**
- k entry: a forced S (+ - +) that needs a moved attach port.
- m and n: the wave is in the body's first downstroke (body wig 0.0103 and 0.0165 /u, bound 0.004); this is
  Levi's call.
- Small secondary curvature bumps, invisible at x6: w 0.0143, p 0.0125, t 0.012 (bound 0.004 /u).
- n entry: a 0.18 u control arm.
- 76 distinct pieces still over the 2.5 u budget:
  - designed tails: tail0o 55.4, tail0f 46.3, tail0w 35.6;
  - port joins: J0-2ok 34.8 (port-merge), J2-4ea 27.9 (port-fused), ot and ep 15 to 17 (port-cusp);
  - joins out of the c, b, v and w presets: cd 27.8, vw 20.1, bu 19.7, bo 19.6, wn 19.5.
- 27 rough FAILs are unchanged: tail0z, tail0i, tail0t, J0-2co, lead0c, and others.
- Waves in the word-end tails (audit tail column): n and i have 2 sign changes; g h k l t u z have 1, against
  0 or 1 forced.

**Sheets** (`s40/out/look/`, untracked):
- K1780_entries_x6.png: the named entries, before | after;
- K1780_exits_x6.png and K1780_other_entries_x6.png;
- K1780_flags_before_x6.png and K1780_flags_after_x6.png;
- K1780_named_whole_x2.png and K1780_other_whole_x2.png;
- K1780_words_before_after.png;
- K1780_word_joins_x4.png: the 15 changed review-word joins, ringed.

**Next:**
1. Levi picks between the sheets.
2. If he takes it, port the rule (frames, sign count, pull) into the generator with K1249. `gen_s40f.py` is
   the reference: it is gen_s40 with `fair_s40.install()`.