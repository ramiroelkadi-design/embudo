  /* ===================== Oportunidades: una ficha por cada cliente que busca y por cada propietario =====================
     El que busca está en «actividad» (tipo «busqueda») y el propietario en «prelistings». La ficha (28_oportficha.js) junta qué busca o qué vende, lo que
     se habló, las propiedades que se le pasaron, las tasaciones y los archivos. Acá están la historia, lo que se anota y la lista.
     Historia («hist»): {id, f: día, t: día y hora, k: qué fue, txt, por}. Lo anotado antes de que existiera «k» se reconoce por el texto.
     Además: proxQ (para qué es el próximo contacto), props (propiedades y qué dijo), tass (tasaciones), arch (archivos y links), reuH (hora de la reunión). */
  OPO_EC = { nueva: 'Nueva', enviando: 'Enviándole propiedades', visitando: 'Visitando', negociando: 'Negociando / ofertó', reservo: 'Reservó con nosotros', futuro: 'A futuro (todavía no busca)', pausa: 'En pausa', referido: 'Referido a otra oficina', afuera: 'Compró por otro lado', baja: 'Descartada' };
  OPO_EV = { contactar: 'Dueño directo, para contactar', interes: 'Interesado, coordinar la reunión', agendado: 'Reunión agendada', reunion: 'Nos reunimos, falta la tasación', tasacion: 'Tasación presentada', negociando: 'Negociando condiciones', captada: 'Captada', futuro: 'Venta a futuro (sucesión, mudanza…)', no: 'No aceptó (seguimiento)', pausa: 'En pausa (papeles, sucesión…)', referido: 'Referido a otra oficina', baja: 'Descartada' };
  var OPO_VIA = { c: [['nueva', 'Nueva'], ['enviando', 'Enviando opciones'], ['visitando', 'Visitando'], ['negociando', 'Negociando'], ['reservo', 'Reservó']],
    v: [['interes', 'Coordinar reunión'], ['agendado', 'Reunión agendada'], ['reunion', 'Falta la tasación'], ['tasacion', 'Tasación presentada'], ['negociando', 'Negociando'], ['captada', 'Captada']] };
  var OPX = { todo: '', y: null, pila: [] }, OPB = { k: '' };   /* qué historia se ve entera, dónde estaba la lista y las fichas de las que se vino · lo que se está escribiendo */
  function opoEtN(x, e) { e = e || x.etapa; return x.lado === 'c' && x.op === 'alquiler' && e === 'afuera' ? 'Alquiló por otro lado' : (x.lado === 'c' ? OPO_EC : OPO_EV)[e] || e; }
  function opoTag(x) { return el('span', { class: 'tag ' + (x.lado === 'c' ? 'blue' : 'plain') + ' opo-lt', text: x.lado === 'c' ? (x.op === 'alquiler' ? 'Busca alquilar' : 'Busca comprar') : x.op === 'alquiler' ? 'Pone en alquiler' : 'Vende' }); }

  /* ---------- un renglón igual para los dos ---------- */
  opoRows = function (aid) {
    var L = [];
    G.actividad.forEach(function (b) {
      if (b.tipo !== 'busqueda' || (aid && b.ase !== aid)) return;
      L.push({ src: 'actividad', r: b, id: b.id, ase: b.ase, lado: 'c', op: b.op === 'alquiler' ? 'alquiler' : 'compra', tprop: opoTipoKey(b.tprop), quien: b.quien || 'Sin nombre', tel: b.tel || '',
        desc: [b.tprop, b.amb, b.zona, b.pres ? 'hasta ' + money(b.pres, b.presMon || 'U$S') : ''].filter(Boolean).join(' · '), etapa: b.etapa || { act: 'nueva', comp: 'reservo', afuera: 'afuera', pausa: 'pausa', baja: 'baja' }[b.estado || 'act'] || 'nueva', prio: b.prio || 'media', envio: b.envio || 'pend', proximo: b.proximo || '', ultimo: b.ultimo || '', fecha: b.fecha });
    });
    G.prelistings.forEach(function (p) {
      if (aid && p.ase !== aid) return; var tv = preValTxt(p);
      L.push({ src: 'prelistings', r: p, id: p.id, ase: p.ase, lado: 'v', op: p.op === 'alquiler' ? 'alquiler' : 'venta', tprop: p.tprop || '', quien: p.propietario || (p.dir ? 'Propietario de ' + dirCorta(p.dir) : 'Sin nombre'), tel: p.tel || '',
        desc: [p.dir ? dirCorta(p.dir) : '', p.loc, p.pide ? 'pide ' + money(p.pide, p.pideMon || 'U$S') : '', tv ? 'tasada en ' + tv.replace(/ \(.*$/, '') : '', p.etapa === 'no' || p.resultado === 'no' ? (PRE_MOT[p.motivo] || [''])[0].toLowerCase() : ''].filter(Boolean).join(' · '), etapa: p.etapa || { seg: 'tasacion', cap: 'captada', no: 'no', baja: 'baja' }[p.resultado || 'seg'] || 'tasacion', prio: p.prio || 'media', envio: 'na', proximo: p.proximo || '', ultimo: p.ultimo || '', fecha: p.fecha });
    });
    return L;
  };
  function opoDe(src, id) { return opoRows().filter(function (x) { return x.src === src && x.id === id; })[0] || null; }
  function opoYa(x) { return opoDe(x.src, x.id) || x; }
  /* la misma persona, por el teléfono o porque está unida al mismo cliente (50_clientes.js): puede comprar y vender a la vez */
  function opoMisma(aid, tel, id, de) {
    var k = relTelK(tel), R = opoRows(aid), r = de || (id && (R.filter(function (x) { return x.id === id; })[0] || {}).r) || {}; if (!k && !r.rel && !r.per) return [];
    return R.filter(function (x) { return x.id !== id && ((k && relTelK(x.tel) === k) || (r.rel && x.r.rel === r.rel) || (r.per && x.r.per === r.per)); });
  }

  /* ---------- guardar, con «Deshacer» ---------- */
  function opoPon(x, f, msg, mas) {
    var r = gGet(x.src, x.id), a = {}; if (!r || !diaPuede()) return false; var S = vinCambio(x, r, f), vu = null;
    Object.keys(f).forEach(function (k) { a[k] = r[k] === undefined ? (Array.isArray(f[k]) ? [] : '') : r[k]; }); gUpd(x.src, x.id, f); if (S) vu = vinLleva(S);
    if (msg) undoToast(msg, function () { gUpd(x.src, x.id, a); if (vu) vu(); if (mas) mas(); diaRepinta(); }); diaRepinta(); return true;
  }
  opoGuardar = function (x, f) {
    var r = gGet(x.src, x.id) || x.r, hoy = todayStr(), d = Object.assign({}, f), e = d.etapa, nota = d.nota_ || ''; delete d.nota_;
    if (e) {
      if (x.lado === 'c') { d.estado = { reservo: 'comp', afuera: 'afuera', pausa: 'pausa', futuro: 'pausa', referido: 'pausa', baja: 'baja' }[e] || 'act'; if (r.estado !== d.estado) d.estadoEl = hoy; }
      else { d.resultado = { captada: 'cap', no: 'no', baja: 'baja' }[e] || 'seg'; if (e === 'no' && !d.motivo && !r.motivo) d.motivo = 'otro'; }
      if (OPO_CERR[e]) { d.proximo = ''; d.proxQ = ''; } else if (!('proximo' in d) && !r.proximo) d.proximo = addDaysStr(hoy, { no: 60, pausa: 90, futuro: 90, referido: 30 }[e] || 7);
      d.hist = opoSuma(r, 'e', 'Etapa: ' + opoEtN(x, e) + (nota ? '. ' + nota : ''));
    }
    if ('proximo' in d && d.proximo !== r.proximo) d.recMail = '';
    var p = 'proximo' in d ? d.proximo : r.proximo, m = !e ? '' : e === 'reservo' ? '¡Bien! Avisale a la oficina para cargar la reserva.' : e === 'captada' ? '¡Bien! La vas a ver en Captaciones cuando esté publicada.' : OPO_CERR[e] ? 'Pasó a «Cerradas».' : 'Pasó a «' + opoEtN(x, e) + '».' + (p ? ' Te lo recordamos ' + relElDia(p) + '.' : '');
    return opoPon(x, d, m);
  };

  /* ---------- la historia ---------- */
  var OPH_T = { h: 'Hablaron', r: 'Se vieron', w: 'Le escribió', l: 'Lo llamó', s: 'No contestó', n: 'Nota' }, OPH_V = { 'Hablaron': 'h', 'Contacto': 'h', 'Le escribió': 'w', 'Ya le respondió': 'w', 'Lo llamó': 'l', 'No contestó': 's' };
  var OPH_I = { h: 'phone', r: 'users', w: 'chat', l: 'phone', s: 'x', n: 'edit', e: 'flag', p: 'send', g: 'home', v: 'calendar', t: 'calc', a: 'papel', c: 'inbox', o: 'plus' };
  function opoK(h) { return h.k || OPH_V[h.txt] || (/^(Etapa: |Pasó a «)/.test(h.txt || '') ? 'e' : /^Viene de /.test(h.txt || '') ? 'o' : 'h'); }
  function opoSuma(r, k, txt, ex) { return (r.hist || []).concat([Object.assign({ id: uid(), f: todayStr(), t: isoLoc(), k: k, txt: String(txt || OPH_T[k] || '').slice(0, 3000), por: meNameSafe() }, ex || {})]).slice(-300); }
  function opoHora(iso) { return iso ? (/Z$/.test(iso) ? isoLoc(new Date(iso)) : String(iso).slice(0, 16)) : ''; }
  /* las visitas de esa persona, se hayan agendado desde acá o desde una consulta */
  function opoVisitas(x) {
    if (x.lado !== 'c') return []; var k = relTelK(x.tel), n = norm(x.r.quien || '');
    return G.actividad.filter(function (v) { return v.tipo === 'visita' && v.ase === x.ase && (v.opo ? v.opo === x.id : (k && relTelK(v.tel) === k) || (n.indexOf(' ') > 0 && norm(v.quien || '') === n)); });
  }
  function opoVisTx(v) { return v.res && v.res !== 'pend' ? ACT_T.visita.res[v.res] || '' : ''; }
  function opoHistoria(x, corto) {
    var r = x.r, L = [], ori = false, reu = {};
    (r.hist || []).forEach(function (h, i) {
      var k = opoK(h), t = String(h.txt || ''), b = OPH_T[k] || ''; if (k === 'o') ori = true; if (k === 'r') reu[h.f] = 1;
      if (k === 'e') { b = t.replace(/^Etapa: /, 'Pasó a: ').replace(/^Pasó a «(.*)»$/, 'Pasó a: $1'); t = ''; if (b.indexOf('. ') > 0) { t = b.slice(b.indexOf('. ') + 2); b = b.slice(0, b.indexOf('. ')); } } else if (k === 'o') { b = t; t = ''; } else if (k === 'p') { b = 'Le mandó ' + ((h.n || 1) > 1 ? h.n + ' propiedades' : 'una propiedad'); } else if (OPH_V[t] === k || t === OPH_T[k]) t = '';
      L.push({ t: h.t || h.f + 'T00:00', f: h.f, k: k, b: b, s: t, por: h.por || '', h: h, i: i });
    });
    opoVisitas(x).forEach(function (v) { var q = visCuando(v), pend = visPend(v), pas = q && q < new Date(); L.push({ t: v.fecha + 'T' + (v.hora || '12:00'), f: v.fecha, k: 'v', b: (pend ? (pas ? 'Visita a ' : 'Visita agendada: ') : v.res === 'susp' ? 'No se hizo la visita a ' : 'Visitó ') + v.prop, s: [pend && !pas ? 'a las ' + v.hora : v.res === 'susp' ? '' : opoVisTx(v), v.nota].filter(Boolean).join('. '), pend: pend && !pas, btn: pend ? (pas ? 'Contar cómo salió' : 'Cambiar') : '', fn: function () { if (pas) visRes(v); else visForm(x.ase, null, v); } }); });
    if (corto) return L.sort(opoOrd);
    (r.props || []).forEach(function (p) { if (p.s && p.st) L.push({ t: p.st + 'T23:00', f: p.st, k: 'g', b: (p.s === 'si' ? 'Le gustó ' : 'No le cierra ') + p.d, s: p.m || '' }); });
    opoTass(r).forEach(function (t) { var v = null; try { v = tasCalc(t).valorF; } catch (e) {} var c = opoHora(t.creado); L.push({ t: c, f: c.slice(0, 10), k: 't', b: 'Tasación' + ((t.s || {}).dir ? ' de ' + dirCorta(t.s.dir) : ''), s: v ? usd(v) : 'Todavía sin valor', btn: 'Abrir', fn: function () { opoTasAbre(x, t.id); } }); });
    (r.arch || []).forEach(function (y) { L.push({ t: opoHora(y.f), f: opoHora(y.f).slice(0, 10), k: 'a', b: (y.u ? 'Link' : 'Archivo') + ': ' + (y.nom || 'sin nombre'), s: y.val ? 'Valor: ' + money(y.val, y.mon) : '', por: y.por || '', btn: 'Ver', fn: function () { opoArchVer(y); } }); });
    if (x.lado === 'v' && !preSin(r) && r.fecha && r.fecha <= todayStr() && !reu[r.fecha] && x.etapa !== 'agendado' && !r.auto) L.push({ t: r.fecha + 'T09:00', f: r.fecha, k: 'r', b: 'Primera reunión', s: '' });
    var co = r.cons && consAll().filter(function (c) { return c.id === r.cons && (!r.consDoc || c.doc === r.consDoc); })[0];
    if (co) { L.push({ t: opoHora(co.f), f: String(co.f).slice(0, 10), k: 'c', b: 'Consultó' + (co.d ? ' por ' + dirPub(co.d) : '') + ((co.p || [])[0] ? ' en ' + cpNom(co.p[0]) : ''), s: co.msg ? '«' + co.msg + '»' : '' }); if ((co.mi || {}).n) L.push({ t: opoHora(co.f), f: String(co.f).slice(0, 10), k: 'n', b: 'Nota de la consulta', s: co.mi.n }); }
    if (!ori && r.creado) L.push({ t: opoHora(r.creado), f: opoHora(r.creado).slice(0, 10), k: 'o', b: r.src === 'dueno' ? 'Dueño directo guardado de un aviso' : r.auto ? 'Entró desde su tasación' : co ? 'Entró desde su consulta' : 'Cargada en Oportunidades', s: '', por: r.creadoPor || '' });
    return L.sort(opoOrd);
  }
  /* hablaron o se vieron: cuenta como último contacto */
  function opoHablo(h) { return /^[hr]$/.test(opoK(h)); }
  function opoOrd(a, b) { return a.t === b.t ? (b.i || 0) - (a.i || 0) : a.t < b.t ? 1 : -1; }
  /* lo último que pasó, para la lista: ni los cambios de etapa ni lo que todavía no fue */
  function opoUlt(x) { return opoHistoria(x, 1).filter(function (h) { return !/^[eo]$/.test(h.k) && !h.pend; })[0] || null; }
  function opoUltTx(u) { return [/^[hn]$/.test(u.k) && u.s ? '' : u.b, u.s].filter(Boolean).join(': '); }
  function opoFe(f) { var n = haceD(f); return n < -1 ? relElDia(f).replace(/^el /, '') : n === -1 ? 'mañana' : n === 0 ? 'hoy' : n === 1 ? 'ayer' : n < 7 ? 'hace ' + n + ' días' : relFecha(f); }

  /* ---------- anotar qué pasó. q: h hablaron, r se vieron, w le escribió, l lo llamó, s no contestó, n nota · p: cuándo vuelve (null = como estaba) ---------- */
  function opoAnota(x, q, o) {
    if (!diaPuede()) return false; x = opoYa(x); o = o || {}; var r = gGet(x.src, x.id), hoy = todayStr(), fe = o.f || hoy, v = x.lado === 'v', f = {}, ac = '', sin = v && /^(contactar|interes|agendado)$/.test(x.etapa); if (!r) return false;
    /* una reunión suma en «Tu semana»: la primera con un propietario es el prelisting; las demás, una reunión cara a cara */
    if (q === 'r' && !sin) { ac = gNewId('actividad'); gSet('actividad', ac, { tipo: 'cac', ase: x.ase, fecha: fe, quien: x.quien, con: v ? 'prop' : 'comp', nota: '', opo: x.id, creado: new Date().toISOString(), creadoPor: meNameSafe() }); }
    f.hist = opoSuma(r, q, String(o.txt || '').trim(), Object.assign(fe === hoy ? {} : { f: fe, t: fe + 'T12:00' }, ac ? { ac: ac } : {}));
    if (q !== 'n' && fe >= (r.ultimo || '')) f.ultimo = fe;
    if (o.p != null) { f.proximo = o.p; f.proxQ = o.p ? String(o.pm || '').trim().slice(0, 120) : ''; f.recMail = ''; }
    if (q === 'r' && sin) { f.etapa = 'reunion'; f.resultado = 'seg'; f.fecha = fe; } else if (q === 'h' && x.etapa === 'contactar') { f.etapa = 'interes'; f.resultado = 'seg'; }
    var p = o.p != null ? o.p : r.proximo, m = { h: 'Anotado: hablaron.', r: 'Anotado: se vieron.', w: 'Anotado: le escribiste.', l: 'Anotado: lo llamaste.', s: 'Anotado: no contestó.', n: 'Nota guardada.' }[q] + (p && p >= hoy && opoAbierta(x) ? ' Te lo recordamos ' + relElDia(p) + '.' : '');
    return opoPon(x, f, o.callado ? '' : m, ac ? function () { gDel('actividad', ac); } : null);
  }
  /* a quien ya habló con vos en el último mes y medio no hace falta presentarse otra vez */
  function opoHola(x, n) { var ya = ((x.r || {}).hist || []).some(function (h) { return /^[hrwp]$/.test(opoK(h)) && haceD(h.f) <= 45; }); return 'Hola' + (n ? ' ' + n : '') + (ya ? '. ' : ', soy ' + segYo() + ', de Coldwell Banker Juntos. '); }
  function opoMsgWa(x) { return x.r.reuH && x.etapa === 'agendado' && x.r.fecha >= todayStr() ? visMsg(opoReuV(x), 'conf') : x.lado === 'v' ? segMsgDue(x) : segMsgBus(x); }
  function opoReuV(x) { return { quien: x.r.propietario, fecha: x.r.fecha, hora: x.r.reuH, prop: dirCorta(x.r.dir || '') || 'la propiedad', ase: x.ase, tel: x.tel }; }
  function opoWa(x, cls, solo) {
    var u = x.tel && window.ASE_MODE ? waLink(x.tel, opoMsgWa(x)) : null; if (!u) return null; /* al cliente le escribe solo su asesor */
    return el('a', { class: cls, href: u, target: '_blank', rel: 'noopener', 'aria-label': 'Escribirle a ' + x.quien + ' por WhatsApp', title: solo ? 'WhatsApp' : null, onclick: function () { if (window.ASE_MODE && !aseLive()) return; setTimeout(function () { var y = opoYa(x), hoy = todayStr(); opoAnota(y, 'w', y.proximo > hoy ? {} : { p: addDaysStr(hoy, 3), pm: y.r.proxQ || '' }); }, 60); } }, icon('chat', 17), solo ? null : 'WhatsApp');
  }
  function opoTel(x, cls, solo) { var t = String(x.tel || '').replace(/[^\d+]/g, ''); return t.length < 6 || !window.ASE_MODE ? null : el('a', { class: cls, href: 'tel:' + t, 'aria-label': 'Llamar a ' + x.quien, title: solo ? 'Llamar' : null, onclick: function () { if (window.ASE_MODE && !aseLive()) return; setTimeout(function () { opoAnotar(x); }, 500); } }, icon('phone', 16), solo ? null : 'Llamar'); }

  /* lo que se está escribiendo no se pierde si la pantalla se vuelve a dibujar */
  function opoBorr(x) { var k = x.src + ':' + x.id; if (OPB.k !== k) OPB = { k: k, q: '', txt: '', p: '', fe: '', pm: '', f: '', tp: 0 }; return OPB; }
  function opoPlazos(L, S, alElegir) {   /* cuándo volver: días, una fecha o sin fecha */
    var fe = el('input', { type: 'date', min: todayStr(), value: S.fe || '', 'aria-label': 'Fecha' }), box = el('span', { class: 'opc-fe', hidden: S.p !== 'f' }, fe); fe.addEventListener('change', function () { S.fe = fe.value; if (alElegir) alElegir(); });
    return el('div', { class: 'opc-ds' }, relChips(L, function () { return S.p; }, function (k) { S.p = k; S.tp = 1; box.hidden = k !== 'f'; if (k === 'f') { fe.focus(); try { fe.showPicker(); } catch (e) {} } if (alElegir) alElegir(); }), box);
  }
  function opoPlazoV(S) { return S.p === '' ? null : S.p === '-' ? '' : S.p === 'f' ? S.fe : addDaysStr(todayStr(), +S.p); }
  function opoComp(x, o) {
    o = o || {}; var S = opoBorr(x), r = x.r, hoy = todayStr(), ab = opoAbierta(x), caja = el('div', { class: 'opc' }), ta = null, fut = r.proximo && r.proximo > hoy;
    var T = [['h', 'Hablamos', 'phone'], ['r', 'Nos vimos', 'users'], ['w', 'Le escribí', 'chat'], ['s', 'No contestó', 'x'], ['n', 'Nota', 'edit']];
    function dias(q) { return q === 's' ? '2' : q === 'w' || q === 'r' ? '3' : x.lado === 'v' && !/^(contactar|interes|agendado|reunion)$/.test(x.etapa) ? '15' : '7'; }
    function def(q) { return !ab || q === 'n' || (fut && q !== 'h' && q !== 'r') ? '' : dias(q); }
    function elige(q) { S.q = S.q === q && !o.modal ? '' : q; if (!S.tp) S.p = def(q); ver(1); }
    function plazos() {
      var L = [['1', 'Mañana'], ['3', 'En 3 días'], ['7', 'En una semana'], ['30', 'En un mes']], n = dias(S.q); if (!L.some(function (k) { return k[0] === n; })) L.push([n, 'En ' + n + ' días']); L.sort(function (a, b) { return a[0] - b[0]; });
      return (fut || S.q === 'n' || S.p === '' ? [['', fut ? 'Como estaba: ' + relElDia(r.proximo) : 'Como estaba']] : []).concat(L, [['f', 'Elegir fecha']], S.q !== 'n' || r.proximo ? [['-', 'Sin fecha']] : []);
    }
    function guarda() {
      if (!S.q) { toast('Elegí qué pasó.'); return false; } if (S.q === 'n' && !S.txt.trim()) { ta.focus(); return false; } if (S.p === 'f' && !S.fe) { var i = caja.querySelector('.opc-fe input'); if (i) i.focus(); return false; }
      var q = S.q, d = { txt: S.txt, p: opoPlazoV(S), pm: S.pm, f: S.f }; if (!opoAnota(x, q, d)) return false; OPB = { k: '' }; if (o.fin) o.fin(q); return true;
    }
    function ver(foco) {
      var q = S.q, cu = [el('div', { class: 'opc-q', role: 'group', 'aria-label': 'Qué pasó' }, T.map(function (t) { return el('button', { type: 'button', class: 'opc-t' + (q === t[0] ? ' on' : ''), 'aria-pressed': String(q === t[0]), onclick: function () { elige(t[0]); } }, icon(t[2], 18), el('span', { text: t[1] })); }))]; ta = null;
      if (q) {
        ta = relAlto(el('textarea', { rows: 3, 'aria-label': 'Detalle', placeholder: { h: 'Qué te dijo, qué necesita, cómo quedaron…', r: 'Cómo fue, qué viste, cómo quedaron…', w: 'Qué le escribiste, si querés acordarte', s: 'Un comentario, si querés', n: 'Lo que quieras tener a mano: qué busca, qué le preocupa, quién decide…' }[q] })); ta.value = S.txt; ta.addEventListener('input', function () { S.txt = ta.value; }); cu.push(ta);
        var pm = el('input', { type: 'text', class: 'opc-pm', placeholder: 'Para qué: mandarle la tasación, ver si vendió…', 'aria-label': 'Para qué volver a contactarlo', value: S.pm, maxlength: 120 }); pm.addEventListener('input', function () { S.pm = pm.value; }); function pv() { pm.hidden = S.p === '' || S.p === '-'; } pv();
        if (ab) cu.push(preg('Volver a contactarlo', el('div', { class: 'opc-p' }, opoPlazos(plazos(), S, pv), pm)));
        var fh = el('input', { type: 'date', max: hoy, value: S.f || hoy, 'aria-label': 'Qué día fue' }); fh.addEventListener('change', function () { S.f = fh.value === hoy ? '' : fh.value; });
        cu.push(el('div', { class: 'opc-pie' }, q === 'n' ? null : el('details', { class: 'opc-fh', open: !!S.f || null }, el('summary', { text: 'No fue hoy' }), fh), o.modal ? null : el('span', { class: 'row-wrap' }, el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { OPB = { k: '' }; S = opoBorr(x); ver(); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: guarda }))));
      }
      caja.replaceChildren.apply(caja, cu); if (foco && ta) { if (!esMovil() || q === 'n') ta.focus(); }
    }
    if (o.q) { S.q = o.q; if (!S.tp) S.p = def(o.q); } ver(); return { n: caja, guarda: guarda };
  }
  /* la misma ventana desde la lista, después de llamar y al repasar */
  function opoAnotar(x, q, fin) {
    if (!diaPuede()) return; x = opoYa(x); var c = opoComp(x, { modal: 1, q: q }), u = opoUlt(x), pq = x.r.proxQ;
    showModal('¿Qué pasó con ' + x.quien + '?', relQuieto(el('div', { class: 'field opc-m' }, u || pq ? el('p', { class: 'opc-u' }, pq ? el('span', {}, el('b', { text: 'Era para: ' }), pq) : null, u ? el('span', {}, el('b', { text: 'La última vez (' + opoFe(u.f) + '): ' }), opoUltTx(u)) : null) : null, c.n)),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { OPB = { k: '' }; closeModal(null); } }), gOpen && gOpen.opo === x.src + ':' + x.id ? null : el('button', { type: 'button', class: 'btn', text: 'Ver la ficha', onclick: function () { opoIr(x.src, x.id); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { if (c.guarda()) { closeModal(true); if (fin) fin(); } } })].filter(Boolean));
  }

  /* ---------- cuándo se le vuelve a hablar, y para qué ---------- */
  function opoProx(x) {
    if (!diaPuede()) return; var r = x.r, S = { p: r.proximo ? 'f' : '7', fe: r.proximo || '' }, pm = el('input', { type: 'text', value: r.proxQ || '', maxlength: 120, placeholder: 'Ej.: mandarle la tasación, ver si salió el crédito' });
    showModal('Próximo contacto con ' + x.quien, relQuieto(el('div', { class: 'field' }, preg('Cuándo', opoPlazos([['0', 'Hoy'], ['1', 'Mañana'], ['3', 'En 3 días'], ['7', 'En una semana'], ['30', 'En un mes'], ['90', 'En 3 meses'], ['f', 'Elegir fecha'], ['-', 'Sin fecha']], S)), fld('Para qué', pm, 'Te lo recordamos ese día, con esto escrito.'))),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { var p = opoPlazoV(S); if (S.p === 'f' && !p) return; closeModal(true); opoPon(x, { proximo: p, proxQ: p ? pm.value.trim() : '', recMail: '' }, p ? 'Te lo recordamos ' + relElDia(p) + '.' : 'Queda sin fecha.'); } })]);
  }
  /* las etapas que sacan la oportunidad del camino piden el motivo y cuándo volver */
  function opoEtapa(x, e) {
    if (!diaPuede() || !e || e === x.etapa) return; if (!/^(no|baja|afuera|pausa|futuro|referido)$/.test(e)) { if (e === 'agendado' && !x.r.reuH) { opoReunion(x); return; } opoGuardar(x, { etapa: e }); return; }
    var v = x.lado === 'v', cie = OPO_CERR[e], S = { p: '', fe: '' }, nota = el('textarea', { rows: 2, placeholder: e === 'referido' ? 'A quién y qué honorario acordaron' : e === 'afuera' ? 'Qué eligió y por dónde: sirve para la próxima' : 'Un detalle, si querés' }), mot = null, m = '';
    if (e === 'no') { mot = el('select', { 'data-nosearch': '1' }, Object.keys(PRE_MOT).map(function (k) { return el('option', { value: k, text: PRE_MOT[k][0] }); })); mot.value = x.r.motivo || 'precio'; }
    var R = e === 'baja' ? (v ? ['Ya vendió', 'Decidió no vender', 'No contesta más'] : ['Dejó de buscar', 'No contesta más', 'No es lo que hacemos']) : e === 'pausa' ? (v ? ['Papeles o sucesión', 'Está de viaje', 'Lo está pensando'] : ['Espera el crédito', 'Tiene que vender primero', 'Lo está pensando']) : null, L = [['30', 'En un mes'], ['60', 'En 2 meses'], ['90', 'En 3 meses'], ['180', 'En 6 meses'], ['f', 'Elegir fecha']];
    S.p = String(e === 'no' ? (PRE_MOT[mot.value] || PRE_MOT.otro)[1] : e === 'referido' ? 30 : 90); function plz() { var K = L.slice(); if (S.p !== 'f' && !K.some(function (k) { return k[0] === S.p; })) K.splice(K.length - 1, 0, [S.p, 'En ' + S.p + ' días']); return opoPlazos(K.sort(function (a, b) { return a[0] === 'f' ? 1 : b[0] === 'f' ? -1 : a[0] - b[0]; }), S); }
    var pb = el('div', {}, cie ? null : plz()); if (mot) mot.addEventListener('change', function () { if (S.tp) return; S.p = String((PRE_MOT[mot.value] || PRE_MOT.otro)[1]); pb.replaceChildren(plz()); });
    showModal(opoEtN(x, e), relQuieto(el('div', { class: 'field' }, mot ? fld('Por qué no', mot) : R ? preg('Por qué', relChips(R.map(function (t) { return [t, t]; }), function () { return m; }, function (k) { m = m === k ? '' : k; })) : null, fld('Detalle', nota), cie ? null : preg(e === 'referido' ? 'Preguntar cómo sigue' : 'Volver a contactarlo', pb))),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); diaRepinta(); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { var p = cie ? '' : opoPlazoV(S), t = [m || (mot ? PRE_MOT[mot.value][0] : ''), nota.value.trim()].filter(Boolean).join('. '); if (S.p === 'f' && !p) return; closeModal(true); opoGuardar(x, Object.assign({ etapa: e, nota_: t, proximo: p, proxQ: e === 'referido' ? 'preguntar cómo sigue y el honorario' : '' }, mot ? { motivo: mot.value, motivoTx: nota.value.trim() } : {})); } })]);
  }
  /* la reunión con el propietario: día y hora, y el mensaje para avisarle */
  function opoReunion(x) {
    if (!diaPuede()) return; var r = x.r, hoy = todayStr(), ahora = new Date(), prev = x.etapa === 'agendado' && r.fecha >= hoy ? r.fecha : '', f = el('input', { type: 'date', min: hoy, value: prev || addDaysStr(hoy, 1) }), dias = el('div', { class: 'onb-chips', role: 'group', 'aria-label': 'Día' }), HS = []; for (var h = 8; h <= 20; h++) { HS.push(pad(h) + ':00'); if (h < 20) HS.push(pad(h) + ':30'); }
    var hr = el('select', { 'data-nosearch': '1', 'aria-label': 'Hora' }, HS.map(function (q) { return el('option', { value: q, text: q }); })), d = el('input', { type: 'text', value: r.dir || '', placeholder: 'Calle y altura' }), t = el('input', { type: 'tel', value: r.tel || (vinC(x) || {}).t || '', placeholder: 'Celular' }); hr.value = r.reuH || '11:00';
    function pinta() { dias.replaceChildren.apply(dias, [0, 1, 2, 3, 4, 5, 6].map(function (i) { var q = addDaysStr(hoy, i); return el('button', { type: 'button', class: 'chip' + (f.value === q ? ' on' : ''), text: i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : diaCorto(q), onclick: function () { f.value = q; pinta(); } }); })); } pinta(); f.addEventListener('change', pinta);
    function guarda() {
      var q = f.value || hoy, z = { etapa: 'agendado', resultado: 'seg', fecha: q, reuH: hr.value, reuC: '', proximo: q, proxQ: 'reunión a las ' + hr.value, recMail: '', dir: d.value.trim(), tel: t.value.trim(), hist: x.etapa === 'agendado' ? r.hist || [] : opoSuma(r, 'e', 'Etapa: ' + OPO_EV.agendado) };
      closeModal(true); opoPon(x, z, 'Reunión agendada para ' + relElDia(q) + ' a las ' + hr.value + '.' + (window.ASE_MODE ? ' Te llega al calendario.' : '')); return Object.assign({}, x, { tel: z.tel, r: Object.assign({}, r, z) });
    }
    var wa = el('a', { class: 'btn primary', href: '#', target: '_blank', rel: 'noopener', onclick: function (ev) { var y = guarda(), u = waLink(y.tel, visMsg(opoReuV(y))); if (u) ev.currentTarget.setAttribute('href', u); else ev.preventDefault(); } }, icon('chat', 17), 'Guardar y avisarle');
    showModal('Reunión con ' + x.quien, el('div', { class: 'field vis-f' }, dias, el('div', { class: 'grid' }, fld('Día', f), fld('Hora', hr)), el('div', { class: 'grid' }, fld('Dirección', d), fld('Teléfono', t))), window.ASE_MODE ? [el('button', { type: 'button', class: 'btn', text: 'Solo guardar', onclick: guarda }), wa] : [el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: guarda })]);
  }

  /* ---------- abrir una ficha y volver a la lista. «Atrás» del celular vuelve a la lista ---------- */
  function opoArriba(p) { try { $('#gpBody').scrollTop = p ? p[0] : 0; window.scrollTo(0, p ? p[1] : 0); } catch (e) {} }
  function opoIr(src, id) {
    var r = gGet(src, id), M = window.ASE_MODE, k = src + ':' + id; if (!r) { toast('Esa oportunidad ya no está.'); return; } if ($('#modal').open) closeModal(null);
    if (M) { if (!gOpen || gOpen.t !== 'ase' || gOpen.tab !== 'opo') diaIr('opo')(); } else if (!gOpen || gOpen.t !== 'ase' || gOpen.id !== r.ase || $('#gp').hidden) openAse(r.ase, 'opo'); else gOpen.tab = 'opo';
    if (gOpen.opo !== k) { if (gOpen.opo) OPX.pila.push(gOpen.opo); else { OPX.pila = []; OPX.y = [($('#gpBody') || {}).scrollTop || 0, window.scrollY || 0]; } opoPaso(!!gOpen.opo); }
    gOpen.opo = k; OPX.todo = ''; gFill(); gPageSync(); opoArriba(); try { if (M) aseSideSync(); } catch (e) {}
  }
  function aseVolver(b) { openAse(b.id, b.tab); if (b.opo && opoDe(b.opo.split(':')[0], b.opo.split(':')[1])) { gOpen.opo = b.opo; gFill(); opoArriba(); } }
  /* un paso en el historial del navegador, así «atrás» vuelve a la ficha anterior o a la lista. Si quedó uno de una ficha que se dejó por el menú, se usa ese */
  function opoPaso(otra) { var h = history.state || {}, n = { pnl: h.pnl || '', opo: 1 }, u = location.pathname + location.search; try { if (h.opo && !otra) history.replaceState(n, '', u); else history.pushState(n, '', u); } catch (e) {} }
  function opoVolver() { if (history.state && history.state.opo) history.back(); else opoCierra(); }
  function opoCierra() { if (!gOpen || !gOpen.opo) return; var k = OPX.pila.pop() || ''; if (k && !opoDe(k.split(':')[0], k.split(':')[1])) k = ''; gOpen.opo = k; gFill(); opoArriba(k ? null : OPX.y); if (!k) OPX.y = null; }
  /* lo llama la página cuando se toca «atrás»; devuelve si ya se ocupó */
  function opoAtras() {
    if (!gOpen || $('#gp').hidden) return false; if (gOpen.t === 'tas' && gOpen.backAse && gOpen.backAse.opo) { aseVolver(gOpen.backAse); opoPaso(true); return true; }   /* de la tasación, a la ficha de la que se vino */
    if (gOpen.t !== 'ase' || gOpen.tab !== 'opo' || !gOpen.opo) return false; if ($('#modal').open) { closeModal(null); opoPaso(true); return true; } opoCierra(); return true;   /* con una ventana abierta, «atrás» cierra la ventana */
  }
  aseOpoTab = function (a) {
    var k = gOpen.opo ? gOpen.opo.split(':') : null, x = k && opoDe(k[0], k[1]); if (k && (!x || x.ase !== a.id)) { gOpen.opo = ''; x = null; }
    if (x) opoFicha(a, x); else opoLista(a);
  };

  /* ---------- la lista ---------- */
  function opoLista(a) {
    var F = gF.opo || (gF.opo = { lado: '', ver: 'act', q: '', por: 'f' }), M = window.ASE_MODE, vivo = !M || aseLive(), aid = a.id, all = opoRows(aid), act = all.filter(opoAbierta), cer = all.filter(function (x) { return !opoAbierta(x); }), S = segItems(aid), fil = el('div', { class: 'opl-f' }), caja = el('div', { class: 'opl-g' }); if (F.ver === 'todas') F.ver = 'act';
    function de(L, k) { return !k ? L : L.filter(function (x) { return k === 'v' ? x.lado === 'v' : x.lado === 'c' && (k === 'a') === (x.op === 'alquiler'); }); }
    function chips() {
      var B = F.ver === 'cerr' ? cer : act, C = [['', 'Todas'], ['c', 'Compran'], ['a', 'Alquilan'], ['v', 'Propietarios']].filter(function (c) { return !c[0] || de(B, c[0]).length || F.lado === c[0]; });
      fil.replaceChildren.apply(fil, [C.length > 2 ? el('div', { class: 'onb-chips opl-c', role: 'group', 'aria-label': 'Qué ver' }, C.map(function (c) { return el('button', { type: 'button', class: 'chip' + (F.lado === c[0] ? ' on' : ''), 'aria-pressed': String(F.lado === c[0]), onclick: function () { F.lado = c[0]; chips(); lista(); } }, c[1], el('span', { class: 'n', text: String(de(B, c[0]).length) })); })) : null,
        all.length > 5 ? q : null, el('span', { class: 'opl-o' }, B.length > 3 && F.ver !== 'cerr' ? el('button', { type: 'button', class: 'linkbtn', text: F.por === 'e' ? 'Ordenar por fecha' : 'Ordenar por etapa', onclick: function () { F.por = F.por === 'e' ? 'f' : 'e'; chips(); lista(); } }) : null, cer.length || F.ver === 'cerr' ? el('button', { type: 'button', class: 'linkbtn', text: F.ver === 'cerr' ? 'Ver las activas' : 'Cerradas (' + cer.length + ')', onclick: function () { F.ver = F.ver === 'cerr' ? 'act' : 'cerr'; chips(); lista(); } }) : null)].filter(Boolean));
    }
    var q = el('input', { type: 'search', class: 'g-search opl-q', placeholder: 'Buscar por nombre, zona, dirección o nota', 'aria-label': 'Buscar', value: F.q || '', autocomplete: 'off' }), tq = 0; q.addEventListener('input', function () { clearTimeout(tq); tq = setTimeout(function () { F.q = q.value; lista(); }, 140); });
    function grupo(t, L, ex, sub) { return L.length || ex ? el('section', { class: 'opl-s' }, el('div', { class: 'opl-h' }, el('h3', {}, t, L.length ? el('span', { class: 'n', text: String(L.length) }) : null), sub || null), el('div', { class: 'opl-l' }, L.map(opoFila), ex || null)) : null; }
    function lista() {
      var B = F.ver === 'cerr' ? cer : act, n = norm(F.q || '').split(/\s+/).filter(Boolean), pr = { alta: 0, media: 1, baja: 2 }, O = [];
      var L = de(B, F.lado).filter(function (x) { if (!n.length) return true; var r = x.r, t = norm([x.quien, x.desc, x.tel, String(x.tel).replace(/\D/g, ''), r.dir, r.loc, r.nota, r.obs, r.zona, opoEtN(x), (r.hist || []).map(function (h) { return h.txt; }).join(' ')].join(' ')); return n.every(function (w) { return t.indexOf(w) >= 0; }); });
      L.sort(function (x, y) { if (F.ver === 'cerr') { var fx = x.ultimo || x.fecha || '', fy = y.ultimo || y.fecha || ''; return fx < fy ? 1 : fx > fy ? -1 : 0; } var px = x.proximo || '9999', py = y.proximo || '9999'; return px !== py && dayDiff2(px, py) ? (px < py ? -1 : 1) : (pr[x.prio] || 0) - (pr[y.prio] || 0); });
      if (F.ver === 'cerr') O.push(grupo('Cerradas', L));
      else if (F.por === 'e') {
        ['v', 'c'].forEach(function (s) { var E = s === 'v' ? OPO_EV : OPO_EC, K = Object.keys(E); K.forEach(function (e) { var X = L.filter(function (x) { return x.lado === s && x.etapa === e; }); if (X.length) O.push(grupo((s === 'v' ? 'Propietarios: ' : 'Clientes: ') + E[e].replace(/ \(.*$/, '').toLowerCase(), X)); }); });
      } else {
        var h = L.filter(opoVence), sem = L.filter(function (x) { return x.proximo && dayDiff(x.proximo) > 0 && dayDiff(x.proximo) <= 7; }), des = L.filter(function (x) { return x.proximo && dayDiff(x.proximo) > 7; }), sin = L.filter(function (x) { return !x.proximo; });
        var T = !n.length && (!F.lado || F.lado === 'v') ? S.filter(function (i) { return i.k === 'tas'; }) : [], K = M && !n.length && !F.lado ? S.filter(function (i) { return i.k === 'cons'; }) : [], ex = T.map(opoFilaTas).concat(K.length ? [el('button', { type: 'button', class: 'opl-mas', onclick: function () { segRepasa(aid, K); } }, icon('inbox', 18), el('span', { text: K.length === 1 ? 'Además, una consulta para seguir: ' + K[0].n : 'Además, ' + K.length + ' personas que consultaron para seguir' }), el('b', { text: 'Repasar' }))] : []);
        O.push(grupo('Para hoy', h, ex.length ? ex : null, S.length > 1 && M && vivo && !n.length ? el('button', { type: 'button', class: 'btn sm-btn', text: 'Repasar de a uno', onclick: function () { segRepasa(aid, S); } }) : null), grupo('Esta semana', sem), grupo('Más adelante', des), grupo('Sin fecha', sin, null, el('span', { class: 'sm', text: 'Ponele una fecha a cada una para que no se pierda.' })));
      }
      O = O.filter(Boolean); caja.replaceChildren.apply(caja, O.length ? O : [el('div', { class: 'empty-st' }, el('b', { text: all.length ? (F.ver === 'cerr' ? 'No hay cerradas' : 'No hay ninguna con ese filtro') : 'Todavía no hay oportunidades' }), all.length ? null : el('p', { class: 'sm', text: 'Cargá a cada persona que busca y a cada propietario con el que hablaste, aunque no haya nada firmado. En su ficha queda lo que necesita, lo que hablaron, las propiedades que le mandaste y su tasación.' }), all.length || !vivo ? null : el('button', { type: 'button', class: 'btn primary', text: 'Cargar la primera', onclick: function () { opoNueva({ ase: aid }); } }))]);
    }
    chips(); lista();
    gBody([el('div', { class: 'g-pane opl-p0' }, vivo ? el('div', { class: 'opl-top' }, el('button', { type: 'button', class: 'btn primary', onclick: function () { opoNueva({ ase: aid }); } }, icon('plus', 17), 'Nueva oportunidad'), el('p', { class: 'sm', text: act.length ? act.length + (act.length === 1 ? ' activa' : ' activas') + '. Tocá una para ver su ficha: qué busca, qué hablaron, qué le ' + (M ? 'mandaste' : 'mandó') + ' y su tasación.' : '' })) : null, fil, caja)]);
  }
  function dayDiff2(a, b) { var hoy = todayStr(); return !(a <= hoy && b <= hoy); }   /* las de hoy y las atrasadas van juntas, por prioridad */
  function opoCuando(x) { var d = x.proximo ? dayDiff(x.proximo) : null; return d == null ? 'Sin fecha' : d < 0 ? 'Era ' + (d === -1 ? 'ayer' : d > -7 ? diaCorto(x.proximo).toLowerCase() : 'el ' + relFecha(x.proximo)) : d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : d < 7 ? diaCorto(x.proximo) : relFecha(x.proximo); }
  function opoFoto(x, n) { var f = x.r.foto || '', t = opoTass(x.r)[0]; if (!f && t) f = ((t.s || {}).fotos || [])[0] || ''; return el('span', { class: 'mini-f' + (n ? ' ' + n : '') }, f ? el('img', { src: f, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', onerror: function (e) { e.target.replaceWith(icon('home', 18)); } }) : icon(x.lado === 'c' ? 'search' : 'home', 18)); }
  function opoFila(x) {
    var ab = opoAbierta(x), u = opoUlt(x), d = x.proximo ? dayDiff(x.proximo) : null, vivo = !window.ASE_MODE || aseLive(); function abre() { opoIr(x.src, x.id); }
    return el('div', { class: 'opl' + (ab ? '' : ' cerr') + (ab && d != null && d < 0 ? ' venc' : ''), onclick: function (e) { if (!e.target.closest('a,button')) abre(); } }, opoFoto(x),
      el('div', { class: 'opl-x' }, el('div', { class: 'opl-n' }, el('button', { type: 'button', class: 'opl-nb', text: x.quien, onclick: abre }), opoTag(x), x.prio === 'alta' && ab ? el('span', { class: 'tag late opo-lt', text: 'Prioridad' }) : null), el('span', { class: 'sm opl-d', text: x.desc || (x.lado === 'c' ? 'Falta cargar qué busca' : 'Falta cargar la propiedad') }), el('span', { class: 'opl-u' }, u ? el('b', { text: cap(opoFe(u.f)) + ': ' }) : null, u ? opoUltTx(u) : 'Todavía no hay nada anotado')),
      el('div', { class: 'opl-p' }, ab ? el('b', { class: d == null ? 'sin' : d <= 0 ? 'due' : '', text: opoCuando(x) }) : null, ab && x.r.proxQ ? el('span', { class: 'opl-q2', text: x.r.proxQ }) : null, el('span', { class: 'sm', text: opoEtN(x).replace(/ \(.*$/, '') })),
      ab && vivo ? el('div', { class: 'opl-b' }, opoWa(x, 'btn icon', 1), el('button', { type: 'button', class: 'btn sm-btn', text: 'Anotar', onclick: function () { opoAnotar(x); } })) : null);
  }
  /* una tasación hecha que todavía no tiene seguimiento */
  function opoFilaTas(i) {
    var t = i.x; return el('div', { class: 'opl', onclick: function (e) { if (!e.target.closest('a,button')) sigue(); } }, el('span', { class: 'mini-f' }, ((t.s || {}).fotos || [])[0] ? el('img', { src: t.s.fotos[0], alt: '', referrerpolicy: 'no-referrer' }) : icon('calc', 18)), el('div', { class: 'opl-x' }, el('div', { class: 'opl-n' }, el('b', { text: i.n })), el('span', { class: 'sm opl-d', text: i.s }), el('span', { class: 'opl-u', text: '¿Cómo quedó? Abrí su ficha para seguirla.' })), el('div', { class: 'opl-p' }, el('b', { class: 'due', text: 'Hoy' }), el('span', { class: 'sm', text: 'Tasación hecha' })), el('div', { class: 'opl-b' }, el('button', { type: 'button', class: 'btn sm-btn', text: 'Abrir ficha', onclick: sigue })));
    function sigue() { if (!diaPuede()) return; var id = tasAPre(t, { proximo: todayStr(), tass: [t.id] }); opoIr('prelistings', id); }
  }
