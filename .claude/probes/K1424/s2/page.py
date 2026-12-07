# K1424 s1 (copied to s2): the review page from an analyze.py run with two gf builds (before, after).
#   python page.py <an_dir>[,<an_dir>...] <pageDir>
# Per junction, worst first (by the after IoU): today | gf before | gf after | mask diff of after, at x4.
import sys, json, os, shutil, html

ans, pd = sys.argv[1].split(','), sys.argv[2]
os.makedirs(pd, exist_ok=True)
rows = []
for an in ans:
    tag = os.path.basename(os.path.normpath(an))
    for r in json.load(open(os.path.join(an, 'rows.json'))):
        r['maze'] = f"{r['maze']} ({tag})"
        r['tag'] = tag
        rows.append(r)
rows.sort(key=lambda r: (r['gf'][-1][1], r['gf'][0][1]))
tot = {}
for r in rows:
    t = tot.setdefault(r['maze'], [0] + [0] * len(r['gf']))
    t[0] += r['today']
    for k, (p, _) in enumerate(r['gf']):
        t[k + 1] += p
out = ['<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
       '<title>K1424 route bands</title><style>:root{--bg:#141414;--fg:#e8e8e8;--mut:#9a9a9a}body{background:var(--bg);color:var(--fg);',
       'font:14px system-ui,sans-serif;margin:16px}img{max-width:100%;image-rendering:pixelated;display:block}',
       '.row{margin:0 0 18px}.cap{color:var(--mut);margin:4px 0}table{border-collapse:collapse}td,th{padding:2px 10px;text-align:right}</style></head><body>',
       '<h1>K1424 s1 (copied to s2): gold route bands at junctions, rp=gf</h1>',
       '<p>Each row, x4: today | gf before (master) | gf after | mask of the after gold vs today (white both, red today only, blue gf only; the',
       ' measured disc is the bright part). Worst first by the after IoU.</p>',
       '<p>Walks: an_a1 = seed 7 (1200x800, disc R 24); an_aL = L (2400x1600); an_aF = A_4 (2400x1600, disc R 48) against',
       ' today in the FILL look (tlk=fill): today&#39;s border look draws A_4&#39;s band broken, so it is no bar there.</p><table><tr><th>walk</th><th>today px</th><th>gf before px</th><th>gf after px</th></tr>']
for mz, t in tot.items():
    out.append('<tr><td>' + html.escape(mz) + '</td>' + ''.join(f'<td>{v}</td>' for v in t) + '</tr>')
out.append('</table><p>(Row sums: overlapping discs count twice. The union totals, analyze.py\'s TOTAL lines:)</p><pre>')
for an in ans:
    lg = os.path.normpath(an) + '.log'
    if os.path.exists(lg):
        out += [html.escape(l.strip()) for l in open(lg, encoding='utf-8', errors='replace') if l.startswith('TOTAL')]
out.append('</pre>')
for r in rows:
    name = r['tag'] + '_' + os.path.basename(r['crop'])
    shutil.copy(r['crop'], os.path.join(pd, name))
    cap = f"{html.escape(r['maze'])} ji{r['ji']}: today {r['today']} px; " + '; '.join(
        f"{lab} {p} px IoU {i:.3f}" for lab, (p, i) in zip(['before', 'after'], r['gf']))
    out.append(f'<div class="row"><div class="cap">{cap}</div><img src="{name}" alt="{html.escape(cap)}"></div>')
out.append('</body></html>')
open(os.path.join(pd, 'index.html'), 'w', encoding='utf-8').write('\n'.join(out))
print(f'page {os.path.join(pd, "index.html")} rows {len(rows)}')
