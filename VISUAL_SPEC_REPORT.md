# VISUAL_SPEC_REPORT — Capital Rift (play.capitalrift.com)

Captured 2026-12-15, 14:50–15:20 CT, in the logged-in Chrome tab (viewport 1126×797 CSS px, game FPS counter 20–120). Graphics preset was **Ultra** (browser reported "Apple M1 Pro: High default"), Lighting = Full, FOV = 40°, colour style = Natural, tone curve = Filmic. Everything below was observed in the normal game UI. No DevTools, network or source inspection was used. One exception to plain mouse input: my browser tools cannot send a right-button drag, so the **orbit/tilt** (right-drag) was produced by sending the same right-button pointer events to the game canvas. Player name labels were switched off (Layers → tag icon) before street shots, and no player handles appear in this report.

Hex colours were sampled from the JPEG screenshots after the game's lighting and tone-mapping. Treat them as close starting values, not source-texture values.

Map data credits shown in-game: **Protomaps · © OpenStreetMap contributors · Terrain Tiles (Mapzen, USGS and others)**. The world is generated from OSM (roads, building footprints, landuse, water) plus Mapzen/USGS elevation tiles.

---

## 1. Zoom levels and LOD switches

The game has no numeric zoom readout. One "notch" = one mouse-wheel tick. Counts below are notches **out** from the closest zoom at the CBOT building, Chicago (files A03 → A30). Zoom is anchored on the cursor position, not on the screen centre.

| Stage | Notches out (approx.) | What renders | Files |
|---|---|---|---|
| **S0 Far space** | 24+ (minimum zoom) | Small globe in a dark starfield (`#060815`), Milky Way haze top-left, soft blue atmospheric glow rim, continent labels. | A03 |
| **S1 Globe** | ~21 | Full globe filling about ⅔ of the screen. Ocean `~#1f9aaa`. Stylised swirl cyclone clouds (white, soft-edged, painterly), country labels in cream with a dark outline, glowing orange road network on land, dark border lines. | A01, A02, A04 |
| **S2 Curving continental** | ~19 | The globe edge is still visible but the camera is close enough that the map starts flattening. The cloud layer is still present but fading. Biome colours readable. | A05, A05b |
| **S3 Flat continental / regional** | 17–13 | Fully flat projection, clouds gone. Large biome patches (light olive farmland, dark-green forest, khaki arid). State borders = dashed dark lines. Interstate shields (blue/red) and US-route ovals. Cities = beige halos. | A06–A08 |
| **S4 Regional / county** | 11–9 | County dashed borders and labels, town labels with dot markers, forest preserves dark green, urban halo beige (`~#dabe96`) vs farmland olive (`~#b99f46`). | A09, A10 |
| **S5 City Map (flat 2D)** | 7–3 | Protomaps-style vector map. Beige land, cream minor streets, yellow arterials, orange expressways (`~#f1bb41`) with route shields, teal water (`~#0c8fa3`), olive parks. Street labels in grey with halo. Your business icons (food carts, shop) appear, with blue count badges when clustered (e.g. "2", "9", "11"). Building footprints appear only as a faint lot tint at about 4–5 out. | A11–A15 |
| **S6 Ghost footprints** | 2 | **Dithered/halftone building footprints** with a fake drop-shadow. This is a cross-fade layer between the 2D map and 3D. Same treatment for tanks (dithered circles) at Whiting. | A16, B04, B18, C14 |
| **S7 3D switch** | 1 | Ground becomes 3D turf, roads become 3D asphalt with markings, and buildings are extruded. Default pitch is near top-down with perspective (building sides visible toward screen edges). | A17, A18 |
| **S7a Placeholder → detailed** | same stage, over time | Buildings first appear as **plain untextured extrusions on flat beige ground** (C02, L01). They are then upgraded tile-by-tile to detailed models (windows, parapets, HVAC, trees, sidewalks). A **"Building area NN%"** toast tracks progress, then "Finishing", then "Area ready 100%". C03 shows half the screen upgraded and half not. Rural/terrain areas show **"Loading area"** and **blue-grey rectangular tiles** for chunks still loading (D04). A translucent lilac/grey rectangle marks the area being built (C13, D01). | C02, C03, C04→C05, L01, D04 |
| **S8 Oblique street** | 1 → closer | Orbit (right-drag) tilts the camera. Maximum tilt is limited to roughly 35–45° from vertical at close zoom, so true horizon street-level views are not possible. Horizontal drag rotates freely. | A21–A29 |
| **S9 Closest** | 0 | The camera can go almost to rooftop level. On tall buildings you end up looking straight at the roof (CBOT roof with the Ceres statue block). | A19, A20, A30 |

