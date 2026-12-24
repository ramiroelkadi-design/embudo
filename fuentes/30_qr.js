  /* ===================== Códigos QR: para leer una noticia desde la pantalla de la reunión o abrir un aviso desde un flyer =====================
     Modo byte, corrección L o M, hasta la versión 20 (unos 850 caracteres). Devuelve la matriz; se dibuja en SVG o en un canvas. */
  var QR_EC = { L: [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28], M: [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26] };
  var QR_BL = { L: [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8], M: [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16] };
  function qrMatriz(txt) {
    var B = [], u = unescape(encodeURIComponent(String(txt))), i, j; for (i = 0; i < u.length; i++) B.push(u.charCodeAt(i));
    function crudo(v) { var r = (16 * v + 128) * v + 64; if (v >= 2) { var a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v >= 7) r -= 36; } return r; }
    function datos(v, e) { return Math.floor(crudo(v) / 8) - QR_EC[e][v] * QR_BL[e][v]; }
    var ver = 0, ec = 'M', k; for (k = 1; k <= 20; k++) if (B.length + (k < 10 ? 2 : 3) <= datos(k, 'M')) { ver = k; break; } if (!ver || ver > 7) for (k = 1; k <= 20; k++) if (B.length + (k < 10 ? 2 : 3) <= datos(k, 'L')) { ver = k; ec = 'L'; break; } if (!ver) return null;
    /* los datos, en bits */
    var bits = []; function pon(x, n) { for (var q = n - 1; q >= 0; q--) bits.push(x >>> q & 1); } pon(4, 4); pon(B.length, ver < 10 ? 8 : 16); B.forEach(function (b) { pon(b, 8); });
    var cap8 = datos(ver, ec) * 8; pon(0, Math.min(4, cap8 - bits.length)); pon(0, (8 - bits.length % 8) % 8); for (var p = 0xEC; bits.length < cap8; p ^= 0xEC ^ 0x11) pon(p, 8);
    var D = []; for (i = 0; i < bits.length; i += 8) { var b0 = 0; for (j = 0; j < 8; j++) b0 = b0 << 1 | bits[i + j]; D.push(b0); }
    /* corrección de errores (Reed-Solomon en GF(256)) */
    function mul(x, y) { var z = 0; for (var q = 7; q >= 0; q--) { z = z << 1 ^ (z >>> 7) * 0x11D; z ^= (y >>> q & 1) * x; } return z; }
    function divisor(g) { var r = []; for (var q = 0; q < g - 1; q++) r.push(0); r.push(1); var raiz = 1; for (q = 0; q < g; q++) { for (var w = 0; w < r.length; w++) { r[w] = mul(r[w], raiz); if (w + 1 < r.length) r[w] ^= r[w + 1]; } raiz = mul(raiz, 2); } return r; }
    function resto(d, dv) { var r = dv.map(function () { return 0; }); d.forEach(function (b) { var f = b ^ r.shift(); r.push(0); dv.forEach(function (c, q) { r[q] ^= mul(c, f); }); }); return r; }
    var nb = QR_BL[ec][ver], el_ = QR_EC[ec][ver], tot = Math.floor(crudo(ver) / 8), cortos = nb - tot % nb, largo = Math.floor(tot / nb), dv = divisor(el_), BL = [], o = 0;
    for (i = 0; i < nb; i++) { var d = D.slice(o, o + largo - el_ + (i < cortos ? 0 : 1)); o += d.length; var e2 = resto(d, dv); if (i < cortos) d.push(0); BL.push(d.concat(e2)); }
    var Z = []; for (i = 0; i < BL[0].length; i++) for (j = 0; j < BL.length; j++) if (i !== largo - el_ || j >= cortos) Z.push(BL[j][i]);
    /* el dibujo */
    var n = ver * 4 + 17, M = [], F = []; for (i = 0; i < n; i++) { M.push([]); F.push([]); for (j = 0; j < n; j++) { M[i].push(0); F[i].push(0); } }
    function f(x, y, v) { M[y][x] = v ? 1 : 0; F[y][x] = 1; }
    for (i = 0; i < n; i++) { f(6, i, i % 2 === 0); f(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (c) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var r = Math.max(Math.abs(dx), Math.abs(dy)), x = c[0] + dx, y = c[1] + dy; if (x >= 0 && x < n && y >= 0 && y < n) f(x, y, r !== 2 && r !== 4); } });
    var A = []; if (ver > 1) { var na = Math.floor(ver / 7) + 2, paso = Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2; A = [6]; for (var ps = n - 7; A.length < na; ps -= paso) A.splice(1, 0, ps); }
    A.forEach(function (ax, q) { A.forEach(function (ay, w) { if ((!q && !w) || (!q && w === A.length - 1) || (q === A.length - 1 && !w)) return; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) f(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }); });
    function formato(m) { var da = (ec === 'L' ? 1 : 0) << 3 | m, r = da; for (var q = 0; q < 10; q++) r = r << 1 ^ (r >>> 9) * 0x537; var b = (da << 10 | r) ^ 0x5412; function g(q) { return b >>> q & 1; } for (q = 0; q <= 5; q++) f(8, q, g(q)); f(8, 7, g(6)); f(8, 8, g(7)); f(7, 8, g(8)); for (q = 9; q < 15; q++) f(14 - q, 8, g(q)); for (q = 0; q < 8; q++) f(n - 1 - q, 8, g(q)); for (q = 8; q < 15; q++) f(8, n - 15 + q, g(q)); f(8, n - 8, 1); }
    formato(0); if (ver >= 7) { var rv = ver; for (i = 0; i < 12; i++) rv = rv << 1 ^ (rv >>> 11) * 0x1F25; var bv = ver << 12 | rv; for (i = 0; i < 18; i++) { var bb = bv >>> i & 1, a1 = n - 11 + i % 3, b1 = Math.floor(i / 3); f(a1, b1, bb); f(b1, a1, bb); } }
    var z = 0; for (var der = n - 1; der >= 1; der -= 2) { if (der === 6) der = 5; for (var ve = 0; ve < n; ve++) for (j = 0; j < 2; j++) { var x = der - j, y = (der + 1 & 2) === 0 ? n - 1 - ve : ve; if (!F[y][x] && z < Z.length * 8) { M[y][x] = Z[z >>> 3] >>> 7 - (z & 7) & 1; z++; } } }
    function masc(m) { for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { if (F[y][x]) continue; var t = [(x + y) % 2, y % 2, x % 3, (x + y) % 3, (Math.floor(x / 3) + Math.floor(y / 2)) % 2, x * y % 2 + x * y % 3, (x * y % 2 + x * y % 3) % 2, ((x + y) % 2 + x * y % 3) % 2][m]; if (t === 0) M[y][x] ^= 1; } }
    function pena() {
      var s = 0, osc = 0; function tira(g) { for (var a = 0; a < n; a++) { var c = -1, l = 0, h = ''; for (var b = 0; b < n; b++) { var v = g(a, b); h += v; if (v === c) { l++; if (l === 5) s += 3; else if (l > 5) s++; } else { c = v; l = 1; } } for (var q = 0; q + 10 < n; q++) { var w = h.substr(q, 11); if (w === '10111010000' || w === '00001011101') s += 40; } } }
      tira(function (a, b) { return M[a][b]; }); tira(function (a, b) { return M[b][a]; });
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { osc += M[y][x]; if (x < n - 1 && y < n - 1 && M[y][x] === M[y][x + 1] && M[y][x] === M[y + 1][x] && M[y][x] === M[y + 1][x + 1]) s += 3; }
      return s + Math.floor(Math.abs(osc * 20 - n * n * 10) / (n * n)) * 10;
    }
    var me = 0, mp = Infinity; for (i = 0; i < 8; i++) { masc(i); formato(i); var pe = pena(); if (pe < mp) { mp = pe; me = i; } masc(i); } masc(me); formato(me); return M;
  }
  function pzQR(u) {
    var M = qrMatriz(u), ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path'), d = ''; if (!M) return el('span'); var n = M.length;
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (M[y][x]) { var l = 1; while (x + l < n && M[y][x + l]) l++; d += 'M' + (x + 2) + ' ' + (y + 2) + 'h' + l + 'v1h-' + l + 'z'; x += l - 1; }
    s.setAttribute('viewBox', '0 0 ' + (n + 4) + ' ' + (n + 4)); s.setAttribute('class', 'pz-qr'); s.setAttribute('data-u', u); s.setAttribute('aria-hidden', 'true'); s.setAttribute('shape-rendering', 'crispEdges'); p.setAttribute('d', d); s.append(p); return s;
  }
