  /* ===================== Resolver desde el Inicio (oficina) =====================
     Lo simple de «Para resolver» se termina ahí mismo, sin cambiar de pantalla. Cada renglón conserva a dónde llevaba (x.ir): se abre tocando el título.
       rslLista   la ventana con la lista: lo que se resuelve queda tildado, con «Deshacer», hasta que se cierra. Lo que pide sus propios datos (recibir dinero, liquidar,
                  mandar un comprobante) usa las ventanas de siempre y vuelve a la lista si queda algo.
       rslPone    a qué renglones del Inicio les cambia el botón
     No hay datos nuevos: escribe lo mismo que escriben Reservas, Cierres, Captaciones, Guardias y Reclutamiento. */
  function rslFin() { gRenderView(); }
  function rslLista(o, H) {
    H = H || {}; var box = el('div', { class: 'rsl' }), viv = function () { return !!box.parentNode; };
    function pinta() {
      if (!viv() && box.childNodes.length) return; var L = o.L(), K = {}; L.forEach(function (x) { K[x.k] = 1; });
      var hechos = Object.keys(H).filter(function (k) { return !K[k]; });
      box.replaceChildren.apply(box, [o.sub ? el('p', { class: 'sm', text: o.sub }) : null].concat(L.map(function (x) {
        return el('div', { class: 'rsl-l', 'data-k': x.k }, el('div', { class: 'rsl-x' }, x.ir ? el('button', { type: 'button', class: 'rsl-t', text: x.t, onclick: function () { closeModal(null); x.ir(); } }) : el('b', { text: x.t }), x.s ? el('span', { class: 'sm', text: x.s }) : null), el('div', { class: 'rsl-b' }, x.b(api)));
      }), hechos.map(function (k) {
        var h = H[k]; return el('div', { class: 'rsl-l ok' }, icon('check', 17), el('div', { class: 'rsl-x' }, el('b', { text: h.t }), el('span', { class: 'sm', text: h.d })), h.un ? el('button', { type: 'button', class: 'linkbtn', text: 'Deshacer', onclick: function () { delete H[k]; h.un(); listo(); } }) : null);
      }), !L.length && !hechos.length ? [el('p', { class: 'sm', text: 'No queda nada para resolver acá.' })] : []).filter(Boolean));
    }
    function listo() { pinta(); setTimeout(rslFin, 30); }
    var api = {
      /* d: qué pasó; un: cómo se vuelve atrás */
      hecho: function (x, d, un) { H[x.k] = { t: x.t, d: d, un: un || null }; listo(); },
      /* algo que abre otra ventana: al terminar vuelve acá, si queda algo */
      va: function (x, fn, d) { Promise.resolve(fn()).then(function () { setTimeout(function () { var L = o.L(), sigue = L.some(function (y) { return y.k === x.k; }); if (!sigue) H[x.k] = { t: x.t, d: d }; rslFin(); if (L.length && !$('#modal').open) rslLista(o, H); }, 60); }); },
      pinta: pinta
    };
    pinta(); var P = showModal(o.tit, box, [o.ir ? el('button', { type: 'button', class: 'btn ghost', text: o.ir[0], onclick: function () { closeModal(null); o.ir[1](); } }) : null, el('button', { type: 'button', class: 'btn primary', text: 'Listo', onclick: function () { closeModal(true); } })].filter(Boolean)), mt = $('#modalTitle'); mt.tabIndex = -1; mt.style.outline = 'none'; mt.focus({ preventScroll: true }); return P;
  }
  function rslBt(t, fn, pri) { return el('button', { type: 'button', class: 'btn sm-btn' + (pri ? ' primary' : ''), text: t, onclick: fn }); }
  function rslRes(r) { return function () { setView('res'); openRes(r.id); }; }
  function rslCie(c) { return function () { setView('cie'); openCie(c.id); }; }
  function rslOp(c) { return (ngAl(c.operacion) ? 'Alquiler' : 'Venta') + ' del ' + dmy(c.fecha); }

  /* ----- BlueSoft: lo marca Andrea ----- */
  function rslBlue(ir) {
    rslLista({ tit: 'Cierres para cargar en BlueSoft', sub: 'Marcalos a medida que los cargás. Tocá la dirección para ver los datos del cierre.', ir: ['Ver en Cierres', ir], L: function () {
      return bluePend().map(function (c) { return { k: c.id, t: c.direccion || 'Sin dirección', s: rslOp(c) + ' · ' + aseNames(cParts(c).map(function (p) { return p.id; })), ir: rslCie(c), b: function (A) { var x = this; return rslBt('Ya lo cargué', function () { gUpd('cierres', c.id, { bluesoft: { t: todayStr(), por: meNameSafe() } }); A.hecho(x, 'Cargado en BlueSoft', function () { gUpd('cierres', c.id, { bluesoft: null }); }); }, true); } }; });
    } });
  }
  /* ----- liquidaciones ----- */
  function rslLiq(ir) {
    var y = new Date().getFullYear();
    rslLista({ tit: 'Cierres sin liquidar', sub: 'Primero, los más viejos. Antes de marcarlo ves el detalle.', ir: ['Ver en Cierres', ir], L: function () {
      return cReal().filter(function (c) { return yearOf(c.fecha) === y && !c.liquidado && !c.sinFirma; }).sort(function (a, b) { return String(a.fecha) < String(b.fecha) ? -1 : 1; }).map(function (c) { return { k: c.id, t: c.direccion || 'Sin dirección', s: rslOp(c) + ' · ' + aseNames(cParts(c).map(function (p) { return p.id; })), ir: rslCie(c), b: function (A) { var x = this; return rslBt('Liquidar', function () { A.va(x, function () { return liqConfirm(c); }, 'Liquidado'); }, true); } }; });
    } });
  }
  /* ----- comprobantes: uno por pago, de recepción o de entrega ----- */
  function rslComps() {
    var L = []; G.reservas.forEach(function (r) { if (r.importado) return; rPagos(r).forEach(function (p, i) {
      if (!+p.monto) return; function va(k) { L.push({ r: r, i: i, p: p, k: k }); }
      if (p.estado !== 'asesor' && !p.comprobante && rActive(r)) va('recepcion'); if (p.estado === 'entregado' && p.entregaMotivo && !p.comprobanteEnt) va('entrega');
    }); }); return L;
  }
  function rslComp(ir) {
    rslLista({ tit: 'Comprobantes sin enviar', sub: '«Enviar» arma el mail al asesor. Si ya se lo diste por otro lado, marcalo.', ir: ['Ver en Reservas', ir], L: function () {
      return rslComps().map(function (q) { var r = q.r; return { k: r.id + q.i + q.k, t: dirCorta(r.propiedad || '') || 'Sin dirección', s: (q.k === 'entrega' ? 'Entrega' : 'Recepción') + ' de ' + money(q.p.monto, q.p.moneda) + ' · ' + aseNames(r.asesorIds), ir: rslRes(r), b: function (A) { var x = this, ca = q.k === 'entrega' ? 'comprobanteEnt' : 'comprobante'; return [rslBt('Ya lo tiene', function () { markSent(r, q.i, '', q.k); A.hecho(x, 'Marcado como enviado', function () { var c = gGet('reservas', r.id), ps = c && pagosCopy(c); if (!ps || !ps[q.i]) return; ps[q.i][ca] = null; gUpd('reservas', r.id, { pagos: ps, historial: gLog(c, 'Se deshizo: comprobante marcado como enviado') }); }); }), rslBt('Enviar', function () { A.va(x, function () { return sendReceipt(gGet('reservas', r.id) || r, q.i, q.k); }, 'Enviado'); }, true)]; } }; });
    } });
  }
  /* ----- dinero de una reserva: lo que tiene el asesor, o lo que hay que devolver ----- */
  function rslPlata(r, dev) {
    function pend() { var c = gGet('reservas', r.id); return c ? rPagos(c).map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return +x.p.monto && (dev ? x.p.estado !== 'entregado' : x.p.estado === 'asesor'); }) : []; }
    function paso(p) { return p.estado === 'asesor' ? ['oficina', 'Recibirlo'] : p.estado === 'banco' ? ['retirado', 'Retirarlo del banco'] : ['entregado', 'Entregarlo']; }
    var L = pend(); if (L.length === 1) return pagoStep(gGet('reservas', r.id), L[0].i, paso(L[0].p)[0]).then(rslFin);
    rslLista({ tit: dev ? 'Para devolver: ' + dirCorta(r.propiedad || '') : 'Dinero de ' + dirCorta(r.propiedad || ''), sub: aseNames(r.asesorIds), ir: ['Abrir la reserva', rslRes(r)], L: function () {
      return pend().map(function (q) { var w = paso(q.p); return { k: q.i + w[0], t: money(q.p.monto, q.p.moneda), s: cap(q.p.tipo || 'pago'), b: function (A) { var x = this; return rslBt(w[1], function () { A.va(x, function () { return pagoStep(gGet('reservas', r.id), q.i, w[0]); }, 'Anotado'); }, true); } }; });
    } });
  }
  /* ----- fecha de firma ----- */
  function rslFecha(v0, lbl, min) {
    var i = el('input', { type: 'date', value: v0 || '', min: min || null, 'aria-label': lbl });
    return { n: i, v: function () { var v = validDate(i.value); if (!v || (min && v < min) || v > addDaysStr(todayStr(), 1500)) { i.focus(); toast('Revisá la fecha.', { kind: 'error' }); return ''; } return v; } };
  }
  function rslFirma(r, v) { var c = gGet('reservas', r.id) || r; gUpd('reservas', r.id, { fechaFirma: v, historial: gLog(c, v ? 'Firma prevista: ' + dmy(v) : 'Se quitó la firma prevista') }); }
  function rslSinFirma(ir) {
    rslLista({ tit: 'Reservas aceptadas sin fecha de firma', sub: 'Poné la fecha prevista. Si cambia, se corrige después.', ir: ['Ver en Reservas', ir], L: function () {
      return G.reservas.filter(function (r) { return r.estado === 'aceptada' && !r.fechaFirma; }).sort(function (a, b) { return String(a.fecha || '9') < String(b.fecha || '9') ? -1 : 1; }).map(function (r) { return { k: r.id, t: dirCorta(r.propiedad || '') || 'Sin dirección', s: (ngAl(r.operacion) ? 'Alquiler' : 'Venta') + (r.fecha ? ' · reservada el ' + dmy(r.fecha) : '') + ' · ' + aseNames(r.asesorIds), ir: rslRes(r), b: function (A) { var x = this, f = rslFecha('', 'Firma prevista de ' + (r.propiedad || ''), validDate(r.fecha) || ''); return [f.n, rslBt('Guardar', function () { var v = f.v(); if (!v) return; rslFirma(r, v); A.hecho(x, 'Firma prevista el ' + dmy(v), function () { rslFirma(r, ''); }); }, true)]; } }; });
    } });
  }
  function rslVencida(r) {
    var f = rslFecha('', 'Nueva fecha de firma', todayStr());
    showModal('¿Qué pasó con la firma?', el('div', { class: 'rsl' }, el('p', { class: 'sm', text: (r.propiedad || 'La reserva') + ', de ' + aseNames(r.asesorIds) + '. Estaba prevista para el ' + dmy(r.fechaFirma) + '.' }), fld('Si se corrió, la fecha nueva', f.n), el('button', { type: 'button', class: 'linkbtn', text: 'Abrir la reserva', onclick: function () { closeModal(null); rslRes(r)(); } })), [
      el('button', { type: 'button', class: 'btn', text: 'Ya se firmó: cargar el cierre', onclick: function () { closeModal(null); cierreDesdeReserva(gGet('reservas', r.id) || r); } }),
      el('button', { type: 'button', class: 'btn primary', text: 'Guardar la fecha', onclick: function () { var v = f.v(), v0 = r.fechaFirma; if (!v) return; rslFirma(r, v); closeModal(true); rslFin(); undoToast('Firma prevista el ' + dmy(v) + '.', function () { rslFirma(r, v0); rslFin(); }); } })]);
  }
  /* ----- autorizaciones por vencer ----- */
  function rslVto(ir) {
    rslLista({ tit: 'Autorizaciones por vencer', sub: 'Cuando la renueven, poné el vencimiento nuevo.', ir: ['Ver en Captaciones', ir], L: function () {
      var L = []; G.asesores.forEach(function (a) { if (a.activo !== false) vtoProx(a.id).forEach(function (x) { if (x.i.d <= 15) L.push([a, x]); }); });
      return L.sort(function (p, q) { return p[1].i.d - q[1].i.d; }).map(function (z) { var a = z[0], p = z[1].p; return { k: a.id + p.tid, t: dirCorta(p.dir || p.titulo || '') || 'Sin dirección', s: aseFull(a) + ' · ' + z[1].i.txt.replace(/^Vence la autorización/, 'Vence').replace(/^La autorización vence/, 'Vence').replace(/^Autorización vencida/, 'Venció'), ir: function () { propVer(p); }, b: function (A) { var x = this; return rslBt('Ya se renovó', function () { A.va(x, function () { return vtoForm(a.id, p); }, 'Vencimiento actualizado'); }, true); } }; });
    } });
  }
  /* ----- contrato del asesor ----- */
  function rslContrato(a) {
    var f = rslFecha(todayStr(), 'Fecha del contrato nuevo'), v0 = a.contrato || '';
    showModal('Contrato de ' + aseFull(a), el('div', { class: 'rsl' }, el('p', { class: 'sm', text: 'El último es del ' + dmy(v0) + '. Cuando pase un año del nuevo, te avisamos otra vez.' }), fld('Se renovó el', f.n), el('button', { type: 'button', class: 'linkbtn', text: 'Abrir su ficha', onclick: function () { closeModal(null); openAse(a.id, 'datos'); } })), [
      el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }),
      el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { var v = f.v(); if (!v) return; if (v <= v0) { toast('Tiene que ser posterior al ' + dmy(v0) + '.', { kind: 'error' }); return; } pon(v); closeModal(true); undoToast('Contrato renovado el ' + dmy(v) + '.', function () { pon(v0); }); } })]);
    function pon(v) { var c = gGet('asesores', a.id) || a, n = { contrato: v }, h = histFields(c, n); if (h) n.historial = gLog(c, h); gUpd('asesores', a.id, n); rslFin(); }
  }
  /* ----- pedidos de retiro: las mismas tarjetas de Reservas ----- */
  function rslRetiros(ir) {
    var box = el('div', { class: 'rsl' });
    function pinta() { var L = G.retiros.filter(function (x) { return x.estado === 'pendiente' || (x.estado === 'confirmado' && x.fecha === todayStr()); }).sort(retOrden); box.replaceChildren.apply(box, L.length ? L.map(function (x) { return retCard(x, true); }) : [el('p', { class: 'sm', text: 'Listo: no queda ninguno para hoy.' })]); }
    pinta(); box.addEventListener('click', function () { setTimeout(function () { if (box.isConnected) pinta(); }, 220); });
    showModal('Pedidos de retiro', box, [el('button', { type: 'button', class: 'btn ghost', text: 'Ver en Reservas', onclick: function () { closeModal(null); ir(); } }), el('button', { type: 'button', class: 'btn primary', text: 'Listo', onclick: function () { closeModal(true); } })]);
  }
  /* ----- llamados sin asesor ----- */
  function rslLla(ir) {
    function L() { return G.llamados.filter(function (x) { return !x.ase; }); } var U = L(); if (U.length === 1) { llaForm(U[0]); return; }
    rslLista({ tit: 'Llamados sin asesor', ir: ['Ver en Llamados', ir], L: function () {
      return L().map(function (q) { return { k: q.id, t: q.n || q.tel || 'Sin nombre', s: consFecha(q.f) + (q.d ? ' · ' + q.d : ''), b: function (A) { var x = this; return rslBt('Asignar', function () { A.va(x, function () { return new Promise(function (ok) { llaForm(q); $('#modal').addEventListener('close', ok, { once: true }); }); }, 'Asignado'); }, true); } }; });
    } });
  }
  /* ----- candidatos para contactar ----- */
  function rslCand(ir) {
    var H = {}, O = { tit: 'Candidatos para contactar', sub: 'Al marcarlo, elegís cuándo volver a contactarlo.', ir: ['Ver en Reclutamiento', ir], L: function () {
      return hoyItems().contactos.map(function (c) { var wa = waLink(c.telefono, ''); return { k: c.id, t: c.nombre || 'Sin nombre', s: [stageName(c.estado), c.inmobiliaria, 'para el ' + dmy(c.proximoContacto)].filter(Boolean).join(' · '), ir: function () { openSheet(c.id); }, b: function () { var x = this; return [wa ? el('a', { class: 'btn sm-btn', href: wa, target: '_blank', rel: 'noopener', text: 'WhatsApp' }) : null, rslBt('Ya lo contacté', function () { ya(c, x); }, true)]; } }; });
    } };
    async function ya(c, x) {
      var v0 = c.proximoContacto, v = await askWhen('contacto', '');
      if (typeof v === 'string') { var n = pushNote(c.id, { t: new Date().toISOString(), tipo: 'nota', texto: 'Contactado' }); patch(c.id, { proximoContacto: v }); H[x.k] = { t: x.t, d: v ? 'Se vuelve a contactar el ' + dmy(v) : 'Contactado, sin fecha para volver', un: function () { patch(c.id, { proximoContacto: v0 }); if (n) rawDeleteNote(c.id, n); } }; }
      setTimeout(function () { rslFin(); if (!$('#modal').open) rslLista(O, H); }, 60);
    }
    rslLista(O, H);
  }
  /* ----- guardias sin cubrir: el mismo desplegable de Guardias ----- */
  function rslGua(ir) {
    function T() { var L = []; for (var i = 0; i <= 2; i++) { var f = addDaysStr(todayStr(), i); guaTurnos(f).forEach(function (t) { var g = guaDe(f, t); if (guaInicio({ fecha: f, turno: t }) >= new Date() && (!g || g.busca)) L.push({ f: f, t: t, g: g }); }); } return L; }
    rslLista({ tit: 'Guardias sin cubrir', sub: 'Elegí quién la hace.', ir: ['Ver en Guardias', ir], L: function () {
      return T().map(function (q) { var id = q.f + '_' + q.t; return { k: id, t: guaDia(q.f) + ', ' + GUA_T[q.t].h, s: q.g ? (q.g.nombre || aseName(q.g.aseId)) + ' pidió que la cubran' : 'Nadie anotado', b: function (A) {
        var x = this, nom = 'Guardia ' + guaDia(q.f) + ' ' + GUA_T[q.t].h, s = Array.prototype.slice.call(guaSemana(guaLunes(q.f)).querySelectorAll('select')).filter(function (n) { return n.getAttribute('aria-label') === nom; })[0]; if (!s) return rslBt('Abrir', function () { closeModal(null); ir(); });
        s.addEventListener('change', function () { var v = s.value, g0 = q.g ? clone(q.g) : null; if (!v || (q.g && v === q.g.aseId)) return; setTimeout(function () { A.hecho(x, 'La hace ' + aseName(v), function () { if (g0) { delete g0.id; guaSet(id, g0); } else guaDel(id); }); }, 60); }); return s;
      } }; });
    } });
  }

  /* ----- en el Inicio ----- */
  function rslPone(L) {
    var us = {}; function de(X, si) { for (var i = 0; i < X.length; i++) if (!us[X[i].id] && si(X[i])) { us[X[i].id] = 1; return X[i]; } return null; }
    var al = rAlerts();
    L.forEach(function (x) {
      var ir = x.fn, t = x.t, r; if (!ir || x.href) return; function pon(btn, fn) { x.ir = ir; x.btn = btn; x.fn = fn; }
      if (/^Guardias? sin (cubrir|reemplazo)|guardias sin cubrir/.test(t)) pon('Asignar', function () { rslGua(ir); });
      if (/candidatos? para contactar$/.test(t)) pon('Contactar', function () { rslCand(ir); });
      if (/llamados? sin asesor$/.test(t)) pon('Asignar', function () { rslLla(ir); });
      if (!canGestion()) return;
      if (/sin cargar en BlueSoft$/.test(t)) { if (esAndrea()) pon('Marcar', function () { rslBlue(ir); }); }
      else if (/sin liquidar al asesor$/.test(t)) pon('Liquidar', function () { rslLiq(ir); });
      else if (/comprobantes? sin enviar$/.test(t)) pon('Enviar', function () { rslComp(ir); });
      else if (/sin fecha de firma$/.test(t)) pon('Poner fecha', function () { rslSinFirma(ir); });
      else if (/autorizaci(ón|ones) por vencer$/.test(t)) pon('Renovar', function () { rslVto(ir); });
      else if (/^Pedido de retiro: |pedidos de retiro para responder$/.test(t)) pon('Responder', function () { rslRetiros(ir); });
      else if (/^Hoy retiran dinero: /.test(t)) pon('Entregar', function () { rslRetiros(ir); });
      else if (/^Dinero en poder de /.test(t)) { r = de(al.asesor, function (r) { return t === 'Dinero en poder de ' + aseNames(r.asesorIds) && String(x.s || '').indexOf((r.propiedad || '') + ' · ') === 0; }); if (r) pon('Registrar', function () { rslPlata(r); }); }
      else if (/^Devolver /.test(t)) { r = de(al.devolver, function (r) { return t === 'Devolver ' + totTxt(rTotals(r, true)) + ' de ' + dirCorta(r.propiedad || ''); }); if (r) pon('Registrar', function () { rslPlata(r, true); }); }
      else if (/^Firma prevista vencida: /.test(t)) { r = de(G.reservas, function (r) { return r.estado === 'aceptada' && r.fechaFirma && String(r.fechaFirma).slice(0, 10) < todayStr() && t === 'Firma prevista vencida: ' + (r.propiedad || 'sin dirección') && String(x.s || '').indexOf('el ' + dmy(r.fechaFirma) + '.') > 0; }); if (r) pon('Resolver', function () { rslVencida(r); }); }
      else if (/^Renovar contrato de /.test(t)) { r = de(G.asesores, function (a) { return a.contrato && t === 'Renovar contrato de ' + aseFull(a); }); if (r) pon('Ya se renovó', function () { rslContrato(r); }); }
    });
    return L;
  }

  /* ===================== Objetivos del año, todos en una pantalla =====================
     En Asesores, la vista «Objetivos», y en Inicio cuando falta alguno (de noviembre a febrero). Guarda con plnPone, igual que «Su plan»: sin aviso al celular.
     Lo facturado va separado en ventas y alquileres. Mientras se escribe la pantalla no se redibuja: cada renglón se actualiza solo. */
  var MTA = { y: 0, f: '', v: {} };
  function mtaAnio() { var L = mtaAnios(); return L.indexOf(MTA.y) >= 0 ? MTA.y : plnAnioDe(); }
  function mtaAnios() { var y = +todayStr().slice(0, 4), d = plnAnioDe(); return d > y ? [y, d] : [y]; }
  function mtaObj(a, y) { return +((a.objetivos || {})[y]) || 0; }
  function mtaL() { return G.asesores.filter(function (a) { return a.activo !== false && !asePausado(a); }).sort(function (a, b) { return aseFull(a).localeCompare(aseFull(b), 'es'); }); }
  function mtaProp(a, y) { return plnPend().filter(function (x) { return x.a.id === a.id && x.y === y; })[0] || null; }
  function mtaFalta(y) { return mtaL().filter(function (a) { return !mtaObj(a, y) && !mtaProp(a, y); }); }
  function mtaAbre() { gF.aseMode = 'met'; gF.aseQ = ''; MTA.y = plnAnioDe(); MTA.f = 'fa'; MTA.v = {}; setView('ase'); gRenderView(); }
  function mtaHizo(y) {
    var M = {}; cReal().forEach(function (c) { if (yearOf(c.fecha) !== y) return; var al = ngAl(c.operacion); cParts(c).forEach(function (p) { var m = M[p.id] = M[p.id] || { v: 0, a: 0, nv: 0, na: 0 }, u = cBruto(c) * (p.parte != null ? +p.parte : 1 / cParts(c).length); if (al) { m.a += u; m.na++; } else { m.v += u; m.nv++; } }); }); return M;
  }
  function mtaPone(a, y, v) {
    if (!gReady.negocio) { toast('Un segundo, todavía se están cargando los datos.'); return false; }
    if (v > 0) return plnPone(a, y, v); var ob = Object.assign({}, a.objetivos || {}); delete ob[y]; gUpd('asesores', a.id, { objetivos: ob }); return true;
  }
  /* volver atrás: el objetivo y la propuesta, como estaban */
  function mtaVuelve(id, y, v0, q0) { var a = gGet('asesores', id); if (!a) return; mtaPone(a, y, v0); var O = Object.assign({}, plnLee(id).o); if (q0) O[y] = q0; else delete O[y]; plnGuarda(id, { o: O }); }
  function mtaFila(a, y, H, cuenta) {
    var n = el('div', { class: 'mta-f', 'data-ase': a.id }), h = H[a.id] || { v: 0, a: 0, nv: 0, na: 0 }, o0 = mtaObj(a, y - 1);
    var i = el('input', { type: 'text', inputmode: 'numeric', placeholder: 'Sin cargar', 'aria-label': 'Objetivo ' + y + ' de ' + aseFull(a) }), st = el('span', { class: 'mta-e', 'aria-live': 'polite' }), ex = el('div', { class: 'mta-x' });
    function act() { return gGet('asesores', a.id) || a; }
    function guarda(v) {
      var c = act(), v0 = mtaObj(c, y), q0 = (plnLee(a.id).o || {})[y]; q0 = q0 ? clone(q0) : null; if (v === v0) { pinta(); return; } if (!mtaPone(c, y, v)) { pinta(); return; }
      MTA.v[a.id] = 1; pinta(); undoToast(v ? aseName(a.id) + ': ' + usd(v) + ' para ' + y + '.' : 'Se quitó el objetivo ' + y + ' de ' + aseName(a.id) + '.', function () { mtaVuelve(a.id, y, v0, q0); pinta(); });
    }
    function pinta() {
      var v = mtaObj(act(), y), q = mtaProp(act(), y); if (document.activeElement !== i || !v) i.value = v ? fmtN(v) : ''; n.classList.toggle('falta', !v);
      st.replaceChildren.apply(st, v ? [icon('check', 16)] : []); st.title = v ? 'Cargado' : '';
      ex.replaceChildren.apply(ex, q ? [el('span', { class: 'sm', text: 'Propone ' + usd(q.v) }), rslBt('Confirmar', function () { MTA.v[a.id] = 1; plnConfirma(a.id, y, true); pinta(); }, true)] : !v && o0 ? [el('button', { type: 'button', class: 'linkbtn', text: 'Igual que en ' + (y - 1), onclick: function () { guarda(o0); } })] : []);
      cuenta();
    }
    i.addEventListener('focus', function () { i.select(); });
    i.addEventListener('input', function () { var v = +i.value.replace(/\D/g, '') || 0; i.value = v ? fmtN(v) : ''; });
    i.addEventListener('change', function () { guarda(+i.value.replace(/\D/g, '') || 0); });
    i.addEventListener('keydown', function (e) { if (e.key !== 'Enter') return; e.preventDefault(); var L = Array.prototype.slice.call(document.querySelectorAll('.mta-f input')), s = L[L.indexOf(i) + 1]; if (s) s.focus(); else i.blur(); });
    n.append(el('button', { type: 'button', class: 'sga-q', onclick: function () { openAse(a.id, 'reu'); } }, aseAv(a.id), el('span', {}, el('b', { text: aseFull(a) }), a.ingreso && yearOf(a.ingreso) >= y - 1 ? el('span', { class: 'sm', text: 'Entró el ' + dmy(a.ingreso) }) : null)),
      el('div', { class: 'mta-d' }, el('span', { class: 'sm', text: 'Objetivo ' + (y - 1) }), el('b', { text: o0 ? usdC(o0) : 'No tuvo' })),
      el('div', { class: 'mta-d' }, el('span', { class: 'sm', text: 'Ventas ' + (y - 1) }), el('b', { text: h.nv ? usdC(h.v) : '–' }), h.nv ? el('span', { class: 'sm', text: segN(h.nv, 'cierre', 'cierres') }) : null),
      el('div', { class: 'mta-d' }, el('span', { class: 'sm', text: 'Alquileres ' + (y - 1) }), el('b', { text: h.na ? usdC(h.a) : '–' }), h.na ? el('span', { class: 'sm', text: segN(h.na, 'cierre', 'cierres') }) : null),
      el('div', { class: 'mta-c' }, el('label', { class: 'mta-i' }, el('span', { class: 'sm', text: 'U$S' }), i, st), ex)); pinta(); return n;
  }
  renderAse = (function (o) { return function (box) {
    if (window.ASE_MODE || !canGestion() || !gReady.asesores || !G.asesores.length) return o.apply(this, arguments);
    var on = gF.aseMode === 'met', ac = document.activeElement, r, f0 = gF.aseF, s0 = gF.aseQ; if (on && ac && ac.closest && ac.closest('.mta-t') && ac.tagName === 'INPUT' && box.contains(ac)) return;
    if (on) { gF.aseMode = 'tabla'; gF.aseF = 'activos'; gF.aseQ = '\u0001'; }
    try { r = o.apply(this, arguments); } finally { if (on) { gF.aseMode = 'met'; gF.aseF = f0; gF.aseQ = s0; } }
    try {
      var tl = hijo(box, '.onb-tools'), vw = tl && tl.querySelector('.views.mini'); if (!vw) return r;
      vw.append(el('button', { type: 'button', class: 'vbtn', 'aria-pressed': String(on), text: 'Objetivos', onclick: function () { gF.aseMode = 'met'; MTA.f = ''; MTA.v = {}; gKeepF(); gRenderView(); } })); if (!on) return r;
      vw.querySelectorAll('.vbtn').forEach(function (b, i, B) { b.setAttribute('aria-pressed', String(i === B.length - 1)); });
      var y = mtaAnio(), T = mtaL(), q = norm(gF.aseQ || ''), P = {}; plnPend().forEach(function (x) { if (x.y === y) P[x.a.id] = 1; });
      var F = [['', 'Todos', function () { return true; }], ['fa', 'Faltan', function (a) { return !mtaObj(a, y); }], ['pr', 'Proponen', function (a) { return !!P[a.id]; }]].map(function (f) { return f.concat([T.filter(f[2]).length]); }).filter(function (f) { return f[0] !== 'pr' || f[3] || MTA.f === 'pr'; });
      var fi = F.filter(function (f) { return f[0] === MTA.f; })[0] || F[0], L = T.filter(function (a) { return (fi[2](a) || MTA.v[a.id]) && (!q || norm([aseFull(a), a.nombre, a.apodo].join(' ')).indexOf(q) >= 0); });
      var kp = hijo(box, '.kpis'); if (kp) kp.remove();
      tl.querySelector('.onb-chips').replaceChildren.apply(tl.querySelector('.onb-chips'), F.map(function (x) { var s = x === fi; return el('button', { type: 'button', class: 'chip' + (s ? ' on' : ''), 'aria-pressed': String(s), onclick: function () { MTA.f = x[0]; MTA.v = {}; gRenderView(); } }, x[1], el('span', { class: 'n', text: String(x[3]) })); }));
      var bu = tl.querySelector('input[type=search]'); if (bu) bu.value = gF.aseQ || ''; tl.querySelectorAll('select').forEach(function (s) { s.remove(); }); var hs = box.querySelector(':scope > .g-head select'); if (hs) hs.remove();
      var pa = G.asesores.filter(function (a) { return a.activo !== false && asePausado(a); }).length, ps = box.querySelector(':scope > .g-head .g-title .sm'); if (ps) ps.textContent = segN(T.length, 'asesor', 'asesores') + (pa ? ' · ' + pa + ' en pausa' : '');
      while (tl.nextSibling) tl.nextSibling.remove();
      var A = mtaAnios(), re = el('p', { class: 'sm mta-r', 'aria-live': 'polite' }), H = mtaHizo(y - 1);
      var cuenta = function () { var C = mtaL().filter(function (a) { return mtaObj(a, y); }), s = C.reduce(function (t, a) { return t + mtaObj(a, y); }, 0); re.replaceChildren(el('b', { text: C.length + ' de ' + T.length }), ' cargados' + (s ? ' · suman ' + usd(s) : '')); };
      cuenta(); box.append(el('section', { class: 'g-card ofi-r mta-t' }, el('div', { class: 'ofi-h' }, el('div', { class: 'mta-h' }, el('h3', { class: 'dia-h3', text: 'Objetivos ' + y }), el('p', { class: 'sm', text: 'Lo que factura cada uno en el año, en dólares. Se guarda solo y lo ve en su portal.' })), A.length > 1 ? el('div', { class: 'views mini', role: 'group', 'aria-label': 'Año' }, A.map(function (z) { return el('button', { type: 'button', class: 'vbtn', 'aria-pressed': String(z === y), text: String(z), onclick: function () { MTA.y = z; MTA.v = {}; gRenderView(); } }); })) : null, re),
        L.length ? L.map(function (a) { return mtaFila(a, y, H, cuenta); }) : el('div', { class: 'dia-vac' }, icon('check', 18), el('span', { class: 'sm', text: q ? 'No hay asesores con ese nombre.' : 'Están todos cargados.' }))));
    } catch (e) { console.error(e); }
    return r;
  }; })(renderAse);
  ofiItems = (function (o) { return function () {
    var L = o.apply(this, arguments); if (window.ASE_MODE) return L;
    try {
      var y = plnAnioDe(), m = +todayStr().slice(5, 7), F = canGestion() && gReady.negocio && (m >= 11 || m <= 2) ? mtaFalta(y) : [];
      if (F.length) L.push({ q: 'metas', n: 1, t: F.length + (F.length === 1 ? ' asesor sin objetivo ' : ' asesores sin objetivo ') + y, s: F.slice(0, 4).map(function (a) { return aseName(a.id); }).join(', ') + (F.length > 4 ? ' y ' + (F.length - 4) + ' más' : ''), btn: 'Cargarlos', fn: mtaAbre });
      L = rslPone(L); L.sort(function (a, b) { return b.n - a.n; });
    } catch (e) { console.error(e); } return L;
  }; })(ofiItems);
