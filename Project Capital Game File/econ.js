/* ============================================================================
   PROJECT CAPITAL ECONOMY ENGINE
   ----------------------------------------------------------------------------
   Pure simulation: no DOM, no map, no graphics. The game calls ECON.init() once
   and ECON.hour() once per game hour (one real minute at 1× speed); everything
   else here is data and maths. The same file runs headless in Node for tests.

   Layers (see ECONOMY_PLAN.md):
     1. Catalogue   goods, sectors, recipes as data rows with permanent ids
     2. Regions     population, income, wages, producer tags
     3. Markets     one market per good; price follows the stockpile
     4. Actors      stand-in NPC supply/demand, households, companies, the player
     5. Finance     money ledger, central bank, loans, stocks, options

   Units: money in dollars; quantities in each good's own unit; rates per GAME DAY
   unless a name says otherwise. 1 game day = 24 game hours = 24 real minutes at 1×.
   A game week (7 days) is one earnings quarter; a game year is 4 game weeks.

   Content packs: ECON.registerPack({ goods, recipes, sectors, companies, handover })
   may add rows or hand a good's stand-in supply over to detailed producers. They can't
   change units, the price rule, the ledger, or existing ids.
   ============================================================================ */
(function (root) {
'use strict';

const HOURS_PER_DAY = 24, DAYS_PER_WEEK = 7, WEEKS_PER_YEAR = 4;
const P = {                // the price rule (identical to the approved proposal)
  stockDays: 30,           // a "normal" stockpile is 30 days of use
  priceExp: 0.7,           // target = ref × (normal / actual) ^ 0.7
  priceSmooth: 0.35,       // per game day, the price moves 35% of the way to target
  floor: 0.4, ceil: 3,     // ... and stays within 0.4×–3× of the reference
  demandElast: -0.25,      // world demand responds gently to price
  capGrow: 0.03,           // capacity grows with profit ...
  capAnchor: 0.06,         // ... is pulled back toward its real-world baseline ...
  capStock: 0.02,          // ... and trims when stockpiles overflow
  capMin: 0.5, capMax: 1.6,
  maxSpread: 0.2
};

/* ---------- 1. CATALOGUE ---------- */
// category → producer tag (where stand-in supply sits) and sector id
const CAT_RULES = {
  Produce: ['farm', 'agri'], Food: ['farm', 'foodproc'], Finished: ['city', 'hospitality'],
  Fuel: ['oil', 'energy'], Ore: ['mine', 'mining'], Raw: ['mine', 'construction'],
  Metal: ['steel', 'metals'], Industrial: ['chem', 'chemicals'], Logistics: ['port', 'transport'],
  Furniture: ['factory', 'manufacturing'], Machines: ['factory', 'manufacturing'], Power: ['factory', 'utilities'],
  Electronics: ['tech', 'electronics'], Vehicles: ['auto', 'vehicles'], Apparel: ['textile', 'textiles']
};
// goods that complete the missing chains (phase 6). Ids are permanent.
const NEW_GOODS = [
  { id:'corn', name:'Corn', cat:'Produce', icon:'🌽', ask:0.18, bid:0.14, vol:6400000 },
  { id:'soybeans', name:'Soybeans', cat:'Produce', icon:'🫘', ask:0.42, bid:0.35, vol:3800000 },
  { id:'milk', name:'Milk', cat:'Food', icon:'🥛', ask:0.95, bid:0.78, vol:2900000 },
  { id:'beef', name:'Beef', cat:'Food', icon:'🥩', ask:5.40, bid:4.60, vol:610000 },
  { id:'soy_oil', name:'Soybean Oil', cat:'Food', icon:'🫗', ask:1.10, bid:0.90, vol:820000 },
  { id:'packaged_food', name:'Packaged Food', cat:'Food', icon:'🥫', ask:3.20, bid:2.50, vol:1500000 },
  { id:'timber', name:'Timber', cat:'Raw', icon:'🪵', ask:2.40, bid:1.90, vol:1300000 },
  { id:'lumber', name:'Lumber', cat:'Industrial', icon:'🪚', ask:6.50, bid:5.20, vol:720000 },
  { id:'aluminium', name:'Aluminium', cat:'Metal', icon:'🥫', ask:2.45, bid:2.20, vol:900000 },
  { id:'silicon_wafer', name:'Silicon Wafer', cat:'Electronics', icon:'💿', ask:48.00, bid:39.00, vol:36000 },
  { id:'circuit_board', name:'Circuit Board', cat:'Electronics', icon:'🔌', ask:85.00, bid:68.00, vol:52000 },
  { id:'battery', name:'Battery Pack', cat:'Electronics', icon:'🔋', ask:140.00, bid:112.00, vol:30000 },
  { id:'smartphone', name:'Smartphone', cat:'Electronics', icon:'📱', ask:420.00, bid:340.00, vol:14000 },
  { id:'clothing', name:'Clothing', cat:'Apparel', icon:'👕', ask:18.00, bid:13.50, vol:260000 },
  { id:'car', name:'Car', cat:'Vehicles', icon:'🚗', ask:26500.00, bid:22800.00, vol:2600 },
  { id:'ranch', name:'Cattle Ranch', cat:'Machines', icon:'🐄', ask:18000.00, bid:10500.00, vol:300, placeable:true, kind:'extractor' },
  { id:'sawmill', name:'Sawmill', cat:'Machines', icon:'🪚', ask:21000.00, bid:12500.00, vol:260, placeable:true, kind:'machine' },
  { id:'food_plant', name:'Food Processing Line', cat:'Machines', icon:'🏭', ask:42000.00, bid:24000.00, vol:180, placeable:true, kind:'machine' },
  { id:'smelter', name:'Aluminium Smelter', cat:'Machines', icon:'🔥', ask:88000.00, bid:52000.00, vol:90, placeable:true, kind:'machine' },
  { id:'fab_line', name:'Electronics Line', cat:'Machines', icon:'🔬', ask:160000.00, bid:96000.00, vol:70, placeable:true, kind:'machine' },
  { id:'garment_line', name:'Garment Line', cat:'Machines', icon:'🧵', ask:9800.00, bid:5600.00, vol:420, placeable:true, kind:'machine' },
  { id:'auto_plant', name:'Car Assembly Cell', cat:'Machines', icon:'🚗', ask:240000.00, bid:150000.00, vol:40, placeable:true, kind:'machine' }
];
const NEW_RECIPES = {
  greenhouse: [
    { id:'gh_corn', name:'Grow Corn', inputs:{}, out:{ corn:5.0 }, desc:'Field corn' },
    { id:'gh_soy', name:'Grow Soybeans', inputs:{}, out:{ soybeans:3.2 }, desc:'Soybean rows' },
    { id:'gh_cotton', name:'Grow Cotton', inputs:{}, out:{ cotton:3.0 }, desc:'Cotton field' },
    { id:'gh_mush', name:'Grow Mushrooms', inputs:{}, out:{ mushroom:4.0 }, desc:'Dark-room mushroom beds' }
  ],
  ranch: [
    { id:'rn_milk', name:'Dairy Herd', inputs:{ corn:2.0 }, out:{ milk:6.0 }, desc:'Feed corn, milk the herd' },
    { id:'rn_beef', name:'Beef Cattle', inputs:{ corn:4.0, soybeans:1.0 }, out:{ beef:1.2 }, desc:'Grain-finished beef' }
  ],
  sawmill: [
    { id:'sw_lumber', name:'Saw Lumber', inputs:{ timber:3.0 }, out:{ lumber:2.2 }, desc:'Dimension lumber' },
    { id:'sw_pallet', name:'Build Pallets', inputs:{ lumber:1.2 }, out:{ pallet:0.4 }, desc:'Shipping pallets' },
    { id:'sw_chair', name:'Build Chairs', inputs:{ lumber:1.0, fabric:0.3 }, out:{ chair:0.6 }, desc:'Simple chairs' }
  ],
  food_plant: [
    { id:'fp_packaged', name:'Packaged Food', inputs:{ wheat:2.0, tomato:2.0, soy_oil:0.4 }, out:{ packaged_food:1.6 }, desc:'Canned and boxed meals' },
    { id:'fp_soyoil', name:'Crush Soybeans', inputs:{ soybeans:3.0 }, out:{ soy_oil:1.1 }, desc:'Oilseed crushing' },
    { id:'fp_cheese', name:'Make Mozzarella', inputs:{ milk:4.0 }, out:{ mozzarella:3.0 }, desc:'Fresh cheese' },
    { id:'fp_pepperoni', name:'Cure Pepperoni', inputs:{ beef:0.8 }, out:{ pepperoni:3.4 }, desc:'Cured sausage' }
  ],
  smelter: [{ id:'sm_al', name:'Smelt Aluminium', inputs:{ bauxite:2.0, coal:0.8 }, out:{ aluminium:1.0 }, desc:'Electrolytic smelting' }],
  fab_line: [
    { id:'fb_wafer', name:'Slice Wafers', inputs:{ quartz:1.0 }, out:{ silicon_wafer:0.5 }, desc:'Polysilicon wafers' },
    { id:'fb_board', name:'Assemble Circuit Boards', inputs:{ silicon_wafer:0.4, copper_wire:0.3, plastic_part:0.5 }, out:{ circuit_board:0.6 }, desc:'SMT line' },
    { id:'fb_battery', name:'Build Battery Packs', inputs:{ lithium_ore:0.6, aluminium:0.8, plastic_part:0.3 }, out:{ battery:0.5 }, desc:'Cell and pack line' },
    { id:'fb_phone', name:'Assemble Smartphones', inputs:{ circuit_board:0.3, battery:0.3, glass:0.3, aluminium:0.2 }, out:{ smartphone:0.25 }, desc:'Final assembly' }
  ],
  garment_line: [{ id:'gm_clothing', name:'Sew Clothing', inputs:{ fabric:1.0 }, out:{ clothing:2.4 }, desc:'Cut and sew' }],
  auto_plant: [{ id:'ap_car', name:'Assemble Cars', inputs:{ steel_sheet:4.0, aluminium:1.0, plastic_part:2.0, circuit_board:0.6, battery:0.2, glass:1.0, fabric:0.5 }, out:{ car:0.02 }, desc:'Body, paint and trim' }],
  oil_generator: [{ id:'og_power', name:'Generate Diesel Grid Power', inputs:{ diesel:2.2 }, out:{}, kwh:267, desc:'Diesel generator sells power to the grid' }],
  solar_array: [{ id:'sl_power', name:'Generate Solar Grid Power', inputs:{}, out:{}, kwh:204, desc:'Sells clean power to the grid' }]
};
// the 18 sectors. kind: 'goods' sectors are driven by their goods' prices; 'service' sectors by household income.
const SECTORS = [
  ['agri','Farming','goods',true,14,0.18,0.22],         ['mining','Mining','goods',true,11,0.22,0.34],
  ['energy','Oil, gas and refining','goods',true,10,0.16,0.32], ['utilities','Utilities and power','service',true,17,0.14,0.14],
  ['construction','Construction','goods',false,13,0.08,0.26],    ['metals','Metals and machinery','goods',true,12,0.12,0.28],
  ['chemicals','Chemicals and plastics','goods',true,13,0.14,0.26], ['textiles','Textiles and clothing','goods',true,14,0.10,0.24],
  ['electronics','Electronics','goods',false,24,0.18,0.36],  ['vehicles','Vehicles','goods',false,9,0.07,0.32],
  ['wholesale','Wholesale','service',false,13,0.05,0.2],     ['retail','Retail and grocery','service',true,18,0.06,0.22],
  ['transport','Transport and warehousing','service',true,14,0.09,0.26], ['hospitality','Hospitality and restaurants','service',true,20,0.10,0.28],
  ['realestate','Real estate','service',true,19,0.30,0.18],  ['finance','Finance and banking','service',false,12,0.25,0.24],
  ['healthcare','Healthcare','service',false,21,0.12,0.18], ['services','Education and tech services','service',false,26,0.20,0.3],
  // food processing and manufacturing are sub-sectors of farming and metals for share listings
  ['foodproc','Food processing','goods',true,16,0.11,0.2],   ['manufacturing','Manufacturing','goods',true,15,0.12,0.26]
].map(([id, name, kind, playable, pe, margin, vol]) => ({ id, name, kind, playable, pe, margin, vol }));
const SECTOR_PARENT = { foodproc: 'agri', manufacturing: 'metals' };
// household spending shares (sum 1) and which sectors serve them
const SPEND = { food: 0.13, housing: 0.30, transport: 0.15, goods: 0.14, services: 0.28 };

/* ---------- 2. REGIONS: [id, name, lat, lng, population M, income $k per person per year, producer tags] ---------- */
const REGIONS = [
  ['nyc','New York',40.71,-74.01,19.5,82,'city finance port tech'], ['chi','Chicago',41.88,-87.63,9.4,70,'city finance farm steel port'],
  ['la','Los Angeles',34.05,-118.24,13.2,72,'city port tech auto'], ['hou','Houston',29.76,-95.37,7.3,66,'oil chem port city'],
  ['dal','Dallas',32.78,-96.80,7.9,68,'oil city tech'], ['sf','San Francisco',37.77,-122.42,4.7,110,'tech finance city'],
  ['sea','Seattle',47.61,-122.33,4.0,90,'tech port city'], ['atl','Atlanta',33.75,-84.39,6.2,62,'city transport'],
  ['mia','Miami',25.76,-80.19,6.1,58,'city port'], ['den','Denver',39.74,-104.99,3.0,70,'mine oil city'],
  ['det','Detroit',42.33,-83.05,4.4,58,'auto steel city'], ['msp','Minneapolis',44.98,-93.27,3.7,72,'farm city'],
  ['kc','Kansas City',39.10,-94.58,2.2,60,'farm city'], ['bos','Boston',42.36,-71.06,4.9,88,'city finance tech'], ['bhm','Birmingham AL',33.52,-86.80,1.1,50,'steel farm mine'],
  ['hsv','Huntsville',34.73,-86.59,0.5,58,'tech farm'], ['pit','Pittsburgh',40.44,-80.00,2.4,62,'steel city'],
  ['tor','Toronto',43.65,-79.38,6.2,56,'city finance mine'], ['cal','Calgary',51.05,-114.07,1.5,64,'oil farm'],
  ['mex','Mexico City',19.43,-99.13,21.8,14,'city auto factory'], ['sao','São Paulo',-23.55,-46.63,22.0,12,'city farm auto factory'],
  ['lon','London',51.51,-0.13,14.3,64,'city finance port'], ['abz','Aberdeen',57.15,-2.09,0.5,52,'oil'],
  ['par','Paris',48.86,2.35,12.4,58,'city finance'], ['fra','Frankfurt',50.11,8.68,5.8,60,'finance chem auto'],
  ['ruh','Ruhr',51.46,7.01,5.1,48,'steel chem factory'], ['rot','Rotterdam',51.92,4.48,2.6,56,'port chem oil'],
  ['mil','Milan',45.46,9.19,8.2,46,'textile factory city'], ['mow','Moscow',55.76,37.62,17.1,22,'oil city'],
  ['dxb','Dubai',25.20,55.27,3.6,72,'oil port city'], ['ruhd','Riyadh',24.71,46.68,7.7,48,'oil'],
  ['lag','Lagos',6.52,3.38,15.4,5,'oil city'], ['jnb','Johannesburg',-26.20,28.05,10.0,12,'mine city'],
  ['mum','Mumbai',19.08,72.88,21.3,6,'city textile finance'], ['dhk','Dhaka',23.81,90.41,22.5,4,'textile'],
  ['sha','Shanghai',31.23,121.47,29.2,24,'port factory steel chem city'], ['bej','Beijing',39.90,116.41,21.9,26,'city tech'],
  ['szx','Shenzhen',22.54,114.06,17.6,32,'tech factory port'], ['sel','Seoul',37.57,126.98,25.9,42,'tech auto steel city'],
  ['tyo','Tokyo',35.68,139.65,37.2,48,'city tech auto finance'], ['sin','Singapore',1.35,103.82,5.9,88,'port finance chem'],
  ['jak','Jakarta',-6.21,106.85,33.4,9,'city mine farm'], ['per','Perth',-31.95,115.86,2.2,70,'mine'],
  ['syd','Sydney',-33.87,151.21,5.4,68,'city finance mine'], ['bue','Buenos Aires',-34.60,-58.38,15.6,13,'farm city'],
  ['san','Santiago',-33.45,-70.67,7.0,17,'mine'], ['ia','Iowa farmland',41.88,-93.10,3.2,58,'farm agri']
].map(([id, name, lat, lng, pop, inc, tags]) => ({ id, name, lat, lng, pop, inc, tags: tags.split(' ') }));
const US_INCOME = 70; // wage and price levels are relative to a US metro

function km(aLat, aLng, bLat, bLng) {
  const r = Math.PI / 180, x = (bLng - aLng) * r * Math.cos((aLat + bLat) / 2 * r), y = (bLat - aLat) * r;
  return Math.sqrt(x * x + y * y) * 6371;
}
function nearestRegion(lat, lng) {
  let best = REGIONS[0], bd = Infinity;
  for (const g of REGIONS) { const d = km(lat, lng, g.lat, g.lng); if (d < bd) { bd = d; best = g; } }
  return { region: best, km: bd };
}

/* ---------- shared helpers ---------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// deterministic noise so tests are repeatable: mulberry32 seeded from the save
function rng(E) { let t = (E.seed = (E.seed + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function gauss(E) { const u = Math.max(1e-9, rng(E)), v = rng(E); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function normCdf(x) { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; }

/* ---------- 3. MARKETS ---------- */
function goodMeta(g) {
  const rule = CAT_RULES[g.cat] || ['factory', 'manufacturing'];
  const ref = +g.ask;
  // the game's old bid/ask numbers have some odd spreads; the engine keeps spreads in a sane band
  const spread = clamp(g.ask > 0 ? (g.ask - g.bid) / g.ask : 0.1, 0.01, P.maxSpread);
  return { id: g.id, ref, spread, tag: rule[0], sector: rule[1], base: Math.max(1, g.vol) };
}
function marketFor(E, g) {
  let m = E.mk[g.id];
  if (!m) {
    const meta = goodMeta(g);
    m = E.mk[g.id] = { ref: meta.ref, spread: meta.spread, base: meta.base, inv: meta.base * P.stockDays,
      cap: meta.base, capPack: 0, p: meta.ref, tag: meta.tag, sector: meta.sector, shock: 1, dayOpen: meta.ref, hist: [] };
  }
  return m;
}
// one game hour of one market
function stepMarket(E, m) {
  const f = 1 / HOURS_PER_DAY, T = m.base * P.stockDays;
  const cap = m.cap + m.capPack;
  const supply = cap * m.shock * f;
  const season = 1 + 0.03 * Math.sin((E.day + E.hour / 24) * 2 * Math.PI / 30 + m.base % 7);
  const demand = m.base * Math.pow(m.p / m.ref, P.demandElast) * season * (m.demandMul || 1) * f;
  m.inv = Math.max(m.base * 0.5, m.inv + supply - demand);
  const target = clamp(m.ref * Math.pow(T / m.inv, P.priceExp), m.ref * P.floor, m.ref * P.ceil);
  const k = 1 - Math.pow(1 - P.priceSmooth, f);
  m.p += k * (target - m.p);
  const dC = (P.capGrow * (m.p / m.ref - 1) * m.base - P.capAnchor * (cap - m.base) - P.capStock * (m.inv - T) / P.stockDays) * f;
  const next = clamp(cap + dC, P.capMin * m.base, P.capMax * m.base);
  const scale = cap > 0 ? next / cap : 1;
  m.cap *= scale; m.capPack *= scale;
  // a pack hand-over moves capacity from the stand-in to detailed producers without changing the total
  if (m.handover && m.handover.left > 0) {
    const mv = Math.min(m.cap, (m.cap + m.capPack) * m.handover.share / m.handover.hours);
    m.cap -= mv; m.capPack += mv; m.handover.left--;
  }
}
// what a player pays or receives in a region: the world price plus shipping from the nearest producer
function localPrice(E, goodId, lat, lng) {
  const m = E.mk[goodId]; if (!m) return null;
  let d = 0;
  if (lat != null) {
    let best = Infinity;
    for (const r of REGIONS) if (r.tags.includes(m.tag)) best = Math.min(best, km(lat, lng, r.lat, r.lng));
    d = Number.isFinite(best) ? best : 3000;
  }
  const ship = Math.min(0.25, d / 1000 * 0.02);
  const mid = m.p * (1 + ship);
  return { ask: mid * (1 + m.spread / 2), bid: mid * (1 - m.spread / 2), mid, ship, world: m.p };
}
// the player's own trades change the stockpile, so big trades move the price
function trade(E, goodId, qty) { const m = E.mk[goodId]; if (m) m.inv = Math.max(m.base * 0.5, m.inv - qty); }

/* ---------- money ledger ---------- */
// every engine flow is a transfer between named accounts; money only enters or leaves through
// 'faucet' and 'sink' categories, so the books can be checked exactly.
const SINKS = { tax: 1, fees: 1, upkeep: 1 }, FAUCETS = { start: 1, quest: 1 };
function pay(E, from, to, amount, cat) {
  if (!(amount > 0)) return 0;
  E.acct[from] = (E.acct[from] || 0) - amount;
  E.acct[to] = (E.acct[to] || 0) + amount;
  const L = E.ledger;
  L.flows[cat] = (L.flows[cat] || 0) + (from === 'player' ? -amount : to === 'player' ? amount : 0);
  return amount;
}
function audit(E) {
  // sinks are accounts too (government, fees), so the total across every account never changes
  const total = Object.values(E.acct).reduce((a, b) => a + b, 0);
  return { total, drift: Math.abs(total - E.ledger.total0) };
}

/* ---------- 4. COMPANIES ---------- */
// [ticker, name, sector, region, revenue $M per game day, starting price, shares M]
const COMPANY_ROWS = [
  ['DEAR','Dearborn Commerce Group','retail','det',4.2,820,0.6], ['AMEX','American Excavations','mining','den',3.1,210,1.8],
  ['AERO','AERION Automotives','vehicles','det',9.5,599,1.4], ['INLD','Inland Rail & Freight','transport','chi',2.6,76.28,3.6],
  ['VANG','Vanguard Logistics','transport','atl',3.4,342.5,1.0], ['GRTL','Great Lakes Refining','energy','chi',11.0,184.5,4.0],
  ['LKFT','Lakefront Capital REIT','realestate','chi',1.1,149.5,2.4], ['AURA','AURA Energy','utilities','hou',3.8,697.5,0.9],
  ['CORV','Corvus Computing','services','sf',2.4,118.4,5.5], ['PRIR','Prairie Roasting Co.','foodproc','kc',1.0,413.23,0.42],
  ['GULF','Gulfstar Petroleum','energy','hou',14.5,96.4,10.0], ['NSEA','North Sea Offshore','energy','abz',6.2,58.1,6.5],
  ['HRVS','Heartland Harvest','agri','ia',3.6,72.9,3.1], ['CRGL','Crescent Grain & Oilseed','foodproc','msp',8.4,88.2,5.2],
  ['IRON','Ironridge Steel','metals','pit',5.1,44.6,7.0], ['ALUM','Alcora Aluminium','metals','sea',3.3,61.3,3.4],
  ['PLST','Polymerica Chemicals','chemicals','hou',4.8,121.7,2.6], ['THRD','Threadline Apparel','textiles','mil',1.9,33.4,4.0],
  ['VOLT','Voltwave Electronics','electronics','szx',7.6,212.5,3.1], ['CHIP','Chipwell Semiconductors','electronics','sf',4.4,388.0,1.5],
  ['MRKT','MarketSquare Grocers','retail','atl',6.9,57.8,8.2], ['HOMS','Homestead Builders','construction','dal',3.0,49.2,4.4],
  ['BNKA','Atlas National Bank','finance','nyc',4.1,63.5,9.0], ['MERC','Mercator Wholesale','wholesale','rot',7.4,82.0,4.6],
  ['CARE','Carewell Health','healthcare','bhm',5.2,140.3,2.6], ['STAY','Staybright Hotels','hospitality','mia',1.7,66.7,2.4],
  ['FORK','Forkful Restaurants','hospitality','chi',1.3,94.1,1.3], ['LRNX','Learnix Education','services','bos',0.9,41.6,2.0],
  ['CARG','Cargoline Shipping','transport','sin',3.9,27.9,12.0], ['MINR','Minera Andina','mining','san',4.6,39.2,9.5]
];
function sectorIndex(E, sectorId, which) {
  // which: 'out' price index of the sector's goods; services follow household spending and inflation
  const sec = SECTORS.find(s => s.id === sectorId);
  if (!sec) return 1;
  if (sec.kind === 'service') return E.cpi * (E.incomeIdx || 1);
  let n = 0, s = 0;
  for (const m of Object.values(E.mk)) if (m.sector === sectorId || SECTOR_PARENT[m.sector] === sectorId) { s += m.p / m.ref; n++; }
  return (n ? s / n : 1) * (E.trendIdx || 1);
}
function makeCompany(E, row) {
  const [ticker, name, sector, region, revM, price, sharesM] = row;
  const sec = SECTORS.find(s => s.id === sector) || SECTORS[0];
  const rev0 = revM * 1e6, debt = rev0 * 10, daysYr = DAYS_PER_WEEK * WEEKS_PER_YEAR;
  const annualProfit = Math.max(rev0 * 0.2, (rev0 * sec.margin * daysYr - debt * E.rate) * 0.8);
  // share count chosen so today's price is fair value: price = EPS × P/E (sharesM in the table is only a fallback)
  const shares = annualProfit * sec.pe * (1.06 / (1 + E.rate)) / price || sharesM * 1e6;
  return { ticker, name, sector, region, rev0, shares, price, prevClose: price, change: 0,
    margin: sec.margin, pe: sec.pe, vol: sec.vol, mood: 1, cash: rev0 * 20, debt,
    weekRev: 0, weekProfit: 0, epsTTM: annualProfit / shares, books: [], hist: [], divYield: 0, halted: false };
}
// one game hour for one company: revenue and costs move with the sector's prices
function stepCompany(E, c) {
  const f = 1 / HOURS_PER_DAY;
  const outIdx = sectorIndex(E, c.sector, 'out');
  // costs follow the economy's general price level; a sector whose goods rise faster earns more
  const rev = c.rev0 * outIdx * f;
  const cost = c.rev0 * (1 - c.margin) * (0.6 * E.cpi + 0.4 * outIdx) * f;
  const interest = c.debt * E.rate / (WEEKS_PER_YEAR * DAYS_PER_WEEK * HOURS_PER_DAY);
  const pre = rev - cost - interest;
  const profit = pre > 0 ? pre * 0.8 : pre;
  c.weekRev += rev; c.weekProfit += profit; c.cash += profit;
  // price: fair value from earnings, times a mood that drifts and fades
  c.mood = clamp(c.mood + (1 - c.mood) * 0.02 + gauss(E) * c.vol * 0.012, 0.75, 1.3);
  const eps = c.epsTTM;
  const fair = Math.max(0.5, eps) * c.pe * (1.06 / (1 + E.rate)) * c.mood;
  let p = c.price + (fair - c.price) * 0.01 + c.price * gauss(E) * c.vol * 0.004;
  // daily limit: a stock can't move more than 10% from yesterday's close
  const lo = c.prevClose * 0.9, hi = c.prevClose * 1.1;
  c.halted = p <= lo || p >= hi;
  c.price = Math.max(0.05, clamp(p, lo, hi));
  c.change = +((c.price / c.prevClose - 1) * 100).toFixed(2);
}
function closeWeek(E, c) {
  // a "quarter": publish earnings, pay a dividend from profit, keep 4 quarters of history
  const eps = c.weekProfit / c.shares;
  c.books.unshift({ week: E.week, revenue: c.weekRev, profit: c.weekProfit, eps });
  if (c.books.length > 8) c.books.pop();
  const last4 = c.books.slice(0, 4);
  // annual EPS = 4 quarters; the first weeks extrapolate
  const reported = last4.reduce((a, b) => a + b.eps, 0) * (WEEKS_PER_YEAR / last4.length);
  c.epsTTM = last4.length >= WEEKS_PER_YEAR ? reported : (c.epsTTM * (WEEKS_PER_YEAR - last4.length) + reported * last4.length) / WEEKS_PER_YEAR;
  const div = Math.max(0, c.weekProfit * 0.35);
  c.divPerShare = div / c.shares; c.cash -= div;
  c.divYield = c.price > 0 ? c.divPerShare * WEEKS_PER_YEAR / c.price : 0;
  c.weekRev = 0; c.weekProfit = 0;
  return c.divPerShare;
}

/* ---------- 5. OPTIONS (Black–Scholes, cash settled, contracts of 100 shares) ---------- */
function bs(S, K, Tyr, sigma, r, type) {
  if (Tyr <= 0) return Math.max(0, type === 'call' ? S - K : K - S);
  const v = sigma * Math.sqrt(Tyr), d1 = (Math.log(S / K) + (r + sigma * sigma / 2) * Tyr) / v, d2 = d1 - v;
  return type === 'call' ? S * normCdf(d1) - K * Math.exp(-r * Tyr) * normCdf(d2) : K * Math.exp(-r * Tyr) * normCdf(-d2) - S * normCdf(-d1);
}
function hoursLeft(E, expDay) { return (expDay - E.day) * HOURS_PER_DAY - E.hour; }
function optionQuote(E, under, K, expDay, type) {
  const c = under === 'PCX' ? E.index : E.co.find(x => x.ticker === under); if (!c) return null;
  const S = c.price, sigma = c.vol || 0.22, T = Math.max(0, hoursLeft(E, expDay)) / (HOURS_PER_DAY * DAYS_PER_WEEK * WEEKS_PER_YEAR);
  const fair = bs(S, K, T, sigma, E.rate, type);
  const half = Math.max(0.01, fair * 0.03);
  return { fair, ask: fair + half, bid: Math.max(0, fair - half), spot: S, T };
}
function optionChain(E, under) {
  const c = under === 'PCX' ? E.index : E.co.find(x => x.ticker === under); if (!c) return [];
  const step = c.price >= 200 ? 10 : c.price >= 50 ? 5 : c.price >= 10 ? 1 : 0.5;
  const atm = Math.round(c.price / step) * step;
  const weekEnd = (E.week + 1) * DAYS_PER_WEEK, monthEnd = (Math.floor(E.week / 4) + 1) * 4 * DAYS_PER_WEEK;
  const exps = [...new Set([weekEnd, monthEnd])];
  const rows = [];
  for (const exp of exps) for (let i = -3; i <= 3; i++) {
    const K = +(atm + i * step).toFixed(2); if (K <= 0) continue;
    rows.push({ exp, K, call: optionQuote(E, under, K, exp, 'call'), put: optionQuote(E, under, K, exp, 'put') });
  }
  return rows;
}

/* ---------- 9. BUSINESSES ON THE MAP ---------- */
// A real building's business, worked out from its type and name. Revenue comes from the sector's
// regional totals, so owning one gives a slice of that industry's real profit.
const NAME_HINTS = [
  [/grocer|market|piggly|kroger|walmart|aldi|publix|food|super/i, 'retail', 'Grocery store'],
  [/hotel|inn|suites|motel/i, 'hospitality', 'Hotel'], [/restaurant|grill|pizza|cafe|coffee|diner|kitchen|bar\b/i, 'hospitality', 'Restaurant'],
  [/bank|financial|capital|trust/i, 'finance', 'Bank branch'], [/hospital|clinic|medical|health/i, 'healthcare', 'Clinic'],
  [/school|college|university|academy/i, 'services', 'School'], [/cargill|mill|plant|processing|elevator/i, 'foodproc', 'Processing plant'],
  [/refin|petro|oil|gas/i, 'energy', 'Fuel depot'], [/steel|metal|foundry/i, 'metals', 'Metal works'],
  [/warehouse|logistic|distribution|freight/i, 'transport', 'Warehouse'], [/store|shop|mall|outlet|pharmacy|dollar/i, 'retail', 'Store']
];
const TYPE_HINTS = {
  Tower: ['services', 'Offices'], Commercial: ['retail', 'Shops'], Office: ['services', 'Offices'], Retail: ['retail', 'Store'],
  Industrial: ['manufacturing', 'Factory'], Warehouse: ['transport', 'Warehouse'], Residential: ['realestate', 'Apartments'],
  House: ['realestate', 'Home'], Government: ['services', 'Public offices'], Hotel: ['hospitality', 'Hotel'], Church: ['services', 'Place of worship']
};
function businessFor(E, b) {
  if (!b) return null;
  let sector = null, label = null;
  for (const [re, s, l] of NAME_HINTS) if (re.test(b.name || '')) { sector = s; label = l; break; }
  if (!sector) { const t = TYPE_HINTS[b.type] || TYPE_HINTS[String(b.type || '').split(' ')[0]] || ['realestate', 'Tenants']; sector = t[0]; label = t[1]; }
  const sec = SECTORS.find(s => s.id === sector) || SECTORS[14];
  const area = Math.max(80, (b.footprint || b.area || 400) * Math.max(1, b.floors || 1));
  const rg = nearestRegion(b.lat || 41.88, b.lng || -87.63).region;
  const regionIdx = Math.sqrt(rg.inc / US_INCOME);
  const revDay = area * 9 * regionIdx * sectorIndex(E, sector, 'out');        // about $9 of sales per m² per game day
  const profitDay = revDay * sec.margin * (0.6 + 0.4 * sectorIndex(E, sector, 'out') / Math.max(0.5, E.cpi));
  return { sector, sectorName: sec.name, label, revDay, profitDay, staff: Math.max(1, Math.round(area / 90)) };
}

/* ---------- region economy: households, wages, power ---------- */
function regionStats(E, lat, lng) {
  const { region } = nearestRegion(lat, lng);
  const incIdx = region.inc / US_INCOME;
  const wageDay = 160 * Math.pow(incIdx, 0.85) * E.cpi;            // a worker's pay per game day
  const power = 0.12 * Math.pow(incIdx, 0.3) * sectorIndex(E, 'energy', 'out'); // $ per kWh
  const jobs = {};
  for (const s of SECTORS) jobs[s.id] = 0;
  // employment mix from the region's producer tags on top of a service-heavy baseline
  const base = { retail: 11, hospitality: 9, healthcare: 13, services: 16, realestate: 3, finance: 5, transport: 5, construction: 6, wholesale: 4, utilities: 1 };
  const tagJobs = { farm: ['agri', 8], oil: ['energy', 7], mine: ['mining', 7], steel: ['metals', 8], chem: ['chemicals', 6], factory: ['manufacturing', 10], textile: ['textiles', 9], tech: ['electronics', 6], auto: ['vehicles', 7], port: ['transport', 4], finance: ['finance', 5], agri: ['agri', 12] };
  for (const [k, v] of Object.entries(base)) jobs[k] += v;
  for (const t of region.tags) if (tagJobs[t]) jobs[tagJobs[t][0]] += tagJobs[t][1];
  const tot = Object.values(jobs).reduce((a, b) => a + b, 0);
  const labour = region.pop * 1e6 * 0.48;
  for (const k in jobs) jobs[k] = Math.round(labour * jobs[k] / tot);
  return { region, incIdx, wageDay, power, jobs, spendDay: region.pop * 1e6 * region.inc * 1000 / 365 * 0.8, cpi: E.cpi };
}
// how many customers buy from a player's shop or cart this hour, given its price
function customers(E, { lat, lng, traffic = 1.5, price, refPrice }) {
  const { region } = nearestRegion(lat, lng);
  const incIdx = Math.sqrt(region.inc / US_INCOME);
  const rel = Math.max(0.05, price / Math.max(0.01, refPrice));
  const conversion = clamp(Math.pow(rel, -1.6), 0, 2.2);      // cheaper sells more, expensive sells less
  return traffic * incIdx * conversion;
}

/* ---------- the economy state ---------- */
function fresh(seed) {
  return { v: 1, seed: seed | 0 || 20261218, day: 0, hour: 0, week: 0, mk: {}, co: [], index: null,
    acct: { player: 0, npc: 0, households: 0, bank: 0, government: 0 }, // NPC accounts may go negative: they stand for the whole outside world
    ledger: { total0: 0, flows: {}, weekFlows: [], checks: [] },
    cpi: 1, cpiHist: [], inflation: 0.02, rate: 0.04, incomeIdx: 1,
    loans: [], options: [], playerCo: {}, unlocks: {}, packs: [], log: [] };
}
// catalogue: add the new goods and recipes once (ids are permanent). Safe to call repeatedly.
function addCatalog(goods, recipes) {
  for (const g of NEW_GOODS) if (!goods.some(x => x.id === g.id)) goods.push(g);
  for (const [machine, list] of Object.entries(NEW_RECIPES)) {
    if (machine === 'oil_generator' || machine === 'solar_array') { recipes[machine] = list; continue; } // power now sells to the grid
    const cur = recipes[machine] || (recipes[machine] = []);
    for (const r of list) if (!cur.some(x => x.id === r.id)) cur.push(r);
  }
}
function init(E, ctx) {
  // ctx: { goods, recipes, companies (old saves), playerMoney }
  E = E && E.v ? E : fresh(ctx.seed);
  addCatalog(ctx.goods, ctx.recipes);
  for (const g of ctx.goods) marketFor(E, g);
  if (!E.co.length) {
    for (const row of COMPANY_ROWS) {
      const c = makeCompany(E, row);
      const old = (ctx.companies || []).find(x => x.ticker === c.ticker);
      if (old) { c.price = c.prevClose = old.price; }
      E.co.push(c);
    }
  }
  if (!E.index) E.index = { ticker: 'PCX', name: 'Capital 30 Index', price: 1000, prevClose: 1000, change: 0, vol: 0.16, base: null };
  if (!E.ledger.total0) { E.acct.player = ctx.playerMoney || 0; E.ledger.total0 = Object.values(E.acct).reduce((a, b) => a + b, 0); }
  return E;
}
function registerPack(E, pack) {
  // a content pack: add catalogue rows, then optionally hand a good's supply over to detailed producers
  if (E.packs.includes(pack.id)) return;
  E.packs.push(pack.id);
  for (const h of pack.handover || []) { const m = E.mk[h.good]; if (m) m.handover = { share: h.share || 1, hours: (h.days || 10) * HOURS_PER_DAY, left: (h.days || 10) * HOURS_PER_DAY }; }
}

// one game hour of the whole world
function hour(E, ctx) {
  for (const m of Object.values(E.mk)) stepMarket(E, m);
  for (const c of E.co) stepCompany(E, c);
  stepIndex(E);
  E.hour++;
  if (E.hour >= HOURS_PER_DAY) { E.hour = 0; endDay(E, ctx); }
}
function stepIndex(E) {
  const cap = E.co.reduce((a, c) => a + c.price * c.shares, 0);
  if (!E.index.base) E.index.base = cap / 1000;
  const prev = E.index.price;
  E.index.price = cap / E.index.base;
  E.index.change = +((E.index.price / E.index.prevClose - 1) * 100).toFixed(2);
  return prev;
}
function endDay(E, ctx) {
  E.day++;
  // consumer price index: households' basket of food, fuel and finished goods
  const basket = ['wheat', 'tomato', 'milk', 'beef', 'gasoline', 'diesel', 'packaged_food', 'clothing', 'smartphone', 'propane'];
  let s = 0, n = 0;
  for (const id of basket) { const m = E.mk[id]; if (m) { s += m.p / m.ref; n++; } }
  const goodsIdx = n ? s / n : 1;
  // services prices follow wages, which follow goods slowly: the CPI blends them
  const trend = 1 + 0.02 / (DAYS_PER_WEEK * WEEKS_PER_YEAR);
  E.trendIdx = (E.trendIdx || 1) * trend;
  for (const m of Object.values(E.mk)) { m.ref *= trend; m.p *= trend; }
  // the CPI follows the trend, plus how far the household basket sits above or below its reference prices
  E.cpi = E.trendIdx * (0.55 + 0.45 * goodsIdx);
  E.cpiHist.push(E.cpi); if (E.cpiHist.length > 60) E.cpiHist.shift();
  const yearAgo = E.cpiHist.length > 28 ? E.cpiHist[E.cpiHist.length - 29] : E.cpiHist[0];
  E.inflation = E.cpi / yearAgo - 1;
  // central bank: lean against inflation around a 2% target, within 0–12%
  E.rate = clamp(0.03 + 1.5 * (E.inflation - 0.02), 0, 0.12);
  for (const m of Object.values(E.mk)) { m.hist.push(+m.p.toFixed(4)); if (m.hist.length > 60) m.hist.shift(); m.dayOpen = m.p; }
  for (const c of E.co) { c.hist.push(+c.price.toFixed(2)); if (c.hist.length > 60) c.hist.shift(); c.prevClose = c.price; c.change = 0; c.halted = false; }
  E.index.prevClose = E.index.price; E.index.change = 0;
  if (E.day % DAYS_PER_WEEK === 0) { E.week++; for (const c of E.co) closeWeek(E, c); if (ctx && ctx.onWeek) ctx.onWeek(E); }
  if (ctx && ctx.onDay) ctx.onDay(E);
}

/* ---------- loans ---------- */
function loanLimit(E, netWorth) { return E.unlocks.loans ? Math.max(0, Math.round(netWorth * 0.5 / 1000) * 1000) : 0; }
function loanRate(E) { return E.rate + 0.04; }
function accrueLoans(E) {
  // interest per game hour, on a yearly rate (a game year is 4 game weeks)
  let owed = 0;
  for (const l of E.loans) { const i = l.balance * loanRate(E) / (WEEKS_PER_YEAR * DAYS_PER_WEEK * HOURS_PER_DAY); l.balance += i; l.interestPaid = (l.interestPaid || 0) + i; owed += i; }
  return owed;
}

root.ECON = {
  HOURS_PER_DAY, DAYS_PER_WEEK, WEEKS_PER_YEAR, P, SECTORS, REGIONS, NEW_GOODS, NEW_RECIPES, SPEND,
  fresh, addCatalog, init, hour, registerPack, localPrice, trade, pay, audit, nearestRegion, regionStats, customers,
  sectorIndex, businessFor, optionChain, optionQuote, bs, loanLimit, loanRate, accrueLoans, closeWeek, km, hoursLeft
};
})(typeof window !== 'undefined' ? window : globalThis);
