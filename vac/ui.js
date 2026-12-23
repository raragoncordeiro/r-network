/* ===== SANIDAD — calendario de vacunas, desparasitación y crecimiento por grupo (se guarda en este teléfono) ===== */
(function(){
const $ = id => document.getElementById(id), KEY = 'vac.v1';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LG = () => { try { const l = JSON.parse(localStorage.getItem('arq.lang')); return ['es','en','pt'].includes(l) ? l : 'es'; } catch(e) { return 'es'; } };
const T = (es, en, pt) => ({es, en, pt})[LG()];
const X = a => typeof a === 'string' ? a : a[{es:0, en:1, pt:2}[LG()]];
const LOC = () => ({es:'es', en:'en-US', pt:'pt-BR'})[LG()];
const num = v => { if (v === '' || v == null) return null; const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : null; };
const f = (v, d) => v == null ? '—' : v.toLocaleString('en-US', {maximumFractionDigits:d ?? 0});
// ---- fechas (siempre locales, sin horas) ----
const dt = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => iso(new Date());
const addD = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
const addM = (s, n) => { const d = dt(s), k = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(k, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); };
const diff = (a, b) => Math.round((dt(b) - dt(a)) / 864e5);
const fd = (s, o) => dt(s).toLocaleDateString(LOC(), o || {weekday:'short', day:'numeric', month:'short', year:'numeric'});

// ---- tipos y productos ----
const TYPES = {mc:['Novillos castrados','Steers (castrated)','Novilhos castrados'], me:['Machos enteros','Bulls (not castrated)','Machos inteiros'], vq:['Vaquillas','Heifers','Novilhas'], vc:['Vacas','Cows','Vacas'], tr:['Terneros (< 8 meses)','Calves (< 8 months)','Bezerros (< 8 meses)']};
const SRC = {
  jica:['Manual JICA Nicaragua','https://www.jica.go.jp/project/nicaragua/2481032E0/pdf/Manual200911/manual_4.pdf'],
  ipsa:['IPSA Res. 042-2023','https://leybook.com/doc/31826/pdf'],
  cfr:['FDA · 21 CFR 522.2680','https://www.law.cornell.edu/cfr/text/21/522.2680'],
  osu:['Oklahoma State AFS-3290','https://extension.okstate.edu/fact-sheets/print-publications/afs/implants-and-their-use-in-beef-cattle-production-afs-3290-a.pdf'],
  ivm:['Etiqueta ivermectina 1%','https://medicines.health.europa.eu/veterinary/en/documents/download/14dc6020-c190-4c13-8410-65df2a51fae5'],
  catto:['Catto & Bianchin 2004','https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/326136/1/Tratamentoantihelminticodematrizes.pdf'],
  tick:['Castañeda 2021','https://cienciaspecuarias.inifap.gob.mx/index.php/Pecuarias/article/download/5392/4514/17491'],
  per:['Pereira 2013','https://osuseafoodlab.oregonstate.edu/sites/agscid7/files/eoarc/attachments/770.pdf'],
  kuhl:['Kuhl, Kansas State','https://extension.okstate.edu/programs/beef-extension/symposiums/site-files/documents/implant-symposium/51-stocker-cattle-responses-to-implants-page-51.pdf'],
  col:['ICA Colombia','https://faolex.fao.org/docs/pdf/col100789.pdf']};
// every = meses (0 = una sola vez) · per = 1 mL por cada X kg · ml = mL fijos · meat = días antes de matar · no = tipos que no aplican
const LIB = [
  {id:'clos', ic:'💉', k:'v', n:['Pierna negra / clostridios','Blackleg / clostridial','Carbúnculo sintomático / clostrídios'], every:6, everyT:{vc:12}, boost:15, on:['mc','me','vq','vc','tr'], src:['jica'],
    note:['Jóvenes 2 veces al año desde los 2 meses; adultos 1 vez. La primera vez lleva refuerzo (15 días aquí; usa lo que diga tu etiqueta).','Young stock twice a year from 2 months; adults once. The first time needs a booster (15 days here; follow your label).','Jovens 2 vezes ao ano desde os 2 meses; adultos 1 vez. A primeira vez leva reforço (15 dias aqui; siga o rótulo).']},
  {id:'antx', ic:'💉', k:'v', n:['Ántrax','Anthrax','Carbúnculo hemático (antraz)'], every:12, meat:60, no:['tr'], noWhy:['Solo desde los 6 meses de edad.','Only from 6 months of age.','Só a partir dos 6 meses.'], on:['mc','me','vq','vc'], src:['jica'],
    note:['1 vez al año, mejor en marzo–mayo, desde los 6 meses. No aplicar en los 2 meses antes del matadero.','Once a year, best in March–May, from 6 months old. Not within 2 months of slaughter.','1 vez ao ano, melhor em março–maio, desde os 6 meses. Não aplicar nos 2 meses antes do abate.']},
  {id:'desp', ic:'🪱', k:'p', n:['Desparasitante · ivermectina 1%','Dewormer · ivermectin 1%','Vermífugo · ivermectina 1%'], every:3, per:50, meat:49, no:['vc'], noWhy:['No va en vacas que dan leche para la gente, ni 60 días antes del parto. En vacas adultas el estudio dio 0 kg extra.','Not for cows giving milk for people, nor within 60 days of calving. In adult cows the study found 0 extra kg.','Não usar em vacas com leite para consumo humano, nem 60 dias antes do parto. Em vacas adultas o estudo deu 0 kg extra.'], on:['mc','me','vq','tr'], src:['ivm','ipsa','catto'],
    note:['En Nicaragua la inyectable de más de 1% está prohibida (la de 3.15% de los papers no se puede usar). Rota de familia y haz examen de heces 2 veces al año antes de repetir.','In Nicaragua injectables above 1% are banned (the 3.15% in the papers can\'t be used). Rotate drug family and do fecal exams twice a year before repeating.','Na Nicarágua a injetável acima de 1% é proibida (a de 3,15% dos papers não pode ser usada). Alterne a família e faça exame de fezes 2 vezes ao ano.']},
  {id:'imp', ic:'📈', k:'g', n:['Implante de crecimiento · zeranol 36 mg','Growth implant · zeranol 36 mg','Implante de crescimento · zeranol 36 mg'], every:0, unit:1, no:['me','vc'], noWhy:['La etiqueta no lo permite en toros ni vacas lecheras.','The label does not allow it in bulls or dairy cows.','O rótulo não permite em touros nem vacas leiteiras.'], on:[], src:['cfr','osu','kuhl','ipsa'], vet:1,
    note:['Trabaja 70–100 días. La etiqueta de EE.UU. permite UNO por etapa, no cada 3 meses. No usar en vaquillas de reemplazo ni terneros lecheros. Prohibido si la finca está en el sistema segregado (SSPB). Confírmalo con tu veterinario y tu matadero.','Works 70–100 days. The US label allows ONE per stage, not every 3 months. Not for replacement heifers or dairy calves. Banned if the farm is in the segregated system (SSPB). Confirm with your vet and packing plant.','Funciona 70–100 dias. O rótulo dos EUA permite UM por fase, não a cada 3 meses. Não usar em novilhas de reposição nem bezerros leiteiros. Proibido se a fazenda está no sistema segregado (SSPB). Confirme com o veterinário e o frigorífico.']},
  {id:'vit', ic:'🧡', k:'g', n:['Vitaminas A-D-E','Vitamins A-D-E','Vitaminas A-D-E'], every:3, on:[], src:[],
    note:['Ninguno de tus papers midió cuántos kg da. Pon la dosis de la etiqueta y pésalos antes y después.','None of your papers measured how many kg it adds. Use the label dose and weigh before and after.','Nenhum dos seus papers mediu quantos kg dá. Use a dose do rótulo e pese antes e depois.']},
  {id:'resp', ic:'💉', k:'v', n:['IBR · DVB · lepto','IBR · BVD · lepto','IBR · BVD · lepto'], every:12, boost:21, no:['tr'], noWhy:['Se empieza a los 6–10 meses.','Starts at 6–10 months.','Começa aos 6–10 meses.'], on:[], src:['jica','per'],
    note:['Desde los 6–10 meses. En vacas para inseminar: las 2 dosis terminadas antes. Algunas marcas no van en preñadas: lee la etiqueta.','From 6–10 months. For cows to be inseminated: finish both doses before. Some brands are not for pregnant cows: read the label.','Desde os 6–10 meses. Em vacas para inseminar: as 2 doses antes. Algumas marcas não servem para prenhes: leia o rótulo.']},
  {id:'rab', ic:'🦇', k:'v', n:['Rabia','Rabies','Raiva'], every:12, on:[], src:[], vet:1,
    note:['Si hay murciélago vampiro o casos cerca. Pregunta a IPSA por tu zona.','If there are vampire bats or cases nearby. Ask IPSA about your area.','Se há morcego vampiro ou casos perto. Pergunte ao IPSA sobre sua zona.']},
  {id:'bru', ic:'💉', k:'v', n:['Brucelosis (solo hembras)','Brucellosis (females only)','Brucelose (só fêmeas)'], every:0, no:['me','mc','vq','vc'], noWhy:['Solo hembras de 3 a 8 meses.','Only females 3 to 8 months old.','Só fêmeas de 3 a 8 meses.'], on:[], src:['col'], vet:1,
    note:['Una vez, hembras de 3 a 8 meses (regla de Colombia; confirma con IPSA). La pone el veterinario: la vacuna es viva y contagia a la gente. Nunca en machos.','Once, females 3 to 8 months (Colombian rule; confirm with IPSA). The vet gives it: it is a live vaccine that can infect people. Never in males.','Uma vez, fêmeas de 3 a 8 meses (regra da Colômbia; confirme com o IPSA). O veterinário aplica: vacina viva que pode infectar pessoas. Nunca em machos.']},
  {id:'tick', ic:'🔍', k:'p', n:['Contar garrapatas (10 animales)','Count ticks (10 animals)','Contar carrapatos (10 animais)'], every:1, count:1, on:[], src:['tick'],
    note:['Baña solo si pasan de 30–60 garrapatas. Con más de 60 ganaron 9.8 kg en 28 días; con menos de 30, 13.7 kg.','Treat only above 30–60 ticks. Over 60 they gained 9.8 kg in 28 days; under 30, 13.7 kg.','Banhe só acima de 30–60 carrapatos. Com mais de 60 ganharam 9,8 kg em 28 dias; com menos de 30, 13,7 kg.']}];

const DEF = () => ({groups:[], prod:{}, custom:[], log:[], win:10});
let S = (() => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && Array.isArray(v.groups) ? Object.assign(DEF(), v) : DEF(); } catch(e) { return DEF(); } })();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e) { alert(T('No se pudo guardar en este teléfono.','Could not save on this phone.','Não foi possível salvar neste telefone.')); } };
const prods = () => LIB.map(p => Object.assign({}, p, S.prod[p.id])).concat(S.custom);
const P = id => prods().find(p => p.id === id);
const G = id => S.groups.find(g => g.id === id);
const fits = (p, t) => !(p.no || []).includes(t);
const everyOf = (p, t) => S.prod[p.id] && S.prod[p.id].every != null ? p.every : (p.everyT && p.everyT[t]) ?? p.every;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const kgAt = (g, d) => g.kg == null ? null : Math.max(0, g.kg + (g.gmd || 0) * Math.max(0, diff(g.kgDate || today(), d)));
function dose(p, g, d){ // por animal y total
  if (p.count) return {t:'', tot:null};
  if (p.unit) return {t:T('1 implante','1 implant','1 implante'), tot:g.n, u:'', cost:p.price ? p.price * g.n : null};
  let ml = null; if (p.per) { const k = kgAt(g, d); if (k) ml = Math.ceil(k / p.per * 2) / 2; } else if (p.ml) ml = p.ml;
  if (!ml) return {t:p.per ? T('falta el peso','weight missing','falta o peso') : T('mL según etiqueta','mL per label','mL conforme rótulo'), tot:null};
  return {t:f(ml, 1) + ' mL', ml, tot:Math.ceil(ml * g.n * 1.1), u:' mL', cost:p.price ? p.price * ml * g.n : null};
}

