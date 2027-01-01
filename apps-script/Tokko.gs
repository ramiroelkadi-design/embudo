/* ======================= Conexión directa con Tokko =======================
   Lo que se aprueba en la plataforma se carga solo en Tokko, y los cambios también. Entra con el usuario que se escribió en
   Captaciones → Cargar y cambiar: llega cifrado (Cripto.gs) y queda guardado solo en las propiedades de este script.

   CANDADOS: todo lo que escribe pasa por una de estas dos puertas.
   · rbEscribe_():   solo acepta direcciones de la ficha que se creó recién (RN.id).
   · rbEscribeED_(): solo acepta la propiedad y los campos del cambio aprobado que se está pasando. Las direcciones permitidas se arman a
     partir de ese cambio y cualquier otra se corta: otra propiedad, otro campo, borrar la ficha.
   Las lecturas también van por una lista cerrada. En modo prueba toma solamente propiedades cuya calle empieza con «Prueba Juntos». */
var TKW = 'https://www.tokkobroker.com', RB = { ck: null, sucio: 0, fin: 0, entro: 0 }, RN = { id: 0, exist: {}, max: 0 }, ED_ = null;
function rbErr_(t, cod) { var e = new Error(t); e.cod = cod || ''; return e; }
function rbPr_() { return PropertiesService.getScriptProperties(); }
function rbQueda_() { return RB.fin - Date.now(); }

