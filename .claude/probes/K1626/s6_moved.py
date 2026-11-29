# K1626 s6: which crowded places (s6_census.ts) moved most between two builds, per junction.
#   python .claude/probes/K1626/s6_moved.py <dirA> <dirB> [maze ...] [--top N]
# Per junction, the closest crowded place's distance in widths (no place = 1.0, the crowded line);
# delta = B - A. Prints the top N gains and every junction whose closest place got worse by over
# 0.1 widths, each with its world point (B's place, else A's) for cap6.mjs's EYES ('@name:x:y').
import json, sys
args = [a for a in sys.argv[1:] if not a.startswith('--')]
top = int(sys.argv[sys.argv.index('--top') + 1]) if '--top' in sys.argv else 4
if '--top' in sys.argv: args.remove(str(top))
dA, dB = args[0], args[1]
mazes = args[2:] or ['A_3', 'A_4', 'A_6']
rows = []
for m in mazes:
    A = json.load(open(f'{dA}/{m}.json'))['m0']['places']
    B = json.load(open(f'{dB}/{m}.json'))['m0']['places']
    def best(pl):
        out = {}
        for p in pl:
            if p['j'] not in out or p['dW'] < out[p['j']]['dW']: out[p['j']] = p
        return out
    bA, bB = best(A), best(B)
    for j in set(bA) | set(bB):
        a = bA[j]['dW'] if j in bA else 1.0
        b = bB[j]['dW'] if j in bB else 1.0
        p = bB.get(j) or bA.get(j)
        rows.append((b - a, m, j, a, b, p['x'], p['y'], p['ci'], p['cj']))
rows.sort(key=lambda r: -r[0])
print('top gains:')
for r in rows[:top]:
    print(f"  {r[1]} J{r[2]} {r[3]:.3f} -> {r[4]:.3f} w (+{r[0]:.3f}) at ({r[5]:.2f},{r[6]:.2f}) chains {r[7]}/{r[8]}  EYES @{r[1]}J{r[2]}:{r[5]:.2f}:{r[6]:.2f}")
worse = [r for r in rows if r[0] < -0.1]
print(f'worse by over 0.1 w: {len(worse)}')
for r in sorted(worse, key=lambda r: r[0]):
    print(f"  {r[1]} J{r[2]} {r[3]:.3f} -> {r[4]:.3f} w ({r[0]:.3f}) at ({r[5]:.2f},{r[6]:.2f}) chains {r[7]}/{r[8]}  EYES @{r[1]}J{r[2]}:{r[5]:.2f}:{r[6]:.2f}")
print(f'junctions with a crowded place: A {sum(1 for r in rows if r[3] < 1.0)}, B {sum(1 for r in rows if r[4] < 1.0)}; worse at all: {sum(1 for r in rows if r[0] < 0)}')
