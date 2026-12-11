"""K863 s40: gen_k863o (work39/dbg, untouched) with its fit cache moved to s40/out/cache_s40.json, so no s40 run ever
writes the kit's work39/cache_k863o.json. Everything else is gen_k863o's own (module attribute access is delegated)."""
import atexit
import json
import os
import sys

_HERE = os.path.dirname(os.path.abspath(__file__))
_T = r"C:\Users\lsl\Repositories\knotmaze\.claude\probes\K863\trace"
_D = os.path.join(_T, "work39", "dbg")
if _D not in sys.path:
    sys.path.insert(1, _D)
import gen_k863o as _G  # noqa: E402

atexit.unregister(_G._save)
CACHE_P = os.path.join(_HERE, "out", "cache_s40.json")
if not os.path.exists(CACHE_P):
    import shutil
    shutil.copyfile(os.path.join(_T, "work39", "cache_k863o.json"), CACHE_P)
_G.CACHE_P = CACHE_P
try:
    with open(CACHE_P, encoding="utf-8") as _fh:
        _G._CACHE.clear()
        _G._CACHE.update(json.load(_fh))
except (OSError, ValueError):
    pass
atexit.register(_G._save)


def __getattr__(name):
    return getattr(_G, name)
