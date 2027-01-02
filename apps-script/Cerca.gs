
/* ======================= Se vendió algo parecido cerca =======================
   Cada vez que Blue.gs arma los cierres de la red, los que antes no estaban se comparan con lo que tiene cada asesor: sus propiedades publicadas y las tasaciones que hizo en el último año.
     vendidos/vi      j: { clave: el día que la vimos por primera vez }. Las oficinas cargan tarde: lo nuevo es lo que recién aparece, no lo que se firmó hoy
     cerca/{asesor}   j: { c: { propiedad: [ventas] }, t: { tasación: [ventas] } }, con los mismos nombres que usa la página (fuentes/81_vendidos.js), más vi, km, eq (llevada a los metros de esta), zk (el barrio) y mis (misma cuadra y mismos metros)
   Van solo las que no tienen ningún dato para confirmar. En días de semana, a la mañana, un solo aviso por asesor: si no hay nada nuevo, no suena. */
var CE_DIAS_ = 45, CE_MAX_ = 6;

function ceClave_(o) { var t = [o.op, o.f, Math.round(o.p), cpCalle(o.d) || cpNorm(o.d).slice(0, 24)].join('|'), h = 5381, g = 52711, i; for (i = 0; i < t.length; i++) { h = (h * 33 ^ t.charCodeAt(i)) >>> 0; g = (g * 31 + t.charCodeAt(i)) >>> 0; } return h.toString(36) + g.toString(36).slice(0, 3); }
/* los barrios de un texto («Olivos-Vias/Maipu», «Boulogne, San Isidro»), para las que no tienen su punto en el mapa */
function ceBarrios_(L) { var V = {}; [].concat(L).forEach(function (t) { String(t || '').split(/,|\/|-(?=Vias|Centro|Qta)/i).forEach(function (x) { var k = bluClave_(x.trim()); if (k && !/^(caba|capital-federal|ciudad-.*|buenos-aires|gba.*|zona-.*|argentina|maipu|rio|centro)$/.test(k)) V[k] = 1; }); }); return Object.keys(V); }
/* lo de cada asesor: q c publicada, t tasación */
function ceSujetos_() {
  var S = [], V = {}, T = {}, L = [], t = '', de = avHoy_(-365);
  (typeof PUBL_ === 'undefined' ? [] : PUBL_ || []).forEach(function (p) { var x = cpSuj_(p), s = x.S, a = s && cpAse_(p.id), zi, c; T[+p.id] = 1; if (!a) return; zi = CPZ_ && CPZ_[cpZona_(p.location || {})]; c = cpCalle(s.d); if (c) V[a + '|' + c] = 1; S.push({ q: 'c', id: String(p.id), a: a, S: s, H: cpHom(s.mc, s.mt, s.t === 'Terreno'), K: ceBarrios_([zi && zi[1], s.z]) }); });
  do { var r = pedir_(base_() + 'tasaciones?pageSize=300&mask.fieldPaths=s&mask.fieldPaths=ase&mask.fieldPaths=creado&mask.fieldPaths=op' + (t ? '&pageToken=' + encodeURIComponent(t) : '')); (r.documents || []).forEach(function (d) { L.push(doc_(d)); }); t = r.nextPageToken; } while (t);
  L.forEach(function (x) {
    var s = x.s || {}, ti = cpTipo(s.tipo), te = ti === 'Terreno', c = cpCalle(s.dir || ''), H, f = String(x.creado || '').slice(0, 10); if (!x.ase || !s.tipo || ti === 'Otro' || f < de || T[+s.tid] || c && V[x.ase + '|' + c]) return; H = cpHom(te ? 0 : +s.m2c, +s.m2t, te); if (!H) return;
    S.push({ q: 't', id: x.id, a: x.ase, de: f, S: { op: x.op === 'alquiler' ? 'a' : 'v', t: ti, a: Math.round(+s.amb) || 0, mc: +s.m2c || 0, mt: +s.m2t || 0, m: x.op === 'alquiler' ? '$' : 'U$S', d: s.dir || '', g: +s.lat && +s.lng ? [+s.lat, +s.lng] : null }, H: H, K: ceBarrios_(s.loc) });
  });
  return S;
}
/* ¿es parecida y está cerca? Más estricto que la lista de vendidas: esto se avisa */
function ceVa_(x, o) {
  var S = x.S, r = o.h / x.H, km, rad = o.rg === 'CABA' ? (S.t === 'Departamento' ? 1.2 : 1.8) : 2; if (o.op !== S.op || o.t !== S.t || o.du || r < 0.72 || r > 1.36 || S.a && o.a && Math.abs(S.a - o.a) > 1) return null;
  km = S.g && o.g ? cpKm(S.g, o.g) : null; if (km != null ? km > rad : x.K.indexOf(o.k) < 0) return null; var c = cpCalle(S.d || ''), mis = c && c === cpCalle(o.d) && Math.abs(r - 1) < 0.04 ? 1 : 0;   /* en la misma cuadra y con los mismos metros: otra unidad del edificio, o la misma propiedad vendida por otro */
  return { mis: mis, km: km == null ? null : Math.round(km * 100) / 100, pt: mis ? 0 : (km == null ? 0.8 : km / rad) + Math.abs(Math.log(r)) * 3 + (S.a && o.a ? Math.abs(S.a - o.a) * 0.35 : 0.2) };
}
function ceFila_(x, o, w) {
  var S = x.S, m = S.m || (S.op === 'a' ? '$' : 'U$S'), R = { f: o.f, d: o.d, z: o.z, t: o.t, a: o.a, h: Math.round(o.h * 10) / 10, p: o.p, m: o.m, pub: o.pub || 0, n: o.n || 0, op: o.op, of: o.of, as: o.as, te: o.te, fo: o.fo, id: o.id, b: o.b, an: o.an, lk: o.lk, nf: o.nf, zk: o.k, vi: o.vi, km: w.km, mis: w.mis }, F = {}; if (o.g) { R.la = o.g[0]; R.ln = o.g[1]; } if (o.m === m) R.eq = Math.round(o.p / o.h * x.H);
  Object.keys(R).forEach(function (k) { if (R[k] || k === 'an' && R[k] === 0 || k === 'km' && R[k] === 0) F[k] = R[k]; }); return F;
}
/* entre varias parecidas, la que cerró muy lejos de las demás suele tener algo mal cargado (dos unidades en una, los metros de otra): no se cuenta */
function ceSinRaras_(M) {
  if (M.length < 4) return M; var V = M.map(function (y) { return y[0].p / y[0].h; }), m = V.slice().sort(function (a, b) { return a - b; })[Math.floor((V.length - 1) / 2)], u = M[0][0].m; if (!m || M.some(function (y) { return y[0].m !== u; })) return M;
  return M.filter(function (y, i) { return V[i] < m * 1.5 && V[i] > m * 0.6; });
}
function ceCruza_(L) {
  var hoy = avHoy_(), de = avHoy_(-CE_DIAS_), lim = avHoy_(-150), D = {}, V, N = {}, R = [], pr = rbPr_(), nue = 0; try { D = doc_(pedir_(base_() + 'vendidos/vi')); } catch (e) { if (!/404|NOT_FOUND/i.test(String(e.message || ''))) throw e; } V = D.j ? cpJ_(D.j, {}) : null;
  L.forEach(function (o) { if (o.f < lim) return; var k = ceClave_(o); o.vi = V && V[k] || (V && o.f > avHoy_(-120) ? hoy : o.f); if (V && !V[k]) nue++; N[k] = o.vi; if (o.vi >= de && !o.du && o.h) R.push(o); });
  var S = ceSujetos_(), A = {}, n = 0; if (!S.some(function (x) { return x.q === 'c'; })) return 0;   /* sin las publicadas a mano no se arma: la próxima pasada */
  S.forEach(function (x) { var M = []; R.forEach(function (o) { if (x.de && o.vi < x.de) return; var w = ceVa_(x, o); if (w) M.push([o, w]); }); M = ceSinRaras_(M); A[x.a] = A[x.a] || { c: {}, t: {} }; if (!M.length) return; n += M.length; A[x.a][x.q][x.id] = M.sort(function (p, q) { return q[1].mis - p[1].mis || (p[0].vi < q[0].vi ? 1 : p[0].vi > q[0].vi ? -1 : p[1].pt - q[1].pt); }).slice(0, CE_MAX_).map(function (y) { return ceFila_(x, y[0], y[1]); }); });
  var b = base_().replace(/\/documents\/$/, '/documents'), raiz = b.replace(/^.*?\/v1\//, '') + '/', ya = new Date().toISOString(), W = Object.keys(A).map(function (a) { return { update: { name: raiz + 'cerca/' + a, fields: { t: { stringValue: ya }, j: { stringValue: JSON.stringify(A[a]) } } } }; });
  W.push({ update: { name: raiz + 'vendidos/vi', fields: { t: { stringValue: ya }, j: { stringValue: JSON.stringify(N) } } } }); pedir_(b + ':commit', { method: 'post', payload: JSON.stringify({ writes: W }) }); if (!pr.getProperty('ceU')) pr.setProperty('ceU', hoy);
  rbAnda_('ce', { t: ya, a: Object.keys(A).length, s: S.length, tas: S.filter(function (x) { return x.q === 't'; }).length, r: R.length, n: n, nue: nue, con: Object.keys(A).filter(function (a) { return Object.keys(A[a].c).length || Object.keys(A[a].t).length; }).length }); return n;
}
/* de lunes a viernes a la mañana, lo que apareció desde el aviso anterior */
function ceAvisa_() {
  var pr = rbPr_(), hoy = avHoy_(), d = new Date(hoy + 'T12:00:00Z').getUTCDay(), m = avMin_(), u = pr.getProperty('ceU'), Q = []; if (!u || u >= hoy || d === 0 || d === 6 || m < 565 || m > 750 || pr.getProperty('bluA') === '1') return; pr.setProperty('ceU', hoy);
  lista_('cerca').forEach(function (x) {
    var J = cpJ_(x.j, {}), L = [], K = {}; ['c', 't'].forEach(function (q) { Object.keys(J[q] || {}).forEach(function (id) { J[q][id].forEach(function (o) { if (o.vi > u) L.push({ q: q, id: id, o: o }); }); }); }); if (!L.length) return; L.forEach(function (y) { K[y.o.f + y.o.d + y.o.p] = 1; });
    var n = Object.keys(K).length, y = L[0], al = y.o.op === 'a', o = y.o, c = L.some(function (z) { return z.q === 'c'; });
    Q.push({ a: x.id, q: 'ven', u: 'ven', ti: (n === 1 ? 'Se ' + (al ? 'alquiló' : 'vendió') + ' una parecida a ' : 'Se cerraron ' + n + ' parecidas a ') + (c ? (n === 1 ? 'la tuya' : 'las tuyas') : 'la que tasaste'), tx: [o.a ? o.a + (o.a === 1 ? ' ambiente' : ' ambientes') : '', cpNum(o.h) + ' m²', cpPl_(o.p, o.m)].filter(Boolean).join(', ') + (o.pub && o.pub > o.p * 1.004 ? ' (pedía ' + cpPl_(o.pub, o.m) + ')' : '') + '. Tenés el mensaje listo para contarle al dueño.' });
  });
  if (Q.length) pushA_(Q);
}
