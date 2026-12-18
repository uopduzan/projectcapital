# CapitalRift research report

[V] = seen or tested. [NV] = not verified. Citations are screenshot file names in `screenshots/`.
Collected Dec 13 2026, one account, normal interface only.

## 1. Overview
Browser-based real-time economy sim on a 3D Earth using real map data (OpenStreetMap-based tiles, terrain tiles credited in the corner). Start: one Pizza Cart with stock, a bag, about $1,078 cash. [V] (01, 03, 04)
Loop: stock and staff a cart, earn from NPC customers, spend on workers/goods, claim quests, expand into land, buildings, production, logistics, companies. The expansion steps beyond the cart are [NV].

## 2. Onboarding and quests
- Cart stock at start: 54 each mozzarella, mushroom, pepperoni, pizza dough, tomato; 12 propane; bag holds a Requester Space and a Storage Crate. [V] (04)
- Hire costs exactly $1,000 flat. First hire: cash $1,077.60 -> $77.60, income $0 -> $43.59/min, then quest "Your first hire" paid $1,500 + 3 Loyalty. Three quests claimed together: +$2,000, +7 Loyalty. [V] (06, 15, 16)
- Quest tree: 174 quests, node graph, minimap, search, Next quest, Claim all; each quest has description, rewards, how-to, Lesson, Wiki, Comes-after. [V] (15, 16)
- Sign-up and tutorial flow: [NV].

## 3. World and map
- Globe auto-rotates; clouds animated; country labels and borders; orange road/admin networks glow over populated areas. [V] (01)
- Zoom ladder: globe -> country map -> city map with street names -> street-level 3D. [V] (01, 18, 17)
- Controls: left-drag pan, right-drag orbit, wheel zoom, Esc back, H hide UI, L layer grid, B bag, M market, P performance overlay, Ctrl grid snap, Ctrl+C/V copy container settings. [V] (24)
- Layers: 15 World + 8 Interface toggles; names not identified. [V] (07)
- Region info modes: Traffic, Wealth, Players, Renters, Shipping, Buildings, Power, Wind, Sun, Heat. Readout shows wealth, foot traffic, player activity, renters, electricity price per kWh. Sun mode shows what a solar array earns per minute. [V] (08)
- Area survey resources: Concrete, Iron Ore, Copper Ore, Quartz, Lithium Ore, Marble, Gold Ore, Coal, Bauxite, Zinc Ore, Xenotime, Silver Ore, Kimberlite, Uranium Ore, Sea oil fields, Land oil fields. A survey tripod on owned land sweeps outward. [V] (26, 28)
- Insights: unmet demand / shopper split / compare income; radius 150/300/600 m. [V] (27)
- Fast travel: owned beds, plots, carts free of charge (cart: 20 min cooldown); elsewhere $5/km, minimum $100. [V] (20)

## 4. Production and facilities
- Production panel: machines, mines, farms, wells, generators, shops, kitchens with rates per minute; 24h history sampled every 10 min while open. [V]
- Mines: stake a quarry on owned land, survey, then build well/extractor/rig. Shops: turn a room into a shop, list goods on shelves. [V]
- Building catalog, recipes, costs, build times, upkeep, demolition: [NV].
- Steel Mill is a tradable item (category Furniture) at about $70,000 ask. [V] (29)

## 5. Economy
- Income ticks about every 10 s; +$12.60 per step matched $43.59/min. [V]
- Holdings: net worth, income/min, workers cap 25,000, CSV export. [V] (05, 33)
- Company: $5,000 founding fee, max 10 started and 10 memberships. [V] (02)
- Classes: net-worth classes among about 22k ranked players; my account was in the lowest class; the class above needed about $552k. [V]
- Unexplained -$75.77 after a $0.32 order. [NV]
- Loans, taxes, wages, rent, insurance, P&L: [NV].

