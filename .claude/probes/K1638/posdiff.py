import struct, sys
def load(p):
    b = open(p, "rb").read()
    return struct.unpack(f"<{len(b)//4}f", b)
tw = {"L": 0.34, "D_1": 0.52, "D_2": 0.52, "D_3": 0.52, "D_4": 0.52}
for name in ["L", "D_1", "D_2", "D_3", "D_4"]:
    a = load(f".claude/probes/K1638/base_{name}.bin")
    b = load(f".claude/probes/K1638/fix_{name}.bin")
    assert len(a) == len(b), (name, len(a), len(b))
    mx = 0.0
    for i in range(0, len(a), 2):
        d = ((a[i]-b[i])**2 + (a[i+1]-b[i+1])**2) ** 0.5
        mx = max(mx, d)
    print(f"{name}: max settled-position move {mx:.6f} world = {mx/tw[name]:.6f} w (bar 0.05 w)")
