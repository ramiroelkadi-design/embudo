/* ======================= Buscar propiedades en Tokko desde la plataforma =======================
   La plataforma deja el pedido en busca/{número} (las reglas controlan quién puede) y llama a esta dirección con ese número. Acá se lee el
   pedido, se busca con la cuenta de Tokko conectada y se contesta la lista. Solo lee: no cambia nada en Tokko ni en la base.
   La dirección es pública, pero sin un pedido válido no contesta nada: el número es al azar y vale dos minutos.
   Quien busca puede usar solo lo que arma busDatos_: ninguna otra consulta de la cuenta pasa por acá. */
var BUS_ = { mis: [[]], cb: [[99]], red: [[3], ['network_share__in', 'op', [50, 30]]], zp: [['outer-4']] };   /* las nuestras, Red Coldwell, Red Tokko y Zonaprop */
function doGet(e) {
  var r; try { r = busResponde_(String(((e || {}).parameter || {}).b || '')); } catch (x) { console.warn('Buscador: ' + x.message); r = { e: x.cod === 'sesion' ? 'cuenta' : 'red', m: x.cod ? x.message : 'Tokko no contesta.' }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}
/* b = documento.número. El número lo inventa quien pide y queda guardado en el pedido: si no coincide, o el pedido tiene más de dos minutos, no se contesta */
function busResponde_(b) {
  var m = /^([\w-]{1,60})\.([a-zA-Z0-9]{24,48})$/.exec(b), w, d; if (!m) return { e: 'mal' }; try { w = pedir_(base_() + 'busca/' + m[1]); d = doc_(w); } catch (x) { return { e: 'mal' }; }
  if (d.k !== m[2] || !(Math.abs(Date.now() - new Date(w.updateTime).getTime()) < 12e4)) return { e: 'mal' };
  var q = JSON.parse(d.q || '{}'), F = String(d.f || '').split(',').filter(function (k) { return BUS_[k]; }).slice(0, 4), pg = busN_(d.p, 200), ord = q.o === 'p' ? 'price' : q.o === 'P' ? '-price' : '-id'; if (!F.length) return { e: 'mal' };
  RB = { ck: null, sucio: 0, ini: Date.now(), fin: Date.now() + 25000, entro: 0, leve: 0 };
  var c = CacheService.getScriptCache(), R = {}, P = F.map(function (k) {
    var x = busDatos_(q, k); if (!x) { R[k] = { no: 1 }; return null; } x.network = BUS_[k][0]; if (BUS_[k][1]) x.filters.push(BUS_[k][1]); var u = '/properties/pre_search/?order_by=' + ord + '&page=' + pg + '&data=' + encodeURIComponent(JSON.stringify(x));
    return { k: k, u: u, c: 'bus' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, u, Utilities.Charset.UTF_8)) };
  }).filter(Boolean), ya = P.length ? c.getAll(P.map(function (p) { return p.c; })) || {} : {}, falta = P.filter(function (p) { if (!ya[p.c]) return true; try { R[p.k] = JSON.parse(ya[p.c]); return false; } catch (e) { return true; } });
  if (falta.length) {
    var J; try { busSesion_(c); J = rbLista0_(falta.map(function (p) { return p.u; })); c.put('busSes', '1', 1200); } catch (e) { c.remove('busSes'); throw e; } finally { rbGuardaCk_(); }
    falta.forEach(function (p, i) { var x = busLista_(J[i], p.k); R[p.k] = x; if (!x.e) try { c.put(p.c, JSON.stringify(x), 600); } catch (e) {} });
  }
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
  [['am', 'room_amount', 60], ['dr', 'suite_amount', 40], ['bn', 'bathroom_amount', 30], ['co', 'parking_lot_amount', 30], ['st', 'total_surface', 1e6], ['sc', 'roofed_surface', 1e6], ['tr', 'surface', 1e8], ['an', 'age', 300]].forEach(function (x) {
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
  pon('i', z ? (x.is_from_tokko ? +x.tokko_id || 0 : 0) : +x.id); pon('r', String(x.reference || '').slice(0, 24)); pon('d', String(x.fake_address || x.address || '').replace(/\s+/g, ' ').replace(/ ,/g, ',').trim().slice(0, 110)); pon('z', String(x.location || '').slice(0, 60)); pon('t', String(x.type || '').replace(/^Apartamento$/, 'Departamento').slice(0, 30)); if (P.length) o.P = P;
  pon('a', busV_(x.rooms)); pon('dr', busV_(x.suits)); pon('b', busV_(x.bathroom_amount)); pon('c', z ? busV_(x.parking_lot_amount) : busV_(x.field3)); pon('st', busV_(x.total_surface)); pon('sc', busV_(x.roofed_surface)); pon('tr', z ? 0 : busV_(x.surface)); pon('e', busV_(x.expenses)); if (x.age != null && x.age !== '') pon('an', busV_(x.age));
  pon('f', /^https:\/\//.test(x.cover_grid || '') ? x.cover_grid : /^https:\/\//.test(x.cover || '') ? x.cover : ''); pon('em', String((z ? x.network_company_code : x.company_name || x.network_company_code) || '').slice(0, 60)); pon('co', String(x.network_share || '').slice(0, 8)); if (z) { pon('zi', String(x.reference || x.id)); pon('u', /^https?:\/\/(www\.)?zonaprop\.com\.ar\//.test(x.outer_url || '') ? x.outer_url.replace(/^http:/, 'https:') : ''); }
  if (+x.geo_lat && +x.geo_long) o.g = [Math.round(x.geo_lat * 1e5) / 1e5, Math.round(x.geo_long * 1e5) / 1e5]; if (x.is_mine) o.mia = 1; return o;
}
/* el número de usuario de Tokko de quien busca: con eso la ficha para el cliente sale con sus datos. Si todavía no tiene usuario, va con los de la cuenta conectada (y se avisa) */
var BUS_D_ = '';
function busUsu_(ase, nom) {
  var c = CacheService.getScriptCache(), L; try { L = JSON.parse(c.get('busUsu2') || 'null'); } catch (e) {} if (!L) { try { var tx = rbLee_('/user/list_json?default=0'); L = { L: rbLista_('user'), yo: (rbYo_() || {}).name || '' }; rbGuardaCk_(); if (L.L.length) c.put('busUsu2', JSON.stringify(L), 21600); else BUS_D_ = ('vacía. Largo ' + tx.length + ', empieza ' + JSON.stringify(tx.slice(0, 40).replace(/[a-záéíóúñ]{3,}/gi, 'x')) + ', yo ' + (L.yo ? 'sí' : 'no')); } catch (e) { BUS_D_ = 'usuarios: ' + e.message; return [0, 0]; } }
  /* la oficina puede entrar con un nombre corto («Ramiro»): alcanza si en Tokko hay uno solo que empiece así */
  function corto(t) { var p = rbNorm_(t).split(' ')[0], y = p.length > 2 ? L.L.filter(function (z) { return rbNorm_(z.n).split(' ')[0] === p; }) : []; return y.length === 1 ? y[0] : null; }
  var a = ase ? asesor_(ase) : {}, x = rbQuien_(L.L, [a.nombre, a.apodo, ase ? '' : nom].filter(Boolean)) || (ase ? null : corto(nom)), y = x || rbQuien_(L.L, [L.yo].filter(Boolean)) || (L.yo ? corto(L.yo) : null); if (!y) BUS_D_ = L.L.length + ' usuarios, ' + rbNorm_(ase ? a.nombre : nom).split(' ').length + ' palabras, yo ' + (L.yo ? 'sí' : 'no') + ', ase ' + (ase ? 'sí' : 'no'); return [y ? +y.id : 0, x ? 0 : 1];
}
/* la dirección de esta página, para que la plataforma sepa a dónde llamar. __WEB_ID__ lo completa la publicación (apps-script.yml) */
var BUS_WEB_ = '__WEB_ID__';
function busPublica_() { var pr = rbPr_(); if (!/^[\w-]{30,}$/.test(BUS_WEB_) || pr.getProperty('busWeb') === BUS_WEB_) return; pedir_(base_() + 'ajustes/llaves?updateMask.fieldPaths=web', { method: 'patch', payload: JSON.stringify({ fields: { web: { stringValue: 'https://script.google.com/macros/s/' + BUS_WEB_ + '/exec' } } }) }); pr.setProperty('busWeb', BUS_WEB_); }
