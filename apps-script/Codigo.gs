/**
 * Juntos Gestión · Guardias (invitación al calendario y recordatorio 48 hs antes)
 * aviso por mail de cada cierre nuevo y mail de liquidación al asesor.
 *
 * Cómo instalarlo (una sola vez, con la cuenta de Google dueña del proyecto de Firebase):
 *  1. Entrá a https://script.google.com → Nuevo proyecto.
 *  2. Pegá este código en Código.gs.
 *  3. En ⚙ Configuración del proyecto, tildá «Mostrar el archivo de manifiesto appsscript.json»
 *     y reemplazá su contenido por el de appsscript.json.
 *  4. Completá PROJECT_ID abajo (está en firebase-config.js como projectId).
 *  5. Elegí la función «instalar» y tocá Ejecutar. Aceptá los permisos.
 * Desde ahí corre sola cada hora.
 */
var PROJECT_ID = 'embudo-asesores';
var OFICINA = 'Coldwell Banker Juntos · Olivos';
var MAIL_CIERRES = '__MAIL_CIERRES__';   // a quién avisar cuando se carga un cierre nuevo
var MENSAJE = 'Recordá no llegar después ni retirarte antes, no superponer otras actividades, cumplir y respetar el horario, y no tener reuniones en el medio de la guardia.';
var TURNOS = { m: { h: '10 a 14 hs', i: '10:00', f: '14:00' }, t: { h: '14 a 18 hs', i: '14:00', f: '18:00' } };

function instalar() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'revisarGuardias') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('revisarGuardias').timeBased().everyMinutes(15).create();
  var pr = PropertiesService.getScriptProperties(); if (!pr.getProperty('cierresDesde')) pr.setProperty('cierresDesde', new Date().toISOString());
  revisarGuardias();
}

function base_() { return 'https://firestore.googleapis.com/v1/projects/' + PROJECT_ID + '/databases/(default)/documents/'; }
function pedir_(url, opt) {
  opt = opt || {}; opt.headers = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }; opt.muteHttpExceptions = true; opt.contentType = 'application/json';
  var r = UF_.fetch(url, opt); if (r.getResponseCode() >= 300) throw new Error(r.getContentText());
  return JSON.parse(r.getContentText() || '{}');
}
function valor_(v) { if (!v) return null; if ('arrayValue' in v) return (v.arrayValue.values || []).map(valor_); if ('mapValue' in v) { var o = {}; Object.keys(v.mapValue.fields || {}).forEach(function (k) { o[k] = valor_(v.mapValue.fields[k]); }); return o; } if ('stringValue' in v) return v.stringValue; if ('integerValue' in v) return +v.integerValue; if ('doubleValue' in v) return v.doubleValue; if ('booleanValue' in v) return v.booleanValue; return null; }
function doc_(d) { var o = { id: d.name.split('/').pop() }; Object.keys(d.fields || {}).forEach(function (k) { o[k] = valor_(d.fields[k]); }); return o; }
function guardias_() { return lista_('guardias'); }
function lista_(col) {
  var out = [], tok = '';
  do { var j = pedir_(base_() + col + '?pageSize=300' + (tok ? '&pageToken=' + tok : '')); (j.documents || []).forEach(function (d) { out.push(doc_(d)); }); tok = j.nextPageToken || ''; } while (tok);
  return out;
}
function marcar_(id, campos, col) {
  var f = {}, mask = Object.keys(campos).map(function (k) { f[k] = { stringValue: String(campos[k]) }; return 'updateMask.fieldPaths=' + k; }).join('&');
  pedir_(base_() + (col || 'guardias') + '/' + id + '?' + mask, { method: 'patch', payload: JSON.stringify({ fields: f }) });
}
/* ----- lecturas medidas -----
   La base gratuita permite 50.000 lecturas por día y cada documento leído cuenta. Las tareas que corren cada 15 minutos
   leen solo lo que cambió desde la última vez, y una vez por día repasan todo por las dudas. */
// documentos que cumplen todas las condiciones: [[campo, operador, texto], …]
function buscar_(col, conds) {
  var f = conds.map(function (c) { return { fieldFilter: { field: { fieldPath: c[0] }, op: { '>=': 'GREATER_THAN_OR_EQUAL', '<=': 'LESS_THAN_OR_EQUAL', '=': 'EQUAL' }[c[1]], value: { stringValue: String(c[2]) } } }; });
  var r = pedir_(base_().replace(/\/documents\/$/, '/documents:runQuery'), { method: 'post', payload: JSON.stringify({ structuredQuery: { from: [{ collectionId: col }], where: f.length === 1 ? f[0] : { compositeFilter: { op: 'AND', filters: f } } } }) });
  return (Array.isArray(r) ? r : []).filter(function (x) { return x.document; }).map(function (x) { return doc_(x.document); });
}
var _camb = {};
// lo que cambió en una colección desde la última pasada que terminó bien (visto_); la primera del día trae todo
function cambios_(col) {
  if (_camb[col]) return _camb[col].L;
  var pr = PropertiesService.getScriptProperties(), hoy = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd'), v = +pr.getProperty('visto_' + col) || 0, todo = !v || pr.getProperty('repaso_' + col) !== hoy, t = Date.now();
  var L = todo ? lista_(col) : buscar_(col, [['actualizado', '>=', new Date(v - 10 * 6e4).toISOString()]]);
  _camb[col] = { L: L, t: t, hoy: todo ? hoy : '' }; return L;
}
function visto_(col) { var c = _camb[col]; if (!c) return; var o = {}; o['visto_' + col] = String(c.t); if (c.hoy) o['repaso_' + col] = c.hoy; PropertiesService.getScriptProperties().setProperties(o); }
// true si pasaron al menos esas horas desde la última vez
function cada_(clave, horas) { var pr = PropertiesService.getScriptProperties(), k = 'cada_' + clave; if (Date.now() - (+pr.getProperty(k) || 0) < horas * 36e5 - 6e4) return false; pr.setProperty(k, String(Date.now())); return true; }
// datos básicos de los asesores: se leen de la base cada 3 horas y mientras tanto quedan en la memoria del script
var _asL = null, _ases = {};
function asesLista_() {
  if (_asL) return _asL; var c = CacheService.getScriptCache(), t = c.get('asesLista'); if (t) { try { return (_asL = JSON.parse(t)); } catch (e) {} }
  _asL = lista_('asesores').map(function (a) { var o = {}; ['id', 'nombre', 'apodo', 'mail', 'email', 'activo', 'pausa'].forEach(function (k) { if (a[k] != null && a[k] !== '') o[k] = a[k]; }); return o; });
  try { c.put('asesLista', JSON.stringify(_asL), 10800); } catch (e) { console.error(e); } return _asL;
}
function asesor_(id) { if (!(id in _ases)) { var x = id ? asesLista_().filter(function (a) { return a.id === id; })[0] : null; if (!x && id) { try { x = doc_(pedir_(base_() + 'asesores/' + id)); } catch (e) {} } _ases[id] = x || {}; } return _ases[id]; }
// los que están en la inducción y la oficina todavía no habilitó: no pueden tomar guardias, así que no reciben esos avisos. Lo publica la plataforma en el portal de cada uno
var _sinG = null;
function sinGuardia_() {
  if (_sinG) return _sinG; _sinG = {};
  try {
    var r = pedir_(base_().replace(/\/documents\/$/, '/documents:runQuery'), { method: 'post', payload: JSON.stringify({ structuredQuery: { select: { fields: [{ fieldPath: 'sinGua' }] }, from: [{ collectionId: 'portal' }], where: { fieldFilter: { field: { fieldPath: 'sinGua' }, op: 'GREATER_THAN', value: { integerValue: '0' } } } } }) });
    (Array.isArray(r) ? r : []).forEach(function (x) { if (x.document) _sinG[x.document.name.split('/').pop()] = 1; });
  } catch (e) { console.error(e); }
  return _sinG;
}
function fechaHora_(fecha, hhmm) { return new Date(fecha + 'T' + hhmm + ':00-03:00'); }
function dia_(fecha) { var d = fechaHora_(fecha, '12:00'); return ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][d.getUTCDay()] + ' ' + (+fecha.slice(8)) + '/' + (+fecha.slice(5, 7)); }

var CAL_GUARDIAS = 'Guardias · Juntos Gestión';   // calendario aparte, para que no se mezclen con el tuyo
function cal_() {
  var c = CalendarApp.getCalendarsByName(CAL_GUARDIAS)[0];
  if (!c) { c = CalendarApp.createCalendar(CAL_GUARDIAS, { summary: 'Guardias de la oficina (las crea Juntos Gestión)', selected: false, hidden: false }); }
  return c;
}
function revisarGuardias() {
  if (!ufToca_('O')) return;
  var lock = LockService.getScriptLock(); if (!lock.tryLock(5000)) return;   // evita que dos ejecuciones a la vez dupliquen eventos
  try { asegurarTareas_(); } catch (e) { console.error(e); }
  try { revisarGuardias_(); } catch (e) { if (!UFX_) throw e; console.warn('Guardias: ' + e.message); } finally { lock.releaseLock(); }
  if (UFX_) return ufSuma_('O');   // en el tope del día: se sigue en la próxima
  try { respaldoPendiente_(); } catch (e) { console.error(e); }
  try { opiNuevas_(); } catch (e) { console.error(e); }
  try { mercado_(); } catch (e) { console.error(e); }
  try { legRepaso_(); } catch (e) { console.error(e); }
  ufSuma_('O');
}
/* Las tareas programadas nuevas se crean solas: cuando se publica una versión con una tarea nueva,
   la próxima revisión de 15 minutos la agrega (no hace falta ejecutar nada a mano). */
