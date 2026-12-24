  /* ===================== Que responda al toque =====================
     1. Lo que se saca de todos los datos (avisos repetidos, valor del m² por zona, buscar por clave, de quién es cada propiedad) se calcula una sola
        vez por pasada: vale mientras corre la tarea en curso y se descarta apenas cambia un dato.
     2. Lo que llega de la base no dibuja en el acto: se junta y se dibuja de una, con aire entre una vez y otra según lo que tarda este equipo.
     3. Lo que no se ve (publicar los portales, avisos, copias) se hace de a poco, en los ratos libres. */
  var PAS = { C: null }, MIE = { v: '', C: {} };
  function unaVez(k, f) {
    var C = PAS.C; if (!C) { C = PAS.C = Object.create(null); Promise.resolve().then(function () { if (PAS.C === C) PAS.C = null; }); }
    if (k in C) return C[k]; var v = f(); if (PAS.C === C) C[k] = v; return v;
  }
  /* cambió algo: lo calculado ya no sirve */
  function pasCorta() { PAS.C = null; window.__dv = (window.__dv || 0) + 1; }
  window.__corta = pasCorta;
  /* vale entre una tarea y otra, mientras no llegue ni se guarde nada */
  function mientras(k, f) { var v = (window.__dv || 0) + '|' + todayStr(); if (MIE.v !== v) MIE = { v: v, C: Object.create(null) }; var C = MIE.C; return k in C ? C[k] : (C[k] = f()); }
  gSet = (function (o) { return function () { pasCorta(); try { return o.apply(this, arguments); } finally { pasCorta(); } }; })(gSet);
  gUpd = (function (o) { return function () { pasCorta(); try { return o.apply(this, arguments); } finally { pasCorta(); } }; })(gUpd);
  gDel = (function (o) { return function () { pasCorta(); try { return o.apply(this, arguments); } finally { pasCorta(); } }; })(gDel);
  gSaveConf = (function (o) { return function () { pasCorta(); try { return o.apply(this, arguments); } finally { pasCorta(); } }; })(gSaveConf);

  /* ----- textos y números ----- */
  var NRM = new Map(), FMT = {}, FMP = {};
  norm = (function (o) { return function (s) {
    if (typeof s !== 'string' || s.length > 80) return o(s); var r = NRM.get(s); if (r === undefined) { if (NRM.size > 6000) NRM.clear(); r = o(s); NRM.set(s, r); } return r;
  }; })(norm);
  fmtN = function (n, d) { if (n == null || !isFinite(n)) return '–'; d = d || 0; return (FMT[d] || (FMT[d] = new Intl.NumberFormat('es-AR', { maximumFractionDigits: d, minimumFractionDigits: d }))).format(Number(n)); };
  pctTxt = function (x, d) { if (x == null || !isFinite(x)) return '–'; d = d == null ? 1 : d; return (FMP[d] || (FMP[d] = new Intl.NumberFormat('es-AR', { maximumFractionDigits: d }))).format(x * 100) + '%'; };
  todayStr = (function (o) { return function () { return unaVez('hoy', o); }; })(todayStr);
  isoDia = (function (o) { return function (n) { return unaVez('iso' + n, function () { return o(n); }); }; })(isoDia);

  /* ----- buscar por clave: un índice por lista. Las listas se reemplazan enteras cuando cambian, así el índice nunca queda viejo ----- */
  var GIX = new WeakMap();
  gGet = function (n, id) {
    var L = G[n], i, x; if (L.length < 12) { for (i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; }
    x = GIX.get(L); if (!x || x.n !== L.length) { x = { n: L.length, m: new Map() }; for (i = 0; i < L.length; i++) if (!x.m.has(L[i].id)) x.m.set(L[i].id, L[i]); GIX.set(L, x); }
    return x.m.get(id) || null;
  };
  /* ----- propiedades: repetidas, de quién son, su reserva, el m² de cada zona ----- */
  capDupMap = (function (o) { return function () { return unaVez('dup', o); }; })(capDupMap);
  zonaM2 = (function (o) { return function () { return unaVez('zm2', o); }; })(zonaM2);
  capAse = (function (o) { return function (p) { if (!p || typeof p !== 'object') return o.apply(this, arguments); var M = unaVez('ase', function () { return new Map(); }), v = M.get(p); if (v === undefined) { v = o(p); M.set(p, v); } return v; }; })(capAse);
  capDe = (function (o) { return function (aid, todas) {
    if (window.ASE_MODE) return o.apply(this, arguments); var L = G.captaciones, M = unaVez('de', function () { return new Map(); }), x = M.get(L);
    if (!x) { x = { t: new Map(), a: new Map() }; L.forEach(function (p) { var a = capAse(p); if (!x.t.has(a)) { x.t.set(a, []); x.a.set(a, []); } x.t.get(a).push(p); if (p.estado !== 'baja') x.a.get(a).push(p); }); M.set(L, x); }
    return ((todas ? x.t : x.a).get(aid) || []).slice();
  }; })(capDe);
  capRes = (function (o) { return function (p) {
    var M = unaVez('res', function () { var m = new Map(); G.reservas.forEach(function (r) { if (!r.tokko) return; var k = String(r.tokko.id), y = m.get(k); if (!y || String(r.fecha) > String(y.fecha)) m.set(k, r); }); return m; });
    return M.get(String(p.tid)) || null;
  }; })(capRes);
  /* ----- listas con nombres (inmobiliarias, localidades) ----- */
  listItems = (function (o) { return function (k) { return unaVez('li' + k, function () { return o(k); }).slice(); }; })(listItems);
  listFind = (function (o) { return function (k, n) {
    if (k === 'localidades') return o.apply(this, arguments);
    var M = unaVez('lf' + k, function () { var m = new Map(); listItems(k).forEach(function (x) { var z = norm(x.n); if (!m.has(z)) m.set(z, x); }); return m; }); return M.get(norm(n || '')) || null;
  }; })(listFind);
  /* ----- consultas de cada asesor ----- */
  consDeAse = (function (o) { return function (aid) {
    if (!aid) return o.apply(this, arguments); var R = consAll();
    var T = unaVez('cons', function () { return new Map(); }), M = T.get(R);
    if (!M) { M = new Map(); R.forEach(function (x) { var a = x.ase || consK(x); if (!M.has(a)) M.set(a, []); M.get(a).push(x); }); T.set(R, M); } return (M.get(aid) || []).slice();
  }; })(consDeAse);
  /* ----- la posición de cada uno en la oficina: se saca una vez para todos ----- */
  rankDe = function (aid) {
    var T = mientras('rank', function () {
      var y = new Date().getFullYear(), P = { y: y, m: 0 }, V = G.asesores.filter(function (a) { return a.activo !== false; }).map(function (a) { var e = embudoDe(a.id, P); return { id: a.id, fact: aseStats(a, y).real || 0, cap: e.cap, tas: e.tas, cie: e.cie }; }), R = { y: y, L: {} };
      ['fact', 'cap', 'tas', 'cie'].forEach(function (k) { var L = V.map(function (v) { return { id: v.id, v: v[k] }; }).sort(function (a, b) { return b.v - a.v; }), prom = L.reduce(function (s, x) { return s + x.v; }, 0) / (L.length || 1), m = {}; L.forEach(function (x, i) { m[x.id] = { pos: i + 1, n: L.length, v: x.v, prom: prom }; }); R.L[k] = { m: m, n: L.length, prom: prom }; });
      return R;
    });
    function de(k) { var x = T.L[k]; return x.m[aid] ? Object.assign({}, x.m[aid]) : { pos: 0, n: x.n, v: 0, prom: x.prom }; }
    return { y: T.y, t: todayStr(), fact: de('fact'), cap: de('cap'), tas: de('tas'), cie: de('cie') };
  };

  /* ----- fechas: las mismas se piden miles de veces ----- */
  var DIA = new Map(), FDI = new Map();
  function diaT(s) { var t = DIA.get(s); if (t === undefined) { if (DIA.size > 4000) DIA.clear(); var p = s.split('-'); t = new Date(+p[0], +p[1] - 1, +p[2]).getTime(); DIA.set(s, t); } return t; }
  parseDay = function (s) { return new Date(diaT(s)); };
  dayDiff = function (s) { return Math.round((diaT(s) - diaT(todayStr())) / 864e5); };
  fmtDay = (function (o) { return function (s) { var v = FDI.get(s); if (v === undefined) { if (FDI.size > 1500) FDI.clear(); v = o(s); FDI.set(s, v); } return v; }; })(fmtDay);
  /* ----- lo que Inicio pide más de una vez ----- */
  mirarL = (function (o) { return function () { return unaVez('mirarL', o).slice(); }; })(mirarL);
  hoyItems = (function (o) { return function () { return unaVez('hoyItems', o); }; })(hoyItems);
  vendidosDB = (function (o) { return function () { return unaVez('vend', o).slice(); }; })(vendidosDB);
  opoRows = (function (o) { return function (aid) { var yo = this, A = arguments; return A.length > 1 ? o.apply(yo, A) : unaVez('opo' + (aid || ''), function () { return o.apply(yo, A); }).slice(); }; })(opoRows);
  /* el aviso de que falta el respaldo: antes salía de dibujar todo el Inicio viejo y quedarse solo con esto */
  function hoyBk() {
    var last = gConf.ultimoRespaldo || '', ra = gConf.respaldoAuto || {}, tx = ''; if (!canGestion()) return null; if (ra.fecha && (!last || ra.fecha > last)) last = ra.fecha;
    if (ra.error && (!ra.fecha || String(ra.errorFecha || '') >= ra.fecha)) tx = 'El respaldo automático en Drive falló' + (ra.errorFecha ? ' el ' + dmy(ra.errorFecha) : '') + ': ' + String(ra.error).slice(0, 140) + '. Mientras tanto, descargá uno a mano.';
    else if (gReady.ajustes && (!last || dayDiff(last) <= -7)) tx = last ? 'El último respaldo completo es del ' + dmy(last) + '. El automático en Drive no corre desde entonces: conviene revisarlo.' : 'El respaldo automático en Drive todavía no corrió. Corre todas las noches a las 4; si mañana sigue este aviso, avisame.';
    return tx ? el('div', { class: 'banner hoy-bk' }, el('span', { text: tx }), el('button', { type: 'button', class: 'btn sm-btn primary', text: 'Descargar respaldo', onclick: function () { exportJSON(); } })) : null;
  }
  /* ----- armar cada pantalla con menos trabajo ----- */
  el = function (tag, props) {
    var e = document.createElement(tag), k, v, i;
    if (tag === 'img') e.decoding = 'async';   /* las fotos se abren aparte, sin frenar el dedo */
    if (props) for (k in props) {
      v = props[k]; if (v == null || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k.charCodeAt(0) === 111 && k.charCodeAt(1) === 110) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    }
    for (i = 2; i < arguments.length; i++) elSuma(e, arguments[i]); return e;
  };
  function elSuma(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) { for (var i = 0; i < c.length; i++) elSuma(e, c[i]); return; } e.append(c.nodeType ? c : document.createTextNode(String(c))); }
  /* los tres puntitos aceptan una función: las opciones se arman recién al abrirlos */
  moreBtn = (function (o) { return function (L) { if (typeof L !== 'function') return o.apply(this, arguments); var b = o([]), n = b.cloneNode(true); n.addEventListener('click', function (e) { openMenu(e.currentTarget, L().filter(Boolean)); }); return n; }; })(moreBtn);
  var ICN = {};
  icon = (function (o) { return function (name, size) { if (!ICONS[name]) return o(name, size); var k = name + '|' + (size || 18), n = ICN[k]; if (!n || n.de !== ICONS[name]) { n = ICN[k] = o(name, size); n.de = ICONS[name]; } return n.cloneNode(true); }; })(icon);

  /* ===================== 2 · lo que llega de la base se dibuja junto =====================
     Al abrir llegan unas treinta colecciones, de a una. Antes cada una volvía a dibujar la pantalla entera y los botones no contestaban hasta que
     terminaba la última. Ahora se anota qué hay que dibujar y se hace de una; entre una vez y otra se dejan libres tres partes de tiempo por cada una
     que se usó, así un teléfono lento descansa más. No se dibuja mientras hay una ventana abierta ni en el momento en que se está tocando algo. */
  var PIN = { q: {}, t: 0, ult: 0, ms: 0, on: 0, H: {}, toq: -1e4, pos: 0, esp: 0 };
  ['pointerdown', 'touchmove', 'wheel', 'keydown'].forEach(function (k) { addEventListener(k, function () { PIN.toq = performance.now(); }, { capture: true, passive: true }); });
  function modalAb() { var d = document.getElementById('modal'); return !!(d && d.open); }
  function trasPintar(f) { var ya = 0; function va() { if (!ya) { ya = 1; f(); } } requestAnimationFrame(function () { setTimeout(va, 0); }); setTimeout(va, 160); }
  function piPide(k) { PIN.q[k] = 1; piArma(60); }
  function piArma(ms) { if (PIN.t) return; var aire = PIN.ult ? Math.max(200, Math.min(2500, PIN.ms * 3)) : 0; PIN.t = setTimeout(piDibuja, Math.max(ms, PIN.ult + aire - performance.now())); }
  function piDibuja() {
    PIN.t = 0; if (modalAb()) { PIN.esp = 1; if (window.ASE_MODE && (PIN.q.ficha || PIN.q.lado)) { PIN.on = 1; PAS.C = null; try { aseSideSync(); } catch (e) { console.error(e); } finally { PIN.on = 0; } delete PIN.q.lado; } return; }   /* el menú de al lado sí se pone al día */
    var t0 = performance.now(), q; if (t0 - PIN.toq < 250 && PIN.pos++ < 8) { piArma(250); return; }
    PIN.pos = 0; q = PIN.q; PIN.q = {}; PIN.H = {}; PAS.C = null; PIN.on = 1;
    try { if (q.todo) gRefresh(); if (q.render) render(); if (q.vista) gRenderView(); if (q.ficha) { if (escribiendo()) gDirty = true; else gFill(); } if (q.lado && !PIN.H.lado) aseSideSync(); if (q.hoja) refreshSheet(); } catch (e) { console.error(e); } finally { PIN.on = 0; }
    PIN.ult = performance.now(); PIN.ms = PIN.ult - t0; trasPintar(function () { PIN.ult = performance.now(); PIN.ms = Math.min(1500, PIN.ult - t0); });
  }
  /* con el cursor en un campo de la ficha no se vuelve a dibujar: se hace al salir del campo */
  function escribiendo() { var a = document.activeElement, g = $('#gp'); return !!(a && g && !g.hidden && g.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !/^(checkbox|radio|button|file)$/.test(a.type)); }
  function piEnv(k, o, rep) { return function () {
    if (window.__llega && !PIN.on) { piPide(k); return; }
    if (PIN.on) { if (PIN.H[k] && !rep) return; PIN.H[k] = 1; return o.apply(this, arguments); }
    var t0 = performance.now(), r = o.apply(this, arguments), t1 = performance.now(); if (t1 - t0 > 5) { PIN.ult = t1; PIN.ms = t1 - t0; } return r;
  }; }
  gRefresh = piEnv('todo', gRefresh); render = piEnv('render', render); gRenderView = piEnv('vista', gRenderView); gFill = piEnv('ficha', gFill); aseSideSync = piEnv('lado', aseSideSync, 1); refreshSheet = piEnv('hoja', refreshSheet, 1);
  gRefreshS = function () { piPide('todo'); };
  /* lo que llegaba con una ventana abierta se perdía hasta el próximo cambio: ahora se dibuja al cerrarla */
  tasAseRefreshSafe = function () { try { if (window.__llega && !PIN.on) { piPide('ficha'); return; } if (modalAb()) { PIN.q.ficha = 1; PIN.esp = 1; return; } gFill(); } catch (e) {} };
  /* en las novedades el foco va al título: marcado en el primer enlace parecía que había algo para tocar */
  function focoTit() { var t = $('#modalTitle'); t.tabIndex = -1; t.style.outline = 'none'; t.focus({ preventScroll: true }); }
  novShow = (function (o) { return function () { var r = o.apply(this, arguments); focoTit(); return r; }; })(novShow);
  novMira = (function (o) { return function () { var r = o.apply(this, arguments); focoTit(); return r; }; })(novMira);
  (function () { var d = document.getElementById('modal'); if (d) d.addEventListener('close', function () { if (!PIN.esp) return; trasPintar(function () { if (!PIN.esp || modalAb()) return; PIN.esp = 0; piArma(40); }); }); })();

  /* ===================== 3 · lo que no se ve, en los ratos libres ===================== */
  var OC = { L: [], on: 0, n: 0 };
  function enOcio(k, f) { OC.L = OC.L.filter(function (x) { return x[0] !== k; }); OC.L.push([k, f]); ocArma(60); }
  function ocArma(ms) { if (OC.on || !OC.L.length) return; OC.on = 1; setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(ocCorre, { timeout: 2500 }); else ocCorre(); }, ms); }
  function ocCorre() {
    OC.on = 0; if ((PIN.t || performance.now() - PIN.toq < 500) && OC.n++ < 40) { ocArma(220); return; }
    OC.n = 0; var x = OC.L.shift(); if (x) try { x[1](); } catch (e) { console.error(e); } ocArma(24);
  }
  /* los portales de los asesores se publican de a uno, y solo los que cambiaron. Lo último que se publicó queda anotado en tkdatos/portales, para todos:
     antes, cada vez que alguien de la oficina abría la página se volvían a subir enteros los de todos */
  var PUB = { h: null, n: {}, p: null };
  function huella(s) { var a = 0xdeadbeef, b = 0x41c6ce57, i, c; for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36) + '.' + s.length.toString(36); }
  function pubLee() {
    if (PUB.h) return Promise.resolve(); if (PUB.p) return PUB.p;
    return PUB.p = Promise.resolve().then(function () { return gDb.collection('tkdatos').doc('portales').get(); }).then(function (d) { PUB.h = Object.assign({}, dbEx(d) ? (d.data() || {}).h || {} : {}); }).catch(function () { PUB.h = {}; });
  }
  portalTodos = function () { pubLee().then(function () { G.asesores.forEach(function (a) { if (a.acceso) enOcio('portal ' + a.id, function () { portalUno(a.id); }); }); }); };
  function portalUno(id) {
    var a = gGet('asesores', id); if (!a || !a.acceso || window.ASE_MODE || !gDb) return;
    var s = buildPortal(a), js = JSON.stringify(s), v = portalLast[id], h; if (v === js) return;
    h = huella(js); portalLast[id] = js; if (v === undefined && PUB.h[id] === h) return;
    s.t = new Date().toISOString();
    try { gDb.collection('portal').doc(id).set(JSON.parse(JSON.stringify(s))).then(function () { PUB.h[id] = PUB.n[id] = h; enOcio('portales', pubAnota); }).catch(function () { portalLast[id] = ''; }); } catch (e) {}
  }
  function pubAnota() { var n = PUB.n; if (!Object.keys(n).length || !gDb) return; PUB.n = {}; gDb.collection('tkdatos').doc('portales').set({ t: new Date().toISOString(), h: n }, { merge: true }).catch(function () {}); }

  /* la barra de abajo se retoca en vez de armarse de nuevo: sacar el botón recién tocado obligaba al teléfono a medir toda la página */
  ofiNavSync = (function (o) { return function () {
    var n = document.getElementById('ofiNav'), k, K; if (window.ASE_MODE || !n || !n.__k) { o.apply(this, arguments); n = document.getElementById('ofiNav'); if (n && !window.ASE_MODE) { n.__k = ofiNavK(); n.__v = view; } return; }
    K = ofiNavK(); if (n.__k !== K) { o.apply(this, arguments); n.__k = K; n.__v = view; return; } if (n.__v === view) return; n.__v = view;
    var L = soyRecep() ? OFI_NAV_R : OFI_NAV, B = n.children, en = false; L = L.filter(function (v) { return document.querySelector('#side .vbtn[data-v="' + v + '"]'); });
    L.forEach(function (v, i) { var on = view === v; en = en || on; if (!B[i]) return; B[i].classList.toggle('on', on); if (on) B[i].setAttribute('aria-current', 'page'); else B[i].removeAttribute('aria-current'); }); k = B[L.length]; if (k) k.classList.toggle('on', !en);
  }; })(ofiNavSync);
  function ofiNavK() { return (soyRecep() ? OFI_NAV_R : OFI_NAV).map(function (v) { var b = document.querySelector('#side .vbtn[data-v="' + v + '"]'), c = b && b.querySelector('.bn:not([hidden])'); return b ? v + (c ? c.textContent : '') : ''; }).join('|'); }

  /* ===================== 4 · al tocar una sección, primero contesta y después arma =====================
     Se marca la sección, se atenúa lo de antes y recién entonces se dibuja lo nuevo. Si en este equipo la sección tarda menos de lo que se nota, va directo. */
  var NAV = 0, VMS = {};
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('.vbtn[data-v], #aseSide .side-nav .vbtn:not(.nav-mas), .pst [role=tab]'); if (!b) return; NAV = b; setTimeout(function () { if (NAV === b) NAV = 0; }, 0);
  }, true);
  function navK() { return window.ASE_MODE ? 'a:' + (gOpen ? gOpen.t + (gOpen.tab || '') : '') : 'v:' + view; }
  function navLento(k) { return k in VMS ? VMS[k] > 70 : isMobile(); }
  function navVa(b, f) {
    var B = b.parentNode ? b.parentNode.querySelectorAll('.vbtn, [role=tab]') : [], tab = b.getAttribute('role') === 'tab';
    if (b.matches('.vbtn[data-v]')) { B = document.querySelectorAll('.vbtn[data-v]'); var n = document.getElementById('ofiNav'), t = (b.querySelector('.vl') || {}).textContent; if (n) Array.prototype.forEach.call(n.children, function (x) { x.classList.toggle('on', (x.querySelector('span:not(.ico)') || {}).textContent === t); }); }
    Array.prototype.forEach.call(B, function (x) { if (tab) { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', String(x === b)); } else x.setAttribute('aria-pressed', String(x === b)); });
    document.body.classList.add('yendo'); trasPintar(function () { try { f(); } finally { document.body.classList.remove('yendo'); } });
  }
  function navMide(k, f) { var t0 = performance.now(); try { return f(); } finally { VMS[k] = performance.now() - t0; } }
  setView = (function (o) { return function (v) {
    var b = NAV, k = 'v:' + v; NAV = 0; if (b && b !== 1 && b.matches('.vbtn[data-v]') && navLento(k)) { navVa(b, function () { navMide(k, function () { o(v); }); }); return; }
    return navMide(k, function () { return o(v); });
  }; })(setView);
  gRenderView = (function (o) { return function () {
    var b = NAV; if (b && b !== 1 && b.getAttribute('role') === 'tab' && !PIN.on && navLento(navK())) { NAV = 0; navVa(b, function () { navMide(navK(), o); }); return; }
    return o.apply(this, arguments);
  }; })(gRenderView);
  gFill = (function (o) { return function () {
    var b = NAV; if (b && b !== 1 && window.ASE_MODE && !PIN.on && navLento(navK())) { NAV = 0; navVa(b, function () { navMide(navK(), o); }); return; }
    if (window.ASE_MODE && !window.__llega && !PIN.on) return navMide(navK(), o); return o.apply(this, arguments);
  }; })(gFill);
