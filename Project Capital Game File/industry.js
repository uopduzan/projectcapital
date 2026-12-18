/* ============================================================================
   PROJECT CAPITAL — INDUSTRY
   The oil & gas chain in depth, and the same pattern for every other industry:
     1. real units and mass-balanced recipes (a barrel of crude in, its slate out)
     2. refinery and petrochemical campuses, priced at real-world capital costs
     3. on-site storage: tanks, silos, pads; production stops when they are full
     4. real US infrastructure on the map: pipelines, refineries, terminals,
        grain elevators, ports and barge routes (built from EIA, HIFLD, USDOT, OSM)
     5. shipping: each site sends its output over the cheapest real route
        (road, rail, pipeline or barge) with a carrier you choose
   Loaded after property.js; it extends the zone functions defined there.
   ============================================================================ */

/* ---------- 1. units, goods and recipes ---------- */
// display unit and mass of one unit, for every good the chain touches
const GOOD_UNIT = {
  crude_oil: 'bbl', fuel_oil: 'bbl', gasoline: 'gal', diesel: 'gal', jet_fuel: 'gal', naphtha: 'gal', propane: 'gal', ethanol: 'gal',
  asphalt: 't', petcoke: 't', sulfur: 't', ddgs: 't', wood_chips: 't', wood_pulp: 't', paper_roll: 't', cardboard: 't', slag: 't',
  petrochemicals: 'lb', plastic_pellet: 'lb', plastic_sheet: 'lb', soy_oil: 'lb', cotton: 'lb', plastic_part: 'part',
  corn: 'bu', soybeans: 'bu', wheat: 'bu', iron_ore: 't', coal: 't', copper_ore: 't', bauxite: 't'
};
const KG_PER = {
  crude_oil: 136, fuel_oil: 157, gasoline: 2.80, diesel: 3.22, jet_fuel: 3.05, naphtha: 2.70, propane: 1.92, ethanol: 2.99,
  asphalt: 1000, petcoke: 1000, sulfur: 1000, ddgs: 1000, wood_chips: 1000, wood_pulp: 1000, paper_roll: 1000, cardboard: 1000, slag: 1000,
  petrochemicals: 0.4536, plastic_pellet: 0.4536, plastic_sheet: 0.4536, soy_oil: 0.4536, cotton: 0.4536, plastic_part: 0.25,
  corn: 25.4, soybeans: 27.2, wheat: 27.2, iron_ore: 1000, coal: 1000, copper_ore: 1000, bauxite: 1000, timber: 20, lumber: 12
};
// wholesale prices. `rescale` means the unit itself changed (naphtha used to be priced per drum, now per gallon):
// old recipes and stock are converted so they keep their value.
const REUNIT = [
  { id: 'crude_oil', ask: 72.50, bid: 70.40, vol: 16500000 },
  { id: 'gasoline', ask: 2.14, bid: 2.06, vol: 380000000 },
  { id: 'diesel', ask: 2.34, bid: 2.26, vol: 165000000 },
  { id: 'jet_fuel', ask: 2.24, bid: 2.16, vol: 68000000 },
  { id: 'naphtha', ask: 1.66, bid: 1.58, vol: 88000000, rescale: true },
  { id: 'propane', ask: 0.81, bid: 0.75, vol: 52000000, rescale: true },
  { id: 'asphalt', ask: 485, bid: 455, vol: 160000, rescale: true },
  { id: 'petrochemicals', ask: 0.53, bid: 0.49, vol: 420000000, rescale: true },
  { id: 'plastic_pellet', ask: 0.70, bid: 0.64, vol: 360000000, rescale: true },
  { id: 'plastic_sheet', ask: 1.18, bid: 1.06, vol: 110000000, rescale: true },
  { id: 'plastic_part', ask: 2.45, bid: 2.10, vol: 95000000, rescale: true },
  { id: 'corn', ask: 4.70, bid: 4.50, vol: 42000000, rescale: true },
  { id: 'soybeans', ask: 10.45, bid: 10.10, vol: 14500000, rescale: true },
  { id: 'wheat', ask: 5.95, bid: 5.65, vol: 11000000, rescale: true },
  { id: 'cotton', ask: 0.79, bid: 0.73, vol: 19000000, rescale: true },
  { id: 'soy_oil', ask: 0.52, bid: 0.48, vol: 8200000, rescale: true }
];
const IND_GOODS = [
  { id: 'fuel_oil', name: 'Residual Fuel Oil', cat: 'Fuel', icon: '🛢️', ask: 58.00, bid: 54.50, vol: 900000 },
  { id: 'petcoke', name: 'Petroleum Coke', cat: 'Fuel', icon: '🪨', ask: 95.00, bid: 84.00, vol: 185000 },
  { id: 'sulfur', name: 'Recovered Sulfur', cat: 'Industrial', icon: '🟡', ask: 112.00, bid: 98.00, vol: 52000 },
  { id: 'ethanol', name: 'Ethanol', cat: 'Fuel', icon: '🧪', ask: 1.78, bid: 1.68, vol: 42000000 },
  { id: 'ddgs', name: 'DDGs & Soy Meal', cat: 'Food', icon: '🥣', ask: 230.00, bid: 212.00, vol: 240000 },
  { id: 'wood_chips', name: 'Wood Chips', cat: 'Raw', icon: '🪵', ask: 62.00, bid: 48.00, vol: 450000 },
  { id: 'wood_pulp', name: 'Wood Pulp', cat: 'Industrial', icon: '🧻', ask: 780.00, bid: 710.00, vol: 190000 },
  { id: 'paper_roll', name: 'Paper Roll', cat: 'Industrial', icon: '📜', ask: 1080.00, bid: 970.00, vol: 140000 },
  { id: 'cardboard', name: 'Cardboard Boxes', cat: 'Industrial', icon: '📦', ask: 1350.00, bid: 1210.00, vol: 115000 },
  { id: 'slag', name: 'Furnace Slag', cat: 'Raw', icon: '🪨', ask: 22.00, bid: 16.00, vol: 310000 },
  { id: 'appliance', name: 'Home Appliance', cat: 'Electronics', icon: '🧺', ask: 680.00, bid: 540.00, vol: 42000 },
  { id: 'computer', name: 'Desktop Computer', cat: 'Electronics', icon: '💻', ask: 1150.00, bid: 940.00, vol: 28000 }
];
// refinery slates: what one barrel (42 gal, ~136 kg) of crude becomes. Mass balances to within a few percent.
const SLATES = {
  rf_t0: { name: 'Topping slate', out: { gasoline: 7.5, naphtha: 9, diesel: 10.5, jet_fuel: 3.8, propane: 1.0, fuel_oil: 0.25, sulfur: 0.0002 } },
  rf_t1: { name: 'Hydroskimming slate', out: { gasoline: 13.5, naphtha: 6, diesel: 11.5, jet_fuel: 4.0, propane: 1.6, fuel_oil: 0.13, asphalt: 0.006, sulfur: 0.0006 } },
  rf_t2: { name: 'Cracking (FCC) slate', out: { gasoline: 18.5, naphtha: 2.8, diesel: 12.0, jet_fuel: 4.1, propane: 2.1, fuel_oil: 0.05, asphalt: 0.006, petcoke: 0.006, sulfur: 0.0010 } },
  rf_t3: { name: 'Full-conversion slate', out: { gasoline: 19.8, naphtha: 1.6, diesel: 13.0, jet_fuel: 4.4, propane: 2.0, fuel_oil: 0.01, asphalt: 0.004, petcoke: 0.008, sulfur: 0.0014 } },
  rf_coker: { name: 'Deep coking slate (heavy sour crude)', out: { gasoline: 18.8, naphtha: 1.5, diesel: 13.4, jet_fuel: 4.3, propane: 2.0, petcoke: 0.019, sulfur: 0.0018 } },
  rf_petro: { name: 'Petrochemical slate (max naphtha)', out: { gasoline: 14.5, naphtha: 8.5, diesel: 12.0, jet_fuel: 4.0, propane: 3.6, fuel_oil: 0.015, asphalt: 0.004, petcoke: 0.009, sulfur: 0.0012 } }
};
const IND_RECIPES = {
  refinery: Object.entries(SLATES).map(([id, s]) => ({ id, name: s.name, inputs: { crude_oil: 1 }, out: s.out, desc: 'Per barrel of crude' })),
  cracker: [
    { id: 'cp_part', name: 'Mould plastic parts', inputs: { plastic_pellet: 1.1 }, out: { plastic_part: 1.92 }, opex: 0.55, desc: 'Injection moulding' },
    { id: 'cp_sheet', name: 'Extrude plastic sheet', inputs: { plastic_pellet: 1.0 }, out: { plastic_sheet: 0.98 }, opex: 0.12, desc: 'Sheet and packaging stock' },
    { id: 'cp_polymerize', name: 'Polymerise resin pellets', inputs: { petrochemicals: 1.0 }, out: { plastic_pellet: 0.97 }, opex: 0.05, desc: 'Monomers into PE/PP pellets' },
    { id: 'cp_crack_naphtha', name: 'Crack naphtha into monomers', inputs: { naphtha: 1.0 }, out: { petrochemicals: 5.5 }, opex: 0.28, desc: 'Ethylene and propylene from naphtha' },
    { id: 'cp_crack_propane', name: 'Crack propane into monomers', inputs: { propane: 1.0 }, out: { petrochemicals: 3.8 }, opex: 0.22, desc: 'Ethylene and propylene from LPG' },
    { id: 'cp_integrated', name: 'Naphtha to resin pellets (integrated)', inputs: { naphtha: 1.0 }, out: { plastic_pellet: 5.3 }, opex: 0.42, desc: 'Cracker and polymer plant in one' }
  ],
  // processing lines the Factory zone can run
  grain_mill: [
    { id: 'gm_ethanol', name: 'Corn to ethanol and DDGs', inputs: { corn: 1 }, out: { ethanol: 2.8, ddgs: 0.0077 }, desc: 'Dry-mill ethanol plant' },
    { id: 'gm_crush', name: 'Crush soybeans to oil and meal', inputs: { soybeans: 1 }, out: { soy_oil: 11.0, ddgs: 0.0215 }, desc: 'Oilseed crushing' }
  ],
  pulp_mill: [
    { id: 'pm_pulp', name: 'Digest wood chips into pulp', inputs: { wood_chips: 2.4 }, out: { wood_pulp: 1.0 }, desc: 'Kraft pulping' },
    { id: 'pm_paper', name: 'Roll pulp into paper', inputs: { wood_pulp: 1.05 }, out: { paper_roll: 1.0 }, desc: 'Paper machine' },
    { id: 'pm_cardboard', name: 'Corrugate paper into boxes', inputs: { paper_roll: 1.04 }, out: { cardboard: 1.0 }, desc: 'Box plant' }
  ],
  sawmill: [{ id: 'sw_lumber_chips', name: 'Saw timber into lumber and chips', inputs: { timber: 3.0 }, out: { lumber: 2.2, wood_chips: 0.03 }, desc: 'Dimension lumber plus a chip by-product' }],
  steel_mill: [{ id: 'sm_iron_slag', name: 'Blast furnace: iron and slag', inputs: { iron_ore: 2.5, coal: 1.2 }, out: { iron_bar: 1.5, slag: 0.45 }, desc: 'Pig iron with slag sold to cement makers' }],
  fab_line: [
    { id: 'fb_computer', name: 'Assemble desktop computers', inputs: { circuit_board: 1.2, silicon_wafer: 0.6, aluminium: 4, plastic_part: 8, cardboard: 0.012 }, out: { computer: 1 }, desc: 'Boards, chips, a case and a box' },
    { id: 'fb_appliance', name: 'Assemble home appliances', inputs: { steel_sheet: 1.2, copper_wire: 0.4, plastic_part: 18, cardboard: 0.02 }, out: { appliance: 1 }, desc: 'Washers, fridges and ovens' }
  ]
};
function gUnit(id) { return GOOD_UNIT[id] || 'unit'; }
function fmtQty(id, q) {
  const u = gUnit(id), a = Math.abs(q);
  const n = a >= 1e9 ? (q / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (q / 1e6).toFixed(a >= 1e7 ? 1 : 2) + 'M' : a >= 1e4 ? (q / 1e3).toFixed(a >= 1e5 ? 0 : 1) + 'k' : a >= 100 ? Math.round(q).toLocaleString() : q.toFixed(a >= 10 ? 1 : 2);
  return `${n} ${u === 'unit' ? '' : u}`.trim();
}
function priceTag(id, p) { return `${fmtMoney(p).replace(/\.00$/, '')}/${gUnit(id) === 'unit' ? 'unit' : gUnit(id)}`; }

// called from econBoot before the economy starts: put the pack into the catalogue, convert old saves once
function industryBoot() {
  ECON.addCatalog(GOODS, RECIPES); // the economy's own catalogue first, so its recipes get converted too
  const factor = {};
  for (const u of REUNIT) {
    const g = goodById(u.id); if (!g) continue;
    const oldMid = (g.ask + g.bid) / 2, newMid = (u.ask + u.bid) / 2;
    if (u.rescale) factor[u.id] = oldMid / newMid;     // new units per old unit, keeping value
    g.ask = u.ask; g.bid = u.bid; g.vol = u.vol;
  }
  for (const g of IND_GOODS) if (!goodById(g.id)) GOODS.push({ ...g });
  for (const g of GOODS) g.unit = gUnit(g.id);
  // old recipes: quantities of re-united goods convert so each line keeps its value
  for (const list of Object.values(RECIPES)) for (const r of list) {
    if (r._ind) continue;
    for (const side of ['inputs', 'out']) for (const id of Object.keys(r[side] || {})) if (factor[id]) r[side][id] = +(r[side][id] * factor[id]).toPrecision(5);
  }
  // the old refinery machine gets a mass-balanced slate
  if (RECIPES.refinery_unit) RECIPES.refinery_unit = [{ id: 'rf_slate', name: 'Refine crude (hydroskimming)', inputs: { crude_oil: 1 }, out: { ...SLATES.rf_t1.out }, desc: 'Per barrel of crude', _ind: true }];
  for (const [m, list] of Object.entries(IND_RECIPES)) {
    const cur = RECIPES[m] || (RECIPES[m] = []);
    for (const r of list) { const i = cur.findIndex(x => x.id === r.id); const rr = { ...r, _ind: true }; if (i >= 0) cur[i] = rr; else cur.push(rr); }
  }
  // saves made before the change: convert stock, reset the markets of goods whose price or unit changed
  if ((S.unitsV || 0) < 1) {
    const conv = (id, q) => factor[id] ? q * factor[id] : q;
    for (const b of S.player.bag || []) if (factor[b.goodId]) b.qty = Math.round(conv(b.goodId, b.qty));
    for (const h of S.holdings || []) for (const k of Object.keys(h.stock || {})) h.stock[k] = conv(k, h.stock[k]);
    if (S.econ && S.econ.mk) for (const u of REUNIT) delete S.econ.mk[u.id];
    for (const u of REUNIT) delete S.market[u.id];
    S.unitsV = 1;
  }
  S.ind = S.ind || { trucks: 0, fleet: [] };
  for (const z of S.zones || []) indZoneDefaults(z);
}

/* ---------- 2. campuses: refinery and petrochemicals, at real capital cost ---------- */
// cap: capacity per acre a day (refinery: barrels of crude; petrochem: lb of feed). max: the tier's limit.
// perCap: capital cost per unit of daily capacity. opex: running cost per barrel (refinery) besides wages.
ZONE_TYPES.refinery = {
  name: 'Oil refinery', color: '#b45309', icon: 'factory', kind: 'campus', unitIn: 'crude_oil',
  blurb: 'Distils crude into fuels. Capacity grows with land and upgrades. Real-world capital costs: a long-term investment.',
  tiers: [
    { n: 'Topping unit', cap: 400, max: 20000, perCap: 3500, opex: 1.6, staffK: 4.0, recipe: 'rf_t0', d: 'One crude column, a truck rack and a small tank farm. 5–20k bbl/d.' },
    { n: 'Hydroskimming refinery', cap: 360, max: 120000, perCap: 9000, opex: 2.3, staffK: 3.8, recipe: 'rf_t1', d: 'Twin towers, a reformer and hydrotreaters. Up to 120k bbl/d.' },
    { n: 'Cracking refinery (FCC)', cap: 330, max: 350000, perCap: 12000, opex: 2.8, staffK: 3.4, recipe: 'rf_t2', d: 'A catalytic cracker, cooling towers and LPG spheres. Up to 350k bbl/d.' },
    { n: 'Mega-refinery', cap: 320, max: 700000, perCap: 14000, opex: 3.0, staffK: 3.0, recipe: 'rf_t3', d: 'Whiting / Port Arthur class: 500–700k bbl/d.' }],
  branches: [
    { id: 'coker', n: 'Deep coker complex', cap: 320, max: 700000, perCap: 15500, opex: 3.4, staffK: 3.2, recipe: 'rf_coker', crudeDiscount: 0.08, d: 'Runs cheaper heavy sour crude (8% off) into more diesel and petroleum coke.' },
    { id: 'petro', n: 'Petrochemical refinery', cap: 320, max: 700000, perCap: 15000, opex: 3.2, staffK: 3.2, recipe: 'rf_petro', d: 'Shifts the slate to naphtha and propane: feedstock for a cracker.' }]
};
ZONE_TYPES.petrochem = {
  name: 'Petrochemicals', color: '#0e7490', icon: 'industry', kind: 'campus',
  blurb: 'Crackers and polymer plants: naphtha and propane into monomers, resin, sheet and moulded parts.',
  tiers: [
    { n: 'Polymer compounder', cap: 20000, max: 600000, perCap: 400, staffK: 0.06, recipes: ['cp_part', 'cp_sheet'], d: 'Moulds and extrudes resin pellets.' },
    { n: 'Naphtha cracker', cap: 24000, max: 3000000, perCap: 160, staffK: 0.03, recipes: ['cp_part', 'cp_sheet', 'cp_polymerize', 'cp_crack_naphtha', 'cp_crack_propane'], d: 'Cracking furnaces and a quench tower.' },
    { n: 'World-scale cracker', cap: 28000, max: 9000000, perCap: 170, staffK: 0.02, recipes: ['cp_part', 'cp_sheet', 'cp_polymerize', 'cp_crack_naphtha', 'cp_crack_propane'], d: 'Rows of furnaces, cold box, flare and spheres.' },
    { n: 'Integrated chemical park', cap: 30000, max: 15000000, perCap: 190, staffK: 0.02, recipes: ['cp_part', 'cp_sheet', 'cp_polymerize', 'cp_crack_naphtha', 'cp_crack_propane', 'cp_integrated'], d: 'Cracker and polymer plants together: naphtha straight to pellets.' }],
  branches: []
};
const isCampus = z => ZONE_TYPES[z.type] && ZONE_TYPES[z.type].kind === 'campus';
for (const T of [ZONE_TYPES.refinery, ZONE_TYPES.petrochem]) for (const st of [...T.tiers, ...T.branches]) st.cost = st.cap * st.perCap; // per acre, for the "from" price
function campusCap(z, st = zoneStep(z)) { return Math.min(st.max, st.cap * z.area / ACRE); }
function campusRecipe(z) {
  const st = zoneStep(z);
  if (z.type === 'refinery') return RECIPES.refinery.find(r => r.id === st.recipe);
  const ok = st.recipes || [];
  return RECIPES.cracker.find(r => r.id === (ok.includes(z.product) ? z.product : ok[0]));
}
function feedLb(r) { let kg = 0; for (const [g, q] of Object.entries(r.inputs)) kg += q * (KG_PER[g] || 1); return kg / 0.4536; }

/* ---------- 3. storage ---------- */
// every good is stored in one of five kinds of space
const STORE_KINDS = { liquid: { n: 'Tank space', u: 'bbl' }, lpg: { n: 'LPG spheres', u: 'bbl' }, grain: { n: 'Grain bins', u: 'bu' }, bulk: { n: 'Bulk yard', u: 't' }, goods: { n: 'Warehouse', u: 't' } };
function storeKind(id) {
  if (id === 'propane') return ['lpg', 1 / 42];
  if (['crude_oil', 'fuel_oil'].includes(id)) return ['liquid', 1];
  if (['gasoline', 'diesel', 'jet_fuel', 'naphtha', 'ethanol'].includes(id)) return ['liquid', 1 / 42];
  if (id === 'soy_oil') return ['liquid', 1 / 290];
  if (['corn', 'soybeans', 'wheat'].includes(id)) return ['grain', 1];
  const g = goodById(id), raw = g && ['Ore', 'Raw', 'Produce', 'Metal'].includes(g.cat);
  return [raw || ['asphalt', 'petcoke', 'sulfur', 'ddgs', 'wood_chips', 'slag'].includes(id) ? 'bulk' : 'goods', (KG_PER[id] || 1) / 1000];
}
// storage you can add to a site, with real installed costs
const STORE_MODS = [
  { id: 'tank_sm', n: 'Tank battery', kind: 'liquid', cap: 1000, cost: 60000, prop: 'tank_sm', types: ['oil', 'refinery', 'industry', 'petrochem'] },
  { id: 'tank', n: 'Storage tank', kind: 'liquid', cap: 25000, cost: 1400000, prop: 'tank', types: ['oil', 'refinery', 'petrochem', 'industry'] },
  { id: 'tank_float', n: 'Floating-roof tank', kind: 'liquid', cap: 150000, cost: 8500000, prop: 'tank_float', types: ['oil', 'refinery', 'petrochem'] },
  { id: 'horton', n: 'Horton sphere', kind: 'lpg', cap: 30000, cost: 9000000, prop: 'horton', types: ['refinery', 'petrochem'] },
  { id: 'bin', n: 'Grain bin', kind: 'grain', cap: 10000, cost: 45000, prop: 'bin', types: ['farm', 'industry'] },
  { id: 'silo_lg', n: 'Concrete silo', kind: 'grain', cap: 50000, cost: 190000, prop: 'silo', types: ['farm', 'industry'] },
  { id: 'pad', n: 'Stockpile pad', kind: 'bulk', cap: 5000, cost: 30000, prop: 'pile', types: ['mine', 'forest', 'industry', 'refinery'] },
  { id: 'bunker', n: 'Rail loadout bunker', kind: 'bulk', cap: 40000, cost: 3200000, prop: 'headframe', types: ['mine'] },
  { id: 'wh', n: 'Warehouse', kind: 'goods', cap: 5000, cost: 1100000, prop: 'warehouse', types: ['industry', 'petrochem', 'farm', 'forest'] }
];
// built-in space each kind of site comes with, per acre, by tier
function baseStore(z) {
  const ac = z.area / ACRE, t = z.branch ? 3 : z.tier, c = {};
  if (z.type === 'oil') c.liquid = ac * [6, 15, 40, 50][t];
  else if (z.type === 'farm') { c.grain = ac * [30, 60, 120, 140][t]; c.bulk = ac * 2; c.goods = ac * 2; }
  else if (z.type === 'mine') c.bulk = ac * [40, 80, 160, 200][t];
  else if (z.type === 'forest') { c.bulk = ac * [20, 30, 50, 60][t]; c.goods = ac * 10; }
  else if (z.type === 'industry') { c.goods = ac * [20, 40, 80, 120][t]; c.bulk = ac * 30; c.liquid = ac * 30; c.grain = ac * 200; }
  else if (z.type === 'refinery') { const cap = campusCap(z); c.liquid = cap * 6; c.lpg = cap * 0.6; c.bulk = cap * 0.12; }
  else if (z.type === 'petrochem') { const cap = campusCap(z); c.liquid = cap * 0.6; c.lpg = cap * 0.2; c.goods = cap * 0.005; }
  return c;
}
function storeCaps(z) {
  const c = baseStore(z);
  for (const m of STORE_MODS) { const n = (z.mods || {})[m.id] || 0; if (n) c[m.kind] = (c[m.kind] || 0) + n * m.cap; }
  return c;
}
function storeUsed(z) {
  const u = {};
  for (const [g, q] of Object.entries(z.store || {})) { const [k, f] = storeKind(g); u[k] = (u[k] || 0) + q * f; }
  return u;
}
// how much of `q` of good g fits
function storeRoom(z, g, caps = storeCaps(z), used = storeUsed(z)) { const [k, f] = storeKind(g); return Math.max(0, ((caps[k] || 0) - (used[k] || 0)) / f); }
function addStorage(id, modId, n = 1) {
  const z = S.zones.find(x => x.id === id), m = STORE_MODS.find(x => x.id === modId); if (!z || !m) return;
  const cost = m.cost * n;
  if (S.player.money < cost) { toast(`Need ${fmtMoney(cost)}`, 'red'); return; }
  econPay(-cost, 'construction'); z.invested += cost * 0.5; // half counts toward the site's value
  z.mods = z.mods || {}; z.mods[m.id] = (z.mods[m.id] || 0) + n;
  zonesChanged(); toast(`Built ${n > 1 ? n + ' × ' : ''}${m.n.toLowerCase()}`, 'green'); openZonePanel(id); refreshAllUI();
}
function indZoneDefaults(z) {
  z.store = z.store || {};
  z.mods = z.mods || {};
  if (!z.ship) z.ship = { on: z.autoSell !== false, dest: 'auto', carrier: '3pl', mode: 'auto', trucks: 0, links: {} };
  z.ship.links = z.ship.links || {};
  // old saves kept output in the holding's stock: move this zone's share into its own storage
  return z;
}

/* ---------- 4. real infrastructure: the map data and the routing network ---------- */
const IND = { infra: null, net: null, netLoading: null, sites: [], plans: new Map(), trucks: [], truckAt: 0, flowAt: 0, dash: 0, layersOn: false };
const KM = (a, b) => { const r = Math.PI / 180, dl = (b[1] - a[1]) * r, dg = (b[0] - a[0]) * r, s = Math.sin(dl / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dg / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(s))); };
// which terminal types take which goods
function termAccepts(type) {
  const t = type.toLowerCase(), a = new Set();
  if (/crude|breakout tanks$|exchange|caverns/.test(t)) a.add('crude_oil');
  if (/bulk|marine terminal$|refinery terminal|products|petroleum|merchant|railroad/.test(t)) ['gasoline', 'diesel', 'jet_fuel', 'naphtha', 'fuel_oil', 'ethanol'].forEach(g => a.add(g));
  if (/marine terminal$/.test(t)) ['crude_oil', 'petcoke', 'sulfur', 'asphalt', 'propane'].forEach(g => a.add(g));
  if (/airport|afb/.test(t)) a.add('jet_fuel');
  if (/lpg|ngl|lng/.test(t)) a.add('propane');
  if (/asphalt/.test(t)) a.add('asphalt');
  if (/ethanol|biodiesel/.test(t)) a.add('ethanol');
  if (/petrochemical/.test(t)) ['naphtha', 'propane', 'petrochemicals'].forEach(g => a.add(g));
  return a;
}
async function loadInfra() {
  if (IND.infra) return IND.infra;
  try {
    const j = await (await fetch('data/infra_us.json')).json();
    IND.infra = j;
    const sites = [];
    j.refineries.forEach((r, i) => sites.push({ key: 'rf' + i, kind: 'refinery', name: r.name, sub: r.co, ll: r.ll, bpd: r.bpd, coker: r.coker, fcc: r.fcc, acc: new Set(['crude_oil']) }));
    j.terminals.forEach((t, i) => sites.push({ key: 'tm' + i, kind: 'terminal', name: t.name, sub: `${t.type} · ${t.city}, ${t.state}`, ll: t.ll, type: t.type, acc: termAccepts(t.type) }));
    j.elevators.forEach((e, i) => sites.push({ key: 'el' + i, kind: 'elevator', silos: e.silos, name: e.name || 'Grain elevator', sub: `${e.silos} silos${e.rail ? ' · rail loading' : ''}`, ll: e.ll, rail: e.rail, acc: new Set(['corn', 'soybeans', 'wheat']) }));
    j.ports.forEach((p, i) => sites.push({ key: 'pt' + i, kind: 'port', name: p.name, sub: `${(p.tons / 1e6).toFixed(1)}M tons a year`, ll: p.ll, tons: p.tons, acc: null }));
    (j.ethanol || []).forEach((e, i) => sites.push({ key: 'et' + i, kind: 'ethanol', name: e.name, sub: `${e.mmgy ? e.mmgy + 'M gal a year · ' : ''}${e.city}, ${e.state}`, ll: e.ll, mmgy: e.mmgy, co: e.co, rail: e.rail, acc: new Set(['corn']) }));
    IND.sites = sites;
    IND.siteByKey = new Map(sites.map(s => [s.key, s]));
    return j;
  } catch (e) { console.warn('infra data failed', e); return null; }
}
async function loadNet() {
  if (IND.net) return IND.net;
  if (!IND.netLoading) IND.netLoading = (async () => {
    const j = await (await fetch('data/net_us.json')).json();
    const N = j.nodes.length, adj = Array.from({ length: N }, () => []);
    j.edges.forEach((e, i) => { adj[e[0]].push(i); adj[e[1]].push(i); });
    // a coarse grid per network for "nearest node" lookups
    const grid = new Map(), G = 0.25;
    j.nodes.forEach((n, i) => { const k = n[2] + ':' + Math.floor(n[0] / G) + ',' + Math.floor(n[1] / G); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); });
    IND.net = { ...j, adj, grid, G, mi: Object.fromEntries(j.modes.map((m, i) => [m, i])) };
    IND.plans.clear();
    return IND.net;
  })();
  return IND.netLoading;
}
function nearestNode(ll, mode, maxKm = 400) {
  const N = IND.net; if (!N || N.mi[mode] == null) return null;
  const m = N.mi[mode], cx = Math.floor(ll[0] / N.G), cy = Math.floor(ll[1] / N.G);
  let best = -1, bd = maxKm;
  for (let r = 0; r <= Math.ceil(maxKm / 25); r++) {
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      for (const i of N.grid.get(m + ':' + (cx + dx) + ',' + (cy + dy)) || []) { const d = KM(ll, N.nodes[i]); if (d < bd) { bd = d; best = i; } }
    }
    if (best >= 0 && r * 25 * Math.cos(ll[1] * Math.PI / 180) > bd + 30) break;
  }
  return best >= 0 ? { i: best, km: bd } : null;
}
// one-to-all shortest paths over one network (binary heap Dijkstra)
function dijkstra(src, mode) {
  const N = IND.net, m = N.mi[mode], n = N.nodes.length;
  const dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1);
  const heap = [[0, src]]; dist[src] = 0;
  const push = (d, v) => { heap.push([d, v]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let s = i; if (l < heap.length && heap[l][0] < heap[s][0]) s = l; if (r < heap.length && heap[r][0] < heap[s][0]) s = r; if (s === i) break; [heap[s], heap[i]] = [heap[i], heap[s]]; i = s; } } return top; };
  while (heap.length) {
    const [d, u] = pop(); if (d > dist[u]) continue;
    for (const ei of N.adj[u]) {
      const e = N.edges[ei]; if (e[3] !== m) continue;
      const v = e[0] === u ? e[1] : e[0], nd = d + e[2];
      if (nd < dist[v]) { dist[v] = nd; prev[v] = ei; push(nd, v); }
    }
  }
  return { dist, prev, src };
}
function pathCoords(sp, target) {
  const N = IND.net, out = []; let v = target;
  while (v !== sp.src && sp.prev[v] >= 0) {
    const e = N.edges[sp.prev[v]], g = e[4], pts = []; for (let i = 0; i < g.length; i += 2) pts.push([g[i], g[i + 1]]);
    const u = e[0] === v ? e[1] : e[0];
    if (e[0] === v) pts.reverse(); // geometry runs a->b; we walk backwards from v
    out.unshift(...(out.length ? pts.slice(0, -1) : pts)); v = u;
  }
  return out;
}

