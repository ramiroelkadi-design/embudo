/* ======================= Los vendidos de la red Coldwell Banker, de BlueSoft =======================
   BlueSoft tiene, de todas las oficinas de la red, en cuánto se cerró cada operación, en cuánto estaba publicada y desde cuándo («Valores de Cierre»). Acá solo se lee.
   Entra con la cuenta que la oficina guardó en Tasaciones (ajustes/gestion: acm.bsUser y acm.bsPass), y únicamente si alguien de la oficina tocó «Conectar BlueSoft».
   Se guarda lo que sirve para comparar: fecha, dirección, zona, tipo, metros, ambientes, precio publicado, precio de cierre y día de alta. De las personas, nada del cliente: solo la oficina y el asesor que la vendió, para
   que el nuestro le pueda consultar. Ni comisiones ni comentarios. «portal» trae datos de la cuenta de cada oficina: no se guarda ni se escribe en ningún lado.
     vendidos/{v|a}{año-mes}   j: las ventas (v) o los alquileres (a) de ese mes, una fila por operación, en el orden de BLU_C_. Lo lee solo esta tarea
   De a pocos meses por vez; los últimos cuatro se vuelven a leer todos los días, porque las oficinas cargan con atraso. bluI dice cuándo se leyó cada uno. */
var BLU_ = 'https://coldwellbanker.qreative.com.ar/api-realestate', BLU_C_ = ['fecha', 'dir', 'ubic', 'tipo', 'amb', 'dorm', 'hom', 'cub', 'cierre', 'mon', 'pub', 'alta', 'ref', 'ofi', 'url', 'tid', 'foto'], BLU_V_ = '3', BLU_A_ = '9';   /* la versión de la fila: si cambia, se vuelve a leer todo. La del armado: si cambia, se arma de nuevo con lo que ya se leyó */
function bluMal_(cod, m) { var e = new Error(m); e.cod = cod; return e; }
function bluConf_() { var a = doc_(pedir_(base_() + 'ajustes/gestion')).acm || {}; return { u: String(a.bsUser || '').trim(), p: String(a.bsPass || '') }; }
function bluEstado_(o) { var f = {}, m = []; Object.keys(o).forEach(function (k) { f[k] = typeof o[k] === 'number' ? { integerValue: String(o[k]) } : { stringValue: String(o[k]) }; m.push('updateMask.fieldPaths=blu.' + k); }); pedir_(base_() + 'ajustes/gestion?' + m.join('&'), { method: 'patch', payload: JSON.stringify({ fields: { blu: { mapValue: { fields: f } } } }) }); }
/* la dirección para entrar lleva la clave: no se escribe nunca en el registro ni en un mensaje */
function bluPide_(camino, tk) {
  var r, c; try { r = UF_.fetch(BLU_ + camino, { method: 'get', muteHttpExceptions: true, headers: tk ? { 'x-auth-token': tk } : {} }); c = r.getResponseCode(); } catch (e) { throw bluMal_('red', 'BlueSoft no contesta.'); }
  if (!tk && (c === 404 || c === 401 || c === 403)) throw bluMal_('clave', 'BlueSoft no aceptó el usuario o la contraseña.'); if (c === 401 || c === 403) throw bluMal_('sesion', 'BlueSoft cerró la sesión.'); if (c >= 300) throw bluMal_('red', 'BlueSoft respondió ' + c + '.');
  try { return JSON.parse(r.getContentText('UTF-8')); } catch (e) { throw bluMal_('red', 'BlueSoft contestó algo que no se entiende.'); }
}
function bluEntra_(nueva) {
  var c = CacheService.getScriptCache(), t = nueva ? '' : c.get('bluTk') || ''; if (t) return t; var k = bluConf_(); if (!k.u || !k.p) throw bluMal_('clave', 'Falta el usuario o la contraseña de BlueSoft. Se cargan en Tasaciones, en «Abrir BlueSoft».');
  var r = bluPide_('/auth?user=' + encodeURIComponent(k.u) + '&password=' + encodeURIComponent(k.p), ''); t = String((r || {}).codigo || ''); if (!t) throw bluMal_('clave', 'BlueSoft no aceptó el usuario o la contraseña.'); c.put('bluTk', t, 1500); bluOfis_(r); return t;
}
/* las operaciones traen solo el código de la oficina: los nombres vienen con el ingreso */
function bluOfis_(r) { var O = {}, L = [].concat((r || {}).todasLasOficinas || [], (r || {}).oficinas || []); L.forEach(function (x) { if (!x || typeof x !== 'object') return; var n = bluTx_(x.descripcion || x.nombre || x.oficina, 50), k = x.codigo || x.id; if (k && n) O[k] = n; }); if (Object.keys(O).length) try { rbPr_().setProperty('bluOfi', JSON.stringify(O).slice(0, 8900)); } catch (e) {} rbAnda_('bluO', { n: Object.keys(O).length, c: L.length && typeof L[0] === 'object' ? Object.keys(L[0]).slice(0, 12).join(',') : typeof L[0], k: Object.keys(r || {}).slice(0, 30).join(',') }); }
function bluLee_(camino) { try { return bluPide_(camino, bluEntra_()); } catch (e) { if (e.cod !== 'sesion') throw e; return bluPide_(camino, bluEntra_(1)); } }
function bluDia_(t) { t = String(t == null ? '' : t); var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(t), d = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(t), x = /Date\((-?\d+)/.exec(t); function p(n) { return ('0' + n).slice(-2); } return m ? m[0] : d ? d[3] + '-' + p(d[2]) + '-' + p(d[1]) : x ? new Date(+x[1]).toISOString().slice(0, 10) : ''; }
function bluTx_(v, n) { if (v && typeof v === 'object') v = v.descripcion || v.nombre || v.direccion || ''; return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 80); }
function bluNum_(v) { v = +v; return isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0; }
/* la moneda viene con su código: DOL o USD los dólares, PES o ARS los pesos */
function bluMon_(v, op) { v = bluTx_((v || {}).codigo || v, 12); return /dol|usd|u\$s/i.test(v) ? 'U$S' : /pes|ars|\$/i.test(v) ? '$' : op === 'a' ? '$' : 'U$S'; }
/* cómo vienen los datos de un mes, sin guardar ninguno: cuántas filas traen cada cosa y de qué clase es (las letras como «a», los números como «9») */
function bluPinta_(L) {
  function cl(v) { if (v == null || v === '') return ''; if (Array.isArray(v)) return 'lista de ' + (v.length ? cl(v[0]) : 'nada'); if (typeof v === 'object') return '{' + Object.keys(v).filter(function (k) { return v[k] != null && v[k] !== ''; }).slice(0, 24).join(',') + '}'; if (typeof v === 'number') return v ? 'número' : 'cero'; v = String(v); return v.length > 160 ? 'texto de ' + Math.round(v.length / 1000) + ' mil' : v.replace(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/g, 'a').replace(/\d+/g, '9').slice(0, 44); }
  function junta(saca) { var V = {}, n = 0; L.forEach(function (x) { var c = cl(saca(x)); if (!c) return; n++; V[c] = (V[c] || 0) + 1; }); return [n].concat(Object.keys(V).sort(function (a, b) { return V[b] - V[a]; }).slice(0, 3).map(function (k) { return k + ' ×' + V[k]; })); }
  var R = { n: L.length, x: {}, p: {} }; ['asesorVendedor', 'asesorComprador', 'sucursal', 'usuario', 'oficinaRelacionada', 'estadoDocumento', 'superficieCubierta', 'superficieSemiCubierta', 'superficieDescubierta', 'superficieHomogeneizada', 'superficieMedida', 'fechaReserva', 'fechaCaptacion', 'lados'].forEach(function (k) { R.x[k] = junta(function (x) { return x[k]; }); });
  ['portal', 'id', 'urlPublica', 'referencia', 'superficie', 'superficieCubierta', 'superficieSemicubierta', 'superficieMedida', 'productor', 'oficina', 'geoUbicacionLatitud', 'geoUbicacionTipo', 'fechaAlta', 'antiguedad', 'cantidadBanos', 'cantidadCocheras', 'imagenPrincipalThumb', 'fullJson', 'estado'].forEach(function (k) { R.p[k] = junta(function (x) { return (x.propiedad || {})[k]; }); });
  var J = L.map(function (x) { return bluJson_(x); }).filter(Boolean); R.j = [J.length, J.length ? Object.keys(J[0]).join(',').slice(0, 900) : '', J.length ? cl(J[0].producer) : '', J.length ? cl(J[0].branch) : '']; function razon(a, b) { var V = L.map(function (x) { var u = a(x), v = b(x); return u && v ? u / v : 0; }).filter(Boolean).sort(function (p, q) { return p - q; }); return V.length ? [V.length, V[Math.floor(V.length * 0.1)], V[V.length >> 1], V[Math.floor(V.length * 0.9)]].map(function (v) { return Math.round(v * 100) / 100; }) : []; }
  R.r = { 'hom/cub': razon(function (x) { return +x.superficieHomogeneizada; }, function (x) { return +x.superficieCubierta; }), 'hom/cubProp': razon(function (x) { return +x.superficieHomogeneizada; }, function (x) { return +(x.propiedad || {}).superficieCubierta; }), 'hom/supProp': razon(function (x) { return +x.superficieHomogeneizada; }, function (x) { return +(x.propiedad || {}).superficie; }), 'hom/tokko': razon(function (x) { return +x.superficieHomogeneizada; }, function (x) { return +(bluJson_(x) || {}).roofed_surface; }), 'cierre/pub': razon(function (x) { return +x.precioCierre; }, function (x) { return +x.precioPublicacion; }) }; return R;
}
function bluJson_(x) { var j = ((x || {}).propiedad || {}).fullJson; if (!j) return null; if (typeof j === 'object') return j; try { j = JSON.parse(j); return j && typeof j === 'object' ? j : null; } catch (e) { return null; } }
/* una fila, con lo justo. Sin precio de cierre o sin fecha no sirve. El día de alta vale si la propiedad vino de Tokko: las que se cargan a mano al cerrar tienen el de la carga */
function bluFila_(x, op) {
  if (((x || {}).estadoDocumento || (x || {}).estado || {}).codigo === 'ANU') return null;   /* anulada */
  var p = (x || {}).propiedad || {}, f = bluDia_((x || {}).fecha), c = bluNum_((x || {}).precioCierre), u = /^https?:\/\/(?:www\.)?ficha\.info\/p\/([\w-]{6,60})\/?$/.exec(String(p.urlPublica || '').trim()), th = /^https:\/\/static\.tokkobroker\.com\/[\w./-]*?\/(\d{4,9})_[\w.-]+$/.exec(String(p.imagenPrincipalThumb || p.imagenPrincipal || '').trim().replace(/^http:/, 'https:')), su = x && x.sucursal || {}; if (!f || !c) return null;
  return [f, bluTx_(p.direccion), bluTx_(p.ubicacion, 120), bluTx_(p.tipo, 30), bluNum_(p.cantidadAmbientes), bluNum_(p.cantidadHabitaciones), bluNum_(x.superficieHomogeneizada) || bluNum_(p.superficieHomogeneizada), bluNum_(x.superficieCubierta), c, bluMon_(x.monedaCierre, op), x.monedaPublicacion && bluMon_(x.monedaPublicacion, op) !== bluMon_(x.monedaCierre, op) ? 0 : bluNum_(x.precioPublicacion) || bluNum_(p.precioPublicacion), u || th ? bluDia_(p.fechaAlta) : '', bluTx_(p.referencia, 24), su.codigo || '', u ? u[1] : '', th ? +th[1] : u ? bluDeLink_(u[1]) : 0, th ? th[0].slice(0, 160) : ''];
}
/* el link corto de una ficha lleva escrito el número de la propiedad en Tokko (y el del usuario que la comparte): letra con el largo, número; letra con el largo, usuario; control */
function bluDeLink_(s) {
  var A = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', a, b, i, w; s = String(s || ''); if (!/^[a-zA-Z0-9]{8,26}$/.test(s)) return 0; function num(t) { return t.split('').reduce(function (n, c) { return n * 62 + A.indexOf(c); }, 0); }
  a = 'abcdefghij'.indexOf(s.charAt(0)); if (a < 1) return 0; i = num(s.slice(1, 1 + a)); b = 'abcdefghij'.indexOf(s.charAt(1 + a)); if (b < 1) return 0; w = num(s.slice(2 + a, 2 + a + b)); return s.slice(2 + a + b).replace(/a$/, '') === busB62_(Math.floor(Math.abs(i - w) / 2)) ? i : 0;
}
function bluTid_(r) { return r[15] || (r[14] ? bluDeLink_(r[14]) : 0); }
/* el usuario de Tokko que figura en el link: es siempre el mismo para el mismo asesor */
function bluQuien_(s) { s = String(s || ''); if (!bluDeLink_(s)) return ''; var a = 'abcdefghij'.indexOf(s.charAt(0)), b = 'abcdefghij'.indexOf(s.charAt(1 + a)); return s.slice(2 + a, 2 + a + b); }
function bluMes_(op, ym) {
  var y = +ym.slice(0, 4), m = +ym.slice(5), fin = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10), r = bluLee_('/operacionesInmobiliarias/paraAcm?fechaDesde=' + ym + '-01&fechaHasta=' + fin + '&tipoOperacion=' + (op === 'a' ? 'Alquiler' : 'Venta') + '&moneda=' + (op === 'a' ? 'ARS' : 'USD') + '&soloEnTokko=false'), L = Array.isArray(r) ? r : (r || {}).data || (r || {}).items || (r || {}).resultados || [];
  var F = L.map(function (x) { return bluFila_(x, op); }).filter(Boolean); marcar_(op + ym, { t: new Date().toISOString(), n: String(F.length), j: JSON.stringify(F) }, 'vendidos'); return { n: L.length, s: F.length, x: L[0], L: L };
}
/* cómo viene lo que contesta: los nombres de los campos y un ejemplo de fecha, zona y tipo, para armar las cuentas */
function bluForma_(x) { if (!x) return {}; var p = x.propiedad || {}; function hijos(o) { var R = {}; Object.keys(o).forEach(function (k) { var v = Array.isArray(o[k]) ? o[k][0] : o[k]; if (v && typeof v === 'object' && k !== 'propiedad') R[k] = Object.keys(v).slice(0, 25); }); return R; } return { c: Object.keys(x).slice(0, 60), p: Object.keys(p).slice(0, 80), h: hijos(x), hp: hijos(p), e: [String(x.fecha || ''), String(p.fechaAlta || ''), bluTx_(p.ubicacion, 120), bluTx_(p.tipo, 30), bluTx_((x.monedaCierre || {}).codigo || x.monedaCierre, 8)] }; }
/* lo que falta leer: 24 meses de ventas y 12 de alquileres; los últimos cuatro, todos los días a la madrugada; los demás, una vez por mes */
function bluFalta_(I, hoy) {
  var L = []; function dias(a) { return a ? Math.round((new Date(hoy) - new Date(a)) / 864e5) : 999; } for (var i = 0; i < 24; i++) { var d = new Date(Date.UTC(+hoy.slice(0, 4), +hoy.slice(5, 7) - 1 - i, 1)).toISOString().slice(0, 7); ['v', 'a'].forEach(function (op) { if (op === 'a' && i > 11) return; var u = I[op + d]; if (!u || dias(u) >= (i < 4 ? 1 : 30)) L.push([op, d, u ? 1 : 0, i]); }); }
  return L.sort(function (a, b) { return a[2] - b[2] || a[3] - b[3]; });
}
/* de a un paso: leer meses, armar lo que se usa, completar con las fichas. Si queda tiempo, sigue con el que viene */
function bluPasada_() { if (ufPara_(14000)) return 0; var t0 = Date.now(), n = 0; while (Date.now() - t0 < 38000 && n < 12 && bluPaso_()) n++; return n; }
function bluPaso_() {
  var pr = rbPr_(); if (pr.getProperty('bluOn') !== '1' || pr.getProperty('bluPara') === avHoy_()) return 0; var I, hoy = avHoy_(), t0 = Date.now(), n = 0; try { I = JSON.parse(pr.getProperty('bluI') || '{}'); } catch (e) { I = {}; }
  if (pr.getProperty('bluV') !== BLU_V_) { I = {}; pr.setProperty('bluV', BLU_V_); pr.deleteProperty('bluA'); pr.deleteProperty('bluQ'); if (!pr.getProperty('bluOfi')) CacheService.getScriptCache().remove('bluTk'); }
  if (pr.getProperty('bluAv') !== BLU_A_) { pr.setProperty('bluAv', BLU_A_); pr.setProperty('bluA', '1'); pr.deleteProperty('bluQ'); pr.deleteProperty('bluGe'); }
  var L = bluFalta_(I, hoy).filter(function (x) { return !x[2] || avMin_() >= 240; });
  if (!L.length) {   /* con todos los meses leídos, se arma lo que se usa; después se completa con las fichas públicas y se vuelve a armar */
    if (pr.getProperty('bluGe') !== hoy) { var gn = 0; try { gn = bluGeo_(); } catch (e) { rbAnda_('bluE', { t: new Date().toISOString(), e: 'Direcciones: ' + e.message }); } if (gn < 2400) pr.setProperty('bluGe', hoy); if (gn) { pr.setProperty('bluA', '1'); return 1; } }
    if (pr.getProperty('bluA') === '1') { pr.deleteProperty('bluA'); bluArma_(); return 1; } if (pr.getProperty('bluQ') !== hoy) { try { if (bluFichas_()) { var vz = (+pr.getProperty('bluK') || 0) + 1, fin = pr.getProperty('bluQ') === hoy || vz >= 4; pr.setProperty('bluK', String(fin ? 0 : vz)); if (fin) pr.setProperty('bluA', '1'); return 1; } } catch (e) { pr.setProperty('bluQ', hoy); rbAnda_('bluE', { t: new Date().toISOString(), e: 'Fichas: ' + e.message }); } } return 0;
  }
  try { while (L.length && Date.now() - t0 < 45000 && n < 20) { var x = L.shift(), r = bluMes_(x[0], x[1]); I[x[0] + x[1]] = hoy; n++; pr.setProperty('bluA', '1'); pr.deleteProperty('bluGe'); if (r.x && !I.f) { rbAnda_('bluF', bluForma_(r.x)); I.f = 1; } if (r.L.length >= 15 && !I['p' + x[0]]) { rbAnda_('bluP' + x[0], bluPinta_(r.L)); I['p' + x[0]] = 1; } } }
  catch (e) { rbAnda_('bluE', { t: new Date().toISOString(), e: e.message }); if (e.cod === 'clave') { pr.setProperty('bluPara', hoy); bluEstado_({ e: e.message, eT: new Date().toISOString() }); } console.warn('BlueSoft: ' + e.message); }
  pr.setProperty('bluI', JSON.stringify(I)); if (n) { var q = Object.keys(I).filter(function (k) { return /^[va]\d/.test(k); }).length; rbAnda_('blu', { t: new Date().toISOString(), n: n, m: q, f: bluFalta_(I, hoy).length, s: Math.round((Date.now() - t0) / 1000) }); bluEstado_({ t: new Date().toISOString(), m: q, f: bluFalta_(I, hoy).length, e: '' }); } return n;
}
/* alguien de la oficina tocó «Conectar BlueSoft», o «Desconectar» */
function bluConecta_(x) {
  var pr = rbPr_(), ya = new Date().toISOString(); CacheService.getScriptCache().remove('bluTk'); pr.deleteProperty('bluPara'); if (x.fuera) { pr.deleteProperty('bluOn'); bluEstado_({ on: 0, e: '', t: ya }); return; }
  try { bluEntra_(1); pr.setProperty('bluOn', '1'); bluEstado_({ on: 1, e: '', t: ya }); console.log('BlueSoft conectado'); bluPasada_(); } catch (e) { bluEstado_({ on: 0, e: e.message, eT: ya }); }
}
/* ----- la ficha pública de cada vendida -----
   Casi tres de cada cuatro traen el link de la ficha de Tokko de la oficina que la vendió; de las demás, si tienen el número de Tokko, se arma uno nuestro. Ahí están los metros y los ambientes con los que se publicó, el punto en el mapa, la foto, y el asesor con su teléfono: lo que BlueSoft
   no manda o trae mal. Cada una se lee una sola vez y queda en vendidos/t-{0…9}, según el último número de la propiedad:
     { número: [m² cubiertos, m² totales, ambientes, baños, años, lat, lng, foto, asesor, teléfono, oficina, día que se cargó, el link que abre, cuántas fotos, qué día se leyó, teléfono de la oficina] }   una fecha sola: ese día no se pudo ver
   El teléfono que empieza con «o» es el de la oficina. Primero las más nuevas; solo Ciudad y zona norte */
