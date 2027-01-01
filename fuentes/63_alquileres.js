  /* ===================== Alquileres: el histórico y el ACM =====================
     Siempre aparte de las ventas. vendidosDB() y tasBaseItems() siguen siendo solo de venta: de ahí salen los números de la reunión, del informe del mes y de
     los informes al propietario. Acá está lo mismo para los contratos de alquiler. Los temporarios no entran.
     En un cierre, «valor» es el total del contrato. Lo que se compara es lo que se paga por mes, y alqMensual() dice de dónde sale:
       si   está cargado el mensual (alqMes) o la duración (meses)
       pub  falta la duración, pero repartido en 12, 24 o 36 meses da lo que decía el aviso
       uno  lo que está cargado ya es el alquiler de un mes, según el aviso
       est  falta la duración y no hay con qué comprobarla: se muestra como estimado y no se usa para tasar hasta que la oficina la confirme
     Cada contrato queda en su moneda y con su fecha. Los que están en pesos se llevan a hoy con la inflación que ya trae «El mercado» (29_mercado.js).
     La tasación de alquiler es la misma ficha, con op: 'alquiler' y mon: '$' o 'U$S'. Cada comparable lleva op: 'a': su precio es por mes, sin expensas (exp), y
     estado 'vendida' quiere decir alquilada. Los asesores leen los suyos de tasbase/alquiler, que se pide recién al abrir una tasación de alquiler. */
  function tasAlq(t) { return !!t && t.op === 'alquiler'; }
  function tasMon(t) { return tasAlq(t) ? t.mon || '$' : 'U$S'; }
  function tasV(t, v) { return money(v, tasMon(t)) + (tasAlq(t) ? ' por mes' : ''); }
  function tasVc(t, v) { return money(v, tasMon(t)) + (tasAlq(t) ? '/mes' : ''); }
  /* el valor por m²: en dólares y por mes son pocos, así que va con un decimal */
  function tasM2(cf, v) { return cf && cf.alq ? alqM2T(v, cf.mon) : usd(v); }
  function alqM2T(v, mon) { return v == null || !isFinite(v) ? '–' : mon === '$' ? money(v, '$') : 'U$S ' + fmtN(v, 1); }
  function tasP(cf, v) { return cf && cf.alq ? money(v, cf.mon) : usd(v); }
  function tasPK(cf, v) { return cf && cf.alq ? money(v, cf.mon) : usdK(v); }
  function tasSrc(c) { return c.op === 'a' && c.src === 'base-v' ? 'Alquilada (base)' : SRC_LBL[c.src] || c.src; }
  function alqRed(x, mon) { var p = mon === '$' ? (x >= 2e6 ? 5e4 : x >= 5e5 ? 1e4 : 5e3) : x >= 2000 ? 50 : 10; return Math.round(x / p) * p; }

  /* ----- cuánto se paga por mes ----- */
  function alqOpDe(ops) { return (ops || []).filter(function (o) { return ngAl(o.op) && !/temp/i.test(o.op) && +o.precio > 0; })[0] || null; }
  /* el último precio publicado. Si la propiedad está también en venta, el de venta no sirve */
  function alqPub(d) {
    var pr = d.prop || {}, cp = capOf(d.tokko), o = cp && alqOpDe(cp.ops), m = pr.pubMon || 'U$S';
    if (+pr.pub > 0 && (m === '$' || +pr.pub < 15000)) return { v: +pr.pub, mon: m }; return o ? { v: +o.precio, mon: o.mon || '$' } : null;
  }
  var ALQ_MM = [24, 36, 12, 18, 48, 60, 6];
  function alqEsCom(tipo) { return /local|oficina|galp|dep[oó]sito|comerc|cochera|fondo/i.test(tipo || ''); }
  /* sin aviso ni duración: la que da un número redondo por mes; si ninguna, 24 en vivienda y 36 en comercial */
  function alqSupone(d) {
    var V = +d.valor || 0, p = (d.moneda || 'U$S') === '$', L = alqEsCom(propOf(d).tipo) ? [36, 24, 12] : [24, 36, 12];
    return L.filter(function (n) { var x = V / n; return Math.abs(x / (p ? 5000 : 10) - Math.round(x / (p ? 5000 : 10))) < 1e-6; })[0] || L[0];
  }
  function alqMensual(d) {
    var V = +d.valor || 0, mon = d.moneda || 'U$S', m = +d.meses || +d.duracion || 0, a = +d.alqMes || 0, P, B;
    if (a > 0) return { v: a, mon: mon, m: m || (V > a ? Math.round(V / a) : 0), s: 'si' }; if (!V) return null;
    if (m > 0) return { v: V / m, mon: mon, m: m, s: 'si' }; P = alqPub(d);
    if (P && P.mon === mon) {
      B = ALQ_MM.map(function (n) { return [Math.abs(V / n / P.v - 1), n]; }).sort(function (x, y) { return x[0] - y[0]; })[0]; if (B[0] <= 0.12) return { v: V / B[1], mon: mon, m: B[1], s: 'pub' };
      if (Math.abs(V / P.v - 1) <= 0.12) return { v: V, mon: mon, m: 0, s: 'uno' };
    }
    m = alqSupone(d); return { v: V / m, mon: mon, m: m, s: 'est' };
  }

  /* ----- de pesos de aquel mes a pesos de hoy ----- */
  function alqSerie() {
    var L = [(merJ('ind') || {}).inf]; try { L.push((JSON.parse(lsGet('juntos-ind') || 'null') || {}).inf); } catch (e) {}
    var x = L.filter(function (i) { return i && /^\d{4}-\d{2}/.test(i.f || '') && (i.h2 || i.h || []).length; }).sort(function (a, b) { return a.f < b.f ? 1 : a.f > b.f ? -1 : (b.h2 || []).length - (a.h2 || []).length; })[0];
    return x ? { f: x.f.slice(0, 7), h: x.h2 || x.h } : null;
  }
  /* 1 si es del último mes publicado o más nuevo; null si no hay índice o si no llega tan atrás */
  function alqFactor(fecha) {
    var S = alqSerie(), m = String(fecha || '').slice(0, 7), n; if (!S || !/^\d{4}-\d{2}$/.test(m)) return null;
    n = (+S.f.slice(0, 4) - +m.slice(0, 4)) * 12 + +S.f.slice(5, 7) - +m.slice(5, 7); if (n <= 0) return 1; if (n > S.h.length) return null;
    return S.h.slice(-n).reduce(function (a, i) { return a * (1 + i / 100); }, 1);
  }
  var alqPide = 0;
  function alqDatos() {   /* el índice y el dólar los usa también el portal: se piden una vez y, si llegan después, se vuelve a dibujar */
    if (alqPide) return; alqPide = 1; var a = JSON.stringify(alqSerie());
    merListo().then(merInd).then(function () { if (JSON.stringify(alqSerie()) === a) return; if (gOpen && gOpen.t === 'tas') tasAseRefreshSafe(); else if (view === 'cap' && gF.vdOp === 'a') gRenderView(); }, function () { alqPide = 0; });
  }
  /* lo que vale por mes ese comparable, hoy y en la moneda del informe */
  function alqVal(c, cf) {
    var p = +c.precio, mon = c.mon || 'U$S', f; if (!p) return null;
    if (mon === '$' && c.estado === 'vendida' && cf.act !== false && c.fecha && alqSerie()) { f = alqFactor(c.fecha); if (f == null) return null; p *= f; }
    if (mon === cf.mon) return p; f = cotDia().v; return f > 50 ? (mon === '$' ? p / f : p * f) : null;
  }
  function alqLlevado(c, cf) { return (c.mon || 'U$S') === '$' && c.estado === 'vendida' && cf.act !== false && (alqFactor(c.fecha) || 1) > 1.001; }
  /* cómo se llegó a esos valores: solo lo que corresponde a los comparables que se usaron */
  function alqComo(t, cf) {
    var U = tasUsados(t), L = [], S = alqSerie(), k = U.filter(function (c) { return (c.mon || 'U$S') !== cf.mon; }).length, d = k && cotDia(), p = U.filter(function (c) { return c.sinCie; }).length;
    if (S && U.some(function (c) { return alqLlevado(c, cf); })) L.push('Los contratos en pesos están llevados a hoy con la inflación (INDEC) hasta ' + merMes(S.f) + '.');
    if (k) L.push('Los valores en ' + (cf.mon === '$' ? 'dólares' : 'pesos') + ' se pasaron a ' + (cf.mon === '$' ? 'pesos' : 'dólares') + ' con el dólar oficial de ' + money(d.v, '$') + (d.f ? ' (' + dmy(d.f) + ')' : '') + '.');
    if (p) L.push(p === 1 ? 'De una alquilada se tomó el último precio publicado.' : 'De ' + p + ' alquiladas se tomó el último precio publicado.');
    return L;
  }
  tasConf = (function (o) { return function (t) { var c = o.apply(this, arguments); if (tasAlq(t)) { c.alq = 1; c.mon = tasMon(t); c.act = c.act !== false; } return c; }; })(tasConf);
  compUSD = (function (o) { return function (c, cf) { return cf && cf.alq ? alqVal(c, cf) : o(c); }; })(compUSD);
  /* un aviso de venta no sirve para comparar alquileres: se nota por el precio */
  function alqEsVenta(c) { return c.op === 'a' && +c.precio > ((c.mon || 'U$S') === '$' ? 1e8 : 3e4); }
  FALTA_TXT.venta = 'Parece un precio de venta. Corregilo con «Editar» o borralo';
  compFalta = (function (o) { return function (c) { var f = o(c); return !f && alqEsVenta(c) ? 'venta' : f; }; })(compFalta);
  /* un alquiler publicado envejece antes: a los tres meses ya es mucho tiempo */
  compSem = (function (o) { return function (c) { if (c.op !== 'a' || (c.sem && SEM[c.sem]) || c.estado === 'vendida') return o(c); var m = compMeses(c); return m != null && m >= 3 ? 'rojo' : 'amarillo'; }; })(compSem);

  /* ----- los contratos cerrados ----- */
  var ALQ_FQ = { propia: 'Captación propia', 'propia-st': 'Propia (sin Tokko)', busqueda: 'Búsqueda (captación de otra inmobiliaria)', 'propia-sc': 'Captación propia (sin cierre cargado)', 'propia-otro': 'Captación propia, la alquiló otro' };
  /* «Nuñez», «Núñez» y «CABA», «Caba» son una sola en el filtro */
  function locUna(n) { var c = locCanon(n); return c ? c.n : norm(n) === 'caba' ? 'CABA' : String(n || '').trim().replace(/^./, function (x) { return x.toUpperCase(); }); }
  function alquiladosDB() { return mientras('alquilados', alqArma); }
  function alqArma() {
    var R = [], ya = {};
    cReal().forEach(function (c) {
      if (c.operacion !== 'alquiler' || !(+c.valor || +c.alqMes)) return; var cp = capOf(c.tokko), pr = propOf(c), M = alqMensual(c), P = alqPub(c); if (cp) ya[cp.id] = 1;
      R.push({ k: 'c' + c.id, cid: c.id, fuente: cp ? 'propia' : c.puntas === 'comprador' || c.refOut ? 'busqueda' : 'propia-st', fecha: c.fecha || '', dir: c.direccion || '', loc: c.localidad || (cp && cp.loc) || '', tipo: pr.tipo || '', amb: pr.amb || null, m2: propM2(pr), M: M, P: P,
        neg: M && P && M.mon === P.mon && (M.s === 'si' || M.s === 'pub') && Math.abs(M.v / P.v - 1) < 0.5 ? M.v / P.v - 1 : null, dias: cp && !capAntes(cp) ? Math.max(0, Math.round((new Date(c.fecha) - new Date(validDate(String(cp.alta || '').slice(0, 10)) || cp.primeraVez)) / 864e5)) : null, ase: cParts(c).map(function (x) { return x.id; }) });
    });
    G.captaciones.forEach(function (p) {
      if (ya[p.id] || p.estado !== 'baja') return; var o = alqOpDe(p.ops), r = o && capResultado(p); if (!o || (r !== 'alquilada' && !(r === 'otro' && !capVenta(p)))) return;
      R.push({ k: 'p' + p.id, pid: p.id, fuente: r === 'otro' ? 'propia-otro' : 'propia-sc', fecha: p.baja || '', dir: p.dir || p.titulo || '', loc: p.loc || '', tipo: p.tipo || '', amb: p.amb || null, m2: capM2(p), M: null, P: { v: +o.precio, mon: o.mon || '$' }, neg: null, dias: capDiasOk(p), ase: [capAse(p)].filter(Boolean) });
    });
    return R.sort(function (a, b) { return String(b.fecha) < String(a.fecha) ? -1 : 1; });
  }
  /* lo que valdría hoy: { v, mon }. Si no hay contrato, el último precio publicado; null si no se puede llevar a hoy */
  function alqHoy(v) { var x = v.M || v.P, f; if (!x) return null; if (x.mon !== '$') return { v: x.v, mon: x.mon }; f = alqSerie() ? alqFactor(v.fecha) : 1; return f == null ? null : { v: x.v * f, mon: '$' }; }
  function alqSinConf(v) { return !!v.M && v.M.s === 'est'; }

  /* ----- la base para el ACM ----- */
  var TBA = null, alqOn = 0;
  function alqOye() {
    if (alqOn || !aseLive() || !tfDb()) return; alqOn = 1;
    try { tfDb().collection('tasbase').doc('alquiler').onSnapshot(function (d) { TBA = dbEx(d) ? clone(d.data() || {}) : { items: [] }; tasAseRefresh(); }, function () { TBA = TBA || { items: [] }; }); } catch (e) { alqOn = 0; }
  }
  function alqBaseItems() {
    if (aseLive()) return ((TBA && TBA.items) || []).map(function (x) { return Object.assign({}, x); });
    return mientras('alqBase', function () {
      var L = [];
      alquiladosDB().forEach(function (v) {
        if (alqSinConf(v)) return; var x = v.M || v.P, cie = v.cid && gGet('cierres', v.cid); if (!x) return;
        var c = { key: v.k, op: 'a', src: 'base-v', dir: v.dir, loc: v.loc, tipo: v.tipo, amb: v.amb, m2c: v.m2, precio: Math.round(x.v), mon: x.mon, estado: 'vendida', fecha: v.fecha, meses: v.M && v.M.m || null, sinCie: v.M ? null : 1, lat: cie && cie.geo ? cie.geo.lat : null, lng: cie && cie.geo ? cie.geo.lng : null, publica: 'Coldwell Banker Juntos', pubPrecio: v.M && v.P ? v.P.v : null, pubMon: v.M && v.P ? v.P.mon : null,
          nota: 'Alquilada ' + dmy(v.fecha) + (v.M ? (v.M.m ? ' · contrato de ' + v.M.m + ' meses' : '') + (v.P ? ' · publicada en ' + money(v.P.v, v.P.mon) : '') : ' · precio publicado') };
        hisLlena(c); L.push(c);
      });
      capAct().forEach(function (p) {
        var o = alqOpDe(p.ops); if (!o) return;
        L.push({ key: 'a' + p.id, op: 'a', src: 'base-a', dir: p.dir || p.titulo, titulo: p.titulo || '', loc: p.loc, tipo: p.tipo, amb: p.amb, m2c: p.supCub || p.sup, m2t: p.supTot, precio: +o.precio, mon: o.mon || '$', estado: 'publicada', url: p.url, fecha: String(p.alta || '').slice(0, 10), lat: p.lat, lng: p.lng, nota: 'Captación ' + (p.ref || '') + ' · ' + aseName(capAse(p)), fotos: (p.fotos || (p.foto ? [p.foto] : [])).slice(0, 4), antig: p.antig || null, desc: p.desc || '', publica: 'Coldwell Banker Juntos' });
      });
      return L;
    }).map(function (x) { return Object.assign({}, x); });
  }
  /* la oficina la deja lista para los asesores, igual que la de venta */
  var tbaUlt = '', tbaT = null;
  function tbaSync() {
    if (window.ASE_MODE || !gDb || !canGestion() || tbaT || !gReady.captaciones || !gReady.cierres || !gReady.asesores || !G.asesores.some(function (a) { return a.acceso; })) return;
    tbaT = setTimeout(function () {
      tbaT = null; var o, js;
      try {
        o = { v: 1, items: alqBaseItems().filter(venNuestra).map(function (c) { var x = {}; ['key', 'op', 'src', 'dir', 'titulo', 'loc', 'tipo', 'amb', 'm2c', 'm2t', 'precio', 'mon', 'estado', 'url', 'fecha', 'meses', 'sinCie', 'exp', 'lat', 'lng', 'nota', 'fotos', 'antig', 'dorm', 'banos', 'cap', 'desc', 'publica', 'pubPrecio', 'pubMon'].forEach(function (k) { if (c[k] != null && c[k] !== '') x[k] = k === 'desc' ? String(c[k]).slice(0, 400) : c[k]; }); return x; }) }; js = JSON.stringify(o);
        while (js.length > 900000 && o.items.length > 50) { o.items = o.items.slice(0, Math.floor(o.items.length * 0.8)); js = JSON.stringify(o); }
        if (js === tbaUlt) return; tbaUlt = js; o = JSON.parse(js); o.t = new Date().toISOString(); gDb.collection('tasbase').doc('alquiler').set(o).catch(function () { tbaUlt = ''; });
      } catch (e) { tbaUlt = ''; console.error(e); }
    }, 5000);
  }
  gRefresh = (function (o) { return function () { var r = o.apply(this, arguments); try { tbaSync(); } catch (e) {} return r; }; })(gRefresh);

  /* ----- Captaciones: ventas y alquileres por separado, en «Vendidos y alquilados» y en «Valores por m²» ----- */
  function alqChips() {
    return el('div', { class: 'onb-chips alq-ch', role: 'group', 'aria-label': 'Operación' }, [['', 'Ventas'], ['a', 'Alquileres']].map(function (x) { var on = (gF.vdOp || '') === x[0]; return el('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), text: x[1], onclick: function () { gF.vdOp = x[0]; gF.vdL = ''; gF.vdF = ''; gF.vdAll = false; gRenderView(); } }); }));
  }
  vendidosView = (function (o) { return function () { return [alqChips()].concat(gF.vdOp === 'a' ? alquiladosView() : o.apply(this, arguments)); }; })(vendidosView);
  m2Section = (function (o) { return function (L) { return el('div', { class: 'alq-m2' }, alqChips(), gF.vdOp === 'a' ? alqM2Sec() : o.apply(this, arguments)); }; })(m2Section);
  function alqNota() { var S = alqSerie(); return S ? 'En pesos, a valor de hoy: cada contrato se actualiza con la inflación (INDEC) desde el mes en que se firmó hasta ' + merMes(S.f) + '.' : 'No se pudo leer la inflación: los contratos en pesos figuran con el valor del mes en que se firmaron.'; }
  function alquiladosView() {
    alqDatos(); var all = alquiladosDB(), y = gF.vdY || '', LO = {}, YY = {}, q = norm(gF.vdQ || ''); all.forEach(function (v) { if (v.loc) LO[locUna(v.loc)] = 1; if (v.fecha) YY[String(v.fecha).slice(0, 4)] = 1; });
    var L = all.filter(function (v) { return !(y && String(v.fecha).slice(0, 4) !== y) && !(gF.vdL && locUna(v.loc) !== gF.vdL) && !(gF.capT && v.tipo !== gF.capT) && !(gF.vdF && v.fuente !== gF.vdF) && !(gF.vdM2 && !v.m2) && !(q && norm([v.dir, v.loc, v.tipo].join(' ')).indexOf(q) < 0); });
    var ng = L.map(function (v) { return v.neg; }).filter(function (x) { return x != null; }), H = L.filter(function (v) { return v.m2 >= 15 && v.M && !alqSinConf(v); }).map(function (v) { var h = alqHoy(v); return h ? { mon: h.mon, v: h.v / v.m2 } : null; }).filter(Boolean), P = H.filter(function (h) { return h.mon === '$'; }).map(function (h) { return h.v; }), D = H.filter(function (h) { return h.mon !== '$'; }).map(function (h) { return h.v; });
    var sm = all.filter(function (v) { return !v.m2; }).length, sd = alqSinDur().length, tools = el('div', { class: 'onb-tools' },
      searchBox(gF.vdQ, 'Buscar dirección o localidad', function (v) { gF.vdQ = v; keepFocusRender(function () { gRenderView(); }); }),
      selectEl('Año', [['', 'Todos los años']].concat(Object.keys(YY).sort().reverse().map(function (k) { return [k, k]; })), y, function (v) { gF.vdY = v; gRenderView(); }),
      selectEl('Localidad', [['', 'Todas las localidades']].concat(Object.keys(LO).sort().map(function (k) { return [k, k]; })), gF.vdL || '', function (v) { gF.vdL = v; gRenderView(); }),
      selectEl('Tipo', [['', 'Todos los tipos']].concat(PROP_TIPOS.map(function (t) { return [t, t]; })), gF.capT || '', function (v) { gF.capT = v; gRenderView(); }),
      selectEl('Origen', [['', 'Todos los orígenes']].concat(Object.keys(ALQ_FQ).map(function (k) { return [k, ALQ_FQ[k]]; })), gF.vdF || '', function (v) { gF.vdF = v; gRenderView(); }),
      el('label', { class: 'check sm' }, (function () { var cb = el('input', { type: 'checkbox' }); cb.checked = !!gF.vdM2; cb.addEventListener('change', function () { gF.vdM2 = cb.checked; gRenderView(); }); return cb; })(), 'Solo con m²'),
      el('button', { type: 'button', class: 'btn ghost', text: 'Exportar CSV', onclick: function () { alqCSV(L); } }));
    return [
      el('div', { class: 'kpis' }, kpi('Alquilados en la base', String(L.length), L.filter(function (v) { return v.fuente === 'busqueda'; }).length + ' por búsquedas'),
        kpi('Por m² y por mes', P.length ? alqM2T(avg(P), '$') : D.length ? alqM2T(avg(D), 'U$S') : '–', P.length ? P.length + (P.length === 1 ? ' contrato' : ' contratos') + ' en pesos, a valor de hoy' + (D.length ? '. En dólares, ' + alqM2T(avg(D), 'U$S') : '') : D.length ? D.length + ' en dólares' : 'Se calcula con los m² y la duración'),
        kpi('Negociación promedio', ng.length ? (avg(ng) > 0 ? '+' : '') + pctTxt(avg(ng), 1) : '–', ng.length + ' con precio publicado y de cierre'),
        kpi('Sin m²', String(sm), sm ? 'Completalos en cada cierre para sumarlos al m²' : 'Todo completo')),
      sd && canGestion() ? el('div', { class: 'banner-lite warn alq-sd' }, el('span', { text: (sd === 1 ? 'A 1 contrato le falta' : 'A ' + sd + ' contratos les falta') + ' la duración, así que no se sabe cuánto se paga por mes. Los que figuran con «a confirmar» no se usan en los ACM.' }), el('button', { type: 'button', class: 'btn sm-btn', text: 'Confirmar la duración', onclick: function () { alqDurTodas(); } })) : null, tools,
      L.length ? el('div', { class: 'mx-wrap' }, el('table', { class: 'g-rank g-vend' }, el('thead', {}, el('tr', {}, ['Fecha', 'Dirección', 'Localidad', 'Tipo', 'm²', 'Publicado', 'Por mes', 'Hoy', 'Por m²', 'Origen'].map(function (h) { return el('th', { scope: 'col', text: h }); }))),
        el('tbody', {}, L.slice(0, gF.vdAll ? 5000 : 150).map(function (v) {
          var M = v.M, h = alqHoy(v), e = alqSinConf(v);
          return el('tr', { class: v.cid ? 'clk' : '', onclick: v.cid ? function () { openCie(v.cid); } : null, title: v.cid ? 'Abrir el cierre' : '' }, el('td', { text: dmy(v.fecha) }), el('th', { scope: 'row', text: v.dir || '–' }), el('td', { text: v.loc || '–' }), el('td', { text: v.tipo || '–' }), el('td', { class: v.m2 ? '' : 'warn', text: v.m2 ? String(v.m2) : 'falta' }),
            el('td', { text: v.P ? money(v.P.v, v.P.mon) : '–' }), el('td', {}, M ? [el('span', { text: (e ? '≈ ' : '') + money(M.v, M.mon) }), el('span', { class: 'sm his-q', text: M.s === 'uno' ? 'Está cargado un solo mes: revisalo' : (M.m ? M.m + ' meses' : '') + (e ? ', a confirmar' : '') })] : '–'), el('td', { text: h && M ? (e ? '≈ ' : '') + money(h.v, h.mon) : '–' }), el('td', { text: h && v.m2 && !e ? alqM2T(h.v / v.m2, h.mon) : '–' }), el('td', { class: 'sm' }, ALQ_FQ[v.fuente] || '', el('span', { class: 'sm his-q', text: hisTx(hisDeV(v)) })));
        })))) : el('p', { class: 'hint', text: 'No hay alquileres con ese filtro.' }),
      L.length ? el('p', { class: 'sm alq-n', text: alqNota() + ' Los temporarios no están incluidos.' }) : null,
      L.length > 150 && !gF.vdAll ? el('button', { type: 'button', class: 'btn ghost', text: 'Ver los ' + L.length, onclick: function () { gF.vdAll = true; gRenderView(); } }) : null];
  }
  async function alqCSV(L) {
    function n(x, d) { return x == null || !isFinite(x) ? '' : String(d ? x.toFixed(d) : Math.round(x)).replace('.', ','); }
    var R = [['Fecha', 'Dirección', 'Localidad', 'Tipo', 'Ambientes', 'm2', 'Moneda', 'Publicado por mes', 'Moneda publicado', 'Alquiler por mes', 'Meses', 'Duración', 'Por mes a hoy', 'Por m2 a hoy', 'Negociación %', 'Días publicada', 'Origen', 'Asesores']].concat(L.map(function (v) {
      var M = v.M, h = M && alqHoy(v); return [dmy(v.fecha), v.dir, v.loc, v.tipo, v.amb || '', v.m2 || '', M ? M.mon : '', v.P ? n(v.P.v) : '', v.P ? v.P.mon : '', M ? n(M.v) : '', M && M.m ? M.m : '', M ? { si: 'cargada', pub: 'según el aviso', uno: 'un solo mes', est: 'a confirmar' }[M.s] : '', h ? n(h.v) : '', h && v.m2 ? n(h.v / v.m2, h.mon === '$' ? 0 : 2) : '', v.neg != null ? n(v.neg * 100, 1) : '', v.dias != null ? v.dias : '', ALQ_FQ[v.fuente] || '', (v.ase || []).map(aseName).join(' / ')]; }));
    await saveFile('alquilados-' + todayStr() + '.csv', new Blob(['\ufeff' + R.map(function (r) { return r.map(function (x) { return csvCell(String(x)); }).join(';'); }).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  }
  function alqM2Sec() {
    alqDatos(); var T = {}, g = {}, tp = gF.capT || ''; PROP_TIPOS.forEach(function (t) { T[t] = 1; });
    function grp(k) { k = k || 'Sin localidad'; var it = listFind('localidades', k), l = it ? it.n : k, x = norm(l); return g[x] || (g[x] = { loc: l, n: 0, act: [], cie: [], neg: [], dias: [], a: 0 }); }
    function pes(v, mon) { return mon === '$' ? v : v * cotDia().v; }
    capAct().forEach(function (p) { var o = alqOpDe(p.ops), m = capM2(p); if (!o || (tp && p.tipo !== tp)) return; var x = grp(p.loc); x.a++; if (m >= 15) x.act.push(pes(+o.precio, o.mon || '$') / m); });
    alquiladosDB().forEach(function (v) { if (tp && v.tipo !== tp) return; var x = grp(v.loc), h = v.M && !alqSinConf(v) && alqHoy(v); x.n++; if (h && v.m2 >= 15) x.cie.push(pes(h.v, h.mon) / v.m2); if (v.neg != null) x.neg.push(v.neg); if (v.dias != null) x.dias.push(v.dias); });
    var R = Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return b.a + b.n - a.a - a.n; }); function f(A) { var v = avg(A); return v == null ? '–' : money(v, '$'); }
    return el('section', { class: 'g-sec g-card' }, el('div', { class: 'g-card-h' }, el('h3', { class: 'g-sec-h', text: 'Alquileres por m² y por mes' }), selectEl('Tipo', [['', 'Todos los tipos']].concat(Object.keys(T).sort().map(function (t) { return [t, t]; })), tp, function (v) { gF.capT = v; gRenderView(); })),
      el('p', { class: 'sm', text: alqNota() + ' Los que están en dólares se pasan a pesos con el dólar oficial de hoy (' + money(cotDia().v, '$') + ').' }),
      R.length ? el('div', { class: 'mx-wrap' }, el('table', { class: 'g-rank' }, el('thead', {}, el('tr', {}, ['Localidad', 'Publicadas', '$/m² publicado', 'Alquiladas', '$/m² de cierre', 'Negociación', 'Días hasta alquilar'].map(function (h) { return el('th', { scope: 'col', text: h }); }))),
        el('tbody', {}, R.map(function (r) { var n = avg(r.neg); return el('tr', {}, el('th', { scope: 'row', text: r.loc }), el('td', { text: String(r.a) }), el('td', { text: f(r.act) }), el('td', { text: String(r.n) }), el('td', { text: f(r.cie) }), el('td', { text: n == null ? '–' : (n > 0 ? '+' : '') + pctTxt(n, 1) }), el('td', { text: r.dias.length ? Math.round(avg(r.dias)) + ' d' : '–' })); })))) : el('p', { class: 'hint', text: 'Todavía no hay datos suficientes.' }));
  }

  /* ----- la duración que falta, todas juntas ----- */
  function alqDurTodas() {
    var L = alqSinDur().sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; }).map(function (c) { var M = alqMensual(c) || { m: 24, s: 'est' }; return { c: c, m: M.s === 'uno' ? 0 : M.m, s: M.s, no: 0 }; }), B = el('button', { type: 'button', class: 'btn primary', onclick: function () { closeModal(true); } });
    function cuenta() { var n = L.filter(function (x) { return x.m || x.no; }).length; B.textContent = n === 1 ? 'Guardar 1' : 'Guardar las ' + n; B.disabled = !n; }
    function fila(x) {
      var c = x.c, V = +c.valor || 0, mon = c.moneda || 'U$S', P = alqPub(c), C = [12, 24, 36].concat([12, 24, 36].indexOf(x.m) < 0 && x.m ? [x.m] : []), r = el('div', { class: 'alq-d' }), i = el('input', { type: 'text', inputmode: 'numeric', placeholder: 'Otra', 'aria-label': 'Otra duración, en meses, para ' + (c.direccion || ''), class: 'alq-di' });
      function pinta() {
        r.classList.toggle('no', !!x.no);
        r.replaceChildren(el('div', { class: 'alq-dq' }, el('b', { text: dirCorta(c.direccion || 'Sin dirección') }), el('span', { class: 'sm', text: [dmy(c.fecha), cParts(c).map(function (y) { return aseName(y.id); }).join(' y '), V ? 'total ' + money(V, mon) : ''].filter(Boolean).join(' · ') }),
          x.s === 'pub' ? el('span', { class: 'tag ok', text: 'Coincide con el aviso: ' + money(P.v, P.mon) }) : x.s === 'uno' ? el('span', { class: 'tag warn', text: 'El valor cargado parece el de un solo mes' }) : P ? el('span', { class: 'tag muted', text: 'Publicada en ' + money(P.v, P.mon) }) : null),
          el('div', { class: 'alq-dc', role: 'group', 'aria-label': 'Meses del contrato' }, C.map(function (m) { return el('button', { type: 'button', class: 'chip alq-m' + (x.m === m && !x.no ? ' on' : ''), 'aria-pressed': String(x.m === m && !x.no), onclick: function () { x.m = m; x.no = 0; pinta(); cuenta(); } }, el('b', { text: m + ' meses' }), V ? el('span', { text: money(V / m, mon) + ' por mes' }) : null); }), i,
            el('button', { type: 'button', class: 'linkbtn', text: x.no ? 'Sí aplica' : 'No aplica', title: 'Si no es un contrato por meses, o fue por temporada', onclick: function () { x.no = x.no ? 0 : 1; pinta(); cuenta(); } })));
      }
      i.addEventListener('change', function () { var m = Math.round(numIn(i.value) || 0); if (m > 0 && m < 121) { x.m = m; x.no = 0; if (C.indexOf(m) < 0) C = C.slice(0, 3).concat([m]); i.value = ''; pinta(); cuenta(); } }); pinta(); return r;
    }
    var np = L.filter(function (x) { return x.s === 'pub'; }).length, cu = el('div', { class: 'alq-dl' }, L.map(fila)); cuenta();
    return showModal('¿De cuántos meses es cada contrato?', el('div', { class: 'field' }, el('p', { class: 'sm', text: 'Con eso se sabe cuánto se paga por mes: el alquiler sirve como comparable y, 90 días antes de que venza, le avisamos al asesor. ' +
      (np === L.length ? 'Dejé marcada la que coincide con el precio del aviso.' : np ? 'Dejé marcada la más probable: en ' + np + ' coincide con el precio del aviso y en el resto es la que da un número redondo por mes, así que revisalas.' : 'Dejé marcada la que da un número redondo por mes: revisalas antes de guardar.') }), cu), [
      el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), B]).then(function (ok) {
      if (!ok) return; var n = 0; L.forEach(function (x) { if (x.no) gUpd('cierres', x.c.id, { sinDur: true }); else if (x.m) { gUpd('cierres', x.c.id, { meses: x.m }); n++; } }); toast(n === 1 ? 'Guardada la duración de 1 contrato.' : 'Guardada la duración de ' + n + ' contratos.'); gRenderView();
    });
  }

  /* ----- la tasación: venta o alquiler ----- */
  function alqElige(t) {
    var A = tasAlq(t); function ch(tx, on, fn) { return el('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(!!on), text: tx, onclick: on ? null : fn }); }
    function mon(m) { gUpd('tasaciones', t.id, { mon: m, valorFinal: null, pubFinal: null, m2man: null }); gFill(); }
    function gr(l, B) { return el('div', { class: 'alq-g', role: 'group', 'aria-label': l }, el('span', { class: 'alq-l', text: l }), B); }
    return el('div', { class: 'alq-el' }, gr('Se tasa para', [ch('Venta', !A, function () { alqPasa(t.id, ''); }), ch('Alquiler', A, function () { alqPasa(t.id, 'alquiler'); })]),
      A ? gr('El valor, en', [ch('Pesos', tasMon(t) === '$', function () { mon('$'); }), ch('Dólares', tasMon(t) !== '$', function () { mon('U$S'); })]) : null);
  }
  async function alqPasa(id, op, callado) {
    var t = gGet('tasaciones', id), C = (t && t.comps) || [], a = { op: t.op || '', mon: t.mon || '', comps: C, autoC: t.autoC || 0, valorFinal: t.valorFinal || null, pubFinal: t.pubFinal || null, m2man: t.m2man || null };
    if (C.length && !(await confirmBox(op ? '¿Pasarla a alquiler?' : '¿Pasarla a venta?', (C.length === 1 ? 'El comparable que elegiste es de ' : 'Los ' + C.length + ' comparables que elegiste son de ') + (op ? 'venta' : 'alquiler') + ' y no ' + (C.length === 1 ? 'sirve' : 'sirven') + '. Los datos del inmueble quedan.', op ? 'Pasar a alquiler' : 'Pasar a venta', false))) return;
    gUpd('tasaciones', id, { op: op, mon: op ? '$' : '', comps: [], autoC: 0, valorFinal: null, pubFinal: null, m2man: null }); gFill();
    if (!callado && (C.length || a.valorFinal || a.pubFinal)) undoToast(op ? 'Ahora es una tasación de alquiler.' : 'Ahora es una tasación de venta.', function () { gUpd('tasaciones', id, a); gFill(); });
  }
  tasInm = (function (o) { return function (t) { var r = o.apply(this, arguments), p = $('#gpBody .g-pane'); if (p) p.prepend(alqElige(t)); return r; }; })(tasInm);
  function alqFiltro() {
    var n = G.tasaciones.filter(tasAlq).length; if (!n) { if (gF.tasOp) { gF.tasOp = ''; setTimeout(gRenderView, 0); } return null; }
    return el('div', { class: 'onb-chips', role: 'group', 'aria-label': 'Operación' }, [['', 'Todas'], ['v', 'De venta'], ['a', 'De alquiler']].map(function (x) { var on = (gF.tasOp || '') === x[0]; return el('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), text: x[1], onclick: function () { gF.tasOp = x[0]; gRenderView(); } }); }));
  }
  function alqResumen(t, r) {
    var s = t.s || {}, cf = r.cf; return ['Tasación de alquiler · ' + (s.dir || '') + (s.loc ? ', ' + s.loc : ''), sujetoTxt(s), 'Alquiler estimado: ' + (r.valorF ? tasV(t, r.valorF) + ', sin expensas' : '–') + (r.lo && r.hi ? ' (rango ' + money(r.lo, cf.mon) + ' – ' + money(r.hi, cf.mon) + ')' : ''),
      r.pubF !== r.valorF ? 'Para publicar: ' + (r.pubF ? tasV(t, r.pubF) : '–') : '', 'Base: ' + r.n + (r.n === 1 ? ' comparable' : ' comparables') + (r.base ? ' · ' + tasM2(cf, r.base) + '/m²' : ''), alqComo(t, cf).join(' ')].filter(Boolean).join('\n');
  }
  /* si en Tokko está solo en alquiler, la tasación es de alquiler */
  tasDeCap = (function (o) { return function (t, p) { var r = o.apply(this, arguments), x = gGet('tasaciones', t.id); if (x && !tasAlq(x) && !(x.comps || []).length && !capVenta(p) && alqOpDe(p.ops)) { alqPasa(t.id, 'alquiler', 1); toast('Traje los datos de ' + dirPub(p.dir || '') + ' desde Tokko. Como está en alquiler, la tasación es de alquiler.'); } return r; }; })(tasDeCap);
  fillTas = (function (o) { return function () {
    var t = gRec(); if (tasAlq(t)) { alqOye(); alqDatos(); } var r = o.apply(this, arguments);
    try { var s = $('#gpSub'); if (tasAlq(t) && s && !s.querySelector('.alq-t')) s.prepend(el('span', { class: 'tag blue alq-t', text: 'Alquiler' })); } catch (e) { console.error(e); } return r;
  }; })(fillTas);
  tasAdd = (function (o) { return function (t, L) { if (tasAlq(gGet('tasaciones', t.id) || t)) (L || []).forEach(function (c) { c.op = 'a'; }); return o.apply(this, arguments); }; })(tasAdd);
  /* arriba de los comparables elegidos: si los contratos viejos se llevan a hoy */
  tasComp = (function (o) { return function (t) {
    var r = o.apply(this, arguments); t = gGet('tasaciones', t.id) || t; if (!tasAlq(t)) return r;
    try {
      var cf = tasConf(t), S = alqSerie(), F = Array.prototype.slice.call(document.querySelectorAll('#gpBody .tas-filt')).filter(function (x) { return /Coef\./.test(x.textContent); })[0], cb = el('input', { type: 'checkbox' }); if (!F) return r; cb.checked = cf.act;
      cb.addEventListener('change', function () { gUpd('tasaciones', t.id, { cfg: Object.assign({}, (gGet('tasaciones', t.id) || t).cfg || {}, { act: cb.checked }) }); gFill(); });
      F.append(el('label', { class: 'check sm alq-ac' }, cb, S ? 'Llevar a hoy los contratos en pesos, con la inflación hasta ' + merMes(S.f) : 'Llevar a hoy los contratos en pesos, con la inflación'));
      if (S || !cf.act) return r; F.after(el('p', { class: 'sm warn', text: 'Todavía no se pudo leer la inflación: los contratos figuran con el valor del mes en que se firmaron.' }));
    } catch (e) { console.error(e); } return r;
  }; })(tasComp);
  /* la columna «Por mes» de los elegidos: el del contrato o el del aviso, que se puede corregir, y cuánto es hoy en la moneda del informe */
  function alqCelda(c, cf, inp) {
    var u = compUSD(c, cf), otra = (c.mon || 'U$S') !== cf.mon || alqLlevado(c, cf);
    return el('span', { class: 'alq-p' }, el('span', {}, (c.mon || 'U$S') + ' ', inp), u && otra ? el('span', { class: 'sm', text: 'hoy ' + money(u, cf.mon) }) : +c.precio && !u ? el('span', { class: 'sm warn', text: 'No se pudo llevar a hoy' }) : null, +c.exp ? el('span', { class: 'sm', text: 'más ' + money(c.exp, '$') + ' de expensas' }) : null);
  }

  /* ----- el informe ----- */
  ACM_DEF.queEsA = 'Es un estudio que compara tu propiedad con otras de similares características alquiladas y en alquiler en la zona.'; ACM_DEF.condA = []; ACM_DEF.docsA = [];
  var ALQ_SEM = [['verde', 'Alquiladas', 'Lo que se está pagando en la zona. Es el valor de referencia.'], ['amarillo', 'Publicadas en competencia', 'Se ofrecen hoy: son las que van a comparar con la tuya.'], ['rojo', 'Mucho tiempo publicadas', 'Llevan tres meses o más sin alquilarse: piden más de lo que se paga.']];
  function alqViejas(n, de, prom) { return n + ' de las ' + de + ' publicadas ' + (n === 1 ? 'lleva' : 'llevan') + ' 3 meses o más en el mercado (en promedio, ' + (de === 1 ? 'lleva ' : 'las publicadas llevan ') + prom + (prom === 1 ? ' mes' : ' meses') + '). Si no se ' + (n === 1 ? 'alquiló' : 'alquilaron') + ' en ese tiempo, ' + (n === 1 ? 'pide' : 'piden') + ' más de lo que los inquilinos están dispuestos a pagar: ' + (n === 1 ? 'no es' : 'no son') + ' una referencia de valor, sino la competencia que hay que superar.'; }
  /* el signo de la moneda va en el mismo renglón que el número */
  function pesoJunto(L) { for (var i = 0; i < L.length - 1; i++) { var m = /^(.*?)\s*(U\$S|\$)$/.exec(L[i]); if (m) { L[i] = m[1]; L[i + 1] = m[2] + ' ' + L[i + 1]; } } return L; }
  /* abajo del valor, en la ficha: de dónde sale */
  function alqBajo(c, cf) {
    var o = (c.mon || 'U$S') !== cf.mon || alqLlevado(c, cf), p = money(+c.precio, c.mon || 'U$S');
    if (c.sinCie) return 'Por mes. Último publicado: ' + p; if (c.estado === 'vendida') return o ? 'Por mes, a hoy. Contrato: ' + p + (c.fecha ? ', ' + merMes(c.fecha, 1).toLowerCase() : '') : 'Por mes' + (c.meses ? ', contrato de ' + c.meses + ' meses' : ', según el contrato');
    return o ? 'Por mes. Publicada en ' + p : 'Por mes, según el aviso';
  }

  /* ----- leer avisos de alquiler ----- */
  var ALQ_X = 0, ALQ_IA = '\n\nEs para una tasación de ALQUILER. "precio" es el alquiler por mes, sin las expensas, en la moneda del aviso. Agregá a cada comparable "expensas": las expensas por mes en pesos, o null. En "estado" usá "publicada" o "alquilada". Si el aviso es de venta, no lo incluyas.';
  function alqLeyendo() { return !!ALQ_X || (gOpen && gOpen.t === 'tas' && tasAlq(gGet('tasaciones', gOpen.id))); }
  aiRun = (function (o) { return function (c, tools) {
    if (alqLeyendo()) { if (typeof c === 'string' && c.indexOf(COMP_SCHEMA) >= 0) c = c.split('avisos de VENTA').join('avisos de ALQUILER') + ALQ_IA; else if (Array.isArray(c)) c = c.map(function (p) { return p && p.type === 'text' && String(p.text).indexOf(COMP_SCHEMA) >= 0 ? Object.assign({}, p, { text: p.text + ALQ_IA }) : p; }); } return o.call(this, c, tools);
  }; })(aiRun);
  /* sin IA: el alquiler y las expensas, del texto del aviso */
  function alqLeeTx(tx) {
    var R = /(U\$S|US\$|USD|u\$s|\$)\s*(\d[\d.]*)/g, m, L = [], E = null;
    while ((m = R.exec(tx))) {
      var v = +m[2].replace(/\.+$/, '').replace(/\./g, ''), mon = m[1] === '$' ? '$' : 'U$S', a = tx.slice(Math.max(0, m.index - 26), m.index), d = tx.slice(R.lastIndex, R.lastIndex + 16), ex = /expensas?\s*:?\s*(?:de\s*)?[^\d]{0,8}$/i.test(a) || /^\s*(?:de\s+)?(?:\+\s*)?expensas/i.test(d);
      if (ex) { if (E == null && mon === '$' && v >= 1000) E = v; continue; } if (mon === '$' ? v >= 5e4 && v <= 1e8 : v >= 80 && v <= 3e4) L.push({ v: v, mon: mon, al: /alquiler[^.\n]{0,20}$/i.test(a) });
    }
    var x = L.filter(function (y) { return y.al; })[0] || L[0]; return { precio: x ? x.v : null, mon: x ? x.mon : '$', exp: E };
  }
  compDeTexto = (function (o) { return function (a) {
    var c = o.apply(this, arguments); if (!alqLeyendo()) return c; if ((c._strong || []).indexOf('precio') >= 0 && !alqEsVenta({ op: 'a', precio: c.precio, mon: c.mon })) return c;
    var x = alqLeeTx(String(a.texto || '')); if (x.precio) { c.precio = x.precio; c.mon = x.mon; } if (x.exp) c.exp = x.exp; return c;
  }; })(compDeTexto);
  compDeCopiado = (function (o) { return async function () { var t = tasActiva(); ALQ_X = tasAlq(t && gGet('tasaciones', t)) ? 1 : 0; try { return await o.apply(this, arguments); } finally { ALQ_X = 0; } }; })(compDeCopiado);
  /* el aviso va a la que se elige, y queda como la activa: así se lee como lo que es */
  tasElegir = (function (o) { return async function () { var id = await o.apply(this, arguments); if (id) try { localStorage.setItem('juntos-tas-activa', id); } catch (e) {} return id; }; })(tasElegir);

  /* ----- la comisión de un alquiler de vivienda de Capital: 4,15% del propietario y nada del inquilino -----
     Se propone al cargar una reserva o un cierre nuevos, mientras nadie haya tocado los porcentajes. Si deja de ser ese caso, vuelven los de siempre. */
  function alqPct() {
    var g = gOpen, d = g && !g.id && g.draft; if (!d || d.reservaId || window.ASE_MODE || !/^(res|cie)$/.test(g.t)) return;
    var cie = g.t === 'cie', L = cie ? null : JSON.parse(JSON.stringify(rLados(d))), va = d.operacion === 'alquiler' && (d.juris || jurisDe(d.localidad)) === 'CABA' && !/^(Local|Oficina|Cochera|Terreno)$/.test((d.prop || {}).tipo || '');
    if (va === !!g.alqP) return; var N = [+gConf.pctVend, +gConf.pctComp], C = [0.0415, 0], de = va ? N : C, a = va ? C : N, x = cie ? [d.pctVend, d.pctComp] : [L.v.pct, L.c.pct];
    if (!x.every(function (y, i) { return y == null || Math.abs(+y - de[i]) < 1e-9; })) return; g.alqP = va;
    if (cie) { d.pctVend = a[0]; d.pctComp = a[1]; } else { delete L.legacy; L.v.pct = a[0]; L.c.pct = a[1]; d.lados = L; }
  }
  gFill = (function (o) { return function () { try { alqPct(); } catch (e) { console.error('Comisión del alquiler', e); } return o.apply(this, arguments); }; })(gFill);
