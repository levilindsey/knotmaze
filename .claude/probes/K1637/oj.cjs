const fs=require('fs');const dir='.claude/probes/K1637/out/base/';
const t={};for(const f of fs.readdirSync(dir).filter(f=>/^join_A_/.test(f))){const S=JSON.parse(fs.readFileSync(dir+f));for(const a of S.arms){if(a.kind!=='Th'||a.latDist===null||a.latDist>0.75||a.arcW===null)continue;const k='oJ '+a.f.oJ.toFixed(2);t[k]=t[k]||[0,0,99];t[k][0]++;if(a.arcW<1)t[k][1]++;t[k][2]=Math.min(t[k][2],a.arcW);}}
for(const [k,[n,u,m]] of Object.entries(t).sort())console.log(k.padEnd(12),n,u,m);
