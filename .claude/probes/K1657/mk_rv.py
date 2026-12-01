# K1657 s2: p_rv.json, the patch that turns stage 1's lkFringe rule back into master's (for a one-build perf A/B:
# the s1 build with and without stage 1's GLSL, gwmsP.mjs)
import json, os
here = os.path.dirname(os.path.abspath(__file__))
S1 = ("if (jU >= 0) { lkWinM(PC(jU), lookQ(jU, p)); if (!lkGF) { int jF = -1; float kF = BIG; for (int j = 0; j < np; j++) {"
      " if (j != jU && pd[j] < uH + 0.12 && pkey[j] < kF) { lkWinM(PC(j), lookQ(j, p)); if (lkGF) { kF = pkey[j]; jF = j; } } } jU = jF; kU = kF; } }")
M = "if (jU >= 0) { lkWinM(PC(jU), lookQ(jU, p)); if (!lkGF) jU = -1; }"
json.dump([[S1, M]], open(os.path.join(here, 'p_rv.json'), 'w'), indent=0)
print('p_rv.json')
