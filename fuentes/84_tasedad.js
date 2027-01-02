
  /* ===================== En la tasación, cuánto vale cada comparable =====================
     Una vendida dice lo que alguien pagó. Una publicada dice lo que alguien pide, y si hace meses que no se vende pide de más: el informe ya lo explica («no son una referencia de valor»).
     Por eso el valor sale de la mediana con pesos: las vendidas pesan más y las publicadas, cada vez menos cuanto más hace que están sin bajar. cfg.edad lo prende o lo apaga en cada tasación.
     Va en las tasaciones nuevas. En las que ya estaban, solo si se lo elige: un número que ya se entregó no cambia solo. */
  var TED_DE = '2027-01-02T00:30';
  tasConf = (function (o) { return function (t) { var c = o.apply(this, arguments), g = (t.cfg || {}).edad; c.edad = g != null ? !!g : String(t.creado || '') >= TED_DE; return c; }; })(tasConf);
  function tedFe(c) { return /^\d{4}-\d\d-\d\d/.test(c.fecha || '') ? String(c.fecha).slice(0, 10) : ''; }
  function tedPeso(c, al) {
    var f = tedFe(c), d; if (c.estado === 'vendida') { d = f ? haceD(f) : 999; return d <= 180 ? 1.5 : d <= 365 ? 1.25 : 1; } d = cpPeso({ fe: f, fc: c.fc || '', bj: c.bj || '' }, todayStr(), al); return c.sem === 'rojo' ? Math.min(d, 0.3) : c.sem ? Math.max(d, 0.7) : d;
  }
  function tedVieja(c, al) { return c.estado !== 'vendida' && (c.sem ? c.sem === 'rojo' : cpVieja({ fe: tedFe(c), bj: c.bj || '' }, todayStr(), al)); }
  /* uno que bajó hace poco volvió a competir */
  compSem = (function (o) { return function (c) { var k = o.apply(this, arguments); return k === 'rojo' && !c.sem && c.bj && haceD(c.bj) <= 90 ? 'amarillo' : k; }; })(compSem);
  tasCalc = (function (o) { return function (t) {
    var r = o.apply(this, arguments), cf = r.cf, M, b, s = 0, q = 0; if (!cf.edad || cf.base === 'manual' && +t.m2man || r.n < 3) return r; M = tasUsados(t).map(function (c) { return { eq: compM2(c, cf), w: tedPeso(c, cf.alq) }; });
    if (cf.base === 'promedio') { M.forEach(function (x) { s += x.eq * x.w; q += x.w; }); b = s / q; } else b = cpQw(M, 0.5); function rd(x) { return !x ? null : cf.alq ? alqRed(x, cf.mon) : Math.round(x / 1000) * 1000; }
    r.base = b; if (!r.sh) return r; r.valor = rd(b * r.sh); if (r.n >= 4) { r.lo = rd(cpQw(M, 0.25) * r.sh); r.hi = rd(cpQw(M, 0.75) * r.sh); } r.pub = r.valor ? rd(r.valor / (1 + cf.neg)) : null; r.valorF = +t.valorFinal || r.valor; r.pubF = +t.pubFinal || r.pub; return r;
  }; })(tasCalc);
  /* debajo de los números: cuántas son, qué cambia, y cómo sacarlo */
  function tedNota(t) {
    var cf = tasConf(t), U = tasUsados(t), V = U.filter(function (c) { return tedVieja(c, cf.alq); }), n = V.length, m = cf.alq ? 'tres' : 'seis', si, no, tx, b; if (!n || U.length < 3 || cf.base === 'manual' && +t.m2man) return null;
    function con(x) { return tasCalc(Object.assign({}, t, { cfg: Object.assign({}, t.cfg || {}, { edad: x }) })).valor; } si = con(1); no = con(0); tx = (n === U.length ? 'Todos los comparables llevan' : n === 1 ? 'Uno de los ' + U.length + ' comparables lleva' : n + ' de los ' + U.length + ' comparables llevan') + ' más de ' + m + ' meses publicado' + (n === 1 ? '' : 's') + ' sin ' + (cf.alq ? 'alquilarse' : 'venderse') + '. ';
    b = si && no && Math.abs(si / no - 1) >= 0.01; tx += n === U.length ? 'Son lo que alguien pide, no lo que alguien paga: sumá vendidos o publicados hace poco.' : cf.edad ? (n === 1 ? 'Pesa' : 'Pesan') + ' menos en el valor' + (b ? ': si ' + (n === 1 ? 'contara' : 'contaran') + ' igual que los demás, daría ' + tasP(cf, no) + '.' : ', que casi no cambia.') : (n === 1 ? 'Suele ser un precio alto' : 'Suelen ser precios altos') + ', y hoy ' + (n === 1 ? 'cuenta' : 'cuentan') + ' igual que los demás.' + (b ? ' Si ' + (n === 1 ? 'pesara' : 'pesaran') + ' menos, el valor sería ' + tasP(cf, si) + '.' : '');
    return el('div', { class: 'banner-lite ted-n' }, el('span', {}, tx, n === U.length || !b && !cf.edad ? null : [' ', el('button', { type: 'button', class: 'linkbtn', text: cf.edad ? 'Que cuenten igual' : 'Que pesen menos', onclick: function () { var y = gGet('tasaciones', t.id) || t; gUpd('tasaciones', t.id, { cfg: Object.assign({}, y.cfg || {}, { edad: cf.edad ? 0 : 1 }) }); gFill(); } })]));
  }
  tasRes = (function (o) { return function (t) { var r = o.apply(this, arguments); try { var k = document.querySelector('#gpBody .g-pane .kpis'), n = k && tedNota(gGet('tasaciones', t.id) || t); if (n) k.after(n); } catch (e) { console.error('Cuánto hace que están', e); } return r; }; })(tasRes);
  /* en cada uno de los que trae el buscador: desde cuándo está, y si bajó */
  function tedEdad(c, al) { var e = c && c.estado !== 'vendida' ? cpEdad({ fe: tedFe(c), bj: c.bj || '' }, al) : null; return e ? el('span', { class: 'sm ted-e' + (e[1] ? ' vj' : ''), text: e[0].charAt(0).toUpperCase() + e[0].slice(1) + (c.p0 ? '. Pedía ' + money(c.p0, c.mon) : '') + (cpAntes({ fe: tedFe(c), fc: c.fc }) ? '. ' + cpAntes({ fe: tedFe(c), fc: c.fc }).replace(/\.$/, '') : '') }) : null; }
  tasComp = (function (o) { return function () { memListo(); return o.apply(this, arguments); }; })(tasComp);
