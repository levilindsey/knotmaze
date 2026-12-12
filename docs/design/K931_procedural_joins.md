# K931: procedural joins for the cursive capitals

Levi, 2026-12-11 (brief: `docs/design/K931_s3_brief.md`): drop the lead-in
ink of B H K M N P R V T W U X Y, and compute the capitals' entries and
exits from the letter's own geometry instead of storing them.
**Short answer: yes, and a prototype does it for all 26** (stage 3,
`.claude/probes/K863/caps/procjoin.py`, sheets in `out/s3/`). Pictures:
`docs/design/K931_procedural_joins/`. Colours throughout: font light
grey, body black, cut red dashed, ENTRY blue, EXIT orange, dotted = a
join the rules computed but do not draw.

## 1. What a letter stores

- **Its body**: the traced strokes (stage 2's paths), in drawing order,
  each node marked smooth or cusp, *after* the trim below. The font is
  the bar for the shape, so nothing derives it.
- **The pen width**: one for the script (6 u at the template's scale),
  not per letter. Clearance is measured in pens.
- **One stored fact, two letters**: `LIFT = {G, H}`. Both end low and
  heading right, so the exit rule would join them, and cleanly; the font
  lifts after them anyway. That is a choice, not geometry, so it is
  stored. (F was on this list; the exit rule now finds F's lift itself.)

Nothing else: no entry or exit strokes, no attach points, no per-letter
weights or thresholds. (The lowercase keep what they store today: their
entry and exit frames and their joins between each other.)

## 2. The trim: cut the lead-in

![trim](K931_procedural_joins/trim.png)

Per stroke, walking from its start: find the **main run**, the first
stretch 0.4 cap heights long whose heading stays within 12°, that is a
**stem** (heading down) or a **bar** (level). Everything before it is a
candidate lead-in, cut at the first cusp before the main run or else
where the heading comes within 10° of the main run's. It is cut only if
it **looks like a lead-in**: it starts heading up and to the right, climbs
at least 5 u, is between 8 u and half a cap height long, and swings at
least 45° into the main run.

On all 26 it cuts exactly the 13 Levi named and nothing else: B P R
106 u (to the cusp atop the stem), H K 98 u, M 86 u, N U V W Y 85 u, X 50 u,
and T 67 u on its bar stroke (the hook before the bar). The others have
no lead-in by this test: A C E I J O Q S start in a curve with no stem
or bar near, D F start on their stem, G L Z start up and right with no
stem or bar after.

## 3. The entry rule

![entry](K931_procedural_joins/entry.png)

**From** the previous letter's end: its position, heading and signed
curvature (a lowercase letter's stored exit, or a capital's exit). At a
word's start, from the baseline 70 u left of the letter, rising at 30°
(the lowercase's own word-start frame); whether a word-initial capital
shows that lead-in is a switch.

**To** an attach point on the body, with the body's heading and
curvature there.

**The curve**: one quintic, the same family and fit as the lowercase
joins (the one join rule): it matches position, heading and curvature at
both ends and is the fairest such curve (least change of curvature along
it), its end speeds free. So at the attach the join arrives along the
body's own heading, curving the same way: no corner and no S kink.

**Admissible** when it is clear of all other ink by 1.5 pens (centre to
centre); does not touch or cross the ink near its ends; has no
inflection beyond what its two end frames force; stays inside the line
(at most a pen under the baseline, never over the capitals' top); and
stays **in front of** the letter: away from the attach, none of the
letter's ink lies to its left at its height (a join may not run over,
under or behind the letter to reach its start).

**Cost** among the admissible ones: fairness + bending energy +
curvature jump at the attach + extra length + band excursion (weights in
the appendix). The cost only ranks; admissibility decides.

**Fallbacks**, tried in order, first tier with an admissible candidate
wins:

1. **smooth** at the body's start: G L M N Q S U V X Y Z;
2. **elsewhere**: smooth into another stroke's start, which is then
   drawn first: F (its top wave), T (its bar);
3. **cusp**: arrive at a stroke's start from any direction that turns at
   least 120° into it, with zero curvature (the pen stops and turns):
   B H K P R W at the stem's top, D, I, J, O;
4. **lift**: no entry; the pen lifts and the letter starts bare: A C E,
   whose start can only be reached by going over the letter.

## 4. The exit rule

![exit](K931_procedural_joins/exit.png)

The exit is the **rightmost stroke end that sits at or below the
x-height and heads right** (within 75° of level). Its join continues that
end's heading and curvature (G2) into the next letter's entry, and must
pass the same admissibility test. If no end qualifies, or the join is
not admissible, **the pen lifts**:

- ends heading left or up into the letter: B P S T;
- ends high: D O V W;
- join blocked by its own ink: F (it would cut F's stem);
- stored: G H.

A **retrace** (back along the last stroke, then out) was considered and
not used: the font never does it and it doubles ink on the letter.

## 5. Where the two rules meet

![meet](K931_procedural_joins/meet.png)

**One curve per gap**, from the left body's end to the right body's
attach; no meeting point in between. The **right letter's entry rule
owns it** (it picks the attach, the tier and the curve); the left letter
supplies only its exit frame, and its exit rule decides whether there is
one. Between capitals the sheets draw it half orange, half blue. A
lowercase letter on either side keeps its stored frames: its stored exit
is the "from" of a capital's entry; its stored entry is the "to" of a
capital's exit. After a lift the right letter starts bare.

Against a lowercase letter's own ink, a join is held to the capitals'
bar **or to what that letter's own stored join meets there, whichever is
weaker** (less a quarter pen, 1.5 u, when it is the stored join's: the
capital's join arrives from elsewhere, and 1.5 u is below what reads).
Most lowercase entries sit on their own ink (l h b k e r: the loop or
shoulder crosses the upstroke there; a o d g: the bowl closes there; the
font's connector into u comes within 0.6 pen, into i and o within 0.8),
so no join could meet the 1.5-pen bar into them; the font's own
connector is the bar there. n m k v meet the full bar, so joins into
them are tested fully. Without this, every capital lifted before l a o
u i, where stage 2 joined.

## 6. The lowercase, later (not built)

The same rules could replace the lowercase letters' stored entries and
exits (K863, K1112) if:

- each lowercase body separates from its joins (today the joins are cut
  from the traced path at stored frames, and some pairs have solved
  ports);
- the exit rule gains a second class, the **high exit** at the x-height
  (b o v w), which these rules lift on;
- letters that start at a bowl's top (a c d g q, like capital A C E)
  get an over-the-top entry instead of the capitals' lift;
- what the ports and fins decide per pair becomes a cost term or a
  declared fact, with the ports' gates as the test;
- the clearance test learns where a letter's own ink may touch a join
  (a loop crossing the upstroke, a bowl closing at the attach): today
  the lowercase's stored join supplies that bar (section 5), and with
  no stored joins nothing would.

## 7. What can go wrong

- **The cusp entry rebuilds the lead-in**: B P R H K arrive at the stem's
  top along almost the path the trim cut (blue where the red was). It is
  one pen movement, but the ink Levi called unneeded is back when the
  letter is joined.
- **The smooth entry rebuilds the lead-in arch**: M N U V X Y's entry
  climbs to the stem's top and turns over into it, close to the arch the
  trim cut. Same point as the cusp: joined, those letters arrive from
  above, because that is where their stem starts.
- **Narrow hairpins**: D's cusp turns 169° and runs beside its stem.
- **"In front" does not catch "over"**: O's cusp entry arcs over the
  bowl's top to reach its start; nothing in the test forbids passing
  above the letter, only beside it.
- **Small hooks**: I's cusp arrives at the tip of its base flick at
  1.6 pens, a tight hook just above the bar.
- **Like letters, different tiers**: V is smooth, W (the same first
  stroke) is a cusp: W's smooth arch tops out 6.1 u over the capitals'
  top against a 6 u tolerance, V's 5.6 u. Like F (1.48 against 1.5),
  the tier is a threshold away; a margin between tiers (prefer the
  earlier tier unless it misses by more than a set amount) would make
  like letters agree.
- **A threshold flips a tier**: F's smooth entry misses by 0.02 pen
  (1.48 against 1.5) and F goes to its top wave first; a small body
  edit can switch it. Y before u lifts by 0.02 pen too (0.30 against
  u's bar of 0.32), where stage 2 joined and the dotted join looks
  right: joins into u run beside u's first downstroke, as the font's
  own connector does.
- **Stroke order moves**: "elsewhere" draws T's bar and F's wave first;
  whatever animates the strokes must take the order from the join.
- **Long climbs after a lowercase letter**: c→K (McKay), a→T (LaToya),
  e→B (LeBron) and e→V (DeVos) climb from the baseline to the stem's
  top across the whole gap; e→B runs down and back up beside B's stem.
  One movement each, but the longest joins in the set.
- **Every join depends on both neighbours**: a capital's exit lands on
  each lowercase's stored entry, and the entry's tier depends on where
  the pen comes from (T enters at its bar after n, at its stem's top
  after a), so precompute per pair.
- **Cost**: 5-20 s per entry in Python (dozens of quintic fits). In the
  game it is a table built offline, per pair.

## Appendix: the math

Units: font units, y up, baseline 0; 1 fu = 0.24 u; cap height 243.8 u;
x-height 120 u; pen 6 u.

**Frames.** A frame is (P, T, k): point, unit tangent, signed curvature
k = (x'y'' − y'x'')/|r'|³ of the body's Bézier at its start (entry) or
end (exit).

**Trim** (per stroke, arc length s from the start, heading h(s)):
main run = first window [s₀, s₀ + 0.40·CAP] with max h − min h ≤ 12°,
mean heading in [−150°, −30°] (stem) or within 20° of level (bar). Cut
s_c = first cusp before s₀, else first s with |h(s) − h_main| ≤ 10°.
Cut iff |h(0) − 50°| ≤ 50°, s_c ≥ 8 u, rise = max y(s≤s_c) − y(0) ≥ 5 u,
s_c ≤ 0.5·CAP, swing = max |h(s) − h(0)| (plus the turn at a cusp)
≥ 45°.

**Join curve.** r(t) = Σ cᵢtⁱ, i = 0..5, t ∈ [0, 1], with r, r′ ∥ T and
k fixed at both ends; its four free shape parameters (the end speeds
a₀, a₁ ∈ [0.15, 3] and two second-derivative terms b₀, b₁,
`capslib.fair_join`) minimise ∫(dk/ds)² ds · S³ (S = length), with
penalties for curvature sign changes beyond those the frames force, a
near-stop in speed, and passing within 1.5 pens of the letter.

**Cost.** J = fair + 10·bend + 30·jump + 50·len + 5·band, with
bend = S·∫k² ds, jump = S·|k_join(end) − k_body| (at a cusp: the turn
in radians), len = S/chord − 1, band = excursion in u.

**Admissible.** clear ≥ 1.5 pen, where clear = min distance from the
join's samples to the ink (centrelines), excluding 30 u at each end
where it meets its own letter; no lead crossing inside those 30 u;
n_infl ≤ forced_infl (the end frames' required inflections); band ≤ 6
u; in front: no sample further than 30 u from the attach has the
letter's ink within half a pen of its height and more than a pen to its
left. Against a lowercase neighbour's ink each test is the same, run
first on that letter's stored join (from n, or to n): a test the stored
join fails is waived (cross, in front), and its clearance c < 1.5 pen
becomes the bar at c − 0.25 pen (`procjoin.lower_bar`).

**Tiers.** smooth (stroke 1's start, G2) → elsewhere (other strokes'
starts, G2) → cusp (all strokes' starts, arrival headings every 15°
turning ≥ 120°, k = 0) → lift. Each tier: quick fit of every
candidate, full fit of the best three, first admissible tier wins,
lowest J inside it.

**Exit.** Stroke ends with y ≤ x-height and heading in [−75°, 75°];
the rightmost; its join to the next entry frame must be admissible;
else lift. `LIFT = {G, H}` overrides to lift.

**Word start.** From (x_min − 70 u, 0), heading 30°, k = 0.