/* ---------- 5. shipping: carriers, modes and freight ---------- */
const CARRIERS = {
  '3pl': { n: 'Hire a carrier', d: 'No trucks to buy. They charge a full commercial rate.' },
  lease: { n: 'Lease trucks', d: 'Pay a daily lease plus fuel and drivers. Cheaper at steady volume.' },
  own: { n: 'Own a fleet', d: 'Buy trucks (about $160k each). Lowest cost per load, but a fleet only hauls so much a day.' }
};
const PAYLOAD = { liquid: 200, lpg: 220, grain: 950, bulk: 24, goods: 20 }; // per truckload, in storage units
const TRUCK_PRICE = 160000;
const MODE_N = { road: 'Truck', rail: 'Rail', pipe: 'Pipeline', water: 'Barge', local: 'Sold at the gate' };
function dieselPrice() { return S.market.diesel?.ask || 2.3; }
// one truckload, one way `km` (the truck comes back empty): cost and hours
function truckLoad(km, carrier) {
  const hours = 2 * km / 72 + 3, fuel = 2 * km / 1.609 / 6.5 * dieselPrice();
  if (carrier === '3pl') return { cost: (2.15 * km + 240) * (0.8 + 0.2 * dieselPrice() / 2.3), hours };
  if (carrier === 'lease') return { cost: fuel + hours * 32 + 185 * hours / 11 + 0.12 * 2 * km, hours };
  return { cost: fuel + hours * 32 + 0.16 * 2 * km, hours };
}
function pipeNet(g) { return g === 'crude_oil' ? 'pipe_crude' : g === 'propane' ? 'pipe_hgl' : ['gasoline', 'diesel', 'jet_fuel', 'naphtha'].includes(g) ? 'pipe_products' : null; }
function linkCost(z, kind) {
  const net = kind === 'pipe' ? pipeNet(Object.keys(zoneRates(z).out)[0] || 'crude_oil') : kind === 'rail' ? 'rail' : 'water';
  const nn = net && nearestNode(z.pole, net, 200); if (!nn) return null;
  const km = Math.max(0.5, nn.km);
  const cost = kind === 'pipe' ? 600000 + 1250000 * km : kind === 'rail' ? 400000 + 2000000 * km : 2500000 + 1500000 * km;
  return { km, cost, net };
}
function buildLink(id, kind) {
  const z = S.zones.find(x => x.id === id); if (!z) return;
  const L = linkCost(z, kind); if (!L) { toast('There is no network close enough', 'red'); return; }
  if (S.player.money < L.cost) { toast(`Need ${fmtMoney(L.cost)}`, 'red'); return; }
  econPay(-L.cost, 'construction'); z.linkInvested = (z.linkInvested || 0) + L.cost;
  z.ship.links[kind] = { km: L.km, net: L.net };
  IND.plans.delete(z.id); toast(`${kind === 'pipe' ? 'Pipeline lateral' : kind === 'rail' ? 'Rail spur' : 'Barge dock'} built: ${L.km.toFixed(1)} km`, 'green');
  openZonePanel(id); refreshAllUI();
}
function buyTrucks(id, n) {
  const z = S.zones.find(x => x.id === id); if (!z) return;
  if (n > 0) { const cost = n * TRUCK_PRICE; if (S.player.money < cost) { toast(`Need ${fmtMoney(cost)}`, 'red'); return; } econPay(-cost, 'vehicles'); z.ship.trucks += n; }
  else { const k = Math.min(z.ship.trucks, -n); if (!k) return; econPay(k * TRUCK_PRICE * 0.55, 'vehicles'); z.ship.trucks -= k; }
  IND.plans.delete(z.id); openZonePanel(id); refreshAllUI();
}
function setShip(id, k, v) { const z = S.zones.find(x => x.id === id); if (!z) return; z.ship[k] = v; IND.plans.delete(z.id); openZonePanel(id); }
// where a good can go: real buyers nearby, your own sites that use it, and the nearest wholesale cities
function destsFor(z, g) {
  const out = [];
  for (const y of S.zones || []) {
    if (y === z || absHour() < (y.readyAt || 0)) continue;
    const r = zoneRates(y); if (r.inp[g]) out.push({ key: 'z:' + y.id, kind: 'zone', name: `Your ${ZONE_TYPES[y.type].name.toLowerCase()}`, ll: y.pole, own: y });
  }
  const bulk = !['crude_oil', 'gasoline', 'diesel', 'jet_fuel', 'naphtha', 'propane', 'fuel_oil', 'asphalt', 'ethanol'].includes(g);
  for (const s of IND.sites) {
    if (s.kind === 'port' ? !bulk && !['crude_oil', 'diesel', 'gasoline', 'fuel_oil', 'propane'].includes(g) : !(s.acc && s.acc.has(g))) continue;
    out.push(s);
  }
  for (const r of ECON.REGIONS) out.push({ key: 'h:' + r.id, kind: 'hub', name: `${r.name} wholesale market`, ll: [r.lng, r.lat] });
  const near = out.map(d => [d, KM(z.pole, d.ll)]).sort((a, b) => a[1] - b[1]);
  // the nearest few of each kind, so a far better buyer can still win
  const pick = [], per = {};
  for (const [d, km] of near) { const k = d.kind; if ((per[k] = (per[k] || 0) + 1) <= (k === 'zone' ? 4 : 5)) pick.push(d); }
  return pick;
}
function indDest(key) {
  if (key.startsWith('z:')) { const y = (S.zones || []).find(x => x.id === key.slice(2)); return y ? { key, kind: 'zone', name: `Your ${ZONE_TYPES[y.type].name.toLowerCase()}`, ll: y.pole, own: y } : null; }
  if (key.startsWith('h:')) { const r = ECON.REGIONS.find(x => x.id === key.slice(2)); return r ? { key, kind: 'hub', name: `${r.name} wholesale market`, ll: [r.lng, r.lat] } : null; }
  return IND.siteByKey ? IND.siteByKey.get(key) || null : null;
}
function destPrice(g, d) {
  if (d.kind === 'zone') return refPrice(g); // a transfer to your own site: valued at the market, nothing is sold
  const lp = S.econ ? ECON.localPrice(S.econ, g, d.ll[1], d.ll[0]) : null;
  return lp ? lp.bid : (S.market[g]?.bid || refPrice(g));
}
// the cheapest way to move one unit of g from z to d. Returns legs with geometry for the map.
function routeOptions(z, g, d, cache) {
  const [kind, f] = storeKind(g), tons = (KG_PER[g] || 1) / 1000, opts = [];
  const straight = KM(z.pole, d.ll);
  const carrier = z.ship.carrier, per = PAYLOAD[kind] / f; // units per truckload
  const truckLeg = (km, coords) => { const t = truckLoad(km, carrier); return { mode: 'road', km, cost: t.cost / per, hours: t.hours / 2, loads: 1 / per, coords }; };
  const viaNet = (net, feedMode) => {
    if (!IND.net) return null;
    const a = nearestNode(z.pole, net, 250), b = nearestNode(d.ll, net, 250); if (!a || !b) return null;
    const key = net + ':' + a.i; let sp = cache[key]; if (!sp) sp = cache[key] = dijkstra(a.i, net);
    const km = sp.dist[b.i]; if (!isFinite(km)) return null;
    return { a, b, km, coords: () => pathCoords(sp, b.i) };
  };
  // road: the interstate network, with short drives to and from it
  const r = viaNet('road');
  if (r && r.a.km + r.b.km < straight) {
    const tot = r.km + (r.a.km + r.b.km) * 1.25;
    const leg = truckLeg(tot, null); leg.coords = () => [z.pole, ...r.coords(), d.ll];
    opts.push({ mode: 'road', legs: [leg], km: tot });
  } else opts.push({ mode: 'road', legs: [truckLeg(straight * 1.3, () => [z.pole, d.ll])], km: straight * 1.3 });
  // rail, pipeline and barge: a truck (or your own link) to the network, the network, a truck to the buyer
  const net = (mode, netName, perUnitKm, fee, speed) => {
    const p = viaNet(netName); if (!p || p.km < 40) return;
    const link = z.ship.links[mode], legs = [];
    if (!(link && link.net === netName)) legs.push(truckLeg(p.a.km * 1.25, () => [z.pole, IND.net.nodes[p.a.i]]));
    legs.push({ mode, km: p.km, cost: perUnitKm * p.km + (link ? 0 : fee), hours: p.km / speed + 6, coords: p.coords });
    if (p.b.km > 3) legs.push(truckLeg(p.b.km * 1.25, () => [IND.net.nodes[p.b.i], d.ll]));
    opts.push({ mode, legs, km: legs.reduce((a, l) => a + l.km, 0) });
  };
  if (kind === 'bulk' || kind === 'grain' || kind === 'goods' || kind === 'liquid') net('rail', 'rail', tons * 0.035, tons * 6, 35);
  const pn = pipeNet(g);
  if (pn) { const bblPerUnit = g === 'crude_oil' || g === 'fuel_oil' ? 1 : 1 / 42; net('pipe', pn, bblPerUnit * 0.0028, bblPerUnit * 0.5, 7); }
  if (kind !== 'goods' && d.kind !== 'zone') net('water', 'water', tons * 0.012, tons * 4, 12);
  for (const o of opts) { o.cost = o.legs.reduce((a, l) => a + l.cost, 0); o.hours = o.legs.reduce((a, l) => a + l.hours, 0); o.truckLoads = o.legs.filter(l => l.mode === 'road').reduce((a, l) => a + l.loads, 0); }
  return opts;
}
// the plan for one zone: for each good it ships, the best buyer and route (cached; rebuilt every few game hours)
function shipPlan(z) {
  const now = absHour();
  let P = IND.plans.get(z.id);
  if (P && now - P.at < 6) return P;
  P = { at: now, goods: {} };
  if (!IND.net && IND.infra && z.pole[1] > 18 && z.pole[1] < 50 && z.pole[0] > -126 && z.pole[0] < -65) loadNet().then(() => IND.plans.clear());
  const outs = Object.keys(zoneRates(z).out), cache = {};
  for (const g of outs) {
    if (!goodById(g)) continue;
    let best = null; const all = [];
    const ds = destsFor(z, g);
    if (z.ship.dest !== 'auto' && !ds.some(d => d.key === z.ship.dest)) { const fx = indDest(z.ship.dest); if (fx) ds.push(fx); }
    for (const d of ds) {
      const price = destPrice(g, d);
      for (const o of routeOptions(z, g, d, cache)) {
        if (z.ship.mode !== 'auto' && o.mode !== z.ship.mode) continue;
        const net = price - o.cost, row = { d, o, price, net };
        all.push(row);
        const fixed = z.ship.dest !== 'auto' && d.key === z.ship.dest;
        if (fixed) { if (!best || !best.fixed || net > best.net) best = { ...row, fixed: true }; }
        else if (!best || (!best.fixed && net > best.net)) best = row;
      }
    }
    // local buyers: no freight, but about 8% under the regional price. Nothing ships at a loss.
    const lp = S.econ ? ECON.localPrice(S.econ, g, z.pole[1], z.pole[0]) : null;
    const loc = { d: { key: 'local', kind: 'local', name: 'Local buyers', ll: z.pole }, o: { mode: 'local', legs: [], cost: 0, km: 0, hours: 0, truckLoads: 0 }, price: (lp ? lp.bid : S.market[g]?.bid || refPrice(g)) * 0.92 };
    loc.net = loc.price; all.push(loc);
    if (z.ship.dest === 'local' || !best || (!best.fixed && loc.net > best.net) || (best.d.kind !== 'zone' && best.net < 0)) best = loc;
    P.goods[g] = { best, all: all.sort((a, b) => b.net - a.net).slice(0, 8) };
  }
  IND.plans.set(z.id, P);
  return P;
}
// own trucks: how many loads a day the fleet can carry on its current routes
function fleetLoadsPerDay(z, P) {
  if (z.ship.carrier !== 'own') return Infinity;
  let hrs = 0, n = 0;
  for (const s of Object.values(P.goods)) if (s.best) for (const l of s.best.o.legs) if (l.mode === 'road') { hrs += truckLoad(l.km, 'own').hours; n++; }
  const per = n ? hrs / n : 10;
  return z.ship.trucks * 11 / Math.max(0.5, per);
}

