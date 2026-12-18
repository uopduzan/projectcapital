/* ============================================================================
   PROPERTY: ownership pins on the map, land estates (neighbouring plots grouped
   under one label), and industrial zones (farm, mine, oil field, forest,
   factory, power) that you drag out on land you own, upgrade through tiers,
   and see built in 3D. Loaded before the main script; everything here runs
   only when called, so it uses the game's globals (S, map, THREE...) lazily.
   ============================================================================ */

/* ---------- 1. icons and styles ---------- */
const PROP_ICONS = {
  cart: '<path d="M4 5h2l2 10h10l2-7H7"/><circle cx="9" cy="19" r="1.6"/><circle cx="17" cy="19" r="1.6"/>',
  land: '<path d="M3 18l5-9 4 6 3-4 6 7z"/><path d="M3 21h18"/>',
  farm: '<path d="M12 21V11"/><path d="M12 13c-4 0-6-3-6-7 4 0 6 3 6 7zM12 11c0-4 2-7 6-7 0 4-2 7-6 7z"/>',
  mine: '<path d="M14 4c3 0 6 2 7 5-3-1-6-1-9 0"/><path d="M12 9 4 20"/><path d="M10 4C7 4 4 6 3 9c3-1 6-1 9 0"/>',
  oil: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
  forest: '<path d="M12 3 6 12h3l-4 6h14l-4-6h3z"/><path d="M12 18v3"/>',
  industry: '<path d="M3 21V11l5 3V11l5 3V7l8 4v10z"/><path d="M3 21h18"/>',
  power: '<path d="M13 2 5 14h6l-1 8 8-12h-6z"/>'
};
function propIco(name, style = '') {
  return `<svg class="i" viewBox="0 0 24 24"${style ? ` style="${style}"` : ''}>${PROP_ICONS[name] || PROP_ICONS.land}</svg>`;
}
(function injectPropertyStyles() {
  const css = `
  #map-pins { position: fixed; inset: 0; pointer-events: none; z-index: 3; overflow: hidden; }
  .mp { position: absolute; left: 0; top: 0; will-change: transform; pointer-events: auto; cursor: pointer;
    display: flex; flex-direction: column; align-items: center; }
  .mp-b { display: flex; align-items: center; gap: 7px; padding: 4px 11px 4px 4px; border-radius: 999px;
    background: var(--bg-panel); border: 1px solid var(--border); box-shadow: 0 4px 14px rgba(16, 30, 45, .2);
    backdrop-filter: blur(10px) saturate(1.3); -webkit-backdrop-filter: blur(10px) saturate(1.3);
    font: 600 12px var(--font); color: var(--text); white-space: nowrap; transition: transform .12s; }
  .mp:hover .mp-b { transform: translateY(-2px); }
  .mp-i { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; background: var(--accent); color: #fff; flex: none; }
  .mp-i svg.i { width: 14px; height: 14px; stroke: #fff; stroke-width: 2; }
  .mp-t b { display: block; font-size: 12px; line-height: 1.2; max-width: 170px; overflow: hidden; text-overflow: ellipsis; font-weight: 700; }
  .mp-t small { display: block; font-size: 10.5px; line-height: 1.2; color: var(--text-muted); font-weight: 600; }
  .mp-t small.up { color: var(--green); }
  .mp-tail { width: 2px; height: 10px; background: var(--accent); }
  .mp-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); border: 2px solid #fff; box-shadow: 0 1px 4px rgba(0,0,0,.3); margin-top: -1px; }
  .mp.other { opacity: .88; }
  .mp.other .mp-b { padding: 2px 9px 2px 2px; font-size: 11px; box-shadow: 0 2px 8px rgba(16, 30, 45, .14); }
  .mp:not(.other) .mp-b { border-color: var(--accent); }
  .mp.other .mp-i { width: 18px; height: 18px; background: #8a97a3; }
  .mp.other .mp-i svg.i { width: 11px; height: 11px; }
  .mp.other .mp-t b { font-size: 11px; font-weight: 600; max-width: 150px; }
  .mp.other .mp-tail, .mp.other .mp-dot { background: #8a97a3; }
  .mp.other .mp-tail { height: 6px; }
  .mp.cluster .mp-i { width: auto; min-width: 24px; padding: 0 6px; border-radius: 12px; font: 800 12px var(--font); }
  .mp.z-farm .mp-i, .mp.z-farm .mp-tail, .mp.z-farm .mp-dot { background: #5f9a2e; }
  .mp.z-mine .mp-i, .mp.z-mine .mp-tail, .mp.z-mine .mp-dot { background: #8d6e63; }
  .mp.z-oil .mp-i, .mp.z-oil .mp-tail, .mp.z-oil .mp-dot { background: #37474f; }
  .mp.z-forest .mp-i, .mp.z-forest .mp-tail, .mp.z-forest .mp-dot { background: #2e7d32; }
  .mp.z-industry .mp-i, .mp.z-industry .mp-tail, .mp.z-industry .mp-dot { background: #6d5bd0; }
  .mp.z-power .mp-i, .mp.z-power .mp-tail, .mp.z-power .mp-dot { background: #e0a100; }
  .mp.z-land .mp-i, .mp.z-land .mp-tail, .mp.z-land .mp-dot { background: #b86e00; }
  #zone-bar { position: fixed; top: 74px; left: 50%; transform: translateX(-50%); z-index: 27; display: none; align-items: center; gap: 10px;
    padding: 8px 8px 8px 14px; border-radius: 999px; font: 600 13px var(--font); }
  #zone-bar.open { display: flex; }
  #zone-bar .zb-i { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; color: #fff; }
  #zone-bar .zb-i svg.i { width: 15px; height: 15px; stroke: #fff; }
  body.zoning #map, body.zoning #map canvas { cursor: crosshair !important; }
  .zt-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 8px; }
  .zt-btn { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 9px 4px; border-radius: 12px; border: 1px solid var(--border);
    background: var(--bg-card); color: var(--text); font: 600 11.5px var(--font); cursor: pointer; }
  .zt-btn:hover:not([disabled]) { border-color: var(--accent); }
  .zt-btn[disabled] { opacity: .45; cursor: not-allowed; }
  .zt-btn .zb-i { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; }
  .zt-btn .zb-i svg.i { width: 16px; height: 16px; stroke: #fff; }
  .zt-btn small { font-weight: 500; color: var(--text-muted); font-size: 10px; }
  .zone-row { display: flex; align-items: center; gap: 9px; padding: 8px; border-radius: 12px; border: 1px solid var(--border); background: var(--bg-card); margin-top: 6px; cursor: pointer; }
  .zone-row:hover { border-color: var(--accent); }
  .zone-row .zb-i { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; flex: none; }
  .zone-row .zb-i svg.i { width: 15px; height: 15px; stroke: #fff; }
  .zone-row div { flex: 1; min-width: 0; font-size: 12.5px; }
  .zone-row span { display: block; font-size: 11px; color: var(--text-muted); }
  .ztree { margin-top: 10px; }
  .ztree-step { display: flex; gap: 10px; position: relative; padding-bottom: 10px; }
  .ztree-step::before { content: ''; position: absolute; left: 11px; top: 24px; bottom: 0; width: 2px; background: var(--border-strong); }
  .ztree-step:last-child::before { display: none; }
  .ztree-dot { width: 24px; height: 24px; border-radius: 50%; border: 2px solid var(--border-strong); background: var(--bg-card); flex: none;
    display: grid; place-items: center; font: 800 11px var(--font); color: var(--text-muted); z-index: 1; }
  .ztree-step.done .ztree-dot { background: var(--green); border-color: var(--green); color: #fff; }
  .ztree-step.next .ztree-dot { border-color: var(--accent); color: var(--accent); }
  .ztree-body { flex: 1; font-size: 12.5px; }
  .ztree-body b { display: block; }
  .ztree-body span { display: block; color: var(--text-muted); font-size: 11.5px; margin: 1px 0 5px; }
  .zbranch { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .zbranch > div { border: 1px solid var(--border); border-radius: 12px; padding: 8px; font-size: 11.5px; background: var(--bg-card); }
  .zbranch > div.chosen { border-color: var(--green); }
  .zbranch b { display: block; font-size: 12px; }
  .zbranch span { display: block; color: var(--text-muted); margin: 2px 0 6px; }
  .rbar { display: flex; align-items: center; gap: 8px; font-size: 11.5px; margin-top: 4px; }
  .rbar > span:first-child { width: 86px; flex: none; }
  .rbar i { flex: 1; height: 6px; border-radius: 3px; background: var(--bg-input); overflow: hidden; position: relative; }
  .rbar i::after { content: ''; position: absolute; inset: 0; width: var(--w); background: var(--c, var(--accent)); border-radius: 3px; }
  .rbar > span:last-child { width: 62px; text-align: right; color: var(--text-muted); }
  .ztoggle { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; margin-top: 6px; }
  @media (pointer: coarse) { .mp-t b { max-width: 120px; } #zone-bar { top: auto; bottom: 150px; } }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();

/* ---------- 2. small helpers ---------- */
const PC = () => (typeof polygonClipping !== 'undefined' ? polygonClipping : null);
function ringAreaM2(ring) {
  if (!ring || ring.length < 3) return 0;
  const lat0 = ring[0][1] * Math.PI / 180, mLat = 111132.92, mLng = 111412.84 * Math.cos(lat0);
  let a = 0;
  for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; a += p[0] * mLng * q[1] * mLat - q[0] * mLng * p[1] * mLat; }
  return Math.abs(a) / 2;
}
function multiAreaM2(mp) { let a = 0; for (const poly of mp || []) { a += ringAreaM2(poly[0]); for (let i = 1; i < poly.length; i++) a -= ringAreaM2(poly[i]); } return Math.max(0, a); }
function pointInRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function pointInMulti(x, y, mp) {
  for (const poly of mp) { if (!pointInRing(x, y, poly[0])) continue; let hole = false; for (let i = 1; i < poly.length; i++) if (pointInRing(x, y, poly[i])) { hole = true; break; } if (!hole) return true; }
  return false;
}
function multiBBox(mp) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const poly of mp) for (const q of poly[0]) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }
  return [x0, y0, x1, y1];
}
// a good spot inside a shape for a label or a farmyard: the sample point furthest from the edges
function poleOf(mp) {
  const [x0, y0, x1, y1] = multiBBox(mp);
  let best = null, bestD = -1;
  const N = 10;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    const x = x0 + (x1 - x0) * (i + 0.5) / (N + 1), y = y0 + (y1 - y0) * (j + 0.5) / (N + 1);
    if (!pointInMulti(x, y, mp)) continue;
    let d = Infinity;
    for (const poly of mp) for (const ring of poly) for (let k = 0; k < ring.length - 1; k++) d = Math.min(d, segDist(x, y, ring[k], ring[k + 1]));
    if (d > bestD) { bestD = d; best = [x, y]; }
  }
  return best || [mp[0][0][0][0], mp[0][0][0][1]];
}
function segDist(x, y, a, b) {
  const k = Math.cos(y * Math.PI / 180);
  const ax = (a[0] - x) * k, ay = a[1] - y, bx = (b[0] - x) * k, by = b[1] - y;
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L)) : 0;
  return Math.hypot(ax + dx * t, ay + dy * t) * 111132;
}
function hash01(x, y) { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
function vnoise(lng, lat, scale, seed) {
  const x = lng / scale + seed * 17.31, y = lat / scale + seed * 9.17;
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, s = t => t * t * (3 - 2 * t);
  const a = hash01(xi, yi), b = hash01(xi + 1, yi), c = hash01(xi, yi + 1), d = hash01(xi + 1, yi + 1);
  return a + (b - a) * s(xf) + (c - a) * s(yf) + (a - b - c + d) * s(xf) * s(yf);
}
const ACRE = 4046.86;
function absHour() { const E = S.econ; return E ? E.day * 24 + E.hour + (S.sim.lastMinuteAcc % 1 || 0) : 0; }

/* ---------- 3. what's in the ground: a survey reads this ---------- */
const RESOURCES = [
  // id, seed, common threshold (higher = rarer), producer tag that makes it likelier nearby
  { id: 'iron_ore', seed: 1, th: 0.68, tag: 'steel' }, { id: 'coal', seed: 2, th: 0.66, tag: 'steel' },
  { id: 'copper_ore', seed: 3, th: 0.72, tag: 'mine' }, { id: 'bauxite', seed: 4, th: 0.74, tag: 'mine' },
  { id: 'quartz', seed: 5, th: 0.7, tag: 'tech' }, { id: 'marble', seed: 6, th: 0.74, tag: 'city' },
  { id: 'zinc_ore', seed: 7, th: 0.76, tag: 'mine' }, { id: 'lithium_ore', seed: 8, th: 0.82, tag: 'mine' },
  { id: 'silver_ore', seed: 9, th: 0.84, tag: 'mine' }, { id: 'gold_ore', seed: 10, th: 0.87, tag: 'mine' },
  { id: 'crude_oil', seed: 11, th: 0.72, tag: 'oil' }
];
function regionTagsNear(lng, lat) {
  const tags = new Set();
  for (const r of (window.ECON ? ECON.REGIONS : [])) {
    const km = Math.hypot((r.lng - lng) * 111 * Math.cos(lat * Math.PI / 180), (r.lat - lat) * 111);
    if (km < 650) r.tags.forEach(t => tags.add(t));
  }
  return tags;
}
// richness 0 (nothing) .. 1.5 (very rich), the same for everyone at a given spot
function resourcesAt(lng, lat) {
  const tags = regionTagsNear(lng, lat), out = {};
  for (const r of RESOURCES) {
    const n = 0.65 * vnoise(lng, lat, 0.06, r.seed) + 0.35 * vnoise(lng, lat, 0.013, r.seed + 40);
    const th = r.th - (tags.has(r.tag) ? 0.08 : 0);
    out[r.id] = n > th ? Math.min(1.5, (n - th) / (1 - th) * 2.4) : 0;
  }
  return out;
}
function richWord(v) { return v <= 0.02 ? 'none' : v < 0.25 ? 'trace' : v < 0.6 ? 'modest' : v < 1 ? 'rich' : 'very rich'; }
function climateAt(lat, farmland) { return Math.max(0.3, Math.min(1.2, 1.2 - Math.abs(Math.abs(lat) - 38) / 35)) * (farmland ? 1.1 : 0.85); }
function sunAt(lat) { return Math.max(0.45, 1.25 - Math.abs(lat) / 70); }
function windAt(lng, lat) { return 0.6 + 0.8 * vnoise(lng, lat, 0.2, 31); }

/* ---------- 4. zone types and their upgrade trees ----------
   gross: $ of output per acre per game day at reference prices (extraction types);
   tput: $ of output per acre per game day a processing zone can handle;
   cost: $ per acre to build that step; staff: workers per acre; kwh: power drawn per acre per game hour. */
const ZONE_TYPES = {
  farm: { name: 'Farm', color: '#5f9a2e', icon: 'farm', kind: 'extract', products: ['wheat', 'corn', 'soybeans', 'tomato', 'cotton'],
    blurb: 'Crops on open land. Yields depend on the climate.',
    tiers: [
      { n: 'Open field', cost: 1800, gross: 55, staff: 0.02, kwh: 0.2, d: 'Seasonal crops on open ground' },
      { n: 'Irrigated', cost: 3200, gross: 95, staff: 0.025, kwh: 1, d: 'Centre-pivot irrigation for steady yields' },
      { n: 'Mechanised', cost: 6500, gross: 150, staff: 0.015, kwh: 1.5, d: 'Combines and grain silos: fewer hands, more grain' }],
    branches: [
      { id: 'greenhouse', n: 'Greenhouse complex', cost: 55000, gross: 700, staff: 0.25, kwh: 12, products: ['tomato', 'mushroom'], d: 'Glasshouses grow high-value produce all year' },
      { id: 'ranch', n: 'Ranch', cost: 9000, tput: 320, staff: 0.03, kwh: 0.8, machine: 'ranch', d: 'Feed corn and soy to a herd for milk or beef' }] },
  mine: { name: 'Mine', color: '#8d6e63', icon: 'mine', kind: 'extract', needs: 'ore',
    blurb: 'Digs ore a survey has found. The deposit runs down over time.',
    tiers: [
      { n: 'Surface dig', cost: 12000, gross: 380, staff: 0.25, kwh: 6, d: 'Excavators work the top of the deposit' },
      { n: 'Open pit', cost: 30000, gross: 800, staff: 0.35, kwh: 14, d: 'Benched pit, haul trucks and a headframe' },
      { n: 'Processing plant', cost: 65000, gross: 1400, staff: 0.4, kwh: 28, d: 'Crushers and conveyors on site' }],
    branches: [
      { id: 'shaft', n: 'Deep shaft', cost: 120000, gross: 2100, staff: 0.5, kwh: 40, deplete: 0.6, d: 'Reaches deep ore, so the deposit lasts much longer' },
      { id: 'strip', n: 'Strip mine', cost: 80000, gross: 2600, staff: 0.35, kwh: 34, deplete: 1.8, d: 'Strips the deposit fast for big early output' }] },
  oil: { name: 'Oil field', color: '#37474f', icon: 'oil', kind: 'extract', needs: 'oil', products: ['crude_oil'],
    blurb: 'Pumps crude where a survey finds oil. Wells decline over time.',
    tiers: [
      { n: 'Wildcat well', cost: 15000, gross: 500, staff: 0.1, kwh: 4, d: 'A few test wells' },
      { n: 'Pumpjack field', cost: 35000, gross: 1100, staff: 0.15, kwh: 9, d: 'Rows of pumpjacks and storage tanks' },
      { n: 'Gathering station', cost: 70000, gross: 1800, staff: 0.18, kwh: 16, d: 'Pipelines collect every well into one station' }],
    branches: [
      { id: 'frack', n: 'Fracking', cost: 110000, gross: 2900, staff: 0.2, kwh: 30, deplete: 1.8, d: 'Big output now, but the field drains fast' },
      { id: 'flood', n: 'Waterflood', cost: 90000, gross: 2200, staff: 0.2, kwh: 22, deplete: 0.5, d: 'Water pushes oil to the wells; the field lasts far longer' }] },
  forest: { name: 'Forest', color: '#2e7d32', icon: 'forest', kind: 'extract', products: ['timber'],
    blurb: 'Grows and cuts timber. It regrows, so it never runs out.',
    tiers: [
      { n: 'Woodlot', cost: 800, gross: 30, staff: 0.01, kwh: 0, d: 'Selective cutting of existing trees' },
      { n: 'Managed forest', cost: 1800, gross: 55, staff: 0.015, kwh: 0.2, d: 'Replanting and thinning cycles' },
      { n: 'Logging camp', cost: 4500, gross: 95, staff: 0.03, kwh: 0.5, d: 'Skidders, a log yard and trucks' }],
    branches: [
      { id: 'sawmill', n: 'Sawmill', cost: 12000, gross: 95, staff: 0.05, kwh: 3, saw: true, d: 'Saws your own timber into lumber on site' },
      { id: 'plantation', n: 'Tree plantation', cost: 7000, gross: 150, staff: 0.02, kwh: 0.3, d: 'Fast-growing rows for the highest timber yield' }] },
  industry: { name: 'Factory', color: '#6d5bd0', icon: 'industry', kind: 'process',
    blurb: 'Runs a production line: buys or uses inputs and makes goods.',
    tiers: [
      { n: 'Workshop', cost: 25000, tput: 2000, staff: 0.8, kwh: 8, d: 'Small sheds and a loading yard' },
      { n: 'Factory', cost: 60000, tput: 5000, staff: 1.6, kwh: 20, d: 'Full production halls' },
      { n: 'Industrial park', cost: 140000, tput: 11000, staff: 3, kwh: 45, d: 'Several halls, warehouses and rail sidings' }],
    branches: [
      { id: 'auto', n: 'Automated', cost: 220000, tput: 15000, staff: 1.2, kwh: 70, d: 'Robots: far fewer workers, more power' },
      { id: 'heavy', n: 'Heavy industry', cost: 260000, tput: 22000, staff: 4, kwh: 110, d: 'The biggest output, with big crews and power bills' }] },
  power: { name: 'Power plant', color: '#e0a100', icon: 'power', kind: 'power', products: ['solar', 'wind', 'gas'],
    blurb: 'Sells electricity to the local grid.',
    tiers: [
      { n: 'Small array', cost: 8000, mult: 1, staff: 0.01, d: 'A starter installation' },
      { n: 'Power station', cost: 15000, mult: 1.6, staff: 0.012, d: 'Grid connection and more capacity' },
      { n: 'Utility scale', cost: 26000, mult: 2.4, staff: 0.012, d: 'Full utility-grade output' }],
    branches: [
      { id: 'storage', n: 'Battery storage', cost: 40000, mult: 3.3, staff: 0.015, d: 'Stores power and sells it when prices peak' },
      { id: 'grid', n: 'Substation', cost: 30000, mult: 3.0, staff: 0.01, d: 'Direct high-voltage link: steady extra output' }] }
};
const POWER_KINDS = { solar: { n: 'Solar', kwhAcre: 40 }, wind: { n: 'Wind', kwhAcre: 14 }, gas: { n: 'Gas turbine', kwhAcre: 300, fuel: { diesel: 2.2 / 267 } } };
const ORE_IDS = RESOURCES.filter(r => r.id !== 'crude_oil').map(r => r.id);
function zoneStep(z) { const T = ZONE_TYPES[z.type]; return z.branch ? T.branches.find(b => b.id === z.branch) : T.tiers[z.tier]; }
function goodName(id) { return id === 'solar' || id === 'wind' || id === 'gas' ? POWER_KINDS[id].n : (goodById(id)?.name || id); }
function refPrice(id) { return S.econ?.mk?.[id]?.ref || S.market[id]?.ask || goodById(id)?.ask || 1; }
// industrial lines a factory zone can run: every machine with inputs and outputs
function factoryLines() {
  const out = [];
  for (const [m, list] of Object.entries(RECIPES)) {
    if (m === 'ranch') continue;
    for (const r of list) if (r.inputs && Object.keys(r.inputs).length && r.out && Object.keys(r.out).length) out.push({ machine: m, r });
  }
  return out;
}
function lineValue(r, price = refPrice) {
  let o = 0, i = 0;
  for (const [g, q] of Object.entries(r.out || {})) o += q * price(g);
  for (const [g, q] of Object.entries(r.inputs || {})) i += q * price(g);
  return { out: o, in: i, margin: o > 0 ? (o - i) / o : 0 };
}
function zoneRecipe(z) {
  const st = zoneStep(z);
  if (st.machine) return (RECIPES[st.machine] || []).find(r => r.id === z.product) || RECIPES[st.machine]?.[0];
  if (z.type === 'industry') { const l = factoryLines().find(l => l.r.id === z.product); return l && l.r; }
  return null;
}
function zoneDefaultProduct(type, branch, ctx) {
  const T = ZONE_TYPES[type], st = branch ? T.branches.find(b => b.id === branch) : null;
  if (st && st.machine) return RECIPES[st.machine][0].id;
  if (st && st.products) return st.products[0];
  if (type === 'mine') { const best = ORE_IDS.map(id => [id, ctx.res[id] || 0]).sort((a, b) => b[1] - a[1])[0]; return best[0]; }
  if (type === 'industry') { const l = factoryLines().sort((a, b) => lineValue(b.r).margin - lineValue(a.r).margin)[0]; return l.r.id; }
  return T.products[0];
}

/* ---------- 5. estates: your neighbouring plots, grouped ---------- */
const EST = { key: '', list: [], byPlot: new Map() };
function ownedPlots() {
  const out = [];
  for (const p of S.plots) {
    if (p.owner !== S.player.name) continue;
    if (!p.ring || p.ring.length < 4) {
      // older hand-placed plots only have a radius: give them a square outline
      const dLat = (p.radiusM || 20) / 111132.92, dLng = (p.radiusM || 20) / (111412.84 * Math.cos(p.lat * Math.PI / 180));
      p.ring = [[p.lng - dLng, p.lat - dLat], [p.lng + dLng, p.lat - dLat], [p.lng + dLng, p.lat + dLat], [p.lng - dLng, p.lat + dLat], [p.lng - dLng, p.lat - dLat]];
    }
    out.push(p);
  }
  return out;
}
function plotsTouch(a, b) {
  const pad = 0.00006;
  if (!a._bb) a._bb = multiBBox([[a.ring]]);
  if (!b._bb) b._bb = multiBBox([[b.ring]]);
  if (a._bb[0] > b._bb[2] + pad || b._bb[0] > a._bb[2] + pad || a._bb[1] > b._bb[3] + pad || b._bb[1] > a._bb[3] + pad) return false;
  for (const q of a.ring) for (let k = 0; k < b.ring.length - 1; k++) if (segDist(q[0], q[1], b.ring[k], b.ring[k + 1]) < 4) return true;
  for (const q of b.ring) for (let k = 0; k < a.ring.length - 1; k++) if (segDist(q[0], q[1], a.ring[k], a.ring[k + 1]) < 4) return true;
  return false;
}
const EST_A = ['Cedar', 'Willow', 'Oak', 'Prairie', 'Stone', 'River', 'Meadow', 'Hawk', 'Elm', 'Aspen', 'Copper', 'Maple', 'Fox', 'Granite', 'Juniper', 'Linden'];
const EST_B = ['Acres', 'Fields', 'Hollow', 'Run', 'Flats', 'Ridge', 'Creek', 'Bend', 'Downs', 'Point', 'Grove', 'Reach'];
function estates() {
  const plots = ownedPlots();
  const key = plots.map(p => p.id).sort().join('|');
  if (key === EST.key) return EST.list;
  const parent = plots.map((_, i) => i), find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
  for (let i = 0; i < plots.length; i++) for (let j = i + 1; j < plots.length; j++) if (find(i) !== find(j) && plotsTouch(plots[i], plots[j])) parent[find(i)] = find(j);
  const groups = new Map();
  plots.forEach((p, i) => { const r = find(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(p); });
  EST.list = [...groups.values()].map(ps => {
    ps.sort((a, b) => a.id < b.id ? -1 : 1);
    const geom = ps.map(p => [p.ring]); // each plot keeps its own ring (the clipping library can lock up on shared edges)
    const area = ps.reduce((a, p) => a + (p.area || ringAreaM2(p.ring)), 0);
    const custom = ps.map(p => S.landNames?.[p.id]).find(Boolean);
    const h = Math.abs(Math.round(ps[0].lng * 1000) * 7 + Math.round(ps[0].lat * 1000) * 13);
    const name = custom || (ps.length === 1 && !/^(Farmland Tract|Vacant Lot)/.test(ps[0].name) ? ps[0].name : `${EST_A[h % EST_A.length]} ${EST_B[(h >> 4) % EST_B.length]}`);
    return { id: 'est_' + ps[0].id, plots: ps, geom, area, pole: poleOf(geom), name, farmland: ps.some(p => p.isFarmland), surveyed: ps.some(p => p.surveyed) };
  });
  EST.byPlot = new Map(); for (const e of EST.list) for (const p of e.plots) EST.byPlot.set(p.id, e);
  EST.key = key;
  return EST.list;
}
function estateOfPlot(plotId) { estates(); return EST.byPlot.get(plotId) || null; }
function renameEstate(plotId) {
  const e = estateOfPlot(plotId); if (!e) return;
  const n = prompt('Name this land', e.name); if (!n || !n.trim()) return;
  S.landNames = S.landNames || {};
  for (const p of e.plots) delete S.landNames[p.id];
  S.landNames[e.plots[0].id] = n.trim().slice(0, 40);
  EST.key = ''; PIN.dirty = true; openPlotPanel(plotId);
}
function zonesIn(est) { const ids = new Set(est.plots.map(p => p.id)); return (S.zones || []).filter(z => z.plotIds.some(id => ids.has(id))); }
function estateIncome(est) { return zonesIn(est).reduce((a, z) => a + (z.revHour || 0) - (z.costHour || 0), 0); }

/* ---------- 6. ownership pins ---------- */
const PIN = { el: null, items: [], at: 0, dirty: true, nodes: new Map() };
const LANDLORDS = ['Lakefront Capital REIT', 'Dearborn Heritage Trust', 'Global Property REIT', 'Midwest Commercial Holdings'];
function landlordForRing(ring) {
  const cLat = ring.reduce((a, p) => a + p[1], 0) / ring.length;
  return LANDLORDS[Math.abs(Math.round(cLat * 10000)) % LANDLORDS.length];
}
function perHour(v) { const a = Math.abs(v); return (v >= 0 ? '+' : '−') + (a >= 1000 ? fmtShort(a) : '$' + a.toFixed(a < 10 ? 2 : 0)) + '/min'; }
function collectPins() {
  const items = [], me = S.player.name;
  const cart = S.holdings.find(h => h.kind === 'cart');
  if (cart && cart.lat != null) items.push({ key: 'cart', mine: true, icon: 'cart', cls: '', title: cart.name, sub: cart.staff > 0 ? perHour(cart.incomePerMin || 0) : 'Idle: assign a worker', up: cart.staff > 0 && cart.incomePerMin > 0, lng: cart.lng, lat: cart.lat, h: 4, open: () => openModal('holdings') });
  const leased = new Map();
  for (const h of S.holdings) {
    if (h.kind === 'building') {
      const b = S.buildings.find(x => x.id === h.buildingId); if (!b) continue;
      items.push({ key: 'b_' + b.id, mine: true, icon: 'building', cls: '', title: b.name, sub: perHour(h.incomePerMin || 0), up: (h.incomePerMin || 0) > 0, lng: b.lng, lat: b.lat, h: (b.floors || 3) * 3.5, open: () => openBuildingDeedPanel(b.id) });
    } else if (h.kind === 'lease') {
      const b = findBuildingByRoom(h.roomId); if (!b || b.owner === me) continue;
      const L = leased.get(b.id) || { b, n: 0, inc: 0 }; L.n++; L.inc += h.incomePerMin || 0; leased.set(b.id, L);
    }
  }
  for (const L of leased.values()) items.push({ key: 'l_' + L.b.id, mine: true, icon: 'store', cls: '', title: L.b.name, sub: `${L.n} suite${L.n > 1 ? 's' : ''} leased · ${perHour(L.inc)}`, up: L.inc > 0, lng: L.b.lng, lat: L.b.lat, h: (L.b.floors || 3) * 3.5, open: () => openBuildingDeedPanel(L.b.id) });
  for (const e of estates()) {
    const zs = zonesIn(e), inc = estateIncome(e);
    const main = zs.slice().sort((a, b) => b.area - a.area)[0];
    const t = main ? main.type : 'land';
    const bits = [e.plots.length > 1 ? `${e.plots.length} plots` : null, fmtAcres(e.area), zs.length ? perHour(inc) : 'no zones yet'].filter(Boolean);
    items.push({ key: e.id, mine: true, icon: main ? ZONE_TYPES[t].icon : 'land', cls: 'z-' + t, title: e.name, sub: bits.join(' · '), up: inc > 0, lng: e.pole[0], lat: e.pole[1], h: 0, open: () => openPlotPanel(e.plots[0].id) });
  }
  // other owners: the larger buildings near the middle of the screen
  if (map && map.getZoom() >= 16.6 && S.settings.ownerPins !== false) {
    const c = map.getCenter(), seen = new Set(items.map(i => i.key));
    const lots = (typeof ROAD_PARCELS !== 'undefined' ? ROAD_PARCELS : []).filter(rp => rp.kind === 'lot' && rp.fp && !rp.owned && (rp.floors >= 3 || !/^Building lot/.test(rp.name)));
    lots.sort((a, b) => Math.hypot(a.cLng - c.lng, a.cLat - c.lat) - Math.hypot(b.cLng - c.lng, b.cLat - c.lat));
    for (const rp of lots.slice(0, 18)) {
      const key = 'o_' + rp.id; if (seen.has(key)) continue;
      const known = S.buildings.find(x => x.id === rp.buildingId);
      if (known && known.owner === me) continue;
      const owner = (known && known.owner) || rp.owner || landlordForRing(rp.fp);
      items.push({ key, mine: false, icon: 'building', cls: '', title: owner, lng: rp.cLng, lat: rp.cLat, h: (rp.floors || 3) * 3.5, open: () => openBuildingDeedPanel(getOrCreateBuildingForLot(rp).id) });
    }
  }
  PIN.items = items;
}
function pinHTML(it, count) {
  if (count > 1) return `<div class="mp-b"><span class="mp-i">${count}</span><span class="mp-t"><b>${count} properties</b><small>Zoom in to see them</small></span></div><i class="mp-tail"></i><i class="mp-dot"></i>`;
  const ic = it.icon === 'building' || it.icon === 'store' ? ico(it.icon) : propIco(it.icon);
  return `<div class="mp-b"><span class="mp-i">${ic}</span><span class="mp-t"><b>${it.title}</b>${it.sub ? `<small class="${it.up ? 'up' : ''}">${it.sub}</small>` : ''}</span></div><i class="mp-tail"></i><i class="mp-dot"></i>`;
}
function updatePropertyPins(now) {
  if (!PIN.el) {
    PIN.el = document.createElement('div'); PIN.el.id = 'map-pins';
    document.body.appendChild(PIN.el);
    PIN.el.addEventListener('click', e => {
      const n = e.target.closest('.mp'); if (!n) return;
      e.stopPropagation();
      const grp = n._grp; if (!grp) return;
      if (grp.length > 1) {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const it of grp) { x0 = Math.min(x0, it.lng); x1 = Math.max(x1, it.lng); y0 = Math.min(y0, it.lat); y1 = Math.max(y1, it.lat); }
        map.fitBounds([[x0, y0], [x1, y1]], { padding: 160, maxZoom: 17, duration: 900 });
      } else grp[0].open();
    });
  }
  const hide = !map || S.ui.insideBuildingId || S.settings.propertyPins === false;
  if (hide) { if (PIN.el.style.display !== 'none') PIN.el.style.display = 'none'; return; }
  PIN.el.style.display = '';
  if (PIN.dirty || now - PIN.at > 700) { PIN.dirty = false; PIN.at = now; collectPins(); }
  const z = map.getZoom(), c = map.getCenter(), W = window.innerWidth, H = window.innerHeight;
  const pitchSin = Math.sin(map.getPitch() * Math.PI / 180);
  const pts = [];
  for (const it of PIN.items) {
    if (!it.mine && z < 16.6) continue;
    if (z < 3) continue;
    // on the globe, skip points on the far side
    if (z < 6) { const d = Math.acos(Math.max(-1, Math.min(1, Math.sin(c.lat * Math.PI / 180) * Math.sin(it.lat * Math.PI / 180) + Math.cos(c.lat * Math.PI / 180) * Math.cos(it.lat * Math.PI / 180) * Math.cos((it.lng - c.lng) * Math.PI / 180)))); if (d > 1.3) continue; }
    const p = map.project([it.lng, it.lat]);
    const pxPerM = 512 * Math.pow(2, z) / (40075016.7 * Math.cos(it.lat * Math.PI / 180));
    const y = p.y - Math.min(260, (it.h || 0) * pxPerM * pitchSin);
    if (p.x < -80 || p.x > W + 80 || y < 70 || y > H - 70) continue;
    pts.push({ it, x: p.x, y });
  }
  // yours merge when they crowd together; other owners just give way
  const groups = [], R = 70;
  for (const p of pts.filter(p => p.it.mine)) {
    const g = groups.find(g => Math.abs(g.x - p.x) < R * 1.6 && Math.abs(g.y - p.y) < R * 0.6);
    if (g) { g.list.push(p.it); } else groups.push({ x: p.x, y: p.y, list: [p.it], mine: true });
  }
  let others = 0;
  for (const p of pts.filter(p => !p.it.mine)) {
    if (others >= Math.max(3, Math.min(8, Math.round(W * H / 150000)))) break;
    if (groups.some(g => Math.abs(g.x - p.x) < (g.mine ? 190 : 170) && Math.abs(g.y - p.y) < (g.mine ? 70 : 48))) continue;
    groups.push({ x: p.x, y: p.y, list: [p.it], mine: false }); others++;
  }
  const live = new Set();
  for (const g of groups) {
    const key = g.list.length > 1 ? 'c_' + g.list.map(i => i.key).sort().join(',') : g.list[0].key;
    live.add(key);
    let n = PIN.nodes.get(key);
    if (!n) { n = document.createElement('div'); PIN.el.appendChild(n); PIN.nodes.set(key, n); }
    const it = g.list[0];
    const cls = 'mp' + (g.mine ? '' : ' other') + (g.list.length > 1 ? ' cluster' : '') + (g.list.length === 1 && it.cls ? ' ' + it.cls : '');
    if (n.className !== cls) n.className = cls;
    const html = pinHTML(it, g.list.length);
    if (n._html !== html) { n.innerHTML = html; n._html = html; }
    n._grp = g.list;
    n.style.transform = `translate3d(${g.x.toFixed(1)}px, ${g.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    n.style.zIndex = g.mine ? 2 : 1;
  }
  for (const [k, n] of PIN.nodes) if (!live.has(k)) { n.remove(); PIN.nodes.delete(k); }
}

/* ---------- 7. zones: create, upgrade, run ---------- */
// Sutherland–Hodgman: clip any ring against a convex ring. Never throws, never locks up.
function clipToConvex(subject, clip) {
  const open = r => (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1]) ? r.slice(0, -1) : r.slice();
  const c = open(clip);
  let area = 0; for (let i = 0; i < c.length; i++) { const a = c[i], b = c[(i + 1) % c.length]; area += a[0] * b[1] - b[0] * a[1]; }
  const sg = area >= 0 ? 1 : -1;
  let out = open(subject);
  for (let i = 0; i < c.length && out.length; i++) {
    const A = c[i], B = c[(i + 1) % c.length];
    const inside = P => sg * ((B[0] - A[0]) * (P[1] - A[1]) - (B[1] - A[1]) * (P[0] - A[0])) >= 0;
    const cut = (P, Q) => { const x1 = A[0], y1 = A[1], x2 = B[0], y2 = B[1], x3 = P[0], y3 = P[1], x4 = Q[0], y4 = Q[1];
      const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4); if (!d) return P;
      const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d; return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)]; };
    const inp = out; out = [];
    let S0 = inp[inp.length - 1];
    for (const E of inp) {
      if (inside(E)) { if (!inside(S0)) out.push(cut(S0, E)); out.push(E); }
      else if (inside(S0)) out.push(cut(S0, E));
      S0 = E;
    }
  }
  return out.length >= 3 ? [...out, out[0]] : null;
}
function bboxRing(mp) { const [x0, y0, x1, y1] = multiBBox(mp); return [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]; }
function zonePlotIds(geom) {
  const out = [];
  for (const p of ownedPlots()) if (geom.some(poly => { const r = clipToConvex(p.ring, bboxRing([poly])); return r && ringAreaM2(r) > 1; })) out.push(p.id);
  return out;
}
function makeZone(type, geom, product) {
  const area = multiAreaM2(geom), pole = poleOf(geom), plotIds = zonePlotIds(geom);
  const plot = S.plots.find(p => p.id === plotIds[0]);
  const hold = S.holdings.find(h => h.plotId === plotIds[0]);
  const res = resourcesAt(pole[0], pole[1]);
  return {
    id: 'zn_' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), type, tier: 0, branch: null, product,
    geom, area, pole, plotIds, holdingId: hold ? hold.id : null,
    clim: climateAt(pole[1], !!(plot && plot.isFarmland)), res, reserves: {},
    invested: 0, readyAt: 0, autoSell: true, autoBuy: true, paused: false, revHour: 0, costHour: 0, made: {}
  };
}
function stepCost(z, step) { return Math.max(2000, Math.round(step.cost * z.area / ACRE)); }
function buildHours(z, step) { return Math.min(24, 2 + (z.area / ACRE) * 0.15 + step.cost / 40000); }
function reserveFor(z) {
  if (z.type !== 'mine' && z.type !== 'oil') return null;
  const id = z.type === 'oil' ? 'crude_oil' : z.product, rich = z.res[id] || 0;
  if (!z.reserves[id]) { const total = (z.area / ACRE) * rich * (380 / refPrice(id)) * 600; z.reserves[id] = { left: total, total }; }
  return z.reserves[id];
}
// what the zone produces per game hour, and what it draws
function zoneRates(z) {
  const T = ZONE_TYPES[z.type], st = zoneStep(z), ac = z.area / ACRE;
  const r = { out: {}, inp: {}, kwhSold: 0, kwhUsed: (st.kwh || 0) * ac, staff: (st.staff || 0) * ac, note: '' };
  if (T.kind === 'power') {
    const pk = POWER_KINDS[z.product] || POWER_KINDS.solar;
    const site = z.product === 'solar' ? sunAt(z.pole[1]) : z.product === 'wind' ? windAt(z.pole[0], z.pole[1]) : 1;
    r.kwhSold = pk.kwhAcre * ac * st.mult * site;
    if (pk.fuel) for (const [g, q] of Object.entries(pk.fuel)) r.inp[g] = q * r.kwhSold;
    r.kwhUsed = 0;
    return r;
  }
  if (st.tput) {
    const rec = zoneRecipe(z); if (!rec) return r;
    const v = lineValue(rec), runs = v.out > 0 ? (st.tput * ac / 24) / v.out : 0;
    for (const [g, q] of Object.entries(rec.out)) r.out[g] = q * runs;
    for (const [g, q] of Object.entries(rec.inputs)) r.inp[g] = q * runs;
    return r;
  }
  // extraction
  let factor = 1;
  if (z.type === 'farm') factor = z.clim;
  if (z.type === 'mine' || z.type === 'oil') {
    const id = z.type === 'oil' ? 'crude_oil' : z.product, rv = reserveFor(z);
    factor = (z.res[id] || 0) * (rv && rv.total > 0 ? 0.3 + 0.7 * Math.sqrt(Math.max(0, rv.left / rv.total)) : 0);
    if (rv && rv.left <= 0) { factor = 0; r.note = 'The deposit is worked out'; }
  }
  const gid = z.type === 'oil' ? 'crude_oil' : z.type === 'forest' ? 'timber' : z.product;
  const qty = st.gross * ac * factor / refPrice(gid) / 24;
  if (st.saw) { r.out.lumber = qty * 2.2 / 3; } else r.out[gid] = qty;
  return r;
}
function zoneDayEstimate(z) {
  const r = zoneRates(z), [la, ln] = [z.pole[1], z.pole[0]];
  let rev = 0, inp = 0;
  for (const [g, q] of Object.entries(r.out)) rev += q * (S.market[g]?.bid || refPrice(g));
  for (const [g, q] of Object.entries(r.inp)) inp += q * (S.market[g]?.ask || refPrice(g));
  const pp = S.econ ? ECON.regionStats(S.econ, la, ln) : { power: 0.12, wageDay: 160 };
  rev += r.kwhSold * pp.power;
  const costs = r.staff * pp.wageDay + r.kwhUsed * pp.power * 24 + (z.invested || 0) * 0.001;
  return { rev: rev * 24, inputs: inp * 24, costs, staff: r.staff, rates: r };
}
function zoneHolding(z) {
  let h = z.holdingId && S.holdings.find(x => x.id === z.holdingId);
  if (!h) { h = S.holdings.find(x => x.kind === 'land' && z.plotIds.includes(x.plotId)); if (h) z.holdingId = h.id; }
  return h;
}
// one income tick (frac = fraction of a game hour); returns revenue per game hour for the holding's income line
function runZonesFor(h, frac) {
  let revHour = 0;
  const E = S.econ;
  for (const z of S.zones || []) {
    if (zoneHolding(z) !== h) continue;
    if (z.paused || h.paused || absHour() < (z.readyAt || 0)) { z.revHour = 0; continue; }
    const r = zoneRates(z);
    h.stock = h.stock || {};
    // inputs: use stock first, then buy what's missing if allowed
    let run = 1;
    for (const [g, q] of Object.entries(r.inp)) {
      const need = q * frac; if (need <= 0) continue;
      let have = h.stock[g] || 0;
      if (have < need && z.autoBuy && S.market[g]) {
        const buy = need - have, cost = buy * S.market[g].ask;
        if (S.player.money >= cost) { S.player.money -= cost; have += buy; h.stock[g] = have; if (E) ECON.trade(E, g, buy); }
      }
      run = Math.min(run, have / need);
    }
    run = Math.max(0, Math.min(1, run));
    for (const [g, q] of Object.entries(r.inp)) h.stock[g] = Math.max(0, (h.stock[g] || 0) - q * frac * run);
    let rev = 0;
    for (const [g, q] of Object.entries(r.out)) {
      const qty = q * frac * run; if (qty <= 0) continue;
      S.stats.machineOutputs = (S.stats.machineOutputs || 0) + qty;
      if (z.autoSell && S.market[g]) { const v = qty * S.market[g].bid; S.player.money += v; rev += v; if (E) ECON.trade(E, g, -qty); }
      else h.stock[g] = (h.stock[g] || 0) + qty;
    }
    if (r.kwhSold) { const v = r.kwhSold * frac * run * ECON.regionStats(E, z.pole[1], z.pole[0]).power; S.player.money += v; rev += v; }
    const rv = reserveFor(z);
    if (rv) {
      const g = z.type === 'oil' ? 'crude_oil' : z.product, st = zoneStep(z);
      const wasLeft = rv.left;
      rv.left = Math.max(0, rv.left - (r.out[g] || 0) * frac * run * (st.deplete || 1));
      if (wasLeft > 0 && rv.left <= 0) toast(`${zoneTitle(z)}: the ${goodName(g).toLowerCase()} deposit is worked out`, 'amber');
    }
    z.revHour = frac > 0 ? rev / frac : 0;
    z.run = run;
    revHour += z.revHour;
  }
  return revHour;
}
// wages, upkeep and power for zones, once per game hour (added to the player's running costs)
function zonesCostsHour() {
  const c = { wages: 0, upkeep: 0, power: 0 };
  for (const z of S.zones || []) {
    const ready = absHour() >= (z.readyAt || 0);
    if (ready && z._building) { z._building = false; zonesChanged(); toast(`${ZONE_TYPES[z.type].name} ready: ${zoneStep(z).n}`, 'green'); }
    if (!ready) z._building = true;
    const r = zoneRates(z), rs = ECON.regionStats(S.econ, z.pole[1], z.pole[0]);
    const building = absHour() < (z.readyAt || 0);
    const w = (z.paused ? 0.2 : 1) * r.staff * rs.wageDay / 24, u = (z.invested || 0) * 0.001 / 24, p = building || z.paused ? 0 : r.kwhUsed * rs.power;
    c.wages += w; c.upkeep += u; c.power += p;
    z.costHour = w + u + p;
  }
  return c;
}
function zoneTitle(z) { const st = zoneStep(z); return `${st.n}${z.type === 'mine' || z.type === 'farm' || z.type === 'power' ? ' · ' + goodName(z.product) : ''}`; }

