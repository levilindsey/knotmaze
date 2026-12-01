# K1657 s1: junctions within r px of an image pixel (scene_gf.json): centre (image px), arms (chain, s, dir, kind).
#   python junc_at.py <capDir> <x> <y> [r=60]
import json, os, sys
D, X, Y = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]); R = float(sys.argv[4]) if len(sys.argv) > 4 else 60
S = json.load(open(os.path.join(D, 'scene_gf.json'))); cam = S['camera']; k = cam['pxPerUnit']; dpr = cam['dpr']
tx, ty = cam['worldToCss'][4], cam['worldToCss'][5]
for J in S['junctions']:
    px, py = (J['c'][0] * k + tx) * dpr, (J['c'][1] * k + ty) * dpr
    if (px - X) ** 2 + (py - Y) ** 2 > R * R: continue
    print('%s at (%d,%d) %.0f px:' % (J['id'], px, py, ((px - X) ** 2 + (py - Y) ** 2) ** 0.5),
          '; '.join('c%d s%.2f %+d %s' % (a['chain'], a['s'], a['dir'], a['kind']) for a in J['arms']))
