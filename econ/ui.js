/* ===== ECONOMÍA — 3 gráficos del día (datos oficiales; los escoge econ/collect.py en GitHub Actions) ===== */
(function(){
const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LG = () => { try { const l = JSON.parse(localStorage.getItem('arq.lang')); return ['es','en','pt'].includes(l) ? l : 'es'; } catch(e) { return 'es'; } };
const T = (es, en, pt) => ({es, en, pt})[LG()], X = a => a[{es:0, en:1, pt:2}[LG()]], LOC = () => ({es:'es', en:'en-US', pt:'pt-BR'})[LG()];
let DB = null, err = false, day = null, SEED = null, tab = 'te';
const nf = (v, c) => { const s = Math.abs(v).toLocaleString('en-US', {minimumFractionDigits:c.dec, maximumFractionDigits:c.dec}); return (v < 0 ? '−' : '') + (c.unit === '%' || c.unit === 'k' ? s + c.unit : s); };
const val = (v, c) => nf(v, c) + (c.unit === '%' || c.unit === 'k' ? '' : c.unit);
const dl = (d, long) => { if (d.length === 4) return d; const p = d.split('-').map(Number), x = new Date(p[0], p[1] - 1, p[2] || 1, 12); return x.toLocaleDateString(LOC(), d.length === 7 ? {month:'short', year:'numeric'} : long ? {day:'numeric', month:'short', year:'numeric'} : {day:'numeric', month:'short'}); };
const TAG = {M:['🌍', 'Mundo y mercados', 'World & markets', 'Mundo e mercados'], F:['🐂', 'Para tu finca', 'For your farm', 'Para sua fazenda'], C:['🌎', 'Países comparados', 'Countries compared', 'Países comparados']};
function head(c){
  if (c.kind === 'rank') { const a = c.pts[0], i = c.pts.findIndex(p => p[0] === 'NIC'), n = X(c.labels[a[0]]); return i > 0 ? T(`${n} va primero; Nicaragua es #${i + 1} de ${c.pts.length}`, `${n} leads; Nicaragua is #${i + 1} of ${c.pts.length}`, `${n} lidera; Nicarágua é nº ${i + 1} de ${c.pts.length}`) : T(`${n} va primero de ${c.pts.length}`, `${n} leads ${c.pts.length} countries`, `${n} lidera entre ${c.pts.length}`); }
  const f = c.f, up = f.v > f.prev, eq = nf(f.v, c) === nf(f.prev, c), ext = k => f[k] === 'all' ? (k === 'hi' ? T('lo más alto del gráfico', 'highest on this chart', 'o mais alto do gráfico') : T('lo más bajo del gráfico', 'lowest on this chart', 'o mais baixo do gráfico')) : (k === 'hi' ? T('lo más alto desde ', 'highest since ', 'o mais alto desde ') : T('lo más bajo desde ', 'lowest since ', 'o mais baixo desde ')) + dl(f[k], 1);
  return (eq ? T('Sin cambio en ', 'Unchanged at ', 'Estável em ') : up ? T('Sube a ', 'Rises to ', 'Sobe para ') : T('Baja a ', 'Falls to ', 'Cai para ')) + val(f.v, c) + (f.hi && (up || !f.lo) ? ', ' + ext('hi') : f.lo ? ', ' + ext('lo') : '');
}
function subs(c){ if (c.kind === 'rank') return c.years.length > 1 ? T(`último dato de cada país (${c.years[0]}–${c.years.slice(-1)})`, `latest figure per country (${c.years[0]}–${c.years.slice(-1)})`, `último dado de cada país (${c.years[0]}–${c.years.slice(-1)})`) : c.years[0];
  const f = c.f, pct = c.unit === '%' || c.unit === ' pp' || c.unit === 'k' || f.y <= 0, d = b => { const x = pct ? f.v - b : (f.v / b - 1) * 100; return (x > 0 ? '▲ ' : x < 0 ? '▼ ' : '') + (pct && c.unit === 'k' ? nf(Math.abs(x), c) : Math.abs(x).toFixed(pct ? 2 : 1) + (pct ? ' pp' : '%')); };
  return [dl(f.d, 1), d(f.prev) + ' ' + 'vs ' + dl(f.pd || c.pts[c.pts.length - 2][0]), f.y != null ? d(f.y) + ' ' + T('en 1 año', 'in 1 year', 'em 1 ano') : ''].filter(Boolean).join(' · '); }
function ticks(a, b, n){ const s0 = (b - a) / n, m = 10 ** Math.floor(Math.log10(s0)), s = [1, 2, 2.5, 5, 10].map(k => k * m).find(k => k >= s0) || m * 10, o = []; for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + s * 1e-6; v += s) o.push(Math.abs(v) < s / 1e6 ? 0 : v); return [o, s]; }
const W = 340, H = 190, L = 4, R = 46, TP = 12, B = 20;
function svg(c, i){
  const P = c.pts, bars = c.kind === 'bars'; let lo = Math.min(...P.map(p => p[1])), hi = Math.max(...P.map(p => p[1])); if (bars || c.zero) { lo = Math.min(0, lo); hi = Math.max(0, hi); }
  const pad = (hi - lo || Math.abs(hi) || 1) * .08; if (!bars || lo < 0) lo -= pad; hi += pad;
  const [tk, st] = ticks(lo, hi, 4), dc = Math.max(0, Math.min(4, -Math.floor(Math.log10(st) + 1e-9) + (/^2.5/.test((st / 10 ** Math.floor(Math.log10(st))).toFixed(1)) ? 1 : 0))), iw = W - L - R, x = k => bars ? L + iw * (k + .5) / P.length : L + iw * k / (P.length - 1), y = v => TP + (H - TP - B) * (1 - (v - lo) / (hi - lo));
  let g = tk.map(t => `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" class="${t === 0 && lo < 0 ? 'ze' : 'gr'}"/><text x="${W - R + 6}" y="${y(t) + 3.5}">${t.toLocaleString('en-US', {minimumFractionDigits:dc, maximumFractionDigits:dc})}</text>`).join('');
  [0, Math.floor((P.length - 1) / 2), P.length - 1].forEach((k, j) => g += `<text x="${x(k)}" y="${H - 5}" text-anchor="${['start', 'middle', 'end'][j]}">${dl(P[k][0])}</text>`);
  if (bars) { const w = Math.min(24, iw / P.length - 2); P.forEach((p, k) => { const a = y(Math.max(0, p[1])), h = Math.max(1, Math.abs(y(p[1]) - y(0))), r = Math.min(3, h, w / 2), X0 = x(k) - w / 2; g += `<path class="ba${k === P.length - 1 ? ' hot' : ''}" d="${p[1] >= 0 ? `M${X0},${a + h}V${a + r}q0,-${r} ${r},-${r}h${w - 2 * r}q${r},0 ${r},${r}V${a + h}Z` : `M${X0},${a}V${a + h - r}q0,${r} ${r},${r}h${w - 2 * r}q${r},0 ${r},-${r}V${a}Z`}"/>`; }); }
  else { let d = ''; P.forEach((p, k) => d += (k ? (c.kind === 'step' ? `H${x(k).toFixed(1)}V` : `L${x(k).toFixed(1)},`) : `M${x(k).toFixed(1)},`) + y(p[1]).toFixed(1)); const e = P.length - 1; g += (c.zero ? '' : `<path class="ar" d="${d}V${H - B}H${x(0)}Z"/>`) + `<path class="li" d="${d}"/><circle class="do" cx="${x(e)}" cy="${y(P[e][1])}" r="4.5"/>`; }
  return `<div class="e-pl" data-i="${i}" tabindex="0" role="img" aria-label="${esc(X(c.name) + '. ' + head(c))}"><svg viewBox="0 0 ${W} ${H}">${g}<g class="hv" style="display:none"><line class="cr" y1="${TP}" y2="${H - B}"/><circle class="do" r="4.5"/></g></svg><div class="e-tip"></div></div>`;
}
function rank(c){ const m = Math.max(...c.pts.map(p => Math.abs(p[1]))), neg = c.pts.some(p => p[1] < 0); return `<div class="e-rk">${c.pts.map(p => `<div class="${p[0] === 'NIC' ? 'me' : ''}"><span>${esc(X(c.labels[p[0]]))}</span><i><u style="width:${Math.max(1, Math.abs(p[1]) / m * 100)}%" class="${neg && p[1] < 0 ? 'ng' : ''}"></u></i><b>${val(p[1], c)}</b></div>`).join('')}</div>`; }
function table(c){ return `<details><summary>${T('Ver los números', 'See the numbers', 'Ver os números')}</summary><table>${(c.kind === 'rank' ? c.pts.map(p => [X(c.labels[p[0]]) + ' · ' + c.yr[p[0]], p[1]]) : c.pts.slice(-24).reverse().map(p => [dl(p[0], 1), p[1]])).map(r => `<tr><td>${esc(r[0])}</td><td>${val(r[1], c)}</td></tr>`).join('')}</table></details>`; }
async function load(){ err = false; const q = '?t=' + Math.floor(Date.now() / 3e5);
  for (const u of ['https://raw.githubusercontent.com/raragoncordeiro/r-network/main/data/econ/days.json' + q, 'data/econ/days.json' + q]) try { const r = await fetch(u); if (r.ok) { const j = await r.json(); if (j.days && j.days.length && (!DB || j.updated >= DB.updated)) DB = j; if (DB) return; } } catch(e) {}
  if (!DB) err = true; }
// ---- publicaciones reales de Trading Economics: inserción oficial de X (no se copia ninguna imagen) ----
const mine = () => { try { const a = JSON.parse(localStorage.getItem('econ.posts')); return Array.isArray(a) ? a : []; } catch(e) { return []; } };
const keep = a => { try { localStorage.setItem('econ.posts', JSON.stringify(a.slice(0, 60))); } catch(e) {} };
const hid = () => { try { const a = JSON.parse(localStorage.getItem('econ.hide')); return Array.isArray(a) ? a : []; } catch(e) { return []; } };
const pid = t => (String(t).match(/(?:x|twitter)\.com\/[^\s/]+(?:\/web)?\/status(?:es)?\/(\d{8,25})/i) || [])[1];
let lim = 6;
const posts = () => { const h = hid(), a = mine().concat((SEED || []).filter(p => !mine().some(m => m.id === p.id))).filter(p => /^\d{8,25}$/.test(p.id) && !h.includes(p.id)); return a.sort((x, y) => BigInt(x.id) < BigInt(y.id) ? 1 : -1); };
const tabs = () => `<div class="e-tb">${[['te', '𝕏 Trading Economics'], ['my', '📊 ' + T('Mis 3 gráficos', 'My 3 charts', 'Meus 3 gráficos')]].map(t => `<button data-tb="${t[0]}" class="${tab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div>`;
const bindTabs = box => box.querySelectorAll('[data-tb]').forEach(b => b.onclick = () => { tab = b.dataset.tb; render(); });
// Whole @tEconomics timeline through X's official timeline embed (widgets.js): new posts show up by themselves, nothing to paste.
// If X does not show the timeline (blocked, offline, X down), fall back to the saved posts + a button to open their profile.
let wjs = null;
const widgets = () => wjs || (wjs = new Promise((ok, no) => { if (window.twttr && twttr.widgets) return ok(twttr); const s = document.createElement('script'); s.src = 'https://platform.twitter.com/widgets.js'; s.async = true; s.charset = 'utf-8';
  s.onload = () => (window.twttr && twttr.ready ? twttr.ready(ok) : no()); s.onerror = () => { wjs = null; no(); }; document.head.appendChild(s); }));
async function renderTE(box, links){
  if (tab !== 'te') return;
  const dark = (() => { const m = getComputedStyle(document.body).backgroundColor.match(/\d+/g) || [0, 0, 0]; return +m[0] + +m[1] + +m[2] < 380; })();
  const open = `<div class="e-ln"><a href="https://x.com/tEconomics" target="_blank" rel="noopener">𝕏 ${T('Abrir Trading Economics en X', 'Open Trading Economics on X', 'Abrir Trading Economics no X')}</a></div>`;
  box.innerHTML = tabs() + `<div class="e-c e-tl"><div id="eTl"><small>${T('Cargando las publicaciones de Trading Economics…', 'Loading Trading Economics posts…', 'Carregando as publicações da Trading Economics…')}</small></div>${open}</div>` + links;
  bindTabs(box);
  const el = $('eTl'); let done = false;
  const fallback = async () => { if (done || tab !== 'te' || !el.isConnected) return; done = true;
    if (!SEED) { try { const r = await fetch('data/econ/posts.json?t=' + Math.floor(Date.now() / 3e5)); SEED = r.ok ? (await r.json()).posts : []; } catch(e) { SEED = []; } }
    if (!el.isConnected) return; const A = posts();
    el.innerHTML = `<small>${T('X no mostró la lista en vivo ahora. Toca el botón de abajo para verla en X. Mientras, las últimas guardadas:', 'X did not show the live list right now. Tap the button below to see it on X. Meanwhile, the last saved ones:', 'O X não mostrou a lista ao vivo agora. Toque no botão abaixo para ver no X. Enquanto isso, as últimas salvas:')}</small>` +
      A.slice(0, lim).map(p => `<div class="e-tw"><iframe data-tw="${p.id}" loading="lazy" title="Trading Economics · X" src="https://platform.twitter.com/embed/Tweet.html?id=${p.id}&theme=${dark ? 'dark' : 'light'}&dnt=true&lang=${LG()}" allowfullscreen></iframe></div>`).join(''); };
  const timer = setTimeout(fallback, 12000);
  try { const tw = await widgets(); if (done || !el.isConnected) return;
    const w = await tw.widgets.createTimeline({sourceType:'profile', screenName:'tEconomics'}, el, {theme:dark ? 'dark' : 'light', dnt:true, chrome:'noheader nofooter noborders transparent', lang:LG(), height:Math.max(500, Math.round(innerHeight * .8))});
    if (done) return; if (w) { done = true; clearTimeout(timer); [...el.childNodes].forEach(n => { if (n !== w) n.remove(); }); } else { clearTimeout(timer); fallback(); }
  } catch(e) { clearTimeout(timer); fallback(); }
}
window.addEventListener('message', e => { if (e.origin !== 'https://platform.twitter.com') return; let m = e.data; if (typeof m === 'string') try { m = JSON.parse(m); } catch(x) { return; } m = m && m['twttr.embed']; if (!m || m.method !== 'twttr.private.resize') return;
  const h = m.params && m.params[0] && +m.params[0].height; document.querySelectorAll('#econApp [data-tw]').forEach(f => { if (f.contentWindow === e.source && h > 50 && h < 4000) f.style.height = Math.ceil(h) + 'px'; }); });
// ---- mi gráfico como imagen (para publicar o mandar) ----
async function shot(c, btn){
  const w = 1080, cs = getComputedStyle(document.body), v = n => cs.getPropertyValue(n).trim() || '#888', bg = v('--card'), tx = v('--txt'), mu = v('--mut'), ac = v('--acc'), ln = v('--line'), F = 'font-family="-apple-system,Helvetica,Arial,sans-serif"';
  const wrap = (s, n) => s.split(' ').reduce((a, x) => { const l = a[a.length - 1]; if ((l + ' ' + x).trim().length > n) a.push(x); else a[a.length - 1] = (l + ' ' + x).trim(); return a; }, ['']);
  const H1 = wrap(head(c), 36), y1 = 150, y2 = y1 + H1.length * 62; let body, h;
  if (c.kind === 'rank') { const m = Math.max(...c.pts.map(p => Math.abs(p[1]))) || 1; body = c.pts.map((p, i) => { const y = y2 + 70 + i * 58, me = p[0] === 'NIC'; return `<text x="60" y="${y + 27}" fill="${tx}" font-size="30" ${me ? 'font-weight="700"' : ''} ${F}>${esc(X(c.labels[p[0]]))}</text><rect x="300" y="${y}" width="${Math.max(3, Math.abs(p[1]) / m * 520)}" height="36" rx="6" fill="${me ? ac : mu}" opacity="${me ? 1 : p[1] < 0 ? .25 : .5}"/><text x="1020" y="${y + 27}" text-anchor="end" fill="${tx}" font-size="30" ${me ? 'font-weight="700"' : ''} ${F}>${esc(val(p[1], c))}</text>`; }).join(''); h = y2 + 70 + c.pts.length * 58 + 110; }
  else { const k = 960 / W, d = document.createElement('div'); d.innerHTML = svg(c, 0); const s = d.querySelector('svg'); s.querySelector('.hv').remove(); body = `<g transform="translate(60 ${y2 + 60}) scale(${k})"><style>text{fill:${mu};font:10px -apple-system,Helvetica,Arial,sans-serif}.gr{stroke:${ln}}.ze{stroke:${mu}}.li{fill:none;stroke:${ac};stroke-width:2;stroke-linejoin:round}.ar{fill:${ac};opacity:.1}.do{fill:${ac};stroke:${bg};stroke-width:2}.ba{fill:${ac};opacity:.45}.hot{opacity:1}</style>${new XMLSerializer().serializeToString(s).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`; h = Math.round(y2 + 60 + H * k + 110); }
  const S = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${bg}"/><rect width="100%" height="10" fill="${ac}"/><g ${F}><text x="60" y="86" style="font-size:32px;fill:${mu};font-family:-apple-system,Helvetica,Arial,sans-serif">${esc(X(c.name))}</text>${H1.map((l, i) => `<text x="60" y="${y1 + i * 62}" style="font-size:52px;font-weight:700;fill:${tx};font-family:-apple-system,Helvetica,Arial,sans-serif">${esc(l)}</text>`).join('')}<text x="60" y="${y2 + 4}" style="font-size:28px;fill:${mu};font-family:-apple-system,Helvetica,Arial,sans-serif">${esc(subs(c))}</text></g>${body}<text x="60" y="${h - 40}" style="font-size:26px;fill:${mu};font-family:-apple-system,Helvetica,Arial,sans-serif">R∞ · ${T('Fuente', 'Source', 'Fonte')}: ${esc(c.src)}</text></svg>`;
  btn.disabled = true; try { const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(S); });
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(im, 0, 0, w, h); const b = await new Promise(r => cv.toBlob(r, 'image/png')), f = new File([b], 'r8-' + c.id + '.png', {type:'image/png'});
    if (navigator.canShare && navigator.canShare({files:[f]})) await navigator.share({files:[f], text:X(c.name) + ': ' + head(c)}); else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  } catch(e) { if (e.name !== 'AbortError') alert(T('No se pudo crear la imagen.', 'Could not create the image.', 'Não foi possível criar a imagem.')); } btn.disabled = false; }
