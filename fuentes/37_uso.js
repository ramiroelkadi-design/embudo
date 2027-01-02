 /* ===================== Uso de la plataforma por los asesores (solo lo ve el dueño) =====================
    uso/{asesor}_{día}, con el día de Argentina. Cuenta a la persona y no a la pestaña: una que quedó abierta toda la noche, o que se recargó sola
    con una versión nueva, no suma nada hasta que alguien la toca.
      veces     ratos de uso: empieza uno nuevo si pasaron más de 30 minutos sin tocar nada, o si cambió el día
      segundos  con la plataforma a la vista; se frena a los 2 minutos sin tocar nada
      vistas    segundos en cada sección
      hechas    lo que guardó: cada tasación, guardia o propiedad vale una vez por día, aunque se haya guardado sola cien veces
      ultima    la última vez que tocó algo
      ratos     cada una de las veces, por su hora de inicio: i desde · u hasta · s segundos · d aparato · c por dónde pasó, en orden · v segundos en cada sección ·
                h lo que guardó · p de qué propiedad. De un cliente o de un contacto no se guarda ningún nombre: solo cuántos
    Los registros sin «v» son de antes del 24/12/2026: tienen «sesiones» (una por cada carga de la página) y «acciones» (una por cada guardado). */
var USO_DUENO = ['zcfQpUFPjeXXCUdWtLufzer5em33', 'a3poPcaHXuW4GlM18eCQeAQ9Us53'], USO_DE = '2026-12-17';
function usoEntro() { try { return !!(window.__usoUid && window.__usoUid()); } catch (e) { return false; } }
function usoEsDueno() { try { return !!window.__usoUid && USO_DUENO.indexOf(window.__usoUid()) >= 0; } catch (e) { return false; } }
var USO_H = { tasaciones: ['tasación', 'tasaciones'], prelistings: ['prelisting', 'prelistings'], cargas: ['propiedad cargada o cambiada', 'propiedades cargadas o cambiadas'], guardias: ['guardia', 'guardias'], retiros: ['pedido de retiro', 'pedidos de retiro'], resseg: ['reserva actualizada', 'reservas actualizadas'], actividad: ['reunión, visita o búsqueda', 'reuniones, visitas o búsquedas'], consultas: ['consulta atendida', 'consultas atendidas'], llamados: ['llamado atendido', 'llamados atendidos'], dia: ['seguimiento', 'seguimientos'], duenos: ['dueño directo', 'dueños directos'], relaciones: ['contacto de su base', 'contactos de su base'], papeles: ['documento', 'documentos'], legajos: ['carpeta de papeles', 'carpetas de papeles'], destacados: ['pedido de destacado', 'pedidos de destacados'], opiniones: ['testimonio pedido', 'testimonios pedidos'],
  inf: ['informe al propietario', 'informes al propietario'], aut: ['autorización anotada', 'autorizaciones anotadas'], post: ['publicación en redes', 'publicaciones en redes'], perfil: ['cambio en su perfil', 'cambios en su perfil'], wa: ['mensaje de WhatsApp', 'mensajes de WhatsApp'], tel: ['llamada', 'llamadas'], arch: ['archivo bajado', 'archivos bajados'], bus: ['búsqueda de propiedades', 'búsquedas de propiedades'], bco: ['búsqueda de comparables', 'búsquedas de comparables'], cmp: ['mirada a la competencia', 'miradas a la competencia'], cer: ['venta cercana mirada', 'ventas cercanas miradas'], fic: ['ficha para redes', 'fichas para redes'], epr: ['precio consultado', 'precios consultados'], ibr: ['informe de un barrio', 'informes de barrios'] };
