"""R∞ Economía — picks 3 charts a day from official open data (no keys, no scraping of private sites).
Slots: M = markets & world · F = farm & food · C = countries compared. Output: data/econ/days.json (last 60 days)."""
import csv, io, json, os, re, sys, statistics as st, urllib.request, datetime as D
from zoneinfo import ZoneInfo
OUT = 'data/econ/days.json'; NOW = D.datetime.now(ZoneInfo('America/New_York')); TODAY = NOW.date().isoformat(); Y = NOW.year
def get(u, data=None, hdr=None, t=60):
    r = urllib.request.Request(u, data=data, headers={'User-Agent': 'Mozilla/5.0 (r-network daily charts; github.com/raragoncordeiro/r-network)', **(hdr or {})})
    return urllib.request.urlopen(r, timeout=t).read()
CAND, ERR = [], []
def add(id, slot, name, unit, pts, src, url, freq, why, kind='line', dec=2, **k):
    pts = [[d, round(float(v), 6)] for d, v in pts if v is not None]
    if len(pts) < 5: ERR.append(f'{id}: only {len(pts)} points'); return
    CAND.append(dict(id=id, slot=slot, name=name, unit=unit, pts=pts, src=src, url=url, freq=freq, why=why, kind=kind, dec=dec, **k))
def yoy(p): m = dict(p); return [[d, (v / m[q] - 1) * 100] for d, v in p if (q := f'{int(d[:4]) - 1}{d[4:]}') in m and m[q]]

def treasury():
    rows = {}
    for y in (Y - 1, Y):
        t = get(f'https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/{y}/all?type=daily_treasury_yield_curve&field_tdr_date_value={y}&page&_format=csv').decode('utf-8-sig')
        for r in csv.DictReader(io.StringIO(t)):
            m, d, yy = r['Date'].split('/'); rows[f'{yy}-{m.zfill(2)}-{d.zfill(2)}'] = r
    k = sorted(rows)[-260:]; f = lambda c: [[d, float(rows[d][c])] for d in k if rows[d].get(c)]
    u = 'https://home.treasury.gov/resource-center/data-chart-center/interest-rates/TextView?type=daily_treasury_yield_curve'; s = 'US Treasury'
    add('us10y', 'M', ['Tasa del bono de EE.UU. a 10 años', 'US 10-year Treasury yield', 'Juros do título dos EUA de 10 anos'], '%', f('10 Yr'), s, u, 'd', ['Marca el costo de casi todo préstamo: casa, carro y fincas.', 'It sets the cost of almost every loan: house, car and farm.', 'Define o custo de quase todo empréstimo: casa, carro e fazenda.'])
    a, b = dict(f('10 Yr')), dict(f('2 Yr'))
    add('us10y2y', 'M', ['Diferencia entre bonos de 10 y 2 años', '10-year minus 2-year Treasury yield', 'Diferença entre títulos de 10 e 2 anos'], ' pp', [[d, a[d] - b[d]] for d in k if d in a and d in b], s, u, 'd', ['Bajo cero suele avisar de una recesión.', 'Below zero has often warned of a recession.', 'Abaixo de zero costuma avisar de recessão.'], zero=1)
    add('us3m', 'M', ['Tasa de EE.UU. a 3 meses', 'US 3-month Treasury yield', 'Juros dos EUA de 3 meses'], '%', f('3 Mo'), s, u, 'd', ['Es lo que paga el efectivo guardado sin riesgo.', 'It is what idle cash earns with no risk.', 'É o que o dinheiro parado rende sem risco.'])
