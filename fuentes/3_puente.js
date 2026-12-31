  /* ===================== Pestañas nuevas de Captaciones y del perfil del asesor ===================== */
  var CAP_TK = ['cons', 'est', 'carga'];
  function carPend() { return G.cargas.filter(function (c) { return !c.virt && c.estado === 'aprobada' && (!robTodo() || robMira(c) || c.choque); }).length; }   /* las que esperan la aprobación tienen su pestaña (74_aprobar.js) */
  function capTabsLista(nAct, nHist) {
    return [['act', 'Publicadas', nAct], ['cons', 'Consultas', null], ['est', 'Estadísticas', null], ['carga', 'Cargar y cambiar', carPend() || null], ['hist', 'Historial', nHist], ['vend', 'Vendidos y alquilados', null], ['m2', 'Valores por m²', null]].filter(function (t) { return t[0] !== 'carga' || canGestion(); });
  }
  renderCap = (function (o) { return function (box) {
    var t = gF.capTab;
    if (window.ASE_MODE || CAP_TK.indexOf(t) < 0) { var r = o.apply(this, arguments); try { var tb = box.querySelector('[role=tablist]'), hd = box.querySelector('.g-head'); if (tb && hd) hd.after(tb); } catch (e) {} return r; }
    var act = capUnicas(capAct()), nh = capUnicas(G.captaciones).length - act.length;
    var tabs = el('div', { class: 'onb-chips', role: 'tablist' }, capTabsLista(act.length, nh).map(function (x) { return el('button', { type: 'button', role: 'tab', class: 'chip' + (t === x[0] ? ' on' : ''), 'aria-selected': String(t === x[0]), onclick: function () { gF.capTab = x[0]; if (x[0] === 'cons') { gC.prop = ''; } gRenderView(); } }, x[1], x[2] != null ? el('span', { class: 'n', text: x[2] }) : null); }));
    function rep(f) { if (f) keepFocusRender(gRenderView); else gRenderView(); }
    box.replaceChildren(gHead('Captaciones', act.length + ' publicadas' + (CAP.t ? ' · Tokko actualizado ' + ago(CAP.t) : ''), []), tabs, t === 'cons' ? consVista('', rep) : t === 'est' ? estVista('', rep, consVer) : t === 'apr' ? aprVista() : t === 'emp' ? empVista() : t === 'dest' ? desVista() : t === 'res' ? rsvVista() : cargaVista());
  }; })(renderCap);
  function aseConTab(a) {
    var sub = gOpen.sub || 'cons', M = window.ASE_MODE;
    function rep(f) { var x = document.activeElement, p = f && x ? x.selectionStart : 0; gFill(); if (f) { var n = $('#gpBody .g-search'); if (n) { n.focus(); try { n.setSelectionRange(p, p); } catch (e) {} } } }
    if (M) gHeadSet('Consultas', []);
    gBody([el('div', { class: 'g-pane con-pane' }, el('div', { class: 'onb-chips', role: 'tablist' }, [['cons', 'Consultas'], ['est', 'Estadísticas']].map(function (x) { return el('button', { type: 'button', role: 'tab', class: 'chip' + (sub === x[0] ? ' on' : ''), 'aria-selected': String(sub === x[0]), text: x[1], onclick: function () { gOpen.sub = x[0]; if (x[0] === 'cons') gC.prop = ''; gFill(); } }); })), sub === 'est' ? estVista(a.id, rep, function (tid) { gOpen.sub = 'cons'; consVer(tid); }) : consVista(a.id, rep))]);
  }
  aseSideItems = (function (o) { return function (a) { var L = o.apply(this, arguments), i = L.map(function (x) { return x[0]; }).indexOf('cap'); L.splice(i < 0 ? 3 : i + 1, 0, ['con', 'Consultas', 'inbox']); return L; }; })(aseSideItems);
  aseSideSync = (function (o) { return function () {
    o.apply(this, arguments);
    try {
      var M = window.ASE_MODE; if (!M) return; var b = Array.prototype.slice.call(document.querySelectorAll('#aseSide .side-nav .vbtn')).filter(function (x) { return /^Consultas/.test(x.textContent.trim()); })[0]; if (!b) return;
      var n = consNuevasN(M.asesorId), old = b.querySelector('.av-badge'); if (old) old.remove(); if (n) b.append(el('span', { class: 'av-badge', title: n === 1 ? '1 consulta nueva' : n + ' consultas nuevas', text: String(n) }));
    } catch (e) {}
  }; })(aseSideSync);
  /* avisos al asesor: cambios que pidió la oficina y propiedades que ya están en Tokko */
  aseAvisos = (function (o) { return function (aid) {
    var L = o.apply(this, arguments);
    try {
      var lim = new Date(Date.now() - 45 * 864e5).toISOString();
      carDe(aid).forEach(function (c) {
        var ob = c.estado === 'observada' && (c.obs || []).slice(-1)[0], d = dirCorta(carDir(c));
        if (ob && ob.t > lim) L.push({ id: 'co' + c.id, t: ob.t, txt: 'La oficina pidió corregir ' + d, sub: ob.x, tab: 'cap' });
        if (c.estado === 'tokko' && c.tkT > lim) L.push({ id: 'ct' + c.id, t: c.tkT, txt: +c.tkEst === 2 ? 'Tu propiedad ya está publicada' : 'Tu propiedad ya está en Tokko', sub: d, tab: 'cap' });
      });
      edLista(aid).forEach(function (c) {
        var ob = c.estado === 'observada' && (c.obs || []).slice(-1)[0], d = edTitulo(c);
        if (ob && ob.t > lim) L.push({ id: 'eo' + c.id, t: ob.t, txt: 'La oficina te devolvió ' + d, sub: ob.x, tab: 'cap' });
        if (c.estado === 'tokko' && c.tkT > lim) L.push({ id: 'et' + c.id, t: c.tkT, txt: (+c.est === 4 && +(c.b || {}).est !== 4 ? 'Ya está dada de baja: ' : edPideOk(c) ? 'Ya está publicada de nuevo: ' : 'Ya se cambió en Tokko: ') + d, sub: edResumen(c, 3), tab: 'cap' });
      });
      var M = window.ASE_MODE; ((M && M.portal && M.portal.cap) || G.captaciones).forEach(function (p) { var m = p.aseM; if (m && m.a === aid && m.t > lim && m.prod === (p.prod || '') && p.estado !== 'baja') L.push({ id: 'cp' + p.id, t: m.t, txt: 'La oficina te pasó ' + dirCorta(p.dir || p.titulo || 'una propiedad'), sub: 'También te llegan sus consultas.', tab: 'cap' }); });
      L.sort(function (a, b) { return a.t < b.t ? 1 : -1; });
    } catch (e) {}
    return L;
  }; })(aseAvisos);
  /* Inicio de la oficina: publicadas que quedaron sin asesor */
  paraHoy = (function (o) { return function () {
    var L = o.apply(this, arguments);
    try {
      if (!canGestion()) return L; var S = capSinAse(); if (!S.length) return L;
      var A = {}, n = 0; S.forEach(function (p) { var a = capAse(p); if (a && gGet('asesores', a)) A[aseName(a)] = 1; n += consCuenta(consDeProp(p.tid), 30); }); A = Object.keys(A);
      L.push({ n: 2, txt: S.length === 1 ? '1 publicada sin asesor' : S.length + ' publicadas sin asesor', sub: [A.length ? (S.length === 1 ? 'Era de ' : 'Eran de ') + A.slice(0, 4).join(', ').replace(/, ([^,]*)$/, ' y $1') : '', n ? n + (n === 1 ? ' consulta' : ' consultas') + ' en 30 días' : ''].filter(Boolean).join(' · '), fn: function () { gC.ase = gC.por = gC.q = gC.prop = ''; gC.sin = true; gF.capTab = 'cons'; setView('cap'); }, btn: 'Asignar' });
      L.sort(function (a, b) { return b.n - a.n; });
    } catch (e) {}
    return L;
  }; })(paraHoy);

  /* ===================== Puente con Tokko =====================
     La conexión que da Tokko es de solo lectura, así que crear y cambiar lo hace el favorito «★ Juntos en Tokko» (tokko.js)
     desde la sesión de Tokko de cada uno. Acá se preparan los datos y se guarda el resultado. */
  var TK_OR = /^https:\/\/(www|app)\.tokkobroker\.com$/, TK_FAV_KEY = 'juntos-tk-fav', TK_WEB = 'https://www.tokkobroker.com/properties/';
  var TKB = { w: null, o: '', t: 0, tarea: '', id: '', yo: uid(), dado: {} };
  function tkBase() { return location.href.split(/[?#]/)[0].replace(/[^/]*$/, ''); }
  function tkFavAncla() {
    var a = el('a', { class: 'bm-btn', draggable: 'true', title: 'Arrastrame a la barra de favoritos', text: '★ Juntos en Tokko' });
    a.setAttribute('href', 'javascript:' + encodeURIComponent("(function(){var s=document.createElement('script');s.src='" + tkBase() + "tokko.js?'+Date.now();s.onerror=function(){alert('No se pudo abrir el asistente de Juntos. Revisá la conexión y probá de nuevo.')};document.body.appendChild(s)})()"));
    a.addEventListener('click', function (e) { e.preventDefault(); toast('No lo toques acá: arrastralo hasta la barra de favoritos.'); });
    return a;
  }
  function tkMovil() { return matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches; }
  function tkVentana() { TKB.w = window.open(TK_WEB, 'juntosTokko'); if (!TKB.w) toast('El navegador bloqueó la pestaña de Tokko. Permití las ventanas emergentes de esta página.', { kind: 'error' }); return TKB.w; }
  function tkPasos() {
    var mac = /mac/i.test(navigator.platform || '');
    return el('ol', { class: 'tk-pasos' },
      el('li', {}, el('b', { text: 'Mostrá la barra de favoritos' }), ' con ', el('kbd', { text: mac ? '⌘ + Shift + B' : 'Ctrl + Shift + B' }), '.'),
      el('li', {}, el('b', { text: 'Arrastrá este botón' }), ' hasta la barra: ', tkFavAncla()),
      el('li', {}, el('b', { text: 'Abrí Tokko' }), ' y, en esa pestaña, tocá el favorito.'));
  }
  function tkInstalar() {
    showModal('Conectar con Tokko', el('div', { class: 'tk-inst' }, el('p', { text: 'Se instala una sola vez en cada computadora. El botón trabaja dentro de tu Tokko: crea las propiedades nuevas, pasa los cambios aprobados y trae las estadísticas de los portales.' }), tkPasos(), el('p', { class: 'sm', text: 'En las propiedades que ya están en Tokko cambia solamente lo que la oficina aprobó acá, y en esa propiedad. El resto no se toca.' })), [
      el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Ya lo arrastré, abrir Tokko', onclick: function () { closeModal(null); tkVentana(); } })]);
  }
  async function tkAbrir(tarea, id) {
    TKB.tarea = tarea || ''; TKB.id = id || '';
    if (tkMovil()) { showModal('Se hace desde una computadora', el('p', { text: 'Este paso usa un botón que va en la barra de favoritos de Chrome. La propiedad queda guardada: abrí la plataforma en una computadora y seguí desde ahí.' }), [el('button', { type: 'button', class: 'btn primary', text: 'Entendido', onclick: function () { closeModal(null); } })]); return; }
    if (TKB.w && !TKB.w.closed && TKB.t) {   /* ¿el asistente sigue abierto en Tokko? contesta al toque */
      var t0 = TKB.t; tkManda(tkEstado('tarea')); for (var i = 0; i < 9 && TKB.t === t0; i++) await new Promise(function (r) { setTimeout(r, 100); });
      if (TKB.t !== t0) { TKB.tarea = TKB.id = ''; if (tarea === 'cambio') { toast('Pasándolo a Tokko…'); return; } try { TKB.w.focus(); } catch (e) {} toast('Seguí en la pestaña de Tokko.'); return; }
    }
    if (!lsGet(TK_FAV_KEY)) { tkInstalar(); return; }
    if (!tkVentana()) return;
    showModal('Seguí en Tokko', el('div', {}, el('p', { text: 'Se abrió Tokko en otra pestaña. Cuando termine de cargar, tocá el favorito «★ Juntos en Tokko».' }), el('p', { class: 'sm', text: 'Si te pide usuario y contraseña, entrá como siempre y después tocá el favorito.' })), [
      el('button', { type: 'button', class: 'btn ghost', text: 'No tengo el favorito', onclick: function () { closeModal(null); setTimeout(tkInstalar, 0); } }), el('button', { type: 'button', class: 'btn primary', text: 'Entendido', onclick: function () { closeModal(null); } })]);
  }
  /* con el pase automático encendido no hay que abrir nada: lo toma la computadora que tiene Tokko abierto */
  function tkPasaYa(tarea, id, aMano) {
    if (gConf.tkSolo && !aMano) { toast('Listo. Se pasa solo en un momento.'); try { tkEmpuja(); } catch (e) {} return; }
    if (tkMovil()) { toast('Guardado. Para pasarlo a Tokko, abrí la plataforma en una computadora.'); return; } tkAbrir(tarea, id);
  }
  function tkManda(m, w, o) { m.jg = 'tk'; try { (w || TKB.w).postMessage(m, o || TKB.o); } catch (e) {} }
  function tkResumen(c) { var F = carFalta(c); return { id: c.id, t: c.aprT || '', dir: dirCorta(carDir(c)), op: carOpTxt(c), tipo: carTipoN(c.tipo), zona: (c.zona || {}).n || '', ase: c.ase ? aseFull(gGet('asesores', c.ase) || {}) : '', fotos: (c.fotos || []).length, docs: 0, th: ((c.fotos || [])[0] || {}).th || '', falta: F.E.map(function (x) { return x[1]; }) }; }
  function edTk(c) { return { id: c.id, t: c.aprT || '', tid: +c.ed, dir: edTitulo(c), res: edResumen(c, 4), ase: c.ase ? aseName(c.ase) : '', th: (((c.b || {}).fotos || [])[0] || {}).th || '', choque: !!c.choque }; }
  function tkEstado(k) {
    var ids = {}; G.captaciones.forEach(function (p) { if (+p.tid) ids[p.tid] = 1; }); Object.keys(TKD.est).forEach(function (t) { ids[t] = 1; }); G.cargas.forEach(function (c) { if (+c.tid) ids[c.tid] = 1; });
    var w = 0, nx = 0; CONS.docs.forEach(function (d) { Object.keys(d.ex || {}).forEach(function (x) { nx++; if (+x > w) w = +x; }); });
    return { k: k, por: meName(), tarea: TKB.tarea, id: TKB.id, cargas: G.cargas.filter(function (c) { return !c.ed && c.estado === 'aprobada'; }).map(tkResumen), cambios: G.cargas.filter(function (c) { return c.ed && c.estado === 'aprobada' && edListo(c); }).map(edTk), solo: !!gConf.tkSolo, listo: edPaseOn(), rev: G.cargas.filter(function (c) { return !c.virt && c.estado === 'revision'; }).length, ids: Object.keys(ids).map(Number), stT: TKD.stT, exMax: w, exN: nx };
  }
  /* lo que se manda a Tokko, con los nombres de campo que usa Tokko */
  function carMapa(c) {
    var s = c.sup || {}, d = c.dir || {}, o = c.ops || {}, L = [], a = gGet('asesores', c.ase) || {}, terr = c.tipo === '1' || c.tipo === '9';
    function n(v) { return v == null || v === '' || !isFinite(+v) ? '' : String(Math.round(+v * 100) / 100); }
    function p(campo, v, nom, texto) { if (v !== '' && v != null) L.push([campo, String(v), nom, texto || '']); }
    function nomDe(T, v) { return (T.filter(function (x) { return x[0] === v; })[0] || ['', ''])[1]; }
    p('room_amount', n(c.amb) || (c.tipo === '31' ? '1' : ''), 'Ambientes'); p('suite_amount', n(c.dor), 'Dormitorios'); p('bathroom_amount', n(c.ban), 'Baños'); p('toilet_amount', n(c.toi), 'Toilettes'); p('parking_lot_amount', n(c.coc), 'Cocheras');
    p('floors_amount', n(c.pla), 'Plantas'); p('floors_in_building', n(c.pis), 'Pisos del edificio'); p('appartments_per_floor', n(c.dpp), 'Deptos. por piso'); p('elevator_amount', n(c.asc), 'Ascensores');
    if (!terr) { p('roofed_surface', n(s.cub), 'Superficie cubierta'); p('semiroofed_surface', n(s.semi), 'Superficie semicubierta'); p('unroofed_surface', n(s.desc), 'Superficie descubierta'); p('total_surface', n(carTot(c)), 'Superficie total'); }
    if (carTieneTerreno(c)) { p('surface', n(s.terr), 'Superficie del terreno'); p('front_measure', n(s.fr), 'Frente'); p('depth_measure', n(s.fo), 'Fondo'); p('zonification', c.zonif || '', 'Zonificación'); }
    if (!terr && c.ant && c.ant.t) { if (c.ant.t === '1') p('age', n(c.ant.n), 'Antigüedad'); else p('age', c.ant.t, 'Antigüedad'); }
    if (!terr) { p('property_condition', c.cond || '', 'Condición', nomDe(CAR_COND, c.cond)); p('situation', c.situ || '', 'Ocupación', nomDe(CAR_SITU, c.situ)); p('disposition', c.disp || '', 'Disposición', nomDe(CAR_DISP, c.disp)); }
    p('orientation', c.ori || '', 'Orientación', nomDe(CAR_ORI, c.ori)); p('expenses', n(c.exp), 'Expensas'); if (o.v && o.v.on && c.apto && c.apto !== '0') p('credit_eligible', c.apto, 'Crédito hipotecario', c.apto === '1' ? 'Apto crédito' : 'No elegible');
    var notas = [c.comis ? 'Honorarios pactados: ' + c.comis : '', c.excl ? 'Exclusividad: ' + (c.excl === 'si' ? 'sí' : 'no') : '', c.vto ? 'Vence la autorización: ' + dmy(c.vto) : '', c.llave ? 'Llaves: ' + c.llave : '', c.nota || '', 'Cargada desde Juntos Gestión' + (c.ase ? ' por ' + aseFull(a) : '') + '.'].filter(Boolean).join('\n');
    p('internal_comments', notas, 'Notas internas');
    var pr = []; [['v', 1, 'Venta'], ['a', 2, 'Alquiler']].forEach(function (x) { var y = o[x[0]]; if (y && y.on && +y.p) pr.push({ op: x[1], cual: y.m === '$' ? 'secondary' : 'primary', p: Math.round(+y.p), mon: y.m === '$' ? 'ARS' : 'USD', nom: x[2] }); });
    var S = {}, prods = {}; G.captaciones.forEach(function (q) { if (c.ase && capAseTk(q) === c.ase) { if (q.prod) prods[q.prod] = 1; if (q.suc) S[q.suc] = (S[q.suc] || 0) + 1; } });
    var TN = {}; CAR_TAGS.forEach(function (g) { g[2].forEach(function (x) { TN[x[0]] = x[1]; }); });
    var vid = []; [c.video, c.tour].forEach(function (u) { var v = carVideo(u); if (v) vid.push(v); });
    return { id: c.id, publica: c.pubTk === 1 ? 1 : 0, address: carDir(c), dir: d, zona: c.zona || {}, tipo: String(c.tipo || ''), pub: carDirPub(c), titulo: c.titulo || carTituloAuto(c), desc: c.desc || '', campos: L, precios: pr, tags: (c.tags || []).map(function (t) { return [t, TN[t] || String(t)]; }), videos: vid, prop: c.prop || {},
      fotos: (c.fotos || []).map(function (f) { return { id: f.id, pl: f.pl ? 1 : 0 }; }), docs: [],   /* los papeles quedan en la plataforma */
      agente: c.ase ? { nombres: [aseFull(a), (a.nombre || '') + ' ' + (a.apellido || '')].concat(Object.keys(prods)), suc: Object.keys(S).sort(function (x, y) { return S[y] - S[x]; })[0] || '' } : null };
  }
  /* video o recorrido → proveedor de Tokko e identificador */
  function carVideo(u) {
    u = String(u || '').trim(); if (!u) return null; var m;
    if ((m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{6,})/i.exec(u))) return { prov: 2, vid: m[1], nom: 'Video' };
    if ((m = /vimeo\.com\/(?:video\/)?(\d+)/i.exec(u))) return { prov: 1, vid: m[1], nom: 'Video' };
    if ((m = /matterport\.com\/show\/?\?(?:.*&)?m=([\w-]+)/i.exec(u))) return { prov: 3, vid: m[1], nom: 'Recorrido 3D' };
    if ((m = /kuula\.co\/(?:share|post)\/((?:collection\/)?[\w-]+)/i.exec(u))) return { prov: 12, vid: m[1], nom: 'Recorrido 360' };
    return { prov: 0, vid: u, nom: 'Video o recorrido (' + u + ')' };
  }
  /* después de crearla se lee desde la API de Tokko y se compara dato por dato */
  async function tkVerifica(c, tid) {
    if (!gConf.tokkoKey) return null; var j = await fichaPide(tid, 2), M = carMapa(c), mal = [], ok = 0;
    function num(v) { return v == null || v === '' ? null : parseFloat(String(v).replace(',', '.')); }
    M.campos.forEach(function (x) {
      if (!(x[0] in j) || x[0] === 'internal_comments') return; var v = j[x[0]], bien = x[3] ? norm(v) === norm(x[3]) || (x[0] !== 'credit_eligible' && v && !/^-*$/.test(String(v))) : isFinite(+x[1]) ? Math.abs((num(v) || 0) - +x[1]) < 0.011 : norm(v) === norm(x[1]);
      if (bien) ok++; else mal.push(x[2]);
    });
    M.precios.forEach(function (p) { var op = (j.operations || []).filter(function (o) { return +o.operation_id === p.op || norm(o.operation_type) === norm(p.nom); })[0], y = op && (op.prices || []).filter(function (z) { return z.currency === p.mon && Math.abs(+z.price - p.p) < 1; })[0]; if (y) ok++; else mal.push('Precio de ' + p.nom.toLowerCase()); });
    var nf = (j.photos || []).length; if (nf >= M.fotos.length) ok++; else mal.push('Fotos (' + nf + ' de ' + M.fotos.length + ')');
    if (M.titulo) { if (norm(j.publication_title) === norm(M.titulo)) ok++; else mal.push('Título'); } if (M.desc) { var plano = function (t) { var d = new DOMParser().parseFromString(String(t || '').replace(/<(br|\/p|\/div)[^>]*>/gi, ' '), 'text/html'); return norm(d.body.textContent).replace(/[^a-z0-9]+/g, ''); }, dq = plano(M.desc.replace(/</g, '&lt;')).slice(0, 80); if (plano(j.description_only || j.description).indexOf(dq) >= 0 || plano(j.description).indexOf(dq) >= 0) ok++; else mal.push('Descripción'); }
    var tg = {}; (j.tags || []).forEach(function (t) { tg[t.id] = 1; }); var ft = M.tags.filter(function (t) { return !tg[t[0]]; }); if (ft.length) mal.push(ft.length === 1 ? 'Característica: ' + ft[0][1] : 'Características: ' + ft.map(function (t) { return t[1]; }).join(', ')); else if (M.tags.length) ok++;
    if (M.zona.id) { if (j.location && +j.location.id === +M.zona.id) ok++; else mal.push('Zona'); }
    return { ok: ok, mal: mal, dir: j.address || j.real_address || '' };
  }
  async function tkGuardaStats(j) {
    var hoy = todayStr(), H = {}, n = 0, S = {};
    Object.keys(j || {}).forEach(function (tid) {
      if (!/^\d+$/.test(tid)) return; var x = j[tid] || {}, z = x.z || {}, m = x.m || {}, L = (TKD.hist[tid] || []).filter(function (p) { return p[0] !== hoy; }); n++;
      var prev = L.filter(function (p) { return dayDiffDe(p[0], hoy) >= 5; }).slice(-1)[0], act = [hoy, +z.v || 0, +z.i || 0, +m.v || 0, +m.i || 0];
      S[tid] = {}; if (x.z) S[tid].z = x.z; if (x.m) S[tid].m = x.m; if (prev) S[tid].d = [dayDiffDe(prev[0], hoy), Math.max(0, act[1] + act[3] - prev[1] - prev[3])];
      H[tid] = L.concat([act]).slice(-26);
    });
    if (!n) throw new Error('No llegaron estadísticas.');
    var t = new Date().toISOString(), por = me.name || meName(); TKD.st = S; TKD.stT = t; TKD.stPor = por; TKD.hist = H;
    if (gDb) { await gDb.collection('tkdatos').doc('stats').set({ t: t, por: por, j: JSON.stringify(S) }); await gDb.collection('tkdatos').doc('hist').set({ t: t, j: JSON.stringify(H) }); }
    tkRepinta(); try { portalSync(); } catch (e) {} return n;
  }
  function dayDiffDe(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); }
  /* consultas con propiedad y mensaje exactos: se suman a las del mes y asesor que corresponde, sin tocar el resto */
  async function tkGuardaExactas(L) {
    var ix = {}, g = {}, n = 0; CONS.docs.forEach(function (d) { Object.keys(d.i || {}).forEach(function (id) { ix[id] = d.ase || ''; }); });
    (L || []).forEach(function (x) {
      if (!/^\d+$/.test(String(x.w)) || !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(String(x.f))) return; var cp = x.p ? capPorTid(x.p) : null, a = String(x.c) in ix ? ix[x.c] : (cp && capAse(cp)) || (x.ag && capAse({ prod: x.ag })) || '';
      var k = x.f.slice(0, 7) + '_' + (a || 'sin'), o = g[k] = g[k] || { ase: a || '', mes: x.f.slice(0, 7), t: new Date().toISOString(), ex: {} }, e = {};
      ['c', 'p', 'd', 'f', 'm', 'n', 'o', 'ag', 'wa', 'v'].forEach(function (q) { if (x[q]) e[q] = q === 'm' ? String(x[q]).slice(0, 400) : x[q]; }); o.ex[x.w] = JSON.stringify(e); n++;
    });
    if (gDb) for (var k in g) await gDb.collection('consultas').doc(k).set(g[k], { merge: true });
    return n;
  }
  /* un cambio: se lee cómo está ahora en Tokko y se mandan solo los pasos que faltan */
  async function tkCambio(c, r) {
    if (!c.ed) return r({ error: 'Eso no es un cambio.' }); if (!edListo(c)) return r({ error: 'El pase de cambios todavía no está habilitado.' }); if (c.estado !== 'aprobada') return r({ error: c.estado === 'tokko' ? 'Ese cambio ya se pasó a Tokko.' : 'Ese cambio todavía no está aprobado.' });
    var F = edFalta(c).E; if (F.length) return r({ error: F[0][1] + '.' });
    var cur = await edFresco(c, true), P = edPend(c, cur), S = edPlan(c, cur);
    if (c.sinOk) {   /* lo guardó un asesor sin aprobación: tiene que ser suya, y publicarla de nuevo no entra */
      var ajena = cur.ase !== c.ase, pub = +c.est === 2 && +cur.est !== 2 && +(c.b || {}).est !== +c.est;
      if (ajena || pub) { await carSet(c, { estado: 'revision', sinOk: 0, pasa: null, com: [c.com, ajena ? 'En Tokko figura a nombre de ' + (cur.prod || 'otro asesor') + '.' : ''].filter(Boolean).join(' ') }); tkRepinta(); return r({ error: 'Quedó para que lo apruebe la oficina.' }); }
      var pis = {}; P.forEach(function (x) { if (!x.ya && x.cho) { pis[x.k] = String(x.cho).slice(0, 9000); x.cho = ''; } }); if (Object.keys(pis).length) { await carSet(c, { pis: pis }); c = gGet('cargas', c.id) || c; }   /* vale lo último; lo que decía Tokko queda anotado */
    }
    if (!S.length) { await edHecho(c, [], ED_F[c.id].j); tkRepinta(); return r({ ok: true, listo: true }); }
    r({ ok: true, m: { id: c.id, tid: +c.ed, dir: edTitulo(c), pasos: S, est: cur.est, items: P.filter(function (x) { return !x.ya; }).map(function (x) { return { n: x.n, a: String(x.a).slice(0, 80), d: String(x.d).slice(0, 80), cho: x.cho && !c.igual ? String(x.cho).slice(0, 80) : '' }; }) } });
  }
  async function tkCambioFin(c, m, r) {
    if (m.choque) { await carSet(c, { choque: true, pasa: null }); toast('No se pasó el cambio de ' + edTitulo(c) + ': en Tokko cambió algo mientras tanto. Revisalo.', { kind: 'error' }); tkRepinta(); return r({ ok: true, mal: [] }); }
    var nf = m.nf || {}, f = { svOk: Object.keys(ED_SV).concat(['ase']).filter(function (k) { return (m.mal || []).indexOf(k) < 0; }) }, L = c.fotos || [];
    if (Object.keys(nf).length) f.fotos = L.map(function (x) { return !x.u && nf[x.id] ? { id: x.id, n: x.n, th: x.th, pl: x.pl || 0, u: nf[x.id], viejo: x.id } : x; });
    f.docsOk = !(m.malDoc || []).length;
    await carSet(c, f); c = gGet('cargas', c.id) || c; var cur = null, mal = [], i;
    for (i = 0; i < 3; i++) { try { cur = await edFresco(c, true); mal = edPend(c, cur).filter(function (x) { return !x.ya; }).map(function (x) { return x.n; }); if (!mal.length) break; } catch (e) {} if (i < 2) await new Promise(function (ok) { setTimeout(ok, 900); }); }
    if (!cur) mal = (m.nom || []).slice(); mal = mal.concat((m.malDoc || []).filter(function (x) { return mal.indexOf(x) < 0; }));
    if (mal.length || !cur) { await carSet(c, { tkMal: mal.slice(0, 30), tkT2: new Date().toISOString(), pasa: null }); if (cur) { try { capUna(ED_F[c.id].j); } catch (e) {} } }
    else await edHecho(c, [], ED_F[c.id].j);
    if (mal.length || !cur) toast('En ' + edTitulo(c) + ' quedó sin pasar: ' + (mal.join(', ') || 'no se pudo controlar') + '.', { kind: 'error' }); else toast('Listo. ' + edTitulo(c) + ' ya está cambiada en Tokko.');
    tkRepinta(); if (gOpen && gOpen.t === 'car' && gOpen.id === c.id) carFill(); r({ ok: true, mal: mal, sinVer: !cur });
  }
  /* pase automático: con la pestaña de Tokko abierta, lo que se aprueba se pasa solo */
  function tkEmpuja() {
    if (window.ASE_MODE || !gConf.tkSolo || !TKB.w || TKB.w.closed || !gReady.cargas) return;
    var N = G.cargas.filter(function (c) { return c.estado === 'aprobada' && (!c.ed || edListo(c)) && !c.choque && !(c.tkMal || []).length && !TKB.dado[c.id + '|' + c.aprT] && !(c.pasa && Date.now() - new Date(c.pasa.t) < 6e5); }); if (!N.length) return;
    N.forEach(function (c) { TKB.dado[c.id + '|' + c.aprT] = 1; }); TKB.tarea = 'cola'; TKB.id = ''; var E = tkEstado('tarea'); TKB.tarea = ''; tkManda(E);
  }
  gRefresh = (function (o) { return function () { var r = o.apply(this, arguments); try { tkEmpuja(); } catch (e) {} return r; }; })(gRefresh);
  async function tkAtiende(m, ev) {
    function r(o) { o.r = m.r; o.k = o.k || 'resp'; tkManda(o, ev.source, ev.origin); }
    if (m.k !== 'late') window.__tkUso = Date.now();
    try {
      if (m.k === 'hola') { TKB.w = ev.source; TKB.o = ev.origin; TKB.t = Date.now(); if (!lsGet(TK_FAV_KEY)) lsSet(TK_FAV_KEY, '1'); try { if ($('#modal').open && /Tokko/.test($('#modalTitle').textContent)) closeModal(null); } catch (e) {} var E = tkEstado('hola'); TKB.tarea = ''; TKB.id = ''; return r(E); }
      if (m.k === 'late') { TKB.w = ev.source; TKB.o = ev.origin; TKB.t = Date.now(); return; }
      if (m.k === 'stats') { var ns = await tkGuardaStats(m.j); return r({ ok: true, n: ns, stT: TKD.stT }); }
      if (m.k === 'solo') { gSaveConf({ tkSolo: !!m.v }); return r({ ok: true }); }
      if (m.k === 'exactas') { var nx = await tkGuardaExactas(m.L); return r({ ok: true, n: nx }); }
      var c = m.id && gGet('cargas', m.id); if (!c) return r({ error: 'Esa propiedad ya no está en la plataforma.' });
      if (m.k === 'cambio') return tkCambio(c, r);
      if (m.k === 'cambio-fin') return tkCambioFin(c, m, r);
      if (m.k === 'corta') { if (c.pasa && c.pasa.k === TKB.yo) await carSet(c, { pasa: null }); toast('No se pudo pasar a Tokko: ' + String(m.e || '').slice(0, 160), { kind: 'error' }); tkRepinta(); if (gOpen && gOpen.t === 'car' && gOpen.id === c.id) carFill(); return r({ ok: true }); }
      if (c.ed && ['carga', 'creada', 'verifica', 'lista'].indexOf(m.k) >= 0) return r({ error: 'Es un cambio, no una propiedad nueva.' });
      if (m.k === 'carga') return r({ ok: true, m: carMapa(c), s: tkResumen(c) });
      if (m.k === 'arch') { var x = (c.fotos || []).filter(function (y) { return y.id === m.a; })[0], d = x && await carLeer(x); delete carCache[m.a]; return r(d ? { ok: true, d: d } : { error: 'No se encontró el archivo.' }); }
      if (m.k === 'empieza') {
        if (c.estado !== 'aprobada') return r({ error: c.estado === 'tokko' ? 'Esa propiedad ya se pasó a Tokko (N.º ' + c.tid + ').' : 'Esa propiedad todavía no está aprobada.' });
        if (c.pasa && Date.now() - new Date(c.pasa.t) < 6e5 && c.pasa.k !== TKB.yo) return r({ error: (c.pasa.por === meName() ? 'Se está pasando' : c.pasa.por + ' la está pasando') + ' a Tokko desde otra computadora.' });
        await carSet(c, { pasa: { por: meName(), t: new Date().toISOString(), k: TKB.yo } });
        if (gDb) { await new Promise(function (ok) { setTimeout(ok, 500); }); var d2 = await gDb.collection('cargas').doc(c.id).get(), q2 = ((d2 && d2.data && d2.data()) || {}).pasa; if (q2 && q2.k !== TKB.yo) return r({ error: 'Se está pasando a Tokko desde otra computadora.' }); }
        return r({ ok: true });
      }
      if (m.k === 'creada') { if (!+m.tid) return r({ error: 'Falta el número.' }); await carSet(c, { estado: 'tokko', tid: +m.tid, tkT: new Date().toISOString(), tkPor: meName(), tkOk: false, tkMal: [] }); tkRepinta(); return r({ ok: true }); }
      if (m.k === 'verifica') { var v = null; try { v = await tkVerifica(c, m.tid); } catch (e) {} return r({ ok: true, v: v }); }
      if (m.k === 'lista') { await carSet(c, { tkOk: true, tkMal: (m.mal || []).slice(0, 30).map(String), tkEst: +m.est || 0, pasa: null }); tkRepinta(); if (gOpen && gOpen.t === 'car' && gOpen.id === c.id) gFill(); return r({ ok: true }); }
      r({ error: 'No entendí el pedido.' });
    } catch (e) { r({ error: String((e && e.message) || e) }); }
  }
  window.addEventListener('message', function (ev) {
    var m = ev.data; if (!m || m.jg !== 'tk' || !TK_OR.test(ev.origin) || window.ASE_MODE) return;
    if (!gReady.cargas || !gReady.captaciones || !TKD.listo || !CONS.listo) { tkManda({ k: 'espera', r: m.r }, ev.source, ev.origin); return; }
    if (!canGestion()) { tkManda({ k: 'resp', r: m.r, error: 'Tu usuario no tiene permiso para esto.' }, ev.source, ev.origin); return; }
    tkAtiende(m, ev);
  });
  /* si la plataforma la abrió el asistente, le avisa que ya está lista */
  (function () { if (location.hash !== '#tokko' || !window.opener) return; var n = 0, t = setInterval(function () { if (TKB.t || ++n > 240) { clearInterval(t); return; } ['https://www.tokkobroker.com', 'https://app.tokkobroker.com'].forEach(function (o) { try { window.opener.postMessage({ jg: 'tk', k: 'lista-app' }, o); } catch (e) {} }); }, 1000); })();