/* ---------- 8. zoning tool: drag a box over your land ---------- */
const ZD = { start: null, quad: null, geom: null, bound: false };
function startZoning(type, plotId) {
  const T = ZONE_TYPES[type], est = estateOfPlot(plotId);
  if (!est) return;
  S.ui.zoning = { type, plotId };
  S.ui.zoneDraft = null;
  closeLeftPanel();
  const bar = document.getElementById('zone-bar') || (() => { const b = document.createElement('div'); b.id = 'zone-bar'; b.className = 'panel ptr'; document.body.appendChild(b); return b; })();
  bar.innerHTML = `<span class="zb-i" style="background:${T.color}">${propIco(T.icon)}</span><span>Drag a box over your land to place a ${T.name.toLowerCase()}</span><button class="btn btn-sm" onclick="cancelZoning()">Cancel</button>`;
  bar.classList.add('open');
  document.body.classList.add('zoning');
  const tip = document.getElementById('hover-tooltip'); if (tip) tip.style.display = 'none';
  map.dragPan.disable();
  bindZoneDrag();
  // bring the land into view if it's far off or small
  const [x0, y0, x1, y1] = multiBBox(est.geom);
  const b = map.getBounds();
  if (map.getZoom() < 14.8 || !b.contains([(x0 + x1) / 2, (y0 + y1) / 2])) map.fitBounds([[x0, y0], [x1, y1]], { padding: 140, maxZoom: 17.2, pitch: 35, duration: 900 });
  setDraft(null);
}
function cancelZoning() {
  S.ui.zoning = null; S.ui.zoneDraft = null; ZD.start = null;
  document.getElementById('zone-bar')?.classList.remove('open');
  document.body.classList.remove('zoning');
  if (map) map.dragPan.enable();
  setDraft(null);
}
function setDraft(geom, color) {
  const src = map && map.getSource('cr-zone-draft'); if (!src) return;
  src.setData({ type: 'FeatureCollection', features: geom ? [{ type: 'Feature', properties: { color: color || '#2a5bd7' }, geometry: { type: 'MultiPolygon', coordinates: geom } }] : [] });
}
function bindZoneDrag() {
  if (ZD.bound) return; ZD.bound = true;
  const box = map.getCanvasContainer();
  const pos = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  box.addEventListener('pointerdown', e => {
    if (!S.ui.zoning || e.button > 0) return;
    if (e.pointerType === 'touch' && !e.isPrimary) return;
    ZD.start = pos(e); ZD.quad = null; box.setPointerCapture?.(e.pointerId);
  }, true);
  box.addEventListener('pointermove', e => {
    if (!S.ui.zoning || !ZD.start) return;
    const [x, y] = pos(e), [sx, sy] = ZD.start;
    if (Math.abs(x - sx) < 4 && Math.abs(y - sy) < 4) return;
    const pts = [[sx, sy], [x, sy], [x, y], [sx, y]].map(p => { const ll = map.unproject(p); return [ll.lng, ll.lat]; });
    ZD.quad = [...pts, pts[0]];
    setDraft([[ZD.quad]], ZONE_TYPES[S.ui.zoning.type].color);
  }, true);
  const end = () => {
    if (!S.ui.zoning || !ZD.start) return;
    ZD.start = null;
    window._zoneJustDrew = Date.now();
    if (ZD.quad) finishZoneDraft(ZD.quad);
  };
  box.addEventListener('pointerup', end, true);
  box.addEventListener('pointercancel', end, true);
}
function finishZoneDraft(quad) {
  const type = S.ui.zoning.type, T = ZONE_TYPES[type];
  // the box, cut to each plot you own
  const geom = [];
  for (const p of ownedPlots()) { const r = clipToConvex(p.ring, quad); if (r && ringAreaM2(r) > 20) geom.push([r]); }
  const area = multiAreaM2(geom);
  if (!geom.length) { setDraft(null); toast('Drag over land you own', 'red'); return; }
  // zones can't overlap: check the box against each existing zone's box
  const hit = (S.zones || []).find(z => { const r = clipToConvex(quad, z.quad || bboxRing(z.geom)); return r && ringAreaM2(r) > 40; });
  if (hit) { setDraft([[quad]], '#d93a3f'); toast(`That box overlaps your ${ZONE_TYPES[hit.type].name.toLowerCase()}: drag around it`, 'red'); return; }
  if (area < 300) { setDraft(null); toast('Too small: a zone needs at least 0.1 acres', 'red'); return; }
  setDraft(geom, T.color);
  const pole = poleOf(geom), res = resourcesAt(pole[0], pole[1]);
  const product = zoneDefaultProduct(type, null, { res });
  S.ui.zoneDraft = { type, geom, product, quad };
  openZoneDraftPanel();
}
function zoneBlockers(type, res, est) {
  if (type === 'mine') {
    if (!est || !est.surveyed) return 'Survey this land first to find ore';
    if (!ORE_IDS.some(id => (res[id] || 0) >= 0.15)) return 'The survey found no workable ore here';
  }
  if (type === 'oil') {
    if (!est || !est.surveyed) return 'Survey this land first to find oil';
    if ((res.crude_oil || 0) < 0.15) return 'The survey found no oil here';
  }
  return '';
}
function draftZone() {
  const d = S.ui.zoneDraft; if (!d) return null;
  const z = makeZone(d.type, d.geom, d.product);
  z.quad = d.quad;
  return z;
}
function openZoneDraftPanel() {
  const d = S.ui.zoneDraft; if (!d) return;
  const z = draftZone(), T = ZONE_TYPES[d.type], st = T.tiers[0];
  const est = estateOfPlot(z.plotIds[0]);
  const block = zoneBlockers(d.type, z.res, est);
  const cost = stepCost(z, st), e = zoneDayEstimate(z);
  const el = document.getElementById('left-tool-panel');
  el.innerHTML = `<i data-anchor hidden></i>
    <div class="deed-head"><div><h3 class="deed-title">New ${T.name.toLowerCase()}</h3><div class="deed-sub">${fmtAcres(z.area)} on ${est ? est.name : 'your land'}</div></div>
      <button class="ib" onclick="cancelZoning();closeLeftPanel()" aria-label="Close">${ico('x')}</button></div>
    <p style="font-size:12.5px;color:var(--text-muted);margin:6px 0 8px;">${T.blurb}</p>
    ${productPicker(z, 'draft')}
    <div class="deed-stats" style="margin-top:10px;">
      <div><b>${fmtShort(cost)}</b><span>Build: ${st.n}</span></div>
      <div><b>${fmtShort(e.rev)}</b><span>Sales a day</span></div>
      <div><b>${fmtShort(e.costs + e.inputs)}</b><span>Costs a day</span></div>
      <div><b>${e.staff.toFixed(1)}</b><span>Staff</span></div>
    </div>
    ${block ? `<p class="deed-hint" style="color:var(--red)">${block}</p>` : ''}
    <div class="deed-acts" style="display:flex;gap:8px;margin-top:12px;">
      <button class="btn btn-primary" ${block || S.player.money < cost ? 'disabled' : ''} onclick="buildDraftZone()">Build for ${fmtShort(cost)}</button>
      <button class="btn" onclick="S.ui.zoneDraft=null;setDraft(null);closeLeftPanel()">Redraw</button>
    </div>
    <p class="deed-hint">${S.player.money < cost ? `You need ${fmtShort(cost - S.player.money)} more. ` : ''}Building takes about ${buildHours(z, st).toFixed(0)} game hours. Estimates use today's prices.</p>`;
  window._panelAnchor = { lng: z.pole[0], lat: z.pole[1], h: 0 };
  el.classList.add('open');
  placeAnchoredPanel();
}
function productPicker(z, mode) {
  const T = ZONE_TYPES[z.type], st = zoneStep(z);
  let opts = [];
  if (st.machine) opts = RECIPES[st.machine].map(r => [r.id, r.name]);
  else if (z.type === 'industry') opts = factoryLines().map(l => { const v = lineValue(l.r); return [l.r.id, `${l.r.name} (${Math.round(v.margin * 100)}% margin)`]; });
  else if (z.type === 'mine') opts = ORE_IDS.filter(id => (z.res[id] || 0) >= 0.15).map(id => [id, `${goodName(id)} (${richWord(z.res[id])})`]);
  else if (st.products || T.products) opts = (st.products || T.products).map(id => [id, goodName(id)]);
  if (opts.length < 2) return opts.length ? `<div style="font-size:12.5px;">Makes <b>${opts[0][1]}</b></div>` : '';
  const fn = mode === 'draft' ? `S.ui.zoneDraft.product=this.value;openZoneDraftPanel()` : `setZoneProduct('${z.id}',this.value)`;
  return `<label style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;">${z.type === 'industry' || st.machine ? 'Production line' : 'Produces'}
    <select class="input" style="max-width:210px;" onchange="${fn}">${opts.map(([v, n]) => `<option value="${v}" ${v === z.product ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
}
function buildDraftZone() {
  const d = S.ui.zoneDraft; if (!d) return;
  const z = draftZone(), st = ZONE_TYPES[z.type].tiers[0], cost = stepCost(z, st);
  if (zoneBlockers(z.type, z.res, estateOfPlot(z.plotIds[0]))) return;
  if (S.player.money < cost) { toast(`Need ${fmtMoney(cost)}`, 'red'); return; }
  econPay(-cost, 'construction');
  z.invested = cost; z.readyAt = absHour() + buildHours(z, st);
  S.zones = S.zones || []; S.zones.push(z);
  cancelZoning();
  zonesChanged();
  toast(`Building a ${ZONE_TYPES[z.type].name.toLowerCase()} on ${fmtAcres(z.area)}: ready in about ${buildHours(z, st).toFixed(0)} game hours`, 'green');
  openZonePanel(z.id); refreshAllUI();
}
// stat cells are narrow: $628k rather than $628,213
function fmtCompact(n) { const a = Math.abs(n); return a >= 1e5 && a < 1e6 ? (n < 0 ? '-' : '') + '$' + Math.round(a / 1e3) + 'k' : fmtShort(n); }
function zonesChanged() { PROPS.dirty = true; PIN.dirty = true; syncZonesGeoJSON(); }

/* ---------- 9. zone window: upgrade tree, products, toggles ---------- */
function openZonePanel(id) {
  const z = (S.zones || []).find(x => x.id === id); if (!z) return;
  const T = ZONE_TYPES[z.type], st = zoneStep(z), e = zoneDayEstimate(z), est = estateOfPlot(z.plotIds[0]);
  const building = absHour() < (z.readyAt || 0);
  const rv = reserveFor(z);
  const lastTier = T.tiers.length - 1;
  const steps = T.tiers.map((t, i) => {
    const done = z.branch || i <= z.tier, next = !z.branch && i === z.tier + 1;
    return `<div class="ztree-step ${done ? 'done' : next ? 'next' : ''}"><div class="ztree-dot">${done ? '✓' : i + 1}</div><div class="ztree-body"><b>${t.n}</b><span>${t.d}</span>
      ${next ? `<button class="btn btn-sm btn-primary" ${building || S.player.money < stepCost(z, t) ? 'disabled' : ''} onclick="upgradeZone('${z.id}',${i})">Upgrade for ${fmtShort(stepCost(z, t))}</button>` : ''}</div></div>`;
  }).join('');
  const canBranch = !z.branch && z.tier === lastTier;
  const branches = `<div class="ztree-step ${z.branch ? 'done' : canBranch ? 'next' : ''}"><div class="ztree-dot">${z.branch ? '✓' : T.tiers.length + 1}</div><div class="ztree-body"><b>Specialise</b><span>Pick one path. It can't be changed later.</span>
    <div class="zbranch">${T.branches.map(b => `<div class="${z.branch === b.id ? 'chosen' : ''}"><b>${b.n}</b><span>${b.d}</span>${!z.branch ? `<button class="btn btn-sm ${canBranch ? 'btn-primary' : ''}" ${!canBranch || building || S.player.money < stepCost(z, b) ? 'disabled' : ''} onclick="branchZone('${z.id}','${b.id}')">${fmtShort(stepCost(z, b))}</button>` : ''}</div>`).join('')}</div></div></div>`;
  const h = zoneHolding(z), stock = Object.entries(h?.stock || {}).filter(([, q]) => q > 0.01);
  const isProc = Object.keys(e.rates.inp).length > 0;
  const el = document.getElementById('left-tool-panel');
  el.innerHTML = `<i data-anchor hidden></i>
    <div class="deed-head"><div><h3 class="deed-title">${T.name}: ${st.n}</h3><div class="deed-sub">${fmtAcres(z.area)} · ${est ? est.name : 'your land'}${building ? ` · under construction, ${Math.ceil(z.readyAt - absHour())} game hours left` : z.paused ? ' · paused' : ''}</div></div>
      <button class="ib" onclick="closeLeftPanel()" aria-label="Close">${ico('x')}</button></div>
    <div class="deed-stats" style="margin-top:8px;">
      <div><b>${fmtCompact(e.rev)}</b><span>Sales a day</span></div>
      <div><b>${fmtCompact(e.costs + e.inputs)}</b><span>Costs a day</span></div>
      <div><b style="color:${e.rev - e.costs - e.inputs >= 0 ? 'var(--green)' : 'var(--red)'}">${fmtCompact(e.rev - e.costs - e.inputs)}</b><span>Profit a day</span></div>
      <div><b>${e.staff.toFixed(1)}</b><span>Staff</span></div>
    </div>
    <div style="margin-top:10px;">${productPicker(z, 'zone')}</div>
    <div style="font-size:12px;color:var(--text-muted);margin-top:6px;">${Object.entries(e.rates.out).map(([g, q]) => `${goodName(g)} ${typeof fmtQty === 'function' ? fmtQty(g, q * 24) : (q * 24).toFixed(q * 24 < 10 ? 1 : 0)} a day`).join(' · ')}${e.rates.kwhSold ? `${(e.rates.kwhSold * 24 / 1000).toFixed(1)} MWh a day to the grid` : ''}${isProc ? ` · uses ${Object.entries(e.rates.inp).map(([g, q]) => `${goodName(g)} ${typeof fmtQty === 'function' ? fmtQty(g, q * 24) : (q * 24).toFixed(1)}`).join(', ')}` : ''}${z.type === 'farm' && !z.branch ? ` · climate ${Math.round(z.clim * 100)}%` : ''}</div>
    ${rv ? `<div class="rbar" style="margin-top:8px;"><span>Deposit left</span><i style="--w:${Math.round(100 * rv.left / Math.max(1, rv.total))}%;--c:${T.color}"></i><span>${Math.round(100 * rv.left / Math.max(1, rv.total))}%</span></div>` : ''}
    ${e.rates.note ? `<p class="deed-hint" style="color:var(--amber)">${e.rates.note}</p>` : ''}
    <div class="ztree">${steps}${branches}</div>
    ${isProc ? `<div class="ztoggle"><span>Buy missing inputs automatically</span><input type="checkbox" ${z.autoBuy ? 'checked' : ''} onchange="zoneToggle('${z.id}','autoBuy',this.checked)"></div>` : ''}
    ${typeof indPanelHTML === 'function' ? indPanelHTML(z) : ''}
    <div class="deed-acts" style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;">
      <button class="btn btn-sm" onclick="zoneToggle('${z.id}','paused',${!z.paused})">${z.paused ? 'Resume' : 'Pause'}</button>
      <button class="btn btn-sm" onclick="openPlotPanel('${z.plotIds[0]}')">Back to the land</button>
      <button class="btn btn-sm btn-red" onclick="demolishZone('${z.id}')">Demolish (refund ${fmtShort((z.invested || 0) * 0.35)})</button>
    </div>`;
  window._panelAnchor = { lng: z.pole[0], lat: z.pole[1], h: 0 };
  window._activeZoneId = z.id;
  el.classList.add('open');
  placeAnchoredPanel();
}
function upgradeZone(id, i) {
  const z = S.zones.find(x => x.id === id), T = ZONE_TYPES[z.type], t = T.tiers[i];
  if (!t || z.branch || i !== z.tier + 1) return;
  const cost = stepCost(z, t);
  if (S.player.money < cost) { toast(`Need ${fmtMoney(cost)}`, 'red'); return; }
  econPay(-cost, 'construction'); z.invested += cost; z.tier = i; z.readyAt = absHour() + buildHours(z, t);
  zonesChanged(); toast(`Upgrading to ${t.n}`, 'green'); openZonePanel(id); refreshAllUI();
}
function branchZone(id, bid) {
  const z = S.zones.find(x => x.id === id), T = ZONE_TYPES[z.type], b = T.branches.find(x => x.id === bid);
  if (!b || z.branch || z.tier !== T.tiers.length - 1) return;
  const cost = stepCost(z, b);
  if (S.player.money < cost) { toast(`Need ${fmtMoney(cost)}`, 'red'); return; }
  econPay(-cost, 'construction'); z.invested += cost; z.branch = bid; z.readyAt = absHour() + buildHours(z, b);
  if (b.machine || b.products) z.product = zoneDefaultProduct(z.type, bid, { res: z.res });
  zonesChanged(); toast(`Building ${b.n}`, 'green'); openZonePanel(id); refreshAllUI();
}
function setZoneProduct(id, v) { const z = S.zones.find(x => x.id === id); if (!z) return; z.product = v; zonesChanged(); openZonePanel(id); }
function zoneToggle(id, k, v) { const z = S.zones.find(x => x.id === id); if (!z) return; z[k] = v; zonesChanged(); openZonePanel(id); }
function demolishZone(id) {
  const z = S.zones.find(x => x.id === id); if (!z) return;
  if (!confirm(`Demolish this ${ZONE_TYPES[z.type].name.toLowerCase()}? You get back ${fmtMoney((z.invested || 0) * 0.35)} of the ${fmtMoney(z.invested || 0)} you put in.`)) return;
  econPay((z.invested || 0) * 0.35, 'construction');
  S.zones = S.zones.filter(x => x !== z);
  zonesChanged(); closeLeftPanel(); toast('Zone demolished; the land is free again', 'amber'); refreshAllUI();
}

/* ---------- 10. the land window: estate, survey, zones ---------- */
function surveyCost(est) { return Math.round(250 + 40 * est.area / ACRE); }
function surveyEstate(plotId) {
  const est = estateOfPlot(plotId); if (!est) return;
  const cost = surveyCost(est);
  if (S.player.money < cost) { toast(`A survey costs ${fmtMoney(cost)}`, 'red'); return; }
  econPay(-cost, 'survey');
  for (const p of est.plots) p.surveyed = true;
  EST.key = '';
  toast('Survey complete: results are on the land card', 'green');
  openPlotPanel(plotId);
}
function estatePanelHTML(p) {
  const est = estateOfPlot(p.id); if (!est) return '';
  const zs = zonesIn(est);
  const used = zs.reduce((a, z) => a + z.area, 0), free = Math.max(0, est.area - used);
  const res = resourcesAt(est.pole[0], est.pole[1]);
  const found = RESOURCES.map(r => [r.id, res[r.id] || 0]).filter(([, v]) => v > 0.02).sort((a, b) => b[1] - a[1]);
  const typeBtn = t => {
    const T = ZONE_TYPES[t], why = zoneBlockers(t, res, est) || (free < 300 ? 'No free land left: demolish a zone or buy more' : '');
    return `<button class="zt-btn" ${why ? `disabled title="${why}"` : `title="${T.blurb}"`} onclick="startZoning('${t}','${p.id}')"><span class="zb-i" style="background:${T.color}">${propIco(T.icon)}</span>${T.name}<small>${why ? (t === 'mine' || t === 'oil') && !est.surveyed ? 'needs survey' : 'unavailable' : 'from ' + fmtShort(T.tiers[0].cost) + '/ac'}</small></button>`;
  };
  return `
    <div class="card" style="padding:10px 12px;margin-top:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div><b>${est.name}</b><div style="font-size:11.5px;color:var(--text-muted);">${est.plots.length > 1 ? `${est.plots.length} plots joined · ` : ''}${fmtAcres(est.area)} · ${fmtAcres(free)} free</div></div>
        <button class="btn btn-sm" onclick="renameEstate('${p.id}')">Rename</button></div>
      ${zs.map(z => { const T = ZONE_TYPES[z.type], b = absHour() < (z.readyAt || 0); return `<div class="zone-row" onclick="openZonePanel('${z.id}')"><span class="zb-i" style="background:${T.color}">${propIco(T.icon)}</span><div><b>${T.name}</b> · ${zoneTitle(z)}<span>${fmtAcres(z.area)} · ${b ? 'under construction' : z.paused ? 'paused' : perHour((z.revHour || 0) - (z.costHour || 0)) + ' profit'}</span></div></div>`; }).join('')}
      <div style="font-size:12px;font-weight:700;margin-top:12px;">Add a zone</div>
      <div style="font-size:11.5px;color:var(--text-muted);">Pick a type, then drag a box over the free land.</div>
      <div class="zt-grid">${Object.keys(ZONE_TYPES).map(typeBtn).join('')}</div>
    </div>
    <div class="card" style="padding:10px 12px;margin-top:8px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><b>Under the ground</b>
        ${est.surveyed ? '<span class="tag tag-green">surveyed</span>' : `<button class="btn btn-sm btn-primary" ${S.player.money < surveyCost(est) ? 'disabled' : ''} onclick="surveyEstate('${p.id}')">Survey for ${fmtShort(surveyCost(est))}</button>`}</div>
      ${est.surveyed ? (found.length ? found.map(([id, v]) => `<div class="rbar"><span>${goodName(id)}</span><i style="--w:${Math.round(v / 1.5 * 100)}%"></i><span>${richWord(v)}</span></div>`).join('') : '<div style="font-size:12px;color:var(--text-muted);margin-top:4px;">No ore or oil worth digging here. Farms, forests, factories and power still work.</div>')
        : '<div style="font-size:12px;color:var(--text-muted);margin-top:4px;">A survey shows the ore and oil under this land. Mines and oil fields need one.</div>'}
    </div>`;
}

/* ---------- 11. map layers: zone ground patterns and outlines ---------- */
function zonePattern(kind) {
  const N = 64, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const x = cv.getContext('2d');
  const fill = c => { x.fillStyle = c; x.fillRect(0, 0, N, N); };
  const rows = (c, w, gap, ang = 0) => { x.save(); x.translate(N / 2, N / 2); x.rotate(ang); x.fillStyle = c; for (let i = -N; i < N; i += gap) x.fillRect(-N, i, 2 * N, w); x.restore(); };
  const dots = (c, r, n, seed) => { x.fillStyle = c; for (let i = 0; i < n; i++) { const a = hash01(i, seed), b = hash01(seed, i * 3.1); x.beginPath(); x.arc(a * N, b * N, r, 0, 7); x.fill(); } };
  switch (kind) {
    case 'farm0': fill('#c9b27a'); rows('#7ea84a', 3, 8); break;
    case 'farm1': fill('#8dbb55'); rows('#5f9a2e', 3, 8); break;
    case 'farm2': fill('#e2c766'); rows('#c9a640', 3, 8); break;
    case 'greenhouse': fill('#e6edf0'); rows('#c4d3da', 2, 16); rows('#c4d3da', 2, 16, Math.PI / 2); break;
    case 'ranch': fill('#9cc464'); dots('#86ad52', 3, 14, 3); break;
    case 'mine': fill('#a98b72'); rows('#937358', 4, 12); dots('#7a5d46', 2, 10, 7); break;
    case 'oil': fill('#d8cdb4'); dots('#bfb193', 1.6, 40, 11); break;
    case 'forest': fill('#4a7f3a'); dots('#3a6b2d', 7, 12, 5); dots('#5d9448', 4, 10, 9); break;
    case 'industry': fill('#b9bec4'); rows('#a7adb4', 1, 16); rows('#a7adb4', 1, 16, Math.PI / 2); break;
    case 'solar': fill('#9fb38a'); for (let i = 0; i < N; i += 12) { x.fillStyle = '#263a5e'; x.fillRect(0, i, N, 7); } break;
    case 'wind': fill('#a9c97a'); dots('#98b96b', 2, 18, 13); break;
    case 'gas': fill('#c2c6cb'); rows('#b0b5bb', 2, 12); break;
    case 'build': fill('#cdbf9f'); rows('#b9a983', 2, 10, Math.PI / 4); break;
  }
  return x.getImageData(0, 0, N, N);
}
function setupZoneLayers() {
  if (!map || map.getSource('cr-zones')) return;
  for (const k of ['farm0', 'farm1', 'farm2', 'greenhouse', 'ranch', 'mine', 'oil', 'forest', 'industry', 'solar', 'wind', 'gas', 'build']) {
    if (!map.hasImage('zp-' + k)) map.addImage('zp-' + k, zonePattern(k), { pixelRatio: 2 });
  }
  map.addSource('cr-zones', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'cr-zones-fill', type: 'fill', source: 'cr-zones', minzoom: 11, paint: { 'fill-pattern': ['get', 'pat'], 'fill-opacity': 0.95 } });
  map.addLayer({ id: 'cr-zones-line', type: 'line', source: 'cr-zones', minzoom: 11, paint: { 'line-color': ['get', 'color'], 'line-width': 2.2 } });
  map.addSource('cr-estate-sel', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'cr-estate-sel-fill', type: 'fill', source: 'cr-estate-sel', paint: { 'fill-color': 'rgba(245, 158, 11, 0.22)' } });
  map.addLayer({ id: 'cr-estate-sel-line', type: 'line', source: 'cr-estate-sel', paint: { 'line-color': '#f59e0b', 'line-width': 4 } });
  map.addSource('cr-zone-draft', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'cr-zone-draft-fill', type: 'fill', source: 'cr-zone-draft', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.28 } });
  map.addLayer({ id: 'cr-zone-draft-line', type: 'line', source: 'cr-zone-draft', paint: { 'line-color': ['get', 'color'], 'line-width': 2.5, 'line-dasharray': [2, 1.5] } });
  syncZonesGeoJSON();
}
function zonePat(z) {
  if (absHour() < (z.readyAt || 0) && z.tier === 0 && !z.branch) return 'zp-build';
  if (z.type === 'farm') return 'zp-' + (z.branch === 'greenhouse' ? 'greenhouse' : z.branch === 'ranch' ? 'ranch' : 'farm' + Math.min(2, z.tier));
  if (z.type === 'power') return 'zp-' + (z.product || 'solar');
  return 'zp-' + z.type;
}
function syncZonesGeoJSON() {
  const src = map && map.getSource('cr-zones'); if (!src) return;
  src.setData({ type: 'FeatureCollection', features: (S.zones || []).map(z => ({ type: 'Feature', properties: { id: z.id, pat: zonePat(z), color: ZONE_TYPES[z.type].color }, geometry: { type: 'MultiPolygon', coordinates: z.geom } })) });
}
// a click on a zone opens it (returns true when handled)
function zoneClickAt(e) {
  if (!map || !map.getLayer('cr-zones-fill')) return false;
  const f = map.queryRenderedFeatures(e.point, { layers: ['cr-zones-fill'] })[0];
  if (!f) return false;
  openZonePanel(f.properties.id);
  return true;
}
// owned land outline: one dissolved border per estate
function estateOutlineFeatures() {
  return ownedPlots().map(p => ({ type: 'Feature', properties: { id: p.id, owned: true }, geometry: { type: 'Polygon', coordinates: [p.ring] } }));
}
// a bold border around the whole estate you clicked, so you can see exactly how much land it is
function highlightEstate(plotId) {
  const src = map && map.getSource('cr-estate-sel'); if (!src) return;
  const e = plotId && estateOfPlot(plotId);
  src.setData({ type: 'FeatureCollection', features: e ? e.plots.map(p => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [p.ring] } })) : [] });
}

