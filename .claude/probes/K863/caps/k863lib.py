"""Shared code for the K863 tracer (imported by the tools beside it).

Font units (fu): Playwrite US Trad, UPM 1000, x-height 500. Template units:
x-height 120, so S_TPL = 0.24 template units per fu.
"""
import math
import numpy as np
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from PIL import Image, ImageDraw
from scipy import ndimage
from skimage.morphology import skeletonize, remove_small_holes

S_TPL = 0.24
LETTERS = "abcdefghijklmnopqrstuvwxyz"


class Font:
    def __init__(self, path):
        self.path = path
        self.tt = TTFont(path)
        self.order = self.tt.getGlyphOrder()
        self._gs = {}
        self.face = hb.Face(hb.Blob.from_file_path(path))
        self.hb = hb.Font(self.face)

    def gs(self, wght):
        if wght not in self._gs:
            self._gs[wght] = self.tt.getGlyphSet(location={"wght": wght})
        return self._gs[wght]

    def shape(self, text, wght):
        self.hb.set_variations({"wght": wght})
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(self.hb, buf, {})
        out, x = [], 0
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            out.append(dict(name=self.order[info.codepoint], cluster=info.cluster,
                            x=x + pos.x_offset, y=pos.y_offset, adv=pos.x_advance))
            x += pos.x_advance
        return out

    def polys(self, name, wght, step=3.0):
        """Glyph outline as a list of closed polygons (numpy (N,2), fu)."""
        rec = DecomposingRecordingPen(self.gs(wght))
        self.gs(wght)[name].draw(rec)
        return flatten_ops(rec.value, step)


def _nseg(pts, step):
    L = sum(np.linalg.norm(pts[i + 1] - pts[i]) for i in range(len(pts) - 1))
    return max(2, int(math.ceil(L / step)))


def flatten_ops(value, step=3.0):
    polys, cur = [], []
    for op, args in value:
        if op == "moveTo":
            cur = [np.array(args[0], float)]
        elif op == "lineTo":
            cur.append(np.array(args[0], float))
        elif op == "qCurveTo":
            offs = [np.array(a, float) for a in args[:-1]]
            end = np.array(args[-1], float) if args[-1] is not None else None
            if end is None:  # closed all-off-curve contour
                end = (offs[-1] + offs[0]) / 2
                cur = [end]
            p0 = cur[-1]
            for i, c in enumerate(offs):
                p2 = (c + offs[i + 1]) / 2 if i + 1 < len(offs) else end
                n = _nseg([p0, c, p2], step)
                t = np.linspace(0, 1, n + 1)[1:, None]
                cur.extend((1 - t) ** 2 * p0 + 2 * (1 - t) * t * c + t ** 2 * p2)
                p0 = p2
        elif op == "curveTo":
            p0 = cur[-1]
            c1, c2, p3 = (np.array(a, float) for a in args)
            n = _nseg([p0, c1, c2, p3], step)
            t = np.linspace(0, 1, n + 1)[1:, None]
            cur.extend((1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * c1 + 3 * (1 - t) * t ** 2 * c2 + t ** 3 * p3)
        elif op in ("closePath", "endPath"):
            if cur:
                p = np.array(cur)
                if len(p) > 1 and np.allclose(p[0], p[-1]):
                    p = p[:-1]
                polys.append(p)
            cur = []
    return polys


def signed_area(p):
    x, y = p[:, 0], p[:, 1]
    return 0.5 * float(np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y))


class Raster:
    """Nonzero-winding raster of several glyphs (each a list of polygons, already offset)."""

    def __init__(self, glyph_polys, S=2.0, pad=24, bbox=None):
        allp = np.concatenate([p for g in glyph_polys for p in g]) if bbox is None else None
        if bbox is None:
            bbox = (allp[:, 0].min(), allp[:, 1].min(), allp[:, 0].max(), allp[:, 1].max())
        self.xmin, self.ymin, self.xmax, self.ymax = bbox
        self.S, self.pad = S, pad
        self.W = int(math.ceil((self.xmax - self.xmin) * S)) + 2 * pad
        self.H = int(math.ceil((self.ymax - self.ymin) * S)) + 2 * pad
        self.ink = np.zeros((self.H, self.W), bool)
        for g in glyph_polys:
            self.ink |= self.fill(g)

    def fill(self, polys):
        """True nonzero winding over all the glyph's contours (a scanline sum of signed edge crossings; PIL's
        polygon fill is even-odd within one contour, which punched a hole where a stroke crosses itself)."""
        wind = np.zeros((self.H, self.W + 1), np.int32)
        for p in polys:
            q = self.to_px(p)
            a, b = q, np.roll(q, -1, axis=0)
            for (x0, y0), (x1, y1) in zip(a, b):
                if y0 == y1:
                    continue
                lo, hi = (y0, y1) if y0 < y1 else (y1, y0)
                r0, r1 = int(math.ceil(lo - 0.5)), int(math.ceil(hi - 0.5))
                if r1 <= r0:
                    continue
                rows = np.arange(max(r0, 0), min(r1, self.H))
                if len(rows) == 0:
                    continue
                yc = rows + 0.5
                xs = x0 + (yc - y0) * (x1 - x0) / (y1 - y0)
                cols = np.clip(np.ceil(xs - 0.5).astype(int), 0, self.W)
                np.add.at(wind, (rows, cols), 1 if y1 > y0 else -1)
        return np.cumsum(wind, axis=1)[:, :self.W] != 0
    def to_px(self, xy):
        xy = np.asarray(xy, float)
        return np.stack([(xy[..., 0] - self.xmin) * self.S + self.pad,
                         (self.ymax - xy[..., 1]) * self.S + self.pad], -1)

    def to_fu(self, pxy):
        pxy = np.asarray(pxy, float)
        return np.stack([(pxy[..., 0] - self.pad) / self.S + self.xmin,
                         self.ymax - (pxy[..., 1] - self.pad) / self.S], -1)


