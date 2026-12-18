// Builds the game's compact infrastructure files from the raw downloads.
// usage: node build.js <rawDir> <gameDataDir>
// out: infra_us.json (map layer: pipelines, refineries, terminals, ports, elevators, waterways)
//      net_us.json   (routing graph: highway, rail, pipeline and barge edges with simplified geometry)
const fs = require('fs'), path = require('path');
const RAW = process.argv[2], OUT = process.argv[3];
const rd = f => JSON.parse(fs.readFileSync(path.join(RAW, f)));
const r4 = v => Math.round(v * 1e4) / 1e4, r3 = v => Math.round(v * 1e3) / 1e3;
const kmBetween = (a, b) => { const r = Math.PI / 180, dl = (b[1] - a[1]) * r, dg = (b[0] - a[0]) * r, s = Math.sin(dl / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dg / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(s))); };
const lines = f => { const g = f.geometry; if (!g) return []; return g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []; };
function dp(pts, tol) { // Douglas-Peucker
  if (pts.length <= 2) return pts;
  let dmax = 0, idx = 0; const a = pts[0], b = pts[pts.length - 1];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], dx = b[0] - a[0], dy = b[1] - a[1];
    const t = dx || dy ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))) : 0;
    const d = Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
    if (d > dmax) { dmax = d; idx = i; }
  }
  if (dmax <= tol) return [a, b];
  return dp(pts.slice(0, idx + 1), tol).slice(0, -1).concat(dp(pts.slice(idx), tol));
}
const clean = s => String(s || '').replace(/&amp;/g, '&').trim();
const title = s => clean(s).toLowerCase().replace(/\b([a-z])/g, m => m.toUpperCase()).replace(/\b(Llc|Lp|Inc|Co|Usa|Us)\b/g, m => m.toUpperCase());

/* ---------- map layer ---------- */
const infra = { v: 1, built: new Date().toISOString().slice(0, 10), sources: 'EIA Energy Atlas via NETL; EIA-820 (2025); HIFLD petroleum terminals; USDOT NTAD; OpenStreetMap', pipelines: [], refineries: [], terminals: [], ports: [], elevators: [], waterways: [], ethanol: [], lanes: [], rail: [] };
const has = f => fs.existsSync(path.join(RAW, f));
for (const [kind, file] of [['crude', 'crude.geojson'], ['products', 'products.geojson'], ['hgl', 'hgl.geojson']]) {
  for (const f of rd(file).features) for (const l of lines(f)) {
    const c = dp(l, 0.003).map(p => [r4(p[0]), r4(p[1])]);
    if (c.length >= 2) infra.pipelines.push({ k: kind, op: title(f.properties.opername), n: clean(f.properties.pipename), c });
  }
}
const refs = rd('us_refineries.json').filter(s => s.ll);
infra.refineries = refs.map((s, i) => ({ id: 'rf' + i, name: `${title(s.city)} Refinery`, co: title(s.corp && s.corp !== s.co ? s.co : s.co), city: title(s.city), state: s.state, bpd: s.bpd, coker: s.coker, fcc: s.fcc, hcr: s.hcr, ll: [r4(s.ll[0]), r4(s.ll[1])] }));
for (const f of rd('terminals.geojson').features) {
  const p = f.properties; if (p.COUNTRY !== 'USA' || !/SERVICE/i.test(p.STATUS || '')) continue;
  infra.terminals.push({ name: title(p.NAME), city: title(p.CITY), state: p.STATE, type: title(p.TYPE), ll: [r4(p.LONGITUDE), r4(p.LATITUDE)] });
}
for (const f of rd('ports.geojson').features) { const p = f.properties; infra.ports.push({ name: clean(p.port_name), tons: p.total, ll: f.geometry.coordinates.map(r4) }); }
for (const f of rd('waterways.geojson').features) for (const l of lines(f)) { const c = dp(l, 0.01).map(p => [r3(p[0]), r3(p[1])]); if (c.length >= 2) infra.waterways.push({ n: clean(f.properties.route_name || f.properties.route_id || ''), c }); }

