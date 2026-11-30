import json
O='out/'
old=[dict(label="OLD place A_3 x316 j83 (K1604 s7 row 12): 1a58a47ef (no far-end rule) | 4c2088c96 (with f8699df0d rule)",img=O+'old/A_3',img2=O+'oldfix/A_3',n1='1a58a47ef',n2='4c2088c96',x=1845,y=1540,read=''),
     dict(label="OLD place A_4 x22 j106 (K1604 s7 row 17): 1a58a47ef | 4c2088c96",img=O+'old/A_4',img2=O+'oldfix/A_4',n1='1a58a47ef',n2='4c2088c96',x=2268,y=421,read='')]
json.dump(old,open('out/rows4a.json','w'))
r=json.load(open('out/i4.json')); r.sort(key=lambda q:-q['sliver'])
seen={};top=[]
for q in r:
    if seen.get(q['m'],0)>=1: continue
    seen[q['m']]=1; top.append(q)
    if len(top)==8: break
json.dump([dict(label=f"master {q['m']} x{q['x']} {q['j']} px {q['px'][0]},{q['px'][1]} crossing {q['dj']}w from junction, pale-gap px {q['sliver']}",img=O+'m0/'+q['m'],x=q['px'][0],y=q['px'][1],read='') for q in top],open('out/rows4b.json','w'))
