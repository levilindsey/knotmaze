# K1687 s2: step 1's table. Per far corner (notch.mts json): s1's class of its place, vfill (V inside another
# corner's fill), the best fill margin, runA (master's ink run through V, px), V's feet (group, ramp, z/h), theta.
#   python table.py <notch.json> <s1 classes.json> [N=10]
import json, sys, re
rows = json.load(open(sys.argv[1])); cl = json.load(open(sys.argv[2])); N = int(sys.argv[3]) if len(sys.argv) > 3 else 10
def cls(r):
    c = cl.get('%s#%d' % (r['mz'], r['place']))
    return (c or {}).get('class', '-') if r['place'] >= 0 else 'noplace'
def best(r):
    m = [float(x) for x in re.findall(r' m(-?[0-9.]+) s1 o1', r['vf'])]
    return max(m) if m else None
def line(r):
    fa, fb = r['fA'], r['fB']; b = best(r)
    return '%-4s j%-4d k%-4d %-10s vfill %d m %5s runA %5.2f th %5.1f  A g%3d r%.2f z%6.3f  B g%3d r%.2f z%6.3f' % (
        r['mz'], r['j'], r['k'], cls(r)[:10], r['vfill'], '%.2f' % b if b is not None else '-', r['runA'], r['th'],
        fa['g'], fa['ramp'], fa['z'], fb['g'], fb['ramp'], fb['z'])
jag = [r for r in rows if r['mz'] == 'A_5' and r['j'] == 9]
same = [r for r in rows if cls(r).startswith('same') and r not in jag]
side = [r for r in rows if cls(r).startswith('side')]
print('classes seen:', sorted(set(cls(r) for r in rows)))
print('-- the jag'); [print(line(r)) for r in jag]
print('-- vfill 1 (all)'); [print(line(r)) for r in rows if r['vfill'] == 1]
print('-- same kind (first %d)' % N); [print(line(r)) for r in same[:N]]
print('-- side effects (first %d)' % N); [print(line(r)) for r in side[:N]]
print('counts: rows %d, same %d (vfill %d), side %d (vfill %d)' % (len(rows), len(same), sum(r['vfill'] for r in same), len(side), sum(r['vfill'] for r in side)))
