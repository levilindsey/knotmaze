# K863 s40: the kit's measures on a build, the kit read in place (never written). Outputs in s40\out\.
#   rt     - the pipeline's reader (work23\dbg\asdrawn_k1019.py) + evar (tools\evar_k990.py) on the TRACKED template
#            (out39\cursive_template.svg in this worktree), as work39\dbg\roundtrip_k863o.ps1 runs them; compares
#            bodies with J3NW_a's build.
#   census - the join census (work39\dbg\census_k863o.py, gen_k863o or -Gen) over the review words + K998's pairs +
#            the open items' pairs, on -Build (a dir with bodies.json + join_params.json; default J3NW_a).
#   climb  - s40\climb_s40.py (the kit's climb, re-pointed) on v6.8 | J3NV | -Build.
# Run: pwsh -NoProfile -File measure.ps1 -Steps rt,census,climb [-Build <dir>] [-Label <name>] [-Gen gen_k863o]
param([string[]]$Steps = @("rt", "census", "climb"), [string]$Build = "work39\cand\J3NW_a", [string]$Label = "J3NW_a",
  [string]$Gen = "gen_s40", [string]$Words = "")
# gen_s40 = gen_k863o with s40's own fit cache (out\cache_s40.json): the census on new words fits, and gen_k863o would
# save those fits into the kit's work39\cache_k863o.json (it did once, 01:26; restored from the copy).
$Steps = @($Steps | ForEach-Object { "$_" -split ',' } | Where-Object { $_ })
$T = "C:\Users\lsl\Repositories\knotmaze\.claude\probes\K863\trace"; $py = "$T\venv\Scripts\python.exe"
$S = $PSScriptRoot; $O = "$S\out"; New-Item -ItemType Directory -Force $O | Out-Null
$W = (Resolve-Path "$S\..\..\..\..").Path
$env:K926_FINAL_E = "shear"; $env:K1009_PINS = $null
$env:PYTHONPATH = $null
$font = "$T\font\PlaywriteUSTrad[wght].ttf"; $ports = "$T\work28\ports_k990e.json"
$BuildAbs = if ([IO.Path]::IsPathRooted($Build)) { $Build } else { "$T\$Build" }
$cache = "$T\work39\cache_k863o.json"; $h0 = (Get-FileHash $cache).Hash
Set-Location $T
if (-not $Words) {
  $review = "abcde,fghij,klmno,pqrst,uvwxyz,so,photo,cocoa,brew,bow,awn,bun,mum,of,leaf,up,keep,fog,foe"
  $k998 = "na,nq,to,io,mo,ng"
  $open = "ho,no,do,ro,fe,bk,br,ee,coffee,ot,oe,fo,ip,hippo,minimum,be,we,ve,ok"
  $Words = "$review,$k998,$open"
}
if ($Steps -contains "rt") {
  $R = "$O\rt"; New-Item -ItemType Directory -Force $R, "$R\dbg" | Out-Null
  $tpl = "$W\.claude\probes\K863\trace\out39\cursive_template.svg"
  $Map = "$T\work20\template_map_k990.json"; $Base = "$T\work16\fewnode\bodies.json"
  & $py -I -B "$T\work23\dbg\asdrawn_k1019.py" read $tpl $Map $Base "$R\bodies_asdrawn.json" "$R\asdrawn_report.txt" *> "$R\asdrawn_run.log"
  "rt read exit $LASTEXITCODE"
  & $py -I -B "$T\tools\evar_k990.py" $font "$R\bodies_asdrawn.json" "$R\bodies.json" "$R\dbg\evar" --shift adv --start $Map *> "$R\evar_run.log"
  "rt evar exit $LASTEXITCODE"
  & $py -I -B -c @"
import json
def eq(a, b):
    A, B = open(a, 'rb').read(), open(b, 'rb').read()
    if A == B: return 'bytes equal'
    return 'parsed equal (bytes differ)' if json.load(open(a)) == json.load(open(b)) else 'DIFFER'
print('rt bodies_asdrawn vs v6.8 work34\\base:', eq(r'$R\bodies_asdrawn.json', r'$T\work34\base\bodies_asdrawn.json'))
print('rt bodies (read + evar) vs J3NW_a build:', eq(r'$R\bodies.json', r'$T\work39\cand\J3NW_a\bodies.json'))
"@
}
if ($Steps -contains "census") {
  $n = @($Words -split ',').Count
  "census $Label ($n words) start $((Get-Date).ToString('HH:mm:ss'))"
  & $py -I -B "$S\census_s40.py" run $font "$BuildAbs\bodies.json" "$BuildAbs\join_params.json" "$O\census_$Label.txt" "$O\census_$Label.json" --ports $ports --variant M --gen $Gen --label $Label --words $Words *> "$O\census_$Label.log"
  "census exit $LASTEXITCODE end $((Get-Date).ToString('HH:mm:ss'))"
}
if ($Steps -contains "climb") {
  & $py -I -B "$S\climb_s40.py" "$O\climb_$Label.txt" --gen $Gen --build "v6.8=work34\base" --build "J3NV=work38\cand\J3NV" --build "$Label=$BuildAbs" *> "$O\climb_$Label.log"
  "climb exit $LASTEXITCODE"
}
$h1 = (Get-FileHash $cache).Hash
"kit cache_k863o.json unchanged: $($h0 -eq $h1)"
