# Cursive audit rules (K931 s1, 2026-12-11)

Levi, 2026-12-11: "figure out a robust way for you to audit and fix them yourself, paying attention to the
patterns of feedback for the types of things I've had you iterate on over the last couple months". These
rules are that pattern, written as checks. Each kind lists the feedback it comes from, the **scripted**
checks (measure and bound; `.claude/probes/K863/caps/audit_caps.py` runs them) and the **eye** checks
(what to look at, at x4 over the font). Units: u, the template's (x-height 120 u; 0.24 u per font unit).
Curvature k in 1/u. The rules apply to any letter; the capitals are the first set audited with them.

How they are used (`K863_trace.md` "Judging a look"): **checks reject, never pick.** A clean table never
makes a letter right; a failed check is fixed or listed with its number. Where an approved version exists,
a candidate is judged against it spot by spot; the capitals have none yet, so they are judged against the
font, and Levi's review is the approval.

## 1. Bumps, kinks and jitter

Feedback: "I'm going to want our eventual letter strokes/threads to look smooth and continuous" (10-27);
"a discontinuous bump at the junction point where overstroking starts/stops" (v4); "I still see a
discontinuous crotch curvature" (v5); "letters are, in general, a bit jittery and unsmooth ... a lot of
control points" (v5.1); "I want them to even be smoother than you currently have them" (K928); "Entry
segments ... look discontinuous and bumpy" (12-11); "too bumpy" (f's tail, 11-09); "grossly incorrect and
unsmooth" (K1119).

Scripted:
- **S1 tangent break**: at every node not declared a cusp or corner, the turn between the incoming and
  outgoing tangent is at most 1.0 deg.
- **S2 curvature jump**: at every smooth node, |k- - k+| <= max(0.004, 0.25 x max(|k-|, |k+|)).
- **S3 wiggle**: no curvature sign change that is undone again within 25 u of arc on a stretch where
  |k| stays under 0.02 (a wobble on a near-straight run) and the wobble's sagitta reaches 0.05 u (a
  smaller one is fit noise no one sees). The inflection count per piece is reported; whether the font's
  centreline has as many there is an eye check (the skeleton's own count is too noisy to script).
- **S4 nodes**: a piece of arc length L (between cusps) has at most ceil(L / 70) + 2 nodes. (A per-stroke
  cap of 14 was dropped: a one-stroke capital with three loops is 1000 u long and needs its 16.)
- **S5 short arms**: every control arm is at least 1.5 u long and at least 10 % of its segment's chord
  (short arms make a hidden corner and break under hand edits); no segment shorter than 6 u.

Eye: every node and every place the curvature comb flips, at x4. A bump the checks pass is still a bump.

## 2. Cusps, corners and turnarounds

Feedback: "No. We need to get rid of the U" (stem tops, K939); "They should form an angle ... I'm going to
want to have the thread continue seamlessly around this sharp corner bend" (a's top, v5.8); "The body
stroke should form an abrupt cusp and then slight overstroke" (o's exit, K976); "the f cusp to the exit
segment needs to be fixed" (v5.8); "bulbous crotches" (v5).

Scripted:
- **C1 declared**: every turn over 1 deg is a declared cusp (the path's `nodetypes` say `c`) and sits
  within 1.5 u of a sharp turn of the font's centreline (a cusp the font has, not one the fit made).
  Read as: within 1.5 u of the cusp point of the tracer's route on the skeleton (the route's waypoint
  that the school model marks as a cusp).
- **C2 sharp**: a declared cusp turns at least 120 deg (a reversal or a corner with two tangents), and
  the 4 u of path on each side of it have no radius under 1.5 u (a point, not a small U or loop).
- **C3 one side**: after a cusp the two passes do not cross each other within 15 u of it. A retrace
  (the passes coincide: median gap under 0.5 u) crosses only by rounding and is judged by P3 instead.

Eye: each cusp at x4: a point where the font has a point, no blob, no hook.

## 3. Entries and exits

Feedback: "It seems like having the exit segment rise too far isn't helpful?" (10-27); "The entry segment
to h doesn't match the curvature of the start of h well" and "The entry segment to b has a strange bend"
(v5.8); "The entry segment should NOT cross over the vertical segment--it should instead just come up to
meet it from the one side" and "They should join at a matching tangent angle" (t and p, v5.8); "making
entry and exit segments continuous with the rest of the letter's strokes seems like something we've been
struggling with" (o, 10-28); "words starting with a, q, and d have initial entry segments coming in from
the right to the left" (v5); "less down and more out", "exit somewhat downward and with a swoosh",
"East South East erly ... then do the gradual upward swoop" (b, v, w exits, 11-02 to 11-09). Capitals:
"we should support entering from either an upward or a downward direction, or make the entry direction
somewhat flexible with rules/constraints" (10-27).

Scripted:
- **E1 exit frame**: a joining letter's exit matches its exit class (the lowercase letter whose connector
  the font uses after it: n, c or g): exit height within 2 u of the class's, direction within 8 deg,
  curvature of the same sign.
