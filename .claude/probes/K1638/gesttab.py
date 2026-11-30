import json, sys
for l in open(sys.argv[1], encoding="utf-16", errors="ignore"):
    l = l.strip()
    if not l.startswith("{"):
        continue
    d = json.loads(l)
    print(d["query"], "R", d["R"], "F", d["F"], "slept", d["sleptAfter"], "maxMove", d["maxMove"],
          "riders", d["riders"], "jnSep", d.get("jnSep"), "emergent", d.get("emergent"), "phases", d.get("phases"))
    for r in d.get("riderRows", []):
        print("   RIDER", r["at"], "depth", r["depth"], "J", r["nearJ"], "X", r["nearX"], r["nearP"][:4])
    for m in d.get("movers", [])[:3]:
        print("   mover p", m["p"], f"c{m['chain']}:{m['slot']}", m["move2s"], "J", m["junc"], "X", m["xing"],
              [(pp["x"], pp["side"], pp["dCtrl"], round(pp["lag"], 2), pp.get("jnP"), pp.get("jnN")) for pp in m["nearPasses"][:2]])
