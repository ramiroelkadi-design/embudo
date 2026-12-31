/* ======================= Con la cuenta de Tokko conectada: visualizaciones y consultas exactas =======================
   Lo mismo que antes traía el botón, ahora solo y sin que nadie tenga nada abierto. Solo lee (lista cerrada de Tokko.gs). */
function rbLista0_(L) {   // varias lecturas a la vez; si la sesión venció, entra y repite
  L.forEach(function (u) { if (!LEER_.some(function (r) { return r.test(u); })) throw rbErr_('Consulta no permitida.', 'candado'); });
  function manda() { var C = rbCk_(), ck = Object.keys(C).map(function (k) { return k + '=' + C[k]; }).join('; '); return UrlFetchApp.fetchAll(L.map(function (u) { return { url: TKW + u, method: 'get', followRedirects: false, muteHttpExceptions: true, headers: { Referer: TKW + '/properties/', Cookie: ck, 'X-Requested-With': 'XMLHttpRequest' } }; })); }
  var R = manda(); if (R.some(function (r) { var h = r.getAllHeaders(); return r.getResponseCode() === 401 || (r.getResponseCode() >= 300 && r.getResponseCode() < 400 && /\/(login|not_connected)/.test(h.Location || h.location || '')); })) { rbEntra_(); R = manda(); }
  return R.map(function (r) { if (r.getResponseCode() !== 200) return null; try { return JSON.parse(r.getContentText()); } catch (e) { return null; } });
}
function rbN0_(v) { v = parseFloat(v); return isFinite(v) ? Math.round(v * 10) / 10 : 0; }
function rbConsejos_(q) {
  var S = {}; ((q && q.validations) || []).forEach(function (v) {
    if (/^(ok|complete|success)/i.test(v.status || '')) return; var t = String(v.suggestion || v.message || ''), m;
    if ((m = /m[ií]nimo (\d+) fotos/i.exec(t))) S['Sumar fotos (pide ' + m[1] + ' o más)'] = 1; else if ((m = /m[ií]nimo (\d+) caracter/i.exec(t))) S['Sumar características (pide ' + m[1] + ' o más)'] = 1;
    else if (/fuera del promedio/i.test(t)) S['El precio está fuera del promedio de la zona'] = 1; else if (/por debajo del de avisos/i.test(t)) S['El precio está por debajo de avisos parecidos'] = 1; else if (/por (encima|arriba) del/i.test(t)) S['El precio está por encima de avisos parecidos'] = 1;
    else if (/altura de la direcci/i.test(t)) S['Completar la altura'] = 1; else if (/ubicaci[oó]n \(a nivel barrio\)/i.test(t)) S['Completar el barrio'] = 1; else if (t) S[t.slice(0, 90)] = 1;
  }); return Object.keys(S).slice(0, 4);
}
/* una vez por día: visualizaciones, contactos y calidad de cada aviso en Zonaprop y Mercado Libre */
function rbEstadisticas_() {
  var R = {}, PUB = [], falla = 0; [[4, 'z'], [1, 'm']].forEach(function (pt) { for (var off = 0; off < 2000; off += 100) { var O = rbLee_('/portals/api/v1/publication/?portal_id=' + pt[0] + '&limit=100&offset=' + off, true).objects || []; O.forEach(function (o) { if (o.property_id && o.has_stats) PUB.push({ k: pt[1], por: pt[0], id: o.id, tid: o.property_id, o: o }); }); if (O.length < 100) break; } });
  if (!PUB.length) return 0;
  for (var i = 0; i < PUB.length; i += 10) {
    if (rbQueda_() < 30000) throw rbErr_('Las estadísticas quedan para la próxima.', 'tiempo'); var G = PUB.slice(i, i + 10), J = rbLista0_(G.map(function (p) { return '/portals/' + p.por + '/publication/' + p.id + '/stats_detail/'; }));
    J.forEach(function (j, k) {
      var p = G[k]; if (!j || !j.stats) { falla++; return; } var s = j.stats, v = s.views || {}, q = s.interested || {}, e = s.exposure || {}, x = { v: rbN0_(v.total), i: rbN0_(q.total), w: rbN0_(q.whatsapp_contacts) }, u = [].concat(p.o.url || [])[0];
      if (p.k === 'z') { x.e = rbN0_(e.total); x.f = rbN0_(q.form_contacts); x.s = rbN0_(q.seen_phone_contacts); x.pf = String(s.performance || ''); x.sv = rbN0_(v.segment); x.si = rbN0_(q.segment); var c = rbConsejos_(p.o.quality); if (c.length) x.c = c; if (p.o.quality && p.o.quality.quality_percentage != null) x.q = Math.round(p.o.quality.quality_percentage); }
      if (p.o.starred && !/^simple$/i.test(p.o.starred)) x.n = String(p.o.starred).slice(0, 20); if (u && /^https?:\/\//.test(u)) x.u = u; var r = R[p.tid] = R[p.tid] || {}; if (!r[p.k] || r[p.k].v < x.v) r[p.k] = x;
    }); if (falla > PUB.length * 0.3 + 5) throw rbErr_('Tokko no está entregando las estadísticas.', 'red');
  }
  /* el historial guarda un punto por día (los últimos 26) para mostrar cuánto creció cada aviso */
  var hist = {}, H = {}, S = {}, hoy = avHoy_(), t = new Date().toISOString(); try { hist = JSON.parse(doc_(pedir_(base_() + 'tkdatos/hist')).j || '{}'); } catch (e) {} function dif(a, b) { return Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5); }
  Object.keys(R).forEach(function (tid) {
    var x = R[tid], z = x.z || {}, m = x.m || {}, L = (hist[tid] || []).filter(function (p) { return p[0] !== hoy; }), prev = L.filter(function (p) { return dif(p[0], hoy) >= 5; }).slice(-1)[0], act = [hoy, +z.v || 0, +z.i || 0, +m.v || 0, +m.i || 0]; S[tid] = {}; if (x.z) S[tid].z = x.z; if (x.m) S[tid].m = x.m;
    if (prev) S[tid].d = [dif(prev[0], hoy), Math.max(0, act[1] + act[3] - prev[1] - prev[3])]; H[tid] = L.concat([act]).slice(-26);
  });
  [['stats', { t: t, por: 'automático', j: JSON.stringify(S) }], ['hist', { t: t, j: JSON.stringify(H) }]].forEach(function (d) { var F = {}; Object.keys(d[1]).forEach(function (k) { F[k] = enc_(d[1][k]); }); pedir_(base_() + 'tkdatos/' + d[0], { method: 'patch', payload: JSON.stringify({ fields: F }) }); });
  console.log('Estadísticas de los portales: ' + Object.keys(R).length + ' propiedades, ' + PUB.length + ' avisos' + (falla ? ' (' + falla + ' sin datos)' : '')); return Object.keys(R).length;
}

