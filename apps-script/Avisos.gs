/* ======================= Avisos al celular, agenda, propietarios y resumen de los lunes =======================
   Avisos: cada teléfono que los activa queda en «dispositivos» con lo que su navegador dio para recibirlos. El texto viaja cifrado (Cripto.gs). */
var AV_DE_ = 450, AV_A_ = 1350;   // de 22:30 a 7:30 no suena: lo que entra se junta y sale a la mañana
function avMin_() { var h = Utilities.formatDate(new Date(), ZONA_AR_, 'H:m').split(':'); return +h[0] * 60 + +h[1]; }
function avHoy_(n) { return Utilities.formatDate(new Date(Date.now() + (n || 0) * 864e5), ZONA_AR_, 'yyyy-MM-dd'); }
function avPr_() { return PropertiesService.getScriptProperties(); }
/* los teléfonos se leen de la base cada 6 horas, o cuando alguien activa o apaga los avisos */
function avDisp_() {
  var c = CacheService.getScriptCache(), j = c.get('avDisp'); if (j) return JSON.parse(j);
  var L = lista_('dispositivos').filter(function (d) { return d.a && d.s; }).map(function (d) { return { i: d.id, a: d.a, s: d.s, no: d.no || {} }; });
  try { c.put('avDisp', JSON.stringify(L), 21600); } catch (e) {} return L;
}
function avGuarda_(L) { var pr = avPr_(); if (!L.length) { pr.deleteProperty('avPend'); return; } L = L.slice(-60); while (JSON.stringify(L).length > 8800) L.shift(); pr.setProperty('avPend', JSON.stringify(L)); }
function avPend_() { try { return JSON.parse(avPr_().getProperty('avPend') || '[]'); } catch (e) { return []; } }
/* L: [{ a: a quién (asesor, u of:persona), q: tipo, ti: título, tx: texto, u: a qué pantalla va }] */
function pushA_(L) {
  L = L.filter(function (x) { return x && x.a && x.ti; }); if (!L.length) return 0; var D = avDisp_(); L = L.filter(function (x) { return D.some(function (d) { return d.a === x.a && !d.no[x.q]; }); }); if (!L.length) return 0;
  var m = avMin_(); if (m < AV_DE_ || m >= AV_A_) { avGuarda_(avPend_().concat(L)); return 0; }
  return pushYa_(L, D);
}
function pushYa_(L, D) {
  var R = [], Q = [], malos = [], falta = []; D = D || avDisp_();
  L.forEach(function (x) { D.forEach(function (d) {
    if (d.a !== x.a || d.no[x.q]) return; var s; try { s = typeof d.s === 'string' ? JSON.parse(d.s) : d.s; if (!/^https:\/\//.test(s.endpoint)) return; R.push(pushPedido_(s, JSON.stringify({ t: x.ti, b: x.tx || '', u: x.u || '', g: x.g || x.q || '' }), { ttl: 43200, tema: x.g || '' })); Q.push([d, x]); } catch (e) { malos.push(d.i); }
  }); });
  var n = 0; for (var i = 0; i < R.length; i += 25) {
    var S; try { S = UF_.fetchAll(R.slice(i, i + 25)); } catch (e) { console.warn('Avisos: ' + e.message); Q.slice(i, i + 25).forEach(function (q) { falta.push(q[1]); }); continue; }
    S.forEach(function (r, k) { var c = r.getResponseCode(), q = Q[i + k]; if (c < 300) n++; else if (c === 404 || c === 410 || c === 403) malos.push(q[0].i); else if (c === 429 || c >= 500) falta.push(q[1]); else console.warn('Aviso rechazado: ' + c + ' ' + r.getContentText().slice(0, 120)); });
  }
  /* el teléfono que ya no los recibe (se desinstaló o cambió) se saca de la lista */
  if (malos.length) { malos.filter(function (x, k, M) { return M.indexOf(x) === k; }).forEach(function (id) { try { pedir_(base_() + 'dispositivos/' + id, { method: 'delete' }); } catch (e) {} }); CacheService.getScriptCache().remove('avDisp'); }
  falta = falta.filter(function (x, k, M) { return M.indexOf(x) === k && (x.n || 0) < 3; }); if (falta.length) { falta.forEach(function (x) { x.n = (x.n || 0) + 1; }); avGuarda_(avPend_().concat(falta)); }
  return n;
}
/* cada minuto: lo que quedó de la noche o no se pudo mandar, y los recordatorios del día */
function avMinuto_() {
  var m = avMin_(); if (m < AV_DE_ || m >= AV_A_) return; var P = avPend_(), pr = avPr_();
  if (P.length) {
    var D = avDisp_(); pr.deleteProperty('avPend'); var N = {}, L = [];   // primero los teléfonos: si no se pudieron leer, lo pendiente queda
    P.forEach(function (x) { if (x.q !== 'con') { L.push(x); return; } (N[x.a] = N[x.a] || []).push(x); });
    Object.keys(N).forEach(function (a) { var G = N[a], k = G.reduce(function (s, x) { return s + (x.k || 1); }, 0); L.push(k === 1 ? G[0] : { a: a, q: 'con', g: 'con', u: 'con', ti: k + ' consultas nuevas', tx: G.map(function (x) { return x.d || ''; }).filter(function (x, i, M) { return x && M.indexOf(x) === i; }).slice(0, 4).join(', ') }); }); pushYa_(L, D);
  }
  /* lo del día sale una sola vez: en el tope de la red espera, que a medias no sirve */
  if (m >= 600 && pr.getProperty('avDia') !== avHoy_() && (ufHace_() >= 45 || m >= 1200)) { pr.setProperty('avDia', avHoy_()); try { desFin_(); } catch (e) { console.warn('Destacados: ' + e.message); } avDiario_(); }
}
/* el día que termina un destacado, un mail a quien los pone: hay que sacarlo en Tokko o seguirlo */
function desFin_() {
  var hoy = avHoy_(), F = buscar_('destacados', [['estado', '=', 'activo']]).filter(function (d) { return d.hasta === hoy; }); if (!F.length) return 0;
  var ped = {}; buscar_('destacados', [['estado', '=', 'pendiente']]).forEach(function (x) { if (x.ref) ped[x.ref] = x.tipo === 'sigue' ? 'Pidió seguir un mes más.' : x.tipo === 'saca' ? 'Pidió sacarlo.' : 'Pidió pasarlo a ' + x.prop + '.'; });
  desMail_(F.length === 1 ? 'Hoy termina el destacado de ' + F[0].prop : 'Hoy terminan ' + F.length + ' destacados', F.map(function (d) { return d.prop + ' · ' + desTx_(d) + ' · ' + (d.aseNom || asesor_(d.ase).nombre || 'sin asesor') + '. ' + (ped[d.id] || 'No pidió seguirlo.') + '\nhttps://www.tokkobroker.com/property/' + d.tid + '/#tab5'; }).join('\n\n')
    + '\n\nSi lo sacás en Tokko, tocá «Ya lo saqué» en Captaciones → Destacados. Si queda, «Sigue un mes»: estira la fecha y carga el costo.\n' + LINK_PLATAFORMA);
  return F.length;
}
function desMail_(asunto, cuerpo) {
  var M = avOfi_('dest').map(function (p) { return mailEq_(AV_EQ_[p.slice(3)] || ''); }).filter(function (m) { return /@/.test(m); });
  MailApp.sendEmail({ to: M.length ? M.join(',') : Session.getEffectiveUser().getEmail(), name: 'Juntos Gestión', subject: asunto, body: cuerpo });
}
/* a las 10: la guardia de mañana. Las firmas, solo a la oficina: la fecha es estimada y cada asesor se agenda la suya */
function avDiario_() {
  if (!avDisp_().length) return; var man = avHoy_(1), L = [], ofi = [];
  buscar_('guardias', [['fecha', '=', man]]).forEach(function (g) { var t = TURNOS[g.turno]; if (g.aseId && t) L.push({ a: g.aseId, q: 'gua', u: 'gua', ti: 'Mañana tenés guardia', tx: 'De ' + t.h + ' en la oficina.' }); });
  buscar_('reservas', [['fechaFirma', '=', man]]).forEach(function (r) {
    if (r.estado === 'aceptada') ofi.push(avDir_(r.propiedad));
  });
  if (ofi.length) avOfi_('papeles').forEach(function (p) { L.push({ a: p, q: 'fir', u: 'res', ti: ofi.length === 1 ? 'Firma prevista para mañana: ' + ofi[0] : 'Mañana hay ' + ofi.length + ' firmas previstas', tx: ofi.length === 1 ? 'Si se corre, cambiá la fecha en la reserva.' : ofi.join(', ') }); });
  /* destacados: 3 días antes al asesor, por si quiere seguir; el día que termina, a quien los pone */
  var fd = [], cg = {}; try { cg = doc_(pedir_(base_() + 'ajustes/gestion')); } catch (e) {} var da = !!cg.desAse; buscar_('destacados', [['estado', '=', 'activo']]).forEach(function (d) { if (da && d.hasta === avHoy_(3) && d.ase) L.push({ a: d.ase, q: 'car', g: 'des' + d.id, u: 'cap', ti: 'En 3 días termina el destacado de ' + avDir_(d.prop), tx: 'Si querés seguir un mes más, pedilo desde Inicio.' }); if (d.hasta === avHoy_()) fd.push(avDir_(d.prop)); });
  if (fd.length) avOfi_('dest').forEach(function (p) { L.push({ a: p, q: 'des', g: 'desfin', u: 'dest', ti: fd.length === 1 ? 'Hoy termina el destacado de ' + fd[0] : 'Hoy terminan ' + fd.length + ' destacados', tx: fd.length === 1 ? '' : fd.join(', ') }); });
  /* autorizaciones: 30, 15 y 5 días antes al asesor, y 5 días antes a la oficina */
  var V = {}, of5 = []; [30, 15, 5].forEach(function (n) { V[avHoy_(n)] = n; });
  /* la fecha sale de la autorización leída o de lo que se cargó a mano; las que se renuevan solas no avisan (autVale, en Autoriz.gs) */
  var Di = {}, P = {}, hab = autHab_(cg), hoyV = avHoy_(); lista_('dia').forEach(function (d) { Di[d.id] = d; });
  buscar_('captaciones', [['estado', '=', 'activa']]).forEach(function (c) { if (!c.ase) return; var d = Di[c.ase] || {}, x = autVale(c.aut, (d.vto || {})[c.tid], (d.aui || {})[c.tid], null, hoyV, hab), n = !x.r && V[x.v]; if (!n) return; var y = P[c.ase] = P[c.ase] || {}; (y[n] = y[n] || []).push(avDir_(c.dir)); if (n === 5) of5.push(avDir_(c.dir)); });
  Object.keys(P).forEach(function (a) { Object.keys(P[a]).forEach(function (n) { var D = P[a][n]; L.push({ a: a, q: 'vto', g: 'vto' + n, u: 'cap', ti: D.length === 1 ? 'En ' + n + ' días vence la autorización de ' + D[0] : 'En ' + n + ' días vencen ' + D.length + ' autorizaciones', tx: (D.length > 1 ? D.join(', ') + '. ' : '') + 'Hablá con el propietario para renovarla.'.replace('renovarla', D.length > 1 ? 'renovarlas' : 'renovarla') }); }); });
  if (of5.length) avOfi_('cart').forEach(function (p) { L.push({ a: p, q: 'vto', g: 'vto5', u: 'vto', ti: of5.length === 1 ? 'En 5 días vence la autorización de ' + of5[0] : 'En 5 días vencen ' + of5.length + ' autorizaciones', tx: of5.length === 1 ? '' : of5.join(', ') }); });
  if (cg.relAse) try { L = L.concat(avBase_(cg)); } catch (e) { console.warn('Base de relaciones: ' + e.message); }
  pushA_(L);
}
/* base de relaciones: los cumpleaños, los días para saludar (la profesión, el de la Madre…) y con quién toca hablar (días hábiles). Lo deja calculado cada asesor en su base: acá se lee solo eso, no los contactos */
function avBase_(conf) {
  var hoy = avHoy_(), w = +Utilities.formatDate(new Date(), ZONA_AR_, 'u'), hab = w <= 5 && !esFeriado_(hoy, conf), act = {}, L = [];
  asesLista_().forEach(function (a) { if (a.activo !== false && !(a.pausa && a.pausa.desde && hoy >= a.pausa.desde && (!a.pausa.hasta || hoy <= a.pausa.hasta))) act[a.id] = 1; });
  lista_('relaciones').forEach(function (d) {
    var x; if (!act[d.id]) return; try { x = JSON.parse(d.av || '{}')[hoy]; } catch (e) {} if (!x) return;
    if (x.c) L.push({ a: d.id, q: 'rel', g: 'relc', u: 'rel', ti: (/, | y /.test(x.c) ? 'Hoy cumplen años ' : 'Hoy cumple años ') + x.c, tx: 'El saludo ya está escrito.' });
    if (x.x && x.x[0]) L.push({ a: d.id, q: 'rel', g: 'relx', u: 'rel', ti: String(x.x[0]).slice(0, 90), tx: String(x.x[1] || '').slice(0, 160) });
    if (hab && x.n && x.t) L.push({ a: d.id, q: 'rel', g: 'rel', u: 'rel', ti: 'Hoy te toca hablar con ' + x.t, tx: 'De tu base de relaciones.' });
  });
  return L;
}
// la dirección como se lee: sin «N°», sin el 0 ni el «S/N» que deja Tokko y sin palabras todas en mayúscula
function avDir_(t) {
  return String(t || '').split(/,| · /)[0].replace(/\s+/g, ' ').replace(/ n(?:ro)?[°º.] ?(?=al \d|\d)/i, ' ').trim().replace(/(?: (?:s\/n|0+))+$/i, '')
    .replace(/[A-ZÁÉÍÓÚÜÑ]{4,}/g, function (w) { return /^[IVXLCDM]+$/.test(w) ? w : w.charAt(0) + w.slice(1).toLowerCase(); }).slice(0, 46) || 'una propiedad';
}
/* quién se ocupa de cada cosa en la oficina: lo mismo que se elige en la plataforma («Quién se ocupa de qué») */
var AV_QUIEN_ = { aprob: ['rami'], papeles: ['rami'], plata: ['rami', 'eri'], liq: ['eri'], cart: ['rami', 'vero'], dest: ['vero'], opi: ['eri'] }, AV_EQ_ = { rami: 'Rami', eri: 'Eri', vero: 'Vero', andrea: 'Andrea', conie: 'Conie' };
function avOfi_(q) { var c = {}; try { c = doc_(pedir_(base_() + 'ajustes/gestion')).hoyQuien || {}; } catch (e) {} return (Array.isArray(c[q]) ? c[q] : AV_QUIEN_[q] || []).map(function (p) { return 'of:' + p; }); }

/* ----- consultas: las nuevas y las de quien vuelve a preguntar ----- */
function avConsultas_(L) {
  if (!L || !L.length || !avDisp_().length) return; var lim = Utilities.formatDate(new Date(Date.now() - 12 * 36e5), ZONA_AR_, "yyyy-MM-dd'T'HH:mm"), N = {};
  L.forEach(function (o) { var x = o.x, f = x.r && x.r.length ? x.r[x.r.length - 1] : x.f; if (o.ase && f >= lim) (N[o.ase] = N[o.ase] || []).push(o); });
  pushA_(Object.keys(N).map(function (a) {
    var G = N[a], o = G[0], x = o.x, d = x.d ? avDir_(x.d) : ''; if (G.length > 1) return { a: a, q: 'con', g: 'con', u: 'con', k: G.length, d: d, ti: G.length + ' consultas nuevas', tx: G.map(function (y) { return y.x.d ? avDir_(y.x.d) : ''; }).filter(function (y, i, M) { return y && M.indexOf(y) === i; }).slice(0, 4).join(', ') };
    var n = /\d{5}|@/.test(x.n || '') ? '' : String(x.n || '').trim(), p = (x.p || [])[0] || '', h = o.e ? consQue({ m: o.e.m, w: o.e.wa, v: o.e.v }, true) : consQue(o.v ? {} : { w: x.w, v: x.v } /* x.m es el mail */, false); return { a: a, q: 'con', g: 'con' + String(o.id || '').slice(-8), u: 'con', d: d, ti: (o.v ? 'Volvió a consultar' : 'Consulta nueva') + (d ? ': ' + d : ''), tx: (n || 'Sin nombre') + (p ? ', por ' + p : '') + '. ' + (h.t ? '«' + (h.t.length > 90 ? h.t.slice(0, 88).trim() + '…' : h.t) + '»' : (h.k === 'nd' ? '' : h.l + (h.k === 'std' ? ', con el texto automático del portal. ' : h.k === 'no' ? '. ' : ', sin dejar una consulta. ')) + 'Tocá para ' + (x.t ? 'escribirle o llamarlo.' : 'responderle.')) };
  }));
}
/* ----- testimonios de clientes: cuando uno contesta el link, se avisa una vez al asesor y a quien se ocupa en la oficina ----- */
function opiNuevas_() {
  var R = buscar_('opiniones', [['estado', '=', 'r']]).slice(0, 20), L = [], P; if (!R.length) return 0; P = avOfi_('opi');
  R.forEach(function (o) {
    pedir_(base_() + 'opiniones/' + o.id + '?updateMask.fieldPaths=estado&currentDocument.exists=true', { method: 'patch', payload: JSON.stringify({ fields: { estado: { stringValue: 'v' } } }) });
    var r = o.r || {}, e = +r.e || 0, n = String(r.nm || o.nm || o.n || 'Un cliente').slice(0, 40), baja = e && e < 4, x = String(r.x || '').replace(/\s+/g, ' ').trim(), tx = x ? '«' + (x.length > 110 ? x.slice(0, 108).trim() + '…' : x) + '»' : e + ' de 5 estrellas.', a = o.ase ? asesor_(o.ase).nombre || '' : '', g = 'opi' + String(o.id).slice(-8);
    if (o.ase) L.push({ a: o.ase, q: 'opi', g: g, u: 'opi', ti: n + (baja ? ' no quedó conforme' : ' te dejó un testimonio'), tx: baja ? 'Leé lo que escribió y llamalo hoy.' : tx });
    P.forEach(function (p) { L.push({ a: p, q: 'opi', g: g, u: 'opi', ti: n + (baja ? ' no quedó conforme' + (a ? ' con ' + a : '') : ' dejó un testimonio' + (a ? ' sobre ' + a : '')), tx: tx }); });
  });
  return pushA_(L);
}
/* ----- lo que queda anotado desde la plataforma ----- */
function pushCola_(x) { pushA_([{ a: String(x.a || ''), q: String(x.q || ''), u: String(x.u || ''), g: x.g ? String(x.g) : '', ti: String(x.ti || '').slice(0, 90), tx: String(x.tx || '').slice(0, 180) }]); }
/* destacados en los portales: «el súper destacado en Zonaprop» */
var DES_N_ = { 'z super': 'súper destacado en Zonaprop', 'z dest': 'destacado en Zonaprop', 'm oro': 'aviso Oro en Mercado Libre', 'm pre': 'aviso Oro Premium en Mercado Libre', 'a super': 'súper destacado en Argenprop', 'a dest': 'destacado en Argenprop' };
function desTx_(d) { return DES_N_[d.p + ' ' + d.n] || 'destacado en los portales'; }
function desQue_(d) { var t = desTx_(d); return d.tipo === 'sigue' ? 'seguir un mes más con el ' + t + ' de ' + d.prop : d.tipo === 'saca' ? 'sacar el ' + t + ' de ' + d.prop : d.tipo === 'pasa' ? 'pasar el ' + t + ' de ' + (d.deProp || 'otra propiedad') + ' a ' + d.prop : 'poner ' + d.prop + ' como ' + t; }
/* un asesor mandó algo a la oficina: el texto se arma acá, con lo que está guardado */
function avPedido_(x) {
  var id = String(x.id || ''); if (!/^[\w-]{1,60}$/.test(id)) return;
  if (x.k === 'rsv') { var q = doc_(pedir_(base_() + 'cargas/' + id)); q.id = id; rsvAvisa_(q); return; }
  if (x.k === 'apr') {
    var c = doc_(pedir_(base_() + 'cargas/' + id)); if (c.estado !== 'revision') return; var d = (c.ed ? (c.b || {}).dir : c.dir) || c.dir || {}, n = asesor_(c.ase).nombre || 'Un asesor';
    pushA_(avOfi_('aprob').map(function (p) { return { a: p, q: 'apr', g: 'apr' + id, u: 'apr', ti: 'Para aprobar: ' + ([d.calle, d.nro].filter(Boolean).join(' ') || 'una propiedad'), tx: n + ((c.obs || []).length ? ' corrigió lo que le pediste.' : c.ppu ? ' la cargó en Tokko y pide publicarla.' : /^(Publicarla|Volver a publicar)/.test(c.res || '') ? ' pide publicarla.' : c.ed ? ' pide un cambio: ' + String(c.res || '').slice(0, 90) : ' cargó una propiedad nueva.') }; }));
  } else if (x.k === 'ret') {
    var r = doc_(pedir_(base_() + 'retiros/' + id)); if (r.estado !== 'pendiente') return; var f = r.fecha ? String(r.fecha).split('-').reverse().slice(0, 2).join('/') : '';
    pushA_(avOfi_('plata').map(function (p) { return { a: p, q: 'ret', g: 'ret' + id, u: 'res', ti: (r.tipo === 'cambio' ? 'Pedido de cambio: ' : 'Pedido de retiro: ') + avDir_(r.prop), tx: (r.aseNom || 'Un asesor') + (f ? ', para el ' + f : '') + (r.hora ? ' desde las ' + r.hora : '') + (r.monto ? ' · ' + r.monto : '') }; }));
  } else if (x.k === 'des') {
    var z = doc_(pedir_(base_() + 'destacados/' + id)); if (z.estado !== 'pendiente') return; var quien = z.aseNom || asesor_(z.ase).nombre || 'La oficina', P = avOfi_('dest'), que = desQue_(z), url = 'https://www.tokkobroker.com/property/';
    pushA_(P.map(function (p) { return { a: p, q: 'des', g: 'des' + id, u: 'dest', ti: 'Pedido de destacado: ' + avDir_(z.prop), tx: quien + ' pide ' + que + '.' }; }));
    /* además va un mail: es algo para hacer en Tokko */
    desMail_('Pedido de destacado: ' + z.prop + ' · ' + quien, quien + ' pide ' + que + '.' + (z.nota ? '\n\nComentario: ' + z.nota : '') + '\n\nSe hace en Tokko, en la ficha de la propiedad, pestaña «Difusión»:\n' + (z.tipo === 'pasa' && z.deTid ? z.deProp + ': ' + url + z.deTid + '/#tab5\n' + z.prop + ': ' : '') + url + z.tid + '/#tab5\n\nCuando esté, tocá «Hecho» en Juntos Gestión → Captaciones → Destacados: queda la fecha de fin y el costo va a la cuenta corriente.\n' + LINK_PLATAFORMA);
  }
}

/* un asesor reservó o dio de baja una captación: aviso al celular y mail a quien se ocupa. Una sola vez por cambio: se llama al guardarlo y, por las
   dudas, cuando Tokko ya lo tomó */
function rsvAvisa_(c, J) {
  if (!c || !c.id || !c.sinOk || c.avR || (c.estado !== 'aprobada' && c.estado !== 'tokko') || (c.rsv && c.rsv.de)) return; J = J || rbComun_('', {}); var m = J.edMov(c); if (!m || (m.k !== 'res' && m.k !== 'baja')) return;
  var l = LockService.getScriptLock(); if (!l.tryLock(8000)) return;
  try { if (doc_(pedir_(base_() + 'cargas/' + c.id)).avR) return; pedir_(base_() + 'cargas/' + c.id + '?updateMask.fieldPaths=avR', { method: 'patch', payload: JSON.stringify({ fields: { avR: enc_(new Date().toISOString()) } }) }); } finally { l.releaseLock(); }
  c.avR = 1; var res = m.k === 'res', n = asesor_(c.ase).nombre || 'Un asesor', d = J.edTitulo(c), v = c.rsv || {}, L = [], P = res ? avOfi_('papeles').concat(avOfi_('plata')) : avOfi_('cart'), yo = {}; P = P.filter(function (p) { return yo[p] ? false : (yo[p] = 1); });
  if (res) { if (+v.p) L.push('Precio de la reserva: ' + (v.m || 'U$S') + ' ' + String(Math.round(+v.p)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')); if (v.c) L.push('Quién trajo a la otra parte: ' + ({ yo: 'el mismo asesor', ofi: 'otro asesor de la oficina', otra: 'otra inmobiliaria' }[v.c] || v.c)); if (m.x) L.push('Comentario: ' + m.x); } else L.push('Motivo: ' + J.edComent(c));
  pushA_(P.map(function (p) { return { a: p, q: res ? 'rsv' : 'baj', g: 'rsv' + c.id, u: res ? 'rsv' : 'hist', ti: (res ? 'Reservada: ' : 'Baja: ') + avDir_(d), tx: n + (res ? ' la marcó como reservada. Falta cargar los datos.' : ' la dio de baja. ' + J.edComent(c)) }; }));
  var M = P.map(function (p) { return mailEq_(AV_EQ_[p.slice(3)] || ''); }).filter(function (x, i, T) { return /@/.test(x) && T.indexOf(x) === i; });
  MailApp.sendEmail({ to: M.length ? M.join(',') : Session.getEffectiveUser().getEmail(), name: 'Juntos Gestión', subject: (res ? 'Reservada: ' : 'Baja: ') + d + ' · ' + n, body: n + (res ? ' marcó como reservada ' : ' dio de baja ') + d + '.\n\n' + L.join('\n') + (L.length ? '\n\n' : '') + 'La plataforma la saca de los portales sola.' + (res ? ' Falta cargar los datos: Captaciones → Reservadas → «Cargar los datos».' : ' Queda en Captaciones → Historial.') + '\n' + LINK_PLATAFORMA });
}

/* ======================= Propietarios: a quién mandarle el informe =======================
   El nombre y el teléfono del dueño ya están en Tokko. Se le deja a cada asesor el de sus propiedades, en un documento que lee solo él. */
function propis_(P, A) {
  if (!P || P.length < 20) return; var N = {}, pr = avPr_();
  P.forEach(function (p) {
    var s = +p.status, a = tkAse_(p.producer, A), o = ((p.internal_data || {}).property_owners || [])[0]; if (!a || !o || (s !== 1 && s !== 2 && s !== 3)) return;
    var t = String(o.cellphone || o.phone || o.other_phone || '').trim(), n = String(o.name || '').trim(), m = String(o.email || '').trim(); if (n || t) (N[a] = N[a] || {})[p.id] = { n: n.slice(0, 60), t: t.slice(0, 30), m: m.slice(0, 80) };
  });
  var V = {}; try { V = JSON.parse(pr.getProperty('propisV') || '{}'); } catch (e) {}
  Object.keys(N).forEach(function (a) { var j = JSON.stringify(N[a]), h = huella_(j).slice(0, 8); if (V[a] === h) return; pedir_(base_() + 'propis/' + a, { method: 'patch', payload: JSON.stringify({ fields: { ase: enc_(a), j: enc_(j), t: enc_(new Date().toISOString()) } }) }); V[a] = h; });
  Object.keys(V).forEach(function (a) { if (!N[a]) { try { pedir_(base_() + 'propis/' + a, { method: 'delete' }); } catch (e) {} delete V[a]; } }); pr.setProperty('propisV', JSON.stringify(V));
}

/* ======================= Agenda: visitas, reuniones con propietarios, entrevistas y encuentros en el calendario de cada uno =======================
   Van a un calendario aparte, con cada persona como invitada: le aparecen en el suyo. Si cambia la fecha en la plataforma, se corrigen solas.
   Las firmas no van: la fecha de la reserva es estimada y cada asesor se agenda la suya. */
var CAL_AGENDA = 'Agenda · Juntos Gestión', AG_COL_ = { vis: 'actividad', reu: 'prelistings', ent: 'candidatos' };
function calAg_() { return CalendarApp.getCalendarsByName(CAL_AGENDA)[0] || CalendarApp.createCalendar(CAL_AGENDA, { summary: 'Visitas, entrevistas y encuentros (los crea Juntos Gestión)', selected: true }); }
function mailDe_(aid) { var a = asesor_(aid); return a.activo === false ? '' : String(a.mail || a.email || '').trim().toLowerCase(); }
var _eq = null; function mailEq_(n) { if (!_eq) { _eq = {}; try { lista_('equipo').forEach(function (e) { _eq[e.id] = String(e.email || '').trim().toLowerCase(); }); } catch (x) {} } return _eq[n] || ''; }
/* qué tiene que haber en la agenda por cada registro: { clave: evento } */
function agQuiero_(k, x) {
  var hoy = avHoy_(), O = {};
  if (k === 'vis' && x.tipo === 'visita' && x.fecha >= hoy && x.hora && x.res !== 'susp') { var m = mailDe_(x.ase); if (m) O['vis:' + x.id] = { t: 'Visita: ' + (x.prop || 'propiedad') + (x.quien ? ' · ' + x.quien : ''), f: x.fecha, h: x.hora, d: 45, l: x.dir || x.prop || '', g: [m], x: [x.quien, x.tel, x.mail].filter(Boolean).join(' · ') + (x.nota ? '\n' + x.nota : '') }; }
  /* la reunión con un propietario, agendada en Oportunidades. El mismo día queda aunque ya se haya contado cómo fue */
  if (k === 'reu' && x.reuH && x.fecha >= hoy && x.resultado !== 'baja' && (x.etapa === 'agendado' || x.fecha === hoy)) { var mr = mailDe_(x.ase); if (mr) O['reu:' + x.id] = { t: 'Reunión con ' + (x.propietario || 'el propietario') + (x.dir ? ': ' + x.dir : ''), f: x.fecha, h: x.reuH, d: 60, l: [x.dir, x.loc].filter(Boolean).join(', '), g: [mr], x: [x.propietario, x.tel].filter(Boolean).join(' · ') + (x.obs ? '\n' + String(x.obs).slice(0, 400) : '') }; }
  if (k === 'ent' && !/^(se-suma|descartado|no-)/.test(x.estado || '')) (Array.isArray(x.entrevistas) ? x.entrevistas : []).forEach(function (e, i) { var f = String((e && e.fecha) || ''); if (f.slice(0, 10) < hoy || !/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(f)) return; var g = (e.asistentes || []).map(mailEq_).filter(Boolean); if (g.length) O['ent:' + x.id + ':' + i] = { t: 'Entrevista: ' + (x.nombre || 'candidato'), f: f.slice(0, 10), h: f.slice(11, 16), d: 60, l: e.lugar || '', g: g, x: [x.inmobiliaria, x.telefono].filter(Boolean).join(' · ') }; });
  return O;
}
function agEncuentros_() {
  var O = {}, hoy = avHoy_(), ind; try { ind = doc_(pedir_(base_() + 'planes/induccion')); } catch (e) { return null; } var G = (ind.grupos || []).filter(function (g) { return !g.sinCal && (g.fechas || []).length === 12 && g.fechas[11] >= hoy; }); if (!G.length) return O;   // sinCal: ya los agendaron a mano, quedan solo en la plataforma
  var C = buscar_('candidatos', [['estado', '=', 'se-suma']]), dom = 'Oficina de Olivos'; try { dom = doc_(pedir_(base_() + 'ajustes/gestion')).domicilio || dom; } catch (e) {}
  G.forEach(function (g) {
    var M = C.filter(function (c) { return c.obGrupo === g.id && c.obTipo !== 'exp' && c.obRes !== 'abandono' && c.obRes !== 'off'; }).map(function (c) { var a = asesLista_().filter(function (y) { return y.activo !== false && normTxt_(y.nombre) === normTxt_(c.nombre); })[0]; return String((a && (a.mail || a.email)) || c.email || '').trim().toLowerCase(); }).filter(function (m) { return /@/.test(m); }); if (!M.length) return;
    g.fechas.forEach(function (f, i) { if (f < hoy) return; var ini = String(g.desde || '15:00'), fin = String(g.hasta || '18:00'), d = (+fin.slice(0, 2) - +ini.slice(0, 2)) * 60 + (+fin.slice(3, 5) - +ini.slice(3, 5)); O['enc:' + g.id + ':' + (i + 1)] = { t: 'Inducción ' + (i + 1) + ': ' + (ENC_T[i] || ''), f: f, h: ini, d: d > 0 ? d : 180, l: dom, g: M, x: 'Qué ver antes y qué traer: Juntos Gestión → Mi onboarding.' }; });
  });
  return O;
}
/* ----- la invitación a quien visita -----
   Sale solo si el asesor la dejó marcada al agendar. Va a nombre del asesor y lo que contesta el cliente le llega al asesor: la oficina no le escribe.
   Lleva adjunto el evento (visita.ics), que Gmail, Outlook y el iPhone reconocen como invitación. Si la visita cambia o se cancela, se le avisa.
   En tkdatos/agenda queda { 'cli:<visita>': { h: huella, f: fecha, s: número de cambio, q: lo que se le mandó } } */
function visCliente_(x) {
  if (!x || x.tipo !== 'visita' || x.res === 'susp') return null; if (x.res && x.res !== 'pend') return 'igual';   // ya la hizo: no hay nada que avisar
  if (!x.inv || !x.hora || !x.fecha) return 'calla';   // le sacó la marca: la visita sigue en pie, no se le avisa nada
  var m = String(x.mail || '').trim().toLowerCase(), am = mailDe_(x.ase), a = asesor_(x.ase), web = function (u) { return /^https:\/\/[^\s"<>]+$/.test(u || '') ? u : ''; }; if (!am || !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[a-z]{2,}$/.test(m)) return 'calla';
  return { m: m, n: String(x.quien || '').slice(0, 80), f: x.fecha, h: x.hora, p: String(x.prop || 'la propiedad').slice(0, 140), l: String(x.dir || x.prop || '').slice(0, 200), am: am, an: String(x.yo || a.nombre || 'Tu asesor').slice(0, 80), at: String(x.yoT || '').slice(0, 40), u: web(x.url), i: web(x.foto) };
}
function visInvita_(A, id, q) {
  var c = 'cli:' + id, v = A[c], h = q && q.m ? huella_([q.m, q.f, q.h, q.p, q.l, q.am].join('|')).slice(0, 10) : ''; if (q === 'igual' || (!q && !v) || (v && v.h === h)) return 0; if (q === 'calla') { if (v) delete A[c]; return 0; }
  if (!v && fechaHora_(q.f, q.h) < new Date()) return 0; if (MailApp.getRemainingDailyQuota() < 5) throw new Error('no quedan mails por hoy');
  if (v && (!q || v.q.m !== q.m)) { if (fechaHora_(v.f, v.q.h) > new Date()) visMail_('CANCEL', id, v.q, v.s + 1); delete A[c]; v = null; if (!q) return 1; }
  visMail_('REQUEST', id, q, v ? v.s + 1 : 0, !!v); A[c] = { h: h, f: q.f, s: v ? v.s + 1 : 0, q: { m: q.m, n: q.n, f: q.f, h: q.h, p: q.p, l: q.l, am: q.am, an: q.an, at: q.at } };
  try { marcar_(id, { invT: new Date().toISOString() }, 'actividad'); } catch (e) { console.warn('Visita: ' + e.message); } return 1;
}
function visMail_(met, id, q, s, otra) {
  var ini = fechaHora_(q.f, q.h), fin = new Date(ini.getTime() + 45 * 6e4), dia = dia_(q.f), no = met === 'CANCEL', n = String(q.n || '').trim().split(/\s+/)[0], z = function (d) { return d.toISOString().replace(/[-:]|\.\d+/g, ''); }, tel = String(q.at || '').replace(/\D/g, '');
  var E = encodeURIComponent, mapa = 'https://www.google.com/maps/search/?api=1&query=' + E(q.l), gcal = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + E('Visita a ' + q.p) + '&dates=' + z(ini) + '/' + z(fin) + '&location=' + E(q.l) + '&details=' + E('Con ' + q.an + ', de Coldwell Banker Juntos' + (q.at ? '. ' + q.at : '')), wa = tel.length >= 8 ? 'https://wa.me/' + (/^54/.test(tel) ? tel : '549' + tel.replace(/^0/, '')) : '';
  var asunto = (no ? 'Se canceló la visita a ' + q.p + ' del ' : otra ? 'Cambió la visita a ' + q.p + ': ' : 'Visita a ' + q.p + ': ') + dia + (no ? '' : ', ' + q.h + ' h'), hola = 'Hola' + (n ? ' ' + n : '') + '.';
  var intro = no ? 'La visita del ' + dia + ' a las ' + q.h + ' a ' + q.p + ' se canceló. Si querés que coordinemos otra, respondé este mail.' : otra ? 'Hubo un cambio en la visita. Quedó así:' : 'Quedamos para ver esta propiedad. Te paso los datos, y adjunta va la invitación para tu calendario.';
  var B = function (u, t, lleno) { return '<a href="' + esc_(u) + '" style="display:inline-block;margin:0 8px 8px 0;padding:11px 16px;border-radius:8px;font-weight:bold;font-size:14px;text-decoration:none;' + (lleno ? 'background:#012169;color:#ffffff' : 'border:1px solid #c5cede;color:#012169') + '">' + esc_(t) + '</a>'; }, P = '<p style="margin:0 0 16px">';
  var firma = esc_(q.an) + '<br>Coldwell Banker Juntos' + (q.at ? '<br>' + (wa ? '<a href="' + esc_(wa) + '" style="color:#012169">' + esc_(q.at) + '</a>' : esc_(q.at)) : '');
  var html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#1b2440;max-width:560px">' + P + esc_(hola) + '</p>' + P + esc_(intro) + '</p>' + (no ? '' :
    '<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;border:1px solid #d9dfeb;border-radius:10px;margin:0 0 18px"><tr>' + (q.i ? '<td style="width:150px;padding:14px 0 14px 14px;vertical-align:top"><img src="' + esc_(q.i) + '" width="140" alt="" style="display:block;width:140px;border-radius:6px"></td>' : '') +
    '<td style="padding:14px;vertical-align:top"><b style="font-size:18px;color:#012169">' + esc_(dia.charAt(0).toUpperCase() + dia.slice(1)) + ', ' + q.h + ' h</b><br>' + esc_(q.p) + (q.l && q.l.indexOf(q.p) < 0 ? '<br><span style="color:#56607a;font-size:14px">' + esc_(q.l) + '</span>' : '') + '</td></tr></table><div>' + B(gcal, 'Sumarla a Google Calendar', 1) + B(mapa, 'Cómo llegar') + (q.u ? B(q.u, 'Ver el aviso') : '') + '</div>' +
    P.replace('0 0 16px', '8px 0 16px') + 'Si usás Outlook o el calendario del iPhone, abrí el archivo adjunto «visita.ics». Si te surge algo, avisame.</p>') + P + firma + '</p><p style="margin:22px 0 0;padding-top:12px;border-top:1px solid #e3e7ef;font-size:12.5px;color:#6b7489">Este mail sale de la agenda de Coldwell Banker Juntos. Si lo respondés, le llega a ' + esc_(q.an) + '.</p></div>';
  var txt = [hola, '', intro, no ? '' : '\n' + dia.charAt(0).toUpperCase() + dia.slice(1) + ', ' + q.h + ' h\n' + q.p + '\n' + q.l + '\nCómo llegar: ' + mapa + '\nSumarla a Google Calendar: ' + gcal + (q.u ? '\nEl aviso: ' + q.u : '') + '\n', q.an, 'Coldwell Banker Juntos', q.at].filter(function (t, i) { return t || i === 1; }).join('\n');
  var o = { to: q.m, name: q.an + ' (Coldwell Banker Juntos)', replyTo: q.am, subject: asunto, body: txt, htmlBody: html }, ics = visIcs_(met, id, q, s, ini, fin);
  /* con el método en el tipo, Gmail y Outlook muestran «Sí / No / Quizás»; si Google no lo aceptara así, va igual como adjunto común */
  try { o.attachments = [Utilities.newBlob(ics, 'text/calendar; charset=UTF-8; method=' + met, 'visita.ics')]; MailApp.sendEmail(o); }
  catch (e) { if (/quota|too many|limit|demasiad/i.test(e.message)) throw e; console.warn('Visita, adjunto común: ' + e.message); o.attachments = [Utilities.newBlob(ics, 'text/calendar', 'visita.ics')]; MailApp.sendEmail(o); }
}
function visIcs_(met, id, q, s, ini, fin) {
  var z = function (d) { return d.toISOString().replace(/[-:]|\.\d+/g, ''); }, tx = function (t) { return String(t || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1'); }, cn = function (t) { return '"' + String(t || '').replace(/[\x00-\x1f"]/g, ' ').trim() + '"'; }, no = met === 'CANCEL';
  /* cada renglón, de 75 bytes como mucho: así lo pide el formato */
  var dobla = function (l) { var o = '', n = 0; Array.from(l).forEach(function (c) { var u = c.codePointAt(0), b = u < 128 ? 1 : u < 2048 ? 2 : u < 65536 ? 3 : 4; if (n + b > 74) { o += '\r\n '; n = 1; } o += c; n += b; }); return o; };
  return ['BEGIN:VCALENDAR', 'PRODID:-//Coldwell Banker Juntos//Visitas//ES', 'VERSION:2.0', 'CALSCALE:GREGORIAN', 'METHOD:' + met, 'BEGIN:VEVENT', 'UID:visita-' + id + '@cbjuntos.web.app', 'SEQUENCE:' + s, 'DTSTAMP:' + z(new Date()), 'DTSTART:' + z(ini), 'DTEND:' + z(fin), 'SUMMARY:' + tx('Visita a ' + q.p), 'LOCATION:' + tx(q.l),
    'DESCRIPTION:' + tx('Con ' + q.an + ', de Coldwell Banker Juntos.' + (q.at ? '\nCelular: ' + q.at : '')), 'ORGANIZER;CN=' + cn(q.an) + ':mailto:' + q.am, 'ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE;CN=' + cn(q.n || q.m) + ':mailto:' + q.m, 'STATUS:' + (no ? 'CANCELLED' : 'CONFIRMED'), 'TRANSP:OPAQUE']
    .concat(no ? [] : ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Visita', 'TRIGGER:-PT2H', 'END:VALARM'], ['END:VEVENT', 'END:VCALENDAR']).map(dobla).join('\r\n') + '\r\n';
}
/* la que se acaba de agendar, cambiar o borrar: en el minuto, sin esperar la pasada de cada 15 */
function agVisita_(id) {
  if (!/^[\w-]{4,60}$/.test(id || '')) return; var lock = LockService.getScriptLock(); if (!lock.tryLock(5000)) { pedir_(base_() + 'cola/vis' + id, { method: 'patch', payload: JSON.stringify({ fields: { k: enc_('vis'), id: enc_(id), t: enc_(new Date().toISOString()) } }) }); return; }
  try {
    var x = null; try { x = doc_(pedir_(base_() + 'actividad/' + id)); x.id = id; } catch (e) { if (!/NOT_FOUND|not found/i.test(e.message)) throw e; }
    if (doc_(pedir_(base_() + 'ajustes/gestion')).calNo) return; var A = agLee_(), antes = JSON.stringify(A), Q = x ? agQuiero_('vis', x) : {}, saca = {}; if (A['vis:' + id] && !Q['vis:' + id]) saca['vis:' + id] = 1;
    var r = agAplica_(A, Q, saca); try { r.n += visInvita_(A, id, visCliente_(x)); } catch (e) { console.warn('Invitación: ' + e.message); } agGuarda_(A, antes); if (r.n) console.log('Visita en la agenda');
  } finally { lock.releaseLock(); }
}
function agLee_() { try { return JSON.parse(doc_(pedir_(base_() + 'tkdatos/agenda')).j || '{}'); } catch (e) { if (!/NOT_FOUND|not found/i.test(e.message)) throw e; return {}; } }
function agGuarda_(A, antes) { if (JSON.stringify(A) !== antes) pedir_(base_() + 'tkdatos/agenda', { method: 'patch', payload: JSON.stringify({ fields: { j: { stringValue: JSON.stringify(A) }, t: { stringValue: new Date().toISOString() } } }) }); }
/* pone y saca del calendario; devuelve cuántos cambios hizo y si le quedó algo para la próxima */
function agAplica_(A, Q, saca) {
  var cal = null, n = 0, t0 = Date.now(), corto = false; function C() { return cal || (cal = calAg_()); }
  /* firmas que se llegaron a agendar: se sacan de este calendario sin mandarle otro mail a nadie */
  Object.keys(A).filter(function (c) { return /^fir:/.test(c); }).forEach(function (c) { try { var e = agEv_(C(), A[c].e); if (e) Calendar.Events.remove(C().getId(), e.id, { sendUpdates: 'none' }); n++; } catch (x) { console.warn('Agenda: ' + x.message); } delete A[c]; });
  Object.keys(saca).forEach(function (c) { try { agSaca_(C(), A[c].e); n++; } catch (e) { console.warn('Agenda: ' + e.message); } delete A[c]; });
  Object.keys(Q).forEach(function (c) {
    var q = Q[c], h = huella_(JSON.stringify(q)).slice(0, 10), v = A[c]; if (v && v.h === h) return; if (Date.now() - t0 > 120000) { corto = true; return; }
    try {
      var ini = fechaHora_(q.f, q.h), fin = new Date(ini.getTime() + q.d * 6e4), id = v && v.e; q.x = (q.x ? q.x + '\n\n' : '') + LINK_PLATAFORMA;
      if (!id || !agCambia_(C(), id, q, ini, fin)) id = C().createEvent(q.t, ini, fin, { guests: q.g.join(','), sendInvites: true, location: q.l, description: q.x }).getId();
      A[c] = { e: id, h: h, f: q.f }; n++;
    } catch (e) { corto = true; console.warn('Agenda ' + q.t + ': ' + e.message); }
  });
  return { n: n, corto: corto };
}
/* Los invitados usan Outlook: un cambio o una baja les llega solo si se manda el aviso, y eso lo hace el servicio avanzado (CalendarApp no lo manda) */
function agEv_(cal, id) { var e; try { e = Calendar.Events.get(cal.getId(), String(id).replace(/@google\.com$/, '')); } catch (x) { if (/not ?found|404/i.test(x.message)) return null; throw x; } return !e || e.status === 'cancelled' ? null : e; }
function agSaca_(cal, id) { try { var e = agEv_(cal, id); if (e) Calendar.Events.remove(cal.getId(), e.id, { sendUpdates: 'all' }); } catch (x) { console.warn('Agenda, sin aviso: ' + x.message); var ev = cal.getEventById(id); if (ev) ev.deleteEvent(); } }
/* devuelve false si ese evento ya no está. Quien ya contestó la invitación conserva su respuesta */
function agCambia_(cal, id, q, ini, fin) {
  var e; try { e = agEv_(cal, id); } catch (x) { var ev = cal.getEventById(id); if (!ev) return false; console.warn('Agenda, sin aviso: ' + x.message); ev.setTitle(q.t); ev.setTime(ini, fin); ev.setLocation(q.l); ev.setDescription(q.x); return true; } if (!e) return false;
  var iso = function (d) { return Utilities.formatDate(d, ZONA_AR_, "yyyy-MM-dd'T'HH:mm:ss") + '-03:00'; }, ya = {}, pinta = function () { return JSON.stringify([e.summary || '', e.location || '', (e.start || {}).date || '', (e.start || {}).dateTime ? new Date(e.start.dateTime).getTime() : 0, (e.attendees || []).map(function (a) { return String(a.email).toLowerCase(); }).sort()]); }, antes = pinta();
  (e.attendees || []).forEach(function (a) { ya[String(a.email).toLowerCase()] = a; }); e.summary = q.t; e.location = q.l; e.description = q.x; e.start = { dateTime: iso(ini), timeZone: ZONA_AR_ }; e.end = { dateTime: iso(fin), timeZone: ZONA_AR_ }; e.attendees = q.g.map(function (m) { return ya[m] || { email: m }; });
  Calendar.Events.update(e, cal.getId(), e.id, { sendUpdates: pinta() === antes ? 'none' : 'all' }); return true;
}
function agenda_() {
  /* de noche (21:30 a 8) solo entran las visitas y las reuniones, que se las agenda uno mismo: el resto de las invitaciones sale a la mañana */
  var hm = avMin_(), dia = hm >= 480 && hm < 1290, cols = Object.keys(AG_COL_).filter(function (k) { return dia || k === 'vis' || k === 'reu'; });
  var conf; if (!cada_('agenda', 0.2)) return; var L = {}, hay = false; cols.forEach(function (k) { L[k] = cambios_(AG_COL_[k]); if (L[k].length || _camb[AG_COL_[k]].hoy) hay = true; }); var conEnc = dia && cada_('agendaEnc', 1);
  if (!hay && !conEnc) { cols.forEach(function (k) { visto_(AG_COL_[k]); }); return; }
  var A = agLee_(), antes = JSON.stringify(A), hoy = avHoy_(), Q = {}, saca = {};
  Object.keys(A).forEach(function (c) { if (A[c].f < hoy) delete A[c]; });   // lo que ya pasó queda en el calendario, pero no se sigue
  cols.forEach(function (k) {
    var esta = {}; L[k].forEach(function (x) { esta[x.id] = 1; var o = agQuiero_(k, x); Object.keys(o).forEach(function (c) { Q[c] = o[c]; }); Object.keys(A).forEach(function (c) { if (c.split(':')[0] === k && c.split(':')[1] === x.id && !o[c]) saca[c] = 1; }); });
    if (_camb[AG_COL_[k]].hoy) Object.keys(A).forEach(function (c) { if (c.split(':')[0] === k && !esta[c.split(':')[1]]) saca[c] = 1; });
  });
  if (conEnc) { var E = agEncuentros_(); if (E) { Object.keys(E).forEach(function (c) { Q[c] = E[c]; }); Object.keys(A).forEach(function (c) { if (/^enc:/.test(c) && !E[c]) saca[c] = 1; }); } }
  conf = doc_(pedir_(base_() + 'ajustes/gestion')); if (conf.calNo) { cols.forEach(function (k) { visto_(AG_COL_[k]); }); return; }
  var r = agAplica_(A, Q, saca), n = r.n, corto = r.corto, V = {};
  /* las invitaciones a los clientes: las visitas que cambiaron y, una vez por día, las que se borraron */
  (L.vis || []).forEach(function (x) { V[x.id] = 1; try { n += visInvita_(A, x.id, visCliente_(x)); } catch (e) { corto = true; console.warn('Invitación: ' + e.message); } });
  if (L.vis && _camb.actividad.hoy) Object.keys(A).filter(function (c) { return /^cli:/.test(c) && !V[c.slice(4)]; }).forEach(function (c) { try { n += visInvita_(A, c.slice(4), null); } catch (e) { corto = true; console.warn('Invitación: ' + e.message); } });
  agGuarda_(A, antes);
  if (!corto) cols.forEach(function (k) { visto_(AG_COL_[k]); }); else if (conEnc) avPr_().deleteProperty('cada_agendaEnc');
  if (n) console.log('Agenda: ' + n + ' cambios · ' + Object.keys(A).length + ' eventos por venir');
}

/* ======================= Resumen de los lunes (8:30) ======================= */
function lunFecha_(f) { var t = dia_(f); return t.charAt(0).toUpperCase() + t.slice(1); }
function lunSec_(t, L, mas) { if (!L.length) return ''; var M = L.slice(0, 12); return '<h3 style="margin:22px 0 6px;font-size:16px">' + esc_(t) + '</h3><table cellspacing="0" style="border-collapse:collapse;width:100%">' + M.map(function (x) { return '<tr><td style="padding:7px 0;border-bottom:1px solid #e3e7ef"><b>' + esc_(x[0]) + '</b>' + (x[1] ? '<br><span style="color:#5b6474;font-size:13.5px">' + esc_(x[1]) + '</span>' : '') + '</td></tr>'; }).join('') + '</table>' + (L.length > 12 ? '<p style="color:#5b6474;font-size:13px;margin:6px 0 0">Y ' + (L.length - 12) + ' más.</p>' : '') + (mas ? '<p style="color:#5b6474;font-size:13px;margin:6px 0 0">' + esc_(mas) + '</p>' : ''); }
function lunHtml_(tit, sub, K, S, boton) {
  return '<div style="font-family:Arial,sans-serif;color:#14213d;max-width:620px"><h2 style="margin:0 0 4px">' + esc_(tit) + '</h2><p style="margin:0 0 14px;color:#5b6474">' + esc_(sub) + '</p>' + (K.length ? '<table cellspacing="0" style="border-collapse:collapse;width:100%"><tr>' + K.map(function (k) { return '<td style="padding:10px 12px;border:1px solid #e3e7ef"><div style="font-size:12px;color:#5b6474">' + esc_(k[0]) + '</div><div style="font-size:20px;font-weight:700">' + esc_(k[1]) + '</div></td>'; }).join('') + '</tr></table>' : '') + S.join('') + '<p style="margin:24px 0 8px"><a href="' + LINK_PLATAFORMA + '" style="background:#012169;color:#fff;text-decoration:none;padding:11px 20px;border-radius:8px;display:inline-block">' + esc_(boton) + '</a></p></div>';
}
function resumenLunes(forzar, soloAMi) {
  var pr = avPr_(), hoy = avHoy_(), ya = new Date(), w = +Utilities.formatDate(ya, ZONA_AR_, 'u'); if (!forzar && (w !== 1 || avMin_() < 510 || avMin_() > 1080 || pr.getProperty('lunes') === hoy)) return; if (!forzar) pr.setProperty('lunes', hoy);
  var conf = doc_(pedir_(base_() + 'ajustes/gestion')), dom = avHoy_(6), sem = avHoy_(-7), en = function (f) { return f && String(f).slice(0, 10) >= hoy && String(f).slice(0, 10) <= dom; }, nom = function (id) { var a = asesor_(id); return a.nombre || a.apodo || ''; }, noms = function (L) { return (L || []).map(nom).filter(Boolean).join(' y '); };
  var res = lista_('reservas').filter(function (r) { return r.estado === 'aceptada' || r.estado === 'pendiente'; }), cie = buscar_('cierres', [['fecha', '>=', hoy.slice(0, 4) + '-01-01']]), gua = buscar_('guardias', [['fecha', '>=', hoy], ['fecha', '<=', dom]]), caps = buscar_('captaciones', [['estado', '=', 'activa']]), dia = {}, car = buscar_('cargas', [['estado', '=', 'revision']]), ret = buscar_('retiros', [['estado', '=', 'pendiente']]), des = buscar_('destacados', [['estado', '=', 'pendiente']]), vis = buscar_('actividad', [['fecha', '>=', sem]]).filter(function (v) { return v.tipo === 'visita'; });
  lista_('dia').forEach(function (d) { dia[d.id] = d; });
  /* consultas de los últimos 7 y 30 días, por asesor y por propiedad */
  var c7 = {}, porT = {}, f30 = avHoy_(-30), tot7 = 0; [hoy.slice(0, 7), avHoy_(-31).slice(0, 7), f30.slice(0, 7)].filter(function (m, i, L) { return L.indexOf(m) === i; }).forEach(function (m) { buscar_('consultas', [['mes', '=', m]]).forEach(function (d) { Object.keys(d.i || {}).forEach(function (k) { var x; try { x = JSON.parse(d.i[k]); } catch (e) { return; } var f = x.r && x.r.length ? x.r[x.r.length - 1] : x.f; if (f >= sem) { tot7++; if (d.ase) c7[d.ase] = (c7[d.ase] || 0) + 1; } if (f >= f30 && x.tid) porT[x.tid] = (porT[x.tid] || 0) + 1; }); }); });
  var A = asesLista_().filter(function (a) { return a.activo !== false && !(a.pausa && a.pausa.desde && hoy >= a.pausa.desde && (!a.pausa.hasta || hoy <= a.pausa.hasta)); });
  function firmas(L) { return L.filter(function (r) { return r.estado === 'aceptada' && en(r.fechaFirma); }).sort(function (a, b) { return a.fechaFirma < b.fechaFirma ? -1 : 1; }); }
  var habL = autHab_(conf); function vence(p) { var d = dia[p.ase] || {}, x = autVale(p.aut, (d.vto || {})[p.tid], (d.aui || {})[p.tid], null, hoy, habL), v = x.r ? '' : x.v; return v && v !== 'no' && v <= avHoy_(15) ? v : ''; }
  function dmA(f) { return (+f.slice(8)) + '/' + (+f.slice(5, 7)); }
  /* a la oficina */
  var F = firmas(res), sinF = res.filter(function (r) { return r.estado === 'aceptada' && !r.fechaFirma; }), libres = []; try { libres = guardiasLibres_(hoy, dom); } catch (e) {} var mes = hoy.slice(0, 7), cm = cie.filter(function (c) { return String(c.fecha).slice(0, 7) === mes && !c.sinFirma; }), sinLiq = cie.filter(function (c) { return !c.liquidado && !c.sinFirma; }), vt = caps.filter(vence);
  var pend = []; if (car.length) pend.push([car.length === 1 ? '1 propiedad para aprobar' : car.length + ' propiedades para aprobar', car.slice(0, 4).map(function (c) { var d = (c.ed ? (c.b || {}).dir : c.dir) || {}; return [d.calle, d.nro].filter(Boolean).join(' '); }).filter(Boolean).join(', ')]); if (ret.length) pend.push([ret.length === 1 ? '1 pedido de retiro sin responder' : ret.length + ' pedidos de retiro sin responder', ret.map(function (r) { return avDir_(r.prop); }).join(', ')]); if (des.length) pend.push([des.length === 1 ? '1 pedido de destacado para poner en Tokko' : des.length + ' pedidos de destacados para poner en Tokko', des.map(function (d) { return avDir_(d.prop); }).join(', ')]);
  if (sinF.length) pend.push([sinF.length === 1 ? '1 reserva aceptada sin fecha de firma' : sinF.length + ' reservas aceptadas sin fecha de firma', sinF.slice(0, 6).map(function (r) { return avDir_(r.propiedad); }).join(', ')]); if (sinLiq.length) pend.push([sinLiq.length === 1 ? '1 cierre sin liquidar' : sinLiq.length + ' cierres sin liquidar', sinLiq.slice(0, 6).map(function (c) { return avDir_(c.direccion); }).join(', ')]);
  if (vt.length) pend.push([vt.length === 1 ? '1 autorización vence en los próximos 15 días' : vt.length + ' autorizaciones vencen en los próximos 15 días', vt.slice(0, 6).map(function (p) { return avDir_(p.dir) + ' (' + dmA(vence(p)) + ')'; }).join(', ')]);
  var ver = []; try { var lv = doc_(pedir_(base_() + 'ajustes/lunes')); if (lv.t && haceDias_(lv.t) <= 4) ver = JSON.parse(lv.j || '[]'); } catch (e) {}
  var S = [lunSec_('Firmas previstas', F.map(function (r) { return [lunFecha_(r.fechaFirma) + ': ' + (r.propiedad || ''), noms(r.asesorIds)]; })), lunSec_('Para resolver', pend), lunSec_('Con quién conviene juntarse', ver.slice(0, 5).map(function (x) { return [x[0], x[1]]; })), lunSec_('Guardias sin cubrir', libres.map(function (x) { return [lunFecha_(x.f), x.libres.map(function (t) { return TURNOS[t].h; }).concat(x.reemplazo.map(function (t) { return TURNOS[t].h + ' (busca reemplazo)'; })).join(' y ')]; }))];
  var K = [['Cierres del mes', String(cm.length)], ['Reservas en curso', String(res.length)], ['Consultas en 7 días', String(tot7)], ['Publicadas', String(caps.length)]], yo = Session.getEffectiveUser().getEmail(), T = [yo.toLowerCase()].concat(['Eri', 'Vero', 'Rami'].map(mailEq_)).filter(function (m, i, L) { return /@/.test(m) && L.indexOf(m) === i; });
  MailApp.sendEmail({ to: soloAMi ? yo : T.join(','), name: 'Juntos Gestión', subject: (soloAMi ? '[Prueba] ' : '') + 'La semana de la oficina: ' + (F.length ? F.length + (F.length === 1 ? ' firma prevista' : ' firmas previstas') + ' y ' : '') + pend.length + (pend.length === 1 ? ' tema' : ' temas') + ' para resolver', htmlBody: lunHtml_('La semana de la oficina', 'Del ' + dmA(hoy) + ' al ' + dmA(dom), K, S, 'Abrir Juntos Gestión'), body: 'El resumen de la semana está en ' + LINK_PLATAFORMA });
  /* a cada asesor, lo suyo. De la base de relaciones, solo los números */
  var bas = {}; if (conf.relAse) lista_('negocio').forEach(function (d) { try { bas[d.id] = JSON.parse(d.base || '{}'); } catch (e) {} });
  var n = 0; A.forEach(function (a) {
    var m = String(a.mail || a.email || '').trim(); if (!/@/.test(m)) return; var id = a.id, mias = caps.filter(function (p) { return p.ase === id; }), gu = gua.filter(function (g) { return g.aseId === id && TURNOS[g.turno]; }).sort(function (x, y) { return x.fecha < y.fecha ? -1 : 1; }), vi = vis.filter(function (v) { return v.ase === id && en(v.fecha) && v.res !== 'susp'; }), q = c7[id] || 0, sinC = mias.filter(function (p) { return !porT[p.tid] && String(p.alta || p.primeraVez) < avHoy_(-14); }), vm = mias.filter(vence), va = vis.filter(function (v) { return v.ase === id && v.fecha < hoy && v.res && v.res !== 'susp' && v.res !== 'pend'; }).length;
    var ag = gu.map(function (g) { return [g.fecha + TURNOS[g.turno].i, lunFecha_(g.fecha) + ': guardia de ' + TURNOS[g.turno].h, '']; }).concat(vi.map(function (v) { return [v.fecha + (v.hora || ''), lunFecha_(v.fecha) + (v.hora ? ', ' + v.hora : '') + ': visita a ' + avDir_(v.prop), v.quien || '']; })).sort(function (x, y) { return x[0] < y[0] ? -1 : 1; }).map(function (x) { return [x[1], x[2]]; });
    var h = []; if (q) h.push([q === 1 ? '1 consulta en la última semana' : q + ' consultas en la última semana', va ? (va === 1 ? 'Mostraste 1 propiedad.' : 'Mostraste ' + va + ' propiedades.') : 'Todavía no hay visitas anotadas: contactalas desde la plataforma, con el mensaje ya escrito.']);
    if (vm.length) h.push([vm.length === 1 ? 'Vence una autorización' : 'Vencen ' + vm.length + ' autorizaciones', vm.map(function (p) { return avDir_(p.dir) + ' (' + dmA(vence(p)) + ')'; }).join(', ')]); if (sinC.length) h.push([sinC.length === 1 ? '1 propiedad sin consultas en 30 días' : sinC.length + ' propiedades sin consultas en 30 días', sinC.slice(0, 5).map(function (p) { return avDir_(p.dir); }).join(', ') + '. Vale la pena hablar del precio con el propietario.']);
    var sr = res.filter(function (r) { return r.estado === 'aceptada' && !r.fechaFirma && (r.asesorIds || []).indexOf(id) >= 0; }); if (sr.length) h.push([sr.length === 1 ? 'Falta la fecha de firma' : 'Faltan ' + sr.length + ' fechas de firma', sr.map(function (r) { return avDir_(r.propiedad); }).join(', ')]);
    var b = bas[id] || {}, hb = 0, at = (b.n || 0) - (b.dia || 0); Object.keys(b.h || {}).forEach(function (f) { if (f >= sem && f < hoy) hb += b.h[f]; });
    if (!ag.length && !h.length && !b.n) return;
    if (b.n) h.push([hb ? 'Hablaste con ' + hb + (hb === 1 ? ' persona' : ' personas') + ' de tu base la semana pasada' : 'La semana pasada no anotaste charlas con tu base', at > 0 ? (at === 1 ? 'Hay 1 con quien' : 'Hay ' + at + ' con los que') + ' te toca hablar. En «Mi base» están los de hoy.' : 'Estás al día con todos.']);
    else if (conf.relAse) h.push(['Todavía no armaste tu base de relaciones', 'Empezá por 10 personas que te recomendarían hoy. La plataforma te dice con quién hablar cada día.']);
    var pn = String(a.nombre || a.apodo || '').split(' ')[0]; n++;
    if (soloAMi) { if (n > 2) return; m = yo; }
    MailApp.sendEmail({ to: m, name: 'Juntos Gestión', subject: (soloAMi ? '[Prueba] ' : '') + 'Tu semana' + (ag.length ? ': ' + (gu.length ? 'tenés guardia' : ag.length + (ag.length === 1 ? ' visita' : ' visitas')) : q ? ': ' + q + (q === 1 ? ' consulta' : ' consultas') + ' para seguir' : ''), htmlBody: lunHtml_('Hola' + (pn ? ' ' + pn : '') + ', esto tenés esta semana', 'Del ' + dmA(hoy) + ' al ' + dmA(dom), [], [lunSec_('En agenda', ag), lunSec_('Para mover', h)], 'Entrar a mi portal'), body: 'Tu semana está en ' + LINK_PLATAFORMA });
  });
  console.log('Resumen del lunes: oficina (' + T.length + ') y ' + n + ' asesores');
}
function haceDias_(f) { return Math.round((Date.now() - new Date(f).getTime()) / 864e5); }
/** Prueba: te manda solo a vos el resumen de la oficina y dos de ejemplo de asesores. */
function probarResumenLunes() { resumenLunes(true, true); }
