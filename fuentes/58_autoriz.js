  /* ===================== La autorización de cada captación: cuándo empezó y cuánto le queda =====================
     Los días publicada y el vencimiento salen de la autorización firmada. Está en los archivos de cada ficha de Tokko: la tarea automática la lee de madrugada
     (autLeeTk_, en apps-script/Tokko.gs) y deja lo que dice en captaciones/{id}.aut. Se lee el texto del PDF acá mismo, sin IA y sin mandarlo a ningún lado.
       aut.f    desde cuándo: la fecha de la primera autorización     aut.b    la fecha de la que está vigente (si se firmó otra, empieza de nuevo)
       aut.d    el plazo, y aut.u, en qué: h días hábiles, c días corridos, m meses       aut.r    1 si se renueva sola por el mismo plazo
       aut.v    cuándo termina el primer plazo de la vigente                             aut.o    de dónde salió la fecha: t, el texto; s, la firma electrónica
       aut.L    los archivos leídos
     Lo que carga una persona manda sobre lo leído: dia/{asesor}.vto (cuándo vence, como antes) y dia/{asesor}.aui ({ f: desde cuándo, r: 1 si se renueva sola }).
     capAge sigue contando desde Tokko: lo usan las estadísticas, los avisos de precio y el informe al propietario, y no tienen que moverse por esto. */

  /* >>> de acá a «<<<» lo copia armar.py a apps-script/Autoriz.gs, para leerlas igual de los dos lados */
  /* descomprime (deflate, con o sin encabezado de zlib). Devuelve un texto con un carácter por byte */
  function autInfla(b, i0) {
    var i = i0 || 0, bb = 0, bn = 0, out = [], n = 0, res = [];
    if ((b[i] & 15) === 8 && ((b[i] << 8) | b[i + 1]) % 31 === 0) i += 2;
    function bits(k) { while (bn < k) { if (i >= b.length) throw new Error('corto'); bb |= b[i++] << bn; bn += 8; } var v = bb & ((1 << k) - 1); bb >>>= k; bn -= k; return v; }
    function arma(L) { var c = [], o = [], s = [], k; for (k = 0; k < 16; k++) c[k] = 0; for (k = 0; k < L.length; k++) c[L[k]]++; c[0] = 0; o[1] = 0; for (k = 1; k < 15; k++) o[k + 1] = o[k] + c[k]; for (k = 0; k < L.length; k++) if (L[k]) s[o[L[k]]++] = k; return { c: c, s: s }; }
    function lee(h) { var c = 0, f = 0, x = 0; for (var l = 1; l < 16; l++) { c |= bits(1); var q = h.c[l]; if (c - q < f) return h.s[x + (c - f)]; x += q; f += q; f <<= 1; c <<= 1; } throw new Error('código'); }
    var LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], fin, t, k;
    do {
      fin = bits(1); t = bits(2); if (t === 3) throw new Error('tipo');
      if (!t) { bb = 0; bn = 0; var ln = b[i] | (b[i + 1] << 8); i += 4; for (k = 0; k < ln; k++) out[n++] = b[i++]; continue; }
      var hl, hd, L = [];
      if (t === 1) { for (k = 0; k < 288; k++) L[k] = k < 144 ? 8 : k < 256 ? 9 : k < 280 ? 7 : 8; hl = arma(L); L = []; for (k = 0; k < 30; k++) L[k] = 5; hd = arma(L); }
      else {
        var nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, O = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15], C = []; for (k = 0; k < 19; k++) C[k] = 0; for (k = 0; k < nc; k++) C[O[k]] = bits(3); var hc = arma(C);
        while (L.length < nl + nd) { var y = lee(hc), r, v; if (y < 16) { L.push(y); continue; } v = y === 16 ? L[L.length - 1] : 0; r = y === 16 ? 3 + bits(2) : y === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) L.push(v); }
        hl = arma(L.slice(0, nl)); hd = arma(L.slice(nl, nl + nd));
      }
      for (;;) { var z = lee(hl); if (z < 256) { out[n++] = z; continue; } if (z === 256) break; z -= 257; var lg = LB[z] + bits(LE[z]), dz = lee(hd), ds = DB[dz] + bits(DE[dz]); if (ds > n) throw new Error('distancia'); while (lg--) { out[n] = out[n - ds]; n++; } }
      if (n > 8e6) throw new Error('grande');
    } while (!fin);
    for (k = 0; k < n; k += 8192) res.push(String.fromCharCode.apply(null, out.slice(k, k + 8192))); return res.join('');
  }
  /* el texto de un PDF, página por página. Alcanza para los que salen de Word y de Contractia; si es una foto escaneada, vuelve casi vacío */
  function autPdf(b) {
    var P = [], k, m, s, O = {}, re = /(\d+)\s+\d+\s+obj\b/g, fu = {}; for (k = 0; k < b.length; k += 8192) P.push(String.fromCharCode.apply(null, Array.prototype.map.call(b.slice(k, k + 8192), function (x) { return x & 255; }))); s = P.join(''); if (s.slice(0, 1024).indexOf('%PDF') < 0) return '';
    while ((m = re.exec(s))) {
      var i = re.lastIndex, e = s.indexOf('endobj', i), st = s.indexOf('stream', i); if (e < 0) e = s.length;
      if (st >= 0 && st < e) { var a = st + 6; if (s.charAt(a) === '\r') a++; if (s.charAt(a) === '\n') a++; var d = s.slice(i, st), l = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(d), z = l && /^\s*endstream/.test(s.substr(a + +l[1], 20)) ? a + +l[1] : s.indexOf('endstream', a); if (z < 0) z = s.length; O[m[1]] = { d: d, a: a, z: z }; re.lastIndex = z; }
      else { O[m[1]] = { d: s.slice(i, e) }; re.lastIndex = e; }
    }
    function crudo(o) { if (!o || o.a == null) return ''; if (o.t != null) return o.t; try { o.t = /FlateDecode/.test(o.d) ? /DCTDecode|\/Predictor\s+[2-9]|\/Subtype\s*\/Image/.test(o.d) ? '' : autInfla(b.slice(o.a, o.z).map ? Array.prototype.map.call(b.slice(o.a, o.z), function (x) { return x & 255; }) : [], 0) : /\/Filter/.test(o.d) ? '' : s.slice(o.a, o.z); } catch (er) { o.t = ''; } return o.t; }
    Object.keys(O).forEach(function (n) { var o = O[n]; if (!/\/ObjStm/.test(o.d)) return; var t = crudo(o), f = +(/\/First\s+(\d+)/.exec(o.d) || [])[1] || 0, H = t.slice(0, f).trim().split(/\s+/).map(Number); for (var j = 0; j + 1 < H.length; j += 2) if (!O[H[j]]) O[H[j]] = { d: t.slice(f + H[j + 1], j + 3 < H.length ? f + H[j + 3] : t.length) }; });
    /* el valor de una clave: si es una referencia, lo que hay ahí */
    function dicc(t, i) { var n = 0, j = i; do { if (t.substr(j, 2) === '<<') { n++; j += 2; } else if (t.substr(j, 2) === '>>') { n--; j += 2; } else j++; } while (n && j < t.length); return t.slice(i, j); }
    function val(t, c) { var x = new RegExp('/' + c + '(?![A-Za-z0-9])\\s*').exec(t || ''); if (!x) return ''; var r = t.slice(x.index + x[0].length), q = /^(\d+)\s+\d+\s+R/.exec(r); if (q) return (O[q[1]] || {}).d || ''; return r.substr(0, 2) === '<<' ? dicc(r, 0) : r.charAt(0) === '[' ? r.slice(0, r.indexOf(']') + 1) : r.slice(0, 80); }
    function refs(t) { var L = [], x, q = /\/([^\s\/<>\[\]()]+)\s+(\d+)\s+\d+\s+R/g; while ((x = q.exec(t))) L.push([x[1], x[2]]); return L; }
    function hx(h) { var r = ''; for (var j = 0; j + 3 < h.length; j += 4) r += String.fromCharCode(parseInt(h.substr(j, 4), 16)); return r; }
    function fuente(n) {
      if (fu[n]) return fu[n]; var o = O[n] || { d: '' }, F = fu[n] = { w: /Identity-H|\/Type0/.test(o.d) ? 2 : 1, m: null }, u = /\/ToUnicode\s+(\d+)\s+\d+\s+R/.exec(o.d); if (!u) return F; var t = crudo(O[u[1]]), M = {}, x, q = /begin(bfchar|bfrange)([\s\S]*?)end\1/g, y, z;
      while ((x = q.exec(t))) {
        if (x[1] === 'bfchar') { z = /<([0-9a-f\s]+)>\s*<([0-9a-f\s]*)>/gi; while ((y = z.exec(x[2]))) M[parseInt(y[1], 16)] = hx(y[2].replace(/\s/g, '')); }
        else { z = /<([0-9a-f]+)>\s*<([0-9a-f]+)>\s*(?:<([0-9a-f]+)>|\[([^\]]*)\])/gi; while ((y = z.exec(x[2]))) { var a0 = parseInt(y[1], 16), a1 = Math.min(parseInt(y[2], 16), a0 + 65535), c; if (y[3]) { var b0 = hx(y[3]), ul = b0.charCodeAt(b0.length - 1); for (c = a0; c <= a1; c++) M[c] = b0.slice(0, -1) + String.fromCharCode(ul + c - a0); } else (y[4].match(/[0-9a-f]+/gi) || []).forEach(function (h, j) { M[a0 + j] = hx(h); }); } }
      } F.m = M; return F;
    }
    var W = { 128: '€', 145: '‘', 146: '’', 147: '“', 148: '”', 149: '•', 150: '–', 151: '—' };
    function deco(t, F) { var r = '', j, c; for (j = 0; j < t.length; j += F ? F.w : 1) { c = F && F.w === 2 ? (t.charCodeAt(j) << 8) | t.charCodeAt(j + 1) : t.charCodeAt(j); r += F && F.m && F.m[c] != null ? F.m[c] : F && F.w === 2 ? '' : W[c] || String.fromCharCode(c); } return r; }
    function pinta(t, R, h) {
      var Fo = {}, Xo = {}, F = null, pila = [], r = '', x, q = /\((?:[^()\\]|\\[\s\S]|\((?:[^()\\]|\\[\s\S])*\))*\)|<<|>>|<[0-9a-fA-F\s]*>|\/[^\s\/<>\[\]()]+|\[|\]|[-+]?[\d.]+|[A-Za-z'"*]+/g; refs(val(R, 'Font')).forEach(function (y) { Fo[y[0]] = y[1]; }); refs(val(R, 'XObject')).forEach(function (y) { Xo[y[0]] = y[1]; });
      function tx(y) { if (y.charAt(0) === '<') { var g = y.replace(/[<>\s]/g, ''), o = ''; if (g.length % 2) g += '0'; for (var j = 0; j < g.length; j += 2) o += String.fromCharCode(parseInt(g.substr(j, 2), 16)); return o; } return y.slice(1, -1).replace(/\\(?:([0-7]{1,3})|(\r\n|\r|\n)|([\s\S]))/g, function (w, oc, nl, c) { return oc ? String.fromCharCode(parseInt(oc, 8)) : nl ? '' : ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' })[c] || c; }); }
      while ((x = q.exec(t))) {
        var y = x[0], c = y.charAt(0); if (/[(<\/\[\]\d.+-]/.test(c)) { pila.push(y); if (pila.length > 4000) pila = []; continue; }
        if (y === 'BI') { var fi = t.indexOf('EI', q.lastIndex); if (fi > 0) q.lastIndex = fi + 2; }
        else if (y === 'Tf') { var fn = pila.filter(function (w) { return w.charAt(0) === '/'; }).pop(); F = fn && Fo[fn.slice(1)] ? fuente(Fo[fn.slice(1)]) : null; }
        else if (y === 'Tj' || y === 'TJ' || y === "'" || y === '"') { if (y === "'" || y === '"') r += ' '; pila.forEach(function (w) { if (/^(\(|<[^<])/.test(w)) r += deco(tx(w), F); else if (y === 'TJ' && +w < -180) r += ' '; }); }
        else if (/^(Td|TD|T\*|Tm|ET)$/.test(y)) r += ' ';
        else if (y === 'Do' && h < 4) { var xn = (pila[pila.length - 1] || '').slice(1), xo = O[Xo[xn]]; if (xo && /\/Subtype\s*\/Form/.test(xo.d)) r += ' ' + pinta(crudo(xo), val(xo.d, 'Resources') || R, h + 1); }
        pila = [];
      } return r;
    }
    var out = [];
    Object.keys(O).forEach(function (n) {
      var d = O[n].d; if (!/\/Type\s*\/Page(?![A-Za-z])/.test(d) || out.length >= 14) return; var R = val(d, 'Resources'), pa = d, v = 0; while (!R && v++ < 6 && (pa = val(pa, 'Parent'))) R = val(pa, 'Resources');
      var c = /\/Contents\s*(\[[^\]]*\]|\d+\s+\d+\s+R)/.exec(d), ids = c ? c[1].match(/\d+(?=\s+\d+\s+R)/g) || [] : [], tt = ids.map(function (q) { var o = O[q]; return o && o.a == null && /^\s*\[/.test(o.d) ? (o.d.match(/\d+(?=\s+\d+\s+R)/g) || []).map(function (w) { return crudo(O[w]); }).join('\n') : crudo(o); }).join('\n'), an = '';
      out.push(pinta(tt, R, 0) + an);
    });
    return out.join('\n').replace(/[ \t\r]+/g, ' ');
  }
  var AUT_MES = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 };
  function autDif(a, b) { return Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5); }
  /* lo que dice el texto. Se mira sin espacios ni acentos, porque algunos PDF cortan las palabras por la mitad. null si no es una autorización */
  function autTexto(t, hoy, nom) {
    t = String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\s_]+/g, ''); var S = [], m, re = /fechadefirma:?(\d\d)\/(\d\d)\/(20\d\d)/g, A = {}, p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    function val(y, mo, d) { var f = y + '-' + p2(mo) + '-' + p2(d); return mo > 0 && mo < 13 && d > 0 && d <= new Date(Date.UTC(y, mo, 0)).getUTCDate() && f <= hoy && autDif(f, hoy) < 1500 ? f : ''; }
    while ((m = re.exec(t))) { var f0 = val(+m[3], +m[2], +m[1]); if (f0) S.push(f0); } S.sort(); var firma = S[0] || '', es = /autorizacionde(l?a?)(venta|alquiler|locacion)/.test(t), cont = /firmadoelectronicamente/.test(t);
    if (!es && !(cont && firma && /aut/i.test(nom || ''))) return null;
    m = new RegExp('alos?(\\d{1,2})[°º]?(?:\\([a-z]+\\))?diasdelmesde(' + Object.keys(AUT_MES).join('|') + ')(?:del?)?(?:ano)?(20\\d\\d|\\d\\d(?!\\d))').exec(t); var esc = m ? val(+m[3] < 100 ? 2000 + +m[3] : +m[3], AUT_MES[m[2]], +m[1]) : '';
    /* la fecha escrita, si es creíble al lado de la firma; si no (año mal puesto, en blanco), la de la firma electrónica */
    if (esc && (!firma || Math.abs(autDif(esc, firma)) <= 45)) { A.f = esc; A.o = 't'; } else if (firma) { A.f = firma; A.o = 's'; } else if (esc) { A.f = esc; A.o = 't'; }
    m = /por(?:el|un)(?:termino|plazo)de(?:[a-z]+)?\(?(\d{1,3})\)?(?:\([a-z]+\))?(dias?|meses|mes|anos?)(habiles|corridos)?/.exec(t) || /por(?:el|un)(?:termino|plazo)de[a-z]+?(?:dias)?\((\d{1,3})\)(dias|meses)(habiles|corridos)?/.exec(t);
    if (m && +m[1] > 0) { A.d = +m[1] * (/^ano/.test(m[2]) ? 12 : 1); A.u = /^(mes|ano)/.test(m[2]) ? 'm' : m[3] === 'corridos' ? 'c' : 'h'; if (/renovandoseautomatic|renovaraautomatic|renovacionautomatic/.test(t)) A.r = 1; }
    return A.f || A.d ? A : null;
  }
  /* un archivo más: la fecha de inicio es la más vieja; el plazo, el de la última firmada */
  function autSuma(A, N, hab) {
    var R = Object.assign({}, A || {}); if (!N) return R;
    if (N.f && (!R.f || N.f < R.f)) R.f = N.f;
    if (N.f && (!R.b || N.f > R.b || (N.f === R.b && N.d && !R.d))) { R.b = N.f; R.o = N.o || ''; ['d', 'u', 'r', 'v'].forEach(function (k) { delete R[k]; }); if (N.d) { R.d = N.d; R.u = N.u; if (N.r) R.r = 1; R.v = autFin(N.f, N.d, N.u, hab); } } return R;
  }
  function autFin(f, d, u, hab) {
    if (u === 'h') return hab(f, d); var x = new Date(f + 'T12:00:00Z'); if (u === 'm') { var dd = x.getUTCDate(); x.setUTCMonth(x.getUTCMonth() + d); if (x.getUTCDate() !== dd) x.setUTCDate(0); } else x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10);
  }
  /* qué vale: lo cargado a mano, salvo que después se haya firmado otra; si no, lo leído; si no, lo de la carga. Con r, si ya pasó, sigue en el plazo siguiente */
  function autVale(A, mv, mi, c, hoy, hab) {
    A = A || {}; mi = mi || {}; c = c || {}; var o = { f: mi.f || A.f || c.autf || '', v: '', r: 0 }, d = A.d, u = A.u, b = A.b, n, k;
    if (mv && !(mv !== 'no' && A.v && A.b >= mv)) { o.v = mv; o.r = mi.r ? 1 : 0; o.m = 1; } else if (A.v) { o.v = A.v; o.r = A.r ? 1 : 0; } else if (c.vto) { o.v = c.vto; o.r = c.autr ? 1 : 0; b = c.autf; d = 0; }
    if (!o.r || !o.v || o.v === 'no' || o.v >= hoy) return o;
    if (!d) { b = o.f; if (!b || b >= o.v) return o; for (k = [30, 60, 90, 120, 180], n = 0; n < k.length; n++) if (hab(b, k[n]) === o.v) { d = k[n]; u = 'h'; } if (!d) { d = autDif(b, o.v); u = 'c'; } }
    for (n = 0; o.v < hoy && n < 60; n++) o.v = autFin(o.v, d, u, hab); return o;
  }
  /* <<< */

  /* ----- en la plataforma ----- */
  function autCarga(tid) { return G.cargas.filter(function (x) { return !x.ed && +x.tid === +tid && (x.vto || x.autf); })[0] || null; }
  function autDe(aid, p) { var D = diaDe(aid); return autVale(p && p.aut, (D.vto || {})[p.tid], (D.aui || {})[p.tid], autCarga(p.tid), todayStr(), habiles); }
  vtoDe = function (aid, tid) { return autDe(aid, capPorTid(tid) || { tid: tid }).v; };
  /* la que se renueva sola no está por vencer: se muestra cuánto le queda, pero no pide nada */
  vtoInfo = (function (o) { return function (aid, p) { return autDe(aid, p).r ? null : o.apply(this, arguments); }; })(vtoInfo);
  function autCorta(f) { return dmy(f).replace(/\/20(\d\d)$/, '/$1'); }
  function autN(n) { return n + (n === 1 ? ' día' : ' días'); }
  /* lo que se lee en cada captación. d: los días; v: lo que queda; k: el color */
  function autTx(aid, p) {
    var a = autDe(aid, p), tk = String(p.alta || p.primeraVez || '').slice(0, 10), f = a.f || tk, n = f ? Math.max(0, haceD(f)) : null, q = a.v && a.v !== 'no' ? dayDiff(a.v) : null, r = { a: a, f: f, n: n, k: '' };
    r.d = n == null ? '' : a.f ? autN(n) + ' publicada' : autN(n) + ' en Tokko'; r.t = a.f ? 'Desde el ' + dmy(a.f) + ', la fecha de la autorización.' + (tk ? ' En Tokko, desde el ' + dmy(tk) + '.' : '') : 'Falta la fecha de la autorización: se cuenta desde que se cargó en Tokko' + (tk ? ', el ' + dmy(tk) : '') + '.';
    if (a.v === 'no') r.v = 'La autorización no vence'; else if (q == null && !a.f && todayStr() === '2026-12-30' && !window.PRUEBA) r.v = 'La autorización se lee esta madrugada'; else if (q == null) { r.falta = 1; r.v = a.f ? 'Falta cuándo vence' : p.aut && p.aut.x ? 'La autorización está escaneada' : 'Falta la autorización'; }
    else if (a.r) r.v = q ? 'Se renueva sola en ' + autN(q) + ' (' + autCorta(a.v) + ')' : 'Se renueva sola hoy'; else { r.v = q < 0 ? 'Venció ' + haceTx(-q) + ' (' + autCorta(a.v) + ')' : q ? 'Vence en ' + autN(q) + ' (' + autCorta(a.v) + ')' : 'Vence hoy'; r.k = q <= 5 ? 'late' : q <= 30 ? 'warn' : ''; } return r;
  }
  function autPuede(aid) { return !!aid && (window.ASE_MODE ? aseLive() : canGestion()); }
  function autBoton(aid, p, tx) { return el('button', { type: 'button', class: 'linkbtn', text: tx, onclick: function (ev) { ev.stopPropagation(); vtoForm(aid, p); } }); }
  capRow = (function (o) { return function (p) {
    var n = o.apply(this, arguments); try {
      if (!n || !n.querySelector || p.estado === 'baja') return n; var aid = capAse(p) || (window.ASE_MODE && window.ASE_MODE.asesorId) || '', x = autTx(aid, p), of = n.classList.contains('cap-f');
      if (of) {
        var c = n.querySelector('.cap-co > .sm'), t = n.querySelector('.cap-t'); if (c) { c.textContent = c.textContent.replace(/(^| · )\d+ días?$/, ''); if (!c.textContent) c.remove(); n.querySelector('.cap-co > span').after(el('span', { class: 'sm cap-dias', title: x.t, text: x.d })); }
        if (t) { var g = t.querySelector('.tag'), ya = g && /autorización/i.test(g.textContent) && !x.falta && x.k; if (ya) { g.textContent = x.v; } else t.append(x.falta && autPuede(aid) ? autBoton(aid, p, x.v + ': cargar') : el('span', { class: 'sm', text: x.v })); }
      } else {
        var D = n.querySelectorAll('.g-cap-d > .sm'); if (D[0]) { D[0].textContent = (x.a.f ? 'Desde ' : 'En Tokko ') + autCorta(x.f); D[0].title = x.t; } if (D[1]) { D[1].textContent = autN(x.n); D[1].title = x.t; D[1].classList.remove('warn'); }
        var mn = n.querySelector('.g-cap-main'), ta = n.querySelector('.cap-vto .tag'), b = Array.prototype.filter.call(n.querySelectorAll('.cap-ac .linkbtn'), function (y) { return /vencimiento$/.test(y.textContent); })[0]; if (ta && !/autorización/i.test(ta.textContent)) ta = null; if (ta) ta.remove();
        var li = el('span', { class: 'row-wrap cap-aut' }, el('span', { class: x.k ? 'tag ' + x.k : 'sm', text: x.v }), !window.ASE_MODE && x.falta && autPuede(aid) ? autBoton(aid, p, 'Cargar') : null), ac = n.querySelector('.cap-ac'); if (mn) { if (ac && ac.parentNode === mn) ac.before(li); else mn.append(li); } if (b) b.textContent = x.falta ? 'Cargar la autorización' : 'Cambiar la autorización';
      }
    } catch (e) { console.error('Autorización', e); } return n;
  }; })(capRow);
  propVer = (function (o) { return function (p) {
    var r = o.apply(this, arguments); try {
      var b = $('#modalBody .pv'); if (!b || p.estado === 'baja') return r; var aid = capAse(p) || (window.ASE_MODE && window.ASE_MODE.asesorId) || '', x = autTx(aid, p), g = b.querySelector('.pv-g');
      b.querySelectorAll('.seg-q .sm').forEach(function (s) { if (/\d+ días publicada$/.test(s.textContent)) { s.textContent = s.textContent.replace(/\d+ días publicada$/, x.d); s.title = x.t; } }); if (!g) return r;
      Array.prototype.forEach.call(g.querySelectorAll('.pv-d'), function (d) { if (d.firstChild && d.firstChild.textContent === 'Autorización') d.remove(); });
      g.append(el('div', { class: 'pv-d' }, el('span', { class: 'sm', text: 'Autorización' }), el('b', { text: x.v }), x.a.f ? el('span', { class: 'sm', text: 'Empezó el ' + dmy(x.a.f) }) : null, autPuede(aid) ? el('button', { type: 'button', class: 'linkbtn', text: x.falta ? 'Cargarla' : 'Cambiar', onclick: function () { closeModal(null); setTimeout(function () { vtoForm(aid, p); }, 0); } }) : null));
    } catch (e) { console.error('Autorización', e); } return r;
  }; })(propVer);
  CAP_AL.aut = ['Falta la autorización', 'w', function (p) { return !!autTx(capAse(p), p).falta; }];

  /* ----- cargarla o corregirla ----- */
  function autDice(A) { return A && A.f ? 'desde el ' + dmy(A.b || A.f) + (A.d ? ', por ' + A.d + ({ h: ' días hábiles', c: ' días corridos', m: ' meses' })[A.u] + (A.r ? ', y se renueva sola' : '') : '') : ''; }
  vtoForm = async function (aid, p, pre) {
    if (!diaPuede()) return; var a = autDe(aid, p), hoy = todayStr(), A = p.aut || {}, x = pre || a, f = el('input', { type: 'date', value: x.f || '', max: hoy }), i = el('input', { type: 'date', value: x.v === 'no' ? '' : x.v || '' }), r = el('input', { type: 'checkbox', checked: x.r ? true : null }), D = diaDe(aid), mano = (D.vto || {})[p.tid] || (D.aui || {})[p.tid], sube = pplIA() || !window.ASE_MODE || aseLive();
    function b(t, d, u) { return el('button', { type: 'button', class: 'chip', text: t, onclick: function () { if (!f.value) { f.focus(); toast('Primero poné cuándo empezó.'); return; } i.value = autVale({ f: f.value, b: f.value, d: d, u: u, v: autFin(f.value, d, u, habiles), r: r.checked ? 1 : 0 }, '', null, null, hoy, habiles).v; } }); }
    var q = await showModal('La autorización', el('div', { class: 'field' }, el('p', { class: 'sm', text: capLinea(p) }), pre && pre.nota ? el('p', { class: 'sm warn', text: pre.nota }) : null, A.f ? el('p', { class: 'sm', text: 'La firmada que está en Tokko dice: ' + autDice(A) + '.' }) : A.x ? el('p', { class: 'sm', text: 'La que está en Tokko es una foto y no se puede leer sola: copiá las fechas.' }) : null,
      el('div', { class: 'grid2' }, fld('Empezó el', f, 'La fecha de la autorización: de ahí se cuentan los días publicada.'), fld('Vence el', i)), el('div', { class: 'onb-chips' }, b('90 días hábiles', 90, 'h'), b('120 días hábiles', 120, 'h'), b('6 meses', 6, 'm')), el('label', { class: 'check' }, r, 'Se renueva sola al vencer'),
      el('div', { class: 'row-wrap' }, sube ? el('button', { type: 'button', class: 'linkbtn', text: 'Leer las fechas de la autorización firmada', onclick: function () { autSube(aid, p); } }) : null, A.f && mano ? el('button', { type: 'button', class: 'linkbtn', text: 'Usar lo que dice la firmada', onclick: function () { closeModal('doc'); } }) : null)),
      [el('button', { type: 'button', class: 'btn ghost', text: 'No vence', onclick: function () { closeModal('no'); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { if (!f.value && !i.value) { f.focus(); return; } if (f.value && (f.value > hoy || (i.value && i.value <= f.value))) { toast(f.value > hoy ? 'Empezó en una fecha que todavía no llegó: revisala.' : 'El vencimiento tiene que ser posterior al comienzo.', { kind: 'error' }); return; } closeModal('si'); } })]);
    if (!q) return; if (q === 'doc') { diaPon(aid, 'vto', p.tid, null); diaPon(aid, 'aui', p.tid, null); toast('Listo: vale lo que dice la firmada.'); diaRepinta(); return; }
    var v = q === 'no' ? 'no' : i.value, z = autVale(A, '', null, autCarga(p.tid), hoy, habiles), ig = v === z.v && f.value === z.f && (r.checked ? 1 : 0) === z.r;
    diaPon(aid, 'vto', p.tid, ig || !v ? null : v); diaPon(aid, 'aui', p.tid, ig ? null : { f: f.value || '', r: r.checked && q !== 'no' ? 1 : 0 });
    toast(q === 'no' ? 'Listo: sin vencimiento.' : v ? 'Guardado: ' + (r.checked ? 'se renueva' : 'vence') + ' el ' + dmy(v) + '.' : 'Guardado: empezó el ' + dmy(f.value) + '.'); diaRepinta();
  };
  /* sube la firmada a los papeles de la propiedad y toma las fechas. Primero se lee el texto acá mismo; si es una foto, la lee la IA de la plataforma, si está activada */
  function autSube(aid, p) {
    if (pplSolo()) { toast('Es una vista previa: no se guarda nada.'); return; }
    pplElige(async function (F) {
      var h = pplProp(p.tid, { dir: dirCorta(p.dir || p.titulo || ''), ase: aid, alq: !capVenta(p) }), fin = tasBusy('Leyendo la autorización…'), A = null, L = []; closeModal(null);
      try {
        await legLee(h, 1);
        for (var k = 0; k < F.length; k++) {
          var y = await pplSube(h, 'aut', F[k]), N = null; L.push(y); try { if (!/^data:image/.test(y.d)) N = autTexto(autPdf(deB64(y.d.slice(y.d.indexOf(',') + 1))), todayStr(), 'autorizacion'); } catch (e) { console.warn(e); }
          if (N && N.f && N.d) { A = autSuma(A, N, habiles); y.ok = 1; var c = {}; c[y.x.id] = { t: new Date().toISOString(), tipo: 'autorizacion', aut: { f: N.f, vto: autFin(N.f, N.d, N.u, habiles), r: N.r || 0 } }; await h.set({ lec: Object.assign({}, h.get().lec || {}, c) }); }
        }
        var no = L.filter(function (y) { return !y.ok; }); if (no.length && pplIA()) { await pplLee(h, no, { callado: 1 }); no.forEach(function (y) { var q = ((h.get().lec || {})[y.x.id] || {}).aut || {}; if (q.f && (!A || !A.f || q.f > A.b)) A = { f: A && A.f < q.f ? A.f : q.f, b: q.f, v: q.vto || '', r: q.r || 0 }; else if (q.f && q.f < A.f) A.f = q.f; }); }
        fin(); pplCopia(h);
      } catch (e) { fin(); toast((e && e.message) || 'No se pudo subir.', { kind: 'error' }); return; }
      vtoForm(aid, p, A && A.f ? Object.assign(autVale(A, '', null, null, todayStr(), habiles), { nota: 'Compará con el papel antes de guardar.' }) : Object.assign({}, autDe(aid, p), { nota: 'Quedó guardada en los papeles, pero no se pudieron leer las fechas: copialas de ahí.' }));
    });
  }
  /* todas, de a una */
  vtoTodas = function (aid) {
    if (!diaPuede()) return; var L = capsDe(aid).map(function (p) { return [p, autTx(aid, p)]; }).sort(function (a, b) { return (b[1].falta || 0) - (a[1].falta || 0); });
    showModal('Tus autorizaciones', el('div', { class: 'vto-l' }, el('p', { class: 'sm', text: 'Las que están en Tokko firmadas por Contractia se leen solas a la madrugada. Cargá las que falten: es una sola vez por propiedad.' }), L.map(function (z) {
      var p = z[0], x = z[1]; return el('div', { class: 'vto-r' }, el('div', {}, el('b', { text: dirCorta(p.dir || p.titulo || '') }), el('span', { class: 'sm', text: x.d + ' · ' + x.v })), el('div', { class: 'vto-c' }, el('button', { type: 'button', class: 'btn sm-btn', text: x.falta ? 'Cargar' : 'Cambiar', onclick: function () { closeModal(null); setTimeout(function () { vtoForm(aid, p).then(function () { vtoTodas(aid); }); }, 0); } })));
    })), [el('button', { type: 'button', class: 'btn primary', text: 'Listo', onclick: function () { closeModal(true); } })]).then(function () { diaRepinta(); });
  };
