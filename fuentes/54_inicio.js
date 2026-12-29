  /* ===================== Inicio del asesor: su plata, tres pasos para hoy y el resto plegado =====================
     Reemplaza lo de arriba de «Inicio» (diaTop, en 7_dia.js). No carga ni guarda nada en la base: usa las mismas listas de siempre.
       iniPlata     la comisión en camino: las reservas aceptadas, se firmen este año o el que viene. Las pendientes van aparte y no se suman. Venta y alquiler, separados
       iniElige     los tres pasos: lo más urgente, la última consulta y un propietario para captar; si falta alguno, lo que sigue en la lista
       juntos-ini   en este equipo, por día: lo que se tocó y lo que se dejó para otro día. Un paso está hecho si se tocó y ya no está pendiente
     «Te quedarían unos…» sale solo de una tasación con valor, del honorario de la parte vendedora de la oficina y del porcentaje de ese asesor: sin esos datos no aparece. */
  function iniDia(aid) { var o = tkJson(lsGet('juntos-ini')); return o && o.d === todayStr() && o.a === aid ? o : { d: todayStr(), a: aid, t: {}, no: {} }; }
  function iniPon(aid, q, k, v) { var o = iniDia(aid); o[q][k] = v; lsSet('juntos-ini', JSON.stringify(o)); }
  function iniClave(x) { return x.t.replace(/^\d+ /, '') + '|' + (x.btn || ''); }

  /* ----- la plata ----- */
  function iniPlata(a) {
    var R = { si: [], esp: [], v: 0, al: 0, tot: 0, esT: 0, sinN: 0, g: { v: 0, al: 0, nv: 0, na: 0 }, y: new Date().getFullYear(), sp: splitAt(a) };
    G.reservas.forEach(function (r) {
      if ((r.asesorIds || []).indexOf(a.id) < 0 || !(r.estado === 'aceptada' || r.estado === 'pendiente')) return;
      var k = rCom(r), me = k.total == null ? null : k.parts.filter(function (p) { return p.id === a.id; })[0], al = ngAl(r.operacion), x = { r: r, al: al, f: String(r.fechaFirma || '').slice(0, 10), n: me ? Math.round(me.neto) : null };
      if (x.n === 0) return; /* un depósito u otra reserva sin comisión */
      if (r.estado === 'pendiente') { R.esp.push(x); R.esT += x.n || 0; return; }
      R.si.push(x); if (x.n == null) R.sinN++; else { R.tot += x.n; R[al ? 'al' : 'v'] += x.n; }
    });
    function ord(p, q) { return (p.f || '9') < (q.f || '9') ? -1 : 1; } R.si.sort(ord); R.esp.sort(ord);
    aseStats(a, R.y).list.forEach(function (c) { var al = ngAl(c.operacion), n = 0; cParts(c).forEach(function (x) { if (x.id === a.id) n += cBruto(c) * (x.parte != null ? +x.parte : 1 / cParts(c).length) * (+x.split || 0); }); n = Math.round(n); R.g[al ? 'al' : 'v'] += n; R.g[al ? 'na' : 'nv']++; });
    return R;
  }
  function iniU(v) { return 'U$S\u00a0' + fmtN(Math.round(v)); }
  function iniFila(x, pend) {
    var h = todayStr(), f = !x.f ? 'Sin fecha' : (x.f < h ? 'Era el ' + dmy(x.f).slice(0, 5) : diaCorto(x.f) + (x.f.slice(0, 4) !== h.slice(0, 4) || x.f > addDaysStr(h, 6) ? '/' + (+x.f.slice(5, 7)) : ''));
    return el('div', { class: 'ini-r' }, el('span', {}, el('b', { text: f }), ' ' + dirCorta(x.r.propiedad || ''), pend ? el('em', { text: ' · falta que la acepten' }) : null), el('b', { text: x.n == null ? 'Sin calcular' : iniU(x.n) }));
  }
  function iniHero(a) {
    var R = iniPlata(a), g = R.g.v + R.g.al, s = aseStats(a, R.y), L = R.si.slice(0, 3), E = R.esp.slice(0, 2), k, big, sub = '';
    function ops(n, u, v) { return n === 1 ? '1 ' + u : n + ' ' + v; }
    var ga = g ? 'En ' + R.y + ' ganaste ' + [R.g.nv ? iniU(R.g.v) + ' con ' + ops(R.g.nv, 'venta', 'ventas') : '', R.g.na ? iniU(R.g.al) + ' con ' + ops(R.g.na, 'alquiler', 'alquileres') : ''].filter(Boolean).join(' y ') + '.' : '';
    if (R.tot) { k = 'Tu comisión en camino'; big = iniU(R.tot); if (R.v && R.al) sub = 'Ventas ' + iniU(R.v) + ' · Alquileres ' + iniU(R.al); else sub = R.v ? 'De ventas' : 'De alquileres'; }
    else if (R.esT) { k = 'Si aceptan lo que presentaste, te quedan'; big = iniU(R.esT); }
    else if (g) { k = 'Tu comisión de ' + R.y; big = iniU(g); sub = R.g.v && R.g.al ? 'Ventas ' + iniU(R.g.v) + ' · Alquileres ' + iniU(R.g.al) : ''; ga = R.si.length ? 'La que está en curso todavía no tiene la comisión calculada.' : 'Ahora no tenés reservas en curso. La próxima empieza con los pasos de abajo.'; }
    else { k = 'Tu próxima comisión'; big = 'Empieza hoy'; ga = R.si.length || R.esp.length ? 'Tu reserva en curso todavía no tiene la comisión calculada.' : 'Cuando tengas una reserva, acá ves cuánto te queda y cuándo se firma.'; }
    var ob = s.obj ? 'Objetivo ' + R.y + (s.real ? ': ' + pctTxt(s.real / s.obj, 0) : '') : '', F = L.map(function (x) { return iniFila(x); }).concat(E.map(function (x) { return iniFila(x, true); })), mas = R.si.length - L.length + R.esp.length - E.length;
    return el('section', { class: 'ini-h', 'aria-label': 'Tu comisión' }, el('span', { class: 'ini-k', text: k }), el('b', { class: 'ini-b', text: big }), sub ? el('span', { class: 'ini-k', text: sub }) : null,
      F.length ? el('div', { class: 'ini-f' }, F, mas > 0 ? el('button', { type: 'button', class: 'ini-l', text: 'Ver ' + mas + ' más', onclick: diaIr('ops') }) : null) : null,
      ga ? el('p', { text: ga }) : null, R.sp == null && (R.tot || R.esT) ? el('p', { text: 'Calculado al 50%: tu porcentaje todavía no está cargado.' }) : null, R.tot || R.esT ? el('p', { class: 'ini-c', text: 'Estimado: el final sale con la liquidación.' }) : null,
      el('div', { class: 'ini-p' }, F.length ? el('button', { type: 'button', class: 'ini-l', text: 'Mis operaciones', onclick: diaIr('ops') }) : null, el('button', { type: 'button', class: 'ini-l', text: ob || 'Armar mi plan', onclick: diaIr('neg', 'pla') })));
  }

  /* ----- los tres pasos ----- */
  function iniTit(x) {
    if (x.it) return 'Tu próxima captación';
    return { wallet: 'Para cobrar', clock: 'Tu reserva', calendar: 'Visita', users: 'Reunión', grad: 'Inducción', gift: 'Un saludo', send: 'Tus propietarios', target: 'Para ofrecer', chat: 'Para volver a hablar', home: 'Tus alquileres', alert: 'Para resolver', phone: 'Para llamar' }[x.ico] || 'Para hoy';
  }
  /* cuánto le quedaría de una captación: solo con un valor tasado de verdad y su propio porcentaje */
  function iniDeja(aid, x) {
    var o, v = 0, a = gGet('asesores', aid), sp = splitAt(a, addDaysStr(todayStr(), 90)), /* se vendería más adelante: con el porcentaje que ya tiene programado */ pv = +gConf.pctVend || 0;
    if (x.rs) { var r = gGet('reservas', x.rs), k = r && rCom(r), me = k && k.total != null && k.parts.filter(function (p) { return p.id === aid; })[0]; return me && sp != null ? 'Cuando se firme, te quedan unos ' + iniU(me.neto) : ''; }
    if (!x.it || !(sp > 0) || !pv) return ''; o = x.it.x; if (x.it.k === 'tas') o = { op: 'venta', T: [o] }; else { if (o.op === 'alquiler') return ''; o = { T: opoTass(o.r) }; }
    o.T.forEach(function (t) { if (v || ngAl(t.op || t.operacion || (t.s || {}).op)) return; try { v = +(tasCalc(t) || {}).valorF || 0; } catch (e) {} });
    return v > 1000 ? 'Si la vendés en lo que la tasaste, te quedarían unos ' + iniU(Math.floor(v * pv * sp / 100) * 100) : '';
  }
  function iniCands(aid, N, T) {
    var C = N.map(function (x) { return { k: 'c|' + (x.id || x.t + x.f), cons: x, n: 90 }; });
    /* la guardia y la firma prevista no son pasos: están en «Tu semana» */
    return C.concat(T.filter(function (x) { return x.ico !== 'shield' && x.ico !== 'key' && x.n >= 20; }).map(function (x) { return { k: iniClave(x), x: x, n: x.ico === 'gift' ? Math.min(x.n, 50) : x.n }; }));
  }
  function iniElige(C, no, cuantos, yaCons) {
    var L = C.filter(function (c) { return !no[c.k]; }), D = []; function pon(c) { if (c && D.indexOf(c) < 0 && D.length < cuantos) D.push(c); }
    var I = L.filter(function (c) { return c.x; }).sort(function (p, q) { return q.n - p.n; }), cs = L.filter(function (c) { return c.cons && haceD(c.cons.f) <= 7; })[0];
    if (cs && Date.now() - new Date(cs.cons.f) < 72e5) pon(cs); pon(I[0]); if (!yaCons) pon(cs); pon(I.filter(function (c) { return c.x.it; })[0]); I.forEach(pon);
    pon(cs); return D;
  }
  function iniCarta(aid, c) {
    var x = c.x, q = c.cons, dj = x ? iniDeja(aid, x) : '', acc, nom = q ? consNombre(q) + ': le respondiste' : x.t;
    if (q) acc = diaCons(q).querySelector('.dia-a'); else { acc = diaFila(x).lastChild; acc.className = 'btn primary'; if (x.it) acc.textContent = 'Escribirle o llamar'; else if (x.rs) acc.textContent = 'Ver la reserva'; acc = el('div', { class: 'dia-a' }, acc); }
    acc.addEventListener('click', function (e) { if (e.target.closest('a, button')) iniPon(aid, 't', c.k, nom); }, true);
    var m = q ? Math.round((Date.now() - new Date(q.f)) / 6e4) : 0;
    return el('article', { class: 'g-card ini-c1' }, el('div', { class: 'ini-ct' }, el('span', { class: 'ini-t', text: q ? 'Consulta de ' + (m < 60 ? 'hace ' + Math.max(1, m) + ' min' : consFecha(q.f).replace(/^(Hoy|Ayer)/, function (w) { return w.toLowerCase(); })) : iniTit(x) }), el('button', { type: 'button', class: 'linkbtn', text: 'Hoy no', 'aria-label': 'Hoy no: ' + (q ? consNombre(q) : x.t), onclick: function () { iniPon(aid, 'no', c.k, 1); diaRepinta(); } })),
      el('b', { class: 'ini-n', text: q ? consNombre(q) : x.t }), el('p', { text: q ? [q.d ? dirPub(q.d) : [q.ty, q.z].filter(Boolean).join(' en '), q.msg ? '«' + q.msg + '»' : ''].filter(Boolean).join('. ') : x.s || '' }), dj ? el('span', { class: 'ini-g', text: dj }) : null, acc);
  }
  function iniPasos(a, N, T) {
    var aid = a.id, S = iniDia(aid), C = iniCands(aid, N, T), hay = {}; C.forEach(function (c) { hay[c.k] = 1; });
    var listo = CONS.listo && gReady.dia !== false, H = listo ? Object.keys(S.t).filter(function (k) { return !hay[k]; }).map(function (k) { return S.t[k]; }) : [], n = Math.min(3, H.length), D = iniElige(C, S.no, 3 - n, Object.keys(S.t).some(function (k) { return /^c\|/.test(k) && !hay[k]; }));
    if (n === 3) { var ya = C.filter(function (c) { return c.cons && !S.no[c.k] && Date.now() - new Date(c.cons.f) < 72e5; })[0]; if (ya) D = [ya]; }
    var tot = Math.max(n, Math.min(3, n + D.length));
    return { D: D, n: el('section', { class: 'ini-s' }, el('div', { class: 'dia-h' }, el('h3', { class: 'dia-h3', text: tot === 3 ? 'Tus 3 de hoy' : 'Para hoy' }), tot ? el('span', { class: 'ini-d', role: 'img', 'aria-label': n + ' de ' + tot + ' hechos' }, Array.apply(null, Array(tot)).map(function (z, i) { return el('i', { class: i < n ? 'on' : '' }); }), el('b', { text: n + ' de ' + tot })) : null),
      H.slice(-3).map(function (t) { return el('div', { class: 'ini-ok' }, icon('check', 18), el('span', { text: t })); }), n === 3 ? el('p', { class: 'ini-fin', text: 'Hiciste tus 3 de hoy. Lo que quieras adelantar está abajo.' }) : null, D.map(function (c) { return iniCarta(aid, c); }),
      !D.length && !n ? el('div', { class: 'g-card ini-c1' }, el('b', { class: 'ini-n', text: listo ? 'Estás al día' : 'Buscando lo de hoy…' }), listo ? el('p', { text: 'Buen momento para sumar un propietario: anotalo y te recordamos cuándo hablarle.' }) : null, listo && aseLive() ? el('div', { class: 'dia-a' }, el('button', { type: 'button', class: 'btn primary', text: 'Anotar un propietario', onclick: function () { preForm(null, aid); } })) : null) : null) };
  }
  /* un cierre de los últimos 30 días que todavía no mostró en sus redes */
  function iniPlaca(a) {
    var s = null; try { s = redCierres(a).filter(function (x) { var c = gGet('cierres', x.id.slice(2)); return c && haceD(c.fecha) <= 30 && !redUsa(x.id); })[0]; } catch (e) { console.error(e); } if (!s) return null;
    return el('article', { class: 'g-card ini-c1' }, el('span', { class: 'ini-t', text: 'Para mostrar' }), el('b', { class: 'ini-n', text: s.big + (s.pie ? ': ' + s.pie : '') }), el('p', { text: 'Tu placa está lista, con tu nombre y el texto escrito.' }), el('div', { class: 'dia-a' }, el('button', { type: 'button', class: 'btn', text: 'Ver y compartir', onclick: function () { redArma(s, a, null); } })));
  }
  /* se cuenta una sola vez, como el resto de lo nuevo (14_novase.js) */
  var NOV_INI = { id: 'ini1', t: 'Tu Inicio nuevo', items: [
    ['wallet', 'Tu plata, primero', 'La comisión que tenés en camino y cuándo se firma cada operación.'],
    ['check', 'Tres pasos para hoy', 'Lo más urgente, la última consulta y un propietario para captar. Si uno no va, tocá «Hoy no» y aparece otro.'],
    ['home', 'El resto sigue estando', 'Todas tus consultas y tu lista, abajo, con un toque.']] };
  novAse = (function (o) { return function () {
    var M = window.ASE_MODE, F = document.activeElement; if (lsGet('juntos-novini') === NOV_INI.id) return o.apply(this, arguments);
    if (!M || M.preview || !aseLive() || document.querySelector('dialog[open]') || !gOpen || gOpen.tab !== 'resumen' || (F && /^(INPUT|TEXTAREA|SELECT)$/.test(F.tagName))) return; lsSet('juntos-novini', NOV_INI.id); novMira(NOV_INI);
  }; })(novAse);
  diaTop = (function (o) { return function (a) {
    var n = o.apply(this, arguments); try {
      var d1 = n.querySelector('.dia-1'), d2 = n.querySelector('.dia-2'), N = consDeAse(a.id).filter(segNueva), T = diaItems(a), P = iniPasos(a, N, T), viejo = Array.prototype.slice.call(d1.childNodes), nu = d2.querySelector('.dia-n');
      var nc = N.length - P.D.filter(function (c) { return c.cons; }).length, nt = T.length - P.D.filter(function (c) { return c.x; }).length, tx = [nc ? ngN(nc, 'consulta', 'consultas') : '', nt ? ngN(nt, 'pendiente', 'pendientes') : ''].filter(Boolean).join(' y ');
      var dt = el('details', { class: 'dia-mas ini-m', open: diaV.resto || null }, el('summary', {}, el('b', { text: tx ? 'El resto: ' + tx : 'Todas tus consultas y tu lista' })), el('div', { class: 'dia-mb' }, viejo)); dt.addEventListener('toggle', function () { diaV.resto = dt.open; });
      d1.replaceChildren.apply(d1, [iniHero(a), P.n, iniPlaca(a), dt].filter(Boolean)); if (nu) nu.remove();
      var se = d2.querySelector('.dia-s:not(.reu-m)'), ag = el('button', { type: 'button', class: 'linkbtn', text: '+ Agendar visita', onclick: function () { visForm(a.id, null); } });
      if (se) { var h = se.querySelector('.dia-h3'), w = el('div', { class: 'dia-h' }); h.replaceWith(w); w.append(h, ag); } else { se = el('section', { class: 'g-card dia-s' }, el('div', { class: 'dia-h' }, el('h3', { class: 'dia-h3', text: 'Tu semana' }), ag), el('span', { class: 'sm', text: 'Nada agendado en los próximos 7 días.' })); d2.prepend(se); }
      n.classList.add('ini');
    } catch (e) { console.error(e); return o.apply(this, arguments); } return n;
  }; })(diaTop);
