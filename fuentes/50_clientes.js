  /* ===================== El cliente de cada oportunidad =====================
     Al cargar una búsqueda o un prelisting se elige a alguien que ya está, o se crea con el nombre solo. La oportunidad y el contacto de «Mi base» son la
     misma persona: el nombre, el teléfono y el mail que se cambian de un lado cambian del otro. En la oportunidad:
       rel   el contacto de la base de su asesor (relaciones/{asesor}). Afuera de esa base es solo un código: la oficina no puede leerlo
       relN  la persona se cargó en Oportunidades y no salió de la base: no cuenta como «Mi base» en de dónde sale el negocio
       per   sin la base (apagada, o la carga la oficina), lo que tienen en común las fichas de una misma persona
       relP  la oficina completó un dato: cuando entra el asesor, llena lo que le falte al contacto y no pisa lo que ya tenía
     Borrar un contacto no borra sus oportunidades, ni al revés. Lo cargado antes no se toca: si coinciden nombre y teléfono ya se toma como la misma
     persona, y si no, el asesor lo une desde la ficha. */
  function vinBase() { return !!(window.ASE_MODE && aseLive() && relAseOn() && relListo() && !REL.mal); }
  function vinNK(src) { return src === 'prelistings' ? 'propietario' : 'quien'; }
  function vinNom(x) { return String(x.r[vinNK(x.src)] || '').trim(); }
  function vinIg(k, a, b) { a = String(a || '').trim(); b = String(b || '').trim(); return k === 't' ? relTelN(a) === relTelN(b) : k === 'm' ? a.toLowerCase() === b.toLowerCase() : a === b; }
  function vinTels() { if (REL.vtv !== REL.v) { var T = REL.vt = {}; REL.vtv = REL.v; relTodos().forEach(function (c) { var k = relTelK(c.t); if (k) (T[k] = T[k] || []).push(c); }); } return REL.vt; }
  /* el contacto de esa oportunidad: el que tiene anotado o, si no tiene, el único con el mismo teléfono y el mismo nombre */
  function vinC(x) {
    if (!vinBase() || x.ase !== REL.aid) return null; if (x.r.rel && REL.C[x.r.rel]) return REL.C[x.r.rel]; var k = relTelK(x.tel), n = norm(vinNom(x)); if (!k || !n) return null;
    var L = (vinTels()[k] || []).filter(function (c) { return norm(c.n) === n; }); return L.length === 1 ? L[0] : null;
  }
  function vinFichas(c) { return opoRows(REL.aid).filter(function (y) { return (vinC(y) || {}).id === c.id; }); }
  function vinGrupo(aid, r, id) { return r.rel || r.per ? opoRows(aid).filter(function (y) { return y.id !== id && ((r.rel && y.r.rel === r.rel) || (r.per && y.r.per === r.per)); }) : []; }

  /* ---------- lo que se cambia de un lado cambia del otro ---------- */
  /* D es lo nuevo y A lo de antes. Si esa ficha tenía otro dato, distinto a propósito, queda como estaba */
  function vinPone(y, D, A, ex) {
    var f = {}, a = {}, K = { n: vinNK(y.src), t: 'tel', m: 'mail' };
    Object.keys(D).forEach(function (k) { var v = y.r[K[k]] || ''; if (vinIg(k, v, D[k]) || (k === 'n' && !D.n) || (v && !vinIg(k, v, A[k]))) return; f[K[k]] = D[k]; a[K[k]] = v; }); if (!Object.keys(f).length) return null;
    if (ex) Object.keys(ex).forEach(function (k) { f[k] = ex[k]; a[k] = y.r[k] || ''; }); gUpd(y.src, y.id, f); return function () { gUpd(y.src, y.id, a); };
  }
  /* antes de guardar una oportunidad: qué cambia de la persona. Puede sumar algo a lo que se guarda */
  function vinCambio(x, r, f) {
    if ('rel' in f || 'per' in f) return null; var D = {}, A = {}, K = { n: vinNK(x.src), t: 'tel', m: 'mail' }; Object.keys(K).forEach(function (k) { if (!(K[k] in f) || vinIg(k, f[K[k]], r[K[k]]) || (k === 'n' && !String(f[K[k]] || '').trim())) return; D[k] = String(f[K[k]] || '').trim(); A[k] = r[K[k]] || ''; });
    if (!Object.keys(D).length) return null; var y = opoDe(x.src, x.id), c = y && vinC(y), S = { D: D, A: A, c: c, L: vinGrupo(r.ase, r, x.id) };
    if (c && r.rel !== c.id) { f.rel = c.id; f.relN = 1; } if (!window.ASE_MODE && r.rel && (D.t || D.m)) f.relP = 1; return S;
  }
  function vinLleva(S) {
    var B = S.L.map(function (y) { return vinPone(y, S.D, S.A); }).filter(Boolean), c = S.c && REL.C[S.c.id];
    if (c) { var a = {}, d = JSON.parse(JSON.stringify(c)); Object.keys(S.D).forEach(function (k) { a[k] = c[k] || ''; d[k] = k === 't' ? relTelV(S.D.t) : k === 'n' ? S.D.n.slice(0, 80) : S.D[k]; }); relGuarda([d]); B.push(function () { var q = REL.C[c.id]; if (q) relGuarda([Object.assign(JSON.parse(JSON.stringify(q)), a)]); }); }
    return function () { B.forEach(function (f) { f(); }); };
  }
  /* lo llama relGuarda con lo que cambió en los contactos: [cómo estaba, cómo quedó] */
  function vinBaja(L) {
    if (!aseLive()) return; L = L.map(function (p) { var D = {}, A = {}; ['n', 't', 'm'].forEach(function (k) { if (!vinIg(k, p[0][k], p[1][k])) { D[k] = p[1][k] || ''; A[k] = p[0][k] || ''; } }); return Object.keys(D).length ? { id: p[1].id, D: D, A: A, n: norm(p[0].n), k: relTelK(p[0].t) } : null; }).filter(Boolean); if (!L.length) return;
    var R = opoRows(REL.aid); L.forEach(function (p) { R.forEach(function (y) { var ya = y.r.rel === p.id; if (ya || (!(y.r.rel && REL.C[y.r.rel]) && p.k && relTelK(y.tel) === p.k && p.n && norm(vinNom(y)) === p.n)) vinPone(y, p.D, p.A, ya ? null : { rel: p.id, relN: 1 }); }); });
  }
  /* lo que completó la oficina en la oportunidad: llena los huecos del contacto */
  function vinPend() {
    if (!vinBase()) return; opoRows(REL.aid).filter(function (y) { return y.r.relP; }).forEach(function (y) { var c = vinC(y); if (c) { var d = JSON.parse(JSON.stringify(c)), n = 0; if (!c.t && y.tel) { d.t = relTelV(y.tel); n++; } if (!c.m && y.r.mail) { d.m = y.r.mail; n++; } if (n) relGuarda([d]); } gUpd(y.src, y.id, { relP: '' }); });
  }

  /* ---------- a quién se puede elegir ---------- */
  /* los contactos de su base y, además, los de Oportunidades que no están ahí. A la oficina le aparecen solo estos últimos */
  function vinTodos(aid, id, soloBase) {
    var L = [], V = {}, base = vinBase() && aid === REL.aid; if (base) relTodos().forEach(function (c) { if (c.n) L.push({ c: c, n: c.n, a: c.a || '', t: c.t || '', m: c.m || '', z: c.z || '' }); }); if (soloBase || !aid) return L;
    opoRows(aid).forEach(function (y) {
      var n = vinNom(y), tk = relTelK(y.tel), k = y.r.rel ? 'r' + y.r.rel : y.r.per ? 'p' + y.r.per : tk ? 't' + tk + norm(n) : 'i' + y.id; if (!n || y.id === id || vinC(y)) return; if (!y.r.rel && V['p' + y.id]) k = 'p' + y.id;
      if (V[k]) { V[k].X.push(y); V[k].t = V[k].t || y.tel; V[k].m = V[k].m || y.r.mail || ''; return; } L.push(V[k] = { x: y, X: [y], n: n, a: '', t: y.tel || '', m: y.r.mail || '', z: '' });
    }); return L;
  }
  function vinBusca(L, q) {
    var T = norm(q).split(' ').filter(Boolean), d = String(q || '').replace(/\D/g, ''); function pl(x) { return norm(x.n + ' ' + x.a).split(/[\s,.\-]+/); }
    return L.filter(function (x) { if (!T.length) return true; if (d.length >= 4 && !/[a-z]/.test(norm(q))) return x.t.replace(/\D/g, '').indexOf(d) >= 0; var P = pl(x); return T.every(function (t) { return P.some(function (p) { return p.indexOf(t) === 0; }); }); })
      .sort(function (a, b) { var x = T.length && norm(a.n).indexOf(T[0]) !== 0 ? 1 : 0, y = T.length && norm(b.n).indexOf(T[0]) !== 0 ? 1 : 0; return x - y || norm(a.n).localeCompare(norm(b.n)); });
  }
  function vinDist(a, b) { if (Math.abs(a.length - b.length) > 2) return 9; var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j; for (i = 1; i <= a.length; i++) { var u = p[0]; p[0] = i; for (j = 1; j <= b.length; j++) { var w = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, u + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1)); u = w; } } return p[b.length]; }
  /* los que pueden ser la misma persona: mismo teléfono o mail, mismo nombre, uno que incluye al otro («Marta» y «Marta Gómez») o una letra de diferencia */
  function vinParecidos(L, n, t, m) {
    var a = norm(n), A = a.split(' ').filter(Boolean), k = relTelK(t), q = String(m || '').trim().toLowerCase();
    return L.map(function (x) {
      var b = norm(x.n), B = b.split(' ').filter(Boolean), s = 0; if (k && (relTelK(x.t) === k || (x.c && relTelK(x.c.t2) === k))) s = 5; else if (q && String(x.m).toLowerCase() === q) s = 5; else if (!a || !b) s = 0; else if (a === b || A.slice().sort().join(' ') === B.slice().sort().join(' ')) s = 4; else if (a.length > 5 && vinDist(a, b) <= (a.length > 10 ? 2 : 1)) s = 3; else { var C = A.length < B.length ? A : B, E = C === A ? B : A; if (C.length < E.length && C[0].length > 2 && C.every(function (w) { return E.indexOf(w) >= 0; })) s = 2; } return [s, x];
    }).filter(function (p) { return p[0]; }).sort(function (p, r) { return r[0] - p[0]; }).map(function (p) { return p[1]; });
  }
  /* lo que ayuda a distinguir a dos que se llaman igual */
  function vinSub(it, aid) {
    var F = it.c ? vinFichas(it.c) : it.X, y = F.filter(opoAbierta)[0] || F[0], q = y ? (y.lado === 'v' ? 'Propietario' + (y.r.dir ? ' de ' + dirCorta(y.r.dir) : '') : opoTag(y).textContent + (y.r.zona ? ' en ' + y.r.zona : '')) : it.z; return [telLee(it.t) || it.m || 'Sin teléfono', q].filter(Boolean).join(' · ');
  }
  function vinFila(it, aid, fn, t) { return el('button', { type: 'button', class: 'vin-i', onclick: fn }, relAv(it.c || { n: it.n, c: 'co' }), el('span', {}, el('b', { text: t || it.n }), el('span', { class: 'sm', text: vinSub(it, aid) }))); }

  /* ---------- el casillero del nombre: busca mientras se escribe ----------
     o: nom, tel, mail, dir y loc (los casilleros), aid() el asesor, id la oportunidad que se edita, ed si se edita, ini a quién arranca elegido, cambia() */
  function vinCampo(o) {
    var S = { p: o.ini || null, no: '', ft: '', fm: '', ab: 0, i: -1, W: [] }, M = window.ASE_MODE, nom = o.nom, lista = el('div', { class: 'vin-l', hidden: true, role: 'group', 'aria-label': 'Clientes que ya están' }), el1 = el('div', { class: 'vin-e' }), pie = el('div', { class: 'vin-p sm' }), pre = el('div', { class: 'opf-av vin-q', hidden: true }), tb = 0;
    function todos() { return vinTodos(o.aid(), o.id); } function base() { return vinBase() && o.aid() === REL.aid; }
    function cierra() { S.ab = 0; S.i = -1; lista.hidden = true; }
    function abre(todas) {
      clearTimeout(tb); var q = todas ? '' : nom.value.trim(), L = vinBusca(todos(), q); S.ab = 1; S.i = -1; S.W = L.slice(0, todas ? 60 : 6); if (!S.W.length) { cierra(); return; }
      lista.replaceChildren.apply(lista, S.W.map(function (it) { return vinFila(it, o.aid(), function () { elige(it); }); }).concat(L.length > S.W.length ? [el('p', { class: 'sm', text: 'Hay ' + (L.length - S.W.length) + ' más: escribí el nombre para encontrarlos.' })] : [], q && !o.ed ? [el('button', { type: 'button', class: 'vin-i nue', onclick: function () { S.no = norm(q); cierra(); ver(); o.tel.focus(); } }, el('span', { class: 'rel-av sc' }, icon('plus', 16)), el('span', {}, el('b', { text: 'Es otra persona: crear «' + q + '»' })))] : []));
      lista.hidden = false; lista.scrollTop = 0;
    }
    function elige(it) {
      S.p = it; S.no = ''; cierra(); pre.hidden = true; nom.value = it.n; if (!o.tel.value.trim() && it.t) { o.tel.value = it.t; S.ft = it.t; } if (!o.mail.value.trim() && it.m) { o.mail.value = it.m; S.fm = it.m; }
      if (o.dir && it.c && it.c.d && !o.dir.value.trim() && !vinFichas(it.c).some(function (y) { return y.lado === 'v'; })) { o.dir.value = it.c.d; if (!o.loc.value.trim() && it.c.z) o.loc.value = it.c.z; } ver(); if (o.cambia) o.cambia();
    }
    function suelta() { if (S.ft && o.tel.value === S.ft) o.tel.value = ''; if (S.fm && o.mail.value === S.fm) o.mail.value = ''; S.p = null; S.ft = S.fm = ''; S.sol = 1; nom.value = ''; ver(); if (o.cambia) o.cambia(); nom.focus(); }
    function ver() {
      var p = S.p, c = p && p.c, hay = !p && todos().length, nue = !p && base() && nom.value.trim(); nom.hidden = !!p && !o.ed; el1.hidden = !p || !!o.ed;
      if (p && !o.ed) el1.replaceChildren(relAv(c || { n: p.n, c: 'co' }), el('span', {}, el('b', { text: p.n }), el('span', { class: 'sm', text: c ? 'Está en tu base' : M ? 'Ya está en tus oportunidades' : 'Ya está en sus oportunidades' })), el('button', { type: 'button', class: 'btn sm-btn', text: 'Cambiar', onclick: suelta }));
      pie.replaceChildren.apply(pie, [p && o.ed ? el('span', { text: c ? 'Está en tu base: si cambiás el nombre, el teléfono o el mail, cambian también ahí. ' : 'Tiene más de una ficha: el nombre, el teléfono y el mail cambian en todas. ' }) : nue ? el('span', { text: o.ed && o.nombre ? '' : 'Queda como cliente nuevo en tu base. Lo que falte lo completás después. ' }) : null, p && o.ed ? el('button', { type: 'button', class: 'linkbtn', text: 'Es otra persona', onclick: suelta }) : hay ? el('button', { type: 'button', class: 'linkbtn', text: M ? 'Elegir uno que ya tengo' : 'Elegir uno que ya tiene', onclick: function () { if (S.ab) { cierra(); return; } nom.focus(); abre(1); } }) : null].filter(Boolean)); pie.hidden = !pie.childNodes.length;
    }
    nom.setAttribute('aria-label', o.et);
    nom.addEventListener('input', function () { pre.hidden = true; if (S.p) return; if (nom.value.trim().length > 1) abre(); else cierra(); ver(); });
    nom.addEventListener('blur', function () { clearTimeout(tb); tb = setTimeout(cierra, 260); }); lista.addEventListener('mousedown', function (e) { e.preventDefault(); }); lista.addEventListener('scroll', function () { clearTimeout(tb); });
    nom.addEventListener('keydown', function (e) {
      if (!S.ab) return; var B = lista.querySelectorAll('.vin-i'); if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cierra(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); S.i = (S.i + (e.key === 'ArrowDown' ? 1 : -1) + B.length) % B.length; [].forEach.call(B, function (b, i) { b.classList.toggle('on', i === S.i); if (i === S.i) b.scrollIntoView({ block: 'nearest' }); }); } else if (e.key === 'Enter' && S.i >= 0) { e.preventDefault(); B[S.i].click(); }
    });
    ver();
    return { n: el('div', { class: 'vin' }, nom, el1, lista, pie, pre), p: function () { return S.p; }, sol: function () { return !!S.sol; }, elige: elige, ver: ver, otro: function () { S.p = null; S.no = ''; pre.hidden = true; cierra(); ver(); },
      /* antes de guardar: si puede ser alguien que ya está, se pregunta. sigue() es guardar otra vez, ya con la respuesta */
      listo: function (sigue) {
        var n = nom.value.trim(); if (S.p || !n || S.no === norm(n)) return true; var L = vinParecidos(todos(), n, o.tel.value, o.mail.value).slice(0, 4); if (!L.length) return true; if (L.length === 1 && norm(L[0].n) === norm(n) && relTelK(o.tel.value) && relTelK(L[0].t) === relTelK(o.tel.value)) { elige(L[0]); return true; }
        cierra(); pre.replaceChildren(el('b', { text: L.length === 1 ? '¿Es la misma persona?' : '¿Es alguno de estos?' }), el('div', { class: 'vin-o' }, L.map(function (it) { return vinFila(it, o.aid(), function () { elige(it); sigue(); }, 'Sí, es ' + it.n); }), el('button', { type: 'button', class: 'btn sm-btn', text: 'No, es otra persona', onclick: function () { S.no = norm(nom.value); pre.hidden = true; sigue(); } }))); pre.hidden = false; pre.scrollIntoView({ block: 'center', behavior: 'smooth' }); return false;
      } };
  }

  /* ---------- unir la oportunidad con su cliente ---------- */
  function vinQTx(v, op) { return v ? (op === 'alquiler' ? 'Quiere poner en alquiler' : 'Quiere vender') : op === 'alquiler' ? 'Busca alquilar' : 'Busca comprar'; }
  /* p es a quién se eligió (nadie: se crea) y b la oportunidad: queda con rel o con per. ya: la oportunidad existía. Devuelve el contacto que se creó, si se creó */
  function vinUne(p, b, src, id, ya) {
    var v = src === 'prelistings', q = v ? (b.op === 'alquiler' ? 'r' : 'v') : b.op === 'alquiler' ? 'a' : 'c', n = String(b[vinNK(src)] || '').trim(), base = vinBase() && b.ase === REL.aid, c = base && ((p && p.c && REL.C[p.c.id]) || (!p && b.rel && REL.C[b.rel])) || null, h = [isoLoc(), 'o', vinQTx(v, b.op)], d, F;
    if (c) {
      F = vinFichas(c); d = JSON.parse(JSON.stringify(c)); if ((d.q || []).indexOf(q) < 0) d.q = (d.q || []).concat([q]); d.h = (d.h || []).concat([h]).slice(-40); if (b.mail && !d.m) d.m = b.mail; if (v && b.dir && !d.d) d.d = String(b.dir).slice(0, 120); if (v && b.loc && !d.z) d.z = String(b.loc).slice(0, 60);
      if (b.tel && !vinIg('t', b.tel, d.t) && !vinIg('t', b.tel, d.t2)) { if (relTelK(d.t) && !d.t2) d.t2 = d.t; d.t = relTelV(b.tel); }   /* un teléfono nuevo no borra el que había */
      b.rel = c.id; b.per = ''; if (/^(opo|con|due|ope)$/.test(c.o || '')) b.relN = 1; else if (!ya) b.relN = ''; if (!ya && !b.vino) { b.vino = F.length ? opoVino(F[0]) : b.relN ? '' : c.rf ? 'ref' : 'base'; } relGuarda([d]); return null;
    }
    if (base && n) {
      d = { id: relId(), n: n.slice(0, 80), t: relTelV(b.tel || (p && p.t) || ''), m: b.mail || (p && p.m) || '', c: 'co', g: v ? 'pro' : 'bus', q: [q], d: v ? String(b.dir || '').slice(0, 120) : '', z: v ? String(b.loc || '').slice(0, 60) : '', o: 'opo', f: todayStr(), h: [h] };
      relGuarda([d]); F = (p ? p.X : []).concat(vinGrupo(b.ase, { per: b.per }, id)); F.forEach(function (y) { if (y.id !== id && y.r.rel !== d.id) gUpd(y.src, y.id, { rel: d.id, relN: 1 }); }); if (p && !ya && !b.vino) b.vino = opoVino(p.x); b.rel = d.id; b.relN = 1; return REL.C[d.id];
    }
    if (p && p.x) {
      var r = p.x.r; if (r.rel) { b.rel = r.rel; b.relN = r.relN || ''; b.per = r.per || ''; if (b.tel || b.mail) b.relP = 1; } else { b.per = r.per || p.x.id; b.rel = ''; p.X.forEach(function (y) { if (y.r.per !== b.per) gUpd(y.src, y.id, { per: b.per }); }); } if (!ya && !b.vino) b.vino = opoVino(p.x);
    } return null;
  }
  /* lo que queda anotado en una oportunidad que ya existía */
  function vinCampos(r, d, b) { ['rel', 'relN', 'per', 'relP'].forEach(function (k) { if ((b[k] || '') !== (r[k] || '')) d[k] = b[k] || ''; }); }
  /* de quién es la ficha, para arrancar con esa persona elegida */
  function vinDe(x) { var c = vinC(x), n = vinNom(x); if (c) return { c: c, n: c.n, a: '', t: c.t || '', m: c.m || '', z: c.z || '' }; if (!n) return null; var G = vinGrupo(x.ase, x.r, x.id); return { x: x, X: [x].concat(G), n: n, a: '', t: x.tel || '', m: x.r.mail || '', z: '' }; }

  /* desde la ficha: sumar a Mi base al que todavía no está, o unirlo con alguien que ya está */
  function vinUnir(x) {
    if (!diaPuede() || !vinBase()) return; x = opoYa(x); var T = vinTodos(x.ase, x.id, 1), P = vinParecidos(T, vinNom(x), x.tel, x.r.mail).slice(0, 4);
    function une(p) { var r = x.r, b = Object.assign({}, r), d = {}, q = p ? p.n : vinNom(x), nu, K = vinNK(x.src); if (p) { if (!b.tel && p.t) d.tel = b.tel = p.t; if (!b.mail && p.m) d.mail = b.mail = p.m; if (p.n !== r[K]) d[K] = b[K] = p.n; } nu = vinUne(p, b, x.src, x.id, 1); vinCampos(r, d, b); if ($('#modal').open) closeModal(true); opoPon(x, d, nu ? q + ' ya está en tu base.' : 'Listo: es ' + q + ', de tu base.', nu ? function () { var c = REL.C[nu.id]; if (c) relBorra([c]); } : null); }
    if (!P.length && !T.length) { une(null); return; }
    var i = el('input', { type: 'search', class: 'g-search', placeholder: 'Buscar en tu base', 'aria-label': 'Buscar en tu base', autocomplete: 'off' }), L = el('div', { class: 'vin-o' }); function pinta() { var W = i.value.trim() ? vinBusca(T, i.value).slice(0, 8) : P; L.replaceChildren.apply(L, W.length ? W.map(function (it) { return vinFila(it, x.ase, function () { une(it); }, 'Es ' + it.n); }) : i.value.trim() ? [el('p', { class: 'sm', text: 'No hay nadie con ese nombre.' })] : []); } i.addEventListener('input', pinta); pinta();
    showModal('Sumar a ' + x.quien + ' a tu base', relQuieto(el('div', { class: 'field' }, el('p', { class: 'sm', text: P.length ? 'Puede que ya esté. Si es la misma persona, tocala y queda unida a esta ficha.' : 'Si ya está en tu base con otro nombre, buscalo. Si no, sumalo.' }), P.length ? [L, i] : [i, L])), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Sumarlo como nuevo', onclick: function () { une(null); } })]);
  }