function bluFicha_(h) {
  var t = String(h || '').replace(/\\"/g, '"').replace(/\\\//g, '/'), i = t.indexOf('"property":{"id":'), P = t.slice(i), m, g, U, A, B, ed, te, o; if (i < 0) return null; function trozo(k) { var n = t.indexOf('"' + k + '":{'); return n < 0 ? '' : t.slice(n, n + 800); }
  function at(n) { var q = new RegExp('"attr":"' + n + '","value":"\\s*([\\d.,]+)').exec(P), v = q ? q[1] : ''; if (/^\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, ''); v = parseFloat(v.replace(',', '.')); return v > 0 ? Math.round(v * 100) / 100 : 0; }
  function tx(z, n) { var q = new RegExp('"' + n + '":"([^"]{1,90})"').exec(z); return q ? q[1].trim() : ''; } function tel(v) { v = String(v || '').replace(/\D/g, ''); return v.length >= 8 && v.length <= 14 ? v : ''; }
  U = trozo('user').split('}')[0]; A = trozo('custom_agent').split('}')[0]; B = trozo('branch'); g = /"geolocation":\{"lat":"?(-?[\d.]+)"?,"lng":"?(-?[\d.]+)/.exec(P); m = /https:\/\/static\.tokkobroker\.com\/pictures\/[\w.-]+\.(?:jpe?g|png|webp)/i.exec(t); ed = /"attr":"age","value":"([^"]{1,30})"/.exec(P); ed = !ed ? null : /estrenar/i.test(ed[1]) ? 0 : parseInt(ed[1], 10) || null; var d = /"created_at":"(\d{2})-(\d{2})-(\d{4})"/.exec(P) || /"created_at":"(\d{2})-(\d{2})-(\d{4})"/.exec(t);
  var to = tel(tx(B, 'phone')) || tel(tx(B, 'alt_phone')); te = tel(tx(U, 'cellphone')) || tel(tx(U, 'phone')) || tel(tx(A, 'phone')); if (!te) te = to ? 'o' + to : ''; var co = /"company":\{[^}]*?"name":"([^"]{1,60})"/.exec(B);
  return [at('roofed_surface'), at('total_surface') || at('surface'), at('room_amount'), at('bathroom_amount'), ed, g ? Math.round(g[1] * 1e5) / 1e5 : 0, g ? Math.round(g[2] * 1e5) / 1e5 : 0, m ? m[0] : '', tx(U, 'name').slice(0, 50), te, co ? co[1].trim() : '', d ? d[3] + '-' + d[2] + '-' + d[1] : '', '', bluFotos_(h).f.length, '', to];
}
/* todas las fotos con las que se publicó y cómo era (estado, disposición, comodidades). Va en vendidos/f-{número}: se baja solo cuando alguien la quiere ver. De cada foto se guarda lo que sigue a «pictures/{número}_» */
function bluFotos_(h) {
  var t = String(h || '').replace(/\\"/g, '"').replace(/\\\//g, '/'), id = (/"property":\{"id":(\d+)/.exec(t) || [])[1], x, V = {}, F = [], m, re; if (!id) return { f: [] }; x = busFicha_(h, id) || {}; delete x.fe; delete x.an; re = new RegExp('https://static\\.tokkobroker\\.com/pictures/' + id + '_([0-9A-Za-z_-]+\\.(?:jpe?g|png|webp))', 'gi');
  while (F.length < 24 && (m = re.exec(t))) if (!V[m[1]]) { V[m[1]] = 1; F.push(m[1]); } x.f = F; return x;
}
function bluDocs_(ids) { var b = base_().replace(/\/documents\/$/, '/documents'), raiz = b.replace(/^.*?\/v1\//, '') + '/vendidos/', O = {}; for (var i = 0; i < ids.length; i += 12) (pedir_(b + ':batchGet', { method: 'post', payload: JSON.stringify({ documents: ids.slice(i, i + 12).map(function (x) { return raiz + x; }) }) }) || []).forEach(function (r) { if (r.found) { var d = doc_(r.found); O[d.id] = cpJ_(d.j, null); } }); return O; }
function bluMeses_(n) { var h = avHoy_(), L = []; for (var i = 0; i < n; i++) L.push(new Date(Date.UTC(+h.slice(0, 4), +h.slice(5, 7) - 1 - i, 1)).toISOString().slice(0, 7)); return L; }
var BLT_ = '0123456789'.split('').map(function (n) { return 't-' + n; });
/* abre varias fichas. El link corto arma la ficha y dice cuál es la definitiva: son dos lecturas, como en busFichas_. Devuelve [código, página] de cada una */
function bluAbre_(L) {
  function lee(K) { return K.length ? UF_.fetchAll(K.map(function (x) { return { url: 'https://ficha.info/p/' + x, method: 'get', followRedirects: true, muteHttpExceptions: true }; })).map(function (r) { var c = r.getResponseCode(); return [c, c === 200 ? r.getContentText() : '']; }) : []; }
  var R = lee(L), S = []; R.forEach(function (r, i) { if (r[0] !== 200 || r[1].replace(/\\"/g, '"').indexOf('"property":{"id":') >= 0) return; var m = /(?:^|[^0-9A-Za-z_])([0-9a-f]{32})(?![0-9A-Za-z])/.exec(r[1]); if (m && m[1] !== L[i]) S.push([i, m[1]]); else r[2] = 1; });
  lee(S.map(function (x) { return x[1]; })).forEach(function (r, n) { R[S[n][0]] = r; }); return R;
}
/* el link con el número de la propiedad y el de un usuario nuestro: muestra la misma propiedad, con los datos de quien comparte. Sirve cuando el de la otra oficina ya no abre */
function bluLink_(i, u) { var A = 'abcdefghij', a = busB62_(i), b = busB62_(u); return A.charAt(a.length) + a + A.charAt(b.length) + b + busB62_(Math.floor(Math.abs(i - u) / 2)) + 'a'; }
var BLU_DIA_ = 300;   /* fichas por día: cada una son dos o más lecturas, y la cuenta tiene un tope diario para todo lo que hace la plataforma */
function bluFichas_() {
  var pr = rbPr_(), t0 = Date.now(), hoy = avHoy_(), M = bluMeses_(15).map(function (m) { return 'v' + m; }).concat(bluMeses_(8).map(function (m) { return 'a' + m; })), D = bluDocs_(M.concat(BLT_)), T = {}, Q = [], V = {}, W = {}, FO = [], n = 0, ok = 0, tel = 0, c1 = {}, c2 = {}, u = 0, nu = 0, la = {}, ult = [], anda, dd = String(pr.getProperty('bluFd') || '').split('|'), lleva = dd[0] === hoy ? +dd[1] || 0 : 0; BLT_.forEach(function (k) { T[k] = D[k] || {}; }); try { u = edUsu_(); } catch (e) {}
  M.forEach(function (m) { (D[m] || []).forEach(function (r) { var k = bluTid_(r), z, y; if (!k || V[k]) return; V[k] = 1; y = T['t-' + k % 10][k]; if (Array.isArray(y) && y.length > 15 || typeof y === 'string' && (new Date(hoy) - new Date(y)) / 864e5 < 20) return; z = bluZona_(r[2])[2]; if (z !== 'CABA' && z !== 'GBA Norte') return; Q.push([r[0], r[14] || '', k]); }); }); Q.sort(function (a, b) { return a[0] < b[0] ? 1 : -1; }); var hay = Q.length, mal = 0; if (hay < 40 && lleva < BLU_DIA_) try { bluAlbum_().forEach(function (k) { var y = T['t-' + k % 10][k]; if (V[k] || Array.isArray(y) || typeof y === 'string' && (new Date(hoy) - new Date(y)) / 864e5 < 20) return; V[k] = 1; Q.push(['', '', k]); }); } catch (e) { console.warn('Álbum: ' + e.message); }
  function cuenta(C, r) { var k = r[0] + (r[2] ? 's' : ''); C[k] = (C[k] || 0) + 1; }
  while (Q.length && Date.now() - t0 < 42000 && lleva + n < BLU_DIA_ && mal < 4) {
    var L = Q.splice(0, 8), H = [], F = bluAbre_(L.map(function (x) { return x[1] || bluLink_(x[2], u); })).map(function (r, i) { var x = L[i], f; cuenta(x[1] ? c1 : c2, r); la[x[1].length] = (la[x[1].length] || 0) + 1; f = r[1] ? bluFicha_(r[1]) : null; if (f) { if (!x[1]) bluAjena_(f); f[12] = x[1] || bluLink_(x[2], u); H[i] = r[1]; } return f; }), O = u ? L.map(function (x, i) { return F[i] || !x[1] ? -1 : i; }).filter(function (i) { return i >= 0; }) : [];
    if (O.length) bluAbre_(O.map(function (i) { return bluLink_(L[i][2], u); })).forEach(function (r, q) { var i = O[q], f = r[1] ? bluFicha_(r[1]) : null; cuenta(c2, r); if (f) { bluAjena_(f); f[12] = bluLink_(L[i][2], u); H[i] = r[1]; nu++; } F[i] = f; });
    L.forEach(function (x, i) { var k = x[2], f = F[i]; n++; if (f) { ok++; f[14] = hoy; if (f[9] && f[9].charAt(0) !== 'o') tel++; if (f[13]) FO.push([k, bluFotos_(H[i])]); } T['t-' + k % 10][k] = f || hoy; W['t-' + k % 10] = 1; }); if (F.some(Boolean)) { mal = 0; ult = []; } else { mal++; L.forEach(function (x) { ult.push(x[2]); }); } if (mal >= 4 && anda === undefined) anda = bluAnda_(u); if (mal >= 4 && anda) { mal = 0; ult = []; } if (c1[429] || c2[429]) break; Utilities.sleep(150);
  }
  /* si no abre ni una que hoy está publicada, no es de las propiedades: se deja para mañana, sin darlas por cerradas */
  if (mal >= 4) ult.forEach(function (k) { delete T['t-' + k % 10][k]; }); if (mal >= 4 && !ok) { pr.setProperty('bluQ', hoy); rbAnda_('bluT', { t: new Date().toISOString(), n: n, ok: ok, f: hay, de: hay, c: c1, d: c2, l: la, u: u ? 1 : 0, no: 1, cn: BLU_CN_ }); return 0; }
  var b = base_().replace(/\/documents\/$/, '/documents'), raiz = b.replace(/^.*?\/v1\//, '') + '/vendidos/f-', nf = 0; for (var i = 0; i < FO.length; i += 150) pedir_(b + ':commit', { method: 'post', payload: JSON.stringify({ writes: FO.slice(i, i + 150).map(function (x) { nf += x[1].f.length; return { update: { name: raiz + x[0], fields: { j: { stringValue: JSON.stringify(x[1]) } } } }; }) }) });
  Object.keys(W).forEach(function (k) { marcar_(k, { t: new Date().toISOString(), j: JSON.stringify(T[k]) }, 'vendidos'); }); pr.setProperty('bluFd', hoy + '|' + (lleva + n)); if (!Q.length || !n || mal >= 4 || lleva + n >= BLU_DIA_) pr.setProperty('bluQ', hoy); rbAnda_('bluT', { t: new Date().toISOString(), n: n, ok: ok, te: tel, nu: nu, fo: nf, f: Q.length, de: hay, c: c1, d: c2, l: la, u: u ? 1 : 0, cn: BLU_CN_, dia: lleva + n, s: Math.round((Date.now() - t0) / 1000) }); return n;
}
/* ¿las fichas abren? Prueba con cuatro de la red que hoy están publicadas */
var BLU_CN_ = '';   /* cómo salió esa prueba, para el registro */
function bluAnda_(u) {
  var L = [], R; try { L = bluAlbum_().sort(function (a, b) { return b - a; }); } catch (e) { BLU_CN_ = e.message; } if (!u || !L.length) { BLU_CN_ = BLU_CN_ || 'sin álbum'; return false; }
  R = bluAbre_([0, 0.25, 0.5, 0.75].map(function (x) { return bluLink_(L[Math.floor(x * L.length)], u); })); BLU_CN_ = L.length + ': ' + R.map(function (r) { return r[0] + (r[2] ? 's' : '') + (r[1] && bluFicha_(r[1]) ? 'ok' : ''); }).join(' '); return / \d+ok/.test(BLU_CN_);
}
/* Cuando una propiedad se vende, su ficha deja de abrir, y BlueSoft avisa recién al cerrar. Por eso se guardan antes las fotos y los datos de las de la red que hoy compiten con las nuestras (Compe.gs):
   el día que se vendan, ya están. Devuelve sus números de Tokko */
function bluAlbum_() {
  var V = {}, t = ''; do { var r = pedir_(base_() + 'compe?pageSize=300&mask.fieldPaths=s' + (t ? '&pageToken=' + encodeURIComponent(t) : '')); (r.documents || []).forEach(function (d) { var S = cpJ_(doc_(d).s, {}); Object.keys(S).forEach(function (k) { if (S[k][3] === 'cb' && /^t\d+$/.test(k)) V[k.slice(1)] = 1; }); }); t = r.nextPageToken; } while (t); return Object.keys(V).map(Number);
}
/* abierta con un link nuestro, los datos de contacto que trae son los nuestros: no dicen quién la vendió */
function bluAjena_(f) { f[8] = ''; f[9] = ''; f[10] = ''; f[15] = ''; return f; }
/* ----- dónde queda cada una -----
   BlueSoft no manda el punto en el mapa. Con la calle, la altura y el partido, el servicio de direcciones del Estado (georef) ubica muchas por pedido. Cada dirección se pregunta una sola vez:
     vendidos/g   j: { «partido|calle altura»: [lat, lng] }   0: no la encontró. Solo la Ciudad y zona norte */
function bluDir_(d) {
  var q = String(d || '').replace(/\s+/g, ' ').split(/\s+piso\s|\s·\s|,|;|\s-\s/i)[0].replace(/\s+(?:p\.?\s?b\.?|dto\.?|dpto\.?|depto\.?|departamento|u\.?f\.?|unidad|entre|e\/|esq\.?|esquina)(?:\s|$).*$/i, '').replace(/\s+al\s+(\d)/i, ' $1').replace(/\s+n[°ºro.]*\s*(\d)/i, ' $1').replace(/(\d{2,5})\/\d+/, '$1').trim(), m = /^(.{3,}?\s\d{3,5})(?!\d)/.exec(q) || /^(.{3,}?\s\d{2})(?!\d)(?!\s+(?:de\b|\d))/i.exec(q); return m && !/\bkm\b/i.test(q) ? m[1] : '';
}
function bluGeoK_(r) { var z = bluZona_(r[2]), q = z[2] === 'CABA' || z[2] === 'GBA Norte' ? bluDir_(r[1]) : ''; return q ? (z[2] === 'CABA' ? 'caba' : brNorm_(z[3])) + '|' + brNorm_(q) : ''; }
function bluGeo_() {
  var t0 = Date.now(), D = bluDocs_(bluMeses_(24).map(function (m) { return 'v' + m; }).concat(bluMeses_(12).map(function (m) { return 'a' + m; })).concat(['g'])), G = D.g || {}, P = [], V = {}, n = 0, ok = 0; delete D.g;
  Object.keys(D).forEach(function (m) { (D[m] || []).forEach(function (r) { var k = bluGeoK_(r), z; if (!k || V[k] || G[k] !== undefined) return; V[k] = 1; z = bluZona_(r[2]); P.push([k, Object.assign({ direccion: bluDir_(r[1]), max: 1, aplanar: true }, z[2] === 'CABA' ? { provincia: 'Ciudad Autónoma de Buenos Aires' } : { provincia: 'Buenos Aires', departamento: /clemente paz/i.test(z[3]) ? 'José C. Paz' : z[3] })]); }); }); var hay = P.length;
  while (P.length && n < 2400 && Date.now() - t0 < 40000) {
    var L = P.splice(0, 300), R = UF_.fetch('https://apis.datos.gob.ar/georef/api/direcciones', { method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify({ direcciones: L.map(function (x) { return x[1]; }) }) }), j; if (R.getResponseCode() >= 300) throw new Error('el servicio respondió ' + R.getResponseCode()); j = JSON.parse(R.getContentText('UTF-8')).resultados || [];
    L.forEach(function (x, i) { var d = ((j[i] || {}).direcciones || [])[0] || {}, la = +d.ubicacion_lat, lo = +d.ubicacion_lon, si = la > -34.95 && la < -34.1 && lo > -59.3 && lo < -58.2; G[x[0]] = si ? [Math.round(la * 1e5) / 1e5, Math.round(lo * 1e5) / 1e5] : 0; n++; if (si) ok++; });
  }
  if (n) marcar_('g', { t: new Date().toISOString(), j: JSON.stringify(G) }, 'vendidos'); rbAnda_('bluG', { t: new Date().toISOString(), n: n, ok: ok, de: hay, f: P.length, s: Math.round((Date.now() - t0) / 1000) }); return n;
}
/* ----- lo que queda para comparar -----
   El precio de cierre suele ser real, pero los datos de la propiedad los carga cada oficina al cerrar, y a veces están mal. Por eso cada fila pasa un control y la que no da queda marcada, con una letra por cada cosa:
     's' sin metros · 'a' los metros no van con los ambientes · 'm' el precio del m² es un disparate para ese barrio y ese tipo · 'p' cerró más de 30% abajo de lo publicado
   Las marcadas no entran en ninguna cuenta, pero se muestran igual: la plataforma dice qué dato no cierra (venDuda) y el asesor lo confirma con quien la vendió antes de usarla.
     vendidos/z-{barrio}   j: [fecha, dirección, zona, tipo, ambientes, metros, cierre, moneda, publicado, días, lat, lng, duda, v|a, oficina, asesor, teléfono, foto, número en Tokko, baños, años, link de la ficha, cuántas fotos, el m² habitual ahí cuando el suyo no cierra]
     tasbase/blue          z: { barrio: [nombre, ventas, cuánto cerró abajo de lo publicado (%), días del medio, m² del medio, con cuántas se sacó cada uno…] }, r: lo mismo por región */
function bluClave_(n) { return brNorm_(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60); }
/* «Argentina | Capital Federal | Belgrano | Belgrano R» es Belgrano; «Buenos Aires | GBA Zona Norte | Vicente López | Olivos», Olivos. Devuelve [barrio, lo más fino, región, partido] */
function bluZona_(u) {
  u = String(u || ''); var P = u.split(/[|>]/.test(u) ? /\s*[|>]\s*/ : /\s*[\/,]\s*/).map(function (x) { return x.trim(); }).filter(Boolean), ca = P.some(function (x) { return /capital federal|^caba$|ciudad autonoma/.test(brNorm_(x)); }), no = P.some(function (x) { return /zona norte|gba norte/.test(brNorm_(x)); });
  var Q = P.filter(function (x) { return !/^(argentina|buenos aires|provincia de buenos aires|g\.?b\.?a\.?.*|gran buenos aires|capital federal|caba|ciudad autonoma.*|zona (norte|sur|oeste).*)$/.test(brNorm_(x)); }); if (!Q.length) return ['', '', ca ? 'CABA' : no ? 'GBA Norte' : '', ''];
  return [ca ? Q[0] : Q[1] || Q[0], Q[Q.length - 1], ca ? 'CABA' : no ? 'GBA Norte' : 'Otra', Q[0]];
}
function bluSlug_(t) { return { Departamento: 'D', PH: 'P', Casa: 'C' }[t] || ''; }
/* el m² que se pide en ese barrio, para el mismo tipo y los mismos ambientes: con eso se ve si los metros pueden ser */
function bluRef_(J) {
  var K = {}; Object.keys(J || {}).forEach(function (id) { var z = J[id], k = bluClave_(z.n); if (!K[k] || Object.keys(z.v || {}).length > Object.keys(K[k].v || {}).length) K[k] = z; });
  return function (zk, op, t, a) { var W = ((K[zk] || {})[op] || {})[bluSlug_(t)], L; if (!W) return 0; a = Math.min(5, a || 0); if (W[a]) return W[a][5]; L = Object.keys(W).map(function (x) { return W[x][5]; }).sort(function (x, y) { return x - y; }); return cpQ(L, 0.5); };
}
function bluDuda_(o, e) {
  var h = o.h, x = o.a ? h / o.a : 0; if (!h) return 's'; if (o.t === 'Terreno' || o.t === 'Cochera') return h < 8 ? 's' : ''; if (h < 12 || o.t === 'Departamento' && h > 900) return 'a';
  if (x && (o.t === 'Departamento' ? x < 9 || x > 80 : o.t === 'PH' || o.t === 'Casa' ? x < 9 || x > 160 : false)) return 'a'; if (e) { var q = o.p / h / e; if (q < 0.45 || q > 1.5) return 'm'; } return '';
}
function bluArma_() {
  var M = bluMeses_(24).map(function (m) { return 'v' + m; }).concat(bluMeses_(12).map(function (m) { return 'a' + m; })), D = bluDocs_(M.concat(BLT_).concat(['g'])), GE = D.g || {}, OF = cpJ_(rbPr_().getProperty('bluOfi'), {}), J = {}, L = [], Z = {}, hoy = avHoy_(); try { J = cpJ_(doc_(pedir_(base_() + 'tasbase/barrios')).j, {}); } catch (e) {} var ref = bluRef_(J), dol = cpDolar_();
  /* por las fichas que abrieron se sabe de quién es cada link, y el teléfono de cada oficina: sirve para sus demás ventas */
  var U = {}, TO = {}, rec = avHoy_(-45); M.forEach(function (m) { (D[m] || []).forEach(function (r) { var k = bluTid_(r), F = k && (D['t-' + k % 10] || {})[k], w; if (!Array.isArray(F)) return; w = F[9] ? bluQuien_(r[14]) : ''; if (w && !(U[w] && U[w][1].charAt(0) !== 'o')) U[w] = [F[8], F[9], F[10]]; if (r[13] && F[15]) { var q = TO[r[13]] = TO[r[13]] || {}; q[F[15]] = (q[F[15]] || 0) + 1; } }); });
  Object.keys(TO).forEach(function (k) { var q = TO[k]; TO[k] = Object.keys(q).sort(function (a, b) { return q[b] - q[a]; })[0]; });
  M.forEach(function (id) { var op = id.charAt(0); (D[id] || []).forEach(function (r) {
    var z = bluZona_(r[2]), t = cpTipo(r[3]), te = t === 'Terreno', id = bluTid_(r), F = id && (D['t-' + id % 10] || {})[id], F = Array.isArray(F) ? F : null, hf = F ? cpHom(te ? 0 : F[0], F[1], te) : 0, Q = F && F[8] ? F.slice(8, 11) : U[bluQuien_(r[14])] || ['', '', ''], as = !/coldwell|inmobiliaria|propiedades/i.test(Q[0]) ? Q[0] : '';   /* los metros con los que se publicó valen más que los que se escribieron al cerrar */
    var o = { op: op, f: r[0], d: r[1], z: z[1] || z[0], k: bluClave_(z[0]), zn: z[0], rg: z[2], t: t, a: F && F[2] || r[4] || 0, h: hf || r[6] || r[7] || 0, p: r[8], m: r[9], pub: r[10] || 0, al: F && F[11] || r[11] || '', g: F && F[5] ? [F[5], F[6]] : GE[bluGeoK_(r)] || null, ref: r[12], of: OF[r[13]] || Q[2] || '', as: as, te: Q[1] || (TO[r[13]] ? 'o' + TO[r[13]] : ''), fo: F && F[7] || r[16] || '', id: id || 0, b: F && F[3] || 0, an: F && F[4] != null ? F[4] : '', lk: F && F[12] && F[14] >= rec ? F[12] : '', nf: F && F[13] || 0, fi: F ? 1 : 0 }; if (o.k && o.p) L.push(o); }); });
  /* la misma operación, cargada por las dos oficinas: vale una, la que tiene más datos */
  L.sort(function (x, y) { return x.f < y.f ? 1 : -1; }); var Y = {}; L = L.filter(function (o) { var q = cpCalle(o.d), k = q ? o.op + q + '|' + o.t + '|' + Math.round(o.p / (o.m === '$' ? 1e4 : 1e3)) : '', u = k && Y[k]; if (u && Math.abs(new Date(u.f) - new Date(o.f)) < 75 * 864e5) { (o.fi && !u.fi ? ['h', 'a', 'fi'] : []).forEach(function (c) { if (o[c]) u[c] = o[c]; }); ['h', 'a', 'pub', 'al', 'g', 'of', 'as', 'te', 'fo', 'id', 'b', 'an', 'lk', 'nf'].forEach(function (c) { if (!u[c] && o[c]) u[c] = o[c]; }); return false; } if (k) Y[k] = o; return true; });
  L.forEach(function (o) {
    var p = o.op === 'v' && o.m === '$' ? (dol ? o.p / dol : 0) : o.p, e = o.op === 'v' && o.m === '$' && !dol ? 0 : ref(o.k, o.op, o.t, o.a); o.du = bluDuda_({ t: o.t, a: o.a, h: o.h, p: p }, e); o.ve = e ? 1 : 0; o.rf = o.du === 'm' ? Math.round(o.op === 'v' && o.m === '$' ? e * dol : e) : 0;
    var n = o.al ? Math.round((new Date(o.f) - new Date(o.al)) / 864e5) : 0; o.n = n >= 4 && n <= 1500 ? n : 0; var r = o.pub ? o.p / o.pub : 0; if (r && r < 0.7) { if (r < 0.3 && o.ve && !o.du) o.pub = 0; else o.du += 'p'; }   /* si el cierre va con la zona y lo publicado es cualquier cosa, lo que está mal es lo publicado */ o.r = r >= 0.7 && r <= 1.08 ? r : 0; if (r > 1.08) o.pub = 0; (Z[o.op + o.k] = Z[o.op + o.k] || []).push(o);
  });
  /* donde no hay números del barrio, el control es contra las demás ventas de la zona */
  Object.keys(Z).forEach(function (k) { ['Departamento', 'PH', 'Casa'].forEach(function (t) { var X = Z[k].filter(function (o) { return o.t === t && !o.du && !o.ve && o.h; }), U = X.map(function (o) { return o.p / o.h; }).sort(function (a, b) { return a - b; }), m; if (U.length < 6) return; m = cpQ(U, 0.5); X.forEach(function (o) { var q = o.p / o.h / m; if (q < 0.45 || q > 2) { o.du = 'm'; o.rf = Math.round(m); } }); }); });
  /* dos en la misma cuadra, con los mismos metros y a precios muy distintos: se marca la que más se aparta de lo habitual en el barrio */
  var PA = {}; L.forEach(function (o) { var q = !o.du && o.h && cpCalle(o.d), k = q ? [o.op, o.k, o.t, o.m, q].join('|') : ''; if (k) (PA[k] = PA[k] || []).push(o); }); Object.keys(PA).forEach(function (k) { PA[k].forEach(function (a) { PA[k].forEach(function (c) {
    if (a === c || a.du || c.du || a.p < c.p * 1.45 || Math.abs(a.h - c.h) > Math.max(1, c.h * 0.03) || Math.abs(new Date(a.f) - new Date(c.f)) > 200 * 864e5) return; var e = ref(a.k, a.op, a.t, a.a) * (a.op === 'v' && a.m === '$' ? dol : 1), w; if (!e) return; w = Math.abs(Math.log(a.p / a.h / e)) > Math.abs(Math.log(c.p / c.h / e)) ? a : c; w.du = 'm'; w.rf = Math.round(e);
  }); }); });
  function num(X) { var B = X.filter(function (o) { return !o.du; }), R = X.filter(function (o) { return o.r; }).map(function (o) { return o.r; }).sort(function (a, b) { return a - b; }), D = X.filter(function (o) { return o.n; }).map(function (o) { return o.n; }).sort(function (a, b) { return a - b; }), M = B.filter(function (o) { return o.h && o.t === 'Departamento'; }).map(function (o) { return o.p / o.h; }).sort(function (a, b) { return a - b; }); return [X.length, R.length ? Math.round((1 - cpQ(R, 0.5)) * 1000) / 10 : 0, D.length ? Math.round(cpQ(D, 0.5)) : 0, M.length ? Math.round(cpQ(M, 0.5)) : 0, R.length, D.length, M.length, X.length - B.length]; }
  var A = {}, S = { v: {}, a: {} }, G = { v: {}, a: {} }, b = base_().replace(/\/documents\/$/, '/documents'), raiz = b.replace(/^.*?\/v1\//, '') + '/', W = []; L.forEach(function (o) { (A[o.k] = A[o.k] || []).push([o.f, o.d, o.z, o.t, o.a, Math.round(o.h * 10) / 10, o.p, o.m, o.pub || 0, o.n, o.g ? o.g[0] : 0, o.g ? o.g[1] : 0, o.du, o.op, o.of, o.as, o.te, o.fo, o.id, o.b, o.an, o.lk, o.nf, o.rf]); });
  ['v', 'a'].forEach(function (op) { var Q = {}; Object.keys(Z).filter(function (k) { return k.charAt(0) === op; }).forEach(function (k) { var X = Z[k]; S[op][k.slice(1)] = [X[0].zn].concat(num(X)); X.forEach(function (o) { [o.rg, 'todas'].forEach(function (g) { if (g) (Q[g] = Q[g] || []).push(o); }); }); }); Object.keys(Q).forEach(function (g) { G[op][g] = num(Q[g]); }); });
  Object.keys(A).forEach(function (k) { W.push({ update: { name: raiz + 'vendidos/z-' + k, fields: { t: { stringValue: hoy }, j: { stringValue: JSON.stringify(A[k]) } } } }); }); for (var i = 0; i < W.length; i += 100) pedir_(b + ':commit', { method: 'post', payload: JSON.stringify({ writes: W.slice(i, i + 100) }) });
  var dq = {}; L.forEach(function (o) { o.du.split('').forEach(function (c) { dq[c] = (dq[c] || 0) + 1; }); });
  marcar_('blue', { t: new Date().toISOString(), n: String(L.length), z: JSON.stringify(S), r: JSON.stringify(G) }, 'tasbase'); rbAnda_('bluA', { t: new Date().toISOString(), n: L.length, z: W.length, du: L.filter(function (o) { return o.du; }).length, dq: dq, fi: L.filter(function (o) { return o.fi; }).length, g: L.filter(function (o) { return o.g; }).length, as: L.filter(function (o) { return o.as; }).length, te: L.filter(function (o) { return o.te; }).length, r: G.v.todas || [] }); try { ceCruza_(L); } catch (e) { rbAnda_('ceE', { t: new Date().toISOString(), e: String(e.message || e).slice(0, 200) }); console.warn('Lo que se vendió cerca: ' + e.message); } return L.length;
}