// ---- motor: calcula los días de trabajo ----
function simulate(until){
  const now = today(), jobs = [];
  S.groups.forEach(g => Object.entries(g.plan || {}).forEach(([pid, c]) => { const p = P(pid); if (!c.on || !p || !fits(p, g.type)) return;
    const every = c.every ?? 0; let due, boost = false;
    if (c.next) { due = c.next; boost = !!c.b; } else if (!c.last) due = g.start || now; else if (c.b) { due = addD(c.last, p.boost); boost = true; } else if (every > 0) due = addM(c.last, every); else return;
    jobs.push({g, p, every, due, boost, first:true, virgin:!c.last}); }));
  const ev = []; let guard = 0;
  while (jobs.length && guard++ < 3000) {
    jobs.sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : 0);
    const h = jobs[0], D = h.due < now ? now : h.due; if (D > until) break;
    const lim = addD(D, S.win), take = jobs.filter(j => j.g.farm === h.g.farm && (j.due <= D || (!j.boost && !(j.first && G(j.g.id).plan[j.p.id].next) && j.due <= lim)));
    const e = {date:D, farm:h.g.farm, jobs:[]};
    take.forEach(j => { const i = jobs.indexOf(j);
      if (j.g.sale && D >= j.g.sale) { jobs.splice(i, 1); return; }
      e.jobs.push({gid:j.g.id, pid:j.p.id, boost:j.boost, first:j.first, late:j.first && j.due < now ? diff(j.due, now) : 0, hold:j.g.sale && j.p.meat && addD(D, j.p.meat) > j.g.sale});
      if (j.virgin && j.p.boost) Object.assign(j, {due:addD(D, j.p.boost), boost:true, virgin:false, first:false});
      else if (j.every > 0) Object.assign(j, {due:addM(D, j.every), boost:false, virgin:false, first:false});
      else jobs.splice(i, 1); });
    if (e.jobs.length) ev.push(e);
  }
  return ev;
}
const heads = e => [...new Set(e.jobs.map(j => j.gid))].reduce((a, id) => a + (G(id).n || 0), 0);
const names = e => [...new Set(e.jobs.map(j => j.gid))].map(id => esc(G(id).name)).join(', ');

