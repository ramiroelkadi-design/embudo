  /* ===================== La reunión de equipo: junta los datos, deja preparar las láminas y las presenta ===================== */
  var REU = { P: null, O: null, ind: null, X: null };
  /* de la foto de Tokko van, en orden: la grande sin marca de agua, la grande con marca y la chica */
  function fotosDe(p, n) { var L = []; if (!p) return L; var u = (p.fotos || [])[n || 0]; if (u && typeof u !== 'string') u = u.image || u.url || ''; if (u) { if (/\/w_pics\//.test(u)) L.push(u.replace('/w_pics/', '/pictures/')); L.push(u); } if (p.foto && !n) L.push(p.foto); return L.filter(function (x, i) { return L.indexOf(x) === i; }); }
  function capDeX(x) { var t = x.tokko && x.tokko.id, p = t ? capPorTid(t) : null, k; if (p) return p; k = fotoK(x.propiedad || x.direccion); if (!k) return null; var L = G.captaciones.filter(function (c) { return (c.foto || (c.fotos || []).length) && fotoK(c.dir) === k; }); return L.filter(function (c) { return norm(c.loc) === norm(x.localidad); })[0] || (L.length === 1 ? L[0] : null); }
  function reuSem() { return Math.floor((parseDay(todayStr()) - new Date(2024, 0, 1)) / 6048e5); }

  /* todo lo que muestran las láminas (la forma de cada parte está en 31_pantalla.js). Acá no van comisiones: el objetivo sale solo como porcentaje */
  function pantDatos() {
    var hoy = todayStr(), y = +hoy.slice(0, 4), m = +hoy.slice(5, 7), md = hoy.slice(5), act = capUnicas(capAct()), sem = reuSem(), D = {}, d15 = addDaysStr(hoy, -15), nuevas = [];
    function alta(p) { return String(p.alta || p.primeraVez || '').slice(0, 10); } function qn(id) { var a = gGet('asesores', id); return { n: a ? aseFull(a) : 'Sin asesor', f: a && a.foto || '' }; } function dirs(p) { return dirPub(p.dir || p.titulo || ''); }
    function pre(p) { var v = capVenta(p) || (p.ops || []).filter(function (o) { return o.precio; })[0]; return v && v.precio ? { p: money(v.precio, v.mon), op: /venta/i.test(v.op) ? '' : /temp/i.test(v.op) ? 'temporario' : 'por mes' } : { p: 'A consultar', op: '' }; }
    function pone(k, fn) { try { var x = fn(); if (x) D[k] = x; } catch (e) { console.error('Pantalla: ' + k, e); } } function largo(f, a) { return cap(parseDay(f).toLocaleDateString('es-AR', a ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { weekday: 'long', day: 'numeric', month: 'long' })).replace(',', ''); }
    D.fechaL = largo(hoy, 1); nuevas = act.filter(function (p) { return alta(p) >= d15; }).sort(function (a, b) { return alta(a) < alta(b) ? 1 : -1; });

    pone('num', function () {
      var C = cierresDe(y), A = cierresDe(y - 1).filter(function (c) { return String(c.fecha).slice(5, 10) <= md; }), s = cStats(C), obj = 0, M = []; if (C.length < 3) return null; aseActive().forEach(function (a) { obj += a.objetivos && +a.objetivos[String(y)] || 0; });
      if (s.volVenta) M.push(['U$S ' + pzPlata(s.volVenta), 'en propiedades vendidas']); if (s.ticket) M.push(['U$S ' + pzPlata(s.ticket), 'Ticket Promedio de venta']); if (obj && s.bruto) M.push([pctTxt(s.bruto / obj, 0), 'del objetivo del año', s.bruto / obj, expFrac(y)]);
      if (M.length < 3) { var V = vendidosDB().filter(function (v) { return v.fecha.slice(0, 4) === String(y) && v.dias > 0; }); if (V.length > 4) M.push([fmtN(V.reduce(function (t, v) { return t + v.dias; }, 0) / V.length) + ' días', 'de promedio hasta venderse']); }
      return { t: 'Así venimos en ' + y, ops: C.length, sub: [s.ventas ? s.ventas + (s.ventas === 1 ? ' venta' : ' ventas') : '', s.alq ? s.alq + (s.alq === 1 ? ' alquiler' : ' alquileres') : ''].filter(Boolean).join(' y '), va: A.length >= 12 ? C.length / A.length - 1 : null, vaT: 'contra ' + (y - 1) + ' a esta fecha', mes: m - 1, meses: MES3.map(function (x, i) { return i < m ? cierresDe(y, i + 1).length : null; }), M: M };
    });
    pone('cie', function () {
      var C = cierresDe(y, m), mm = m; if (!C.length || (+hoy.slice(8) < 8 && C.length < 3)) { var ma = m === 1 ? 12 : m - 1, B = cierresDe(m === 1 ? y - 1 : y, ma); if (B.length > C.length) { C = B; mm = ma; } } if (!C.length) return null;
      return { t: 'Cierres de ' + MESES[mm - 1], n: C.length, t2: (C.length === 1 ? 'cierre en\n' : 'cierres en\n') + MESES[mm - 1], L: C.slice().sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; }).map(function (c) { var p = capDeX(c); return { foto: fotosDe(p), d: dirPub(c.direccion || ''), z: c.localidad || (p && p.loc) || '', op: c.operacion === 'venta' ? 'venta' : 'alquiler', q: cParts(c).map(function (x) { return qn(x.id); }) }; }) };
    });
    pone('opi', function () {
      var L = opiRtas().filter(function (o) { return opiPub(o) && !(o.r.e && o.r.e < 4) && haceD(o.r.f) <= 90; }).slice(0, 3), fal = 0; aseActive().forEach(function (a) { fal += opiFaltan(a.id, 45).length; });
      return { fal: fal, L: L.map(function (o) { var nm = o.r.p === 'si' ? o.r.nm : '', t = opiTx(o); return { e: o.r.e, t: t.length > 230 ? relCorta(t, 230) : t, n: nm || cap(opiRol(o)), r: nm ? cap(opiRol(o)) : '', q: qn(o.ase) }; }) };
    });
    pone('ran', function () {
      var oc = {}, op = {}; cierresDe(y).forEach(function (c) { cParts(c).forEach(function (x) { op[x.id] = (op[x.id] || 0) + 1; }); }); G.captaciones.forEach(function (p) { if (alta(p).slice(0, 4) === String(y)) { var a = capAse(p); if (a) oc[a] = (oc[a] || 0) + 1; } });
      function top(O) { return Object.keys(O).filter(function (k) { var a = gGet('asesores', k); return a && a.activo !== false && O[k]; }).map(function (k) { return { q: qn(k), v: O[k] }; }).sort(function (a, b) { return b.v - a.v || a.q.n.localeCompare(b.q.n, 'es'); }); }
      return [{ k: 'rop', t: 'Los que más\ncerraron', sub: 'Operaciones firmadas en ' + y + '.', u: function (v) { return v === 1 ? 'operación' : 'operaciones'; }, L: top(op) }, { k: 'rca', t: 'Los que más\ncaptaron', sub: 'Propiedades que sumaron en ' + y + '.', u: function (v) { return v === 1 ? 'captación' : 'captaciones'; }, L: top(oc) }];
    });
    pone('nue', function () { var L = nuevas.filter(function (p) { return fotosDe(p).length; }).slice(0, 15); return L.length ? { n: nuevas.length, sub: 'En los últimos 15 días', L: L.map(function (p) { return Object.assign({ foto: fotosDe(p), d: dirs(p), z: p.loc || '', q: qn(capAse(p)) }, pre(p)); }) } : null; });
    pone('baj', function () { var L = novedades().filter(function (p) { return p.de; }).map(function (p) { var a = capPrecioUSD({ ops: p.ops }); return { foto: fotosDe(capPorTid(p.tid) || p), d: p.dir, z: p.loc, de: p.de, a: a, pct: 1 - a / p.de, q: qn(p.a) }; }).filter(function (p) { return p.a > 0 && p.pct > 0; }); return L.length ? { L: L } : null; });
    pone('emp', function () { if (!consAll().length) return null; return act.filter(function (p) { var o = estDe(p); return o.dias >= 30 && !o.c30 && fotosDe(p).length && (p.ops || []).some(function (x) { return x.precio; }); }).sort(function (a, b) { function h(p) { return ((+p.tid % 9973) * 7919 + sem * 10473) % 9973; } return h(a) - h(b); }).slice(0, 4).map(function (p) { return Object.assign({ foto: fotosDe(p), d: dirs(p), z: p.loc || '', amb: p.amb || null, m2: capM2(p), dias: capAge(p), q: qn(capAse(p)) }, pre(p)); }); });
    pone('bus', function () {
      var PR = { alta: 0, media: 1, baja: 2 }, L = opoRows().filter(function (r) { return r.lado === 'c' && !OPO_CERR[r.etapa] && r.etapa !== 'pausa' && (r.r.zona || r.r.pres) && gGet('asesores', r.ase); }).sort(function (a, b) { return PR[a.prio] - PR[b.prio] || (String(a.ultimo || a.fecha) < String(b.ultimo || b.fecha) ? 1 : -1); });
      return L.length ? { n: L.length, L: L.slice(0, 12).map(function (r) { var b = r.r, a = String(b.amb || '').trim(); return { op: r.op, t: OPO_TIPO[r.tprop] && r.tprop && r.tprop !== 'otro' ? OPO_TIPO[r.tprop].replace(/ \/.*/, '') : 'Propiedad', amb: a && /^\d+$/.test(a) ? a + (a === '1' ? ' ambiente' : ' ambientes') : a, z: String(b.zona || '').slice(0, 70), p: +b.pres ? 'Hasta ' + money(b.pres, b.presMon || 'U$S') : 'Presupuesto abierto', q: qn(r.ase) }; }) } : null;
    });
    pone('con', function () {
      var R = consAll(), n = consCuenta(R, 7), a = consCuenta(R, 14, 7), O = {}, d = isoDia(7); if (!n) return null; R.forEach(function (r) { var k = r.fs.filter(function (f) { return f >= d; }).length; if (k) { var t = cpNom((r.p || [])[0]); t = t === 'Web' ? 'Nuestra web' : t === 'Otro' ? 'Otros' : t; O[t] = (O[t] || 0) + k; } });
      var S = act.map(function (p) { return [p, consCuenta(consDeProp(p.tid), 7)]; }).filter(function (x) { return x[1] > 0; }).sort(function (p, q) { return q[1] - p[1]; }).slice(0, 5);
      return { sem: n, va: a >= 10 ? n / a - 1 : null, por: Object.keys(O).map(function (k) { return [k, O[k]]; }).sort(function (p, q) { return (p[0] === 'Otros') - (q[0] === 'Otros') || q[1] - p[1]; }), L: S.map(function (x) { return { foto: fotosDe(x[0]), d: dirs(x[0]), z: x[0].loc || '', n: x[1], q: qn(capAse(x[0])) }; }) };
    });
    pone('mer', function () { return pantMer(REU.ind); });
    pone('m2', function () {
      var o = merOf(), z = o.zn, Z = [['Zona norte', z.v, 1]], yo = +o.mes.slice(0, 4), H = []; ['La Lucila', 'Vicente López', 'Olivos', 'Munro', 'Palermo', 'Núñez'].forEach(function (n) { var x = o.z.filter(function (q) { return q[0] === n; })[0]; if (x) Z.push(x); }); ['San Isidro', 'Tigre', 'San Fernando', 'Pilar'].forEach(function (n) { var x = o.pa.filter(function (q) { return q[0] === n; })[0]; if (x) Z.push(x); });
      var P = (z.h || []).slice(-10), mx = Math.max.apply(null, P.map(function (x) { return x[1]; })), mn = Math.min.apply(null, P.slice(1).map(function (x) { return x[1]; })); if (P.length) for (var i = P[0][0]; i < yo; i++) { var v = P.filter(function (x) { return x[0] === i; })[0]; H.push([v && (v[1] === mx || v[1] === mn) ? String(i) : '', v ? v[1] : null, v && (v[1] === mx || v[1] === mn) ? 1 : 0]); } H.push([merMes(o.mes, 1), z.v]);
      return { z: 'zona norte', v: z.v, a: z.a == null ? null : z.a / 100, m: z.m == null ? null : z.m / 100, h: P.length > 2 ? H : null, Z: Z.sort(function (a, b) { return b[1] - a[1]; }).slice(0, 11).map(function (x) { return { n: x[0], v: x[1], r: x[2] }; }), fu: merFuZ(o) + ': es lo que piden los avisos de departamentos. San Isidro, Tigre, San Fernando y Pilar: todo el partido.' + (o.cie && o.cie.v ? ' El de cierre se publica solo para la Ciudad: ' + usd(o.cie.v) + ' (UCEMA y RE/MAX, ' + merMes(o.cie.mes) + ').' : '') };
    });
    pone('esc', function () {
      var o = merOf(), e = o.esc, em = merEscM(o), yo = em.slice(0, 4), S = e.S || {}, A = S[yo] || [], B = S[yo - 1] || [], im = +em.slice(5) - 1; if (!e.n) return null; function pc(v) { return v == null ? null : v / 100; }
      var dc = escDice(o), an = 'contra un año antes'; return { t: dc.c, sub: 'En la Ciudad de Buenos Aires' + (dc.b ? ', ' + fmtN(e.n) + ' contra ' + fmtN(dc.b) : '') + '. ' + dc.s, y: +yo, hi: im, L: MES3.slice(0, im + 1).map(function (n, i) { return [n, A[i] == null ? null : A[i], B[i] == null ? null : B[i]]; }), M: [[fmtN(e.n), 'en la Ciudad en ' + MESES[im].toLowerCase(), pc(e.a), an], e.v ? [fmtN(e.v), 'en la Provincia' + (e.vm && e.vm !== em ? ' en ' + MESES[+e.vm.slice(5) - 1] : ''), pc(e.va), an] : null, e.h ? [fmtN(e.h), 'con crédito, en la Ciudad', pc(e.ha), an] : null, e.p ? ['U$S ' + fmtN(e.p), 'promedio en la Ciudad', pc(e.pa), an] : null].filter(Boolean), fu: 'Colegio de Escribanos de la Ciudad y de la Provincia de Buenos Aires.' };
    });
    pone('dat', function () { var L = merDatos(), i = sem % Math.max(1, L.length); return L.slice(i).concat(L.slice(0, i)).slice(0, 3).map(function (x) { return [x[1], x[2], x[3]]; }); });
    pone('not', function () { return merElige(4).map(function (n) { return { t: n.t, r: n.c, s: n.s, f: merFecha(n.f), u: n.u }; }); });
    pone('don', function () {
      var O = {}, n = 0; cierresDe(y).forEach(function (c) { if (c.operacion !== 'venta') return; var l = String(c.localidad || '').trim(), k = !l ? '' : jurisDe(l) === 'CABA' || /^(caba|capital( federal)?|ciudad aut)/i.test(l) ? 'CABA' : l; n++; if (!k) return; var q = O[norm(k)] = O[norm(k)] || { n: k === 'CABA' ? k : cap(k), v: 0, s: 0, t: 0 }, u = cValorUSD(c); q.v++; if (u > 0) { q.s += u; q.t++; } });
      var L = Object.keys(O).map(function (k) { return O[k]; }).sort(function (a, b) { return b.v - a.v; }), H = L.slice(0, 14), R = L.slice(14).reduce(function (t, x) { return t + x.v; }, 0); if (R) H.push({ n: 'Otras', v: R }); if (L.length < 3) return null;
      return { t: 'Dónde vendimos', sub: n + ' ventas en ' + y + ', con el Ticket Promedio de cada zona.', L: H.map(function (x) { return { n: x.n, v: x.v, s: x.t > 1 ? 'U$S ' + pzPlata(x.s / x.t) : '' }; }) };
    });
    pone('lvi', function () {
      var N = [], R = G.reservas.filter(rActive), T = (G.tasaciones || []).filter(function (t) { return (t.s || {}).dir && String(t.creado || '').slice(0, 7) === hoy.slice(0, 7); }).length, E = opoRows().filter(function (r) { return r.lado !== 'c' && (r.etapa === 'tasacion' || r.etapa === 'negociando'); }).length, Q = (G.cargas || []).filter(function (c) { return !c.ed && /^(revision|observada|aprobada)$/.test(c.estado || ''); }).length;
      if (R.length) N.push([R.length, R.length === 1 ? 'reserva en marcha' : 'reservas en marcha']); if (E) N.push([E, E === 1 ? 'propietario evalúa nuestra tasación' : 'propietarios evalúan nuestra tasación']); if (T) N.push([T, (T === 1 ? 'tasación hecha en ' : 'tasaciones hechas en ') + MESES[m - 1]]); if (Q) N.push([Q, Q === 1 ? 'propiedad por publicarse' : 'propiedades por publicarse']);
      var F = R.filter(function (r) { return r.fechaFirma && r.fechaFirma >= hoy && r.fechaFirma <= addDaysStr(hoy, 45); }).sort(function (a, b) { return a.fechaFirma < b.fechaFirma ? -1 : 1; }).slice(0, 6).map(function (r) { var f = r.fechaFirma; return { n: String(+f.slice(8, 10)), m: MES3[+f.slice(5, 7) - 1].toLowerCase(), d: dirPub(r.propiedad || ''), z: r.localidad || '', op: r.operacion === 'venta' || !r.operacion ? 'venta' : 'alquiler', q: (r.asesorIds || []).map(aseName).join(' y ') }; });
      return N.length || F.length ? { N: N, F: F } : null;
    });
    pone('ven', function () { var L = []; act.forEach(function (p) { var a = capAse(p), v = a && vtoInfo(a, p); if (v && v.d >= 0 && v.d <= 30) L.push({ dias: v.d, d: dirs(p), z: p.loc || '', q: qn(a) }); }); return L.sort(function (a, b) { return a.dias - b.dias; }); });
    pone('sem', function () {
      var L = [], F = ferMapa(), S = saludos(9); for (var i = 0; i < 9 && L.length < 6; i++) {
        var f = addDaysStr(hoy, i), w = parseDay(f).getDay(), T = guaTurnos(f), E = [], fe = F[f] ? F[f].n.replace(/ \(.*\)$/, '') : '', ce = guaCerrado(f, 'm') && guaCerrado(f, 't') ? guaCerrado(f, 't') : ''; if (!fe && ce && !/^Feriado/.test(ce)) fe = ce;
        G.reservas.forEach(function (r) { if (rActive(r) && String(r.fechaFirma || '').slice(0, 10) === f) E.push(['fir', 'Firma: ' + dirPub(r.propiedad || ''), (r.asesorIds || []).map(aseName).join(' y ')]); });
        ((typeof obInd === 'object' && obInd && obInd.grupos) || []).forEach(function (g) { var k = (g.fechas || []).indexOf(f); if (k >= 0) E.push(['ind', 'Inducción ' + (k + 1), indHora(g)]); });
        S.forEach(function (s) { if (s.fecha === f) E.push(['cum', (s.tipo === 'cumple' ? 'Cumple ' : s.tipo === 'aniv' ? s.texto.replace(' en la oficina', '') + ' de ' : s.texto + ': ') + aseFull(s.a), '']); });
        if (w === 0 && !E.length) continue; L.push({ d: i ? cap(parseDay(f).toLocaleDateString('es-AR', { weekday: 'long' })) : 'Hoy', n: String(+f.slice(8, 10)), hoy: !i, fer: fe, G: T.map(function (t) { var g = guaDe(f, t); return [GUA_T[t].h.replace(/ hs$/, ' h'), g ? String(g.nombre || aseName(g.aseId)) : '']; }), E: E });
      } return L;
    });
    pone('pra', function () { return praDe(sem); });
    pone('fes', function () {
      var v = {}, L = []; aseActive().forEach(function (a) { if (a.ingreso && haceD(a.ingreso) >= 0 && haceD(a.ingreso) <= 30) { v[a.id] = 1; L.push({ q: qn(a.id), t: 'Se suma al equipo', f: 'Desde el ' + dmy(a.ingreso).slice(0, 5) }); } });
      saludos(14).forEach(function (s) { if (v[s.a.id]) return; v[s.a.id] = 1; L.push({ q: qn(s.a.id), t: s.texto.replace(/ \(\d+\)/, ''), f: dayDiff(s.fecha) === 0 ? 'Hoy' : dayDiff(s.fecha) === 1 ? 'Mañana' : cap(parseDay(s.fecha).toLocaleDateString('es-AR', { weekday: 'long' })) + ' ' + +s.fecha.slice(8, 10) }); }); return L;
    });
    pone('fin', function () {
      var L = [], li = [], f, i, T; for (i = 0; i < 7; i++) { f = addDaysStr(hoy, i); T = guaTurnos(f); T.forEach(function (t) { if (!guaDe(f, t) && guaHoras({ fecha: f, turno: t }) > 0) li.push([f, t]); }); } if (li.length) L.push([li.length, li.length === 1 ? 'guardia para cubrir' : 'guardias para cubrir', (li.length === 1 ? 'Es ' : 'La próxima, ') + (dayDiff(li[0][0]) === 0 ? 'hoy' : 'el ' + parseDay(li[0][0]).toLocaleDateString('es-AR', { weekday: 'long' }) + ' ' + +li[0][0].slice(8)) + ', de ' + GUA_T[li[0][1]].h.replace(/ hs$/, ' h') + '.']);
      if (consAll().length) { var n = act.filter(function (p) { var o = estDe(p); return o.dias >= 45 && !o.c30; }).length; if (n) L.push([n, n === 1 ? 'precio para revisar con su dueño' : 'precios para revisar con sus dueños', 'Llevan más de 45 días publicadas y un mes sin consultas.']); }
      if ((D.ven || []).length) L.push([D.ven.length, D.ven.length === 1 ? 'autorización para renovar' : 'autorizaciones para renovar', D.ven[0].dias === 0 ? 'La primera vence hoy.' : 'La primera vence en ' + D.ven[0].dias + (D.ven[0].dias === 1 ? ' día.' : ' días.')]);
      var fi = G.reservas.filter(function (r) { return rActive(r) && r.fechaFirma && dayDiff(r.fechaFirma) >= 0 && dayDiff(r.fechaFirma) <= 7; }).length; if (fi) L.push([fi, fi === 1 ? 'firma en los próximos siete días' : 'firmas en los próximos siete días', 'Papeles y dinero, revisados dos días antes.']);
      if (D.con) L.push([D.con.sem, 'consultas para no dejar enfriar', 'Las de la última semana. La primera respuesta, en el día.']); return L.slice(0, 4);
    });
    pone('por', function () {
      var C = nuevas.filter(function (p) { return fotosDe(p).length && capPrecioUSD(p); }).sort(function (a, b) { return capPrecioUSD(b) - capPrecioUSD(a); }).slice(0, 4), p = C[sem % Math.max(1, C.length)] || act.filter(function (x) { return fotosDe(x).length; })[0], N = [], ff = (D.fes || []).length;
      if (nuevas.length) N.push([nuevas.length, nuevas.length === 1 ? 'propiedad nueva' : 'propiedades nuevas']); if (D.cie) N.push([D.cie.n, D.cie.t2.replace('\n', ' ')]); if (D.con) N.push([D.con.sem, 'consultas en la semana']); if (ff) N.push([ff, ff === 1 ? 'motivo para festejar' : 'motivos para festejar']);
      return { foto: fotosDe(p), f: largo(hoy), nums: N.slice(0, 4), d: p ? dirs(p) : '', z: p && p.loc || '', q: p ? qn(capAse(p)).n : '' };
    });
    D.pro = (REU.P || []).slice(); return D;
  }
  function pantMer(x) {
    if (!x) return null; var C = []; function poco(H) { var k = Math.max(1, Math.ceil(H.length / 22)); return H.filter(function (v, i) { return (H.length - 1 - i) % k === 0; }); }
    if (x.dol) C.push({ e: 'Dólar oficial', v: '$ ' + fmtN(x.dol.v), va: x.dol.d == null ? null : x.dol.d / 100, vt: 'en 30 días', h: poco(x.dol.h) });
    if (x.uva) { var U = x.uva, L = U.slice(0, 3), r = U[3] && U.filter(function (b, i) { return i > 2 && b[1] === U[3][1]; }).length; if (r) L.push([r > 1 ? 'Otros ' + r + ' bancos' : U[3][0], U[3][1]]); C.push({ e: 'Crédito hipotecario: la tasa más baja', v: fmtN(U[0][1], 1) + '%', s: 'más UVA', L: L.map(function (b) { return [b[0], fmtN(b[1], b[1] % 1 ? 1 : 0) + '%']; }) }); }
    if (x.inf) C.push({ e: 'Inflación de ' + MESES[+x.inf.f.slice(5, 7) - 1], v: fmtN(x.inf.v, 1) + '%', s: x.inf.ia ? fmtN(x.inf.ia, 1) + '% en 12 meses' : '', h: x.inf.h });
    if (x.rp) C.push({ e: 'Riesgo país', v: fmtN(x.rp.v), va: x.rp.d == null ? null : x.rp.d / 100, vt: 'en 30 días', h: poco(x.rp.h) });
    return C.length > 1 ? { C: C, fu: 'ArgentinaDatos' + (x.dol ? ', al ' + merFecha(x.dol.f) : '') + '. Las tasas y los requisitos los define cada banco.' } : null;
  }

  /* ----- qué se muestra y en qué orden: gConf.reunion = { no: [apagadas], ord: [orden], seg: segundos en la tele }. Las propias, en reunion/{id} ----- */
  function reuConf() { return Object.assign({ no: [], ord: [], seg: 14 }, gConf.reunion || {}); }
  function reuPon(f) { gSaveConf({ reunion: Object.assign(reuConf(), f) }); }
  function reuPropias() { return gDb.collection('reunion').get().then(function (sn) { var T = sn.docs.map(function (d) { var x = clone(d.data() || {}); x.id = d.id; return x; }).sort(function (a, b) { return String(a.creado) < String(b.creado) ? -1 : 1; }); REU.P = T.filter(function (x) { return x.k !== 'obj'; }); REU.O = T.filter(function (x) { return x.k === 'obj' && x.o; }); }, function () { REU.P = REU.P || []; REU.O = REU.O || []; }); }
  function reuOrden() {
    var c = reuConf(), P = (REU.P || []).map(function (x) { return 'pro:' + x.id; }), B = PZ_ORD.filter(function (k) { return k !== 'pro'; }), O = (c.ord || []).filter(function (k, i, L) { return (B.indexOf(k) >= 0 || P.indexOf(k) >= 0) && L.indexOf(k) === i; });
    B.forEach(function (k, i) { if (O.indexOf(k) < 0) O.splice(i ? O.indexOf(B[i - 1]) + 1 : 0, 0, k); }); P.forEach(function (k) { if (O.indexOf(k) < 0) { var f = O.indexOf('fin'); O.splice(f < 0 ? O.length : f, 0, k); } }); return O;
  }
  function reuCarga() { merArranca(); merNueTrae(); return Promise.all([merListo(), merInd().then(function (x) { REU.ind = x; }, function () {}), letraCB(), REU.P ? null : reuPropias()]); }
  function reuLams(ver, todas) { var D = pantDatos(), no = reuConf().no; D.ver = ver; return pantLams(D, reuOrden().filter(function (k) { return todas || no.indexOf(k) < 0; })); }
  /* una lámina en chico, para el índice y para preparar la reunión */
  function pzMini(x, W) { var m = pzEl('pz-mi'), n = pantPinta(x); n.querySelectorAll('.pz-f img').forEach(function (i) { i.loading = 'lazy'; }); m.append(n); function va() { var w = m.clientWidth; if (w) n.style.transform = 'scale(' + w / 1920 + ')'; } if (W) n.style.transform = 'scale(' + W / 1920 + ')'; if (window.ResizeObserver) new ResizeObserver(va).observe(m); else setTimeout(va, 50); return m; }

  /* ----- presentar ----- */
  ICONS.pausa = '<path d="M8 5v14M16 5v14"/>'; ICONS.play = '<path d="M7 4l13 8-13 8z"/>'; ICONS.x = '<path d="M6 6l12 12M18 6 6 18"/>'; ICONS.lleno = '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'; ICONS.indice = '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>';
  function pantalla(op) {
    op = op || {}; if (document.getElementById('tele')) return; var c0 = reuConf(), auto = !!op.auto, seg = Math.max(5, +c0.seg || 14), L = [], i = -1, T = null, lock = null, quieto = null, ver = 0, fs = 0, mio = 0, tx = null, ini = null;
    var st = pzEl('pz-st mv'), ba = pzEl('pz-ba'), nn = el('span', { class: 'nn' }), calmo = false; try { calmo = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    function b(ic, t, fn) { return el('button', { type: 'button', 'aria-label': t, title: t, onclick: function (ev) { ev.stopPropagation(); fn(); } }, icon(ic, 20)); }
    var bp = b(auto ? 'pausa' : 'play', auto ? 'Pausar' : 'Que pase sola', function () { auto = !auto; bp.replaceChildren(icon(auto ? 'pausa' : 'play', 20)); bp.title = auto ? 'Pausar' : 'Que pase sola'; bp.setAttribute('aria-label', bp.title); barra(); prog(); }), ctl = pzEl('pz-ctl', b('left', 'Anterior', function () { va(i - 1); }), nn, b('right', 'Siguiente', function () { va(i + 1); }), bp, b('indice', 'Todas las láminas', indice), b('lleno', 'Pantalla completa', function () { if (document.fullscreenElement) { fs = 0; document.exitFullscreen(); } else llena(); }), b('x', 'Salir', sale));
    var w = el('div', { id: 'tele', class: 'pz-w az-nav', role: 'dialog', 'aria-label': 'Pantalla para la reunión', tabindex: '-1' }, st, ba, ctl), espera = pzEl('pz-esp', el('img', { src: 'logo-juntos-blanco.png', alt: '' }));
    function mide() { var W = innerWidth, H = innerHeight, v = H > W * 1.15 ? 1 : 0, w1 = v ? 900 : 1920, h1 = Math.max(v ? 1400 : 1080, Math.min(v ? 2000 : 1240, w1 * H / W)), e = Math.min(W / w1, H / h1); st.style.setProperty('--h', h1 + 'px'); st.style.setProperty('--e', e); st.style.setProperty('--x', (W - w1 * e) / 2 + 'px'); st.style.setProperty('--y', (H - h1 * e) / 2 + 'px'); st.classList.toggle('ver', !!v); if (v !== ver) { ver = v; if (L.length) { var id = L[i] && L[i].id, n; L = reuLams(ver); n = L.map(function (x) { return x.id; }).indexOf(id); i = -1; va(Math.max(0, n)); } } }
    function prog() { clearTimeout(T); if (auto && L.length) T = setTimeout(function () { va(i + 1); }, seg * 1000); }
    function barra() { ba.replaceChildren.apply(ba, L.map(function (y, k) { return el('i', { class: k < i ? 'ya' : k === i ? 'on' + (auto ? ' co' : '') : '', style: '--s:' + seg + 's' }); })); nn.textContent = (i + 1) + ' de ' + L.length; }
    function va(n) {
      if (!L.length) return; if (n >= L.length) { if (!auto) { n = L.length - 1; if (n === i) return; } else { n = 0; try { L = reuLams(ver); } catch (e) {} merInd().then(function (x) { REU.ind = x; }); if (!L.length) return; i = -1; } } if (n < 0) n = 0; if (n === i) return; i = n; if (tx) { tx.remove(); tx = null; }
      var x = L[i], N = pantPinta(x), V = st.lastElementChild; st.append(N); w.className = 'pz-w ' + x.c.split(' ')[0] + (w.classList.contains('ve') ? ' ve' : ''); if (V) { if (calmo) V.remove(); else { N.classList.add('en'); setTimeout(function () { while (st.firstElementChild !== N && st.contains(N)) st.firstElementChild.remove(); }, 520); } }
      if (!calmo) cuenta(N); barra(); prog(); if (L[i + 1]) setTimeout(function () { if (L[i + 1]) pantPinta(L[i + 1]); }, 700);
    }
    function cuenta(N) { N.querySelectorAll('[data-n]').forEach(function (e) { var v = +e.dataset.n, d = +e.dataset.d, a = e.dataset.a, z = e.dataset.z, t0 = 0, fin = a + fmtN(v, d) + z; if (!(v > 9)) return; e.style.display = 'inline-block'; e.style.minWidth = e.offsetWidth + 'px'; requestAnimationFrame(function f(t) { t0 = t0 || t; var k = Math.min(1, (t - t0) / 1100); e.textContent = k < 1 ? a + fmtN(v * (1 - Math.pow(1 - k, 4)), d) + z : fin; if (k < 1 && e.isConnected) requestAnimationFrame(f); }); setTimeout(function () { e.textContent = fin; }, 1500); }); }
    function indice() { if (tx) { tx.remove(); tx = null; prog(); return; } clearTimeout(T); tx = pzEl('pz-in', L.map(function (x, k) { return el('button', { type: 'button', class: k === i ? 'on' : '', onclick: function (ev) { ev.stopPropagation(); var j = k; if (j === i) { tx.remove(); tx = null; prog(); } else va(j); } }, pzMini(x), el('span', { text: x.t })); })); w.append(tx); var on = tx.querySelector('.on'); if (on) { on.focus(); on.scrollIntoView({ block: 'center' }); } }
    function llena() { try { var p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); if (p && p.then) p.then(function () { fs = 1; }, function () {}); } catch (e) {} }
    function cambioFs() { if (fs && !document.fullscreenElement) sale(); setTimeout(mide, 60); }
    function tecla(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return; var k = e.key; if (k === 'Escape') { if (tx) indice(); else sale(); } else if (tx && k !== 'i') return; else if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ' || k === 'Enter') { if (k === 'Enter' && e.target.closest && e.target.closest('.pz-ctl')) return; va(i + 1); } else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace') va(i - 1); else if (k === 'Home') va(0); else if (k === 'End') va(L.length - 1); else if (k === 'i') indice(); else return; e.preventDefault(); e.stopPropagation();
    }
    function mueve() { w.classList.add('ve'); clearTimeout(quieto); quieto = setTimeout(function () { w.classList.remove('ve'); }, 2600); }
    function sale() { if (mio) return; mio = 1; clearTimeout(T); clearTimeout(quieto); document.removeEventListener('keydown', tecla, true); document.removeEventListener('fullscreenchange', cambioFs); window.removeEventListener('resize', mide); w.remove(); document.body.classList.remove('con-tele'); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} try { if (lock) lock.release(); } catch (e) {} if (op.alSalir) op.alSalir(L[i] && L[i].k); }
    st.append(espera); document.body.append(w); document.body.classList.add('con-tele'); document.addEventListener('keydown', tecla, true); document.addEventListener('fullscreenchange', cambioFs); window.addEventListener('resize', mide); w.addEventListener('mousemove', mueve);
    w.addEventListener('click', function (e) { if (tx || e.target.closest('.pz-ctl')) return; mueve(); if (ini === 'ya') { ini = null; return; } va(e.clientX < innerWidth * 0.3 ? i - 1 : i + 1); });
    w.addEventListener('touchstart', function (e) { ini = tx || e.touches.length !== 1 ? null : [e.touches[0].clientX, e.touches[0].clientY]; mueve(); }, { passive: true }); w.addEventListener('touchend', function (e) { if (!ini || !ini.length) return; var q = e.changedTouches[0], dx = q.clientX - ini[0], dy = q.clientY - ini[1]; ini = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) { ini = 'ya'; setTimeout(function () { if (ini === 'ya') ini = null; }, 400); va(i + (dx < 0 ? 1 : -1)); } }, { passive: true });
    mide(); mueve(); w.focus(); if (!op.ventana) llena(); try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { lock = l; if (mio) l.release(); }, function () {}); } catch (e) {}
    reuCarga().then(null, function (e) { console.error(e); }).then(function () { if (mio) return; L = reuLams(ver); if (!L.length) { sale(); toast('No hay ninguna lámina para mostrar: prendé alguna en «Pantalla para la reunión».', { kind: 'error' }); return; } var n = op.desde ? L.map(function (x) { return x.k; }).indexOf(op.desde) : 0; va(Math.max(0, n)); espera.remove(); });
  }

  /* ----- todas en un PDF, una por hoja: acostado para la compu o parado para el celular -----
     Se arma acá mismo: la impresión del celular lo lleva a hoja A4 y las corta. Cada lámina se dibuja como se ve (un SVG con sus estilos, la letra y las fotos adentro) y va
     como imagen; los códigos quedan con su link, para tocarlos. Si el navegador no puede dibujarlas así, queda la impresión, con la hoja de la misma medida. */
  var REU_H = [[1920, 1080, 1.25], [900, 1800, 1.5]];
  function pzReglas(raiz) {
    var T = [], de = /::?(before|after|marker|placeholder|selection|first-letter|first-line|hover|active|focus[\w-]*)(?![\w-])/g;
    function lee(R) { Array.prototype.forEach.call(R, function (r) { if (r.selectorText) { var s = r.selectorText.replace(de, ''), si = false; try { si = /(^|,)\s*(:root|\*)/.test(s) || !!raiz.querySelector(s.split(',').map(function (y) { return y.trim() || '*'; }).join(',')); } catch (e) {} if (si) T.push(r.cssText); } else if (r.media && r.cssRules) { var m = r.media.mediaText; if (!/print/.test(m) && matchMedia(m).matches) lee(r.cssRules); } }); }
    Array.prototype.forEach.call(document.styleSheets, function (h) { try { lee(h.cssRules); } catch (e) {} }); return T.join('\n');
  }
  async function pzAdentro(n) {
    await Promise.all(Array.prototype.map.call(n.querySelectorAll('img'), async function (i) {
      var F = i.__F || [i.getAttribute('src')]; if (/^data:/.test(F[0] || '')) return; var im = await piFoto(F), c, k; i.onerror = null;
      if (!im) { var d = i.parentNode; i.remove(); if (d && d.classList.contains('pz-f')) { d.classList.add('sin'); d.append(icon('home', 64)); } return; }
      k = Math.min(1, 1500 / im.naturalWidth); c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); i.src = /\.png$/i.test(F[0]) ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.84);
    }));
  }
  function pzSvg(caja, w, h, k, css) {
    var x = new XMLSerializer().serializeToString(caja), cs = css.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + Math.round(w * k) + '" height="' + Math.round(h * k) + '" viewBox="0 0 ' + w + ' ' + h + '"><style>' + cs + '</style><foreignObject x="0" y="0" width="' + w + '" height="' + h + '">' + x + '</foreignObject></svg>');
  }
  async function reuPDF(ver, fin) {
    var M = REU_H[ver ? 1 : 0], w = M[0], h = M[1], k = M[2], mio = tasBusy('Armando las láminas…'), sale = 0, st = null, caja = null, nom = 'Reunión de equipo ' + dmy(todayStr()).replace(/\//g, '-') + (ver ? ' celular' : '') + '.pdf';
    function dice(t) { var p = $('#modalBody .tas-busy p'); if (p) p.textContent = t; else sale = 1; }
    try {
      await reuCarga(); await letraCB(); var L = reuLams(ver ? 1 : 0), J = await loadJsPDF(); if (!L.length) throw new Error('vacía');
      caja = el('div', { class: 'pz-w fija' + (ver ? ' ver' : ''), 'aria-hidden': 'true', style: 'position:absolute;inset:auto;left:0;top:0;width:' + w + 'px;height:' + h + 'px;z-index:-1;background:none' }); st = pzEl('pz-st' + (ver ? ' ver' : '')); st.setAttribute('style', 'width:' + w + 'px;--h:' + h + 'px;--e:1;--x:0px;--y:0px'); caja.append(st);
      var fuera = el('div', { style: 'position:fixed;left:-99999px;top:0;width:' + w + 'px;height:' + h + 'px;overflow:hidden' }, caja); document.body.append(fuera); caja.__fuera = fuera;
      var F = CBL.F, letras = CBL_W.map(function (y) { return F && F[y[0]] ? "@font-face{font-family:'CB Juntos';font-weight:" + y[1] + ';src:url(data:font/ttf;base64,' + F[y[0]] + ")format('truetype')}" : ''; }).join(''), doc = new J({ unit: 'px', format: [w, h], orientation: ver ? 'p' : 'l', compress: true, hotfixes: ['px_scaling'] }), c = document.createElement('canvas'), g; c.width = Math.round(w * k); c.height = Math.round(h * k); g = c.getContext('2d');
      doc.setProperties({ title: nom.replace(/\.pdf$/, ''), author: 'Coldwell Banker Juntos' });
      for (var i = 0; i < L.length && !sale; i++) {
        dice('Armando la lámina ' + (i + 1) + ' de ' + L.length + '…'); if (sale) break; var n = pantPinta(L[i]); n.querySelectorAll('.no-q > span').forEach(function (e) { if (/^Escaneala/.test(e.textContent)) e.textContent = ver ? 'Tocala para leerla' : 'Tocala o escaneala'; }); st.replaceChildren(n); await pzAdentro(n);
        var im = new Image(); im.src = pzSvg(caja, w, h, k, letras + pzReglas(fuera)); await im.decode(); g.fillStyle = '#012169'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0); if (i === 0) { await new Promise(function (ok) { setTimeout(ok, 120); }); g.drawImage(im, 0, 0); }
        if (i) doc.addPage([w, h], ver ? 'p' : 'l'); doc.addImage(c.toDataURL('image/jpeg', 0.86), 'JPEG', 0, 0, w, h, 'l' + i, 'FAST'); var o = caja.getBoundingClientRect();
        n.querySelectorAll('[data-u]').forEach(function (q) { var r = (q.closest('.no-1, .no-a') || q).getBoundingClientRect(); if (r.width) doc.link(r.left - o.left, r.top - o.top, r.width, r.height, { url: q.dataset.u }); });
      }
      if (sale) return; var b = doc.output('blob'); mio(); reuListo(b, nom, L.length, fin);
    } catch (e) { console.error(e); if (!sale) { mio(); if (/vacía/.test(e.message)) toast('No hay ninguna lámina para guardar: prendé alguna.', { kind: 'error' }); else reuImprime(ver); } } finally { if (caja && caja.__fuera) caja.__fuera.remove(); }
  }
  /* en la compu se baja; en el celular se elige qué hacer (compartir necesita un toque) */
  function reuListo(b, nom, n, fin) {
    if (!esMovil()) { saveFile(nom, b); toast('Listo: ' + n + ' láminas en «Descargas».'); if (fin) fin(); return; }
    var f = null, url = URL.createObjectURL(b); try { f = new File([b], nom, { type: 'application/pdf' }); } catch (e) {} var comp = false; try { comp = !!(f && navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) {}
    showModal('El PDF está listo', el('p', { class: 'hint', text: n + ' láminas, ' + fmtN(b.size / 1048576, 1) + ' MB.' }), [el('a', { class: 'btn ghost', href: url, target: '_blank', rel: 'noopener', text: 'Verlo' }), el('button', { type: 'button', class: 'btn' + (comp ? '' : ' primary'), text: 'Descargar', onclick: function () { saveFile(nom, b); toast('Quedó en tus descargas.'); } }), comp ? el('button', { type: 'button', class: 'btn primary', onclick: function () { navigator.share({ files: [f], title: nom.replace(/\.pdf$/, '') }).then(function () { closeModal(true); }, function () {}); } }, icon('share', 16), 'Compartir') : null].filter(Boolean)).then(function () { setTimeout(function () { URL.revokeObjectURL(url); }, 6e4); if (fin) fin(); });
  }
  async function reuImprime(ver) {
    var M = REU_H[ver ? 1 : 0], L = reuLams(ver ? 1 : 0), h = el('div', { id: 'pzPrint', class: ver ? 'ver' : '' }, L.map(pantPinta)), es = el('style', { text: '@page { size: ' + M[0] + 'px ' + M[1] + 'px; margin: 0; }' }); h.style.setProperty('--h', M[1] + 'px'); h.style.setProperty('--w', M[0] + 'px'); document.body.append(h); document.head.append(es); document.body.classList.add('pz-imp');
    await Promise.race([Promise.all(Array.prototype.map.call(h.querySelectorAll('img'), function (i) { return i.complete ? null : new Promise(function (ok) { i.addEventListener('load', ok); i.addEventListener('error', function () { setTimeout(ok, 1500); }); }); })), new Promise(function (ok) { setTimeout(ok, 12000); })]);
    var t0 = document.title; document.title = 'Reunión de equipo ' + todayStr(); function fin() { window.removeEventListener('afterprint', fin); document.title = t0; h.remove(); es.remove(); document.body.classList.remove('pz-imp'); } window.addEventListener('afterprint', fin); setTimeout(function () { window.print(); }, 60);
  }

  /* ----- preparar la reunión ----- */
  function reuPrep(foco) {
    var d = $('#modal'), host = pzEl('rp-w', el('p', { class: 'hint', text: 'Armando las láminas…' })), seguir = 0; d.classList.add('wide', 'rp-d');
    function cierra(fn) { return function () { seguir = 1; closeModal(true); d.classList.remove('wide', 'rp-d'); fn(); }; } function vuelve(k) { reuPrep(typeof k === 'string' ? k : ''); }
    showModal('Pantalla para la reunión', host, [el('button', { type: 'button', class: 'btn ghost', text: 'Guardar en PDF', 'aria-haspopup': 'menu', onclick: function (ev) { var M = [{ label: 'Para la compu o la tele', fn: cierra(function () { reuPDF(0, vuelve); }) }, { label: 'Para el celular', fn: cierra(function () { reuPDF(1, vuelve); }) }]; openMenu(ev.currentTarget, esMovil() ? M.reverse() : M); } }), el('button', { type: 'button', class: 'btn', text: 'Dejar en una tele', title: 'Pasa sola y se actualiza', onclick: cierra(function () { pantalla({ auto: true, alSalir: vuelve }); }) }), el('button', { type: 'button', class: 'btn primary', onclick: cierra(function () { pantalla({ alSalir: vuelve }); }) }, icon('play', 16), 'Presentar')]).then(function () { if (!seguir) d.classList.remove('wide', 'rp-d'); });
    reuCarga().then(null, function (e) { console.error(e); }).then(function () { if (host.isConnected) pinta(foco); });
    function pinta(foco) {
      var O = reuOrden(), no = reuConf().no.slice(), por = {}, viejo = merViejo(), nue = merNue(), g = pzEl('rp-g'); pantLams(Object.assign(pantDatos(), { ver: 0 }), O).forEach(function (x) { (por[x.k] = por[x.k] || []).push(x); });
      function guarda(o) { reuPon({ ord: o }); } function mueve(k, n) { var i = O.indexOf(k), j = i + n; while (O[j] && !por[O[j]]) j += n; if (!O[j]) return; O.splice(i, 1); O.splice(j, 0, k); guarda(O); pinta(k); }
      O.filter(function (k) { return por[k]; }).forEach(function (k, i, V) {
        var X = por[k], pr = /^pro:/.test(k) ? REU.P.filter(function (p) { return 'pro:' + p.id === k; })[0] : null, on = no.indexOf(k) < 0, ck = el('input', { type: 'checkbox', checked: on || null }), n = el('div', { class: 'rp-1' + (on ? '' : ' off'), draggable: 'true', 'data-k': k });
        ck.addEventListener('change', function () { no = reuConf().no.filter(function (z) { return z !== k; }); if (!ck.checked) no.push(k); reuPon({ no: no }); n.classList.toggle('off', !ck.checked); cuenta(); });
        n.append(el('button', { type: 'button', class: 'rp-m', title: 'Ver en grande', 'aria-label': 'Ver en grande: ' + (PZ_N[k] || X[0].t), onclick: cierra(function () { if (no.indexOf(k) >= 0) { reuPon({ no: no.filter(function (z) { return z !== k; }) }); } pantalla({ desde: k, alSalir: vuelve }); }) }, pzMini(X[0]), X.length > 1 ? el('i', { text: X.length + ' láminas' }) : null), el('label', { class: 'check' }, ck, el('span', { text: PZ_N[k] || X[0].t })),
          pzEl('rp-b', pr ? el('button', { type: 'button', class: 'btn ghost icon', 'aria-label': 'Editar', title: 'Editar', onclick: cierra(function () { reuPropia(pr); }) }, icon('edit', 15)) : k === 'pra' ? el('button', { type: 'button', class: 'btn ghost icon', 'aria-label': 'Elegir otra objeción', title: 'Elegir otra objeción', onclick: cierra(function () { praVer(function () { vuelve('pra'); }); }) }, icon('edit', 15)) : null, el('button', { type: 'button', class: 'btn ghost icon', disabled: i ? null : true, 'aria-label': 'Mover antes', title: 'Mover antes', onclick: function () { mueve(k, -1); } }, icon('left', 15)), el('button', { type: 'button', class: 'btn ghost icon', disabled: i < V.length - 1 ? null : true, 'aria-label': 'Mover después', title: 'Mover después', onclick: function () { mueve(k, 1); } }, icon('right', 15))));
        n.addEventListener('dragstart', function (e) { e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', k); } catch (x) {} n.classList.add('va'); }); n.addEventListener('dragend', function () { n.classList.remove('va'); });
        n.addEventListener('dragover', function (e) { var a = g.querySelector('.va'); if (!a || a === n) return; e.preventDefault(); var L = Array.prototype.slice.call(g.children); g.insertBefore(a, L.indexOf(a) < L.indexOf(n) ? n.nextSibling : n); });
        g.append(n);
      });
      g.addEventListener('drop', function (e) { e.preventDefault(); var N = Array.prototype.map.call(g.children, function (x) { return x.dataset.k; }).filter(Boolean), R = N.slice(); O.forEach(function (k, i) { if (R.indexOf(k) < 0) R.splice(i ? R.indexOf(O[i - 1]) + 1 : 0, 0, k); }); O = R; guarda(O); pinta(); });
      var cu = el('span', { class: 'sm' }), vac = O.filter(function (k) { return !por[k]; }); function cuenta() { var n = 0; Object.keys(por).forEach(function (k) { if (reuConf().no.indexOf(k) < 0) n += por[k].length; }); cu.textContent = n + (n === 1 ? ' lámina.' : ' láminas.') + ' Los datos se actualizan solos.'; } cuenta();
      var seg = el('input', { type: 'number', min: 5, max: 120, value: reuConf().seg, style: 'width:90px' }); seg.addEventListener('change', function () { reuPon({ seg: Math.max(5, Math.min(120, +seg.value || 14)) }); });
      var fl = el('input', { type: 'file', accept: '.ttf', multiple: true, class: 'rp-let' }); fl.addEventListener('change', function () { letraSube(fl.files, function () { pinta(); }); });
      host.replaceChildren(pzEl('rp-t', cu, pzEl('g-row', el('button', { type: 'button', class: 'btn sm-btn', onclick: cierra(function () { reuPropia(null); }) }, icon('plus', 15), 'Lámina propia'), el('button', { type: 'button', class: 'btn sm-btn', onclick: cierra(function () { imVentana(vuelve); }) }, icon('send', 15), 'Informe para el grupo'), el('button', { type: 'button', class: 'btn sm-btn', onclick: cierra(function () { merVentana(viejo || nue ? 'dat' : 'not', vuelve); }) }, icon('trend', 15), 'Noticias y datos del mercado'))),
        nue ? el('p', { class: 'rp-av', text: 'Llegaron los datos del mercado de ' + merMes(nue.mes) + '. Miralos en «Noticias y datos del mercado» y guardalos: recién ahí salen en las láminas.' }) : viejo ? el('p', { class: 'rp-av', text: 'Los datos del mercado son de ' + merMes(merOf().mes) + '. Los de ' + merMes(viejo) + ' ya deberían estar publicados.' }) : null, g,
        vac.length ? el('p', { class: 'sm', text: 'Hoy no tienen nada para mostrar: ' + relTx(vac.map(function (k) { return (PZ_N[k] || '').replace(/: .*/, ''); }).filter(Boolean)) + '. Aparecen solas cuando hay datos.' }) : null,
        el('details', { class: 'rp-o' }, el('summary', { text: 'Más opciones' }), el('div', { class: 'field' }, el('span', { text: 'La objeción para practicar' }), el('button', { type: 'button', class: 'btn sm-btn', text: 'Ver todas, elegir otra o sumar las de ustedes', onclick: cierra(function () { praVer(function () { vuelve('pra'); }); }) })), fld('Segundos por lámina en la tele', seg), fld('Letra de la marca (Coldwell Sans)', fl, CBL.F && CBL.F.cb ? 'Ya está cargada. Si elegís otros archivos, la reemplazan.' : 'No está cargada: por ahora se usa una parecida. Elegí juntos los archivos .ttf: Light, Regular, Medium, Semibold y Bold.')));
      var f = foco && g.querySelector('[data-k="' + foco + '"]'); if (f) { f.scrollIntoView({ block: 'nearest' }); }
    }
  }
  var REU_ID = [['Anuncio', 'Anuncio', '', ''], ['Desafío', 'Desafío de la semana', 'Tres llamados por día', 'Antes de abrir los portales:\n- A quien tasaste y no te contestó\n- A quien consultó la semana pasada\n- A alguien de tu base'], ['Reconocimiento', 'Reconocimiento', '', ''], ['Tema para charlar', 'Para charlar', '', '- \n- \n- '], ['Invitado', 'Nos visita', '', '']];
  function reuPropia(x) {
    var d = $('#modal'), n = Object.assign({ s: '', t: '', x: '', c: 'nav', foto: '', u: '', uT: '' }, x || {}), pv = pzEl('rp-v'), T = null; d.classList.add('wide', 'rp-d');
    var s = el('input', { type: 'text', maxlength: 40, value: n.s, placeholder: 'Anuncio, tema del mes…' }), t = el('input', { type: 'text', maxlength: 90, value: n.t, placeholder: 'Lo que se lee de lejos' }), tx = el('textarea', { rows: 6, maxlength: 700, text: n.x, placeholder: 'Un renglón por idea. Con un guion adelante, queda como lista.' }), u = el('input', { type: 'url', value: n.u, placeholder: 'https://… (opcional)' }), uT = el('input', { type: 'text', maxlength: 60, value: n.uT, placeholder: 'Escanealo para anotarte' }), fo = el('input', { type: 'file', accept: 'image/*' }), qf = el('button', { type: 'button', class: 'linkbtn', text: 'Sacar la foto', hidden: !n.foto, onclick: function () { n.foto = ''; fo.value = ''; qf.hidden = true; ve(); } });
    function lee() { n.s = s.value.trim(); n.t = t.value.trim(); n.x = tx.value.trim(); n.u = /^https?:\/\//.test(u.value.trim()) ? u.value.trim() : ''; n.uT = uT.value.trim(); return n; }
    function ve() { clearTimeout(T); T = setTimeout(function () { lee(); var L = pantLams({ pro: [Object.assign({ id: 'x' }, n, { t: n.t || 'Título de la lámina', foto: n.foto ? [n.foto] : '' })] }, ['pro']); pv.replaceChildren(L[0] ? pzMini(L[0]) : ''); }, 150); }
    [s, t, tx, u, uT].forEach(function (i) { i.addEventListener('input', ve); }); fo.addEventListener('change', async function () { var f = fo.files && fo.files[0]; if (!f) return; try { var q = await imgCompress(f, 1500, 0.8); if (q.length > 850000) q = await imgCompress(f, 1200, 0.68); if (q.length > 950000) throw new Error('grande'); n.foto = q; qf.hidden = false; ve(); } catch (e) { toast('No se pudo usar esa foto. Probá con otra.', { kind: 'error' }); } });
    var id = x ? null : preg('Para arrancar', el('div', { class: 'onb-chips' }, REU_ID.map(function (z) { return el('button', { type: 'button', class: 'chip', text: z[0], onclick: function () { s.value = z[1]; if (z[2]) t.value = z[2]; if (z[3]) tx.value = z[3]; ve(); (z[2] ? tx : t).focus(); } }); })));
    var col = el('div'); function pc() { col.replaceChildren(relChips([['nav', 'Azul'], ['azu', 'Celeste fuerte'], ['cie', 'Celeste claro'], ['pap', 'Claro']], function () { return n.c; }, function (v) { n.c = v; pc(); ve(); })); } pc(); ve(); letraCB().then(ve);
    function fin() { d.classList.remove('wide', 'rp-d'); reuPrep(n.id ? 'pro:' + n.id : ''); }
    showModal(x ? 'Editar la lámina' : 'Una lámina propia', pzEl('rp-f', el('div', { class: 'rp-fc' }, pv), el('div', { class: 'field' }, id, fld('Arriba, en chico', s), fld('Título', t), fld('Texto', tx), preg('Color', col), fld('Foto', fo), qf, fld('Link: sale como código para escanear', u), fld('Al lado del código', uT))), [x ? el('button', { type: 'button', class: 'btn ghost danger-t', text: 'Borrar', onclick: function () { closeModal('del'); } }) : null, el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { lee(); if (!n.t && !n.foto && !n.x) { toast('Falta el título.', { kind: 'error' }); t.focus(); return; } closeModal('ok'); } })].filter(Boolean)).then(function (v) {
      var col = gDb.collection('reunion'); if (v === 'ok') { if (!n.id) { n.id = 'l' + Date.now().toString(36); n.creado = new Date().toISOString(); } var o = Object.assign({}, n); delete o.id; o.act = new Date().toISOString(); REU.P = (REU.P || []).filter(function (p) { return p.id !== n.id; }).concat([Object.assign({}, n)]).sort(function (a, b) { return String(a.creado) < String(b.creado) ? -1 : 1; }); gW(col.doc(n.id).set(o)); }
      if (v === 'del') { REU.P = (REU.P || []).filter(function (p) { return p.id !== x.id; }); gW(col.doc(x.id).delete()); var c = clone(x); delete c.id; undoToast('Lámina borrada.', function () { REU.P.push(x); gW(col.doc(x.id).set(c)); }); } fin();
    });
  }

  /* ----- también en el menú: en los tres puntitos costaba encontrarlas ----- */
  ICONS.redes = ICONS.redes || '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h4"/>'; ICONS.tele = '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'; ICONS.diario = '<path d="M17 19H6a2 2 0 0 1-2-2V5h13z"/><path d="M17 9h3v8a2 2 0 0 1-2 2h-1M8 9h5M8 12.500h5M8 16h3"/>';
  (function () {
    var i = document.querySelector('#views .vbtn[data-v="inm"]'); if (!i) return;
    i.after.apply(i, [el('span', { class: 'vgl vgl-g', 'aria-hidden': 'true', text: 'Reunión y redes' })].concat([['Reunión de equipo', 'tele', function () { reuPrep(); }], ['Placas para redes', 'redes', function () { redOfi(); }], ['Noticias y datos', 'diario', function () { merVentana('not'); }]].map(function (x) {
      return el('button', { type: 'button', class: 'vbtn vb-ab', onclick: function () { sideClose(); if (document.body.classList.contains('gp-page')) closePanels(); x[2](); } }, icon(x[1], 20), el('span', { class: 'vl', text: x[0] })); })));
  })();
  applyRoles = (function (o) { return function () { var r = o.apply(this, arguments); document.querySelectorAll('#views .vb-ab').forEach(function (b) { b.hidden = !canGestion(); }); return r; }; })(applyRoles);
