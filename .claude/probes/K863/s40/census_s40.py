"""K863 s40: runs the kit's census (work39/dbg/census_k863o.py, untouched) with s40 on the import path, so
--gen gen_s40 (gen_k863o with s40's own fit cache) imports. Arguments as census_k863o.py's."""
import os
import runpy
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
C = r"C:\Users\lsl\Repositories\knotmaze\.claude\probes\K863\trace\work39\dbg\census_k863o.py"
sys.argv = [C] + sys.argv[1:]
runpy.run_path(C, run_name="__main__")
