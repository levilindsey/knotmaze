import numpy as np
from PIL import Image
for m in ('A_3','A_4'):
    a=np.asarray(Image.open(f'out/old/{m}/gf_b2.png').convert('RGB')).astype(int); b=np.asarray(Image.open(f'out/oldfix/{m}/gf_b2.png').convert('RGB')).astype(int)
    d=np.abs(a-b).max(2); ys,xs=np.nonzero(d>4); print(m,'old vs oldfix px>4:',len(ys))
    for X,Y in ((1845,1540),(2268,421)):
        s=(abs(xs-X)<60)&(abs(ys-Y)<60); print('  within 60px of',X,Y,':',int(s.sum()))
