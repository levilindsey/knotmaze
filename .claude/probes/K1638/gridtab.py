import json, sys
rows = [json.loads(l) for l in open(sys.argv[1], encoding="utf-16", errors="ignore") if l.strip().startswith("{")]
never = [r for r in rows if r["sleptAfter"] is None]
print(f"total {len(rows)} never {len(never)}")
pure_rider = [r for r in never if r["maxMove"] < 0.015 and r["riders"] > 0]
motion = [r for r in never if r["maxMove"] >= 0.015]
rider_and_motion = [r for r in never if r["maxMove"] >= 0.015 and r["riders"] > 0]
print(f"pure-rider (maxMove<eps, riders>0): {len(pure_rider)}")
for r in pure_rider: print("  ", r["q"], r["R"], r["F"], r["maxMove"], "riders", r["riders"])
print(f"motion (maxMove>=eps): {len(motion)} (of which also riders>0: {len(rider_and_motion)})")
for r in motion: print("  ", r["q"], r["R"], r["F"], r["maxMove"], "riders", r["riders"])
other = [r for r in never if r["maxMove"] < 0.015 and r["riders"] == 0]
print(f"quiet-but-no-rider: {len(other)}", other)
