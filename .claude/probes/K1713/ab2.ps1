$q = '4.FGH1HtvQeDjm6e4BII&xp=off&am=instant&gfh=1&tlk=border&rp=gf'
foreach ($pt in 5961, 5962, 5961, 5962) { node 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1713-s1\.claude\probes\K1713\q2.mjs' $pt $q *>> 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1713-s1\.claude\probes\K1713\q2_ab.log'; "port $pt exit $LASTEXITCODE $(Get-Date -Format HH:mm:ss)" | Out-File 'C:\Users\lsl\Repositories\knotmaze\.claude\worktrees\k1713-s1\.claude\probes\K1713\q2_ab.log' -Append -Encoding ascii }
exit 0
