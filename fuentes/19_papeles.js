  /* ===================== Los papeles de cada propiedad: título, DNI, plano, autorización… =====================
     Quedan acá y no pasan a Tokko. Los ven la oficina y el asesor de esa propiedad. Mientras la propiedad se está cargando están en la carga; cuando ya
     está en Tokko, en su carpeta («legajos»). De lo que dicen salen los dueños, los metros y los datos de la escritura: se muestran para confirmar y
     después sirven para la autorización, la reserva y el resto de los documentos. */
  ICONS.lupa = '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h5"/><path d="M14 2v6h6v3"/><circle cx="16" cy="16" r="3.500"/><path d="m18.700 18.700 2.800 2.800"/>';
  var LEG = {}, PPL_L = {};   /* carpetas ya leídas · papeles que se están leyendo ahora */
  var PPL_T = { titulo: 'tit', dni: 'dni', plano: 'plano', reglamento: 'regl', expensas: 'exp', impuesto: 'imp', autorizacion: 'aut', otro: 'otro' };
  var PPL_CAT = [['circunscripcion', 'Circunscripción'], ['seccion', 'Sección'], ['manzana', 'Manzana'], ['parcela', 'Parcela'], ['subparcela', 'Subparcela'], ['partida', 'Partida'], ['matricula', 'Matrícula'], ['unidad', 'Unidad']];
  var PPL_SUP = [['cub', 'Cubierta', 'cubierta'], ['semi', 'Semicubierta', 'semicubierta'], ['desc', 'Descubierta', 'descubierta'], ['tot', 'Total', 'total'], ['terr', 'Terreno', 'terreno'], ['fr', 'Frente', 'frente'], ['fo', 'Fondo', 'fondo']];
  function pplNom(t) { return { aut: 'Autorización', tit: 'Título o escritura', dni: 'DNI', plano: 'Plano', regl: 'Reglamento', exp: 'Expensas', imp: 'Impuestos y servicios', otro: 'Otro papel' }[t] || 'Sin clasificar'; }
  function pplIA() { try { return aiOK() && (!window.claude.ai || !window.claude.ai.get || !!window.claude.ai.get().hasKey); } catch (e) { return false; } }
  function pplSolo() { return !!window.ASE_MODE && !aseLive(); }   /* vista previa: se ve y no se guarda */

  /* ----- de dónde se leen y dónde se guardan ----- */
  function pplCarga(c) {
    function yo() { return gGet('cargas', c.id) || c; }
    return { k: 'car-' + c.id, car: c.id, tid: 0, get: yo, set: function (f) { return carSet(yo(), f); }, ase: function () { return yo().ase || ''; }, dir: function () { return dirCorta(carDir(yo())); }, lista: function () { return carDocLista(yo()); } };
  }
  function pplProp(tid, x) {
    var id = 'tk' + tid;
    return { k: id, car: '', tid: +tid, get: function () { return (LEG[id] && LEG[id].d) || {}; }, set: function (f) { return legSet(id, Object.assign({ tid: +tid, dir: x.dir || '', ase: x.ase || '' }, f)); }, ase: function () { return x.ase || ''; }, dir: function () { return x.dir || ''; }, lista: function () { return CAR_DOCS[x.alq ? 'alquiler' : 'venta']; } };
  }
  /* la propiedad de una reserva, de un cierre o de una carpeta de documentos. El asesor, solo si es suya */
  function pplDe(C) {
    var M = window.ASE_MODE, c = C.d.car && gGet('cargas', C.d.car); if (c && !+c.tid) return pplCarga(c);
    var tid = +C.tid || (c && +c.tid) || 0, p = tid && capPorTid(tid); if (!tid) return null; if (M && !(c || (p && capsDe(M.asesorId).some(function (x) { return +x.tid === tid; })))) return null;
    return pplProp(tid, { dir: dirCorta((p && p.dir) || C.r.propiedad || ''), ase: M ? M.asesorId : (p && capAse(p)) || (c && c.ase) || (C.lados && C.lados.v && C.lados.v.ase) || C.d.ase || '', alq: C.op !== 'venta' });
  }
  async function legLee(h, ya) {
    var id = h.k, q = LEG[id]; if (q && !ya && Date.now() - q.t < 3e5) return q.d; var db = papDb() || (await dbYa()); if (!db) return q ? q.d : null; var d = null;
    try { var s = await db.collection('legajos').doc(id).get(); d = dbEx(s) ? clone(s.data()) : null; } catch (e) { if (!/permission/.test((e && e.code) || '')) throw e; }
    if (!window.ASE_MODE) {
      if (!d) { var c = G.cargas.filter(function (x) { return !x.ed && +x.tid === h.tid && (x.docs || []).length && !x.leg; })[0]; if (c) d = await legMuda(c); }
      if (d && h.ase() && (d.ase || '') !== h.ase()) { d.ase = h.ase(); legPasa(id, d); }
    }
    LEG[id] = { t: Date.now(), d: d }; return d;
  }
  function legSet(id, f) {
    var q = LEG[id] = LEG[id] || { t: 0, d: null }, nueva = !q.d, s = { u: new Date().toISOString(), por: meNameSafe() }, db = papDb(); q.d = Object.assign({}, q.d || {}, f, s); q.t = Date.now(); if (!db || pplSolo()) return Promise.resolve();
    var r = db.collection('legajos').doc(id), o = JSON.parse(JSON.stringify(Object.assign({}, f, s))); return gW(nueva ? r.set(o) : r.update(o));
  }
  /* la propiedad cambió de asesor: los archivos van con ella */
  function legPasa(id, d) {
    if (!gDb) return; gDb.collection('legajos').doc(id).update({ ase: d.ase }).catch(function () {});
    (d.docs || []).forEach(function (x) { for (var i = 0; i < (x.n || 1); i++) gDb.collection('cararch').doc(x.id + '_' + i).update({ ase: d.ase }).catch(function () {}); });
  }
  /* ya está en Tokko: lo que se subió al cargarla pasa a la carpeta de la propiedad. Lo hace la tarea automática; esto es por si se cargó a mano o con el favorito */
  async function legMuda(c) {
    if (window.ASE_MODE || !gDb || !+c.tid || !(c.docs || []).length) return null; var id = 'tk' + c.tid, r = gDb.collection('legajos').doc(id), s = await r.get(), a = dbEx(s) ? clone(s.data()) : {}, ya = (a.docs || []).map(function (x) { return x.id; });
    var o = { tid: +c.tid, car: c.id, ase: a.ase || c.ase || '', dir: a.dir || dirCorta(carDir(c)), docs: (a.docs || []).concat((c.docs || []).filter(function (x) { return ya.indexOf(x.id) < 0; })), lec: Object.assign({}, c.lec || {}, a.lec || {}), tit: (a.tit || []).length ? a.tit : c.tit || [], esc: Object.assign({}, c.esc || {}, a.esc || {}), u: new Date().toISOString(), por: meNameSafe() };
    await r.set(JSON.parse(JSON.stringify(o)), { merge: true }); LEG[id] = { t: Date.now(), d: Object.assign(a, o) }; gUpd('cargas', c.id, { leg: 1 }); legPasa(id, o); colaPon({ k: 'leg', id: id }); return LEG[id].d;
  }

  /* ----- subir ----- */
  async function pplSube(h, t, file) {
    var nom = file.name || 'documento', img = /^image\//.test(file.type) || /\.(jpe?g|png|webp|heic|heif)$/i.test(nom); if (!img && !/pdf/.test(file.type) && !/\.pdf$/i.test(nom)) throw new Error('«' + nom + '» no es un PDF ni una foto.');
    if (file.size > 12 * 1048576 && !img) throw new Error('«' + nom + '» pesa más de 12 MB. Achicalo o subilo en dos partes.');
    var d = img ? await imgCompress(file, 2000, 0.8) : await carDataUrl(file), id = 'd' + uid().slice(1), n = await carGuardar({ id: h.car || h.k, ase: h.ase() }, id, d, 'doc');
    var x = { id: id, n: n, t: t || '', nom: img ? nom.replace(/\.\w+$/, '') + '.jpg' : nom, kb: Math.round(d.length * 0.75 / 1024), f: new Date().toISOString(), por: meNameSafe() };
    await h.set({ docs: (h.get().docs || []).concat([x]) }); return { x: x, d: d };
  }
  /* la copia en Drive se pide después de leerlos, así va con el nombre de lo que es */
  function pplCopia(h) { if (h.tid) colaPon({ k: 'leg', id: h.k }); }
  /* t vacío: sube varios juntos y los reconoce la lectura */
  async function pplVarios(h, t, files, o) {
    if (pplSolo()) { toast('Es una vista previa: no se guarda nada.'); return; } var L = [], fs = Array.prototype.slice.call(files || []), mal = []; if (!fs.length) return;
    carUp[h.car || h.k] = [0, fs.length]; pplPinta(h); if (h.tid) { try { await legLee(h, 1); } catch (e) { delete carUp[h.k]; pplPinta(h); toast('No se pudo subir. Revisá la conexión.', { kind: 'error' }); return; } }
    for (var i = 0; i < fs.length; i++) { carUp[h.car || h.k] = [i, fs.length]; pplPinta(h); try { L.push(await pplSube(h, t, fs[i])); } catch (e) { mal.push((e && e.message) || 'No se pudo subir «' + fs[i].name + '».'); } }
    delete carUp[h.car || h.k]; if (mal.length) toast(mal.slice(0, 2).join(' '), { kind: 'error', ms: 9000 });
    pplPinta(h); if (L.length && pplIA()) await pplLee(h, L, o); if (L.length) pplCopia(h); return L;
  }

  /* ----- leer: todo lo que se subió junto va en un solo pedido ----- */
  var PPL_PIDE = 'Trabajás para una inmobiliaria argentina. Arriba están los papeles de UNA propiedad, numerados: pueden ser títulos o escrituras, DNI, planos, reglamentos de copropiedad, expensas, impuestos y autorizaciones de venta o de alquiler. Devolvé SOLO un JSON, sin texto antes ni después, con un elemento por archivo:\n{"archivos":[{"n":1,"tipo":"titulo|dni|plano|reglamento|expensas|impuesto|autorizacion|otro","sigue":0,"personas":[{"nombre":"nombre y apellido, con mayúscula inicial","dni":"solo números","cuil":"solo números","nacimiento":"AAAA-MM-DD","nacionalidad":"argentino, argentina…","estado_civil":"soltero, casado en primeras nupcias, casado en segundas nupcias, divorciado, viudo, en unión convivencial","domicilio":"calle, número, piso y localidad"}],"inmueble":{"direccion":"calle y número","unidad":"unidad funcional","circunscripcion":"","seccion":"","manzana":"","parcela":"","subparcela":"","partida":"","matricula":""},"superficies":{"cubierta":0,"semicubierta":0,"descubierta":0,"total":0,"terreno":0,"frente":0,"fondo":0},"escritura":{"numero":"","fecha":"AAAA-MM-DD"},"expensas":0,"autorizacion":{"firmada":true,"firmantes":["nombre"],"fecha":"AAAA-MM-DD","vence":"AAAA-MM-DD","dias":0,"dias_habiles":true,"se_renueva_sola":false,"honorarios":"3% + IVA","exclusiva":true},"ojo":["frase corta"]}]}\nReglas:\n- En un título, «personas» son los dueños actuales: quienes compraron o recibieron la propiedad. No pongas a los vendedores, al escribano ni a los apoderados.\n- Si varios archivos son partes de lo mismo (frente y dorso de un DNI, páginas de una escritura), poné los datos en el primero y en los otros solo el tipo y en «sigue» el número del primero.\n- Las superficies van en m² con decimales: 52 m 30 dm² es 52.30. «terreno» es la superficie del lote; en un departamento dejala en 0.\n- «expensas» es el total del mes en pesos.\n- En «ojo» va solo lo que puede trabar una venta o un alquiler: hipoteca, embargo, inhibición, usufructo, vivienda protegida o bien de familia, donación, sucesión sin terminar, un dueño menor o representado, un DNI vencido, una hoja que falta o que no se lee. Si no hay nada, dejalo vacío.\n- Lo que no figura o no se lee bien queda vacío o en 0. No inventes ni completes nada.';
  function pplEc(t) { t = norm(t); return /solter/.test(t) ? PAR_EC[1] : /divorc/.test(t) ? PAR_EC[4] : /viud/.test(t) ? PAR_EC[5] : /conviv/.test(t) ? PAR_EC[6] : /casad.*(primer|1)/.test(t) ? PAR_EC[2] : /casad.*(segund|2)/.test(t) ? PAR_EC[3] : ''; }
  function pplLimpia(a) {
    function s(v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 120); } function dg(v) { return String(v || '').replace(/\D/g, ''); } function m(v) { v = typeof v === 'number' ? v : numIn(String(v || '')); return v > 0 ? Math.round(v * 100) / 100 : 0; } function f(v) { return /^\d{4}-\d\d-\d\d$/.test(v || '') && +v.slice(0, 4) > 1850 ? v : ''; }
    function lim(o) { Object.keys(o).forEach(function (k) { var v = o[k]; if (v === '' || v === 0 || v == null || (typeof v === 'object' && !Object.keys(v).length)) delete o[k]; }); return o; }
    var i = a.inmueble || {}, u = a.superficies || {}, e = a.escritura || {}, q = a.autorizacion || {}, C = {}, S = {}; PPL_CAT.forEach(function (x) { C[x[0]] = s(i[x[0]], 60); }); PPL_SUP.forEach(function (x) { S[x[0]] = m(u[x[2]]); }); C.dir = s(i.direccion);
    var vto = f(q.vence), fa = f(q.fecha); if (!vto && fa && +q.dias > 0 && +q.dias < 1000) vto = q.dias_habiles === false ? addDaysStr(fa, +q.dias) : habiles(fa, +q.dias);
    return lim({ t: new Date().toISOString(), tipo: s(a.tipo, 20), sigue: +a.sigue || 0, per: (Array.isArray(a.personas) ? a.personas : []).slice(0, 12).map(function (p) { var c = dg(p.cuil || p.cuit); return lim({ n: s(p.nombre), dni: dg(p.dni).slice(0, 9), cuit: c.length === 11 ? c : '', fn: f(p.nacimiento), nac: s(p.nacionalidad, 30).toLowerCase(), ec: pplEc(p.estado_civil), dom: s(p.domicilio, 160) }); }).filter(function (p) { return p.n; }),
      inm: lim(C), sup: lim(S), esc: lim({ num: s(e.numero, 20), f: f(e.fecha) }), exp: m(a.expensas), aut: a.tipo === 'autorizacion' ? lim({ fir: q.firmada === false ? -1 : q.firmada === true ? 1 : 0, quien: (Array.isArray(q.firmantes) ? q.firmantes : []).map(function (x) { return s(x); }).filter(Boolean).slice(0, 8), f: fa, vto: vto, r: q.se_renueva_sola === true ? 1 : 0, hon: s(q.honorarios, 40), excl: q.exclusiva === true ? 'si' : q.exclusiva === false ? 'no' : '' }) : {}, ojo: (Array.isArray(a.ojo) ? a.ojo : []).map(function (x) { return s(x, 160); }).filter(Boolean).slice(0, 8) });
  }
  async function pplLee(h, L, o) {
    o = o || {}; var P = [], ids = [], tam = 0, bien = false;
    for (var i = 0; i < L.length; i++) {
      var y = L[i], d = y.d || await carLeer(y.x); delete carCache[y.x.id]; if (!d || tam + d.length > 26e6 || ids.length >= 30) continue; tam += d.length; ids.push(y.x.id);
      P.push({ type: 'text', text: 'Archivo ' + ids.length + (y.x.t ? ', subido como «' + pplNom(y.x.t) + '»' : '') + ':' }, /^data:application\/pdf|^data:[^,]*pdf/i.test(d) || !/^data:image/.test(d) ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: d.slice(d.indexOf(',') + 1) } } : { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: d.slice(d.indexOf(',') + 1) } });
    }
    if (!ids.length) return false; P.push({ type: 'text', text: PPL_PIDE }); PPL_L[h.k] = ids; pplPinta(h);
    try {
      var rr = await window.claude.aiRaw({ max_tokens: 16000, messages: [{ role: 'user', content: P }] }, null), tx = (rr.content || []).map(function (y) { return y.type === 'text' ? y.text : ''; }).join('\n'), j = JSON.parse(tx.slice(tx.indexOf('{'), tx.lastIndexOf('}') + 1)), c = h.get(), lec = Object.assign({}, c.lec || {}), docs = (c.docs || []).map(function (z) { return Object.assign({}, z); }), R = {};
      (j.archivos || []).forEach(function (a) { if (ids[+a.n - 1]) R[ids[+a.n - 1]] = pplLimpia(a); });
      ids.forEach(function (id) { lec[id] = R[id] || { t: new Date().toISOString(), e: 1 }; var x = docs.filter(function (z) { return z.id === id; })[0]; if (x && !x.t && R[id]) x.t = PPL_T[R[id].tipo] || 'otro'; });
      bien = Object.keys(R).length > 0; await h.set({ docs: docs, lec: lec });
    } catch (e) { console.warn('papeles', e); toast('Los papeles quedaron guardados, pero no se pudieron leer' + (e && e.code === 'rate_limited' ? ': la IA está ocupada, probá en un rato.' : e && e.ia ? '. ' + iaTx(e.ia) : '.'), { kind: 'error', ms: 12000 }); }
    delete PPL_L[h.k]; pplPinta(h); if (bien && !o.callado && pplVista(h)) { var hay = pplDatos(h).length; if (o.vuelve) { if (hay) pplMira(h, o.vuelve); else o.vuelve(); } else if (hay && !$('#modal').open) pplMira(h); } return bien;
  }

  /* ----- qué dicen, todos juntos ----- */
  function pplVivos(c) { return (c.docs || []).filter(function (x) { return !x.del; }); }
  function pplJunta(h) { var c = h.get() || {}, R = {}; pplVivos(c).forEach(function (d) { var r = (c.lec || {})[d.id]; if (r && !r.e) (R[d.t || 'otro'] = R[d.t || 'otro'] || []).push(r); }); return R; }
  function pplMisma(a, b) { if (a.dni && a.dni === b.dni) return true; function w(t) { return norm(t).split(/[^a-zñ]+/).filter(function (q) { return q.length > 1; }); } var x = w(a.n), y = w(b.n), c = x.length <= y.length ? x : y, d = c === x ? y : x; return c.length > 1 && c.every(function (q) { return d.indexOf(q) >= 0; }); }
  function pplPersonas(L) { var O = []; (L || []).forEach(function (r) { (r.per || []).forEach(function (p) { var q = O.filter(function (z) { return pplMisma(z, p); })[0]; if (!q) { O.push(Object.assign({ _f: (r.esc || {}).f || '' }, p)); return; } Object.keys(p).forEach(function (k) { if (!q[k]) q[k] = p[k]; }); }); }); return O; }
  /* los dueños salen del título; el DNI de cada uno completa lo que falta. El estado civil se toma solo de una escritura de hace menos de dos años */
  function pplDuenos(h) {
    var R = pplJunta(h), c = h.get() || {}, T = pplPersonas(R.tit), D = pplPersonas(R.dni), hoy2 = addDaysStr(todayStr(), -730);
    return (T.length ? T : D).map(function (p) {
      var d = D.filter(function (q) { return pplMisma(q, p); })[0] || {}, pr = (c.prop || {}).n && pplMisma({ n: c.prop.n }, p) ? c.prop : {}, a = (c.tit || []).filter(function (q) { return pplMisma(q, p); })[0] || {};
      return { n: (d.n || '').length >= p.n.length ? d.n : p.n, dni: d.dni || p.dni || '', cuit: d.cuit || p.cuit || '', nac: p.nac || d.nac || '', fn: d.fn || p.fn || '', ec: a.ec || (p._f > hoy2 ? p.ec || '' : ''), dom: d.dom || p.dom || '', t: a.t || pr.t || '', m: a.m || pr.m || '' };
    });
  }
  /* lo que se puede completar con lo que dicen */
  function pplDatos(h) {
    var c = h.get() || {}, R = pplJunta(h), P = [], no = c.noq || {}, s = c.sup || {}, car = !!h.car;
    function uno(ts, f) { for (var i = 0; i < ts.length; i++) { var L = R[ts[i]] || []; for (var j = L.length - 1; j >= 0; j--) { var v = f(L[j]); if (v) return { v: v, de: ts[i] }; } } return null; }
    function pon(g, k, n, q, act, tx, f) { if (!q) return; var v = q.v, a = act == null || act === '' ? '' : act; if (norm(String(a)) === norm(String(v)) || no[k] === String(v)) return; P.push({ g: g, k: k, n: n, v: String(v), tx: tx ? tx(v) : String(v), a: a === '' ? '' : tx ? tx(a) : String(a), de: q.de, f: f }); }
    pplDuenos(h).forEach(function (p) {
      var a = (c.tit || []).filter(function (q) { return pplMisma(q, p); })[0], k = 'per-' + (p.dni || norm(p.n)), v = [p.n, p.dni, p.cuit, p.fn, p.dom].join('|'); if (no[k] === v || (a && ['dni', 'cuit', 'nac', 'fn', 'dom'].every(function (q) { return !p[q] || a[q]; }))) return;
      P.push({ g: 'Los dueños', k: k, n: p.n, v: v, tx: [p.dni ? 'DNI ' + dniFmt(p.dni) : '', p.cuit ? 'CUIT ' + cuitFmt(p.cuit) : '', p.fn ? 'nació el ' + dmy(p.fn) : '', p.dom].filter(Boolean).join(' · ') || 'Sin DNI a la vista', a: '', de: (R.tit || []).length ? 'tit' : 'dni', f: function (F) { F.tit = a ? F.tit.map(function (q) { if (q !== a) return q; var o = Object.assign({}, q); Object.keys(p).forEach(function (z) { if (!o[z]) o[z] = p[z]; }); return o; }) : F.tit.concat([p]); if (car && !F.prop.n) F.prop.n = p.n; } });
    });
    if (car) {
      var ter = carTieneTerreno(c), partes = ['cub', 'semi', 'desc'].some(function (k) { return uno(['plano', 'tit', 'regl'], function (r) { return (r.sup || {})[k]; }); });
      PPL_SUP.forEach(function (x) { if ((/^(terr|fr|fo)$/.test(x[0]) && !ter) || (x[0] === 'tot' && partes) || (!/^(terr|fr|fo)$/.test(x[0]) && (c.tipo === '1' || c.tipo === '9'))) return; pon('Los metros', x[0], x[1], uno(['plano', 'tit', 'regl'], function (r) { return (r.sup || {})[x[0]]; }), s[x[0]], function (v) { return carM2(v) + (/^(fr|fo)$/.test(x[0]) ? ' m' : ' m²'); }, function (F, v) { F.sup[x[0]] = +v; if (x[0] !== 'tot' && !/^(terr|fr|fo)$/.test(x[0])) F.sup.tot = null; }); });
      pon('La propiedad', 'exp', 'Expensas', uno(['exp'], function (r) { return r.exp; }), c.exp, function (v) { return '$ ' + fmtN(v); }, function (F, v) { F.exp = +v; });
    }
    PPL_CAT.forEach(function (x) { pon('Datos de la escritura', x[0], x[1], uno(['tit', 'imp', 'plano', 'exp', 'regl'], function (r) { return (r.inm || {})[x[0]]; }), (c.esc || {})[x[0]], null, function (F, v) { F.esc[x[0]] = v; }); });
    if (car || h.ase()) pon('La autorización', 'vto', 'Vence', uno(['aut'], function (r) { return (r.aut || {}).vto; }), car ? c.vto : h.ase() ? vtoDe(h.ase(), h.tid).replace(/^no$/, '') : '', dmy, function (F, v) { F.vto = v; F.autr = uno(['aut'], function (r) { return (r.aut || {}).r; }) ? 1 : 0; });
    if (car || h.ase()) pon('La autorización', 'autf', 'Empezó', uno(['aut'], function (r) { return (r.aut || {}).f; }), car ? c.autf : autDe(h.ase(), capPorTid(h.tid) || { tid: h.tid }).f, dmy, function (F, v) { F.autf = v; });
    if (car) {
      pon('La autorización', 'comis', 'Honorarios', uno(['aut'], function (r) { return (r.aut || {}).hon; }), c.comis, null, function (F, v) { F.comis = v; });
      pon('La autorización', 'excl', 'Exclusividad', uno(['aut'], function (r) { return (r.aut || {}).excl; }), c.excl, function (v) { return v === 'si' ? 'Sí' : 'No'; }, function (F, v) { F.excl = v; });
    } return P;
  }
  async function pplUsa(h, P, S) {
    var c = h.get() || {}, car = !!h.car, F = { tit: (c.tit || []).slice(), esc: Object.assign({}, c.esc || {}), noq: Object.assign({}, c.noq || {}), sup: Object.assign({}, c.sup || {}), prop: Object.assign({}, c.prop || {}) }, o; P.forEach(function (p) { if (S.indexOf(p) >= 0) { delete F.noq[p.k]; p.f(F, p.v); } else F.noq[p.k] = p.v; });
    o = { tit: F.tit, esc: F.esc, noq: F.noq }; if (car) { o.sup = F.sup; o.prop = F.prop; ['exp', 'vto', 'autf', 'autr', 'comis', 'excl'].forEach(function (k) { if (F[k] != null) o[k] = F[k]; }); } await h.set(o);
    if (!car && (F.vto || F.autf) && h.ase() && diaPuedeVer()) { if (F.vto) diaPon(h.ase(), 'vto', h.tid, F.vto); var ai = (diaDe(h.ase()).aui || {})[h.tid] || {}; diaPon(h.ase(), 'aui', h.tid, { f: F.autf || ai.f || '', r: F.autr != null ? F.autr : ai.r || 0 }); } pplPinta(h);
  }
  /* lo que hay que mirar antes de aprobar o de firmar */
  function pplOjo(h) {
    var c = h.get() || {}, R = pplJunta(h), O = [], T = pplPersonas(R.tit), D = pplPersonas(R.dni), s = c.sup || {}, d = c.dir || {}, hoy = todayStr(); function add(t) { if (t && O.indexOf(t) < 0) O.push(t); }
    Object.keys(R).forEach(function (t) { R[t].forEach(function (r) { (r.ojo || []).forEach(function (x) { add(x.charAt(0).toUpperCase() + x.slice(1).replace(/\.$/, '') + ' (' + pplNom(t).toLowerCase().replace('dni', 'DNI') + ')'); }); }); });
    T.forEach(function (p) { var q = D.filter(function (z) { return pplMisma(z, p); })[0]; if (!q) add('Falta el DNI de ' + p.n + ', que figura en el título'); else if (q.dni && p.dni && q.dni !== p.dni) add('El DNI de ' + p.n + ' no coincide con el del título: ' + dniFmt(q.dni) + ' y ' + dniFmt(p.dni)); });
    if (T.length) D.forEach(function (p) { if (!T.some(function (z) { return pplMisma(z, p); })) add(p.n + ' no figura como dueño en el título'); });
    (R.aut || []).forEach(function (r) { var a = r.aut || {}; if (a.fir === -1) add('La autorización está sin firmar'); else if (T.length > 1 && (a.quien || []).length && a.quien.length < T.length && !(r.ojo || []).some(function (x) { return /firma/i.test(x); })) add('La autorización la ' + (a.quien.length === 1 ? 'firma uno solo de los ' : 'firman ' + a.quien.length + ' de los ') + T.length + ' dueños'); if (a.vto && a.vto < hoy) add('La autorización venció el ' + dmy(a.vto)); });
    if (h.car) {
      [['plano', 'El plano'], ['tit', 'El título']].forEach(function (x) { (R[x[0]] || []).forEach(function (r) { [['cub', 'cubiertos'], ['terr', 'de terreno']].forEach(function (y) { var v = (r.sup || {})[y[0]], a = +s[y[0]]; if (v && a && Math.abs(v - a) / v > 0.05) add(x[1] + ' dice ' + carM2(v) + ' m² ' + y[1] + ' y se cargaron ' + carM2(a)); }); }); });
      (R.tit || []).forEach(function (r) { var n = /\b(\d{2,5})\b/.exec((r.inm || {}).dir || ''); if (n && d.nro && n[1] !== String(d.nro).replace(/\D/g, '')) add('El título es de «' + r.inm.dir + '»: revisá que sea de esta propiedad'); });
    } return O;
  }

  /* ----- pantalla ----- */
  function pplVista(h) { return document.querySelector('[data-ppl="' + h.k + '"]'); }
  /* se vuelve a dibujar donde esté a la vista, sin mover el resto */
  function pplPinta(h) {
    var o = gOpen && gOpen.t === 'car' && gOpen.id === h.car && gOpen.tab === 'doc'; if (o && !carEscribe() && !carUp[h.car]) { carFill(); return; }
    document.querySelectorAll('[data-ppl="' + h.k + '"]').forEach(function (n) { if (n._o) n.replaceWith(pplCaja(h, n._o)); });
  }
  function pplElige(fn) { var i = el('input', { type: 'file', accept: 'application/pdf,image/*', multiple: true, hidden: true }); document.body.append(i); i.addEventListener('change', function () { var F = Array.prototype.slice.call(i.files || []); i.remove(); if (F.length) fn(F); }); i.click(); }
  function pplKb(x) { return x.kb > 1024 ? (Math.round(x.kb / 102.4) / 10).toString().replace('.', ',') + ' MB' : (x.kb || 1) + ' KB'; }
  function pplCaja(h, o) {
    var c = h.get() || {}, D = pplVivos(c), T = h.lista().slice(), ro = o.ro || pplSolo(), sub = carUp[h.car || h.k], ley = PPL_L[h.k] || [], ia = pplIA(), box = el('div', { class: 'ppl', 'data-ppl': h.k }); box._o = o;
    D.forEach(function (x) { if (!T.some(function (t) { return t[0] === x.t; })) T.push([x.t, x.t ? pplNom(x.t) : 'Sin clasificar']); });
    function sube(t) { return function () { pplElige(function (F) { pplVarios(h, t, F, o); }); }; }
    if (!ro) box.append(el('div', { class: 'ppl-top' }, el('div', {}, el('p', { class: 'sm', text: ia ? 'Subí todo junto, en PDF o foto: reconoce qué es cada papel y toma los dueños, los metros y los datos de la escritura.' : 'En PDF o foto.' }), el('p', { class: 'sm', text: 'Quedan guardados acá y no pasan a Tokko. Los ven ' + (window.ASE_MODE ? 'vos y la oficina.' : 'la oficina y el asesor de la propiedad.') })), el('span', { class: 'row-wrap' }, ia ? el('button', { type: 'button', class: 'btn' + (D.length ? '' : ' primary'), disabled: sub ? true : null, onclick: sube('') }, icon('plus', 15), 'Subir papeles') : null,
      D.length ? (function (b) { b.setAttribute('aria-label', 'Más opciones de los papeles'); return b; })(moreBtn([{ label: 'Bajar todos (.zip)', fn: function () { pplZip(h); } }, c.dvc && !window.ASE_MODE && !window.PRUEBA && usoEsDueno() ? { label: 'Ver la copia en Drive', fn: function () { window.open('https://drive.google.com/drive/folders/' + encodeURIComponent(c.dvc), '_blank', 'noopener'); } } : null, ia ? { label: 'Volver a leerlos', fn: function () { pplLee(h, D.map(function (x) { return { x: x }; }), o); } } : null])) : null)));
    if (sub || ley.length) box.append(el('p', { class: 'ppl-est', role: 'status' }, el('span', { class: 'ppl-ru', 'aria-hidden': 'true' }), sub ? 'Subiendo ' + (sub[0] + 1) + ' de ' + sub[1] + '…' : 'Leyendo ' + (ley.length === 1 ? 'el papel' : 'los ' + ley.length + ' papeles') + '… Podés seguir con otra cosa.'));
    var P = ro || sub || ley.length ? [] : pplDatos(h); if (P.length) box.append(el('div', { class: 'tk-act ppl-da' }, el('div', {}, el('b', { text: P.length === 1 ? 'Hay un dato para completar' : 'Hay ' + P.length + ' datos para completar' }), el('span', { class: 'sm', text: 'Salen de los papeles: ' + P.map(function (p) { return p.g.toLowerCase(); }).filter(function (g, i, A) { return A.indexOf(g) === i; }).join(', ') + '.' })), el('button', { type: 'button', class: 'btn primary', text: 'Verlos', onclick: function () { pplMira(h, o.vuelve); } })));
    var O = pplOjo(h); if (O.length) box.append(el('div', { class: 'banner-lite warn ppl-ojo' }, el('div', {}, el('b', { text: 'Para mirar' }), el('ul', {}, O.map(function (t) { return el('li', { text: t }); })))));
    box.append(el('div', { class: 'car-docs' }, T.map(function (t) {
      var L = D.filter(function (x) { return x.t === t[0]; });
      return el('div', { class: 'car-doc' + (L.length ? ' ok' : '') }, el('span', { class: 'car-dk', 'aria-hidden': 'true', text: L.length ? '✓' : '' }), el('div', { class: 'car-dm' }, el('b', { text: t[1] }), !L.length && t[2] ? el('span', { class: 'sm', text: 'Obligatoria' }) : null, L.map(function (x) {
        var r = (c.lec || {})[x.id], es = r && !r.e && PPL_T[r.tipo], otro = es && es !== x.t && es !== 'otro' && x.t ? es : '';
        return el('span', { class: 'car-df' }, el('button', { type: 'button', class: 'linkbtn', text: x.nom || 'Archivo', onclick: function () { carVerDoc(x); } }), el('span', { class: 'sm', text: pplKb(x) }), ro || (x.t && !otro) ? null : otro ? el('button', { type: 'button', class: 'linkish', text: 'Parece ' + { tit: 'un título', dni: 'un DNI', plano: 'un plano', regl: 'un reglamento', exp: 'una expensa', imp: 'un impuesto', aut: 'una autorización' }[otro] + ': pasarlo ahí', onclick: function () { pplTipo(h, x, otro); } }) : pplQue(h, x),
          ro || (h.tid && window.ASE_MODE) ? null : el('button', { type: 'button', class: 'car-dx', 'aria-label': 'Quitar ' + (x.nom || 'archivo'), text: '×', onclick: function () { pplQuita(h, x); } }));
      })), ro || !t[0] ? null : el('button', { type: 'button', class: 'btn sm-btn', disabled: sub ? true : null, text: L.length ? 'Agregar otro' : 'Subir', onclick: sube(t[0]) }));
    }))); return box;
  }
  function pplQue(h, x) { var s = el('select', { 'aria-label': 'Qué es ' + (x.nom || 'este papel') }, [['', '¿Qué es?']].concat(CAR_DOCS.venta.map(function (y) { return [y[0], pplNom(y[0])]; })).map(function (q) { return el('option', { value: q[0], text: q[1] }); })); s.addEventListener('change', function () { if (s.value) pplTipo(h, x, s.value); }); return s; }
  function pplTipo(h, x, t) { h.set({ docs: (h.get().docs || []).map(function (y) { return y.id === x.id ? Object.assign({}, y, { t: t }) : y; }) }).then(function () { pplCopia(h); pplPinta(h); }); }
  async function pplQuita(h, x) {
    if (!(await confirmBox('¿Quitar «' + (x.nom || 'el archivo') + '»?', h.tid ? 'Se borra de los papeles de esta propiedad.' : 'Se borra de esta carga.', 'Quitar', true))) return;
    var c = h.get(), l = Object.assign({}, c.lec || {}); delete l[x.id]; await h.set({ docs: (c.docs || []).filter(function (y) { return y.id !== x.id; }), lec: l }); carBorrar(x); pplCopia(h); pplPinta(h);
  }
  async function pplZip(h) {
    var D = pplVivos(h.get()), Z = {}, fin = tasBusy('Juntando los papeles…'), n = 0; try { for (var i = 0; i < D.length; i++) { var d = await carLeer(D[i]); delete carCache[D[i].id]; if (!d) continue; var k = pplNom(D[i].t), e = (/\.\w{2,4}$/.exec(D[i].nom || '') || ['.pdf'])[0], j = 2, m = k + e; while (Z[m]) m = k + ' ' + j++ + e; Z[m] = deB64(d.slice(d.indexOf(',') + 1)); n++; } fin(); if (!n) throw new Error('no se encontraron los archivos'); saveFile(docNom('Papeles de ' + (h.dir() || 'la propiedad').replace(/ · /g, ' ')) + '.zip', new Blob([zipHace(Z)], { type: 'application/zip' })); } catch (e2) { fin(); toast('No se pudo bajar: ' + e2.message + '.', { kind: 'error' }); }
  }
  /* los de una propiedad que ya está en Tokko: primero se busca su carpeta */
  function pplAsync(h, o) {
    if (!h.tid) return pplCaja(h, o); if (LEG[h.k] && Date.now() - LEG[h.k].t < 3e5) return pplCaja(h, o); var n = el('p', { class: 'sm', text: 'Buscando los papeles…' });
    legLee(h).then(function () { if (n.isConnected || !n.parentNode) n.replaceWith(pplCaja(h, o)); }, function () { n.textContent = 'No se pudieron leer los papeles. Revisá la conexión.'; }); return n;
  }
  /* desde «Características»: con el título o el plano se completan los metros, los dueños y la escritura. Los papeles quedan guardados */
  function pplMetros(c0) {
    var h = pplCarga(c0); if (pplDatos(h).some(function (p) { return p.g === 'Los metros'; })) { pplMira(h, carFill); return; }
    pplElige(async function (F) { var fin = tasBusy('Leyendo ' + (F.length === 1 ? 'el papel…' : 'los papeles…')), L = await pplVarios(h, '', F, { callado: 1 }); fin(); if (!L || !L.length) return; if (pplDatos(h).length) pplMira(h, carFill); else toast('Los papeles quedaron guardados. No tienen metros ni datos para completar.'); });
  }
  /* confirmar: lo que está vacío viene tildado; si ya había otro dato, lo decide la persona */
  async function pplMira(h, vuelve) {
    var P = pplDatos(h), G2 = [], K = []; if (!P.length) { if (vuelve) vuelve(); return; }
    P.forEach(function (p) { var g = G2.filter(function (x) { return x[0] === p.g; })[0]; if (!g) G2.push(g = [p.g, []]); var i = el('input', { type: 'checkbox' }); i.checked = !p.a; K.push([i, p]); g[1].push(el('label', { class: 'check ppl-r' }, i, el('span', {}, el('b', { text: p.g === 'Los dueños' ? p.n : p.n + ': ' + p.tx }), el('span', { class: 'sm', text: p.g === 'Los dueños' ? p.tx : p.a ? 'Ahora dice ' + p.a + '.' : '' })))); });
    $('#modal').classList.add('wide', 'doc-w');
    var r = await showModal('Lo que dicen los papeles', el('div', { class: 'field ppl-m' }, el('p', { class: 'sm', text: 'Compará con el papel antes de usarlos. Sirven también para la autorización, la reserva y los demás documentos.' }), G2.map(function (g) { return el('section', { class: g[0] === 'Los dueños' ? '' : 'dos' }, el('h4', { text: g[0] }), g[1]); })), [el('button', { type: 'button', class: 'btn ghost', text: 'Ahora no', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Usar lo tildado', onclick: function () { closeModal('si'); } })]); if (!$('#modal').open) $('#modal').classList.remove('wide', 'doc-w');
    if (r === 'si') { await pplUsa(h, P, K.filter(function (k) { return k[0].checked; }).map(function (k) { return k[1]; })); toast('Listo. Quedaron cargados.'); } if (vuelve) vuelve();
  }

  /* ----- en los documentos: los dueños y los datos de la escritura ya vienen puestos ----- */
  function pplParte(L, T) {
    var N = L.map(function (x) { var t = T.filter(function (y) { return pplMisma(y, x); })[0], o = Object.assign({}, x); if (t) { ['dni', 'cuit', 'nac', 'fn', 'ec', 'dom', 't', 'm'].forEach(function (k) { if (!o[k] && t[k]) o[k] = t[k]; }); if (t.n.split(' ').length > String(x.n || '').split(' ').length) o.n = t.n; } return o; });
    return L.every(function (x) { return T.some(function (y) { return pplMisma(y, x); }); }) ? N.concat(jc(T.filter(function (y) { return !L.some(function (x) { return pplMisma(y, x); }); }))) : N;
  }
  async function pplTrae(q) {
    var C = carp(q), h = C && pplDe(C); if (!h) return null; if (h.tid) { try { await legLee(h); } catch (e) { return null; } } var T = h.get().tit || [], L = C.P('v'), cl = T.map(function (x) { return [x.n, x.dni, x.cuit, x.dom].join(','); }).join('|'); if (!T.length || pplSolo() || C.V._tit === cl) return h;
    /* una sola vez por cada versión de los dueños: si después alguien saca a uno a mano, no vuelve a aparecer */
    var N = pplParte(L, T), V = Object.assign({}, C.V, { _tit: cl }), P = Object.assign({}, C.r.partes || {}); if (!C.r.partes && C.d.reservaId) P = Object.assign({}, (gGet('reservas', C.d.reservaId) || {}).partes); P.v = N;
    if (C.d._n) { C.d.P = P; C.d.V = V; } else await carpSet(q, { P: P, V: V }); return h;
  }
  var PPL_AB = {};   /* si la sección estaba abierta, sigue abierta al volver a dibujar */
  function pplSec(q, h, aut) {
    var c = h.get(), D = pplVivos(c), F = h.lista().filter(function (t) { return t[2] && t[0] !== 'aut' && !D.some(function (x) { return x.t === t[0]; }); }), pend = pplDatos(h).length, ab = PPL_AB[h.k];
    var n = el('details', { class: 'doc-g ppl-s', open: pend || (ab == null ? aut && !D.length && pplIA() : ab) ? true : null }, el('summary', {}, el('b', { text: 'Papeles de la propiedad' }), F.length ? el('span', { class: 'sm', text: 'Falta ' + F.map(function (t) { return t[0] === 'tit' ? 'el título' : 'el DNI'; }).join(' y ') }) : null, el('span', { class: 'n', text: String(D.length) })), pplCaja(h, { vuelve: function () { docModal(q); } }));
    n.firstChild.addEventListener('click', function () { PPL_AB[h.k] = !n.open; }); return n;
  }
  /* desde el documento: «Leerlos del título». Si la propiedad está en la plataforma, el título queda guardado; si no, se lee y no se guarda */
  function pplParaDoc(q, m, o) {
    var C = carp(q), h = pplDe(C); function vuelve() { pplTrae(q).then(function () { docForm(q, m, o); }); }
    if (!h) { var X = { esc: {}, tit: [] }; h = { k: 'suelto', car: '', tid: 0, suelto: 1, get: function () { return X; }, set: function (f) { Object.assign(X, f); return Promise.resolve(); }, ase: function () { return ''; }, dir: function () { return ''; }, lista: function () { return []; } }; }
    function lee(L) { var fin = tasBusy('Leyendo el título…'); return pplLee(h, L, { callado: 1 }).then(function (ok) { fin(); if (!ok) { vuelve(); return; } if (!pplDatos(h).length) { toast('En ese papel no están los datos que faltan.'); vuelve(); return; } return pplMira(h, function () { if (!h.suelto) { vuelve(); return; } carpSet(q, { V: Object.assign({}, h.get().esc, carp(q).V), P: Object.assign({}, C.r.partes || {}, { v: pplParte(C.P('v'), h.get().tit || []) }) }).then(function () { docForm(q, m, o); }); }); }); }
    var ya = pplVivos(h.get()).filter(function (x) { return x.t === 'tit'; }); if (ya.length && !ya.some(function (x) { return (h.get().lec || {})[x.id]; })) { lee(ya.map(function (x) { return { x: x }; })); return; }
    pplElige(async function (F) {
      var L = [], fin = tasBusy('Subiendo…'); try { for (var i = 0; i < F.length; i++) { if (h.suelto) { var img = /^image\//.test(F[i].type), id = 's' + i; L.push({ x: { id: id, t: 'tit' }, d: img ? await imgCompress(F[i], 2000, 0.8) : await carDataUrl(F[i]) }); X.docs = (X.docs || []).concat([{ id: id, t: 'tit' }]); } else L.push(await pplSube(h, 'tit', F[i])); } } catch (e) { fin(); toast((e && e.message) || 'No se pudo subir.', { kind: 'error' }); vuelve(); return; }
      fin(); lee(L).then(function () { pplCopia(h); });
    });
  }
