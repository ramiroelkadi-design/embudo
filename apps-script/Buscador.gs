/* ======================= Buscar propiedades en Tokko desde la plataforma =======================
   La plataforma deja el pedido en busca/{número} (las reglas controlan quién puede) y llama a esta dirección con ese número. Acá se lee el
   pedido, se busca con la cuenta de Tokko conectada y se contesta la lista. Solo lee: no cambia nada en Tokko ni en la base.
   La dirección es pública, pero sin un pedido válido no contesta nada: el número es al azar y vale dos minutos.
   Quien busca puede usar solo lo que arma busDatos_: ninguna otra consulta de la cuenta pasa por acá. */
var BUS_ = { mis: [[]], cb: [[99]], red: [[3], ['network_share__in', 'op', [50, 30]]], zp: [['outer-4']] };   /* las nuestras, Red Coldwell, Red Tokko y Zonaprop */
function doGet(e) {
  var r; try { r = busResponde_(String(((e || {}).parameter || {}).b || '')); } catch (x) { console.warn('Buscador: ' + x.message); r = { e: x.cod === 'sesion' ? 'cuenta' : 'red', m: x.cod ? x.message : 'Tokko no contesta.' }; }
  ufSuma_('W'); return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
/* b = documento.número. El número lo inventa quien pide y queda guardado en el pedido: si no coincide, o el pedido tiene más de dos minutos, no se contesta */
function busResponde_(b) {
  var m = /^([\w-]{1,60})\.([a-zA-Z0-9]{24,48})$/.exec(b), w, d; if (!m) return { e: 'mal' }; try { w = pedir_(base_() + 'busca/' + m[1]); d = doc_(w); } catch (x) { return { e: 'mal' }; }
  if (d.k !== m[2] || !(Math.abs(Date.now() - new Date(w.updateTime).getTime()) < 12e4)) return { e: 'mal' }; if (d.f === 'fi') return { fi: busFichas_(JSON.parse(d.q || '{}'), busUsu_(d.ase, d.nom)[0]) };
  var q = JSON.parse(d.q || '{}'), F = String(d.f || '').split(',').filter(function (k) { return BUS_[k]; }).slice(0, 4), pg = busN_(d.p, 200), ord = q.o === 'p' ? 'price' : q.o === 'P' ? '-price' : '-id'; if (!F.length) return { e: 'mal' };
  try { edPar_(); } catch (e) {} RB = { ck: null, sucio: 0, ini: Date.now(), fin: Date.now() + 25000, entro: 0, leve: 0 };
  var c = CacheService.getScriptCache(), R = {}, np = Math.max(1, busN_(q.n, 3));
  function pide(k, g) { var x = busDatos_(q, k); if (!x) return null; x.network = BUS_[k][0]; if (BUS_[k][1]) x.filters.push(BUS_[k][1]); var u = '/properties/pre_search/?order_by=' + ord + '&page=' + g + '&data=' + encodeURIComponent(JSON.stringify(x));
    return { k: k, u: u, c: 'bus' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, u, Utilities.Charset.UTF_8)) }; }
  /* cada página queda guardada diez minutos: si alguien repite la búsqueda, no se le vuelve a pedir a Tokko */
  function trae(P) {
    var ya = P.length ? c.getAll(P.map(function (p) { return p.c; })) || {} : {}, O = P.map(function (p) { try { return JSON.parse(ya[p.c] || 'null'); } catch (e) { return null; } }), N = [], J; O.forEach(function (x, i) { if (!x) N.push(i); }); if (!N.length) return O;
    try { busSesion_(c); J = rbLista0_(N.map(function (i) { return P[i].u; })); c.put('busSes', '1', 1200); } catch (e) { c.remove('busSes'); throw e; } finally { rbGuardaCk_(); }
    N.forEach(function (i, n) { var x = busLista_(J[n], P[i].k); O[i] = x; if (!x.e) try { c.put(P[i].c, JSON.stringify(x), 600); } catch (e) {} }); return O;
  }
  var P = F.map(function (k) { var p = pide(k, pg); if (!p) R[k] = { no: 1 }; return p; }).filter(Boolean); trae(P).forEach(function (x, i) { R[P[i].k] = x; });
  /* los comparables de una tasación piden hasta tres páginas juntas, porque lo más parecido no siempre es lo último que se publicó. Si las que siguen fallan, queda la primera */
  if (np > 1) try {
    var M = [], X = {}; P.forEach(function (p) { var r = R[p.k]; for (var g = pg + 1; !r.e && g < pg + np && g < r.n; g++) M.push(pide(p.k, g)); });
    trae(M).forEach(function (x, i) { var k = M[i].k, r = R[k]; if (x.e || X[k]) { X[k] = 1; return; } r.L = r.L.concat(x.L); r.p = x.p; });
  } catch (e) { console.warn('Buscador, más páginas: ' + e.message); }
  var u = busUsu_(d.ase, d.nom); var o = { r: R, u: u[0], uo: u[1] }; if (!u[0]) o.du = BUS_D_; return o;
}
/* si hace rato que nadie busca, la sesión se revisa de a uno: dos ingresos a la vez se cierran entre sí */
function busSesion_(c) {
  if (c.get('busSes')) return; var l = LockService.getScriptLock(), va = l.tryLock(9000);
  try { if (va && c.get('busSes')) { RB.ck = null; return; } if (!rbYo_()) rbEntra_(); rbGuardaCk_(); c.put('busSes', '1', 1200); } finally { if (va) l.releaseLock(); }
}
function busN_(v, M) { v = Math.round(+v); return v > 0 && v <= M ? v : 0; }
function busIds_(L, n) { return (Array.isArray(L) ? L : []).map(Number).filter(function (x) { return x > 0 && x < 1e8 && x === Math.floor(x); }).slice(0, n); }
/* de los filtros de la plataforma a los de Tokko. Solo pasan estos. Zonaprop no sabe buscar por calle ni por inmobiliaria (Tokko lo ignora y trae todo): ahí no se pregunta */
function busDatos_(q, red) {
  var F = [], Z = busIds_(q.z, 25), op = { v: 1, a: 2, t: 3 }[q.op] || 1, zp = red === 'zp', T = busIds_(q.tp, 12), ca = busTx_(q.ca), em = busTx_(q.em); if (zp && (ca || em)) return null;
  /* el terreno, en Zonaprop, viene como superficie total */
  [['am', 'room_amount', 60], ['dr', 'suite_amount', 40], ['bn', 'bathroom_amount', 30], ['co', 'parking_lot_amount', 30], ['st', 'total_surface', 1e6], ['sc', 'roofed_surface', 1e6], ['tr', zp ? 'total_surface' : 'surface', 1e8], ['an', 'age', 300]].forEach(function (x) {
    var r = Array.isArray(q[x[0]]) ? q[x[0]] : [], a = busN_(r[0], x[2]), b = busN_(r[1], x[2]); if (a && a === b) F.push([x[1], '=', a]); else { if (a) F.push([x[1], '>', a - 1]); if (b) F.push([x[1], '<', b + 1]); }
  });
  if (q.es) F.push(['age', '<', 1]); if (ca) F.push(['address', 'contains', ca]); if (em) F.push(['company__name', 'contains', em]); if (q.ac && !zp) F.push(['credit_eligible', 'op', '1']);
  var st = [], ci = Z.length ? Z : '0', ct = Z.length ? 'division' : ''; if (!zp && Z.indexOf(51400) >= 0) { Z = Z.filter(function (z) { return z !== 51400; }); st = [146]; ci = 146; ct = 'state'; }   /* Capital Federal entera: en las redes de Tokko es una provincia (146); en Zonaprop, una zona más */
  if (zp) T = T.filter(function (t) { return t !== 31; }); else if (T.indexOf(2) >= 0 && T.indexOf(31) < 0) T.push(31);   /* los monoambientes están aparte en Tokko, y en Zonaprop son departamentos */
  return { filters: F, only_available: 'checked', only_reserved: 'undefined', only_to_be_cotized: 'undefined', only_not_available: 'undefined', with_tags: zp ? [] : busIds_(q.tg, 12), without_tags: [], with_custom_tags: [], with_or_custom_tags: [], without_custom_tags: [], listing_edition_review: 'undefined',
    division_filters: Z, state_filters: st, current_localization_id: ci, current_localization_type: ct, network: [], exclude_my_properties: false, price_from: busN_(q.d, 1e12), price_to: busN_(q.h, 1e12) || 9999999999, operation_types: [op], property_types: T, currency: q.m === 'ARS' ? 'ARS' : 'USD', bounding_box: [] };
}
function busTx_(t) { t = String(t == null ? '' : t).replace(/[^0-9A-Za-zÁÉÍÓÚÜÑáéíóúüñ .'&-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60); return t.length > 2 ? t : ''; }
/* «250.000 Exp» es doscientos cincuenta mil; «147.82 Total», ciento cuarenta y siete con ochenta y dos */
function busV_(t) { t = String(t == null ? '' : t).replace(/[^\d.,]/g, ''); if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ''); var v = parseFloat(t.replace(',', '.')); return v > 0 ? Math.round(v * 100) / 100 : 0; }
function busLista_(j, k) {
  if (!Array.isArray(j) || !Array.isArray(j[0]) || !j[0][0]) return { e: 1 }; var c = j[0][0];
  return { t: +c.total || 0, p: +c.page || 0, n: +c.total_pages || 0, L: j.slice(1).map(function (x) { return busUna_(x, k); }).filter(Boolean) };
}
/* de cada una, solo lo que se muestra. zona, dirección y foto; el precio de cada operación; la inmobiliaria y cuánto comparte */
function busUna_(x, k) {
  if (!x || !x.id) return null; var z = k === 'zp', o = {}, P = []; function pon(q, v) { if (v) o[q] = v; }
  Object.keys(x).forEach(function (f) { var m = /^OP([123])(USD|ARS)$/.exec(f), v = m && busV_(x[f]); if (v) P.push([{ 1: 'v', 2: 'a', 3: 't' }[m[1]], m[2] === 'ARS' ? '$' : 'U$S', v]); });
  pon('i', z ? (x.is_from_tokko ? +x.tokko_id || 0 : 0) : +x.id); pon('r', String(x.reference || '').slice(0, 24)); pon('d', String(x.fake_address || x.address || '').replace(/\s+/g, ' ').replace(/ ,/g, ',').trim().slice(0, 110)); pon('z', String(x.location || '').slice(0, 60)); pon('t', String(x.type || '').replace(/^Apartamento$/, 'Departamento').replace(/^Terrenos$/, 'Terreno').slice(0, 30)); if (P.length) o.P = P;
  pon('a', busV_(x.rooms)); pon('dr', busV_(x.suits)); pon('b', busV_(x.bathroom_amount)); pon('c', z ? busV_(x.parking_lot_amount) : busV_(x.field3)); pon('st', busV_(x.total_surface)); pon('sc', busV_(x.roofed_surface)); pon('tr', z ? 0 : busV_(x.surface)); pon('e', busV_(x.expenses)); if (x.age != null && x.age !== '') pon('an', busV_(x.age));
  pon('f', /^https:\/\//.test(x.cover_grid || '') ? x.cover_grid : /^https:\/\//.test(x.cover || '') ? x.cover : ''); pon('em', String((z ? x.network_company_code : x.company_name || x.network_company_code) || '').slice(0, 60)); pon('co', String(x.network_share || '').slice(0, 8)); if (z) { pon('zi', String(x.reference || x.id)); pon('u', /^https?:\/\/(www\.)?zonaprop\.com\.ar\//.test(x.outer_url || '') ? x.outer_url.replace(/^http:/, 'https:') : ''); }
  if (+x.geo_lat && +x.geo_long) o.g = [Math.round(x.geo_lat * 1e5) / 1e5, Math.round(x.geo_long * 1e5) / 1e5]; if (x.is_mine) o.mia = 1; edMira_(o, z); var ft = o.i ? edDe_('t', o.i) : '', zi = z ? o.zi : o.i && (EDPAR_ || {})[o.i], fz = zi ? edDe_('z', zi) : ''; if (fz || ft) o.fe = fz || ft; if (fz && ft && ft < fz) o.fc = ft; return o;   /* desde cuándo está, por su número (Edad.gs): vale el día que se publicó en Zonaprop, que es el que ve cualquiera; fc es el día que se cargó la ficha en Tokko, que puede ser de mucho antes */
}
/* el número de usuario de Tokko de quien busca: con eso la ficha para el cliente sale con sus datos. Si todavía no tiene usuario, va con los de la cuenta conectada (y se avisa) */
var BUS_D_ = '';
function busUsu_(ase, nom) {
  var c = CacheService.getScriptCache(), L; try { L = JSON.parse(c.get('busUsu2') || 'null'); } catch (e) {} if (!L) { try { var tx = rbLee_('/user/list_json?default=0'); L = { L: rbLista_('user'), yo: (rbYo_() || {}).name || '' }; rbGuardaCk_(); if (L.L.length) c.put('busUsu2', JSON.stringify(L), 21600); else BUS_D_ = ('vacía. Largo ' + tx.length + ', empieza ' + JSON.stringify(tx.slice(0, 40).replace(/[a-záéíóúñ]{3,}/gi, 'x')) + ', yo ' + (L.yo ? 'sí' : 'no')); } catch (e) { BUS_D_ = 'usuarios: ' + e.message; return [0, 0]; } }
  /* la oficina puede entrar con un nombre corto («Ramiro»): alcanza si en Tokko hay uno solo que empiece así */
  function corto(t) { var p = rbNorm_(t).split(' ')[0], y = p.length > 2 ? L.L.filter(function (z) { return rbNorm_(z.n).split(' ')[0] === p; }) : []; return y.length === 1 ? y[0] : null; }
  var a = ase ? asesor_(ase) : {}, x = rbQuien_(L.L, [a.nombre, a.apodo, ase ? '' : nom].filter(Boolean)) || (ase ? null : corto(nom)), y = x || rbQuien_(L.L, [L.yo].filter(Boolean)) || (L.yo ? corto(L.yo) : null); if (!y) BUS_D_ = L.L.length + ' usuarios, ' + rbNorm_(ase ? a.nombre : nom).split(' ').length + ' palabras, yo ' + (L.yo ? 'sí' : 'no') + ', ase ' + (ase ? 'sí' : 'no'); return [y ? +y.id : 0, x ? 0 : 1];
}
/* La ficha pública de algunas propiedades, la misma que recibe un cliente: las fotos, los años, el estado y desde cuándo está cargada. Es para los comparables que se
   suman a una tasación. La dirección corta arma la ficha y dice cuál es la definitiva: por eso son dos lecturas. Solo se abren direcciones de ficha.info hechas acá, con números. */
function busB62_(n) { var A = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', s = ''; do { s = A.charAt(n % 62) + s; n = Math.floor(n / 62); } while (n); return s; }
function busFichas_(q, u) {
  var c = CacheService.getScriptCache(), I = busIds_(q.i, 8), ya = I.length ? c.getAll(I.map(function (i) { return 'busF' + i; })) || {} : {}, O = {}, A = 'abcdefghij', S = [], F = I.filter(function (i) { try { var x = JSON.parse(ya['busF' + i] || 'null'); if (x) { O[i] = x; return false; } } catch (e) {} return true; });
  if (!F.length || !u) return O;
  function lee(L) { return UF_.fetchAll(L.map(function (x) { return { url: 'https://ficha.info/p/' + x, method: 'get', followRedirects: true, muteHttpExceptions: true }; })).map(function (r) { return r.getResponseCode() === 200 ? r.getContentText() : ''; }); }
  function pon(i, h) { var x = busFicha_(h, i); if (!x) return; O[i] = x; try { c.put('busF' + i, JSON.stringify(x), 21600); } catch (e) {} }
  lee(F.map(function (i) { var a = busB62_(i), b = busB62_(u); return A.charAt(a.length) + a + A.charAt(b.length) + b + busB62_(Math.floor(Math.abs(i - u) / 2)) + 'a'; })).forEach(function (h, n) { if (h.indexOf('basic_info') >= 0) { pon(F[n], h); return; } var m = /(?:^|[^0-9A-Za-z_])([0-9a-f]{32})(?![0-9A-Za-z])/.exec(h); if (m) S.push([F[n], m[1]]); });
  if (S.length) lee(S.map(function (x) { return x[1]; })).forEach(function (h, n) { pon(S[n][0], h); }); return O;
}
function busFicha_(h, id) {
  var t = String(h).replace(/\\"/g, '"').replace(/\\\//g, '/'), i = t.indexOf('"basic_info"'), V = {}, f = [], o = {}, m, re = new RegExp('https://static\\.tokkobroker\\.com/pictures/' + id + '_[0-9A-Za-z_-]+\\.(?:jpe?g|png|webp)', 'gi'); if (i < 0) return null;
  function dato(n) { var y = new RegExp('"name":"' + n + '","value":"?([^",}]{1,40})').exec(t); return y ? y[1].trim() : ''; }
  function lista(n) { var y = new RegExp('"' + n + '":\\[([^\\]]{0,2000})\\]').exec(t); return y ? (y[1].match(/"[^"]{2,40}"/g) || []).map(function (s) { return s.slice(1, -1); }) : []; }
  while (f.length < 8 && (m = re.exec(t))) if (!V[m[0]]) { V[m[0]] = 1; f.push(m[0]); }
  if (f.length) o.f = f; var a = dato('Antig(?:ü|u)edad'), d = /"created_at":"(\d{2})-(\d{2})-(\d{4})"/.exec(t.slice(i)); if (/estrenar/i.test(a)) o.an = 0; else if (parseInt(a, 10) > 0) o.an = parseInt(a, 10); else if (/construc/i.test(a)) o.ob = 1; if (d) o.fe = d[3] + '-' + d[2] + '-' + d[1];
  [['co', 'Condici[oó]n'], ['or', 'Orientaci[oó]n'], ['di', 'Disposici[oó]n']].forEach(function (x) { var v = dato(x[1]); if (v) o[x[0]] = v; }); var L = lista('rooms').concat(lista('additional')).slice(0, 40); if (L.length) o.ca = L; return o;
}
/* la dirección de esta página, para que la plataforma sepa a dónde llamar. __WEB_ID__ lo completa la publicación (apps-script.yml) */
var BUS_WEB_ = '__WEB_ID__';
function busPublica_() { var pr = rbPr_(); if (!/^[\w-]{30,}$/.test(BUS_WEB_) || pr.getProperty('busWeb') === BUS_WEB_) return; pedir_(base_() + 'ajustes/llaves?updateMask.fieldPaths=web', { method: 'patch', payload: JSON.stringify({ fields: { web: { stringValue: 'https://script.google.com/macros/s/' + BUS_WEB_ + '/exec' } } }) }); pr.setProperty('busWeb', BUS_WEB_); }
