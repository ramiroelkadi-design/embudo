  /* ===================== Las operaciones ya firmadas, en «Mis operaciones» y en la ficha del asesor =====================
     Reemplaza a la planilla de doce columnas. Ventas y alquileres van siempre por separado, cada uno con su color y su cuenta; abajo, los doce meses. Tocar un lado o un mes
     deja en la lista solo eso. Cada operación es un renglón, y al tocarlo se ve la cuenta entera: el valor, la comisión y cuánto le queda al asesor.
     La planilla con todas las columnas sigue estando: «Planilla», y se ordena tocando el título de cada una. Los importes son la parte del asesor, en dólares. */
  var OPC = { y: 0, f: '', m: 0, ab: '', q: '', mas: 0, o: 'f', d: -1, a: '' };
  function opcModo() { return OPC.v || (OPC.v = lsGet('juntos-opc') === 'pl' ? 'pl' : 'li'); }
  function opcLado(o, al, M) {
    var l = o.miLado || '', p = o.puntas || '', v = al ? 'inquilino' : 'comprador'; if (/[vp]/.test(l)) return 'al propietario'; if (/[ci]/.test(l)) return 'al ' + v;
    return p === 'comprador' ? 'al ' + v : p === 'ambas' ? 'a las dos partes' : 'al propietario';
  }
  function opcDias(a, b) { a = String(a || '').slice(0, 10); b = String(b || '').slice(0, 10); if (!a || !b) return null; var n = Math.round((parseDay(b) - parseDay(a)) / 864e5); return n >= 0 ? n : null; }
  /* las de un año: k es 'c' (firmada), 'r' (en curso) o 'x' (no se firmó); n, lo que le queda al asesor */
  function opcFilas(a, y) {
    var R = [], M = window.ASE_MODE;
    cReal().forEach(function (c) {
      if (yearOf(c.fecha) !== y) return; var sh = cShare(c, a.id); if (!sh) return;
      var me = cParts(c).filter(function (x) { return x.id === a.id; })[0] || {}, b = cBruto(c) * sh, r = c.reservaId ? gGet('reservas', c.reservaId) : null, al = ngAl(c.operacion), sp = quedaEn(c, me), fr = c.fechaReserva || (r && r.fecha) || '', P = c.moneda === '$', me1 = al ? alqMensual(c) : null;
      var pt = (c.puntas !== 'comprador' ? +c.pctVend || 0 : 0) + (c.puntas !== 'vendedor' ? +c.pctComp || 0 : 0), tot = (+c.valor || 0) * pt / (P ? +c.cot || 1 : 1), ab = +c.abao ? (P ? +c.abao / (+c.cot || 1) : +c.abao) / 2 * sh * quedaF(c, me) : 0;
      R.push({ k: 'c', id: c.id, o: c, al: al, dir: c.direccion || '', loc: c.localidad || '', juris: c.juris || jurisDe(c.localidad), lado: opcLado(c, al), valor: +c.valor || 0, mon: c.moneda || 'U$S', cot: P ? +c.cot || 0 : 0, mes: me1 && me1.s === 'si' ? me1 : null, pt: pt, pct: tot && Math.abs(tot - b) / Math.max(tot, b, 1) < 0.02 ? pt : null, b: b, sp: sp, ab: ab, n: b * sp - ab, f: String(c.fecha || '').slice(0, 10), fr: String(fr).slice(0, 10), dias: opcDias(fr, c.fecha), pago: c.pago || (r && r.pago) || '' });
    });
    G.reservas.forEach(function (r) {
      if ((r.asesorIds || []).indexOf(a.id) < 0 || r.estado === 'cerrada' || (r.cierreId && gGet('cierres', r.cierreId))) return; var vi = rActive(r); if (!vi && yearOf(r.fecha) !== y) return; if (vi && y !== new Date().getFullYear()) return;
      var sh = 1 / ((r.asesorIds || []).length || 1), b = M && r.comEst != null ? +r.comEst : (rComEst(r) || 0) * sh, al = ngAl(r.operacion), sp = quedaAt(a, r.fecha || r.fechaFirma) || 0, l = ngLado(r, a.id), me1 = al ? alqMensual({ valor: r.precio, moneda: r.precioMon, meses: r.meses, alqMes: r.alqMes, operacion: r.operacion }) : null;
      R.push({ k: vi ? 'r' : 'x', id: r.id, o: r, al: al, dir: r.propiedad || '', loc: r.localidad || '', juris: r.juris || jurisDe(r.localidad), lado: l === 'vc' ? 'a las dos partes' : l === 'v' ? 'al propietario' : 'al ' + (al ? 'inquilino' : 'comprador'), valor: +r.precio || 0, mon: r.precioMon || 'U$S', cot: 0, mes: me1 && me1.s === 'si' ? me1 : null, pt: +r.pctCom || 0, pct: null, b: b, sp: sp, ab: 0, n: b * sp, f: String(r.fechaFirma || '').slice(0, 10), fr: String(r.fecha || '').slice(0, 10), dias: null, pago: r.pago || '' });
    });
    return R;
  }
  function opcAnios(a) {
    var S = {}, now = new Date().getFullYear(); S[now] = 1; cReal().forEach(function (c) { var y = yearOf(c.fecha); if (y && cShare(c, a.id)) S[y] = 1; });
    return Object.keys(S).map(Number).sort();
  }
  function opcValor(x) { return x.mes ? money(Math.round(x.mes.v), x.mon) + ' por mes' : x.valor ? money(x.valor, x.mon) + (x.al ? ' en total' : '') : ''; }
  function opcPlata(n) { return usd(Math.round(n)); }
  function opcSuma(L) { return L.reduce(function (s, x) { return s + x.n; }, 0); }
  function opcProm(L, f) { var V = L.map(f).filter(function (n) { return n != null && isFinite(n); }); return V.length ? V.reduce(function (s, n) { return s + n; }, 0) / V.length : null; }
  function opcCant(L) { var v = L.filter(function (x) { return !x.al; }).length, q = L.length - v; return [v ? v === 1 ? '1 venta' : v + ' ventas' : '', q ? q === 1 ? '1 alquiler' : q + ' alquileres' : ''].filter(Boolean).join(' y '); }
  /* con foto, la foto; si no, qué es */
  function opcFoto(x) { var F = []; try { var p = capDeX(x.o); F = p ? fotosDe(p) : []; } catch (e) {} return el('span', { class: 'mop-fo' }, F[0] ? cptFoto(F[0], false) : icon(x.al ? 'key' : 'home', 20)); }

  /* ----- la cuenta de una operación, al tocarla ----- */
  function opcCuenta(x, a) {
    var M = window.ASE_MODE, P = x.mon === '$' && x.cot, mo = function (u) { return P ? money(Math.round(u * x.cot), '$') : usd(Math.round(u * 100) / 100); }, D = [], A = [], ce = x.k === 'c', T;
    function ren(t, v, c) { if (v) D.push(el('div', { class: c || '' }, el('dt', { text: t }), el('dd', {}, v))); }
    ren(x.al ? 'Alquiler' : 'Valor', x.mes ? money(Math.round(x.mes.v), x.mon) + ' por mes' + (x.mes.m ? ', por ' + x.mes.m + ' meses' : '') : x.valor ? money(x.valor, x.mon) + (x.al ? ' en total' : '') : '');
    if (x.b) { ren('Comisión' + (x.pct ? ' (' + pctTxt(x.pct, 2) + ')' : ''), mo(x.b)); ren((M ? 'Tu parte' : 'Su parte') + ' (' + pctTxt(x.sp, 1) + ')', mo(x.b * x.sp)); if (x.ab) ren('Mitad del ABAO', '− ' + mo(x.ab)); }
    if (x.k !== 'x') ren(ce ? M ? 'Te quedó' : 'Le quedó' : M ? 'Cobrás' : 'Cobra', x.b ? opcPlata(x.n) + (P ? ', con el dólar a ' + fmtN(x.cot, x.cot % 1 ? 2 : 0) : '') : 'Sin comisión cargada', 'tot');
    var F = [el('div', {}, el('dt', { text: 'Reserva' }), el('dd', { text: x.fr ? dmy(x.fr) : 'Sin fecha' }))]; if (x.k !== 'x') F.push(el('div', {}, el('dt', { text: 'Firma' }), el('dd', { text: x.f ? dmy(x.f) + (x.dias == null ? '' : x.dias === 0 ? ', el mismo día' : x.dias === 1 ? ', al otro día' : ', a los ' + x.dias + ' días') : 'Sin fecha' })));
    if (x.loc && esMovil()) F.push(el('div', {}, el('dt', { text: 'Barrio' }), el('dd', { text: x.loc })));
    F.push(el('div', {}, el('dt', { text: M ? 'Representaste' : 'Representó' }), el('dd', { text: x.lado }))); if (x.pago) F.push(el('div', {}, el('dt', { text: 'Se firma por' }), el('dd', { text: x.pago.toLowerCase() }))); if (x.k === 'x' && x.o.motivoBaja) F.push(el('div', {}, el('dt', { text: 'Motivo' }), el('dd', { text: x.o.motivoBaja })));
    if (ce && M) { T = opiCelda({ k: 'c', o: x.o }); if (T) A.push(T); }
    if (!M) A.push(el('button', { type: 'button', class: 'btn sm-btn', text: ce ? 'Abrir el cierre' : 'Abrir la reserva', onclick: function () { if (ce) openCie(x.id); else openRes(x.id); } }));
    return el('div', { class: 'mop-de' }, el('dl', { class: 'mop-cu' }, D), el('dl', { class: 'mop-fe' }, F), ce && M && x.o.cp ? el('p', { class: 'sm', text: 'Se cuenta con el dólar de hoy hasta que Coldwell pase la cotización del mes.' }) : null, ce && !x.al && x.juris === 'PBA' && M && !x.ab ? el('p', { class: 'sm', text: 'Si se facturó, al liquidarte se descuenta tu mitad del ABAO.' }) : null, A.length ? el('div', { class: 'row-wrap mop-ac' }, A) : null);
  }

  /* ----- un renglón ----- */
  function opcFila(x, a, pinta) {
    var ab = OPC.ab === x.id, M = window.ASE_MODE, R = M && x.k === 'c' ? opiRtas(M.asesorId).filter(function (o) { return o.c === x.id; })[0] : null, f = x.k === 'x' ? x.fr : x.f || x.fr;
    return el('div', { class: 'mop-i' + (x.al ? ' al' : '') + (ab ? ' ab' : '') + (x.k === 'x' ? ' no' : '') },
      el('button', { type: 'button', class: 'mop-r', 'aria-expanded': String(ab), 'data-o': x.id, onclick: function () { OPC.ab = ab ? '' : x.id; pinta(x.id); } }, opcFoto(x),
        el('span', { class: 'mop-d' }, el('b', { text: dirCorta(x.dir) || 'Sin dirección' }), el('span', {}, x.loc ? el('span', { text: x.loc }) : null, R && R.r.e ? opiEstr(R.r.e) : null)),
        el('span', { class: 'mop-tp' }, el('i', {}), el('span', {}, el('b', { text: x.al ? 'Alquiler' : 'Venta' }), ' con ' + x.lado.replace(/^al /, 'el ').replace(/^a /, ''))),
        el('span', { class: 'mop-v' }, opcValor(x)),
        el('span', { class: 'mop-fh' }, f ? +f.slice(8, 10) + ' ' + MES3[+f.slice(5, 7) - 1].toLowerCase() : 'sin fecha'),
        el('span', { class: 'mop-n' }, x.k === 'x' ? el('span', { class: 'sm', text: rEst(x.o).name }) : el('b', { text: x.b ? opcPlata(x.n) : '–' })), icon('chev', 18)),
      ab ? opcCuenta(x, a) : null);
  }

  /* ----- los dos lados y los doce meses ----- */
  function opcLados(C, pinta) {
    var M = window.ASE_MODE, V = C.filter(function (x) { return !x.al; }), Q = C.filter(function (x) { return x.al; });
    function lado(L, k, uno, mas) {
      if (!L.length) return null; var on = OPC.f === k, d = opcProm(L, function (x) { return x.dias; }), t = opcSuma(L), S = [];
      if (L.length > 1) S.push((M ? 'Cada ' + (k === 'v' ? 'una' : 'uno') + ' te dejó ' : 'Cada ' + (k === 'v' ? 'una' : 'uno') + ' le dejó ') + opcPlata(t / L.length) + ' en promedio'); if (k === 'v') { var pv = opcProm(L, function (x) { return x.valor ? cValorUSD(x.o) : null; }); if (pv) S.push((L.length > 1 ? 'Valor promedio ' : 'Valor ') + usd(Math.round(pv))); } var nd = L.filter(function (x) { return x.dias != null; }).length; if (d != null && (nd > 2 || nd === L.length)) S.push(Math.round(d) === 0 ? 'Se firman el mismo día' : (Math.round(d) === 1 ? '1 día' : Math.round(d) + ' días') + ' de la reserva a la firma');
      return el('button', { type: 'button', class: 'mop-l ' + k + (on ? ' on' : ''), 'aria-pressed': String(on), title: on ? 'Volver a ver todas' : 'Ver solo ' + mas, onclick: function () { OPC.f = on ? '' : k; OPC.ab = ''; OPC.mas = 0; pinta(); } }, el('span', { class: 'mop-lt' }, el('i', {}), L.length === 1 ? uno : L.length + ' ' + mas), el('b', { text: opcPlata(t) }), S.map(function (s) { return el('span', { class: 'sm', text: s.replace(/\$S /g, '$S\u00a0') }); }));
    }
    return el('div', { class: 'mop-ls' }, lado(V, 'v', 'Una venta', 'ventas'), lado(Q, 'a', 'Un alquiler', 'alquileres'));
  }
  function opcMeses(C, y, pinta) {
    var B = [], mx = 0, M = window.ASE_MODE, X = C.filter(function (x) { return !OPC.f || x.al === (OPC.f === 'a'); }), hoy = new Date(), tope = y < hoy.getFullYear() ? 12 : hoy.getMonth() + 1, le = el('p', { class: 'mop-le', 'aria-live': 'polite' });
    for (var i = 0; i < 12; i++) { var L = X.filter(function (x) { return +x.f.slice(5, 7) === i + 1; }), v = opcSuma(L.filter(function (x) { return !x.al; })), q = opcSuma(L.filter(function (x) { return x.al; })); B.push({ L: L, v: v, q: q, t: v + q }); mx = Math.max(mx, v + q); }
    function dice(k) { var b = B[k]; le.replaceChildren(el('b', { text: cap(MESES[k]) + ': ' + opcPlata(b.t) }), b.L.length ? el('span', { text: opcCant(b.L) }) : ''); }
    function base() { if (OPC.m) dice(OPC.m - 1); else le.replaceChildren(el('b', { text: M ? 'Lo que te quedó, mes a mes' : 'Lo que le quedó, mes a mes' }), el('span', { text: 'Tocá un mes para ver sus operaciones' })); }
    var alt = function (n) { return mx ? Math.max(n > 0 ? 3 : 0, Math.round(n * 100 / mx)) : 0; }, pico = B.map(function (b) { return b.t; }).indexOf(mx);
    var g = el('div', { class: 'mop-g', role: 'group', 'aria-label': 'Mes a mes' }, B.map(function (b, k) {
      var on = OPC.m === k + 1, va = b.L.length > 0; return el('button', { type: 'button', class: 'mop-b' + (on ? ' on' : '') + (OPC.m && !on ? ' ap' : '') + (k + 1 > tope ? ' fu' : ''), disabled: !va, 'aria-pressed': String(on), 'aria-label': cap(MESES[k]) + ': ' + (va ? opcCant(b.L) + ', ' + opcPlata(b.t) : 'sin operaciones'), onclick: function () { OPC.m = on ? 0 : k + 1; OPC.ab = ''; OPC.mas = 0; pinta(); }, onmouseenter: function () { if (va) dice(k); }, onmouseleave: base, onfocus: function () { if (va) dice(k); }, onblur: base },
        el('span', { class: 'mop-bz' }, el('span', { class: 'mop-ba', style: 'height:' + alt(b.t) + '%' }, k === pico && mx > 0 ? el('em', { text: fmtN(Math.round(b.t)) }) : null, b.q > 0 ? el('i', { class: 'a', style: 'flex:' + b.q }) : null, b.v > 0 ? el('i', { class: 'v', style: 'flex:' + b.v }) : null)), el('span', { class: 'mop-bm', text: MES3[k].toLowerCase() }));
    })); base(); return el('div', { class: 'mop-ch' }, le, g);
  }
  function opcObj(a, y) {
    var s = aseStats(a, y), M = window.ASE_MODE; if (!s.obj) return null; var p = s.real / s.obj, en = s.pipeA > 1 ? s.pipeA / s.obj : 0, w = function (n) { return Math.max(0, Math.min(100, Math.round(n * 100))); };
    return el('div', { class: 'mop-ob' }, el('span', {}, el('b', { text: 'Objetivo ' + y + ': ' + pctTxt(p, 0) }), ' ' + (M ? 'Generaste ' : 'Generó ') + usd(Math.round(s.real)) + ' de ' + usd(Math.round(s.obj)) + ' en comisiones' + (en ? ', y con lo que se firma este año ' + (M ? 'llegás' : 'llega') + ' a ' + pctTxt(p + en, 0) : '') + '.'), el('span', { class: 'mop-obb', 'aria-hidden': 'true' }, el('i', { style: 'width:' + w(p) + '%' }), en ? el('i', { class: 'en', style: 'width:' + Math.min(100 - w(p), w(en)) + '%' }) : null));
  }

  /* ----- la planilla, con todas las columnas ----- */
  function opcDmy(f) { return dmy(f).replace(/\/20(\d\d)$/, '/$1'); }
  var OPC_C = [['k', 'Estado', function (x) { return x.k === 'c' ? 'Firmada' : x.k === 'r' ? 'En curso' : rEst(x.o).name; }], ['dir', 'Domicilio', function (x) { return dirCorta(x.dir) || 'Sin dirección'; }], ['al', 'Operación', function (x) { return x.al ? 'Alquiler' : 'Venta'; }], ['juris', 'Zona', function (x) { return x.juris || ''; }], ['lado', 'Representó', function (x) { return x.lado.replace(/^al? /, ''); }], ['valor', 'Valor', function (x) { return x.valor ? money(x.valor, x.mon) : ''; }, 1], ['pt', '%', function (x) { return x.pt ? pctTxt(x.pt, 2) : ''; }, 1], ['b', 'Comisión', function (x) { return x.b ? opcPlata(x.b) : ''; }, 1], ['n', 'Para el asesor', function (x) { return x.b && x.k !== 'x' ? opcPlata(x.n) : ''; }, 1], ['pago', 'Pago', function (x) { return x.pago; }], ['fr', 'Reserva', function (x) { return x.fr ? opcDmy(x.fr) : ''; }, 1], ['f', 'Firma', function (x) { return x.f ? opcDmy(x.f) : ''; }, 1], ['dias', 'Días', function (x) { return x.dias != null ? String(x.dias) : ''; }, 1]];
  function opcPlan(L, pinta) {
    var M = window.ASE_MODE, C = OPC_C.map(function (c) { return M && c[0] === 'n' ? ['n', 'Tu parte', c[2], 1] : M && c[0] === 'lado' ? ['lado', 'Representaste', c[2]] : c; }), v = function (x) { return OPC.o === 'valor' ? x.valor / (x.mon === '$' ? x.cot || +gConf.cot || 1 : 1) : x[OPC.o]; };
    L = L.slice().sort(function (p, q) { var i = v(p), j = v(q); if (i == null || i === '') return 1; if (j == null || j === '') return -1; return (i < j ? -1 : i > j ? 1 : 0) * OPC.d; });
    return el('div', { class: 'mx-wrap' }, el('table', { class: 'g-rank mop-pl' }, el('thead', {}, el('tr', {}, C.map(function (c) { var on = OPC.o === c[0]; return el('th', { scope: 'col', class: c[3] ? 'n' : '', 'aria-sort': on ? OPC.d > 0 ? 'ascending' : 'descending' : 'none' }, el('button', { type: 'button', class: on ? 'on' : '', onclick: function () { if (on) OPC.d = -OPC.d; else { OPC.o = c[0]; OPC.d = c[3] ? -1 : 1; } pinta(); } }, c[1], on ? icon('chev', 14) : null)); }))),
      el('tbody', {}, L.map(function (x) { return el('tr', { class: (x.al ? 'al' : '') + (x.k === 'x' ? ' no' : '') }, C.map(function (c) { var t = c[2](x); return el(c[0] === 'dir' ? 'th' : 'td', { scope: c[0] === 'dir' ? 'row' : null, class: c[3] ? 'n' : '' }, c[0] === 'al' ? [el('i', {}), t] : c[0] === 'dir' && !M ? el('button', { type: 'button', class: 'linkish', text: t, onclick: function () { if (x.k === 'c') openCie(x.id); else openRes(x.id); } }) : t); })); }))));
  }
  function opcObjMes(a, y) {
    var s = aseStats(a, y), acc = 0, aO = 0, now = new Date(); if (!s.obj && !s.real) return null;
    return el('details', { class: 'mop-om' }, el('summary', {}, 'Objetivo mes a mes'), el('div', { class: 'mx-wrap' }, el('table', { class: 'g-mini g-plan-m' }, el('thead', {}, el('tr', {}, ['Mes', 'Objetivo', 'Obj. acum.', 'Comisiones', 'Acumulado', '%'].map(function (h) { return el('th', { text: h }); }))), el('tbody', {}, MESES.map(function (mn, i) {
      var o = s.obj * monthShare(i), fut = y > now.getFullYear() || (y === now.getFullYear() && i > now.getMonth()); aO += o; acc += s.byM[i];
      return el('tr', { class: fut ? 'fut' : '' }, el('td', { text: cap(mn) }), el('td', { text: s.obj ? fmtN(o) : '–' }), el('td', { text: s.obj ? fmtN(aO) : '–' }), el('td', { text: s.byM[i] ? fmtN(s.byM[i]) : '–' }), el('td', { text: fmtN(acc) }), el('td', { text: s.obj ? pctTxt(acc / s.obj, 0) : '–' }));
    })))));
  }

  /* ----- todo junto. Se vuelve a dibujar solo esta parte: lo de arriba no se mueve ----- */
  function opcSec(a, y0) {
    var box = el('section', { class: 'g-sec mop' }), M = window.ASE_MODE, Y = opcAnios(a);
    if (OPC.a !== a.id) Object.assign(OPC, { a: a.id, y: 0, f: '', m: 0, ab: '', q: '', mas: 0 });
    if (!OPC.y || Y.indexOf(OPC.y) < 0) { var hay = Y.filter(function (y) { return cReal().some(function (c) { return yearOf(c.fecha) === y && cShare(c, a.id); }); }); OPC.y = hay.indexOf(y0) >= 0 || !hay.length ? (Y.indexOf(y0) >= 0 ? y0 : Y[Y.length - 1]) : hay[hay.length - 1]; }
    function lista(T) {
      var q = norm(OPC.q || ''), L = T.filter(function (x) { return x.k === 'c' && (!OPC.f || x.al === (OPC.f === 'a')) && (!OPC.m || +x.f.slice(5, 7) === OPC.m) && (!q || norm(x.dir + ' ' + x.loc).indexOf(q) >= 0); }).sort(function (p, z) { return p.f < z.f ? 1 : p.f > z.f ? -1 : 0; }), H = [], fil = OPC.f || OPC.m || q, tope = fil || OPC.mas ? L.length : 12, m = '';
      if (opcModo() === 'pl' && !esMovil()) return [opcPlan(T.filter(function (x) { return (!OPC.f || x.al === (OPC.f === 'a')) && (!OPC.m || (x.k === 'c' && +x.f.slice(5, 7) === OPC.m)) && (!q || norm(x.dir + ' ' + x.loc).indexOf(q) >= 0); }), pinta), el('p', { class: 'sm', text: 'Tocá el título de una columna para ordenar.' })];
      if (!L.length) return [el('p', { class: 'hint', text: q ? 'No hay ninguna con «' + OPC.q + '».' : 'No hay operaciones para mostrar.' })];
      if (L.length - tope < 4) tope = L.length;
      L.slice(0, tope).forEach(function (x) {
        var k = x.f.slice(0, 7); if (k !== m) { m = k; var D = L.filter(function (z) { return z.f.slice(0, 7) === k; }); H.push(el('div', { class: 'mop-m' }, el('h4', { text: k ? cap(MESES[+k.slice(5, 7) - 1]) : 'Sin fecha' }), el('span', { text: opcCant(D) }), el('b', { text: opcPlata(opcSuma(D)) }))); } H.push(opcFila(x, a, pinta));
      });
      if (L.length > tope) H.push(el('button', { type: 'button', class: 'btn mop-mas', text: 'Ver las ' + (L.length - tope) + ' anteriores', onclick: function () { OPC.mas = 1; pinta(); } })); return H;
    }
    function pinta(foco) {
      var y = OPC.y, T = opcFilas(a, y), C = T.filter(function (x) { return x.k === 'c'; }), N = T.filter(function (x) { return x.k === 'x'; }), li = el('div', { class: 'mop-li' }), fil = OPC.f || OPC.m, X = C.filter(function (x) { return (!OPC.f || x.al === (OPC.f === 'a')) && (!OPC.m || +x.f.slice(5, 7) === OPC.m); });
      var bu = C.length > 8 ? el('input', { type: 'search', class: 'opo-q', placeholder: 'Buscar por dirección o barrio', value: OPC.q || '', 'aria-label': 'Buscar una operación' }) : null; if (bu) bu.addEventListener('input', function () { OPC.q = bu.value; li.replaceChildren.apply(li, lista(T)); });
      var an = Y.length > 1 ? Y.length > 4 ? selectEl('Año', Y.slice().reverse().map(function (z) { return [String(z), String(z)]; }), String(y), function (v) { Object.assign(OPC, { y: +v, m: 0, ab: '', mas: 0, q: '' }); pinta(); }) : el('div', { class: 'seg mop-y', role: 'group', 'aria-label': 'Año' }, Y.map(function (z) { return el('button', { type: 'button', class: 'st' + (z === y ? ' on' : ''), 'aria-pressed': String(z === y), text: String(z), onclick: function () { Object.assign(OPC, { y: z, m: 0, ab: '', mas: 0, q: '' }); pinta(); } }); })) : null;
      var tit = el('div', { class: 'cpt-ct' }, el('h3', { text: 'Operaciones firmadas' + (Y.length > 1 ? '' : ' en ' + y) }), an);
      if (!C.length && !N.length) { box.replaceChildren(tit, el('p', { class: 'cpt-ca', text: M ? 'Todavía no firmaste ninguna en ' + y + '. Cuando se firme la primera, acá vas a ver cuánto te quedó y en qué mes.' : 'Todavía no tiene operaciones firmadas en ' + y + '.' }), opcObjMes(a, y) || ''); return; }
      li.replaceChildren.apply(li, lista(T));
      box.replaceChildren.apply(box, [tit, C.length ? el('div', { class: 'mop-re' }, opcLados(C, pinta), opcMeses(C, y, pinta), opcObj(a, y)) : null,
        C.length ? el('div', { class: 'mop-to' }, el('p', { class: 'mop-qu' }, el('b', { text: X.length ? cap(opcCant(X)) + (OPC.m ? ' de ' + MESES[OPC.m - 1].toLowerCase() : '') : 'Ninguna' }), fil ? el('button', { type: 'button', class: 'linkbtn', text: 'Ver todas', onclick: function () { OPC.f = ''; OPC.m = 0; OPC.ab = ''; pinta(); } }) : el('span', { class: 'sm', text: M ? 'Tocá una para ver la cuenta.' : 'Los importes son la parte del asesor.' })), bu,
          el('div', { class: 'seg cpt-sg mop-vi', role: 'group', 'aria-label': 'Cómo verlas' }, [['li', 'Lista'], ['pl', 'Planilla']].map(function (z) { var on = opcModo() === z[0]; return el('button', { type: 'button', class: 'st' + (on ? ' on' : ''), 'aria-pressed': String(on), text: z[1], onclick: function () { OPC.v = z[0]; lsSet('juntos-opc', z[0]); pinta(); } }); }))) : null, li,
        N.length && !(opcModo() === 'pl' && !esMovil()) ? el('details', { class: 'mop-no' }, el('summary', {}, N.length === 1 ? 'Una reserva que no se firmó' : N.length + ' reservas que no se firmaron'), el('div', { class: 'mop-li' }, N.sort(function (p, z) { return p.fr < z.fr ? 1 : -1; }).map(function (x) { return opcFila(x, a, function (id) { pinta(id); var d = box.querySelector('.mop-no'); if (d) d.open = true; }); }))) : null, opcObjMes(a, y)].filter(Boolean));
      if (typeof foco === 'string') { var b = Array.prototype.filter.call(box.querySelectorAll('[data-o]'), function (n) { return n.getAttribute('data-o') === foco; })[0]; if (b) b.focus({ preventScroll: true }); }
    }
    pinta(); return box;
  }
  /* la parte de abajo de «Mis operaciones» y de la solapa «Planilla» de la oficina: las tarjetas de las que están en curso se agregan arriba (69_operacion.js) */
  function opcPane(a, y) { gBody([el('div', { class: 'g-pane' }, opcSec(a, y))]); }

  /* lo que le hace falta al asesor para ver la cuenta */
  buildPortal = (function (o) { return function (a) {
    var P = o.apply(this, arguments); try {
      (P.cierres || []).forEach(function (x) { var c = gGet('cierres', x.id); if (!c) return; ['alqMes', 'meses', 'pago'].forEach(function (k) { if (c[k] != null && c[k] !== '') x[k] = c[k]; }); if (c.moneda === '$' && !cotFija(c)) x.cp = 1; });
      (P.reservas || []).forEach(function (x) { var r = gGet('reservas', x.id); if (r && r.motivoBaja && !rActive(r)) x.motivoBaja = r.motivoBaja; });
    } catch (e) { console.error('Mis operaciones', e); } return P;
  }; })(buildPortal);
