  /* ===================== Oficina: un solo encabezado, la lista primero e Inicio por persona ===================== */
  ICONS.filter = '<path d="M4 6h16M7 12h10M10 18h4"/>';
  function esOfi() { return !window.ASE_MODE; }
  function soyRecep() { return typeof esRecep === 'function' && esRecep(); }
  function vista(v) { setView(v); }

  /* ----- encabezado: título, buscador y la acción principal, igual en todas las secciones ----- */
  function hdArma() {
    var top = $('#top'), tools = top && top.querySelector('.tools'); if (!top || top.querySelector('.hd-acts')) return;
    var bus = el('button', { type: 'button', class: 'hd-bus', id: 'hdBus', onclick: function () { openFinder(); } }, icon('search', 17), el('span', { text: 'Dirección, persona o teléfono' }), el('kbd', { text: 'Ctrl K' }));
    tools.prepend(bus); tools.append(el('div', { class: 'hd-acts' })); $('#hdBus').after($('#gsBtn'));
    var add = $('#add'); if (add) tools.append(add);
    var bar = el('div', { class: 'hd-bar', id: 'hdBar' }, [$('#q'), $('#whoSel'), $('#onlyInt')]); top.after(bar); var sb = $('#searchBtn'); if (sb) sb.remove();
    var b = top.querySelector('.brand'); if (b) b.append(el('p', { class: 'sub hd-sub', id: 'hdSub', hidden: true }));
    var ch = $('#openChat'); if (ch) { ch.classList.add('icon', 'hd-chat'); ch.setAttribute('aria-label', 'Preguntarle a la plataforma'); ch.setAttribute('title', 'Preguntarle a la plataforma'); ch.replaceChildren(icon('chat', 18)); $('#gsBtn').after(ch); }
  }
  function cabeza() {
    if (window.ASE_MODE) return; hdArma(); var top = $('#top'), ac = top.querySelector('.hd-acts'), pt = $('#pageTitle'), sub = $('#hdSub'), g = !!G_VIEWS[view], h = g ? document.querySelector('#gview > .g-head') : null;
    if (!g) { ac.replaceChildren(); sub.hidden = true; if (pt.__g) { pt.__g = 0; } return; }
    if (!h || h.__cab) return; h.__cab = 1;
    var t = h.querySelector('h2'), s = h.querySelector('.g-title .sm'), A = h.querySelector('.g-actions');
    if (esMovil()) { ac.replaceChildren(); sub.hidden = true; if (t) { pt.textContent = view === 'hoy' ? (function (t) { return t.charAt(0).toUpperCase() + t.slice(1); })(DIA_L[new Date().getDay()]) + ' ' + new Date().getDate() : String(t.firstChild ? t.firstChild.textContent : t.textContent); pt.__g = 1; } h.classList.toggle('sin-acc', !(A && A.children.length)); return; }
    if (t) { pt.replaceChildren.apply(pt, Array.prototype.slice.call(t.childNodes)); pt.__g = 1; }
    sub.hidden = !s; if (s) sub.replaceChildren.apply(sub, Array.prototype.slice.call(s.childNodes)); ac.replaceChildren.apply(ac, A ? Array.prototype.slice.call(A.childNodes) : []); h.hidden = true;
  }
  /* mientras se arma la sección (y no la ficha de al lado) */
  var EN_VISTA = 0; gRenderView = (function (o) { return function () { EN_VISTA++; try { return o.apply(this, arguments); } finally { EN_VISTA--; } }; })(gRenderView);
  /* con un registro abierto al costado, la lista queda angosta: usa las mismas filas cortas del celular */
  function angosta() { var t = $('#top'); if (!t || window.ASE_MODE) return; var w = t.clientWidth; document.body.classList.toggle('gv-chica', window.innerWidth > 760 && w > 0 && w < 860); }
  try { if (window.ResizeObserver && $('#top')) new ResizeObserver(function () { angosta(); }).observe($('#top')); } catch (e) {}
  gRenderView = (function (o) { return function () { var r = o.apply(this, arguments); try { cabeza(); ofiNavSync(); filtArma($('#gview')); pestTodas(); if (!window.ASE_MODE) nadas($('#gview')); } catch (e) { console.error(e); } return r; }; })(gRenderView);
  /* un filtro o un orden vuelven a dibujar solo la sección: el título y los botones suben igual al encabezado, antes de que se vea */
  try { if (window.MutationObserver && $('#gview')) new MutationObserver(function () { if (window.ASE_MODE) return; var b = $('#gview'), h = b.querySelector(':scope > .g-head'); if (!h || h.__cab) return; try { cabeza(); filtArma(b); pestTodas(); nadas(b); } catch (e) { console.error(e); } }).observe($('#gview'), { childList: true }); } catch (e) {}
  function nadas(b) { b.querySelectorAll('td.sm').forEach(function (t) { if (/^[–—-]$/.test(t.textContent.trim())) t.classList.add('nada'); }); }
  render = (function (o) { return function () { var r = o.apply(this, arguments); try { cabeza(); ofiNavSync(); } catch (e) { console.error(e); } return r; }; })(render);

  openMenu = (function (o) { return function (anchor, items) {
    if (anchor && anchor.id === 'more') {
      var ges = canGestion(), A = ges ? [{ label: 'Pantalla para la reunión', fn: function () { reuPrep(); } }, { label: 'Noticias y datos del mercado', fn: function () { merVentana('not'); } }, { label: 'Placas para redes', fn: function () { redOfi(); } }, { label: 'Quién se ocupa de qué', fn: function () { hoyQuienForm(); } }, { label: 'Qué ven los asesores', fn: function () { verAse(); } }, { label: 'Link para pedir reseñas', fn: function () { resenaForm(); } }] : []; if (ges && view === 'cap') A.unshift({ label: 'Conexión con Tokko (solo lectura)', fn: capConfig }); if (ges && view === 'cap' && typeof usoEsDueno === 'function' && usoEsDueno() && !edPaseOn() && !(typeof robOn === 'function' && robOn())) A.push({ label: 'Pasar los cambios a Tokko con el favorito', fn: carPaseCambia });
      if (view === 'hoy') A.push({ label: 'Copiar el resumen del día', fn: function () { copyText(hoyResumen(hoyItems())); } }, { label: 'Mandar el resumen por mail', fn: function () { window.open('https://mail.google.com/mail/?view=cm&fs=1&su=' + encodeURIComponent('Resumen del día · ' + dmy(todayStr())) + '&body=' + encodeURIComponent(hoyResumen(hoyItems())), '_blank', 'noopener'); } });
      items = A.concat(A.length ? [{ sep: true }] : [], items.filter(function (x) { return view === 'tablero' || !/^(Resumen y estad|Ver (todos los|solo) )/.test(x.label || ''); }));
      /* las exportaciones y el respaldo van juntos, en una sola opción: con todo suelto la lista no entraba en el celular */
      var EX = items.filter(function (x) { return /^(Exportar |Guardar respaldo|Restaurar respaldo)/.test(x.label || ''); }), dn = anchor.firstElementChild || anchor; if (EX.length > 1) items = items.map(function (x) { return x === EX[0] ? { label: 'Exportar y respaldos…', fn: function () { openMenu(dn, EX); } } : EX.indexOf(x) > 0 ? null : x; }).filter(function (x, i, M) { return x && !(x.sep && (M.slice(0, i).filter(Boolean).pop() || { sep: 1 }).sep); });
    } return o.apply(this, [anchor, items].concat(Array.prototype.slice.call(arguments, 2)));
  }; })(openMenu);

  /* ----- barra de abajo en el celular de la oficina ----- */
  var OFI_NAV = ['hoy', 'res', 'cap', 'ase'], OFI_NAV_R = ['gua', 'lla', 'onb'];
  function ofiNavSync() {
    var n = document.getElementById('ofiNav'); if (window.ASE_MODE) { if (n) n.hidden = true; return; }
    if (!n) { n = el('nav', { id: 'ofiNav', class: 'ofi-nav', 'aria-label': 'Secciones principales' }); document.body.append(n); }
    n.hidden = false; var L = soyRecep() ? OFI_NAV_R : OFI_NAV, en = false;
    n.replaceChildren.apply(n, L.map(function (v) {
      var b = document.querySelector('#side .vbtn[data-v="' + v + '"]'); if (!b) return null; var on = view === v, bn = b.querySelector('.bn:not([hidden])'); en = en || on;
      return el('button', { type: 'button', class: on ? 'on' : '', 'aria-current': on ? 'page' : null, onclick: function () { try { closePanels(); } catch (e) {} b.click(); } }, b.querySelector('.ico') ? b.querySelector('.ico').cloneNode(true) : null, el('span', { text: b.querySelector('.vl').textContent }), bn && bn.textContent ? el('i', { class: 'av-badge', text: bn.textContent }) : null);
    }).filter(Boolean).concat([el('button', { type: 'button', class: en ? '' : 'on', onclick: function () { sideOpen(); } }, icon('menu', 20), el('span', { text: 'Más' }))]));
  }

  /* ----- pestañas y totales finitos ----- */
  function pest(L, on, fn) { return el('div', { class: 'pst', role: 'tablist' }, L.filter(Boolean).map(function (t) { return el('button', { type: 'button', role: 'tab', class: on === t[0] ? 'on' : '', 'aria-selected': String(on === t[0]), onclick: function () { fn(t[0]); } }, t[1], t[2] ? el('span', { class: 'n', text: String(t[2]) }) : null); })); }
  /* cuando no entran todas (en el celular, casi siempre), las que quedan afuera van en «Otras»: escondidas a la derecha no las encontraba nadie */
  function pestAjusta(d) {
    var B = Array.prototype.slice.call(d.querySelectorAll('[role=tab]')), o = d.querySelector('.pst-o'); if (o) o.remove(); d.classList.remove('ap'); B.forEach(function (b) { b.hidden = false; }); if (!d.clientWidth || d.scrollWidth <= d.clientWidth + 1) return;
    d.classList.add('ap'); if (d.scrollWidth <= d.clientWidth + 1) return;   /* más juntas y sin los totales, a veces entran */
    o = el('button', { type: 'button', class: 'pst-o', 'aria-haspopup': 'menu', onclick: function () { openMenu(o, F.map(function (b) { var n = b.querySelector('.n'); return { label: b.firstChild.textContent + (n && n.textContent !== '0' ? ' (' + n.textContent + ')' : ''), fn: function () { b.click(); } }; })); } }, 'Otras', icon('chev', 15)); d.append(o);
    var cs = getComputedStyle(d), g = parseFloat(cs.columnGap) || 0, W = d.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - o.offsetWidth, act = B.filter(function (b) { return b.classList.contains('on'); })[0], us = act ? act.offsetWidth + g : 0, lleno = false;
    var F = B.filter(function (b) { if (b === act) return false; var w = b.offsetWidth + g; if (lleno || us + w > W) { lleno = true; return true; } us += w; return false; }); F.forEach(function (b) { b.hidden = true; });
  }
  function pestTodas() { document.querySelectorAll('#gview .pst').forEach(pestAjusta); }
  (function () { var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(pestTodas, 150); }); try { document.fonts.ready.then(pestTodas); } catch (e) {} })();
  function tira(box) { var k = box.querySelector(':scope > .kpis'); if (k) k.classList.add('tira'); return k; }
  function chipAl(t, n, on, fn, tono) { return el('button', { type: 'button', class: 'chip al ' + (tono || 'w') + (on ? ' on' : ''), 'aria-pressed': String(!!on), onclick: fn }, t, n != null ? el('span', { class: 'n', text: String(n) }) : null); }
  /* en el celular: buscador y un botón «Filtros»; el resto se abre si hace falta */
  var filtAb = {};
  function filtArma(box) {
    if (window.ASE_MODE) return; box.querySelectorAll('.onb-tools.una').forEach(function (t) {
      var sr = t.querySelector('.g-search'); if (!sr || t.querySelector('.f-btn')) return; var C = sr.parentNode, X = Array.prototype.slice.call(C.children).filter(function (x) { return x !== sr && !x.classList.contains('onb-chips'); }); if (X.length < 2) return;
      var n = X.filter(function (x) { return x.tagName === 'SELECT' && x.selectedIndex > 0; }).length, k = view, b = el('button', { type: 'button', class: 'btn f-btn', 'aria-expanded': String(!!filtAb[k]), onclick: function () { filtAb[k] = !filtAb[k]; C.classList.toggle('f-ab', filtAb[k]); b.setAttribute('aria-expanded', String(filtAb[k])); } }, icon('filter', 16), n ? 'Filtros · ' + n : 'Filtros');
      C.classList.add('f-c'); C.classList.toggle('f-ab', !!filtAb[k]); X.forEach(function (x) { x.classList.add('f-x'); }); sr.after(b);
    });
  }
  function capCabeza(box) {
    var A = box.querySelector(':scope > .g-head .g-actions'); if (!A || window.ASE_MODE || !canGestion()) return; Array.prototype.slice.call(A.querySelectorAll('button')).forEach(function (b) { if (/ajustes|en esta compu/i.test(b.textContent)) b.remove(); else b.classList.remove('primary'); });
    A.append(el('button', { type: 'button', class: 'btn primary', onclick: function () { gF.capTab = 'carga'; carNueva(''); } }, icon('plus', 16), 'Cargar propiedad'));
  }
  function hijo(box, sel) { return box.querySelector(':scope > ' + sel); }

  renderRes = (function (o) { return function (box) {
    var r = o.apply(this, arguments);
    try {
      if (window.ASE_MODE || !hijo(box, '.g-table')) return r; var kp = tira(box), pj = hijo(box, '.g-proj'), ag = hijo(box, '.agenda'), rt = hijo(box, '.ret-vacio') || Array.prototype.slice.call(box.children).filter(function (x) { return x.querySelector && x.querySelector(':scope > .ret-list'); })[0], nr = G.retiros ? retAbiertos ? G.retiros.filter(retAbiertos).length : 0 : 0;
      var T = gF.resTab || 'lista', re = function () { gRenderView(); };
      kp.before(pest([['lista', 'Reservas'], pj ? ['proy', 'Lo que se va a cerrar'] : null, rt ? ['ret', 'Retiros y cambios', nr] : null], T, function (k) { gF.resTab = k; re(); }));
      if (nr && T === 'lista') { var rn = el('div', { class: 'banner-lite warn' }, el('span', { text: nr + (nr === 1 ? ' pedido de retiro para responder.' : ' pedidos de retiro para responder.') }), el('button', { type: 'button', class: 'btn sm-btn', text: 'Ver', onclick: function () { gF.resTab = 'ret'; re(); } })); kp.before(rn); }
      var lista = ['.kpis', '.agenda', '.onb-tools', '.banner-lite', '.g-table', '.leyenda'];
      if (T !== 'lista') lista.forEach(function (s) { box.querySelectorAll(':scope > ' + s).forEach(function (n) { n.hidden = true; }); });
      if (pj) pj.hidden = T !== 'proy'; if (rt) { rt.hidden = T !== 'ret'; if (rt.tagName === 'DETAILS') rt.open = true; }
      /* lo que hay que resolver: botones que muestran cuáles son */
      if (ag && T === 'lista') {
        var R = Array.prototype.slice.call(ag.querySelectorAll('.agenda-row')), C = el('div', { class: 'onb-chips al-f' });
        R.forEach(function (w) { var h = w.querySelector('h3').textContent, n = w.querySelectorAll('.agenda-item').length, mas = /\+(\d+) más/.exec(w.textContent); if (mas) n += +mas[1]; w.hidden = gF.resAl !== h; w.querySelector('h3').hidden = true; C.append(chipAl(h, n, gF.resAl === h, function () { gF.resAl = gF.resAl === h ? '' : h; re(); }, /asesor|devolver/i.test(h) ? 'r' : 'w')); });
        ag.classList.add('al-ag'); ag.querySelector('.g-h3').hidden = true; if (!R.some(function (w) { return !w.hidden; })) ag.hidden = true; ag.before(C);
      }
      var tl = hijo(box, '.onb-tools'); if (tl) tl.classList.add('una');
    } catch (e) { console.error(e); }
    return r;
  }; })(renderRes);

  renderCie = (function (o) { return function (box) {
    var r = o.apply(this, arguments);
    try {
      if (window.ASE_MODE || !hijo(box, '.g-table')) return r; var kp = hijo(box, '.kpis'), T = gF.cieTab || 'lista', me2 = hijo(box, '.g-months'), re = function () { gF.cieKeep = true; gRenderView(); };
      me2.before(pest([['lista', 'Operaciones'], ['num', 'Números']], T, function (k) { gF.cieTab = k; re(); }));
      var N = Array.prototype.slice.call(box.children).filter(function (x) { return x.matches('.g-tiempos, .g-proj, .g-card') || (x.tagName === 'DIV' && !x.className && x.querySelector(':scope > .g-card')); });
      var dt = hijo(box, '.g-per'); if (T === 'lista') { kp.classList.add('tira'); kp.querySelectorAll('.kpi').forEach(function (k) { if (/promedio|compartidas/i.test(k.textContent)) k.hidden = true; }); N.forEach(function (x) { x.hidden = true; }); var cm = hijo(box, '.cie-mes'); if (cm) cm.hidden = true; }
      else { ['.onb-tools', '.g-table', '.leyenda', '.cie-faltas', '.cie-blue-link'].forEach(function (s) { box.querySelectorAll(':scope > ' + s).forEach(function (n) { n.hidden = true; }); }); var tp = hijo(box, '.g-tiempos'); if (tp) kp.after(tp); }
      if (T === 'lista') {
        var bl = hijo(box, '.cie-blue-link'), fa = hijo(box, '.cie-faltas'), C = el('div', { class: 'onb-chips al-f' }), nb = bluePend().length, sq = cReal().filter(function (c) { return yearOf(c.fecha) === gF.cieY && !c.liquidado && !c.sinFirma; }).length, sd = alqSinDur().length;
        if (nb) C.append(chipAl('Sin cargar en BlueSoft', nb, gF.cieBlue, function () { gF.cieBlue = !gF.cieBlue; re(); }));
        if (fa) { Array.prototype.slice.call(fa.querySelectorAll('.chip')).forEach(function (c) { c.classList.add('al', 'w'); C.append(c); }); fa.remove(); } if (bl) bl.hidden = true;
        if (sq) C.append(chipAl('Falta liquidar', sq, gF.cieAl === 'liq', function () { gF.cieAl = gF.cieAl === 'liq' ? '' : 'liq'; re(); }));
        if (sd) C.append(chipAl('Alquileres sin duración', sd, false, function () { alqDurTodas(); }));
        if (C.children.length) kp.after(C);
        if (gF.cieAl === 'liq') box.querySelectorAll('.g-table .g-tr[data-focus]').forEach(function (n) { var c = gGet('cierres', n.getAttribute('data-focus').slice(4)); if (c && (c.liquidado || c.sinFirma)) n.hidden = true; });
        var tl = hijo(box, '.onb-tools'); if (tl) tl.classList.add('una'); if (dt) dt.hidden = false;
      }
    } catch (e) { console.error(e); }
    return r;
  }; })(renderCie);

  /* Captaciones: totales finitos, avisos que filtran y los gráficos en su pestaña */
  capTabsLista = (function (o) { return function () { var L = o.apply(this, arguments); L.push(['graf', 'Gráficos', null]); return L; }; })(capTabsLista);
  var CAP_AL = {
    adv: ['Con advertencia', 'r', function (p) { return avDe(p).length > 0; }],
    vto: ['Autorización por vencer', 'r', function (p) { var i = vtoInfo(capAse(p), p); return !!i && i.d <= 30; }],
    pre: ['Para revisar el precio', 'w', function (p) { return capSalud(p).some(function (s) { return s[0] === 'warn'; }); }],
    sin: ['Sin consultas en 30 días', 'w', function (p) { return (capAge(p) || 0) >= 30 && !consCuenta(consDeProp(p.tid), 30); }],
    ase: ['Sin asesor', 'r', function (p) { return !capAse(p) || capSinAse().indexOf(p) >= 0; }]
  };
  /* una fila por propiedad: foto, precio, cómo viene y lo que hay que mirar. Lo demás, en «…» */
  function capEstadoTag(p, o) {
    var av = avDe(p), i = vtoInfo(capAse(p), p), S = capSalud(p).filter(function (x) { return x[0] === 'warn'; }); if (av.length) return ['late', av.length > 1 ? av.length + ' advertencias' : 'Con advertencia', av.map(function (x) { return x.txt; }).join(' · ')]; if (i && i.d <= 15) return [i.d <= 5 ? 'late' : 'warn', i.txt]; if (S.length) return ['warn', S[S.length - 1][1]]; if (i && i.d <= 30) return ['warn', i.txt];
    return o.diag && o.diag[0] !== 'muted' ? [o.diag[0], o.diag[1]] : o.dias < 7 ? ['soon', 'Recién publicada'] : null;
  }
  /* «vieja» arma el renglón de antes, y hace falta solo al abrir los tres puntitos: de ahí salen dos de sus opciones */
  function capFila(p, vieja) {
    var aid = capAse(p), o = estDe(p), m2 = capM2(p), v = capVenta(p), t = capEstadoTag(p, o), pr0 = capPrecioUSD(p, true), pr1 = capPrecioUSD(p), baj = pr0 && pr1 && pr1 < pr0 * 0.995 ? 'Bajó ' + pctTxt(1 - pr1 / pr0, 0) : '', vs = visHechas(visDe('', p.tid)).length;
    return el('div', { class: 'cap-f', 'data-tid': p.tid }, mini(p.foto), el('div', { class: 'cap-m' }, el('b', { text: dirCorta(p.dir || p.titulo || 'Sin dirección') }), el('span', { class: 'sm', text: [p.tipo, p.loc, p.amb ? p.amb + ' amb.' : '', m2 ? m2 + ' m²' : ''].filter(Boolean).join(' · ') })),
      el('div', { class: 'cap-as' }, aid && gGet('asesores', aid) ? [aseAv(aid), el('span', { text: aseName(aid) })] : el('button', { type: 'button', class: 'chip al r', text: 'Sin asesor', onclick: function () { gC.sin = true; gF.capTab = 'cons'; gRenderView(); } })),
      el('div', { class: 'cap-pr' }, el('b', { text: capPrecioTxt(p).replace(/^(Venta|Alquiler) /, '') || '–' }), el('span', { class: 'sm', text: [v && m2 ? usd(toUSD(v.precio, v.mon) / m2) + '/m²' : !v ? 'por mes' : '', baj].filter(Boolean).join(' · ') })),
      el('div', { class: 'cap-co' }, el('span', {}, el('b', { text: String(o.c30) }), o.c30 === 1 ? ' consulta en 30 días' : ' consultas en 30 días'), el('span', { class: 'sm', text: [o.vistas ? fmtN(o.vistas) + ' vistas' : '', vs ? vs + (vs === 1 ? ' visita' : ' visitas') : '', o.dias + (o.dias === 1 ? ' día' : ' días')].filter(Boolean).join(' · ') })),
      el('div', { class: 'cap-t' }, t ? el('span', { class: 'tag ' + t[0], title: t[2] || t[1], text: t[1] }) : null, t && t[2] ? el('span', { class: 'sm cap-av', title: t[2], text: t[2] }) : null),
      el('div', { class: 'cap-b' }, el('button', { type: 'button', class: 'btn sm-btn', text: 'Abrir', onclick: function () { propVer(p); } }), moreBtn(function () { var B = Array.prototype.slice.call(vieja().querySelectorAll('button')), ca = B.filter(function (b) { return /^Cambiar/.test(b.textContent); })[0], au = B.filter(function (b) { return /Audiovisual/.test(b.textContent); })[0]; return [ca ? { label: 'Cambiar datos, precio o estado', fn: function () { ca.click(); } } : null, p.url ? { label: 'Ver el aviso', fn: function () { window.open(p.url, '_blank', 'noopener'); } } : null, { label: 'Ver sus consultas', fn: function () { consVer(p.tid); } }, p.estado !== 'baja' && !rsvVig(p) ? { label: rsvPend(p) ? 'Cargar los datos de la reserva' : 'Cargar una reserva', fn: function () { rsvCarga(p); } } : null, p.estado !== 'baja' && !rsvEsta(p) && !rsvEnCam(p) ? { label: 'Dar de baja', fn: function () { edBaja(p); } } : null, p.estado !== 'baja' ? { label: 'Documentos', fn: function () { docDeProp(p); } } : null, p.estado !== 'baja' ? { label: 'Destacar en los portales', fn: function () { desForm(p); } } : null, { label: 'Agregar una advertencia', fn: function () { showModal('Advertencia en ' + dirCorta(p.dir || ''), advForm(p.tid, function () { closeModal(true); }), [el('button', { type: 'button', class: 'btn ghost', text: 'Cerrar', onclick: function () { closeModal(null); } })]); } }, au ? { label: 'Producción audiovisual', fn: function () { au.click(); } } : null]; })));
  }
  var CAP_SOLO = null;
  capRow = (function (o) { return function (p) {
    if (CAP_SOLO && !CAP_SOLO(p)) return document.createTextNode('');   /* con una alerta elegida, los que no van ni se arman */
    var yo = this, A = arguments; function arma() { var n = o.apply(yo, A); try { n.setAttribute('data-tid', p.tid); var bt = n.querySelector('.g-cap-main > b'); if (bt && bt.firstChild && bt.firstChild.nodeType === 3) bt.firstChild.data = dirCorta(bt.firstChild.data); } catch (e) { console.error(e); } return n; }
    if (!window.ASE_MODE && canGestion() && p.estado !== 'baja' && view === 'cap' && EN_VISTA) try { return capFila(p, arma); } catch (e) { console.error(e); } return arma();
  }; })(capRow);
  renderCap = (function (o) { return function (box) {
    if (window.ASE_MODE) return o.apply(this, arguments);
    var T0 = gF.capTab || 'act', graf = T0 === 'graf', al = T0 === 'act' ? gF.capAl : '', keep = gF.capAll; if (graf) gF.capTab = 'act'; if (al) gF.capAll = true;
    CAP_SOLO = al && CAP_AL[al] ? CAP_AL[al][2] : null; var r; try { r = o.apply(this, arguments); } finally { CAP_SOLO = null; if (graf) gF.capTab = 'graf'; gF.capAll = keep; }
    try {
      capCabeza(box); var tb = box.querySelector(':scope > [role=tablist]'); if (!tb) return r; tb.classList.remove('onb-chips'); tb.classList.add('pst'); tb.querySelectorAll('.chip').forEach(function (b) { b.classList.remove('chip'); if (graf) { var on = /^Gráficos/.test(b.textContent); b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); } });
      setTimeout(function () { var b = tb.querySelector('.on'); if (b && tb.scrollWidth > tb.clientWidth + 2) tb.scrollLeft = Math.max(0, b.offsetLeft - tb.offsetLeft - (tb.clientWidth - b.offsetWidth) / 2); }, 0);
      if (T0 !== 'act' && !graf) return r; var kp = hijo(box, '.kpis'), ch = hijo(box, '.g-cap-ch'), rv = hijo(box, '.cap-rev'), av = Array.prototype.slice.call(box.querySelectorAll(':scope > section')).filter(function (s) { return /^Advertencias/i.test(s.textContent.trim()); })[0];
      if (graf) { Array.prototype.slice.call(box.children).forEach(function (x) { if (x !== tb && x !== kp && x !== ch && !x.classList.contains('g-head')) x.hidden = true; }); return r; }
      if (kp) { var va = kp.querySelector('.kpi'), all = G.captaciones, mk = todayStr().slice(0, 7), nk = el('div', { class: 'kpis tira' }, /listing/i.test((va || {}).textContent || '') ? va : null, kpi('Tomadas este mes', String(all.filter(function (p) { return String(p.alta || p.primeraVez).slice(0, 7) === mk; }).length)), kpi('Bajas del mes', String(all.filter(function (p) { return p.estado === 'baja' && !capAprox(p) && String(p.baja).slice(0, 7) === mk && capResultado(p) !== 'reservada'; }).length)), kpi('Consultas en 30 días', String(consCuenta(consAll(), 30)))); kp.replaceWith(nk); kp = nk; }
      if (ch) ch.hidden = true; if (rv) rv.hidden = true; if (av) av.hidden = al !== 'adv' && !gF.avOpen;
      var act = capUnicas(capAct()), C = el('div', { class: 'onb-chips al-f' }); Object.keys(CAP_AL).forEach(function (k) { var n = 0; try { n = act.filter(CAP_AL[k][2]).length; } catch (e) {} if (n || al === k) C.append(chipAl(CAP_AL[k][0], n, al === k, function () { gF.capAl = al === k ? '' : k; gRenderView(); }, CAP_AL[k][1])); });
      var sm = G.captaciones.filter(function (p) { return p.estado === 'baja' && !capResultado(p); }).length; if (sm) C.append(chipAl('Bajas sin motivo', sm, false, function () { gF.capTab = 'hist'; gF.capR = '_sin'; gRenderView(); }));
      C.append(el('button', { type: 'button', class: 'chip', text: '+ Advertencia', onclick: function () { gF.avOpen = !gF.avOpen; gRenderView(); } })); (kp || tb).after(C); if (av && !av.hidden) C.after(av);
      if (al) { var no = 0; box.querySelectorAll('.g-cap[data-tid], .cap-f[data-tid]').forEach(function (n) { var p = capPorTid(n.getAttribute('data-tid')); if (p && !CAP_AL[al][2](p)) n.remove(); else no++; }); if (!no) { var l = hijo(box, '.g-cap-list'); if (l) l.replaceChildren(el('p', { class: 'hint pad', text: 'Ninguna, por ahora.' })); } }
      var tl = hijo(box, '.onb-tools'); if (tl) tl.classList.add('una');
    } catch (e) { console.error(e); }
    return r;
  }; })(renderCap);
  renderAse = (function (o) { return function (box) { var r = o.apply(this, arguments); try { if (!window.ASE_MODE) { tira(box); var tl = hijo(box, '.onb-tools'); if (tl) tl.classList.add('una'); } } catch (e) {} return r; }; })(renderAse);
  renderGua = (function (o) { return function (box) { var r = o.apply(this, arguments); try { tira(box); } catch (e) {} return r; }; })(renderGua);

  /* ----- fotos en reservas y cierres ----- */
  var _fk = { n: -1, m: {} };
  function fotoDe(x) {
    var t = x.tokko && x.tokko.id, p = t ? capPorTid(t) : null; if (p && p.foto) return p.foto;
    if (_fk.n !== G.captaciones.length) { _fk = { n: G.captaciones.length, m: {} }; G.captaciones.forEach(function (c) { var k = fotoK(c.dir); if (k && c.foto) (_fk.m[k] = _fk.m[k] || []).push(c); }); }
    var L = _fk.m[fotoK(x.propiedad || x.direccion)] || []; return L.length ? (L.filter(function (c) { return norm(c.loc) === norm(x.localidad); })[0] || (L.length === 1 ? L[0] : {})).foto || '' : '';
  }
  function fotoK(d) { var m = /^(.*?[a-záéíóúüñ.])\s+(\d{2,5})\b/i.exec(String(d || '').trim()); return m ? norm(m[1]).replace(/^(av|avenida|avda|calle|gral|general|dr|doctor|int|intendente|pte|presidente|cnel|coronel)\.?\s+/, '') + ' ' + m[2] : ''; }
  function mini(f, n) { return el('span', { class: 'mini-f' + (f ? '' : ' ph') }, f ? el('img', { src: f, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : icon(n || 'home', 16)); }
  [['resRow', 'r'], ['cieRow', 'c']].forEach(function (q) {
    var o = q[0] === 'resRow' ? resRow : cieRow, f = function (x) { var n = o.apply(this, arguments); try { var c = n.querySelector('.g-prop'); if (c && !c.querySelector('.mini-f')) { var t = el('span', { class: 'mini-t' }, Array.prototype.slice.call(c.childNodes)); c.replaceChildren(mini(fotoDe(x)), t); c.classList.add('con-f'); } if (q[0] === 'resRow') { var gm = n.querySelector('.g-money b'); if (gm && /^[–-]$/.test(gm.textContent.trim())) n.classList.add('sin-d'); } } catch (e) {} return n; };
    if (q[0] === 'resRow') resRow = f; else cieRow = f;
  });

  /* ----- buscador: todo lo que hay, por dirección, persona o teléfono ----- */
  function fono(t) { return String(t || '').replace(/\D/g, '').replace(/^549?/, '').replace(/^0/, ''); }
  openFinder = function (q0) {
    var inp = el('input', { type: 'search', class: 'finder-in', placeholder: 'Dirección, persona o teléfono', 'aria-label': 'Buscar en toda la plataforma', autocomplete: 'off', value: typeof q0 === 'string' ? q0 : '' }), res = el('div', { class: 'finder-res', role: 'listbox', 'aria-label': 'Resultados' }), items = [], sel = 0, ges = canGestion();
    function go(i) { var x = items[i]; if (!x) return; closeModal(null); setTimeout(x.fn, 30); }
    function junta(q) {
      var W = q.split(/\s+/).filter(Boolean), num = q.replace(/\D/g, ''), tel = num.length >= 6 && num.length >= q.replace(/\s/g, '').length - 3 ? fono(num) : '', out = [];
      function hay() { var t = norm(Array.prototype.join.call(arguments, ' ')); return W.every(function (w) { return t.indexOf(w) >= 0; }); } function porTel() { if (!tel) return false; for (var i = 0; i < arguments.length; i++) if (fono(arguments[i]).indexOf(tel) >= 0) return true; return false; }
      function add(g, t, s, fn, f, ic) { out.push({ g: g, t: t, s: s, fn: fn, f: f, ic: ic }); }
      if (ges) {
        G.asesores.forEach(function (a) { if (hay(a.nombre, a.apodo, (a.alias || []).join(' '), a.mail) || porTel(a.tel)) add('Asesores', aseFull(a), [a.activo === false ? 'Dado de baja' : 'Activo', a.tel].filter(Boolean).join(' · '), function () { setView('ase'); openAse(a.id); }, a.foto, 'user'); });
        capUnicas(G.captaciones).sort(function (a, b) { return (a.estado === 'baja' ? 1 : 0) - (b.estado === 'baja' ? 1 : 0); }).forEach(function (p) { if (hay(p.dir, p.titulo, p.loc, p.ref, p.tid)) add('Propiedades', dirCorta(p.dir || p.titulo || ''), [p.loc, capPrecioTxt(p), aseName(capAse(p)), p.estado === 'baja' ? 'dada de baja' : (consCuenta(consDeProp(p.tid), 30) || 'sin') + ' consultas en 30 días'].filter(Boolean).join(' · '), function () { propVer(p); }, p.foto, 'home'); });
        G.reservas.forEach(function (r) { if (hay(r.propiedad, r.localidad, partesTx(r), r.oferente && r.oferente.nombre)) add('Reservas', r.propiedad || 'Sin dirección', rEst(r).name + ' · ' + aseNames(r.asesorIds), function () { setView('res'); openRes(r.id); }, fotoDe(r), 'receipt'); });
        G.cierres.forEach(function (c) { if (hay(c.direccion, c.localidad, partesTx(c), c.otraParte)) add('Cierres', c.direccion || 'Sin dirección', dmy(c.fecha) + ' · ' + cParts(c).map(function (x) { return aseName(x.id); }).join(' y ') + ' · ' + usd(cBruto(c)), function () { gF.cieY = yearOf(c.fecha) || gF.cieY; setView('cie'); openCie(c.id); }, fotoDe(c), 'key'); });
        var P = {}; consAll().forEach(function (x) { if (!(hay(x.n, x.m) || porTel(x.t))) return; var k = fono(x.t) || norm(x.m || '') || norm(x.n); (P[k] = P[k] || []).push(x); });
        Object.keys(P).forEach(function (k) { var L = P[k], x = L[0], A = {}; L.forEach(function (y) { A[consKN(consK(y))] = 1; }); add('Personas que consultaron', consNombre(x), [L.length === 1 ? (x.d ? dirPub(x.d) : 'una consulta') : L.length + ' consultas: ' + L.slice(0, 3).map(function (y) { return y.d ? dirPub(y.d) : ''; }).filter(Boolean).join(', '), Object.keys(A).join(' y '), x.t].filter(Boolean).join(' · '), function () { persVer(L); }, '', 'user'); });
        (G.tasaciones || []).forEach(function (t) { var s = t.s || {}; if (hay(s.dir, s.loc, t.cliente)) add('Tasaciones', s.dir || 'Sin dirección', [s.loc, t.cliente ? 'Cliente: ' + t.cliente : '', t.ase ? aseName(t.ase) : '', dmy(String(t.creado || '').slice(0, 10))].filter(Boolean).join(' · '), function () { setView('tas'); tasOpen(t.id); }, '', 'calc'); });
        listItems('inmobiliarias').forEach(function (x) { if (hay(x.n, x.nota)) add('Inmobiliarias', x.n, [x.comp != null && x.comp !== '' ? 'Suele compartir ' + String(x.comp).replace('.', ',') + '%' : '', x.nota].filter(Boolean).join(' · '), function () { gF.inmQ = x.n; setView('inm'); }, '', 'briefcase'); });
        (G.prelistings || []).forEach(function (p) { if (hay(p.dir, p.propietario) || porTel(p.tel)) add('Propietarios', p.propietario || p.dir || '', [p.dir, aseName(p.ase), p.tel].filter(Boolean).join(' · '), function () { opoIr('prelistings', p.id); }, p.foto, 'home'); });
        opoRows().forEach(function (o) { if (o.lado === 'c' && (hay(o.quien, o.desc, o.r.mail) || porTel(o.tel))) add('Clientes que buscan', o.quien, [o.desc, aseName(o.ase), o.tel].filter(Boolean).join(' · '), function () { opoIr('actividad', o.id); }, '', 'search'); });
      }
      if (ges || soyRecep()) (G.llamados || []).forEach(function (x) { if (hay(x.n, x.d, x.msg) || porTel(x.tel)) add('Llamados', x.n || 'Sin nombre', [LLA_T[x.tipo] || '', x.d, dmy(String(x.f || '').slice(0, 10)), x.ase ? 'para ' + aseName(x.ase) : ''].filter(Boolean).join(' · '), function () { setView('lla'); }, '', 'phone'); });
      cands.forEach(function (c) { if (hay(c.nombre, c.inmobiliaria, c.email) || porTel(c.telefono)) add('Candidatos', c.nombre || 'Sin nombre', [stageName(c.estado), c.inmobiliaria, c.telefono].filter(Boolean).join(' · '), function () { if (view !== 'tablero') setView('tablero'); openSheet(c.id); }, '', 'users'); });
      return out;
    }
    function draw() {
      var q = norm(inp.value.trim()), by = {}, nodes = [], last = null; items = []; if (q.length >= 2) junta(q).forEach(function (x) { (by[x.g] = by[x.g] || []).push(x); }); Object.keys(by).forEach(function (g) { items = items.concat(by[g].slice(0, 6)); }); sel = Math.min(sel, Math.max(0, items.length - 1));
      items.forEach(function (x, i) { if (x.g !== last) { nodes.push(el('div', { class: 'finder-g' }, x.g, by[x.g].length > 6 ? el('span', { class: 'sm', text: ' · ' + by[x.g].length + ', los primeros 6' }) : null)); last = x.g; } nodes.push(el('button', { type: 'button', role: 'option', 'aria-selected': String(i === sel), class: 'finder-it con-f' + (i === sel ? ' on' : ''), onclick: function () { go(i); } }, mini(x.f, x.ic), el('span', { class: 'mini-t' }, el('b', { text: x.t }), el('span', { class: 'sm', text: x.s })))); });
      if (!nodes.length) nodes.push(el('p', { class: 'hint', text: q.length < 2 ? 'Buscá una calle, un nombre o un teléfono: aparecen propiedades, consultas, reservas, cierres, tasaciones, asesores, inmobiliarias y candidatos.' : 'No hay nada con «' + inp.value.trim() + '».' })); res.replaceChildren.apply(res, nodes);
    }
    var t = 0; inp.addEventListener('input', function () { sel = 0; clearTimeout(t); t = setTimeout(draw, 90); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, Math.min(items.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1))); draw(); var on = res.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter') { e.preventDefault(); clearTimeout(t); draw(); go(sel); } });
    draw(); showModal('Buscar', el('div', { class: 'finder' }, inp, res), [el('button', { type: 'button', class: 'btn ghost', text: 'Cerrar', onclick: function () { closeModal(null); } })]); setTimeout(function () { inp.focus(); }, 30);
  };
  function partesTx(r) { var P = r.partes || {}; return ['v', 'c'].map(function (k) { return (P[k] || []).map(function (x) { return [x.n, x.dni, x.t].join(' '); }).join(' '); }).join(' '); }
  /* quién es: todas las consultas de una persona, de cualquier asesor */
  function persVer(L) { var x = L[0]; showModal(consNombre(x), el('div', { class: 'pv' }, el('p', { class: 'sm', text: [telLee(x.t), x.m].filter(Boolean).join(' · ') }), el('div', { class: 'cs-list' }, L.map(function (y) { return consFila(y, true); }))), [el('button', { type: 'button', class: 'btn primary', text: 'Cerrar', onclick: function () { closeModal(null); } })]); }

  /* ----- la propiedad, de un vistazo: precio, consultas, visitas, dueño y a quién ofrecérsela ----- */
  /* un teléfono como se lee: «11 5555-0100» */
  function telLee(t) {
    var d = String(t || '').replace(/\D/g, '').replace(/^0+/, '').replace(/^54/, '').replace(/^9(?=\d{10}$)/, '');
    if (!/^\d{10}$/.test(d)) return String(t || '').trim(); var n = /^11/.test(d) ? 2 : /^(2(2[013]|3[067]|49|6[01346]|80|9[14789])|3(36|4[1-58]|5[138]|6[24]|7[069]|8[0135-8]))/.test(d) ? 3 : 4, r = d.slice(n); return d.slice(0, n) + ' ' + r.slice(0, -4) + '-' + r.slice(-4);
  }
  function propVer(p) {
    var aid = capAse(p) || '', o = estDe(p), m2 = capM2(p), v = capVenta(p), d = duenoDe(aid, p.tid), i = vtoInfo(aid, p), vs = visDe('', p.tid), R = consDeProp(p.tid), I = p.estado === 'baja' ? [] : interesados(p, consAll()), av = avDe(p), C = infConsejo(aid, p, o), pr = (p.precios || []).slice(-6);
    function dato(t, x, s) { return x ? el('div', { class: 'pv-d' }, el('span', { class: 'sm', text: t }), el('b', { text: x }), s ? el('span', { class: 'sm', text: s }) : null) : null; }
    var body = el('div', { class: 'pv' },
      el('div', { class: 'seg-q' }, p.foto ? el('img', { src: p.foto, alt: '', referrerpolicy: 'no-referrer' }) : null, el('div', {}, el('b', { text: dirCorta(p.dir || p.titulo || '') }), el('span', { class: 'sm', text: [p.tipo, p.loc, p.amb ? p.amb + ' amb.' : '', m2 ? m2 + ' m²' : ''].filter(Boolean).join(' · ') }), el('span', { class: 'sm', text: (aid ? aseName(aid) : 'Sin asesor') + ' · ' + (p.estado === 'baja' ? 'dada de baja el ' + dmy(p.baja) : (o.dias || 0) + ' días publicada') }))),
      av.length ? avCaja(av) : null,
      el('div', { class: 'pv-g' }, dato((p.ops || []).length === 1 && p.ops[0].op === 'Alquiler' ? 'Alquiler por mes' : 'Precio', (p.ops || []).length === 1 ? capPrecioTxt(p).replace(/^(Venta|Alquiler) /, '') : capPrecioTxt(p), v && m2 ? usd(toUSD(v.precio, v.mon) / m2) + ' el m²' : ''), dato('Consultas en 30 días', String(o.c30), o.cT + ' en 6 meses'), dato('Vistas', o.vistas ? fmtN(o.vistas) : ''), (function (n) { if (n) n.append(el('button', { type: 'button', class: 'linkbtn', text: 'Ver quiénes', onclick: function () { visLista('', p); } })); return n; })(dato('Visitas', vs.length ? String(visHechas(vs).length) : '', visResumen(vs).replace(/^\d+ visitas?:? ?/, ''))), dato('Autorización', i ? 'Vence el ' + dmy(i.v) : ''), dato('Propietario', d && (d.n || d.t) ? d.n || telLee(d.t) : '', d && d.n && d.t ? telLee(d.t) : '')),
      C.length ? el('div', { class: 'inf-c' }, C.map(function (t) { return el('p', { text: t }); })) : null,
      pr.length > 1 ? el('p', { class: 'sm', text: 'Precios: ' + pr.map(function (x) { return dmy(x.f).slice(0, 5) + ' ' + (x.ops || []).map(function (q) { return money(q.precio, q.mon); }).join(' / '); }).join(' → ') }) : null,
      I.length ? el('details', { class: 'pv-i' }, el('summary', {}, el('b', { text: I.length + (I.length === 1 ? ' persona preguntó' : ' personas preguntaron') + ' por algo parecido' }), el('span', { class: 'sm', text: 'De ' + Object.keys(I.reduce(function (s, x) { s[consKN(consK(x))] = 1; return s; }, {})).slice(0, 4).join(', ') })), el('div', { class: 'cs-list' }, I.slice(0, 30).map(function (x) { return el('div', { class: 'ofr-r' }, el('div', {}, el('b', { text: consNombre(x) }), el('span', { class: 'sm', text: [x.d ? dirPub(x.d) : '', haceTx(haceD(x.f)), consKN(consK(x))].filter(Boolean).join(' · ') })), x.t && !consDeOtro(x) ? el('a', { class: 'btn sm-btn', href: waLink(x.t, ofrMsg(x, p)), target: '_blank', rel: 'noopener', text: 'WhatsApp' }) : null); }))) : null);
    showModal('Propiedad', body, [p.url ? el('a', { class: 'btn', href: p.url, target: '_blank', rel: 'noopener' }, 'Ver el aviso', icon('ext', 14)) : null, R.length ? el('button', { type: 'button', class: 'btn', text: 'Consultas', onclick: function () { closeModal(null); consVer(p.tid); } }) : null, canGestion() && p.estado !== 'baja' ? el('button', { type: 'button', class: 'btn', text: 'Documentos', onclick: function () { docDeProp(p); } }) : null, el('button', { type: 'button', class: 'btn primary', text: 'Cerrar', onclick: function () { closeModal(null); } })].filter(Boolean));
  }
  document.addEventListener('click', function (e) {
    if (window.ASE_MODE || !e.target.closest) return; var r = e.target.closest('#gview .g-cap[data-tid], #gview .cap-f[data-tid]'); if (!r || e.target.closest('button, a, select, input, textarea, label, .g-av')) return; var p = capPorTid(r.getAttribute('data-tid')); if (p) propVer(p);
  });

  /* ----- Inicio: lo de cada uno y la semana de la oficina ----- */
  var PERS = [['rami', 'Ramiro', /ramiro|kadi/], ['eri', 'Erica', /erica|cano|^eri\b/], ['vero', 'Vero', /vero|de ?luca/], ['andrea', 'Andrea', /andrea|budassi/], ['conie', 'Conie', /conie|connie|^juntos@/]];
  var QUE = [['aprob', 'Propiedades para aprobar y pasar a Tokko'], ['papeles', 'Firmas y papeles de las reservas'], ['plata', 'Dinero de las reservas'], ['liq', 'Liquidaciones, retiros y cuentas'], ['blue', 'Carga en BlueSoft'], ['feli', 'Felicitar los cierres en el grupo'], ['ases', 'Asesores: seguimiento y contratos'], ['metas', 'Objetivos que proponen los asesores'], ['induc', 'Inducción'], ['reclu', 'Entrevistas y candidatos'], ['gua', 'Guardias y recepción'], ['cart', 'Cartera: autorizaciones, alquileres y precios'], ['merc', 'Datos del mercado del mes']];
  var QUIEN = { aprob: ['rami'], papeles: ['rami'], plata: ['rami', 'eri'], liq: ['eri'], blue: ['andrea'], feli: ['eri'], ases: ['vero'], metas: ['rami', 'vero'], induc: ['rami'], reclu: ['vero'], gua: ['conie'], cart: ['rami', 'vero'], merc: ['rami'] };
  function quienDe(q) { var c = gConf.hoyQuien || {}; return Array.isArray(c[q]) ? c[q] : QUIEN[q] || []; }
  function yoPers() { var t = norm(miMail() + ' ' + (me.name || '') + ' ' + meName()), p = PERS.filter(function (x) { return x[2].test(t) || x[2].test(miMail()); })[0]; return p ? p[0] : ''; }
  function ofiQue(t) {
    return /para aprobar|volver a publicar|a Tokko|sin asesor$/i.test(t) ? 'aprob' : /BlueSoft/.test(t) ? 'blue' : /liquidar|retiro|retiran/i.test(t) ? 'liq' : /^Dinero en poder|^Devolver/.test(t) ? 'plata' : /^Inducción|tomar lista/i.test(t) ? 'induc' : /guardia/i.test(t) ? 'gua' : /contrato/i.test(t) ? 'ases' : /^Firma |^Reserva por vencer|^Confirmar cierre|ya se firmó|firma/i.test(t) ? 'papeles' : 'cart';
  }
  function ofiItems() {
    var L = [], hoy = todayStr();
    function add(q, n, t, s, btn, fn, ex) { L.push(Object.assign({ q: q, n: n, t: t, s: s, btn: btn, fn: fn }, ex || {})); }
    paraHoy().forEach(function (x) { if (/volver a contactar$/.test(x.txt)) return; add(ofiQue(x.txt), x.n, x.txt, x.sub, x.btn, x.fn); });
    if (canGestion()) {
      rAlerts().devolver.forEach(function (r) { add('plata', 3, 'Devolver ' + totTxt(rTotals(r, true)) + ' de ' + dirCorta(r.propiedad || ''), (r.estado === 'caida' ? 'Se cayó' : 'La rechazaron') + (r.estadoEl ? ' ' + haceTx(haceD(isoLoc(new Date(r.estadoEl)))) : '') + ' · ' + aseNames(r.asesorIds), 'Registrar', function () { setView('res'); openRes(r.id); }); });
      var sf = G.reservas.filter(function (r) { return r.estado === 'aceptada' && !r.fechaFirma; }); if (sf.length) { var com = sf.reduce(function (s, r) { return s + (rComEst(r) || 0); }, 0), v0 = sf.map(function (r) { return String(r.fecha || '9'); }).sort()[0]; add('papeles', 2, sf.length + (sf.length === 1 ? ' reserva aceptada sin fecha de firma' : ' reservas aceptadas sin fecha de firma'), 'La más vieja es del ' + dmy(v0) + (com ? ' · ' + usdK(com) + ' de comisión' : ''), 'Ver', function () { gF.resTab = 'lista'; gF.res = 'sinfirma'; setView('res'); }); }
      G.reservas.filter(function (r) { return r.estado === 'aceptada' && r.fechaFirma && dayDiff(r.fechaFirma) > 2 && dayDiff(r.fechaFirma) <= 7; }).forEach(function (r) { var d = docsPend(r); add('papeles', 2, 'Firma prevista el ' + diaCorto(r.fechaFirma).toLowerCase() + ': ' + dirCorta(r.propiedad || ''), aseNames(r.asesorIds) + (d ? ' · faltan ' + d + ' papeles' : ''), 'Ver', function () { setView('res'); openRes(r.id); }); });
      var fe = cieFeli(); if (fe.length > 3) add('feli', 2, fe.length + ' cierres para felicitar', fe.slice(0, 3).map(function (c) { return aseNames(cParts(c).map(function (x) { return x.id; })) + ', ' + dirCorta(c.direccion || ''); }).join(' · '), 'Ver', function () { feliLista(); });
      else fe.forEach(function (c) { add('feli', 2, 'Felicitar a ' + aseNames(cParts(c).map(function (x) { return x.id; })) + ' por ' + dirCorta(c.direccion || ''), ((c.operacion || 'venta') === 'venta' ? 'Vendió' : 'Alquiló') + ' el ' + dmy(c.fecha).slice(0, 5) + '. El flyer ya está armado', 'Ver el flyer', function () { cieVentana(c.id); }); });
      merNueTrae(); var mn = merNue(); if (mn) add('merc', 1, 'Llegaron los datos del mercado de ' + MESES[+mn.mes.slice(5) - 1], 'Zona norte: U$S ' + fmtN(mn.zn.v) + ' el m²' + (mn.zn.m == null ? '' : !mn.zn.m ? ', igual que el mes anterior' : (mn.zn.m < 0 ? ', bajó ' : ', subió ') + merPct(mn.zn.m) + ' en el mes') + '. Falta que los mires y los guardes', 'Revisar', function () { merVentana('dat', function () { gRenderView(); }); });
      var cc = rAlerts().comprobante; if (cc.length) add('plata', 1, cc.length + (cc.length === 1 ? ' comprobante sin enviar' : ' comprobantes sin enviar'), cc.slice(0, 3).map(function (r) { return dirCorta(r.propiedad || ''); }).join(', '), 'Ver', function () { gF.resTab = 'lista'; gF.resAl = 'Comprobante sin enviar'; setView('res'); });
      var ve = [], pr = 0; G.asesores.filter(function (a) { return a.activo !== false; }).forEach(function (a) { vtoProx(a.id).forEach(function (x) { if (x.i.d <= 15) ve.push([a, x]); }); }); if (ve.length) add('cart', ve.some(function (x) { return x[1].i.d <= 5; }) ? 3 : 2, ve.length + (ve.length === 1 ? ' autorización por vencer' : ' autorizaciones por vencer'), ve.slice(0, 3).map(function (x) { return dirCorta(x[1].p.dir || '') + ' (' + aseName(x[0].id) + ')'; }).join(', '), 'Ver', function () { gF.capTab = 'act'; gF.capAl = 'vto'; setView('cap'); });
      var al = postCierre('').filter(function (x) { return x.tipo === 'alq'; }); if (al.length) add('cart', al.some(function (x) { return x.d <= 30; }) ? 2 : 1, al.length + (al.length === 1 ? ' alquiler vence' : ' alquileres vencen') + ' en 90 días', al.slice(0, 3).map(function (x) { return dirCorta(x.c.direccion || ''); }).join(', '), 'Ver', function () { alqVer(al); });
    }
    var P = hoyItems(); P.ivs.forEach(function (x) { add('reclu', x.d === hoy ? 3 : 1, 'Entrevista ' + (x.d === hoy ? 'hoy' : 'mañana') + ', ' + String(x.iv.fecha).slice(11, 16) + ': ' + (x.c.nombre || ''), x.iv.modalidad ? MODOS[x.iv.modalidad] : '', 'Abrir', function () { openSheet(x.c.id); }); });
    if (P.contactos.length) add('reclu', 2, P.contactos.length + (P.contactos.length === 1 ? ' candidato para contactar' : ' candidatos para contactar'), P.contactos.slice(0, 4).map(function (c) { return c.nombre || ''; }).join(', '), 'Ver', function () { if (P.contactos.length === 1) openSheet(P.contactos[0].id); else setView('tablero'); });
    if (P.onb.length) add('ases', 1, P.onb.length + (P.onb.length === 1 ? ' asesor atrasado' : ' asesores atrasados') + ' en el onboarding', P.onb.slice(0, 4).map(function (c) { return c.nombre || ''; }).join(', '), 'Ver', function () { setView('onb'); });
    (P.saludos || []).forEach(function (x) { var d = relDue(x.fecha).d; if (d > 1) return; var wa = waLink(x.a.tel, x.msg); add('ases', d === 0 ? 2 : 1, aseFull(x.a) + ': ' + x.texto.toLowerCase(), d === 0 ? 'Hoy' : 'Mañana', wa ? 'Saludar' : 'Copiar', wa ? null : function () { copyText(x.msg); }, wa ? { href: wa } : {}); });
    var lp = (G.llamados || []).filter(function (x) { return !x.ase; }); if (lp.length) add('gua', 2, lp.length + (lp.length === 1 ? ' llamado sin asesor' : ' llamados sin asesor'), lp.slice(0, 3).map(function (x) { return x.n || 'Sin nombre'; }).join(', '), 'Ver', function () { setView('lla'); });
    return L.sort(function (a, b) { return b.n - a.n; });
  }
  /* a quién conviene ver primero, y por qué */
  function mirar(a) {
    var R = [], w = 0, hoy = todayStr(), caps = capDe(a.id).filter(function (p) { return p.estado !== 'baja'; }), C = consDeAse(a.id), c7 = C.filter(function (x) { return x.f >= isoDia(7); }).length, vis = G.actividad.filter(function (v) { return v.ase === a.id && v.tipo === 'visita' && haceD(v.fecha) <= 21; }).length, ing = a.ingreso ? haceD(a.ingreso) : 999;
    function r(p, t) { w += p; R.push([p, t]); }
    if (c7 >= 6 && !vis) r(3, c7 + ' consultas en la semana y ninguna visita anotada'); var caro = caps.filter(function (p) { return capSalud(p).some(function (s) { return s[0] === 'warn'; }); }).length; if (caro >= 2) r(1 + Math.min(3, caro / 2), caro + ' propiedades para hablar de precio');
    var ult = capDe(a.id, true).map(function (p) { return String(p.alta || p.primeraVez || '').slice(0, 10); }).sort().pop(); if (ing > 60 && (!ult || haceD(ult) > 60)) r(3, ult ? 'Sin captaciones hace ' + haceD(ult) + ' días' : 'Todavía sin captaciones');
    var res = G.reservas.filter(function (x) { return (x.asesorIds || []).indexOf(a.id) >= 0; }).map(function (x) { return String(x.fecha || ''); }).sort().pop(); if (ing > 90 && (!res || haceD(res) > 75)) r(2, res ? 'Sin reservas hace ' + haceD(res) + ' días' : 'Todavía sin reservas');
    var s = aseStats(a, new Date().getFullYear()); if (s.obj && s.status === 'bad') r(1, 'Va en el ' + pctTxt(s.real / s.obj, 0) + ' del objetivo'); try { var ob = aseOnbData(a); if (ob && !ob.fin && ob.late >= 3) r(2, ob.late + ' tareas de la inducción vencidas'); } catch (e) {}
    var reu = (a.reus || []).slice(-1)[0]; if (reu && haceD(reu.f) < 7) w = 0; else if (reu && haceD(reu.f) > 45) r(1, 'Última reunión ' + haceTx(haceD(reu.f)));
    return { a: a, w: w, R: R.sort(function (x, y) { return y[0] - x[0]; }).map(function (x) { return x[1]; }) };
  }
  function mirarL() { return G.asesores.filter(function (a) { return a.activo !== false && !asePausado(a); }).map(mirar).filter(function (x) { return x.w >= 2; }).sort(function (x, y) { return y.w - x.w; }); }
  function ofiSemana() {
    var hoy = todayStr(), D = []; for (var i = 0; i < 10 && D.length < 8; i++) { var f = addDaysStr(hoy, i); if (parseDay(f).getDay() || i === 0) D.push(f); }
    var ivs = []; cands.forEach(function (c) { ivsOf(c).forEach(function (iv) { ivs.push({ c: c, iv: iv, d: String(iv.fecha).slice(0, 10) }); }); }); var ges = canGestion(), sal = ges ? saludos(10) : [];
    return D.map(function (f) {
      var E = [], T = guaTurnosBase ? guaTurnosBase(f) : guaTurnos(f), cer = T.length && T.every(function (t) { return guaCerrado(f, t); }) ? guaCerrado(f, T[0]) : '';
      if (cer) E.push(['0', 'home', cer, 'm']); else { var g = guaTurnos(f).map(function (t) { var q = guaDe(f, t); return q ? { n: String(q.nombre || aseName(q.aseId)).split(' ')[0], b: q.busca } : { t: t }; }); if (g.length) { var falta = g.filter(function (x) { return x.t || x.b; }); E.push(['1', 'shield', 'Guardia: ' + (g.filter(function (x) { return x.n && !x.b; }).map(function (x) { return x.n; }).join(' · ') || 'nadie anotado'), '', falta.length ? falta.length === g.length && g.length > 1 ? 'falta todo el día' : falta[0].b ? 'busca reemplazo' : g.length > 1 ? 'falta la ' + (falta[0].t === 'm' ? 'mañana' : 'tarde') : 'falta' : '']); } }
      (obInd.grupos || []).forEach(function (q) { var k = q.fechas.indexOf(f); if (k >= 0) E.push([q.desde || '15', 'grad', indHora(q) + ' · Inducción ' + (k + 1) + ', ' + OB_ENC[k].c]); });
      ivs.filter(function (x) { return x.d === f; }).forEach(function (x) { var h = String(x.iv.fecha).slice(11, 16); E.push([h, 'calendar', h + ' · Entrevista, ' + (x.c.nombre || ''), '', '', function () { openSheet(x.c.id); }]); });
      if (ges) {
        G.reservas.filter(function (r) { return r.estado === 'aceptada' && String(r.fechaFirma || '').slice(0, 10) === f; }).forEach(function (r) { E.push(['12', 'key', 'Firma prevista, ' + dirCorta(r.propiedad || ''), '', '', function () { setView('res'); openRes(r.id); }]); });
        var vt = 0; G.asesores.forEach(function (a) { if (a.activo !== false) vtoProx(a.id).forEach(function (x) { if (x.i.v === f) vt++; }); }); if (vt) E.push(['98', 'alert', vt === 1 ? 'Vence una autorización' : 'Vencen ' + vt + ' autorizaciones', '', '', function () { gF.capTab = 'act'; gF.capAl = 'vto'; setView('cap'); }]);
        cReal().forEach(function (c) { if (alqVence(c) === f) E.push(['97', 'home', 'Vence el alquiler de ' + dirCorta(c.direccion || '')]); }); sal.filter(function (x) { return x.fecha === f; }).forEach(function (x) { E.push(['99', 'gift', aseFull(x.a).split(' ')[0] + ': ' + x.texto.toLowerCase()]); });
      }
      return { f: f, E: E.sort(function (a, b) { return String(a[0]) < String(b[0]) ? -1 : 1; }) };
    }).filter(function (x) { return x.E.length; }).slice(0, 7);
  }
  function ofiCarga(ev) {
    var ges = canGestion(), I = ges ? [{ label: 'Reserva', fn: function () { setView('res'); openRes(null); } }, { label: 'Cierre', fn: function () { setView('cie'); openCie(null); } }, { label: 'Propiedad', fn: function () { gF.capTab = 'carga'; setView('cap'); carNueva(''); } }, { label: 'Cargo o pago a un asesor', fn: function () { setView('cc'); movForm({ asesorIds: [], tipo: 'cargo', bulk: true }); } }, { sep: true }] : [];
    I.push({ label: 'Llamado o visita a la oficina', fn: function () { llaForm(); } }, { label: 'Candidato', fn: function () { setView('tablero'); openNew(); } }); openMenu(ev.currentTarget, I);
  }
  async function hoyQuienForm() {
    var c = {}; QUE.forEach(function (q) { c[q[0]] = quienDe(q[0]).slice(); });
    var tb = el('table', { class: 'notif-cfg' }, el('thead', {}, el('tr', {}, el('th', { text: 'Se ocupa de…' }), PERS.map(function (p) { return el('th', { text: p[1] }); }))), el('tbody', {}, QUE.map(function (q) { return el('tr', {}, el('td', { text: q[1] }), PERS.map(function (p) { var i = el('input', { type: 'checkbox', checked: c[q[0]].indexOf(p[0]) >= 0 || null, 'aria-label': q[1] + ': ' + p[1] }); i.addEventListener('change', function () { c[q[0]] = c[q[0]].filter(function (k) { return k !== p[0]; }); if (i.checked) c[q[0]].push(p[0]); }); return el('td', { class: 'c' }, i); })); })));
    var ok = await showModal('Quién se ocupa de qué', el('div', {}, el('p', { class: 'sm', text: 'Define qué ve primero cada uno en su Inicio. Todos pueden mirar lo de los demás.' }), el('div', { class: 'gua-wrap' }, tb)), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { closeModal(true); } })]); if (ok) { gSaveConf({ hoyQuien: c }); gRenderView(); }
  }
  renderHoy = (function (viejo) { return function (box) {
    if (window.ASE_MODE) return viejo.apply(this, arguments);
    var it = hoyItems(), ges = canGestion(), yo = yoPers(), T = ofiItems(), P = gF.hoyP || yo || 'todos', y = new Date().getFullYear(), m = new Date().getMonth() + 1, mes = todayStr().slice(0, 7), hoy = todayStr();
    function de(p) { return p === 'todos' ? T : T.filter(function (x) { return quienDe(x.q).indexOf(p) >= 0; }); }
    var L = de(P), fecha = cap(new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }));
    var head = gHead(fecha, null, [el('button', { type: 'button', class: 'btn primary', 'aria-haspopup': 'menu', onclick: ofiCarga }, icon('plus', 16), 'Cargar')]);
    var bk = hoyBk();
    var kp = null; if (ges) { var st = cStats(cierresDe(y, m)), held = {}; G.reservas.forEach(function (r) { var t = rTotals(r, true); Object.keys(t).forEach(function (k) { held[k] = (held[k] || 0) + t[k]; }); });
      kp = el('div', { class: 'kpis tira' }, kpi('Comisión de ' + MESES[m - 1], usdC(st.bruto), null, { onclick: function () { gF.cieKeep = true; gF.cieY = y; gF.cieM = m; setView('cie'); } }), kpi('Neto oficina', usdC(st.neto), null, { onclick: function () { gF.cieKeep = true; gF.cieY = y; gF.cieM = m; setView('cie'); } }), kpi('Reservas del mes', String(G.reservas.filter(function (r) { return String(r.fecha || '').slice(0, 7) === mes; }).length), null, { onclick: function () { setView('res'); } }), kpi('En custodia', totTxt(held).split(' + ')[0], totTxt(held).indexOf(' + ') > 0 ? '+ ' + totTxt(held).split(' + ').slice(1).join(' + ') : null, { cls: 'con-s', onclick: function () { gF.res = 'custodia'; gF.resTab = 'lista'; setView('res'); } }), kpi('Consultas de hoy', String(consAll().reduce(function (s, x) { return s + x.fs.filter(function (f) { return f.slice(0, 10) === hoy; }).length; }, 0)), null, { onclick: function () { gF.capTab = 'cons'; setView('cap'); } })); }
    function fila(x) { return el('div', { class: 'ofi-l' }, el('span', { class: 'ph-dot n' + x.n }), el('div', { class: 'dia-x' }, el('b', { text: x.t }), x.s ? el('span', { class: 'sm', text: x.s }) : null), x.href ? el('a', { class: 'btn sm-btn', href: x.href, target: '_blank', rel: 'noopener', text: x.btn }) : el('button', { type: 'button', class: 'btn sm-btn' + (x.n >= 3 && /Revisar|Aprobar/.test(x.btn) ? ' primary' : ''), text: x.btn, onclick: x.fn })); }
    function grupo(t, X) { return X.length ? [el('h4', { class: 'ofi-g', text: t }), X.map(fila)] : null; }
    var H = L.filter(function (x) { return x.n >= 3; }), S = L.filter(function (x) { return x.n < 3; }), M = ges && (P === 'todos' || quienDe('ases').indexOf(P) >= 0 || P === 'rami') ? mirarL().slice(0, gF.hoyMir ? 12 : 3) : [];
    var chips = el('div', { class: 'onb-chips ofi-p', role: 'group', 'aria-label': 'De quién' }, PERS.map(function (p) { return [p[0], p[1], de(p[0]).length]; }).concat([['todos', 'Todos', T.length]]).filter(function (x) { return x[2] || x[0] === yo || x[0] === P; }).map(function (x) { return el('button', { type: 'button', class: 'chip' + (P === x[0] ? ' on' : ''), 'aria-pressed': String(P === x[0]), onclick: function () { gF.hoyP = x[0]; gRenderView(); } }, x[1], el('span', { class: 'n', text: String(x[2]) })); }));
    var c1 = el('section', { class: 'g-card ofi-r' }, el('div', { class: 'ofi-h' }, el('h3', { class: 'dia-h3', text: 'Para resolver' }), chips), !L.length ? el('div', { class: 'dia-vac' }, icon('check', 18), el('span', { class: 'sm', text: 'Todo al día.' })) : null, grupo('Hoy', H), grupo(H.length ? 'Esta semana' : 'Para esta semana', S),
      M.length ? [el('h4', { class: 'ofi-g', text: 'Asesores para mirar' }), M.map(function (x) { return el('div', { class: 'ofi-l' }, aseAv(x.a.id), el('div', { class: 'dia-x' }, el('b', { text: aseFull(x.a) }), el('span', { class: 'sm', text: x.R.slice(0, 2).join(' · ') })), el('button', { type: 'button', class: 'btn sm-btn', text: 'Ficha para la reunión', onclick: function () { openAse(x.a.id, 'reu'); } })); }), !gF.hoyMir && mirarL().length > 3 ? el('button', { type: 'button', class: 'dia-ver', text: 'Ver los demás', onclick: function () { gF.hoyMir = 1; gRenderView(); } }) : null] : null);
    var W = ofiSemana(), c2 = el('section', { class: 'g-card dia-s ofi-s' }, el('h3', { class: 'dia-h3', text: 'Agenda de la oficina' }), W.length ? W.map(function (x) { return el('div', { class: 'dia-d' }, el('b', { text: x.f === hoy ? 'Hoy' : diaCorto(x.f) }), el('div', {}, x.E.map(function (e) { return el(e[5] ? 'button' : 'span', { type: e[5] ? 'button' : null, class: 'dia-e' + (e[3] === 'm' ? ' m' : ''), onclick: e[5] || null }, icon(e[1], 15), el('span', {}, e[2], e[4] ? el('span', { class: 'tag today', text: e[4] }) : null)); }))); }) : el('p', { class: 'sm', text: 'No hay nada agendado para estos días.' }));
    box.replaceChildren.apply(box, [head, bk, kp, el('div', { class: 'ofi' }, c1, c2)].filter(Boolean));
  }; })(renderHoy);
