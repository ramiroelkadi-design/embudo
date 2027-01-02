  /* ===================== Documentos, paso a paso =====================
     Cada operación tiene su camino, en el orden de las carpetas de la oficina: reserva, aceptación, notificación, refuerzo… En cada paso se arma el
     documento y, cuando vuelve firmado, se sube. La carpeta («papeles/{id}») es una sola para la oficina y el asesor:
       res  la reserva a la que pertenece · tid  la propiedad publicada · ase, ases  quiénes la ven · cf  hubo contraoferta
       H { modelo|formato|día: { m, n, t, f, por } }   lo que se armó
       F { archivo: { p, nom, n, kb, t, por } }        los firmados, por paso (el contenido está en «cararch»)
       E { paso: { ok | na, t, por } }                 firmado sin subirlo · no hizo falta
     En los tres, x: quedó de una reserva anterior · z: se quitó */
  var PSO = {
    res: { t: 'Reserva', q: 'Firma quien compra', b: 'Firma quien alquila', re: /-reserva-(escritura|boleto|credito|emprendimiento)$|^(caba|pba)-alq-(vivienda|comercial|temporario-\w+)$/, g: 'reserva' },
    ace: { t: 'Aceptación del vendedor', a: 'Aceptación del propietario', q: 'Firma el vendedor', b: 'Firma el propietario', re: /-aceptacion-(escritura|boleto)$|-alq-aceptacion$/, g: 'respuesta' },
    not: { t: 'Notificación al reservante', q: 'Firma quien compra', re: /-notif-aceptacion$/ },
    con: { t: 'Contraoferta del vendedor', q: 'Firma el vendedor', re: /^(caba|pba)-contraoferta$/ },
    aco: { t: 'Aceptación de la contraoferta', q: 'Firma quien compra', re: /-acept-contraoferta$/ },
    nco: { t: 'Notificación al vendedor', q: 'Firma el vendedor', re: /-notif-contraoferta$/ },
    ref: { t: 'Refuerzo', m: 1, q: 'Firma quien compra', re: /^(caba|pba)-refuerzo$/, g: 'refuerzo' },
    nre: { t: 'Notificación del refuerzo al vendedor', q: 'Firma el vendedor', re: /-notif-refuerzo$/ },
    bol: { t: 'Boleto de compraventa', m: 1, q: 'Firman las dos partes', re: /^boleto$/ },
    ctr: { t: 'Contrato de alquiler', m: 1, q: 'Firman las dos partes y la garantía', re: /^contrato-/, g: 'contrato' },
    aut: { t: 'Autorización', q: 'Firma el propietario', re: /-aut-(exclusiva|no-exclusiva|alq-)/, g: 'autorizacion' },
    dju: { t: 'Declaración jurada', q: 'Si hace falta. Firma el propietario', re: /^dj-/, g: 'dj', op: 1 }
  }, PAS_CON = /^((caba|pba)-|dj-|contrato-)|^(boleto|rescision|comodato)$/;
  function firme(x) { return JSON.stringify(x == null ? '' : x, function (k, v) { return v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce(function (o, q) { o[q] = v[q]; return o; }, {}) : v; }); }
  function pasH(id, fm) { return id + '|' + fm + '|' + todayStr(); }

  /* ----- la carpeta de una reserva ----- */
  function papRes(r) { return PAP.L.filter(function (p) { var A = r.asesorIds || []; return p.res === r.id && (window.ASE_MODE || p.id === 'r-' + r.id || !p.ase || !A.length || A.indexOf(p.ase) >= 0 || r.papel === p.id); })[0] || (r.papel && papDe(r.papel)) || null; }
  function papDatos(r) { var it = listFind('localidades', r.localidad), op = r.operacion || 'venta', M = window.ASE_MODE, A = ((M && r.con) || r.asesorIds || []).filter(Boolean); return { op: op, dir: r.propiedad || '', loc: r.localidad || '', z: r.juris || (it && it.juris) || jurisDe(r.localidad), f: r.pago || '', tid: +(r.tokko && (r.tokko.id != null ? r.tokko.id : r.tokko)) || null, pr: (op === 'venta' ? r.precio : r.alqMes) || null, mon: r.precioMon || '', ase: (M && M.asesorId) || A[0] || '', ases: A.length > 1 ? A : null }; }
  function papDeRes(r) { return papDe(papCrea(Object.assign({ id: 'r-' + r.id, res: r.id, g: 'reserva', V: jc(r.docv), S: jc(r.docc), L: (r.docl || []).slice(), P: jc(r.partes), H: {}, F: {}, E: {} }, papDatos(r)))); }
  /* la que quedó fuera de las últimas se busca antes de crear otra */
  async function papTraeRes(r) {
    await papCarga(); var db = papDb(), k = papRes(r), I = ['r-' + r.id].concat(r.papel || []), d, i; if (k || !db) return k;
    for (i = 0; i < I.length && !k; i++) { try { d = await db.collection('papeles').doc(I[i]).get(); if (dbEx(d)) { PAP.L.push(Object.assign(clone(d.data() || {}), { id: I[i] })); k = papRes(r); } } catch (e) {} }
    if (!k && !window.ASE_MODE) { d = await db.collection('papeles').where('res', '==', r.id).get(); d.docs.forEach(function (x) { if (!papDe(x.id)) PAP.L.push(Object.assign(clone(x.data() || {}), { id: x.id })); }); }
    papCuadra(); return papRes(r);
  }
  /* la oficina mantiene al día lo que el asesor ve de la reserva, y toma de la carpeta las personas que cargó él */
  function papCuadra() {
    if (window.ASE_MODE || !canGestion()) return;
    G.reservas.forEach(function (r) {
      var p = papRes(r); if (!p || p._n) return; var f = {}, D = papDatos(r), A = r.asesorIds || [], K = /^r-/.test(p.id) ? Object.keys(D) : ['op', 'f', 'z', 'ases'];
      if (p.res !== r.id) { var Y = {}; f.res = r.id; f.V = Object.assign({}, p.V, r.docv); f.S = Object.assign({}, p.S, r.docc); f.L = (p.L || []).concat(r.docl || []).filter(function (l) { var y = l.m + l.f + l.t; return Y[y] ? 0 : (Y[y] = 1); }); }
      K.forEach(function (k) { if (k === 'ase' && A.indexOf(p.ase) >= 0) return; if (firme(p[k]) !== firme(D[k])) f[k] = D[k]; }); if (p.ase && A.length && A.indexOf(p.ase) < 0) f.ase = D.ase;
      if (p.Pa) { gUpd('reservas', r.id, { partes: jc(p.P) }); f.Pa = 0; } else if (r.partes && firme(p.P) !== firme(r.partes)) f.P = jc(r.partes);
      if (!Object.keys(f).length) return; papSet(p.id, f); if ('ase' in f || 'ases' in f) pasPasa(p);
    });
  }
  /* cambió quién la ve: los archivos van con ella */
  function pasPasa(p) { if (gDb) Object.keys(p.F || {}).forEach(function (id) { for (var i = 0; i < (p.F[id].n || 1); i++) gDb.collection('cararch').doc(id + '_' + i).update({ ase: p.ase || '', ases: p.ases || [] }).catch(function () {}); }); }

  /* ----- los pasos de esta operación, con el estado de cada uno ----- */
  function pasEst(C, p) {
    p.F = Object.keys(C.F).map(function (id) { return Object.assign({ id: id }, C.F[id]); }).filter(function (x) { return x.p === p.k && !x.z && !x.x; });
    if (p.k === 'aut') ((C.leg() || {}).docs || []).forEach(function (x) { if (x.t === 'aut' && !x.del && !p.F.some(function (y) { return y.id === x.id; })) p.F.push({ id: x.id, n: x.n, nom: x.nom, kb: x.kb, t: isoLoc(new Date(x.f || 0)), por: x.por, leg: 1 }); });
    p.F.sort(function (a, b) { return a.t < b.t ? -1 : 1; }); p.H = C.L.filter(function (l) { return !l.x && (p.re.test(l.m) || p.M.some(function (m) { return m.id === l.m; })); }).pop();
    var e = C.E[p.k], u = p.F[p.F.length - 1]; p.e = e && !e.z && !e.x && !(p.H && p.H.t > e.t) ? e : null; p.u = u; p.vie = !!(u && p.H && p.H.t > u.t);
    p.st = (u && !p.vie) || (p.e && p.e.ok) ? 'fir' : p.e && p.e.na ? 'na' : p.H ? 'hec' : 'no'; return p;
  }
  function pasDe(C) {
    var v = C.op === 'venta', aut = C.q.c === 'papeles' && !C.d.res && C.d.g === 'autorizacion', us = {}, S = (MODI.L || []).filter(function (x) { return docSirve(C, x); });
    var K = aut ? ['aut', 'dju'] : !v ? ['res', 'ace', 'ctr'] : ['res'].concat(C.cf ? ['con', 'aco', 'nco'] : ['ace', 'not'], 'ref', 'nre', /^(Boleto|Emprendimiento)$/.test(C.f) || C.d.g === 'contrato' ? 'bol' : []);
    var P = K.map(function (k) { var D = PSO[k], M = S.filter(function (x) { return !us[x.id] && (D.re.test(x.id) || (D.g && x.g === D.g && !PAS_CON.test(x.id))); }).sort(modOrd); M.forEach(function (x) { us[x.id] = 1; }); return pasEst(C, Object.assign({}, D, { k: k, M: M }, v ? {} : { t: D.a || D.t, q: D.b || D.q }, k === 'aut' ? { t: v ? 'Autorización de venta' : 'Autorización de alquiler' } : {})); });
    P.resto = S.filter(function (x) { return !us[x.id] && x.g !== 'autorizacion' && !Object.keys(PSO).some(function (k) { return k !== 'dju' && PSO[k].re.test(x.id); }) && (!aut || x.g === 'dj'); }).sort(modOrd); P.aut = aut; P.r = C.q.c !== 'papeles' || !!C.d.res; return P;
  }
  function pasSigue(P) { var u = -1; P.forEach(function (p, i) { if (p.st !== 'no') u = i; }); var n = P.filter(function (p, i) { return i > u && p.st === 'no' && !p.op; })[0] || null, h = P.filter(function (p) { return p.st === 'hec'; }); return { h: h, n: n, c: P.filter(function (p) { return p.st === 'fir'; }).length }; }
  function pasFin(p, a) { return p.m ? a + 'o' : a + 'a'; }
  function pasTx(P) { var s = pasSigue(P), p = s.h[0]; return s.h.length > 1 ? 'Falta subir ' + s.h.length + ' firmados' : p ? 'Falta subir ' + pasFin(p, 'firmad') + ': ' + p.t : s.n ? (s.n === P[0] ? (P.r ? 'Sin documentos todavía' : 'Para empezar: ' + s.n.t) : 'Sigue: ' + s.n.t) : 'Está completa'; }
  var PAS_ES = { fir: 'firmado', hec: 'falta la firma', na: 'no hizo falta', no: 'pendiente' };
  function pasMini(P) { var L = P.filter(function (p) { return !p.op || p.st !== 'no'; }); return el('span', { class: 'pas-mi', role: 'img', 'aria-label': L.map(function (p) { return p.t + ', ' + PAS_ES[p.st]; }).join('; ') }, L.map(function (p) { return el('i', { class: p.st, title: p.t + ': ' + PAS_ES[p.st] }); })); }
  function pasDia(t) { return t ? dmy(String(t).slice(0, 10)).slice(0, 5) : ''; }

  /* ----- una segunda reserva: lo hecho para la primera queda guardado aparte ----- */
  function pasArchiva(C) {
    var o = { L: [], H: {}, F: {}, E: {}, cf: '' }, no = function (l) { return PSO.aut.re.test(l.m) || PSO.dju.re.test(l.m); };
    C.L.forEach(function (l) { if (l.x) return; var k = [l.m, l.f, l.t.slice(0, 10)].join('|'); if (no(l)) { o.H[k] = l; return; } o.H[k + '|' + l.t.slice(11, 16)] = Object.assign({}, l, { x: 1, z: 0 }); if (((C.k || {}).H || C.d.doch || {})[k]) o.H[k] = Object.assign({}, l, { z: 1 }); });
    Object.keys(C.F).forEach(function (id) { var x = C.F[id]; if (!x.x && !x.z && !/^(aut|dju)$/.test(x.p)) o.F[id] = Object.assign({}, x, { x: 1 }); }); Object.keys(C.E).forEach(function (k) { if (!/^(aut|dju)$/.test(k)) o.E[k] = { ok: 0, na: 0, z: 1 }; }); return o;
  }

  /* ----- subir el firmado: un PDF o las fotos de las hojas, que se juntan en uno solo ----- */
  async function pasFotos(L) {
    var J = await loadJsPDF(), doc = null, W = 595.28, H = 841.89; for (var i = 0; i < L.length; i++) {
      var d = await imgCompress(L[i], 1900, .78), m = await new Promise(function (ok, mal) { var g = new Image(); g.onload = function () { ok([g.naturalWidth, g.naturalHeight]); }; g.onerror = mal; g.src = d; }), ap = m[0] > m[1], w = ap ? H : W, h = ap ? W : H, k = Math.min((w - 24) / m[0], (h - 24) / m[1]);
      if (!doc) doc = new J({ unit: 'pt', format: 'a4', orientation: ap ? 'landscape' : 'portrait', compress: true }); else doc.addPage('a4', ap ? 'landscape' : 'portrait'); doc.addImage(d, 'JPEG', (w - m[0] * k) / 2, (h - m[1] * k) / 2, m[0] * k, m[1] * k);
    } return doc.output('datauristring').replace(/;filename=[^;,]*/, '');
  }
  async function pasSube(q, p, files) {
    var C = carp(q), A = Array.prototype.slice.call(files || []), I = A.filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name); }), D = A.filter(function (f) { return /pdf/.test(f.type) || /\.pdf$/i.test(f.name); }), N = [], fin; if (!A.length) return;
    if (I.length + D.length < A.length) { toast('Tiene que ser un PDF o fotos.', { kind: 'error' }); return; } if (D.some(function (f) { return f.size > 12 * 1048576; })) { toast('El PDF pesa más de 12 MB. Achicalo y probá de nuevo.', { kind: 'error' }); return; }
    fin = tasBusy('Subiendo…'); try {
      if (I.length) N.push(await pasFotos(I)); for (var i = 0; i < D.length; i++) N.push(await carDataUrl(D[i]));
      if (q.c === 'reservas') { var k0 = papRes(C.d) || papDeRes(C.d); if (k0._n) await papSet(k0.id, {}); C = carp(q); } var k = C.k || {}, own = { id: k.id || q.id, ase: (window.ASE_MODE || {}).asesorId || k.ase || '', ases: k.ases || null }, h = p.k === 'aut' ? pplDe(C) : null, F = {}, X = [];
      for (i = 0; i < N.length; i++) { var id = 'f' + uid().slice(1), nom = docNom(p.t + ' ' + pasFin(p, 'firmad') + (N.length > 1 ? ' ' + (i + 1) : '') + ' - ' + C.dir.replace(/ · /g, ' ')) + '.pdf', n = await carGuardar(h ? { id: h.car || h.k, ase: h.ase() || own.ase } : own, id, N[i], h ? 'doc' : 'fir'), kb = Math.round(N[i].length * .75 / 1024); F[id] = { p: p.k, nom: nom, n: n, kb: kb, t: isoLoc(), por: meNameSafe(), x: 0, z: 0 }; if (h) X.push({ id: id, n: n, t: 'aut', nom: nom, kb: kb, f: new Date().toISOString(), por: meNameSafe() }); }
      if (h) { if (h.tid) await legLee(h, 1); await h.set({ docs: ((h.get() || {}).docs || []).concat(X) }); pplCopia(h); } await carpSet(q, { F: F, firT: new Date().toISOString() });
    } catch (e) { fin(); console.error(e); toast('No se pudo subir: ' + ((e && e.message) || 'revisá la conexión') + '.', { kind: 'error' }); docModal(q); return; }
    fin(); await docModal(q); toast(p.t + ': quedó ' + pasFin(p, 'guardad') + ' ' + pasFin(p, 'firmad') + '.');
  }
  async function pasQuita(q, p, x) {
    var C0 = carp(q);
    if (!(await confirmBox('¿Quitar «' + (x.nom || 'el archivo') + '»?', 'Se borra de los documentos de esta operación.', 'Quitar', true))) { docModal(q); return; }
    var F = {}; F[x.id] = Object.assign({}, C0.F[x.id], { z: 1 }); if (!x.leg) await carpSet(q, { F: F, firT: new Date().toISOString() }); if (p.k === 'aut') { var C = carp(q), h = pplDe(C); if (h) { await h.set({ docs: ((h.get() || {}).docs || []).filter(function (y) { return y.id !== x.id; }) }); pplCopia(h); } } carBorrar(x); docModal(q);
  }
  function pasMarca(q, k, v) { var E = {}; E[k] = Object.assign({ ok: 0, na: 0, z: v ? 0 : 1, t: isoLoc(), por: meNameSafe() }, v || {}); return carpSet(q, { E: E }).then(function () { return docModal(q); }); }
  async function pasComparte(x) { var b = await carBlob(x), f; if (!b) { toast('No se encontró el archivo.', { kind: 'error' }); return; } try { f = new File([b], x.nom || 'documento.pdf', { type: 'application/pdf' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } saveFile(x.nom || 'documento.pdf', b); }

  /* un paso: en qué está y lo que se puede hacer ahora */
  function pasFila(q, C, p, i, sig) {
    var solo = pplSolo(), o = pasFin(p, 'firmad'), u = p.u, tx = p.q + '.', B = [], N = []; function no(fn) { return function () { if (solo) { toast('Es una vista previa: no se guarda nada.'); return; } fn(); }; }
    function hacer(ev, otra) { var M = p.M, go = function (m) { docForm(otra ? Object.assign({}, q, { otra: 1 }) : q, m); }; if (M.length < 2) { if (M[0]) go(M[0]); return; } openMenu(ev.currentTarget || ev, M.map(function (m) { return { label: m.n + (m.nd === 2 ? ' · 2 o más dueños' : ''), fn: function () { go(m); } }; })); }
    var sube = no(function () { pplElige(function (F) { pasSube(q, p, F); }); }), bot; function dePunto(otra) { return function () { hacer(bot, otra); }; }
    if (p.st === 'fir') tx = u ? pasFin(p, 'Firmad') + ' · ' + (u.leg ? 'está en los papeles de la propiedad' : pasFin(p, 'subid') + ' el ' + pasDia(u.t) + (u.por ? ' por ' + u.por : '')) + (p.F.length > 1 ? ' · ' + p.F.length + ' archivos' : '') : pasFin(p, 'Firmad') + ', sin el archivo';
    else if (p.st === 'na') tx = 'No hizo falta'; else if (p.st === 'hec') tx = pasFin(p, 'Hech') + ' en ' + (p.H.f === 'pdf' ? 'PDF' : 'Word') + ' ' + haceTx(haceD(p.H.t)) + (p.H.por ? ', por ' + p.H.por : '') + '. ' + (p.vie ? 'La versión firmada es la anterior.' : 'Falta subir ' + o + '.');
    if (p.st === 'no' && p.M.length) B.push(el('button', { type: 'button', class: 'btn sm-btn' + (p === sig.n ? ' primary' : ''), text: 'Preparar', 'aria-label': 'Preparar: ' + p.t, onclick: hacer })); else if (p.st === 'hec' || (p.st === 'no' && !p.M.length)) B.push(el('button', { type: 'button', class: 'btn sm-btn' + (p.st === 'hec' && !sig.n ? ' primary' : ''), text: 'Subir ' + o, 'aria-label': 'Subir ' + o + ': ' + p.t, onclick: sube })); else if (u) B.push(el('button', { type: 'button', class: 'btn sm-btn', text: 'Ver', 'aria-label': 'Ver ' + p.t, onclick: function () { carVerDoc(u); } }));
    if (p.M.length && p.st !== 'no') N.push({ label: p.st === 'na' ? 'Prepararlo' : 'Corregir y hacer de nuevo', fn: dePunto() }); if (p.k === 'res' && (p.st === 'hec' || p.st === 'fir') && p.M.length) N.push({ label: 'Hacer otra que la reemplaza', fn: dePunto(1) });
    if (p.st !== 'hec' && !(p.st === 'no' && !p.M.length)) N.push({ label: p.st === 'fir' && u ? 'Subir otra versión' : 'Subir ' + o, fn: sube }); if (u && esMovil()) N.push({ label: 'Compartir', fn: function () { pasComparte(u); } });
    if (p.F.length > 1) p.F.slice(0, -1).reverse().forEach(function (x) { N.push({ label: 'Ver el del ' + pasDia(x.t), fn: function () { carVerDoc(x); } }); });
    if (p.st === 'no' || p.st === 'hec') { N.push({ label: 'Ya está ' + o + ', sin subir el archivo', fn: no(function () { pasMarca(q, p.k, { ok: 1 }); }) }); if (!p.op) N.push({ label: 'No hace falta', fn: no(function () { pasMarca(q, p.k, { na: 1 }); }) }); } else if (p.e) N.push({ label: p.st === 'na' ? 'Hace falta' : 'Todavía no está ' + o, fn: no(function () { pasMarca(q, p.k, null); }) });
    if (u && (!window.ASE_MODE || !u.leg)) N.push({ sep: true }, { label: 'Quitar el archivo firmado', danger: true, fn: no(function () { pasQuita(q, p, u); }) });
    if (p.k === 'ace' && C.op === 'venta' && p.st === 'no') N.unshift({ label: 'El vendedor hizo una contraoferta', fn: no(function () { carpSet(q, { cf: 1 }).then(function () { docModal(q); }); }) }); if (p.k === 'con' && p.st === 'no') N.unshift({ label: 'Aceptó sin contraoferta', fn: no(function () { carpSet(q, { cf: '' }).then(function () { docModal(q); }); }) });
    bot = moreBtn(N); bot.setAttribute('aria-label', 'Más opciones de ' + p.t);
    return el('li', { class: 'pas-i ' + p.st + (p === sig.n ? ' sig' : '') }, el('span', { class: 'pas-n', 'aria-hidden': 'true' }, p.st === 'fir' ? icon('check', 15) : p.st === 'na' ? '–' : String(i + 1)), el('div', { class: 'pas-t' }, el('b', { text: p.t }), el('span', { class: 'sm', text: tx }), p.k === 'ace' && C.op === 'venta' && p === sig.n && !solo ? el('button', { type: 'button', class: 'linkish', text: '¿Hizo una contraoferta?', onclick: function () { carpSet(q, { cf: 1 }).then(function () { docModal(q); }); } }) : null), el('div', { class: 'pas-b' }, B, N.length ? bot : null));
  }

  /* ----- los documentos de una operación o de una captación ----- */
  async function docModal(d) {
    var q = d.c ? Object.assign({}, d) : carpDe(d), box = el('div', { class: 'field doc-m' }, el('p', { class: 'sm', text: 'Cargando…' })), C = carp(q), M = window.ASE_MODE, hp, L; if (!C) return; delete q.otra; $('#modal').classList.add('wide', 'doc-w');
    showModal('Documentos de ' + C.dir.replace(/ · /g, '\u00a0· '), box, [el('button', { type: 'button', class: 'btn ghost', text: 'Cerrar', onclick: function () { closeModal(null); } })]).then(function () { if ($('#modal').open) return; $('#modal').classList.remove('wide', 'doc-w'); docRepinta(); });
    try {
      if (q.c === 'reservas') { await papTraeRes(C.d); if (M) q = { c: 'papeles', id: (papRes(C.d) || papDeRes(C.d)).id, todo: q.todo }; } else if (q.c === 'papeles' && !M && C.d.res && gGet('reservas', C.d.res)) q = { c: 'reservas', id: C.d.res, todo: q.todo };
      hp = await pplTrae(q); L = await modIdx(); C = carp(q);
    } catch (e) { console.error(e); box.replaceChildren(el('p', { class: 'hint err', text: 'No se pudieron leer los documentos. Revisá la conexión y probá de nuevo.' })); return; }
    var P = pasDe(C), sig = pasSigue(P), aut = P.aut, r = q.c === 'reservas' ? C.d : C.res, cer = C.d.estado === 'cerrada' || q.c === 'cierres', solo = pplSolo();
    function vuelve() { docModal(q); } function pon(k) { return function (N) { var X = Object.assign({}, C.r.partes || (C.d.reservaId && (gGet('reservas', C.d.reservaId) || {}).partes) || {}); X[k] = N; Promise.resolve(carpSet(q, { P: X })).then(vuelve); }; }
    function fila(x) { var u = C.L.filter(function (l) { return l.m === x.id && !l.x; }).pop(); return el('div', { class: 'par-p doc-r' + (u ? ' ya' : '') }, el('div', {}, el('b', { text: x.n + (x.nd === 2 ? ' · 2 o más dueños' : '') }), u ? el('span', { class: 'sm', text: (u.f === 'pdf' ? 'PDF' : 'Word') + ' hecho ' + haceTx(haceD(u.t)) + (u.por ? ' por ' + u.por : '') }) : x.s ? el('span', { class: 'sm', text: x.s }) : null), el('button', { type: 'button', class: 'btn sm-btn', text: u ? 'Hacer de nuevo' : 'Preparar', onclick: function () { docForm(q, x); } })); }
    function det(t, H, n, ab, s) { return el('details', { class: 'doc-g', open: ab ? true : null }, el('summary', {}, el('b', { text: t }), s ? el('span', { class: 'sm', text: s }) : null, n ? el('span', { class: 'n', text: String(n) }) : null), H); }
    /* venta, provincia, con boleto: se cambia acá si hace falta */
    var cab = el('div', { class: 'doc-cab' }), lee = [OPS[C.op] || C.op, C.z === 'CABA' ? 'CABA' : 'Provincia', C.op === 'venta' && !aut ? (DOC_F.filter(function (f) { return f[0] === (C.f || 'Escritura'); })[0] || ['', C.f])[1] : ''].filter(Boolean);
    function sel(op, v, k) { var s = el('select', { class: 'btn' }, op.map(function (o) { return el('option', { value: o[0], text: o[1] }); })); s.value = v; s.addEventListener('change', function () { var f = {}; f[k] = s.value; Promise.resolve(carpSet(q, f)).then(vuelve); }); return s; }
    cab.append(el('span', { class: 'sm', text: lee.join(' · ') }), cer || solo || (M && C.d.res) ? '' : el('button', { type: 'button', class: 'linkish', text: 'Cambiar', onclick: function () { cab.replaceChildren(q.c === 'papeles' ? sel(Object.keys(OPS).map(function (k) { return [k, OPS[k]]; }), C.op, 'op') : '', sel(DOC_Z, C.z, 'z'), C.op === 'venta' && !aut ? sel(DOC_F, C.f || 'Escritura', 'f') : ''); } }));
    /* de quién es: la operación, la captación o nada todavía */
    var cap = C.tid && capPorTid(C.tid), otras = C.tid && !cer ? PAP.L.filter(function (p) { return p !== C.k && !p._n && +p.tid === +C.tid; }) : [], de = null;
    if (r) de = el('div', { class: 'pas-de' }, el('span', { class: 'sm' }, 'Operación: ', el('b', { text: 'reserva ' + ({ pendiente: 'pendiente de aceptar', aceptada: 'aceptada', cerrada: 'cerrada', caida: 'caída', rechazada: 'rechazada' }[r.estado || 'pendiente'] || r.estado) + (r.fechaFirma && rActive(r) ? ', firma prevista el ' + pasDia(r.fechaFirma) : '') })), M ? null : el('button', { type: 'button', class: 'linkish', text: 'Ver la reserva', onclick: function () { closeModal(null); setView('res'); openRes(r.id); } }));
    else if (q.c === 'papeles') de = cap || C.tid || C.d.car ? el('div', { class: 'pas-de' }, el('span', { class: 'sm' }, 'Captación: ', el('b', { text: (cap && dirCorta(cap.dir || cap.titulo)) || C.dir })), solo ? null : el('button', { type: 'button', class: 'linkish', text: aut ? 'Cambiar' : 'Asignar a una operación', onclick: function () { papAsigna(q); } })) : solo ? null : el('div', { class: 'tk-act pas-su' }, el('div', {}, el('b', { text: 'Todavía no es de ninguna propiedad ni operación' }), el('span', { class: 'sm', text: 'Asignala para encontrar después lo firmado desde ahí.' })), el('button', { type: 'button', class: 'btn', text: 'Asignar', onclick: function () { papAsigna(q); } }));
    var her = otras.length ? el('p', { class: 'sm pas-ot' }, 'De esta propiedad también: ', otras.slice(0, 4).map(function (p, i) { var X = carp({ c: 'papeles', id: p.id }), t = { autorizacion: 'autorización', reserva: 'reserva', contrato: 'contrato' }[p.g] || 'documentos'; return [i ? ', ' : '', el('button', { type: 'button', class: 'linkish', text: t + ' (' + pasTx(pasDe(X)).toLowerCase() + ')', onclick: function () { docModal({ c: 'papeles', id: p.id }); } })]; })) : null;
    var fp = q.c === 'reservas' && !M ? facturaDatos(C.r) : [], pg = q.c === 'reservas' && !M ? rPagos(C.r) : [];
    function dos(t, s, w, p) { return el('div', { class: 'par-p doc-r' }, el('div', {}, el('b', { text: t }), el('span', { class: 'sm', text: s })), el('button', { type: 'button', class: 'btn sm-btn', text: 'Word', onclick: w }), el('button', { type: 'button', class: 'btn sm-btn', text: 'PDF', onclick: p })); }
    var rec = pg.map(function (p, i) { return dos(p.tipo === 'refuerzo' ? 'Recibo del refuerzo' : 'Recibo de la reserva', monTx(p.monto, p.moneda), function () { reciboWord(C.r, i); }, function () { reciboPdf(C.r, i); }); }).concat(fp.length ? [dos('Datos para facturar', fp.map(function (x) { return monTx(x.imp, x.mon); }).join(' y '), function () { facturaWord(C.r); }, function () { facturaPdf(C.r); })] : []);
    var cae = P.resto.filter(function (x) { return x.g === 'caida'; }), caso = P.resto.filter(function (x) { return x.g !== 'caida'; }), mal = r && /caida|rechazada/.test(r.estado || ''), todos = L.filter(function (x) { return !P.resto.some(function (y) { return y === x; }) && !P.some(function (p) { return p.M.indexOf(x) >= 0; }) && docSirve(C, x, true); });
    var otr = q.todo && todos.length ? (function () { var i = el('input', { type: 'search', placeholder: 'Buscar entre los demás modelos', 'aria-label': 'Buscar entre los demás modelos' }), l = el('div', { class: 'doc-ls' }); function v() { var t = norm(i.value); l.replaceChildren.apply(l, todos.filter(function (x) { return !t || norm(x.n + ' ' + (x.f || '') + ' ' + (OPS[(x.op || [])[0]] || '')).indexOf(t) >= 0; }).sort(modOrd).slice(0, 40).map(fila)); } i.addEventListener('input', v); v(); return det('Otros modelos', [i, l], todos.length, true); })() : null;
    /* lo que quedó de una reserva anterior */
    var an = C.L.filter(function (l) { return l.x; }), af = Object.keys(C.F).map(function (id) { return Object.assign({ id: id }, C.F[id]); }).filter(function (x) { return x.x && !x.z; }), ant = an.length || af.length ? det('Reserva anterior, reemplazada', el('div', { class: 'doc-ls' }, af.map(function (x) { return el('div', { class: 'par-p doc-r' }, el('div', {}, el('b', { text: x.nom }), el('span', { class: 'sm', text: 'Subido el ' + pasDia(x.t) })), el('button', { type: 'button', class: 'btn sm-btn', text: 'Ver', onclick: function () { carVerDoc(x); } })); }), an.map(function (l) { return el('div', { class: 'par-p doc-r' }, el('div', {}, el('b', { text: l.n }), el('span', { class: 'sm', text: 'Hecho en ' + (l.f === 'pdf' ? 'PDF' : 'Word') + ' el ' + pasDia(l.t) }))); })), an.length + af.length) : null;
    var pv = C.P('v'), pc = C.P('c'), nom = function (A) { return A.map(function (x) { return x.n; }).filter(Boolean).join(' y '); }, quien = [nom(pv), aut ? '' : nom(pc)].filter(Boolean).join(' · '), nada = !C.L.length && !P.some(function (p) { return p.st !== 'no'; });
    var par = el('details', { class: 'doc-g pas-pa', open: nada || PAS_AB[q.id] ? true : null }, el('summary', {}, el('b', { text: aut ? 'Los propietarios' : 'Las partes' }), el('span', { class: 'sm', text: quien || 'Sin cargar' })), el('div', { class: 'par-g' + (aut ? ' uno' : '') }, parLado(C.r, 'v', pon('v'), vuelve), aut ? null : parLado(C.r, 'c', pon('c'), vuelve))); par.addEventListener('toggle', function () { PAS_AB[q.id] = par.open; });
    var X = [cab, de, her,
      !L.length ? el('div', { class: 'banner-lite' }, el('span', { text: M ? 'La oficina todavía no cargó los modelos.' : 'Todavía no están cargados los modelos de la oficina.' }), M ? null : el('button', { type: 'button', class: 'linkish', text: 'Cargarlos', onclick: function () { closeModal(null); gF.docTab = 'mod'; setView('doc'); } })) : null,
      el('ol', { class: 'pas' }, P.map(function (p, i) { return pasFila(q, C, p, i, sig); })), par, hp ? pplSec(q, hp, aut) : null,
      caso.length ? det('Según el caso', el('div', { class: 'doc-ls' }, caso.map(fila)), caso.length) : null, cae.length && !aut ? det('Si la operación se cae', el('div', { class: 'doc-ls' }, cae.map(fila)), cae.length, mal) : null, rec.length ? det('Recibos y factura', el('div', { class: 'doc-ls' }, rec), rec.length) : null, ant, otr,
      !q.todo && todos.length ? el('button', { type: 'button', class: 'linkish doc-mas', text: 'Ver otros modelos', onclick: function () { docModal(Object.assign({}, q, { todo: true })); } }) : null,
      q.c === 'papeles' && !M && canGestion() && C.d.g === 'reserva' && !C.d.res ? el('button', { type: 'button', class: 'btn', onclick: function () { papAReserva(C.d); } }, icon('receipt', 16), 'Cargarla en Reservas') : null].filter(Boolean); if (mal) { var ic = X.findIndex(function (n) { return n.tagName === 'DETAILS' && /se cae/.test(n.textContent.slice(0, 30)); }), io = X.findIndex(function (n) { return n.tagName === 'OL'; }); if (ic > io) X.splice(io, 0, X.splice(ic, 1)[0]); }
    box.replaceChildren.apply(box, X);
  }
  var PAS_AB = {};
  /* al cerrar, lo que está atrás muestra cómo quedó */
  function docRepinta() { try { if (window.ASE_MODE) { if (gOpen && /^(doc|ops)$/.test(gOpen.tab || '')) gFill(); } else if (view === 'doc') gRenderView(); else if (gOpen && gOpen.t === 'res') pasEnRes(); } catch (e) { console.error(e); } }

  /* ----- recién hecho: a dónde va y qué sigue ----- */
  function docListo(q, m, r, contr, fm) {
    var C = carp(q), f = null; try { f = new File([r.b], r.n, { type: r.b.type }); } catch (e) {} var comp = f && navigator.canShare && esMovil() && (function () { try { return navigator.canShare({ files: [f] }); } catch (e) { return false; } })(), car = C.d.car && gGet('cargas', C.d.car), aut = m.g === 'autorizacion' && (C.tid || car), aid = (C.lados && C.lados.v && C.lados.v.ase) || (C.tid && capPorTid(C.tid) ? capAse(capPorTid(C.tid)) : ''), p = pasDe(C).filter(function (x) { return x.H && x.H.m === m.id; })[0], sue = q.c === 'papeles' && !C.d.res && !C.tid && !C.d.car && !pplSolo();
    function bt(t, ic, fn, c) { return el('button', { type: 'button', class: 'btn' + (c || ''), onclick: fn }, icon(ic, 16), t); }
    showModal('Listo: ' + m.n, el('div', { class: 'field doc-ok' }, el('p', {}, icon('check', 18), el('span', {}, 'Se descargó ', el('b', { text: r.n }), '.')), r.av.length ? el('p', { class: 'sm warn', text: 'En el PDF puede faltar ' + r.av.join(' y ') + '. Mirá cómo quedó o bajalo en Word.' }) : null, r.vac.length && !contr ? el('p', { class: 'sm', text: (r.vac.length === 1 ? 'Quedó una línea' : 'Quedaron ' + r.vac.length + ' líneas') + ' para completar a mano: ' + r.vac.slice(0, 6).join(', ') + (r.vac.length > 6 ? '…' : '') + '.' }) : null,
      contr ? el('p', { class: 'sm', text: fm === 'pdf' ? 'Subilo a Contractia y cargá a quienes firman.' : 'Cuando termines de corregirlo, guardalo como PDF y subilo a Contractia.' }) : null, p ? el('p', { class: 'sm', text: 'Cuando vuelva firmado, subilo en «' + p.t + '». Si antes hay que cambiar algo, lo hacés de nuevo desde ahí.' }) : null,
      el('div', { class: 'row-wrap' }, contr ? el('a', { class: 'btn primary', href: CONTRACTIA, target: '_blank', rel: 'noopener' }, icon('firma', 16), 'Abrir Contractia') : null, comp ? bt('Compartir', 'send', function () { navigator.share({ files: [f], title: m.n }).catch(function () {}); }) : null, bt(fm === 'pdf' ? 'Bajarlo en Word' : 'Bajarlo en PDF', 'baja', function () { docVa(q, m, fm === 'pdf' ? 'word' : 'pdf', contr, 1); }),
        aut && (aid || car) && diaPuedeVer() ? bt('Anotar cuándo vence', 'calendar', function (e) { var v = habiles(C.v('hoy'), +C.v('vigencia') || 90); if (car) carSet(car, { vto: v, autf: C.v('hoy') }); else { diaPon(aid, 'vto', C.tid, v); diaPon(aid, 'aui', C.tid, { f: (autDe(aid, capPorTid(C.tid) || { tid: C.tid }).f || C.v('hoy')), r: 0 }); } e.currentTarget.disabled = true; toast('Guardado: vence el ' + dmy(v) + '.'); }) : null),
      sue ? el('div', { class: 'tk-act pas-su' }, el('div', {}, el('b', { text: '¿De qué propiedad u operación es?' }), el('span', { class: 'sm', text: 'Así lo firmado queda guardado ahí.' })), el('button', { type: 'button', class: 'btn', text: 'Asignar', onclick: function () { papAsigna(q); } })) : null),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Cerrar', onclick: function () { closeModal(null); docRepinta(); } }), el('button', { type: 'button', class: 'btn', text: 'Ver los pasos', onclick: function () { docModal(q); } })]);
  }

  /* ----- de quién es: una operación en curso o una captación ----- */
  function papAsigna(q) {
    var p = papDe(q.id), M = window.ASE_MODE, i = el('input', { type: 'search', placeholder: 'Buscar por dirección o asesor', 'aria-label': 'Buscar por dirección o asesor' }), l = el('div', { class: 'pas-as' }); if (!p) return;
    var R = G.reservas.filter(function (r) { return rActive(r) && (!M || (r.asesorIds || []).indexOf(M.asesorId) >= 0); }).map(function (r) { return { r: r, d: r.propiedad || '', t: 'Reserva ' + (r.estado === 'aceptada' ? 'aceptada' : 'pendiente') + ' · ' + (OPS[r.operacion || 'venta'] || ''), a: (r.asesorIds || [])[0], tid: +(r.tokko && (r.tokko.id != null ? r.tokko.id : r.tokko)) || 0 }; }), K = capUnicas((M ? capsDe(M.asesorId) : capAct()).filter(function (c) { return c.dir || c.titulo; })).map(function (c) { return { c: c, d: c.dir || c.titulo, t: capPrecioTxt(c) || c.loc || '', a: capAse(c), tid: +c.tid }; }); if (p.g === 'autorizacion') R = [];
    function pala(t) { return norm(dirLimpia(t || '')).split(/[^a-z0-9ñ]+/).filter(function (w) { return w.length > 1; }); } var mia = pala(p.dir), nro = (/\d{2,5}/.exec(p.dir || '') || [''])[0];
    function pts(x) { if (p.tid && x.tid === +p.tid) return 9; var w = pala(x.d); return (nro && w.indexOf(nro) >= 0 ? 3 : 0) + mia.filter(function (y) { return !/^\d+$/.test(y) && y.length > 3 && w.indexOf(y) >= 0; }).length; }
    function fila(x) { return el('button', { type: 'button', class: 'pas-op', onclick: function () { pasUne(q, x); } }, el('b', { text: dirCorta(x.d) || 'Sin dirección' }), el('span', { class: 'sm', text: [x.t, !M && x.a ? aseName(x.a) : ''].filter(Boolean).join(' · ') })); }
    function ver() {
      var t = pala(i.value), bus = function (x) { var s = norm(x.d + ' ' + (x.a ? aseName(x.a) : '')); return t.every(function (w) { return s.indexOf(w) >= 0; }); }, T = R.concat(K), S = t.length ? [] : T.map(function (x) { return [pts(x), x]; }).filter(function (x) { return x[0] >= 4; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, 3).map(function (x) { return x[1]; }), r = R.filter(bus).filter(function (x) { return S.indexOf(x) < 0; }), k = K.filter(bus).filter(function (x) { return S.indexOf(x) < 0; });
      function gr(t2, A, n) { return A.length ? [el('h4', { text: t2 }), A.slice(0, n).map(fila), A.length > n ? el('p', { class: 'sm', text: 'Hay ' + (A.length - n) + ' más: escribí la dirección para encontrarla.' }) : null] : null; }
      l.replaceChildren.apply(l, [].concat(gr('Parece esta', S, 3), gr('Operaciones en curso', r, t.length ? 12 : 6), gr('Captaciones', k, t.length ? 15 : 6)).reduce(function (a, b) { return a.concat(b || []); }, [])); if (!l.children.length) l.append(el('p', { class: 'hint', text: t.length ? 'No hay ninguna con esa dirección.' : 'Todavía no hay operaciones ni captaciones cargadas.' }));
    }
    i.addEventListener('input', ver); ver(); $('#modal').classList.remove('wide', 'doc-w'); showModal('¿De qué ' + (p.g === 'autorizacion' ? 'propiedad' : 'propiedad u operación') + ' es?', el('div', { class: 'field pas-asi' }, el('p', { class: 'sm', text: dirCorta(p.dir || '') || 'Sin dirección' }), i, l), [p.tid || p.res ? el('button', { type: 'button', class: 'btn ghost', text: 'Dejarla sin asignar', onclick: function () { papSet(p.id, { tid: null, res: '' }).then(function () { docModal(q); }); } }) : null, el('button', { type: 'button', class: 'btn ghost', text: 'Volver', onclick: function () { docModal(q); } })].filter(Boolean));
  }
  async function pasUne(q, x) {
    var p = papDe(q.id), f = {}, C, h, X; if (!p) return; if (x.c) {
      f.tid = x.tid; if (!window.ASE_MODE && x.a && !p.ase) f.ase = x.a; if (!p.loc) f.loc = x.c.loc || ''; await papSet(p.id, f);
      /* la autorización firmada pasa a los papeles de la propiedad: es la misma, no una copia */
      C = carp(q); h = pplDe(C); X = Object.keys(p.F || {}).filter(function (id) { return p.F[id].p === 'aut' && !p.F[id].z; }); if (h && h.tid && X.length) { try { await legLee(h, 1); var D = (h.get() || {}).docs || []; await h.set({ docs: D.concat(X.filter(function (id) { return !D.some(function (y) { return y.id === id; }); }).map(function (id) { var y = p.F[id]; return { id: id, n: y.n, t: 'aut', nom: y.nom, kb: y.kb, f: new Date().toISOString(), por: y.por }; })) }); pplCopia(h); } catch (e) { console.error(e); } }
      toast('Asignada a ' + dirCorta(x.d) + '.'); docModal(q); return;
    }
    var r = x.r, k = await papTraeRes(r); if (k && k.id !== p.id && !k._n) { /* ya tenía carpeta: lo de esta se suma y queda una sola */
      var H = Object.assign({}, p.H); (p.L || []).forEach(function (l) { H[[l.m, l.f, l.t.slice(0, 10)].join('|')] = l; }); await papSet(k.id, { V: Object.assign({}, p.V, k.V), S: Object.assign({}, p.S, k.S), H: H, F: p.F || {}, E: p.E || {} }); if (!((k.P || {}).v || []).length && !((k.P || {}).c || []).length && p.P) await carpSet(window.ASE_MODE ? { c: 'papeles', id: k.id } : { c: 'reservas', id: r.id }, { P: p.P }); pasPasa(k); await papBorra(p.id); q = { c: 'papeles', id: k.id };
    } else { f = { res: r.id, tid: x.tid || p.tid || null, g: 'reserva' }; if (!window.ASE_MODE) { gUpd('reservas', r.id, r.partes ? { papel: p.id } : { papel: p.id, partes: jc(p.P) }); f.ases = papDatos(r).ases; } else if (((p.P || {}).v || []).length || ((p.P || {}).c || []).length) f.Pa = 1; await papSet(p.id, f); papCuadra(); }
    toast('Asignada a la reserva de ' + dirCorta(x.d) + '.'); docModal(window.ASE_MODE ? q : { c: 'reservas', id: r.id });
  }
  /* desde la propiedad: si tiene una reserva en marcha, sus pasos; si no, la autorización */
  async function docDeProp(p) {
    try { await papCarga(); } catch (e) {} var r = G.reservas.filter(function (x) { return rActive(x) && x.tokko && String(x.tokko.id != null ? x.tokko.id : x.tokko) === String(p.tid); })[0]; if (r) { docModal({ c: 'reservas', id: r.id }); return; }
    var ya = PAP.L.filter(function (x) { return +x.tid === +p.tid && !papPas(x); }).sort(function (a, b) { return (b.g !== 'autorizacion') - (a.g !== 'autorizacion') || (a.u < b.u ? 1 : -1); })[0]; if (ya) { docModal({ c: 'papeles', id: ya.id }); return; }
    var v = capVenta(p) || (p.ops || [])[0] || {}, it = listFind('localidades', p.loc), id = papCrea({ g: 'autorizacion', op: /alq/i.test(v.op || '') ? 'alquiler' : /temp/i.test(v.op || '') ? 'temporario' : 'venta', dir: dirLimpia(p.dir || p.titulo), loc: it ? it.n : p.loc || '', z: (it && it.juris) || jurisDe(p.loc), f: 'Escritura', tid: p.tid, pr: v.precio || null, mon: v.mon || '', ase: window.ASE_MODE ? window.ASE_MODE.asesorId : capAse(p) || '' }); papTrae(papDe(id)); docModal({ c: 'papeles', id: id });
  }

  /* ----- la sección: las operaciones por un lado, las autorizaciones por otro y los modelos ----- */
  function docLista(aid) {
    var L = []; function sum(q, x) { var C = carp(q); if (!C) return; x.C = C; x.P = pasDe(C); x.s = pasSigue(x.P); x.q = q; x.dir = C.r.propiedad || ''; x.t = [x.t].concat(C.L.map(function (l) { return l.t; }), Object.keys(C.F).map(function (i) { return C.F[i].t || ''; })).sort().pop() || ''; L.push(x); }
    PAP.L.forEach(function (p) { if ((aid && p.ase !== aid && (p.ases || []).indexOf(aid) < 0) || p._n || papPas(p)) return; sum({ c: 'papeles', id: p.id }, { aut: p.g === 'autorizacion' && !p.res, p: p, ase: p.ase, t: p.t || '', vivo: haceD(p.u || p.t || todayStr()) < 120 }); });
    G.reservas.forEach(function (r) { if (aid && (r.asesorIds || []).indexOf(aid) < 0) return; var k = papRes(r), hay = k || (r.docl || []).length; if (!hay && !rActive(r)) return; sum({ c: 'reservas', id: r.id }, { r: r, ase: (r.asesorIds || [])[0], t: (r.creado || r.fecha || '').slice(0, 16), vivo: rActive(r) }); });
    return L.sort(function (a, b) { return a.t < b.t ? 1 : -1; });
  }
  function docFilas(L, aid, au) {
    var re = aid ? gFill : gRenderView, F = gF.docE || 'cur', N = { cur: L.filter(function (x) { return x.vivo; }), fir: L.filter(function (x) { return x.vivo && x.s.h.length; }), ter: L.filter(function (x) { return !x.vivo; }) }, Q = norm(gF.docQ || ''); if (!N[F]) F = 'cur';
    if (!L.length) return [gEmpty(au ? 'Todavía no hay autorizaciones' : 'Todavía no hay operaciones', au ? 'Se completa con lo que ya está cargado de la propiedad y te pide solo lo que falta.' : 'Empezá con la reserva: después vienen la aceptación, la notificación y el refuerzo, cada uno en su paso.', au ? 'Hacer la primera' : 'Hacer una reserva', function () { docNuevo({ g: au ? 'autorizacion' : 'reserva' }); })];
    var V = N[F].filter(function (x) { return !Q || norm([x.dir, x.ase ? aseName(x.ase) : '', x.C.P('v').concat(x.C.P('c')).map(function (y) { return y.n; }).join(' ')].join(' ')).indexOf(Q) >= 0; });
    var ch = el('div', { class: 'pas-ch', role: 'group', 'aria-label': 'Cuáles ver' }, [['cur', 'En curso'], ['fir', 'Falta subir lo firmado'], ['ter', au ? 'Anteriores' : 'Terminadas']].filter(function (c) { return c[0] === 'cur' || N[c[0]].length; }).map(function (c) { return el('button', { type: 'button', class: 'chip' + (F === c[0] ? ' on' : ''), 'aria-pressed': String(F === c[0]), text: c[1] + ' ' + N[c[0]].length, onclick: function () { gF.docE = c[0]; re(); } }); }));
    return [el('div', { class: 'onb-tools una' }, ch, L.length > 6 ? searchBox(gF.docQ, 'Buscar dirección, persona o asesor', function (v) { gF.docQ = v; keepFocusRender(re); }) : null), !V.length ? el('p', { class: 'hint', text: Q ? 'No hay ninguna con esa búsqueda.' : 'No hay ninguna.' }) : el('div', { class: 'cs-list doc-hl' }, V.slice(0, 60).map(function (x) {
      var C = x.C, sue = x.p && !x.p.tid && !x.p.res && !x.p.car, sub = [OPS[C.op], C.op === 'venta' && !x.aut && C.f && C.f !== 'Escritura' ? (DOC_F.filter(function (f) { return f[0] === C.f; })[0] || ['', C.f])[1].toLowerCase() : '', C.z === 'CABA' ? 'CABA' : C.r.localidad || 'Provincia', x.r ? { pendiente: 'pendiente de aceptar', aceptada: 'aceptada', caida: 'caída', rechazada: 'rechazada', cerrada: 'cerrada' }[x.r.estado || 'pendiente'] : sue ? 'sin asignar' : ''].filter(Boolean).join(' · ');
      return el('div', { class: 'cs-row doc-h' }, el('div', { class: 'cs-main' }, el('b', { text: dirCorta(x.dir) || 'Sin dirección' }), el('span', { class: 'cs-prop', text: sub }), el('span', { class: 'pas-li' }, pasMini(x.P), el('span', { class: 'sm' + (x.s.h.length ? ' warn' : ''), text: pasTx(x.P) }))), !aid && x.ase ? el('div', { class: 'lla-a' }, aseAv(x.ase), el('span', {}, el('b', { text: aseName(x.ase) }))) : null,
        el('div', { class: 'cs-acts' }, el('button', { type: 'button', class: 'btn sm-btn', text: 'Abrir', 'aria-label': 'Abrir ' + (dirCorta(x.dir) || 'la carpeta'), onclick: function () { docModal(x.q); } }), (function (N) { if (!N.length) return null; var b = moreBtn(N); b.setAttribute('aria-label', 'Opciones de ' + (dirCorta(x.dir) || 'la carpeta')); return b; })([x.p && !pplSolo() ? { label: x.aut ? 'Asignar a una captación' : 'Asignar a una operación o captación', fn: function () { papAsigna(x.q); } } : null, !aid && x.p && x.p.g === 'reserva' ? { label: 'Cargarla en Reservas', fn: function () { papAReserva(x.p); } } : null, x.r && !aid ? { label: 'Ver la reserva', fn: function () { setView('res'); openRes(x.r.id); } } : null,
          x.p && !pplSolo() ? { label: 'Borrar', danger: true, fn: function () { var nf = Object.keys(x.p.F || {}).filter(function (i) { return !x.p.F[i].z; }); confirmBox('¿Borrar esta carpeta?', 'Se borran los datos cargados para «' + dirCorta(x.dir) + '»' + (nf.length ? ' y ' + (nf.length === 1 ? 'el documento firmado que se subió' : 'los ' + nf.length + ' documentos firmados que se subieron') : '') + '. Los archivos que ya bajaste no cambian.', 'Borrar', true).then(function (ok) { if (!ok) return; nf.forEach(function (i) { if (x.p.F[i].p !== 'aut' || !x.p.tid) carBorrar(Object.assign({ id: i }, x.p.F[i])); }); papBorra(x.p.id).then(re); }); } } : null].filter(Boolean))));
    }))];
  }
  function docCuerpo(aid, T) { var L = docLista(aid); return docFilas(L.filter(function (x) { return !!x.aut === (T === 'aut'); }), aid, T === 'aut'); }
  function docCuenta(tabs, aid) { var L = docLista(aid).filter(function (x) { return x.vivo; }), n = [L.filter(function (x) { return !x.aut; }).length, L.filter(function (x) { return x.aut; }).length, (MODI.L || []).length]; tabs.querySelectorAll('button').forEach(function (b, i) { var s = b.querySelector('.n'); if (!n[i]) { if (s) s.remove(); return; } if (!s) b.append(s = el('span', { class: 'n' })); s.textContent = String(n[i]); }); }
  function docVista(box) {
    var T = /^(op|aut|mod)$/.test(gF.docTab || '') ? gF.docTab : 'op', head = gHead('Documentos', 'Cada operación con sus pasos, de la reserva a la firma. Se arman con los modelos de la oficina y se guardan ya firmados.', [el('button', { type: 'button', class: 'btn primary', onclick: function () { docNuevo(T === 'aut' ? { g: 'autorizacion' } : { g: 'reserva' }); } }, icon('plus', 16), 'Nuevo')]);
    var tabs = pest([['op', 'Operaciones'], ['aut', 'Autorizaciones'], ['mod', 'Modelos']], T, function (k) { gF.docTab = k; gRenderView(); }), cu = el('div', { class: 'tk-pane doc-pane' }, el('p', { class: 'hint', text: 'Cargando…' })); box.replaceChildren(head, tabs, cu);
    Promise.all([modIdx(), papCarga(60)]).then(function () { if (view !== 'doc' || !cu.isConnected) return; docCuenta(tabs, ''); cu.replaceChildren.apply(cu, T === 'mod' ? modVista() : docCuerpo('', T)); }).catch(function (e) { console.error(e); cu.replaceChildren(el('p', { class: 'hint err', text: 'No se pudo leer. Revisá la conexión y probá de nuevo.' })); });
  }
  function aseDocTab(a) {
    var T = gF.docTab === 'aut' ? 'aut' : 'op', cu = el('div', { class: 'g-pane con-pane doc-pane' }, el('p', { class: 'hint', text: 'Cargando…' })); gBody([cu]); if (!docAseOn()) { cu.replaceChildren(el('p', { class: 'hint', text: 'La oficina todavía no habilitó esta sección.' })); return; }
    var top = el('div', { class: 'tk-act' }, el('div', {}, el('b', { text: 'Reservas, contratos y autorizaciones' }), el('span', { class: 'sm', text: 'Se completan con lo que ya está cargado. Cuando vuelven firmados, los subís en su paso.' })), el('button', { type: 'button', class: 'btn primary', onclick: function () { docNuevo(T === 'aut' ? { g: 'autorizacion' } : { g: 'reserva' }); } }, icon('plus', 16), 'Nuevo')), tabs = pest([['op', 'Operaciones'], ['aut', 'Autorizaciones']], T, function (k) { gF.docTab = k; gFill(); });
    Promise.all([modIdx(), papCarga(60)]).then(function () { if (!(gOpen && gOpen.tab === 'doc')) return; docCuenta(tabs, a.id); cu.replaceChildren.apply(cu, [top, tabs].concat(docCuerpo(a.id, T))); }).catch(function (e) { console.error(e); cu.replaceChildren(top, el('p', { class: 'hint err', text: 'No se pudo leer. Revisá la conexión y probá de nuevo.' })); });
  }

  /* ----- los modelos, en el mismo orden que los pasos ----- */
  function modVista() {
    var Q = norm(gF.modQ || ''), Z = gF.modZ || '', O = gF.modO || 'venta', TI = [['venta', 'Venta'], ['alquiler', 'Alquiler'], ['temporario', 'Temporario'], ['aut', 'Autorizaciones'], ['otros', 'Otros']];
    var L = MODI.L.filter(function (x) { return (!Z || (x.z || '') === (Z === 'todas' ? '' : Z)) && (!Q || norm(x.n + ' ' + (x.s || '') + ' ' + docGn(x.g) + ' ' + (x.op || []).map(function (o) { return OPS[o]; }).join(' ')).indexOf(Q) >= 0); });
    function nd(x) { return x.nd === 2 ? '2 o más dueños' : x.nd === 1 ? '1 dueño' : ''; }
    function fila(x) { return el('div', { class: 'par-p doc-r' }, el('div', {}, el('b', { text: x.n }), el('span', { class: 'sm', text: [x.z === 'CABA' ? 'CABA' : x.z === 'PBA' ? 'Provincia' : 'CABA y Provincia', nd(x), x.t ? 'cambiado el ' + dmy(x.t.slice(0, 10)) : ''].filter(Boolean).join(' · ') })), el('button', { type: 'button', class: 'btn sm-btn', onclick: function () { modBaja(x); } }, icon('baja', 15), 'Word'), moreBtn([{ label: 'Ver cómo queda', fn: function () { modMuestra(x); } }, { label: 'Reemplazar por otro Word', fn: function () { modSube(x); } }, { label: 'Cambiar nombre y uso', fn: function () { modEdita(x); } }, { sep: true }, { label: 'Borrar', danger: true, fn: function () { confirmBox('¿Borrar el modelo?', '«' + x.n + '» deja de estar disponible para todos.', 'Borrar', true).then(function (ok) { if (!ok) return; modGuarda(function () { MODI.L = MODI.L.filter(function (y) { return y.id !== x.id; }); }).then(function () { delete MODI.D[x.id]; if (gDb) gDb.collection('modelos').doc(x.id).delete(); gRenderView(); }, modFalla); }); } }])); }
    function de(x) { var f = [].concat(x.f || []); return x.g === 'autorizacion' || (x.g === 'dj' && (x.op || []).indexOf('venta') >= 0) ? 'aut' : f.indexOf('Fondo de comercio') >= 0 || x.g === 'otros' ? 'otros' : null; } function en(x, o) { var d = de(x); return d ? d === o : (x.op || []).indexOf(o) >= 0; }
    var us = {}, n = 0, S = []; function sec(t, A, num) { A = A.filter(function (x) { return !us[x.id]; }).sort(modOrd); A.forEach(function (x) { us[x.id] = 1; }); if (A.length) S.push(el('section', { class: 'g-sec' }, el('h3', { class: 'g-sec-h pas-h' }, num ? el('span', { class: 'pas-n', 'aria-hidden': 'true', text: String(num) }) : null, t + ' (' + A.length + ')'), el('div', { class: 'doc-ls' }, A.map(fila)))); }
    var B = Q ? L : L.filter(function (x) { return en(x, O); }), K = O === 'venta' ? ['res', 'ace', 'not', 'ref', 'nre', 'bol'] : ['res', 'ace', 'ctr'];
    if (Q) sec('Encontrados', B); else if (O === 'aut') { sec('Autorización de venta', B.filter(function (x) { return x.g === 'autorizacion' && (x.op || []).indexOf('venta') >= 0; }), 0); sec('Autorización de alquiler', B.filter(function (x) { return x.g === 'autorizacion'; })); sec('Declaraciones juradas', B); } else if (O === 'otros') sec('Otros', B); else {
      K.forEach(function (k) { sec(O === 'venta' ? PSO[k].t : k === 'ctr' ? 'Contrato' : PSO[k].a || PSO[k].t, B.filter(function (x) { return PSO[k].re.test(x.id) || (PSO[k].g && x.g === PSO[k].g && !PAS_CON.test(x.id)); }), ++n); });
      sec('Si el vendedor hace una contraoferta', B.filter(function (x) { return /contraoferta/.test(x.id); })); sec('Si la operación se cae', B.filter(function (x) { return x.g === 'caida'; })); sec('Según el caso', B);
    }
    var bar = el('div', { class: 'onb-tools una' }, searchBox(gF.modQ, 'Buscar un modelo', function (v) { gF.modQ = v; keepFocusRender(gRenderView); }), selectEl('Jurisdicción', [['', 'Todas'], ['CABA', 'CABA'], ['PBA', 'Provincia'], ['todas', 'Sirven para las dos']], Z, function (v) { gF.modZ = v; gRenderView(); }), el('button', { type: 'button', class: 'btn', onclick: function () { modSube(); } }, icon('plus', 15), 'Subir'), moreBtn([MODI.L.length ? { label: 'Bajar todos (.zip)', fn: modTodos } : null, { label: 'Aclaración de Contractia', fn: modLey }, { label: 'Cómo se marca un modelo', fn: modAyuda }]));
    var ch = MODI.L.length && !Q ? el('div', { class: 'pas-ch', role: 'group', 'aria-label': 'Para qué' }, TI.filter(function (t) { return L.some(function (x) { return en(x, t[0]); }); }).map(function (t) { return el('button', { type: 'button', class: 'chip' + (O === t[0] ? ' on' : ''), 'aria-pressed': String(O === t[0]), text: t[1], onclick: function () { gF.modO = t[0]; gRenderView(); } }); })) : null;
    return [bar, ch, docLlave(), !MODI.L.length ? el('p', { class: 'hint', text: 'Subí los Word de la oficina con las marcas puestas. Podés elegir varios juntos o un .zip.' }) : !S.length ? el('p', { class: 'hint', text: Q ? 'No hay modelos con esa búsqueda.' : 'No hay modelos de este tipo.' }) : null].concat(S).filter(Boolean);
  }

  /* lo que necesita el asesor para armar los documentos de una reserva que cargó la oficina */
  buildPortal = (function (o) { return function (a) { var P = o.apply(this, arguments); (P.reservas || []).forEach(function (x) { var r = gGet('reservas', x.id); if (!r) return; ['pago', 'juris', 'alqMes', 'meses'].forEach(function (k) { if (r[k] != null && r[k] !== '') x[k] = r[k]; }); if ((r.asesorIds || []).length > 1) x.con = r.asesorIds.slice(); }); return P; }; })(buildPortal);

  /* ----- en la reserva y en «Mis operaciones»: en qué paso está ----- */
  function pasLinea(q) { var C = carp(q); if (!C) return null; var P = pasDe(C); return el('div', { class: 'pas-li' }, pasMini(P), el('span', { class: 'sm' + (pasSigue(P).h.length ? ' warn' : ''), text: pasTx(P) })); }
  function pasEnRes() { document.querySelectorAll('[data-pas]').forEach(function (n) { var r = gGet('reservas', n.getAttribute('data-pas')); if (!r) return; Promise.all([modIdx(), papTraeRes(r)]).then(function () { if (!n.isConnected || !MODI.L.length) return; var l = pasLinea({ c: 'reservas', id: r.id }); n.replaceChildren(l || ''); }).catch(function (e) { console.warn('Documentos', e); }); }); }
  parSec = (function (o) { return function (d, set) { var s = o.apply(this, arguments); if (!d.id || !gGet('reservas', d.id) || window.ASE_MODE) return s; var n = el('div', { class: 'pas-res', 'data-pas': d.id }), h = s.querySelector('.par-g'); if (h) h.before(n); setTimeout(pasEnRes, 60); return s; }; })(parSec);
  aseOps = (function (o) { return function (a) {
    var r = o.apply(this, arguments); try {
      if (!window.ASE_MODE || !docAseOn()) return r; var L = G.reservas.filter(function (x) { return rActive(x) && (x.asesorIds || []).indexOf(a.id) >= 0; }), P = document.querySelector('#gpBody .g-pane'); if (!L.length || !P) return r;
      P.prepend(el('section', { class: 'g-sec g-card pas-mis' }, el('h3', { class: 'g-sec-h', text: 'Documentos de tus operaciones' }), L.map(function (x) { return el('div', { class: 'pas-mo' }, el('div', {}, el('b', { text: dirCorta(x.propiedad || '') || 'Sin dirección' }), el('div', { 'data-pas': x.id })), el('button', { type: 'button', class: 'btn sm-btn', text: 'Abrir', 'aria-label': 'Abrir los documentos de ' + dirCorta(x.propiedad || ''), onclick: function () { docModal({ c: 'reservas', id: x.id }); } })); }))); pasEnRes();
    } catch (e) { console.error(e); } return r;
  }; })(aseOps);

  /* ----- dos opciones que no estaban en los Word de la oficina: se suman a las reservas que no las traen -----
     Si se baja el modelo, ya vienen adentro: ahí se corrige el texto y se vuelve a subir. */
  var MAS_T = {
    'reserva previa': { v: 'Las partes dejan sin efecto, de común acuerdo, la reserva suscripta por **EL INMUEBLE** con fecha {{fecha reserva previa|____________}}, siendo la presente la única que rige la operación. La suma entregada con aquella reserva es la misma que se consigna en la presente, a la que queda aplicada, por lo que **EL PROFESIONAL** no recibe una nueva suma de dinero y el recibo anterior queda reemplazado por este.', a: 'Las partes dejan sin efecto, de común acuerdo, la reserva suscripta por el mismo inmueble con fecha {{fecha reserva previa|____________}}, siendo la presente la única que rige. La suma entregada con aquella reserva es la misma que se consigna en la presente, a la que queda aplicada, por lo que no se recibe una nueva suma de dinero y el recibo anterior queda reemplazado por este' },
    'con inquilino': { v: 'Se deja establecido que la presente operación es Ad-Referéndum de la desocupación de **EL INMUEBLE** por parte de su actual inquilino, es decir que, de no encontrarse desocupado dentro del plazo establecido para la presente operación, cualquiera de las partes podrá rescindirla sin punitorio alguno, no quedando nada que reclamar entre las partes, pudiendo **EL RESERVANTE** retirar los montos entregados en concepto de reserva y/o refuerzo sin punitorio ni deducción alguna dentro de las 72 hs hábiles de dicha rescisión.', a: 'La presente reserva es Ad-Referéndum de la desocupación del inmueble por parte de su actual inquilino: de no encontrarse desocupado para la fecha de firma del contrato, cualquiera de las partes podrá dejarla sin efecto sin punitorio alguno, y EL OFERENTE podrá retirar la suma entregada, sin deducción alguna, dentro de las 72 hs hábiles' }
  };
  function modSuma(F, x) {
    try {
      if (!x || x.g !== 'reserva' || !F['word/document.xml']) return F; var tx = new TextDecoder().decode(F['word/document.xml']); if (tx.indexOf('{{?reserva previa}}') >= 0) return F;
      var f = [].concat(x.f || []), K = f.indexOf('Fondo de comercio') >= 0 || f.indexOf('Emprendimiento') >= 0 ? ['reserva previa'] : Object.keys(MAS_T), d = xmlLee(tx), P = wTodos(d, 'p').filter(function (p) { return /\{\{\??observaciones/.test(p.textContent); }), p = P.filter(function (y) { return y.textContent.indexOf('{{?observaciones}}') === 0; })[0], hubo = 0;
      if (p) { /* venta: un párrafo para cada una, igual a los demás */
        var r0 = wHijos(p, 'r').filter(function (r) { return r.textContent; })[0]; K.forEach(function (k) {
          var n = p.cloneNode(true); wHijos(n).forEach(function (c) { if (c.localName !== 'pPr') n.removeChild(c); }); ('{{?' + k + '}}' + MAS_T[k].v + ' -').split('**').forEach(function (t, i) { if (!t) return; var r = r0.cloneNode(true), pr = wHijo(r, 'rPr'), T = wHijos(r, 't'); T.slice(1).forEach(function (y) { r.removeChild(y); }); T[0].textContent = t; T[0].setAttributeNS(XSPN, 'xml:space', 'preserve'); if (i % 2) { if (!pr) { pr = d.createElementNS(WNS, 'w:rPr'); r.insertBefore(pr, r.firstChild); } if (!wHijo(pr, 'b')) { var b = d.createElementNS(WNS, 'w:b'), an = wHijos(pr).filter(function (c) { return /^(rStyle|rFonts)$/.test(c.localName); }).pop(); pr.insertBefore(b, an ? an.nextSibling : pr.firstChild); } } n.appendChild(r); }); p.parentNode.insertBefore(n, p); hubo = 1;
        });
      } else P.forEach(function (y) { /* alquiler: a continuación de las observaciones, en el mismo párrafo */
        if (hubo) return; wTodos(y, 't').forEach(function (t) { var m = /\{\{(observaciones[^|}]*)(\|[^}]*)?\}\}\s*\.?/.exec(t.textContent); if (!m || hubo) return; var pt = /\.$/.test(m[0]); t.textContent = t.textContent.replace(m[0], K.map(function (k) { return '{{?' + k + '}}' + MAS_T[k].a + '. {{/?}}'; }).join('') + '{{?linea obs}}' + m[0] + '{{/?}}'); t.setAttributeNS(XSPN, 'xml:space', 'preserve'); hubo = 1; if (!pt) console.warn('modelo: sin punto después de las observaciones', x.id); });
      });
      if (hubo) { F['word/document.xml'] = xmlHace(d); delete F._scan; }
    } catch (e) { console.error('modelo', e); } return F;
  }
