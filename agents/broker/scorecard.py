#!/usr/bin/env python3
"""The Broker's scorecard: did my picks turn out to be real deals?

Reads every daily file in data/agents/broker/, R's ratings (data/agents/broker/ratings.json),
real sale prices R logged (data/agents/broker/sales.json) and today's data/market.json.
Writes data/agents/broker/scorecard.json. Run from the repo root:  python3 agents/broker/scorecard.py

A good pick is one that (a) R rates 👍, (b) leaves the market faster than its category's typical exit,
(c) sells near or above our estimate when R logs a real price. Bad: R 👎, duplicate/typo, still sitting
with repeated price cuts after 60+ days.
"""
import json, glob, os, statistics, datetime

FX = 36.62
D = "data/agents/broker"
def load(p, d):
    try: return json.load(open(p))
    except Exception: return d
def usd(o): return o["p"] / FX if o.get("cur") == "NIO" else o["p"]
def days(a, b):
    return (datetime.date.fromisoformat(b) - datetime.date.fromisoformat(a)).days

M = load("data/market.json", {"listings": [], "day": datetime.date.today().isoformat()})
today = M.get("day") or datetime.date.today().isoformat()
by = {o["id"]: o for o in M["listings"]}
ratings = load(f"{D}/ratings.json", {})      # {id: {"r": "up|down|why", "date": "...", "note": "..."}}
sales = load(f"{D}/sales.json", {})          # {id: {"price": 0, "date": "...", "src": "notario|agente|comprador|otro"}}

# market baseline: typical days on market for listings that exited, per category
exit_days = {}
for o in M["listings"]:
    if o.get("a") != 1:
        g = o.get("gd") or o.get("ls")
        if g and o.get("fs"): exit_days.setdefault(o["c"], []).append(days(o["fs"], g))
base = {c: statistics.median(v) for c, v in exit_days.items() if len(v) >= 5}
active_n = {}
for o in M["listings"]: active_n[o["c"]] = active_n.get(o["c"], 0) + 1
exit_rate = {c: len(exit_days.get(c, [])) / n for c, n in active_n.items() if n}

picks = {}
for f in sorted(glob.glob(f"{D}/2*.json")):
    day = os.path.basename(f)[:10]
    x = load(f, {})
    for sec in ("deals", "orphanage", "fincas"):
        for p in x.get(sec, []) or []:
            pid = str(p.get("id"))
            if pid in picks: picks[pid]["times"] += 1; continue
            picks[pid] = {"id": pid, "flagged": day, "section": sec, "title": p.get("title"), "cat": p.get("cat"),
                          "loc": p.get("loc"), "price_flag": p.get("price"), "metric": p.get("metric"), "risk": p.get("risk"), "times": 1}

for pid, p in picks.items():
    o = by.get(pid)
    if not o:
        p["status"] = "unknown"; p["verdict"] = "pending"; continue   # off-robot picks (e.g. RE/MAX)
    p["price_now"] = round(usd(o))
    if p.get("price_flag"):
        p["price_change_pct"] = round((p["price_now"] - float(p["price_flag"])) / float(p["price_flag"]) * 100, 1)
    if o.get("a") == 1:
        p["status"] = "active"; p["days_since_flag"] = days(p["flagged"], today)
    else:
        g = o.get("gd") or o.get("ls")
        p["status"] = "exited"; p["exit_date"] = g; p["days_to_exit"] = days(p["flagged"], g)
        b = base.get(o["c"])
        if b is not None: p["vs_market_days"] = p["days_to_exit"] - b
    r = ratings.get(pid)
    if r: p["r_rating"] = r.get("r")
    s = sales.get(pid)
    if s and s.get("price") and p.get("price_flag"):
        p["sale_vs_ask_pct"] = round((float(s["price"]) - float(p["price_flag"])) / float(p["price_flag"]) * 100, 1)
    # verdict
    v = "pending"
    if p.get("r_rating") == "down": v = "miss"
    elif p.get("r_rating") == "up": v = "hit"
    if p["status"] == "exited" and p.get("vs_market_days") is not None and p["vs_market_days"] < 0 and v != "miss": v = "hit"
    if p["status"] == "active" and p.get("days_since_flag", 0) >= 60 and p.get("price_change_pct", 0) <= -10: v = "miss"
    p["verdict"] = v

P = list(picks.values())
rated = [p for p in P if p.get("r_rating") in ("up", "down")]
decided = [p for p in P if p["verdict"] in ("hit", "miss")]
summary = {
    "updated": today, "picks": len(P),
    "exited": sum(1 for p in P if p["status"] == "exited"),
    "active": sum(1 for p in P if p["status"] == "active"),
    "hits": sum(1 for p in P if p["verdict"] == "hit"), "misses": sum(1 for p in P if p["verdict"] == "miss"),
    "hit_rate": round(100 * sum(1 for p in decided if p["verdict"] == "hit") / len(decided)) if decided else None,
    "r_up_rate": round(100 * sum(1 for p in rated if p["r_rating"] == "up") / len(rated)) if rated else None,
    "r_rated": len(rated), "sales_logged": len(sales),
    "pick_exit_rate": round(100 * sum(1 for p in P if p["status"] == "exited") / len(P)) if P else None,
    "market_exit_rate": round(100 * sum(len(v) for v in exit_days.values()) / max(1, len(M["listings"])), 1),
    "market_median_days_to_exit": base,
}
json.dump({"summary": summary, "picks": sorted(P, key=lambda p: p["flagged"], reverse=True)},
          open(f"{D}/scorecard.json", "w"), ensure_ascii=False, indent=1)
print(json.dumps(summary, ensure_ascii=False))
