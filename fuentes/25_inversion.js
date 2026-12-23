  /* ===================== Lo que invierte en cada propiedad =====================
     Plata: lo que ya está en su cuenta corriente entra solo; el cartel, las redes y lo demás lo anota. Tiempo: se estima con lo que la plataforma ya sabe
     (tasación, visitas, consultas, informes, reserva), se puede corregir y sumarle horas. Todo contra lo que le queda si la vende y contra lo que vale su hora.
     Se guarda en negocio/{asesor}.inv = { t: { cosa: minutos }, m: { movimiento: propiedad o 'no' }, p: { propiedad: '{"g":[gastos],"h":[horas],"x":{correcciones}}' } } */
  var INV_T = {
    tas: ['Tasación', 180, 'Verla, buscar comparables y presentar el valor', 'Tasaciones'],
    cap: ['Captarla y publicarla', 240, 'Papeles, autorización, fotos y carga', ''],
    vis: ['Visita', 60, 'Con el viaje y la coordinación', 'Visitas'],
    con: ['Consulta', 10, 'Contestarla y seguirla', 'Consultas'],
    inf: ['Informe al propietario', 30, 'Prepararlo y hablarlo', 'Informes al propietario'],
    res: ['Reserva y firma', 480, 'Ofertas, papeles y escritura', '']
  };
  var INV_G = [['cartel', 'Cartel'], ['fotos', 'Fotos'], ['video', 'Video o dron'], ['redes', 'Publicidad en redes'], ['portal', 'Destacado en un portal'], ['imp', 'Folletos'], ['via', 'Viáticos'], ['tram', 'Informes y trámites'], ['otro', 'Otro gasto']];
  var INV_MIN = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 300, 360, 480, 600, 720, 960, 1200, 1440];
  function invHs(m) { m = Math.round(m || 0); var h = Math.floor(m / 60), r = m % 60; return !m ? '0 h' : !h ? r + ' min' : h + ' h' + (r ? ' ' + r : ''); }
  function invHr(m) { return m < 60 ? Math.round(m) + ' min' : n1(Math.round(m / 6) / 10) + ' h'; }
  function invU(v) { return v < 10 && v > 0 ? 'U$S ' + n1(v) : usd(Math.round(v)); }
  function invDoc(aid) { return (gGet('negocio', aid) || {}).inv || {}; }
  function invP(aid, tid) { var x = tkJson((invDoc(aid).p || {})[tid] || 'null') || {}; return { g: x.g || [], h: x.h || [], x: x.x || {} }; }
  function invMin(aid, k) { var v = (invDoc(aid).t || {})[k]; return v != null && v !== '' ? +v : INV_T[k][1]; }
  function invPuede() { if (window.ASE_MODE && aseLive()) return true; toast('Es una vista previa: no se guarda nada.'); return false; }
  /* se guarda solo lo que cambia, para no pisar lo que cargó desde otro aparato */
  function invPone(aid, f) {
    var n = gGet('negocio', aid), v, k; if (!n) { n = { id: aid, ase: aid }; G.negocio = (G.negocio || []).concat([n]); } v = n.inv = n.inv || {};
    for (k in f) v[k] = Object.assign({}, v[k] || {}, f[k]); invK = null;
    return gW(tfDb().collection('negocio').doc(aid).set({ ase: aid, inv: JSON.parse(JSON.stringify(f)) }, { merge: true }));
  }
  function invProp(aid, tid, I) { var f = {}; f[tid] = JSON.stringify(I); return invPone(aid, { p: f }); }
  /* los asesores lo ven cuando la oficina lo habilita */
  function invAseOn() { var M = window.ASE_MODE; return !!(gConf.invAse || (M && M.portal && M.portal.invOn)); }
  buildPortal = (function (o) { return function () { var P = o.apply(this, arguments); if (gConf.invAse) P.invOn = true; return P; }; })(buildPortal);
  function invId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

  /* cuánto tiene que dejarle cada hora: lo que quiere ganar más los gastos de su negocio, sobre las horas que trabaja. Si no puso cuánto quiere ganar, su objetivo del año por su parte */
  function invHora(aid) {
    var a = gGet('asesores', aid) || { id: aid }, C = negConf(aid), h = (+C.horasSem || 0) * (+C.semanas || 0), ob = +((a.objetivos || {})[todayStr().slice(0, 4)]) || 0, sp = splitAt(a, todayStr()); if (sp == null) sp = 0.5;
    var g = toUSD(+C.gastos || 0, C.gastosMon || '$') * 12, d = +C.deseado ? toUSD(+C.deseado, C.deseadoMon || 'U$S') : ob * sp;
    return { v: h && d ? (d + g) / h : 0, h: h, g: g, d: d, ob: ob, sp: sp, de: +C.deseado ? 'meta' : d ? 'obj' : '', puso: !!(+(gGet('negocio', aid) || {}).horasSem) };
  }

  /* ---------- a qué propiedad va cada cosa ---------- */
  function invDir(d) {
    var m = /^(.*?)\b(\d{2,5})\b(.*)$/.exec(norm(dirCorta(d || '')).replace(/[^a-z0-9 ]+/g, ' ')); if (!m) return null; var W = m[1].split(' ').filter(Boolean), c = W.filter(function (w) { return w.length > 2 && !/^(avda|calle|general|gral|doctor|presidente|pte|san|santa|del|los|las)$/.test(w); }).pop() || W[W.length - 1]; if (!c) return null;
    return { c: c, n: m[2], u: m[3].replace(/\b(piso|depto|departamento|dto|unidad|uf)\b/g, ' ').replace(/\s+/g, '') };
  }
  function invEsDe(tx, d) { var t = ' ' + norm(String(tx || '')).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ') + ' '; return !!d && t.indexOf(' ' + d.n + ' ') >= 0 && t.indexOf(' ' + d.c + ' ') >= 0; }
  function invCaps(aid) { return aseCapList(gGet('asesores', aid) || { id: aid }) || []; }
  /* entre varias de la misma dirección, la del piso y depto que nombra; si no se sabe, ninguna */
  function invCual(tx, K) { var M = K.filter(function (x) { return invEsDe(tx, x.d); }), t; if (M.length > 1) { t = norm(String(tx || '')).replace(/\b(piso|depto|departamento|dto|unidad|uf)\b/g, ' ').replace(/[^a-z0-9]+/g, ''); var N = M.filter(function (x) { return x.d.u && t.indexOf(x.d.n + x.d.u) >= 0; }); if (N.length) M = N; } return M.length === 1 ? M[0].p : null; }
  /* los cargos de la cuenta corriente, por propiedad */
  function invMovs(aid) {
    var S = invDoc(aid).m || {}, C = invCaps(aid), K = C.map(function (p) { return { p: p, d: invDir(p.dir || p.titulo) }; }).filter(function (x) { return x.d; }), R = { de: {}, sin: [] };
    movsDe(aid).forEach(function (m) {
      if ((MOV[m.concepto] || {}).t !== 'cargo') return; var tid = S[m.id], x; if (tid === 'no') return;
      if (!tid && m.avCapId) { x = C.filter(function (p) { return p.id === m.avCapId || 'tk' + p.tid === m.avCapId; })[0]; tid = x ? x.tid : (/(\d{4,})$/.exec(m.avCapId) || [])[1]; }
      if (!tid) { x = G.destacados.filter(function (d) { return (d.movs || []).indexOf(m.id) >= 0; })[0]; if (x) tid = x.tid; }
      if (!tid) { x = invCual(m.detalle, K); if (x) tid = x.tid; }
      if (tid) (R.de[tid] = R.de[tid] || []).push(m); else R.sin.push(m);
    });
    return R;
  }
  function invTas(aid, p) { var d = invDir(p.dir || p.titulo); return G.tasaciones.filter(function (t) { var s = t.s || {}; return t.ase === aid && (+s.tid === +p.tid || (!s.tid && d && invEsDe(s.dir, d))); }).length; }
  function invRes(aid, p) { var d = invDir(p.dir || p.titulo); return G.reservas.filter(function (r) { return (r.asesorIds || []).indexOf(aid) >= 0 && !/^(caida|rechazada)$/.test(r.estado || '') && (r.tokko && r.tokko.id ? +r.tokko.id === +p.tid : d && invEsDe(r.propiedad, d) && String(r.fecha) >= String(p.alta || p.primeraVez || '').slice(0, 10)); })[0] || null; }
  function invCie(aid, p) {
    var d = invDir(p.dir || p.titulo), al = String(p.alta || p.primeraVez || '').slice(0, 10);
    return cReal().filter(function (c) { if (!cShare(c, aid)) return false; var r = c.reservaId && gGet('reservas', c.reservaId); return r && r.tokko && r.tokko.id ? +r.tokko.id === +p.tid : d && invEsDe(c.direccion, d) && String(c.fecha) >= al; })[0] || null;
  }
  function invGano(aid, c) { var s = 0; cParts(c).forEach(function (x) { if (x.id === aid) s += cBruto(c) * (x.parte != null ? +x.parte : 1 / cParts(c).length) * (+x.split || 0); }); return s; }

  /* todo lo de una propiedad */
  function invDe(aid, p, MV) {
    var tid = p.tid, I = invP(aid, tid), C = invCie(aid, p), R = invRes(aid, p), L = [], P = [], H = invHora(aid), v = capVenta(p), i = (diaDe(aid).inf || {})[tid];
    function t(k, n) { var c = I.x[k]; if (!n && c == null) return; L.push({ k: k, n: n, m: c != null ? +c : n * invMin(aid, k), corr: c != null }); }
    t('tas', invTas(aid, p)); t('cap', 1); t('vis', visHechas(visDe(aid, tid)).length); t('con', consDeAse(aid).filter(function (x) { return +x.tid === +tid; }).length); t('inf', i ? +i.n || 1 : 0); t('res', R || C ? 1 : 0);
    I.h.forEach(function (h) { L.push({ id: h.i, f: h.f, t: h.q, m: +h.m || 0 }); });
    ((MV || invMovs(aid)).de[tid] || []).forEach(function (m) { P.push({ f: m.fecha, t: movLabel(m), m: +m.monto || 0, mon: m.moneda || '$', cc: 1 }); });
    I.g.forEach(function (g) { P.push({ id: g.i, f: g.f, t: g.t || invDicc(g.c), n: g.n || '', m: +g.m || 0, mon: g.mon || '$', u: g.u }); }); P.sort(function (a, b) { return a.f < b.f ? 1 : -1; });
    var min = L.reduce(function (s, x) { return s + x.m; }, 0), plata = P.reduce(function (s, x) { return s + (x.u = x.u || toUSD(x.m, x.mon)); }, 0), sp = H.sp, pv = +gConf.pctVend || 0.03, pc = +gConf.pctComp || 0.04, pr = v && v.precio ? toUSD(v.precio, v.mon) : 0;
    var g = C ? invGano(aid, C) : 0, com = g || (C ? 0 : pr * pv * sp), tot = plata + min / 60 * H.v;
    return { p: p, I: I, T: L, P: P, min: min, plata: plata, H: H, tiempo: min / 60 * H.v, tot: tot, cie: C, res: R, com: com, dos: C ? 0 : pr * (pv + pc) * sp, porH: com && min ? (com - plata) / (min / 60) : 0 };
  }
  function invDicc(k) { var x = INV_G.filter(function (g) { return g[0] === k; })[0]; return x ? x[1] : 'Gasto'; }
  function invFrase(D) { return invHr(D.min) + (D.plata >= 1 ? ' y ' + invU(D.plata) : ''); }

  /* ---------- la ventana de una propiedad ---------- */
  function invAbre(aid, p) {
    var D = invDe(aid, p), vivo = window.ASE_MODE && aseLive(), H = D.H, dir = dirCorta(p.dir || p.titulo || 'la propiedad'), pc = D.com ? D.tot * 100 / D.com : 0;
    function otra() { invAbre(aid, p); } function fila(t, s, v, u, fn, lab) { var X = [el('span', { class: 'inv-x' }, el('b', { text: t }), s ? el('span', { class: 'sm', text: s }) : null), el('span', { class: 'inv-v' }, el('b', { text: v }), u ? el('span', { class: 'sm', text: u }) : null)]; return fn && vivo ? el('button', { type: 'button', class: 'inv-f', 'aria-label': lab, onclick: fn }, X, icon('edit', 14)) : el('div', { class: 'inv-f' }, X); }
    var plata = D.P.map(function (x) { return fila(x.t + (x.n ? ': ' + x.n : ''), dmy(x.f) + (x.cc ? ' · De tu cuenta corriente' : ''), money(x.m, x.mon), x.mon === '$' ? invU(x.u) : '', x.id ? function () { invGasto(aid, p, x.id, otra); } : null, 'Cambiar ' + x.t); });
    var hs = D.T.map(function (x) {
      if (x.id) return fila(x.t || 'Otras horas', dmy(x.f), invHs(x.m), '', function () { invHoras(aid, p, x.id, otra); }, 'Cambiar ' + x.t);
      var T = INV_T[x.k], uno = invMin(aid, x.k); return fila(x.n > 1 || (!x.n && x.k !== 'tas') ? T[3] || T[0] : T[0], x.corr ? 'Lo corregiste vos' : x.n > 1 ? x.n + ' × ' + invHs(uno) : 'Calculado', invHs(x.m), '', function () { invCorrige(aid, p, x, otra); }, 'Corregir ' + T[0]);
    });
    var vende = D.cie ? el('div', { class: 'inv-c ok' }, el('b', { text: 'Te dejó ' + usd(Math.round(D.com)) + (D.porH ? ': ' + invU(Math.max(0, D.porH)) + ' por cada hora que le dedicaste' : '') }), el('span', { class: 'sm', text: 'Es tu parte de la comisión' + (D.plata >= 1 ? ', sin lo que gastaste' : '') + '. Tu hora tiene que dejar ' + invU(H.v) + '.' }))
      : D.com ? el('div', { class: 'inv-c' }, el('b', { text: 'Si la vendés en lo publicado te quedan ' + usd(Math.round(D.com)) }), el('div', { class: 'dia-bar', role: 'img', 'aria-label': 'Invertiste el ' + Math.round(pc) + '% de lo que te quedaría' }, el('i', { class: pc > 60 ? 'al' : '', style: 'width:' + Math.min(100, Math.max(2, pc)) + '%' })), el('span', { class: 'sm', text: 'Es tu parte de la punta vendedora' + (D.dos ? '; con las dos puntas, ' + usd(Math.round(D.dos)) : '') + '. ' + (H.v ? 'Ya pusiste el ' + Math.round(pc) + '%. ' : '') + (D.porH ? 'Hasta hoy serían ' + invU(Math.max(0, D.porH)) + ' por hora' + (H.v ? ', y tu hora tiene que dejar ' + invU(H.v) : '') + '.' : '') })) : null;
    showModal('Lo que invertiste en ' + dir, el('div', { class: 'field inv-m' },
      el('div', { class: 'rel-k3' }, [[invHr(D.min), 'de tu tiempo'], [D.plata ? invU(D.plata) : 'U$S 0', 'en gastos'], [H.v ? invU(D.tot) : '–', 'en total']].map(function (x) { return el('div', {}, el('b', { text: x[0] }), el('span', { class: 'sm', text: x[1] })); })), vende,
      el('section', {}, el('div', { class: 'dia-h' }, el('h3', { class: 'dia-h3', text: 'Gastos' }), vivo ? el('button', { type: 'button', class: 'btn sm-btn', onclick: function () { invGasto(aid, p, '', otra); } }, icon('plus', 15), 'Sumar un gasto') : null), plata.length ? el('div', { class: 'inv-l' }, plata) : el('p', { class: 'sm', text: 'Lo que te cobra la oficina entra solo. El cartel, las redes o lo que pagaste vos, sumalo acá.' })),
      el('section', {}, el('div', { class: 'dia-h' }, el('h3', { class: 'dia-h3', text: 'Tiempo' }), vivo ? el('button', { type: 'button', class: 'btn sm-btn', onclick: function () { invHoras(aid, p, '', otra); } }, icon('plus', 15), 'Sumar horas') : null), el('div', { class: 'inv-l' }, hs), el('p', { class: 'sm', text: 'Es una estimación con lo que hay en la plataforma.' + (vivo ? ' Tocá un renglón para corregirlo.' : '') })),
      vivo ? el('p', { class: 'sm inv-p' }, H.v ? 'Contamos tu hora a ' + invU(H.v) + '. ' : 'Para ver cuánto vale ese tiempo falta tu hora. ', el('button', { type: 'button', class: 'linkbtn', text: H.v ? 'Cambiarla' : 'Calcularla', onclick: function () { negConfForm(gGet('asesores', aid) || { id: aid }); } }), ' · ', el('button', { type: 'button', class: 'linkbtn', text: 'Cuánto lleva cada cosa', onclick: function () { invTiempos(aid, otra); } })) : null),
      [el('button', { type: 'button', class: 'btn', text: 'Cerrar', onclick: function () { closeModal(null); invRepinta(); } })]);
  }
  function invRepinta() { setTimeout(function () { try { if (window.ASE_MODE) gFill(); } catch (e) {} }, 60); }
  function invPie(sig, guarda, borra) { return [borra ? el('button', { type: 'button', class: 'btn danger', text: 'Borrar', onclick: borra }) : null, el('button', { type: 'button', class: 'btn ghost', text: 'Volver', onclick: sig }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: guarda })].filter(Boolean); }
  /* minutos: horas y minutos en dos casilleros, que en el celular se cargan con el teclado de números */
  function invReloj(m) {
    var h = el('input', { type: 'text', inputmode: 'numeric', maxlength: 3, 'aria-label': 'Horas', value: m ? String(Math.floor(m / 60)) : '', placeholder: '0' }), n = el('select', { 'aria-label': 'Minutos', 'data-nosearch': '1' }, [0, 10, 15, 20, 30, 40, 45, 50].map(function (x) { return el('option', { value: x, text: x + ' min' }); })); h.addEventListener('input', function () { h.value = h.value.replace(/\D/g, ''); });
    var r = Math.round(m || 0) % 60; if (r && [10, 15, 20, 30, 40, 45, 50].indexOf(r) < 0) n.append(el('option', { value: r, text: r + ' min' })); n.value = String(r); return { n: el('div', { class: 'inv-r' }, h, el('span', { text: 'h' }), n), v: function () { return (+h.value || 0) * 60 + (+n.value || 0); }, f: h };
  }
  function invGasto(aid, p, id, sig) {
    if (!invPuede()) return; var I = invP(aid, p.tid), g = I.g.filter(function (x) { return x.i === id; })[0] || { c: '', m: '', mon: '$', f: todayStr(), n: '' }, S = { c: g.c }, av = el('p', { class: 'hint err', hidden: true, role: 'alert' });
    var m = el('input', { type: 'text', inputmode: 'decimal', value: g.m ? String(g.m).replace('.', ',') : '', 'aria-label': 'Importe' }), mon = el('select', { 'aria-label': 'Moneda', 'data-nosearch': '1' }, ['$', 'U$S'].map(function (x) { return el('option', { value: x, text: x }); })), f = el('input', { type: 'date', value: g.f, max: todayStr() }), n = el('input', { type: 'text', maxlength: 60, value: g.n || '', placeholder: 'Opcional' }); mon.value = g.mon || '$';
    async function guarda() {
      var v = numIn(m.value); av.hidden = true; if (!S.c || !(v > 0)) { av.textContent = S.c ? 'Poné cuánto pagaste.' : 'Elegí qué pagaste.'; av.hidden = false; if (S.c) m.focus(); return; }
      var x = { i: id || invId(), c: S.c, m: Math.round(v * 100) / 100, mon: mon.value, f: f.value || todayStr(), n: n.value.trim() }; if (x.mon === '$') x.u = Math.round(toUSD(x.m, '$', await invCot(x.f)) * 100) / 100; var J = invP(aid, p.tid); J.g = J.g.filter(function (y) { return y.i !== x.i; }).concat([x]); invProp(aid, p.tid, J); toast('Gasto guardado.'); sig();
    }
    showModal(id ? 'Cambiar el gasto' : 'Sumar un gasto', el('div', { class: 'field' }, preg('Qué pagaste', relChips(INV_G, function () { return S.c; }, function (k) { S.c = k; })), el('div', { class: 'grid' }, fld('Cuánto', el('span', { class: 'g-money-in' }, mon, m)), fld('Cuándo', f)), fld('Detalle', n), av),
      invPie(sig, guarda, id ? function () { var J = invP(aid, p.tid), antes = JSON.parse(JSON.stringify(J)); J.g = J.g.filter(function (y) { return y.i !== id; }); invProp(aid, p.tid, J); sig(); undoToast('Gasto borrado.', function () { invProp(aid, p.tid, antes); sig(); }); } : null));
  }
  /* el dólar del día del gasto; si no se consigue, el de hoy */
  async function invCot(f) {
    if (f >= addDaysStr(todayStr(), -3)) return +gConf.cot || 1; var k = tkJson(lsGet('juntos-dolar') || '{}') || {}, i, c; if (k[f]) return k[f];
    for (i = 0; i < 4 && !c; i++) c = await Promise.race([dolarDe(addDaysStr(f, -i)), new Promise(function (r) { setTimeout(r, 2500); })]); if (c) { k[f] = c; lsSet('juntos-dolar', JSON.stringify(k)); } return c || +gConf.cot || 1;
  }
  function invHoras(aid, p, id, sig) {
    if (!invPuede()) return; var I = invP(aid, p.tid), h = I.h.filter(function (x) { return x.i === id; })[0] || { q: '', m: 60, f: todayStr() }, r = invReloj(h.m), q = el('input', { type: 'text', maxlength: 70, value: h.q, placeholder: 'Ej.: reunión con el propietario por el precio', list: 'invQL' }), f = el('input', { type: 'date', value: h.f, max: todayStr() }), av = el('p', { class: 'hint err', hidden: true, role: 'alert' });
    showModal(id ? 'Cambiar las horas' : 'Sumar horas', el('div', { class: 'field' }, fld('En qué', q), el('datalist', { id: 'invQL' }, ['Reunión con el propietario', 'Tasación', 'Mostrarla', 'Fotos y video', 'Redes', 'Trámites', 'Negociación'].map(function (x) { return el('option', { value: x }); })), el('div', { class: 'grid' }, preg('Cuánto tiempo', r.n), fld('Cuándo', f)), av),
      invPie(sig, function () { var m = r.v(); if (!m) { av.textContent = 'Poné cuánto tiempo fue.'; av.hidden = false; r.f.focus(); return; } var J = invP(aid, p.tid), x = { i: id || invId(), q: q.value.trim() || 'Otras horas', m: m, f: f.value || todayStr() }; J.h = J.h.filter(function (y) { return y.i !== x.i; }).concat([x]); invProp(aid, p.tid, J); toast('Horas guardadas.'); sig(); },
        id ? function () { var J = invP(aid, p.tid), antes = JSON.parse(JSON.stringify(J)); J.h = J.h.filter(function (y) { return y.i !== id; }); invProp(aid, p.tid, J); sig(); undoToast('Horas borradas.', function () { invProp(aid, p.tid, antes); sig(); }); } : null));
  }
  function invCorrige(aid, p, x, sig) {
    if (!invPuede()) return; var T = INV_T[x.k], r = invReloj(x.m), uno = invMin(aid, x.k);
    function pone(v) { var J = invP(aid, p.tid); if (v == null) delete J.x[x.k]; else J.x[x.k] = v; invProp(aid, p.tid, J); sig(); }
    showModal(x.n > 1 ? T[3] || T[0] : T[0], el('div', { class: 'field' }, preg('Cuánto te llevó en total en esta propiedad', r.n), el('p', { class: 'sm', text: (x.n > 1 ? 'Calculamos ' + x.n + ' × ' + invHs(uno) + ' = ' + invHs(x.n * uno) + '.' : x.n ? 'Calculamos ' + invHs(uno) + '.' : '') + ' ' + T[2] + '.' }), x.corr && x.n ? el('button', { type: 'button', class: 'linkbtn', text: 'Volver al cálculo', onclick: function () { pone(null); } }) : null), invPie(sig, function () { pone(r.v()); }));
  }
  /* cuánto le lleva cada cosa, para todas sus propiedades */
  function invTiempos(aid, sig) {
    if (!invPuede()) return; var F = {}, H = invHora(aid);
    showModal('Cuánto te lleva cada cosa', el('div', { class: 'field inv-t' }, el('p', { class: 'sm', text: 'Vale para todas tus propiedades. En una en particular lo corregís en su detalle.' }), Object.keys(INV_T).map(function (k) {
      var v = invMin(aid, k), s = el('select', { 'data-nosearch': '1' }, INV_MIN.concat(INV_MIN.indexOf(v) < 0 ? [v] : []).sort(function (a, b) { return a - b; }).map(function (m) { return el('option', { value: m, text: invHs(m) + (H.v ? ' · ' + invU(m / 60 * H.v) : '') }); })); s.value = String(v); F[k] = s; return fld(INV_T[k][0], s, INV_T[k][2]); })),
      invPie(sig || function () { closeModal(null); }, function () { var t = {}; Object.keys(F).forEach(function (k) { t[k] = +F[k].value; }); invPone(aid, { t: t }); toast('Guardado.'); if (sig) sig(); else { closeModal(true); invRepinta(); } }));
  }
  /* cargos de la cuenta que no dicen de qué propiedad son */
  function invSueltos(aid) {
    if (!invPuede()) return; var L = invMovs(aid).sin, C = capUnicas(invCaps(aid)).filter(function (p) { return p.dir || p.titulo; }), F = {};
    showModal('¿De qué propiedad son?', el('div', { class: 'field' }, el('p', { class: 'sm', text: 'Son cargos de tu cuenta corriente que no dicen la dirección.' }), L.slice(0, 30).map(function (m) { var s = el('select', {}, [el('option', { value: '', text: 'Todavía no sé' }), el('option', { value: 'no', text: 'De ninguna' })].concat(C.map(function (p) { return el('option', { value: p.tid, text: dirCorta(p.dir || p.titulo) }); }))); F[m.id] = s; return fld(movLabel(m) + ' · ' + money(m.monto, m.moneda) + ' · ' + dmy(m.fecha), s, m.detalle || ''); })),
      invPie(function () { closeModal(null); }, function () { var f = {}, n = 0; Object.keys(F).forEach(function (k) { if (F[k].value) { f[k] = F[k].value; n++; } }); closeModal(true); if (n) { invPone(aid, { m: f }); toast('Guardado.'); invRepinta(); } }));
  }

  /* ---------- dónde se ve ---------- */
  capRow = (function (o) { return function (p) {
    var n = o.apply(this, arguments); try { if (!window.ASE_MODE || !p.tid || !invAseOn()) return n; var aid = window.ASE_MODE.asesorId, ac = n.querySelector('.cap-ac'), mn = n.querySelector('.g-cap-main'), D; if (!ac && (p.estado !== 'baja' || !mn || !invCie(aid, p))) return n; D = invDe(aid, p, invCache(aid));
      if (!ac) mn.append(ac = el('span', { class: 'row-wrap cap-ac' })); ac.append(el('button', { type: 'button', class: 'linkbtn inv-b', text: 'Invertiste ' + invFrase(D), onclick: function (ev) { ev.stopPropagation(); invAbre(aid, p); } })); } catch (e) { console.error(e); } return n;
  }; })(capRow);
  /* los movimientos se reparten una sola vez por pantalla */
  var invK = null; function invCache(aid) { var t = Date.now(); if (!invK || invK.a !== aid || t - invK.t > 1500) invK = { a: aid, t: t, R: invMovs(aid) }; return invK.R; }
  function invSec(a) {
    var aid = a.id, M = window.ASE_MODE, vivo = M && aseLive(), vos = !!M, MV = invMovs(aid), C = capUnicas(invCaps(aid)), H = invHora(aid), lim = addDaysStr(todayStr(), -365);
    var A = C.filter(function (p) { return p.estado !== 'baja'; }).map(function (p) { return invDe(aid, p, MV); }).sort(function (x, y) { return y.tot - x.tot || y.min - x.min; }), V = C.filter(function (p) { return p.estado === 'baja'; }).map(function (p) { return invDe(aid, p, MV); }).filter(function (d) { return d.cie && d.com && String(d.cie.fecha) >= lim; }).sort(function (x, y) { return x.cie.fecha < y.cie.fecha ? 1 : -1; });
    if (!A.length && !V.length) return null; function s(k) { return A.reduce(function (t, d) { return t + d[k]; }, 0); }
    function td(l, v, u, c) { return el('td', { 'data-l': l, class: c || '' }, el('span', {}, v, u ? el('span', { class: 'sm', text: ' ' + u }) : null)); }
    function tabla(L, ven) { return el('div', { class: 'mx-wrap' }, el('table', { class: 'g-rank t-cards inv-tb' }, el('thead', {}, el('tr', {}, ['Propiedad', 'Tiempo', 'Gastos', 'Invertido', ven ? (vos ? 'Te dejó' : 'Le dejó') : 'Si se vende', 'Por hora'].map(function (h) { return el('th', { scope: 'col', text: h }); }))), el('tbody', {}, L.map(function (d) {
      var dp = d.p.alta ? -dayDiff(String(d.p.alta).slice(0, 10)) : null; return el('tr', {}, el('th', { scope: 'row', 'data-l': '' }, el('button', { type: 'button', class: 'linkbtn', onclick: function () { invAbre(aid, d.p); } }, dirCorta(d.p.dir || d.p.titulo || '')), el('span', { class: 'sm', text: ven ? 'Firmada el ' + dmy(d.cie.fecha) : dp != null && dp >= 0 ? (dp === 1 ? '1 día publicada' : dp + ' días publicada') : '' })),
        td('Tiempo', invHr(d.min)), td('Gastos', d.plata ? invU(d.plata) : '–'), td('Invertido', H.v ? invU(d.tot) : '–'), td(ven ? 'Te dejó' : 'Si se vende', d.com ? usd(Math.round(d.com)) : '–'), td('Por hora', d.porH ? invU(Math.max(0, d.porH)) : '–', '', d.porH && H.v ? (d.porH < H.v ? 'cc-neg' : '') : '')); })))); }
    return el('section', { class: 'g-sec inv-s' }, el('h3', { class: 'g-sec-h', text: 'Lo que ' + (vos ? 'invertís' : 'invierte') + ' en cada propiedad' }), el('p', { class: 'sm neg-lead', text: 'El tiempo se estima con las visitas, las consultas y lo demás que ya está en la plataforma. Los gastos salen de la cuenta corriente y de los que ' + (vos ? 'anotás' : 'anota') + '.' }),
      A.length ? el('div', { class: 'kpis' }, kpi('En ' + (A.length === 1 ? 'la publicada' : 'las ' + A.length + ' publicadas'), invHr(s('min')), H.v ? 'A ' + invU(H.v) + ' la hora son ' + invU(s('tiempo')) : ''), kpi('En gastos', s('plata') ? invU(s('plata')) : 'U$S 0', 'Carteles, fotos, destacados y lo demás'), kpi('Si se venden todas', s('com') ? usdK(s('com')) : '–', (vos ? 'Tu parte' : 'La parte del asesor') + ' de la punta vendedora')) : null,
      A.length ? tabla(A) : null, V.length ? el('h4', { class: 'pre-h', text: 'Las que ya se vendieron' }) : null, V.length ? tabla(V, 1) : null,
      vivo ? el('div', { class: 'row-wrap' }, MV.sin.length ? el('button', { type: 'button', class: 'btn sm-btn', text: MV.sin.length === 1 ? 'Hay 1 cargo sin propiedad' : 'Hay ' + MV.sin.length + ' cargos sin propiedad', onclick: function () { invSueltos(aid); } }) : null, el('button', { type: 'button', class: 'btn sm-btn ghost', text: 'Cuánto lleva cada cosa', onclick: function () { invTiempos(aid); } })) : null);
  }
  /* en «Mi negocio»: la cuenta de la hora, dicha en una frase, y lo que cuesta cada cosa */
  function invCuenta(a, vos) {
    var H = invHora(a.id); if (!H.v) return null; var tu = vos ? 'tu' : 'su';
    return el('div', { class: 'inv-h' }, el('p', { class: 'neg-lead' }, el('b', { text: cap(tu) + ' hora tiene que dejar ' + invU(H.v) + '. ' }), (H.de === 'meta' ? usd(Math.round(H.d)) + ' que ' + (vos ? 'querés' : 'quiere') + ' ganar en el año' : usd(Math.round(H.d)) + ' de comisión en el año (' + tu + ' objetivo de ' + usd(H.ob) + ' por ' + tu + ' ' + Math.round(H.sp * 100) + '%)') + (H.g ? ', más ' + usd(Math.round(H.g)) + ' de gastos' : '') + ', dividido ' + fmtN(H.h) + ' horas de trabajo.' + (H.puso ? '' : ' Son 40 horas por semana durante 46 semanas y sin contar gastos: ' + (vos ? 'cargá los tuyos para afinarlo.' : 'falta que cargue los suyos.'))),
      el('div', { class: 'row-wrap inv-ch' }, [['vis', 'Una visita'], ['tas', 'Una tasación'], ['cap', 'Captar y publicar'], ['con', 'Contestar una consulta'], ['inf', 'Un informe al propietario']].map(function (x) { return el('span', { class: 'chip' }, x[1] + ' ', el('b', { text: invU(invMin(a.id, x[0]) / 60 * H.v) })); })));
  }
  aseNegTab = (function (o) { return function (a) {
    var r = o.apply(this, arguments); try {
      var vos = !!window.ASE_MODE; if (vos && !invAseOn()) return r; var S = Array.prototype.slice.call(document.querySelectorAll('#gpBody .g-pane.neg > section')), h = S.filter(function (x) { var t = x.querySelector('.g-sec-h'); return t && /^Cuánto vale (tu|su) hora/.test(t.textContent); })[0], c = invCuenta(a, vos), i = invSec(a);
      if (h && c) h.querySelector('.g-sec-h').after(c); if (i) { if (h) h.after(i); else document.querySelector('#gpBody .g-pane.neg').append(i); }
    } catch (e) { console.error(e); } return r;
  }; })(aseNegTab);
  /* cuántos informes le mandó a cada propietario: antes quedaba solo la fecha del último */
  diaPon = (function (o) { return function (aid, k, t, v) {
    if (k === 'inf' && v && v.f && v.n == null) { var x = (diaDe(aid).inf || {})[t], n = x ? +x.n || 1 : 0; v = Object.assign({}, v, { n: !x ? 1 : v.f < x.f ? Math.max(1, n - 1) : v.f === x.f ? n : n + 1 }); } return o.call(this, aid, k, t, v);
  }; })(diaPon);

  /* ===================== Qué ven los asesores: todas las llaves en un solo lugar ===================== */
  var VER_ASE = [
    ['cargaAse', 'Cargar y cambiar propiedades', 'Cargan una propiedad, le cambian el precio o la dan de baja, y la oficina aprueba.'],
    ['docAse', 'Documentos', 'Hacen autorizaciones, reservas y contratos con los modelos de la oficina.'],
    ['desAse', 'Destacados', 'Piden destacar una propiedad suya en los portales. El costo va a su cuenta corriente.'],
    ['relAse', 'Mi base de relaciones', 'Con quién hablar cada día, filtros y campañas por WhatsApp. La oficina ve los números, no los nombres.'],
    ['invAse', 'Lo que invierten en cada propiedad', 'Horas y gastos de cada una, contra lo que les queda si la venden y lo que vale su hora.']
  ];
  function verAse() {
    showModal('Qué ven los asesores en su portal', el('div', { class: 'field ver-a' }, VER_ASE.map(function (x) {
      var c = el('input', { type: 'checkbox', role: 'switch', checked: gConf[x[0]] ? true : null }), t = el('span', { class: 'tag ' + (gConf[x[0]] ? 'ok' : 'muted'), text: gConf[x[0]] ? 'Lo ven' : 'Oculto' });
      c.addEventListener('change', function () { var o = {}; o[x[0]] = c.checked; gSaveConf(o); t.textContent = c.checked ? 'Lo ven' : 'Oculto'; t.className = 'tag ' + (c.checked ? 'ok' : 'muted'); try { portalSync(); } catch (e) {} toast(c.checked ? x[1] + ': les aparece en unos segundos.' : x[1] + ': ya no lo ven.'); try { gRenderView(); } catch (e) {} });
      return el('label', { class: 'ver-l' }, c, el('span', { class: 'rel-lx' }, el('span', { class: 'rel-nm' }, el('b', { text: x[1] }), t), el('span', { class: 'sm', text: x[2] })));
    }), el('p', { class: 'sm', text: 'Para ver cómo le queda a un asesor, entrá con el usuario de prueba.' })),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Usuario de prueba', onclick: function () { closeModal(null); pruVa('asesor', 1); } }), el('button', { type: 'button', class: 'btn primary', text: 'Listo', onclick: function () { closeModal(true); } })]);
  }
