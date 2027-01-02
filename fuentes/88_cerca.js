
  /* ===================== Se vendió algo parecido cerca =====================
     Cada día, lo nuevo de la red Coldwell se compara con las publicadas y las tasaciones de cada asesor (apps-script/Cerca.gs) y queda en cerca/{asesor}. Acá se muestra: en Inicio, en la tarjeta,
     en la competencia y en la tasación. Y queda escrito el mensaje para el propietario, al que se le puede sumar la competencia o una noticia que le sirva.
       dia/{asesor}.cev   { c{propiedad} o t{tasación}: el último día que lo miró }
     Como en lo demás, el tono es de ayuda y mandar el mensaje lo decide el asesor. */
  var CER = {}, CE_D = 10;
  ICONS.vend = '<path d="M4 11.2 12 4.5l8 6.7V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="m8.8 13.6 2.3 2.3 4.2-4.4"/>';
  function cePon(aid, d) { var j = tkJson(d.j) || {}; CER[aid] = { h: d.t || '', c: j.c || {}, t: j.t || {} }; }
  aseModeStart = (function (o) { return function (db) {
    var r = o.apply(this, arguments), M = window.ASE_MODE; try { if (window.PRUEBA) setTimeout(function () { ceDemo(M.asesorId); }, 1500); else db.collection('cerca').doc(M.asesorId).onSnapshot(function (d) { if (dbEx(d)) cePon(M.asesorId, d.data() || {}); cpRepinta(); }, function () {}); } catch (e) {} return r;
  }; })(aseModeStart);
  /* la oficina (Captaciones y la vista previa) las trae todas juntas, la primera vez que hacen falta */
  var CEO = 0;
  cpOfi = (function (o) { return function () { if (!CEO && tfDb() && (!window.ASE_MODE || window.ASE_MODE.preview)) { CEO = 1; if (window.PRUEBA) setTimeout(function () { ceDemo('prueba'); }, 1600); else tfDb().collection('cerca').get().then(function (sn) { sn.docs.forEach(function (d) { cePon(d.id, d.data() || {}); }); cpRepinta(); }, function () { CEO = 0; }); } return o.apply(this, arguments); }; })(cpOfi);
  function ceTodas(aid, q, id) { if (!CER[aid]) cpOfi(); return ((CER[aid] || {})[q] || {})[id] || []; }
  function ceVisto(aid, q, id) { var a = (diaDe(aid).cev || {})[q + id] || '', b = q === 'c' ? infUlt(aid, id) : ''; return a > b ? a : b; }
  /* las primeras semanas cuentan también las del último mes y medio que nunca vio: si no, al principio no habría nada */
  function ceNue(aid, q, id, dias) { var v = ceVisto(aid, q, id), d = dias || (!v && todayStr() <= '2027-01-22' ? 45 : CE_D); return ceTodas(aid, q, id).filter(function (o) { return o.vi > v && haceD(o.vi) <= d; }); }
  function ceSinContar(aid, tid) { var u = infUlt(aid, tid); return ceTodas(aid, 'c', tid).filter(function (o) { return o.vi > u && haceD(o.vi) <= 30; }); }
  /* de una tasación, a quién se le hizo: lo que dice la oportunidad. Si ya la captó o se dio por perdida, no hace falta avisar */
  function ceOpo(t) { var r = G.prelistings.filter(function (p) { return p.tasId === t.id || (p.tass || []).indexOf(t.id) >= 0; })[0]; return r ? opoDe('prelistings', r.id) || { r: r, src: 'prelistings', id: r.id } : null; }
  function ceSigue(t) { var x = ceOpo(t); return !x || !/^(captada|baja)$/.test(x.etapa || '') && x.r.resultado !== 'cap' && x.r.resultado !== 'baja'; }

  /* ----- cómo se cuenta ----- */
  function ceDe(o, corto) { return [o.a ? o.a + (o.a === 1 ? ' ambiente' : ' ambientes') : '', o.h ? fmtN(Math.round(o.h)) + ' m²' : '', corto || o.km == null ? '' : cpDif({ t: 'x' }, { km: o.km })[0][0]].filter(Boolean).join(', '); }
  function cePed(o) { return o.pub && o.pub > o.p * 1.004 ? 'pedía ' + posPl(o.pub, o.m) + ' y cerró en ' + posPl(o.p, o.m) : 'cerró en ' + posPl(o.p, o.m) + (o.pub ? ', lo que pedía' : ''); }
  function ceDice(o) { var d = ceDe(o), c = cePed(o) + (o.op === 'a' ? ' por mes' : '') + (o.n ? ', en ' + senLapso(o.n) : '') + '.'; return d ? d.charAt(0).toUpperCase() + d.slice(1) + ': ' + c : c.charAt(0).toUpperCase() + c.slice(1); }
  function ceCalle(o) { var d = dirPub(o.d || ''); return /^(departamento|ph|casa|terreno|local|oficina|cochera|lote)\s+en\b/i.test(d) ? '' : d; }
  function ceTit(R) { var al = R[0].op === 'a', n = R.length; return n === 1 ? 'Se ' + (al ? 'alquiló' : 'vendió') + ' una parecida a ' : 'Se ' + (al ? 'alquilaron' : 'vendieron') + ' ' + n + ' parecidas a '; }
  /* la venta como comparable, para el informe o la tasación */
  function ceComp(o) { return venItem(o, o.op || 'v'); }
  /* «hace poco», si fue hace poco: a veces la otra oficina la carga meses después */
  function ceCu(R) { var d = Math.max.apply(null, R.map(function (o) { return haceD(o.f); })); return d <= 50 ? 'Hace poco se ' : R.length === 1 ? 'En ' + MESES[+String(R[0].f).slice(5, 7) - 1].toLowerCase() + ' se ' : 'En los últimos meses se '; }
  /* para el propietario. bu: en un renglón, para la lista del informe por mensaje */
  function ceTx(R, bu) {
    if (!R.length) return ''; var al = R[0].op === 'a', o = R[0], V = al ? 'alquiló' : 'vendió', por = al ? ' por mes' : ''; function una(x) { return [ceCalle(x) || 'Cerca', ceDe(x, 1)].filter(Boolean).join(': ') + ', en ' + posPl(x.p, x.m) + por + (x.pub && x.pub > x.p * 1.004 ? ' (pedía ' + posPl(x.pub, x.m) + ')' : ''); }
    if (bu) return (ceCu(R.slice(0, 3)) + (R.length === 1 ? V + ' cerca una parecida: ' + una(o).replace(/^Cerca: /, '') : (al ? 'alquilaron' : 'vendieron') + ' cerca ' + R.length + ' parecidas: ' + R.slice(0, 3).map(una).join('; ')) + '.').replace(/\u00a0/g, ' ');
    if (R.length > 1) return (ceCu(R.slice(0, 4)) + (al ? 'alquilaron' : 'vendieron') + ' ' + (R.length === 2 ? 'dos' : R.length === 3 ? 'tres' : R.length) + ' propiedades parecidas a la tuya:\n' + R.slice(0, 4).map(function (x) { return '• ' + una(x) + '.'; }).join('\n')).replace(/\u00a0/g, ' ');
    return (ceCu(R) + V + ' una propiedad parecida a la tuya' + (ceCalle(o) ? ', en ' + ceCalle(o) : ', cerca') + (ceDe(o, 1) ? ': ' + ceDe(o, 1).replace(', ', ' y ') : '') + '. ' + (o.pub && o.pub > o.p * 1.004 ? 'La publicaban a ' + posPl(o.pub, o.m) + por + ' y se cerró en ' + posPl(o.p, o.m) : 'Se cerró en ' + posPl(o.p, o.m) + por + (o.pub ? ', lo mismo que pedían' : '')) + (o.n ? ', en ' + senLapso(o.n) : '') + '.').replace(/\u00a0/g, ' ');
  }
  /* a cuánto equivaldrían en los metros de la de uno */
  function ceEq(R) { var E = R.filter(function (o) { return o.eq; }).map(function (o) { return o.eq; }).sort(function (a, b) { return a - b; }); return E.length ? { lo: E[0], hi: E[E.length - 1], me: cpQ(E, 0.5) } : null; }

  /* ----- noticias que le sirven a ese propietario: pesa si vende o alquila, dónde está la propiedad y de qué tratan -----
     Las que deja la tarea de cada mañana traen escrito qué significan para quien vende o alquila (p) y de qué zona son (z). En las demás, una línea general según el tema, que vale para cualquier lado que vaya la nota. */
  var NOT_Q = { v: { cre: 'El crédito define cuánta gente puede salir a comprar.', esc: 'Muestra cuántas operaciones se están cerrando.', imp: 'Puede cambiar los gastos de vender o de comprar.', pre: 'Ayuda a ubicar el precio de la tuya.', dem: 'Muestra qué está buscando la gente.', exp: 'Las expensas pesan en la decisión de quien compra.' }, a: { alq: 'Ayuda a ubicar el alquiler de la tuya.', exp: 'Las expensas cuentan en lo que puede pagar un inquilino.', imp: 'Puede cambiar los gastos de alquilar.', dem: 'Muestra qué está buscando la gente.', pre: 'Ayuda a ubicar el valor de la tuya.' } };
  function notPara(loc, tipo, al) {
    var reg = jurisDe(loc) === 'CABA' ? 'cb' : 'zn', B = String(loc || '').split(/,|\/|-/).map(function (x) { return norm(x).trim(); }).filter(function (x) { return x.length > 3 && !/^(vias|centro|caba|capital federal|buenos aires)$/.test(x); }), ti = cpTipo(tipo), C = {};
    return merNot().filter(function (n) { return n.t && (!n.f || haceD(n.f) <= 60); }).map(function (n) {
      var w = merPeso(n), d = n.dia || {}, P = d.p || null, q = P ? (al ? P.a : P.v) || '' : (NOT_Q[al ? 'a' : 'v'] || {})[w.k] || '', t = norm(n.t + ' ' + (n.dia ? n.c || '' : '')), p = w.p, z;
      if (P) p += q ? 5 : -7; else p += al ? { alq: 5, cre: -3, esc: -3 }[w.k] || 0 : { alq: -5 }[w.k] || 0; z = d.z || (/\bcaba\b|ciudad de buenos aires|capital federal|porteñ|porten[oa]/.test(t) ? /zona norte|gba|provincia|conurbano/.test(t) ? '' : 'cb' : /zona norte|vicente lopez|san isidro|\btigre\b|\bpilar\b|escobar|gba norte|provincia de buenos aires|conurbano/.test(t) ? 'zn' : ''); if (z) p += z === reg ? 2 : -4; if (!P && !al && /alquil|inquilin/.test(norm(n.t)) && !/compr|vent[ae]|vender/.test(norm(n.t))) p -= 6; if (!P && al && !/alquil|inquilin|expensa|renta/.test(t)) p -= 3; if (B.some(function (b) { return t.indexOf(b) >= 0; })) p += 6;
      if (/\bpozo\b|emprendimiento|desarroll|obra nueva/.test(t)) p -= 2; if (ti !== 'Terreno' && /\b(terrenos?|lotes?)\b/.test(t)) p -= 3; if (ti === 'Casa' && /\bcasas\b/.test(t)) p += 1; if (n.p) p += 6; return { n: n, q: q, k: w.k || n.i, p: p, o: p - Math.min(4, n.f ? haceD(n.f) / 10 : 2) };
    }).filter(function (x) { return x.p >= 4 && x.q || x.n.p; }).sort(function (a, b) { return b.o - a.o || (a.n.f < b.n.f ? 1 : -1); }).filter(function (x) { C[x.k] = (C[x.k] || 0) + 1; return C[x.k] <= 2 || x.n.p; });
  }
  function notQ(n, loc, tipo, al) { var P = (n.dia || {}).p, w; if (P) return (al ? P.a : P.v) || ''; w = merPeso(n); return (NOT_Q[al ? 'a' : 'v'] || {})[w.k] || ''; }
  function notTx(x) { return 'Una noticia que te puede servir: ' + x.n.t.replace(/[.\s]+$/, '') + (x.n.s ? ' (' + x.n.s + ')' : '') + '.' + (x.q ? ' ' + x.q : '') + (x.n.u ? ' ' + x.n.u : ''); }

  /* ----- las mismas noticias, en el informe de la tasación: solo si el asesor las pide. pdf.not prendida, pdf.nw las que eligió ----- */
  function notTas(t) { var s = t.s || {}, K = (t.pdf || {}).nw; return K ? merNot().filter(function (n) { return K.indexOf(n.i) >= 0; }).slice(0, 4) : notPara(s.loc, s.tipo, tasAlq(t)).slice(0, 3).map(function (x) { return x.n; }); }
  async function notAcm(t, K) {
    await merListo(); await ideTrae(); var N = notTas(t), s = t.s || {}, al = tasAlq(t), y; if (!N.length) return 0; y = K.newPage('Noticias'); y = K.h2('Noticias que te pueden servir', y, 'Lo que está pasando en el mercado') + 3;
    N.forEach(function (n) { var q = notQ(n, s.loc, s.tipo, al), y0 = y; K.F('medium', 9, K.ACC); K.doc.text([n.s, merFecha(n.f)].filter(Boolean).join(', '), K.M, y); y += 8; K.F('semibold', 15, K.NAVY); var L = K.doc.splitTextToSize(n.t, K.CW - 30); K.doc.text(L, K.M, y, { lineHeightFactor: 1.3 }); y += L.length * K.LH(15, 1.3) + 1.6; if (q) y = K.para(q, K.M, y, K.CW - 30, 11.5, K.INK) + 1; if (n.u) { K.F('medium', 9.5, K.ACC); K.doc.text('Abrir la nota', K.W - K.M, y0 + 8, { align: 'right' }); K.doc.link(K.M, y0 - 4, K.CW, y - y0 + 3, { url: n.u }); } y += 4; K.hair(K.M, y, K.W - K.M); y += 12; }); return y;
  }
  tasRes = (function (o) { return function (t) {
    var r = o.apply(this, arguments); try {
      var f = Array.prototype.filter.call(document.querySelectorAll('#gpBody .tas-filt'), function (n) { return /Semáforo/.test(n.textContent); })[0]; if (!f) return r; var y = gGet('tasaciones', t.id) || t, c = el('input', { type: 'checkbox', checked: (y.pdf || {}).not || null }), li = el('div', { class: 'if-nw not-t', hidden: !(y.pdf || {}).not || null });
      function pon(g) { var z = gGet('tasaciones', t.id) || t; gUpd('tasaciones', t.id, { pdf: Object.assign({}, z.pdf || {}, g) }); } function pinta() {
        var z = gGet('tasaciones', t.id) || t, s = z.s || {}, al = tasAlq(z), E = notTas(z), S = {}, U = {}, O = E.concat(notPara(s.loc, s.tipo, al).map(function (x) { return x.n; })).filter(function (n) { if (U[n.i]) return false; return (U[n.i] = 1); }).slice(0, 8); E.forEach(function (n) { S[n.i] = 1; }); li.replaceChildren.apply(li, O.length ? O.map(function (n) { var k = el('input', { type: 'checkbox', checked: S[n.i] || null }), q = notQ(n, s.loc, s.tipo, al); k.addEventListener('change', function () { var K = notTas(gGet('tasaciones', t.id) || t).map(function (x) { return x.i; }).filter(function (i) { return i !== n.i; }); if (k.checked) K.push(n.i); if (K.length > 4) { k.checked = false; toast('Entran hasta cuatro.'); return; } pon({ nw: K.length ? K : ['-'] }); }); return el('label', { class: 'check' }, k, el('span', {}, n.t, el('span', { class: 'sm', text: [n.s, merFecha(n.f)].filter(Boolean).join(', ') + (q ? '. ' + q : '') }))); }) : [el('p', { class: 'sm', text: 'Hoy no hay noticias que le sirvan.' })]);
      }
      c.addEventListener('change', function () { pon({ not: c.checked }); li.hidden = !c.checked; if (c.checked) { pinta(); merListo().then(ideTrae).then(function () { if (li.isConnected) pinta(); }); } }); f.append(el('label', { class: 'check sm' }, c, 'Noticias para el dueño')); f.after(li); if (c.checked) { pinta(); merListo().then(ideTrae).then(function () { if (li.isConnected) pinta(); }); }
    } catch (e) { console.error('Noticias en la tasación', e); } return r;
  }; })(tasRes);

  /* ----- lo que se le puede sumar a un mensaje, de un toque -----
     P: [{ k, n el nombre, tx() el texto (puede tardar), no qué decir si no hay }]. Se mete antes del cierre; si se vuelve a tocar, sale. bu: el mensaje va en renglones con viñetas */
  function mnsChips(ta, P, bu) {
    var sep = bu ? '\n' : '\n\n', ch = el('div', { class: 'onb-chips if-ch', role: 'group', 'aria-label': 'Sumarle al mensaje' }), ops = el('div', { class: 'mns-n' }), caja = el('div', { class: 'field mns' }, el('span', { text: 'Sumarle' }), ch, ops);
    function avisa() { ta.dispatchEvent(new Event('input', { bubbles: true })); }
    function mete(t) { var v = ta.value.replace(/\s+$/, ''), i = v.lastIndexOf(sep); t = (bu ? '• ' : '') + t; ta.value = i < 0 ? v + sep + t : v.slice(0, i) + sep + t + v.slice(i); avisa(); }
    function saca(t) { var v = sep + (bu ? '• ' : '') + t, i = ta.value.indexOf(v); if (i < 0) return false; ta.value = ta.value.slice(0, i) + ta.value.slice(i + v.length); avisa(); return true; }
    function fuera(p) { if (p.on && !saca(p.ult)) toast('Ya lo cambiaste a mano: borralo del mensaje.'); p.on = 0; p.ult = ''; }
    function entra(p, t) { if (!t) { toast(p.no || 'Todavía no hay nada para sumar.'); return; } p.on = 1; p.ult = t; mete(t); }
    async function toca(p, b) {
      ops.replaceChildren(); if (p.on) { fuera(p); pinta(); return; }
      if (p.lista) { var L = []; b.disabled = true; try { L = await p.lista(); } catch (e) { console.warn(e); } b.disabled = false; if (!L.length) { toast(p.no); return; } ops.replaceChildren.apply(ops, L.slice(0, 5).map(function (x) { return el('button', { type: 'button', class: 'mns-o', onclick: function () { ops.replaceChildren(); entra(p, x.tx); pinta(); } }, el('b', { text: x.t }), x.s ? el('span', { class: 'sm', text: x.s }) : null); })); var f = ops.querySelector('button'); if (f) f.focus(); return; }
      b.disabled = true; var t = ''; try { t = await p.tx(); } catch (e) { console.warn(e); } b.disabled = false; entra(p, t); pinta();
    }
    function pinta() { ch.replaceChildren.apply(ch, P.map(function (p) { var b = el('button', { type: 'button', class: 'chip' + (p.on ? ' on' : ''), 'aria-pressed': String(!!p.on), onclick: function () { toca(p, b); } }, p.on ? icon('check', 14) : '+ ', p.n); return b; })); } pinta();
    /* cuando el mensaje se vuelve a armar, lo elegido sigue */
    return { caja: caja, otra: function () { P.forEach(function (p) { if (p.on && p.ult) mete(p.ult); }); }, pon: function (k, t) { var p = P.filter(function (x) { return x.k === k; })[0]; if (p && !p.on && t) { entra(p, t); pinta(); } } };
  }
  function mnsNoticia(loc, tipo, al) { return { k: 'not', n: 'Una noticia', no: 'Hoy no hay una noticia que le sirva.', lista: async function () { await merListo(); await ideTrae(); return notPara(loc, tipo, al).slice(0, 5).map(function (x) { return { t: x.n.t, s: [x.n.s, merFecha(x.n.f)].filter(Boolean).join(', ') + (x.q ? '. ' + x.q : ''), tx: notTx(x) }; }); } }; }
  /* las ventas de cerca que se le pueden contar: las que avisó la búsqueda de cada día o, si no hay, las de los últimos dos meses */
  async function ceParaContar(aid, p) { var R = ceTodas(aid, 'c', p.tid), S = cpDeCap(p); if (R.length || !S) return R.slice(0, 3); await venListo(p.loc); return venCerca(S, p.loc).filter(function (x) { return haceD(x.o.f) <= 70; }).slice(0, 3).map(function (x) { return Object.assign({}, x.o, { km: x.km, eq: x.eq }); }); }
  function mnsVentas(aid, p) { return { k: 'ven', n: capVenta(p) ? 'Lo que se vendió cerca' : 'Lo que se alquiló cerca', no: 'En los últimos dos meses no hay ' + (capVenta(p) ? 'ventas parecidas' : 'alquileres parecidos') + ' cerca.', tx: null }; }

  /* ----- la ventana del mensaje. c: tit, sub, due {n,t}, base(n) el texto, P lo que se le suma, pone {k,t} ya sumado, guarda(n,t), listo(), inf() */
  function mnsAbre(c) {
    var due = c.due || {}, ta = el('textarea', { rows: 10, 'aria-label': 'Mensaje' }), tel = el('input', { type: 'tel', value: due.t || '', placeholder: 'Celular del propietario' }), nom = el('input', { type: 'text', value: due.n || '', placeholder: 'Nombre' }), dl = $('#modal'); ta.value = c.base(pri(nom.value));
    var M = mnsChips(ta, c.P); if (c.pone) M.pon(c.pone.k, c.pone.t); var n0 = due.n || '', t0 = due.t || ''; dl.classList.remove('wide', 'cp-d');
    function dueno() { if (c.guarda && (tel.value.trim() !== t0 || nom.value.trim() !== n0)) { t0 = tel.value.trim(); n0 = nom.value.trim(); c.guarda(n0, t0); } } nom.addEventListener('change', function () { dueno(); ta.value = c.base(pri(nom.value)); M.otra(); }); tel.addEventListener('change', dueno);
    function listo(q) { dueno(); closeModal(true); c.listo(q, ta.value); }
    setTimeout(function () { showModal(c.tit, relQuieto(el('div', { class: 'field cpw-t' }, c.sub ? el('p', { class: 'sm', text: c.sub }) : null, el('div', { class: 'grid' }, fld('Propietario', nom), fld('Teléfono', tel)), fld('Mensaje', ta), M.caja, el('p', { class: 'sm', text: c.pie || 'Cambialo como quieras antes de mandarlo.' }))), [
      c.inf ? el('button', { type: 'button', class: 'btn ghost', text: 'Hacer el informe', onclick: function () { dueno(); closeModal(null); setTimeout(c.inf, 0); } }) : null, el('button', { type: 'button', class: 'btn', text: 'Copiar', onclick: function () { copyText(ta.value); listo('c'); } }),
      el('a', { class: 'btn primary', href: '#', target: '_blank', rel: 'noopener', onclick: function (ev) { ev.currentTarget.setAttribute('href', waLink(tel.value, ta.value) || 'https://wa.me/?text=' + encodeURIComponent(ta.value)); setTimeout(function () { listo('w'); }, 50); } }, icon('chat', 17), 'WhatsApp')].filter(Boolean)); relAlto(ta); }, 0); closeModal(null);
  }
  /* lo que comparten los dos mensajes sobre una publicada */
  function mnsPub(aid, p) {
    var due = duenoDe(aid, p.tid) || {}, antes = (diaDe(aid).inf || {})[p.tid] || null, v = mnsVentas(aid, p); v.tx = async function () { return ceTx(await ceParaContar(aid, p)); };
    return { sub: capLinea(p), due: due, v: v, not: mnsNoticia(p.loc, p.tipo, !capVenta(p)), guarda: function (n, t) { diaPon(aid, 'due', p.tid, { n: n, t: t, m: due.m || '' }); }, listo: function () { diaPon(aid, 'inf', p.tid, { f: todayStr(), q: 'm' }); undoToast('Anotado: le contaste al propietario.', function () { diaPon(aid, 'inf', p.tid, antes); diaRepinta(); }); diaRepinta(); }, inf: function () { infForm(aid, p); } };
  }
  cpMensaje = function (aid, p, x) {
    if (!diaPuede()) return; var m = mnsPub(aid, p), R = ceSinContar(aid, p.tid).slice(0, 3);
    mnsAbre({ tit: 'Contarle al propietario', sub: m.sub, due: m.due, base: function () { return cpTexto(aid, p, x); }, P: [m.v, m.not], pone: R.length ? { k: 'ven', t: ceTx(R) } : null, guarda: m.guarda, listo: m.listo, inf: m.inf, pie: 'Cambialo como quieras. Si preferís mandarle un PDF, en el informe va el gráfico con las parecidas.' });
  };
  function ceCierre(p, R) { var o = cpOp(p), E = ceEq(R), h = o && +o.precio; return !E || !h ? 'Si querés, lo hablamos y vemos cómo estamos parados.' : h > E.me * 1.05 ? 'Si te parece, esta semana lo hablamos y miramos juntos el precio.' : 'Con ese dato, el precio de la tuya está bien ubicado. Te sigo contando.'; }
  function ceMensaje(aid, p, R) {
    if (!diaPuede()) return; var m = mnsPub(aid, p), com = { k: 'com', n: 'Con quién compite', no: 'Todavía no hay suficientes parecidas para comparar.', tx: async function () { var x = await cpDoc(p), t; if (!x || !(x.j.n > 0)) return ''; t = cpTexto(aid, p, x).split('\n\n'); return t.slice(1, -1).join(' '); } };
    mnsAbre({ tit: 'Contarle al propietario', sub: m.sub, due: m.due, base: function (n) { return 'Hola' + (n ? ' ' + n : '') + ', ¿cómo estás?\n\n' + ceCierre(p, R); }, P: [m.v, com, m.not], pone: { k: 'ven', t: ceTx(R) }, guarda: m.guarda, listo: m.listo, inf: m.inf });
  }
  /* al dueño de una que tasó y todavía no captó: una excusa con contenido para volver a hablar */
  function ceMensajeTas(aid, t, R) {
    if (!diaPuede()) return; var x = ceOpo(t), s = t.s || {}, al = tasAlq(t), mes = MESES[+String(t.creado || '').slice(5, 7) - 1], d = { n: String(x && x.r.propietario || t.cliente || '').trim(), t: String(x && x.r.tel || '').trim() };
    var v = { k: 'ven', n: al ? 'Lo que se alquiló cerca' : 'Lo que se vendió cerca', tx: function () { return ceTx(R); } };
    mnsAbre({ tit: 'Escribirle al dueño', sub: [s.dir, s.loc].filter(Boolean).join(', ') + '. Se la tasaste el ' + dmy(String(t.creado || '').slice(0, 10)) + '.', due: d, base: function (n) { return 'Hola' + (n ? ' ' + n : '') + ', ¿cómo estás? Soy ' + (segYo() || '') + ', de Coldwell Banker Juntos.\n\nEs un dato nuevo para la tasación que te hice' + (mes ? ' en ' + mes.toLowerCase() : '') + '. Si querés, la actualizo y lo vemos juntos.'; }, P: [v, mnsNoticia(s.loc, s.tipo, al)], pone: { k: 'ven', t: ceTx(R) },
      guarda: function (n, tl) { if (x) gUpd(x.src, x.id, { propietario: n, tel: tl }); else if (n && n !== t.cliente) gUpd('tasaciones', t.id, { cliente: n }); },
      listo: function () { ceMira(aid, 't', t.id); if (x) { var r = gGet(x.src, x.id) || x.r; gUpd(x.src, x.id, { hist: opoSuma(r, 'w', 'Le contó que se ' + (al ? 'alquiló' : 'vendió') + ' una parecida' + (ceCalle(R[0]) ? ', en ' + ceCalle(R[0]) : '')), ultimo: todayStr() }); } toast(x ? 'Anotado en su ficha de Oportunidades.' : 'Listo.'); diaRepinta(); } });
  }

  /* ----- la ventana con las que se vendieron ----- */
  function ceMira(aid, q, id) { if (!window.ASE_MODE || !aseLive() || (diaDe(aid).cev || {})[q + id] === todayStr()) return; diaPon(aid, 'cev', q + id, todayStr()); }
  function ceFilaUi(S, o, acc) { var li = venFilaUi(S, { o: o, km: o.km == null ? null : o.km, eq: o.eq }), pie = li.querySelector('.ven-pie'); if (haceD(o.vi || '2000-01-01') <= CE_D) { var b = li.querySelector('b'); if (b) b.append(el('span', { class: 'tag ok ce-n', text: 'Nueva' })); } if (acc) { if (!pie) { pie = el('span', { class: 'ven-pie' }); li.append(pie); } pie.prepend(acc); } return li; }
  function ceVentana(aid, q, id, L0) {
    var yo = !!window.ASE_MODE, p = q === 'c' ? capsDe(aid).filter(function (x) { return String(x.tid) === String(id); })[0] : null, t = q === 't' ? gGet('tasaciones', id) : null, R = (L0 || ceTodas(aid, q, id)).slice(0, 6), dl = $('#modal'); if (!R.length || !p && !t) return;
    var al = R[0].op === 'a', S = p ? cpDeCap(p) || { op: R[0].op, t: R[0].t } : { op: R[0].op, t: R[0].t }, nom = p ? dirCorta(p.dir || p.titulo || '') : dirCorta((t.s || {}).dir || 'tu tasación'), E = ceEq(R), B = [], o = p && cpOp(p), h = o && +o.precio, f = '', v = 0; function bt(tx, fn, c, ic) { return el('button', { type: 'button', class: 'btn' + (c ? ' ' + c : ''), onclick: fn }, ic ? icon(ic, 17) : null, tx); }
    function eqv(de) { return 'Por los metros, ' + (E.hi > E.lo * 1.01 ? 'equivalen a entre ' + posPl(posRed(E.lo), R[0].m) + ' y ' + posPl(posRed(E.hi), R[0].m) : 'equivale a ' + posPl(posRed(E.me), R[0].m)) + ' para ' + de + '. '; } function dif(n) { var d = Math.abs(n / E.me - 1), r = E.hi > E.lo * 1.01; return d >= 0.03 ? (r ? ', ' : ': ') + pctTxt(d, 0) + (r ? (n > E.me ? ' por encima del medio.' : ' por debajo del medio.') : n > E.me ? ' más.' : ' menos.') : r ? ', justo en el medio.' : ', casi lo mismo.'; }
    if (E && p && h) f = eqv('la tuya') + 'Hoy se pide ' + posPl(h, o.mon || 'U$S') + dif(h);
    else if (t) { try { v = +(tasCalc(t) || {}).valorF || 0; } catch (e) {} var mt = al ? tasMon(t) : 'U$S'; if (v) f = (E ? eqv('esta') : '') + (yo ? 'La tasaste en ' : 'Se tasó en ') + posPl(Math.round(v), mt) + (al ? ' por mes' : '') + (E && mt === R[0].m ? dif(v) : '.'); }
    function enInf(o) { var c = ceComp(o), b = el('button', { type: 'button', class: 'linkbtn' }); function esta() { return infElige(infDatos(aid, p), infX(aid, p.tid)).S.some(function (z) { return z.k === c.key; }); } function pinta() { var s = esta(); b.replaceChildren(s ? icon('check', 14) : '', s ? 'En el informe' : 'Sumar al informe'); b.setAttribute('aria-pressed', String(s)); } pinta(); b.addEventListener('click', function () { var x = infX(aid, p.tid), K = infElige(infDatos(aid, p), x).S.map(function (z) { return z.k; }); if (esta()) { K = K.filter(function (k) { return k !== c.key; }); infXPon(aid, p.tid, { cs: K.length ? K : ['-'], cp: (x.cp || []).filter(function (z) { return (z.key || z.id) !== c.key; }) }); } else infCompPon(aid, p, tbuSinVen(c)); pinta(); }); return b; }
    function enTas(o) { var c = ceComp(o), b = el('button', { type: 'button', class: 'linkbtn' }); function pinta() { var s = ((gGet('tasaciones', t.id) || t).comps || []).some(function (z) { return z.key === c.key; }); b.replaceChildren(s ? icon('check', 14) : '', s ? 'Ya está en la tasación' : 'Sumar a la tasación'); b.disabled = s; } pinta(); b.addEventListener('click', function () { tasAdd(gGet('tasaciones', t.id) || t, [tbuSinVen(c)]); pinta(); }); return b; }
    var ed = yo ? aseLive() : canGestion(), ul = el('ul', { class: 'ven-l ce-l' }, R.map(function (x) { return ceFilaUi(S, x, p ? (yo && aseLive() ? enInf(x) : null) : ed ? enTas(x) : null); }));
    if (f) B.push(el('p', { class: 'ce-f', text: f })); if (R.some(function (x) { return x.mis; })) B.push(el('p', { class: 'sm', text: 'Hay una en la misma cuadra y con los mismos metros: puede ser otra unidad del edificio, o la misma propiedad vendida por otra oficina. Conviene confirmarlo antes de contarlo.' })); B.push(ul, el('p', { class: 'sm', text: 'Cierres de la red Coldwell Banker, de BlueSoft. ' + venAl() }));
    var F = [bt('Cerrar', function () { closeModal(null); }, 'ghost')]; if (p) F.push(bt('Ver la competencia', function () { closeModal(null); setTimeout(function () { cpVentana(aid, p); }, 0); })); else if (!L0) F.push(bt('Abrir la tasación', function () { closeModal(null); setTimeout(function () { tasOpen(t.id, 'comp'); }, 0); }));
    if (yo) F.push(bt(p ? 'Contarle al propietario' : 'Escribirle al dueño', function () { if (p) ceMensaje(aid, p, R.slice(0, 3)); else ceMensajeTas(aid, t, R.slice(0, 3)); }, 'primary', 'send')); ceMira(aid, q, id); if (yo && window.__usoHizo) window.__usoHizo('cer');
    showModal((al ? 'Se alquiló cerca de ' : 'Se vendió cerca de ') + nom, el('div', { class: 'cpw ce' }, B), F).then(function () { dl.classList.remove('wide', 'cp-d'); diaRepinta(); }); dl.classList.add('wide', 'cp-d');
  }

  /* ----- dónde aparece ----- */
  iniTit = (function (o) { return function (x) { return x.ico === 'vend' ? 'Se vendió cerca' : o.apply(this, arguments); }; })(iniTit);
  diaItems = (function (o) { return function (a) {
    var L = o.apply(this, arguments); try {
      var C = [], T = [], aid = a.id; capsDe(aid).forEach(function (p) { if (rsvHay(p)) return; var R = ceNue(aid, 'c', p.tid); if (R.length) C.push({ p: p, R: R }); }); Object.keys((CER[aid] || {}).t || {}).forEach(function (id) { var t = gGet('tasaciones', id), R = t && ceSigue(t) ? ceNue(aid, 't', id) : []; if (R.length) T.push({ t: t, R: R }); });
      function ord(x, y) { return (y.R[0].mis || 0) - (x.R[0].mis || 0) || (x.R[0].vi < y.R[0].vi ? 1 : x.R[0].vi > y.R[0].vi ? -1 : 0); } C.sort(ord); T.sort(ord);
      if (C.length) { var y = C[0], al = y.R[0].op === 'a'; L = L.filter(function (i) { return !(i.ico === 'zona' && i.n === 66 && i.t.indexOf(dirCorta(y.p.dir || y.p.titulo || '')) > 0); }); L.push({ n: 74, ico: 'vend', tono: 'm', t: (y.R[0].mis ? 'Se ' + (al ? 'alquiló' : 'vendió') + ' una en la misma cuadra que ' : ceTit(y.R)) + dirCorta(y.p.dir || y.p.titulo || ''), s: ceDice(y.R[0]) + ' El mensaje para el propietario ya está escrito.' + (C.length > 1 ? ' También hay para ' + (C.length === 2 ? 'otra tuya.' : 'otras ' + (C.length - 1) + ' tuyas.') : ''), btn: 'Ver', fn: function () { ceVentana(aid, 'c', y.p.tid); } }); }
      if (T.length) { var z = T[0], q = pri(String((ceOpo(z.t) || { r: {} }).r.propietario || z.t.cliente || '')); L.push({ n: 71, ico: 'vend', tono: 'm', t: ceTit(z.R) + 'la que tasaste en ' + dirCorta((z.t.s || {}).dir || ''), s: ceDice(z.R[0]) + ' Es un buen motivo para volver a escribirle a ' + (q || 'su dueño') + '.', btn: 'Ver', fn: function () { ceVentana(aid, 't', z.t.id); } }); }
    } catch (e) { console.error('Se vendió cerca, en Inicio', e); } return L;
  }; })(diaItems);
  /* en la tarjeta: la marca y la idea de qué hacer */
  cpBoton = (function (o) { return function (aid, p) {
    var b = o.apply(this, arguments), R, w; try { R = aid && p.tid && !rsvHay(p) ? ceTodas(aid, 'c', p.tid).filter(function (x) { return haceD(x.vi) <= CE_D; }) : []; if (b && R.length) { w = b.querySelector('.w'); if (!w) { w = el('span', { class: 'w' }); b.append(w); } w.textContent = R[0].op === 'a' ? 'Se alquiló una' : R.length === 1 ? 'Se vendió una' : 'Se vendieron ' + R.length; } } catch (e) { console.error(e); } return b;
  }; })(cpBoton);
  cptSigue = (function (o) { return function (k) {
    var s = o.apply(this, arguments); try { if (s[0] !== 'idea' && s[0] !== 'ok') return s; var R = ceTodas(k.aid, 'c', k.p.tid).filter(function (x) { return haceD(x.vi) <= CE_D; }), u = infUlt(k.aid, k.p.tid); if (!R.length || u && u >= R[0].vi || rsvHay(k.p)) return s; return ['idea', (R[0].op === 'a' ? 'Se alquiló una parecida en ' : 'Se vendió una parecida en ') + posPl(R[0].p, R[0].m) + '. Es un buen dato para el propietario.', 'Verla', function () { ceVentana(k.aid, 'c', k.p.tid); }, 'vend']; } catch (e) { return s; }
  }; })(cptSigue);
  /* en la tasación: lo que se vendió desde que se hizo y todavía no está sumado */
  function ceDeTas(t) {
    var y = gGet('tasaciones', t.id) || t, f = String(y.creado || '').slice(0, 10), s = y.s || {}, V = {}; if (!f || haceD(f) < 2 || !(y.comps || []).length) return []; (y.comps || []).forEach(function (c) { V[c.key] = 1; });
    return tbuVend(y).filter(function (c) { return c.ven && !c.duda && !V[c.key] && c.fecha >= f; }).map(function (c) { return Object.assign({}, c.ven, { vi: c.fecha, km: s.lat != null && c.lat ? cpKm([+s.lat, +s.lng], [c.lat, c.lng]) : null }); }).sort(function (a, b) { return a.f < b.f ? 1 : -1; }).slice(0, 6);
  }
  function ceNota(t) {
    var R = ceDeTas(t), o = R[0], al; if (!o) return null; al = o.op === 'a';
    return el('div', { class: 'banner-lite ce-b' }, icon('vend', 18), el('span', { text: 'Desde que la hiciste se ' + (R.length === 1 ? (al ? 'alquiló' : 'vendió') + ' una parecida cerca: ' + (ceCalle(o) ? ceCalle(o) + ', en ' : 'en ') + posPl(o.p, o.m) + '.' : (al ? 'alquilaron ' : 'vendieron ') + R.length + ' parecidas cerca.') }), el('button', { type: 'button', class: 'btn sm-btn', text: R.length === 1 ? 'Verla' : 'Verlas', onclick: function () { ceVentana(t.ase || '', 't', t.id, R); } }));
  }
  function ceNotaVa(t, sel) { try { var h = document.querySelector('#gpBody ' + sel), v = document.querySelector('#gpBody .ce-b'), n; if (v) v.remove(); n = h && ceNota(t); if (n) h.before(n); } catch (e) { console.error('Lo vendido desde la tasación', e); } }
  tasComp = (function (o) { return function (t) { var r = o.apply(this, arguments); ceNotaVa(t, '.tbu'); return r; }; })(tasComp);
  tasRes = (function (o) { return function (t) { var r = o.apply(this, arguments), loc = (t.s || {}).loc; ceNotaVa(t, '.g-pane .kpis'); if (loc && !venClaves(loc).every(function (k) { return VEN.Z[k]; })) venListo(loc).then(function () { if (gOpen && gOpen.t === 'tas' && gOpen.id === t.id && gOpen.tab === 'res') ceNotaVa(t, '.g-pane .kpis'); }); return r; }; })(tasRes);
  AV_ASE.push(['ven', 'Ventas parecidas cerca de tus propiedades y de tus tasaciones']);
  pushIr = (function (o) { return function (u) { if (u === 'ven' && window.ASE_MODE) { try { closeModal(null); } catch (e) {} diaIr('resumen')(); return; } return o.apply(this, arguments); }; })(pushIr);
  /* en el usuario de práctica, con las ventas inventadas de la zona */
  async function ceDemo(aid) {
    var j = { c: {}, t: {} }, P = capsDe(aid).filter(function (p) { return p.tid && cpOp(p) && !rsvHay(p); }), n = 0, i, S, L; for (i = 0; i < P.length && n < 2; i++) { S = cpDeCap(P[i]); if (!S) continue; await venListo(P[i].loc); L = venCerca(S, P[i].loc).slice(0, n ? 1 : 2); if (L.length) { j.c[P[i].tid] = L.map(function (x, k) { return Object.assign({}, x.o, { vi: addDaysStr(todayStr(), -1 - k), km: x.km == null ? 0.4 + k * 0.5 : x.km, eq: x.eq }); }); n++; } }
    L = G.tasaciones.filter(function (t) { return t.ase === aid && (t.comps || []).length && (t.s || {}).loc && ceSigue(t); })[0]; if (L) { await venListo(L.s.loc); S = tbuVend(L).filter(function (c) { return c.ven && !c.duda; })[0]; var hh = cpHom(+L.s.m2c || 0, +L.s.m2t || 0, false); if (S) j.t[L.id] = [Object.assign({}, S.ven, { vi: addDaysStr(todayStr(), -1), km: 0.4, eq: S.ven.h && hh ? Math.round(S.ven.p / S.ven.h * hh) : null })]; } CER[aid] = { h: new Date().toISOString(), c: j.c, t: j.t }; cpRepinta();
  }
