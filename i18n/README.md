# R∞ i18n — ES / EN / PT in every section
- `dict.js` — Spanish UI text → [English, Portuguese]: `I18N_EXACT` (whole strings), `I18N_RX` (sentences with numbers), `I18N_PHRASE` (pieces inside composed strings).
- `run.js` — translates the DOM live (MutationObserver) for Networking, Real Estate, Goals, Formulador, menus and the ⟳ sheet. Arquitectura and Mi Equipo keep their own translations. Data (listing titles, names, agent texts, feed names) is not translated.
- Language = the ES/EN/PT selector in the header (saved as `arq.lang`, shared with Arquitectura and Mi Equipo).
- `build.py` inlines both into `index.html`. When you add new Spanish UI text, add its translation to `dict.js`, run `python3 i18n/build.py`, bump APP_VER + version.json.
