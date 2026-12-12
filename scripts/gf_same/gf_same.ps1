# K1805 s5: the sameness kit, one command. Builds a commit (default: k1805-s2's tip, until s2 lands; then master),
# serves it, captures every scene at rest and in the drag pose on each backend tag, and compares the pairs against
# plan 4.4's bar (docs/design/K1805_webgpu_port.md).
#
#   pwsh scripts/gf_same/gf_same.ps1                                  # k1805-s2's tip, tags gl,wg,gl2,wg2
#   pwsh scripts/gf_same/gf_same.ps1 -Ref master -Tags gl,gl2 -Pairs gl:gl2 -Scenes A_4
#   pwsh scripts/gf_same/gf_same.ps1 -Run <name> -CompareOnly        # re-run the comparison on a run's captures
#   pwsh scripts/gf_same/gf_same.ps1 -Ref master -PipesOnly            # only: every WGSL table entry's pipeline on the device
#
# When the build holds s3's WGSL table (assets/gfw-*.json), pipes.mjs also makes every entry's shader module and a
# render pipeline on this machine's WebGPU device and lists getCompilationInfo's messages (<run>/pipes/pipes.txt).
#
# Everything lands under .claude/probes/K1805/kit/ (untracked): src-<sha> (a detached worktree of the ref with its
# own node_modules: s2 adds naga-wasm), build-<sha>, and <run>/ (captures, cap_<tags>.log, cmp_<a>_<b>/ with summary.txt,
# diff maps and crops). Nothing is written into src/. Tags: gl* loads the plain link (WebGL), wg* adds &gfb=wgpu; a
# second tag of one backend is a second load, the control (it must come out 0). Picture captures need no perf lock;
# the run is sequential, one Chrome, off-screen. The Chrome profile is the kit's own ($env:TEMP\gfsame-k1805s5-<run>-<HHmmss>)
# and is deleted at the end; the server is stopped.
param(
  [string]$Ref = "k1805-s2",
  [string]$Run = "",
  [string]$Tags = "gl,wg,gl2,wg2",
  [string]$Pairs = "gl:wg,gl:gl2,wg:wg2",
  [string]$Scenes = "A_4,D_1,L,daily",
  [string]$Poses = "rest,drag",
  [int]$Port = 5986,
  [switch]$CompareOnly,
  [switch]$PipesOnly
)
$ErrorActionPreference = "Stop"
$repo = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$kit = Join-Path $repo ".claude\probes\K1805\kit"
New-Item -ItemType Directory -Force $kit | Out-Null
$sha = (git -C $repo rev-parse --short=9 $Ref).Trim()
if ($LASTEXITCODE -ne 0 -or -not $sha) { throw "unknown ref $Ref" }
if (-not $Run) { $Run = "{0}-{1}" -f (Get-Date -Format "MMdd-HHmm"), $sha }
$runDir = Join-Path $kit $Run
$env:SCENES = $Scenes
$env:POSES = $Poses
$pairList = @($Pairs -split "," | Where-Object { $_ })
$src = Join-Path $kit "src-$sha"
# The comparison (cmp.mjs, bar items 1 and 2) and the float64 field reference at the pixels it flags (ref.mjs, item 3's
# field half; it reads the tables the first WebGL tag dumped and bundles the ref's own eval.ts).
function Compare-Run {
  node (Join-Path $PSScriptRoot "cmp.mjs") $runDir @pairList 2>&1 | Tee-Object -FilePath (Join-Path $runDir "cmp.log")
  foreach ($p in $pairList) {
    if ($p -notmatch "wg") { continue }
    node (Join-Path $PSScriptRoot "ref.mjs") $runDir $src $p 2>&1 | Tee-Object -Append -FilePath (Join-Path $runDir "ref.log")
  }
}
if ($CompareOnly) { Compare-Run; exit 0 }
New-Item -ItemType Directory -Force $runDir | Out-Null
"ref $Ref = $sha; tags $Tags; scenes $Scenes; poses $Poses; started $(Get-Date -Format s)" | Out-File -Append -Encoding utf8 (Join-Path $runDir "run.txt")

