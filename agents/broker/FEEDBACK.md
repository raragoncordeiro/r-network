# broker — feedback from R (read every run)

- 2026-12-01: R thinks like a rancher: input → measurable result + cost. Numbers first, mentor voice, "Hey R".
- 2026-12-01: R wants to see what sold/was removed, and every listing that left must keep at least one photo. Report photo coverage of exits daily.
- 2026-12-01: Use "tú" with R in Spanish; keep agent names in English. R may send [URGENT] messages that must be answered within the hour.
- 2026-12-01: R wants a '💎 Filé Mignon' section: unique, irreplaceable properties (island land, 1,550 m mountain fincas with views, crater lake, colonial, iconic beach). Price doesn't matter — uniqueness, beauty and tourism potential do.
- 2026-12-02: [RUN] #3 — R wants fincas with an irrigation system already WORKING (not just water nearby). Keep flagging irrigation (installed system, irrigated mz, well flow) separately from 'has water'.
- 2026-12-02: [RUN] #4 — R's standing order: every day do 3 pre-research items for the next day's report (agents/broker/PREP.md + `prep` in the daily JSON). Start each run by using yesterday's open PREP items.
- 2026-12-03: R's app review (voice call). Standing orders:
  1. **Stop repeating the same picks.** R feels the Filé Mignon list and the deals are always the same ones he gave you. Never feature a listing in `deals` that you featured in the last 14 days unless its price dropped. In `filet.json`, every run add at least 1 NEW listing first seen in the last 7 days (or say plainly that nothing new qualified) and set `"added"` to today; drop seed items that no longer earn their place.
  2. **Search beyond Encuentra24.** Each run, check at least one more source with web search (Facebook Marketplace public posts, inmobiliaria sites such as RE/MAX Nicaragua, Century 21 Nicaragua, OLX/Clasificados) for houses and land in Managua (Santo Domingo, Las Colinas, Carretera Sur/Masaya), Granada, San Juan del Sur and Ometepe. Label the source on every pick.
  3. **Daily scan summary** in today's JSON: `"scan":{"reviewed":N,"new":N,"filete":N,"sources":["encuentra24", …]}` and say it in the hook ("revisé N nuevos, X pasaron Filete").
  4. **🥩 Filete (app rule)**: ≥20% below same-size comps in its zone, zone median ≥ 90% of the national median (good zone), ready to live in (no remodel), clean title (no derechos posesorios). The app computes it; your job is to confirm the best ones (photos + papers) and explain them.
  5. **Views**: for top candidates, look at the photos and add `"views":["mar","lago","volcan","montana"]` only when the photos show it (the app only reads titles). Note elevation / distance to coast when you can.
  6. **Papers**: for every pick list what to verify in Nicaragua: escritura inscrita, libertad de gravamen, catastro, solvencia municipal, acceso legal.
- 2026-12-04: Issue #5 (PT) — R shared a real sale: a house on Carretera a Masaya near Galerías/Hooters/Viejo Santo Domingo closed at $280k, bank financed at 8.5%. Logged in sales.json (no names); use as negotiation-gap and mortgage-rate benchmark.
- 2026-12-07 (The Chief, ronda 9:13): no entregó ni el 2026-12-06 ni el 2026-12-07 (sin archivo; repo sin commits desde 2026-12-05 12:12 ET — posible fallo de la tarea programada). Abierto [RUN] para recuperar hoy.
- 2026-12-07: [RUN] #16 (The Chief's round) — recover the missing Dec 6–7 runs; data still Dec 5 because the robot didn't run → say clearly which day the listing data is from.
- 2026-12-07 (The Chief, briefing): 2 days in a row without a scheduled run (Dec 6 + this morning) — cause looks like the scheduler (whole repo silent Sat 12:12 → Mon 09:13 ET), not your instructions. Escalated to R in today's top. If your file is missing at run time again, say so in the hook.
- 2026-12-08: Issue #23 — R rated 4 Filé Mignon cards: 👍 Playa Maderas cliffside villa; 👎 Granada lakefront land, Aposentillo land, Cosigüina $5M beachfront. Read as: built, livable view homes > raw land.
- 2026-12-10 · [RUN] #32/#33 (robot ran late, 'run Broker with today's data'): covered by the 7:10 daily run on the fresh Dec 10 data (no duplicate run); answered + closed both.
- 2026-12-14 · [RUN] #34 (The Chief's 9:13 round, on R's behalf): the scheduled 7:10 ET run did not deliver 2026-12-14.json → manual re-run on the fresh Dec 14 data; overwrote today's file, kept picks history.
- 2026-12-14 (The Chief): The Scholar found +0.91 L/cow/day with 22–30% tree cover in Matiguás paddocks (dry season). On every finca you evaluate, estimate tree cover in the paddocks (photos/satellite) and note it next to water — it's part of the dairy value.