// ---- pantallas ----
let tab = 'cal', view = 'roll', EV = [], draft = null;
const FARMS = ['La Cruz','Aposentillo','Brasília'];
function render(){
  const box = $('vacApp'); if (!box) return;
  EV = simulate(addM(today(), 25));
  const TB = [['cal','📅',T('Calendario','Calendar','Calendário')],['grp','🐂',T('Grupos','Groups','Grupos')],['prd','💉',T('Productos','Products','Produtos')],['log','✅',T('Historial','History','Histórico')]];
  box.innerHTML = `<div class="v-tabs">${TB.map(t => `<button data-t="${t[0]}" class="${tab === t[0] ? 'on' : ''}"><b>${t[1]}</b>${t[2]}</button>`).join('')}</div>` + ({cal:cal, grp:grp, prd:prd, log:log})[tab]();
  box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; render(); window.scrollTo(0, 0); });
  box.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { view = b.dataset.view; render(); });
  box.querySelectorAll('[data-ev]').forEach(b => b.onclick = () => openEv(EV[+b.dataset.ev]));
  box.querySelectorAll('[data-day]').forEach(b => b.onclick = () => openDay(b.dataset.day));
  box.querySelectorAll('[data-g]').forEach(b => b.onclick = () => editG(b.dataset.g));
  box.querySelectorAll('[data-newg]').forEach(b => b.onclick = () => editG(null));
  box.querySelectorAll('[data-p]').forEach(b => b.onclick = () => editP(b.dataset.p));
  box.querySelectorAll('[data-undo]').forEach(b => b.onclick = () => undo(b.dataset.undo));
  if ($('vIcs')) $('vIcs').onclick = ics;
  if ($('vWin')) $('vWin').onchange = e => { S.win = +e.target.value; save(); render(); };
}
const inDays = d => { const n = diff(today(), d); return n <= 0 ? T('hoy','today','hoje') : n === 1 ? T('mañana','tomorrow','amanhã') : T(`en ${n} días`, `in ${n} days`, `em ${n} dias`); };
function cal(){
  if (!S.groups.length) return `<div class="v-card v-empty"><b>📅</b><h3>${T('Tu calendario de todo el año','Your whole-year calendar','Seu calendário do ano todo')}</h3>
    <p>${T('1. Crea un grupo: cuántos animales y cuánto pesan.<br>2. Pon la última fecha en que los vacunaste.<br>3. Di cada cuántos meses.<br>El calendario te marca los días de trabajar el ganado.','1. Create a group: how many animals and their weight.<br>2. Enter the last date you vaccinated them.<br>3. Say every how many months.<br>The calendar marks the days to work the cattle.','1. Crie um grupo: quantos animais e quanto pesam.<br>2. Coloque a última data em que vacinou.<br>3. Diga a cada quantos meses.<br>O calendário marca os dias de trabalhar o gado.')}</p>
    <button class="v-btn" data-newg>＋ ${T('Crear mi primer grupo','Create my first group','Criar meu primeiro grupo')}</button></div>`;
  const y0 = +today().slice(0, 4), start = view === 'roll' ? today().slice(0, 7) + '-01' : view + '-01-01', end = addM(start, 12);
  const idx = {}, dn = {}; EV.forEach((e, i) => (idx[e.date] = idx[e.date] || []).push(i)); S.log.forEach(l => dn[l.date] = 1);
  const n = EV[0], late = n ? Math.max(...n.jobs.map(j => j.late)) : 0, inr = EV.filter(e => e.date >= start && e.date < end);
  const wd = {es:'LMMJVSD', en:'MTWTFSS', pt:'STQQSSD'}[LG()].split('');
  let months = ''; for (let m = 0; m < 12; m++) { const s = addM(start, m), d0 = dt(s), days = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate(), off = (d0.getDay() + 6) % 7; let c = '';
    for (let i = 0; i < off; i++) c += '<i></i>';
    for (let d = 1; d <= days; d++) { const k = s.slice(0, 8) + String(d).padStart(2, '0'), e = idx[k], hot = e || dn[k];
      c += `<${hot ? 'button data-day="' + k + '"' : 'i'} class="${e ? (e.some(i => EV[i].jobs.some(j => j.late)) ? 'late' : 'ev') : dn[k] ? 'dn' : ''}${k === today() ? ' td' : ''}">${d}</${hot ? 'button' : 'i'}>`; }
    months += `<div class="v-mo"><h4>${d0.toLocaleDateString(LOC(), {month:'long'})} <small>${d0.getFullYear()}</small></h4><div class="v-gr">${wd.map(w => `<u>${w}</u>`).join('')}${c}</div></div>`; }
  return `${n ? `<button class="v-card v-next ${late ? 'late' : ''}" data-ev="0"><span>${late ? '⚠ ' + T(`Atrasado ${late} días`, `${late} days late`, `Atrasado ${late} dias`) : T('Próximo día de trabajo','Next work day','Próximo dia de trabalho')}</span><b>${fd(n.date)}</b><em>${inDays(n.date)} · ${f(heads(n))} ${T('animales','animals','animais')} · ${esc(n.farm)}</em><small>${[...new Set(n.jobs.map(j => X(P(j.pid).n)))].map(esc).join(' · ')}</small></button>` : `<div class="v-card">${T('No hay trabajos pendientes. Activa productos en tus grupos.','No pending jobs. Turn on products in your groups.','Sem trabalhos pendentes. Ative produtos nos grupos.')}</div>`}
  <div class="v-seg">${[['roll', T('12 meses','12 months','12 meses')], [String(y0), y0], [String(y0 + 1), y0 + 1]].map(v => `<button data-view="${v[0]}" class="${view === v[0] ? 'on' : ''}">${v[1]}</button>`).join('')}</div>
  <div class="v-leg"><span><i class="ev"></i>${T('trabajar','work','trabalhar')}</span><span><i class="late"></i>${T('atrasado','late','atrasado')}</span><span><i class="dn"></i>${T('hecho','done','feito')}</span></div>
  <div class="v-year">${months}</div>
  <div class="v-card"><h3>${T('Días de trabajo','Work days','Dias de trabalho')} (${inr.length})</h3>${inr.map(e => { const i = EV.indexOf(e); return `<button class="v-row" data-ev="${i}"><span class="v-d"><b>${dt(e.date).getDate()}</b>${dt(e.date).toLocaleDateString(LOC(), {month:'short'})}</span><span class="v-b"><b>${names(e)}</b> · ${f(heads(e))}<small>${esc(e.farm)} · ${[...new Set(e.jobs.map(j => X(P(j.pid).n) + (j.boost ? ' (' + T('refuerzo','booster','reforço') + ')' : '')))].map(esc).join(' · ')}</small>${e.jobs.some(j => j.hold) ? `<small class="bad">⛔ ${T('muy cerca de la venta','too close to sale','muito perto da venda')}</small>` : ''}</span><span>›</span></button>`; }).join('') || '—'}
    <label class="v-l">${T('Juntar trabajos que caen cerca','Combine jobs that fall close together','Juntar trabalhos próximos')}</label><select id="vWin">${[0, 5, 10, 15].map(v => `<option value="${v}" ${S.win === v ? 'selected' : ''}>${v ? T(`hasta ${v} días antes`, `up to ${v} days early`, `até ${v} dias antes`) : T('no juntar','do not combine','não juntar')}</option>`).join('')}</select>
    <button class="v-btn alt" id="vIcs">📲 ${T('Pasar a mi calendario (aviso 3 días antes)','Add to my phone calendar (alert 3 days before)','Passar ao meu calendário (aviso 3 dias antes)')}</button></div>`;
}
function grp(){
  return S.groups.map(g => { const nx = EV.find(e => e.jobs.some(j => j.gid === g.id)), k = kgAt(g, today());
    return `<button class="v-card v-g" data-g="${g.id}"><h3>${esc(g.name)} <em>${f(g.n)}</em></h3><small>${X(TYPES[g.type])} · ${esc(g.farm)} · ${k ? f(k) + ' kg ' + T('hoy','today','hoje') : T('sin peso','no weight','sem peso')}</small><small>${Object.values(g.plan).filter(c => c.on).length} ${T('productos','products','produtos')} · ${nx ? T('próximo','next','próximo') + ' ' + fd(nx.date, {day:'numeric', month:'short', year:'numeric'}) : '—'}</small></button>`; }).join('') +
    `<button class="v-btn" data-newg>＋ ${T('Nuevo grupo','New group','Novo grupo')}</button>`;
}
const evTxt = n => n > 0 ? T(`cada ${n} ${n === 1 ? 'mes' : 'meses'}`, `every ${n} ${n === 1 ? 'month' : 'months'}`, `a cada ${n} ${n === 1 ? 'mês' : 'meses'}`) : T('una sola vez','once','uma só vez');
const doseTxt = p => p.count ? '' : p.unit ? T('1 por animal','1 per animal','1 por animal') : p.per ? `1 mL / ${p.per} kg` : p.ml ? p.ml + ' mL' : T('dosis: ver etiqueta','dose: see label','dose: ver rótulo');
const srcs = p => (p.src || []).map(s => `<a href="${SRC[s][1]}" target="_blank" rel="noopener">${SRC[s][0]}</a>`).join(' · ');
function prd(){
  const K = [['v', T('Vacunas','Vaccines','Vacinas')], ['p', T('Parásitos','Parasites','Parasitas')], ['g', T('Crecimiento','Growth','Crescimento')]];
  return `<div class="v-warn">⚕️ ${T('Es un punto de partida, no una receta. La etiqueta del producto y tu veterinario mandan.','This is a starting point, not a prescription. The product label and your vet decide.','É um ponto de partida, não uma receita. O rótulo e o seu veterinário decidem.')}</div>` +
    K.map(([k, t]) => `<div class="v-card"><h3>${t}</h3>${prods().filter(p => p.k === k).map(p => `<div class="v-p"><button data-p="${p.id}"><b>${p.ic} ${esc(X(p.n))}</b><em>✎</em></button><small>${evTxt(p.every)}${doseTxt(p) ? ' · ' + doseTxt(p) : ''}${p.meat ? ' · 🥩 ' + p.meat + ' ' + T('días antes de matar','days before slaughter','dias antes do abate') : ''}${p.vet ? ' · ⚕️ ' + T('con veterinario','with your vet','com veterinário') : ''}</small>${p.note ? `<p>${X(p.note)}</p>` : ''}${srcs(p) ? `<p class="s">📚 ${srcs(p)}</p>` : ''}</div>`).join('')}</div>`).join('') +
    `<button class="v-btn" data-p="new">＋ ${T('Agregar mi producto','Add my product','Adicionar meu produto')}</button>`;
}
function log(){
  const L = S.log.slice().sort((a, b) => a.date < b.date ? 1 : -1);
  return `<div class="v-card"><h3>${T('Trabajos hechos','Jobs done','Trabalhos feitos')} (${L.length})</h3>${L.map(l => `<div class="v-row"><span class="v-d"><b>${dt(l.date).getDate()}</b>${dt(l.date).toLocaleDateString(LOC(), {month:'short'})}</span><span class="v-b"><b>${esc(l.group)}</b> · ${f(l.n)}<small>${esc(l.items.map(i => i.n + (i.dose ? ' ' + i.dose : '')).join(' · '))}</small></span>${S.log.filter(x => x.gid === l.gid).slice(-1)[0] === l && G(l.gid) ? `<button class="v-x" data-undo="${l.id}">${T('Deshacer','Undo','Desfazer')}</button>` : ''}</div>`).join('') || T('Aún nada. Marca un día de trabajo como hecho y queda aquí.','Nothing yet. Mark a work day as done and it shows here.','Nada ainda. Marque um dia de trabalho como feito e aparece aqui.')}</div>`;
}

