# K1680 s1: master (:5855, 2bc4dc994) vs branch (:5853) first drawn frames: D, A, L in-thread physics, then A, L with the physics worker (the channel).
$here = $PSScriptRoot
$env:K50_M = 'http://localhost:5855'; $env:K50_B = 'http://localhost:5853'
$env:PHW = ''; $env:K50_CASES = 'D,A,L'
& (Join-Path $here 'exact_px.ps1') -Out (Join-Path $here 'out\px0')
$env:PHW = '1'; $env:K50_CASES = 'A,L'
& (Join-Path $here 'exact_px.ps1') -Out (Join-Path $here 'out\px1')
$env:PHW = ''
