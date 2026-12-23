# 💉 Sanidad — vaccine / parasite / growth calendar per cattle group
- `ui.js` — product library (LIB, with sources), scheduling engine (`simulate`), screens. Own ES/EN/PT via `T()`; container is `data-notr`.
- `ui.css` — styles. `build.py` inlines both into `index.html`: run `python3 vac/build.py`, then bump APP_VER + version.json.
- Data stays on the device: localStorage `vac.v1` (groups, plan per group, custom products, log).
- Rules: group + product → last date + every X months; close jobs on the same farm are pulled EARLIER (never later) into one work day; boosters are never pulled earlier.
- Legal (Nicaragua, IPSA Res. 042-2023): injectable avermectins above 1% are banned in food animals; anabolics banned for growth in SSPB farms. Never suggest ivermectin 3.15% here.
