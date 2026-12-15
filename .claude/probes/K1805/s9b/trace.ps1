# K1805 s9b (trace.ps1): one field-pass term trace. Patches pass A's output lanes in the probe source tree
# (s9b/src, a detached worktree; patch.mjs) to three GLSL expressions, builds it to s9b/build-<Tag>, then (with -Cap,
# meant to run under scripts/perf_lock.ps1) captures A_4 at rest on WebGL and WebGPU with the kit's cap.mjs into
# s9b/out/<Tag> and compares the half lanes with cmp.mjs (summary in out/<Tag>/cmp_gl_wg/summary.txt).
#   pwsh trace.ps1 -Tag xy -X x -Y y -Z ink            # build only
#   pwsh trace.ps1 -Tag xy -Cap                         # capture + compare (under the perf lock)
# Env WGSL_EDIT passes through to patch.mjs (a translate.ts experiment).
param([string]$Tag, [string]$X = "ink", [string]$Y = "cov", [string]$Z = "0.0", [switch]$Cap, [int]$Port = 5990,
  [string]$Scenes = "A_4", [string]$Tags = "gl,wg")
$ErrorActionPreference = "Stop"
$s9b = $PSScriptRoot
$wt = (Resolve-Path (Join-Path $s9b "..\..\..\..")).Path
$src = Join-Path $s9b "src"
$build = Join-Path $s9b "build-$Tag"
$out = Join-Path $s9b "out\$Tag"
if (-not $Cap) {
  node (Join-Path $s9b "patch.mjs") $src $X $Y $Z
  if ($LASTEXITCODE -ne 0) { throw "patch failed" }
  Push-Location $src
  try { npx vite build --outDir $build --emptyOutDir --logLevel warn; if ($LASTEXITCODE -ne 0) { throw "vite build failed" } } finally { Pop-Location }
  node (Join-Path $s9b "patch.mjs") $src --restore | Out-Null
  "$Tag x=$X y=$Y z=$Z wgsl_edit=$($env:WGSL_EDIT)" | Out-File -Encoding utf8 (Join-Path $build "trace.txt")
  "built $build"
  exit 0
}
New-Item -ItemType Directory -Force $out | Out-Null
$env:SCENES = $Scenes; $env:POSES = "rest"
$prof = Join-Path $env:TEMP ("k1805s9b-prof-{0}" -f $Tag)
$server = $null
try {
  if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "port $Port is taken" }
  $server = Start-Process -PassThru -WindowStyle Hidden node -ArgumentList @((Join-Path $wt ".claude\probes\K1456\s1\serve_multi.mjs"), "$Port", $s9b, "b=build-$Tag") `
    -RedirectStandardOutput (Join-Path $out "serve.out.txt") -RedirectStandardError (Join-Path $out "serve.err.txt")
  Start-Sleep -Seconds 1
  node (Join-Path $wt "scripts\gf_same\cap.mjs") $out $prof "http://localhost:$Port/b" $Tags *> (Join-Path $out "cap.log")
  "cap exit $LASTEXITCODE"
  $pairs = @(); $tl = $Tags -split ","; for ($i = 1; $i -lt $tl.Count; $i++) { $pairs += "$($tl[0]):$($tl[$i])" }
  node (Join-Path $wt "scripts\gf_same\cmp.mjs") $out @pairs *> (Join-Path $out "cmp.log")
  "cmp exit $LASTEXITCODE"
} finally {
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -Force }
  if (Test-Path -LiteralPath $prof) { Start-Sleep -Seconds 2; Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue }
}
exit 0
