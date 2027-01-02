
  /* ===================== Las fotos de una propiedad, sin salir de la plataforma =====================
     En las listas de parecidas (la competencia, «¿Está en precio?», los comparables de una tasación) se toca la foto y se ven todas, con cómo era, los números y a quién preguntarle.
     Las de las vendidas de la red quedaron guardadas una por una (vendidos/f-{número}, Blue.gs); las de las publicadas se leen de su ficha en el momento. Cada una se pide una sola vez. */
  var FOV = { ven: {}, pub: {}, sale: null, traga: 0 };
  function fovVen(i) {
    if (!i) return Promise.resolve(null); if (FOV.ven[i]) return FOV.ven[i]; return (FOV.ven[i] = window.PRUEBA ? Promise.resolve(venDemoF(i)) : tfDb().collection('vendidos').doc('f-' + i).get().then(function (d) {
      var x = dbEx(d) ? tkJson((d.data() || {}).j) : null; if (!x) return null; x.f = (x.f || []).map(function (n) { return 'https://static.tokkobroker.com/pictures/' + i + '_' + n; }); return x; }).catch(function () { delete FOV.ven[i]; return null; }));
  }
  function fovPub(i) { if (!i) return Promise.resolve(null); if (FOV.pub[i]) return FOV.pub[i]; return (FOV.pub[i] = (window.PRUEBA ? Promise.resolve({ fi: {} }).then(function (j) { j.fi[i] = venDemoF(i); return j; }) : busPide('fi', 0, 0, { i: [i] })).then(function (j) { var x = ((j || {}).fi || {})[i]; if (!x) delete FOV.pub[i]; return x || null; }, function () { delete FOV.pub[i]; return null; })); }
  /* la foto de una lista, para tocar */
  function fovMini(f, cls, n, nom, abre) { return el('button', { type: 'button', class: 'fov-m ' + cls, 'aria-label': (n === 1 ? 'Ver la foto de ' : 'Ver las fotos de ') + (nom || 'la propiedad'), onclick: abre }, fotoImg(f, 'fov-mi'), n > 1 ? el('span', { class: 'fov-mn', 'aria-hidden': 'true' }, icon('camera', 13), String(n)) : null); }
  /* o: t (la dirección), z (la zona), f (las fotos que ya se tienen), n (cuántas hay), carga (trae el resto) y cuerpo(datos) → lo que va al lado */
  function fovAbre(o) {
    if (FOV.sale) FOV.sale(); var F = (o.f || []).slice(), i = 0, mio = 0, quieto = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, w = el('dialog', { class: 'fov', 'aria-label': 'Fotos de ' + (o.t || 'la propiedad') }), ti = el('div', { class: 'fov-t', tabindex: '0', 'aria-label': 'Fotos' }), num = el('span', { class: 'fov-n', role: 'status' }), cu = el('div', { class: 'fov-d' }), cerca = !!o.carga;
    function flecha(s) { return el('button', { type: 'button', class: 'fov-a ' + (s < 0 ? 'izq' : 'der'), 'aria-label': s < 0 ? 'Foto anterior' : 'Foto siguiente', onclick: function () { va(i + s); } }, icon(s < 0 ? 'left' : 'right', 22)); } var iz = flecha(-1), de = flecha(1);
    function pone() { Array.prototype.forEach.call(ti.children, function (s, k) { var im = s.firstChild; if (im && im.tagName === 'IMG' && !im.getAttribute('src') && Math.abs(k - i) < 3) im.src = F[k]; }); }
    function cuenta() { num.textContent = cerca ? (F.length > 1 ? (i + 1) + ' de ' + F.length : 'Trayendo las demás fotos…') : F.length > 1 ? (i + 1) + ' de ' + F.length : ''; num.hidden = !num.textContent; iz.hidden = de.hidden = F.length < 2; }
    function va(k) { var da = k < 0 || k >= F.length; i = (k + F.length) % F.length; pone(); ti.scrollTo({ left: i * ti.clientWidth, behavior: da || quieto ? 'auto' : 'smooth' }); cuenta(); }
    function arma() {
      ti.replaceChildren.apply(ti, F.length ? F.map(function (u, k) { var im = el('img', { alt: 'Foto ' + (k + 1) + ' de ' + (o.t || 'la propiedad'), referrerpolicy: 'no-referrer', draggable: 'false' }), s = el('div', { class: 'fov-s' }, im); im.addEventListener('error', function () { var c = im.getAttribute('src') || ''; if (!c) return; if (c.indexOf('wsrv.nl') < 0) { im.src = proxImg(u, 1400); return; } s.replaceChildren(el('p', { text: 'Esta foto ya no está.' })); }); return s; }) : [el('div', { class: 'fov-s' }, el('p', { text: cerca ? 'Trayendo las fotos…' : 'No hay fotos guardadas.' }))]); pone(); cuenta();
    }
    ti.addEventListener('scroll', function () { var k = Math.round(ti.scrollLeft / Math.max(1, ti.clientWidth)); if (k !== i && k >= 0 && k < F.length) { i = k; pone(); cuenta(); } }, { passive: true });
    w.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' && F.length > 1) { e.preventDefault(); va(i + 1); } if (e.key === 'ArrowLeft' && F.length > 1) { e.preventDefault(); va(i - 1); } }); window.addEventListener('resize', acomoda); function acomoda() { ti.scrollLeft = i * ti.clientWidth; }
    function sale(atras) { if (mio) return; mio = 1; FOV.sale = null; window.removeEventListener('resize', acomoda); try { w.close(); } catch (e) {} w.remove(); if (atras !== true && history.state && history.state.fov) { FOV.traga = 1; history.back(); } }
    w.addEventListener('cancel', function (e) { e.preventDefault(); sale(); }); w.addEventListener('click', function (e) { if (e.target === w) sale(); });
    function datos(d) { cu.replaceChildren.apply(cu, [el('div', { class: 'fov-h' }, el('div', {}, el('h2', { text: o.t || 'Propiedad' }), o.z ? el('span', { class: 'sm', text: o.z }) : null), el('button', { type: 'button', class: 'icon-btn fov-x', 'aria-label': 'Cerrar las fotos', onclick: sale }, icon('x', 18)))].concat(o.cuerpo(d) || []).filter(Boolean)); }
    arma(); datos(null); w.append(el('div', { class: 'fov-v' }, ti, iz, de, num), cu); document.body.append(w); w.showModal(); ti.focus(); FOV.sale = sale; try { history.pushState(Object.assign({}, history.state, { fov: 1 }), '', location.href); } catch (e) {}
    if (o.carga) o.carga().then(function (d) { if (mio) return; cerca = false; if (d) { var N = (d.f || []).filter(function (u) { return !F.some(function (y) { return fotoKey(y) === fotoKey(u); }); }); if (N.length) { F = F.concat(N); var k = i; arma(); i = k; acomoda(); } datos(d); } if (!F.length) arma(); cuenta(); });
  }
  window.addEventListener('popstate', function (e) { if (FOV.traga) { FOV.traga = 0; e.stopImmediatePropagation(); } else if (FOV.sale) { e.stopImmediatePropagation(); FOV.sale(true); } }, true);
  /* los números, en una grilla: solo los que se saben */
  function fovNum(L) { L = L.filter(function (x) { return x && x[1]; }); return L.length ? el('dl', { class: 'fov-l' }, L.map(function (x) { return el('div', {}, el('dt', { text: x[0] }), el('dd', { text: x[1] })); })) : null; }
  /* cómo era: el estado, si da al frente, y las comodidades que pesan en el precio */
  function fovComo(c, d, era) { var t = d ? tbuCarac(c, d).split('\n').filter(Boolean) : []; return t.length ? el('div', { class: 'fov-c' }, el('b', { text: era ? 'Cómo era' : 'Cómo es' }), el('ul', {}, t.map(function (x) { return el('li', { text: x }); }))) : null; }
  function fovAnios(a) { return a === 0 || a === '0' ? 'A estrenar' : a ? a + (+a === 1 ? ' año' : ' años') : ''; }
  /* una vendida o alquilada de la red */
  function venVer(o) {
    var al = o.op === 'a', r = o.pub ? o.p / o.pub - 1 : null, of = o.of ? 'Coldwell ' + String(o.of).replace(/^coldwell( banker)?\s*/i, '') : '', u = venLink(o), h = +o.h ? fmtN(o.h, o.h % 1 ? 1 : 0) + ' m²' : '';
    fovAbre({ t: dirPub(o.d || '') || 'Sin dirección', z: barNom(o.z || ''), f: o.fo ? [venFoto(o)] : [], carga: o.id && o.nf ? function () { return fovVen(o.id); } : null, cuerpo: function (d) {
      var c = venContacto(o.te, o); return [el('div', { class: 'fov-p' }, el('span', { class: 'tag ok', text: (al ? 'Alquilada' : 'Vendida') + ' en ' + merMes(String(o.f).slice(0, 7)) }), el('b', { text: posPl(o.p, o.m) + (al ? ' por mes' : '') }), el('p', { text: [r == null ? '' : Math.abs(r) < 0.004 ? 'Cerró en lo que pedía.' : 'Pedía ' + posPl(o.pub, o.m) + ': cerró ' + pctTxt(Math.abs(r), 0) + (r < 0 ? ' abajo.' : ' arriba.'), o.n ? 'Tardó ' + senLapso(o.n) + '.' : ''].filter(Boolean).join(' ') })),
        venAviso(o), fovNum([['Ambientes', o.a ? String(o.a) : ''], ['Metros', h], ['El m²', !al && +o.h && !/[sa]/.test(o.du || '') ? posPl(Math.round(o.p / o.h), o.m) : ''], ['Baños', o.b ? String(o.b) : ''], ['Antigüedad', fovAnios(o.an != null ? o.an : '')]]), fovComo({}, d, 1),
        o.as || of ? el('div', { class: 'fov-q' }, el('p', {}, 'La ' + (al ? 'alquiló' : 'vendió') + ' ', el('b', { text: o.as || of }), o.as && of ? ', de ' + of : '', '.'), c) : null, u ? el('a', { class: 'linkbtn', href: u, target: '_blank', rel: 'noopener', text: 'Abrir la ficha' }) : null, el('p', { class: 'sm', text: o.nf ? 'El precio de cierre sale de BlueSoft. Los metros y las fotos, de la ficha con la que se publicó.' : 'El precio y los metros salen de BlueSoft: los cargó la oficina que la cerró.' })];
    } });
  }
  /* una publicada, en la competencia y en «¿Está en precio?» */
  function cpVer(S, c, us) {
    var al = S.op === 'a', u = cpLink(c, us), e = cpEdad(c, al); fovAbre({ t: c.d ? dirPub(c.d) : cpDonde(c), z: c.d ? barNom(c.z || '') : '', f: c.f ? [c.f] : [], carga: c.i ? function () { return fovPub(c.i); } : null, cuerpo: function (d) {
      return [el('div', { class: 'fov-p' }, e ? el('span', { class: 'tag muted', text: e[0].charAt(0).toUpperCase() + e[0].slice(1) }) : null, el('b', { text: posPl(c.p, c.m) + (al ? ' por mes' : '') }), c.p0 ? el('p', { text: 'Pedía ' + posPl(c.p0, c.m) + '.' }) : null, cpAntes(c) ? el('p', { class: 'sm', text: cpAntes(c) }) : null),
        fovNum([['Ambientes', c.a && c.t !== 'Terreno' ? String(c.a) : ''], ['Cubiertos', c.mc ? fmtN(c.mc, c.mc % 1 ? 1 : 0) + ' m²' : ''], ['Totales', c.mt && c.mt !== c.mc ? fmtN(c.mt, c.mt % 1 ? 1 : 0) + ' m²' : ''], ['Baños', c.b ? String(c.b) : ''], ['Cocheras', c.c ? String(c.c) : ''], ['Antigüedad', fovAnios(c.an != null ? c.an : d && d.an != null ? d.an : '')]]), fovComo({}, d), c.em ? el('p', { class: 'sm', text: 'La publica ' + c.em + '.' }) : null, u ? el('a', { class: 'linkbtn', href: u, target: '_blank', rel: 'noopener', text: 'Ver el aviso' }) : null];
    } });
  }
  /* un comparable de la búsqueda de una tasación, con su botón para sumarlo */
  function tbuMira(t, o, cf) {
    var c = o.c, al = cf.alq, e = cpEdad({ fe: tedFe(c), bj: c.bj || '' }, al), i = c.src === 'red' && /^t\d+$/.test(c.key || '') ? +c.key.slice(1) : 0; fovAbre({ t: compNom(c), z: c.dir ? barNom(c.loc || '') : '', f: c.fotos.slice(), carga: i ? function () { return fovPub(i); } : null, cuerpo: function (d) {
      return [el('div', { class: 'fov-p' }, e ? el('span', { class: 'tag muted', text: e[0].charAt(0).toUpperCase() + e[0].slice(1) }) : null, el('b', { text: money(c.precio, c.mon) + (al ? ' por mes' : '') }), o.um ? el('p', { text: tasM2(cf, o.um) + ' el m².' }) : null), fovNum([['Ambientes', c.amb ? String(c.amb) : ''], ['Cubiertos', c.m2c ? fmtN(c.m2c, c.m2c % 1 ? 1 : 0) + ' m²' : ''], ['Totales', c.m2t && c.m2t !== c.m2c ? fmtN(c.m2t, c.m2t % 1 ? 1 : 0) + ' m²' : ''], ['Baños', c.banos ? String(c.banos) : ''], ['Cocheras', c.coch ? String(c.coch) : ''], ['Antigüedad', fovAnios(c.antig != null ? c.antig : d && d.an != null ? d.an : '')]]),
        fovComo(c, d), c.publica ? el('p', { class: 'sm', text: 'La publica ' + c.publica + '.' }) : null, c.url ? el('a', { class: 'linkbtn', href: c.url, target: '_blank', rel: 'noopener', text: 'Ver el aviso' }) : null];
    } });
  }

  /* al sumar una vendida a la tasación, se completa con sus demás fotos y con cómo era: así el informe sale con todo */
  tasAdd = (function (o) { return function (t, list) {
    if ((list || []).length === 1 && list[0].duda && list[0].ven) return tbuRevisa(t, list[0]);   /* con un dato para confirmar, primero se mira */
    list = (list || []).map(function (c) { return c.ven ? tbuSinVen(c) : c; });   /* también las que se suman desde el mapa */
    var V = list.filter(function (c) { return /^blu:/.test(c.key || '') && c.vid && c.vnf; }), r; V.forEach(function (c) { c.fotosTry = true; }); r = o.call(this, t, list); if (!V.length) return r;
    Promise.all(V.map(function (c) { return fovVen(c.vid).then(function (d) { return [c.key, d]; }); })).then(function (R) {
      var y = gGet('tasaciones', t.id), n = 0, C; if (!y) return; C = (y.comps || []).map(function (c) { var x = R.filter(function (z) { return z[0] === c.key && z[1]; })[0], f = x ? tbuDato(c, x[1]) : {}; if (!Object.keys(f).length) return c; n++; return Object.assign({}, c, f); }); if (!n) return; gUpd('tasaciones', t.id, { comps: C }); if (gOpen && gOpen.id === t.id && gOpen.tab === 'comp') tasAseRefreshSafe();
    }).catch(function (e) { console.warn('Fotos de las vendidas', e); }); return r;
  }; })(tasAdd);

  /* las de la práctica: las fotos de las captaciones de ejemplo */
  function venDemoFo() { return G.captaciones.concat((window.ASE_MODE && window.ASE_MODE.portal && window.ASE_MODE.portal.cap) || []).map(function (p) { return p.foto; }).filter(function (f, i, L) { return f && L.indexOf(f) === i; }); }
  function venDemoF(i) { var L = venDemoFo(), n = L.length, f = []; for (var k = 0; k < Math.min(6, n); k++) f.push(L[(i + k) % n]); return { f: f, co: ['Muy bueno', 'Bueno', 'Reciclado'][i % 3], di: ['Frente', 'Contrafrente'][i % 2], ca: ['Balcón', 'Ascensor', 'Baulera'].slice(0, 1 + i % 3), an: 12 + i % 40 }; }
