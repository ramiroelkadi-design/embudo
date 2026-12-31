  /* ===================== Aprobar propiedades =====================
     Todo lo que espera el visto de la oficina para publicarse, en una pestaña: lo que un asesor cargó acá, lo que pide publicar o volver a publicar, y lo que
     cargó directo en Tokko (en tasación y con «Para Publicar»: lo trae la tarea automática, Aprobar.gs, con los archivos que tenga allá). Se revisa en una sola
     pantalla, con los papeles abiertos ahí mismo, y al aprobarla pasa sola a Tokko. */
  var APR = { sel: {}, z: 1, pide: 0, nodo: null, pdf: {}, de: '' }, APR_O = ['aut', 'tit', 'dni', 'plano', 'regl', 'exp', 'imp', 'otro', ''];
  function aprL() { return canGestion() ? G.cargas.filter(function (c) { return !c.virt && c.estado === 'revision'; }).sort(function (a, b) { return String(a.envT || '') < String(b.envT || '') ? -1 : 1; }) : []; }
  function aprEs(c) { return !window.ASE_MODE && canGestion() && c && !c.virt && c.estado === 'revision' && (!c.ed || edPideOk(c)); }
  function aprH(c) { return c.ed ? edPapeles(c) : pplCarga(c); }
  function aprTit(c) { return c.ed ? edTitulo(c) : dirCorta(carDir(c)) || 'Sin dirección'; }
  function aprDe(c) { return c.ppu ? 'La cargó en Tokko' : c.ed ? (!edPideOk(c) ? 'Pide un cambio' : +((c.b || {}).est) === 1 ? 'Pide publicarla' : 'Pide volver a publicarla') : (c.obs || []).length ? 'Corregida' : 'Propiedad nueva'; }
  function aprMin(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
  function aprDocs(c) { return pplVivos(aprH(c).get() || {}).map(function (x, i) { return [APR_O.indexOf(x.t || '') * 100 + i, x]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; }); }
  /* los de una que ya está en Tokko viven en su carpeta: se buscan al abrir, y otra vez si la tarea automática sumó alguno */
  function aprListo(c) { var q = c.ed && LEG['tk' + c.ed]; return !c.ed || !!(q && !(c.arT && new Date(c.arT) > q.t)); }
  function aprTrae(c) { return aprListo(c) ? Promise.resolve() : legLee(aprH(c), true); }
  /* lo que se controla: lo obligatorio de los papeles y lo que hace falta para publicarla */
  function aprMira(c) {
    var D = aprDocs(c), T = {}, lec = (aprH(c).get() || {}).lec || {}, vto = c.vto || '', R = [], hoy = todayStr(), n = (c.fotos || []).filter(function (f) { return !f.pl; }).length, F = carFalta(c).E.filter(function (x) { return x[0] === 'dat' || x[0] === 'car'; });
    D.forEach(function (x) { T[x.t || '_'] = (T[x.t || '_'] || 0) + 1; var l = lec[x.id]; if (x.t === 'aut' && l && !l.e && (l.aut || {}).vto) vto = l.aut.vto; });
    carDocLista(c).forEach(function (x) { if (!x[2]) return; var h = !!T[x[0]], v = x[0] === 'aut' && h && vto ? vto : ''; R.push({ k: 'doc', d: x[0], ok: h && !(v && v < hoy), t: h ? pplNom(x[0]) + (v ? (v < hoy ? ' vencida el ' : ', vence el ') + dmy(v).replace(/\/20(\d\d)$/, '/$1') : '') : 'Falta ' + { aut: 'la autorización', tit: 'el título', dni: 'el DNI' }[x[0]] }); });
    if (T._) R.push({ k: 'doc', d: '', ok: true, neutro: 1, t: T._ === 1 ? '1 archivo sin clasificar' : T._ + ' archivos sin clasificar' });
    R.push({ k: 'fot', ok: n > 0, t: n ? n + (n === 1 ? ' foto' : ' fotos') : 'Faltan las fotos' }, { k: 'txt', ok: String(c.desc || '').trim().length >= 80, t: String(c.desc || '').trim().length >= 80 ? 'Descripción' : 'Falta la descripción' });
    if (F.length) F.forEach(function (x) { R.push({ k: x[0], ok: false, t: x[1].replace(/ \(.*\)$/, '') }); }); else R.push({ k: 'dat', ok: true, t: 'Precio y datos' }); return R;
  }

  /* ----- el papel, abierto ahí mismo ----- */
  function aprPdf(x) { return APR.pdf[x.id] = APR.pdf[x.id] || Promise.all([loadPdfJs(), carBlob(x)]).then(function (r) { if (!r[1]) throw new Error('No se encontró el archivo.'); return r[1].arrayBuffer().then(function (b) { return r[0].getDocument({ data: new Uint8Array(b) }).promise; }); }); }
  function aprTipoArch(x) { return carLeer(x).then(function (d) { var m = /^data:([^;,]*)/.exec(d || ''); return !d ? 'nada' : /^image\//.test(m ? m[1] : '') ? 'img' : /pdf/.test(m ? m[1] : '') || /\.pdf$/i.test(x.nom || '') ? 'pdf' : 'otro'; }); }
  async function aprPinta(x, hoja, vivo) {
    var tipo = await aprTipoArch(x); if (!vivo()) return; if (tipo === 'nada') { hoja.replaceChildren(el('p', { class: 'hint', text: 'No se encontró el archivo.' })); return; }
    if (tipo === 'otro') { hoja.replaceChildren(el('div', { class: 'apr-no' }, icon('file', 26), el('p', { text: 'Este archivo no se puede ver acá. Bajalo para abrirlo.' }), el('button', { type: 'button', class: 'btn', text: 'Bajar', onclick: function () { aprBaja(x); } }))); return; }
    var ancho = function () { return Math.max(200, (hoja.clientWidth - (esMovil() ? 0 : 24)) * APR.z); };
    if (tipo === 'img') { var im = el('img', { class: 'apr-im', alt: x.nom || pplNom(x.t), src: await carLeer(x) }); im.style.width = ancho() + 'px'; hoja.replaceChildren(im); return; }
    try {
      var P = await aprPdf(x), n = Math.min(P.numPages, 60), L = [], v1 = (await P.getPage(1)).getViewport({ scale: 1 }), w = ancho(), dpr = Math.min(window.devicePixelRatio || 1, 2); if (!vivo()) return;
      for (var i = 1; i <= n; i++) { var pg = el('div', { class: 'apr-pg', 'data-p': i, 'aria-label': 'Hoja ' + i + ' de ' + P.numPages }); pg.style.width = w + 'px'; pg.style.height = Math.round(w * v1.height / v1.width) + 'px'; L.push(pg); }
      var sc = hoja.scrollTop; hoja.replaceChildren.apply(hoja, L); hoja.scrollTop = sc;
      var dibuja = function (d) { if (d._ya) return; d._ya = 1; P.getPage(+d.getAttribute('data-p')).then(function (p) { var b = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: w * dpr / b.width }), cv = el('canvas'); cv.width = v.width; cv.height = v.height; d.style.height = Math.round(w * b.height / b.width) + 'px'; return p.render({ canvasContext: cv.getContext('2d'), viewport: v }).promise.then(function () { d.replaceChildren(cv); }); }).catch(function () { d._ya = 0; }); };
      if (!window.IntersectionObserver) L.forEach(dibuja); else { var io = new IntersectionObserver(function (E) { E.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); dibuja(e.target); } }); }, { root: hoja, rootMargin: '700px 0px' }); L.forEach(function (d) { io.observe(d); }); }
    } catch (e) { if (vivo()) hoja.replaceChildren(el('div', { class: 'apr-no' }, el('p', { text: 'No se pudo mostrar acá.' }), el('button', { type: 'button', class: 'btn', text: 'Abrirlo aparte', onclick: function () { carVerDoc(x); } }))); }
  }
  async function aprBaja(x) { var b = await carBlob(x); if (b) saveFile(x.nom || 'papel.pdf', b); else toast('No se encontró el archivo.', { kind: 'error' }); }
  function aprVisor(c, D) {
    var k = c.id + '|' + D.map(function (x) { return x.id + x.t; }).join(), i = Math.max(0, Math.min(APR.sel[c.id] || 0, D.length - 1)); if (APR.nodo && APR.nodo.k === k) { var y = APR.nodo.s; setTimeout(function () { if (APR.nodo) APR.nodo.h.scrollTop = y; }, 0); return APR.nodo.n; }
    var turno = 0, hoja = el('div', { class: 'apr-hoja', tabindex: '0', role: 'region', 'aria-label': 'Papel' }), tabs = el('div', { class: 'apr-ts', role: 'tablist', 'aria-label': 'Papeles' }), nom = el('span', { class: 'apr-nom' }), que = el('span', { class: 'apr-que' }), cu = {};
    D.forEach(function (x) { cu[x.t || ''] = (cu[x.t || ''] || 0) + 1; }); var nu = {};
    function bt(ic, t, fn) { return el('button', { type: 'button', class: 'btn ghost icon', title: t, 'aria-label': t, onclick: fn }, ic); }
    function pone(j) {
      i = APR.sel[c.id] = j; var x = D[j], m = ++turno; tabs.querySelectorAll('button').forEach(function (b, q) { b.classList.toggle('on', q === j); b.setAttribute('aria-selected', String(q === j)); }); nom.textContent = x.nom || pplNom(x.t); que.replaceChildren(x.t ? '' : pplQue(aprH(c), x));
      hoja.scrollTop = 0; hoja.replaceChildren(el('p', { class: 'hint', text: 'Abriendo…' })); aprPinta(x, hoja, function () { return m === turno; }).catch(function (e) { console.error(e); });
    }
    function zoom(d) { var N = [1, 1.4, 1.9, 2.6], p = N.indexOf(APR.z) + d; if (p < 0 || p >= N.length) return; APR.z = N[p]; var m = ++turno; aprPinta(D[i], hoja, function () { return m === turno; }); }
    D.forEach(function (x, j) { var t = x.t || ''; nu[t] = (nu[t] || 0) + 1; tabs.append(el('button', { type: 'button', role: 'tab', class: 'chip', title: x.nom || '', text: (t ? pplNom(t) : 'Sin clasificar') + (cu[t] > 1 ? ' ' + nu[t] : ''), onclick: function () { pone(j); } })); });
    var n = el('div', { class: 'apr-ver' }, tabs, el('div', { class: 'apr-ba' }, nom, que, el('span', { class: 'apr-bt' }, bt('−', 'Más chico', function () { zoom(-1); }), bt('+', 'Más grande', function () { zoom(1); }), bt(icon('ext', 16), 'Abrir aparte', function () { carVerDoc(D[i]); }), bt(icon('baja', 16), 'Bajar', function () { aprBaja(D[i]); }))), hoja);
    APR.nodo = { k: k, n: n, h: hoja, s: 0 }; hoja.addEventListener('scroll', function () { if (hoja.isConnected) APR.nodo && (APR.nodo.s = hoja.scrollTop); }); APR.z = 1; setTimeout(function () { pone(i); }, 0); return n;
  }
  /* al lado del papel, con qué compararlo */
  function aprCompara(c, D) {
    var p = c.prop || {}, h = aprH(c), O = pplOjo(h), lec = (h.get() || {}).lec || {}, no = D.filter(function (x) { return !lec[x.id]; }), ley = (PPL_L[h.k] || []).length, j = (ED_F[c.id] || {}).j, du = c.ed && j ? (((j.internal_data || {}).property_owners || [])[0] || {}) : null, dn = du ? [du.name, du.cellphone || du.phone].filter(Boolean).join(' · ') : [p.n, p.t].filter(Boolean).join(' · ');
    var L = [['Dueño', dn], ['Dirección', aprTit(c)], ['Zona', c.zona ? [c.zona.n, c.zona.sub].filter(Boolean).join(', ') : ''], ['Operación', carOpTxt(c)], ['Honorarios', c.comis], ['Exclusividad', c.excl === 'si' ? 'Sí' : c.excl === 'no' ? 'No' : ''], ['Vence', c.vto ? dmy(c.vto) : '']].filter(function (x) { return x[1]; });
    return el('div', { class: 'apr-co' }, el('h4', { text: 'Para comparar' }), el('dl', {}, L.map(function (x) { return el('div', {}, el('dt', { text: x[0] }), el('dd', { text: x[1] })); })), O.length ? el('div', { class: 'apr-oj' }, el('b', { text: 'Para mirar' }), el('ul', {}, O.map(function (t) { return el('li', { text: t }); }))) : null,
      ley ? el('p', { class: 'sm', role: 'status', text: 'Leyendo los papeles…' }) : pplIA() && no.length ? el('button', { type: 'button', class: 'btn sm-btn', title: 'Busca firmas que falten, vencimientos y nombres que no coincidan', text: 'Que los controle la IA', onclick: function () { pplLee(h, no.map(function (x) { return { x: x }; }), {}).then(function () { aprRe(c.id); }, function () { aprRe(c.id); }); aprRe(c.id); } }) : null);
  }
  function aprRe(id) { if (gOpen && gOpen.t === 'car' && gOpen.id === id && gOpen.tab === 'env') carFill(); }
  function aprPapeles(c) {
    var tk = 'https://www.tokkobroker.com/property/' + c.ed + '/#tab3', deTk = !!(c.ppu || (c.ed && !window.PRUEBA)), no = Object.keys(c.arN || {}).map(function (k) { return c.arN[k]; }), k = el('section', { class: 'g-sec apr-pp', 'data-s': 'doc' }, el('h3', { class: 'g-sec-h', text: 'Papeles' }));
    if (!aprListo(c)) { k.append(el('p', { class: 'hint', text: 'Buscando los papeles…' })); aprTrae(c).then(function () { aprRe(c.id); }, function () { k.lastChild.textContent = 'No se pudieron leer los papeles. Revisá la conexión.'; }); return k; }
    var D = aprDocs(c); if (D.length) k.append(el('div', { class: 'apr-2' }, aprVisor(c, D), aprCompara(c, D)));
    else k.append(deTk && !c.arT ? el('p', { class: 'hint', role: 'status', text: 'Trayendo los archivos de Tokko. Tarda un minuto y aparecen acá solos.' }) : el('div', { class: 'banner-lite warn' }, el('div', {}, el('b', { text: 'No hay ningún papel' }), el('p', { text: deTk ? 'No están acá ni en los archivos de Tokko. Pedíselos al asesor.' : 'Falta la autorización y el resto de los papeles.' }))));
    if (deTk && no.length) k.append(el('p', { class: 'sm apr-nt' }, (no.length === 1 ? 'Un archivo no se pudo traer (' : no.length + ' archivos no se pudieron traer (') + no.join(', ') + '): es un enlace o pesa más de 12 MB. ', el('a', { href: tk, target: '_blank', rel: 'noopener', text: 'Verlo en Tokko ↗' }))); return k;
  }

  /* ----- la pantalla ----- */
  function aprPane(c, ir) {
    var M = aprMira(c), F = c.fotos || [], f0 = F[0], s = c.sup || {}, k = el('div', { class: 'car-sec apr' }), TN = Object.assign(edTagNom(), c.tagN || {}), a = c.ase && gGet('asesores', c.ase);
    function nm(T, v) { return (T.filter(function (x) { return x[0] === String(v || ''); })[0] || ['', ''])[1]; } function va(q) { var n = k.querySelector('[data-s="' + q + '"]'); if (n) n.scrollIntoView({ block: 'start', behavior: 'smooth' }); else ir(q); }
    if (c.ed && !(ED_F[c.id] && ED_F[c.id].cur) && !window.PRUEBA) edFresco(c).then(function () { aprRe(c.id); }, function () {});
    k.append(el('div', { class: 'apr-cab' }, f0 ? el('button', { type: 'button', class: 'apr-f0', 'aria-label': 'Ver las fotos', onclick: function () { carVerFoto(c, 0); } }, carImg(f0), el('span', { text: F.length + (F.length === 1 ? ' foto' : ' fotos') })) : el('span', { class: 'apr-f0 ph' }, icon('home', 30)),
      el('div', { class: 'apr-x' }, el('b', { class: 'apr-pr', text: carOpTxt(c) || 'Sin precio' }), el('h3', { text: c.titulo || carTituloAuto(c) || aprTit(c) }), el('p', { class: 'sm', text: [aprTit(c), c.zona && c.zona.n].filter(Boolean).join(', ') }), el('p', { text: [carTot(c) ? carM2(carTot(c)) + ' m² totales' : '', +s.cub ? carM2(s.cub) + ' m² cubiertos' : '', +s.terr ? carM2(s.terr) + ' m² de terreno' : '', c.tipo === '31' ? '1 amb.' : +c.amb ? c.amb + ' amb.' : '', +c.dor ? c.dor + ' dorm.' : '', +c.ban ? c.ban + (+c.ban === 1 ? ' baño' : ' baños') : '', +c.coc ? c.coc + (+c.coc === 1 ? ' cochera' : ' cocheras') : ''].filter(Boolean).join(' · ') }),
        el('p', { class: 'sm apr-q' }, a ? aseAv(c.ase) : null, el('span', { text: [a ? aseName(c.ase) : 'Sin asesor', aprMin(aprDe(c)), c.envT ? ago(c.envT) : ''].filter(Boolean).join(' · ') }), c.ed ? el('a', { href: 'https://www.tokkobroker.com/property/' + c.ed + '/', target: '_blank', rel: 'noopener', text: 'Ficha en Tokko ↗' }) : null))));
    k.append(el('div', { class: 'apr-ok', role: 'list', 'aria-label': 'Control' }, M.map(function (x) { return el('button', { type: 'button', role: 'listitem', class: x.neutro ? 'ne' : x.ok ? 'si' : 'no', onclick: function () { if (x.k === 'doc') { var D = aprDocs(c), j = D.map(function (d) { return d.t || ''; }).indexOf(x.d); if (j >= 0 && APR.nodo && APR.nodo.n.isConnected) { var b = APR.nodo.n.querySelectorAll('.apr-ts button')[j]; if (b) b.click(); } } va(x.k); } }, el('i', { 'aria-hidden': 'true', text: x.neutro ? '?' : x.ok ? '✓' : '!' }), x.t); })));
    if (c.com) k.append(el('div', { class: 'banner-lite' }, el('div', {}, el('b', { text: 'Comentario de ' + (a ? aseName(c.ase) : 'quien la mandó') }), el('p', { text: c.com }))));
    var ob = (c.obs || []).slice().reverse(); if (ob.length) k.append(el('div', { class: 'banner-lite' }, el('div', {}, el('b', { text: 'Le habías pedido' }), ob.slice(0, 3).map(function (o) { return el('p', {}, o.x, el('span', { class: 'sm', text: ' · ' + [o.por, dmy(o.t)].filter(Boolean).join(', ') })); }))));
    var DF = c.ed ? edDif(c.b, c).filter(function (x) { return x.k !== 'est'; }) : []; if (DF.length) k.append(el('section', { class: 'g-sec' }, el('h3', { class: 'g-sec-h', text: 'Además cambia (' + DF.length + ')' }), el('div', { class: 'ed-l' }, DF.map(function (x) { return edFila(c, x, true); }))));
    k.append(aprPapeles(c));
    if (F.length) k.append(el('section', { class: 'g-sec', 'data-s': 'fot' }, el('h3', { class: 'g-sec-h', text: 'Fotos (' + F.length + ')' }), el('div', { class: 'apr-fs' }, F.map(function (f, i) { return el('button', { type: 'button', 'aria-label': 'Ver foto ' + (i + 1), onclick: function () { carVerFoto(c, i); } }, carImg(f), f.pl ? el('span', { text: 'Plano' }) : null); }))));
    if (c.desc) k.append(el('section', { class: 'g-sec', 'data-s': 'txt' }, el('h3', { class: 'g-sec-h', text: 'Descripción' }), el('p', { class: 'car-dtx', text: c.desc })));
    var D = [['Dirección exacta', aprTit(c)], ['Se publica como', carDirPub(c)], ['Zona', c.zona ? [c.zona.n, c.zona.sub].filter(Boolean).join(', ') : ''], ['Tipo', carTipoN(c.tipo)], ['Expensas', +c.exp ? '$ ' + fmtN(c.exp) : ''], ['Crédito hipotecario', c.apto === '1' ? 'Apto' : c.apto === '2' ? 'No apto' : ''], ['Antigüedad', c.ant && c.ant.t ? (c.ant.t === '0' ? 'A estrenar' : c.ant.t === '-1' ? 'En construcción' : (c.ant.n || '?') + ' años') : ''], ['Condición', c.cond ? nm(CAR_COND, c.cond) : ''], ['Ocupación', c.situ ? nm(CAR_SITU, c.situ) : ''], ['Orientación', c.ori ? nm(CAR_ORI, c.ori) : ''], ['Disposición', c.disp ? nm(CAR_DISP, c.disp) : ''], ['Llaves', c.llave], ['Notas internas', c.nota], ['Servicios y comodidades', (c.tags || []).map(function (t) { return TN[t]; }).filter(Boolean).join(', ')]].filter(function (x) { return x[1]; });
    k.append(el('section', { class: 'g-sec', 'data-s': 'dat' }, el('h3', { class: 'g-sec-h', text: 'Datos' }), el('dl', { class: 'car-dl' }, D.map(function (x) { return el('div', { class: x[0] === 'Servicios y comodidades' || x[0] === 'Notas internas' ? 'full' : '' }, el('dt', { text: x[0] }), el('dd', { text: x[1] })); }))));
    setTimeout(function () { if (gOpen && gOpen.t === 'car' && gOpen.id === c.id && gOpen.tab === 'env') gFoot(aprPie(c, ir)); }, 0); return k;
  }
  function aprPie(c, ir) {
    return [el('div', { class: 'apr-pie' }, el('button', { type: 'button', class: 'btn primary', text: 'Aprobar y publicar', title: 'Queda disponible en Tokko y sale en los portales', onclick: function () { aprSi(c, 1, ''); } }), el('button', { type: 'button', class: 'btn', text: esMovil() ? 'Pedir corrección' : 'Pedir una corrección', title: 'Vuelve al asesor con lo que falta', onclick: function () { carDevolver(c); } }),
      moreBtn([{ label: 'Aprobar con una observación', fn: function () { aprObs(c); } }, c.ed ? null : { label: 'Aprobar sin publicar todavía', fn: function () { aprSi(c, 0, ''); } }, { label: 'Corregir algún dato', fn: function () { ir('dat'); } }, c.ed ? { label: 'Abrir la ficha en Tokko', fn: function () { window.open('https://www.tokkobroker.com/property/' + c.ed + '/', '_blank', 'noopener'); } } : null, c.ppu ? null : { label: c.ed ? 'Descartar el pedido' : 'Borrar la carga', danger: true, fn: function () { if (c.ed) edDescarta(c); else carEliminar(c); } }]))];
  }
  /* si antes de aprobarla corrige algún dato, desde cualquier paso se vuelve a la revisión: se aprueba en un solo lugar */
  function aprVuelve() { return [el('button', { type: 'button', class: 'btn primary', text: 'Volver a la revisión', onclick: function () { gOpen.tab = 'env'; carFill(); try { $('#gpBody').scrollTop = 0; } catch (e) {} } })]; }
  edBarra = (function (o) { return function (c, tab) { return aprEs(c) && tab !== 'env' ? aprVuelve() : o.apply(this, arguments); }; })(edBarra);
  /* aprobada, pero con algo para resolver: queda como advertencia en la captación, a la vista del asesor y de la oficina */
  async function aprObs(c) {
    var ta = el('textarea', { rows: 3, placeholder: 'Ej.: falta la firma del cónyuge en la autorización' });
    var v = await showModal('Aprobar con una observación', el('div', { class: 'field' }, el('p', { class: 'sm', text: 'Se publica igual. La observación queda como advertencia en la captación: la ven ' + (c.ase ? aseName(c.ase) : 'el asesor') + ' y la oficina hasta que se resuelva.' }), ta), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Aprobar y publicar', onclick: function () { if (!ta.value.trim()) { ta.focus(); return; } closeModal(ta.value.trim()); } })]); if (v) aprSi(c, 1, v);
  }
  async function aprSi(c, pub, obs) {
    c = gGet('cargas', c.id) || c; var F = aprMira(c).filter(function (x) { return !x.ok; }).map(function (x) { return x.t.charAt(0).toLowerCase() + x.t.slice(1); });
    if (F.length && !obs && !(await confirmBox('¿Aprobarla igual?', 'Mirá esto antes: ' + F.join('; ') + '.', 'Aprobar igual', false))) return;
    if (c.ed) await edGuarda(c); else { await carSet(c, Object.assign({ estado: 'aprobada', aprT: new Date().toISOString(), aprPor: meName(), pubTk: pub }, obs ? { advA: obs } : {})); tkPasaYa('carga', c.id); }
    c = gGet('cargas', c.id) || c; if (c.estado !== 'aprobada') return; if (obs && c.ed) avNuevo(c.ed, obs, aprTit(c)); if (!robVa(c)) return; var n = aprL().length; APR.de = ''; closePanels(); gF.capTab = 'apr'; if (view !== 'cap') setView('cap'); else gRenderView();
    toast((pub ? 'Aprobada. En un minuto queda publicada en Tokko' : 'Aprobada. En un minuto queda cargada en Tokko, en tasación') + (c.ase ? ' y le avisamos a ' + aseName(c.ase).split(' ')[0] : '') + '.', n ? { action: { label: 'Ver la que sigue', fn: function () { var s = aprL()[0]; if (s) aprAbre(s.id); } }, ms: 9000 } : undefined);
  }
  function aprAbre(id) { APR.de = id; carAbrir(id, 'env'); }
  carRevisar = (function (o) { return function (c, F, ofi, ir) { return aprEs(c) ? aprPane(c, ir) : o.apply(this, arguments); }; })(carRevisar);
  edRevisar = (function (o) { return function (c, F, ofi, ro, ir) { return aprEs(c) ? aprPane(c, ir) : o.apply(this, arguments); }; })(edRevisar);
  /* al salir se vuelve a la lista de donde se abrió */
  carVolver = (function (o) { return function () { var de = !window.ASE_MODE && APR.de && gOpen && gOpen.t === 'car' && gOpen.id === APR.de, r = o.apply(this, arguments); if (de) { APR.de = ''; if (view === 'cap') { gF.capTab = 'apr'; gRenderView(); } } return r; }; })(carVolver);

  /* ----- la pestaña ----- */
  function aprFila(c) {
    var f0 = (c.fotos || [])[0], M = aprListo(c) ? aprMira(c).filter(function (x) { return !x.ok || x.d === 'aut'; }) : [], d = c.envT ? Math.floor((Date.now() - new Date(c.envT)) / 864e5) : 0, n = el('div', { class: 'apr-l' });
    if (!aprListo(c) && !APR.sel['l' + c.id]) { APR.sel['l' + c.id] = 1; aprTrae(c).then(function () { if (n.isConnected) n.replaceWith(aprFila(gGet('cargas', c.id) || c)); }, function () {}); }
    n.append(f0 ? el('span', { class: 'apr-li' }, carImg(f0)) : el('span', { class: 'apr-li ph' }, icon('home', 22)), el('div', { class: 'apr-lm' }, el('b', { text: aprTit(c) }), el('span', { class: 'sm', text: [carOpTxt(c), carTipoN(c.tipo), c.zona && c.zona.n].filter(Boolean).join(' · ') }), el('span', { class: 'sm apr-q' }, c.ase && gGet('asesores', c.ase) ? aseAv(c.ase) : null, [c.ase ? aseName(c.ase) : 'Sin asesor', aprMin(aprDe(c))].join(' · '))),
      el('div', { class: 'apr-lk' }, c.ed && !edPideOk(c) ? el('span', { text: edResumen(c, 3) }) : M.slice(0, 4).map(function (x) { return el('span', { class: x.ok ? 'si' : 'no' }, el('i', { 'aria-hidden': 'true', text: x.ok ? '✓' : '!' }), x.t); })), el('span', { class: 'apr-lt' + (d >= 1 ? ' tarde' : ''), text: c.envT ? (d >= 1 ? 'Espera hace ' + d + (d === 1 ? ' día' : ' días') : 'Llegó ' + ago(c.envT)) : '' }), el('button', { type: 'button', class: 'btn primary', text: 'Revisar', onclick: function () { aprAbre(c.id); } })); return n;
  }
  /* de cuándo es lo que vino de Tokko: así se sabe si la lista está al día */
  function aprAnda() { var a = tkJson(ROB_A.ppu), e = tkJson(ROB_A.ppuE), mal = e.t && (!a.t || e.t > a.t); return el('p', { class: 'sm apr-an', role: 'status', text: mal ? 'No se pudo mirar Tokko ' + ago(e.t) + '. Se vuelve a probar en unos minutos.' : a.t ? 'Tokko revisado ' + ago(a.t) + '.' : '' }); }
  function aprVista() {
    var L = aprL(), ob = G.cargas.filter(function (c) { return !c.virt && c.estado === 'observada'; }), lim = Date.now() - 7 * 864e5, he = G.cargas.filter(function (c) { return !c.virt && (c.estado === 'aprobada' || c.estado === 'tokko') && (!c.ed || edPideOk(c)) && !c.sinOk && new Date(c.aprT || c.tkT || 0) > lim; }).sort(function (a, b) { return String(a.aprT || a.tkT) < String(b.aprT || b.tkT) ? 1 : -1; });
    if (!window.PRUEBA && Date.now() - APR.pide > 24e4) { APR.pide = Date.now(); colaPon({ k: 'ppu', id: 'ppu' }); }   /* que mire Tokko ahora, sin esperar los diez minutos */
    function sec(t, S, f) { return S.length ? el('section', { class: 'g-sec' }, el('h3', { class: 'g-sec-h', text: t }), el('div', { class: 'apr-ls' }, S.map(f))) : null; }
    function chica(c, tx, cls) { var f0 = (c.fotos || [])[0]; return el('button', { type: 'button', class: 'apr-l ch', onclick: function () { aprAbre(c.id); } }, f0 && (f0.th || f0.u) ? el('span', { class: 'apr-li' }, carImg(f0)) : c.foto0 ? el('span', { class: 'apr-li' }, el('img', { src: c.foto0, alt: '', referrerpolicy: 'no-referrer' })) : el('span', { class: 'apr-li ph' }, icon('home', 18)), el('span', { class: 'apr-lm' }, el('b', { text: aprTit(c) }), el('span', { class: 'sm', text: tx })), el('span', { class: 'tag ' + cls[0], text: cls[1] })); }
    return el('div', { class: 'tk-pane apr-pa' }, L.length ? el('div', { class: 'apr-ls' }, L.map(aprFila)) : el('div', { class: 'apr-va' }, icon('check', 26), el('b', { text: 'No hay nada para aprobar' }), el('p', { text: 'Cuando un asesor cargue una propiedad acá, o en Tokko la deje en tasación con «Para publicar», aparece en esta lista y te llega el aviso.' })),
      sec('Devueltas, las está corrigiendo el asesor', ob, function (c) { var o = (c.obs || []).slice(-1)[0] || {}; return chica(c, [c.ase ? aseName(c.ase) : '', o.x ? '«' + o.x + '»' : '', o.t ? ago(o.t) : ''].filter(Boolean).join(' · '), ['warn', 'Falta corregir']); }),
      sec('Aprobadas en los últimos 7 días', he.slice(0, 12), function (c) { var es = c.estado === 'tokko' ? (c.ed ? 2 : TKD.est[c.tid] || +c.tkEst) : 0; return chica(c, [c.ase ? aseName(c.ase) : '', c.aprPor ? 'la aprobó ' + c.aprPor : c.tkPor ? 'aprobada en Tokko' : '', c.aprT || c.tkT ? ago(c.aprT || c.tkT) : ''].filter(Boolean).join(' · '), c.estado === 'aprobada' ? (robMira(c) || c.choque ? ['late', 'No pasó a Tokko'] : ['soon', 'Pasando a Tokko']) : es === 1 ? ['soon', 'En Tokko, en tasación'] : ['ok', 'Publicada']); }), aprAnda());
  }
  /* cuántas esperan, siempre a la vista: en el menú, en la pestaña y arriba de Publicadas */
  function aprNum() { var b = document.querySelector('#side .vbtn[data-v="cap"]'), s = b && b.querySelector('.bn'), n; if (!b || window.ASE_MODE) return; n = aprL().length; if (!s) { if (!n) return; s = el('span', { class: 'bn alert', id: 'capN' }); b.append(s); } if (s.hidden === !n && s.textContent === String(n)) return; s.hidden = !n; s.textContent = n; s.title = n === 1 ? '1 propiedad para aprobar' : n + ' propiedades para aprobar'; }
  function aprLlega() {
    if (window.ASE_MODE || !canGestion() || !gReady.cargas) return; var L = aprL(), S = {}; L.forEach(function (c) { S[c.id + '|' + (c.envT || '')] = c; }); if (!APR.vi) { APR.vi = S; return; }
    var N = Object.keys(S).filter(function (k) { return !APR.vi[k]; }).map(function (k) { return S[k]; }); APR.vi = S; if (!N.length || (gOpen ? gOpen.t === 'car' && gOpen.id === N[0].id : view === 'cap' && gF.capTab === 'apr')) return;   /* si ya la está mirando, no hace falta */
    toast(N.length === 1 ? 'Para aprobar: ' + aprTit(N[0]) + (N[0].ase ? ', de ' + aseName(N[0].ase) : '') + '.' : 'Llegaron ' + N.length + ' propiedades para aprobar.', { ms: 15000, action: { label: N.length === 1 ? 'Revisar' : 'Verlas', fn: function () { if (N.length === 1) aprAbre(N[0].id); else { try { closePanels(); } catch (e) {} gF.capTab = 'apr'; setView('cap'); } } } });
  }
  gRefresh = (function (o) { return function () { try { aprNum(); aprLlega(); } catch (e) { console.error(e); } return o.apply(this, arguments); }; })(gRefresh);
  CAP_TK.push('apr');
  capTabsLista = (function (o) { return function () { var L = o.apply(this, arguments); if (canGestion() && !window.ASE_MODE) L.splice(1, 0, ['apr', 'Para aprobar', aprL().length || null]); return L; }; })(capTabsLista);
  renderCap = (function (o) { return function (box) {
    var r = o.apply(this, arguments); try { var L = (gF.capTab || 'act') === 'act' && !window.ASE_MODE ? aprL() : [], tb = L.length && box.querySelector(':scope > [role=tablist]'); if (tb) tb.after(el('div', { class: 'tk-act apr-av' }, el('div', {}, el('b', { text: L.length === 1 ? 'Hay una propiedad para aprobar' : 'Hay ' + L.length + ' propiedades para aprobar' }), el('span', { class: 'sm', text: L.slice(0, 3).map(function (c) { return aprTit(c) + (c.ase ? ' (' + aseName(c.ase) + ')' : ''); }).join(', ') + (L.length > 3 ? ' y ' + (L.length - 3) + ' más' : '') })), el('button', { type: 'button', class: 'btn primary', text: L.length === 1 ? 'Revisar' : 'Verlas', onclick: function () { if (L.length === 1) aprAbre(L[0].id); else { gF.capTab = 'apr'; gRenderView(); } } }))); } catch (e) { console.error(e); } return r;
  }; })(renderCap);

  /* ===== el asesor: las que tiene en tasación, para mandarlas a aprobar ===== */
  /* se abre en los papeles, que es lo que la oficina mira primero. Es un pedido como el de volver a publicar: pasa por la oficina */
  async function aprPide(tid) {
    var ya = edAbierto(tid), fin; if (ya && ya.estado !== 'borrador') { carAbrir(ya.id, 'env'); return; } if (!window.ASE_MODE || !aseLive()) { toast('Esto lo hace el asesor desde su portal.'); return; }
    fin = tasBusy('Abriendo la ficha…'); try { var c = ya || await edNuevo(tid); if (+((c.b || {}).est) !== 1) { fin(); toast(+((c.b || {}).est) === 2 ? 'Ya está publicada en Tokko.' : 'Ya no está en tasación en Tokko.'); return; } await carSet(c, { est: 2, estM: null }); fin(); carAbrir(c.id, 'doc'); } catch (e) { fin(); toast(e.message || 'No se pudo abrir la ficha.', { kind: 'error' }); }
  }
  /* lo que el asesor manda para aprobar le suena a la oficina en el momento */
  edPone = (function (o) { return function (c, f) { return o.apply(this, arguments).then(function (r) { if (r === 'si' && window.ASE_MODE && f.estado === 'revision') colaPon({ k: 'apr', id: c.id }); return r; }); }; })(edPone);
  function aprPidePub(c) { return !!(window.ASE_MODE && c.ed && edPideOk(c) && +((c.b || {}).est) === 1 && (c.estado === 'borrador' || c.estado === 'observada')); }
  function aprFaltan(c) { var T = {}; pplVivos(edPapeles(c).get() || {}).forEach(function (x) { T[x.t || ''] = 1; }); return ['aut', 'tit', 'dni'].filter(function (t) { return !T[t]; }).map(function (t) { return { aut: 'la autorización firmada', tit: 'el título o la escritura', dni: 'el DNI de los dueños' }[t]; }); }
  function aprY(L) { return L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1] : L[0] || ''; }
  edDocs = (function (o) { return function (c) { var k = o.apply(this, arguments); if (aprPidePub(c)) k.prepend(el('div', { class: 'banner-lite' }, el('div', {}, el('b', { text: 'Para publicarla' }), el('p', { text: 'La oficina necesita la autorización firmada, el título y el DNI de los dueños. Subilos acá y tocá «' + (c.estado === 'observada' ? 'Volver a enviar' : 'Pedir a la oficina') + '». Si ya están en los archivos de Tokko, mandala igual.' })))); return k; }; })(edDocs);
  edGuarda = (function (o) { return async function (c) {
    c = gGet('cargas', c.id) || c; if (aprPidePub(c)) { try { await legLee(edPapeles(c), true); } catch (e) {} var F = aprFaltan(c); if (F.length && !(await confirmBox('¿La mandás así?', 'Acá falta subir ' + aprY(F) + '. Si ' + (F.length === 1 ? 'está' : 'están') + ' en los archivos de Tokko, la oficina ' + (F.length === 1 ? 'lo' : 'los') + ' ve igual.', 'Mandarla', false))) return; }
    return o.apply(this, arguments);
  }; })(edGuarda);
