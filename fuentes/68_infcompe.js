  /* ===================== «Con quién compite», en el informe al propietario: lo que está publicado en la zona =====================
     Es el mismo buscador de las tasaciones (67_buscacomp.js), pero lo que se suma va a los comparables propios de la propiedad: infx.cp, en 35_informe.js.
     H trae lo del informe: d (los datos), x() lo elegido, pon(f) lo guarda, lee() lo vuelve a leer y puso() repinta lo que depende. */
  var ICO_MAX = 9;   /* las que entran en el PDF */
  function icoSuj(d) {
    var p = d.p, t = p.tipo || ''; return { dir: dirCorta(p.dir || '').replace(/ · /g, ' '), loc: p.loc || '', tipo: PROP_TIPOS.filter(function (x) { return norm(x) === norm(t); })[0] || (/monoamb|loft|duplex|dúplex/i.test(t) ? 'Departamento' : t), amb: +p.amb || null, m2c: +p.supCub || +p.sup || null, m2t: +p.supTot || null, lat: p.lat != null ? +p.lat : null, lng: p.lng != null ? +p.lng : null };
  }
  function icoArma(H) {
    var d = H.d, al = !d.v, id = 'inf-' + d.p.tid, caja = el('section', { class: 'tbu inq' }), visto = 0, h = { viva: function () { return caja.isConnected; }, pinta: pinta, suma: suma, saca: saca };
    function arma() { var E = infElige(d, H.x()); return { id: id, op: al ? 'alquiler' : 'venta', cfg: TBU.id === id && TBU.cfg || {}, s: icoSuj(d), comps: E.S.map(function (c) { return { key: c.k, url: c.url }; }), __h: h }; }
    function de(c) { var u = c.url ? avisoKey(c.url) : ''; return infElige(d, H.x()).L.filter(function (z) { return z.k === c.key || u && z.url && avisoKey(z.url) === u; })[0]; }
    function elegidas() { return infElige(d, H.x()).S; }
    /* la lista de arriba crece o se achica: lo que se tocó queda en su lugar */
    function quieto(c, fn) {
      function f() { return Array.prototype.filter.call(caja.querySelectorAll('.tbu-f'), function (n) { return n.getAttribute('data-k') === c.key; })[0]; } var n = f(), y = n && n.getBoundingClientRect().top, s; fn(); n = f(); if (!n || y == null) return;
      for (s = n.parentElement; s && !(/auto|scroll/.test(getComputedStyle(s).overflowY) && s.scrollHeight > s.clientHeight + 2); s = s.parentElement); if (s) s.scrollTop += n.getBoundingClientRect().top - y; var b = n.querySelector('button'); if (b) b.focus({ preventScroll: true });
    }
    function suma(c) {
      var S = elegidas(), y = de(c); if (S.filter(function (z) { return !z.v; }).length >= ICO_MAX) { toast('En el informe entran hasta nueve. Sacá una para sumar otra.', { kind: 'error' }); return; }
      quieto(c, function () { if (y) H.pon({ cs: S.map(function (z) { return z.k; }).filter(function (k) { return k !== y.k; }).concat([y.k]) }); else { infCompPon(d.aid, d.p, c); H.lee(); } H.puso(); pinta(); });
    }
    function saca(c) {
      var y = de(c), K = elegidas().map(function (z) { return z.k; }); if (!y) return; K = K.filter(function (k) { return k !== y.k; });
      quieto(c, function () { H.pon({ cs: K.length ? K : ['-'], cp: (H.x().cp || []).filter(function (z) { return (z.key || z.id) !== y.k; }) }); H.puso(); pinta(); });
    }
    /* las que ya estaban elegidas de otra vez: si cambiaron el precio, queda el nuevo, con el anterior */
    function precios() {
      if (visto === TBU.n || TBU.est !== 'ok') return; visto = TBU.n; var n = 0, cp = (H.x().cp || []).map(function (z) { var c = z.key && TBU.L.filter(function (y) { return y.key === z.key; })[0]; if (!c || !+c.precio || c.mon !== z.mon || +c.precio === +z.precio) return z; n++; return Object.assign({}, z, { pa: z.precio, precio: c.precio }); });
      if (n) { H.pon({ cp: cp }); H.puso(); }
    }
    function pinta() {
      var t = arma(); tbuDe(t); precios(); var s = t.s, cf = tasConf(t), est = TBU.est, ok = est === 'ok' || est === 'mas', falta = !TBU_T[norm(s.tipo || '')] ? 'el tipo de propiedad' : !s.loc && s.lat == null ? 'la localidad' : ''; tbuFoco();
      if (est === 'ok' && TBU.k !== tbuClave(t)) { est = TBU.est = ''; ok = false; TBU.L = []; TBU.r = {}; setTimeout(function () { if (h.viva()) tbuCorre(arma()); }, 0); }
      var bt = falta ? null : el('button', { type: 'button', class: 'btn sm-btn' + (ok ? '' : ' primary'), disabled: est === 'bus' || null, onclick: function () { tbuCorre(arma()); } }, est === 'bus' ? el('span', { class: 'spin' }) : icon('search', 16), est === 'bus' ? 'Buscando…' : ok ? 'Volver a buscar' : 'Buscar');
      var L = [el('div', { class: 'inq-h' }, el('div', {}, el('b', { text: al ? 'Lo que hoy se alquila en la zona' : 'Lo que hoy está publicado en la zona' }), el('span', { class: 'sm', text: falta ? 'Para buscar falta cargar ' + falta + ' de la propiedad en Tokko.' : tbuDice(t, cf, null) })), bt)];
      if (!falta) L.push(tbuAjuste(t, cf, null, s));
      if (est === 'bus') L.push(el('p', { class: 'sm', role: 'status', text: 'En la Red Tokko, la Red Coldwell y Zonaprop. Tarda unos segundos.' })); else if (est === 'falta') L.push(el('p', { class: 'sm warn', text: tbuSinZona(t) + ' Elegí la zona arriba y tocá «Buscar».' })); else if (est === 'mal') L.push(el('p', { class: 'sm warn', text: tbuMal() + ' Mientras tanto podés sumar una a mano.' })); else if (ok) L = L.concat(tbuLista(t, cf, null));
      caja.replaceChildren.apply(caja, L.filter(Boolean));
    }
    /* al abrir la parte, si hay menos de cuatro elegidas, busca sola */
    function abre() { var t = arma(); tbuDe(t); pinta(); if (!TBU.est && navigator.onLine !== false && !(window.__FB_MOCK && !window.__busTest && !window.PRUEBA) && TBU_T[norm(t.s.tipo || '')] && (t.s.loc || t.s.lat != null) && elegidas().filter(function (z) { return !z.v; }).length < 4) tbuCorre(t, 0, 1); }
    pinta(); return { caja: caja, pinta: pinta, abre: abre };
  }
