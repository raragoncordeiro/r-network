/* ===== PAPERS AL KINDLE — lo que mandó el robot (kindle/send.py) y pedidos por autor ===== */
(function(){
const $ = id => document.getElementById(id), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LG = () => { try { const l = JSON.parse(localStorage.getItem('arq.lang')); return ['es','en','pt'].includes(l) ? l : 'es'; } catch(e) { return 'es'; } };
const T = (es, en, pt) => ({es, en, pt})[LG()], url = u => /^https?:\/\//i.test(u || '') ? esc(u) : '#';
const RP = 'https://github.com/raragoncordeiro/r-network', MAX = 10;
let C = null, S = [], err = false, tab = 'env', au = 0, q = '', lim = 20, pick = new Set();
async function js(f){ const t = '?t=' + Math.floor(Date.now() / 6e4);
  for (const b of ['https://raw.githubusercontent.com/raragoncordeiro/r-network/main/', '']) try { const r = await fetch(b + f + t); if (r.ok) return await r.json(); if (r.status === 404) return null; } catch(e) {}
  throw 0; }
async function load(){ err = false; try { const [c, s] = await Promise.all([js('data/kindle/catalog.json'), js('data/kindle/sent.json')]); C = c || C; S = s || []; } catch(e) { err = true; } }
const day = d => new Date(d + 'T12:00').toLocaleDateString(({es:'es', en:'en-US', pt:'pt-BR'})[LG()], {weekday:'long', day:'numeric', month:'long'});
const order = t => window.open(RP + '/issues/new?title=' + encodeURIComponent('[KINDLE] ' + t) + '&body=' + encodeURIComponent(T('Pedido desde mi app.', 'Order from my app.', 'Pedido do meu app.')), '_blank');
const tabs = () => `<div class="k-tb"><button data-t="env" class="${tab === 'env' ? 'on' : ''}">📬 ${T('Enviados', 'Sent', 'Enviados')}</button><button data-t="cat" class="${tab === 'cat' ? 'on' : ''}">📚 ${T('Por autor', 'By author', 'Por autor')}</button></div>`;
const tip = () => `<small>${T('Se abre GitHub con el pedido escrito: toca Create. Llega en unos minutos.', 'GitHub opens with the order written: tap Create. It arrives in a few minutes.', 'O GitHub abre com o pedido escrito: toque em Create. Chega em alguns minutos.')}</small>`;
function vEnv(){
  const by = {}; S.forEach(p => (by[p.enviado] = by[p.enviado] || []).push(p));
  let h = `<div class="k-c"><h3>${T('5 papers cada domingo en la tarde', '5 papers every Sunday afternoon', '5 papers todo domingo à tarde')}</h3>${S.length ? `${S.length} ${T('enviados hasta hoy', 'sent so far', 'enviados até hoje')}` : T('Todavía no se ha enviado nada. Falta conectar tu Gmail y el correo del Kindle, una sola vez.', 'Nothing sent yet. Your Gmail and Kindle address must be connected once.', 'Nada enviado ainda. Falta conectar seu Gmail e o e-mail do Kindle, uma única vez.')}
    ${S.length ? `<button class="k-b" id="kNow">📤 ${T('Mandar 5 ahora', 'Send 5 now', 'Enviar 5 agora')}</button>${tip()}` : `<a class="k-b" href="${RP}/settings/secrets/actions" target="_blank" rel="noopener">🔑 ${T('Conectar', 'Connect', 'Conectar')}</a><small>GMAIL_USER · GMAIL_APP_PASSWORD · KINDLE_EMAIL</small><button class="k-b" id="kNow">📤 ${T('Ya conecté: mandar los primeros 5', 'Connected: send the first 5', 'Já conectei: enviar os primeiros 5')}</button>${tip()}`}</div>`;
  Object.keys(by).sort().reverse().forEach(d => h += `<div class="k-c"><h3>📬 ${esc(day(d))}</h3>${by[d].map(p => `<div class="k-r"><div><a href="${url(p.u || p.id)}" target="_blank" rel="noopener">${esc(p.titulo)}</a><small>${esc(p.autor)} · ${esc(p['año'])}</small></div></div>`).join('')}</div>`);
  return h; }
function rows(){ const A = C.autores[au], ok = new Set(S.map(p => p.w)), k = q.trim().toLowerCase(), L = A.p.filter(p => !k || (p.t + ' ' + p.y).toLowerCase().includes(k));
  return `<div class="k-c">${L.slice(0, lim).map(p => `<div class="k-r"><div><a href="${url(p.u)}" target="_blank" rel="noopener">${esc(p.t)}</a><small>${esc(p.y)} · ${esc(({pt:'português', es:'español', en:'English', fr:'français'})[p.l] || p.l)} · ${esc(p.c)} ${T('citas', 'citations', 'citações')}${ok.has(p.id) ? ' · ✅ ' + T('enviado', 'sent', 'enviado') : ''}</small></div><button data-p="${esc(p.id)}" class="${pick.has(p.id) ? 'on' : ''}" aria-pressed="${pick.has(p.id)}" aria-label="${T('Escoger', 'Pick', 'Escolher')}">${pick.has(p.id) ? '✓' : '+'}</button></div>`).join('') || T('Nada con esa palabra.', 'Nothing with that word.', 'Nada com essa palavra.')}
    ${L.length > lim ? `<button class="k-b" id="kMore">${T('Ver más', 'See more', 'Ver mais')} (${L.length - lim})</button>` : ''}</div>`; }
const bar = () => pick.size ? `<div class="k-go"><button class="k-b" id="kGo">📤 ${T(`Mandar ${pick.size} al Kindle`, `Send ${pick.size} to Kindle`, `Enviar ${pick.size} ao Kindle`)}</button></div>` : '';
function bind(){
  $('kinRows').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const i = b.dataset.p; if (pick.has(i)) pick.delete(i); else if (pick.size < MAX) pick.add(i); else return alert(T('Máximo 10 por pedido.', 'Up to 10 per order.', 'Máximo 10 por pedido.')); draw(); });
  if ($('kMore')) $('kMore').onclick = () => { lim += 20; draw(); };
  if ($('kGo')) $('kGo').onclick = () => { order([...pick].join(' ')); pick.clear(); draw(); }; }