def ecb():
    t = get(f'https://data-api.ecb.europa.eu/service/data/EXR/D.USD+BRL+CNY+MXN.EUR.SP00.A?startPeriod={Y-1}-{NOW:%m}-01&format=csvdata').decode()
    m = {}
    for r in csv.DictReader(io.StringIO(t)):
        if r['OBS_VALUE'] not in ('', 'NaN'): m.setdefault(r['CURRENCY'], {})[r['TIME_PERIOD']] = float(r['OBS_VALUE'])
    s, u = 'European Central Bank', 'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html'; e = m['USD']
    add('eurusd', 'M', ['Euro en dólares', 'Euro in dollars', 'Euro em dólares'], ' US$', sorted(e.items()), s, u, 'd', ['Dólar fuerte abarata lo que EE.UU. importa y encarece lo que exporta.', 'A strong dollar makes US imports cheaper and exports dearer.', 'Dólar forte barateia o que os EUA importam e encarece o que exportam.'], dec=3)
    for c, n, w in (('BRL', ['Dólar en reales de Brasil', 'US dollar in Brazilian reais', 'Dólar em reais'], ['Real débil = maquinaria, genética y carga de Brasil más baratas en dólares.', 'Weak real = Brazilian machinery, genetics and cargo cheaper in dollars.', 'Real fraco = máquinas, genética e carga do Brasil mais baratas em dólar.']),
                    ('CNY', ['Dólar en yuanes de China', 'US dollar in Chinese yuan', 'Dólar em yuans'], ['Mueve el precio de lo que viene de China: bombas, equipo, contenedores.', 'It moves the price of Chinese goods: pumps, equipment, containers.', 'Mexe no preço do que vem da China: bombas, equipamentos, contêineres.']),
                    ('MXN', ['Dólar en pesos mexicanos', 'US dollar in Mexican pesos', 'Dólar em pesos mexicanos'], ['Termómetro de confianza en América Latina.', 'A thermometer of confidence in Latin America.', 'Termômetro da confiança na América Latina.'])):
        add('usd' + c.lower(), 'M', n, ' ' + c, [[d, m[c][d] / e[d]] for d in sorted(m[c]) if d in e], s, u, 'd', w)
def bcb():
    s, u = 'Banco Central do Brasil', 'https://www.bcb.gov.br/estabilidadefinanceira/historicotaxasjuros'
    q = lambda n: [['-'.join(r['data'].split('/')[::-1]), float(r['valor'])] for r in json.loads(get(f'https://api.bcb.gov.br/dados/serie/bcdata.sgs.{n}/dados?formato=json&dataInicial=01/01/{Y-4}&dataFinal={NOW:%d/%m/%Y}'))]
    p = {}
    for d, v in q(432):
        if d <= TODAY: p[d[:7]] = v
    add('selic', 'M', ['Tasa Selic de Brasil', 'Brazil Selic interest rate', 'Taxa Selic'], '%', sorted(p.items()), s, u, 'm', ['Con la Selic alta, el crédito rural en Brasil sale caro.', 'With a high Selic, rural credit in Brazil is expensive.', 'Com Selic alta, o crédito rural fica caro.'], kind='step')
    add('ipca', 'M', ['Inflación de Brasil (12 meses)', 'Brazil inflation (12 months)', 'Inflação do Brasil (12 meses)'], '%', [[d[:7], v] for d, v in q(13522)], s, 'https://www.bcb.gov.br/controleinflacao/historicometas', 'm', ['Cuánto subieron los precios en un año.', 'How much prices rose in a year.', 'Quanto os preços subiram em um ano.'])