/* ---------- 6. the production engine (extends the zone engine in property.js) ---------- */
const _zoneRates = zoneRates, _stepCost = stepCost, _buildHours = buildHours, _factoryLines = factoryLines, _productPicker = productPicker;
factoryLines = function () { return _factoryLines().filter(l => l.machine !== 'refinery' && l.machine !== 'cracker'); };
zoneRates = function (z) {
  if (!isCampus(z)) return _zoneRates(z);
  const st = zoneStep(z), rec = campusRecipe(z), r = { out: {}, inp: {}, kwhSold: 0, kwhUsed: 0, staff: 0, note: '', opex: 0 };
  if (!rec) return r;
  const cap = campusCap(z, st);
  const runs = (z.type === 'refinery' ? cap : cap / feedLb(rec)) / 24; // per game hour
  for (const [g, q] of Object.entries(rec.out)) r.out[g] = q * runs;
  for (const [g, q] of Object.entries(rec.inputs)) r.inp[g] = q * runs;
  r.staff = (z.type === 'refinery' ? cap / 1000 : cap / 1000) * st.staffK;
  r.opex = runs * (z.type === 'refinery' ? st.opex : rec.opex || 0);
  r.cap = cap; r.runs = runs;
  return r;
};
stepCost = function (z, step) {
  if (!isCampus(z)) return _stepCost(z, step);
  const T = ZONE_TYPES[z.type], cur = z.invested ? zoneStep(z) : null;
  const full = campusCap(z, step) * step.perCap, had = cur && cur !== step ? campusCap(z, cur) * cur.perCap : 0;
  return Math.round(Math.max(full * 0.15, full - had));
};
buildHours = function (z, step) {
  if (!isCampus(z)) return _buildHours(z, step);
  const T = ZONE_TYPES[z.type], i = T.tiers.indexOf(step);
  return 24 * (1 + (i < 0 ? T.tiers.length : i));
};
productPicker = function (z, mode) {
  if (z.type === 'refinery') { const r = campusRecipe(z); return r ? `<div style="font-size:12.5px;">Runs the <b>${r.name.toLowerCase()}</b>: per barrel of crude, ${Object.entries(r.out).filter(([g]) => gUnit(g) === 'gal').map(([g, q]) => `${q} gal ${goodName(g).toLowerCase()}`).join(', ')}, plus ${Object.entries(r.out).filter(([g]) => gUnit(g) !== 'gal').map(([g]) => goodName(g).toLowerCase()).join(', ')}.</div>` : ''; }
  if (z.type === 'petrochem') {
    const st = zoneStep(z), opts = st.recipes.map(id => RECIPES.cracker.find(r => r.id === id)).filter(Boolean);
    const fn = mode === 'draft' ? `S.ui.zoneDraft.product=this.value;openZoneDraftPanel()` : `setZoneProduct('${z.id}',this.value)`;
    const cur = campusRecipe(z);
    return `<label style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12.5px;">Production line
      <select class="input" style="max-width:230px;" onchange="${fn}">${opts.map(r => { const v = lineValue(r); return `<option value="${r.id}" ${cur && r.id === cur.id ? 'selected' : ''}>${r.name} (${Math.round(v.margin * 100)}% margin)</option>`; }).join('')}</select></label>`;
  }
  return _productPicker(z, mode);
};
// draw inputs: this site's storage, then the holding's old stock, then buy what's missing
function takeInput(z, h, g, need) {
  let got = 0;
  const a = Math.min(need, z.store[g] || 0); if (a > 0) { z.store[g] -= a; got += a; }
  const b = Math.min(need - got, (h.stock || {})[g] || 0); if (b > 0) { h.stock[g] -= b; got += b; }
  return got;
}
function haveInput(z, h, g) { return (z.store[g] || 0) + ((h.stock || {})[g] || 0); }
runZonesFor = function (h, frac) {
  let revHour = 0;
  const E = S.econ;
  for (const z of S.zones || []) {
    if (zoneHolding(z) !== h) continue;
    indZoneDefaults(z);
    if (z.paused || h.paused || absHour() < (z.readyAt || 0)) { z.revHour = 0; z.run = 0; continue; }
    const r = zoneRates(z), st = zoneStep(z);
    h.stock = h.stock || {};
    let run = 1, spent = 0;
    // 1. inputs: storage first, then buy if allowed
    for (const [g, q] of Object.entries(r.inp)) {
      const need = q * frac; if (need <= 0) continue;
      let have = haveInput(z, h, g);
      if (have < need && z.autoBuy && S.market[g]) {
        const buy = need - have, price = S.market[g].ask * (1 - (st.crudeDiscount && g === 'crude_oil' ? st.crudeDiscount : 0)), cost = buy * price;
        if (S.player.money >= cost) { S.player.money -= cost; spent += cost; z.store[g] = (z.store[g] || 0) + buy; have += buy; if (E) ECON.trade(E, g, buy); }
      }
      run = Math.min(run, have / need);
    }
    // 2. room for the output: a full tank stops the wells
    const caps = storeCaps(z), used = storeUsed(z);
    for (const [g, q] of Object.entries(r.out)) { const need = q * frac; if (need > 0) run = Math.min(run, storeRoom(z, g, caps, used) / need); }
    run = Math.max(0, Math.min(1, run));
    for (const [g, q] of Object.entries(r.inp)) takeInput(z, h, g, q * frac * run);
    for (const [g, q] of Object.entries(r.out)) {
      const qty = q * frac * run; if (qty <= 0) continue;
      z.store[g] = (z.store[g] || 0) + qty;
      z.made[g] = (z.made[g] || 0) + qty;
      S.stats.machineOutputs = (S.stats.machineOutputs || 0) + qty;
    }
    z._opexHour = (r.opex || 0) * run;
    let rev = 0;
    if (r.kwhSold) { const v = r.kwhSold * frac * run * ECON.regionStats(E, z.pole[1], z.pole[0]).power; S.player.money += v; rev += v; }
    // 3. ship what's in storage
    rev += shipFrom(z, frac);
    // 4. the deposit runs down
    const rv = reserveFor(z);
    if (rv) {
      const g = z.type === 'oil' ? 'crude_oil' : z.product, wasLeft = rv.left;
      rv.left = Math.max(0, rv.left - (r.out[g] || 0) * frac * run * (st.deplete || 1));
      if (wasLeft > 0 && rv.left <= 0) toast(`${zoneTitle(z)}: the ${goodName(g).toLowerCase()} deposit is worked out`, 'amber');
    }
    z.run = run;
    z.full = run < 0.999 && Object.keys(r.out).some(g => storeRoom(z, g) < (r.out[g] || 0) * frac);
    z.revHour = frac > 0 ? rev / frac : 0;
    revHour += z.revHour;
  }
  return revHour;
};
// sends this tick's storage out along the planned routes; returns net revenue
function shipFrom(z, frac) {
  if (!z.ship.on) { z._ship = null; return 0; }
  const P = shipPlan(z), E = S.econ;
  const outs = Object.keys(P.goods);
  let rev = 0, freight = 0, loads = 0;
  // own fleet: share its daily loads across the goods
  const fleet = fleetLoadsPerDay(z, P);
  let loadsLeft = fleet === Infinity ? Infinity : fleet * frac / 24;
  const stats = {};
  for (const g of outs) {
    const plan = P.goods[g].best; if (!plan) continue;
    let qty = z.store[g] || 0; if (qty <= 1e-9) continue;
    // keep what this site needs as its own input
    if (zoneRates(z).inp[g]) continue;
    const tl = plan.o.truckLoads; // truckloads per unit
    if (tl > 0 && loadsLeft !== Infinity) qty = Math.min(qty, loadsLeft / tl);
    if (plan.d.kind === 'zone') { const y = plan.d.own; indZoneDefaults(y); qty = Math.min(qty, storeRoom(y, g)); }
    if (qty <= 1e-9) continue;
    z.store[g] -= qty;
    if (tl > 0 && loadsLeft !== Infinity) loadsLeft -= qty * tl;
    const fr = qty * plan.o.cost;
    freight += fr; loads += qty * tl;
    if (plan.d.kind === 'zone') { plan.d.own.store[g] = (plan.d.own.store[g] || 0) + qty; S.player.money -= fr; rev -= fr; }
    else { const v = qty * plan.price; S.player.money += v - fr; rev += v - fr; if (E) ECON.trade(E, g, -qty); }
    stats[g] = (stats[g] || 0) + qty;
  }
  z._ship = { freight: frac > 0 ? freight / frac : 0, loads: frac > 0 ? loads / frac * 24 : 0, goods: stats };
  return rev;
}
zonesCostsHour = function () {
  const c = { wages: 0, upkeep: 0, power: 0 };
  for (const z of S.zones || []) {
    indZoneDefaults(z);
    const ready = absHour() >= (z.readyAt || 0);
    if (ready && z._building) { z._building = false; zonesChanged(); toast(`${ZONE_TYPES[z.type].name} ready: ${zoneStep(z).n}`, 'green'); }
    if (!ready) z._building = true;
    const r = zoneRates(z), rs = ECON.regionStats(S.econ, z.pole[1], z.pole[0]);
    const camp = isCampus(z);
    const w = (z.paused ? 0.2 : 1) * r.staff * rs.wageDay / 24;
    // upkeep: 0.1% a day of what you built; big campuses and links maintain at real rates (about 3% a year)
    const u = (z.invested || 0) * (camp ? 0.00008 : 0.001) / 24 + (z.linkInvested || 0) * 0.00008 / 24 + (z.ship.trucks || 0) * TRUCK_PRICE * 0.0009 / 24;
    const p = !ready || z.paused ? 0 : r.kwhUsed * rs.power + (z._opexHour || 0);
    c.wages += w; c.upkeep += u; c.power += p;
    z.costHour = w + u + p;
  }
  return c;
};
zoneDayEstimate = function (z) {
  indZoneDefaults(z);
  const r = zoneRates(z), P = shipPlan(z);
  let rev = 0, inp = 0, freight = 0;
  for (const [g, q] of Object.entries(r.out)) {
    if (r.inp[g]) continue;
    const b = P.goods[g]?.best;
    if (b) { if (b.d.kind !== 'zone') rev += q * b.price; freight += q * b.o.cost; }
    else rev += q * (S.market[g]?.bid || refPrice(g));
  }
  const st = zoneStep(z);
  for (const [g, q] of Object.entries(r.inp)) inp += q * (S.market[g]?.ask || refPrice(g)) * (1 - (st.crudeDiscount && g === 'crude_oil' ? st.crudeDiscount : 0));
  const pp = S.econ ? ECON.regionStats(S.econ, z.pole[1], z.pole[0]) : { power: 0.12, wageDay: 160 };
  rev += r.kwhSold * pp.power;
  const camp = isCampus(z);
  const costs = r.staff * pp.wageDay + r.kwhUsed * pp.power * 24 + (r.opex || 0) * 24 + (z.invested || 0) * (camp ? 0.00008 : 0.001) + (z.linkInvested || 0) * 0.00008 + (z.ship.trucks || 0) * TRUCK_PRICE * 0.0009 + freight * 24;
  return { rev: rev * 24, inputs: inp * 24, costs, freight: freight * 24, staff: r.staff, rates: r };
};

