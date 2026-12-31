  /* ===================== Lo que cobró y lo que viene, contra el objetivo =====================
     Va arriba de todo en «Mis operaciones», en «Mi negocio» y, en la oficina, en las solapas «Planilla» y «Negocio y reunión» (y en la hoja que se imprime). Es un solo gráfico: hasta «Hoy», lo que ya se firmó; después, lo que está reservado, en el mes en que
     se calcula que se firma. El casillero es el objetivo: lo lleno es lo cobrado y lo rayado, lo reservado. Ventas y alquileres van siempre con su color. Tiene dos vistas:
       mes a mes    el objetivo del año repartido con los pesos de Ajustes. Estrella llena, cumplido; vacía, cubierto con lo reservado
       acumulado    lo mismo sumado desde enero: en qué porcentaje del año va, en cuál tendría que ir, y si un mes flojo se compensó con otros. En enero arranca de nuevo
     Los importes son lo que le queda al asesor, y se pueden ver en comisiones. El cumplimiento se decide siempre en comisiones, que es como se mide el objetivo.
     Una reserva sin fecha de firma queda afuera hasta que se le pone un mes (la clave «mest» del seguimiento: es solo para esta cuenta, no le avisa a nadie ni cambia la reserva).
     En su portal, si el asesor cargó sus gastos en «Mi plan», los ve contra cada mes. La oficina no los ve (47_plan.js). */
  var PRY = { a: '', k: '', hv: '', t: 0, q: '', v: '', ya: {} };
  function pryK(n) { return Math.floor(n / 12) + '-' + ('0' + (n % 12 + 1)).slice(-2); }
  function pryN(k) { return +String(k).slice(0, 4) * 12 + +String(k).slice(5, 7) - 1; }
  function pryMes(k, an) { return cap(MESES[+k.slice(5, 7) - 1]) + (an ? ' ' + k.slice(0, 4) : ''); }
  function pryQ() { return PRY.q || (PRY.q = lsGet('juntos-pry') === 'b' ? 'b' : 'n'); }   /* n: lo que le queda · b: comisiones */
  function pryV() { return PRY.v || (PRY.v = lsGet('juntos-pryv') === 'a' ? 'a' : 'm'); }
  /* el objetivo de un año. Si todavía no está, el que propuso el asesor; si no, el del año anterior */
  function pryObj(a, y) {
    var o = a.objetivos || {}, v = +o[y] || 0, q; if (v || y < +todayStr().slice(0, 4)) return { v: v, de: '' };
    q = (plnLee(a.id).o || {})[y]; if (q && +q.v && !q.no) return { v: +q.v, de: 'prop' }; v = +o[y - 1] || 0; return { v: v, de: v ? 'prev' : '' };
  }
  function pryObM(a, O, i) { var b = O.v * monthShare(i % 12), sp = quedaAt(a, pryK(i) + '-15'); return { b: b, n: b * (sp == null ? 0.5 : sp) }; }
  /* las reservas en curso, con el mes en que entrarían: el de la firma, o el que calculó el asesor. Si la fecha ya pasó, es este mes */
  function pryRes(a) {
    var hoy = todayStr(), hm = hoy.slice(0, 7); return opcFilas(a, +hoy.slice(0, 4)).filter(function (x) { return x.k === 'r' && oprViva(x.o); }).map(function (x) {
      var f = oprFf(x.o), e = String(segGet(x.o, 'mest') || ''); x.f = f; x.mk = f ? (f.slice(0, 7) < hm ? hm : f.slice(0, 7)) : /^\d{4}-\d\d$/.test(e) && e >= hm ? e : ''; x.est = !f && !!x.mk; return x;
    });
  }
  /* lo que gasta por mes, si lo cargó: solo en su portal */
  function pryGasto() { try { var M = window.ASE_MODE; if (M && aseLive() && PLN.ga === M.asesorId && PLN.g) { var t = plnTot(); return (t.p + t.n) / 12; } } catch (e) {} return 0; }
  /* los meses que se ven: el año entero, tres para atrás si recién empieza y cuatro para adelante, o hasta la última reserva. El que entró hace poco arranca en su primer mes */
  function pryTodo(a) {
    var hoy = todayStr(), cy = +hoy.slice(0, 4), h = pryN(hoy), R = pryRes(a), C = [], L = [], V = {}, ini = Math.min(cy * 12, h - 3), ing = /^\d{4}-\d\d/.test(String(a.ingreso || '')) ? pryN(a.ingreso) : 0, fin, i, y;
    for (y = Math.floor(ini / 12); y <= cy; y++) opcFilas(a, y).forEach(function (x) { if (x.k === 'c' && x.f) C.push(x); });
    if (ing > ini) ini = Math.min(ing, C.reduce(function (t, x) { return Math.min(t, pryN(x.f)); }, h));
    fin = Math.max(cy * 12 + 11, h + 4, ini + 9); R.forEach(function (x) { if (x.mk) fin = Math.max(fin, Math.min(pryN(x.mk), h + 11)); }); if (fin - ini > 17) ini = fin - 17;
    var tope = pryK(fin); R.forEach(function (x) { if (x.mk > tope) x.mk = tope; });
    /* cuánto entró y cuánto está reservado en los meses que se piden, por tipo y en las dos medidas */
    function suma(si) {
      var S = {}; ['b', 'n'].forEach(function (q) { var s = function (A, al, f) { return A.reduce(function (t, x) { return t + (!!x.al === al && si(f(x)) ? x[q] || 0 : 0); }, 0); }, fc = function (x) { return x.f.slice(0, 7); }, fr = function (x) { return x.mk; }, e = S[q] = { cv: s(C, false, fc), ca: s(C, true, fc), rv: s(R, false, fr), ra: s(R, true, fr) }; e.c = e.cv + e.ca; e.r = e.rv + e.ra; e.t = e.c + e.r; }); return S;
    }
    function cuenta(m, ob, si) { m.ob = ob; Object.assign(m, suma(si)); m.ok = ob.b > 0 && m.b.c >= ob.b * 0.995; m.cub = !m.ok && m.b.r > 0 && ob.b > 0 && m.b.t >= ob.b * 0.995; return m; }
    for (i = ini; i <= fin; i++) (function (k, i) {
      var q = k.slice(0, 4), O = V[q] || (V[q] = pryObj(a, +q)), m = { k: k, i: i, y: +q, O: O, hoy: i === h, fut: i > h }, oa = { b: 0, n: 0 }, j; for (j = +q * 12; j <= i; j++) { var o = pryObM(a, O, j); oa.b += o.b; oa.n += o.n; }
      cuenta(m, pryObM(a, O, i), function (z) { return z === k; }); m.C = C.filter(function (x) { return x.f.slice(0, 7) === k; }); m.R = R.filter(function (x) { return x.mk === k; });
      m.ac = cuenta({}, oa, function (z) { return !!z && z.slice(0, 4) === q && z <= k; }); m.ac.p = O.v ? m.ac.b[m.fut ? 't' : 'c'] / O.v : 0; m.ac.e = O.v ? oa.b / O.v : 0; L.push(m);
    })(pryK(i), i);
    return { a: a, M: L, R: R, C: C, V: V, h: h, cy: cy };
  }
  function pryPc(v) { return v > 0 && v < 0.01 ? 'menos del 1%' : Math.round(v * 100) + '%'; }
  function pryEl(v) { return (v > 0 && v < 0.01 ? '' : 'el ') + pryPc(v); }
  function pryDice(m, q, ac) {
    var M = window.ASE_MODE, c = ac ? m.ac : m, z = c[q], o = c.ob[q], T = []; if (z.c) T.push((M ? 'cobraste ' : 'cobró ') + opcPlata(z.c)); if (z.r) T.push(opcPlata(z.r) + ' reservado'); if (!T.length) T.push(m.fut ? 'sin reservas' : 'sin operaciones');
    return (ac ? 'Hasta ' + pryMes(m.k, 1).toLowerCase() : pryMes(m.k, 1)) + ': ' + T.join(' y ') + (!o ? '' : ac ? ', ' + pryPc(m.ac.p) + ' del objetivo del año. Lo esperado ' + (m.fut || m.hoy ? 'es ' : 'era ') + pryPc(m.ac.e) : ', ' + pryPc(z.t / o) + ' del objetivo de ' + opcPlata(o)) + (c.ok ? ac ? '. Al día' : '. Objetivo cumplido' : '');
  }

  /* ----- el gráfico: las dos vistas se dibujan igual ----- */
  function pryGraf(T, q, ac, pon, mira) {
    var L = T.M, de = function (m) { return ac ? m.ac : m; }, mo = Math.max.apply(null, L.map(function (m) { return de(m).ob[q]; })), mt = Math.max.apply(null, L.map(function (m) { return de(m)[q].t; })), g = q === 'n' && !ac ? pryGasto() : 0, mx = !ac && mo && mt > mo * 2.6 ? mo * 2.6 : Math.max(mo * (ac ? 1 : 1.12), mt * 1.06, g * 1.1, 1);
    /* arriba queda lugar para la estrella y el número: 33 puntos, sea cual sea el alto del gráfico (--ph, en los estilos) */
    var ph = esMovil() ? 150 : Math.max(112, Math.min(186, window.innerHeight * 0.23)), alto = function (v) { return Math.round(Math.min(1, v / mx) * 1000 * (ph - 33) / ph) / 10; };
    return el('div', { class: 'pry-g' + (ac ? ' ac' : '') + (PRY.ya[T.a.id + pryV()] ? '' : ' nace'), role: 'group', 'aria-label': ac ? 'El año, sumado mes a mes' : 'Mes a mes', style: 'grid-template-columns:repeat(' + L.length + ', minmax(0, 1fr))', onmouseleave: function () { mira(''); } }, L.map(function (m, j) {
      var c = de(m), z = c[q], o = c.ob[q], cu = z.t > mx * 1.001, on = PRY.k === m.k, S = [['v', z.cv], ['a', z.ca], ['v r', z.rv], ['a r', z.ra]].filter(function (s) { return s[1] > 0; }), n = MES3[m.i % 12].toLowerCase(), t = '', cl = '', es = c.ok || c.cub, tl = '', hu = (alto(o) - alto(z.t)) / 100 * ph;
      /* el número: mes a mes, cuánto cubre lo reservado, o el importe si la barra está cortada. En el acumulado cada marca lleva el suyo: la barra, en qué parte del año va; la línea, en
         cuál tendría que ir. Si están muy juntas no entran los dos y quedan para el detalle */
      if (ac) { if (m.O.v && (z.t || m.hoy) && (es || hu >= 18)) { t = Math.round(m.ac.p * 100) + '%'; cl = m.hoy ? '' : 'm'; if (!es) tl = Math.round(m.ac.e * 100) + '%'; } } else if (cu) { t = z.t >= 1e4 ? fmtN(Math.round(z.t / 1000)) + ' mil' : fmtN(Math.round(z.t)); cl = 'm'; } else if (o && z.r && !m.ok && !m.cub) t = Math.max(1, Math.round(z.t / o * 100)) + '%';
      var su = Math.max(alto(z.t), t && !cu && !ac ? alto(o) : 0);
      return el('button', { type: 'button', class: 'pry-m' + (m.hoy ? ' hoy' : m.fut ? ' fut' : '') + (on ? ' on' : ''), 'data-k': m.k, style: '--i:' + j, 'aria-pressed': String(on), 'aria-label': pryDice(m, q, ac), onclick: function () { pon(PRY.k === m.k ? '' : m.k); }, onmouseenter: function () { mira(m.k); } },
        el('span', { class: 'pry-hy', text: m.hoy ? 'Hoy' : '' }),
        el('span', { class: 'pry-z' }, o ? el('i', { class: 'o', style: 'height:' + alto(o) + '%' }) : null, S.length ? el('span', { class: 'b' + (cu ? ' cu' : ''), style: 'height:' + alto(z.t) + '%' }, S.map(function (s) { return el('i', { class: s[0], style: 'flex:' + s[1] }); })) : null, o ? el('i', { class: 'l', style: 'bottom:' + alto(o) + '%' }) : null,
          es || t ? el('span', { class: 'e' + (c.cub ? ' v' : ''), style: 'bottom:' + su + '%' }, es ? icon('star', 13) : null, t ? el('em', { class: cl || null, text: t }) : null) : null, tl ? el('span', { class: 'e x', style: 'bottom:' + alto(o) + '%' }, el('em', { class: cl || null, text: tl })) : null),
        el('span', { class: 'pry-l' }, el('span', { class: 'g', text: n }), el('span', { class: 'c', text: n.charAt(0).toUpperCase() })), el('span', { class: 'pry-y', text: !j || m.i % 12 === 0 ? String(m.y) : '' }));
    }), g ? el('span', { class: 'pry-ga', 'aria-hidden': 'true' }, el('i', { style: 'bottom:' + alto(g) + '%' })) : null);
  }
  function pryTabla(T, q, ac) {
    var v = function (x) { return x ? fmtN(Math.round(x)) : '–'; }, H = [], Y = {}; T.M.forEach(function (m) { (Y[m.y] = Y[m.y] || []).push(m); });
    function fila(n, D, c) { return el('tr', { class: c || '' }, el('th', { scope: 'row', text: n }), D.map(function (t) { return el('td', { text: t }); })); }
    Object.keys(Y).forEach(function (y) {
      if (ac) H.push(fila(y, ['', '', '', ''], 'tot')); Y[y].forEach(function (m) { H.push(fila(pryMes(m.k), ac ? [v(m.ac.ob[q]), v(m.ac[q].t), m.O.v ? pryPc(m.ac.p) : '–', m.O.v ? pryPc(m.ac.e) : '–'] : [v(m.ob[q]), v(m[q].c), v(m[q].r), m.ob[q] ? pryPc(m[q].t / m.ob[q]) : '–'], m.hoy ? 'hoy' : '')); });
      if (!ac) { var s = function (f) { return Y[y].reduce(function (t, m) { return t + f(m); }, 0); }, o = s(function (m) { return m.ob[q]; }), co = s(function (m) { return m[q].c; }), r = s(function (m) { return m[q].r; }); H.push(fila(y, [v(o), v(co), v(r), o ? pryPc((co + r) / o) : '–'], 'tot')); }
    });
    return el('div', { class: 'pry-ta' }, el('table', {}, el('thead', {}, el('tr', {}, (ac ? ['Hasta', 'Objetivo', 'Cobrado y reservado', 'Del año', 'Esperado'] : ['Mes', 'Objetivo', 'Cobrado', 'Reservado', 'Cubierto']).map(function (t) { return el('th', { scope: 'col', text: t }); }))), el('tbody', {}, H)));
  }

  /* ----- al costado: un mes, el año o lo que viene ----- */
  function pryFila(x, q, T) {
    var ce = x.k === 'c', d = ce || x.f ? +x.f.slice(8, 10) + '/' + +x.f.slice(5, 7) : 'mes estimado', n = dirCorta(x.dir) || 'Sin dirección'; if (!ce && x.f && x.f < todayStr()) d += ', ya pasó';
    return el('button', { type: 'button', class: 'pry-o' + (x.al ? ' al' : '') + (ce ? '' : ' r'), title: ce ? 'Ver la cuenta' : 'Ver qué falta para firmar', onclick: function () { pryVer(x, T.a); } }, el('i', {}), el('span', {}, el('b', { text: n, title: n }), el('span', { text: (x.al ? 'Alquiler' : 'Venta') + ', ' + d + (x.o.estado === 'pendiente' ? '. Falta que la acepten' : '') })), el('b', { class: 'n', text: x[q] ? opcPlata(x[q]) : '–' }));
  }
  /* de cada operación se va a su detalle, más abajo */
  function pryVer(x, a) {
    var s = document.querySelector('.g-sec.mop'), va = !s, ce = x.k === 'c', sel = ce ? '.mop-r[data-o="' + x.id + '"]' : '.opr[data-opr="' + x.id + '"]', U;
    if (ce) { Object.assign(OPC, { a: a.id, y: +x.f.slice(0, 4), f: '', q: '', m: +x.f.slice(5, 7), ab: x.id, mas: 0 }); if (opcModo() === 'pl') { OPC.v = 'li'; lsSet('juntos-opc', 'li'); } } else { U = oprU(x.id); U.on = U.ver = true; }
    if (va) { if (window.ASE_MODE) diaIr('ops')(); else { gOpen.tab = 'ops'; gOpen.sub = ''; gFill(); } } else if (ce) s.replaceWith(opcSec(a, OPC.y)); else oprAbre(x.o, true);
    setTimeout(function () { var n = document.querySelector(sel); if (!n) return; try { n.focus({ preventScroll: true }); } catch (e) {} n.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, va ? 260 : 60);
  }
  function pryNav(T, m, pon, t) {
    var i = T.M.indexOf(m), ir = function (d, r) { var x = T.M[i + d]; return el('button', { type: 'button', class: 'pry-ir' + (d < 0 ? ' an' : ''), disabled: !x, 'aria-label': r, onclick: function () { pon(x.k); } }, icon('chev', 18)); };
    return el('div', { class: 'pry-cb' }, ir(-1, 'El mes anterior'), el('h4', { text: t }), ir(1, 'El mes siguiente'));
  }
  function pryEst(t, v) { return el('span', { class: 'pry-ok' + (v ? ' v' : '') }, icon('star', 13), t); }
  function pryNum(n, t) { return el('p', { class: 'pry-n' }, el('b', { text: n }), el('span', { text: t })); }
  function pryUno(T, m, q, pon) {
    var M = window.ASE_MODE, z = m[q], o = m.ob[q], N = [pryNav(T, m, pon, pryMes(m.k, 1))], L = m.C.concat(m.R).sort(function (x, y) { return (x.f || '9') < (y.f || '9') ? -1 : 1; }), g = q === 'n' ? pryGasto() : 0, n = m.fut ? z.r : z.c, fal = o - z.t, A = m.ac;
    N.push(n ? pryNum(opcPlata(n), m.fut ? 'para cobrar' : (M ? 'cobraste' : 'cobró') + (m.hoy ? ' hasta hoy' : '')) : el('p', { class: 'pry-n v', text: m.fut ? 'Todavía sin reservas.' : m.hoy ? 'Todavía no se firmó ninguna.' : 'No se firmó ninguna operación.' }));
    if (m.hoy && z.r) N.push(el('p', {}, 'Y ', el('b', { text: opcPlata(z.r) }), ' reservados para este mes.'));
    if (o) N.push(el('p', {}, 'Objetivo: ', el('b', { text: opcPlata(o) }), '. ', m.ok ? pryEst(z.c > o * 1.01 ? (M ? 'Lo pasaste' : 'Lo pasó') + ' por ' + opcPlata(z.c - o) + '.' : 'Cumplido.') : m.cub ? pryEst('Ya está cubierto.', 1) : m.fut ? z.t ? 'Falta reservar ' + opcPlata(fal) + '.' : '' : (m.hoy ? 'Faltan ' : 'Faltaron ') + opcPlata(fal) + '.'));
    /* un mes flojo se puede compensar con otros: eso lo dice el acumulado */
    if (o && (!m.fut || A.b.t)) N.push(el('p', { class: 'pry-ac' }, A.ok && !m.ok ? pryEst('En el año ' + (M ? 'lo compensaste' : 'lo compensó') + ':') : A.ok ? pryEst('En el año:') : 'En el año:', ' ' + (m.fut || m.hoy ? 'va en ' : 'iba en ') + pryEl(A.p) + ' del objetivo, y lo esperado ' + (m.fut || m.hoy ? 'es ' : 'era ') + pryPc(A.e) + '.'));
    if (g) N.push(el('p', { class: 'pry-gx' }, 'Tus gastos: ' + opcPlata(g) + '. ' + (z.t > g * 1.01 ? (m.fut ? 'Te quedarían ' : 'Te quedaron ') + opcPlata(z.t - g) + '.' : z.t ? 'Cubre ' + pryEl(z.t / g) + '.' : '')));
    if (L.length) N.push(el('div', { class: 'pry-os' }, L.map(function (x) { return pryFila(x, q, T); })));
    N.push(el('button', { type: 'button', class: 'pry-li', text: 'Ver lo que viene', onclick: function () { pon(''); } })); return N;
  }
  /* el año sumado hasta un mes */
  function pryHasta(T, m, q, pon, cual) {
    var M = window.ASE_MODE, A = m.ac, z = A[q], o = A.ob[q], v = m.fut ? z.t : z.c, es = m.fut || m.hoy ? 'es' : 'era', d = z[m.fut ? 't' : 'c'] - o, N = [pryNav(T, m, pon, 'Hasta ' + pryMes(m.k, 1).toLowerCase())];
    N.push(v ? pryNum(opcPlata(v), m.fut && z.r ? z.c ? 'con lo reservado' : 'reservado' : (M ? 'cobraste' : 'cobró') + ' en el año') : el('p', { class: 'pry-n v', text: m.fut ? 'Todavía sin reservas para ' + m.y + '.' : 'Todavía no se había firmado ninguna.' }));
    if (o) N.push(el('p', {}, 'Es ', el('b', { text: pryEl(A.p) }), ' del objetivo de ' + m.y + '. Lo esperado ' + es + ' ', el('b', { text: pryPc(A.e) }), '.'), el('p', {}, A.ok ? pryEst('Al día' + (d > o * 0.01 ? ', con ' + opcPlata(d) + ' de más.' : '.')) : A.cub ? pryEst('Al día con lo reservado.', 1) : 'Para estar al día ' + (es === 'es' ? 'faltan ' : 'faltaban ') + opcPlata(-d) + '.'));
    var x = m[q], t = m.fut ? x.r : x.c; N.push(el('p', { class: 'pry-ac' }, 'En ' + MESES[m.i % 12] + (t ? m.fut ? ' hay ' + opcPlata(t) + ' reservados' : (M ? ' cobraste ' : ' cobró ') + opcPlata(t) : m.fut ? ' no hay reservas' : ' no se firmó ninguna') + (m.ob[q] ? ', y el objetivo del mes ' + es + ' ' + opcPlata(m.ob[q]) + '.' : '.') + (A.ok && !m.ok && !m.fut ? (M ? ' Lo compensaste' : ' Lo compensó') + ' con otros meses.' : '')));
    N.push(el('div', { class: 'pry-pi' }, el('button', { type: 'button', class: 'pry-li', text: 'Ver ese mes', onclick: function () { cual('m'); } }), el('button', { type: 'button', class: 'pry-li', text: 'Ver el año', onclick: function () { pon(''); } }))); return N;
  }
  function pryAnio(T, q) {
    var M = window.ASE_MODE, m = T.M.filter(function (x) { return x.hoy; })[0], A = m.ac, O = m.O, z = A[q], y = T.cy, e = expFrac(y), an = pryAnual(T.a, O, y)[q], d = z.c - an * e, p = A.b.c / (O.v || 1), F = T.M.filter(function (x) { return x.y === y && !x.fut; }), B = F.slice().sort(function (r, s) { return s[q].c - r[q].c; })[0], ok = F.filter(function (x) { return x.ok; }), N = [el('h4', { text: y + ', hasta hoy' })], r1 = T.M.filter(function (x) { return x.y > y; }).pop();
    if (!O.v) return N.concat([z.c ? pryNum(opcPlata(z.c), M ? 'cobraste en el año' : 'cobró en el año') : null, el('p', { text: 'Sin un objetivo cargado no hay con qué compararlo.' })].filter(Boolean));
    N.push(pryNum(pryPc(p), 'del objetivo del año'));
    N.push(el('p', {}, e > 0.985 ? '' : 'A esta altura lo esperado es ' + pryPc(e) + '. ', d >= 0 ? pryEst(d > an * 0.02 ? (e > 0.985 ? (M ? 'Pasaste el objetivo por ' : 'Pasó el objetivo por ') + opcPlata(d) + '.' : (M ? 'Vas ' : 'Va ') + opcPlata(d) + ' arriba.') : 'Al día.') : (e > 0.985 ? 'El año termina y para el 100% faltan ' : 'Para estar al día faltan ') + opcPlata(-d) + '.'));
    if (z.r) { var hf = T.M.filter(function (x) { return x.y === y; }).pop(); N.push(el('p', { text: 'Con lo reservado para este año ' + (M ? 'llegás' : 'llega') + ' a ' + pryPc(hf.ac.b.t / O.v) + '.' })); }
    if (F.length > 1) N.push(el('p', { class: 'pry-ac' }, (ok.length ? (M ? 'Cumpliste ' : 'Cumplió ') + (ok.length === 1 ? 'un mes' : ok.length + ' meses') + ' de ' + F.length : 'Todavía no ' + (M ? 'cumpliste' : 'cumplió') + ' ningún mes') + '.' + (ok.length < F.length && d >= 0 ? ' Los otros se compensaron.' : '') + (B && B[q].c ? ' El mejor fue ' + MESES[B.i % 12] + ', con ' + opcPlata(B[q].c) + '.' : '')));
    if (r1 && r1.ac.b.r && r1.O.v) N.push(el('p', { class: 'pry-ac', text: r1.y + ' ya arranca con ' + pryEl(r1.ac.b.r / r1.O.v) + ' reservado.' })); return N;
  }
  function pryAnual(a, O, y) { var t = { b: 0, n: 0 }, i; for (i = 0; i < 12; i++) { var o = pryObM(a, O, y * 12 + i); t.b += o.b; t.n += o.n; } return t; }
  function pryViene(T, q, pon) {
    var M = window.ASE_MODE, R = T.R, su = function (L) { return L.reduce(function (t, x) { return t + (x[q] || 0); }, 0); }, sin = R.filter(function (x) { return !x.mk; }), tot = su(R), F = T.M.filter(function (m) { return m.fut || (m.hoy && m[q].r > 0); }).slice(0, 3), N = [el('h4', { text: 'Lo que viene' })], g = q === 'n' ? pryGasto() : 0, vivo = M ? aseLive() : canGestion(), D = addDaysStr(todayStr(), -365);
    N.push(R.length ? pryNum(opcPlata(tot), 'para cobrar, en ' + opcCant(R)) : el('p', { text: M ? 'Todavía no tenés reservas en curso. Cuando haya una, acá ves qué parte del objetivo cubre.' : 'No tiene reservas en curso.' }));
    if (F.some(function (m) { return m.ob[q]; })) {
      N.push(el('div', { class: 'pry-fs' }, el('p', { class: 'sm', text: 'Cuánto del objetivo ya está reservado' }), F.map(function (m) { var p = m.ob[q] ? m[q].t / m.ob[q] : 0; return el('button', { type: 'button', class: 'pry-f', title: 'Ver ' + MESES[m.i % 12], onclick: function () { pon(m.k); } }, el('span', { text: pryMes(m.k) }), el('span', { class: 'ba' }, el('i', { style: 'width:' + Math.min(100, Math.round(p * 100)) + '%' })), el('b', { text: p >= 0.995 ? 'cubierto' : pryPc(p) })); })));
      /* cuántas ventas como las suyas harían falta: con al menos tres firmadas en el último año */
      var W = T.C.filter(function (x) { return !x.al && x.f >= D && x[q] > 0; }), av = W.length > 2 ? su(W) / W.length : 0, fa = F.reduce(function (t, m) { return t + Math.max(0, m.ob[q] - m[q].t); }, 0), n = av ? Math.ceil(fa / av - 0.15) : 0;
      if (fa <= 0) N.push(el('p', { text: F.length > 1 ? 'Los ' + F.length + ' meses están cubiertos.' : 'El mes está cubierto.' })); else if (n > 0 && n < 13) N.push(el('p', { text: 'Para llegar en ' + (F.length === 3 ? 'los tres' : F.length === 2 ? 'los dos' : 'ese mes') + (n === 1 ? ' falta una venta' : ' faltan ' + (n > 3 ? 'unas ' : '') + n + ' ventas') + ' como las ' + (M ? 'tuyas' : 'suyas') + ', de ' + opcPlata(av) + (n === 1 ? '.' : ' cada una.') }));
    }
    if (sin.length) N.push(el('p', { class: 'pry-si' }, (sin.length === 1 ? 'Una todavía no tiene' : sin.length + ' todavía no tienen') + ' fecha de firma: son ' + opcPlata(su(sin)) + ' que no están en el gráfico.', vivo ? el('button', { type: 'button', class: 'pry-li', text: sin.length === 1 ? 'Ponerle un mes' : 'Ponerles un mes', onclick: function () { pryFechas(T.a); } }) : null));
    if (g && tot) { var ms = tot / g; N.push(el('p', { class: 'pry-gx' }, 'Gastás ' + opcPlata(g) + ' por mes: lo reservado cubre ' + (ms < 0.95 ? pryEl(ms) + ' de un mes.' : ms < 1.3 ? 'un mes.' : ms < 1.75 ? 'un mes y medio.' : Math.abs(ms - Math.round(ms)) < 0.25 ? Math.round(ms) + ' meses.' : 'más de ' + Math.floor(ms) + ' meses.'))); }
    else if (M && aseLive() && !g && /^ok/.test(PLN.est) && PLN.ga === M.asesorId && q === 'n') N.push(el('p', { class: 'pry-gx' }, 'Cargá lo que gastás por mes y ves si cada mes te alcanza. ', el('button', { type: 'button', class: 'pry-li', text: 'Sumar mis gastos', onclick: diaIr('neg', 'obj') })));
    return N;
  }
  /* a las que no tienen fecha: en qué mes se calcula que se firman */
  function pryFechas(a) {
    if (oprVista()) return; var h = pryN(todayStr()), L = pryRes(a).filter(function (x) { return !x.f; }), O = [0, 1, 2, 3, 4, 5].map(function (d) { return [pryK(h + d), d ? pryMes(pryK(h + d)) : 'Este mes']; }).concat([['', 'No sé']]);
    showModal(L.length === 1 ? '¿En qué mes se firmaría?' : '¿En qué mes se firmaría cada una?', el('div', { class: 'pry-me' }, el('p', { class: 'sm', text: 'Es solo para el gráfico: no cambia la reserva ni le avisa a nadie. Cuando tenga fecha de firma, manda la fecha.' }), L.map(function (x) {
      return el('div', { class: 'field' }, el('span', {}, el('b', { text: dirCorta(x.dir) || 'Sin dirección' }), '. ' + (x.al ? 'Alquiler' : 'Venta') + (x.n ? ', ' + opcPlata(x.n) : '')), relChips(O, function () { return String(segGet(x.o, 'mest') || ''); }, function (k) { if (oprUna(x.o, 'mest', k, true)) pryRepinta(); }));
    })), [el('button', { type: 'button', class: 'btn primary', text: 'Listo', onclick: function () { closeModal(true); } })]);
  }

  /* ----- todo junto. En «Mi negocio» y en la reunión lleva además el link al plan ----- */
  function prySec(a, neg) {
    var T = pryTodo(a), M = window.ASE_MODE; if (!T.R.length && !T.M.some(function (m) { return m.b.t > 0 || (m.ob.b > 0 && a.activo !== false); })) return null; if (PRY.a !== a.id) Object.assign(PRY, { a: a.id, k: '', hv: '', t: 0 }); if (PRY.k && !T.M.some(function (m) { return m.k === PRY.k; })) PRY.k = '';
    if (M && aseLive()) try { plnTrae(a.id); } catch (e) { console.error('Gastos', e); }
    var box = el('div', { class: 'pry' }), pv = el('div', { class: 'pry-v' }), pd = el('div', { class: 'pry-d' }), pan = el('div', { class: 'pry-p' }, pv, pd), sec = el('section', { class: neg ? 'pry-sec' : 'g-sec pry-sec' }, box); sec.__a = a.id; sec.__neg = neg;
    /* el resumen queda siempre, guardando el lugar, y el mes se ve encima: así la tarjeta no cambia de alto al pasar por los meses */
    function panel() { var k = PRY.hv || PRY.k, m = k ? T.M.filter(function (x) { return x.k === k; })[0] : null; if (m) { pd.replaceChildren.apply(pd, pryV() === 'a' ? pryHasta(T, m, pryQ(), pon, cual) : pryUno(T, m, pryQ(), pon)); pd.scrollTop = 0; } pan.classList.toggle('uno', !!m); pan.classList.toggle('mira', !!PRY.hv && PRY.hv !== PRY.k); }
    function pon(k) { PRY.k = k; PRY.hv = ''; box.querySelectorAll('.pry-m').forEach(function (n) { var on = n.getAttribute('data-k') === k; n.classList.toggle('on', on); n.setAttribute('aria-pressed', String(on)); }); panel(); }
    /* con el mouse, cada mes se ve al pasar por encima; al tocarlo queda fijo */
    function mira(k) { if (!window.matchMedia('(hover: hover)').matches || PRY.hv === k) return; PRY.hv = k; panel(); }
    function cual(v) { PRY.v = v; PRY.hv = ''; lsSet('juntos-pryv', v); pinta(); }
    function link(t, fn, id) { return el('button', { type: 'button', class: 'pry-li', 'data-l': id, text: t, onclick: function () { fn(); pinta(); var n = box.querySelector('[data-l="' + id + '"]'); if (n) n.focus({ preventScroll: true }); } }); }
    function pinta() {
      var q = pryQ(), ac = pryV() === 'a', y = T.cy, h = T.M.filter(function (m) { return m.hoy; })[0], c = h.ac[q].c, e = expFrac(y), hay = function (f) { return T.M.some(f); }, g = q === 'n' && !ac ? pryGasto() : 0, pr = T.M.filter(function (m) { return m.O.de; })[0], ley = function (k, t) { return el('span', {}, el('i', { class: k }), t); }, de = function (m) { return ac ? m.ac : m; };
      var fr = y + ': ' + (c ? (q === 'b' ? (M ? 'generaste ' : 'generó ') + opcPlata(c) + ' en comisiones' : (M ? 'cobraste ' : 'cobró ') + opcPlata(c)) + (h.O.v && !h.O.de ? ', ' + pryEl(h.ac.b.c / h.O.v) + ' del objetivo del año.' : '.') : 'todavía no ' + (M ? 'firmaste' : 'firmó') + ' ninguna operación.') + (h.O.v && !h.O.de && e < 0.985 ? ' A esta altura lo esperado es ' + pryPc(e) + '.' : '');
      box.replaceChildren.apply(box, [el('div', { class: 'pry-h' }, el('div', {}, el('h3', { text: M ? 'Lo que cobraste y lo que viene' : 'Lo que cobró y lo que viene' }), el('p', { text: fr })),
          el('div', { class: 'pry-q', role: 'group', 'aria-label': 'Qué se ve' }, [['m', 'Mes a mes'], ['a', 'Acumulado']].map(function (z) { var on = pryV() === z[0]; return el('button', { type: 'button', class: on ? 'on' : '', 'aria-pressed': String(on), text: z[1], onclick: function () { cual(z[0]); box.querySelector('.pry-q .on').focus({ preventScroll: true }); } }); }))),
        el('div', { class: 'pry-c' }, PRY.t ? pryTabla(T, q, ac) : pryGraf(T, q, ac, pon, mira),
          el('div', { class: 'pry-le' }, hay(function (m) { return m.b.cv || m.b.rv; }) ? ley('v', 'Ventas') : null, hay(function (m) { return m.b.ca || m.b.ra; }) ? ley('a', 'Alquileres') : null, hay(function (m) { return m.b.r; }) ? ley('r', 'Reservado') : null, hay(function (m) { return m.ob.b; }) ? ley('l', 'Objetivo') : null, hay(function (m) { return de(m).ok; }) ? el('span', {}, icon('star', 13), ac ? 'Al día' : 'Cumplido') : null, hay(function (m) { return de(m).cub; }) ? el('span', { class: 've' }, icon('star', 13), ac ? 'Al día con lo reservado' : 'Cubierto') : null, g ? ley('g', 'Tus gastos') : null),
          el('p', { class: 'pry-pv' }, el('span', { text: 'Importes: ' + (q === 'b' ? 'comisiones.' : M ? 'lo que te queda.' : 'la parte del asesor.') }), link(q === 'b' ? (M ? 'Ver lo que me queda' : 'Ver la parte del asesor') : 'Verlos en comisiones', function () { PRY.q = q === 'b' ? 'n' : 'b'; lsSet('juntos-pry', PRY.q); }, 'q'), link(PRY.t ? 'Ver el gráfico' : 'Ver los números', function () { PRY.t = PRY.t ? 0 : 1; }, 't'), neg ? el('button', { type: 'button', class: 'pry-li', text: M ? 'Qué hacer para llegar' : 'Ver su plan', onclick: ngIr('pla') }) : null),
          pr ? el('p', { class: 'pry-pv' }, el('span', { text: pr.O.de === 'prop' ? 'Para ' + pr.y + ' se usa el objetivo que ' + (M ? 'propusiste' : 'propuso') + ', ' + usd(Math.round(pr.O.v)) + ' en comisiones. Falta que ' + (M ? 'lo confirme la oficina.' : 'lo confirmes.') : 'Para ' + pr.y + ' todavía no hay objetivo: se usa el de ' + (pr.y - 1) + '.' }), M ? pr.O.de === 'prop' || !aseLive() ? null : el('button', { type: 'button', class: 'pry-li', text: 'Armar mi plan ' + pr.y, onclick: diaIr('neg', 'pla') }) : canGestion() ? el('button', { type: 'button', class: 'pry-li', text: pr.O.de === 'prop' ? 'Verlo' : 'Definirlo', onclick: function () { plnAbre(a.id); } }) : null)
            : !hay(function (m) { return m.ob.b; }) ? el('p', { class: 'pry-pv' }, el('span', { text: M ? 'Todavía no tenés un objetivo. Sale de tus gastos y de lo que querés ahorrar.' : 'No tiene un objetivo cargado.' }), M ? aseLive() ? el('button', { type: 'button', class: 'pry-li', text: 'Armar mi plan', onclick: diaIr('neg', 'pla') }) : null : canGestion() ? el('button', { type: 'button', class: 'pry-li', text: 'Definirlo', onclick: function () { plnAbre(a.id); } }) : null) : null), pan]);
      pv.replaceChildren.apply(pv, ac ? pryAnio(T, q) : pryViene(T, q, pon)); panel(); PRY.ya[a.id + pryV()] = 1;
      if (PRY.t) requestAnimationFrame(function () { var t = box.querySelector('.pry-ta'), f = t && t.querySelector('.hoy'); if (f) t.scrollTop = Math.max(0, f.offsetTop - t.clientHeight + f.offsetHeight * 3); });
    }
    pinta(); return sec;
  }
  function pryRepinta() { var n = document.querySelector('.pry-sec'), a = n && (gGet('asesores', n.__a) || ((window.ASE_MODE || {}).portal || {}).a); if (!a) return; try { var m = prySec(a, n.__neg); if (m) n.replaceWith(m); else n.remove(); } catch (e) { console.error('Lo que viene', e); } }
  aseOps = (function (o) { return function (a) { var r = o.apply(this, arguments); try { var P = $('#gpBody .g-pane'), s = P && prySec(a); if (s) P.prepend(s); } catch (e) { console.error('Lo que viene', e); } return r; }; })(aseOps);
  /* cambia si se corre la firma de una operación o cuando llegan los gastos del asesor */
  oprPinta = (function (o) { return function () { var r = o.apply(this, arguments); pryRepinta(); return r; }; })(oprPinta);
  plnListo = (function (o) { return function () { var r = o.apply(this, arguments); if (gOpen && gOpen.tab === 'ops') pryRepinta(); return r; }; })(plnListo);

  /* ----- en la hoja de la reunión: las dos vistas, una al lado de la otra, en comisiones. Devuelve cuánto ocupa ----- */
  function pryHoja(doc, a, X, Y, W) {
    var T = pryTodo(a), L = T.M, h = 30, w = (W - 8) / 2, c = w / L.length, VE = [31, 85, 208], AL = [26, 159, 181], cl = function (C) { return C.map(function (v) { return Math.round(v + (255 - v) * 0.62); }); }, letra = function (n, b, C) { doc.setFont('helvetica', b ? 'bold' : 'normal'); doc.setFontSize(n); doc.setTextColor.apply(doc, C || [27, 36, 64]); }; if (!L.some(function (m) { return m.b.t || m.ob.b; })) return 0;
    [0, 1].forEach(function (ac) {
      var x0 = X + ac * (w + 8), de = function (m) { return ac ? m.ac : m; }, mo = Math.max.apply(null, L.map(function (m) { return de(m).ob.b; })), mt = Math.max.apply(null, L.map(function (m) { return de(m).b.t; })), mx = !ac && mo && mt > mo * 2.6 ? mo * 2.6 : Math.max(mo, mt, 1), ba = Y + 6 + h, al = function (v) { return Math.min(1, v / mx) * (h - 4); }; letra(9, 1); doc.text(ac ? 'Acumulado del a\u00f1o' : 'Mes a mes', x0, Y + 2.5);
      L.forEach(function (m, i) {
        var z = de(m).b, o = de(m).ob.b, x = x0 + i * c, y = ba; if (m.hoy) { doc.setFillColor(224, 231, 247); doc.rect(x, Y + 5, c, h + 5, 'F'); } if (o) { doc.setFillColor(238, 241, 248); doc.rect(x + c * 0.12, ba - al(o), c * 0.76, al(o), 'F'); }
        var fa = z.t > mx ? mx / z.t : 1; [[z.cv, VE], [z.ca, AL], [z.rv, cl(VE)], [z.ra, cl(AL)]].forEach(function (s) { var g = al(s[0] * fa); if (s[0] > 0) { doc.setFillColor.apply(doc, s[1]); doc.rect(x + c * 0.24, y - g, c * 0.52, g, 'F'); y -= g; } }); if (o) { doc.setFillColor(27, 36, 64); doc.rect(x + c * 0.06, ba - al(o) - 0.25, c * 0.88, 0.5, 'F'); }
        letra(6.5, m.hoy, m.hoy ? null : [110, 118, 140]); doc.text(MES3[m.i % 12].charAt(0), x + c / 2, ba + 3.2, { align: 'center' }); if (!i || m.i % 12 === 0) doc.text(String(m.y), x + c / 2, ba + 6, { align: 'center' });
        if (ac && m.hoy && m.O.v) { letra(7, 1); doc.text(Math.round(m.ac.p * 100) + '%', x + c / 2, ba - al(z.t) - 1.2, { align: 'center' }); if (al(o) - al(z.t) > 5) { letra(6.5); doc.text(Math.round(m.ac.e * 100) + '%', x + c / 2, ba - al(o) - 1.2, { align: 'center' }); } }
      }); doc.setDrawColor(170, 178, 198); doc.line(x0, ba, x0 + w, ba);
    });
    var lx = X, ly = Y + h + 16; [['Ventas', VE], ['Alquileres', AL], ['Reservado, m\u00e1s claro', cl(VE)], ['Objetivo', null]].forEach(function (l) { if (l[1]) { doc.setFillColor.apply(doc, l[1]); doc.rect(lx, ly - 2.2, 2.4, 2.4, 'F'); } else { doc.setFillColor(27, 36, 64); doc.rect(lx, ly - 1.2, 4, 0.5, 'F'); } letra(8, 0, [80, 88, 110]); doc.text(l[0], lx + (l[1] ? 3.6 : 5.2), ly); lx += doc.getTextWidth(l[0]) + 10; });
    if (T.R.length) { letra(8, 0, [80, 88, 110]); doc.text('Para cobrar: ' + usd(Math.round(T.R.reduce(function (t, x) { return t + (x.b || 0); }, 0))) + ' en comisiones', X + W, ly, { align: 'right' }); } return h + 21;
  }
