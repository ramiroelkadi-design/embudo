/* ======================= Desde cuándo está publicado cada aviso =======================
   Ni la red de Tokko ni Zonaprop dicen la fecha en la lista, pero los dos numeran los avisos en orden: con el número se sabe, con pocos días de error, cuándo se cargó.
   Los puntos de referencia salen de las nuestras (Tokko dice qué día se creó cada una), de las fichas públicas de algunas de otras inmobiliarias y, para Zonaprop, de los avisos que están en los dos lados.
     edT (propiedad de la tarea)   { t: [[número, día]…], z: [[número, día]…], d: último día que se ajustó }   los días se cuentan desde el 1/1/2015
   Si una inmobiliaria borra y vuelve a cargar, el número es nuevo: la edad es «por lo menos» esa. */
var ED_ = null, ED0_ = Date.UTC(2015, 0, 1), EDM_ = null;
function edT_() { if (!ED_) { try { ED_ = JSON.parse(rbPr_().getProperty('edT') || 'null'); } catch (e) {} ED_ = ED_ && ED_.t ? ED_ : { t: [], z: [] }; } return ED_; }
function edNum_(f) { return Math.round((Date.parse(String(f).slice(0, 10) + 'T00:00:00Z') - ED0_) / 864e5); }
function edFecha_(n) { return new Date(ED0_ + n * 864e5).toISOString().slice(0, 10); }
function edDe_(k, n) {
  var P = edT_()[k] || [], i, a, b, h; n = +n; if (!n || P.length < 4) return ''; if (n <= P[0][0]) return edFecha_(P[0][1]); h = edNum_(avHoy_());
  for (i = 1; i < P.length; i++) if (n <= P[i][0]) { a = P[i - 1]; b = P[i]; return edFecha_(Math.round(a[1] + (b[1] - a[1]) * (n - a[0]) / (b[0] - a[0]))); }
  b = P[P.length - 1]; a = P[Math.max(0, P.length - 4)]; return edFecha_(Math.min(h, Math.round(b[1] + (n - b[0]) * (b[1] - a[1]) / Math.max(1, b[0] - a[0]))));
}
/* se junta lo que pasa por las búsquedas del día */
function edMira_(o, z) { if (!EDM_) return; if (o.i) EDM_.t[o.i] = 1; if (z && o.i && +o.zi) EDM_.z.push([+o.zi, o.i]); }
/* puntos en orden, sin amontonar: uno cada ocho días alcanza. Uno que va para atrás es un dato malo */
function edOrden_(L, cada) {
  L = L.filter(function (x) { return x[0] > 0 && x[1] > 0; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); var R = [];
  L.forEach(function (x, i) { var u = R[R.length - 1], s = L[i + 1]; if (!u) { R.push(x); return; } if (x[0] === u[0] || x[1] < u[1]) return; if (s && s[1] < x[1] - 20) return; if (x[1] - u[1] < cada && i < L.length - 1) return; R.push(x); }); return R;
}
function edPropias_() { return (PUBL_ || []).map(function (p) { return [+p.id, p.created_at ? edNum_(p.created_at) : 0]; }); }
/* fichas de otras inmobiliarias, donde falta un punto: entre dos que están lejos, o antes del primero */
function edFichas_(ids, cuantas) {
  var T = edT_(), P = T.t, L = ids.map(Number).filter(Boolean).sort(function (a, b) { return a - b; }), E = []; if (!L.length) return 0;
  function medio(a, b) { var M = L.filter(function (x) { return x > a && x < b; }); return M.length ? M[Math.floor(M.length / 2)] : 0; }
  var H = [[0, P.length ? P[0][0] : 1e12, 9999]]; for (var i = 1; i < P.length; i++) if (P[i][1] - P[i - 1][1] > 45) H.push([P[i - 1][0], P[i][0], P[i][1] - P[i - 1][1]]);
  H.sort(function (a, b) { return b[2] - a[2]; }); var g = 0; while (E.length < cuantas && g < 4 && H.length) { var N = []; H.forEach(function (h) { var x = E.length < cuantas ? medio(h[0], h[1]) : 0; if (!x || E.indexOf(x) >= 0) return; E.push(x); N.push([h[0], x, h[2] / 2], [x, h[1], h[2] / 2]); }); H = N.sort(function (a, b) { return b[2] - a[2]; }); g++; }
  if (L[0] < (P.length ? P[0][0] : 1e12) && E.indexOf(L[0]) < 0) E.unshift(L[0]); E = E.slice(0, cuantas); var u = 0, n = 0; try { u = busUsu_('', '')[0]; } catch (e) {} if (!u) return 0;
  for (i = 0; i < E.length; i += 8) { var F = busFichas_({ i: E.slice(i, i + 8) }, u); Object.keys(F).forEach(function (k) { if (F[k].fe) { T.t.push([+k, edNum_(F[k].fe)]); n++; } }); } T.t = edOrden_(T.t, 8); return n;
}
/* Zonaprop: los que también están en Tokko tienen los dos números. Un aviso se puede publicar después de cargarlo, nunca antes: vale lo más nuevo de cada tramo */
function edZona_(L) {
  var T = edT_(), P = L.map(function (x) { var f = edDe_('t', x[1]); return f ? [x[0], edNum_(f)] : null; }).filter(Boolean).sort(function (a, b) { return a[0] - b[0]; }), R = [], k = Math.max(8, Math.ceil(P.length / 40)); if (P.length < 30) return 0;
  for (var i = 0; i < P.length; i += k) { var G = P.slice(i, i + k); if (G.length < 6) break; var D = G.map(function (x) { return x[1]; }).sort(function (a, b) { return a - b; }); R.push([G[Math.floor(G.length / 2)][0], D[Math.floor(D.length * 0.8)]]); }
  var m = 0; R.forEach(function (x) { m = x[1] = Math.max(m, x[1]); }); if (R.length >= 4) T.z = R; return R.length;
}
function edGuarda_() { var T = edT_(); T.t = edOrden_(T.t, 8).slice(-260); rbPr_().setProperty('edT', JSON.stringify(T)); rbAnda_('ed', { t: new Date().toISOString(), n: T.t.length, z: T.z.length, de: T.t.length ? edFecha_(T.t[0][1]) : '', zde: T.z.length ? edFecha_(T.z[0][1]) : '', hz: T.z.length ? edFecha_(T.z[T.z.length - 1][1]) : '' }); }
/* la primera vez: la búsqueda de dos barrios, mirada de punta a punta, da números de todas las edades. En una más grande las últimas páginas no contestan */
function edArranca_() {
  var T = edT_(), pr = rbPr_(), va = +pr.getProperty('edVa') || 0; if (T.t.length >= 12 && T.z.length >= 6 || va > 5) return 0; pr.setProperty('edVa', String(va + 1)); EDM_ = { t: {}, z: [] }; T.t = edOrden_(T.t.concat(edPropias_()), 8);
  var q = { op: 'v', tp: [2], z: [(brZonas_()[va] || { id: 25900 }).id] };
  ['red', 'zp'].forEach(function (k) { var a = busLista_(rbLista0_([cpUrl_(q, k, 0)])[0], k), U = []; if (a.e || a.n < 12) return; for (var i = 1; i <= 9; i++) U.push(cpUrl_(q, k, Math.min(a.n - 1, Math.round(a.n * i / 9)))); rbLista0_(U).forEach(function (j) { busLista_(j, k); }); });
  edFichas_(Object.keys(EDM_.t), 24); edZona_(EDM_.z); edGuarda_(); var n = T.t.length; EDM_ = null; return n;
}
/* ¿la red muestra las reservadas de otras inmobiliarias? Se cuenta una vez por día en cada red, para saber si sirven como señal */
function edReservadas_() {
  var pr = rbPr_(), hoy = avHoy_(); if (pr.getProperty('edRs') === hoy) return; pr.setProperty('edRs', hoy); var q = { op: 'v', tp: [2], z: [51400], rs: 1 }, K = ['red', 'cb', 'zp'], o = { t: new Date().toISOString() };
  rbLista0_(K.map(function (k) { return cpUrl_(q, k, 0); })).forEach(function (j, i) { var a = busLista_(j, K[i]); o[K[i]] = a.e ? 'e' : [a.t, a.L.length, a.L[0] && a.L[0].fe || '']; }); rbAnda_('rsv', o);
}
/* una vez por día, con lo que pasó por la competencia */
function edAprende_() {
  var T = edT_(), hoy = avHoy_(), M = EDM_; EDM_ = null; if (!M || T.d === hoy) return 0; T.d = hoy; T.t = edOrden_(T.t.concat(edPropias_()), 8); edFichas_(Object.keys(M.t), 8); if (M.z.length > 60) edZona_(M.z); edGuarda_(); return T.t.length;
}