async function render(){
  const box = $('econApp'); if (!box) return;
  if (tab === 'te') return renderTE(box, `<div class="e-c"><div class="e-ln"><a href="https://tradingeconomics.com/stream" target="_blank" rel="noopener">📰 ${T('Sus noticias', 'Their news', 'Notícias')}</a><a href="https://tradingeconomics.com/calendar" target="_blank" rel="noopener">🗓️ ${T('Su calendario', 'Their calendar', 'Calendário')}</a></div></div>`); if (!DB) { box.innerHTML = `<div class="e-c">${T('Cargando…', 'Loading…', 'Carregando…')}</div>`; await load(); if (tab !== 'my') return; }
  if (!DB) { box.innerHTML = tabs() + `<div class="e-c">${T('No pude cargar los gráficos. Revisa tu internet.', 'Could not load the charts. Check your internet.', 'Não consegui carregar os gráficos. Verifique a internet.')}<button class="e-re">⟳</button></div>`; box.querySelector('.e-re').onclick = render; bindTabs(box); return; }
  const D = DB.days.find(d => d.date === day) || DB.days[0], old = Math.round((new Date().setHours(12, 0, 0, 0) - new Date(DB.days[0].date + 'T12:00')) / 864e5);
  box.innerHTML = tabs() + `<div class="e-dy">${DB.days.map(d => `<button data-d="${d.date}" class="${d === D ? 'on' : ''}">${dl(d.date)}</button>`).join('')}</div>` + (old > 1 ? `<div class="e-c">⚠ ${T(`El robot no publica desde hace ${old} días.`, `The robot has not posted for ${old} days.`, `O robô não publica há ${old} dias.`)}</div>` : '') +
    D.charts.map((c, i) => `<div class="e-c"><em>${TAG[c.slot][0]} ${T(...TAG[c.slot].slice(1))}</em><h3>${esc(X(c.name))}</h3><h2>${esc(head(c))}</h2><small>${esc(subs(c))}</small>${c.kind === 'rank' ? rank(c) : svg(c, i)}<p>💡 ${esc(X(c.why))}</p>${table(c)}<small>${T('Fuente', 'Source', 'Fonte')}: <a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.src)}</a></small><button class="e-mo" data-sh="${i}">📸 ${T('Compartir como imagen', 'Share as image', 'Compartilhar como imagem')}</button></div>`).join('');
  bindTabs(box); box.querySelectorAll('[data-sh]').forEach(b => b.onclick = () => shot(D.charts[+b.dataset.sh], b));
  box.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const s = b.parentNode.scrollLeft; day = b.dataset.d; render().then(() => box.querySelector('.e-dy').scrollLeft = s); });
  box.querySelectorAll('.e-pl').forEach(el => { const c = D.charts[+el.dataset.i], P = c.pts, bars = c.kind === 'bars', hv = el.querySelector('.hv'), tip = el.querySelector('.e-tip'), li = el.querySelector('.li'); let cur = P.length - 1;
    const show = k => { cur = k = Math.max(0, Math.min(P.length - 1, k)); const iw = W - L - R, x = bars ? L + iw * (k + .5) / P.length : L + iw * k / (P.length - 1); hv.style.display = ''; hv.children[0].setAttribute('x1', x); hv.children[0].setAttribute('x2', x);
      const dot = hv.children[1]; if (bars) dot.style.display = 'none'; else { const q = (() => { let a = 0, b = li.getTotalLength(); for (let i = 0; i < 24; i++) { const m = (a + b) / 2; li.getPointAtLength(m).x < x - .01 ? a = m : b = m; } return li.getPointAtLength(b); })(); dot.setAttribute('cx', x); dot.setAttribute('cy', q.y); }
      tip.innerHTML = `<b>${val(P[k][1], c)}</b> ${dl(P[k][0], 1)}`; tip.style.display = 'block'; const w = el.clientWidth, px = x / W * w; tip.style.left = Math.max(0, Math.min(w - tip.offsetWidth, px - tip.offsetWidth / 2)) + 'px'; };
    const at = e => { const r = el.getBoundingClientRect(), u = ((e.clientX - r.left) / r.width * W - L) / (W - L - R); show(bars ? Math.floor(u * P.length) : Math.round(u * (P.length - 1))); }, off = () => { hv.style.display = 'none'; tip.style.display = 'none'; };
    el.onpointermove = el.onpointerdown = at; el.onpointerleave = off; el.onblur = off; el.onkeydown = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(cur + (e.key === 'ArrowLeft' ? -1 : 1)); } }; });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && document.body.classList.contains('econ')) if (tab === 'my') load().then(render); });
window.econRender = render; if (document.body.classList.contains('econ')) render();
})();
