/* ======================= Los números de cada barrio =======================
   Cuánto hay publicado y cuánto se pide en cada barrio o localidad donde trabaja la oficina, por tipo y por ambientes. Sale de las mismas redes que el buscador: solo lee.
   Cada día se miran algunas zonas, así que cada una se renueva más o menos una vez por semana. Queda en tasbase/barrios, que lee cualquiera que entre a la plataforma:
     j   { id de la zona: { n: nombre, p: de qué partido, r: región, t: día, v y a (venta y alquiler): { D, P, C (departamentos, PH y casas): { ambientes: [publicadas, muestra, q1, medio, q3, medio del m²] } }, h: { mes: [m² de 2 y de 3 ambientes, publicadas] } } }
     br  los barrios de la Ciudad según el informe abierto de Brecha (días publicados, cuántos bajaron, cuántos entraron en la semana). Es de uso libre citándolos, con el enlace a https://brechapropiedad.com/informe */
var BRZ_ = ['Olivos', 'Vicente Lopez', 'La Lucila', 'Florida', 'Florida Oeste', 'Munro', 'Villa Martelli', 'Carapachay', 'Villa Adelina', 'Martinez', 'Acassuso', 'San Isidro', 'Beccar', 'Boulogne Sur Mer', 'San Fernando', 'Victoria', 'Tigre', 'Villa Ballester', 'San Martin', 'San Andres', 'Belgrano', 'Nuñez', 'Saavedra', 'Coghlan', 'Villa Urquiza', 'Colegiales', 'Palermo', 'Recoleta', 'Caballito', 'Villa Crespo', 'Almagro'];
var BRC_ = [['v', 'D', 2, [1, 2, 3, 4]], ['v', 'P', 13, [2, 3, 4]], ['v', 'C', 3, [3, 4, 5]], ['a', 'D', 2, [1, 2, 3]]];
function brNorm_(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
/* las zonas: las de nuestras publicadas y las de siempre. Las nuestras van primero */
function brZonas_() {
  cpZona_({ id: 0 }); var Z = {}, N = {}, L = []; function pon(id) { if (!+id || Z[id]) return; var x = CPZ_[id]; if (!x || x[0] === 51400) return; var p = CPZ_[x[2]] || []; Z[id] = 1; L.push({ id: +id, n: x[1], p: p[1] || '', r: x[3] || '' }); }
  (PUBL_ || []).forEach(function (p) { var z = cpZona_(p.location || {}); if (z) N[z] = (N[z] || 0) + 1; }); Object.keys(N).sort(function (a, b) { return N[b] - N[a]; }).forEach(pon);
  var K = {}; Object.keys(CPZ_).forEach(function (id) { var x = CPZ_[id], k = brNorm_(x[1]); if (!/^(CABA|GBA Norte)$/.test(x[3] || '')) return; if (!K[k] || !CPZ_[K[k][2]] && CPZ_[x[2]]) K[k] = x; }); BRZ_.forEach(function (n) { var x = K[brNorm_(n)]; if (x) pon(x[0]); }); return L;
}
/* una vez por día, después de la competencia: dieciséis zonas, así cada una se renueva en la semana. Al principio, de a más, hasta tenerlas todas */
function brPasada_() {
  var pr = rbPr_(), hoy = avHoy_(); if (avMin_() < 330 || pr.getProperty('cpD') !== hoy || pr.getProperty('brZ') === hoy || typeof PUBL_ === 'undefined' || !PUBL_ || !PUBL_.length || ufPara_(15000) || !rbSesion_(80000)) return 0;
  var d = {}, J, n = 0, t0 = Date.now(), dol = cpDolar_(); try { d = doc_(pedir_(base_() + 'tasbase/barrios')); } catch (e) {} J = cpJ_(d.j, {});
  var L = brZonas_().filter(function (z) { return !J[z.id] || J[z.id].t < avHoy_(-6); }).sort(function (a, b) { return (J[a.id] ? J[a.id].t : '') < (J[b.id] ? J[b.id].t : '') ? -1 : 1; }), I = L.slice(0, Object.keys(J).length < 60 ? 45 : 16), listo = true;
  try { for (var i = 0; i < I.length; i++) { if (rbQueda_() < 24000) { listo = false; break; } var x = brMide_(I[i], J[I[i].id], hoy, dol); if (x) { J[I[i].id] = x; n++; } } } catch (e) { rbAnda_('brE', { t: new Date().toISOString(), e: String(e.message || '').slice(0, 200) }); if (!/^(sesion|uso|candado)$/.test(e.cod || '')) console.warn('Barrios: ' + e.message); listo = true; } finally { rbGuardaCk_(); }
  if (n) marcar_('barrios', { j: JSON.stringify(J), t: new Date().toISOString() }, 'tasbase'); if (listo) pr.setProperty('brZ', hoy); rbAnda_('br', { t: new Date().toISOString(), n: n, de: Object.keys(J).length, f: Math.max(0, L.length - n), s: Math.round((Date.now() - t0) / 1000) }); return n;
}
/* los avisos vienen del más nuevo al más viejo: lo que tienen los de la página del medio es la edad del medio. La mitad lleva más que eso */
function brEdad_(c, hoy) { if (!c || c.e || !c.medio) return 0; var D = c.L.slice(c.medio).map(function (x) { return cpDias(x.fe, hoy); }).filter(function (d) { return d != null; }).sort(function (a, b) { return a - b; }); return D.length >= 8 ? Math.round(cpQ(D, 0.5)) : 0; }
/* de cada casillero, la primera página y una del medio, en las dos redes: lo último que se publicó no alcanza para saber cuánto se pide */
function brMide_(z, antes, hoy, dol) {
  var C = [], R = [], O = { n: z.n, p: z.p, r: z.r, t: hoy, v: {}, a: {}, h: (antes || {}).h || {} }, hubo = 0;
  BRC_.forEach(function (b) { b[3].forEach(function (am) { ['red', 'zp'].forEach(function (k) { C.push({ b: b, am: am, k: k, q: { op: b[0], tp: [b[2]], z: [z.id], am: am === 5 ? [5, 9] : [am, am], m: b[0] === 'a' ? 'ARS' : undefined }, L: [] }); }); }); });
  function trae(U) { for (var i = 0; i < U.length; i += 10) rbLista0_(U.slice(i, i + 10).map(function (y) { return cpUrl_(y.c.q, y.c.k, y.g); })).forEach(function (j, n) { var c = U[i + n].c, l = busLista_(j, c.k); if (l.e) { c.e = 1; return; } hubo++; c.t = l.t; c.n = l.n; c.L = c.L.concat(l.L); }); }
  trae(C.map(function (c) { return { c: c, g: 0 }; })); if (!hubo) return null; trae(C.filter(function (c) { return !c.e && c.n > 2; }).map(function (c) { c.medio = c.L.length; return { c: c, g: Math.floor(c.n / 2) }; }));
  C.forEach(function (c, i) { if (i % 2) return; var d = C[i + 1], V = {}, P = [], U = [], m = c.b[0] === 'a' ? '$' : 'U$S'; [c, d].forEach(function (y) { y.L.forEach(function (x) { var o = cpLee(x, y.k, c.b[0]), h, p, hu; if (!o) return; hu = cpHuella(o); if (V[hu]) return; V[hu] = 1; h = cpHom(o.mc, o.mt); p = o.m === m ? o.p : !dol ? 0 : o.m === 'U$S' ? o.p * dol : o.p / dol; if (!p || !h) return; P.push(p); U.push(p / h); }); });
    if (P.length < 6) return; function f(a, b) { return a - b; } P.sort(f); U.sort(f); var W = (O[c.b[0]][c.b[1]] = O[c.b[0]][c.b[1]] || {}); W[c.am] = [Math.max(c.t || 0, d.t || 0), P.length, Math.round(cpQ(P, 0.25)), Math.round(cpQ(P, 0.5)), Math.round(cpQ(P, 0.75)), Math.round(cpQ(U, 0.5))]; var ed = brEdad_(c, hoy) || brEdad_(d, hoy); if (ed) W[c.am].push(ed); });
  var D = O.v.D || {}, me = hoy.slice(0, 7); O.h[me] = [(D[2] || [])[5] || 0, (D[3] || [])[5] || 0, Object.keys(D).reduce(function (s, k) { return s + D[k][0]; }, 0)]; Object.keys(O.h).sort().slice(0, -25).forEach(function (k) { delete O.h[k]; }); return O;
}
/* el informe abierto de Brecha, una vez por semana. Solo lo que se muestra */
function brTrae_() {
  var pr = rbPr_(), hoy = avHoy_(), u = pr.getProperty('brB') || ''; if (u > avHoy_(-6) || pr.getProperty('brI') === hoy) return false; pr.setProperty('brI', hoy);
  try {
    var r = UF_.fetch('https://brechapropiedad.com/api/informe', { muteHttpExceptions: true }); if (r.getResponseCode() !== 200) throw new Error('contestó ' + r.getResponseCode()); var j = JSON.parse(r.getContentText('UTF-8')), B = {}, s = j.semana || {}, b = s.bajaPromedio || {}; if (!j.porBarrio || !j.porBarrio.length) throw new Error('vino sin barrios');
    (j.barrios || []).forEach(function (x) { B[x.barrio] = { a: x.avisos, d: x.diasPromedio, b: x.pctBajaron, c: Math.abs(x.bajaPromedioPct || 0) }; }); j.porBarrio.forEach(function (x) { var y = B[x.barrio] = B[x.barrio] || { a: x.avisos, d: x.diasPromedio }, w = x.semana || {}; y.n = w.nuevos || 0; y.j = w.bajaron || 0; if (x.porAmbientes && x.porAmbientes.length) y.m = x.porAmbientes.map(function (m) { return [m.ambientes, m.avisos, m.diasPromedio, m.precioPromedioUSD, m.m2PromedioUSD]; }); });
    marcar_('barrios', { br: JSON.stringify({ t: String(j.dataAl || hoy).slice(0, 10), d: (j.diasPublicado || {}).promedio, dm: (j.diasPublicado || {}).mediana, b: (j.rebajas || {}).pctBajaron, c: Math.abs((j.rebajas || {}).recorteMedioPct || 0), n: s.nuevos, j: s.bajaron, jp: b.pct, ju: b.usd, B: B }) }, 'tasbase'); pr.setProperty('brB', hoy); return true;
  } catch (e) { rbAnda_('brB', { t: new Date().toISOString(), e: String(e.message || '').slice(0, 160) }); console.warn('Informe de Brecha: ' + e.message); return false; }
}
