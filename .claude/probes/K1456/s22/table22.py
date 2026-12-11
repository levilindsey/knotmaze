# K1456 S22: step22's loads.txt as a table: per link and kind, each load's first picture (the quick tier's when it
# showed, else the full look's), full look ready (the swap, or master's first pass), loader gone, the worker's first
# full set linked and every program linked, then the medians.
#   python table22.py <loads.txt> [cold|warm]
import re, sys, statistics as st
from collections import defaultdict

path = sys.argv[1]; want = sys.argv[2] if len(sys.argv) > 2 else "cold"
num = lambda v: None if v in ("-", None) else float(v)
rows = defaultdict(list)
for ln in open(path, encoding="utf-8-sig"):
    m = re.match(r"(\w+?)_(\w)_r(\d+) (cold|warm) : pass1 (\S+) quick (\S+) full (\S+) \((\S+)\) shown (\S+) \| firstset (\S+) last (\S+) all (\S+)", ln)
    if not m or m.group(4) != want: continue
    link, kind, rnd = m.group(1), m.group(2), int(m.group(3))
    p1, q, full, fset, shown, first, last, al = num(m.group(5)), num(m.group(6)), num(m.group(7)), m.group(8), num(m.group(9)), num(m.group(10)), num(m.group(11)), num(m.group(12))
    pic = q if q is not None else p1
    rows[(link, kind)].append((rnd, pic, full, shown, first, al, q is not None, "CAPPED" in ln, fset))
f = lambda v: "-" if v is None else f"{v:5.2f}"
med = lambda xs: None if not [x for x in xs if x is not None] else st.median([x for x in xs if x is not None])
print(f"{'cell':8} {'n':>2} | {'first pic':>9} {'full look':>9} {'loader':>7} {'1st set':>7} {'all progs':>9} | loads (pic/full/all)")
for (link, kind), rs in sorted(rows.items()):
    rs.sort()
    cols = [med([r[i] for r in rs]) for i in (1, 2, 3, 4, 5)]
    loads = "  ".join(f"r{r[0]} {f(r[1]).strip()}/{f(r[2]).strip()}/{f(r[5]).strip()}{'' if r[6] or kind == 'm' else ' noQ'}{' CAP' if r[7] else ''}" for r in rs)
    print(f"{link + '_' + kind:8} {len(rs):>2} | {f(cols[0]):>9} {f(cols[1]):>9} {f(cols[2]):>7} {f(cols[3]):>7} {f(cols[4]):>9} | {loads}")
