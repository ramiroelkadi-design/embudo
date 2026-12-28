  /* ===================== Base de relaciones: sumar contactos =====================
     De a uno, desde el teléfono, de un archivo (.vcf, .csv o .xlsx), pegando una lista o con la gente que ya está en la plataforma. Todo pasa por la
     misma pantalla: se eligen, se marca qué tan cerca están y los que ya estaban no se repiten. */
  function relPicker() { return !!(navigator.contacts && navigator.contacts.select && window.isSecureContext); }
  function relSumar() {
    if (!relPuede()) return; var sug = relSug(), pk = relPicker(), mov = esMovil();
    function it(ic, t, s, fn, on) { return el('button', { type: 'button', class: 'rel-op' + (on ? ' on' : ''), onclick: fn }, el('span', { class: 'dia-i' }, icon(ic, 18)), el('span', {}, el('b', { text: t }), el('span', { class: 'sm', text: s }))); }
    showModal('Sumar contactos', el('div', { class: 'rel-ops' },
      pk ? it('phone', 'Elegir de mi teléfono', 'Se abre tu agenda y tildás a los que quieras.', relDelTel, 1) : null,
      it('user', 'Cargar uno', 'Con el nombre y el celular alcanza.', function () { relForm(null); }, !pk),
      sug.length ? it('inbox', 'Traer de la plataforma', (sug.length === 1 ? 'Hay 1 persona' : 'Hay ' + sug.length + ' personas') + ' en tus consultas, propietarios y operaciones.', function () { relSugVer(); }) : null,
      it('file', 'Subir un archivo', 'Contactos del iPhone o de Google, o una planilla de Excel.', relArchivo),
      it('edit', 'Pegar una lista', 'Un renglón por persona: nombre y teléfono.', relPega),
      pk ? null : el('p', { class: 'sm rel-tip' }, mov && esIos() ? 'En el iPhone: abrí Contactos, tocá «Listas», mantené apretada «Todos», elegí «Exportar» y guardalo en Archivos. Después subilo acá.' : 'Lo más rápido es desde un celular Android: entrá a la plataforma desde el teléfono y tocá «Elegir de mi teléfono».')),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Cerrar', onclick: function () { closeModal(null); } })]);
  }
  async function relDelTel() {
    if (!relPuede()) return; var L; try { L = await navigator.contacts.select(['name', 'tel', 'email'], { multiple: true }); } catch (e) { toast('No se pudo abrir la agenda del teléfono. Probá de nuevo o subí un archivo.', { kind: 'error' }); return; }
    L = (L || []).map(function (x) { var T = (x.tel || []).filter(Boolean); return { n: (x.name || [])[0] || '', t: T[0] || '', t2: relTelK(T[1]) !== relTelK(T[0]) ? T[1] || '' : '', m: (x.email || [])[0] || '', o: 'tel' }; }); if (L.length) relRevisa(L, { t: 'De tu teléfono' });
  }

  /* ---------- la gente que ya está en la plataforma ---------- */
  function relSug() {
    if (!relListo() || !aseLive()) return []; var k = [REL.v, CONS.v, LLA.v, G.prelistings.length, G.actividad.length].join('|'); if (REL.sk === k) return REL.SG;
    var aid = REL.aid, T = {}, no = tkJson(REL.M.no || '{}'), V = {}, L = [], P = (window.ASE_MODE || {}).portal || {}; relTodos().forEach(function (c) { [relTelK(c.t), relTelK(c.t2), c.m ? 'm:' + c.m.toLowerCase() : ''].forEach(function (x) { if (x) T[x] = 1; }); });
    function pon(x) {
      x.n = relNombre(x.n); if (!x.n || !pri(x.n) || !(relTelK(x.t) || x.m)) return; var q = relK(x), m = x.m ? 'm:' + x.m.toLowerCase() : ''; if (T[q] || T[m] || no[q]) return; var y = V[q] || (m && V[m]);
      if (y) { ['t', 'm', 'd', 'z', 'cu', 'an', 'at'].forEach(function (f) { if (!y[f] && x[f]) y[f] = x[f]; }); return; } V[q] = x; if (m) V[m] = x; L.push(x);
    }
    (P.cli || []).forEach(function (x) { pon({ n: x.n, t: x.t, m: x.m, cu: x.cu, an: x.f, at: dirCorta(x.d || ''), g: 'cli', c: 'ce', z: x.z || '', vi: x.k === 'c' ? (x.al ? 'a' : 'd') : '', o: 'ope', s: (x.k === 'v' ? (x.al ? 'Alquiló ' : 'Vendió ') : x.al ? 'Alquiló ' : 'Compró ') + dirCorta(x.d || '') }); });
    try { var J = propiJ(aid), D = diaDe(aid).due || {}; Object.keys(Object.assign({}, J, D)).forEach(function (tid) { var x = D[tid] && (D[tid].t || D[tid].m) ? D[tid] : J[tid], p = capPorTid(tid); if (x) pon({ n: x.n, t: x.t, m: x.m, d: p ? dirCorta(p.dir || p.titulo || '') : '', z: p ? p.loc : '', g: 'pro', c: 'co', o: 'due', s: 'Propietario' + (p ? ' de ' + dirCorta(p.dir || p.titulo || '') : '') }); }); } catch (e) {}
    try { opoRows(aid).forEach(function (o) { if (o.etapa === 'baja' || vinC(o)) return; pon({ n: o.quien, t: o.tel, d: o.lado === 'v' ? o.r.dir || '' : '', z: o.lado === 'v' ? o.r.loc || '' : '', g: o.lado === 'v' ? 'pro' : 'bus', c: 'co', q: [o.lado === 'v' ? (o.op === 'alquiler' ? 'r' : 'v') : o.op === 'alquiler' ? 'a' : 'c'], o: 'opo', s: o.lado === 'v' ? 'Propietario' + (o.r.dir ? ' de ' + dirCorta(o.r.dir) : '') : 'Busca ' + (o.op === 'alquiler' ? 'alquilar' : 'comprar') }); }); } catch (e) {}
    try { G.actividad.forEach(function (v) { if (v.ase === aid && v.tipo === 'visita' && v.tel) pon({ n: v.quien, t: v.tel, g: 'bus', c: 'le', o: 'con', s: 'Visitó ' + (v.prop || 'una propiedad') }); }); } catch (e) {}
    try { consDeAse(aid).forEach(function (x) { if (segFin(x)) return; var ve = x.quiere === 'vende', al = /alq|temp/i.test(x.op || ''); pon({ n: consNombre(x), t: x.t, m: x.m, z: x.z && !/^gba|capital/i.test(x.z) ? x.z : '', g: ve ? 'pro' : 'bus', c: 'le', q: ve ? ['v'] : [al ? 'a' : 'c'], o: 'con', s: x.d ? 'Consultó por ' + dirPub(x.d) : x.lla ? 'Llamó a la oficina' : 'Consultó' }); }); } catch (e) {}
    REL.sk = k; return (REL.SG = L);
  }
  function relSugCaja(L) {
    var n = L.length, o = {}; L.forEach(function (x) { o[x.o] = (o[x.o] || 0) + 1; });
    return el('div', { class: 'tk-act rel-sg' }, el('span', { class: 'dia-i t-m' }, icon('users', 18)), el('div', {}, el('b', { text: n === 1 ? 'Hay 1 persona que no está en tu base' : 'Hay ' + n + ' personas que no están en tu base' }), el('span', { class: 'sm', text: cap(relTx([o.ope ? (o.ope === 1 ? '1 cliente' : o.ope + ' clientes') : '', o.due ? (o.due === 1 ? '1 propietario' : o.due + ' propietarios') : '', o.opo ? o.opo + ' de Oportunidades' : '', o.con ? o.con + ' que consultaron o visitaron' : ''])) + '.' })), el('button', { type: 'button', class: 'btn', text: 'Ver y sumar', onclick: relSugVer }));
  }
  function relSugVer() {
    if (!relPuede()) return; var L = relSug().map(function (x) { return Object.assign({}, x); }); if (!L.length) { toast('No hay nadie nuevo para sumar.'); return; }
    relRevisa(L, { t: 'De la plataforma', s: 'Los que no tildes no te los volvemos a ofrecer.', max: 400, no: function (N) { var no = tkJson(REL.M.no || '{}'); N.forEach(function (x) { no[relK(x)] = 1; }); var K = Object.keys(no); if (K.length > 1500) K.slice(0, K.length - 1500).forEach(function (k) { delete no[k]; }); relMeta({ no: JSON.stringify(no) }); } });
  }

  /* ---------- leer archivos y listas ---------- */
  function relNombre(n) { n = String(n || '').replace(/\s+/g, ' ').replace(/^[\s,;:.\-–|]+|[\s,;:\-–|]+$/g, '').trim().slice(0, 80); if (/^contact(o|a)?$/i.test(n) || /^sin nombre$/i.test(n)) return ''; return n.length > 3 && (n === n.toUpperCase() || n === n.toLowerCase()) ? n.toLowerCase().replace(/(^|[\s'(\-])([a-záéíóúüñ])/g, function (m, a, b) { return a + b.toUpperCase(); }).replace(/ (De|Del|La|Las|Los|Y) /g, function (m) { return m.toLowerCase(); }) : n; }
  function relCumLee(v) { var r = relCumLee0(v), m = r.split('-'); return m.length === 3 && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1 && +m[2] <= 31 ? r : ''; }
  function relCumLee0(v) {
    v = String(v || '').trim(); var m; if ((m = /^(\d{4})-?(\d\d)-?(\d\d)/.exec(v))) return (+m[1] <= 1604 ? '0000' : m[1]) + '-' + m[2] + '-' + m[3]; if ((m = /^--(\d\d)-?(\d\d)/.exec(v))) return '0000-' + m[1] + '-' + m[2];
    if ((m = /^(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?$/.exec(v)) && +m[1] <= 31 && +m[2] <= 31) { if (+m[2] > 12) m = [m[0], m[2], m[1], m[3]]; var y = m[3] ? +m[3] : 0; if (y && y < 100) y += y > 30 ? 1900 : 2000; return pad4(y) + '-' + pad(+m[2]) + '-' + pad(+m[1]); }
    if (/^\d{4,5}$/.test(v) && +v > 3000 && +v < 60000) return new Date(Date.UTC(1899, 11, 30) + +v * 864e5).toISOString().slice(0, 10); return '';
  }
  function pad4(n) { return ('0000' + n).slice(-4); }
  /* el nombre como lo guarda cada programa: «+54 9 11…», «15-5555-5555 (casa)». Se queda con el celular si se sabe cuál es */
  function relMejorTel(T) { T = T.filter(function (x) { return relTelK(x[0]); }); T.sort(function (a, b) { return b[1] - a[1]; }); var a = T[0], b = T.filter(function (x) { return a && relTelK(x[0]) !== relTelK(a[0]); })[0]; return [a ? a[0] : '', b ? b[0] : '']; }
  function relVcf(tx) {
    function qp(s) { try { return decodeURIComponent(s.replace(/%/g, '%25').replace(/=([0-9A-F]{2})/gi, '%$1')); } catch (e) { return s.replace(/=([0-9A-F]{2})/gi, function (m, h) { return String.fromCharCode(parseInt(h, 16)); }); } }
    function par(s) { return s.replace(/\\;/g, '\u0001').split(';').map(function (x) { return x.replace(/\u0001/g, ';'); }); }   /* los campos van separados por «;», salvo los que llevan la barra adelante */
    function lim(s) { return s.replace(/\\n/gi, '\n').replace(/\\([,;:\\])/g, '$1').trim(); }
    var R = tx.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n'), L = [], c = null, i;
    for (i = 0; i < R.length; i++) {
      var r = R[i], p = r.indexOf(':'); if (/^BEGIN:VCARD/i.test(r)) { c = { T: [], M: [] }; continue; }
      if (/^END:VCARD/i.test(r)) { if (c) { var t = relMejorTel(c.T), N = c.N || []; L.push({ n: relNombre(c.fn || [N[1], N[2], N[0]].filter(Boolean).join(' ') || c.org || ''), t: t[0], t2: t[1], m: c.M[0] || '', cu: c.cu || '', z: c.z || '', no: c.no || '', pf: c.pf || '', e: c.cat || [], o: 'arc' }); } c = null; continue; }
      if (!c || p < 0) continue; var cab = r.slice(0, p).toUpperCase(), v = r.slice(p + 1), k = cab.split(';')[0].replace(/^ITEM\d+\./, ''); if (/QUOTED-PRINTABLE/.test(cab)) { while (/=$/.test(v) && i + 1 < R.length) v = v.slice(0, -1) + R[++i]; v = qp(v); }
      if (k === 'FN') c.fn = lim(v); else if (k === 'N') c.N = par(v).map(lim); else if (k === 'TEL') c.T.push([lim(v).replace(/^tel:/i, ''), /CELL|MOBILE|IPHONE/.test(cab) ? 2 : /FAX|PAGER/.test(cab) ? 0 : 1]); else if (k === 'EMAIL') c.M.push(lim(v)); else if (k === 'BDAY') c.cu = relCumLee(v); else if (k === 'ORG') c.org = lim(v.split(';')[0]); else if (k === 'TITLE' || k === 'ROLE') c.pf = c.pf || lim(v).slice(0, 60);
      else if (k === 'ADR') c.z = c.z || lim(par(v)[3] || ''); else if (k === 'NOTE') c.no = lim(v).slice(0, 600); else if (k === 'CATEGORIES') c.cat = v.split(',').map(lim).filter(function (x) { return x && !/^my ?contacts|^starred|^mis contactos|^destacados/i.test(x); }).slice(0, 5);
    }
    return L;
  }
  function relCsvLee(tx) {
    var ca = tx.split(/\r?\n/)[0] || '', S = [',', ';', '\t'].sort(function (a, b) { return ca.split(b).length - ca.split(a).length; })[0], R = [], f = [], v = '', q = false, i;
    for (i = 0; i < tx.length; i++) { var ch = tx.charAt(i); if (q) { if (ch === '"') { if (tx.charAt(i + 1) === '"') { v += '"'; i++; } else q = false; } else v += ch; } else if (ch === '"' && !v) q = true; else if (ch === S) { f.push(v); v = ''; } else if (ch === '\n') { f.push(v.replace(/\r$/, '')); R.push(f); f = []; v = ''; } else v += ch; }
    if (v || f.length) { f.push(v); R.push(f); } return R;
  }
  /* un .xlsx es un zip con las hojas en XML: se toma la hoja con más teléfonos */
  async function relXlsx(buf) {
    var F = await zipLee(buf), T = new TextDecoder(), P = new DOMParser(), S = [], B = null, bn = -1; if (F['xl/sharedStrings.xml']) S = [].map.call(P.parseFromString(T.decode(F['xl/sharedStrings.xml']), 'text/xml').getElementsByTagName('si'), function (x) { return [].map.call(x.getElementsByTagName('t'), function (t) { return t.textContent; }).join(''); });
    Object.keys(F).filter(function (k) { return /^xl\/worksheets\/[^\/]+\.xml$/.test(k); }).sort().forEach(function (k) {
      var R = [].map.call(P.parseFromString(T.decode(F[k]), 'text/xml').getElementsByTagName('row'), function (r) { var o = []; [].forEach.call(r.getElementsByTagName('c'), function (c) { var L = (/^[A-Z]+/.exec(c.getAttribute('r') || '') || [''])[0], j = 0; for (var i = 0; i < L.length; i++) j = j * 26 + L.charCodeAt(i) - 64; j = L ? j - 1 : o.length; var t = c.getAttribute('t'), v = c.getElementsByTagName(t === 'inlineStr' ? 't' : 'v')[0], x = v ? v.textContent : ''; if (t === 's') x = S[+x] || ''; else if (/^-?\d+(\.\d+)?E\+?\d+$/i.test(x)) x = String(Math.round(+x)); o[j] = x; }); for (var q = 0; q < o.length; q++) if (o[q] == null) o[q] = ''; return o; });
      var n = R.filter(function (r) { return r.some(relEsTel); }).length; if (n > bn) { bn = n; B = R; }
    });
    return B || [];
  }
  function relEsTel(x) { x = String(x || '').trim(); var d = x.replace(/\D/g, ''); return d.length >= 8 && d.length <= 14 && /^[+\d][\d\s().\-\/]*$/.test(x); }
  /* de filas a contactos: reconoce las columnas de Google, Outlook, iCloud o de una planilla propia; si no hay títulos, los deduce */
  function relDeFilas(R) {
    R = R.filter(function (r) { return r.some(function (x) { return String(x || '').trim(); }); }); if (!R.length) return [];
    var RX = { n: /^(nombre y apellido|nombre completo|apellido y nombre|full name|display name|name|nombres?|contactos?|cliente|persona|file as)$/, pn: /^(first name|given name|primer nombre)$/, sn: /^(middle name|additional name|segundo nombre)$/, ap: /^(last name|family name|apellidos?)$/, t: /(phone|tel[eé]?f|^tel\b|^cel\b|celular|m[oó]vil|mobile|whats)/, m: /(e-?mail|correo|^mail)/, cu: /(birthday|cumple|nacimiento|fecha nac)/, z: /(city|ciudad|localidad|barrio|^zona)/, no: /^(notes?|notas?|comentarios?|observaci)/, e: /(labels|group membership|etiqueta|categor[ií]a|categories|hobb|^gustos|intereses)/, pf: /(^organization title$|organization 1 - title|^job title$|^occupation$|^profession$|puesto|^cargo$|profesi[oó]n|ocupaci[oó]n|a qu[eé] se dedica|^rubro|^oficio|^trabajo$)/, hi: /^(hijos|tiene hijos)/, vi: /^vivienda/, vc: /^vence el alquiler/, c: /(cercan[ií]a|relaci[oó]n|clasificaci[oó]n|tipo de contacto|nivel)/, g: /^(grupo|segmento|de d[oó]nde)/, or: /(^company$|^empresa$|organization name|organization 1 - name|^organizaci)/ }, NO = /(label|type|tipo|etiqueta)$/, H = -1, M = {}, i;
    for (i = 0; i < Math.min(R.length, 12) && H < 0; i++) { var q = {}, hay = 0; R[i].forEach(function (h, j) { h = norm(h); if (!h || h.length > 40) return; Object.keys(RX).some(function (k) { if ((k === 't' || k === 'm') && NO.test(h)) return false; if (!new RegExp(RX[k].source.normalize('NFD').replace(/[\u0300-\u036f]/g, '')).test(h)) return false; (q[k] = q[k] || []).push([j, h]); hay++; return true; }); }); if (hay >= 2 || (hay && q.n && R[i].filter(Boolean).length === 1)) { H = i; M = q; } }
    var OJ = { hi: relHijosLee, vi: relVivLee, vc: relVcLee }; function de(r, k) { var x = (M[k] || []).map(function (y) { return String(r[y[0]] || '').trim(); }).filter(Boolean)[0] || ''; return x; }
    return R.slice(H + 1).map(function (r) {
      if (H < 0) { var ti = r.findIndex(relEsTel), mi = r.findIndex(function (x) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(x || '').trim()); }), rs = r.filter(function (x, j) { return j !== ti && j !== mi && String(x || '').trim() && !/^\d{1,4}$/.test(String(x).trim()); }); return { n: relNombre(rs[0]), t: ti >= 0 ? String(r[ti]) : '', m: mi >= 0 ? String(r[mi]).trim() : '', c: relCerca(rs.slice(1).join(' ')), o: 'arc' }; }
      var T = relMejorTel((M.t || []).reduce(function (L, y) { String(r[y[0]] || '').split(/ ::: |\s*\/\s*(?=\+?\d{6})/).forEach(function (v) { var ty = String(r[y[0] - 1] || ''); L.push([v, /cel|m[oó]vil|mobile|whats/i.test(y[1] + ' ' + (relEsTel(ty) ? '' : ty)) ? 2 : /fax/i.test(y[1] + ty) ? 0 : 1]); }); return L; }, []));
      var n = de(r, 'pn') || de(r, 'ap') ? [de(r, 'pn') || de(r, 'n'), de(r, 'sn'), de(r, 'ap')].filter(Boolean).join(' ') : de(r, 'n'), cl = de(r, 'c') || de(r, 'e');
      return { n: relNombre(n || de(r, 'or')), t: T[0], t2: T[1], m: de(r, 'm'), cu: relCumLee(de(r, 'cu')), z: de(r, 'z').slice(0, 60), no: de(r, 'no').slice(0, 600), pf: de(r, 'pf').slice(0, 60), hi: OJ.hi(de(r, 'hi')).hi, he: OJ.hi(de(r, 'hi')).he, vi: OJ.vi(de(r, 'vi')), vc: OJ.vc(de(r, 'vc')), c: relCerca(cl), g: relGrupo(de(r, 'g')) || relGrupo(de(r, 'c')) || relGrupo(de(r, 'e')), e: de(r, 'e').split(/ ::: |[,;]/).map(function (x) { return x.replace(/^\*\s*/, '').trim(); }).filter(function (x) { return x && !/^(my ?contacts|starred|mis contactos|destacados|cercanos?|conocidos?|lejanos?)$/i.test(x); }).slice(0, 5), o: 'arc' };
    });
  }
  /* «Vecina», «amigo del club», «cliente 2024» → el grupo */
  var REL_GX = [['fam', /\b(famil|herman|prim[oa]s?\b|ti[oa]s?\b|cunad|suegr|sobrin|abuel|padre|madre|hij[oa])/], ['ami', /\bamig/], ['cli', /\bclient/], ['pro', /\b(propietari|duen)/], ['bus', /\b(busca|comprador|interesad|inquilin)/], ['vec', /\bvecin/], ['tra', /\b(trabajo|laboral|companer|estudio|facu|universi)/], ['clu', /\b(club|colegio|grupo|gimnasio|gym|futbol)/], ['enc', /\b(encargad|porter|comercio)/], ['col', /\b(colega|inmobiliari|martiller|corredor)/]];
  function relGrupo(x) { x = norm(x); return x ? (REL_GX.filter(function (g) { return g[1].test(x); })[0] || [''])[0] : ''; }
  function relCerca(x) { x = norm(x); return /\bcercan/.test(x) ? 'ce' : /\bconocid/.test(x) ? 'co' : /\blejan/.test(x) ? 'le' : ''; }
  /* «Marta Gómez 11 5555-5555», «Marta; 1155555555; marta@…», o el nombre en un renglón y el teléfono en el de abajo */
  function relDeTexto(tx) {
    var L = [], ult = null; String(tx || '').split(/\r?\n/).forEach(function (r) {
      r = r.replace(/^\s*(\d{1,3}[.)\-]\s+|[•*\-–]\s*)/, '').trim(); if (!r) { ult = null; return; } var m = (/[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+/.exec(r) || [''])[0], s = r.replace(m, ' '), T = (s.match(/\+?\d[\d\s().\-]{6,}\d/g) || []).map(function (x) { return x.trim(); }).filter(relEsTel), t = T[0] || ''; T.forEach(function (x) { s = s.replace(x, ' '); }); var pa = /\(([^()]{2,60})\)/.exec(s), zo = ''; if (pa) { zo = relZonas().filter(function (z) { return norm(z) === norm(pa[1]); })[0] || ''; s = s.replace(pa[0], ' '); } s = s.replace(/\(\s*\)/g, ' '); var ce = relCerca(s), n = relNombre(s.replace(/\b(cercan[oa]s?|conocid[oa]s?|lejan[oa]s?)\b/gi, ' ').replace(/[<>|]/g, ' ').replace(/\b(cel|celular|tel|tel[eé]fono|m[oó]vil|whatsapp|mail)\b\.?:?/gi, ' ').replace(/[,;:\t]+\s*(?=[,;:\t]|$)/g, ' ').replace(/^\s*[,;:\t]+/, ''));
      if (!n && (t || m) && ult && !ult.t) { ult.t = t; ult.m = ult.m || m; ult = null; return; } if (!n && !t && !m) return; var x = { n: n, t: t, t2: T[1] || '', m: m, c: ce, o: 'peg' }; if (zo) x.z = zo; else if (pa) x.no = pa[1].trim(); L.push(x); ult = t ? null : x;
    }); return L;
  }
  function relPega() {
    if (!relPuede()) return; var ta = el('textarea', { rows: 9, placeholder: 'Marta Gómez 11 5555 5555\nJuan Pérez 11 4444 4444, conocido\nFamilia Ruiz 11 3333 3333' });
    showModal('Pegar una lista', el('div', { class: 'field' }, el('p', { class: 'sm', text: 'Un renglón por persona. Después elegís a quiénes sumar.' }), ta), [el('button', { type: 'button', class: 'btn ghost', text: 'Volver', onclick: relSumar }), el('button', { type: 'button', class: 'btn primary', text: 'Seguir', onclick: function () { var L = relDeTexto(ta.value); if (!L.length) { toast('No encontré nombres ni teléfonos en ese texto.', { kind: 'error' }); return; } relRevisa(L, { t: 'De tu lista' }); } })]); setTimeout(function () { ta.focus(); }, 40);
  }
  function relTexDe(u) { if (u[0] === 0xFF && u[1] === 0xFE) return new TextDecoder('utf-16le').decode(u); if (u[0] === 0xFE && u[1] === 0xFF) return new TextDecoder('utf-16be').decode(u); try { return new TextDecoder('utf-8', { fatal: true }).decode(u); } catch (e) { return new TextDecoder('windows-1252').decode(u); } }
  function relArchivo() {
    if (!relPuede()) return; var f = el('input', { type: 'file', accept: '.vcf,.csv,.xlsx,.txt,text/vcard,text/x-vcard,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', multiple: true, hidden: true }); document.body.append(f);
    f.addEventListener('change', async function () {
      var A = Array.prototype.slice.call(f.files || []), L = [], mal = []; f.remove(); if (!A.length) return; var fin = tasBusy('Leyendo los contactos…');
      for (var i = 0; i < A.length; i++) try {
        var b = await A[i].arrayBuffer(), u = new Uint8Array(b), X; if (/\.xls$/i.test(A[i].name) || u[0] === 0xD0) { mal.push(A[i].name + ': abrilo en Excel y guardalo como .xlsx o .csv'); continue; }
        if (u[0] === 0x50 && u[1] === 0x4B) X = relDeFilas(await relXlsx(b)); else { var tx = relTexDe(u).replace(/^\ufeff/, ''); X = /BEGIN:VCARD/i.test(tx) ? relVcf(tx) : /\.txt$/i.test(A[i].name) && !/[;\t]/.test(tx.split('\n')[0]) ? relDeTexto(tx) : relDeFilas(relCsvLee(tx)); }
        L = L.concat(X);
      } catch (e) { console.error(e); mal.push(A[i].name + ': no se pudo leer'); }
      fin(); if (mal.length) toast(mal.join('. ') + '.', { kind: 'error' }); L = L.filter(function (x) { return x.n || x.t || x.m; }); if (L.length) relRevisa(L, { t: 'De tu archivo' }); else if (!mal.length) toast('No encontré contactos en ese archivo.', { kind: 'error' });
    }); f.click();
  }

  /* ---------- elegir a quiénes sumar ---------- */
  function relRevisa(L, o) {
    o = o || {}; var T = {}, V = {}, N = [], ya = [], rep = 0; relTodos().forEach(function (c) { [relTelK(c.t), relTelK(c.t2), c.m ? 'm:' + c.m.toLowerCase() : ''].forEach(function (k) { if (k) T[k] = c; }); });
    L.forEach(function (x) {
      x.n = relNombre(x.n); if (!x.pf) x.pf = relProfNom(x.n); if (x.pf && relSens(x.pf)) x.pf = ''; if (x.e) x.e = x.e.filter(function (t) { return !relSens(t); }); x.t = relTelV(x.t); x.t2 = x.t2 ? relTelV(x.t2) : ''; x.m = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(x.m || '').trim()) ? String(x.m).trim() : ''; if (!x.t && x.t2) { x.t = x.t2; x.t2 = ''; } if (!x.n && !x.t && !x.m) return; if (!x.n) x.n = x.m ? x.m.split('@')[0] : x.t;
      var k = relK(x) || 'n:' + norm(x.n), m = x.m ? 'm:' + x.m.toLowerCase() : '', c = T[k] || (m && T[m]); if (c) { ya.push([c, x]); return; } if (V[k]) { rep++; ['cu', 'm', 'z', 'no', 'pf'].forEach(function (f) { if (!V[k][f] && x[f]) V[k][f] = x[f]; }); return; } V[k] = x; N.push(x);
    });
    /* a los que ya estaban se les completa lo que les faltaba */
    var com = ya.map(function (y) { var c = y[0], x = y[1], f = {}; ['m', 'cu', 'z', 't2', 'an', 'at', 'd', 'pf', 'hi', 'vi', 'vc'].forEach(function (k) { if (!c[k] && x[k] && !(k === 't2' && relTelK(x.t2) === relTelK(c.t))) f[k] = x[k]; }); return Object.keys(f).length ? Object.assign(JSON.parse(JSON.stringify(c)), f) : null; }).filter(Boolean).filter(function (c, i, M) { return M.findIndex(function (y) { return y.id === c.id; }) === i; });
    if (!N.length) { closeModal(null); if (com.length) relGuarda(com); toast(ya.length === 1 ? 'Ya estaba en tu base' + (com.length ? ': le completamos lo que faltaba.' : '.') : 'Ya estaban todos en tu base' + (com.length ? ': completamos los datos que faltaban en ' + com.length + '.' : '.')); relPinta(); return; }
    var mx = o.max || 80, conT = N.filter(function (x) { return x.t || x.m; }).length; N.forEach(function (x) { x._s = N.length <= mx && !!(x.t || x.m || conT * 2 < N.length); }); var S = { c: '', q: '', ver: 60 }, caja = el('div', { class: 'rel-rl' }), pie = el('button', { type: 'button', class: 'btn primary', onclick: suma }), tod = el('button', { type: 'button', class: 'linkish' }), hay = N.some(function (x) { return x.c; });
    function vis() { var q = norm(S.q), d = q.replace(/\D/g, ''); return q ? N.filter(function (x) { return norm(x.n + ' ' + (x.s || '')).indexOf(q) >= 0 || (d.length > 3 && x.t.replace(/\D/g, '').indexOf(d) >= 0); }) : N; }
    function cuenta() { var k = N.filter(function (x) { return x._s; }).length, W = vis(), t = W.every(function (x) { return x._s; }); pie.textContent = k ? 'Sumar ' + k : 'Sumar'; pie.disabled = !k; tod.textContent = t ? 'Destildar todos' : 'Tildar ' + (S.q ? 'estos ' + W.length : 'todos'); tod.onclick = function () { W.forEach(function (x) { x._s = !t; }); pinta(); }; }
    function pinta() {
      var W = vis(); caja.replaceChildren.apply(caja, W.slice(0, S.ver).map(function (x) { var c = el('input', { type: 'checkbox', checked: x._s || null }); c.addEventListener('change', function () { x._s = c.checked; cuenta(); }); return el('label', { class: 'rel-ri' }, c, relAv(x), el('span', { class: 'rel-lx' }, el('span', { class: 'rel-nm' }, el('b', { text: x.n }), x.c ? relTag(x) : null), el('span', { class: 'sm', text: [x.s, x.t || x.m || 'Sin teléfono', x.pf].filter(Boolean).join(' · ') }))); }).concat(W.length > S.ver ? [el('button', { type: 'button', class: 'dia-ver', text: 'Ver más (' + (W.length - S.ver) + ')', onclick: function () { S.ver += 100; pinta(); } })] : W.length ? [] : [el('p', { class: 'hint', text: 'No hay nadie con ese nombre.' })])); cuenta();
    }
    function suma() {
      var E = N.filter(function (x) { return x._s; }), F = N.filter(function (x) { return !x._s; }), hoy = todayStr(), W = E.map(function (x) { var c = {}; ['n', 't', 't2', 'm', 'cu', 'an', 'at', 'z', 'd', 'g', 'q', 'e', 'no', 'o', 'pf', 'hi', 'he', 'vi', 'vc'].forEach(function (k) { if (x[k] && !(Array.isArray(x[k]) && !x[k].length)) c[k] = x[k]; }); c.c = S.c || x.c || ''; c.f = hoy; return c; }); if (!W.length) return; closeModal(true);
      relGuarda(W.concat(com)); if (o.no && F.length) o.no(F); var sc = W.filter(function (c) { return !c.c; }); relPinta(); toast((W.length === 1 ? W[0].n + ' ya está en tu base.' : 'Sumaste ' + W.length + ' contactos.') + (com.length ? ' A ' + com.length + ' que ya ' + (com.length === 1 ? 'tenías le' : 'tenías les') + ' completamos datos.' : '')); if (sc.length) setTimeout(function () { relClasifica(sc.map(function (c) { return c.id; })); }, 350);
    }
    var bus = N.length > 12 ? el('input', { type: 'search', class: 'g-search', placeholder: 'Buscar', 'aria-label': 'Buscar en la lista' }) : null; if (bus) bus.addEventListener('input', function () { S.q = bus.value; S.ver = 60; pinta(); });
    showModal(o.t || 'Elegí a quiénes sumar', el('div', { class: 'field rel-rv' }, el('p', { class: 'sm', text: (N.length === 1 ? 'Encontramos 1 persona' : 'Encontramos ' + N.length + ' personas') + (ya.length ? '. ' + (ya.length === 1 ? 'Otra ya estaba' : 'Otras ' + ya.length + ' ya estaban') + ' en tu base' : '') + '. ' + (o.s || (N.length > mx ? 'Tildá a quiénes querés sumar.' : 'Destildá a los que no van.')) }),
      preg('¿Qué tan cerca están?', relChips([['', hay ? 'Como figuran' : 'Lo marco después']].concat(['ce', 'co', 'le'].map(function (k) { return [k, 'Todos ' + REL_C[k][1].toLowerCase()]; })), function () { return S.c; }, function (k) { S.c = k; })), el('div', { class: 'rel-rb' }, bus, tod), caja),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), pie]); pinta();
  }

  /* ---------- clasificar de a uno: un toque por persona ---------- */
  function relClasifica(ids, i) {
    if (!relPuede()) return; ids = ids || relTodos().filter(function (c) { return !c.c && !c.x; }).map(function (c) { return c.id; }); i = i || 0; var c = REL.C[ids[i]]; while (i < ids.length && (!c || c.c)) c = REL.C[ids[++i]];
    if (!c || i >= ids.length) { closeModal(true); toast(ids.length ? 'Listo, tu base está clasificada.' : 'Ya están todos clasificados.'); relPinta(); return; } var S = { g: c.g || '' };
    function va(f) { var antes = JSON.parse(JSON.stringify(REL.C[c.id])); relGuarda([Object.assign(JSON.parse(JSON.stringify(antes)), f, { g: S.g })]); relClasifica(ids, i + 1); }
    showModal('¿Qué tan cerca está?' + (ids.length > 1 ? ' · ' + (i + 1) + ' de ' + ids.length : ''), el('div', { class: 'field rel-cl' }, el('div', { class: 'rel-cn' }, relAv(c, 1), el('b', { text: c.n }), el('span', { class: 'sm', text: [c.t || c.m, c.z].filter(Boolean).join(' · ') })), preg('De dónde lo conocés (opcional)', relChips(REL_G, function () { return S.g; }, function (k) { S.g = S.g === k ? '' : k; })),
      el('div', { class: 'rel-c3' }, ['ce', 'co', 'le'].map(function (k) { return el('button', { type: 'button', class: k, onclick: function () { va({ c: k }); } }, el('b', { text: REL_C[k][0] }), el('span', { class: 'sm', text: REL_C[k][2] })); }))),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Seguir después', onclick: function () { closeModal(null); relPinta(); } }), el('button', { type: 'button', class: 'btn ghost', text: 'No va en mi base', onclick: function () { relBorra([c]); relClasifica(ids, i + 1); } }), el('button', { type: 'button', class: 'btn', text: 'Saltear', onclick: function () { relClasifica(ids, i + 1); } })]);
  }
