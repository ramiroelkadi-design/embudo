  /* ===================== Las partes de cada operación, una sola vez, y los documentos en Word =====================
     Quién vende y quién compra se cargan en la reserva: a mano o con una foto del DNI, que se lee y no se guarda. Con eso salen los documentos. */
  ICONS.word = '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v5h6"/><path d="m8 13 1.5 5L12 13l2.5 5L16 13"/>'; ICONS.idcard = '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="11" r="2"/><path d="M5 16c.6-1.6 1.7-2.4 3-2.4s2.4.8 3 2.4M14 10h5M14 14h4"/>';
  var PAR_EC = ['', 'soltero/a', 'casado/a en primeras nupcias', 'casado/a en segundas nupcias', 'divorciado/a', 'viudo/a', 'en unión convivencial'];
  function esAlq(r) { return !!r.operacion && r.operacion !== 'venta'; }
  function parTit(r, k) { return k === 'v' ? (esAlq(r) ? 'Propietario (locador)' : 'Quién vende') : esAlq(r) ? 'Inquilino' : 'Quién compra'; }
  function partesDe(r, k) { var P = r.partes || (r.reservaId && (gGet('reservas', r.reservaId) || {}).partes) || {}; return P[k] || []; }
  function dniFmt(d) { d = String(d || '').replace(/\D/g, ''); return d ? fmtN(+d) : ''; }
  function cuitFmt(c) { c = String(c || '').replace(/\D/g, ''); return c.length === 11 ? c.slice(0, 2) + '-' + c.slice(2, 10) + '-' + c.slice(10) : c; }
  /* el último número del CUIT sale de los otros diez: si no coincide, hay uno mal leído */
  function cuitMal(c) { c = String(c || '').replace(/\D/g, ''); if (!c) return false; if (c.length !== 11) return true; var P = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2], s = P.reduce(function (a, p, i) { return a + p * +c[i]; }, 0), v = 11 - s % 11; v = v === 11 ? 0 : v === 10 ? 9 : v; return v !== +c[10]; }
  function parAviso(x) { var d = String(x.dni || '').replace(/\D/g, ''), c = String(x.cuit || '').replace(/\D/g, ''); return cuitMal(c) ? 'Revisá el CUIT: no cierra' : c && d && c.slice(2, 10).replace(/^0/, '') !== d.replace(/^0/, '') ? 'El CUIT no coincide con el DNI' : ''; }
  /* «Juan Pérez, argentino, DNI 12.345.678, CUIT 20-…, soltero, con domicilio en …» */
  function parTexto(x) { return [x.n, x.nac, x.dni ? 'DNI ' + dniFmt(x.dni) : '', x.cuit ? 'CUIT/CUIL ' + cuitFmt(x.cuit) : '', x.fn ? 'nacido/a el ' + dmy(x.fn) : '', x.ec, x.dom ? 'con domicilio en ' + x.dom : ''].filter(Boolean).join(', '); }

  var DNI_PIDE = 'Son fotos de documentos de identidad (DNI argentino, frente o dorso, o pasaporte). Devolvé SOLO un JSON, sin texto antes ni después: {"personas":[{"nombre":"Nombre y apellido, con mayúscula inicial","dni":"solo números","cuil":"solo números","nacimiento":"AAAA-MM-DD","nacionalidad":"en minúscula: argentino, argentina…","domicilio":"calle, número, piso, localidad y provincia"}]}. El frente y el dorso de la misma persona van juntos en una sola. Lo que no se lea bien dejalo vacío: no lo inventes.';
  async function dniLee(files) {
    if (!aiOK()) { aiNeed(); return []; } var done = tasBusy('Leyendo el documento…'), P = [];
    try {
      for (var i = 0; i < Math.min(files.length, 6); i++) { if (/pdf/.test(files[i].type)) P.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: await fileB64(files[i]) } }); else { var d = await imgCompress(files[i], 1700, 0.85); P.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: d.split(',')[1] } }); } }
      P.push({ type: 'text', text: DNI_PIDE }); var tx = await aiRun(P, null), a = tx.indexOf('{'), b = tx.lastIndexOf('}'), j = JSON.parse(tx.slice(a, b + 1)); done();
      var L = (j.personas || []).map(function (p) { return { n: String(p.nombre || '').trim(), dni: String(p.dni || '').replace(/\D/g, ''), cuit: String(p.cuil || '').replace(/\D/g, ''), fn: /^\d{4}-\d\d-\d\d$/.test(p.nacimiento || '') ? p.nacimiento : '', nac: String(p.nacionalidad || '').trim(), dom: String(p.domicilio || '').trim() }; }).filter(function (p) { return p.n || p.dni; }); if (!L.length) toast('No se llegó a leer. Probá con una foto más de cerca, sin reflejos.', { kind: 'error' }); return L;
    } catch (e) { done(); toast('No se pudo leer: ' + ((e && e.message) || 'probá con otra foto') + '.', { kind: 'error' }); return []; }
  }
  function dniElige(cb) { var f = el('input', { type: 'file', accept: 'image/*,application/pdf', multiple: true, hidden: true }); document.body.append(f); f.addEventListener('change', function () { var F = Array.prototype.slice.call(f.files || []); f.remove(); if (F.length) dniLee(F).then(cb); }); f.click(); }
  async function parForm(tit, x) {
    x = x || {}; function i(v, a) { return el('input', Object.assign({ type: 'text', value: v || '' }, a || {})); }
    var n = i(x.n), dni = i(dniFmt(x.dni), { inputmode: 'numeric' }), cu = i(cuitFmt(x.cuit), { inputmode: 'numeric' }), nac = i(x.nac, { placeholder: 'argentino, argentina…' }), fn = i(x.fn, { type: 'date' }), ec = el('select', {}, PAR_EC.map(function (o) { return el('option', { value: o, text: o || 'Elegí…' }); })), dom = i(x.dom), t = i(x.t, { type: 'tel' }), m = i(x.m, { type: 'email' }), av = el('p', { class: 'hint err', hidden: true }); if (x.ec && PAR_EC.indexOf(x.ec) < 0) ec.append(el('option', { value: x.ec, text: x.ec })); ec.value = x.ec || '';
    function dato() { return { n: n.value.trim(), dni: dni.value.replace(/\D/g, ''), cuit: cu.value.replace(/\D/g, ''), nac: nac.value.trim(), fn: fn.value, ec: ec.value, dom: dom.value.trim(), t: t.value.trim(), m: m.value.trim() }; }
    function mira() { var a = parAviso(dato()); av.textContent = a; av.hidden = !a; } [dni, cu].forEach(function (q) { q.addEventListener('change', mira); }); mira();
    var foto = el('button', { type: 'button', class: 'btn', onclick: function () { dniElige(function (L) { var p = L[0]; if (!p) { parForm(tit, Object.assign({}, x, dato())).then(res); return; } parForm(tit, Object.assign({}, x, Object.fromEntries(Object.entries(dato()).filter(function (e) { return e[1]; })), Object.fromEntries(Object.entries(p).filter(function (e) { return e[1]; })))).then(res); }); } }, icon('camera', 16), 'Completar con una foto del DNI'), res, pr = new Promise(function (ok) { res = ok; });
    showModal(tit, el('div', { class: 'field' }, el('div', {}, foto), fld('Nombre y apellido', n), el('div', { class: 'grid' }, fld('DNI', dni), fld('CUIT o CUIL', cu)), av, el('div', { class: 'grid' }, fld('Nacionalidad', nac), fld('Nacimiento', fn)), fld('Estado civil', ec), fld('Domicilio', dom), el('div', { class: 'grid' }, fld('Teléfono', t), fld('Mail', m)), el('p', { class: 'sm', text: 'La foto se lee y no se guarda.' })),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal('no'); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { if (!n.value.trim()) { n.focus(); return; } closeModal('si'); } })]).then(function (r) { if (r === 'si') res(dato()); else if (r === 'no' || r == null) setTimeout(function () { res(null); }, r === 'no' ? 0 : 3e5); });
    return pr;
  }
  /* quién vende o quién compra: se cargan una vez, a mano o con la foto del DNI, y sirven para todos los documentos.
     pon(lista) los guarda; vuelve() deja la pantalla como estaba si se cancela; falta(persona) dice qué le falta para el documento que se está haciendo */
  function parLado(r, k, pon, vuelve, falta, antes) {
    var L = partesDe(r, k), tid = r.tokko && (r.tokko.id != null ? r.tokko.id : r.tokko), sug = k === 'v' && !L.length && tid ? duenoDe('', tid) || duenoDe(((r.lados || {}).v || {}).ase || (r.tokko || {}).ase || '', tid) : null;
    function ab(x, fn) { return function () { Promise.resolve(antes && antes()).then(function () { return parForm(parTit(r, k), x); }).then(function (v) { if (v) fn(v); else if (vuelve) vuelve(); }); }; }
    return el('div', { class: 'par-l' }, el('b', { class: 'par-h', text: parTit(r, k) }), L.map(function (x, i) {
      var av = parAviso(x), f = falta ? falta(x) : ''; return el('div', { class: 'par-p' }, el('div', {}, el('b', { text: x.n || 'Sin nombre' }), el('span', { class: 'sm', text: [x.dni ? 'DNI ' + dniFmt(x.dni) : '', x.t].filter(Boolean).join(' · ') || (falta ? '' : 'Falta el DNI') }), f ? el('span', { class: 'sm fal', text: f }) : null, av ? el('span', { class: 'sm warn', text: av }) : null), el('button', { type: 'button', class: 'btn sm-btn', text: f ? 'Completar' : 'Ver', onclick: ab(x, function (v) { pon(L.map(function (y, j) { return j === i ? v : y; })); }) }), moreBtn([{ label: 'Copiar sus datos', fn: function () { copyText(parTexto(x)); } }, { label: 'Quitar', danger: true, fn: function () { pon(L.filter(function (y, j) { return j !== i; })); } }]));
    }), el('div', { class: 'row-wrap' }, el('button', { type: 'button', class: 'btn sm-btn', onclick: function () { Promise.resolve(antes && antes()).then(function () { dniElige(function (P) { if (P.length) { pon(L.concat(P)); toast(P.length === 1 ? 'Listo: ' + P[0].n + '. Revisá los datos.' : P.length + ' personas agregadas. Revisá los datos.'); } else if (vuelve) vuelve(); }); }); } }, icon('camera', 15), 'Foto del DNI'), el('button', { type: 'button', class: 'btn sm-btn ghost', text: L.length ? 'Agregar otra persona' : 'Cargar a mano', onclick: ab({}, function (v) { pon(L.concat([v])); }) }), sug && sug.n ? el('button', { type: 'button', class: 'btn sm-btn ghost', text: 'Traer a ' + sug.n, onclick: function () { pon([{ n: sug.n, t: sug.t || '', m: sug.m || '', dni: '', cuit: '', nac: '', fn: '', ec: '', dom: '' }]); } }) : null));
  }
  /* la sección dentro de la reserva o del cierre */
  function parSec(d, set) {
    function pon(k) { return function (L) { var P = Object.assign({}, d.partes || (d.reservaId && (gGet('reservas', d.reservaId) || {}).partes) || {}); P[k] = L; set({ partes: P }); gFill(); }; }
    return sect('Las partes', [el('div', { class: 'par-g' }, parLado(d, 'v', pon('v')), parLado(d, 'c', pon('c')))], { right: d.id ? el('button', { type: 'button', class: 'btn sm-btn', onclick: function () { docModal(d); } }, icon('papel', 15), 'Documentos') : null });
  }

  /* ----- zip y Word, sin librerías: alcanza para llenar un modelo y para escribir uno simple ----- */
  var _crc = null; function crc32(u) { if (!_crc) { _crc = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; _crc[n] = c >>> 0; } } var x = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) x = _crc[(x ^ u[i]) & 255] ^ (x >>> 8); return (x ^ 0xFFFFFFFF) >>> 0; }
  async function zipLee(buf) {
    var u = new Uint8Array(buf), v = new DataView(buf), e = u.length - 22, F = {}, T = new TextDecoder(); while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('no es un Word (.docx)');
    var n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true);
    for (var i = 0; i < n; i++) { var met = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true), ln = v.getUint16(p + 28, true), lx = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), o = v.getUint32(p + 42, true), nom = T.decode(u.subarray(p + 46, p + 46 + ln)), ini = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), d = u.slice(ini, ini + tam); if (met === 8) d = new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); F[nom] = d; p += 46 + ln + lx + lc; }
    return F;
  }
  /* con compresión, si el navegador la tiene: un Word pesa casi la mitad */
  async function zipAprieta(F) {
    var K = {}, E = new TextEncoder(); if (typeof CompressionStream !== 'undefined') for (var n in F) if (!/\.(jpe?g|png|gif|docx)$/i.test(n)) { var d = typeof F[n] === 'string' ? E.encode(F[n]) : F[n], z = new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); if (z.length < d.length) K[n] = z; } return zipHace(F, K);
  }
  function zipHace(F, K) {
    var P = [], C = [], o = 0, E = new TextEncoder(), N = Object.keys(F); function h(n, L) { var b = new Uint8Array(n), v = new DataView(b.buffer), p = 0; L.forEach(function (x) { if (x[0] === 4) v.setUint32(p, x[1], true); else v.setUint16(p, x[1], true); p += x[0]; }); return b; }
    N.forEach(function (n) { var d = typeof F[n] === 'string' ? E.encode(F[n]) : F[n], nb = E.encode(n), c = crc32(d), lar = d.length, k = K && K[n], met = k ? 8 : 0; if (k) d = k; P.push(h(30, [[4, 0x04034b50], [2, 20], [2, 0x800], [2, met], [2, 0], [2, 0x21], [4, c], [4, d.length], [4, lar], [2, nb.length], [2, 0]]), nb, d); C.push(h(46, [[4, 0x02014b50], [2, 20], [2, 20], [2, 0x800], [2, met], [2, 0], [2, 0x21], [4, c], [4, d.length], [4, lar], [2, nb.length], [2, 0], [2, 0], [2, 0], [2, 0], [4, 0], [4, o]]), nb); o += 30 + nb.length + d.length; });
    var t = C.reduce(function (s, x) { return s + x.length; }, 0); return new Blob(P.concat(C, [h(22, [[4, 0x06054b50], [2, 0], [2, 0], [2, N.length], [2, N.length], [4, t], [4, o], [2, 0]])]), { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
  var WNS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  function docxPartes(F) { return Object.keys(F).filter(function (n) { return /^word\/(document|header\d*|footer\d*|footnotes)\.xml$/.test(n); }); }
  /* un Word nuevo: L es una lista de párrafos { t, b: negrita, s: tamaño, al: alineación, e: espacio después } o { f: [[rótulo, dato], …] } */
  function docxNuevo(L) {
    function esc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); } function r(t, b, s) { return '<w:r><w:rPr>' + (b ? '<w:b/>' : '') + '<w:sz w:val="' + (s || 11) * 2 + '"/></w:rPr><w:t xml:space="preserve">' + esc(t) + '</w:t></w:r>'; }
    var c = L.map(function (p) {
      if (p.f) return '<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders><w:insideH w:val="single" w:sz="4" w:color="D9DFEA"/><w:bottom w:val="single" w:sz="4" w:color="D9DFEA"/></w:tblBorders><w:tblCellMar><w:top w:w="70" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr>' + p.f.map(function (q) { return '<w:tr><w:tc><w:tcPr><w:tcW w:w="1500" w:type="pct"/></w:tcPr><w:p>' + r(q[0], false, 10) + '</w:p></w:tc><w:tc><w:tcPr><w:tcW w:w="3500" w:type="pct"/></w:tcPr><w:p>' + r(q[1], true, 11) + '</w:p></w:tc></w:tr>'; }).join('') + '</w:tbl><w:p/>';
      return '<w:p><w:pPr><w:spacing w:after="' + (p.e == null ? 160 : p.e) + '" w:line="' + (p.al === 'both' ? 320 : 276) + '" w:lineRule="auto"/>' + (p.al ? '<w:jc w:val="' + p.al + '"/>' : '') + '</w:pPr>' + r(p.t, p.b, p.s) + '</w:p>';
    }).join('');
    return zipHace({ '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
      '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
      'word/_rels/document.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
      'word/styles.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="' + WNS + '"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="22"/><w:lang w:val="es-AR"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>',
      'word/document.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="' + WNS + '"><w:body>' + c + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1300" w:right="1300" w:bottom="1300" w:left="1300" w:header="700" w:footer="700" w:gutter="0"/></w:sectPr></w:body></w:document>' });
  }

  /* ----- los datos que puede llevar un modelo ----- */
  function monTx(n, m) { return n == null || n === '' ? '' : (m || 'U$S') + ' ' + fmtN(Math.round(n)); } function monLt(n, m) { return n == null || n === '' ? '' : monLetras(m || 'U$S') + ' ' + numLetras(n); }
  function docDatos(r) {
    var p = rPagos(r)[0] || {}, L = rLados(r), hoy = todayStr(), V = partesDe(r, 'v'), C = partesDe(r, 'c'), MES = MESES, f = function (d) { return d ? (+d.slice(8, 10)) + ' de ' + MES[+d.slice(5, 7) - 1] + ' de ' + d.slice(0, 4) : ''; }, D = {}; function une(P) { return P.map(parTexto).join('; y '); }
    function quien(k, P) { var x = P[0] || {}; D[k] = P.map(function (y) { return y.n; }).filter(Boolean).join(' y '); D[k + ' dni'] = dniFmt(x.dni); D[k + ' cuit'] = cuitFmt(x.cuit); D[k + ' domicilio'] = x.dom || ''; D[k + ' nacionalidad'] = x.nac || ''; D[k + ' estado civil'] = x.ec || ''; D[k + ' nacimiento'] = x.fn ? dmy(x.fn) : ''; D[k + ' telefono'] = x.t || ''; D[k + ' mail'] = x.m || ''; D[k + ' completo'] = une(P); }
    quien('vendedor', V); quien('comprador', C); D.locador = D.propietario = D.vendedor; D['locador completo'] = D['propietario completo'] = D['vendedor completo']; D.locatario = D.inquilino = D.oferente = D.comprador; D['locatario completo'] = D['oferente completo'] = D['comprador completo'];
    D.fecha = f(hoy); D['fecha corta'] = dmy(hoy); D.direccion = r.propiedad || ''; D.localidad = r.localidad || ''; D.precio = monTx(r.precio, r.precioMon); D['precio en letras'] = monLt(r.precio, r.precioMon); D.reserva = monTx(p.monto, p.moneda); D['reserva en letras'] = monLt(p.monto, p.moneda); D['medio de pago'] = p.medio || ''; D['fecha de reserva'] = f(String(r.fecha || '').slice(0, 10)); D['fecha de firma'] = f(String(r.fechaFirma || '').slice(0, 10)); D['hora de firma'] = r.horaFirma || ''; D['lugar de firma'] = r.lugarFirma || ''; D['forma de pago'] = r.pago || '';
    D['comision vendedor'] = L.v && L.v.pct != null ? pctTxt(L.v.pct) : ''; D['comision comprador'] = L.c && L.c.pct != null ? pctTxt(L.c.pct) : ''; D.asesor = aseNames(r.asesorIds); D.inmobiliaria = gConf.razon || ''; D['domicilio inmobiliaria'] = gConf.domicilio || ''; return D;
  }
  function docClave(k) { return norm(k).replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function docNom(t) { return String(t || 'documento').replace(/[^\wáéíóúñüÁÉÍÓÚÑÜ .-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90); }
  function reciboWord(r, i) { saveFile(docNom('Recibo ' + (r.propiedad || '')) + '.docx', reciboDoc(r, i)); }
  function reciboDoc(r, i) {
    var p = rPagos(r)[i], C = partesDe(r, 'c'), con = p.tipo === 'refuerzo' ? 'refuerzo de la reserva' : 'reserva', quien = C.length ? C.map(parTexto).join('; y ') : (r.oferente && r.oferente.nombre) || '................................................';
    return docxNuevo([{ t: gConf.razon || 'Coldwell Banker Juntos', b: true, s: 14, e: 20 }, { t: gConf.domicilio || '', s: 10, e: 360 }, { t: 'Recibo N.º ' + receiptNro(r, i, 'recepcion'), b: true, s: 13, e: 80 }, { t: 'Olivos, ' + docDatos(r).fecha, e: 280 },
      { t: 'Recibimos de ' + quien + ' la suma de ' + monTx(p.monto, p.moneda) + ' (' + monLt(p.monto, p.moneda) + ')' + (p.medio ? ', en ' + (p.medio === 'efectivo' ? 'efectivo' : p.medio) : '') + ', en concepto de ' + con + ' de la propiedad ubicada en ' + (r.propiedad || '........................') + (r.localidad ? ', ' + r.localidad : '') + '.', al: 'both', e: 240 }, { t: gConf.legal || '', al: 'both', s: 10, e: 900 }, { t: '..........................................', e: 20 }, { t: 'Firma y aclaración', s: 10 }]);
  }
  /* lo que hace falta para hacer la factura: a quién, por qué y cuánto */
  function facturaDatos(r) {
    var k = rCom(r), L = rLados(r), out = [], c = r.cierreId && gGet('cierres', r.cierreId); ['v', 'c'].forEach(function (s) { var lado = L[s] || {}; if (!lado.nos || !lado.pct || !r.precio) return; var m = r.precio * lado.pct, P = partesDe(r, s); out.push({ s: s, P: P, imp: m, mon: r.precioMon || 'U$S', pct: lado.pct }); }); return out;
  }
  function facturaWord(r) { saveFile(docNom('Datos para facturar ' + (r.propiedad || '')) + '.docx', facturaDoc(r)); }
  function facturaDoc(r) {
    var F = facturaDatos(r), L = [{ t: 'Datos para facturar', b: true, s: 15, e: 60 }, { t: (r.propiedad || '') + (r.localidad ? ', ' + r.localidad : ''), e: 260 }];
    F.forEach(function (x) { L.push({ t: parTit(r, x.s), b: true, s: 12, e: 80 }); (x.P.length ? x.P : [{}]).forEach(function (p) { L.push({ f: [['Cliente', p.n || 'Falta cargarlo'], ['CUIT o DNI', p.cuit ? cuitFmt(p.cuit) : p.dni ? dniFmt(p.dni) : 'Falta'], ['Domicilio', p.dom || 'Falta'], ['Mail', p.m || '-']] }); }); L.push({ f: [['Concepto', 'Honorarios por intermediación en la ' + (esAlq(r) ? 'locación' : 'compraventa') + ' de ' + (r.propiedad || '')], ['Importe', monTx(x.imp, x.mon) + ' (' + pctTxt(x.pct) + ' de ' + monTx(r.precio, r.precioMon) + ')'], ['Entre cuántos', x.P.length > 1 ? x.P.length + ' personas: definir si va una factura o una a cada una' : 'Una factura']] }); });
    return docxNuevo(L);
  }
