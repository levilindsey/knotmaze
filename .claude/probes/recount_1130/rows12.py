import json,sys
M='out/m0/'
r1=json.load(open('out/i1.json'))[:12]
json.dump([dict(label=f"{r['m']} x{r['x']} px {r['px'][0]},{r['px'][1]}  eye d={r['d']}w loop={r['loop']}  missing {r['miss']}px = {r['missw']}w",img=M+r['m'],x=r['px'][0],y=r['px'][1],read='') for r in r1],open('out/rows1.json','w'))
r2=json.load(open('out/i2.json'))[:12]
json.dump([dict(label=f"{r['m']} {r['j']} arm{r['arm']} x{r['x']} px {r['px'][0]},{r['px'][1]}  crossing at {r['ds_w']}w  ink {r['ink_px']}px cov {r['cov']}",img=M+r['m'],x=(r['px'][0]+r['xpx'][0])/2,y=(r['px'][1]+r['xpx'][1])/2,read='') for r in r2],open('out/rows2.json','w'))
