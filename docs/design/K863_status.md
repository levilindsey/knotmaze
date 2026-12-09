# K863 status (2026-12-08, resume stage)

Where the cursive work stands, for Levi to restart it. **[O]** = observed (file:line, sheet path, probe
output); **[I]** = inferred. "Kit" = the untracked `.claude/probes/K863/trace/` in the main checkout;
"resume" = `.claude/probes/K863/resume/` beside it. Line numbers are at commit 202d80217.

## The review sheet

`.claude/probes/K863/resume/K863_resume_review.png` (3404 x 12220, untracked).
- Top: three columns (the font, approved v6.8, J3NV) with the alphabet and 14 words. Each problem is
  circled and numbered as below.
- Bottom: 17 zoomed details, each showing the same spot as font | v6.8 | J3NV.
- Colours: black = body, red = solved port join, blue = any other join, orange = word-end tail.

## The current build: J3NV

- [O] Kit `work38/cand/J3NV`, with ports `work28/ports_k990e.json` variant M. Levi picked it on K1251
  (docs/ledger_done.md:3669); commit 15cb9922, 2026-11-09.
- [O] Against J3M, b, v and w leave the cusp at -40 deg (J3M -22.5). f's word-end tail is 99.3 u and
  ends at 25 deg (J3M 128.2 u, 40 deg). p's is 85.5 u at 32 deg (J3M 107.6 u, 55 deg). Source: kit
  `work38/NOTES_k863n.md:31-47`, where the variant's values are in brackets.
- [O] Sources of the 676 pairs (resume `join_src_J3NV.txt`, from `probe_src.py`):
  - solved ports out of a d e f h i n o;
  - the J3m/J3n rule's fitted exits (`k863m`) out of b, v and w, on all 26 pairs each;
  - v6.8's hand-set presets out of c g j k l m p q r s t u x y z.
