/* ======================= La competencia de cada propiedad publicada =======================
   Una vez por día, a partir de las 5, se busca en las redes de Tokko lo que se parece a cada una de las nuestras, con la misma búsqueda de «Buscar propiedades»: solo lee.
   Con eso se sabe dónde queda su precio y qué cambió desde ayer: cuál bajó, cuál se publicó y cuál ya no está. La cuenta es la de Compara.gs (fuentes/75_precio.js).
     compe/{tid}    j: lo encontrado, con las más parecidas. s: los precios de la última vez, para comparar. m: lo que cambió en los últimos 45 días
     s guarda, de cada parecida: [precio, moneda, desde cuándo la vemos, red, qué tan parecida, dirección, llevada a los metros de la nuestra, primer precio que le vimos, día que bajó, día que se cargó, ambientes, m² cubiertos, m² totales, lat, lng, zona]
     compeR/{aid}   j: un resumen de todas las del asesor, para no leer de más: { tid: [cuántas, piden menos, lo mismo, más, precio del medio, qué tan parecidas, movimientos de la semana] }
   Se hace en tandas cortas, entre una sincronización y otra: cpI dice por dónde va. */
var CPR_ = ['red', 'zp', 'cb'], CPZ_ = null;
/* ----- lo que se va sabiendo de todos los avisos -----
   Cada uno compite con varias de las nuestras. Lo que se ve al lado de una sirve para las demás, y para cualquier búsqueda:
     tasbase/bajas     j: { clave: [día de la última baja, cuánto pedía antes, lo más que se le vio pedir] }
     tasbase/salidas   j: [[clave, día que dejó de verse, precio, moneda, dirección, zona, tipo, ambientes, m² cubiertos, m² totales, lat, lng, día que se cargó, primer precio, v|a]…]   Lo que sale rápido suele ser lo que estaba en precio */
