  /* ===================== El mercado: m², escrituras, créditos y noticias =====================
     tasbase/mercado (lo leen todos; lo escriben la oficina y la tarea automática). Cada parte va como texto:
       ind  dólar, créditos hipotecarios, inflación y riesgo país (ArgentinaDatos). Lo junta la tarea automática y, si falta, el navegador
       not  los títulos de las secciones de propiedades de los diarios, con su link: [{ i, t: título, u: link, s: medio, f: fecha }]
       of   lo que carga la oficina una vez por mes, con la misma forma que MER0. Vale si es del mismo mes o más nuevo
       pin  lo que decide la oficina sobre las noticias: { id: { p: va a la reunión, x: no se muestra, c: qué decir } } y las propias en «mias»
     cie  el m² de cierre en la Ciudad (Índice M2 Real, UCEMA y RE/MAX): lo que se pagó. Todo lo demás del m² es lo que piden los avisos
     MER0 es lo último que se verificó, fuente por fuente, al publicar esta versión. Los porcentajes van como número: 3.4 es 3,4%. */
  var MER = { on: 0, D: null, v: 0, fs: [], pi: null };
  var MER0 = {
    mes: '2026-11',
    zn: { v: 2450, m: 0.6, a: 3.4, h: [[2017, 2232], [2018, 2646], [2020, 2390], [2022, 2254], [2023, 2157], [2025, 2324]], d2: 120949, d3: 182294, l2: 841007, l3: 1182236, la: 19, r: 5.67 },
    cb: { v: 2501, m: 0.3, a: 2.1, h: [[2017, 2346], [2019, 2800], [2023, 2151]], d2: 132767, d3: 181735, l2: 916227, l3: null, la: 25.5, r: 5.69 },
    z: [['La Lucila', 3845], ['Vicente López', 3788], ['Olivos', 3322], ['Munro', 2109], ['Villa Adelina', 1830], ['Puerto Madero', 6139], ['Palermo', 3495], ['Núñez', 3447], ['Villa Ortúzar', 2640], ['Almagro', 2283]],
    pa: [['Vicente López', 3061], ['San Isidro', 2872], ['Tigre', 2807], ['San Fernando', 2335], ['Escobar', 2017], ['Pilar', 1959], ['General San Martín', 1615], ['San Miguel', 1609], ['Malvinas Argentinas', 1456], ['José C. Paz', 1083]],
    baj: { d: 25, p: 5.8 }, neg: { v: 5.2, mes: '2026-11' }, cie: { v: 2101, mes: '2026-11' }, inf: 32.1,
    esc: { n: 6438, a: 22.7, h: 1102, ha: 49.5, p: 122839, pa: 6.5, ac: 61409, aca: -0.7, v: 12412, va: -1, S: { 2025: [3645, 4293, 4747, 5471, 5610, 5762, 6651, 6370, 6998, 7018, 5250, 7647], 2026: [3423, 3567, 5590, 5472, 5435, 5990, 6051, 6055, 6612, 6776, 6438] } }
  };
  /* de qué partido es cada localidad: si no hay un valor propio, vale el del partido */
  var MER_PA = { 'Vicente López': 'vicente lopez|olivos|la lucila|florida|florida oeste|munro|villa martelli|carapachay|villa adelina', 'San Isidro': 'san isidro|martinez|acassuso|beccar|boulogne|boulogne sur mer', 'San Fernando': 'san fernando|victoria|virreyes', 'Tigre': 'tigre|rincon de milberg|don torcuato|general pacheco|benavidez|el talar|nordelta|troncos del talar|ricardo rojas|dique lujan', 'Escobar': 'escobar|belen de escobar|ingeniero maschwitz|garin|maquinista savio|matheu|loma verde', 'Pilar': 'pilar|del viso|villa rosa|manuel alberti|presidente derqui|fatima|la lonja|manzanares|zelaya|lagomarsino', 'General San Martín': 'general san martin|san martin|villa ballester|jose leon suarez|san andres|villa maipu|villa lynch|chilavert', 'San Miguel': 'san miguel|muniz|bella vista|santa maria', 'Malvinas Argentinas': 'malvinas argentinas|grand bourg|los polvorines|tortuguitas|pablo nogues|villa de mayo|adolfo sourdeaux|tierras altas', 'José C. Paz': 'jose c. paz|jose c paz' };
  var MER_FZ = 'Zonaprop Index', MER_FE = 'Colegio de Escribanos de la Ciudad';

  function merArranca() {
    ideTrae(); if (MER.on || !tfDb()) return; MER.on = 1;
    function llega(D) { MER.D = D; MER.v++; MER.fs.slice().forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }
    try { tfDb().collection('tasbase').doc('mercado').onSnapshot(function (d) { llega(dbEx(d) ? clone(d.data() || {}) : {}); }, function () { llega(MER.D || {}); }); } catch (e) { llega({}); }
  }
  function merListo() { merArranca(); return MER.D ? Promise.resolve() : new Promise(function (ok) { var t = setTimeout(fin, 3500); function fin() { clearTimeout(t); MER.fs = MER.fs.filter(function (f) { return f !== fin; }); ok(); } MER.fs.push(fin); }); }
  function merJ(k) { var x = MER.D && MER.D[k]; try { return typeof x === 'string' ? JSON.parse(x) : x || null; } catch (e) { return null; } }
  function merOf() { var o = merJ('of'); return o && o.mes >= MER0.mes ? Object.assign({}, MER0, o) : MER0; }
  function merMes(mes, corto) { var m = +String(mes).slice(5, 7), y = String(mes).slice(0, 4); return corto ? MES3[m - 1] + ' ' + y : MESES[m - 1].toLowerCase() + ' de ' + y; }
  function merAntes(mes, n) { var d = new Date(+mes.slice(0, 4), +mes.slice(5, 7) - 1 - n, 1); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); }
  /* a mitad de mes ya suelen estar publicados los índices del mes anterior; el 27 los deja la tarea mensual, así que recién después del 28 se avisa que faltan */
  function merSalio(d) { var u = merAntes(todayStr().slice(0, 7), +todayStr().slice(8, 10) >= d ? 1 : 2); return merOf().mes < u ? u : ''; }
  function merViejo() { return merNue() ? '' : merSalio(28); }

  /* ----- los datos del mes que deja la tarea mensual -----
     Una vez por mes, una tarea programada de Claude lee los informes y deja mercado.json en la rama «datos» del repositorio, con las fuentes. Acá se leen y nada
     más: no cambia nada en la plataforma hasta que la oficina los mira y guarda. MER_R son los valores posibles: lo que cae afuera es un error de lectura y se descarta. */
  var MER_RAMA = 'https://raw.githubusercontent.com/ramiroelkadi-design/embudo/datos/', MER_DAT = MER_RAMA + 'mercado.json';
  var MER_R = { v: [1000, 8000], m: [-15, 15], a: [-60, 100], d2: [30000, 600000], d3: [40000, 900000], l2: [1e5, 5e7], la: [-60, 400], r: [1, 20], 'esc.n': [500, 15000], 'esc.a': [-95, 400], 'esc.h': [0, 12000], 'esc.ha': [-100, 2000], 'esc.p': [30000, 500000], 'esc.pa': [-60, 100], 'esc.ac': [500, 150000], 'esc.aca': [-95, 400], 'esc.v': [1000, 40000], 'esc.va': [-95, 400], 'baj.d': [1, 90], 'baj.p': [0.5, 40], 'neg.v': [0.5, 40], 'cie.v': [800, 8000], inf: [-10, 400] };
  function merBien(j) {
    var M = /^\d{4}-(0[1-9]|1[0-2])$/, R = {}; if (!j || !M.test(j.mes || '') || j.mes > todayStr().slice(0, 7)) return null; R.mes = j.mes;
    function num(v, k) { var r = MER_R[k]; return typeof v === 'number' && isFinite(v) && v >= r[0] && v <= r[1] ? v : null; }
    ['zn', 'cb'].forEach(function (g) { R[g] = {}; ['v', 'm', 'a', 'd2', 'd3', 'l2', 'la', 'r'].forEach(function (k) { R[g][k] = num((j[g] || {})[k], k); }); }); if (!R.zn.v || !R.cb.v) return null;
    ['esc', 'baj', 'neg', 'cie'].forEach(function (g) { R[g] = {}; Object.keys(MER_R).forEach(function (k) { if (k.indexOf(g + '.') === 0) R[g][k.slice(4)] = num((j[g] || {})[k.slice(4)], k); }); }); R.inf = num(j.inf, 'inf'); if (M.test((j.neg || {}).mes || '')) R.neg.mes = j.neg.mes; if (M.test((j.cie || {}).mes || '')) R.cie.mes = j.cie.mes;
    ['z', 'pa'].forEach(function (g) { R[g] = (Array.isArray(j[g]) ? j[g] : []).filter(function (x) { return Array.isArray(x) && typeof x[0] === 'string' && x[0].length < 40 && x[1] >= 500 && x[1] <= 15000; }).slice(0, 40).map(function (x) { return [x[0], +x[1]]; }); });
    R.fuentes = (Array.isArray(j.fuentes) ? j.fuentes : []).filter(function (u) { return /^https:\/\/[^\s]+$/.test(u); }).slice(0, 10); R.nota = String(j.nota || '').slice(0, 400); return R;
  }
  /* lo que cambia más que esto de un mes a otro casi siempre es un error de lectura: se marca para confirmarlo en la fuente */
  function merRaro(k, v, a) {
    if (a == null) return false; var u = k.split('.').pop(), P = { v: 8, d2: 8, d3: 8, l2: 15 }, D = { a: 10, la: 12, r: 1 };
    if (/^(zn|cb)\./.test(k)) return u === 'm' ? Math.abs(v) > 4 : P[u] ? Math.abs(v / a - 1) * 100 > P[u] : Math.abs(v - a) > D[u];
    return k === 'esc.p' || k === 'cie.v' ? Math.abs(v / a - 1) > 0.15 : k === 'inf' ? Math.abs(v - a) > 10 : false;
  }
  function merFuente(u) { var h = merHost(u); return /zonaprop/.test(h) ? 'Zonaprop, ' + (/gba/i.test(u) ? 'zona norte' : /caba/i.test(u) ? 'Ciudad' : 'informe') : /colegio-escribanos/.test(h) ? 'Escribanos de la Ciudad' : /colescba/.test(h) ? 'Escribanos de la Provincia' : /ucema/.test(h) ? 'UCEMA' : h; }
  function merNue() { var j = MER.nue; return j && j.mes > merOf().mes ? j : null; }
  function merNueTrae() {
    if (MER.pn || window.PRUEBA || window.ASE_MODE || !canGestion()) return; MER.pn = merListo().then(function () { return fetch(MER_DAT, { cache: 'no-cache' }); }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { MER.nue = merBien(j); if (merNue() && view === 'hoy') gRenderView(); }).catch(function () {});
  }
  /* el m² de una localidad: el propio, el de su partido o el de la Ciudad */
  function merZona(loc) {
    var o = merOf(), n = norm(loc || '').replace(/^(barrio|localidad de)\s+/, ''), b; if (!n) return null;
    b = o.z.filter(function (x) { return norm(x[0]) === n; })[0]; if (b) return { n: b[0], en: 'en ' + b[0], v: b[1], r: jurisDe(loc) === 'CABA' ? 'cb' : 'zn' };
    var k = Object.keys(MER_PA).filter(function (p) { return MER_PA[p].split('|').indexOf(n) >= 0; })[0], p = k && o.pa.filter(function (x) { return x[0] === k; })[0]; if (p) return { n: p[0], en: 'en el partido de ' + p[0], v: p[1], r: 'zn', pa: 1 };
    if (jurisDe(loc) === 'CABA') return { n: 'la Ciudad', en: 'en la Ciudad', v: o.cb.v, r: 'cb', pa: 1 };
    return null;
  }
  function merReg(r) { var o = merOf(); return r === 'cb' ? Object.assign({ n: 'la Ciudad', en: 'en la Ciudad' }, o.cb) : Object.assign({ n: 'zona norte', en: 'en zona norte' }, o.zn); }
  function merPct(v, d) { return fmtN(Math.abs(v), d == null ? (Math.abs(v) % 1 ? 1 : 0) : d) + '%'; }
  function merSube(v) { return v > 0 ? 'más' : 'menos'; }
  /* 25 de cada 100 se entiende mejor como «1 de cada 4» */
  function merUno(p) { var n = Math.round(100 / p); return Math.abs(100 / n - p) < 1.6 ? '1 de cada ' + n : merPct(p, 0); }
  /* las escrituras salen después que los precios: si un mes no llegaron, siguen las anteriores, con su mes */
  function merEscM(o) { return (o.esc && o.esc.mes) || o.mes; }
  function merFuZ(o) { return MER_FZ + ', ' + merMes((o || merOf()).mes); }

  /* ----- lo de cada día para compartir -----
     De lunes a sábado, otra tarea programada deja compartir.json en la misma rama: noticias, consejos y cosas de la zona, con el título para la placa y el texto
     escrito. Lo leen los asesores y la oficina. Si la oficina oculta una (pin), no la ve nadie más. Todo entra como texto: lo que no tiene la forma esperada se descarta.
       i id · f día · k noticia, consejo, pregunta o zona · e de qué es (Créditos, Para vender…) · t título de la placa · c comentario · x texto · h hashtags · s medio · u link · n fecha de la nota */
  var IDE = { L: null, p: null }, IDE_K = { noticia: 'Noticias', consejo: 'Consejo', pregunta: 'Pregunta frecuente', zona: 'Zona norte' };
  function ideBien(j) {
    var hoy = todayStr(), V = {}; function tx(v, m) { return String(v || '').replace(/[ \t]+/g, ' ').trim().slice(0, m); } function fe(v) { return /^\d{4}-\d{2}-\d{2}$/.test(v || '') && v <= hoy ? v : ''; }
    return (j && Array.isArray(j.ideas) ? j.ideas : []).slice(0, 80).map(function (d) {
      if (!d || !/^[\w-]{3,24}$/.test(d.i || '') || V[d.i] || !IDE_K[d.k] || !fe(d.f)) return null; var x = { i: d.i, f: d.f, k: d.k, e: tx(d.e, 28), t: tx(d.t, 120), c: tx(d.c, 200), x: tx(d.x, 1400), h: (Array.isArray(d.h) ? d.h : []).map(function (h) { return tx(h, 30); }).filter(Boolean).slice(0, 6), s: tx(d.s, 40), u: /^https:\/\/[^\s"'<>]+$/.test(d.u || '') ? d.u : '', n: fe(d.n) || d.f }; if (d.p && typeof d.p === 'object') { x.p = {}; ['v', 'a'].forEach(function (q) { var t = tx(d.p[q], 190); if (t) x.p[q] = t; }); } if (/^(cb|zn)$/.test(d.z)) x.z = d.z;
      if (x.t.length < 12 || x.x.length < 60 || (/^(noticia|zona)$/.test(x.k) && (!x.u || !x.s))) return null; V[x.i] = 1; return x;
    }).filter(Boolean).sort(function (a, b) { return a.f < b.f ? 1 : a.f > b.f ? -1 : 0; });
  }
  function ideas(todas) { var P = merPin(); return (IDE.L || []).filter(function (d) { return todas || !(P[d.i] || {}).x; }); }
  /* las de hoy, si todavía no entró a verlas */
  function ideNuevas() { var hoy = todayStr(), D = ideas().filter(function (d) { return d.f === hoy; }); return MER.D && D.length && lsGet('juntos-ide-v') !== D[0].i ? D : []; }
  function ideTrae() {
    if (IDE.p) return IDE.p; var K = 'juntos-ide', g = null; try { g = JSON.parse(lsGet(K) || 'null'); } catch (e) {} if (g && g.j) IDE.L = ideBien(g.j); if (g && Date.now() - g.t < 2 * 36e5) return (IDE.p = Promise.resolve());
    return (IDE.p = fetch(MER_RAMA + 'compartir.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (!j) return; IDE.L = ideBien(j); lsSet(K, JSON.stringify({ t: Date.now(), j: j })); MER.v++; MER.fs.slice().forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }).catch(function () {}));
  }

  /* ----- dólar, créditos, inflación y riesgo país ----- */
  var MER_BC = { BNA: 'Nación', BANCOR: 'Bancor', BBVA: 'BBVA', ICBC: 'ICBC' };
  function merIndArma(dol, uva, inf, ia, rp) {
    function ser(L, k) { L = (Array.isArray(L) ? L : []).filter(function (x) { return x && x.fecha && isFinite(+x[k]) && +x[k] > 0; }); if (!L.length) return null; var u = L[L.length - 1], d0 = new Date(new Date(u.fecha + 'T12:00:00').getTime() - 30 * 864e5).toISOString().slice(0, 10), R = L.filter(function (x) { return x.fecha >= d0; }), a = R[0]; return { v: +u[k], f: u.fecha, d: a && a !== u ? (+u[k] / +a[k] - 1) * 100 : null, h: R.map(function (x) { return +x[k]; }) }; }
    var U = (Array.isArray(uva) ? uva : []).filter(function (x) { return x && +x.tna > 0; }).map(function (x) { var n = String(x.nombreComercial || x.entidad || '').replace(/^banco\s+(de\s+la\s+|de\s+)?/i, ''); return [MER_BC[n] || n, Math.round((+x.tna < 1 ? +x.tna * 100 : +x.tna) * 100) / 100]; }).sort(function (a, b) { return a[1] - b[1]; });
    var I = (Array.isArray(inf) ? inf : []).slice(-12), A = (Array.isArray(ia) ? ia : []).slice(-1)[0], ui = I[I.length - 1];
    return { dol: ser(dol, 'venta'), rp: ser(rp, 'valor'), uva: U.length ? U : null, inf: ui ? { v: +ui.valor, f: ui.fecha, ia: A ? +A.valor : null, h: I.map(function (x) { return +x.valor; }) } : null, t: new Date().toISOString() };
  }
  var MER_API = 'https://api.argentinadatos.com/v1/';
  function merInd() {
    var d = merJ('ind'); if (d && d.t && Date.now() - new Date(d.t).getTime() < 36 * 36e5) return Promise.resolve(d);
    if (MER.pi) return MER.pi; var K = 'juntos-ind', g = null; try { g = JSON.parse(lsGet(K) || 'null'); } catch (e) {} if (g && g.t && Date.now() - new Date(g.t).getTime() < 8 * 36e5) return Promise.resolve(g);
    function trae(u) { return Promise.race([fetch(MER_API + u).then(function (r) { return r.ok ? r.json() : null; }), new Promise(function (ok) { setTimeout(function () { ok(null); }, 9000); })]).catch(function () { return null; }); }
    MER.pi = Promise.all(['cotizaciones/dolares/oficial', 'finanzas/creditos/hipotecariosUva', 'finanzas/indices/inflacion', 'finanzas/indices/inflacionInteranual', 'finanzas/indices/riesgo-pais'].map(trae)).then(function (R) { MER.pi = null; var x = merIndArma.apply(null, R); if (!x.dol && !x.uva && !x.inf) return d || g || x; lsSet(K, JSON.stringify(x)); return x; });
    return MER.pi;
  }
  /* El dólar de hoy: el oficial, a la venta, que se actualiza solo. Lo usan los gastos y las cuentas del asesor (Mi plan, Tu hora, lo que invierte en cada propiedad).
     Al fijar el objetivo queda guardado el de ese momento (plnC, en 47_plan.js) y no se mueve hasta que cambie sus números.
     Si la fuente no contesta queda el último que se consiguió, con su fecha, y si nunca hubo uno, el de Ajustes. Las operaciones en pesos no
     lo usan: toman el mayorista del día hasta que está la definitiva (70_cotizacion.js). */
  var COT = { u: 0, p: 0 };
  function cotDia() {
    cotTrae(); var L = [(merJ('ind') || {}).dol]; try { L.push((JSON.parse(lsGet('juntos-ind') || 'null') || {}).dol); } catch (e) {}
    L = L.filter(function (x) { return x && +x.v > 0 && /^\d{4}-\d{2}-\d{2}$/.test(x.f || ''); }).sort(function (a, b) { return a.f < b.f ? 1 : a.f > b.f ? -1 : 0; });
    var r = L.length ? { v: +L[0].v, f: L[0].f } : { v: +gConf.cot || 1, f: '' }; COT.u = r.v; return r;
  }
  /* pide lo guardado y, si tiene más de un día y medio, lo busca el navegador; a lo sumo una vez por hora */
  function cotTrae() { if (Date.now() - COT.p < 36e5 || !tfDb()) return; COT.p = Date.now(); setTimeout(function () { merListo().then(merInd).then(cotCambio, function () {}); }, 0); }
  /* llegó otro valor: se vuelve a dibujar, salvo que esté escribiendo (ahí lo toma con lo próximo que escriba) */
  function cotCambio() {
    var a = COT.u; if (!a || cotDia().v === a || !gOpen || gOpen.t !== 'ase' || gOpen.tab !== 'neg') return; var f = document.activeElement;
    if (f && /^(INPUT|SELECT|TEXTAREA)$/.test(f.tagName) && $('#gp').contains(f)) return; tasAseRefreshSafe();
  }
  MER.fs.push(cotCambio);
  /* «Tu hora»: lo que puso en pesos queda con el dólar del día en que lo guardó (negocio/{asesor}.cotH). Lo de antes, con el de Ajustes, que era el que se usaba */
  function cotHora(C, v, mon) { return (+v || 0) / (mon === '$' ? +(C.cotH || {}).v || +gConf.cot || 1 : 1); }
  function cotHoraPone(antes, d) { if (['gastos', 'gastosMon', 'deseado', 'deseadoMon'].some(function (k) { return String((antes || {})[k] || '') !== String(d[k] || ''); })) { var c = cotDia(); d.cotH = { v: c.v, f: c.f }; } return d; }
  function cotTx() { var c = cotDia(); return c.f ? 'Dólar oficial a $ ' + fmtN(c.v) + ', del ' + dmy(c.f) : 'Dólar a $ ' + fmtN(c.v) + ', el de referencia de la oficina'; }

  /* ----- noticias ----- */
  function merHost(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }
  function merPin() { return merJ('pin') || {}; }
  /* las que van: primero las elegidas para la reunión y las propias, después por fecha. «todas» incluye las que la oficina ocultó */
  function merNot(todas) {
    var P = merPin(), L = (P.mias || []).concat(ideas(true).filter(function (d) { return d.k === 'noticia'; }).map(function (d) { return { i: d.i, t: d.t, u: d.u, s: d.s, f: d.n, c: d.c, dia: d }; }), merJ('not') || []), v = {};
    return L.filter(function (n) { if (!n || !n.t) return false; var u = String(n.u || n.i).replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/(amp\/?)?$/, ''); if (v[n.i] || v[u]) return false; v[n.i] = v[u] = 1; return true; })
      .map(function (n) { var p = P[n.i] || {}; return Object.assign({}, n, { p: p.p ? 1 : 0, x: p.x ? 1 : 0, c: p.c || n.c || '' }); }).filter(function (n) { return todas || !n.x; })
      .sort(function (a, b) { return b.p - a.p || (a.f < b.f ? 1 : a.f > b.f ? -1 : 0); });
  }
  function merFecha(f) { return f ? String(+f.slice(8, 10)) + ' de ' + MESES[+f.slice(5, 7) - 1].toLowerCase() : ''; }
  function merGuarda(k, v) { var o = {}; o[k] = JSON.stringify(v); MER.D = Object.assign({}, MER.D || {}, o); MER.v++; if (window.PRUEBA) { toast('Es la oficina de prueba: el cambio se ve acá, pero no se guarda.'); return Promise.resolve(); } return gW(tfDb().collection('tasbase').doc('mercado').set(o, { merge: true })); }
  function merPone(id, f) { var P = merPin(), x = Object.assign({}, P[id], f); Object.keys(x).forEach(function (k) { if (!x[k]) delete x[k]; }); if (Object.keys(x).length) P[id] = x; else delete P[id]; /* lo de noticias que ya no están se limpia solo */ var hay = {}; (merJ('not') || []).concat(P.mias || [], IDE.L || []).forEach(function (n) { hay[n.i] = 1; }); Object.keys(P).forEach(function (i) { if (i !== 'mias' && !hay[i] && (IDE.L || !/^\d{6}-/.test(i))) delete P[i]; }); return merGuarda('pin', P); }

  /* ----- la letra de la marca -----
     Coldwell Sans es de uso exclusivo de Coldwell Banker: no va con la página, se guarda en la base (tasbase/letras) y la baja solo quien entra.
     Si no está cargada, todo se arma con Poppins. */
  var CBL = { p: null, F: null }, CBL_W = [['Light', 300], ['Regular', 400], ['Medium', 500], ['SemiBold', 600], ['Bold', 700]];
  function letraCB(de0) {
    if (de0) CBL = { p: null, F: null }; if (CBL.p) return CBL.p;
    CBL.p = (async function () {
      var F = null; try { var d = await Promise.race([tfDb().collection('tasbase').doc('letras').get(), new Promise(function (ok) { setTimeout(ok, 6000); })]); if (d && dbEx(d)) { var x = d.data() || {}; if (x.Regular && x.Bold) { F = { cb: 1 }; CBL_W.forEach(function (w) { F[w[0]] = x[w[0]] || x.Regular; }); } } } catch (e) {}
      if (!F) { F = { Bold: ACM_FONTS.SemiBold }; Object.keys(ACM_FONTS).forEach(function (k) { F[k] = ACM_FONTS[k]; }); } CBL.F = F;
      if (window.FontFace) await Promise.all(CBL_W.map(function (w) { return F[w[0]] ? new FontFace('CB Juntos', 'url(data:font/ttf;base64,' + F[w[0]] + ')', { weight: String(w[1]) }).load().then(function (f) { document.fonts.add(f); }, function () {}) : null; }));
      return F;
    })(); return CBL.p;
  }
  function letraSube(fs, fin) {
    var L = Array.prototype.slice.call(fs || []), o = {}, n = 0; if (!L.length) return;
    Promise.all(L.map(function (f) { return new Promise(function (ok) { var m = /(light|regular|medium|semi|bold)/i.exec(f.name.replace(/semi\s*-?\s*bold/i, 'semi')), k = m && { light: 'Light', regular: 'Regular', medium: 'Medium', semi: 'SemiBold', bold: 'Bold' }[m[1].toLowerCase()]; if (!k || !/\.ttf$/i.test(f.name) || f.size > 200000) { ok(); return; } var r = new FileReader(); r.onload = function () { o[k] = String(r.result).split(',')[1]; n++; ok(); }; r.onerror = ok; r.readAsDataURL(f); }); })).then(function () {
      if (!o.Regular || !o.Bold) { toast('Elegí los archivos .ttf de la letra: hacen falta al menos «Regular» y «Bold», de hasta 200 KB cada uno.', { kind: 'error' }); return; }
      o.t = new Date().toISOString(); tfDb().collection('tasbase').doc('letras').set(o).then(function () { letraCB(1); toast('Listo: las láminas, los flyers y los informes salen con la letra de la marca.'); if (fin) fin(); }, function () { toast('No se pudo guardar la letra. Probá de nuevo.', { kind: 'error' }); });
    });
  }

  /* ----- datos para usar con un propietario: salen de los índices, así que cambian solos cuando se cargan los del mes ----- */
  function merDatos() {
    var o = merOf(), z = o.zn, c = o.cb, e = o.esc, mz = merFuZ(o), L = [];
    if (o.baj && o.baj.d) L.push(['baj', merUno(o.baj.d).replace(' cada ', ' '), 'avisos de la Ciudad bajó de precio en los últimos seis meses. La baja promedio fue de ' + merPct(o.baj.p) + '.', mz]);
    if (o.neg && o.neg.v) L.push(['neg', merPct(o.neg.v), 'menos que lo publicado: a ese precio se firma, en promedio, una venta en la Ciudad.', 'Índice M2 Real, UCEMA, ' + merMes(o.neg.mes || o.mes)]);
    if (z.a != null) L.push(['zna', (z.a > 0 ? '+' : '−') + merPct(z.a), (z.a > 0 ? 'subió' : 'bajó') + ' en un año el m² en zona norte. En la Ciudad, ' + (c.a > 0 === z.a > 0 ? '' : c.a > 0 ? 'subió ' : 'bajó ') + merPct(c.a) + '.', mz]);
    if (z.la != null) L.push(['alq', merPct(z.la), 'subieron los alquileres en zona norte en un año.' + (o.inf ? ' La inflación fue de ' + merPct(o.inf) + '.' : ''), mz]);
    if (z.r) L.push(['ren', fmtN(100 / z.r, 1), 'años de alquiler hacen falta para cubrir lo que cuesta un departamento en zona norte.', mz]);
    if (e && e.h && e.n) L.push(['hip', merPct(e.h * 100 / e.n, 0), 'de las escrituras de la Ciudad fueron con crédito hipotecario en ' + MESES[+merEscM(o).slice(5, 7) - 1] + '.', MER_FE + ', ' + merMes(merEscM(o))]);
    return L;
  }

  /* ----- la ventana de la oficina: noticias y datos del mes ----- */
  function merVentana(tab, fin) {
    merArranca(); var d = $('#modal'), host = el('div', { class: 'mn-w' }), cu = el('div', { class: 'mn-c' }), t = tab || 'not', sale = false; d.classList.add('wide');
    function va(x) { if (t === 'dat' && cu.__toco && x !== t) { confirmBox2('¿Salir sin guardar?', 'Cambiaste datos del mes que todavía no guardaste.', 'Salir sin guardar', function () { cu.__toco = 0; va(x); }); return; } t = x; host.replaceChildren(pest([['not', 'Noticias'], ['dat', 'Datos del mes']], t, va), cu); cu.__toco = 0; cu.replaceChildren(t === 'not' ? merNotForm() : merDatForm(cu, function () { va('dat'); })); }
    function sig() { if (sale || !host.isConnected) { MER.fs = MER.fs.filter(function (f) { return f !== sig; }); return; } if (t === 'not' && !cu.contains(document.activeElement)) va('not'); } MER.fs.push(sig);
    var p = showModal('Noticias y datos del mercado', host, [el('button', { type: 'button', class: 'btn primary', text: 'Listo', onclick: function () { closeModal(true); } })]); va(t);
    return p.then(function () { sale = true; d.classList.remove('wide'); if (fin) fin(); });
  }
  /* una pregunta corta dentro de la misma ventana, sin cerrarla */
  function confirmBox2(t, x, si, fn) { var b = $('#modalBody'), c = el('div', { class: 'mn-q', role: 'alertdialog', 'aria-label': t }, el('b', { text: t }), el('p', { class: 'sm', text: x }), el('div', { class: 'g-row' }, el('button', { type: 'button', class: 'btn sm-btn', text: 'Seguir acá', onclick: function () { c.remove(); } }), el('button', { type: 'button', class: 'btn sm-btn danger', text: si, onclick: function () { c.remove(); fn(); } }))); b.querySelectorAll('.mn-q').forEach(function (n) { n.remove(); }); b.prepend(c); b.scrollTop = 0; c.querySelector('button').focus(); }
  function merNotForm() {
    var L = merNot(true), caja = el('div', { class: 'mn-l' }), P = merPin(), lista = L.filter(function (n) { return !n.x; }), ocu = L.filter(function (n) { return n.x; });
    function fila(n) {
      var tx = el('textarea', { rows: 2, maxlength: 240, placeholder: 'Qué decir en la reunión (opcional)', 'aria-label': 'Qué decir de esta noticia', text: n.c || '' }); tx.addEventListener('change', function () { merPone(n.i, { c: tx.value.trim() }); });
      var st = el('button', { type: 'button', class: 'btn sm-btn' + (n.p ? ' primary' : ''), 'aria-pressed': String(!!n.p), onclick: function () { merPone(n.i, { p: n.p ? 0 : 1, x: 0 }); cambia(); } }, icon('star', 15), n.p ? 'Va a la reunión' : 'Llevar a la reunión');
      return el('div', { class: 'mn-1' + (n.p ? ' on' : '') }, el('div', { class: 'mn-x' }, el('a', { href: n.u, target: '_blank', rel: 'noopener', text: n.t }), el('span', { class: 'sm', text: [n.s, merFecha(n.f)].filter(Boolean).join(', ') })), el('div', { class: 'mn-b' }, st, el('button', { type: 'button', class: 'linkbtn', text: n.x ? 'Volver a mostrar' : n.mia ? 'Borrar' : 'No mostrar', onclick: function () { if (n.mia) { var Q = merPin(); Q.mias = (Q.mias || []).filter(function (m) { return m.i !== n.i; }); delete Q[n.i]; merGuarda('pin', Q); } else merPone(n.i, { x: n.x ? 0 : 1, p: 0 }); cambia(); } })), n.p ? tx : null);
    }
    function cambia() { caja.replaceWith(merNotForm()); }
    caja.append(el('p', { class: 'sm', text: 'Los titulares de La Nación y Ámbito llegan solos, y de lunes a sábado se suman algunas de otros medios con el comentario escrito. A la pantalla de la reunión van las cuatro que elijas; si no elegís, las que más sirven: créditos, escrituras, precios, alquileres, impuestos y zona norte. Las que ocultás tampoco las ven los asesores en «Para tus redes».' }),
      el('div', { class: 'g-row' }, el('button', { type: 'button', class: 'btn sm-btn', onclick: function () { alta(); } }, icon('plus', 15), 'Agregar una noticia')));
    function alta() {
      if (caja.querySelector('.mn-a')) return; var u = el('input', { type: 'url', placeholder: 'https://…' }), t = el('input', { type: 'text', maxlength: 160, placeholder: 'Como aparece en el diario' }), s = el('input', { type: 'text', maxlength: 40, placeholder: 'La Nación' }), f = el('input', { type: 'date', value: todayStr() });
      var a = el('div', { class: 'mn-a g-card' }, fld('Link', u), fld('Título', t), el('div', { class: 'grid' }, fld('Medio', s), fld('Fecha', f)), el('div', { class: 'g-row' }, el('button', { type: 'button', class: 'btn ghost sm-btn', text: 'Cancelar', onclick: function () { a.remove(); } }), el('button', { type: 'button', class: 'btn primary sm-btn', text: 'Agregar', onclick: function () { if (!t.value.trim() || !/^https?:\/\//.test(u.value.trim())) { toast('Hacen falta el link y el título.', { kind: 'error' }); return; } var Q = merPin(), id = 'm' + Date.now().toString(36); Q.mias = [{ i: id, t: t.value.trim(), u: u.value.trim(), s: s.value.trim() || merHost(u.value.trim()), f: f.value || todayStr(), mia: 1 }].concat(Q.mias || []).slice(0, 20); Q[id] = { p: 1 }; merGuarda('pin', Q); cambia(); } }))); caja.insertBefore(a, caja.children[2] || null); u.focus();
    }
    if (!lista.length) caja.append(el('p', { class: 'hint', text: MER.D ? 'Todavía no llegaron noticias. Se buscan solas cada tres horas.' : 'Buscando…' })); lista.slice(0, 30).forEach(function (n) { caja.append(fila(n)); });
    /* los consejos y lo de la zona no van a la reunión: acá se mira qué les llega a los asesores */
    var ot = ideas(true).filter(function (d) { return d.k !== 'noticia'; }).slice(0, 20); if (ot.length) caja.append(el('details', { class: 'mn-o' }, el('summary', { text: 'Consejos y temas de la zona para las redes de los asesores (' + ot.length + ')' }), ot.map(function (d) { var x = !!(P[d.i] || {}).x; return el('div', { class: 'mn-1' }, el('div', { class: 'mn-x' }, el('b', { text: d.t }), el('span', { class: 'sm', text: [d.e || IDE_K[d.k], d.s, merFecha(d.f)].filter(Boolean).join(', ') }), el('span', { class: 'sm', style: 'white-space:pre-line', text: d.x })), el('div', { class: 'mn-b' }, el('button', { type: 'button', class: 'linkbtn', text: x ? 'Volver a mostrar' : 'No mostrar', onclick: function () { merPone(d.i, { x: x ? 0 : 1 }); cambia(); } }))); })));
    if (ocu.length) caja.append(el('details', { class: 'mn-o' }, el('summary', { text: ocu.length === 1 ? 'Una que ocultaste' : ocu.length + ' que ocultaste' }), ocu.map(fila)));
    return caja;
  }
  var MER_F = [
    ['Zona norte', 'zn', [['v', 'm² en venta, U$S'], ['m', 'Cambio en el mes, %'], ['a', 'Cambio en 12 meses, %'], ['d2', '2 ambientes en venta, U$S'], ['d3', '3 ambientes en venta, U$S'], ['l2', 'Alquiler de 2 ambientes, $'], ['la', 'Alquileres en 12 meses, %'], ['r', 'Rentabilidad anual, %']]],
    ['Ciudad de Buenos Aires', 'cb', [['v', 'm² en venta, U$S'], ['m', 'Cambio en el mes, %'], ['a', 'Cambio en 12 meses, %'], ['d2', '2 ambientes en venta, U$S'], ['d3', '3 ambientes en venta, U$S'], ['l2', 'Alquiler de 2 ambientes, $'], ['la', 'Alquileres en 12 meses, %'], ['r', 'Rentabilidad anual, %']]],
    ['Escrituras en la Ciudad', 'esc', [['n', 'En el mes'], ['a', 'Contra un año antes, %'], ['h', 'Con crédito hipotecario'], ['ha', 'Con crédito, contra un año antes, %'], ['p', 'Valor promedio, U$S'], ['pa', 'Valor promedio, contra un año antes, %'], ['ac', 'En lo que va del año'], ['aca', 'En el año, contra el anterior, %']]],
    ['Escrituras en la Provincia', 'esc', [['v', 'En el mes'], ['va', 'Contra un año antes, %']]],
    ['Precios publicados y de cierre, en la Ciudad', '', [['baj.d', 'Avisos que bajaron de precio, %'], ['baj.p', 'Baja promedio, %'], ['neg.v', 'Diferencia al cerrar, %'], ['cie.v', 'm² de cierre, U$S'], ['inf', 'Inflación en 12 meses, %']]]
  ];
  function merLee(o, k) { return k.split('.').reduce(function (x, p) { return x == null ? null : x[p]; }, o); }
  function merN(v) { v = String(v).trim().replace(/\s|%|\$|U\$S/g, ''); if (!v) return null; if (/,/.test(v)) v = v.replace(/\./g, '').replace(',', '.'); else if (/^\-?\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, ''); var n = +v; return isFinite(n) ? n : null; }
  function merDatForm(cu, otra) {
    var o = JSON.parse(JSON.stringify(merOf())), I = {}, nue = merNue(), viejo = nue ? '' : merSalio(18), nm = '', cm = '', mes = el('input', { type: 'month', value: o.mes, max: todayStr().slice(0, 7) }), est = el('p', { class: 'sm', role: 'status' }), z = el('textarea', { rows: 6, text: o.z.map(function (x) { return x[0] + ' ' + fmtN(x[1]); }).join('\n') }), pa = el('textarea', { rows: 6, text: o.pa.map(function (x) { return x[0] + ' ' + fmtN(x[1]); }).join('\n') }), fu = el('div', { class: 'mn-f' });
    function toco() { cu.__toco = 1; } function txt(v) { return v == null ? '' : fmtN(v, v % 1 ? (Math.round(v * 10) / 10 === v ? 1 : 2) : 0); }
    var G5 = MER_F.map(function (g) { return el('fieldset', { class: 'mn-g' }, el('legend', { text: g[0] }), el('div', { class: 'grid' }, g[2].map(function (c) { var k = (g[1] ? g[1] + '.' : '') + c[0]; I[k] = el('input', { type: 'text', inputmode: 'decimal', value: txt(merLee(o, k)), oninput: toco }); return fld(c[1], I[k]); }))); });
    [z, pa, mes].forEach(function (x) { x.addEventListener('input', toco); });
    function lista(t) { return t.value.split('\n').map(function (l) { var m = /^(.*?)[\s:]+(?:U\$S\s*)?([\d.,]+)\s*$/.exec(l.trim()); return m ? [m[1].trim(), merN(m[2])] : null; }).filter(function (x) { return x && x[0] && x[1] > 100; }); }
    var ia = aiOK() ? el('button', { type: 'button', class: 'btn', onclick: function () { busca(); } }, icon('search', 16), (viejo ? 'Buscar ahora los de ' : 'Volver a buscar los de ') + MESES[+(viejo || o.mes).slice(5, 7) - 1].toLowerCase() + ' con IA') : null; if (ia) ia.title = 'Usa crédito de la cuenta de IA de la oficina: unos centavos por vez.';
    /* pone los del mes nuevo y marca qué cambió, qué no se publicó y qué cambió demasiado para darlo por bueno sin mirar */
    function pone(j) {
      var sin = 0, ojo = 0; nm = (j.neg && j.neg.v != null && j.neg.mes) || ''; cm = (j.cie && j.cie.v != null && j.cie.mes) || '';
      Object.keys(I).forEach(function (k) {
        var v = merLee(j, k), a = merLee(o, k), i = I[k], q; i.classList.remove('nue', 'sin', 'ojo'); if (typeof v !== 'number') { i.classList.add('sin'); sin++; return; } if (txt(v) === i.value) return;
        q = merRaro(k, v, a); if (k === 'esc.ac' && a && v !== a && merLee(j, 'esc.n') && j.mes.slice(0, 4) === merEscM(o).slice(0, 4) && merAntes(j.mes, 1) === merEscM(o)) q = Math.abs(a + merLee(j, 'esc.n') - v) > v * 0.01;
        i.classList.add(q ? 'ojo' : 'nue'); if (q) ojo++; i.value = txt(v);
      });
      function junta(t, L) { var A = lista(t); (L || []).forEach(function (x) { var y = A.filter(function (q) { return norm(q[0]) === norm(x[0]); })[0]; if (y) y[1] = x[1]; else A.push([x[0], x[1]]); }); t.value = A.map(function (x) { return x[0] + ' ' + fmtN(x[1]); }).join('\n'); } junta(z, j.z); junta(pa, j.pa); mes.value = j.mes;
      fu.replaceChildren(); if ((j.fuentes || []).length) fu.append.apply(fu, [el('b', { class: 'sm', text: 'De dónde salieron:' })].concat(j.fuentes.map(function (x) { return el('a', { class: 'sm', href: x, target: '_blank', rel: 'noopener', text: merFuente(x) }); })));
      return 'En celeste, lo que cambió.' + (ojo ? ' En naranja, lo que cambió mucho: confirmalo en la fuente.' : '') + (sin ? ' En gris, lo que todavía no se publicó: sigue como estaba.' : '') + (j.nota ? ' ' + j.nota : '');
    }
    async function busca() {
      var m = viejo || o.mes, s = merAntes(m, -1), u = 'https://www.zonaprop.com.ar/blog/wp-content/uploads/' + s.slice(0, 4) + '/' + s.slice(5) + '/INDEX-', U1 = u + 'GBA-NORTE-REPORTE-' + m + '.pdf', U2 = u + 'CABA-REPORTE-' + m + '.pdf'; ia.disabled = true; est.textContent = 'Leyendo los informes de ' + merMes(m) + '. Tarda uno o dos minutos…';
      try {
        var tx = await aiRun('Necesito los datos del mercado inmobiliario de ' + merMes(m) + ' para una inmobiliaria de Olivos, Buenos Aires. Sacalos solo de estas fuentes:\n1) Zonaprop Index GBA Norte: ' + U1 + '\n2) Zonaprop Index CABA: ' + U2 + '\n(si un link no abre, buscá el informe de ese mes en zonaprop.com.ar/blog)\n3) Colegio de Escribanos de la Ciudad de Buenos Aires: compraventas de ' + merMes(m) + ' (el comunicado o una nota de un diario que lo cite).\n4) Colegio de Escribanos de la Provincia de Buenos Aires: compraventas de ' + merMes(m) + '.\n5) Índice M2 Real de UCEMA: diferencia promedio entre el precio publicado y el de cierre en la Ciudad, y el precio de cierre promedio por m².\n\nReglas: no estimes ni completes de memoria; lo que no encuentres va null. Los números van sin separador de miles y con punto decimal; los porcentajes, como número (3.4 es 3,4%) y con signo menos si bajó. Revisá que cada porcentaje corresponda a lo que se pide (del mes, de 12 meses, contra el mismo mes del año anterior).\n\nTerminá con SOLO un JSON con esta forma:\n{"mes":"' + m + '","zn":{"v":"m² en venta en GBA Norte, U$S","m":"cambio en el mes","a":"cambio en 12 meses","d2":"valor de un departamento de 2 ambientes","d3":"de 3 ambientes","l2":"alquiler de 2 ambientes en pesos","la":"alquileres en 12 meses","r":"rentabilidad anual"},"cb":{igual, para la Ciudad},"esc":{"n":"compraventas del mes en la Ciudad","a":"contra el mismo mes del año anterior","h":"con hipoteca","ha":"con hipoteca contra un año antes","p":"valor promedio en U$S","pa":"valor promedio en U$S contra un año antes","ac":"acumulado del año","aca":"acumulado contra el año anterior","v":"compraventas en la Provincia","va":"Provincia contra un año antes"},"baj":{"d":"% de avisos en venta de la Ciudad que bajó de precio en seis meses","p":"baja promedio"},"neg":{"v":"diferencia al cerrar"},"cie":{"v":"m² de cierre en la Ciudad, U$S","mes":"mes de ese dato, AAAA-MM"},"inf":"inflación en 12 meses","z":[["Olivos",3322]],"pa":[["Vicente López",3061]],"fuentes":["link de cada fuente que usaste"]}\nEn "z" van los barrios (' + o.z.map(function (x) { return x[0]; }).join(', ') + ') y en "pa" los partidos (' + o.pa.map(function (x) { return x[0]; }).join(', ') + '), con el m² en U$S.', [{ type: 'web_fetch_20250910', name: 'web_fetch', max_uses: 5 }, { type: 'web_search_20250305', name: 'web_search', max_uses: 5 }]);
        var j = JSON.parse(tx.slice(tx.indexOf('{'), tx.lastIndexOf('}') + 1)); if (!/^\d{4}-\d{2}$/.test(j.mes || '')) j.mes = m; j = merBien(j); if (!j) throw new Error('nada'); est.textContent = pone(j); toco();
      } catch (e) { console.error(e); est.textContent = 'No se pudieron leer los informes de ' + merMes(m) + '. Puede que todavía no estén publicados: suelen salir entre el 10 y el 20 del mes siguiente.'; }
      ia.disabled = false;
    }
    function guarda() {
      var n = JSON.parse(JSON.stringify(o)), mal = '', bien = /^\d{4}-\d{2}$/.test(mes.value); if (!bien) { toast('Falta el mes.', { kind: 'error' }); return; }
      Object.keys(I).forEach(function (k) { var v = merN(I[k].value), p = k.split('.'); if (I[k].value.trim() && v == null) mal = I[k].closest('label').querySelector('span').textContent; if (p.length === 1) n[p[0]] = v; else { n[p[0]] = n[p[0]] || {}; n[p[0]][p[1]] = v; } });
      if (mal) { toast('Revisá «' + mal + '»: no es un número.', { kind: 'error' }); return; } if (!(n.zn.v > 0) || !(n.cb.v > 0)) { toast('Hacen falta al menos el m² de zona norte y el de la Ciudad.', { kind: 'error' }); return; }
      n.z = lista(z); n.pa = lista(pa); if (n.neg.v !== o.neg.v) n.neg.mes = nm || mes.value; else if (nm) n.neg.mes = nm; else n.neg.mes = o.neg.mes || o.mes; n.cie = n.cie || {}; n.cie.mes = cm || (n.cie.v !== (o.cie || {}).v ? mes.value : (o.cie || {}).mes || o.mes); n.mes = mes.value;
      function igual(L) { return L.every(function (k) { return n.esc[k] === o.esc[k]; }); } n.esc.mes = igual(['n', 'a', 'h', 'ha', 'p', 'pa', 'ac', 'aca']) ? merEscM(o) : n.mes; n.esc.vm = igual(['v', 'va']) ? o.esc.vm || merEscM(o) : n.mes;
      var y = n.esc.mes.slice(0, 4), im = +n.esc.mes.slice(5) - 1; n.esc.S = n.esc.S || {}; if (n.esc.n) { var A = n.esc.S[y] = n.esc.S[y] || []; while (A.length < im) A.push(null); A[im] = n.esc.n; } Object.keys(n.esc.S).forEach(function (k) { if (+k < +y - 1) delete n.esc.S[k]; });
      if (n.mes.slice(5) === '12') [n.zn, n.cb].forEach(function (r) { var ya = +n.mes.slice(0, 4); r.h = (r.h || []).filter(function (x) { return x[0] !== ya; }).concat([[ya, r.v]]); }); n.por = meNameSafe(); n.f = new Date().toISOString();
      cu.__toco = 0; merGuarda('of', n); toast('Guardado: los datos de ' + merMes(n.mes) + ' ya están en la pantalla, los informes y las placas.'); otra();
    }
    var de = merJ('of'), av = nue ? pone(nue) : ''; if (nue) cu.__toco = 0;
    return el('div', { class: 'mn-d' }, nue ? el('div', { class: 'mn-nu' }, el('b', { text: 'Llegaron los de ' + merMes(nue.mes) }), el('p', { class: 'sm', text: 'Ya están puestos abajo. ' + av + ' Cuando los guardes, salen en la reunión, en los informes y en las placas.' }), fu, el('button', { type: 'button', class: 'btn primary', text: 'Guardar los de ' + MESES[+nue.mes.slice(5) - 1].toLowerCase(), onclick: guarda })) :
      el('p', { class: 'sm', text: 'Son los de ' + merMes(o.mes) + (de && de.mes === o.mes && de.por ? ', los cargó ' + de.por : '') + '. Se usan en la pantalla de la reunión, en los informes a los propietarios y en las placas para redes. Los del mes siguiente llegan solos cerca del 27: te avisamos en Inicio para que los revises.' }),
      nue ? null : el('div', { class: 'g-row' }, el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: guarda }), ia), est, nue ? null : fu,
      fld('Mes de los datos', mes), G5, el('div', { class: 'grid' }, fld('m² por barrio, en U$S', z, 'Uno por renglón: «Olivos 3.322».'), fld('m² por partido, en U$S', pa)));
  }
