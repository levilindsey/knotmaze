# K1713 s1: marker crops. For each maze, crop a square of half-size H device px around every marker (markers_gf.json of
# the first tag) from each tag's shot, scale x4 (nearest), and lay them out: one row per (marker, look), one column per tag.
#   python crops.py <sheetName> <tag1,tag2,...> <maze1,maze2,...> [H=60] [looks=b2,fill] [dx,dy offset of the crop centre]
# Writes out/sheets/<sheetName>_<maze>.png and prints per crop the px that differ from the first tag's crop.
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
here = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(here, 'out')
name, tags, mazes = sys.argv[1], sys.argv[2].split(','), sys.argv[3].split(',')
H = int(sys.argv[4]) if len(sys.argv) > 4 else 60
looks = sys.argv[5].split(',') if len(sys.argv) > 5 else ['b2', 'fill']
off = [int(v) for v in sys.argv[6].split(',')] if len(sys.argv) > 6 else [0, 0]
S = 4
os.makedirs(os.path.join(O, 'sheets'), exist_ok=True)
for mz in mazes:
    mk = json.load(open(os.path.join(O, tags[0], mz, 'markers_gf.json')))
    rows = []
    for i, m in enumerate(mk):
        cx, cy = int(round(m['x'])) + off[0], int(round(m['y'])) + off[1]
        for lk in looks:
            f = 'gf_b2.png' if lk == 'b2' else 'gf_fill.png'
            cells = []; ref = None; info = []
            for t in tags:
                p = os.path.join(O, t, mz, f)
                if not os.path.exists(p): cells.append(np.full((2 * H * S, 2 * H * S, 3), 255, np.uint8)); info.append(f'{t}:-'); continue
                A = np.asarray(Image.open(p).convert('RGB'))
                y0, x0 = max(0, cy - H), max(0, cx - H)
                C = A[y0:y0 + 2 * H, x0:x0 + 2 * H]
                C = np.pad(C, ((0, 2 * H - C.shape[0]), (0, 2 * H - C.shape[1]), (0, 0)), constant_values=255)
                if ref is None: ref = C.astype(np.int16); info.append(f'{t}'); 
                else: info.append(f'{t}:{int((np.abs(C.astype(np.int16) - ref).max(axis=2) > 0).sum())}px')
                cells.append(np.repeat(np.repeat(C, S, 0), S, 1))
            print(mz, 'exit' if m.get('exit') else 'start', lk, (cx, cy), ' '.join(info))
            row = np.concatenate([np.pad(c, ((0, 0), (0, 6), (0, 0)), constant_values=0) for c in cells], axis=1)
            lab = Image.fromarray(row); dr = ImageDraw.Draw(lab)
            dr.rectangle([0, 0, 520, 22], fill=(255, 255, 255)); dr.text((4, 4), f"{mz} {'finish' if m.get('exit') else 'start'} {lk} ({cx},{cy}) | {' | '.join(info)}", fill=(0, 0, 0))
            rows.append(np.asarray(lab)); rows.append(np.full((6, row.shape[1], 3), [255, 0, 255], np.uint8))
    Image.fromarray(np.concatenate(rows, axis=0)).save(os.path.join(O, 'sheets', f'{name}_{mz}.png'))