var TAREAS_ = [
  { fn: 'respaldoDiario', crear: function () { ScriptApp.newTrigger('respaldoDiario').timeBased().atHour(4).everyDays(1).inTimezone('America/Argentina/Buenos_Aires').create(); } },
  { fn: 'sincronizarTokko', crear: function () { ScriptApp.newTrigger('sincronizarTokko').timeBased().everyMinutes(10).create(); } },
  { fn: 'consultasNuevas', crear: function () { ScriptApp.newTrigger('consultasNuevas').timeBased().everyMinutes(1).create(); } }
];
function asegurarTareas_() {
  var hay = {}; ScriptApp.getProjectTriggers().forEach(function (t) { hay[t.getHandlerFunction()] = 1; });
  TAREAS_.forEach(function (x) { if (!hay[x.fn]) { x.crear(); console.log('Tarea programada creada: ' + x.fn); if (x.fn === 'sincronizarTokko') { try { sincronizarTokko_(); } catch (e) { console.error(e); } } } });
}
function revisarGuardias_() {
  var bien = true;
  try { revisarCierres(); } catch (e) { bien = false; console.error(e); }
  try { revisarLiquidaciones(); } catch (e) { bien = false; console.error(e); }
  if (bien) visto_('cierres');
  try { informeMensual(); } catch (e) { console.error(e); }
  try { revisarPrelistings(); } catch (e) { console.error(e); }
  try { revisarBusquedas(); } catch (e) { console.error(e); }
  try { revisarContratos(); } catch (e) { console.error(e); }
  try { avisoGuardias_(); } catch (e) { console.error(e); }
  try { revisarRetiros(); visto_('retiros'); } catch (e) { console.error(e); }
  try { revisarCargas_(); } catch (e) { console.error(e); }
  try { agenda_(); } catch (e) { console.error(e); }
  try { resumenLunes(); } catch (e) { console.error(e); }
  /* guardias de hoy en adelante: si alguien tocó algo, enseguida; si no, una pasada por hora (recordatorios y bajas) */
  var tocadas = cambios_('guardias').length; if (!tocadas && !cada_('guardias', 1)) return; if (tocadas) cada_('guardias', 0);
  var cal = cal_(), ahora = new Date(), lista = buscar_('guardias', [['fecha', '>=', Utilities.formatDate(ahora, 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd')]]), ids = {};
  var asesores_ = asesLista_;
  lista.forEach(function (g) {
    ids[g.id] = true;
    /* 0) si la guardia cambió de asesor, se cancela la invitación anterior */
    if (g.calBorrar) { try { var old = CalendarApp.getEventById(g.calBorrar); if (old) old.deleteEvent(); } catch (e) { console.error(e); } marcar_(g.id, { calBorrar: '' }); }
    var t = TURNOS[g.turno]; if (!t || !g.fecha) return;
    var ini = fechaHora_(g.fecha, t.i), fin = fechaHora_(g.fecha, t.f); if (fin < ahora) return;
    var a = asesor_(g.aseId), mail = a.mail || a.email || '';
    /* 1) invitación al calendario del asesor */
    if (!g.calId && mail) {
      var ev = cal.createEvent('Guardia en la oficina (' + t.h + ')', ini, fin, { guests: mail, sendInvites: true, location: OFICINA, description: MENSAJE });
      ev.setTag('guardiaId', g.id); ev.addEmailReminder(2880); ev.addPopupReminder(60);
      marcar_(g.id, { calId: ev.getId() });
    }
    /* 1b) pedido de reemplazo: aviso a los demás asesores activos */
    if (g.busca && !g.buscaMail) {
      asesores_().forEach(function (x) {
        var m2 = x.mail || x.email; if (!m2 || x.id === g.aseId || x.activo === false || sinGuardia_()[x.id]) return;
        var p = x.pausa; if (p && p.desde && g.fecha >= p.desde && (!p.hasta || g.fecha <= p.hasta)) return;
        MailApp.sendEmail(m2, 'Se busca reemplazo · guardia ' + dia_(g.fecha) + ', ' + t.h,
          'Hola ' + String(x.nombre || '').split(' ')[0] + ':\n\n' + (g.nombre || 'Un asesor') + ' necesita que alguien le cubra la guardia del ' + dia_(g.fecha) + ', de ' + t.h + '.' + (g.busca.motivo ? '\nMotivo: ' + g.busca.motivo : '') +
          '\n\nSi podés, entrá a la plataforma → Guardias y tocá «Cubrir». La primera persona que la tome se queda con la guardia.\n\n' + OFICINA);
      });
      try { pushA_(asesores_().filter(function (x) { var p = x.pausa; return x.id !== g.aseId && x.activo !== false && !sinGuardia_()[x.id] && !(p && p.desde && g.fecha >= p.desde && (!p.hasta || g.fecha <= p.hasta)); }).map(function (x) { return { a: x.id, q: 'gua', g: 'gua' + g.id, u: 'gua', ti: 'Se busca reemplazo para una guardia', tx: dia_(g.fecha) + ', ' + t.h + '. La toma el primero que toque «Cubrir».' }; })); } catch (e) { console.error(e); }
      marcar_(g.id, { buscaMail: new Date().toISOString() });
    }
    /* 1c) propuesta de cambio: aviso al otro asesor */
    if (g.cambio && g.cambio.conId && !g.cambioMail) {
      var o = lista.filter(function (x) { return x.id === g.cambio.conId; })[0];
      var ao = o ? asesor_(o.aseId) : {}, mo = ao.mail || ao.email;
      if (o && mo && TURNOS[o.turno]) MailApp.sendEmail(mo, 'Te proponen un cambio de guardia',
        'Hola ' + String(ao.nombre || o.nombre || '').split(' ')[0] + ':\n\n' + (g.nombre || 'Un asesor') + ' te ofrece su guardia del ' + dia_(g.fecha) + ' (' + t.h + ') a cambio de la tuya del ' + dia_(o.fecha) + ' (' + TURNOS[o.turno].h + ').\n\nPara aceptarla o rechazarla, entrá a la plataforma → Guardias.\n\n' + OFICINA);
      try { if (o && TURNOS[o.turno]) pushA_([{ a: o.aseId, q: 'gua', g: 'gua' + g.id, u: 'gua', ti: 'Te proponen un cambio de guardia', tx: String(g.nombre || 'Un asesor').split(' ')[0] + ' te ofrece ' + dia_(g.fecha) + ' por la tuya del ' + dia_(o.fecha) + '.' }]); } catch (e) { console.error(e); }
      marcar_(g.id, { cambioMail: new Date().toISOString() });
    }
    /* 2) recordatorio por mail 48 hs antes */
    var hs = (ini - ahora) / 36e5;
    if (hs <= 48 && hs > 0 && !g.mailEl && mail) {
      var nom = String(a.nombre || g.nombre || '').split(' ')[0];
      MailApp.sendEmail(mail, 'Recordatorio de guardia · ' + dia_(g.fecha) + ', ' + t.h,
        'Hola ' + nom + ':\n\nTe recordamos que tenés guardia en la oficina el ' + dia_(g.fecha) + ', de ' + t.h + '.\n\n' + MENSAJE + '\n\nGracias,\n' + OFICINA);
      marcar_(g.id, { mailEl: new Date().toISOString() });
    }
  });
  /* 3) si alguien se dio de baja, se borra el evento */
  [cal, CalendarApp.getDefaultCalendar()].forEach(function (c) { c.getEvents(ahora, new Date(ahora.getTime() + 90 * 864e5)).forEach(function (ev) { var id = ev.getTag('guardiaId'); if (id && !ids[id]) ev.deleteEvent(); }); });
  visto_('guardias');
}

/* ---------- aviso de cierres nuevos ---------- */
function revisarCierres() {
  if (!MAIL_CIERRES || /COMPLETAR|__/.test(MAIL_CIERRES)) return;
  var desde = PropertiesService.getScriptProperties().getProperty('cierresDesde') || new Date().toISOString();
  cambios_('cierres').forEach(function (c) {
    if (!c.creado || c.creado < desde || c.avisoMail) return;
    var ases = (c.asesores || []).map(function (a) { var x = asesor_(a && a.id); return x.nombre || x.apodo || ''; }).filter(String).join(' y ') || 'Sin asesor';
    var mon = c.moneda || 'U$S', valor = c.valor ? mon + ' ' + Number(c.valor).toLocaleString('es-AR') : '-';
    var f = String(c.fecha || '').split('-').reverse().join('/');
    var op = { venta: 'Venta', alquiler: 'Alquiler', temporario: 'Alquiler temporario' }[c.operacion] || 'Operación';
    MailApp.sendEmail(MAIL_CIERRES, 'Nuevo cierre: ' + (c.direccion || 'sin dirección') + ' · ' + f,
      'Hola Andrea:\n\nSe cargó un cierre nuevo en Juntos Gestión.\n\n' +
      'Propiedad: ' + (c.direccion || '-') + (c.localidad ? ' (' + c.localidad + ')' : '') + '\n' +
      'Operación: ' + op + '\nFecha de firma: ' + (f || '-') + '\nValor: ' + valor + '\nAsesor: ' + ases + '\n' +
      (c.creadoPor ? 'Lo cargó: ' + c.creadoPor + '\n' : '') +
      '\nCuando lo cargues en BlueSoft, marcalo en el cierre para que quede en azul.\n\n' + OFICINA);
    marcar_(c.id, { avisoMail: new Date().toISOString() }, 'cierres');
  });
}

/* ---------- mail de liquidación al asesor ---------- */
function fmt_(n) {
  var v = Math.round(Math.abs(+n || 0) * 100) / 100, p = v.toFixed(2).split('.');
  return p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + p[1];
}
function esc_(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function liqHtml_(it) {
  var nom = String(it.nombre || '').split(' ')[0], f = String(it.fecha || '').split('-').reverse().join('/');
  var filas = (it.lineas || []).map(function (l) {
    var neg = +l.m < 0;
    return '<tr><td style="padding:10px 0;border-bottom:1px solid #e6e8ef;color:' + (neg ? '#5b6275' : '#1b2140') + '">' + esc_(l.c) + '</td>' +
      '<td style="padding:10px 0;border-bottom:1px solid #e6e8ef;text-align:right;white-space:nowrap;color:' + (neg ? '#b4231f' : '#1b2140') + '">' + (neg ? '− ' : '') + esc_(it.mon) + ' ' + fmt_(l.m) + '</td></tr>';
  }).join('');
  var iva = (it.iva || []).length ? '<p style="margin:18px 0 0;font-size:13px;color:#5b6275"><b>IVA de los clientes</b><br>' + it.iva.map(esc_).join('<br>') + '</p>' : '';
  return '<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1b2140">' +
    '<div style="background:#012169;color:#fff;padding:18px 22px;border-radius:10px 10px 0 0"><div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.8">' + esc_(OFICINA) + '</div><div style="font-size:20px;font-weight:bold;margin-top:4px">Liquidación de tu operación</div></div>' +
    '<div style="border:1px solid #e6e8ef;border-top:0;padding:22px;border-radius:0 0 10px 10px">' +
    '<p style="margin:0 0 6px">Hola ' + esc_(nom) + ':</p><p style="margin:0 0 18px">Te liquidamos la comisión de <b>' + esc_(it.prop) + '</b>' + (f ? ' (firma ' + f + ')' : '') + '. Este es el detalle:</p>' +
    '<table style="width:100%;border-collapse:collapse;font-size:14px">' + filas +
    '<tr><td style="padding:12px 0;font-weight:bold;border-top:2px solid #1b2140">Total a cobrar</td><td style="padding:12px 0;text-align:right;font-weight:bold;font-size:16px;border-top:2px solid #1b2140;white-space:nowrap">' + esc_(it.mon) + ' ' + fmt_(it.total) + '</td></tr></table>' +
    iva + '<p style="margin:20px 0 0;font-size:13px;color:#5b6275">Cualquier duda sobre la liquidación, consultá con la oficina.</p></div></div>';
}
function revisarLiquidaciones() {
  cambios_('cierres').forEach(function (c) {
    if (!c.liqMail || !c.liqMail.items || c.liqMailEnviado) return;
    c.liqMail.items.forEach(function (it) {
      if (!it.mail) return;
      MailApp.sendEmail({ to: it.mail, subject: 'Liquidación · ' + (it.prop || 'operación'), htmlBody: liqHtml_(it),
        body: 'Hola ' + String(it.nombre || '').split(' ')[0] + ':\n\nTe liquidamos la comisión de ' + it.prop + '.\n\n' + (it.lineas || []).map(function (l) { return l.c + ': ' + (+l.m < 0 ? '- ' : '') + it.mon + ' ' + fmt_(l.m); }).join('\n') + '\n\nTotal a cobrar: ' + it.mon + ' ' + fmt_(it.total) + '\n' + ((it.iva || []).length ? '\n' + it.iva.join('\n') + '\n' : '') + '\n' + OFICINA });
    });
    marcar_(c.id, { liqMailEnviado: new Date().toISOString() }, 'cierres');
  });
}

/* ---------- limpieza: borra eventos de guardia repetidos (ejecutar una vez si hace falta) ---------- */
function limpiarDuplicados() {
  var ahora = new Date(), hasta = new Date(ahora.getTime() + 90 * 864e5), calIds = {};
  guardias_().forEach(function (g) { if (g.calId) calIds[g.id] = g.calId; });
  var vistos = {}, borrados = 0;
  [cal_(), CalendarApp.getDefaultCalendar()].forEach(function (c) {
    c.getEvents(ahora, hasta).forEach(function (ev) {
      var id = ev.getTag('guardiaId'); if (!id) return;
      var bueno = calIds[id] === ev.getId();
      if (bueno) { vistos[id] = true; return; }
      ev.deleteEvent(); borrados++;
    });
  });
  console.log('Eventos repetidos borrados: ' + borrados);
}

/* ---------- mover al calendario aparte las guardias que quedaron en el calendario principal ----------
   Requiere el servicio avanzado «Google Calendar API» (en Apps Script: Servicios → + → Google Calendar API → Agregar).
   Mover un evento no le manda nada a los invitados: siguen teniendo la misma invitación. */
function moverGuardias() {
  var dest = cal_().getId(), ahora = new Date(), hasta = new Date(ahora.getTime() + 120 * 864e5), movidos = 0;
  CalendarApp.getDefaultCalendar().getEvents(ahora, hasta).forEach(function (ev) {
    if (!ev.getTag('guardiaId')) return;
    try { Calendar.Events.move('primary', ev.getId().replace(/@google\.com$/, ''), dest); movidos++; } catch (e) { console.error(ev.getTitle() + ': ' + e); }
  });
  console.log('Guardias movidas al calendario «' + CAL_GUARDIAS + '»: ' + movidos);
}


/* ---------- informe mensual (se manda solo el día 1, a la cuenta dueña de este script) ---------- */
function informeMensual(forzar) {
  var props = PropertiesService.getScriptProperties(), hoy = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd');
  var hora = +Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'H');
  if (!forzar && (hoy.slice(8) !== '01' || hora < 8 || props.getProperty('informeMes') === hoy.slice(0, 7))) return;
  var y = +hoy.slice(0, 4), m = +hoy.slice(5, 7) - 1; if (!m) { m = 12; y--; }
  var mes = y + '-' + (m < 10 ? '0' : '') + m, MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][m - 1];
  function en(d) { return String(d || '').slice(0, 7) === mes; }
  function nom(id) { var a = asesor_(id); return a.nombre || a.apodo || 'Sin asesor'; }
  var cie = lista_('cierres').filter(function (c) { return en(c.fecha); });
  var res = lista_('reservas'), resN = res.filter(function (r) { return en(r.fecha); });
  var caidas = res.filter(function (r) { return (r.estado === 'caida' || r.estado === 'rechazada') && en(r.estadoEl || r.fecha); });
  var caps = lista_('captaciones').filter(function (p) { return en(p.alta || p.primeraVez); });
  var tas = lista_('prelistings').filter(function (t) { return en(t.fecha); }), cac = lista_('actividad').filter(function (x) { return x.tipo === 'cac' && en(x.fecha); });
  var gua = lista_('guardias').filter(function (g) { return en(g.fecha); });
  var sinLiq = lista_('cierres').filter(function (c) { return String(c.fecha || '').slice(0, 4) === String(y) && !c.liquidado && !c.sinFirma; });
  var porMon = {}; cie.forEach(function (c) { if (c.operacion !== 'venta') return; var k = c.moneda || 'U$S'; porMon[k] = (porMon[k] || 0) + (+c.valor || 0); });
  var A = {};
  function sum(id, k) { if (!id) return; A[id] = A[id] || { cac: 0, tas: 0, cap: 0, res: 0, cie: 0 }; A[id][k]++; }
  tas.forEach(function (t) { sum(t.ase, 'tas'); }); cac.forEach(function (x) { sum(x.ase, 'cac'); }); caps.forEach(function (p) { sum(p.ase, 'cap'); });
  resN.forEach(function (r) { (r.asesorIds || []).forEach(function (id) { sum(id, 'res'); }); });
  cie.forEach(function (c) { (c.asesores || []).forEach(function (a) { sum(a && a.id, 'cie'); }); });
  var filas = Object.keys(A).map(function (id) { return { n: nom(id), v: A[id] }; }).sort(function (a, b) { return b.v.cie - a.v.cie || b.v.res - a.v.res || b.v.cap - a.v.cap; });
  var td = 'padding:6px 10px;border-bottom:1px solid #e3e7ef;', th = td + 'text-align:left;color:#5b6474;font-size:12px;';
  function kpi(l, v) { return '<td style="padding:12px 14px;border:1px solid #e3e7ef;border-radius:10px;"><div style="font-size:12px;color:#5b6474">' + l + '</div><div style="font-size:22px;font-weight:700">' + v + '</div></td>'; }
  var html = '<div style="font-family:Arial,sans-serif;color:#14213d;max-width:680px">' +
    '<h2 style="margin:0 0 4px">Informe de ' + MES + ' ' + y + '</h2><p style="margin:0 0 16px;color:#5b6474">' + esc_(OFICINA) + '</p>' +
    '<table cellspacing="8" style="margin:0 -8px 12px"><tr>' + kpi('Cara a cara', cac.length) + kpi('Cierres', cie.length) + kpi('Reservas nuevas', resN.length) + kpi('Caídas', caidas.length) + kpi('Captaciones', caps.length) + kpi('Prelistings', tas.length) + '</tr></table>' +
    (Object.keys(porMon).length ? '<p>Volumen vendido: ' + Object.keys(porMon).map(function (k) { return k + ' ' + fmt_(porMon[k]).replace(/,00$/, ''); }).join(' · ') + '</p>' : '') +
    '<h3 style="margin:20px 0 6px">Embudo por asesor</h3><table cellspacing="0" style="border-collapse:collapse;width:100%"><tr><th style="' + th + '">Asesor</th><th style="' + th + '">Cara a cara</th><th style="' + th + '">Prelistings</th><th style="' + th + '">Captaciones</th><th style="' + th + '">Reservas</th><th style="' + th + '">Cierres</th></tr>' +
    (filas.length ? filas.map(function (f) { return '<tr><td style="' + td + '">' + esc_(f.n) + '</td><td style="' + td + '">' + f.v.cac + '</td><td style="' + td + '">' + f.v.tas + '</td><td style="' + td + '">' + f.v.cap + '</td><td style="' + td + '">' + f.v.res + '</td><td style="' + td + '"><b>' + f.v.cie + '</b></td></tr>'; }).join('') : '<tr><td colspan="6" style="' + td + '">Sin actividad cargada.</td></tr>') + '</table>' +
    '<h3 style="margin:20px 0 6px">Para revisar</h3><ul style="margin:0;padding-left:18px">' +
    '<li>' + sinLiq.length + ' cierres de ' + y + ' sin liquidar al asesor.</li>' +
    '<li>' + gua.length + ' turnos de guardia tomados en el mes.</li>' +
    (caidas.length ? '<li>Caídas: ' + caidas.map(function (r) { return esc_(r.propiedad || 'sin dirección'); }).join(', ') + '.</li>' : '') +
    '</ul><p style="margin-top:20px;color:#5b6474;font-size:12px">Lo genera Juntos Gestión el día 1 de cada mes.</p></div>';
  MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), subject: 'Informe de ' + MES + ' ' + y + ' · Juntos Gestión', htmlBody: html, body: 'Informe de ' + MES + ' ' + y + ': ' + cie.length + ' cierres, ' + resN.length + ' reservas nuevas, ' + caps.length + ' captaciones, ' + tas.length + ' prelistings.' });
  if (!forzar) props.setProperty('informeMes', hoy.slice(0, 7));
}
function probarInforme() { informeMensual(true); }


