const fs=require('fs');const dir='.claude/probes/K1637/out/base/';
const preds={lat056:a=>a.latDist<0.6, border:a=>a.latDist<0.6||a.f.xAng>0.1, twist:a=>a.f.twist, obl6:a=>a.f.xAng>0.5, l56orTw:a=>a.latDist<0.6||a.f.twist};
for(const [pn,pr] of Object.entries(preds)){let line=pn.padEnd(8);let tb=0,tc=0;
for(const f of fs.readdirSync(dir).filter(f=>/^join_A_/.test(f)).sort()){const S=JSON.parse(fs.readFileSync(dir+f));
const byJ=new Map();for(const a of S.arms){if(a.kind!=='Th'||!/span|choice/.test(a.src))continue;if(!byJ.has(a.j))byJ.set(a.j,[]);byJ.get(a.j).push(a);}
let bad=0,cov=0,nJ=0,banJ=0;for(const [j,arr] of byJ){nJ++;const hit=arr.some(a=>a.latDist!==null&&a.latDist<0.75&&a.f&&a.f.first==='x'&&pr(a));if(hit)banJ++;for(const a of arr){if(a.arcW!==null&&a.arcW<1){bad++;if(a.latDist<0.75&&pr(a))cov++;}}}
tb+=bad;tc+=cov;line+=` ${S.name.slice(2)}:${cov}/${bad} ban${banJ}/${nJ}`;}
console.log(line,' total',tc+'/'+tb);}
