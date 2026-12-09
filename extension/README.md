# R∞ Robot (Chrome extension) — Encuentra24 → data/market.json

Source of truth for the extension that runs on R's Mac. If the folder on the Mac is ever deleted, download
`extension/r-robot.zip` (or this folder) again and load it: Chrome → `chrome://extensions` → Developer mode → **Load unpacked**.
Keep it in `~/Documents/Extensions/r-robot` (not Desktop/Downloads).

- Runs 3:15 AM local; catch-up check every 30 min + on Chrome start (if the Mac slept, it runs on wake).
- Writes `data/market.json`, `data/history.json`, `data/status.json` in ONE commit (`Robot: datos YYYY-MM-DD`).
- If it finishes after 7:00 it opens `[RUN] broker — Robot: datos nuevos …` so the Broker re-reads.
- Safety net: if the read looks broken (<30% of yesterday or <50% with price) it does NOT touch market.json; it writes
  `status.json` with `ok:false, err` and `data/robot-debug.json` (page samples) so a Claude session can fix `parse.js` remotely.
- Parser (`parse.js`) finds listings by link pattern `/<category-slug>/<title>/<id>`; class hints + text patterns. Test page: 🧪 Probar.