def bls():
    ids = ['CUUR0000SA0', 'LNS14000000', 'CES0000000001', 'APU0000703112', 'APU0000709112', 'APU0000708111', 'CUUR0000SAF11']
    j = json.loads(get('https://api.bls.gov/publicAPI/v1/timeseries/data/', json.dumps({'seriesid': ids, 'startyear': str(Y - 6), 'endyear': str(Y)}).encode(), {'Content-Type': 'application/json'}))
    if j['status'] != 'REQUEST_SUCCEEDED': raise RuntimeError(str(j.get('message')))
    S = {}
    for x in j['Results']['series']: S[x['seriesID']] = sorted([[f"{o['year']}-{o['period'][1:]}", float(o['value'].replace(',', ''))] for o in x['data'] if o['period'][0] == 'M' and o['period'] != 'M13' and re.match(r'^[\d.,]+$', o['value'])])
    s = 'US Bureau of Labor Statistics'; u = lambda i: 'https://data.bls.gov/timeseries/' + i
    A = lambda i, *a, **k: add(*a, src=s, url=u(i), freq='m', **k)
    A(ids[0], 'uscpi', 'M', ['Inflación de EE.UU. (12 meses)', 'US inflation (12 months)', 'Inflação dos EUA (12 meses)'], '%', yoy(S[ids[0]])[-48:], why=['Decide si la Fed baja o sube las tasas.', 'It decides whether the Fed cuts or raises rates.', 'Decide se o Fed corta ou sobe os juros.'], dec=1)
    A(ids[1], 'usunemp', 'M', ['Desempleo en EE.UU.', 'US unemployment rate', 'Desemprego nos EUA'], '%', S[ids[1]][-48:], why=['Si sube rápido, la economía se está frenando.', 'If it rises fast, the economy is slowing.', 'Se sobe rápido, a economia está freando.'], dec=1)
    p = S[ids[2]]; nx = lambda a, b: (int(b[:4]) - int(a[:4])) * 12 + int(b[5:]) - int(a[5:]) == 1
    A(ids[2], 'usjobs', 'M', ['Empleos nuevos en EE.UU. por mes', 'New US jobs per month', 'Novos empregos nos EUA por mês'], 'k', [[b[0], b[1] - a[1]] for a, b in zip(p, p[1:]) if nx(a[0], b[0])][-24:], why=['El dato que más mueve las bolsas cada mes.', 'The number that moves stocks most each month.', 'O dado que mais mexe com as bolsas no mês.'], kind='bars', dec=0)
    A(ids[3], 'usbeefret', 'F', ['Carne molida en el súper de EE.UU.', 'Ground beef in US stores', 'Carne moída no mercado dos EUA'], ' US$/lb', S[ids[3]][-60:], why=['Mira cuánto paga el cliente final por la carne.', 'See what the final customer pays for beef.', 'Veja quanto o cliente final paga pela carne.'])
    A(ids[4], 'usmilkret', 'F', ['Leche en el súper de EE.UU. (galón)', 'Milk in US stores (gallon)', 'Leite no mercado dos EUA (galão)'], ' US$', S[ids[4]][-60:], why=['Un galón son 3.8 litros: compáralo con lo que te pagan por litro.', 'A gallon is 3.8 liters: compare with what you are paid per liter.', 'Um galão são 3,8 litros: compare com o que te pagam por litro.'])
    A(ids[6], 'usfood', 'F', ['Inflación de la comida en EE.UU.', 'US grocery inflation', 'Inflação dos alimentos nos EUA'], '%', yoy(S[ids[6]])[-48:], why=['Si sube, el que vende comida cobra más.', 'When it rises, whoever sells food charges more.', 'Quando sobe, quem vende comida cobra mais.'], dec=1)
