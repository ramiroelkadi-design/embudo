/* ======================= Los vendidos de la red Coldwell Banker, de BlueSoft =======================
   BlueSoft tiene, de todas las oficinas de la red, en cuánto se cerró cada operación, en cuánto estaba publicada y desde cuándo («Valores de Cierre»). Acá solo se lee.
   Entra con la cuenta que la oficina guardó en Tasaciones (ajustes/gestion: acm.bsUser y acm.bsPass), y únicamente si alguien de la oficina tocó «Conectar BlueSoft».
   Se guarda lo que sirve para comparar: fecha, dirección, zona, tipo, metros, ambientes, precio publicado, precio de cierre y día de alta. Nada de personas, comisiones ni comentarios.
     vendidos/{v|a}{año-mes}   j: las ventas (v) o los alquileres (a) de ese mes, una fila por operación, en el orden de BLU_C_. Lo lee solo esta tarea
   De a pocos meses por vez; los últimos cuatro se vuelven a leer todos los días, porque las oficinas cargan con atraso. bluI dice cuándo se leyó cada uno. */
var BLU_ = 'https://coldwellbanker.qreative.com.ar/api-realestate', BLU_C_ = ['fecha', 'dir', 'ubic', 'tipo', 'amb', 'dorm', 'hom', 'med', 'cierre', 'mon', 'pub', 'alta', 'ref', 'lat', 'lng', 'ofi', 'ase', 'tel'];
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
/* la moneda viene con su código: DOL o USD los dólares, PES o ARS los pesos */
function bluMon_(v, op) { v = bluTx_((v || {}).codigo || v, 12); return /dol|usd|u\$s/i.test(v) ? 'U$S' : /pes|ars|\$/i.test(v) ? '$' : op === 'a' ? '$' : 'U$S'; }
/* quién la cerró: la oficina y el asesor, que son colegas, para poder consultarles por la propiedad. Del cliente no se toma nada */
function bluQuien_(x) {
  var of = '', as = null, te = '', k, K; function obj(v) { return Array.isArray(v) ? v.filter(Boolean)[0] || null : v; } [x, x.propiedad || {}].forEach(function (o) { K = Object.keys(o || {}); K.forEach(function (c) { var v = obj(o[c]); if (!v) return; if (!of && /^(sucursal|oficina)/i.test(c)) of = bluTx_(v.oficina || v, 60); if (!as && /^(asesor|agente)/i.test(c) && !/comprador|cantidad|porcentaje|comision/i.test(c)) as = v; }); });
  if (as && typeof as === 'object') { K = Object.keys(as); k = K.filter(function (c) { return /^(celular|telefono|movil|whatsapp)/i.test(c) && as[c]; })[0]; if (k) te = bluTx_(as[k], 30); if (!of) { k = K.filter(function (c) { return /^(sucursal|oficina)/i.test(c) && as[c]; })[0]; if (k) of = bluTx_(as[k].oficina || as[k], 60); } as = as.nombreCompleto || [as.nombre, as.apellido].filter(Boolean).join(' ') || as.descripcion || ''; }
  as = bluTx_(as, 60); return [of, /^\d*$/.test(as) ? '' : as, te];
}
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
/* una fila, con lo justo. Sin precio de cierre o sin fecha no sirve */
function bluFila_(x, op) {
  if (((x || {}).estado || {}).codigo === 'ANU') return null;   /* anulada */
  var p = (x || {}).propiedad || {}, f = bluDia_((x || {}).fecha), c = bluNum_((x || {}).precioCierre); if (!f || !c) return null; function geo(a, b) { var v = +(p[a] != null ? p[a] : p[b]); return v && Math.abs(v) < 90 ? Math.round(v * 1e5) / 1e5 : 0; }
  return [f, bluTx_(p.direccion), bluTx_(p.ubicacion, 120), bluTx_(p.tipo, 30), bluNum_(p.cantidadAmbientes), bluNum_(p.cantidadHabitaciones), bluNum_(x.superficieHomogeneizada) || bluNum_(p.superficieHomogeneizada), bluNum_(p.superficieMedida), c, bluMon_(x.monedaCierre, op), x.monedaPublicacion && bluMon_(x.monedaPublicacion, op) !== bluMon_(x.monedaCierre, op) ? 0 : bluNum_(x.precioPublicacion) || bluNum_(p.precioPublicacion), bluDia_(p.fechaAlta), bluTx_(p.referencia, 24), geo('geoUbicacionLatitud', 'latitud'), geo('geoUbicacionLongitud', 'longitud')].concat(bluQuien_(x));
}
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
function bluPasada_() {
  var pr = rbPr_(); if (pr.getProperty('bluOn') !== '1' || pr.getProperty('bluPara') === avHoy_()) return 0; var I, hoy = avHoy_(), t0 = Date.now(), n = 0; try { I = JSON.parse(pr.getProperty('bluI') || '{}'); } catch (e) { I = {}; }
  var L = bluFalta_(I, hoy).filter(function (x) { return !x[2] || avMin_() >= 240; }); if (!L.length) { if (pr.getProperty('bluA') === '1') { pr.deleteProperty('bluA'); bluArma_(); } return 0; }   /* con todos los meses leídos, se arma lo que se usa */
  try { while (L.length && Date.now() - t0 < 45000 && n < 20) { var x = L.shift(), r = bluMes_(x[0], x[1]); I[x[0] + x[1]] = hoy; n++; pr.setProperty('bluA', '1'); if (r.x && !I.f) { rbAnda_('bluF', bluForma_(r.x)); I.f = 1; } if (r.L.length >= 15 && !I['p' + x[0]]) { rbAnda_('bluP' + x[0], bluPinta_(r.L)); I['p' + x[0]] = 1; } } }
  catch (e) { rbAnda_('bluE', { t: new Date().toISOString(), e: e.message }); if (e.cod === 'clave') { pr.setProperty('bluPara', hoy); bluEstado_({ e: e.message, eT: new Date().toISOString() }); } console.warn('BlueSoft: ' + e.message); }
  pr.setProperty('bluI', JSON.stringify(I)); if (n) { var q = Object.keys(I).filter(function (k) { return /^[va]\d/.test(k); }).length; rbAnda_('blu', { t: new Date().toISOString(), n: n, m: q, f: bluFalta_(I, hoy).length, s: Math.round((Date.now() - t0) / 1000) }); bluEstado_({ t: new Date().toISOString(), m: q, f: bluFalta_(I, hoy).length, e: '' }); } return n;
}
/* alguien de la oficina tocó «Conectar BlueSoft», o «Desconectar» */
function bluConecta_(x) {
  var pr = rbPr_(), ya = new Date().toISOString(); CacheService.getScriptCache().remove('bluTk'); pr.deleteProperty('bluPara'); if (x.fuera) { pr.deleteProperty('bluOn'); bluEstado_({ on: 0, e: '', t: ya }); return; }
  try { bluEntra_(1); pr.setProperty('bluOn', '1'); bluEstado_({ on: 1, e: '', t: ya }); console.log('BlueSoft conectado'); bluPasada_(); } catch (e) { bluEstado_({ on: 0, e: e.message, eT: ya }); }
}
/* ----- lo que queda para comparar -----
   El precio de cierre suele ser real, pero los datos de la propiedad los carga cada oficina al cerrar, y a veces están mal. Por eso cada fila pasa un control y la que no da queda marcada:
     's' sin metros · 'a' los metros no van con los ambientes · 'm' el precio del m² es un disparate para ese barrio y ese tipo
   Las marcadas se muestran como dudosas y no entran en ninguna cuenta.
     vendidos/z-{barrio}   j: [fecha, dirección, zona, tipo, ambientes, metros, cierre, moneda, publicado, días, lat, lng, duda, v|a, oficina, asesor, teléfono]
     tasbase/blue          z: { barrio: [nombre, ventas, cuánto cerró abajo de lo publicado (%), días del medio, m² del medio, con cuántas se sacó cada uno…] }, r: lo mismo por región */
