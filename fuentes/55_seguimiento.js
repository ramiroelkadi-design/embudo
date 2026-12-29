  /* ===================== Seguimiento de los asesores (oficina) =====================
     A quién darle una mano, con qué, qué se habló y cuándo volver a hablar. Está en Inicio («Asesores para acompañar»), en Asesores («Seguimiento») y en la ficha.
       sgaNec     lo que necesita cada uno, sale solo de los datos. No usa porcentajes, uso de la plataforma ni consultas sin visita: el historial es parcial y no todo se anota
       sgaHist    lo que ya se hizo: las charlas anotadas acá, las reuniones de la ficha (reus) y el seguimiento del onboarding (obSeg)
     En asesores/{id}: seg[] = { t, h: 'ok' hablaron | 'wa' le escribieron | 'nc' no contestó, k: [claves de sgaNec], q: tema, n: nota, por } y segP = { f, q, t, por }, cuándo volver a hablar.
     Es solo de la oficina: buildPortal arma el perfil con una lista de campos y estos no están. Una charla anotada corre el tema 7 días; un mensaje, 3. */
  var SGA_H = { ok: 'Hablaron', wa: 'Le escribieron', nc: 'No contestó', reu: 'Reunión', onb: 'Seguimiento del onboarding' };
  function segN(n, u, v) { return n + ' ' + (n === 1 ? u : v); }
  function sgaDia(t) { t = String(t || ''); return /T.*Z$/.test(t) ? isoLoc(new Date(t)).slice(0, 10) : t.slice(0, 10); }
  function sgaHist(a) {
    var L = (a.seg || []).map(function (x) { return { t: x.t, f: sgaDia(x.t), h: x.h, k: x.k || [], q: x.q || '', n: x.n || '', por: x.por || '' }; });
    (a.reus || []).forEach(function (r) { L.push({ t: r.f + 'T23', f: r.f, h: 'reu', k: [], q: (r.comp || []).length ? segN(r.comp.length, 'acuerdo', 'acuerdos') : '', n: r.nota || '', por: r.por || '' }); });
    var c = aseCand(a), f = c && validDate(c.obSeg); if (f && !L.some(function (x) { return x.f === f; })) L.push({ t: f, f: f, h: 'onb', k: [], q: '', n: '', por: '' });
    return L.sort(function (x, y) { return x.f === y.f ? (x.t < y.t ? 1 : -1) : x.f < y.f ? 1 : -1; });
  }
  function sgaHablo(x) { return x.h !== 'nc' && x.h !== 'wa'; }
  /* cuándo quedaron en volver a hablar: se cumple sola si después hubo una charla o una reunión */
  function sgaProx(a, H) { var p = a.segP; if (!p || !validDate(p.f)) return null; var d = sgaDia(p.t); return H.some(function (x) { return sgaHablo(x) && (x.f > d || (x.f === d && x.h === 'ok' && x.t > p.t)); }) ? null : p; }

  function sgaNec(a) {
    var L = [], hoy = todayStr(), nom = pri(aseFull(a)) || aseFull(a), y = +hoy.slice(0, 4), corto = function (p) { return dirCorta(p.dir || p.titulo || ''); };
    /* n: 85 o más es de hoy; 40 o más, necesita una mano; menos, para aprovechar la charla */
    function add(k, n, t, s, tab, msg) { L.push({ k: k, n: n, t: t, s: s || '', tab: tab, msg: msg ? 'Hola ' + nom + '. ' + msg : '' }); }
    function lista(P) { P = P.filter(function (x, i) { return P.indexOf(x) === i; }); return P.slice(0, 3).join(', ') + (P.length > 3 ? ' y ' + (P.length - 3) + ' más' : ''); }
    var V = vtoProx(a.id).filter(function (x) { return x.i.d <= 15; }); if (V.length) add('vto', V[0].i.d <= 5 ? 92 : 70, V.length === 1 ? V[0].i.txt : V.length + ' autorizaciones por vencer', lista(V.map(function (x) { return corto(x.p); })), 'cap', V.length === 1 ? (V[0].i.d < 0 ? 'La autorización de ' + corto(V[0].p) + ' ya venció.' : 'La autorización de ' + corto(V[0].p) + ' vence el ' + dmy(V[0].i.v).slice(0, 5) + '.') + ' ¿Te ayudo con la renovación?' : 'Tenés ' + V.length + ' autorizaciones por vencer: ' + lista(V.map(function (x) { return corto(x.p); })) + '. ¿Te ayudo con las renovaciones?');
    G.reservas.filter(function (r) { return r.estado === 'aceptada' && (r.asesorIds || []).indexOf(a.id) >= 0 && r.fechaFirma && dayDiff(r.fechaFirma) >= 0 && dayDiff(r.fechaFirma) <= 10 && docsPend(r); }).slice(0, 1).forEach(function (r) { var d = docsPend(r), q = dirCorta(r.propiedad || ''); add('fir', 88, (d === 1 ? 'Falta un papel' : 'Faltan ' + d + ' papeles') + ' para firmar', q + ', el ' + dmy(r.fechaFirma).slice(0, 5), 'ops', 'Para la firma de ' + q + ', el ' + dmy(r.fechaFirma).slice(0, 5) + ', todavía ' + (d === 1 ? 'falta un papel' : 'faltan ' + d + ' papeles') + '. ¿Lo vemos juntos?'); });
    try { var ob = aseOnbData(a); if (ob && !ob.viejo && !ob.fin && ob.late >= 3) add('ind', 60, ob.late + ' tareas de la inducción vencidas', 'Puede estar trabado con algo', 'onb', '¿Cómo venís con la inducción? Si te trabaste con alguna tarea, la vemos juntos.'); } catch (e) { console.error(e); }
    var C = capUnicas(capDe(a.id).filter(function (p) { return p.estado !== 'baja'; })), caro = C.filter(function (p) { return capSalud(p).some(function (s) { return s[0] === 'warn'; }); }).map(corto);
    if (caro.length >= 2) add('pre', 48 + Math.min(10, caro.length), caro.length + ' propiedades para hablar de precio', lista(caro), 'cap', 'Estuve mirando tus propiedades y me gustaría que veamos juntos el precio de algunas: ' + lista(caro) + '. ¿Cuándo te queda bien?');
    /* captaciones: solo desde que la plataforma tiene registro (53_traidas.js), y con más de dos meses en la oficina */
    if (a.ingreso && haceD(a.ingreso) > 60) {
      var de = hdMes() || hdDesde().c || '', ul = capDe(a.id, true).filter(function (p) { return !capAntes(p) && !capAprox(p); }).map(capAlta).sort().pop() || '', d0 = ul || de;
      if (!C.length) add('cap', 56, 'No tiene propiedades publicadas', G.reservas.some(function (r) { return rActive(r) && (r.asesorIds || []).indexOf(a.id) >= 0; }) ? 'Tiene una reserva en curso' : '', 'reu', '¿Cómo venís con las captaciones? Si querés, armamos juntos un plan para sumar una.');
      else if (d0 && haceD(d0) > 60) add('cap', 44, 'Sin captaciones nuevas hace ' + haceD(d0) + ' días', ul ? '' : 'Desde que hay registro', 'reu', '¿Cómo venís con las captaciones? Si querés, vemos juntos por dónde salir a buscar.');
    }
    var R = (a.reus || []).slice().sort(function (p, q) { return p.f < q.f ? 1 : -1; })[0], pe = R ? (R.comp || []).filter(function (c, i) { return !reuOk(a, R, i); }) : []; if (pe.length && haceD(R.f) >= 14 && haceD(R.f) <= 90) add('acu', 42, segN(pe.length, 'acuerdo pendiente', 'acuerdos pendientes') + ' del ' + dmy(R.f).slice(0, 5), lista(pe.map(function (c) { return c.t; })), 'reu', '¿Cómo venís con lo que acordamos el ' + dmy(R.f).slice(0, 5) + '? Si algo se complicó, lo vemos.');
    var m = +hoy.slice(5, 7), ya = m >= 11 ? y + 1 : m <= 2 ? y : 0; if (ya && !+(a.objetivos || {})[ya] && !plnPend().some(function (x) { return x.a.id === a.id && x.y === ya; })) add('obj', 20, 'Falta su objetivo ' + ya, 'Se define en «Negocio y reunión» → «Su plan»', 'reu', '¿Nos juntamos a definir tu objetivo ' + ya + '?');
    return L.sort(function (p, q) { return q.n - p.n; });
  }
  /* lo que se movió desde la última charla. Solo lo que hay: que no haya nada anotado no quiere decir que no hizo nada */
  function sgaDesde(a, f) {
    var v = visHechas(G.actividad.filter(function (x) { return x.ase === a.id && x.tipo === 'visita' && sgaDia(x.fecha) > f; })).length, pr = G.prelistings.filter(function (p) { return p.ase === a.id && !preSin(p) && sgaDia(p.fecha) > f && sgaDia(p.fecha) <= todayStr(); }).length,
      c = capUnicas(capDe(a.id, true)).filter(function (p) { return !capAntes(p) && !capAprox(p) && capAlta(p) > f; }).length, R = G.reservas.filter(function (r) { return (r.asesorIds || []).indexOf(a.id) >= 0 && sgaDia(r.fecha) > f; }), al = R.filter(function (r) { return ngAl(r.operacion); }).length, ve = R.length - al;
    return [ve ? segN(ve, 'reserva de venta', 'reservas de venta') : '', al ? segN(al, 'reserva de alquiler', 'reservas de alquiler') : '', c ? segN(c, 'captación', 'captaciones') : '', pr ? segN(pr, 'reunión con un propietario', 'reuniones con propietarios') : '', v ? segN(v, 'visita', 'visitas') : ''].filter(Boolean);
  }
  function sgaDe(a) {
    var H = sgaHist(a), N = sgaNec(a), u = H[0] || null, h = H.filter(sgaHablo)[0] || null, p = sgaProx(a, H), hoy = todayStr(), toca = !!p && p.f <= hoy, dh = h ? haceD(h.f) : 999, wa = H.filter(function (x) { return x.h === 'wa'; })[0], M = N.filter(function (x) { return x.n >= 40; });
    /* recién hablaron: queda solo lo de hoy que no se haya tocado en esa charla */
    var cerca = dh < 7 ? h : wa && haceD(wa.f) < 3 ? wa : null, V = cerca ? M.filter(function (x) { return x.n >= 85 && cerca.k.indexOf(x.k) < 0 && cerca.h !== 'reu'; }) : M; if (p && !toca) V = V.filter(function (x) { return x.n >= 85 && p.t < hoy; });
    return { a: a, H: H, N: N, u: u, h: h, p: p, toca: toca, dh: dh, V: V, si: toca || V.length > 0, w: (toca ? 200 : 0) + (V[0] ? V[0].n : 0) + Math.min(3, V.length) + (dh > 30 ? 2 : 0) };
  }
  function sgaTodos() { return mientras('segT', function () { return G.asesores.filter(function (a) { return a.activo !== false && !asePausado(a); }).map(sgaDe).sort(function (x, y) { return y.w - x.w || y.dh - x.dh || aseFull(x.a).localeCompare(aseFull(y.a), 'es'); }); }); }
  /* con quién conviene hablar primero. La usan Inicio y el mail de los lunes (12_avisos.js) */
  function mirarL() { return sgaTodos().filter(function (x) { return x.si; }).map(function (x) { return { a: x.a, w: x.w, x: x, R: (x.toca ? ['Quedaron en volver a hablar'] : []).concat(x.V.map(function (n) { return n.t; })) }; }); }

  /* ----- lo que se anota ----- */
  function sgaGuarda(a, x, prox) {
    var f = { seg: (a.seg || []).concat([Object.assign({ t: new Date().toISOString(), por: meName() }, x)]).slice(-40) }, c = x.h === 'ok' ? aseCand(a) : null, an = { seg: a.seg || [], segP: a.segP || null }, os = c ? c.obSeg || '' : '';
    if (prox !== undefined) f.segP = prox ? { f: prox, q: x.q || '', t: f.seg[f.seg.length - 1].t, por: meName() } : null;
    gUpd('asesores', a.id, f); if (c && !c.obFin) patch(c.id, { obSeg: todayStr() });   /* así no hay que anotarlo también en Onboarding */
    sgaPinta(); return function () { gUpd('asesores', a.id, an); if (c && !c.obFin) patch(c.id, { obSeg: os }); sgaPinta(); };
  }
  function sgaPinta() { gRenderView(); if (gOpen && gOpen.t === 'ase' && gOpen.id && $('#gp') && !$('#gp').hidden) gFill(); }
  function sgaAnota(id) {
    var a = gGet('asesores', id), X = sgaDe(a), nom = pri(aseFull(a)) || aseFull(a), h = 'ok', K = {}, prox, manual = false, nt = el('textarea', { rows: 3, placeholder: 'Opcional', maxlength: 1500 }), fe = el('input', { type: 'date', min: todayStr(), 'aria-label': 'Otra fecha' }), T = X.N.slice(0, 5), b1 = el('div', { class: 'onb-chips', role: 'group', 'aria-label': 'Qué pasó' }), b2 = el('div', { class: 'onb-chips', role: 'group', 'aria-label': 'De qué' }), b3 = el('div', { class: 'onb-chips', role: 'group', 'aria-label': 'Volver a hablar' });
    if (X.V[0]) K[X.V[0].k] = 1; if (X.toca && X.p.q) nt.placeholder = 'Quedaron en hablar de: ' + X.p.q;
    function chip(t, on, fn) { return el('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(!!on), text: t, onclick: function () { fn(); pinta(); } }); }
    function pinta() {
      if (!manual) prox = h === 'nc' ? addDaysStr(todayStr(), 2) : '';
      b1.replaceChildren.apply(b1, [['ok', 'Hablamos'], ['wa', 'Le escribí'], ['nc', 'No contestó']].map(function (x) { return chip(x[1], h === x[0], function () { h = x[0]; }); }));
      b2.replaceChildren.apply(b2, T.map(function (n) { return chip(n.t, K[n.k], function () { K[n.k] = !K[n.k]; }); }));
      b3.replaceChildren.apply(b3, [['', 'Sin fecha'], [2, 'En 2 días'], [7, 'En una semana'], [14, 'En dos semanas'], [30, 'En un mes']].map(function (x) { var f = x[0] ? addDaysStr(todayStr(), x[0]) : ''; return chip(x[1], prox === f, function () { prox = f; manual = true; fe.value = ''; }); }).concat([fe]));
    }
    fe.addEventListener('change', function () { if (validDate(fe.value)) { prox = fe.value; manual = true; pinta(); } }); pinta();
    showModal('Charla con ' + nom, el('div', { class: 'sga-m' }, el('div', { class: 'field' }, el('span', { text: 'Qué pasó' }), b1), T.length ? el('div', { class: 'field' }, el('span', { text: 'De qué' }), b2) : null, fld('Notas', nt), el('div', { class: 'field' }, el('span', { text: 'Volver a hablar' }), b3), el('p', { class: 'sm', text: 'Queda solo para la oficina: ' + nom + ' no lo ve.' })),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { closeModal(true); } })]).then(function (v) {
      if (!v) return; var L = T.filter(function (n) { return K[n.k]; }), n = nt.value.trim(), des = sgaGuarda(gGet('asesores', id) || a, { h: h, k: L.map(function (z) { return z.k; }), q: L.map(function (z) { return z.t; }).join(' · '), n: n }, prox || null);
      toast(prox ? 'Anotado. Te aparece de nuevo el ' + diaCorto(prox).toLowerCase() + '.' : 'Anotado.', { action: { label: 'Deshacer', fn: des } });
    });
  }
  /* el mensaje se abre escrito en el WhatsApp de quien lo toca, que lo revisa y lo manda. Queda anotado solo */
  function sgaWa(X) {
    var a = X.a, n = X.V[0], tx = X.toca || !n ? 'Hola ' + (pri(aseFull(a)) || aseFull(a)) + '. ' + (X.toca ? 'Habíamos quedado en hablar. ¿Cuándo te queda bien?' : '¿Cómo venís? Si necesitás una mano con algo, contame.') : n.msg, u = a.tel && waLink(a.tel, tx); if (!u) return null;
    return el('a', { class: 'btn sm-btn', href: u, target: '_blank', rel: 'noopener', onclick: function () {
      setTimeout(function () { var z = gGet('asesores', a.id) || a, l = (z.seg || []).slice(-1)[0]; if (l && l.h === 'wa' && sgaDia(l.t) === todayStr()) return; var des = sgaGuarda(z, { h: 'wa', k: n && !X.toca ? [n.k] : [], q: X.toca ? X.p.q : n ? n.t : '', n: '' }, X.toca ? addDaysStr(todayStr(), 3) : undefined); toast('Anotado que le escribiste a ' + pri(aseFull(a)) + '.', { action: { label: 'No lo mandé', fn: des }, ms: 12000 }); }, 400);
    } }, icon('send', 15), 'Escribirle');
  }
  function sgaYa(a) { return el('button', { type: 'button', class: 'btn sm-btn', text: 'Ya hablé', 'aria-label': 'Anotar una charla con ' + aseFull(a), onclick: function () { sgaAnota(a.id); } }); }

  /* ----- cómo se lee ----- */
  function sgaUlt(X) {
    var u = X.u; if (!u) return ['Todavía no hay charlas anotadas', ''];
    var t = u.h === 'nc' ? 'No contestó' : u.h === 'wa' ? (u.por ? u.por + ' le escribió' : 'Le escribieron') : u.h === 'reu' ? 'Reunión' + (u.por ? ' con ' + u.por : '') : u.h === 'onb' ? SGA_H.onb : u.por ? 'Habló con ' + u.por : 'Hablaron', D = sgaDesde(X.a, u.f), re = u.k.length && !X.N.some(function (n) { return u.k.indexOf(n.k) >= 0; });
    return [t + ' ' + haceTx(haceD(u.f)) + (u.h === 'nc' && u.por ? ' (llamó ' + u.por + ')' : ''), [re && u.f < todayStr() && u.q ? 'Ya no está pendiente: ' + u.q.charAt(0).toLowerCase() + u.q.slice(1) : u.q, D.length ? 'Desde entonces: ' + D.join(', ') : ''].filter(Boolean).join('. ')];
  }
  function sgaQue(X) {
    var n = X.V[0] || X.N[0], ot = X.V.slice(1); if (X.toca) return ['Quedaron en volver a hablar' + (X.p.f < todayStr() ? ' el ' + dmy(X.p.f).slice(0, 5) : ' hoy'), X.p.q || (X.V[0] ? X.V[0].t : '')];
    if (!X.si) return X.p ? ['Vuelven a hablar el ' + diaCorto(X.p.f).toLowerCase() + '/' + (+X.p.f.slice(5, 7)), X.p.q || ''] : X.dh < 7 || (X.u && X.u.h === 'wa' && haceD(X.u.f) < 3) ? ['En curso', X.N.length ? X.N[0].t : ''] : ['Sin nada pendiente', X.N.length ? X.N[0].t : ''];
    return [n.t, [n.s, ot.length ? 'También: ' + ot.map(function (o) { return o.t.charAt(0).toLowerCase() + o.t.slice(1); }).join(', ') : ''].filter(Boolean).join('. ')];
  }
  function sgaFila(X, corta) {
    var a = X.a, q = sgaQue(X), u = sgaUlt(X), hoy = X.toca || (X.V[0] && X.V[0].n >= 85);
    return el('div', { class: 'sga-f' + (corta ? ' c' : ''), 'data-ase': a.id }, el('button', { type: 'button', class: 'sga-q', onclick: function () { openAse(a.id, 'reu'); } }, aseAv(a.id), el('span', {}, el('b', { text: aseFull(a) }), corta ? null : el('span', { class: 'sm', text: antig(a.ingreso) || '' }))),
      el('div', { class: 'sga-n' }, el('b', {}, X.si ? el('i', { class: 'ph-dot n' + (hoy ? 3 : 2) }) : null, q[0]), q[1] ? el('span', { class: 'sm', text: q[1] }) : null), el('div', { class: 'sga-u' }, el('span', { class: 'sm', text: u[0] }), u[1] ? el('span', { class: 'sm', text: u[1] }) : null),
      el('div', { class: 'sga-b' }, sgaWa(X), sgaYa(a), corta ? null : moreBtn(function () { return [{ label: 'Abrir su negocio y la reunión', fn: function () { openAse(a.id, 'reu'); } }, X.V[0] && X.V[0].tab !== 'reu' ? { label: 'Ver ' + ({ cap: 'sus captaciones', ops: 'sus operaciones', onb: 'su inducción' })[X.V[0].tab], fn: function () { openAse(a.id, X.V[0].tab); } } : null, X.H.length ? { label: 'Lo que se habló', fn: function () { sgaVer(a.id); } } : null, X.p ? { label: 'Quitar la fecha para volver a hablar', fn: function () { gUpd('asesores', a.id, { segP: null }); sgaPinta(); } } : null]; })));
  }
  function sgaLinea(x) { return el('div', { class: 'sga-h' }, el('b', { text: (SGA_H[x.h] || '') + ' · ' + dmy(x.f) + (x.por ? ' · ' + x.por : '') }), x.q ? el('span', { class: 'sm', text: x.q }) : null, x.n ? el('p', { text: x.n }) : null); }
  function sgaVer(id) { var a = gGet('asesores', id); showModal('Lo que se habló con ' + (pri(aseFull(a)) || aseFull(a)), el('div', { class: 'sga-hs' }, sgaHist(a).map(sgaLinea)), [el('button', { type: 'button', class: 'btn primary', text: 'Cerrar', onclick: function () { closeModal(null); } })]); }
  function sgaBarra(T) { var n = T.filter(function (x) { return x.dh < 7; }).length; return el('div', { class: 'sga-s' }, el('span', { class: 'sm', text: 'En 7 días hablaron con ' + n + ' de ' + T.length }), bar(T.length ? Math.round(n * 100 / T.length) : 0, null, 'Asesores con los que hablaron en los últimos 7 días')); }

  /* ----- en Inicio: arriba para quien sigue a los asesores, abajo para los demás ----- */
  function sgaInicio(p) {
    var T = sgaTodos(), L = T.filter(function (x) { return x.si; }); if (!T.length) return null;
    return el('section', { class: 'g-card ofi-r sga-i' }, el('div', { class: 'ofi-h' }, el('h3', { class: 'dia-h3', text: 'Asesores para acompañar' }), sgaBarra(T)), L.length ? L.slice(0, 3).map(function (x) { return sgaFila(x, true); }) : el('div', { class: 'dia-vac' }, icon('check', 18), el('span', { class: 'sm', text: 'Nadie necesita una mano por ahora.' })),
      el('button', { type: 'button', class: 'dia-ver', text: L.length > 3 ? 'Ver ' + (L.length - 3) + ' más y todo el seguimiento' : 'Ver el seguimiento de todos', onclick: function () { gF.aseMode = 'seg'; gF.segF = ''; gF.aseQ = ''; setView('ase'); } }));
  }

  /* ----- en Asesores: la vista «Seguimiento», que es la primera ----- */
  function sgaFiltros(T) { return [['si', 'Necesitan una mano', function (x) { return x.si; }], ['cu', 'En curso', function (x) { return !x.si && (!!x.p || x.dh < 7 || (x.u && haceD(x.u.f) < 3)); }], ['sin', 'Sin charla en 30 días', function (x) { return x.dh > 30; }], ['', 'Todos', function () { return true; }]].map(function (f) { return f.concat([T.filter(f[2]).length]); }); }
  renderAse = (function (o) { return function (box) {
    if (window.ASE_MODE || !canGestion() || !gReady.asesores || !G.asesores.length) return o.apply(this, arguments);
    if (lsGet('juntos-segv') !== '1') { lsSet('juntos-segv', '1'); gF.aseMode = 'seg'; gKeepF(); }   /* una sola vez: después queda la vista que elija cada uno */
    var on = gF.aseMode === 'seg', r, f0 = gF.aseF, s0 = gF.aseQ; if (on) { gF.aseMode = 'tabla'; gF.aseF = 'activos'; gF.aseQ = '\u0001'; }
    try { r = o.apply(this, arguments); } finally { if (on) { gF.aseMode = 'seg'; gF.aseF = f0; gF.aseQ = s0; } }
    try {
      var tl = hijo(box, '.onb-tools'), vw = tl && tl.querySelector('.views.mini'); if (!vw) return r;
      vw.prepend(el('button', { type: 'button', class: 'vbtn', 'aria-pressed': String(on), text: 'Seguimiento', onclick: function () { gF.aseMode = 'seg'; gKeepF(); gRenderView(); } })); if (!on) return r;
      vw.querySelectorAll('.vbtn').forEach(function (b, i) { b.setAttribute('aria-pressed', String(!i)); });
      var T = sgaTodos(), F = sgaFiltros(T), fi = F.filter(function (x) { return x[0] === (gF.segF || ''); })[0], q = norm(gF.aseQ || ''), L = T.filter(function (x) { return fi[2](x) && (!q || norm([aseFull(x.a), x.a.nombre, x.a.apodo, x.a.team].join(' ')).indexOf(q) >= 0); });
      var kp = hijo(box, '.kpis'), pa = G.asesores.filter(function (a) { return a.activo !== false && asePausado(a); }).length; if (kp) kp.remove();
      tl.querySelector('.onb-chips').replaceChildren.apply(tl.querySelector('.onb-chips'), F.map(function (x) { var s = x === fi; return el('button', { type: 'button', class: 'chip' + (s ? ' on' : ''), 'aria-pressed': String(s), onclick: function () { gF.segF = x[0]; gRenderView(); } }, x[1], el('span', { class: 'n', text: String(x[3]) })); }));
      var bu = tl.querySelector('input[type=search]'); if (bu) { bu.value = gF.aseQ || ''; } tl.querySelectorAll('select').forEach(function (s) { s.remove(); }); var hs = box.querySelector(':scope > .g-head select'); if (hs) hs.remove();
      var ps = box.querySelector(':scope > .g-head .g-title .sm'); if (ps) ps.textContent = segN(T.length, 'asesor', 'asesores') + (pa ? ' · ' + pa + ' en pausa' : '');
      var sa = hijo(box, '.sal-box') || Array.prototype.slice.call(box.children).filter(function (x) { return /^Saludos/.test(x.textContent); })[0]; while (tl.nextSibling) tl.nextSibling.remove();
      box.append(el('section', { class: 'g-card ofi-r sga-t' }, el('div', { class: 'ofi-h' }, el('p', { class: 'sm', text: 'Sale solo de los datos: anotá una charla y el tema se corre una semana.' }), sgaBarra(T)), L.length ? L.map(function (x) { return sgaFila(x); }) : el('div', { class: 'dia-vac' }, icon('check', 18), el('span', { class: 'sm', text: q ? 'No hay asesores con ese nombre.' : 'No hay nadie acá por ahora.' })))); if (sa) box.append(sa);
    } catch (e) { console.error(e); }
    return r;
  }; })(renderAse);

  /* ----- en la ficha ----- */
  function sgaCard(a, corta) {
    var X = sgaDe(a), n = sgaQue(X);
    return el('section', { class: 'g-card sga-c' }, el('div', { class: 'dia-h' }, el('h3', { class: 'dia-h3', text: 'Seguimiento' }), el('div', { class: 'row-wrap' }, sgaWa(X), sgaYa(a))), corta ? null : el('div', { class: 'sga-n' }, el('b', { text: n[0] }), n[1] ? el('span', { class: 'sm', text: n[1] }) : null),
      X.H.length ? X.H.filter(function (x) { return !corta || x.h !== 'reu'; }).slice(0, 3).map(sgaLinea) : el('p', { class: 'sm', text: 'Todavía no hay charlas anotadas.' }), X.H.length > 3 ? el('button', { type: 'button', class: 'linkbtn', text: 'Ver todo lo que se habló', onclick: function () { sgaVer(a.id); } }) : null);
  }
  aseResumen = (function (o) { return function (a) { var r = o.apply(this, arguments); try { if (!window.ASE_MODE && canGestion() && a && a.activo !== false) { var p = $('#gpBody .g-pane'); if (p) p.prepend(sgaCard(a)); } } catch (e) { console.error(e); } return r; }; })(aseResumen);
  aseReuTab = (function (o) { return function (a) { var r = o.apply(this, arguments); try { var l = $('#gpBody .ng-lado'); if (l && canGestion()) l.append(sgaCard(a, true)); } catch (e) { console.error(e); } return r; }; })(aseReuTab);
