
  /* ===================== En la tasación, lo vendido y lo publicado en una sola búsqueda =====================
     «Buscar comparables» trae lo que hoy se publica (67_buscacomp.js) y, mezclado, lo que se vendió cerca: los cierres de toda la red Coldwell, de BlueSoft (81_vendidos.js), y los de la oficina.
     Se suman igual, con un toque. Con BlueSoft conectado ya no hace falta abrirlo: se saca el botón y la clave de la pantalla. */
  var tasCandsTodos = tasCands;
  tasCands = function (t) { return tasCandsTodos(t).filter(function (c) { return !/^blu:/.test(c.key || ''); }); };   /* los de nuestra base siguen siendo los nuestros */
  /* las vendidas que corresponden a esta tasación, con los mismos márgenes que lo demás. Las que ya se sumaron también, para que digan «Sumado» */
  function tbuVend(t) { if (!t || t.__h) return []; var y = gGet('tasaciones', t.id) || t; VEN.du = 1; try { return tasCandsTodos(Object.assign({}, y, { comps: [] })).filter(function (c) { return c.estado === 'vendida' && +c.precio && (+c.m2c || +c.m2t || c.duda) && !(c.duM && +(y.s || {}).amb && !+c.amb); }).map(function (c) { c.fotos = c.fotos || []; return c; }); } catch (e) { console.error('Vendidas', e); return []; } finally { VEN.du = 0; } }   /* también las que tienen un dato para confirmar: se ven aparte */
  function tbuVenZ(t, q) { var L = [((tbuCual(t) || {}).s || {}).loc].concat((q.zn || []).map(function (z) { return z.n; })).filter(Boolean).slice(0, 8); return Promise.all(L.map(function (z) { return venListo(z); })).catch(function () {}); }
  function tbuSinVen(c) { var x = Object.assign({}, c, { fotos: (c.fotos || []).slice() }); delete x.ven; return x; }   /* el teléfono del colega no queda guardado en la tasación */
  /* una vendida: en cuánto cerró, cuánto pedía, cuánto tardó y quién la vendió */
  function tbuFilaV(t, o, cf) {
    var c = o.c, A = cf.alq, v = c.ven || {}, n1 = function (x) { return fmtN(x, x % 1 ? 1 : 0); }, pb = +c.pubPrecio && (c.pubMon || c.mon) === c.mon ? c.precio / c.pubPrecio - 1 : null, D = [tbuDist(o.km), c.amb ? c.amb + ' amb.' : '', c.banos ? c.banos + (c.banos === 1 ? ' baño' : ' baños') : '', c.m2c ? n1(c.m2c) + ' m²' : c.m2t ? n1(c.m2t) + ' m² tot.' : '', c.antig ? c.antig + (c.antig === 1 ? ' año' : ' años') : c.antig === 0 ? 'a estrenar' : ''].filter(Boolean).join(' · '), P = [c.fecha ? merMes(String(c.fecha).slice(0, 7), 1) : '', pb != null && pb > -0.5 && pb < 0.15 ? Math.abs(pb) < 0.004 ? 'cerró en lo que pedía' : 'pedía ' + money(c.pubPrecio, c.mon) + ', ' + pctTxt(Math.abs(pb), 0) + (pb < 0 ? ' menos' : ' más') : '', v.n ? 'tardó ' + senLapso(v.n) : ''].filter(Boolean).join(' · ');
    return el('div', { class: 'tbu-f ven' + (o.ya ? ' ya' : ''), 'data-k': c.key }, c.fotos[0] ? fovMini(c.fotos[0], 'tas-cimg', v.nf || c.fotos.length, compNom(c), function () { if (v.f) venVer(v); else tbuMira(t, o, cf); }) : el('span', { class: 'tas-cimg ph' }, icon('check', 20)),
      el('span', { class: 'tas-cmain his-c' }, el('b', { text: compNom(c) }), el('span', { class: 'his-l' }, el('span', { class: 'tag ok', text: A ? 'Alquilada' : 'Vendida' }), c.publica ? el('span', { class: 'sm', text: [v.as, c.publica].filter(Boolean).join(', ') }) : null, venContacto(v.te, v.f ? v : { as: v.as, op: A ? 'a' : 'v', d: c.dir })), P ? el('span', { class: 'sm', text: P.charAt(0).toUpperCase() + P.slice(1) }) : null, el('span', { class: 'sm' }, D, c.url ? [D ? ' · ' : '', el('a', { href: c.url, target: '_blank', rel: 'noopener', text: 'Ver cómo era' })] : null), v.du ? venAviso(v) : null),
      el('span', { class: 'tas-cp' }, el('b', {}, money(c.precio, c.mon), A ? el('small', { text: ' por mes' }) : null), el('span', { class: 'sm', text: o.um ? tasM2(cf, o.um) + ' el m²' : '' })),
      o.ya ? el('span', { class: 'tbu-ya' }, el('span', {}, icon('check', 15), 'Sumada'), el('button', { type: 'button', class: 'linkbtn', 'aria-label': 'Sacar ' + compNom(c), text: 'Sacar', onclick: function () { tbuSaca(t, c); } })) : el('button', { type: 'button', class: 'btn sm-btn', 'aria-label': 'Sumar ' + compNom(c), text: 'Sumar', onclick: function () { if (c.duda) tbuRevisa(t, c); else tasAdd(gGet('tasaciones', t.id) || t, [tbuSinVen(c)]); } }));
  }
  /* las que más sirven, de una sola vez: primero las vendidas, después las publicadas hace poco. Ni la misma propiedad ni las que hace meses que no se venden */
  function tbuLasMejores(t, A) {
    var al = tasAlq(t), y = gGet('tasaciones', t.id) || t, hay = (y.comps || []).filter(function (c) { return c.incl !== false; }).length, B = A.filter(function (o) { return o.den && !o.ya && !o.mis && o.um && !o.c.duda; }).slice().sort(function (a, b) { return a.pt - b.pt; }), V = B.filter(function (o) { return o.ve && o.pt < 2; }), P = B.filter(function (o) { return !o.ve && o.pt < 2 && o.c.fotos.length && !cpVieja({ fe: tedFe(o.c), bj: o.c.bj || '' }, todayStr(), al); }), q = Math.max(0, 7 - hay), nv = Math.min(V.length, Math.max(q - P.length, Math.ceil(q * 0.6)));
    return V.slice(0, nv).concat(P.slice(0, q - nv));
  }
  function tbuMejores(t, A) {
    if (t.__h || TBU.red) return null; var L = tbuLasMejores(t, A), v = L.filter(function (o) { return o.ve; }).length, p = L.length - v, al = tasAlq(t); if (L.length < 2) return null;
    return el('div', { class: 'tbu-mj' }, el('span', {}, el('b', { text: 'Las ' + L.length + ' que más sirven' }), el('span', { class: 'sm', text: [v ? v + (v === 1 ? (al ? ' alquilada' : ' vendida') : al ? ' alquiladas' : ' vendidas') : '', p ? p + (p === 1 ? ' publicada' : ' publicadas') + ' hace poco' : ''].filter(Boolean).join(' y ') + ', por parecido y cercanía.' })), el('button', { type: 'button', class: 'btn primary', text: 'Sumarlas', onclick: function () {
      var y = gGet('tasaciones', t.id) || t, pre = (y.comps || []).slice(); tasAdd(y, L.map(function (o) { return tbuSinVen(o.c); })); undoToast('Sumé ' + L.length + '. Revisalas y sacá las que no sirvan.', function () { gUpd('tasaciones', t.id, { comps: pre }); gFill(); }); } }));
  }
  /* al empezar una tasación, los elegidos esperan a que lleguen las vendidas de la red: si no, arranca solo con las nuestras */
  var TVE = {};
  tasMejores = (function (o) { return function (t) {
    var loc = (t.s || {}).loc; if (loc && !TVE[loc]) { TVE[loc] = 1; venListo(loc).then(function () { TVE[loc] = 2; if (gOpen && gOpen.t === 'tas' && gOpen.id === t.id && gOpen.tab === 'comp' && !/^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) gFill(); }); return []; } if (loc && TVE[loc] === 1) return [];
    var g = tasCands; tasCands = tasCandsTodos; try { return o.apply(this, arguments).map(tbuSinVen); } finally { tasCands = g; }
  }; })(tasMejores);
  /* con BlueSoft conectado, las vendidas ya están en la búsqueda */
  function tbuSinBs() { if (!venHay()) return; document.querySelectorAll('#gpBody .tas-bs').forEach(function (n) { n.remove(); }); document.querySelectorAll('#gpBody .tas-portales .hint summary').forEach(function (n) { n.textContent = n.textContent.replace(' (y las vendidas de BlueSoft)', ''); }); }
  tasComp = (function (o) { return function () { var r = o.apply(this, arguments); tbuSinBs(); venArranca().then(tbuSinBs, function () {}); return r; }; })(tasComp);
  /* de qué base sale cada uno, en la tabla de los elegidos */
  tasSrc = (function (o) { return function (c) { return /^blu:/.test(c.key || '') ? (c.op === 'a' || /^Alquilada/.test(c.nota || '') ? 'Alquilada' : 'Vendida') + ' por la red Coldwell' : o.apply(this, arguments); }; })(tasSrc);