/* ---------- 12. 3D props on zones ---------- */
const PROPS = { group: null, dirty: true, anchorKey: '', parts: null, anim: [], t0: performance.now() };
function propParts() {
  if (PROPS.parts) return PROPS.parts;
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
  const box = (w, h, d, y = h / 2) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, y, 0); return g; };
  const cyl = (r1, r2, h, s = 12, y = h / 2) => { const g = new THREE.CylinderGeometry(r1, r2, h, s); g.translate(0, y, 0); return g; };
  const prism = (w, h, d, y) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.lineTo(-w / 2, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); g.translate(0, y, -d / 2); return g; };
  const P = {};
  const add = (k, list, opt = {}) => { P[k] = { list, ...opt }; };
  add('barn', [[box(12, 7, 9), M(0xb83a2e)], [prism(12.8, 4.5, 9.6, 7), M(0x5b3a32)], [box(3.2, 4.2, 0.3, 2.1).translate(0, 0, 4.6), M(0xf1e6d0)]], { shadow: true });
  add('silo', [[cyl(2.3, 2.3, 12), M(0xcfd6dc, { metalness: 0.3 })], [new THREE.SphereGeometry(2.3, 12, 8, 0, 6.3, 0, 1.6).translate(0, 12, 0), M(0x9aa6b0, { metalness: 0.3 })]], { shadow: true });
  add('hay', [[cyl(1.1, 1.1, 1.6, 10).rotateZ(Math.PI / 2).translate(0, 1.1, 0), M(0xe0c060)]]);
  add('tractor', [[box(3.2, 1.6, 2, 1.2), M(0x2e8b3a)], [box(1.4, 1.4, 1.8, 2.6).translate(-0.6, 0, 0), M(0x24702e)], [cyl(1.1, 1.1, 0.5, 10).rotateX(Math.PI / 2).translate(-1, 1.1, 1.1), M(0x222222)], [cyl(1.1, 1.1, 0.5, 10).rotateX(Math.PI / 2).translate(-1, 1.1, -1.1), M(0x222222)]]);
  add('house', [[box(9, 5, 7), M(0xf2ead8)], [prism(9.6, 3.2, 7.6, 5), M(0x6d4c41)]], { shadow: true });
  add('pivot', [[box(56, 0.35, 0.35, 2.6).translate(28, 0, 0), M(0xb0b8c0, { metalness: 0.4 })], [box(0.5, 2.6, 0.5), M(0x8a949e)]]);
  add('greenhouse', [[box(8, 2.8, 22), M(0xe3f1f5, { transparent: true, opacity: 0.8, roughness: 0.2 })], [prism(8, 1.6, 22, 2.8), M(0xf2fafc, { transparent: true, opacity: 0.85, roughness: 0.2 })]]);
  add('cow', [[box(1.7, 1.1, 0.75, 1.1), M(0x6d4c41)], [box(0.5, 0.5, 0.5, 1.4).translate(1.0, 0, 0), M(0x4e342e)]]);
  add('pumpbase', [[box(1.4, 3.6, 1.2), M(0x46515a)], [box(5, 0.5, 2, 0.25), M(0x7d8790)]], { shadow: true });
  add('pumpbeam', [[box(7, 0.55, 0.55, 0).translate(0.6, 0, 0), M(0xf5a524)], [box(1.1, 1.8, 0.6, -0.7).translate(4.1, 0, 0), M(0xf5a524)]], { anim: 'rock', pivotY: 3.8 });
  add('tank', [[cyl(4, 4, 5.5, 16), M(0xe8e4da, { metalness: 0.2 })], [cyl(4, 3.2, 0.8, 16, 5.9), M(0xc9c3b6)]], { shadow: true });
  add('derrick', [[new THREE.ConeGeometry(2.8, 20, 4).translate(0, 10, 0), M(0x7d8790, { wireframe: true })], [box(5, 0.6, 5), M(0x46515a)]]);
  add('headframe', [[new THREE.ConeGeometry(3.5, 18, 4).translate(0, 9, 0), M(0x5d4037, { wireframe: true })], [new THREE.TorusGeometry(2, 0.25, 6, 16).translate(0, 17, 0), M(0x3e2723)], [box(8, 4, 8), M(0x8d6e63)]], { shadow: true });
  add('pile', [[new THREE.ConeGeometry(6, 5, 10).translate(0, 2.5, 0), M(0x6b4f3a)]]);
  add('truck', [[box(4.4, 2.2, 2.6, 1.6), M(0xf2b705)], [box(2, 2.4, 2.6, 1.7).translate(-3.1, 0, 0), M(0xe09c00)], [box(6.8, 0.8, 2.4, 0.4).translate(-0.6, 0, 0), M(0x333333)]]);
  add('conveyor', [[box(26, 0.8, 1.4, 4).rotateZ(0.18), M(0x5f6a73)], [box(0.6, 4, 0.6), M(0x46515a)]]);
  add('tree', [[cyl(0.35, 0.45, 2.5, 6), M(0x6d4c41)], [new THREE.ConeGeometry(2.4, 6.5, 8).translate(0, 5.5, 0), M(0x2f6b2a)]]);
  add('logs', [[cyl(0.5, 0.5, 8, 8).rotateX(Math.PI / 2).translate(0, 0.5, 0), M(0x8d6e63)], [cyl(0.5, 0.5, 8, 8).rotateX(Math.PI / 2).translate(1.0, 0.5, 0), M(0x795548)], [cyl(0.5, 0.5, 8, 8).rotateX(Math.PI / 2).translate(0.5, 1.35, 0), M(0x8d6e63)]]);
  add('factory', [[box(26, 9, 18), M(0xd8dade)], [prism(8.6, 3, 18, 9).translate(-8.6, 0, 0), M(0x7f8a96)], [prism(8.6, 3, 18, 9), M(0x7f8a96)], [prism(8.6, 3, 18, 9).translate(8.6, 0, 0), M(0x7f8a96)], [cyl(1, 1.2, 20, 10).translate(10, 0, 6), M(0xa0522d)]], { shadow: true });
  add('warehouse', [[box(30, 7, 20), M(0xd9cfb8)], [box(30.6, 0.6, 20.6, 7.3), M(0x8a8f96)]], { shadow: true });
  add('panel', [[box(5, 0.12, 2.6, 0).rotateX(-0.45).translate(0, 1.3, 0), M(0x22345a, { metalness: 0.5, roughness: 0.3 })], [box(0.2, 1.2, 0.2), M(0x9aa3ab)]]);
  add('turbine', [[cyl(0.55, 1.0, 60, 10), M(0xf4f6f8)], [box(3, 2, 2, 60), M(0xe9edf0)]], { shadow: true });
  add('blades', [[box(0.6, 26, 0.25, 13), M(0xf9fbfc)], [box(0.6, 26, 0.25, 13).rotateZ(2.094), M(0xf9fbfc)], [box(0.6, 26, 0.25, 13).rotateZ(4.189), M(0xf9fbfc)]], { anim: 'spin', pivotY: 61 });
  add('crane', [[box(1.2, 26, 1.2), M(0xf2b705)], [box(22, 1, 1, 26).translate(6, 0, 0), M(0xf2b705)], [box(4, 2, 3, 0).translate(0, 0, 0), M(0x777777)]]);
  add('stack', [[cyl(1.4, 1.8, 24, 12), M(0xb0b5ba)], [cyl(1.45, 1.45, 2, 12, 20), M(0xd93a3f)]]);
  PROPS.parts = P;
  return P;
}
// sample spots on a grid inside the zone, in local scene metres
function zoneSpots(z, spacing, cap, seed = 1) {
  const g = z.geom, [x0, y0, x1, y1] = multiBBox(g);
  const mLat = 111132.92, mLng = 111412.84 * Math.cos(z.pole[1] * Math.PI / 180);
  if (cap <= 24) {
    // a handful of things: scatter them anywhere inside, kept apart from each other and the edge
    const out = [], margin = Math.min(12, spacing * 0.4);
    for (let i = 0; i < cap * 60 && out.length < cap; i++) {
      const x = x0 + (x1 - x0) * hash01(i * 1.37 + seed, seed * 2.1), y = y0 + (y1 - y0) * hash01(seed * 3.3, i * 0.91 + seed);
      if (!pointInMulti(x, y, g)) continue;
      let ok = true;
      for (const poly of g) { const ring = poly[0]; for (let k = 0; k < ring.length - 1 && ok; k++) if (segDist(x, y, ring[k], ring[k + 1]) < margin) ok = false; }
      for (const o of out) if (ok && Math.hypot((o[0] - x) * mLng, (o[1] - y) * mLat) < spacing) ok = false;
      if (ok) out.push([x, y]);
    }
    return out;
  }
  // widen the grid on big zones so the props spread over the whole area
  const fit = Math.sqrt(z.area / (cap * 1.15));
  if (fit > spacing) spacing = fit;
  const dLat = spacing / mLat, dLng = spacing / mLng, out = [];
  for (let y = y0 + dLat / 2; y < y1; y += dLat) {
    for (let x = x0 + dLng / 2; x < x1; x += dLng) {
      const jx = x + (hash01(x * 1e3, y * 1e3 + seed) - 0.5) * dLng * 0.3, jy = y + (hash01(y * 1e3, x * 1e3 - seed) - 0.5) * dLat * 0.3;
      if (!pointInMulti(jx, jy, g)) continue;
      // keep a margin from the edge
      let near = false;
      for (const poly of g) { const ring = poly[0]; for (let k = 0; k < ring.length - 1 && !near; k++) if (segDist(jx, jy, ring[k], ring[k + 1]) < spacing * 0.35) near = true; }
      if (near) continue;
      out.push([jx, jy]);
    }
  }
  // thin out evenly to the cap
  if (out.length > cap) { const step = out.length / cap; return Array.from({ length: cap }, (_, i) => out[Math.floor(i * step)]); }
  return out;
}
function zoneLayout(z) {
  const L = [], ac = z.area / ACRE, yard = z.pole, building = absHour() < (z.readyAt || 0);
  const put = (k, ll, rot = 0, s = 1) => L.push([k, ll, rot, s]);
  const near = (dx, dy) => [yard[0] + dx / (111412.84 * Math.cos(yard[1] * Math.PI / 180)), yard[1] + dy / 111132.92];
  const rot = hash01(yard[0], yard[1]) * Math.PI;
  if (building) {
    put('crane', yard, rot); put('pile', near(14, 8), 0, 0.6); put('truck', near(-12, -6), rot);
    if (!z.invested || z.tier === 0 && !z.branch) return L;
  }
  const step = zoneStep(z);
  if (z.type === 'farm') {
    if (z.branch === 'greenhouse') { for (const p of zoneSpots(z, 16, 160, 2)) put('greenhouse', p, rot); put('barn', near(0, 0), rot); return L; }
    put('barn', near(0, 0), rot); put('house', near(-20, -6), rot); put('silo', near(10, 8)); if (z.tier >= 1) put('silo', near(15, 8));
    zoneSpots(z, 90, Math.min(8, 1 + Math.round(ac / 25)) + z.tier, 19).forEach(p => put('tractor', p, rot));
    if (z.tier >= 2 || z.branch) { put('silo', near(20, 8)); put('truck', near(-10, 10), rot); }
    if (z.branch === 'ranch') { for (const p of zoneSpots(z, 16, 90, 3)) put('cow', p, hash01(p[0], p[1]) * 6.28); return L; }
    if (z.tier === 1) for (const p of zoneSpots(z, 120, Math.max(1, Math.min(14, Math.round(ac / 30))), 4)) put('pivot', p, hash01(p[1], p[0]) * 6.28);
    for (const p of zoneSpots(z, z.tier >= 2 ? 26 : 38, 70, 5)) put('hay', p, hash01(p[0], p[1]) * 3);
  } else if (z.type === 'mine') {
    put('headframe', near(0, 0)); put('conveyor', near(18, 0), rot);
    const piles = Math.min(18, Math.round(2 + ac / 5) + z.tier * 2 + (z.branch ? 3 : 0));
    zoneSpots(z, 28, piles, 6).forEach(p => put('pile', p, 0, 0.8 + hash01(p[0], p[1]) * 0.6));
    const trucks = Math.min(24, Math.round(3 + ac / 4) + z.tier * 2 + (z.branch === 'strip' ? 6 : z.branch ? 2 : 0));
    zoneSpots(z, 60, Math.min(6, 1 + Math.round(ac / 12)), 17).forEach(p => put('conveyor', p, hash01(p[0], p[1]) * 6.28));
    zoneSpots(z, 22, trucks, 7).forEach(p => put('truck', p, hash01(p[1], p[0]) * 6.28));
    if (z.tier >= 2 || z.branch) put('factory', near(-26, 14), rot, 0.8);
    if (z.branch === 'shaft') put('headframe', near(-16, -16));
  } else if (z.type === 'oil') {
    const n = Math.min(40, Math.max(1, Math.round(ac * (z.branch ? 0.9 : [0.15, 0.4, 0.6][z.tier]))) + 1);
    zoneSpots(z, z.branch === 'frack' ? 45 : 60, n, 8).forEach(p => put('pump', p, hash01(p[0], p[1]) * 6.28));
    if (z.tier >= 1 || z.branch) { put('tank', near(0, 0)); put('tank', near(10, 0)); }
    if (z.tier >= 2 || z.branch) { put('tank', near(20, 0)); put('warehouse', near(6, 16), rot, 0.6); }
    if (z.branch === 'frack') zoneSpots(z, 120, 4, 9).forEach(p => put('derrick', p));
  } else if (z.type === 'forest') {
    const dense = z.branch === 'plantation' ? 9 : [13, 11, 10][Math.min(2, z.tier)] || 10;
    zoneSpots(z, dense, 700, 10).forEach(p => put('tree', p, 0, 0.75 + hash01(p[0], p[1]) * 0.6));
    if (z.tier >= 2 || z.branch) { put('logs', near(0, 0), rot); put('logs', near(6, 4), rot); put('truck', near(-8, 2), rot); }
    if (z.branch === 'sawmill') put('warehouse', near(0, 16), rot, 0.8);
  } else if (z.type === 'industry') {
    const n = Math.max(1, Math.min(30, Math.round(ac * [0.6, 1, 1.4][Math.min(2, z.tier)] * (z.branch ? 1.5 : 1))));
    zoneSpots(z, 48, n, 11).forEach((p, i) => put(i % 3 === 2 ? 'warehouse' : 'factory', p, rot));
    if (z.branch === 'heavy') zoneSpots(z, 90, 4, 12).forEach(p => put('stack', p));
    zoneSpots(z, 40, Math.min(8, n), 13).forEach(p => put('truck', p, rot));
  } else if (z.type === 'power') {
    if (z.product === 'wind') zoneSpots(z, 130, 24, 14).forEach(p => put('turbine', p, rot));
    else if (z.product === 'gas') { put('factory', near(0, 0), rot); put('stack', near(14, -8)); put('stack', near(20, -8)); put('tank', near(-16, 10)); }
    else zoneSpots(z, 7, 900, 15).forEach(p => put('panel', p, rot));
    if (z.branch === 'storage') put('warehouse', near(0, 0), rot, 0.6);
  }
  return L;
}
function rebuildZoneProps() {
  PROPS.dirty = false;
  PROPS.anchorKey = threeAnchor.lng + ',' + threeAnchor.lat;
  if (!PROPS.group) { PROPS.group = new THREE.Group(); threeScene.add(PROPS.group); }
  const G = PROPS.group;
  while (G.children.length) { const m = G.children.pop(); m.dispose && m.dispose(); }
  PROPS.anim = [];
  const parts = propParts(), byKind = {};
  const c = map.getCenter();
  for (const z of S.zones || []) {
    if (haversineMeters([c.lng, c.lat], z.pole) > 20000) continue;
    for (const [k0, ll, r, s] of zoneLayout(z)) {
      const kinds = k0 === 'pump' ? ['pumpbase', 'pumpbeam'] : k0 === 'turbine' ? ['turbine', 'blades'] : [k0];
      const m = lngLatToMeters(ll[0], ll[1]);
      for (const k of kinds) (byKind[k] = byKind[k] || []).push([m.x, m.z, r, s, hash01(ll[0] * 1e4, ll[1] * 1e4) * 6.28]);
    }
  }
  const tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (const [k, arr] of Object.entries(byKind)) {
    const P = parts[k]; if (!P) continue;
    for (const [geo, mat] of P.list) {
      const im = new THREE.InstancedMesh(geo, mat, arr.length);
      im.frustumCulled = false;
      im.castShadow = !!P.shadow; im.receiveShadow = false;
      arr.forEach(([x, zz, r, s], i) => { q.setFromAxisAngle(up, r); tmp.compose(new THREE.Vector3(x, P.pivotY || 0, zz), q, new THREE.Vector3(s, s, s)); im.setMatrixAt(i, tmp); });
      im.instanceMatrix.needsUpdate = true;
      G.add(im);
      if (P.anim) PROPS.anim.push({ im, arr, kind: P.anim, pivotY: P.pivotY || 0 });
    }
  }
}
// called from the 3D layer each frame
function zonePropsFrame(z) {
  if (typeof THREE === 'undefined' || !threeScene) return;
  const has = (S.zones || []).length > 0;
  if (!has) { if (PROPS.group) PROPS.group.visible = false; return; }
  if (PROPS.dirty || PROPS.anchorKey !== threeAnchor.lng + ',' + threeAnchor.lat) rebuildZoneProps();
  PROPS.group.visible = z >= 14;
  if (!PROPS.group.visible || !PROPS.anim.length || S.sim.speed <= 0) return;
  // pumpjacks rock and turbine blades turn
  const t = (performance.now() - PROPS.t0) / 1000 * Math.min(4, 0.6 + S.sim.speed * 0.4);
  const tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler();
  for (const A of PROPS.anim) {
    A.arr.forEach(([x, zz, r, s, ph], i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r);
      const fl = A.kind === 'flicker' ? 0.75 + 0.35 * Math.abs(Math.sin(t * 7.3 + ph) * Math.sin(t * 3.1 + ph * 2)) : 1;
      if (A.kind === 'rock') e.set(0, 0, Math.sin(t * 1.6 + ph) * 0.32); else if (A.kind === 'flicker') e.set(0, t * 2 + ph, 0); else e.set(0, 0, t * 1.2 + ph);
      q2.setFromEuler(e); q.multiply(q2);
      tmp.compose(new THREE.Vector3(x, A.pivotY * s, zz), q, A.kind === 'flicker' ? new THREE.Vector3(s * (2 - fl) * 0.9, s * fl * 1.2, s * (2 - fl) * 0.9) : new THREE.Vector3(s, s, s));
      A.im.setMatrixAt(i, tmp);
    });
    A.im.instanceMatrix.needsUpdate = true;
  }
}

/* ---------- 13. boot: saves and the old land units ---------- */
function propertyBoot() {
  S.zones = S.zones || [];
  S.landNames = S.landNames || {};
  EST.key = ''; PIN.dirty = true; PROPS.dirty = true;
  // land used to take single machines; it now takes zones. Refund the old units at today's price.
  let refund = 0, n = 0;
  for (const h of S.holdings) {
    if (h.kind !== 'land' || !h.extractors || !h.extractors.length) continue;
    for (const ex of h.extractors) { refund += S.market[ex.goodId]?.ask || goodById(ex.goodId)?.ask || 0; n++; }
    h.extractors = [];
  }
  if (refund > 0) {
    S.player.money += refund;
    setTimeout(() => toast(`Land now uses zones: ${n} old machine${n > 1 ? 's were' : ' was'} refunded for ${fmtMoney(refund)}. Open your land to zone it.`, 'amber'), 2500);
  }
  if (map && map.getSource('cr-zones')) syncZonesGeoJSON();
}
