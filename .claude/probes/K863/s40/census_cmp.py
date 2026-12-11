r"""K863 s40: two census JSONs (census_s40.py) side by side.
python census_cmp.py <before.json> <after.json> <out.txt>
Prints the totals of both (pieces over the budget, rough FAIL, internal kinks, hooks, comb spikes, seams not G2,
connectors at the floor) and every piece whose shape changed (its length moved > 1e-6 u), with dmax to the font (u),
mean distance (u), wobble, facet, peak |dk/ds| (1/u^2) and rough, before -> after. A piece is keyed by id + word."""
import json
import sys

b, a, out = sys.argv[1:4]
B = {(r["id"], r["word"]): r for r in json.load(open(b))["rows"]}
A = {(r["id"], r["word"]): r for r in json.load(open(a))["rows"]}


def tot(R):
    rs = list(R.values())
    return dict(
        over_budget=sum(r["dist_max_u"] > r["budget"] for r in rs),
        rough_fail=sum(r["rough"] != "ok" for r in rs),
        int_kinks=sum(r["int_kinks"] for r in rs),
        hooks=sum(bool(r["hooks"]) for r in rs),
        spikes=sum(r["spikes"] > 0 for r in rs),
        seams_not_g2=sum(any(s["gap_u"] >= 0.01 or s["ang_deg"] >= 0.05 or abs(s["dk_u"]) >= 0.0005 for s in r["seams"])
                         for r in rs),
        at_floor=sum(bool(r["at_floor"]) for r in rs),
        dmax_sum=round(sum(r["dist_max_u"] for r in rs if r["dist_max_u"] == r["dist_max_u"]), 2),  # nan-safe
        wobble_sum=round(sum(r["wobble"] for r in rs), 4),
    )


L = []
tb, ta = tot(B), tot(A)
L.append(f"census {b} -> {a}: {len(B)} -> {len(A)} pieces")
L.append(f"{'total':14s} {'before':>10s} {'after':>10s}")
for k in tb:
    L.append(f"{k:14s} {tb[k]:>10} {ta[k]:>10}")
L.append("")
L.append("changed pieces (len moved > 1e-6 u): dmax u | mean u | wobble | facet | peak dk/ds | rough, before -> after")
ch = [k for k in B if k in A and abs(B[k]["len_u"] - A[k]["len_u"]) > 1e-6]
seen = {}
for k in sorted(ch, key=lambda k: B[k]["id"].split(":")[-1]):
    p, q = B[k], A[k]
    sig = (p["id"].split(":")[-1], round(p["dist_max_u"], 3), round(q["dist_max_u"], 3))
    seen.setdefault(sig, []).append(k[1])
for (pid, _, _), words in seen.items():
    k = next(k for k in ch if k[1] == words[0] and k[0].split(":")[-1] == pid)
    p, q = B[k], A[k]
    L.append(f"{pid:10s} {','.join(words)[:40]:40s} dmax {p['dist_max_u']:6.2f} -> {q['dist_max_u']:6.2f} | mean "
             f"{p['dist_mean_u']:5.2f} -> {q['dist_mean_u']:5.2f} | wob {p['wobble']:.4f} -> {q['wobble']:.4f} | facet "
             f"{p['facet']:.4f} -> {q['facet']:.4f} | pk {p['peak_dkds_u']:.4f} -> {q['peak_dkds_u']:.4f} | "
             f"{p['rough']} -> {q['rough']}")
L.append(f"{len(ch)} changed rows, {len(seen)} distinct pieces; unchanged {len(B) - len(ch)}")
open(out, "w", encoding="utf-8").write("\n".join(L) + "\n")
print("\n".join(L[:12]))
print(f"... {out}")
