"""Robot Bolsagro + BCN — baja TODO lo de Estadísticas + Noticias de bolsagro.com.ni (texto, imágenes de tablas, Excel)
y lo guarda en el repo para que The Buyer lo lea (las tablas son imágenes: The Buyer las abre con Read y las transcribe).
Salida: data/agents/buyer/bolsagro/raw.json  +  data/agents/buyer/bolsagro/files/<archivo>
Corre en GitHub Actions (.github/workflows/bolsagro.yml). Uso local: python3 agents/buyer/bolsagro_pull.py"""
import json, os, re, sys, time, hashlib, datetime, urllib.parse
import requests
from bs4 import BeautifulSoup

BASE = 'https://bolsagro.com.ni'
OUT = 'data/agents/buyer/bolsagro'
FILES = OUT + '/files'
UA = {'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'}
PAGES = [  # (id, grupo, título, url)
 ('ganado','Precios nacionales','Precios de ganado en subastas y mataderos','/estadisticas/precios-nacionales/288-precios-de-ganado-en-subastas-y-mataderos.html'),
 ('agropecuarios','Precios nacionales','Precios nacionales agropecuarios (mayorista, minorista, pecuarios, hortalizas, frutas)','/estadisticas/precios-nacionales/59-precios-agropecuarios.html'),
 ('insumos','Precios nacionales','Insumos agropecuarios','/estadisticas/precios-nacionales/60-insumos-agropecuarios.html'),
 ('combustibles','Precios nacionales','Combustibles nacionales','/estadisticas/precios-nacionales/58-precios-de-combustibles.html'),
 ('centroamerica','Precios internacionales','Precios de granos básicos en Centroamérica','/estadisticas/precios-internacionales/119-precios-centroamericanos.html'),
 ('historicos','Precios internacionales','Precios históricos de materias primas','/estadisticas/precios-internacionales/56-precios-historicos.html'),
 ('internacionales','Precios internacionales','Precios internacionales','/estadisticas/precios-internacionales.html'),
 ('est_bolsagro','Estadísticas','Estadísticas Bolsagro (transacciones en bolsa)','/estadisticas/estadisticas-bolsagro.html'),
 ('produccion','Estadísticas','Producción agrícola','/estadisticas/produccion-agricola.html'),
 ('economia','Estadísticas','Economía nacional','/estadisticas/economia-nacional.html'),
 ('exportaciones','Estadísticas','Exportaciones de Nicaragua','/estadisticas/exportaciones.html'),
 ('comentarios','Noticias','Comentarios del mercado','/noticias/comentarios-del-mercado.html'),
 ('noticias','Noticias','Noticias agropecuarias','/noticias/noticias-agropecuarias.html'),
 ('clima','Noticias','Noticias del clima','/noticias/noticias-del-clima.html'),
 ('usda','Noticias','Informes USDA','/noticias/informes-usda.html'),
]
SKIP_IMG = re.compile(r'logo|/site/|links_amigas|cme-|TPFG|arrow|/media/system|icon', re.I)
DOC = re.compile(r'\.(xlsx?|pdf|csv|docx?)$', re.I)
S = requests.Session(); S.headers.update(UA)

def get(url, **kw):
    for i in range(3):
        try:
            r = S.get(url, timeout=40, **kw); r.raise_for_status(); return r
        except Exception as e:
            err = e; time.sleep(3 * (i + 1))
    raise err

def body(soup):
    for sel in ['[itemprop=articleBody]', '.item-page', '.blog', '#content', 'main', '.content']:
        el = soup.select(sel)
        if el: return el
    return [soup.body or soup]

def save(url):
    name = urllib.parse.unquote(url.split('/')[-1].split('?')[0])
    name = re.sub(r'[^A-Za-z0-9._-]+', '_', name)[-120:]
    path = f'{FILES}/{name}'
    if not os.path.exists(path):
        r = get(url); open(path, 'wb').write(r.content)
    return path, hashlib.sha1(open(path, 'rb').read()).hexdigest()[:12]

