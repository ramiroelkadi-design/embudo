  /* ===================== Avisos al celular y la plataforma como app =====================
     Cada teléfono que los activa queda anotado en «dispositivos». Los manda la tarea automática (apps-script/Avisos.gs) en menos de un minuto. */
  var AV_ASE = [['con', 'Consultas nuevas'], ['lla', 'Llamados y visitas a la oficina'], ['res', 'Tus reservas: aceptadas, caídas, retiros'], ['gua', 'Guardias, el día anterior y reemplazos'], ['vto', 'Autorizaciones por vencer'], ['car', 'Lo que la oficina aprueba u observa'], ['liq', 'Liquidaciones'], ['opi', 'Testimonios de tus clientes'], ['reu', 'Lo que acordaste en una reunión']];
  var AV_OFI = [['apr', 'Propiedades para aprobar'], ['rsv', 'Captaciones que reservó un asesor'], ['baj', 'Captaciones que dio de baja un asesor'], ['ret', 'Pedidos de retiro o de cambio'], ['des', 'Pedidos de destacados'], ['fir', 'Firmas previstas, el día anterior'], ['vto', 'Autorizaciones por vencer'], ['opi', 'Testimonios de clientes']];
  var PU = { reg: null, sub: null, inst: null, no: {}, ir: '' };
  ICONS.share = '<path d="M12 15V3M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>'; ICONS.phonebell = '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>';
  function pushQuien() { if (window.ASE_MODE) return aseLive() ? window.ASE_MODE.asesorId : ''; var p = yoPers(); return p ? 'of:' + p : ''; }
  function esIos() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function esApp() { try { return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; } catch (e) { return false; } }
  function pushEstado() {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) return 'no'; if (esIos() && !esApp()) return 'ios'; if (!('PushManager' in window) || !('Notification' in window)) return 'no';
    if (Notification.permission === 'denied') return 'bloq'; return Notification.permission === 'granted' && lsGet('juntos-disp') && lsGet('juntos-disp-q') === pushQuien() ? 'ok' : 'falta';
  }
  function swReg() { if (!PU.p) PU.p = navigator.serviceWorker.register('sw.js').then(function (r) { PU.reg = r; return navigator.serviceWorker.ready; }).catch(function (e) { PU.p = null; throw e; }); return PU.p; }
  function pushDe() { var u = navigator.userAgent; return (esIos() ? 'iPhone' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : 'Computadora') + (esApp() ? ', app instalada' : ''); }
  async function pushAnota(s) {
    var a = pushQuien(), id = lsGet('juntos-disp') || uid() + Date.now().toString(36), db = tfDb(); if (!a || !db) return;
    await db.collection('dispositivos').doc(id).set({ a: a, s: JSON.stringify(s.toJSON()), ua: pushDe(), no: PU.no, t: new Date().toISOString() }); lsSet('juntos-disp', id); lsSet('juntos-disp-q', a); lsSet('juntos-disp-e', s.endpoint); PU.sub = s; colaPon({ k: 'avd' });
  }
  async function pushLlave() { var d = await tfDb().collection('ajustes').doc('llaves').get(), k = ((d && d.data && d.data()) || {}).push; if (!k) throw new Error('Los avisos todavía no están listos. Probá en 15 minutos.'); return k; }
  async function pushSub(k) {
    var reg = await swReg(), s = await reg.pushManager.getSubscription(); if (s && s.options && s.options.applicationServerKey && b64u(s.options.applicationServerKey) !== k) { await s.unsubscribe(); s = null; }
    return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: deB64u(k) });
  }
  async function pushActiva() {
    if (!pushQuien()) { toast('Entrá con tu usuario para activar los avisos.', { kind: 'error' }); return false; }
    var p = await Notification.requestPermission(); if (p !== 'granted') { toast(p === 'denied' ? 'El navegador bloqueó los avisos. Se habilitan desde el candado, al lado de la dirección.' : 'No se activaron.', { kind: 'error' }); return false; }
    try { await pushAnota(await pushSub(await pushLlave())); PU.reg && PU.reg.showNotification('Listo, ya te llegan los avisos', { body: window.ASE_MODE ? 'Cuando entre una consulta, tocá el aviso para escribirle o llamarla.' : 'Te avisa cuando un asesor manda algo para aprobar.', icon: 'icon-192.png', badge: 'badge-96.png', tag: 'juntos-hola' }); return true; }
    catch (e) { console.error(e); toast(/listos/.test(e.message) ? e.message : 'No se pudieron activar: ' + (e.message || 'probá de nuevo') + '.', { kind: 'error' }); return false; }
  }
  async function pushApaga() {
    var id = lsGet('juntos-disp'), db = tfDb(); try { if (id && db) await db.collection('dispositivos').doc(id).delete(); } catch (e) {} ['juntos-disp', 'juntos-disp-q', 'juntos-disp-e'].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
    try { var s = PU.reg && await PU.reg.pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (e) {} PU.sub = null; colaPon({ k: 'avd' });
  }
  /* al abrir: si el navegador cambió la dirección de los avisos, o entró otra persona en este teléfono, se vuelve a anotar */
  async function pushRevisa() {
    if (PU.rev || !tfDb() || !pushQuien()) return; PU.rev = 1; if (!('serviceWorker' in navigator) || !('Notification' in window) || Notification.permission !== 'granted' || !lsGet('juntos-disp')) return;
    try { var d = await tfDb().collection('dispositivos').doc(lsGet('juntos-disp')).get(), x = (d && d.data && d.data()) || null, s = await pushSub(await pushLlave()); PU.no = (x && x.no) || {}; PU.sub = s; if (!x || x.a !== pushQuien() || s.endpoint !== lsGet('juntos-disp-e')) await pushAnota(s); } catch (e) { console.warn('Avisos', e && e.message); }
  }
  function iosPasos() {
    return el('ol', { class: 'pu-ios' }, el('li', {}, 'Abrí esta página en Safari y tocá ', icon('share', 17), ' Compartir.'), el('li', { text: 'Elegí «Agregar a inicio».' }), el('li', { text: 'Entrá desde el ícono nuevo, y ahí en «Más» → «Avisos en este teléfono».' }));
  }
  function pushModal() {
    var st = pushEstado(), T = window.ASE_MODE ? AV_ASE : AV_OFI, B = [el('button', { type: 'button', class: 'btn ghost', text: 'Cerrar', onclick: function () { closeModal(null); } })], C;
    if (st === 'ok') {
      C = [el('p', { class: 'sm', text: 'Elegí cuáles querés en este teléfono. De 22:30 a 7:30 no suena: lo que entra se junta y llega a la mañana.' })].concat(T.map(function (t) { var i = el('input', { type: 'checkbox', checked: !PU.no[t[0]] || null }); i.addEventListener('change', function () { if (i.checked) delete PU.no[t[0]]; else PU.no[t[0]] = 1; var db = tfDb(); if (db && PU.sub) gW(pushAnota(PU.sub)); }); return el('label', { class: 'check pu-c' }, i, el('span', { text: t[1] })); }));
      C.push(el('p', {}, el('button', { type: 'button', class: 'linkbtn', text: 'Apagarlos en este teléfono', onclick: function () { pushApaga().then(function () { closeModal(null); toast('Listo. En este teléfono ya no suenan.'); pushPinta(); }); } })));
    } else if (st === 'ios') C = [el('p', { text: 'En el iPhone los avisos funcionan con la plataforma agregada a la pantalla de inicio. Se hace una sola vez:' }), iosPasos()];
    else if (st === 'bloq') C = [el('p', { text: 'Este navegador tiene bloqueados los avisos de la plataforma. Tocá el candado al lado de la dirección → Permisos → Notificaciones → Permitir, y volvé a entrar acá.' })];
    else if (st === 'no') C = [el('p', { text: 'Este navegador no recibe avisos. En Android usá Chrome; en iPhone, Safari con la plataforma agregada a la pantalla de inicio.' })];
    else {
      C = [el('p', { text: window.ASE_MODE ? 'Te suena el teléfono cuando entra una consulta, con el nombre y la propiedad. También con tus reservas y guardias.' : 'Te suena cuando un asesor manda algo para aprobar o pide un retiro.' }), esMovil() ? null : el('p', { class: 'sm', text: 'Estás en una computadora: acá también funciona, pero lo mejor es activarlos en el celular.' })];
      B.push(el('button', { type: 'button', class: 'btn primary', onclick: async function (ev) { var b = ev.currentTarget; b.disabled = true; if (await pushActiva()) { closeModal(true); pushPinta(); setTimeout(function () { if (PU.inst) pushInstala(); }, 900); } else b.disabled = false; } }, icon('bell', 16), 'Activarlos'));
    }
    if (PU.inst && !esApp()) C.push(el('p', {}, el('button', { type: 'button', class: 'linkbtn', text: 'Instalar la plataforma como app', onclick: function () { closeModal(null); pushInstala(); } })));
    showModal('Avisos en este ' + (esMovil() ? 'teléfono' : 'equipo'), el('div', { class: 'field pu' }, C), B);
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); PU.inst = e; pushPinta(); });
  window.addEventListener('appinstalled', function () { PU.inst = null; pushPinta(); });
  async function pushInstala() { var e = PU.inst; if (!e) return; PU.inst = null; try { await e.prompt(); } catch (x) {} pushPinta(); }
  function pushPinta() { try { if (window.ASE_MODE) tasAseRefreshSafe(); else if (view === 'hoy' && $('#gp').hidden) gRenderView(); } catch (e) {} }
  /* en Inicio, hasta que los active o diga que ahora no */
  function pushCard() {
    var st = pushEstado(), no = lsGet('juntos-pu-no'); if (st === 'ok' || st === 'no' || st === 'bloq' || !pushQuien() || (no && Date.now() - +no < 14 * 864e5)) return null; var M = window.ASE_MODE, mov = esMovil(), a = M && gGet('asesores', M.asesorId);
    if (!mov) { if (!M) return null; var u = a && a.tel && waLink(a.tel, 'Juntos Gestión en el celular: ' + location.origin + location.pathname); return el('div', { class: 'tk-act pu-card' }, el('span', { class: 'rob-i', 'aria-hidden': 'true' }, icon('bell', 18)), el('div', {}, el('b', { text: 'Que te suene el celular con cada consulta' }), el('span', { class: 'sm', text: 'Entrá a la plataforma desde el teléfono y tocá «Activar».' })), u ? el('a', { class: 'btn', href: u, target: '_blank', rel: 'noopener', text: 'Mandarme el link' }) : null, pushNo()); }
    return el('div', { class: 'tk-act pu-card' }, el('span', { class: 'rob-i', 'aria-hidden': 'true' }, icon('bell', 18)), el('div', {}, el('b', { text: M ? 'Que te suene con cada consulta' : 'Avisos en este teléfono' }), el('span', { class: 'sm', text: M ? 'También con reservas y guardias.' : 'Cuando un asesor manda algo para aprobar o pide un retiro.' })), el('button', { type: 'button', class: 'btn primary', text: st === 'ios' ? 'Cómo se activa' : 'Activar', onclick: function () { if (st === 'ios') pushModal(); else pushActiva().then(function (ok) { if (ok) pushPinta(); }); } }), pushNo());
  }
  function pushNo() { return el('button', { type: 'button', class: 'btn icon ghost', 'aria-label': 'Ahora no', title: 'Ahora no', onclick: function () { lsSet('juntos-pu-no', String(Date.now())); pushPinta(); } }, icon('x', 16)); }
  if (!ICONS.x) ICONS.x = '<path d="M6 6l12 12M18 6 6 18"/>';
  aseResumen = (function (o) { return function () { var r = o.apply(this, arguments); try { var p = window.ASE_MODE && $('#gpBody .g-pane'), c = p && pushCard(); if (c) p.prepend(c); } catch (e) { console.error(e); } return r; }; })(aseResumen);
  renderHoy = (function (o) { return function (box) { var r = o.apply(this, arguments); try { if (!window.ASE_MODE && esMovil()) { var c = pushCard(), h = box.querySelector(':scope > .g-head'); if (c && h) h.after(c); } } catch (e) {} return r; }; })(renderHoy);
  openMenu = (function (o) { return function (anchor, items) { if (anchor && anchor.id === 'more' && !window.ASE_MODE && pushQuien() && pushEstado() !== 'no') { items = items.slice(); var k = items.findIndex(function (x) { return x.sep; }); items.splice(k < 0 ? items.length : k, 0, { label: 'Avisos en este ' + (esMovil() ? 'teléfono' : 'equipo'), fn: pushModal }); } return o.apply(this, [anchor, items].concat(Array.prototype.slice.call(arguments, 2))); }; })(openMenu);

  /* ----- a dónde lleva cada aviso ----- */
  function pushIr(u) {
    if (!u) return; var M = window.ASE_MODE; if (M) { var t = { con: 'con', lla: 'con', ops: 'ops', gua: 'guard', car: 'cap', cap: 'cap', cc: 'cc', tas: 'tas', opi: 'opi' }[u]; if (t) { try { closeModal(null); } catch (e) {} diaIr(t)(); } return; }
    try { closePanels(); } catch (e) {} if (u === 'car' || u === 'dest' || u === 'apr') { gF.capTab = u === 'car' ? 'carga' : u; setView('cap'); } else if (u === 'rsv' || u === 'hist') { gF.capTab = u === 'rsv' ? 'res' : 'hist'; setView('cap'); } else if (u === 'con') { gF.capTab = 'cons'; setView('cap'); } else if (u === 'vto') { gF.capTab = 'act'; gF.capAl = 'vto'; setView('cap'); } else if (G_VIEWS[u] || u === 'hoy') setView(u);
  }
  try { PU.ir = new URLSearchParams(location.search).get('ir') || ''; if (PU.ir) history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
  function pushLlega() { if (!PU.ir) return; var M = window.ASE_MODE; if (M ? !gOpen : !gReady.reservas && !esRecep()) return; var u = PU.ir; PU.ir = ''; setTimeout(function () { pushIr(u); }, 60); }
  gRefresh = (function (o) { return function () { var r = o.apply(this, arguments); try { pushLlega(); pushRevisa(); lunPublica(); if (gReady.reservas) copiaSi(); } catch (e) {} return r; }; })(gRefresh);
  /* llave general para apagar la copia local de la base, si alguna vez trae problemas */
  function copiaSi() { var no = !!((window.ASE_MODE ? ((window.ASE_MODE.portal || {}).conf || {}) : gConf).sinCopia); if (no !== (lsGet('juntos-sin-copia') === '1')) { if (no) lsSet('juntos-sin-copia', '1'); else try { localStorage.removeItem('juntos-sin-copia'); } catch (e) {} } }
  tkRepinta = (function (o) { return function () { var r = o.apply(this, arguments); try { pushLlega(); pushRevisa(); if (window.ASE_MODE && window.ASE_MODE.portal) copiaSi(); } catch (e) {} return r; }; })(tkRepinta);
  /* la copia que abre al instante: se prepara cuando la página ya terminó de cargar */
  if ('serviceWorker' in navigator && window.isSecureContext && (!window.__FB_MOCK || window.__swTest)) {
    navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.k === 'juntos-ir') pushIr(e.data.u); });
    window.addEventListener('load', function () { setTimeout(function () { swReg().catch(function () {}); }, 2500); });
  }

  /* ----- lo que la oficina hace y al asesor le importa: se le avisa si a los pocos segundos sigue así (por si se deshace) ----- */
  function avisaCel(a, q, t, b, u) { if (!a || window.ASE_MODE) return; colaPon({ k: 'push', a: a, q: q, ti: String(t || '').slice(0, 90), tx: String(b || '').slice(0, 180), u: u || '' }); }
  var AV_Q = {}, AV_T = null;
  function avDif(n, id, v) {
    var x = gGet(n, id); if (!x) return; var L = [], d;
    if (n === 'reservas') {
      d = dirCorta(x.propiedad || '') || 'tu reserva'; var A = x.asesorIds || [], f = x.fechaFirma ? dmy(x.fechaFirma).slice(0, 5) : ''; if (v.estado !== x.estado) { if (x.estado === 'aceptada') L = ['Aceptaron tu reserva', d + (f ? '. Firma prevista: ' + f + '.' : '. Falta la fecha de firma.')]; else if (x.estado === 'caida') L = ['Se cayó la reserva', d + (x.motivoBaja ? '. ' + x.motivoBaja : '')]; else if (x.estado === 'rechazada') L = ['No aceptaron la reserva', d]; else if (x.estado === 'cerrada') L = ['Se cerró ' + d, '¡Felicitaciones!']; }
      if (L.length) A.forEach(function (a) { avisaCel(a, 'res', L[0], L[1], 'ops'); }); return;
    }
    if (n === 'cargas' && v.estado !== x.estado && x.ase && v.envT) { d = x.ed ? edTitulo(x) : dirCorta(carDir(x)) || 'tu propiedad'; if (x.estado === 'aprobada') avisaCel(x.ase, 'car', 'Aprobaron ' + d, x.ed ? 'El cambio pasa a Tokko.' : 'Se carga en Tokko.', 'car'); else if (x.estado === 'observada') { var ob = (x.obs || []).slice(-1)[0]; avisaCel(x.ase, 'car', 'Falta algo en ' + d, (ob && ob.x) || 'La oficina te dejó una observación.', 'car'); } return; }
    if (n === 'retiros' && v.estado !== x.estado && x.ase) { d = dirCorta(x.prop || '') || 'tu reserva'; var p2 = x.prop2 || {}; L = { confirmado: ['Confirmado: ' + d, 'Tu pedido está listo para el ' + dmy(x.fecha).slice(0, 5) + (x.hora ? ' desde las ' + x.hora : '') + '.'], reprogramado: ['Otro horario para ' + d, (p2.fecha ? dmy(p2.fecha).slice(0, 5) : '') + (p2.hora ? ' desde las ' + p2.hora : '') + '. Tocá para aceptarlo.'], rechazado: ['No se puede: ' + d, x.resp || 'Mirá la respuesta de la oficina.'] }[x.estado]; if (L) avisaCel(x.ase, 'res', L[0], L[1], 'ops'); return; }
    if (n === 'destacados' && v.estado === 'pendiente' && v.estado !== x.estado && x.ase) { L = x.estado === 'rechazado' ? ['No se pudo destacar ' + x.prop, x.resp || 'Hablalo con la oficina.'] : x.estado === 'cancelado' ? null : x.tipo === 'saca' ? ['Se sacó el destacado de ' + x.prop, desTx(x)] : [(x.tipo === 'sigue' ? 'Sigue destacada ' : 'Ya está destacada ') + x.prop, desTx(x) + (x.hasta ? ', hasta el ' + dmy(x.hasta).slice(0, 5) : '') + '.']; if (L) avisaCel(x.ase, 'car', L[0], L[1], 'cap'); return; }
    if (n === 'cierres' && ((!v.liquidado && x.liquidado) || (!v.liqMail && x.liqMail))) (x.asesores || []).forEach(function (a) { if (a && a.id) avisaCel(a.id, 'liq', 'Está tu liquidación', dirCorta(x.direccion || '') + '. Tocá para ver el detalle.', 'ops'); });
  }
  function avSuelta() { clearTimeout(AV_T); AV_T = null; var Q = AV_Q; AV_Q = {}; Object.keys(Q).forEach(function (k) { try { avDif(Q[k][0], Q[k][1], Q[k][2]); } catch (e) { console.error(e); } }); }
  window.addEventListener('pagehide', avSuelta);
  gUpd = (function (o) { return function (n, id) {
    var mira = !window.ASE_MODE && gDb && /^(reservas|cargas|retiros|cierres|destacados)$/.test(n), v = mira && gGet(n, id); if (v && !AV_Q[n + id]) AV_Q[n + id] = [n, id, JSON.parse(JSON.stringify(v))]; var antes = window.ASE_MODE && aseLive() && n === 'cargas' ? (gGet(n, id) || {}).estado : '', r = o.apply(this, arguments);
    if (v) { clearTimeout(AV_T); AV_T = setTimeout(avSuelta, 12000); } if (window.ASE_MODE && n === 'cargas' && antes && antes !== 'revision' && (gGet(n, id) || {}).estado === 'revision') Promise.resolve(r).then(function () { colaPon({ k: 'apr', id: id }); }); return r;
  }; })(gUpd);
  gSet = (function (o) { return function (n, id, d) { var r = o.apply(this, arguments); if (window.ASE_MODE && aseLive() && d && ((n === 'retiros' && d.estado === 'pendiente') || (n === 'cargas' && d.estado === 'revision'))) Promise.resolve(r).then(function () { colaPon({ k: n === 'cargas' ? 'apr' : 'ret', id: id }); }); return r; }; })(gSet);

  /* con quién conviene juntarse: lo calcula la plataforma y sale en el mail de los lunes */
  function lunPublica() {
    if (window.ASE_MODE || !gDb || !canGestion() || !gReady.captaciones || !gReady.reservas || !G.asesores.length || PU.lun) return; PU.lun = 1;
    setTimeout(function () { var ref = gDb.collection('ajustes').doc('lunes'); ref.get().then(function (d) { var x = (d && d.data && d.data()) || {}; if (x.t && Date.now() - new Date(x.t) < 432e5) return; var L = mirarL().slice(0, 5).map(function (m) { return [aseFull(m.a), m.R.slice(0, 3).join(' · ')]; }); return ref.set({ t: new Date().toISOString(), j: JSON.stringify(L) }); }).catch(function () {}); }, 20000);
  }
