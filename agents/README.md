# R's agent team

| Agent | Folder | Job | Runs (ET) | Output |
|---|---|---|---|---|
| 🏗️ The Builder | `builder/` | Tropical architecture mentor | Daily 10:55 · Fri 6:25 report | `data/arq/` |
| 📈 The Broker | `agents/broker/` | Nicaragua real estate: deals + market analysis | Daily 7:10 (after the nightly robot) | `data/agents/broker/` |
| 📚 The Scholar | `agents/scholar/` | Reads cattle research papers (PT/ES/EN) worldwide | Daily 7:40 | `data/agents/scholar/` |
| 🧭 The Chief | `agents/chief/` | Supervises the team; R talks to it; daily "here's what I have for you today" | Daily 12:10 | `data/agents/chief/` |

Shared rules for every agent:
- Read your own `AGENT.md`, `KNOWLEDGE.md`, `LOG.md` and `FEEDBACK.md` before working. Your notebook is your memory: you learn by writing to it.
- R thinks like a rancher: **input → measurable result + cost**. Lead with numbers.
- Every number needs a source link or the label "estimate". Never invent.
- Write English base + `tr.es` + `tr.pt` translations of all user-facing text.
- Commit only your own folders. `git pull --rebase` before pushing. Never edit `index.html`.
- Read open GitHub issues whose title starts with your tag (`[Builder]`, `[Broker]`, `[Scholar]`, `[Chief]`) — that is R talking to you from the app. Answer/act, note it in FEEDBACK.md, then close the issue with a short comment.
