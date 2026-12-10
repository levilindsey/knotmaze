# K1424 s7: build the worktree into $env:TEMP\k1424s7\<Name> (log next to this script, out/build_<Name>.log).
#   pwsh build.ps1 -Name c5 [-Src origin/master] [-Dbg]
# -Src: build with that commit's gf_look.ts (restored to HEAD after). -Dbg: apply dbg7_apply.py first (restored after).
param([string]$Name, [string]$Src = '', [switch]$Dbg, [string]$DbgMode = '')
$here = $PSScriptRoot
$wt = (Resolve-Path (Join-Path $here '..\..\..\..')).Path
Set-Location $wt
New-Item -ItemType Directory (Join-Path $here out) -Force | Out-Null
$log = Join-Path $here "out/build_$Name.log"
$files = 'src/render/gpu_field/gf_look.ts', 'src/render/gpu_field/gf_app.ts'
try {
  if ($Src) { git checkout $Src -- src/render/gpu_field/gf_look.ts }
  if ($Dbg) { python (Join-Path $here dbg7_apply.py) $wt $DbgMode }
  "== build $Name $((Get-Date).ToString('HH:mm:ss'))"
  npx vite build --outDir (Join-Path $env:TEMP "k1424s7\$Name") --emptyOutDir *> $log
  "exit $LASTEXITCODE $((Get-Date).ToString('HH:mm:ss'))"
} finally {
  if ($Src -or $Dbg) { git checkout HEAD -- $files }
}
