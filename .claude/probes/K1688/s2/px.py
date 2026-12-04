import sys, numpy as np
from PIL import Image
O = sys.argv[1]
for t in ['b', 'vb', 'vc']:
    A = np.asarray(Image.open(f'{O}/{t}/A_4/gf_b2.png').convert('RGB')).astype(int)
    print(t, A.shape)
    for y in range(680, 694):
        print(y, ' '.join('%3d' % A[y, x].mean() for x in range(838, 862)))
