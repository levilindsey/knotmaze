# K1632 s1: rows for pages.py from diffplace.py outputs. Every changed cluster of >= MIN px, worse-looking ones
# first (more ink removed than added), then by size; a cluster's tile is centred on its pixels.
#   python -I mkrows.py <out_rows.json> <min_px> <maze> <capA> <capB> <dp.json> [<maze> <capA> <capB> <dp.json> ...]
import sys, json
out, mn = sys.argv[1], int(sys.argv[2])
a = sys.argv[3:]
rows = []
for i in range(0, len(a), 4):
    maze, ca, cb, dp = a[i:i + 4]
    for c in json.load(open(dp))["clusters"]:
        if c["n"] < mn: continue
        pl = c["place"] or {}
        rows.append({"label": f"{maze} q{pl.get('q')} on {pl.get('c')} {pl.get('side')}: {c['n']} px, +ink {c['darker']} -ink {c['lighter']}",
                     "a": ca.replace("\\", "/"), "b": cb.replace("\\", "/"), "x": c["cx"], "y": c["cy"], "read": "",
                     "worse": c["lighter"] > c["darker"], "n": c["n"]})
rows.sort(key=lambda r: (not r["worse"], -r["n"]))
json.dump(rows, open(out, "w", encoding="utf-8"), indent=1)
print(f"rows {len(rows)} (worse-looking {sum(r['worse'] for r in rows)}) -> {out}")
for i, r in enumerate(rows): print(i, r["label"], f"({r['x']:.0f},{r['y']:.0f})")
