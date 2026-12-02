#!/usr/bin/env python3
"""The Broker — duplicate cluster map (prep item 2026-12-02, R's issue #4).

Usage: python3 agents/broker/dedupe.py [YYYY-MM-DD]
Reads data/market.json + data/agents/broker/<date>.json (default: newest daily file)
Writes data/agents/broker/clusters.json:
  summary  — exact clusters per category (same cat, price rounded to $1k, m2 rounded to 10, bd)
  picks    — for every pick (deals/orphanage/fincas): its exact copies and 'near' copies
             (same cat, same bd when both known, m2 within ±3%, price within ±15%),
             with seller, loc and the price range of the cluster.
Photos cannot be compared from the run (photo host blocked) — clusters are
statistical evidence, not proof. Ask the agent before calling two listings one house.
"""
import json, sys, glob, os
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
NIO = 36.62
m = json.load(open(os.path.join(ROOT, 'data/market.json')))
L = [x for x in m['listings'] if x.get('a') == 1]
byid = {x['id']: x for x in m['listings']}

if len(sys.argv) > 1:
    day = sys.argv[1]
else:
    files = sorted(f for f in glob.glob(os.path.join(ROOT, 'data/agents/broker/2*.json')))
    day = os.path.basename(files[-1])[:10]
d = json.load(open(os.path.join(ROOT, f'data/agents/broker/{day}.json')))

def usd(x):
    return x['p'] / NIO if x.get('cur') == 'NIO' else x['p']

def key(x):
    if not x.get('m2') or not x.get('p'):
        return None
    return (x['c'], round(usd(x) / 1000), round(x['m2'] / 10), x.get('bd'))

exact = defaultdict(list)
for x in L:
    k = key(x)
    if k:
        exact[k].append(x['id'])

summary = {}
for k, ids in exact.items():
    s = summary.setdefault(k[0], {'with_m2': 0, 'clusters': 0, 'extra_copies': 0})
    s['with_m2'] += len(ids)
    if len(ids) > 1:
        s['clusters'] += 1
        s['extra_copies'] += len(ids) - 1
for s in summary.values():
    s['dup_share_pct'] = round(100 * s['extra_copies'] / s['with_m2'], 1) if s['with_m2'] else 0

def near(x):
    P, M = usd(x), x.get('m2')
    out = []
    if not M:
        return out
    for y in L:
        if y['id'] == x['id'] or y['c'] != x['c'] or not y.get('m2'):
            continue
        if abs(y['m2'] - M) / M > 0.03 or abs(usd(y) - P) / P > 0.15:
            continue
        if x.get('bd') and y.get('bd') and x['bd'] != y['bd']:
            continue
        out.append({'id': y['id'], 'price': round(usd(y)), 'm2': y['m2'], 'bd': y.get('bd'),
                    'ba': y.get('ba'), 'loc': y.get('loc'), 'sel': y.get('sel'),
                    'same_loc': y.get('loc') == x.get('loc'), 'fs': y.get('fs')})
    return out

picks = []
for sec in ('deals', 'orphanage', 'fincas'):
    for p in d.get(sec, []):
        x = byid.get(p['id'])
        if not x:
            picks.append({'id': p['id'], 'section': sec, 'missing': True})
            continue
        k = key(x)
        ex = [i for i in exact.get(k, []) if i != x['id']] if k else []
        nr = near(x)
        same = [n for n in nr if n['same_loc']]
        prices = [n['price'] for n in same] + [round(usd(x))]
        picks.append({'id': x['id'], 'section': sec, 'loc': x.get('loc'), 'price': round(usd(x)),
                      'm2': x.get('m2'), 'bd': x.get('bd'), 'ba': x.get('ba'), 'sel': x.get('sel'),
                      'exact_copies': ex, 'near_same_loc': same,
                      'near_other_loc': len(nr) - len(same),
                      'cluster_price_range': [min(prices), max(prices)],
                      'is_cheapest_copy': round(usd(x)) == min(prices)})

out = {'date': day, 'market_updated': m.get('updated'),
       'rule': 'exact = cat + price $1k + m2/10 + bd; near = same cat & bd, m2 ±3%, price ±15%',
       'summary': summary, 'picks': picks}
json.dump(out, open(os.path.join(ROOT, 'data/agents/broker/clusters.json'), 'w'), ensure_ascii=False, indent=1)
for p in picks:
    if p.get('missing'):
        print(p['id'], 'MISSING (left the market?)'); continue
    print(f"{p['section']:9} {p['id']} {p['loc']} ${p['price']:,} m2={p['m2']} exact={len(p['exact_copies'])} "
          f"near_same_loc={len(p['near_same_loc'])} range=${p['cluster_price_range'][0]:,}-{p['cluster_price_range'][1]:,} "
          f"cheapest={p['is_cheapest_copy']}")
print({k: v for k, v in summary.items() if k in ('casas', 'fincas', 'terrenos', 'apartamentos')})
