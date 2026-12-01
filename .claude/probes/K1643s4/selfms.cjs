const fs=require("fs");const p=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));
const dt=(p.endTime-p.startTime)/1000/p.samples.length;const self=new Map();const byId=new Map(p.nodes.map(n=>[n.id,n]));
const cnt=new Map();for(const s of p.samples)cnt.set(s,(cnt.get(s)||0)+1);
for(const [id,c] of cnt){const n=byId.get(id);const k=n.callFrame.functionName||"(anon)";self.set(k,(self.get(k)||0)+c)}
const tot=p.samples.length;console.log("ms",Math.round(tot*dt));
for(const [k,v] of [...self].sort((a,b)=>b[1]-a[1]).slice(0,+(process.argv[3]||12)))console.log(String(Math.round(v*dt)).padStart(6),k);
