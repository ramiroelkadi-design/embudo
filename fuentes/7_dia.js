  /* ===================== Mi día: lo de hoy con un toque y seguimientos que se arman solos ===================== */
  G.dia = []; G.propis = [];
  ICONS.clock = '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>';
  ICONS.user = '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>';
  ICONS.pin = '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>';
  ICONS.target = '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>';
  ICONS.gift = '<path d="M20 12v9H4v-9"/><path d="M2 7h20v5H2z"/><path d="M12 21V7"/><path d="M12 7H8a2.500 2.500 0 1 1 2.500-2.500C10.500 6 12 7 12 7z"/><path d="M12 7h4a2.500 2.500 0 1 0-2.500-2.500C13.500 6 12 7 12 7z"/>';
  /* «dia/{asesor}»: informes mandados, dueños, vencimientos y perfil. Lo escriben el asesor y la oficina, un dato por vez */
  aseW = (function (o) { return function (n) { return o(n) || (n === 'dia' && aseLive() && aseDb); }; })(aseW);
  aseModeStart = (function (o) { return function (db) {
    var r = o.apply(this, arguments), M = window.ASE_MODE; if (!M || M.preview || !db) return r;
    ['dia', 'propis'].forEach(function (n) {
      try { db.collection(n).doc(M.asesorId).onSnapshot(function (d) { var ex = d && (typeof d.exists === 'function' ? d.exists() : d.exists); G[n] = ex ? [Object.assign(clone(d.data() || {}), { id: M.asesorId })] : []; gReady[n] = true; tasAseRefreshSafe(); }, function () { gReady[n] = true; }); } catch (e) { gReady[n] = true; }
    });
    return r;
  }; })(aseModeStart);
  function diaDe(aid) { return gGet('dia', aid) || {}; }
  function diaPuede() { var M = window.ASE_MODE; if (!M || aseLive()) return true; toast('Es una vista previa: no se guarda nada.'); return false; }
  function diaPon(aid, campo, k, v) {
    if (!aid || (window.ASE_MODE && !aseLive())) return Promise.resolve();
    var o = gGet('dia', aid); if (!o) { o = { id: aid, ase: aid }; G.dia = G.dia.concat([o]); }
    var m = Object.assign({}, o[campo] || {}), db = window.ASE_MODE ? aseDb : gDb, f = { ase: aid, t: new Date().toISOString() };
    if (v == null) delete m[k]; else m[k] = v; o[campo] = m; f[campo] = {}; f[campo][k] = v == null ? null : v;
    if (!db) { gSaveLocal('dia'); return Promise.resolve(); }
    return gW(db.collection('dia').doc(aid).set(JSON.parse(JSON.stringify(f)), { merge: true }));
  }
  function isoLoc(d) { d = d || new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); }
  function haceD(f) { return -dayDiff(String(f).slice(0, 10)); }
  function haceTx(n) { return n <= 0 ? 'hoy' : n === 1 ? 'ayer' : 'hace ' + n + ' días'; }
  /* el nombre para saludar: sin «Sr.» ni «Familia», y nada si en Tokko dice «Propietario» o «Dueño» */
  function pri(n) {
    n = String(n || '').trim().split(/\s+/).filter(function (w) { return !/^(sr|sra|srta|sres|dr|dra|lic|arq|ing|don|doña|flia|familia)\.?$/i.test(w); })[0] || '';
    return /[\d@\/]/.test(n) || n.length < 2 || /^(contact[oa]?|propietari[oa]s?|due[ñn][oa]s?|client[ea]s?|titular|inquilin[oa]s?|interesad[oa]|vendedora?|compradora?|inmobiliaria|sin|test|prueba)$/i.test(n) ? '' : n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
  }
  function hhmm(f) { return String(f || '').slice(11, 16); }
  function capsDe(aid) { var a = gGet('asesores', aid) || { id: aid }; return capUnicas((aseCapList(a) || []).filter(function (p) { return p.estado !== 'baja'; })); }
  function capLinea(p) { return [dirCorta(p.dir || p.titulo || ''), capPrecioTxt(p)].filter(Boolean).join(' · '); }

  /* ----- a quién hay que hablarle del otro lado: el dueño de cada propiedad ----- */
  var _pj = {};
  function propiJ(aid) { var o = gGet('propis', aid), j = o && o.j || ''; if (!_pj[aid] || _pj[aid].j !== j) _pj[aid] = { j: j, m: tkJson(j) }; return _pj[aid].m; }
  function duenoDe(aid, tid) {
    var d = (diaDe(aid).due || {})[tid]; if (d && (d.n || d.t || d.m)) return d;
    var c = G.cargas.filter(function (x) { return !x.ed && +x.tid === +tid && x.prop && (x.prop.n || x.prop.t); })[0]; if (c) return c.prop;
    return propiJ(aid)[tid] || null;
  }

  /* ----- autorizaciones: la fecha de vencimiento de cada propiedad ----- */
  function vtoDe(aid, tid) { var v = (diaDe(aid).vto || {})[tid]; if (v) return v; var c = G.cargas.filter(function (x) { return !x.ed && +x.tid === +tid && x.vto; })[0]; return c ? c.vto : ''; }
  function vtoInfo(aid, p) { var v = vtoDe(aid, p.tid); if (!v || v === 'no') return null; var d = dayDiff(v); return { v: v, d: d, txt: d < 0 ? 'Autorización vencida ' + haceTx(-d) : d === 0 ? 'La autorización vence hoy' : 'Vence la autorización en ' + d + (d === 1 ? ' día' : ' días') }; }
  function vtoProx(aid) { return capsDe(aid).map(function (p) { return { p: p, i: vtoInfo(aid, p) }; }).filter(function (x) { return x.i && x.i.d <= 30; }).sort(function (a, b) { return a.i.d - b.i.d; }); }
  function vtoSin(aid) { return capsDe(aid).filter(function (p) { return !vtoDe(aid, p.tid); }); }
  /* «90 días hábiles», que es lo que dice la autorización de la oficina */
  function habiles(f, n) { var d = f, F = {}; try { F = ferMapa(); } catch (e) {} while (n > 0) { d = addDaysStr(d, 1); var w = parseDay(d).getDay(); if (w && w !== 6 && !(F[d] && F[d].tipo !== 'puente')) n--; } return d; }
  async function vtoForm(aid, p) {
    if (!diaPuede()) return; var v0 = vtoDe(aid, p.tid), i = el('input', { type: 'date', value: v0 === 'no' ? '' : v0 || '' }), hoy = todayStr();
    function b(t, v) { return el('button', { type: 'button', class: 'chip', text: t, onclick: function () { i.value = v; } }); }
    var r = await showModal('¿Hasta cuándo es la autorización?', el('div', { class: 'field' }, el('p', { class: 'sm', text: capLinea(p) + '. Te avisamos 30, 15 y 5 días antes.' }), fld('Vence el', i), el('div', { class: 'onb-chips' }, b('90 días hábiles desde hoy', habiles(hoy, 90)), b('6 meses', addDaysStr(hoy, 182)), b('Un año', addDaysStr(hoy, 365)))),
      [el('button', { type: 'button', class: 'btn ghost', text: 'No vence', onclick: function () { closeModal('no'); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { if (i.value) closeModal(i.value); else i.focus(); } })]);
    if (!r) return; diaPon(aid, 'vto', p.tid, r); toast(r === 'no' ? 'Listo: sin vencimiento.' : 'Guardado: vence el ' + dmy(r) + '.'); diaRepinta();
  }
  function vtoTodas(aid) {
    if (!diaPuede()) return; var L = capsDe(aid).slice().sort(function (a, b) { return (vtoDe(aid, a.tid) ? 1 : 0) - (vtoDe(aid, b.tid) ? 1 : 0); });
    showModal('Vencimiento de tus autorizaciones', el('div', { class: 'vto-l' }, el('p', { class: 'sm', text: 'Se carga una sola vez por propiedad. Está en la autorización firmada; si dice «90 días hábiles», tocá «90 d. h.» y se cuenta desde que la publicaste.' }), L.map(function (p) {
      var v0 = vtoDe(aid, p.tid), i = el('input', { type: 'date', value: v0 === 'no' ? '' : v0 || '', 'aria-label': 'Vencimiento de ' + (p.dir || '') }), ok = el('span', { class: 'vto-ok', hidden: !v0 }, icon('check', 15)), no = el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: v0 === 'no' || null }), 'No vence');
      function g(v) { diaPon(aid, 'vto', p.tid, v || null); ok.hidden = !v; }
      i.addEventListener('change', function () { no.firstChild.checked = false; g(i.value); });
      no.firstChild.addEventListener('change', function () { if (no.firstChild.checked) i.value = ''; g(no.firstChild.checked ? 'no' : ''); });
      return el('div', { class: 'vto-r' }, el('div', {}, el('b', { text: dirCorta(p.dir || p.titulo || '') }), el('span', { class: 'sm', text: 'Publicada ' + (p.alta ? 'el ' + dmy(p.alta) : '') })), el('div', { class: 'vto-c' }, i, el('button', { type: 'button', class: 'btn sm-btn', title: '90 días hábiles desde que se publicó', text: '90 d. h.', onclick: function () { i.value = habiles(String(p.alta || todayStr()).slice(0, 10), 90); no.firstChild.checked = false; g(i.value); } }), no, ok));
    })), [el('button', { type: 'button', class: 'btn primary', text: 'Listo', onclick: function () { closeModal(true); } })]).then(function () { diaRepinta(); });
  }

  /* ----- informe al propietario, cada 15 días ----- */
  function infUlt(aid, tid) { var x = (diaDe(aid).inf || {})[tid]; return x ? x.f || x : ''; }
  function infToca(aid, p) {
    if ((capAge(p) || 0) < 15) return false; var u = infUlt(aid, p.tid); if (u) { var d = haceD(u); return d >= 15 && (d - 15) % 15 <= 5; }
    /* la primera vez se reparten en quince días, para que no aparezcan todas juntas */
    var n = Math.floor((parseDay(todayStr()) - parseDay('2026-12-01')) / 864e5); return ((n - (+p.tid || 0) % 15) % 15 + 15) % 15 <= 2;
  }
  function visDe(aid, tid) { return G.actividad.filter(function (v) { return v.tipo === 'visita' && (!aid || v.ase === aid) && tid && +v.tid === +tid; }); }
  function visHechas(L) { return L.filter(function (v) { return v.res && v.res !== 'susp' && v.res !== 'pend'; }); }
  function visResumen(L) {
    var H = visHechas(L); if (!H.length) return ''; var c = {}; H.forEach(function (v) { c[v.res] = (c[v.res] || 0) + 1; });
    var gust = (c.int || 0) + (c.oferta || 0) + (c['ofertó'] || 0), t = [];
    if (gust) t.push(gust === 1 ? 'a una le gustó' : 'a ' + gust + ' les gustó'); if (c.caro) t.push(c.caro === 1 ? 'a una le pareció cara' : 'a ' + c.caro + ' les pareció cara'); if (c.no) t.push(c.no === 1 ? 'para una no era lo que buscaba' : 'para ' + c.no + ' no era lo que buscaban');
    return H.length + (H.length === 1 ? ' visita' : ' visitas') + (t.length ? ': ' + t.join(', ') : '');
  }
  /* qué conviene hablar con el dueño: precio contra la zona, qué se ve poco, qué dijeron las visitas */
  function infConsejo(aid, p, o) {
    var out = [], v = capVenta(p), m2 = capM2(p), H = visHechas(visDe(aid, p.tid)), caro = H.filter(function (x) { return x.res === 'caro'; }).length;
    if (v && m2 && v.precio) { var med = zonaM2()[norm(p.loc || '') + '|' + (p.tipo || '')], yo = toUSD(v.precio, v.mon) / m2; if (med && yo / med - 1 >= 0.15) out.push('Está ' + Math.round((yo / med - 1) * 100) + '% arriba de la zona: ' + usd(yo) + ' el m² contra ' + usd(med) + ' de las publicadas parecidas. En el precio de la zona serían unos ' + usd(Math.round(med * m2 / 1000) * 1000) + '.'); }
    if (caro) out.push(caro === 1 ? 'A una de las visitas le pareció cara.' : 'A ' + caro + ' de las ' + H.length + ' visitas les pareció cara.');
    if (o.diag && o.diag[2]) out.push(o.diag[2]);
    var ult = ((p.precios || []).slice(-1)[0] || {}).f || p.alta, s = ult ? haceD(ult) : 0; if (!out.length && v && s >= 90) out.push('Lleva ' + s + ' días sin cambiar el precio.');
    return out;
  }
  function infTexto(aid, p, o, conPrecio) {
    var d = duenoDe(aid, p.tid) || {}, n = pri(d.n), L = ['Hola' + (n ? ' ' + n : '') + ', ¿cómo estás?', estTexto(o)], vs = visResumen(visDe(aid, p.tid)); if (vs) L.push('• ' + vs.charAt(0).toUpperCase() + vs.slice(1) + '.');
    L.push(conPrecio ? 'Con estos números me gustaría que hablemos del precio. ¿Cuándo te puedo llamar?' : 'Cualquier duda, escribime.'); return L.join('\n');
  }
  function infForm(aid, p, sigue) {
    if (!diaPuede()) return; var o = estDe(p), C = infConsejo(aid, p, o), d = duenoDe(aid, p.tid) || {}, pre = C.length > 0 && !!capVenta(p);
    var ta = el('textarea', { rows: 9, 'aria-label': 'Mensaje' }), tel = el('input', { type: 'tel', value: d.t || '', placeholder: 'Celular del propietario' }), nom = el('input', { type: 'text', value: d.n || '', placeholder: 'Nombre' }), cb = el('input', { type: 'checkbox', checked: pre || null });
    function arma() { ta.value = infTexto(aid, p, o, cb.checked); } arma(); cb.addEventListener('change', arma);
    function dueno() { if (tel.value.trim() !== (d.t || '') || nom.value.trim() !== (d.n || '')) diaPon(aid, 'due', p.tid, { n: nom.value.trim(), t: tel.value.trim(), m: d.m || '' }); }
    nom.addEventListener('change', function () { dueno(); arma(); });
    function listo() { dueno(); var antes = (diaDe(aid).inf || {})[p.tid] || null; diaPon(aid, 'inf', p.tid, { f: todayStr() }); closeModal(true); undoToast('Anotado: le mandaste el informe. Vuelve a tocar en 15 días.', function () { diaPon(aid, 'inf', p.tid, antes); diaRepinta(); }); diaRepinta(); if (sigue) setTimeout(sigue, 60); }
    var wa = el('a', { class: 'btn primary', href: '#', target: '_blank', rel: 'noopener', onclick: function (ev) { ev.currentTarget.setAttribute('href', waLink(tel.value, ta.value) || 'https://wa.me/?text=' + encodeURIComponent(ta.value)); setTimeout(listo, 50); } }, icon('chat', 17), 'Mandar por WhatsApp');
    showModal('Informe para el propietario', el('div', { class: 'field inf-f' }, el('p', { class: 'sm', text: capLinea(p) }), el('div', { class: 'grid' }, fld('Propietario', nom), fld('Teléfono', tel)),
      C.length ? el('div', { class: 'inf-c' }, el('b', { text: 'Para hablar con el propietario (esto no se manda)' }), C.map(function (t) { return el('p', { text: t }); })) : null,
      fld('Mensaje', ta), capVenta(p) ? el('label', { class: 'check' }, cb, 'Proponerle hablar del precio') : null),
      [el('button', { type: 'button', class: 'btn', text: 'Copiar', onclick: function () { copyText(ta.value); listo(); } }), wa]);
  }

  /* ----- visitas: se agendan desde la consulta y después se cuenta cómo salieron ----- */
  ACT_T.visita.res = { pend: 'Agendada', int: 'Le gustó', caro: 'Le pareció cara', no: 'No es lo que busca', oferta: 'Va a ofertar', 'ofertó': 'Ofertó', susp: 'No se hizo' };
  function visCuando(v) { return v.hora ? new Date(v.fecha + 'T' + v.hora + ':00') : null; }
  function visPend(v) { return v.tipo === 'visita' && v.hora && (!v.res || v.res === 'pend'); }
  function visMsg(v, que) {
    var n = pri(v.quien), d = dayDiff(v.fecha), dia = d === 0 ? 'hoy' : d === 1 ? 'mañana' : 'el ' + indDia(v.fecha).toLowerCase(), M = window.ASE_MODE, yo = M ? aseName(M.asesorId) : v.ase ? aseName(v.ase) : meName();
    return 'Hola' + (n ? ' ' + n : '') + (que === 'conf' ? ', te confirmo la visita de ' + dia + ' a las ' + v.hora + ' en ' + v.prop + '. ¡Te espero!' : ', soy ' + yo + ', de Coldwell Banker Juntos. Quedamos ' + dia + ' a las ' + v.hora + ' en ' + v.prop + '. Si te surge algo, avisame por acá.');
  }
  function visForm(aid, x, prev) {
    if (!diaPuede()) return; prev = prev || {}; var hoy = todayStr(), ahora = new Date(), M = window.ASE_MODE, L = capsDe(aid);
    var f = el('input', { type: 'date', value: prev.fecha && prev.fecha >= hoy ? prev.fecha : ahora.getHours() >= 18 ? addDaysStr(hoy, 1) : hoy, min: hoy }), dias = el('div', { class: 'onb-chips', role: 'group', 'aria-label': 'Día' }), HS = []; for (var h = 9; h <= 20; h++) { HS.push(pad(h) + ':00'); if (h < 20) HS.push(pad(h) + ':30'); }
    var hr = el('select', { 'data-nosearch': '1', 'aria-label': 'Hora' }, HS.map(function (q) { return el('option', { value: q, text: q }); })); hr.value = prev.hora || (HS.filter(function (q) { return +q.slice(0, 2) > ahora.getHours() + 1; })[0] || '11:00');
    function pinta() { dias.replaceChildren.apply(dias, [0, 1, 2, 3, 4, 5, 6].map(function (i) { var d = addDaysStr(hoy, i); return el('button', { type: 'button', class: 'chip' + (f.value === d ? ' on' : ''), text: i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : diaCorto(d), onclick: function () { f.value = d; pinta(); } }); })); } pinta(); f.addEventListener('change', pinta);
    var tid0 = prev.tid || (x && x.tid) || '', ps = el('select', { 'aria-label': 'Propiedad' }, [el('option', { value: '', text: 'Elegí la propiedad' })].concat(L.map(function (p) { return el('option', { value: p.tid, text: dirCorta(p.dir || p.titulo || '') }); }), [el('option', { value: 'otra', text: 'Otra dirección…' })])), po = el('input', { type: 'text', placeholder: 'Dirección', value: prev.prop || (x && x.d ? dirCorta(x.d) : '') }), pof = fld('Dirección', po);
    ps.value = L.some(function (p) { return +p.tid === +tid0; }) ? tid0 : po.value || !L.length ? 'otra' : L.length === 1 ? L[0].tid : ''; function pv() { pof.hidden = ps.value !== 'otra'; } pv(); ps.addEventListener('change', pv);
    var q = el('input', { type: 'text', value: prev.quien || (x ? (consNombre(x) === 'Sin nombre' ? '' : consNombre(x)) : ''), placeholder: 'Nombre' }), t = el('input', { type: 'tel', value: prev.tel || (x && x.t) || '', placeholder: 'Celular' }), msg = el('p', { class: 'hint err', hidden: true });
    function guarda() {
      var p = L.filter(function (y) { return String(y.tid) === ps.value; })[0], prop = p ? dirCorta(p.dir || p.titulo || '') : ps.value === 'otra' ? po.value.trim() : '';
      if (!prop) { msg.textContent = 'Elegí la propiedad.'; msg.hidden = false; return null; }
      var v = { tipo: 'visita', ase: aid, fecha: f.value || hoy, hora: hr.value, prop: prop, tid: p ? +p.tid : null, quien: q.value.trim(), tel: t.value.trim(), res: 'pend', cons: x ? x.id : prev.cons || '', consDoc: x ? x.doc : prev.consDoc || '', nota: prev.nota || '', conf: '' }; if (prev.opo) v.opo = prev.opo;
      var vid = prev.id || gNewId('actividad'); if (prev.id) gUpd('actividad', vid, v); else gSet('actividad', vid, Object.assign(v, { creado: new Date().toISOString(), creadoPor: meNameSafe() }));
      if (x) segAnota(x, 'v', '', true); try { opoVisHook(gGet('actividad', vid)); } catch (e) { console.error(e); }
      closeModal(true); toast('Visita agendada para ' + (dayDiff(v.fecha) === 0 ? 'hoy' : dayDiff(v.fecha) === 1 ? 'mañana' : 'el ' + indDia(v.fecha).toLowerCase()) + ' a las ' + v.hora + '. ' + (M ? 'Te llega al calendario.' : '')); diaRepinta(); return v;
    }
    var wa = el('a', { class: 'btn primary', href: '#', target: '_blank', rel: 'noopener', onclick: function (ev) { var v = guarda(); if (!v) { ev.preventDefault(); return; } var u = waLink(v.tel, visMsg(v)); if (u) ev.currentTarget.setAttribute('href', u); else ev.preventDefault(); } }, icon('chat', 17), 'Guardar y avisarle');
    showModal(prev.id ? 'Cambiar la visita' : 'Agendar una visita', el('div', { class: 'field vis-f' }, dias, el('div', { class: 'grid' }, fld('Día', f), fld('Hora', hr)), fld('Propiedad', ps), pof, el('div', { class: 'grid' }, fld('Quién va', q), fld('Teléfono', t)), msg),
      [el('button', { type: 'button', class: 'btn', text: 'Solo guardar', onclick: guarda }), wa]);
  }
  function visRes(v) {
    if (!diaPuede()) return; var ta = el('input', { type: 'text', placeholder: 'Un comentario, si querés', value: '' });
    function pon(r) {
      var antes = { res: v.res || 'pend', nota: v.nota || '' }; gUpd('actividad', v.id, { res: r, nota: ta.value.trim() || v.nota || '', resEl: isoLoc() }); var vq = null; try { vq = opoVisHook(gGet('actividad', v.id) || v, r); } catch (e) { console.error(e); } closeModal(true);
      var x = v.cons && consAll().filter(function (c) { return c.id === v.cons && c.doc === v.consDoc; })[0]; if (x) consGuarda(x, r === 'no' ? { p: '' } : { p: addDaysStr(todayStr(), r === 'susp' ? 1 : 2) });
      undoToast(r === 'susp' ? 'Anotado. Te lo recordamos mañana para reprogramarla.' : 'Anotado. Va al informe del propietario.', function () { gUpd('actividad', v.id, antes); if (vq) vq(); diaRepinta(); }); diaRepinta();
    }
    showModal('¿Cómo salió la visita?', el('div', { class: 'field' }, el('p', { class: 'sm', text: [v.quien || 'Sin nombre', v.prop, (haceD(v.fecha) ? indDia(v.fecha) + ' ' : 'hoy ') + v.hora].filter(Boolean).join(' · ') }), el('div', { class: 'vis-r' }, [['int', 'Le gustó', 'ok'], ['caro', 'Le pareció cara', 'today'], ['no', 'No es lo que busca', 'muted'], ['oferta', 'Va a ofertar', 'ok'], ['susp', 'No se hizo', 'late']].map(function (r) { return el('button', { type: 'button', class: 'vis-b ' + r[2], text: r[1], onclick: function () { pon(r[0]); } }); })), ta), [el('button', { type: 'button', class: 'btn ghost', text: 'Después', onclick: function () { closeModal(null); } })]);
  }
  /* las visitas agendadas que todavía no se hicieron no cuentan como hechas */
  actDe = (function (o) { return function (aid, tipo) { var L = o.apply(this, arguments); return tipo === 'visita' ? L.filter(function (v) { return !v.hora || visHechas([v]).length; }) : L; }; })(actDe);

  /* ----- seguimiento de cada consulta: a los 3, 10 y 30 días -----
     Las marcas van con la consulta (s): c = contactos [[cuándo, qué]], p = cuándo volver, e = 'n' no va más.
     w le escribió · l lo llamó · h hablaron · s no contestó · v agendó visita · y ya le respondió por otro lado */
  var SEG_DESDE = '2026-12-21T00:00';
  function segC(x) { return ((x.mi && x.mi.c) || []).filter(function (c) { return c[0] >= x.f; }); }
  function segUlt(x) { var c = segC(x); return c.length ? c[c.length - 1] : null; }
  function segFin(x) { var m = x.mi || {}; return m.e && (m.eT || '') >= x.f ? m.e : ''; }
  function segViva(x) { return !!((x.t || x.m) && x.id && x.doc && x.f >= SEG_DESDE && !segFin(x)); }
  function segNueva(x) { return segViva(x) && x.f >= isoDia(3) && !segC(x).length; }
  function segVent(d) { return (d >= 0 && d <= 3) || (d >= 7 && d <= 9) || (d >= 27 && d <= 29); }
  function segToca(x) {
    if (!segViva(x)) return false; var u = segUlt(x), p = (x.mi || {}).p || '';
    if (u) return !!p && segVent(haceD(p)); return segVent(haceD(x.f) - 3);
  }
  function segAnota(x, q, p, callado) {
    if (window.ASE_MODE && !aseLive()) return; var antes = Object.assign({}, x.mi || {}), n = segC(x).length + 1, hoy = todayStr();
    if (p == null) p = q === 's' ? (n <= 2 ? addDaysStr(hoy, 2) : n <= 4 ? addDaysStr(hoy, 7) : '') : n === 1 ? addDaysStr(hoy, q === 'h' || q === 'y' ? 7 : 3) : n === 2 ? addDaysStr(hoy, 7) : n === 3 ? addDaysStr(hoy, 20) : '';
    consGuarda(x, { c: ((x.mi && x.mi.c) || []).concat([[isoLoc(), q]]).slice(-12), p: p, e: '' }); if (callado) return;
    undoToast({ w: 'Anotado: le escribiste.', l: 'Anotado: lo llamaste.', h: 'Anotado: hablaron.', s: 'Anotado: no contestó.', y: 'Listo, ya le respondiste.' }[q] + (p ? ' Te lo recordamos el ' + dmy(p).slice(0, 5) + '.' : ''), function () { consGuarda(x, { c: antes.c || [], p: antes.p || '', e: antes.e || '' }); diaRepinta(); }); diaRepinta();
  }
  function segCierra(x) { var antes = Object.assign({}, x.mi || {}); consGuarda(x, { e: 'n', eT: isoLoc(), p: '' }); undoToast('Listo: ' + consNombre(x) + ' no aparece más en tus seguimientos.', function () { consGuarda(x, { e: antes.e || '', p: antes.p || '' }); diaRepinta(); }); diaRepinta(); }
  function segPospone(x, dias) { consGuarda(x, { p: addDaysStr(todayStr(), dias), c: segC(x).length ? x.mi.c : ((x.mi && x.mi.c) || []).concat([[isoLoc(), 'z']]) }); diaRepinta(); }
  function segFrase(x) {
    var u = segUlt(x), d = x.d ? dirPub(x.d) : '', cp = x.tid ? capPorTid(x.tid) : null, ido = cp && cp.estado === 'baja';
    var t = u && u[1] !== 'z' ? ({ w: 'Le escribiste ', l: 'Lo llamaste ', h: 'Hablaron ', s: 'No contestó ', v: 'Agendaron visita ', y: 'Le respondiste ' }[u[1]] || 'Contacto ') + haceTx(haceD(u[0])) : 'Consultó ' + haceTx(haceD(x.f)); return t + (d ? ' por ' + d : '') + (ido ? '. Ya no está publicada: ofrecele otra' : '');
  }
  function capParecidas(p, L, n) {
    var v = capVenta(p), op = v ? 'v' : 'a', o0 = v || (p.ops || [])[0]; if (!o0 || !o0.precio) return []; var p0 = toUSD(o0.precio, o0.mon);
    return L.filter(function (q) { if (+q.tid === +p.tid || q.estado === 'baja') return false; var w = capVenta(q), o1 = op === 'v' ? w : w ? null : (q.ops || [])[0]; if (!o1 || !o1.precio) return false; var r = toUSD(o1.precio, o1.mon) / p0; return r >= 0.75 && r <= 1.25 && tipoGr(q.tipo) === tipoGr(p.tipo) && zonaCerca(q.loc, p.loc) && (!p.amb || !q.amb || Math.abs(p.amb - q.amb) <= 1); })
      .sort(function (a, b) { return (norm(a.loc) === norm(p.loc) ? 0 : 1) - (norm(b.loc) === norm(p.loc) ? 0 : 1); }).slice(0, n || 3);
  }
  function tipoGr(t) { t = norm(t || ''); return /depart|monoamb|loft|duplex/.test(t) ? 'd' : /^ph/.test(t) || /casa|chalet|quinta/.test(t) ? 'c' : t; }
  function segMsg(x) {
    var n = pri(x.n), M = window.ASE_MODE, yo = M ? aseName(M.asesorId) : meName(), k = segC(x).length, d = x.d ? dirPub(x.d) : 'la propiedad', cp = x.tid ? capPorTid(x.tid) : null, hola = 'Hola' + (n ? ' ' + n : '') + ', soy ' + yo + ', de Coldwell Banker Juntos. ', ido = cp && cp.estado === 'baja';
    if (!k && haceD(x.f) < 3) return consMsg(x);
    var otras = cp ? capParecidas(cp, capsDe(M ? M.asesorId : x.ase).concat(novPortal()), 2) : [], ot = otras.length ? '\n' + otras.map(function (p) { return '• ' + dirPub(p.dir || '') + (p.loc ? ', ' + p.loc : '') + ' · ' + capPrecioTxt(p) + (p.url ? '\n' + p.url : ''); }).join('\n') : '';
    if (ido) return hola + 'La propiedad de ' + d + ' por la que consultaste ya no está disponible.' + (ot ? ' Te paso ' + (otras.length === 1 ? 'otra parecida:' : 'otras parecidas:') + ot : ' ¿Seguís buscando? Contame qué necesitás y te aviso apenas entre algo.');
    if (haceD(x.f) >= 25) return hola + 'Hace unas semanas consultaste por ' + d + '. ¿Seguís buscando?' + (ot ? ' Te paso ' + (otras.length === 1 ? 'esta, que puede servirte:' : 'estas, que pueden servirte:') + ot : ' Si querés, te aviso cuando entre algo parecido.');
    if (haceD(x.f) >= 8 && ot) return hola + 'Te escribo por ' + d + '. Si todavía estás buscando, mirá ' + (otras.length === 1 ? 'esta también:' : 'estas también:') + ot;
    return hola + '¿Pudiste ver la información de ' + d + '? Si querés, coordinamos una visita esta semana.';
  }

  /* ----- propietarios: cada tasación abre su seguimiento ----- */
  function tasSuelta(t) { return !G.prelistings.some(function (p) { return p.tasId === t.id || p.id === 't' + t.id || (p.tass || []).indexOf(t.id) >= 0 || (p.ase === t.ase && norm(p.dir || '') && norm(p.dir).slice(0, 12) === norm((t.s || {}).dir || '').slice(0, 12)); }) && !G.actividad.some(function (b) { return (b.tass || []).indexOf(t.id) >= 0; }); }
  function segTas(aid) {
    return G.tasaciones.filter(function (t) { return t.ase === aid && (t.s || {}).dir && t.creado && haceD(t.creado) <= 35 && tasSuelta(t) && segVent(haceD(t.creado) - 3); });
  }
  function tasAPre(t, f) {
    var s = t.s || {}, id = 't' + t.id, d = Object.assign({ fecha: String(t.creado || '').slice(0, 10) || todayStr(), ase: t.ase, dir: s.dir, loc: s.loc || '', propietario: t.cliente || '', tel: '', resultado: 'seg', op: 'venta', val: 'sis', tasId: t.id, hist: [], creado: new Date().toISOString(), creadoPor: meNameSafe(), auto: 1 }, f || {});
    gSet('prelistings', id, d); return id;
  }
  /* un renglón igual para los tres: consulta, propietario y cliente que busca */
  function segItems(aid) {
    var L = [];
    consDeAse(aid).filter(segToca).forEach(function (x) { L.push({ k: 'cons', x: x, n: consNombre(x), s: segFrase(x), tel: x.t, mail: x.m, foto: (x.tid && (capPorTid(x.tid) || {}).foto) || '', msg: segMsg(x), v: (x.msg ? 2 : 0) + (x.volvio ? 2 : 0) + (x.w ? 1 : 0) + (segUlt(x) ? 3 : 0) }); });
    segTas(aid).forEach(function (t) { var s = t.s || {}, r = null; try { r = tasCalc(t); } catch (e) {} L.push({ k: 'tas', x: t, n: t.cliente || 'Propietario de ' + s.dir, s: 'Tasaste ' + s.dir + ' ' + haceTx(haceD(t.creado)) + (r && r.valorF ? ' en ' + usd(r.valorF) : ''), tel: '', msg: '', v: 9 }); });
    opoRows(aid).filter(opoVence).filter(function (o) { return !segReu(o); }).forEach(function (o) {
      var due = o.lado === 'v', r = o.r, pq = r.proxQ ? cap(r.proxQ) + ' · ' : '';
      L.push({ k: due ? 'due' : 'bus', x: o, n: o.quien, s: pq + (due ? (o.etapa === 'interes' ? 'Quiere ' + (o.op === 'alquiler' ? 'alquilar' : 'vender') + (r.dir || o.desc ? ' (' + (r.dir || o.desc) + ')' : '') + (pq ? '' : ': coordiná la reunión') : (o.etapa === 'contactar' ? 'Dueño directo: ' : '') + (r.dir || o.desc)) + (o.ultimo ? ' · último contacto ' + haceTx(haceD(o.ultimo)) : '') : 'Busca ' + (o.desc || (o.op === 'alquiler' ? 'para alquilar' : 'para comprar'))), tel: o.tel, msg: opoMsgWa(o), v: (due ? 8 : 6) + (o.prio === 'alta' ? 1 : 0), foto: r.foto || '' });
    });
    return L.sort(function (a, b) { return b.v - a.v; });
  }
  /* con una reunión agendada no hay que llamarlo: tiene su renglón, para confirmarla y para contar cómo fue */
  function segReu(o) { return o.etapa === 'agendado' && !!o.r.reuH && haceD(o.r.fecha) <= 15; }
  function segYo() { var M = window.ASE_MODE; return M ? aseName(M.asesorId) : meName(); }
  function segMsgDue(o) {
    var r = o.r, n = pri(r.propietario), d = r.dir ? dirPub(r.dir) : '', la = d ? 'la propiedad de ' + d : 'tu propiedad', e = o.etapa, T = opoTass(r).length || opoAcms(r).length;
    return opoHola(o, n) + (e === 'interes' || e === 'agendado' ? '¿Cuándo te viene bien que pase a ver la propiedad' + (d ? ' de ' + d : '') + '? La reunión es corta y te llevás una idea del valor.' : e === 'contactar' ? 'Vi el aviso de tu propiedad' + (d ? ' de ' + d : '') + ' y me gustaría ayudarte a ' + (o.op === 'alquiler' ? 'alquilarla' : 'venderla') + '. ¿Te puedo llamar?'
      : e === 'reunion' ? (T ? 'Ya tengo lista la tasación de ' + la + '. ¿Cuándo te viene bien que la veamos?' : 'Estoy preparando la tasación de ' + la + '. ¿Cuándo te viene bien que te la muestre?') : e === 'negociando' ? 'Te escribo por ' + la + '. ¿Te quedó alguna duda de lo que hablamos? Cuando quieras, avanzamos.' : e === 'pausa' || e === 'futuro' ? 'Quedamos en hablar más adelante por ' + la + '. ¿Cómo venís con eso?' : e === 'no' ? 'Hace un tiempo hablamos por ' + la + '. ¿Cómo te fue? Si querés, actualizamos el valor y lo vemos de nuevo.' : 'Te escribo por ' + la + '. ¿Pudiste pensar lo que hablamos? Cuando quieras lo vemos.');
  }
  function segMsgBus(o) {
    var r = o.r, n = pri(o.quien), P = (r.props || []).filter(function (p) { return !p.s && p.t && haceD(p.t) <= 20; }), u = P.map(function (p) { return p.t; }).sort().slice(-1)[0], k = P.filter(function (p) { return p.t === u; }).length;
    return opoHola(o, n) + (k ? (k === 1 ? '¿Pudiste ver la propiedad que te pasé? Contame qué te pareció.' : '¿Pudiste ver las propiedades que te pasé? Contame si alguna te gustó.') : o.etapa === 'pausa' || o.etapa === 'futuro' ? 'Quedamos en hablar más adelante. ¿Cómo venís con la búsqueda?' : '¿Seguís buscando? Contame si cambió algo de lo que necesitás y te paso lo que tenemos.');
  }
  function segHecho(it, q) {
    if (it.k === 'cons') { segAnota(it.x, q); return; }
    var hoy = todayStr();
    if (it.k === 'tas') { tasAPre(it.x, { ultimo: hoy, proximo: addDaysStr(hoy, q === 'h' ? 15 : 3), hist: opoSuma({}, q, ''), tass: [it.x.id] }); toast('Anotado. Te lo recordamos en ' + (q === 'h' ? '15' : '3') + ' días.'); diaRepinta(); return; }
    opoAnota(it.x, q, { p: addDaysStr(hoy, q === 'h' ? (it.k === 'due' && !/^(contactar|interes)$/.test(it.x.etapa) ? 15 : 7) : 3) });
  }
  function segNoVa(it) { if (it.k === 'cons') { segCierra(it.x); return; } if (it.k === 'tas') { tasAPre(it.x, { resultado: 'baja', proximo: '' }); toast('Listo.'); diaRepinta(); return; } opoGuardar(it.x, { etapa: 'baja' }); toast('Listo: no aparece más.'); diaRepinta(); }
  function segLuego(it, d) { if (it.k === 'cons') { segPospone(it.x, d); return; } if (it.k === 'tas') { tasAPre(it.x, { proximo: addDaysStr(todayStr(), d) }); diaRepinta(); return; } gUpd(it.x.src, it.x.id, { proximo: addDaysStr(todayStr(), d), recMail: '' }); diaRepinta(); }
  /* sin teléfono no hay seguimiento: se carga ahí mismo */
  function segTel(aid, L, i) {
    var it = L[i], t = el('input', { type: 'tel', placeholder: 'Sumá el teléfono', 'aria-label': 'Teléfono de ' + it.n });
    function g() { var v = t.value.trim(); if (v.replace(/\D/g, '').length < 8) { t.focus(); return; } it.tel = v; if (it.k === 'tas') { var id = tasAPre(it.x, { tel: v, proximo: todayStr() }), o = opoRows(aid).filter(function (y) { return y.id === id; })[0]; if (o) L[i] = { k: 'due', x: o, n: it.n, s: it.s, tel: v, msg: segMsgDue(o), v: 9 }; } else { gUpd(it.x.src, it.x.id, { tel: v }); } segRepasa(aid, L, i); }
    t.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); g(); } });
    return el('div', { class: 'seg-te' }, t, el('button', { type: 'button', class: 'btn', text: 'Guardar', onclick: g }));
  }
  /* una tasación suelta pasa a tener su ficha */
  function segConFicha(aid, it) { var id = tasAPre(it.x, { proximo: todayStr(), tass: [it.x.id] }), o = opoDe('prelistings', id); return o ? { k: 'due', x: o, n: it.n, s: it.s, tel: it.tel, msg: opoMsgWa(o), v: 9 } : it; }
  /* de a uno, con botones grandes */
  function segRepasa(aid, L, i) {
    if (!diaPuede()) return; i = i || 0; var it = L[i]; if (!it) { closeModal(true); toast(L.length === 1 ? 'Listo.' : 'Listo: repasaste los ' + L.length + '.'); diaRepinta(); return; }
    var toco = false; function sig() { segRepasa(aid, L, i + 1); }
    function paso2() {
      if (it.k === 'tas') it = L[i] = segConFicha(aid, it); if (it.k !== 'cons') { toco = false; opoAnotar(it.x, 'h', sig); return; }
      body.replaceChildren(el('p', { class: 'sm', text: 'Hablaste con ' + it.n + '. ¿Cómo sigue?' }), el('div', { class: 'vis-r' }, el('button', { type: 'button', class: 'vis-b ok', text: 'Agendar una visita', onclick: function () { segAnota(it.x, 'h', '', true); closeModal(true); setTimeout(function () { visForm(aid, it.x); }, 60); } }),
        [['Lo llamo mañana', 1], ['En una semana', 7], ['En un mes', 30]].map(function (o) { return el('button', { type: 'button', class: 'vis-b', text: o[0], onclick: function () { segAnota(it.x, 'h', addDaysStr(todayStr(), o[1]), true); sig(); } }); }), el('button', { type: 'button', class: 'vis-b', text: 'Busca otra cosa', onclick: function () { segAnota(it.x, 'h', '', true); closeModal(true); setTimeout(function () { busDeCons(it.x, aid); }, 60); } })));
    }
    var wa = it.tel ? waLink(it.tel, it.msg) : null, tel = String(it.tel || '').replace(/[^\d+]/g, ''), ul = it.k === 'due' || it.k === 'bus' ? opoUlt(it.x) : null;
    var body = el('div', { class: 'seg-c' }, el('div', { class: 'seg-q' }, it.foto ? el('img', { src: it.foto, alt: '', referrerpolicy: 'no-referrer' }) : null, el('div', {}, el('b', { text: it.n }), el('span', { class: 'sm', text: it.s }), it.k === 'cons' && it.x.msg ? el('span', { class: 'cs-msg', text: '«' + it.x.msg + '»' }) : null, it.k === 'cons' && (it.x.mi || {}).n ? el('span', { class: 'sm', text: 'Nota: ' + it.x.mi.n }) : null, ul ? el('span', { class: 'cs-msg', text: 'La última vez (' + opoFe(ul.f) + '): ' + opoUltTx(ul) }) : null, it.k === 'cons' ? null : el('button', { type: 'button', class: 'linkish', text: 'Ver su ficha', onclick: function () { toco = false; if (it.k === 'tas') it = segConFicha(aid, it); opoIr(it.x.src, it.x.id); } }))),
      el('div', { class: 'seg-a' }, wa ? el('a', { class: 'btn primary', autofocus: '', href: wa, target: '_blank', rel: 'noopener', onclick: function () { toco = 'w'; } }, icon('chat', 17), 'WhatsApp') : null, tel ? el('a', { class: 'btn', href: 'tel:' + tel, onclick: function () { toco = 'l'; } }, icon('phone', 16), 'Llamar') : it.k === 'cons' ? el('p', { class: 'sm', text: 'Sin teléfono: ' + (it.mail || '') }) : segTel(aid, L, i)),
      el('b', { class: 'sm seg-t', text: '¿Qué pasó?' }), el('div', { class: 'seg-b' }, el('button', { type: 'button', class: 'btn', text: 'Hablamos', onclick: paso2 }), el('button', { type: 'button', class: 'btn', text: 'Le escribí', onclick: function () { segHecho(it, 'w'); sig(); } }), el('button', { type: 'button', class: 'btn', text: 'No contestó', onclick: function () { segHecho(it, 's'); sig(); } }), el('button', { type: 'button', class: 'btn', text: 'No va más', onclick: function () { segNoVa(it); sig(); } })),
      el('div', { class: 'seg-l' }, el('span', { class: 'sm', text: 'Recordámelo' }), [['mañana', 1], ['en una semana', 7], ['en un mes', 30]].map(function (o) { return el('button', { type: 'button', class: 'chip', text: o[0], onclick: function () { segLuego(it, o[1]); sig(); } }); })));
    showModal(L.length > 1 ? 'Seguimientos · ' + (i + 1) + ' de ' + L.length : 'Seguimiento', body, [el('button', { type: 'button', class: 'btn ghost', text: 'Cerrar', onclick: function () { closeModal(null); } }), L.length > 1 ? el('button', { type: 'button', class: 'btn', text: i + 1 < L.length ? 'Pasar al siguiente' : 'Terminar', onclick: function () { if (toco) segHecho(it, toco); sig(); } }) : null].filter(Boolean)).then(function (v) { if (v == null && toco) segHecho(it, toco); });
  }
  var busDeCons = null;   /* de una consulta a su ficha: 28_oportficha.js */

  /* con estos todavía no hubo reunión: no cuentan como prelisting */
  function preSin(p) { return p.etapa === 'contactar' || p.etapa === 'interes'; }
  /* los contactos de los seguimientos suman solos en «Tu semana» */
  function djSolos(aid) { var m = {}; try { consDeAse(aid).forEach(function (x) { ((x.mi && x.mi.c) || []).forEach(function (c) { if (c[1] === 'h' || c[1] === 'v') { var f = c[0].slice(0, 10); m[f] = (m[f] || 0) + 1; } }); }); G.prelistings.concat(G.actividad.filter(function (b) { return b.tipo === 'busqueda'; })).forEach(function (p) { if (p.ase === aid) (p.hist || []).forEach(function (h) { if (opoHablo(h)) m[h.f] = (m[h.f] || 0) + 1; }); }); } catch (e) {} return m; }
  djCont = (function (o) { return function (aid) { var C = o.apply(this, arguments), S = djSolos(aid); Object.keys(S).forEach(function (f) { C[f] = (+C[f] || 0) + S[f]; }); return C; }; })(djCont);
  djPoner = (function (o) { return function (aid, f, v) { return o.call(this, aid, f, Math.max(0, (+v || 0) - (djSolos(aid)[f] || 0))); }; })(djPoner);
  /* una tasación hecha es una reunión con un propietario: cuenta aunque no la hayan anotado aparte */
  function tasSueltas(aid, d, h) { return G.tasaciones.filter(function (t) { var f = String(t.creado || '').slice(0, 10); return t.ase === aid && (t.s || {}).dir && f >= d && (!h || f <= h) && tasSuelta(t); }).length; }
  negMetricas = (function (o) { return function (a, P) {
    var keep = G.prelistings, extra = [], d = (P || negPer()).d;
    try { extra = G.tasaciones.filter(function (t) { return t.ase === a.id && (t.s || {}).dir && String(t.creado || '').slice(0, 10) >= d && tasSuelta(t); }).map(function (t) { return { id: 't' + t.id, ase: a.id, fecha: String(t.creado).slice(0, 10), resultado: 'seg' }; }); } catch (e) {}
    G.prelistings = keep.filter(function (p) { return !preSin(p); }).concat(extra); try { return o.apply(this, arguments); } finally { G.prelistings = keep; }
  }; })(negMetricas);
  djRango = (function (o) { return function (aid, d, h) { var r = o.apply(this, arguments), n = tasSueltas(aid, d, h), c = G.prelistings.filter(function (p) { return p.ase === aid && preSin(p) && String(p.fecha) >= d && String(p.fecha) <= h; }).length; r.pre = Math.max(0, r.pre + n - c); r.reu = r.cac + r.pre; r.vis = visHechas(G.actividad.filter(function (v) { return v.ase === aid && v.tipo === 'visita' && String(v.fecha) >= d && String(v.fecha) <= h; })).length; return r; }; })(djRango);

  /* ----- a quién ofrecerle lo que entra o baja de precio ----- */
  var ZONAS_CERCA = [['olivos', 'la lucila', 'vicente lopez', 'florida', 'florida oeste', 'munro', 'villa martelli', 'carapachay', 'villa adelina'], ['martinez', 'acassuso', 'san isidro', 'la lucila', 'beccar', 'boulogne', 'villa adelina'], ['san fernando', 'victoria', 'virreyes', 'beccar', 'tigre', 'rincon de milberg', 'don torcuato', 'general pacheco', 'benavidez'], ['nunez', 'belgrano', 'colegiales', 'saavedra', 'coghlan', 'villa urquiza', 'palermo'], ['palermo', 'recoleta', 'colegiales', 'villa crespo', 'almagro', 'barrio norte', 'retiro'], ['caballito', 'almagro', 'villa crespo', 'boedo', 'flores', 'parque chacabuco', 'paternal'], ['balvanera', 'almagro', 'san nicolas', 'monserrat', 'recoleta', 'congreso', 'san cristobal', 'microcentro'], ['villa urquiza', 'villa pueyrredon', 'saavedra', 'coghlan', 'villa ortuzar', 'parque chas', 'agronomia', 'villa devoto', 'villa del parque']];
  function zonaCerca(a, b) { a = norm(a || ''); b = norm(b || ''); if (!a || !b) return false; return a === b || ZONAS_CERCA.some(function (Z) { return Z.indexOf(a) >= 0 && Z.indexOf(b) >= 0; }); }
  /* lo nuevo de la oficina de los últimos 15 días va con el perfil de cada asesor (es lo mismo que está publicado) */
  function novedades() {
    var d0 = addDaysStr(todayStr(), -15), L = [];
    capUnicas(capAct()).forEach(function (p) {
      var pr = p.precios || [], u = pr[pr.length - 1], a = pr[pr.length - 2], baja = null, f = String(p.alta || p.primeraVez || '').slice(0, 10);
      if (u && a && u.f >= d0) { var n = capPrecioUSD({ ops: u.ops }), v = capPrecioUSD({ ops: a.ops }); if (n && v && n < v * 0.99) baja = { f: u.f, de: v }; }
      if (f < d0 && !baja) return;
      L.push({ tid: p.tid, dir: dirPub(p.dir || ''), loc: p.loc || '', tipo: p.tipo || '', ops: p.ops, amb: p.amb || null, sup: capM2(p), foto: p.foto || '', url: p.url || '', a: capAse(p) || '', q: capAse(p) ? aseName(capAse(p)) : '', f: baja ? baja.f : f, de: baja ? baja.de : 0 });
    });
    return L.sort(function (x, y) { return x.f < y.f ? 1 : -1; }).slice(0, 40);
  }
  var _nov = { k: '', L: [] };
  buildPortal = (function (o) { return function (a) { var P = o.apply(this, arguments); try { var k = CAP.v + '|' + G.captaciones.length + '|' + todayStr() + '|' + (G.captaciones[0] || {}).ultimaVez; if (_nov.k !== k || Date.now() - (_nov.t || 0) > 6e4) _nov = { k: k, L: novedades(), t: Date.now() }; P.nov = _nov.L; } catch (e) {} return P; }; })(buildPortal);
  function novPortal() { var M = window.ASE_MODE; return M && M.portal && M.portal.nov ? M.portal.nov : window.ASE_MODE ? [] : novedades(); }
  /* quiénes de esa lista de consultas buscaban algo así */
  function interesados(p, rows) {
    var v = capVenta(p) || null, o0 = v || (p.ops || [])[0]; if (!o0 || !o0.precio) return []; var p0 = toUSD(o0.precio, o0.mon), vis = {}, L = [];
    rows.forEach(function (x) {
      if (!(x.t || x.m) || !x.tid || +x.tid === +p.tid || segFin(x) || x.f < isoDia(150)) return; var q = capPorTid(x.tid); if (!q) return;
      var w = capVenta(q), o1 = v ? w : w ? null : (q.ops || [])[0]; if (!o1 || !o1.precio) return; var r = p0 / toUSD(o1.precio, o1.mon); if (r < 0.75 || r > 1.2) return;
      if (tipoGr(q.tipo) !== tipoGr(p.tipo) || !zonaCerca(q.loc, p.loc) || (p.amb && q.amb && Math.abs(p.amb - q.amb) > 1)) return;
      var k = String(x.t || x.m).replace(/\D/g, '').slice(-8) || x.m; if (vis[k]) return; vis[k] = 1; L.push(x);
    });
    return L;
  }
  /* primero los que cargó en Oportunidades y buscan algo así; después, los que consultaron por algo parecido */
  function novInter(aid) {
    var ok = diaDe(aid).nov || {}, R = consDeAse(aid), B = opoRows(aid).filter(function (x) { return x.lado === 'c' && opoAbierta(x) && x.tel; }); if (!R.length && !B.length) return [];
    return novPortal().filter(function (p) { return !ok[p.tid + (p.de ? 'b' : '')]; }).map(function (p) {
      var T = {}, L = B.filter(function (x) { return opoSirve(x.r, p) >= 0 && (p.de || !(x.r.props || []).some(function (q) { return +q.tid === +p.tid; })); }).map(function (x) { T[relTelK(x.tel)] = 1; return { n: x.quien, t: x.tel, m: x.r.mail || '', d: '', f: x.fecha || '', opo: x }; });
      return { p: p, L: L.concat(interesados(p, R).filter(function (c) { return !T[relTelK(c.t)]; })) };
    }).filter(function (x) { return x.L.length; }).sort(function (a, b) { return b.L.length - a.L.length; });
  }
  function ofrMsg(x, p) { var n = pri(x.n), pr = capPrecioTxt(p); return (x.opo ? opoHola(x.opo, n) : 'Hola' + (n ? ' ' + n : '') + ', soy ' + segYo() + ', de Coldwell Banker Juntos. ') + (x.d ? 'Consultaste por ' + dirPub(x.d) + ' y ' + (p.de ? 'bajó de precio' : 'entró') : p.de ? 'Bajó de precio' : 'Entró') + ' una que te puede interesar: ' + [p.tipo, p.amb ? p.amb + ' ambientes' : '', p.loc].filter(Boolean).join(', ') + (pr ? ', ' + pr : '') + '.' + (p.url ? '\n' + p.url : '') + '\n¿Querés que coordinemos para verla?'; }
  function novVer(aid, o) {
    var p = o.p, de = p.a && p.a !== aid ? p.q || (gGet('asesores', p.a) ? aseName(p.a) : '') : '', k = p.tid + (p.de ? 'b' : ''), hechos = 0;
    showModal('A quién ofrecerle ' + (p.dir || 'esta propiedad'), el('div', { class: 'ofr' }, el('div', { class: 'seg-q' }, p.foto ? el('img', { src: p.foto, alt: '', referrerpolicy: 'no-referrer' }) : null, el('div', {}, el('b', { text: [p.dir, p.loc].filter(Boolean).join(', ') }), el('span', { class: 'sm', text: [capPrecioTxt(p), p.tipo, p.amb ? p.amb + ' amb.' : '', p.de ? 'bajó de ' + usd(p.de) : 'entró ' + haceTx(haceD(p.f)), de ? 'la tiene ' + de : ''].filter(Boolean).join(' · ') }))),
      el('p', { class: 'sm', text: (o.L.length === 1 ? 'A esta persona le puede interesar' : 'A estas ' + o.L.length + ' personas les puede interesar') + ', por lo que buscan o por lo que consultaron.' }),
      el('div', { class: 'cs-list' }, o.L.slice(0, 40).map(function (x) { var wa = waLink(x.t, ofrMsg(x, p)); return el('div', { class: 'ofr-r' }, el('div', {}, el('b', { text: consNombre(x) }), el('span', { class: 'sm', text: x.opo ? 'Busca ' + (x.opo.desc || 'con vos') : (x.d ? 'Consultó por ' + dirPub(x.d) + ' ' : 'Consultó ') + haceTx(haceD(x.f)) })), wa ? el('a', { class: 'btn sm-btn', href: wa, target: '_blank', rel: 'noopener', onclick: function (ev) { ev.currentTarget.classList.add('ya'); hechos++; if (aseLive() || !window.ASE_MODE) { if (x.opo) setTimeout(function () { opoEnviadas(opoYa(x.opo), [p]); }, 60); else segAnota(x, 'w', null, true); } } }, icon('chat', 15), 'Escribirle') : el('span', { class: 'sm', text: x.m || '' })); }))),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Después', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Listo, no mostrar más', onclick: function () { diaPon(aid, 'nov', k, todayStr()); closeModal(true); diaRepinta(); } })]);
  }

  /* ----- perfil: lo completa cada uno ----- */
  function perfilFalta(a) { var d = diaDe(a.id).perfil || {}, F = []; if (!a.tel && !d.tel) F.push('teléfono'); if (!a.nacimiento && !d.nacimiento) F.push('cumpleaños'); if (!a.foto && !d.foto) F.push('foto'); return F; }
  function perfilForm(a) {
    if (!diaPuede()) return; var d = Object.assign({}, diaDe(a.id).perfil || {}), foto = d.foto || a.foto || '';
    var tel = el('input', { type: 'tel', value: a.tel || d.tel || '', placeholder: '11 5555 5555' }), nac = el('input', { type: 'date', value: a.nacimiento || d.nacimiento || '' }), con = el('input', { type: 'date', value: a.contrato || d.contrato || '' }), im = el('span', { class: 'pf-i' }), fi = el('input', { type: 'file', accept: 'image/*', hidden: true });
    function pf() { im.replaceChildren(foto ? el('img', { src: foto, alt: 'Tu foto' }) : icon('user', 34)); } pf();
    fi.addEventListener('change', async function () { var f = fi.files[0]; fi.value = ''; if (!f) return; try { foto = await perfilRecorta(f); pf(); } catch (e) { toast('No se pudo leer esa foto. Probá con otra.', { kind: 'error' }); } });
    showModal('Tus datos', el('div', { class: 'field' }, el('div', { class: 'pf-f' }, im, el('div', {}, el('button', { type: 'button', class: 'btn sm-btn', text: foto ? 'Cambiar la foto' : 'Subir una foto', onclick: function () { fi.click(); } }), el('span', { class: 'sm', text: 'Sale en tus informes y en la oficina.' })), fi), fld('Celular', tel), el('div', { class: 'grid' }, fld('Cumpleaños', nac), fld('Último contrato firmado', con, 'Si no te acordás, dejalo vacío.'))),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () {
        [['tel', tel.value.trim()], ['nacimiento', nac.value], ['contrato', con.value], ['foto', foto]].forEach(function (x) { if (x[1] && x[1] !== (d[x[0]] || '')) diaPon(a.id, 'perfil', x[0], x[1]); }); diaPon(a.id, 'perfil', 'ok', todayStr()); closeModal(true); toast('Guardado. Gracias.'); diaRepinta(); } })]);
  }
  function perfilRecorta(file) { return new Promise(function (res, rej) { var u = URL.createObjectURL(file), i = new Image(); i.onload = function () { var n = Math.min(i.width, i.height), c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(i, (i.width - n) / 2, Math.max(0, (i.height - n) / 3), n, n, 0, 0, 256, 256); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.82)); }; i.onerror = rej; i.src = u; }); }
  /* la oficina lo pasa solo a la ficha: completa lo que falta y actualiza lo que cambió el asesor */
  function perfilPasa() {
    if (window.ASE_MODE || !gDb || !canGestion() || !gReady.asesores || !gReady.dia) return;
    G.dia.forEach(function (d) { var a = gGet('asesores', d.id), p = d.perfil || {}; if (!a) return; var f = {}, ap = a.perfilT || {}; ['tel', 'nacimiento', 'contrato', 'foto', 'dni'].forEach(function (k) { if (p[k] && p[k] !== a[k] && ap[k] !== p[k].slice(0, 60)) { f[k] = p[k]; } }); if (!Object.keys(f).length) return; f.perfilT = Object.assign({}, ap); Object.keys(f).forEach(function (k) { if (k !== 'perfilT') f.perfilT[k] = String(f[k]).slice(0, 60); }); gUpd('asesores', a.id, f); });
  }
  gRefresh = (function (o) { return function () { var r = o.apply(this, arguments); try { perfilPasa(); } catch (e) {} return r; }; })(gRefresh);
  buildPortal = (function (o) { return function (a) { var P = o.apply(this, arguments); if (P.a) { if (a.foto) P.a.foto = a.foto; if (a.contrato) P.a.contrato = a.contrato; } return P; }; })(buildPortal);
  aseAv = (function (o) { return function (id) { var n = o.apply(this, arguments); try { var a = gGet('asesores', id), f = a && (a.foto || (window.ASE_MODE && (diaDe(id).perfil || {}).foto)); if (f && /^data:image|^https:/.test(f) && n) { n.textContent = ''; n.classList.add('con-foto'); n.append(el('img', { src: f, alt: '' })); } } catch (e) {} return n; }; })(aseAv);

  /* ----- alquileres que vencen y clientes después del cierre ----- */
  function postCierre(aid) {
    var hoy = todayStr(), ok = diaDe(aid).post || {}, L = [];
    cReal().forEach(function (c) {
      if (aid && !cShare(c, aid)) return; var d = haceD(c.fecha), dir = dirCorta(c.direccion || '');
      if (/alquiler/.test(c.operacion || '')) { var v = alqVence(c); if (v) { var q = dayDiff(v); if (q <= 90 && q >= -30 && !ok['a' + c.id]) L.push({ k: 'a' + c.id, c: c, tipo: 'alq', d: q, t: q < 0 ? 'Venció el alquiler de ' + dir : 'Vence un alquiler: ' + dir, s: (q < 0 ? haceTx(-q) : 'En ' + q + ' días, el ' + dmy(v)) + '. Hablá con el propietario: renovar o volver a publicar.' }); } return; }
      if (d >= 7 && d <= 21 && !ok['r' + c.id]) L.push({ k: 'r' + c.id, c: c, tipo: 'res', d: d, t: 'Pedir la reseña de ' + dir, s: 'Se firmó ' + haceTx(d) + '. Es el mejor momento para pedirla.' });
      if (d >= 365 && d <= 372 && !ok['y' + c.id]) L.push({ k: 'y' + c.id, c: c, tipo: 'anio', d: d, t: 'Saludar por el año de ' + dir, s: 'Se cumple un año de la firma. Un mensaje corto alcanza: de ahí salen las recomendaciones.' });
    });
    return L;
  }
  function alqVence(c) { var m = +c.duracion || +c.meses || 0; if (!m || !c.fecha) return ''; var d = parseDay(String(c.inicioAlq || c.fecha).slice(0, 10)); d.setMonth(d.getMonth() + m); return dayStr(d); }
  function postMsg(o) { var l = gConf.resena || '', yo = segYo(); return o.tipo === 'res' ? 'Hola, ¿cómo estás? Soy ' + yo + ', de Coldwell Banker Juntos. Fue un gusto acompañarte en la operación. Si tenés un minuto, nos ayuda mucho que nos dejes una reseña en Google' + (l ? ': ' + l : '.') : o.tipo === 'anio' ? 'Hola, ¿cómo estás? Soy ' + yo + ', de Coldwell Banker Juntos. Hoy se cumple un año de la firma y quería saludarte. ¡Espero que todo vaya muy bien! Cualquier cosa que necesites, acá estoy.' : 'Hola, ¿cómo estás? Soy ' + yo + ', de Coldwell Banker Juntos. Te escribo porque se acerca el vencimiento del contrato de alquiler. ¿Querés que veamos si lo renovamos o lo volvemos a publicar?'; }
  function postVer(aid, o) {
    if (!diaPuede()) return; var ta = el('textarea', { rows: 5 }); ta.value = postMsg(o); function listo() { diaPon(aid, 'post', o.k, todayStr()); closeModal(true); toast('Listo.'); diaRepinta(); }
    showModal(o.t, el('div', { class: 'field' }, el('p', { class: 'sm', text: o.s }), ta), [el('button', { type: 'button', class: 'btn ghost', text: 'Ya está', onclick: listo }), el('button', { type: 'button', class: 'btn', text: 'Copiar', onclick: function () { copyText(ta.value); listo(); } }), el('a', { class: 'btn primary', href: '#', target: '_blank', rel: 'noopener', onclick: function (ev) { ev.currentTarget.setAttribute('href', 'https://wa.me/?text=' + encodeURIComponent(ta.value)); setTimeout(listo, 50); } }, icon('chat', 17), 'WhatsApp')]);
  }

  /* ----- la lista de hoy ----- */
  function diaRepinta() { setTimeout(function () { try { if (window.ASE_MODE) { gFill(); } else { gRenderView(); if (gOpen && !$('#gp').hidden) gFill(); } } catch (e) {} }, 30); }
  function diaIr(tab, sub) { return function () { gOpen = { t: 'ase', id: window.ASE_MODE.asesorId, tab: tab, sub: sub || '', draft: {} }; gFill(); gPageSync(); try { $('#gpBody').scrollTop = 0; window.scrollTo(0, 0); aseSideSync(); } catch (e) {} }; }
  function diaItems(a) {
    var aid = a.id, hoy = todayStr(), L = [], ahora = new Date(), vivo = true;
    function add(n, ico, tono, t, s, btn, fn, ex) { L.push(Object.assign({ n: n, ico: ico, tono: tono, t: t, s: s, btn: btn, fn: fn }, ex || {})); }
    /* visitas de hoy y las que faltan contar */
    G.actividad.filter(function (v) { return v.ase === aid && visPend(v); }).sort(function (x, y) { return (x.fecha + x.hora) < (y.fecha + y.hora) ? -1 : 1; }).forEach(function (v) {
      var c = visCuando(v), d = dayDiff(v.fecha), q = pri(v.quien) || 'sin nombre';
      if (c < new Date(ahora - 36e5)) { if (haceD(v.fecha) <= 10) add(95, 'calendar', 'n', '¿Cómo salió la visita con ' + q + '?', v.prop + ' · ' + (haceD(v.fecha) ? haceTx(haceD(v.fecha)) : 'hoy') + ' a las ' + v.hora, 'Contar', function () { visRes(v); }); }
      else if (d <= 1) { var wa = waLink(v.tel, visMsg(v, 'conf')); add(d ? 70 : 100, 'calendar', 'n', (d ? 'Mañana ' : '') + v.hora + ' · Visita en ' + v.prop, 'Con ' + q + (v.conf ? '. Ya le confirmaste.' : wa ? '. Confirmale antes de salir.' : ''), v.conf || !wa ? 'Cambiar' : 'Confirmar', v.conf || !wa ? function () { visForm(aid, null, v); } : function () { if (diaPuede()) gUpd('actividad', v.id, { conf: isoLoc() }); diaRepinta(); }, v.conf || !wa ? {} : { href: wa }); }
    });
    /* reuniones con propietarios: la de hoy, la de mañana y la que falta contar */
    opoRows(aid).filter(function (o) { return o.etapa === 'agendado' && o.r.reuH; }).forEach(function (o) {
      var r = o.r, c = new Date(r.fecha + 'T' + r.reuH), d = dayDiff(r.fecha), wa = waLink(o.tel, opoMsgWa(o)), dir = r.dir ? dirCorta(r.dir) : '';
      if (c < new Date(ahora - 36e5)) { if (haceD(r.fecha) <= 15) add(94, 'users', 'n', '¿Cómo te fue en la reunión con ' + o.quien + '?', [dir, (haceD(r.fecha) ? haceTx(haceD(r.fecha)) : 'hoy') + ' a las ' + r.reuH].filter(Boolean).join(' · '), 'Contar', function () { if (diaPuede()) opoAnotar(o, 'r'); }); }
      else if (d <= 1) add(d ? 69 : 99, 'users', 'n', (d ? 'Mañana ' : '') + r.reuH + ' · Reunión con ' + o.quien, dir + (r.reuC ? '. Ya le confirmaste.' : wa ? '. Confirmale antes de salir.' : ''), r.reuC || !wa ? 'Ver ficha' : 'Confirmar', r.reuC || !wa ? function () { opoIr(o.src, o.id); } : function () { if (diaPuede()) gUpd(o.src, o.id, { reuC: isoLoc() }); diaRepinta(); }, r.reuC || !wa ? {} : { href: wa });
    });
    G.guardias.filter(function (g) { return g.aseId === aid && g.fecha >= hoy && dayDiff(g.fecha) <= 1 && guaHoras(g) > -4; }).forEach(function (g) { add(dayDiff(g.fecha) ? 60 : 92, 'shield', 'n', (dayDiff(g.fecha) ? 'Mañana tenés guardia' : 'Hoy tenés guardia'), 'De ' + GUA_T[g.turno].h + ' en la oficina', 'Ver', diaIr('guard')); });
    G.guardias.filter(function (g) { return g.busca && g.aseId !== aid && guaHoras(g) > 0 && dayDiff(g.fecha) <= 3; }).slice(0, 1).forEach(function (g) { add(30, 'hand', 'm', (g.nombre || 'Un asesor') + ' busca reemplazo', 'Guardia del ' + guaDia(g.fecha) + ', ' + GUA_T[g.turno].h, 'Ver', diaIr('guard')); });
    /* plata y reservas */
    var pl = G.reservas.filter(function (x) { return x.estado !== 'cerrada' && (x.asesorIds || []).indexOf(aid) >= 0 && rPagos(x).some(function (p) { return p.estado === 'asesor' && +p.monto; }); });
    pl.forEach(function (x) { var ps = rPagos(x).filter(function (p) { return p.estado === 'asesor' && +p.monto; }); add(98, 'wallet', 'l', 'Llevá el dinero de la reserva a la oficina', dirCorta(x.propiedad || '') + ' · ' + ps.map(function (p) { return money(+p.monto, p.moneda); }).join(' + '), 'Ver', diaIr('ops')); });
    G.reservas.filter(function (x) { return (x.asesorIds || []).indexOf(aid) >= 0; }).forEach(function (x) {
      if (x.estado === 'pendiente' && x.vence && dayDiff(x.vence) <= 2 && dayDiff(x.vence) >= -5) add(88, 'clock', 'a', dayDiff(x.vence) < 0 ? 'Venció la reserva de ' + dirCorta(x.propiedad || '') : 'Vence la reserva de ' + dirCorta(x.propiedad || ''), relDue(x.vence).text.replace(/^./, function (c) { return c.toUpperCase(); }) + '. ¿Hay respuesta del propietario?', 'Ver', diaIr('ops'));
      if (x.estado === 'aceptada' && x.fechaFirma && dayDiff(x.fechaFirma) >= 0 && dayDiff(x.fechaFirma) <= 5) add(dayDiff(x.fechaFirma) <= 1 ? 90 : 65, 'key', 'o', 'Firma prevista ' + relDue(x.fechaFirma).text + ': ' + dirCorta(x.propiedad || ''), 'Revisá que estén los papeles y el dinero.', 'Ver', diaIr('ops'));
    });
    /* cargas devueltas por la oficina */
    try { carDe(aid).concat(edLista(aid)).filter(function (c) { return c.estado === 'observada'; }).forEach(function (c) { var ob = (c.obs || []).slice(-1)[0]; add(85, 'alert', 'a', 'La oficina pidió cambios en ' + (c.ed ? edTitulo(c) : dirCorta(carDir(c)) || 'una propiedad'), ob ? '«' + ob.x + '»' : '', 'Corregir', function () { carAbrir(c.id, 'env'); }); }); } catch (e) {}
    /* onboarding */
    try { var ob = aseOnbData(a); if (ob && !ob.viejo && !ob.fin && !ob.est) {
      if (!ob.exp && ob.cur <= 12) { var fa = ob.tasks.filter(function (t) { return t.e === ob.cur && t.cu !== 'e' && !t.done && !t.na; }).length, de = dayDiff(ob.f[ob.cur - 1]); add(de <= 1 ? 82 : 45, 'grad', 'n', 'Encuentro ' + ob.cur + ' de la inducción ' + (de === 0 ? 'hoy' : de === 1 ? 'mañana' : 'el ' + indDia(ob.f[ob.cur - 1]).toLowerCase()), ob.hora + (fa ? '. Te ' + (fa === 1 ? 'falta 1 tarea' : 'faltan ' + fa + ' tareas') + ' para traer.' : '. Ya tenés todo listo.'), 'Ver', diaIr('onb')); }
      else if (ob.late) add(50, 'grad', 'a', ob.late === 1 ? '1 tarea del onboarding vencida' : ob.late + ' tareas del onboarding vencidas', '', 'Ver', diaIr('onb'));
    } } catch (e) {}
    /* seguimientos: los propietarios primero; las consultas juntas si son muchas */
    var S = segItems(aid), P = S.filter(function (i) { return i.k === 'tas' || i.k === 'due'; }), R = S.filter(function (i) { return P.indexOf(i) < 0; });
    P.slice(0, 2).forEach(function (i) { add(76, 'phone', 'a', 'Llamar a ' + i.n, i.s, 'Abrir', function () { segRepasa(aid, [i]); }); }); if (P.length > 2) add(75, 'phone', 'a', (P.length - 2) + (P.length === 3 ? ' propietario más' : ' propietarios más') + ' para llamar', P.slice(2, 5).map(function (i) { return i.n; }).join(', '), 'Repasar', function () { segRepasa(aid, P.slice(2)); });
    if (R.length && R.length <= 2) R.forEach(function (i) { add(68, 'chat', 'n', 'Volver a hablar con ' + i.n, i.s, 'Abrir', function () { segRepasa(aid, [i]); }); }); else if (R.length) add(68, 'chat', 'n', R.length + ' personas para volver a contactar', R.slice(0, 3).map(function (i) { return i.n; }).join(', ') + ' y otras', 'Repasar', function () { segRepasa(aid, R); });
    /* propiedades: vencimientos, informes e interesados */
    vtoProx(aid).slice(0, 3).forEach(function (x) { add(x.i.d <= 5 ? 86 : x.i.d <= 15 ? 72 : 52, 'alert', x.i.d <= 5 ? 'l' : 'a', x.i.d < 0 ? 'Autorización vencida' : 'Vence una autorización', dirCorta(x.p.dir || '') + ', ' + (x.i.d < 0 ? haceTx(-x.i.d) : x.i.d === 0 ? 'hoy' : 'en ' + x.i.d + (x.i.d === 1 ? ' día' : ' días')), 'Renovar', function () { vtoForm(aid, x.p); }); });
    var I = capsDe(aid).filter(function (p) { return infToca(aid, p); }); if (I.length && I.length <= 2) I.forEach(function (p) { var o = estDe(p), d = duenoDe(aid, p.tid); add(58, 'send', 'o', 'Mandarle el informe ' + (d && pri(d.n) ? 'a ' + pri(d.n) : 'al propietario'), dirCorta(p.dir || '') + ': ' + o.c30 + (o.c30 === 1 ? ' consulta' : ' consultas') + ' en 30 días' + (o.vistas ? ', ' + fmtN(o.vistas) + ' vistas' : ''), 'Mandar', function () { infForm(aid, p); }); });
    else if (I.length) add(58, 'send', 'o', I.length + ' informes para tus propietarios', I.slice(0, 3).map(function (p) { return dirPub(p.dir || ''); }).join(', '), 'Mandar', function () { infCola(aid, I, 0); });
    novInter(aid).slice(0, 2).forEach(function (o) { add(56, 'target', 'o', (o.L.length === 1 ? '1 persona' : o.L.length + ' personas') + ' para ofrecerle ' + (o.p.dir || 'una propiedad nueva'), (o.p.de ? 'Bajó de precio' : 'Entró ' + haceTx(haceD(o.p.f))) + ' · ' + [capPrecioTxt(o.p), o.p.loc].filter(Boolean).join(' · '), 'Ver', function () { novVer(aid, o); }); });
    postCierre(aid).slice(0, 3).forEach(function (o) { add(o.tipo === 'alq' ? (o.d <= 30 ? 74 : 48) : 40, o.tipo === 'alq' ? 'home' : 'gift', o.tipo === 'alq' ? 'a' : 'o', o.t, o.s, o.tipo === 'alq' ? 'Escribirle' : 'Saludar', function () { postVer(aid, o); }); });
    var sv = vtoSin(aid); if (gReady.dia !== false && sv.length) add(26, 'file', 'm', 'Cargá cuándo vencen tus autorizaciones', sv.length + (sv.length === 1 ? ' propiedad sin fecha' : ' propiedades sin fecha') + '. Se hace una sola vez y te avisamos antes.', 'Cargar', function () { vtoTodas(aid); });
    var pf = perfilFalta(a); if (pf.length && !(diaDe(aid).perfil || {}).ok) add(24, 'user', 'm', 'Completá tus datos', 'Falta ' + pf.join(', ').replace(/, ([^,]*)$/, ' y $1') + '.', 'Completar', function () { perfilForm(a); });
    return L.sort(function (x, y) { return y.n - x.n; });
  }
  function infCola(aid, L, i) { if (!L[i]) { diaRepinta(); return; } infForm(aid, L[i], function () { infCola(aid, L, i + 1); }); }
  function diaFila(x) {
    return el('div', { class: 'dia-l' }, el('span', { class: 'dia-i t-' + x.tono }, icon(x.ico, 18)), el('div', { class: 'dia-x' }, el('b', { text: x.t }), x.s ? el('span', { class: 'sm', text: x.s }) : null),
      x.href ? el('a', { class: 'btn sm-btn', href: x.href, target: '_blank', rel: 'noopener', text: x.btn, onclick: function () { setTimeout(x.fn, 50); } }) : el('button', { type: 'button', class: 'btn sm-btn', text: x.btn, onclick: x.fn }));
  }
  function diaCons(x) {
    var wa = x.t ? waLink(x.t, segMsg(x)) : null, tel = String(x.t || '').replace(/[^\d+]/g, ''), cp = x.tid ? capPorTid(x.tid) : null, m = Math.round((Date.now() - new Date(x.f)) / 6e4);
    return el('div', { class: 'dia-c' }, el('div', { class: 'dia-ct' }, cp && cp.foto ? el('img', { src: cp.foto, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : null, el('div', {}, el('div', { class: 'dia-ch' }, el('b', { text: consNombre(x) }), el('span', { class: 'sm', text: m < 60 ? 'hace ' + Math.max(1, m) + ' min' : consFecha(x.f).replace(/^Hoy /, '') })), el('span', { class: 'sm', text: [x.d ? dirPub(x.d) : [x.ty, x.z].filter(Boolean).join(' en '), cp ? capPrecioTxt(cp) : '', cpNom(x.p[0])].filter(Boolean).join(' · ') }), x.msg ? el('span', { class: 'cs-msg', text: '«' + x.msg + '»' }) : null)),
      el('div', { class: 'dia-a' }, wa ? el('a', { class: 'btn primary', href: wa, target: '_blank', rel: 'noopener', onclick: function () { if (diaPuede()) setTimeout(function () { segAnota(x, 'w'); }, 50); } }, icon('chat', 17), 'WhatsApp') : x.m ? el('a', { class: 'btn primary', href: 'mailto:' + x.m + '?subject=' + encodeURIComponent('Tu consulta' + (x.d ? ' de ' + dirPub(x.d) : '')) + '&body=' + encodeURIComponent(consMsg(x)), onclick: function () { if (diaPuede()) setTimeout(function () { segAnota(x, 'w'); }, 50); } }, icon('mail', 17), 'Mail') : null,
        tel ? el('a', { class: 'btn', href: 'tel:' + tel, onclick: function () { if (diaPuede()) setTimeout(function () { segAnota(x, 'l'); }, 50); } }, icon('phone', 16), 'Llamar') : null,
        el('button', { type: 'button', class: 'btn icon', title: 'Ya le respondí', 'aria-label': 'Ya le respondí a ' + consNombre(x), onclick: function () { if (diaPuede()) segAnota(x, 'y'); } }, icon('check', 18))));
  }
  function usdC(v) { return usdK(v).replace(',0 mil', ' mil'); }
  function diaCorto(f) { return cap(indDia(f)).replace(/\/\d+$/, ''); }
  function diaNums(a) {
    var y = new Date().getFullYear(), s = aseStats(a, y), r = s.real || 0, p = s.pipeA || 0, ob = s.obj || 0;
    function w(v) { return Math.min(100, ob ? v * 100 / ob : 0) + '%'; }
    return el('section', { class: 'g-card dia-n' }, el('div', { class: 'dia-nr' }, [['Cobrado', usdC(r)], ['Por cobrar', usdC(p)], ['Objetivo', ob ? usdC(ob) : '–']].map(function (x) { return el('div', {}, el('span', { class: 'sm', text: x[0] }), el('b', { text: x[1] })); })),
      ob ? el('div', { class: 'dia-bar', role: 'img', 'aria-label': pctTxt(r / ob, 0) + ' cobrado y ' + pctTxt(p / ob, 0) + ' por cobrar' }, el('i', { style: 'width:' + w(r) }), el('i', { class: 'p', style: 'width:' + Math.min(100 - parseFloat(w(r)), parseFloat(w(p))) + '%' })) : null,
      el('span', { class: 'sm', text: (ob ? pctTxt((r + p) / ob, 0) + ' del objetivo ' + y + (p ? ' si se firma lo reservado' : '') : 'Todavía no tenés un objetivo cargado: hablalo con la oficina') + '. Tu parte: ' + usdK(s.gan || 0) + (s.ganA ? ' + ' + usdK(s.ganA) : '') + '.' }));
  }
  function diaSemana(a) {
    var aid = a.id, hoy = todayStr(), D = []; for (var i = 0; i < 7; i++) D.push(addDaysStr(hoy, i)); var ob = null; try { ob = aseOnbData(a); } catch (e) {}
    var F = D.map(function (d) {
      var E = []; G.actividad.filter(function (v) { return v.ase === aid && visPend(v) && v.fecha === d; }).forEach(function (v) { E.push([v.hora, 'calendar', v.hora + ' · Visita, ' + v.prop]); }); opoRows(aid).forEach(function (o) { if (o.etapa === 'agendado' && o.r.reuH && o.r.fecha === d) E.push([o.r.reuH, 'users', o.r.reuH + ' · Reunión, ' + o.quien]); }); G.guardias.filter(function (g) { return g.aseId === aid && g.fecha === d; }).forEach(function (g) { E.push([GUA_T[g.turno].i, 'shield', 'Guardia, ' + GUA_T[g.turno].h]); });
      G.reservas.filter(function (r) { return r.estado === 'aceptada' && (r.asesorIds || []).indexOf(aid) >= 0 && String(r.fechaFirma || '').slice(0, 10) === d; }).forEach(function (r) { E.push(['12', 'key', 'Firma prevista, ' + dirCorta(r.propiedad || '')]); }); if (ob && !ob.exp && ob.f && ob.f.indexOf(d) >= 0 && !ob.est) E.push([ob.hora || '15', 'grad', (ob.hora ? ob.hora + ' · ' : '') + 'Inducción ' + (ob.f.indexOf(d) + 1)]);
      vtoProx(aid).filter(function (x) { return x.i.v === d; }).forEach(function (x) { E.push(['99', 'alert', 'Vence la autorización de ' + dirPub(x.p.dir || '')]); }); return { d: d, E: E.sort(function (p, q) { return p[0] < q[0] ? -1 : 1; }) };
    }).filter(function (x) { return x.E.length; });
    if (!F.length) return null;
    return el('section', { class: 'g-card dia-s' }, el('h3', { class: 'dia-h3', text: 'Tu semana' }), F.map(function (x) { return el('div', { class: 'dia-d' }, el('b', { text: x.d === hoy ? 'Hoy' : diaCorto(x.d) }), el('div', {}, x.E.map(function (e) { return el('span', { class: 'dia-e' }, icon(e[1], 15), e[2]); }))); }));
  }
  var diaV = { todo: false, mas: false };
  function diaTop(a) {
    var aid = a.id, N = consDeAse(aid).filter(segNueva), T = diaItems(a), hoy = isoDia(1), nh = consDeAse(aid).filter(function (x) { return x.f >= isoDia(30); }).length;
    var secC = el('section', { class: 'dia-sec' }, el('div', { class: 'dia-h' }, el('h3', { class: 'dia-h3' }, 'Consultas nuevas', N.length ? el('span', { class: 'dia-k', text: String(N.length) }) : null), el('button', { type: 'button', class: 'linkbtn', text: N.length > 3 ? 'Ver las ' + N.length : 'Ver todas', onclick: function () { gC.por = gC.q = gC.prop = ''; diaIr('con', 'cons')(); } })),
      N.length ? el('div', { class: 'g-card dia-box' }, N.slice(0, 3).map(diaCons)) : el('div', { class: 'g-card dia-box dia-vac' }, icon('check', 18), el('span', { class: 'sm', text: !CONS.listo ? 'Cargando tus consultas…' : nh ? 'No tenés consultas sin responder. En los últimos 30 días entraron ' + nh + '.' : 'Todavía no entraron consultas. Cuando llegue una, aparece acá en un minuto.' })));
    var vis = diaV.todo ? T : T.slice(0, 6);
    var secT = el('section', { class: 'dia-sec' }, el('div', { class: 'dia-h' }, el('h3', { class: 'dia-h3' }, 'Para hoy', T.length ? el('span', { class: 'dia-k az', text: String(T.length) }) : null), el('button', { type: 'button', class: 'linkbtn', onclick: function () { visForm(aid, null); } }, '+ Agendar visita')),
      T.length ? el('div', { class: 'g-card dia-box' }, vis.map(diaFila), T.length > vis.length ? el('button', { type: 'button', class: 'dia-ver', text: 'Ver ' + (T.length - vis.length) + ' más', onclick: function () { diaV.todo = true; gFill(); } }) : null) : el('div', { class: 'g-card dia-box dia-vac' }, icon('check', 18), el('span', { class: 'sm', text: 'Estás al día. Buen momento para llamar a un propietario nuevo.' })));
    var her = el('section', { class: 'dia-her' }, aseHerrLinks('dia-hl'));
    return el('div', { class: 'dia' }, el('div', { class: 'dia-1' }, secC, secT), el('div', { class: 'dia-2' }, diaNums(a), diaSemana(a), her));
  }
  aseResumen = (function (o) { return function (a) {
    var r = o.apply(this, arguments); if (!window.ASE_MODE) return r;
    try {
      var pane = $('#gpBody .g-pane'); if (!pane || pane.querySelector('.dia')) return r;
      ['.ase-hoy', '.ase-herr-sec', '.gua-aviso', '.pre-ban'].forEach(function (s) { pane.querySelectorAll(s).forEach(function (n) { n.remove(); }); });
      var viejo = Array.prototype.slice.call(pane.childNodes), dt = el('details', { class: 'dia-mas', open: diaV.mas || null }, el('summary', {}, el('b', { text: 'Todos tus números' }), el('span', { class: 'sm', text: 'Objetivo, mes a mes, embudo y tu posición en la oficina' })), el('div', { class: 'dia-mb' }, viejo));
      dt.addEventListener('toggle', function () { diaV.mas = dt.open; }); pane.classList.add('dia-pane'); pane.replaceChildren(diaTop(a), dt);
    } catch (e) { console.error(e); }
    return r;
  }; })(aseResumen);

  /* ----- barra de abajo en el celular y campanita arriba ----- */
  NAV_FIJAS = ['resumen', 'con', 'cap', 'tas'];
  aseSideItems = (function (o) { return function () {
    var L = o.apply(this, arguments), ORD = ['resumen', 'onb', 'con', 'cap', 'tas', 'opo', 'ops', 'cc', 'guard', 'neg', 'avisos'];
    return L.map(function (x, i) { var k = ORD.indexOf(x[0]); return [k < 0 ? 50 + i : k, x]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; });
  }; })(aseSideItems);
  aseSideSync = (function (o) { return function () {
    var r = o.apply(this, arguments);
    try {
      var M = window.ASE_MODE, hd = document.querySelector('#gp .panel-head'), b = document.getElementById('diaBell'); if (!M) { if (b) b.remove(); return r; }
      document.querySelectorAll('#aseSide .side-nav .vbtn').forEach(function (v) { if (/^Consultas/.test(v.textContent)) { var n = consDeAse(M.asesorId).filter(segNueva).length, bd = v.querySelector('.av-badge'); if (bd) bd.remove(); if (n) v.append(el('span', { class: 'av-badge', text: n > 99 ? '99+' : String(n) })); } });
      if (esMovil()) document.querySelectorAll('#aseSide .side-nav .vl').forEach(function (v) { if (v.textContent === 'Mis captaciones') v.textContent = 'Captaciones'; });
      if (!hd) return r; if (!b) { b = el('button', { type: 'button', id: 'diaBell', class: 'btn icon', 'aria-label': 'Avisos', onclick: function () { diaIr('avisos')(); } }, icon('bell', 20)); hd.append(b); }
      var nv = gOpen && gOpen.tab === 'avisos' ? 0 : avNuevos(M.asesorId), k = b.querySelector('.av-badge'); if (k) k.remove(); if (nv) b.append(el('span', { class: 'av-badge', text: nv > 9 ? '9+' : String(nv) }));
      if (gOpen && gOpen.t === 'ase' && (gOpen.tab || 'resumen') === 'resumen') { var s = $('#gpSub'); if (s) s.replaceChildren(el('span', { class: 'sm', text: cap(new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })) })); }
    } catch (e) {}
    return r;
  }; })(aseSideSync);
  /* «Más» en el celular: lo demás, las herramientas y la cuenta */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('#aseSide .nav-mas'); if (!b) return;
    setTimeout(function () { var l = document.querySelector('#modalBody .mas-list'); if (!l || l.querySelector('.mas-h') || !window.ASE_MODE) return; var M = window.ASE_MODE, a = gGet('asesores', M.asesorId);
      l.append(el('b', { class: 'mas-h sm', text: 'Herramientas' })); aseHerrLinks('mas-it').forEach(function (h) { l.append(h); }); l.append(el('b', { class: 'mas-h sm', text: 'Tu cuenta' }));
      function it(ic, t, fn) { l.append(el('button', { type: 'button', class: 'mas-it', onclick: function () { closeModal(); setTimeout(fn, 50); } }, icon(ic, 20), el('span', { text: t }))); }
      if (a) it('user', 'Tus datos y tu foto', function () { perfilForm(a); }); if (typeof pushEstado === 'function' && aseLive()) it('bell', 'Avisos en este teléfono', function () { pushModal(); }); if (window.__fbCambiarPw && aseLive()) it('key', 'Cambiar contraseña', function () { pwCambiar(); }); it('back', M.preview ? 'Salir de la vista previa' : 'Cerrar sesión', function () { var x = $('#aseBarOut'); if (x) x.click(); }); }, 0);
  });
  /* recién abierta, la página sabe si hay consultas nuevas: el toast ya no hace falta si está en Inicio */
  tkRepinta = (function (o) { return function () { var r = o.apply(this, arguments); try { if (window.ASE_MODE && gOpen && gOpen.t === 'ase' && (gOpen.tab || 'resumen') === 'resumen' && !$('#gp').hidden) tasAseRefreshSafe(); aseSideSync(); } catch (e) {} return r; }; })(tkRepinta);

  /* ----- en la lista de consultas: foto, seguimiento y visita ----- */
  consFila = (function (o) { return function (x, conAse) {
    var n = o.apply(this, arguments);
    try {
      var cp = x.tid ? capPorTid(x.tid) : null, mn = n.querySelector('.cs-main'), ac = n.querySelector('.cs-acts'), vivo = !window.ASE_MODE || aseLive();
      var f = el('span', { class: 'cs-foto' + (cp && cp.foto ? '' : ' ph') }, cp && cp.foto ? el('img', { src: cp.foto, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : icon('home', 18)); mn.before(f); n.classList.add('cf');
      var u = segUlt(x), e = segFin(x); if (e || (u && u[1] !== 'z')) { var tg = n.querySelector('.cs-tags'); if (tg) tg.append(el('span', { class: 'tag ' + (e ? 'muted' : 'ok'), text: e ? 'No va más' : segFrase(x).replace(/ por .*$/, '').replace(/\. Ya no.*$/, '') })); }
      if (window.ASE_MODE && ac && vivo) {
        ac.querySelectorAll('a[href^="https://wa.me"]').forEach(function (a) { a.setAttribute('href', waLink(x.t, segMsg(x))); a.addEventListener('click', function () { if (x.f >= SEG_DESDE) setTimeout(function () { segAnota(x, 'w'); }, 50); }); }); ac.querySelectorAll('a[href^="tel:"]').forEach(function (a) { a.addEventListener('click', function () { if (x.f >= SEG_DESDE) setTimeout(function () { segAnota(x, 'l'); }, 50); }); });
        ac.prepend(el('button', { type: 'button', class: 'btn icon sm-btn', title: 'Agendar una visita', 'aria-label': 'Agendar una visita con ' + consNombre(x), onclick: function () { visForm(window.ASE_MODE.asesorId, x); } }, icon('calendar', 16)));
      }
    } catch (er) {}
    return n;
  }; })(consFila);
  /* en cada captación: vencimiento, visitas y el informe */
  capRow = (function (o) { return function (p) {
    var n = o(p);
    try {
      if (p.estado === 'baja') return n; var aid = capAse(p) || (window.ASE_MODE && window.ASE_MODE.asesorId) || '', i = vtoInfo(aid, p), mn = n.querySelector('.g-cap-main'); if (!mn) return n;
      var vs = visResumen(visDe('', p.tid)), T = []; if (i && i.d <= 30) T.push(el('span', { class: 'tag ' + (i.d <= 5 ? 'late' : 'warn'), text: i.txt })); if (vs) T.push(el('span', { class: 'sm', text: vs })); if (T.length) mn.append(el('span', { class: 'row-wrap cap-vto' }, T));
      if (window.ASE_MODE) mn.append(el('span', { class: 'row-wrap cap-ac' }, el('button', { type: 'button', class: 'linkbtn', text: 'Informe al propietario', onclick: function (ev) { ev.stopPropagation(); infForm(aid, p); } }), el('button', { type: 'button', class: 'linkbtn', text: vtoDe(aid, p.tid) ? 'Cambiar vencimiento' : 'Cargar vencimiento', onclick: function (ev) { ev.stopPropagation(); vtoForm(aid, p); } })));
    } catch (e) {}
    return n;
  }; })(capRow);
