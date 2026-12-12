# K1456 S28: the measurement chain, each part under its own hold of the perf lock (one sequence < 25 min).
#  1. step1_28.ps1 -Tag s1b: SMT test (BB on one core's two siblings 0x3, two CCD0 cores 0x5, one core per CCD 0x1001)
#     and real cold loads of A_4 unpinned / GPU process on one logical per CCD0 core (0x555) / per core (0x555555).
#  2. S25's one25.mjs over pass B's one-part stubs (st28.mjs), two batches, 4 rounds, then sum25.mjs.
#   pwsh chain28.ps1 [-Skip1] [-Skip2]
param([switch]$Skip1, [switch]$Skip2, [int]$Rounds = 4)
$S = $PSScriptRoot; $K = "$S\.."; $root = (Resolve-Path "$S\..\..\..\..").Path; $O = "$S\out"
$lock = "$root\scripts\perf_lock.ps1"
if (-not $Skip1) {
  $c = "& '$S\step1_28.ps1' -Tag s1b -Runs 'BB:0x3;BB:0x5;BB:0x1001;real:a4;real:a4:0x555;real:a4:0x555555' -Rounds 2"
  pwsh -NoProfile -File $lock -Owner 'claude K1456 S28' -What 'step 1 SMT + pinned real loads' -Cmd $c -MaxWaitMin 30
}
if (-not $Skip2) {
  $st = "$O\stB"; $vs = "$O\app\vs.glsl"
  $b1 = 'base,gap,gapLoop,gapPiece,gapNamed,gapInh,gapDepth,winSl,inhAt,nearOn,cut,rzT,cornerMix,route,rim,ball,cornerArm,marker,fringe,overEdge,exLook'
  $b2 = 'base,paint,pulse,fx,walk,colourW,arc,tanS,lookQ,foot2,exAt,rvM,rd,keys,inSector'
  $l1 = ($b1 -split ',' | ForEach-Object { "$_=$st\$_.frag" }) -join ','
  $l2 = ($b2 -split ',' | ForEach-Object { "$_=$st\$_.frag" }) -join ','
  $c = "node '$K\s25\one25.mjs' '$vs' '$O\stB1.jsonl' $Rounds '$l1' *>> '$O\stB.log'; node '$K\s25\one25.mjs' '$vs' '$O\stB2.jsonl' $Rounds '$l2' *>> '$O\stB.log'"
  pwsh -NoProfile -File $lock -Owner 'claude K1456 S28' -What 'step 2 B stubs' -Cmd $c -MaxWaitMin 30
  node "$K\s25\sum25.mjs" "$O\stB1.jsonl"
  node "$K\s25\sum25.mjs" "$O\stB2.jsonl"
}
exit 0