var CPM_ = null;
function memAbre_() { if (!CPM_) { CPM_ = { b: {}, x: {}, v: {}, B: {} }; try { CPM_.B = cpJ_(doc_(pedir_(base_() + 'tasbase/bajas')).j, {}); } catch (e) { if (!/404|NOT_FOUND/i.test(String(e.message || ''))) CPM_.mal = 1; } } return CPM_; }   /* si no se pudo leer, no se escribe encima */
function memCierra_() {
  var M = CPM_, ya = new Date().toISOString(), L = [], n0, V = {}; CPM_ = null; if (!M || !Object.keys(M.v).length) return; if (!M.mal && Object.keys(M.b).length) { Object.keys(M.b).forEach(function (k) { M.B[k] = M.b[k]; }); var de = avHoy_(-200); Object.keys(M.B).forEach(function (k) { if (M.B[k][0] < de) delete M.B[k]; }); marcar_('bajas', { t: ya, j: JSON.stringify(M.B) }, 'tasbase'); }
  try { L = cpJ_(doc_(pedir_(base_() + 'tasbase/salidas')).j, []); } catch (e) { if (!/404|NOT_FOUND/i.test(String(e.message || ''))) return; } n0 = L.length; var l0 = avHoy_(-400); L = L.filter(function (r) { if (M.v[r[0]] || r[1] < l0) return false; V[r[0]] = 1; return true; });   /* la que volvió a aparecer no salió */
  Object.keys(M.x).forEach(function (k) { if (!M.v[k] && !V[k]) L.push(M.x[k]); }); if (L.length !== n0 || Object.keys(M.x).length) marcar_('salidas', { t: ya, j: JSON.stringify(L.slice(-5000)) }, 'tasbase');
}
function cpPasada_(todo) {
  var pr = rbPr_(), hoy = avHoy_(); if (!todo && (avMin_() < 300 || pr.getProperty('cpD') === hoy && pr.getProperty('cpV') === String(CP_VER)) || typeof PUBL_ === 'undefined' || !PUBL_ || !PUBL_.length || !todo && ufPara_(16500) || !rbSesion_(85000)) return 0;
  var I; try { I = JSON.parse(pr.getProperty('cpI') || '{}'); } catch (e) { I = {}; } if (I.d !== hoy || I.v !== CP_VER) I = { d: hoy, v: CP_VER, h: [], n: 0, s: 0 };
  try { if (edArranca_()) return 0; } catch (e) { rbAnda_('edE', { t: new Date().toISOString(), c: e.cod || '', e: String(e.message || '').slice(0, 160) }); console.warn('Edad de los avisos: ' + e.message); if (/^(sesion|candado)$/.test(e.cod || '')) return 0; } EDM_ = { t: {}, z: [] }; memAbre_(); try { edPar_(); } catch (e) {}
  var P = PUBL_.filter(function (p) { return I.h.indexOf(+p.id) < 0; }).map(cpSuj_), t0 = Date.now(), n = 0, mal = 0, dol = cpDolar_();
  try {
    while (P.length && rbQueda_() > 22000 && mal < 3) {
      var T = P.splice(0, 3); try { n += cpTanda_(T, dol, hoy); mal = 0; } catch (e) { if (/^(sesion|uso|candado)$/.test(e.cod || '')) throw e; mal++; console.warn('Competencia: ' + e.message); } T.forEach(function (x) { I.h.push(x.tid); });
    }
  } catch (e) { rbAnda_('cpE', { t: new Date().toISOString(), e: String(e.message || '').slice(0, 200) }); if (e.cod !== 'uso') console.warn('Competencia: ' + e.message); } finally { try { memCierra_(); } catch (e) { console.warn('Lo que salió y lo que bajó: ' + e.message); } try { edAprende_(); } catch (e) { console.warn('Edad de los avisos: ' + e.message); } rbGuardaCk_(); }
  I.n += n; I.s += Math.round((Date.now() - t0) / 1000); pr.setProperty('cpI', JSON.stringify(I));
  if (!P.length && I.n) { try { cpResumen_(hoy); pr.setProperty('cpD', hoy); pr.setProperty('cpV', String(CP_VER)); } catch (e) { console.warn('Competencia, resumen: ' + e.message); } } rbAnda_('cp', { t: new Date().toISOString(), n: I.n, de: PUBL_.length, s: I.s, q: P.length }); return n;
}
function cpDolar_() { try { var j = JSON.parse(doc_(pedir_(base_() + 'tasbase/mercado')).may || 'null'); if (j && +j.v > 0) return +j.v; } catch (e) {} try { var x = merMay_(); return x ? +x.v : 0; } catch (e) { return 0; } }
/* la zona donde se busca: la del aviso o, si es una parte de un barrio («Olivos-Vias/Rio», «Palermo Chico», un country), el barrio o la localidad. La distancia se mira después */
function cpZona_(z) {
  if (!CPZ_) { CPZ_ = {}; try { JSON.parse(UF_.fetch('https://ramiroelkadi-design.github.io/embudo/zonas-tokko.json', { muteHttpExceptions: true }).getContentText('UTF-8')).z.forEach(function (x) { CPZ_[x[0]] = x; }); } catch (e) { console.warn('Zonas: ' + e.message); } }
  var x = CPZ_[+z.id], p = x && CPZ_[x[2]]; return p && (x[3] === 'CABA' || CPZ_[p[2]]) ? +p[0] : +z.id || 0;
}
/* la propiedad como la usa la cuenta, y con qué se la busca */
function cpSuj_(p) {
  var O = (p.operations || []).map(function (o) { var r = (o.prices || [])[0] || {}; return { o: o.operation_type === 'Venta' ? 'v' : o.operation_type === 'Alquiler' ? 'a' : '', p: +r.price || 0, m: tkMon_(r.currency) }; }).filter(function (o) { return o.o && o.p; }), o = O.filter(function (x) { return x.o === 'v'; })[0] || O[0], t = cpTipo((p.type || {}).name), te = t === 'Terreno', z = p.location || {}, x = { tid: +p.id, no: 1 };
  if (!o || t === 'Otro' || p.is_denomination) return x; var S = { op: o.o, t: t, a: +p.room_amount || 0, b: +p.bathroom_amount || 0, c: +p.parking_lot_amount || 0, mc: te ? 0 : +p.roofed_surface || 0, mt: te ? +p.surface || +p.total_surface || 0 : +p.total_surface || 0, p: o.p, m: o.m, d: p.address || p.real_address || p.fake_address || '', z: z.name || '' };
  if (p.age != null && p.age !== '' && +p.age >= 0) S.an = +p.age; if (+p.geo_lat && +p.geo_long) S.g = [+p.geo_lat, +p.geo_long]; var zz = cpZona_(z); if (!(S.mc || S.mt) || !zz) return x; return { tid: +p.id, S: S, z: zz, ti: +(p.type || {}).id, pr: String((p.producer || {}).email || '').toLowerCase(), pn: (p.producer || {}).name || '' };
}
function cpBusca_(x, ancho) { return cpPide(x.S, x.ti, [x.z], ancho); }
function cpUrl_(q, k, g) { var x = busDatos_(q, k); if (!x) return ''; x.network = BUS_[k][0]; if (BUS_[k][1]) x.filters.push(BUS_[k][1]); return '/properties/pre_search/?order_by=-id&page=' + g + '&data=' + encodeURIComponent(JSON.stringify(x)); }
/* de a tres propiedades. Primero lo más parecido; si hay poco, se abre. Si hay mucho, se traen hasta tres páginas de cada red */
function cpTanda_(T, dol, hoy) {
  var V = T.filter(function (x) { return x.S; }), R = {}; if (!V.length) return 0;
  function trae(L) { var U = L.filter(function (y) { return y.u; }); for (var i = 0; i < U.length; i += 9) rbLista0_(U.slice(i, i + 9).map(function (y) { return y.u; })).forEach(function (j, n) { var y = U[i + n], l = busLista_(j, y.k), a = R[y.x.tid][y.k] || (R[y.x.tid][y.k] = { L: [], t: 0, n: 0, p: -1 }); if (l.e) { a.e = 1; return; } a.L = a.L.concat(l.L); a.t = l.t; a.n = l.n; a.p = Math.max(a.p, l.p); }); }
  function pagina(x, k, g) { return { x: x, k: k, u: cpUrl_(x.q, k, g) }; } function total(x) { return CPR_.reduce(function (s, k) { return s + ((R[x.tid][k] || {}).t || 0); }, 0); }
  V.forEach(function (x) { R[x.tid] = {}; x.q = cpBusca_(x, 0); x.v = 'a'; }); trae([].concat.apply([], V.map(function (x) { return CPR_.map(function (k) { return pagina(x, k, 0); }); })));
  var C = V.filter(function (x) { return total(x) < 26; }); C.forEach(function (x) { R[x.tid] = {}; x.q = cpBusca_(x, 1); x.v = 'b'; }); if (C.length) trae([].concat.apply([], C.map(function (x) { return CPR_.map(function (k) { return pagina(x, k, 0); }); })));
  var M = []; V.forEach(function (x) { CPR_.forEach(function (k) { var a = R[x.tid][k]; if (a && !a.e) for (var g = 1; g < 3 && g < a.n; g++) M.push(pagina(x, k, g)); }); }); if (M.length) trae(M);
  return cpGuarda_(V, R, dol, hoy);
}
function cpGuarda_(V, R, dol, hoy) {
  var b = base_().replace(/\/documents\/$/, '/documents'), raiz = b.replace(/^.*?\/v1\//, '') + '/', A = {}, W = [], n = 0, Me = memAbre_();
  (pedir_(b + ':batchGet', { method: 'post', payload: JSON.stringify({ documents: V.map(function (x) { return raiz + 'compe/' + x.tid; }) }) }) || []).forEach(function (r) { if (r.found) { var d = doc_(r.found); A[+d.id] = d; } });
  V.forEach(function (x) {
    var S = x.S, L = [], T = {}, d = A[x.tid] || {}, j0 = cpJ_(d.j, {}), s0 = cpJ_(d.s, {}), mv = cpJ_(d.m, []), mal = 0, qv = CP_VER + x.v + JSON.stringify(x.q);
    CPR_.forEach(function (k) { var a = R[x.tid][k]; if (!a || a.e) { mal++; return; } var I = []; a.L.forEach(function (y) { var c = cpLee(y, k, S.op); if (c) { L.push(c); var i = +String(c.k).slice(1); if (i) I.push(i); } }); T[k] = { todo: a.p + 1 >= a.n && qv === j0.qv ? 1 : 0, min: I.length && qv === j0.qv ? Math.min.apply(null, I) : 0, max: ((j0.mx || {})[k]) || 0, hoy: I.length ? Math.max.apply(null, I) : 0 }; });
    if (mal > 1) return; L.forEach(function (c) {
      var a = s0[c.k] || [], B = Me.b[c.k] || Me.B[c.k], q; Me.v[c.k] = 1; if (a[1] === c.m && a[0] && c.p < a[0] * 0.992 && c.p > a[0] * 0.5) { c.bj = hoy; B = Me.b[c.k] = [hoy, a[0], Math.max(a[0], a[7] || 0, (B || [])[2] || 0)]; } else if (a[8] || B) c.bj = (B || [''])[0] > (a[8] || '') ? B[0] : a[8];
      q = Math.max((B || [])[2] || 0, a[1] === c.m && a[7] || 0); if (c.bj && q > c.p * 1.004 && q < c.p * 2) c.p0 = q; });
    var r = cpArma(S, L, dol, hoy), C = r ? r.C : [], s = {}, mx = {}; CPR_.forEach(function (k) { mx[k] = Math.max((T[k] || {}).hoy || 0, (T[k] || {}).max || 0, ((j0.mx || {})[k]) || 0); });
    if (r && d.j) { var N = cpMueve(s0, C, T, hoy); N.forEach(function (w) { var v = w.q === 'x' && s0[w.k]; if (v && v.length > 11) Me.x[w.k] = [w.k, hoy, v[0], v[1], v[5], v[15] || '', S.t, v[10], v[11], v[12], v[13], v[14], v[9] || '', v[7] || v[0], S.op]; }); mv = N.concat(mv.filter(function (m) { return !N.some(function (z) { return z.k === m.k && z.q === m.q && z.f === m.f; }); })); } mv = mv.filter(function (m) { return Date.now() - new Date(m.f + 'T12:00:00Z').getTime() < 45 * 864e5; }).slice(0, 40);
    C.forEach(function (c) { var a = s0[c.k] || []; s[c.k] = [c.p, c.m, a[2] || hoy, c.r, c.lv, c.d, c.eq, a[1] === c.m && a[7] || a[0] || c.p, c.bj || '', c.fe || '', c.a || 0, c.mc || 0, c.mt || 0, c.g ? c.g[0] : 0, c.g ? c.g[1] : 0, c.z || '']; });
    var o = { S: S, qv: qv, mx: mx, tot: {}, n: r ? r.n : 0 }; CPR_.forEach(function (k) { o.tot[k] = (R[x.tid][k] || {}).t || 0; }); if (r) { ['lv', 'H', 'vj', 'cf', 'rs'].forEach(function (k) { o[k] = r[k]; }); o.W = r.W; ['q1', 'q2', 'q3', 'qs'].forEach(function (k) { o[k] = Math.round(r[k] || 0); }); o.E = r.E; o.C = C.slice(0, 30).map(function (c) { var z = {}; Object.keys(c).forEach(function (k) { if (!/^(pt|em)$/.test(k)) z[k] = c[k]; }); z.de = s[c.k][2]; return z; }); o.mis = r.mis.slice(0, 4); }
    var e3 = r && r.n ? cpEn(r.E, S.p) : [0, 0, 0], de = avHoy_(-8), w = mv.filter(function (m) { return m.f >= de && m.q !== 's'; }).slice(0, 5).map(function (m) { var z = {}; ['q', 'k', 'd', 'p', 'm', 'pa', 'f', 'eq', 'a', 'mc', 'mt', 'km', 'u', 'i', 'fo'].forEach(function (k) { if (m[k] != null) z[k] = m[k]; }); return z; });
    W.push({ update: { name: raiz + 'compe/' + x.tid, fields: { ase: { stringValue: cpAse_(x.tid) }, t: { stringValue: new Date().toISOString() }, j: { stringValue: JSON.stringify(o) }, s: { stringValue: JSON.stringify(s) }, m: { stringValue: JSON.stringify(mv) }, r: { stringValue: JSON.stringify(r && r.n ? [r.n, e3[0], e3[1], e3[2], Math.round(r.q2), r.lv, S.p, S.m, S.d, Math.round(cpParte(r, S.p) * 100) / 100, r.vj, r.cf] : []) }, w: { stringValue: JSON.stringify(w) } } } }); n++;
  });
  if (W.length) pedir_(b + ':commit', { method: 'post', payload: JSON.stringify({ writes: W }) }); return n;
}
function cpJ_(t, d) { try { return JSON.parse(t || 'null') || d; } catch (e) { return d; } }
/* de quién es: lo que dice Captaciones, que puede estar cambiado a mano */
var CPA_ = null;
function cpAse_(tid) { if (!CPA_) try { CPA_ = JSON.parse(doc_(pedir_(base_() + 'tkdatos/caps')).j || '{}').v || {}; } catch (e) { CPA_ = {}; } return String((CPA_['tk' + tid] || [])[2] || ''); }
/* lo que se lee al abrir la plataforma: un documento por asesor con todas las suyas. Lo que ya no está publicado se borra a los veinte días */
function cpResumen_(hoy) {
  var A = {}, W = [], V = [], t = '', b = base_().replace(/\/documents\/$/, '/documents'), raiz = b.replace(/^.*?\/v1\//, '') + '/';
  do { var r = pedir_(base_() + 'compe?pageSize=300&mask.fieldPaths=ase&mask.fieldPaths=t&mask.fieldPaths=r&mask.fieldPaths=w' + (t ? '&pageToken=' + encodeURIComponent(t) : '')); (r.documents || []).forEach(function (d) { var x = doc_(d), v = (Date.now() - new Date(x.t || 0).getTime()) / 864e5; if (v > 20) { V.push(d.name); return; } if (v > 2.5 || !x.ase || !x.r) return; (A[x.ase] = A[x.ase] || {})[x.id] = { r: cpJ_(x.r, []), w: cpJ_(x.w, []) }; }); t = r.nextPageToken; } while (t);
  Object.keys(A).forEach(function (a) { var u = 0; try { u = busUsu_(a, '')[0]; } catch (e) {} W.push({ update: { name: raiz + 'compeR/' + a, fields: { t: { stringValue: new Date().toISOString() }, f: { stringValue: hoy }, us: { integerValue: String(+u || 0) }, j: { stringValue: JSON.stringify(A[a]) } } } }); });
  V.slice(0, 200).forEach(function (n) { W.push({ delete: n }); }); for (var i = 0; i < W.length; i += 100) pedir_(b + ':commit', { method: 'post', payload: JSON.stringify({ writes: W.slice(i, i + 100) }) });
}
/* los martes y los viernes a la mañana, un solo aviso por asesor, con lo que se movió desde el anterior. Si no pasó nada, no suena */
function cpAvisa_() {
  var pr = rbPr_(), hoy = avHoy_(), d = new Date(hoy + 'T12:00:00Z').getUTCDay(), m = avMin_(); if ((d !== 2 && d !== 5) || m < 570 || m > 720 || pr.getProperty('cpA') === hoy || pr.getProperty('cpD') !== hoy) return; pr.setProperty('cpA', hoy); var de = avHoy_(d === 2 ? -4 : -3), Q = [];
  lista_('compeR').forEach(function (x) {
    if (x.f !== hoy) return; var J = cpJ_(x.j, {}), L = []; Object.keys(J).forEach(function (tid) { (J[tid].w || []).forEach(function (w) { if (w.f > de && (w.q === 'b' || w.q === 'n' && w.eq && J[tid].r[6] && w.eq < J[tid].r[6])) L.push({ w: w, d: J[tid].r[8] || '' }); }); }); if (!L.length) return; var vi = {}; L = L.filter(function (y) { var k = y.w.q + y.w.k; if (vi[k]) return false; vi[k] = 1; return true; });   /* la misma puede competir con dos de las suyas */
    var B = L.filter(function (y) { return y.w.q === 'b'; }), N = L.length - B.length, y = B[0] || L[0], u = function (n, a, z) { return n === 1 ? a : n + ' ' + z; };
    Q.push({ a: x.id, q: 'zon', u: 'zon', ti: B.length ? 'Bajó de precio ' + u(B.length, 'una parecida a la tuya', 'parecidas a las tuyas').replace(/^(\d)/, '$1') : 'Se publicó ' + u(N, 'una parecida a la tuya', 'parecidas a las tuyas'), tx: (y.d ? 'Compite con ' + avDir_(y.d) + ': ' : '') + (y.w.q === 'b' ? 'pasó de ' + cpPl_(y.w.pa, y.w.m) + ' a ' + cpPl_(y.w.p, y.w.m) : 'pide ' + cpPl_(y.w.p, y.w.m)) + '. Tenés el mensaje listo para contarle al dueño.' });
  });
  Q.forEach(function (q) { q.ti = q.ti.replace(/^Bajó de precio (\d+)/, 'Bajaron de precio $1').replace(/^Se publicó (\d+)/, 'Se publicaron $1'); }); if (Q.length) pushA_(Q);
}
function cpPl_(p, m) { return m + ' ' + cpNum(p); }
