r"""K863 s40: read the cursive template (out39/cursive_template.svg layout) into cubic chains, and measure a chain's
smoothness. Template units: x-height 120 u (1 template unit = 1 u). No kit code; numpy only.

Pieces per letter X:
  body   - the Letters layer's strokes (letter-X-s1, -s2, ...), pen order
  in     - context-X-in: the generated connector from an n into X (the entry as the template shows it)
  out    - context-X-out: the connector from X to an n
  tail   - context-X-tail-1: X's word-end tail
  fused  - context-X-fused-stretch (a c d g o q)
  frames - joins-X: entry/exit frames (dot + osculating tick)
"""
import math
import re
import xml.etree.ElementTree as ET

import numpy as np

NS = {"s": "http://www.w3.org/2000/svg", "i": "http://www.inkscape.org/namespaces/inkscape",
      "sodipodi": "http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd"}
_TOK = re.compile(r"[MmCcLlZz]|-?\d*\.?\d+(?:[eE][-+]?\d+)?")


def parse_d(d):
    """Absolute/relative M, C, L (Z ignored) -> list of cubics (4x2 arrays). A line becomes a cubic at thirds."""
    toks = _TOK.findall(d)
    i, cmd, cur, start, out = 0, None, np.zeros(2), np.zeros(2), []

    def num():
        nonlocal i
        v = float(toks[i])
        i += 1
        return v
    while i < len(toks):
        t = toks[i]
        if t in "MmCcLlZz":
            cmd = t
            i += 1
            if t in "Zz":
                continue
        if cmd in "Mm":
            p = np.array([num(), num()])
            cur = p + (cur if cmd == "m" else 0)
            start = cur.copy()
            cmd = "L" if cmd == "M" else "l"
        elif cmd in "Cc":
            pts = [np.array([num(), num()]) for _ in range(3)]
            if cmd == "c":
                pts = [cur + q for q in pts]
            out.append(np.array([cur, pts[0], pts[1], pts[2]]))
            cur = pts[2]
        elif cmd in "Ll":
            p = np.array([num(), num()])
            if cmd == "l":
                p = cur + p
            out.append(np.array([cur, cur + (p - cur) / 3, cur + 2 * (p - cur) / 3, p]))
            cur = p
        else:
            raise ValueError(cmd)
    return out


def ev(b, t):
    t = np.asarray(t, float)[:, None]
    mt = 1 - t
    P = mt ** 3 * b[0] + 3 * mt ** 2 * t * b[1] + 3 * mt * t ** 2 * b[2] + t ** 3 * b[3]
    D1 = 3 * mt ** 2 * (b[1] - b[0]) + 6 * mt * t * (b[2] - b[1]) + 3 * t ** 2 * (b[3] - b[2])
    D2 = 6 * mt * (b[2] - 2 * b[1] + b[0]) + 6 * t * (b[3] - 2 * b[2] + b[1])
    return P, D1, D2


def curv(D1, D2):
    sp = np.linalg.norm(D1, axis=1)
    # SVG y points down: flip the sign so a left (counter-clockwise on paper) turn is positive
    return -(D1[:, 0] * D2[:, 1] - D1[:, 1] * D2[:, 0]) / np.maximum(sp, 1e-12) ** 3, sp


def end_tangent(b, at_end):
    """Unit tangent at a cubic's end, robust to a zero-length handle."""
    if at_end:
        for q in (b[3] - b[2], b[3] - b[1], b[3] - b[0]):
            if np.linalg.norm(q) > 1e-9:
                return q / np.linalg.norm(q)
    else:
        for q in (b[1] - b[0], b[2] - b[0], b[3] - b[0]):
            if np.linalg.norm(q) > 1e-9:
                return q / np.linalg.norm(q)
    return np.array([1.0, 0.0])


def end_curv(b, at_end):
    t = np.array([1.0 if at_end else 0.0])
    _, D1, D2 = ev(b, t)
    k, sp = curv(D1, D2)
    return float(k[0]) if sp[0] > 1e-9 else float("nan")


def ang(a, b):
    return math.degrees(math.atan2(a[0] * b[1] - a[1] * b[0], float(a @ b)))


def dense(bzs, n=200):
    """Samples along a chain: points, arc length s (u), curvature k (1/u, + = left turn on paper), cubic index."""
    Ps, ks, idx = [], [], []
    for j, b in enumerate(bzs):
        t = np.linspace(0.0, 1.0, n + 1)
        P, D1, D2 = ev(b, t)
        k, sp = curv(D1, D2)
        k[sp < 1e-9] = np.nan
        if j:
            P, k = P[1:], k[1:]
        Ps.append(P)
        ks.append(k)
        idx.append(np.full(len(P), j))
    P = np.vstack(Ps)
    s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    return P, s, np.concatenate(ks), np.concatenate(idx)


def load(path):
    root = ET.parse(path).getroot()
    lab = "{%s}label" % NS["i"]
    nt = "{%s}nodetypes" % NS["sodipodi"]
    L = {}
    for g in root.iter("{%s}g" % NS["s"]):
        gid = g.get("id", "")
        m = re.fullmatch(r"letter-([a-z])", gid)
        if m:
            X = m.group(1)
            L.setdefault(X, {})["origin"] = (float(g.get("data-origin-x")), float(g.get("data-baseline-y")))
            L[X]["body"] = [(p.get("id"), parse_d(p.get("d")), p.get(nt)) for p in g.findall("s:path", NS)]
    for p in root.iter("{%s}path" % NS["s"]):
        pid = p.get("id", "")
        m = re.fullmatch(r"context-([a-z])-(in|out|tail-1|fused-stretch)", pid)
        if m:
            L.setdefault(m.group(1), {})[m.group(2).replace("-1", "").replace("fused-stretch", "fused")] = parse_d(p.get("d"))
        m = re.fullmatch(r"join-([a-z])-(entry|exit)(?:-(after-[a-z]))?", pid)
        if m:
            L.setdefault(m.group(1), {}).setdefault("frames", {})[m.group(2) + ("-" + m.group(3) if m.group(3) else "")] = \
                parse_d(p.get("d"))
    return L