/* ---------- 7. the site window: storage and shipping ---------- */
function indPanelHTML(z) {
  indZoneDefaults(z);
  const caps = storeCaps(z), used = storeUsed(z), r = zoneRates(z);
  const kinds = Object.keys(STORE_KINDS).filter(k => (caps[k] || 0) > 0 && (k !== 'goods' && k !== 'bulk' || used[k] > 0 || Object.keys(r.out).concat(Object.keys(r.inp)).some(g => storeKind(g)[0] === k)));
  const bars = kinds.map(k => { const pct = Math.min(100, 100 * (used[k] || 0) / Math.max(1e-9, caps[k])); return `<div class="rbar"><span>${STORE_KINDS[k].n}</span><i style="--w:${pct.toFixed(0)}%;--c:${pct > 92 ? 'var(--red)' : pct > 70 ? 'var(--amber)' : 'var(--green)'}"></i><span>${fmtQty(k === 'grain' ? 'corn' : k === 'liquid' || k === 'lpg' ? 'crude_oil' : 'slag', used[k] || 0)} / ${fmtQty(k === 'grain' ? 'corn' : k === 'liquid' || k === 'lpg' ? 'crude_oil' : 'slag', caps[k])}</span></div>`; }).join('');
  const held = Object.entries(z.store || {}).filter(([, q]) => q > 0.005).map(([g, q]) => `${goodName(g)} ${fmtQty(g, q)}`).join(' · ');
  const relevant = new Set(Object.keys(r.out).concat(Object.keys(r.inp)).map(g => storeKind(g)[0]));
  const mods = STORE_MODS.filter(m => m.types.includes(z.type) && relevant.has(m.kind));
  const P = shipPlan(z), outs = Object.keys(P.goods).filter(g => !r.inp[g]);
  const routeRows = outs.map(g => {
    const b = P.goods[g].best; if (!b) return `<div class="ship-row"><b>${goodName(g)}</b><span>No buyer in reach</span></div>`;
    const modes = b.o.legs.length ? [...new Set(b.o.legs.map(l => MODE_N[l.mode]))].join(' → ') : MODE_N.local;
    return `<div class="ship-row" onclick="indShowRoute('${z.id}','${g}')"><b>${goodName(g)}</b><span>${b.d.kind === 'local' ? 'Local buyers · no freight, 8% under the regional price' : `to ${b.d.name} · ${modes} · ${Math.round(b.o.km)} km · ${b.o.hours < 48 ? Math.round(b.o.hours) + ' h' : (b.o.hours / 24).toFixed(1) + ' days'}`}</span>
      <span>Sells at ${b.d.kind === 'zone' ? 'cost (your own site)' : priceTag(g, b.price)} · freight ${priceTag(g, b.o.cost)} · you get <b style="color:${b.net >= 0 ? 'var(--green)' : 'var(--red)'}">${b.d.kind === 'zone' ? '—' : priceTag(g, b.net)}</b></span></div>`;
  }).join('');
  // destinations to choose from: everything the planner looked at
  const choices = new Map(); for (const g of outs) for (const row of P.goods[g].all) if (row.d.kind !== 'local') choices.set(row.d.key, row.d);
  const fleet = fleetLoadsPerDay(z, P), need = z._ship ? z._ship.loads : 0;
  const linkBtn = (kind, label) => {
    if (z.ship.links[kind]) return `<span class="tag tag-green">${label} ✓</span>`;
    const L = IND.net ? linkCost(z, kind) : null;
    if (!L || L.km > 60) return '';
    return `<button class="btn btn-sm" ${S.player.money < L.cost ? 'disabled' : ''} title="${L.km.toFixed(1)} km to the network" onclick="buildLink('${z.id}','${kind}')">Build ${label.toLowerCase()} · ${fmtShort(L.cost)}</button>`;
  };
  const isOil = z.type === 'oil' || z.type === 'refinery';
  return `
    <div class="card ind-card"><div class="ind-h"><b>Storage</b>${z.full ? '<span class="tag tag-red">full: output stopped</span>' : z.run < 0.99 && absHour() >= (z.readyAt || 0) ? `<span class="tag">${Math.round((z.run || 0) * 100)}% running</span>` : ''}</div>
      ${bars || '<div class="ind-mute">No storage here.</div>'}
      ${held ? `<div class="ind-mute">${held}</div>` : ''}
      ${mods.length ? `<div class="ind-mods">${mods.map(m => `<button class="btn btn-sm" ${S.player.money < m.cost ? 'disabled' : ''} onclick="addStorage('${z.id}','${m.id}')" title="${fmtQty(m.kind === 'grain' ? 'corn' : m.kind === 'bulk' || m.kind === 'goods' ? 'slag' : 'crude_oil', m.cap)} each">+ ${m.n}${(z.mods[m.id] || 0) ? ` (${z.mods[m.id]})` : ''} · ${fmtShort(m.cost)}</button>`).join('')}</div>` : ''}
    </div>
    <div class="card ind-card"><div class="ind-h"><b>Shipping</b><label class="ind-sw"><input type="checkbox" ${z.ship.on ? 'checked' : ''} onchange="setShip('${z.id}','on',this.checked)"> Ship output</label></div>
      ${z.ship.on ? `
      <div class="seg ind-seg">${Object.entries(CARRIERS).map(([k, c]) => `<button class="${z.ship.carrier === k ? 'on' : ''}" title="${c.d}" onclick="setShip('${z.id}','carrier','${k}')">${c.n}</button>`).join('')}</div>
      <div class="ind-mute">${CARRIERS[z.ship.carrier].d}</div>
      ${z.ship.carrier === 'own' ? `<div class="ind-fleet"><span><b>${z.ship.trucks}</b> trucks · ${fleet === Infinity ? '' : `${fleet.toFixed(1)} loads a day`}${need > 0 && fleet < need * 0.98 ? ' · <b style="color:var(--red)">not enough</b>' : ''}</span>
        <span><button class="btn btn-sm" onclick="buyTrucks('${z.id}',-1)" ${z.ship.trucks ? '' : 'disabled'}>Sell one</button> <button class="btn btn-sm btn-primary" onclick="buyTrucks('${z.id}',1)">Buy · ${fmtShort(TRUCK_PRICE)}</button> <button class="btn btn-sm" onclick="buyTrucks('${z.id}',5)">+5</button></span></div>` : ''}
      <div class="ind-pick">
        <label>Send to <select class="input" onchange="setShip('${z.id}','dest',this.value)"><option value="auto" ${z.ship.dest === 'auto' ? 'selected' : ''}>Best price after freight</option><option value="local" ${z.ship.dest === 'local' ? 'selected' : ''}>Local buyers (no freight)</option>${[...choices.values()].map(d => `<option value="${d.key}" ${z.ship.dest === d.key ? 'selected' : ''}>${d.name}</option>`).join('')}</select></label>
        <label>By <select class="input" onchange="setShip('${z.id}','mode',this.value)">${['auto', 'road', 'rail', 'pipe', 'water'].map(m => `<option value="${m}" ${z.ship.mode === m ? 'selected' : ''}>${m === 'auto' ? 'Cheapest' : MODE_N[m]}</option>`).join('')}</select></label>
      </div>
      ${routeRows || '<div class="ind-mute">Nothing to ship yet.</div>'}
      ${z._ship && z._ship.loads > 0.05 ? `<div class="ind-mute">About ${z._ship.loads.toFixed(z._ship.loads < 10 ? 1 : 0)} truckloads a day · freight ${fmtShort(z._ship.freight * 24)} a day</div>` : ''}
      ${!IND.net ? '<div class="ind-mute">Loading the road, rail and pipeline network…</div>' : `<div class="ind-mods">${isOil ? linkBtn('pipe', 'Pipeline lateral') : ''}${linkBtn('rail', 'Rail spur')}${linkBtn('water', 'Barge dock')}</div>`}`
      : '<div class="ind-mute">Output stays in storage. When it is full, production stops.</div>'}
    </div>`;
}
// show a good's route on the map
function indShowRoute(id, g) {
  const z = S.zones.find(x => x.id === id); if (!z) return;
  const b = shipPlan(z).goods[g]?.best; if (!b) return;
  const pts = b.o.legs.flatMap(l => l.coords ? l.coords() : []);
  if (pts.length < 2) return;
  let x0 = 180, y0 = 90, x1 = -180, y1 = -90; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  IND.focus = { id, g, until: Date.now() + 20000 };
  refreshRoutes(true);
  map.fitBounds([[x0, y0], [x1, y1]], { padding: 120, duration: 1200, pitch: 0 });
}

