# K1713 s1 follow-up: q3.mjs on A_4 border at the dev server (5960), output to q3_<tag>.log. Usage: q3run.ps1 -Tag <t> [-Port 5960]
param([string]$Tag = 'dev', [int]$Port = 5960)
$d = $PSScriptRoot
Set-Location $d
node q3.mjs $Port "4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&tlk=border&rp=gf" *> "$d\q3_$Tag.log"
