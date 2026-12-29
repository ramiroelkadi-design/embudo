  /* ===================== Visitas: desde la consulta, la ficha de la persona o la captación =====================
     Una sola ventana para las dos cosas: «Va a ir» la agenda y «Ya la visitó» la deja anotada con lo que le pareció. Queda en la captación, en el
     informe al propietario, en la ficha de quien busca y en Mi negocio.
     Al asesor le llega al calendario. Si el cliente tiene mail y el asesor lo deja marcado, la tarea automática (Avisos.gs) le manda la invitación a
     nombre del asesor, y las respuestas le llegan al asesor. Desde la oficina no se lo invita ni se le escribe: el cliente es del asesor.
     actividad/{id} { tipo: 'visita', op: 'venta' | 'alquiler', ase, fecha, hora, prop, dir, tid, quien, tel, mail, inv: 1, res, nota, cons, consDoc, opo, conf, url, foto, yo, yoT }
       dir  con la localidad, para el mapa · yo, yoT  cómo firma el asesor y su celular · invT  cuándo salió la invitación (lo anota la tarea) */
  ACT_T.visita.res.fue = 'Todavía no dijo qué le pareció';
  var VIS_R = [['int', 'Le gustó', 'ok'], ['caro', 'Le pareció cara', 'today'], ['no', 'No es lo que busca', 'muted'], ['oferta', 'Va a ofertar', 'ok']];
  function visMailOk(m) { return /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[a-z]{2,}$/i.test(String(m || '').trim()); }
  /* para el mapa: calle y altura, sin piso ni departamento, con la localidad */
  function visDir(d, loc) { d = dirLimpia(d).split(/\s+Piso\s|\s·\s|\s+Departamento\s/i)[0].trim(); loc = String(loc || '').trim(); return d + (loc && norm(d).indexOf(norm(loc)) < 0 ? ', ' + loc : ''); }
  /* venta o alquiler: queda anotado en la visita. En las de antes sale de la propiedad o de lo que busca la persona; si no se sabe, vacío (y cuenta como venta) */
  function visOpP(p) { var o = (p && p.ops) || [], v = o.some(function (x) { return /venta/i.test(x.op); }), a = o.some(function (x) { return /alq|temp/i.test(x.op); }); return v && !a ? 'venta' : a && !v ? 'alquiler' : ''; }
  function visOpT(aid, tel) {
    var k = relTelK(tel), B = unaVez('visOpT', function () { var B = {}; G.actividad.forEach(function (b) { if (b.tipo !== 'busqueda') return; var t = relTelK(b.tel); if (!t) return; t = b.ase + '|' + t; var o = b.op === 'alquiler' ? 'alquiler' : 'venta'; B[t] = B[t] && B[t] !== o ? '?' : o; }); return B; });
    return (k && (B[aid + '|' + k] || '').replace('?', '')) || '';
  }
  function visOp(v) { return v.op || visOpP(v.tid ? capPorTid(v.tid) : null) || visOpT(v.ase, v.tel); }
  function visQuien(v) { var n = String(v.quien || '').trim(); return n || telLee(v.tel) || 'Sin nombre'; }
  function visOrd(a, b) { var x = a.fecha + (a.hora || '12:00'), y = b.fecha + (b.hora || '12:00'); return x < y ? 1 : x > y ? -1 : 0; }

  /* ----- las visitas que salieron de una consulta: por la consulta, o por el teléfono y la propiedad ----- */
  function visIx() {
    return unaVez('visIx', function () {
      var C = {}, T = {}; G.actividad.forEach(function (v) { if (v.tipo !== 'visita') return; var c = v.cons && v.ase + '|' + v.cons, k = relTelK(v.tel); if (c) (C[c] = C[c] || []).push(v); if (k) { k = v.ase + '|' + k + '|' + (+v.tid || norm(v.prop)); (T[k] = T[k] || []).push(v); } }); return { C: C, T: T };
    });
  }
  function visDeCons(x, aid) {
    var X = visIx(), k = relTelK(x.t), L = ((x.id && X.C[aid + '|' + x.id]) || []).slice(); if (k) (X.T[aid + '|' + k + '|' + (+x.tid || norm(dirCorta(x.d)))] || []).forEach(function (v) { if (L.indexOf(v) < 0) L.push(v); });
    return L.filter(function (v) { return v.res !== 'susp'; }).sort(visOrd);
  }
  /* cómo está, en una línea */
  function visEst(v) {
    if (visPend(v)) return visCuando(v) < new Date() ? ['warn', 'Falta contar cómo salió la visita'] : ['blue', 'Visita ' + relElDia(v.fecha) + ' a las ' + v.hora];
    if (v.res === 'susp') return ['muted', 'No se hizo la visita']; var r = v.res && v.res !== 'fue' ? ': ' + ACT_T.visita.res[v.res].toLowerCase() : ''; return [/^(int|oferta|ofertó)$/.test(v.res) ? 'ok' : 'muted', 'La visitó ' + relElDia(v.fecha) + r];
  }
  /* un toque: agendarla o anotarla; si ya hay una, cambiarla o contar cómo salió */
  function visDesde(x, aid) { var v = visDeCons(x, aid)[0]; if (v && visPend(v)) { if (visCuando(v) < new Date()) visRes(v); else visForm(aid, null, v); } else visForm(aid, x); }
  function visBoton(x, aid, cls) { var v = visDeCons(x, aid)[0], p = v && visPend(v), t = p && visCuando(v) < new Date() ? 'Contar visita' : 'Visita'; return el('button', { type: 'button', class: 'btn vis-bt ' + (cls || ''), 'aria-label': (p ? 'Visita de ' : 'Agendar o anotar una visita de ') + consNombre(x), onclick: function () { visDesde(x, aid); } }, icon('calendar', 16), t); }

  /* ----- el calendario para elegir un día: un mes a la vista, de lunes a domingo, y las flechas para los demás -----
     o { v: el día elegido, min, max, pon: function (día), marca: { día: cuántas } }. En el mes de hoy no muestra las semanas que no se pueden elegir, y
     completa con las del mes de al lado: así a fin de mes la semana que viene también está a la vista. */
  function calMes(o) {
    var hoy = todayStr(), CAL_MIN = 4, box = el('div', { class: 'cm' }), pag = null;
    function mes(f) { return f.slice(0, 7); } function suma(m, n) { var x = +m.slice(0, 4) * 12 + +m.slice(5, 7) - 1 + n; return Math.floor(x / 12) + '-' + pad(x % 12 + 1); }
    function lunes(f) { return addDaysStr(f, -((parseDay(f).getDay() + 6) % 7)); } function nom(m) { return MESES[+m.slice(5, 7) - 1]; }
    function vale(f) { return (!o.min || f >= o.min) && (!o.max || f <= o.max); }
    function semanas(m) {
      var L = [], u = addDaysStr(suma(m, 1) + '-01', -1), s; for (s = lunes(m + '-01'); s <= u; s = addDaysStr(s, 7)) L.push(s); if (m !== mes(hoy)) return L;
      if (o.min) { L = L.filter(function (x) { return addDaysStr(x, 6) >= o.min; }); while (L.length < CAL_MIN) L.push(addDaysStr(L[L.length - 1], 7)); }
      else if (o.max) { L = L.filter(function (x) { return x <= o.max; }); while (L.length < CAL_MIN) L.unshift(addDaysStr(L[0], -7)); }
      return L;
    }
    function ve(m, f) { var L = semanas(m); return f >= L[0] && f <= addDaysStr(L[L.length - 1], 6); }
    function elige(f, foco) { if (!vale(f)) return; o.v = f; if (!ve(pag, f)) pag = ve(mes(hoy), f) ? mes(hoy) : mes(f); pinta(); o.pon(f); if (foco) { var b = box.querySelector('.cm-d.on'); if (b) b.focus({ preventScroll: true }); } }
    function pinta() {
      var L = semanas(pag), a = L[0], z = addDaysStr(L[L.length - 1], 6), m2 = pag === mes(hoy) ? (o.min && L.length > 1 && mes(L[L.length - 1]) > pag ? suma(pag, 1) : o.max && mes(addDaysStr(a, 6)) < pag ? suma(pag, -1) : '') : '';
      var t = m2 ? [pag, m2].sort() : [pag], tx = cap(nom(t[0])) + (t[1] ? ' y ' + nom(t[1]) : ' ' + pag.slice(0, 4));
      function fle(n, l) { var m = suma(pag, n), si = n < 0 ? !o.min || m >= mes(o.min) : !o.max || m <= mes(o.max); return el('button', { type: 'button', class: 'cm-f ' + (n < 0 ? 'a' : 's'), 'aria-label': l, disabled: !si, onclick: function () { pag = m; pinta(); var b = box.querySelector(n < 0 ? '.cm-f.a' : '.cm-f.s'); if (b && b.disabled) b = box.querySelector('.cm-f:not(:disabled)'); if (b) b.focus({ preventScroll: true }); } }, icon('chev', 20)); }
      var D = []; L.forEach(function (s) { for (var i = 0; i < 7; i++) D.push(addDaysStr(s, i)); });
      var tab = o.v >= a && o.v <= z ? o.v : D.filter(vale)[0];
      box.replaceChildren(el('div', { class: 'cm-h' }, fle(-1, 'Mes anterior'), el('b', { 'aria-live': 'polite', text: tx }), fle(1, 'Mes siguiente')),
        el('div', { class: 'cm-g', role: 'group', 'aria-label': tx }, ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(function (d) { return el('span', { class: 'cm-s', 'aria-hidden': 'true', text: d }); }), D.map(function (f) {
          var on = f === o.v, n = (o.marca || {})[f] || 0, uno = f.slice(8) === '01', fu = mes(f) !== pag && mes(f) !== m2;
          return el('button', { type: 'button', class: 'cm-d' + (on ? ' on' : '') + (f === hoy ? ' hoy' : '') + (fu ? ' fu' : '') + (n ? ' n' : ''), disabled: !vale(f), tabindex: f === tab ? '0' : '-1', 'aria-pressed': String(on), 'data-f': f,
            'aria-label': (f === hoy ? 'Hoy, ' : '') + calLargo(f) + (n ? ', ' + (n === 1 ? 'una visita' : n + ' visitas') : ''), onclick: function () { elige(f, true); } }, String(+f.slice(8)), uno ? el('small', { text: MES3[+f.slice(5, 7) - 1].toLowerCase() }) : null);
        })));
    }
    box.addEventListener('keydown', function (ev) { var n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[ev.key], f = n && ev.target.getAttribute('data-f'); if (!f) return; ev.preventDefault(); elige(addDaysStr(f, n), true); });
    function lleva(f) { o.v = f; pag = ve(mes(hoy), f) ? mes(hoy) : mes(f); pinta(); }
    lleva(o.v); return { n: box, lleva: lleva };
  }
  function calLargo(f) { var d = parseDay(f); return DIA_L[d.getDay()].toLowerCase() + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()] + (f.slice(0, 4) !== todayStr().slice(0, 4) ? ' de ' + f.slice(0, 4) : ''); }

  /* ----- la ventana ----- */
  function visForm(aid, x, prev, modo) {
    prev = prev || {}; var M = window.ASE_MODE, hoy = todayStr(), L = capsDe(aid), ed = !!prev.id, dada = !!prev.res && prev.res !== 'pend';
    var S = { m: modo || (ed && (dada || !prev.hora) ? 'fue' : 'va'), res: dada ? prev.res : '', x: x || null, otro: false }, acc = null;
    var F = { va: !dada && prev.fecha >= hoy ? prev.fecha : new Date().getHours() >= 18 ? addDaysStr(hoy, 1) : hoy, fue: prev.fecha && prev.fecha <= hoy ? prev.fecha : hoy };
    function campo(t, v, ph, o) { return el('input', Object.assign({ type: t, value: v || '', placeholder: ph || '', autocomplete: 'off' }, o || {})); }
    /* la propiedad y la persona: si ya se saben, van en una línea y no se preguntan */
    var tid0 = String(prev.tid || (x && x.tid) || ''), d0 = prev.prop || (x && x.d ? dirCorta(x.d) : ''), mia = L.some(function (p) { return String(p.tid) === tid0; });
    var ps = el('select', { 'aria-label': 'Propiedad' }, [el('option', { value: '', text: 'Elegí la propiedad' })].concat(L.map(function (p) { return el('option', { value: String(p.tid), text: dirCorta(p.dir || p.titulo || '') }); }), [el('option', { value: 'otra', text: 'Otra dirección…' })])), po = campo('text', d0, 'Calle, altura y barrio'), pof = fld('Dirección', po);
    ps.value = mia ? tid0 : d0 || !L.length ? 'otra' : L.length === 1 ? String(L[0].tid) : '';
    var q = campo('text', prev.quien || (x && consNombre(x) !== 'Sin nombre' ? consNombre(x) : ''), 'Nombre'), t = campo('tel', prev.tel || (x && x.t), 'Celular'), m = campo('email', prev.mail || (x && x.m), 'nombre@mail.com', { inputmode: 'email', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Mail del cliente' });
    function prop() { var p = L.filter(function (y) { return String(y.tid) === ps.value; })[0]; if (p) return { p: p, tid: +p.tid, d: dirCorta(p.dir || p.titulo || ''), dir: visDir(p.dir || p.titulo || '', p.loc) }; var d = ps.value === 'otra' ? po.value.trim() : '', c = d && d === d0 && tid0 && capPorTid(tid0); return d ? { p: c || null, tid: d === d0 && +tid0 ? +tid0 : null, d: d, dir: c ? visDir(c.dir || d, c.loc) : prev.dir && d === d0 ? prev.dir : visDir(d, '') } : null; }
    var sabe = !!(d0 || mia) && !!(q.value || t.value), res = el('div', { class: 'vis-q' }), sug = el('div', { class: 'vis-sug' }), datos = el('div', { class: 'vis-d' }, fld('Propiedad', ps), pof, el('div', { class: 'grid' }, fld('¿Quién la visita?', q), fld('Teléfono', t)), sug), msg = el('p', { class: 'hint err', role: 'alert', hidden: true });
    function resumen() { var p = prop() || {}, c = p.p || {}; res.replaceChildren(el('span', { class: 'mini-f' }, c.foto ? el('img', { src: c.foto, alt: '', referrerpolicy: 'no-referrer' }) : icon('home', 18)), el('span', {}, el('b', { text: p.d || '' }), el('span', { class: 'sm' }, q.value.trim() ? el('span', { text: q.value.trim() }) : null, t.value.trim() ? el('span', { text: telLee(t.value) }) : null)), el('button', { type: 'button', class: 'btn ghost icon', title: 'Cambiar', 'aria-label': 'Cambiar la propiedad o la persona', onclick: function () { S.otro = true; ver(); } }, icon('edit', 17))); }
    /* quiénes preguntaron por esa propiedad: un toque y queda la persona con su teléfono y su mail */
    function sugiere() {
      var K = {}, C = q.value.trim() || t.value.trim() || !+ps.value ? [] : consDeProp(+ps.value).filter(function (c) { var k = relTelK(c.t) || c.m; var nn = norm(consNombre(c)); if (!k || K[k] || K[nn] || (c.ase && c.ase !== aid) || nn === 'sin nombre') return false; K[k] = K[nn] = 1; return true; }).slice(0, 6); sug.hidden = !C.length;
      sug.replaceChildren(el('span', { class: 'sm', text: 'Preguntaron por esta:' }), el('div', { class: 'onb-chips' }, C.map(function (c) { return el('button', { type: 'button', class: 'chip', text: consNombre(c), onclick: function () { S.x = c; q.value = consNombre(c); t.value = c.t || ''; m.value = c.m || ''; inv.checked = !!M && visMailOk(m.value); ver(); } }); })));
    }
    /* cuándo */
    var dias = el('div', { class: 'vis-di', role: 'group', 'aria-label': 'Día' }), cald = el('div'), dsel = el('div', { class: 'vis-ds', 'aria-live': 'polite' }), CM = {}, OT = {}, HS = []; for (var h = 8; h <= 20; h++) { HS.push(pad(h) + ':00'); if (h < 20) HS.push(pad(h) + ':30'); }
    if (prev.hora && HS.indexOf(prev.hora) < 0) HS = HS.concat([prev.hora]).sort(); var hr = el('select', { 'data-nosearch': '1', 'aria-label': 'Hora' }, HS.map(function (y) { return el('option', { value: y, text: y }); })); hr.value = prev.hora || (HS.filter(function (y) { return +y.slice(0, 2) > new Date().getHours() + 1; })[0] || '11:00');
    /* las otras visitas que ya tiene agendadas: se marcan en el calendario y se nombran al elegir ese día */
    G.actividad.forEach(function (v) { if (v.ase === aid && v.id !== prev.id && v.fecha >= hoy && visPend(v)) (OT[v.fecha] = OT[v.fecha] || []).push(v); });
    function cuando() {
      var a = S.m, va = a === 'va', d = F[a], O = va ? (OT[d] || []).slice().sort(visOrd).reverse() : [], c;
      if (!CM[a]) { c = {}; if (va) Object.keys(OT).forEach(function (k) { c[k] = OT[k].length; }); CM[a] = calMes({ v: d, min: va ? hoy : '', max: va ? '' : hoy, marca: c, pon: function (x) { F[a] = x; msg.hidden = true; cuando(); } }); }
      if (cald.firstChild !== CM[a].n) cald.replaceChildren(CM[a].n);
      dias.replaceChildren.apply(dias, [0, 1].map(function (i) { var x = addDaysStr(hoy, va ? i : -i), on = d === x; return el('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), text: i === 0 ? 'Hoy' : va ? 'Mañana' : 'Ayer', onclick: function () { F[a] = x; msg.hidden = true; CM[a].lleva(x); cuando(); } }); }));
      dsel.replaceChildren(el('b', { text: cap(calLargo(d)) }), O.length ? el('span', { class: 'sm', text: (M ? 'Ya tenés ' : 'Ya tiene ') + (O.length === 1 ? 'una visita' : O.length + ' visitas') + ' ese día: ' + O.slice(0, 3).map(function (v) { return v.hora + (v.prop ? ' en ' + dirCorta(v.prop) : ''); }).join(' · ') + (O.length > 3 ? ' y ' + (O.length - 3) + ' más' : '') + '.' }) : '');
    }
    /* la invitación al cliente: solo la manda el asesor, y se ve antes de guardar */
    var inv = el('input', { type: 'checkbox' }); inv.checked = !!M && visMailOk(m.value) && (!ed || !!prev.inv); var mf = el('div', { class: 'vis-ma' }, m, el('span', { class: 'sm', text: 'Le llega a tu nombre, con la dirección, el día y la hora. Si responde, te responde a vos.' }));
    var iv = el('span'), cal = el('div', { class: 'vis-cal' }, el('p', {}, icon('calendar', 18), el('span', { text: M ? 'Te llega a tu calendario.' : 'Le llega al calendario de ' + aseName(aid) + '.' })), M ? el('label', { class: 'vis-inv' }, inv, iv) : null, M ? mf : null);
    function invita() { var n = pri(q.value); iv.textContent = 'Invitar también ' + (n ? 'a ' + n : 'al cliente') + ' por mail'; mf.hidden = !inv.checked; }
    inv.addEventListener('change', function () { invita(); if (inv.checked && !m.value) m.focus(); }); q.addEventListener('input', invita);
    /* cómo le fue */
    var ops = el('div', { class: 'vis-r', role: 'group', 'aria-label': 'Qué le pareció' }), nota = campo('text', prev.nota, 'Un comentario, si querés', { 'aria-label': 'Comentario' });
    function opina() { ops.replaceChildren.apply(ops, VIS_R.concat([['fue', 'Todavía no me dijo', 'muted']]).map(function (r) { var on = S.res === r[0] || (r[0] === 'oferta' && S.res === 'ofertó'); return el('button', { type: 'button', class: 'vis-b ' + r[2] + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: function () { S.res = r[0]; opina(); msg.hidden = true; } }, on ? icon('check', 16) : null, r[1]); })); }
    var modos = el('div', { class: 'vis-m', role: 'radiogroup', 'aria-label': 'Qué querés anotar' }), va = el('div', { class: 'vis-p' }, preg('¿A qué hora?', hr), cal), fue = el('div', { class: 'vis-p' }, preg('¿Qué le pareció?', ops), nota), dq = el('span'), quien = el('div', {}, res, datos);
    /* si la propiedad está en venta y en alquiler, o no es una de las suyas, se pregunta: las estadísticas van por separado */
    var opq = el('div'); function opDe() { var p = prop() || {}; return S.op || prev.op || visOpP(p.p) || visOpT(aid, t.value) || (S.x && S.x.op ? (/alq|temp/i.test(S.x.op) ? 'alquiler' : 'venta') : ''); }
    function pideOp() { var p = prop(), si = !!p && !(prev.op || visOpP(p.p) || visOpT(aid, t.value) || (S.x && S.x.op)); opq.hidden = !si; if (si) opq.replaceChildren(preg('¿Es por una venta o por un alquiler?', relChips([['venta', 'Venta'], ['alquiler', 'Alquiler']], function () { return S.op || 'venta'; }, function (k) { S.op = k; }))); }
    function ver() {
      var a = S.m === 'va'; modos.replaceChildren.apply(modos, [['va', 'Va a ir', 'calendar'], ['fue', 'Ya la visitó', 'check']].map(function (o) { return el('button', { type: 'button', role: 'radio', 'aria-checked': String(S.m === o[0]), class: S.m === o[0] ? 'on' : '', onclick: function () { S.m = o[0]; msg.hidden = true; ver(); } }, icon(o[2], 17), o[1]); }));
      res.hidden = !sabe || S.otro; datos.hidden = sabe && !S.otro; if (!res.hidden) resumen(); pof.hidden = ps.value !== 'otra'; va.hidden = !a; fue.hidden = a; dq.textContent = a ? '¿Qué día?' : '¿Cuándo fue?'; cuando(); invita(); opina(); pideOp(); if (!datos.hidden) sugiere(); if (acc) acciones();
    }
    ps.addEventListener('change', function () { pof.hidden = ps.value !== 'otra'; sugiere(); pideOp(); }); po.addEventListener('change', pideOp); q.addEventListener('input', sugiere); t.addEventListener('input', function () { sugiere(); acciones(); });
    function mal(tx, n) { msg.textContent = tx; msg.hidden = false; if (n) try { n.focus(); } catch (e) {} return null; }
    function guarda() {
      if (!diaPuede()) return null; /* la vista previa muestra la ventana, pero no guarda */
      var p = prop(), a = S.m === 'va', x1 = S.x, vid = prev.id || gNewId('actividad'), con = a && !!M && inv.checked, d; if (!p) { S.otro = true; ver(); return mal('Elegí la propiedad.', ps); }
      if (a && new Date(F.va + 'T' + hr.value) < new Date(Date.now() - 9e5)) return mal('Esa hora ya pasó. Elegí otra, o marcá «Ya la visitó».', hr); if (!a && F.fue > hoy) return mal('Esa fecha todavía no llegó.', null); if (con && !visMailOk(m.value)) return mal('Revisá el mail para poder invitarlo, o sacale la marca.', m);
      d = { tipo: 'visita', op: opDe() || 'venta', ase: aid, fecha: F[S.m], hora: a ? hr.value : prev.hora || '', prop: p.d, dir: p.dir, tid: p.tid, quien: q.value.trim(), tel: t.value.trim(), mail: m.value.trim(), res: a ? 'pend' : S.res || 'fue', nota: nota.value.trim(), cons: x1 ? x1.id : prev.cons || '', consDoc: x1 ? x1.doc : prev.consDoc || '', conf: a && prev.conf && prev.fecha === F.va && prev.hora === hr.value ? prev.conf : '', inv: con ? 1 : 0, yo: aseName(aid), yoT: (gGet('asesores', aid) || {}).tel || (diaDe(aid).perfil || {}).tel || '', url: (p.p && p.p.url) || '', foto: (p.p && /^https:/.test(p.p.foto || '') && p.p.foto) || '' }; if (prev.opo) d.opo = prev.opo; if (!a) d.resEl = isoLoc();
      var w = ed ? gUpd('actividad', vid, d) : gSet('actividad', vid, Object.assign(d, { creado: new Date().toISOString(), creadoPor: meNameSafe() }));
      if (x1 && x1.id && x1.doc) segAnota(x1, a ? 'v' : 'f', a ? null : d.res === 'no' ? '' : addDaysStr(hoy, 2), true); else if (!a && !ed) visSigue(d, d.res);
      try { opoVisHook(gGet('actividad', vid), a ? '' : d.res); } catch (e) { console.error(e); }
      if (a || ed) visAgenda(vid, w); closeModal(true); toast(a ? 'Visita agendada ' + relElDia(d.fecha).replace(/^el /, 'para el ').replace(/^(hoy|mañana)/, 'para $1') + ' a las ' + d.hora + '. ' + (window.PRUEBA ? 'En la práctica no sale ninguna invitación.' : (M ? 'Te llega al calendario en un minuto' : 'Le llega al calendario') + (con ? ', y a ' + (pri(d.quien) || 'quien va') + ' la invitación por mail.' : '.')) : 'Anotado: queda en la captación y en el informe al propietario.'); diaRepinta(); return Object.assign({ id: vid }, d);
    }
    function acciones() {
      acc = true; var a = S.m === 'va', wa = a && M && relTelK(t.value) ? el('a', { class: 'btn primary', href: '#', target: '_blank', rel: 'noopener', onclick: function (ev) { var v = guarda(), u = v && waLink(v.tel, visMsg(v)); if (u) ev.currentTarget.setAttribute('href', u); else ev.preventDefault(); } }, icon('chat', 17), 'Guardar y avisarle') : null;
      var B = [ed ? el('button', { type: 'button', class: 'btn danger', text: visPend(prev) ? 'Se canceló' : 'Borrar', onclick: function () { visSaca(prev); } }) : el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn' + (wa ? '' : ' primary'), text: wa ? 'Solo guardar' : 'Guardar', onclick: guarda }), wa].filter(Boolean), A = $('#modalActions'); if (A && $('#modal').open) A.replaceChildren.apply(A, B); return B;
    }
    var cj = el('div', { class: 'field vis-f rel-qt', tabindex: '-1', autofocus: '' }, el('div', { class: 'vis-c' }, el('div', { class: 'vis-p' }, quien, opq), modos, el('div', { class: 'field vis-k' }, dq, dias, cald), el('div', { class: 'vis-p' }, dsel, va, fue)), msg);
    ver(); showModal(ed ? 'Visita de ' + visQuien(prev) : 'Visita', cj, acciones());
  }
  /* la que se cancela queda como «No se hizo» (y le avisa a quien estaba invitado); la que ya fue, se borra */
  function visSaca(v) {
    if (!diaPuede()) return;
    var p = clone(v), id = v.id, pend = visPend(v); delete p.id; closeModal(null);
    if (pend) visAgenda(id, gUpd('actividad', id, { res: 'susp', resEl: isoLoc() })); else { visAgenda(id); gDel('actividad', id); } diaRepinta(); /* el pedido se acepta solo si la visita existe: para borrarla va antes */
    undoToast(pend ? 'Visita cancelada.' + (v.inv && !window.PRUEBA ? ' Le avisamos por mail a ' + (pri(v.quien) || 'quien iba') + '.' : '') : 'Visita borrada.', function () { visAgenda(id, pend ? gUpd('actividad', id, { res: 'pend', resEl: '' }) : gSet('actividad', id, p)); diaRepinta(); });
  }
  /* que la agenda la mire ya, sin esperar la pasada de cada 15 minutos */
  function visAgenda(id, w) { if (w) Promise.resolve(w).then(function () { colaPon({ k: 'vis', id: id }); }, function () {}); else colaPon({ k: 'vis', id: id }); } /* w: lo que se está guardando; el pedido sale cuando ya quedó */
  /* después de contar cómo salió, la consulta de la que vino vuelve a aparecer en los seguimientos */
  function visSigue(v, r) { var x = v.cons && consAll().filter(function (c) { return c.id === v.cons && c.doc === v.consDoc; })[0]; if (x) consGuarda(x, r === 'no' ? { p: '' } : { p: addDaysStr(todayStr(), r === 'susp' ? 1 : 2) }); }
  function visRes(v) {
    if (!diaPuede()) return; var ta = el('input', { type: 'text', placeholder: 'Un comentario, si querés', 'aria-label': 'Comentario', value: '' });
    function pon(r) {
      var antes = { res: v.res || 'pend', nota: v.nota || '' }, vq = null; gUpd('actividad', v.id, { res: r, nota: ta.value.trim() || v.nota || '', resEl: isoLoc() }); try { vq = opoVisHook(gGet('actividad', v.id) || v, r); } catch (e) { console.error(e); } closeModal(true); visSigue(v, r);
      undoToast(r === 'susp' ? 'Anotado. Te lo recordamos mañana para reprogramarla.' : 'Anotado. Va al informe del propietario.', function () { gUpd('actividad', v.id, antes); if (vq) vq(); diaRepinta(); }); diaRepinta();
    }
    showModal('¿Cómo salió la visita?', el('div', { class: 'field' }, el('p', { class: 'sm', text: [visQuien(v), v.prop, (haceD(v.fecha) ? indDia(v.fecha) + ' ' : 'hoy ') + v.hora].filter(Boolean).join(' · ') }), el('div', { class: 'vis-r' }, VIS_R.concat([['susp', 'No se hizo', 'late']]).map(function (r) { return el('button', { type: 'button', class: 'vis-b ' + r[2], text: r[1], onclick: function () { pon(r[0]); } }); })), ta), [el('button', { type: 'button', class: 'btn ghost', text: 'Después', onclick: function () { closeModal(null); } })]);
  }

  /* ----- quiénes visitaron cada captación ----- */
  function visLista(aid, p) {
    var M = window.ASE_MODE, vivo = M && aseLive(), hoy = new Date(), V = visDe(M ? aid : '', p.tid), prox = V.filter(function (v) { return visPend(v) && visCuando(v) >= hoy; }).sort(visOrd).reverse(), ya = V.filter(function (v) { return prox.indexOf(v) < 0; }).sort(visOrd), r = visResumen(V);
    function fila(v) {
      var e = visEst(v), pas = visPend(v) && visCuando(v) < hoy; return el('div', { class: 'vis-l' }, el('span', { class: 'vis-lf' }, el('b', { text: String(+v.fecha.slice(8)) }), MES3[+v.fecha.slice(5, 7) - 1].toLowerCase()), el('span', { class: 'vis-lx' }, el('b', { text: visQuien(v) }), el('span', { class: 'sm vis-e ' + e[0], text: visPend(v) ? (pas ? 'Falta contar cómo salió' : cap(relElDia(v.fecha)) + ' a las ' + v.hora) : ACT_T.visita.res[v.res] || 'La visitó' }), v.nota ? el('span', { class: 'sm', text: '«' + v.nota + '»' }) : null, !M && v.ase !== capAse(p) ? el('span', { class: 'sm', text: aseName(v.ase) }) : null),
        vivo ? el('button', { type: 'button', class: 'btn sm-btn', text: pas ? 'Contar' : 'Cambiar', onclick: function () { if (pas) visRes(v); else visForm(v.ase, null, v); } }) : null);
    }
    showModal('Visitas', el('div', { class: 'vis-ls' }, el('div', { class: 'vis-q' }, el('span', { class: 'mini-f' }, p.foto ? el('img', { src: p.foto, alt: '', referrerpolicy: 'no-referrer' }) : icon('home', 18)), el('span', {}, el('b', { text: dirCorta(p.dir || p.titulo || '') }), el('span', { class: 'sm', text: r || (V.length ? '' : 'Todavía nadie la visitó.') }))), prox.length ? el('h3', { text: 'Agendadas' }) : null, prox.map(fila), ya.length ? el('h3', { text: 'Ya fueron' }) : null, ya.map(fila)),
      [el('button', { type: 'button', class: 'btn' + (vivo ? '' : ' primary'), text: 'Cerrar', onclick: function () { closeModal(null); } }), vivo && p.estado !== 'baja' ? el('button', { type: 'button', class: 'btn primary', onclick: function () { visForm(aid, null, { tid: p.tid, prop: dirCorta(p.dir || p.titulo || '') }); } }, icon('plus', 16), 'Sumar una visita') : null].filter(Boolean));
  }
  /* las que se abren desde Mi negocio usan la misma ventana */
  actForm = (function (o) { return function (tipo, rec, aseFijo) { if (tipo !== 'visita') return o.apply(this, arguments); var aid = rec ? rec.ase : (window.ASE_MODE || {}).asesorId || aseFijo; if (!aid) return o.apply(this, arguments); visForm(aid, null, rec || null, rec ? '' : 'fue'); }; })(actForm);
