  /* ===================== Reservar y dar de baja desde la plataforma =====================
     Tokko tiene un estado «Reservada», pero la oficina no lo usa: pide demasiados datos. Una reservada se guarda allá como «No disponible» (sale de los
     portales) y acá se lee como reservada. Hay dos caminos:
     · el asesor toca «Reservar» en su captación: es un cambio más (cargas, con estM.m = 'reserva'); la oficina recibe el aviso y carga los datos en Reservas;
     · la oficina carga una reserva sobre una captación nuestra, y el cambio para Tokko se hace solo.
     Cada paso (reservada, dada de baja, publicada de nuevo) queda en captaciones/{id}.hist: lo escribe la tarea automática cuando Tokko ya lo tomó (edMovF). */
  function rsvIx() {   /* los cambios de cada propiedad, por número de Tokko */
    var k = rsvIx.k; if (k && k.a === G.cargas && k.n === G.cargas.length) return k.m; var m = {}; G.cargas.forEach(function (c) { if (c.ed && !c.virt) (m[c.ed] = m[c.ed] || []).push(c); }); rsvIx.k = { a: G.cargas, n: G.cargas.length, m: m }; return m;
  }
  function rsvCam(tid) { return (rsvIx()[tid] || []).filter(function (c) { return (c.estado === 'aprobada' || c.estado === 'tokko') && edMov(c); }); }
  /* todo lo que pasó con la propiedad, en orden: lo guardado y lo que todavía está en camino */
  function rsvMovs(p) {
    var S = {}, L = []; rsvCam(p.tid).forEach(function (c) { var m = edMov(c); m.car = c; m.ya = c.estado === 'tokko'; S[c.id] = 1; L.push(m); });
    (p.hist || []).forEach(function (m) { if (!m.c || !S[m.c]) L.push(Object.assign({ ya: true }, m)); }); return L.sort(function (a, b) { return String(a.t) < String(b.t) ? -1 : 1; });
  }
  function rsvUlt(p) { return rsvMovs(p).slice(-1)[0] || null; }
  function rsvEnCam(p) { return rsvCam(p.tid).filter(function (c) { return c.estado === 'aprobada'; }).slice(-1)[0] || null; }
  /* la reserva vigente cargada por la oficina. En el portal también cuenta la que la oficina avisa (rv), aunque no sea del asesor */
  function rsvVig(p) { return G.reservas.filter(function (r) { return r.tokko && +r.tokko.id === +p.tid && rActive(r); })[0] || null; }
  function rsvHay(p) { return !!(rsvVig(p) || (window.ASE_MODE && p.rv)); }
  function rsvDespues(p, t) { return (window.ASE_MODE && String(p.rx || '') >= t) || G.reservas.some(function (r) { return r.tokko && +r.tokko.id === +p.tid && String(r.creado || r.fecha || '') >= t; }); }
  /* la marcó el asesor y la oficina todavía no cargó los datos. Si alguien la volvió a publicar a mano en Tokko, deja de contar */
  function rsvPend(p) {
    var u = rsvUlt(p); if (!u || u.k !== 'res' || u.rs || rsvHay(p) || rsvDespues(p, u.t)) return null;
    return p.estado !== 'baja' && u.ya && Date.now() - new Date((u.car && u.car.tkT) || u.t) > 72e5 ? null : u;
  }
  function rsvEsta(p) { return rsvHay(p) || !!rsvPend(p); }
  capResultado = (function (o) { return function (p) {
    var v = o.apply(this, arguments); if (v === 'vendida' || v === 'alquilada') return v; if (rsvEsta(p)) return 'reservada';
    if (v === 'reservada') return p.estado === 'baja' ? '' : 'activa'; return p.estado !== 'baja' && /^(retirada|vencida|otra)$/.test(v) ? 'activa' : v;   /* si se volvió a publicar, el motivo viejo no cuenta */
  }; })(capResultado);
  /* lo que no salió bien hacia Tokko */
  function rsvMal(c) { return !!(c && c.estado === 'aprobada' && edMov(c) && (c.choque || c.rbNo || c.rbE || (c.tkMal || []).length)); }
  function rsvPorque(c) { return c.choque ? 'Alguien le cambió el estado en Tokko mientras tanto.' : c.rbE || 'Tokko no guardó el cambio.'; }
  function rsvReintenta(c) { if (c.choque || !robVa(c)) { carAbrir(c.id, 'env'); return; } robPide(c); }

  /* ----- sacarla de los portales por una reserva ----- */
  async function rsvSaca(p, o) {
    o = o || {}; var M = !!window.ASE_MODE, ah = new Date().toISOString(), ya = rsvEnCam(p), m = ya && edMov(ya);
    if (ya && edPasando(ya)) throw new Error('Se está pasando otro cambio de esta propiedad a Tokko. Probá de nuevo en un minuto.');
    if (ya && m.k === 'res') { if (o.rs) await carSet(ya, { rsvId: o.rs }); return 'si'; }
    if (ya && M) throw new Error('Ya hay un cambio de estado en camino a Tokko. Probá de nuevo en un minuto.');
    if (ya && m.k === 'baja') { await carSet(ya, { estM: { m: 'reserva', r: 'retired', x: o.x || '' }, rsvId: o.rs || '', res: 'Reservada' }); return 'si'; }
    if (ya) { gDel('cargas', ya.id); if (p.estado === 'baja') return 'fuera'; }
    var c = await edNuevo(p.tid, p), be = +(c.b || {}).est, f = { est: be === 3 || be === 4 ? be : 4, estM: { m: 'reserva', r: 'retired', x: o.x || '' }, rsv: o.rsv || null, rsvId: o.rs || '', estado: 'aprobada', aprT: ah, aprPor: M ? meNameSafe() : meName(), sinOk: M ? 1 : 0, tkMal: [], choque: null, res: 'Reservada' };
    if (M) f.envT = ah; var r = await edPone(c, f);
    if (r === 'no' && M) { Object.assign(f, { estado: 'revision', sinOk: 0, aprT: '', aprPor: '' }); r = await edPone(c, f); if (r === 'si') r = 'ofi'; }
    if (r === 'no') throw new Error('No se pudo guardar. Probá de nuevo en un momento.');
    if (!M) rsvVa(c.id); return r;
  }
  function rsvVa(id) { var c = gGet('cargas', id); if (!c) return; try { tkEmpuja(); } catch (e) {} if (robVa(c)) robPide(c, true); }
  /* la oficina la vuelve a publicar: no necesita aprobarse a sí misma */
  async function rsvPublica(p, com) {
    var ya = rsvEnCam(p); if (ya && edPasando(ya)) throw new Error('Se está pasando otro cambio de esta propiedad a Tokko. Probá de nuevo en un minuto.');
    if (ya && edMov(ya).k === 'pub') return 'si'; if (ya) { gDel('cargas', ya.id); if (p.estado !== 'baja') return 'nunca'; }
    G.cargas.filter(function (c) { return +c.ed === +p.tid && c.estado === 'revision' && edPideOk(c); }).forEach(function (c) { gDel('cargas', c.id); });   /* el asesor lo había pedido: queda resuelto con esto */
    var c = await edNuevo(p.tid, p); if (+(c.b || {}).est === 2) { edSuelta(c.id); return 'ya'; }
    var r = await edPone(c, { est: 2, estM: null, com: com || '', estado: 'aprobada', aprT: new Date().toISOString(), aprPor: meName(), sinOk: 0, tkMal: [], choque: null, res: 'Volver a publicar' });
    if (r === 'no') throw new Error('No se pudo guardar. Probá de nuevo en un momento.'); rsvVa(c.id); return r;
  }
  async function rsvPublicaUI(p, com) {
    var fin = tasBusy('Guardando…'), r; try { r = await rsvPublica(p, com); } catch (e) { fin(); toast(e.message || 'No se pudo.', { kind: 'error' }); return; } fin();
    toast(r === 'ya' ? 'Ya está publicada en Tokko.' : r === 'nunca' ? 'Listo: no llegó a salir de los portales.' : 'Vuelve a los portales' + (robTodo() ? ' en un minuto.' : ' cuando se pase a Tokko.')); rsvPinta();
  }
  function rsvPinta() { try { if (gOpen && !$('#gp').hidden) gFill(); if (!window.ASE_MODE) gRenderView(); } catch (e) { console.error(e); } }
  /* la misma propiedad puede tener más de un aviso en Tokko */
  function rsvOtros(p) { var d = capDupMap()[p.id]; return d ? d.all.filter(function (id) { return id !== p.id; }).map(function (id) { return capSrc().filter(function (q) { return q.id === id; })[0]; }).filter(function (q) { return q && q.estado !== 'baja' && +q.tid; }) : []; }

  /* ----- el asesor: un botón y, si quiere, dos datos ----- */
  async function rsvForm(p) {
    if (rsvEsta(p)) { toast('Ya figura como reservada.'); return; } if (!edPuede(p)) return;
    var op = edOpsDe(p), dos = op.v.on && op.a.on, al = op.a.on && !op.v.on, D = rsvOtros(p), k = al ? 'a' : 'v';
    var mon = el('select', { 'aria-label': 'Moneda' }, ['U$S', '$'].map(function (x) { return el('option', { value: x, text: x }); })), pr = el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off' }), ta = el('textarea', { rows: 2, placeholder: 'Ej.: firma el boleto a fin de mes' }), dup = el('input', { type: 'checkbox', checked: true });
    var com = cSel([['', 'Elegí…'], ['yo', 'Yo'], ['ofi', 'Otro asesor de la oficina'], ['otra', 'Otra inmobiliaria']], '', false, function () {}), so = cSel([['v', 'Una venta'], ['a', 'Un alquiler']], k, false, function (v) { mon.value = (op[v] || {}).m || 'U$S'; }); mon.value = (op[k] || {}).m || 'U$S';
    var ok = await showModal('Reservar ' + (dirCorta(p.dir || p.titulo) || 'la propiedad'), el('div', { class: 'ed-baja' }, el('p', { class: 'sm', text: 'Sale de los portales y de la web, y le avisamos a la oficina para que cargue la reserva. Si después se cae, se puede volver a publicar.' }),
      dos ? fld('Es por', so) : null, el('div', { class: 'grid' }, fld('Precio de la reserva (opcional)', el('span', { class: 'g-money-in' }, mon, fmtMiles(pr))), fld(al ? 'Quién trajo al inquilino (opcional)' : 'Quién trajo al comprador (opcional)', com)), fld('Algo que la oficina tenga que saber (opcional)', ta),
      D.length ? el('label', { class: 'check' }, dup, el('span', { text: D.length === 1 ? 'Sacar también el otro aviso de esta propiedad' : 'Sacar también los otros ' + D.length + ' avisos de esta propiedad' })) : null),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Reservar', onclick: function () { closeModal(true); } })]);
    if (!ok) return; var fin = tasBusy('Guardando…'), v = numIn(pr.value), r = '', L = [p].concat(D.length && dup.checked ? D : []);
    try { for (var i = 0; i < L.length; i++) r = await rsvSaca(L[i], { x: i ? '' : ta.value.trim(), rsv: { p: v || null, m: mon.value, op: dos ? so.value : k, c: com.value, de: i ? p.tid : null } }); fin(); toast(r === 'ofi' ? 'Quedó en la oficina para que lo apruebe. Te avisamos acá.' : 'Listo. Sale de los portales y la oficina ya tiene el aviso.'); rsvPinta(); }
    catch (e) { fin(); toast(e.message || 'No se pudo guardar.', { kind: 'error' }); }
  }
  /* el aviso a la oficina de una reserva o una baja: el texto lo arma la tarea automática (rsvAvisa_, en Avisos.gs) */
  edPone = (function (o) { return function (c, f) { return o.apply(this, arguments).then(function (r) { if (r === 'si' && window.ASE_MODE && f.estado === 'aprobada') { var m = edMov(gGet('cargas', c.id) || Object.assign({}, c, f)); if (m && (m.k === 'res' || m.k === 'baja')) colaPon({ k: 'rsv', id: c.id }); } return r; }); }; })(edPone);

  /* ----- la oficina: al guardar una reserva sobre una captación nuestra ----- */
  var RSV_V = {};
  async function rsvDeRes(r) {
    var p = r && r.tokko && capPorTid(r.tokko.id); if (!p || window.ASE_MODE || !rActive(r) || RSV_V[p.tid]) return ''; var u = rsvUlt(p), D = rsvOtros(p), que = '';
    RSV_V[p.tid] = 1;
    try {
      if (u && u.k === 'res' && (p.estado === 'baja' || !u.ya)) { if (u.car && !u.rs) await carSet(u.car, { rsvId: r.id }); que = u.ya ? 'fuera' : 'si'; } else if (p.estado === 'baja' && !(u && u.k === 'pub' && !u.ya)) que = 'fuera'; else que = await rsvSaca(p, { rs: r.id });
      if (que !== 'fuera') toast(edPasoTx(p)); if (D.length) await rsvLibreModal(); if (D.length && (await confirmBox('Esta propiedad tiene otro aviso publicado', (D.length === 1 ? 'El N.º ' + D[0].tid + ' sigue' : D.length + ' avisos más siguen') + ' en los portales. ¿' + (D.length === 1 ? 'Lo sacamos' : 'Los sacamos') + ' también?', 'Sacar también', false))) for (var i = 0; i < D.length; i++) await rsvSaca(D[i], { rs: r.id });
    } catch (e) { toast('La reserva quedó guardada, pero la captación sigue publicada: ' + (e.message || 'no se pudo pasar a Tokko.'), { kind: 'error' }); } finally { delete RSV_V[p.tid]; }
    rsvPinta(); return que;
  }
  /* si se está mandando el comprobante, se espera a que se cierre esa ventana */
  async function rsvLibreModal() { for (var i = 0; i < 600 && document.querySelector('#modal[open]'); i++) await new Promise(function (ok) { setTimeout(ok, 500); }); }
  function edPasoTx(p) { return 'La captación pasó a reservada. ' + (robTodo() ? 'Sale de los portales en un minuto.' : 'Falta pasarla a Tokko: está en «Cargar y cambiar».'); }
  /* se cayó, la rechazaron o se borró: no se publica sola, porque el dueño puede no querer */
  async function rsvLibre(r, borrada) {
    var p = r && r.tokko && capPorTid(r.tokko.id); if (!p || window.ASE_MODE) return; var u = rsvUlt(p);
    if (rsvVig(p)) { toast('Sigue reservada: hay otra reserva vigente sobre esta captación.'); return; } if (p.estado !== 'baja' && !(u && u.k === 'res' && !u.ya)) return; if (p.estado === 'baja' && /^(vendida|alquilada|otro|retirada|vencida)$/.test(p.resultado || '')) return;
    if (await confirmBox('¿Vuelve a los portales?', dirCorta(p.dir || p.titulo) + ' está fuera de los portales por esta reserva' + (borrada ? ', que se borró' : '') + '. Si el dueño sigue con la operación, publicala de nuevo. Si no, dejala así: la podés publicar después desde Captaciones → Reservadas.', 'Volver a publicar', false)) await rsvPublicaUI(p, borrada ? 'Se borró la reserva' : r.estado === 'rechazada' ? 'No aceptaron la reserva' : 'Se cayó la reserva');
  }
  /* una reserva cargada sin elegir la captación: si hay una sola publicada con esa dirección, se ofrece vincularla */
  function rsvMatch(d) {
    var k = fotoK(d.propiedad), L = rLados(d); if (!k || d.tokko || !L.v.nos) return null; function uni(t) { var x = edDirDe(dirLimpia(t)); return norm(x.piso + '|' + x.depto); }
    var S = capUnicas(capAct()).filter(function (p) { return +p.tid && fotoK(dirLimpia(p.dir)) === k && !rsvHay(p) && (!L.v.ase || !capAse(p) || capAse(p) === L.v.ase); }), X = S.filter(function (p) { return uni(p.dir) === uni(d.propiedad); }); return X.length === 1 ? X[0] : S.length === 1 && !X.length ? S[0] : null;
  }
  saveNewRes = (function (o) { return async function () {
    var d = gOpen && gOpen.t === 'res' && !gOpen.id ? gOpen.draft : null; if (!d || window.ASE_MODE) return o.apply(this, arguments);
    var p = d.tokko && capPorTid(d.tokko.id), v = p && rsvVig(p), g = gOpen;
    if (v && !(await confirmBox('Ya hay una reserva vigente', dirCorta(p.dir || p.titulo) + ' tiene una reserva ' + (v.estado === 'aceptada' ? 'aceptada' : 'pendiente') + ' del ' + dmy(v.fecha) + ' (' + aseNames(v.asesorIds) + '). ¿Cargás otra igual?', 'Cargar otra', false))) return;
    if (!p && str(d.propiedad) && (d.asesorIds || []).length && d.fechaFirma) { var q = rsvMatch(d); if (q && await confirmBox('¿Es esta captación?', dirCorta(q.dir || q.titulo) + (q.loc ? ', ' + q.loc : '') + ' (' + (capAse(q) ? aseName(capAse(q)) : 'sin asesor') + ', ' + capPrecioTxt(q) + '). Si es la misma, queda vinculada, pasa a reservada y sale de los portales.', 'Sí, es esa', false)) d.tokko = capLink(q, capAse(q)); }
    if (gOpen !== g) return; o.apply(this, arguments); var r = gOpen && gOpen.t === 'res' && gOpen.id ? gGet('reservas', gOpen.id) : null; if (r) await rsvTras(r);
  }; })(saveNewRes);
  async function rsvTras(r) { await new Promise(function (ok) { setTimeout(ok, 90); }); return rsvDeRes(gGet('reservas', r.id) || r); }
  gUpd = (function (o) { return function (n, id, f) {
    var mira = n === 'reservas' && !window.ASE_MODE && f && (f.tokko || 'estado' in f), v = mira && gGet(n, id), a = v && { e: v.estado, t: v.tokko && v.tokko.id }, r = o.apply(this, arguments);
    if (a) { var x = gGet(n, id); if (x && x.tokko && rActive(x) && (+a.t !== +x.tokko.id || !rActive({ estado: a.e })) && a.e !== 'cerrada') setTimeout(function () { rsvDeRes(gGet(n, id)); }, 0); } return r;
  }; })(gUpd);
  resEstado = (function (o) { return async function (r, to) { var a = r && r.estado, x = await o.apply(this, arguments), n = r && gGet('reservas', r.id); if (n && n.estado !== a && (n.estado === 'caida' || n.estado === 'rechazada')) await rsvLibre(n); return x; }; })(resEstado);
  delRec = (function (o) { return async function (n, rec) { var x = await o.apply(this, arguments); if (n === 'reservas' && rec && rActive(rec) && !gGet(n, rec.id)) await rsvLibre(rec, true); return x; }; })(delRec);
  /* completar la que avisó el asesor, o empezar una desde la captación */
  function rsvCarga(p) {
    var u = rsvPend(p), x = (u && u.d) || {}, aid = capAse(p) || ''; closePanels(); setView('res'); openRes(null); var d = gOpen.draft, L = { v: { nos: true, ase: aid, pct: +gConf.pctVend, inmob: '' }, c: x.c === 'yo' ? { nos: true, ase: aid, pct: +gConf.pctComp, inmob: '', pctOtra: null } : x.c === 'otra' ? { nos: false, ase: '', pct: +gConf.pctComp, inmob: '', pctOtra: null } : { nos: true, ase: '', pct: +gConf.pctComp, inmob: '', pctOtra: null } };
    Object.assign(d, capFill(d, p, aid), { lados: L, asesorIds: rAseIds(L), punta: puntaDe(L), capAse: aid }); if (x.op) d.operacion = x.op === 'a' ? 'alquiler' : 'venta';
    if (x.op === 'a' && !x.p) { var al = edOpsDe(p).a; d.precio = al.p; d.precioMon = al.m; } if (d.operacion === 'alquiler') { d.alqMes = x.p || d.precio || d.alqMes; d.precio = null; } else if (x.p) d.precio = x.p; if (x.p) d.precioMon = x.m || d.precioMon; if (u) { d.fecha = dayStr(new Date(u.t)); if (u.x) d.notas = u.x; } gFill();
  }

  /* ----- cómo está en Tokko, arriba de la reserva ----- */
  function rsvLinea(r, nueva) {
    var p = r.tokko && capPorTid(r.tokko.id); if (!p) return null; if (nueva) return p.estado === 'baja' ? null : ['', 'Al guardarla, la captación pasa a reservada y sale de los portales.'];
    var c = rsvEnCam(p), m = c && edMov(c), act = rActive(r), re = c && rsvMal(c); if (r.estado === 'cerrada') return null;
    if (re) return ['warn', (m.k === 'pub' ? 'No se pudo volver a publicar: ' : 'Sigue en los portales: ') + rsvPorque(c), 'Probar de nuevo', function () { rsvReintenta(c); }];
    if (c && m.k === 'pub') return ['', 'Está volviendo a los portales.']; if (c) return ['', robVa(c) ? 'Está saliendo de los portales: pasa a Tokko en un minuto.' : 'Falta pasarla a Tokko para que salga de los portales.', robVa(c) ? '' : 'Ver', function () { carAbrir(c.id, 'env'); }];
    if (act && p.estado !== 'baja') return ['warn', 'La captación sigue publicada en los portales.', 'Sacarla', function () { rsvDeRes(r); }];
    if (act) return ['', 'La captación está fuera de los portales.']; if (rsvVig(p) || p.estado !== 'baja' || (p.resultado && p.resultado !== 'reservada')) return null; return ['', 'La captación sigue fuera de los portales.', 'Volver a publicar', function () { rsvPublicaUI(p, 'Se cayó la reserva'); }];
  }
  fillRes = (function (o) { return function () {
    var x = o.apply(this, arguments); try { if (window.ASE_MODE) return x; var id = gOpen && gOpen.id, r = id ? gGet('reservas', id) : gOpen && gOpen.draft, l = r && rsvLinea(r, !id); if (l) $('#gpBody').prepend(el('div', { class: 'banner-lite rsv-l ' + l[0] }, el('span', { text: l[1] }), l[2] ? el('button', { type: 'button', class: 'btn sm-btn', text: l[2], onclick: l[3] }) : null)); } catch (e) { console.error(e); } return x;
  }; })(fillRes);

  /* ----- el histórico de la propiedad ----- */
  function rsvHist(p) {
    var L = [], M = window.ASE_MODE; if (p.alta) L.push([String(p.alta).slice(0, 10), capAntes(p) ? 'Cargada en Tokko' : 'Publicada por primera vez', '']);
    rsvMovs(p).forEach(function (m) { var rs = m.rs; L.push([m.t, (m.k === 'res' ? 'Reservada' : m.k === 'baja' ? 'Dada de baja' + (m.m ? ': ' + (CAP_RES[m.m] || 'otro motivo').toLowerCase() : '') : 'Publicada de nuevo') + (m.ya ? '' : ' (en camino a Tokko)'), [m.x, m.por ? (rs && !m.d ? 'cargó la reserva ' : '') + m.por : ''].filter(Boolean).join(' · ')]); });
    G.reservas.filter(function (r) { return r.tokko && +r.tokko.id === +p.tid; }).forEach(function (r) { if (!rsvMovs(p).some(function (m) { return m.k === 'res' && (m.rs === r.id || String(m.t).slice(0, 10) === String(r.fecha).slice(0, 10)); })) L.push([r.fecha || '', 'Reservada', M ? '' : aseNames(r.asesorIds)]); if (!rActive(r)) L.push([r.estadoEl || r.cerradaEl || r.fechaFirma || r.fecha || '', r.estado === 'cerrada' ? 'Se cerró la operación' : r.estado === 'caida' ? 'Se cayó la reserva' : 'No aceptaron la reserva', r.motivoBaja || '']); });
    if (p.estado === 'baja' && p.baja && !L.some(function (x) { return /^(Reservada|Dada de baja)/.test(x[1]) && Math.abs(haceD(x[0]) - haceD(p.baja)) <= 1; })) L.push([p.baja, capAprox(p) ? 'Salió de los portales (fecha aproximada)' : 'Salió de los portales', CAP_RES[p.resultado] || '']);
    function f(t) { t = String(t); return t.length > 10 ? isoLoc(new Date(t)) + t.slice(16) : t + 'T00'; } return L.filter(function (x) { return x[0]; }).sort(function (a, b) { return f(a[0]) < f(b[0]) ? -1 : 1; });
  }
  function rsvHistEl(p, ab) { var L = rsvHist(p); if (L.length < 2 && !rsvMovs(p).length) return null; return el('details', { class: 'pv-i rsv-h', open: ab || null }, el('summary', {}, el('b', { text: 'Movimientos (' + L.length + ')' })), el('ol', { class: 'timeline' }, L.slice().reverse().map(function (x) { return el('li', { class: 'estado' }, el('time', { text: dmy(x[0]) }), el('span'), el('span', { class: 'txt' }, x[1], x[2] ? el('span', { class: 'sm', text: ' · ' + x[2] }) : null)); }))); }
  propVer = (function (o) { return function (p) {
    var r = o.apply(this, arguments); try {
      var b = $('#modalBody .pv') || $('#modalBody'), h = rsvHistEl(p, p.estado === 'baja'); if (h) b.append(h); if (!canGestion() || window.ASE_MODE) return r; var B = [];
      function bt(t, fn, cls) { return el('button', { type: 'button', class: 'btn sm-btn' + (cls || ''), text: t, onclick: function () { closeModal(null); setTimeout(fn, 0); } }); }
      var vg = rsvVig(p), pe = rsvPend(p); if (vg) B.push(bt('Ver la reserva', function () { setView('res'); openRes(vg.id); }, ' primary')); else if (pe || p.estado !== 'baja') B.push(bt(pe ? 'Cargar los datos de la reserva' : 'Cargar una reserva', function () { rsvCarga(p); }, pe ? ' primary' : ''));
      if (+p.tid) { if (p.estado === 'baja' && !vg && !capExito(capResultado(p))) B.push(bt('Volver a publicar', function () { rsvPublicaUI(p, ''); })); else if (p.estado !== 'baja' && !vg && !pe && !rsvEnCam(p)) B.push(bt('Dar de baja', function () { edBaja(p); }, ' ghost')); }
      if (B.length) b.append(el('div', { class: 'row-wrap rsv-b' }, B));
    } catch (e) { console.error(e); } return r;
  }; })(propVer);

  /* ----- en cada captación ----- */
  capRow = (function (o) { return function (p) {
    var n = o.apply(this, arguments); try {
      if (!n || !n.querySelector) return n; var M = window.ASE_MODE, mn = n.querySelector('.g-cap-main'), baja = p.estado === 'baja'; if (!mn) return n; var u = rsvPend(p), vg = rsvHay(p);
      if (M) {
        if (u || vg) mn.append(el('span', { class: 'sm rsv-e', text: vg ? 'La oficina ya cargó la reserva.' : u.ya ? 'La oficina tiene el aviso y va a cargar los datos.' : 'Está saliendo de los portales.' })); n.querySelectorAll('button').forEach(function (b) { if ((u || vg) && /^(Reservar|Dar de baja)$/.test(b.textContent)) b.remove(); });
        if (u && u.ya && baja && edPuede(p) && !G.cargas.some(function (c) { return +c.ed === +p.tid && c.estado === 'revision'; })) mn.append(el('button', { type: 'button', class: 'linkbtn rsv-c', text: 'Se cayó la reserva', onclick: function (ev) { ev.stopPropagation(); edVuelve(p, null, 'Se cayó la reserva'); } }));
      } else if (baja && canGestion() && !vg && capRes(p) && !p.resultado && !capExito(capResultado(p)) && !u) mn.append(el('span', { class: 'row-wrap' }, capResSel(p)));
      if (baja) { var h = rsvHistEl(p); if (h) mn.append(h); }
    } catch (e) { console.error(e); } return n;
  }; })(capRow);
  /* mientras la oficina no vuelve a publicar el perfil, el asesor ya ve lo que hizo él */
  function rsvPortal(P) {
    if (!P || !P.cap || !G.cargas.length) return; P.cap.forEach(function (p) { var c = rsvCam(p.tid).filter(function (x) { return x.estado === 'tokko' && String(x.tkT) > String(P.t || ''); }).sort(function (a, b) { return a.tkT < b.tkT ? 1 : -1; })[0], m = c && edMov(c); if (!m) return; Object.assign(p, edMovF(p, c)); if (m.k === 'pub') { p.estado = 'activa'; p.baja = ''; } else if (p.estado !== 'baja') { p.estado = 'baja'; p.baja = dayStr(new Date(c.tkT)); } });
  }
  aseCapList = (function (o) { return function () { try { var M = window.ASE_MODE; if (M && !M.preview) rsvPortal(M.portal); } catch (e) { console.error(e); } return o.apply(this, arguments); }; })(aseCapList);
  buildPortal = (function (o) { return function (a) { var P = o.apply(this, arguments); try { (P.cap || []).forEach(function (p) { if (rsvVig(p)) p.rv = 1; else delete p.rv; var t = G.reservas.filter(function (r) { return r.tokko && +r.tokko.id === +p.tid; }).map(function (r) { return String(r.creado || r.fecha || ''); }).sort().slice(-1)[0]; if (t) p.rx = t; else delete p.rx; }); } catch (e) { console.error('Reservadas', e); } return P; }; })(buildPortal);
  /* primero las publicadas, después las reservadas, y al final el historial */
  aseCapTab = (function (o) { return function (a) {
    var r = o.apply(this, arguments); try {
      var pane = $('#gpBody .g-pane'), S = pane && Array.prototype.slice.call(pane.querySelectorAll(':scope > .g-sec')), H = S && S.filter(function (s) { var h = s.querySelector('.g-sec-h'); return h && /^Historial \(/.test(h.textContent); })[0], L = aseCapList(a).filter(function (p) { return p.estado === 'baja' && rsvEsta(p); }); if (!L.length || !H) return r;
      var no = aseCapList(a).filter(function (p) { return p.estado === 'baja' && !rsvEsta(p); }); H.before(el('section', { class: 'g-sec rsv-s' }, el('h3', { class: 'g-sec-h', text: 'Reservadas (' + L.length + ')' }), el('div', { class: 'g-cap-list mini' }, L.map(capRow))));
      if (!no.length) H.remove(); else H.replaceChildren(el('h3', { class: 'g-sec-h', text: 'Historial (' + no.length + ')' }), el('div', { class: 'g-cap-list mini' }, no.sort(function (x, y) { return String(x.baja) < String(y.baja) ? 1 : -1; }).map(capRow)));
    } catch (e) { console.error(e); } return r;
  }; })(aseCapTab);

  /* ----- Captaciones → Reservadas ----- */
  function rsvLista() {
    var A = capUnicas(G.captaciones).filter(function (p) { return +p.tid; }), pend = A.filter(rsvPend), vig = A.filter(rsvVig), cae = A.filter(function (p) { if (p.estado !== 'baja' || rsvEsta(p) || p.resultado) return false; var r = capRes(p); return !!r && (r.estado === 'caida' || r.estado === 'rechazada') && !rsvEnCam(p) && haceD(r.estadoEl || r.fecha) <= 60; });
    return { pend: pend, vig: vig, pub: vig.filter(function (p) { return p.estado !== 'baja' && !rsvEnCam(p) && !((rsvUlt(p) || {}).k === 'res' && Date.now() - new Date(rsvUlt(p).t) < 72e5); }), cae: cae };
  }
  function rsvFila(p, btn) {
    var r = rsvVig(p), u = rsvPend(p), c = rsvEnCam(p), mal = rsvMal(c), aid = capAse(p), dt = [aid ? aseName(aid) : 'Sin asesor', u ? 'la reservó ' + haceTx(haceD(u.t)) : r ? (r.estado === 'aceptada' ? 'aceptada' : 'pendiente') + ', del ' + dmy(r.fecha) : ''].filter(Boolean).join(' · ');
    return el('div', { class: 'car-card' }, el('button', { type: 'button', class: 'car-cb', onclick: function () { propVer(p); } }, p.foto ? el('span', { class: 'car-ci' }, el('img', { src: p.foto, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' })) : el('span', { class: 'car-ci ph' }, icon('home', 20)),
      el('span', { class: 'car-cm' }, el('b', { text: dirCorta(p.dir || p.titulo) || 'Propiedad ' + p.tid }), el('span', { class: 'sm', text: [capPrecioTxt(p), p.loc].filter(Boolean).join(' · ') }), el('span', { class: 'sm', text: dt }), u && u.x ? el('span', { class: 'sm', text: '«' + u.x + '»' }) : null, mal ? el('span', { class: 'sm warn', text: rsvPorque(c) }) : null),
      el('span', { class: 'car-ce' }, mal ? tag('late', edMov(c).k === 'pub' ? 'No se publicó' : 'Sigue en portales') : c ? tag('soon', 'En camino a Tokko') : p.estado === 'baja' ? tag('ok', 'Fuera de portales') : tag('warn', 'Publicada'))),
      mal ? el('button', { type: 'button', class: 'btn sm-btn', text: 'Probar de nuevo', onclick: function () { rsvReintenta(c); } }) : null, btn ? el('button', { type: 'button', class: 'btn sm-btn' + (btn[2] || ''), text: btn[0], onclick: function () { btn[1](p); } }) : null);
  }
  function rsvVista() {
    var X = rsvLista(), pub = X.pub.map(function (p) { return p.id; }), box = el('div', { class: 'tk-pane' });
    function sec(t, s, L, btn) { if (L.length) box.append(el('section', { class: 'g-sec' }, el('h3', { class: 'g-sec-h', text: t + ' (' + L.length + ')' }), s ? el('p', { class: 'sm', text: s }) : null, el('div', { class: 'car-list' }, L.map(function (p) { return rsvFila(p, btn); })))); }
    sec('Falta cargar la reserva', 'Las marcó el asesor y ya salen de los portales. Cargá los datos para que cuenten en Reservas.', X.pend, ['Cargar los datos', rsvCarga, ' primary']);
    sec('Reservadas que siguen publicadas', 'Tienen una reserva vigente, pero en Tokko figuran disponibles.', X.pub, ['Sacar de los portales', function (p) { rsvDeRes(rsvVig(p)); }]);
    sec('Reservadas', '', X.vig.filter(function (p) { return pub.indexOf(p.id) < 0; }), ['Ver la reserva', function (p) { var r = rsvVig(p); setView('res'); openRes(r.id); }]);
    sec('Se cayó la reserva y no se volvieron a publicar', 'Si el dueño ya no sigue, elegí el motivo en Historial.', X.cae, ['Volver a publicar', function (p) { rsvPublicaUI(p, 'Se cayó la reserva'); }]);
    if (!box.childNodes.length) box.append(el('p', { class: 'hint', text: 'No hay captaciones reservadas. Cuando un asesor marca una, o cargás una reserva sobre una captación nuestra, aparece acá y sale de los portales.' })); return box;
  }
  CAP_TK.push('res');
  capTabsLista = (function (o) { return function () { var L = o.apply(this, arguments), i = L.map(function (t) { return t[0]; }).indexOf('act'); if (canGestion()) { var X = rsvLista(); L.splice(i + 1, 0, ['res', 'Reservadas', X.vig.length + X.pend.length || null]); } return L; }; })(capTabsLista);

  /* ----- Inicio de la oficina ----- */
  paraHoy = (function (o) { return function () {
    var L = o.apply(this, arguments); try {
      if (window.ASE_MODE || !canGestion() || !gReady.captaciones || !gReady.reservas) return L; var X = rsvLista(), hoy = [];
      X.pend.forEach(function (p) { var u = rsvPend(p); if ((u.d || {}).de) return; hoy.push({ n: 3, txt: 'Reserva para cargar: ' + dirCorta(p.dir || p.titulo), sub: [(capAse(p) ? aseName(capAse(p)) : u.por) + ' la marcó ' + haceTx(haceD(u.t)), u.x].filter(Boolean).join(' · '), fn: function () { rsvCarga(p); }, btn: 'Cargar' }); });
      G.cargas.filter(rsvMal).forEach(function (c) { var k = edMov(c).k; hoy.push({ n: 3, txt: (k === 'pub' ? 'No se pudo volver a publicar en Tokko: ' : 'No se pudo sacar de los portales, revisar Tokko: ') + edTitulo(c), sub: rsvPorque(c), fn: function () { carAbrir(c.id, 'env'); }, btn: 'Ver' }); });
      if (X.pub.length) hoy.push({ n: 2, txt: X.pub.length === 1 ? 'Reservada que sigue publicada en Tokko: ' + dirCorta(X.pub[0].dir || X.pub[0].titulo) : X.pub.length + ' reservadas que siguen publicadas en Tokko', sub: X.pub.length === 1 ? 'Tiene una reserva vigente.' : X.pub.slice(0, 3).map(function (p) { return dirCorta(p.dir || p.titulo); }).join(' · '), fn: function () { gF.capTab = 'res'; setView('cap'); }, btn: 'Ver' });
      if (X.cae.length) hoy.push({ n: 2, txt: X.cae.length === 1 ? 'Se cayó la reserva y sigue fuera de los portales: ' + dirCorta(X.cae[0].dir || X.cae[0].titulo) : X.cae.length + ' con la reserva caída siguen fuera de los portales', sub: X.cae.length === 1 ? 'Si el dueño sigue, publicala de nuevo.' : X.cae.slice(0, 3).map(function (p) { return dirCorta(p.dir || p.titulo); }).join(' · '), fn: X.cae.length === 1 ? function () { rsvPublicaUI(X.cae[0], 'Se cayó la reserva'); } : function () { gF.capTab = 'res'; setView('cap'); }, btn: X.cae.length === 1 ? 'Volver a publicar' : 'Ver' });
      G.cargas.filter(function (c) { var m = c.sinOk && (c.estado === 'tokko' || c.estado === 'aprobada') && edMov(c); return m && m.k === 'baja' && !rsvMal(c) && Date.now() - new Date(m.t) < 1728e5; }).forEach(function (c) { hoy.push({ n: 1, txt: 'Baja de una captación: ' + edTitulo(c), sub: (c.ase ? aseName(c.ase) : 'El asesor') + ' · ' + (edComent(c) || 'sin motivo'), fn: function () { var p = capPorTid(c.ed); if (p) propVer(p); else carAbrir(c.id, 'env'); }, btn: 'Ver' }); });
      if (hoy.length) { L = hoy.concat(L); L.sort(function (a, b) { return b.n - a.n; }); }
    } catch (e) { console.error(e); } return L;
  }; })(paraHoy);
  ofiQue = (function (o) { return function (t) { return /^No se pudo (sacar de los portales|volver a publicar)/.test(t) ? 'aprob' : /^(Reserva para cargar|Reservada que|\d+ reservadas que|Se cayó la reserva y|\d+ con la reserva caída)/.test(t) ? 'papeles' : /^Baja de una captación/.test(t) ? 'cart' : o.apply(this, arguments); }; })(ofiQue);
