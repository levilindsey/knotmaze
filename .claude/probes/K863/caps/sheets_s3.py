"""K931 s3: sheets for the procedural entries and exits (procjoin.py).

Usage: python -I -B sheets_s3.py <font.ttf> <frames.json> <out_dir> [cache.pkl]
  groups_<n>.png   every capital between two lowercase n's ("nXn"): font light grey, the lowercase mid grey (their
                   stored joins), the capital's trimmed body black, the cut lead-in red dashed, the computed entry
                   blue, the computed exit orange (dotted where a stored LIFT fact overrides the rule)
  named_<n>.png    the 13 named letters large: stage 2's body beside the trimmed body with its computed joins
  words_<n>.png    each capital starting a word (stage 2's list, plus words for the non-joiners)
  pairs.png        all-capital pairs and capitals after a lowercase letter
  table.md         per letter: the trim's cut, the entry and exit cases, the cost terms, the clearance
The fits are cached by word in cache.pkl (delete it after changing procjoin.py).
"""
import json
import math
import os
import pickle
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402
import capslib as C  # noqa: E402
import procjoin as PJ  # noqa: E402
import words_caps as WC  # noqa: E402
from sheets_caps import lab_font, nonzero_fill  # noqa: E402

U = PJ.U
FONT_GREY = (222, 222, 222)
LOW = (125, 125, 125)
BODY = (0, 0, 0)
CUT = (225, 40, 40)
ENTRY = (20, 90, 235)
EXIT = (245, 135, 0)
S2C = (0, 0, 0)

START_WORDS = dict(WC.WORDS, B="Bela", D="Dana", F="Fern", G="Gina", H="Hana", O="Omar", P="Pina", S="Sara",
                   T="Tina", V="Vera", W="Wren")
PAIRS = ["NY", "UK", "AM", "KY", "TV", "HR", "XL", "McKay", "DeVos", "LaToya", "LeBron", "JoAnn", "NoWay"]


# ------------------------------------------------------------------ layout

class Ctx:
    def __init__(self, font, frames):
        self.font = font
        self.bodies, _ = PJ.load_bodies(frames)
        self.trim = {}
        for X in C.CAPS:
            st, infos, cuts = PJ.trimmed(self.bodies[X])
            self.trim[X] = dict(strokes=st, infos=infos, cuts=cuts)


def lower_run(ctx, run, lead, trail, x_word):
    G, B, Pp, ports = WC.gen()
    stand = ("n" if lead else "") + run + ("n" if trail else "")
    A = G.assemble(ctx.font, B, Pp, stand, with_ref=True, B_ref=B, ports=ports)
    shS = ctx.font.shape(stand, C.WGHT)
    off = 1 if lead else 0
    g0 = [g for g in shS if g["cluster"] == off and not g["name"].startswith("cnct")][0]
    sh = np.array([float(x_word - g0["x"]), 0.0])
    idx = set(range(off, off + len(run)))
    ci = lambda gi: shS[gi]["cluster"]   # the assembly indexes glyphs; the cluster is the character
    strokes = [WC.bz_samples(s) + sh for lt in A["letters"] if ci(lt["i"]) in idx for s in lt["strokes"]]
    joins = [np.asarray(j["gen"], float) + sh for j in A["joins"] if ci(j["iL"]) in idx and ci(j["iL"]) + 1 in idx]
    tails = [np.asarray(t_["gen"], float) + sh for t_ in A["tails"]] if not trail else []

    def fr(f):
        return (np.asarray(f[0], float) + sh, np.asarray(f[1], float), float(f[2]))
    fR = fL = barR = barL = None
    ink = np.vstack(strokes)
    if lead:   # the run's stored entry (from a plain n): its frame, and the bar its own join meets (PJ.lower_bar)
        jR = [j for j in A["joins"] if ci(j["iL"]) == off - 1][0]
        fR = fr(jR["fR"])
        barR = PJ.lower_bar(np.asarray(jR["gen"], float) + sh, ink, "end")
    if trail:
        jL = [j for j in A["joins"] if ci(j["iL"]) == off + len(run) - 1][0]
        fL = fr(jL["fL"])
        barL = PJ.lower_bar(np.asarray(jL["gen"], float) + sh, ink, "start")
    return dict(kind="low", text=run, strokes=strokes, joins=joins + tails, fR=fR, fL=fL, barR=barR, barL=barL,
                ink=ink)


