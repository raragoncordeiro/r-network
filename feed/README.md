# 🧪 Formulador — port of R's "Creador de Mineral Max v2.4" (BR-CORTE 2023)

- `brcorte.js` — engine: Calculadora + Cálculos (`req`), Mineral sheet (`mix`), Concentrado sheet (`plan`), least-cost optimizer (`optimize`). Pure JS, also runs in Node.
- `ui.js` — the two screens in the app: **1 · Exigencia** (Paso 1–4 → resultado) and **2 · Mineral** (mezcla, meta, reglas, pasto, balance mineral + sugerencias, niveles de garantía, aminoácidos, precios de The Buyer).
- `../data/feed/alimentos.json` — the workbook's ALIMENTOS base (250 foods, DM basis).
- `build.py` — inlines engine + UI into `index.html` (between FEED-START/FEED-END). Edit the files here, then run `python3 feed/build.py` and bump APP_VER + version.json.

Verified 2026-12-04 against the workbook recalculated by LibreOffice: 7 scenarios (cebuino/cruzado leche confinamiento/cruzado carne, vaca primípara y multípara, ternero <150 kg y >150 kg), 1,701 values compared, 0 differences.
