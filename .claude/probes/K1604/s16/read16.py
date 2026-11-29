# K1604 s16: one-line readings (looked at on other16b_1..5, flipb_1, flipb2_1, touch16b_1) into the places files
import json
G = 'gradual fade where master cuts the stub end in a step; both borders of both threads kept'
R = {
 (1632, 600): 'master steps the under stub off mid-thread; stage 16 fades it gradually beside the over thread; borders kept',
 (1613, 1541): 'master cuts the lower stub end abruptly; stage 16 fades it gradually; borders kept',
 (2182, 297): 'two stub ends: master steps both, stage 16 fades both gradually; borders kept',
 (1156, 296): 'master ends the stub blunt with a notch; stage 16 tapers it to grey; borders kept',
 (1754, 478): G, (863, 676): G, (1008, 1055): 'stub end starts its fade a little earlier; borders kept',
 (2286, 1094): 'both stub ends (right and top left) fade gradually instead of stepping; borders kept',
 (1654, 1143): G, (1382, 1273): G, (1240, 1326): G, (1843, 1424): G, (1577, 1428): G,
 (1473, 170): 'the V arm\'s stub fades gradually into the corner; master had a dark break there; borders kept',
 (1028, 374): 'the hook\'s inner end fades gradually; master\'s ragged stub with a stray dark blob is gone; borders kept',
 (1600, 438): 'the stub fades gradually; master\'s speckled stub and dark notch at the crossing are gone; borders kept',
 (1091, 549): G, (2010, 642): G, (1418, 725): G,
 (897, 748): 'both ends of the loop\'s inner stub fade gradually; borders kept',
 (1294, 834): 'the left thread\'s fade starts lower and runs longer before the crossing; both threads keep both borders',
 (1449, 987): 'the stub fades gradually over the thread; the dark speck there is in master too (not stage 16\'s)',
 (2125, 976): G, (2121, 1147): G,
 (915, 1407): 'master square-cuts the stub then trails a faint tail; stage 16 fades it from higher up',
 (1560, 1522): 'the under stub fades in gradually from the crossing instead of starting after a paper gap; borders kept',
 (1421, 1591): 'the stub\'s fade runs longer along the upper thread; borders kept',
}
p = json.load(open('out/places16_otherb.json'))
for q in p: q['read'] = R[(q['x'], q['y'])]
json.dump(p, open('out/places16_otherb.json', 'w'), indent=1)
T = json.load(open('out/touch16.json', encoding='utf-8-sig'))
TR = {'a3V': 'variant b returns the V\'s point to master (its x57 arm); the lower stub still starts its fade a little early (x56 arm, 10 px)',
      'a3hook': 'still version 1: the hook\'s top stroke fades to a grey smudge where master draws its dark outline (26 px)',
      'a4_1950': 'back to master exactly (0 px)'}
for q in T:
    for k, v in TR.items():
        if k in q['head']: q['read'] = v
json.dump(T, open('out/touch16b.json', 'w'), indent=1)
F = {(1799, 872): 'version 1 fades the curl\'s top right stroke and the lower arm\'s end; variant b keeps master\'s solid curl',
     (1639, 1273): 'version 1 smudges the left thread\'s right border grey along the near pass; variant b keeps master\'s border',
     (2301, 807): 'version 1 fades the chevron\'s upper arm into the corner; variant b keeps master\'s corner',
     (1338, 1408): 'version 1 greys the lower arc\'s top border under the near stub; variant b keeps master\'s border',
     (2254, 1143): 'version 1 greys the upper thread\'s lower border beside the near pass (10 px); variant b keeps master\'s',
     (940, 1629): 'version 1 fades the small loop\'s right half; variant b keeps master\'s loop outline (12 px)',
     (2289, 1045): '3 px at a stub end; no visible change'}
for fn in ('out/flipb.json', 'out/flipb2.json'):
    L = json.load(open(fn, encoding='utf-8-sig'))
    for q in L: q['read'] = F[(q['x'], q['y'])]
    json.dump(L, open(fn, 'w'), indent=1)
print('ok', len(p), len(T))