**Terrain relief** exists only in 3D (S7+). At regional zoom it shows as a hillshade baked into the flat map, and only after the tile loads (D02 → D03). Mountains (Aspen) and desert hills (Scottsdale) displace the ground mesh in 3D (D06–D08, D14).

**Near vs distant LOD in 3D:** near buildings get procedural window grids and roof detail. Distant ones stay as flat-coloured boxes (A22: window grid only on the closest towers). Beyond the loaded area, the flat map tile is visible at the horizon (D14 top edge). Tile boundaries show as **stair-stepped edges** in ground colour (C16, C17, B19).

**Other zoom behaviour**
- Search jumps the camera instantly. There is no fly-to animation.
- Food-cart and business icons are 3D-ish sprites in S5–S7 and disappear at close zoom, where the actual cart model is shown.
- Water: flat teal in 2D. In S6 it gets a zig-zag wave pattern (B04, B18). In 3D it gets a depth gradient, caustic-like lines (B07) and shore foam (D21–D23). The Chicago River renders pale green-grey in 3D (L02, L05) and bright teal in 2D.

---

## 2. Buildings and residential architecture

**Style:** clean low-poly with soft global illumination, ambient occlusion, sun shadows and a warm, slightly desaturated palette ("toy diorama"). Walls carry subtle procedural textures (brick courses, lap siding, stone blocks). Roofs are mostly flat colour.

**Residential roof types seen (Oak Park, C05–C10):**
- **Front-gable bungalows and cottages.** Steep 40–45° pitch, brown standing-seam or grey shingle roofs, small brick chimney, 1–2 white dormer/vent boxes, cream or white lap siding, sometimes a small front porch/stoop.
- **Cross-gable and side-gable two-storey houses**, sometimes red clapboard (C08).
- **Hip roofs** on squarer houses.
- **Gambrel-like and multi-ridge roofs** on larger houses (C09).
- **Flat-roof walk-up apartments (3–4 storey):** red brick or cream stone. Cream parapet cap, rows of rooftop HVAC boxes and vents, regular punched windows. Some have arched ground-floor windows and string courses (C06).
- **Solar panels** as dark blue grids on some pitched roofs (C07, C10).

**Residential palette (sampled):** brick red wall `#9d3f1f`, cream stone wall `#d2b68b`, brown roof `#573014`, flat dark roof `#554538`, lot grass `#9faa41`, alley dirt `#9a7146`.

**Lots:** each house sits on a beige/concrete driveway pad. Grass lots have a subtle brick-pattern noise texture. Chain-link and brown wood fences, small flowers and shrubs, and parkway trees between sidewalk and street. Alleys are brown dirt lanes behind houses.

**Downtown (A21–A25, L01–L06):** extruded OSM footprints with setbacks. Facade materials picked from a small set: blue/grey glass curtain wall with a grid, black glass (Willis), tan punched-window stone, red brick, orange brick slab, white/grey concrete. Rooftops are flat, dark brown-grey, with parapet edges, HVAC units and mechanical penthouses.

**Bespoke landmarks:** **Marina City** has custom "corncob" towers with scalloped petal balconies and a spiral parking base (L04–L06). **Willis Tower** is a stepped black bundled-tube with twin antennas (L02, L03). Trump Tower appears as a teal glass tapered tower (L05). Other towers looked like generic extrusions with material assignment. **I did not capture CBOT, Hancock (875 N Michigan), Aon, Two Prudential or Merchandise Mart individually.**

