# K1139 flip follow-up: master vs master control and master vs branch, gf stills (no move) on A_4 and D_1
param([string]$Out = "out\ctl", [string]$Links = "A_4,D_1", [string]$Tags = "m=http://localhost:5966 n=http://localhost:5968 b=http://localhost:5967")
$env:LINKS = $Links; $env:RENDERERS = "gf"
& node ..\lighton\stills.mjs $Out "$env:TEMP\k1139flip-prof2" @($Tags -split ' ')