def strip(q):
    """A join record without its heavy fields, for the cache and the table."""
    if q is None:
        return None
    keep = ("tier", "stroke", "arrive", "fair", "bend", "jump", "clear", "cross", "len", "band", "extra_infl", "J", "ok",
            "tried", "miss", "case")
    out = {k: q[k] for k in keep if k in q}
    if q.get("P") is not None:
        out["P"] = np.asarray(q["P"], float)
    return out


def layout(ctx, word):
    font = ctx.font
    shA = font.shape(word, C.WGHT)
    polys = []
    for g in shA:   # the font as it renders, its own connector glyphs included
        polys += [p + np.array([g["x"], g["y"]]) for p in font.polys(g["name"], C.WGHT)]
    sh = [[g for g in shA if g["cluster"] == i and not g["name"].startswith("cnct")][0] for i in range(len(word))]
    items = []
    i = 0
    while i < len(word):
        if word[i].isupper():
            X = word[i]
            d = np.array([float(sh[i]["x"]), float(sh[i]["y"])])
            tr = ctx.trim[X]
            st = PJ.shift_strokes(tr["strokes"], d)
            cuts = [None if c is None else [[np.asarray(p, float) + d for p in b] for b in c] for c in tr["cuts"]]
            items.append(dict(kind="cap", X=X, strokes=st, cuts=cuts, ink=PJ.ink(st), glyph=sh[i]["name"]))
            i += 1
        else:
            j = i
            while j < len(word) and not word[j].isupper():
                j += 1
            items.append(lower_run(ctx, word[i:j], i > 0, j < len(word), sh[i]["x"]))
            i = j
    links = []
    for a, b in zip(items[:-1], items[1:]):
        L = dict(left=a.get("X") or a["text"][-1], right=b.get("X") or b["text"][0])
        if a["kind"] == "cap":
            ex = PJ.exit_end(a["strokes"], a["X"], nxt=(b["fR"], b["ink"], b["barR"]) if b["kind"] == "low" else None)
            L["exit"] = dict(case=ex["case"], why=ex["why"], declared=ex["declared"], stroke=ex["stroke"])
            fx = ex["frame"] if ex["case"] == "join" else ex.get("rule_frame")
            if ex.get("join") is not None:   # the rule's exit, blocked: drawn dotted
                q = ex["join"]
                q["tier"] = "exit"
                L["join"] = strip(q)
                L["dotted"] = True
            elif fx is not None:
                if b["kind"] == "low":
                    q = PJ.exit_join(fx, b["fR"], [(a["ink"], "start"), (b["ink"], "end", b["barR"])])
                    q["tier"] = "exit"
                else:
                    q = PJ.entry(b["strokes"], fx, left_ink=a["ink"])
                L["join"] = strip(q)
                L["dotted"] = ex["case"] != "join"
        else:
            q = PJ.entry(b["strokes"], a["fL"], left_ink=a["ink"], left_bar=a["barL"])
            L["join"] = strip(q)
            L["dotted"] = False
        links.append(L)
    for it in items:
        it.pop("ink", None)
    return dict(word=word, polys=polys, items=items, links=links)


# ------------------------------------------------------------------ drawing

def bounds(lay):
    pts = [np.vstack(lay["polys"])]
    for it in lay["items"]:
        if it["kind"] == "cap":
            pts += [PJ.ink(it["strokes"], 8)]
        else:
            pts += it["strokes"]
    for L in lay["links"]:
        if L.get("join") and L["join"].get("P") is not None:
            pts.append(L["join"]["P"])
    a = np.vstack(pts)
    return a.min(0), a.max(0)


def dashed(dr, pts, col, w, on=10, off=7):
    acc, draw = 0.0, True
    for p, q in zip(pts[:-1], pts[1:]):
        L = math.hypot(q[0] - p[0], q[1] - p[1])
        if draw:
            dr.line([p, q], fill=col, width=w)
        acc += L
        if acc > (on if draw else off):
            acc, draw = 0.0, not draw