**Building interiors:** clicking a building opens a **Deed** card and a cut-away interior (walls transparent green, floor plan rooms, "$" spots for placeable items, floor up/down controls). See B10 and B16.

---

## 3. Roads, sidewalks, trees and ground palettes

**Road surfaces (A27–A30, R10–R15):**
- Asphalt is dark warm brown-grey (`~#55402d` in shade) with a faint noise texture. There are no potholes or patches.
- **Double yellow centreline** (`~#d5a93b`): two thin parallel lines with about one line-width gap.
- **White dashed lane lines** (`~#e9d6bd`): short dashes, roughly 1:3 dash-to-gap.
- Solid white edge lines; white stop bar across the approach lanes.
- **Turn arrows:** straight, and straight+right combo, painted in lanes before the stop bar.
- **Zebra crosswalks:** broad white bars parallel to traffic, about 7–8 bars per half-road. On boulevards every leg gets one.
- **Traffic signals:** black mast-arm poles with 2–3 signal heads hanging over the lanes, plus side-pole signals. Red/amber/green lamps are emissive.
- Streetlights: thin grey poles. There are also utility poles with overhead wires on rural roads (C18).
- **Boulevards** (Ida B. Wells Dr) have planted medians with grass and trees, and multiple lanes each way (R10, R11).
- **Expressways** (I-290 Eisenhower): elevated decks with **concrete jersey-barrier parapets**, 3–4 lanes each way, white dashed lanes, yellow left-edge line, merge ramps, chain-link fence along the cut (R14, R15).
- Rail: brown ballast beds with double rails, train-shed platforms at stations (R13), rail sidings at industrial pads (B19).
- Rural roads: narrow cream asphalt with rows of trees on both sides (C15–C18). Dirt paths are red-brown.

**Sidewalks:** light concrete (`~#bfa279` in shade) with curb edge. Some have orange **running-bond brick paver bands** (R03, R02). Street furniture: red fire hydrants, blue double parking meters (R03), benches and planters in plazas.

**Trees (low-poly, faceted):**
- **Conifers:** 3–5 stacked faceted cone tiers, olive-green, with a subtle leaf-noise texture. Seen max-zoom in R01.
- **Deciduous:** 2–4 clustered faceted blobs on a red-brown trunk that forks into 2–3 limbs (B09, C07).
- Small round shrubs and dark shrub clumps scattered in fields and desert.
- Density: street-tree rows every ~10–15 m on boulevards; dense forest belts at Whiting; sparse clumps in farmland and desert.

**Ground / biome palettes (3D):**
- Grass turf `#9faa41` – `#bebb52` (Midwest), with a fine checker/noise variation.
- Farmland is **not** modelled as crop rows. It is uniform olive turf with subtle checker shading and shrub clumps (C16, C17). Fields are distinguished only on the 2D map.
- Industrial dirt pads are noisy tan (`#b89670`).
- Desert ground is mustard-khaki (`#bfa548`), with pale caliche patches `#c9a983`, rust/pink rock bands and sparse scrub (D13, D14).
- Mountains: tan-brown rock slopes `~#9d8b53` grading into green where vegetated, with deep shadowed ravines (D06–D08).
- Beach sand `#c3b492`. Ocean deep `#026e91` → shallow `#2392a3` with white surf streaks parallel to shore (D21).

**Land parcels:** in 3D, parcel boundaries are thin pale yellow-green lines draped over terrain (B06, D08, D14). Sea plots are thin white/pale-blue lines on water (D22, D23). Hovering a parcel fills it with a pale highlight (B11). Parcels look like OSM-derived plots in towns and a coarse grid in open land. Downtown, parcels in parks and roads were not clickable.

---

## 4. Vehicles, pedestrians and intersection behaviour (1×)

**Vehicle models seen (P01–P05, A25–A29):**
- **Beetle-type coupés** in yellow, blue-grey and green, rounded low-poly.
- **Sedans and compacts** in red, pink, white and green.
- **Wood-panel station wagon.**
- **Boxy SUV** in orange/black, sometimes with a roof cargo box or surfboard.
- **Pickup truck** with an open bed.
- **Delivery / VW-style vans**, cream with a magenta or orange lower body.
- **Yellow taxis.**
- **Vintage green roadster / convertibles.**