/* lo que se anota en «Mi día»: solo cuenta lo que es trabajo */
var USO_DIA = { inf: 'inf', vto: 'aut', aui: 'aut', post: 'post', perfil: 'perfil', opi: '', nov: '', infx: '', opino: '', comp: '', optar: '' };
(function () {
  /* --- registro: solo cuando entra un asesor de verdad (no la vista previa) --- */
  var st = null, K = 'juntos-uso', QUIETO = 18e5;
  function hoyAR() { return new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10); }
  function lee() { try { return JSON.parse(localStorage.getItem(K) || 'null') || {}; } catch (e) { return {}; } }
  function anota() { st.g = Date.now(); try { localStorage.setItem(K, JSON.stringify({ a: st.aid, t: st.ult, d: st.dia, h: Object.keys(st.hoy).slice(-400), r: st.r })); } catch (e) {} }
  function hm(t) { return new Date(t - 3 * 36e5).toISOString().slice(11, 16); }
  function rato(t) { return { k: hm(t).replace(':', ''), i: new Date(t).toISOString(), c: [], p: [] }; }
  /* por dónde va pasando */
  function paso() { if (!st || !st.r) return; var k = seccion(), c = st.r.c; if (c[c.length - 1] !== k && c.length < 40) c.push(k); }
  /* de qué propiedad es lo que guardó. Las personas no se nombran */
  function deQue(c, id) {
    try { var x = c === 'inf' || c === 'aut' ? capPorTid(id) : gGet(c, id) || {}, d = c === 'tasaciones' ? (x.s || {}).dir : c === 'cargas' ? (x.ed ? edTitulo(x) : carDir(x)) : c === 'actividad' ? (x.tipo === 'visita' ? x.prop : '') : c === 'destacados' ? x.prop : c === 'inf' || c === 'aut' ? x && (x.dir || x.titulo) : ''; return d ? dirCorta(d).slice(0, 60) : ''; } catch (e) { return ''; }
  }
  function seccion() {
    try { if (gOpen && gOpen.t === 'tas') return 'Tasaciones'; var M = window.ASE_MODE, a = gGet('asesores', M.asesorId), t = (gOpen && gOpen.tab) || 'resumen'; var it = aseSideItems(a).filter(function (x) { return x[0] === t; })[0]; return it ? it[1] : (t === 'resumen' ? 'Inicio' : t); } catch (e) { return 'Otra'; }
  }
  /* alguien tocó algo, abrió la página o volvió a ella */
  function toca() {
    if (!st) return; var n = Date.now(), d = hoyAR();
    if (d !== st.dia) { flush(); st.dia = d; st.hoy = {}; st.ult = 0; st.r = null; }
    if (n - st.ult > QUIETO) { flush(); st.nueva = true; st.r = null; } if (!st.r) st.r = rato(n);
    st.ult = n; if (n - st.g > 2e4) anota(); clearTimeout(st.tp); st.tp = setTimeout(paso, 600);
  }
  function flush() {
    var v = st && Object.keys(st.pend), h = st && Object.keys(st.hechas), tot = 0; if (!st || !st.ult || !window.__usoPut || (!st.nueva && !v.length && !h.length)) return;
    var d = { v: 2, asesorId: st.aid, fecha: st.dia, ultima: new Date(st.ult).toISOString(), disp: matchMedia('(max-width: 899px)').matches ? 'celular' : 'compu' };
    if (v.length) { d.vistas = {}; v.forEach(function (k) { tot += st.pend[k]; d.vistas[k] = window.__usoInc(st.pend[k]); }); d.segundos = window.__usoInc(tot); }
    if (h.length) { d.hechas = {}; h.forEach(function (k) { d.hechas[k] = window.__usoInc(st.hechas[k]); }); }
    if (st.nueva) d.veces = window.__usoInc(1);
    if (st.r) { var r = { i: st.r.i, u: d.ultima, d: d.disp, c: st.r.c.join('>') }; if (v.length) { r.s = window.__usoInc(tot); r.v = {}; v.forEach(function (k) { r.v[k] = window.__usoInc(st.pend[k]); }); } if (h.length) { r.h = {}; h.forEach(function (k) { r.h[k] = window.__usoInc(st.hechas[k]); }); }
      st.det.forEach(function (x) { var t = deQue(x[1], x[2]); if (t && st.r.p.length < 25) st.r.p.push(x[0] + '|' + x[1] + '|' + t); }); st.det = []; if (st.r.p.length) r.p = st.r.p; d.ratos = {}; d.ratos[st.r.k] = r; }
    st.pend = {}; st.hechas = {}; st.nueva = false; anota();
    window.__usoPut(st.aid + '_' + st.dia, d).catch(function () {});
  }
  /* la página se recargó sola por una versión nueva (5_version.js): eso no es alguien entrando */
  function sola() { try { return Date.now() - +(sessionStorage.getItem('juntos-rec') || '').split('|')[1] < 6e4; } catch (e) { return false; } }
  function arrancar() {
    var M = window.ASE_MODE; if (!M || M.preview || !M.asesorId || !window.__usoPut || (window.__FB_MOCK && !window.__usoTest)) return false;
    var g = lee(), d = hoyAR(), mio = g.a === M.asesorId; st = { aid: M.asesorId, dia: d, ult: mio && g.d === d ? +g.t || 0 : 0, hoy: {}, pend: {}, hechas: {}, det: [], nueva: false, g: 0 }; if (mio && g.d === d) { (g.h || []).forEach(function (k) { st.hoy[k] = 1; }); if (g.r && Date.now() - st.ult <= QUIETO) st.r = g.r; }
    /* «scroll» no: también se dispara cuando la página se acomoda sola */
    ['pointerdown', 'keydown', 'wheel', 'touchstart', 'touchmove'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (e.isTrusted !== false || window.__usoTest) toca(); }, { passive: true, capture: true }); });
    function suma(c, id) { st.hechas[c] = (st.hechas[c] || 0) + 1; if (id && st.det.length < 40) st.det.push([hm(Date.now()), c, id]); }
    window.__usoAcc = function (path) {
      var p = String(path || '').split('/'), c = p[0], k = c + '/' + (p[p.length - 1] || ''); if (!st || !st.ult || !USO_H[c]) return;
      /* en «Seguimientos» todo va en un mismo documento: ahí vale cada anotación. Lo que se sabe qué es (un informe, una autorización) ya se contó en __usoDia */
      if (c === 'dia') { if (Date.now() - (st.ud || 0) < 15e3) return; st.ud = Date.now(); } else { if (st.hoy[k]) return; st.hoy[k] = 1; }
      suma(c, c === 'dia' ? '' : p[p.length - 1]);
    };
    window.__usoDia = function (campo, id) { if (!st || !st.ult || !(campo in USO_DIA)) return; st.ud = Date.now(); var c = USO_DIA[campo], k = c + '/' + id; if (!c || st.hoy[k]) return; st.hoy[k] = 1; suma(c, id); };
    window.__usoHizo = function (c) { if (!st || !st.ult || !USO_H[c] || Date.now() - (st['u_' + c] || 0) < 3e3) return; st['u_' + c] = Date.now(); suma(c); };
    document.addEventListener('click', function (e) { var a = e.target && e.target.closest && e.target.closest('a[href]'), u = a && a.getAttribute('href') || ''; if (/^https:\/\/(wa\.me|api\.whatsapp)/.test(u)) window.__usoHizo('wa'); else if (/^tel:/.test(u)) window.__usoHizo('tel'); }, { passive: true });
    setInterval(function () { if (st.ult && document.visibilityState === 'visible' && Date.now() - st.ult < 12e4) { var k = seccion(); st.pend[k] = (st.pend[k] || 0) + 15; paso(); } }, 15e3);
    setInterval(flush, 9e4);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); else toca(); });
    window.addEventListener('pagehide', flush);
    if (document.visibilityState === 'visible' && !sola()) toca(); setTimeout(flush, 3000);
    return true;
  }
  /* en la pantalla de ingreso se puede estar un rato largo: las vueltas se cuentan desde que entró */
  var tries = 0, tm = setInterval(function () { if (arrancar() || (usoEntro() && ++tries > 120)) clearInterval(tm); }, 5000);
})();