if (has('ethanol.geojson')) for (const f of rd('ethanol.geojson').features) {
  const p = f.properties; if (!f.geometry || /closed|idle/i.test(p.STATUS || '')) continue;
  infra.ethanol.push({ name: title(p.NAME), co: title(p.OWNER), city: title(p.CITY), state: p.STATE, mmgy: Math.round(+p.CURRENTCAP || +p.NAMEPLATE || 0), rail: title(p.RAILROAD), ll: f.geometry.coordinates.slice(0, 2).map(r4) });
}
// global shipping lanes (Benden 2022, CC BY 4.0)
if (has('shipping_lanes.geojson')) for (const f of rd('shipping_lanes.geojson').features) {
  const t = String(f.properties.Type || f.properties.type || 'Minor');
  for (const l of lines(f)) { const c = dp(l, t === 'Major' ? 0.04 : 0.06).map(p => [r3(p[0]), r3(p[1])]); if (c.length >= 2) infra.lanes.push({ t: t === 'Major' ? 3 : t === 'Middle' ? 2 : 1, c }); }
}
/* ---------- grain elevators: big silo clusters close to a rail line ---------- */
let railMain = [];
for (const f of rd('rail.geojson').features) { const p = f.properties; if (p.net !== 'M' || p.country !== 'US') continue; for (const l of lines(f)) railMain.push(l); }
const railGrid = new Map(); const RG = 0.05;
for (const l of railMain) for (const p of l) { const k = Math.floor(p[0] / RG) + ',' + Math.floor(p[1] / RG); if (!railGrid.has(k)) railGrid.set(k, []); railGrid.get(k).push(p); }
const nearRailKm = (lng, lat) => { let best = 1e9; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const p of railGrid.get((Math.floor(lng / RG) + dx) + ',' + (Math.floor(lat / RG) + dy)) || []) best = Math.min(best, kmBetween([lng, lat], p)); return best; };
if (fs.existsSync(path.join(RAW, 'silos.json'))) {
  const silos = rd('silos.json'); const G = 0.004; const grid = new Map();
  silos.forEach((s, i) => { const k = Math.floor(s[0] / G) + ',' + Math.floor(s[1] / G); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); });
  const seen = new Uint8Array(silos.length);
  for (let i = 0; i < silos.length; i++) {
    if (seen[i]) continue;
    const q = [i]; seen[i] = 1; const mem = [];
    while (q.length) { const j = q.pop(); mem.push(j); const s = silos[j], gx = Math.floor(s[0] / G), gy = Math.floor(s[1] / G);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const k of grid.get((gx + dx) + ',' + (gy + dy)) || []) if (!seen[k] && kmBetween(s, silos[k]) < 0.15) { seen[k] = 1; q.push(k); } }
    const named = mem.map(j => silos[j][2]).find(Boolean) || '';
    const grain = mem.some(j => /grain|corn|soy|wheat|maize/i.test(silos[j][3]));
    const lng = mem.reduce((a, j) => a + silos[j][0], 0) / mem.length, lat = mem.reduce((a, j) => a + silos[j][1], 0) / mem.length;
    const big = mem.length >= 6 || (mem.length >= 3 && (named || grain));
    if (!big) continue;
    const rail = nearRailKm(lng, lat);
    if (rail > 0.6 && !grain && !/grain|elevator|co-?op|cargill|adm|chs|bunge|andersons|scoular|gavilon|farmers/i.test(named)) continue;
    infra.elevators.push({ name: named ? title(named) : '', silos: mem.length, rail: rail <= 0.6, ll: [r4(lng), r4(lat)] });
  }
}

