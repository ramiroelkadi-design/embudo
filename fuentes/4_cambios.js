  /* ===================== Cambios en propiedades que ya están en Tokko =====================
     Un cambio es una carga con «ed» (el número de Tokko) y «b» (cómo estaba cuando se abrió). Se guarda, se aprueba y se
     pasa solamente lo que quedó distinto: el resto de la ficha no se toca. */
  ICONS.edit = '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>';
  var ED_EST = { 1: 'En tasación', 2: 'Disponible', 3: 'Reservada', 4: 'No disponible' };
  /* motivos de baja: el de la plataforma (sirve para las estadísticas), cómo se lee y con cuál se guarda en Tokko */
  var ED_BAJA = [['retirada', 'El dueño ya no quiere {op}', 'retired'], ['otro', 'La {hizo} otra inmobiliaria o el dueño', 'other_sold'], ['vencida', 'Venció la autorización', 'retired'], ['otra', 'Otro motivo', 'retired']];
  function edMotivos(o) { var v = !!((o || {}).v || {}).on, a = !!((o || {}).a || {}).on, op = v && a ? 'vender ni alquilar' : a ? 'alquilar' : 'vender', h = v && a ? 'vendió o alquiló' : a ? 'alquiló' : 'vendió'; return ED_BAJA.map(function (x) { return [x[0], x[1].replace('{op}', op).replace('{hizo}', h), x[2]]; }); }
  function edMotivo(c) { var m = c.estM || {}; if (m.m === 'reserva') return 'Reservada'; var L = edMotivos((c.b || c).ops), x = L.filter(function (y) { return y[0] === m.m; })[0] || (m.r ? L.filter(function (y) { return y[2] === m.r; })[0] : null); return x ? x[1] : ''; }
  /* lo que queda escrito en Tokko como comentario de la baja */
  function edComent(c) { var m = c.estM || {}, x = String(m.x || '').trim(), t = edMotivo(c); return m.m === 'reserva' ? 'Reservada, desde Juntos Gestión' : m.m === 'vencida' ? t + (x ? '. ' + x : '') : x || t; }
  /* un cambio de estado, para el histórico de la propiedad: reservada (res), dada de baja (baja) o publicada de nuevo (pub). Y lo que cambia en la captación */
  function edMov(c) {
    var b = c.b || {}, m = c.estM || {}, e = +c.est, k = m.m === 'reserva' && e !== 2 ? 'res' : !e || e === +b.est ? '' : e === 4 ? 'baja' : e === 2 ? 'pub' : '', o, x; if (!k) return null;
    o = { t: c.aprT || c.envT || c.creado || '', k: k, por: c.aprPor || c.creadoPor || '', c: c.id }; if (k === 'baja') o.m = m.m || ''; x = String((k === 'pub' ? c.com : m.x) || '').trim(); if (x) o.x = x.slice(0, 300); if (k === 'res' && c.rsvId) o.rs = c.rsvId; if (k === 'res' && c.rsv) o.d = c.rsv; return o;
  }
  function edMovF(cp, c) {
    var m = edMov(c), f = {}; if (!m) return f; f.hist = (cp.hist || []).filter(function (x) { return !m.c || x.c !== m.c; }).concat([m]).slice(-40);
    if (m.k === 'baja') { if (m.m && (!cp.resultado || cp.estado !== 'baja')) f.resultado = m.m; } else if (cp.resultado && (m.k === 'pub' || cp.estado !== 'baja')) f.resultado = ''; return f;
  }
  /* qué pasa por la oficina: solo volver a publicar. Los cambios y las bajas los hace el asesor sin pedir permiso */
  function edPideOk(c) { return +c.est === 2 && +((c.b || {}).est) !== 2; }
  function edPasando(c) { return !!(c.pasa && Date.now() - new Date(c.pasa.t) < 18e4); }
  var ED_COD = {
    cond: { excelente: 'Excellent', 'muy bueno': 'Very good', bueno: 'Good', reciclado: 'Recicled', 'semi nuevo': 'Semi new', seminuevo: 'Semi new', usado: 'Used', regular: 'Regular', 'a refaccionar': 'To refurbish', 'en reforma': 'Being refurbished' },
    situ: { vacia: 'Empty', propietario: 'Owner', inquilino: 'Tenant', habitada: 'In use', constructora: 'Construction company' },
    ori: { norte: '2', sur: '1', este: '4', oeste: '3', noreste: '6', noroeste: '8', sudeste: '5', suroeste: '7' },
    disp: { frente: '2', contrafrente: '1', interno: '3', lateral: '4', esquina: '5' }
  };
  /* dónde está cada campo de Tokko dentro de la carga */
  var ED_RUTA = { room_amount: 'amb', suite_amount: 'dor', bathroom_amount: 'ban', toilet_amount: 'toi', parking_lot_amount: 'coc', floors_amount: 'pla', floors_in_building: 'pis', appartments_per_floor: 'dpp', elevator_amount: 'asc', roofed_surface: 'sup.cub', semiroofed_surface: 'sup.semi', unroofed_surface: 'sup.desc', total_surface: 'sup.tot', surface: 'sup.terr', front_measure: 'sup.fr', depth_measure: 'sup.fo', zonification: 'zonif', age: 'ant', property_condition: 'cond', situation: 'situ', disposition: 'disp', orientation: 'ori', expenses: 'exp', credit_eligible: 'apto' };
  var ED_VAC = { property_condition: '---', situation: '---', zonification: '' };   /* cómo se deja vacío cada uno en Tokko; los demás, en cero */
  var ED_SV = { elevator_amount: 1, floors_in_building: 1 };   /* la conexión de Tokko no los informa: no se pueden controlar */

  /* pasar los cambios con el favorito: probado en la cuenta real el 22/12/2026. Lo prende Ramiro desde «Cargar y cambiar», cuando Tokko lo autorice.
     Apagado, los cambios se hacen a mano en la ficha y la plataforma controla que hayan quedado */
  function edPaseOn() { return !!gConf.tkPase; }
  function edListo(c) { return edPaseOn() || /^prueba juntos/i.test(((c.b || {}).dir || {}).calle || ''); }

  /* ----- la ficha completa: la oficina la lee de Tokko en el momento; el asesor, de la copia que deja la sincronización ----- */
  var FTK = {};
  /* la conexión de Tokko entrega por número solo las disponibles; las que están en tasación, reservadas o no disponibles se piden por el
     buscador. Si Tokko está ocupado o se corta la conexión, prueba de nuevo solo */
  function fichaPide(tid, mas) {
    var T = []; for (var i = 1; i <= 40; i++) T.push(i);
    var D = { with_custom_tags: [], current_localization_id: 0, current_localization_type: 'country', price_from: 0, price_to: 999999999999, operation_types: [1, 2, 3], property_types: T, currency: 'ANY', filters: [['id', '=', +tid]], only_available: false, append_available: 'checked' };
    function trae(u) {
      return fetch('https://www.tokkobroker.com/api/v1/property/' + u + 'format=json&lang=es_ar&key=' + encodeURIComponent(gConf.tokkoKey), { cache: 'no-store' }).then(function (r) {
        if (r.ok) return r.json(); if (r.status === 404) return null; var e = new Error('Tokko no contesta (' + r.status + '). Probá de nuevo en un momento.'); e.otra = r.status === 429 || r.status >= 500; throw e;
      }, function () { var e = new Error('No se pudo leer la ficha de Tokko. Revisá la conexión.'); e.otra = true; throw e; });
    }
    return trae((+tid) + '/?').then(function (j) { return j || trae('search/?limit=2&data=' + encodeURIComponent(JSON.stringify(D)) + '&').then(function (d) { return ((d && d.objects) || []).filter(function (x) { return +x.id === +tid; })[0]; }); })
      .then(function (j) { if (!j) throw new Error('Tokko no entrega esa propiedad: puede estar borrada o tener apagado «Publicar» en su ficha.'); return j; })
      .catch(function (e) { if (!e.otra || !mas) throw e; return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return fichaPide(tid, mas - 1); }); });
  }
  function fichaTk(tid, fresca) {
    var x = FTK[tid]; if (x && !fresca && Date.now() - x.t < 6e4) return x.p;
    var p = (window.ASE_MODE ? tfDb().collection('tkfichas').doc(String(tid)).get().then(function (d) { var ex = d && (typeof d.exists === 'function' ? d.exists() : d.exists), j = ex ? tkJson((d.data() || {}).j) : null; if (!j || !j.id) throw new Error('Todavía no llegó la ficha de Tokko. Probá de nuevo en unos minutos.'); return j; })
      : !gConf.tokkoKey ? Promise.reject(new Error('Falta la clave de Tokko en Captaciones.'))
      : fichaPide(tid, 2));
    FTK[tid] = { t: Date.now(), p: p }; p.catch(function () { delete FTK[tid]; }); return p;
  }
  function edTexto(h) {
    h = String(h || ''); if (/<\/?[a-z][^>]*>/i.test(h)) h = h.replace(/\s*\n\s*/g, ' ').replace(/<li[^>]*>/gi, '• ').replace(/<br[^>]*>|<\/(p|div|li|h\d|tr|ul|ol)>/gi, '\n').replace(/<[^>]+>/g, '');
    var t = document.createElement('textarea'); t.innerHTML = h.replace(/</g, '&lt;'); h = t.value;
    return h.replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').split('\n').map(function (x) { return x.trim(); }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function edDirDe(t) {
    var real = String(t || '').replace(/\s+/g, ' ').trim(), corta = real.split(/,|\s+(?:Piso|Departamento|Lote)\s/i)[0], m = /^(.*\S)\s+(\d{1,6})$/.exec(corta) || /^(.*?\S)\s+(\d{1,6})\b/.exec(corta);
    return { calle: m ? m[1] : corta, nro: m ? m[2] : '', piso: (/\bpiso\s+([\w-]+)/i.exec(real) || [])[1] || '', depto: (/\b(?:departamento|depto\.?|dto\.?|unidad)\s+([\w-]+)/i.exec(real) || [])[1] || '' };
  }
  /* de lo que devuelve Tokko a los campos del formulario */
  function edDe(j) {
    function n(k) { var v = parseFloat(String(j[k] == null ? '' : j[k]).replace(',', '.')); return isFinite(v) && v ? Math.round(v * 100) / 100 : null; }
    function cod(t, v) { return ED_COD[t][norm(v)] || ''; }
    var o = { v: { on: false, p: null, m: 'U$S' }, a: { on: false, p: null, m: '$' } }, otra = [], z = j.location || {}, pr = j.producer || {}, TN = edTagNom(), tn = {}, idt = j.internal_data;
    (j.operations || []).forEach(function (x) {
      var k = +x.operation_id === 1 ? 'v' : +x.operation_id === 2 ? 'a' : '', y = (x.prices || []).filter(function (q) { return +q.price > 0 && !q.is_promotional; })[0]; if (!k) { otra.push(x.operation_type || 'Otra'); return; }
      o[k] = { on: true, p: y ? +y.price : null, m: y ? (/ARS/.test(y.currency) ? '$' : 'U$S') : o[k].m };
    });
    var di = edDirDe(j.real_address || j.address || j.fake_address);
    if (j.floor) di.piso = j.floor; if (j.apartment_door) di.depto = j.apartment_door;   /* en algunas fichas el piso y el departamento están solo dentro de la dirección */
    var s = { cub: n('roofed_surface'), semi: n('semiroofed_surface'), desc: n('unroofed_surface'), tot: n('total_surface'), terr: n('surface'), fr: n('front_measure'), fo: n('depth_measure') };
    if (s.tot && Math.abs(s.tot - ((s.cub || 0) + (s.semi || 0) + (s.desc || 0))) < 0.02) s.tot = null;
    var full = String(z.full_location || '').split('|').map(function (x) { return x.trim(); }).filter(function (x) { return x && !/^argentina$/i.test(x) && x !== z.name; }).reverse();
    var b = { est: +j.status || 0, tipo: String((j.type || {}).id || ''), ops: o, otra: otra.join(', '), exp: n('expenses'), apto: /apto/i.test(j.credit_eligible || '') ? '1' : /no elegible/i.test(j.credit_eligible || '') ? '2' : '0', zona: z.id ? { id: +z.id, n: z.name || '', sub: full.join(', '), reg: '' } : null,
      dir: { calle: di.calle, nro: di.nro, piso: di.piso, depto: di.depto, compl: j.address_complement || '', lote: j.lot_number || '', pub: j.fake_address || j.address || '' }, sup: s,
      amb: n('room_amount'), dor: n('suite_amount'), ban: n('bathroom_amount'), toi: n('toilet_amount'), coc: n('parking_lot_amount'), pla: n('floors_amount'), dpp: n('appartments_per_floor'),
      ant: +j.age < 0 ? { t: '-1' } : +j.age > 0 ? { t: '1', n: +j.age } : { t: '0' }, cond: cod('cond', j.property_condition), situ: cod('situ', j.situation), ori: cod('ori', j.orientation), disp: cod('disp', j.disposition), zonif: String(j.zonification || '').trim(),
      tags: (j.tags || []).map(function (t) { if (!TN[t.id]) tn[t.id] = t.name || ''; return +t.id; }), tagN: tn, titulo: String(j.publication_title || '').trim(), desc: edTexto(j.description_only || j.rich_description || j.description),
      video: '', vk: 0, tour: '', rk: 0, prod: pr.name || '', ase: capAse({ prod: pr.name || '', pmail: String(pr.email || '').toLowerCase() }) || '',
      fotos: (j.photos || []).slice().sort(function (x, y) { return (+x.order || 0) - (+y.order || 0); }).map(function (f, i) { return { id: 'k' + i, u: f.image || f.original, th: f.thumb || f.image, pl: f.is_blueprint ? 1 : 0 }; }).filter(function (f) { return f.u; }) };
    (j.videos || []).forEach(function (x) { var yt = /youtube|vimeo/i.test(x.provider || ''), u = /youtube/i.test(x.provider || '') ? 'https://youtu.be/' + x.video_id : x.url || x.player_url || ''; if (yt && !b.vk) { b.video = u; b.vk = +x.id || 0; } else if (!yt && !b.rk) { b.tour = u; b.rk = +x.id || 0; } });
    if (idt) b.nota = edTexto(/^none$/i.test(idt.internal_comments || '') ? '' : idt.internal_comments);
    return b;
  }
  function edTagNom() { var T = {}; CAR_TAGS.forEach(function (g) { g[2].forEach(function (x) { T[x[0]] = x[1]; }); }); return T; }

  /* ----- qué quedó distinto ----- */
  function edCampos(o) { var M = {}; carMapa(o).campos.forEach(function (x) { if (x[0] !== 'internal_comments') M[x[0]] = x; }); return M; }
  function edVal(k, x) { return x ? x[1] : k in ED_VAC ? ED_VAC[k] : '0'; }
  function edVer(k, x) {
    if (!x || (x[1] === '0' && k !== 'age')) return 'Sin dato'; if (x[3]) return x[3]; var v = x[1];
    return k === 'age' ? (v === '0' ? 'A estrenar' : v === '-1' ? 'En construcción' : v + (v === '1' ? ' año' : ' años')) : /surface/.test(k) ? carM2(v) + ' m²' : /_measure$/.test(k) ? carM2(v) + ' m' : k === 'expenses' ? '$ ' + fmtN(+v) : v;
  }
  /* fotos: qué hay que hacer para que lo que hay en Tokko quede como en el cambio */
  function edFotoOps(c, cur) {
    var fb = ((c.b || {}).fotos || []), fc = c.fotos || [], en = {}, hay = {}, de0 = {}, R = { borra: [], agrega: [], pl: [], orden: null, port: null };
    fc.forEach(function (f) { if (f.u) en[f.u] = f; }); (cur.fotos || []).forEach(function (f) { hay[f.u] = f; });
    R.borra = fb.filter(function (f) { return !en[f.u] && hay[f.u]; }); R.agrega = fc.filter(function (f) { return !f.u; }); fb.forEach(function (f) { de0[f.u] = 1; }); R.nue = fc.filter(function (f) { return !f.u || !de0[f.u]; });
    R.pl = fc.filter(function (f) { return f.u && hay[f.u] && !!hay[f.u].pl !== !!f.pl; });
    var sac = {}; R.borra.forEach(function (f) { sac[f.u] = 1; });
    var queda = (cur.fotos || []).filter(function (f) { return !sac[f.u]; }).map(function (f) { return f.u; }), quiero = fc.filter(function (f) { return !f.u || hay[f.u]; }).map(function (f) { return f.u || '#' + f.id; });
    var ahora = queda.filter(function (u) { return en[u]; }).concat(R.agrega.map(function (f) { return '#' + f.id; }));
    if (ahora.join('|') !== quiero.join('|')) R.orden = quiero;
    var p0 = fc.filter(function (f) { return !f.pl && (!f.u || hay[f.u]); })[0], q0 = (cur.fotos || []).filter(function (f) { return !f.pl; })[0]; if (p0 && (!p0.u || !q0 || q0.u !== p0.u)) R.port = p0.u || '#' + p0.id;
    R.n = R.borra.length + R.agrega.length + R.pl.length + (R.orden ? 1 : 0) + (R.port ? 1 : 0); return R;
  }
  /* Tokko toma lo que va entre < y > como código, así que al pasarlo se cambia por ‹ › */
  function edPlano(t) { return String(t == null ? '' : t).replace(/</g, '‹').replace(/>/g, '›').replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').trim(); }
  /* el mismo video puede venir escrito de varias formas (youtu.be/…, watch?v=…) */
  function edVid(u) { var v = carVideo(u); return v ? v.prov + ':' + v.vid : ''; }
  function edDif(b, c) {
    var L = [], B, C; b = b || {};
    function it(k, s, n, a, d, x) { a = a == null ? '' : String(a); d = d == null ? '' : String(d); if (edPlano(a) !== edPlano(d)) L.push(Object.assign({ k: k, s: s, n: n, a: a || 'Sin dato', d: d || 'Sin dato' }, x || {})); }
    it('est', 'dat', 'Estado', ED_EST[b.est] || '', ED_EST[c.est] || '');
    [['v', 'Precio de venta'], ['a', 'Precio de alquiler']].forEach(function (x) { function t(o) { o = (o.ops || {})[x[0]] || {}; return o.on ? (+o.p ? money(+o.p, o.m) : 'Sin precio') : 'No se ofrece'; } it('op' + x[0], 'dat', x[1], t(b), t(c)); });
    if (c.tipo && String(b.tipo) !== String(c.tipo)) L.push({ k: 'tipo', s: 'dat', n: 'Tipo de propiedad', a: carTipoN(b.tipo) || 'Otro', d: carTipoN(c.tipo) || 'Otro' });
    if ((c.zona || {}).id && +(b.zona || {}).id !== +c.zona.id) L.push({ k: 'zona', s: 'dat', n: 'Zona', a: [(b.zona || {}).n, (b.zona || {}).sub].filter(Boolean).join(', ') || 'Sin dato', d: [c.zona.n, c.zona.sub].filter(Boolean).join(', '), v: +c.zona.id });
    var da = b.dir || {}, dc = c.dir || {}, ig = ['calle', 'nro', 'piso', 'depto', 'compl', 'lote'].every(function (k) { return norm(da[k]) === norm(dc[k]); }); if (!ig) L.push({ k: 'dir', s: 'dat', n: 'Dirección', a: dirCorta(carDir(b)) || 'Sin dato', d: dirCorta(carDir(c)) || 'Sin dato' }); it('pub', 'dat', 'Dirección que se publica', carDirPub(b), carDirPub(c));
    B = edCampos(Object.assign({}, b, { tipo: c.tipo, ase: '' })); C = edCampos(Object.assign({}, c, { ase: '' }));
    Object.keys(C).concat(Object.keys(B).filter(function (k) { return !C[k]; })).forEach(function (k) { var x = B[k], y = C[k]; if ((k === 'age' && !y) || edVal(k, x) === edVal(k, y)) return; L.push({ k: k, s: k === 'expenses' || k === 'credit_eligible' ? 'dat' : 'car', n: (y || x)[2], a: edVer(k, x), d: edVer(k, y), v: edVal(k, y) }); });
    var bt = b.tags || [], ct = c.tags || [], TN = Object.assign(edTagNom(), b.tagN || {}, c.tagN || {}), mi = ct.filter(function (t) { return bt.indexOf(t) < 0; }), ni = bt.filter(function (t) { return ct.indexOf(t) < 0; });
    if (mi.length || ni.length) L.push({ k: 'tags', s: 'car', n: 'Servicios y comodidades', mi: mi, ni: ni, a: ni.map(function (t) { return TN[t] || t; }).join(', '), d: mi.map(function (t) { return TN[t] || t; }).join(', ') });
    it('titulo', 'txt', 'Título', b.titulo, c.titulo); it('desc', 'txt', 'Descripción', b.desc, c.desc); [['video', 'Video'], ['tour', 'Recorrido 360']].forEach(function (x) { if (edVid(b[x[0]]) !== edVid(c[x[0]])) it(x[0], 'txt', x[1], b[x[0]], c[x[0]]); });
    if (b.fotos && c.b) { var F = edFotoOps(c, b); if (F.n || F.nue.length) L.push({ k: 'fotos', s: 'fot', n: 'Fotos', a: String((b.fotos || []).length), d: [F.nue.length ? F.nue.length + (F.nue.length === 1 ? ' nueva' : ' nuevas') : '', F.borra.length ? (F.borra.length === 1 ? 'se saca 1' : 'se sacan ' + F.borra.length) : '', F.port ? 'cambia la portada' : '', F.orden && !F.port ? 'cambia el orden' : '', F.pl.length ? 'cambia cuál es el plano' : ''].filter(Boolean).join(', '), f: F }); }
    if ((b.ase || '') !== (c.ase || '') && c.ase) L.push({ k: 'ase', s: 'dat', n: 'Asesor', a: b.ase ? aseName(b.ase) : b.prod || 'Sin asesor', d: aseName(c.ase) });
    if (b.nota != null && c.nota != null) it('nota', 'doc', 'Notas internas', b.nota, c.nota);
    var OR = ['dat', 'car', 'txt', 'fot', 'doc']; return L.map(function (x, i) { return [OR.indexOf(x.s) * 100 + i, x]; }).sort(function (x, y) { return x[0] - y[0]; }).map(function (x) { return x[1]; });
  }
  function edResumen(c, max) { var D = c.log ? c.log.map(function (x) { return { k: x.k, n: x.n, d: x.d }; }) : edDif(c.b, c), T = D.map(function (x) { return x.k === 'est' ? ((c.estM || {}).m === 'reserva' ? 'Reservada' : +c.est === 4 ? 'Baja: ' + (edMotivo(c) || 'sin motivo').toLowerCase() : edPideOk(c) ? (+((c.b || {}).est) === 1 ? 'Publicarla' : 'Volver a publicar') : x.n + ': ' + x.d.toLowerCase()) : /^op/.test(x.k) ? x.n + ': ' + x.d : x.k === 'fotos' ? 'Fotos: ' + x.d : x.n; }), m = max || 4; return T.slice(0, m).join(' · ') + (T.length > m ? ' y ' + (T.length - m) + ' más' : ''); }
  /* contra lo que hay en Tokko ahora: qué falta pasar y qué cambió allá mientras tanto */
  function edPend(c, cur) {
    var R = {}, X = {}, F = edFotoOps(c, cur); edDif(cur, c).forEach(function (x) { R[x.k] = x; }); edDif(c.b, cur).forEach(function (x) { X[x.k] = x; });
    return edDif(c.b, c).map(function (x) {
      var y = Object.assign({}, x), falta = x.k === 'fotos' ? F.n > 0 : (ED_SV[x.k] || x.k === 'ase') && (c.svOk || []).indexOf(x.k) >= 0 ? false : x.k === 'tags' ? x.mi.some(function (t) { return cur.tags.indexOf(t) < 0; }) || x.ni.some(function (t) { return cur.tags.indexOf(t) >= 0; }) : !!R[x.k];
      y.ya = !falta; y.cho = falta && ['fotos', 'tags'].indexOf(x.k) < 0 && X[x.k] ? X[x.k].d : ''; return y;
    });
  }
  /* los pasos para Tokko, solo de lo que falta. Primero los datos; el estado, al final */
  function edPlan(c, cur) {
    var by = {}, S = [], fin = []; edPend(c, cur).forEach(function (x) { if (!x.ya) by[x.k] = x; });
    [['v', 1, 'venta'], ['a', 2, 'alquiler']].forEach(function (x) {
      if (!by['op' + x[0]]) return; var q = (c.ops || {})[x[0]] || {}, p = (cur.ops || {})[x[0]] || {}, k = 'OP-' + x[1] + '-', mon = q.m === '$' ? 'secondary' : 'primary', otra = q.m === '$' ? 'primary' : 'secondary', n = 'Precio de ' + x[2];
      if (!q.on) { fin.push({ t: 'op', q: k + 'ENA', v: 'false', n: 'Dejar de ofrecerla en ' + x[2] }); return; }
      S.push({ t: 'op', q: k + mon, v: String(Math.round(+q.p)), n: n }); if (!p.on || p.m !== q.m) S.push({ t: 'op', q: k + otra, v: '0', n: n + ' (la otra moneda)' }); if (!p.on) S.push({ t: 'op', q: k + 'ENA', v: 'true', n: 'Ofrecerla en ' + x[2] });
    });
    S = S.concat(fin);
    if (by.tipo) S.push({ t: 'campo', c: 'type', v: String(c.tipo), n: 'Tipo de propiedad' });
    if (by.zona && by.zona.v) S.push({ t: 'campo', c: 'division_and_zipcode', v: JSON.stringify({ divisionId: +c.zona.id, zipcode: 0 }), n: 'Zona' });
    if (by.dir || by.pub) { var d = c.dir || {}, q = cur.dir || {}, V = { street: d.calle || '', street_number: String(d.nro || ''), floor: d.piso || '', apartment_door: d.depto || '', address: by.dir ? carDir(c) : '', fake_address: carDirPub(c) }; if ((d.compl || '') !== (q.compl || '')) V.address_complement = d.compl || ''; if ((d.lote || '') !== (q.lote || '')) V.lot_number = d.lote || ''; S.push({ t: 'dir', v: V, n: 'Dirección' }); }
    Object.keys(by).forEach(function (k) { if (ED_RUTA[k]) S.push({ t: 'campo', c: k, v: by[k].v, n: by[k].n }); });
    if (by.tags) { var TN = Object.assign(edTagNom(), (c.b || {}).tagN || {}, c.tagN || {}); by.tags.mi.forEach(function (t) { if (cur.tags.indexOf(t) < 0) S.push({ t: 'tag', id: t, ac: 'add', n: TN[t] || String(t) }); }); by.tags.ni.forEach(function (t) { if (cur.tags.indexOf(t) >= 0) S.push({ t: 'tag', id: t, ac: 'remove', n: 'Sacar ' + (TN[t] || t) }); }); }
    if (by.titulo) S.push({ t: 'titulo', v: c.titulo, n: 'Título' }); if (by.desc) S.push({ t: 'desc', v: c.desc, n: 'Descripción' });
    [['video', 'vk', 'Video'], ['tour', 'rk', 'Recorrido 360']].forEach(function (x) { if (!by[x[0]]) return; if (cur[x[1]]) S.push({ t: 'vidB', pk: cur[x[1]], n: x[2] }); var v = carVideo(c[x[0]]); if (v) S.push({ t: 'vidA', prov: v.prov, vid: v.vid, n: x[2] }); });
    if (by.fotos) { var F = edFotoOps(c, cur); S.push({ t: 'fotos', n: 'Fotos', borra: F.borra.map(function (f) { return f.u; }), agrega: F.agrega.map(function (f) { return { id: f.id, pl: f.pl ? 1 : 0 }; }), pl: F.pl.map(function (f) { return { u: f.u, v: f.pl ? 1 : 0 }; }), orden: F.orden, port: F.port }); }
    if (by.nota) S.push({ t: 'campo', c: 'internal_comments', v: c.nota || '', n: 'Notas internas' });
    if (by.ase) { var ag = carMapa(c).agente; if (ag) S.push({ t: 'ase', nombres: ag.nombres, suc: ag.suc, n: 'Asesor' }); }
    if (by.est) S.push({ t: 'est', v: +c.est, r: (c.estM || {}).r || 'retired', x: edComent(c), n: 'Estado' });
    return S;
  }
  /* lo que no se puede dejar así */
  function edFalta(c) {
    var E = [], o = c.ops || {}, b = c.b || {}, bo = b.ops || {};
    if (!(o.v && o.v.on) && !(o.a && o.a.on) && !b.otra) E.push(['dat', 'Elegí si se vende, se alquila o las dos']);
    [['v', 'venta'], ['a', 'alquiler']].forEach(function (x) { if (o[x[0]] && o[x[0]].on && !+o[x[0]].p && !(bo[x[0]] && bo[x[0]].on && !+bo[x[0]].p)) E.push(['dat', 'Falta el precio de ' + x[1]]); });
    if (+c.est === 4 && +b.est !== 4) { if (!(c.estM && c.estM.m)) E.push(['dat', 'Elegí por qué se da de baja']); else if (c.estM.m === 'otra' && !String(c.estM.x || '').trim()) E.push(['dat', 'Contá el motivo de la baja']); }
    if (b.titulo && !String(c.titulo || '').trim()) E.push(['txt', 'Falta el título']); if (b.desc && !String(c.desc || '').trim()) E.push(['txt', 'Falta la descripción']);
    if ((b.fotos || []).length && !(c.fotos || []).length) E.push(['fot', 'Tiene que quedar al menos una foto']);
    return { E: E, R: [] };
  }

  /* ----- abrir: un solo cambio abierto por propiedad. No se guarda nada hasta que se toca algo ----- */
  var CARV = {};
  function edAbierto(tid) { return G.cargas.filter(function (c) { return +c.ed === +tid && c.estado !== 'tokko' && !c.virt; })[0] || null; }
  function edPuede(p) { return window.ASE_MODE ? aseLive() && carAseOn() : canGestion(); }
  /* arma el cambio con la ficha como está ahora. Si no se puede leer y viene la captación, alcanza con lo que se sabe de ella (para una baja) */
  async function edNuevo(tid, p) {
    var j = null, b, M = window.ASE_MODE; try { j = await fichaTk(tid, true); } catch (e) { if (!p) throw e; }
    if (j) b = edDe(j); else b = { est: p.estado === 'baja' ? 4 : 2, ops: edOpsDe(p), dir: edDirDe(p.dir || p.titulo), zona: p.loc ? { id: 0, n: p.loc, sub: '' } : null, sup: {}, tags: [], titulo: p.titulo || '', fotos: p.foto ? [{ id: 'k0', u: p.foto, th: p.foto, pl: 0 }] : [], ase: capAse(p) || '' };
    var id = gNewId('cargas'), c = JSON.parse(JSON.stringify(b));
    Object.keys(CARV).forEach(function (k) { delete CARV[k]; }); G.cargas = G.cargas.filter(function (x) { return !x.virt; });
    Object.assign(c, { ed: +tid, ref: (j && j.reference_code) || (p && p.ref) || '', mod: (j && j.deleted_at) || '', url: (j && j.public_url) || (p && p.url) || '', ase: M ? M.asesorId : b.ase, estado: 'borrador', creado: new Date().toISOString(), creadoPor: meNameSafe(), docs: [], obs: [], prop: {}, b: b });
    if (M) c.b.ase = c.ase; c.virt = 1; c.id = id; CARV[id] = c; G.cargas = G.cargas.concat([c]); return c;
  }
  /* la oficina pasa una propiedad a otro asesor: el cambio para Tokko queda hecho, sin abrir la ficha. Si alguien ya la estaba cambiando, no se toca */
  async function edPasaAse(p, a) {
    if (!edPaseOn() || edAbierto(p.tid)) return '';
    try {
      var c = await edNuevo(p.tid); await carSet(c, { ase: a }); c = gGet('cargas', c.id) || c; if (!edDif(c.b, c).some(function (x) { return x.k === 'ase'; })) { gDel('cargas', c.id); return ''; }
      var t = new Date().toISOString(); await carSet(c, { estado: 'aprobada', aprT: t, aprPor: meName(), tkMal: [], choque: null, res: edResumen(c, 8) }); try { tkEmpuja(); } catch (e) {} return c.id;
    } catch (e) { return ''; }
  }
  function edOpsDe(p) { var o = { v: { on: false, p: null, m: 'U$S' }, a: { on: false, p: null, m: '$' } }; ((p || {}).ops || []).forEach(function (x) { var k = /alquiler/i.test(x.op) ? 'a' : /venta/i.test(x.op) ? 'v' : ''; if (k) o[k] = { on: true, p: +x.precio || null, m: x.mon || o[k].m }; }); return o; }
  async function edAbrir(tid, tab) {
    var ya = edAbierto(tid); if (ya) { carAbrir(ya.id, tab || (ya.estado === 'borrador' ? 'dat' : 'env')); return; }
    var fin = tasBusy('Trayendo la ficha de Tokko…'), c; try { c = await edNuevo(tid); } catch (e) { fin(); toast(e.message || 'No se pudo leer la ficha.', { kind: 'error' }); return; }
    fin(); carAbrir(c.id, tab || 'dat');
  }
  /* mientras no se toca nada, el cambio vive solo en esta pantalla; las actualizaciones de la base no lo pisan */
  function carVirt() { Object.keys(CARV).forEach(function (id) { if (!gGet('cargas', id)) G.cargas.push(CARV[id]); }); }
  gRefresh = (function (o) { return function () { carVirt(); return o.apply(this, arguments); }; })(gRefresh);
  carSet = (function (o) { return function (c, f) {
    var v = c && CARV[c.id]; if (!v) return o.apply(this, arguments);
    delete CARV[c.id]; v = Object.assign({}, v, f); delete v.virt; return gSet('cargas', c.id, v);
  }; })(carSet);
  /* si quedó igual que en Tokko, no se deja nada guardado */
  function edSuelta(id) { var c = gGet('cargas', id); if (!c || !c.ed || c.estado !== 'borrador') return; if (c.virt) { delete CARV[id]; G.cargas = G.cargas.filter(function (x) { return x.id !== id; }); return; } if (!edDif(c.b, c).length && !c.com && !carUp[id]) gDel('cargas', id); }
  carVolver = (function (o) { return function () { var id = gOpen && gOpen.t === 'car' ? gOpen.id : ''; var r = o.apply(this, arguments); if (id) edSuelta(id); return r; }; })(carVolver);
  closePanels = (function (o) { return function () { var id = gOpen && gOpen.t === 'car' ? gOpen.id : ''; var r = o.apply(this, arguments); if (id) edSuelta(id); return r; }; })(closePanels);

  /* ----- pantalla ----- */
  function edPasos(c) { return [['dat', 'Precio y datos'], ['car', 'Características'], ['txt', 'Descripción'], ['fot', 'Fotos'], ['doc', 'Papeles'], ['env', window.ASE_MODE && !edPideOk(c) ? 'Qué cambia' : 'Revisar']]; }
  function edTitulo(c) { return dirCorta(carDir(c.b && c.b.dir ? c.b : c)) || 'Propiedad ' + c.ed; }
  function edEstado(c, ro, ofi) {
    var b = c.b || {}, e = +c.est, m = c.estM || {}, be = +b.est;
    if (!ofi) {   /* el asesor: cómo está y una sola acción */
      var acc = ro ? null : e !== be ? el('button', { type: 'button', class: 'btn sm-btn', text: 'Dejarla como está', onclick: function () { carSet(c, { est: be, estM: null }); carFill(); } })
        : be === 2 || be === 3 ? el('span', { class: 'row-wrap' }, be === 2 && capPorTid(c.ed) ? el('button', { type: 'button', class: 'btn sm-btn', text: 'Reservar', onclick: function () { rsvForm(capPorTid(c.ed)); } }) : null, el('button', { type: 'button', class: 'btn sm-btn', text: 'Dar de baja', onclick: function () { edBaja({ tid: c.ed }, c); } })) : be === 1 ? el('button', { type: 'button', class: 'btn sm-btn', text: 'Pedir que la publiquen', onclick: function () { aprPide(c.ed); } }) : be === 4 ? el('button', { type: 'button', class: 'btn sm-btn', text: 'Volver a publicar', onclick: function () { edVuelve({ tid: c.ed }, c); } }) : null;
      return sect('Estado', [el('div', { class: 'ed-es' }, el('div', {}, el('b', { text: (c.estM || {}).m === 'reserva' && e !== 2 ? 'Reservada' : e === 4 && be !== 4 ? 'Se da de baja' : e === 2 && be !== 2 ? (be === 1 ? 'Se publica' : 'Se vuelve a publicar') : ['', 'En tasación', 'Publicada', 'Reservada', 'No disponible'][be] || 'Sin dato' }), el('span', { class: 'sm', text: e === 4 && be !== 4 ? edMotivo(c) : e === 2 && be !== 2 ? 'Cuando la oficina lo apruebe.' : be === 1 ? 'La oficina todavía no la publicó.' : be === 3 ? 'La reserva la maneja la oficina.' : be === 4 ? 'No se muestra en los portales.' : 'Se ve en la web y en los portales elegidos.' })), acc)]);
    }
    var ops = [2, 1, 4], ta = el('textarea', { rows: 2, disabled: ro || null, placeholder: 'Ej.: decidió esperar al año que viene' }); ta.value = m.x || ''; if (ops.indexOf(be) < 0 && be) ops.unshift(be);
    ta.addEventListener('change', function () { carSet(c, { estM: Object.assign({}, (gGet('cargas', c.id) || c).estM || {}, { x: ta.value.trim() }) }).then(function () { edPie(gGet('cargas', c.id)); }); });
    return sect('Estado', [el('div', { class: 'onb-chips', role: 'group', 'aria-label': 'Estado en Tokko' }, ops.map(function (x) { return el('button', { type: 'button', class: 'chip' + (e === x ? ' on' : ''), 'aria-pressed': String(e === x), disabled: ro || null, text: ED_EST[x], onclick: function () { carSet(c, x === 4 && be !== 4 ? { est: 4, estM: Object.assign({}, m) } : { est: x, estM: null }); carFill(); } }); })),
      e === 1 && be === 2 ? el('p', { class: 'sm', text: 'Deja de publicarse en los portales y en la web.' }) : null,
      e === 2 && be !== 2 ? el('p', { class: 'sm', text: be === 1 ? 'Sale en los portales y en la web.' : 'Vuelve a salir en los portales y en la web.' }) : null,
      e === 4 && be !== 4 ? el('div', { class: 'grid' }, fld('Motivo', cSel([['', 'Elegí…']].concat(edMotivos(b.ops)), m.m || '', ro, function (v) { var x = edMotivos(b.ops).filter(function (y) { return y[0] === v; })[0]; carSet(c, { estM: Object.assign({}, (gGet('cargas', c.id) || c).estM || {}, { m: v, r: x ? x[2] : '' }) }).then(function () { carFill(); }); })), fld(m.m === 'otra' ? 'Detalle' : 'Detalle (opcional)', ta, null, 'full')) : null,
      el('p', { class: 'sm' }, 'Si se reservó, ', capPorTid(c.ed) ? el('button', { type: 'button', class: 'linkish', text: 'cargá la reserva', onclick: function () { rsvCarga(capPorTid(c.ed)); } }) : 'cargá la reserva en Reservas', ': pasa a reservada y sale de los portales sola. Cuando se cierra la operación, cuenta como vendida o alquilada por nosotros.')]);
  }
  /* ----- dar de baja y volver a publicar, en un paso ----- */
  function edDirCorta(p, c) { return c ? edTitulo(c) : dirCorta(p.dir || p.titulo) || 'la propiedad'; }
  async function edBaja(p, c0) {
    var M = !!window.ASE_MODE, ya = c0 && !c0.virt ? c0 : edAbierto(p.tid); if (ya && edPasando(ya)) { toast('Se está pasando un cambio de esta propiedad a Tokko. Probá de nuevo en un momento.'); return; }
    var o = c0 ? (c0.b || {}).ops : edOpsDe(p), al = !!((o || {}).a || {}).on, ve = !!((o || {}).v || {}).on, L = edMotivos(o).concat([['nos', 'La ' + (ve && al ? 'vendimos o alquilamos' : al ? 'alquilamos' : 'vendimos') + ' nosotros', '']]), sel = '';
    var ta = el('textarea', { rows: 2 }), lb = el('span', { text: 'Detalle (opcional)' }), cp = el('label', { class: 'field', hidden: true }, lb, ta), av = el('p', { class: 'hint', hidden: true, text: M ? 'En ese caso tocá «Avisar», en «Reserva»: sale de los portales y la oficina la cierra con los datos de la operación.' : 'En ese caso cargá la reserva: sale de los portales sola y queda como vendida o alquilada al cerrar la operación.' });
    var ok = el('button', { type: 'button', class: 'btn primary', disabled: true, text: 'Dar de baja', onclick: function () { closeModal({ m: sel, x: ta.value.trim() }); } });
    function pinta() { var nos = sel === 'nos'; av.hidden = !nos; cp.hidden = nos || !sel; lb.textContent = sel === 'otra' ? 'Contá el motivo' : 'Detalle (opcional)'; ok.disabled = !sel || nos || (sel === 'otra' && !ta.value.trim()); }
    ta.addEventListener('input', pinta);
    var v = await showModal('Dar de baja ' + edDirCorta(p, c0), el('div', { class: 'ed-baja' }, el('p', { class: 'sm', text: 'Deja de verse en los portales y en la web. La ficha queda guardada, así que se puede volver a publicar.' }), el('div', { class: 'ed-mot', role: 'radiogroup', 'aria-label': 'Motivo' }, L.map(function (x) { var i = el('input', { type: 'radio', name: 'edmot', value: x[0] }); i.addEventListener('change', function () { sel = x[0]; pinta(); if (sel === 'otra') ta.focus(); }); return el('label', { class: 'check' }, i, el('span', { text: x[1] })); })), cp, av), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), ok]);
    if (!v) return; var x = L.filter(function (y) { return y[0] === v.m; })[0], fin = tasBusy('Guardando…');
    try { var c = c0 || ya || await edNuevo(p.tid, p); if (+(c.b || {}).est === 4) { fin(); toast('Ya figura como no disponible en Tokko.'); return; } await carSet(c, { est: 4, estM: { m: v.m, r: x[2], x: v.x } }); fin(); await edGuarda(gGet('cargas', c.id) || c); } catch (e) { fin(); toast(e.message || 'No se pudo guardar.', { kind: 'error' }); }
  }
  async function edVuelve(p, c0, porque) {
    var ya = c0 && !c0.virt ? c0 : edAbierto(p.tid); if (ya && !c0) { carAbrir(ya.id, 'env'); return; }
    var inp = el('input', { type: 'file', accept: 'application/pdf,image/*', multiple: true, hidden: true }), nom = el('span', { class: 'sm', text: 'Si la autorización venció, sumá la nueva.' }), ta = el('textarea', { rows: 2, placeholder: 'Ej.: el dueño quiere retomar la venta al mismo precio' }); ta.value = porque || '';
    inp.addEventListener('change', function () { var n = (inp.files || []).length; nom.textContent = n ? (n === 1 ? inp.files[0].name : n + ' archivos') : 'Si la autorización venció, sumá la nueva.'; });
    var v = await showModal('Volver a publicar ' + edDirCorta(p, c0), el('div', { class: 'ed-baja' }, el('p', { class: 'sm', text: 'La oficina la revisa y la vuelve a publicar.' }), el('div', { class: 'field' }, el('span', { text: 'Autorización (PDF o foto)' }), el('span', { class: 'row-wrap' }, el('button', { type: 'button', class: 'btn sm-btn', text: 'Elegir archivo', onclick: function () { inp.click(); } }), nom), inp), el('label', { class: 'field' }, el('span', { text: 'Comentario (opcional)' }), ta)), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Pedir a la oficina', onclick: function () { closeModal({ x: ta.value.trim(), f: Array.prototype.slice.call(inp.files || []) }); } })]);
    if (!v) return; var fin = tasBusy(v.f.length ? 'Subiendo…' : 'Guardando…');
    try {
      var c = c0 || await edNuevo(p.tid, p); if (+(c.b || {}).est === 2) { fin(); toast('Ya está publicada en Tokko.'); return; }
      await carSet(c, { est: 2, estM: null, com: v.x }); if (v.f.length) { var h = edPapeles(c), L = []; await legLee(h, 1); for (var i = 0; i < v.f.length; i++) L.push(await pplSube(h, 'aut', v.f[i])); colaPon({ k: 'leg', id: h.k }); if (pplIA()) pplLee(h, L, { callado: 1 }); }
      fin(); await edGuarda(gGet('cargas', c.id) || c);
    } catch (e) { fin(); toast(e.message || 'No se pudo enviar.', { kind: 'error' }); }
  }
  /* los papeles de una que ya está en Tokko: quedan acá, en la carpeta de la propiedad, y no son parte del cambio */
  function edPapeles(c) { var p = capPorTid(c.ed), b = c.b || {}; return pplProp(c.ed, { dir: edTitulo(c), ase: window.ASE_MODE ? window.ASE_MODE.asesorId : (p && capAse(p)) || c.ase || b.ase || '', alq: !((b.ops || {}).v || {}).on }); }
  function edDocs(c, ro, ofi, pon) {
    var k = el('div', { class: 'car-sec' }); k.append(sect('Papeles de la propiedad', [el('p', { class: 'sm', text: 'Se guardan al subirlos: no hace falta guardar el cambio.' }), pplAsync(edPapeles(c), {})]));
    if (ofi && c.b && c.b.nota != null) { var ta = el('textarea', { rows: 4, disabled: ro || null }); ta.value = c.nota || ''; ta.addEventListener('change', function () { pon('nota')(ta.value.trim()); }); k.append(sect('Notas internas de Tokko', [el('p', { class: 'sm', text: 'No se publican y el asesor no las ve acá.' }), ta])); }
    return k;
  }
  /* fotos que ya están en Tokko y se van a sacar */
  function edSacadas(c, ro) {
    var S = edFotoOps(c, c.b || {}).borra; if (!S.length) return null;
    return sect(S.length === 1 ? 'Se va a sacar 1 foto' : 'Se van a sacar ' + S.length + ' fotos', [el('p', { class: 'sm', text: (S.length === 1 ? 'Se borra' : 'Se borran') + ' de la ficha al guardar.' }), el('div', { class: 'car-tira ed-sac' }, S.map(function (f) { return el('button', { type: 'button', disabled: ro || null, title: 'Volver a ponerla', 'aria-label': 'Volver a poner esta foto', onclick: function () { var cur = gGet('cargas', c.id), L = (cur.fotos || []).slice(), i = (c.b.fotos || []).map(function (x) { return x.u; }).indexOf(f.u); L.splice(Math.min(i, L.length), 0, f); carSet(c, { fotos: L }).then(function () { carFill(); }); } }, carImg(f), el('span', { text: 'Volver a poner' })); }))]);
  }
  /* de a una: vuelve a como estaba en Tokko */
  function edQuita(c, x) {
    var b = c.b || {}, f = {}, r = ED_RUTA[x.k];
    if (r && r.indexOf('.') > 0) { f.sup = Object.assign({}, c.sup || {}); f.sup[r.slice(4)] = (b.sup || {})[r.slice(4)] == null ? null : b.sup[r.slice(4)]; } else if (r) f[r] = b[r] == null ? null : b[r];
    else if (/^op/.test(x.k)) { f.ops = Object.assign({}, c.ops || {}); f.ops[x.k.slice(2)] = (b.ops || {})[x.k.slice(2)]; }
    else if (x.k === 'est') { f.est = b.est; f.estM = null; } else if (x.k === 'dir') f.dir = Object.assign({}, b.dir || {}, { pub: (c.dir || {}).pub || '' }); else if (x.k === 'pub') f.dir = Object.assign({}, c.dir || {}, { pub: (b.dir || {}).pub || '' });
    else if (x.k === 'fotos') { edBorraArch({ fotos: c.fotos }); f.fotos = b.fotos || []; } else f[x.k] = b[x.k] == null ? '' : b[x.k];
    return carSet(c, JSON.parse(JSON.stringify(f)));
  }
  /* lo que se subió acá para este cambio (las fotos de Tokko no están guardadas en la plataforma) */
  function edBorraArch(c) { (c.fotos || []).forEach(function (x) { if (x.viejo) carBorrar({ id: x.viejo, n: x.n }); else if (!x.u) carBorrar(x); }); }
  var ED_F = {};   /* cómo está ahora en Tokko cada propiedad con un cambio abierto (solo la oficina) */
  function edFresco(c, ya) {
    var x = ED_F[c.id]; if (window.ASE_MODE || c.estado === 'tokko' || (x && !ya && Date.now() - x.t < 6e4)) return Promise.resolve(x && x.cur);
    ED_F[c.id] = { t: Date.now(), cur: x && x.cur }; return fichaTk(c.ed, true).then(function (j) { ED_F[c.id] = { t: Date.now(), cur: edDe(j), j: j }; return ED_F[c.id].cur; });
  }
  function edFila(c, x, ro) {
    var cu, TX = x.k === 'desc' || x.k === 'nota';
    if (x.k === 'tags') cu = el('div', { class: 'ed-tg' }, x.d ? x.d.split(', ').map(function (t) { return el('span', { class: 'mas', text: '+ ' + t }); }) : null, x.a ? x.a.split(', ').map(function (t) { return el('span', { class: 'men', text: '− ' + t }); }) : null);
    else if (TX) cu = el('details', { class: 'ed-tx' }, el('summary', {}, el('span', { text: String(x.d).replace(/\s+/g, ' ').slice(0, 130) + (x.d.length > 130 ? '…' : '') }), el('span', { class: 'ed-lk', text: 'Ver entera y cómo estaba' })), el('div', { class: 'ed-dos' }, el('div', {}, el('b', { class: 'sm', text: 'Queda así' }), el('p', { text: x.d })), el('div', {}, el('b', { class: 'sm', text: 'Estaba así' }), el('p', { text: x.a }))));
    else if (x.k === 'fotos') cu = el('div', { class: 'ed-fo' }, el('span', { text: x.d.charAt(0).toUpperCase() + x.d.slice(1) }), x.f && x.f.nue.length ? el('div', { class: 'car-tira' }, x.f.nue.slice(0, 12).map(function (f) { return el('button', { type: 'button', 'aria-label': 'Ver foto nueva', onclick: function () { carVerFoto(c, (c.fotos || []).indexOf(f)); } }, carImg(f)); })) : null, x.f && x.f.borra.length ? el('div', { class: 'car-tira ed-sac' }, x.f.borra.slice(0, 12).map(function (f) { return el('span', { title: 'Se saca' }, carImg(f)); })) : null);
    else cu = el('div', { class: 'ed-ad' }, el('span', { class: 'ed-a', text: x.a }), el('span', { class: 'ed-fl', 'aria-label': 'pasa a', text: '→' }), el('b', { text: x.d }), x.k === 'est' && +c.est === 4 && edMotivo(c) ? el('span', { class: 'sm', text: edComent(c) }) : null);
    return el('div', { class: 'ed-r' + (x.ya ? ' ya' : '') }, el('span', { class: 'ed-n', text: x.n }), el('div', { class: 'ed-c' }, cu, x.ya && c.estado !== 'tokko' ? el('span', { class: 'sm ok-t', text: 'Ya está así en Tokko' }) : null, x.cho ? el('span', { class: 'sm warn', text: 'Ojo: en Tokko cambió después de este pedido. Ahora dice «' + String(x.cho).slice(0, 90) + '».' }) : null, x.p ? el('span', { class: 'sm', text: 'En Tokko decía «' + String(x.p).slice(0, 300) + '».' }) : null), ro ? null : el('button', { type: 'button', class: 'car-dx', title: 'No cambiarlo', 'aria-label': 'No cambiar ' + x.n.toLowerCase(), text: '×', onclick: function () { edQuita(c, x).then(function () { carFill(); }); } }));
  }
  function edRevisar(c, F, ofi, ro, ir) {
    var k = el('div', { class: 'car-sec' }), est = c.estado || 'borrador', hecho = est === 'tokko', cp = capPorTid(c.ed) || {}, X = hecho && c.fotos ? c : c.b || {}, f0 = (X.fotos || c.fotos || [])[0], ff = ED_F[c.id], D = hecho && c.log ? c.log : ofi && ff && ff.cur ? edPend(c, ff.cur) : edDif(c.b, c), foto = (f0 && f0.th) || c.foto0 || cp.foto;
    if (ofi && !hecho && !(ff && Date.now() - ff.t < 6e4)) edFresco(c).then(function (cur) { if (cur && gOpen && gOpen.t === 'car' && gOpen.id === c.id && gOpen.tab === 'env' && !carEscribe()) carFill(); }, function () {});
    k.append(el('div', { class: 'car-ficha ed-ficha' }, foto ? el('div', { class: 'car-ff' }, el('img', { src: foto, alt: '', referrerpolicy: 'no-referrer' })) : el('div', { class: 'car-ff ph' }, icon('home', 30)), el('div', {}, el('span', { class: 'sm', text: [hecho && c.ops ? carOpTxt(c) : capPrecioTxt({ ops: cp.ops || [] }), ED_EST[X.est]].filter(Boolean).join(' · ') }), el('h3', { text: X.titulo || cp.titulo || edTitulo(c) }), el('p', { class: 'sm', text: [edTitulo(c), ((c.b || {}).zona || {}).n || cp.loc].filter(Boolean).join(', ') }), el('span', { class: 'row-wrap' }, ofi ? el('a', { class: 'sm', href: 'https://www.tokkobroker.com/property/' + c.ed + '/', target: '_blank', rel: 'noopener', text: 'Ficha en Tokko ↗' }) : null, c.url || cp.url ? el('a', { class: 'sm', href: c.url || cp.url, target: '_blank', rel: 'noopener', text: 'Ver el aviso ↗' }) : null))));
    if (F.E.length && !hecho) k.append(sect('Falta completar', [el('ul', { class: 'car-falta e' }, F.E.map(function (x) { return el('li', {}, el('button', { type: 'button', class: 'linkbtn', text: x[1], onclick: function () { ir(x[0]); } })); }))]));
    if (hecho) k.append(el('div', { class: 'tk-act' }, el('div', {}, el('b', { text: 'Ya está en Tokko' }), el('span', { class: 'sm', text: [c.tkPor ? 'Lo pasó ' + c.tkPor : '', c.tkT ? dmy(c.tkT) : ''].filter(Boolean).join(' · ') }), (c.tkMal || []).length ? el('span', { class: 'sm warn', text: 'Quedó para completar a mano: ' + c.tkMal.join(', ') }) : null)));
    k.append(sect(hecho ? 'Lo que cambió' : D.length ? 'Lo que cambia' : 'Todavía no cambiaste nada', [D.length ? el('div', { class: 'ed-l' }, D.map(function (x) { return edFila(c, x, ro || hecho || (x.k === 'total_surface' && !(c.sup || {}).tot)); })) : el('p', { class: 'sm', text: 'Elegí arriba qué querés cambiar. Acá ves cómo estaba y cómo queda.' }), D.length && !hecho ? el('p', { class: 'sm', text: 'El resto de la ficha queda como está.' }) : null]));
    if (!hecho && (window.ASE_MODE ? !ro && edPideOk(c) : c.com)) {
      if (window.ASE_MODE) { var ta = el('textarea', { rows: 2, placeholder: 'Opcional. Ej.: lo hablé hoy con el dueño' }); ta.value = c.com || ''; ta.addEventListener('change', function () { carSet(c, { com: ta.value.trim() }); }); k.append(sect('Comentario para la oficina', [ta])); }
      else k.append(sect('Comentario de ' + (c.ase ? aseName(c.ase) : 'quien lo pidió'), [el('p', { text: c.com })]));
    }
    if (ofi && !hecho && edPideOk(c)) k.append(sect('Papeles de la propiedad', [pplAsync(edPapeles(c), {})]));
    if (est === 'aprobada' && (c.tkMal || []).length) k.append(el('div', { class: 'banner-lite warn' }, el('div', {}, el('b', { text: 'Quedó algo sin pasar' }), el('p', { text: c.tkMal.join(', ') + '. Volvé a pasarlo o cambialo a mano en la ficha.' }))));
    if (window.ASE_MODE && est !== 'borrador' && est !== 'observada' && !hecho) k.append(el('p', { class: 'hint', text: est === 'revision' ? 'La oficina ya lo tiene para aprobar.' : 'Guardado, en camino a Tokko. Te avisamos acá cuando esté.' }));
    if (!window.ASE_MODE && est === 'aprobada') k.append(el('p', { class: 'hint', text: (c.sinOk ? 'Lo cambió ' + (c.ase ? aseName(c.ase) : 'el asesor') + (c.envT ? ' ' + ago(c.envT) : '') + '. ' : '') + (!edListo(c) ? 'Hacelo en la ficha de Tokko y tocá «Ya lo cambié en Tokko»: se controla solo que haya quedado igual.' : robVa(c) ? 'Pasa solo a Tokko en un minuto.' : gConf.tkSolo ? 'Se pasa solo mientras haya una computadora de la oficina con Tokko abierto y el favorito en marcha.' : 'Falta pasarlo a Tokko: con el botón, o a mano en la ficha.') }));
    var obA = (c.obs || []).slice(0, c.estado === 'observada' ? -1 : undefined); if (obA.length) k.append(sect(c.estado === 'observada' ? 'Observaciones anteriores' : 'Observaciones', [el('div', { class: 'g-links' }, obA.reverse().map(function (o) { return el('div', { class: 'car-ob' }, el('p', { text: o.x }), el('span', { class: 'sm', text: [o.por, dmy(o.t)].filter(Boolean).join(' · ') })); }))]));
    return k;
  }
  /* guardar: el asesor cambia y da de baja sin pedir permiso; solo volver a publicar pasa por la oficina */
  async function edGuarda(c) {
    c = gGet('cargas', c.id) || c; var M = !!window.ASE_MODE, F = edFalta(c).E, D = edDif(c.b, c), ahora = new Date().toISOString(); if (!D.length) return;
    if (F.length) { gOpen.tab = F[0][0]; carFill(); toast(F[0][1] + '.', { kind: 'error' }); return; }
    var sac = c.estado === 'aprobada' || c.estado === 'revision' ? 0 : edFotoOps(c, c.b || {}).borra.length; if (sac && !(await confirmBox(sac === 1 ? '¿Sacar 1 foto de la ficha?' : '¿Sacar ' + sac + ' fotos de la ficha?', 'Se borran de Tokko y no se pueden recuperar desde acá.', 'Guardar igual', false))) return;
    if (!M) return edPasa(c);
    var pide = edPideOk(c), f = { estado: pide ? 'revision' : 'aprobada', envT: ahora, aprT: pide ? '' : ahora, aprPor: pide ? '' : meNameSafe(), sinOk: pide ? 0 : 1, tkMal: [], choque: null, res: edResumen(c, 8) };
    var fin = tasBusy('Guardando…'), r = await edPone(c, f); if (r === 'no' && !pide) { pide = true; Object.assign(f, { estado: 'revision', sinOk: 0, aprT: '', aprPor: '' }); r = await edPone(c, f); } fin();   /* si la base no lo acepta directo, queda para la oficina */
    if (r === 'no') { toast('No se pudo guardar. Probá de nuevo en un momento.', { kind: 'error' }); return; }
    toast(pide ? (edPideOk(c) ? 'Enviado a la oficina. Te avisamos acá cuando esté publicada.' : 'Quedó en la oficina para que lo apruebe. Te avisamos acá.') : +c.est === 4 && +(c.b || {}).est !== 4 ? 'Listo. La oficina ya tiene el aviso y sale de los portales en un rato.' : 'Guardado. Te avisamos acá cuando esté en Tokko.'); carVolver();
  }
  /* escribe y avisa si la base lo rechazó. Sin conexión queda anotado y sale solo cuando vuelve */
  function edPone(c, f) {
    var db = tfDb(), v = Object.assign({}, gGet('cargas', c.id) || c, f); delete v.virt; delete v.id; v.actualizado = new Date().toISOString(); if (!db) return carSet(c, f).then(function () { return 'si'; });
    var p = db.collection('cargas').doc(c.id).set(JSON.parse(JSON.stringify(v))).then(function () { delete CARV[c.id]; v.id = c.id; G.cargas = G.cargas.filter(function (x) { return x.id !== c.id; }).concat([v]); return 'si'; }, function () { return 'no'; });
    return Promise.race([p, new Promise(function (ok) { setTimeout(function () { ok('tarda'); }, 9000); })]);
  }
  /* la oficina: aprueba y lo pasa. Mientras el pase no esté habilitado, se hace a mano en la ficha y se controla solo */
  async function edPasa(c) {
    var F = { estado: 'aprobada', aprT: new Date().toISOString(), tkMal: [], choque: null }; if (!c.sinOk) F.aprPor = meName();
    if (!edListo(c)) { await carSet(c, F); carFill(); toast('Guardado. Hacelo en la ficha de Tokko y después tocá «Ya lo cambié en Tokko».'); return; }
    var fin = tasBusy('Mirando cómo está ahora en Tokko…'), cur = null; try { cur = await edFresco(c, true); } catch (e) {} fin(); c = gGet('cargas', c.id) || c;
    var ch = cur && !c.sinOk ? edPend(c, cur).filter(function (x) { return x.cho; }) : [];
    if (ch.length && !(await confirmBox('En Tokko cambió algo después de este pedido', ch.map(function (x) { return x.n + ': ahora dice «' + String(x.cho).slice(0, 80) + '» y pasaría a «' + String(x.d).slice(0, 80) + '».'; }).join(' '), 'Pasar igual', false))) { carFill(); return; }
    await carSet(c, Object.assign(F, { igual: ch.length > 0 })); carFill(); tkPasaYa('cambio', c.id);
  }
  /* barra de abajo, siempre a la vista: cuántos cambios hay y el paso que sigue */
  function edBarra(c, tab) {
    var D = edDif(c.b, c), F = edFalta(c), n = D.length, est = c.estado || 'borrador', M = !!window.ASE_MODE, N = [], no = F.E.length || !n || carUp[c.id] ? true : null;
    function b(cls, t, fn, dis, ti) { return el('button', { type: 'button', class: 'btn ' + cls, text: t, disabled: dis || null, title: ti || null, onclick: fn }); }
    function ver() { return tab !== 'env' && n ? b('', 'Ver qué cambia', function () { gOpen.tab = 'env'; carFill(); try { $('#gpBody').scrollTop = 0; if (M) window.scrollTo(0, 0); } catch (e) {} }) : null; }
    if (est === 'tokko') { if (!M) N.push(b('ghost', 'Quitar de la lista', function () { carEliminar(c); })); return N; }
    var g = n ? 'Guardar ' + (n === 1 ? 'el cambio' : 'los ' + n + ' cambios') : 'Todavía no cambiaste nada';
    if (M) {
      if (!aseLive()) return N;
      if (est === 'aprobada') { N.push(edPasando(c) ? b('', 'Se está pasando a Tokko…', null, true) : b('', 'Modificar', function () { carSet(c, { estado: 'borrador', aprT: '' }).then(function () { gOpen.tab = 'dat'; carFill(); toast('Cuando termines, volvé a guardar.'); }); })); return N; }
      if (est === 'revision') { N.push(b('', 'Retirar el pedido', function () { carSet(c, { estado: 'borrador' }).then(function () { carFill(); toast('Listo. La oficina ya no lo ve.'); }); })); return N; }
      N.push(b('primary', n && edPideOk(c) ? (c.estado === 'observada' ? 'Volver a enviar' : 'Pedir a la oficina') : g, function () { edGuarda(c); }, !n || carUp[c.id], carUp[c.id] ? 'Esperá a que terminen de subir los archivos' : ''), ver());
      if (n && tab === 'env') N.push(b('ghost', 'Descartar', function () { edDescarta(c); }));
      return N.filter(Boolean);
    }
    if (est === 'aprobada' && (edPasando(c) || (robVa(c) && edListo(c) && !c.choque && !robMira(c)))) { N.push(b('primary', edPasando(c) ? 'Pasándolo a Tokko…' : 'En camino a Tokko…', null, true)); return N; }
    if (est !== 'aprobada') N.push(b('primary', est === 'revision' ? (edPideOk(c) ? 'Aprobar y publicar' : n === 1 ? 'Aprobar el cambio' : 'Aprobar los ' + n + ' cambios') : g, function () { edGuarda(c); }, est === 'revision' ? no : !n || carUp[c.id]), ver());
    else {
      if (edListo(c)) N.push(b('primary', 'Pasar a Tokko', function () { edGuarda(c); }, no)); else N.push(el('a', { class: 'btn primary', href: 'https://www.tokkobroker.com/property/' + c.ed + '/', target: '_blank', rel: 'noopener', text: 'Abrir la ficha ↗' }));
      N.push(b('', 'Ya lo cambié en Tokko', function () { edAMano(c); }));
    }
    if ((est === 'revision' || est === 'aprobada') && c.envT) N.push(b('', 'Pedir una corrección', function () { carDevolver(c); }));
    if (n) N.push(b('ghost danger', 'Descartar', function () { edDescarta(c); }));
    return N.filter(Boolean);
  }
  function edPie(c) {
    if (!c || !gOpen || gOpen.t !== 'car' || gOpen.id !== c.id) return; var N = edBarra(c, gOpen.tab);
    if (!window.ASE_MODE) { gFoot(N); return; } gFoot([]); var p = $('#gpBody .ed-pie'); if (p) p.replaceChildren.apply(p, N);
  }
  async function edDescarta(c) {
    if (c.virt) { carVolver(); return; }
    if (!(await confirmBox('¿Descartar este cambio?', 'La propiedad queda como está en Tokko.', 'Descartar', true))) return;
    edBorraArch(c); gDel('cargas', c.id); carVolver(); toast('Cambio descartado.');
  }
  /* lo cambiaron a mano en Tokko: se controla con la conexión antes de darlo por hecho */
  async function edAMano(c) {
    var fin = tasBusy('Mirando la ficha en Tokko…'), cur; try { cur = await edFresco(c, true); } catch (e) { fin(); toast(e.message, { kind: 'error' }); return; }
    fin(); var F = edPend(c, cur).filter(function (x) { return !x.ya && !ED_SV[x.k]; });
    if (F.length && !(await confirmBox('En Tokko todavía no está todo', 'Falta: ' + F.map(function (x) { return x.n.toLowerCase(); }).join(', ') + '. Si lo acabás de guardar, esperá un minuto y probá de nuevo.', 'Darlo por hecho igual', false))) { carFill(); return; }
    await edHecho(c, F.map(function (x) { return x.n; }), ED_F[c.id] && ED_F[c.id].j); toast('Listo. El cambio quedó cerrado.'); carFill();
  }
  function edLog(c) { return edDif(c.b, c).map(function (x) { var o = { k: x.k, s: x.s, n: x.n, a: String(x.a).slice(0, 9000), d: String(x.d).slice(0, 9000) }; if ((c.pis || {})[x.k]) o.p = c.pis[x.k]; return o; }); }
  function edHecho(c, mal, j) {
    var cp = capPorTid(c.ed) || {}, ca = gGet('captaciones', 'tk' + c.ed), mf = ca && edMovF(ca, c); if (j) { try { capUna(j); } catch (e) {} if (c.ase && gConf.cargaAse) fichaCopia(j, c.ase); }
    if (mf && Object.keys(mf).length) gUpd('captaciones', 'tk' + c.ed, mf);
    return carSet(c, { estado: 'tokko', tkT: new Date().toISOString(), tkPor: meName(), tkOk: true, tkMal: (mal || []).slice(0, 30), pasa: null, choque: null, log: edLog(c), foto0: (((c.b || {}).fotos || [])[0] || {}).th || cp.foto || '' });
  }
  /* la copia que ve el asesor también: va sin los datos internos ni los del dueño, igual que la que hace la sincronización */
  var ED_FK = 'id reference_code status deleted_at address real_address fake_address floor apartment_door address_complement lot_number age room_amount suite_amount bathroom_amount toilet_amount parking_lot_amount floors_amount appartments_per_floor roofed_surface semiroofed_surface unroofed_surface total_surface surface front_measure depth_measure zonification expenses property_condition situation orientation disposition credit_eligible publication_title public_url'.split(' ');
  function fichaCopia(p, ase) {
    if (!gDb || !p || !p.id) return; var o = {}, z = p.location || {}, pr = p.producer || {}; ED_FK.forEach(function (k) { if (p[k] !== undefined && p[k] !== null && p[k] !== '') o[k] = p[k]; });
    o.description_only = p.description_only || p.rich_description || p.description || ''; o.type = { id: (p.type || {}).id }; o.location = { id: z.id, name: z.name || '', full_location: z.full_location || '' }; o.producer = { id: pr.id, name: pr.name || '' };
    o.operations = (p.operations || []).map(function (x) { return { operation_id: x.operation_id, operation_type: x.operation_type, prices: (x.prices || []).map(function (y) { return { currency: y.currency, price: y.price, is_promotional: !!y.is_promotional }; }) }; });
    o.tags = (p.tags || []).map(function (t) { return { id: t.id, name: t.name }; }); o.photos = (p.photos || []).map(function (f) { return { image: f.image || f.original, thumb: f.thumb, is_blueprint: !!f.is_blueprint, order: f.order }; });
    o.videos = (p.videos || []).map(function (v) { return { id: v.id, provider: v.provider, video_id: v.video_id, url: v.url || v.player_url || '' }; });
    try { gDb.collection('tkfichas').doc(String(p.id)).set({ ase: ase, t: new Date().toISOString(), st: +p.status || 0, j: JSON.stringify(o) }).catch(function () {}); } catch (e) {}
  }
  /* la captación se actualiza en el momento, sin esperar a la próxima sincronización */
  function capUna(j) {
    var p = tkSlim(j), id = 'tk' + p.tid, ex = gGet('captaciones', id), hoy = todayStr(), f = {}; if (!ex) return;
    if (+p.st === 2) { if (ex.estado === 'baja') { f.estado = 'activa'; f.baja = ''; } if (capOpsKey(ex.ops) !== capOpsKey(p.ops)) { f.ops = p.ops; f.precios = (ex.precios || []).concat([{ f: hoy, ops: p.ops }]); } ['titulo', 'dir', 'loc', 'tipo', 'foto', 'fotos', 'antig', 'desc', 'sup', 'supCub', 'supTot', 'amb'].forEach(function (k) { if (p[k] !== undefined && JSON.stringify(p[k]) !== JSON.stringify(ex[k])) f[k] = p[k]; }); }
    else if (ex.estado !== 'baja') { f.estado = 'baja'; f.baja = hoy; }
    if (Object.keys(f).length) gUpd('captaciones', id, f);
  }

  /* ----- listas ----- */
  function edLista(aid) { return G.cargas.filter(function (c) { return c.ed && !c.virt && (!aid || c.ase === aid) && (c.estado !== 'borrador' || c.com || edDif(c.b, c).length); }).sort(function (a, b) { return String(a.tkT || a.actualizado || a.creado) < String(b.tkT || b.actualizado || b.creado) ? 1 : -1; }); }
  var ED_TAG = { borrador: ['warn', 'Sin guardar'], revision: ['soon', 'Para aprobar'], observada: ['warn', 'Con observaciones'], aprobada: ['soon', 'Para pasar a Tokko'], tokko: ['ok', 'Hecho'] };
  function edTagDe(c) { var M = window.ASE_MODE; return M && c.estado === 'revision' ? ['soon', 'En la oficina'] : c.estado === 'aprobada' && (M || (gConf.tkSolo && !(c.tkMal || []).length && !c.choque)) ? ['soon', 'En camino a Tokko'] : ED_TAG[c.estado] || ED_TAG.borrador; }
  function edCard(c, ofi) {
    var e = edTagDe(c), cp = capPorTid(c.ed) || {}, th = (((c.b || {}).fotos || [])[0] || {}).th || c.foto0 || cp.foto, ob = c.estado === 'observada' ? (c.obs || []).slice(-1)[0] : null;
    return el('div', { class: 'car-card' }, el('button', { type: 'button', class: 'car-cb', onclick: function () { carAbrir(c.id, 'env'); } },
      th ? el('span', { class: 'car-ci' }, el('img', { src: th, alt: '', referrerpolicy: 'no-referrer' })) : el('span', { class: 'car-ci ph' }, icon('home', 20)),
      el('span', { class: 'car-cm' }, el('b', { text: edTitulo(c) }), el('span', { class: 'ed-res', text: edResumen(c, 4) || 'Sin cambios' }), el('span', { class: 'sm', text: [ofi ? (c.ase ? aseName(c.ase) : 'Sin asesor') : '', c.creadoPor && ofi && (!c.ase || c.creadoPor !== aseName(c.ase)) ? 'lo cargó ' + c.creadoPor : '', c.tkT ? 'pasado ' + ago(c.tkT) : c.actualizado ? ago(c.actualizado) : ''].filter(Boolean).join(' · ') }), ob ? el('span', { class: 'sm warn', text: 'Observación: ' + ob.x }) : null, (c.tkMal || []).length ? el('span', { class: 'sm warn', text: 'Sin pasar: ' + c.tkMal.join(', ') }) : null, c.choque ? el('span', { class: 'sm warn', text: 'En Tokko cambió algo mientras tanto: revisalo.' }) : null),
      el('span', { class: 'car-ce' }, tag(e[0], e[1]))),
      ofi && c.estado === 'aprobada' && robVa(c) && edListo(c) && !c.choque ? (robMira(c) ? el('button', { type: 'button', class: 'btn primary sm-btn', text: 'Ver', onclick: function () { carAbrir(c.id, 'env'); } }) : null) : ofi && c.estado === 'aprobada' ? el('button', { type: 'button', class: 'btn primary sm-btn', text: edListo(c) ? 'Pasar a Tokko' : 'Ver qué cambiar', onclick: function () { if (edListo(c) && !c.choque) tkPasaYa('cambio', c.id, true); else carAbrir(c.id, 'env'); } }) : ofi && c.estado === 'revision' ? el('button', { type: 'button', class: 'btn primary sm-btn', text: 'Revisar', onclick: function () { carAbrir(c.id, 'env'); } }) : null);
  }
  /* elegir qué propiedad cambiar: por dirección entre las publicadas, o por número para las que no están publicadas */
  function edBuscador() {
    var inp = el('input', { type: 'text', placeholder: 'Dirección, asesor o número de Tokko', autocomplete: 'off', role: 'combobox', 'aria-expanded': 'false', 'aria-label': 'Propiedad para cambiar' }), box = el('div', { class: 'zt-list', hidden: true, role: 'listbox' }), R = [], sel = -1;
    function cerrar() { box.hidden = true; inp.setAttribute('aria-expanded', 'false'); sel = -1; }
    function ir(p) { cerrar(); inp.value = ''; edAbrir(p.tid); }
    function pintar() {
      var q = norm(inp.value), num = (/(\d{6,9})\/?$/.exec(inp.value.trim()) || [])[1]; if (q.length < 2) return cerrar();
      R = capUnicas(capAct()).filter(function (p) { return norm([p.dir, p.titulo, p.loc, p.ref, p.tid, aseName(capAse(p))].join(' ')).indexOf(q) >= 0; }).slice(0, 8).map(function (p) { return { tid: p.tid, n: dirCorta(p.dir || p.titulo), s: [p.loc, capPrecioTxt(p), aseName(capAse(p))].filter(Boolean).join(' · ') }; });
      if (num && !R.some(function (x) { return String(x.tid) === num; })) R.push({ tid: +num, n: 'Propiedad N.º ' + num, s: ED_EST[TKD.est[num]] ? ED_EST[TKD.est[num]] + ' en Tokko' : 'Buscarla en Tokko' });
      sel = R.length ? Math.max(0, Math.min(sel, R.length - 1)) : -1; inp.setAttribute('aria-expanded', 'true'); box.hidden = false;
      box.replaceChildren.apply(box, R.length ? R.map(function (x, i) { return el('button', { type: 'button', role: 'option', class: i === sel ? 'on' : '', 'aria-selected': String(i === sel), onmousedown: function (e) { e.preventDefault(); ir(x); } }, el('b', { text: x.n }), el('span', { class: 'sm', text: x.s })); }) : [el('p', { class: 'sm', text: 'No está entre las publicadas. Si está en tasación, reservada o no disponible, poné su número de Tokko.' })]);
    }
    inp.addEventListener('input', pintar); inp.addEventListener('focus', pintar); inp.addEventListener('blur', function () { setTimeout(cerrar, 150); });
    inp.addEventListener('keydown', function (e) { if (box.hidden) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : R.length - 1)) % (R.length || 1); pintar(); } else if (e.key === 'Enter') { e.preventDefault(); if (R[sel]) ir(R[sel]); } else if (e.key === 'Escape') cerrar(); });
    return el('div', { class: 'tk-act' }, el('div', {}, el('b', { text: 'Una que ya está publicada' }), el('span', { class: 'sm', text: 'Cambiale el precio, los textos, las fotos o el estado. Solo se toca lo que cambies.' })), el('span', { class: 'zt ed-bus' }, inp, box));
  }
  /* en cada captación publicada: «Cambiar» y, si hay un cambio en curso, cómo viene */
  capRow = (function (o) { return function (p) {
    var n = o.apply(this, arguments), M = !!window.ASE_MODE, baja = p.estado === 'baja';
    try {
      if (!+p.tid || !edPuede(p) || (baja && !M)) return n; var ab = edAbierto(p.tid), mn = n.querySelector('.g-cap-main'), v = Array.prototype.filter.call(n.children, function (x) { return x.matches('a.btn') || (x.tagName === 'SPAN' && !x.className); }).slice(-1)[0];
      function bt(t, ti, fn, cls) { return el('button', { type: 'button', class: 'btn sm-btn' + (cls || ''), text: t, title: ti, onclick: function (ev) { ev.stopPropagation(); fn(); } }); }
      function pone(L) { if (v) { var w = el('span', { class: 'ed-acts' }); v.replaceWith(w); w.append.apply(w, L); if (v.tagName === 'A') w.append(v); } else n.append(el('span', { class: 'ed-acts' }, L)); }
      if (ab && mn && (ab.estado !== 'borrador' || edDif(ab.b, ab).length)) mn.append(el('button', { type: 'button', class: 'ed-chip', onclick: function (ev) { ev.stopPropagation(); carAbrir(ab.id, 'env'); } }, icon('edit', 13), edTagDe(ab)[1] + ': ' + edResumen(ab, 2)));
      if (baja) { if (!ab && ['vendida', 'alquilada', 'reservada'].indexOf(capResultado(p)) < 0) pone([bt('Volver a publicar', 'La oficina la revisa y la vuelve a publicar', function () { edVuelve(p); })]); return n; }
      pone([bt('Cambiar', 'Cambiar el precio, los textos, las fotos o el estado', function () { edAbrir(p.tid); })].concat(M && !(ab && +ab.est === 4) ? [bt('Reservar', 'Sale de los portales y la oficina recibe el aviso', function () { rsvForm(p); }), bt('Dar de baja', 'Sacarla de los portales y de la web', function () { edBaja(p); }, ' ghost')] : []));
    } catch (e) { console.error(e); }
    return n;
  }; })(capRow);
  /* las del asesor que no están publicadas (en tasación o reservadas): Tokko no las informa como captación, así que salen de la copia de fichas */
  var EDO = { t: 0, L: null };
  function edOtras(aid) {
    if (EDO.L && EDO.a === aid && Date.now() - EDO.t < 3e5) return EDO.L; EDO.t = Date.now(); EDO.a = aid; var col = tfDb() && tfDb().collection('tkfichas'); if (!col) return Promise.resolve([]);
    EDO.L = Promise.all([1, 3].map(function (st) { return col.where('ase', '==', aid).where('st', '==', st).get().then(function (q) { return q.docs.map(function (d) { return tkJson((d.data() || {}).j); }); }, function () { return []; }); })).then(function (R) { return R[0].concat(R[1]).filter(function (j) { return j && j.id; }); }); return EDO.L;
  }
  function edOtraCard(j) {
    function va(f) { return function () { if (window.ASE_MODE && !aseLive()) toast('Esto lo hace el asesor desde su portal.'); else f(j.id); }; }   /* en la vista previa se mira, no se toca */
    var b = edDe(j), th = (b.fotos[0] || {}).th, ab = edAbierto(j.id), pr = [['v', ''], ['a', '']].map(function (x) { var y = b.ops[x[0]]; return y.on && +y.p ? money(+y.p, y.m) : ''; }).filter(Boolean).join(' · ');
    return el('div', { class: 'car-card' }, el('button', { type: 'button', class: 'car-cb', onclick: va(edAbrir) }, th ? el('span', { class: 'car-ci' }, el('img', { src: th, alt: '', referrerpolicy: 'no-referrer' })) : el('span', { class: 'car-ci ph' }, icon('home', 20)),
      el('span', { class: 'car-cm' }, el('b', { text: dirCorta(carDir(b)) || b.titulo || 'Propiedad ' + j.id }), el('span', { class: 'sm', text: [pr, carTipoN(b.tipo), (b.zona || {}).n].filter(Boolean).join(' · ') }), el('span', { class: 'sm', text: ab ? edTagDe(ab)[1] + ': ' + edResumen(ab, 2) : +j.status === 1 ? 'Todavía no está publicada.' : 'La reserva la maneja la oficina.' })), el('span', { class: 'car-ce' }, tag(+j.status === 1 ? 'soon' : 'ok', +j.status === 1 ? 'En tasación' : 'Reservada'))),
      ab ? null : +j.status === 1 && window.ASE_MODE ? el('span', { class: 'ed-acts' }, el('button', { type: 'button', class: 'btn sm-btn primary', text: 'Pedir que la publiquen', onclick: va(aprPide) }), el('button', { type: 'button', class: 'btn sm-btn', text: 'Cambiar', onclick: va(edAbrir) })) : el('button', { type: 'button', class: 'btn sm-btn', text: 'Cambiar', onclick: va(edAbrir) }));
  }
  function edOtrasSec(aid, pane) {
    var ya = {}; carDe(aid).forEach(function (c) { if (+c.tid) ya[c.tid] = 1; });
    edOtras(aid).then(function (L) { L = L.filter(function (j) { return !ya[j.id]; }); if (!L.length || !pane.isConnected || pane.querySelector('.ed-otras')) return; var a = pane.querySelector('.car-mias'), x = el('section', { class: 'g-sec ed-otras' }, el('h3', { class: 'g-sec-h', text: 'Sin publicar (' + L.length + ')' }), el('div', { class: 'car-list' }, L.map(edOtraCard))); if (a) a.after(x); else pane.append(x); });
  }
  /* cuando ya pasaron 3 días se libera el espacio: queda el registro de qué cambió */
  function edLimpia() {
    if (window.ASE_MODE || !gDb || !canGestion() || !gReady.cargas) return;
    G.cargas.filter(function (c) { return c.ed && c.estado === 'tokko' && !c.limpio && c.tkT && Date.now() - new Date(c.tkT) > 3 * 864e5; }).slice(0, 5).forEach(function (c) { edBorraArch(c); gUpd('cargas', c.id, { limpio: true, b: { dir: (c.b || {}).dir || {}, zona: (c.b || {}).zona || null, titulo: (c.b || {}).titulo || '', est: (c.b || {}).est || 0 }, fotos: [], desc: '', tags: [] }); });
    G.cargas.filter(function (c) { return c.ed && c.estado === 'borrador' && !c.virt && Date.now() - new Date(c.actualizado || c.creado) > 2 * 864e5 && !edDif(c.b, c).length; }).slice(0, 5).forEach(function (c) { gDel('cargas', c.id); });
  }
