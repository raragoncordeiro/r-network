# The Buyer — knowledge
## Best sources per item
- FX: BCN https://www.bcn.gob.ni/node/10376 — 36.6243 C$/US$ fixed all 2026 (Revista EyN 2026-11-28: same rate kept for 2027).
- ✅ Granos (maíz/frijol): **MIFIC weekly report of 5 Managua markets** (every Monday, retail C$/lb), published by Canal 4 (canal4.com.ni, search "MIFIC canasta básica"), Canal 6, TN8, El 19 Digital, Radio Nicaragua. Series maíz blanco: 14.67 (3 ago) → 13.60 (12 oct) → 11.60 (23 nov 2026). Frijol rojo 31.53 (23 nov). Update 2026-12-10: maíz 12.00 (30 nov, Canal 4 'mific-reporta-estabilidad…') → 10.47 (8 dic, radionicaragua.com.ni — slug 'borrador-automatico-…'); frijol rojo 30.47 (30 nov). Radio Nicaragua + TN8 + Canal 4 all fetchable; search 'canal4 canasta básica MIFIC' with mode extended. ×100 = C$/qq al detalle. Beware old 2023–2024 articles that show 2026 in the page header.
- Before: no official 2026 series reachable (MAG, MIFIC, BAGSA, FAO FPMA API timeout, apen.org.ni blocked, laprensani.com fetch errors). Press works: VosTV, Infobae Nicaragua (cites 100% Noticias), despacho505.com. Next: try FAO FPMA in a browser; MAG/MIFIC Facebook.
- Commodities: Brownfield daily "closing grain and livestock futures" pages (CBOT/CME settles); Trading Economics live-cattle page (also feeder in its table); DTN weekly retail fertilizer (urea); beef exports: Infobae/Agrolatam citing CETREX/press.
- Not useful: selinawamucii.com (modelled prices), quiminet (not NI).
- Commodities: Brownfield closing futures URL pattern brownfieldagnews.com/news/closing-grain-and-livestock-futures-<month>-<d>-2026/ (find via WebSearch; built URLs can be blocked). DTN fertilizer weekly (dtnpf.com …/crops/article/2026/12/02/…).
- Bolsagro combustibles page (58-precios-de-combustibles.html) is text (INE weekly fuel prices) — readable. Price tables 59/60 are images: not readable from the agent (bolsagro.com.ni blocked for curl; WebFetch can't read images). bolsagro.yml robot does NOT exist in the repo (2026-12-07).
- Blocked/permission-gated from agent (2026-12-07): bcn.gob.ni, salelporvenir.com, tradingeconomics.com.
- Leche: last farm-gate data C$57/galón Pacífico (Divergentes, 6 feb 2026). Nothing newer online.
- 2026-12-10: Bolsagro WebFetch failed (permission not answered in unattended run) — not a site block; retry next run. Brownfield Dec 4 URL also failed that way.
- Not Nicaraguan: agricolaelgranjero.com (El Granjero S.A., Guatemala, prices in quetzales) — ignore for NI prices.
- Brent settle: thelibraryestate.com daily 'Futures & Options — Market Report' cites Reuters settles. Also mlq.ai news (cites Reuters, gives Brent+WTI settles and prior-week settle) — used 2026-12-14.
- MIFIC weekly report comes out Monday afternoon (Canal 4 ~3:45 pm): a Monday-morning run only gets the previous Monday's prices. Canal 4 7 dic: maíz 10.47, frijol rojo 31.27 'sin cambio' (conflicts with 30.47 published 30 nov — source inconsistency). Radio Nicaragua dated the same report 8 dic.
- 2026-12-14: Bolsagro ganado page opened on retry after a WebSearch surfaced the URL; pages 58/59/60 failed (permission timeout). Chontaleña still 26 nov (no 3 or 10 dic sale posted). Bolsagro spells 'Novillos de repasto'; we keep 'de repaso' as series id.
- ⭐ 2026-12-17: **BAGSA https://www.bagsa.net/ works** — home page table "Precios promedios a mayoristas" (MIFIC, Managua): maíz blanco and frijol rojo WHOLESALE per qq, weekly, with the previous week. Use it as the primary for maiz/frijol (the old series was retail lb × 100); MIFIC retail is only the range top. No sorghum/soy/inputs there.
- Monday MIFIC report on time: radiolaprimerisima.com (14 dic: maíz 11.20/lb, frijol 31.93/lb).
- Urea in Nicaragua: Confidencial 28 abr 2026 ~C$2,150/qq (fertilizer; C$1,340 before the Iran war). Nothing newer. Feed-grade: never published.
- Fuel + BCN rate of the day: citrus.com.ni/herramientas/combustibles (INE, weekly). Beef export average: La Prensa 15 dic (BCN, ene–oct US$7,100/t) — laprensani.com fetchable now.
- Futures when Brownfield fails: profarmer.com "After the Bell" and gx94radio.com closing prices. Compare the same contract month only.
- When the source/market of an item changes, set prev_usd_kg from the NEW source or null: the app turns it into a % badge.
- Encuentra24 "alimentos" category: only silage at C$160 (Carazo, unit and date not given). Old milk prices that resurface: VosTV and Confidencial, Feb 2024 (C$16.50–18/L) — not current.
- 2026-12-21: Bolsagro ganado opened after a WebSearch surfaced the URL (again): La Chontaleña 17 dic posted (3 and 10 dic never posted). bagsa.net + Brownfield Dec 11 refused (permission timeout). ProFarmer 'After the Bell' archive pages give year-ago closes (e.g. 19 dic 2025) for chg_y. EnergyNow weekly oil wrap gives Brent settle + weekly %. Chief 17 dic: for unpublished items use `call_list` in prices.json instead of re-searching.
- 2026-12-24: Trick that works: WebSearch with allowed_domains ["bolsagro.com.ni"] / ["bagsa.net"] surfaces the URL, then WebFetch opens it (first try without search timed out). BAGSA updates the table ~1 week late (24 dic showed 7–13 dic). Brownfield 2026 pages refuse fetch (client_error); Pro Farmer "After the Bell" daily gives all closes (soymeal = MARCH contract, not Jan). Year-ago closes: siouxcountyradio.com/brownfield-ag/closing-grain-and-livestock-futures-<month>-<d>-2025/. MIFIC detalle now on radiolaprimerisima.com (14 and 23 dic articles; compare vs previous day, not week). Bolsagro still 17 dic on 24 dic (24 dic is a holiday-week sale).
- 2026-12-28: Brownfield 2026 closing page opened again (Dec 24). Year-ago fallback: siouxcountyradio Brownfield mirror (Dec 23 2025 teaser, no milk). Brent: nationthailand.com (Reuters settles). DTN weekly fertilizer URL 2026/12/23/fertilizer-prices-continue-mostly. Christmas week: no La Chontaleña sale posted for 24 dic, BAGSA not refreshed, MIFIC no report found. Agent has no phone: unpublished items only via R (call_list).
## Supplier directory (businesses only)
- GuiagroNicaragua, Ciudad Sandino — granos y harinas (maíz, sorgo, soya, harina de soya, maní). WhatsApp (505) 8379-4267, ventas@guiagronicaragua.com
- Disagro Nicaragua — sal mineralizada 4/6/8%. +505 2249-1640
- Sal Industrial El Porvenir, Km 63 vieja León–Managua — sal 100 lb; 2026 price PDF on site (open next run). +505 7825-7200
- Sal El Bendecido, El Tamarindo — sal para animales 50/100 lb. +505 8959-8501
- CASUR, Potosí, Rivas — produce melaza. +505 2563-7010 ext.186
- To check: Concentrados La Soya (lasoya.net), Cargill Nicaragua, Agrovesa, Agroalsa, Solprosa (Facebook)
## Seasonal patterns
- Nicaragua grain seasons: primera (May–Aug), postrera (Sep–Dec), apante (Dec–Mar). Prices usually soften after harvests — 2026 confirmed: MIFIC maíz blanco −21% from Aug (14.67) to late Nov (11.60) despite El Niño. Kept falling to 10.47 on 8 dic (−29% vs Aug). Bottom reached: wholesale BAGSA turned up +2.6% in 7–13 dic (C$1,068/qq) → buy maize for the dry season in December, before the apante gap.
- Christmas/New Year weeks: Nicaraguan sources (Bolsagro auctions, BAGSA, MIFIC) pause or lag; expect fresh NI data only from the 2nd week of January.

## Cattle auctions — sin datos recientes (2026-12-04)
- La Chontaleña (Juigalpa, sales Thursdays), Nandaime, Camoapa, Muy Muy, Matiguás, Nueva Guinea, Rivas, El Rama, Boaco, Chinandega: no online results ≤21 days. They publish on Facebook (blocked to fetch). hatopro.com: blocked.
- ✅ 2026-12-04: **Bolsagro works via WebFetch** and is R's chosen reference — https://bolsagro.com.ni/estadisticas/precios-nacionales/288-precios-de-ganado-en-subastas-y-mataderos.html posts La Chontaleña weekly ranges (Thursday sale; 26 nov 2026 loaded). Unit not written → C$/kg live weight by price level. Bolsagro also posts daily image tables: 59-precios-agropecuarios.html (mayorista/minorista/pecuarios) and 60-insumos-agropecuarios.html (insumos, 3 dic 2026).
- Context 2026: El Niño drought Sep–Nov pushed thin/cull cows to auctions (Corredor Seco 1,700–1,800 head vs ~1,000); beef export price ~US$7.20/kg Jan–Sep (+12.5%).
- 2026-12-07: Bolsagro still shows La Chontaleña 26 nov on Monday 7 dic — the Thursday sale seems to be posted with >1 week lag; check again Thursday.
## Mataderos (2026-12-08)
- No plant (Nuevo Carnic, San Martín, Macesa, Novaterra, Condega) publishes live-weight prices; MAG/BCN/CANICARNE don't either. Last press figure: Faganic Aug 2022 C$144/kg canal caliente (vostv.com.ni). Use La Chontaleña (Bolsagro) as proxy + export parity check (US$/t FOB × ~0.37 boneless yield × fx).
- el19digital.com, laprensani.com, hatopro.com: not fetchable from the agent.
- Fertilizer/minerals per qq in NI: not published online; last public: Confidencial 22 mar 2026 (formula ~US$50/qq, DAP +US$7). Quote suppliers: RAMAC 2253-8320 (Corinto plant), Disagro 2249-1640 / Corinto 2342-5124, Formunica 2268-7041.