def page(pid, group, title, rel, depth=0):
    url = BASE + rel
    r = get(url); soup = BeautifulSoup(r.text, 'html.parser')
    els = body(soup); text, imgs, docs, links = [], [], [], []
    for el in els:
        t = el.get_text('\n', strip=True)
        if t: text.append(t)
        for im in el.find_all('img'):
            src = urllib.parse.urljoin(url, im.get('src', ''))
            if not src or SKIP_IMG.search(src): continue
            try: f, h = save(src)
            except Exception as e: f, h = None, None
            imgs.append({'alt': im.get('alt', ''), 'src': src, 'file': f, 'sha': h})
        for a in el.find_all('a', href=True):
            href = urllib.parse.urljoin(url, a['href']); lt = a.get_text(' ', strip=True)
            if DOC.search(href):
                try: f, h = save(href)
                except Exception: f, h = None, None
                docs.append({'title': lt, 'url': href, 'file': f, 'sha': h})
            elif href.startswith(BASE) and href != url and lt and len(lt) > 3:
                links.append({'title': lt, 'url': href})
    out = {'id': pid, 'group': group, 'title': title, 'url': url, 'text': '\n\n'.join(text)[:12000], 'images': imgs, 'docs': docs,
           'links': links[:40], 'fetched': datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ')}
    # Noticias / subpáginas de lista: entra a los artículos (1 nivel) para traer el texto completo
    if depth == 0 and group in ('Noticias', 'Precios internacionales'):
        seen, subs = set(), []
        for l in links:
            u = l['url']
            if u in seen or not re.search(r'/\d+-[a-z0-9-]+\.html$', u) or '/estadisticas/precios-nacionales/' in u: continue
            seen.add(u)
            try: subs.append(page(pid + ':' + str(len(subs)), group, l['title'], u[len(BASE):], depth=1))
            except Exception as e: subs.append({'title': l['title'], 'url': u, 'error': str(e)})
            if len(subs) >= 8: break
        out['articles'] = subs
    return out

BCN = 'https://www.bcn.gob.ni'
BCN_OUT = 'data/agents/buyer/bcn'
BCN_FILES = [  # (id, título, url) — Excel del BCN que The Buyer abre con python (xlrd/openpyxl)
 ('exp_valor','Exportaciones FOB principales productos (valor, mensual)', BCN + '/sites/default/files/estadisticas/sector_externo/comercio_exterior/exportaciones/6-7.xls'),
 ('exp_volumen','Exportaciones FOB principales productos (volumen)', BCN + '/sites/default/files/estadisticas/sector_externo/comercio_exterior/exportaciones/6-8.xls'),
 ('exp_precio','Exportaciones FOB principales productos (valor unitario = precio)', BCN + '/sites/default/files/estadisticas/sector_externo/comercio_exterior/exportaciones/6-9.xls'),
 ('exp_agro','Exportaciones FOB productos agropecuarios', BCN + '/sites/default/files/estadisticas/sector_externo/comercio_exterior/exportaciones/6-4.xls'),
 ('exp_manuf','Exportaciones FOB productos manufacturados (carne, lácteos)', BCN + '/sites/default/files/estadisticas/sector_externo/comercio_exterior/exportaciones/6-6.xls'),
 ('exp_2026','Exportaciones FOB por producto y actividad 2026', BCN + '/sites/default/files/comercio_exterior/exportaciones/2026/4.xls'),
 ('exp_destino_2026','Exportaciones 2026 por destino, 20 productos (valor)', BCN + '/sites/default/files/comercio_exterior/exportaciones/2026/5.xls'),
 ('exp_destino_vol_2026','Exportaciones 2026 por destino, 20 productos (volumen)', BCN + '/sites/default/files/comercio_exterior/exportaciones/2026/5_volumen.xls'),
]
BCN_PAGES = [('home', BCN + '/'), ('tipo_cambio', BCN + '/tipo-de-cambio'), ('sector_real', BCN + '/sector-real'), ('imae', BCN + '/indice-mensual-de-actividad-economica-imae'),
             ('importaciones', BCN + '/importaciones'), ('precios', BCN + '/precios'), ('hidrocarburos', BCN + '/precios-de-hidrocarburos')]

def bcn():
    os.makedirs(BCN_OUT + '/files', exist_ok=True); res = {'source': BCN, 'pulled': datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ'), 'files': [], 'pages': []}
    for fid, t, u in BCN_FILES:
        try:
            r = get(u); f = f'{BCN_OUT}/files/{fid}' + os.path.splitext(u)[1]; open(f, 'wb').write(r.content)
            res['files'].append({'id': fid, 'title': t, 'url': u, 'file': f, 'bytes': len(r.content)})
        except Exception as e: res['files'].append({'id': fid, 'title': t, 'url': u, 'error': str(e)})
    for pid, u in BCN_PAGES:
        try:
            soup = BeautifulSoup(get(u).text, 'html.parser'); main = soup.select_one('main') or soup.body
            links = [{'title': a.get_text(' ', strip=True), 'url': urllib.parse.urljoin(u, a['href'])} for a in main.find_all('a', href=True) if DOC.search(a['href'])]
            res['pages'].append({'id': pid, 'url': u, 'text': main.get_text('\n', strip=True)[:8000], 'docs': links[:60]})
        except Exception as e: res['pages'].append({'id': pid, 'url': u, 'error': str(e)})
    json.dump(res, open(BCN_OUT + '/raw.json', 'w'), ensure_ascii=False, indent=1)
    print('BCN', sum(1 for f in res['files'] if 'file' in f), 'archivos')

def main():
    os.makedirs(FILES, exist_ok=True)
    res = {'source': BASE, 'pulled': datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ'), 'pages': []}
    for p in PAGES:
        try: res['pages'].append(page(*p)); print('ok', p[0])
        except Exception as e: res['pages'].append({'id': p[0], 'group': p[1], 'title': p[2], 'url': BASE + p[3], 'error': str(e)}); print('ERR', p[0], e)
    # borra archivos viejos que ya no usa ninguna página (guarda solo lo vigente; el historial lo guarda The Buyer en bolsagro.json)
    used = {os.path.basename(x['file']) for pg in res['pages'] for k in ('images', 'docs') for x in pg.get(k, []) if x.get('file')}
    used |= {os.path.basename(x['file']) for pg in res['pages'] for a in pg.get('articles', []) for k in ('images', 'docs') for x in a.get(k, []) if x.get('file')}
    for f in os.listdir(FILES):
        if f not in used: os.remove(os.path.join(FILES, f))
    json.dump(res, open(OUT + '/raw.json', 'w'), ensure_ascii=False, indent=1)
    ok = sum(1 for p in res['pages'] if 'error' not in p)
    print(f'{ok}/{len(PAGES)} páginas, {len(used)} archivos')
    try: bcn()
    except Exception as e: print('BCN ERR', e)
    if ok == 0: sys.exit(1)

if __name__ == '__main__': main()