def pink():
    import openpyxl
    h = get('https://www.worldbank.org/en/research/commodity-markets').decode('utf-8', 'ignore'); m = re.search(r'https://thedocs\.worldbank\.org/[^"\']+CMO-Historical-Data-Monthly\.xlsx', h)
    if not m: raise RuntimeError('Pink Sheet link not found')
    wb = openpyxl.load_workbook(io.BytesIO(get(m[0], t=120)), read_only=True, data_only=True); R = [list(r) for r in wb['Monthly Prices'].iter_rows(values_only=True)]
    i0 = next(i for i, r in enumerate(R) if r[0] and re.match(r'^\d{4}M\d\d$', str(r[0]))); H = {}
    for r in R[:i0]:
        for c, v in enumerate(r):
            if c and v and c not in H and not str(v).strip().startswith('('): H[c] = str(v).strip().strip('* ').lower()
    def ser(n):
        c = [c for c, v in H.items() if v == n.lower()]
        if len(c) != 1: ERR.append(f'pink column {n}: {len(c)} matches'); return []
        return [[str(r[0]).replace('M', '-'), float(r[c[0]])] for r in R[i0:] if r[0] and isinstance(r[c[0]], (int, float))][-60:]
    s, u = 'World Bank Pink Sheet', 'https://www.worldbank.org/en/research/commodity-markets'
    A = lambda *a, **k: add(*a, src=s, url=u, freq='m', **k)
    F = lambda es, en, pt: [es, en, pt]
    co, so, be = ser('Maize'), ser('Soybean meal'), ser('Beef')
    A('corn', 'F', F('Maíz', 'Corn', 'Milho'), ' US$/t', co, why=F('Tu mezcla lleva maíz: si baja, compra adelantado.', 'Your mix uses corn: when it drops, buy ahead.', 'Sua mistura leva milho: se cai, compre antes.'), dec=0)
    A('soymeal', 'F', F('Harina de soya', 'Soybean meal', 'Farelo de soja'), ' US$/t', so, why=F('Es la proteína más usada en el concentrado.', 'It is the most used protein in concentrate.', 'É a proteína mais usada no concentrado.'), dec=0)
    A('beef', 'F', F('Carne de res mundial', 'World beef price', 'Carne bovina mundial'), ' US$/kg', be, why=F('Marca hacia dónde va el precio del novillo.', 'It shows where the steer price is heading.', 'Mostra para onde vai o preço do boi.'))
    b = dict(be); A('beefcorn', 'F', F('Kilos de maíz que compra 1 kg de carne', 'Kg of corn that 1 kg of beef buys', 'Kg de milho que 1 kg de carne compra'), ' kg', [[d, b[d] / (v / 1000)] for d, v in co if d in b], why=F('Más alto = mejor momento para engordar con grano.', 'Higher = better time to finish cattle on grain.', 'Mais alto = melhor hora para engordar com grão.'), dec=1)
    A('urea', 'F', F('Urea', 'Urea', 'Ureia'), ' US$/t', ser('Urea'), why=F('Abono del pasto y proteína barata del verano.', 'Pasture fertilizer and cheap dry-season protein.', 'Adubo do pasto e proteína barata da seca.'), dec=0)
    A('dap', 'F', F('Fertilizante DAP', 'DAP fertilizer', 'Fertilizante DAP'), ' US$/t', ser('DAP'), why=F('El fósforo para sembrar pasto nuevo.', 'The phosphorus for planting new pasture.', 'O fósforo para plantar pasto novo.'), dec=0)
    A('cocoa', 'F', F('Cacao', 'Cocoa', 'Cacau'), ' US$/kg', ser('Cocoa'), why=F('El techo de lo que te pueden pagar por tu cacao.', 'The ceiling for what you can be paid for your cocoa.', 'O teto do que podem pagar pelo seu cacau.'))
    A('coffee', 'F', F('Café arábica', 'Arabica coffee', 'Café arábica'), ' US$/kg', ser('Coffee, Arabica'), why=F('Una de las mayores exportaciones de Nicaragua.', 'One of Nicaragua\'s largest exports.', 'Uma das maiores exportações da Nicarágua.'))
    A('sugar', 'F', F('Azúcar', 'Sugar', 'Açúcar'), ' US$/kg', ser('Sugar, world'), why=F('Cuando sube, la melaza suele encarecerse.', 'When it rises, molasses often gets dearer.', 'Quando sobe, o melaço costuma encarecer.'), dec=3)
    A('peanut', 'F', F('Maní', 'Peanuts', 'Amendoim'), ' US$/t', ser('Groundnuts'), why=F('Si está caro, vende el maní y compra maíz para el ganado.', 'If it is dear, sell the peanuts and buy corn for the cattle.', 'Se está caro, venda o amendoim e compre milho.'), dec=0)
    A('oil', 'M', F('Petróleo Brent', 'Brent crude oil', 'Petróleo Brent'), ' US$/bbl', ser('Crude oil, Brent'), why=F('Mueve el diésel de la finca y el combustible de los barcos.', 'It moves farm diesel and ship fuel.', 'Mexe no diesel da fazenda e no combustível dos navios.'), dec=1)
    A('gold', 'M', F('Oro', 'Gold', 'Ouro'), ' US$/oz', ser('Gold'), why=F('El refugio cuando hay miedo; exportación #1 de Nicaragua.', 'The refuge in times of fear; Nicaragua\'s #1 export.', 'O refúgio quando há medo; exportação nº 1 da Nicarágua.'), dec=0)
    A('copper', 'M', F('Cobre', 'Copper', 'Cobre'), ' US$/t', ser('Copper'), why=F('Sube cuando el mundo construye.', 'It rises when the world is building.', 'Sobe quando o mundo constrói.'), dec=0)
    A('wheat', 'F', F('Trigo', 'Wheat', 'Trigo'), ' US$/t', ser('Wheat, US HRW'), why=F('Su salvado compite con el maíz en la mezcla.', 'Its bran competes with corn in the mix.', 'O farelo compete com o milho na mistura.'), dec=0)
