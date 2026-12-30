  /* ===================== Mi plan: del objetivo a lo que hay que hacer cada semana =====================
     Se arma de atrás para adelante. Lo que se quiere facturar, dividido lo que entra por operación, da las operaciones; de ahí salen las reservas, las
     captaciones y los prelistings de un lado, las búsquedas y las visitas del otro, y todo eso en contactos por semana.
     Hay tres escenarios, porque cambian el Ticket Promedio, los honorarios de cada punta y cuántas operaciones se hacen a doble punta.
     Cada proporción sale de lo que hizo el asesor; si no alcanza, del promedio de la oficina, y si no, de la referencia. Se puede escribir otra.
       negocio/{ase}.pl               lo ve también la oficina: el objetivo que propone, el escenario elegido y los números que se cambiaron (JSON)
       relaciones/{ase}/cuenta/plan   los gastos y ahorros con los que calculó el objetivo: no los lee nadie más, tampoco la oficina
     El objetivo lo confirma la oficina y queda en asesores/{ase}.objetivos, como siempre. Los gastos son los de la planilla «Mis números». */
  var PLN_N = [['con', 'Conservador'], ['esp', 'Esperado'], ['opt', 'Optimista']], PLN_REF = { p: 150000, d: 0.2, s: 0.5, rc: 0.75, cv: 0.5, pr: 3, bo: 3, vr: 6, cr: 7 };
  var PLN = { y: 0, de: '', v: '', paso: 'p', ab: {}, g: null, ga: '', est: '', t: null };
  function plnTope(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function plnMas(v) { return Math.ceil(v - 1e-6); }
  function plnLee(aid) { return tkJson((gGet('negocio', aid) || {}).pl); }
  /* los años que tiene sentido mirar: cerca de fin de año, el que viene */
  function plnAnios() { var h = todayStr(), y = +h.slice(0, 4), m = +h.slice(5, 7), q = dayDiff(y + '-12-31'); return q <= 21 ? [y + 1] : m >= 10 ? [y, y + 1] : [y]; }
  function plnAnioDe() { var L = plnAnios(); return +todayStr().slice(5, 7) >= 11 ? L[L.length - 1] : L[0]; }

  /* ---------- de dónde salen los números ---------- */
  /* las ventas de un asesor, o las de toda la oficina: valor, qué parte del valor entró y qué puntas hizo cada uno */
  function plnVentas(aid, meses) {
    var hoy = todayStr(), d = addDaysStr(hoy, -Math.round(meses * 30.42)), L = [];
    cReal().forEach(function (c) {
      var v = cValorUSD(c), pv = +c.pctVend || 0, pc = +c.pctComp || 0, S = {}; if ((c.operacion || 'venta') !== 'venta' || !(v > 1000) || String(c.fecha) < d || String(c.fecha) > hoy) return;
      cParts(c).forEach(function (x) { if (x.id && (!aid || x.id === aid)) S[x.id] = 1; });
      Object.keys(S).forEach(function (id) { var b = cBruto(c) * cShare(c, id); if (b > 0) L.push({ v: v, k: b / v, pv: pv, pc: pc, q: c.puntas || '', dos: c.puntas === 'ambas' && b / v > (pv + pc || 0.06) * 0.75 }); });
    });
    return L;
  }
  function plnProm(L) {
    if (!L.length) return null; function pm(A) { return A.length ? A.reduce(function (t, x) { return t + x; }, 0) / A.length : 0; }
    var u = L.filter(function (x) { return !x.dos; }), dm = 1 - u.length / L.length, sv = pm(u.map(function (x) { return x.q === 'vendedor' ? 1 : x.q === 'comprador' ? 0 : 0.5; }));
    var o = { n: L.length, p: pm(L.map(function (x) { return x.v; })), k: pm(L.map(function (x) { return x.k; })), pv: pm(L.filter(function (x) { return x.pv > 0 && x.q !== 'comprador'; }).map(function (x) { return x.pv; })) || +gConf.pctVend || 0.03, pc: pm(L.filter(function (x) { return x.pc > 0 && x.q !== 'vendedor'; }).map(function (x) { return x.pc; })) || +gConf.pctComp || 0.04, s: u.length >= 4 ? plnTope(sv, 0.2, 0.8) : 0.5 };
    /* con descuentos, compartidas y referidos entra menos que el porcentaje cargado: la doble punta se acomoda para que el promedio dé lo que entró de verdad */
    var uno = o.s * o.pv + (1 - o.s) * o.pc, dos = o.pv + o.pc; o.d = plnTope(plnTope(dos > uno ? (o.k - uno) / (dos - uno) : dm, dm - 0.15, dm + 0.15), 0, 0.9); return o;
  }
  /* los promedios de la oficina: al asesor le llegan en su portal, ya sumados y sin nombres */
  function plnOfi() {
    var M = window.ASE_MODE; if (M) return ((M.portal || {}).conf || {}).ofi || null;
    return mientras('plnofi', function () {
      var o = plnProm(plnVentas('', 12)), d = addDaysStr(todayStr(), -365), r3 = function (v) { return Math.round(v * 1000) / 1000; }; if (!o || o.n < 6) return null;
      var X = { n: o.n, p: Math.round(o.p / 1000) * 1000, k: r3(o.k), pv: r3(o.pv), pc: r3(o.pc), d: Math.round(o.d * 20) / 20, s: Math.round(o.s * 20) / 20 };
    /* la efectividad. Captaciones y reservas, solo desde que hay registro completo y pasó el tiempo que hace falta (cOk y rOk, en ngOp); visitas y reuniones, solo de quienes las anotan */
      [false, true].forEach(function (al) {
        var t = { ok: 0, r: 0, vi: 0, rv: 0, re: 0, ca: 0, v: 0, c: 0 }, y = {}, r1 = function (v) { return Math.round(v * 10) / 10; }; G.asesores.forEach(function (a) { var o = ngOp(a, d, al); if (o.rOk) { t.ok += o.ok; t.r += o.ok + o.cae; } if (o.cOk) { t.v += o.capS; t.c += o.cap; } if (o.vis && o.vis >= o.resV) { t.vi += o.vis; t.rv += o.resV; } if (o.reuR && o.reuR >= o.capR) { t.re += o.reuR; t.ca += o.capR; } });
        if (t.r >= 10) y.rc = Math.round(plnTope(t.ok / t.r, 0.4, 0.95) * 20) / 20; if (t.c >= 20) y.cv = Math.round(plnTope(t.v / t.c, 0.1, 0.9) * 20) / 20; if (t.rv >= 6) y.vr = r1(plnTope(t.vi / t.rv, 2, 20)); if (t.ca >= 6) y.pr = r1(plnTope(t.re / t.ca, 1, 8)); X[al ? 'A' : 'V'] = y;
      }); return X;
    });
  }
  buildPortal = (function (o) { return function (a) { var P = o.apply(this, arguments); try { var f = plnOfi(); if (f && P.conf) P.conf.ofi = f; } catch (e) { console.error('Mi plan', e); } return P; }; })(buildPortal);
  /* lo que hizo en los últimos 12 meses: V ventas, A alquileres (ngOp, en 42_negocio.js). «an» lo lleva a un año si entró hace menos */
  function plnHizo(a) {
    return unaVez('plnh|' + a.id, function () {
      var aid = a.id, hoy = todayStr(), d = addDaysStr(hoy, -365), ing = String(a.ingreso || '').slice(0, 10), sem = ing > d ? Math.max(1, Math.min(52, -dayDiff(ing) / 7)) : 52, h = { sem: sem, an: 52 / sem, V: ngOp(a, d, false), A: ngOp(a, d, true) };
      /* los contactos: las últimas cuatro semanas. Es lo que tienen los dos lados, porque de la base de relaciones a la oficina le llega solo el último mes */
      var C = djCont(aid), F = Object.keys(C).filter(function (f) { return +C[f] > 0 && f <= hoy; }).sort(), d0 = addDaysStr(hoy, -27), w = djRango(aid, d0, hoy); if (F[0] > d0) d0 = F[0]; h.w = w; h.con = F.length ? w.con / Math.max(1, (1 - dayDiff(d0)) / 7) : 0; return h;
    });
  }
  /* de qué números se parte: sus ventas de los últimos dos años si hay al menos cuatro; si no, las de la oficina */
  function plnBase(a) {
    var L = plnVentas(a.id, 24), o = L.length >= 4 ? plnProm(L) : null, f = o ? null : plnOfi(), x = o || f || { p: PLN_REF.p, pv: +gConf.pctVend || 0.03, pc: +gConf.pctComp || 0.04, d: PLN_REF.d, s: PLN_REF.s };
    return { de: o ? 'tuya' : f ? 'ofi' : 'ref', n: L.length, p: x.p, pv: x.pv, pc: x.pc, d: x.d, s: x.s };
  }
  var PLN_K = { con: [0.9, -0.0025, -0.2], esp: [1, 0, 0], opt: [1.1, 0.0025, 0.2] };
  function plnEsc(a, P) {
    var b = plnBase(a), E = (P || {}).E || {}, r5 = function (v) { return Math.max(5000, Math.round(v / 5000) * 5000); }, r3 = function (v) { return Math.round(v * 1000) / 1000; }, mv = Math.max(b.pv, +gConf.pctVend || 0.03), mc = Math.max(b.pc, +gConf.pctComp || 0.04);
    return PLN_N.map(function (e) {
      var k = PLN_K[e[0]], q = E[e[0]] || {}, x = { id: e[0], n: e[1], p: r5(b.p * k[0]), pv: plnTope(r3(b.pv + k[1]), 0.01, r3(mv)), pc: plnTope(r3(b.pc + k[1]), 0.01, r3(mc)), d: plnTope(Math.round((b.d + k[2]) * 10) / 10, 0, 0.9), s: b.s, m: 0 };
      ['p', 'pv', 'pc', 'd'].forEach(function (z) { if (q[z] != null) { x[z] = +q[z]; x.m = 1; } }); return plnPct(x);
    });
  }
  /* honorarios promedio y lo que entra por operación */
  function plnPct(x) { x.k = x.d * (x.pv + x.pc) + (1 - x.d) * (x.s * x.pv + (1 - x.s) * x.pc); x.op = x.p * x.k; return x; }
  /* las proporciones: qué parte de lo que hace termina en lo que sigue.
     Cada una arranca en lo habitual (el promedio de la oficina o, si falta, la referencia) y se corre hacia lo propio con cada dato que se carga: «pe» es cuántos
     datos propios pesan lo mismo que la referencia. Las dos partes de cada cuenta son del mismo tiempo (ngOp, en 42_negocio.js). Los alquileres no tienen referencia: valen los números propios o los de la oficina */
  var PLN_RA = [['vr', 'Visitas para una reserva', 1], ['rc', 'Reservas que se cierran, de cada 10', 10], ['pr', 'Prelistings para una captación', 1], ['cv', 'Captaciones que se venden, de cada 10', 10], ['bo', 'Búsquedas para una operación con comprador', 1], ['cr', 'Contactos para un prelisting o una visita', 1]];
  function plnEfe(a, P, al) {
    var h = plnHizo(a), o = al ? h.A : h.V, f = (plnOfi() || {})[al ? 'A' : 'V'] || {}, M = al ? {} : (P || {}).R || {}, T = {}, w = h.w.reu + h.w.vis;
    /* tasa: x de cada n. Si no, x por cada n. «si»: lo anotado alcanza para que la cuenta tenga sentido */
    function pon(k, tasa, x, n, si, pe, lo, hi, tx) {
      var rf = f[k] || (al ? 0 : PLN_REF[k]), v = rf, de = f[k] ? 'ofi' : rf ? 'ref' : '', M1 = +M[k] > 0;
      /* sin ningún resultado todavía, se cuenta como si el próximo estuviera por llegar: no empeora hasta pasar lo habitual */
      if (si && rf && (tasa ? n : x)) { v = tasa || n ? (x + rf * pe) / (n + pe) : Math.max(rf, (x + rf * pe) / (pe + 1)); de = n >= pe * 2 ? 'tuya' : n || v > rf ? 'mix' : de; } else if (si && !rf && n && x) { v = x / n; de = n >= pe * 2 ? 'tuya' : 'poco'; }
      v = v ? Math.round(plnTope(v, lo, hi) * 100) / 100 : 0; T[k] = { au: v, de: M1 ? 'mano' : de, deAu: de, q: tx, rf: rf, rfDe: f[k] ? 'ofi' : 'ref', x: x, n: n, jo: h.sem < 26 && k === 'bo', fa: (k === 'cv' && !o.cOk && o.cp) || (k === 'rc' && !o.rOk && o.rp) || null, v: M1 ? +M[k] : v };
    }
    var r = o.ok + o.cae, s = function (n, u, v) { return ngN(Math.round(n), u, v); };
    pon('vr', 0, o.vis, o.resV, o.vis >= o.resV, 2, 1.5, 30, s(o.vis, 'visita', 'visitas') + ' y ' + s(o.resV, 'reserva', 'reservas')); pon('rc', 1, o.ok, r, o.rOk && r > 0, 4, 0.2, 0.95, o.ok ? s(o.ok, 'reserva firmada', 'reservas firmadas') + ' y ' + (o.cae ? s(o.cae, 'caída', 'caídas') : 'ninguna caída') : s(o.cae, 'reserva caída', 'reservas caídas') + ' y ninguna firmada');
    pon('pr', 0, o.reuR, o.capR, o.reuR >= o.capR, 3, 1, 12, s(o.reuR, 'reunión', 'reuniones') + ' y ' + s(o.capR, 'captación', 'captaciones')); pon('cv', 1, o.capS, o.cap, o.cOk && o.cap >= o.capS, 4, 0.1, 0.95, s(o.capS, al ? 'alquilada' : 'vendida', al ? 'alquiladas' : 'vendidas') + ' de ' + s(o.cap, 'captada', 'captadas'));
    pon('bo', 0, o.bus, o.comB, o.bus >= o.comB && (o.comB > 0 || ngLleva(o.b0) >= 180), 2, 1, 12, s(o.bus, 'búsqueda', 'búsquedas') + ' y ' + s(o.comB, 'operación', 'operaciones')); /* con menos de tres contactos por reunión o visita, lo que falta es anotarlos */
    pon('cr', 0, h.w.con, w, w > 0 && h.w.con >= w * 3, 8, 3, 15, s(h.w.con, 'contacto', 'contactos') + ' y ' + s(w, 'reunión o visita', 'reuniones o visitas') + ' en un mes'); return T;
  }
  /* de dónde sale cada número, en una o dos frases */
  function plnTxt(k, t, vos, al) {
    var u = { vr: 'cada visita y cada reserva', rc: 'cada reserva que termina', pr: 'cada reunión y cada captación', cv: 'cada captación y cada venta', bo: 'cada búsqueda y cada operación', cr: 'los contactos y las reuniones de cada mes' }[k], ta = k === 'rc' || k === 'cv', rf = ta ? ngDe(t.rf) : n1(t.rf), que = t.rfDe === 'ofi' ? 'el promedio de la oficina' : 'lo habitual', ll = vos ? 'Llevás ' : 'Lleva ';
    if (t.de === 'mano') return (vos ? 'Lo escribiste vos. ' : 'Está puesto a mano. ') + (t.deAu === 'tuya' || t.deAu === 'mix' ? 'Con lo anotado da ' + (ta ? ngDe(t.au) : n1(t.au)) + '.' : '');
    if (t.de === 'tuya') return 'Sale de ' + (vos ? 'tus ' : 'sus ') + t.q + '.';
    if (t.de === 'mix') return ll + t.q + '. Arranca en ' + rf + ', ' + que + ', y se va corriendo hacia ' + (vos ? 'lo tuyo.' : 'lo suyo.');
    if (t.de === 'poco') return 'Por ahora, con ' + t.q + '. Con más datos va a ser más preciso.';
    if (k === 'vr' && t.rf && !t.x) return 'Es ' + que + '. ' + (vos ? 'Anotá tus visitas y se va corriendo hacia lo tuyo.' : 'Todavía no anotó visitas: con las primeras se va corriendo hacia lo suyo.');
    if (k === 'vr' && t.x < t.n) return (t.rf ? 'Es ' + que + '. ' : '') + 'Hay menos visitas anotadas que reservas: ' + (vos ? 'anotalas todas y va a ser tu número.' : 'con las que faltan va a ser su número.');
    if (k === 'pr' && t.rf && !t.x) return 'Es ' + que + '. ' + (vos ? 'Anotá tus reuniones y se va corriendo hacia lo tuyo.' : 'Todavía no anotó reuniones: con las primeras se va corriendo hacia lo suyo.');
    if (k === 'pr' && t.n && t.x < t.n) return (t.rf ? 'Es ' + que + '. ' : '') + 'Hay menos reuniones anotadas que captaciones: ' + (vos ? 'anotalas y va a ser tu número.' : 'con las que faltan va a ser su número.');
    if (k === 'cr' && t.n && t.x < t.n * 3) return 'Es ' + que + '. En el último mes hay ' + t.q.replace(' en un mes', '') + ': ' + (vos ? 'anotá los contactos que faltan y va a ser tu número.' : 'faltan contactos anotados para que sea su número.');
    if (t.fa) return (t.rf ? 'Es ' + que + '. ' : '') + hdPorque(t.fa, al);
    if (!t.rf) return al ? 'Todavía no hay datos: aparece con ' + (vos ? 'tus primeros alquileres.' : 'sus primeros alquileres.') : 'Todavía no hay datos.';
    if (t.jo) return 'Es ' + que + '. Una búsqueda tarda en cerrarse: a los seis meses empieza a ajustarse con ' + (vos ? 'las tuyas.' : 'las suyas.');
    return 'Es ' + que + '. Se va ajustando a ' + (vos ? 'vos' : (al ? 'sus alquileres' : 'sus números')) + ' con ' + u + '.';
  }
  /* la cuenta, escalón por escalón. Se redondea para arriba en cada uno: así se puede seguir con una calculadora */
  function plnCuenta(x, Y, T) {
    var c = {}; c.ops = Y.F > 0 && x.op ? plnMas(Y.F / x.op) : 0; c.qv = c.ops * (x.d + (1 - x.d) * x.s); c.qc = c.ops * (x.d + (1 - x.d) * (1 - x.s)); c.res = plnMas(c.ops / T.rc.v); c.resC = c.ops ? plnMas(c.res * c.qc / c.ops) : 0; c.cap = plnMas(c.qv / T.cv.v); c.pre = plnMas(c.cap * T.pr.v);
    c.bus = plnMas(c.qc * T.bo.v); c.vis = plnMas(c.resC * T.vr.v); c.con = plnMas((c.pre + c.vis) * T.cr.v); c.sem = plnMas(c.con / Y.sem); return c;
  }
  /* el año: el objetivo, lo que ya entró, lo que está por entrar y las semanas que quedan */
  function plnAnio(a, y, P) {
    var hoy = todayStr(), act = y === +hoy.slice(0, 4), s = aseStats(a, y), pr = (P.o || {})[y], pe = pr && +pr.v && !pr.ok && !pr.no && Math.round(pr.v) !== Math.round(s.obj) ? pr : null, fr = act ? Math.max(0.02, (dayDiff(y + '-12-31') + 1) / 365) : 1, pi = 0;
    if (act) pi = s.pipeA; else G.reservas.forEach(function (r) { if (r.estado !== 'aceptada' || !r.fechaFirma || yearOf(r.fechaFirma) !== y) return; rCom(r).parts.forEach(function (x) { if (x.id === a.id) pi += x.usd || 0; }); });
    var Y = { y: y, act: act, ofi: s.obj, pe: pe, obj: pe ? +pe.v : s.obj, gc: !!(pr && pr.g), no: pr && pr.no && Math.round(pr.v) !== Math.round(s.obj) ? +pr.v : 0, real: act ? s.real : 0, pi: pi, fr: fr, sm: +negConf(a.id).semanas || 46, mes: 12 * fr }; Y.sem = Math.max(1, Y.sm * fr); Y.F = Math.max(0, Y.obj - Y.real - Y.pi); return Y;
  }
  function plnTodo(a, y, v) {
    var P = plnLee(a.id), X = { a: a, P: P, Y: plnAnio(a, y, P), T: plnEfe(a, P), E: plnEsc(a, P), h: plnHizo(a) }, id = v || P.e || 'esp'; X.E.forEach(function (x) { x.c = plnCuenta(x, X.Y, X.T); }); X.on = X.E.filter(function (x) { return x.id === id; })[0] || X.E[1];
    X.mt = X.Y.obj ? Math.max(25, X.on.c.sem) : 0; return X;
  }

  /* ---------- guardar ---------- */
  function plnGuarda(aid, f, mas) {
    if (!diaPuede()) return false; if (!gReady.negocio) { toast('Un segundo, todavía se están cargando los datos.'); return false; }
    var n = gGet('negocio', aid), a = gGet('asesores', aid) || (window.ASE_MODE && (window.ASE_MODE.portal || {}).a), d = Object.assign({ pl: JSON.stringify(Object.assign(plnLee(aid), f)) }, mas || {}); if (n) gUpd('negocio', aid, d); else gSet('negocio', aid, Object.assign({ ase: aid }, d));
    /* la meta de contactos sigue al plan, salvo que haya escrito otra a mano */
    try { n = gGet('negocio', aid) || {}; var P = plnLee(aid), X = a && plnTodo(a, plnAnioDe()), v = n.conSem; if (X && X.mt && X.mt !== +v && (v == null || +v === 25 || +v === +P.mt)) { P.mt = X.mt; gUpd('negocio', aid, { conSem: X.mt, pl: JSON.stringify(P) }); } } catch (e) { console.error('Mi plan', e); }
    return true;
  }
  /* el asesor propone; la oficina deja el objetivo cargado */
  function plnPone(a, y, v, g) {
    if (!(v > 0)) return false; var P = plnLee(a.id), O = Object.assign({}, P.o); if (window.ASE_MODE) { O[y] = { v: v, t: todayStr() }; if (g) O[y].g = 1; var ok = plnGuarda(a.id, Object.assign({ o: O }, g ? { t1: todayStr() } : {})); if (ok) plnFija(a.id); return ok; }
    var ob = Object.assign({}, a.objetivos || {}); ob[y] = v; gUpd('asesores', a.id, { objetivos: ob }); if (O[y]) O[y] = Object.assign({}, O[y], { ok: 1 }); return plnGuarda(a.id, { o: O });
  }
  function plnConfirma(aid, y, si) {
    var a = gGet('asesores', aid), P = plnLee(aid), O = Object.assign({}, P.o), q = O[y]; if (!a || !q) return; O[y] = Object.assign({}, q, si ? { ok: 1 } : { no: 1 });
    if (si) { var ob = Object.assign({}, a.objetivos || {}); ob[y] = +q.v; gUpd('asesores', aid, { objetivos: ob }); avisaCel(aid, 'reu', 'Tu objetivo ' + y + ' quedó confirmado', usd(+q.v) + ' de facturación. En «Mi plan» está lo que hay que hacer cada semana.', ''); } plnGuarda(aid, { o: O }); toast(si ? 'Listo: el objetivo ' + y + ' de ' + pri(aseFull(a)) + ' es de ' + usd(+q.v) + '.' : 'Queda como estaba.');
  }
  /* los objetivos que propusieron y esperan a la oficina */
  function plnPend() {
    var L = [], y0 = +todayStr().slice(0, 4); G.asesores.forEach(function (a) { if (a.activo === false) return; var P = plnLee(a.id); Object.keys(P.o || {}).forEach(function (y) { var q = P.o[y], ob = +((a.objetivos || {})[y]) || 0; if (+y >= y0 && +q.v && !q.ok && !q.no && Math.round(q.v) !== Math.round(ob)) L.push({ a: a, y: +y, v: +q.v, t: q.t, g: q.g, ob: ob }); }); }); return L;
  }
  function plnPendVer() {
    var L = plnPend(), box = el('div', { class: 'pln-pe' }); function pinta() {
      L = plnPend(); box.replaceChildren.apply(box, L.length ? L.map(function (x) { return el('div', { class: 'dia-l' }, el('div', { class: 'dia-x' }, el('b', { text: aseFull(x.a) + ': ' + usd(x.v) }), el('span', { class: 'sm', text: 'Para ' + x.y + (x.ob ? '. Hoy tiene cargado ' + usd(x.ob) : '') + (x.g ? '. Lo calculó con sus gastos y ahorros' : '') + '.' })), el('span', { class: 'pln-pb' }, el('button', { type: 'button', class: 'btn sm-btn primary', text: 'Confirmar', onclick: function () { plnConfirma(x.a.id, x.y, true); pinta(); } }), el('button', { type: 'button', class: 'btn sm-btn', text: 'Ver su plan', onclick: function () { closeModal(null); PLN.y = x.y; plnAbre(x.a.id); } }))); }) : [el('p', { class: 'sm', text: 'No queda ninguno para confirmar.' })]);
    } pinta(); showModal('Objetivos para confirmar', box, [el('button', { type: 'button', class: 'btn primary', text: 'Listo', onclick: function () { closeModal(true); gRenderView(); } })]);
  }
  function plnAbre(aid) { openAse(aid, 'reu'); gOpen.sub = 'pla'; PLN.de = aid; PLN.v = ''; gFill(); }
  ofiItems = (function (o) { return function () {
    var L = o.apply(this, arguments); try { var Q = canGestion() ? plnPend() : []; if (Q.length) { L.push({ q: 'metas', n: 2, t: Q.length === 1 ? aseFull(Q[0].a) + ' propone su objetivo ' + Q[0].y : Q.length + ' asesores proponen su objetivo', s: Q.length === 1 ? usd(Q[0].v) + ' de facturación' + (Q[0].ob ? '. Hoy tiene ' + usd(Q[0].ob) : '') : Q.slice(0, 4).map(function (x) { return aseName(x.a.id) + ', ' + usdC(x.v); }).join(' · '), btn: 'Ver', fn: plnPendVer }); L.sort(function (a, b) { return b.n - a.n; }); } } catch (e) { console.error('Mi plan', e); } return L;
  }; })(ofiItems);
  obAuto = (function (o) { return function (a) { var r = o.apply(this, arguments); try { if (a && plnLee(a.id).t1) r.t1 = 1; } catch (e) {} return r; }; })(obAuto);
  /* la tarea de los costos se hace acá adentro; el Excel queda para el que lo prefiera */
  obArch = (function (o) { return function (id) { var n = o.apply(this, arguments); if (id !== 't1' || !n || !window.ASE_MODE) return n; return el('span', { class: 'pln-oa' }, el('button', { type: 'button', class: 'linkbtn ob-arch', text: 'Completarla acá', onclick: function () { PLN.paso = 'p'; diaIr('neg', 'obj')(); } }), ' o ', n); }; })(obArch);

  /* ---------- la pantalla ---------- */
  function plnDe(k, vos) { return { tuya: vos ? 'dato tuyo' : 'dato suyo', mix: vos ? 'en parte, dato tuyo' : 'en parte, dato suyo', poco: 'con pocos datos', ofi: 'promedio de la oficina', ref: 'de referencia', mano: vos ? 'lo pusiste vos' : 'puesto a mano' }[k] || ''; }
  function plnPc(v) { return pctTxt(v, 1); }
  /* 92 en el año → «2 por semana»; 16 → «1 o 2 por mes»; 12 → «1 por mes»; 8 → «1 cada mes y medio»; 5 → «1 cada 2 meses» */
  function plnCada(n, Y) {
    var w = n / Y.sem, m = n / Y.mes; if (!n) return ['', '–']; if (w >= 1.5) return ['sem', plnMas(w - 0.2) + ' por semana']; if (m >= 1.7) return ['mes', plnMas(m - 0.2) + ' por mes']; if (m >= 0.8) return ['mes', m >= 1.2 ? '1 o 2 por mes' : '1 por mes'];
    return ['anio', Y.act && Y.fr < 0.5 ? n + ' hasta fin de año' : n === 1 ? '1 en el año' : 1 / m < 1.75 ? '1 cada mes y medio' : Math.round(1 / m) <= 6 ? '1 cada ' + Math.max(2, Math.round(1 / m)) + ' meses' : n + ' en el año'];
  }
  function plnTab(D, A) {
    var vos = !!window.ASE_MODE, a = D.a, L = plnAnios(); if (PLN.de !== a.id) { PLN.de = a.id; PLN.v = ''; if (vos) PLN.y = 0; } if (L.indexOf(PLN.y) < 0) PLN.y = plnAnioDe(); if (vos && aseLive()) plnTrae(a.id);
    var X = plnTodo(a, PLN.y, vos ? '' : PLN.v); if (!X.Y.obj) return [plnObj(X, A)]; return [el('div', { class: 'ng-a1' + (A ? ' pln-a1' : '') }, plnObj(X, A), plnSem(X, A)), X.Y.F ? plnTres(X) : null, X.Y.F ? plnCamino(X, A) : null];
  }
  function plnChips() { var L = plnAnios(); return L.length < 2 ? null : el('div', { class: 'onb-chips', role: 'group', 'aria-label': 'Año' }, L.map(function (y) { var on = PLN.y === y; return el('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), text: String(y), onclick: function () { PLN.y = y; gFill(); } }); })); }
  /* el objetivo: cuánto es, cuánto queda para el asesor y si alcanza para lo que calculó */
  function plnObj(X, A) {
    var vos = !!window.ASE_MODE, a = X.a, Y = X.Y, sp = quedaAt(a, todayStr()), vivo = !vos || aseLive(), nom = pri(aseFull(a)), G0 = vos && aseLive() && PLN.ga === a.id && PLN.g ? plnTot() : null, B = []; if (sp == null) sp = 0.5;
    var bG = vos ? el('button', { type: 'button', class: 'btn' + (Y.obj ? '' : ' primary'), onclick: ngIr('obj') }, icon('calc', 16), G0 && G0.t ? 'Revisar mis gastos' : 'Calcularlo con mis gastos') : null, bN = vivo ? el('button', { type: 'button', class: 'btn', text: Y.obj ? 'Cambiar el número' : vos ? 'Ya sé cuánto quiero' : 'Cargarlo', onclick: function () { plnNum(a, Y); } }) : null;
    if (!Y.obj) return ngCard(vos ? '¿Cuánto querés ganar en ' + Y.y + '?' : 'Todavía no tiene objetivo para ' + Y.y, 'pln-ob', [
      el('p', { text: vos ? 'Sale de lo que te cuesta vivir, lo que te cuesta trabajar y lo que querés ahorrar. Con ese número vas a ver cuántas operaciones, captaciones y contactos necesitás, semana por semana.' : 'Con el objetivo, acá se ve cuántas operaciones, captaciones y contactos necesita por semana, con sus propios números. ' + nom + ' también lo puede calcular con sus gastos, en «Mi negocio», «Mi plan».' }), el('div', { class: 'row-wrap' }, bG, bN)], plnChips());
    B.push(el('p', { class: 'ng-big' }, el('b', { text: usdC(Y.obj) }), ' de facturación'), el('p', { text: plnNb('Con ' + (vos ? 'tu ' : 'su ') + pctTxt(sp, 1) + (vos ? ' te quedan ' : ' le quedan ') + usd(Y.obj * sp) + ', unos ' + usd(Math.round(Y.obj * sp / 12 / 10) * 10) + ' por mes.') }));
    if (G0 && G0.t && (Y.gc || Y.y === plnAnioDe())) {
      var ne = Y.obj * sp, df = ne - G0.z, W = G0.z ? [['p', G0.p, 'Gastos personales'], ['n', G0.n, 'Del negocio'], ['a', G0.a, 'Ahorro']] : [], tt = Math.max(ne, G0.t);
      if (!PLN.g.z) B.push(el('div', { class: 'pln-ba', role: 'img', 'aria-label': 'Cómo se reparte' }, W.map(function (w) { return w[1] ? el('i', { class: w[0], style: 'width:' + w[1] * 100 / tt + '%' }) : null; })), el('div', { class: 'ng-an-l sm pln-le' }, W.filter(function (w) { return w[1]; }).map(function (w) { return el('span', {}, el('i', { class: w[0] }), w[2] + ', ' + usdC(w[1])); })));
      df = Math.abs(df) < Math.max(100, G0.z * 0.02) ? 0 : df; B.push(el('p', { class: df < 0 ? 'pln-no' : 'sm', text: df < 0 ? 'No alcanza para los ' + usd(G0.z) + ' que calculaste: tendrías que facturar ' + usd(plnBruto(G0.z, sp)) + '.' : 'Alcanza para los ' + usd(G0.z) + ' que calculaste' + (df > 0 ? ', y te sobran ' + usd(df) : '') + '.' }));
    }
    if (Y.act || Y.pi) B.push(el('p', { class: Y.F ? 'sm' : '', text: Y.F ? plnNb([Y.real ? (vos ? 'Llevás ' : 'Lleva ') + usdC(Y.real) : '', Y.pi ? 'hay ' + usdC(Y.pi) + (Y.act ? ' por cobrar' : ' con firma prevista para ' + Y.y) : ''].filter(Boolean).join(' y ').replace(/^h/, 'H') + '. Faltan ' + usdC(Y.F) + (Y.act ? ' en ' + ngN(Math.max(1, Math.round((dayDiff(Y.y + '-12-31') + 1) / 7)), 'semana', 'semanas') : '') + '.') : 'Con lo que ya entró y lo que está reservado, ' + (vos ? 'llegás' : 'llega') + ' al objetivo.' }));
    if (Y.pe) B.push(vos ? el('p', { class: 'pln-es' }, icon('clock', 15), el('span', { text: 'La oficina todavía no lo confirmó.' + (Y.ofi ? ' El anterior era de ' + usdC(Y.ofi) + '.' : '') })) : el('div', { class: 'pln-pr' }, el('p', { text: 'Lo propuso ' + nom + ' el ' + dmy(Y.pe.t).slice(0, 5) + (Y.pe.g ? ', con sus gastos y ahorros' : '') + '.' + (Y.ofi ? ' Hoy está cargado ' + usdC(Y.ofi) + '.' : '') }), el('div', { class: 'row-wrap' }, el('button', { type: 'button', class: 'btn primary', text: 'Confirmarlo', onclick: function () { plnConfirma(a.id, Y.y, true); gFill(); } }), el('button', { type: 'button', class: 'btn', text: Y.ofi ? 'Dejar el de antes' : 'No tomarlo', onclick: function () { plnConfirma(a.id, Y.y, false); gFill(); } }))));
    if (Y.no) B.push(el('p', { class: 'sm', text: plnNb(vos ? 'Habías propuesto ' + usdC(Y.no) + ' y la oficina dejó el anterior: hablalo en la próxima reunión.' : nom + ' había propuesto ' + usdC(Y.no) + '.') }));
    B.push(el('div', { class: 'row-wrap' }, bG, Y.pe && !vos ? null : bN)); return ngCard((vos ? 'Tu objetivo ' : 'Su objetivo ') + Y.y, 'pln-ob', B, plnChips());
  }
  function plnNb(t) { return String(t).replace(/U\$S (?=\d)/g, 'U$S\u00a0').replace(/(\d) (mil|M)\b/g, '$1\u00a0$2'); }
  function plnBruto(neto, sp) { return Math.ceil(neto / (sp || 0.5) / 500) * 500; }
  /* cambiar el número a mano: lo que factura, o lo que quiere que le quede */
  function plnNum(a, Y) {
    var vos = !!window.ASE_MODE, sp = quedaAt(a, todayStr()), m = vos ? 'neto' : 'bruto', r = el('p', { class: 'sm', 'aria-live': 'polite' }); if (sp == null) sp = 0.5;
    var i = el('input', { type: 'text', inputmode: 'numeric', 'aria-label': 'Importe en dólares', value: Y.obj ? fmtN(Math.round(m === 'neto' ? Y.obj * sp : Y.obj)) : '' }), v = function () { return +i.value.replace(/\D/g, '') || 0; }, br = function () { return m === 'neto' ? plnBruto(v(), sp) : v(); };
    function pinta() { r.textContent = !v() ? '' : m === 'neto' ? 'Con ' + (vos ? 'tu ' : 'su ') + pctTxt(sp, 1) + ', hay que facturar ' + usd(br()) + '.' : 'Con ' + (vos ? 'tu ' : 'su ') + pctTxt(sp, 1) + (vos ? ' te quedan ' : ' le quedan ') + usd(v() * sp) + '.'; } i.addEventListener('input', function () { var n = v(); i.value = n ? fmtN(n) : ''; pinta(); }); pinta();
    showModal('Objetivo ' + Y.y, el('div', { class: 'pre-form' }, el('div', { class: 'field' }, el('span', { text: 'El número es…' }), relChips([['neto', vos ? 'Lo que me tiene que quedar' : 'Lo que le tiene que quedar'], ['bruto', 'Lo que se factura']], function () { return m; }, function (k) { var g = br(); m = k; i.value = g ? fmtN(Math.round(k === 'neto' ? g * sp : g)) : ''; pinta(); })), fld('En el año, en dólares', i), r),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { var b = br(); if (!b) { i.focus(); return; } if (!plnPone(a, Y.y, b)) return; closeModal(true); toast(vos ? 'Listo. La oficina lo ve y lo confirma.' : 'Objetivo guardado.'); setTimeout(gFill, 30); } })]);
  }
  /* lo que hay que hacer esta semana, y la meta que se ve en «Esta semana» */
  function plnSem(X, A) {
    var vos = !!window.ASE_MODE, Y = X.Y, c = X.on.c, mt = X.mt, cs = +negConf(X.a.id).conSem || 25, vivo = !vos || aseLive(), L = [['Prelistings', c.pre], ['Captaciones', c.cap], ['Búsquedas', c.bus], ['Visitas', c.vis]].filter(function (x) { return x[1]; });
    return ngCard(vos ? 'Tu semana, según el plan' : 'Su semana, según el plan', 'pln-se', [el('p', { class: 'ng-big' }, el('b', { text: String(mt) }), ' contactos por semana'), el('p', { class: 'sm', text: (mt % 5 ? 'Entre ' + Math.floor(mt / 5) + ' y ' + Math.ceil(mt / 5) : 'Son ' + mt / 5) + ' por día, de lunes a viernes.' + (c.sem < 25 ? (c.sem ? ' La cuenta da ' + c.sem + ', pero el' : ' El') + ' mínimo del AMP es 25.' : '') }),
      Y.F ? el('dl', { class: 'ng-dl' }, L.map(function (x) { return el('div', {}, el('dt', { text: x[0] }), el('dd', { text: plnCada(x[1], Y)[1] })); })) : null,
      cs === mt ? el('p', { class: 'pln-ok sm' }, icon('check', 15), el('span', { text: vos ? 'Es la meta que ves en «Esta semana».' : 'Es la meta que ve en «Esta semana».' })) : vivo ? el('div', { class: 'pln-mt' }, el('span', { class: 'sm', text: (vos ? 'En «Esta semana» tenés ' : 'En «Esta semana» tiene ') + cs + '.' }), vos ? el('button', { type: 'button', class: 'btn sm-btn', text: 'Pasarla a ' + mt, onclick: function () { if (plnGuarda(X.a.id, { mt: mt }, { conSem: mt })) { toast('Tu meta es de ' + mt + ' contactos por semana.'); gFill(); } } }) : null) : null,
      A ? el('div', {}, ngAcuerda(A, 'Hacer ' + mt + ' contactos por semana')) : null]);
  }
  /* los tres escenarios, uno al lado del otro: se elige tocando la columna */
  function plnTres(X) {
    var vos = !!window.ASE_MODE, a = X.a, b = plnBase(a), P = X.P, vivo = !vos || aseLive(), el0 = P.e || 'esp';
    function elige(x) { if (vos) { if (x === X.on || !plnGuarda(a.id, { e: x.id })) return; } else PLN.v = x.id; gFill(); }
    function fila(t, f, c) { return el('tr', { class: c || null }, el('th', { scope: 'row', text: t }), X.E.map(function (x) { return el('td', { class: x === X.on ? 'on' : null, text: f(x) }); })); }
    var de = X.E.some(function (x) { return x.m; }) ? (vos ? 'Tienen números que cambiaste vos.' : 'Tienen números cambiados a mano.') : b.de === 'tuya' ? 'Salen de ' + (vos ? 'tus ' : 'sus ') + b.n + ' ventas de los últimos dos años.' : b.de === 'ofi' ? 'Salen del promedio de la oficina en los últimos 12 meses: con ' + (vos ? 'tus' : 'sus') + ' primeras cuatro ventas pasan a ser los ' + (vos ? 'tuyos' : 'suyos') + '.' : 'Son de referencia: cambialos por los de ' + (vos ? 'tu' : 'su') + ' zona.';
    return ngCard('Tres escenarios para llegar a lo mismo', 'pln-tr', [el('p', { class: 'sm', text: 'Cambian el Ticket Promedio, los honorarios y cuántas operaciones son a doble punta. ' + de }),
      el('table', { class: 'pln-t' }, el('thead', {}, el('tr', {}, el('td'), X.E.map(function (x) { var on = x === X.on; return el('th', { scope: 'col', class: on ? 'on' : null }, el('button', { type: 'button', class: 'pln-e', 'aria-pressed': String(on), onclick: function () { elige(x); } }, el('b', { text: x.n }), el('span', {}, on ? icon('check', 13) : null, on ? (vos || el0 === x.id ? 'Elegido' : 'Mirando') : vos ? 'Elegir' : el0 === x.id ? 'El que eligió' : 'Mirar'))); }))),
        el('tbody', {}, fila('Ticket Promedio', function (x) { return usdC(x.p).replace('U$S ', ''); }), fila('Honorarios promedio', function (x) { return plnPc(x.k); }), fila('A doble punta', function (x) { return Math.round(x.d * 10) + ' de 10'; }), fila('Entra por operación', function (x) { return fmtN(Math.round(x.op / 10) * 10); }, 'sep'),
          fila('Operaciones', function (x) { return fmtN(x.c.ops); }, 'f'), fila('Reservas', function (x) { return fmtN(x.c.res); }), fila('Captaciones', function (x) { return fmtN(x.c.cap); }), fila('Prelistings', function (x) { return fmtN(x.c.pre); }), fila('Búsquedas', function (x) { return fmtN(x.c.bus); }), fila('Visitas', function (x) { return fmtN(x.c.vis); }), fila('Contactos por semana', function (x) { return fmtN(x.c.sem); }, 'f'))),
      el('p', { class: 'sm', text: 'Importes en dólares. ' + (X.Y.act ? 'Cantidades hasta fin de año.' : 'Cantidades para todo ' + X.Y.y + '.') }), vivo ? el('div', { class: 'row-wrap' }, el('button', { type: 'button', class: 'btn', text: 'Cambiar los números', onclick: function () { plnEscForm(X); } }), !vos && X.on.id !== el0 ? el('button', { type: 'button', class: 'btn', text: 'Dejarle este', onclick: function () { if (plnGuarda(a.id, { e: X.on.id })) { toast('Listo: el plan de ' + pri(aseFull(a)) + ' usa el ' + X.on.n.toLowerCase() + '.'); gFill(); } } }) : null) : null]);
  }
  /* el camino del escenario elegido, contra lo que viene haciendo */
  function plnCamino(X, A) {
    var vos = !!window.ASE_MODE, Y = X.Y, x = X.on, c = x.c, h = X.h, T = X.T, tu = vos ? 'tuya' : 'suya', nue = h.sem < 4, vivo = !vos || aseLive(), qv = Math.round(c.qv), qc = Math.round(c.qc);
    function pr(k) { var v = T[k].v; return ((k === 'rc' ? 'Se cierran ' : 'se venden ') + (v >= 0.97 ? 'todas' : ngDe(v))).replace(/^(Se cierra|se vende)n 1 /, '$1 1 '); }
    var F = [['Operaciones', c.ops, h.V.ops, usd(Math.round(x.op / 10) * 10) + ' cada una: ' + usdC(x.p) + ' por ' + plnPc(x.k), ''], ['Reservas', c.res, h.V.res, pr('rc'), 'rc'],
      ['Captaciones', c.cap, h.sem < 26 ? h.V.capN : ngAlAnio(h.V.capN, h.V.nd) / h.an, (qv === c.ops ? 'Todas las operaciones son' : ngN(qv, 'operación es', 'operaciones son')) + ' con una propiedad ' + tu + ', y ' + pr('cv'), 'cv'], ['Prelistings', c.pre, ngAlAnio(h.V.reu, h.V.r0), n1(T.pr.v) + ' por cada captación', 'pr'],
      ['Búsquedas', c.bus, ngAlAnio(h.V.bus, h.V.b0), n1(T.bo.v) + ' por cada operación con comprador ' + (vos ? 'tuyo' : 'suyo') + ', que son ' + qc, 'bo'], ['Visitas', c.vis, ngAlAnio(h.V.vis, h.V.v0), n1(T.vr.v) + ' por cada reserva con comprador ' + (vos ? 'tuyo' : 'suyo') + ', que son ' + c.resC, 'vr'], ['Contactos', c.con, h.con * Y.sm, n1(T.cr.v) + ' por cada prelisting y por cada visita', 'cr']];
    function fila(f, i) {
      var n = f[1], q = plnCada(n, Y), u = i === F.length - 1, po = i < 3 && h.sem < 26, v = i < 3 && !po ? f[2] * h.an : f[2], r = n ? v * Y.fr / n : 1, e = r >= 1 ? 'ok' : r >= 0.6 ? 'ojo' : 'mal', hy = po ? (f[2] ? f[2] + ' en ' + Math.round(h.sem) + ' semanas' : 'ninguna todavía') : !f[2] ? (i < 3 ? 'ninguna en 12 meses' : 'sin anotar') : q[0] === 'sem' ? n1(v / Y.sm) + ' por semana' : q[0] === 'mes' ? n1(v / 12) + ' por mes' : Math.round(v) + ' al año';
      return el('div', { class: 'pln-f' + (u ? ' u' : '') }, el('span', { class: 'pln-ft' }, el('b', { text: f[0] }), el('span', { class: 'sm' }, f[3] + (f[4] && T[f[4]].de !== 'tuya' ? ' (' + plnDe(T[f[4]].de, vos) + ')' : ''))), el('b', { class: 'pln-fc', text: u ? c.sem + ' por semana' : q[1] }), el('span', { class: 'pln-fa' }, fmtN(n), el('span', { class: 'cel', text: Y.act ? ' hasta diciembre' : ' en el año' })),
        nue ? null : el('span', { class: 'pln-fh ' + (f[2] && !po ? e : 'no') }, el('span', {}, el('span', { class: 'cel', text: po ? 'Llev' + (vos ? 'ás ' : 'a ') : 'Hoy, ' }), hy), po ? null : el('span', { class: 'ng-b' }, el('i', { class: e, style: 'width:' + (f[2] ? Math.max(3, Math.min(100, r * 100)) : 0) + '%' }))));
    }
    return ngCard('Qué hacer para llegar, en el escenario ' + x.n.toLowerCase(), 'pln-ca' + (nue ? ' nue' : ''), [el('div', { class: 'pln-fs' }, el('div', { class: 'pln-f pln-fz', 'aria-hidden': 'true' }, el('span'), el('span', { text: 'Ritmo' }), el('span', { text: Y.act ? 'Falta' : 'En ' + Y.y }), nue ? null : el('span', { text: vos ? 'Cómo venís' : 'Cómo viene' })), F.map(fila)),
      el('p', { class: c.sem > 60 ? 'pln-no' : 'sm', text: c.sem > 60 ? 'Son ' + c.sem + ' contactos por semana: es mucho para una sola persona. Conviene subir el Ticket Promedio o la doble punta, mejorar la efectividad, o repartir el objetivo en más tiempo.' : c.sem > 40 ? 'Son ' + c.sem + ' contactos por semana: es exigente, pero se puede.' : 'Se lee de abajo para arriba: los contactos traen prelistings y visitas, y de ahí salen las captaciones, las reservas y las operaciones.' }),
      el('p', { class: 'sm', text: (h.V.act ? (vos ? 'Ya tenés ' : 'Ya tiene ') + ngN(h.V.act, 'propiedad', 'propiedades') + ' en venta: ' + (h.V.act === 1 ? 'suma' : 'suman') + ' para las primeras operaciones. ' : '') + 'La cuenta es solo con ventas: lo que entre por alquileres suma, pero no se cuenta para llegar.' }), nue ? el('p', { class: 'sm', text: vos ? 'En unas semanas, con lo que vayas anotando, acá vas a ver cómo venís contra el plan.' : 'Entró hace poco: en unas semanas se va a ver cómo viene contra el plan.' }) : null,
      vivo ? el('div', { class: 'row-wrap' }, el('button', { type: 'button', class: 'btn', text: 'Cambiar la efectividad', onclick: function () { plnEfeForm(X); } })) : null]);
  }

  /* ---------- cambiar los números ---------- */
  function plnIn(v, dec, lbl) { var i = el('input', { type: 'text', inputmode: dec ? 'decimal' : 'numeric', 'aria-label': lbl, value: v === '' || v == null ? '' : dec ? String(v).replace('.', ',') : fmtN(v) }); if (!dec) i.addEventListener('input', function () { var n = i.value.replace(/\D/g, ''); i.value = n ? fmtN(+n) : ''; }); return i; }
  function plnV(i) { var v = String(i.value).trim(); return v === '' ? null : i.inputMode === 'numeric' ? +v.replace(/\D/g, '') || 0 : numIn(v); }
  function plnEscForm(X) {
    var a = X.a, vos = !!window.ASE_MODE, AU = plnEsc(a, {}), I = {}, R = {}, Q = [['p', 'Ticket Promedio, U$S', 1, 0], ['pv', 'Honorarios del que vende, %', 100, 1], ['pc', 'Honorarios del que compra, %', 100, 1], ['d', 'A doble punta, de cada 10', 10, 0]], S = [['k', 'Honorarios promedio'], ['op', 'Entra por operación'], ['n', 'Operaciones']];
    function lee(id) { var b = AU.filter(function (x) { return x.id === id; })[0], x = { id: id, s: b.s }; Q.forEach(function (q) { var v = plnV(I[id][q[0]]); x[q[0]] = v == null ? b[q[0]] : v / q[2]; }); x.d = plnTope(x.d, 0, 1); x.pv = plnTope(x.pv, 0, 0.1); x.pc = plnTope(x.pc, 0, 0.1); return plnPct(x); }
    function pinta() { var Y = X.Y; PLN_N.forEach(function (e) { var x = lee(e[0]), c = plnCuenta(x, Y, X.T); R[e[0]].k.textContent = plnPc(x.k); R[e[0]].op.textContent = usd(Math.round(x.op / 10) * 10).replace('U$S ', ''); R[e[0]].n.textContent = x.op ? fmtN(c.ops) : '–'; }); }
    function pon(L) { L.forEach(function (x) { Q.forEach(function (q) { var v = Math.round(x[q[0]] * q[2] * 100) / 100; I[x.id][q[0]].value = q[3] ? String(v).replace('.', ',') : fmtN(v); }); }); pinta(); }
    PLN_N.forEach(function (e) { I[e[0]] = {}; R[e[0]] = {}; Q.forEach(function (q) { var i = I[e[0]][q[0]] = plnIn('', q[3], q[1] + ', ' + e[1].toLowerCase()); i.addEventListener('input', pinta); }); S.forEach(function (s) { R[e[0]][s[0]] = el('b'); }); });
    var tb = el('table', { class: 'pln-t pln-ti' }, el('thead', {}, el('tr', {}, el('td'), PLN_N.map(function (e) { return el('th', { scope: 'col', text: e[1] }); }))), el('tbody', {}, Q.map(function (q) { return el('tr', {}, el('th', { scope: 'row', text: q[1] }), PLN_N.map(function (e) { return el('td', {}, I[e[0]][q[0]]); })); }), S.map(function (s, k) { return el('tr', { class: k ? null : 'sep' }, el('th', { scope: 'row', text: s[1] }), PLN_N.map(function (e) { return el('td', {}, R[e[0]][s[0]]); })); })));
    pon(X.E); showModal('Los números de cada escenario', el('div', { class: 'pre-form pln-m' }, el('p', { class: 'sm', text: 'El promedio sale de los honorarios de cada punta y de cuántas operaciones hacés con las dos. A una sola punta entra uno de los dos porcentajes; a doble punta, la suma.'.replace('hacés', vos ? 'hacés' : 'hace') }), tb),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Volver a los de partida', onclick: function () { pon(AU); } }), el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () {
        var E = {}; for (var j = 0; j < AU.length; j++) { var b = AU[j], x = lee(b.id), o = {}; if (!(x.op > 200)) { toast('Revisá el escenario ' + b.n.toLowerCase() + ': falta el Ticket Promedio o los honorarios.', { kind: 'error' }); return; } Q.forEach(function (q) { if (Math.abs(x[q[0]] - b[q[0]]) > (q[0] === 'p' ? 1 : 0.0004)) o[q[0]] = x[q[0]]; }); if (Object.keys(o).length) E[b.id] = o; }
        if (plnGuarda(a.id, { E: E })) { closeModal(true); toast('Escenarios guardados.'); setTimeout(gFill, 30); } } })]);
  }
  function plnEfeForm(X) {
    var a = X.a, vos = !!window.ASE_MODE, I = {}; var F = PLN_RA.map(function (r) { var t = X.T[r[0]], i = I[r[0]] = plnIn(t.de === 'mano' ? Math.round(t.v * r[2] * 100) / 100 : '', 1, r[1]); i.placeholder = n1(t.au * r[2]); return el('label', { class: 'pln-r' }, el('span', {}, el('b', { text: r[1] }), el('span', { class: 'sm', text: plnTxt(r[0], Object.assign({}, t, { de: t.deAu }), vos, false) })), i); });
    showModal(vos ? 'Tu efectividad' : 'Su efectividad', el('div', { class: 'pre-form pln-m' }, el('p', { class: 'sm', text: 'Dejá vacío lo que quieras que se calcule solo, con lo que se va anotando. Si escribís un número, se usa ese.' }), F), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () {
      var R = {}, mal = ''; PLN_RA.forEach(function (r) { var v = plnV(I[r[0]]); if (v == null) return; v = v / r[2]; if (!(v > 0) || (r[2] === 10 && v > 1) || v > 60) { mal = mal || r[1]; return; } R[r[0]] = v; }); if (mal) { toast('Revisá «' + mal + '».', { kind: 'error' }); return; } if (plnGuarda(a.id, { R: R })) { closeModal(true); toast('Guardado.'); setTimeout(gFill, 30); }
    } })]);
  }

  /* ---------- el objetivo, desde lo que cuesta vivir, trabajar y ahorrar (solo lo ve el asesor) ---------- */
  /* concepto y, si no es por mes, cuántas veces por año se paga. Son los mismos nombres del Excel: así se puede traer uno ya completo */
  var PLN_F = [[52, 'por semana'], [12, 'por mes'], [6, 'por bimestre'], [4, 'por trimestre'], [2, 'por semestre'], [1, 'por año']];
  var PLN_C = {
    p: [['Vivienda', 'home', ['Alquiler o cuota del crédito', 'Expensas', 'Cochera', 'Seguro de la vivienda', 'Impuesto municipal (ABL o tasa)', ['Impuesto provincial (ARBA)', 6], 'Limpieza de la casa', 'Jardín y arreglos']], ['Servicios', 'plug', ['Electricidad', 'Gas', 'Agua', 'Internet y cable', 'Celular', 'Streaming y aplicaciones']], ['Comida', 'receipt', ['Supermercado', 'Verdulería, carnicería y almacén', 'Salidas a comer y delivery']],
      ['Movilidad', 'pin', ['Combustible', 'Seguro del auto', ['Patente', 6], ['VTV', 1], ['Service y arreglos del auto', 2], 'Peajes y estacionamiento', 'Transporte público, taxis y apps']], ['Educación', 'grad', ['Colegio o jardín, cuota', ['Matrícula y útiles', 1], 'Terciario o universidad', 'Posgrado, idiomas y cursos']], ['Salud y deporte', 'hand', ['Prepaga u obra social', 'Consultas y medicamentos', 'Gimnasio y deportes', 'Peluquería y cuidado personal']],
      ['Ocio', 'gift', ['Salidas y eventos', ['Vacaciones', 1], 'Ropa', 'Regalos y cumpleaños', 'Mascotas: veterinario y alimento']], ['Bancos y deudas', 'wallet', ['Mantenimiento de cuentas', ['Caja de seguridad', 1], 'Cuotas y préstamos que ya venís pagando']], ['Otros', 'plus', []]],
    n: [['Portales y publicidad', 'mega', ['Zonaprop', 'Argenprop', 'Mercado Libre', 'Infocasas', 'Otros portales', 'Publicidad paga en redes', 'Carteles']], ['Material de cada propiedad', 'camera', ['Fotos profesionales', 'Videos', 'Dron', 'Renders y planos']], ['Marca personal', 'idcard', ['Plan de marketing', 'Community manager', ['Tarjetas personales', 1], ['Indumentaria', 1]]], ['Clientes', 'users', ['Reuniones: café y almuerzos', 'Regalos']],
      ['Movilidad y teléfono', 'phone', ['Nafta, taxis y estacionamiento del trabajo', 'Celular del trabajo']], ['Tecnología', 'monitor', [['Computadora y accesorios', 1], 'Programas e inteligencia artificial']], ['Formación y red Coldwell', 'book', ['Coach o mentor', ['Cursos', 1], ['Gen Blue', 1], ['Live Fest', 1], ['Otros eventos', 1]]], ['Impuestos y contador', 'calc', ['Monotributo o autónomos', 'Ingresos Brutos', 'Contador']], ['Otros', 'plus', []]] };
  var PLN_A = ['Fondo para los meses sin cobrar', 'Viaje', 'Remodelación', 'Construcción', 'Inversión a futuro'];
  function plnRef(aid) { return tfDb().collection('relaciones/' + aid + '/cuenta').doc('plan'); }
  function plnTrae(aid) {
    if (!tfDb()) return; function pone(d) { var x = dbEx(d) ? tkJson((d.data() || {}).d) : {}; var g = { L: x.L || {}, X: x.X || [], A: x.A || [], z: +x.z || 0 }; if (x.c && +x.c.v > 0) g.c = { v: +x.c.v, f: x.c.f || '' }; return g; }
    if (PLN.ga === aid) {   /* ya está; si pasó un rato, se mira si lo cambió desde otro aparato */
      if (!/^ok/.test(PLN.est) || Date.now() - PLN.t0 < 300000) return; PLN.t0 = Date.now(); plnRef(aid).get().then(function (d) { var g = pone(d); if (/^ok/.test(PLN.est) && PLN.ga === aid && JSON.stringify(g) !== JSON.stringify(PLN.g)) { PLN.g = g; plnCotBase(g.c || (PLN.f0 || {}).c); plnListo(); } }).catch(function () {}); return;
    }
    PLN.ga = aid; PLN.g = null; PLN.est = 'va'; PLN.t0 = Date.now();
    plnRef(aid).get().then(async function (d) { var g = pone(d), c = g.c || await plnCotDe(aid, g); if (PLN.ga !== aid) return; PLN.g = g; plnCotBase(c); PLN.est = 'ok'; if (c && !g.c && !c.no && plnTot().z) { PLN.est = 'falta'; plnGraba(); } plnListo(); }).catch(function (e) { console.error('Mi plan', e); PLN.est = 'mal'; setTimeout(function () { if (PLN.est === 'mal') PLN.ga = ''; }, 4000); plnListo(); });
  }
  /* con una ventana abierta se espera a que la cierre */
  function plnListo() { if (document.querySelector('#modal[open]')) { setTimeout(plnListo, 400); return; } if (gOpen && gOpen.tab === 'neg') tasAseRefreshSafe(); }
  /* se guarda solo, un momento después de escribir */
  function plnAnota() { PLN.est = 'falta'; clearTimeout(PLN.t); PLN.t = setTimeout(plnGraba, 900); plnEstado(); }
  function plnGraba() {
    if (!PLN.g || !PLN.ga || PLN.est !== 'falta') return; clearTimeout(PLN.t); PLN.t = null; PLN.est = 'va2'; plnEstado();
    if ((PLN.f0 || {}).c) { PLN.g.c = plnC(); PLN.ed = { k: plnClave(PLN.g), c: PLN.g.c }; } else delete PLN.g.c;
    plnRef(PLN.ga).set({ ase: PLN.ga, t: new Date().toISOString(), d: JSON.stringify(PLN.g) }).then(function () { if (PLN.est === 'va2') PLN.est = 'ok2'; plnEstado(); }, function (e) { console.error('Mi plan', e); PLN.est = 'falta'; plnEstado(); toast('No se pudo guardar. Revisá la conexión: lo que cargaste sigue en pantalla.', { kind: 'error' }); });
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden && PLN.est === 'falta') plnGraba(); });
  function plnEstado() { var n = document.querySelector('.pln-gu'); if (n) n.textContent = { falta: 'Guardando…', va2: 'Guardando…', ok2: 'Guardado' }[PLN.est] || ''; }
  /* ----- el dólar de esta cuenta -----
     Mientras arma sus números se usa el del día. Cuando fija su objetivo queda guardado con la cuenta (g.c: valor y fecha) y no se mueve más, aunque entre a
     mirarla. Si después cambia un importe, toma el del día del cambio y queda ese; si lo vuelve a dejar como estaba, vuelve el de antes.
     PLN.f0 es la cuenta como se abrió o se fijó, y PLN.ed, como se guardó la última vez. Los nombres no cuentan: no cambian ningún número. */
  function plnClave(g) { return JSON.stringify([Object.keys(g.L).sort().map(function (k) { return [k, g.L[k]]; }), g.X.filter(function (x) { return +x.m; }).map(function (x) { return [x.h, x.m, x.o, x.f]; }), g.A.filter(function (x) { return +x.q; }).map(function (x) { return [x.o, x.q, x.y, x.k]; }), +g.z || 0]); }
  function plnCotBase(c) { PLN.f0 = { k: plnClave(PLN.g), c: c || null }; PLN.ed = null; }
  function plnC() { var d = cotDia(), f = PLN.f0, k; if (!f || !f.c || !PLN.g) return d; k = plnClave(PLN.g); return k === f.k ? f.c : PLN.ed && PLN.ed.k === k ? PLN.ed.c : d; }
  function plnQuieto() { var f = PLN.f0; if (!f || !f.c || !PLN.g) return false; var k = plnClave(PLN.g); return k === f.k || !!(PLN.ed && PLN.ed.k === k); }
  function plnCot() { return plnC().v; }
  /* fijó su objetivo: el dólar con el que hizo la cuenta queda con ella */
  function plnFija(aid) { if (!PLN.g || PLN.ga !== aid || !plnTot().z) return; var c = plnC(); plnCotBase({ v: c.v, f: c.f }); PLN.est = 'falta'; plnGraba(); }
  /* los objetivos que se fijaron antes de que se guardara el dólar (30/12/2026): hasta el 28/12 era el de Ajustes, 1535; después, el oficial de ese día.
     Se busca una sola vez y queda guardado; si no se consigue, se usa el de hoy y se vuelve a buscar la próxima */
  async function plnCotDe(aid, g) {
    var O = plnLee(aid).o || {}, q = Object.keys(O).map(function (y) { return O[y]; }).filter(function (x) { return x && +x.v && x.t; }).sort(function (a, b) { return a.t < b.t ? 1 : -1; })[0]; if (!q) return null; var V = { v: 1535, f: '' }; if (q.t < '2026-12-29') return V;
    if (q.t === '2026-12-29' && q.g) { var a = gGet('asesores', aid) || (window.ASE_MODE.portal || {}).a || { id: aid }, g0 = PLN.g, f0 = PLN.f0, si; PLN.g = g; PLN.f0 = { k: plnClave(g), c: V }; try { si = [quedaAt(a, q.t), splitAt(a, q.t)].some(function (p) { return Math.round(plnBruto(plnTot().z, p == null ? 0.5 : p)) === Math.round(q.v); }); } catch (e) {} PLN.g = g0; PLN.f0 = f0; if (si) return V; }
    /* el que se veía ese día es el del día anterior, que es el último publicado */
    var f, v = 0, i; for (i = 1; i < 6 && !v; i++) { f = addDaysStr(q.t, -i); v = await Promise.race([dolarDe(f), new Promise(function (r) { setTimeout(function () { r(0); }, 2500); })]); } return v ? { v: v, f: f } : Object.assign({ no: 1 }, cotDia());
  }
  function plnCoTx() { var c = plnC(); return plnQuieto() ? 'Dólar a $ ' + fmtN(c.v) + (c.f ? ', del ' + dmy(c.f) : '') + '. Queda fijo: cambia solo si cambiás tus números' : cotTx(); }
  function plnUA(v) { return (+v[0] || 0) * (+v[2] || 12) / (v[1] === 'U$S' ? 1 : plnCot()); }   /* dólares por año */
  function plnAho(x) { var c = x.o === '$' ? plnCot() : 1, k = +x.k || 0, m = +x.q && k ? Math.max(0, x.q - (+x.y || 0)) / k / c : 0; return [m, m * Math.min(k, 12)]; }
  function plnTot() { var g = PLN.g, t = { p: 0, n: 0, a: 0 }; Object.keys(g.L).forEach(function (k) { t[k.charAt(0)] += plnUA(g.L[k]); }); g.X.forEach(function (x) { t[x.h] += plnUA([x.m, x.o, x.f]); }); g.A.forEach(function (x) { t.a += plnAho(x)[1]; }); t.t = t.p + t.n + t.a; t.z = g.z || t.t; return t; }
  function plnPesos(us, per) { return '$ ' + fmtN(Math.round(us * plnCot() / per / 100) * 100); }
  function plnGastos(D) {
    var vos = !!window.ASE_MODE, a = D.a, volver = el('button', { type: 'button', class: 'linkbtn pln-vo', onclick: ngIr('pla') }, '‹ Volver a ' + (vos ? 'mi plan' : 'su plan')); if (PLN.de !== a.id) { PLN.de = a.id; PLN.y = 0; } if (plnAnios().indexOf(PLN.y) < 0) PLN.y = plnAnioDe();
    if (!vos || !aseLive()) return [volver, ngCard('Sus gastos y ahorros', '', [el('p', { class: 'sm', text: 'Acá el asesor carga lo que le cuesta vivir, lo que le cuesta trabajar y lo que quiere ahorrar, y de eso sale su objetivo. Es privado: la oficina recibe solo el objetivo.' })])];
    plnTrae(a.id); if (!PLN.g) return [volver, ngCard('Tu objetivo, con tus gastos', '', [el('p', { class: 'sm', text: PLN.est === 'mal' ? 'No se pudo abrir lo que tenías cargado. Revisá la conexión y volvé a entrar.' : 'Abriendo lo que tenías cargado…' })])];
    var g = PLN.g, S = [['p', 'Gastos personales'], ['n', 'Gastos del negocio'], ['a', 'Ahorro'], ['o', 'Objetivo']], SC = [['p', 'Personales'], ['n', 'Del negocio'], ['a', 'Ahorro'], ['o', 'Objetivo']], i = Math.max(0, S.map(function (s) { return s[0]; }).indexOf(PLN.paso)), k = S[i][0], tot = el('div', { class: 'pln-to' }), SB = {};
    function ir(n) { return function () { plnGraba(); PLN.paso = S[n][0]; gFill(); try { $('#gpBody').scrollTop = 0; window.scrollTo(0, 0); } catch (e) {} }; }
    function pinta() {
      var t = plnTot(); Object.keys(SB).forEach(function (c) { var s = 0, q = 0; Object.keys(g.L).forEach(function (l) { if (l.indexOf(k + '|' + c + '|') === 0 && +g.L[l][0]) { s += plnUA(g.L[l]); q++; } }); g.X.forEach(function (x) { if (x.h === k && x.c === c && +x.m) { s += plnUA([x.m, x.o, x.f]); q++; } }); SB[c].textContent = q ? plnPesos(s, 12) + ' por mes' : ''; });
      var v = t[k] || 0; tot.replaceChildren(el('span', {}, el('b', { text: k === 'a' ? usd(v / 12) + ' por mes' : plnPesos(v, 12) + ' por mes' }), el('span', { class: 'sm', text: usd(v) + ' en el año' })), el('span', { class: 'pln-gu sm' })); var co = document.querySelector('.pln-co'); if (co) co.textContent = plnCoTx(); plnEstado();
    }
    function mon(v, fn) { var s = el('select', { 'data-nosearch': '1', 'aria-label': 'Moneda' }, ['$', 'U$S'].map(function (m) { return el('option', { value: m, text: m }); })); s.value = v || '$'; s.addEventListener('change', function () { fn(s.value); }); return s; }
    function imp(v, lbl, fn) { var n = plnIn(v || '', 0, lbl); n.classList.add('pln-i'); n.placeholder = '0'; n.addEventListener('input', function () { fn(plnV(n) || 0); }); n.addEventListener('keydown', function (e) { if (e.key !== 'Enter') return; e.preventDefault(); var T = [].slice.call(document.querySelectorAll('.pln-i')).filter(function (x) { return x.offsetParent; }), j = T.indexOf(n); if (T[j + 1]) { T[j + 1].focus(); T[j + 1].select(); } else n.blur(); }); return n; }
    function frec(v, fn) { var s = el('select', { 'data-nosearch': '1', 'aria-label': 'Cada cuánto' }, PLN_F.map(function (f) { return el('option', { value: String(f[0]), text: f[1] }); })); s.value = String(v || 12); s.addEventListener('change', function () { fn(+s.value); }); return s; }
    function linea(c, q) {
      var n = Array.isArray(q) ? q[0] : q, f0 = Array.isArray(q) ? q[1] : 12, id = k + '|' + c + '|' + n, v = g.L[id] ? g.L[id].slice() : [0, '$', f0]; function pon(j) { return function (x) { v[j] = x; if (+v[0]) g.L[id] = v.slice(); else delete g.L[id]; pinta(); plnAnota(); }; }
      return el('div', { class: 'pln-l' }, el('span', { class: 'pln-ln', text: n }), mon(v[1], pon(1)), imp(v[0], n, pon(0)), frec(v[2], pon(2)), el('span'));
    }
    function extra(x) {
      function pon(j) { return function (v) { x[j] = v; pinta(); plnAnota(); }; } var n = el('input', { type: 'text', class: 'pln-nx', placeholder: 'Qué es', 'aria-label': 'Qué gasto es', value: x.n || '', maxlength: 60 }); n.addEventListener('input', function () { x.n = n.value; plnAnota(); });
      return el('div', { class: 'pln-l' }, n, mon(x.o, pon('o')), imp(x.m, x.n || 'Otro gasto', pon('m')), frec(x.f, pon('f')), el('button', { type: 'button', class: 'car-dx', 'aria-label': 'Quitar', text: '×', onclick: function (e) { g.X.splice(g.X.indexOf(x), 1); e.currentTarget.closest('.pln-l').remove(); pinta(); plnAnota(); } }));
    }
    function cate(c, j) {
      var b = SB[c[0]] = el('span', { class: 'sm' }), ks = k + '|' + c[0], d = el('details', { class: 'pln-d' }, el('summary', {}, icon(c[1], 17), el('b', { text: c[0] }), b)), box = el('div', { class: 'pln-dl' }, c[2].map(function (q) { return linea(c[0], q); }), g.X.filter(function (x) { return x.h === k && x.c === c[0]; }).map(extra));
      d.open = PLN.ab[ks] != null ? PLN.ab[ks] : !j; d.addEventListener('toggle', function () { PLN.ab[ks] = d.open; });
      d.append(box, el('button', { type: 'button', class: 'linkbtn', text: '+ Agregar otro', onclick: function () { var x = { h: k, c: c[0], n: '', m: 0, o: '$', f: 12 }; g.X.push(x); var n = extra(x); box.append(n); n.querySelector('input').focus(); } })); return d;
    }
    function ahorro(x, fijo) {
      var r = el('span', { class: 'sm' }), n = fijo ? el('b', { text: x.n }) : el('input', { type: 'text', placeholder: 'Qué querés lograr', 'aria-label': 'Qué querés lograr', value: x.n || '', maxlength: 60 }); if (!fijo) n.addEventListener('input', function () { x.n = n.value; pon(); });
      function pon() { var j = g.A.indexOf(x), si = +x.q || !fijo; if (si && j < 0) g.A.push(x); if (!si && j >= 0) g.A.splice(j, 1); cu(); pinta(); plnAnota(); } function cu() { var t = plnAho(x); r.textContent = t[0] ? usd(t[0]) + ' por mes' + (+x.k > 12 ? '. En los próximos 12 meses, ' + usd(t[1]) : '') : +x.q && !+x.k ? 'Falta en cuántos meses' : ''; } cu();
      function c(t, j) { return el('label', { class: 'field' }, el('span', { text: t }), imp(x[j], t + ', ' + (x.n || ''), function (v) { x[j] = v; pon(); })); }
      return el('div', { class: 'pln-a' }, el('div', { class: 'pln-ah' }, n, mon(x.o, function (v) { x.o = v; pon(); }), fijo ? null : el('button', { type: 'button', class: 'car-dx', 'aria-label': 'Quitar', text: '×', onclick: function (e) { var j = g.A.indexOf(x); if (j >= 0) g.A.splice(j, 1); e.currentTarget.closest('.pln-a').remove(); pinta(); plnAnota(); } })), el('div', { class: 'pln-ai' }, c('Cuánto necesitás', 'q'), c('Cuánto ya tenés', 'y'), c('En cuántos meses', 'k')), r);
    }
    var B = [];
    if (k === 'p' || k === 'n') B = [ngCard('', 'pln-g', [el('p', { class: 'sm', text: k === 'p' ? 'Con precios de hoy, y solo lo que te corresponde. Lo que pagás con tarjeta va en su categoría: no cargues también el resumen, porque lo contarías dos veces.' : 'Solo lo que pagás vos, no lo que pone la oficina. Si un gasto es mitad personal y mitad de trabajo, repartilo entre los dos pasos.' }), PLN_C[k].map(cate)])];
    else if (k === 'a') { var fm = plnTot().p / 4, A0 = PLN_A.map(function (n) { return g.A.filter(function (x) { return x.n === n; })[0] || { n: n, o: 'U$S', q: 0, y: 0, k: 0 }; }), ot = g.A.filter(function (x) { return PLN_A.indexOf(x.n) < 0; }), bx = el('div', { class: 'pln-as' }, A0.map(function (x) { return ahorro(x, true); }), ot.map(function (x) { return ahorro(x, false); }));
      B = [ngCard('', 'pln-g', [el('p', { class: 'sm', text: 'Lo que querés lograr con lo que ganes. Si te lleva más de un año, se cuenta solo lo que tenés que guardar en los próximos 12 meses.' + (fm ? ' Para el fondo, una referencia: tres meses de tus gastos personales son ' + usd(fm) + '.' : '') }), bx, el('button', { type: 'button', class: 'linkbtn', text: '+ Agregar otro', onclick: function () { var x = { n: '', o: 'U$S', q: 0, y: 0, k: 0 }, n = ahorro(x, false); bx.append(n); n.querySelector('input').focus(); } })])]; }
    else B = [plnFin(a, S, ir)];
    if (k !== 'o') pinta();
    return [el('div', { class: 'pln-ca0' }, volver, el('span', { class: 'sm pln-pv' }, icon('shield', 15), 'Solo lo ves vos. La oficina recibe nada más que el objetivo.')), pest(window.innerWidth < 760 ? SC : S, k, function (x) { ir(S.map(function (s) { return s[0]; }).indexOf(x))(); }), k === 'o' ? null : tot,
      k === 'p' ? el('p', { class: 'sm pln-ex' }, '¿Ya completaste el Excel «Mis números»? ', el('button', { type: 'button', class: 'linkbtn', text: 'Traerlo', onclick: function () { plnElige(a); } }), '. Si preferís hacerlo en el Excel, ', el('a', { class: 'linkbtn', href: OB_ARCH.t1.u, download: OB_ARCH.t1.n, text: 'bajalo vacío' }), '.') : null, B, el('div', { class: 'pln-pie' }, i ? el('button', { type: 'button', class: 'btn', text: 'Atrás', onclick: ir(i - 1) }) : el('span'), el('span', { class: 'sm pln-co', text: k === 'o' ? '' : plnCoTx() }), k === 'o' ? el('span') : el('button', { type: 'button', class: 'btn primary', text: 'Seguir: ' + S[i + 1][1].toLowerCase(), onclick: ir(i + 1) }))];
  }
  /* el último paso: los tres totales y el objetivo que sale de ahí */
  function plnFin(a, S, ir) {
    var g = PLN.g, y = PLN.y, sp = quedaAt(a, todayStr()), t = plnTot(), box = el('div', { class: 'pln-fi' }), oz = plnIn(g.z || '', 0, 'Otro número'), hr = el('input', { type: 'checkbox' }); if (sp == null) sp = 0.5; oz.placeholder = t.t ? fmtN(Math.round(t.t)) : '';
    function pinta() {
      t = plnTot(); var b = plnBruto(t.z, sp), P = plnLee(a.id), Y = plnAnio(a, y, P), ob = Math.round(Y.obj) || 0, T = plnEfe(a, P), x = plnEsc(a, P).filter(function (e) { return e.id === (P.e || 'esp'); })[0] || {}, ya = Math.round(Y.obj) === b && !(Y.pe && !Y.pe.g), c; Y.obj = b; Y.F = Math.max(0, b - Y.real - Y.pi); c = plnCuenta(x, Y, T);
      if (!t.z) { box.replaceChildren(el('p', { class: 'sm', text: 'Cargá tus gastos y lo que querés ahorrar, o escribí arriba cuánto te tiene que quedar.' })); return; }
      box.replaceChildren(el('p', { class: 'ng-fr', text: plnNb('Para que te queden ' + usd(Math.round(t.z)) + ' con tu ' + pctTxt(sp, 1) + ', tenés que facturar ' + usd(b)) }), el('p', { text: 'En el escenario ' + x.n.toLowerCase() + ' son ' + ngN(c.ops, 'operación', 'operaciones') + (Y.act ? ' de acá a fin de año' : ' en el año') + ' y ' + Math.max(25, c.sem) + ' contactos por semana.' }),
        ob && ob !== b ? el('p', { class: 'sm', text: 'Tu objetivo ' + y + ' es de ' + usd(ob) + ' y sigue igual hasta que toques «Usarlo como mi objetivo».' }) : null,
        el('label', { class: 'check' }, hr, el('span', {}, 'Completar también «Tu hora»: ' + usd(t.n / 12) + ' por mes de gastos del negocio y ' + usd(Math.max(0, t.z - t.n)) + ' que querés ganar. ', el('b', { text: 'Esos dos números sí los ve la oficina.' }))),
        el('div', { class: 'row-wrap' }, el('button', { type: 'button', class: 'btn primary', text: ya ? (hr.checked ? 'Completar «Tu hora»' : 'Ya es tu objetivo ' + y) : 'Usarlo como mi objetivo ' + y, disabled: ya && !hr.checked || null, onclick: function () {
          var mas = hr.checked ? { gastos: Math.round(t.n / 12), gastosMon: 'U$S', deseado: Math.round(Math.max(0, t.z - t.n)), deseadoMon: 'U$S' } : null; plnGraba(); if (!ya && !plnPone(a, y, b, 1)) return; if (mas) { var n = gGet('negocio', a.id) || {}; if (n.horasSem == null) mas.horasSem = 40; if (n.semanas == null) mas.semanas = 46; gUpd('negocio', a.id, mas); } toast(ya ? 'Listo: «Tu hora» quedó completa.' : 'Tu objetivo ' + y + ' es de ' + usd(b) + '. La oficina lo ve y lo confirma.'); ngIr('pla')();
        } }))); hr.onchange = pinta;
    }
    oz.addEventListener('input', function () { g.z = plnV(oz) || 0; plnAnota(); pinta(); }); pinta();
    return ngCard('Lo que te tiene que quedar en ' + (PLN.y || ''), 'pln-g', [el('dl', { class: 'ng-dl pln-dt' }, [['p', t.p], ['n', t.n], ['a', t.a]].map(function (x, i) { return el('div', {}, el('dt', {}, el('button', { type: 'button', class: 'linkbtn', text: S[i][1], onclick: ir(i) })), el('dd', { text: usd(x[1]) })); }), el('div', { class: 'to' }, el('dt', { text: 'Total del año' }), el('dd', { text: usd(t.t) }))), fld('¿Preferís usar otro número?', oz, 'Opcional: lo que querés que te quede en el año, en dólares. Si lo dejás vacío, se usa el total.'), box, el('p', { class: 'sm' }, plnCoTx() + '. ', el('span', { class: 'pln-gu' }))]);
  }
  /* traer el Excel ya completo: se leen las hojas 1, 2 y 3 por el nombre de cada concepto */
  function plnElige(a) { var f = el('input', { type: 'file', accept: '.xlsx', hidden: true }); document.body.append(f); f.addEventListener('change', function () { var x = f.files[0]; f.remove(); if (x) plnExcel(x, a); }); f.click(); }
  async function plnExcel(f, a) {
    try {
      var H = await xlsxHojas(await f.arrayBuffer()), g = { L: {}, X: [], A: [], z: 0 }, n = 0, num = function (v) { return Math.round((parseFloat(String(v || '').replace(',', '.')) || 0) * 100) / 100; }, vio = 0, tx = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
      H.forEach(function (h) {
        var q = norm(h.n), k = /personal/.test(q) ? 'p' : /negocio/.test(q) ? 'n' : '', cat = null; if (k) { vio++; h.R.forEach(function (r) {
          var b = tx(r[1]), c = tx(r[2]), m = num(r[3]), K = PLN_C[k].filter(function (z) { return z[0] === b; })[0]; if (/^ejemplo/i.test(b)) return; if (!c && K) { cat = K; return; } if (!cat || !/^(\$|U\$S)$/.test(c) || !(m > 0)) return;
          var v = (PLN_F.filter(function (z) { return z[1] === tx(r[4]).toLowerCase(); })[0] || [12])[0], ya = cat[2].some(function (z) { return (Array.isArray(z) ? z[0] : z) === b; }) && !g.L[k + '|' + cat[0] + '|' + b]; if (ya) g.L[k + '|' + cat[0] + '|' + b] = [m, c, v]; else g.X.push({ h: k, c: cat[0], n: b === 'Otro' ? '' : b.slice(0, 60), m: m, o: c, f: v }); n++;
        }); } else if (/ahorro/.test(q)) h.R.forEach(function (r) { var b = tx(r[1]), m = num(r[3]); if (!b || /^ejemplo|^total|^para tener|^qu. quer/i.test(b) || !/^(\$|U\$S)$/.test(tx(r[2])) || !(m > 0)) return; g.A.push({ n: /^otro objetivo$/i.test(b) ? '' : b.slice(0, 60), o: tx(r[2]), q: m, y: num(r[4]), k: Math.round(num(r[5])) }); n++; });
        else if (/^4|objetivo/.test(q)) h.R.forEach(function (r) { if (/otro n.mero/i.test(tx(r[2])) && num(r[3]) > 0) g.z = num(r[3]); });
      });
      if (vio < 2) { toast('Ese archivo no es la planilla «Mis números».', { kind: 'error' }); return; } if (!n) { toast('La planilla está sin completar: no hay importes para traer.', { kind: 'error' }); return; }
      if (PLN.g && plnTot().t && !(await confirmBox('Traer la planilla', 'Se reemplaza lo que ya tenías cargado acá por lo que dice el Excel.', 'Traerla'))) return;
      PLN.g = g; plnAnota(); toast('Se cargaron ' + ngN(n, 'importe', 'importes') + ' de tu planilla.'); gFill();
    } catch (e) { console.error('Mis números', e); toast('No se pudo leer ese archivo. Tiene que ser el Excel «Mis números», en formato .xlsx.', { kind: 'error' }); }
  }