/* ---------- recordatorio de prelistings: el día que toca volver a contactar al propietario ---------- */
var MOTIVOS_ = { precio: 'no aceptó el valor de la tasación', comision: 'no aceptó la comisión', exclusiva: 'no quiso exclusividad', papeles: 'los papeles no estaban listos', tiempo: 'todavía no había decidido vender', otra: 'eligió otra inmobiliaria', otro: 'otro motivo' };
/* lo último que se habló o se anotó: ni los cambios de etapa ni de dónde vino */
function opoUlt_(r) { return (r.hist || []).filter(function (h) { return h && h.txt && h.k !== 'e' && h.k !== 'o' && !/^(Etapa: |Viene de )/.test(h.txt); }).sort(function (x, y) { return (x.t || x.f) < (y.t || y.f) ? -1 : 1; }).slice(-1)[0] || null; }
function revisarPrelistings() {
  var hoy = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd');
  var hora = +Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'H'); if (hora < 9) return;
  if (!cada_('prelistings', 3)) return;
  buscar_('prelistings', [['proximo', '>=', '2020-01-01'], ['proximo', '<=', hoy]]).forEach(function (p) {
    if (!p.proximo || p.proximo > hoy || p.resultado === 'cap' || p.resultado === 'baja' || p.recMail === p.proximo) return;
    var a = asesor_(p.ase), mail = a.mail || a.email || ''; if (!mail || a.activo === false) return;
    var ult = opoUlt_(p), reu = p.etapa === 'agendado' && p.reuH && p.fecha === hoy, sin = p.etapa === 'contactar' || p.etapa === 'interes', que = p.dir ? 'el propietario de ' + p.dir : p.propietario || 'el propietario';
    var txt = 'Hola ' + String(a.nombre || a.apodo || '').split(' ')[0] + ':\n\n' + (reu ? 'Hoy a las ' + p.reuH + ' tenés la reunión con ' + que : 'Hoy toca volver a contactar ' + (/^el /.test(que) ? 'al ' + que.slice(3) : 'a ' + que)) + (p.loc ? ' (' + p.loc + ')' : '') + '.\n' + (p.proxQ && !reu ? 'Para: ' + p.proxQ + '.\n' : '') + '\n' +
      (p.propietario ? 'Propietario: ' + p.propietario + (p.tel ? ' · ' + p.tel : '') + '\n' : p.tel ? 'Teléfono: ' + p.tel + '\n' : '') +
      (p.fecha && !sin && !reu ? 'Primera reunión: ' + String(p.fecha).split('-').reverse().join('/') + '\n' : '') +
      (p.resultado === 'no' && p.motivo ? 'En ese momento ' + (MOTIVOS_[p.motivo] || 'no avanzó') + (p.motivoTx ? ' (' + p.motivoTx + ')' : '') + '.\n' : '') +
      (p.pide ? 'Pretendía: ' + (p.pideMon || 'U$S') + ' ' + fmt_(p.pide).replace(/,00$/, '') + '\n' : '') +
      (p.valor ? 'Tasación: ' + (p.valMon || 'U$S') + ' ' + fmt_(p.valor).replace(/,00$/, '') + '\n' : '') +
      (ult ? 'La última vez (' + String(ult.f).split('-').reverse().join('/') + '): ' + ult.txt + '\n' : '') +
      '\nCuando hables, anotá cómo te fue en su ficha: Juntos Gestión → Oportunidades.\n\n' + OFICINA;
    MailApp.sendEmail(mail, (reu ? 'Reunión hoy ' + p.reuH + ': ' : 'Recontactar propietario: ') + (p.dir || p.propietario || 'oportunidad'), txt);
    marcar_(p.id, { recMail: p.proximo }, 'prelistings');
  });
}


/* ---------- recordatorio de búsquedas de clientes (Oportunidades) ---------- */
function revisarBusquedas() {
  var hoy = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd');
  var hora = +Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'H'); if (hora < 9) return;
  var cerr = { reservo: 1, afuera: 1, baja: 1 };
  if (!cada_('busquedas', 3)) return;
  buscar_('actividad', [['proximo', '>=', '2020-01-01'], ['proximo', '<=', hoy]]).forEach(function (b) {
    if (b.tipo !== 'busqueda' || !b.proximo || b.proximo > hoy || b.recMail === b.proximo || cerr[b.etapa] || /comp|afuera|baja/.test(b.estado || '')) return;
    var a = asesor_(b.ase), mail = a.mail || a.email || ''; if (!mail || a.activo === false) return;
    var ult = opoUlt_(b);
    var txt = 'Hola ' + String(a.nombre || a.apodo || '').split(' ')[0] + ':\n\nHoy toca volver a contactar a ' + (b.quien || 'tu cliente') + (b.tel ? ' (' + b.tel + ')' : '') + '.\n' + (b.proxQ ? 'Para: ' + b.proxQ + '.\n' : '') + '\n' +
      'Busca: ' + [b.op === 'alquiler' ? 'alquiler' : 'compra', b.tprop, b.zona, b.amb, b.pres ? 'hasta ' + (b.presMon || 'U$S') + ' ' + fmt_(b.pres).replace(/,00$/, '') : ''].filter(Boolean).join(' · ') + '\n' +
      (ult ? 'La última vez (' + String(ult.f).split('-').reverse().join('/') + '): ' + ult.txt + '\n' : '') +
      '\nCuando hables, anotá cómo te fue en su ficha: Juntos Gestión → Oportunidades.\n\n' + OFICINA;
    MailApp.sendEmail(mail, 'Recontactar cliente: ' + (b.quien || 'búsqueda'), txt);
    marcar_(b.id, { recMail: b.proximo }, 'actividad');
  });
}


/* ---------- aniversario del último contrato del asesor (aviso a la oficina) ---------- */
function revisarContratos() {
  var hoy = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd');
  var hora = +Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'H'); if (hora < 9) return;
  if (!cada_('contratos', 12)) return;
  lista_('asesores').forEach(function (a) {
    var c = String(a.contrato || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(c) || a.activo === false) return;
    var aniv = String(+c.slice(0, 4) + 1) + c.slice(4);
    if (aniv > hoy || a.contratoAviso === aniv) return;
    if (aniv < Utilities.formatDate(new Date(Date.now() - 30 * 864e5), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd')) return;
    var nom = String((a.nombre || '') + ' ' + (a.apellido || '')).trim();
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'Renovar contrato: ' + nom,
      'Hoy se cumple un año del último contrato de ' + nom + ' (firmado el ' + c.split('-').reverse().join('/') + ').\n\nCuando lo renueven, actualizá la fecha en Juntos Gestión → Asesores → ' + nom + ' → Datos.\n\n' + OFICINA);
    marcar_(a.id, { contratoAviso: aniv }, 'asesores');
  });
}

/* ======================= Respaldo diario en Google Drive ======================= */
var CARPETA_RESPALDOS = 'Respaldos Juntos Gestión';
var RESPALDOS_A_GUARDAR = 60;   // se borran (a la papelera) los más viejos

/** Ejecutala una sola vez: programa el respaldo todos los días a la madrugada y hace el primero. */
function instalarRespaldo() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'respaldoDiario') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('respaldoDiario').timeBased().atHour(4).everyDays(1).inTimezone('America/Argentina/Buenos_Aires').create();
  respaldoDiario();
}

function respaldoDiario() {
  var hoy = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd');
  try { respaldoDiario_(); }
  catch (e) { console.error(e); try { marcar_('respaldo', { error: String(e && e.message || e).slice(0, 300), errorFecha: hoy }, 'ajustes'); } catch (x) { console.error(x); } throw e; }
  finally { ufSuma_('O'); }
}
/* si el respaldo de anoche no quedó registrado, se vuelve a intentar (desde revisarGuardias), hasta tres veces en el día.
   A partir de las 6: el cupo diario de lecturas de la base se renueva a las 5, así que antes podría fallar otra vez por lo mismo. */
function respaldoPendiente_() {
  var ar = 'America/Argentina/Buenos_Aires', ahora = new Date(), hoy = Utilities.formatDate(ahora, ar, 'yyyy-MM-dd'), pr = PropertiesService.getScriptProperties();
  if (+Utilities.formatDate(ahora, ar, 'H') < 6) return;
  var m = String(pr.getProperty('respaldoRepaso') || '').split('|'), n = m[0] === hoy ? +m[1] || 0 : 0; if (n >= 3) return;
  var r = doc_(pedir_(base_() + 'ajustes/respaldo'));   // si la base no contesta, se corta acá y se prueba en la próxima pasada
  if (r.fecha === hoy) { pr.setProperty('respaldoRepaso', hoy + '|3'); return; }
  pr.setProperty('respaldoRepaso', hoy + '|' + (n + 1));
  respaldoDiario();
}
function respaldoDiario_() {
  var t0 = Date.now(), raiz = base_().replace(/\/$/, ''), datos = {}, n = 0;
  var cols = (pedir_(raiz + ':listCollectionIds', { method: 'post', payload: JSON.stringify({ pageSize: 300 }) }).collectionIds || []);
  var subs = {};
  cols.forEach(function (c) {
    if (c === 'cararch') return;   // las fotos de las cargas son temporales, y de los papeles de cada propiedad queda copia en Drive (Papeles.gs)
    if (c === 'modelos') return;   // los Word de los modelos pesan mucho para el .json: van aparte, en respaldoModelos_
    if (c === 'mundos') return;   // la copia del usuario de prueba: datos inventados
    if (c === 'relaciones') return;   // los contactos de cada asesor son privados: cada uno tiene su propia copia semanal, adentro de su base
    var docs = listaCruda_(c); datos[c] = docs; n += docs.length;
    docs.slice(0, 25).forEach(function (d) {
      try { (pedir_(base_() + c + '/' + d.id + ':listCollectionIds', { method: 'post', payload: JSON.stringify({ pageSize: 100 }) }).collectionIds || []).forEach(function (s) { subs[s] = 1; }); } catch (e) {}
    });
  });
  Object.keys(subs).forEach(function (s) {
    var r = pedir_(raiz + ':runQuery', { method: 'post', payload: JSON.stringify({ structuredQuery: { from: [{ collectionId: s, allDescendants: true }] } }) });
    var L = (Array.isArray(r) ? r : []).filter(function (x) { return x.document && x.document.name.indexOf('/documents/mundos/') < 0; }).map(function (x) { var o = doc_(x.document); o._ruta = x.document.name.split('/documents/')[1]; return o; });
    datos['*/' + s] = L; n += L.length;
  });
  var hoy = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd');
  var json = JSON.stringify({ app: 'Juntos Gestión', proyecto: PROJECT_ID, exportado: new Date().toISOString(), documentos: n, colecciones: datos });
  var it = DriveApp.getFoldersByName(CARPETA_RESPALDOS), carpeta = it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA_RESPALDOS);
  var nombre = 'respaldo-juntos-gestion-' + hoy + '.json';
  var previos = carpeta.getFilesByName(nombre); while (previos.hasNext()) previos.next().setTrashed(true);
  carpeta.createFile(nombre, json, 'application/json');
  var todos = [], f = carpeta.getFiles(); while (f.hasNext()) { var x = f.next(); if (/^respaldo-juntos-gestion-/.test(x.getName())) todos.push(x); }
  todos.sort(function (a, b) { return a.getName() < b.getName() ? 1 : -1; }).slice(RESPALDOS_A_GUARDAR).forEach(function (x) { x.setTrashed(true); });
  marcar_('respaldo', { fecha: hoy, hora: Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'HH:mm'), archivo: nombre, documentos: n, error: '', errorFecha: '' }, 'ajustes');
  try { respaldoModelos_(carpeta); } catch (e) { console.error('Modelos: ' + e); }   // si falla no arrastra al resto: queda para la noche siguiente
  try { marcar_('gestion', { ultimoRespaldo: hoy, ultimoRespaldoPor: 'automático (Drive)' }, 'ajustes'); } catch (e) { console.error(e); }
  console.log('Respaldo ' + nombre + ': ' + n + ' documentos en ' + Math.round((Date.now() - t0) / 1000) + ' s');
}
/* Los modelos de documentos van aparte, como Word, en una carpeta de Drive. Cada noche se copian solo los que cambiaron, de a pocos.
   Si alguien borra un modelo en la plataforma, su copia queda acá. */
