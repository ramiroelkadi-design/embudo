  /* ===================== Llamados y visitas a la oficina =====================
     Los carga recepción. Le quedan al asesor de guardia (o a quien se elija) entre sus consultas, con el mismo seguimiento. */
  var LLA_T = { llamo: 'Llamó', vino: 'Vino a la oficina', wa: 'Escribió' }, LLA_Q = { prop: 'Por una propiedad', vende: 'Quiere vender o alquilar la suya', busca: 'Busca comprar o alquilar', otro: 'Otra cosa' }, LLA = { v: 0, props: null, pub: null };
  G.llamados = [];
  /* de estas colecciones se lee solo lo reciente: crecen todos los días */
  var RECIENTES = { llamados: ['f', 120] };
  gStart = (function (o) { return function (db) {
    var guarda = {}; if (db) Object.keys(RECIENTES).forEach(function (n) { guarda[n] = G[n]; delete G[n]; });
    var r = o.apply(this, arguments); if (!db) return r;
    Object.keys(guarda).forEach(function (n) {
      G[n] = guarda[n] || []; if (window.ASE_MODE) return; gCols[n] = gDb.collection(n); var q = gCols[n].where(RECIENTES[n][0], '>=', isoDia(RECIENTES[n][1]));
      q.onSnapshot(function (sn) { G[n] = sn.docs.map(function (d) { var x = clone(d.data() || {}); x.id = d.id; return x; }); gReady[n] = true; if (n === 'llamados') { LLA.v++; tkRepinta(); } gRefresh(); }, function () { gReady[n] = true; });
    });
    if (esRecep()) try { gDb.collection('ajustes').doc('props').onSnapshot(function (d) { var ex = d && (typeof d.exists === 'function' ? d.exists() : d.exists); LLA.props = ex ? tkJson((d.data() || {}).j) : []; if (!Array.isArray(LLA.props)) LLA.props = []; }, function () {}); } catch (e) {}
    return r;
  }; })(gStart);
  aseW = (function (o) { return function (n) { return o(n) || (n === 'llamados' && aseLive() && aseDb); }; })(aseW);
  aseModeStart = (function (o) { return function (db) {
    var r = o.apply(this, arguments), M = window.ASE_MODE; if (!M || M.preview || !db) return r;
    try { db.collection('llamados').where('ase', '==', M.asesorId).onSnapshot(function (sn) { G.llamados = sn.docs.map(function (d) { var x = clone(d.data() || {}); x.id = d.id; return x; }); gReady.llamados = true; LLA.v++; tkRepinta(); consAvisa(); }, function () {}); } catch (e) {}
    return r;
  }; })(aseModeStart);
  /* entre las consultas, como una más */
  function llaFila(x) { return { id: 'lla:' + x.id, lla: x.id, doc: 'llamados', f: x.f, fs: [x.f], n: x.n || '', t: x.tel || '', m: x.mail || '', tid: +x.tid || 0, d: x.q === 'prop' ? x.d || '' : '', op: x.q !== 'prop' ? LLA_Q[x.q] || '' : '', z: x.q !== 'prop' ? x.d || '' : '', p: ['Oficina'], msg: x.msg || '', ase: x.ase || '', exacta: true, tipoL: x.tipo, quiere: x.q, mi: x.s ? tkJson(x.s) : null }; }
  consAll = (function (o) { return function () {
    if (CONS.c && CONS.c.lla !== LLA.v) CONS.c = null; var R = o.apply(this, arguments); if (CONS.c.lla === LLA.v) return R; CONS.c.lla = LLA.v;
    G.llamados.forEach(function (x) { if (!x.f) return; var y = llaFila(x); R.push(y); if (y.tid) (CONS.c.by[y.tid] = CONS.c.by[y.tid] || []).push(y); });
    R.sort(function (a, b) { return a.f < b.f ? 1 : a.f > b.f ? -1 : 0; }); return R;
  }; })(consAll);
  consGuarda = (function (o) { return function (x, m) {
    if (!x.lla) return o.apply(this, arguments); m = Object.assign({}, x.mi || {}, m, { t: new Date().toISOString(), por: meNameSafe() }); x.mi = m; gUpd('llamados', x.lla, { s: JSON.stringify(m) }); LLA.v++;
  }; })(consGuarda);
  CP_COL['Oficina'] = '#1f69ff';
  consFila = (function (o) { return function (x) {
    var n = o.apply(this, arguments); if (!x.lla) return n;
    try { var tk = n.querySelector('.cs-tk'); if (tk) tk.remove(); var tg = n.querySelector('.cs-tags'); if (tg) tg.append(el('span', { class: 'sm', text: (LLA_T[x.tipoL] || '').toLowerCase().replace('vino a la oficina', 'vino').replace('llamó', 'llamó por teléfono') })); if (x.quiere === 'vende' && window.ASE_MODE && aseLive()) { var ac = n.querySelector('.cs-acts'); ac.prepend(el('button', { type: 'button', class: 'btn sm-btn', text: 'Tasar', onclick: function () { llaTasa(x); } })); } } catch (e) {}
    return n;
  }; })(consFila);
  function llaTasa(x) { var a = window.ASE_MODE ? window.ASE_MODE.asesorId : x.ase, id; tasNew(a); setTimeout(function () { var t = gOpen && gOpen.t === 'tas' && gGet('tasaciones', gOpen.id); if (!t) return; gUpd('tasaciones', t.id, { cliente: x.n || '', s: Object.assign({}, t.s || {}, { dir: x.z || '' }) }); segAnota(x, 'h', '', true); gFill(); }, 120); }

  /* quién está de guardia ahora (o el próximo turno de hoy) */
  function guaAhora() { var h = new Date().getHours(), f = todayStr(), L = guaTurnos(f).filter(function (t) { return +GUA_T[t].f.slice(0, 2) > h; }), g = null; L.some(function (t) { g = guaDe(f, t); return !!g; }); return g; }
  function llaProps() { return canGestion() ? capUnicas(capAct()).map(function (p) { return [+p.tid, dirCorta(p.dir || p.titulo || ''), p.loc || '', capAse(p) || '', capPrecioTxt(p)]; }) : LLA.props || []; }
  /* recepción no ve las captaciones: solo esta lista de direcciones, para saber de quién es cada una */
  function llaPublica() {
    if (window.ASE_MODE || !gDb || !canGestion() || !gReady.captaciones || !G.captaciones.length || Date.now() - (LLA.t || 0) < 6e5) return; LLA.t = Date.now();
    var j = JSON.stringify(llaProps().sort(function (a, b) { return a[0] - b[0]; })); if (j === LLA.pub) return; var ref = gDb.collection('ajustes').doc('props');
    (LLA.pub == null ? ref.get().then(function (d) { return ((d && d.data && d.data()) || {}).j || ''; }) : Promise.resolve(LLA.pub)).then(function (v) { LLA.pub = j; if (v !== j) ref.set({ j: j, t: new Date().toISOString() }); }).catch(function () {});
  }
  gRefresh = (function (o) { return function () { var r = o.apply(this, arguments); try { llaPublica(); } catch (e) {} return r; }; })(gRefresh);
  function llaMsg(x) { var a = gGet('asesores', x.ase); return 'Hola' + (a ? ' ' + pri(aseFull(a)) : '') + ', ' + (LLA_T[x.tipo] || 'Llamó').toLowerCase() + ' ' + (x.n || 'una persona') + (x.tel ? ' (' + x.tel + ')' : '') + (x.q === 'prop' ? ' por ' + (x.d || 'una propiedad') : x.q === 'vende' ? ', quiere vender o alquilar su propiedad' + (x.d ? ' de ' + x.d : '') : x.q === 'busca' ? ', busca comprar o alquilar' + (x.d ? ' en ' + x.d : '') : '') + '.' + (x.msg ? ' «' + x.msg + '»' : '') + ' Te quedó en Consultas.'; }
  function llaForm(prev) {
    prev = prev || {}; var S = { tipo: prev.tipo || 'llamo', q: prev.q || 'prop', tid: prev.tid || 0, ase: prev.ase || '', mano: !!prev.id }, P = llaProps(), g = guaAhora(), A = G.asesores.filter(function (a) { return a.activo !== false && !asePausado(a); }).sort(function (a, b) { return aseFull(a).localeCompare(aseFull(b), 'es'); });
    var n = el('input', { type: 'text', value: prev.n || '', placeholder: 'Nombre' }), t = el('input', { type: 'tel', value: prev.tel || '', placeholder: 'Teléfono' }), d = el('input', { type: 'text', value: prev.d || '', list: 'llaDL', autocomplete: 'off' }), m = el('textarea', { rows: 2, placeholder: 'Ej.: quiere verla el sábado, tiene que vender primero' }), dl = el('datalist', { id: 'llaDL' }), msg = el('p', { class: 'hint err', hidden: true }), c1 = el('div', { class: 'onb-chips' }), c2 = el('div', { class: 'onb-chips' }), pa = el('div', { class: 'onb-chips lla-p' }), df = fld('', d), dls = df.querySelector('span'); m.value = prev.msg || '';
    function chips(box, T, k) { box.replaceChildren.apply(box, Object.keys(T).map(function (x) { return el('button', { type: 'button', class: 'chip' + (S[k] === x ? ' on' : ''), 'aria-pressed': String(S[k] === x), text: T[x], onclick: function () { S[k] = x; pinta(); } }); })); }
    function mia() { return P.filter(function (p) { return +p[0] === +S.tid; })[0]; }
    function pinta() {
      chips(c1, LLA_T, 'tipo'); chips(c2, LLA_Q, 'q'); var p = S.q === 'prop' ? mia() : null, due = p && p[3] && A.some(function (a) { return a.id === p[3]; }) ? p[3] : '', gu = g && g.aseId && A.some(function (a) { return a.id === g.aseId; }) ? g.aseId : ''; dls.textContent = { prop: 'Qué propiedad', vende: 'Dirección de su propiedad', busca: 'Zona y qué busca', otro: 'Sobre qué' }[S.q]; d.placeholder = { prop: 'Empezá a escribir la calle', vende: 'Calle y altura', busca: 'Ej.: Olivos, 3 ambientes, hasta 150 mil', otro: 'Opcional' }[S.q]; dl.replaceChildren.apply(dl, S.q === 'prop' ? P.map(function (x) { return el('option', { value: x[1], text: [x[2], x[4], x[3] ? aseName(x[3]) : ''].filter(Boolean).join(' · ') }); }) : []);
      if (!S.mano) S.ase = gu || due || ''; var B = []; if (gu) B.push([gu, aseName(gu), 'de guardia']); if (due && due !== gu) B.push([due, aseName(due), 'tiene la propiedad']); if (S.ase && !B.some(function (x) { return x[0] === S.ase; })) B.push([S.ase, aseName(S.ase), '']);
      var se = el('select', { 'aria-label': 'Otro asesor' }, [el('option', { value: '', text: B.length ? 'Otro asesor…' : 'Elegí el asesor…' })].concat(A.map(function (a) { return el('option', { value: a.id, text: aseFull(a) }); }))); se.addEventListener('change', function () { if (se.value) { S.ase = se.value; S.mano = true; pinta(); } });
      pa.replaceChildren.apply(pa, B.map(function (x) { return el('button', { type: 'button', class: 'chip' + (S.ase === x[0] ? ' on' : ''), 'aria-pressed': String(S.ase === x[0]), onclick: function () { S.ase = x[0]; S.mano = true; pinta(); } }, x[1], x[2] ? el('span', { class: 'sm', text: ' · ' + x[2] }) : null); }).concat([se]));
    }
    function busca() { var v = norm(d.value), p = S.q === 'prop' ? P.filter(function (x) { return norm(x[1]) === v; })[0] : null; S.tid = p ? p[0] : 0; pinta(); } d.addEventListener('input', busca); d.addEventListener('change', busca); pinta();
    function guarda() {
      if (!n.value.trim() && !t.value.trim()) { msg.textContent = 'Poné al menos el nombre o el teléfono.'; msg.hidden = false; n.focus(); return null; } if (!S.ase) { msg.textContent = 'Elegí para quién es.'; msg.hidden = false; return null; }
      var o = { f: prev.f || isoLoc(), tipo: S.tipo, q: S.q, n: n.value.trim(), tel: t.value.trim(), d: d.value.trim(), tid: S.q === 'prop' ? +S.tid || 0 : 0, msg: m.value.trim(), ase: S.ase, gua: prev.id ? prev.gua || '' : g && g.aseId === S.ase ? g.id : '', por: prev.por || meNameSafe() }; var id = prev.id || gNewId('llamados');
      if (prev.id) gUpd('llamados', id, o); else gSet('llamados', id, Object.assign({ s: '' }, o)); LLA.v++; if (prev.ase !== S.ase) avisaCel(S.ase, 'lla', (LLA_T[o.tipo] || '') + ': ' + (o.n || o.tel), (o.q === 'prop' ? 'Por ' + (o.d || 'una propiedad') : LLA_Q[o.q] + (o.d ? ': ' + o.d : '')) + (o.msg ? ' · «' + o.msg + '»' : ''), 'con'); closeModal(true); gRenderView(); return o;
    }
    var wa = el('a', { class: 'btn primary', href: '#', target: '_blank', rel: 'noopener', onclick: function (ev) { var o = guarda(); if (!o) { ev.preventDefault(); return; } var a = gGet('asesores', o.ase), u = a && waLink(a.tel, llaMsg(o)); if (u) ev.currentTarget.setAttribute('href', u); else { ev.preventDefault(); toast('Guardado. ' + aseName(o.ase) + ' no tiene el teléfono cargado: le queda en sus consultas.'); } } }, icon('chat', 17), 'Guardar y avisarle');
    showModal(prev.id ? 'Cambiar el llamado' : 'Llamado o visita a la oficina', el('div', { class: 'field lla-f' }, c1, el('div', { class: 'grid' }, fld('Quién', n), fld('Teléfono', t)), c2, df, dl, fld('Qué dijo', m), el('div', { class: 'field' }, el('span', { text: 'Para quién' }), pa), msg),
      [el('button', { type: 'button', class: 'btn', text: 'Solo guardar', onclick: function () { var o = guarda(); if (o) toast('Listo. A ' + aseName(o.ase) + ' le queda en sus consultas.'); } }), wa]); setTimeout(function () { n.focus(); }, 40);
  }
  function llaVisitas(L) { var I = {}; L.forEach(function (x) { I['lla:' + x.id] = 1; }); return G.actividad.filter(function (v) { return v.tipo === 'visita' && I[v.cons]; }).length; }
  function renderLla(box) {
    var L = G.llamados.slice().sort(function (a, b) { return a.f < b.f ? 1 : -1; }), hoy = todayStr(), mes = hoy.slice(0, 7), F = gF.llaA || '', q = norm(gF.llaQ || ''), T = gF.llaTab || 'lista', de30 = L.filter(function (x) { return x.f >= isoDia(30); });
    var head = gHead('Llamados', 'Quien llama o entra a la oficina. Le queda al asesor de guardia en sus consultas.', [el('button', { type: 'button', class: 'btn primary', onclick: function () { llaForm(); } }, icon('plus', 16), 'Cargar')]);
    var kp = el('div', { class: 'kpis tira' }, kpi('Hoy', String(L.filter(function (x) { return x.f.slice(0, 10) === hoy; }).length)), kpi('Este mes', String(L.filter(function (x) { return x.f.slice(0, 7) === mes; }).length)), kpi('Quieren vender o alquilar', String(de30.filter(function (x) { return x.q === 'vende'; }).length), 'en 30 días'), canGestion() ? kpi('Visitas agendadas', String(llaVisitas(de30)), 'en 30 días') : null);
    var tabs = pest([['lista', 'Llamados'], ['gua', 'Qué dejan las guardias']], T, function (k) { gF.llaTab = k; gRenderView(); }); if (T === 'gua') { box.replaceChildren(head, tabs, llaGuardias()); return; }
    var R = L.filter(function (x) { return (!F || x.ase === F) && (!q || norm([x.n, x.tel, x.d, x.msg].join(' ')).indexOf(q) >= 0); }), vis = R.slice(0, gF.llaN || 40), con = {}; L.forEach(function (x) { if (x.ase) con[x.ase] = 1; });
    var tools = L.length ? el('div', { class: 'onb-tools una' }, searchBox(gF.llaQ, 'Buscar nombre, teléfono o dirección', function (v) { gF.llaQ = v; keepFocusRender(gRenderView); }), selectEl('Asesor', [['', 'Todos los asesores']].concat(Object.keys(con).map(function (a) { return [a, aseName(a)]; }).sort(function (a, b) { return a[1].localeCompare(b[1], 'es'); })), F, function (v) { gF.llaA = v; gRenderView(); })) : null;
    box.replaceChildren.apply(box, [head, kp, tabs, tools, !L.length ? gEmpty('Todavía no hay llamados cargados', 'Anotá a quien llama o entra: nombre, teléfono y qué busca. Le queda al asesor de guardia, con el botón para escribirle.', 'Cargar el primero', function () { llaForm(); }) : el('div', { class: 'cs-list lla-l' }, vis.map(llaRow)), R.length > vis.length ? el('button', { type: 'button', class: 'btn ghost', text: 'Ver más', onclick: function () { gF.llaN = (gF.llaN || 40) + 60; gRenderView(); } }) : null].filter(Boolean));
  }
  function llaRow(x) {
    var y = llaFila(x), u = segUlt(y), a = gGet('asesores', x.ase), wa = a && waLink(a.tel, llaMsg(x));
    return el('div', { class: 'cs-row lla-r' }, el('span', { class: 'cs-f', text: consFecha(x.f) }), el('div', { class: 'cs-main' }, el('b', {}, x.n || 'Sin nombre', x.tel ? el('a', { class: 'sm lla-t', href: 'tel:' + x.tel.replace(/[^\d+]/g, ''), text: x.tel }) : null), el('span', { class: 'cs-prop', text: x.q === 'prop' ? x.d || 'Por una propiedad' : LLA_Q[x.q] + (x.d ? ': ' + x.d : '') }), x.msg ? el('span', { class: 'cs-msg', text: '«' + x.msg + '»' }) : null, el('span', { class: 'cs-tags' }, el('span', { class: 'cp-tag', text: LLA_T[x.tipo] || '' }), u && u[1] !== 'z' ? el('span', { class: 'tag ok', text: { w: 'Le escribió', l: 'Lo llamó', h: 'Hablaron', s: 'No contestó', v: 'Agendó visita', y: 'Ya le respondió' }[u[1]] + ' ' + haceTx(haceD(u[0])) }) : null)),
      el('div', { class: 'lla-a' }, x.ase ? [aseAv(x.ase), el('span', {}, el('b', { text: aseName(x.ase) }), x.gua ? el('span', { class: 'sm', text: 'De guardia' }) : null)] : el('span', { class: 'sm warn', text: 'Sin asesor' })),
      el('div', { class: 'cs-acts' }, wa ? el('a', { class: 'btn icon sm-btn', href: wa, target: '_blank', rel: 'noopener', title: 'Avisarle a ' + aseName(x.ase), 'aria-label': 'Avisarle a ' + aseName(x.ase) }, icon('chat', 17)) : null, moreBtn([{ label: 'Cambiar', fn: function () { llaForm(x); } }, { sep: true }, { label: 'Borrar', danger: true, fn: function () { var c = clone(x); gDel('llamados', x.id); LLA.v++; gRenderView(); undoToast('Borrado.', function () { var id = c.id; delete c.id; gSet('llamados', id, c); LLA.v++; gRenderView(); }); } }])));
  }
  /* cuánto deja cada guardia: lo que recibió cada uno estando de turno */
  function llaGuardias() {
    var d0 = isoDia(90).slice(0, 10), hoy = todayStr(), R = {}; function de(a) { return R[a] = R[a] || { a: a, g: 0, n: 0, v: 0, L: [] }; }
    G.guardias.forEach(function (g) { if (g.aseId && g.fecha >= d0 && g.fecha <= hoy) de(g.aseId).g++; }); G.llamados.forEach(function (x) { if (!x.gua || !x.ase || x.f.slice(0, 10) < d0) return; var r = de(x.ase); r.n++; if (x.q === 'vende') r.v++; r.L.push(x); });
    var V = Object.keys(R).map(function (k) { return R[k]; }).sort(function (a, b) { return b.n - a.n || b.g - a.g; }); if (!V.length) return el('p', { class: 'hint pad', text: 'Cuando se carguen llamados y visitas, acá se ve qué dejó cada guardia.' }); var tot = V.reduce(function (s, r) { return [s[0] + r.g, s[1] + r.n]; }, [0, 0]);
    return el('section', { class: 'g-sec' }, el('p', { class: 'sm', text: 'Últimos 90 días: ' + tot[0] + ' guardias y ' + tot[1] + (tot[1] === 1 ? ' persona atendida' : ' personas atendidas') + '.' }), el('div', { class: 'mx-wrap' }, el('table', { class: 'g-rank' }, el('thead', {}, el('tr', {}, ['Asesor', 'Guardias', 'Personas', 'Quieren vender', 'Visitas agendadas'].map(function (h) { return el('th', { scope: 'col', text: h }); }))), el('tbody', {}, V.map(function (r) { return el('tr', {}, el('th', { scope: 'row' }, el('span', { class: 'mx-agent' }, aseAv(r.a), el('b', { text: aseName(r.a) }))), el('td', { 'data-l': 'Guardias', text: String(r.g) }), el('td', { 'data-l': 'Personas', text: String(r.n) }), el('td', { 'data-l': 'Quieren vender', text: String(r.v) }), el('td', { 'data-l': 'Visitas agendadas', text: canGestion() ? String(llaVisitas(r.L)) : '–' })); })))));
  }
  G_VIEWS.lla = 'llamados'; RECEP_V.lla = 1;
  (function () { var g = document.querySelector('#views .vbtn[data-v="gua"]'); if (!g) return; var b = el('button', { type: 'button', class: 'vbtn', 'data-v': 'lla', 'aria-pressed': 'false' }, icon('phone', 20), el('span', { class: 'vl', text: 'Llamados' })); b.addEventListener('click', function () { setView('lla'); }); g.after(b); })();
  gRenderView = (function (o) { return function () { if (view !== 'lla') return o.apply(this, arguments); gF._lastV = view; renderLla($('#gview')); try { cabeza(); ofiNavSync(); } catch (e) { console.error(e); } }; })(gRenderView);
  applyRoles = (function (o) { return function () { var r = o.apply(this, arguments), b = document.querySelector('#views .vbtn[data-v="lla"]'); if (b) b.hidden = !(canGestion() || esRecep()); return r; }; })(applyRoles);

  /* ===================== Ficha para la reunión con cada asesor ===================== */
  function reuDatos(a) {
    var y = new Date().getFullYear(), s = aseStats(a, y), cap = capDe(a.id, true), act = cap.filter(function (p) { return p.estado !== 'baja'; }), C = consDeAse(a.id), d90 = isoDia(90).slice(0, 10), d180 = isoDia(180).slice(0, 10);
    function alta(p) { return String(p.alta || p.primeraVez || '').slice(0, 10); } function tom(x, z) { return cap.filter(function (p) { return alta(p) >= x && alta(p) < z; }).length; }
    var vis = G.actividad.filter(function (v) { return v.ase === a.id && v.tipo === 'visita'; }), tas = G.tasaciones.filter(function (t) { return t.ase === a.id && (t.s || {}).dir; }), res = G.reservas.filter(function (r) { return (r.asesorIds || []).indexOf(a.id) >= 0 && yearOf(r.fecha) === y; });
    var visN = function (x, z) { return visHechas(vis.filter(function (v) { return v.fecha >= x && v.fecha < z; })).length; }, tasN = function (x, z) { return tas.filter(function (t) { var f = String(t.creado).slice(0, 10); return f >= x && f < z; }).length; }, m30 = isoDia(30).slice(0, 10), m60 = isoDia(60).slice(0, 10);
    return { y: y, s: s, act: act, C: C, val: listingUSD(act), tom: [tom(d90, '9'), tom(d180, d90)], cons: [consCuenta(C, 30), consCuenta(C, 60, 30)], vis: [visN(m30, '9'), visN(m60, m30)], tas: [tasN(m30, '9'), tasN(m60, m30)], res: res, nr: res.length + cReal().filter(function (c) { return yearOf(c.fecha) === y && cShare(c, a.id) && ngSinRes(c); }).length, cae: res.filter(function (r) { return r.estado === 'caida' || r.estado === 'rechazada'; }).length };
  }
  /* de qué hablar: sale de los datos. El tercero es lo que se puede acordar con un toque */
  function reuPuntos(a, D) {
    var L = [], corto = function (p) { return ngNom(p, D.act); }; function add(n, t, s, ac) { L.push([n, t, s, ac || '']); }
    var mm = new Date().getMonth(), pp = plnPend().filter(function (x) { return x.a.id === a.id; })[0]; if (pp) add(9, 'Propuso su objetivo para ' + pp.y + ': ' + usd(pp.v), (pp.g ? 'Lo calculó con sus gastos y ahorros. ' : '') + 'Se confirma en «Su plan»', ''); else if (D.s.obj && mm >= 10 && !+(a.objetivos || {})[D.y + 1]) add(7, 'Falta su objetivo para ' + (D.y + 1), 'Definilo juntos en «Su plan»', 'Definir el objetivo de ' + (D.y + 1));
    if (D.s.obj) { var p = D.s.real / D.s.obj; add(D.s.status === 'bad' ? 9 : 3, 'Va en el ' + pctTxt(p, 0) + ' del objetivo', usdK(D.s.real) + ' de ' + usdK(D.s.obj) + (D.s.pipeA ? ' · con lo reservado llega al ' + pctTxt((D.s.real + D.s.pipeA) / D.s.obj, 0) : ''), ''); } else add(6, 'No tiene objetivo para ' + D.y, 'Definilo juntos en «Su plan»', 'Definir el objetivo de ' + (new Date().getMonth() > 9 ? D.y + 1 : D.y));
    var caro = D.act.map(function (p) { var z = capSalud(p).filter(function (x) { return x[0] === 'warn'; }); return z.length ? { p: p, z: z, c: consCuenta(consDeProp(p.tid), 30) } : null; }).filter(Boolean).sort(function (x, y) { return x.c - y.c || (capAge(y.p) || 0) - (capAge(x.p) || 0); });
    caro.slice(0, 4).forEach(function (x) { add(8, 'Precio de ' + corto(x.p), x.z.map(function (z) { return z[1]; }).join(' · ') + ' · ' + x.c + (x.c === 1 ? ' consulta' : ' consultas') + ' en 30 días', 'Hablar del precio con el propietario de ' + corto(x.p)); }); if (caro.length > 4) add(4, 'Otras ' + (caro.length - 4) + ' con precio para revisar', caro.slice(4, 9).map(function (x) { return corto(x.p); }).join(', '));
    var sin = D.act.filter(function (p) { return (capAge(p) || 0) >= 30 && !consCuenta(consDeProp(p.tid), 30) && !caro.slice(0, 4).some(function (x) { return x.p === p; }); }); if (sin.length) add(7, sin.length === 1 ? 'Sin consultas en 30 días: ' + corto(sin[0]) : sin.length + ' propiedades sin consultas en 30 días', sin.length > 1 ? sin.slice(0, 5).map(corto).join(', ') : '', 'Renovar fotos y texto de ' + sin.slice(0, 2).map(corto).join(' y '));
    if (D.cons[0] >= 8 && D.vis[0] <= D.cons[0] / 12) add(8, D.cons[0] + ' consultas en 30 días y ' + (D.vis[0] ? D.vis[0] + (D.vis[0] === 1 ? ' visita' : ' visitas') : 'ninguna visita anotada'), 'De cada 8 a 10 consultas suele salir una visita', 'Agendar 3 visitas esta semana');
    var ult = capDe(a.id, true).map(function (p) { return String(p.alta || p.primeraVez || '').slice(0, 10); }).sort().pop(), ing = a.ingreso ? haceD(a.ingreso) : 999; if (ing > 45 && (!ult || haceD(ult) > 45)) add(8, ult ? 'Sin captaciones nuevas hace ' + haceD(ult) + ' días' : 'Todavía no captó ninguna propiedad', '', '2 reuniones de captación esta semana');
    vtoProx(a.id).slice(0, 3).forEach(function (x) { add(x.i.d <= 5 ? 9 : 6, x.i.txt, corto(x.p), 'Renovar la autorización de ' + corto(x.p)); }); postCierre(a.id).filter(function (x) { return x.tipo === 'alq'; }).slice(0, 2).forEach(function (x) { add(5, x.t, 'El ' + dmy(alqVence(x.c)), 'Llamar por la renovación de ' + dirCorta(x.c.direccion || '')); });
    G.reservas.filter(function (r) { return rActive(r) && (r.asesorIds || []).indexOf(a.id) >= 0; }).slice(0, 4).forEach(function (r) { var d = docsPend(r); add(r.fechaFirma && dayDiff(r.fechaFirma) <= 7 ? 8 : 5, 'Reserva de ' + dirCorta(r.propiedad || ''), [rEst(r).name, r.fechaFirma ? 'firma prevista ' + relDue(r.fechaFirma).text : r.estado === 'aceptada' ? 'sin fecha de firma' : '', d ? (d === 1 ? 'falta un papel' : 'faltan ' + d + ' papeles') : ''].filter(Boolean).join(' · '), d ? 'Traer los papeles de ' + dirCorta(r.propiedad || '') : ''); });
    var nv = novInter(a.id); if (nv.length) add(5, 'Tiene a quién ofrecerle ' + (nv.length === 1 ? 'una propiedad nueva' : nv.length + ' propiedades nuevas'), nv.slice(0, 3).map(function (x) { return (x.p.dir || '') + ' (' + x.L.length + ')'; }).join(', '), 'Escribirle a los interesados en ' + (nv[0].p.dir || 'la propiedad nueva'));
    var sg = segItems(a.id).length; if (sg >= 5) add(5, sg + ' personas para volver a contactar', 'Las ve en su Inicio, con el mensaje listo', 'Ponerse al día con los seguimientos');
    var sa = saldos(a.id), de = Object.keys(sa).filter(function (k) { return sa[k] < -1; }); if (de.length) add(4, 'Debe en la cuenta corriente', de.map(function (k) { return money(-sa[k], k); }).join(' y '), 'Pagar lo que debe de la cuenta corriente');
    try { var ob = aseOnbData(a); if (ob && !ob.viejo && !ob.fin && ob.late) add(7, ob.late === 1 ? '1 tarea de la inducción vencida' : ob.late + ' tareas de la inducción vencidas', '', 'Completar las tareas de la inducción'); } catch (e) {}
    var pf = perfilFalta(a); if (pf.length) add(2, 'Le falta completar ' + pf.join(', ').replace(/, ([^,]*)$/, ' y $1'), 'Se completa desde su portal', 'Completar sus datos');
    return L.sort(function (x, y) { return y[0] - x[0]; });
  }
  function reuOk(a, r, i) { return !!r.comp[i].ok || !!((diaDe(a.id).comp || {})[r.f + '_' + i]); }
  /* la pantalla y el PDF están en 42_negocio.js: usan estos datos y los de Mi negocio */
  /* el asesor ve lo que se acordó y lo va tildando */
  buildPortal = (function (o) { return function (a) { var P = o.apply(this, arguments), u = (a.reus || []).slice().sort(function (x, y) { return x.f < y.f ? 1 : -1; })[0]; if (u && u.comp && u.comp.length && haceD(u.f) <= 45) P.reu = { f: u.f, comp: u.comp }; return P; }; })(buildPortal);
  diaTop = (function (o) { return function (a) {
    var n = o.apply(this, arguments), M = window.ASE_MODE, r = M && M.portal && M.portal.reu; if (!r) return n; var F = r.comp.map(function (c, i) { return reuOk(a, r, i); }); if (F.every(Boolean)) return n;
    var s = el('section', { class: 'g-card dia-s reu-m' }, el('h3', { class: 'dia-h3', text: 'Lo que acordamos el ' + dmy(r.f).slice(0, 5) }), r.comp.map(function (c, i) { var ck = el('input', { type: 'checkbox', checked: F[i] || null }); ck.addEventListener('change', function () { if (!diaPuede()) { ck.checked = !ck.checked; return; } diaPon(a.id, 'comp', r.f + '_' + i, ck.checked ? todayStr() : null); if (ck.checked) toast('Bien. Lo ve también la oficina.'); }); return el('label', { class: 'check' }, ck, el('span', { text: c.t })); })); var d2 = n.querySelector('.dia-2'); if (d2) d2.prepend(s); return n;
  }; })(diaTop);

  /* ===================== Alquileres: duración y vencimientos ===================== */
  function alqSinDur() { return cReal().filter(function (c) { return /alquiler/.test(c.operacion || '') && !/temp/i.test(c.operacion || '') && !alqVence(c) && c.fecha && haceD(c.fecha) < 1100 && !c.sinDur; }); }
  function alqDurTodas() {
    var L = alqSinDur().sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; });
    showModal('¿De cuántos meses es cada contrato?', el('div', { class: 'vto-l' }, el('p', { class: 'sm', text: 'Con esto, 90 días antes de que venza le avisamos al asesor para renovar o volver a publicar. Se guarda solo.' }), L.map(function (c) {
      var ok = el('span', { class: 'vto-ok', hidden: true }, icon('check', 15)), i = el('input', { type: 'text', inputmode: 'numeric', placeholder: 'Meses', 'aria-label': 'Meses del contrato de ' + (c.direccion || ''), style: 'width:84px' }), B = [12, 24, 36].map(function (m) { return el('button', { type: 'button', class: 'chip', text: String(m), onclick: function () { g(m); } }); });
      function g(m) { m = Math.round(+m); if (!(m > 0 && m < 121)) return; gUpd('cierres', c.id, { meses: m }); i.value = m; ok.hidden = false; B.forEach(function (b) { b.classList.toggle('on', +b.textContent === m); }); } i.addEventListener('change', function () { g(i.value); });
      return el('div', { class: 'vto-r' }, el('div', {}, el('b', { text: dirCorta(c.direccion || 'Sin dirección') }), el('span', { class: 'sm', text: dmy(c.fecha) + ' · ' + cParts(c).map(function (x) { return aseName(x.id); }).join(' y ') })), el('div', { class: 'vto-c' }, B, i, el('button', { type: 'button', class: 'linkbtn', text: 'No aplica', onclick: function (ev) { gUpd('cierres', c.id, { sinDur: true }); ev.currentTarget.closest('.vto-r').remove(); } }), ok));
    })), [el('button', { type: 'button', class: 'btn primary', text: 'Listo', onclick: function () { closeModal(true); } })]).then(function () { gRenderView(); });
  }
  function alqVer(L) {
    showModal('Alquileres que vencen', el('div', { class: 'cs-list' }, L.sort(function (a, b) { return a.d - b.d; }).map(function (x) { var a = cParts(x.c)[0], as = a && gGet('asesores', a.id), wa = as && waLink(as.tel, 'Hola ' + pri(aseFull(as)) + ', el ' + dmy(alqVence(x.c)) + ' vence el alquiler de ' + dirCorta(x.c.direccion || '') + '. ¿Hablaste con el propietario para renovarlo o volver a publicarla?'); return el('div', { class: 'ofr-r' }, el('div', {}, el('b', { text: dirCorta(x.c.direccion || '') }), el('span', { class: 'sm', text: (x.d < 0 ? 'Venció ' + haceTx(-x.d) : 'Vence en ' + x.d + ' días, el ' + dmy(alqVence(x.c))) + (as ? ' · ' + aseFull(as) : '') })), wa ? el('a', { class: 'btn sm-btn', href: wa, target: '_blank', rel: 'noopener' }, icon('chat', 15), 'Avisarle') : null); })), [el('button', { type: 'button', class: 'btn primary', text: 'Cerrar', onclick: function () { closeModal(null); } })]);
  }
  async function resenaForm() {
    var i = el('input', { type: 'url', value: gConf.resena || OPI_G, placeholder: 'https://g.page/r/…/review' }), v = await showModal('Link para pedir reseñas', el('div', { class: 'field' }, el('p', { class: 'sm' }, 'Después de dejar su testimonio, al cliente se le abre este link para que lo ponga también en Google. Está puesto el perfil de la oficina en Av. Maipú 2463. ', el('a', { href: gConf.resena || OPI_G, target: '_blank', rel: 'noopener', text: 'Ver a dónde lleva' }), '.'), fld('Link de Google', i, 'Si alguna vez cambia, lo encontrás en el perfil de Google de la oficina, en «Pedir opiniones».')), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { closeModal({ u: i.value.trim() }); } })]);
    if (v) { if (v.u && !/^https:\/\//.test(v.u)) { toast('Tiene que empezar con https://', { kind: 'error' }); return; } gSaveConf({ resena: v.u === OPI_G ? '' : v.u }); try { portalSyncAll(); } catch (e) {} toast('Guardado.'); }
  }
  buildPortal = (function (o) { return function (a) { var P = o.apply(this, arguments); if (gConf.resena) P.conf = Object.assign({}, P.conf || {}, { resena: gConf.resena }); return P; }; })(buildPortal);