// ---- hoja ----
function sheet(h){ $('vSh').innerHTML = `<button class="v-close" id="vClose">✕</button>` + h; $('vSheet').style.display = 'flex'; $('vSh').scrollTop = 0; $('vClose').onclick = close; }
function close(){ $('vSheet').style.display = 'none'; draft = null; }
function openDay(k){ const e = EV.filter(x => x.date === k); if (e.length === 1 && !S.log.some(l => l.date === k)) return openEv(e[0]);
  const L = S.log.filter(l => l.date === k);
  sheet(`<h2>${fd(k)}</h2>${e.map(x => `<button class="v-btn alt" data-o="${EV.indexOf(x)}">${esc(x.farm)} · ${names(x)}</button>`).join('')}${L.map(l => `<div class="v-j"><b>✅ ${esc(l.group)} · ${f(l.n)}</b><small>${esc(l.items.map(i => i.n + (i.dose ? ' ' + i.dose : '')).join(' · '))}</small></div>`).join('')}`);
  $('vSh').querySelectorAll('[data-o]').forEach(b => b.onclick = () => openEv(EV[+b.dataset.o])); }
function listTxt(e){ return [`🐂 ${T('Trabajar el ganado','Work the cattle','Trabalhar o gado')} — ${fd(e.date)} — ${e.farm}`].concat([...new Set(e.jobs.map(j => j.gid))].map(id => { const g = G(id), k = kgAt(g, e.date);
  return `\n${g.name}: ${g.n}${k ? ` × ${f(k)} kg` : ''}\n` + e.jobs.filter(j => j.gid === id).map(j => { const p = P(j.pid), d = dose(p, g, e.date); return `• ${X(p.n)}${j.boost ? ' (' + T('refuerzo','booster','reforço') + ')' : ''}${d.t ? ': ' + d.t : ''}${d.tot && !p.unit ? ` (${T('llevar','bring','levar')} ${f(d.tot)}${d.u})` : ''}`; }).join('\n'); })).join('\n'); }
