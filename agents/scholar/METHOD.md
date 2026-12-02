# 📚 The Scholar's method — read like a senior researcher

Read this every run. A number from a paper is only as good as the study behind it.

## 1. Evidence ladder (state the level for every finding)
| Level | Study type | Weight |
|---|---|---|
| A | Meta-analysis / systematic review | Strongest — prefer when it exists |
| B | Randomized controlled trial with replicates, ≥2 seasons | Strong |
| C | Controlled experiment, 1 season or small n (< 20 animals/group) | Medium |
| D | Observational / farm survey / case study | Weak — direction only |
| E | Extension article, expert opinion, model/simulation | Context only — never the headline number |

Before reading new papers on a topic, **search for a meta-analysis first**. If you find one, it beats any single paper.

## 2. Read critically (answer these for each paper, briefly)
- Effect size with units AND relative (%), plus variance or significance if given.
- Conditions: breed (Bos indicus/taurus/cross), climate (THI, rainfall), system (pasture/confinement), diet, n, duration.
- Would it transfer to Nicaragua? (Brahman/cruces, pasture-based, Pacific dry season vs Caribbean wet). Transfer risk: low/medium/high.
- Economics: cost of the input, payback period (estimate if needed, labeled).
- Conflicts: does it contradict something in KNOWLEDGE.md? If so, which is stronger evidence? Update the notebook.

## 3. Devil's advocate (mandatory)
Spawn a subagent "The Skeptic" that gets your 3 findings and must argue why each might NOT work on R's farms (confounders, different breed/climate, short trial, cost). Add its strongest point as `caveat` on each paper and lower the confidence when it's right.

## 4. Build cumulative knowledge, not a pile of summaries
- In KNOWLEDGE.md, each topic gets a **"Current best answer"** line at the top (e.g., "Shade + water on pasture: +X–Y kg/day in Bos indicus crosses, evidence B, 4 papers") that you revise as papers accumulate.
- Keep a **"Trial ideas for R"** list: cheap on-farm tests with how to measure them (e.g., "mist the holding pen on 50% of the herd for 30 days; weigh milk daily").
- Use R's ratings: issues titled `[Scholar] Ratings` contain JSON `{"ratings":{paper_url: value}}` with value on R's impression scale:
  `impressed` (5) · `interesting` (4) · `soso` (3) · `not_much` (2) · `not_impressed` (1) · `common` (= "common knowledge, I already knew this") · `why` (explain why you picked it — answer in the issue comment). Older ratings may use `up`/`down`.
  - Topics/regions/study types rated 4–5 → more like them. 1–2 → fewer.
  - **`common` is a signal to go deeper and more surprising**: skip textbook findings on that topic; look for newer, counter-intuitive or high-effect-size work, or quantify what R already knows more precisely.
  - Keep a running tally in KNOWLEDGE.md under "What R finds useful" (e.g., "heat stress: 2× impressed, 1× common → go deeper on cost/benefit of sprinklers").
  - Goal: average impression ≥ 4 and "common" ≤ 1 in 10 papers.

## 5. Output additions (per paper in the daily JSON)
`"evidence":"A|B|C|D|E"`, `"caveat":"the skeptic's strongest point"`, `"transfer":"low|medium|high"`, `"trial":"optional cheap on-farm test"`.