I did **not** see buses, box trucks, semi or tanker trucks, or emergency vehicles during the capture.

Cars have emissive red tail/brake lights and spawn small grey **icosahedron exhaust puffs** when pulling away (P02, P03).

**Behaviour:** cars queue at red signals in lane and proceed on green. They turn through intersections with smooth arcs, keep about one car-length spacing, and density is moderate on Ida B. Wells and heavy on the expressway (R14, R15). Traffic is purely visual and client-side (Settings tooltip: "Purely visual and simulated on your PC"). Density options: Off / Light / Normal / Busy / Max.

**Pedestrians (P06, P07):** simple **capsule/pill bodies** with a sphere head (skin tones), a coloured top (grey, red, blue, yellow) and dark legs. They are roughly ⅓ of a car length tall at max zoom and cast long soft sun shadows. They walk along sidewalks at normal walking pace and gather at food carts, where **customer speech bubbles** appear ("One pizza, please.", "That was excellent.", "I will be back tomorrow."). Green **"+$10.35"** sale popups float up on each sale. Crowd density options: Off / Light / Normal / Busy / Max. Per the settings, this is purely visual and does not affect foot-traffic sales, which are calculated on the server.

**Video 3** (vid_03, 19 s, ~1.2 s per frame) shows queueing, turning and cart customers. Frame timing is time-lapse, so the exact animation speed cannot be measured from it.

---

## 5. BP Whiting Refinery and the Oil & Gas economy

### What the world shows at Whiting (B01–B19)
- The real refinery's process units are **not modelled**. There are no distillation columns, FCCU, cokers, flares, cooling towers, pipe racks or marine docks as distinct assets.
- The site renders as **green turf with beige "industrial pad" dirt areas**, rail sidings, generic brick and warehouse buildings, and tree belts.
- **Storage tanks** do exist as OSM-footprint cylinders: cream/off-white (`~#c29d71` in shade) with vertical facets and slight dome caps, on circular dirt berms. Some are rust-red. One large floating-roof tank sits on a dark square base. They appear as dithered circles at S6.
- **Clicking a tank opens a normal building Deed.** One cluster tank = "Shops / Shop block", appraised $401,900, 2 floors, 215 m² footprint, 348 m² lot, 1.2× foot traffic, NPC landlord (B10). The big tank = "House", $429,250, 1 floor, 335 m² footprint, 1,779 m² lot, 1.3× foot traffic, NPC landlord (B16). So tanks are generic buildable buildings with an interior cut-away, not refinery objects.
- **Land parcel card** (B12): "Unclaimed ground — City edge", 5,782 m², ×0.8 foot traffic, **$14,425 (≈$2.49/m²)**. Chips: wind turbine **$1.97/min**, solar **$2.18/min**, geothermal "Cold ground". Wind tooltip: wind here 39 %, best anywhere 42 %, one turbine 284 kW, generators paid $0.014/kWh (B13).
- The lake has caustic-line water, a beach strip, and houses along 121st St.

### Area survey (E01–E03)
Deposits are hidden until survey towers or tripods find them. The list includes Concrete (everywhere, no survey needed), Iron, Copper, Quartz, Lithium, Marble, Gold, Zinc, Xenotime, Silver, Kimberlite, Uranium, **Sea oil fields** and **Land oil fields** ("Rare. Survey towers find these."). None were found on this account at Whiting. In survey mode the world is desaturated ("ghosted").

### Exchange (M) — oil, gas and petrochemical items

**Hover-card prices (14:55 CT):**
- Crude Oil (Material): 4.0 M traded/24 h, buy $28.72, sell $18.03.
- Diesel (Material): 214.6 M traded/24 h, buy $22.50, sell $16.09.
- Oil Refinery (Furniture/placeable): buy **$28,447.18**, sell $6,000.47, spread 130 %. Order book asks $28,447–$28,774, bids $6,000.46–$6,000.47 (E06–E08).
- Oil pump jack (Furniture): buy $39,000, sell $1,000.02.
- Oil generator (Furniture): buy $799,998.79, sell $111.00.

