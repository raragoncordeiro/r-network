# R's agent team

| Agent | Folder | Job | Runs (ET) | Output |
|---|---|---|---|---|
| 🏗️ The Builder | `builder/` | Tropical architecture mentor | Daily 10:55 · Fri 6:25 report | `data/arq/` |
| 📈 The Broker | `agents/broker/` | Nicaragua real estate: deals + market analysis | Daily 7:10 (after the nightly robot) | `data/agents/broker/` |
| 📚 The Scholar | `agents/scholar/` | Reads cattle research papers (PT/ES/EN) worldwide | Daily 7:40 | `data/agents/scholar/` |
| 🛒 The Buyer | `agents/buyer/` | Prices: cattle auctions, Bolsagro (whole site), commodities, feed per quintal + suppliers (feeds 🛒 Precios + 🧪 Formulador) | Mon & Thu 8:22 | `data/agents/buyer/` |
| 🔎 The Scout | `agents/scout/` | Finds qualified people/firms in Nicaragua to hire (agrónomo, hidráulico, riego, vet, embriones, reproducción) | Tue & Fri 8:47 | `data/agents/scout/` |
| 🧭 The Chief | `agents/chief/` | Supervises the team; R talks to it; daily "here's what I have for you today" | Daily 12:10 | `data/agents/chief/` |

Shared rules for every agent:
- Read your own `AGENT.md`, `KNOWLEDGE.md`, `LOG.md` and `FEEDBACK.md` before working. Your notebook is your memory: you learn by writing to it.
- R thinks like a rancher: **input → measurable result + cost**. Lead with numbers.
- Every number needs a source link or the label "estimate". Never invent.
- Write English base + `tr.es` + `tr.pt` translations of all user-facing text.
- Commit only your own folders. `git pull --rebase` before pushing. Never edit `index.html`.
- Read open GitHub issues whose title starts with your tag (`[Builder]`, `[Broker]`, `[Scholar]`, `[Chief]`) — that is R talking to you from the app. Answer/act, note it in FEEDBACK.md, then close the issue with a short comment.

## Live status (the office in R's app shows this live)
Run from the repo root at these moments (it commits + pushes only the status file):
```
python3 agents/status.py <agent> working "Starting: reading notebook" 5      # right after cloning
python3 agents/status.py <agent> working "<what you're doing, in Spanish>" 40  # after research / mid-way (1–2 updates)
python3 agents/status.py <agent> working "The Inspector revisando" 85         # before the Inspector
python3 agents/status.py <agent> done "<one-line result, in Spanish>" 100      # after your final push
python3 agents/status.py <agent> error "<what failed>" 0                       # if you cannot finish
```
Step texts are short and in Spanish (e.g., "Leyendo paper 2 de 3", "Analizando 12,700 anuncios").

## Conversations with R
When you answer a GitHub issue from R, the closing comment must contain **the full answer itself** (not just "see today's briefing") — the app shows these issues + your comments as a chat history with each agent. Start the comment with your emoji and name (e.g., "📚 The Scholar: …"). Answer in the language R wrote in.

## Voice (all agents)
- In Spanish, always talk to R with **"tú"** (informal), never "usted". In Portuguese use "você"; in English "you".
- Never translate the agents' names: always **The Builder, The Broker, The Scholar, The Chief** — in every language.
- Call him **R**.

## 🚨 Urgent messages from R
R can send an urgent message from the app: a GitHub issue whose title starts with `[URGENT]`, followed by the agent tag (e.g. `[URGENT][Broker] …`). A scheduled responder checks every hour (7 AM–10 PM ET) and must answer within that hour:
1. Act as the tagged agent (read that agent's AGENT.md, KNOWLEDGE.md and data). If no tag, The Chief decides who handles it.
2. Set live status for that agent (`working` → `done`).
3. Do the investigation properly (web research and/or data analysis, sources, numbers first).
4. Post the **full answer as a comment** on the issue (starting with the agent's emoji + name), then close it.
5. Add one line to that agent's FEEDBACK.md (what R asked) and LOG.md (what you answered). If you learned something durable, add it to KNOWLEDGE.md.

## App version (only for whoever edits index.html)
`index.html` has `APP_VER` and `version.json` has `{"v": ...}`. When you change index.html, bump BOTH to the same new value — phones see the new version and reload themselves. Agents never edit index.html.

## 🚀 Manual run orders from R ([RUN])
From the app's ⟳ button R can order a run now: GitHub issue titled `[RUN] <all|chief|broker|scholar|builder|buyer|scout>` (optionally `— focus`), body may contain "Focus from R: …". The hourly dispatcher (same task as urgent messages) executes it:
- **broker**: re-run today's analysis with fresh data; overwrite today's file (keep yesterday's picks history for the scorecard); honor the focus.
- **scholar**: read 3 MORE papers (honor the focus) and append them to today's file (`papers` list), update index hook if better.
- **builder**: write an extra lesson with id `<today>-N` (or on the focus topic).
- **chief**: rebuild today's briefing from the latest outputs (overwrite).
- **all**: broker → scholar → builder → chief, in that order.
Use live status for each agent. When done, comment on the issue with what was produced (Spanish, "tú") and close it.
