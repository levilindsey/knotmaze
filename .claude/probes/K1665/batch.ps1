# K1665 s1: run cwdiag.mjs cases in one go (call it through scripts/perf_lock.ps1).
#   pwsh batch.ps1 -Base http://127.0.0.1:5850 -Out <dir> -Cases "name|query|seconds|profile|vp", ...
# profile: "" = a fresh one deleted after; a name = a kept profile under %TEMP%\k1665-prof-<name> (warm on its second use).
param([string]$Base, [string]$Out, [string[]]$Cases)
$here = $PSScriptRoot
New-Item -ItemType Directory -Force $Out | Out-Null
foreach ($c in $Cases) {
  $name, $q, $s, $prof, $vp = $c -split "\|"
  if ($prof) { $env:PROFILE = Join-Path $env:TEMP "k1665-prof-$prof" } else { Remove-Item Env:PROFILE -ErrorAction SilentlyContinue }
  $env:VP = if ($vp) { $vp } else { "phone" }
  "== $name $(Get-Date -Format HH:mm:ss) profile '$prof' vp $env:VP"
  node "$here\cwdiag.mjs" $Base $q $Out $name $s *> (Join-Path $Out "$name.txt")
  Get-Content (Join-Path $Out "$name.txt") | Select-String -Pattern "^  cw|^switched|^final|^sources|error|lost" | ForEach-Object { $_.Line }
}
Remove-Item Env:PROFILE -ErrorAction SilentlyContinue
"done $(Get-Date -Format HH:mm:ss)"
