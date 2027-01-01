/* ======================= Desde cuándo está publicado cada aviso =======================
   Ni la red de Tokko ni Zonaprop dicen la fecha en la búsqueda, pero los dos numeran los avisos en orden: con el número se sabe cuándo se cargó.
   Tokko: la ficha pública de cada propiedad sí dice el día. Se leen las justas para tener un día conocido cada cinco (en el último año y medio; más atrás alcanza con menos). Entre dos días conocidos
   no hay cómo errarle por más que eso, así que no hace falta abrir la ficha de todas.
   Zonaprop: muchos avisos están en los dos lados, con los dos números. La mayoría se publica el día que se carga: el día que más se repite entre los números vecinos es el de publicación.
   Comprobado el 1/1/2027 con ocho avisos, mirando en Zonaprop «Publicado hace N días»: esos días quedan como puntos fijos (EDK_).
     edT (propiedad de la tarea)   { t: [[número, día]…], z: [[número, día]…], d: último día que se ajustó, e: por cuántos días erraba la cuenta en las últimas fichas leídas }   los días, desde el 1/1/2015
     tkdatos/fechas                z: los avisos que están en los dos lados, [[número en Zonaprop, número en Tokko]…]
   Si una inmobiliaria borra y vuelve a cargar, el número es nuevo: la edad es «por lo menos» esa. */
