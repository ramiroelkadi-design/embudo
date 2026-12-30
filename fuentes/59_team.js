
  /* ===================== Los teams: lo que cobra el team y lo que le queda a cada uno =====================
     asesores/{id}: split = lo que cobra el team de cada comisión (como siempre: de ahí sale lo de la oficina)
                    lid   = true, team leader; false, junior
                    queda = lo que le queda a él de la comisión, si es junior. La diferencia con el split es de los team leaders
                    splits[] puede traer su propio «queda», para un cambio desde una fecha
     cierres/{id}.asesores[].queda = lo mismo, fijo desde que se carga el cierre. En los de antes sale del perfil, con la fecha de la reserva
     La parte de los team leaders se muestra junta: todavía no está definido cómo se reparte. No suma como facturación de nadie. */
  function quedaPct(a, fecha) {   /* solo lo cargado para un junior; null si no hay */
    if (!a || a.lid) return null; var d = String(fecha || todayStr()).slice(0, 10), v = a.queda != null && a.queda !== '' ? +a.queda : null;
    (a.splits || []).slice().sort(function (x, y) { return String(x.desde) < String(y.desde) ? -1 : 1; }).forEach(function (x) { if (x.desde && String(x.desde) <= d && x.queda != null && x.queda !== '') v = +x.queda; });
    return v;
  }
  function quedaAt(a, fecha) { var s = splitAt(a, fecha), q = a && a.team ? quedaPct(a, fecha) : null; return q == null || s == null ? s : Math.min(s, q); }
  function quedaEn(c, x) {
    var s = +x.split || 0, q = x.queda != null && x.queda !== '' ? +x.queda : quedaPct(gGet('asesores', x.id), c.fechaReserva || (c.reservaId && (gGet('reservas', c.reservaId) || {}).fecha) || c.fecha);
    return q == null ? s : Math.min(s, q);
  }
  function quedaF(c, x) { var s = +x.split || 0; return s ? quedaEn(c, x) / s : 1; }   /* qué parte de lo que cobra el team es suya */
  function conQueda(a, fecha, x) { var s = +x.split || 0, q = quedaAt(a, fecha); if (q != null && q < s) x.queda = q; return x; }
  function quedaTx(a) {
    var s = splitAt(a), q = quedaAt(a), n = nextSplit(a), t = s == null ? '' : q < s ? 'Le queda ' + pctTxt(q, 1) + ' (el team cobra ' + pctTxt(s, 1) + ')' : 'Split ' + pctTxt(s, 1);
    return t && n ? t + ', y ' + pctTxt(quedaAt(a, n.desde), 1) + ' desde ' + dmy(n.desde) : t;
  }

  /* cada cuenta sigue con lo que cobra el team para saber qué queda para la oficina, y acá se separa lo del junior */
  rCom = (function (o) { return function (r) {
    var k = o.apply(this, arguments); if (!k || !k.parts) return k;
    k.parts.forEach(function (p) {
      var q = quedaAt(gGet('asesores', p.id), r.fecha || r.fechaFirma || todayStr()), f; p.queda = q == null || q > p.split ? p.split : q; f = p.split ? p.queda / p.split : 1;
      p.mio = (p.neto || 0) * f; p.lid = (p.neto || 0) - p.mio; p.miAbao = (p.abao || 0) * f; p.miLiq = p.mio - p.miAbao; p.lidLiq = p.lid - ((p.abao || 0) - p.miAbao);
    });
    return k;
  }; })(rCom);
  calcCierre = (function (o) { return function (c) {
    var k = o.apply(this, arguments); if (!k || !k.agBy) return k; k.lid = 0;
    cParts(c).forEach(function (x) {
      var g = k.agBy[x.id], f = quedaF(c, x); if (!g || f >= 1) return; var n = g.liq != null ? g.liq : g.bruto;
      g.lid = g.bruto * (1 - f); g.lidLiq = n * (1 - f); g.bruto *= f; g.liq = n * f; if (g.abao) g.abao *= f; if (g.av) g.av *= f; k.lid += g.lidLiq;
    });
    return k;
  }; })(calcCierre);
  cierreLiqDe = (function (o) { return function (c, aid) {
    var k = o.apply(this, arguments), x = cParts(c).filter(function (y) { return y.id === aid; })[0], f = k && x ? quedaF(c, x) : 1; if (f >= 1) return k;
    var t = k.com - (k.abao || 0) - (k.av || 0) / f;   /* k.av ya vino con su parte, de calcCierre */
    k.sp = quedaEn(c, x); k.com *= f; k.abao = (k.abao || 0) * f; k.neto = t * f; k.lid = t - k.neto; return k;
  }; })(cierreLiqDe);
  /* a su portal le llega solo lo suyo: su porcentaje y nada de lo de los team leaders */
  buildPortal = (function (o) { return function (a) {
    var P = o.apply(this, arguments);
    if (P.a && a.lid && a.team) P.a.lid = true;
    if (P.a && a.team && !a.lid && ((a.queda != null && a.queda !== '') || (a.splits || []).some(function (x) { return x.queda != null; }))) {
      P.a.split = quedaAt(a, '1900-01-01'); if (a.splits) P.a.splits = a.splits.filter(function (x) { return x.desde; }).map(function (x) { return { desde: x.desde, split: quedaAt(a, x.desde) }; });
    }
    return P;
  }; })(buildPortal);

  /* ----- el team ----- */
  function teamDe(t) { return aseActive().filter(function (a) { return a.team === t; }); }
  function teamSin(t) { return teamDe(t).filter(function (a) { return !a.lid && quedaPct(a) == null; }); }   /* a quiénes les falta decir si son team leaders o cuánto les queda */
  function teamsL() { var T = {}; aseActive().forEach(function (a) { if (a.team) T[a.team] = (T[a.team] || 0) + 1; }); return Object.keys(T).filter(function (t) { return T[t] > 1; }).sort(); }
  /* lo que dejaron las operaciones de los juniors a los team leaders: cobrado en el año y en camino, venta y alquiler por separado */
  function teamLid(t, y) {
    var R = { v: 0, al: 0, cv: 0, cal: 0, L: [] };
    cReal().forEach(function (c) {
      if (yearOf(c.fecha) !== y) return; var al = ngAl(c.operacion);
      cParts(c).forEach(function (x) {
        var a = gGet('asesores', x.id), q = quedaEn(c, x), d = (+x.split || 0) - q; if (!a || a.team !== t || d <= 0.00001) return;
        var b = cBruto(c) * (x.parte != null ? +x.parte : 1 / cParts(c).length); R[al ? 'al' : 'v'] += b * d; R.L.push({ c: c, a: a, al: al, q: b * q, d: b * d });
      });
    });
    G.reservas.forEach(function (r) { if (r.estado !== 'aceptada') return; var al = ngAl(r.operacion), k = rCom(r); if (k.total == null) return; k.parts.forEach(function (p) { var a = gGet('asesores', p.id); if (a && a.team === t && p.lid > 0) R[al ? 'cal' : 'cv'] += p.lid; }); });
    R.L.sort(function (p, q) { return String(p.c.fecha) < String(q.c.fecha) ? 1 : -1; }); return R;
  }
  function teamTx(v, al) { return [v ? 'ventas ' + usd(v) : '', al ? 'alquileres ' + usd(al) : ''].filter(Boolean).join(' · '); }
  function teamCaja(t, y) {
    var R = teamLid(t, y), hay = R.v || R.al, cam = teamTx(R.cv, R.cal);
    return el('section', { class: 'g-sec g-card team-c' }, el('div', { class: 'g-card-h' }, el('h3', { class: 'g-sec-h', text: 'Para los team leaders, de los juniors' }), el('button', { type: 'button', class: 'btn sm-btn', text: 'Porcentajes del team', onclick: function () { teamForm(t); } })),
      el('p', {}, el('b', { text: 'Cobrado en ' + y + ': ' }), hay ? teamTx(R.v, R.al) : 'nada todavía', cam ? '. En camino: ' + cam : '', '.'),
      el('p', { class: 'sm', text: 'Falta definir cómo se reparte entre ellos. No suma a lo que facturó cada uno ni al ranking.' }),
      R.L.length ? el('details', {}, el('summary', { text: 'Ver operación por operación' }), el('div', { class: 'mx-wrap' }, el('table', { class: 'g-rank' },
        el('thead', {}, el('tr', {}, ['Junior', 'Firma', 'Propiedad', 'Tipo', 'Le queda', 'Team leaders'].map(function (h) { return el('th', { scope: 'col', text: h }); }))),
        el('tbody', {}, R.L.map(function (x) { return el('tr', {}, el('th', { scope: 'row', text: aseFull(x.a) }), el('td', { text: dmy(x.c.fecha) }), el('td', {}, el('button', { type: 'button', class: 'g-link-btn', text: x.c.direccion || 'Sin dirección', onclick: function () { openCie(x.c.id); } })), el('td', { text: x.al ? 'Alquiler' : 'Venta' }), el('td', { text: usd(x.q) }), el('td', { text: usd(x.d) })); }))))) : null);
  }
  /* quién es team leader y cuánto le queda a cada junior, todo junto */
  async function teamForm(t) {
    var L = teamDe(t), S = {}, tot = L.reduce(function (m, a) { return Math.max(m, splitAt(a) || 0); }, 0);
    function n(v) { v = parseFloat(String(v).replace(',', '.')); return isFinite(v) && v > 0 && v <= 100 ? Math.round(v * 100) / 10000 : null; }
    function pt(v) { return v == null ? '' : String(Math.round(v * 10000) / 100).replace('.', ','); }
    var it = el('input', { type: 'text', inputmode: 'decimal', value: pt(tot || null) }), msg = el('p', { class: 'sm', 'aria-live': 'polite' });
    var filas = L.map(function (a) {
      var x = S[a.id] = { r: a.lid ? 'l' : quedaPct(a) != null ? 'j' : '' }, i = el('input', { type: 'text', inputmode: 'decimal', value: pt(quedaPct(a)), 'aria-label': 'Cuánto le queda a ' + aseFull(a), placeholder: 'Ej.: 45' }), f = fld('Le queda %', i), s = el('select', { 'aria-label': 'Qué es ' + aseFull(a) }, [['', 'Elegí'], ['l', 'Team leader'], ['j', 'Junior']].map(function (o) { return el('option', { value: o[0], text: o[1] }); }));
      x.i = i; s.value = x.r; f.hidden = x.r !== 'j'; s.addEventListener('change', function () { x.r = s.value; f.hidden = x.r !== 'j'; if (x.r === 'j') i.focus(); });
      return el('div', { class: 'team-f' }, el('span', { class: 'g-who' }, aseAv(a.id), el('b', { text: aseFull(a) })), fld('En el team', s), f);
    });
    var ok = await showModal('Porcentajes de ' + t, el('div', { class: 'field' }, fld('Lo que cobra el team de cada comisión %', it, 'Es igual para todas sus operaciones. El resto queda para la oficina.'), filas, el('p', { class: 'sm', text: 'A un team leader le queda todo lo del team en sus operaciones. A un junior, su porcentaje, y la diferencia es de los team leaders. Vale también para lo ya cerrado, que no se modifica.' }), msg), [
      el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }),
      el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () {
        var T = n(it.value), mal = !T ? 'Falta lo que cobra el team.' : ''; L.forEach(function (a) { var x = S[a.id], q = x.r === 'j' ? n(x.i.value) : null; if (!mal && x.r === 'j' && (!q || q > T)) mal = 'Revisá lo de ' + aseFull(a) + ': tiene que ser un número de hasta ' + pctTxt(T, 1) + '.'; });
        if (mal) { msg.textContent = mal; msg.className = 'late-t'; return; } closeModal({ T: T });
      } })]);
    if (!ok) return; var c = 0;
    L.forEach(function (a) {
      var x = S[a.id], f = {}, s = splitAt(a), q = x.r === 'j' ? n(x.i.value) : null, w = (a.splits || []).filter(function (y) { return y.desde && y.desde <= todayStr(); });
      if (x.r && !!a.lid !== (x.r === 'l')) f.lid = x.r === 'l'; else if (x.r === 'j' && a.lid !== false) f.lid = false;
      /* si ya tuvo un cambio programado, el valor vigente es el de ese renglón */
      if (w.length && ((s == null || Math.abs(s - ok.T) > 1e-6) || (x.r === 'j' && quedaPct(a) !== q))) { var u = w.sort(function (p, z) { return p.desde < z.desde ? 1 : -1; })[0]; f.splits = a.splits.map(function (y) { var z = Object.assign({}, y); if (y.desde === u.desde) { z.split = ok.T; if (x.r === 'j') z.queda = q; } return z; }); if (x.r === 'j' && a.queda == null) f.queda = q; }
      else { if (s == null || Math.abs(s - ok.T) > 1e-6) f.split = ok.T; if (x.r === 'j' && quedaPct(a) !== q) f.queda = q; }
      if (Object.keys(f).length) { var h = histFields(a, f); if (h) f.historial = gLog(a, h); gUpd('asesores', a.id, f); c++; }
    });
    if (gOpen) gFill(); gRenderView(); toast(c ? 'Listo: quedaron guardados los porcentajes del team.' : 'No había nada para cambiar.');
  }
  renderAse = (function (o) { return function (box) {
    var r = o.apply(this, arguments); if (window.ASE_MODE || !canGestion() || !gReady.asesores) return r;
    try {
      var hd = box.querySelector(':scope > .g-head'), y = +gF.aseY || new Date().getFullYear(), t = String(gF.aseF || '').indexOf('team:') === 0 && ['seg', 'met'].indexOf(gF.aseMode) < 0 ? gF.aseF.slice(5) : '';
      teamsL().forEach(function (x) { var S = teamSin(x); if (hd && S.length) hd.after(el('div', { class: 'banner-lite team-b' }, el('span', { text: x + ': falta decir quién es team leader y cuánto le queda a cada junior.' }), el('button', { type: 'button', class: 'btn sm-btn primary', text: 'Completarlo', onclick: function () { teamForm(x); } }))); });
      if (t && teamDe(t).length) { var tl = hijo(box, '.onb-tools'), k = tl && tl.nextElementSibling; (k && k.classList.contains('kpis') ? k : tl).after(teamCaja(t, y)); }
    } catch (e) { console.error('Team', e); }
    return r;
  }; })(renderAse);
  ofiItems = (function (o) { return function () {
    var L = o.apply(this, arguments); if (window.ASE_MODE) return L;
    try { if (canGestion() && gReady.asesores) teamsL().forEach(function (t) { var S = teamSin(t); if (S.length) L.unshift({ q: 'metas', n: 1, t: t + ': falta cuánto le queda a cada uno', s: S.map(function (a) { return aseName(a.id); }).join(', '), btn: 'Completarlo', fn: function () { teamForm(t); } }); }); } catch (e) { console.error(e); }
    return L;
  }; })(ofiItems);
