# K931 stage 1: cursive capitals, traced, self-audited and ready for Levi's final review

Levi, 2026-12-11: "do you have all the capital letters ready for me to do the final review on? Make those
ready. And figure out a robust way for you to audit and fix them yourself, paying attention to the patterns
of feedback for the types of things I've had you iterate on over the last couple months". The same night,
on the lowercase sheet: "Entry segments ... look discontinuous and bumpy" (i j k p u v m h r w n s x t y),
and he asked for an audit of "bumpiness/discontinuity when they shouldn't". No capitals exist yet.

The lowercase: traced from Playwrite US Trad (OFL) into `cursive_template.svg`'s format; current sheet
J3NW_a, tracked at `.claude/probes/K863/trace/out39/cursive_template.svg`. Kit and history: the main
checkout's untracked `C:\Users\lsl\Repositories\knotmaze\.claude\probes\K863\` (copy, never edit in place),
`docs/design/K863_trace.md`, the `docs/design/K9*_cursive*.md` and `K863_*` briefs' Handoffs, and
`docs/ledger_notes.md` sections `## K863`, `## K1112`, `## K991`, `## K931`. Another agent (branch
`k863-s40`) is fixing lowercase entries and writing a smoothness audit: do not edit the lowercase; reuse its
audit tool if it is committed on that branch when you need one (`git log k863-s40`), else write your own.

## This stage

1. **The audit rules, written down first**, as `docs/design/cursive_audit.md`: read the cursive history
   above for every piece of Levi's feedback (search his quoted words: grep the docs and ledger notes for
   `Levi`), group it into kinds, and turn each kind into a check a script can run, with its measure and
   bound, and one that only eyes can run, with what to look at. Expect at least: bumpy or kinked strokes
   (tangent breaks, curvature wiggles, short control arms, too many nodes); entries and exits (smooth into
   the body, start point and direction fit the join rule, tails that follow the bowl); fidelity to the
   font (offset from its centreline, loops, bowls, proportions, heights against the guides); joins between
   letters; pen order and one path per pen stroke. Each rule cites the feedback it comes from. A page or two.
2. **Trace the 26 capitals** from the same font and weight into the template's format (guides rebuilt for
   cap height; one path per pen stroke, in pen order, few nodes), as a NEW file
   `.claude/probes/K863/caps/cursive_capitals.svg` (tracked with `git add -f`: it is a source, like the
   lowercase template). Decide from the font and the school model which capitals join to the next letter
   and give those an exit that meets the lowercase entry ports; the others end free. Capitals take no entry.
3. **Audit and fix them yourself** with the rules of step 1, in a loop until every scripted check passes or
   is listed with its number, then view every letter at x4 yourself against the font and fix what the eye
   rules catch.
4. **The review sheets**, in your worktree's `.claude/probes/K863/caps/out/`: all 26 capitals over the
   font's outline in light grey, at a size a phone can read (several PNGs, at most 6 letters each, about
   1200 px wide); each joining capital followed by three lowercase letters (e.g. "Ali", "Bel", "Che") drawn
   with the real join; the audit table; and the list of anything still failing.

Not this stage: wiring capitals into the app's text path (`src/`); say what it will take.

**Done:** steps 1 to 4, files committed. `OFL`: credit is needed in `notices/credits.ts` only when traced
data ships in `src/`; note it for the wiring stage.

## How to work

`Get-Date` first. PowerShell. Own worktree:
`git fetch -q; git worktree add -b k931-s1 C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k931-s1 origin/master`;
`node_modules` as a directory junction to the main checkout's (never `npm install`). Tools in
`.claude/probes/K863/caps/` (`git add -f` tools and the capitals svg, never other outputs). Keep context
small: long output to files, read at most 40 lines; never read an svg, json or log whole; code through the
shell, the Read tool only just before an Edit and for images. Never force-remove a worktree or recursively
delete a folder holding a `node_modules` junction. Commit WIP within 30 minutes and every 30 after. Never
push, never bare `git stash`, never edit LEDGER.md. Helpers on sonnet, mechanical work only.

## Stop rule

Stop when Done holds or after 3 h of wall clock, whichever first. A compaction is not a stop: re-read this
brief and `git log`. On stopping: commit, append `## Handoff` here, commit, and report in under 40 lines:
verdict first (ready for Levi's review, yes or no), the audit rules' kinds, the table's summary, which
capitals join, what still fails, the sheet paths; then `Ledger items` and the handle fields.
## Handoff

2026-12-11, 03:45 (agent K931 s1; run restarted 01:40 after the 01:30 reboot). Stage done: 26 capitals traced,
audited, every remaining failure listed with its number. Ready for Levi's review.

- **Correction applied.** Levi's 2026-10-27 call ("Capitals, later" in `K863_trace.md`) overrides "Capitals take
  no entry": each capital carries entry modes `below` and `above`, each a half-plane cone at stroke 1's start
  (smooth if T0 lies in it, else a cusp turning >= 120 deg), proved by a fitted test lead that stays 9 u clear,
  never touches or crosses the letter (E2) and is clean; a mode that cannot is declared none (`cone`, `blocked`,
  `unfair`). Every capital has at least one mode (table in `cursive_capitals.svg`'s frames and the audit table).
- **Joins.** Exit classes n: A I K L M N Q R U X; c: C E; g: J Y Z. Free (end the strand): B D F G H O P S T V W.
- **Audit.** Rules in `docs/design/cursive_audit.md` (S shape, C cusps/crossings, E entry/exit/join incl. E3
  word centreline, F fidelity incl. F2 local thickness and F3 extent, P pen order/retrace). 62 failing checks
  over 23 letters; C, D, S pass all. Causes: shallow Y-merge retraces (A B K M N P R U W Y: P3 ghost, F1/F2 at the
  branch), ball terminals a centreline cannot cover (V W R: F2 2-3.5 u), small F2 overs, S3 wiggles, E3 on
  I J R U Y (the lowercase build places the next letter left of the font), J E1 (-1.8 u), Z C2 (the font's turn).
- **Tools** (`.claude/probes/K863/caps/`, tracked): `trace_caps.py` (K931_CACHE, K931_FROM_CACHE=1 assembles),
  `audit_caps.py`, `sheets_caps.py`, `view_caps.py`, `capslib.py`, `words_caps.py`. Outputs (untracked):
  `out/caps_1..5.png`, `out/words_1..5.png`, `out/audit_table.{md,png,json}`, `out/still_failing.md`.
- **Next (s2).** The Y-merge retraces: trace the shared run as the exact reversed sub-curve, then a G1 branch
  (R's least-ghost cutback still bent the branch, so cutbacks now apply only within the ghost bound); ball
  terminals; then Levi's look review (incl. G's long above-lead). Wiring into `src/` waits for K863's lowercase:
  paths u -> glyph units, exit frames per class into the same join builder (fair_join / fit_prm), entry leads
  fitted by the cone rule for mid-word capitals, non-joiners end the strand, the text path picks capital glyphs;
  then the OFL credit for Playwrite US Trad in `notices/credits.ts` (only once traced data ships in `src/`).