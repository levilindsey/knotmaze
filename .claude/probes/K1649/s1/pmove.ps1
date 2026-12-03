# K1649 s1: what still moves at rest on a build (live clocks): L with the fog (its wobble, outside the pulses' clip)
# and L with the home fade moved (fadeLength * 1.6, gfh=1). One pmove.mjs run each. Call it under scripts/perf_lock.ps1.
#   & .\pmove.ps1 [-Base http://localhost:5861] [-Tag b] [-Out <dir>]
param([string]$Base = "http://localhost:5861", [string]$Tag = "b", [string]$Out = "")
$here = $PSScriptRoot
if (-not $Out) { $Out = Join-Path $here "out\move" }
New-Item -ItemType Directory -Force $Out | Out-Null
$prof = Join-Path $env:TEMP "k1649s1-prof-exact"
$L = "3.FCBQ1H6L4-6NPbeg8HHN09w&rp=gf&gfh=1&snd=none"
$env:FADE = "0"
"== fog $Tag $(Get-Date -Format HH:mm:ss)"
node "$here\pmove.mjs" $Base "$L&xp=fog" $prof (Join-Path $Out "fog_$Tag.json") 2>&1
$env:FADE = "1"
"== fade $Tag $(Get-Date -Format HH:mm:ss)"
node "$here\pmove.mjs" $Base $L $prof (Join-Path $Out "fade_$Tag.json") 2>&1
Remove-Item Env:FADE -ErrorAction SilentlyContinue
"done $(Get-Date -Format HH:mm:ss)"