function openEv(e){
  const can = e.jobs.every(j => j.first); let cost = 0, any = false;
  const h = [...new Set(e.jobs.map(j => j.gid))].map(id => { const g = G(id), k = kgAt(g, e.date);
    return `<div class="v-card in"><h3>${esc(g.name)} <em>${f(g.n)}</em></h3><small>${X(TYPES[g.type])}${k ? ` · ${T('peso ese día','weight that day','peso nesse dia')} ≈ ${f(k)} kg` : ''}</small>` + e.jobs.filter(j => j.gid === id).map(j => { const p = P(j.pid), d = dose(p, g, e.date); if (d.cost) { cost += d.cost; any = true; }
      return `<label class="v-j">${can ? `<input type="checkbox" checked data-c="${j.gid}|${j.pid}">` : ''}<span><b>${p.ic} ${esc(X(p.n))}${j.boost ? ' · ' + T('refuerzo','booster','reforço') : ''}</b><small>${[d.t && (p.unit || !d.ml ? d.t : d.t + ' ' + T('por animal','per animal','por animal')), d.tot && !p.unit ? T('llevar','bring','levar') + ' ' + f(d.tot) + d.u + ' (+10%)' : '', d.tot && p.unit ? f(d.tot) + ' ' + T('en total','total','no total') : '', d.cost ? '$' + f(d.cost, 0) : ''].filter(Boolean).join(' · ')}</small>${j.late ? `<small class="bad">⚠ ${T(`atrasado ${j.late} días`, `${j.late} days late`, `atrasado ${j.late} dias`)}</small>` : ''}${j.hold ? `<small class="bad">⛔ ${T(`Vendes el ${fd(g.sale)} y este producto pide ${p.meat} días antes de matar. No lo pongas, o mueve la venta.`, `You sell on ${fd(g.sale)} and this product needs ${p.meat} days before slaughter. Skip it, or move the sale.`, `Você vende em ${fd(g.sale)} e este produto pede ${p.meat} dias antes do abate. Não aplique, ou mude a venda.`)}</small>` : ''}${p.per && k ? `<small>${T('Según peso','By weight','Por peso')}: ${[-50, 0, 50].map(x => Math.round((k + x) / 10) * 10).filter(x => x > 0).map(x => `${x} kg → ${f(Math.ceil(x / p.per * 2) / 2, 1)} mL`).join(' · ')}</small>` : ''}</span></label>`; }).join('') + (can ? `<label class="v-l">${T('Peso promedio si los pesaste (kg)','Average weight if you weighed them (kg)','Peso médio se pesou (kg)')}</label><input inputmode="decimal" data-w="${id}" placeholder="${k ? f(k) : ''}">` : '') + '</div>'; }).join('');
  sheet(`<h2>${fd(e.date)}</h2><small>${esc(e.farm)} · ${f(heads(e))} ${T('animales','animals','animais')}${any ? ' · ≈ $' + f(cost) : ''}</small>${h}
    <button class="v-btn alt" id="vShare">📤 ${T('Enviar la lista al trabajador','Send the list to the worker','Enviar a lista ao trabalhador')}</button>
    ${can ? `<label class="v-l">${T('Fecha en que lo hiciste','Date you did it','Data em que fez')}</label><input type="date" id="vDate" value="${today()}" max="${today()}"><button class="v-btn" id="vDone">✅ ${T('Marcar como hecho','Mark as done','Marcar como feito')}</button>
    <label class="v-l">${T('¿No puedes ese día? Cámbialo','Can\'t go that day? Move it','Não pode nesse dia? Mude')}</label><input type="date" id="vMove" value="${e.date}" min="${today()}"><button class="v-btn alt" id="vMv">📅 ${T('Cambiar fecha','Change date','Mudar data')}</button>` : `<div class="v-warn">${T('Fecha estimada: se ajusta cuando marques hechos los trabajos anteriores.','Estimated date: it adjusts when you mark the earlier jobs as done.','Data estimada: se ajusta quando marcar os trabalhos anteriores.')}</div>`}`);
  $('vShare').onclick = async () => { const t = listTxt(e); try { if (navigator.share) return await navigator.share({text:t}); await navigator.clipboard.writeText(t); alert(T('Lista copiada','List copied','Lista copiada')); } catch(x) { if (x.name !== 'AbortError') prompt(T('Copia la lista','Copy the list','Copie a lista'), t); } };
  if (!can) return;
  $('vDone').onclick = () => { const d = $('vDate').value; if (!d || d > today()) return; const ck = [...$('vSh').querySelectorAll('[data-c]:checked')].map(c => c.dataset.c.split('|')); if (!ck.length) return;
    [...new Set(ck.map(c => c[0]))].forEach(gid => { const g = G(gid), w = num($('vSh').querySelector(`[data-w="${gid}"]`).value), prev = {plan:{}, kg:g.kg, kgDate:g.kgDate}; if (w) { g.kg = w; g.kgDate = d; }
      const items = ck.filter(c => c[0] === gid).map(([, pid]) => { const p = P(pid), c = g.plan[pid]; prev.plan[pid] = Object.assign({}, c); const first = !c.last; c.last = d; c.b = first && p.boost ? 1 : 0; delete c.next; return {pid, n:X(p.n), dose:dose(p, g, d).t}; });
      S.log.push({id:uid(), gid, group:g.name, n:g.n, date:d, items, prev}); });
    save(); close(); render(); };
  $('vMv').onclick = () => { const d = $('vMove').value; if (!d || d < today()) return; e.jobs.forEach(j => G(j.gid).plan[j.pid].next = d); save(); close(); render(); };
}
function undo(id){ const i = S.log.findIndex(l => l.id === id); if (i < 0) return; const l = S.log[i], g = G(l.gid); if (g) { Object.assign(g.plan, l.prev.plan); g.kg = l.prev.kg; g.kgDate = l.prev.kgDate; } S.log.splice(i, 1); save(); render(); }