/* ---------- 8. real facilities: a window for each ---------- */
function openFacility(key) {
  const s = IND.siteByKey && IND.siteByKey.get(key); if (!s) return;
  const goods = s.kind === 'refinery' ? ['crude_oil'] : s.kind === 'ethanol' ? ['corn'] : s.kind === 'elevator' ? ['corn', 'soybeans', 'wheat'] : s.kind === 'port' ? ['crude_oil', 'diesel', 'corn', 'soybeans', 'coal', 'iron_ore'] : [...(s.acc || [])];
  const E = S.econ;
  const rows = goods.filter(g => goodById(g)).map(g => { const lp = E ? ECON.localPrice(E, g, s.ll[1], s.ll[0]) : null; return `<div class="fac-row"><span>${goodById(g).icon} ${goodName(g)}</span><b>${lp ? priceTag(g, lp.bid) : '—'}</b></div>`; }).join('');
  const mine = (S.zones || []).filter(z => { const P = IND.plans.get(z.id); return P && Object.values(P.goods).some(x => x.best && x.best.d.key === key); });
  const youKm = KM([S.player.lng, S.player.lat], s.ll);
  const title = { refinery: 'Refinery', terminal: 'Fuel terminal', elevator: 'Grain elevator', port: 'Port', ethanol: 'Ethanol plant' }[s.kind];
  const el = document.getElementById('left-tool-panel');
  el.innerHTML = `<i data-anchor hidden></i>
    <div class="deed-head"><div><h3 class="deed-title">${s.name}</h3><div class="deed-sub"><i class="fac-dot" style="background:${SITE_COL[s.kind]}"></i>${title}${s.sub ? ' · ' + s.sub : ''}</div></div>
      <button class="ib" onclick="closeLeftPanel()" aria-label="Close">${ico('x')}</button></div>
    ${s.kind === 'refinery' ? `<div class="deed-stats" style="margin-top:8px;"><div><b>${(s.bpd / 1000).toFixed(0)}k</b><span>Barrels a day</span></div><div><b>${s.coker ? (s.coker / 1000).toFixed(0) + 'k' : 'No'}</b><span>Coker</span></div><div><b>${s.fcc ? (s.fcc / 1000).toFixed(0) + 'k' : 'No'}</b><span>Cat cracker</span></div><div><b>${Math.round(youKm)} km</b><span>From you</span></div></div>` : ''}
    <div style="font-size:12px;font-weight:700;margin-top:12px;">Buys here, today</div>
    <div class="fac-list">${rows || '<div class="ind-mute">Nothing listed.</div>'}</div>
    <p class="deed-hint">${s.kind === 'refinery' ? 'Real plant from the EIA 2025 refinery capacity report. It buys crude from any of your oil fields that ship here.' : s.kind === 'ethanol' ? `Real ethanol plant (EIA/HIFLD)${s.co ? ', run by ' + s.co : ''}. It buys corn from your farms${s.rail ? '; served by ' + s.rail : ''}.` : s.kind === 'elevator' ? 'Mapped grain silos beside the railroad. Your farms can haul grain here.' : s.kind === 'port' ? 'One of the 150 largest US ports by tonnage. Exports bulk goods, grain and fuels.' : 'Real petroleum terminal (EIA/HIFLD). Buys fuels from your refineries and wells.'}
      ${mine.length ? `<br><b>Your sites shipping here:</b> ${mine.map(z => ZONE_TYPES[z.type].name.toLowerCase()).join(', ')}.` : ''}</p>`;
  window._panelAnchor = { lng: s.ll[0], lat: s.ll[1], h: 0 };
  el.classList.add('open');
  placeAnchoredPanel();
}
function industryClickAt(e) {
  if (!map.getLayer('ind-sites')) return false;
  const pad = 6, f = map.queryRenderedFeatures([[e.point.x - pad, e.point.y - pad], [e.point.x + pad, e.point.y + pad]], { layers: ['ind-sites'] });
  if (!f.length) return false;
  openFacility(f[0].properties.key);
  return true;
}

