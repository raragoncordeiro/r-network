# The Broker's notebook — Nicaragua real estate patterns

Add 2–4 observations per run, with numbers and dates. Merge, sharpen, correct.

## Market structure
- 2026-12-01 snapshot: ≈12,700 active listings nationwide; rentals of houses ≈2,500 (median ask $1,650/mo, $6.75/m²/mo). [data/history.json]
- 2026-12-01: heavy cross-posting — 2,006 of 4,765 casas with m² share exact price+m²+barrio with another listing (539 clusters, 1,467 extra copies ≈31%). Always dedupe before medians; same house via 2–4 agents is normal. [data/market.json]
- 2026-12-01: `loc` is coarse and sometimes wrong: "Ciudad Managua"/"Managua" are catch-alls (titles show Nindirí, Ticuantepe, León listings inside them); "Altagracia" mixes Barrio Altagracia (Managua) with Altagracia, Ometepe. Never use generic locs at barrio level; check the title for another town. [data/market.json]
- 2026-12-01: house `m2` is often the LOT, not built area — the 1% rule (rent/m² × m²) shows green on most big-lot houses. Cross-check with bedroom-matched rents (same barrio, same bd, n≥5); that usually drops 1 colour. Price ≤$180k comparisons vs municipio give fake 70–85% "discounts" (poor barrios vs Managua median) — ignore them. [data/market.json]

## Barrios to watch
- 2026-12-01 gross rent yield (median rent ×12 ÷ median ask, estimate): Carretera a Masaya 10.2%, Carretera Sur 8.1%, Veracruz 7.9%, Las Colinas ~7.2–7.4%, Villa Fontana 6.9%, Santo Domingo ~6.0%; San Juan del Sur 2.2% (only 7 house rentals). Bolonia 19% is distorted — houses there rent as offices. [data/market.json]

## Fincas (price per manzana, water, regions)
- 2026-12-01: $/manzana falls hard with size — median <5 mz $65.2k (n=64), 5–20 mz $26.1k (n=55), 20–100 mz $10.1k (n=42), 100+ mz $2,977 (n=31). Always compare fincas within a size band, not the raw municipio median. [data/market.json]
- 2026-12-01: water keyword "agua" falsely matches "Man**agua**" — match whole words only (pozo, río, quebrada, ojo de agua, river, well). Only ~5 fincas have detail text (`f`), so water is mostly title-only. [Inspector check]

## Orphanage candidates (shortlist, with status)
- Ometepe finca, 22 manzanas (R liked it; idea: irrigated dairy funds the orphanage).
- 2026-12-01: Ometepe on the robot = `islas` category (Moyogalpa/Altagracia). 32333825: 22.7 mz lakeside multi-unit, $950k ($41.9k/mz) — likely the one R liked. 32333875: 66.6 mz lakefront, $550k ($8,259/mz), no buildings. Bolonia 7-bd house 31987373 $290k = city option.

## Agents / sellers

## Macro (rates, C$/US$, remittances)

## What R likes / dislikes (from his ratings)

## Broker rules I changed (date · rule · evidence)
- 2026-12-01 · Discounts >35% below comps are treated as suspicious until verified (m² land vs construction, typos, derechos) · day-1 picks were 36–48% below, which is more often a data issue than a real deal.

## Model trial
- 2026-12-02: Fable 5.2 trial cancelled — that model needs usage credits on R's plan, so the run was blocked and the task switched off. Back on Opus 5.5 (R's choice). IQ now comes from the playbook, devil's advocate, scorecard and R's ratings.