// ---- editar grupo ----
function planFor(type, old){ const o = {}; prods().forEach(p => { const c = old && old[p.id]; o[p.id] = c ? Object.assign({}, c) : {on:(p.on || []).includes(type), every:everyOf(p, type), last:''}; if (!fits(p, type)) o[p.id].on = false; }); return o; }
function editG(id){ const g = id && G(id); draft = g ? JSON.parse(JSON.stringify(g)) : {id:uid(), name:'', farm:FARMS[0], type:'mc', n:null, kg:null, gmd:0.5, kgDate:today(), start:addD(today(), 7), sale:'', plan:null}; draft.plan = planFor(draft.type, draft.plan); draft.isNew = !g; drawG(); }
function drawG(){
  const g = draft, top = $('vSh').scrollTop, open = $('vSheet').style.display === 'flex';
  sheet(`<h2>${g.isNew ? T('Nuevo grupo','New group','Novo grupo') : esc(g.name)}</h2>
  <label class="v-l">${T('Nombre','Name','Nome')}</label><input data-k="name" value="${esc(g.name)}" placeholder="${T('Ej: Machos La Cruz','E.g. La Cruz males','Ex: Machos La Cruz')}">
  <label class="v-l">${T('Finca','Farm','Fazenda')}</label><div class="v-ch">${FARMS.map(x => `<button data-farm="${x}" class="${g.farm === x ? 'on' : ''}">${x}</button>`).join('')}</div>
  <label class="v-l">${T('Tipo','Type','Tipo')}</label><div class="v-ch">${Object.keys(TYPES).map(k => `<button data-type="${k}" class="${g.type === k ? 'on' : ''}">${X(TYPES[k])}</button>`).join('')}</div>
  <div class="v-2"><div><label class="v-l">${T('¿Cuántos animales?','How many animals?','Quantos animais?')}</label><input inputmode="numeric" data-k="n" value="${g.n ?? ''}" placeholder="69"></div>
  <div><label class="v-l">${T('Peso promedio (kg)','Average weight (kg)','Peso médio (kg)')}</label><input inputmode="decimal" data-k="kg" value="${g.kg ?? ''}" placeholder="200"></div>
  <div><label class="v-l">${T('Ganancia (kg/día)','Gain (kg/day)','Ganho (kg/dia)')}</label><input inputmode="decimal" data-k="gmd" value="${g.gmd ?? ''}"></div>
  <div><label class="v-l">${T('Fecha de venta (opcional)','Sale date (optional)','Data de venda (opcional)')}</label><input type="date" data-k="sale" value="${g.sale || ''}"></div></div>
  <div class="v-card in"><h3>${T('¿Cuándo los vacunaste por última vez?','When were they last vaccinated?','Quando vacinou pela última vez?')}</h3>
    <input type="date" id="vAll" max="${today()}"><button class="v-btn alt" id="vAllB">${T('Usar esta fecha en todo lo activado','Use this date for everything switched on','Usar esta data em tudo que está ativado')}</button>
    <small>${T('Úsalo solo si ese día les pusiste todo. Si no, pon la fecha de cada uno abajo; vacío = nunca o no sé.','Only if they got everything that day. If not, set each date below; empty = never or don\'t know.','Só se nesse dia aplicou tudo. Se não, coloque cada data abaixo; vazio = nunca ou não sei.')}</small></div>
  <h3 class="v-h">${T('¿Qué les pones y cada cuánto?','What do you give, and how often?','O que aplica e com que frequência?')}</h3>
  ${prods().map(p => { const c = g.plan[p.id], ok = fits(p, g.type); return `<div class="v-pl ${c.on ? 'on' : ''}"><label><input type="checkbox" data-on="${p.id}" ${c.on ? 'checked' : ''} ${ok ? '' : 'disabled'}><b>${p.ic} ${esc(X(p.n))}</b></label>${!ok ? `<small>${X(p.noWhy || '')}</small>` : c.on ? `<div class="v-2"><div><label class="v-l">${T('Cada (meses)','Every (months)','A cada (meses)')}</label><select data-every="${p.id}">${[...new Set([0, 1, 2, 3, 4, 6, 12, c.every])].sort((a, b) => a - b).map(v => `<option value="${v}" ${c.every === v ? 'selected' : ''}>${v ? v : T('una vez','once','uma vez')}</option>`).join('')}</select></div><div><label class="v-l">${T('Última vez','Last time','Última vez')}</label><input type="date" data-last="${p.id}" value="${c.last || ''}" max="${today()}"></div></div>${p.id === 'imp' ? `<small class="${c.every ? 'bad' : ''}">⚠ ${X(p.note)}</small>` : p.vet ? `<small>⚕️ ${X(p.note)}</small>` : ''}` : ''}</div>`; }).join('')}
  <label class="v-l">${T('Primer día de trabajo (para lo que no tiene fecha)','First work day (for anything without a date)','Primeiro dia de trabalho (para o que não tem data)')}</label><input type="date" data-k="start" value="${g.start || ''}">
  <button class="v-btn" id="vSave">${T('Guardar y ver calendario','Save and see calendar','Salvar e ver calendário')}</button><div id="vErr" class="bad"></div>
  ${g.isNew ? '' : `<button class="v-btn del" id="vDel">${T('Borrar grupo','Delete group','Apagar grupo')}</button>`}`);
  const sh = $('vSh'); if (open) sh.scrollTop = top;
  sh.querySelectorAll('[data-k]').forEach(i => i.onchange = () => { const k = i.dataset.k; g[k] = ['n','kg','gmd'].includes(k) ? num(i.value) : i.value; if (k === 'kg') g.kgDate = today(); });
  sh.querySelectorAll('[data-farm]').forEach(b => b.onclick = () => { g.farm = b.dataset.farm; drawG(); });
  sh.querySelectorAll('[data-type]').forEach(b => b.onclick = () => { const t = b.dataset.type, dates = g.plan; g.type = t; g.plan = planFor(t, null); Object.keys(g.plan).forEach(k => { if (dates[k]) ['last','b','next'].forEach(q => { if (dates[k][q] != null) g.plan[k][q] = dates[k][q]; }); }); drawG(); });
  sh.querySelectorAll('[data-on]').forEach(i => i.onchange = () => { g.plan[i.dataset.on].on = i.checked; drawG(); });
  sh.querySelectorAll('[data-every]').forEach(i => i.onchange = () => { const c = g.plan[i.dataset.every]; c.every = +i.value; delete c.next; drawG(); });
  sh.querySelectorAll('[data-last]').forEach(i => i.onchange = () => { const c = g.plan[i.dataset.last]; c.last = i.value; c.b = 0; delete c.next; });
  $('vAllB').onclick = () => { const d = $('vAll').value; if (!d || d > today()) return; Object.values(g.plan).forEach(c => { if (c.on) { c.last = d; c.b = 0; delete c.next; } }); drawG(); };
  $('vSave').onclick = () => { if (!(g.n > 0)) { $('vErr').textContent = T('Falta cuántos animales son.','How many animals? is missing.','Falta quantos animais são.'); return; }
    const bad = Object.values(g.plan).some(c => c.on && c.last && c.last > today()); if (bad) { $('vErr').textContent = T('La última vez no puede ser una fecha futura.','The last time cannot be a future date.','A última vez não pode ser uma data futura.'); return; }
    g.n = Math.round(g.n); if (!g.name.trim()) g.name = X(TYPES[g.type]) + ' · ' + g.farm; const isNew = g.isNew; delete g.isNew; if (isNew) S.groups.push(g); else S.groups[S.groups.findIndex(x => x.id === g.id)] = g; save(); close(); tab = 'cal'; render(); window.scrollTo(0, 0); };
  if ($('vDel')) $('vDel').onclick = () => { if (!confirm(T('¿Borrar este grupo?','Delete this group?','Apagar este grupo?'))) return; S.groups = S.groups.filter(x => x.id !== g.id); save(); close(); render(); };
}
// ---- editar producto ----
function editP(id){ const isNew = id === 'new', cus = isNew || S.custom.some(c => c.id === id), p = isNew ? {id:'c' + uid(), ic:'💊', k:'g', n:'', every:3, on:[], src:[]} : P(id);
  sheet(`<h2>${isNew ? T('Mi producto','My product','Meu produto') : p.ic + ' ' + esc(X(p.n))}</h2>
  ${cus ? `<label class="v-l">${T('Nombre','Name','Nome')}</label><input id="pN" value="${esc(X(p.n))}"><label class="v-l">${T('Grupo','Kind','Tipo')}</label><select id="pK">${[['v', T('Vacuna','Vaccine','Vacina')], ['p', T('Parásitos','Parasites','Parasitas')], ['g', T('Crecimiento','Growth','Crescimento')]].map(k => `<option value="${k[0]}" ${p.k === k[0] ? 'selected' : ''}>${k[1]}</option>`).join('')}</select>` : ''}
  <div class="v-2"><div><label class="v-l">${T('Cada (meses, 0 = una vez)','Every (months, 0 = once)','A cada (meses, 0 = uma vez)')}</label><input inputmode="numeric" id="pE" value="${p.every}"></div>
  <div><label class="v-l">${T('Días antes de matar','Days before slaughter','Dias antes do abate')}</label><input inputmode="numeric" id="pM" value="${p.meat ?? ''}"></div>
  ${p.unit || p.count ? '' : `<div><label class="v-l">${T('1 mL por cada … kg','1 mL per … kg','1 mL para cada … kg')}</label><input inputmode="decimal" id="pP" value="${p.per ?? ''}"></div><div><label class="v-l">${T('o mL fijos por animal','or fixed mL per animal','ou mL fixos por animal')}</label><input inputmode="decimal" id="pL" value="${p.ml ?? ''}"></div>`}
  ${p.count ? '' : `<div><label class="v-l">${p.unit ? T('Precio por implante (US$)','Price per implant (US$)','Preço por implante (US$)') : T('Precio por mL (US$)','Price per mL (US$)','Preço por mL (US$)')}</label><input inputmode="decimal" id="pR" value="${p.price ?? ''}"></div>`}</div>
  <div class="v-warn">${T('Copia la dosis y los días de retiro de la etiqueta del frasco que compraste. Cambiar los meses aquí vale para grupos nuevos; en un grupo que ya existe se cambia en el grupo.','Copy the dose and withdrawal days from the label of the bottle you bought. Changing months here applies to new groups; for an existing group, change it in the group.','Copie a dose e os dias de carência do rótulo do frasco que comprou. Mudar os meses aqui vale para grupos novos; num grupo existente, mude no grupo.')}</div>
  <button class="v-btn" id="pS">${T('Guardar','Save','Salvar')}</button>${!isNew && (cus || S.prod[id]) ? `<button class="v-btn del" id="pD">${cus ? T('Borrar producto','Delete product','Apagar produto') : T('Volver a lo original','Reset to original','Voltar ao original')}</button>` : ''}`);
  $('pS').onclick = () => { const o = {meat:num($('pM').value)}; const ev = Math.max(0, Math.round(num($('pE').value) ?? 0)); if (cus || ev !== p.every || (S.prod[id] && S.prod[id].every != null)) o.every = ev; if ($('pP')) { o.per = num($('pP').value) || null; o.ml = num($('pL').value) || null; } if ($('pR')) o.price = num($('pR').value);
    if (cus) { const n = $('pN').value.trim(); if (!n) return; Object.assign(p, o, {n, k:$('pK').value}); const i = S.custom.findIndex(c => c.id === p.id); if (i < 0) S.custom.push(p); else S.custom[i] = p; } else S.prod[id] = o; save(); close(); render(); };
  if ($('pD')) $('pD').onclick = () => { if (cus) { S.custom = S.custom.filter(c => c.id !== id); S.groups.forEach(g => delete g.plan[id]); } else delete S.prod[id]; save(); close(); render(); };
}
// ---- .ics para el calendario del teléfono ----
async function ics(){ const lim = addM(today(), 12), E = EV.filter(e => e.date <= lim), q = s => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
  const fold = l => { const o = []; let c = '', b = 0; for (const ch of l) { const n = new TextEncoder().encode(ch).length; if (b + n > 73) { o.push(c); c = ' '; b = 1; } c += ch; b += n; } o.push(c); return o.join('\r\n'); };
  const st = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), L = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//R8//Sanidad//ES','CALSCALE:GREGORIAN'];
  E.forEach(e => { const t = '🐂 ' + T('Trabajar el ganado','Work the cattle','Trabalhar o gado') + ' · ' + e.farm; L.push('BEGIN:VEVENT', 'UID:vac-' + e.date + '-' + encodeURIComponent(e.farm) + '@r8', 'DTSTAMP:' + st, 'DTSTART;VALUE=DATE:' + e.date.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + addD(e.date, 1).replace(/-/g, ''), 'SUMMARY:' + q(t), 'DESCRIPTION:' + q(listTxt(e)), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + q(t), 'TRIGGER:-P3D', 'END:VALARM', 'END:VEVENT'); });
  L.push('END:VCALENDAR'); const file = new File([L.map(fold).join('\r\n') + '\r\n'], 'sanidad.ics', {type:'text/calendar'});
  try { if (navigator.canShare && navigator.canShare({files:[file]})) return await navigator.share({files:[file]}); } catch(x) { if (x.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
$('vSheet').onclick = e => { if (e.target === $('vSheet') && !draft) close(); };
window.vacRender = render;
if (document.body.classList.contains('vac')) render();
})();