CC = {'NIC': ['Nicaragua'] * 3, 'CRI': ['Costa Rica'] * 3, 'HND': ['Honduras'] * 3, 'GTM': ['Guatemala'] * 3, 'SLV': ['El Salvador'] * 3, 'PAN': ['Panamá', 'Panama', 'Panamá'], 'MEX': ['México', 'Mexico', 'México'], 'COL': ['Colombia', 'Colombia', 'Colômbia'], 'BRA': ['Brasil', 'Brazil', 'Brasil'], 'ARG': ['Argentina'] * 3, 'USA': ['EE.UU.', 'United States', 'EUA']}
def wb():
    I = [('NY.GDP.MKTP.KD.ZG', 'gdpg', ['Crecimiento de la economía', 'Economic growth', 'Crescimento da economia'], '%', 1, ['Quién crece más rápido en la región.', 'Who is growing fastest in the region.', 'Quem cresce mais rápido na região.']),
     ('FP.CPI.TOTL.ZG', 'infl', ['Inflación por país', 'Inflation by country', 'Inflação por país'], '%', 1, ['Dónde pierde valor más rápido el dinero.', 'Where money loses value fastest.', 'Onde o dinheiro perde valor mais rápido.']),
     ('BX.TRF.PWKR.DT.GD.ZS', 'remit', ['Remesas (% de la economía)', 'Remittances (% of the economy)', 'Remessas (% da economia)'], '%', 1, ['El dinero que mandan los que se fueron.', 'The money sent home by those who left.', 'O dinheiro enviado por quem foi embora.']),
     ('NY.GDP.PCAP.CD', 'gdppc', ['Ingreso por persona', 'Income per person', 'Renda por pessoa'], ' US$', 0, ['Cuánto puede gastar el cliente promedio.', 'How much the average customer can spend.', 'Quanto o cliente médio pode gastar.']),
     ('BX.KLT.DINV.WD.GD.ZS', 'fdi', ['Inversión extranjera (% de la economía)', 'Foreign investment (% of the economy)', 'Investimento estrangeiro (% da economia)'], '%', 1, ['Dónde está entrando el capital de afuera.', 'Where outside capital is going.', 'Para onde vai o capital de fora.']),
     ('NV.AGR.TOTL.ZS', 'agri', ['Peso del agro en la economía', 'Farming as a share of the economy', 'Peso do agro na economia'], '%', 1, ['Qué tanto depende el país del campo.', 'How much the country depends on farming.', 'Quanto o país depende do campo.']),
     ('AG.YLD.CREL.KG', 'cereal', ['Rendimiento de granos', 'Grain yield', 'Produtividade de grãos'], ' kg/ha', 0, ['La distancia con el primero es lo que se puede mejorar.', 'The gap to the leader is room to improve.', 'A distância ao primeiro é o que dá para melhorar.']),
     ('IS.SHP.GOOD.TU', 'teu', ['Contenedores movidos en puertos (TEU)', 'Containers moved in ports (TEU)', 'Contêineres movidos nos portos (TEU)'], ' M', 1, ['El tamaño de cada mercado para la carga.', 'The size of each market for cargo.', 'O tamanho de cada mercado para a carga.']),
     ('SP.POP.GROW', 'popg', ['Crecimiento de la población', 'Population growth', 'Crescimento da população'], '%', 1, ['Más gente = más leche, queso y casas.', 'More people = more milk, cheese and homes.', 'Mais gente = mais leite, queijo e casas.']),
     ('SP.URB.TOTL.IN.ZS', 'urban', ['Gente que vive en ciudades', 'People living in cities', 'Gente que vive em cidades'], '%', 0, ['La ciudad compra leche y queso empacados.', 'City people buy packaged milk and cheese.', 'A cidade compra leite e queijo embalados.']),
     ('NE.EXP.GNFS.ZS', 'exports', ['Exportaciones (% de la economía)', 'Exports (% of the economy)', 'Exportações (% da economia)'], '%', 0, ['Cuánto vive el país de vender afuera.', 'How much the country lives off selling abroad.', 'Quanto o país vive de vender para fora.']),
     ('IT.NET.USER.ZS', 'net', ['Gente que usa internet', 'People using the internet', 'Gente que usa internet'], '%', 0, ['A cuántos puedes venderles por el teléfono.', 'How many you can sell to by phone.', 'Para quantos dá para vender pelo telefone.'])]
    for code, id, n, unit, dec, why in I:
        try:
            j = json.loads(get(f"https://api.worldbank.org/v2/country/{';'.join(CC)}/indicator/{code}?format=json&mrnev=1&per_page=60"))
            L = [(r['countryiso3code'], r['date'], r['value']) for r in j[1] if r['value'] is not None and int(r['date']) >= Y - 5]; k = 1e6 if id == 'teu' else 1
            if len({x[1] for x in L}) and len(L) >= 5:
                L.sort(key=lambda x: -x[2]); ys = sorted({x[1] for x in L})
                add(id, 'C', n, unit, [[c, v / k] for c, _, v in L], 'World Bank', f'https://data.worldbank.org/indicator/{code}', 'y', why, kind='rank', dec=dec, years=ys, labels={c: CC[c] for c, _, _ in L}, yr={c: y for c, y, _ in L})
        except Exception as e: ERR.append(f'wb {code}: {e}')

