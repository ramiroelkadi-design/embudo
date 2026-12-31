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
/* en Tokko cada asesor es una «sucursal», y la bandeja muestra las que se le piden: si no se le dice nada, solo las del usuario que entró. Con un usuario que no atiende
   a nadie venía vacía y no llegaba ningún mensaje. Se piden todas, más el 0, que son las que no tienen sucursal */
function rbRamas_() {
  var ca = CacheService.getScriptCache(), v = ca.get('rbRamas'); if (v) return JSON.parse(v); var j = rbLee_('/user/get_user_branches_config', true) || {}, L = [0];
  [].concat(j.branches || []).forEach(function (b) { var n = +(b && b.id); if (n && L.indexOf(n) < 0) L.push(n); });
  v = { q: 'branches=' + encodeURIComponent(JSON.stringify(L)) + '&teams=' + encodeURIComponent('[]'), n: L.length - 1, ok: [].concat(j.branches_allowed || []).length }; if (v.n) ca.put('rbRamas', JSON.stringify(v), 21600); return v;
}
/* de la más nueva a la más vieja, hasta la última que ya se había leído. Si no alcanza el tiempo, lo que falta queda anotado (exHueco) y sigue en la próxima */
function rbExactas_(V, ix) {
  var pr = rbPr_(), tope = +pr.getProperty('exMax') || 0, prim = !tope, out = {}, max = tope, An = { t: new Date().toISOString(), tope: tope, q: {} }, hu = {}, ra = rbRamas_(); An.r = [ra.n, ra.ok]; try { hu = JSON.parse(pr.getProperty('exHueco') || '{}'); } catch (e) {}
  if (prim) buscar_('consultas', [['mes', '>=', avHoy_(-40).slice(0, 7)]]).forEach(function (d) { Object.keys(d.ex || {}).forEach(function (w) { if (+w > tope) tope = max = +w; }); });
  function baja(cola, ini, piso) {   /* devuelve 0 si llegó, o la última que leyó */
    for (var k = 0, last = ini; k < (piso ? 60 : 3); k++) {
      if (k && rbQueda_() < 9000) return last;
      var H = rbLee_(last ? '/marketing/more_webcontact_' + cola + '/?last_id=' + last + '&' + ra.q : '/marketing/webcontact/' + cola + '/?' + ra.q), N = nodos_(arbol_(H), function (n) { return /^webcontact_container_\d+$/.test(n.a.id || ''); }), min = 0, nue = 0;
      N.forEach(function (n) { var w = +/(\d+)$/.exec(n.a.id)[1], o = rbConsulta_(n); if (!min || w < min) min = w; if (o && w > piso) { if (!out[w]) nue++; out[w] = o; if (w > max) max = w; } });
      (An.q[cola] = An.q[cola] || []).push([N.length, nue]); if (N.length < 20 || !min || (last && min >= last) || !nue) return 0; last = min;
    } return piso ? last : 0;
  }
  ['assigned', 'new'].forEach(function (cola) { var h = hu[cola], f = baja(cola, 0, tope); if (f) hu[cola] = { a: f, b: h ? h.b : tope }; else if (h) { f = baja(cola, h.a, h.b); if (f) h.a = f; else delete hu[cola]; } });
  var L = Object.keys(out).map(function (w) { return out[w]; }), g = {}, t = new Date().toISOString(), Pq = {}; ix.p.forEach(function (p) { Pq[p.i] = p.q || ''; });
  L.forEach(function (x) {
    var v = V[x.c], a = v ? (v[1].slice(8) === 'sin' ? '' : v[1].slice(8)) : Pq[x.p] || (x.ag && ix.a.nom[normTxt_(x.ag)]) || '', mes = x.f.slice(0, 7), k = mes + '_' + (a || 'sin'), o = g[k] = g[k] || { a: a, mes: mes, ex: {} }, e = {}; ['c', 'p', 'd', 'f', 'm', 'n', 'o', 'ag', 'wa', 'v'].forEach(function (q) { if (x[q]) e[q] = x[q]; }); o.ex[x.w] = JSON.stringify(e);
  });
  var W = Object.keys(g).map(function (k) { var o = g[k], F = {}, M = ['ase', 'mes', 't']; Object.keys(o.ex).forEach(function (w) { F[w] = { stringValue: o.ex[w] }; M.push('ex.`' + w + '`'); }); return { update: { name: 'projects/' + PROJECT_ID + '/databases/(default)/documents/consultas/' + k, fields: { ase: enc_(o.a), mes: enc_(o.mes), t: enc_(t), ex: { mapValue: { fields: F } } } }, updateMask: { fieldPaths: M } }; });
  if (W.length) pedir_(base_().replace(/\/documents\/$/, '/documents:commit'), { method: 'post', payload: JSON.stringify({ writes: W }) }); if (max > (+pr.getProperty('exMax') || 0)) pr.setProperty('exMax', String(max)); if (Object.keys(hu).length) pr.setProperty('exHueco', JSON.stringify(hu)); else pr.deleteProperty('exHueco');
  An.max = max; An.n = L.length; An.m = L.filter(function (x) { return x.m; }).length; An.c = L.filter(function (x) { return x.c; }).length; if (Object.keys(hu).length) An.hu = 1; rbAnda_('con', An); return out;
}
/* cómo viene cada lectura, en números, para mostrarlo al lado de la cuenta conectada (tkdatos/anda). */
function rbAnda_(k, o) { try { pedir_(base_() + 'tkdatos/anda?updateMask.fieldPaths=' + k, { method: 'patch', payload: JSON.stringify({ fields: Object.assign({}, { [k]: { stringValue: JSON.stringify(o).slice(0, 60000) } }) }) }); } catch (e) { console.warn('Estado de la lectura: ' + e.message); } }
function rbSesion_(ms) { if (!rbPr_().getProperty('rbCred') || rbPr_().getProperty('rbMal')) return false; RB.ini = Date.now(); RB.fin = RB.ini + ms; RB.entro = 0; RB.leve = 1; return true; }
/* con cada tanda de consultas nuevas: por qué propiedad es cada una y qué dice el mensaje (sale en el aviso al celular) */
function rbDetalle_(L, V, ix) {
  if (!L || !L.length || !rbSesion_(40000)) return; try { var X = rbExactas_(V, ix), P = {}; Object.keys(X).forEach(function (w) { var x = X[w]; if (x.c) P[x.c] = x; }); L.forEach(function (o) { var x = P[String(o.id)]; if (!x) return; o.e = x; if (x.d) o.x.d = x.d; if (x.m) o.m = x.m; if (!o.x.t && x.v) o.x.v = 1; }); if (L.some(function (o) { return !o.e; })) CacheService.getScriptCache().put('exFalta', '1', 3600); } catch (e) { rbAnda_('conE', { t: new Date().toISOString(), e: e.message, c: e.cod || '' }); if (e.cod !== 'uso') console.warn('Consultas exactas: ' + e.message); } finally { rbGuardaCk_(); }
}
/* a veces entra a la agenda de Tokko unos segundos antes que a la bandeja: se vuelve a mirar en los minutos siguientes, hasta cuatro veces */
function rbFalta_() {
  var ca = CacheService.getScriptCache(), n = +(ca.get('exFalta') || 0); if (!n) return; if (n > 4) { ca.remove('exFalta'); return; } ca.put('exFalta', String(n + 1), 3600);
  if (!rbSesion_(40000)) return; try { var R = rbRepaso_(); if (R && Object.keys(R).length) ca.remove('exFalta'); } finally { rbGuardaCk_(); }
}
/* una pasada por día (a partir de las 5, cuando se renueva el cupo de la base) */
function rbDatos_() {
  if (avMin_() < 300 || rbPr_().getProperty('rbStD') === avHoy_() || !rbSesion_(200000) || !cada_('rbStats', 1)) return; if (!rbTurno_(true)) return;
  try { if (rbEstadisticas_()) rbPr_().setProperty('rbStD', avHoy_()); rbRepaso_(); } catch (e) { if (e.cod !== 'uso') console.warn('Estadísticas: ' + e.message); } finally { rbGuardaCk_(); rbTurno_(false); }
}
/* las consultas de ayer que quedaron sin su propiedad y su mensaje, porque alguien estaba usando la cuenta */
function rbRepaso_() {
  try { var conf = doc_(pedir_(base_() + 'ajustes/gestion')), key = String(conf.tokkoKey || '').trim(), est = JSON.parse(doc_(pedir_(base_() + 'tkdatos/sync')).j || '{}'); if (key && est.v) return rbExactas_(est.v, tkIndice_(key, conf)); }
  catch (e) { rbAnda_('conE', { t: new Date().toISOString(), e: e.message, c: e.cod || '' }); if (e.cod !== 'uso') console.warn('Repaso de consultas: ' + e.message); }
}