## 6. Markets
- Tabs: Market, Auctions, Unique Items, Shares, My Orders, History, Offers. [V] (10)
- Ask/bid shown as Buy/Sell per unit; spread = (ask - bid) / average of the two. Checked on four goods. [V] (11, 29)
- Order book (tomato): asks $0.02 (3.0k), $0.03 (870), $0.04 (17.2k), $0.05 (241.2k), $0.07 (117.9k); best bid $0.01 (22.9M). [V] (12)
- Create Buy Order with price/quantity presets and escrow; filled orders wait in My Orders. [V] (12)
- Instant buy of 16 tomato at $0.02 = $0.32; delivery arrived as a physical crate; loot free beside it, otherwise shipping fee; also re-deliver or ship to a space. [V] (13, 14)
- Price chart: 1H/6H/24H/7D/30D, line/candles, linear/log, volume bars; labeled "traded, not what you get". [V] (11)
- Steel-related goods (ask / bid): Iron Ore $79.00/$76.22; Iron Bar $199.91/$10.10; Steel Sheet $98.54/$10.00; Steel Plate $695.12/$475.00; Steel Beam $599.98/$213.48; Steel Cable $85.41/$50.41; Steel Mill $70,000/$4,900.12. [V]
- Sell-side trades, larger-trade price impact, Auctions, Shares, Offers: [NV].

## 7. Logistics
- Network checklist: Requester Space, Provider Space, trucks on the landmass, storage, warehouse crew. [V] (09)
- Rental per hour: Sedan $96, SUV $156, Van $336, Box Truck $528; auto-rent with hourly cap; lend idle trucks. [V] (09)
- Other modes, ranges, speeds, route creation: [NV].

## 8. Multiplayer
- Community: channels (Dev Announcements, general, help, trade, Bug Reports, Suggestions), language rooms (6), friends, notifications, calendar, leaderboards (Net worth, Companies, Loyalty, Beta referrals, Giant pumpkins; "My class" / "Everyone"). Screenshots omitted to protect other players' names. [V]
- Public Business filters: Shops, Restaurants, Casinos, Banks, Garages, Open now. [V] (25)
- Company share prices scroll in a ticker; Shares tab exists. [V] (01)
- Offline behavior: [NV].

## 9. Time and events
- Real-time; weekly UTC bonus grid. That week: x2 on food-cart sales paid by NPCs only (not player trades). Monthly referral race. [V] (30)

## 10. Settings
Tabs: Account, Performance, Graphics, Lighting, World detail, Interface, Privacy, Controls. [V] (21-24)
- Performance: auto-detect, resolution, target frame rate, frame cap, GPU/CPU budget, field of view, live GPU/CPU/memory meters.
- Graphics: Low/Medium/High/Ultra; shadow resolution 1024-8192; shadow cascades; moving shadows Off/Contact/Sun; crop shadows; grass; volumetric light and quality; god rays; bloom; ambient occlusion; water glint; anti-aliasing; terrain relief; global illumination.
- Interface: UI themes (Default Clay original, Aero Glass, Swiss Editorial, Terminal Desk, Nordic Porcelain, Tactical Cockpit, Neo-Ink, more).
- Monetization, store, language/unit settings, mobile: [NV].

## 11. Visual design (in words)
- Globe: deep blue sphere, soft blue atmospheric rim, starry black background, olive-green forests, tan deserts, white swirling clouds with visible storm spirals, thin dark borders, big cream labels. (01)
- Street view: near top-down camera; blocky low-poly buildings with flat roofs, rooftop equipment squares, orange-brick/gray/hatched facades; dark-green blob trees; grass patches; tan plazas; roads with dashed white lanes, double yellow center lines, crosswalks; small colored moving cars; long warm sun shadows from upper right; pale-blue plot outlines; dark pill labels for owners; yellow arrow marker for deliveries. (17)
- Mid zoom: muted olive/beige flat map, dotted building footprints, one 3D dark tower. (18)
- UI: dark charcoal rounded panels, royal-blue primary buttons, green gains, red losses, amber notices, chunky blue-to-purple logo, simple filled icons, colorful small goods icons. (01, 10, 16)
- Performance: 55-60 fps typical, 17-35 fps in dense street view on a laptop GPU. Sound, day/night, seasons, regional style: [NV].

