// R∞ Robot — page parsers for Encuentra24. Works on a Document (DOMParser).
// Written to survive layout changes: it finds listings by their link pattern (…/<category-slug>/<title>/<id>),
// then reads each card with class hints first and plain-text patterns as a fallback.
(function (G) {
  const TAGS = ['Opportunity', 'Investment', 'Exclusive', 'Destacado', 'Brand new', 'Importante empresa', 'Urgent', 'Deal',
    'Open to offers', 'Excellent Condition', 'Foreclosure', 'Remodeled', 'Financing Available', 'One Owner', 'Little use',
    'Like New', 'Garantía', 'Oportunidad', 'Inversión', 'Exclusivo', 'Urgente', 'Ganga', 'Nuevo', 'Remodelada', 'Financiamiento'];
  const M2_PER = { mz: 7026, manzana: 7026, manzanas: 7026, ha: 10000, hectarea: 10000, 'hectárea': 10000, hectareas: 10000, 'hectáreas': 10000,
    vrs: 0.6987, 'vrs²': 0.6987, varas: 0.6987, 'v²': 0.6987, ft: 0.0929, 'ft²': 0.0929, sqft: 0.0929, acre: 4046.86, acres: 4046.86 };

  const clean = s => (s || '').replace(/\s+/g, ' ').trim();
  // textContent glues <li>4 Beds</li><li>2 Baths</li> into "4 Beds2 Baths"; this keeps a space between elements
  const textOf = el => { if (!el) return ''; const out = []; const w = (el.ownerDocument || document).createTreeWalker(el, 4); let n; while ((n = w.nextNode())) { const p = n.parentNode && n.parentNode.nodeName; if (p !== 'SCRIPT' && p !== 'STYLE') out.push(n.nodeValue); } return clean(out.join(' ')); };
  const num = s => { if (s == null) return null; s = String(s).trim();
    // 1,250,000 / 1.250.000 / 1,250.50 / 350.5
    if (/^\d{1,3}([.,]\d{3})+([.,]\d{1,2})?$/.test(s)) { const dec = s.match(/[.,](\d{1,2})$/); const sep = s.match(/\d([.,])\d{3}/)[1];
      if (dec && s.slice(-dec[0].length, -dec[0].length + 1) !== sep) s = s.slice(0, -dec[0].length).split(sep).join('') + '.' + dec[1];
      else s = s.split(sep).join(''); }
    else s = s.replace(',', '.');
    const v = parseFloat(s); return isFinite(v) ? v : null; };

  function pick(card, sels) { for (const sel of sels) { const e = card.querySelector(sel); if (e && textOf(e)) return textOf(e); } return ''; }

  function parsePrice(txt) {
    // C$ / NIO → córdobas; US$, $, USD → dollars
    const N = '(\\d{1,3}(?:[.,]\\d{3})+(?:[.,]\\d{1,2})?(?!\\d)|\\d+(?:[.,]\\d{1,2})?(?!\\d))';
    const m = txt.match(new RegExp('(C\\$|NIO|US\\$|USD|\\$)\\s*' + N, 'i')) || txt.match(new RegExp(N + '\\s*(USD|NIO|C\\$|US\\$|\\$)', 'i'));
    if (!m) return null;
    const cur = /C\$|NIO/i.test(m[0]) ? 'NIO' : 'USD';
    const p = num(/^\d/.test(m[1]) ? m[1] : m[2]);
    return p > 0 ? { p, cur } : null;
  }

  function parseSize(txt) {
    // area: first "<n> m²" / "<n> mz" / "<n> vrs²" / "<n> ha"
    const m = txt.match(/(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?(?!\d)|\d+(?:[.,]\d{1,2})?(?!\d))\s*(m²|m2|mts²|mts2|mt2|metros cuadrados|sq\.?\s?m|mz|manzanas?|ha\b|hect[aá]reas?|vrs²?|varas(?: cuadradas)?|v²|ft²|sqft|acres?)/i);
    if (!m) return null;
    const v = num(m[1]); if (!(v > 0)) return null;
    const u = m[2].toLowerCase().replace(/\s|\./g, '');
    const k = Object.keys(M2_PER).find(x => u.startsWith(x.replace(/\s/g, '')));
    const f = /^(m²|m2|mts|mt2|metros|sqm)/.test(u) ? 1 : (k ? M2_PER[k] : 1);
    return Math.round(v * f * 100) / 100;
  }

  function imgOf(card) {
    for (const im of card.querySelectorAll('img, source, [style*="photos.encuentra24"]')) {
      const s = [im.getAttribute('src'), im.getAttribute('data-src'), im.getAttribute('data-lazy'), im.getAttribute('srcset'), im.getAttribute('data-srcset'), im.getAttribute('style')].filter(Boolean).join(' ');
      const m = s.match(/photos\.encuentra24\.com\/[^"'\s)]*?\/v1\/(ni\/[^"'\s?),]+)/) || s.match(/photos\.encuentra24\.com\/.*?(ni\/\d+\/[^"'\s?),]+)/);
      if (m) return m[1].replace(/\.(jpe?g|png|webp|avif)$/i, '');
    }
    return '';
  }

  // card = the biggest ancestor of the link that contains no other listing id
  function cardOf(a, id, idRx) {
    let el = a, best = a;
    for (let i = 0; i < 12 && el.parentElement; i++) {
      el = el.parentElement;
      const ids = new Set([...el.querySelectorAll('a[href]')].map(x => { const m = (x.getAttribute('href') || '').match(idRx); return m && m[1]; }).filter(Boolean));
      if (ids.size > 1 || (ids.size === 1 && !ids.has(id))) break;
      best = el; if (/^(ARTICLE|LI)$/.test(el.tagName)) break;
    }
    return best;
  }

  function parseList(doc, cat, knownLocs) {
    const slugRx = cat.slug.replace(/[-]/g, '\\-');
    const idRx = new RegExp('/' + slugRx + '/([^/?#"]+)/(\\d{5,})', 'i');
    const idOnly = new RegExp('/' + slugRx + '/[^/?#"]+/(\\d{5,})', 'i');
    const byId = new Map();
    for (const a of doc.querySelectorAll('a[href]')) {
      const m = (a.getAttribute('href') || '').match(idRx); if (!m) continue;
      if (!byId.has(m[2])) byId.set(m[2], { a, slug: m[1] });
    }
    const items = [];
    for (const [id, { a, slug }] of byId) {
      const card = cardOf(a, id, idOnly);
      const txt = textOf(card);
      const o = { id, c: cat.key, url: cat.slug + '/' + slug + '/' + id };
      o.t = pick(card, ['[class*="title"]', 'h2', 'h3', 'h4', '[itemprop="name"]']) || clean(a.getAttribute('title')) || clean(a.textContent) || (card.querySelector('img[alt]') || {}).alt || slug.replace(/-/g, ' ');
      o.t = o.t.slice(0, 160);
      const pr = parsePrice(pick(card, ['[class*="price"]', '[itemprop="price"]']) || txt);
      if (pr) { o.p = pr.p; o.cur = pr.cur; }
      let loc = pick(card, ['[class*="location"]', '[class*="Location"]', '[class*="address"]', '[class*="locality"]', '[class*="city"]', '[class*="loc"]']);
      if (loc) loc = loc.split(/[,|·•]/).map(clean).filter(Boolean)[0] || loc;
      if ((!loc || loc.length > 45) && knownLocs) { const hit = knownLocs.find(L => txt.includes(L)); if (hit) loc = hit; }
      o.loc = clean(loc).slice(0, 60);
      o.sel = pick(card, ['[class*="seller"]', '[class*="user-name"]', '[class*="username"]', '[class*="publisher"]', '[class*="agent"]', '[class*="company"]', '[class*="advertiser"]', '[class*="dealer"]']).slice(0, 80);
      const feats = clean(pick(card, ['[class*="feature"]', '[class*="attribute"]', '[class*="detail"]', '[class*="info"]']) + ' ' + txt);
      let m2;
      if ((m2 = parseSize(feats))) o.m2 = m2;
      let r;
      if ((r = feats.match(/(\d{1,2})\s*(?:beds?|bedrooms?|habitaci[oó]n(?:es)?|hab\.?|rec[aá]maras?|dormitorios?|cuartos?)\b/i))) o.bd = +r[1];
      if ((r = feats.match(/(\d{1,2}(?:[.,]5)?)\s*(?:baths?|bathrooms?|ba[nñ]os?)\b/i))) o.ba = num(r[1]);
      if ((r = feats.match(/(\d{1,2})\s*(?:parking|parqueos?|estacionamientos?|garages?|garajes?)\b/i))) o.pk = +r[1];
      const t2 = txt.replace(o.t, '');
      if ((r = t2.match(/(?:-|↓|rebaj\w*|reduc\w*|baj[oó]\w*)\s*(\d{1,2})\s?%/i) || t2.match(/(\d{1,2})\s?%\s*(?:off|menos|rebaja|descuento)/i))) o.red = +r[1];
      const badge = pick(card, ['[class*="badge"]', '[class*="label"]', '[class*="tag"]', '[class*="ribbon"]', '[class*="flag"]']);
      o.tag = TAGS.find(T => badge.toLowerCase() === T.toLowerCase()) || TAGS.find(T => new RegExp('(^|\\s)' + T + '(\\s|$)', 'i').test(badge)) || '';
      o.img = imgOf(card);
      items.push(o);
    }
    // JSON-LD (if the site provides it) fills gaps
    for (const s of doc.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        const J = JSON.parse(s.textContent); const arr = [].concat(J['@graph'] || J).flatMap(x => x.itemListElement || [x]);
        for (const e of arr) { const it = e.item || e; const u = it.url || it['@id'] || ''; const m = String(u).match(/(\d{5,})\/?$/); if (!m) continue;
          const o = items.find(x => x.id === m[1]); if (!o) continue; const off = [].concat(it.offers || [])[0] || {};
          if (!o.p && off.price) { o.p = num(off.price); o.cur = /NIO/i.test(off.priceCurrency) ? 'NIO' : 'USD'; }
          if ((!o.t || o.t === o.id) && it.name) o.t = clean(it.name); }
      } catch (e) {}
    }
    return { items, next: nextUrl(doc, cat) };
  }

  function nextUrl(doc, cat) {
    const abs = h => { try { return new URL(h, 'https://www.encuentra24.com/').href; } catch (e) { return null; } };
    const ln = doc.querySelector('link[rel="next"], a[rel="next"]'); if (ln && ln.getAttribute('href')) return abs(ln.getAttribute('href'));
    for (const a of doc.querySelectorAll('a[href]')) {
      const t = clean(a.textContent).toLowerCase(), al = (a.getAttribute('aria-label') || a.getAttribute('title') || '').toLowerCase(), cl = (a.className || '').toString().toLowerCase();
      if ((/^(next|siguiente|próxima|›|»|>)$/.test(t) || /next|siguiente/.test(al) || /\bnext\b/.test(cl)) && a.getAttribute('href').includes(cat.slug)) return abs(a.getAttribute('href'));
    }
    return null;
  }

  function parseDetail(doc) {
    const html = doc.documentElement ? doc.documentElement.innerHTML : '';
    const txt = textOf(doc.body);
    const d = {};
    let r;
    if ((r = txt.match(/(?:Published|Publicado|Fecha de publicaci[oó]n|Publicaci[oó]n)\D{0,20}(\d{2}\/\d{2}\/\d{4})/i))) d.pub = r[1];
    if ((r = html.match(/(?:\/user\/|\/usuario\/|\/profile\/|\/perfil\/|\/seller\/|\/agent\/|advertiser[_-]?id["':=\s]+|userId["':=\s]+)["']?(\d{4,})/i))) d.aid = r[1];
    const la = html.match(/["']?(?:lat|latitude)["']?\s*[:=]\s*["']?(-?1[0-5]\.\d{3,})/i), lo = html.match(/["']?(?:lng|lon|longitude)["']?\s*[:=]\s*["']?(-8[2-8]\.\d{3,})/i);
    if (la && lo) { d.lat = +(+la[1]).toFixed(5); d.lng = +(+lo[1]).toFixed(5); }
    else if ((r = html.match(/[?&](?:q|ll|center)=(-?1[0-5]\.\d{3,}),\s*(-8[2-8]\.\d{3,})/))) { d.lat = +(+r[1]).toFixed(5); d.lng = +(+r[2]).toFixed(5); }
    if ((r = txt.match(/(?:lot|lote|terreno|land|tama[nñ]o del lote|[aá]rea del terreno)\D{0,25}([\d][\d.,]*\s*(?:m²|m2|mts²?|mz|manzanas?|vrs²?|varas|ha\b|hect[aá]reas?))/i))) { const v = parseSize(r[1]); if (v) d.lot = v; }
    const low = txt.toLowerCase(), f = [];
    if (/agua potable|servicio de agua|water service|running water|\bagua\b/.test(low)) f.push('agua');
    if (/energ[ií]a el[eé]ctrica|electricidad|\bluz\b|electricity|power lines/.test(low)) f.push('luz');
    if (/carretera|paved road|road access|acceso pavimentado|calle pavimentada|camino de todo tiempo/.test(low)) f.push('carretera');
    if (/\bpozo\b|\bwell\b/.test(low)) f.push('pozo');
    if (/\br[ií]o\b|\briver\b|quebrada/.test(low)) f.push('rio');
    if (/\bpastos?\b|pasture/.test(low)) f.push('pasto');
    if (/\bcorral(es)?\b/.test(low)) f.push('corral');
    if (/motivad|motivated|urge vender|must sell|due[nñ]o se va|precio negociable/.test(low)) f.push('motivado');
    if (/para remodelar|needs? remodel|fixer|necesita reparaci|to renovate/.test(low)) f.push('remodelar');
    d.f = f;
    return d;
  }

  // real block = challenge page AND no listings. (Normal pages include a hidden reCAPTCHA for contact forms — not a block.)
  function looksBlocked(html) {
    if (!html || html.length < 3000) return true;
    if (/\/nicaragua-(en|es)\/[a-z-]+\/[^"'\s\/]+\/\d{5,}/.test(html)) return false;          // has listing links → fine
    const title = (html.match(/<title[^>]*>([^<]*)/i) || [])[1] || '';
    return /just a moment|attention required|access denied|un momento|verif/i.test(title) || /cf-chl|challenge-platform|cf_chl_opt/i.test(html.slice(0, 30000));
  }

  G.R24 = { parseList, parseDetail, looksBlocked, parsePrice, parseSize, num };
})(typeof window !== 'undefined' ? window : globalThis);
