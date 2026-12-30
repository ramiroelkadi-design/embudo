  /* ===================== El informe del mes, para mandar al grupo =====================
     Es aparte de las láminas: las láminas se presentan, esto se lee en el teléfono. Un PDF angosto (360 × 720 puntos, la forma de una pantalla), con letra de verdad y links que se tocan.
     «imDatos» junta lo del mes y «imPDF» lo dibuja. Como lo leen todos los asesores no van clientes, comisiones, montos de los cierres ni objetivos, y venta y alquiler van siempre separados.
     Lo elegido queda en ajustes/gestion.infMes = { no: [partes apagadas] }. */
  var IM_S = [['cap', 'Captaciones del mes'], ['con', 'Consultas, por semana y por mes'], ['bus', 'Las más consultadas'], ['cie', 'Cierres del mes'], ['m2', 'Valor del m²: publicado y de cierre'], ['esc', 'Escrituras'], ['mer', 'Dólar, crédito y datos para usar'], ['not', 'Noticias, con su link']];

  /* ----- qué noticias sirven: de qué tratan pesa más que la fecha. Lo usan el informe y la lámina ----- */
  var MER_TEMA = [['cre', 5, /credito|hipotec|\buva\b/], ['esc', 5, /escritur|compraventa|ventas? de (propiedades|inmuebles|viviendas|departamentos)|se vendieron|operaciones/], ['imp', 5, /impuesto|ganancias|\bsellos\b|gastos para comprar|\bitl\b|\bfallo\b|\bcorte\b|decreto|\bley\b/], ['alq', 4, /alquiler|inquilin/], ['pre', 4, /precio|\bm2\b|m²|metro cuadrado|valoriz|\bvalor|cuanto (cuesta|sale|vale)/], ['dem', 4, /demanda|oferta|compradores|mas buscad|mercado inmobiliario|mapa inmobiliario/], ['exp', 2, /expensa|consorcio/]];
  function merPeso(n) {
    var t = norm((n.t || '') + ' ' + (n.dia ? n.c || '' : '')), p = 0, k = ''; MER_TEMA.forEach(function (x) { if (x[2].test(norm(n.t || ''))) { if (!k) k = x[0]; p += k === x[0] ? x[1] : 1; } else if (x[2].test(t)) p += 1; });
    if (/zona norte|vicente lopez|olivos|la lucila|florida|munro|san isidro|martinez|san fernando|tigre|nordelta|pilar|escobar|san martin|gba/.test(t)) p += 4; else if (/caba|ciudad|provincia|buenos aires|porten/.test(t)) p += 1;
    if (/mejores casas|unica casa|esta casa|casa de .* (metros|anos)|mimetiz|arquitect|disen|decor|origami|\blujo|secreto|nadie imagina|del mundo|latinoamerica|parece una|por dentro|famos/.test(t)) p -= 9;
    if (/cordoba|mendoza|rosario|neuquen|santa fe|salta|tucuman|bariloche|mar del plata|costa atlantica|espana|estados unidos/.test(t)) p -= 4;
    return { p: p + (n.dia ? 2 : 0), k: k };
  }
  /* las n que van: primero las que eligió la oficina; después las que más sirven, sin más de dos del mismo tema */
  function merElige(n, desde) {
    var L = merNot(), S = L.filter(function (x) { return x.p; }), C = {}, hoy = todayStr(); function nue(x) { return x.f && x.f >= (desde || addDaysStr(hoy, -35)); }
    L.filter(function (x) { return !x.p && nue(x); }).map(function (x) { var w = merPeso(x); return { n: x, k: w.k, p: w.p, o: w.p - Math.min(3, haceD(x.f) / 10) }; }).filter(function (x) { return x.p >= 4; }).sort(function (a, b) { return b.o - a.o || (a.n.f < b.n.f ? 1 : -1); })
      .forEach(function (x) { if (S.length >= n || (C[x.k] || 0) > 1) return; C[x.k] = (C[x.k] || 0) + 1; S.push(x.n); }); return S.slice(0, n);
  }

  /* ----- las escrituras, dichas para que se entiendan solas: qué mes, contra cuál y dónde. {t: título, s: el año} ----- */
  function escDice(o) {
    var e = o.esc, em = merEscM(o), y = +em.slice(0, 4), mes = MESES[+em.slice(5) - 1], ig = Math.abs(e.a) < 1, b = ((e.S || {})[y - 1] || [])[+em.slice(5) - 1], t = '';
    if (e.ac && e.aca != null) t = Math.abs(e.aca) < 1.5 ? 'En todo el año van ' + fmtN(e.ac) + ': casi las mismas que en igual período de ' + (y - 1) + ' (' + merPct(e.aca) + ' ' + merSube(e.aca) + ').' : 'En todo el año van ' + fmtN(e.ac) + ': ' + merPct(e.aca) + ' ' + merSube(e.aca) + ' que en igual período de ' + (y - 1) + '.';
    if (t && !ig && ((e.a > 0) !== (e.aca > 0) || Math.abs(e.aca) < 1.5)) t = 'Esa ' + (e.a > 0 ? 'suba' : 'baja') + ' es solo de ' + mes.toLowerCase() + '. ' + t;
    return { m: cap(mes.toLowerCase()), y: y, b: b, c: cap(mes.toLowerCase()) + ': ' + (ig ? 'las mismas escrituras que un año antes' : merPct(e.a) + ' ' + merSube(e.a) + ' escrituras que un año antes'), t: ig ? 'En ' + mes.toLowerCase() + ' se escrituró lo mismo que un año antes' : 'En ' + mes.toLowerCase() + ' se escrituró ' + merPct(e.a) + ' ' + merSube(e.a) + ' que un año antes', s: t };
  }

  /* ----- los datos ----- */
  function imFin(mes) { return addDaysStr(merAntes(mes, -1) + '-01', -1); }
  function imOp(p) { return !p ? '' : capVenta(p) ? 'v' : (p.ops || []).some(function (o) { return /alq/i.test(o.op); }) ? 'a' : ''; }
  function imLoc(l) { var c = l ? locCanon(l) : null; return (c && c.n) || (/^caba$/i.test(l || '') ? 'CABA' : l) || ''; }
  function imProp(p) {
    var v = capVenta(p) || (p.ops || []).filter(function (o) { return o.precio; })[0], m = capM2(p), u = capPrecioUSD(p), r = capResultado(p), a = gGet('asesores', capAse(p));
    return { p: p, id: p.id, foto: fotosDe(p), d: dirPub(p.dir || p.titulo || ''), z: imLoc(p.loc), ti: p.tipo || '', amb: +p.amb || 0, m2: m, op: imOp(p), pr: v && v.precio ? money(v.precio, v.mon) : 'A consultar', per: v && /temp/i.test(v.op) ? 'temporario' : v && !/venta/i.test(v.op) ? 'por mes' : '', usd: u, um: u && m >= 15 ? Math.round(u / m) : null, q: a ? aseFull(a) : '', url: /^https:\/\/\S+$/.test(p.url || '') ? p.url : '', dias: capAntes(p) ? null : capAge(p),
      es: r === 'reservada' ? 'Reservada' : r === 'vendida' ? 'Vendida' : r === 'alquilada' ? 'Alquilada' : p.estado === 'baja' ? 'Ya no está publicada' : '' };
  }
  function imCuenta(L, fn) { var O = {}; L.forEach(function (x) { var k = fn(x); if (k) O[k] = (O[k] || 0) + 1; }); return Object.keys(O).map(function (k) { return [k, O[k]]; }).sort(function (a, b) { return b[1] - a[1] || a[0].localeCompare(b[0], 'es'); }); }
  function imDatos(mes) {
    var hoy = todayStr(), act = mes === hoy.slice(0, 7), h = act ? hoy : imFin(mes), D = { mes: mes, n: cap(MESES[+mes.slice(5) - 1]), y: mes.slice(0, 4), par: act, hasta: h, h: 'al ' + merFecha(h) }, M = [], i;
    for (i = 3; i >= 0; i--) M.push(merAntes(mes, i)); function et(m) { return MES3[+m.slice(5) - 1]; }
    /* si el mes no terminó, se compara con los mismos días del mes anterior */
    var ant = M[2], corte = D.par ? ant + '-' + ('0' + Math.min(+h.slice(8), +imFin(ant).slice(8))).slice(-2) : imFin(ant); D.an = MESES[+ant.slice(5) - 1].toLowerCase(); D.va = 'con ' + (D.par ? 'el 1 al ' + +corte.slice(8) + ' de ' : '') + MESES[+ant.slice(5) - 1].toLowerCase();

    /* captaciones: las del primer mes con Tokko quedan afuera, porque esa fecha es la de la carga */
    var C = capCuenta(capUnicas(G.captaciones)).filter(function (p) { return !capAntes(p); }), h0 = hdMes() || (hdDesde().c || ''), Mc = M.filter(function (m) { return !h0 || m + '-05' >= h0; });
    function capD(a, b, op) { return C.filter(function (p) { var f = capAlta(p); return f >= a && f <= b && (!op || imOp(p) === op); }); }
    var L = capD(mes + '-01', h).map(imProp), V = L.filter(function (x) { return x.op === 'v'; }), A = L.filter(function (x) { return x.op === 'a'; }), Q = V.map(function (x) { return x.usd; }).filter(Boolean).sort(function (a, b) { return a - b; });
    function ord(a, b) { return (a.usd || 1e12) - (b.usd || 1e12) || a.z.localeCompare(b.z, 'es'); } function pes(x) { var o = (x.p.ops || [])[0] || {}; return toUSD(+o.precio || 0, o.mon) || 1e12; }
    if (L.length) D.cap = { V: V.sort(ord), A: A.sort(function (a, b) { return pes(a) - pes(b); }), vV: Mc.indexOf(ant) < 0 ? null : capD(ant + '-01', corte, 'v').length, vA: Mc.indexOf(ant) < 0 ? null : capD(ant + '-01', corte, 'a').length, M: Mc.map(function (m) { var b = m === mes ? h : imFin(m); return [et(m), capD(m + '-01', b, 'v').length, capD(m + '-01', b, 'a').length]; }), z: imCuenta(V, function (x) { return x.z; }), zA: imCuenta(A, function (x) { return x.z; }), t: imCuenta(V, function (x) { return x.ti; }), med: Q.length > 4 ? (Q[Math.floor((Q.length - 1) / 2)] + Q[Math.ceil((Q.length - 1) / 2)]) / 2 : null };

    /* consultas: cada vez que alguien consultó. Las de propiedades que ya no están en Tokko no se sabe si eran de venta o de alquiler */
    var R = consAll(), E = [], min = '9'; R.forEach(function (r) { var p = r.tid ? capPorTid(r.tid) : null, op = imOp(p), t = cpNom((r.p || [])[0]); t = t === 'Web' ? 'Nuestra web' : t === 'Otro' ? 'Otros' : t; r.fs.forEach(function (f) { f = String(f).slice(0, 10); if (f < min) min = f; E.push({ f: f, tid: r.tid, op: op, po: t, p: p }); }); });
    function conD(a, b) { return E.filter(function (e) { return e.f >= a && e.f <= b; }); } function tres(K) { return [K.filter(function (e) { return e.op === 'v'; }).length, K.filter(function (e) { return e.op === 'a'; }).length, K.filter(function (e) { return !e.op; }).length]; }
    var K = conD(mes + '-01', h), Mk = M.filter(function (m) { return m + '-03' >= min; });
    if (K.length) {
      var W = [], lu = addDaysStr(mes + '-01', -((parseDay(mes + '-01').getDay() + 6) % 7)), dd = function (f) { return +f.slice(8) + '/' + +f.slice(5, 7); }; for (; lu <= h; lu = addDaysStr(lu, 7)) { var su = addDaysStr(lu, 6); if (su < min) continue; W.push([dd(lu) + ' al ' + dd(su)].concat(tres(conD(lu, su))).concat([su > hoy ? 1 : 0])); }
      var KV = K.filter(function (e) { return e.op === 'v'; }), T = tres(K), B = [[0, 80, 'Hasta 80 mil'], [80, 120, '80 a 120 mil'], [120, 180, '120 a 180 mil'], [180, 300, '180 a 300 mil'], [300, 1e9, 'Más de 300 mil']];
      D.con = { n: K.length, t: T, va: Mk.indexOf(ant) < 0 ? null : conD(ant + '-01', corte).length, W: W, M: Mk.map(function (m) { return [et(m)].concat(tres(conD(m + '-01', m === mes ? h : imFin(m)))); }), po: imCuenta(K, function (e) { return e.po; }).sort(function (a, b) { return (a[0] === 'Otros') - (b[0] === 'Otros') || b[1] - a[1]; }), z: imCuenta(KV, function (e) { return imLoc(e.p.loc); }), am: imCuenta(KV, function (e) { var a = +e.p.amb || 0; return !a ? '' : a > 3 ? '4 o más ambientes' : a === 1 ? '1 ambiente' : a + ' ambientes'; }), pr: B.map(function (b) { return [b[2], KV.filter(function (e) { var u = (capPrecioUSD(e.p) || 0) / 1000; return u && u > b[0] && u <= b[1]; }).length]; }).filter(function (b) { return b[1]; }) };
      /* las más consultadas, de lo que sigue publicado */
      var ul = addDaysStr(h, -6), O = {}; K.forEach(function (e) { if (!e.p || e.p.estado === 'baja') return; var o = O[e.p.id] = O[e.p.id] || { p: e.p, n: 0, u: 0, P: {} }; o.n++; if (e.f >= ul) o.u++; o.P[e.po] = (o.P[e.po] || 0) + 1; });
      var X = Object.keys(O).map(function (k) { return O[k]; }).sort(function (a, b) { return b.n - a.n || b.u - a.u; }), tp = function (op, n) { return X.filter(function (o) { return imOp(o.p) === op && o.n > 1; }).slice(0, n).map(function (o) { var q = Object.keys(o.P).sort(function (a, b) { return o.P[b] - o.P[a]; })[0]; return Object.assign(imProp(o.p), { n: o.n, u: o.u, po: q, pn: o.P[q] }); }); };
      D.bus = { V: tp('v', 7), A: tp('a', 5) }; if (!D.bus.V.length && !D.bus.A.length) delete D.bus;
    }

    /* cierres, sin montos */
    var Z = cierresDe(+D.y, +mes.slice(5)).filter(function (c) { return String(c.fecha).slice(0, 10) <= h; }).sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; }), Za = cierresDe(+ant.slice(0, 4), +ant.slice(5)).filter(function (c) { return String(c.fecha).slice(0, 10) <= corte; });
    function cl(op) { return Z.filter(function (c) { return (c.operacion === 'venta') === op; }).map(function (c) { var p = capDeX(c); return { d: dirPub(c.direccion || ''), z: imLoc(c.localidad || (p && p.loc)), q: cParts(c).map(function (x) { var a = gGet('asesores', x.id); return a ? aseFull(a) : ''; }).filter(Boolean).join(' y ') }; }); }
    if (Z.length) D.cie = { V: cl(true), A: cl(false), vV: Za.filter(function (c) { return c.operacion === 'venta'; }).length, vA: Za.filter(function (c) { return c.operacion !== 'venta'; }).length };

    /* mercado: lo último publicado, con su mes. El m² de nuestras ventas sale recién con ocho o más que tengan la superficie */
    var o = merOf(), de = addDaysStr(h, -365), N = vendidosDB().filter(function (v) { return /^(propia|propia-st|busqueda)$/.test(v.fuente) && v.fecha >= de && v.fecha <= h; }), N2 = N.filter(function (v) { return v.m2 >= 15 && v.cierre && /depart|ph/i.test(v.tipo); });
    D.m2 = { o: o, L: o.z.filter(function (z) { return ['La Lucila', 'Vicente López', 'Olivos', 'Munro'].indexOf(z[0]) >= 0; }), P: o.pa.filter(function (z) { return ['San Isidro', 'Tigre', 'San Fernando', 'Pilar'].indexOf(z[0]) >= 0; }), B: o.z.filter(function (z) { return ['Palermo', 'Núñez'].indexOf(z[0]) >= 0; }), c: o.cie && o.cie.v && merAntes(o.mes, 4) <= (o.cie.mes || '') ? o.cie : null, n: N.length, k: N2.length, pro: N2.length >= 8 ? N2.reduce(function (s, v) { return s + v.cierre / v.m2; }, 0) / N2.length : null };
    if (o.esc && o.esc.n) D.esc = o.esc; D.mer = { ind: REU.ind, dat: merDatos().filter(function (x) { return x[0] !== 'zna'; }) }; return D;
  }
  /* el texto para acompañarlo */
  function imTexto(D) {
    function n(v, a, b) { return v + ' ' + (v === 1 ? a : b); } var L = ['*Informe de ' + D.n.toLowerCase() + '*' + (D.par ? ', ' + D.h : '')];
    if (D.cap) L.push('• Captaciones: ' + [n(D.cap.V.length, 'en venta', 'en venta'), n(D.cap.A.length, 'en alquiler', 'en alquiler')].join(' y ') + '.'); if (D.con) L.push('• Consultas: ' + fmtN(D.con.n) + '.'); if (D.cie) L.push('• Cierres: ' + n(D.cie.V.length, 'venta', 'ventas') + ' y ' + n(D.cie.A.length, 'alquiler', 'alquileres') + '.');
    L.push('Adentro están las propiedades nuevas y las más consultadas, con el link de cada aviso.'); return L.join('\n');
  }

  /* ----- el PDF ----- */
  async function imPDF(D, no, nws, dice) {
    var J = await loadJsPDF(), LF = await letraCB(), W = 360, H = 720, M = 22, CW = W - 2 * M, doc = new J({ unit: 'pt', format: [W, H], compress: true }), pg = 1, y = 0, fondo = null;
    var C = { nav: [1, 33, 105], azu: [31, 105, 255], cie: [220, 231, 255], pap: [243, 245, 251], tin: [11, 27, 68], gri: [86, 103, 144], lin: [211, 219, 237], bar: [150, 180, 245], sin: [214, 221, 236], bla: [255, 255, 255], cel: [143, 180, 255], ver: [10, 122, 75] };
    CBL_W.forEach(function (w) { if (LF[w[0]]) { doc.addFileToVFS('CB-' + w[0] + '.ttf', LF[w[0]]); doc.addFont('CB-' + w[0] + '.ttf', 'CBJ', w[0].toLowerCase()); } });
    function si(k) { return no.indexOf(k) < 0; } function F(w, s, c, ls) { doc.setFont('CBJ', w); doc.setFontSize(s); doc.setTextColor.apply(doc, c || C.tin); doc.setCharSpace((ls || 0) * s); }
    /* escribe desde arriba de las mayúsculas y devuelve dónde termina. op: a (alineado), W (ancho), n (renglones), k (interlínea), ls (espacio entre letras) */
    function T(t, X, Y, w, s, c, op) {
      op = op || {}; F(w, s, c, op.ls); t = piPega(t); if (op.n === 1) { while (s > 9.6 && doc.getTextWidth(t) > op.W) doc.setFontSize(s -= 0.4); if (doc.getTextWidth(t) > op.W) { while (t.length > 3 && doc.getTextWidth(t + '…') > op.W) t = t.slice(0, -1); t = t.replace(/[\s,.;:·]+$/, '') + '…'; } } var L = op.W && op.n !== 1 ? doc.splitTextToSize(t, op.W) : [t], k = op.k || 1.35, b = Y + s * 0.72;
      if (op.n && L.length > op.n) { L = L.slice(0, op.n); var u = L[op.n - 1]; while (u.length > 3 && doc.getTextWidth(u + '…') > op.W) u = u.slice(0, -1); L[op.n - 1] = u.replace(/[\s,.;:]+$/, '') + '…'; }
      L.forEach(function (l, i) { doc.text(l, op.a === 'right' && op.ls ? X - op.ls * s * l.length : X, b + i * s * k, op.a ? { align: op.a } : undefined); }); doc.setCharSpace(0); return b + (L.length - 1) * s * k + s * 0.24;
    }
    function an(t, w, s) { F(w, s); return doc.getTextWidth(piPega(t)); } function caja(X, Y, w, h, c, r) { doc.setFillColor.apply(doc, c); if (r) doc.roundedRect(X, Y, w, h, r, r, 'F'); else doc.rect(X, Y, w, h, 'F'); } function raya(Y, c, X, w) { caja(X == null ? M : X, Y, w || CW, 0.8, c || C.lin); }
    function estrella(X, Y, s, c) { doc.setFillColor.apply(doc, c); var P = [[50, 0], [61.8, 36.3], [100, 36.3], [69.1, 58.8], [80.9, 95.1], [50, 72.7], [19.1, 95.1], [30.9, 58.8], [0, 36.3], [38.2, 36.3]].map(function (v) { return [X + v[0] * s / 100, Y + v[1] * s / 100]; }), Q = P.slice(1).concat([P[0]]).map(function (v, i) { return [v[0] - P[i][0], v[1] - P[i][1]]; }); doc.lines(Q, P[0][0], P[0][1], [1, 1], 'F', true); }
    function hoja() { doc.addPage([W, H]); pg++; fondo = C.bla; caja(0, 0, W + 1, H + 1, C.bla); estrella(M, 21, 9, C.azu); T('Informe de ' + D.n.toLowerCase() + ' ' + D.y, M + 15, 22, 'medium', 9.5, C.gri); T(String(pg), W - M, 22, 'medium', 9.5, C.gri, { a: 'right' }); y = 50; }
    function hay(h) { if (y + h > H - 24) { hoja(); return true; } return false; }
    /* cada parte arranca en hoja nueva, salvo que en la que está quede lugar de sobra (h, lo que necesita) */
    function tit(t, sub, h) { if (pg === 1 || y > 380 || y + (h || 999) > H - 24) hoja(); else y += 26; y = T(t, M, y, 'bold', 27, C.tin, { ls: -0.025, W: CW, k: 1.1 }) + 9; if (sub) y = T(sub, M, y, 'regular', 12, C.gri, { W: CW, k: 1.42 }) + 6; y += 10; }
    function st(t, h, sub) { if (!hay(h || 90) && y > 60) y += 12; y = T(t, M, y, 'semibold', 14.5, C.tin, { W: CW, k: 1.2 }) + 5; if (sub) y = T(sub, M, y + 1, 'regular', 10.5, C.gri, { W: CW, k: 1.38 }) + 3; y += 7; }
    function esq(X, Y, w, h, r) { doc.setFillColor.apply(doc, fondo || C.bla); var k = r * 0.5523, u = 0.8; [[X, Y, 1, 1], [X + w, Y, -1, 1], [X, Y + h, 1, -1], [X + w, Y + h, -1, -1]].forEach(function (e) { doc.lines([[0, e[3] * (r + u)], [e[2] * u, 0], [0, -e[3] * k, e[2] * (r - k), -e[3] * r, e[2] * r, -e[3] * r], [0, -e[3] * u], [-e[2] * (r + u), 0]], e[0] - e[2] * u, e[1] - e[3] * u, [1, 1], 'F', true); }); }
    async function foto(F0, X, Y, w, h, r) { for (var i = 0; i < Math.min(3, F0.length); i++) { var b = null; try { b = await imgBox(F0[i], w * 0.3, h * 0.3, true); } catch (e) {} if (b) { doc.addImage(b.d, 'JPEG', X, Y, w, h, undefined, 'FAST'); if (r) esq(X, Y, w, h, r); return; } } caja(X, Y, w, h, C.cie, r); estrella(X + w / 2 - 8, Y + h / 2 - 8, 16, C.cel); }
    /* más o menos que antes, con su flecha. Con pocos casos el porcentaje engaña: van los dos números */
    function vari(a, b, X, Y, c, corto) { if (b == null) return; var t = a === b ? 'igual' : corto ? 'antes ' + fmtN(b) : fmtN(b) + ' en ' + D.an; if (b >= 30) { var v = a / b - 1; t = Math.abs(v) < 0.005 ? 'sin cambios' : pctTxt(Math.abs(v), 0) + (v > 0 ? ' más' : ' menos'); } T(t, X, Y, 'medium', 10.5, c || C.gri); }
    /* renglones con barra partida: venta en azul oscuro, alquiler en celeste y lo que no se sabe en gris. L = [[nombre, venta, alquiler, sin dato, (incompleta)]] */
    function pares(L, a) {
      var mx = Math.max.apply(null, L.map(function (l) { return l[1] + l[2] + (l[3] || 0); }).concat([1])), h = 25, w = CW - a - 40; L.forEach(function (l, i) {
        hay(h); var X = M + a, tot = l[1] + l[2] + (l[3] || 0), u = i === L.length - 1; T(l[0], M, y + 8, u ? 'semibold' : 'regular', 11, u ? C.tin : C.gri); [[l[1], C.nav], [l[2], C.bar], [l[3] || 0, C.sin]].forEach(function (z) { if (!z[0]) return; var q = Math.max(1.5, w * z[0] / mx); caja(X, y + 5, q, 14, z[1]); if (q > 24) T(fmtN(z[0]), X + q / 2, y + 8.6, 'semibold', 9.5, z[1] === C.nav ? C.bla : C.tin, { a: 'center' }); X += q + 1; }); T(fmtN(tot) + (l[4] ? '*' : ''), W - M, y + 8, 'semibold', 11.5, C.tin, { a: 'right' }); y += h;
      }); y += 4;
    }
    function clave(sinD) { var X = M; [['Venta', C.nav], ['Alquiler', C.bar], sinD ? ['Ya no publicadas', C.sin] : null].filter(Boolean).forEach(function (k) { caja(X, y, 9, 9, k[1]); T(k[0], X + 13, y + 1.2, 'regular', 10, C.gri); X += 28 + an(k[0], 'regular', 10); }); y += 18; }
    function barras(L, a, op) { op = op || {}; var mx = Math.max.apply(null, L.map(function (l) { return l[1]; }).concat([1])), h = op.h || 23, va = op.va || 40; L.forEach(function (l, i) { hay(h); var m = op.no ? 0 : !i; T(l[0], M, y + 7, m ? 'semibold' : 'regular', 11, m ? C.tin : C.gri, { W: a - 6, n: 1 }); caja(M + a, y + 6, Math.max(2, (CW - a - va) * l[1] / mx), 11, m ? C.azu : C.bar); T((op.pre || '') + fmtN(l[1]), W - M, y + 7, 'semibold', 11, C.tin, { a: 'right' }); y += h; }); y += 4; }
    /* dos números, uno al lado del otro: venta y alquiler */
    function dos(a, b, va, vb, ta, tb) { var w = (CW - 10) / 2; [[a, va, ta || 'en venta', C.nav, C.bla, C.cel], [b, vb, tb || 'en alquiler', C.cie, C.tin, C.gri]].forEach(function (k, i) { var X = M + i * (w + 10); caja(X, y, w, va == null && vb == null ? 72 : 88, k[3], 10); T(fmtN(k[0]), X + 14, y + 15, 'bold', 38, k[4], { ls: -0.04 }); T(k[2], X + 14, y + 52, 'medium', 12, k[4]); vari(k[0], k[1], X + 14, y + 69, k[5]); }); y += va == null && vb == null ? 82 : 98; }
    function linea(x) { return [x.ti, x.amb ? x.amb + ' amb.' : '', x.m2 ? fmtN(x.m2) + ' m²' : ''].filter(Boolean).join(' · '); }
    function notaP(t) { hay(26); y = T(t, M, y + 2, 'regular', 9.5, C.gri, { W: CW, k: 1.38 }) + 8; }

    var sinFin = D.n + ' todavía no terminó: va hasta el ' + +D.hasta.slice(8) + '.';

    /* tapa: el mes en números */
    fondo = C.nav; caja(0, 0, W + 1, H + 1, C.nav); try { var lg = await piLogo(PI_T.nav); if (lg) { var hl = 46; doc.addImage(lg, 'PNG', M, 30, hl * lg.naturalWidth / lg.naturalHeight, hl); } } catch (e) {}
    y = T('Informe del mes', M, 128, 'medium', 14, C.cel) + 8; y = T(D.n, M, y, 'bold', D.n.length > 9 ? 46 : 54, C.bla, { ls: -0.035 }) + 8; y = T(D.par ? 'Los datos van ' + D.h + ' de ' + D.y : D.y, M, y, 'light', 15, C.bla) + 22;
    var R = []; if (D.cap && si('cap')) R.push(['Captaciones', D.cap.V.length, D.cap.A.length, D.cap.vV, D.cap.vA]); if (D.cie && si('cie')) R.push(['Cierres', D.cie.V.length, D.cie.A.length, D.cie.vV, D.cie.vA]);
    if (R.length) { T('Venta', 196, y, 'medium', 11, C.cel); T('Alquiler', 276, y, 'medium', 11, C.cel); y += 17; R.forEach(function (r) { raya(y, [47, 92, 196]); T(r[0], M, y + 24, 'semibold', 15, C.bla); T(fmtN(r[1]), 196, y + 14, 'bold', 30, C.bla, { ls: -0.03 }); T(fmtN(r[2]), 276, y + 14, 'bold', 30, C.bla, { ls: -0.03 }); vari(r[1], r[3], 196, y + 46, C.cel, 1); vari(r[2], r[4], 276, y + 46, C.cel, 1); y += 68; }); }
    if (D.con && si('con')) { raya(y, [47, 92, 196]); T('Consultas', M, y + 24, 'semibold', 15, C.bla); T(fmtN(D.con.n), 196, y + 14, 'bold', 30, C.bla, { ls: -0.03 }); vari(D.con.n, D.con.va, 196, y + 46, C.cel); y += 68; } raya(y, [47, 92, 196]);
    T('Se compara ' + D.va + '.', M, y + 14, 'regular', 10.5, C.cel, { W: CW }); T('Tocá cualquier propiedad o noticia para abrirla.', M, H - 66, 'medium', 12, C.bla); T('Uso interno del equipo. ' + [acmConf().oficina, String(acmConf().mart || '').replace(/^MARTILLEROS RESPONSABLES:\s*/i, 'Martilleros responsables: ')].filter(Boolean).join('. '), M, H - 44, 'regular', 8, C.cel, { W: CW, k: 1.4, n: 3 });

    /* captaciones */
    if (si('cap') && D.cap) {
      var c = D.cap; tit('Lo que captamos en ' + D.n.toLowerCase(), D.par ? 'Las que entraron del 1 ' + D.h + '. Se compara ' + D.va + '.' : ''); dos(c.V.length, c.A.length, c.vV, c.vA);
      if (c.M.length > 1) { st('Mes a mes', 60 + c.M.length * 25); clave(); pares(c.M, 40); if (D.par) notaP(sinFin); }
      if (c.z.length > 1) { st('Dónde, en venta', 60 + Math.min(6, c.z.length) * 23); barras(c.z.slice(0, 6), 130); } if (c.t.length > 1) { st('Qué tipo, en venta', 60 + Math.min(5, c.t.length) * 23); barras(c.t.slice(0, 5), 130); }
      if (c.med) { hay(56); caja(M, y, CW, 46, C.pap, 8); T('Precio del medio, en venta', M + 14, y + 11, 'regular', 10.5, C.gri); T('La mitad se publica por debajo', M + 14, y + 26, 'regular', 10.5, C.gri); T(usd(c.med), W - M - 14, y + 16, 'bold', 17, C.tin, { a: 'right', ls: -0.02 }); y += 58; }
      for (var g = 0; g < 2; g++) { var L = g ? c.A : c.V; if (!L.length) continue; dice('Trayendo las fotos…'); tit(g ? 'Nuevas en alquiler' : 'Nuevas en venta', L.length > 1 ? 'De menor a mayor precio.' : '', 300); for (var i = 0; i < L.length; i++) { hay(82); await fila(L[i]); } }
    }
    async function fila(x) {
      raya(y); await foto(x.foto, M, y + 9, 84, 63, 6); var X = M + 96, w = CW - 96; T(x.pr, X, y + 11, 'bold', 14, C.tin, { ls: -0.015 }); if (x.per) T(x.per, X + an(x.pr, 'bold', 14) + 3, y + 14, 'regular', 10, C.gri); if (x.um) T(usd(x.um) + '/m²', W - M, y + 13, 'regular', 10, C.gri, { a: 'right' });
      T([x.d, x.z].filter(Boolean).join(', '), X, y + 29, 'medium', 11, C.tin, { W: w, n: 1 }); T(linea(x), X, y + 44, 'regular', 10.5, C.gri, { W: w, n: 1 }); T(x.es || x.q, X, y + 59, x.es ? 'semibold' : 'regular', 10.5, x.es ? C.ver : C.gri, { W: w - 58, n: 1 }); if (x.url && !x.es) { T('Ver aviso', W - M, y + 59, 'semibold', 10.5, C.azu, { a: 'right' }); doc.link(M, y + 4, CW, 74, { url: x.url }); } y += 82;
    }

    /* consultas */
    if (si('con') && D.con) {
      var k = D.con; tit(fmtN(k.n) + ' consultas en ' + D.n.toLowerCase(), 'Son todas las que llegaron por los portales y nuestra web' + (D.par ? ', ' + D.h : '') + '.'); dos(k.t[0], k.t[1], null, null, 'por ventas', 'por alquileres');
      if (k.t[2]) notaP(k.t[2] === 1 ? 'Otra fue por una propiedad que ya no está en Tokko y no se sabe de cuál de las dos era.' : 'Otras ' + fmtN(k.t[2]) + ' fueron por propiedades que ya no están en Tokko y no se sabe de cuál de las dos eran.');
      st('Por semana', 70 + k.W.length * 25, 'De lunes a domingo. La primera y la última pueden sumar días de otro mes.'); clave(k.t[2]); pares(k.W, 84); if (k.W.some(function (w) { return w[4]; })) notaP('* La semana todavía no terminó.');
      if (k.M.length > 1) { st('Por mes', 60 + k.M.length * 25); clave(k.t[2]); pares(k.M, 40); if (D.par) notaP(sinFin); }
      st('De dónde llegaron', 60 + Math.min(6, k.po.length) * 23); barras(k.po.slice(0, 6), 110);
      if (k.t[0] > 19) { tit('Qué se consulta en venta', 'De las ' + fmtN(k.t[0]) + ' consultas de ' + D.n.toLowerCase() + ' por propiedades en venta.', 320); st('Por zona', 60); barras(k.z.slice(0, 7), 130); st('Por precio, en dólares', 60 + k.pr.length * 23); barras(k.pr, 130, { no: 1 }); st('Por tamaño', 60 + k.am.length * 23); barras(k.am, 130, { no: 1 }); notaP('También depende de lo que tenemos publicado: más avisos en una zona traen más consultas.'); }
    }
    /* las más consultadas */
    if (si('bus') && D.bus) for (var b = 0; b < 2; b++) {
      var B = b ? D.bus.A : D.bus.V; if (!B.length) continue; tit(b ? 'Los alquileres más consultados' : 'Las más consultadas en venta', b ? '' : 'Siguen publicadas. Si tenés un cliente para alguna, hablá con quien la captó.', 380);
      for (var j = 0; j < B.length; j++) {
        var x = B[j]; hay(146); raya(y); await foto(x.foto, M, y + 11, 124, 122, 8); var X = M + 136, w = CW - 136; T(fmtN(x.n), X, y + 13, 'bold', 24, C.azu, { ls: -0.03 }); T(x.n === 1 ? 'consulta' : 'consultas', X + an(fmtN(x.n), 'bold', 24) + 3, y + 21, 'medium', 11, C.azu); T(x.u ? fmtN(x.u) + (D.par ? ' en los últimos 7 días' : ' en la última semana del mes') : '', X, y + 38, 'regular', 9.8, C.gri, { W: w, n: 1 });
        T(x.pr + (x.per ? ' ' + x.per : ''), X, y + 54, 'bold', 13, C.tin, { W: w, n: 1 }); T([x.d, x.z].filter(Boolean).join(', '), X, y + 70, 'medium', 10.5, C.tin, { W: w, n: 1 }); T(linea(x), X, y + 84, 'regular', 10, C.gri, { W: w, n: 1 }); T([x.um ? usd(x.um) + '/m²' : '', x.dias != null ? infNum(x.dias, 'día', 'días') + ' publicada' : ''].filter(Boolean).join(' · ') || (x.po ? 'Sobre todo por ' + x.po : ''), X, y + 98, 'regular', 10, C.gri, { W: w, n: 1 }); T(x.es || x.q, X, y + 116, x.es ? 'semibold' : 'medium', 10.5, x.es ? C.ver : C.tin, { W: w - 56, n: 1 }); if (x.url) { T('Ver aviso', W - M, y + 116, 'semibold', 10.5, C.azu, { a: 'right' }); doc.link(M, y + 6, CW, 132, { url: x.url }); } y += 146;
      }
    }
    /* cierres */
    if (si('cie') && D.cie) {
      var z = D.cie; tit('Lo que cerramos en ' + D.n.toLowerCase(), D.par ? 'Del 1 ' + D.h + '. Se compara ' + D.va + '.' : '', 340); dos(z.V.length, z.A.length, z.vV, z.vA, z.V.length === 1 ? 'venta' : 'ventas', z.A.length === 1 ? 'alquiler' : 'alquileres');
      [['Ventas', z.V], ['Alquileres', z.A]].forEach(function (g) { if (!g[1].length) return; st(g[0], 80); g[1].forEach(function (x) { hay(40); raya(y); T([x.d, x.z].filter(Boolean).join(', '), M, y + 10, 'medium', 12, C.tin, { W: CW, n: 1 }); T(x.q, M, y + 25, 'regular', 10.5, C.gri, { W: CW, n: 1 }); y += 41; }); y += 4; });
    }
    /* el m²: qué se pide y qué se paga, cada uno con su nombre */
    if (si('m2')) {
      var m = D.m2, o = m.o; tit('El valor del m²', 'Hay dos: el publicado es lo que piden los avisos; el de cierre, lo que se terminó pagando.');
      caja(M, y, CW, 92, C.nav, 10); T('PUBLICADO en zona norte', M + 14, y + 14, 'semibold', 10.5, C.cel); T(usd(o.zn.v), M + 14, y + 32, 'bold', 28, C.bla, { ls: -0.03 }); T([o.zn.a == null ? '' : merPct(o.zn.a) + ' ' + merSube(o.zn.a) + ' que hace un año', 'en la Ciudad, ' + usd(o.cb.v)].filter(Boolean).join(' · '), M + 14, y + 69, 'regular', 10.5, C.bla, { W: CW - 24, n: 1 }); y += 100;
      if (m.c) { caja(M, y, CW, 108, C.cie, 10); T('DE CIERRE en la Ciudad', M + 14, y + 14, 'semibold', 10.5, C.azu); T(usd(m.c.v), M + 14, y + 32, 'bold', 28, C.tin, { ls: -0.03 }); T((o.neg && o.neg.v ? 'Se firma, en promedio, ' + merPct(o.neg.v) + ' por debajo de lo que pide el aviso. ' : '') + 'De zona norte no se publica un valor de cierre.', M + 14, y + 68, 'regular', 10.5, C.tin, { W: CW - 28, k: 1.38, n: 2 }); y += 116; }
      if (m.pro) { caja(M, y, CW, 70, C.pap, 10); T('DE CIERRE en nuestras ventas', M + 14, y + 14, 'semibold', 10.5, C.gri); T(usd(Math.round(m.pro)), M + 14, y + 31, 'bold', 20, C.tin); T('Departamentos y PH: ' + m.k + ' ventas de 12 meses', W - M - 14, y + 38, 'regular', 9.5, C.gri, { a: 'right' }); y += 78; }
      notaP('No conviene restar un número del otro: salen de grupos distintos de departamentos.'); st('Publicado, por zona', 200, 'Departamentos, en dólares por m².'); barras(m.L.concat(m.B, m.P.map(function (p) { return [p[0] + ' (partido)', p[1]]; })).sort(function (a, b) { return b[1] - a[1]; }), 160, { no: 1, va: 46, h: 20 });
      notaP('Publicado: ' + merFuZ(o) + '.' + (m.c ? ' De cierre: Índice M2 Real, de UCEMA y RE/MAX, ' + merMes(m.c.mes) + '.' : ''));
    }
    /* escrituras */
    if (si('esc') && D.esc) {
      var o = D.m2.o, e = o.esc, d = escDice(o), im = +merEscM(o).slice(5) - 1, S = e.S || {}, S1 = S[d.y] || [], S0 = S[d.y - 1] || []; tit(d.t, d.s);
      var w2 = (CW - 10) / 2; [[d.m + ' ' + (d.y - 1), d.b, C.pap, C.tin], [d.m + ' ' + d.y, e.n, C.nav, C.bla]].forEach(function (q, i) { if (!q[1]) return; var X = M + i * (w2 + 10); caja(X, y, w2, 66, q[2], 10); T(q[0], X + 14, y + 14, 'medium', 10.5, i ? C.cel : C.gri); T(fmtN(q[1]), X + 14, y + 33, 'bold', 24, q[3], { ls: -0.03 }); }); y += 76; notaP('Compraventas en la Ciudad de Buenos Aires. Cada mes se compara con el mismo mes del año anterior.' + (merEscM(o) < D.mes ? ' ' + d.m + ' es el último mes publicado.' : ''));
      st('Mes a mes, en la Ciudad', 190); [[d.y - 1, C.bar], [d.y, C.nav]].forEach(function (q, i) { caja(M + i * 56, y, 9, 9, q[1]); T(String(q[0]), M + 13 + i * 56, y + 1.2, 'regular', 10, C.gri); }); y += 18;
      var n = im + 1, bw = CW / n, mx = Math.max.apply(null, S1.concat(S0.slice(0, n)).filter(Boolean).concat([1])), hh = 84; for (var i2 = 0; i2 < n; i2++) { var X0 = M + i2 * bw, q = Math.min(11, bw * 0.4), cx = X0 + bw / 2; [[S0[i2], C.bar, -q], [S1[i2], C.nav, 0.6]].forEach(function (v) { if (v[0]) caja(cx + v[2], y + hh - hh * v[0] / mx, q - 0.6, hh * v[0] / mx, v[1]); }); T(MES3[i2], cx, y + hh + 7, i2 === im ? 'semibold' : 'regular', 9, i2 === im ? C.tin : C.gri, { a: 'center' }); } y += hh + 28;
      st('Otros datos', 130); [e.v ? ['En la Provincia' + (e.vm && e.vm !== merEscM(o) ? ', en ' + MESES[+e.vm.slice(5) - 1].toLowerCase() : ''), fmtN(e.v), e.va] : null, e.h ? ['Con crédito hipotecario, en la Ciudad', fmtN(e.h), e.ha] : null, e.p ? ['Valor promedio, en la Ciudad', usd(e.p), e.pa] : null].filter(Boolean).forEach(function (r) { hay(44); raya(y); T(r[0], M, y + 11, 'medium', 11.5, C.tin); if (r[2] != null) T(Math.abs(r[2]) < 0.05 ? 'Igual que un año antes' : merPct(r[2]) + ' ' + merSube(r[2]) + ' que un año antes', M, y + 26, 'regular', 10.5, C.gri); T(r[1], W - M, y + 14, 'bold', 15, C.tin, { a: 'right' }); y += 39; }); y += 4; notaP('Colegios de Escribanos de la Ciudad y de la Provincia, ' + merMes(merEscM(o)) + '.');
    }
    /* dólar, crédito y datos */
    if (si('mer')) {
      var x0 = D.mer.ind || {}, f = [x0.dol ? ['Dólar oficial, venta', '$ ' + fmtN(x0.dol.v), 'Al ' + merFecha(x0.dol.f)] : null, x0.uva ? ['Crédito hipotecario: la tasa más baja', fmtN(x0.uva[0][1], 1) + '% + UVA', x0.uva[0][0]] : null, x0.inf ? ['Inflación de ' + MESES[+x0.inf.f.slice(5, 7) - 1].toLowerCase(), fmtN(x0.inf.v, 1) + '%', x0.inf.ia ? fmtN(x0.inf.ia, 1) + '% en 12 meses' : ''] : null].filter(Boolean); tit('Para hablar con tus clientes', '', 380);
      f.forEach(function (r) { raya(y); T(r[0], M, y + 11, 'medium', 11.5, C.tin, { W: 180, k: 1.25, n: 2 }); T(r[1], W - M, y + 11, 'bold', 15, C.tin, { a: 'right' }); T(r[2], W - M, y + 29, 'regular', 10, C.gri, { a: 'right' }); y += 48; }); if (f.length) { raya(y); y += 14; notaP('Fuente: ArgentinaDatos. Las tasas y los requisitos los define cada banco.'); }
      var DT = D.mer.dat.filter(function (r) { return !(r[0] === 'neg' && si('m2')) && !(r[0] === 'hip' && si('esc')); }); if (DT.length) { st('Datos para usar con un propietario', 100); DT.slice(0, 5).forEach(function (r) { F('regular', 11.5); var h = doc.splitTextToSize(piPega(r[2]), CW - 92).length * 15.5 + 32; hay(h); raya(y); T(r[1], M, y + 12, 'bold', r[1].length > 6 ? 15 : 21, C.azu, { ls: -0.02, W: 86 }); var e = T(r[2], M + 92, y + 12, 'regular', 11.5, C.tin, { W: CW - 92 }) + 4; y = T(r[3], M + 92, e, 'regular', 9, C.gri, { W: CW - 92 }) + 9; }); }
    }
    /* noticias: toda la fila es el link */
    if (si('not') && nws.length) { tit('Para leer', 'Tocá una noticia para abrirla.', 90 + nws.length * 120); nws.forEach(function (n) { F('semibold', 13.5); var h = Math.min(4, doc.splitTextToSize(piPega(n.t), CW).length) * 17.5 + 50; if (n.c) { F('regular', 11); h += Math.min(4, doc.splitTextToSize(piPega(n.c), CW).length) * 15 + 6; } hay(h); raya(y); var a = y; T([n.s, merFecha(n.f)].filter(Boolean).join(', '), M, y + 12, 'medium', 10, C.gri); y = T(n.t, M, y + 28, 'semibold', 13.5, C.tin, { W: CW, k: 1.28, n: 4 }) + 5; if (n.c) y = T(n.c, M, y, 'regular', 11, C.gri, { W: CW, k: 1.36, n: 4 }) + 5; if (n.u) { y = T('Abrir la nota', M, y + 1, 'semibold', 11, C.azu); doc.link(M, a + 4, CW, y - a, { url: n.u }); } y += 13; }); raya(y); }
    doc.setProperties({ title: 'Informe de ' + D.n.toLowerCase() + ' ' + D.y, author: 'Coldwell Banker Juntos' }); return { b: doc.output('blob'), n: pg };
  }

  /* ----- la ventana ----- */
  function imVentana(alSalir) {
    var hoy = todayStr(), este = hoy.slice(0, 7), mes = +hoy.slice(8) >= 25 ? este : merAntes(este, 1), D = null, bl = null, url = '', no = ((gConf.infMes || {}).no || []).slice(), nw = null, v = 0, host = el('div', { class: 'if-l' }, el('p', { class: 'hint', text: 'Juntando los datos…' })), est = el('p', { class: 'sm', role: 'status', 'aria-live': 'polite' }), tx = el('textarea', { rows: 6 }), d = $('#modal'); d.classList.add('wide');
    var sm = selectEl('Mes', [0, 1, 2, 3].map(function (i) { var m = merAntes(este, i); return [m, cap(merMes(m)) + (i ? '' : ', hasta hoy')]; }), mes, function (x) { mes = x; nw = null; junta(); });
    function bt(t, fn, c, ic) { return el('button', { type: 'button', class: 'btn' + (c ? ' ' + c : ''), onclick: fn }, ic ? icon(ic, 17) : null, t); } function dice(t) { est.textContent = t || ''; } function fresco() { if (bl) dice('Cambiaste algo: volvé a armarlo.'); bl = null; if (url) { URL.revokeObjectURL(url); url = ''; } pie(); }
    function junta() { fresco(); dice(''); try { D = imDatos(mes); } catch (e) { console.error(e); D = null; host.replaceChildren(el('p', { class: 'hint err', text: 'No se pudieron juntar los datos. Recargá la página y probá de nuevo.' })); pie(); return; } tx.value = imTexto(D); if (!nw) nw = merElige(5, mes + '-01').map(function (n) { return n.i; }); pinta(); pie(); }
    function pinta() {
      var S = { cap: D.cap ? D.cap.V.length + ' en venta y ' + D.cap.A.length + ' en alquiler, una por una, con precio y link.' : 'No hay captaciones en el mes: no aparece.', con: D.con ? fmtN(D.con.n) + ' en el mes, con venta y alquiler por separado, por portal, zona y precio.' : 'No hay consultas en el mes: no aparece.', bus: D.bus ? D.bus.V.length + ' en venta y ' + D.bus.A.length + ' en alquiler, con foto, precio y quién la captó.' : 'No aparece: falta que haya consultas.', cie: D.cie ? D.cie.V.length + ' de venta y ' + D.cie.A.length + ' de alquiler. Sin montos ni comisiones.' : 'No hay cierres en el mes: no aparece.',
        m2: 'Publicado, de Zonaprop.' + (D.m2.c ? ' De cierre en la Ciudad, de UCEMA.' : '') + (D.m2.pro ? ' Y el de ' + D.m2.k + ' ventas nuestras.' : ' El de nuestras ventas no sale: de ' + D.m2.n + ' del último año, ' + D.m2.k + (D.m2.k === 1 ? ' tiene' : ' tienen') + ' los m² cargados y hacen falta 8.'), esc: D.esc ? escDice(D.m2.o).t + '.' : '', mer: 'Lo de hoy, y datos para una charla con el propietario.', not: '' };
      host.replaceChildren.apply(host, IM_S.map(function (s) {
        var k = s[0], ck = el('input', { type: 'checkbox', checked: no.indexOf(k) < 0 || null }), n = el('div', { class: 'if-s' }, el('label', { class: 'check' }, ck, el('span', {}, el('b', { text: s[1] }), S[k] ? el('span', { class: 'sm', text: S[k] }) : null))); ck.addEventListener('change', function () { no = no.filter(function (q) { return q !== k; }); if (!ck.checked) no.push(k); gSaveConf({ infMes: { no: no } }); fresco(); }); if (k === 'not') n.append(noti()); return n;
      }));
    }
    /* las que propone, tildadas; las demás del período, para cambiarlas */
    function noti() {
      var L = merNot().filter(function (n) { return n.u && (n.p || n.f >= mes + '-01'); }).map(function (n) { return { n: n, p: merPeso(n).p + (n.p ? 50 : 0) }; }).sort(function (a, b) { return (nw.indexOf(b.n.i) >= 0) - (nw.indexOf(a.n.i) >= 0) || b.p - a.p; }).slice(0, 14).map(function (x) { return x.n; }); if (!L.length) return el('p', { class: 'sm', text: 'Todavía no hay noticias de este período.' });
      return el('div', { class: 'if-nw' }, L.map(function (n) { var c = el('input', { type: 'checkbox', checked: nw.indexOf(n.i) >= 0 || null }); c.addEventListener('change', function () { nw = nw.filter(function (i) { return i !== n.i; }); if (c.checked) nw.push(n.i); fresco(); }); return el('label', { class: 'check' }, c, el('span', {}, n.t, el('span', { class: 'sm', text: [n.s, merFecha(n.f)].filter(Boolean).join(', ') }))); }));
    }
    function pie() {
      var A = $('#modalActions'); if (!A || !host.isConnected && bl) return; var nom = 'Informe de ' + (D ? D.n.toLowerCase() + ' ' + D.y : '') + ' - Coldwell Banker Juntos.pdf';
      if (!bl) { A.replaceChildren(bt('Cerrar', function () { closeModal(null); }, 'ghost'), D ? bt('Armar el PDF', async function (ev) { var b = ev.currentTarget, q = ++v; b.disabled = true; dice('Armando el informe…'); try { var N = merNot(), r = await imPDF(D, no, nw.map(function (i) { return N.filter(function (n) { return n.i === i; })[0]; }).filter(Boolean), dice); if (q !== v || !host.isConnected) return; bl = r.b; url = URL.createObjectURL(bl); dice('Listo: ' + r.n + ' páginas, ' + fmtN(bl.size / 1048576, 1) + ' MB. Miralo antes de mandarlo.'); pie(); } catch (e) { console.error(e); dice('No se pudo armar. Revisá la conexión y probá de nuevo.'); b.disabled = false; } }, 'primary') : ''); return; }
      var f = null, comp = false; try { f = new File([bl], nom, { type: 'application/pdf' }); comp = esMovil() && !!(navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) {}
      A.replaceChildren(el('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener', text: 'Verlo' }), bt('Copiar el texto', function () { copyText(tx.value); }), comp ? bt('Compartir', function () { navigator.share({ files: [f] }).then(function () {}, function () {}); }, 'primary', 'share') : bt('Descargar', function () { saveFile(nom, bl); dice('Quedó en Descargas. Abrí el grupo y arrastralo.'); }, 'primary'));
    }
    showModal('Informe del mes para el grupo', el('div', { class: 'field inf-f' }, el('p', { class: 'sm', text: 'Un PDF para leer en el teléfono. No lleva clientes, comisiones ni montos de los cierres.' }), fld('Mes', sm), host, fld('Texto para acompañarlo', tx), est), [el('button', { type: 'button', class: 'btn ghost', text: 'Cerrar', onclick: function () { closeModal(null); } })]).then(function () { v++; d.classList.remove('wide'); if (url) URL.revokeObjectURL(url); if (alSalir) alSalir(); });
    reuCarga().then(merInd).then(function (x) { if (x) REU.ind = x; }).then(null, function (e) { console.error(e); }).then(function () { if (host.isConnected) junta(); });
  }
  (function () { var i = Array.prototype.filter.call(document.querySelectorAll('#views .vb-ab'), function (b) { return /Reunión de equipo/.test(b.textContent); })[0]; if (i) i.after(el('button', { type: 'button', class: 'vbtn vb-ab', onclick: function () { sideClose(); if (document.body.classList.contains('gp-page')) closePanels(); imVentana(); } }, icon('send', 20), el('span', { class: 'vl', text: 'Informe del mes' }))); })();
