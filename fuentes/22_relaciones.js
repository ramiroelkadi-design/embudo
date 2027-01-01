  /* ===================== Base de relaciones =====================
     Los contactos de cada asesor: con quién hablar hoy, la lista con filtros y las campañas por WhatsApp. Los nombres los ve solo él: la oficina ve
     números, que van en «negocio/{asesor}.base», y propone campañas.
       relaciones/{asesor}                ajustes, sus mensajes y los recordatorios de los próximos días (av)
       relaciones/{asesor}/contactos/{b}  de a 60 por documento: { c: { id: contacto } }. Así abrir la base son pocas lecturas
       relaciones/{asesor}/campanas/{id}  una por campaña, con cómo viene cada persona
     De cada contacto: n nombre · a cómo le dice · t teléfono · t2 otro teléfono · m mail · c cercanía (ce, co, le) · g grupo · z zona · e etiquetas ·
     q qué le interesa · cu cumpleaños · an y at aniversario de la firma y de qué · d su propiedad · no notas · rf quién lo recomendó · cad cada cuántos
     días · p y pm la fecha en que quedaron y para qué · h historia · x no quiere que le escriban · o de dónde salió · f alta · pf a qué se dedica ·
     hi hijos (m mamá, p papá, n no tiene) y he sus edades (c, a, g) · vi vivienda (d propia, a alquila) y vc cuándo vence · fx otras fechas [cuándo, qué] */
  var REL = { on: 0, aid: '', ok: {}, B: {}, C: {}, K: {}, M: {}, v: 0, mas: 0, sec: 0, F: null, D: null, ver: 60 }, REL_MAX = 60;
  var REL_C = { ce: ['Cercano', 'Cercanos', 'Te recomendaría hoy'], co: ['Conocido', 'Conocidos', 'Sabe quién sos y a qué te dedicás'], le: ['Lejano', 'Lejanos', 'Apenas te ubica'] }, REL_CAD = { ce: 30, co: 60, le: 120 };
  var REL_G = [['fam', 'Familia'], ['ami', 'Amigos'], ['cli', 'Clientes'], ['pro', 'Propietarios'], ['bus', 'Buscan propiedad'], ['vec', 'Vecinos'], ['tra', 'Trabajo y estudio'], ['clu', 'Club, colegio y grupos'], ['enc', 'Encargados y comercios'], ['col', 'Colegas'], ['otr', 'Otros']];
  var REL_Q = [['v', 'Vender'], ['c', 'Comprar'], ['a', 'Alquilar'], ['r', 'Poner en alquiler'], ['i', 'Invertir']];
  var REL_O = { con: 'una consulta', due: 'tus propietarios', opo: 'Oportunidades', ope: 'una operación', arc: 'un archivo', tel: 'tu teléfono', peg: 'una lista', rec: 'una recomendación' };
  /* qué quedó anotado en la historia. h, v, r y d son conversaciones: cuentan para «Tu semana» y arrancan de nuevo la cuenta de días */
  var REL_H = { h: 'Hablaron', v: 'Se vieron', w: 'Le escribiste', l: 'Lo llamaste', s: 'No contestó', c: 'Campaña', r: 'Te respondió', d: 'Te pasó un dato', n: 'Nota', o: 'Oportunidad', x: 'Pidió que no le escribas' };
  ICONS.agenda = '<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M2.500 7.500H6M2.500 12H6M2.500 16.500H6"/><circle cx="12.500" cy="9.700" r="2.400"/><path d="M8.600 16.700c.500-1.900 2-2.900 3.900-2.900s3.400 1 3.900 2.900"/>';
  ICONS.mega = '<path d="M3 10.500v3a1 1 0 0 0 1 1h3.500L16 19V5L7.500 9.500H4a1 1 0 0 0-1 1z"/><path d="M19.500 9.200a4 4 0 0 1 0 5.600"/><path d="M7.500 14.500V19h2.500v-3.200"/>';
  function relDe(L, k) { var x = L.filter(function (y) { return y[0] === k; })[0]; return x ? x[1] : ''; }
  function relTx(L, y) { L = L.filter(Boolean); return L.length < 2 ? L[0] || '' : L.slice(0, -1).join(', ') + ' ' + (y || 'y') + ' ' + L[L.length - 1]; }
  function relId() { return 'r' + Date.now().toString(36) + (REL.sec++).toString(36) + Math.random().toString(36).slice(2, 5); }

  /* los asesores la ven cuando la oficina la habilita */
  function relAseOn() { var M = window.ASE_MODE; return !!(gConf.relAse || (M && M.portal && M.portal.relOn)); }
  function relPuede() { if (window.ASE_MODE && aseLive() && REL.on) return true; toast('Es una vista previa: no se guarda nada.'); return false; }
  function relListo() { return !!(REL.on && REL.ok.m && REL.ok.c && REL.ok.k); }
  function relDoc() { return tfDb().collection('relaciones').doc(REL.aid); }
  function relCol(s) { return tfDb().collection('relaciones/' + REL.aid + '/' + s); }
  function relArranca() {
    var M = window.ASE_MODE; if (REL.on || !M || !aseLive() || !relAseOn() || !tfDb()) return; REL.on = 1; REL.aid = M.asesorId;
    function llega(k) { REL.ok[k] = 1; REL.v++; if (relListo()) { relResumen(); if (!REL.cop) { REL.cop = 1; setTimeout(relCopia, 15000); } } tasAseRefreshSafe(); }
    function falla(k) { return function (e) { console.error('Base de relaciones', e); REL.mal = 1; llega(k); }; }
    try {
      relDoc().onSnapshot(function (d) { REL.M = dbEx(d) ? clone(d.data() || {}) : {}; llega('m'); }, falla('m'));
      relCol('contactos').onSnapshot(function (sn) {
        var B = {}; sn.docs.forEach(function (d) { var c = (d.data() || {}).c || {}, o = {}; Object.keys(c).forEach(function (id) { var x = c[id] && tkJson(c[id]); if (x && x.n != null) o[id] = x; }); B[d.id] = o; });
        REL.B = B; relJunta(); llega('c');
      }, falla('c'));
      relCol('campanas').onSnapshot(function (sn) { var K = {}; sn.docs.forEach(function (d) { var x = clone(d.data() || {}); x.id = d.id; x.S = x.S || {}; x.L = x.L || []; K[d.id] = x; }); REL.K = K; llega('k'); }, falla('k'));
    } catch (e) { falla('m')(e); }
  }
  function relJunta() { var C = {}; Object.keys(REL.B).forEach(function (b) { var X = REL.B[b]; Object.keys(X).forEach(function (id) { C[id] = Object.assign({}, X[id], { id: id, b: b }); }); }); REL.C = C; REL.v++; }
  function relTodos() { if (REL.tv !== REL.v) { REL.tv = REL.v; REL.T = Object.keys(REL.C).map(function (k) { return REL.C[k]; }); } return REL.T || []; }
  function relLugar() { var B = Object.keys(REL.B), i, n = 0; for (i = 0; i < B.length; i++) if (Object.keys(REL.B[B[i]]).length < REL_MAX) return B[i]; while (REL.B['b' + n]) n++; REL.B['b' + n] = {}; return 'b' + n; }
  /* cada contacto se guarda entero, como texto: el que se saca queda vacío */
  function relEscribe(P) { var t = new Date().toISOString(); relResumen(); return gW(Promise.all(Object.keys(P).map(function (b) { return relCol('contactos').doc(b).set({ c: P[b], t: t }, { merge: true }); }))); }
  function relGuarda(L) {
    var P = {}, V = []; if (!L.length) return Promise.resolve();
    L.forEach(function (c) {
      var o = {}, an = c.id && c.b && (REL.B[c.b] || {})[c.id]; if (an) V.push([an, c]); if (!c.id) c.id = relId(); if (!c.b) c.b = relLugar();
      Object.keys(c).forEach(function (k) { var v = c[k]; if (k !== 'id' && k !== 'b' && v != null && v !== '' && !(Array.isArray(v) && !v.length)) o[k] = v; }); if (o.n == null) o.n = '';
      (REL.B[c.b] = REL.B[c.b] || {})[c.id] = o; (P[c.b] = P[c.b] || {})[c.id] = JSON.stringify(o);
    });
    relJunta(); try { vinBaja(V); } catch (e) { console.error(e); } return relEscribe(P);   /* sus oportunidades llevan el mismo nombre, teléfono y mail */
  }
  function relBorra(L) { var P = {}; L.forEach(function (c) { if (REL.B[c.b]) delete REL.B[c.b][c.id]; (P[c.b] = P[c.b] || {})[c.id] = ''; }); relJunta(); return relEscribe(P); }
  function relMeta(f) { REL.M = Object.assign({}, REL.M, f); REL.v++; return gW(relDoc().set(JSON.parse(JSON.stringify(Object.assign({ ase: REL.aid, t: new Date().toISOString() }, f))), { merge: true })); }

  /* una copia por semana, en su propio espacio: quedan las tres últimas. La copia nocturna de la oficina no lleva estos nombres */
  function relCopia() {
    var L = relTodos(), hoy = todayStr(), t = new Date().toISOString(), H = [[]], n = 0; if (REL.mal || !aseLive() || L.length < 5 || (REL.M.cp && dayDiff(REL.M.cp) > -7)) return Promise.resolve(); var s = Math.floor(Date.parse(hoy) / 6048e5) % 3;
    L.forEach(function (c) { var x = JSON.stringify([c.id, (REL.B[c.b] || {})[c.id]]); if (n + x.length > 6e5) { H.push([]); n = 0; } H[H.length - 1].push(x); n += x.length; });
    return Promise.all(H.map(function (X, i) { return relCol('copias').doc(s + '_' + i).set({ t: t, n: L.length, k: H.length, j: '[' + X.join(',') + ']' }); })).then(function () { return relMeta({ cp: hoy }); }).catch(function (e) { console.warn('Copia de la base', e); });
  }
  async function relCopias() {
    if (!relPuede()) return; var fin = tasBusy('Buscando las copias…'), G = {}, V = []; try { (await relCol('copias').get()).docs.forEach(function (d) { var x = d.data() || {}; if (!x.j) return; var g = G[x.t] = G[x.t] || { t: x.t, n: x.n, k: x.k, L: [], p: 0 }; g.p++; g.L = g.L.concat(tkJson(x.j) || []); }); } catch (e) { fin(); toast('No se pudieron leer las copias. Revisá la conexión.', { kind: 'error' }); return; } fin();
    V = Object.keys(G).sort().reverse().map(function (t) { var g = G[t]; g.F = g.L.filter(function (x) { return x && x[1] && !REL.C[x[0]]; }); return g; }).filter(function (g) { return g.p === g.k; });
    showModal('Recuperar contactos', el('div', { class: 'field' }, el('p', { class: 'sm', text: 'Cada semana se guarda una copia de tu base, que tampoco ve nadie más. Vuelven los contactos que hoy no están: los que están no se tocan.' }), V.length ? el('div', { class: 'g-card dia-box' }, V.map(function (g) { return el('div', { class: 'rel-l rel-cp' }, el('span', { class: 'rel-lx' }, el('b', { text: 'Copia del ' + dmy(g.t).slice(0, 5) }), el('span', { class: 'sm', text: g.n + (g.n === 1 ? ' contacto. ' : ' contactos. ') + (g.F.length ? g.F.length === 1 ? 'Hoy te falta 1: ' + g.F[0][1].n + '.' : 'Hoy te faltan ' + g.F.length + '.' : 'Están todos en tu base.') })), g.F.length ? el('button', { type: 'button', class: 'btn sm-btn', text: 'Traerlos', onclick: function () { var L = g.F.map(function (x) { return Object.assign({}, x[1], { id: x[0] }); }); relGuarda(L); closeModal(true); relPinta(); undoToast(L.length === 1 ? 'Volvió ' + L[0].n + '.' : 'Volvieron ' + L.length + ' contactos.', function () { relBorra(L.map(function (c) { return REL.C[c.id]; }).filter(Boolean)); relPinta(); }); } }) : null); })) : el('p', { class: 'hint', text: 'Todavía no hay ninguna. La primera se guarda sola cuando tenés 5 contactos.' })), [el('button', { type: 'button', class: 'btn', text: 'Cerrar', onclick: function () { closeModal(null); } })]);
  }

  /* ---------- teléfonos: «011 15-5555-5555», «+54 9 11 5555 5555» y «5555-5555» son el mismo ---------- */
  function relTelN(t) {
    var s = String(t || '').trim(), mas = /^\+/.test(s), d = s.replace(/\D/g, ''); if (!d) return ''; if (/^00/.test(d)) { d = d.slice(2); mas = true; }
    if (mas && !/^54/.test(d)) return '+' + d; if (/^54/.test(d) && d.length >= 12) d = d.slice(2); if (/^9/.test(d) && d.length === 11) d = d.slice(1); d = d.replace(/^0/, '');
    if (d.length === 12) { var a = /^11/.test(d) ? 2 : d.substr(3, 2) === '15' ? 3 : 4; if (d.substr(a, 2) === '15') d = d.slice(0, a) + d.slice(a + 2); }
    if (d.length === 10 && /^15/.test(d)) d = '11' + d.slice(2); return d.length === 8 ? '11' + d : d;
  }
  function relTelK(t) { var d = relTelN(t).replace(/\D/g, ''); return d.length >= 8 ? d.slice(-8) : ''; }
  function relTelV(t) { var d = relTelN(t); return /^11\d{8}$/.test(d) ? '11 ' + d.slice(2, 6) + ' ' + d.slice(6) : String(t || '').trim(); }
  function relWa(t, msg) { var d = relTelN(t); if (d.replace(/\D/g, '').length < 8) return ''; if (d.charAt(0) !== '+') return waLink('549' + d, msg) || ''; return window.PRUEBA ? 'https://wa.me/?text=' + encodeURIComponent(msg || '') : 'https://wa.me/' + d.slice(1) + '?text=' + encodeURIComponent(msg || ''); }
  function relK(c) { return relTelK(c.t) || (c.m ? 'm:' + String(c.m).trim().toLowerCase() : ''); }

  /* ---------- lo que pasó con esa persona en el resto de la plataforma, por el teléfono. Las oportunidades, también por el contacto («c:» y su código) ---------- */
  function relCruce() {
    var X = REL.x || {}; if (X.M && X.a === G.actividad && X.p === G.prelistings && X.v === CONS.v && X.l === LLA.v) return X.M; var M = {}, aid = REL.aid;
    function pon(t, f, tx, u, act) { var k = /^c:/.test(t) ? t : relTelK(t); if (!k) return; var o = M[k] = M[k] || { u: '', L: [], act: 0 }; if (tx) o.L.push([String(f || '').slice(0, 10), tx]); if (u && u > o.u) o.u = u; if (act) o.act = 1; }
    try { consDeAse(aid).forEach(function (x) { var u = ''; segC(x).forEach(function (c) { if (c[1] === 'h' || c[1] === 'v') u = c[0].slice(0, 10); }); pon(x.t, x.f, 'Consultó' + (x.d ? ' por ' + dirPub(x.d) : ''), u, segViva(x) && haceD(x.f) <= 35); }); } catch (e) {}
    try { opoRows(aid).forEach(function (o) { var u = ''; (o.r.hist || []).forEach(function (h) { if (opoHablo(h) && h.f > u) u = h.f; }); [o.tel, o.r.rel ? 'c:' + o.r.rel : ''].forEach(function (t) { pon(t, o.fecha, o.lado === 'v' ? 'Propietario' + (o.r.dir ? ' de ' + dirCorta(o.r.dir) : '') : 'Busca ' + (o.op === 'alquiler' ? 'alquilar' : 'comprar') + (o.r.zona ? ' en ' + o.r.zona : ''), u, opoAbierta(o) && !!o.proximo); }); }); } catch (e) {}
    try { G.actividad.forEach(function (v) { if (v.ase === aid && v.tipo === 'visita' && v.tel) { var ya = visHechas([v]).length && v.fecha <= todayStr(); pon(v.tel, v.fecha, (ya ? 'Visitó ' : 'Visita agendada: ') + (v.prop || 'una propiedad'), ya ? v.fecha : '', 0); } }); } catch (e) {}
    REL.x = { M: M, a: G.actividad, p: G.prelistings, v: CONS.v, l: LLA.v }; return M;
  }
  function relOtros(c) { var X = relCruce(), k = relTelK(c.t), a = k && X[k], b = X['c:' + c.id]; if (!a || !b) return a || b || null; return { u: a.u > b.u ? a.u : b.u, act: a.act || b.act, L: a.L.concat(b.L.filter(function (y) { return !a.L.some(function (z) { return z[0] === y[0] && z[1] === y[1]; }); })) }; }

  /* ---------- cuándo fue el último contacto y cuándo toca el próximo ---------- */
  function relCad(c) { return +c.cad || +(REL.M.cad || {})[c.c || 'co'] || REL_CAD[c.c || 'co']; }
  function relEstado(c) {
    var H = c.h || [], cad = relCad(c), u = '', uq = '', lf = '', ns = 0, seg = true, i, x = relOtros(c), pr = '', q;
    for (i = H.length - 1; i >= 0; i--) { var k = H[i][1], f = H[i][0].slice(0, 10); if (k === 'n' || k === 'o' || k === 'x') continue; if (!u) { u = f; uq = k; } if (k !== 's') seg = false; else if (seg) ns++; if (/[hvrd]/.test(k)) { lf = f; break; } }
    if (x && x.u > lf) { lf = x.u; if (x.u >= u) { u = x.u; uq = 'h'; } }
    if (lf) pr = addDaysStr(lf, cad);
    /* un mensaje sin respuesta no es una conversación: se vuelve a probar a la semana. Si no atendió, a los 2 y a los 5 días */
    if (u && u > lf) { q = addDaysStr(u, uq === 's' ? (ns < 2 ? 2 : ns < 3 ? 5 : Math.round(cad / 2)) : 7); if (!lf || q > pr || uq === 's') pr = q; }
    return { u: u, uq: uq, lf: lf, pr: c.p || pr, cad: cad };
  }
  /* el próximo cumpleaños o aniversario; uno que pasó hace hasta 3 días todavía cuenta */
  function relAnual(f) {
    var m = String(f || '').slice(5, 10), y = +todayStr().slice(0, 4), i, k, d; if (!/^\d\d-\d\d$/.test(m)) return null;
    for (i = y - 1; i <= y + 1; i++) { k = i + '-' + (m === '02-29' && new Date(i, 1, 29).getMonth() !== 1 ? '02-28' : m); d = dayDiff(k); if (d >= -3) return { d: d, f: k, a: i - (+String(f).slice(0, 4) || 0) }; }
    return null;
  }
  function relCuando(d) { return d === 0 ? 'hoy' : d === 1 ? 'mañana' : d === -1 ? 'ayer' : d < 0 ? 'hace ' + -d + ' días' : 'en ' + d + ' días'; }
  function relHaceTx(f) { var n = haceD(f); return n < 45 ? haceTx(n) : n < 365 ? 'hace ' + Math.round(n / 30) + ' meses' : n < 730 ? 'hace más de un año' : 'hace más de ' + Math.floor(n / 365) + ' años'; }
  function relFecha(f) { var d = dayDiff(f); return d >= -1 && d <= 1 ? relCuando(d) : (Math.abs(d) < 300 ? parseDay(f).getDate() + '/' + (parseDay(f).getMonth() + 1) : dmy(f)); }

  function relElDia(f) { var d = dayDiff(f); return d >= -1 && d <= 1 ? relCuando(d) : 'el ' + relFecha(f); }

  /* ---------- hoy ---------- */
  function relPorDia() { return +REL.M.pd || 5; }
  function relMas(n) { var k = 'juntos-rel-mas', v = tkJson(lsGet(k) || '{}'), hoy = todayStr(), a = v.d === hoy && v.a === REL.aid ? +v.n || 0 : 0; if (n) { a += n; lsSet(k, JSON.stringify({ d: hoy, a: REL.aid, n: a })); } return a; }
  /* por qué toca: p quedaron para hoy · cu cumpleaños · an aniversario de la firma · fx otra fecha suya ·
     dp el día de su profesión · vc se le vence el alquiler · t pasó el tiempo · n todavía no le habló */
  function relMotivo(c, hoy) {
    if (c.x) return null; var e = relEstado(c), cu = relAnual(c.cu), an = relAnual(c.an), k;
    if (e.u === hoy && e.uq !== 'c') return { k: 'ya', v: 0, e: e };
    if (c.p && c.p <= hoy) return { k: 'p', v: 900 + haceD(c.p), e: e, t: 'Quedaste en hablarle ' + relCuando(dayDiff(c.p)) + (c.pm ? ': ' + c.pm : '') };
    if (cu && cu.d <= 0 && !(e.u >= cu.f)) return { k: 'cu', v: 800 + cu.d, e: e, t: cu.d ? 'Cumplió años ' + relCuando(cu.d) : 'Hoy cumple años' };
    if (an && an.d <= 0 && an.a > 0 && !(e.u >= an.f)) return { k: 'an', v: 700 + an.d, e: e, n: an.a, t: (an.d ? 'Se ' + (an.a === 1 ? 'cumplió un año' : 'cumplieron ' + an.a + ' años') : 'Hoy se ' + (an.a === 1 ? 'cumple un año' : 'cumplen ' + an.a + ' años')) + ' de la firma' + (c.at ? ' de ' + c.at : '') };
    k = relExcusa(c, e, hoy); if (k) return k; if (c.p || (e.pr && e.pr > hoy)) return null; k = relOtros(c); if (k && k.act) return null;   /* ya tiene su seguimiento en Consultas o en Oportunidades */
    var w = { ce: 1.3, co: 1, le: 0.6 }[c.c] || 0.8; if (!relTelK(c.t) && !c.m) w *= 0.3;
    if (!e.u) return { k: 'n', v: w * (1 + Math.min(2, haceD(c.f || hoy) / 30)), e: e, t: k && k.L.length ? k.L[k.L.length - 1][1] + '. Todavía no le hablaste' : 'Todavía no le hablaste' };
    return { k: 't', v: w * (1 + haceD(e.pr) / e.cad), e: e, t: e.uq === 's' ? 'No te contestó ' + relHaceTx(e.u) : (e.uq === 'w' || e.uq === 'c' || e.uq === 'l') && e.u > e.lf ? 'Le escribiste ' + relHaceTx(e.u) + ' y no hablaron' : 'Hablaron ' + relHaceTx(e.lf || e.u) };
  }
  function relHoy() {
    var hoy = todayStr(), k = REL.v + '|' + hoy + '|' + CONS.v + '|' + LLA.v + '|' + relMas(); if (REL.hk === k && REL.ha === G.actividad && REL.hp === G.prelistings) return REL.H;
    var A = [], B = [], Y = []; relTodos().forEach(function (c) { var m = relMotivo(c, hoy); if (!m) return; m.c = c; if (m.k === 'ya') Y.push(m); else (m.v >= 600 ? A : B).push(m); });
    function o(x, y) { return y.v - x.v; } A.sort(o); B.sort(o); var N = relPorDia() + relMas(), r = Math.max(0, N - Y.length - A.length);
    REL.hk = k; REL.ha = G.actividad; REL.hp = G.prelistings; return (REL.H = { L: A.concat(B.slice(0, r)), Y: Y, N: N, resto: Math.max(0, B.length - r), A: A.length });
  }
  function relNums() {
    if (REL.nk === REL.v + todayStr()) return REL.N; var hoy = todayStr(), d30 = addDaysStr(hoy, -30), n = { n: 0, ce: 0, co: 0, le: 0, sc: 0, ct: 0, dia: 0, nun: 0, h30: 0, rf: 0, x: 0 };
    relTodos().forEach(function (c) {
      if (c.x) { n.x++; return; } n.n++; n[c.c || 'sc']++; if (c.c && relTelK(c.t)) n.ct++; if (c.rf) n.rf++; var e = relEstado(c); if (!e.u) n.nun++; else if (!e.pr || e.pr >= hoy) n.dia++;
      (c.h || []).forEach(function (h) { if (/[hvrd]/.test(h[1]) && h[0] >= d30) n.h30++; });
    }); REL.nk = REL.v + todayStr(); return (REL.N = n);
  }
  /* las conversaciones suman solas en «Tu semana» */
  function relBaseDe(aid) { return tkJson((gGet('negocio', aid) || {}).base || '{}'); }
  function relHablo(aid) {
    if (!(aseLive() && REL.aid === aid && REL.ok.c)) return relBaseDe(aid).h || {};
    var m = {}; relTodos().forEach(function (c) { var D = {}; (c.h || []).forEach(function (h) { var f = h[0].slice(0, 10); if (/[hvrd]/.test(h[1]) && !D[f]) { D[f] = 1; m[f] = (m[f] || 0) + 1; } }); }); return m;
  }
  djSolos = (function (o) { return function (aid) { var m = o.apply(this, arguments); try { var H = relHablo(aid); Object.keys(H).forEach(function (f) { m[f] = (m[f] || 0) + H[f]; }); } catch (e) {} return m; }; })(djSolos);

  /* ---------- lo que se publica: números para la oficina y los recordatorios de los próximos días ---------- */
  var relRT = 0; function relResumen() { clearTimeout(relRT); relRT = setTimeout(relResume, 4000); }
  function relResume() {
    if (!relListo() || REL.mal || !aseLive()) return; if (!gReady.negocio) { relResumen(); return; } try { vinPend(); } catch (e) { console.error(e); }
    var n = relNums(), hoy = todayStr(), d60 = addDaysStr(hoy, -60), d30 = addDaysStr(hoy, -30), H = relHablo(REL.aid), h = {}, k = [0, 0], of = {}, L = relTodos();
    Object.keys(H).sort().forEach(function (f) { if (f >= d60) h[f] = H[f]; });
    Object.keys(REL.K).sort().forEach(function (id) { var x = REL.K[id], q = relKNum(x); if (x.of) { var y = of[x.of] = of[x.of] || [0, 0]; y[0] += q.env; y[1] += q.resp; } Object.keys(x.S).forEach(function (c) { var s = String(x.S[c]); if (/^[sr]/.test(s) && s.slice(1) >= d30) { k[0]++; if (s.charAt(0) === 'r') k[1]++; } }); });
    var b = JSON.stringify({ n: n.n, ce: n.ce, co: n.co, le: n.le, ct: n.ct, dia: n.dia, rf: n.rf, h: h, k: k, of: of, u: hoy }), neg = gGet('negocio', REL.aid);
    if ((neg || {}).base !== b && (n.n || (neg || {}).base)) { if (neg) neg.base = b; gW(tfDb().collection('negocio').doc(REL.aid).set({ ase: REL.aid, base: b }, { merge: true })); }
    /* a quién le toca cada día, para el aviso de la mañana: lo lee solo la tarea que manda los avisos */
    var N = relPorDia(), av = {}, i, AG = relAgenda(0, 20).filter(function (x) { return /^(fx|dp|dg)$/.test(x.q); }), T = L.filter(function (c) { return !c.x; }).map(function (c) { return { n: relPri(c) || String(c.n || '').split(' ')[0], N: c.n, p: c.p || '', cu: relAnual(c.cu), pr: relEstado(c).pr, m: relMotivo(c, hoy), ac: (relOtros(c) || {}).act }; });
    function dia(f) {
      var C = T.filter(function (x) { return x.cu && x.cu.f === f; }), P = T.filter(function (x) { return x.p && (x.p === f || (f === hoy && x.p < f)); });
      var R = T.filter(function (x) { return !x.p && C.indexOf(x) < 0 && ((x.m && /^(t|n|vc)$/.test(x.m.k)) || (x.pr > hoy && x.pr <= f && !x.ac)); }).sort(function (x, y) { return ((y.m || {}).v || 0) - ((x.m || {}).v || 0); });
      P = P.concat(R.slice(0, Math.max(0, N - P.length))); var X = AG.filter(function (x) { return x.f === f; }).sort(function (x, y) { return (x.q === 'dg' ? 0 : 1) - (y.q === 'dg' ? 0 : 1); }), x0 = X[0]; if (!P.length && !C.length && !x0) return;
      av[f] = { n: P.length, t: relTx(P.slice(0, P.length > 3 ? 2 : 3).map(function (x) { return x.n; }).concat(P.length > 3 ? [(P.length - 2) + ' más'] : [])), c: relTx(C.slice(0, 3).map(function (x) { return x.N; })) };
      if (x0) av[f].x = [x0.q === 'fx' ? 'Hoy es ' + relArt(x0.t) : 'Hoy es el ' + x0.t, (x0.q === 'dg' ? 'Tenés ' + x0.L.length + ' ' + x0.s[x0.L.length === 1 ? 0 : 1] + ' en tu base' : x0.q === 'dp' ? 'Saludá a ' + relPrimeros(x0.L, 3) : 'De ' + x0.c.n) + '. El saludo ya está escrito.' + (X.length > 1 ? ' Hay ' + (X.length - 1) + ' más.' : '')];
    }
    for (i = 0; i < 21 && T.length; i++) dia(addDaysStr(hoy, i));
    av = JSON.stringify(av); if ((REL.M.av || '{}') !== av) relMeta({ av: av });
  }

  /* ---------- los mensajes: cada uno los puede cambiar ---------- */
  var REL_TX = {
    pri: ['El primero', 'Hola {nombre}, ¿cómo estás? Te cuento que estoy trabajando en Coldwell Banker Juntos, en Olivos. ¿Conocés a alguien que esté pensando en vender, comprar o alquilar?'],
    t: ['Volver a hablar', 'Hola {nombre}, ¿cómo va todo? Hace un tiempo que no hablamos y quería saber cómo estás.'],
    p: ['Cuando quedaron en hablar', 'Hola {nombre}, ¿cómo estás? Te escribo como quedamos.'],
    cu: ['Cumpleaños', '¡Feliz cumpleaños, {nombre}! Que tengas un lindo día.'],
    an: ['Aniversario de la firma', 'Hola {nombre}, ¿cómo estás? {aniversario} y quería saludarte. Cualquier cosa que necesites, acá estoy.'],
    dp: ['El día de su profesión', 'Hola {nombre}, ¡feliz {dia}! Que lo disfrutes.'],
    fx: ['Otra fecha importante', 'Hola {nombre}, me acordé de que hoy es {fecha}. ¡Muchas felicidades!'],
    vc: ['Cuando se le vence el alquiler', 'Hola {nombre}, ¿cómo estás? Me acordé de que en {vence} se te vence el alquiler. ¿Renovás o estás pensando en mudarte? Si querés, te ayudo a ver opciones.'],
    dato: ['Al que te recomendaron', 'Hola {nombre}, ¿cómo estás? {recomendo} me pasó tu teléfono. ¿Te viene bien que hablemos?']
  };
  /* a «Familia Ocampo» se le escribe «Hola», sin apellido */
  function relPri(c) { return c.a || (/^(flia|familia)\b/i.test(c.n || '') ? '' : pri(c.n)); }
  function relPresenta(t) { return /\{yo\}/.test(t) ? t : t.replace(/^(¡?Hola) \{nombre\}, ([¿¡]?)(.)/, function (x, h, s, l) { return h + ' {nombre}, soy {yo}' + (/Coldwell/.test(t) ? '. ' : ', de Coldwell Banker Juntos. ') + s + l.toUpperCase(); }); }
  /* «En el último año vendimos 6 propiedades en Olivos.» Sale de los cierres de la oficina */
  function relZonaDe(z) { var Z = ((window.ASE_MODE || {}).portal || {}).relZ || {}, k = norm(String(z || '').split(/[,\/(]/)[0]); return (k && Z[k]) || null; }
  function relDato(z) { var x = relZonaDe(z); return !x ? '' : x.v ? 'En el último año vendimos ' + (x.v === 1 ? 'una propiedad' : x.v + ' propiedades') + ' en ' + x.n + '.' : x.m ? 'Los departamentos que tenemos publicados en ' + x.n + ' están en unos ' + usd(x.m) + ' el m².' : ''; }
  function relLlena(t, c, x) {
    x = x || {}; var an = relAnual(c.an), rf = c.rf && REL.C[c.rf], n = relPri(c);
    var V = { dia: x.dia || '', fecha: x.fecha || '', vence: x.vence || '', yo: segYo(), zona: c.z || 'tu zona', dato: relDato(c.z), barrio: /\{barrio\}/.test(t) ? barLinea(c.z) : '', propiedad: x.propiedad || '', link: x.link || '', recomendo: rf ? rf.n : 'Un conocido', aniversario: (an && an.a > 0 ? (an.a === 1 ? 'Se cumple un año' : 'Se cumplen ' + an.a + ' años') : 'Se cumple otro año') + ' de la firma' + (c.at ? ' de ' + c.at : '') };
    return String(t || '').replace(/,? ?\{nombre\}/g, function (m) { return n ? m.replace('{nombre}', n) : ''; }).replace(/\{(\w+)\}/g, function (m, k) { return k in V ? V[k] : m; }).replace(/[ \t]{2,}/g, ' ').replace(/ +([.,;:!?])/g, '$1').replace(/\n{3,}/g, '\n\n').trim();
  }
  function relTexto(k, c) {
    if (k === 'n' || k === 'pri') k = c.rf && REL.C[c.rf] ? 'dato' : 'pri'; if (!REL_TX[k]) k = relEstado(c).u ? 't' : 'pri';
    var t = (REL.M.tx || {})[k] || REL_TX[k][1]; return relLlena(c.c === 'ce' || k === 'cu' || k === 'fx' ? t : relPresenta(t), c, /^(dp|fx|vc)$/.test(k) ? relExVar(c) : null);
  }

  /* ---------- piezas ---------- */
  function relAv(c, g) { var P = String(c.n || '?').replace(/[^\p{L}\s]/gu, '').trim().split(/\s+/); return el('span', { class: 'rel-av ' + (c.c || 'sc') + (g ? ' g' : ''), 'aria-hidden': 'true', text: ((P[0] || '?').charAt(0) + (P[1] || '').charAt(0)).toUpperCase() || '?' }); }
  function relTag(c) { return c.x ? el('span', { class: 'tag late', text: 'No escribirle' }) : el('span', { class: 'rel-c ' + (c.c || 'sc'), text: c.c ? REL_C[c.c][0] : 'Sin clasificar' }); }
  function relPinta() { setTimeout(function () { REL.forz = 1; try { if (gOpen && gOpen.t === 'ase' && !$('#gp').hidden) gFill(); } finally { REL.forz = 0; } }, 30); }
  function relIr(sub) { return function () { diaIr('rel', sub || 'hoy')(); }; }
  function relChips(L, on, fn, cls) { return el('div', { class: 'onb-chips rel-ch ' + (cls || ''), role: 'group' }, L.map(function (o) { var si = Array.isArray(on()) ? on().indexOf(o[0]) >= 0 : on() === o[0]; return el('button', { type: 'button', class: 'chip' + (si ? ' on' : ''), 'aria-pressed': String(si), onclick: function (e) { fn(o[0]); var d = e.currentTarget.parentNode; Array.prototype.forEach.call(d.children, function (b, i) { var s = Array.isArray(on()) ? on().indexOf(L[i][0]) >= 0 : on() === L[i][0]; b.classList.toggle('on', s); b.setAttribute('aria-pressed', String(s)); }); } }, o[1]); })); }
  function relSeg(v, fn) { return el('div', { class: 'seg rel-seg', role: 'group', 'aria-label': 'Qué tan cerca está' }, ['ce', 'co', 'le'].map(function (k) { return el('button', { type: 'button', class: 'st' + (v === k ? ' on' : ''), 'aria-pressed': String(v === k), onclick: function (e) { var d = e.currentTarget.parentNode; Array.prototype.forEach.call(d.children, function (b) { var s = b === e.currentTarget; b.classList.toggle('on', s); b.setAttribute('aria-pressed', String(s)); }); fn(k); } }, el('b', { text: REL_C[k][0] }), el('span', { class: 'sm', text: REL_C[k][2] })); })); }
  function relBtnWa(c, txt, cls, fn) { var u = relWa(c.t, txt); return u ? el('a', { class: cls || 'btn primary', href: u, target: '_blank', rel: 'noopener', 'aria-label': 'Escribirle a ' + c.n + ' por WhatsApp', onclick: fn }, icon('chat', 17), /icon/.test(cls || '') ? null : 'WhatsApp') : c.m ? el('a', { class: cls || 'btn primary', href: 'mailto:' + encodeURIComponent(c.m).replace(/%40/g, '@') + '?body=' + encodeURIComponent(txt), 'aria-label': 'Mandarle un mail a ' + c.n, onclick: fn }, icon('mail', 17), /icon/.test(cls || '') ? null : 'Mail') : null; }
  function relBtnTel(c, cls, fn) { var t = String(c.t || '').replace(/[^\d+]/g, ''); return t.length >= 6 ? el('a', { class: cls || 'btn', href: 'tel:' + t, 'aria-label': 'Llamar a ' + c.n, onclick: fn }, icon('phone', 16), /icon/.test(cls || '') ? null : 'Llamar') : null; }

  /* ---------- anotar qué pasó ---------- */
  function relAnota(id, q, o) {
    var c = REL.C[id]; if (!c || !relPuede()) return; o = o || {}; var antes = JSON.stringify(c), d = JSON.parse(antes), hoy = todayStr();
    d.h = (d.h || []).concat([[isoLoc(), q].concat(o.nota ? [String(o.nota).trim().slice(0, 400)] : [])]).slice(-40);
    if (o.p != null) { d.p = o.p; d.pm = o.pm || ''; } else if (!/[cno]/.test(q) && d.p && d.p <= hoy) { d.p = ''; d.pm = ''; }
    if (o.f) Object.keys(o.f).forEach(function (k) { d[k] = o.f[k]; }); relGuarda([d]);
    if (q === 'v') { var aid = REL.aid, ac = gNewId('actividad'); gSet('actividad', ac, { tipo: 'cac', ase: aid, fecha: hoy, quien: d.n, con: 'esfera', nota: o.nota || '', creado: new Date().toISOString(), creadoPor: meNameSafe() }); }
    if (!o.callado) { var e = relEstado(REL.C[id]); undoToast(({ h: 'Anotado: hablaron.', v: 'Anotado: se vieron. Suma en tus reuniones.', w: 'Anotado: le escribiste.', l: 'Anotado: lo llamaste.', s: 'Anotado: no contestó.', d: 'Anotado.', n: 'Nota guardada.' }[q] || 'Anotado.') + (e.pr && e.pr > hoy && q !== 'n' ? ' Vuelve a aparecer ' + relElDia(e.pr) + '.' : ''), function () { relGuarda([JSON.parse(antes)]); if (ac) gDel('actividad', ac); relPinta(); }); }
    relPinta(); return REL.C[id];
  }
  /* salió algo: queda en Oportunidades con sus datos, para seguirlo ahí */
  function relOpo(c, q) {
    var hoy = todayStr(), por = meNameSafe(), now = new Date().toISOString(), id;
    if (q === 'v' || q === 'r') { id = gNewId('prelistings'); gSet('prelistings', id, { fecha: hoy, ase: REL.aid, dir: c.d || '', loc: c.z || '', propietario: c.n, tel: c.t || '', mail: c.m || '', etapa: 'interes', resultado: 'seg', op: q === 'r' ? 'alquiler' : 'venta', proximo: addDaysStr(hoy, 2), ultimo: hoy, hist: opoSuma({}, 'o', 'Viene de la base de relaciones'), rel: c.id, vino: c.rf ? 'ref' : 'base', creado: now, creadoPor: por }); }
    else { id = gNewId('actividad'); gSet('actividad', id, { tipo: 'busqueda', ase: REL.aid, fecha: hoy, quien: c.n, tel: c.t || '', mail: c.m || '', op: q === 'a' ? 'alquiler' : 'compra', tprop: '', zona: c.z || '', amb: '', pres: null, presMon: 'U$S', estado: 'act', etapa: 'nueva', nota: '', proximo: addDaysStr(hoy, 2), ultimo: hoy, hist: opoSuma({}, 'o', 'Viene de la base de relaciones'), rel: c.id, vino: c.rf ? 'ref' : 'base', creado: now, creadoPor: por }); }
    var x = REL.C[c.id]; if (x) { var d = JSON.parse(JSON.stringify(x)), Q = d.q || []; if (Q.indexOf(q) < 0) d.q = Q.concat([q]); d.h = (d.h || []).concat([[isoLoc(), 'o', (q === 'v' ? 'Quiere vender' : q === 'r' ? 'Quiere poner en alquiler' : q === 'a' ? 'Busca alquilar' : 'Busca comprar')]]).slice(-40); relGuarda([d]); }
    toast(c.n + ' quedó en Oportunidades. Te lo recordamos pasado mañana.', { action: { label: 'Completar', fn: function () { var r = gGet(q === 'v' || q === 'r' ? 'prelistings' : 'actividad', id); if (!r) return; if (q === 'v' || q === 'r') preForm(r); else actForm('busqueda', r); } } });
  }
  /* después de una conversación: cuándo sigue, qué contó y si salió algo. Con «Listo» solo ya queda anotado */
  function relDespues(id, q, fin, vuelve) {
    var c = REL.C[id]; if (!c) return; var cad = relCad(c), S = { p: '', q: '' }, hoy = todayStr(), nota = el('textarea', { rows: 2, placeholder: 'Ej.: se muda en marzo, la hija busca un 2 ambientes' }), fe = el('input', { type: 'date', min: addDaysStr(hoy, 1), 'aria-label': 'Fecha' }), feb = el('div', { hidden: true }, fe), pm = el('input', { type: 'text', placeholder: 'Para qué (opcional)', hidden: true });
    var P = [['', 'En ' + cad + ' días']].concat([[7, 'En una semana'], [30, 'En un mes'], [90, 'En 3 meses']].filter(function (x) { return x[0] !== cad; }), [['f', 'Elegir fecha']]);
    var ref = el('div', { class: 'rel-ref', hidden: true }), rn = el('input', { type: 'text', placeholder: 'Nombre', 'aria-label': 'Nombre de la persona que te recomendó' }), rt = el('input', { type: 'tel', placeholder: 'Celular', 'aria-label': 'Celular' }), sup = relMasDe(c, { corto: 1 }); ref.append(rn, rt);
    function guarda() {
      var f = sup.v(), p = S.p === 'f' ? fe.value : S.p ? addDaysStr(hoy, +S.p) : null, con = S.q === 'd' && rn.value.trim() ? 'd' : q || 'h'; if (!f) return; if (S.p === 'f' && !fe.value) { fe.focus(); return; }
      relAnota(id, con, { nota: nota.value.trim(), p: p, pm: pm.value.trim(), callado: !!S.q, f: f });
      if (S.q && S.q !== 'd') relOpo(REL.C[id], S.q);
      if (S.q === 'd' && rn.value.trim()) { var k = relTelK(rt.value), ya = k && relTodos().filter(function (x) { return relTelK(x.t) === k; })[0]; if (ya) toast(ya.n + ' ya estaba en tu base.'); else { relGuarda([{ n: rn.value.trim().slice(0, 80), t: relTelV(rt.value), rf: id, o: 'rec', f: hoy }]); toast('Sumamos a ' + rn.value.trim() + ' a tu base, con el recomendado de ' + (relPri(c) || c.n) + '.'); } }
      closeModal(true); if (fin) setTimeout(fin, 60);
    }
    showModal((q === 'v' ? 'Te viste con ' : q === 'r' ? 'Te respondió ' : 'Hablaste con ') + (relPri(c) || c.n), el('div', { class: 'field rel-d' },
      preg('¿Salió algo?', relChips([['v', 'Quiere vender'], ['c', 'Busca comprar'], ['a', 'Busca alquilar'], ['r', 'Pone en alquiler'], ['d', 'Me recomendó a alguien']], function () { return S.q; }, function (k) { S.q = S.q === k ? '' : k; ref.hidden = S.q !== 'd'; if (S.q === 'd') rn.focus(); })), ref,
      preg('¿Cuándo le volvés a hablar?', relChips(P, function () { return S.p; }, function (k) { S.p = k; feb.hidden = k !== 'f'; pm.hidden = !k; })), feb, pm, fld('Qué te contó', nota), el('details', { class: 'rel-mas' }, el('summary', { text: 'Anotar algo que supiste de ' + (relPri(c) || c.n) }), sup.n)),
      [el('button', { type: 'button', class: 'btn ghost', text: vuelve ? 'Volver' : 'Cancelar', onclick: function () { if (vuelve) vuelve(); else closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Listo', onclick: guarda })]);
  }
  function relTocaTel(c) { return function () { setTimeout(function () { relQue(c.id); }, 400); }; }
  function relTocaWa(c, k) { return function () { setTimeout(function () { relAnota(c.id, 'w'); }, 50); }; }
  function relQue(id) {
    var c = REL.C[id]; if (!c || !relPuede()) return; function b(t, cl, fn) { return el('button', { type: 'button', class: 'vis-b ' + cl, text: t, onclick: fn }); } function va(q) { return function () { closeModal(true); relAnota(id, q); }; }
    showModal('¿Cómo te fue con ' + (relPri(c) || c.n) + '?', el('div', { class: 'field' }, el('div', { class: 'vis-r' }, b('Hablamos', 'ok', function () { relDespues(id, 'h'); }), b('Nos vimos', 'ok', function () { relDespues(id, 'v'); }), b('No contestó', '', va('s')), b('Le escribí', '', va('w')))), [el('button', { type: 'button', class: 'btn ghost', text: 'Después', onclick: function () { closeModal(null); } })]);
  }
  /* el cuadro del mensaje crece con el texto */
  function relAlto(ta) { function f() { if (!ta.isConnected) return; ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 4, 360) + 'px'; } ta.addEventListener('input', f); setTimeout(f, 0); return ta; }
  /* de a uno, con botones grandes */
  function relRepasa(L, i) {
    if (!relPuede()) return; i = i || 0; var x = L[i]; while (x && !REL.C[x.c.id]) x = L[++i]; if (!x) { closeModal(true); if (L.length > 1) toast('Listo: repasaste los ' + L.length + '.'); relPinta(); return; }
    var c = REL.C[x.c.id], msg = relAlto(el('textarea', { rows: 3, 'aria-label': 'Mensaje' })), toco = '', H = (c.h || []).filter(function (h) { return h[2]; }).slice(-1)[0]; msg.value = relTexto(x.k, c); function sig() { relRepasa(L, i + 1); } function otra() { relRepasa(L, i); } function va(q) { return function () { relAnota(c.id, q, { callado: L.length > 1 }); sig(); }; }
    var wa = relBtnWa(c, msg.value, 'btn primary', function (e) { toco = 'w'; var u = relWa(c.t, msg.value); if (u) e.currentTarget.setAttribute('href', u); }), tel = relBtnTel(c, 'btn', function () { toco = 'l'; });
    var body = el('div', { class: 'seg-c rel-r' }, relQuieto(el('div', { class: 'seg-q' }, relAv(c, 1), el('div', {}, el('b', { text: c.n }), el('span', { class: 'sm', text: [c.c ? REL_C[c.c][0] : '', relDe(REL_G, c.g), c.z].filter(Boolean).join(' · ') }), el('span', { class: 'rel-m', text: x.t + '.' })))),
      c.no || H || relSabe(c) ? el('div', { class: 'rel-n' }, relSabe(c) ? el('b', { text: relSabe(c) }) : null, c.no ? el('span', { text: c.no }) : null, H ? el('span', { class: 'sm', text: 'La última vez, ' + relHaceTx(H[0].slice(0, 10)) + ': ' + H[2] }) : null) : null,
      wa ? fld('Mensaje', msg) : null, wa || tel ? el('div', { class: 'seg-a' + (wa && tel ? '' : ' una') }, wa, tel) : el('div', { class: 'banner-lite' }, el('span', { text: 'No tiene teléfono ni mail.' }), el('button', { type: 'button', class: 'linkish', text: 'Agregarlo', onclick: function () { relForm(c, function () { relRepasa(L, i); }); } })),
      el('b', { class: 'sm seg-t', text: '¿Qué pasó?' }), el('div', { class: 'seg-b' }, el('button', { type: 'button', class: 'btn', text: 'Hablamos', onclick: function () { relDespues(c.id, 'h', sig, otra); } }), el('button', { type: 'button', class: 'btn', text: 'Le escribí', onclick: va('w') }), el('button', { type: 'button', class: 'btn', text: 'No contestó', onclick: va('s') }), el('button', { type: 'button', class: 'btn', text: 'Nos vimos', onclick: function () { relDespues(c.id, 'v', sig, otra); } })),
      el('div', { class: 'seg-l' }, el('span', { class: 'sm', text: 'Recordámelo' }), [['mañana', 1], ['en una semana', 7], ['en un mes', 30]].map(function (o) { return el('button', { type: 'button', class: 'chip', text: o[0], onclick: function () { var d = JSON.parse(JSON.stringify(REL.C[c.id])); d.p = addDaysStr(todayStr(), o[1]); relGuarda([d]); sig(); } }); }), el('button', { type: 'button', class: 'linkish', text: 'Ver ficha', onclick: function () { relFicha(c.id); } })));
    showModal(L.length > 1 ? 'Hoy te toca hablar · ' + (i + 1) + ' de ' + L.length : 'Hoy te toca hablar', body, [el('button', { type: 'button', class: 'btn ghost', text: 'Cerrar', onclick: function () { closeModal(null); } }), L.length > 1 ? el('button', { type: 'button', class: 'btn', text: i + 1 < L.length ? 'Pasar al siguiente' : 'Terminar', onclick: function () { if (toco) relAnota(c.id, toco, { callado: 1 }); sig(); } }) : null].filter(Boolean)).then(function (v) { if (v == null && toco) relAnota(c.id, toco); });
  }

  /* ---------- la ficha ---------- */
  function relEditar(c, f) { var d = JSON.parse(JSON.stringify(REL.C[c.id] || c)); Object.keys(f).forEach(function (k) { d[k] = f[k]; }); relGuarda([d]); relPinta(); return REL.C[d.id]; }
  function relCumTx(f) { var m = String(f || '').slice(5, 10).split('-'); return m.length === 2 && +m[1] ? +m[1] + ' de ' + MESES[+m[0] - 1] : ''; }
  function relFicha(id) {
    var c = REL.C[id]; if (!c) return; var vivo = aseLive(), e = relEstado(c), cu = relAnual(c.cu), hoy = todayStr(), O = (relOtros(c) || {}).L || [], rf = c.rf && REL.C[c.rf], hijos = relTodos().filter(function (x) { return x.rf === id; }), OP = vinFichas(c), m = relMotivo(c, hoy), tx = relTexto(m && m.k !== 'ya' ? m.k : 't', c);
    function dato(t, v) { return v ? el('div', {}, el('span', { class: 'sm', text: t }), el('span', { text: v })) : null; }
    var H = (c.h || []).map(function (h) { return [h[0], REL_H[h[1]] || '', h[2] || '']; }).concat(O.map(function (x) { return [x[0], x[1], '']; })).sort(function (a, b) { return a[0] < b[0] ? 1 : -1; });
    var hist = el('div', { class: 'rel-h' }); function pinta(n) { hist.replaceChildren.apply(hist, H.slice(0, n).map(function (h) { return el('div', {}, el('span', { class: 'sm', text: dmy(h[0]).slice(0, String(h[0]).slice(0, 4) === hoy.slice(0, 4) ? 5 : 10) }), el('span', {}, el('b', { text: h[1] }), h[2] ? (h[1] ? ': ' : '') + h[2] : '')); }).concat(H.length > n ? [el('button', { type: 'button', class: 'linkish', text: 'Ver todo', onclick: function () { pinta(99); } })] : [])); } pinta(5);
    var nota = el('input', { type: 'text', placeholder: 'Sumar una nota', 'aria-label': 'Sumar una nota' }); nota.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && nota.value.trim()) { ev.preventDefault(); relAnota(id, 'n', { nota: nota.value, callado: 1 }); relFicha(id); } });
    var prox = c.x ? 'Pidió que no le escribas: no aparece en tu lista ni en las campañas.' : m && m.k !== 'ya' ? m.t + '.' : e.pr && e.pr > hoy ? 'Vuelve a aparecer ' + relElDia(e.pr) + (c.p && c.pm ? ': ' + c.pm : '') + '.' : (relOtros(c) || {}).act ? 'Tiene su seguimiento en Consultas o en Oportunidades.' : '';
    var fe = el('input', { type: 'date', min: hoy, value: c.p || '', 'aria-label': 'Volver a hablarle el' }); fe.addEventListener('change', function () { relEditar(c, { p: fe.value, pm: fe.value ? c.pm || '' : '' }); toast(fe.value ? 'Te lo recordamos el ' + dmy(fe.value) + '.' : 'Vuelve a la frecuencia de siempre.'); });
    var body = el('div', { class: 'rel-f' }, el('div', { class: 'seg-q' }, relAv(c, 1), el('div', {}, el('div', { class: 'rel-nm' }, el('b', { text: c.n || 'Sin nombre' }), relTag(c)), el('span', { class: 'sm', text: [relDe(REL_G, c.g), c.z, c.t].filter(Boolean).join(' · ') }), prox ? el('span', { class: 'rel-m', text: prox }) : null)),
      vivo ? el('div', { class: 'rel-fa' }, c.x ? null : relBtnWa(c, tx, 'btn primary', relTocaWa(c)), relBtnTel(c, 'btn', relTocaTel(c)), el('button', { type: 'button', class: 'btn', text: 'Anotar que hablamos', onclick: function () { relDespues(id, 'h'); } }), el('button', { type: 'button', class: 'btn', onclick: function () { closeModal(null); visForm(window.ASE_MODE.asesorId, null, { quien: c.n || '', tel: c.t || '', mail: c.m || '' }); } }, icon('calendar', 16), 'Visita')) : null,
      OP.length ? el('div', { class: 'vin-f' }, el('span', { class: 'sm', text: 'En Oportunidades' }), OP.map(function (y) { return el('button', { type: 'button', class: 'linkbtn', text: opoTag(y).textContent + (y.desc ? ': ' + y.desc : ''), onclick: function () { opoIr(y.src, y.id); } }); })) : null,
      !c.c && vivo ? preg('¿Qué tan cerca está?', relSeg('', function (k) { relEditar(c, { c: k }); setTimeout(function () { relFicha(id); }, 60); })) : null,
      el('div', { class: 'rel-da' }, dato('Se dedica a', c.pf), dato('Hijos', relHijosTx(c)), dato('Vivienda', relVivTx(c)), dato('Próxima excusa', c.x ? '' : relProxima(c)), dato('Cumpleaños', relCumTx(c.cu) + (cu && cu.d >= 0 && cu.d <= 30 ? ' (' + relCuando(cu.d) + ')' : '')), dato('Le interesa', (c.q || []).map(function (k) { return relDe(REL_Q, k).toLowerCase(); }).join(', ')), dato('Su propiedad', c.d), dato('Mail', c.m), dato('Otro teléfono', c.t2), dato('Firmó', c.an ? dmy(c.an) + (c.at ? ' · ' + c.at : '') : ''), dato('Gustos y etiquetas', (c.e || []).join(', ')), dato('Otras fechas', (c.fx || []).map(function (x) { return x[1] + ', ' + relCumTx(x[0]); }).join(' · ')), dato('Te lo recomendó', rf ? rf.n : ''), dato('Te recomendó a', relTx(hijos.map(function (x) { return x.n; }))), dato('Cada cuánto', c.cad ? 'Cada ' + c.cad + ' días' : '')),
      vivo && !c.x ? barParaUno(c) : null, c.no ? el('p', { class: 'rel-no', text: c.no }) : null, vivo && !c.x && !(c.pf && c.hi) ? el('button', { type: 'button', class: 'linkish rel-sm', text: c.pf || c.hi || c.vi ? 'Completar lo que sabés' : 'Anotar a qué se dedica, si tiene hijos y qué le gusta', onclick: function () { relConoce([id], 0, function () { relFicha(id); }); } }) : null,
      vivo && !c.x ? el('div', { class: 'grid' }, fld('Volver a hablarle el', fe), preg('Abrir una oportunidad', el('div', { class: 'row-wrap' }, [['v', 'Quiere vender'], ['c', 'Busca comprar'], ['a', 'Busca alquilar']].map(function (o) { return el('button', { type: 'button', class: 'btn sm-btn', text: o[1], onclick: function () { closeModal(null); relOpo(c, o[0]); relPinta(); } }); })))) : null,
      el('div', { class: 'rel-hh' }, el('b', { text: 'Historia' }), vivo ? nota : null, H.length ? hist : el('p', { class: 'sm', text: 'Todavía no hay nada anotado.' })));
    showModal('Contacto', body, [vivo ? moreBtn([{ label: c.x ? 'Volver a incluirlo' : 'No quiere que le escriba', fn: function () { var ax = !c.x; relEditar(c, { x: ax ? 1 : '', h: ax ? (c.h || []).concat([[isoLoc(), 'x']]) : c.h, p: '' }); closeModal(null); undoToast(ax ? 'No aparece más en tu lista ni en las campañas.' : 'Listo, vuelve a tu lista.', function () { relEditar(c, { x: c.x || '', h: c.h, p: c.p || '' }); }); } }, { label: 'Sacarlo de mi base', danger: true, fn: function () { closeModal(null); relBorra([c]); relPinta(); undoToast(c.n + ' ya no está en tu base.' + (OP.length ? ' Lo que tiene en Oportunidades sigue ahí.' : ''), function () { relGuarda([c]); relPinta(); }); } }]) : null, el('button', { type: 'button', class: 'btn ghost', text: 'Cerrar', onclick: function () { closeModal(null); } }), vivo ? el('button', { type: 'button', class: 'btn', text: 'Editar', onclick: function () { relForm(REL.C[id], function () { relFicha(id); }); } }) : null].filter(Boolean));
  }

  /* ---------- cargar o corregir uno ---------- */
  function relZonas() { var Z = {}; relTodos().forEach(function (c) { if (c.z) Z[norm(c.z)] = c.z; }); try { listItems('localidades').forEach(function (x) { var k = norm(x.n); if (!Z[k]) Z[k] = x.n; }); } catch (e) {} return Object.keys(Z).sort().map(function (k) { return Z[k]; }); }
  function relEtis() { var E = {}; relTodos().forEach(function (c) { (c.e || []).forEach(function (t) { var k = norm(t); if (!E[k]) E[k] = [t, 0]; E[k][1]++; }); }); return Object.keys(E).map(function (k) { return E[k]; }).sort(function (a, b) { return b[1] - a[1]; }); }
  function relCumIn(v) {
    var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || '') || [], d = el('select', { 'aria-label': 'Día', 'data-nosearch': '1' }, [el('option', { value: '', text: 'Día' })]), me = el('select', { 'aria-label': 'Mes', 'data-nosearch': '1' }, [el('option', { value: '', text: 'Mes' })].concat(MESES.map(function (x, i) { return el('option', { value: pad(i + 1), text: cap(x).slice(0, 3) }); }))), a = el('input', { type: 'text', inputmode: 'numeric', maxlength: 4, placeholder: 'Año', 'aria-label': 'Año, si lo sabés', value: m[1] && +m[1] ? m[1] : '' }), i;
    for (i = 1; i <= 31; i++) d.append(el('option', { value: pad(i), text: String(i) })); d.value = m[3] || ''; me.value = m[2] || '';
    return { n: el('div', { class: 'rel-cu' }, d, me, a), v: function () { if (!d.value || !me.value) return ''; var y = +a.value >= 1900 && +a.value <= +todayStr().slice(0, 4) ? a.value : '0000'; return y + '-' + me.value + '-' + (me.value === '02' && +d.value > 29 ? '29' : /^(04|06|09|11)$/.test(me.value) && d.value === '31' ? '30' : d.value); } };
  }
  function relForm(c, fin, ini) {
    if (!relPuede()) return; var nue = !c || !c.id, S = JSON.parse(JSON.stringify(Object.assign({ n: '', c: '', g: '', q: [], e: [] }, c || {}, ini || {}))); S.q = S.q || []; S.e = S.e || [];
    function i(k, a) { return el('input', Object.assign({ type: 'text', value: S[k] || '', autocomplete: 'off' }, a || {})); }
    var n = i('n', { placeholder: 'Nombre y apellido' }), t = i('t', { type: 'tel', placeholder: '11 5555 5555' }), z = i('z', { list: 'relZL', placeholder: 'Barrio o localidad' }), m = i('m', { type: 'email' }), a = i('a', { placeholder: pri(S.n) || 'Como le decís' }), d = i('d', { placeholder: 'Si tiene una que pueda vender o alquilar' }), X = relMasDe(S), rfi = i('_r', { list: 'relRL', placeholder: 'Nombre de alguien de tu base' }), cum = relCumIn(S.cu), no = el('textarea', { rows: 3, placeholder: 'Familia, trabajo, gustos: lo que te sirva para la próxima charla' });
    no.value = S.no || ''; rfi.value = S.rf && REL.C[S.rf] ? REL.C[S.rf].n : ''; n.addEventListener('input', function () { a.placeholder = pri(n.value) || 'Como le decís'; }); n.addEventListener('change', function () { X.prof(relProfNom(n.value)); });
    var cad = el('select', { 'data-nosearch': '1' }, [['', 'Según qué tan cerca está'], ['15', 'Cada 15 días'], ['30', 'Una vez por mes'], ['60', 'Cada 2 meses'], ['90', 'Cada 3 meses'], ['180', 'Cada 6 meses'], ['365', 'Una vez por año']].map(function (o) { return el('option', { value: o[0], text: o[1] }); })); cad.value = String(S.cad || ''); if (cad.selectedIndex < 0) cad.value = '';
    var g = el('select', { 'data-nosearch': '1' }, [el('option', { value: '', text: 'Elegí…' })].concat(REL_G.map(function (x) { return el('option', { value: x[0], text: x[1] }); }))); g.value = S.g || '';
    var av = el('p', { class: 'hint err', hidden: true, role: 'alert' }), ya = el('div', { class: 'banner-lite', hidden: true });
    function repe() { var k = relTelK(t.value), x = k && relTodos().filter(function (y) { return y.id !== S.id && relTelK(y.t) === k; })[0]; ya.hidden = !x; if (x) ya.replaceChildren(el('span', { text: 'Ese teléfono ya está: ' + x.n + '.' }), el('button', { type: 'button', class: 'linkish', text: 'Ver', onclick: function () { relFicha(x.id); } })); return x; } t.addEventListener('change', repe);
    var otro = 0;
    function guarda() {
      av.hidden = true; if (!n.value.trim()) { av.textContent = 'Poné el nombre.'; av.hidden = false; n.focus(); return; } var tn = relTelN(t.value).replace(/\D/g, ''); if (tn && tn.length < 8) { av.textContent = 'Revisá el teléfono: le faltan números.'; av.hidden = false; t.focus(); return; } if (m.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.value.trim())) { av.textContent = 'Revisá el mail.'; av.hidden = false; m.focus(); return; } if (nue && repe()) return; var f = X.v(); if (!f) { var dt = X.n.closest('details'); if (dt) dt.open = true; return; }
      var r = norm(rfi.value), rr = r && relTodos().filter(function (x) { return x.id !== S.id && norm(x.n) === r; })[0], o = Object.assign({}, S, { n: n.value.trim().slice(0, 80), t: relTelV(t.value), z: z.value.trim().slice(0, 60), m: m.value.trim(), a: a.value.trim().slice(0, 40), d: d.value.trim().slice(0, 120), g: g.value, no: no.value.trim().slice(0, 1200), cu: cum.v(), cad: +cad.value || '', rf: r ? (rr ? rr.id : S.rf || '') : '' }, f); delete o._r;
      if (nue) { o.f = todayStr(); o.o = o.o || ''; } relGuarda([o]); closeModal(true); relPinta(); toast(nue ? o.n + ' ya está en tu base.' : 'Guardado.'); if (otro) setTimeout(function () { relForm(null, fin, { c: S.c, g: g.value, z: z.value.trim() }); }, 80); else if (fin) setTimeout(function () { fin(o.id); }, 60);
    }
    showModal(nue ? 'Sumar a tu base' : 'Editar', el('div', { class: 'field rel-fo' }, el('div', { class: 'grid' }, fld('Nombre', n), fld('Celular', t)), ya, preg('¿Qué tan cerca está?', relSeg(S.c, function (k) { S.c = k; })), fld('De dónde lo conocés', g),
      el('details', { class: 'rel-mas', open: nue ? null : true }, el('summary', { text: 'Para tener de qué hablar' }), X.n), el('details', { class: 'rel-mas', open: nue ? null : true }, el('summary', { text: 'Más datos' }), el('div', { class: 'field' }, el('div', { class: 'grid' }, fld('Zona', z), preg('Cumpleaños', cum.n)), preg('Qué le puede interesar', relChips(REL_Q, function () { return S.q; }, function (k) { var p = S.q.indexOf(k); if (p < 0) S.q.push(k); else S.q.splice(p, 1); })), fld('Su propiedad', d), el('div', { class: 'grid' }, fld('Mail', m), fld('Cómo le decís en los mensajes', a)), el('div', { class: 'grid' }, fld('Quién te lo recomendó', rfi), fld('Cada cuánto hablarle', cad)), fld('Notas', no))),
      el('datalist', { id: 'relZL' }, relZonas().map(function (x) { return el('option', { value: x }); })), el('datalist', { id: 'relRL' }, relTodos().map(function (x) { return el('option', { value: x.n }); })), av),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); if (!nue && fin) setTimeout(function () { fin(S.id); }, 60); } }), nue && !fin ? el('button', { type: 'button', class: 'btn', text: 'Guardar y sumar otro', onclick: function () { otro = 1; guarda(); otro = 0; } }) : null, el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: guarda })].filter(Boolean));
    if (nue && !esMovil()) setTimeout(function () { n.focus(); }, 40);
  }
  /* un menú «…» adentro de una ventana va en la ventana: si no, quedaba detrás y no se podía tocar */
  openMenu = (function (o) { return function (anchor) { var m = $('#menu'), d = (anchor && anchor.closest && anchor.closest('dialog[open]')) || document.body; if (m && m.parentNode !== d) d.append(m); return o.apply(this, arguments); }; })(openMenu);
  try { $('#menu').addEventListener('keydown', function (e) { if (e.key === 'Escape' && e.currentTarget.closest('dialog')) { e.preventDefault(); e.stopPropagation(); closeMenu(); } }); } catch (e) {}

  /* ---------- filtros: sirven para la lista y para elegir a quién va una campaña ---------- */
  var REL_U = [['', 'Cualquier momento'], ['nunca', 'Todavía no les hablé'], ['30', 'Hace más de un mes'], ['90', 'Hace más de 3 meses'], ['180', 'Hace más de 6 meses'], ['r', 'En los últimos 30 días']];
  function relF0() { return { q: '', c: [], p: [], h: [], k: [], v: [], a: [], g: [], z: [], e: [], i: [], u: '', cu: '', x: '' }; }
  var REL_FL = ['c', 'p', 'h', 'k', 'v', 'a', 'g', 'z', 'e', 'i'];   /* las que son listas */
  function relFn(F) { return REL_FL.reduce(function (n, k) { return n + F[k].length; }, 0) + (F.u ? 1 : 0) + (F.cu ? 1 : 0) + (F.x ? 1 : 0); }
  function relPasa(c, F, mes) {
    if (F.x === 'no' ? !c.x : F.x !== 'todos' && c.x) return false; if (F.x === 'st' && relTelK(c.t)) return false;
    if (F.c.length && F.c.indexOf(c.c || 'sc') < 0) return false; if (F.p.length && F.p.indexOf(c.pf ? relPK(c.pf) : '') < 0) return false; if (F.h.length && F.h.indexOf(c.hi || '') < 0) return false; if (F.k.length && !(c.he || []).some(function (k) { return F.k.indexOf(k) >= 0; })) return false;
    if (F.a.length && F.a.indexOf(relEdadK(c)) < 0) return false; if (F.v.length && F.v.indexOf(c.vi || '') < 0 && !(F.v.indexOf('v') >= 0 && (relVence(c) || {}).ya)) return false; if (F.g.length && F.g.indexOf(c.g || '') < 0) return false; if (F.z.length && F.z.indexOf(norm(c.z)) < 0) return false;
    if (F.e.length && !(c.e || []).some(function (t) { return F.e.indexOf(norm(t)) >= 0; })) return false; if (F.i.length && !(c.q || []).some(function (k) { return F.i.indexOf(k) >= 0; })) return false;
    if (F.cu && String(c.cu || '').slice(5, 7) !== (F.cu === 'mes' ? mes : F.cu)) return false;
    if (F.u) { var u = relEstado(c).u; if (F.u === 'nunca' ? u : F.u === 'r' ? !u || haceD(u) > 30 : !u || haceD(u) < +F.u) return false; }
    if (F.q) { var q = norm(F.q), k = q.replace(/\D/g, ''); if (norm([c.n, c.a, c.z, c.m, c.d, c.no, c.pf, c.pf ? relPN(relPK(c.pf)) : '', relHijosTx(c), relVivTx(c), (c.e || []).join(' '), relDe(REL_G, c.g)].join(' ')).indexOf(q) < 0 && !(k.length >= 4 && String(c.t || '').replace(/\D/g, '').indexOf(k) >= 0)) return false; }
    return true;
  }
  function relFiltra(F) { var mes = todayStr().slice(5, 7); return relTodos().filter(function (c) { return relPasa(c, F, mes); }); }
  /* qué se eligió, en palabras: «Cercanos y conocidos · Olivos» */
  function relFtx(F) {
    var Z = {}, E = {}; if (F.z.length || F.e.length) relTodos().forEach(function (c) { if (c.z) Z[norm(c.z)] = c.z; (c.e || []).forEach(function (t) { E[norm(t)] = t; }); });
    return [['c', F.c, function (k) { return k === 'sc' ? 'Sin clasificar' : REL_C[k][1]; }], ['p', F.p, relPN], ['h', F.h, function (k) { return REL_HI[k]; }], ['k', F.k, function (k) { return REL_HE[k]; }], ['v', F.v, function (k) { return REL_VI[k]; }], ['a', F.a, function (k) { return REL_ED[k]; }], ['g', F.g, function (k) { return k ? relDe(REL_G, k) : 'Sin grupo'; }], ['z', F.z, function (k) { return k ? Z[k] || k : 'Sin zona'; }], ['e', F.e, function (k) { return '#' + (E[k] || k); }], ['i', F.i, function (k) { return 'Le interesa ' + relDe(REL_Q, k).toLowerCase(); }]].reduce(function (L, x) { x[1].forEach(function (k) { L.push([x[0], k, x[2](k)]); }); return L; }, [])
      .concat(F.u ? [['u', '', relDe(REL_U, F.u)]] : [], F.cu ? [['cu', '', F.cu === 'mes' ? 'Cumplen este mes' : 'Cumplen en ' + MESES[+F.cu - 1]]] : [], F.x ? [['x', '', { no: 'No quieren que les escriba', st: 'Sin teléfono' }[F.x] || '']] : []);
  }
  function relSaca(F, x) { if (Array.isArray(F[x[0]])) F[x[0]] = F[x[0]].filter(function (k) { return k !== x[1]; }); else F[x[0]] = ''; }
  function relFiltros(F, fin) {
    var W = JSON.parse(JSON.stringify(F)), Z = {}, E = relEtis(), P = relPs(), N = { g: {}, h: {}, k: {}, v: {}, a: {} }, pie = el('button', { type: 'button', class: 'btn primary', onclick: function () { closeModal(true); fin(W); } });
    function suma(k, v) { if (v) N[k][v] = (N[k][v] || 0) + 1; }
    relTodos().forEach(function (c) { if (c.z) { var k = norm(c.z); Z[k] = Z[k] || [c.z, 0]; Z[k][1]++; } suma('g', c.g); suma('h', c.hi); (c.he || []).forEach(function (x) { suma('k', x); }); suma('v', c.vi); suma('v', (relVence(c) || {}).ya ? 'v' : ''); suma('a', relEdadK(c)); }); Z = Object.keys(Z).sort(function (a, b) { return Z[b][1] - Z[a][1]; }).map(function (k) { return [k, Z[k][0]]; });
    function cu() { var n = relFiltra(W).length; pie.textContent = n === 1 ? 'Ver 1 contacto' : 'Ver ' + n + ' contactos'; }
    /* si hay muchas, se ven las que más gente tienen y las elegidas; el resto, con un toque */
    function multi(k, L, m) {
      var d = el('div', { class: 'rel-mu' }); function pon(V) { d.replaceChildren(relChips(V, function () { return W[k]; }, function (v) { var p = W[k].indexOf(v); if (p < 0) W[k].push(v); else W[k].splice(p, 1); cu(); })); if (V.length < L.length) d.append(el('button', { type: 'button', class: 'linkish', text: 'Ver las ' + L.length, onclick: function () { pon(L); } })); }
      pon(m && L.length > m + 2 ? L.filter(function (o, i) { return i < m || W[k].indexOf(o[0]) >= 0; }) : L); return d;
    }
    function hay(t, k, O) { var L = Object.keys(O).filter(function (x) { return N[k][x]; }).map(function (x) { return [x, O[x]]; }); return L.length ? preg(t, multi(k, L)) : null; }
    function uno(k, L) { var s = el('select', { 'data-nosearch': '1' }, L.map(function (o) { return el('option', { value: o[0], text: o[1] }); })); s.value = W[k]; s.addEventListener('change', function () { W[k] = s.value; cu(); }); return s; }
    showModal('Filtrar', el('div', { class: 'field rel-fi' }, preg('Qué tan cerca está', multi('c', [['ce', 'Cercanos'], ['co', 'Conocidos'], ['le', 'Lejanos'], ['sc', 'Sin clasificar']])), fld('La última vez que hablaron', uno('u', REL_U)),
      P.length ? preg('A qué se dedica', multi('p', P, 10)) : null, hay('Hijos', 'h', REL_HI), hay('Edad de los hijos', 'k', { c: 'Chicos', a: 'Adolescentes', g: 'Grandes' }), hay('Vivienda', 'v', { d: 'Casa propia', a: 'Alquilan', v: 'Se les vence pronto' }), hay('Edad', 'a', REL_ED), P.length || Object.keys(N.h).length ? null : el('p', { class: 'sm', text: 'También se filtra por profesión, hijos, vivienda y edad: aparecen acá a medida que los cargás en cada ficha.' }),
      Object.keys(N.g).length ? preg('De dónde lo conocés', multi('g', REL_G.filter(function (g) { return N.g[g[0]]; }))) : null, Z.length ? preg('Zona', multi('z', Z, 10)) : null, E.length ? preg('Gustos y etiquetas', multi('e', E.map(function (x) { return [norm(x[0]), x[0]]; }), 12)) : null,
      preg('Qué le puede interesar', multi('i', REL_Q)), el('div', { class: 'grid' }, fld('Cumpleaños', uno('cu', [['', 'Cualquiera'], ['mes', 'Este mes']].concat(MESES.map(function (m, i) { return [pad(i + 1), 'En ' + m]; })))), fld('Además', uno('x', [['', 'Todos'], ['st', 'Sin teléfono'], ['no', 'No quieren que les escriba']])))),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Limpiar', onclick: function () { closeModal(true); var n = relF0(); n.q = F.q; fin(n); } }), pie]); cu();
  }

  /* ---------- la lista ---------- */
  var REL_ORD = [['toca', 'A quién le toca'], ['nom', 'Por nombre'], ['ult', 'Hace más que no hablan'], ['nue', 'Los últimos que sumé']];
  function relOrden(L, o) {
    var hoy = todayStr(), K = {}; L.forEach(function (c) { var e = relEstado(c), m = o === 'toca' ? relMotivo(c, hoy) : null; K[c.id] = [e, m && m.k !== 'ya' ? m.v : -1, norm(c.n)]; });
    return L.sort(function (a, b) { var x = K[a.id], y = K[b.id], z = x[2] < y[2] ? -1 : 1; if (o === 'nom') return z; if (o === 'nue') return (a.f || '') === (b.f || '') ? (a.id < b.id ? 1 : -1) : (a.f || '') < (b.f || '') ? 1 : -1; if (o === 'ult') return (x[0].u || '0') === (y[0].u || '0') ? z : (x[0].u || '0') < (y[0].u || '0') ? -1 : 1; return y[1] - x[1] || ((x[0].pr || '9') === (y[0].pr || '9') ? z : (x[0].pr || '9') < (y[0].pr || '9') ? -1 : 1); });
  }
  function relFila(c, S) {
    var hoy = todayStr(), e = relEstado(c), m = relMotivo(c, hoy), sel = S && S.sel, t = sel && S.sel[c.id], toca = m && m.k !== 'ya', tx = relTexto(toca ? m.k : 't', c);
    function abre() { if (sel) { if (S.sel[c.id]) delete S.sel[c.id]; else S.sel[c.id] = 1; S.cambia(); fila.classList.toggle('on', !!S.sel[c.id]); ch.checked = !!S.sel[c.id]; } else relFicha(c.id); }
    var ch = sel ? el('input', { type: 'checkbox', checked: t ? true : null, tabindex: '-1', 'aria-hidden': 'true' }) : null, sub = [c.pf, relDe(REL_G, c.g), c.z].concat((c.e || []).map(function (x) { return '#' + x; })).filter(Boolean).join(' · ');
    var fila = el('div', { class: 'rel-l' + (t ? ' on' : '') }, el('button', { type: 'button', class: 'rel-lb', 'aria-pressed': sel ? String(!!t) : null, onclick: abre }, ch, relAv(c), el('span', { class: 'rel-lx' }, el('span', { class: 'rel-nm' }, el('b', { text: c.n || 'Sin nombre' }), relTag(c)), el('span', { class: 'sm', text: sub || c.t || c.m || 'Sin teléfono' })),
      el('span', { class: 'rel-lu' }, el('span', { class: toca ? 'hoy' : '', text: toca ? ({ cu: 'Cumple años', an: 'Aniversario', fx: 'Fecha especial', dp: 'Es su día', vc: 'Vence su alquiler' }[m.k] || 'Toca hablarle') : e.pr && e.pr > hoy && !c.x ? 'Toca ' + relElDia(e.pr) : '' }), el('span', { class: 'sm', text: e.u ? (e.uq === 'c' ? 'Campaña ' : '') + relHaceTx(e.u) : 'Sin hablar' }))),
      sel || c.x || !aseLive() ? null : el('span', { class: 'rel-la' }, relBtnWa(c, tx, 'btn icon', relTocaWa(c)), relBtnTel(c, 'btn icon', relTocaTel(c))));
    return fila;
  }
  function relListaVista() {
    var F = REL.F = REL.F || relF0(), n = relNums(), S = { sel: REL.sel, cambia: function () { barra(); } }, caja = el('div', { class: 'rel-ls' }), arr = el('div', { class: 'rel-fx' }), pie = el('div', { class: 'rel-pie', hidden: true }), lis = [];
    function set(k, v) { F[k] = v; REL.ver = 60; lista(); }
    var bus = searchBox(F.q, 'Buscar por nombre, zona, profesión o etiqueta', function (v) { set('q', v); }), chip = el('div', { class: 'onb-chips rel-cc', role: 'group', 'aria-label': 'Qué tan cerca está' }), fb = el('button', { type: 'button', class: 'btn', onclick: function () { relFiltros(F, function (W) { REL.F = F = W; REL.ver = 60; if (caja.isConnected) lista(); else relPinta(); }); } }, icon('filter', 16), el('span', { text: 'Filtros' })), ord = el('select', { class: 'btn', 'aria-label': 'Ordenar', 'data-nosearch': '1' }, REL_ORD.map(function (o) { return el('option', { value: o[0], text: o[1] }); }));
    ord.value = lsGet('juntos-rel-ord') || 'toca'; ord.addEventListener('change', function () { lsSet('juntos-rel-ord', ord.value); lista(); });
    function barra() {
      if (!REL.sel) { pie.hidden = true; return; } var ids = Object.keys(REL.sel).filter(function (id) { return REL.C[id]; }), k = ids.length, L = ids.map(function (id) { return REL.C[id]; }); pie.hidden = false;
      pie.replaceChildren(el('b', { text: k ? k + (k === 1 ? ' elegido' : ' elegidos') : 'Tocá a quiénes' }), el('button', { type: 'button', class: 'linkish', text: k === lis.length && k ? 'Ninguno' : 'Todos (' + lis.length + ')', onclick: function () { if (k === lis.length) REL.sel = {}; else lis.forEach(function (c) { REL.sel[c.id] = 1; }); S.sel = REL.sel; lista(); } }), el('span', { style: 'flex:1' }),
        el('button', { type: 'button', class: 'btn primary', disabled: !k, onclick: function () { relNueva('', L.map(function (c) { return c.id; })); } }, icon('mega', 16), 'Campaña'),
        el('button', { type: 'button', class: 'btn', disabled: !k, text: 'Cambiar', onclick: function () { relCambia(L); } }),
        el('button', { type: 'button', class: 'btn ghost', text: 'Salir', onclick: function () { REL.sel = null; relPinta(); } }));
    }
    function lista() {
      var X = relFtx(F), W = Object.assign({}, F, { c: [] }), C = { ce: 0, co: 0, le: 0, sc: 0 }; relFiltra(W).forEach(function (c) { C[c.c || 'sc']++; }); lis = relOrden(relFiltra(F), ord.value);
      chip.replaceChildren.apply(chip, [['', 'Todos', C.ce + C.co + C.le + C.sc]].concat(['ce', 'co', 'le'].map(function (k) { return [k, REL_C[k][1], C[k]]; }), n.sc ? [['sc', 'Sin clasificar', C.sc]] : []).map(function (o) { var on = o[0] ? F.c.length === 1 && F.c[0] === o[0] : !F.c.length; return el('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: function () { set('c', o[0] && !on ? [o[0]] : []); } }, o[1], el('span', { class: 'n', text: String(o[2]) })); }));
      var ex = X.filter(function (x) { return x[0] !== 'c' || F.c.length > 1; }); fb.lastChild.textContent = ex.length ? 'Filtros · ' + ex.length : 'Filtros'; fb.classList.toggle('on', !!ex.length);
      arr.hidden = !ex.length && !(REL.M.fil || []).length; arr.replaceChildren.apply(arr, ex.map(function (x) { return el('button', { type: 'button', class: 'chip rel-q', 'aria-label': 'Sacar el filtro ' + x[2], onclick: function () { relSaca(F, x); lista(); } }, x[2], icon('x', 13)); }).concat(ex.length ? [relFilYa() >= 0 ? el('button', { type: 'button', class: 'linkish', text: 'Borrar este filtro', onclick: relFilBorra }) : el('button', { type: 'button', class: 'linkish', text: 'Guardar este filtro', onclick: relFilGuarda })] : (REL.M.fil || []).map(function (f, i) { return el('button', { type: 'button', class: 'chip rel-g', onclick: function () { REL.F = F = Object.assign(relF0(), f.f); lista(); } }, icon('star', 13), f.n); })));
      caja.replaceChildren.apply(caja, lis.length ? lis.slice(0, REL.ver).map(function (c) { return relFila(c, REL.sel ? S : null); }).concat(lis.length > REL.ver ? [el('button', { type: 'button', class: 'dia-ver', text: 'Ver ' + Math.min(60, lis.length - REL.ver) + ' más de ' + (lis.length - REL.ver), onclick: function () { REL.ver += 60; lista(); } })] : []) : [el('div', { class: 'empty-st' }, el('b', { text: 'No hay nadie con ese filtro' }), el('button', { type: 'button', class: 'btn', text: 'Ver todos', onclick: function () { REL.F = F = relF0(); bus.value = ''; lista(); } }))]);
      var fil = relFn(F) || F.q; acc.hidden = !!REL.sel || !lis.length; cam.parentNode.hidden = !fil; cam.textContent = 'Campaña con ' + (lis.length === 1 ? 'esta persona' : 'estos ' + lis.length); barra();
    }
    function relFilK(f) { return JSON.stringify(REL_FL.map(function (k) { return (f[k] || []).slice().sort(); }).concat([f.u || '', f.cu || '', f.x || ''])); }
    function relFilYa() { var k = relFilK(F), L = REL.M.fil || [], i; for (i = 0; i < L.length; i++) if (relFilK(L[i].f || {}) === k) return i; return -1; }
    function relFilBorra() { var i = relFilYa(), A = (REL.M.fil || []).slice(); if (i < 0 || !relPuede()) return; relMeta({ fil: A.filter(function (x, j) { return j !== i; }) }); REL.F = relF0(); relPinta(); undoToast('Filtro borrado.', function () { relMeta({ fil: A }); relPinta(); }); }
    function relFilGuarda() { var i = el('input', { type: 'text', maxlength: 30, placeholder: 'Ej.: vecinos de Olivos', value: relFtx(F).map(function (x) { return x[2]; }).join(', ').slice(0, 30) }); showModal('Guardar este filtro', el('div', { class: 'field' }, fld('Nombre', i), el('p', { class: 'sm', text: 'Queda arriba de la lista para usarlo con un toque.' })), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { if (!i.value.trim()) { i.focus(); return; } if (!relPuede()) return; var f = JSON.parse(JSON.stringify(F)); f.q = ''; relMeta({ fil: (REL.M.fil || []).concat([{ n: i.value.trim(), f: f }]).slice(-8) }); closeModal(true); toast('Filtro guardado.'); relPinta(); } })]); setTimeout(function () { i.focus(); i.select(); }, 40); }
    var cam = el('span'), acc = el('div', { class: 'rel-ac' }, el('button', { type: 'button', class: 'btn sm-btn', onclick: function () { relNueva('', lis.map(function (c) { return c.id; })); } }, icon('mega', 15), cam), el('button', { type: 'button', class: 'btn sm-btn ghost', text: 'Elegir varios', onclick: function () { REL.sel = {}; relPinta(); } }), ord);
    lista(); return el('div', { class: 'rel-li' }, el('div', { class: 'rel-bu' }, bus, fb), el('div', { class: 'rel-cr' }, chip, arr), acc, caja, pie);
  }

  /* ---------- Hoy ---------- */
  function relHoyFila(m, i, L) {
    var c = m.c, tx = relTexto(m.k, c); return el('div', { class: 'rel-t' }, el('button', { type: 'button', class: 'rel-tb', onclick: function () { relRepasa([m]); } }, relAv(c), el('span', { class: 'rel-lx' }, el('span', { class: 'rel-nm' }, el('b', { text: c.n }), relTag(c)), el('span', { class: 'sm' + (relFiesta(m.k) ? ' fiesta' : ''), text: m.t }))),
      el('span', { class: 'rel-la' }, relBtnWa(c, tx, 'btn icon', relTocaWa(c)), relBtnTel(c, 'btn icon', relTocaTel(c)), el('button', { type: 'button', class: 'btn icon ok', title: 'Ya hablamos', 'aria-label': 'Ya hablé con ' + c.n, onclick: function () { if (relPuede()) relQue(c.id); } }, icon('check', 18))));
  }
  function relMeta100(n) { return n < 50 ? 50 : n < 100 ? 100 : 0; }
  function relNumeros() {
    var n = relNums(), g = relMeta100(n.n), p = n.n - n.nun, w = function (v) { return 'width:' + (n.n ? Math.max(v ? 2 : 0, v * 100 / n.n) : 0) + '%'; }, ir = function (f) { return function () { REL.F = Object.assign(relF0(), f); relIr('lista')(); }; };
    return el('section', { class: 'g-card rel-nu' }, el('div', { class: 'dia-h' }, el('h3', { class: 'dia-h3', text: 'Tu base' }), el('b', { class: 'rel-tot', text: n.n + (n.n === 1 ? ' contacto' : ' contactos') })),
      g ? el('div', { class: 'rel-me' }, el('div', { class: 'dia-bar', role: 'img', 'aria-label': n.n + ' de ' + g }, el('i', { style: 'width:' + Math.min(100, n.n * 100 / g) + '%' })), el('span', { class: 'sm', text: 'Te faltan ' + (g - n.n) + ' para llegar a ' + g + '.' })) : null,
      el('div', { class: 'rel-br' }, ['ce', 'co', 'le', 'sc'].map(function (k) { return k === 'sc' && !n.sc ? null : el('button', { type: 'button', onclick: ir({ c: [k] }) }, el('span', { text: k === 'sc' ? 'Sin clasificar' : REL_C[k][1] }), el('span', { class: 'rel-bb' }, el('i', { class: k, style: w(n[k]) })), el('b', { text: String(n[k]) })); })),
      n.sc && aseLive() ? el('button', { type: 'button', class: 'btn sm-btn', text: n.sc === 1 ? 'Clasificar el que falta' : 'Clasificar los ' + n.sc + ' que faltan', onclick: function () { relClasifica(); } }) : null,
      !n.sc && aseLive() && relFaltan().length ? el('div', { class: 'rel-fl' }, el('span', { class: 'sm', text: relFaltan().length === 1 ? 'De 1 no anotaste a qué se dedica ni si tiene hijos.' : 'De ' + relFaltan().length + ' no anotaste a qué se dedican ni si tienen hijos.' }), el('button', { type: 'button', class: 'btn sm-btn', text: 'Completar de a uno', onclick: function () { relConoce(); } })) : null,
      n.n ? el('div', { class: 'rel-k3' }, [[Math.round(n.dia * 100 / n.n) + '%', 'al día', 'Hablaste con ellos en el tiempo que te pusiste'], [String(n.h30), n.h30 === 1 ? 'charla en 30 días' : 'charlas en 30 días', ''], [String(n.rf), n.rf === 1 ? 'recomendado' : 'recomendados', 'Personas que te pasó alguien de tu base']].map(function (x) { return el('div', { title: x[2] || null }, el('b', { text: x[0] }), el('span', { class: 'sm', text: x[1] })); })) : null);
  }
  function relFechas() {
    var L = relAgenda(1, 45).filter(function (x) { return x.L || x.d <= (x.q === 'p' ? 14 : 30); }); if (!L.length) return null;
    return el('section', { class: 'g-card dia-s' }, el('h3', { class: 'dia-h3', text: 'Lo que viene' }), L.slice(0, 8).map(function (x) {
      var n = x.L ? x.L.length : 0; return el('div', { class: 'dia-d' }, el('b', { text: x.d === 1 ? 'Mañana' : diaCorto(x.f) }), el('div', {}, el('button', { type: 'button', class: 'dia-e', onclick: function () { if (n > 1) { REL.F = Object.assign(relF0(), x.F); relIr('lista')(); } else relFicha((x.c || x.L[0]).id); } }, icon(x.ic, 15), x.L ? el('span', {}, x.t + ' ', el('span', { class: 'sm', text: x.q === 'dp' ? (n === 1 ? x.L[0].n : relPrimeros(x.L, 3)) : n + ' ' + x.s[n === 1 ? 0 : 1] })) : el('span', {}, x.c.n + ' ', el('span', { class: 'sm', text: x.t }))))); }));
  }
  function relVacia() {
    var sug = relSug(), pk = relPicker(), vivo = aseLive();
    return el('div', { class: 'rel-vac' }, el('section', { class: 'g-card' }, el('span', { class: 'dia-i' }, icon('agenda', 22)), el('h3', { text: 'Armá tu base de relaciones' }),
      el('p', { text: 'Son las personas que conocés, o que te conocen, y que te pueden ayudar a generar negocios. La plataforma te dice con quién hablar cada día, te recuerda los cumpleaños y te arma los mensajes.' }),
      el('ol', {}, el('li', {}, el('b', { text: 'Empezá por 10. ' }), 'Los que te recomendarían hoy: familia, amigos, clientes.'), el('li', {}, el('b', { text: 'Llegá a 50 ' }), 'con ex compañeros, vecinos y conocidos. Después, a 100.'), el('li', {}, el('b', { text: 'Hablá con 5 por día. ' }), 'De ahí salen los recomendados.')),
      vivo ? el('div', { class: 'row-wrap' }, pk ? el('button', { type: 'button', class: 'btn primary', onclick: relDelTel }, icon('phone', 16), 'Elegir de mi teléfono') : null, el('button', { type: 'button', class: 'btn' + (pk ? '' : ' primary'), onclick: function () { relForm(null); } }, icon('plus', 16), 'Sumar uno'), el('button', { type: 'button', class: 'btn', text: 'Otras formas', onclick: relSumar })) : null,
      el('p', { class: 'sm rel-pr' }, icon('shield', 15), relPrivTx())), sug.length && vivo ? relSugCaja(sug) : null);
  }
  function relPrivTx() { return 'Es tuya: los nombres y los teléfonos los ves solo vos. La oficina ve cuántos contactos tenés, no quiénes son.'; }
  function relEj(tx) { return relLlena(tx, relTodos().filter(function (c) { return c.c === 'ce' && !c.x && relPri(c); })[0] || relTodos().filter(function (c) { return !c.x && relPri(c); })[0] || { n: 'Marta Gómez', c: 'co' }); }
  function relHoyVista() {
    var n = relNums(), H = relHoy(), L = H.L, y = H.Y.length, sug = relSug(), K = relKAbiertas(), of = relOfPend();
    if (!n.n) return relVacia();
    var cab = el('div', { class: 'rel-hc' }, el('div', { class: 'rel-pr2', role: 'img', 'aria-label': y + ' de ' + Math.max(H.N, y) + ' hechos' }, Array.apply(null, Array(Math.min(12, Math.max(H.N, y)))).map(function (_, i) { return el('i', { class: i < y ? 'on' : '' }); })), el('span', { class: 'sm', text: y ? 'Llevás ' + y + ' de ' + H.N + ' por hoy' : H.N + ' por día: de ahí salen los recomendados' }));
    var lista = L.length ? el('div', { class: 'g-card dia-box' }, L.map(relHoyFila)) : el('div', { class: 'g-card dia-box dia-vac' }, icon('check', 18), el('span', { class: 'sm', text: y ? '¡Listo por hoy! Contactaste a ' + (y === 1 ? '1 persona' : y + ' personas') + ' de tu base.' : 'Estás al día: hoy no te toca nadie.' }));
    var mas = H.resto && L.length <= H.A + 1 ? el('button', { type: 'button', class: 'btn sm-btn ghost', text: 'Quiero hablar con más', onclick: function () { relMas(5); relPinta(); } }) : null;
    var hechos = y ? el('details', { class: 'rel-ya' }, el('summary', { text: y === 1 ? 'El que ya hiciste hoy' : 'Los ' + y + ' que ya hiciste hoy' }), el('div', { class: 'rel-yl' }, H.Y.map(function (m) { return el('button', { type: 'button', class: 'chip', onclick: function () { relFicha(m.c.id); } }, icon('check', 14), m.c.n); }))) : null;
    return el('div', { class: 'dia' }, el('div', { class: 'dia-1' }, relDiasArriba(),
      el('section', { class: 'dia-sec' }, el('div', { class: 'dia-h' }, el('h3', { class: 'dia-h3', text: 'Hoy te toca hablar con' }), L.length > 1 ? el('button', { type: 'button', class: 'btn primary sm-btn', text: 'Empezar', onclick: function () { relRepasa(L); } }) : null), cab, lista, mas, hechos), relDiasAbajo(),
      of.map(function (o) { return el('div', { class: 'tk-act rel-of' }, el('span', { class: 'dia-i' }, icon('mega', 18)), el('div', {}, el('b', { text: 'La oficina propone: ' + o.n }), el('span', { class: 'sm', text: relCorta(relEj(o.tx), 110) })), el('button', { type: 'button', class: 'btn', text: 'Mandarla', onclick: function () { relNueva('of:' + o.id); } })); }),
      K.length ? el('section', { class: 'dia-sec' }, el('h3', { class: 'dia-h3', text: 'Campañas en curso' }), el('div', { class: 'g-card dia-box' }, K.slice(0, 3).map(relKFila))) : null, sug.length && aseLive() ? relSugCaja(sug) : null),
      el('div', { class: 'dia-2' }, relNumeros(), relFechas(), el('p', { class: 'sm rel-pr' }, icon('shield', 15), relPrivTx())));
  }

  /* ---------- la pestaña ---------- */
  function relPrivada(a) {
    var b = relBaseDe(a.id), n = +b.n || 0, w = 0, lun = dayStr(startOfWeek(new Date())); Object.keys(b.h || {}).forEach(function (f) { if (f >= lun) w += b.h[f]; });
    return el('div', { class: 'rel-vac' }, el('section', { class: 'g-card' }, el('span', { class: 'dia-i' }, icon('shield', 22)), el('h3', { text: 'La base de ' + (a.apodo || pri(aseFull(a)) || 'cada asesor') + ' es privada' }), el('p', { text: 'Los nombres y los teléfonos no los ve nadie más. Desde la oficina se ven los números. Para ver cómo es la sección, entrá con el usuario de prueba.' }),
      n ? el('div', { class: 'rel-k3' }, [[String(n), 'contactos'], [Math.round((+b.dia || 0) * 100 / n) + '%', 'al día'], [String(w), 'charlas esta semana']].map(function (x) { return el('div', {}, el('b', { text: x[0] }), el('span', { class: 'sm', text: x[1] })); })) : el('p', { class: 'sm', text: 'Todavía no cargó contactos.' }), el('button', { type: 'button', class: 'btn', text: 'Ver el usuario de prueba', onclick: function () { pruVa('asesor', 1); } })));
  }
  function relPuntos(t, L) { var b = moreBtn(L); b.setAttribute('aria-label', t); b.title = t; return b; }
  function relTabDe() { var s = String((gOpen || {}).sub || ''); return /^(hoy|lista|camp|nueva|k:)/.test(s) ? s : 'hoy'; }
  function aseRelTab(a) {
    var M = window.ASE_MODE, sub = relTabDe(), p = $('#gpBody .rel-pane'), ac = document.activeElement;
    /* si llega algo mientras está escribiendo, no se le redibuja la pantalla */
    if (p && !REL.forz && p.getAttribute('data-s') === sub && ac && p.contains(ac) && (/^(TEXTAREA|SELECT)$/.test(ac.tagName) || (ac.tagName === 'INPUT' && !/checkbox|radio/.test(ac.type)))) return;
    var pane = el('div', { class: 'g-pane rel-pane', 'data-s': sub }); gBody([pane]);
    if (!M) { pane.append(relPrivada(a)); return; } if (!relAseOn()) { pane.append(el('p', { class: 'hint', text: 'La oficina todavía no habilitó esta sección.' })); return; } if (!aseLive()) { pane.append(relPrivada(a)); return; }
    relArranca(); if (!relListo()) { pane.append(el('p', { class: 'hint', text: 'Cargando tu base…' })); return; } if (REL.mal) pane.append(el('div', { class: 'banner-lite warn' }, el('span', { text: 'No se pudo leer tu base. Revisá la conexión y volvé a entrar.' })));
    var n = relNums(), t = /^(camp|nueva|k:)/.test(sub) ? 'camp' : sub, tabs = el('div', { class: 'rel-top' }, pest([['hoy', 'Hoy', relHoy().L.length || null], ['lista', 'Contactos', n.n || null], ['camp', 'Campañas', relKAbiertas().length || null]], t, function (k) { REL.sel = null; relIr(k)(); }),
      el('div', { class: 'rel-tm' }, el('button', { type: 'button', class: 'btn primary', 'aria-label': 'Sumar contactos', onclick: relSumar }, icon('plus', 16), el('span', { text: 'Sumar contactos' })), relPuntos('Ajustes de tu base', [{ label: 'Con cuántos hablar y cada cuánto', fn: relAjustes }, { label: 'Mis mensajes', fn: relMensajes }, { label: 'Clasificar de a uno', fn: function () { relClasifica(); } }, n.n ? { label: 'Completar datos de a uno', fn: function () { relConoce(); } } : null, n.n ? { label: 'Bajar mi base a Excel', fn: relBaja } : null, REL.M.cp ? { label: 'Recuperar contactos', fn: relCopias } : null])));
    pane.append(tabs, sub === 'hoy' ? relHoyVista() : sub === 'lista' ? (n.n || n.x ? relListaVista() : relVacia()) : sub === 'nueva' ? relNuevaVista() : /^k:/.test(sub) ? relKVista(sub.slice(2)) : relKamps());
  }

  /* ---------- a su gusto ---------- */
  function relAjustes() {
    if (!relPuede()) return; var cad = Object.assign({}, REL_CAD, REL.M.cad || {}), F = {}, OP = [[7, 'Todas las semanas'], [15, 'Cada 15 días'], [30, 'Una vez por mes'], [60, 'Cada 2 meses'], [90, 'Cada 3 meses'], [120, 'Cada 4 meses'], [180, 'Cada 6 meses'], [365, 'Una vez por año']], pd = el('select', { 'data-nosearch': '1' }, [3, 5, 8, 10, 15].map(function (k) { return el('option', { value: k, text: k + ' por día' }); })); pd.value = String(relPorDia());
    function s(k) { var x = el('select', { 'data-nosearch': '1' }, OP.map(function (o) { return el('option', { value: o[0], text: o[1] }); })); x.value = String(cad[k]); F[k] = x; return x; }
    showModal('Con cuántos hablar y cada cuánto', el('div', { class: 'field' }, fld('Con cuántas personas querés hablar', pd, 'El AMP pide 5 por día como mínimo.'), fld('A los cercanos', s('ce')), fld('A los conocidos', s('co')), fld('A los lejanos', s('le')), el('p', { class: 'sm', text: 'Cuando pasa ese tiempo sin que hablen, te aparece en «Hoy». A una persona en particular se lo cambiás en su ficha.' })),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { relMeta({ pd: +pd.value, cad: { ce: +F.ce.value, co: +F.co.value, le: +F.le.value } }); closeModal(true); toast('Guardado.'); relPinta(); relResumen(); } })]);
  }
  var REL_VAR = { nombre: 'Nombre', yo: 'Mi nombre', zona: 'Su zona', dato: 'Ventas en su zona', barrio: 'Precios de su barrio', propiedad: 'La propiedad', link: 'El link' };
  function relMete(ta, k) { var v = '{' + k + '}', a = ta.selectionStart == null ? ta.value.length : ta.selectionStart, b = ta.selectionEnd == null ? a : ta.selectionEnd; ta.value = ta.value.slice(0, a) + v + ta.value.slice(b); ta.focus(); ta.setSelectionRange(a + v.length, a + v.length); ta.dispatchEvent(new Event('input', { bubbles: true })); }
  function relMensajes() {
    if (!relPuede()) return; var T = {}, tx = REL.M.tx || {}, ej = relTodos().filter(function (c) { return relPri(c); })[0] || { n: 'Marta Gómez', c: 'co' };
    showModal('Mis mensajes', el('div', { class: 'field rel-ms' }, el('p', { class: 'sm', text: 'Son los que vienen escritos cuando tocás WhatsApp desde «Hoy». {nombre} se cambia solo por el de cada uno.' }), Object.keys(REL_TX).map(function (k) {
      var ta = T[k] = el('textarea', { rows: 3 }), ve = el('span', { class: 'sm' }); ta.value = tx[k] || REL_TX[k][1]; function v() { ve.textContent = 'Queda: ' + relLlena(ta.value, ej, { dia: 'Día del Médico', fecha: 'el aniversario de casados', vence: 'marzo' }); } ta.addEventListener('input', v); v();
      return el('div', { class: 'field' }, el('span', { class: 'rel-mh' }, el('b', { text: REL_TX[k][0] }), el('button', { type: 'button', class: 'linkish', text: 'Volver al original', onclick: function () { ta.value = REL_TX[k][1]; v(); } })), ta, ve); })),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { var o = {}; Object.keys(T).forEach(function (k) { var v = T[k].value.trim(); o[k] = v === REL_TX[k][1] ? '' : v; }); relMeta({ tx: o }); closeModal(true); toast('Mensajes guardados.'); relPinta(); } })]);
  }
  function relBaja() {
    var q = function (v) { v = String(v == null ? '' : v).replace(/\s*\n\s*/g, ' '); if (/^[=+\-@]/.test(v) && !/^\+?\d[\d ]*$/.test(v)) v = "'" + v; return /[";]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }, C = ['Nombre', 'Teléfono', 'Mail', 'Cercanía', 'Grupo', 'Zona', 'Cumpleaños', 'A qué se dedica', 'Hijos', 'Vivienda', 'Vence el alquiler', 'Le interesa', 'Su propiedad', 'Etiquetas', 'Notas', 'Última vez que hablaron', 'Lo recomendó'];
    var F = relOrden(relTodos().slice(), 'nom').map(function (c) { var cu = String(c.cu || ''); return [c.n, c.t, c.m, c.c ? REL_C[c.c][0] : '', relDe(REL_G, c.g), c.z, cu ? cu.slice(8, 10) + '/' + cu.slice(5, 7) + (+cu.slice(0, 4) ? '/' + cu.slice(0, 4) : '') : '', c.pf, relHijosTx(c), c.vi === 'd' ? 'Casa propia' : c.vi === 'a' ? 'Alquila' : '', c.vc ? c.vc.slice(5) + '/' + c.vc.slice(0, 4) : '', (c.q || []).map(function (k) { return relDe(REL_Q, k); }).join(', '), c.d, (c.e || []).join(', '), c.no, dmy(relEstado(c).lf), c.rf && REL.C[c.rf] ? REL.C[c.rf].n : ''].map(q).join(';'); });
    saveFile('Mi base de relaciones ' + todayStr() + '.csv', '\ufeff' + [C.join(';')].concat(F).join('\r\n'));
  }
