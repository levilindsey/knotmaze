# K1771 s1: build a commit WITH sourcemaps (same minified code; the profile summary maps frames back to src files).
#   pwsh sm_build.ps1 -Ref <sha> [-Root $env:TEMP\k1771-sm]
param([Parameter(Mandatory)][string]$Ref, [string]$Root = (Join-Path $env:TEMP "k1771-sm"))
$repo = "C:\Users\lsl\Repositories\knotmaze"
$wt = Join-Path $env:TEMP "k1771-smsrc-$Ref"
git -C $repo worktree add --detach $wt $Ref | Out-Null
if ($LASTEXITCODE -ne 0) { throw "worktree add failed" }
$j = Join-Path $wt "node_modules"
New-Item -ItemType Junction -Path $j -Target (Join-Path $repo "node_modules") | Out-Null
try {
  Push-Location $wt
  try { npx vite build --sourcemap --outDir (Join-Path $Root $Ref) --emptyOutDir 2>&1 | Select-Object -Last 2 } finally { Pop-Location }
} finally {
  (Get-Item $j).Delete()
  git -C $repo worktree remove $wt
}
