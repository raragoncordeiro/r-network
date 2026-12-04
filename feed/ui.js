/* ===== FORMULADOR — copia del "Creador de Mineral Max v2.4" de R (Calculadora → Mineral) ===== */
(function(){
const B = window.BRC, $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const isN = v => typeof v === 'number' && isFinite(v);
const fx = (v, d) => isN(v) ? v.toLocaleString('en-US', {minimumFractionDigits:d ?? 2, maximumFractionDigits:d ?? 2}) : '—';
const pnum = v => { if (v === '' || v == null) return null; const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : null; };
const KEY = 'feed.v2';
const DEF = () => ({scr:'req', inp:Object.assign({}, B.DEFAULT_IN),
  mix:{rows:[{n:'Milho fubá',kg:13,price:0.6},{n:'Feijão moído',kg:1,price:1.5},{n:'Mandioca raspa',kg:46,price:0.25},{n:'Soja Farelo',kg:30,price:1.1},
    {n:'SAL COMUM',kg:1,price:0.5},{n:'Melaço',kg:1,price:0.25},{n:'Ureia',kg:4,price:1.3},{n:'SUPRASAL BRC 160',kg:5,price:5}],
    pctPV:0.3, mode:'pasto', pasture:[{n:'Capim Mombaça',pct:100}], aa:{}},
  opt:{goal:true, r1:true, r4:true, urea:true, minerals:true}, custom:[]});
let S = (() => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && v.inp && v.mix ? v : DEF(); } catch(e) { return DEF(); } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e) {} };
let BASE = [], BUY = null, optMsg = null, openSug = null;
const foods = () => { const m = {}; BASE.forEach(f => m[f.n] = f); (S.custom || []).forEach(f => m[f.n] = f); return Object.values(m); };
fetch('data/feed/alimentos.json?t=' + Date.now()).then(r => r.json()).then(j => { BASE = j; if (document.body.classList.contains('feed')) render(); }).catch(() => {});
fetch('data/agents/buyer/prices.json?t=' + Date.now()).then(r => r.ok ? r.json() : null).then(j => { BUY = j; if (document.body.classList.contains('feed')) render(); }).catch(() => {});

// ---- etiquetas (valores internos = los del Excel) ----
const CAT_L = {'Crescimento e Terminação':['Crecimiento y terminación','Recría y terminación (machos enteros, castrados o hembras), a pasto o en confinamiento. Incluye carcaza, agua y aminoácidos.'],
  'Vaca em lactação':['Vaca en lactancia','Vacas de carne lactantes, primíparas o multíparas; producción de leche según la semana de lactancia.'],
  'Bezerro ao pé da vaca':['Ternero al pie de la vaca','Terneros mamando, con consumo de leche de la madre y de alimento sólido (creep).']};
const L = {'Zebuíno':'Cebuino','Cruzado de Corte':'Cruzado de carne','Cruzado de Leite':'Cruzado de leche','Macho não castrado':'Macho entero','Macho castrado':'Macho castrado','Fêmea':'Hembra',
  'Primípara':'Primípara','Multípara':'Multípara','Pasto':'Pasto','Confinamento':'Confinamiento','Comercial':'Comercial','Experimental':'Experimental'};
const lb = v => L[v] || v;

