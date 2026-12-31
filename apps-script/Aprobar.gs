/* ======================= Las que se cargaron directo en Tokko y están para aprobar =======================
   El asesor la carga allá, la deja en tasación y le tilda «Para Publicar» (una etiqueta propia de Tokko). Cada 10 minutos, o cuando la oficina abre «Para aprobar»,
   se mira cuáles hay. Cada una entra como un pedido más: una carga con «ed» (su número), «est: 2» y ppu: 'si', y los archivos que tiene en Tokko pasan a la carpeta
   de papeles de la propiedad. Al aprobarla, el pase de siempre la deja disponible y le saca la etiqueta. Si la aprueban en Tokko, o le sacan la etiqueta, el pedido
   se cierra solo. Si la oficina la devolvió y el asesor la corrige en Tokko, vuelve a la lista. */
var PPU_ = 224163, PPU_MAX_ = 12 * 1048576;
function ppuPide_(key) {
  var T = []; for (var t = 1; t <= 40; t++) T.push(t);
  var d = tkGet_(key, 'property/search/?limit=50&offset=0&data=' + encodeURIComponent(JSON.stringify({ with_custom_tags: [PPU_], current_localization_id: 0, current_localization_type: 'country', price_from: 0, price_to: 999999999999, operation_types: [1, 2, 3], property_types: T, currency: 'ANY', filters: [], only_available: false, append_available: 'checked' })));
  var L = d.objects || [], sabe = L.some(function (p) { return (p.custom_tags || []).length; }), n = d.meta && d.meta.total_count != null ? +d.meta.total_count : L.length;
  /* si la conexión no tuviera en cuenta la etiqueta vendrían todas: valen solo las que la traen escrita */
  if (sabe) L = L.filter(function (p) { return (p.custom_tags || []).some(function (x) { return +x.id === PPU_ || /^para publicar$/i.test(String(x.name || '').trim()); }); }); else if (n > 60) throw rbErr_('La conexión de Tokko no separa por etiqueta (' + n + ').');
  return { L: L, n: n, s: sabe ? 1 : 0 };
}
/* el pedido, con la ficha como está ahora */
function ppuArma_(p, J) { var b = J.edDe(p), c = JSON.parse(JSON.stringify(b)); return Object.assign(c, { ed: +p.id, ref: p.reference_code || '', mod: String(p.deleted_at || ''), url: p.public_url || '', est: 2, estM: null, res: 'Publicarla', b: b }); }
function ppuCierra_(c, J, por) { rbSet_(c, { estado: 'tokko', tkT: new Date().toISOString(), tkPor: por, tkOk: true, tkMal: [], pasa: null, choque: null, log: J.edLog(c), foto0: (((c.b || {}).fotos || [])[0] || {}).th || '' }); }
function ppuMira_() {
  var conf = doc_(pedir_(base_() + 'ajustes/gestion')), key = String(conf.tokkoKey || '').trim(); if (!key) return 0;
  var R = ppuPide_(key), ya = new Date().toISOString(), en = {}, por = {}, J = rbComun_('', conf), nue = [], quedan = 0; R.L.forEach(function (p) { if (+p.status === 1) en[p.id] = p; });
  var A = buscar_('cargas', [['ppu', '=', 'si']]).filter(function (c) { return c.estado !== 'tokko'; }); A.forEach(function (c) { por[c.ed] = c; });
  A.forEach(function (c) {   /* las que ya no están esperando */
    if (en[c.ed] || (c.estado !== 'revision' && c.estado !== 'observada')) { quedan++; return; } var j = null; try { j = rbFicha_(c.ed); } catch (e) { if (!/no entrega/.test(e.message)) { quedan++; return; } }
    if (j && +j.status === 2) { ppuCierra_(c, J, 'Tokko, a mano'); console.log('Para aprobar: ' + J.edTitulo(c) + ' se publicó en Tokko'); } else if (j && +j.status === 1 && c.estado === 'observada') quedan++; else { pedir_(base_() + 'cargas/' + c.id, { method: 'delete' }); console.log('Para aprobar: ' + J.edTitulo(c) + ' ya no está marcada'); }
  });
  var T = Object.keys(en), falta = T.filter(function (t) { return !por[t]; }), otros = {}; if (falta.length) ['revision', 'aprobada', 'observada'].forEach(function (e) { buscar_('cargas', [['estado', '=', e]]).forEach(function (c) { if (+c.ed) otros[c.ed] = 1; }); });
  T.forEach(function (t) {
    var p = en[t], c = por[t], f; if (c) {
      if (c.mod === String(p.deleted_at || '') || c.estado === 'aprobada') return; f = J.edDif(c.b, c).some(function (x) { return x.k !== 'est'; }) ? { mod: String(p.deleted_at || '') } : ppuArma_(p, J);   /* si la oficina ya le corrigió algo, eso queda */
      if (c.estado === 'observada') { Object.assign(f, { estado: 'revision', envT: ya, com: 'La corrigió en Tokko.' }); nue.push(c.id); } rbSet_(c, f); return;
    }
    if (otros[t]) return;   /* ya hay un pedido abierto de esa propiedad */
    f = ppuArma_(p, J); Object.assign(f, { ppu: 'si', estado: 'revision', creado: ya, envT: ya, actualizado: ya, creadoPor: (p.producer || {}).name || 'Tokko', docs: [], obs: [], prop: {} });
    var F = {}; Object.keys(f).forEach(function (k) { F[k] = enc_(f[k]); }); pedir_(base_() + 'cargas/ppu' + t, { method: 'patch', payload: JSON.stringify({ fields: F }) }); nue.push('ppu' + t); quedan++; console.log('Para aprobar, desde Tokko: ' + J.edTitulo(f));
  });
  rbAnda_('ppu', { t: ya, n: R.n, s: R.s, p: T.length, q: quedan }); try { ppuArch_(); } catch (e) { console.warn('Archivos de Tokko: ' + e.message); }
  nue.forEach(function (id) { try { avPedido_({ k: 'apr', id: id }); } catch (e) { console.warn('Aviso: ' + e.message); } }); return quedan;
}
/* si no se pudo mirar queda escrito: se ve en la pestaña y al lado de la cuenta conectada */
function ppuVa_() { try { return ppuMira_(); } catch (e) { console.warn('Para aprobar: ' + e.message); rbAnda_('ppuE', { t: new Date().toISOString(), e: String(e.message || '').slice(0, 200) }); return 0; } }
/* ---------- los archivos: de la pestaña Archivos de Tokko a la carpeta de la propiedad ---------- */
function ppuTipo_(n) { n = normTxt_(n).replace(/[_\-.]+/g, ' '); return /\baut|autoriz/.test(n) ? 'aut' : /escrit|titulo|dominio|compraventa/.test(n) ? 'tit' : /\bdnis?\b|documento|cedula|pasaporte/.test(n) ? 'dni' : /plano|mensura/.test(n) ? 'plano' : /reglamento|copropiedad/.test(n) ? 'regl' : /expensa/.test(n) ? 'exp' : /\babl\b|arba|agip|municipal|impuesto|aysa|inmobiliario|edenor|edesur|metrogas|naturgy|servicio|\bluz\b|\bgas\b|\bagua\b/.test(n) ? 'imp' : /poder|suces|declaratoria|divorc|defuncion|matrimonio|acta/.test(n) ? 'otro' : ''; }
function ppuTrae_(f, c) {
  var by = rbBaja_(f.id), n = String(f.name || 'archivo'), x = by.slice(0, 4).map(function (q) { return q & 255; }), m = x[0] === 37 && x[1] === 80 ? 'application/pdf' : x[0] === 255 && x[1] === 216 ? 'image/jpeg' : x[0] === 137 && x[1] === 80 ? 'image/png' : 'application/octet-stream'; if (by.length > PPU_MAX_) throw rbErr_('pesa más de 12 MB');
  var d = 'data:' + m + ';base64,' + Utilities.base64Encode(by), k = Math.ceil(d.length / 900000), id = 'dt' + (+f.id), t = new Date().toISOString();
  for (var i = 0; i < k; i++) pedir_(base_() + 'cararch/' + id + '_' + i, { method: 'patch', payload: JSON.stringify({ fields: { car: enc_('tk' + c.ed), ase: enc_(c.ase || ''), d: enc_(d.slice(i * 900000, (i + 1) * 900000)), i: enc_(i), n: enc_(k), k: enc_('doc'), t: enc_(t) } }) });
  return { id: id, n: k, t: ppuTipo_(n), nom: n.slice(0, 120), kb: Math.max(1, Math.round(by.length / 1024)), f: t, por: 'Tokko', tk: +f.id };
}
/* de todas las que esperan para publicarse y ya tienen ficha: también las que pidió el asesor desde acá */
function ppuArch_() {
  var A = buscar_('cargas', [['estado', '=', 'revision']]).filter(function (c) { return +c.ed && +c.est === 2 && +((c.b || {}).est) !== 2; }).concat(buscar_('cargas', [['ppu', '=', 'si']]).filter(function (c) { return c.estado === 'observada'; })), nv = 0; if (!A.length || !rbSesion_(150000) || !rbTurno_(true)) return 0;
  try {
    A.sort(function (a, b) { return (a.arT ? 1 : 0) - (b.arT ? 1 : 0); }).forEach(function (c) {
      if (rbQueda_() < 30000) return; var j = rbLee_('/multiuploader/main/' + (+c.ed) + '/?type=files&get_files=true', true), L = (Array.isArray(j) ? j : (j || {}).files || []).filter(function (f) { return f && +f.id; }), id = 'tk' + (+c.ed), a = legLee_(id) || {}, D = a.docs || [], ya = {}, no = c.arN || {}, N = [], corta = false; D.forEach(function (x) { if (x.tk) ya[x.tk] = 1; });
      L.forEach(function (f) { if (ya[f.id] || no[f.id] || corta) return; if (rbQueda_() < 25000) { corta = true; return; } if (f.is_link) { no[f.id] = String(f.name || 'un enlace').slice(0, 80); return; } try { N.push(ppuTrae_(f, c)); } catch (e) { if (/^(uso|sesion|red|tiempo)$/.test(e.cod || '')) { corta = true; return; } no[f.id] = String(f.name || 'un archivo').slice(0, 80); console.warn('Archivo de Tokko: ' + e.message); } });
      if (N.length) { var J = rbComun_('', {}); a = legLee_(id) || {}; D = a.docs || []; /* mientras se bajaban pudieron subir otro */ legPon_(id, { tid: +c.ed, ase: a.ase || c.ase || '', dir: a.dir || J.edTitulo(c), docs: D.concat(N), u: new Date().toISOString(), por: 'Juntos Gestión' }); legCola_(id); nv += N.length; }
      var f = {}; if (N.length || !c.arT || JSON.stringify(no) !== JSON.stringify(c.arN || {})) { f.arT = corta && !c.arT ? '' : new Date().toISOString(); f.arN = no; f.arC = D.concat(N).length; } if (N.length && c.arT && c.estado === 'observada') Object.assign(f, { estado: 'revision', envT: new Date().toISOString(), com: N.length === 1 ? 'Sumó un archivo en Tokko.' : 'Sumó ' + N.length + ' archivos en Tokko.' });
      if (Object.keys(f).length) { rbSet_(c, f); if (f.estado) try { avPedido_({ k: 'apr', id: c.id }); } catch (e) {} }
    });
  } finally { rbGuardaCk_(); rbTurno_(false); } if (nv) console.log('Archivos de Tokko traídos: ' + nv); return nv;
}
/* ---------- la oficina pide una corrección: al asesor le llega por mail, una vez por cada pedido ---------- */
function ppuObs_(id) {
  if (!/^[\w-]{1,60}$/.test(String(id || ''))) return false; var c = doc_(pedir_(base_() + 'cargas/' + id)); c.id = id; var o = (c.obs || []).slice(-1)[0]; if (c.estado !== 'observada' || !o || !o.x || c.obsM === o.t) return false;
  var m = mailDe_(c.ase), d = rbComun_('', {}).edTitulo(c), n = String(asesor_(c.ase).apodo || asesor_(c.ase).nombre || '').split(' ')[0]; if (!/@/.test(m)) return false; rbSet_(c, { obsM: o.t });
  MailApp.sendEmail({ to: m, name: 'Juntos Gestión', subject: 'Falta algo para publicar ' + d, body: 'Hola' + (n ? ', ' + n : '') + ':\n\nPara publicar ' + d + ' hace falta esto:\n\n' + o.x + '\n\n' + (c.ppu ? 'Lo podés corregir en Juntos Gestión, en Mis captaciones, o directamente en Tokko: en los dos casos vuelve sola a la oficina.' : 'Corregilo en Juntos Gestión, en Mis captaciones, y volvé a enviarla.') + '\n' + LINK_PLATAFORMA }); return true;
}
/* aprobada con una observación: queda como advertencia en la captación. En una nueva, recién ahora se sabe su número */
function ppuAdv_(c, tid, dir) { if (!c.advA || !+tid) return; pedir_(base_() + 'avisos/adv' + c.id, { method: 'patch', payload: JSON.stringify({ fields: { tid: enc_(String(tid)), txt: enc_(String(c.advA)), dir: enc_(dir || ''), fecha: enc_(new Date().toISOString()), autor: enc_(c.aprPor || ''), resuelto: enc_(false) } }) }); }
/* ---------- la etiqueta: al publicarla se le saca, como se hacía a mano ---------- */
function ppuEti_(tid) { var L = []; nodos_(arbol_(rbLee_('/property/' + (+tid) + '/')), function (n) { return n.t === 'li' && /^custome_tag_\d+$/.test(n.a.id || ''); }).forEach(function (n) { var i = nodos_(n, function (x) { return x.t === 'input'; })[0]; if (i && 'checked' in i.a) L.push(+n.a.id.slice(12)); }); return L; }
/* devuelve lo que quedó para hacer a mano: nada, si salió bien. Tokko contesta que sí aunque no cambie nada, por eso se vuelve a mirar después de cada intento */
function ppuSaca_(tid) {
  var L = ppuEti_(tid); if (L.indexOf(PPU_) < 0) return ''; var Q = L.filter(function (x) { return x !== PPU_; }), v = Q.join(','), u = '/property/' + (+tid) + '/set_search_tags_for_property', P = [[u + '?taglist=' + v], [u + '?tags=' + v], [u, { method: 'post', payload: { taglist: v } }]], X = {}, i, D;
  P.forEach(function (p) { X[p[0]] = 1; }); ED_ = { id: +tid, X: X, R: [], mia: {}, borra: {} };
  try {
    for (i = 0; i < P.length; i++) {
      try { rbEscribeED_(P[i][0], P[i][1]); } catch (e) { if (/^(uso|sesion|red|tiempo|candado)$/.test(e.cod || '')) throw e; }
      D = ppuEti_(tid); if (D.indexOf(PPU_) < 0) { console.log('«Para Publicar» sacada, forma ' + (i + 1)); return Q.every(function (x) { return D.indexOf(x) >= 0; }) ? '' : 'volver a tildarle las otras etiquetas'; }
    }
  } finally { ED_ = null; } return 'sacarle «Para Publicar»';
}