---
# Addendum (pass 2): property, rooms, building, quests, production
Screenshot numbers refer to files 36-76 in `screenshots/` (38 and 39 were removed because they showed other players' names, so numbering skips them). Account: Chicago Loop start, about $5,167 cash at the beginning of this pass.

## 12. Property and ownership [V]
- Whole real-world buildings are for sale from NPC landlords or corporate owners at an appraised value in the millions. Click a building to see a Deed card: appraised value, floors, footprint m², lot m², foot-traffic multiplier, owner, rooms held by others (% of floor space), and a Buy button that is disabled with the exact shortfall when cash is too low. (41, 44, 58, 69)
  - Chicago Board of Trade Building: Tower, 58 floors, 23,085 m² footprint, 14,432 m² lot, 2.2x foot traffic, owned by a listed company, appraised $197,756,850. (41)
  - Vogue Building: type Government, 7 floors, 986 m² footprint, 1,229 m² lot, 2.3x foot traffic, NPC landlord, $9,239,100, 72 rooms with 7 held by others (13% of floor space). (44, 58)
- Purchases come out of "Checking" and the card says what it holds. (69)
- Foot traffic tooltip: how busy the streets around a building are; busier means more customers for a shop there. (69)
- Realistic start for a new player: you cannot buy a building; you rent a room.

## 13. Renting a room [V]
- Rooms cost about $1.95 per m² per day. Down payment equals 48 days of rent. Terms are 7 days and renew automatically. "Terms are real time; rent is per game day (1 hour real time)." Rent is charged every minute. Unpaid rent for a real day leads to eviction. The landlord takes a building cut of 10% of shop sales. (46, 47)
- The card also shows an income-impact verdict and "Could earn as a shop: up to about $3.09/min before wages and stock". (46)
- Two clicks are needed (Rent, then Confirm) and the confirm window is short. (49)
- Samples: Office suite 1, 29 m², $58/day, $2,784 down (already rented by another player, 45); Office suite S1, 47 m², $91/day ($1.52/min), $4,368 down (rented, 46, 50); Office suite N0, 77 m², $150/day, $7,200 down (47).
- Check: $5,166.65 - $4,368 = $798.65 matched the cash shown.
- The renting quest "A room of your own" paid +$1,500 and +3 Loyalty, which shrinks the net cost. (51, 52)
- The lease shows as a holding "Room you rent" with Hire, Lay off, Pause machines, Run machines, Rename, Folder, Pin, Give up. Its income report is -$1.52/min and -$2,189/day, so "a day is 24 real hours". (55, 56, 74)

## 14. Floor and room views [V]
- Esc steps out of a building; Up/Down changes floor; a floor counter (e.g. 1/58) shows at the top. (40, 48)
- Thermometer toggle shows a temperature overlay (about -10 to 40 degrees C; 18-24 comfortable; 28+ slows work) or a radiation overlay, driven by real local climate. Hovering a room names it (Lobby, Restroom...). (42, 43)
- Gold outlines mark buildings you own and the outer walls of rooms you rent (Layers: Your property). (57)
- In-room mode: header with building, floor, area, temperature and a gold "Your room" tag; left rail with Build, Overview, bag and market. Overview explains that only a building's owner can rent out rooms; a renter can use the room or run a shop or restaurant in it, and can change room type. (59)
- Keyboard help: Shift+click select, Shift+drag box select, A select all alike, Ctrl+C copy as ghost, Up/Down floor, Esc step out, Middle/Option+click wiki. (60)

## 15. Build tool [V]
- Panel "Furniture" with 212 pieces plus search. Instruction: place from room stock first, then your bag, then your storage anywhere on the property, then the market. (60)
- Categories: Furniture, Blueprints, and a Construct group (Wall, Destroy, Door, Window, Floor, Paint). (60)
- Placing a piece that you do not hold buys one from the market at the listed price; a hint bar shows "Click place / R rotate / Hold Ctrl grid / Option+drag place a grid / Right-click cancel". The ghost is blue where legal. (66-68)
- Every piece shows price and how many are listed on the market; unheld pieces show "none held". Machines and power plants sit in the same catalog as chairs.
- Sample prices (market, Dec 13): Chair $77, Stool $61, Sofa $800, Armchair $308, Diner Chair $595, Bar Stool $198, Office Chair $3,750, Bed $350, Wardrobe $291, Bookshelf $172, Storage Crate $60, Pallet $150, Dresser $244, Barrel $3,999, Filing Cabinet $910, Liquid Drum $445, Shielded Container $14,975, Pumpjack $49,999, Ore Extractor $49,850, Fuel Pump $9,000, Gas Station Kiosk $12,000, Records Archive $2,500, Back Bar Shelf $78,997, Cocktail Cart $1,174, Brick Kiln $39,898, Steel Mill $70,000, Glazing Line $8,330, Loom $1,500, Mill $5,299, Kitchen $35,000, Chemical Plant $18,798, Composites Shop $199,258, Magnet Works $890,000, Heavy Fabrication Bay $834,579, Gem Cutter $899,971, Jewellery Workshop $99,950, Machine Shop $2,600, Rug $150, Takeout Counter $15,000, Menu Stand $3,500, Queue Stanchion $1,000, Rope Barrier $750, A-Frame Sign $5,000, Mannequin $4,475, Planter Box $296, Unique Item Display Platform $200,000, Water Turbine $1,499,949, Geothermal unit $1,750,001, Solar array $279,998, Offshore Wind Turbine $3,400,000. Seasonal decor (Jack-o'-lantern $12, Gravestone $60, Cobweb $18, Skeleton $85, Cauldron $70, Scarecrow $55, Hay Bale $22). (60-65)
- Prices are market prices, so they move with the exchange; some items have no price when none is listed.

## 16. Machines and production [V]
- The Machine Shop ($2,600 here) is always on sale and builds every other machine, including itself. Placing one bought it for $2,600 (cash $2,945 to $345). (67, 68, 71)
- A newly placed machine starts on its first recipe automatically; the panel lets you choose another recipe (the lit one runs) and Pause switches it off. (70)
- Production panel (Holdings rail, Panels > Production): "goods made / goods used / inputs short" tiles, per-good Made, Used and Net per minute with a "% of need met" figure, a 24-hour history chart (sampled every 10 minutes only while the panel is open unless delivery lines are drawn). Our Machine Shop was using Iron Ore 3.91/min and Concrete 1.41/min with 0% supplied, so both inputs were flagged short. (75)
- Holdings dashboard tiles: Net worth ($6,308 at that moment), Income per minute, Holdings, Needs attention, Workers (x / 25,000). Left rail: Everything, Needs attention, Manage rents, Food carts, Buildings, Leases, Land, Vehicles; panels: Production, Mines, Shops; folders. Table can be saved as CSV. (74)
- Machines run in rooms you rent or buildings you own; a recipe lists its inputs.

## 17. Quests seen in this pass [V]
- "A room of your own" (+$1,500, +3 Loyalty), then "Make it yours" (place a piece of furniture, +3 Loyalty), "Factory floor" (place a machine that is set to a recipe, +$5,000 and +5 Loyalty), "Machine shop" (+5 Loyalty). Quest cards show a goal, a "how to do it" list, Lesson and Wiki buttons, and "Comes after" prerequisites. (51, 52, 53, 69-71, 76)
- Rewards must be clicked individually; the "Claim all" button needed several tries. 9 of 174 quests done at this point.
- Net effect: renting the room, placing one chair-class item and one Machine Shop returned $6,500 of quest cash for about $7,000 of spending, so the early quests are the main source of start-up capital.

## 18. Other panels [V]
- Company terminal: founding a company costs a $5,000 founding fee from Checking; a company is "a second, shared game with its own bank, land, workers and businesses", you start as founder with every permission; limits shown: 10 companies started, 10 memberships. We did not found one. (73)
- Auctions: tabs Live (108), Sold (300), Watching, My bids, Selling, For rent; search, Filters, sort (e.g. Ending soonest), median price per m² ($151 in view); cards show current bid, bid count, area, number of pieces, time left, a Buy now option (e.g. $1.00B) and a star. "For rent" stayed on a loading screen. (72)
- Patch notes popup on login: "Graphics Patch 7": upgraded oven and fryer models, first-person view mode. The game reloads itself on new versions. (54)
- Stock ticker along the bottom lists company share prices. Player names on the map and in the area survey were not saved.

## 19. Cash timeline (this pass) [V]
$5,166.65 start; $798.65 after renting; about $2,885 after quests; $2,945 before Machine Shop; $345 after; $5,345 after +$5,000 quest; net income about $42/min throughout.