- [O] J3NV has no template SVG yet (LEDGER.md:291, K1297). v6.8's export is kit `out34/cursive_template.svg`.
- Rebuild the sheet from the kit folder, after `$env:K926_FINAL_E='shear'; $env:K1009_PINS=$null`.
  `resume\resume_sheet.py` is the kit's `work38/dbg/sheet_k863n.py` plus `--marks`/`--cells`, and it never
  writes the kit's cache. Run `venv\Scripts\python.exe -I -B ..\resume\resume_sheet.py
  ..\resume\K863_resume_sheet.svg "<title>" '<words>' --col "approved (v6.8)=work34\base|ports|M|work28\ports_k990e.json"
  --col "J3NV (current)=work38\cand\J3NV|ports|M|work28\ports_k990e.json" --ink 9.2 --marks ..\resume\marks.json
  --cells ..\resume\K863_resume_cells.json --report ..\resume\K863_resume_report.txt` (about 2 min).
  - `<words>` is `abcde,fghij,klmno,pqrst,uvwxyz,so,photo,cocoa,brew,bow,awn,bun,mum,of,leaf,up,keep,fog,foe`.
  - Export it with Inkscape 1.4 (`--export-type=png --export-dpi=96 --export-background=white`) to
    `K863_resume_sheet.png`, then run `pwsh ..\resume\details.ps1` to add the zoom panel.
  - The kit's own checks are `work38/dbg/checks_k863n.ps1`.

## What Levi last approved and asked

- 2026-10-26 (docs/design/K863_trace.md:12-15): "Can we not have you start this alphabet by tracing
  something like this, and then I made more targeted edits to fix lettering to match my goals?"
- 2026-11-02 (K863_cursive_j3n.md:16-17): b, v and w "less down and more out" than v6.8's hook.
- 2026-11-05 (docs/ledger_notes.md:3860). On K1119: "the v6.8 versions are WAY better in all cases. The
  others are grossly incorrect and unsmooth". On K1197: "the old one is better". This makes v6.8 the
  approved reference, and c keeps its presets.
- 2026-11-09, K1236 (K863_cursive_j3n.md:10-11): "bvw exits should be a little more downward. Word-end
  tails: f seems too long, too upward, and too bumpy; p seems too long and upward. Oqa seem fine."
- **Last approval**, 2026-11-09, K1251: "the variant everywhere" (b, v and w at a word's end and into
  high-entry letters, f, p), i.e. J3NV. This is the ledger's record, not a quote
  (docs/ledger_done.md:3669).
- 2026-12-08 (LEDGER.md:322-328): "I am going to want to continue with cursive work. Maybe we can do that
  now as well."
- **Unanswered: K1297** (LEDGER.md:291). Is iterating done, so J3NV goes to Levi as the template to
  hand-edit (the K928 plan: finish iterating, hand-edit, then the pipeline reads his curves as drawn)? Or
  does he want more look notes first?

## Open problems (the numbers on the sheet)

1. **o's word-end tail notch** (so, photo).
   - [O] Kit `NOTES.md:5524, 5530`: J3m's tail has "a small notch where it parts from the o" and a rough
     FAIL. `NOTES_k863n.md:89, 94`: J3n keeps it.
   - [O] Detail 1 (x4.2): J3NV's tail leaves the o's top just under the x-height line, dips, then rises
     right. v6.8 has no o tail.
   - [O] Levi said "Oqa seem fine", so this is a check failure, not his note. [I] It may not show at game size.
2. **c keeps v6.8's presets** (cocoa: co).
   - [O] This was Levi's K1197 call. Detail 2: the blue join is the same in v6.8 and J3NV.
   - [I] Not a defect. It is open only because K1112's one rule (LEDGER.md:836) leaves c out.
3. **b, v and w left v6.8's presets** (brew: br, w's tail).
   - [O] K1112 kept their presets "until K863 J3m reshapes their exits", and J3m did. Of the brief's
     c, b, v, w, m, u, only c, m and u still use presets.
   - [O] Detail 3, br: v6.8's b turns down through a small hook into a U into r. J3NV's leaves the cusp
     with no hook into a deeper U (lowest point 72.8 u, `NOTES_k863n.md:39`).
   - [O] Detail 3, w at a word's end: v6.8 ends in a short down curl. J3NV ends in a tail that dips,
     then swoops up right.
4. **b, v and w dip deeper into a high-entry letter** (bow, awn, bun).
   - [O] J3N drops 18.3 u (J3M 14.4, v6.8 22.8; `NOTES_k863n.md:35-37`). `climb.txt` measures J3N only,
     not J3NV (`:93`).
   - [O] Details 4:
     - bo: v6.8 runs nearly level along the x-height; J3NV hangs well below it in a hammock.
     - wn: v6.8's slight wave becomes a deeper wave.
     - bu: v6.8's near-flat sag becomes a slightly deeper flat hammock.
   - [I] Levi picked J3NV from crops that showed this (K1251, `v2_b_high_1`).
5. **m and u keep v6.8's presets** (mum: mu, um).
   - [O] Run P's ports failed its gate on every pair (LEDGER.md:836-839, 27d103d1). Details 5: v6.8 and
     J3NV are identical.
   - [I] g j k l p q r s t x y z keep presets only because they are not ported yet, not by decision.
6. **f's word-end tail is still a spur** (of, leaf).
   - [O] It runs down beside the stem to the baseline, then turns up to 25 deg, kmax 0.049/u
     (`NOTES_k863n.md:41-44`). It was viewed only at the 9.2 u pen, where its sides fuse (`NOTES.md:5531`).
   - [O] Details 6: v6.8's f ends in a short arrow-like return off the stem, with no tail. J3NV's tail
     fuses with the stem down to the baseline, then turns right and up.
7. **p's word-end tail runs a sliver under the bowl** (up, keep).
   - [O] In J3NV it runs 9.2-18 u from the bowl for 24.8 u (J3N 14.8, J3M 45.2). It leaves the bowl
     nearly tangent, so the sliver is structural (`NOTES_k863n.md:45-47, 87-88`).
   - [O] Details 7: v6.8 ends in a short flat cusped stroke on the baseline. J3NV's tail hugs the bowl,
     then rises right.
8. **The six per-pair pins: og, oe, fo, fv, fr, fs** (fog: fo, og; foe: oe).
   - [O] K1112's 22G pins (docs/ledger_notes.md:3930). Details 8: the solved ports, identical in both builds.
   - [I] A residual of the one-rule goal, not a visible fault.

## The next fix stage

- [O] It waits on K1297.
- If iterating is done: export J3NV in `cursive_template.svg`'s format (as `out34` did for v6.8) for Levi
  to hand-edit. K944 then reads his curves as drawn (docs/ledger_done.md:2565).
- If not: Levi names numbers on the sheet. [I] The kit's open looks are:
  - #1, a gentler o exit (J3l's near-tangent exit failed on wobble, `NOTES.md:5530`);
  - #4, the depth of the high joins (run `climb.txt` on J3NV first).
  - #2, #5 and #8 are K1112's one-rule work, not look fixes.

## How cursive reaches the screen today, and a gpu-field port

- [O] All in-game text is Hershey Script Simplex: the title, `txt` and the cartouche.
  - src/core/text_graph.ts:3-5 builds it as plain graph strands.
  - Where: scene_graph.ts:80-81 (txt), 183-187 (attachTitle), 222 (attachCartouche).
  - So every renderer, gf included, draws text as threads.
- [O] The K863 alphabet never reached src/. K1249 (LEDGER.md:2840): "None of the 152 cursive commits since
  10-25 touches src/".
- [O] **The brief's premise does not hold.** `src/render/label/` is K868's label ink: `lbi`/`lbp`,
  default off (url_state.ts:1403-1404, 2006-2007), with its slot at frame_loop.ts:239-240. Grep finds no
  cursive, Hershey or glyph code in it.
- [O] K1745_plan.md:60 lists label ink as deleted. K1746 (LEDGER.md:2958) reverses that: it is ported to gf.
- [O] #glyphs2's tapered roots (Strand.taper) are read only by ribbon_renderer.ts:235-246. gf's only
  `taper` is K1604's depth-gate flag (gpu_field/gf_inherit.ts:19).
- What a gf port needs [I]:
  1. K1249's glyph source in src/: J3NV's bodies and join rule as data, Hershey for missing characters,
     and the kit's checks as tests.
  2. The glyphs built as strands through text_graph, so gf draws them as it draws Hershey now.
  3. Strand.taper in gf, if roots must taper. Otherwise the #glyphs2 look goes with K1745.
  4. A Playwrite US Trad (OFL 1.1) credit in notices/credits.ts. Today it credits only Hershey (:14, :20).
  5. A look at the game's thread width against the 9.2 u pen (#6's fused spur).