var ED_ = null, ED0_ = Date.UTC(2015, 0, 1), EDM_ = null, EDZ_ = 0, EDPAR_ = null, EDK_ = [[58220785, '2026-01-28'], [58576257, '2026-03-12'], [58794850, '2026-04-08'], [58845021, '2026-04-14'], [59397131, '2026-06-17'], [60847281, '2026-12-01']];
function edT_() { if (!ED_) { try { ED_ = JSON.parse(rbPr_().getProperty('edT') || 'null'); } catch (e) {} ED_ = ED_ && ED_.t ? ED_ : { t: [], z: [] }; } return ED_; }
function edNum_(f) { return Math.round((Date.parse(String(f).slice(0, 10) + 'T00:00:00Z') - ED0_) / 864e5); }
function edFecha_(n) { return new Date(ED0_ + n * 864e5).toISOString().slice(0, 10); }
function edDe_(k, n) {
  var P = edT_()[k] || [], a, b, h, x, y, m; n = +n; if (!n || P.length < 4) return ''; if (n <= P[0][0]) return edFecha_(P[0][1]); h = edNum_(avHoy_());
  for (x = 0, y = P.length - 1; n <= P[y][0] && y - x > 1;) { m = (x + y) >> 1; if (n <= P[m][0]) y = m; else x = m; } if (n <= P[y][0]) { a = P[x]; b = P[y]; return edFecha_(Math.round(a[1] + (b[1] - a[1]) * (n - a[0]) / (b[0] - a[0]))); }
  b = P[P.length - 1]; a = P[Math.max(0, P.length - 4)]; return edFecha_(Math.min(h, Math.round(b[1] + (n - b[0]) * (b[1] - a[1]) / Math.max(1, b[0] - a[0]))));
}
/* se junta lo que pasa por las búsquedas del día */
function edMira_(o, z) { if (!EDM_) return; if (o.i) EDM_.t[o.i] = 1; if (z && o.i && +o.zi) EDM_.z.push([+o.zi, o.i]); }
/* cada cuántos días hace falta uno conocido */
function edFino_(dia, hoy) { var h = hoy - dia; return h <= 560 ? 5 : h <= 1150 ? 20 : 75; }
/* los puntos que van en orden. Los números no pueden ir para atrás en el tiempo: si alguno rompe el orden, el dato es malo, y quedan los más que se pueda. x[2], si viene, es cuánto vale cada uno */
function edFila_(L) {
  L = L.filter(function (x) { return x[0] > 0 && x[1] > 0; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); var V = [], A = [], i, j, m = -1, R = [];
  for (i = 0; i < L.length; i++) { V[i] = 0; A[i] = -1; if (i && L[i][0] === L[i - 1][0]) { V[i] = -1; continue; } for (j = i - 1; j >= 0; j--) if (V[j] > V[i] && L[j][1] <= L[i][1]) { V[i] = V[j]; A[i] = j; } V[i] += L[i][2] || 1; if (m < 0 || V[i] >= V[m]) m = i; } for (; m >= 0; m = A[m]) R.unshift(L[m]); return R;
}
/* y sin amontonar */
function edOrden_(L, hoy, cada) { var R = []; L = edFila_(L); L.forEach(function (x, i) { var u = R[R.length - 1]; if (u && i < L.length - 1 && x[1] - u[1] < (cada || Math.ceil(edFino_(x[1], hoy) / 2))) return; R.push([x[0], x[1]]); }); return R; }
/* dónde falta un día conocido: [desde qué número, hasta cuál, cuánto falta]. Lo que más falta, primero */
function edHuecos_(P, L, hoy) {
  var H = [], i, d, f; if (!P.length) return L.length ? [[0, 1e12, 99]] : []; for (i = 1; i < P.length; i++) { d = P[i][1] - P[i - 1][1]; f = edFino_(P[i][1], hoy); if (d > f) H.push([P[i - 1][0], P[i][0], d / f, P[i][1]]); }
  d = hoy - P[P.length - 1][1]; if (d > 5) H.push([P[P.length - 1][0], 1e12, d / 5, hoy]); if (L.length && L[0] < P[0][0]) H.push([0, P[0][0], 1.5, 0]); return H.sort(function (a, b) { return b[2] - a[2]; });
}
function edPropias_() { return (PUBL_ || []).map(function (p) { return [+p.id, p.created_at ? edNum_(p.created_at) : 0]; }); }
/* la ficha pública se arma con un usuario de Tokko: el de la cuenta o, si no se lo reconoce, el de cualquiera de los asesores */
function edUsu_() { var V = {}, u = 0, i, a; try { u = busUsu_('', '')[0]; } catch (e) {} for (i = 0; !u && i < (PUBL_ || []).length && Object.keys(V).length < 6; i++) { a = cpAse_(PUBL_[i].id); if (!a || V[a]) continue; V[a] = 1; try { u = busUsu_(a, '')[0]; } catch (e) {} } return u; }
/* fichas, de a ocho, siempre por la mitad del hueco más grande. De paso se anota por cuánto le erraba la cuenta */
function edFichas_(ids, cuantas) {
  var T = edT_(), hoy = edNum_(avHoy_()), V = {}, U = {}, n = 0, u, E, F, L = ids.map(Number).filter(function (x) { if (!(x > 0) || V[x]) return false; V[x] = 1; return true; }).sort(function (a, b) { return a - b; }); T.t.forEach(function (p) { U[p[0]] = 1; });
  if (!L.length || !edHuecos_(T.t, L, hoy).length) return 0; u = edUsu_(); if (!u) return 0;
  while (n < cuantas) {
    E = []; edHuecos_(T.t, L, hoy).some(function (h) { var M = L.filter(function (x) { return x > h[0] && x < h[1] && !U[x]; }), x = !M.length ? 0 : h[1] > 1e11 && h[0] ? M[M.length - 1] : !h[0] && h[1] < 1e11 ? M[0] : M[M.length >> 1]; if (x) { U[x] = 1; E.push(x); } return E.length >= 8 || n + E.length >= cuantas; }); if (!E.length) break;
    F = busFichas_({ i: E }, u); E = E.map(function (x) { var f = F[x] && F[x].fe, p = f && edDe_('t', x); return f ? [x, edNum_(f), p ? Math.abs(edNum_(p) - edNum_(f)) : -1] : [x, 0, -1]; }); n += E.length;
    T.e = (T.e || []).concat(E.filter(function (x) { return x[2] >= 0; }).map(function (x) { return x[2]; })).slice(-60); T.t = edOrden_(T.t.concat(E.map(function (x) { return [x[0], x[1]]; })), hoy);
  } return n;
}
/* de una propiedad de Tokko, su aviso en Zonaprop: { número en Tokko: número en Zonaprop }. Queda unas horas a mano para las búsquedas de los asesores */
function edPar_() {
  if (EDPAR_) return EDPAR_; var c = CacheService.getScriptCache(), t = c.get('edPar'), L; EDPAR_ = {}; if (t) { t.split(',').forEach(function (x) { var p = x.split(':'); EDPAR_[parseInt(p[0], 36)] = parseInt(p[1], 36); }); return EDPAR_; }
  try { L = cpJ_(doc_(pedir_(base_() + 'tkdatos/fechas')).z, []); } catch (e) { L = []; } edParPon_(L); return EDPAR_;
}
function edParPon_(L) { EDPAR_ = {}; L.forEach(function (p) { if (!(EDPAR_[p[1]] > p[0])) EDPAR_[p[1]] = p[0]; }); var t = Object.keys(EDPAR_).map(function (i) { return (+i).toString(36) + ':' + EDPAR_[i].toString(36); }).join(','); try { if (t.length && t.length < 99000) CacheService.getScriptCache().put('edPar', t, 21600); } catch (e) {} }
/* los avisos que están en los dos lados: los de siempre más los de hoy. De los viejos alcanza con una parte */
function edPares_(N) {
  var d = {}, V = {}, L; try { d = doc_(pedir_(base_() + 'tkdatos/fechas')); } catch (e) {} L = cpJ_(d.z, []); var n0 = L.length; L.concat(N).forEach(function (p) { V[p[0]] = p[1]; }); L = Object.keys(V).map(function (k) { return [+k, V[k]]; }).sort(function (a, b) { return a[0] - b[0]; });
  if (L.length > 7000) { var k = L.length - 4000, p = k / 3000, W = []; for (var i = 0; i < 3000; i++) W.push(L[Math.floor(i * p)]); L = W.concat(L.slice(k)); } if (L.length !== n0) marcar_('fechas', { z: JSON.stringify(L), t: new Date().toISOString() }, 'tkdatos'); edParPon_(L); return L;
}
function edZona_(L) {
  var T = edT_(), P = L.map(function (x) { var f = edDe_('t', x[1]); return f ? [x[0], edNum_(f)] : null; }).filter(Boolean).sort(function (a, b) { return a[0] - b[0]; }), k = Math.max(12, Math.min(50, Math.round(P.length / 70))), R = [], s = 0; if (P.length < 60) return 0;
  for (var i = 0; i + k <= P.length; i += k >> 1) { var G = P.slice(i, i + k), D = G.map(function (x) { return x[1]; }).sort(function (a, b) { return a - b; }), m = 0, at = 0, a = 0, b = 0; for (; a < k; a++) { while (b < k && D[b] <= D[a] + 3) b++; if (b - a >= m) { m = b - a; at = a; } } R.push([G[k >> 1][0], D[at + (m >> 1)], m / k]); s += m / k; }
  EDZ_ = Math.round(s / R.length * 100); R = edOrden_(R.filter(function (x) { return x[2] >= 0.15; }).concat(EDK_.filter(function (k) { return k[0] > P[0][0] && k[0] < P[P.length - 1][0]; }).map(function (k) { return [k[0], edNum_(k[1]), 4]; })), edNum_(avHoy_()), 4).slice(-170); if (R.length >= 4) T.z = R; return R.length;
}
/* cuántos huecos quedan en el último año y medio, que es donde importa */
function edFalta_() { var T = edT_(), hoy = edNum_(avHoy_()); return T.t.length < 12 || T.z.length < 6 ? 99 : edHuecos_(T.t, [], hoy).filter(function (h) { return h[2] >= 1.8 && hoy - h[3] <= 560; }).length; }
function edGuarda_() {
  var T = edT_(), e = (T.e || []).slice().sort(function (a, b) { return a - b; }); T.t = T.t.slice(-300); rbPr_().setProperty('edT', JSON.stringify(T));
  rbAnda_('ed', { t: new Date().toISOString(), n: T.t.length, z: T.z.length, de: T.t.length ? edFecha_(T.t[0][1]) : '', zde: T.z.length ? edFecha_(T.z[0][1]) : '', hz: T.z.length ? edFecha_(T.z[T.z.length - 1][1]) : '', f: edFalta_(), e: e.length ? [e.length, cpQ(e, 0.5), cpQ(e, 0.9)] : [], s: EDZ_ });
}
/* antes de la competencia, mientras falte precisión: la búsqueda de dos barrios grandes, mirada de punta a punta, da números de todas las edades. En una más grande las últimas páginas no contestan.
   Devuelve 1 si conviene esperar a la próxima vuelta para hacer las cuentas */
var EDB_ = ['palermo', 'olivos', 'belgrano', 'vicente lopez', 'caballito', 'martinez', 'recoleta', 'san isidro', 'villa urquiza', 'tigre', 'almagro', 'villa crespo'], EDV_ = 6;
function edArranca_() {
  var T = edT_(), pr = rbPr_(), va = +pr.getProperty('edVb') || 0, hoy = edNum_(avHoy_()); if (va >= EDV_ || !edFalta_()) return 0; pr.setProperty('edVb', String(va + 1)); EDM_ = { t: {}, z: [] }; T.t = edOrden_(T.t.concat(edPropias_()), hoy);
  var B = brZonas_().filter(function (z) { return EDB_.indexOf(brNorm_(z.n)) >= 0; }).sort(function (a, b) { return EDB_.indexOf(brNorm_(a.n)) - EDB_.indexOf(brNorm_(b.n)); }); if (!B.length) B = [brZonas_()[va] || { id: 25900 }];
  [0, 1].forEach(function (x) { var z = B[(va * 2 + x) % B.length], q = { op: 'v', tp: [2], z: [z.id] }; if (x && B.length < 2) return; ['red', 'zp'].forEach(function (k) { var a = busLista_(rbLista0_([cpUrl_(q, k, 0)])[0], k), U = []; if (a.e || a.n < 12) return; for (var i = 1; i <= 9; i++) U.push(cpUrl_(q, k, Math.min(a.n - 1, 999, Math.round(a.n * i / 9)))); rbLista0_(U).forEach(function (j) { busLista_(j, k); }); }); });
  edFichas_(Object.keys(EDM_.t), 40); edZona_(edPares_(EDM_.z)); edGuarda_(); EDM_ = null; return edFalta_() > 3 && va + 1 < EDV_ ? 1 : 0;
}
/* en cada vuelta, con lo que pasó por la competencia. Las fichas, una vez por día */
function edAprende_() {
  var T = edT_(), hoy = avHoy_(), M = EDM_, n = 0; EDM_ = null; if (!M) return 0; if (T.d !== hoy) { T.d = hoy; T.t = edOrden_(T.t.concat(edPropias_()), edNum_(hoy)); n = edFichas_(Object.keys(M.t), 16); } if (M.z.length) edZona_(edPares_(M.z)); edGuarda_(); return n;
}
