# Project Capital: economy plan (base version)

Written 2026-12-17. Nothing here is built yet.

## Decisions

- **Single-player**, running in the browser against NPCs. Each system is kept self-contained so a server could run it later.
- **Regions plus nearby detail.** Every city or region is simulated in bulk. Real buildings near the player act as individual businesses.
- **All major real sectors**, about 18, covering goods and services.
- **Start small, grow anywhere.** The player begins with little (the pizza cart) and can move into any industry. Loans, hiring and bigger purchases open up over time.

## What exists today

| System | Status |
|---|---|
| World map, real buildings (Overture), land and lots | Solid |
| Exchange: about 85 goods, orders, charts | Works, but prices drift randomly about ±1.5% a minute. You can buy or sell any amount at the quoted price. |
| Production: 11 machine types, about 25 recipes | Works, but only inside rooms or land you own or rent |
| Pizza cart | Earns a fixed $44.55/min whenever it's stocked |
| Shops | Sell a fixed amount per minute (0.65 × foot traffic). The price you set has no effect on sales. |
| Real estate: buy buildings and land, rent rooms | Works. NPC tenants pay rent. |
| Workers | Only a count: no wages or skills |
| Logistics | Goods move between your holdings instantly. You pay a flat fee for trucks. |
| 10 NPC companies | Share prices drift randomly. The companies make, buy and own nothing. |
| Power generators | Earn cash directly. Nothing uses the power. |
| Quests, auctions | Work |

## What's missing

1. **Demand.** There are no people: no population, households, income or spending.
2. **Supply.** No NPC makes or uses anything, so prices aren't tied to anything real.
3. **Costs.** There are no wages, utilities, property tax, maintenance or profit tax. Rent is the only ongoing cost, so a business can't really lose money.
4. **Money system.** There are no banks, loans or interest. Companies have no accounts, no dividends, and share prices aren't linked to earnings.
5. **Distance.** Shipping takes no time and costs the same for any distance.
6. **Industries.** There are no services at all. Several goods chains are also missing: electronics, vehicles, clothing, furniture making, groceries and livestock.
7. **Real businesses.** The shops and factories on the map aren't part of the economy.
8. **Time scale.** The game clock runs at real-time speed, and rent priced "per day" is charged every minute. There is no defined game day.

## How it fits together

1. **Time scale.** Define a game day (for example, 1 game day = 24 real minutes at 1× speed). Every rate and price is stated per game day.
2. **Regions.** Each metro or county is one cell, holding:
   - population and households;
   - average income;
   - jobs in each sector;
   - demand for each product category;
   - NPC production capacity in each sector;
   - a local price index.

   Regions are seeded from map data (building counts and types, WORLD_METROS) plus a small built-in table of country averages, with no outside data service. Only regions the player has touched and the major metros are simulated live; all others hold steady average values.
3. **Sector table.** About 18 sectors, loosely following the official categories used for industry statistics:
   - farming, mining, energy, utilities, construction;
   - manufacturing (food, metals, chemicals and plastics, textiles, electronics, vehicles, furniture);
   - wholesale, retail, transport and warehousing;
   - finance, real estate, healthcare, education, hospitality and food service;
   - tech and information, professional services.

   For each sector the table records its inputs (goods, services, labour, power), its outputs, the building types it uses, a typical wage and a typical margin. Services work like goods that can't be stored or shipped: they are sold where they are produced.
4. **Markets.** Each good has a global price, plus a regional premium for the cost of shipping it in. Each tick the price moves with the gap between demand and supply, relative to trading volume. NPC buying and selling give the market real depth, so large player trades move the price.
5. **Consumers.** Households split their income across spending categories: food, housing, transport, goods and services. When prices rise they buy less. Shops in a region compete for that spending on price, quality, foot traffic and distance.
6. **NPC industry.** Each region holds bulk NPC firms for each sector. They expand when margins are high and shrink when margins are low. The named NPC companies own slices of this industry, and their earnings drive their share prices and dividends.
7. **Nearby detail.** A real building close to the player gets a business, worked out from its map category, tags and name (for example, Piggly Wiggly becomes a grocery store and Cargill a food-processing plant). That business is a slice of its region's totals. The player can compete with it or buy it.
8. **The player.** The player's companies follow the same rules as NPC companies: regional wages and hiring, utilities, taxes and loans.

