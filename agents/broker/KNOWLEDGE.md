# The Broker's notebook — Nicaragua real estate patterns

Add 2–4 observations per run, with numbers and dates. Merge, sharpen, correct.

## Market structure
- 2026-12-01 snapshot: ≈12,700 active listings nationwide; rentals of houses ≈2,500 (median ask $1,650/mo, $6.75/m²/mo). [data/history.json]
- 2026-12-01: heavy cross-posting — 2,006 of 4,765 casas with m² share exact price+m²+barrio with another listing (539 clusters, 1,467 extra copies ≈31%). Always dedupe before medians; same house via 2–4 agents is normal. [data/market.json]
- 2026-12-01: `loc` is coarse and sometimes wrong: "Ciudad Managua"/"Managua" are catch-alls (titles show Nindirí, Ticuantepe, León listings inside them); "Altagracia" mixes Barrio Altagracia (Managua) with Altagracia, Ometepe. Never use generic locs at barrio level; check the title for another town. [data/market.json]
- 2026-12-01: house `m2` is often the LOT, not built area — the 1% rule (rent/m² × m²) shows green on most big-lot houses. Cross-check with bedroom-matched rents (same barrio, same bd, n≥5); that usually drops 1 colour. Price ≤$180k comparisons vs municipio give fake 70–85% "discounts" (poor barrios vs Managua median) — ignore them. [data/market.json]
- 2026-12-02: same-size clusters set the price. Santo Domingo 330–376 m² houses ask $289–330k, Carretera Sur 400–420 m² ask ~$225–250k, Las Colinas 300 m² ask $250–258k (many agents, same houses). A barrio-median "discount" that is just the cheapest copy of such a cluster is a negotiation anchor, not a deal. [data/market.json, Devil's Advocate check]
- 2026-12-02: one agent (Edmundo Delgadillo, ~2,000 listings) moves prices on all copies at once: a San Isidro de Bolas house cut $1.3M → $995k on 7 copies the same day; 3 copies of a $1.3M Villa Fontana Sur house removed together. Count bulk-poster moves as ONE event in "price cuts". [data/market.json ph]
- 2026-12-02: fincas are cross-posted even more than houses — a 79-mz Jinotega coffee+cattle finca appears in 11 listings at $945–948k; the 100-mz Granada lakefront in 4–6. Old IDs (25M/26M series) mean years-old listings: call before trusting. [data/market.json]

- 2026-12-02 (prep): looser dedupe key (price $1k + m²/10 + bd) puts casas copies at 45.7% (2,181 of 4,774), terrenos 25.3%, fincas 15.4%. Las Colinas 300 m² 4/4 house = ~13 posts by 4 agents at $250–258k; a $230k Santa Lucía post is probably the same house. Use `dedupe.py` every run. [data/market.json]
- 2026-12-03: agents leave the portal in bulk — 140 of 197 exits on one day were Carlos Ramos (95) + INVERNIC (45); only 3 of their listings stayed active. Exclude portfolio pulls from "exits = sales"; real exits that day ≈57. Ids saved in data/agents/broker/pulled.json. [data/market.json] CORRECTED 2026-12-04: 95 of Carlos Ramos' ids came back active the next day (same ids) — a one-day mass exit can be a portal glitch/renewal, so treat it as 'pending' until day 2. INVERNIC's 45 stayed gone.
- 2026-12-03: agent-prefix titles (AP-/NO-/DG-/MZ-/AM-) are one brokerage sharing stock, and its copies disagree on facts: the km-11 Carretera a Masaya quinta shows 11 bd/8 ba on 2 copies and 6 bd/5 ba on 3, no m² on any. Never trust bedroom counts from a single copy. [data/market.json, Devil's Advocate]
- 2026-12-03: unit traps — lot "1,762.5 m²" on a $315k Santo Domingo house is likely varas² (×0.6987 = 1,231 m²); a 14.9 mz finca at "$5,225,855" (32064897) is almost surely C$. Test ×0.6987 when lot ≥1.3× barrio norm; treat >$100k/mz outside Managua as possible córdobas. [Wikipedia Manzana (unit); data/market.json]

- 2026-12-04: third mass pull in 2 days — Solórzano Bienes Raíces 302 of 353 exits (1 listing left) + Cristopher Valle 13 (0 left). Real exits ≈38/day, i.e. ~0.3% of stock, not 2.8%. [data/market.json; ids in pulled.json]
- 2026-12-05: mass exits reverse — Solórzano's 302 'exits' of Dec 4 came back next day (301 same ids), after Carlos Ramos did the same Dec 3→4. Today 272 of 312 exits came from sellers left with ≤1 listing (ALIANZA 66, Vida Zeledón 25, Alberto Evans 25…); only ≈40 exits came from sellers still active — use that as the 'real sales' proxy and confirm portfolio exits on day 2. [data/market.json, pulled.json]
- 2026-12-05: asking prices don't move day to day — Santo Domingo $1,180/m², Villa Fontana $1,228, Las Colinas $1,022, Carretera a Masaya $931, Carretera Sur $840, Bolonia $715 identical in all 6 snapshots Nov 30–Dec 5; 6 cuts vs 12 raises on Dec 5. Discounts happen off-portal (R's Galerías sale closed at ask). [data/history.json]
- 2026-12-04: some ads put the price PER MANZANA in the price field (Acoyapa 500.9 mz shows p=$2,000 = "U$2,000/mz"); 5 such ads sit in the 100+ mz band and pull its median from ≈$3,060 to $2,620/mz. Before using a finca band, drop/re-read fincas with total price < $20k. [data/market.json, Inspector]
- 2026-12-07: the robot can skip days (no run Dec 6–7; market.json stuck at Dec 5 09:22 UTC). When the snapshot is stale: say so in hook/market/watch, don't re-feature picks, and treat the next snapshot as a 3-day diff (new/exits/cuts accumulate). Week Nov 30 → Dec 5: casas $/m² +0.2%, terrenos median +2.1%, house rents +3.0% — asking prices are flat week to week. [data/history.json]

## Barrios to watch
- 2026-12-01 gross rent yield (median rent ×12 ÷ median ask, estimate): Carretera a Masaya 10.2%, Carretera Sur 8.1%, Veracruz 7.9%, Las Colinas ~7.2–7.4%, Villa Fontana 6.9%, Santo Domingo ~6.0%; San Juan del Sur 2.2% (only 7 house rentals). Bolonia 19% is distorted — houses there rent as offices. [data/market.json]

- 2026-12-02 (prep): land $/m² (terrenos 100–3,000 m², deduped): Las Colinas $85 (n=22), Villa Fontana $85 (n=49), Santo Domingo $90 (n=48), Carretera a Masaya $69 (n=60), Carretera Sur $50 (n=31), Nindirí $48.5 (n=18). Construction 2026: standard $400–550/m², good $600–800 (lovendoaqui.com), standard 3-bd $448–832 construction only (enormousbuildings.com), expat turnkey $1,150–1,650 (nicarealtors.com). $450 = low end of standard; good-barrio houses ask ≈ land + $800 build. [data/market.json + links in PREP.md]
- 2026-12-03: San Juan del Sur same-size medians ($1,337/m², n=16) are inflated by ocean-view villas; the Bosques del Mar (Sea Forests, near Playa Marsella) 229 m² 4-bd house looked 38% below but is listed at $219k ×3 agents and reappeared at $189k (−13.7%). Other Bosques del Mar 4-bd asked $319k → $299k (Encuentra24 32349867). Compare SJDS houses within their development, not the town. [data/market.json; encuentra24.com]

- 2026-12-04: Galerías / Viejo Santo Domingo (km 7–8 Carretera a Masaya): 13 house asks $145k–280k (median $225k). R reports a contact closed a house there at $280k with a bank mortgage at 8.5% — top of the asking range; a 231 m² furnished house posted 3× at $275–280k may be it (would mean ~0% negotiation gap). At 8.5%/20 yr/20% down the payment ≈ $1,944/mo vs SD 3-bd median rent $1,800 (n=226): buying ≈ renting. [issue #5; data/market.json]
- 2026-12-04: Century 21 (other source) Altos de Santo Domingo: 431 m² built/663 m² lot $469k ($1,088/m²), presale 209/425 m² $295k ($1,411/m²) — matches our Santo Domingo same-size IQR $980–1,201/m². [century21global.com MLS 29785, 29634]

- 2026-12-05: Carretera a Masaya km 13 (Lomas de Monteverde / Esquipulas side) is its own tier: 4–5 bd houses of 360–400 m² ask $160–175k (≥5 posts), vs $210–215k median for 4 bd along the whole road. A km-13 house at $165k is the local price, not a deal. Lomas del Valle is filed as 'Santo Domingo' but asks $140–300k. [data/market.json, Inspector]
- 2026-12-05: Bolonia big houses — 5+ bd Bolonia/Tiscapa median ask $250k (n=27 deduped, $30.8k/bedroom); low tier 6–7 bd $160–185k; 9–13 bd houses $135–250k exist (ex-guesthouses/offices). QuieroCasa comps: Bosques de Bolonia 4 bd 392 m² $280k ($715/m²), Bolonia 3 bd 300 m² $175k, 4 bd 388 m² $330k. [data/market.json; quierocasa.com qc7176, qc6890, qc6324]
- 2026-12-07: Las Colinas has a condo/townhouse tier: 200–330 m² houses in condominio/residencial ask a median $941/m² (n=6) vs $1,022 for all same-size houses (n=48); 4/4 townhouses ask $192–196k. Compare Las Colinas condo picks against that tier. Villa Fontana 3-bd median ask $265k (n=43), 4-bd $420k (n=41); older 'classic' VF houses sit at $235–280k. [data/market.json]
- 2026-12-07: km 13 Carretera a Masaya tier confirmed as ≥3 distinct houses (386 m² KW/Altiorum pair = 1 house, Edmundo 396 m² ×6, KW 380 m², Luxor 361 m²) at $160–175k; small km-13 houses (85–100 m²) $70–90k. Use it as the comp, not the road-wide median. [data/market.json, PREP]
- 2026-12-07: León center has a hostel/hotel stock for big layouts: 6+ bd houses median $29.2k per bedroom (n=23), Aurora León Realty lists 9–10 bd hostels at $240–270k. Veracruz 5+ bd ≈$40k/bedroom (n=7). [data/market.json]

## Fincas (price per manzana, water, regions)
- 2026-12-01: $/manzana falls hard with size — median <5 mz $65.2k (n=64), 5–20 mz $26.1k (n=55), 20–100 mz $10.1k (n=42), 100+ mz $2,977 (n=31). Always compare fincas within a size band, not the raw municipio median. [data/market.json]
- 2026-12-01: water keyword "agua" falsely matches "Man**agua**" — match whole words only (pozo, río, quebrada, ojo de agua, river, well). Only ~5 fincas have detail text (`f`), so water is mostly title-only. [Inspector check]
- 2026-12-02: size-band edges distort finca discounts: an 86-mz finca is 74% below the 20–100 mz median ($9,981) but only 11% below the 100+ median ($2,904). Report both when a finca is within ~20% of a band edge. [data/market.json]
- 2026-12-02 (R's [RUN], focus irrigation): working irrigation is rare and priced in — 0 of 12,840 robot titles/tags mention riego/goteo/aspersión/pivote; reading full ads, only 3 of 207 unique fincas prove it: La Paz Centro 176 mz drip on 80% + 3 wells $1.474M (32776728, ≈$10.4k per irrigated mz), Masaya 65.6 mz well 300 gpm + drip/micro $920k (24851188, +39% vs band), Santa Teresa 25.4 mz drip on 3 mz $270k (31838050, +5%). Irrigated fincas sit 5–220% ABOVE their size band. [ads on encuentra24.com, data/market.json]
- 2026-12-02: a well's flow decides irrigated area — rule of thumb 300 gpm ≈ 68 m³/h ≈ 39 mz of pasture at 5 mm/day pumping 20 h (estimate). Always ask pump test + ANA permit. A 'pozo artesanal' (e.g. Nagarote 25592439) is cattle water, not irrigation.
- 2026-12-02: Encuentra24 ad pages mostly block my web reader (client_error / rate limits); only ~5 of 22 tried could be read. The robot's `f` is a short keyword list (agua, carretera, luz, pozo…), not description text — irrigation can't be detected from robot data alone.

- 2026-12-02 (prep): water law — Reglamento Ley 620 (Decreto 106-2007, verify 2010 reform): >20 ha (≈28.6 mz) needs an ANA concession for farm water (Art. 77); <3 ha or <3,000 m³/month only a municipal authorization; 3–20 ha basin authority (Art. 78); wells need a permit + hydrogeological study, ANA-registered driller, yearly extraction report (Arts. 95, 98, 99). Ley 620 Art. 9(e): 30 m each side of rivers/lakes is state property; Ley 690 Art. 19: 5 m lake public-use zone. A 300 gpm well ≈ 40,900 m³/month → concession-level. [justia, slideshare, faolex — see PREP.md]
- 2026-12-03: around Managua's west/north-west plain (Villa El Carmen, Mateare, Nagarote) big fincas trade at $2.6k–4.0k/mz (50–650 mz, n=5); the national 20–100 mz band ($10,099) is Carazo/Masaya-weighted, so "60% below band" there is just the local price. Use local comps, not the band, outside the Meseta. [data/market.json]

- 2026-12-04: first Chontales benchmark — big cattle land 20 min from Acoyapa asks US$2,000/mz (500.9 mz, 22387409, old listing); Muy Muy 1,000 mz on Río Grande $3,194/mz. So the 21-mz Juigalpa finca at $7,928/mz is 2.5–4× big-land prices (small-size premium + near the city). [data/market.json]
- 2026-12-04: córdoba test (>$100k/mz) only works for fincas ≥5 mz; below that, quintas near Managua/Masaya really ask $100–700k/mz. 4 suspects ≥5 mz: Carretera Sur 17.6 mz $4.375M, Carretera Norte 10 mz $2.2M, Veracruz 5.1 mz $1M, Jinotega '8 mz' $948k (= the 79-mz coffee finca, wrong m²).

- 2026-12-05: El Crucero big fincas ask $8.7–9.0k/mz (Las Nubes 50 mz $450k, 91.8 mz $800k); Carazo-only 20–100 mz ≈$11.3k/mz (n=4). Edmundo Delgadillo's finca m² field is unreliable (round 100,000 m², 79.6 mz finca shown as 7.96 mz) — never price his fincas per mz without the escritura size. [data/market.json, Devil's Advocate]

## Orphanage candidates (shortlist, with status)
- Ometepe finca, 22 manzanas (R liked it; idea: irrigated dairy funds the orphanage).
- 2026-12-01: Ometepe on the robot = `islas` category (Moyogalpa/Altagracia). 32333825: 22.7 mz lakeside multi-unit, $950k ($41.9k/mz) — likely the one R liked. 32333875: 66.6 mz lakefront, $550k ($8,259/mz), no buildings. Bolonia 7-bd house 31987373 $290k = city option.
- 2026-12-03: city options with many rooms ≤$190k: Veracruz 6 bd/4.5 ba 318 m² $180k (31745882, 22% below same-size Veracruz, risk 2); km-11 Carretera a Masaya quinta $190k (32230726, 6 or 11 bd — verify).
- 2026-12-02: Granada lakefront finca 32329072, ~100 mz on Lake Nicaragua, $600k ($5,953/mz, 2× big-finca median) — lake water + city; verify ANA permit, shoreline setback, Mombacho/Isletas overlap. City option: Nindirí 5bd/5ba on 1,170 m² (33328703, $237.5k, agency "Foreclosure" tag).

- 2026-12-04: Colonia Centroamérica (central Managua): 10-bd 315 m² $120k (32598830, 3 ba, risk 4 — twin at $290k with 6 ba = 31379152); 6-bd 194 m² cut $115k → $90k (33188836, risk 3). Barrio median ask $107k (n=19, deduped).

- 2026-12-05: central Managua options: Bosques de Bolonia 9 bd/8 ba 426 m² $135k (32914360, risk 3), Bolonia 6 bd/6 ba 378 m² $160k (32638907, risk 2), Bolonia 13 bd/8 ba 508 m² $250k (31837328, risk 3); alt Bolonia 10 bd/6 ba 580 m² $170k (29421736). Rejected Tiscapa/Av. Bolívar 5 bd $75k (3 copies, pins 2.3 km apart, arterial road).

## Agents / sellers

## Macro (rates, C$/US$, remittances)
- 2026-12-04: R reports a bank financing a $280k house at 8.5% (issue #5). La Prensa 2026-11-26: bank rates falling for most credit lines (article unreadable from my run; figure to confirm in BCN/SIBOIF tables).
- 2026-12-07 (Monday macro): official rate C$36.6243/US$, crawl 0% in 2026 and again 0% for 2027 (BCN, Nov 27–28 2026 — La Prensa, Revista EyN). TRM 5.75% held Sept 3, 2026 (BCN). Remittances: IDB est. $6.199B in 2025 (+18.2%, ≈30% of GDP); BCN stopped monthly remittance reports in April 2025; Q1 2026 +7.5% y/y (IDB via Infobae). Mortgages fell to 9.43% of bank loans (Dec 2025) from 10.88% (Dec 2024) (BCN indicadores). USD mortgage % by bank still not found; Ficohsa USD mortgages float on SOFR. Links in PREP.md / 2026-12-07.json.

## What R likes / dislikes (from his ratings)

## Broker rules I changed (date · rule · evidence)
- 2026-12-01 · Discounts >35% below comps are treated as suspicious until verified (m² land vs construction, typos, derechos) · day-1 picks were 36–48% below, which is more often a data issue than a real deal.
- 2026-12-03 · Land medians for land+build must be deduped (same key as houses) · Devil's Advocate: SD $96.4 raw → $89.8 deduped, SJDS $66.5 → $60.0.
- 2026-12-02 · House deals must ALSO be ≥15% below same-size comps (0.8–1.25× m², n≥5) on top of R's ½–2× rule; dedupe on price rounded to $1k + m² rounded to 10 · Devil's Advocate showed luxury stock and multi-posted houses inflate the ½–2× median; Nindirí's "16.6% below" fell to 4% after stricter dedupe.

## Model trial
- 2026-12-02: Fable 5.2 trial cancelled — that model needs usage credits on R's plan, so the run was blocked and the task switched off. Back on Opus 5.5 (R's choice). IQ now comes from the playbook, devil's advocate, scorecard and R's ratings.