function chips(key, opts, dis){ return `<div class="x-ch">${opts.map(o => `<button class="x-c ${S.inp[key] === o ? 'on' : ''}" data-k="${key}" data-v="${esc(o)}" ${dis ? 'disabled' : ''}>${S.inp[key] === o ? '◉' : '○'} ${esc(lb(o))}</button>`).join('')}</div>`; }
function field(key, label, unit, hint, dis){ return `<div class="x-f ${dis ? 'dis' : ''}"><label>${label}</label><div class="x-in"><input inputmode="decimal" data-n="${key}" value="${S.inp[key] ?? ''}" ${dis ? 'disabled' : ''}><span>${unit}</span></div>${hint ? `<div class="x-hint">${hint}</div>` : ''}</div>`; }
const blk = (on, title, body) => `<div class="x-blk ${on ? '' : 'off'}"><div class="x-bt">${on ? '●' : '○'} ${title}${on ? '' : ' · <i>no aplica a la categoría seleccionada</i>'}</div>${body}</div>`;
const tbl = (title, head, rows, note) => `<details class="x-t" open><summary>${title}${note ? ` <small>${note}</small>` : ''}</summary><table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => `<td${i ? ' class="r"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</table></details>`;

// =================== PANTALLA 1 · EXIGENCIA (Calculadora) ===================
function renderReq(R){
  const i = S.inp, c = R.cat, o = R.out, ok = R.ok;
  const growthOk = c === 1, cowOk = c === 2, calfOk = c === 3;
  const pcm = (i.pci + i.pcf) / 2, dias = i.gmd > 0 && i.pcf > i.pci ? (i.pcf - i.pci) / i.gmd : null;
  const rev = c === 1 ? [['Categoría', CAT_L[i.cat][0]], ['Grupo genético', lb(i.grupo)], ['Sexo', lb(i.sexo)], ['Peso inicial → final', `${fx(i.pci,0)} → ${fx(i.pcf,0)} kg`], ['Ganancia media diaria', fx(i.gmd) + ' kg/día'], ['Sistema de producción', lb(i.sist)], ['Clima', `${fx(i.tmax,0)} °C · ${fx(i.ur,0)}% HR`], ['Matadero', lb(i.abate)]]
    : c === 2 ? [['Categoría', CAT_L[i.cat][0]], ['Orden de parto', lb(i.ordem)], ['Peso corporal', fx(i.pcVaca,0) + ' kg'], ['Semana de lactancia', fx(i.semana,0) + 'ª semana'], ['Ganancia media diaria', fx(i.gmdVaca) + ' kg/día']]
    : [['Categoría', CAT_L[i.cat][0]], ['Peso corporal', fx(i.pcBez,0) + ' kg'], ['Ganancia media diaria', fx(i.gmdBez) + ' kg/día'], ['Leche de la madre', fx(i.leiteMae,1) + ' kg/día']];
  const cms = o.cms, ms = v => isN(v) && isN(cms) && cms ? v / cms : null;
  const sum = !ok ? '' : c === 1 ? `${CAT_L[i.cat][0]} · ${lb(i.grupo)} · ${lb(i.sexo)} · ${lb(i.sist)} · PC medio ${fx(pcm,0)} kg · GMD ${fx(i.gmd)} kg/día`
    : c === 2 ? `${CAT_L[i.cat][0]} · ${lb(i.ordem)} · ${fx(i.pcVaca,0)} kg · semana ${fx(i.semana,0)}` : `${CAT_L[i.cat][0]} · ${fx(i.pcBez,0)} kg · GMD ${fx(i.gmdBez)} kg/día`;
  const tile = (lbl, v, d, sub) => `<div class="x-tile"><span>${lbl}</span><b>${fx(v, d)}</b><small>${sub}</small></div>`;
  const R1 = (lbl, k, u, rel, ru, d) => [lbl, fx(o[k], d ?? 2), u, rel, ru];
  return `
  <div class="x-hero"><b>Calculadora · BR-CORTE 2023</b><span>Exigencias nutricionales de bovinos de carne · cebuinos puros y cruzados</span>
    <p>Llena los campos de arriba hacia abajo, del Paso 1 al Paso 4. El resultado aparece abajo. Los campos en gris no aplican a la categoría escogida.</p></div>

  <div class="x-step"><div class="x-sh">PASO 1 DE 4 · CATEGORÍA DEL ANIMAL</div><div class="x-sd">Escoge el tipo de animal. Esto define qué ecuaciones del BR-CORTE 2023 se usan.</div>
    ${B.CATS.map(k => `<button class="x-cat ${i.cat === k ? 'on' : ''}" data-cat="${esc(k)}"><b>${i.cat === k ? '◉' : '○'} ${CAT_L[k][0]}</b><small>${CAT_L[k][1]}</small></button>`).join('')}</div>

  <div class="x-step"><div class="x-sh">PASO 2 DE 4 · ANIMAL</div><div class="x-sd">Características del animal.</div>
    ${blk(growthOk, 'CRECIMIENTO Y TERMINACIÓN', `<div class="x-f ${growthOk ? '' : 'dis'}"><label>Grupo genético</label>${chips('grupo', ['Zebuíno','Cruzado de Corte','Cruzado de Leite'], !growthOk)}<div class="x-hint">Cebuino (Nelore, Brahman y similares), cruzado de carne o cruzado de leche.</div></div>
      <div class="x-f ${growthOk ? '' : 'dis'}"><label>Sexo / condición sexual</label>${chips('sexo', ['Macho não castrado','Macho castrado','Fêmea'], !growthOk)}</div>`)}
    ${blk(cowOk, 'VACA EN LACTANCIA', `<div class="x-f ${cowOk ? '' : 'dis'}"><label>Orden de parto</label>${chips('ordem', ['Primípara','Multípara'], !cowOk)}<div class="x-hint">Primípara = 1ª lactancia; multípara = 2 o más.</div></div>`)}
    ${blk(calfOk, 'TERNERO AL PIE DE LA VACA', `<div class="x-hint">${calfOk ? 'Nada que llenar aquí para terneros — sigue al Paso 3.' : '—'}</div>`)}</div>

  <div class="x-step"><div class="x-sh">PASO 3 DE 4 · PESO Y DESEMPEÑO</div><div class="x-sd">Peso corporal y ganancia media diaria (GMD) deseada. Usa pesajes en ayunas siempre que puedas.</div>
    ${blk(growthOk, 'CRECIMIENTO Y TERMINACIÓN', field('pci', 'Peso corporal inicial', 'kg', '', !growthOk) +
      field('pcf', 'Peso corporal final', 'kg', growthOk ? (i.pcf <= i.pci ? '⚠ Debe ser mayor que el peso inicial' : `✓ PC medio ${fx(pcm,0)} kg`) : '', !growthOk) +
      field('gmd', 'Ganancia media diaria (GMD)', 'kg/día', growthOk && dias ? `✓ ${fx(dias,0)} días hasta el peso final` : '', !growthOk))}
    ${blk(cowOk, 'VACA EN LACTANCIA', field('pcVaca', 'Peso corporal de la vaca', 'kg', cowOk && isN(R.cowPcvz) ? `PCVZ ${fx(R.cowPcvz,0)} kg` : '', !cowOk) +
      field('semana', 'Semana de lactancia', 'semanas', (cowOk ? `Leche estimada: ${fx(R.cowMilkEst,1)} kg/día · ` : '') + 'Semanas desde el parto (1 a 40).', !cowOk) +
      field('gmdVaca', 'Ganancia media diaria (GMD)', 'kg/día', '', !cowOk))}
    ${blk(calfOk, 'TERNERO AL PIE DE LA VACA', field('pcBez', 'Peso corporal del ternero', 'kg', calfOk && i.pcBez < 150 ? 'PC < 150 kg: PBmic = 120 × (NDT − NDT de la leche)' : '', !calfOk) +
      field('gmdBez', 'Ganancia media diaria (GMD)', 'kg/día', '', !calfOk) +
      field('leiteMae', 'Producción de leche de la madre', 'kg/día', calfOk ? `Si no sabes, usa la estimación (curva BR-CORTE de la vaca del Paso 2-3): ${fx(R.cowMilkEst,1)} kg/día <button class="x-mini" id="xUseMilk">usar</button>` : '', !calfOk))}</div>

  <div class="x-step"><div class="x-sh">PASO 4 DE 4 · AMBIENTE</div><div class="x-sd">Sistema de producción y clima — solo para crecimiento y terminación. Vacas y terneros: nada que llenar.</div>
    ${blk(growthOk, 'CRECIMIENTO Y TERMINACIÓN', `<div class="x-f ${growthOk ? '' : 'dis'}"><label>Sistema de producción</label>${chips('sist', ['Pasto','Confinamento'], !growthOk)}</div>` +
      field('tmax', 'Temperatura máxima', '°C', 'Solo se usa en el consumo de agua.', !growthOk) + field('ur', 'Humedad relativa del aire', '%', 'Solo se usa en el consumo de agua.', !growthOk) +
      `<div class="x-f ${growthOk ? '' : 'dis'}"><label>Matadero</label>${chips('abate', ['Comercial','Experimental'], !growthOk)}<div class="x-hint">Comercial aplica el descuento de limpieza de la carcaza (−10,98 kg).</div></div>`)}</div>

  <div class="x-step"><div class="x-sh">REVISIÓN DE LOS DATOS</div>
    <table class="x-rev">${rev.map(r => `<tr><td>${r[0]}</td><td>${esc(r[1])}</td></tr>`).join('')}</table>
    <div class="x-ok ${ok ? '' : 'bad'}">${ok ? '✓ Datos completos — mira el resultado abajo ↓' : '⚠ ' + esc(R.err)}</div></div>

  ${ok ? `<div class="x-step res"><div class="x-sh">RESULTADO · EXIGENCIAS DIARIAS</div><div class="x-sd">${esc(sum)}</div>
    <div class="x-tiles">
      ${tile('CONSUMO DE MS', o.cms, 2, 'kg/día · ' + fx(o.cms / o.pc * 100) + '% del PC')}
      ${tile('NDT', o.ndt, 2, 'kg/día · ' + fx(ms(o.ndt) * 100, 1) + '% de la MS')}
      ${tile('ENERGÍA METABOLIZABLE', o.em, 2, 'Mcal/día · ' + fx(ms(o.em)) + ' Mcal/kg MS')}
      ${tile('PROTEÍNA BRUTA', o.pb, 0, 'g/día · ' + fx(ms(o.pb) / 10, 1) + '% de la MS')}
      ${tile('PROTEÍNA METABOLIZABLE', o.pm, 0, 'g/día')}
      ${c === 1 ? tile('AGUA', o.agua, 1, 'litros/día') : c === 2 ? tile('PRODUCCIÓN DE LECHE', o.leite, 2, 'kg/día') : tile('LECHE DE LA MADRE (MS)', o.cmsLeite, 2, 'kg MS/día')}
    </div>
    ${tbl('CONSUMO', ['Exigencia','Por día','Unidad','Relación','Unidad'], [
      ['Consumo de materia seca (CMS)', fx(o.cms), 'kg/día', fx(o.cms / o.pc * 100), '% del PC'],
      ['Leche consumida (MS)', fx(o.cmsLeite), 'kg/día', fx(ms(o.cmsLeite) * 100), '% de la CMS'],
      ['Alimento sólido (MS)', fx(o.cmsSol), 'kg/día', fx(ms(o.cmsSol) * 100), '% de la CMS'],
      ['Consumo de agua', fx(o.agua), 'L/día', fx(ms(o.agua)), 'L/kg MS'],
      ['Producción de leche estimada', fx(o.leite), 'kg/día', '', '']])}
    ${tbl('ENERGÍA', ['Exigencia','Por día','Unidad','En la MS','Unidad'], [
      ['Energía neta de mantenimiento (ENm)', fx(o.elm), 'Mcal/día', fx(ms(o.elm)), 'Mcal/kg'], ['Energía neta de ganancia (ENg)', fx(o.elg), 'Mcal/día', fx(ms(o.elg)), 'Mcal/kg'],
      ['Energía neta de lactancia (ENlac)', fx(o.ellac), 'Mcal/día', fx(ms(o.ellac)), 'Mcal/kg'], ['EM de mantenimiento (EMm)', fx(o.emm), 'Mcal/día', fx(ms(o.emm)), 'Mcal/kg'],
      ['EM de ganancia (EMg)', fx(o.emg), 'Mcal/día', fx(ms(o.emg)), 'Mcal/kg'], ['EM de lactancia (EMlac)', fx(o.emlac), 'Mcal/día', fx(ms(o.emlac)), 'Mcal/kg'],
      ['Energía metabolizable total (EM)', fx(o.em), 'Mcal/día', fx(ms(o.em)), 'Mcal/kg'], ['Energía digestible (ED)', fx(o.ed), 'Mcal/día', fx(ms(o.ed)), 'Mcal/kg'],
      ['Nutrientes digestibles totales (NDT)', fx(o.ndt), 'kg/día', fx(ms(o.ndt) * 100), '% de la MS'], ['NDT que debe dar el alimento sólido', fx(o.ndtSol), 'kg/día', '', '']])}
    ${tbl('PROTEÍNA', ['Exigencia','Por día','Unidad','En la MS','Unidad'], [
      ['PM de mantenimiento (PMm)', fx(o.pmm,1), 'g/día', '', ''], ['Proteína neta de ganancia (PNg)', fx(o.plg,1), 'g/día', '', ''], ['PM de ganancia (PMg)', fx(o.pmg,1), 'g/día', '', ''],
      ['PM de lactancia (PMlac)', fx(o.pmlac,1), 'g/día', '', ''], ['Proteína metabolizable total (PM)', fx(o.pm,1), 'g/día', fx(ms(o.pm) / 10), '% de la MS'],
      ['Proteína bruta microbiana (PBmic)', fx(o.pbmic,1), 'g/día', '', ''], ['Eficiencia microbiana', fx(o.efmic,1), 'g/kg NDT', '', ''],
      ['Proteína degradable en el rumen (PDR)', fx(o.pdr,1), 'g/día', fx(o.pdr / o.pb * 100, 1), '% de la PB'], ['Proteína no degradable en el rumen (PNDR)', fx(o.pndr,1), 'g/día', fx(o.pndr / o.pb * 100, 1), '% de la PB'],
      ['Proteína bruta (PB)', fx(o.pb,1), 'g/día', fx(ms(o.pb) / 10), '% de la MS']])}
    ${tbl('MACROMINERALES', ['Exigencia','Por día','Unidad','En la MS','Unidad'], [['Calcio (Ca)','ca'],['Fósforo (P)','p'],['Magnesio (Mg)','mg'],['Sodio (Na)','na'],['Potasio (K)','k'],['Azufre (S)','s']]
      .map(([n, k]) => [n, fx(o[k]), 'g/día', fx(ms(o[k])), 'g/kg MS']).concat([['Relación Ca : P', fx(o.ca / o.p), ': 1', '', '']]))}
    ${tbl('MICROMINERALES', ['Exigencia','Por día','Unidad','En la MS','Unidad'], [['Cobre (Cu)','cu'],['Cobalto (Co)','co'],['Cromo (Cr)','cr'],['Hierro (Fe)','fe'],['Manganeso (Mn)','mn'],['Molibdeno (Mo)','mo'],['Selenio (Se)','se'],['Zinc (Zn)','zn']]
      .map(([n, k]) => [n, fx(o[k]), 'mg/día', fx(ms(o[k])), 'mg/kg MS']))}
    ${c === 1 ? tbl('AMINOÁCIDOS METABOLIZABLES PARA GANANCIA', ['Exigencia','Por día','Unidad','En la PM','Unidad'], AA_N.map(([k, n]) => [n, fx(o.aa[k]), 'g/día', fx(o.aa[k] / o.pm * 100), '% de la PM']), 'solo crecimiento y terminación') : ''}
    ${c === 1 ? tbl('CARCAZA Y PERÍODO', ['Exigencia','Valor','Unidad'], [['Peso de carcaza inicial', fx(o.carcI), 'kg'], ['Peso de carcaza final', fx(o.carcF), 'kg'], ['Ganancia de carcaza', fx(o.gCarc, 3), 'kg/día'], ['Rendimiento de carcaza final', fx(o.rend), '% del PC'], ['Días para llegar al peso final', fx(o.dias, 0), 'días']], 'solo crecimiento y terminación') : ''}
    <div class="x-note">Los valores "—" no aplican a la categoría escogida. Concentración en la MS = exigencia diaria ÷ CMS — úsala como meta al formular la dieta. Ecuaciones: BR-CORTE 2023 (Benedeti et al., 2023).</div>
  </div>
  <button class="g-btn x-next" id="xNext">Siguiente → Mineral (armar la mezcla)</button>` : ''}`;
}
const AA_N = [['arg','Arginina (Arg)'],['his','Histidina (His)'],['ile','Isoleucina (Ile)'],['leu','Leucina (Leu)'],['lys','Lisina (Lys)'],['met','Metionina (Met)'],['phe','Fenilalanina (Phe)'],['thr','Treonina (Thr)'],['trp','Triptófano (Trp)'],['val','Valina (Val)'],
  ['ala','Alanina (Ala)'],['asp','Ácido aspártico (Asp)'],['cys','Cistina (Cys)'],['glu','Ácido glutámico (Glu)'],['gly','Glicina (Gly)'],['pro','Prolina (Pro)'],['ser','Serina (Ser)'],['tyr','Tirosina (Tyr)']];
const AA_MIN = [['arg','Arginina (Arg)','Harina de soya · Harina de maní · Harina de girasol · Soya en grano · Melaza'],['his','Histidina (His)','Harina de soya · Harina de algodón · Maíz · Trigo · Soya en grano'],
  ['ile','Isoleucina (Ile)','Harina de soya · Soya en grano · Harina de algodón · Maíz · Sorgo'],['leu','Leucina (Leu)','Maíz molido · Maíz en grano · Sorgo · Harina de soya · Soya en grano'],
  ['lys','Lisina (Lys) · esencial limitante','Harina de soya · L-Lisina (suplemento) · Levadura · Harina de algodón · Maíz (bajo)'],['met','Metionina (Met) · esencial limitante','DL-Metionina (suplemento) · Harina de soya · Maíz · Levadura · Harina de girasol'],
  ['phe','Fenilalanina (Phe)','Harina de soya · Maíz · Harina de algodón · Trigo · Soya en grano'],['thr','Treonina (Thr) · esencial limitante','Harina de soya · L-Treonina (suplemento) · Levadura · Harina de algodón · Maíz'],
  ['trp','Triptófano (Trp)','Harina de soya · L-Triptófano (suplemento) · Levadura · Maíz · Sorgo'],['val','Valina (Val)','Harina de soya · Maíz · Soya en grano · Harina de algodón · Sorgo']];

// ---- precios de The Buyer → nombres de la base ----
const BUYMAP = {maiz:['Milho fubá','Milho grão moído','Milho grão'], sorgo:['Sorgo grão','Sorgo grão com baixo tanino'], frijol:['Feijão moído'], soya:['Soja Farelo'], mani:['Amendoim farelo','Amendoim torta','Amendoim grão'],
  algodon:['Algodão farelo 38%PB','Algodão farelo 28%PB','Algodão farelo 42%PB','Algodão torta','Algodão caroço'], semolina:['Arroz farelo integral','Arroz farelo desengordurado'], trigo:['Trigo farelo','Farelo de trigo'],
  yuca:['Mandioca raspa','Mandioca farelo'], melaza:['Melaço'], urea:['Ureia'], dcp:['FOSFATO BICÁLCICO'], caco3:['CALCÁRIO'], sal:['SAL COMUM']};
function buyPrice(name){ if (!BUY || !BUY.items) return null; for (const it of BUY.items) { const l = BUYMAP[it.id]; if (l && l.includes(name) && it.usd_kg) return it; } return null; }

// =================== PANTALLA 2 · MINERAL ===================
function renderMin(R, X){
  const m = S.mix, o = R.out, F = Object.fromEntries(foods().map(f => [f.n, f]));
  const metaTxt = !isN(o.pb) ? '⚠ Completa la Calculadora para generar la meta.' : m.mode === 'total'
    ? `Meta = exigencia del animal en la dieta total: PB ${fx(o.pb / 1000 / o.cms * 100, 1)}% y NDT ${fx(o.ndt / o.cms * 100, 1)}% de la MS (BR-CORTE). No descuenta el pasto.`
    : `CÓMO SALE LA META: el animal necesita PB ${fx(o.pb, 0)} g y NDT ${fx(o.ndt)} kg/día. El pasto (${fx(X.G53)} kg MS, ver sección 3) da PB ${fx(X.AC53 * 1000, 0)} g y NDT ${fx(X.AD53)} kg. Faltan PB ${fx(Math.max(0, o.pb / 1000 - X.AC53) * 1000, 0)} g y NDT ${fx(Math.max(0, o.ndt - X.AD53))} kg, que vienen de los ${fx(X.F38 / 1000)} kg de mezcla/día → meta = falta ÷ kg de mezcla × 100.`;
  const pc = v => isN(v) ? fx(v * 100, 1) + '%' : '—';
  const near = (v, meta) => !isN(v) || !isN(meta) || meta <= 0 ? '' : Math.abs(v / meta - 1) <= 0.1 ? 'ok' : 'bad';
  const NR = Math.max(12, m.rows.length + 1);
  while (m.rows.length < NR) m.rows.push({n:'', kg:null, price:null});
  const cell = (v, d, cls) => `<td class="n ${cls || ''}">${isN(v) && v !== 0 ? fx(v, d) : isN(v) ? fx(0, d) : ''}</td>`;
  const rows = m.rows.map((r, j) => { const x = r.n ? (X.rows.find(q => q.n === r.n) || {}) : {}, bp = r.n ? buyPrice(r.n) : null, f = F[r.n], bad = r.n && !f;
    return `<tr class="${r.lock ? 'lk' : ''}"><td class="i">${j + 1}</td>
      <td class="in"><input inputmode="decimal" data-rp="${j}" value="${r.n ? (r.price ?? '') : ''}" ${r.n ? '' : 'disabled'}>${bp && Math.abs(bp.usd_kg - (r.price || 0)) > 0.0005 ? `<button class="x-bp" data-bp="${j}" title="The Buyer: $${fx(bp.usd_kg, 3)}/kg">🛒</button>` : ''}</td>
      <td class="nm ${bad ? 'bad' : ''}"><input list="xFoods" data-rn="${j}" value="${esc(r.n || '')}" placeholder="—" autocomplete="off"></td>
      ${r.n ? cell(x.ms * 100, 0, '') + cell(x.pb * 100, 1, '') + (x.ndt ? cell(x.ndt * 100, 0, '') : '<td class="n warn">s/NDT</td>') : '<td></td><td></td><td></td>'}
      <td class="in kg"><input inputmode="decimal" data-rk="${j}" value="${r.n ? (r.kg ?? '') : ''}" ${r.n ? '' : 'disabled'}></td>
      ${r.n ? cell(x.H, 2) + cell(x.I, 2) + `<td class="t t-${(x.tipo || '').slice(0,3)}">${esc(x.tipo || '')}</td>` + cell(x.custo, 2) + cell(isN(x.pcCusto) ? x.pcCusto * 100 : null, 0) : '<td></td><td></td><td></td><td></td><td></td>'}
      <td class="c">${r.n ? `<button class="x-lk ${r.lock ? 'on' : ''}" data-lk="${j}">${r.lock ? '🔒' : '🔓'}</button>` : ''}</td>
      <td class="c">${r.n ? `<button class="x-dl" data-del="${j}">✕</button>` : ''}</td></tr>`; }).join('');
  const nearC = (v, meta) => near(v, meta) === 'ok' ? 'ok' : near(v, meta) ? 'bad' : '';
  const mixTable = `<div class="x-xl"><table class="xl"><thead><tr><th>#</th><th>PRECIO $/kg</th><th class="nm">INGREDIENTE</th><th>MS %</th><th>PB %</th><th>NDT %</th><th>KG</th><th>PB kg</th><th>NDT kg</th><th>TIPO</th><th>COSTO $</th><th>% COSTO</th><th>🔒</th><th></th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr class="tot"><td></td><td></td><td class="nm">TOTAL</td><td></td><td></td><td></td>${cell(X.G24, 2)}${cell(X.H24, 2)}${cell(X.I24, 2)}<td></td>${cell(X.K24, 2)}<td class="n">${X.K24 ? '100' : ''}</td><td></td><td></td></tr>
      <tr class="meta"><td></td><td></td><td class="nm">META por 100 kg (BR-CORTE)</td><td></td><td></td><td></td><td></td><td class="n">${isN(X.metaPB) ? fx(X.metaPB, 1) : '—'}</td><td class="n">${isN(X.metaNDT) ? fx(X.metaNDT, 1) : '—'}</td><td></td><td></td><td></td><td></td><td></td></tr>
      <tr class="pct"><td></td><td></td><td class="nm">En la mezcla, % · costo por kg</td><td></td><td></td><td></td><td></td><td class="n ${nearC(X.pbPct, X.metaPB)}">${fx(X.pbPct, 1)}</td><td class="n ${nearC(X.ndtPct, X.metaNDT)}">${fx(X.ndtPct, 1)}</td><td></td><td class="n">${X.custoKg != null ? fx(X.custoKg, 3) : '—'}</td><td></td><td></td><td></td></tr></tfoot></table></div>
    <datalist id="xFoods">${foods().slice().sort((a, b) => a.n.localeCompare(b.n)).map(f => `<option value="${esc(f.n)}">${esc(f.cat || '')}</option>`).join('')}</datalist>
    <div class="x-note">Escribe en la celda INGREDIENTE y escoge de la lista (base ALIMENTOS, 250 alimentos). Desliza la tabla → para ver todas las columnas. 🛒 = precio de The Buyer en Nicaragua (tócalo para usarlo).</div>`;
  const rl = X.rules;
  const balRows = X.bal.map(b => `<tr class="${b.short ? 'sh' : ''}"><td class="nm"><b>${b.sym}</b></td><td class="c">${b.unit}</td>${isN(b.req) ? cell(b.req, 2) : '<td class="n mu">s/ exig.</td>'}${cell(b.past, 2)}${cell(b.mix, 2)}${cell(b.tot, 2)}<td class="n">${isN(b.pct) ? fx(b.pct * 100, 0) + '%' : '—'}</td>
      <td class="t ${b.short ? 'bad' : b.st[0] === '✓' ? 'ok' : ''}">${esc(b.st)}</td><td class="n">${b.k === 'i' ? '' : isN(b.need) ? fx(b.need, 0) : esc(b.need ?? '—')}</td><td class="t">${b.k === 'i' ? '' : esc(b.src || '—')}</td></tr>`).join('');
  const sugs = X.bal.filter(b => b.short && b.k !== 'i').map(b => { const sug = B.suggest(foods(), b.k, isN(b.req) ? Math.max(0, b.req - b.tot) : 0, B.MIN.find(q => q[0] === b.k)[3], 12);
    return sug.length ? `<details ${openSug === b.k ? 'open' : ''} data-sug="${b.k}" class="x-sgd"><summary>Sugerencias para cubrir ${b.sym} (${sug.length})</summary><div class="x-xl"><table class="xl"><thead><tr><th class="nm">PRODUCTO</th><th>TIPO</th><th>${b.unit}/kg</th><th>g/día para cerrar la falta</th><th></th></tr></thead><tbody>
      ${sug.map(x => `<tr><td class="nm">${esc(x.n)}</td><td class="c">[${x.tag}]</td>${cell(x.per, x.per < 10 ? 2 : 0)}<td class="n">${isN(b.req) ? fx(x.gDay, x.gDay < 10 ? 1 : 0) : ''}</td><td class="c"><button class="x-mini" data-addf="${esc(x.n)}">+ mezcla</button></td></tr>`).join('')}</tbody></table></div></details>` : ''; }).join('');
  const bal = `<div class="x-xl"><table class="xl"><thead><tr><th class="nm">MINERAL</th><th>UNID./DÍA</th><th>EXIGENCIA</th><th>PASTO</th><th>MEZCLA</th><th>TOTAL</th><th>%</th><th>SITUACIÓN</th><th>MEZCLA P/ CUBRIR (g/día)</th><th>FUENTE EN LA MEZCLA</th></tr></thead><tbody>${balRows}</tbody></table></div>
    ${sugs}${sugs ? '<div class="x-note">[B] alimento base · [N] núcleo comercial · [S] sal mineral pura. "g/día" = cuánto de ese producto, solo, cerraría la falta.</div>' : ''}`;
  while (m.pasture.length < 4) m.pasture.push({n:'', pct:null});
  const pastRows = m.pasture.map((p, j) => { const q = p.n ? (X.pasture.find(z => z.n === p.n) || {}) : {}, bad = p.n && !F[p.n];
    return `<tr><td class="i">${j + 1}</td><td class="nm ${bad ? 'bad' : ''}"><input list="xPast" data-pn="${j}" value="${esc(p.n || '')}" placeholder="—" autocomplete="off"></td>
      <td class="in kg"><input inputmode="decimal" data-pp="${j}" value="${p.n ? (p.pct ?? '') : ''}" ${p.n ? '' : 'disabled'}></td>
      ${p.n ? cell(q.ms * 100, 0) + cell(q.pb * 100, 1) + cell(q.ndt * 100, 0) + `<td class="t">${esc(q.st || '')}</td>` : '<td></td><td></td><td></td><td></td>'}</tr>`; }).join('');
  const pastTable = `<div class="x-xl"><table class="xl"><thead><tr><th>#</th><th class="nm">PASTO</th><th>PARTICIPACIÓN %</th><th>MS %</th><th>PB %</th><th>NDT %</th><th>MINERALES EN LA BASE</th></tr></thead><tbody>${pastRows}</tbody>
    <tfoot><tr class="tot"><td></td><td class="nm">PROMEDIO</td><td class="n">${fx(X.sumPct, 0)}</td>${cell(X.pastMS * 100, 0)}${cell(X.pastPB * 100, 1)}${cell(X.pastNDT * 100, 0)}<td class="t">${esc(X.pastNote)}</td></tr></tfoot></table></div>
    <datalist id="xPast">${foods().filter(f => f.cat === 'Volumoso').sort((a, b) => a.n.localeCompare(b.n)).map(f => `<option value="${esc(f.n)}"></option>`).join('')}</datalist>`;
  const aa = AA_MIN.map(([k, n, sg]) => { const D = o.aa ? o.aa[k] : null, Fm = pnum(m.aa && m.aa[k]), H = isN(D) && D > 0 && isN(Fm) ? Fm / D : null;
    const st = !isN(Fm) ? 'llenar Mezcla' : !isN(D) ? '— sin exigencia —' : H < 0.95 ? `⚠ Falta ${fx(D - Fm, 1)} g` : H > 1.2 ? '⚠ exceso' : '✓ ok';
    return `<div class="x-aa"><div><b>${n}</b><small>${esc(sg)}</small></div><div>Exig. ${fx(D,1)} g</div><label>Mezcla g/día<input inputmode="decimal" data-aa="${k}" value="${m.aa && m.aa[k] != null ? m.aa[k] : ''}"></label><em class="${st[0] === '⚠' ? 'f-bad' : st[0] === '✓' ? 'f-ok' : ''}">${st}</em></div>`; }).join('');
  return `
  <div class="x-top"><button class="g-btn gh" id="xBack">← Exigencia</button><b>Mezcla mineral / concentrado</b></div>
  <div class="x-hero"><b>Mezcla mineral / concentrado · BR-CORTE 2023</b><span>Formula la mezcla, revisa las reglas y compara los minerales con la exigencia de la Calculadora.</span></div>

  <div class="x-step"><div class="x-sh">1 · ANIMAL Y EXIGENCIA (viene de la Calculadora)</div>
    <div class="x-sd">${R.ok ? `${CAT_L[S.inp.cat][0]} · PC ${fx(o.pc,0)} kg · CMS ${fx(o.cms)} kg/día · PB ${fx(o.pb,0)} g · NDT ${fx(o.ndt)} kg · Ca ${fx(o.ca,1)} g · P ${fx(o.p,1)} g` : '⚠ ' + esc(R.err)}</div></div>

  <div class="x-step"><div class="x-sh">2 · MEZCLA (concentrado / proteinado + núcleo mineral) — batida</div>
    ${mixTable}
    <div class="g-row"><button class="g-btn gh" id="xAddRow" style="flex:1">🔍 Buscar ingrediente</button><button class="g-btn gh" id="xMyFood">✎ Mi alimento (laboratorio)</button></div>
    <div class="x-f"><label>Modo de la meta</label><div class="x-ch">${[['pasto','Complemento del pasto'],['total','Dieta total (% MS)']].map(([v, l]) => `<button class="x-c ${m.mode === v ? 'on' : ''}" data-mode="${v}">${m.mode === v ? '◉' : '○'} ${l}</button>`).join('')}</div></div>
    <div class="x-note">${esc(metaTxt)}</div>
    <div class="x-opt"><button class="g-btn f-opt" id="xOpt">⚡ Optimizar — la mezcla más barata que cumple</button>
      <div class="x-ch" style="margin-top:6px">${[['goal','Meta PB y NDT ±10%'],['r1','Regla 1'],['r4','NDT ÷ PB ≥ 1,8'],['urea','Urea ≤ 5%'],['minerals','Cubrir minerales']].map(([k, l]) => `<button class="x-c ${S.opt[k] ? 'on' : ''}" data-ok="${k}">${S.opt[k] ? '☑' : '☐'} ${l}</button>`).join('')}</div>
      <div class="x-note">Usa tus precios. 🔒 = esa cantidad no se toca. Mantiene el total de la batida (${fx(X.G24)} kg).</div>
      ${optMsg ? `<div class="f-msg ${optMsg.bad ? 'bad' : 'ok'}">${optMsg.t}</div>` : ''}</div>
  </div>

  <div class="x-step"><div class="x-sh">REGLAS DE LA MEZCLA (señales — no obligatorias) · SUGERENCIA PARA BALANCEAR</div>
    ${rl.map(r => `<div class="x-rule"><div><small>Regla ${r.id}</small> ${esc(r.txt)}</div><div class="x-rv"><span>Valor <b>${isN(r.val) ? fx(r.val, 2) : '—'}</b></span><span>Ref. ${isN(r.ref) ? fx(r.ref, 1) : esc(r.ref ?? '—')}</span><em class="${r.ok ? 'f-ok' : 'f-bad'}">${esc(r.st)}</em></div><div class="x-act">→ ${esc(r.act)}</div></div>`).join('')}
    <div class="x-ok ${X.rulesOk === 5 ? '' : 'bad'}">${X.rulesOk === 5 ? '✓ Las 5 reglas se cumplen' : `⚠ ${X.rulesOk} de 5 reglas se cumplen — son alertas, la mezcla se sigue calculando`}</div>
    <div class="x-f"><label>Consumo de la mezcla, % del peso vivo</label><div class="x-in"><input inputmode="decimal" id="xPV" value="${m.pctPV}"><span>% PV = ${fx(X.F38, 0)} g/animal/día</span></div>
      <div class="x-hint">${X.costDay != null ? `Costo: $${fx(X.costDay, 3)} /animal/día · $${fx(X.costMonth)} /animal/mes` : 'Llena los precios para ver el costo'}</div></div>
  </div>

  <div class="x-step"><div class="x-sh">3 · PASTO — el animal pastorea todo el día y el pasto COMPLETA el consumo</div>
    <div class="x-sd">Solo escoges el pasto — no hace falta decir cuánto come cada cabeza. El animal come la CMS del BR-CORTE; la mezcla entra con su parte; el pasto completa el resto. ¿Más de un pasto? Pon la participación (%) de cada uno.</div>
    ${pastTable}
    <table class="x-tot"><tr><td>El animal come (CMS del BR-CORTE)</td><td>${fx(o.cms)} kg MS/día</td></tr><tr><td>(−) la mezcla entra con</td><td>${fx(X.N53)} kg MS/día<br><small>= ${fx(X.F38, 0)} g de mezcla (${fx(m.pctPV)}% del PV)</small></td></tr>
      <tr><td><b>(=) el PASTO COMPLETA</b></td><td><b>${fx(X.G53)} kg MS/día</b>${isN(o.cms) && o.cms - X.N53 <= 0 ? '<br><span class="f-bad">⚠ la mezcla sola ya pasa la CMS — baja el % del PV</span>' : isN(X.pastFresh) ? `<br><small>≈ ${fx(X.pastFresh, 1)} kg de pasto verde por cabeza/día</small>` : ''}</td></tr></table>
  </div>

  <div class="x-step"><div class="x-sh">4 · BALANCE MINERAL — EXIGENCIA × APORTADO (por animal/día)</div>
    ${bal}
    <div class="x-sd">Relación Ca : P (total): <b>${isN(X.ratio) ? fx(X.ratio) + ' : 1' : '—'}</b> · ${esc(X.ratioSt)}</div>
    <div class="x-ok ${X.missing.length ? 'bad' : ''}">${!R.ok ? '' : !X.missing.length ? `✓ Pasto + ${fx(X.F38, 0)} g/día de mezcla cubren todos los minerales.` : `⚠ Faltan con ${fx(X.F38, 0)} g/día de mezcla: ${esc(X.missing.join('  '))} · Con esta mezcla, cerrar todo exigiría ${fx(X.N75, 0)} g/día (limitado por ${esc(X.limiting || '—')}) — si no es viable, refuerza la fuente de ese mineral.${X.noSrc ? ' Hay minerales en falta sin ninguna fuente en la mezcla.' : ''}`}</div>
  </div>

  <div class="x-step"><div class="x-sh">5 · NIVELES DE GARANTÍA DE LA MEZCLA (por kg)</div>
    <div class="x-gar">${[['PB', X.gar.pb, 'g/kg'], ['NDT', X.gar.ndt, 'g/kg'], ['Calcio (Ca)', X.gar.ca, 'g/kg'], ['Fósforo (P)', X.gar.p, 'g/kg'], ['Magnesio (Mg)', X.gar.mg, 'g/kg'], ['Sodio (Na)', X.gar.na, 'g/kg'], ['Potasio (K)', X.gar.k, 'g/kg'], ['Azufre (S)', X.gar.s, 'g/kg'],
      ['Cobalto (Co)', X.gar.co, 'mg/kg'], ['Cobre (Cu)', X.gar.cu, 'mg/kg'], ['Hierro (Fe)', X.gar.fe, 'mg/kg'], ['Manganeso (Mn)', X.gar.mn, 'mg/kg'], ['Selenio (Se)', X.gar.se, 'mg/kg'], ['Zinc (Zn)', X.gar.zn, 'mg/kg'], ['Yodo (I)', X.gar.i, 'mg/kg']]
      .map(([n, v, u]) => `<div><span>${n}</span><b>${fx(v, v != null && Math.abs(v) < 10 ? 2 : 1)}</b><small>${u}</small></div>`).join('')}</div>
  </div>

  ${R.cat === 1 ? `<div class="x-step"><div class="x-sh">6 · AMINOÁCIDOS METABOLIZABLES PARA GANANCIA (g/día)</div>${aa}
    <div class="x-note">El perfil de aminoácidos por ingrediente no está en la base. La columna Mezcla es manual — llénala con el dato de la etiqueta del núcleo/proveedor. Fuente principal en la mezcla: ${esc((X.rows.slice().sort((a, b) => b.H - a.H)[0] || {}).n || '—')}.</div></div>` : ''}

  ${buyBox()}
  <div class="x-note" style="text-align:center">Exigencias = BR-CORTE 2023. Teores de los alimentos = base ALIMENTOS (BR-CORTE / FARMBOC). Iodo sin exigencia en el BR-CORTE 2023; Cr/Mo sin datos en la base.</div>`;
}
function buyBox(){
  const items = (BUY && BUY.items) || [], CT = (BUY && BUY.cattle) || [];
  const head = `<div class="x-sh" style="display:flex;justify-content:space-between;align-items:center"><span>💲 PRECIOS EN NICARAGUA · 🛒 THE BUYER</span><button class="g-btn gh" id="xBuyRun" style="padding:5px 10px;font-size:12px">🚀 Investigar</button></div>`;
  if (!items.length && !CT.length) return `<div class="x-step">${head}<div class="x-sd">The Buyer todavía no trajo precios (primera búsqueda: viernes 2 PM; luego lunes y jueves). Cuando lleguen, cada ingrediente de la mezcla muestra "🛒 usar" con el precio de Nicaragua.</div></div>`;
  return `<div class="x-step">${head}${BUY.hook ? `<div class="x-sd">${esc(BUY.hook)}</div>` : ''}<div class="x-note">Actualizado ${esc(BUY.date || '')}${BUY.fx ? ' · C$' + BUY.fx + ' por US$' : ''}</div>
    ${items.map(x => `<div class="f-bp"><div class="r1"><b>${esc(x.n)}</b><div class="pz">${x.unit === 'qq' && x.nio ? 'C$' + Math.round(x.nio).toLocaleString('en-US') + '/qq' : ''}<small>$${fx(+x.usd_kg || 0, 3)}/kg</small></div></div>
      <div class="r2">${esc(x.type || '')}${x.conf ? ' · confianza ' + esc(x.conf) : ''}${x.date ? ' · ' + esc(x.date) : ''} · ${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.source || 'fuente')}</a>` : esc(x.source || '')}${x.note ? '<br>' + esc(x.note) : ''}</div>
      ${(x.suppliers || []).length ? `<details><summary>¿Dónde comprar? (${x.suppliers.length})</summary>${x.suppliers.map(sp => `<div class="sp"><b>${esc(sp.name)}</b>${sp.where ? ' · ' + esc(sp.where) : ''}${sp.contact ? '<br>' + esc(sp.contact) : ''}${sp.url ? `<br><a href="${esc(sp.url)}" target="_blank" rel="noopener">${esc(sp.url.replace(/^https?:\/\//, '').slice(0, 40))}</a>` : ''}</div>`).join('')}</details>` : ''}</div>`).join('')}
    ${CT.length ? `<div class="x-sh" style="margin-top:12px">🐂 PRECIO DEL GANADO · SUBASTAS NICARAGUA</div>${BUY.cattle_hook ? `<div class="x-sd">${esc(BUY.cattle_hook)}</div>` : ''}${CT.map(c => `<div class="f-bp"><div class="r1"><b>${esc(c.cat)}</b><div class="pz">C$${fx(+c.nio_lb || 0)}/lb<small>$${fx(+c.usd_kg || 0)}/kg</small></div></div><div class="r2">${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.auction)}</a>` : esc(c.auction)}${c.where ? ' · ' + esc(c.where) : ''}${c.date ? ' · ' + esc(c.date) : ''}${c.heads ? ' · ' + c.heads + ' cabezas' : ''}${c.note ? '<br>' + esc(c.note) : ''}</div></div>`).join('')}` : ''}
  </div>`;
}

// =================== selector de alimentos ===================
let pickCat = 'all', pickQ = '';
function picker(onPick, only){
  const draw = () => {
    const list = foods().filter(f => (!only || f.cat === only) && (pickCat === 'all' || f.cat === pickCat) && (!pickQ || f.n.toLowerCase().includes(pickQ.toLowerCase()))).sort((a, b) => a.n.localeCompare(b.n)).slice(0, 120);
    $('fSh').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b>${only === 'Volumoso' ? 'Escoger pasto' : 'Escoger ingrediente'}</b><button class="g-btn gh" id="xPX">Cerrar</button></div>
      <input class="g-in" id="xPQ" placeholder="Buscar (ej. milho, soja, sal, capim)…" value="${esc(pickQ)}" style="margin-top:10px">
      ${only ? '' : `<div class="x-ch" style="margin:8px 0">${[['all','Todos'],['Concentrado','Concentrado'],['Volumoso','Voluminoso'],['Mineral','Mineral']].map(([v, l]) => `<button class="x-c ${pickCat === v ? 'on' : ''}" data-pc="${v}">${l}</button>`).join('')}</div>`}
      ${list.map(f => `<button class="x-pk" data-pk="${esc(f.n)}"><b>${esc(f.n)}</b><small>${esc(f.cat || '')} · MS ${fx(f.ms * 100, 0)}% · PB ${fx((f.pb || 0) * 100, 1)}% · NDT ${f.ndt ? fx(f.ndt * 100, 0) + '%' : '—'}${f.own ? ' · mío' : ''}</small></button>`).join('') || '<div class="x-sd">Nada con ese nombre.</div>'}`;
    $('xPX').onclick = shut;
    $('xPQ').oninput = e => { pickQ = e.target.value; const p = e.target.selectionStart; draw(); const q = $('xPQ'); q.focus(); q.setSelectionRange(p, p); };
    document.querySelectorAll('#fSh [data-pc]').forEach(b => b.onclick = () => { pickCat = b.dataset.pc; draw(); });
    document.querySelectorAll('#fSh [data-pk]').forEach(b => b.onclick = () => { onPick(b.dataset.pk); shut(); });
  };
  $('fSheet').style.display = 'block'; draw();
}
function myFood(){
  const NF = [['ms','MS',100],['ndt','NDT',100],['pb','PB',100],['ca','Ca',100],['p','P',100],['mg','Mg',100],['na','Na',100],['k','K',100],['s','S',100],['co','Co mg/kg',1],['cu','Cu mg/kg',1],['i','I mg/kg',1],['mn','Mn mg/kg',1],['se','Se mg/kg',1],['zn','Zn mg/kg',1],['fe','Fe mg/kg',1]];
  $('fSh').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b>Mi alimento (valores de laboratorio)</b><button class="g-btn gh" id="xPX">Cerrar</button></div>
    <div class="x-sd">Macro en % de la MS (ej. PB 46), micro en mg/kg de MS. Si pones el mismo nombre de uno de la base, tus valores lo reemplazan.</div>
    <label class="x-lab">Nombre<input class="g-in" id="xMF_n"></label><label class="x-lab">Categoría<select class="g-sel" id="xMF_cat" style="width:100%"><option>Concentrado</option><option>Volumoso</option><option>Mineral</option></select></label>
    <div class="x-mf">${NF.map(([k, l]) => `<label>${l}${l.includes('mg') ? '' : ' %'}<input inputmode="decimal" id="xMF_${k}"></label>`).join('')}</div>
    <button class="g-btn" id="xMFsave" style="width:100%;margin-top:10px">Guardar y agregar a la mezcla</button>
    ${(S.custom || []).length ? `<div class="x-sh" style="margin-top:14px">MIS ALIMENTOS</div>${S.custom.map((f, j) => `<div class="x-sug"><span>${esc(f.n)}<small>${esc(f.cat)}</small></span><button class="x-mini" data-mfdel="${j}">borrar</button></div>`).join('')}` : ''}`;
  $('fSheet').style.display = 'block';
  $('xPX').onclick = shut;
  $('xMFsave').onclick = () => { const n = $('xMF_n').value.trim(); if (!n) return alert('Pon el nombre.'); const f = {n, cat:$('xMF_cat').value, own:true};
    NF.forEach(([k, , d]) => { const v = pnum($('xMF_' + k).value); if (v != null) f[k] = v / d; }); if (!f.ms) return alert('Pon al menos la MS %.');
    S.custom = (S.custom || []).filter(x => x.n !== n).concat(f); S.mix.rows.push({n, kg:0, price:null}); save(); shut(); };
  document.querySelectorAll('#fSh [data-mfdel]').forEach(b => b.onclick = () => { S.custom.splice(+b.dataset.mfdel, 1); save(); myFood(); });
}
function shut(){ $('fSheet').style.display = 'none'; render(); }

// =================== render + eventos ===================
function render(){
  if (!B) { $('feedApp').innerHTML = '<div class="x-sd">Cargando…</div>'; return; }
  const R = B.req(S.inp);
  if (S.scr === 'min' && !BASE.length) { $('feedApp').innerHTML = '<div class="x-sd">Cargando la base de alimentos…</div>'; return; }
  S.mix.rows = S.mix.rows.filter(r => r.n); S.mix.pasture = S.mix.pasture.filter(p => p.n);
  const X = BASE.length ? B.mix(R, S.mix, foods()) : null;
  $('feedApp').innerHTML = `<div class="x-tabs"><button class="x-tab ${S.scr === 'req' ? 'on' : ''}" data-scr="req">1 · Exigencia</button><button class="x-tab ${S.scr === 'min' ? 'on' : ''}" data-scr="min">2 · Mineral</button></div>` +
    (S.scr === 'req' ? renderReq(R) : renderMin(R, X));
  bind(R, X);
}
function bind(R, X){
  const app = $('feedApp');
  app.querySelectorAll('[data-scr]').forEach(b => b.onclick = () => { S.scr = b.dataset.scr; save(); window.scrollTo(0, 0); render(); });
  app.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { S.inp.cat = b.dataset.cat; save(); render(); });
  app.querySelectorAll('.x-c[data-k]').forEach(b => b.onclick = () => { S.inp[b.dataset.k] = b.dataset.v; save(); render(); });
  app.querySelectorAll('input[data-n]').forEach(i => i.onchange = () => { S.inp[i.dataset.n] = pnum(i.value); save(); render(); });
  if ($('xUseMilk')) $('xUseMilk').onclick = () => { S.inp.leiteMae = Math.round(R.cowMilkEst * 10) / 10; save(); render(); };
  if ($('xNext')) $('xNext').onclick = () => { S.scr = 'min'; save(); window.scrollTo(0, 0); render(); };
  if ($('xBack')) $('xBack').onclick = () => { S.scr = 'req'; save(); window.scrollTo(0, 0); render(); };
  if (S.scr !== 'min') return;
  const rows = S.mix.rows;
  app.querySelectorAll('[data-rp]').forEach(i => i.onchange = () => { rows[+i.dataset.rp].price = pnum(i.value); optMsg = null; save(); render(); });
  app.querySelectorAll('[data-rk]').forEach(i => i.onchange = () => { rows[+i.dataset.rk].kg = pnum(i.value) ?? 0; optMsg = null; save(); render(); });
  app.querySelectorAll('[data-lk]').forEach(b => b.onclick = () => { const r = rows[+b.dataset.lk]; r.lock = !r.lock; save(); render(); });
  app.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { rows.splice(+b.dataset.del, 1); S.mix.rows = S.mix.rows.filter(r => r.n); save(); render(); });
  const clean = () => { S.mix.rows = S.mix.rows.filter(r => r.n); S.mix.pasture = S.mix.pasture.filter(p => p.n); };
  app.querySelectorAll('[data-rn]').forEach(i => i.onchange = () => { const j = +i.dataset.rn, n = i.value.trim(), r = rows[j];
    if (!n) { rows.splice(j, 1); } else { const was = r.n; r.n = n; if (!was) { r.kg = r.kg ?? 0; } const bp = buyPrice(n); if (bp && r.price == null) r.price = Math.round(bp.usd_kg * 1000) / 1000; }
    optMsg = null; clean(); save(); render(); });
  app.querySelectorAll('[data-pn]').forEach(i => i.onchange = () => { const j = +i.dataset.pn, n = i.value.trim(), p = S.mix.pasture[j];
    if (!n) S.mix.pasture.splice(j, 1); else { const was = p.n; p.n = n; if (!was) p.pct = S.mix.pasture.filter(q => q.n).length === 1 ? 100 : 0; }
    clean(); save(); render(); });
  app.querySelectorAll('[data-bp]').forEach(b => b.onclick = () => { const r = rows[+b.dataset.bp], bp = buyPrice(r.n); if (bp) r.price = Math.round(bp.usd_kg * 1000) / 1000; save(); render(); });
  $('xAddRow').onclick = () => picker(n => { S.mix.rows = S.mix.rows.filter(r => r.n); const bp = buyPrice(n); S.mix.rows.push({n, kg:0, price:bp ? Math.round(bp.usd_kg * 1000) / 1000 : null}); save(); });
  $('xMyFood').onclick = myFood;
  app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { S.mix.mode = b.dataset.mode; save(); render(); });
  app.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => { S.opt[b.dataset.ok] = !S.opt[b.dataset.ok]; save(); render(); });
  $('xPV').onchange = e => { S.mix.pctPV = pnum(e.target.value) ?? 0; save(); render(); };
  app.querySelectorAll('[data-pp]').forEach(i => i.onchange = () => { S.mix.pasture[+i.dataset.pp].pct = pnum(i.value) ?? 0; save(); render(); });

  app.querySelectorAll('[data-aa]').forEach(i => i.onchange = () => { S.mix.aa = S.mix.aa || {}; S.mix.aa[i.dataset.aa] = pnum(i.value); save(); render(); });
  app.querySelectorAll('details[data-sug]').forEach(d => d.ontoggle = () => { if (d.open) openSug = d.dataset.sug; else if (openSug === d.dataset.sug) openSug = null; });
  app.querySelectorAll('[data-addf]').forEach(b => b.onclick = () => { const n = b.dataset.addf; S.mix.rows = S.mix.rows.filter(r => r.n); if (!S.mix.rows.some(r => r.n === n)) { const bp = buyPrice(n); S.mix.rows.push({n, kg:0, price:bp ? Math.round(bp.usd_kg * 1000) / 1000 : null}); }
    optMsg = {bad:false, t:`${esc(n)} agregado con 0 kg. Pon los kg o toca ⚡ Optimizar.`}; save(); render(); });
  $('xOpt').onclick = () => {
    const before = X.custoKg, o = B.optimize(R, S.mix, foods(), {rules:S.opt});
    if (!o.ok) { optMsg = {bad:true, t:'❌ ' + esc(o.msg)}; return render(); }
    S.mix = o.M; save(); const Y = o.X;
    const noPrice = Y.rows.filter(r => r.price == null).map(r => r.n);
    optMsg = {bad:o.unmet.length > 0, t:`${o.unmet.length ? '⚠ Esta es la mezcla más barata y lo más cerca posible de tus reglas con estos ingredientes' : '✅ Esta es la mezcla más barata que cumple todo'}: <b>$${fx(Y.custoKg, 3)}/kg</b>${isN(before) && before > Y.custoKg + 0.0005 ? ` (antes $${fx(before, 3)}/kg)` : ''} · ${Y.rulesOk}/5 reglas.` +
      (o.unmet.length ? `<br>No se pudo cumplir: <b>${esc(o.unmet.join(', '))}</b>. Prueba: sube el % del PV, agrega un ingrediente que aporte eso (mira las sugerencias en el balance mineral) o quita un 🔒.` : '') +
      (noPrice.length ? `<br>Sin precio (cuenta como gratis): ${esc(noPrice.join(', '))}.` : '')};
    render();
  };
  if ($('xBuyRun')) $('xBuyRun').onclick = () => { const q = prompt('¿Algo específico que quieres que The Buyer investigue? (opcional)', ''); if (q === null) return;
    window.open('https://github.com/raragoncordeiro/r-network/issues/new?title=' + encodeURIComponent('[RUN] buyer' + (q ? ' — ' + q.slice(0, 60) : '')) + '&body=' + encodeURIComponent('Orden desde el Formulador.' + (q ? '\n\nFocus from R: ' + q : '')), '_blank'); };
}
$('fSheet').onclick = e => { if (e.target.id === 'fSheet') shut(); };
window.feedRender = render;
if (document.body.classList.contains('feed')) render();
})();
