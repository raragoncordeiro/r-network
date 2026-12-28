/* R∞ i18n runtime — translates the Spanish UI of every section (Networking, Real Estate, Goals, Formulador, menus) to EN/PT.
   Arquitectura and Mi Equipo keep their own built-in translations. Data (listing titles, names, feeds) is left as is. */
(function(){
const L3 = ['es','en','pt'];
const lang = () => { try { const l = JSON.parse(localStorage.getItem('arq.lang')); return L3.includes(l) ? l : 'es'; } catch(e) { return 'es'; } };
const LET = 'A-Za-zÀ-ÿ';
const isL = ch => /[A-Za-zÀ-ÿ]/.test(ch);
const PH = I18N_PHRASE.slice().sort((a, b) => b[0].length - a[0].length).map(p => { const e = p[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return {re:new RegExp((isL(p[0][0]) ? '(^|[^' + LET + '])' : '()') + e + (isL(p[0].slice(-1)) ? '(?=$|[^' + LET + '])' : ''), 'g'), en:p[1], pt:p[2]}; });
const RX = [[/^hace (.+)$/, '$1 ago', 'há $1']];
const SKIP = 'script,style,#arqNav,.aview,#cmdNav,.cview:not(#c-buyer):not(#c-scout),#langSel,svg,canvas,.ti,[data-notr],#globe,#net,.x-name,.x-pk b,.x-sug span>:first-child,textarea,#meet';
const split = s => { const m = s.match(/^([^A-Za-zÀ-ÿ¿¡]*)([\s\S]*?)([^A-Za-zÀ-ÿ0-9?!.)%²]*)$/); return m ? [m[1], m[2], m[3]] : ['', s, '']; };
function tr(s, l){
  if (l === 'es' || !s || !/[A-Za-zÀ-ÿ]{2}/.test(s)) return s;
  const i = l === 'en' ? 0 : 1, [pre, core, suf] = split(s);
  const ex = I18N_EXACT[core]; if (ex) return pre + ex[i] + suf;
  const t = core.trim(); if (I18N_EXACT[t]) return pre + core.replace(t, I18N_EXACT[t][i]) + suf;
  const cn = core.match(/^(.*?)(\s*\(\d+\))$/); if (cn && I18N_EXACT[cn[1].trim()]) return pre + I18N_EXACT[cn[1].trim()][i] + cn[2] + suf;
  for (const [re, en, pt] of RX) if (re.test(core)) return pre + core.replace(re, l === 'en' ? en : pt) + suf;
  let rx = false; for (const [re, en, pt] of I18N_RX) if (re.test(s)) { s = s.replace(re, l === 'en' ? en : pt); rx = true; }
  if (rx) return ph(s, l);
  if (core.includes(' · ')) { const parts = core.split(' · '); if (parts.some(p => I18N_EXACT[p.trim()])) return pre + parts.map(p => I18N_EXACT[p.trim()] ? p.replace(p.trim(), I18N_EXACT[p.trim()][i]) : ph(p, l)).join(' · ') + suf; }
  return pre + ph(core, l) + suf;
}
function ph(s, l){ let o = s; for (const p of PH) o = o.replace(p.re, (m, b) => b + (l === 'en' ? p.en : p.pt)); return o.replace(/ {2,}/g, ' '); }
const ORIG = new WeakMap(), AORIG = new WeakMap();
let busy = false;
function doNode(n, l){
  const p = n.parentElement; if (!p || p.closest(SKIP)) return; if (p.tagName === 'OPTION' && !p.hasAttribute('value')) return;
  let r = ORIG.get(n); const v = n.nodeValue;
  if (!r || (v !== r.out)) { r = {es:v, out:v}; ORIG.set(n, r); }
  const out = tr(r.es, l); if (out !== v) { r.out = out; n.nodeValue = out; } else r.out = v;
}
function doAttrs(e, l){
  if (e.closest(SKIP.replace(',textarea', ''))) return;
  ['placeholder','title'].forEach(a => { const v = e.getAttribute(a); if (!v) return; let m = AORIG.get(e); if (!m) { m = {}; AORIG.set(e, m); }
    let r = m[a]; if (!r || v !== r.out) r = m[a] = {es:v, out:v}; const out = tr(r.es, l); if (out !== v) { r.out = out; e.setAttribute(a, out); } });
}
function run(root){
  const l = lang(); busy = true;
  try {
    const w = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) doNode(n, l);
    (root && root.querySelectorAll ? root : document.body).querySelectorAll('[placeholder],[title]').forEach(e => doAttrs(e, l));
    if (root && root.nodeType === 1 && (root.hasAttribute('placeholder') || root.hasAttribute('title'))) doAttrs(root, l);
  } finally { busy = false; }
}
let q = new Set(), sched = false;
const mo = new MutationObserver(ms => { if (busy) return; ms.forEach(m => { if (m.type === 'characterData') q.add(m.target.parentNode || m.target); else m.addedNodes.forEach(x => q.add(x.nodeType === 3 ? x.parentNode : x)); if (m.type === 'attributes') q.add(m.target); });
  if (!sched) { sched = true; queueMicrotask(() => { sched = false; const items = [...q]; q.clear(); if (lang() === 'es' && !items.length) return; items.forEach(x => x && x.isConnected && run(x)); }); } });
mo.observe(document.body, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['placeholder','title']});
window.i18nRun = run; window.i18nTr = tr;
// language selector everywhere
function syncSel(){ document.querySelectorAll('#langSel button').forEach(b => b.classList.toggle('on', b.dataset.l === lang())); }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#langSel button'); if (!b) return;
  setTimeout(() => { try { localStorage.setItem('arq.lang', JSON.stringify(b.dataset.l)); } catch(x) {} syncSel(); document.documentElement.lang = b.dataset.l;
    const bd = document.body.classList; if (bd.contains('goals') && window.goalsRender) window.goalsRender(); if (bd.contains('feed') && window.feedRender) window.feedRender(); if (bd.contains('vac') && window.vacRender) window.vacRender(); if (bd.contains('econ') && window.econRender) window.econRender(); if (bd.contains('kin') && window.kinRender) window.kinRender(); run(document.body); }, 0); }, true);
document.documentElement.lang = lang(); syncSel(); run(document.body);
})();
