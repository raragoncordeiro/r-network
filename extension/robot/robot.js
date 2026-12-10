// R∞ Robot — the nightly job. Reads Encuentra24, merges with yesterday's market.json, writes
// data/market.json + data/history.json + data/status.json to GitHub in ONE commit. The app reads those files,
// so when this finishes the app is up to date (it reloads data every 10 min / on ⟳).
const $ = id => document.getElementById(id);
const BASE = 'https://www.encuentra24.com/nicaragua-en/';
const FX = 36.62;                       // NIO per USD (same as the app)
const MAX_PAGES = 400, DETAILS_PER_NIGHT = 200, PAUSE = 1200;
const CATS = [
  ['casas', 'real-estate-for-sale-houses-homes', 'venta'], ['apartamentos', 'real-estate-for-sale-apartments-condos', 'venta'],
  ['terrenos', 'real-estate-for-sale-lots-land', 'venta'], ['fincas', 'real-estate-for-sale-farms', 'venta'],
  ['playa', 'real-estate-for-sale-beachfront-homes-and-lots', 'venta'], ['comercial', 'real-estate-for-sale-commercial', 'venta'],
  ['negocios', 'real-estate-for-sale-business', 'venta'], ['oficinas', 'real-estate-for-sale-offices', 'venta'],
  ['edificios', 'real-estate-for-sale-buildings', 'venta'], ['islas', 'real-estate-for-sale-island-properties', 'venta'],
  ['renta_casas', 'real-estate-for-rent-houses', 'renta'], ['renta_aptos', 'real-estate-for-rent-apartments', 'renta'],
  ['renta_local', 'real-estate-for-rent-comercial', 'renta'], ['renta_ofic', 'real-estate-for-rent-offices', 'renta']
].map(([key, slug, op]) => ({ key, slug, op }));

const qs = new URLSearchParams(location.search), AUTO = qs.get('auto') === '1';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const day = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const median = a => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const r2 = v => v == null ? null : Math.round(v * 100) / 100;
function log(msg, cls) { const p = document.createElement('div'); if (cls) p.className = cls; p.textContent = new Date().toLocaleTimeString() + '  ' + msg; $('log').prepend(p); console.log('[R∞ Robot]', msg); }
function bar(pct, txt) { $('bar').style.width = Math.max(2, Math.min(100, pct)) + '%'; $('barTxt').textContent = txt || ''; document.title = Math.round(pct) + '% · R∞ Robot'; }

// ---------- settings ----------
async function cfg() { return chrome.storage.local.get(['token', 'repo', 'branch', 'lastOkDay', 'lastRun', 'mode']); }
async function initUI() {
  const c = await cfg();
  $('repo').value = c.repo || 'raragoncordeiro/r-network'; $('branch').value = c.branch || 'main';
  $('token').placeholder = c.token ? '•••••••• guardado (pega uno nuevo para cambiarlo)' : 'github_pat_…';
  const L = c.lastRun; $('last').innerHTML = L ? `<b>${L.ok ? '✅' : '❌'} ${L.day}</b> · ${new Date(L.at).toLocaleString()} · ${L.active || 0} activos · ${L.pages || 0} páginas${L.err ? ' · ' + L.err : ''}` : 'Nunca ha corrido en esta computadora.';
  $('save').onclick = async () => { const v = { repo: $('repo').value.trim(), branch: $('branch').value.trim() || 'main' }; if ($('token').value.trim()) v.token = $('token').value.trim();
    await chrome.storage.local.set(v); $('token').value = ''; log('Guardado ✔', 'ok'); initUI(); chrome.runtime.sendMessage({ cmd: 'reschedule' }); };
  $('check').onclick = () => checkGitHub().catch(e => log('GitHub: ' + e.message, 'err'));
  $('test').onclick = () => run({ test: true }).catch(e => log(e.message, 'err'));
  $('go').onclick = () => run({ test: false }).catch(e => log(e.message, 'err'));
}