def draw_layout(img, lay, box, sc=None, label=None, show_cut=True, lw=None, ws=None):
    """Draw a layout into box (x0, y0, x1, y1) px; returns the scale used. ws: a word-start entry, drawn dotted."""
    x0, y0, x1, y1 = box
    lo, hi = bounds(lay)
    if ws is not None and ws.get("P") is not None:
        lo = np.minimum(lo, ws["P"].min(0))
        hi = np.maximum(hi, ws["P"].max(0))
    lo = np.minimum(lo, [lo[0], PJ.DESC])
    hi = np.maximum(hi, [hi[0], PJ.CAP])
    pad = 30
    if sc is None:
        sc = min((x1 - x0 - 2 * pad) / (hi[0] - lo[0]), (y1 - y0 - 2 * pad - 20) / (hi[1] - lo[1]))
    ox = x0 + pad - lo[0] * sc + ((x1 - x0 - 2 * pad) - (hi[0] - lo[0]) * sc) / 2
    oy = y0 + pad + 20 + hi[1] * sc

    def tp(p):
        p = np.asarray(p, float).reshape(-1, 2)
        return [(float(ox + q[0] * sc), float(oy - q[1] * sc)) for q in p]
    nonzero_fill(img, lay["polys"], tp, FONT_GREY)
    dr = ImageDraw.Draw(img)
    w = lw or max(2, int(round(PJ.PEN * sc * 0.55)))
    for it in lay["items"]:
        if it["kind"] == "low":
            for s in it["strokes"] + it["joins"]:
                dr.line(tp(s), fill=LOW, width=max(2, w - 1), joint="curve")
    for it in lay["items"]:
        if it["kind"] == "cap":
            for s in it["strokes"]:
                dr.line(tp(C.sample_path(s["bz"], 30)[0]), fill=BODY, width=w, joint="curve")
            if show_cut:
                for c in it["cuts"]:
                    if c is not None:
                        dashed(dr, tp(C.sample_path(c, 30)[0]), CUT, max(1, w // 2))
    for L in lay["links"]:
        q = L.get("join")
        if not q or q.get("P") is None:
            continue
        col = EXIT if q.get("tier") == "exit" or L.get("dotted") else (ENTRY if L.get("exit") is None or L["exit"]["case"] == "join" else EXIT)
        if L.get("exit") is not None and L["exit"]["case"] == "join" and q.get("tier") != "exit":
            # capital to capital: one curve, drawn half exit (from the left) and half entry (to the right)
            P = tp(q["P"])
            n = len(P) // 2
            dr.line(P[:n + 1], fill=EXIT, width=w, joint="curve")
            dr.line(P[n:], fill=ENTRY, width=w, joint="curve")
        elif L.get("dotted"):
            dashed(dr, tp(q["P"]), EXIT, max(1, w // 2), 4, 6)
        else:
            dr.line(tp(q["P"]), fill=col, width=w, joint="curve")
        if q.get("tier") == "cusp":
            (a, b), = tp(q["P"][-1])
            dr.ellipse([a - 6, b - 6, a + 6, b + 6], outline=ENTRY, width=2)
    if ws is not None and ws.get("P") is not None:
        dashed(dr, tp(ws["P"]), ENTRY, max(1, w // 2), 4, 6)
        if ws.get("tier") == "cusp":
            (a, b), = tp(ws["P"][-1])
            dr.ellipse([a - 6, b - 6, a + 6, b + 6], outline=ENTRY, width=2)
    if label:
        dr.text((x0 + 8, y0 + 6), label, fill=(0, 0, 0), font=lab_font(16))
    return sc


def legend(img, y=8, x=12):
    dr = ImageDraw.Draw(img)
    f = lab_font(15, False)
    items = [("font (Playwrite US Trad, wght 100)", FONT_GREY, "fill"), ("capital body (trimmed)", BODY, "line"),
             ("lead-in cut by the trim rule", CUT, "dash"), ("computed ENTRY", ENTRY, "line"),
             ("computed EXIT", EXIT, "line"), ("rule's exit not taken (stored lift, or blocked)", EXIT, "dot"),
             ("word-start entry (optional)", ENTRY, "dot"),
             ("lowercase + their stored joins", LOW, "line"), ("cusp arrival", ENTRY, "ring")]
    for lab, col, kind in items:
        if kind == "fill":
            dr.rectangle([x, y + 3, x + 26, y + 15], fill=col)
        elif kind == "line":
            dr.line([(x, y + 9), (x + 26, y + 9)], fill=col, width=4)
        elif kind == "dash":
            dashed(dr, [(x, y + 9), (x + 26, y + 9)], col, 2, 6, 4)
        elif kind == "dot":
            dashed(dr, [(x, y + 9), (x + 26, y + 9)], col, 2, 3, 4)
        else:
            dr.ellipse([x + 7, y + 3, x + 19, y + 15], outline=col, width=2)
        dr.text((x + 32, y), lab, fill=(0, 0, 0), font=f)
        x += 44 + int(dr.textlength(lab, font=f))
        if x > img.size[0] - 260:
            x, y = 12, y + 22
    return y + 26


def link_note(L):
    q = L.get("join") or {}
    ex = L.get("exit")
    parts = []
    if ex is not None:
        parts.append(f"exit {ex['case']}{' (stored)' if ex['declared'] else ''}{' (blocked)' if 'blocked' in ex['why'] else ''}")
    if q.get("tier") and q.get("tier") != "exit":
        t = q["tier"]
        if t == "cusp":
            t += f" {q['arrive']:.0f} deg"
        if t == "elsewhere":
            t += f" s{q['stroke'] + 1}"
        parts.append(f"entry {t}")
    if q.get("clear") is not None and np.isfinite(q.get("clear", np.inf)):
        parts.append(f"clear {q['clear']:.1f} pen")
    return ", ".join(parts)


def ws_note(q):
    if q is None:
        return ""
    t = q.get("tier", "lift")
    if t == "cusp":
        t += f" {q['arrive']:.0f} deg"
    if t == "elsewhere":
        t += f" s{q['stroke'] + 1}"
    return f"word-start entry {t}"


def sheet_grid(lays, cols, cw, ch, title, path, label_fn, wss=None):
    rows = (len(lays) + cols - 1) // cols
    img = Image.new("RGB", (cols * cw, rows * ch + 90), "white")
    dr = ImageDraw.Draw(img)
    dr.text((12, 8), title, fill=(0, 0, 0), font=lab_font(18))
    y0 = legend(img, 36)
    img2 = Image.new("RGB", (cols * cw, rows * ch + y0 + 10), "white")
    img2.paste(img.crop((0, 0, cols * cw, y0)), (0, 0))
    for i, lay in enumerate(lays):
        r, c = divmod(i, cols)
        box = (c * cw, y0 + r * ch, (c + 1) * cw, y0 + (r + 1) * ch)
        draw_layout(img2, lay, box, label=label_fn(lay), ws=(wss[i] if wss else None))
        ImageDraw.Draw(img2).rectangle(box, outline=(235, 235, 235))
    img2.save(path)
    print("wrote", path)


# ------------------------------------------------------------------ main

def main():
    font = C.Font(sys.argv[1])
    ctx = Ctx(font, sys.argv[2])
    out = sys.argv[3]
    os.makedirs(out, exist_ok=True)
    cache_p = sys.argv[4] if len(sys.argv) > 4 else os.path.join(out, "cache.pkl")
    cache = pickle.load(open(cache_p, "rb")) if os.path.exists(cache_p) else {}

    def get(word):
        if word not in cache:
            print("fit", word, flush=True)
            cache[word] = layout(ctx, word)
            pickle.dump(cache, open(cache_p, "wb"))
        return cache[word]

    groups = ["ABCDEFG", "HIJKLMN", "OPQRSTU", "VWXYZ"]
    for gi, g in enumerate(groups):
        lays = [get("n" + X + "n") for X in g]
        sheet_grid(lays, 4, 520, 400, f"K931 s3: computed joins, each capital between two lowercase n's (group {gi + 1}/4)",
                   os.path.join(out, f"groups_{gi + 1}.png"),
                   lambda lay: f"{lay['word'][1]}:  " + " | ".join(link_note(L) for L in lay["links"]))
    # the 13 named letters large: stage 2 beside the trimmed body
    named = [X for X in C.CAPS if X in PJ.NAMED]
    for k in range(0, len(named), 4):
        part = named[k:k + 4]
        cw, ch = 1500, 560
        img = Image.new("RGB", (cw, 70 + ch * len(part)), "white")
        ImageDraw.Draw(img).text((12, 8), "K931 s3: the named letters - stage 2 (left: its full body, no entry) beside the trim and the computed joins (right, between n's)", fill=(0, 0, 0), font=lab_font(18))
        y0 = legend(img, 36)
        img2 = Image.new("RGB", (cw, y0 + ch * len(part)), "white")
        img2.paste(img.crop((0, 0, cw, y0)), (0, 0))
        for r, X in enumerate(part):
            s2 = dict(word=X, polys=[p for p in font.polys(font.shape(X, C.WGHT)[0]["name"], C.WGHT)],
                      items=[dict(kind="cap", X=X, strokes=ctx.bodies[X]["strokes"], cuts=[None])], links=[])
            box_l = (0, y0 + r * ch, 520, y0 + (r + 1) * ch)
            sc = draw_layout(img2, s2, box_l, label=f"{X}  stage 2")
            tr = ctx.trim[X]
            info = "; ".join(f"s{i + 1} cut {t['cut_s'] * U:.0f} u ({t['why']})" for i, t in enumerate(tr["infos"]) if t["cut_s"] > 0)
            lay = get("n" + X + "n")
            draw_layout(img2, lay, (520, y0 + r * ch, cw, (y0 + (r + 1) * ch)), sc=sc,
                        label=f"{X}  s3: {info}  |  " + " | ".join(link_note(L) for L in lay["links"]))
            ImageDraw.Draw(img2).line([(520, y0 + r * ch), (520, y0 + (r + 1) * ch)], fill=(200, 200, 200))
            ImageDraw.Draw(img2).line([(0, y0 + (r + 1) * ch - 1), (cw, y0 + (r + 1) * ch - 1)], fill=(200, 200, 200))
        p = os.path.join(out, f"named_{k // 4 + 1}.png")
        img2.save(p)
        print("wrote", p)
    def get_ws(word):
        key = "ws:" + word
        if key not in cache:
            lay = get(word)
            it = lay["items"][0]
            cache[key] = strip(PJ.entry(it["strokes"], PJ.word_start_frame(it["strokes"]))) if it["kind"] == "cap" else None
            pickle.dump(cache, open(cache_p, "wb"))
        return cache[key]

    words = [START_WORDS[X] for X in C.CAPS]
    for k in range(0, len(words), 9):
        ws = words[k:k + 9]
        lays = [get(w) for w in ws]
        wss = [get_ws(w) for w in ws]
        notes = {w: ws_note(q) for w, q in zip(ws, wss)}
        sheet_grid(lays, 3, 560, 330, "K931 s3: capitals starting a word (exit computed; the word-start entry dotted, optional)",
                   os.path.join(out, f"words_{k // 9 + 1}.png"),
                   lambda lay: f"{lay['word']}:  " + " | ".join([link_note(L) for L in lay["links"][:1]] + [notes[lay['word']]]),
                   wss=wss)
    lays = [get(w) for w in PAIRS]
    sheet_grid(lays, 4, 520, 360, "K931 s3: capital pairs and capitals after a lowercase letter",
               os.path.join(out, "pairs.png"),
               lambda lay: f"{lay['word']}:  " + " | ".join(f"{L['left']}{L['right']} {link_note(L)}" for L in lay["links"] if L["left"].isupper() or L["right"].isupper()))
    # the table
    rows = ["| letter | trim: cut (u), where | entry (after n): case | fair | bend | jump | len | clear (pen) | exit (into n): case | exit clear (pen) | word-start entry |",
            "|---|---|---|---|---|---|---|---|---|---|---|"]
    for X in C.CAPS:
        tr = ctx.trim[X]
        cuts = [f"s{i + 1} {t['cut_s'] * U:.0f} ({t['kind']})" for i, t in enumerate(tr["infos"]) if t["cut_s"] > 0]
        lay = get("n" + X + "n")
        en, ex = lay["links"][0], lay["links"][1]
        q = en.get("join") or {}
        t = q.get("tier", "lift")
        if t == "cusp":
            t += f" {q['arrive']:.0f}"
        if t == "elsewhere":
            t += f" s{q['stroke'] + 1}"
        if t == "lift" and q.get("miss"):
            m = q["miss"]
            t += f" (nearest: {m['tier']}, clear {m['clear']:.1f}, cross {m['cross']}, infl+{m['extra_infl']})"
        e = ex["exit"]
        eq = ex.get("join") or {}
        ecase = e["case"] + (" (stored LIFT)" if e["declared"] else "") + ("" if e["case"] == "join" or e["declared"] else f": {e['why']}")
        f = lambda k: f"{q[k]:.1f}" if k in q else "-"
        ec = f"{eq['clear']:.1f}" if eq.get("clear") is not None and np.isfinite(eq["clear"]) else "-"
        wsq = get_ws(START_WORDS[X])
        wst = ws_note(wsq).replace("word-start entry ", "") + (f", clear {wsq['clear']:.1f}" if wsq and wsq.get("clear") is not None and np.isfinite(wsq["clear"]) else "")
        rows.append(f"| {X}{'*' if X in PJ.NAMED else ''} | {', '.join(cuts) or 'none'} | {t} | {f('fair')} | {f('bend')} | {f('jump')} | {f('len')} | {f('clear')} | {ecase} | {ec} | {wst} |")
    open(os.path.join(out, "table.md"), "w", encoding="utf-8").write("\n".join(rows) + "\n")
    print("\n".join(rows))
    # every pair's case, for the report
    for w in PAIRS:
        lay = get(w)
        print(w, " | ".join(f"{L['left']}{L['right']}: {link_note(L)}" for L in lay["links"]))


if __name__ == "__main__":
    main()