/* ---------- 9. map layers: pipelines, sites, routes and moving trucks ---------- */
const PIPE_COL = { crude: '#6b4226', products: '#e8890c', hgl: '#8e44ad' };
// one clear colour per kind of site
const SITE_COL = { refinery: '#c62828', terminal: '#f5a524', port: '#1e3a8a', elevator: '#d4a017', ethanol: '#2e7d32' };
const SITE_N = { refinery: 'Refineries', terminal: 'Fuel terminals', port: 'Ports', elevator: 'Grain elevators', ethanol: 'Ethanol plants' };
// the map's industry layers, in groups you switch on and off from the row above the bottom menu
const LAYER_GROUPS = [
  { id: 'oil', n: 'Oil & Gas', col: '#c62828', icon: 'M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z', sites: ['refinery', 'terminal'], layers: ['ind-pipes-case', 'ind-pipes'],
    legend: [['dot', SITE_COL.refinery, 'Refinery'], ['dot', SITE_COL.terminal, 'Fuel terminal'], ['line', PIPE_COL.crude, 'Crude pipeline'], ['line', PIPE_COL.products, 'Fuel pipeline'], ['line', PIPE_COL.hgl, 'Propane & NGL pipeline']] },
  { id: 'ports', n: 'Ports & Shipping', col: '#1e3a8a', icon: 'M12 3v12M8 7h8M5 13c0 4 3 7 7 7s7-3 7-7M3 13h4M17 13h4', sites: ['port'], layers: ['ind-lanes', 'ind-water'],
    legend: [['dot', SITE_COL.port, 'Port'], ['line', '#7cc4f0', 'Ocean shipping lane'], ['dash', '#4f8fc0', 'Inland waterway']] },
  { id: 'farm', n: 'Farming', col: '#b8860b', icon: 'M12 21V9M12 9c0-3 2-5 5-6 0 3-2 5-5 6zM12 13c0-3-2-5-5-6 0 3 2 5 5 6zM12 17c0-3 2-5 5-6 0 3-2 5-5 6z', sites: ['elevator', 'ethanol'], layers: [],
    legend: [['dot', SITE_COL.elevator, 'Grain elevator'], ['dot', SITE_COL.ethanol, 'Ethanol plant (buys corn)']] },
  { id: 'rail', n: 'Rail', col: '#475569', icon: 'M7 3h10a2 2 0 0 1 2 2v9a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM5 10h14M8 21l2-4M16 21l-2-4', sites: [], layers: ['ind-rail-case', 'ind-rail'],
    legend: [['rail', '#475569', 'Class I main line']] }
];
function indLayerState() {
  if (!S.settings.indLayers) S.settings.indLayers = { oil: S.settings.infraLayer !== false, ports: false, farm: false, rail: false };
  return S.settings.indLayers;
}
function applyIndLayers() {
  if (!map || !map.getLayer('ind-sites')) return;
  const st = indLayerState(), master = S.settings.infraLayer !== false;
  const kinds = master ? LAYER_GROUPS.filter(g => st[g.id]).flatMap(g => g.sites) : [];
  for (const g of LAYER_GROUPS) for (const id of g.layers) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', master && st[g.id] ? 'visible' : 'none');
  const inKinds = ['in', ['get', 'kind'], ['literal', kinds.length ? kinds : ['none']]];
  // big sites show from far out; the many small ones only once you're closer
  map.setFilter('ind-sites', ['all', inKinds, ['any', ['in', ['get', 'kind'], ['literal', ['refinery', 'port', 'ethanol']]], ['all', ['==', ['get', 'kind'], 'elevator'], ['>=', ['zoom'], 5.5]], ['>=', ['zoom'], 6.5]]]);
  map.setFilter('ind-sites-label', ['all', inKinds, ['any', ['all', ['==', ['get', 'kind'], 'refinery'], ['>=', ['zoom'], 5.5]], ['all', ['==', ['get', 'kind'], 'port'], ['>=', ['zoom'], 6.5]], ['all', ['==', ['get', 'kind'], 'ethanol'], ['>=', ['zoom'], 8]], ['>=', ['zoom'], 10.5]]]);
  for (const id of ['ind-sites', 'ind-sites-label']) map.setLayoutProperty(id, 'visibility', master && kinds.length ? 'visible' : 'none');
  renderLayerBar();
}
function toggleIndLayer(id) {
  const st = indLayerState();
  if (id === 'all') { const on = !LAYER_GROUPS.every(g => st[g.id]); LAYER_GROUPS.forEach(g => st[g.id] = on); }
  else st[id] = !st[id];
  if (S.settings.infraLayer === false && Object.values(st).some(Boolean)) S.settings.infraLayer = true;
  applyIndLayers(); saveState && saveState();
}
const svgI = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
function renderLayerBar() {
  let bar = document.getElementById('ind-layer-bar');
  const hud = document.getElementById('hud-layer');
  if (!bar && hud) { bar = document.createElement('div'); bar.id = 'ind-layer-bar'; bar.className = 'ptr'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Industry map layers'); hud.appendChild(bar); }
  if (!bar) return;
  const st = indLayerState(), master = S.settings.infraLayer !== false;
  bar.style.display = master ? '' : 'none';
  const on = LAYER_GROUPS.filter(g => st[g.id]);
  bar.innerHTML = `<span class="ilb-t">Map layers</span>${LAYER_GROUPS.map(g => `<button class="ilb-chip ${st[g.id] ? 'on' : ''}" style="--c:${g.col}" aria-pressed="${!!st[g.id]}" onclick="toggleIndLayer('${g.id}')">${svgI(g.icon)}<span>${g.n}</span></button>`).join('')}
    <button class="ilb-chip ilb-all" aria-pressed="${on.length === LAYER_GROUPS.length}" onclick="toggleIndLayer('all')">${on.length === LAYER_GROUPS.length ? 'None' : 'All'}</button>
    ${on.length ? `<div class="ilb-legend">${on.flatMap(g => g.legend).map(([k, c, n]) => `<span><i class="lg-${k}" style="--c:${c}"></i>${n}</span>`).join('')}</div>` : ''}`;
}
function truckIcon(color) {
  const c = document.createElement('canvas'); c.width = 44; c.height = 22; const x = c.getContext('2d');
  x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(4, 16, 38, 4);
  x.fillStyle = color; x.beginPath(); x.roundRect ? x.roundRect(2, 4, 28, 12, 3) : x.rect(2, 4, 28, 12); x.fill();
  x.fillStyle = '#263238'; x.beginPath(); x.roundRect ? x.roundRect(31, 6, 11, 10, 2) : x.rect(31, 6, 11, 10); x.fill();
  x.fillStyle = '#b3e5fc'; x.fillRect(37, 8, 4, 4);
  x.fillStyle = '#111'; for (const wx of [8, 22, 36]) { x.beginPath(); x.arc(wx, 17, 2.6, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 1.5; x.strokeRect(2, 4, 28, 12);
  return x.getImageData(0, 0, 44, 22);
}
function campusGround(kind) {
  const N = 64, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d');
  x.fillStyle = kind === 'refinery' ? '#cfc8ba' : '#c9cdd0'; x.fillRect(0, 0, N, N);
  x.fillStyle = kind === 'refinery' ? '#bdb5a5' : '#b5babf'; for (let i = 0; i < N; i += 32) { x.fillRect(0, i, N, 1.5); x.fillRect(i, 0, 1.5, N); }
  x.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 26; i++) { x.beginPath(); x.arc(hash01(i, 5) * N, hash01(7, i) * N, 1.2, 0, 7); x.fill(); }
  return x.getImageData(0, 0, N, N);
}
// MapLibre runs camera frames in a task queue; one error inside a frame leaves the queue marked busy forever
// ("Attempting to run(), but is already running") and the camera can no longer animate. Recover, and log the cause once.
function guardRenderQueue() {
  const q = map && map._renderTaskQueue; if (!q || q._pcGuard || typeof q.run !== 'function') return;
  const run = q.run.bind(q); q._pcGuard = true;
  q.run = function (t) { try { return run(t); } catch (e) { this._currentlyRunning = false; if (!IND.qErr) { IND.qErr = true; console.warn('Map frame error (recovered):', e); } } };
}
async function setupIndustryLayers() {
  guardRenderQueue();
  if (map) for (const k of ['refinery', 'petrochem']) if (!map.hasImage('zp-' + k)) map.addImage('zp-' + k, campusGround(k), { pixelRatio: 2 });
  renderLayerBar();
  const j = await loadInfra(); if (!j || !map) return;
  if (map.getSource('ind-pipes')) return;
  const before = map.getLayer('cr-zones-fill') ? 'cr-zones-fill' : undefined;
  const FC = features => ({ type: 'FeatureCollection', features });
  const line = (c, props = {}) => ({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: c } });
  map.addSource('ind-pipes', { type: 'geojson', data: FC(j.pipelines.map(p => line(p.c, { k: p.k, n: p.n, op: p.op }))) });
  map.addSource('ind-water', { type: 'geojson', data: FC(j.waterways.map(w => line(w.c, { n: w.n }))) });
  map.addSource('ind-lanes', { type: 'geojson', data: FC((j.lanes || []).map(l => line(l.c, { t: l.t }))) });
  map.addSource('ind-rail', { type: 'geojson', data: FC((j.rail || []).map(c => line(c))) });
  map.addSource('ind-sites', { type: 'geojson', data: FC(IND.sites.map(s => ({ type: 'Feature', properties: { key: s.key, kind: s.kind, name: s.name, size: s.kind === 'refinery' ? Math.sqrt(s.bpd || 0) / 90 : s.kind === 'ethanol' ? Math.sqrt(s.mmgy || 0) / 4 : s.kind === 'elevator' ? Math.min(3, (s.silos || 0) / 12) : s.kind === 'port' ? Math.min(4, Math.sqrt((s.tons || 0) / 1e6)) : 0, label: s.kind === 'refinery' ? `${s.name}\n${Math.round(s.bpd / 1000)}k bbl/d` : s.kind === 'ethanol' && s.mmgy ? `${s.name}\n${s.mmgy}M gal/yr` : s.name }, geometry: { type: 'Point', coordinates: s.ll } }))) });
  map.addSource('ind-routes', { type: 'geojson', data: FC([]) });
  map.addSource('ind-trucks', { type: 'geojson', data: FC([]) });
  for (const [k, col] of Object.entries({ own: '#0e7490', lease: '#7b5cd6', '3pl': '#f2b705' })) if (!map.hasImage('ind-truck-' + k)) map.addImage('ind-truck-' + k, truckIcon(col), { pixelRatio: 2 });
  const Z = (...a) => ['interpolate', ['linear'], ['zoom'], ...a];
  map.addLayer({ id: 'ind-lanes', type: 'line', source: 'ind-lanes', maxzoom: 9, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#bae6fd', 'line-width': Z(1, ['*', 0.7, ['get', 't']], 6, ['*', 1.3, ['get', 't']]), 'line-opacity': Z(1, 0.85, 6, 0.75, 9, 0) } }, before);
  map.addLayer({ id: 'ind-water', type: 'line', source: 'ind-water', minzoom: 4, layout: { 'line-cap': 'round' }, paint: { 'line-color': '#4f8fc0', 'line-width': Z(4, 0.8, 10, 2.2), 'line-dasharray': [2, 2], 'line-opacity': 0.7 } }, before);
  map.addLayer({ id: 'ind-rail-case', type: 'line', source: 'ind-rail', minzoom: 4, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': 'rgba(255,255,255,0.8)', 'line-width': Z(4, 1.4, 10, 3.6), 'line-opacity': 0.7 } }, before);
  map.addLayer({ id: 'ind-rail', type: 'line', source: 'ind-rail', minzoom: 4, layout: { 'line-cap': 'butt', 'line-join': 'round' }, paint: { 'line-color': '#3f4b5e', 'line-width': Z(4, 1, 10, 2.2), 'line-dasharray': [3, 1], 'line-opacity': 0.95 } }, before);
  map.addLayer({ id: 'ind-pipes-case', type: 'line', source: 'ind-pipes', minzoom: 3.5, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': 'rgba(255,255,255,0.75)', 'line-width': Z(3.5, 1.2, 8, 2.6, 14, 6), 'line-opacity': Z(3.5, 0.35, 9, 0.6, 12, 0.85) } }, before);
  map.addLayer({ id: 'ind-pipes', type: 'line', source: 'ind-pipes', minzoom: 3.5, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['match', ['get', 'k'], 'crude', PIPE_COL.crude, 'products', PIPE_COL.products, PIPE_COL.hgl], 'line-width': Z(3.5, 0.7, 8, 1.4, 14, 3.4), 'line-opacity': Z(3.5, 0.55, 9, 0.75, 12, 0.92) } }, before);
  map.addLayer({ id: 'ind-routes', type: 'line', source: 'ind-routes', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'col'], 'line-width': Z(4, 2.2, 10, 4, 15, 6), 'line-opacity': ['get', 'op'], 'line-dasharray': [0.5, 1.6] } });
  map.addLayer({ id: 'ind-sites', type: 'circle', source: 'ind-sites',
    paint: { 'circle-color': ['match', ['get', 'kind'], 'refinery', SITE_COL.refinery, 'terminal', SITE_COL.terminal, 'elevator', SITE_COL.elevator, 'ethanol', SITE_COL.ethanol, SITE_COL.port],
      'circle-radius': Z(3, ['+', 2.2, ['get', 'size']], 10, ['+', 5, ['*', 2.2, ['get', 'size']]]),
      'circle-stroke-color': '#fff', 'circle-stroke-width': Z(3, 1, 10, 2), 'circle-opacity': 0.96 } });
  map.addLayer({ id: 'ind-sites-label', type: 'symbol', source: 'ind-sites', layout: { 'text-field': ['get', 'label'], 'text-size': Z(5, 10, 12, 12.5), 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 12, 'text-font': map.getStyle().layers.find(l => l.layout && l.layout['text-font'])?.layout['text-font'] || ['Open Sans Regular'] },
    paint: { 'text-color': ['match', ['get', 'kind'], 'refinery', '#7f1d1d', 'port', '#1e3a8a', 'ethanol', '#14532d', 'elevator', '#6b4f0a', '#4a3410'], 'text-halo-color': 'rgba(255,255,255,0.92)', 'text-halo-width': 1.6 } });
  map.addLayer({ id: 'ind-trucks', type: 'symbol', source: 'ind-trucks', layout: { 'icon-image': ['concat', 'ind-truck-', ['get', 'c']], 'icon-size': Z(4, 0.55, 10, 0.9, 15, 1.3), 'icon-rotate': ['get', 'b'], 'icon-rotation-alignment': 'map', 'icon-allow-overlap': true, 'icon-ignore-placement': true } });
  for (const id of ['ind-sites']) { map.on('mouseenter', id, () => map.getCanvas().style.cursor = 'pointer'); map.on('mouseleave', id, () => map.getCanvas().style.cursor = ''); }
  IND.layersOn = true;
  applyIndLayers();
}
// the Settings switch: shows or hides every industry layer and the layer row
function setInfraVisible(on) { S.settings.infraLayer = on; applyIndLayers(); renderLayerBar(); }
// routes in use, drawn on the map, and the trucks on them
const MODE_COL = { road: '#f2b705', rail: '#5c6bc0', pipe: '#6d4c41', water: '#1e88e5' };
function refreshRoutes(force) {
  if (!IND.layersOn || !map.getSource('ind-routes')) return;
  const now = Date.now(); if (!force && now - IND.routesAt < 4000) return; IND.routesAt = now;
  const feats = [], trucks = [];
  const focus = IND.focus && IND.focus.until > now ? IND.focus : null;
  for (const z of S.zones || []) {
    if (!z.ship || !z.ship.on || absHour() < (z.readyAt || 0)) continue;
    const P = IND.plans.get(z.id); if (!P) continue;
    for (const [g, s] of Object.entries(P.goods)) {
      const b = s.best; if (!b) continue;
      const shipped = z._ship && z._ship.goods[g] > 0; const hl = focus && focus.id === z.id && focus.g === g;
      if (!shipped && !hl) continue;
      for (const l of b.o.legs) {
        if (!l._c) l._c = l.coords ? l.coords() : [];
        if (l._c.length < 2) continue;
        feats.push({ type: 'Feature', properties: { col: MODE_COL[l.mode], op: hl ? 1 : 0.75 }, geometry: { type: 'LineString', coordinates: l._c } });
        if (l.mode === 'road' && shipped) {
          const n = Math.max(1, Math.min(10, Math.round((z._ship.loads || 1) / 6)));
          trucks.push({ coords: l._c, n, c: z.ship.carrier, km: l.km, seed: hash01(z.pole[0], z.pole[1]) });
        }
      }
    }
  }
  if (feats.length || IND.routeCount) map.getSource('ind-routes').setData({ type: 'FeatureCollection', features: feats });
  IND.routeCount = feats.length;
  // trucks run along a route; precompute its length table
  IND.trucks = trucks.map(t => { const cum = [0]; for (let i = 1; i < t.coords.length; i++) cum.push(cum[i - 1] + KM(t.coords[i - 1], t.coords[i])); return { ...t, cum, L: cum[cum.length - 1] }; });
}
function industryFrame(now) {
  if (!IND.layersOn) return;
  refreshRoutes(false);
  // the dashes on routes march; trucks move; ~12 updates a second at most
  if (!IND.routeCount && !IND.truckFeats) return; // nothing on the move: leave the map idle
  if (now - IND.truckAt < 80) return; IND.truckAt = now;
  IND.dash = (IND.dash + 1) % 8;
  if (map.getLayer('ind-routes')) map.setPaintProperty('ind-routes', 'line-dasharray', [[0.5, 1.6], [0.6, 1.5], [0.7, 1.4], [0.8, 1.3], [0.9, 1.2], [1.0, 1.1], [0.8, 1.3], [0.6, 1.5]][IND.dash]);
  const feats = [];
  const speed = Math.max(0.3, Math.min(4, S.sim.speed || 1)); // km of route per second of real time, scaled for show
  for (const t of IND.trucks) {
    if (t.L <= 0) continue;
    for (let k = 0; k < t.n; k++) {
      const loop = t.L * 2, pos = ((now / 1000) * 1.4 * speed * Math.max(1, t.L / 60) + (k / t.n + t.seed) * loop) % loop;
      const back = pos > t.L, d = back ? loop - pos : pos;
      let i = 1; while (i < t.cum.length - 1 && t.cum[i] < d) i++;
      const a = t.coords[i - 1], b = t.coords[i], seg = t.cum[i] - t.cum[i - 1] || 1, f = Math.min(1, Math.max(0, (d - t.cum[i - 1]) / seg));
      const p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      let br = Math.atan2((b[0] - a[0]) * Math.cos(a[1] * Math.PI / 180), b[1] - a[1]) * 180 / Math.PI - 90; if (back) br += 180;
      feats.push({ type: 'Feature', properties: { c: t.c, b: br }, geometry: { type: 'Point', coordinates: p } });
    }
  }
  if (map.getSource('ind-trucks')) map.getSource('ind-trucks').setData({ type: 'FeatureCollection', features: feats });
  IND.truckFeats = feats.length;
}

/* ---------- 10. 3D: refinery, petrochemical and storage models ---------- */
const _propParts = propParts, _zoneLayout = zoneLayout;
propParts = function () {
  const P = _propParts(); if (P._ind) return P; P._ind = true;
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
  const box = (w, h, d, y = h / 2) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(0, y, 0); return g; };
  const cyl = (r1, r2, h, s = 16, y = h / 2) => { const g = new THREE.CylinderGeometry(r1, r2, h, s); g.translate(0, y, 0); return g; };
  const ring = (r, y) => new THREE.TorusGeometry(r, 0.18, 4, 18).rotateX(Math.PI / 2).translate(0, y, 0);
  const steel = M(0xd5d9dd, { metalness: 0.45, roughness: 0.45 }), steelD = M(0x8e979f, { metalness: 0.5, roughness: 0.5 }), white = M(0xf3f4f2, { metalness: 0.2, roughness: 0.5 });
  const rust = M(0x9c4a2f), conc = M(0xbdb7ab), dark = M(0x3f454b, { metalness: 0.3 }), yellow = M(0xf2b705), red = M(0xd93a3f);
  const add = (k, list, opt = {}) => { P[k] = { list, ...opt }; };
  add('column', [[cyl(2.2, 2.2, 46, 14), steel], [cyl(2.25, 2.25, 0.6, 14, 15), steelD], [cyl(2.25, 2.25, 0.6, 14, 30), steelD], [new THREE.SphereGeometry(2.2, 12, 6, 0, 6.29, 0, 1.6).translate(0, 46, 0), steel],
    [ring(3.1, 12), yellow], [ring(3.1, 24), yellow], [ring(3.1, 36), yellow], [box(1.2, 46, 1.2).translate(3, 0, 0), steelD]], { shadow: true });
  add('column_sm', [[cyl(1.6, 1.6, 28, 12), steel], [new THREE.SphereGeometry(1.6, 10, 5, 0, 6.29, 0, 1.6).translate(0, 28, 0), steel], [ring(2.4, 10), yellow], [ring(2.4, 20), yellow]], { shadow: true });
  add('heater', [[box(18, 11, 9), rust], [box(18.6, 1, 9.6, 11.4), dark], [cyl(1.1, 1.3, 32, 10).translate(-5, 0, 0), steelD], [cyl(1.1, 1.3, 32, 10).translate(5, 0, 0), steelD], [cyl(1.15, 1.15, 1.4, 10, 29).translate(-5, 0, 0), red], [cyl(1.15, 1.15, 1.4, 10, 29).translate(5, 0, 0), red]], { shadow: true });
  add('fcc', [[box(16, 22, 16), conc], [cyl(4.2, 4.2, 26, 16, 22 + 13).translate(-3, 0, 0), steel], [cyl(5.5, 5.5, 18, 16, 22 + 9).translate(5, 0, 0), white], [cyl(0.9, 0.9, 42, 8, 21).translate(1, 0, 4), steelD],
    [new THREE.SphereGeometry(4.2, 12, 6, 0, 6.29, 0, 1.6).translate(-3, 48, 0), steel], [ring(5, 30), yellow], [ring(6.3, 36).translate(5, 0, 0), yellow]], { shadow: true });
  add('coker', [[box(24, 20, 12), conc], [cyl(4.2, 4.2, 22, 16, 31).translate(-6, 0, 0), dark], [cyl(4.2, 4.2, 22, 16, 31).translate(6, 0, 0), dark],
    [new THREE.ConeGeometry(4.5, 22, 4).translate(-6, 53, 0), M(0x7d8790, { wireframe: true })], [new THREE.ConeGeometry(4.5, 22, 4).translate(6, 53, 0), M(0x7d8790, { wireframe: true })]], { shadow: true });
  add('coke_pile', [[new THREE.ConeGeometry(16, 9, 14).translate(0, 4.5, 0), M(0x2b2b2b, { roughness: 1 })]]);
  add('tank_float', [[cyl(22, 22, 15, 36), white], [cyl(22.3, 22.3, 0.9, 36, 15), steelD], [cyl(20.5, 20.5, 0.4, 36, 13.6), M(0x9aa3ab, { metalness: 0.4 })], [new THREE.TorusGeometry(22.2, 0.35, 4, 40).rotateX(Math.PI / 2).translate(0, 5, 0), steelD]], { shadow: true });
  add('tank_prod', [[cyl(11, 11, 13, 28), white], [cyl(11, 9, 2.2, 28, 14.1), M(0xd9d6cc)], [new THREE.TorusGeometry(11.1, 0.25, 4, 30).rotateX(Math.PI / 2).translate(0, 6.5, 0), steelD]], { shadow: true });
  add('tank_sm', [[cyl(3, 3, 7, 16), M(0xe8e4da, { metalness: 0.2 })], [cyl(3, 2.4, 0.8, 16, 7.4), M(0xc9c3b6)], [box(0.4, 7.6, 0.4).translate(3.1, 0, 0), steelD]], { shadow: true });
  const legs = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; legs.push([cyl(0.35, 0.35, 10, 6).translate(Math.cos(a) * 7, 0, Math.sin(a) * 7), steelD]); }
  add('horton', [[new THREE.SphereGeometry(8.5, 22, 14).translate(0, 12, 0), white], [ring(7.4, 8), steelD], ...legs], { shadow: true });
  add('flare', [[cyl(0.7, 0.9, 56, 8), M(0xc4c9ce)], [cyl(0.75, 0.75, 6, 8, 50), red], [cyl(0.75, 0.75, 6, 8, 38), red], [box(5, 0.4, 5, 0), conc]], { shadow: true });
  add('flame', [[new THREE.ConeGeometry(1.5, 7, 10).translate(0, 3.5, 0), new THREE.MeshBasicMaterial({ color: 0xff8a1f, transparent: true, opacity: 0.9 })], [new THREE.ConeGeometry(0.8, 4.5, 8).translate(0, 2.2, 0), new THREE.MeshBasicMaterial({ color: 0xffe066 })]], { anim: 'flicker', pivotY: 56 });
  const fans = []; for (let i = 0; i < 4; i++) fans.push([cyl(2.4, 2.4, 3, 14, 13.5).translate(-10.5 + i * 7, 0, 0), M(0x9aa6b0, { metalness: 0.3 })]);
  add('cooling', [[box(30, 12, 11), M(0x8fb3b9)], [box(30.4, 0.5, 11.4, 12.2), dark], ...fans,
    [new THREE.SphereGeometry(4.5, 10, 8).translate(-7, 21, 0), M(0xffffff, { transparent: true, opacity: 0.55, roughness: 1 })], [new THREE.SphereGeometry(5.5, 10, 8).translate(4, 24, 0), M(0xffffff, { transparent: true, opacity: 0.45, roughness: 1 })]], { shadow: true });
  const posts = []; for (let i = 0; i < 6; i++) posts.push([box(0.6, 7, 4.6).translate(-25 + i * 10, 0, 0), steelD]);
  add('piperack', [[box(56, 0.6, 5, 7.3), steelD], [cyl(0.45, 0.45, 56, 8).rotateZ(Math.PI / 2).translate(0, 8.1, -1.4), M(0xc9a227)], [cyl(0.55, 0.55, 56, 8).rotateZ(Math.PI / 2).translate(0, 8.2, 0), steel], [cyl(0.45, 0.45, 56, 8).rotateZ(Math.PI / 2).translate(0, 8.1, 1.4), M(0x6d8b74)], ...posts]);
  add('separator', [[cyl(1.7, 1.7, 10, 14).rotateZ(Math.PI / 2).translate(0, 2.6, 0), M(0xe8e4da, { metalness: 0.2 })], [box(0.8, 1.8, 3, 0.9).translate(-3, 0, 0), conc], [box(0.8, 1.8, 3, 0.9).translate(3, 0, 0), conc]]);
  add('loadrack', [[box(26, 0.8, 11, 7.6), M(0xe9ecef)], [box(0.6, 7.6, 0.6).translate(-12, 0, -5), steelD], [box(0.6, 7.6, 0.6).translate(12, 0, -5), steelD], [box(0.6, 7.6, 0.6).translate(-12, 0, 5), steelD], [box(0.6, 7.6, 0.6).translate(12, 0, 5), steelD], [box(26, 0.25, 0.25, 8.2), red]], { shadow: true });
  add('control', [[box(16, 5, 11), white], [box(16.4, 0.5, 11.4, 5.2), steelD], [box(15, 1.4, 0.1, 3).translate(0, 0, 5.56), M(0x3b6b8c, { metalness: 0.4, roughness: 0.2 })]], { shadow: true });
  add('furnace', [[box(44, 16, 11), M(0xa9563b)], [box(44.6, 1, 11.6, 16.4), dark], [cyl(1.3, 1.5, 34, 10).translate(-14, 0, 0), steelD], [cyl(1.3, 1.5, 34, 10), steelD], [cyl(1.3, 1.5, 34, 10).translate(14, 0, 0), steelD]], { shadow: true });
  add('quench', [[cyl(3.6, 3.6, 62, 16), steel], [new THREE.SphereGeometry(3.6, 12, 6, 0, 6.29, 0, 1.6).translate(0, 62, 0), steel], [ring(4.6, 20), yellow], [ring(4.6, 40), yellow]], { shadow: true });
  add('coldbox', [[box(12, 34, 12), M(0xdfe6ea)], [box(12.4, 0.6, 12.4, 34.3), steelD]], { shadow: true });
  const ps = []; for (let i = 0; i < 4; i++) ps.push([cyl(2.1, 2.1, 24, 12).translate((i % 2) * 4.6 - 2.3, 0, Math.floor(i / 2) * 4.6 - 2.3), white], [new THREE.ConeGeometry(2.1, 2.4, 12).translate((i % 2) * 4.6 - 2.3, 25.2, Math.floor(i / 2) * 4.6 - 2.3), steelD]);
  add('pellet_silo', ps, { shadow: true });
  add('bin', [[cyl(6.5, 6.5, 8, 22), M(0xc7cdd2, { metalness: 0.55, roughness: 0.35 })], [new THREE.ConeGeometry(6.8, 3.8, 22).translate(0, 9.9, 0), M(0xaab3ba, { metalness: 0.55, roughness: 0.35 })], [new THREE.TorusGeometry(6.55, 0.12, 3, 26).rotateX(Math.PI / 2).translate(0, 2.7, 0), steelD], [new THREE.TorusGeometry(6.55, 0.12, 3, 26).rotateX(Math.PI / 2).translate(0, 5.4, 0), steelD]], { shadow: true });
  add('blastfurnace', [[cyl(6, 8, 34, 16), M(0x5d4037)], [cyl(3, 3, 14, 12, 41), dark], [box(18, 10, 18), conc], [cyl(2.6, 2.6, 30, 12).translate(14, 0, 0), M(0x8d6e63)], [cyl(2.6, 2.6, 30, 12).translate(14, 0, 7), M(0x8d6e63)]], { shadow: true });
  add('digester', [[cyl(4.5, 4.5, 40, 16), M(0x90a4ae, { metalness: 0.3 })], [new THREE.SphereGeometry(4.5, 12, 6, 0, 6.29, 0, 1.6).translate(0, 40, 0), M(0x90a4ae)], [box(30, 14, 18).translate(16, 0, 0), M(0xd7ccc8)]], { shadow: true });
  add('ethanol', [[cyl(2.2, 2.2, 32, 12), steel], [cyl(2.2, 2.2, 32, 12).translate(7, 0, 0), steel], [cyl(6, 6, 14, 18).translate(-12, 0, 0), white], [cyl(6, 6, 14, 18).translate(-12, 0, 14), white]], { shadow: true });
  return P;
};
function zoneOff(z, centre, k = 1) { // place things relative to the yard (or the site's middle), turned with the site
  let yard = z.pole;
  if (centre) { const [x0, y0, x1, y1] = multiBBox(z.geom), m = [(x0 + x1) / 2, (y0 + y1) / 2]; if (pointInMulti(m[0], m[1], z.geom)) yard = m; }
  const rot = hash01(z.pole[0], z.pole[1]) * Math.PI, c = Math.cos(rot), s = Math.sin(rot);
  const mLng = 111412.84 * Math.cos(yard[1] * Math.PI / 180);
  return { rot, yard, at: (dx, dy) => [yard[0] + (dx * k * c - dy * k * s) / mLng, yard[1] + (dx * k * s + dy * k * c) / 111132.92] };
}
function campusLayout(z) {
  const L = [], ac = z.area / ACRE, building = absHour() < (z.readyAt || 0);
  const K = Math.max(1, Math.min(2.2, Math.sqrt(z.area) / 450));
  const { rot, at, yard } = zoneOff(z, true, K);
  const SC = Math.min(1.6, 0.85 + 0.35 * K);
  const put = (k, ll, r = rot, s = SC) => { if (pointInMulti(ll[0], ll[1], z.geom)) L.push([k, ll, r, s]); };
  const fromMid = p => KM(p, yard);
  // a tank farm: a tight grid of tanks on one side of the plant, nearest rows first
  const farm = (kind, n, gap, ang0, s = 1) => {
    if (n <= 0) return;
    const pts = [];
    for (let row = 0; pts.length < n && row < 14; row++) for (let col = -row - 2; col <= row + 2 && pts.length < n * 3; col++) {
      const r = 150 * K + 25 + row * gap, a = ang0 + col * gap / r, p = at(Math.cos(a) * r / K, Math.sin(a) * r / K);
      if (pointInMulti(p[0], p[1], z.geom) && !L.some(q => q[0].startsWith('tank') && KM(q[1], p) * 1000 < gap * 0.9)) pts.push(p);
    }
    pts.sort((a, b) => fromMid(a) - fromMid(b)).slice(0, n).forEach(p => L.push([kind, p, 0, s]));
  };
  if (building) { put('crane', at(0, 0)); put('crane', at(40, 20)); put('pile', at(-20, 10), 0, 0.7); if (!z.invested || (z.tier === 0 && !z.branch && (z.invested || 0) < 1)) return L; }
  const t = z.branch ? 3 : z.tier, cap = campusCap(z);
  if (z.type === 'refinery') {
    const nCol = [1, 2, 3, 4][t];
    for (let i = 0; i < nCol; i++) { put(i ? 'column' : t ? 'column' : 'column_sm', at(-30 + i * 16, 0)); put('heater', at(-30 + i * 16, -22), rot + Math.PI / 2); }
    put('piperack', at(0, 14)); if (t >= 1) { put('column_sm', at(36, 0)); put('piperack', at(0, -44)); }
    if (t >= 2) { put('fcc', at(70, 6)); put('cooling', at(30, 52)); put('horton', at(-70, 40)); put('horton', at(-50, 40)); }
    if (t >= 3) { put('cooling', at(70, 52)); put('horton', at(-30, 40)); put('column', at(100, -20)); put('piperack', at(60, -44)); }
    if (z.branch === 'coker' || t >= 3) { put('coker', at(110, 30)); put('coke_pile', at(140, 60), 0); }
    if (z.branch === 'petro') { put('column', at(116, 0)); put('quench', at(130, -24)); }
    put('flare', at(-110, -60), 0); put('flame', at(-110, -60), 0); if (t >= 3) { put('flare', at(-130, -60), 0); put('flame', at(-130, -60), 0); }
    put('control', at(-60, -60)); put('loadrack', at(-20, -70)); if (t >= 2) put('loadrack', at(14, -70));
    // tank farm: crude in floating-roof tanks, products in cone-roof tanks, on the far side of the site
    const caps = storeCaps(z), nFloat = Math.min(26, Math.max(2, Math.round(caps.liquid / 80000))), nProd = Math.min(36, Math.max(4, Math.round(cap / 2500)));
    farm('tank_float', nFloat, 56, Math.PI * 0.5);
    farm('tank_prod', nProd, 32, Math.PI * 1.5);
    farm('horton', Math.min(12, z.mods.horton || 0), 24, 0);
  } else {
    const nF = [0, 2, 5, 7][t];
    for (let i = 0; i < nF; i++) put('furnace', at(-40 + Math.floor(i / 4) * 56, -30 + (i % 4) * 14));
    if (t >= 1) { put('quench', at(20, 10)); put('column', at(34, 10)); put('coldbox', at(20, 34)); put('horton', at(60, 50)); put('flare', at(-90, 70), 0); put('flame', at(-90, 70), 0); }
    if (t >= 2) { put('column', at(48, 10)); put('horton', at(80, 50)); put('cooling', at(10, 70)); put('piperack', at(10, -10)); }
    put('pellet_silo', at(60, -30)); put('warehouse', at(90, -30), rot); put('control', at(-10, -60));
    if (t === 0 || t >= 3) { put('factory', at(20, -60)); put('pellet_silo', at(60, -54)); }
    const nT = Math.min(14, Math.max(1, Math.round(storeCaps(z).liquid / 60000)));
    farm('tank_prod', nT, 30, Math.PI * 1.5, 0.8);
  }
  const nTr = Math.min(8, Math.round(cap / (z.type === 'refinery' ? 15000 : 600000)) + 2);
  for (let i = 0; i < nTr; i++) put('truck', at(-34 + (i % 4) * 9, -92 - Math.floor(i / 4) * 14), rot + Math.PI / 2, 1);
  return L;
}
zoneLayout = function (z) {
  if (isCampus(z)) return campusLayout(z);
  const L = _zoneLayout(z);
  if (absHour() < (z.readyAt || 0)) return L;
  // storage you've added shows up beside the yard
  const { rot, at } = zoneOff(z), mods = z.mods || {};
  let k = 0;
  const row = (kind, n, gap, s = 1) => { for (let i = 0; i < n; i++, k++) { const p = at(-30 - (k % 6) * gap, 26 + Math.floor(k / 6) * gap); if (pointInMulti(p[0], p[1], z.geom)) L.push([kind, p, rot, s]); } };
  row('tank_sm', Math.min(18, mods.tank_sm || 0), 9);
  row('tank_prod', Math.min(12, mods.tank || 0), 26, 1);
  row('tank_float', Math.min(8, mods.tank_float || 0), 48);
  row('bin', Math.min(24, mods.bin || 0), 15);
  row('silo', Math.min(12, mods.silo_lg || 0), 8, 1.6);
  row('pile', Math.min(12, mods.pad || 0), 16);
  row('headframe', Math.min(4, mods.bunker || 0), 20);
  row('warehouse', Math.min(6, mods.wh || 0), 34, 0.8);
  if (z.type === 'oil' && (z.tier >= 2 || z.branch)) { L.push(['separator', at(-12, -14), rot, 1]); L.push(['separator', at(-12, -20), rot, 1]); L.push(['flare', at(40, -30), 0, 0.45]); L.push(['flame', at(40, -30), 0, 0.45]); }
  if (z.type === 'industry') {
    const rec = zoneRecipe(z), m = rec && factoryLines().find(l => l.r === rec)?.machine;
    if (m === 'steel_mill') { L.push(['blastfurnace', at(0, 30), rot, 1]); L.push(['stack', at(26, 30), 0, 1.4]); }
    else if (m === 'pulp_mill') { L.push(['digester', at(0, 30), rot, 1]); L.push(['stack', at(-14, 40), 0, 1.6]); L.push(['pile', at(30, 50), 0, 1.6]); }
    else if (m === 'grain_mill') { L.push(['ethanol', at(0, 30), rot, 1]); L.push(['bin', at(-24, 30), 0, 1]); L.push(['bin', at(-24, 46), 0, 1]); }
    else if (m === 'refinery_unit' || m === 'chemical_plant') { L.push(['column_sm', at(0, 30), rot, 1]); L.push(['tank_sm', at(12, 30), 0, 1]); }
  }
  return L;
};

/* ---------- 11. styles ---------- */
(function () {
  const css = `
  .ind-card { padding: 10px 12px; margin-top: 10px; }
  .ind-h { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 12.5px; margin-bottom: 4px; }
  .ind-card .rbar > span:first-child { width: 92px; }
  .ind-card .rbar > span:last-child { width: auto; min-width: 96px; font-variant-numeric: tabular-nums; }
  .ind-mute { font-size: 11.5px; color: var(--text-muted); margin-top: 6px; line-height: 1.4; }
  .ind-mods { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
  .ind-mods .btn { font-size: 11px; }
  .ind-sw { display: flex; align-items: center; gap: 5px; font-size: 11.5px; font-weight: 600; cursor: pointer; }
  .ind-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3px; padding: 3px; border-radius: 10px; background: var(--bg-input); margin-top: 6px; }
  .ind-seg button { border: 0; background: transparent; color: var(--text-muted); font: 600 11.5px var(--font); padding: 6px 4px; border-radius: 8px; cursor: pointer; }
  .ind-seg button.on { background: var(--bg-card); color: var(--text); box-shadow: 0 1px 3px rgba(0,0,0,.12); }
  .ind-fleet { display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 12px; margin-top: 8px; }
  .ind-pick { display: grid; grid-template-columns: 1.4fr 1fr; gap: 6px; margin-top: 8px; }
  .ind-pick label { display: flex; flex-direction: column; gap: 3px; font-size: 11px; color: var(--text-muted); font-weight: 600; }
  .ind-pick select { width: 100%; font-size: 12px; }
  .ship-row { border: 1px solid var(--border); border-radius: 12px; padding: 7px 9px; margin-top: 6px; font-size: 12px; cursor: pointer; background: var(--bg-card); }
  .ship-row:hover { border-color: var(--accent); }
  .ship-row b { display: block; }
  .ship-row span { display: block; color: var(--text-muted); font-size: 11.5px; margin-top: 1px; }
  .fac-list { margin-top: 4px; }
  .fac-row { display: flex; justify-content: space-between; font-size: 12.5px; padding: 5px 0; border-bottom: 1px solid var(--border); }
  .fac-row:last-child { border-bottom: 0; }
  .fac-dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; margin-right: 6px; vertical-align: 0; box-shadow: 0 0 0 1.5px #fff, 0 0 0 2.5px rgba(0,0,0,.12); }
  /* the industry layer row, just above the bottom menu */
  #ind-layer-bar { position: fixed; left: 50%; bottom: 96px; transform: translateX(-50%); z-index: 23; max-width: calc(100vw - 24px);
    display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 5px; padding: 5px 6px 5px 12px; border-radius: 20px;
    background: var(--bg-panel, rgba(255,255,255,.92)); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
    border: 1px solid var(--border); box-shadow: 0 6px 22px rgba(15,23,42,.12); font-family: var(--font); }
  .ilb-t { font: 700 11.5px var(--font); color: var(--text-muted); margin-right: 4px; white-space: nowrap; }
  .ilb-chip { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 11px 0 9px; border-radius: 15px; cursor: pointer; white-space: nowrap;
    border: 1.5px solid var(--border); background: var(--bg-card); color: var(--text); font: 600 12px var(--font); transition: background .15s, border-color .15s, color .15s; }
  .ilb-chip svg { width: 15px; height: 15px; color: var(--c, var(--text-muted)); flex: none; }
  .ilb-chip:hover { border-color: var(--c, var(--accent)); }
  .ilb-chip.on { background: var(--c); border-color: var(--c); color: #fff; }
  .ilb-chip.on svg { color: #fff; }
  .ilb-chip:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .ilb-all { padding: 0 12px; color: var(--text-muted); }
  .ilb-legend { flex-basis: 100%; order: -1; display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 14px; padding: 2px 6px 5px; font: 500 11px var(--font); color: var(--text-muted); }
  .ilb-legend span { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
  .ilb-legend i { display: inline-block; flex: none; }
  .ilb-legend .lg-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--c); box-shadow: 0 0 0 1.5px #fff, 0 0 0 2.5px rgba(0,0,0,.12); }
  .ilb-legend .lg-line { width: 18px; height: 3px; border-radius: 2px; background: var(--c); }
  .ilb-legend .lg-dash { width: 18px; height: 3px; background: repeating-linear-gradient(90deg, var(--c) 0 5px, transparent 5px 8px); }
  .ilb-legend .lg-rail { width: 18px; height: 4px; background: repeating-linear-gradient(90deg, var(--c) 0 6px, #fff 6px 8px); border-radius: 1px; }
  @media (prefers-reduced-motion: reduce) { .ilb-chip { transition: none; } }
  @media (max-width: 1000px) { #ind-layer-bar { bottom: 90px; } .ilb-t { display: none; } }
  @media (pointer: coarse) and (max-width: 760px), (pointer: coarse) and (max-height: 520px) {
    #ind-layer-bar { left: calc(8px + var(--sal, 0px)); right: calc(8px + var(--sar, 0px)); transform: none; max-width: none; bottom: calc(124px + var(--sab, 0px));
      flex-wrap: nowrap; justify-content: flex-start; overflow-x: auto; scrollbar-width: none; padding: 4px; border-radius: 18px; }
    #ind-layer-bar::-webkit-scrollbar { display: none; }
    .ilb-legend { display: none; }
    .ilb-chip { height: 32px; }
    #fps-pill { bottom: calc(170px + var(--sab, 0px)) !important; }
  }
  @media (pointer: coarse) and (max-height: 520px) and (min-width: 761px) { #ind-layer-bar { left: calc(258px + var(--sal, 0px)); right: calc(150px + var(--sar, 0px)); bottom: calc(60px + var(--sab, 0px)); } }
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();
