// Second batch of real data: the US major-road network (for truck routing), ethanol plants, global shipping lanes.
// usage: node fetch2.js <rawDir>
const fs = require('fs'), path = require('path');
const out = process.argv[2]; if (!out) { console.error('usage: node fetch2.js <rawDir>'); process.exit(1); }
const get = async (u, tries = 4) => {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(u); if (r.ok) return await r.text(); console.warn('http', r.status, u.slice(0, 120)); } catch (e) { console.warn('fail', e.message); }
    await new Promise(r => setTimeout(r, 2000 * (i + 1)));
  }
  throw new Error('gave up ' + u.slice(0, 120));
};
// page through an ArcGIS layer by objectid ranges, as GeoJSON in lng/lat
async function arcgis(base, where, fields, file, extra = '') {
  const ids = JSON.parse(await get(`${base}/query?where=${encodeURIComponent(where)}&returnIdsOnly=true&f=json`)).objectIds.sort((a, b) => a - b);
  console.log(file, ids.length, 'features');
  const feats = [];
  for (let i = 0; i < ids.length; i += 1000) {
    const chunk = ids.slice(i, i + 1000);
    const q = `${base}/query?where=${encodeURIComponent(`objectid>=${chunk[0]} AND objectid<=${chunk[chunk.length - 1]} AND (${where})`)}&outFields=${fields}&outSR=4326${extra}&f=geojson`;
    const j = JSON.parse(await get(q));
    feats.push(...j.features);
    if ((i / 1000) % 10 === 0) console.log(' ', file, feats.length);
  }
  fs.writeFileSync(path.join(out, file), JSON.stringify({ type: 'FeatureCollection', features: feats }));
}
// page with resultOffset (for layers that support it)
async function arcgisPaged(base, where, fields, file, extra = '', page = 2000) {
  const n = JSON.parse(await get(`${base}/query?where=${encodeURIComponent(where)}&returnCountOnly=true&f=json`)).count;
  console.log(file, n, 'features');
  const tmp = path.join(out, file + '.part.jsonl'); let have = 0;
  if (fs.existsSync(tmp)) have = fs.readFileSync(tmp, 'utf8').split('\n').filter(Boolean).length; // resume
  for (let off = have * page; off < n; off += page) {
    const j = JSON.parse(await get(`${base}/query?where=${encodeURIComponent(where)}&outFields=${fields}&outSR=4326${extra}&orderByFields=fid&resultOffset=${off}&resultRecordCount=${page}&f=geojson`));
    fs.appendFileSync(tmp, JSON.stringify(j.features) + '\n');
    if ((off / page) % 20 === 0) console.log(' ', file, off + j.features.length);
  }
  const feats = fs.readFileSync(tmp, 'utf8').split('\n').filter(Boolean).flatMap(l => JSON.parse(l));
  fs.writeFileSync(path.join(out, file), JSON.stringify({ type: 'FeatureCollection', features: feats })); fs.unlinkSync(tmp);
}
(async () => {
  // the full National Highway System (interstates, US routes, principal arterials), lower 48 only
  if (!fs.existsSync(path.join(out, 'nhs.geojson')))
    await arcgisPaged('https://geo.dot.gov/server/rest/services/Hosted/National_Highway_System_(20210815)/FeatureServer/0', "stfips<>'02' AND stfips<>'15'", 'fid,nhs,fclass,sign1', 'nhs.geojson', '&maxAllowableOffset=0.002&geometryPrecision=4');
  if (process.argv[3] === 'roads-only') return;
  const eth = await get('https://services5.arcgis.com/HDRa0B57OVrv2E1q/ArcGIS/rest/services/Ethanol_Plants/FeatureServer/0/query?where=1%3D1&outFields=NAME,CITY,STATE,STATUS,CURRENTCAP,NAMEPLATE,FEEDSTOCK,RAILROAD,OWNER&outSR=4326&f=geojson');
  fs.writeFileSync(path.join(out, 'ethanol.geojson'), eth); console.log('ethanol', JSON.parse(eth).features.length);
  const lanes = await get('https://raw.githubusercontent.com/newzealandpaul/Shipping-Lanes/main/data/Shipping_Lanes_v1.geojson');
  fs.writeFileSync(path.join(out, 'shipping_lanes.geojson'), lanes); console.log('lanes', JSON.parse(lanes).features.length);
})().catch(e => { console.error(e); process.exit(1); });
