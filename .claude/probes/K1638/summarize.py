import json, sys
for n in sys.argv[1:]:
    try:
        d = json.loads(open(f".claude/probes/K1638/{n}.json", encoding="utf-16").read())
    except Exception as e:
        print(n, "ERR", e); continue
    print(n, d["name"], "slept", d["sleptAt"], "maxMove", d["maxMove"], "riders", d["riders"],
          "static", d["contactsStatic"], "nMov1e4", d.get("nMoving1e4"), "nMov1e3", d.get("nMoving1e3"),
          "jnSep", d.get("jnSep"), "phases", d.get("phases"))
    for m in d.get("movers", [])[:5]:
        print("   p", m["p"], f"c{m['chain']}:{m['slot']}", m["move2s"], "J", m["junc"], "X", m["xing"],
              [(pp["x"], pp["side"], pp["dCtrl"], round(pp["lag"], 2), pp.get("jnP"), pp.get("jnN")) for pp in m["nearPasses"][:2]])
