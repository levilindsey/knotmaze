"""K1626 s5: every eye's tips on one maze, two s5_tip.ts outputs side by side.

  python s5_tiptab.py <tipA.json> <tipB.json> [maze=L] [nameA=master] [nameB=s5]

Per eye and per apex (an arm's end of the eye where its paper narrows): the apex's place
(widths from the joint along the eye), the paper's width 0.25 and 0.5 widths from it (w25 / w50)
in A and in B, and B - A at w25. Apexes pair up by arm order. Sorted by A's w25.
"""
import json, sys

A = json.load(open(sys.argv[1])); B = json.load(open(sys.argv[2]))
mz = sys.argv[3] if len(sys.argv) > 3 else 'L'
na = sys.argv[4] if len(sys.argv) > 4 else 'master'
nb = sys.argv[5] if len(sys.argv) > 5 else 's5'
rows = []
for e, ea in A[mz].items():
    eb = B[mz].get(e)
    for k, a in enumerate(ea['arms']):
        if a is None or a.get('w25') is None:
            continue
        b = eb['arms'][k] if eb and k < len(eb['arms']) else None
        rows.append((a['w25'], e, k, a, b))
rows.sort()
print(f"{mz}: {len(A[mz])} eyes; tip = paper width (widths) 0.25 / 0.5 widths from the apex")
print(f"{'eye':12} arm  apex  {na:>11}  {nb:>11}  d(w25)")
for _, e, k, a, b in rows:
    bs = '-' if b is None or b.get('w25') is None else f"{b['w25']:.2f}/{b['w50']:.2f}"
    d = '' if b is None or b.get('w25') is None else f"{b['w25'] - a['w25']:+.2f}"
    print(f"{e:12} {k:3} {a['apex']:5.2f}  {a['w25']:.2f}/{a['w50']:.2f}  {bs:>11}  {d}")
