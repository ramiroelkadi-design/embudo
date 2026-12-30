/* Lo escribe armar.py a partir de fuentes/58_autoriz.js: no cambiar acá. Cómo se leen las autorizaciones firmadas */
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