/* ----- los avisos de cada propiedad en cada portal: el link es para que el asesor lo revise y se lo mande al propietario -----
   Es lo que Tokko muestra en «Difusión». Queda en publi/{tid} { ase, t, j: [{ n nombre, u link, s '' publicado · a con una advertencia · e con error · n no recibe ese tipo de propiedad · p en proceso, e por qué, f desde cuándo }] }
   y, en la captación, un resumen (pb: n links, e errores, a advertencias, p en proceso). Las que se acaban de publicar se miran cada media hora hasta que están en los
   tres portales grandes; las demás, una vez por día, de madrugada. El asesor puede pedir que se mire la suya en el momento (cola 'pub'). */
var PUB_N = { '4_0': 'Zonaprop', '1_0': 'Mercado Libre', '26_0': 'Argenprop', '2_4': 'Proppit', '2_66': 'Terrenos y Quintas', '2_217': 'MetroProp', '2_216': 'Kasafinder', '2_213': 'JamesEdition', '2_218': 'Mubia', '2_211': 'Región 20', '2_11': 'Doomos' }, PUB_D = { 'argenprop.com': 'Argenprop', 'inmuebles.clarin.com': 'Clarín Inmuebles', 'buscainmueble.com': 'Buscainmueble' };
function pubLista_(O) {
  var L = []; O.forEach(function (o) {
    var k = o.portal_id + '_' + (+o.subportal_id || 0), st = +o.status_id, m = /^(\d\d)\/(\d\d)\/(\d{4})/.exec(o.created_at || ''), x = { n: PUB_N[k] || '', f: m ? m[3] + '-' + m[2] + '-' + m[1] : '' }, U = [].concat(o.url || []).filter(function (u) { return /^https?:\/\//.test(u); }), er = [].concat(o.error || []).filter(function (t) { return typeof t === 'string'; }).join(' ').replace(/\s+/g, ' ').slice(0, 260);
    if (st === 4 || !U.length) { x.n = x.n || 'Otro portal'; x.s = st !== 4 ? 'p' : /no est[aá] soportad/i.test(er) ? 'n' : 'e'; if (er) x.e = er; L.push(x); return; }   /* n: el portal no recibe ese tipo de propiedad. No es un error que se pueda corregir */
    U.forEach(function (u) { var d = ((/^https?:\/\/(?:www\.)?([^\/?#]+)/i.exec(u) || [])[1] || '').toLowerCase(), y = { n: PUB_D[d] || x.n || d, u: u, f: x.f, s: st === 5 ? 'a' : '' }; if (st === 5 && er) y.e = er; L.push(y); });
  }); return L;
}
/* Proppit es un link que adentro tiene los de otros seis portales: se cambian por los de cada uno */
function pubProppit_(X) {   // X: [{ L: lista, i: cuál es el de Proppit }]
  for (var i = 0; i < X.length; i += 15) {
    var G = X.slice(i, i + 15), R = UrlFetchApp.fetchAll(G.map(function (x) { return { url: x.L[x.i].u, followRedirects: false, muteHttpExceptions: true }; })), K = [];
    R.forEach(function (r, n) { var h = r.getAllHeaders(), id = (/property-links\/([0-9a-f-]{30,40})/i.exec(String(h.Location || h.location || '') + ' ' + (r.getResponseCode() < 300 ? r.getContentText().slice(0, 20000) : '')) || [])[1]; if (id) K.push([G[n], id]); });
    if (K.length) UrlFetchApp.fetchAll(K.map(function (k) { return { url: 'https://api.proppit.com/property-links/' + k[1], muteHttpExceptions: true }; })).forEach(function (r, n) {
      var D = []; try { D = JSON.parse(r.getContentText()).data || []; } catch (e) {} D = D.filter(function (d) { return d && /^https:\/\//.test(d.link || ''); }); if (!D.length) return;
      var x = K[n][0], p = x.L[x.i]; x.L.splice.apply(x.L, [x.i, 1].concat(D.map(function (d) { return { n: String(d.site || '').slice(0, 30) || 'Proppit', u: d.link, f: p.f, s: p.s }; })));
    });
  }
}
function pubLee_(T, ix, de) {   // T: los números de propiedad. Devuelve { tid: [cuántos links, cuántos de los tres grandes, huella] }
  var S = {}, Q = {}, W = [], C = [], t = new Date().toISOString(), raiz = 'projects/' + PROJECT_ID + '/databases/(default)/documents/'; ix.p.forEach(function (p) { Q[p.i] = p.q || ''; }); if (de) Object.assign(Q, de);
  for (var i = 0; i < T.length; i += 10) {
    if (i && rbQueda_() < 25000) break; var G = T.slice(i, i + 10), J = rbLista0_(G.map(function (id) { return '/portals/api/v1/publication/?property_id=' + id + '&limit=60&offset=0'; })), X = [], LL = J.map(function (j) { return j && j.objects ? pubLista_(j.objects) : null; });
    LL.forEach(function (L) { if (L) L.forEach(function (x, n) { if (/^https:\/\/links\.proppit\.com\//.test(x.u || '')) X.push({ L: L, i: n }); }); }); try { pubProppit_(X); } catch (e) { console.warn('Proppit: ' + e.message); }
    LL.forEach(function (L, n) { if (L) C.push([G[n], L]); });
  }
  C.forEach(function (c) {
    var L = c[1], n = L.filter(function (x) { return x.u; }).length, js = JSON.stringify(L), h = huella_(js).slice(0, 8), g = ['Zonaprop', 'Argenprop', 'Mercado Libre'].filter(function (g) { return L.some(function (x) { return x.n === g && x.u; }); }).length, pb = { n: n, g: g, t: t }; [['e', 'e'], ['a', 'a'], ['p', 'p']].forEach(function (k) { var q = L.filter(function (x) { return x.s === k[0]; }).length; if (q) pb[k[1]] = q; }); S[c[0]] = [n, g, h];
    if (c[2] !== h) W.push({ h: h, w: [{ update: { name: raiz + 'publi/' + c[0], fields: { ase: enc_(Q[c[0]] || ''), t: enc_(t), j: enc_(js) } } }, { update: { name: raiz + 'captaciones/tk' + c[0], fields: { pb: enc_(pb) } }, updateMask: { fieldPaths: ['pb'] }, currentDocument: { exists: true } }], id: c[0] });
  }); S._w = W; return S;
}
function pubGuarda_(W, V) {   /* de a pocas: si una captación todavía no está en la plataforma, no frena a las demás */
  var url = base_().replace(/\/documents\/$/, '/documents:commit'), n = 0; W = W.filter(function (x) { return !V[x.id] || V[x.id][2] !== x.h; });
  W.forEach(function (x) { try { pedir_(url, { method: 'post', payload: JSON.stringify({ writes: x.w }) }); n++; } catch (e) { x.no = 1; } }); return n;
}
function pubPasada_(ya) {
  var ca = CacheService.getScriptCache(), pr = rbPr_(), h = +Utilities.formatDate(new Date(), ZONA_AR_, 'H'), V = {}, hs = Date.now() / 36e5, conf, key, ix, T; if (!ya && ca.get('pubNo')) return 0;
  try { V = JSON.parse(doc_(pedir_(base_() + 'tkdatos/pubv')).j || '{}'); } catch (e) { V = {}; }
  conf = doc_(pedir_(base_() + 'ajustes/gestion')); key = String(conf.tokkoKey || '').trim(); if (!key) return 0; ix = tkIndice_(key, conf);
  var de = null; if (ya) { T = [+ya]; de = {}; de[ya] = String((doc_(pedir_(base_() + 'captaciones/tk' + ya)) || {}).ase || ''); } else { ca.put('pubNo', '1', 1500); T = ix.p.filter(function (p) { if (p.s !== 2) return false; var v = V[p.i], d = v ? hs - v[3] : 1e6; return !v || (v[1] < 3 && hs - v[4] < 96 && d > 0.45) || d > (h < 7 ? 14 : 30); }).sort(function (a, b) { return (V[a.i] ? V[a.i][3] : 0) - (V[b.i] ? V[b.i][3] : 0); }).map(function (p) { return p.i; }).slice(0, 80); }
  if (!T.length || !rbSesion_(ya ? 60000 : 110000) || !rbTurno_(true)) return 0;
  try {
    var S = pubLee_(T, ix, de), W = S._w; delete S._w; var n = pubGuarda_(W, V), no = {}; W.forEach(function (x) { if (x.no) no[x.id] = 1; });
    Object.keys(S).forEach(function (id) { V[id] = [S[id][0], S[id][1], no[id] ? '' : S[id][2], Math.round(hs * 100) / 100, V[id] ? V[id][4] : Math.round(hs)]; }); var viva = {}; ix.p.forEach(function (p) { if (p.s === 2) viva[p.i] = 1; }); Object.keys(V).forEach(function (id) { if (!viva[id]) delete V[id]; });
    pedir_(base_() + 'tkdatos/pubv', { method: 'patch', payload: JSON.stringify({ fields: { j: { stringValue: JSON.stringify(V) }, t: { stringValue: new Date().toISOString() } } }) });
    rbAnda_('pub', { t: new Date().toISOString(), n: Object.keys(S).length, c: n, l: Object.keys(V).reduce(function (s, id) { return s + V[id][0]; }, 0), p: Object.keys(V).length }); if (n) console.log('Avisos en los portales: ' + Object.keys(S).length + ' propiedades miradas, ' + n + ' con cambios'); return n;
  } catch (e) { rbAnda_('pubE', { t: new Date().toISOString(), e: e.message, c: e.cod || '' }); if (e.cod !== 'uso') console.warn('Avisos en los portales: ' + e.message); return 0; } finally { rbGuardaCk_(); rbTurno_(false); }
}
function pubPide_(id) { var m = /^tk(\d+)$/.exec(String(id || '')); if (m) pubPasada_(m[1]); }
/* la primera vez, con esta versión: los mensajes que faltan desde que se cambió el usuario */
function rbPonerse_() { var pr = rbPr_(); if (pr.getProperty('exVer') === '2' || !rbSesion_(150000) || !rbTurno_(true)) return; try { var R = rbRepaso_(); if (R) pr.setProperty('exVer', '2'); } finally { rbGuardaCk_(); rbTurno_(false); } }
