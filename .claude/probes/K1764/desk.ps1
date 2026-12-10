# K1764 s1: the desktop checks, one perf-lock hold each (call through scripts/perf_lock.ps1).
#   -Part cap   : K1745's cap_a (0 px at rest against master on A_4 and L), plain, then again with `&gfx=nokhr`
#                 (the no-extension queue and its stand-in against master's ordinary path)
#   -Part cold  : K1456 S11's r11 (t11.mjs), a cold first picture on a fresh profile, master and the change in turn
#   -Part modes : nokhr_modes.mjs (every mode's programs drawn when first needed under gfx=nokhr), npm test, npm run build
# Builds: <Root>\<MasterDir> and <Root>\<ChangeDir> (vite build outputs); outputs under out\desk_<Part>.
#   -Part all   : one hold, in order npm test, npm run build, cap plain, nokhr modes, cold (on -Port + 1); a part
#                 starts only before -Until (HH:mm, local), so a late lock still lands the suite first
# Build dirs must be named by their SHA: cap_a checks each one's stamp by the dir name's first 7 characters.
param([Parameter(Mandatory)][ValidateSet("cap", "cold", "modes", "all")][string]$Part, [Parameter(Mandatory)][string]$Root,
  [string]$MasterDir = "78dd71d1a", [string]$ChangeDir = "ff6be2026", [string]$MasterSha = "78dd71d1a",
  [string]$ChangeSha = "ff6be2026", [string]$ModesBase = "http://127.0.0.1:5962", [int]$Port = 5963, [string]$Until = "23:59")
$here = $PSScriptRoot
$out = Join-Path $here "out\desk_$Part"; New-Item -ItemType Directory -Force $out | Out-Null
$probes = Join-Path $here ".."
"$(Get-Date -Format HH:mm:ss) start $Part"
if ($Part -eq "all") {
  $end = [datetime]::ParseExact($Until, "HH:mm", $null)
  $late = { param($what) if ((Get-Date) -gt $end) { "$(Get-Date -Format HH:mm:ss) $what skipped (past $Until)"; $true } else { $false } }
  $o = Join-Path $here "out\desk_modes"; New-Item -ItemType Directory -Force $o | Out-Null
  Push-Location (Join-Path $here "..\..\..")
  npm.cmd test *> (Join-Path $o "npm_test.log")
  "$(Get-Date -Format HH:mm:ss) npm test exit $LASTEXITCODE"
  npm.cmd run build *> (Join-Path $o "npm_build.log")
  "$(Get-Date -Format HH:mm:ss) npm run build exit $LASTEXITCODE"
  Pop-Location
  if (-not (& $late "cap plain")) {
    $env:XQ = $null
    $oc = Join-Path $here "out\desk_cap"; New-Item -ItemType Directory -Force $oc | Out-Null
    & (Join-Path $probes "K1745\a\cap_a.ps1") -Root $Root -Tags "m=$MasterDir,s=$ChangeDir" -Port $Port -Links A_4,L -OutName k1764_plain -CapMin 8 *> (Join-Path $oc "cap_plain.log")
    "$(Get-Date -Format HH:mm:ss) cap plain exit $LASTEXITCODE"
  }
  if (-not (& $late "modes")) {
    $prof = Join-Path $env:TEMP "k1764\prof-modes-$(Get-Date -Format HHmmss)"
    node (Join-Path $here "nokhr_modes.mjs") $o $prof $ModesBase *> (Join-Path $o "modes.log")
    "$(Get-Date -Format HH:mm:ss) modes exit $LASTEXITCODE"
    Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
  }
  if (-not (& $late "cold")) {
    $od = Join-Path $here "out\desk_cold"; New-Item -ItemType Directory -Force $od | Out-Null
    & (Join-Path $probes "K1456\s11\r11.ps1") -Root $Root -Port ($Port + 1) -Tags "m=$MasterDir,s=$ChangeDir" -Runs m:a4,s:a4,m:a4,s:a4,m:a4,s:a4 -Out $od -Cap 120 -Stamp "m=$MasterSha,s=$ChangeSha" *> (Join-Path $od "cold.log")
    "$(Get-Date -Format HH:mm:ss) cold exit $LASTEXITCODE"
  }
  $global:LASTEXITCODE = 0
  return
}
switch ($Part) {
  "cap" {
    $env:XQ = $null
    & (Join-Path $probes "K1745\a\cap_a.ps1") -Root $Root -Tags "m=$MasterDir,s=$ChangeDir" -Port $Port -Links A_4,L -OutName k1764_plain *> (Join-Path $out "cap_plain.log")
    "$(Get-Date -Format HH:mm:ss) cap plain exit $LASTEXITCODE"
    $env:XQ = "&gfx=nokhr"
    & (Join-Path $probes "K1745\a\cap_a.ps1") -Root $Root -Tags "m=$MasterDir,s=$ChangeDir" -Port $Port -Links A_4,L -OutName k1764_nokhr *> (Join-Path $out "cap_nokhr.log")
    "$(Get-Date -Format HH:mm:ss) cap nokhr exit $LASTEXITCODE"
    $env:XQ = $null
  }
  "cold" {
    & (Join-Path $probes "K1456\s11\r11.ps1") -Root $Root -Port $Port -Tags "m=$MasterDir,s=$ChangeDir" -Runs m:a4,s:a4,m:a4,s:a4,m:a4,s:a4 -Out $out -Cap 120 -Stamp "m=$MasterSha,s=$ChangeSha" *> (Join-Path $out "cold.log")
    "$(Get-Date -Format HH:mm:ss) cold exit $LASTEXITCODE"
  }
  "modes" {
    $prof = Join-Path $env:TEMP "k1764\prof-modes-$(Get-Date -Format HHmmss)"
    node (Join-Path $here "nokhr_modes.mjs") $out $prof $ModesBase *> (Join-Path $out "modes.log")
    "$(Get-Date -Format HH:mm:ss) modes exit $LASTEXITCODE"
    Remove-Item -LiteralPath $prof -Recurse -Force -ErrorAction SilentlyContinue
    Push-Location (Join-Path $here "..\..\..")
    npm.cmd test *> (Join-Path $out "npm_test.log")
    "$(Get-Date -Format HH:mm:ss) npm test exit $LASTEXITCODE"
    npm.cmd run build *> (Join-Path $out "npm_build.log")
    "$(Get-Date -Format HH:mm:ss) npm run build exit $LASTEXITCODE"
    Pop-Location
  }
}
$global:LASTEXITCODE = 0
