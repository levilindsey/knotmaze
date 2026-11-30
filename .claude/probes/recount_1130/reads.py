import json
def put(f,fn):
    r=json.load(open(f))
    for i,x in enumerate(r): x['read']=fn(i,x)
    json.dump(r,open(f,'w'))
put('out/rows1.json',lambda i,x:'Border is drawn all round the eye loop except a short pale stretch (shown in label).' if i<2 else 'Border drawn unbroken round the eye; every sample is ink or inside a crossing gap (0 px missing).')
put('out/rows2.json',lambda i,x:'Short arm between junction and crossing: thin border lines along it, one side partly pale (ink px and coverage in label).')
put('out/rows4a.json',lambda i,x:'At this centre both builds show the same two plain borders and a pale tip to the lower left; no square pale end or wedge seen; old and fixed images are pixel-identical here.')
put('out/rows4b.json',lambda i,x:'Two borders run close together beside a junction, one tapering to a thin pointed pale end between them (measure in label).')
