  /* ===================== Tokko: consultas, estadísticas y carga de propiedades ===================== */
  ICONS.inbox = '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>';
  ICONS.phone = '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>';
  ICONS.mail = '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>';
  ICONS.camera = '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>';
  ICONS.send = '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>';
  ICONS.file = '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>';
  var CONS = { docs: [], listo: false, v: 0, c: null }, CONS_MESES = 6;   /* se leen los últimos 6 meses */
  var TKD = { st: {}, stT: '', stPor: '', hist: {}, est: {}, estT: '', listo: false };
  function tkJson(t) { try { return JSON.parse(t || '{}') || {}; } catch (e) { return {}; } }
  /* de quién es la consulta: del asesor de la propiedad. Si no se sabe cuál consultó, del que figura en Tokko con ese contacto */
  function aseViva(id) { var a = id && gGet('asesores', id); return !!a && a.activo !== false; }
  function consK(x) {
    if (x.ase) return x.ase; var c = !window.ASE_MODE && x.tid ? capPorTid(x.tid) : null, a = c ? capAse(c) : '';
    return aseViva(a) ? a : x.ag ? 'tk:' + x.ag : '';
  }
  function consKN(k) { return !k ? 'Sin asesor' : /^tk:/.test(k) ? k.slice(3) : aseName(k); }
  function consOtros(L) { var S = {}; L.forEach(function (x) { var k = x.ase ? '' : consK(x); if (!x.ase && !(k && !/^tk:/.test(k))) S[k] = 1; }); return Object.keys(S).sort().map(function (k) { return [k || '_sin', k ? consKN(k) + ' (en Tokko)' : 'Sin asesor']; }); }
  function mesMenos(n) { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function tkRepinta() {
    if (view === 'cap' && ['cons', 'est', 'carga', 'dest'].indexOf(gF.capTab) >= 0) { var a = document.activeElement; if (a && a.closest && a.closest('.tk-pane') && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return; gRenderView(); }
    if (gOpen && !$('#gp').hidden && gOpen.t === 'ase' && ['con', 'cap'].indexOf(gOpen.tab) >= 0) tasAseRefreshSafe();
    if (gOpen && gOpen.t === 'car' && !$('#gp').hidden && (gGet('cargas', gOpen.id) || {}).estado === 'tokko') carFill();
  }
  function consOir(q) {
    if (!q || !q.onSnapshot) { CONS.listo = true; return; }
    q.onSnapshot(function (sn) { CONS.docs = sn.docs.map(function (d) { var x = clone(d.data() || {}); x.id = d.id; return x; }); CONS.listo = true; CONS.err = ''; CONS.v++; tkRepinta(); consAvisa(); }, function (e) { CONS.listo = true; CONS.err = (e && e.code) || 'error'; tkRepinta(); });
  }
  /* al asesor le salta un aviso cuando entra una consulta mientras tiene la plataforma abierta */
  function consAvisa() {
    try {
      if (!window.ASE_MODE) return; var R = consAll(), u = R[0], antes = CONS.ult; CONS.ult = u ? u.f : ''; try { aseSideSync(); } catch (e) {}
      if (antes == null || !u || u.f <= antes || u.f < isoDia(0.1)) return; if (gOpen && gOpen.tab === 'con' && !$('#gp').hidden) return;
      toast((u.volvio ? 'Volvió a consultar ' : 'Nueva consulta: ') + consNombre(u) + (u.d ? ', por ' + dirPub(u.d) : '') + '.', { ms: 15000, action: { label: 'Ver', fn: function () { gC.prop = ''; gOpen = { t: 'ase', id: window.ASE_MODE.asesorId, tab: 'con', sub: 'cons', draft: {} }; gFill(); try { gPageSync(); } catch (e) {} } } });
    } catch (e) { console.error(e); }
  }
  /* de a un documento: «tkdatos/sync» es interno de la sincronización, cambia seguido y pesa */
  function tkdOir(db) {
    var falta = { stats: 1, estados: 1, hist: 1 };
    function ok(k) { if (!falta[k]) return; delete falta[k]; if (!Object.keys(falta).length) { TKD.listo = true; portalSync(); } }
    ['stats', 'estados', 'hist'].forEach(function (k) {
      db.collection('tkdatos').doc(k).onSnapshot(function (d) {
        var ex = d && (typeof d.exists === 'function' ? d.exists() : d.exists), x = ex ? d.data() || {} : {};
        if (k === 'stats') { TKD.st = tkJson(x.j); TKD.stT = x.t || ''; TKD.stPor = x.por || ''; } else if (k === 'hist') TKD.hist = tkJson(x.j); else { TKD.est = tkJson(x.j); TKD.estT = x.t || ''; }
        ok(k); tkRepinta();
      }, function () { ok(k); });
    });
  }
  gStart = (function (o) { return function (db) {
    var r = o.apply(this, arguments);
    if (!db) { TKD.listo = CONS.listo = true; return r; }
    if (window.ASE_MODE) return r;
    try { consOir(db.collection('consultas').where('mes', '>=', mesMenos(CONS_MESES))); tkdOir(db); } catch (e) { TKD.listo = CONS.listo = true; }
    return r;
  }; })(gStart);
  /* los perfiles de los asesores se publican recién cuando ya están las estadísticas (si no, se escribirían dos veces) */
  portalSync = (function (o) { return function () { if (!window.ASE_MODE && gDb && !TKD.listo) return; return o.apply(this, arguments); }; })(portalSync);
  setTimeout(function () { if (!TKD.listo) { TKD.listo = true; try { portalSync(); } catch (e) {} } }, 20000);
  aseModeStart = (function (o) { return function (db) {
    var r = o.apply(this, arguments), M = window.ASE_MODE; if (!M || M.preview || !db) return r;
    try { consOir(db.collection('consultas').where('ase', '==', M.asesorId)); } catch (e) { CONS.listo = true; }
    return r;
  }; })(aseModeStart);

  /* >>> qué hizo quien consultó. armar.py copia estas dos funciones a apps-script/Consulta.gs, para que el aviso al celular diga lo mismo */
  /* separa lo que escribió la persona de lo que agrega el portal. t: su texto · std: el texto automático (c, que se comuniquen; w, por WhatsApp; i, más información)
     v: solo vio el teléfono · b: lo que busca, según Proppit · corte: el mensaje llegó cortado */
  function consLee(m) {
    var o = { t: '', std: '', v: 0, w: 0, b: '', corte: 0 }, fin = '¡Luego de contactarlo, pide que te califiquen', c, n;
    m = String(m || '').replace(/\s+/g, ' ').trim().replace(/\s*¡?\s*Luego de contactarlo,? pid[ea] que te califiquen.*$/i, '');
    for (n = fin.length; n > 5; n--) if (m.slice(-n) === fin.slice(0, n)) { m = m.slice(0, -n).trim(); break; }
    /* Proppit agrega el perfil de la persona; lo que escribió va después de «[Mensaje del cliente]» */
    if (/\[(Lead Plus|Datos verificados|Mensaje del cliente)\]|^- (Email verificado|Tel[eé]fono verificado|Tipo de operaci[oó]n)/i.test(m)) {
      c = /^(.*?)\[Mensaje del cliente\]\s*(.*?)(?:\s*\[Lead Plus\](.*))?$/i.exec(m); var pf = c ? c[1] + ' ' + (c[3] || '') : m, pr = /Presupuesto: (.*?)(?= - (?:Info|Ubicaciones)|$)/i.exec(pf), ub = /Ubicaciones: (.*)$/i.exec(pf), z = [];
      if (ub) ub[1].split(' / ').forEach(function (q) { q = q.replace(/\s*\(.*$/, '').replace(/[\s.\-]+$/, ''); if (q && z.indexOf(q) < 0) z.push(q); });
      o.b = [pr && pr[1].trim() ? 'presupuesto ' + pr[1].trim() : '', z.length ? 'zonas ' + z.slice(0, 4).join(', ') : ''].filter(Boolean).join('; '); if (!c) { o.corte = 1; m = ''; } else m = c[2];
    }
    m = m.replace(/^Pregunta:\s*/i, '').replace(/\?,\s*¿/g, '? ¿').trim();
    if (/^vio (el )?tel[eé]fono\W*$/i.test(m)) { o.v = 1; return o; } if (/^el interesado no dej[oó] (un |ning[uú]n )?mensaje\W*$/i.test(m)) return o;
    /* así avisan Argenprop y Proppit que la persona tocó el teléfono o el WhatsApp */
    if (c = /^el usuario (?:seleccionado )?ha consultado su (tel[eé]fono|whats\s?app)\W*$/i.exec(m)) { o[/^t/i.test(c[1]) ? 'v' : 'w'] = 1; return o; } if (/^el usuario ha pedido abrir una conversaci[oó]n de whats\s?app con usted\W*$/i.test(m)) { o.w = 1; return o; }
    [['c', /¡?\s*hola[\s!¡,.]*quiero que se comuniquen conmigo por est[ea] (?:.{0,60}? que vi en zonaprop\W*|\S+(?: en)?\s*$)/i], ['w', /¡?\s*hola[\s!¡,.]*vi en .{2,40}? est[ea] .{2,120}? y quiero m[aá]s informaci[oó]n por whatsapp\W*/i],
      ['c', /¡?\s*hola[\s!¡,.]*vi est[ea] .{2,40}? en .{2,40}? y quiero que me contacten\W*(?:gracias\W*)?/i], ['i', /me gustar[ií]a recibir m[aá]s informaci[oó]n (?:acerca de|sobre) (?:est[ae]|la) propiedad(?: con referencia \S+)?\W*/i], ['i', /^\W*hola[\s!¡,.]*quiero (?:saber m[aá]s|recibir m[aá]s informaci[oó]n) sobre esta propiedad\W*/i]].forEach(function (s) {
      if (!o.std && s[1].test(m)) { o.std = s[0]; m = m.replace(s[1], ' ').trim(); }
    });
    if (o.std && /^(hola|buen[oa]s?( d[ií]as?| tardes| noches)?|(muchas )?gracias|\W)*$/i.test(m)) m = '';
    if (m.replace(/\W/g, '').length > 1) o.t = m; return o;
  }
  /* cómo se cuenta. x: { m: mensaje, w: tocó WhatsApp, v: vio el teléfono } · sabe: si se pudo leer el mensaje en Tokko. Cuando no se sabe, lo dice: nunca se supone */
  function consQue(x, sabe, vieja) {
    var o = consLee(x.m), r = { k: '', l: '', s: '', t: o.t, b: o.b }; function es(k, l, s) { r.k = k; r.l = l; r.s = s || ''; return r; }
    if (o.t) return es('txt', 'Dejó una consulta');
    if (o.std) return es('std', { c: 'Pidió que se comuniquen', w: 'Pidió información por WhatsApp', i: 'Pidió más información' }[o.std], 'Es el texto automático del portal: no escribió una pregunta.');
    if (o.corte) return es('nd', 'El mensaje llegó cortado', 'El portal no mandó el resto.');
    if (o.w) x = { w: 1, v: x.v };
    if (x.w && x.v && !o.v) return es('wa', 'Vio el teléfono y tocó WhatsApp', 'No figura ninguna consulta escrita.');
    if (x.w && !o.v) return es('wa', 'Tocó el botón de WhatsApp', 'No dejó ninguna consulta escrita en el portal.');
    if (x.v || o.v) return es('tel', 'Solo vio el teléfono', 'No dejó ninguna consulta escrita.');
    /* sin el detalle, en las primeras horas todavía puede llegar; después ya no: en la bandeja de Tokko no hay nada de esa persona */
    return sabe ? es('no', 'No dejó ningún mensaje') : vieja ? es('nd', 'No figura ningún mensaje', 'El portal no mandó nada escrito.') : es('nd', 'Falta el detalle', 'Lo que escribió todavía no llegó. Se completa solo.');
  }
  /* <<< */
  /* en la pantalla: qué hizo y, si escribió, sus palabras. Los llamados de la oficina tienen lo suyo (10_mas.js) */
  var CONS_QI = { txt: 'chat', std: 'mail', wa: 'chat', tel: 'phone', no: 'mail', nd: 'alert' };
  function consQueEl(x) {
    var q = x.que; if (!q) return x.msg ? el('span', { class: 'cs-msg', text: '«' + x.msg + '»' }) : null;
    return el('span', { class: 'cs-que q-' + q.k }, el('span', { class: 'cs-ql' }, icon(CONS_QI[q.k], 14), q.l + (q.k === 'txt' && x.w ? ' y tocó WhatsApp' : '')), x.msg ? el('span', { class: 'cs-msg', text: '«' + x.msg + '»' }) : q.s ? el('span', { class: 'cs-qs', text: q.s }) : null,
      x.msgA ? el('span', { class: 'cs-qs', text: 'Antes había escrito: «' + x.msgA + '»' }) : null, q.b ? el('span', { class: 'cs-qs', text: 'Lo que busca, según el portal: ' + q.b + '.' }) : null);
  }
  /* en una línea, para la historia de la persona */
  function consQueTx(x) { return x.msg ? '«' + x.msg + '»' : x.que ? x.que.l + (x.que.s ? '. ' + x.que.s : '') : ''; }

  /* ----- consultas: una fila por persona y propiedad ----- */
  var CP_NOM = { zonaprop: 'Zonaprop', argenprop: 'Argenprop', mercadolibre: 'Mercado Libre', 'mercado libre': 'Mercado Libre', proppit: 'Proppit', 'red tokko broker': 'Red Tokko', web: 'Web' };
  var CP_COL = { 'Zonaprop': '#ff6a00', 'Mercado Libre': '#e5b800', 'Argenprop': '#1b6ec2', 'Proppit': '#7a4fd0', 'Red Tokko': '#c8232c' };
  function cpNom(p) { return CP_NOM[norm(p)] || p || 'Otro'; }
  function cpTag(p) { var n = cpNom(p); return el('span', { class: 'cp-tag' }, el('i', { style: 'background:' + (CP_COL[n] || 'var(--ink-2)') }), n); }
  function consAll() {
    if (CONS.c && CONS.c.v === CONS.v) return CONS.c.rows;
    var its = {}, exs = [], rows = [], g = {}, MI = {}, uE = {};
    CONS.docs.forEach(function (d) {
      var i = d.i || {}, ex = d.ex || {}, mi = d.s || {};
      Object.keys(mi).forEach(function (id) { var m = tkJson(mi[id]); if (m.t && (!MI[id] || m.t > MI[id].t)) MI[id] = m; });
      Object.keys(i).forEach(function (id) { var x = tkJson(i[id]); if (!x.f) return; x.id = id; x.ase = d.ase || ''; x.doc = d.id; its[id] = x; });
      Object.keys(ex).forEach(function (w) { var e = tkJson(ex[w]); if (!e.f) return; e.w = w; e.ase = d.ase || ''; e.doc = d.id; exs.push(e); });
    });
    /* con el dato exacto que trae el asistente de Tokko (propiedad y mensaje) */
    exs.forEach(function (e) {
      var it = its[e.c], k = (e.c || 'w' + e.w) + '|' + e.p, r = g[k];
      if (!r) { r = g[k] = Object.assign({ p: [], w: e.wa ? 1 : 0, v: e.v ? 1 : 0 }, it || { n: e.n, ag: e.ag, doc: e.doc }, { id: e.c || '', tid: +e.p || 0, d: e.d || (it && it.tid === +e.p && it.d) || '', f: e.f, fs: [], msg: '', exacta: true, ase: (it && it.ase) || e.ase }); r.p = e.o ? [e.o] : (r.p || []).slice(); delete r.c; rows.push(r); }
      r.fs.push(e.f); (r.evs = r.evs || []).push(e); if (e.f >= r.f) r.f = e.f;
      if (e.o && r.p.map(cpNom).indexOf(cpNom(e.o)) < 0) r.p.push(e.o);
      if (it) { it.usado = 1; if (!uE[e.c] || e.f > uE[e.c].f) uE[e.c] = r; }
    });
    Object.keys(its).forEach(function (id) {
      var x = its[id], R = x.r || []; x.p = x.p || [];
      if (!x.usado) { x.fs = [x.f].concat(R); x.f = x.fs[x.fs.length - 1]; x.volvio = R.length ? 1 : 0; rows.push(x); return; }
      /* volvió a consultar después de la última vez que se trajo el dato exacto: casi siempre es por la misma propiedad */
      var r = uE[id], N = R.filter(function (f) { return new Date(f) - new Date(r.f) > 6e5; }); if (N.length) { r.fs = r.fs.concat(N); r.f = N[N.length - 1]; r.volvio = 1; r.sinD = 1; }
    });
    rows.forEach(function (r) {
      var m = r.id && MI[r.id], E = r.evs; if (m) r.mi = m;
      /* sin el detalle, si volvió a consultar no se sabe qué hizo esta última vez: las marcas de Tokko son de todas juntas */
      /* ojo: en estas filas «m» es el mail del contacto, no un mensaje */
      if (!E) { r.que = consQue(r.volvio ? {} : { w: r.w, v: r.v }, false, r.f < isoDia(0.5)); return; }
      delete r.evs; E.sort(function (a, b) { return a.f < b.f ? 1 : a.f > b.f ? -1 : 0; }); var u = r.sinD ? null : E[0], le = u ? consLee(u.m) : {};
      r.que = u ? consQue({ m: u.m, w: u.wa, v: u.v }, true) : consQue({}, false, r.f < isoDia(0.5)); r.msg = r.que.t; r.w = u && (u.wa || le.w) ? 1 : 0; r.v = u && (u.v || le.v) ? 1 : 0;
      if (!r.msg) E.some(function (e) { return (r.msgA = consLee(e.m).t); });
    });
    rows.sort(function (a, b) { return a.f < b.f ? 1 : a.f > b.f ? -1 : 0; });
    var by = {}; rows.forEach(function (r) { if (r.tid) (by[r.tid] = by[r.tid] || []).push(r); });
    CONS.c = { v: CONS.v, rows: rows, by: by }; return rows;
  }
  function consDeAse(aid) { return consAll().filter(function (x) { return !aid || x.ase === aid || (!x.ase && consK(x) === aid); }); }
  function consDeProp(tid) { consAll(); return CONS.c.by[tid] || []; }
  function isoDia(n) { var d = new Date(Date.now() - n * 864e5); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); }
  /* cuántas consultas hubo entre dos momentos (hace "a" días y hace "b" días) */
  function consCuenta(rows, a, b) { var d = isoDia(a), h = b ? isoDia(b) : '9'; return rows.reduce(function (s, r) { return s + r.fs.filter(function (f) { return f >= d && f < h; }).length; }, 0); }
  function capPorTid(tid) { return gGet('captaciones', 'tk' + tid) || ((window.ASE_MODE && window.ASE_MODE.portal && window.ASE_MODE.portal.cap) || []).filter(function (c) { return +c.tid === +tid; })[0] || null; }
  /* la dirección como se lee: sin espacios de más, sin «N°», sin el 0 ni el «S/N» que deja Tokko y sin palabras todas en mayúscula */
  function dirPala(w, M) { return /^(DE|DEL|LA|LAS|LOS|EL|AL)$/.test(w) || M && w === 'Y' ? w.toLowerCase() : M && /^[A-ZÁÉÍÓÚÜÑ]{2,3}\.?$/.test(w) && !/^(PB|PH|UF|CP|KM|MZ|[IVXLCDM]+)$/.test(w) ? w.charAt(0) + w.slice(1).toLowerCase() : w; }
  function dirLimpia(d) {
    d = String(d || ''); var M = /[A-ZÁÉÍÓÚÜÑ]{4,}/.test(d) || !/[a-záéíóúüñ]/.test(d); d = d.split(' ').map(function (w) { return dirPala(w, M); }).join(' ').replace(/\s+/g, ' ').replace(/\s*([,;])\s*/g, '$1 ').replace(/\s+n(?:ro)?[°º.]\s*(?=al\s+\d|\d)/i, ' ').replace(/(?:\s+(?:s\/n|0+))+(?=\s*(?:$|,|·|\sPiso\s))/gi, '')
      .replace(/[A-ZÁÉÍÓÚÜÑ]{4,}/g, function (w) { return /^[IVXLCDM]+$/.test(w) ? w : w.charAt(0) + w.slice(1).toLowerCase(); }).replace(/[\s,;]+$/, '').trim();
    return d.charAt(0).toUpperCase() + d.slice(1);
  }
  /* para mandarle a alguien de afuera: «Av. Callao al 1000», nunca la altura exacta */
  function dirPub(d) {
    d = dirLimpia(d).split(/\s+Piso\s|\s·\s/i)[0].trim(); var c = d.split(', ')[0], al = /^(.*?)\s+al\s+(\d{1,5})\b/i.exec(c), tal = d.split(', ').slice(0, 2).join(', ');
    function cien(n) { return n >= 100 ? Math.floor(n / 100) * 100 : 0; }
    if (al) return al[1] + ' al ' + (cien(+al[2]) || al[2]); if (/\b(ruta|km|lote|barrio|[aá]rea|uf|manzana|mz|parcela|country|chacra)\b/i.test(c) || /^calle\s+\d+$/i.test(c)) return tal;
    var an = /^(.*\bde\s+1[89]\d\d)(?:\s+(\d{2,5}))?\b/i.exec(c); if (an) return an[1] + (cien(+an[2] || 0) ? ' al ' + cien(+an[2]) : '');   /* «11 de Septiembre de 1888»: el año es parte del nombre */
    var m = /^(.*?[a-záéíóúüñ.)]\s+)(\d{2,5})\b/i.exec(c); return !m ? tal : cien(+m[2]) ? m[1].trim() + ' al ' + cien(+m[2]) : m[1].trim();
  }
  function dirCorta(d) { return dirLimpia(d).replace(/\s+Piso\s+/i, ' · Piso ').replace(/\s+Departamento\s+/i, ' ').trim(); }
  function consNombre(x) { var n = String(x.n || '').trim().replace(/@\S+$/, ''); return !n || /^contact$/i.test(n) ? 'Sin nombre' : n; }
  function consMsg(x) {
    var n = pri(x.n), M = window.ASE_MODE, yo = M ? aseName(M.asesorId) : meName();
    return 'Hola' + (n ? ' ' + n : '') + ', soy ' + (yo || '') + ', de Coldwell Banker Juntos. Te escribo por tu consulta' + (x.d ? ' de ' + dirPub(x.d) : '') + '.';
  }
  function consFecha(f) { var h = todayStr(), d = String(f).slice(0, 10); return (d === h ? 'Hoy' : d === addDaysStr(h, -1) ? 'Ayer' : dmy(d).slice(0, 5)) + ' ' + String(f).slice(11, 16); }
  function consPuede(x) { return !!(x.id && x.doc && (window.ASE_MODE ? aseLive() : canGestion())); }
  function consGuarda(x, m) {
    m = Object.assign({}, x.mi || {}, m, { t: new Date().toISOString(), por: meNameSafe() }); var d = CONS.docs.filter(function (q) { return q.id === x.doc; })[0], f = {}; f[x.id] = JSON.stringify(m); if (d) d.s = Object.assign({}, d.s || {}, f);
    CONS.v++; var db = tfDb(); if (db) try { Promise.resolve(db.collection('consultas').doc(x.doc).set({ s: f }, { merge: true })).catch(function (e) { toast('No se pudo guardar la nota (' + ((e && (e.code || e.message)) || 'error') + ').', { kind: 'error' }); }); } catch (e) {}
  }
  async function consNota(x) {
    var ta = el('textarea', { rows: 4, placeholder: 'Ej.: quiere visitar el sábado, tiene que vender primero' }); ta.value = (x.mi || {}).n || '';
    var v = await showModal('Nota sobre ' + consNombre(x), el('div', { class: 'field' }, el('p', { class: 'sm', text: 'La ven el asesor y la oficina.' }), ta), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { closeModal({ n: ta.value.trim().slice(0, 600) }); } })]);
    if (v) { consGuarda(x, { n: v.n }); tkRepinta(); }
  }
  /* las que entraron desde la última vez que el asesor miró la lista en este equipo */
  var CONS_VISTO = 'juntos-cons-visto';
  function consVisto() { return lsGet(CONS_VISTO) || isoDia(1); }
  function consNuevasN(aid) { var v = consVisto(); return consDeAse(aid).filter(function (x) { return x.f > v; }).length; }
  function consMira() {
    if (!window.ASE_MODE || window.ASE_MODE.preview || !CONS.listo) return; if (!gC.vT || Date.now() - gC.vT > 6e5) gC.v0 = consVisto();
    gC.vT = Date.now(); lsSet(CONS_VISTO, isoDia(0)); setTimeout(function () { try { aseSideSync(); } catch (e) {} }, 0);
  }
  /* los clientes son de cada asesor: la oficina ve todo, pero no les escribe ni los llama. Si la consulta no es de nadie, sí: alguien la tiene que contestar */
  function consDeOtro(x) { if (window.ASE_MODE) return false; var a = gGet('asesores', consK(x)); return !!a && a.activo !== false; }
  /* en «Ver como lo ve» se ven los botones del asesor, pero tampoco le escriben al cliente */
  function vistaPrevia() { var M = window.ASE_MODE; return !!M && !aseLive(); }
  var CLI_LK = 'a[href*="wa.me/"], a[href^="tel:"], a[href^="mailto:"]';
  document.addEventListener('click', function (e) { var a = vistaPrevia() && e.target.closest && e.target.closest(CLI_LK); if (!a) return; e.preventDefault(); e.stopImmediatePropagation(); toast('Es una vista previa: al cliente le escribe su asesor.'); }, true);
  document.addEventListener('click', function (e) { if (vistaPrevia() && !e.defaultPrevented && e.target.closest && e.target.closest(CLI_LK)) { e.preventDefault(); toast('Es una vista previa: al cliente le escribe su asesor.'); } });
  function consFila(x, conAse) {
    var aj = consDeOtro(x), wa = !aj && x.t ? waLink(x.t, consMsg(x)) : null, tel = aj ? '' : String(x.t || '').replace(/[^\d+]/g, ''), cp = x.tid ? capPorTid(x.tid) : null;
    var prop = x.tid ? el('a', { class: 'cs-prop', href: (cp && cp.url) || 'https://www.tokkobroker.com/property/' + x.tid + '/', target: '_blank', rel: 'noopener', title: x.exacta ? 'Propiedad que consultó' : 'Deducida por zona, operación, tipo y asesor' }, dirCorta(x.d || (cp && (cp.dir || cp.titulo)) || 'Propiedad ' + x.tid))
      : el('span', { class: 'cs-prop dud', text: x.lla && x.d ? x.d : x.c && x.c.length ? 'Puede ser: ' + x.c.slice(0, 3).map(function (t) { var c = capPorTid(t); return c ? dirCorta(c.dir || c.titulo) : 'N.º ' + t; }).join(' o ') : [x.op, x.ty, x.z].filter(Boolean).join(' · ') || 'Propiedad sin identificar' });
    var nv = window.ASE_MODE && gC.v0 && x.f > gC.v0;
    return el('div', { class: 'cs-row' + (nv ? ' nv' : '') },
      el('span', { class: 'cs-f', title: x.f.replace('T', ' ') }, consFecha(x.f)),
      el('div', { class: 'cs-main' }, el('b', {}, consNombre(x), nv ? el('span', { class: 'cs-nv', text: 'Nueva' }) : null), prop,
        consQueEl(x), (x.mi || {}).n ? el('span', { class: 'cs-nota' }, el('b', { text: 'Nota: ' }), x.mi.n) : null,
        el('span', { class: 'cs-tags' }, (x.p.length ? x.p : ['']).slice(0, 3).map(function (p) { return p ? cpTag(p) : null; }), x.fs.length > 1 ? el('span', { class: 'sm', text: (x.volvio ? 'volvió a consultar · ' : '') + x.fs.length + ' veces' }) : null, conAse ? el('span', { class: 'sm cs-ase', text: consKN(consK(x)) }) : null)),
      el('div', { class: 'cs-acts' },
        wa ? el('a', { class: 'btn icon sm-btn', href: wa, target: '_blank', rel: 'noopener', title: 'WhatsApp', 'aria-label': 'WhatsApp a ' + consNombre(x) }, icon('chat', 17)) : null,
        tel ? el('a', { class: 'btn icon sm-btn', href: 'tel:' + tel, title: 'Llamar ' + x.t, 'aria-label': 'Llamar a ' + consNombre(x) }, icon('phone', 16)) : null,
        x.m && !aj ? el('a', { class: 'btn icon sm-btn', href: 'mailto:' + x.m + '?subject=' + encodeURIComponent('Tu consulta' + (x.d ? ' de ' + dirPub(x.d) : '')) + '&body=' + encodeURIComponent(consMsg(x)), title: x.m, 'aria-label': 'Mail a ' + consNombre(x) }, icon('mail', 16)) : null,
        consPuede(x) ? el('button', { type: 'button', class: 'btn icon sm-btn', title: (x.mi || {}).n ? 'Cambiar la nota' : 'Agregar una nota', 'aria-label': 'Nota sobre ' + consNombre(x), onclick: function () { consNota(x); } }, icon('edit', 16)) : null,
        x.id && !window.ASE_MODE ? el('a', { class: 'btn ghost sm-btn cs-tk', href: 'https://www.tokkobroker.com/contact/' + x.id + '/', target: '_blank', rel: 'noopener', title: 'Abrir el contacto en Tokko' }, 'Tokko', icon('ext', 13)) : null));
  }
  var gC = { dias: 30, ase: '', por: '', q: '', prop: '', n: 30 };
  function barrasSem(rows, n) {
    var hoy = todayStr(), l0 = guaLunes(hoy), S = []; for (var i = n - 1; i >= 0; i--) S.push({ d: addDaysStr(l0, -7 * i), v: 0 });
    rows.forEach(function (r) { r.fs.forEach(function (f) { var l = guaLunes(f.slice(0, 10)); for (var k = 0; k < S.length; k++) if (S[k].d === l) { S[k].v++; break; } }); });
    var mx = Math.max.apply(null, S.map(function (s) { return s.v; }).concat([1]));
    return el('div', { class: 'bchart small' }, S.map(function (s, k) { return el('div', { class: 'bc' + (k === S.length - 1 ? ' now' : ''), role: 'img', title: 'Semana del ' + dmy(s.d).slice(0, 5), 'aria-label': 'Semana del ' + dmy(s.d) + ': ' + s.v }, el('span', { class: 'bc-v', text: s.v ? String(s.v) : '' }), el('span', { class: 'bc-bars' }, el('i', { class: 'bb', style: 'height:' + Math.round(s.v * 100 / mx) + '%' })), el('span', { class: 'bc-m', text: dmy(s.d).slice(0, 5) })); }));
  }
  function consVista(aid, repinta) {
    var ofi = !aid, all = consDeAse(aid), D = gC.dias, desde = isoDia(D), box = el('div', { class: 'tk-pane' });
    if (!CONS.listo) return el('div', { class: 'tk-pane' }, el('p', { class: 'hint', text: 'Cargando las consultas…' }));
    if (!all.length && CONS.err) return el('div', { class: 'tk-pane' }, el('div', { class: 'empty' }, el('h2', { text: 'No se pudieron leer las consultas' }), el('p', { text: 'Recargá la página en unos minutos. En Tokko están todas.' })));
    if (aid) consMira();
    if (!all.length) return el('div', { class: 'tk-pane' }, el('div', { class: 'empty' }, el('h2', { text: ofi ? 'Todavía no hay consultas' : 'Todavía no tenés consultas' }), el('p', { text: 'Las consultas que entran a Tokko desde Zonaprop, Mercado Libre, Argenprop y los demás portales aparecen acá solas, en un minuto o dos.' })));
    var per = all.filter(function (x) { return x.f >= desde; }), n = consCuenta(all, D), ant = consCuenta(all, D * 2, D);
    function delDia(d) { return all.reduce(function (q, r) { return q + r.fs.filter(function (f) { return f.slice(0, 10) === d; }).length; }, 0); }
    var hayAnt = all.length && all[all.length - 1].f < isoDia(D * 2 - 3), dif = hayAnt && ant ? n / ant - 1 : null;
    var act = (aid ? (window.ASE_MODE && window.ASE_MODE.portal ? (window.ASE_MODE.portal.cap || []) : capDe(aid)) : capUnicas(capAct())).filter(function (p) { return p.estado !== 'baja'; }), conC = {};
    per.forEach(function (x) { if (x.tid) conC[x.tid] = 1; });
    var sinC = act.filter(function (p) { return !conC[p.tid] && (capAge(p) || 0) >= Math.min(D, 30); });
    var por = {}; per.forEach(function (x) { (x.p.length ? x.p.map(cpNom) : ['Otro']).slice(0, 1).forEach(function (p) { por[p] = (por[p] || 0) + 1; }); });
    var pk = Object.keys(por).sort(function (a, b) { return por[b] - por[a]; }), mx = por[pk[0]] || 1;
    function set(k, v) { gC[k] = v; gC.n = 30; repinta(); }
    var dSel = el('div', { class: 'onb-chips', role: 'group', 'aria-label': 'Período' }, [[7, '7 días'], [30, '30 días'], [90, '90 días'], [180, '6 meses']].map(function (d) { return el('button', { type: 'button', class: 'chip' + (D === d[0] ? ' on' : ''), 'aria-pressed': String(D === d[0]), onclick: function () { set('dias', d[0]); }, text: d[1] }); }));
    var kp = el('div', { class: 'kpis' },
      kpi('Consultas', String(n), dif == null ? (D === 180 ? 'Desde el ' + dmy(all[all.length - 1].f) : 'En los últimos ' + D + ' días') : (dif >= 0 ? '+' : '−') + pctTxt(Math.abs(dif), 0) + ' que los ' + D + ' días anteriores'),
      kpi('Hoy', String(delDia(todayStr())), 'Ayer, ' + delDia(addDaysStr(todayStr(), -1))),
      kpi('Portal que más trae', pk[0] || '–', pk[0] ? pctTxt(por[pk[0]] / per.length, 0) + ' de las consultas' : ''),
      kpi('Publicadas sin consultas', String(sinC.length), 'De ' + act.length + ' publicadas' + (D >= 30 ? '' : ', en ' + D + ' días')));
    var c1 = el('section', { class: 'g-sec g-card' }, el('h3', { class: 'g-sec-h', text: 'Consultas por semana' }), barrasSem(all, isMobile() ? 8 : 12));
    var c2 = el('section', { class: 'g-sec g-card' }, el('h3', { class: 'g-sec-h', text: 'De dónde vienen' }), el('div', { class: 'hbars' }, pk.slice(0, 6).map(function (k) { return el('button', { type: 'button', class: 'hbar' + (gC.por === k ? ' on' : ''), title: 'Ver solo las de ' + k, onclick: function () { set('por', gC.por === k ? '' : k); } }, el('span', { class: 'hbar-l', text: k }), el('span', { class: 'hbar-t' }, el('i', { style: 'width:' + Math.max(2, Math.round(por[k] * 100 / mx)) + '%;background:' + (CP_COL[k] || 'var(--accent)') })), el('b', { text: String(por[k]) })); })));
    var porAse = null;
    if (ofi) {
      var A = {}; per.forEach(function (x) { var k = consK(x); A[k] = (A[k] || 0) + 1; });
      var ks = Object.keys(A).sort(function (a, b) { return A[b] - A[a]; }), mxA = ks.length ? A[ks[0]] : 1;
      porAse = el('section', { class: 'g-sec g-card cs-ases' }, el('div', { class: 'g-card-h' }, el('h3', { class: 'g-sec-h', text: 'Por asesor' }), el('span', { class: 'sm', text: 'Personas que consultaron en el período' })),
        el('div', { class: 'cs-ase-l' }, ks.map(function (k) { var fu = /^tk:/.test(k); return el('button', { type: 'button', class: 'cs-ase-r' + (gC.ase === (k || '_sin') ? ' on' : ''), onclick: function () { set('ase', gC.ase === (k || '_sin') ? '' : (k || '_sin')); } }, el('span', { class: 'cs-ase-n', title: fu ? 'Le llegan en Tokko, pero no está cargado como asesor en la plataforma' : null }, k ? (fu ? el('span', { class: 'gav', style: '--h:220', 'aria-hidden': 'true', text: consKN(k).split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase() }) : aseAv(k)) : null, consKN(k)), el('span', { class: 'cs-ase-b vol' }, el('i', { style: 'width:' + Math.round(A[k] * 100 / mxA) + '%' })), el('b', { text: String(A[k]) })); })));
    }
    var q = norm(gC.q), L = per.filter(function (x) {
      if (ofi && gC.ase && (consK(x) || '_sin') !== gC.ase) return false;
      if (gC.por && (x.p.length ? x.p.map(cpNom) : ['Otro']).indexOf(gC.por) < 0) return false;
      if (gC.prop && String(x.tid) !== String(gC.prop) && !(x.c || []).some(function (t) { return String(t) === String(gC.prop); })) return false;
      return !q || norm([x.n, x.d, x.t, x.m, x.z, x.msg, x.msgA].join(' ')).indexOf(q) >= 0;
    });
    var cp0 = gC.prop ? capPorTid(gC.prop) : null;
    var tools = el('div', { class: 'onb-tools' },
      searchBox(gC.q, 'Buscar nombre, teléfono o dirección', function (v) { gC.q = v; gC.n = 30; repinta(true); }),
      ofi ? selectEl('Asesor', [['', 'Todos los asesores']].concat(G.asesores.filter(function (a) { return all.some(function (x) { return consK(x) === a.id; }); }).sort(function (a, b) { return aseFull(a).localeCompare(aseFull(b), 'es'); }).map(function (a) { return [a.id, aseFull(a)]; }), consOtros(all)), gC.ase, function (v) { set('ase', v); }) : null,
      gC.prop || gC.por ? el('button', { type: 'button', class: 'chip on', onclick: function () { gC.por = ''; set('prop', ''); } }, 'Quitar filtro: ' + (gC.prop ? dirCorta((cp0 && (cp0.dir || cp0.titulo)) || gC.prop) : gC.por) + ' ×') : null);
    var vis = L.slice(0, gC.n);
    box.append(el('div', { class: 'tk-top' }, dSel, el('p', { class: 'sm', text: 'Entran solas desde Tokko, en un minuto o dos.' + (ofi ? ' Cada una es del asesor de la propiedad.' : '') })),
      ofi ? capSinCard(repinta) : null, ofi ? kp : null, ofi ? el('div', { class: 'g-cap-ch' }, c1, c2) : null);
    if (porAse) box.append(porAse);
    box.append(tools, vis.length ? el('div', { class: 'cs-list' }, vis.map(function (x) { return consFila(x, ofi); })) : el('p', { class: 'hint', text: 'No hay consultas con ese filtro.' }));
    if (L.length > vis.length) box.append(el('button', { type: 'button', class: 'btn ghost', text: 'Ver más (' + (L.length - vis.length) + ')', onclick: function () { gC.n += 60; repinta(); } }));
    if (!ofi) box.append(el('h3', { class: 'cs-num', text: 'Los números' }), kp, el('div', { class: 'g-cap-ch' }, c1, c2));   /* al asesor le interesan las personas: los números van después */
    return box;
  }

  /* ----- publicadas que quedaron sin asesor: cuando alguien se va, en Tokko quedan a nombre de otra persona y las consultas le llegan a ella ----- */
  capAse = (function (o) { return function (p) { var m = p && p.aseM; return m && m.a && m.prod === (p.prod || '') ? m.a : o.apply(this, arguments); }; })(capAse);
  function capSinAse() { return window.ASE_MODE ? [] : capAct().filter(function (p) { var m = p.aseM; return !(m && m.ofi && m.prod === (p.prod || '')) && !aseViva(capAse(p)); }); }
  /* el asesor que figura en Tokko, sin contar lo que se asignó a mano acá */
  function capAseTk(p) { var ix = capIndex(); return ix.map[p.prod] || (p.pmail && ix.mail[p.pmail]) || (p.prod && ix.name[norm(p.prod)]) || ''; }
  function capPasa(p, a, repinta) {
    var t = new Date().toISOString(), ofi = a === '_ofi', antes = { ase: p.ase || '', aseM: p.aseM || null }, m = { a: ofi ? '' : a, prod: p.prod || '', t: t, por: meName() }, d = dirCorta(p.dir || p.titulo || 'La propiedad'), no = false; if (ofi) m.ofi = 1;
    gUpd('captaciones', p.id, ofi ? { aseM: m } : { aseM: m, ase: a }); gSaveConf({ tkIxT: t }); portalSyncAll(); repinta();
    var ch = ofi ? Promise.resolve('') : edPasaAse(p, a);
    undoToast(ofi ? d + ' queda a cargo de la oficina.' : d + ' pasó a ' + aseName(a) + ', con sus consultas del último mes.', async function () {
      no = true; gUpd('captaciones', p.id, antes); gSaveConf({ tkIxT: new Date().toISOString() }); portalSyncAll(); repinta();
      var id = await ch, c = id && gGet('cargas', id); if (c && c.estado === 'aprobada' && !edPasando(c)) gDel('cargas', id); });
    if (!ofi) ch.then(function (id) { if (!no) toast(id ? 'El cambio de asesor en Tokko quedó en «Cargar y cambiar».' : 'En Tokko sigue a nombre de ' + (p.prod || 'otra persona') + ': cambiala también ahí.'); });
  }
  function capSinCard(repinta) {
    var L = capSinAse(); if (!L.length || !canGestion()) return null; var A = G.asesores.filter(function (a) { return a.activo !== false; }).sort(function (a, b) { return aseFull(a).localeCompare(aseFull(b), 'es'); });
    L = L.map(function (p) { return { p: p, n: consCuenta(consDeProp(p.tid), 30) }; }).sort(function (a, b) { return b.n - a.n; });
    var nc = L.reduce(function (q, o) { return q + o.n; }, 0);
    var dt = el('details', { class: 'g-card cs-sin', open: gC.sin || null }, el('summary', {}, el('b', { text: L.length + (L.length === 1 ? ' publicada sin asesor' : ' publicadas sin asesor') }), el('span', { class: 'sm', text: (L.length === 1 ? 'Era' : 'Eran') + ' de alguien que ya no está' + (nc ? ' · ' + nc + (nc === 1 ? ' consulta' : ' consultas') + ' en 30 días' : '') })),
      el('p', { class: 'sm', text: 'En Tokko quedaron a nombre de otra persona, y las consultas le llegan a ella. Elegí a quién pasarlas: las consultas van con la propiedad.' }),
      el('div', { class: 'cs-sin-l' }, L.map(function (o) {
        var p = o.p, er = capAse(p), s = el('select', { 'aria-label': 'A quién pasar ' + (p.dir || '') }, [['', 'Pasar a…']].concat(A.map(function (a) { return [a.id, aseFull(a)]; }), [['_ofi', 'La maneja la oficina']]).map(function (x) { return el('option', { value: x[0], text: x[1] }); }));
        s.addEventListener('change', function () { if (s.value) capPasa(p, s.value, repinta); });
        return el('div', { class: 'cs-sin-r' }, el('div', {}, el('b', { text: dirCorta(p.dir || p.titulo || 'N.º ' + p.tid) }), el('span', { class: 'sm', text: [er && gGet('asesores', er) ? 'Era de ' + aseName(er) : '', p.prod ? 'en Tokko, a nombre de ' + p.prod : '', o.n ? o.n + (o.n === 1 ? ' consulta' : ' consultas') + ' en 30 días' : 'sin consultas en 30 días'].filter(Boolean).join(' · ') })), s);
      })));
    dt.addEventListener('toggle', function () { gC.sin = dt.open; }); return dt;
  }

  /* ----- estadísticas por propiedad: consultas + visualizaciones de cada portal ----- */
  function statsDe(p) { return TKD.st[p.tid] || p.tk || null; }
  function statsT() { return TKD.stT || (window.ASE_MODE && window.ASE_MODE.portal && window.ASE_MODE.portal.tkT) || ''; }
  function estDe(p) {
    var r = consDeProp(p.tid), s = statsDe(p), z = s && s.z, m = s && s.m, o = { p: p, r: r, s: s, z: z, m: m };
    o.c30 = consCuenta(r, 30); o.cT = consCuenta(r, 182); o.vistas = (z ? +z.v || 0 : 0) + (m ? +m.v || 0 : 0);
    o.por = {}; r.forEach(function (x) { var k = cpNom(x.p[0]); o.por[k] = (o.por[k] || 0) + x.fs.length; });
    o.dias = capAge(p) || 0; o.diag = estDiag(o); return o;
  }
  /* lectura simple de cada aviso: primero lo que pasó (consultas del último mes) y después cómo se ve contra los parecidos */
  function estDiag(o) {
    var z = o.z, dias = o.dias, hay = consAll().length > 0 || !!(window.ASE_MODE && CONS.listo && !CONS.err), v = o.vistas, porDia = dias ? v / dias : 0, enDias = v ? fmtN(v) + ' vistas en ' + dias + ' días' : '';
    if (dias < 7) return ['muted', 'Recién publicada', ''];
    if (o.c30 >= 4) return ['ok', 'Anda bien', ''];
    if (hay && !o.c30 && dias >= 30) return ['late', 'Sin consultas en 30 días', !v ? 'Conviene hablar con el propietario: precio, fotos o disponibilidad.' : porDia < 1.6 ? enDias + ': la ven poco. Suele mejorar con otra portada y otro título, o destacando el aviso.' : enDias + ': la miran, pero nadie consulta. Conviene revisar el precio y las fotos con el propietario.'];
    if (z && +z.sv && +z.v < z.sv * 0.6) return ['warn', 'Se ve poco', 'En Zonaprop tiene ' + fmtN(z.v) + ' vistas y los avisos parecidos, ' + fmtN(Math.round(z.sv)) + '. Suele mejorar con otra portada y otro título, o destacando el aviso.'];
    if (z && +z.v >= 100 && +z.si >= 1.6 && (+z.i || 0) < z.si * 0.4 && o.c30 < 3) return ['warn', 'La miran y no consultan', enDias + (o.c30 ? ' y ' + o.c30 + (o.c30 === 1 ? ' consulta' : ' consultas') + ' en el último mes' : '') + '. Los avisos parecidos reciben más: conviene revisar el precio, las fotos y la descripción.'];
    if (o.c30 >= 2 && z && +z.si && +z.i >= z.si) return ['ok', 'Anda bien', ''];
    return ['muted', 'Normal', ''];
  }
  function estNum(v, sub, t) { return el('span', { class: 'es-n', title: t || null }, el('b', { text: v == null ? '–' : fmtN(v) }), el('span', { class: 'sm', text: sub })); }
  function estTexto(o) {
    var p = o.p, z = o.z, m = o.m, L = ['Te paso cómo viene la publicación de ' + dirPub(p.dir || p.titulo) + ' (lleva ' + o.dias + (o.dias === 1 ? ' día' : ' días') + ' publicada):'];
    if (o.vistas) L.push('• Visualizaciones: ' + [z && z.v ? fmtN(z.v) + ' en Zonaprop' : '', m && m.v ? fmtN(m.v) + ' en Mercado Libre' : ''].filter(Boolean).join(' y ') + (o.s && o.s.d && o.s.d[1] ? ' (' + fmtN(o.s.d[1]) + ' en los últimos ' + o.s.d[0] + ' días)' : '') + '.');
    L.push('• Consultas: ' + o.cT + (o.dias > 180 ? ' en los últimos 6 meses, ' : ' en total, ') + o.c30 + ' en los últimos 30 días' + (Object.keys(o.por).length > 1 ? ' (' + Object.keys(o.por).sort(function (a, b) { return o.por[b] - o.por[a]; }).slice(0, 4).map(function (k) { return k + ' ' + o.por[k]; }).join(', ') + ')' : '') + '.');
    return L.join('\n');
  }
  function estCompartir(o) {
    var ta = el('textarea', { rows: 7, 'aria-label': 'Mensaje' }); ta.value = 'Hola.\n' + estTexto(o);
    showModal('Resumen para el propietario', el('div', { class: 'field' }, el('p', { class: 'sm', text: 'Editalo si hace falta y mandalo por donde prefieras.' }), ta), [
      el('button', { type: 'button', class: 'btn', text: 'Copiar', onclick: function () { copyText(ta.value); } }),
      el('a', { class: 'btn primary', href: '#', target: '_blank', rel: 'noopener', text: 'Abrir WhatsApp', onclick: function (ev) { ev.currentTarget.setAttribute('href', 'https://wa.me/?text=' + encodeURIComponent(ta.value)); } })]);
  }
  function estPortal(nom, x, extra) {
    return [el('span', { class: 'es-h' }, x && x.u ? el('a', { href: x.u, target: '_blank', rel: 'noopener', title: 'Abrir el aviso' }, cpTag(nom), ' ↗') : cpTag(nom), extra, x && x.n ? el('span', { class: 'sm', title: 'Nivel del aviso', text: x.n }) : null),
      x ? el('span', { class: 'es-p' }, estNum(x.v, 'vistas', 'Veces que abrieron el aviso'), estNum(x.i, 'interesados', 'Dejaron mensaje, escribieron por WhatsApp o vieron el teléfono')) : el('span', { class: 'sm', text: 'Sin datos' })];
  }
  function estFila(o, ofi, verCons) {
    var p = o.p, z = o.z, m = o.m, s = o.s, d = o.diag, v = capPrecioTxt(p);
    return el('div', { class: 'es-row' },
      p.foto ? el('img', { class: 'es-img', src: p.foto, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : el('span', { class: 'es-img ph' }, icon('home', 18)),
      el('div', { class: 'es-main' }, el('b', { text: dirCorta(p.dir || p.titulo || '') }), el('span', { class: 'sm', text: [p.loc, v, ofi ? aseName(capAse(p)) : '', o.dias + ' días'].filter(Boolean).join(' · ') }), el('span', { class: 'es-diag' }, el('span', { class: 'tag ' + d[0], text: d[1] }), d[2] && (d[0] === 'warn' || d[0] === 'late') ? el('span', { class: 'sm', text: d[2] }) : null), z && z.c && z.c.length ? el('span', { class: 'es-tips', text: 'Zonaprop sugiere: ' + z.c.map(function (t) { return t.charAt(0).toLowerCase() + t.slice(1); }).join('; ') + '.' }) : null),
      el('div', { class: 'es-c' }, estNum(o.c30, 'consultas, 30 días'), estNum(o.cT, o.dias > 180 ? 'en 6 meses' : 'en total'), s && s.d && s.d[1] ? el('span', { class: 'sm', text: '+' + fmtN(s.d[1]) + ' vistas en ' + s.d[0] + ' días' }) : null),
      el('div', { class: 'es-c' }, estPortal('Zonaprop', z, z && z.pf ? el('span', { class: 'sm', title: 'Rendimiento comparado con avisos parecidos, según Zonaprop', text: 'rinde ' + String(z.pf).toLowerCase() }) : null)),
      el('div', { class: 'es-c' }, estPortal('Mercado Libre', m, null)),
      el('div', { class: 'es-acts' }, el('button', { type: 'button', class: 'btn sm-btn', text: 'Consultas', onclick: function () { verCons(p.tid); } }), el('button', { type: 'button', class: 'btn ghost sm-btn', title: 'Texto con las visualizaciones y consultas, para mandarle al propietario', text: 'Para el propietario', onclick: function () { estCompartir(o); } })));
  }
  var gE = { ord: 'c30', op: '', ase: '', q: '', d: '', n: 40 };
  function estVista(aid, repinta, verCons) {
    var ofi = !aid, act = (aid ? (window.ASE_MODE && window.ASE_MODE.portal ? (window.ASE_MODE.portal.cap || []) : capDe(aid)) : capUnicas(capAct())).filter(function (p) { return p.estado !== 'baja'; });
    if (!act.length) return el('div', { class: 'tk-pane' }, el('p', { class: 'hint', text: 'No hay propiedades publicadas.' }));
    var L = act.map(estDe), con = L.filter(function (o) { return o.s; }), T = statsT();
    var tv = con.reduce(function (s, o) { return s + o.vistas; }, 0), ti = con.reduce(function (s, o) { return s + (o.z ? +o.z.i || 0 : 0) + (o.m ? +o.m.i || 0 : 0); }, 0);
    var cd = {}; L.forEach(function (o) { cd[o.diag[1]] = (cd[o.diag[1]] || 0) + 1; });
    function set(k, v) { gE[k] = v; gE.n = 40; repinta(); }
    var kp = el('div', { class: 'kpis' },
      kpi('Visualizaciones', con.length ? fmtN(tv) : '–', con.length ? 'Zonaprop y Mercado Libre, desde que se publicaron' : 'Se traen con el botón de Tokko'),
      kpi('Interesados por cada 100 vistas', tv ? String(Math.round(ti * 1000 / tv) / 10).replace('.', ',') : '–', 'Mensajes, WhatsApp y teléfonos vistos'),
      kpi('Consultas en 30 días', String(L.reduce(function (s, o) { return s + o.c30; }, 0)), 'De las publicadas hoy, ' + String(Math.round(L.reduce(function (s, o) { return s + o.c30; }, 0) * 10 / L.length) / 10).replace('.', ',') + ' por propiedad'),
      kpi('Para revisar', String((cd['Se ve poco'] || 0) + (cd['La miran y no consultan'] || 0) + (cd['Sin consultas en 30 días'] || 0)), 'Se ven poco, no consultan o llevan 30 días sin consultas'));
    var q = norm(gE.q), R = L.filter(function (o) {
      if (gE.op === 'venta' && !capVenta(o.p)) return false; if (gE.op === 'alquiler' && !o.p.ops.some(function (x) { return /alquiler/i.test(x.op); })) return false;
      if (ofi && gE.ase && capAse(o.p) !== gE.ase) return false; if (gE.d && o.diag[1] !== gE.d) return false;
      return !q || norm([o.p.dir, o.p.titulo, o.p.loc, o.p.ref].join(' ')).indexOf(q) >= 0;
    });
    R.sort(function (a, b) { return gE.ord === 'menos' ? a.c30 - b.c30 || b.dias - a.dias : gE.ord === 'vistas' ? b.vistas - a.vistas : gE.ord === 'dias' ? b.dias - a.dias : b.c30 - a.c30 || b.cT - a.cT; });
    var DG = ['Se ve poco', 'La miran y no consultan', 'Sin consultas en 30 días', 'Anda bien'].filter(function (k) { return cd[k]; });
    var tools = el('div', { class: 'onb-tools' },
      el('div', { class: 'onb-chips', role: 'group', 'aria-label': 'Cómo viene' }, [['', 'Todas', L.length]].concat(DG.map(function (k) { return [k, k, cd[k]]; })).map(function (x) { return el('button', { type: 'button', class: 'chip' + (gE.d === x[0] ? ' on' : ''), 'aria-pressed': String(gE.d === x[0]), onclick: function () { set('d', x[0]); } }, x[1], el('span', { class: 'n', text: x[2] })); })),
      searchBox(gE.q, 'Buscar dirección o código', function (v) { gE.q = v; gE.n = 40; repinta(true); }),
      selectEl('Operación', [['', 'Venta y alquiler'], ['venta', 'Venta'], ['alquiler', 'Alquiler']], gE.op, function (v) { set('op', v); }),
      ofi ? selectEl('Asesor', [['', 'Todos los asesores']].concat(G.asesores.filter(function (a) { return act.some(function (p) { return capAse(p) === a.id; }); }).map(function (a) { return [a.id, aseFull(a)]; })), gE.ase, function (v) { set('ase', v); }) : null,
      selectEl('Ordenar', [['c30', 'Más consultas'], ['menos', 'Menos consultas'], ['vistas', 'Más vistas'], ['dias', 'Más tiempo publicadas']], gE.ord, function (v) { set('ord', v); }));
    return el('div', { class: 'tk-pane' },
      ofi ? el('div', { class: 'tk-act' }, el('div', {}, el('b', { text: T ? 'Visualizaciones de los portales: ' + ago(T) + (TKD.stPor ? ', por ' + TKD.stPor : '') : 'Todavía no se trajeron las visualizaciones de los portales' }), el('span', { class: 'sm', text: robOn() ? 'Las consultas entran solas y las visualizaciones se actualizan una vez por día.' : 'Las consultas entran solas. Las visualizaciones se actualizan con un clic desde Tokko; con una vez por semana alcanza.' })), robOn() ? null : el('button', { type: 'button', class: 'btn' + (T && Date.now() - new Date(T) < 8 * 864e5 ? '' : ' primary'), text: 'Actualizar visualizaciones', onclick: function () { tkAbrir('stats'); } }))
        : el('p', { class: 'sm', text: T ? 'Visualizaciones de Zonaprop y Mercado Libre actualizadas ' + ago(T) + '. Las consultas entran solas.' : 'Las consultas entran solas. Las visualizaciones las actualiza la oficina.' }),
      kp, tools, R.length ? el('div', { class: 'es-list' }, R.slice(0, gE.n).map(function (o) { return estFila(o, ofi, verCons); })) : el('p', { class: 'hint', text: 'No hay propiedades con ese filtro.' }),
      R.length > gE.n ? el('button', { type: 'button', class: 'btn ghost', text: 'Ver más (' + (R.length - gE.n) + ')', onclick: function () { gE.n += 80; repinta(); } }) : null);
  }
  /* lo que ve el asesor en su portal */
  buildPortal = (function (o) { return function (a) {
    var P = o.apply(this, arguments);
    try { var hay = false; (P.cap || []).forEach(function (c) { if (c.estado !== 'baja' && TKD.st[c.tid]) { c.tk = TKD.st[c.tid]; hay = true; } else delete c.tk; }); if (hay) P.tkT = TKD.stT; } catch (e) {}
    return P;
  }; })(buildPortal);
  /* en cada captación: consultas y vistas */
  capRow = (function (o) { return function (p) {
    var n = o(p);
    try {
      if (p.estado === 'baja' || !CONS.listo) return n;
      var e = estDe(p), t = [e.c30 ? e.c30 + (e.c30 === 1 ? ' consulta' : ' consultas') + ' en 30 días' : (e.dias >= 30 && CONS.docs.length ? 'Sin consultas en 30 días' : ''), e.vistas ? fmtN(e.vistas) + ' vistas' : ''].filter(Boolean);
      var mn = n.querySelector('.g-cap-main'); if (t.length && mn) mn.append(el('button', { type: 'button', class: 'cap-cons', title: 'Ver las consultas de esta propiedad', onclick: function (ev) { ev.stopPropagation(); consVer(p.tid); } }, icon('inbox', 14), t.join(' · ')));
    } catch (x) {}
    return n;
  }; })(capRow);
  function consVer(tid) {
    gC.prop = tid; gC.por = ''; gC.ase = ''; gC.q = ''; gC.dias = 180; gC.n = 30;
    if (gOpen && gOpen.t === 'ase' && !$('#gp').hidden) { gOpen.tab = 'con'; gOpen.sub = 'cons'; gFill(); try { $('#gpBody').scrollTop = 0; window.scrollTo(0, 0); } catch (e) {} }
    else { gF.capTab = 'cons'; if (view !== 'cap') setView('cap'); else gRenderView(); }
  }