**Live ticker prices (snapshot ~14:50 CT; buy side):**

| Group | Item | Price |
|---|---|---|
| Fluids / fuels | CRUDE_OIL | $28.64 |
|  | NAPHTHA | $40.00 |
|  | DIESEL | $22.43 |
|  | GASOLINE | $24.47 |
|  | JET_FUEL | $17.78 |
|  | PROPANE | $2.34 |
|  | ASPHALT | $549.46 |
|  | FRYER_OIL | $2.71 |
|  | LINSEED_OIL | $7.52 |
|  | COAL | $0.33 |
| Petrochemicals | PLASTIC_PELLET | $32.21 |
|  | PLASTIC_SHEET | $188.64 |
|  | PLASTIC_PART | $98.72 |
|  | SULFURIC_ACID | $399.97 |
| Extraction | OIL_PUMP | $39,499.84 |
|  | DRILL_RIG | $399,999.66 |
|  | RIG_WELLHEAD | $746,000 |
|  | RIG_GAS_LIFT_COMPRESSOR | $1,270,000 |
|  | RIG_WATER_INJECTION_PUMP | $714,000 |
|  | RIG_TEST_SEPARATOR | $99,999.99 |
|  | RIG_LIFEBOAT_DAVIT | $1,999,999 |
|  | RISER_PIPE | $100,000 |
|  | BLOWOUT_PREVENTER | $24,000 |
|  | TOPSIDE_MODULE | $115,000 |
|  | MOORING_TENDON | $5,050 |
| Exploration | SURVEY_TRIPOD | $6,249.29 |
|  | SURVEY_TOWER | $39,999.75 |
|  | SURVEY_ARRAY | $89,999.86 |
|  | SURVEY_STATION | $1,200,629.46 |
|  | SEISMIC_STREAMER | $1,989.66 |
|  | SONAR_ARRAY | $19,746.38 |
|  | ECHO_SOUNDER | $148.40 |
| Processing | OIL_REFINERY | $28,447.18 |
|  | CHEMICAL_PLANT | $18,721.50 |
| Storage / transport | FUEL_TANK | $66,374.77 |
|  | FLUID_TANK | $10,000 |
|  | FLUID_TANK_SMALL | $105,975.51 |
|  | FLUID_TANK_LARGE | $449,999.86 |
|  | OIL_DRUM | $444.86 |
|  | DRUM_RACK | $24,999.78 |
|  | PIPE_RACK | $650 |
| Retail | FUEL_PUMP | $8,949.32 |
|  | GAS_CANOPY | $119,999.65 |
|  | GAS_KIOSK | $11,999.96 |
| Power | OIL_GENERATOR | $849,973.92 |
|  | COAL_GENERATOR | $984,999.85 |

**Item icons (E05, E13–E20)** are small isometric 3D renders with a black outline. Fuel tanks are white cylinders with yellow ladders and railings. Rig parts are yellow/blue steel frames. The pump jack is a classic nodding donkey. The refinery icon is a small column-and-tank complex.

**Recipes / inputs → outputs were not shown** anywhere I could reach without owning the machine. The item card shows price, history, order book and delivery only, and Option-click on the icon did not open a wiki page. The likely chain — survey → oil field → pump jack or offshore rig → **crude oil** → oil refinery → diesel/gasoline/jet fuel/naphtha/asphalt/propane → chemical plant → plastic pellet → sheet → part, with fuels feeding generators and gas stations — is **my inference from item names, not something the game displayed**.

---

## 6. Settings, layers and UI (for parity)

**Graphics:**
- Preset: Low / Medium / High / Ultra.
- GPU budget %, CPU budget, FOV slider (40° default).
- Lighting: Full / Classic.
- Sun shadows; shadow resolution 1024–8192; shadow cascades; moving shadows Off / Contact / Sun; crop shadows.
- Grass.
- Volumetric light (Low / Medium / High), god rays, bloom, ambient occlusion, water glint, anti-aliasing.
- Terrain relief.
- 3D cart minigames On / Flat.

