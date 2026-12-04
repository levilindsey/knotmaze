# K1687 s1: out/classes.json from the sheet viewing of c635657aa (s00-s30, every row viewed).
import json, os
S, X, N = 'same kind', 'side effect', 'noise'
STEP = 'the inner border rounds; the outer tip meets at a point with a step or nub where master had a rounded or bevelled outer corner'
ROUND = 'a square, notched or V corner now rounds'
side = {
 'A_5': {7: 'square cap becomes a point', 8: 'sharper outer spike', 9: 'flat cap becomes a point', 11: STEP, 12: STEP, 15: STEP, 16: STEP,
         18: 'inner end sharper (uncertain)', 19: STEP, 20: STEP, 22: STEP, 23: STEP, 24: STEP},
 'A_3': {3: 'rounded outer corner becomes a point with a step', 9: STEP, 12: 'nub at the outer corner', 13: 'pointed top becomes a stepped square', 14: STEP},
 'A_4': {0: 'square loop end becomes a long tapered point', 5: STEP, 11: 'small nub at the outer bottom', 12: 'step at the loop top', 13: 'stub sticks out at the outer corner', 18: STEP},
 'A_6': {2: STEP, 5: 'hairline light seam at the inner join', 9: 'nub at the outer corner', 11: STEP},
 'A_7': {12: 'nub at the outer corner', 13: 'nub at the peak', 14: 'stub hooks up at the corner', 15: 'nub at the outer corner', 16: STEP, 17: 'nub at the peak', 19: 'nub at the outer corner', 23: STEP},
 'A_a': {6: 'nub at the outer corner', 8: STEP, 15: STEP, 17: 'stub at the peak', 18: 'small step at the outer tip'},
 'A_c': {2: STEP, 5: STEP, 7: STEP, 8: STEP, 16: 'nub at the outer corner', 18: STEP, 19: 'nub at the peak', 20: 'rounded bevel becomes a sharp point', 22: STEP, 24: 'small step at the outer tip'},
 'A_d': {3: STEP, 7: STEP, 8: 'nub at the outer corner', 10: 'nub at the peak', 11: STEP, 15: STEP, 17: STEP, 18: STEP, 19: 'nub at the peak', 22: 'nub at the outer corner', 24: STEP, 27: 'nub at the outer corner'},
}
count = {'A_5': 28, 'A_3': 20, 'A_4': 23, 'A_6': 13, 'A_7': 27, 'A_a': 21, 'A_c': 25, 'A_d': 28}
C = {}
for m, n in count.items():
    for i in range(n):
        if i in side[m]: C['%s#%d' % (m, i)] = {'class': X, 'note': side[m][i]}
        else: C['%s#%d' % (m, i)] = {'class': S, 'note': ROUND}
C['A_5#17']['note'] = 'THE JAG: the notch at (1197,470) now rounds (j9 r12.3)'
C['A_7#26'] = {'class': N, 'note': '1 px, no corner, nothing visible'}
for k in ('A_4#20', 'A_4#22', 'A_7#24', 'A_7#25', 'A_c#21', 'A_c#23', 'A_3#19'):
    C[k]['note'] = 'tiny change at a V tip, still a V'
json.dump(C, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', 'classes.json'), 'w'), indent=0)
t = {}
for v in C.values(): t[v['class']] = t.get(v['class'], 0) + 1
print(len(C), t)
