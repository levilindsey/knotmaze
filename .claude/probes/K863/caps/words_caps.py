"""K931 s1: words that start with a joining capital, drawn with the real join (shared by the sheets and the audit).

The lowercase rest of a word comes from the current build (J3NW_a, ports work28 variant M, gen_k863o) assembled
behind a stand-in of the capital's exit class ("Alma" -> "nlma"); the stand-in's letter is dropped, the rest moved
by HarfBuzz's offset between the two words, and the capital's join to the first lowercase letter is the one join
rule (capslib.fair_join, gen_k863o.fit_prm's cost) from the capital's exit frame to that letter's entry frame fR.
The generator's atexit cache write is unregistered: nothing here writes work39/cache_k863o.json.
"""
import atexit
import json
import os
import sys

import numpy as np

T = r"C:\Users\lsl\Repositories\knotmaze\.claude\probes\K863\trace"
WORDS = {"A": "Alma", "C": "Chen", "E": "Elle", "I": "Iris", "J": "Jade", "K": "Kate", "L": "Liam", "M": "Mona",
         "N": "Nora", "Q": "Quin", "R": "Ruby", "U": "Ursa", "X": "Xavi", "Y": "Yuki", "Z": "Zola"}

_G = None


def gen():
    """gen_k863o, loaded once with the build's settings (K926_FINAL_E=shear, no K1009_PINS, cwd = the kit)."""
    global _G
    if _G is None:
        os.environ["K926_FINAL_E"] = "shear"
        os.environ.pop("K1009_PINS", None)
        os.chdir(T)
        for p in (os.path.join(T, "tools"), os.path.join(T, "work38", "dbg"), os.path.join(T, "work27", "dbg"),
                  os.path.join(T, "work39", "dbg")):
            if p not in sys.path:
                sys.path.insert(0, p)
        import gen_k863o as G
        atexit.unregister(G._save)
        B = json.load(open(os.path.join(T, "work39", "cand", "J3NW_a", "bodies.json")))
        P = json.load(open(os.path.join(T, "work39", "cand", "J3NW_a", "join_params.json")))
        ports = G.load_ports(os.path.join(T, "work28", "ports_k990e.json"), "M")
        _G = (G, B, P, ports)
    return _G


def bz_samples(bzs, n=24):
    t = np.linspace(0.0, 1.0, n)[:, None]
    out = []
    for b in bzs:
        b = [np.asarray(p, float) for p in b]
        out.append((1 - t) ** 3 * b[0] + 3 * (1 - t) ** 2 * t * b[1] + 3 * (1 - t) * t ** 2 * b[2] + t ** 3 * b[3])
    return np.vstack(out)


def build(font, X, rec, C):
    """The word for capital X: dict(word, cap (strokes as sample arrays), lower (strokes), joins (sample arrays),
    cap_join (samples, coeffs, frames), polys (the font's shaped word at wght 100), conn_ref (the capital's font
    connector centreline)). All in word fu, the capital's origin at 0."""
    G, B, P, ports = gen()
    word = WORDS[X]
    cls = rec["exit"]["cls"]
    stand = cls + word[1:]
    A = G.assemble(font, B, P, stand, with_ref=True, B_ref=B, ports=ports)
    shW = font.shape(word, C.WGHT)
    shS = font.shape(stand, C.WGHT)
    ch1 = word[1]
    xW = [g["x"] for g in shW if g["name"].split(".")[0] == ch1][0]
    xS = [g["x"] for g in shS if g["name"].split(".")[0] == ch1][0]
    dx = float(xW - xS)
    sh = np.array([dx, 0.0])
    lower = [bz_samples(s) + sh for lt in A["letters"] if lt["i"] != 0 for s in lt["strokes"]]
    joins = [np.asarray(j["gen"]) + sh for j in A["joins"] if j["iL"] != 0]
    tails = [np.asarray(t_["gen"]) + sh for t_ in A["tails"]]
    j0 = [j for j in A["joins"] if j["iL"] == 0][0]
    fR = (np.asarray(j0["fR"][0], float) + sh, np.asarray(j0["fR"][1], float), float(j0["fR"][2]))
    e = rec["exit"]
    fx = (np.asarray(e["P"], float), np.asarray(e["T"], float), float(e["k"]))
    c, prm, cst = C.fair_join(fx, fR)
    cap = [bz_samples(s["bz"]) for s in rec["strokes"]]
    polys = []
    for g in shW:
        polys += [p + np.array([g["x"], g["y"]]) for p in font.polys(g["name"], C.WGHT)]
    return dict(word=word, stand=stand, dx=dx, cap=cap, lower=lower, joins=joins + tails,
                cap_join=dict(P=C.qcurve(c, 240)[0], coeffs=c, fx=fx, fR=fR, prm=prm, cost=cst, max_sc=int(fx[2] < -1e-6) + int(fR[2] < -1e-6)),
                polys=polys, conn_ref=np.asarray(e["conn_ref"], float) if e.get("conn_ref") else None)