/* ----- la bandeja de consultas de Tokko dice por qué propiedad preguntaron y qué escribieron ----- */
var PORT_ = { zonaprop: 1, argenprop: 1, mercadolibre: 1, 'mercado libre': 1, proppit: 1, 'red tokko broker': 1 };
function rbConsulta_(n) {
  var w = (/(\d+)$/.exec(n.a.id) || [])[1], o = { w: w }, f = null; function uno(c) { return nodos_(n, clase_(c))[0]; }
  nodos_(n, function (x) { return x.t === 'li' && x.a.title; }).forEach(function (x) { var m = /^(\d\d)\/(\d\d)\/(\d{4}) (\d\d:\d\d)/.exec(x.a.title); if (m && !f) f = m[3] + '-' + m[2] + '-' + m[1] + 'T' + m[4]; }); if (!w || !f) return null; o.f = f;
  var nm = uno('webcontact_name'); if (nm) { o.c = (/^\d+$/.exec(nm.a.title || '') || [''])[0]; o.n = txLimpio_(nm); }
  nodos_(n, function (x) { return Object.keys(x.a).some(function (k) { var m = /open_property_display\((\d+)\)/.exec(x.a[k]); if (m && !o.p) o.p = +m[1]; return !!m; }); }); var ad = uno('web_contact_lead_address'); if (ad) o.d = txLimpio_(ad);
  var tl = uno('webcontact_tag_list'); if (tl) nodos_(tl, function (x) { return x.t === 'div'; }).forEach(function (d) { var t = txLimpio_(d); if (!o.o && PORT_[t.toLowerCase()]) o.o = t; if (/whatsapp/i.test(t)) o.wa = 1; if (/tel[eé]fono/i.test(t)) o.v = 1; });
  var ms = uno('webcontact_msg'); if (ms) { var sinA = function (x) { return x.t ? x.t === 'a' ? '' : x.t === 'br' ? ' ' : x.h.map(sinA).join('') : x.x; }, t = sinA(ms).replace(/\s+/g, ' ').replace(/^\s*\[[^\]]*\]\s*/, '').replace(/El interesado no dej[oó] un mensaje/i, '').trim(); /* primero lo que escribió: lo que agregan los portales es largo y lo dejaba afuera */ t = t.replace(/\s*¡?\s*Luego de contactarlo,? pid[ea] que te califiquen.*$/i, '').replace(/^(.*?)\[Mensaje del cliente\]\s*(.*)$/i, function (_, p, c) { return '[Mensaje del cliente] ' + c + ' [Lead Plus] ' + p; }); if (t.length > 2) o.m = t.slice(0, 400); }
  var ag = nodos_(n, clase_('li_agent_webcontact'))[0]; ag = ag && nodos_(ag, clase_('class_user_tooltip'))[0]; if (ag) o.ag = txLimpio_(ag); return o;
}
/* de la más nueva a la más vieja, hasta la última que ya se había leído */
function rbExactas_(V, ix) {
  var pr = rbPr_(), tope = +pr.getProperty('exMax') || 0, prim = !tope, out = {}, max = tope, An = { t: new Date().toISOString(), tope: tope, q: {} };
  if (prim) buscar_('consultas', [['mes', '>=', avHoy_(-40).slice(0, 7)]]).forEach(function (d) { Object.keys(d.ex || {}).forEach(function (w) { if (+w > tope) tope = max = +w; }); });
  ['assigned', 'new'].forEach(function (cola) {
    for (var k = 0, last = 0; k < (tope ? 12 : 3); k++) {
      var H = rbLee_(k ? '/marketing/more_webcontact_' + cola + '/?last_id=' + last : '/marketing/webcontact/' + cola + '/?'), N = nodos_(arbol_(H), function (n) { return /^webcontact_container_\d+$/.test(n.a.id || ''); }), min = 0, nue = 0, bien = 0, alto = 0;
      N.forEach(function (n) { var w = +/(\d+)$/.exec(n.a.id)[1], o = rbConsulta_(n); if (!min || w < min) min = w; if (w > alto) alto = w; if (o) bien++; if (o && w > tope) { if (!out[w]) nue++; out[w] = o; if (w > max) max = w; } });
      (An.q[cola] = An.q[cola] || []).push([H.length, N.length, bien, nue, min, alto]); if (!k && !N.length) An.f = rbForma_(H);
      if (N.length < 20 || !min || (last && min >= last) || !nue) break; last = min;
    }
  });
  var L = Object.keys(out).map(function (w) { return out[w]; }), g = {}, t = new Date().toISOString(), Pq = {}; ix.p.forEach(function (p) { Pq[p.i] = p.q || ''; });
  L.forEach(function (x) {
    var v = V[x.c], a = v ? (v[1].slice(8) === 'sin' ? '' : v[1].slice(8)) : Pq[x.p] || (x.ag && ix.a.nom[normTxt_(x.ag)]) || '', mes = x.f.slice(0, 7), k = mes + '_' + (a || 'sin'), o = g[k] = g[k] || { a: a, mes: mes, ex: {} }, e = {}; ['c', 'p', 'd', 'f', 'm', 'n', 'o', 'ag', 'wa', 'v'].forEach(function (q) { if (x[q]) e[q] = x[q]; }); o.ex[x.w] = JSON.stringify(e);
  });
  var W = Object.keys(g).map(function (k) { var o = g[k], F = {}, M = ['ase', 'mes', 't']; Object.keys(o.ex).forEach(function (w) { F[w] = { stringValue: o.ex[w] }; M.push('ex.`' + w + '`'); }); return { update: { name: 'projects/' + PROJECT_ID + '/databases/(default)/documents/consultas/' + k, fields: { ase: enc_(o.a), mes: enc_(o.mes), t: enc_(t), ex: { mapValue: { fields: F } } } }, updateMask: { fieldPaths: M } }; });
  if (W.length) pedir_(base_().replace(/\/documents\/$/, '/documents:commit'), { method: 'post', payload: JSON.stringify({ writes: W }) }); if (max > (+pr.getProperty('exMax') || 0)) pr.setProperty('exMax', String(max));
  An.max = max; An.n = L.length; An.m = L.filter(function (x) { return x.m; }).length; An.c = L.filter(function (x) { return x.c; }).length; An.v = L.filter(function (x) { return x.c && V[x.c]; }).length; rbAnda_('con', An); return out;
}
/* cómo viene cada lectura, en números, para mostrarlo al lado de la cuenta conectada (tkdatos/anda). De una pantalla que cambió se anotan solo los nombres de sus partes, nunca lo que dice */
function rbAnda_(k, o) { try { pedir_(base_() + 'tkdatos/anda?updateMask.fieldPaths=' + k, { method: 'patch', payload: JSON.stringify({ fields: Object.assign({}, { [k]: { stringValue: JSON.stringify(o).slice(0, 60000) } }) }) }); } catch (e) { console.warn('Estado de la lectura: ' + e.message); } }
function rbForma_(h) { var S = {}, re = /<([a-z0-9]+)([^>]*)>/gi, m, k; while ((m = re.exec(h))) { var i = /\bid\s*=\s*["']([^"']+)/.exec(m[2]), c = /\bclass\s*=\s*["']([^"']+)/.exec(m[2]); k = m[1] + (i ? '#' + i[1] : '') + (c ? '.' + c[1].trim().replace(/\s+/g, '.') : ''); k = k.replace(/\d+/g, 'N').slice(0, 90); S[k] = (S[k] || 0) + 1; } return Object.keys(S).sort(function (a, b) { return S[b] - S[a]; }).slice(0, 120).map(function (x) { return x + '×' + S[x]; }); }
function rbSesion_(ms) { if (!rbPr_().getProperty('rbCred') || rbPr_().getProperty('rbMal')) return false; RB.ini = Date.now(); RB.fin = RB.ini + ms; RB.entro = 0; RB.leve = 1; return true; }
/* con cada tanda de consultas nuevas: por qué propiedad es cada una y qué dice el mensaje (sale en el aviso al celular) */
function rbDetalle_(L, V, ix) {
  if (!L || !L.length || !rbSesion_(40000)) return; try { var X = rbExactas_(V, ix), P = {}; Object.keys(X).forEach(function (w) { var x = X[w]; if (x.c) P[x.c] = x; }); L.forEach(function (o) { var x = P[String(o.id)]; if (!x) return; o.e = x; if (x.d) o.x.d = x.d; if (x.m) o.m = x.m; if (!o.x.t && x.v) o.x.v = 1; }); } catch (e) { rbAnda_('conE', { t: new Date().toISOString(), e: e.message, c: e.cod || '' }); if (e.cod !== 'uso') console.warn('Consultas exactas: ' + e.message); } finally { rbGuardaCk_(); }
}
/* una pasada por día (a partir de las 5, cuando se renueva el cupo de la base) */
function rbDatos_() {
  if (avMin_() < 300 || rbPr_().getProperty('rbStD') === avHoy_() || !rbSesion_(200000) || !cada_('rbStats', 1)) return; if (!rbTurno_(true)) return;
  try { if (rbEstadisticas_()) rbPr_().setProperty('rbStD', avHoy_()); rbRepaso_(); } catch (e) { if (e.cod !== 'uso') console.warn('Estadísticas: ' + e.message); } finally { rbGuardaCk_(); rbTurno_(false); }
}
/* las consultas de ayer que quedaron sin su propiedad y su mensaje, porque alguien estaba usando la cuenta */
function rbRepaso_() {
  try { var conf = doc_(pedir_(base_() + 'ajustes/gestion')), key = String(conf.tokkoKey || '').trim(), est = JSON.parse(doc_(pedir_(base_() + 'tkdatos/sync')).j || '{}'); if (key && est.v) rbExactas_(est.v, tkIndice_(key, conf)); }
  catch (e) { rbAnda_('conE', { t: new Date().toISOString(), e: e.message, c: e.cod || '' }); if (e.cod !== 'uso') console.warn('Repaso de consultas: ' + e.message); }
}

/* ----- los avisos de cada propiedad en cada portal: el link es para que el asesor lo revise y se lo mande al propietario -----
   Es lo mismo que muestra Tokko en «Difusión». Cada portal tiene un número: una vez por semana se mira cuáles tienen avisos nuestros. */
function rbPortales_() {
  var U = [], P = {}; for (var i = 1; i <= 60; i++) U.push(i); function u(p) { return '/portals/api/v1/publication/?portal_id=' + p + '&limit=1&offset=0'; }
  for (var k = 0; k < U.length; k += 12) { var G = U.slice(k, k + 12); rbLista0_(G.map(u)).forEach(function (j, n) { var o = j && (j.objects || [])[0]; if (!o) return; var l = [].concat(o.url || [])[0]; P[G[n]] = { n: ((j.meta || {}).total_count) || 0, d: String((/^https?:\/\/(?:www\.)?([^\/?#]+)/i.exec(l || '') || [])[1] || ''), k: Object.keys(o).slice(0, 60) }; }); }
  return P;
}
function rbMiraPortales_() {
  if (rbPr_().getProperty('rbPor') || !rbSesion_(60000)) return; if (!rbTurno_(true)) return;
  try { var P = rbPortales_(); rbAnda_('por', { t: new Date().toISOString(), p: P }); if (Object.keys(P).length) rbPr_().setProperty('rbPor', JSON.stringify(Object.keys(P))); } catch (e) { rbAnda_('por', { t: new Date().toISOString(), e: e.message, c: e.cod || '' }); } finally { rbGuardaCk_(); rbTurno_(false); }
}
