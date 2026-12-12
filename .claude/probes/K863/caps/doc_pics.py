"""K931 s3: the design doc's pictures (docs/design/K931_procedural_joins/*.png), drawn from sheets_s3's cache.

Usage: python -I -B doc_pics.py <font.ttf> <frames.json> <cache.pkl> <out_dir>
Run sheets_s3.py first (it fills the cache); words missing from the cache are fitted here and added to it.
"""
import os
import pickle
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import warnings
warnings.filterwarnings("ignore")
import capslib as C
import procjoin as PJ
import sheets_s3 as S

U = PJ.U


def main():
    font = C.Font(sys.argv[1])
    ctx = S.Ctx(font, sys.argv[2])
    cache_p, out = sys.argv[3], sys.argv[4]
    os.makedirs(out, exist_ok=True)
    cache = pickle.load(open(cache_p, "rb")) if os.path.exists(cache_p) else {}

    def get(word):
        if word not in cache:
            print("fit", word, flush=True)
            cache[word] = S.layout(ctx, word)
            pickle.dump(cache, open(cache_p, "wb"))
        return cache[word]

    def get_ws(word):
        key = "ws:" + word
        if key not in cache:
            it = get(word)["items"][0]
            cache[key] = S.strip(PJ.entry(it["strokes"], PJ.word_start_frame(it["strokes"]))) if it["kind"] == "cap" else None
            pickle.dump(cache, open(cache_p, "wb"))
        return cache[key]

    # 1. the trim on all 26: the body alone, the cut dashed red
    lays, labels = [], {}
    for X in C.CAPS:
        tr = ctx.trim[X]
        cut = sum(t["cut_s"] for t in tr["infos"]) * U
        lays.append(dict(word=X, polys=list(font.polys(font.shape(X, C.WGHT)[0]["name"], C.WGHT)),
                         items=[dict(kind="cap", X=X, strokes=tr["strokes"], cuts=tr["cuts"])], links=[]))
        labels[X] = f"{X}{'*' if X in PJ.NAMED else ''}  " + (f"cut {cut:.0f} u" if cut > 0 else "no cut")
    S.sheet_grid(lays, 7, 230, 260, "The trim rule on all 26 capitals (* = named by Levi; red dashed = cut)",
                 os.path.join(out, "trim.png"), lambda lay: labels[lay["word"]])

    # 2. the entry's cases, in the order they are tried
    cells = [("nMn", "smooth: arrives along M's start (G2)"), ("nTn", "elsewhere: into T's bar (s2) first"),
             ("nHn", "cusp: arrives at H's stem top"), ("nEn", "lift: no admissible entry into E")]
    lab = dict(cells)
    S.sheet_grid([get(w) for w, _ in cells], 4, 420, 380, "The entry rule: the tiers, tried in this order",
                 os.path.join(out, "entry.png"), lambda lay: lab[lay["word"]])

    # 3. the exit's cases
    cells = [("nRn", "join: R's leg ends low, heading right"), ("nBn", "lift: B ends heading left"),
             ("nFn", "lift by rule: F's join would cut its stem"), ("nGn", "lift, stored fact: the font lifts after G")]
    lab = dict(cells)
    S.sheet_grid([get(w) for w, _ in cells], 4, 420, 380, "The exit rule: join, or lift",
                 os.path.join(out, "exit.png"), lambda lay: lab[lay["word"]])

    # 4. how they meet: capital to capital (one curve, exit half and entry half), lowercase to capital
    cells = [("NY", "N to Y: one curve, owned by Y's entry"), ("McKay", "c to K: the lowercase's stored exit frame"),
             ("XL", "X to L: exit, then L's entry")]
    lab = dict(cells)
    S.sheet_grid([get(w) for w, _ in cells], 3, 520, 360, "Where the two rules meet",
                 os.path.join(out, "meet.png"), lambda lay: lab[lay["word"]])

    # 5. a word's start: the optional lead-in from the baseline
    ws = ["Mona", "Ruby", "Tina"]
    S.sheet_grid([get(w) for w in ws], 3, 520, 330, "A word's start: the entry from the baseline (dotted: a switch)",
                 os.path.join(out, "word_start.png"), lambda lay: f"{lay['word']}: {S.ws_note(get_ws(lay['word']))}",
                 wss=[get_ws(w) for w in ws])


if __name__ == "__main__":
    main()
