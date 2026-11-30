import numpy as np, sys
from PIL import Image
for m in 'A_3 A_4 A_5 A_6 A_7 A_8 A_9 A_a A_b A_c A_d'.split():
    a=np.asarray(Image.open(f'out/m0/{m}/gf_b2.png').convert('RGB')).astype(int); b=np.asarray(Image.open(f'out/m1/{m}/gf_b2.png').convert('RGB')).astype(int)
    if a.shape!=b.shape: print(m,'SHAPE',a.shape,b.shape); continue
    d=np.abs(a-b).max(2); print(m,a.shape[:2],'px differing >0:',int((d>0).sum()),'>4:',int((d>4).sum()))
