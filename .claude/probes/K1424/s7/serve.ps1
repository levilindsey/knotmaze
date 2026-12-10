# K1424 s3 (s6 copy, builds under $env:TEMP\k1424s7): serve a built folder under $env:TEMP\k1424s4 on a port (vite preview, strict port), in the foreground.
#   pwsh serve.ps1 -Port 5950 -Build 3529e02f4
param([int]$Port, [string]$Build)
$wt = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..\..')).Path
Set-Location $wt
npx vite preview --outDir (Join-Path $env:TEMP "k1424s7\$Build") --port $Port --strictPort
