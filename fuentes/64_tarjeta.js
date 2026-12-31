
  /* ===================== Las captaciones del asesor, en tarjetas =====================
     Cada una contesta tres cosas de un vistazo: cuánto vale y cuánto le deja, por dónde va de los portales a la reserva, y qué conviene hacer ahora.
     Lo de todos los días queda a la vista y con su nombre; el resto, en «Más». Con muchas propiedades se puede ver en lista.
     El tono es de ayuda, nunca de reto: sin rojos ni carteles de alarma. Lo concreto (una consulta, una visita para contar) se nombra; lo demás es una sugerencia, adentro de la tarjeta. */
  ICONS.idea = '<path d="M9 18h6"/><path d="M10 21.5h4"/><path d="M15.1 14.5c.2-1 .7-1.7 1.4-2.5A6 6 0 1 0 6 8c0 1.3.6 2.9 1.5 4 .8.8 1.2 1.5 1.4 2.5"/>';
  var CPT_E = { ok: 'Anda bien', nue: 'Recién publicada', res: 'Reservada' }, CPT_F = { f: '', v: lsGet('juntos-cpt') || '' };
  /* Tokko da la miniatura; en el celular la foto va a todo el ancho y se pide la grande */
  function cptFotoGr(u) { var m = /^(https:\/\/static\.tokkobroker\.com\/)thumbs\/(.+)_t(?:h|hu|hum|humb)?\.(jpe?g|png|webp)$/i.exec(u || ''); return m ? m[1] + 'pictures/' + m[2] + '.' + m[3] : ''; }
  function cptFoto(u, gr) {
    if (!u) return icon('home', 34); var g = gr && cptFotoGr(u), im = el('img', { src: g || u, alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' });
    im.addEventListener('error', function () { if (g && im.src !== u) { g = ''; im.src = u; } else im.replaceWith(icon('home', 34)); }); return im;
  }
  function cptOps(p) { return (p.ops || []).filter(function (o) { return +o.precio; }); }
  function cptPrecio(o) { return [money(o.precio, o.mon), /alq/i.test(o.op) && !/temp/i.test(o.op) ? el('small', { text: ' por mes' }) : null]; }
  function cptSub(p) { var m2 = capM2(p); return [[p.tipo, p.loc ? 'en ' + p.loc : ''].filter(Boolean).join(' '), +p.amb ? (+p.amb === 1 ? '1 ambiente' : p.amb + ' ambientes') : '', m2 ? fmtN(m2) + ' m²' : ''].filter(Boolean).join(' · '); }

  /* todo lo que dice la tarjeta, calculado una vez */
  function cptDe(p) {
    var M = window.ASE_MODE, aid = M.asesorId, c = ngCap(p, aid), hoy = new Date(), V = visDe(aid, p.tid), S = {}, u = rsvPend(p); c.W.forEach(function (w) { S[w[2]] = w; });
    var k = { p: p, aid: aid, c: c, S: S, x: autTx(aid, p), V: V, u: u, rv: rsvHay(p) ? 'si' : u ? 'ped' : '', ab: edAbierto(p.tid), D: invAseOn() && p.tid ? invDe(aid, p, invCache(aid)) : null };
    k.prox = V.filter(function (v) { return visPend(v) && visCuando(v) >= hoy; }).sort(function (a, b) { return visCuando(a) - visCuando(b); })[0] || null; k.cont = V.filter(function (v) { return visPend(v) && visCuando(v) < hoy; })[0] || null;
    k.nue = consDeAse(aid).filter(function (y) { return +y.tid === +p.tid && segNueva(y); }); k.e = k.rv ? 'res' : k.x.k === 'late' ? 'mal' : c.e === 'ok' && c.o.dias < 7 ? 'nue' : c.e; k.s = cptSigue(k); return k;
  }
  /* lo que conviene hacer ahora: uno solo, el más importante. [clase, qué pasa, botón, qué hace, ícono, en corto para la lista] */
  function cptSigue(k) {
    var p = k.p, aid = k.aid, S = k.S, x = k.x, o = k.c.o, v = k.prox, n = k.nue.length, inf = function () { infForm(aid, p); }, aut = function () { vtoForm(aid, p); }, u = infUlt(aid, p.tid), d = u ? haceD(u) : o.dias, q = v && dayDiff(v.fecha), vd = v ? cap(relElDia(v.fecha)) + ' a las ' + v.hora + ' la visita ' + visQuien(v) + '.' : '', ver = function () { visLista(aid, p); };
    if (k.rv) return ['res', k.rv === 'si' ? 'La oficina ya cargó la reserva.' : k.u.ya ? 'La oficina tiene el aviso y va a cargar los datos.' : 'Está saliendo de los portales.', k.rv === 'si' ? 'Ver la operación' : '', diaIr('ops'), 'check'];
    if (n) return ['hace', n === 1 ? consNombre(k.nue[0]).replace(/^Sin nombre$/, 'Una persona') + ' preguntó por esta propiedad.' : n + ' personas preguntaron por esta propiedad.', 'Responder', function () { consVer(p.tid); }, 'chat', n === 1 ? 'Una consulta por responder' : n + ' consultas por responder'];
    if (k.cont) return ['hace', '¿Cómo salió la visita de ' + visQuien(k.cont) + '?', 'Contar', function () { visRes(k.cont); }, 'calendar', 'Una visita para contar'];
    if (v && q <= 1) return ['hace', vd, 'Ver la visita', ver, 'calendar', 'Visita ' + relElDia(v.fecha) + ' a las ' + v.hora];
    if (x.k === 'late') return ['hace', 'La autorización ' + x.v.charAt(0).toLowerCase() + x.v.slice(1) + '. Cuando la renueves, poné la fecha nueva.', 'Poner la fecha', aut, 'papel', 'Autorización para renovar'];
    if (S.con) return ['idea', 'Con el informe podés mostrarle al propietario cómo viene y conversar el precio.', 'Preparar el informe', inf];
    if (x.falta) return ['idea', 'Si cargás la fecha de la autorización, te avisamos antes de que venza.', 'Cargarla', aut, 'papel'];
    if (S.vis) return ['idea', 'Ya tenés opiniones de las visitas. Sirven para contarle al propietario cómo ven el precio.', 'Preparar el informe', inf];
    if (S.zon) return ['idea', 'El informe compara el precio con los de la zona. Ayuda a conversarlo con el propietario.', 'Preparar el informe', inf];
    if (d >= 15) return ['idea', u ? 'Buen momento para contarle al propietario cómo viene. El último informe fue hace ' + d + ' días.' : 'Contale al propietario cómo viene: el informe se arma solo.', 'Hacer el informe', inf];
    if (S.ver) return ['idea', 'Otra foto de portada' + (desAseOn() ? ' o un destacado' : '') + ' puede sumarle vistas.', 'Cambiar la portada', function () { edAbrir(p.tid, 'fot'); }];
    if (S.pre) return ['idea', 'Hace ' + k.c.sinP + ' días que tiene el mismo precio. El informe ayuda a conversarlo con el propietario.', 'Preparar el informe', inf];
    if (x.k === 'warn') return ['idea', 'La autorización ' + x.v.charAt(0).toLowerCase() + x.v.slice(1) + '. Si la renuevan, poné la fecha nueva.', 'Poner la fecha', aut, 'papel'];
    if (v) return ['hace', vd, 'Ver la visita', ver, 'calendar', 'Visita ' + relElDia(v.fecha)];
    return o.dias < 7 ? ['ok', 'Recién publicada: contale a tu gente que la tenés.', 'Compartirla', function () { cptComparte(p); }, 'share'] : ['ok', 'Viene bien. Compartila para sumar más consultas.', 'Compartirla', function () { cptComparte(p); }, 'share'];
  }
  var CPT_O = { hace: 0, idea: 1, ok: 1, res: 2 };

  /* compartirla: en el celular, con lo que tenga el teléfono; en la computadora, el mensaje listo */
  function cptTexto(p) { return opoTxProp(p).replace(/^• /, ''); }
  async function cptComparte(p) {
    var tx = cptTexto(p); if (navigator.share && esMovil()) { try { await navigator.share({ text: tx }); } catch (e) { if (e && e.name !== 'AbortError') copyText(tx); } return; }
    var ta = relAlto(el('textarea', { rows: 6, 'aria-label': 'Mensaje' })); ta.value = 'Hola. Te paso esta propiedad:\n\n' + tx;
    showModal('Compartir ' + dirCorta(p.dir || p.titulo || ''), relQuieto(el('div', { class: 'field' }, ta, el('p', { class: 'sm', text: p.url ? 'El link abre la ficha con las fotos y tus datos.' : 'Todavía no tiene link: sale solo el texto.' }), relListo() && relTodos().length ? el('button', { type: 'button', class: 'linkbtn', text: 'Mandarla a mi base de relaciones', onclick: function () { closeModal(null); setTimeout(function () { relNueva('pro', null, p.tid); }, 0); } }) : null)), [
      p.url ? el('button', { type: 'button', class: 'btn ghost', text: 'Copiar el link', onclick: function () { copyText(p.url); } }) : null, el('button', { type: 'button', class: 'btn', text: 'Copiar el mensaje', onclick: function () { copyText(ta.value); } }),
      el('a', { class: 'btn primary', href: '#', target: '_blank', rel: 'noopener', onclick: function (e) { e.currentTarget.setAttribute('href', 'https://wa.me/?text=' + encodeURIComponent(ta.value)); } }, icon('chat', 17), 'WhatsApp')].filter(Boolean));
  }

  /* las cuatro paradas, de los portales a la reserva. Se pintan las que ya tienen movimiento */
  function cptParada(cl, n, t, s, ti, fn) { return el('button', { type: 'button', class: 'cpt-p ' + cl, title: ti, onclick: fn }, el('b', { text: n }), el('span', { text: t }), s ? el('span', { class: 's', text: s }) : null); }
  function cptCamino(k) {
    var p = k.p, o = k.c.o, H = k.c.H, st = o.s && o.s.d, gus = H.filter(function (v) { return v.res === 'int'; }).length, of = H.filter(function (v) { return /^ofert/.test(v.res); }).length, li = k.c.listo, vivo = aseLive();
    return el('div', { class: 'cpt-r', role: 'group', 'aria-label': 'Cómo viene' },
      cptParada(o.vistas ? 'ya' : '', o.vistas ? fmtN(o.vistas) : '–', o.vistas === 1 ? 'vista' : 'vistas', o.vistas ? (st && st[1] ? '+' + fmtN(st[1]) + (st[0] === 1 ? ' desde ayer' : ' en ' + st[0] + ' días') : 'en portales') : 'sin datos aún', 'Ver las estadísticas de los portales', function () { gE.q = dirCorta(p.dir || p.titulo || '').split(' · ')[0]; gE.d = gE.op = ''; diaIr('con', 'est')(); }),
      cptParada(o.cT ? 'ya' : '', li ? fmtN(o.cT) : '–', o.cT === 1 ? 'consulta' : 'consultas', !li || !o.cT ? '' : o.c30 === o.cT ? 'en ' + autN(Math.max(1, Math.min(30, o.dias))) : o.c30 ? o.c30 + ' en 30 días' : 'última, hace ' + autN(k.c.sinC), 'Ver las consultas', function () { consVer(p.tid); }),
      cptParada(H.length ? 'ya' : '', String(H.length), H.length === 1 ? 'visita' : 'visitas', of ? (of === 1 ? 'una va a ofertar' : of + ' van a ofertar') : k.prox ? 'hay una agendada' : k.c.caro ? (k.c.caro === 1 ? 'a una le pareció cara' : 'a ' + k.c.caro + ' les pareció cara') : gus ? (gus === 1 ? 'a una le gustó' : 'a ' + gus + ' les gustó') : '', k.V.length ? 'Ver las visitas' : 'Agendar o anotar una visita', function () { if (k.V.length) visLista(k.aid, p); else visForm(k.aid, null, { tid: p.tid, prop: dirCorta(p.dir || p.titulo || '') }); }),
      k.rv ? el('span', { class: 'cpt-p ya fin' }, el('b', {}, icon('check', 21)), el('span', { text: 'Reservada' })) : edPuede(p) && !(k.ab && +k.ab.est === 4) ? el('button', { type: 'button', class: 'cpt-p fin', title: 'Sale de los portales y la oficina recibe el aviso', onclick: function () { rsvForm(p); } }, el('b', {}, icon('flag', 21)), el('span', { text: 'Reserva' }), el('span', { class: 's lk', text: 'Avisar' })) : el('span', { class: 'cpt-p fin' }, el('b', {}, icon('flag', 21)), el('span', { text: 'Reserva' })));
  }
  /* el precio, contra la zona, y lo que le deja al asesor */
  function cptValor(k) {
    var p = k.p, c = k.c, O = cptOps(p), D = k.D, al = !c.v, z = c.dz, pr0 = capPrecioUSD(p, true), pr1 = capPrecioUSD(p), mov = pr0 && pr1 && Math.abs(pr1 - pr0) > 1 ? (pr1 < pr0 ? 'Bajó ' : 'Subió ') + pctTxt(Math.abs(pr1 / pr0 - 1), 0) + ' desde ' + usd(pr0) : '';
    var zt = z == null ? '' : Math.abs(z) < 0.03 ? 'en el promedio de la zona' : ngPct(z) + (z > 0 ? ' más que ' : ' menos que ') + (c.zp ? 'el promedio ' + c.zp.en : 'las parecidas de la zona');
    return el('div', { class: 'cpt-v' }, el('div', { class: 'cpt-pr' }, O.length ? O.map(function (o, i) { return el('b', { class: i ? 'dos' : '' }, O.length > 1 ? el('small', { text: /alq/i.test(o.op) ? 'Alquiler ' : 'Venta ' }) : null, cptPrecio(o)); }) : el('b', { text: 'Sin precio' })), !al && c.um ? el('span', { class: 'sm' }, usd(Math.round(c.um)) + ' el m²', zt ? el('span', { text: ', ' + zt }) : null) : al && O.length === 1 && capM2(p) && +O[0].precio ? el('span', { class: 'sm', text: money(Math.round(O[0].precio / capM2(p)), O[0].mon) + ' el m²' }) : null, mov ? el('span', { class: 'sm', text: mov }) : null,
      D && (D.com || D.min) ? el('button', { type: 'button', class: 'cpt-g', title: 'Ver el detalle de tus horas y tus gastos', onclick: function () { invAbre(k.aid, p); } }, D.com && !al ? el('span', {}, el('span', { text: 'Si se vende, cobrás' }), el('b', { text: usd(Math.round(D.com)) })) : null, D.dos && !al ? el('span', {}, el('span', { text: 'Con comprador tuyo' }), el('b', { text: usd(Math.round(D.dos)) })) : null, el('span', { class: 'i' }, el('span', { text: 'Le dedicaste' }), el('b', { text: invFrase(D) }))) : null);
  }
  function cptAc(ic, t, fn, cl, ch) { return el('button', { type: 'button', class: 'cpt-b ' + (cl || ''), onclick: fn }, icon(ic, 18), el('span', { class: ch ? 'l' : null, text: t }), ch ? el('span', { class: 'c', 'aria-hidden': 'true', text: ch }) : null); }
  function cptMas(k) {
    var p = k.p, aid = k.aid, x = k.x, pe = desAseOn() ? desPide(p.tid)[0] : null, D = desAseOn() ? desTodo(p) : [], ed = edPuede(p) && !k.rv && !(k.ab && +k.ab.est === 4);
    return [p.url ? { label: 'Ver el aviso', fn: function () { window.open(p.url, '_blank', 'noopener'); } } : null, docAseOn() ? { label: 'Documentos', fn: function () { docDeProp(p); } } : null, aseLive() ? { label: x.falta ? 'Cargar la autorización' : 'Cambiar las fechas de la autorización', fn: function () { vtoForm(aid, p); } } : null,
      desAseOn() ? { label: pe ? 'Ver el pedido de destacado' : D.length ? 'Cambiar el destacado' : 'Destacarla en los portales', fn: function () { desForm(p); } } : null, relListo() && relTodos().length ? { label: 'Mandarla a mi base', fn: function () { relNueva('pro', null, p.tid); } } : null, k.D ? { label: 'Mis horas y gastos', fn: function () { invAbre(aid, p); } } : null,
      ed ? { sep: true } : null, ed ? { label: 'Avisar que se reservó', fn: function () { rsvForm(p); } } : null, ed ? { label: 'Dar de baja', danger: true, fn: function () { edBaja(p); } } : null].filter(Boolean);
  }
  function cptPie(k) {
    var p = k.p, aid = k.aid, m = cptAc('dots', 'Más', null, 'cpt-mas'); m.setAttribute('aria-haspopup', 'menu'); m.setAttribute('aria-label', 'Otras opciones de ' + dirCorta(p.dir || p.titulo || '')); m.addEventListener('click', function () { openMenu(m, cptMas(k)); });
    return el('div', { class: 'cpt-a' }, k.rv ? null : cptAc('calendar', 'Agendar visita', function () { visForm(aid, null, { tid: p.tid, prop: dirCorta(p.dir || p.titulo || '') }); }), cptAc('send', 'Informe al propietario', function () { infForm(aid, p); }), k.rv ? null : cptAc('share', 'Compartir', function () { cptComparte(p); }), edPuede(p) ? cptAc('edit', 'Cambiar precio o datos', function () { edAbrir(p.tid); }, '', 'Cambiar datos') : null, m);
  }
  function cptTags(k, vj) {
    var p = k.p, T = [], D = desAseOn() ? desTodo(p) : [], pe = desAseOn() ? desPide(p.tid)[0] : null, d = capDupMap()[p.id], av = avPill(p), ch = vj && vj.querySelector('.ed-chip');
    D.forEach(function (x) { T.push(el('span', { class: 'tag ' + (desFin(x) <= 5 ? 'warn' : 'soon') }, icon('star', 12), desTx(x) + (x.hasta ? ' hasta el ' + dmy(x.hasta).slice(0, 5) : ''))); }); if (pe) T.push(el('span', { class: 'tag muted', text: pe.tipo === 'nuevo' ? 'Destacado pedido' : 'Pedido a la oficina' }));
    if (d) T.push(el('span', { class: 'tag muted', text: d.main === p.id ? 'Publicada ' + d.all.length + ' veces' : 'Aviso repetido' })); if (av) T.push(av); if (ch) T.push(ch); return T.length ? el('div', { class: 'cpt-t' }, T) : null;
  }
  /* la autorización, con la cuenta regresiva: los propietarios lo preguntan. No va en el informe. El detalle está al pasar el mouse y en «Más» */
  function cptAut(x) { var a = x.a; if (x.falta || a.v === 'no' || !a.v) return x.v; var q = dayDiff(a.v), f = autCorta(a.v); return 'Autorización: ' + (q > 0 ? (q === 1 ? 'queda 1 día' : 'quedan ' + q + ' días') + '. ' + (a.r ? 'Se renueva' : 'Vence') + ' el ' + f : q ? 'venció el ' + f + ', hace ' + autN(-q) : (a.r ? 'se renueva' : 'vence') + ' hoy'); }
  function capTarjeta(p, vj) {
    var k = cptDe(p), n = dirCorta(p.dir || p.titulo || 'Sin dirección'), s = k.s, x = k.x, av = vj && vj.querySelector('.g-av'), li = cptLista(), cl = 'cpt e-' + k.e + (li ? ' li' : '');
    var fo = el('div', { class: 'cpt-f' }, cptFoto(p.foto, !li && window.matchMedia('(max-width: 699px)').matches), CPT_E[k.e] && !(li && k.e === 'ok') ? el('span', { class: 'cpt-e', text: CPT_E[k.e] }) : null, k.x.n != null ? el('span', { class: 'cpt-d', title: x.t, text: x.n ? autN(x.n) : 'desde hoy' }) : null);
    var no = el('div', { class: 'cpt-n' }, el('h4', { text: n }), el('span', { class: 'sm' }, cptSub(p), p.ref && p.ref.length < 15 ? el('span', { class: 'cpt-ref', text: ' · ' + p.ref }) : null), cptTags(k, vj));
    var sg = el('div', { class: 'cpt-s ' + s[0] }, el('i', {}, icon(s[4] || 'idea', 16)), el('span', { text: s[1] }), s[2] && (aseLive() || s[2] === 'Ver la operación') ? el('button', { type: 'button', class: 'btn sm-btn' + (s[2] === 'Responder' ? ' primary' : ''), text: s[2], onclick: s[3] }) : null);
    var au = el(aseLive() ? 'button' : 'span', { type: aseLive() ? 'button' : null, class: 'cpt-au ' + (x.k || (x.falta ? 'falta' : '')), title: x.v + '. ' + x.t, onclick: aseLive() ? function () { vtoForm(k.aid, p); } : null }, icon('papel', 15), el('span', { text: cptAut(x) }));
    var c = el('article', { class: cl, 'data-tid': p.tid || null, 'data-e': k.e }, fo, el('div', { class: 'cpt-m' }, no, cptCamino(k)), cptValor(k), li ? cptCorto(k) : null, sg, el('div', { class: 'cpt-z' }, cptPie(k), au), av || null); c.__s = CPT_O[s[0]]; if (li) cptPlega(c); return c;
  }
  /* en lista: cómo viene, en números. Si hay algo concreto para hacer, un renglón más */
  function cptCorto(k) {
    var o = k.c.o, h = k.c.H.length, N = [o.vistas ? fmtN(o.vistas) + (o.vistas === 1 ? ' vista' : ' vistas') : '', k.c.listo && o.cT ? o.cT + (o.cT === 1 ? ' consulta' : ' consultas') : '', h ? h + (h === 1 ? ' visita' : ' visitas') : ''].filter(Boolean), t = k.s[5];
    return el('div', { class: 'cpt-li' }, el('span', { text: k.rv ? 'La oficina se ocupa de la reserva' : N.join(' · ') || 'Publicada hace ' + autN(Math.max(1, o.dias)) }), t ? el('span', { class: 't' }, icon(k.s[4], 14), t) : null);
  }
  /* en lista, cada renglón se abre en su tarjeta */
  function cptPlega(c) {
    var b = el('button', { type: 'button', class: 'cpt-ab', 'aria-expanded': 'false', 'aria-label': 'Ver todo de ' + c.querySelector('h4').textContent }, icon('chev', 18)); function va() { var on = c.classList.toggle('on'); b.setAttribute('aria-expanded', String(on)); }
    b.addEventListener('click', function (e) { e.stopPropagation(); va(); }); c.append(b); c.addEventListener('click', function (e) { if (!c.classList.contains('on') && !e.target.closest('button, a')) va(); });
  }
  function cptLista() { return CPT_F.v === 'li' || (!CPT_F.v && CPT_F.n > 12); }

  /* las que ya no están publicadas: un renglón, con lo que pasó. Los botones y los movimientos son los de siempre */
  function capRenglon(p, vj) {
    var aid = window.ASE_MODE.asesorId, dd = capDiasOk(p), pl = capResPill(p), B = [], D = invAseOn() && p.tid && invCie(aid, p) ? invDe(aid, p, invCache(aid)) : null, inv = vj.querySelector('.inv-b'), mv = vj.querySelector('details.rsv-h'), x = [dd != null ? 'Estuvo ' + autN(dd) + ' publicada' : '', p.baja ? (dd != null ? 'hasta el ' : capAprox(p) ? 'Baja hacia el ' : 'Baja el ') + dmy(p.baja) : ''].filter(Boolean).join(', ');
    if (pl && pl.classList) { pl.classList.remove('late', 'warn'); if (!/\b(ok|soon)\b/.test(pl.className)) pl.classList.add('muted'); } vj.querySelectorAll('.ed-acts button, .rsv-c').forEach(function (b) { b.className = 'btn sm-btn'; B.push(b); }); var e = vj.querySelector('.rsv-e'), ch = vj.querySelector('.ed-chip'); if (inv) { inv.className = 'linkbtn'; inv.textContent = 'Le dedicaste ' + (D ? invFrase(D) : inv.textContent.replace(/^Invertiste /, '')); }
    return el('article', { class: 'cpt-h', 'data-tid': p.tid || null }, el('div', { class: 'cpt-f' }, cptFoto(p.foto)), el('div', { class: 'cpt-n' }, el('h4', {}, dirCorta(p.dir || p.titulo || 'Sin dirección'), pl ? ' ' : null, pl), el('span', { class: 'sm', text: [cptSub(p), x].filter(Boolean).join(' · ') }), e, ch, inv, mv), el('div', { class: 'cpt-pr' }, cptOps(p).slice(0, 2).map(function (o) { return el('b', {}, cptPrecio(o)); }), D && D.com ? el('span', { class: 'sm', text: 'Te dejó ' + usd(Math.round(D.com)) }) : null), B.length ? el('div', { class: 'cpt-hb' }, B) : null);
  }
  capRow = (function (o) { return function (p) {
    var n = o.apply(this, arguments); if (!window.ASE_MODE || !n || !n.querySelector) return n;
    try { return p.estado === 'baja' ? capRenglon(p, n) : capTarjeta(p, n); } catch (e) { console.error('Tarjeta', e); return n; }
  }; })(capRow);

  /* el encabezado: cuántas, cuánto suman y cuánto le dejan. Primero las que tienen algo para hacer */
  var CPT_CH = [['', 'Todas', function () { return true; }], ['ate', 'Con algo para hacer', function (c) { return c.__s === 0; }], ['bien', 'Andan bien', function (c) { return /^(ok|nue)$/.test(c.dataset.e); }], ['v', 'Venta', function (c, p) { return !!capVenta(p); }], ['a', 'Alquiler', function (c, p) { return !capVenta(p); }]];
  function cptCab(a, S) {
    var act = capUnicas(aseCapList(a).filter(function (p) { return p.estado !== 'baja'; })), V = act.filter(capVenta), us = V.reduce(function (t, p) { var v = capVenta(p); return t + toUSD(v.precio || 0, v.mon); }, 0), al = act.length - V.length, li = S.querySelector('.g-cap-list'), C = li ? Array.prototype.slice.call(li.children).filter(function (c) { return c.classList.contains('cpt'); }) : [];
    var com = invAseOn() ? V.reduce(function (t, p) { return t + (p.tid ? invDe(a.id, p, invCache(a.id)).com : 0); }, 0) : 0, H = [el('div', { class: 'cpt-ct' }, el('h3', { text: act.length === 1 ? 'Tu propiedad publicada' : 'Tus propiedades publicadas' }), C.length > 3 ? el('div', { class: 'seg cpt-sg', role: 'group', 'aria-label': 'Cómo verlas' }, [['ta', 'Tarjetas'], ['li', 'Lista']].map(function (x) { var on = cptLista() === (x[0] === 'li'); return el('button', { type: 'button', class: 'st' + (on ? ' on' : ''), 'aria-pressed': String(on), text: x[1], onclick: function () { CPT_F.v = x[0]; lsSet('juntos-cpt', x[0]); gFill(); } }); })) : null)];
    if (act.length) H.push(el('p', { class: 'cpt-ca' }, V.length ? (V.length === 1 ? 'Una en venta, por ' : V.length + ' en venta, por ') : '', V.length ? el('b', { text: usd(us) }) : null, al ? (V.length ? ', y ' : '') + (al === 1 ? 'una en alquiler' : al + ' en alquiler') : '', '. ', com ? (V.length === 1 ? 'Si se vende, cobrás ' : 'Si se venden todas, cobrás ') : null, com ? el('b', { text: usd(Math.round(com)) }) : null, com ? '.' : null));
    if (C.length) {
      var N = CPT_CH.map(function (x) { return C.filter(function (c) { return x[2](c, capPorTid(c.dataset.tid) || {}); }).length; }), f = CPT_CH.filter(function (x, i) { return x[0] === CPT_F.f && N[i]; })[0] || CPT_CH[0]; if (C.length > 2) H.push(el('div', { class: 'onb-chips', role: 'group', 'aria-label': 'Filtrar' }, CPT_CH.map(function (x, i) { return !N[i] || (i && N[i] === C.length) ? null : el('button', { type: 'button', class: 'chip' + (f === x ? ' on' : ''), 'aria-pressed': String(f === x), onclick: function () { CPT_F.f = x[0]; gFill(); } }, x[1], el('span', { class: 'n', text: N[i] })); })));
      C.map(function (c, i) { return [c.__s, i, c]; }).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; }).forEach(function (x) { li.append(x[2]); x[2].hidden = !f[2](x[2], capPorTid(x[2].dataset.tid) || {}); });
    } return el('header', { class: 'cpt-c' }, H);
  }
  aseCapTab = (function (o) { return function (a) {
    if (window.ASE_MODE) CPT_F.n = aseCapList(a).filter(function (p) { return p.estado !== 'baja'; }).length; var r = o.apply(this, arguments); if (!window.ASE_MODE) return r;
    try { $('#gpBody').querySelectorAll('.g-pane > .g-sec').forEach(function (s) { var h = s.querySelector(':scope > .g-sec-h'); if (h && /^Publicadas en Tokko/.test(h.textContent)) { s.classList.add('cpt-sec'); h.replaceWith(cptCab(a, s)); } else if (h && /^(Reservadas|Historial) \(/.test(h.textContent)) { s.classList.add('cpt-sec'); h.className = 'cpt-h3'; h.textContent = h.textContent.replace(/^Historial/, 'Ya no están publicadas'); } }); var kp = $('#gpBody .g-pane > .kpis'); if (kp && kp.previousElementSibling) kp.before(el('h3', { class: 'cpt-h3', text: 'Los números' })); } catch (e) { console.error(e); } return r;
  }; })(aseCapTab);
  /* en el portal, la lectura de cada aviso va sin colores de alarma */
  estDiag = (function (o) { return function () { var r = o.apply(this, arguments); return window.ASE_MODE && /^(late|warn)$/.test(r[0]) ? ['muted', r[1], r[2]] : r; }; })(estDiag);