// named elevators (OSM places called "... Elevator", "Grain Co", co-ops) fill in where the silos aren't mapped
if (has('elev_named.json')) {
  let added = 0;
  for (const [lng, lat, name] of rd('elev_named.json')) {
    if (!name || /water|space|passenger|lift|freight elevator|elevator (pitch|shaft|repair)/i.test(name)) continue;
    if (infra.elevators.some(e => Math.abs(e.ll[0] - lng) < 0.02 && Math.abs(e.ll[1] - lat) < 0.02 && kmBetween(e.ll, [lng, lat]) < 1.2)) continue;
    const rail = nearRailKm(lng, lat);
    if (rail > 3) continue; // a commercial elevator sits on (or very near) the railroad
    infra.elevators.push({ name: title(name), silos: 0, rail: rail <= 0.6, ll: [r4(lng), r4(lat)] }); added++;
  }
  console.log('named elevators added', added);
}
/* ---------- routing graph ---------- */
// lines are snapped to a grid, split at junctions, chains of degree-2 nodes merged, geometry simplified
function buildNet(srcLines, mode, snap, tol) {
  const key = p => Math.round(p[0] / snap) + ',' + Math.round(p[1] / snap);
  const deg = new Map(), polys = [];
  for (const l of srcLines) {
    const c = []; let last = null;
    for (const p of l) { const k = key(p); if (k === last) continue; c.push([p[0], p[1], k]); last = k; }
    if (c.length < 2) continue;
    polys.push(c);
    for (let i = 0; i < c.length; i++) deg.set(c[i][2], (deg.get(c[i][2]) || 0) + (i === 0 || i === c.length - 1 ? 1 : 2));
  }
  // a point is a node when it ends a line or is shared by more than one line passing through
  const isNode = k => deg.get(k) !== 2;
  const edges = [];
  for (const c of polys) { let seg = [c[0]]; for (let i = 1; i < c.length; i++) { seg.push(c[i]); if (isNode(c[i][2]) || i === c.length - 1) { edges.push(seg); seg = [c[i]]; } } }
  // dedupe edges with the same end nodes (parallel tracks, both carriageways), keep the shorter
  const best = new Map();
  for (const e of edges) { const a = e[0][2], b = e[e.length - 1][2]; if (a === b) continue; const k = a < b ? a + '|' + b : b + '|' + a;
    let L = 0; for (let i = 1; i < e.length; i++) L += kmBetween(e[i - 1], e[i]);
    if (!best.has(k) || best.get(k).km > L) best.set(k, { a, b, km: L, g: e }); }
  return [...best.values()].map(e => ({ a: e.a, b: e.b, km: e.km, mode, g: dp(e.g.map(p => [p[0], p[1]]), tol) }));
}
function mergeChains(edges) { // join edges through nodes that only two edges of the same mode touch
  let changed = true;
  while (changed) {
    changed = false;
    const inc = new Map();
    edges.forEach((e, i) => { for (const n of [e.a, e.b]) { if (!inc.has(n)) inc.set(n, []); inc.get(n).push(i); } });
    const dead = new Set();
    for (const [n, list] of inc) {
      if (list.length !== 2) continue;
      const [i, j] = list; if (dead.has(i) || dead.has(j) || i === j) continue;
      const A = edges[i], B = edges[j]; if (A.mode !== B.mode) continue;
      const ga = A.b === n ? A.g : A.g.slice().reverse(), gb = B.a === n ? B.g : B.g.slice().reverse();
      const na = A.b === n ? A.a : A.b, nb = B.a === n ? B.b : B.a;
      if (na === nb) continue;
      edges[i] = { a: na, b: nb, km: A.km + B.km, mode: A.mode, g: ga.concat(gb.slice(1)) };
      dead.add(j); changed = true;
    }
    if (dead.size) edges = edges.filter((e, i) => !dead.has(i));
  }
  return edges;
}
const hwLines = [], railLines = [], pipeLines = { crude: [], products: [], hgl: [] }, waterLines = [];
// trucks route on the full major-road network (interstates, US routes, major state highways) when it's downloaded
for (const f of rd(has('nhs.geojson') ? 'nhs.geojson' : 'interstates.geojson').features) for (const l of lines(f)) hwLines.push(l);
for (const l of railMain) railLines.push(l);
for (const p of infra.pipelines) pipeLines[p.k].push(p.c);
for (const w of infra.waterways) waterLines.push(w.c);
let edges = [];
edges.push(...mergeChains(buildNet(hwLines, 'road', 0.01, 0.0035)));
edges.push(...mergeChains(buildNet(railLines, 'rail', 0.01, 0.015)));
for (const k of ['crude', 'products', 'hgl']) edges.push(...mergeChains(buildNet(pipeLines[k], 'pipe_' + k, 0.02, 0.005)));
edges.push(...mergeChains(buildNet(waterLines, 'water', 0.02, 0.02)));
// node table (mode-specific keys are kept apart: a road node and a rail node at the same spot are different nodes)
const nodeIdx = new Map(), nodes = [];
const nid = (mode, k, g) => { const kk = mode + ':' + k; if (!nodeIdx.has(kk)) { nodeIdx.set(kk, nodes.length); nodes.push([r3(g[0]), r3(g[1]), mode]); } return nodeIdx.get(kk); };
const E = edges.map(e => { const a = nid(e.mode, e.a, e.g[0]), b = nid(e.mode, e.b, e.g[e.g.length - 1]); return [a, b, Math.round(e.km * 10) / 10, e.mode, e.g.map(p => [r3(p[0]), r3(p[1])])]; });
// close gaps: the source segments often stop a little short of each other. Link every dead end (and, failing
// that, every node of a small piece) to the nearest node of another piece of the same network.
{
  const GAP = { road: 6, rail: 4, pipe_crude: 25, pipe_products: 25, pipe_hgl: 25, water: 40 };
  const parent = nodes.map((_, i) => i); const find = x => { while (parent[x] !== x) x = parent[x] = parent[parent[x]]; return x; };
  for (const e of E) parent[find(e[0])] = find(e[1]);
  const degree = new Array(nodes.length).fill(0); for (const e of E) { degree[e[0]]++; degree[e[1]]++; }
  const G = 0.1, grid = new Map(); nodes.forEach((n, i) => { const k = n[2] + Math.floor(n[0] / G) + ',' + Math.floor(n[1] / G); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); });
  let added = 0;
  for (let pass = 0; pass < 3; pass++) {
    const size = new Map(); nodes.forEach((_, i) => { const r = find(i); size.set(r, (size.get(r) || 0) + 1); });
    nodes.forEach((n, i) => {
      const lim = GAP[n[2]], r = find(i);
      if (degree[i] !== 1 && size.get(r) > 40) return;
      const span = Math.ceil(lim / 9 / G);
      let best = -1, bd = lim;
      for (let dx = -span; dx <= span; dx++) for (let dy = -span; dy <= span; dy++)
        for (const j of grid.get(n[2] + (Math.floor(n[0] / G) + dx) + ',' + (Math.floor(n[1] / G) + dy)) || []) {
          if (find(j) === r) continue; const d = kmBetween(n, nodes[j]); if (d < bd) { bd = d; best = j; } }
      if (best >= 0) { E.push([i, best, Math.round(bd * 1.2 * 10) / 10, n[2], [[n[0], n[1]], [nodes[best][0], nodes[best][1]]]]); degree[i]++; degree[best]++; parent[find(i)] = find(best); added++; }
    });
  }
  console.log('gap links', added);
}
// drop small fragments so a route always starts on a real network
{
  const parent = nodes.map((_, i) => i); const find = x => { while (parent[x] !== x) x = parent[x] = parent[parent[x]]; return x; };
  for (const e of E) parent[find(e[0])] = find(e[1]);
  const size = new Map(); nodes.forEach((_, i) => { const r = find(i); size.set(r, (size.get(r) || 0) + 1); });
  const keep = nodes.map((n, i) => size.get(find(i)) >= (n[2] === 'road' || n[2] === 'rail' ? 60 : 8));
  const remap = []; const kept = []; nodes.forEach((n, i) => { if (keep[i]) { remap[i] = kept.length; kept.push(n); } });
  const E2 = E.filter(e => keep[e[0]] && keep[e[1]]).map(e => [remap[e[0]], remap[e[1]], e[2], e[3], e[4]]);
  console.log('kept nodes', kept.length, 'of', nodes.length);
  nodes.length = 0; nodes.push(...kept); E.length = 0; E.push(...E2);
}
// main-line rail for the map layer: the merged rail edges
for (const e of E) if (e[3] === 'rail' && e[4].length >= 2) infra.rail.push(e[4]);
const modes = [...new Set(nodes.map(n => n[2]))];
const net = { v: 1, modes, nodes: nodes.map(n => [n[0], n[1], modes.indexOf(n[2])]), edges: E.map(e => [e[0], e[1], e[2], modes.indexOf(e[3]), e[4].flat()]) };

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'infra_us.json'), JSON.stringify(infra));
fs.writeFileSync(path.join(OUT, 'net_us.json'), JSON.stringify(net));
const sz = f => (fs.statSync(path.join(OUT, f)).size / 1e6).toFixed(2) + 'MB';
console.log('ethanol', infra.ethanol.length, 'lanes', infra.lanes.length, 'rail lines', infra.rail.length);
console.log('pipelines', infra.pipelines.length, 'refineries', infra.refineries.length, 'terminals', infra.terminals.length, 'ports', infra.ports.length, 'elevators', infra.elevators.length, 'waterways', infra.waterways.length);
const byMode = {}; for (const e of E) byMode[e[3]] = (byMode[e[3]] || 0) + 1;
console.log('net nodes', nodes.length, 'edges', E.length, JSON.stringify(byMode));
console.log('infra_us.json', sz('infra_us.json'), 'net_us.json', sz('net_us.json'));
