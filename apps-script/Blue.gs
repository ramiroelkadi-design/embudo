/* ======================= Los vendidos de la red Coldwell Banker, de BlueSoft =======================
   BlueSoft tiene, de todas las oficinas de la red, en cuánto se cerró cada operación, en cuánto estaba publicada y desde cuándo («Valores de Cierre»). Acá solo se lee.
   Entra con la cuenta que la oficina guardó en Tasaciones (ajustes/gestion: acm.bsUser y acm.bsPass), y únicamente si alguien de la oficina tocó «Conectar BlueSoft».
   Se guarda lo que sirve para comparar: fecha, dirección, zona, tipo, metros, ambientes, precio publicado, precio de cierre y día de alta. Nada de personas, comisiones ni comentarios.
     vendidos/{v|a}{año-mes}   j: las ventas (v) o los alquileres (a) de ese mes, una fila por operación, en el orden de BLU_C_. Lo lee solo esta tarea
   De a pocos meses por vez; los últimos cuatro se vuelven a leer todos los días, porque las oficinas cargan con atraso. bluI dice cuándo se leyó cada uno. */
var BLU_ = 'https://coldwellbanker.qreative.com.ar/api-realestate', BLU_C_ = ['fecha', 'dir', 'ubic', 'tipo', 'amb', 'dorm', 'hom', 'med', 'cierre', 'mon', 'pub', 'alta', 'ref', 'lat', 'lng'];
function bluMal_(cod, m) { var e = new Error(m); e.cod = cod; return e; }
function bluConf_() { var a = doc_(pedir_(base_() + 'ajustes/gestion')).acm || {}; return { u: String(a.bsUser || '').trim(), p: String(a.bsPass || '') }; }
function bluEstado_(o) { var f = {}, m = []; Object.keys(o).forEach(function (k) { f[k] = typeof o[k] === 'number' ? { integerValue: String(o[k]) } : { stringValue: String(o[k]) }; m.push('updateMask.fieldPaths=blu.' + k); }); pedir_(base_() + 'ajustes/gestion?' + m.join('&'), { method: 'patch', payload: JSON.stringify({ fields: { blu: { mapValue: { fields: f } } } }) }); }
/* la dirección para entrar lleva la clave: no se escribe nunca en el registro ni en un mensaje */
function bluPide_(camino, tk) {
  var r, c; try { r = UrlFetchApp.fetch(BLU_ + camino, { method: 'get', muteHttpExceptions: true, headers: tk ? { 'x-auth-token': tk } : {} }); c = r.getResponseCode(); } catch (e) { throw bluMal_('red', 'BlueSoft no contesta.'); }
  if (!tk && (c === 404 || c === 401 || c === 403)) throw bluMal_('clave', 'BlueSoft no aceptó el usuario o la contraseña.'); if (c === 401 || c === 403) throw bluMal_('sesion', 'BlueSoft cerró la sesión.'); if (c >= 300) throw bluMal_('red', 'BlueSoft respondió ' + c + '.');
  try { return JSON.parse(r.getContentText('UTF-8')); } catch (e) { throw bluMal_('red', 'BlueSoft contestó algo que no se entiende.'); }
}
function bluEntra_(nueva) {
  var c = CacheService.getScriptCache(), t = nueva ? '' : c.get('bluTk') || ''; if (t) return t; var k = bluConf_(); if (!k.u || !k.p) throw bluMal_('clave', 'Falta el usuario o la contraseña de BlueSoft. Se cargan en Tasaciones, en «Abrir BlueSoft».');
  var r = bluPide_('/auth?user=' + encodeURIComponent(k.u) + '&password=' + encodeURIComponent(k.p), ''); t = String((r || {}).codigo || ''); if (!t) throw bluMal_('clave', 'BlueSoft no aceptó el usuario o la contraseña.'); c.put('bluTk', t, 1500); return t;
}
function bluLee_(camino) { try { return bluPide_(camino, bluEntra_()); } catch (e) { if (e.cod !== 'sesion') throw e; return bluPide_(camino, bluEntra_(1)); } }
function bluDia_(t) { t = String(t == null ? '' : t); var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(t), d = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(t), x = /Date\((-?\d+)/.exec(t); function p(n) { return ('0' + n).slice(-2); } return m ? m[0] : d ? d[3] + '-' + p(d[2]) + '-' + p(d[1]) : x ? new Date(+x[1]).toISOString().slice(0, 10) : ''; }
function bluTx_(v, n) { if (v && typeof v === 'object') v = v.descripcion || v.nombre || v.direccion || ''; return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 80); }
function bluNum_(v) { v = +v; return isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0; }
/* una fila, con lo justo. Sin precio de cierre o sin fecha no sirve */
function bluFila_(x) {
  var p = (x || {}).propiedad || {}, f = bluDia_((x || {}).fecha), c = bluNum_((x || {}).precioCierre); if (!f || !c) return null; function geo(a, b) { var v = +(p[a] != null ? p[a] : p[b]); return v && Math.abs(v) < 90 ? Math.round(v * 1e5) / 1e5 : 0; }
  return [f, bluTx_(p.direccion), bluTx_(p.ubicacion, 120), bluTx_(p.tipo, 30), bluNum_(p.cantidadAmbientes), bluNum_(p.cantidadHabitaciones), bluNum_(x.superficieHomogeneizada), bluNum_(p.superficieMedida), c, /ars|\$|peso/i.test(bluTx_((x.monedaCierre || {}).codigo || x.monedaCierre, 8)) && !/us/i.test(bluTx_((x.monedaCierre || {}).codigo || x.monedaCierre, 8)) ? '$' : 'U$S', bluNum_(x.precioPublicacion), bluDia_(p.fechaAlta), bluTx_(p.referencia, 24), geo('latitud', 'lat'), geo('longitud', 'lng')];
}
function bluMes_(op, ym) {
  var y = +ym.slice(0, 4), m = +ym.slice(5), fin = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10), r = bluLee_('/operacionesInmobiliarias/paraAcm?fechaDesde=' + ym + '-01&fechaHasta=' + fin + '&tipoOperacion=' + (op === 'a' ? 'Alquiler' : 'Venta') + '&moneda=' + (op === 'a' ? 'ARS' : 'USD') + '&soloEnTokko=false'), L = Array.isArray(r) ? r : (r || {}).data || (r || {}).items || (r || {}).resultados || [];
  var F = L.map(bluFila_).filter(Boolean); marcar_(op + ym, { t: new Date().toISOString(), n: String(F.length), j: JSON.stringify(F) }, 'vendidos'); return { n: L.length, s: F.length, x: L[0] };
}
/* cómo viene lo que contesta: los nombres de los campos y un ejemplo de fecha, zona y tipo, para armar las cuentas */
function bluForma_(x) { if (!x) return {}; var p = x.propiedad || {}; return { c: Object.keys(x).slice(0, 60), p: Object.keys(p).slice(0, 80), e: [String(x.fecha || ''), String(p.fechaAlta || ''), bluTx_(p.ubicacion, 120), bluTx_(p.tipo, 30), bluTx_((x.monedaCierre || {}).codigo || x.monedaCierre, 8)] }; }
/* lo que falta leer: 24 meses de ventas y 12 de alquileres; los últimos cuatro, todos los días a la madrugada; los demás, una vez por mes */
function bluFalta_(I, hoy) {
  var L = []; function dias(a) { return a ? Math.round((new Date(hoy) - new Date(a)) / 864e5) : 999; } for (var i = 0; i < 24; i++) { var d = new Date(Date.UTC(+hoy.slice(0, 4), +hoy.slice(5, 7) - 1 - i, 1)).toISOString().slice(0, 7); ['v', 'a'].forEach(function (op) { if (op === 'a' && i > 11) return; var u = I[op + d]; if (!u || dias(u) >= (i < 4 ? 1 : 30)) L.push([op, d, u ? 1 : 0, i]); }); }
  return L.sort(function (a, b) { return a[2] - b[2] || a[3] - b[3]; });
}
function bluPasada_() {
  var pr = rbPr_(); if (pr.getProperty('bluOn') !== '1' || pr.getProperty('bluPara') === avHoy_()) return 0; var I, hoy = avHoy_(), t0 = Date.now(), n = 0; try { I = JSON.parse(pr.getProperty('bluI') || '{}'); } catch (e) { I = {}; }
  var L = bluFalta_(I, hoy).filter(function (x) { return !x[2] || avMin_() >= 240; }); if (!L.length) return 0;
  try { while (L.length && Date.now() - t0 < 50000 && n < 8) { var x = L.shift(), r = bluMes_(x[0], x[1]); I[x[0] + x[1]] = hoy; n++; if (r.x && !I.f) { rbAnda_('bluF', bluForma_(r.x)); I.f = 1; } } }
  catch (e) { rbAnda_('bluE', { t: new Date().toISOString(), e: e.message }); if (e.cod === 'clave') { pr.setProperty('bluPara', hoy); bluEstado_({ e: e.message, eT: new Date().toISOString() }); } console.warn('BlueSoft: ' + e.message); }
  pr.setProperty('bluI', JSON.stringify(I)); if (n) { var q = Object.keys(I).filter(function (k) { return k !== 'f'; }).length; rbAnda_('blu', { t: new Date().toISOString(), n: n, m: q, f: bluFalta_(I, hoy).length, s: Math.round((Date.now() - t0) / 1000) }); bluEstado_({ t: new Date().toISOString(), m: q, f: bluFalta_(I, hoy).length, e: '' }); } return n;
}
/* alguien de la oficina tocó «Conectar BlueSoft», o «Desconectar» */
function bluConecta_(x) {
  var pr = rbPr_(), ya = new Date().toISOString(); CacheService.getScriptCache().remove('bluTk'); pr.deleteProperty('bluPara'); if (x.fuera) { pr.deleteProperty('bluOn'); bluEstado_({ on: 0, e: '', t: ya }); return; }
  try { bluEntra_(1); pr.setProperty('bluOn', '1'); bluEstado_({ on: 1, e: '', t: ya }); console.log('BlueSoft conectado'); bluPasada_(); } catch (e) { bluEstado_({ on: 0, e: e.message, eT: ya }); }
}
