 /* ===================== Uso de la plataforma por los asesores (solo lo ve el dueño) =====================
    uso/{asesor}_{día}, con el día de Argentina. Cuenta a la persona y no a la pestaña: una que quedó abierta toda la noche, o que se recargó sola
    con una versión nueva, no suma nada hasta que alguien la toca.
      veces     ratos de uso: empieza uno nuevo si pasaron más de 30 minutos sin tocar nada, o si cambió el día
      segundos  con la plataforma a la vista; se frena a los 2 minutos sin tocar nada
      vistas    segundos en cada sección
      hechas    lo que guardó: cada tasación, guardia o propiedad vale una vez por día, aunque se haya guardado sola cien veces
      ultima    la última vez que tocó algo
    Los registros sin «v» son de antes del 24/12/2026: tienen «sesiones» (una por cada carga de la página) y «acciones» (una por cada guardado). */
var USO_DUENO = ['zcfQpUFPjeXXCUdWtLufzer5em33', 'a3poPcaHXuW4GlM18eCQeAQ9Us53'], USO_DE = '2026-12-17';
function usoEsDueno() { try { return !!window.__usoUid && USO_DUENO.indexOf(window.__usoUid()) >= 0; } catch (e) { return false; } }
var USO_H = { tasaciones: ['tasación', 'tasaciones'], prelistings: ['prelisting', 'prelistings'], cargas: ['propiedad cargada o cambiada', 'propiedades cargadas o cambiadas'], guardias: ['guardia', 'guardias'], retiros: ['pedido de retiro', 'pedidos de retiro'], resseg: ['reserva actualizada', 'reservas actualizadas'], actividad: ['reunión, visita o búsqueda', 'reuniones, visitas o búsquedas'], consultas: ['consulta atendida', 'consultas atendidas'], llamados: ['llamado atendido', 'llamados atendidos'], dia: ['seguimiento', 'seguimientos'], duenos: ['dueño directo', 'dueños directos'], relaciones: ['contacto de su base', 'contactos de su base'], papeles: ['documento', 'documentos'], legajos: ['carpeta de papeles', 'carpetas de papeles'], destacados: ['pedido de destacado', 'pedidos de destacados'], opiniones: ['testimonio pedido', 'testimonios pedidos'] };
(function () {
  /* --- registro: solo cuando entra un asesor de verdad (no la vista previa) --- */
  var st = null, K = 'juntos-uso', QUIETO = 18e5;
  function hoyAR() { return new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10); }
  function lee() { try { return JSON.parse(localStorage.getItem(K) || 'null') || {}; } catch (e) { return {}; } }
  function anota() { st.g = Date.now(); try { localStorage.setItem(K, JSON.stringify({ a: st.aid, t: st.ult, d: st.dia, h: Object.keys(st.hoy).slice(-400) })); } catch (e) {} }
  function seccion() {
    try { if (gOpen && gOpen.t === 'tas') return 'Tasaciones'; var M = window.ASE_MODE, a = gGet('asesores', M.asesorId), t = (gOpen && gOpen.tab) || 'resumen'; var it = aseSideItems(a).filter(function (x) { return x[0] === t; })[0]; return it ? it[1] : (t === 'resumen' ? 'Inicio' : t); } catch (e) { return 'Otra'; }
  }
  /* alguien tocó algo, abrió la página o volvió a ella */
  function toca() {
    if (!st) return; var n = Date.now(), d = hoyAR();
    if (d !== st.dia) { flush(); st.dia = d; st.hoy = {}; st.ult = 0; }
    if (n - st.ult > QUIETO) st.nueva = true;
    st.ult = n; if (n - st.g > 2e4) anota();
  }
  function flush() {
    var v = st && Object.keys(st.pend), h = st && Object.keys(st.hechas), tot = 0; if (!st || !st.ult || !window.__usoPut || (!st.nueva && !v.length && !h.length)) return;
    var d = { v: 2, asesorId: st.aid, fecha: st.dia, ultima: new Date(st.ult).toISOString(), disp: matchMedia('(max-width: 899px)').matches ? 'celular' : 'compu' };
    if (v.length) { d.vistas = {}; v.forEach(function (k) { tot += st.pend[k]; d.vistas[k] = window.__usoInc(st.pend[k]); }); d.segundos = window.__usoInc(tot); }
    if (h.length) { d.hechas = {}; h.forEach(function (k) { d.hechas[k] = window.__usoInc(st.hechas[k]); }); }
    if (st.nueva) d.veces = window.__usoInc(1);
    st.pend = {}; st.hechas = {}; st.nueva = false; anota();
    window.__usoPut(st.aid + '_' + st.dia, d).catch(function () {});
  }
  /* la página se recargó sola por una versión nueva (5_version.js): eso no es alguien entrando */
  function sola() { try { return Date.now() - +(sessionStorage.getItem('juntos-rec') || '').split('|')[1] < 6e4; } catch (e) { return false; } }
  function arrancar() {
    var M = window.ASE_MODE; if (!M || M.preview || !M.asesorId || !window.__usoPut || (window.__FB_MOCK && !window.__usoTest)) return false;
    var g = lee(), d = hoyAR(), mio = g.a === M.asesorId; st = { aid: M.asesorId, dia: d, ult: mio && g.d === d ? +g.t || 0 : 0, hoy: {}, pend: {}, hechas: {}, nueva: false, g: 0 }; if (mio && g.d === d) (g.h || []).forEach(function (k) { st.hoy[k] = 1; });
    /* «scroll» no: también se dispara cuando la página se acomoda sola */
    ['pointerdown', 'keydown', 'wheel', 'touchstart', 'touchmove'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (e.isTrusted !== false || window.__usoTest) toca(); }, { passive: true, capture: true }); });
    window.__usoAcc = function (path) {
      var p = String(path || '').split('/'), c = p[0], k = c + '/' + (p[p.length - 1] || ''); if (!st || !st.ult || !USO_H[c]) return;
      /* en «Seguimientos» todo va en un mismo documento: ahí vale cada anotación */
      if (c === 'dia') { if (Date.now() - (st.ud || 0) < 15e3) return; st.ud = Date.now(); } else { if (st.hoy[k]) return; st.hoy[k] = 1; }
      st.hechas[c] = (st.hechas[c] || 0) + 1;
    };
    setInterval(function () { if (st.ult && document.visibilityState === 'visible' && Date.now() - st.ult < 12e4) { var k = seccion(); st.pend[k] = (st.pend[k] || 0) + 15; } }, 15e3);
    setInterval(flush, 9e4);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); else toca(); });
    window.addEventListener('pagehide', flush);
    if (document.visibilityState === 'visible' && !sola()) toca(); setTimeout(flush, 3000);
    return true;
  }
  var tries = 0, tm = setInterval(function () { if (arrancar() || ++tries > 120) clearInterval(tm); }, 5000);
})();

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
  var por = {}; act.forEach(function (a) { por[a.id] = { a: a, seg: 0, ses: 0, dias: {}, ult: '', vistas: {}, hechas: {}, antes: {} }; });
  docs.forEach(function (u) {
    var p = por[u.asesorId], seg = +u.segundos || 0, nv = u.v === 2 || u.veces, ac = Object.keys(u.acciones || {}); if (!p) return; if (!(seg > 0 || (nv ? u.veces : ac.length))) return;
    p.seg += seg; p.dias[u.fecha] = 1; p.ses += nv ? Math.max(1, +u.veces || 0) : 1; if (String(u.ultima || '') > p.ult) p.ult = u.ultima;
    Object.keys(u.vistas || {}).forEach(function (k) { p.vistas[k] = (p.vistas[k] || 0) + (+u.vistas[k] || 0); }); Object.keys(u.hechas || {}).forEach(function (k) { p.hechas[k] = (p.hechas[k] || 0) + (+u.hechas[k] || 0); });
  });
  return Object.keys(por).map(function (k) { return por[k]; });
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
    var act = (G.asesores || []).filter(function (a) { return a.activo !== false && !a.baja; }), L = usoJunta(docs, act), usan = L.filter(function (p) { return p.ses; }), vis = {}, totSeg = L.reduce(function (s, p) { return s + p.seg; }, 0);
    L.forEach(function (p) { Object.keys(p.vistas).forEach(function (k) { vis[k] = (vis[k] || 0) + p.vistas[k]; }); }); var vtop = Object.keys(vis).sort(function (a, b) { return vis[b] - vis[a]; }), maxV = vtop.length ? vis[vtop[0]] : 1, hoy = usan.filter(function (p) { return p.dias[todayStr()]; }).length;
    var kp = el('div', { class: 'kpis' },
      kpi('Asesores que entraron', usan.length + ' de ' + L.length, per + (hoy ? '. Hoy, ' + hoy : '')),
      kpi('Tiempo de uso total', usoFmtMin(totSeg), usan.length ? 'Promedio ' + usoFmtMin(totSeg / usan.length) + ' por asesor que entró' : 'Todavía sin datos'),
      kpi('Sección más usada', vtop[0] || '–', vtop[0] ? usoFmtMin(vis[vtop[0]]) + ' en total' : 'Todavía sin datos'));
    var secs = el('section', { class: 'g-card' }, el('h3', { class: 'g-h3', text: 'Qué secciones usan' }), vtop.length ? el('div', { class: 'uso-bars' }, vtop.map(function (k) { return el('div', { class: 'uso-bar' }, el('span', { text: k }), el('span', { class: 'uso-track' }, el('i', { style: 'width:' + Math.max(3, Math.round(vis[k] / maxV * 100)) + '%' })), el('b', { text: usoFmtMin(vis[k]) })); })) : el('p', { class: 'sm', text: 'Todavía no hay datos en este período.' }));
    L.sort(function (x, y) { return (y.seg - x.seg) || (y.ses - x.ses) || (x.ult < y.ult ? 1 : -1); });
    var tbl = el('table', { class: 'g-rank uso-t' }, el('thead', {}, el('tr', {}, ['Asesor', 'Última vez', 'Días que entró', 'Veces que entró', 'Tiempo', 'Más usa', 'Qué hizo'].map(function (h) { return el('th', { text: h }); }))),
      el('tbody', {}, L.map(function (p) {
        var vt = Object.keys(p.vistas).sort(function (a, b) { return p.vistas[b] - p.vistas[a]; }).slice(0, 2).join(', '), nd = Object.keys(p.dias).length, ho = usoHecho(p.hechas);
        return el('tr', { class: p.ses ? '' : 'uso-nunca' },
          el('th', { scope: 'row', 'data-l': 'Asesor' }, el('span', { class: 'uso-n' }, aseAv(p.a.id), el('span', { text: aseFull(p.a) }))),
          el('td', { 'data-l': 'Última vez' }, p.ult ? usoCuando(p.ult) : p.a.acceso || p.a.accesoMail || p.a.mail ? 'No entró en este período' : 'Sin acceso al portal'),
          el('td', { 'data-l': 'Días que entró', text: nd ? nd + ' de ' + hay : '–' }),
          el('td', { 'data-l': 'Veces que entró', text: p.ses ? String(p.ses) : '–' }),
          el('td', { 'data-l': 'Tiempo', text: !p.ses ? '–' : p.seg < 60 ? 'Menos de 1 min' : usoFmtMin(p.seg) }),
          el('td', { 'data-l': 'Más usa', text: vt || '–' }),
          el('td', { 'data-l': 'Qué hizo', title: ho.join(', ') || null, text: ho.slice(0, 3).join(', ') || '–' }));
      })));
    cuerpo.replaceChildren(kp, el('section', { class: 'g-card' }, el('h3', { class: 'g-h3', text: 'Por asesor' }), el('div', { class: 'tbl-wrap' }, tbl)), secs,
      el('details', { class: 'if-d uso-c', open: true }, el('summary', { text: 'Cómo se cuenta' }), el('ul', {}, ['Un día o una vez cuentan cuando la persona usa la plataforma. Una pestaña que quedó abierta no suma.', 'Veces que entró: si pasa más de media hora sin tocar nada y vuelve, es otra vez.', 'Tiempo: con la plataforma a la vista. Se frena a los 2 minutos sin tocar nada.', 'Qué hizo: cada tasación, guardia o propiedad vale una por día, aunque se guarde sola muchas veces. Se cuenta así desde el 24/12.', 'Los datos arrancan el 17/12. Hasta el 23/12 se cuenta una sola vez por día, porque antes sumaba de más.'].map(function (t) { return el('li', { text: t }); }))));
    try { tCards(tbl); } catch (e) { tbl.classList.add('t-cards'); }
  }, function (e) { cuerpo.replaceChildren(el('p', { class: 'err', text: 'No se pudo leer el uso: ' + (e && (e.code || e.message) || e) + '.' })); });
}