K8 = np.ones((3, 3), int)
K8[1, 1] = 0
NB = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def build_graph(sk):
    """Skeleton (bool) -> nodes, edges. Pixel coords are (row, col)."""
    nb = ndimage.convolve(sk.astype(np.uint8), K8, mode="constant") * sk
    jpx = sk & (nb >= 3)
    jlab, nj = ndimage.label(jpx, structure=np.ones((3, 3)))
    epx = sk & ~jpx
    elab, ne = ndimage.label(epx, structure=np.ones((3, 3)))
    nodes = []  # dict(kind, rc)
    jnode = {}
    for j in range(1, nj + 1):
        rr, cc = np.nonzero(jlab == j)
        jnode[j] = len(nodes)
        nodes.append(dict(kind="junction", rc=(rr.mean(), cc.mean())))
    edges = []
    objs = ndimage.find_objects(elab)
    H, W = sk.shape
    for e in range(1, ne + 1):
        sl = objs[e - 1]
        sub = elab[sl] == e
        rr, cc = np.nonzero(sub)
        rr = rr + sl[0].start
        cc = cc + sl[1].start
        pix = set(zip(rr.tolist(), cc.tolist()))

        def nbrs(p):
            return [(p[0] + dr, p[1] + dc) for dr, dc in NB if (p[0] + dr, p[1] + dc) in pix]

        ends = [p for p in pix if len(nbrs(p)) <= 1]
        if not ends:  # closed loop without junctions
            start = min(pix)
            loop = True
        else:
            start = min(ends)
            loop = False
        order = [start]
        seen = {start}
        while True:
            nx = [q for q in nbrs(order[-1]) if q not in seen]
            if not nx:
                break
            order.append(nx[0])
            seen.add(nx[0])

        def touch_j(p):
            for dr, dc in NB:
                r, c = p[0] + dr, p[1] + dc
                if 0 <= r < H and 0 <= c < W and jlab[r, c]:
                    return jlab[r, c]
            return 0

        def end_node(p):
            j = touch_j(p)
            if j:
                return jnode[j]
            nodes.append(dict(kind="end", rc=p))
            return len(nodes) - 1

        if loop:
            j = touch_j(order[0])
            a = jnode[j] if j else None
            if a is None:
                nodes.append(dict(kind="loop", rc=order[0]))
                a = len(nodes) - 1
            b = a
        else:
            a = end_node(order[0])
            if len(order) == 1:
                # single pixel: could touch two junctions or be an end
                js = set()
                for dr, dc in NB:
                    r, c = order[0][0] + dr, order[0][1] + dc
                    if 0 <= r < H and 0 <= c < W and jlab[r, c]:
                        js.add(jlab[r, c])
                js = sorted(js)
                if len(js) >= 2:
                    a, b = jnode[js[0]], jnode[js[1]]
                elif len(js) == 1:
                    b = end_node(order[0]) if nodes[a]["kind"] == "junction" else jnode[js[0]]
                else:
                    b = a
            else:
                b = end_node(order[-1])
        pts = [nodes[a]["rc"]] + [tuple(map(float, p)) for p in order] + [nodes[b]["rc"]]
        edges.append(dict(a=a, b=b, rc=np.array(pts, float), npx=len(order)))
    # junction-junction adjacency with no edge pixels between is impossible (clusters merge)
    for n in nodes:
        n["deg"] = 0
    for e in edges:
        nodes[e["a"]]["deg"] += 1
        nodes[e["b"]]["deg"] += 1
    return nodes, edges


def prune(sk, min_spur_px):
    sk = sk.copy()
    for _ in range(8):
        nodes, edges = build_graph(sk)
        changed = False
        for e in edges:
            ka, kb = nodes[e["a"]], nodes[e["b"]]
            spur = ((ka["kind"] == "end" and kb["kind"] == "junction" and kb["deg"] >= 3) or
                    (kb["kind"] == "end" and ka["kind"] == "junction" and ka["deg"] >= 3))
            if spur and e["npx"] < min_spur_px:
                for r, c in e["rc"][1:-1]:
                    sk[int(r), int(c)] = False
                # remove the end pixel too
                changed = True
        if not changed:
            break
    return sk


def skeleton(ink, min_spur_px=10, hole_px=400):
    ink = remove_small_holes(ink, area_threshold=hole_px)
    sk = skeletonize(ink)
    sk = prune(sk, min_spur_px)
    # re-thin after pruning (removal can leave 2-px-thick corners)
    sk = skeletonize(sk)
    return sk


def arclen(p):
    d = np.linalg.norm(np.diff(p, axis=0), axis=1)
    return np.concatenate([[0], np.cumsum(d)])


def resample(p, step):
    s = arclen(p)
    if s[-1] < 1e-9:
        return p[:1].copy()
    n = max(2, int(math.ceil(s[-1] / step)) + 1)
    t = np.linspace(0, s[-1], n)
    return np.stack([np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])], -1)