def facts(c):
    p = c['pts']
    if c['kind'] == 'rank': return {}
    v, pv = p[-1][1], p[-2][1]; o = {'v': v, 'd': p[-1][0], 'prev': pv, 'pd': p[-2][0]}
    tgt = (str(int(o['d'][:4]) - 1) + o['d'][4:])[:len(o['d'])]; q = [x for x in p if x[0] <= tgt]
    if q: o['y'] = q[-1][1]
    for key, better in (('hi', lambda a: a >= v), ('lo', lambda a: a <= v)):
        i = next((i for i in range(len(p) - 2, -1, -1) if better(p[i][1])), None); n = len(p) - 1 - (i if i is not None else -1)
        if n >= {'d': 20, 'm': 6}[c['freq']]: o[key] = p[i][0] if i is not None else 'all'
    ch = [b[1] - a[1] for a, b in zip(p, p[1:])]; s = st.pstdev(ch) or 1; o['z'] = round(min(4, abs(ch[-1]) / s), 2); return o
def main():
    for f in (treasury, ecb, bcb, bls, pink, wb):
        try: f()
        except Exception as e: ERR.append(f'{f.__name__}: {type(e).__name__} {e}')
    print('candidates', {s: [c['id'] for c in CAND if c['slot'] == s] for s in 'MFC'}); print('problems', ERR)
    try: DB = json.load(open(OUT, encoding='utf-8'))
    except Exception: DB = {'days': []}
    if any(d['date'] == TODAY and len(d['charts']) == 3 for d in DB['days']) and not os.environ.get('FORCE'): print('already done'); return
    hist = {}
    for d in DB['days']:
        if d['date'] != TODAY:
            for c in d['charts']: hist.setdefault(c['id'], (d['date'], c.get('fp')))
    def score(c):
        c['f'] = facts(c); c['fp'] = json.dumps(c['pts'][-1] if c['kind'] != 'rank' else c['pts'][:3]); last = hist.get(c['id']); age = (D.date.fromisoformat(TODAY) - D.date.fromisoformat(last[0])).days if last else 40
        s = min(age, 40) * 2 + c['f'].get('z', 0) * 8 + (12 if 'hi' in c['f'] or 'lo' in c['f'] else 0)
        if last and last[1] != c['fp'] and c['freq'] == 'm': s += 40   # a new monthly number came out
        return s - (200 if age < 3 else 60 if age < 7 else 0)
    for c in CAND: c['s'] = score(c)
    pick = [max(L, key=lambda c: c['s']) for s in 'MFC' if (L := [c for c in CAND if c['slot'] == s])]
    rest = sorted((c for c in CAND if c not in pick), key=lambda c: -c['s']); pick += rest[:3 - len(pick)]
    if len(pick) < 3: print('not enough data today; nothing written'); sys.exit(1)
    for c in pick:
        for k in ('s',): c.pop(k)
        c['pts'] = c['pts'][-260:]
    DB = {'updated': NOW.isoformat(timespec='minutes'), 'days': ([{'date': TODAY, 'charts': pick}] + [d for d in DB['days'] if d['date'] != TODAY])[:60], 'problems': ERR}
    os.makedirs('data/econ', exist_ok=True); json.dump(DB, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print('picked', [(c['id'], c['f'] or c['pts'][:3]) for c in pick])
if __name__ == '__main__': main()