function respaldoModelos_(carpeta) {
  var I; try { I = doc_(pedir_(base_() + 'modelos/_indice')); } catch (e) { return; }   // todavía no hay modelos cargados
  var it = carpeta.getFoldersByName('Modelos de documentos'), dir = it.hasNext() ? it.next() : carpeta.createFolder('Modelos de documentos'), ya = {}, A = dir.getFiles(), t0 = Date.now(), n = 0;
  while (A.hasNext()) { var f = A.next(); ya[f.getName()] = f; }
  (I.L || []).forEach(function (x) {
    var clave = ' [' + x.id + ']', nom = [x.z, x.n].filter(Boolean).join(' - ').replace(/[\\\/:*?"<>|]+/g, ' ') + clave + ' ' + String(x.t || 'original').replace(/:/g, '.') + '.docx'; if (ya[nom] || n >= 25 || Date.now() - t0 > 90000) return;
    var d = doc_(pedir_(base_() + 'modelos/' + encodeURIComponent(x.id))); if (!d.d) return;
    dir.createFile(Utilities.newBlob(Utilities.base64Decode(d.d), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', nom)); n++;
    Object.keys(ya).forEach(function (k) { if (k.indexOf(clave) >= 0) ya[k].setTrashed(true); });
  });
  if (n) console.log('Modelos copiados: ' + n);
}
function listaCruda_(col) {
  var out = [], tok = '';
  do { var j = pedir_(base_() + col + '?pageSize=300' + (tok ? '&pageToken=' + tok : '')); (j.documents || []).forEach(function (d) { out.push(doc_(d)); }); tok = j.nextPageToken || ''; } while (tok);
  return out;
}

/* ======================= Captaciones de Tokko (cada 10 minutos) ======================= */
// Trae todas las propiedades publicadas de Tokko y actualiza la colección "captaciones",
// igual que lo hacía la página cuando la abría un administrador.
function enc_(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(enc_) } };
  if (typeof v === 'object') { var f = {}; Object.keys(v).forEach(function (k) { if (v[k] !== undefined) f[k] = enc_(v[k]); }); return { mapValue: { fields: f } }; }
  return { stringValue: String(v) };
}
function normTxt_(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
function tkMon_(c) { c = String(c || '').toUpperCase(); return c === 'ARS' || c === '$' ? '$' : 'U$S'; }
function tkSlim_(p) {
  var ops = (p.operations || []).map(function (o) { var pr = (o.prices || [])[0] || {}; return { op: o.operation_type || '', mon: tkMon_(pr.currency), precio: +pr.price || null }; });
  var fotos = (p.photos || []).slice(), ph = fotos.filter(function (x) { return x.is_front_cover; })[0] || fotos[0] || {}, prod = p.producer || {};
  return { tid: p.id, ref: p.reference_code || '', titulo: p.publication_title || '', dir: p.address || p.real_address || p.fake_address || '', loc: (p.location && (p.location.name || '')) || '', tipo: (p.type && p.type.name) || '', ops: ops,
    prod: prod.name || '', pmail: String(prod.email || '').toLowerCase(), suc: (p.branch && p.branch.name) || '', alta: String(p.created_at || '').slice(0, 10), url: p.public_url || '', foto: ph.thumb || ph.image || '',
    fotos: fotos.sort(function (x, y) { return (y.is_front_cover ? 1 : 0) - (x.is_front_cover ? 1 : 0); }).map(function (x) { return x.image || x.original || x.thumb || ''; }).filter(Boolean).slice(0, 6),
    antig: p.age != null && p.age !== '' && +p.age >= 0 ? +p.age : null, desc: String(p.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500),
    lat: +p.geo_lat || null, lng: +p.geo_long || null, sup: +p.total_surface || +p.roofed_surface || null, supCub: +p.roofed_surface || null, supTot: +p.total_surface || null, amb: +p.room_amount || null, st: p.status != null ? p.status : null };
}
function sincronizarTokko() {
  if (!ufToca_('S')) return;
  var lock = LockService.getScriptLock(); if (!lock.tryLock(5000)) return; try { ufMuestra_(); if (ufHace_() < 180) pedir_(base_() + 'tkdatos/anda?mask.fieldPaths=uf'); } catch (e) { console.warn('Cuenta de la red: ' + e.message); if (UFX_) { lock.releaseLock(); return; } }
  try {
    try { sincronizarTokko_(); } catch (e) { console.error(e); }
    try { sincronizarConsultas_(); } catch (e) { console.error(e); }
  } finally { lock.releaseLock(); }
  var t0 = Date.now(), est = rbPr_().getProperty('rbStD') === avHoy_();
  try { busPublica_(); } catch (e) { console.error(e); }
  try { rbPublica_(); rbTrabaja_(); rbDatos_(); } catch (e) { console.error(e); }   // por si algo aprobado no quedó anotado en la cola
  if (Date.now() - t0 < 60000) ppuVa_();
  if (est && Date.now() - t0 < 60000) try { autLeeTk_(); } catch (e) { console.error(e); }   // con las estadísticas del día ya hechas
  if (Date.now() - t0 < 60000) try { motLeeTk_(); } catch (e) { console.error(e); }
  if (Date.now() - t0 < 90000) try { rbPonerse_(); } catch (e) { console.error(e); }
  if (Date.now() - t0 < 150000) try { pubPasada_(); } catch (e) { console.error(e); }
  if (Date.now() - t0 < 120000) try { cpPasada_(); } catch (e) { console.error(e); rbAnda_('cpE', { t: new Date().toISOString(), e: 'Pasada: ' + String(e.message || e).slice(0, 180) }); }   // la competencia de cada publicada, una vez por día
  try { cpAvisa_(); } catch (e) { console.error(e); }
  try { ceAvisa_(); } catch (e) { console.error(e); }   // lo que se vendió cerca de lo de cada asesor
  if (Date.now() - t0 < 120000) try { brPasada_(); } catch (e) { console.error(e); }   // los números de cada barrio, unas zonas por día
  try { brTrae_(); } catch (e) { console.error(e); }
  if (Date.now() - t0 < 180000) try { bluPasada_(); } catch (e) { console.error(e); }   // los valores de cierre de la red, de BlueSoft, si la oficina lo conectó
  ufSuma_('S'); try { ufCuenta_(); } catch (e) { console.warn('Cuenta de la red: ' + e.message); }
}
function sincronizarTokko_() {
  var conf = doc_(pedir_(base_() + 'ajustes/gestion')), key = String(conf.tokkoKey || '').trim();
  if (!key) { console.log('Sin clave de Tokko'); return; }
  var out = [], full = [], total = null, vi = {}; PUBL_ = [];
  /* entre una página y otra, Tokko puede repetir una propiedad y saltearse otra: se juntan sin repetir y, si falta alguna, se piden de nuevo con páginas de otro tamaño */
  [50, 47].some(function (lim) {
    for (var g = 0, off = 0; g < 80; g++) {
      var r = UF_.fetch('https://www.tokkobroker.com/api/v1/property/?format=json&lang=es_ar&key=' + encodeURIComponent(key) + '&limit=' + lim + '&offset=' + off, { muteHttpExceptions: true });
      if (r.getResponseCode() >= 300) throw new Error('Tokko respondió ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200));
      var d = JSON.parse(r.getContentText()), objs = d.objects || d.results || [];
      if (d.meta && d.meta.total_count != null) total = +d.meta.total_count;
      objs.forEach(function (p) { if (vi[p.id]) return; vi[p.id] = 1; PUBL_.push(p); out.push(tkSlim_(p)); full.push(ficha_(p)); });
      off += objs.length;
      if (!objs.length || (total != null && off >= total) || (!(d.meta && d.meta.next) && objs.length < lim)) break;
    }
    return total == null || out.length >= total;
  });
  try { fichasTodas_(full, conf, key); } catch (e) { console.error(e); }
  // si no cambió nada en Tokko desde la última pasada (y pasaron menos de 6 horas), no se relee la base
  var props = PropertiesService.getScriptProperties(), huella = huella_(JSON.stringify(out) + JSON.stringify(conf.tokkoMap || {}) + Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd'));
  if (props.getProperty('tkHuella') === huella && Date.now() - (+props.getProperty('tkPase') || 0) < 6 * 36e5) { tokkoMarca_(out.length); return; }
  // asesores: por nombre de Tokko asignado a mano, por mail o por nombre
  var mapa = conf.tokkoMap || {}, porMail = {}, porNom = {};
  asesLista_().forEach(function (a) { if (a.mail) porMail[String(a.mail).toLowerCase()] = a.id; var k = normTxt_(a.nombre || a.apodo || ''); if (k && !porNom[k]) porNom[k] = a.id; });
  function aseDe(p) { return mapa[p.prod] || (p.pmail && porMail[p.pmail]) || (p.prod && porNom[normTxt_(p.prod)]) || ''; }
  /* se leen solo las captaciones que cambiaron en Tokko: de las demás se recuerda cómo estaban (V: huella, si está de baja, asesor). Una vez por día se
     repasan todas. Tampoco se toca el documento de las que siguen igual: cada escritura la vuelve a leer cada persona que tenga la página abierta */
  var hoy = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd'), M0 = {}, exist = {}, H = {}; try { M0 = JSON.parse(doc_(pedir_(base_() + 'tkdatos/caps')).j || '{}'); } catch (e) { M0 = {}; }
  var V = M0.v || {}, todo = M0.dia !== hoy || !M0.v; out.forEach(function (p) { if (p.tid != null) H['tk' + p.tid] = huella_(JSON.stringify(p) + '|' + aseDe(p)).slice(0, 8); });
  if (todo) lista_('captaciones').forEach(function (c) { exist[c.id] = c; });
  else {
    var pide = Object.keys(H).filter(function (id) { return !V[id] || V[id][0] !== H[id] || V[id][1]; }), raizC = 'projects/' + PROJECT_ID + '/databases/(default)/documents/captaciones/';
    for (var b = 0; b < pide.length; b += 100) (pedir_(base_().replace(/\/documents\/$/, '/documents:batchGet'), { method: 'post', payload: JSON.stringify({ documents: pide.slice(b, b + 100).map(function (id) { return raizC + id; }) }) }) || []).forEach(function (x) { if (x.found) { var c = doc_(x.found); exist[c.id] = c; } });
  }
  var visto = {}, writes = [], nNew = 0, nUpd = 0, nBaja = 0;
  function opsKey(o) { return (o || []).map(function (x) { return x.op + ':' + x.mon + ':' + (x.precio || 0); }).join('|'); }
  function escribir(id, campos, completo) { var f = {}; Object.keys(campos).forEach(function (k) { f[k] = enc_(campos[k]); }); var w = { update: { name: 'projects/' + PROJECT_ID + '/databases/(default)/documents/captaciones/' + id, fields: f } }; if (!completo) w.updateMask = { fieldPaths: Object.keys(campos).map(function (k) { return '`' + k + '`'; }) }; writes.push(w); }
  out.forEach(function (p) {
    if (p.tid == null) return; var id = 'tk' + p.tid, ex = exist[id], aid = aseDe(p); visto[id] = 1; if (!todo && V[id] && V[id][0] === H[id] && !V[id][1]) return;
    if (!ex) { var n = JSON.parse(JSON.stringify(p)); n.estado = 'activa'; n.primeraVez = hoy; n.ultimaVez = hoy; n.ase = aid; n.precios = [{ f: p.alta || hoy, ops: p.ops }]; escribir(id, n, true); V[id] = [H[id], 0, aid]; nNew++; return; }
    var f = {};
    if (ex.estado === 'baja') { f.estado = 'activa'; f.baja = ''; }
    if (opsKey(ex.ops) !== opsKey(p.ops)) { f.ops = p.ops; f.precios = (ex.precios || []).concat([{ f: hoy, ops: p.ops }]); }
    ['ref', 'titulo', 'dir', 'loc', 'tipo', 'prod', 'pmail', 'suc', 'alta', 'url', 'foto', 'fotos', 'antig', 'desc', 'sup', 'supCub', 'supTot', 'amb', 'st', 'lat', 'lng'].forEach(function (k) { if (JSON.stringify(p[k]) !== JSON.stringify(ex[k] === undefined ? null : ex[k]) && !(p[k] == null && ex[k] == null)) f[k] = p[k]; });
    if (aid && ex.ase !== aid) f.ase = aid;
    V[id] = [H[id], 0, f.ase || ex.ase || ''];
    if (Object.keys(f).length) { f.ultimaVez = hoy; escribir(id, f); nUpd++; }
  });
  if (todo) { var N0 = {}; Object.keys(exist).forEach(function (id) { N0[id] = visto[id] ? V[id] : [(V[id] || [''])[0], exist[id].estado === 'baja' ? 1 : 0, exist[id].ase || aseDe(exist[id])]; }); Object.keys(visto).forEach(function (id) { if (!N0[id]) N0[id] = V[id]; }); V = N0; }
  var activas = Object.keys(V).filter(function (id) { return !V[id][1]; });
  var falta = activas.filter(function (id) { return !visto[id]; });
  if (total != null && out.length < total) { var f0 = []; try { f0 = JSON.parse(props.getProperty('tkFalta') || '[]'); } catch (e) {} props.setProperty('tkFalta', JSON.stringify(falta.slice(0, 200))); falta = falta.filter(function (id) { return f0.indexOf(id) >= 0; }); }   /* Tokko entregó de menos: se da de baja recién si falta dos veces seguidas */
  if (out.length >= Math.max(1, activas.length * 0.5)) falta.forEach(function (id) { escribir(id, { estado: 'baja', baja: hoy, ase: V[id][2] || '' }); V[id] = [V[id][0], 1, V[id][2] || '']; nBaja++; });
  for (var i = 0; i < writes.length; i += 400) pedir_(base_().replace(/\/documents\/$/, '/documents:commit'), { method: 'post', payload: JSON.stringify({ writes: writes.slice(i, i + 400) }) });
  pedir_(base_() + 'tkdatos/caps', { method: 'patch', payload: JSON.stringify({ fields: { j: { stringValue: JSON.stringify({ dia: hoy, v: V }) }, t: { stringValue: new Date().toISOString() } } }) });
  tokkoMarca_(out.length);
  props.setProperties({ tkHuella: huella, tkPase: String(Date.now()) });
  console.log('Tokko: ' + out.length + ' propiedades (Tokko informa ' + total + ') · ' + nNew + ' nuevas · ' + nUpd + ' actualizadas · ' + nBaja + ' bajas');
}
/* Copia de cada ficha, para que su asesor la cambie desde el portal. Va sin los datos internos ni los del dueño.
   Se escribe solo la que cambió, y solo si la oficina habilitó la carga para los asesores. Las publicadas ya vienen en cada pasada; las que
   están en tasación, reservadas o dadas de baja en el último año se leen junto con el índice de consultas: una vez por hora, o cuando entra
   o sale una publicada. */
function fichasTodas_(full, conf, key) {
  if (!conf.cargaAse || !full.length) return;
  var pr = PropertiesService.getScriptProperties(), c = CacheService.getScriptCache(), v = huella_(full.map(function (p) { return p.id; }).sort().join());
  if (pr.getProperty('tkFichasV') !== v) c.remove('tkIndice');
  if (c.get('tkIndice')) { fichas_(full, conf, true); return; }
  var esta = {}; full.forEach(function (p) { esta[p.id] = 1; });
  var otras = tkTodas_(key).filter(function (p) { var s = +p.status; return !esta[p.id] && s !== 2 && (s !== 4 || Date.now() - new Date(p.deleted_at || 0).getTime() < 370 * 864e5); }).map(ficha_);
  fichas_(full.concat(otras), conf); pr.setProperty('tkFichasV', v);
}
/* todas las propiedades de la oficina, en cualquier estado (se piden una sola vez por pasada). Las páginas de Tokko pueden repetir una y saltearse otra: se
   juntan sin repetir, se suman las publicadas (PUBL_, que ya vinieron en esta pasada, o se piden) y, si todavía falta alguna, se piden con páginas de otro tamaño */
var TODAS_ = null, PUBL_ = null;
function tkTodas_(key) {
  if (TODAS_) return TODAS_;
  var tipos = []; for (var t = 1; t <= 40; t++) tipos.push(t);
  var data = encodeURIComponent(JSON.stringify({ with_custom_tags: [], current_localization_id: 0, current_localization_type: 'country', price_from: 0, price_to: 999999999999, operation_types: [1, 2, 3], property_types: tipos, currency: 'ANY', filters: [], only_available: false, append_available: 'checked' }));
  var P = [], M = {}, tot = null;
  function suma(L) { L.forEach(function (p) { if (p && p.id != null && !M[p.id]) { M[p.id] = 1; P.push(p); } }); }
  function pide(ruta, lim) { for (var i = 0, off = 0; i < 60; i++) { var d = tkGet_(key, ruta + 'limit=' + lim + '&offset=' + off), o = d.objects || []; if (/search/.test(ruta) && d.meta && d.meta.total_count != null) tot = +d.meta.total_count; suma(o); off += o.length; if (o.length < lim) break; } }
  pide('property/search/?data=' + data + '&', 50); if (PUBL_) suma(PUBL_);
  if (tot != null && P.length < tot && !PUBL_) pide('property/?', 50);
  if (tot != null && P.length < tot) pide('property/search/?data=' + data + '&', 47);
  if (tot != null && P.length < tot) console.warn('Tokko dice que hay ' + tot + ' propiedades y entregó ' + P.length);
  return (TODAS_ = P);
}
var FICHA_K_ = ['id', 'reference_code', 'status', 'deleted_at', 'address', 'real_address', 'fake_address', 'floor', 'apartment_door', 'address_complement', 'lot_number', 'age', 'room_amount', 'suite_amount', 'bathroom_amount', 'toilet_amount', 'parking_lot_amount', 'floors_amount', 'appartments_per_floor', 'roofed_surface', 'semiroofed_surface', 'unroofed_surface', 'total_surface', 'surface', 'front_measure', 'depth_measure', 'zonification', 'expenses', 'property_condition', 'situation', 'orientation', 'disposition', 'credit_eligible', 'publication_title', 'public_url'];
function ficha_(p) {
  var o = {}, z = p.location || {}, pr = p.producer || {}; FICHA_K_.forEach(function (k) { if (p[k] !== undefined && p[k] !== null && p[k] !== '') o[k] = p[k]; });
  o.description_only = p.description_only || p.rich_description || p.description || ''; o.type = { id: (p.type || {}).id }; o.location = { id: z.id, name: z.name || '', full_location: z.full_location || '' }; o.producer = { id: pr.id, name: pr.name || '' }; o._m = String(pr.email || '').toLowerCase();
  o.operations = (p.operations || []).map(function (x) { return { operation_id: x.operation_id, operation_type: x.operation_type, prices: (x.prices || []).map(function (y) { return { currency: y.currency, price: y.price, is_promotional: !!y.is_promotional }; }) }; });
  o.tags = (p.tags || []).map(function (t) { return { id: t.id, name: t.name }; }).sort(function (a, b) { return a.id - b.id; }); o.photos = (p.photos || []).map(function (f) { return { image: f.image || f.original, thumb: f.thumb, is_blueprint: !!f.is_blueprint, order: f.order }; }).sort(function (a, b) { return (a.is_blueprint - b.is_blueprint) || (a.order - b.order); });
  o.videos = (p.videos || []).map(function (v) { return { id: v.id, provider: v.provider, video_id: v.video_id, url: v.url || v.player_url || '' }; }); return o;
}
/* parcial: llegaron solo las publicadas; las demás quedan como están */
function fichas_(L, conf, parcial) {
  if (!conf.cargaAse || !L.length) return;
  var pr = PropertiesService.getScriptProperties(), km = parcial ? 'tkFichasP' : 'tkFichas', marca = huella_(JSON.stringify(L.map(function (p) { return [p.id, p.deleted_at, p.producer.id]; })) + JSON.stringify(conf.tokkoMap || {}) + Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd')); if (pr.getProperty(km) === marca) return;
  var V = {}; try { V = JSON.parse(doc_(pedir_(base_() + 'tkdatos/fichas')).j || '{}'); } catch (e) { V = {}; }
  var mapa = conf.tokkoMap || {}, porMail = {}, porNom = {}, N = {}, W = [], t = new Date().toISOString(), raiz = 'projects/' + PROJECT_ID + '/databases/(default)/documents/tkfichas/';
  asesLista_().forEach(function (a) { if (a.mail) porMail[String(a.mail).toLowerCase()] = a.id; var k = normTxt_(a.nombre || a.apodo || ''); if (k && !porNom[k]) porNom[k] = a.id; });
  L.forEach(function (p) {
    var ase = mapa[p.producer.name] || (p._m && porMail[p._m]) || (p.producer.name && porNom[normTxt_(p.producer.name)]) || ''; if (!ase) return; delete p._m;
    var js = JSON.stringify(p), h = huella_(js).slice(0, 8) + ase + '.'; N[p.id] = h; if (V[p.id] === h) return;
    W.push({ update: { name: raiz + p.id, fields: { ase: { stringValue: ase }, t: { stringValue: t }, st: { integerValue: String(+p.status || 0) }, j: { stringValue: js } } } });
  });
  if (!parcial && Object.keys(N).length >= Object.keys(V).length * 0.5) Object.keys(V).forEach(function (id) { if (!N[id]) W.push({ delete: raiz + id }); }); else Object.keys(V).forEach(function (id) { if (!N[id]) N[id] = V[id]; });
  for (var i = 0; i < W.length; i += 40) pedir_(base_().replace(/\/documents\/$/, '/documents:commit'), { method: 'post', payload: JSON.stringify({ writes: W.slice(i, i + 40) }) });
  if (W.length) pedir_(base_() + 'tkdatos/fichas', { method: 'patch', payload: JSON.stringify({ fields: { j: { stringValue: JSON.stringify(N) }, t: { stringValue: t } } }) });
  pr.setProperty(km, marca); if (W.length) console.log('Fichas para los asesores: ' + W.length + ' actualizadas de ' + Object.keys(N).length);
}
function tokkoMarca_(n) {
  pedir_(base_() + 'ajustes/gestion?updateMask.fieldPaths=tokkoT&updateMask.fieldPaths=tokkoN', { method: 'patch', payload: JSON.stringify({ fields: { tokkoT: { stringValue: new Date().toISOString() }, tokkoN: { integerValue: String(n) } } }) });
}
function huella_(txt) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, txt, Utilities.Charset.UTF_8)); }

/* ======================= Consultas de Tokko (cada 10 minutos) ======================= */
// Cada consulta de los portales entra a Tokko como un contacto. Acá se leen los contactos nuevos, se deduce por qué
// propiedad preguntaron (agente + operación + zona + tipo) y se guardan por mes y asesor en la colección "consultas":
// un documento por mes y asesor, con un renglón (texto JSON) por contacto. Los propietarios y los contactos cargados a mano no entran.
var ZONA_AR_ = 'America/Argentina/Buenos_Aires';
function tkGet_(key, ruta) {
  var url = 'https://www.tokkobroker.com/api/v1/' + ruta + (ruta.indexOf('?') < 0 ? '?' : '&') + 'format=json&lang=es_ar&key=' + encodeURIComponent(key);
  for (var i = 0; i < 3; i++) {
    var r = UF_.fetch(url, { muteHttpExceptions: true }), c = r.getResponseCode();
    if (c < 300) return JSON.parse(r.getContentText());
    if (c === 401 || c === 403) break;
    Utilities.sleep(1200 * (i + 1));
  }
  throw new Error('Tokko respondió ' + c + ' en ' + ruta.split('?')[0]);
}
function tkTipo_(s) {
  s = normTxt_(s);
  return /monoamb|depart|loft|duplex/.test(s) ? 'depto' : /^ph\b/.test(s) ? 'ph' : /casa|chalet|quinta/.test(s) ? 'casa' : /local/.test(s) ? 'local' : /oficina/.test(s) ? 'oficina' : /terreno|lote/.test(s) ? 'terreno' : /cochera|garage/.test(s) ? 'cochera' : /galpon|deposito|nave/.test(s) ? 'galpon' : /fondo de com/.test(s) ? 'fondo' : '';
}
/* índice de TODAS las propiedades (también reservadas, no disponibles y en tasación) y de los asesores; se rehace cada hora */
function tkIndice_(key, conf) {
  var c = CacheService.getScriptCache(), g = c.get('tkIndice'); if (g) { g = JSON.parse(g); if ((g.v || '') === (conf.tkIxT || '')) return g; }   /* tkIxT cambia cuando la oficina pasa una propiedad a otro asesor: se rehace */
  var P = tkTodas_(key), est = {}, props = P.map(function (p) {
    var z = [p.location && p.location.name].concat(String((p.location && p.location.full_location) || '').split('|')).map(normTxt_).filter(function (x, k, L) { return x && L.indexOf(x) === k; });
    est[p.id] = +p.status || 0;
    return { i: p.id, s: +p.status || 0, a: [p.producer && p.producer.id, p.lead_receiver_user && p.lead_receiver_user.id].filter(function (x, k, L) { return x && L.indexOf(x) === k; }), o: (p.operations || []).map(function (x) { return normTxt_(x.operation_type).slice(0, 6); }), z: z, t: tkTipo_(p.type && p.type.name), d: String(p.address || p.real_address || p.fake_address || p.publication_title || '').slice(0, 60) };
  });
  var ase = { mail: {}, nom: {}, map: conf.tokkoMap || {} };
  asesLista_().forEach(function (a) { if (a.mail) ase.mail[String(a.mail).toLowerCase()] = a.id; [a.nombre, a.apodo].forEach(function (n) { var k = normTxt_(n || ''); if (k && !ase.nom[k]) ase.nom[k] = a.id; }); });
  tkDeQuien_(P, props, ase);
  try { propis_(P, ase); } catch (e) { console.warn('Propietarios: ' + e.message); }
  try { bajasTk_(P, ase, conf); } catch (e) { console.warn('Bajas de Tokko: ' + e.message); }
  try { dirsTk_(P); } catch (e) { console.warn('Direcciones: ' + e.message); }
  var ix = { p: props, a: ase, v: conf.tkIxT || '' };
  try { c.put('tkIndice', JSON.stringify(ix), 3600); } catch (e) { console.warn('Índice sin caché: ' + e.message); }
  // estado de cada propiedad en Tokko (1 tasación, 2 disponible, 3 reservada, 4 no disponible): lo usa la carga de propiedades
  var js = JSON.stringify(est), pr = PropertiesService.getScriptProperties(), h = huella_(js);
  // la fecha se actualiza siempre: así la plataforma sabe que una ficha que no figura en la lista se borró en Tokko
  var cambio = pr.getProperty('tkEstados') !== h, campos = { t: { stringValue: new Date().toISOString() } }; if (cambio) campos.j = { stringValue: js };
  pedir_(base_() + 'tkdatos/estados?' + Object.keys(campos).map(function (k) { return 'updateMask.fieldPaths=' + k; }).join('&'), { method: 'patch', payload: JSON.stringify({ fields: campos }) }); if (cambio) pr.setProperty('tkEstados', h);
  return ix;
}
/* La dirección real de cada propiedad, que en los avisos va redondeada: la usa solo la oficina, para encontrar la captación de cada reserva y de cada cierre
   (62_unir.js). Y cuáles no disponibles falta mirar para saber el motivo (motLeeTk_, en Tokko.gs): id y cuándo se tocó. Se escribe solo si cambió algo */
function dirsTk_(P) {
  var pr = PropertiesService.getScriptProperties(), D = {}, Q = {}; P.forEach(function (p) { var d = String(p.real_address || '').replace(/\s+/g, ' ').trim(); if (d && d !== String(p.address || '').replace(/\s+/g, ' ').trim()) D[p.id] = d.slice(0, 120); if (+p.status === 4) Q[p.id] = String(p.deleted_at || '').slice(0, 10); });
  var js = JSON.stringify(D), h = huella_(js); if (P.length && pr.getProperty('tkDirs') !== h) { pedir_(base_() + 'tkdatos/dirs', { method: 'patch', payload: JSON.stringify({ fields: { j: { stringValue: js }, t: { stringValue: new Date().toISOString() } } }) }); pr.setProperty('tkDirs', h); }
  var V = null, h2 = huella_(JSON.stringify(Q)); if (pr.getProperty('tkMotH') === h2) return; try { V = motivosTk_(); } catch (e) { return; }
  var F = Object.keys(Q).filter(function (i) { return !V[i] || V[i].d !== Q[i]; }).sort(function (a, b) { return Q[a] < Q[b] ? 1 : -1; }); CacheService.getScriptCache().put('tkMotQ', JSON.stringify(F.map(function (i) { return [+i, Q[i]]; })), 21600); if (!F.length) pr.setProperty('tkMotH', h2);
}
function motivosTk_() { try { return JSON.parse(doc_(pedir_(base_() + 'tkdatos/motivos')).j || '{}'); } catch (e) { if (/NOT_FOUND|not found/i.test(e.message)) return {}; throw e; } }
/* Las no disponibles que salieron de los portales antes de que existiera la plataforma (y las que en Tokko están «Reservada»: tampoco las informa como publicadas): entran al histórico de captaciones, una sola vez. Nunca pisa ni
   revive una que ya está: solo crea las que faltan. Tokko no dice cuándo se dio de baja cada una, solo la última vez que se tocó la ficha (deleted_at): por
   eso la fecha queda marcada como aproximada (tkB, igual a «baja»). Si no hay ninguna nueva no toca la base. Las que ya se miraron quedan en tkdatos/bajas:
   si alguien borra una del histórico, no vuelve. Al terminar deja en los ajustes desde cuándo hay registro completo (capDesde). */
function bajasTk_(P, A, conf) {
  var L = P.filter(function (p) { return (+p.status === 4 || +p.status === 3) && (p.operations || []).length; }), desde = tkDesde_(P), pr = PropertiesService.getScriptProperties(), h = huella_(L.map(function (p) { return p.id; }).sort().join());
  if (!P.length || (pr.getProperty('tkBajas') === h && conf.capDesde)) return;
  function lee(d) { try { return JSON.parse(doc_(pedir_(base_() + 'tkdatos/' + d)).j || '{}'); } catch (e) { if (/NOT_FOUND|not found/i.test(e.message)) return {}; throw e; } }
  var vistas = lee('bajas').v || {}, V = lee('caps').v || {}, raiz = 'projects/' + PROJECT_ID + '/databases/(default)/documents/captaciones/tk', url = base_().replace(/\/documents\/$/, '/documents:'), hoy = Utilities.formatDate(new Date(), ZONA_AR_, 'yyyy-MM-dd'), n = 0;
  var F = L.filter(function (p) { return !vistas[p.id] && !V['tk' + p.id]; });
  for (var i = 0; i < F.length; i += 100) {
    var T = F.slice(i, i + 100), hay = {}, W = [];
    (pedir_(url + 'batchGet', { method: 'post', payload: JSON.stringify({ documents: T.map(function (p) { return raiz + p.id; }), mask: { fieldPaths: ['estado'] } }) }) || []).forEach(function (x) { if (x.found) hay[x.found.name.split('/tk').pop()] = 1; });
    T.forEach(function (p) {
      if (hay[p.id]) return; var c = tkSlim_(p), al = c.alta || hoy, b = String(p.deleted_at || '').slice(0, 10) || al, f = {}; if (b < al) b = al; if (b > hoy) b = hoy;
      Object.assign(c, { estado: 'baja', baja: b, tkB: b, primeraVez: al, ultimaVez: hoy, ase: tkAse_(p.producer, A), precios: [{ f: al, ops: c.ops }] });
      Object.keys(c).forEach(function (k) { f[k] = enc_(c[k]); }); W.push({ update: { name: raiz + p.id, fields: f }, currentDocument: { exists: false } });
    });
    if (W.length) pedir_(url + 'commit', { method: 'post', payload: JSON.stringify({ writes: W }) }); n += W.length;
  }
  L.forEach(function (p) { vistas[p.id] = 1; });
  pedir_(base_() + 'tkdatos/bajas', { method: 'patch', payload: JSON.stringify({ fields: { j: { stringValue: JSON.stringify({ v: vistas }) }, t: { stringValue: new Date().toISOString() } } }) });
  if (!conf.capDesde && desde) { pedir_(base_() + 'ajustes/gestion?updateMask.fieldPaths=capDesde', { method: 'patch', payload: JSON.stringify({ fields: { capDesde: { stringValue: desde } } }) }); conf.capDesde = desde; }
  pr.setProperty('tkBajas', h); if (n) console.log('Histórico: ' + n + ' no disponibles traídas de Tokko');
}
/* cuándo empezó la oficina con Tokko: el primer día desde el que se cargaron varias en un mes. Así una ficha suelta de prueba, muy anterior, no corre la fecha */
function tkDesde_(P) {
  var D = P.filter(function (p) { return +p.status !== 1; }).map(function (p) { return String(p.created_at || '').slice(0, 10); }).filter(function (d) { return /^20\d\d-\d\d-\d\d$/.test(d); }).sort(), min = Math.max(2, Math.min(5, Math.ceil(D.length * 0.05)));
  for (var i = 0; i < D.length; i++) { var h = new Date(new Date(D[i] + 'T12:00:00Z').getTime() + 30 * 864e5).toISOString().slice(0, 10); if (D[i + min - 1] && D[i + min - 1] < h) return D[i]; } return D[0] || '';
}
/* De quién es cada propiedad (q): del asesor que figura en Tokko, si sigue en la oficina. Cuando un asesor se va, Tokko la deja a nombre de
   otra persona: ahí vale a quién se la pasó la oficina desde la plataforma, o quién la tenía si sigue activo. */
function tkDeQuien_(P, props, A) {
  var viva = {}, sin = []; asesLista_().forEach(function (a) { if (a.activo !== false) viva[a.id] = 1; });
  P.forEach(function (p, i) { var a = tkAse_(p.producer, A); if (viva[a]) props[i].q = a; else if (+p.status === 2 || +p.status === 3) sin.push([props[i], (p.producer && p.producer.name) || '']); });
  if (!sin.length) return;
  try {
    var pre = 'projects/' + PROJECT_ID + '/databases/(default)/documents/captaciones/tk', D = {};
    var r = pedir_(base_().replace(/\/documents\/$/, '/documents:batchGet'), { method: 'post', payload: JSON.stringify({ documents: sin.map(function (x) { return pre + x[0].i; }), mask: { fieldPaths: ['ase', 'aseM'] } }) });
    (r || []).forEach(function (x) { if (x.found) D[x.found.name.split('/tk').pop()] = doc_(x.found); });
    sin.forEach(function (x) { var d = D[x[0].i] || {}, m = d.aseM && d.aseM.prod === x[1] ? d.aseM : null; if (m ? viva[m.a] : viva[d.ase]) x[0].q = m ? m.a : d.ase; });
  } catch (e) { console.warn('Propiedades sin asesor: ' + e.message); }
}
function tkAse_(ag, A) { if (!ag) return ''; return A.map[ag.name] || (ag.email && A.mail[String(ag.email).toLowerCase()]) || A.nom[normTxt_(ag.name)] || ''; }
var ZONA_GEN_ = /^(argentina|capital federal|g\.?b\.?a)/;
function tkDeduce_(c, ix, zonas) {
  if (!c.agent) return [];
  var T = (c.tags || []).map(function (t) { return String(t.name || ''); }), op = [], z = [], ty = [];
  T.forEach(function (t) {
    var n = normTxt_(t); if (/^(venta|alquiler)/.test(n)) op.push(n.slice(0, 6));
    t.split('|').forEach(function (q) { var m = normTxt_(q); if (zonas[m] && !ZONA_GEN_.test(m) && z.indexOf(m) < 0) z.push(m); });
    var k = tkTipo_(t); if (k && ty.indexOf(k) < 0) ty.push(k);
  });
  var L = ix.p.filter(function (p) { return p.s !== 1 && p.a.indexOf(c.agent.id) >= 0; });
  if (op.length) L = L.filter(function (p) { return p.o.some(function (x) { return op.indexOf(x) >= 0; }); });
  if (!z.length) return L.length === 1 ? L : [];
  L = L.filter(function (p) { return p.z.some(function (x) { return z.indexOf(x) >= 0; }); });
  if (ty.length) L = L.filter(function (p) { return !p.t || ty.indexOf(p.t) >= 0; });
  if (L.length > 1) { var disp = L.filter(function (p) { return p.s === 2; }); if (disp.length) L = disp; }
  return L;
}
/* un contacto de Tokko → renglón de consulta (o null si no es una consulta) */
function tkConsulta_(c, ix, zonas) {
  if (!c || c.is_owner) return null;
  var T = c.tags || [], por = T.filter(function (t) { return t.group_name === 'Origen de contacto'; }).map(function (t) { return t.name; }), nombres = T.map(function (t) { return normTxt_(t.name); });
  if (!por.length && nombres.indexOf('web') < 0) return null;
  var f = new Date(String(c.created_at).slice(0, 19) + 'Z'), fl = Utilities.formatDate(f, ZONA_AR_, "yyyy-MM-dd'T'HH:mm"), L = tkDeduce_(c, ix, zonas);
  var x = { n: String(c.name || '').slice(0, 60), t: String(c.cellphone || c.phone || c.other_phone || '').slice(0, 30), m: String(c.email || c.other_email || '').slice(0, 80), f: fl, p: por, st: c.lead_status || '', ag: (c.agent && c.agent.name) || '' };
  if (nombres.indexOf('contacto por whatsapp') >= 0) x.w = 1; if (nombres.indexOf('vio telefono') >= 0) x.v = 1;
  T.forEach(function (t) { var n = normTxt_(t.name); if (/^(venta|alquiler)/.test(n) && !x.op) x.op = t.name; else if (tkTipo_(t.name) && !x.ty) x.ty = t.name; else String(t.name).split('|').forEach(function (q) { var m = normTxt_(q); if (zonas[m] && !ZONA_GEN_.test(m) && !x.z) x.z = q.trim(); }); });
  if (L.length === 1) { x.tid = L[0].i; x.d = L[0].d; } else if (L.length > 1 && L.length < 7) x.c = L.map(function (p) { return p.i; });
  Object.keys(x).forEach(function (k) { if (x[k] === '' || (Array.isArray(x[k]) && !x[k].length)) delete x[k]; });
  // la consulta es del asesor de la propiedad; si no se sabe cuál es, del que figura en Tokko con ese contacto
  var Q = {}; L.forEach(function (p) { Q[p.q || ''] = 1; }); Q = Object.keys(Q);
  var ase = (Q.length === 1 && Q[0]) || tkAse_(c.agent, ix.a);
  /* cuando alguien que ya había consultado vuelve a consultar, Tokko no crea otro contacto: lo deja otra vez en «Pendiente contactar» y le cambia la fecha */
  var u = new Date(String(c.deleted_at || '').slice(0, 19) + 'Z'), vu = /^pendiente contactar$/i.test(c.lead_status || '') && u - f > 6e5 ? Utilities.formatDate(u, ZONA_AR_, "yyyy-MM-dd'T'HH:mm") : '';
  return { ase: ase, vu: vu, x: x };
}
/* anota los contactos en los documentos que les tocan. V: lo ya guardado { contacto: [huella, documento, propiedad, [veces que volvió]] } */
function tkAnota_(L, V, ix, zonas, D) {
  var n = 0;
  L.forEach(function (c) {
    var r = tkConsulta_(c, ix, zonas); if (!r) return;
    var id = String(c.id), prev = V[id], x = r.x, R = (prev && prev[3]) || [], ult = R.length ? R[R.length - 1] : x.f;
    // si antes se había deducido la propiedad y ahora no (cambió o se borró en Tokko), se mantiene la que ya estaba
    if (prev && prev[2] && !x.tid) { x.tid = prev[2]; delete x.c; if (!r.ase) { var pq = ix.p.filter(function (p) { return p.i === x.tid; })[0]; r.ase = (pq && pq.q) || ''; } }
    if (r.vu && new Date(r.vu + ':00Z') - new Date(ult + ':00Z') > 6e5) R = R.concat([r.vu]).slice(-6);
    if (R.length) x.r = R;
    var mes = (R.length ? R[R.length - 1] : x.f).slice(0, 7), doc = mes + '_' + (r.ase || 'sin'), js = JSON.stringify(x), h = huella_(js).slice(0, 8);
    if (prev && prev[0] === h && prev[1] === doc) return;
    if (!prev || R.length > ((prev[3] || []).length)) (D._av = D._av || []).push({ x: x, v: !!prev, id: id, ase: r.ase });
    n++; var o = D[doc] = D[doc] || { ase: r.ase, mes: mes, set: {}, del: [] }; o.set[id] = js;
    if (prev && prev[1] !== doc) { var Qd = D[prev[1]] = D[prev[1]] || { ase: prev[1].slice(8) === 'sin' ? '' : prev[1].slice(8), mes: prev[1].slice(0, 7), set: {}, del: [] }; Qd.del.push(id); }
    V[id] = R.length ? [h, doc, x.tid || 0, R] : x.tid ? [h, doc, x.tid] : [h, doc];
    prev ? D._upd = (D._upd || 0) + 1 : D._new = (D._new || 0) + 1;
  });
  return n;
}
function tkGuarda_(D, t) {
  var W = Object.keys(D).filter(function (id) { return id.charAt(0) !== '_'; }).map(function (id) {
    var d = D[id], f = {}, mask = ['ase', 'mes', 't'];
    Object.keys(d.set).forEach(function (k) { f[k] = { stringValue: d.set[k] }; mask.push('i.`' + k + '`'); });
    d.del.forEach(function (k) { if (!f[k]) mask.push('i.`' + k + '`'); });
    return { update: { name: 'projects/' + PROJECT_ID + '/databases/(default)/documents/consultas/' + id, fields: { ase: { stringValue: d.ase }, mes: { stringValue: d.mes }, t: { stringValue: t }, i: { mapValue: { fields: f } } } }, updateMask: { fieldPaths: mask } };
  });
  for (var i = 0; i < W.length; i += 20) pedir_(base_().replace(/\/documents\/$/, '/documents:commit'), { method: 'post', payload: JSON.stringify({ writes: W.slice(i, i + 20) }) });
  return W.length;
}
function tkZonas_(ix) { var z = {}; ix.p.forEach(function (p) { p.z.forEach(function (q) { z[q] = 1; }); }); return z; }
/* Consultas casi al instante: cada minuto se le pregunta a Tokko por los últimos contactos que cambiaron. Si no hay nada nuevo, termina ahí:
   un solo pedido, sin tocar la base. De madrugada pregunta cada 10 minutos. Google da una hora y media de uso por día para todas las tareas
   de esta cuenta: si esta ya gastó más de 35 minutos, baja a una vez cada 5 para no dejar sin tiempo a los avisos y los mails. */
function consultasNuevas() {
  var t0 = Date.now(), c = CacheService.getScriptCache(), ya = new Date(), h = +Utilities.formatDate(ya, ZONA_AR_, 'H'), m = ya.getMinutes(), kg = 'tkGasto' + Utilities.formatDate(ya, ZONA_AR_, 'yyyyMMdd'), gasto = +c.get(kg) || 0, cola = null;
  if ((h < 7 && m % 10) || (gasto > 22e5 && m % 5) || !ufToca_('C')) return;
  try {
    var key = c.get('tkClave'); if (!key) { key = String(doc_(pedir_(base_() + 'ajustes/gestion')).tokkoKey || '').trim(); if (!key) return; c.put('tkClave', key, 21600); }
    /* los dos pedidos salen juntos: las consultas nuevas y lo que la plataforma dejó anotado para hacer ya. Cerca del tope del día van de a uno, primero las consultas: juntos, si no hay lugar para los dos no sale ninguno */
    var qc = 'https://www.tokkobroker.com/api/v1/contact/?order_by=-deleted_at&limit=20&format=json&lang=es_ar&key=' + encodeURIComponent(key), junto = ufHace_() >= 180, RR = junto ? UF_.fetchAll([{ url: qc, muteHttpExceptions: true }, colaPedido_()]) : [UF_.fetch(qc, { muteHttpExceptions: true })]; cola = RR[1];
    consultasMinuto_(RR[0], key, c, ya);
    if (!junto) { var qo = colaPedido_(), qu = qo.url; delete qo.url; cola = UF_.fetch(qu, qo); }
  } catch (e) { console.warn('Consultas al instante: ' + e.message); }
  finally { c.put(kg, String(gasto + Date.now() - t0 + 200), 21600); }
  if (UFX_) return ufSuma_('C');
  if (cola) colaHace_(cola);
  try { rbFalta_(); } catch (e) { console.warn('Detalle de consultas: ' + e.message); }
  try { avMinuto_(); } catch (e) { console.warn('Avisos: ' + e.message); }
  ufSuma_('C');
}
function consultasMinuto_(r, key, c, ya) {
  var cod = r.getResponseCode(); if (cod >= 300) { if (cod === 401 || cod === 403) c.remove('tkClave'); return; }
  var L = JSON.parse(r.getContentText()).objects || [], pr = PropertiesService.getScriptProperties(), marca = c.get('tkMarca') || pr.getProperty('tkMarca') || ''; if (!L.length) return;
  function sello(o) { return String(o.deleted_at || o.created_at).slice(0, 19) + '|' + o.id; }
  var N = L.filter(function (o) { return sello(o) > marca; }), nueva = sello(L[0]), viejo = new Date(ya - 75 * 864e5).toISOString().slice(0, 19); if (!N.length) { c.put('tkMarca', marca, 21600); return; }
  if (marca) {
    var av = null, lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return;   /* la pasada larga está trabajando: se intenta de nuevo en un minuto */
    try {
      var conf = doc_(pedir_(base_() + 'ajustes/gestion')), est = {}; try { est = JSON.parse(doc_(pedir_(base_() + 'tkdatos/sync')).j || '{}'); } catch (e) { est = {}; }
      if (est.v && !est.bf) {
        var ix = tkIndice_(key, conf), D = {}, t = new Date().toISOString(), n = tkAnota_(N.filter(function (o) { return String(o.created_at) > viejo || /^pendiente contactar$/i.test(o.lead_status || ''); }), est.v, ix, tkZonas_(ix), D);
        if (n) { rbDetalle_(D._av, est.v, ix); tkGuarda_(D, t); pedir_(base_() + 'tkdatos/sync', { method: 'patch', payload: JSON.stringify({ fields: { j: { stringValue: JSON.stringify(est) }, t: { stringValue: t } } }) }); console.log('Consultas al instante: ' + (D._new || 0) + ' nuevas · ' + (D._upd || 0) + ' actualizadas'); av = D._av; }
      }
    } finally { lock.releaseLock(); }
    try { avConsultas_(av); } catch (e) { console.warn('Aviso de consultas: ' + e.message); }
  }
  c.put('tkMarca', nueva, 21600); pr.setProperty('tkMarca', nueva);
}
function sincronizarConsultas_() {
  var t0 = Date.now(), conf = doc_(pedir_(base_() + 'ajustes/gestion')), key = String(conf.tokkoKey || '').trim(); if (!key) return;
  var ahora = new Date(), hora = +Utilities.formatDate(ahora, ZONA_AR_, 'H'), hoy = Utilities.formatDate(ahora, ZONA_AR_, 'yyyy-MM-dd');
  // lo ya guardado: { contacto: [huella, documento] } de los últimos 75 días
  var est = {}; try { est = JSON.parse(doc_(pedir_(base_() + 'tkdatos/sync')).j || '{}'); } catch (e) { est = {}; }
  var antes = JSON.stringify(est), V = est.v || {}, nuevo = !est.v;
  // cuánto revisar: siempre lo último; cada hora, dos semanas; una vez por día, 75 días. La primera vez, todo el historial.
  var dias = nuevo || est.bf ? 9999 : est.dia !== hoy && hora >= 3 ? 75 : Date.now() - (est.h || 0) > 55 * 6e4 ? 14 : 0;
  var fijo = conf.tkIxT && est.ix !== conf.tkIxT; if (fijo && dias < 35) dias = 35;   // la oficina pasó una propiedad a otro asesor: sus consultas del último mes van con ella
  var corte = Utilities.formatDate(new Date(Date.now() - Math.min(dias, 3000) * 864e5), 'UTC', "yyyy-MM-dd'T'HH:mm:ss");
  var ix = tkIndice_(key, conf), zonas = tkZonas_(ix);
  var off = dias === 9999 ? (est.bf || 0) : 0, D = {}, fin = false, vistos = 0;
  for (var g = 0; g < 80; g++) {
    if (Date.now() - t0 > 150000) break;
    var d = tkGet_(key, 'contact/?order_by=-created_at&limit=50&offset=' + off), L = d.objects || []; if (!L.length) { fin = true; break; }
    var alguno = tkAnota_(L, V, ix, zonas, D) > 0; vistos += L.length; off += L.length;
    if (L.length < 50) { fin = true; break; }
    if (dias !== 9999 && String(L[L.length - 1].created_at) < corte && (dias || !alguno)) { fin = true; break; }
    if (dias === 0 && !alguno) { fin = true; break; }
  }
  if (dias !== 9999 && D._av) rbDetalle_(D._av, V, ix);
  var t = new Date().toISOString(), nDoc = tkGuarda_(D, t);
  if (dias !== 9999) try { avConsultas_(D._av); } catch (e) { console.warn('Aviso de consultas: ' + e.message); }
  // se recuerda lo de los últimos 75 días (lo anterior ya no se vuelve a revisar)
  var lim = Utilities.formatDate(new Date(Date.now() - 80 * 864e5), ZONA_AR_, 'yyyy-MM'); Object.keys(V).forEach(function (k) { if (V[k][1].slice(0, 7) < lim) delete V[k]; });
  est.v = V; if (fijo) est.ix = conf.tkIxT; if (dias === 9999) est.bf = fin ? 0 : off; if (dias >= 14) est.h = Date.now(); if (dias >= 75) est.dia = hoy;
  if (JSON.stringify(est) !== antes) pedir_(base_() + 'tkdatos/sync', { method: 'patch', payload: JSON.stringify({ fields: { j: { stringValue: JSON.stringify(est) }, t: { stringValue: t } } }) });
  if (nDoc || dias) console.log('Consultas: ' + vistos + ' contactos revisados · ' + (D._new || 0) + ' nuevas · ' + (D._upd || 0) + ' actualizadas · ' + nDoc + ' documentos · ' + Math.round((Date.now() - t0) / 1000) + ' s' + (est.bf ? ' · sigue en la próxima pasada desde ' + est.bf : ''));
}
/** Para volver a leer todas las consultas desde cero (no borra nada: las vuelve a escribir). */
function releerConsultas() { try { pedir_(base_() + 'tkdatos/sync', { method: 'delete' }); } catch (e) {} CacheService.getScriptCache().remove('tkIndice'); sincronizarConsultas_(); }

/** Para revisar a mano: escribí parte de la dirección y mirá el registro de ejecución. */
function buscarEnTokko() {
  var texto = 'italia 461';
  var conf = doc_(pedir_(base_() + 'ajustes/gestion')), key = String(conf.tokkoKey || '').trim(), off = 0, hall = [];
  for (var g = 0; g < 80; g++) { var d = JSON.parse(UF_.fetch('https://www.tokkobroker.com/api/v1/property/?format=json&lang=es_ar&key=' + encodeURIComponent(key) + '&limit=50&offset=' + off).getContentText()), o = d.objects || []; o.forEach(function (p) { var s = tkSlim_(p); if (normTxt_(s.dir + ' ' + s.titulo).indexOf(texto) >= 0) hall.push(s.tid + ' · ' + s.dir + ' · ' + s.prod + ' · ' + JSON.stringify(s.ops)); }); off += o.length; if (!o.length || !(d.meta && d.meta.next)) break; }
  console.log(off + ' propiedades revisadas. ' + (hall.length ? 'Encontradas: ' + hall.join(' | ') : 'No aparece "' + texto + '".'));
}

/* ======================= Aviso de guardias disponibles (días 20 y 5) ======================= */
// Día 20: guardias libres del 1 al 15 del mes siguiente.  Día 5: guardias libres del 16 a fin de mes.
var LINK_PLATAFORMA = 'https://ramiroelkadi-design.github.io/embudo/';
var FER_RESPALDO_ = { '2026-12-08': 'inamovible', '2026-12-25': 'inamovible', '2027-01-01': 'inamovible', '2027-02-08': 'inamovible', '2027-02-09': 'inamovible', '2027-03-24': 'inamovible', '2027-03-25': 'puente', '2027-03-26': 'inamovible', '2027-04-02': 'inamovible', '2027-05-01': 'inamovible', '2027-05-25': 'inamovible', '2027-06-20': 'inamovible', '2027-06-21': 'trasladable', '2027-07-09': 'inamovible', '2027-08-16': 'trasladable', '2027-10-11': 'trasladable', '2027-11-20': 'trasladable', '2027-12-08': 'inamovible', '2027-12-25': 'inamovible' };
function p2_(n) { return (n < 10 ? '0' : '') + n; }
/* ¿ese día es feriado? los puentes no cuentan. Con la lista que ya trajo la plataforma o, si falta, con la de respaldo */
function esFeriado_(f, conf) { var y = ((conf || {}).feriados || {})[f.slice(0, 4)]; if (y && y.L) return y.L.some(function (x) { return x.f === f && x.tipo !== 'puente'; }); return !!FER_RESPALDO_[f] && FER_RESPALDO_[f] !== 'puente'; }
function rangoAviso_(hoy) {
  var y = +hoy.slice(0, 4), m = +hoy.slice(5, 7), d = +hoy.slice(8, 10);
  if (d === 20) { var ny = m === 12 ? y + 1 : y, nm = m === 12 ? 1 : m + 1; return { desde: ny + '-' + p2_(nm) + '-01', hasta: ny + '-' + p2_(nm) + '-15' }; }
  if (d === 5) { var ult = new Date(y, m, 0).getDate(); return { desde: y + '-' + p2_(m) + '-16', hasta: y + '-' + p2_(m) + '-' + p2_(ult) }; }
  return null;
}
function guardiasLibres_(desde, hasta) {
  var conf = doc_(pedir_(base_() + 'ajustes/gestion')), fer = {}, cierres = conf.guaCierres || {};
  Object.keys(FER_RESPALDO_).forEach(function (f) { fer[f] = FER_RESPALDO_[f]; });
  var api = conf.feriados || {}; Object.keys(api).forEach(function (y) { var L = api[y] && api[y].L; if (!L) return; Object.keys(fer).forEach(function (f) { if (f.slice(0, 4) === y) delete fer[f]; }); L.forEach(function (x) { fer[x.f] = x.tipo; }); });
  function cerrado(f, t) { var c = cierres[f], fe = fer[f]; if (c && c.abierta) return false; if (c && (c.todo || c[t])) return true; if (fe && fe !== 'puente') return true; if (fe === 'puente' && c && c.cerrarPuente) return true; return false; }
  var tomadas = {}; lista_('guardias').forEach(function (g) { if (g.fecha >= desde && g.fecha <= hasta && g.aseId) tomadas[g.fecha + g.turno] = g; });
  var dias = [], d = new Date(desde + 'T12:00:00-03:00'), fin = new Date(hasta + 'T12:00:00-03:00');
  for (; d <= fin; d = new Date(d.getTime() + 864e5)) {
    var f = Utilities.formatDate(d, 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd'), w = +Utilities.formatDate(d, 'America/Argentina/Buenos_Aires', 'u') % 7; // 0 = domingo
    var turnos = w >= 1 && w <= 5 ? ['m', 't'] : w === 6 ? ['m'] : [];
    var libres = turnos.filter(function (t) { return !cerrado(f, t) && !tomadas[f + t]; }), reemplazo = turnos.filter(function (t) { var g = tomadas[f + t]; return g && g.busca && !cerrado(f, t); });
    if (libres.length || reemplazo.length) dias.push({ f: f, libres: libres, reemplazo: reemplazo });
  }
  return dias;
}
function avisoGuardiasHtml_(r, dias) {
  var MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function lindo(f) { return (+f.slice(8)) + ' de ' + MES[+f.slice(5, 7) - 1]; }
  var n = dias.reduce(function (s, x) { return s + x.libres.length; }, 0), td = 'padding:7px 10px;border-bottom:1px solid #e3e7ef;';
  var filas = dias.map(function (x) { return '<tr><td style="' + td + 'white-space:nowrap"><b>' + esc_(dia_(x.f).replace(/^./, function (c) { return c.toUpperCase(); })) + '</b></td><td style="' + td + '">' +
    x.libres.map(function (t) { return TURNOS[t].h; }).concat(x.reemplazo.map(function (t) { return TURNOS[t].h + ' <span style="color:#b26a00">(busca reemplazo)</span>'; })).join(' · ') + '</td></tr>'; }).join('');
  return { n: n, asunto: 'Guardias disponibles del ' + lindo(r.desde) + ' al ' + lindo(r.hasta),
    html: '<div style="font-family:Arial,sans-serif;color:#14213d;max-width:620px">' +
      '<h2 style="margin:0 0 6px">Guardias disponibles</h2><p style="margin:0 0 14px;color:#5b6474">Del ' + lindo(r.desde) + ' al ' + lindo(r.hasta) + ' · ' + esc_(OFICINA) + '</p>' +
      (dias.length ? '<p>Estos turnos todavía están libres (' + n + '). Anotate directamente en la plataforma, en Guardias:</p><table cellspacing="0" style="border-collapse:collapse;width:100%">' + filas + '</table>'
        : '<p>¡Todas las guardias de esas fechas ya están tomadas! Gracias.</p>') +
      '<p style="margin:20px 0"><a href="' + LINK_PLATAFORMA + '" style="background:#1f69ff;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;display:inline-block">Anotarme en una guardia</a></p>' +
      '<p style="color:#5b6474;font-size:12px">Te llega este recordatorio los días 5 y 20 de cada mes.</p></div>' };
}
function avisoGuardias_(forzarHoy, soloAMi) {
  var props = PropertiesService.getScriptProperties(), ahora = new Date(), hoy = forzarHoy || Utilities.formatDate(ahora, 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd');
  var hora = +Utilities.formatDate(ahora, 'America/Argentina/Buenos_Aires', 'H'), r = rangoAviso_(hoy);
  if (!r) return; if (!soloAMi && (hora < 9 || props.getProperty('avisoGuardias') === hoy)) return;
  var dias = guardiasLibres_(r.desde, r.hasta), m = avisoGuardiasHtml_(r, dias), yo = Session.getEffectiveUser().getEmail();
  var mails = soloAMi ? [] : lista_('asesores').filter(function (a) { return a.activo !== false && !sinGuardia_()[a.id]; }).map(function (a) { return String(a.mail || a.email || '').trim(); }).filter(function (x) { return /@/.test(x); });
  MailApp.sendEmail({ to: yo, bcc: mails.join(','), subject: (soloAMi ? '[Prueba] ' : '') + m.asunto, htmlBody: m.html, body: m.asunto + '. Anotate en ' + LINK_PLATAFORMA, name: 'Juntos Gestión' });
  if (!soloAMi) props.setProperty('avisoGuardias', hoy);
  console.log('Aviso de guardias ' + r.desde + ' a ' + r.hasta + ': ' + m.n + ' turnos libres, enviado a ' + (soloAMi ? 'vos (prueba)' : mails.length + ' asesores'));
}
/** Prueba: te manda solo a vos el aviso que saldría el próximo día 20. */
function probarAvisoGuardias() { var h = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-'); avisoGuardias_(h + '20', true); }

/* ======================= Propiedades que cargan los asesores ======================= */
// Avisa a la oficina cuando un asesor manda una propiedad para revisar (o la vuelve a mandar corregida).
function revisarCargas_() {
  var q = { from: [{ collectionId: 'cargas' }], where: { fieldFilter: { field: { fieldPath: 'estado' }, op: 'EQUAL', value: { stringValue: 'revision' } } }, limit: 50,
    select: { fields: ['estado', 'ase', 'dir', 'ops', 'zona', 'envT', 'avisoOfi', 'obs', 'ed', 'res', 'com', 'ppu', 'b.est'].map(function (k) { return { fieldPath: k }; }) } };
  var r = pedir_(base_().replace(/\/documents\/$/, '/documents:runQuery'), { method: 'post', payload: JSON.stringify({ structuredQuery: q }) }), yo = Session.getEffectiveUser().getEmail();
  r.filter(function (x) { return x.document; }).map(function (x) { return doc_(x.document); }).forEach(function (c) {
    if (!c.envT || c.avisoOfi === c.envT) return;
    var d = c.dir || {}, o = c.ops || {}, dir = [d.calle, d.nro || (d.lote ? 'lote ' + d.lote : '')].filter(Boolean).join(' ') + (d.piso ? ', piso ' + d.piso : '') + (d.depto ? ' ' + d.depto : ''), nom = asesor_(c.ase).nombre || 'Un asesor';
    var op = [['v', 'venta'], ['a', 'alquiler']].filter(function (x) { return o[x[0]] && o[x[0]].on; }).map(function (x) { var y = o[x[0]]; return x[1] + (y.p ? ' ' + (y.m || '') + ' ' + String(Math.round(y.p)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : ''); }).join(' y ');
    if (c.ed) {
      MailApp.sendEmail({ to: yo, name: 'Juntos Gestión', subject: 'Para aprobar: ' + dir + ' · ' + nom,
        body: nom + ((c.obs || []).length ? ' corrigió lo que se le pidió en ' : c.ppu ? ' cargó en Tokko, para publicar, ' : ' pidió ' + (/^Publicarla/.test(c.res || '') ? 'publicar ' : /^Volver a publicar/.test(c.res || '') ? 'volver a publicar ' : 'un cambio en ')) + dir + (c.zona && c.zona.n ? ', ' + c.zona.n : '') + '.' + (/^(Volver a publicar|Publicarla)$/.test(c.res || '') ? '' : '\n\n' + (c.res || '')) + (c.com ? '\n\nComentario: ' + c.com : '') + '\n\nNo se publica hasta que la apruebes. Los papeles y la ficha están en Juntos Gestión → Captaciones → Para aprobar:\n' + LINK_PLATAFORMA });
      marcar_(c.id, { avisoOfi: c.envT }, 'cargas'); return;
    }
    MailApp.sendEmail({ to: yo, name: 'Juntos Gestión', subject: ((c.obs || []).length ? 'Propiedad corregida: ' : 'Propiedad para aprobar: ') + dir + ' · ' + nom,
      body: nom + ((c.obs || []).length ? ' corrigió lo que se le pidió y volvió a mandar ' : ' cargó ') + dir + (c.zona && c.zona.n ? ', ' + c.zona.n : '') + (op ? ' (' + op + ')' : '') + '.\n\nRevisá la documentación y aprobala en Juntos Gestión → Captaciones → Para aprobar:\n' + LINK_PLATAFORMA });
    marcar_(c.id, { avisoOfi: c.envT }, 'cargas');
  });
}

/* ======================= Pedidos de retiro o cambio de dinero ======================= */
// Avisa a la oficina cuando un asesor pide retirar dinero de una reserva, y al asesor cuando la oficina responde.
var RET_QUE_ = { reserva: 'la reserva', refuerzo: 'el refuerzo', ambos: 'la reserva y el refuerzo', parte: 'una parte', otro: 'dinero' };
var RET_PARA_ = { firma: 'llevarlo a la firma', devolucion: 'una devolución', propietario: 'entregarlo al propietario', otro: 'otro motivo' };
function revisarRetiros() {
  var yo = Session.getEffectiveUser().getEmail();
  cambios_('retiros').forEach(function (x) {
    var f = x.fecha ? String(x.fecha).split('-').reverse().join('/') : '-', cuando = f + (x.hora ? ' desde las ' + x.hora + ' hs' : '');
    var qq = RET_QUE_[x.que] || 'dinero', deQ = /^el /.test(qq) ? 'del ' + qq.slice(3) : 'de ' + qq, que = (x.tipo === 'cambio' ? 'hacer el cambio ' + deQ : 'retirar ' + qq) + (x.monto ? ' (' + x.monto + ')' : '');
    var nom = x.aseNom || (asesor_(x.ase).nombre || 'Un asesor');
    if ((x.estado === 'pendiente' || x.estado === 'cancelado') && x.avisoOfi !== x.estado) {
      if (x.estado === 'pendiente') MailApp.sendEmail({ to: yo, name: 'Juntos Gestión', subject: (x.tipo === 'cambio' ? 'Pedido de cambio: ' : 'Pedido de retiro: ') + (x.prop || 'reserva') + ' · ' + cuando,
        body: nom + ' pide ' + que + ' de ' + (x.prop || 'una reserva') + ' para ' + (RET_PARA_[x.para] || '-') + '.\n\nCuándo: ' + cuando + (x.cambio ? '\nNecesita cambio: ' + (x.cambioDet || 'sí') : '') + (x.nota ? '\nNota: ' + x.nota : '') + '\n\nConfirmalo o proponé otro horario en Juntos Gestión → Reservas:\n' + LINK_PLATAFORMA });
      else MailApp.sendEmail({ to: yo, name: 'Juntos Gestión', subject: 'Pedido cancelado: ' + (x.prop || 'reserva'), body: nom + ' canceló el pedido para ' + que + ' de ' + (x.prop || 'una reserva') + ' (' + cuando + ').\n\n' + LINK_PLATAFORMA });
      marcar_(x.id, { avisoOfi: x.estado }, 'retiros');
    }
    if ((x.estado === 'confirmado' || x.estado === 'reprogramado' || x.estado === 'rechazado') && x.avisoAse !== x.estado && x.respPor) {
      var a = asesor_(x.ase), mail = a.mail || a.email || ''; if (!mail) { marcar_(x.id, { avisoAse: x.estado }, 'retiros'); return; }
      var p2 = x.prop2 || {}, cuando2 = (p2.fecha ? String(p2.fecha).split('-').reverse().join('/') : '') + (p2.hora ? ' desde las ' + p2.hora + ' hs' : '');
      var txt = x.estado === 'confirmado' ? 'La oficina confirmó tu pedido: vas a poder ' + que + ' de ' + (x.prop || 'tu reserva') + ' el ' + cuando + '.'
        : x.estado === 'reprogramado' ? 'La oficina no llega para el ' + cuando + ' y te propone otro horario: ' + cuando2 + '. Entrá a Mis operaciones para aceptarlo o cancelar el pedido.'
        : 'La oficina no puede con tu pedido para ' + que + ' de ' + (x.prop || 'tu reserva') + ' (' + cuando + ').';
      MailApp.sendEmail({ to: mail, name: 'Juntos Gestión', subject: { confirmado: 'Confirmado: ', reprogramado: 'Otro horario para tu pedido: ', rechazado: 'No se puede: ' }[x.estado] + (x.prop || 'tu reserva'),
        body: 'Hola' + (a.nombre ? ' ' + String(a.nombre).split(' ')[0] : '') + ':\n\n' + txt + (x.resp ? '\n\nMensaje de la oficina: ' + x.resp : '') + '\n\n' + LINK_PLATAFORMA + '\n\n' + OFICINA });
      marcar_(x.id, { avisoAse: x.estado }, 'retiros');
    }
  });
}
