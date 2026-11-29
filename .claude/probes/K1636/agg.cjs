const fs=require('fs');const pre=process.argv[2];const files=pre?fs.readdirSync('out').filter(d=>d.startsWith(pre+'_g')&&!d.includes('.')).map(d=>'out/'+d+'/census.json'):['out/t0/census.json',...fs.readdirSync('out').filter(d=>d.startsWith('base_')).map(d=>'out/'+d+'/census.json')];
let rows=[];for(const f of files)rows.push(...JSON.parse(fs.readFileSync(f)).rows);
const grp=(r)=>(r.shared?'S':'n')+(r.same?'same':'diff')+' '+r.ends;
const g={};
for(const r of rows){const k=(r.name[0]==='A'?'A ':r.name[0]==='D'?'D ':'L ')+grp(r);g[k]=g[k]||{n:0,crowd:0,near:0,min:9};g[k].n++;if(r.crowded)g[k].crowd++;if(r.minSetR<r.w/2+0.05)g[k].near++;g[k].min=Math.min(g[k].min,r.minSetR);}
for(const k of Object.keys(g).sort())console.log(k.padEnd(18),JSON.stringify(g[k]));
console.log('crowded rows:');for(const r of rows.filter(r=>r.crowded))console.log(r.name,r.kind,r.same,r.ends,r.len,r.sharedX,r.latR,r.setR);

for(const L of ['A','D','L']){const rs=rows.filter(r=>r.name[0]===L);console.log('total',L,'rows',rs.length,'crowded',rs.filter(r=>r.crowded).length,'near',rs.filter(r=>r.minSetR<r.w/2+0.05).length,'mazes',new Set(rs.map(r=>r.name)).size);}
