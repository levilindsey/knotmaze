const fs=require('fs');const dir='.claude/probes/K1637/out/base/';
for(const f of fs.readdirSync(dir).filter(f=>/^join_A_/.test(f))){const S=JSON.parse(fs.readFileSync(dir+f));
const byJ=new Map();for(const a of S.arms){if(a.kind!=='Th')continue;if(!/span|choice/.test(a.src))continue;const k=a.j;if(!byJ.has(k))byJ.set(k,[]);byJ.get(k).push(a);}
let n=0,half=0,both=0,bad=0,e112=0,e112bad=0;for(const [j,arr] of byJ){n++;const h=arr.filter(a=>a.latDist!==null&&a.latDist<0.75);if(h.length)half++;if(h.length>=2)both++;if(arr.some(a=>a.arcW!==null&&a.arcW<1))bad++;if(arr.some(a=>a.latDist!==null&&a.latDist<0.6)){e112++;if(arr.some(a=>a.arcW!==null&&a.arcW<1))e112bad++;}}
console.log(S.name,'spliceHostJ',n,'withHalfEdgeArm',half,'bothHalf',both,'withU1',bad,'on1.118edge',e112,'of which U1',e112bad);}
