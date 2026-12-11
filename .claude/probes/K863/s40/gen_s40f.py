"""K863 s40 / K1780: gen_s40 with fair_s40's rule installed: every port join it solves is refit (the smooth-entry
template's connectors). For measure.ps1 -Gen gen_s40f (the census after the fix); module attributes are gen_s40's."""
import fair_s40
import gen_s40 as _G

fair_s40.install()


def __getattr__(name):
    return getattr(_G, name)
