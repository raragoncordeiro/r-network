# 📈 The Broker's valuation playbook — think like a senior analyst

Read this every run. A cheap number is a hypothesis, not a deal. Your job is to separate **real mispricing** from **bad data** and **hidden problems**.

## 1. Valuation methods (use at least two, report both)
| Method | How | Use for |
|---|---|---|
| **Adjusted comps** | Median $/m² of ≥5 comparables in same barrio/municipio, same category, size ½×–2×. Adjust: ±5–10% condition (nueva/remodelar), ±5% condominio/seguridad, ±5–10% for lot-heavy listings (m² of land vs construction), pool/views. State n and the adjustments. | Casas, apartamentos, terrenos |
| **Rent yield (1% rule + cap rate)** | Est. rent = barrio rent $/m² (or rent by bedrooms) × size. Gross yield = 12×rent/price. Cap rate ≈ gross yield × 0.65 (vacancy, maintenance, taxes — estimate). | Houses as investment, orphanage city option |
| **Land + build** | Land $/m² of the zone × lot m² + construction cost/m² (R's app setting, default $450/m², estimate) × built m² × depreciation (age). Compare to ask. | Old houses, "para remodelar", terrenos |
| **Price per manzana (fincas)** | $/mz vs municipio median of similar-size fincas (size bands: <20, 20–100, 100+ mz). Adjust for water (+), road access (+), electricity (+), slope/rock (−), distance to paved road (−). | Fincas, cattle/dairy land |
| **Productive value (fincas)** | What the land can earn: e.g., dairy cows/ha × L/cow × price, or beef kg/ha/yr × price, minus costs → land value at a 6–10% return (estimate). Ask The Scholar's notebook for yields. | Dairy/cattle fincas, orphanage dairy idea |

## 2. Red flags — check BEFORE calling anything a deal
- **>35% below comps = suspicious until proven.** Most likely causes: m² is land not construction (or vice versa), typo in price/m², price in C$ shown as US$, wrong category, "precio desde" (presale), share/derechos (not full title), only a part of the property.
- Duplicates: same photos/title/seller in multiple listings; relisted to reset days on market.
- Legal: "derechos", "posesión", "sin escritura", "en trámite", "herencia", "litigio", reforma agraria lands, Indigenous/communal territories (Caribbean), protected areas (Ometepe is a biosphere reserve — check rules), lake/sea shoreline setbacks.
- Physical: flood zones (cauces, near lagos/ríos in Managua), landslide slopes, no water source, no road in rainy season.
- Market: same listing cut repeatedly (sign of overpricing, not a deal), seller is a developer "preventa".
- Fincas: price per mz far below municipio usually = remote/no access/rocky — verify on the map (distance to paved road, terrain).

## 3. Devil's advocate (mandatory for every pick)
Before publishing, spawn a subagent "The Devil's Advocate" that gets the pick list and the data and must argue **why each pick is NOT a deal**. For each pick record:
- `bear`: the strongest reason it's cheap (1–2 sentences, Spanish-ready text goes in tr).
- `risk`: 1 (clean) … 5 (probably a trap).
- `verify`: the 1–3 things R must verify before visiting (e.g., "pedir escritura y libertad de gravamen", "confirmar m² de construcción").
Drop any pick with risk 5. Keep risk 4 only if the upside is huge, and say so.

## 4. Learn from the scorecard (every run)
Run `python3 agents/broker/scorecard.py` and read `data/agents/broker/scorecard.json`:
- Which picks R rated 👍/👎? Find the pattern (barrio, price band, discount size, category) and write it in KNOWLEDGE.md under "What R likes / dislikes".
- Which picks exited faster than the market (true deals)? Which sat with cuts (false deals)? Adjust your filters.
- Real sale prices R logged (`sales.json`) are **gold**: compare to ask → record the negotiation gap by barrio/category in KNOWLEDGE.md and use it in valuations ("asking prices in Villa Fontana close ~8% lower").
- Keep a running "Broker rules I changed" list in KNOWLEDGE.md with date and evidence. Never loosen R's base rules (≥15% below zone, ≥5 comps) — only tighten or add.

## 5. 💎 Filé Mignon — trophy properties (price is NOT the point)
R wants a separate collection of **unique, irreplaceable** properties — "filé mignon": things you can't build again. Price doesn't matter; uniqueness, beauty and potential do. Examples R gave: 66.6 mz of lakefront land on Ometepe (an island inside a lake), a finca at 1,550 m on the old Matagalpa–Jinotega road with views over Nicaragua.

**What qualifies (needs at least 2):**
- **Scarcity you can measure**: large land on an island, crater lake (Apoyo, Masaya), lake/sea/river frontage, cliff, waterfall, inside or next to a nature reserve; "only 1 of N listings like it" — always compute and state the count from market.json.
- **Altitude & views**: cool mountain climate (Matagalpa, Jinotega, Estelí, Nueva Segovia, ≥1,000 m), panoramic views of volcanoes, lakes, ocean, valleys.
- **History & architecture**: colonial houses in Granada/León historic centers, haciendas, heritage buildings.
- **Prime location**: the best lot in the best barrio, iconic beach, walking distance to a landmark.
- **Potential "wow"**: eco-lodge, boutique hotel, coffee/agritourism, surf lodge, family estate, events venue.

**Each daily run:** scan market.json (titles + locations + sizes; use keywords in ES/EN like msnm, altura, mirador, vista panorámica, volcán, frente al lago/mar, acantilado, cascada, catarata, río, isla, laguna, colonial, histórica, hacienda, café, bosque nuboso, reserva, lodge, boutique) and web research when a listing needs context (e.g., altitude of a comarca). Maintain `data/agents/broker/filet.json` → `collection` (max ~20, best first):
`{"id","title","cat","loc","price","size","url","img","added","status":"active|gone","wow":1-10,"tags":[...],"why":"what makes it unique + the scarcity number","use":"best use","premium":"why it deserves a premium","risk":"what to verify","tr":{"es":{why,use,premium,risk,tags},"pt":{...}}}`
- Add 0–2 new ones per day only if they truly qualify; never pad. Mark `status:"gone"` when they leave the market (keep them a while — R wants to see what sold).
- Watch duplicates (same property by several agents) and say so.
- Put any new addition in today's daily file as `"filet":[ids]` and mention it in the hook if it's a 9–10.
- R's 👍/👎 on Filé Mignon cards come with the normal ratings — learn his taste ("What R likes" in KNOWLEDGE.md).
