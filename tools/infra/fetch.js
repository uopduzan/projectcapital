// Downloads public US infrastructure layers (ArcGIS feature services) as raw GeoJSON pages.
// usage: node fetch.js <outDir> [only]
const fs = require('fs'), path = require('path');
const OUT = process.argv[2]; const ONLY = process.argv[3];
fs.mkdirSync(OUT, { recursive: true });
const NETL = 'https://arcgis.netl.doe.gov/server/rest/services/Hosted';
const DOT = 'https://geo.dot.gov/server/rest/services/Hosted';
const LAYERS = {
  hgl:        { url: NETL + '/EIA_pipeline_data/FeatureServer/0', fields: 'opername,pipename', off: 0.002 },
  products:   { url: NETL + '/EIA_pipeline_data/FeatureServer/1', fields: 'opername,pipename', off: 0.002 },
  crude:      { url: NETL + '/EIA_pipeline_data/FeatureServer/2', fields: 'opername,pipename', off: 0.002 },
  refineries: { url: NETL + '/Refineries/FeatureServer/0', fields: '*' },
  terminals:  { url: 'https://services5.arcgis.com/HDRa0B57OVrv2E1q/ArcGIS/rest/services/Petroleum_Terminals/FeatureServer/0', fields: '*' },
  interstates:{ url: DOT + '/HPMS_Interstates/FeatureServer/0', fields: 'route_number', off: 0.01 },
  rail:       { url: DOT + '/North_American_Class_1_Rail/FeatureServer/0', fields: '*', off: 0.01 },
  waterways:  { url: DOT + '/Marine_Highways_Dissolve_5_6_24/FeatureServer/0', fields: '*', off: 0.01 },
  ports:      { url: DOT + '/Major_Ports/FeatureServer/0', fields: '*' },
};
async function get(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url, { headers: { 'User-Agent': 'ProjectCapitalDataBuild/1.0' } }); if (r.ok) return await r.json(); }
    catch (e) { /* retry */ }
    await new Promise(r => setTimeout(r, 2000 * (i + 1)));
  }
  throw new Error('failed ' + url);
}
(async () => {
  for (const [k, L] of Object.entries(LAYERS)) {
    if (ONLY && ONLY !== k) continue;
    const file = path.join(OUT, k + '.geojson');
    if (fs.existsSync(file)) { console.log('have', k); continue; }
    const info = await get(L.url + '?f=json');
    const page = Math.min(info.maxRecordCount || 1000, 2000);
    const cnt = (await get(L.url + '/query?where=1%3D1&returnCountOnly=true&f=json')).count;
    const feats = [];
    const pages = []; for (let o = 0; o < cnt; o += page) pages.push(o);
    let done = 0;
    const worker = async () => { while (pages.length) { const o = pages.shift();
      const u = `${L.url}/query?where=1%3D1&outFields=${encodeURIComponent(L.fields)}&outSR=4326&resultOffset=${o}&resultRecordCount=${page}&orderByFields=${encodeURIComponent(info.objectIdField || 'objectid')}${L.off ? '&maxAllowableOffset=' + L.off : ''}&f=geojson`;
      const j = await get(u); feats.push(...(j.features || [])); done++; if (done % 10 === 0) console.log(k, done, '/', Math.ceil(cnt / page)); } };
    await Promise.all([worker(), worker(), worker(), worker()]);
    fs.writeFileSync(file, JSON.stringify({ type: 'FeatureCollection', features: feats }));
    console.log(k, 'count', cnt, 'got', feats.length, (fs.statSync(file).size / 1e6).toFixed(1) + 'MB');
  }
})();
