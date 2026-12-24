  /* ===================== Que responda al toque =====================
     1. Lo que se saca de todos los datos (avisos repetidos, valor del m² por zona, buscar por clave, de quién es cada propiedad) se calcula una sola
        vez por pasada: vale mientras corre la tarea en curso y se descarta apenas cambia un dato.
     2. Lo que llega de la base no dibuja en el acto: se junta y se dibuja de una, con aire entre una vez y otra según lo que tarda este equipo.
     3. Lo que no se ve (publicar los portales, avisos, copias) se hace de a poco, en los ratos libres. */
  var PAS = { C: null }, MIE = { v: '', C: {} };
  function unaVez(k, f) {
    var C = PAS.C; if (!C) { C = PAS.C = Object.create(null); Promise.resolve().then(function () { if (PAS.C === C) PAS.C = null; }); }
    if (k in C) return C[k]; var v = f(); if (PAS.C === C) C[k] = v; return v;
  }
  /* cambió algo: lo calculado ya no sirve */
  function pasCorta() { PAS.C = null; window.__dv = (window.__dv || 0) + 1; }
  window.__corta = pasCorta;
  /* vale entre una tarea y otra, mientras no llegue ni se guarde nada */
  function mientras(k, f) { var v = (window.__dv || 0) + '|' + todayStr(); if (MIE.v !== v) MIE = { v: v, C: Object.create(null) }; var C = MIE.C; return k in C ? C[k] : (C[k] = f()); }
  gSet = (function (o) { return function () { pasCorta(); try { return o.apply(this, arguments); } finally { pasCorta(); } }; })(gSet);
  gUpd = (function (o) { return function () { pasCorta(); try { return o.apply(this, arguments); } finally { pasCorta(); } }; })(gUpd);
  gDel = (function (o) { return function () { pasCorta(); try { return o.apply(this, arguments); } finally { pasCorta(); } }; })(gDel);
  gSaveConf = (function (o) { return function () { pasCorta(); try { return o.apply(this, arguments); } finally { pasCorta(); } }; })(gSaveConf);

  /* ----- textos y números ----- */
  var NRM = new Map(), FMT = {}, FMP = {};
  norm = (function (o) { return function (s) {
    if (typeof s !== 'string' || s.length > 80) return o(s); var r = NRM.get(s); if (r === undefined) { if (NRM.size > 6000) NRM.clear(); r = o(s); NRM.set(s, r); } return r;
  }; })(norm);
  fmtN = function (n, d) { if (n == null || !isFinite(n)) return '–'; d = d || 0; return (FMT[d] || (FMT[d] = new Intl.NumberFormat('es-AR', { maximumFractionDigits: d, minimumFractionDigits: d }))).format(Number(n)); };
  pctTxt = function (x, d) { if (x == null || !isFinite(x)) return '–'; d = d == null ? 1 : d; return (FMP[d] || (FMP[d] = new Intl.NumberFormat('es-AR', { maximumFractionDigits: d }))).format(x * 100) + '%'; };
  todayStr = (function (o) { return function () { return unaVez('hoy', o); }; })(todayStr);
  isoDia = (function (o) { return function (n) { return unaVez('iso' + n, function () { return o(n); }); }; })(isoDia);

  /* ----- buscar por clave: un índice por lista. Las listas se reemplazan enteras cuando cambian, así el índice nunca queda viejo ----- */
  var GIX = new WeakMap();
  gGet = function (n, id) {
    var L = G[n], i, x; if (L.length < 12) { for (i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; }
    x = GIX.get(L); if (!x || x.n !== L.length) { x = { n: L.length, m: new Map() }; for (i = 0; i < L.length; i++) if (!x.m.has(L[i].id)) x.m.set(L[i].id, L[i]); GIX.set(L, x); }
    return x.m.get(id) || null;
  };
  /* ----- propiedades: repetidas, de quién son, su reserva, el m² de cada zona ----- */
  capDupMap = (function (o) { return function () { return unaVez('dup', o); }; })(capDupMap);
  zonaM2 = (function (o) { return function () { return unaVez('zm2', o); }; })(zonaM2);
  capAse = (function (o) { return function (p) { if (!p || typeof p !== 'object') return o.apply(this, arguments); var M = unaVez('ase', function () { return new Map(); }), v = M.get(p); if (v === undefined) { v = o(p); M.set(p, v); } return v; }; })(capAse);
  capDe = (function (o) { return function (aid, todas) {
    if (window.ASE_MODE) return o.apply(this, arguments); var L = G.captaciones, M = unaVez('de', function () { return new Map(); }), x = M.get(L);
    if (!x) { x = { t: new Map(), a: new Map() }; L.forEach(function (p) { var a = capAse(p); if (!x.t.has(a)) { x.t.set(a, []); x.a.set(a, []); } x.t.get(a).push(p); if (p.estado !== 'baja') x.a.get(a).push(p); }); M.set(L, x); }
    return ((todas ? x.t : x.a).get(aid) || []).slice();
  }; })(capDe);
  capRes = (function (o) { return function (p) {
    var M = unaVez('res', function () { var m = new Map(); G.reservas.forEach(function (r) { if (!r.tokko) return; var k = String(r.tokko.id), y = m.get(k); if (!y || String(r.fecha) > String(y.fecha)) m.set(k, r); }); return m; });
    return M.get(String(p.tid)) || null;
  }; })(capRes);
  /* ----- listas con nombres (inmobiliarias, localidades) ----- */
  listItems = (function (o) { return function (k) { return unaVez('li' + k, function () { return o(k); }).slice(); }; })(listItems);
  listFind = (function (o) { return function (k, n) {
    if (k === 'localidades') return o.apply(this, arguments);
    var M = unaVez('lf' + k, function () { var m = new Map(); listItems(k).forEach(function (x) { var z = norm(x.n); if (!m.has(z)) m.set(z, x); }); return m; }); return M.get(norm(n || '')) || null;
  }; })(listFind);
  /* ----- consultas de cada asesor ----- */
  consDeAse = (function (o) { return function (aid) {
    if (!aid) return o.apply(this, arguments); var R = consAll();
    var T = unaVez('cons', function () { return new Map(); }), M = T.get(R);
    if (!M) { M = new Map(); R.forEach(function (x) { var a = x.ase || consK(x); if (!M.has(a)) M.set(a, []); M.get(a).push(x); }); T.set(R, M); } return (M.get(aid) || []).slice();
  }; })(consDeAse);
  /* ----- la posición de cada uno en la oficina: se saca una vez para todos ----- */
  rankDe = function (aid) {
    var T = mientras('rank', function () {
      var y = new Date().getFullYear(), P = { y: y, m: 0 }, V = G.asesores.filter(function (a) { return a.activo !== false; }).map(function (a) { var e = embudoDe(a.id, P); return { id: a.id, fact: aseStats(a, y).real || 0, cap: e.cap, tas: e.tas, cie: e.cie }; }), R = { y: y, L: {} };
      ['fact', 'cap', 'tas', 'cie'].forEach(function (k) { var L = V.map(function (v) { return { id: v.id, v: v[k] }; }).sort(function (a, b) { return b.v - a.v; }), prom = L.reduce(function (s, x) { return s + x.v; }, 0) / (L.length || 1), m = {}; L.forEach(function (x, i) { m[x.id] = { pos: i + 1, n: L.length, v: x.v, prom: prom }; }); R.L[k] = { m: m, n: L.length, prom: prom }; });
      return R;
    });
    function de(k) { var x = T.L[k]; return x.m[aid] ? Object.assign({}, x.m[aid]) : { pos: 0, n: x.n, v: 0, prom: x.prom }; }
    return { y: T.y, t: todayStr(), fact: de('fact'), cap: de('cap'), tas: de('tas'), cie: de('cie') };
  };
