# K1773 s3: rest3.mjs's shots, pairwise per link. Every pair of loads (same build: the floor; m against w: the
# port), with the physics hashes, the K1718 view gate (no pixel numbers across two views) and the px that differ at
# all and by more than 24 levels, in the thread area (x < 0.78 of the frame, K1544 analyze.py) and the whole frame.
#   python compare3.py <outDir>
import itertools, json, sys
from pathlib import Path
import numpy as np
from PIL import Image

out = Path(sys.argv[1])
recs = {}
for p in sorted(out.glob("*.json")):
    if p.name == "pairs.json":
        continue
    r = json.loads(p.read_text())
    recs[p.stem] = r
rows = []
for link in sorted({r["link"] for r in recs.values()}):
    names = sorted(n for n, r in recs.items() if r["link"] == link)
    for a, b in itertools.combinations(names, 2):
        ra, rb = recs[a], recs[b]
        kind = "floor" if ra["tag"] == rb["tag"] else f"{ra['tag']}-{rb['tag']}"
        va, vb = ra.get("view") or {}, rb.get("view") or {}
        same_view = all(isinstance(va.get(q), (int, float)) and va.get(q) == vb.get(q) for q in ("x", "y", "s"))
        row = {"link": link, "a": a, "b": b, "kind": kind, "hashA": ra["hash"], "hashB": rb["hash"], "hashEq": ra["hash"] == rb["hash"],
               "simA": ra["simTime"], "simB": rb["simTime"], "view": same_view}
        if same_view:
            ia = np.asarray(Image.open(out / f"{a}.png").convert("RGB"), dtype=np.int16)
            ib = np.asarray(Image.open(out / f"{b}.png").convert("RGB"), dtype=np.int16)
            d = np.abs(ia - ib).max(axis=2)
            tx = int(0.78 * d.shape[1])
            row.update(thread0=int((d[:, :tx] > 0).sum()), thread24=int((d[:, :tx] > 24).sum()),
                       all0=int((d > 0).sum()), all24=int((d > 24).sum()), maxd=int(d.max()))
            txt = f"thread px>0 {row['thread0']} px>24 {row['thread24']} | frame px>0 {row['all0']} px>24 {row['all24']} max {row['maxd']}"
        else:
            txt = "REFUSED: __knotView() x/y/s not bit-equal (K1718 view gate) " + ", ".join(
                f"{q} {va.get(q)!r} vs {vb.get(q)!r}" for q in ("x", "y", "s") if va.get(q) != vb.get(q))
        rows.append(row)
        print(f"{link} {kind:5} {a} vs {b}: hash {'=' if row['hashEq'] else '!='} ({ra['hash']} {rb['hash']}) {txt}")
(out / "pairs.json").write_text(json.dumps(rows, indent=1))