# 1. The ref's source (a detached worktree with real node_modules) and its build.
if (-not (Test-Path (Join-Path $src "package.json"))) {
  git -C $repo worktree add --detach $src $sha
  if ($LASTEXITCODE -ne 0) { throw "worktree add failed" }
}
if (-not (Test-Path (Join-Path $src "node_modules"))) {
  Push-Location $src; try { npm ci --no-audit --no-fund; if ($LASTEXITCODE -ne 0) { throw "npm ci failed" } } finally { Pop-Location }
}
$build = Join-Path $kit "build-$sha"
if (-not (Test-Path (Join-Path $build "index.html"))) {
  Push-Location $src; try { npx vite build --outDir $build --emptyOutDir; if ($LASTEXITCODE -ne 0) { throw "vite build failed" } } finally { Pop-Location }
}
$stamp = Select-String -Path (Join-Path $build "assets\*.js") -Pattern $sha -List | Select-Object -First 1
if (-not $stamp) { throw "build-$sha does not carry $sha in its stamp" }

# Every WGSL table entry's module and pipeline on the device (a Chrome of its own, its own profile, deleted after).
function Test-Pipes {
  if (-not (Get-ChildItem (Join-Path $build "assets") -Filter "gfw-*.json" -ErrorAction SilentlyContinue)) { "pipes: build-$sha holds no WGSL table (gfw-*.json); skipped"; return }
  $pp = Join-Path $env:TEMP ("gfsame-k1805s5-pipes-{0}-{1}" -f $Run, (Get-Date -Format "HHmmss"))
  try { node (Join-Path $PSScriptRoot "pipes.mjs") $build (Join-Path $runDir "pipes") $pp 2>&1 | Tee-Object -FilePath (Join-Path $runDir "pipes.log") }
  finally { if (Test-Path -LiteralPath $pp) { Start-Sleep -Seconds 2; Remove-Item -LiteralPath $pp -Recurse -Force -ErrorAction SilentlyContinue } }
}
if ($PipesOnly) { Test-Pipes; exit 0 }

# 2. Serve, capture, compare.
$server = $null
$chromeProfile = Join-Path $env:TEMP ("gfsame-k1805s5-{0}-{1}" -f $Run, (Get-Date -Format "HHmmss"))
$capLog = Join-Path $runDir ("cap_{0}.log" -f ($Tags -replace ",", "-"))
try {
  if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "port $Port is taken" }
  $server = Start-Process -PassThru -WindowStyle Hidden node -ArgumentList @((Join-Path $repo ".claude\probes\K1456\s1\serve_multi.mjs"), "$Port", $kit, "b=build-$sha") `
    -RedirectStandardOutput (Join-Path $runDir "serve.out.txt") -RedirectStandardError (Join-Path $runDir "serve.err.txt")
  Start-Sleep -Seconds 1
  node (Join-Path $PSScriptRoot "cap.mjs") $runDir $chromeProfile "http://localhost:$Port/b" $Tags *> $capLog
  $capCode = $LASTEXITCODE
  Get-Content $capLog | Select-String -Pattern "backend|modules|pageerror|Error" | Select-Object -Last 40
  if ($capCode -ne 0) { Write-Warning "cap.mjs exited $capCode ($capLog); comparing what was captured" }
  Compare-Run
  Test-Pipes
} finally {
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -Force }
  if (Test-Path -LiteralPath $chromeProfile) { Start-Sleep -Seconds 2; Remove-Item -LiteralPath $chromeProfile -Recurse -Force -ErrorAction SilentlyContinue }
}
"finished $(Get-Date -Format s)" | Out-File -Append -Encoding utf8 (Join-Path $runDir "run.txt")
exit 0