function draw(){ $('kinRows').innerHTML = rows(); $('kinBar').innerHTML = bar(); bind(); }
function paint(){ const box = $('kinApp'); if (!box) return; const sl = (box.querySelector('.k-au') || {}).scrollLeft || 0;
  if (err && !C) box.innerHTML = tabs() + `<div class="k-c">${T('No pude cargar los papers. Revisa tu internet.', 'Could not load the papers. Check your internet.', 'Não consegui carregar os papers. Verifique a internet.')}<button class="k-b" id="kRe">⟳</button></div>`;
  else if (tab === 'env') box.innerHTML = tabs() + vEnv();
  else if (!C) box.innerHTML = tabs() + `<div class="k-c">${T('El catálogo todavía no está listo.', 'The catalog is not ready yet.', 'O catálogo ainda não está pronto.')}</div>`;
  else { box.innerHTML = tabs() + `<div class="k-au">${C.autores.map((a, i) => `<button data-a="${i}" class="${i === au ? 'on' : ''}">${esc(a.n)}</button>`).join('')}</div><input class="k-q" id="kQ" placeholder="🔎 ${T('Buscar en sus títulos', 'Search titles', 'Buscar nos títulos')}" value="${esc(q)}"><div id="kinRows"></div><div id="kinBar"></div>`;
    box.querySelector('.k-au').scrollLeft = sl; box.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { au = +b.dataset.a; q = ''; lim = 20; paint(); }); $('kQ').oninput = e => { q = e.target.value; lim = 20; draw(); }; draw(); }
  box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; paint(); });
  if ($('kNow')) $('kNow').onclick = () => order('semana'); if ($('kRe')) $('kRe').onclick = render; }
async function render(){ const box = $('kinApp'); if (!box) return; if (!C) box.innerHTML = '<div class="k-c">⏳</div>'; await load(); paint(); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && document.body.classList.contains('kin') && tab === 'env') load().then(paint); });
window.kinRender = render; if (document.body.classList.contains('kin')) render();
})();
