// Join EIA-820 refinery capacities with locations: geocode city (Nominatim), snap to the nearest NETL refinery point.
const fs=require('fs');const R=process.argv[2];
const rows=require(R+'/refcap.json').slice(1);
const sites={};
for(const x of rows){const k=x.D+'|'+x.G+'|'+x.F;const s=sites[k]=sites[k]||{co:x.D,corp:x.A,city:x.G,state:x.F,padd:x.H,bpd:0,coker:0,fcc:0,hcr:0,reform:0};
 if(/Atmospheric Crude Distillation Capacity \(barrels per calendar day\)/.test(x.J)&&x.I==='OPERATING CAPACITY')s.bpd=x.K;
 if(/Atmospheric Crude Distillation Capacity \(barrels per calendar day\)/.test(x.J)&&x.I==='TOTAL OPERABLE CAPACITY')s.oper=x.K;
 if(/Current Year/.test(x.J)&&/stream|steam/.test(x.J)){if(/COKING/.test(x.I))s.coker+=x.K;if(/CAT CRACKING: FRESH/.test(x.I))s.fcc+=x.K;if(/HYDROCRACKING/.test(x.I))s.hcr+=x.K;if(/CAT REFORMING/.test(x.I))s.reform+=x.K;}}
const list=Object.values(sites).map(s=>({...s,bpd:s.bpd||s.oper||0})).filter(s=>s.bpd>0);
const netl=JSON.parse(fs.readFileSync(R+'/refineries.geojson')).features.filter(f=>/United States/.test(f.properties.md_country)).map(f=>f.geometry.coordinates);
const cache=fs.existsSync(R+'/geocode.json')?require(R+'/geocode.json'):{};
const km=(a,b)=>{const r=Math.PI/180,dl=(b[1]-a[1])*r,dg=(b[0]-a[0])*r,s=Math.sin(dl/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin(dg/2)**2;return 12742*Math.asin(Math.sqrt(s));};
(async()=>{for(const s of list){const q=s.city+', '+s.state+', USA';
 if(!cache[q]){const u='https://nominatim.openstreetmap.org/search?format=json&limit=1&q='+encodeURIComponent(q);
  const r=await fetch(u,{headers:{'User-Agent':'ProjectCapitalDataBuild/1.0'}});const j=await r.json();cache[q]=j[0]?[+j[0].lon,+j[0].lat]:null;fs.writeFileSync(R+'/geocode.json',JSON.stringify(cache));await new Promise(r=>setTimeout(r,1100));}
 const g=cache[q];if(!g){s.ll=null;continue;}
 let best=null,bd=1e9;for(const p of netl){const d=km(g,p);if(d<bd){bd=d;best=p;}}
 s.ll=bd<20?best:g;s.snapped=bd<20;}
 fs.writeFileSync(R+'/us_refineries.json',JSON.stringify(list));
 console.log('sites',list.length,'located',list.filter(s=>s.ll).length,'snapped',list.filter(s=>s.snapped).length,'total bpd',list.reduce((a,s)=>a+s.bpd,0));
 console.log(list.sort((a,b)=>b.bpd-a.bpd).slice(0,8).map(s=>s.city+' '+s.state+' '+s.bpd+' '+(s.ll||[]).map(v=>v.toFixed(3))).join('\n'));})();