## Build order

Each phase ends with a check that proves it works.

1. **Foundations.** Time scale, region model and seeding, sector table, and a save-file upgrade for existing games.
   - Check: any place on Earth shows its population, jobs, income and mix of sectors.
2. **Markets that respond.** Prices driven by supply and demand, NPC regional supply and demand, market depth, and shipping cost by distance.
   - Check: dumping steel on the market lowers its price, and the price recovers over time.
3. **Consumers and retail.** Household spending, and shop sales that depend on price and competition. The pizza cart moves onto the same model.
   - Check: an overpriced shop sells less than a fairly priced one.
4. **Real costs and labour.** Regional wages and hiring, power that generators produce and businesses actually use, property tax, maintenance and profit tax.
   - Check: a badly run business loses money.
5. **Fill the sectors.** Add the missing goods chains and the service sectors. Each one needs a building type, a recipe or service model, and a demand category.
   - Check: the player has at least one way into every sector.
6. **Money.** Bank loans with interest, company accounts (revenue, costs, profit), share prices based on earnings, dividends, and player companies going public.
7. **Real businesses on the map.** Map each building's category to a business, which the player can buy or compete with.
8. **Progression and balance.** The start-small curve, unlocks (money, loans, licences), new quests, and a test run of 30 game days with no player input, checking that prices stay stable with no runaway inflation or collapse.

Each phase lands as its own commit, and the game stays playable between phases.

## Additions (2026-12-18): the full proposal is in economy-pitch.html

- **Five layers:**
  - catalogue (data tables with permanent ids; no good-specific code);
  - regions;
  - markets;
  - who's buying and selling (households, NPC industry per region and sector, named companies, the player);
  - money and finance.
- **Price rule:** target price = reference × (normal stockpile ÷ actual stockpile)^0.7.
  - The normal stockpile is about 30 days of use.
  - The price moves 35% of the way to the target each game day.
  - It is clamped between 0.4× and 3× the reference price.
  - Demand elasticity is −0.25.
  - Each game day, NPC capacity changes by: 0.03·(price ÷ reference − 1)·baseline − 0.06·(capacity − baseline) − 0.02·(stockpile − normal) ÷ 30.
  - It is clamped between 0.5× and 1.6× the baseline.
  - Tested in a scratch script: supply shocks and dumps settle back to normal, with no endless swinging.
- **Stand-ins:** every good has stand-in NPC supply from day one.
  - Content packs take over the stand-in's share over 10 game days, keeping total supply the same.
  - Packs can add and refine. They can't change units, the price rule, the money ledger or existing ids.
  - A missing pack falls back to its stand-ins.
- **Money ledger:** money enters and leaves only through defined sources and drains, and a daily check confirms the books balance. A central bank targets about 2% inflation.
- **Stocks in the base version:**
  - about 30 listed companies with real accounts and weekly earnings;
  - price = earnings × sector multiple, plus a mood factor that fades;
  - dividends and indexes;
  - a 10% daily limit;
  - no short selling or margin;
  - player companies can go public after 4 profitable weeks.
- **Options in the base version:**
  - calls and puts on the 10 biggest stocks and the index;
  - weekly and monthly expiries;
  - priced with Black–Scholes;
  - the player can buy options, or sell them only when covered;
  - settled in cash, with automatic exercise.
- **Later:** short selling, margin, uncovered options, spreads, commodity futures, bonds, ETFs.
- **Build order:** nine phases (core engine, regions, markets, consumers, costs, industries, companies and stocks, options and banks, map businesses and progression), each with a pass/fail check.
- **Defaults (all five approved by the user on 2026-12-18):**
  - a game day lasts 24 minutes at 1× speed;
  - earnings every game week;
  - no short selling or margin;
  - options bought, or sold only when covered, and settled in cash;
  - reference prices start at real-world 2026 levels.