/* ---------- html sin navegador ---------- */
var ENT_ = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', iexcl: '¡', iquest: '¿', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', Uuml: 'Ü', deg: '°', ordm: 'º', ordf: 'ª', sup2: '²', sup3: '³', middot: '·', bull: '•', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»', hellip: '…', euro: '€', copy: '©', reg: '®', frac12: '½', frac14: '¼', times: '×' };
function deHtml_(t) { return String(t == null ? '' : t).replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, function (x, h, d, n) { if (h || d) { var c = h ? parseInt(h, 16) : +d; return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : x; } return n in ENT_ ? ENT_[n] : x; }); }
var VACIAS_ = { area: 1, base: 1, br: 1, col: 1, embed: 1, hr: 1, img: 1, input: 1, link: 1, meta: 1, source: 1, track: 1, wbr: 1 };
function arbol_(h) {
  var raiz = { t: '#', a: {}, h: [], x: '' }, pila = [raiz], re = /<!--[\s\S]*?-->|<!\w[^>]*>|<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>|([^<]+|<)/g, m; h = String(h || '');
  while ((m = re.exec(h))) {
    var top = pila[pila.length - 1]; if (m[4] != null) { top.h.push({ t: '', a: {}, h: [], x: deHtml_(m[4]) }); continue; } if (!m[2]) continue; var t = m[2].toLowerCase();
    if (m[1]) { for (var i = pila.length - 1; i > 0; i--) if (pila[i].t === t) { pila.length = i; break; } continue; }
    var n = { t: t, a: {}, h: [], x: '' }, ra = /([^\s=\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g, k; while ((k = ra.exec(m[3] || ''))) n.a[k[1].toLowerCase()] = deHtml_(k[2] != null ? k[2] : k[3] != null ? k[3] : k[4] || '');
    top.h.push(n); if (t === 'script' || t === 'style') { var f = h.toLowerCase().indexOf('</' + t, re.lastIndex); re.lastIndex = f < 0 ? h.length : f; }
    if (!VACIAS_[t] && !/\/\s*$/.test(m[3] || '')) pila.push(n);
  } return raiz;
}
function nodos_(n, f, L) { L = L || []; n.h.forEach(function (x) { if (!x.t) return; if (f(x)) L.push(x); nodos_(x, f, L); }); return L; }
function clase_(c) { return function (n) { return (' ' + (n.a['class'] || '') + ' ').indexOf(' ' + c + ' ') >= 0; }; }
function texto_(n) { return n ? (n.t ? n.t === 'br' ? ' ' : n.h.map(texto_).join('') : n.x) : ''; }
function txLimpio_(n) { return texto_(n).replace(/\s+/g, ' ').trim(); }

/* ---------- sesión ---------- */
function rbCk_() { if (!RB.ck) { try { RB.ck = JSON.parse(rbPr_().getProperty('rbCk') || '{}'); } catch (e) { RB.ck = {}; } } return RB.ck; }
function rbGuardaCk_() { if (!RB.sucio) return; RB.sucio = 0; try { rbPr_().setProperty('rbCk', JSON.stringify(rbCk_())); } catch (e) { console.warn('Sesión sin guardar: ' + e.message); } }
function rbTomaCk_(r) {
  var h = r.getAllHeaders(), L = [].concat(h['Set-Cookie'] || h['set-cookie'] || []), C = rbCk_();
  L.forEach(function (x) { var m = /^\s*([^=;\s]+)=([^;]*)/.exec(x); if (!m) return; if (m[2] === '' || m[2] === '""' || /max-age=0(;|$)|expires=thu, 01[ -]jan[ -]1970/i.test(x)) { if (C[m[1]] != null) { delete C[m[1]]; RB.sucio = 1; } } else if (C[m[1]] !== m[2]) { C[m[1]] = m[2]; RB.sucio = 1; } });
}
/* un pedido, siguiendo a mano las redirecciones para no perder la sesión. La sesión se manda solamente a www.tokkobroker.com */
function rbPide_(u, o) {
  o = o || {}; var met = o.method || 'get', url = /^https:/.test(u) ? u : TKW + u, pl = o.payload, ct = o.contentType, r, c, L;
  for (var i = 0; i < 7; i++) {
    var nues = url.indexOf(TKW + '/') === 0, C = rbCk_(), h = Object.assign({}, nues ? { Referer: TKW + '/properties/', Cookie: Object.keys(C).map(function (k) { return k + '=' + C[k]; }).join('; ') } : {}, o.headers || {});
    if (nues && o.ajax !== false) { h['X-Requested-With'] = 'XMLHttpRequest'; if (C.csrftoken) h['X-CSRFToken'] = C.csrftoken; }
    var q = { method: met, headers: h, followRedirects: false, muteHttpExceptions: true }; if (pl != null) q.payload = pl; if (pl != null && ct) q.contentType = ct;
    try { r = UrlFetchApp.fetch(url, q); } catch (e) { throw rbErr_('Tokko no contesta (sin conexión).', 'red'); }
    if (nues) rbTomaCk_(r); c = r.getResponseCode(); var H = r.getAllHeaders(); L = H.Location || H.location || '';
    if (c >= 300 && c < 400 && L) { url = /^https?:/.test(L) ? L.replace(/^http:/, 'https:') : TKW + (L.charAt(0) === '/' ? '' : '/') + L; if (o.quieto) return { cod: c, url: url, r: r }; met = 'get'; pl = null; ct = null; continue; } break;
  } return { cod: c, url: url, r: r };
}
function rbAfuera_(x) { return x.cod === 401 || /\/(login|not_connected)(\/|\?|$)/.test(x.url); }
function rbEstado_(f) { var c = {}; try { c = doc_(pedir_(base_() + 'ajustes/gestion')).tkRob || {}; } catch (e) {} pedir_(base_() + 'ajustes/gestion?updateMask.fieldPaths=tkRob', { method: 'patch', payload: JSON.stringify({ fields: { tkRob: enc_(Object.assign(c, f)) } }) }); }
/* Tokko permite una sola sesión por usuario: cuando entra la plataforma se cierra la de la persona, y al revés. Para leer (consultas y visualizaciones)
   con el usuario de una persona entra solo de madrugada, o si hace casi un día que no entraba: así no le corta la sesión mientras trabaja. Con uno que es solo de la
   plataforma (rbPers vacío) entra cuando hace falta, hasta una vez cada media hora. Para pasar algo aprobado entra siempre. */
function rbLibre_() { var pr = rbPr_(), h = Date.now() - (+pr.getProperty('rbEnt') || 0); return h > 20 * 36e5 || (pr.getProperty('rbPers') ? +Utilities.formatDate(new Date(), ZONA_AR_, 'H') < 7 : h > 18e5); }
/* entra con el usuario guardado. Si Tokko no lo acepta no insiste: se corta y se avisa en la plataforma */
function rbEntra_() {
  if (RB.leve && !rbLibre_()) throw rbErr_('La cuenta de Tokko está en uso: se lee más tarde.', 'uso');
  var pr = rbPr_(), cr = null; try { cr = JSON.parse(pr.getProperty('rbCred') || 'null'); } catch (e) {} if (!cr || !cr.u) throw rbErr_('Falta conectar la cuenta de Tokko.', 'sesion');
  if (pr.getProperty('rbMal')) throw rbErr_(pr.getProperty('rbMal'), 'sesion'); if (RB.entro > 1) throw rbErr_('Tokko cierra la sesión todo el tiempo.', 'sesion'); RB.entro++; RB.ck = {}; RB.sucio = 1;
  var a = rbPide_('/login/', { ajax: false }), t = a.cod < 300 ? nodos_(arbol_(a.r.getContentText()), function (n) { return n.t === 'input' && n.a.name === 'csrfmiddlewaretoken'; })[0] : null; if (!t) throw rbErr_('Tokko no muestra la pantalla de ingreso (' + a.cod + ').', 'red');
  var b = rbPide_('/login/?next=/home', { method: 'post', ajax: false, quieto: true, headers: { Referer: a.url }, payload: { csrfmiddlewaretoken: t.a.value, username: cr.u, password: cr.p } });
  if (b.cod >= 500 || b.cod === 429) throw rbErr_('Tokko no contesta (' + b.cod + ').', 'red');
  var u = b.cod >= 300 && b.cod < 400 && !rbAfuera_(b) ? rbYo_() : null; if (!u) { var tx = 'Tokko no aceptó el usuario o la clave.'; pr.setProperty('rbMal', tx); rbGuardaCk_(); throw rbErr_(tx, 'sesion'); }
  pr.setProperty('rbEnt', String(Date.now())); rbGuardaCk_();
  try { var de = normTxt_(u.name || u.full_name || ''); if (de && asesLista_().some(function (a) { return a.activo !== false && normTxt_(a.nombre || '') === de; })) pr.setProperty('rbPers', '1'); else pr.deleteProperty('rbPers'); } catch (e) { console.warn('De quién es el usuario: ' + e.message); }
  return u;
}
function rbYo_() { var x = rbPide_('/api3/users/me'); if (x.cod !== 200 || rbAfuera_(x)) return null; try { return JSON.parse(x.r.getContentText()).user_data || null; } catch (e) { return null; } }

/* ---------- lecturas: lista cerrada ---------- */
var LEER_ = [/^\/portals\/api\/v1\/publication\/\?portal_id=\d+&limit=\d+&offset=\d+$/, /^\/portals\/\d+\/publication\/\d+\/stats_detail\/$/, /^\/marketing\/webcontact\/(assigned|new)\/\?(branches=%5B(\d|%2C)*%5D&teams=%5B%5D)?$/, /^\/marketing\/more_webcontact_(assigned|new)\/\?last_id=\d+(&branches=%5B(\d|%2C)*%5D&teams=%5B%5D)?$/, /^\/user\/get_user_branches_config$/, /^\/portals\/api\/v1\/publication\/\?property_id=\d+&limit=\d+&offset=\d+$/, /^\/search\/\?searchword=[^&]+$/, /^\/(user|branch)\/list_json\?default=0$/, /^\/multiuploader\/property\/\d+\/photo\/list$/, /^\/property\/\d+\/$/, /^\/properties\/pre_search\/\?order_by=-?(id|price)&page=\d{1,3}&data=[^&]+$/, /^\/multiuploader\/main\/\d+\/\?type=files&get_files=true$/];
function rbLee_(u, json) {
  if (!LEER_.some(function (r) { return r.test(u); })) throw rbErr_('Consulta no permitida.', 'candado');
  for (var i = 0; ; i++) {
    var x = rbPide_(u); if (rbAfuera_(x)) { rbEntra_(); continue; } if (x.cod === 200) { var t = x.r.getContentText(); if (!json) return t; try { return JSON.parse(t); } catch (e) { throw rbErr_('Tokko contestó algo que no se entiende.', 'red'); } }
    if (x.cod === 403) throw rbErr_('Ese usuario de Tokko no tiene permiso.', 'sesion'); if (i >= 2) throw rbErr_('Tokko no contesta (' + x.cod + ').', 'red'); Utilities.sleep(x.cod === 429 ? 4000 * (i + 1) : 1000 * (i + 1));
  }
}
/* un archivo de una ficha, solo para leerlo */
function rbBaja_(id) {
  if (!/^\d+$/.test(String(id))) throw rbErr_('Consulta no permitida.', 'candado');
  for (var i = 0; i < 2; i++) { var x = rbPide_('/api3/files/items/' + id + '/download/'); if (rbAfuera_(x)) { rbEntra_(); continue; } if (x.cod !== 200) throw rbErr_('Tokko no entregó el archivo (' + x.cod + ').'); return x.r.getBlob().getBytes(); } throw rbErr_('Tokko cerró la sesión.', 'sesion');
}
/* ---------- las autorizaciones firmadas que están en los archivos de cada ficha ----------
   Una vez por día, de madrugada y después de las estadísticas: mira qué archivos hay y lee solo los nuevos que se llaman «Aut…». El texto se lee acá mismo
   (Autoriz.gs), sin IA. En tkdatos/aut queda qué se vio de cada propiedad; en captaciones/{id}.aut, las fechas. Si algo falla, sigue en la próxima pasada */
function autHab_(conf) { return function (f, n) { var d = new Date(f + 'T12:00:00Z'); while (n > 0) { d.setUTCDate(d.getUTCDate() + 1); var w = d.getUTCDay(); if (w && w !== 6 && !esFeriado_(d.toISOString().slice(0, 10), conf)) n--; } return d.toISOString().slice(0, 10); }; }
function autLeeTk_() {
  var pr = rbPr_(), hoy = avHoy_(), m = avMin_(); if (m < 300 || m >= 415 || pr.getProperty('autD') === hoy || pr.getProperty('rbStD') !== hoy || !rbSesion_(150000) || !rbTurno_(true)) return 0;
  var V = {}, n = 0, nv = 0, corta = false;
  try {
    try { V = JSON.parse(doc_(pedir_(base_() + 'tkdatos/aut')).j || '{}').v || {}; } catch (e) { V = {}; }
    var hab = autHab_(doc_(pedir_(base_() + 'ajustes/gestion'))), C = buscar_('captaciones', [['estado', '=', 'activa']]).filter(function (c) { return +c.tid && (V[c.tid] || {}).t !== hoy; }).sort(function (a, b) { return String((V[a.tid] || {}).t || '') < String((V[b.tid] || {}).t || '') ? -1 : 1; }), viv = {};
    for (var i = 0; i < C.length; i++) {
      if (rbQueda_() < 25000) { corta = true; break; }
      var c = C[i], q = V[c.tid] || { i: [] }, A = c.aut || null, cam = false;
      try {
        var j = rbLee_('/multiuploader/main/' + (+c.tid) + '/?type=files&get_files=true', true), L = (Array.isArray(j) ? j : j.files || []).filter(function (f) { return f && f.id && /aut/i.test(f.name || '') && /\.pdf$/i.test(f.name || '') && !f.is_link && q.i.indexOf(+f.id) < 0; }).slice(0, 6);
        for (var k = 0; k < L.length; k++) {
          if (rbQueda_() < 15000) { corta = true; break; }
          var N = null, by = rbBaja_(L[k].id); if (by.length < 9e6) { try { N = autTexto(autPdf(by), hoy, L[k].name); } catch (e) { console.warn('Autorización, ' + avDir_(c.dir) + ': ' + e.message); } }
          if (N && N.f) { A = autSuma(A, N, hab); delete A.x; n++; cam = true; } else if (!(A && A.f)) { A = Object.assign({}, A || {}, { x: 1 }); cam = true; } q.i.push(+L[k].id); nv++;
        }
      } catch (e) { if (/^(uso|sesion|red|tiempo)$/.test(e.cod || '')) { corta = true; if (cam) autPon_(c, A); V[c.tid] = q; throw e; } console.warn('Autorización, ' + avDir_(c.dir) + ': ' + e.message); }
      if (cam) autPon_(c, A); if (!corta) q.t = hoy; V[c.tid] = q; if (corta) break;
    }
    if (!corta) { pr.setProperty('autD', hoy); }
  } catch (e) { if (e.cod !== 'uso') console.warn('Autorizaciones: ' + e.message); }
  finally { try { pedir_(base_() + 'tkdatos/aut', { method: 'patch', payload: JSON.stringify({ fields: { j: { stringValue: JSON.stringify({ v: V }) }, t: { stringValue: new Date().toISOString() } } }) }); } catch (e) { console.warn('Autorizaciones: ' + e.message); } rbGuardaCk_(); rbTurno_(false); }
  if (nv) console.log('Autorizaciones: ' + nv + ' archivos nuevos, ' + n + ' con fecha'); return n;
}
function autPon_(c, A) { pedir_(base_() + 'captaciones/tk' + (+c.tid) + '?updateMask.fieldPaths=aut&currentDocument.exists=true', { method: 'patch', payload: JSON.stringify({ fields: { aut: enc_(A) } }) }); }
/* ---------- por qué se pasó a «No disponible» ----------
   Tokko lo muestra en la ficha («Información de la operación concretada») y no lo da por la conexión: se lee de ahí, unas pocas por pasada, las más nuevas primero.
   Queda en tkdatos/motivos: m ('nos', la vendimos o alquilamos nosotros; 'otro', alguien más; 'cli', el cliente ya no quiere; 'x', otra cosa), f (el día), op, p y mon
   (la operación y el precio) y d (cuándo se tocó la ficha: si cambia, se vuelve a leer). El nombre del cliente no se guarda */
function motTexto_(t) {
  var k = t.indexOf('Información de la operación concretada'); if (k < 0) return { m: '' }; var b = t.slice(k, k + 900), g = function (re) { return ((re.exec(b) || [])[1] || '').trim(); };
  var q = g(/Motivo(?: de .{0,3}No disponible.{0,3})?\s*:\s*(.*?)\s*(?:Comentarios|Propietario|Inquilino|Comprador|Locatario|Agentes?\s*:|Operación\s*:|Creado|Fecha|Detalles|$)/).slice(0, 80), f = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(g(/Fecha de creación:\s*([\d\/]+)/)), pr = /Precio de \S+:\s*([\d.,]+)\s*(\S+)/.exec(b);
  var o = { m: /^nosotros (vend|alq)/i.test(q) ? 'nos' : /^alguien m/i.test(q) ? 'otro' : /^el cliente ya no/i.test(q) ? 'cli' : q ? 'x' : '' }; if (o.m === 'x') o.x = q; if (f) o.f = f[3] + '-' + ('0' + f[2]).slice(-2) + '-' + ('0' + f[1]).slice(-2);
  if (o.m === 'nos') { o.op = g(/Operación:\s*([A-Za-zÁÉÍÓÚáéíóú]+)/); if (pr) { o.p = +pr[1].replace(/\./g, '').replace(',', '.') || null; o.mon = /usd|u\$s|dól/i.test(pr[2]) ? 'U$S' : '$'; } } return o;
}
function motLeeTk_() {
  var ca = CacheService.getScriptCache(), Q = JSON.parse(ca.get('tkMotQ') || '[]'); if (!Q.length || !rbSesion_(75000) || !rbTurno_(true)) return 0; var V = null, n = 0;
  try {
    V = motivosTk_(); while (Q.length && n < 15 && rbQueda_() > 20000) { var q = Q[0], o; try { o = motTexto_(txLimpio_(arbol_(rbLee_('/property/' + (+q[0]) + '/')))); } catch (e) { if (/^(uso|sesion|red|tiempo)$/.test(e.cod || '')) throw e; o = { m: '' }; } o.d = q[1]; V[q[0]] = o; Q.shift(); n++; }
  } catch (e) { if (e.cod !== 'uso') console.warn('Motivos de Tokko: ' + e.message); }
  finally { try { if (n) { pedir_(base_() + 'tkdatos/motivos', { method: 'patch', payload: JSON.stringify({ fields: { j: { stringValue: JSON.stringify(V) }, t: { stringValue: new Date().toISOString() } } }) }); ca.put('tkMotQ', JSON.stringify(Q), 21600); } } finally { rbGuardaCk_(); rbTurno_(false); } }
  if (n) console.log('Motivos de Tokko: ' + n + ' leídos, faltan ' + Q.length); return n;
}
/* ---------- candado y escritura en la ficha recién creada ---------- */
function rbCandado_(u) {
  if (!RN.id || RN.exist[RN.id] || RN.id <= RN.max) throw rbErr_('Candado: no hay una ficha nueva.', 'candado');
  var m = /^\/property\/(\d+)\/(?:\?|update_publication_title\?|add_remove_tag\?|set_cover\?|set_is_blueprint\?|set_picture_order\?)/.exec(u) || /^\/multiuploader\/property\/(\d+)\/photo\/upload$/.exec(u) || /^\/properties\/reservation\/(?:verify|save)_change\?property_id=(\d+)&value=2$/.exec(u) || /^\/api3\/files\/entities\/property\/(\d+)\/upload-init\/$/.exec(u);
  if (!m || +m[1] !== RN.id) throw rbErr_('Candado: esa dirección no es de la ficha nueva.', 'candado');
}
function rbManda_(u, o) {
  for (var i = 0; ; i++) { var x = rbPide_(u, o); if (rbAfuera_(x)) { if (i) throw rbErr_('Tokko cerró la sesión.', 'sesion'); rbEntra_(); continue; } if (x.cod >= 300) throw rbErr_('Tokko contestó ' + x.cod, x.cod >= 500 || x.cod === 429 ? 'red' : ''); return x.r.getContentText(); }
}
function rbEscribe_(u, o) { rbCandado_(u); return rbManda_(u, o); }
function rbLlano_(t) { return String(t == null ? '' : t).replace(/</g, '‹').replace(/>/g, '›'); }   /* Tokko toma lo que va entre < y > como código y lo borra */
function rbHtml_(t) { return rbLlano_(t).replace(/&/g, '&amp;').replace(/\r?\n/g, '<br />'); }
function rbQuejas_(t) { t = String(t || '').trim(); if (t && t.length < 300 && !/^</.test(t)) throw rbErr_(t.replace(/^"|"$/g, '')); }
function rbDicho_(t) { return ((/message['"]?\s*:\s*(['"])(.*?)\1/.exec(t) || [])[2] || '').replace(/<[^>]+>/g, ' ').trim(); }
function rbForma_(k, v) { var b = 'juntos' + Utilities.getUuid().replace(/-/g, ''); return { method: 'post', contentType: 'multipart/form-data; boundary=' + b, payload: Utilities.newBlob('--' + b + '\r\nContent-Disposition: form-data; name="' + k + '"\r\n\r\n' + v + '\r\n--' + b + '--\r\n').getBytes() }; }
function rbCampo_(k, v) { if (!/^[a-z_]+$/.test(k)) throw rbErr_('Campo raro', 'candado'); rbQuejas_(rbEscribe_('/property/' + RN.id + '/?' + k + '=:)', { method: 'post', payload: { value: rbLlano_(v) } })); }
function rbTituloU_(i, v) { return '/property/' + i + '/update_publication_title?title=' + encodeURIComponent(rbLlano_(v).trim().slice(0, 100)); }

/* ---------- buscador general de Tokko: propiedades en cualquier estado y contactos por nombre, mail o teléfono ---------- */
function rbNorm_(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
function rbDig_(t) { return String(t || '').replace(/\D/g, ''); }
function rbBusca_(q) {
  var P = [], C = []; nodos_(arbol_(rbLee_('/search/?searchword=' + encodeURIComponent(q))), clase_('searchcontact')).forEach(function (n) {
    function x(c) { return txLimpio_(nodos_(n, clase_(c))[0]); }
    var p = /open_property_display\((\d+)\)/.exec(n.a.onclick || ''), u = nodos_(n, function (y) { return y.a.id === 'hdnUrl'; })[0], k = /^\/contact\/(\d+)\/$/.exec((u && u.a.value) || '');
    if (p) P.push({ id: +p[1], nom: x('searchprofiledata-name'), est: x('autocomplete_propstatus') }); else if (k) C.push({ id: k[1], nom: x('searchprofiledata-name'), dat: x('searchprofiledata-code') });
  }); return { P: P, C: C };
}
/* propietario: si ya está como contacto en Tokko (mismo mail o celular) se usa ese; si no, se crea */
function rbContacto_(p) {
  var tel = rbDig_(p.t).slice(-8), mail = String(p.m || '').trim().toLowerCase(), Q = [mail, tel].filter(function (x) { return x && x.length >= 6; });
  for (var i = 0; i < Q.length; i++) {
    var L = rbBusca_(Q[i]).C.filter(function (c) { return c.dat.split('|').some(function (d) { return (mail && d.toLowerCase().split(/\s+/).indexOf(mail) >= 0) || (tel.length === 8 && rbDig_(d).slice(-8) === tel); }); });
    if (L.length) return { id: L[0].id, ya: true };
  }
  var d = rbDig_(p.t); if (d && d.indexOf('54') !== 0) d = '549' + d.replace(/^0/, '').replace(/^(11)15(\d{8})$/, '$1$2');
  var id = (/\d{4,}/.exec(rbManda_('/contact/add/?quickadd=true&name=' + encodeURIComponent(p.n || 'Propietario') + '&email=' + encodeURIComponent(mail) + '&phone=&cellphone=' + encodeURIComponent(d ? '+' + d : ''))) || [])[0];
  if (!id) throw rbErr_('No se pudo cargar el propietario como contacto.'); return { id: id, ya: false };
}
/* fichas que ya están en esa dirección, en cualquier estado. Solo las que pueden ser la misma unidad */
function rbRepetida_(M) {
  var d = M.dir || {}, nro = rbDig_(d.nro), pal = rbNorm_(d.calle).split(' ').filter(function (w) { return w.length > 1 && !/^(av|avda|avenida|calle|pasaje|pje|bv|boulevard|general|gral|doctor|dr|de|del|la|las|los|el|y|al)$/.test(w); }); if (!nro || !pal.length) return [];
  function uni(t) { var k = rbNorm_(t), a = /\bpiso (\w+)/.exec(k), b = /\b(?:departamento|depto|dto|unidad) (\w+)/.exec(k); return [a ? a[1] : '', b ? b[1] : '']; } var yo = [rbNorm_(d.piso), rbNorm_(d.depto)];
  /* se busca por las palabras que importan, tal como están escritas; si no aparece nada, sin acentos */
  var q = String(d.calle).split(/\s+/).filter(function (w) { return pal.indexOf(rbNorm_(w)) >= 0; }).join(' ') || d.calle, L = rbBusca_(q + ' ' + nro).P; if (!L.length && rbNorm_(q) !== q.toLowerCase()) L = rbBusca_(pal.join(' ') + ' ' + nro).P;
  return L.filter(function (p) { var k = ' ' + rbNorm_(p.nom) + ' '; return k.indexOf(' ' + nro + ' ') >= 0 && pal.every(function (w) { return k.indexOf(' ' + w + ' ') >= 0; }); })
    .filter(function (p) { var u = uni(p.nom); return !((yo[0] && u[0] && yo[0] !== u[0]) || (yo[1] && u[1] && yo[1] !== u[1])); });
}
function rbLista_(que) { var t = rbLee_('/' + que + '/list_json?default=0'), L = [], re = /['"]_?(\d+)['"]\s*:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g, m; while ((m = re.exec(t))) L.push({ id: m[1], n: (m[2] != null ? m[2] : m[3]).replace(/\\u([0-9a-f]{4})/gi, function (x, h) { return String.fromCharCode(parseInt(h, 16)); }).replace(/\\(.)/g, '$1') }); return L; }
/* mismo nombre; si no, el que tenga el mismo nombre de pila y todas las palabras del más corto, siempre que sea uno solo */
function rbQuien_(L, nombres) {
  function pal(t) { return rbNorm_(t).split(' ').filter(function (w) { return w.length > 1; }); } var i, k, x;
  for (i = 0; i < nombres.length; i++) { k = rbNorm_(nombres[i]); if (!k) continue; x = L.filter(function (y) { return rbNorm_(y.n) === k; }); if (x.length === 1) return x[0]; }
  for (i = 0; i < nombres.length; i++) { var a = pal(nombres[i]); if (a.length < 2) continue; x = L.filter(function (y) { var b = pal(y.n), c = a.length <= b.length ? a : b, d = c === a ? b : a; return c.length > 1 && c[0] === d[0] && c.every(function (w) { return d.indexOf(w) >= 0; }); }); if (x.length === 1) return x[0]; }
  return null;
}

/* ---------- la base ---------- */
function rbSet_(c, f) {
  f = Object.assign({}, f, { actualizado: new Date().toISOString() }); Object.assign(c, f); var F = {}; Object.keys(f).forEach(function (k) { F[k] = enc_(f[k]); });
  pedir_(base_() + 'cargas/' + c.id + '?' + Object.keys(f).map(function (k) { return 'updateMask.fieldPaths=' + k; }).join('&'), { method: 'patch', payload: JSON.stringify({ fields: F }) });
}
function rbVa_(c, t) { rbSet_(c, { pasa: { por: 'Juntos Gestión', t: new Date().toISOString(), k: 'robot', p: t } }); }
/* fotos y papeles: están partidos en la colección cararch */
function rbArch_(x, nombre) {
  var n = x.n || 1, D = []; for (var i = 0; i < n; i++) D.push('projects/' + PROJECT_ID + '/databases/(default)/documents/cararch/' + x.id + '_' + i);
  var G = {}; for (i = 0; i < D.length; i += 8) pedir_(base_().replace(/\/documents\/$/, '/documents:batchGet'), { method: 'post', payload: JSON.stringify({ documents: D.slice(i, i + 8) }) }).forEach(function (r) { if (r.found) G[r.found.name.split('/').pop()] = doc_(r.found).d || ''; });
  var t = ''; for (i = 0; i < n; i++) { if (!G[x.id + '_' + i]) throw rbErr_('No se encontró el archivo'); t += G[x.id + '_' + i]; }
  var m = /^data:([^;,]*)[^,]*,/.exec(t); if (!m) throw rbErr_('El archivo está mal'); return Utilities.newBlob(Utilities.base64Decode(t.slice(m[0].length)), m[1] || 'application/octet-stream', nombre || x.nom || 'archivo');
}
function rbClave_() { var c = CacheService.getScriptCache(), k = c.get('tkClave'); if (!k) { k = String(doc_(pedir_(base_() + 'ajustes/gestion')).tokkoKey || '').trim(); if (k) c.put('tkClave', k, 21600); } return k; }
/* la ficha como la entrega la conexión de Tokko: por número solo las disponibles; las demás, por el buscador */
function rbFicha_(tid) {
  var key = rbClave_(), T = []; for (var i = 1; i <= 40; i++) T.push(i);
  var r = UrlFetchApp.fetch(TKW + '/api/v1/property/' + (+tid) + '/?format=json&lang=es_ar&key=' + encodeURIComponent(key), { muteHttpExceptions: true }); if (r.getResponseCode() === 200) return JSON.parse(r.getContentText());
  var d = tkGet_(key, 'property/search/?limit=2&data=' + encodeURIComponent(JSON.stringify({ with_custom_tags: [], current_localization_id: 0, current_localization_type: 'country', price_from: 0, price_to: 999999999999, operation_types: [1, 2, 3], property_types: T, currency: 'ANY', filters: [['id', '=', +tid]], only_available: false, append_available: 'checked' })));
  var j = (d.objects || []).filter(function (x) { return +x.id === +tid; })[0]; if (!j) throw rbErr_('Tokko no entrega esa propiedad: puede estar borrada o tener apagado «Publicar» en su ficha.'); return j;
}

/* ---------- propiedad nueva ---------- */
function rbSube_(u, b, escribe) { var j; try { j = JSON.parse(escribe(u, { method: 'post', payload: { 'property_photo_files[]': b } })); } catch (e) { if (e.cod) throw e; throw rbErr_('No se subió'); } var x = (j.files || [])[0]; if (!x || !x.id || x.error) throw rbErr_('No se subió'); return +x.id; }
/* las que ya están en Tokko: ninguna de estas puede ser «la nueva» */
function rbExiste_() { var X = {}; try { Object.keys(JSON.parse(doc_(pedir_(base_() + 'tkdatos/estados')).j || '{}')).forEach(function (t) { X[t] = 1; }); } catch (e) {} if (Object.keys(X).length < 20) throw rbErr_('Falta la lista de propiedades que ya están en Tokko.', 'red'); return X; }
/* los papeles no van a Tokko: pasan a la carpeta de la propiedad. Si falla, lo hace el repaso de cada día */
function rbPapeles_(c, tid) { try { return legPasa_(c, tid, legTit_(c)) ? 1 : 0; } catch (e) { console.warn('Papeles: ' + e.message); return 0; } }
function rbCrea_(c, J) {
  var M = J.carMapa(c), kE = 'rb_' + c.id, pr = rbPr_(), E = {}, mal, i; try { E = JSON.parse(pr.getProperty(kE) || '{}'); } catch (e) {} mal = E.mal = E.mal || []; E.h = E.h || {}; E.f = E.f || {};
  function guarda() { pr.setProperty(kE, JSON.stringify(E)); }
  function hay(ms) { if (rbQueda_() < ms) { guarda(); throw rbErr_('Sigue en un minuto', 'tiempo'); } }
  /* cada cosa se intenta dos veces; si no entra, queda anotada para completar a mano */
  function uno(nom, fn) { for (var n = 0; ; n++) { try { fn(); return true; } catch (e) { if (/^(candado|sesion|tiempo)$/.test(e.cod)) throw e; if (n) { if (mal.indexOf(nom) < 0) mal.push(nom); return false; } Utilities.sleep(1200); } } }
  function etapa(k, tx, fn) { if (E.h[k]) return; hay(25000); rbVa_(c, tx); fn(); E.h[k] = 1; guarda(); }
  RN = { id: 0, exist: rbExiste_(), max: 0 }; if (E.tid) delete RN.exist[E.tid];   /* la creó este mismo pase, que se había cortado */
  if (!E.tid) RN.max = Object.keys(RN.exist).reduce(function (a, t) { return Math.max(a, +t); }, 0);
  if (!E.tid) {
    if (!c.dupOk) { var D = rbRepetida_(M); if (D.length) { rbSet_(c, { dup: D.slice(0, 6).map(function (x) { return { id: x.id, n: x.nom, e: x.est }; }), pasa: null }); console.log('Tokko: ' + J.edTitulo(c) + ' puede estar repetida'); return; } }
    rbVa_(c, 'Creando la ficha'); if (!E.ct) { var ct = rbContacto_(M.prop); E.ct = ct.id; E.cn = ct.ya ? 0 : 1; guarda(); }
    var d = M.dir || {}, q = [['address', M.address], ['street', d.calle], ['street_number', rbDig_(d.nro)], ['floor', d.piso], ['apartment_door', d.depto], ['address_complement', d.compl], ['lot_number', d.lote], ['type', M.tipo], ['division', M.zona.id], ['contact', E.ct], ['publication_title', rbLlano_(M.titulo)], ['fake_address', M.pub], ['fa_suggestion', 'true'], ['ptt_suggestion', 'true']].filter(function (x) { return x[1] != null && x[1] !== ''; }).map(function (x) { return x[0] + '=' + encodeURIComponent(x[1]); }).join('&');
    if (E.va) throw rbErr_('Se cortó justo al crearla: fijate si quedó en Tokko.', 'rara'); E.va = 1; guarda();
    var r = rbPide_('/property/add_execute/?' + q, { ajax: false, quieto: true }); if (rbAfuera_(r)) { delete E.va; guarda(); rbEntra_(); throw rbErr_('Sesión nueva', 'red'); }
    var m = /\/property\/(\d+)/.exec(r.cod >= 300 && r.cod < 400 ? r.url : ''), id = m ? +m[1] : 0; if (!id) { delete E.va; guarda(); throw rbErr_('Tokko no creó la propiedad (' + r.cod + ').', r.cod >= 500 ? 'red' : 'rara'); }
    if (RN.exist[id] || id <= RN.max) throw rbErr_('Tokko devolvió una propiedad que ya existía (N.º ' + id + '). No se modificó nada.', 'rara');
    E.tid = id; delete E.va; guarda();
  }
  RN.id = E.tid; var B = '/property/' + RN.id + '/';
  etapa('dat', 'Datos y precio', function () {
    M.campos.forEach(function (x) { uno(x[2], function () { rbCampo_(x[0], x[1]); }); });
    M.precios.forEach(function (p) { uno('Precio de ' + p.nom.toLowerCase(), function () { rbEscribe_(B + '?OP-' + (+p.op) + '-' + (p.cual === 'secondary' ? 'secondary' : 'primary') + '=' + (+p.p)); rbEscribe_(B + '?OP-' + (+p.op) + '-ENA=true'); }); });
  });
  etapa('tag', 'Características', function () { M.tags.forEach(function (t) { uno(t[1], function () { rbEscribe_(B + 'add_remove_tag?tag=' + (+t[0]) + '&action=add'); }); }); });
  etapa('txt', 'Descripción', function () {
    if (M.desc) uno('Descripción', function () { rbEscribe_(B + '?description=:)', rbForma_('value', rbHtml_(M.desc))); }); uno('Título', function () { rbEscribe_(rbTituloU_(RN.id, M.titulo)); });
    M.videos.forEach(function (v) { if (!v.prov) { mal.push(v.nom); return; } uno(v.nom, function () { rbCandado_(B + '?'); rbManda_('/property/add_property_video', { method: 'post', payload: { property_id: String(RN.id), title: M.titulo || v.nom, video_id: v.vid, provider: String(v.prov), description: '' } }); }); });
  });
  for (i = 0; i < M.fotos.length; i++) { var f = M.fotos[i]; if (E.f[f.id]) continue; hay(20000); if (i % 5 === 0) rbVa_(c, 'Fotos: ' + (i + 1) + ' de ' + M.fotos.length);
    (function (f, i) { if (uno('Foto ' + (i + 1), function () { E.f[f.id] = rbSube_('/multiuploader/property/' + RN.id + '/photo/upload', rbArch_(c.fotos.filter(function (y) { return y.id === f.id; })[0], 'foto-' + p2_(i + 1) + '.jpg'), rbEscribe_); })) guarda(); else { E.f[f.id] = -1; guarda(); } })(f, i); }
  etapa('por', 'Fotos: portada', function () { var p = M.fotos.filter(function (f) { return !f.pl && E.f[f.id] > 0; })[0]; if (p) uno('Foto de portada', function () { rbEscribe_(B + 'set_cover?picture_id=' + E.f[p.id]); }); M.fotos.forEach(function (f) { if (f.pl && E.f[f.id] > 0) uno('Marcar el plano', function () { rbEscribe_(B + 'set_is_blueprint?is_blueprint=true&picture_id=' + E.f[f.id]); }); }); });
  if (M.agente) etapa('ase', 'Asesor', function () {
    var U = null; if (!uno('Asesor (' + M.agente.nombres[0] + ')', function () { U = rbQuien_(rbLista_('user'), M.agente.nombres); if (!U) throw rbErr_('sin'); rbCampo_('lead_receiver_user_same_producer', U.id); })) return;
    if (E.cn) uno('Asesor del propietario', function () { rbManda_('/contact/' + (+E.ct) + '/?agent=' + (+U.id)); }); uno('Sucursal', function () { var S = rbQuien_(rbLista_('branch'), [M.agente.suc, U.n]); if (S) rbCampo_('branch', S.id); });
  });
  hay(20000); rbVa_(c, 'Control'); Utilities.sleep(1500); var v = null, j = null; for (i = 0; i < 3 && !v; i++) { try { j = rbFicha_(RN.id); v = rbVerifica_(M, j); if (v.mal.length && i < 2) { v = null; Utilities.sleep(1500); } } catch (e) { Utilities.sleep(1200); } } if (!v && j) v = rbVerifica_(M, j);
  if (v) v.mal.forEach(function (x) { if (mal.indexOf(x) < 0 && !(/^Fotos \(/.test(x) && mal.some(function (y) { return /^Foto \d/.test(y); }))) mal.push(x); }); else mal.push('No se pudo controlar: mirala en Tokko');
  var est = 1; if (M.publica && !mal.length) { if (uno('Pasarla a Disponible', function () { ['verify_change', 'save_change'].forEach(function (a) { var t = rbEscribe_('/properties/reservation/' + a + '?property_id=' + RN.id + '&value=2'); if (/option['"]?\s*:\s*['"]error/.test(t)) throw rbErr_(rbDicho_(t) || 'Tokko no dejó publicarla'); }); })) est = 2; }
  rbSet_(c, { estado: 'tokko', tid: RN.id, tkT: new Date().toISOString(), tkPor: 'Juntos Gestión', tkOk: true, tkMal: mal.slice(0, 30), tkEst: est, pasa: null, dup: null, rbE: '', leg: rbPapeles_(c, RN.id) }); pr.deleteProperty(kE); try { ppuAdv_(c, RN.id, J.edTitulo(c)); } catch (e) { console.warn('Advertencia: ' + e.message); } console.log('Tokko: creada N.º ' + RN.id + (est === 2 ? ', disponible' : ', en tasación') + (mal.length ? ' · falta: ' + mal.join(', ') : ''));
  RN.id = 0;
}
/* se lee por la conexión y se compara dato por dato */
function rbVerifica_(M, j) {
  var mal = [], ok = 0, n = rbNorm_; function num(v) { return v == null || v === '' ? null : parseFloat(String(v).replace(',', '.')); }
  M.campos.forEach(function (x) { if (!(x[0] in j) || x[0] === 'internal_comments') return; var v = j[x[0]], bien = x[3] ? n(v) === n(x[3]) || (x[0] !== 'credit_eligible' && v && !/^-*$/.test(String(v))) : isFinite(+x[1]) ? Math.abs((num(v) || 0) - +x[1]) < 0.011 : n(v) === n(x[1]); if (bien) ok++; else mal.push(x[2]); });
  M.precios.forEach(function (p) { var op = (j.operations || []).filter(function (o) { return +o.operation_id === p.op || n(o.operation_type) === n(p.nom); })[0], y = op && (op.prices || []).filter(function (z) { return z.currency === p.mon && Math.abs(+z.price - p.p) < 1; })[0]; if (y) ok++; else mal.push('Precio de ' + p.nom.toLowerCase()); });
  var nf = (j.photos || []).length; if (nf >= M.fotos.length) ok++; else mal.push('Fotos (' + nf + ' de ' + M.fotos.length + ')'); if (M.titulo) { if (n(j.publication_title) === n(rbLlano_(M.titulo).slice(0, 100))) ok++; else mal.push('Título'); }
  if (M.desc) { var pl = function (t) { return n(deHtml_(String(t || '').replace(/<[^>]+>/g, ' '))).replace(/ /g, ''); }, dq = n(M.desc).replace(/ /g, '').slice(0, 80); if (pl(j.description_only || j.description).indexOf(dq) >= 0 || pl(j.description).indexOf(dq) >= 0) ok++; else mal.push('Descripción'); }
  var tg = {}; (j.tags || []).forEach(function (t) { tg[t.id] = 1; }); var ft = M.tags.filter(function (t) { return !tg[t[0]]; }); if (ft.length) mal.push(ft.length === 1 ? 'Característica: ' + ft[0][1] : 'Características: ' + ft.map(function (t) { return t[1]; }).join(', ')); else if (M.tags.length) ok++;
  if (M.zona.id) { if (j.location && +j.location.id === +M.zona.id) ok++; else mal.push('Zona'); } return { ok: ok, mal: mal };
}

/* ---------- cambios aprobados en una propiedad que ya está en Tokko ---------- */
var CAMPOS_ = {}; 'type division_and_zipcode internal_comments room_amount suite_amount bathroom_amount toilet_amount parking_lot_amount floors_amount floors_in_building appartments_per_floor elevator_amount roofed_surface semiroofed_surface unroofed_surface total_surface surface front_measure depth_measure zonification age property_condition situation disposition orientation expenses credit_eligible'.split(' ').forEach(function (k) { CAMPOS_[k] = 1; });
function rbAbreED_(tid, pasos) {
  var i = +tid, B = '/property/' + i + '/', X = {}, R = [], RS = '/properties/reservation/'; ED_ = null; if (!i) throw rbErr_('Candado: falta la propiedad.', 'candado');
  pasos.forEach(function (s) {
    if (s.t === 'campo' && CAMPOS_[s.c]) X[B + '?' + s.c + '=:)'] = 1; else if (s.t === 'desc') X[B + '?description=:)'] = 1; else if (s.t === 'titulo') X[rbTituloU_(i, s.v)] = 1;
    else if (s.t === 'op' && /^OP-[12]-(primary|secondary)$/.test(s.q) && /^\d+$/.test(s.v)) X[B + '?' + s.q + '=' + s.v] = 1; else if (s.t === 'op' && /^OP-[12]-ENA$/.test(s.q) && /^(true|false)$/.test(s.v)) X[B + '?' + s.q + '=' + s.v] = 1;
    else if (s.t === 'tag' && /^(add|remove)$/.test(s.ac)) X[B + 'add_remove_tag?tag=' + (+s.id) + '&action=' + s.ac] = 1; else if (s.t === 'dir') X['/api3/properties/' + i + '/address/'] = 1;
    else if (s.t === 'vidB') X['/property/delete_property_video?property_id=' + i + '&video_pk=' + (+s.pk)] = 1; else if (s.t === 'vidA') X['/property/add_property_video'] = 1;
    else if (s.t === 'ase') { X[B + '?lead_receiver_user_same_producer=:)'] = 1; X[B + '?branch=:)'] = 1; }
    else if (s.t === 'est' && [1, 2, 4].indexOf(+s.v) >= 0) { X[RS + 'verify_change?property_id=' + i + '&value=' + (+s.v)] = 1; X[+s.v === 4 ? RS + 'new_property_concreted' : RS + 'save_change?property_id=' + i + '&value=' + (+s.v)] = 1; }
    else if (s.t === 'fotos') { X['/multiuploader/property/' + i + '/photo/upload'] = 1; R.push([new RegExp('^/property/' + i + '/(?:set_cover\\?picture_id=(\\d+)|set_is_blueprint\\?is_blueprint=(?:true|false)&picture_id=(\\d+)|set_picture_order\\?order=\\d+&picture_id=(\\d+)&from_upload=)$'), 'mia']); if (s.borra.length) R.push([/^\/multiuploader\/property\/photo\/delete\?id=(\d+)$/, 'borra']); }
    else throw rbErr_('Candado: hay un paso que no se puede hacer (' + s.t + ').', 'candado');
  });
  ED_ = { id: i, X: X, R: R, mia: {}, borra: {} };   /* mia: fotos de esta propiedad; borra: las que se aprobó sacar */
}
function rbEscribeED_(u, o) { var ok = ED_ && (ED_.X[u] === 1 || ED_.R.some(function (r) { var m = r[0].exec(u), id = m && (m[1] || m[2] || m[3]); return !!id && ED_[r[1]][id] === 1; })); if (!ok) throw rbErr_('Candado: eso no está en el cambio aprobado.', 'candado'); return rbManda_(u, o); }
function rbCampoED_(k, v) { var t = rbEscribeED_('/property/' + ED_.id + '/?' + k + '=:)', { method: 'post', payload: { value: k === 'division_and_zipcode' ? v : rbLlano_(v) } }); if (k !== 'division_and_zipcode') rbQuejas_(t); }
function rbFotosDe_(i) { return rbLee_('/multiuploader/property/' + i + '/photo/list', true).map(function (x) { var d = x.data || {}; ED_.mia[+x.id] = 1; return { id: +x.id, u: d.url || x.url || x.file, pl: /action-active/.test(d.is_blueprint || '') }; }); }
/* primero sube las nuevas; si alguna falla no borra ninguna. Después saca, ordena, marca planos y portada */
function rbFotosED_(c, s) {
  var i = ED_.id, L = rbFotosDe_(i), nue = {}, falla = 0, k, id;
  for (k = 0; k < s.agrega.length; k++) { var a = s.agrega[k], x = (c.fotos || []).filter(function (y) { return y.id === a.id; })[0]; for (var n = 0; n < 2 && !nue[a.id]; n++) { try { nue[a.id] = rbSube_('/multiuploader/property/' + i + '/photo/upload', rbArch_(x, 'foto-' + p2_(L.length + k + 1) + '.jpg'), rbEscribeED_); } catch (e) { if (/^(candado|sesion)$/.test(e.cod)) throw e; } } if (!nue[a.id]) falla++; }
  if (s.agrega.length) {   /* queda anotado enseguida cuál es cuál: si después se corta, no se suben de nuevo */
    L = rbFotosDe_(i); var nf = {}; Object.keys(nue).forEach(function (q) { var y = L.filter(function (z) { return z.id === nue[q]; })[0]; if (y) nf[q] = y.u; });
    if (Object.keys(nf).length) rbSet_(c, { fotos: (c.fotos || []).map(function (y) { return !y.u && nf[y.id] ? { id: y.id, n: y.n || 1, th: y.th || '', pl: y.pl || 0, u: nf[y.id], viejo: y.id } : y; }) });
  }
  if (falla) throw rbErr_(falla === 1 ? 'Una foto no se pudo subir' : falla + ' fotos no se pudieron subir');
  var sac = {}; s.borra.forEach(function (u) { sac[u] = 1; }); sac = L.filter(function (y) { return sac[y.u]; }); if (sac.length && sac.length >= L.length) throw rbErr_('No puede quedar sin fotos');
  sac.forEach(function (y) { ED_.borra[y.id] = 1; rbEscribeED_('/multiuploader/property/photo/delete?id=' + y.id); }); if (sac.length) L = rbFotosDe_(i);
  function num(q) { if (q.charAt(0) === '#') return nue[q.slice(1)] || 0; var y = L.filter(function (z) { return z.u === q; })[0]; return y ? y.id : 0; } function ids() { return L.map(function (y) { return y.id; }).join(); }
  if (s.orden) {
    var quiero = s.orden.map(num).filter(Boolean); quiero = quiero.concat(L.map(function (y) { return y.id; }).filter(function (q) { return quiero.indexOf(q) < 0; }));
    for (var v = 0; v < 2 && ids() !== quiero.join(); v++) { for (k = 0; k < quiero.length; k++) rbEscribeED_('/property/' + i + '/set_picture_order?order=' + (k + v) + '&picture_id=' + quiero[k] + '&from_upload='); L = rbFotosDe_(i); } if (ids() !== quiero.join()) throw rbErr_('El orden de las fotos no quedó igual');
  }
  s.pl.map(function (y) { return [num(y.u), y.v]; }).concat(s.agrega.filter(function (y) { return y.pl; }).map(function (y) { return [nue[y.id], 1]; })).forEach(function (y) { if (y[0]) rbEscribeED_('/property/' + i + '/set_is_blueprint?is_blueprint=' + (y[1] ? 'true' : 'false') + '&picture_id=' + y[0]); });
  if (s.port && (id = num(s.port))) rbEscribeED_('/property/' + i + '/set_cover?picture_id=' + id);
}
function rbPasoED_(c, s) {
  var i = ED_.id, B = '/property/' + i + '/', t, r;
  if (s.t === 'op') { rbEscribeED_(B + '?' + s.q + '=' + s.v); return; } if (s.t === 'campo') { rbCampoED_(s.c, s.v); return; } if (s.t === 'tag') { rbEscribeED_(B + 'add_remove_tag?tag=' + (+s.id) + '&action=' + s.ac); return; }
  if (s.t === 'titulo') { t = rbEscribeED_(rbTituloU_(i, s.v)); if (/success['"]?\s*:\s*false/i.test(t)) throw rbErr_(rbDicho_(t) || 'Tokko no aceptó el título'); try { r = JSON.parse(t).publication_title; } catch (e) { r = null; } if (r != null && rbNorm_(r) !== rbNorm_(rbLlano_(s.v).trim().slice(0, 100))) throw rbErr_('Tokko no guardó el título'); return; }
  if (s.t === 'desc') { rbEscribeED_(B + '?description=:)', rbForma_('value', rbHtml_(s.v))); return; }
  if (s.t === 'dir') {   /* se manda la dirección completa: lo que no cambia va como está en la ficha */
    var o = {}; nodos_(arbol_(rbLee_(B)), function (n) { return n.a.id === 'modal_address_inputs_container'; }).forEach(function (n) { nodos_(n, function (x) { return x.t === 'input' && x.a.name; }).forEach(function (x) { o[x.a.name] = x.a['data-init'] || x.a.value || ''; }); });
    if (!('address' in o)) throw rbErr_('No se pudo leer la dirección de la ficha'); Object.keys(s.v).forEach(function (k) { if (k !== 'address' || s.v[k]) o[k] = s.v[k]; }); t = rbEscribeED_('/api3/properties/' + i + '/address/', { method: 'post', contentType: 'application/json', payload: JSON.stringify(o) }); try { r = JSON.parse(t); } catch (e) { r = null; } if (r && r.error) throw rbErr_(String(r.error)); return;
  }
  if (s.t === 'vidB') { rbEscribeED_('/property/delete_property_video?property_id=' + i + '&video_pk=' + (+s.pk)); return; }
  if (s.t === 'vidA') { if (!s.prov) throw rbErr_('Tokko no reconoce ese enlace'); rbEscribeED_('/property/add_property_video', { method: 'post', payload: { property_id: String(i), title: s.n, video_id: s.vid, provider: String(s.prov), description: '' } }); return; }
  if (s.t === 'fotos') { rbFotosED_(c, s); return; }
  if (s.t === 'ase') { var u = rbQuien_(rbLista_('user'), s.nombres); if (!u) throw rbErr_('No encontré ese asesor en Tokko'); rbCampoED_('lead_receiver_user_same_producer', u.id); var su = rbQuien_(rbLista_('branch'), [s.suc, u.n]); if (su) rbCampoED_('branch', su.id); return; }
  if (s.t === 'est') {
    var RS = '/properties/reservation/', mala = function (t) { if (/option['"]?\s*:\s*['"]error/.test(t)) throw rbErr_(rbDicho_(t) || 'Tokko no dejó cambiar el estado'); }; mala(rbEscribeED_(RS + 'verify_change?property_id=' + i + '&value=' + (+s.v)));
    mala(+s.v === 4 ? rbEscribeED_(RS + 'new_property_concreted', { method: 'post', payload: { property_id: String(i), concreted_options: s.r, comment: s.x } }) : rbEscribeED_(RS + 'save_change?property_id=' + i + '&value=' + (+s.v))); return;
  }
  throw rbErr_('Paso desconocido', 'candado');
}
function rbCambio_(c, J) {
  var F = J.edFalta(c).E, tit = J.edTitulo(c); if (F.length) { rbSet_(c, { tkMal: [F[0][1]], pasa: null }); return; }
  var j = rbFicha_(c.ed), cur = J.edDe(j), P = J.edPend(c, cur), malo = [], por = [], k;
  if (c.sinOk) {   /* lo guardó un asesor sin aprobación: tiene que ser suya, y publicarla de nuevo no entra */
    var ajena = cur.ase !== c.ase, pub = +c.est === 2 && +cur.est !== 2 && +(c.b || {}).est !== +c.est; if (ajena || pub) { rbSet_(c, { estado: 'revision', sinOk: 0, pasa: null, com: [c.com, ajena ? 'En Tokko figura a nombre de ' + (cur.prod || 'otro asesor') + '.' : ''].filter(Boolean).join(' ') }); return; }
    var pis = {}; P.forEach(function (x) { if (!x.ya && x.cho) pis[x.k] = String(x.cho).slice(0, 9000); }); if (Object.keys(pis).length) rbSet_(c, { pis: pis });   /* vale lo último; lo que decía Tokko queda anotado */
  } else if (!c.igual && P.some(function (x) { return !x.ya && x.cho; })) { rbSet_(c, { choque: true, pasa: null }); console.log('Tokko: ' + tit + ' cambió allá mientras tanto'); return; }
  var S = J.edPlan(c, cur); if (!S.length) { rbHecho_(c, j, J); return; }
  if (rbQueda_() < 30000 + S.reduce(function (n, s) { return n + (s.t === 'fotos' ? s.agrega.length * 4000 + (s.orden ? s.orden.length * 700 : 0) : 900); }, 0) && RB.fin - RB.ini > 200000 && rbQueda_() < 200000) throw rbErr_('Sigue en un minuto', 'tiempo');
  rbVa_(c, 'Pasando ' + (S.length === 1 ? 'el cambio' : 'los cambios')); rbAbreED_(c.ed, S);
  try {
    S.forEach(function (s) { for (var n = 0; ; n++) { try { rbPasoED_(c, s); break; } catch (e) { if (/^(candado|sesion)$/.test(e.cod)) throw e; if (n >= 1 || /^(fotos|est|vidA)$/.test(s.t)) { malo.push(s.t === 'campo' ? s.c : s.t); por.push(s.n + ': ' + e.message); break; } Utilities.sleep(1000); } } });
  } finally { ED_ = null; }
  rbSet_(c, { svOk: ['elevator_amount', 'floors_in_building', 'ase'].filter(function (q) { return malo.indexOf(q) < 0; }) });
  var mal = null; for (k = 0; k < 3; k++) { try { j = rbFicha_(c.ed); mal = J.edPend(c, J.edDe(j)).filter(function (x) { return !x.ya; }).map(function (x) { return x.n; }); if (!mal.length) break; } catch (e) { console.warn(e.message); } if (k < 2) Utilities.sleep(1500); }
  mal = mal || ['No se pudo controlar']; if (mal.length) { rbSet_(c, { tkMal: mal.slice(0, 30), tkT2: new Date().toISOString(), pasa: null, rbE: por.join(' · ').slice(0, 600) }); console.log('Tokko: en ' + tit + ' quedó sin pasar ' + mal.join(', ')); return; }
  rbHecho_(c, j, J);
}
/* quedó igual que lo aprobado: se cierra el cambio y se actualiza la captación en el momento */
function rbHecho_(c, j, J) {
  var cp = null, eti = ''; if (+c.est === 2 && +((c.b || {}).est) === 1) { try { eti = ppuSaca_(c.ed); } catch (e) { eti = 'sacarle «Para Publicar»'; console.warn('Etiqueta: ' + e.message); } }   /* estaba en tasación: si tenía «Para Publicar», se le saca */
  try { cp = doc_(pedir_(base_() + 'captaciones/tk' + c.ed)); } catch (e) {}
  if (cp) {
    var p = tkSlim_(j), hoy = Utilities.formatDate(new Date(), ZONA_AR_, 'yyyy-MM-dd'), f = {}, key = function (o) { return (o || []).map(function (x) { return x.op + ':' + x.mon + ':' + (x.precio || 0); }).join('|'); };
    if (+p.st === 2) { if (cp.estado === 'baja') { f.estado = 'activa'; f.baja = ''; } if (key(cp.ops) !== key(p.ops)) { f.ops = p.ops; f.precios = (cp.precios || []).concat([{ f: hoy, ops: p.ops }]); } ['titulo', 'dir', 'loc', 'tipo', 'foto', 'fotos', 'antig', 'desc', 'sup', 'supCub', 'supTot', 'amb'].forEach(function (k) { if (p[k] != null && JSON.stringify(p[k]) !== JSON.stringify(cp[k])) f[k] = p[k]; }); }
    else if (cp.estado !== 'baja') { f.estado = 'baja'; f.baja = hoy; } Object.assign(f, J.edMovF(cp, c));   /* el histórico de reservas y bajas, y el motivo */
    if (Object.keys(f).length) { f.actualizado = new Date().toISOString(); var F = {}; Object.keys(f).forEach(function (k) { F[k] = enc_(f[k]); }); pedir_(base_() + 'captaciones/tk' + c.ed + '?' + Object.keys(f).map(function (k) { return 'updateMask.fieldPaths=' + k; }).join('&'), { method: 'patch', payload: JSON.stringify({ fields: F }) }); }
  }
  if (c.ase) { try { var o = ficha_(j); delete o._m; pedir_(base_() + 'tkfichas/' + c.ed, { method: 'patch', payload: JSON.stringify({ fields: { ase: enc_(c.ase), t: enc_(new Date().toISOString()), st: enc_(+j.status || 0), j: enc_(JSON.stringify(o)) } }) }); } catch (e) { console.warn('Copia de la ficha: ' + e.message); } }
  if (c.ase && (c.b || {}).ase !== c.ase) { try { legAse_('tk' + c.ed, c.ase); } catch (e) { console.warn('Papeles: ' + e.message); } }
  rbSet_(c, { estado: 'tokko', tkT: new Date().toISOString(), tkPor: 'Juntos Gestión', tkOk: true, tkMal: eti ? [eti] : [], pasa: null, choque: null, rbE: '', log: J.edLog(c), foto0: (((c.b || {}).fotos || [])[0] || {}).th || (cp && cp.foto) || '' }); console.log('Tokko: cambio hecho en ' + J.edTitulo(c));
  try { rsvAvisa_(c, J); } catch (e) { console.warn('Aviso de reserva: ' + e.message); }
}

/* ---------- quién hace qué y cuándo ---------- */
function rbComun_(aseId, conf) { return comun_({ asesores: asesLista_(), captaciones: aseId ? buscar_('captaciones', [['ase', '=', aseId]]) : [], cargas: [] }, conf); }
function rbPuede_(c, conf) { var R = conf.tkRob || {}, d = (c.ed ? (c.b || {}).dir : c.dir) || {}; return !!R.on && (R.modo === 'todo' || /^prueba juntos/i.test(d.calle || '')); }
/* una pasada a la vez, sin frenar a las otras tareas (el candado de Google es uno solo para todo el script) */
function rbTurno_(si) { var l = LockService.getScriptLock(), pr = rbPr_(); if (!si) { pr.deleteProperty('rbOcupado'); return true; } if (!l.tryLock(4000)) return false; try { if (Date.now() - (+pr.getProperty('rbOcupado') || 0) < 345000) return false; pr.setProperty('rbOcupado', String(Date.now())); return true; } finally { l.releaseLock(); } }
function rbTrabaja_() {
  if (!rbPr_().getProperty('rbCred')) return 0;
  var conf = doc_(pedir_(base_() + 'ajustes/gestion')), R = conf.tkRob || {}, hechas = 0; if (!R.on || rbPr_().getProperty('rbMal')) return 0;
  var L = buscar_('cargas', [['estado', '=', 'aprobada']]).filter(function (c) { return rbPuede_(c, conf) && !c.choque && !(c.dup && !c.dupOk) && !(c.tkMal || []).length && !(c.rbE && c.rbNo) && !(c.pasa && c.pasa.k !== 'robot' && Date.now() - new Date(c.pasa.t) < 6e5); }).sort(function (a, b) { return String(a.aprT) < String(b.aprT) ? -1 : 1; }); if (!L.length || !rbTurno_(true)) return 0;
  RB.ini = Date.now(); RB.fin = RB.ini + 285000; RB.entro = 0; RB.leve = 0;
  try {
    for (var i = 0; i < L.length && rbQueda_() > 45000; i++) {
      var c = L[i], J = rbComun_(c.ase, conf), n = +(CacheService.getScriptCache().get('rbN' + c.id) || 0);
      try { if (c.ed) rbCambio_(c, J); else rbCrea_(c, J); hechas++; }
      catch (e) {
        console.warn('Tokko · ' + J.edTitulo(c) + ': ' + e.message); if (e.cod === 'tiempo') break; if (e.cod === 'sesion') { try { rbSet_(c, { pasa: null }); } catch (e2) {} rbEstado_({ e: e.message, eT: new Date().toISOString() }); break; }
        CacheService.getScriptCache().put('rbN' + c.id, String(n + 1), 21600); var fin = e.cod === 'rara' || e.cod === 'candado' || n >= 5, E = {}; try { E = JSON.parse(rbPr_().getProperty('rb_' + c.id) || '{}'); } catch (e2) {}
        try { rbSet_(c, Object.assign({ pasa: null, rbE: e.message }, fin ? { rbNo: 1 } : {}, fin && !c.ed && E.tid ? { estado: 'tokko', tid: E.tid, tkT: new Date().toISOString(), tkPor: 'Juntos Gestión', tkOk: true, tkEst: 1, tkMal: ['Se cortó a la mitad: revisá todo'].concat(E.mal || []).slice(0, 30), leg: rbPapeles_(c, E.tid) } : {})); if (fin) rbPr_().deleteProperty('rb_' + c.id); } catch (e2) {}
      }
    }
  } finally { rbGuardaCk_(); rbTurno_(false); }
  if (hechas) rbEstado_({ t: new Date().toISOString(), e: '' }); return hechas;
}
/* lo que la plataforma deja anotado para hacer ya: el usuario de Tokko, algo aprobado, un aviso al celular. Se mira cada minuto */
function colaPedido_() { return { url: base_().replace(/\/documents\/$/, '/documents:runQuery'), method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, payload: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'cola' }], orderBy: [{ field: { fieldPath: 't' } }], limit: 25 } }) }; }
function colaBorra_(L) { if (L.length) pedir_(base_().replace(/\/documents\/$/, '/documents:commit'), { method: 'post', payload: JSON.stringify({ writes: L.map(function (x) { return { delete: x._doc }; }) }) }); }
function colaHace_(r) {
  var L = []; try { L = JSON.parse(r.getContentText()).filter(function (x) { return x.document; }).map(function (x) { var o = doc_(x.document); o._doc = x.document.name; return o; }); } catch (e) { return; } if (!L.length) return;   // ojo: «id» es de lo que hay que mirar, no del pedido
  colaBorra_(L); /* primero se sacan: si algo falla, no se repite todos los minutos */ var tk = false, ppu = false;
  L.forEach(function (x) { try { if (x.k === 'cred') rbConecta_(x); else if (x.k === 'tk') tk = true; else if (x.k === 'push') pushCola_(x); else if (x.k === 'avd') CacheService.getScriptCache().remove('avDisp'); else if (x.k === 'apr' || x.k === 'rsv' || x.k === 'ret' || x.k === 'des') { avPedido_(x); if (x.k === 'apr') ppu = true; /* por si tiene archivos en Tokko */ } else if (x.k === 'leg') legDrive_(x.id); else if (x.k === 'vis') agVisita_(x.id); else if (x.k === 'pub') pubPide_(x.id); else if (x.k === 'ppu') ppu = true; else if (x.k === 'obs') ppuObs_(x.id); else if (x.k === 'blu') bluConecta_(x); } catch (e) { console.warn('Cola ' + x.k + ': ' + e.message); } });
  if (tk) rbTrabaja_(); if (ppu) ppuVa_();
}
/* el usuario que se escribió en la plataforma: se abre, se prueba y queda guardado acá */
function rbConecta_(x) {
  var pr = rbPr_(), ahora = new Date().toISOString(); if (x.fuera) { ['rbCred', 'rbCk', 'rbMal'].forEach(function (k) { pr.deleteProperty(k); }); rbEstado_({ on: 0, u: '', e: '', t: ahora }); return; }
  var o; try { o = JSON.parse(sobreAbre_(x)); } catch (e) { rbEstado_({ on: 0, e: 'No se pudo leer el usuario. Escribilo de nuevo.', eT: ahora }); return; } if (!o.u || !o.p) return;
  pr.setProperty('rbCred', JSON.stringify({ u: String(o.u).trim(), p: String(o.p) })); pr.deleteProperty('rbMal'); RB = { ck: {}, sucio: 1, fin: Date.now() + 120000, ini: Date.now(), entro: 0 };
  try { var u = rbEntra_(), us = rbLista_('user').length; rbEstado_({ on: 1, u: String(u.name || u.full_name || u.username || o.u).slice(0, 60), e: us ? '' : 'Entró, pero ese usuario no ve a los otros asesores: tiene que ser administrador.', t: ahora, eT: us ? '' : ahora }); console.log('Tokko conectado'); }
  catch (e) { rbEstado_({ on: 0, e: e.message, eT: ahora }); if (e.cod !== 'red') pr.deleteProperty('rbCred'); } finally { rbGuardaCk_(); }
}
/* la clave pública con la que la plataforma cierra el sobre, y la de los avisos al celular */
function rbPublica_() { var pr = rbPr_(); if (pr.getProperty('rbPubl') === '1') return; var p = b64u_(ecPub_(sobreClave_())), v = vapid_().p; pedir_(base_() + 'ajustes/llaves', { method: 'patch', payload: JSON.stringify({ fields: { tk: { stringValue: p }, push: { stringValue: v }, t: { stringValue: new Date().toISOString() } } }) }); pr.setProperty('rbPubl', '1'); }