// ---------- GitHub ----------
async function gh(path, opt = {}) {
  const c = await cfg(); if (!c.token) throw new Error('Falta el token de GitHub (pégalo arriba y Guardar).');
  const r = await fetch('https://api.github.com/repos/' + (c.repo || 'raragoncordeiro/r-network') + path, { ...opt,
    headers: { Authorization: 'Bearer ' + c.token, Accept: opt.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opt.body ? { 'Content-Type': 'application/json' } : {}) } });
  if (!r.ok) { const t = (await r.text()).slice(0, 160); if (r.status === 403 && /not accessible by personal access token/i.test(t)) throw new Error('El token NO tiene permiso de escritura. Crea uno clásico en github.com/settings/tokens/new con ☑ repo, pégalo abajo y Guardar.'); throw new Error('GitHub ' + r.status + ' ' + path + ' ' + t); }
  return opt.raw ? r.text() : r.json();
}
async function checkGitHub() {
  const c = await cfg(); const repo = await gh('');
  log(`GitHub OK: ${repo.full_name} · permiso de escritura: ${repo.permissions && repo.permissions.push ? 'sí ✅' : 'NO ❌'}`, repo.permissions && repo.permissions.push ? 'ok' : 'err');
  const st = JSON.parse(await gh('/contents/data/status.json?ref=' + (c.branch || 'main'), { raw: true }));
  log('Último dato del robot en la app: ' + st.day + (st.ok ? ' ✅' : ' ❌ ' + (st.err || '')));
}
async function readJSON(file, branch) { try { return JSON.parse(await gh('/contents/' + file + '?ref=' + branch, { raw: true })); } catch (e) { if (/ 404 /.test(e.message)) return null; throw e; } }
// one commit with several files; retries if another agent pushed meanwhile
async function commit(files, message, branch) {
  for (let i = 0; i < 4; i++) {
    const ref = await gh('/git/ref/heads/' + branch); const head = ref.object.sha;
    const hc = await gh('/git/commits/' + head);
    const tree = [];
    for (const [path, content] of Object.entries(files)) {
      const b = await gh('/git/blobs', { method: 'POST', body: JSON.stringify({ content, encoding: 'utf-8' }) });
      tree.push({ path, mode: '100644', type: 'blob', sha: b.sha });
    }
    const t = await gh('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: hc.tree.sha, tree }) });
    const cm = await gh('/git/commits', { method: 'POST', body: JSON.stringify({ message, tree: t.sha, parents: [head] }) });
    try { await gh('/git/refs/heads/' + branch, { method: 'PATCH', body: JSON.stringify({ sha: cm.sha }) }); return cm.sha; }
    catch (e) { if (!/ 422 /.test(e.message)) throw e; log('Otro agente subió algo al mismo tiempo, reintento…'); await sleep(3000 + i * 4000); }
  }
  throw new Error('No pude subir (conflicto) después de 4 intentos');
}

// ---------- fetching ----------
let viaTab = false;
async function getHTML(url) {
  if (!viaTab) {
    try { const r = await fetch(url, { credentials: 'include', headers: { 'Accept-Language': 'en-US,en;q=0.9,es;q=0.8' } });
      const h = await r.text(); if (r.ok && !R24.looksBlocked(h)) return h;
      log(`fetch normal no sirvió (${r.status}, ${h.length} letras, título: "${((h.match(/<title[^>]*>([^<]*)/i) || [])[1] || '').slice(0, 60)}"); paso a modo pestaña`, 'warn'); } catch (e) { log('fetch falló (' + e.message + '); paso a modo pestaña', 'warn'); }
    viaTab = true;
  }
  const r = await chrome.runtime.sendMessage({ cmd: 'tabFetch', url });
  if (!r || !r.ok) throw new Error('No pude abrir ' + url + ' (' + (r && r.err) + ')');
  if (R24.looksBlocked(r.html)) throw new Error('Encuentra24 pide verificación en ' + url + ' (título: "' + ((r.html.match(/<title[^>]*>([^<]*)/i) || [])[1] || '').slice(0, 60) + '") — ábrelo una vez a mano en Chrome.');
  return r.html;
}
const DP = new DOMParser();
const toDoc = h => DP.parseFromString(h, 'text/html');

// ---------- the run ----------
let RUNNING = false;
async function run({ test }) {
  if (RUNNING) return; RUNNING = true; $('go').disabled = $('test').disabled = true;
  const c = await cfg(), branch = c.branch || 'main', D = day(), started = Date.now(), runId = started.toString(36);
  const debug = [];
  let pages = 0;
  try {
    log((test ? '🧪 PRUEBA (no sube nada) ' : '🤖 Corrida ') + D + (qs.get('why') ? ' · ' + qs.get('why') : ''));
    bar(1, 'Leyendo datos de ayer…');
    const M = (test ? null : await readJSON('data/market.json', branch)) || (test ? { listings: [] } : null);
    if (!M) throw new Error('No pude leer data/market.json del repo');
    const H = test ? [] : (await readJSON('data/history.json', branch) || []);
    const old = new Map(M.listings.map(o => [o.id, o]));
    const prevActive = {}; M.listings.forEach(o => { if (o.a === 1) prevActive[o.c] = (prevActive[o.c] || 0) + 1; });
    const knownLocs = [...new Set(M.listings.map(o => o.loc).filter(L => L && L.length > 3))].sort((a, b) => b.length - a.length);

    const seen = new Map(), catOk = {};
    for (let ci = 0; ci < CATS.length; ci++) {
      const cat = CATS[ci]; let url = BASE + cat.slug, n = 0, p = 0;
      const ids = new Set(); let ended = false;
      while (url && p < (test ? 2 : MAX_PAGES)) {
        bar(3 + 72 * (ci + p / 40 / 1) / CATS.length, `${cat.key} · página ${p + 1} · ${seen.size} anuncios`);
        let html; try { html = await getHTML(url); } catch (e) { log(cat.key + ': ' + e.message, 'err'); break; }
        pages++; p++;
        const doc = toDoc(html), res = R24.parseList(doc, cat, knownLocs);
        const fresh = res.items.filter(o => !ids.has(o.id));
        if (p === 1) debug.push({ cat: cat.key, url, len: html.length, title: (doc.title || '').slice(0, 120), found: res.items.length, next: res.next,
          sample: res.items.slice(0, 2), cardHtml: (() => { const a = doc.querySelector('a[href*="/' + cat.slug + '/"]'); let e = a; for (let i = 0; e && i < 6; i++) e = e.parentElement; return e ? e.outerHTML.replace(/\s+/g, ' ').slice(0, 5000) : ''; })(), card: fresh.length ? '' : html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/gi, '').slice(0, 6000) });
        if (!fresh.length) { ended = true; break; }
        fresh.forEach(o => { ids.add(o.id); seen.set(o.id, o); }); n += fresh.length;
        url = res.next && res.next !== url ? res.next : null; if (!url) ended = true;
        await sleep(PAUSE + Math.random() * 600);
      }
      const prev = prevActive[cat.key] || 0;
      catOk[cat.key] = !test && ended && n > 0 && (prev < 20 || n >= prev * 0.8);   // only if it reached the LAST page   // finished well enough to mark missing ones as gone
      log(`${cat.key}: ${n} anuncios en ${p} pág.${prev ? ' (ayer ' + prev + ')' : ''}${catOk[cat.key] || test ? '' : ' ⚠️ incompleto: no marco salidas'}`, n ? (catOk[cat.key] || test ? '' : 'warn') : 'err');
    }
    const total = seen.size, prevTotal = Object.values(prevActive).reduce((a, b) => a + b, 0);
    const sampleOk = [...seen.values()].slice(0, 300), priced = sampleOk.filter(o => o.p > 0).length / Math.max(1, sampleOk.length);
    log(`Total: ${total} anuncios · ${(priced * 100).toFixed(0)}% con precio · ${sampleOk.filter(o => o.loc).length}/${sampleOk.length} con lugar`);
    if (test) { $('sample').textContent = JSON.stringify(debug.map(d => ({ cat: d.cat, found: d.found, next: d.next, sample: d.sample })), null, 1); bar(100, 'Prueba lista'); return; }

    // safety net: if the site changed and the parser broke, keep yesterday's data and report the problem
    if (total < Math.max(500, prevTotal * 0.3) || priced < 0.5) {
      const err = `Lectura rara: ${total} anuncios (ayer ${prevTotal}), ${(priced * 100).toFixed(0)}% con precio. No toqué los datos de ayer.`;
      await commit({ 'data/status.json': JSON.stringify({ ok: false, at: new Date().toISOString(), day: M.day, tried: D, err, pages, rows: total, active: prevTotal, test: false, robot: '2.0.2' }),
        'data/robot-debug.json': JSON.stringify({ at: new Date().toISOString(), debug }, null, 1) }, 'Robot: ERROR ' + D, branch);
      throw new Error(err + ' Subí data/robot-debug.json para que Claude arregle el lector.');
    }

    // ---------- merge ----------
    bar(76, 'Uniendo con los datos de ayer…');
    let nNew = 0, nGone = 0, nPrice = 0;
    for (const [id, s] of seen) {
      const o = old.get(id);
      if (!o) { const n = { a: 1, c: s.c, cur: s.cur || 'USD', fs: D, id, img: s.img || '', loc: s.loc || '', ls: D, p: s.p || 0, ph: [[D, s.p || 0]], red: s.red || 0, rs: runId, sel: s.sel || '', t: s.t, tag: s.tag || '', url: s.url };
        ['m2', 'bd', 'ba', 'pk'].forEach(k => { if (s[k] != null) n[k] = s[k]; }); old.set(id, n); nNew++; continue; }
      o.a = 1; o.ls = D; o.rs = runId; delete o.gd; o.c = s.c; o.url = s.url || o.url;
      if (s.t) o.t = s.t; if (s.img) o.img = s.img; if (s.loc) o.loc = s.loc; if (s.sel) o.sel = s.sel;
      if (s.tag) o.tag = s.tag; o.red = s.red || 0;   // keep yesterday's label if today's card didn't show one
      ['m2', 'bd', 'ba', 'pk'].forEach(k => { if (s[k] != null) o[k] = s[k]; });
      if (s.p > 0) { if (s.p !== o.p) { o.ph = o.ph || []; if (o.ph.length && o.ph[o.ph.length - 1][0] === D) o.ph[o.ph.length - 1][1] = s.p; else o.ph.push([D, s.p]); nPrice++; } o.p = s.p; o.cur = s.cur || o.cur; }
    }
    for (const o of old.values()) if (o.a === 1 && o.ls !== D && catOk[o.c]) { o.a = 0; o.gd = D; nGone++; }
    log(`Nuevos ${nNew} · salieron ${nGone} · cambiaron de precio ${nPrice}`, 'ok');

    // ---------- detail pages (water, power, road, lot, map) — ~200 per night, farms & land first ----------
    const pri = { fincas: 0, terrenos: 1, playa: 2, islas: 2, casas: 3 };
    const todo = [...old.values()].filter(o => o.a === 1 && !o.dt && pri[o.c] != null).sort((a, b) => pri[a.c] - pri[b.c] || (b.fs > a.fs ? 1 : -1)).slice(0, DETAILS_PER_NIGHT);
    let dOk = 0;
    for (let i = 0; i < todo.length; i++) {
      const o = todo[i]; bar(78 + 17 * i / todo.length, `Leyendo detalle ${i + 1}/${todo.length}`);
      try { const d = R24.parseDetail(toDoc(await getHTML(BASE + o.url)));
        Object.entries(d).forEach(([k, v]) => { if (v != null && !(Array.isArray(v) && !v.length && k !== 'f')) o[k] = v; }); o.dt = D; dOk++; }
      catch (e) { if (i < 3) log('detalle: ' + e.message, 'warn'); }
      await sleep(PAUSE);
    }
    log(`Detalles leídos: ${dOk}`);

    // ---------- history (same numbers the app shows) ----------
    const listings = [...old.values()].sort((a, b) => a.c.localeCompare(b.c) || a.id.localeCompare(b.id));
    const usd = o => o.cur === 'NIO' ? o.p / FX : o.p;
    const ppm = o => { if (!o.m2 || o.m2 < 15 || !(o.p > 0)) return null; const v = usd(o) / o.m2; return v > 0.005 && v < 50000 ? v : null; };
    const cats = {};
    for (const cat of CATS) {
      const act = listings.filter(o => o.c === cat.key && o.a === 1); if (!act.length) continue;
      const loc = {}; act.forEach(o => { const v = ppm(o); if (v != null && o.loc) (loc[o.loc] = loc[o.loc] || []).push(v); });
      const L = {}; Object.keys(loc).sort().forEach(k => { if (loc[k].length >= 3) L[k] = [r2(median(loc[k])), loc[k].length]; });
      cats[cat.key] = { loc: L, medP: median(act.map(usd).filter(v => v > 0)), medPm2: r2(median(act.map(ppm).filter(v => v != null))), n: act.length,
        nuevos: act.filter(o => o.fs === D).length, salieron: listings.filter(o => o.c === cat.key && o.gd === D).length };
    }
    const H2 = H.filter(h => h.d !== D).concat([{ cats, d: D }]).slice(-400);
    const active = listings.filter(o => o.a === 1).length;
    const M2 = { updated: new Date().toISOString(), day: D, test: false, photoPrefix: 'https://photos.encuentra24.com/t_or_fh_m/f_auto/v1/', urlPrefix: BASE, cats: CATS, listings };
    const status = { ok: true, at: new Date().toISOString(), day: D, pages, rows: total, active, test: false, robot: '2.0.2', nuevos: nNew, salieron: nGone, precio: nPrice, detalles: dOk };

    bar(96, 'Subiendo a GitHub…');
    const sha = await commit({ 'data/robot-debug.json': JSON.stringify({ at: new Date().toISOString(), robot: '2.0.2', debug: debug.filter(d => ['casas', 'fincas', 'renta_casas'].includes(d.cat)) }, null, 1), 'data/market.json': JSON.stringify(M2), 'data/history.json': JSON.stringify(H2), 'data/status.json': JSON.stringify(status) }, 'Robot: datos ' + D, branch);
    log(`✅ Subido (${sha.slice(0, 7)}). La app ya tiene los datos de hoy: ${active} activos.`, 'ok');
    // if the Broker already worked with yesterday's data, ask the dispatcher to run it again
    if (new Date().getHours() >= 7) { try { await gh('/issues', { method: 'POST', body: JSON.stringify({ title: '[RUN] broker — Robot: datos nuevos ' + D + ' (el robot corrió tarde)', body: 'El robot terminó a las ' + new Date().toLocaleTimeString() + '. Corre el Broker con los datos de hoy.' }) }); log('Pedí al Broker que corra otra vez con los datos nuevos.'); } catch (e) { log('No pude crear la orden para el Broker: ' + e.message, 'warn'); } }
    await chrome.storage.local.set({ lastOkDay: D, lastRun: { ok: true, day: D, at: Date.now(), active, pages } });
    bar(100, `Listo en ${Math.round((Date.now() - started) / 60000)} min`);
    if (AUTO) setTimeout(() => window.close(), 15000);
  } catch (e) {
    log('❌ ' + e.message, 'err'); bar(100, 'Error');
    await chrome.storage.local.set({ lastRun: { ok: false, day: D, at: Date.now(), pages, err: e.message.slice(0, 200) } });
    if (AUTO) setTimeout(() => window.close(), 120000);
  } finally { RUNNING = false; $('go').disabled = $('test').disabled = false; await chrome.storage.local.remove('running'); initUI(); }
}

initUI().then(async () => { if (AUTO) run({ test: false }); });
