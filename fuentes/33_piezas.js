  /* ===================== Placas: imágenes para redes y para mandarle al propietario =====================
     Se dibujan en un canvas con la letra de la marca. Las medidas son sobre 1080 de ancho; «k» achica todo para las miniaturas. */
  var PI = { im: {} }, PI_T = {
    nav: { bg: '#012169', tx: '#FFFFFF', mu: '#A9BFF5', li: 'rgba(255,255,255,.22)', re: '#8FB4FF', ba: '#2F5CC4', su: '#0B2F86' },
    azu: { bg: '#1F69FF', tx: '#FFFFFF', mu: '#DCE7FF', li: 'rgba(255,255,255,.38)', re: '#FFFFFF', ba: '#6B9CFF', su: '#3A7BFF' },
    cie: { bg: '#DCE7FF', tx: '#012169', mu: '#3D5596', li: '#B4C8F5', re: '#1F69FF', ba: '#A9C2F6', su: '#CBDBFF' },
    pap: { bg: '#F3F5FB', tx: '#0B1B44', mu: '#566790', li: '#D3DBED', re: '#1F69FF', ba: '#C3D0EE', su: '#E7ECF8' }
  }, PI_F = { '45': [1080, 1350], '916': [1080, 1920], '11': [1080, 1080] };
  function piLienzo(w, h, k) { var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); var x = c.getContext('2d'); x.scale(k, k); x.textBaseline = 'alphabetic'; return { c: c, x: x, w: w, h: h }; }
  function piLetra(x, s, w, ls) { x.font = (w || 400) + ' ' + s + "px 'CB Juntos', Poppins, Montserrat, sans-serif"; if ('letterSpacing' in x) x.letterSpacing = ((ls || 0) * s).toFixed(2) + 'px'; }
  /* corta en renglones. Un número no se separa de lo que cuenta («29 años», «U$S 100») y no queda una palabra sola al final */
  function piPega(t) { return String(t == null ? '' : t).replace(/(U\$S|\$) (?=\d)/g, '$1\u00a0').replace(/(\d) (?=(años?|m²|meses|días|ambientes?|%|de cada)(?![\p{L}]))/gu, '$1\u00a0'); }
  function piRenglones(x, t, W) {
    var out = []; piPega(t).split('\n').forEach(function (p) {
      var R = [[]]; p.split(/[ \t]+/).filter(Boolean).forEach(function (w) { var u = R[R.length - 1]; if (u.length && x.measureText(u.concat([w]).join(' ')).width > W) R.push([w]); else u.push(w); });
      var n = R.length, a = R[n - 2], b = R[n - 1]; if (n > 1 && b.length === 1 && a.length > 2 && x.measureText(a[a.length - 1] + ' ' + b[0]).width <= W) b.unshift(a.pop()); R.forEach(function (l) { out.push(l.join(' ')); });
    }); return out;
  }
  /* escribe desde el borde de arriba de las mayúsculas y devuelve dónde termina la última línea. o: s tamaño, w peso, c color, W ancho, lh interlínea, ls separación, n renglones como mucho, a alineación */
  function piTexto(x, t, X, Y, o) {
    piLetra(x, o.s, o.w, o.ls); x.fillStyle = o.c; x.textAlign = o.a || 'left'; var L = o.W ? piRenglones(x, t, o.W) : [String(t)], lh = o.s * (o.lh || 1.2), al = o.s * 0.715; if (o.n && L.length > o.n) { L = L.slice(0, o.n); var u = L[o.n - 1]; while (u && x.measureText(u + '…').width > o.W) u = u.replace(/\s*\S$/, ''); L[o.n - 1] = u.replace(/[\s,.;:]+$/, '') + '…'; }
    L.forEach(function (l, i) { if (!o.no) x.fillText(l, X, Y + al + i * lh); }); return Y + al + (L.length - 1) * lh + o.s * 0.2;
  }
  /* el tamaño más grande con el que entra */
  function piEntra(x, t, W, H, o, mx, mn) { var s = mx, L, solo = piPega(t).split(/[ \t\n]+/); for (; s > mn; s -= Math.max(1, Math.round(s / 40))) { piLetra(x, s, o.w, o.ls); L = piRenglones(x, t, W); if ((L.length - 1) * s * (o.lh || 1.1) + s * 0.92 <= H && (!o.n || L.length <= o.n) && !solo.some(function (w) { return x.measureText(w).width > W; })) return s; } return mn; }
  function piCaja(x, X, Y, W, H, r, c) { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, W, H, r || 0); else x.rect(X, Y, W, H); if (c) { x.fillStyle = c; x.fill(); } }
  function piRaya(x, X, Y, W, c, g) { x.fillStyle = c; x.fillRect(X, Y, W, g || 2); }
  function piEstrella(x, X, Y, s, c) { x.save(); x.translate(X, Y); x.scale(s / 100, s / 100); x.beginPath(); [[50, 0], [61.8, 36.3], [100, 36.3], [69.1, 58.8], [80.9, 95.1], [50, 72.7], [19.1, 95.1], [30.9, 58.8], [0, 36.3], [38.2, 36.3]].forEach(function (p, i) { x[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); x.closePath(); x.fillStyle = c; x.fill(); x.restore(); }
  function piCubre(x, im, X, Y, W, H, r, fy) { x.save(); piCaja(x, X, Y, W, H, r || 0); x.clip(); var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = Math.max(W / iw, H / ih), dw = iw * k, dh = ih * k; x.imageSmoothingQuality = 'high'; x.drawImage(im, X + (W - dw) / 2, Y + (H - dh) * (fy == null ? 0.45 : fy), dw, dh); x.restore(); }
  /* prueba las fotos en orden y guarda la que anduvo: las de Tokko se pueden usar directo; las demás, por el proxy */
  function piFoto(F) {
    var L = (Array.isArray(F) ? F : [F]).filter(Boolean), k = L[0]; if (!k) return Promise.resolve(null); if (PI.im[k]) return PI.im[k];
    return (PI.im[k] = (async function () { for (var i = 0; i < L.length; i++) { var d = /^(data:|blob:)/.test(L[i]) || !/^https?:/.test(L[i]), im = await loadImg(L[i], !d); if (!im && !d) im = await loadImg(proxImg(L[i], 1400), true); if (im && im.naturalWidth) return im; } delete PI.im[k]; return null; })());
  }
  function piBlob(c, foto) { return new Promise(function (ok) { try { c.toBlob(function (b) { ok(b); }, foto ? 'image/jpeg' : 'image/png', 0.92); } catch (e) { ok(null); } }); }
  function piNombre(t, b) { return String(t).normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 70) + (b && /png/.test(b.type) ? '.png' : '.jpg'); }
  function piPuede(b) { try { return !!(b && navigator.canShare && navigator.canShare({ files: [new File([b], 'a.jpg', { type: b.type })] })); } catch (e) { return false; } }
  /* en el teléfono abre las aplicaciones para compartir; en la computadora la baja */
  function piManda(b, nom, tx) { if (!b) { toast('No se pudo armar la imagen. Probá de nuevo.', { kind: 'error' }); return Promise.resolve(''); } if (tx) try { navigator.clipboard.writeText(tx).catch(function () {}); } catch (e) {} if (esMovil() && piPuede(b)) return navigator.share({ files: [new File([b], piNombre(nom, b), { type: b.type })] }).then(function () { return 'si'; }, function (e) { return e && e.name === 'AbortError' ? '' : (saveFile(piNombre(nom, b), b), 'baja'); }); saveFile(piNombre(nom, b), b); return Promise.resolve('baja'); }
  /* quién firma: el asesor, o la oficina si la arma la oficina */
  function piQuien(a) { var p = a && (diaDe(a.id).perfil || {}); return a ? { n: aseFull(a), f: a.foto || p.foto || '', t: String(a.tel || p.tel || '').trim() } : { n: gConf.razon || 'Coldwell Banker Juntos', f: '', t: '', of: 1 }; }
  function piTel(t) { var d = String(t || '').replace(/\D/g, '').replace(/^54/, '').replace(/^9/, '').replace(/^0/, ''); return d.length === 10 ? (d.slice(0, 2) === '11' ? '11 ' + d.slice(2, 6) + '-' + d.slice(6) : d.slice(0, 3) + ' ' + d.slice(3, 6) + '-' + d.slice(6)) : String(t || ''); }
  /* pie con la firma, el logo y los matriculados. Devuelve dónde empieza */
  function piPie(x, T, q, w, h, M, b, im) {
    var c = acmConf(), l = String(c.mart || '').replace(/^MARTILLEROS RESPONSABLES:\s*/i, 'Martilleros responsables: '), y = h - b; if (l) piTexto(x, l, M, y - 15, { s: 19, w: 400, c: T.mu, W: w - 2 * M, n: 1 });
    var Y = y - 156, X = M, lg = im.logo; piRaya(x, M, Y, w - 2 * M, T.li, 2); if (!q.of) { x.save(); x.beginPath(); x.arc(M + 43, Y + 73, 43, 0, 7); x.fillStyle = T.ba; x.fill(); x.restore(); if (im.ase) piCubre(x, im.ase, M, Y + 30, 86, 86, 43, 0.3); else piTexto(x, q.n.split(/\s+/).map(function (p) { return p.charAt(0); }).join('').slice(0, 2).toUpperCase(), M + 43, Y + 61, { s: 33, w: 600, c: T.tx, a: 'center' }); X += 108; }
    piTexto(x, q.n, X, Y + 40, { s: 34, w: 600, c: T.tx, W: w - M - X - 150, n: 1, ls: -0.01 }); piTexto(x, [q.of ? c.oficina || '' : 'Coldwell Banker Juntos', piTel(q.t)].filter(Boolean).join(' · '), X, Y + 83, { s: 26, w: 400, c: T.mu, W: w - M - X - 150, n: 1 });
    if (lg) { var H = 96, W = H * lg.naturalWidth / lg.naturalHeight; x.drawImage(lg, w - M - W, Y + 25, W, H); } return Y;
  }
  function piLogo(T) { return piFoto([T.bg === '#012169' || T.bg === '#1F69FF' ? 'logo-juntos-blanco.png' : 'logo-juntos.png']); }

  /* ----- los dibujos de los datos ----- */
  var PI_G = {
    /* barras acostadas: L = [[nombre, valor, marcada]] */
    bar: function (x, T, g, X, Y, W, H) { var n = g.L.length, po = n < 3, h = Math.min(po ? 136 : 96, H / n), mx = Math.max.apply(null, g.L.map(function (l) { return l[1]; })), an = g.an || 270; g.L.forEach(function (l, i) { var y = Y + i * h, b = Math.min(po ? 66 : 38, h * 0.48), s = Math.min(po ? 36 : 34, h * 0.46), m = l[2]; piTexto(x, l[0], X, y + (h - s) / 2 + s * 0.12, { s: s, w: m ? 600 : 400, c: m ? T.tx : T.mu, W: an - 14, n: 1 }); piCaja(x, X + an, y + (h - b) / 2, Math.max(8, (W - an - (g.va || 128)) * l[1] / mx), b, [0, 7, 7, 0], m ? T.re : T.ba); piTexto(x, (g.pre || '') + fmtN(l[1], g.d || 0) + (g.suf || ''), X + W, y + (h - s) / 2 + s * 0.12, { s: s, w: 600, c: m ? T.tx : T.mu, a: 'right' }); }); },
    /* columnas de a pares: L = [[mes, este año, el año pasado]] */
    col: function (x, T, g, X, Y, W, H) { var n = g.L.length, a = W / n, b = H - 46, mx = Math.max.apply(null, g.L.map(function (l) { return Math.max(l[1] || 0, l[2] || 0); })); g.L.forEach(function (l, i) { var x0 = X + i * a, w = (a - 14) / 2, u = i === n - 1; if (l[2]) piCaja(x, x0 + 4, Y + b - b * l[2] / mx, w - 2, b * l[2] / mx, [5, 5, 0, 0], T.ba); if (l[1]) piCaja(x, x0 + 4 + w, Y + b - b * l[1] / mx, w, b * l[1] / mx, [5, 5, 0, 0], u ? T.re : T.tx); piTexto(x, l[0], x0 + a / 2, Y + b + 18, { s: 24, w: u ? 600 : 400, c: u ? T.tx : T.mu, a: 'center' }); }); },
    /* tabla corta: L = [[nombre, valor]] */
    lis: function (x, T, g, X, Y, W, H) { var n = g.L.length, h = Math.min(92, H / n); g.L.forEach(function (l, i) { var y = Y + i * h, s = Math.min(38, h * 0.44); piRaya(x, X, y, W, T.li, 2); piTexto(x, l[0], X, y + (h - s) / 2 + s * 0.14, { s: s, w: 400, c: T.tx, W: W - 180, n: 1 }); piTexto(x, l[1], X + W, y + (h - s) / 2 + s * 0.14, { s: s, w: 600, c: T.tx, a: 'right' }); }); },
    /* 1 de cada n, con casitas */
    cas: function (x, T, g, X, Y, W, H) { var n = g.n, a = Math.min((W - (n - 1) * 34) / n, H * 0.92, 210), t = n * a + (n - 1) * 34; for (var i = 0; i < n; i++) { var x0 = X + i * (a + 34), y0 = Y + (H - a) / 2, m = i === n - 1; x.beginPath(); x.moveTo(x0, y0 + a * 0.44); x.lineTo(x0 + a / 2, y0); x.lineTo(x0 + a, y0 + a * 0.44); x.lineTo(x0 + a * 0.88, y0 + a * 0.44); x.lineTo(x0 + a * 0.88, y0 + a); x.lineTo(x0 + a * 0.12, y0 + a); x.lineTo(x0 + a * 0.12, y0 + a * 0.44); x.closePath(); x.fillStyle = m ? T.re : T.ba; x.fill(); if (m) { x.strokeStyle = T.bg; x.lineWidth = a * 0.07; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(x0 + a / 2, y0 + a * 0.42); x.lineTo(x0 + a / 2, y0 + a * 0.78); x.moveTo(x0 + a * 0.36, y0 + a * 0.64); x.lineTo(x0 + a / 2, y0 + a * 0.78); x.lineTo(x0 + a * 0.64, y0 + a * 0.64); x.stroke(); } } return t; },
    /* años: un cuadrado por año, el último por la mitad */
    ano: function (x, T, g, X, Y, W, H) { var n = Math.ceil(g.v), f = n > 12 ? Math.ceil(n / 2) : n, r = Math.ceil(n / f), a = Math.min((W - (f - 1) * 14) / f, (H - (r - 1) * 14) / r, 110); for (var i = 0; i < n; i++) { var x0 = X + (i % f) * (a + 14), y0 = Y + Math.floor(i / f) * (a + 14), p = Math.min(1, g.v - i); piCaja(x, x0, y0, a, a, 10, T.ba); if (p > 0.02) { x.save(); piCaja(x, x0, y0, a, a, 10); x.clip(); x.fillStyle = i === 0 || p < 1 ? T.re : T.tx; x.fillStyle = T.re; x.fillRect(x0, y0, a * p, a); x.restore(); } } },
    /* línea: L = [[etiqueta, valor o null]] */
    lin: function (x, T, g, X, Y, W, H) { var V = g.L.map(function (l) { return l[1]; }).filter(function (v) { return v != null; }), mn = Math.min.apply(null, V), mx = Math.max.apply(null, V), r = mx - mn || 1, b = H - 48, P = []; g.L.forEach(function (l, i) { var px = X + 8 + i * (W - 16) / (g.L.length - 1), py = Y + 44 + (1 - (l[1] - mn + r * 0.3) / (r * 1.3)) * (b - 44); if (l[1] != null) P.push([px, py, l]); if (l[0]) piTexto(x, l[0], i === g.L.length - 1 ? X + W : i ? px : X, Y + b + 20, { s: 24, w: 400, c: T.mu, a: i === g.L.length - 1 ? 'right' : i ? 'center' : 'left' }); }); x.beginPath(); P.forEach(function (p, i) { x[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); x.strokeStyle = T.re; x.lineWidth = 7; x.lineJoin = x.lineCap = 'round'; x.stroke(); x.lineTo(P[P.length - 1][0], Y + b); x.lineTo(P[0][0], Y + b); x.closePath(); x.globalAlpha = 0.14; x.fillStyle = T.re; x.fill(); x.globalAlpha = 1; P.forEach(function (p, i) { var u = i === P.length - 1; if (!u && !p[2][2]) return; x.beginPath(); x.arc(p[0], p[1], u ? 12 : 8, 0, 7); x.fillStyle = T.re; x.fill(); if (!u) piTexto(x, fmtN(p[2][1]), p[0], p[1] - 44, { s: 26, w: 600, c: T.tx, a: 'center' }); }); }
  };
  /* la placa: s = { kick, mes, big, t, sub, g: dibujo, fu: fuente, tema, f: formato, foto, com } · las noticias no llevan «big» */
  async function piPlaca(s, q, k) {
    var T = PI_T[s.tema] || PI_T.nav, F = PI_F[s.f] || PI_F['45'], w = F[0], h = F[1], his = s.f === '916', M = 72, L = piLienzo(w, h, k || 1), x = L.x; await letraCB();
    var im = await Promise.all([piLogo(T), q.of || !q.f ? null : piFoto([q.f]), s.foto ? piFoto(s.foto) : null, s.foto ? piLogo(PI_T.nav) : null]); im = { logo: im[0], ase: im[1], foto: im[2] }; var ft = im.foto || s.grande; /* las operaciones sin foto llevan la estrella en su lugar */
    x.fillStyle = T.bg; x.fillRect(0, 0, w, h); if (!s.big && !ft) piEstrella(x, w * 0.52, his ? h * 0.36 : h * 0.3, w * 0.86, T.su); var top = his ? 210 : 70, y1 = piPie(x, T, q, w, h, M, his ? 210 : 44, im), y0;
    function kick(c, c2, y) { piEstrella(x, M, y - 3, 32, c2); piTexto(x, s.kick, M + 46, y, { s: 34, w: 500, c: c }); if (s.mes) piTexto(x, s.mes, w - M, y, { s: 30, w: 400, c: c, a: 'right' }); }
    if (ft) { var hf = Math.round(h * (his ? 0.44 : s.f === '11' ? 0.4 : 0.43) * (s.grande ? 1.3 : 1)); if (im.foto) { piCubre(x, im.foto, 0, 0, w, hf); var gr = x.createLinearGradient(0, 0, 0, top + 170); gr.addColorStop(0, 'rgba(0,14,54,.72)'); gr.addColorStop(1, 'rgba(0,14,54,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, hf); } else { x.save(); x.beginPath(); x.rect(0, 0, w, hf); x.clip(); x.fillStyle = T.su; x.fillRect(0, 0, w, hf); x.globalAlpha = 0.55; piEstrella(x, w * 0.3, -hf * 0.1, hf * 1.04, T.bg); x.restore(); } kick(im.foto ? '#FFFFFF' : T.tx, im.foto ? '#FFFFFF' : T.re, top); y0 = hf + 54; }
    else { kick(T.mu, T.re, top); y0 = top + (s.f === '11' ? 84 : 112); }
    var W = w - 2 * M, y = y0, fin = y1 - (s.f === '11' ? 34 : 48);
    if (s.big) {
      var z = piEntra(x, s.big, W, ft ? 190 : s.f === '11' ? 210 : 300, { w: 700, ls: -0.05, n: 1 }, ft ? 190 : s.f === '11' ? 220 : 310, 80), tz = ft ? 42 : s.f === '11' ? 42 : 52; y = piTexto(x, s.big, M - z * 0.03, y, { s: z, w: 700, ls: -0.05, c: T.tx }) + (s.f === '11' ? 8 : 24);
      y = piTexto(x, s.t, M, y, { s: tz, w: 400, c: T.tx, W: W, lh: 1.2, ls: -0.01, n: 4 }) + 14; if (s.sub && !(ft && s.f === '11')) y = piTexto(x, s.sub, M, y + 8, { s: Math.round(tz * 0.72), w: 400, c: T.mu, W: W, lh: 1.28, n: 2 }) + 8;
      var yf = fin - 24; if (s.fu) piTexto(x, 'Fuente: ' + s.fu, M, yf, { s: 24, w: 400, c: T.mu, W: W, n: 1 }); var alto = yf - 42 - (y + 34); if (s.g && !ft && alto > 110) { var ma = { bar: ((s.g.L || []).length < 3 ? 136 : 96) * (s.g.L || []).length, lis: 92 * (s.g.L || []).length, cas: 300, ano: 260, col: 460, lin: 460 }[s.g.k] || 400, H = Math.min(alto, ma); PI_G[s.g.k](x, T, s.g, M, yf - 42 - H - Math.max(0, (alto - H) * 0.35), W, H); }
    } else {
      var yb = fin, co = String(s.com || '').trim(); if (s.fu) { piTexto(x, s.fu, M, yb - 26, { s: 28, w: 500, c: T.mu, W: W, n: 1 }); yb -= 74; }
      if (co) { piLetra(x, 34, 400); var n = Math.min(5, piRenglones(x, co, W - 80).length), hc = n * 44 + 58; piCaja(x, M, yb - hc, W, hc, 20, T.tx); piTexto(x, co, M + 40, yb - hc + 34, { s: 34, w: 400, c: T.bg, W: W - 80, lh: 1.3, n: 5 }); yb -= hc + 44; }
      var hs = yb - y, zt = piEntra(x, s.t, W, hs, { w: 700, ls: -0.035, lh: 1.07 }, s.f === '916' ? 128 : 112, 40); piTexto(x, s.t, M, y, { s: zt, w: 700, ls: -0.035, lh: 1.07, c: T.tx, W: W });
    }
    return L.c;
  }
