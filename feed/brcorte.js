/* BRC — port of R's "Creador de Mineral Max v2.4" workbook (BR-CORTE 2023, Benedeti et al. 2023).
   Sheets: Calculadora + Cálculos → req(); Mineral → mix(); Concentrado → plan(); plus a least-cost optimizer.
   Every formula mirrors a cell of the workbook (cell refs in comments). Pure functions, no DOM. */
/*BRC-START*/
(function(root){
const num = v => (typeof v === 'number' && isFinite(v)) ? v : null;   // Excel ISNUMBER after IFERROR
const N = v => (typeof v === 'number' && isFinite(v)) ? v : 0;          // Excel N()
const pw = Math.pow;

// ---------- Calculadora + Cálculos ----------
const CATS = ['Crescimento e Terminação', 'Vaca em lactação', 'Bezerro ao pé da vaca'];
const DEFAULT_IN = {cat:'Crescimento e Terminação', grupo:'Zebuíno', sexo:'Fêmea', pci:200, pcf:300, gmd:0.75,
  ordem:'Multípara', pcVaca:500, semana:10, gmdVaca:0.1, pcBez:200, gmdBez:0.2, leiteMae:7,
  sist:'Pasto', tmax:34, ur:80, abate:'Experimental'};

function growth(i){
  const raca = i.grupo === 'Zebuíno' ? 'Zebuíno' : 'Cruzado';                       // D16
  const apt = i.grupo === 'Cruzado de Leite' ? 'Leite' : 'Corte';                    // D17
  const sexo = i.sexo, sist = i.sist, PCi = i.pci, PCf = i.pcf, GMD = i.gmd, T = i.tmax, UR = i.ur;
  const cl = raca === 'Cruzado' && apt === 'Leite';
  const PCm = (PCi + PCf) / 2;                                                       // D27
  const PCJi = cl ? 0.9247*pw(PCi,1.0085) : 0.8915*pw(PCi,1.0151);                   // D28
  const PCJf = cl ? 0.9247*pw(PCf,1.0085) : 0.8915*pw(PCf,1.0151);                   // D29
  const PCJ = cl ? 0.9247*pw(PCm,1.0085) : 0.8915*pw(PCm,1.0151);                    // D30
  const PCVZz = sexo === 'Macho não castrado' ? 0.8126*pw(PCJ,1.0134) : sexo === 'Macho castrado' ? 0.6241*pw(PCJ,1.0608) : 0.611*pw(PCJ,1.0667);
  const PCVZc = sexo === 'Macho não castrado' ? 0.7248*pw(PCJ,1.0314) : sexo === 'Macho castrado' ? 0.6586*pw(PCJ,1.0499) : 0.6314*pw(PCJ,1.0602);
  const PCVZ = sist === 'Confinamento' ? (raca === 'Zebuíno' ? PCVZz : PCVZc) : 0.8507*pw(PCJ,1.0002); // D33
  const GPCVZ = 0.963*pw(GMD,1.0151);                                                // D34
  const mat = raca === 'Zebuíno' ? (sexo === 'Macho não castrado' ? 517 : sexo === 'Macho castrado' ? 433 : 402)
    : apt === 'Corte' ? (sexo === 'Macho não castrado' ? 560 : sexo === 'Macho castrado' ? 482 : 417)
    : (sexo === 'Macho não castrado' ? 616 : sexo === 'Macho castrado' ? 532 : 493); // D35
  const PCVZeq = PCVZ/mat*517;                                                       // D36
  const CMS = raca === 'Zebuíno' ? -2.1948+0.08338*pw(PCm,0.75)+3.9328*GMD-0.903*GMD*GMD
    : apt === 'Corte' ? -0.6273+0.06453*pw(PCm,0.75)+3.871*GMD-0.614*GMD*GMD
    : -2.8836+0.08435*pw(PCm,0.75)+4.5145*GMD-0.9631*GMD*GMD;                         // D38
  const agua = 9.449+0.19*pw(PCm,0.75)+0.271*T-0.259*UR+0.489*CMS;                   // D39
  const ELm = 0.075*pw(PCVZ,0.75);                                                   // D41
  const ELg = sist === 'Pasto' ? 0.052*pw(PCVZeq,0.75)*pw(GPCVZ,1.062) : 0.061*pw(PCVZeq,0.75)*pw(GPCVZ,1.035); // D42
  const kg = 0.327/(0.539+1.14*pw(ELg/GPCVZ,-1.137));                                // D44
  const km = sist === 'Pasto' ? (0.513+0.173*kg+0.1*GPCVZ)*0.92
    : raca === 'Cruzado' ? (apt === 'Corte' ? 0.513+0.173*kg+0.073*GPCVZ : 0.513+0.173*kg+0.01*GPCVZ) : 0.513+0.173*kg+0.1*GPCVZ; // D45
  const EMm = ELm/km, EMg = ELg/kg, EM = EMm+EMg;                                    // D46-48
  const ED = ((EM/CMS)+0.3032)/0.9455*CMS, NDT = ED/4.4;                             // D49-50
  const PMm = (sist === 'Pasto' ? 3.9 : 3.6)*pw(PCJ,0.75);                           // D52
  const PLg = 176.01*GPCVZ-0.381*pw(PCVZeq,0.75)*pw(GPCVZ,1.035);                    // D53
  const k = PCJ <= 340 ? 84.665-0.1179*PCVZeq : 47.4;                                // D54
  const PMg = PLg/k*100, PM = PMm+PMg;                                               // D55-56
  const PBmic = (-53.07+90.79*NDT-3.13*NDT*NDT+304.89*1.25*PM/1000)/(1-304.89*0.2/1000); // D57
  const PDR = PBmic, PNDR = (PM-0.64*PBmic)/0.8, PB = PDR+PNDR, EfMic = PBmic/NDT;   // D58-61
  const efAb = i.abate === 'Comercial' ? -10.98 : 0;                                 // D63
  const efSx = sexo === 'Macho não castrado' ? 0.008169 : sexo === 'Macho castrado' ? 0 : -0.00612;
  const efRc = raca === 'Cruzado' ? (apt === 'Leite' ? -0.03301 : -0.01595) : 0;
  const carcI = -11+efAb+(0.609+efSx+efRc)*PCJi, carcF = -11+efAb+(0.609+efSx+efRc)*PCJf; // D66-67
  const dias = (PCf-PCi)/GMD, gCarc = (carcF-carcI)/dias, rend = carcF/PCf*100;     // D68-70
  const cz = raca === 'Cruzado';
  const m = {
    ca:(11.7*PCm/1000+(cz ? (PCVZ<453 ? GPCVZ*66*pw(PCVZ,-0.32) : 0) : (PCVZ<462 ? GPCVZ*147*pw(PCVZ,-0.5) : 0)))/0.568,
    p:(13.5*PCm/1000+(cz ? (PCVZ<479 ? GPCVZ*25.4*pw(PCVZ,-0.25) : 0) : (PCVZ<445 ? GPCVZ*38.6*pw(PCVZ,-0.36) : 0)))/0.678,
    mg:(5.9*PCm/1000+(cz ? GPCVZ*1.0597*pw(PCVZ,-0.2386) : GPCVZ*0.3466*pw(PCVZ,0.0113)))/0.355,
    na:(6.3*PCm/1000+(cz ? GPCVZ*1.977*pw(PCVZ,-0.058) : GPCVZ*5.594*pw(PCVZ,-0.2998)))/0.371,
    k:(23.5*PCm/1000+(cz ? GPCVZ*0.3418*pw(PCVZ,0.32) : GPCVZ*0.9463*pw(PCVZ,0.1216)))/0.484,
    s:(10.4*PCm/1000+GPCVZ*(0.03*pw(PCVZ,0.89)))/0.773,
    cu:(95.6*PCm/1000+GPCVZ*(1.25*pw(PCVZ,0.33)))/0.735,
    co:(13.5*PCm/1000+GPCVZ*(0.045*pw(PCVZ,-0.023)))/0.868,
    cr:(22.9*PCm/1000+GPCVZ*(0.23*pw(PCVZ,0.61)))/0.784,
    fe:(2942*PCm/1000+GPCVZ*(10.4*pw(PCVZ,0.24)))/0.734,
    mn:(184.9*PCm/1000+GPCVZ*(0.07*pw(PCVZ,0.8)))/0.439,
    mo:(3.27*PCm/1000+GPCVZ*(0.0035*pw(PCVZ,0.41)))/0.497,
    se:(3.72*PCm/1000+GPCVZ*(1.07*pw(PCVZ,-0.07)))/0.487,
    zn:(334.4*PCm/1000+GPCVZ*(1.16*pw(PCVZ,0.86)))/0.668};                        // D72-85
  const aa = {arg:30.8*pw(PCVZ,-0.1631)*GPCVZ/0.56, his:3.69*pw(PCVZ,0.0556)*GPCVZ/0.62, ile:9.56*pw(PCVZ,-0.0631)*GPCVZ/0.3,
    leu:21.5*pw(PCVZ,-0.0997)*GPCVZ/0.3, lys:15.9*pw(PCVZ,-0.0464)*GPCVZ/0.37, met:5.43*pw(PCVZ,-0.0803)*GPCVZ/0.58,
    phe:8.98*pw(PCVZ,-0.063)*GPCVZ/0.31, thr:9.54*pw(PCVZ,-0.0651)*GPCVZ/0.34, trp:1.57*pw(PCVZ,-0.0302)*GPCVZ/0.39,
    val:9.61*pw(PCVZ,-0.0249)*GPCVZ/0.4, ala:34.2*pw(PCVZ,-0.1885)*GPCVZ/0.35, asp:23.4*pw(PCVZ,-0.1249)*GPCVZ/0.26,
    cys:1.64*pw(PCVZ,0.0111)*GPCVZ/0.18, glu:37.7*pw(PCVZ,-0.0942)*GPCVZ/0.67, gly:82.7*pw(PCVZ,-0.2709)*GPCVZ/0.63,
    pro:47.7*pw(PCVZ,-0.245)*GPCVZ/0.43, ser:16*pw(PCVZ,-0.1509)*GPCVZ/0.31, tyr:6.53*pw(PCVZ,-0.0526)*GPCVZ/0.26}; // D87-104
  return {pc:PCm, cms:CMS, agua, elm:ELm, elg:ELg, emm:EMm, emg:EMg, em:EM, ed:ED, ndt:NDT, pmm:PMm, plg:PLg, pmg:PMg, pm:PM,
    pbmic:PBmic, efmic:EfMic, pdr:PDR, pndr:PNDR, pb:PB, ...m, aa, carcI, carcF, gCarc, dias, rend, pcvz:PCVZ, pcj:PCJ, gpcvz:GPCVZ};
}
function cowMilk(ordem, sem){ return ordem === 'Primípara' ? 6.431-0.072*sem-6.431*Math.exp(-2.188*sem) : 7.996-0.101*sem-7.996*Math.exp(-1.447*sem); } // D117
function cow(i){
  const PC = i.pcVaca, Sem = i.semana, GMD = i.gmdVaca;
  const PCJ = 0.8915*pw(PC,1.0151), PCVZ = 0.8507*pw(PCJ,1.0002), GPCVZ = 0.963*pw(GMD,1.0151); // D114-116
  const PL = cowMilk(i.ordem, Sem);
  const CMSg = 6.535-7.558*Math.exp(-0.578*Sem)+0.323*Sem+1.66*PL, CMS = CMSg*PC/1000; // D119-120
  const ELm = 97.8*pw(PCVZ,0.75)/1000, ELg = GPCVZ*1.0076*pw(PCVZ,0.2389), ELlac = 0.82*PL;
  const EMm = 135*pw(PCVZ,0.75)/1000, EMg = ELg/0.44, EMlac = ELlac/0.72, EM = EMm+EMg+EMlac;
  const ED = ((EM/CMS)+0.3032)/0.9455*CMS, NDT = ED/4.4;
  const PMm = 3.9*pw(PCJ,0.75), PLg = GPCVZ*376.4*pw(PCVZ,-0.1839), PMg = PLg/0.474, PMlac = 50.5*PL, PM = PMm+PMg+PMlac;
  const PBmic = (-53.07+90.79*NDT-3.13*NDT*NDT+304.89*1.25*PM/1000)/(1-304.89*0.2/1000);
  const PDR = PBmic, PNDR = (PM-0.64*PBmic)/0.8, PB = PDR+PNDR;
  const m = {ca:(11.7*PC/1000+(PCVZ<462 ? GPCVZ*147*pw(PCVZ,-0.5) : 0)+1.1*PL)/0.568,
    p:(13.5*PC/1000+GPCVZ*54.4*pw(PCVZ,-0.4484)+0.77*PL)/0.678, mg:(5.9*PC/1000+GPCVZ*1.4*pw(PCVZ,-0.3227)+0.07*PL)/0.355,
    na:(6.3*PC/1000+GPCVZ*1.4*pw(PCVZ,-0.0575)+0.2*PL)/0.371, k:(23.5*PC/1000+GPCVZ*3.1*pw(PCVZ,-0.2142)+0.7*PL)/0.484,
    s:(10.4*PC/1000+GPCVZ*0.03*pw(PCVZ,0.89)+0.3*PL)/0.773, cu:(95.6*PC/1000+GPCVZ*1.25*pw(PCVZ,0.33)+1.99*PL)/0.735,
    co:(13.5*PC/1000+GPCVZ*0.045*pw(PCVZ,-0.023)+0.23*PL)/0.868, cr:(22.9*PC/1000+GPCVZ*0.23*pw(PCVZ,0.61)+3.2*PL)/0.784,
    fe:(2942*PC/1000+GPCVZ*10.4*pw(PCVZ,0.24)+29.9*PL)/0.734, mn:(184.9*PC/1000+GPCVZ*0.07*pw(PCVZ,0.8)+1.41*PL)/0.439,
    mo:(3.27*PC/1000+GPCVZ*0.0035*pw(PCVZ,0.41))/0.5, se:(3.72*PC/1000+GPCVZ*1.07*pw(PCVZ,-0.07))/0.49,
    zn:(334.4*PC/1000+GPCVZ*1.16*pw(PCVZ,0.86)+35.4*PL)/0.668};                     // D143-156
  return {pc:PC, cms:CMS, leite:PL, elm:ELm, elg:ELg, ellac:ELlac, emm:EMm, emg:EMg, emlac:EMlac, em:EM, ed:ED, ndt:NDT,
    pmm:PMm, plg:PLg, pmg:PMg, pmlac:PMlac, pm:PM, pbmic:PBmic, efmic:PBmic/NDT, pdr:PDR, pndr:PNDR, pb:PB, ...m, pcvz:PCVZ};
}
function calf(i){
  const PC = i.pcBez, GMD = i.gmdBez, PLm = i.leiteMae;
  const PCVZ = 0.962*PC, GPCVZ = 0.958*GMD, CMSleite = PLm*0.139;
  const CMSsol = 0.353-0.532*CMSleite+0.01065*PC+0.3497*GMD, CMS = CMSleite+CMSsol;
  const ELm = 70.3*pw(PCVZ,0.75)/1000, ELg = 0.0932*pw(PCVZ,0.75)*pw(GPCVZ,0.9157), EMm = 118.6*pw(PCVZ,0.75)/1000;
  const kg = (CMSleite*0.69+CMSsol*0.57)/CMS, EMg = ELg/kg, EM = EMm+EMg, ED = EM/0.96, NDT = ED/4.4;
  const NDTleite = PLm*0.18, NDTsol = NDT-NDTleite;
  const PMm = 3.9*pw(PC,0.75), PLg = 0.1397*pw(PCVZ,0.0351)*GPCVZ*1000, k = 84.665-0.1179*PCVZ, PMg = PLg/k*100, PM = PMm+PMg;
  const PBleite = PLm*0.0356;
  const PBmic = PC < 150 ? 120*(NDT-NDTleite) : (-53.07+90.79*NDTsol-3.13*NDTsol*NDTsol+304.89*1.25*PM/1000-304.89*PBleite)/(1-304.89*0.2/1000);
  const PDR = PBmic, PNDR = (PM-0.64*PBmic)/0.8, PB = PDR+PNDR, EfMic = NDTsol ? PBmic/NDTsol : 0;
  const m = {ca:(11.7*PC/1000+GPCVZ*54.8*pw(PCVZ,-0.3981))/0.568, p:(13.5*PC/1000+GPCVZ*8.6*pw(PCVZ,-0.0371))/0.678,
    mg:(5.9*PC/1000+GPCVZ*0.3466*pw(PC,-0.0173))/0.355, na:(6.3*PC/1000+GPCVZ*1.2*pw(PC,-0.0209))/0.371,
    k:(23.5*PC/1000+GPCVZ*1.5*pw(PCVZ,-0.0636))/0.484, s:(10.4*PC/1000+GPCVZ*0.03*pw(PCVZ,0.89))/0.77,
    cu:(95.6*PC/1000+GPCVZ*1.25*pw(PCVZ,0.33))/0.74, co:(13.5*PC/1000+GPCVZ*0.045*pw(PCVZ,-0.023))/0.87,
    cr:(22.9*PC/1000+GPCVZ*0.23*pw(PCVZ,0.61))/0.78, fe:(2942*PC/1000+GPCVZ*10.4*pw(PCVZ,0.24))/0.73,
    mn:(184.9*PC/1000+GPCVZ*0.07*pw(PCVZ,0.8))/0.44, mo:(3.27*PC/1000+GPCVZ*0.0035*pw(PCVZ,0.41))/0.5,
    se:(3.72*PC/1000+GPCVZ*1.07*pw(PCVZ,-0.07))/0.49, zn:(334.4*PC/1000+GPCVZ*1.16*pw(PCVZ,0.86))/0.67}; // D194-207
  return {pc:PC, cms:CMS, cmsLeite:CMSleite, cmsSol:CMSsol, elm:ELm, elg:ELg, emm:EMm, emg:EMg, em:EM, ed:ED, ndt:NDT, ndtSol:NDTsol,
    pmm:PMm, plg:PLg, pmg:PMg, pm:PM, pbmic:PBmic, efmic:EfMic, pdr:PDR, pndr:PNDR, pb:PB, ...m};
}
const isN = v => typeof v === 'number' && isFinite(v);
function validate(i){                                                                // D211-215
  const c = CATS.indexOf(i.cat) + 1;
  if (!c) return 'Escoge la categoría (paso 1)';
  if (c === 1) { if (![i.pci,i.pcf,i.gmd].every(isN)) return 'Llena pesos y GMD (paso 3)'; if (i.pcf <= i.pci) return 'El peso final debe ser mayor que el inicial (paso 3)';
    if (i.gmd <= 0) return 'El GMD debe ser mayor que cero (paso 3)'; if (i.ur < 0 || i.ur > 100) return 'La humedad debe estar entre 0 y 100% (paso 4)'; return ''; }
  if (c === 2) { if (![i.pcVaca,i.semana,i.gmdVaca].every(isN)) return 'Llena peso, semana y GMD de la vaca (paso 3)'; if (i.pcVaca <= 0) return 'El peso de la vaca debe ser mayor que cero (paso 3)';
    if (i.semana < 1) return 'La semana de lactancia debe ser ≥ 1 (paso 3)'; if (i.gmdVaca < 0) return 'El GMD de la vaca no puede ser negativo (paso 3)'; return ''; }
  if (![i.pcBez,i.gmdBez,i.leiteMae].every(isN)) return 'Llena peso, GMD y leche de la madre (paso 3)'; if (i.pcBez <= 0) return 'El peso del ternero debe ser mayor que cero (paso 3)';
  if (i.gmdBez < 0) return 'El GMD del ternero no puede ser negativo (paso 3)'; if (i.leiteMae < 0) return 'La leche de la madre no puede ser negativa (paso 3)'; return '';
}
const OUT_KEYS = ['pc','cms','agua','leite','cmsLeite','cmsSol','elm','elg','ellac','emm','emg','emlac','em','ed','ndt','ndtSol','pmm','plg','pmg','pmlac','pm','pbmic','efmic','pdr','pndr','pb',
  'ca','p','mg','na','k','s','cu','co','cr','fe','mn','mo','se','zn','carcI','carcF','gCarc','dias','rend'];
const AA_KEYS = ['arg','his','ile','leu','lys','met','phe','thr','trp','val','ala','asp','cys','glu','gly','pro','ser','tyr'];
function req(inp){
  const i = Object.assign({}, DEFAULT_IN, inp), err = validate(i), c = CATS.indexOf(i.cat) + 1;
  const safe = f => { try { return f(i); } catch(e) { return {}; } };
  const G = safe(growth), V = safe(cow), B = safe(calf), S = [G, V, B][c - 1] || {};
  const out = {};
  OUT_KEYS.forEach(k => out[k] = err ? null : num(S[k]));                            // F219-281 (IFERROR → "")
  out.aa = {}; AA_KEYS.forEach(k => out.aa[k] = err || c !== 1 ? null : num(G.aa && G.aa[k]));
  return {ok:!err, err, cat:c, inp:i, out, cowMilkEst:num(V.leite), cowPcvz:num(V.pcvz)};
}

// ---------- Mineral sheet ----------
const MIN = [['ca','Ca','g',1000],['p','P','g',1000],['mg','Mg','g',1000],['na','Na','g',1000],['k','K','g',1000],['s','S','g',1000],
  ['co','Co','mg',1],['cu','Cu','mg',1],['fe','Fe','mg',1],['mn','Mn','mg',1],['se','Se','mg',1],['zn','Zn','mg',1],['i','I','mg',1]];
function foodIndex(foods){ const m = {}; foods.forEach(f => { if (!(f.n in m)) m[f.n] = f; }); return m; }
function tipo(name, f){                                                              // J12
  const l = String(name).toLowerCase();
  if (l.slice(0,5) === 'ureia' || l.slice(0,5) === 'uréia') return 'Ureia';
  if (!f) return 'Outro';
  if (f.cat === 'Mineral') return 'Mineral';
  if (N(f.pb) >= 0.2) return 'Proteico'; if (N(f.ndt) >= 0.5) return 'Energético'; return 'Outro';
}
function mix(R, M, foods){
  const F = foodIndex(foods), rows = (M.rows || []).filter(r => r && r.n);
  const pcRef = R.out.pc, cms = R.out.cms;
  const L = rows.map(r => {
    const f = F[r.n], kg = N(r.kg), ms = f ? N(f.ms) : 0, pb = f ? N(f.pb) : 0, ndt = f ? N(f.ndt) : 0;
    const o = {n:r.n, kg, price:isN(r.price) ? r.price : null, ms, pb, ndt, found:!!f, H:kg*ms*pb, I:kg*ndt*ms, tipo:tipo(r.n, f),
      custo:isN(r.price) ? r.price*kg : null, Nms:kg*ms, origem:r.origem || '', min:{}};
    MIN.forEach(([k,, , mult]) => o.min[k] = kg*ms*(f ? N(f[k]) : 0)*mult);          // O12:AA12
    return o; });
  const G24 = L.reduce((s,r) => s + r.kg, 0), H24 = L.reduce((s,r) => s + r.H, 0), I24 = L.reduce((s,r) => s + r.I, 0);
  const anyPrice = L.some(r => r.price != null), K24 = anyPrice ? L.reduce((s,r) => s + N(r.custo), 0) : null;
  L.forEach(r => r.pcCusto = r.custo != null && K24 ? r.custo/K24 : null);
  const conc = {}; MIN.forEach(([k]) => conc[k] = G24 ? L.reduce((s,r) => s + r.min[k], 0)/G24 : 0);   // O24:AA24 (per kg as fed)
  const pbPct = G24 ? H24/G24*100 : null, ndtPct = G24 ? I24/G24*100 : null, custoKg = K24 != null && G24 ? K24/G24 : null; // H26 I26 K26
  const pctPV = N(M.pctPV);
  const F38 = isN(pcRef) ? pcRef*pctPV/100*1000 : null;                              // g mix/animal/day
  // pasture (B44:AE48)
  const past = (M.pasture || []).filter(p => p && p.n);
  const sumPct = past.reduce((s,p) => s + N(p.pct), 0);
  const P = past.map(p => { const f = F[p.n], w = sumPct ? N(p.pct)/sumPct : 0;
    let st = !f ? '⚠ no está en la base' : (N(f.ca) > 0 && N(f.p) > 0 && N(f.zn) > 0) ? '✓ completos' : (N(f.ca) > 0 && N(f.p) > 0) ? 'parcial (sin micro)' : '⚠ sin Ca/P en la base';
    return {n:p.n, pct:N(p.pct), w, f, ms:f ? N(f.ms) : 0, pb:f ? N(f.pb) : 0, ndt:f ? N(f.ndt) : 0, st}; });
  const pastMS = sumPct ? P.reduce((s,p) => s + p.w*p.ms, 0) : null, pastPB = sumPct ? P.reduce((s,p) => s + p.w*p.pb, 0) : null, pastNDT = sumPct ? P.reduce((s,p) => s + p.w*p.ndt, 0) : null;
  const pastNote = !sumPct ? '⚠ escoge al menos un pasto' : Math.abs(sumPct - 100) > 0.5 ? `⚠ las participaciones suman ${Math.round(sumPct)}% — el promedio se recalculó a 100%` : '✓ participaciones suman 100%';
  const N53 = F38 == null || !G24 ? 0 : F38/1000*L.reduce((s,r) => s + r.Nms, 0)/G24;  // kg DM of mix/day
  const G53 = isN(cms) ? Math.max(0, cms - N53) : 0;                                 // kg DM pasture/day
  const pastMin = {}; MIN.forEach(([k,, , mult]) => pastMin[k] = P.reduce((s,p) => s + p.w*(p.f ? N(p.f[k]) : 0)*mult, 0)*G53); // O53:AA53
  const AC53 = P.reduce((s,p) => s + p.w*p.pb, 0)*G53, AD53 = P.reduce((s,p) => s + p.w*p.ndt, 0)*G53;
  const pastFresh = isN(cms) && cms - N53 > 0 && pastMS > 0 ? G53/pastMS : null;
  // goal (H25/I25)
  const total = M.mode === 'total', PBg = R.out.pb, NDTk = R.out.ndt;
  const metaPB = !isN(PBg) ? null : total ? (PBg/1000)/cms*100 : !F38 ? null : Math.max(0, ((PBg/1000) - AC53)/(F38/1000)*100);
  const metaNDT = !isN(NDTk) ? null : total ? NDTk/cms*100 : !F38 ? null : Math.max(0, (NDTk - AD53)/(F38/1000)*100);
  // rules (rows 31-35)
  const sumT = t => L.filter(r => r.tipo === t).reduce((s,r) => s + r.kg, 0);
  const g31 = sumT('Proteico') === 0 ? null : sumT('Energético')/sumT('Proteico');
  const r1 = g31 == null ? {ok:false, st:'⚠ sin ingrediente proteico', act:'agrega proteico (harina de soya / urea / torta de algodón)'}
    : g31 >= 1.8 && g31 <= 2 ? {ok:true, st:'✓ dentro', act:'— dentro —'} : g31 < 1.8 ? {ok:false, st:'⚠ poco energético', act:'agrega energético (maíz / yuca / melaza)'}
    : {ok:false, st:'⚠ muy energético', act:'reduce energético o aumenta proteico (harina de soya / urea)'};
  const goalRule = (val, meta, cap, low, high) => meta == null ? {ok:false, st:'—', act:'— sin exigencia —'} : meta <= 0 ? {ok:true, st:'✓ el pasto ya cubre', act:'el pasto ya cubre'}
    : meta > cap ? {ok:false, st:'⚠ meta inalcanzable — sube el consumo (% PV) o mejora el pasto', act: val < meta ? low : high}
    : Math.abs(val/meta - 1) <= 0.1 ? {ok:true, st:'✓ en la meta', act:'— dentro —'} : val < meta ? {ok:false, st:'⚠ debajo de la meta', act:low} : {ok:false, st:'⚠ encima de la meta', act:high};
  const r2 = goalRule(pbPct, metaPB, 100, 'aumenta proteicos o sube el % PV de la mezcla', 'reduce proteicos o baja el % PV de la mezcla');
  const r3 = goalRule(ndtPct, metaNDT, 90, 'agrega energético (maíz / yuca) o sube el % PV', 'reduce energético o baja el % PV');
  const g34 = H24 ? I24/H24 : null;
  const r4 = g34 == null ? {ok:false, st:'—', act:'— sin base —'} : g34 >= 1.8 ? {ok:true, st:'✓ ok', act:'— dentro —'} : {ok:false, st:'⚠ poca energía para la proteína', act:'agrega energético (maíz / yuca) o reduce proteico'};
  const g35 = G24 ? sumT('Ureia')/G24*100 : null;
  const r5 = g35 == null ? {ok:false, st:'—', act:'— sin urea —'} : g35 <= 5 ? {ok:true, st:'✓ dentro del límite', act:'— dentro del límite —'} : {ok:false, st:'⚠ ENCIMA del límite — riesgo de intoxicación', act:'reduce urea (máx 5 kg/100 kg) · más que eso = riesgo de intoxicación'};
  const rules = [
    {id:1, txt:'Volumen energético ÷ volumen proteico (kg) — de 1,8 a 2,0 sostiene el consumo', val:g31, ref:'1,8 – 2,0', ...r1},
    {id:2, txt:'PB de la mezcla cerca de la meta BR-CORTE (±10%)', val:pbPct, ref:metaPB, ...r2},
    {id:2, txt:'NDT de la mezcla cerca de la meta BR-CORTE (±10%)', val:ndtPct, ref:metaNDT, ...r3},
    {id:2, txt:'Energético cerca del doble de la proteína (NDT ÷ PB)', val:g34, ref:'mín. 1,8', ...r4},
    {id:3, txt:'Urea — máximo 5 kg cada 100 kg', val:g35, ref:'máx. 5', ...r5}];
  // mineral balance (rows 59-75)
  const bal = MIN.map(([k, sym, unit]) => {
    const D = k === 'i' ? null : num(R.out[k]), E = pastMin[k], Fm = F38 != null ? conc[k]*F38/1000 : 0, Gt = E + Fm;
    const H = D != null ? (D > 0 ? Gt/D : null) : null;
    const st = H == null ? (D != null ? '—' : 'aportado: ' + Gt.toFixed(2)) : H < 0.95 ? `⚠ Falta ${(D-Gt).toFixed(D < 20 ? 2 : 0)} ${unit}` : H > 3 ? 'Más de 3× — revisar' : '✓ Cumple';
    const need = D == null ? null : E >= D ? 0 : conc[k] === 0 ? 'sin fuente' : (D - E)/conc[k]*1000;
    let src = null, best = -1; L.forEach(r => { if (r.min[k] > best) { best = r.min[k]; src = r.n; } });
    return {k, sym, unit, req:D, past:E, mix:Fm, tot:Gt, pct:H, st, need, src:L.length ? src : null, short:st[0] === '⚠'}; });
  const ratio = bal[1].tot ? bal[0].tot/bal[1].tot : null;
  const ratioSt = ratio == null ? '—' : ratio < 1 ? '⚠ debajo de 1:1' : ratio > 7 ? '⚠ encima de 7:1' : '✓ entre 1:1 y 7:1';
  const needs = bal.filter(b => b.k !== 'i' && isN(b.need)).map(b => b.need);
  const N75 = needs.length ? Math.max(...needs, 0) : 0, lim = bal.find(b => b.k !== 'i' && b.need === N75 && N75 > 0);
  const missing = bal.filter(b => isN(b.pct) && b.pct < 0.95).map(b => `${b.sym} (${Math.round(b.pct*100)}%)`);
  const noSrc = bal.some(b => b.need === 'sin fuente');
  // guarantee levels per kg (rows 79-86)
  const gar = {pb:G24 ? H24/G24*1000 : null, ndt:G24 ? I24/G24*1000 : null, ...conc};
  const costDay = F38 != null && custoKg != null ? F38/1000*custoKg : null;
  return {rows:L, G24, H24, I24, K24, pbPct, ndtPct, custoKg, conc, F38, pasture:P, pastMS, pastPB, pastNDT, pastNote, sumPct, N53, G53, pastMin, AC53, AD53, pastFresh,
    metaPB, metaNDT, rules, rulesOk:rules.filter(r => r.ok).length, bal, ratio, ratioSt, N75, limiting:lim ? lim.sym : null, missing, noSrc, gar, costDay, costMonth:costDay != null ? costDay*30.4 : null};
}
// Suggestions per deficient mineral (Excel col M, computed live from the food base): richest sources per kg as fed, with g/day to close the gap.
function suggest(foods, k, gap, mult, n){
  return foods.filter(f => N(f[k]) > 0 && f.cat).map(f => { const per = N(f.ms)*N(f[k])*mult; // g or mg per kg as fed
      return {n:f.n, tag:f.cat === 'Mineral' ? (/^(sulfato|óxido|oxido|cloreto|selenito|iodato|calcário|calcario|carbonato|fosfato bic|fosfato mono|flor de enxofre|farinha de ossos|sal comum)/i.test(f.n) ? 'S' : 'N') : 'B', per, gDay:gap > 0 ? gap/per*1000 : 0}; })
    .sort((a,b) => b.per - a.per).slice(0, n || 30);
}

// ---------- Concentrado sheet ----------
const PERIODS = [['1 semana',7],['1 mes',30],['3 meses',90],['6 meses',180],['8 meses',240]];
function plan(X, P){
  const rows = X.rows, tot = rows.reduce((s,r) => s + r.kg, 0);
  const R = rows.map(r => { const sh = tot ? r.kg/tot : 0; return {n:r.n, kg:r.kg, sh, per100:sh*100, origem:r.origem, price:N(r.price), c100:sh*100*N(r.price)}; });
  const cost100 = R.reduce((s,r) => s + r.c100, 0);
  const tg = P.targets || {Fazenda:20, Comprado:70, Doado:10};
  const orig = Object.keys(tg).map(o => { const v = tot ? R.filter(r => r.origem === o).reduce((s,r) => s + r.kg, 0)/tot : 0, t = tg[o]/100;
    return {o, v, t, st:Math.abs(v - t) <= 0.05 ? '✓ dentro' : v < t ? '⚠ debajo de la meta' : '⚠ encima de la meta'}; });
  const cats = (P.cats || []).map(c => { const g = N(c.pv)*N(c.pct)*1000, kgd = g*N(c.n)/1000; return {...c, g, kgd}; });
  const kgDay = cats.reduce((s,c) => s + c.kgd, 0), heads = cats.reduce((s,c) => s + N(c.n), 0);
  const sack = N(P.sack) || 45;
  const prod = PERIODS.map(([l, d]) => { const kg = kgDay*d; return {l, d, kg, sacks:Math.ceil(kg/sack - 1e-9), cost:kg*cost100/100,
    perIng:R.map(r => ({n:r.n, kg:kg*r.sh, sacks:Math.ceil(kg*r.sh/sack - 1e-9)}))}; });
  return {rows:R, tot, cost100, orig, cats, kgDay, heads, prod, sack};
}

// ---------- least-cost optimizer (2-phase simplex) ----------
function lp(c, A, b, t){
  const m = A.length, n = c.length; A = A.map(r => r.slice()); b = b.slice(); t = t.slice();
  for (let i = 0; i < m; i++) if (b[i] < 0) { A[i] = A[i].map(v => -v); b[i] = -b[i]; t[i] = t[i] === 'le' ? 'ge' : t[i] === 'ge' ? 'le' : 'eq'; }
  let ns = 0, na = 0; t.forEach(x => { if (x !== 'eq') ns++; if (x !== 'le') na++; });
  const NN = n + ns + na, T = [], B = [], art = new Set(); let si = n, ai = n + ns;
  for (let i = 0; i < m; i++) { const r = new Array(NN + 1).fill(0); for (let j = 0; j < n; j++) r[j] = A[i][j]; r[NN] = b[i];
    if (t[i] === 'le') { r[si] = 1; B[i] = si++; } else { if (t[i] === 'ge') r[si++] = -1; r[ai] = 1; art.add(ai); B[i] = ai++; } T.push(r); }
  const piv = (l, e) => { const p = T[l][e]; for (let k = 0; k <= NN; k++) T[l][k] /= p; for (let i = 0; i < m; i++) if (i !== l) { const f = T[i][e]; if (Math.abs(f) > 1e-12) for (let k = 0; k <= NN; k++) T[i][k] -= f*T[l][k]; } B[l] = e; };
  const run = (C, ok) => { for (let it = 0; it < 8000; it++) { let e = -1;
      for (let j = 0; j < NN && e < 0; j++) { if (!ok(j) || B.includes(j)) continue; let r = C[j]; for (let i = 0; i < m; i++) r -= C[B[i]]*T[i][j]; if (r < -1e-9) e = j; }
      if (e < 0) return true; let l = -1, best = Infinity;
      for (let i = 0; i < m; i++) if (T[i][e] > 1e-9) { const q = T[i][NN]/T[i][e]; if (q < best - 1e-10 || (Math.abs(q - best) <= 1e-10 && B[i] < B[l])) { best = q; l = i; } }
      if (l < 0) return false; piv(l, e); } return false; };
  const C1 = new Array(NN).fill(0); art.forEach(j => C1[j] = 1); run(C1, () => true);
  let inf = 0; for (let i = 0; i < m; i++) if (art.has(B[i])) inf += T[i][NN];
  if (inf > 1e-6) return null;
  for (let i = 0; i < m; i++) if (art.has(B[i])) { for (let j = 0; j < NN; j++) if (!art.has(j) && Math.abs(T[i][j]) > 1e-9) { piv(i, j); break; } }
  const C2 = new Array(NN).fill(0); c.forEach((v, j) => C2[j] = v);
  if (!run(C2, j => !art.has(j))) return null;
  const x = new Array(n).fill(0); for (let i = 0; i < m; i++) if (B[i] < n) x[B[i]] = Math.max(0, T[i][NN]); return x;
}
/* opt: {batch, rules:{goal, r1, r4, urea, minerals}, maxPct:{name:%}}
   Minimum cost with R's prices. Hard: batch total, 🔒 locks, max % per ingredient, urea ≤ 5 kg/100 kg (safety).
   Soft (goal programming — met when possible, otherwise the closest feasible mix is returned and the gap reported):
   PB and NDT within ±10% of the BR-CORTE goal, rule 1 (energético ÷ proteico 1.8–2.0), NDT ÷ PB ≥ 1.8, minerals ≥ 95% of need. */
function optimize(R, M, foods, opt){
  opt = opt || {}; const RU = Object.assign({goal:true, r1:true, r4:true, urea:true, minerals:true}, opt.rules || {});
  const F = foodIndex(foods), rows = M.rows.filter(r => r && r.n && F[r.n]);
  if (!rows.length) return {ok:false, msg:'Agrega ingredientes primero.'};
  const Bt = N(opt.batch) || rows.reduce((s,r) => s + N(r.kg), 0) || 100;
  const lockSum = rows.filter(r => r.lock).reduce((s,r) => s + N(r.kg), 0);
  if (lockSum > Bt + 1e-9) return {ok:false, msg:`Los ingredientes con 🔒 suman ${lockSum} kg y la batida es de ${Bt} kg.`};
  const W = {pb:100, ndt:100, r1:20, r4:20, min:8};
  let cur = JSON.parse(JSON.stringify(M)), last = null, soft = [];
  for (let it = 0; it < 5; it++) {
    const X = mix(R, cur, foods), n = rows.length;
    const f = rows.map(r => F[r.n]), ty = rows.map(r => tipo(r.n, F[r.n]));
    const hard = [], sf = [];   // {co, ty, b, tag}
    hard.push({co:rows.map(() => 1), ty:'eq', b:Bt, tag:'total'});
    rows.forEach((r, j) => { const e = rows.map((_, k) => k === j ? 1 : 0);
      if (r.lock) hard.push({co:e, ty:'eq', b:N(r.kg), tag:'lock'}); else if (opt.maxPct && isN(opt.maxPct[r.n])) hard.push({co:e, ty:'le', b:opt.maxPct[r.n]*Bt/100, tag:'max'}); });
    if (RU.urea) { const u = ty.map(x => x === 'Ureia' ? 1 : 0); if (u.some(Boolean)) hard.push({co:u, ty:'le', b:5*Bt/100, tag:'urea'}); }
    const pbC = f.map(x => N(x.ms)*N(x.pb)), ndtC = f.map(x => N(x.ms)*N(x.ndt));
    if (RU.goal && isN(X.metaPB) && X.metaPB > 0) { const g = Math.min(X.metaPB, 100); sf.push({co:pbC, ty:'ge', b:0.9*g*Bt/100, tag:'pb', w:W.pb, lbl:'PB'}); sf.push({co:pbC, ty:'le', b:1.1*g*Bt/100, tag:'pb+', w:W.pb, lbl:'PB (exceso)'}); }
    if (RU.goal && isN(X.metaNDT) && X.metaNDT > 0) { const g = Math.min(X.metaNDT, 90); sf.push({co:ndtC, ty:'ge', b:0.9*g*Bt/100, tag:'ndt', w:W.ndt, lbl:'NDT'}); sf.push({co:ndtC, ty:'le', b:1.1*g*Bt/100, tag:'ndt+', w:W.ndt, lbl:'NDT (exceso)'}); }
    if (RU.r1 && ty.includes('Proteico') && ty.includes('Energético')) { sf.push({co:ty.map(x => x === 'Energético' ? 1 : x === 'Proteico' ? -1.8 : 0), ty:'ge', b:0, tag:'r1', w:W.r1, lbl:'Regla 1 (energético ÷ proteico ≥ 1,8)', scale:Bt});
      sf.push({co:ty.map(x => x === 'Energético' ? 1 : x === 'Proteico' ? -2 : 0), ty:'le', b:0, tag:'r1', w:W.r1, lbl:'Regla 1 (energético ÷ proteico ≤ 2,0)', scale:Bt}); }
    if (RU.r4) sf.push({co:ndtC.map((v, j) => v - 1.8*pbC[j]), ty:'ge', b:0, tag:'r4', w:W.r4, lbl:'NDT ÷ PB ≥ 1,8', scale:Bt});
    if (RU.minerals && X.F38) X.bal.forEach(m => { if (m.k === 'i' || !isN(m.req) || m.past >= m.req) return;
      const mult = MIN.find(q => q[0] === m.k)[3], co = f.map(x => N(x.ms)*N(x[m.k])*mult/Bt*X.F38/1000);
      if (co.some(v => v > 0)) sf.push({co, ty:'ge', b:0.95*(m.req - m.past), tag:'min', w:W.min, lbl:m.sym}); else soft.push({lbl:m.sym, nosrc:true}); });
    // variables: n kg + one slack per soft row
    const S = sf.length, c = rows.map(r => isN(r.price) ? r.price : 0).concat(sf.map(q => q.w*1000/Math.max(Math.abs(q.b), q.scale ? q.scale*0.01 : 1e-6)));
    const A = [], b = [], t = [];
    hard.forEach(h => { A.push(h.co.concat(new Array(S).fill(0))); b.push(h.b); t.push(h.ty); });
    sf.forEach((q, k) => { const sl = new Array(S).fill(0); sl[k] = q.ty === 'ge' ? 1 : -1; A.push(q.co.concat(sl)); b.push(q.b); t.push(q.ty); });
    const x = lp(c, A, b, t);
    if (!x) return {ok:false, msg:'No hay mezcla posible con estos candados y límites.'};
    soft = sf.map((q, k) => ({lbl:q.lbl, tag:q.tag, gap:x[n + k], b:q.b})).filter(q => q.gap > 1e-6 * Math.max(1, Math.abs(q.b)))
      .concat(soft.filter(q => q.nosrc));
    const xs = x.slice(0, n), next = JSON.parse(JSON.stringify(cur)); let j = 0;
    next.rows = next.rows.map(r => (r && r.n && F[r.n]) ? Object.assign(r, {kg:Math.round(xs[j++]*1000)/1000}) : r);
    const same = last && xs.every((v, k) => Math.abs(v - last[k]) < 1e-4); cur = next; last = xs; if (same) break;
  }
  const X = mix(R, cur, foods);
  const unmet = [...new Set(soft.map(q => q.nosrc ? q.lbl + ' (ningún ingrediente lo aporta)' : q.lbl))];
  return {ok:true, M:cur, X, unmet};
}

const API = {CATS, DEFAULT_IN, req, mix, plan, optimize, suggest, MIN, AA_KEYS, PERIODS, tipo, lp, cowMilk};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.BRC = API;
})(typeof window !== 'undefined' ? window : this);
/*BRC-END*/
