  /* ===================== Pantalla para la reunión: el diseño de las láminas =====================
     «pantDatos» (32_reunion.js) junta lo de la oficina y del mercado en un objeto; acá cada parte se convierte en una o más láminas.
     Todo está dibujado sobre 1920 × 1080 (1080 × 1920 si la pantalla está parada) y se agranda o se achica entero: se ve igual en una tele,
     en un proyector o en una notebook. Cada lámina es {k: qué es, s: sección, t: nombre para el índice, c: clases, n: contenido}. */
  function pzEl(c) { return el.apply(null, ['div', { class: c }].concat(Array.prototype.slice.call(arguments, 1))); }
  function pzT(c, t) { return el('span', { class: c, text: t == null ? '' : String(t) }); }
  function pzNum(n, d, pre, suf) { return el('span', { class: 'pz-num', 'data-n': n, 'data-d': d || 0, 'data-a': pre || '', 'data-z': suf || '', text: (pre || '') + fmtN(n, d) + (suf || '') }); }
  function pzPlata(n) { return n >= 1e6 ? fmtN(n / 1e6, 1) + ' M' : n >= 1e4 ? fmtN(Math.round(n / 1000)) + ' mil' : fmtN(n); }
  /* la foto grande de Tokko; si no está, la chica, y si tampoco, un fondo liso */
  function pzFoto(F, c, ic) {
    var L = (Array.isArray(F) ? F : [F]).filter(Boolean), i = 0, d = pzEl('pz-f' + (c ? ' ' + c : '') + (L.length ? '' : ' sin')); if (!L.length) { d.append(icon(ic || 'home', 64)); return d; }
    var im = el('img', { alt: '', referrerpolicy: 'no-referrer', src: L[0], onerror: function () { i++; if (L[i]) im.src = L[i]; else { im.remove(); d.classList.add('sin'); d.append(icon(ic || 'home', 64)); } } }); im.__F = L; d.append(im); return d;
  }
  function pzAv(q, c) {
    var n = (q && q.n) || '?', i = n.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ ]/g, '').trim().split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase() || '?';
    return el('span', { class: 'pz-av' + (c ? ' ' + c : ''), 'aria-hidden': 'true' }, q && q.f ? el('img', { src: q.f, alt: '' }) : i);
  }
  function pzQuien(q) { return pzEl('pz-q', pzAv(q), pzT('', q && q.n)); }
  var PZ_VER = 0;
  function pzTit(t, sub, c) { return pzEl('pz-t' + (c ? ' ' + c : ''), el('h2', {}, String(PZ_VER && c !== 'fijo' ? String(t).replace(/\n/g, ' ') : t).split('\n').map(function (l) { return el('span', { class: 'pz-l' }, el('span', { text: l })); })), sub ? el('p', { text: sub }) : null); }
  function pzVar(v, d, suf) { if (v == null || !isFinite(v)) return null; var c = Math.abs(v) < 0.0005 ? 'ig' : v > 0 ? 'su' : 'ba'; return el('span', { class: 'pz-v ' + c }, c === 'ig' ? '' : el('i', { text: v > 0 ? '▲' : '▼' }), (c === 'ig' ? 'sin cambios' : fmtN(Math.abs(v) * 100, d == null ? 1 : d) + '%') + (suf ? ' ' + suf : '')); }
  function pzFuente(t) { return t ? el('p', { class: 'pz-fu', text: t }) : null; }
  function pzLista(L, fn, c) { return pzEl(c || 'pz-li', L.map(function (x, i) { var n = fn(x, i); if (n) n.style.setProperty('--i', i); return n; })); }
  /* línea con relleno: L = [[etiqueta, valor]] · marca los valores de «et» */
  function pzLinea(L, o) {
    o = o || {}; var W = o.w || 800, H = o.h || 260, pt = o.pt == null ? 40 : o.pt, pb = o.pb == null ? 44 : o.pb, V = L.map(function (x) { return x[1]; }).filter(function (v) { return v != null; }), mn = Math.min.apply(null, V), mx = Math.max.apply(null, V), r = (mx - mn) || mx * 0.1 || 1; mn -= r * (o.aire || 0.25); mx += r * 0.08;
    function X(i) { return (L.length < 2 ? 0.5 : i / (L.length - 1)) * (W - 24) + 12; } function Y(v) { return pt + (1 - (v - mn) / (mx - mn)) * (H - pt - pb); }
    var P = L.map(function (x, i) { return [X(i), x[1] == null ? null : Y(x[1])]; }); P = P.filter(function (p) { return p[1] != null; }); L = L.filter(function (x) { return x[1] != null; }); var d = 'M' + P.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L'), ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', '0 0 ' + W + ' ' + H); s.setAttribute('class', 'pz-ln' + (o.c ? ' ' + o.c : '')); s.setAttribute('aria-hidden', 'true');
    function g(t, a, tx) { var e = document.createElementNS(ns, t); Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); if (tx != null) e.textContent = tx; s.append(e); return e; }
    g('path', { d: d + 'L' + P[P.length - 1][0] + ' ' + (H - pb) + 'L' + P[0][0] + ' ' + (H - pb) + 'Z', class: 'ar' }); g('path', { d: d, class: 'li', pathLength: 1 });
    L.forEach(function (x, i) { var u = i === L.length - 1; if (x[2] || u) { g('circle', { cx: P[i][0], cy: P[i][1], r: u ? 9 : 6, class: 'pu' + (u ? ' ul' : '') }); if (x[2] !== 0 && !o.mudo) g('text', { x: P[i][0], y: P[i][1] - 20, class: 'va' + (u ? ' ul' : ''), 'text-anchor': i === 0 ? 'start' : u ? 'end' : 'middle' }, fmtN(x[1])); } if (x[0]) g('text', { x: P[i][0], y: H - 8, class: 'et', 'text-anchor': i === 0 ? 'start' : u ? 'end' : 'middle' }, x[0]); });
    return s;
  }
  /* columnas: L = [[etiqueta, valor, (valor de atrás)]], «hi» es la que se marca */
  function pzCols(L, hi, o) {
    o = o || {}; var mx = Math.max.apply(null, L.map(function (x) { return Math.max(x[1] || 0, x[2] || 0); }).concat([1]));
    return pzEl('pz-co' + (o.c ? ' ' + o.c : ''), L.map(function (x, i) { var d = pzEl('pz-c1' + (i === hi ? ' hi' : '') + (x[1] == null ? ' no' : ''), pzEl('ba', x[2] != null ? el('u', { class: 'de', style: 'height:' + (x[2] * 100 / mx) + '%' }) : null, el('u', { style: 'height:' + ((x[1] || 0) * 100 / mx) + '%' }, x[1] && (!o.solo || i === hi || (o.solo[i])) ? el('b', { text: fmtN(x[1]) }) : null)), pzT('et', x[0])); d.style.setProperty('--i', i); return d; }));
  }

  /* ---------- las láminas ---------- */
  var PZ = {
    /* 1 · portada */
    por: function (D) {
      var x = D.por; if (!x) return []; return [{ s: '', t: 'Portada', c: 'az-nav l-por', n: [pzFoto(x.foto, 'fondo zoom'), pzEl('po-p', el('img', { class: 'po-lo', src: 'logo-juntos-blanco.png', alt: 'Coldwell Banker Juntos' }), pzEl('po-m', pzTit(x.t || 'Reunión\nde equipo', null, 'fijo'), el('p', { class: 'po-f', text: x.f })), pzLista(x.nums || [], function (y) { return pzEl('po-n', pzNum(y[0]), pzT('', y[1])); }, 'po-ns')), x.d ? pzEl('po-d', el('b', { text: x.d }), pzT('', [x.z, x.q].filter(Boolean).join(' · '))) : null] }];
    },
    /* 2 · la oficina en números */
    num: function (D) {
      var x = D.num; if (!x || !x.ops) return []; var hi = x.mes, best = -1; x.meses.forEach(function (v, i) { if (v != null && (best < 0 || v > x.meses[best])) best = i; }); var so = {}; so[best] = 1;
      return [{ s: 'La oficina', t: 'Cómo venimos', c: 'az-pap l-num', n: [pzEl('nu-i', pzTit(x.t), pzEl('nu-g', pzNum(x.ops)), pzEl('nu-s', el('b', { text: 'operaciones cerradas' }), pzT('', x.sub), x.va != null ? pzVar(x.va, 0, x.vaT) : null)),
        pzEl('nu-d', pzCols(x.meses.map(function (v, i) { return [MES3[i], v]; }), hi, { c: 'nu-c', solo: so }), pzLista(x.M, function (y) { return pzEl('nu-m', el('b', { text: y[0] }), pzT('', y[1]), y[2] != null ? pzEl('nu-o', el('u', { style: 'width:' + Math.min(100, y[2] * 100) + '%' }), y[3] != null ? el('i', { style: 'left:' + Math.min(100, y[3] * 100) + '%' }) : null) : null); }, 'nu-ms'))] }];
    },
    /* 3 · cierres: el último, en grande; los demás, al lado */
    cie: function (D) {
      var x = D.cie; if (!x || !x.L.length) return []; var h = x.L.filter(function (y) { return y.foto && y.foto.length; })[0], R = x.L.filter(function (y) { return y !== h; }), N = R.length === 8 ? 8 : 7;
      return [{ s: 'La oficina', t: x.t, c: 'az-nav l-cie' + (h ? '' : ' solo') + (x.L.length < 5 ? ' po' : ''), n: [h ? pzEl('ci-h', pzFoto(h.foto, 'zoom'), pzEl('ci-c', pzT('ci-e', h.op === 'venta' ? 'Vendida' : 'Alquilada'), el('b', { text: h.d }), pzT('', [h.z, h.q.map(function (q) { return q.n; }).join(' y ')].filter(Boolean).join(' · ')))) : null,
        pzEl('ci-r', pzEl('ci-t', pzNum(x.n), el('h2', { text: x.t2 })), pzLista(R.slice(0, N), function (y) { return pzEl('ci-f', pzT('ci-o', y.op === 'venta' ? 'Venta' : 'Alquiler'), el('b', { text: y.d }), pzT('ci-q', y.q.map(function (q) { return y.q.length > 1 ? q.n.split(' ')[0] : q.n; }).join(' y '))); }), R.length > N ? el('p', { class: 'ci-m', text: 'Y ' + (R.length - N) + ' más' }) : null)] }];
    },
    /* 4 · los que más hicieron */
    rop: function (D) { return PZ.ran(D, 'rop'); }, rca: function (D) { return PZ.ran(D, 'rca'); },
    ran: function (D, k) {
      return (D.ran || []).filter(function (x) { return x.k === k && x.L.length > 1; }).map(function (x) {
        var j = k === 'rca' ? 1 : 0, P = x.L.slice(0, 3), R = x.L.slice(3, 8), mx = x.L[0].v, O = [P[1], P[0], P[2]].filter(Boolean);
        return { s: 'El equipo', t: x.t.replace('\n', ' '), c: (j % 2 ? 'az-pap' : 'az-cie') + ' l-ran', n: [pzTit(x.t, x.sub), pzEl('ra-p', O.map(function (y) { var p = x.L.indexOf(y); return pzEl('ra-1 p' + p, pzAv(y.q, 'gr'), el('b', { text: y.q.n }), pzEl('ra-b', pzNum(y.v), pzT('', x.u(y.v)))); })), R.length ? pzLista(R, function (y) { return pzEl('ra-f', pzAv(y.q), el('b', { text: y.q.n }), pzEl('ra-l', el('u', { style: 'width:' + Math.max(6, y.v * 100 / mx) + '%' })), pzNum(y.v)); }, 'ra-r') : null] };
      });
    },
    /* lo que dicen los clientes. Si todavía no hay ninguno, a cuántos falta pedirles */
    opi: function (D) {
      var x = D.opi; if (!x || (!x.L.length && x.fal < 3)) return [];
      if (!x.L.length) return [{ s: 'El equipo', t: 'Los testimonios de los clientes', c: 'az-cie l-opi solo', n: [pzNum(x.fal), pzEl('op-s', el('h2', { text: 'clientes firmaron hace poco y todavía no les pedimos un testimonio' }), el('p', { text: 'Está en «Testimonios», con el mensaje ya escrito.' }))] }];
      return [{ s: 'El equipo', t: 'Lo que dicen los clientes', c: 'az-nav l-opi n' + x.L.length, n: [pzTit('Lo que dicen los clientes', x.fal ? 'Falta pedírselo a ' + x.fal + (x.fal === 1 ? ' cliente que firmó hace poco.' : ' clientes que firmaron hace poco.') : ''), pzLista(x.L, function (o) { return pzEl('op-1' + (o.t.length > 150 ? ' lar' : ''), o.e ? pzEl('op-e', [1, 2, 3, 4, 5].map(function (i) { var s = pzEstrella(); if (i > o.e) s.classList.add('no'); return s; })) : null, el('blockquote', { text: '«' + o.t + '»' }), pzEl('op-f', el('p', {}, el('b', { text: o.n }), pzT('', o.r)), pzQuien(o.q))); }, 'op-l')] }];
    },
    /* 5 · propiedades nuevas, de a cinco */
    nue: function (D) {
      var x = D.nue; if (!x || !x.L.length) return []; var o = [], L = x.L.slice(0, 15), T = Math.ceil(L.length / 5); if (L.length % 5 === 1 && T > 1) { L.pop(); T--; }
      for (var i = 0; i < T; i++) { var G5 = L.slice(i * 5, i * 5 + 5); o.push({ s: 'Propiedades', t: T > 1 ? 'Propiedades nuevas ' + (i + 1) : 'Propiedades nuevas', c: 'az-bla l-nue n' + G5.length, n: [pzEl('ne-t', pzTit(x.n === 1 ? 'Entró una propiedad' : 'Entraron ' + x.n + ' propiedades'), el('p', { text: x.sub + (T > 1 ? ' · ' + (i + 1) + ' de ' + T : '') })), pzLista(G5, function (p, j) { return pzEl('ne-1' + (j ? '' : ' gr'), pzFoto(p.foto, j ? '' : 'zoom'), pzEl('ne-x', el('b', {}, p.p, p.op ? el('small', { text: p.op }) : null), pzT('ne-d', [p.d, p.z].filter(Boolean).join(', ')), pzT('ne-q', p.q && p.q.n))); }, 'ne-g')] }); }
      return o;
    },
    /* 6 · bajas de precio */
    baj: function (D) {
      var x = D.baj; if (!x || !x.L.length) return []; var L = x.L.slice(0, 6);
      return [{ s: 'Propiedades', t: 'Bajaron de precio', c: 'az-pap l-baj n' + L.length, n: [pzTit(x.L.length === 1 ? 'Bajó de precio' : 'Bajaron de precio', 'Un motivo para volver a llamar a quienes la vieron.'), pzLista(L, function (p) { return pzEl('bj-1', pzFoto(p.foto), el('em', { text: '−' + fmtN(p.pct * 100, p.pct < 0.1 ? 1 : 0) + '%' }), pzEl('bj-x', el('b', { text: p.d }), pzT('bj-z', [p.z, p.q && p.q.n].filter(Boolean).join(' · ')), pzEl('bj-p', el('s', { text: usd(p.de) }), el('strong', { text: usd(p.a) })))); }, 'bj-g')] }];
    },
    /* 7 · las que necesitan un comprador */
    emp: function (D) {
      var L = (D.emp || []).slice(0, 4); if (L.length < 2) return [];
      return [{ s: 'Propiedades', t: '¿Quién tiene un cliente?', c: 'az-nav l-emp n' + L.length, n: [pzTit('¿Quién tiene un cliente\npara estas?', 'Llevan un mes o más sin consultas.'), pzLista(L, function (p) { return pzEl('em-1', pzFoto(p.foto), pzEl('em-x', el('b', { text: p.p }), pzT('em-d', [p.d, p.z].filter(Boolean).join(', ')), pzT('em-m', [p.amb ? p.amb + ' amb.' : '', p.m2 ? fmtN(p.m2) + ' m²' : '', p.dias + ' días publicada'].filter(Boolean).join(' · ')), pzQuien(p.q))); }, 'em-g')] }];
    },
    /* 8 · lo que buscan los clientes de cada uno */
    bus: function (D) {
      var x = D.bus; if (!x || !x.L.length) return []; var o = [], T = Math.min(2, Math.ceil(x.L.length / 6));
      for (var i = 0; i < T; i++) { var L = x.L.slice(i * 6, i * 6 + 6); o.push({ s: 'Propiedades', t: 'Tenemos compradores' + (i ? ' ' + (i + 1) : ''), c: 'az-azu l-bus n' + L.length, n: [pzTit(x.n === 1 ? 'Tenemos un cliente buscando' : 'Tenemos ' + x.n + ' clientes buscando', '¿Alguien tiene algo así, o conoce al dueño?'), pzLista(L, function (b) { return pzEl('bu-1', pzT('bu-o', b.op === 'alquiler' ? 'Alquila' : 'Compra'), el('b', { text: b.t }), pzT('bu-z', [b.amb, b.z].filter(Boolean).join(' · ')), el('strong', { text: b.p }), pzQuien(b.q)); }, 'bu-g')] }); }
      return o;
    },
    /* 9 · consultas */
    con: function (D) {
      var x = D.con; if (!x || !x.sem) return []; var mx = x.por.length ? x.por[0][1] : 1;
      return [{ s: 'Propiedades', t: 'Consultas de la semana', c: 'az-cie l-con', n: [pzEl('co-i', pzEl('co-n', pzNum(x.sem)), pzEl('co-s', el('b', { text: x.sem === 1 ? 'consulta en la semana' : 'consultas en la semana' }), x.va != null ? pzVar(x.va, 0, 'contra la anterior') : null), pzLista(x.por.slice(0, 5), function (p) { return pzEl('co-b', pzT('', p[0]), pzEl('co-l', el('u', { style: 'width:' + Math.max(3, p[1] * 100 / mx) + '%' })), el('b', { text: fmtN(p[1]) })); }, 'co-bs')),
        x.L.length ? pzEl('co-d', el('h3', { text: 'Las más buscadas' }), pzLista(x.L.slice(0, 5), function (p) { return pzEl('co-f', pzFoto(p.foto), pzEl('co-x', el('b', { text: p.d }), pzT('', [p.z, p.q && p.q.n].filter(Boolean).join(' · '))), pzNum(p.n)); }, 'co-fs')) : null] }];
    },
    /* 10 · dólar, crédito e inflación */
    mer: function (D) {
      var x = D.mer; if (!x || !x.C || x.C.length < 2) return [];
      return [{ s: 'Mercado', t: 'El mercado hoy', c: 'az-nav l-mer n' + x.C.length, n: [pzTit('El mercado hoy'), pzLista(x.C, function (c) { return pzEl('me-1', pzT('me-e', c.e), el('b', { text: c.v }), el('p', { class: 'me-s' }, c.s || '', c.va != null ? pzVar(c.va, c.vd == null ? 1 : c.vd, c.vt) : null), c.h && c.h.length > 3 ? pzLinea(c.h.map(function (v) { return ['', v]; }), { w: 380, h: 270, pt: 16, pb: 8, mudo: 1 }) : null, c.L ? pzEl('me-l', c.L.map(function (l) { return el('p', {}, pzT('', l[0]), el('b', { text: l[1] })); })) : null); }, 'me-g'), pzFuente(x.fu)] }];
    },
    /* 11 · el valor del metro */
    m2: function (D) {
      var x = D.m2; if (!x) return []; var mx = Math.max.apply(null, x.Z.map(function (z) { return z.v; }));
      return [{ s: 'Mercado', t: 'Cuánto vale el m²', c: 'az-pap l-m2', n: [pzEl('m2-i', pzTit('El m² publicado en ' + x.z), pzEl('m2-n', pzT('', 'U$S'), pzNum(x.v)), pzEl('m2-s', pzVar(x.a, 1, 'en 12 meses'), x.m != null ? pzVar(x.m, 1, 'en el mes') : null), x.h ? pzLinea(x.h, { w: 860, h: 400, aire: 0.35 }) : null), pzEl('m2-d', el('h3', { text: 'Por zona, en dólares' }), pzLista(x.Z, function (z) { return pzEl('m2-f' + (z.r ? ' ref' : ''), pzT('', z.n), pzEl('m2-l', el('u', { style: 'width:' + (z.v * 100 / mx) + '%' })), el('b', { text: fmtN(z.v) })); }, 'm2-fs')), pzFuente(x.fu)] }];
    },
    /* 12 · escrituras */
    esc: function (D) {
      var x = D.esc; if (!x) return []; var so = {}; so[x.hi] = 1;
      return [{ s: 'Mercado', t: 'Escrituras', c: 'az-cie l-esc', n: [pzEl('es-t', pzTit(x.t, x.sub), pzEl('es-r', pzT('a', x.y), pzT('b', x.y - 1))), pzCols(x.L, x.hi, { c: 'es-c', solo: so }), pzLista(x.M, function (m) { return pzEl('es-m', el('b', { text: m[0] }), pzT('', m[1]), m[2] != null ? pzVar(m[2], 1, m[3] || 'interanual') : null); }, 'es-ms'), pzFuente(x.fu)] }];
    },
    /* 13 · para usar con un propietario */
    dat: function (D) {
      var L = (D.dat || []).slice(0, 3); if (!L.length) return []; var T = ['', 'Un dato', 'Dos datos', 'Tres datos'][L.length];
      return [{ s: 'Mercado', t: 'Datos para usar', c: 'az-azu l-dat n' + L.length, n: [pzTit(T + ' para usar\ncon un propietario'), pzLista(L, function (d) { return pzEl('da-1', el('b', { text: d[0] }), el('p', { text: d[1] }), pzT('', d[2])); }, 'da-g')] }];
    },
    /* 14 · noticias */
    not: function (D) {
      var L = (D.not || []).slice(0, 4); if (!L.length) return []; var a = L[0], R = L.slice(1);
      function f(n) { return [n.s, n.f].filter(Boolean).join(' · '); }
      return [{ s: 'Mercado', t: 'Noticias', c: 'az-bla l-not n' + L.length + (R.some(function (n) { return n.r; }) ? ' cc' : ''), n: [pzEl('no-c', el('b', { text: 'En las noticias' }), pzT('', D.fechaL)), pzEl('no-a', pzT('no-f', f(a)), el('h2', { text: a.t }), a.r ? el('p', { text: a.r }) : null, a.u ? pzEl('no-q', pzQR(a.u), pzT('', 'Escaneala para leerla')) : null), R.length ? pzLista(R, function (n) { return pzEl('no-1', pzEl('no-x', pzT('no-f', f(n)), el('b', { text: n.t }), n.r ? el('p', { text: n.r }) : null), n.u ? pzQR(n.u) : null); }, 'no-r') : null] }];
    },
    /* 15 · dónde vendimos */
    don: function (D) {
      var x = D.don; if (!x || x.L.length < 3) return [];
      return [{ s: 'La oficina', t: 'Dónde vendimos', c: 'az-pap l-don', n: [pzEl('do-t', pzTit(x.t), el('p', { text: x.sub })), pzMosaico(x.L, D.ver ? 0.72 : 2.35)] }];
    },
    /* 16 · lo que viene */
    lvi: function (D) {
      var x = D.lvi; if (!x || (!x.F.length && !x.N.length)) return [];
      return [{ s: 'La oficina', t: 'Lo que viene', c: 'az-nav l-lvi' + (x.F.length ? '' : ' solo'), n: [pzEl('lv-i', pzTit('Lo que viene'), pzLista(x.N, function (n) { return pzEl('lv-n', pzNum(n[0]), pzT('', n[1])); }, 'lv-ns')), x.F.length ? pzEl('lv-d', el('h3', { text: 'Se firma' }), pzLista(x.F.slice(0, 5), function (f) { return pzEl('lv-f', pzEl('lv-c', el('b', { text: f.n }), pzT('', f.m)), pzEl('lv-x', el('b', { text: f.d }), pzT('', [f.op === 'venta' ? 'Venta' : 'Alquiler', f.z, f.q].filter(Boolean).join(' · ')))); })) : null] }];
    },
    /* 17 · la semana: guardias, firmas, cumpleaños y feriados */
    sem: function (D) {
      var L = (D.sem || []).slice(0, 6); if (!L.length) return [];
      return [{ s: 'Agenda', t: 'La semana', c: 'az-pap l-sem n' + L.length, n: [pzTit('La semana'), pzLista(L, function (d) { return pzEl('se-1' + (d.hoy ? ' hoy' : ''), pzEl('se-c', pzT('', d.d), el('b', { text: d.n })), d.fer ? pzT('se-fe', d.fer) : null, d.G.length ? pzEl('se-g', pzT('se-e', 'Guardia'), d.G.map(function (g) { return el('p', { class: g[1] ? '' : 'li' }, pzT('', g[0]), el('b', { text: g[1] || 'Libre' })); })) : null, d.E.length ? pzEl('se-v', d.E.slice(0, 4).map(function (e) { return el('p', { class: 'k-' + e[0] }, el('b', { text: e[1] }), e[2] ? pzT('', e[2]) : null); })) : null); }, 'se-gr')] }];
    },
    /* para practicar: una objeción y cómo encararla */
    pra: function (D) {
      var x = D.pra; if (!x) return [];
      return [{ s: 'Para practicar', t: 'Para practicar', c: 'az-cie l-pra', n: [pzEl('pa-i', pzT('pa-e', PRA_Q[x.q][0]), el('h2', { text: '«' + x.o + '»' }), el('p', { text: 'De a dos: uno lo dice, el otro responde.' })), pzEl('pa-d', el('h3', { text: 'Para responder' }), pzLista(x.r, function (t) { return pzEl('pa-1', pzEstrella(), el('p', { text: t })); }))] }];
    },
    /* 18 · para festejar */
    fes: function (D) {
      var L = (D.fes || []).slice(0, 6); if (!L.length) return []; var cf = pzEl('fe-cf'); for (var i = 0; i < 40; i++) { var px = (i * 37 + 11) % 100, py = (i * 61 + 7) % 100; if (px > 11 && px < 86 && py > 9) continue; var s = el('i', { style: '--x:' + px + ';--y:' + py + ';--r:' + ((i * 53) % 360) + 'deg;--t:' + (0.5 + ((i * 29) % 10) / 9).toFixed(2) + ';--i:' + i }); s.append(pzEstrella()); cf.append(s); }
      return [{ s: 'El equipo', t: 'Para festejar', c: 'az-azu l-fes n' + L.length, n: [cf, pzTit('Para festejar'), pzLista(L, function (p) { return pzEl('fe-1', pzAv(p.q, 'gr'), el('b', { text: p.q.n }), pzT('', p.t), el('strong', { text: p.f })); }, 'fe-g')] }];
    },
    /* 19 · autorizaciones por vencer */
    ven: function (D) {
      var L = (D.ven || []); if (L.length < 2) return []; var N = 8;
      return [{ s: 'Propiedades', t: 'Autorizaciones por vencer', c: 'az-bla l-ven', n: [pzTit('Autorizaciones\npor vencer', L.length === 1 ? 'Una en los próximos 30 días.' : L.length + ' en los próximos 30 días.'), pzLista(L.slice(0, N), function (v) { return pzEl('ve-f' + (v.dias <= 7 ? ' ya' : ''), el('strong', { text: v.dias < 0 ? 'Venció' : v.dias === 0 ? 'Hoy' : v.dias === 1 ? 'Mañana' : 'En ' + v.dias + ' días' }), el('b', { text: v.d }), pzT('', v.z), pzQuien(v.q)); }, 've-g')] }];
    },
    /* 20 · las que suma la oficina */
    pro: function (D) {
      return (D.pro || []).map(function (x) { return { s: x.s || '', t: x.t || 'Lámina propia', c: 'az-' + (x.c || 'nav') + ' l-pro' + (x.foto ? ' con' : '') + (x.x && x.x.length > 260 ? ' lar' : ''), n: [x.foto ? pzFoto(x.foto, 'zoom') : null, pzEl('pr-x', x.s ? pzT('pr-s', x.s) : null, x.t ? el('h2', { text: x.t }) : null, x.x ? pzEl('pr-p', x.x.split(/\n+/).filter(Boolean).map(function (p, i) { var li = /^[-•*]\s+/.test(p), n = el('p', { class: li ? 'li' : '', text: p.replace(/^[-•*]\s+/, '') }); n.style.setProperty('--i', i); return n; })) : null, x.u ? pzEl('no-q', pzQR(x.u), pzT('', x.uT || 'Escanealo para abrirlo')) : null)] }; });
    },
    /* 21 · lo que nos llevamos */
    fin: function (D) {
      var L = (D.fin || []).slice(0, 4); if (!L.length) return [];
      return [{ s: 'Agenda', t: 'Para esta semana', c: 'az-nav l-fin n' + L.length, n: [pzEl('fi-e', pzEstrella()), pzTit('Para esta semana'), pzLista(L, function (x) { return pzEl('fi-1', pzNum(x[0]), pzEl('fi-x', el('b', { text: x[1] }), pzT('', x[2]))); }, 'fi-g'), el('img', { class: 'fi-lo', src: 'logo-juntos-blanco.png', alt: '' })] }];
    }
  };
  function pzEstrella() { var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path'); s.setAttribute('viewBox', '0 0 100 96'); s.setAttribute('class', 'pz-es'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', 'M50 0 61.8 36.3H100L69.1 58.8 80.9 95.1 50 72.7 19.1 95.1 30.9 58.8 0 36.3H38.2Z'); s.append(p); return s; }
  /* rectángulos proporcionales: cada localidad ocupa lo que vendió */
  function pzMosaico(L0, R) {
    var fx = R > 1 ? 17.3 : 7.9, fy = R > 1 ? 7.1 : 11, W = 100 * fx, H = 100 * fy, an = R > 1 ? 14 : 12.5, L = L0.filter(function (x) { return x.v > 0; }), caja = pzEl('do-m');
    /* reparte la superficie en bloques lo más cuadrados posible */
    function cuadra(A) {
      var T = A.reduce(function (s, x) { return s + x.v; }, 0), k = W * H / T, x = 0, y = 0, w = W, h = H, i = 0, out = [];
      function peor(F, s, l) { return F.reduce(function (m, f) { var r = l * l * f.v * k / (s * s); return Math.max(m, r, 1 / r); }, 0); }
      while (i < A.length) {
        var l = Math.min(w, h), F = [A[i]], s = A[i].v * k; i++; while (i < A.length && peor(F.concat([A[i]]), s + A[i].v * k, l) <= peor(F, s, l)) { F.push(A[i]); s += A[i].v * k; i++; }
        var g = s / l, p = 0, ac = w >= h; F.forEach(function (f) { var q = f.v * k / g; out.push(ac ? { a: f, x: x, y: y + p, w: g, h: q } : { a: f, x: x + p, y: y, w: q, h: g }); p += q; }); if (ac) { x += g; w -= g; } else { y += g; h -= g; }
      } return out;
    }
    function entra(P) { return P.every(function (r) { var p = Math.max.apply(null, r.a.n.split(/\s+/).map(function (t) { return t.length; })), rn = r.a.n.length * an + 36 > r.w ? 2 : 1; return r.w >= Math.max(104, p * an + 36) && r.h >= 78 + rn * 25; }); }
    /* si a alguna no le entra el nombre, la más chica pasa a «Otras» y se arma de nuevo */
    var o = L.filter(function (x) { return x.n === 'Otras'; })[0], Z = L.filter(function (x) { return x !== o; }).slice(0, 14), ot = L.reduce(function (s, x) { return s + (Z.indexOf(x) < 0 ? x.v : 0); }, 0), P;
    for (;;) { var A = ot ? Z.concat([{ n: 'Otras', v: ot }]) : Z; P = cuadra(A); if (Z.length < 3 || entra(P)) break; if (ot) { P = cuadra(A.slice().sort(function (a, b) { return b.v - a.v; })); if (entra(P)) break; } ot += Z.pop().v; }
    P.forEach(function (r, i) { var a = r.a, dos = a.n.length * an * 1.2 + 58 > r.w, pl = Math.max.apply(null, a.n.split(/\s+/).map(function (t) { return t.length; })) * an * 1.2 + 58 > r.w, c = pzEl('do-1' + (r.w < 180 || r.h < 140 || pl || (dos && r.h < 190) ? ' ch' : r.w < 270 || r.h < 235 ? ' me' + (r.h < 190 || (dos && r.h < 225) ? ' ba' : '') : ''), el('b', { text: fmtN(a.v) }), pzT('', a.n), a.s ? el('small', { text: a.s }) : null); c.style.cssText = 'left:' + r.x / fx + '%;top:' + r.y / fy + '%;width:' + r.w / fx + '%;height:' + r.h / fy + '%;--i:' + i + ';--o:' + (a.n === 'Otras' ? 0.12 : Math.max(0.24, 1 - i * 0.085)).toFixed(2); caja.append(c); });
    return caja;
  }
  var PZ_ORD = ['por', 'num', 'cie', 'opi', 'rop', 'rca', 'nue', 'baj', 'emp', 'bus', 'con', 'mer', 'm2', 'esc', 'dat', 'not', 'don', 'lvi', 'ven', 'sem', 'pra', 'fes', 'pro', 'fin'];
  var PZ_N = { por: 'Portada', num: 'La oficina en números', cie: 'Cierres del mes', opi: 'Lo que dicen los clientes', rop: 'Los que más cerraron', rca: 'Los que más captaron', nue: 'Propiedades nuevas', baj: 'Bajas de precio', emp: '¿Quién tiene un cliente para estas?', bus: 'Clientes que buscan', con: 'Consultas de la semana', mer: 'Dólar, crédito e inflación', m2: 'Valor del m²', esc: 'Escrituras', dat: 'Datos para usar con un propietario', not: 'Noticias', don: 'Dónde vendimos', lvi: 'Lo que viene: reservas y firmas', ven: 'Autorizaciones por vencer', sem: 'La semana: guardias y agenda', pra: 'Para practicar: una objeción por semana', fes: 'Cumpleaños y bienvenidas', pro: 'Láminas propias', fin: 'Para esta semana' };
  function pantLams(D, orden) {
    var L = []; PZ_VER = D.ver ? 1 : 0;
    (orden || PZ_ORD).forEach(function (k) { var pr = /^pro:(.+)$/.exec(k), f = PZ[pr ? 'pro' : k]; if (!f) return; try { f(pr ? { pro: (D.pro || []).filter(function (x) { return x.id === pr[1]; }) } : D).forEach(function (x) { x.k = k; x.id = k + '#' + L.length; L.push(x); }); } catch (e) { console.error('Lámina ' + k, e); } }); return L;
  }
  /* una lámina dibujada, lista para escalar */
  function pantPinta(x) { var n = el('section', { class: 'pz ' + x.c, 'aria-label': x.t }, x.s ? pzEl('pz-cab', pzEstrella(), pzT('', x.s)) : null, x.n); return n; }
