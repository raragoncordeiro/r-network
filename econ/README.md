# 📊 Economía — 3 charts a day
- `collect.py` — runs in GitHub Actions (`.github/workflows/economia.yml`, ~6:23 am New York + a retry). Official open data only: US Treasury, BLS, ECB, Banco Central do Brasil, World Bank (Pink Sheet + indicators). Picks one chart per slot (M markets, F farm, C countries): new data, big moves and long-unseen series win. Writes `data/econ/days.json` (60 days).
- `ui.js` / `ui.css` — the section; `python3 econ/build.py` inlines them into index.html, then bump APP_VER + version.json. Reads days.json from raw.githubusercontent (robot commits do not rebuild Pages).
- Trading Economics tab: their real posts through X's official embed (`data/econ/posts.json` = shared list, localStorage `econ.posts` = links R pastes). Never copy or rehost their images, and no scraping of X.
- 📸 turns one of our own charts into a PNG to share.