saveFile = (function (o) { return function () { try { if (window.__usoHizo) window.__usoHizo('arch'); } catch (e) {} return o.apply(this, arguments); }; })(saveFile);
G_VIEWS.uso = 'uso';
function usoFmtMin(seg) { var m = Math.round((seg || 0) / 60); if (m < 60) return m + ' min'; var h = Math.floor(m / 60); return h + ' h ' + (m % 60 ? (m % 60) + ' min' : ''); }
/* por día de calendario: a las 6 de la mañana, lo de anoche es «Ayer» */
function usoCuando(iso) {
  var d = new Date(iso), m = Math.round((Date.now() - d) / 6e4), n = haceD(isoLoc(d)), h = d.getHours() + ':' + pad(d.getMinutes());
  return m < 3 ? 'Ahora' : m < 60 ? 'Hace ' + m + ' min' : n <= 0 ? 'Hoy, ' + h : n === 1 ? 'Ayer, ' + h : n < 7 ? cap(DIA_L[d.getDay()]) + ' ' + d.getDate() + ', ' + h : 'Hace ' + n + ' días, el ' + d.getDate() + '/' + (d.getMonth() + 1);
}
function usoHecho(h) { return Object.keys(h).sort(function (a, b) { return h[b] - h[a]; }).filter(function (k) { return USO_H[k]; }).map(function (k) { return fmtN(h[k]) + ' ' + USO_H[k][h[k] === 1 ? 0 : 1]; }); }
/* junta los registros por asesor. De los viejos, un día vale si hubo uso de verdad, y se cuenta una sola entrada */
function usoJunta(docs, act) {
  var por = {}; act.forEach(function (a) { por[a.id] = { a: a, seg: 0, ses: 0, dias: {}, ds: {}, ult: '', vistas: {}, hechas: {}, antes: {} }; });
  docs.forEach(function (u) {
    var p = por[u.asesorId], seg = +u.segundos || 0, nv = u.v === 2 || u.veces, ac = Object.keys(u.acciones || {}); if (!p) return; if (!(seg > 0 || (nv ? u.veces : ac.length))) return;
    p.seg += seg; p.dias[u.fecha] = 1; p.ds[u.fecha] = (p.ds[u.fecha] || 0) + seg; p.ses += nv ? Math.max(1, +u.veces || 0) : 1; if (String(u.ultima || '') > p.ult) p.ult = u.ultima;
    Object.keys(u.vistas || {}).forEach(function (k) { p.vistas[k] = (p.vistas[k] || 0) + (+u.vistas[k] || 0); }); Object.keys(u.hechas || {}).forEach(function (k) { p.hechas[k] = (p.hechas[k] || 0) + (+u.hechas[k] || 0); });
  });
  return Object.keys(por).map(function (k) { return por[k]; });
}
/* cada vez que entró, de la más nueva a la más vieja. De los días anteriores al detalle queda un renglón por día */
function usoRatos(docs, por) {
  var L = []; docs.forEach(function (u) {
    var p = por[u.asesorId], R = u.ratos || {}, K = Object.keys(R), seg = +u.segundos || 0, sr = 0; if (!p || !p.a) return;
    K.forEach(function (k) { var r = R[k]; sr += +r.s || 0; L.push({ p: p, f: u.fecha, i: r.i, u: r.u || r.i, s: +r.s || 0, d: r.d, c: String(r.c || '').split('>').filter(Boolean), v: r.v || {}, h: r.h || {}, t: r.p || [] }); });
    if (!K.length ? seg > 0 || u.veces || Object.keys(u.acciones || {}).length : seg - sr >= 60) L.push({ p: p, f: u.fecha, dia: 1, u: K.length ? R[K.sort()[0]].i : u.ultima || u.fecha + 'T15:00:00.000Z', s: K.length ? seg - sr : seg, d: u.disp, n: K.length ? 0 : +u.veces || 0, resto: K.length, viejo: u.v !== 2 && !u.veces, v: K.length ? {} : u.vistas || {}, h: K.length ? {} : u.hechas || {}, c: [], t: [] });
  }); return L.sort(function (a, b) { return a.u < b.u ? 1 : a.u > b.u ? -1 : 0; });
}
function usoDiaTx(f) { var d = parseDay(f), n = haceD(f); return n === 0 ? 'Hoy' : n === 1 ? 'Ayer' : cap(DIA_L[d.getDay()]) + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()].toLowerCase(); }
function usoHora(iso) { var d = new Date(iso); return d.getHours() + ':' + pad(d.getMinutes()); }
function usoSeg(s) { return s < 60 ? 'menos de 1 min' : usoFmtMin(s); }
/* lo que hizo, con la propiedad cuando se sabe: «Informe al propietario: Rawson 2100» */
function usoQue(r) {
  var D = {}; r.t.forEach(function (x) { var q = String(x).split('|'); (D[q[1]] = D[q[1]] || []).push(q.slice(2).join('|')); });
  return Object.keys(r.h).filter(function (k) { return USO_H[k] && r.h[k]; }).sort(function (a, b) { return (D[b] ? 1 : 0) - (D[a] ? 1 : 0) || r.h[b] - r.h[a]; }).map(function (k) { var n = r.h[k], L = (D[k] || []).filter(function (x, i, A) { return A.indexOf(x) === i; }); return el('span', { class: 'us-q' }, el('b', { text: fmtN(n) + ' ' + USO_H[k][n === 1 ? 0 : 1] }), L.length ? ': ' + L.slice(0, 4).join(', ') + (L.length > 4 ? ' y ' + (L.length - 4) + ' más' : '') : ''); });
}
/* una vez que entró: cuándo, cuánto, por dónde pasó y qué hizo. con = con el nombre del asesor */
function usoRato(r, con) {
  var S = r.c.length ? r.c.filter(function (k, i, A) { return A.indexOf(k) === i; }) : Object.keys(r.v).sort(function (a, b) { return r.v[b] - r.v[a]; }), Q = usoQue(r), h = r.dia ? (r.resto ? 'Antes de las ' + usoHora(r.u) : 'Última: ' + usoHora(r.u)) : usoHora(r.i) + (usoHora(r.i) === usoHora(r.u) ? '' : ' a ' + usoHora(r.u));
  return el('div', { class: 'us-r' }, con ? el('button', { type: 'button', class: 'us-a', onclick: function () { usoDetalle(r.p.a.id); } }, aseAv(r.p.a.id), el('b', { text: aseName(r.p.a.id) })) : null, el('div', { class: 'us-h' }, el('b', { text: h }), el('span', { class: 'sm', text: [usoSeg(r.s), r.n > 1 ? 'en ' + r.n + ' veces' : '', r.d === 'celular' ? 'celular' : r.d ? 'computadora' : ''].filter(Boolean).join(' · ') })),
    el('div', { class: 'us-c' }, S.length ? el('div', { class: 'us-s' }, S.map(function (k) { return el('span', {}, k, r.v[k] ? el('small', { text: r.v[k] < 60 ? '<1 min' : usoFmtMin(r.v[k]) }) : null); })) : el('span', { class: 'sm', text: r.resto ? 'Todavía no se guardaba el detalle.' : 'Entró y salió.' }), Q.length ? el('div', { class: 'us-qs' }, Q) : !r.resto && !r.viejo && S.length ? el('span', { class: 'sm', text: 'Solo miró.' }) : null));
}
/* los días del período, uno por barra */
function usoTira(p, dias) {
  var hoy = todayStr(), n = Math.min(dias, 30), D = [], mx = 1, i, f; for (i = n - 1; i >= 0; i--) { f = addDaysStr(hoy, -i); D.push([f, p.ds[f] || 0, p.dias[f]]); mx = Math.max(mx, p.ds[f] || 0); }
  return el('span', { class: 'us-t', role: 'img', 'aria-label': 'Entró ' + Object.keys(p.dias).length + ' días' }, D.map(function (x) { return el('i', { class: x[2] ? 'si' : '', title: dmy(x[0]).slice(0, 5) + ': ' + (x[2] ? usoSeg(x[1]) : 'no entró'), style: x[2] ? 'height:' + Math.max(18, Math.round(x[1] * 100 / mx)) + '%' : null }); }));
}
var USO_V = { L: [], R: [], dias: 30, f: '', v: 'ase' }, USO_O = [['rec', 'Los que entraron hace menos'], ['vie', 'Los que hace más que no entran'], ['mas', 'Más tiempo de uso'], ['men', 'Menos tiempo de uso'], ['dia', 'Más días que entró'], ['vec', 'Más veces que entró'], ['nom', 'Por nombre']];
function usoOrden(o) {
  var nm = function (p) { return norm(aseFull(p.a)); }, F = { rec: function (x, y) { return x.ult === y.ult ? 0 : x.ult < y.ult ? 1 : -1; }, vie: function (x, y) { return x.ult === y.ult ? 0 : x.ult < y.ult ? -1 : 1; }, mas: function (x, y) { return y.seg - x.seg; }, men: function (x, y) { return x.seg - y.seg; }, dia: function (x, y) { return y.nd - x.nd || y.seg - x.seg; }, vec: function (x, y) { return y.ses - x.ses || y.seg - x.seg; }, nom: function () { return 0; } }[o];
  return function (x, y) { return F(x, y) || (nm(x) < nm(y) ? -1 : 1); };
}
var USO_F = [['', 'Todos', function () { return true; }], ['hoy', 'Hoy', function (p) { return p.hace === 0; }], ['sem', 'Últimos 7 días', function (p) { return p.hace != null && p.hace < 7; }], ['mas', 'Más de 7 días sin entrar', function (p) { return p.hace != null && p.hace >= 7; }], ['no', 'No entraron', function (p) { return p.hace == null; }]];
/* todo lo de un asesor: en qué usa el tiempo, qué hizo y cada vez que entró */
function usoDetalle(id) {
  var L = USO_V.vis.length ? USO_V.vis : USO_V.L, i = L.map(function (p) { return p.a.id; }).indexOf(id), p = L[i] || USO_V.L.filter(function (x) { return x.a.id === id; })[0]; if (!p) return; var V = Object.keys(p.vistas).sort(function (a, b) { return p.vistas[b] - p.vistas[a]; }), mx = V.length ? p.vistas[V[0]] : 1, R = USO_V.R.filter(function (r) { return r.p.a.id === id; }), H = usoHecho(p.hechas), D = {}, O = []; R.forEach(function (r) { if (!D[r.f]) { D[r.f] = []; O.push(r.f); } D[r.f].push(r); }); O.sort().reverse();
  var d = $('#modal'); d.classList.add('wide'); showModal(aseFull(p.a), el('div', { class: 'us-d' }, el('p', { class: 'us-l' }, p.ses ? [el('b', { text: usoFmtMin(p.seg) }), ' en ', el('b', { text: p.nd + (p.nd === 1 ? ' día' : ' días') }), p.ses > p.nd ? ', en ' + p.ses + ' veces' : '', p.nd > 1 ? '. Son ' + usoFmtMin(p.seg / p.nd) + ' por cada día que entra' : '', '. Última vez: ' + usoCuando(p.ult).replace(/^./, function (c) { return c.toLowerCase(); }) + '.'] : 'No entró en este período.'), p.ses ? usoTira(p, USO_V.dias) : null,
    V.length ? el('section', {}, el('h3', { text: 'En qué usa el tiempo' }), el('div', { class: 'uso-bars' }, V.slice(0, 10).map(function (k) { return el('div', { class: 'uso-bar' }, el('span', { text: k }), el('span', { class: 'uso-track' }, el('i', { style: 'width:' + Math.max(3, Math.round(p.vistas[k] / mx * 100)) + '%' })), el('b', { text: usoSeg(p.vistas[k]) })); }))) : null,
    p.ses ? el('section', {}, el('h3', { text: 'Qué hizo' }), H.length ? el('div', { class: 'us-qs gr' }, H.map(function (t) { return el('span', { class: 'us-q' }, el('b', { text: t })); })) : el('p', { class: 'sm', text: 'En este período entró a mirar: no cargó ni mandó nada.' })) : null,
    O.length ? el('section', {}, el('h3', { text: 'Cada vez que entró' }), O.map(function (f) { var T = D[f].reduce(function (s, r) { return s + r.s; }, 0); return el('div', { class: 'us-dd' }, el('h4', {}, usoDiaTx(f), el('span', { class: 'sm', text: usoSeg(T) })), D[f].map(function (r) { return usoRato(r); })); })) : null),
    [i > 0 ? el('button', { type: 'button', class: 'btn ghost', text: '‹ ' + aseName(L[i - 1].a.id), onclick: function () { usoDetalle(L[i - 1].a.id); } }) : null, i >= 0 && i < L.length - 1 ? el('button', { type: 'button', class: 'btn ghost', text: aseName(L[i + 1].a.id) + ' ›', onclick: function () { usoDetalle(L[i + 1].a.id); } }) : null, el('button', { type: 'button', class: 'btn primary', text: 'Cerrar', onclick: function () { closeModal(null); } })].filter(Boolean)).then(function () { if (!d.open) d.classList.remove('wide'); });
}
function renderUso(box) {
  box.replaceChildren();
  if (!usoEsDueno()) { box.append(gHead('Uso de la plataforma', 'Solo lo ve Ramiro.')); return; }
  var dias = window.__usoDias || 30, desde = new Date(Date.now() - 3 * 36e5 - (dias - 1) * 864e5).toISOString().slice(0, 10), hay = Math.min(dias, haceD(USO_DE) + 1), per = hay < dias ? 'Desde el ' + dmy(USO_DE).slice(0, 5) : 'En los últimos ' + dias + ' días';
  var chips = el('div', { class: 'views mini', role: 'group', 'aria-label': 'Período', style: 'margin-top:8px' }, [7, 30, 90].map(function (n) { return el('button', { type: 'button', class: 'vbtn', 'aria-pressed': String(n === dias), text: 'Últimos ' + n + ' días', onclick: function () { window.__usoDias = n; renderUso(box); } }); }));
  box.append(gHead('Uso de la plataforma', 'Privado: solo lo ves vos.'), chips);
  var cuerpo = el('div', { class: 'uso-body' }, el('p', { class: 'sm', text: 'Cargando…' })); box.append(cuerpo);
  if (!window.__usoLeer) { cuerpo.replaceChildren(el('p', { class: 'sm', text: 'No disponible en esta copia.' })); return; }
  window.__usoLeer(desde).then(function (sn) {
    var docs = []; sn.forEach(function (d) { docs.push(d.data()); });
    var act = (G.asesores || []).filter(function (a) { return a.activo !== false && !a.baja; }), L = usoJunta(docs, act), por = {}, usan = L.filter(function (p) { return p.ses; }), vis = {}, totSeg = L.reduce(function (s, p) { return s + p.seg; }, 0); L.forEach(function (p) { por[p.a.id] = p; p.nd = Object.keys(p.dias).length; p.hace = p.ult ? haceD(isoLoc(new Date(p.ult))) : null; });
    USO_V.L = L; USO_V.R = usoRatos(docs, por); USO_V.dias = Math.min(dias, hay); USO_V.vis = [];
    L.forEach(function (p) { Object.keys(p.vistas).forEach(function (k) { vis[k] = (vis[k] || 0) + p.vistas[k]; }); }); var vtop = Object.keys(vis).sort(function (a, b) { return vis[b] - vis[a]; }), maxV = vtop.length ? vis[vtop[0]] : 1, hoy = usan.filter(function (p) { return p.dias[todayStr()]; }).length;
    var kp = el('div', { class: 'kpis' },
      kpi('Asesores que entraron', usan.length + ' de ' + L.length, per + (hoy ? '. Hoy, ' + hoy : '')),
      kpi('Tiempo de uso total', usoFmtMin(totSeg), usan.length ? 'Promedio ' + usoFmtMin(totSeg / usan.length) + ' por asesor que entró' : 'Todavía sin datos'),
      kpi('Sección más usada', vtop[0] || '–', vtop[0] ? usoFmtMin(vis[vtop[0]]) + ' en total' : 'Todavía sin datos'));
    var secs = el('section', { class: 'g-card' }, el('h3', { class: 'g-h3', text: 'Qué secciones usan' }), vtop.length ? el('div', { class: 'uso-bars' }, vtop.map(function (k) { return el('div', { class: 'uso-bar' }, el('span', { text: k }), el('span', { class: 'uso-track' }, el('i', { style: 'width:' + Math.max(3, Math.round(vis[k] / maxV * 100)) + '%' })), el('b', { text: usoFmtMin(vis[k]) })); })) : el('p', { class: 'sm', text: 'Todavía no hay datos en este período.' }));
    var caja = el('section', { class: 'g-card us-x' });
    function pinta() {
      var o = lsGet('juntos-uso-o') || 'rec', N = USO_F.map(function (x) { return L.filter(x[2]).length; }), f = USO_F.filter(function (x, i) { return x[0] === USO_V.f && N[i]; })[0] || USO_F[0], q = function (k) { lsSet('juntos-uso-o', k); pinta(); }, M = L.filter(f[2]).sort(usoOrden(o)); USO_V.vis = M;
      var s = el('select', { class: 'btn', 'aria-label': 'Ordenar por' }, USO_O.map(function (x) { return el('option', { value: x[0], text: x[1] }); })); s.value = o; s.addEventListener('change', function () { q(s.value); });
      var tab = pest([['ase', 'Por asesor'], ['ses', 'Cada vez que entraron']], USO_V.v, function (k) { USO_V.v = k; USO_V.n = 40; pinta(); }), fil = el('div', { class: 'us-f' }, el('div', { class: 'onb-chips', role: 'group', 'aria-label': 'Quiénes' }, USO_F.map(function (x, i) { return !N[i] && i ? null : el('button', { type: 'button', class: 'chip' + (f === x ? ' on' : ''), 'aria-pressed': String(f === x), onclick: function () { USO_V.f = x[0]; pinta(); } }, x[1], el('span', { class: 'n', text: N[i] })); })), USO_V.v === 'ase' ? el('label', { class: 'us-o' }, el('span', { class: 'sm', text: 'Ordenar' }), s) : null);
      if (USO_V.v === 'ses') {
        var ids = {}; M.forEach(function (p) { ids[p.a.id] = 1; }); var R = USO_V.R.filter(function (r) { return ids[r.p.a.id]; }), n = USO_V.n || 40, dd = '', X = []; R.slice(0, n).forEach(function (r) { if (r.f !== dd) { dd = r.f; X.push(el('h4', { text: usoDiaTx(dd) })); } X.push(usoRato(r, true)); });
        caja.replaceChildren(tab, fil, R.length ? el('div', { class: 'us-lista' }, X) : el('p', { class: 'sm', text: 'Todavía no hay datos en este período.' }), R.length > n ? el('button', { type: 'button', class: 'btn ghost', text: 'Ver más (' + (R.length - n) + ')', onclick: function () { USO_V.n = n + 60; pinta(); } }) : document.createTextNode('')); return;
      }
      /* tocar el título de una columna ordena por esa columna; otra vez, al revés */
      var CO = [['Asesor', 'nom'], ['Última vez', 'rec', 'vie'], ['Los días', ''], ['Tiempo', 'mas', 'men'], ['Días', 'dia'], ['Veces', 'vec'], ['Más usa', ''], ['Qué hizo', '']];
      var tbl = el('table', { class: 'g-rank uso-t' }, el('thead', {}, el('tr', {}, CO.map(function (h) { var on = h[1] && (o === h[1] || o === h[2]); return el('th', { 'aria-sort': on ? (/^(vie|men|nom)$/.test(o) ? 'ascending' : 'descending') : null }, h[1] ? el('button', { type: 'button', class: 'us-b' + (on ? ' on' : ''), onclick: function () { q(o === h[1] && h[2] ? h[2] : h[1]); } }, h[0], on ? el('i', { 'aria-hidden': 'true', text: /^(vie|men|nom)$/.test(o) ? '▲' : '▼' }) : null) : h[0]); }))),
        el('tbody', {}, M.map(function (p) {
          var vt = Object.keys(p.vistas).sort(function (a, b) { return p.vistas[b] - p.vistas[a]; }).slice(0, 2).join(', '), ho = usoHecho(p.hechas), abre = function () { usoDetalle(p.a.id); };
          return el('tr', { class: p.ses ? 'us-tr' : 'uso-nunca', onclick: p.ses ? function (e) { if (!e.target.closest('button, a')) abre(); } : null },
            el('th', { scope: 'row', 'data-l': 'Asesor' }, p.ses ? el('button', { type: 'button', class: 'uso-n us-nb', title: 'Ver el detalle', onclick: abre }, aseAv(p.a.id), el('span', { text: aseFull(p.a) })) : el('span', { class: 'uso-n' }, aseAv(p.a.id), el('span', { text: aseFull(p.a) }))),
            el('td', { 'data-l': 'Última vez' }, p.ult ? usoCuando(p.ult) : p.a.acceso || p.a.accesoMail || p.a.mail ? 'No entró en este período' : 'Sin acceso al portal'),
            el('td', { 'data-l': 'Los días' }, p.ses ? usoTira(p, USO_V.dias) : '–'),
            el('td', { 'data-l': 'Tiempo', text: !p.ses ? '–' : p.seg < 60 ? 'Menos de 1 min' : usoFmtMin(p.seg) }),
            el('td', { 'data-l': 'Días', text: p.nd ? p.nd + ' de ' + hay : '–' }),
            el('td', { 'data-l': 'Veces', text: p.ses ? String(p.ses) : '–' }),
            el('td', { 'data-l': 'Más usa', text: vt || '–' }),
            el('td', { 'data-l': 'Qué hizo', title: ho.join(', ') || null, text: ho.slice(0, 2).join(', ') + (ho.length > 2 ? ' y más' : '') || '–' }));
        })));
      caja.replaceChildren(tab, fil, el('div', { class: 'tbl-wrap' }, tbl), usan.length ? el('p', { class: 'sm', text: 'Tocá un asesor para ver cada vez que entró, por dónde pasó y qué hizo.' }) : document.createTextNode('')); try { tCards(tbl); } catch (e) { tbl.classList.add('t-cards'); }
    }
    pinta();
    cuerpo.replaceChildren(kp, caja, secs,
      el('details', { class: 'if-d uso-c' }, el('summary', { text: 'Cómo se cuenta' }), el('ul', {}, ['Un día o una vez cuentan cuando la persona usa la plataforma. Una pestaña que quedó abierta no suma.', 'Veces que entró: si pasa más de media hora sin tocar nada y vuelve, es otra vez.', 'Tiempo: con la plataforma a la vista. Se frena a los 2 minutos sin tocar nada.', 'Qué hizo: cada tasación, guardia o propiedad vale una por día, aunque se guarde sola muchas veces. Se cuenta así desde el 24/12.', 'Cada vez que entró, con las secciones por las que pasó y de qué propiedad fue lo que hizo, se guarda desde el 31/12. De los días anteriores está el total de cada día.', 'De los clientes y de los contactos de su base no se guarda ningún nombre: solo cuántos.', 'Los datos arrancan el 17/12. Hasta el 23/12 se cuenta una sola vez por día, porque antes sumaba de más.'].map(function (t) { return el('li', { text: t }); }))));
  }, function (e) { cuerpo.replaceChildren(el('p', { class: 'err', text: 'No se pudo leer el uso: ' + (e && (e.code || e.message) || e) + '.' })); });
}
