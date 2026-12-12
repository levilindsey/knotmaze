# K931 s3: procedural entries and exits for the capitals (design + prototype)

Levi, 2026-12-11, on the stage 2 sheets (docs/design/K931_s2_brief.md,
Handoff; tools and `cursive_capitals.svg` in `.claude/probes/K863/caps/`,
newest copies on branch `k931-s2`; rules in docs/design/cursive_audit.md):

> B, H, K, M, N, P, R, V, T, W, U, X, Y. These letters have a bit of
> black-portion entry shape that probably isn't necessary to include.
> For no letter do I see exit segments. I guess, in general, for these
> capitals, we probably don't need to worry as much about entry and exit
> segments being pre configured. I'd rather have some procedural rules
> for their alignment relative to the curvature of the start of the
> letter, and relative to the rest of the letter ink--is that something
> we'd be able to implement? That seems like it would be a far more
> robust approach in general. Please carefully design a plan for what
> that approach and algorithms might look like, and prototype it

So: the letter stores its BODY only; the strokes that join it to its
neighbours are computed, from the body's start (or end) point, heading
and curvature, and from where the rest of the letter's ink is.

## Deliverables

1. **The design**, `docs/design/K931_procedural_joins.md`, written for
   Levi to read (plain words, a picture per idea, two pages at most plus
   an appendix for the math):
   - What a letter stores after this change (body path, stroke width,
     and whatever small per-letter facts the rules cannot derive; say
     which and why. The fewer the better).
   - The body trim: a rule that finds the built-in lead-in on the 13
     letters Levi named (the black run before the letter proper) and
     cuts it, from the path's own geometry (for example: the run before
     the first stem or the first strong turn, thin against the letter,
     not needed to cover font ink that anything else covers). Show what
     it cuts on all 26; it must cut nothing on letters he did not name
     unless you show it and say why.
   - The entry rule: given the previous letter's end (or the baseline,
     at a word's start) and this body's start point, heading and signed
     curvature, the stroke that arrives. State the curve family (for
     example a cubic or a clothoid pair with free end magnitudes), what
     is matched at the attach (position and heading always; curvature
     sign so the join does not make an S kink), and the cost that picks
     among candidates: bending energy, the curvature jump at the attach,
     clearance from the letter's other ink (no touching or crossing the
     body except at the attach, in stroke widths), length, staying
     inside the line's bands. State the fallbacks in order when no
     candidate passes: attach elsewhere on the body, a cusp, a pen lift
     (no join).
   - The exit rule, the same way from the body's end: continue the
     end's heading and curvature toward the next letter's entry; what
     happens when the end heads left or up into the letter's own ink
     (lift, or a retrace), and a capital that should not join at all.
   - How the two rules meet between two letters (who owns the stroke,
     one curve or two meeting at a point, where that point sits).
   - Whether the same rules could replace the lowercase letters'
     stored entries and exits later (K863/K1112): say what would have
     to hold, do not build it.
   - What can go wrong, each with the letter or pair that shows it.
2. **The prototype**, in `.claude/probes/K863/caps/` (new files beside
   stage 2's; Python, the K863 trace venv): bodies trimmed by the rule,
   entries and exits computed by the rules, for all 26 capitals:
   - a sheet per group of letters: font in light grey, body in black,
     computed entry in one colour, computed exit in another, with a
     legend ON the sheet (Levi read stage 2's grey exits as font);
   - for the 13 named letters, stage 2 beside the trimmed body, large;
   - words: each capital at a word's start followed by lowercase
     (stage 2's word list), plus a few all-capital pairs and a capital
     after a lowercase letter, so every rule and every fallback shows at
     least once. Lowercase letters keep their stored joins.
   - a table: per letter, what the trim cut (length), which entry and
     exit case it took, the cost terms, clearance.
3. View every sheet yourself at x4 before reporting. Where a computed
   join looks worse than stage 2's stored one, say so in the report with
   the letter; do not hide it by tuning per letter. A per-letter
   exception is allowed only as a declared stored fact (deliverable 1).

## Rules

- Branch `k931-s3` in its own worktree off origin/master, then bring in
  stage 2's untracked outputs you need from the `k931-s2` worktree by
  regenerating them (its Handoff has the commands), never by editing
  that worktree. PowerShell only. Tools tracked with `git add -f`,
  outputs untracked. Nothing in `src/`. Commit WIP at every milestone;
  never push; never edit LEDGER.md.
- The font (Playwrite US Trad) is the look's bar for the bodies. The
  joins have no font to copy: the bar is that they read as one pen
  movement, smooth, clear of the ink, and Levi judges them.
- Stop when the three deliverables are done or at 2 h wall clock
  (`Get-Date` now and at each milestone). Then commit, append a
  `## Handoff` here and report: the rules in ten lines, the table, the
  letters where the computed join is worse or a fallback fired, sheet
  paths, a `Ledger items` list and the handle fields.

## Handoff

Stage 3 done 2026-12-11 (08:32 to 09:20), all three deliverables. Last
commit: see `git log -1 k931-s3`.

**What exists.** Design doc `docs/design/K931_procedural_joins.md` with
five pictures in `docs/design/K931_procedural_joins/`. Prototype in
`.claude/probes/K863/caps/`: `procjoin.py` (trim, entry, exit, the
lowercase bar), `sheets_s3.py` (sheets + table), `doc_pics.py` (the
doc's pictures); outputs untracked in `out/s3/` (`groups_1-4`,
`named_1-4`, `words_1-3`, `pairs.png`, `table.md`, `cache.pkl`).

**Regenerate.** `work/s2_frames.json` and `work/s2_words.json` were
copied from the k931-s2 worktree's `caps/work/` (its Handoff rebuilds
them). Then, one thread (`OMP/OPENBLAS/MKL_NUM_THREADS=1`), the K863
trace venv:
`python -I -B sheets_s3.py <font> work/s2_frames.json out/s3 out/s3/cache.pkl`
(about 20 min cold; delete `cache.pkl` after changing `procjoin.py`),
then `python -I -B doc_pics.py <font> work/s2_frames.json
out/s3/cache.pkl <worktree>/docs/design/K931_procedural_joins`.

**Results.** The trim cuts exactly the 13 named letters. Entries:
smooth G L M N Q S U V X Y Z, elsewhere F T, cusp B D H I J K O P R W,
lift A C E. Exits: join A C E I J K L M N Q R U X Y Z (Y lifts before
u), lift B P S T (heading), D O V W (high), F (blocked), G H (stored).
Every stage 2 word joiner still joins except Y before u (0.02 pen
under u's bar).

**Worse than stage 2, or open.** The cusp and smooth entries rebuild
much of the cut lead-in (B P R H K, M N U V X Y) when the letter is
joined; D's 169° hairpin; O's entry arcs over the bowl; I's tight hook;
W cusp where V is smooth (6.1 u against 6); F's tier flips at 1.48
against 1.5 pen; long climbs after a lowercase (McKay, LaToya, LeBron,
DeVos). Doc section 7 has each.

**Next.** Levi judges the sheets (above all `named_*.png` and
`pairs.png`): whether a joined B/M/... may rebuild its lead-in, or the
cusp tier should arrive lower on the stem. Then a tier margin, an
over-the-top test, a maximum cusp turn, and per-pair precompute for the
game.