function bluClave_(n) { return brNorm_(n).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60); }
/* «Argentina | Capital Federal | Belgrano | Belgrano R» es Belgrano; «Buenos Aires | GBA Zona Norte | Vicente López | Olivos», Olivos. Devuelve [barrio, lo más fino, región] */
function bluZona_(u) {
  var P = String(u || '').split(/\s*(?:\||>|\/|,)\s*/).map(function (x) { return x.trim(); }).filter(Boolean), ca = P.some(function (x) { return /capital federal|^caba$|ciudad autonoma/.test(brNorm_(x)); }), no = P.some(function (x) { return /zona norte|gba norte/.test(brNorm_(x)); });
  var Q = P.filter(function (x) { return !/^(argentina|buenos aires|provincia de buenos aires|g\.?b\.?a\.?.*|gran buenos aires|capital federal|caba|ciudad autonoma.*|zona (norte|sur|oeste).*)$/.test(brNorm_(x)); }); if (!Q.length) return ['', '', ca ? 'CABA' : no ? 'GBA Norte' : ''];
  return [ca ? Q[0] : Q[1] || Q[0], Q[Q.length - 1], ca ? 'CABA' : no ? 'GBA Norte' : 'Otra'];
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
  var V = lista_('vendidos').filter(function (d) { return /^[va]\d{4}-\d\d$/.test(d.id); }), J = {}, L = [], Z = {}, hoy = avHoy_(); try { J = cpJ_(doc_(pedir_(base_() + 'tasbase/barrios')).j, {}); } catch (e) {} var ref = bluRef_(J), dol = cpDolar_();
  V.forEach(function (d) { var op = d.id.charAt(0); cpJ_(d.j, []).forEach(function (r) { var z = bluZona_(r[2]), t = cpTipo(r[3]), o = { op: op, f: r[0], d: r[1], z: z[1] || z[0], k: bluClave_(z[0]), zn: z[0], rg: z[2], t: t, a: r[4] || 0, h: r[6] || r[7] || 0, p: r[8], m: r[9], pub: r[10] || 0, al: r[11] || '', g: r[13] && r[14] ? [r[13], r[14]] : null, ref: r[12], of: r[15] || '', as: r[16] || '', te: r[17] || '' }; if (o.k && o.p) L.push(o); }); });
  /* la misma operación, cargada por las dos oficinas: vale una, la que tiene más datos */
  L.sort(function (x, y) { return x.f < y.f ? 1 : -1; }); var Y = {}; L = L.filter(function (o) { var q = cpCalle(o.d), k = q ? o.op + q + '|' + o.t + '|' + Math.round(o.p / (o.m === '$' ? 1e4 : 1e3)) : '', u = k && Y[k]; if (u && Math.abs(new Date(u.f) - new Date(o.f)) < 75 * 864e5) { ['h', 'a', 'pub', 'al', 'g', 'of', 'as', 'te'].forEach(function (c) { if (!u[c] && o[c]) u[c] = o[c]; }); return false; } if (k) Y[k] = o; return true; });
  L.forEach(function (o) {
    var p = o.op === 'v' && o.m === '$' ? (dol ? o.p / dol : 0) : o.p, e = o.op === 'v' && o.m === '$' && !dol ? 0 : ref(o.k, o.op, o.t, o.a); o.du = bluDuda_({ t: o.t, a: o.a, h: o.h, p: p }, e); o.ve = e ? 1 : 0;
    var n = o.al ? Math.round((new Date(o.f) - new Date(o.al)) / 864e5) : 0; o.n = n >= 4 && n <= 1500 ? n : 0; var r = o.pub ? o.p / o.pub : 0; o.r = r >= 0.6 && r <= 1.08 ? r : 0; if (!o.r) o.pub = r ? 0 : o.pub; (Z[o.op + o.k] = Z[o.op + o.k] || []).push(o);
  });
  /* donde no hay números del barrio, el control es contra las demás ventas de la zona */
  Object.keys(Z).forEach(function (k) { ['Departamento', 'PH', 'Casa'].forEach(function (t) { var X = Z[k].filter(function (o) { return o.t === t && !o.du && !o.ve && o.h; }), U = X.map(function (o) { return o.p / o.h; }).sort(function (a, b) { return a - b; }), m; if (U.length < 6) return; m = cpQ(U, 0.5); X.forEach(function (o) { var q = o.p / o.h / m; if (q < 0.45 || q > 2) o.du = 'm'; }); }); });
  function num(X) { var B = X.filter(function (o) { return !o.du; }), R = X.filter(function (o) { return o.r; }).map(function (o) { return o.r; }).sort(function (a, b) { return a - b; }), D = X.filter(function (o) { return o.n; }).map(function (o) { return o.n; }).sort(function (a, b) { return a - b; }), M = B.filter(function (o) { return o.h && o.t === 'Departamento'; }).map(function (o) { return o.p / o.h; }).sort(function (a, b) { return a - b; }); return [X.length, R.length ? Math.round((1 - cpQ(R, 0.5)) * 1000) / 10 : 0, D.length ? Math.round(cpQ(D, 0.5)) : 0, M.length ? Math.round(cpQ(M, 0.5)) : 0, R.length, D.length, M.length, X.length - B.length]; }
  var A = {}, S = { v: {}, a: {} }, G = { v: {}, a: {} }, b = base_().replace(/\/documents\/$/, '/documents'), raiz = b.replace(/^.*?\/v1\//, '') + '/', W = []; L.forEach(function (o) { (A[o.k] = A[o.k] || []).push([o.f, o.d, o.z, o.t, o.a, Math.round(o.h * 10) / 10, o.p, o.m, o.pub || 0, o.n, o.g ? o.g[0] : 0, o.g ? o.g[1] : 0, o.du, o.op, o.of, o.as, o.te]); });
  ['v', 'a'].forEach(function (op) { var Q = {}; Object.keys(Z).filter(function (k) { return k.charAt(0) === op; }).forEach(function (k) { var X = Z[k]; S[op][k.slice(1)] = [X[0].zn].concat(num(X)); X.forEach(function (o) { [o.rg, 'todas'].forEach(function (g) { if (g) (Q[g] = Q[g] || []).push(o); }); }); }); Object.keys(Q).forEach(function (g) { G[op][g] = num(Q[g]); }); });
  Object.keys(A).forEach(function (k) { W.push({ update: { name: raiz + 'vendidos/z-' + k, fields: { t: { stringValue: hoy }, j: { stringValue: JSON.stringify(A[k]) } } } }); }); for (var i = 0; i < W.length; i += 100) pedir_(b + ':commit', { method: 'post', payload: JSON.stringify({ writes: W.slice(i, i + 100) }) });
  marcar_('blue', { t: new Date().toISOString(), n: String(L.length), z: JSON.stringify(S), r: JSON.stringify(G) }, 'tasbase'); rbAnda_('bluA', { t: new Date().toISOString(), n: L.length, z: W.length, du: L.filter(function (o) { return o.du; }).length, r: G.v.todas || [] }); return L.length;
}
