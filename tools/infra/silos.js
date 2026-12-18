// Pulls every man_made=silo in the lower 48 from Overpass, in 4x4 degree tiles, as points.
// usage: node silos.js <outFile> [named]
//   named: instead, places whose name or tags say they are a grain elevator (catches elevators whose silos aren't mapped)
const fs = require('fs');
const OUT = process.argv[2];
const tiles = [];
for (let lat = 24; lat < 50; lat += 4) for (let lng = -125; lng < -66; lng += 4) tiles.push([lat, lng, lat + 4, lng + 4]);
const pts = fs.existsSync(OUT + '.part') ? JSON.parse(fs.readFileSync(OUT + '.part')) : { done: [], pts: [] };
(async () => {
  for (const t of tiles) {
    const key = t.join(',');
    if (pts.done.includes(key)) continue;
    const q = process.argv[3] === 'named'
      ? `[out:json][timeout:170];(nwr["name"~"grain elevator|elevator co|grain co|grain company|farmers elevator|co-?op elevator|cooperative elevator|grain terminal|grain marketing|elevator$",i](${key});nwr["industrial"="grain"](${key});nwr["building"="grain_silo"](${key}););out center tags;`
      : `[out:json][timeout:170];(nwr["man_made"="silo"](${key}););out center tags;`;
    let ok = false;
    for (let i = 0; i < 5 && !ok; i++) {
      try {
        const r = await fetch(['https://maps.mail.ru/osm/tools/overpass/api/interpreter','https://overpass-api.de/api/interpreter'][i%2], { method: 'POST', headers: { 'User-Agent': 'ProjectCapitalDataBuild/1.0', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) });
        if (r.ok) {
          const j = await r.json();
          for (const e of j.elements) {
            const c = e.center || e; if (c.lat == null) continue;
            const tg = e.tags || {};
            pts.pts.push([+c.lon.toFixed(5), +c.lat.toFixed(5), tg.name || tg.operator || '', (tg.crop || tg.content || '').slice(0, 20), +(tg.height || 0) || 0, e.type === 'way' ? 1 : 0]);
          }
          ok = true;
        } else await new Promise(r => setTimeout(r, 5000 * (i + 1)));
      } catch (e) { await new Promise(r => setTimeout(r, 5000 * (i + 1))); }
    }
    if (ok) { pts.done.push(key); fs.writeFileSync(OUT + '.part', JSON.stringify(pts)); console.log('tile', key, 'total', pts.pts.length); }
    else console.log('FAILED tile', key);
    await new Promise(r => setTimeout(r, 1000));
  }
  fs.writeFileSync(OUT, JSON.stringify(pts.pts));
  console.log('silos', pts.pts.length);
})();