- **E2 entry frames**: an entry attaches at the first stroke's start and declares, per mode, the
  directions it may arrive from: from below, any heading in the upper half plane (0 to 180 deg); from
  above, any in the lower (-180 to 0 deg). A mode is G2 with the stroke it enters (smooth kind: the
  stroke's first tangent lies in the mode's half plane) or a cusp (cusp kind: the arriving tangent lies in
  the half plane and turns at least 120 deg from the stroke's first tangent, C2's bound). A test lead
  from the left (from below: 70 u left of the letter, on the baseline, rising 30 deg; from above: 70 u
  left, 30 u over the cap height, falling 30 deg) fitted by the join rule has no more inflections than
  its end frames force, runs left to right over its first 80 %, and keeps 9 u between centrelines from
  the letter's strokes (a stroke width and a gap) except within 30 u of where it attaches; inside those
  30 u it still never touches or crosses a stroke (no lead point more than 4 u from the attachment within
  min(1 u, 0.15 x its distance to the attachment) of the letter: "the entry segment should NOT cross
  over the vertical segment", v5.8). A mode no
  frame can satisfy is declared `none` with its reason (`cone`: no allowed heading; `blocked`: every
  candidate lead hits the letter; `unfair`: every clear lead needs more inflections than its frames force
  or turns back right to left) and is not a failure; a capital where NO mode fits fails E2 ("no
  entry fits").
- **E3 join out**: the join from a capital's exit to each lowercase entry (the one join rule, K1112: the
  fairest G2 quintic between the two frames, no per-pair data) has no more inflections than its frames
  force, no dip more than 3 u under the lower of its two ends unless the font's connector dips as far,
  and keeps within 6 u of the font's own connector for that pair: the centreline of the word as the font
  shapes it, read around the join (the capital's isolated connector is the one to 'n', which climbs to the
  x-height where 'l', 'a' or 'h' are joined lower).
  Forced inflections (E2, E3): one when the two ends need opposite turns (an S: the start turns toward the
  chord, the end away from it), plus one at each end whose curvature turns against the turn needed there.
  Counted inflections merge an inner curvature lobe with a sagitta under 0.05 u (S3's bound: a fair
  quintic crossing k = 0 on a straight stretch dips a hair over and back).

Eye: each entry and exit at x4 against the font's connector: arrives from one side, no bend, no doubling
back, the swoop goes where the font's goes.

## 4. Fidelity to the font

Feedback: "Can we not have you start this alphabet by tracing something like this" (10-26: trace a real
model, then Levi edits); "Tails should match the curvature they pass by" (11-05); "follow the curve of the
o to a bit further down" (11-06); the junction-height and stem-top calls (K917, K939), each picked by its
distance to the font.

Scripted:
- **F1 offset**: the largest distance from a traced path to the font's wght-100 stroke centre is at most
  1.0 u (K863_trace.md's bound); the mean is reported. Not read inside junction zones (where the
  skeleton bends toward the other stroke, so the pen goes straight through) or within 1.3 half widths
  + 4 fu of a skeleton end (the skeleton stops short of a round tip; F4 covers ends).
- **F2 coverage**: every ink pixel of the font's glyph lies within its half stroke width + 1.0 u of a
  traced path (no stroke, loop or flourish left out). The half width is the widest of the 12 nearest
  skeleton pixels (a raster spur's tip is not the width); pixels in junction zones, and pixels nearer
  the font's own connector than to the trace (a joiner's ink past its exit cut), are not read. The
  raster is true nonzero winding over all contours (a stroke crossing itself is ink, not a hole).
  An uncovered pixel's half width is also read as its local thickness (the largest disk inside the ink
  that holds it), so a ball terminal wider than its stroke is measured by its own radius.
- **F3 extent**: the traced letter's top, bottom, left and right reach the font centreline's within 1.5 u.
  The centreline's extent is the farthest of (ink edge less its own half width) over every ink pixel (the
  farthest ink can be a wide bulb whose centre sits inside a thinner loop's centreline).
- **F4 free ends**: a stroke that ends free ends within 2 u of the font's stroke tip. An end buried
  under another pass of the trace (within that pass's half-width, as O's start under its closing pass)
  has no visible tip and is exempt.

Eye: the letter over the font in light grey: loops as full, bowls as round, slant the same.

## 5. Joins between letters

Feedback: "they seem very finicky and individually tuned ... Is there not some higher level better
general principles approach" (11-02, the one join rule); "the v6.8 versions are WAY better" (K1119: never
trade an approved join for a rule); "We need that dip" (a/q joins, 11-03).

Scripted: E3 on every capital-to-lowercase pair the sheets draw; the join is computed, never stored per
pair.

Eye: one word per joining capital with three lowercase letters ("Ali", "Bel" ...) at reading size and at
x4: the join reads as the font's.

## 6. Pen order and strokes

Feedback: the template's rules (one open stroked path per pen stroke, pen order = path order, no fills);
"I like the retraced stem, but we also still need the exit segment without a pen lift" (p, 10-27); "After
I hand-edit them, you should probably not change them" (K928).

Scripted:
- **P1 format**: every path open, stroked, unfilled; ids `letter-X-sN` in pen order; layers and ids as
  the template's; Inkscape exports the file without errors.
- **P2 strokes**: the stroke count per letter equals the school model's (the tracer's route table);
  crossbars and separate flourishes come last.
- **P3 retraces**: where a path runs back over itself, the two passes stay within 0.5 u of each other
  along the shared stretch and part tangentially (S1, S2 apply where they part). Read as: after each
  reversal of 150 deg or more, the length over which the passes run 0.5 to 3 u apart (a visible double
  line, "ghost") is at most 15 u.

Eye: the numbered strokes and their arrows on the review sheet against the school model.
