  /* ===================== Las presentaciones de la inducción, para los asesores =====================
     La oficina sube el PDF de cada una en Onboarding → «Presentaciones». Se guarda lámina por lámina, como imagen, y a cada asesor se le abre
     recién cuando termina ese encuentro, según las fechas de su grupo. No alcanza con no mostrar el botón: antes de esa hora, firestore.rules no se la da.
       induccion/{n}             { p: cuántas láminas, v: versión, r: ancho / alto, t: cuándo se subió, por }
       induccion/{n}/hojas/{v-i} { d: la imagen, x: su texto, para quien usa lector de pantalla } */
  var CLA = { M: null, p: null, S: {}, sale: null, traga: 0 };
  function claCol() { var d = tfDb(); return d ? d.collection('induccion') : null; }
  function claHojas(n) { return tfDb().collection('induccion/' + n + '/hojas'); }
  function claLee(otra) {
    if (!otra && CLA.M) return Promise.resolve(CLA.M); if (CLA.p) return CLA.p; var c = claCol(); if (!c) return Promise.resolve({});
    return CLA.p = c.get().then(function (s) { var M = {}; s.docs.forEach(function (d) { var x = d.data() || {}; if (+x.p > 0) M[d.id] = { p: +x.p, v: String(x.v || ''), r: +x.r || 16 / 9, t: String(x.t || '') }; }); CLA.M = M; CLA.p = null; return M; }, function () { CLA.p = null; return CLA.M || {}; });
  }
  /* a qué hora termina el encuentro n del grupo de este asesor */
  function claFin(o, n) { var f = o && !o.exp && !o.est && o.f && o.f[n - 1]; return f ? new Date(f + 'T' + ((o.grupo && o.grupo.hasta) || '18:00') + ':00-03:00').getTime() : 0; }
  function claVe(o, n) { var t = claFin(o, n); return !!t && Date.now() > t && !!(CLA.M || {})[n]; }

  /* el onboarding viaja en el portal de cada asesor. Se publica cuando ya se leyó (antes podía salir vacío) y, si cambia una fecha o se toma lista, en el momento */
  var OBL = { p: 0, c: 0 };
  portalSync = (function (f) { return function () { if (!window.ASE_MODE && gDb && !(OBL.p && OBL.c)) return; return f.apply(this, arguments); }; })(portalSync);
  setTimeout(function () { if (!(OBL.p && OBL.c)) { OBL.p = OBL.c = 1; try { portalSync(); } catch (e) {} } }, 25000);
  function obLeido(k) { OBL[k] = 1; try { portalSync(); } catch (e) {} }

  /* ----- «Mi onboarding»: el botón, en cada encuentro que ya pasó ----- */
  function claPone(a) {
    var o = aseOnbData(a), P = document.querySelector('#gpBody .g-pane.ao'); if (!P || !o || o.viejo || o.exp || o.est) return; var ult = 0;
    P.querySelectorAll('.ao-enc > details').forEach(function (d, i) {
      var n = i + 1, s = d.querySelector('summary'); if (!s || s.querySelector('.ao-pz') || !(CLA.M || {})[n]) return;
      if (!claVe(o, n)) { var c = d.querySelector('.ao-ed'); if (c && !c.querySelector('.ao-pn')) c.append(el('p', { class: 'sm ao-pn', text: 'La presentación se habilita cuando termina el encuentro.' })); return; }
      ult = n; s.classList.add('cpz'); s.insertBefore(el('button', { type: 'button', class: 'btn sm-btn ao-pz', 'aria-label': 'Ver la presentación del Encuentro ' + n, onclick: function (e) { e.preventDefault(); e.stopPropagation(); claVer(n); } }, icon('tele', 15), 'Presentación'), s.querySelector('.ao-ec'));
    });
    var pie = ult && P.querySelector('.ao-prox .row-wrap'); if (pie && !pie.querySelector('.ao-re')) pie.append(el('button', { type: 'button', class: 'btn ao-re', onclick: function () { claVer(ult); } }, icon('tele', 16), 'Repasar el Encuentro ' + ult));
  }
  aseOnb = (function (f) { return function (a) { var r = f.apply(this, arguments); try { claPone(a); if (!CLA.M) claLee().then(function () { if (gOpen && gOpen.t === 'ase' && gOpen.id === a.id && gOpen.tab === 'onb') claPone(a); }); } catch (e) { console.error(e); } return r; }; })(aseOnb);

  /* ----- verla: una debajo de la otra. En el celular, un toque agranda la lámina ----- */
  function claVer(n) {
    var m = (CLA.M || {})[n], E = OB_ENC[n - 1]; if (!m || !E || document.getElementById('clav')) return; var H = [], k = 0, mio = 0, avisado = 0, ob = null, dedo = false; try { dedo = matchMedia('(pointer: coarse)').matches; } catch (e) {}
    var nn = el('span', { class: 'cv-n', text: '1 de ' + m.p }), L = el('div', { class: 'cv-l', tabindex: '0', 'aria-label': 'Láminas' });
    function b(ic, t, fn, c) { return el('button', { type: 'button', class: 'cv-b' + (c ? ' ' + c : ''), 'aria-label': t, title: t, onclick: fn }, icon(ic, 20)); }
    var w = el('dialog', { id: 'clav', 'aria-label': 'Presentación del Encuentro ' + n }, el('div', { class: 'cv-c' }, el('div', { class: 'cv-t' }, el('b', { text: E.t }), el('span', { text: 'Encuentro ' + n })), nn, b('left', 'Anterior', function () { va(k - 1); }, 'pc'), b('right', 'Siguiente', function () { va(k + 1); }, 'pc'), b('x', 'Cerrar', function () { sale(); })), L);
    function va(i) { i = Math.max(0, Math.min(m.p - 1, i)); var h = H[i], solo = h.offsetHeight * 1.6 > L.clientHeight; L.scrollTop = h.offsetTop - L.offsetTop - (solo ? (L.clientHeight - h.offsetHeight) / 2 : 4); marca(i); }
    function marca(i) { k = i; nn.textContent = (i + 1) + ' de ' + m.p; }
    /* la primera que se ve por lo menos hasta la mitad; abajo de todo, la última */
    function cual() { var t = L.scrollTop, j = 0; if (t + L.clientHeight >= L.scrollHeight - 6) j = m.p - 1; else while (j < m.p - 1 && H[j].offsetTop - L.offsetTop + H[j].offsetHeight / 2 < t) j++; marca(j); }
    function trae(i) {
      var h = H[i]; if (!h || h.dataset.ya) return; h.dataset.ya = 1;
      claHojas(n).doc(m.v + '-' + (i + 1)).get().then(function (d) { if (!dbEx(d)) throw new Error('no está'); var x = d.data() || {}; h.replaceChildren(el('img', { src: x.d, alt: 'Lámina ' + (i + 1) + (x.x ? ': ' + x.x : ''), draggable: 'false' })); }).catch(function (e) {
        delete h.dataset.ya; if (avisado || mio) return; avisado = 1; var no = /permission/i.test((e && (e.code || e.message)) || ''); L.replaceChildren(el('p', { class: 'cv-no', text: no ? 'Esta presentación se habilita cuando termina el encuentro.' : 'No se pudo abrir. Revisá la conexión y probá de nuevo.' })); nn.textContent = ''; });
    }
    for (var i = 0; i < m.p; i++) H.push(el('div', { class: 'cv-h', 'data-i': i }));
    L.append.apply(L, (dedo ? [el('p', { class: 'cv-to', text: 'Tocá una lámina para agrandarla, o girá el celular.' })] : []).concat(H)); w.style.setProperty('--r', m.r);
    L.addEventListener('scroll', function () { if (!avisado) cual(); }, { passive: true });
    L.addEventListener('click', function (e) { var h = dedo && e.target.closest('.cv-h'); if (!h || !h.querySelector('img')) return; var q = h.getBoundingClientRect(), fx = (e.clientX - q.left) / q.width, on = h.classList.toggle('zo'); if (on) h.scrollLeft = fx * h.scrollWidth - h.clientWidth / 2; });
    w.addEventListener('keydown', function (e) { var d = /^(ArrowRight|ArrowDown|PageDown| )$/.test(e.key) ? 1 : /^(ArrowLeft|ArrowUp|PageUp)$/.test(e.key) ? -1 : 0; if (e.key === ' ' && e.target.closest('button')) return; if (d) { e.preventDefault(); va(k + d); } else if (e.key === 'Home') { e.preventDefault(); va(0); } else if (e.key === 'End') { e.preventDefault(); va(m.p - 1); } });
    w.addEventListener('cancel', function (e) { e.preventDefault(); sale(); });
    function sale(atras) { if (mio) return; mio = 1; CLA.sale = null; if (ob) ob.disconnect(); try { w.close(); } catch (e) {} w.remove(); if (!atras && history.state && history.state.clav) { CLA.traga = 1; history.back(); } }
    document.body.append(w); w.showModal(); L.focus(); CLA.sale = sale; try { history.pushState(Object.assign({}, history.state, { clav: 1 }), '', location.href); } catch (e) {}
    if (window.IntersectionObserver) { ob = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) trae(+x.target.dataset.i); }); }, { root: L, rootMargin: '130% 0px' }); H.forEach(function (h) { ob.observe(h); }); } else H.forEach(function (h, i) { trae(i); });
    trae(0);
  }
  /* «atrás» del celular cierra la presentación, no la pantalla de abajo */
  window.addEventListener('popstate', function (e) { if (CLA.traga) { CLA.traga = 0; e.stopImmediatePropagation(); } else if (CLA.sale) { e.stopImmediatePropagation(); CLA.sale(true); } }, true);

  /* ----- la oficina: abrirlas para dar la clase y subir lo que ven los asesores ----- */
  function claImg(c) { var L = [['image/webp', 0.86], ['image/webp', 0.7], ['image/jpeg', 0.84], ['image/jpeg', 0.68], ['image/jpeg', 0.5]], d = ''; for (var i = 0; i < L.length; i++) { d = c.toDataURL(L[i][0], L[i][1]); if (d.indexOf('data:' + L[i][0]) === 0 && d.length < 7e5) break; } return d; }
  /* el texto de la lámina: un PDF lo trae en pedacitos, a veces letra por letra; el espacio se deduce de lo que hay entre uno y otro */
  function claTexto(T) {
    var o = '', a = null; (T.items || []).forEach(function (t) { if (!t.str) return; var x = t.transform[4], y = t.transform[5], h = Math.abs(t.transform[3]) || t.height || 10; if (a && (Math.abs(y - a.y) > h * 0.5 || x - a.x > h * 0.17 || x < a.x - h)) o += ' '; o += t.str; a = { y: y, x: x + t.width }; }); return o.replace(/\s+/g, ' ').trim().slice(0, 1500);
  }
  /* «Inducción 3 · Prospección.pdf» es del Encuentro 3 */
  function claNum(s) { var x = /(?:^|\D)(1[0-2]|0?[1-9])(?!\d)/.exec(String(s || '').replace(/\.pdf$/i, '').replace(/\s*\(\d+\)\s*$/, '')); return x ? +x[1] : 0; }
  async function claSube(n, file) {
    CLA.S[n] = [0, 0]; claPinta(); var antes = (CLA.M || {})[n], v = uid().slice(1, 7), T = 0, r = 16 / 9;
    try {
      var J = await loadPdfJs(), pdf = await J.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise, H = claHojas(n); T = Math.min(80, pdf.numPages);
      for (var i = 1; i <= T; i++) {
        CLA.S[n] = [i, T]; claPinta(); var pg = await pdf.getPage(i), v1 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 1600 / Math.max(v1.width, v1.height) }), c = document.createElement('canvas'), tx = ''; c.width = Math.round(vp.width); c.height = Math.round(vp.height); if (i === 1) r = Math.round(c.width / c.height * 1e4) / 1e4;
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); await pg.render({ canvasContext: g, viewport: vp, intent: 'print' }).promise;   // «print» no espera a que la pestaña esté a la vista
        try { tx = claTexto(await pg.getTextContent()); } catch (e) {}
        await H.doc(v + '-' + i).set({ d: claImg(c), x: tx }); pg.cleanup();
      }
      var m = { p: T, v: v, r: r, t: new Date().toISOString(), por: meName() }; await claCol().doc(String(n)).set(m); CLA.M = Object.assign({}, CLA.M); CLA.M[n] = m; delete CLA.S[n]; claPinta();
      if (antes) for (var k = 1; k <= antes.p; k++) H.doc(antes.v + '-' + k).delete().catch(function () {});
      return true;
    } catch (e) { console.error(e); delete CLA.S[n]; claPinta(); toast('No se pudo subir la del Encuentro ' + n + ' (' + ((e && (e.code || e.message)) || 'error') + ').', { kind: 'error' }); return false; }
  }
  async function claElige(n, F) {
    if (window.PRUEBA) { toast('En la práctica se ven las presentaciones reales, pero no se cambian.'); return; }
    var P = F.length === 1 ? [[n, F[0]]] : F.map(function (f) { return [claNum(f.name), f]; }), mal = P.filter(function (x, i) { return !x[0] || P.some(function (y, j) { return j < i && y[0] === x[0]; }); }), ok = 0;
    if (mal.length) { toast('No sé de qué encuentro es «' + mal[0][1].name + '». Subila desde el botón de ese encuentro.', { kind: 'error' }); return; }
    if (F.length === 1 && claNum(F[0].name) && claNum(F[0].name) !== n) { var si = await confirmBox('¿Es la del Encuentro ' + n + '?', 'El archivo se llama «' + F[0].name + '».', 'Sí, subirla', false); indPres(false); if (!si) return; }
    P.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (x) { CLA.S[x[0]] = [0, 0]; }); claPinta();
    for (var i = 0; i < P.length; i++) if (await claSube(P[i][0], P[i][1])) ok++;
    if (ok) toast(P.length === 1 ? 'Listo. Cada asesor la ve cuando termina el Encuentro ' + P[0][0] + '.' : 'Listo: subí ' + ok + ' presentaciones. Cada asesor las va viendo a medida que pasan los encuentros.');
  }
  async function claQuita(n) {
    var m = (CLA.M || {})[n]; if (!m || window.PRUEBA) return; try { await claCol().doc(String(n)).delete(); CLA.M = Object.assign({}, CLA.M); delete CLA.M[n]; claPinta(); toast('Los asesores ya no ven la del Encuentro ' + n + '.'); for (var k = 1; k <= m.p; k++) claHojas(n).doc(m.v + '-' + k).delete().catch(function () {}); } catch (e) { toast('No se pudo quitar. Revisá la conexión.', { kind: 'error' }); }
  }
  function claFila(E, i) {
    var n = i + 1, l = str(obInd.links[n]), m = (CLA.M || {})[n], s = CLA.S[n], inp = el('input', { type: 'file', accept: 'application/pdf,.pdf', multiple: true, class: 'cla-i', tabindex: '-1', 'aria-label': 'PDF del Encuentro ' + n });
    inp.addEventListener('change', function () { var F = Array.prototype.slice.call(inp.files || []); inp.value = ''; if (F.length) claElige(n, F); }); function sube() { inp.click(); }
    return el('li', { class: 'cla-f' }, el('span', { class: 'ind-n', text: String(n) }),
      el('div', { class: 'cla-t' }, el('b', { text: E.t }), el('span', { class: 'sm', text: s ? (s[1] ? 'Subiendo ' + s[0] + ' de ' + s[1] + '…' : 'En espera…') : !CLA.M ? '' : m ? m.p + (m.p === 1 ? ' lámina' : ' láminas') + ' · ' + dmy(m.t).slice(0, 5) : 'Falta subirla' })),
      el('div', { class: 'cla-a' }, l ? el('a', { class: 'btn sm-btn', href: l, target: '_blank', rel: 'noopener', 'aria-label': 'Abrir la presentación del Encuentro ' + n }, icon('ext', 14), 'Abrir') : null, s || !CLA.M ? null : m ? moreBtn([{ label: 'Verla como la ve el asesor', fn: function () { claVer(n); } }, { label: 'Subir otra versión', fn: sube }, { sep: true }, { label: 'Que los asesores no la vean', danger: true, fn: function () { claQuita(n); } }]) : el('button', { type: 'button', class: 'btn sm-btn', text: 'Subir el PDF', onclick: sube }), inp));
  }
  function claPinta() { var u = document.querySelector('#modal .cla-l'); if (u) u.replaceChildren.apply(u, OB_ENC.map(claFila)); }
  indPres = (function (f) { return function (ed) {
    if (ed) return f.apply(this, arguments);
    $('#modal').classList.add('wide');
    var p = showModal('Presentaciones de la inducción', el('div', { class: 'ind-m' }, el('p', { class: 'hint', text: '«Abrir» es para dar la clase. Lo que subís acá es lo que ven los asesores en «Mi onboarding»: cada una se les habilita sola cuando termina ese encuentro, sin tus notas.' }), el('ul', { class: 'ind-pl cla-l' })), [
      el('button', { type: 'button', class: 'btn ghost', text: 'Cambiar los links', onclick: function () { closeModal('ed'); } }), el('button', { type: 'button', class: 'btn primary', text: 'Listo', onclick: function () { closeModal(null); } })]);
    claPinta(); claLee(true).then(claPinta); return p.then(function (r) { $('#modal').classList.remove('wide'); if (r === 'ed') f(true); });
  }; })(indPres);
  /* en la ventana de cada encuentro: si a los asesores les falta esa presentación, se dice */
  function claAviso(n) {
    var c = el('p', { class: 'sm cla-av' }); claLee().then(function (M) { if (M[n]) c.textContent = 'Los asesores la ven en «Mi onboarding» desde que termina este encuentro.'; else c.replaceChildren('Los asesores todavía no tienen esta presentación. ', el('button', { type: 'button', class: 'linkbtn', text: 'Subirla', onclick: function () { closeModal(null); setTimeout(function () { indPres(false); }, 60); } })); }); return c;
  }
