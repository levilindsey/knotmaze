import json
from collections import Counter
t=json.load(open('out/i3.json')); M='out/m0/'
sm=[r for r in t if r['kind']=='smudge']; real=[r for r in sm if r['px']<100]
print(len(sm),'real',len(real),'hud',len(sm)-len(real)); print(sorted(Counter(r['m'] for r in real).items()))
real.sort(key=lambda r:-r['px'])
json.dump([dict(img=M+r['m'],x=r['x'],y=r['y'],label=f"{r['m']} {r['x']},{r['y']} {r['px']}px {r['dj_w']}w") for r in real],open('out/g_sm.json','w'))