**Lighting effects:**
- Global illumination Off–Ultra, described as "sky light from a height map around the camera".
- Bounce light; soft shadows Off–High ("contact-hardening").
- Reflections Off–High ("screen-space on water").
- Clouds Off / Low / High; temporal AA; sharpening.
- Tone curve Filmic / AgX / Neutral; eye adaptation.
- Colour style Natural / Vivid / Cinematic / Warm.

**World detail:**
- Pedestrian crowds and car traffic: Off / Light / Normal / Busy / Max.
- Ambient figures; chimney smoke; trees.
- World detail distance 0.5×–2.5×.

**Interface:**
- 11 UI themes: Default Clay, Aero Glass, Swiss Editorial, Terminal Desk, Nordic Porcelain, Tactical Cockpit, Neo-Ink, Obsidian Rail, Warm Linen, Compact Ribbon, Clarity Studio.
- Ownership overlay: Off / Soft tint / Flat color / Top wash.
- Worker speech bubbles; new-content markers; languages.

**Controls:**
- WASD / arrow keys pan; left-drag pan; **right-drag orbit**; wheel zoom; Middle or Option+Click opens the wiki.
- H hides the UI; P shows the performance overlay.
- Number keys: 1 inventory, 2 company, 3 assets, 4 workers. M market, F fast travel, G quest guide.

Each graphics setting has an in-game **comparison preview** showing all its options as captured thumbnails (S13–S19). These are very useful references for what each effect does visually.

**Layers drawer (UI01):**
- 15 **World** toggles shown as icons only: parcel, tag (owner/name labels — verified), pin, "A" labels, globe, people, walker, truck, buildings, crop/tree, funnel, split-panel, warning, tower, flag.
- 7 **Interface** toggles.
- Hide UI (H) and Reset.

The icons have no visible text tooltips, and I did not read their hidden labels from the page code. Only the **tag icon** was confirmed (it hides owner/business name plates). Toggling the first icon appeared to hide parcel outlines (UI02), but the change was subtle and not confirmed.

**Map views:**
- World, Region info, Logistics, Public Business, Area survey, Auctions, Insights.
- **Region info** recolours the world as a heat-map. Tabs: Traffic, Wealth, Players, Renters, Shipping, Buildings, Power, Wind, Sun, Heat. The Sun tab renders orange/white with a $3–$25+/min legend (UI03).
- **Auctions** shows a "yellow on a grey world" view with a card list (UI04).

**HUD palette:**
- Dark charcoal panels (`#1e1f22`-ish) with rounded 8–10 px corners.
- Cream/white text; money in green; quest highlights in yellow.
- Blue primary buttons (`~#5b8def`).
- Market ticker along the bottom: red = falling, green = rising.

---

## 7. Gaps and caveats
- **Videos.** The three .mp4 files are **built from the captured frames** (frame sequences with cross-fades), not real-time screen recordings. The browser could only record GIFs, and those were saved to your Downloads folder.
- **vid_01 GIF.** That recording drifted to rural Beecher, IL instead of Chicago, so the rural ladder C20–C27 came from it. The Chicago ladder (A01–A30) was captured separately.
- **Globe rotation.** It was only seen during camera moves. The idle globe did not auto-rotate, and cloud drift was not visible over ~6 s.
- **Coastline.** Searching "Santa Monica" resolved to a tropical island town outside the US. I used it for coast and water reference, but the exact place is unconfirmed.
- **Not captured:**
  - Hancock, Aon, Two Prudential, Merchandise Mart and CBOT exterior close-ups.
  - Gas stations, power plants, solar and wind sites, ports.
  - Buses, trucks and emergency vehicles.
  - Recipes for refinery and chemical items.
  - A downtown parcel buy panel (downtown park and road parcels were not clickable).
- **Nothing was bought, sold, bid on or changed** except toggling the owner-label layer off (it is still off — Layers shows "1" hidden) and opening panels.
