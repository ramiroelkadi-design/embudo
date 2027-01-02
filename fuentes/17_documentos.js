  /* ===================== Documentos: reservas, autorizaciones y contratos con los modelos de la oficina =====================
     Cada modelo es un Word de la oficina con marcas. La plataforma pone lo que ya sabe, pregunta solo lo que falta y lo da en Word o en PDF, para firmar en
     papel o por Contractia. Lo que se escribe una vez queda en la operación: sirve para los documentos que siguen. */
  ICONS.papel = '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/>';
  ICONS.firma = '<path d="M3 17c3 0 4-11 6.500-11 2 0 .5 7 2.500 7 1.500 0 1.500-3 3-3s1 3 2.500 3H21"/><path d="M3 21h18"/>';
  ICONS.baja = '<path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/>';
  var CONTRACTIA = 'https://contractia.app/', DOC_LEY = 'El presente documento se firma electrónicamente a través de la plataforma Contractia. Las partes aceptan ese medio de firma y le reconocen plena validez entre ellas, en los términos de la Ley 25.506. Hay un único ejemplar digital, con una copia para cada parte.';
  var DOC_G = [['reserva', 'Reserva'], ['respuesta', 'Respuesta'], ['refuerzo', 'Refuerzo'], ['despues', 'Hasta la firma final'], ['contrato', 'Contratos'], ['caida', 'Si la operación se cae'], ['autorizacion', 'Autorización'], ['dj', 'Declaraciones juradas'], ['otros', 'Otros']];
  var DOC_F = [['Escritura', 'Escritura directa'], ['Boleto', 'Con boleto'], ['Crédito', 'Con crédito hipotecario'], ['Emprendimiento', 'Emprendimiento (con boleto)']], DOC_Z = [['CABA', 'CABA'], ['PBA', 'Provincia']];
  function docGn(g, op) { return g === 'respuesta' ? (op === 'venta' ? 'Respuesta del vendedor' : 'Respuesta del propietario') : g === 'despues' ? (op === 'venta' ? 'Hasta la escritura' : 'Hasta el contrato') : (DOC_G.filter(function (x) { return x[0] === g; })[0] || [g, 'Otros'])[1]; }

  /* ----- los modelos: un catálogo chico que se lee siempre y cada Word aparte, que se baja solo cuando se usa ----- */
  var MODI = { L: null, t: 0, D: {}, V: {}, ley: '' };
  function jc(o) { return JSON.parse(JSON.stringify(o || {})); }
  function dbEx(d) { return !!d && (typeof d.exists === 'function' ? d.exists() : !!d.exists); }
  function docAseOn() { var M = window.ASE_MODE; return !!(gConf.docAse || (M && M.portal && M.portal.docOn)); }
  /* al abrir la página directo en esta sección, la base tarda un momento en estar lista */
  function dbYa() { return tfDb() ? Promise.resolve(tfDb()) : new Promise(function (ok) { var n = 0, t = setInterval(function () { if (tfDb() || ++n > 60) { clearInterval(t); ok(tfDb()); } }, 250); }); }
  async function modIdx(ya, solo) {
    if (MODI.L && !ya && Date.now() - MODI.t < 9e5) return MODI.L; var db = await dbYa(), x = null;
    if (db) {
      var d = await db.collection('modelos').doc('_indice').get(); if (dbEx(d)) x = jc(d.data());
      else if (solo) x = { L: MODI.L || [], ley: MODI.ley }; else if (!window.ASE_MODE) { var s = await db.collection('modelos').get(); x = { L: s.docs.map(function (q) { var o = q.data() || {}; MODI.D[q.id] = o.d; return { id: q.id, n: o.n || 'Modelo', g: 'otros', z: '', o: 9, op: Object.keys(OPS) }; }) }; }
    } else x = MODI.L ? { L: MODI.L, ley: MODI.ley } : { L: [] };
    MODI.L = (x && x.L) || []; MODI.ley = (x && x.ley) || ''; MODI.t = db ? Date.now() : 0; return MODI.L;
  }
  /* antes de guardar se relee: si otra persona cambió algo mientras tanto, no se pisa */
  async function modGuarda(cambio) { await modIdx(1, 1); cambio(MODI.L); MODI.t = Date.now(); if (!gDb) return; return gDb.collection('modelos').doc('_indice').set(JSON.parse(JSON.stringify({ L: MODI.L, ley: MODI.ley || '', t: new Date().toISOString(), por: meNameSafe() }))); }
  function deB64(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  /* cada Word queda en memoria hasta que alguien lo cambia: ahí se vuelve a bajar */
  async function modTrae(id) {
    var x = (MODI.L || []).filter(function (y) { return y.id === id; })[0], v = (x && x.t) || '', d = MODI.D[id]; if (d && MODI.V[id] != null && MODI.V[id] !== v) d = null; MODI.V[id] = v; if (d && typeof d !== 'string') return d; if (!d) { var db = tfDb(), q = db && await db.collection('modelos').doc(id).get(); d = q && dbEx(q) && (q.data() || {}).d; } if (!d) throw new Error('ese modelo ya no está');
    return (MODI.D[id] = modSuma(await zipLee(deB64(d).buffer), x));
  }
  /* qué pide un modelo: datos, personas y cláusulas para elegir */
  var DOC_PER = { nombre: 'Nombre', dni: 'DNI', cuit: 'CUIT', nacimiento: 'Nacimiento', 'estado civil': 'Estado civil', domicilio: 'Domicilio', mail: 'Mail', nacionalidad: 'Nacionalidad' };
  function docScan(F) {
    if (F._scan) return F._scan; var R = { K: [], S: [], P: {}, F: {} }, V = {};
    docxPartes(F).forEach(function (n) {
      wTodos(xmlLee(F[n]), 'p').forEach(function (p) {
        if (p.textContent.indexOf('{{') < 0) return; var tx = docTexto(docTrozos(p)), m, rol = '', cl = '', par = ''; DOC_RE.lastIndex = 0;
        while ((m = DOC_RE.exec(tx))) {
          var t = m[1], c = m[2], d = m[3] == null ? '' : m[3].slice(1), q;
          if (t === '#') { rol = c.replace(/ \d+$/, ''); R.P[rol] = R.P[rol] || {}; } else if (t === '/') { if (c) cl = par; else rol = ''; }
          else if (t === '?') { cl = c; var qd = tx.slice(m.index); if (qd.split('{{?').length > qd.split('{{/?}}').length) par = c; /* sin su propio cierre: es todo el párrafo */ if (R.S.indexOf(c) < 0) R.S.push(c); }
          else if (/^firmas /.test(c)) c.slice(7).split(',').forEach(function (r) { r = r.replace(/=.*/, '').trim().replace(/ \d+$/, ''); R.F[r] = 1; if (/^(comprador|vendedor)$/.test(r)) R.P[r] = R.P[r] || {}; });
          else if (rol && DOC_PER[c]) R.P[rol][c] = 1;
          else if ((q = /^(comprador|vendedor)(?: 1)?(?: (.*))?$/.exec(c)) && (!q[2] || DOC_PER[q[2]])) { R.P[q[1]] = R.P[q[1]] || {}; R.P[q[1]][q[2] || 'nombre'] = 1; if (/ 1 /.test(c)) R.uno = 1; }
          else { var k = docBase(c)[0]; if (!V[k]) { V[k] = { k: k, s: cl, d: d }; R.K.push(V[k]); } else { if (!V[k].d) V[k].d = d; if (!cl) V[k].s = ''; } }
        }
      });
    }); F._scan = R; return R;
  }
  function docBase(c) { var m = /^(.*?) (letras|numero|signo|dia|mes|anio|minuscula)$/.exec(c); return m ? [m[1], m[2]] : [c, '']; }

  /* ----- la operación de donde salen los datos: una reserva, un cierre o una carpeta suelta («papeles») ----- */
  var PAP = { L: [], ok: false, t: 0, de: '' };
  function papDb() { var M = window.ASE_MODE; return M ? (aseLive() ? aseDb : gDb) : gDb; }
  /* las de la oficina o las de un asesor (también en la vista previa): si cambia de quién son, se vuelven a leer */
  async function papCarga(seg) {
    await dbYa(); var M = window.ASE_MODE, de = M ? M.asesorId + (aseLive() ? '' : '*') : ''; if (PAP.de !== de) { PAP.L = []; PAP.ok = false; PAP.de = de; }
    if (PAP.ok && Date.now() - PAP.t < (seg || 600) * 1000) return; var db = papDb(), t0 = isoLoc(); if (!db) { PAP.ok = true; return; }
    /* el asesor: las suyas y las de las operaciones que comparte */
    var c = db.collection('papeles'), Y = {}, N = [], R = await Promise.all(M ? [c.where('ase', '==', M.asesorId).get(), c.where('ases', 'array-contains', M.asesorId).get().catch(function () { return null; })] : [c.where('u', '>=', isoDia(150)).get()]); if (PAP.de !== de) return;
    R.forEach(function (s) { if (s) s.docs.forEach(function (d) { if (Y[d.id]) return; Y[d.id] = 1; N.push(Object.assign(clone(d.data() || {}), { id: d.id })); }); }); PAP.L = PAP.L.filter(function (p) { return (p._n || (p.u || '') >= t0) && !Y[p.id]; }).concat(N); PAP.ok = true; PAP.t = Date.now(); papCuadra();
  }
  function papDe(id) { return PAP.L.filter(function (p) { return p.id === id; })[0] || null; }
  /* una carpeta nueva no se guarda hasta que se escribe algo */
  function papCrea(o) { var p = Object.assign({ id: uid() + Date.now().toString(36), V: {}, S: {}, L: [], P: {}, t: isoLoc(), _n: 1 }, o); p.u = p.t; PAP.L.unshift(p); return p.id; }
  /* H (hechos), F (firmados) y E (marcas de cada paso) son listas por clave: se suma lo nuevo sin tocar lo que agregó el otro. El resto se reemplaza */
  function papSet(id, f) {
    var p = papDe(id), nue = !p || p._n, S = { u: isoLoc(), por: meNameSafe() }, A = {}, B = {}, W = []; if (!p) { p = { id: id }; PAP.L.unshift(p); } delete p._n;
    Object.keys(f).forEach(function (k) { if (/^[HFE]$/.test(k)) { p[k] = Object.assign({}, p[k] || {}, f[k]); B[k] = f[k]; } else { p[k] = f[k]; A[k] = f[k]; } }); Object.assign(p, S); if (window.ASE_MODE && !aseLive()) return Promise.resolve();
    var o = JSON.parse(JSON.stringify(p)), db = papDb(); delete o.id; if (!db) return Promise.resolve(); var r = db.collection('papeles').doc(id); if (nue) return gW(r.set(o));
    if (Object.keys(A).length) W.push(r.update(JSON.parse(JSON.stringify(Object.assign(A, S))))); if (Object.keys(B).length) W.push(r.set(JSON.parse(JSON.stringify(Object.assign(B, S))), { merge: true })); return gW(Promise.all(W));
  }
  function papBorra(id) { if (window.ASE_MODE && !aseLive()) { toast('Es una vista previa: no se guarda nada.'); return Promise.resolve(); } PAP.L = PAP.L.filter(function (p) { return p.id !== id; }); var db = papDb(); return db ? gW(db.collection('papeles').doc(id).delete()) : Promise.resolve(); }
  /* C: todo lo que hace falta saber de la operación, leído en el momento */
  function carp(q) {
    var d = q.c === 'papeles' ? papDe(q.id) : gGet(q.c, q.id); if (!d) return null; var C = { q: q, d: d, r: d };
    if (q.c === 'papeles') C.r = { propiedad: d.dir || '', localidad: d.loc || '', juris: d.z || '', operacion: d.op || 'venta', pago: d.f || '', tokko: d.tid ? { id: d.tid } : null, partes: d.P || {}, fecha: '', precio: d.op === 'venta' || d.mon === 'U$S' ? d.pr || null : null, alqMes: d.op === 'venta' ? null : d.pr || null, precioMon: d.mon || (d.op === 'venta' ? 'U$S' : '$'), pagos: [], asesorIds: d.ase ? [d.ase] : [], lados: null };
    else if (q.c === 'cierres') C.r = Object.assign({}, d, { propiedad: d.direccion || '', precio: d.valor, precioMon: d.moneda, pagos: [] });
    /* una reserva guarda sus documentos en su carpeta, que también ve el asesor; un cierre viejo, en el mismo cierre */
    var k = C.k = q.c === 'papeles' ? d : q.c === 'reservas' ? papRes(d) : null; C.V = (k ? k.V : d.docv) || {}; C.S = (k ? k.S : d.docc) || {}; C.F = (k ? k.F : d.docf) || {}; C.E = (k ? k.E : d.doce) || {}; C.cf = k ? k.cf : d.doccf; if (k && q.c === 'papeles' && k.res) C.res = gGet('reservas', k.res);
    C.L = ((k ? k.L : d.docl) || []).concat(Object.values((k ? k.H : d.doch) || {})).filter(function (l) { return l && l.m && !l.z; }).sort(function (a, b) { return a.t < b.t ? -1 : 1; }); C.ant = C.L.filter(function (l) { return l.x && PSO.res.re.test(l.m); }).map(function (l) { return l.t.slice(0, 10); }).pop() || '';
    C.z = C.r.juris || jurisDe(C.r.localidad); C.op = C.r.operacion || 'venta'; C.f = C.r.pago || ''; C.dir = dirCorta(C.r.propiedad || '') || 'Sin dirección';
    C.P = function (k) { return partesDe(C.r, k); }; C.lados = C.r.lados || C.r.asesorIds ? rLados(Object.assign({ asesorIds: [] }, C.r)) : null; if (q.c === 'papeles') C.lados = { v: { nos: true, ase: d.ase || '' }, c: { nos: true, ase: d.ase || '' } };
    C.pide = function (k) { return !!C.scan && C.scan.K.some(function (x) { return x.k === k; }); };
    C.tid = C.r.tokko && (C.r.tokko.id != null ? C.r.tokko.id : C.r.tokko);
    C.emit = function (re) { var x = C.L.filter(function (l) { return !l.x && re.test(l.m); }).pop(); return x ? x.t.slice(0, 10) : ''; };
    C.pago = function (t, m) { var p = rPagos(C.r).filter(function (y) { return (y.tipo || 'reserva') === t && +y.monto && (!m || (y.moneda || 'U$S') === m); })[0]; return p ? +p.monto : null; };
    C.tot = function () { var s = rPagos(C.r).reduce(function (a, p) { return a + ((p.moneda || 'U$S') === 'U$S' ? +p.monto || 0 : 0); }, 0); return s || C.v('reserva'); };
    /* si no está escrito ni sale de la operación, lo que dicen los papeles de la propiedad */
    C.leg = function () { if (C._leg === undefined) { var h = null; try { h = pplDe(C); } catch (e) {} C._leg = (h && h.get()) || null; } return C._leg; };
    C.v = function (k, def) { var x = C.V[k]; if (x === ' ') return ''; if (x != null && x !== '') return x; var D = DOC_K[k], a = D && D[2] ? D[2](C) : null; if (a == null || a === '') a = ((C.leg() || {}).esc || {})[k]; if (k === 'subparcela' && (a == null || a === '') && C.v('parcela')) a = '-'; /* la mayoría no tiene: con la parcela puesta no se pregunta */ return a != null && a !== '' ? a : def || ''; };
    return C;
  }
  function carpSet(q, f) {
    if (q.c === 'papeles') { if (window.ASE_MODE && f.P && (papDe(q.id) || {}).res) f = Object.assign({ Pa: 1 }, f); return papSet(q.id, f); }
    var M = { P: 'partes', f: 'pago', z: 'juris', op: 'operacion', loc: 'localidad' }, o = {}, d = gGet(q.c, q.id), W = [], X = { V: 'docv', S: 'docc', L: 'docl', cf: 'doccf' }, Y = { H: 'doch', F: 'docf', E: 'doce' };
    Object.keys(f).forEach(function (k) { if (M[k]) o[M[k]] = f[k]; else if (q.c === 'cierres' && X[k]) o[X[k]] = f[k]; else if (q.c === 'cierres' && Y[k]) o[Y[k]] = Object.assign({}, d[Y[k]] || {}, f[k]); }); if (Object.keys(o).length) W.push(gUpd(q.c, q.id, o));
    if (q.c === 'reservas') { var p = papRes(d) || papDeRes(d); W.push(papSet(p.id, f)); } return Promise.all(W);
  }
  function carpDe(d) { return d.propiedad != null || !('direccion' in d) ? { c: 'reservas', id: d.id } : d.reservaId && gGet('reservas', d.reservaId) ? { c: 'reservas', id: d.reservaId } : { c: 'cierres', id: d.id }; }

  /* ----- cada dato: rótulo, tipo y de dónde sale si nadie lo escribió. u: dólares · p: pesos · m: la moneda del modelo · a: la moneda de la operación · n: número · f: fecha · h: hora · t: texto · x: texto largo · c: % de honorarios · s: asesor · e: elegir ----- */
  function domLoc(C) { var i = listFind('localidades', C.r.localidad); return { loc: C.v('localidad'), part: C.v('partido') || (i && i.partido) || '' }; }
  function mesesMas(f, n, d) { if (!f) return ''; var a = +f.slice(0, 4), m = +f.slice(5, 7) - 1 + Math.round(+n || 0), x = new Date(a, m, 1, 12), ult = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); x.setDate(Math.min(+f.slice(8, 10), ult)); x.setDate(x.getDate() + (d || 0)); return dayStr(x); }
  function aseDeDoc(C) { var L = C.lados || {}, v = L.v || {}, c = L.c || {}; return C.m && /aut-|fondo-aut/.test(C.m.id) ? v.ase || c.ase || '' : c.ase || v.ase || ''; }
  /* lo pactado en la autorización de la misma propiedad: pasa solo a la reserva, la aceptación y el contrato */
  function autPap(C) { if (C._aut === undefined) C._aut = C.tid ? PAP.L.filter(function (p) { return p.g === 'autorizacion' && !p.res && p !== C.d && +p.tid === +C.tid && (p.op || 'venta') === C.op; }).sort(function (a, b) { return (a.u || '') < (b.u || '') ? 1 : -1; })[0] || null : null; return C._aut; }
  function autV(C, k) { var p = autPap(C), v = p && (p.V || {})[k]; return v == null || v === ' ' ? '' : v; }
  /* qué alquiler es: por el documento que se hace, lo que dice la reserva o lo que ya se hizo */
  function alqEs(C) { var t = ((C.m || {}).id || '') + ' ' + (C.f || ''); return C.op !== 'alquiler' && !/vivienda|comercial/.test(t) ? '' : /comercial/i.test(t) ? 'c' : /vivienda/i.test(t) ? 'v' : C.emit(/-alq-comercial$/) ? 'c' : C.emit(/-alq-vivienda$/) ? 'v' : ''; }
  var DOLT = 'DÓLARES ESTADOUNIDENSES';
  var DOC_K = {
    'ajuste meses': ['Cada cuántos meses se ajusta', 'n', function (C) { return autV(C, 'ajuste meses') || (alqEs(C) === 'v' ? 3 : ''); }], 'indice': ['Con qué índice se ajusta', 't', function (C) { return autV(C, 'indice'); }],
    'vence contraoferta': ['Hasta qué día vale la contraoferta', 'f', function () { return habiles(todayStr(), 2); }], 'vence contraoferta hora': ['Hasta qué hora vale', 'h', function () { return '18:00'; }],
    'precio final': ['Precio acordado', 'u', function (C) { return (C.emit(/acept-contraoferta/) && C.v('contraoferta')) || C.v('precio'); }], 'honorarios desistimiento': ['Cuánto paga de honorarios', 'u'], 'multa comodato': ['Multa por día si no la devuelve', 'u', function () { return 100; }],
    'motivo devolucion': ['Por qué se devuelve', 't', null, [['Sin acuerdo', 'no haberse llegado a un acuerdo'], ['Crédito no otorgado', 'no haberse otorgado el crédito hipotecario'], ['Papeles del vendedor', 'no estar completa la documentación de la parte vendedora']]], 'moneda banco': ['En qué moneda y a qué cambio paga el banco', 't'],
    'elige escribania': ['Quién elige la escribanía', 'e', function (C) { return C.f === 'Emprendimiento' ? 'VENDEDORA' : 'COMPRADORA'; }, ['COMPRADORA', 'VENDEDORA']], 'sellado boleto': ['Impuesto de sellos', 'e', function (C) { return C.f === 'Emprendimiento' ? 'será, si corresponde, a cargo de “EL COMPRADOR”' : 'será abonado por ambas partes en partes iguales'; }, ['será abonado por ambas partes en partes iguales', 'será, si corresponde, a cargo de “EL COMPRADOR”', 'será abonado conforme los usos notariales vigentes']],
    'moneda temporario': ['Moneda', 'e', function (C) { var v = autV(C, 'moneda temporario'); if (v) return v; if (C.emit(/temporario-usd$/)) return DOLT; if (C.emit(/temporario-ars$/)) return 'PESOS'; return C.r.precioMon === 'U$S' || (C.m && /-aut-/.test(C.m.id) && !C.d.mon) ? DOLT : 'PESOS'; }, ['PESOS', DOLT]],
    'cbu': ['CBU o alias del propietario', 't'], 'lugar pago': ['Dónde se paga en efectivo', 't'], 'aseguradora': ['Aseguradora', 't'], 'poliza': ['Número de póliza', 't'], 'fiador mail': ['Fiador: mail', 't'], 'plazo deposito': ['En cuántos días se devuelve el depósito', 'n'], 'inventario fondo': ['Qué incluye el fondo de comercio', 'x'],
    'hoy': ['Fecha del documento', 'f', function () { return todayStr(); }],
    'reserva': ['Reserva que entrega', 'u', function (C) { return C.pago('reserva', 'U$S'); }], 'reserva alq': ['Reserva que entrega', 'a', function (C) { return C.pago('reserva'); }], 'refuerzo': ['Refuerzo', 'u', function (C) { return C.pago('refuerzo', 'U$S'); }],
    'precio': ['Precio', 'u', function (C) { return C.r.precioMon !== '$' && (C.op === 'venta' || C.q.c === 'papeles') ? C.r.precio : null; }], 'contraoferta': ['Precio de la contraoferta', 'u'],
    'pago boleto': ['Se paga al firmar el boleto', 'u', function (C) { return C.f === 'Emprendimiento' ? C.v('precio') : null; }, function (C) { var p = +C.v('precio'); return p ? ['30% del precio: U$S ' + fmtN(p * .3), Math.round(p * .3)] : null; }],
    'pago escritura': ['Se paga al escriturar', 'u', function (C) { return C.v('precio'); }], 'entregado': ['Total entregado, con el refuerzo', 'u', function (C) { return C.tot(); }],
    'sena': ['Cuánto se le adelanta', 'u', function (C) { return C.tot(); }], 'saldo sena': ['Saldo que queda', 'u', function (C) { var p = +C.v('precio'), s = +C.v('sena'); return p && s ? p - s : null; }], 'publicacion': ['Precio de publicación', 'u'],
    'precio alq': ['Alquiler por mes', 'a', function (C) { return C.r.alqMes; }], 'alquiler alq': ['Alquiler por mes', 'a', function (C) { return C.r.alqMes; }], 'alquiler': ['Alquiler por mes', 'm', function (C) { return C.r.precioMon === monDe(C, 'alquiler') ? C.r.alqMes : null; }], 'alquiler resto': ['Alquiler por mes, resto del contrato', 'p'],
    'total contrato': ['Total del contrato', 'm', function (C) { var s = 0; for (var i = 1; i < 5; i++) s += 6 * (+C.v('semestre ' + i) || 0); return s || (+C.v('alquiler') || 0) * (+C.v('meses') || 0) || null; }],
    'deposito': ['Depósito', 'm', function (C) { return C.v('alquiler') || C.v('precio') || null; }], 'multa': ['Multa por incumplimiento', 'p'], 'multa entrega': ['Multa por no devolverla a tiempo', 'p'], 'ingreso': ['Paga al ingresar', 'p'],
    'semestre 1': ['Alquiler, primer semestre', 'p'], 'semestre 2': ['Alquiler, segundo semestre', 'p'], 'semestre 3': ['Alquiler, tercer semestre', 'p'], 'semestre 4': ['Alquiler, cuarto semestre', 'p'],
    'honorarios comprador': ['Honorarios de quien compra o alquila', 'c', function (C) { return honDe(C, 'c'); }], 'honorarios vendedor': ['Honorarios del propietario', 'c', function (C) { var h = honDe(C, 'v'), t; if (h == null) h = autV(C, 'honorarios vendedor'); if (h !== '') return h; t = C.z === 'CABA' ? alqEs(C) : ''; return t === 'v' ? 4.15 : t === 'c' ? 5 : ''; }],
    'vence reserva': ['Hasta qué día puede responder', 'f'], 'vence hora': ['Hasta qué hora', 'h', function () { return '18:00'; }],
    'fecha reserva': ['Fecha de la reserva', 'f', function (C) { return C.emit(/reserva-|alq-(viv|com|temp)/) || C.r.fecha; }], 'fecha aceptacion': ['Cuándo aceptó', 'f', function (C) { return C.emit(/-aceptacion/); }], 'fecha contraoferta': ['Fecha de la contraoferta', 'f', function (C) { return C.emit(/^(caba|pba)-contraoferta/); }], 'fecha aceptacion contraoferta': ['Cuándo se aceptó la contraoferta', 'f', function (C) { return C.emit(/acept-contraoferta/); }],
    'fecha reserva previa': ['Fecha de la reserva anterior', 'f', function (C) { return C.q.otra ? C.emit(PSO.res.re) || C.r.fecha || '' : C.ant; }],
    'fecha refuerzo': ['Fecha del refuerzo', 'f', function (C) { var p = rPagos(C.r).filter(function (y) { return y.tipo === 'refuerzo'; })[0]; return C.emit(/^(caba|pba)-refuerzo/) || (p && p.fecha) || ''; }],
    'firma': ['Cuándo se firma el contrato', 'f', function (C) { return C.r.fechaFirma; }], 'inicio': ['Empieza el', 'f'], 'fin': ['Termina el', 'f', function (C) { var i = C.v('inicio'), d = +C.V.dias; return !i ? '' : C.pide('meses') && +C.v('meses') ? mesesMas(i, +C.v('meses'), -1) : C.pide('anios') ? mesesMas(i, (+C.v('anios') || 0) * 12, -1) : C.pide('dias') && d ? addDaysStr(i, d) : ''; }],
    'fecha contrato': ['Fecha del contrato', 'f'], 'fecha rescision': ['Se rescinde el', 'f'], 'fecha dominio': ['Fecha del informe de dominio', 'f'], 'fecha inhibicion': ['Fecha del informe de inhibición', 'f'],
    'plazo boleto': ['Días para firmar el boleto', 'n'], 'plazo escritura': ['Días para escriturar', 'n'], 'prorroga dias': ['Días de prórroga', 'n'], 'comodato': ['Días de comodato', 'n'], 'dias': ['Cantidad de días', 'n', function (C) { var i = C.V.inicio, f = C.V.fin; return i && f && f > i ? Math.round((parseDay(f) - parseDay(i)) / 864e5) : ''; }],
    'meses': ['Duración en meses', 'n', function (C) { return C.r.meses || autV(C, 'meses') || (alqEs(C) === 'v' ? 24 : ''); }], 'anios': ['Duración en años', 'n', function (C) { return C.r.meses ? Math.round(C.r.meses / 12) || '' : 2; }], 'ejemplares': ['Cuántos ejemplares', 'n', function () { return 3; }], 'vigencia': ['Días hábiles de vigencia', 'n', function () { return 90; }],
    'ajuste': ['Ajuste por semestre (%)', 't'], 'colega nombre': ['Nombre del colega', 't', function (C) { return C.lados && C.lados.c && !C.lados.c.nos ? C.lados.c.inmob : ''; }], 'colega matricula': ['Matrícula del colega', 't'], 'colega porcentaje': ['Qué parte de los honorarios le toca (%)', 't'],
    'direccion': ['Calle y número', 't', function (C) { return dirLimpia(C.r.propiedad || ''); }], 'localidad': ['Localidad', 't', function (C) { return C.z === 'CABA' ? '' : C.r.localidad; }], 'partido': ['Partido', 't', function (C) { var i = listFind('localidades', C.r.localidad); return (i && i.partido && i.partido !== 'CABA' && i.partido) || ''; }],
    'circunscripcion': ['Circunscripción', 't'], 'seccion': ['Sección', 't'], 'manzana': ['Manzana', 't'], 'parcela': ['Parcela', 't'], 'subparcela': ['Subparcela', 't'], 'partida': ['Partida', 't'], 'matricula': ['Matrícula del inmueble', 't'],
    'entre calles': ['Entre qué calles', 't'], 'unidad': ['Unidad', 't'], 'banco': ['Banco que da el crédito', 't'], 'banco hipoteca': ['Banco de la hipoteca', 't'], 'sucesion': ['Nombre de la sucesión', 't'], 'venta previa': ['Dirección de la que vende quien compra', 't'], 'inventario': ['Qué queda en la propiedad', 'x'], 'observaciones': ['Observaciones', 'x'], 'observaciones alq': ['Observaciones', 'x'],
    'jurisdiccion': ['Jurisdicción para la firma', 't', function (C) { return C.z === 'CABA' ? 'la Ciudad de Buenos Aires' : C.v('partido'); }], 'lugar': ['Lugar de firma', 't', function (C) { return C.z === 'CABA' ? 'la Ciudad de Buenos Aires' : 'Olivos, Provincia de Buenos Aires'; }], 'ciudad': ['Ciudad donde se firma', 't', function (C) { return C.z === 'CABA' ? 'Buenos Aires' : 'Olivos'; }],
    'tribunales': ['Tribunales', 't', function (C) { return C.z === 'CABA' ? 'la Ciudad de Buenos Aires' : 'San Isidro'; }], 'registro': ['Registro de la', 't', function (C) { return C.z === 'CABA' ? 'Ciudad' : 'Provincia'; }], 'moneda contrato': ['Moneda del contrato', 't', function (C) { return C.r.precioMon === 'U$S' ? 'DÓLARES ESTADOUNIDENSES BILLETE' : 'PESOS ARGENTINOS BILLETE'; }],
    'forma del saldo': ['Cómo se paga el saldo', 'x'], 'forma de pago': ['Forma de pago pactada', 't', function (C) { return { Escritura: 'el total al firmar la Escritura Traslativa de Dominio', Boleto: 'una parte al firmar el Boleto de Compraventa y el saldo al escriturar', 'Crédito': 'con crédito hipotecario, al firmar la Escritura Traslativa de Dominio', Emprendimiento: 'al firmar el Boleto de Compraventa' }[C.f] || ''; }],
    'garantia a': ['Garantía, opción A', 't'], 'garantia b': ['Garantía, opción B', 't'], 'garantia inmueble': ['Inmueble en garantía', 'x'], 'duracion minima': ['Duración mínima', 't', function (C) { return (C.r.meses || 24) + ' meses'; }], 'causal': ['Otra causa de rescisión', 't'], 'destino': ['Destino del local', 't'],
    'acto': ['Qué se firma', 'e', function (C) { return /^(Boleto|Emprendimiento)$/.test(C.f) && !C.emit(/^boleto$/) && C.m && /prorroga/.test(C.m.id) ? 'Boleto de Compraventa' : 'la Escritura Traslativa de Dominio'; }, ['la Escritura Traslativa de Dominio', 'Boleto de Compraventa']], 'destino sena': ['Para qué usa ese dinero', 't'],
    'escribano': ['Escribano', 't'], 'informe dominio': ['Número del informe de dominio', 't'], 'informe inhibicion': ['Número del informe de inhibición', 't'], 'hora salida': ['Hora de salida', 'h', function () { return '10:00'; }], 'otros inmuebles': ['Cochera, baulera u otros', 't'],
    'fiador nombre': ['Fiador: nombre', 't'], 'fiador dni': ['Fiador: DNI', 't'], 'fiador domicilio': ['Fiador: domicilio', 't'], 'conyuge nombre': ['Cónyuge: nombre', 't', function (C) { return autV(C, 'conyuge nombre'); }], 'conyuge dni': ['Cónyuge: DNI', 't', function (C) { return autV(C, 'conyuge dni'); }], 'conyuge domicilio': ['Cónyuge: domicilio', 't', function (C) { return autV(C, 'conyuge domicilio'); }],
    'asesor': ['Asesor que interviene', 's', function (C) { return aseDeDoc(C); }], 'asesor dni': ['DNI del asesor', 't', function (C) { var a = gGet('asesores', C.v('asesor')), d = a && (a.dni || (window.ASE_MODE && (diaDe(a.id).perfil || {}).dni)); return d ? dniFmt(d) : ''; }],
    'cantidad titulares': ['Cuántos titulares', 'n', function (C) { return C.P('v').length || ''; }], 'cantidad compradores': ['Cuántos compran', 'n', function (C) { return C.P('c').length || ''; }]
  };
  /* lo que sale de una cuenta o del texto: no se pregunta */
  var DOC_CALC = /^(saldo|clausulas emprendimiento|anexo refuerzo|anexo notif refuerzo|desde \d|hasta \d|direccion completa|direccion y localidad|direccion edificio)$/;
  var DOC_S = {
    'proforma': ['Proforma de gastos', 'Quien compra presenta el presupuesto de su escribanía antes de que acepten.'], 'colega': ['Interviene un colega', 'Otra inmobiliaria o corredor, con su parte de los honorarios.', function (C) { var c = (C.lados || {}).c || {}; return C.q.c !== 'papeles' && c.nos === false && !!c.inmob; }], 'con inventario': ['Inventario', 'Lo que queda en la propiedad.'],
    'reserva previa': ['Reemplaza una reserva anterior', 'Acordaron otras condiciones: la anterior queda sin efecto y el dinero pasa a esta.', function (C) { return !!(C.q.otra || C.ant); }], 'con inquilino': ['Sujeta a que el inquilino desocupe', 'Está alquilada: si no se desocupa a tiempo, se devuelve el dinero.'], 'linea obs': 0,
    'con comodato': ['Comodato', 'El vendedor sigue unos días en la propiedad después de escriturar.'], 'con sucesion': ['Sucesión', 'Venden los herederos, con tracto abreviado.'], 'con hipoteca': ['Hipoteca', 'El vendedor la cancela antes de escriturar o en el mismo acto.'], 'con reubicacion': ['Sujeta a que el vendedor consiga dónde mudarse', ''], 'con venta previa': ['Sujeta a que quien compra venda la suya', ''],
    'observaciones': ['Otra aclaración', 'Un párrafo con tus palabras.'], 'conyuge firma': ['Firma también el cónyuge', 'Del propietario.', function (C) { var p = autPap(C); return !!(p && (p.S || {})['conyuge firma']); }],
    'con honorarios': ['Paga los honorarios', 'Si no se tilda, el acta dice que no se le reclama nada.'], 'en cuotas': ['El saldo se paga en cuotas', 'Declara los fondos del anticipo, no los de todo el precio.'], 'en efectivo': ['El alquiler se paga en efectivo', 'Si no se tilda, va por transferencia.'], 'con caucion': ['Seguro de caución', 'En lugar del fiador.'], 'con inventario fondo': ['Inventario del fondo', 'Instalaciones, mercadería, nombre, habilitación y empleados.'],
    'papel': 0, 'contractia': 0, 'zona caba': 0, 'zona pba': 0, 'fondos en mano': 0, 'fondos propios': 0, 'con salvedad': 0, 'por transferencia': 0, 'con fiador': 0, 'sin posesion': 0, 'sin honorarios': 0, 'motivo devolucion': 0, 'moneda banco': 0, 'plazo deposito': 0, 'con posesion': ['Se entrega la posesión con el boleto', '', function () { return true; }], 'sexta ampliada': ['Cláusula sexta ampliada', 'Libera al locador de los artículos 1200 a 1203 y 1220 del Código.'], 'entre calles': 0, 'unidad': 0, 'con saldo': 0, 'sin observaciones': 0, 'observa': 0, 'sexta comun': 0
  };
  function docSi(C, k) {
    var S = C.scan ? C.scan.S : []; function on(x) { return C.S[x] != null ? !!C.S[x] : !!(DOC_S[x] && DOC_S[x][2] && DOC_S[x][2](C)); }
    if (k === 'sin observaciones') return !S.some(function (x) { return DOC_S[x] !== 0 && x !== 'conyuge firma' && on(x); }); if (k === 'observa') return ['colega', 'observaciones', 'reserva previa', 'con inquilino'].some(function (x) { return S.indexOf(x) >= 0 && on(x); }); if (k === 'linea obs') return !!(C.v('observaciones') || C.v('observaciones alq')) || !(on('reserva previa') || on('con inquilino'));
    if (k === 'con saldo') return +C.v('precio') > +C.v('pago boleto') && +C.v('pago boleto') > 0; if (k === 'sexta comun') return !on('sexta ampliada');
    if (k === 'papel' || k === 'contractia') return !C.contr === (k === 'papel'); if (k === 'zona caba' || k === 'zona pba') return (C.z === 'CABA') === (k === 'zona caba'); if (k === 'con salvedad') return on('con inquilino') || on('con comodato') || on('con reubicacion');
    if (k === 'fondos en mano' || k === 'fondos propios') return !on(C.f === 'Emprendimiento' ? 'en cuotas' : 'con venta previa'); if (k === 'por transferencia') return !on('en efectivo'); if (k === 'con fiador') return !on('con caucion'); if (k === 'sin posesion') return !on('con posesion'); if (k === 'sin honorarios') return !on('con honorarios'); if (DOC_OPC.test(k)) return DOC_K[k] && k !== 'observaciones' ? !!C.v(k) : on(k); if (k === 'entre calles' || k === 'unidad') return !!C.v(k); return on(k);
  }
  function honDe(C, l) { var x = (C.lados || {})[l] || {}; return C.q.c !== 'papeles' && x.nos && +x.pct ? Math.round(x.pct * 1e4) / 100 : null; }
  function defPct(d) { var m = /(\d+(?:,\d+)?)\s*%/.exec(d || ''); return m ? +m[1].replace(',', '.') : null; }
  var DOC_OPC = /^(entre calles|unidad|observaciones.*|otros inmuebles|fiador mail|motivo devolucion|moneda banco|plazo deposito)$/;
  function defLin(d) { return !d || /_{2,}|…|\.{4,}|^[\s_.…$()\[\]\/@-]*$|^X+$/.test(d); }   /* lo que viene en el modelo es una línea para completar, no un texto */

  /* ----- cómo se escribe cada cosa ----- */
  function numTx(n) { n = +n; return Number(n).toLocaleString('es-AR', { maximumFractionDigits: 2 }); }
  function letTx(n) { n = Math.abs(+n || 0); var c = Math.round((n - Math.floor(n)) * 100); return numLetras(n).toUpperCase() + (c ? ' CON ' + (c < 10 ? '0' : '') + c + '/100' : ''); }
  function pctLt(p) { var s = String(p).split('.'); return numLetras(+s[0]).toUpperCase() + (s[1] ? ' con ' + numLetras(+s[1]).toUpperCase() : ''); }
  function pctFmt(p, def) { var n = String(p).replace('.', ','); if (defPct(def) === +p) return def; return /por ciento \(/.test(def) ? pctLt(p) + ' por ciento (' + n + '%)' : /POR CIENTO\)/.test(def) ? n + '% (' + pctLt(p).toUpperCase() + ' POR CIENTO)' : n + '%'; }
  function genero(x) { var n = norm(x.nac || ''), c = String(x.cuit || '').slice(0, 2); return /a$/.test(n) ? 'F' : /(o|es|ol|an)$/.test(n) ? 'M' : c === '27' ? 'F' : c === '20' ? 'M' : ''; }
  function gen(t, x) { var g = genero(x); return g ? String(t || '').replace(/([a-záéíóú]+)o\/a\b/g, function (_, r) { return r + (g === 'F' ? 'a' : 'o'); }) : t || ''; }
  /* «la calle Carlos Villate 5309», «la Av. Maipú 2463», «el Pasaje Bollini 20» */
  function domFrase(t) { t = String(t || '').trim(); return !t || /^(la|el|los|las)\s/i.test(t) ? t : /^(av|avda|avenida|diagonal|ruta|autopista|colectora|calle|costanera|plaza)\b/i.test(t) ? 'la ' + t.replace(/^Calle\b/, 'calle') : /^(pasaje|pje|boulevard|bulevar|bv|blvd|paseo|camino|barrio|edificio|lote|country)\b/i.test(t) ? 'el ' + t : 'la calle ' + t; }
  function dirDoc(C) { return String(C.v('direccion') || '').replace(/\s+Piso\s+/i, ', piso ').replace(/,?\s+(?:Departamento|Depto\.?|Dto\.?)\s+/i, ', departamento ').replace(/,\s*,/g, ','); }
  function perVal(x, k, def) { return k === 'nombre' ? x.n : k === 'dni' ? dniFmt(x.dni) : k === 'cuit' ? cuitFmt(x.cuit) : k === 'nacimiento' ? dmy(x.fn) : k === 'estado civil' ? gen(x.ec, x) : k === 'mail' ? x.m : k === 'nacionalidad' ? x.nac : k === 'domicilio' ? (/^(la )?calle/i.test(def) ? (/^calle/i.test(def) ? domFrase(x.dom).replace(/^la calle /, 'calle ') : domFrase(x.dom)) : x.dom) : ''; }
  function monDe(C, k) { var t = (DOC_K[k] || [])[1]; if (C.pide && C.pide('moneda temporario') && (/^[pm]$/.test(t) || k === 'publicacion')) return C.v('moneda temporario') === DOLT ? 'U$S' : '$'; return t === 'p' ? '$' : t === 'm' ? (C.m && /usd|aut-alq-temporario/.test(C.m.id) ? 'U$S' : '$') : t === 'a' ? C.V['moneda'] || C.r.precioMon || '$' : 'U$S'; }

  /* el que responde por cada marca del modelo. X.vac junta lo que quedó sin completar */
  function docResp(C, contr) {
    var X = { vac: {} }, P = { vendedor: C.P('v'), comprador: C.P('c') }, viejo = null; C.contr = !!contr;
    function une(L, f) { return L.map(f).filter(Boolean).filter(function (x, i, A) { return A.indexOf(x) === i; }).join(' y '); }
    function falta(k, v) { if ((v == null || v === '') && !DOC_OPC.test(k)) X.vac[(DOC_K[k] || [])[0] || k.charAt(0).toUpperCase() + k.slice(1)] = 1; return v == null ? '' : v; }
    X.per = function (r, n) { var L = (P[r] || []).slice(); if (!L.length) while (L.length < n) L.push({}); return L; };
    X.si = function (k) { return docSi(C, k); };
    X.val = function (c, def, per, ant) {
      var b = docBase(c), k = b[0], p = b[1], m, v;
      if (per && DOC_PER[c]) return falta(DOC_PER[c] + (per.n ? ' de ' + per.n : ''), perVal(per, c, def));
      if ((m = /^(comprador|vendedor)( 1)?(?: (.*))?$/.exec(c)) && (!m[3] || DOC_PER[m[3]])) { var L = m[2] ? [P[m[1]][+C.V.declara || 0] || {}] : P[m[1]]; return falta((DOC_PER[m[3]] || 'Nombre') + (m[1] === 'vendedor' ? ' del propietario' : ' de quien compra o alquila'), une(L, function (x) { return perVal(x, m[3] || 'nombre', def); })); }
      if (k === 'saldo') { v = +C.v('precio') - +C.v('pago boleto'); v = C.v('precio') && C.v('pago boleto') ? v : null; }
      else if (k === 'clausulas emprendimiento') return docSi(C, 'observa') ? 'TRECE (13)' : 'DOCE (12)';
      else if (k === 'anexo refuerzo' || k === 'anexo notif refuerzo') return String((C.emit(/acept-contraoferta/) ? 4 : 3) + (k === 'anexo refuerzo' ? 0 : 1));
      else if ((m = /^(desde|hasta) (\d)$/.exec(k))) v = mesesMas(C.v('inicio'), 6 * (+m[2] - (m[1] === 'desde' ? 1 : 0)), m[1] === 'hasta' ? -1 : 0);
      else if (/^direccion( completa| y localidad| edificio)?$/.test(k)) {
        v = dirDoc(C); if (!v) return falta('direccion', ''); if (k === 'direccion edificio') return domFrase(v.split(/,\s*(?:piso|departamento|unidad|uf|pb|planta|lote)\b/i)[0]); var q = domLoc(C); if (!/Domicilio:\s*$/.test(ant || '')) v = domFrase(v); if (k === 'direccion') return v;
        return v + (C.z === 'CABA' ? ', de la Ciudad Autónoma de Buenos Aires' : (q.loc ? ', de la Localidad de ' + q.loc : '') + (q.part ? ', Partido de ' + q.part : '') + (k === 'direccion completa' ? ', Provincia de Buenos Aires' : ''));
      } else v = C.v(k);
      if (!DOC_K[k] && v === '' && k !== 'saldo' && !/^(desde|hasta) \d$/.test(k)) { viejo = viejo || (function () { var D = docDatos(C.r), K = {}; Object.keys(D).forEach(function (y) { K[docClave(y)] = D[y]; }); return K; })(); v = viejo[docClave(c)] || ''; if (v) return v; }
      if ((v === '' || v == null) && !defLin(def)) return def;   /* el modelo ya trae algo escrito */
      if (/^observaciones/.test(k) && !v && contr) return 'Sin observaciones'; if (falta(k, v) === '') return '';
      var t = (DOC_K[k] || [k === 'saldo' ? 'Saldo' : '', k === 'saldo' ? 'u' : ''])[1];
      if (t === 'c') return pctFmt(v, def); if (k === 'vigencia') return v + ' (' + letTx(v) + ')'; if (k === 'venta previa') return domFrase(v); if (/ dni$/.test(k) && /^\d{6,9}$/.test(String(v).replace(/\D/g, ''))) return dniFmt(v); if (t === 's') { var a = gGet('asesores', v); return a ? aseFull(a) : v; }
      if (t === 'a') { var mo = monDe(C, k); return /^\$/.test(def) ? mo + ' ' + numTx(v) + ' (BILLETES ' + (mo === '$' ? 'PESOS ARGENTINOS ' : 'DÓLARES ESTADOUNIDENSES ') + letTx(v) + ')' : (mo === '$' ? 'pesos ' : 'dólares estadounidenses ') + letTx(v) + ' (' + mo + ' ' + numTx(v) + ')'; }
      if (p === 'letras') return letTx(v); if (p === 'minuscula') return numLetras(v); if (p === 'numero') return numTx(v); if (p === 'signo') return monDe(C, k) + ' ' + numTx(v);
      if (/^\d{4}-\d\d-\d\d/.test(v)) return p === 'dia' ? String(+v.slice(8, 10)) : p === 'mes' ? MESES[+v.slice(5, 7) - 1] : p === 'anio' ? v.slice(0, 4) : dmy(v); return String(v);
    };
    X.firmas = function (s) {
      var q = s.split('|'), pr = (q[1] || '').split('/').filter(Boolean), R = q[0].split(',').map(function (t) { var m = /^\s*([a-zá-ú]+)(?: (\d+))?\s*(?:=\s*(.+?))?\s*$/.exec(t) || []; return { r: m[1], n: +m[2] || 1, l: m[3] || '' }; }), pt = '......................................';
      function cel(x, l) { return x.n ? { n: x.n, l: [x.dni ? 'DNI ' + dniFmt(x.dni) : '', l].filter(Boolean) } : { n: '', l: ['Aclaración: ' + pt, 'DNI: ' + pt].concat(l ? [l] : []) }; }
      var G = R.map(function (t) { if (t.r === 'conyuge') return C.m.g === 'dj' || docSi(C, 'conyuge firma') ? [cel({ n: C.v('conyuge nombre'), dni: C.v('conyuge dni') }, t.l || 'Cónyuge')] : []; if (t.r === 'fiador') return docSi(C, 'con caucion') ? [] : [cel({ n: C.v('fiador nombre'), dni: C.v('fiador dni') }, t.l)]; if (t.r === 'declarante') return [cel(P.vendedor[+C.V.declara || 0] || {}, t.l)]; return X.per(t.r, t.n).map(function (x) { return cel(x, t.l); }); });
      if (R.length > 1 && R[0].l && !pr.length) { var F = [], a = G[0], b = G[1]; for (var i = 0; i < Math.max(a.length, b.length); i++) F.push([a[i], b[i]]); G.slice(2).forEach(function (g) { g.forEach(function (c) { F.push([c]); }); }); return F; }
      var L = G.reduce(function (x, y) { return x.concat(y); }, []), O = []; var pf = pr.length ? { n: pr[0], l: pr.slice(1) } : null, t = L.length + (pf ? 1 : 0), an = t === 3 || t > 4 ? 3 : 2; if (pf) { while ((L.length + 1) % an) L.push(null); L.push(pf); } for (var j = 0; j < L.length; j += an) O.push(L.slice(j, j + an)); return O;   /* el corredor firma siempre a la derecha */
    };
    X.antes = contr ? [MODI.ley || DOC_LEY] : []; return X;
  }

  /* ----- hacerlo ----- */
  function docFirma(v) { if (v) { lsSet('juntos-doc-firma', v); return v; } return lsGet('juntos-doc-firma') === 'papel' ? 'papel' : 'contractia'; }
  function docArch(C, m) { return docNom(m.n.replace(/ · /g, ' ') + ' - ' + C.dir.replace(/ · /g, ' ')); }
  async function docEmite(q, m, fm, contr, seg) {
    var F = await modTrae(m.id), C = carp(q); C.m = m; C.scan = docScan(F); var X = docResp(C, contr), R = docArma(F, X), V = Object.keys(X.vac); if (contr && dirAprox(C.v('direccion')) && C.scan.K.some(function (x) { return /^direccion/.test(x.k); })) V.unshift('Número exacto de la calle');
    if (contr && V.length && !seg) { var ok = await showModal(V.length === 1 ? 'Queda un dato sin completar' : 'Quedan ' + V.length + ' datos sin completar', el('div', { class: 'field' }, el('p', { text: 'Por Contractia no se pueden completar a mano: salen como una línea.' }), el('ul', { class: 'doc-vac' }, V.slice(0, 12).map(function (t) { return el('li', { text: t }); }), V.length > 12 ? el('li', { text: 'y ' + (V.length - 12) + ' más' }) : null)), [el('button', { type: 'button', class: 'btn ghost', text: 'Hacerlo igual', onclick: function () { closeModal('si'); } }), el('button', { type: 'button', class: 'btn primary', text: 'Completarlos', onclick: function () { closeModal('no'); } })]); if (ok !== 'si') { docForm(q, m, { ver: 1 }); return null; } }
    var fin = tasBusy(fm === 'pdf' ? 'Armando el PDF…' : 'Armando el Word…'), nom = docArch(C, m), b, av = [];
    try { if (fm === 'pdf') { var p = await docPdf(R, { titulo: nom, pie: contr ? 'Se firma electrónicamente por Contractia' : '' }); b = p.blob(); av = p.avisos; } else b = await docZip(R, nom); } finally { fin(); }
    var H = {}; if (q.otra && PSO.res.re.test(m.id)) { await carpSet(q, pasArchiva(C)); delete q.otra; } H[pasH(m.id, fm)] = { m: m.id, n: m.n, t: isoLoc(), f: fm, c: contr ? 1 : 0, por: meNameSafe(), x: 0, z: 0 }; await carpSet(q, { H: H });
    var as = !window.ASE_MODE && C.V['asesor dni'] && gGet('asesores', C.v('asesor')); if (as && !as.dni) gUpd('asesores', as.id, { dni: String(C.V['asesor dni']).replace(/\D/g, '') });   /* queda en su ficha: no se vuelve a pedir */
    if (window.ASE_MODE && aseLive() && C.V['asesor dni'] && diaPuede()) { var yo = gGet('asesores', window.ASE_MODE.asesorId); if (yo && C.v('asesor') === yo.id && !yo.dni) diaPon(yo.id, 'perfil', 'dni', String(C.V['asesor dni']).replace(/\D/g, '')); }
    var r = { b: b, n: nom + (fm === 'pdf' ? '.pdf' : '.docx'), av: av, vac: V }; saveFile(r.n, b); return r;
  }
  function diaPuedeVer() { return !window.ASE_MODE || aseLive(); }
  async function docVa(q, m, fm, contr, seg) { try { var r = await docEmite(q, m, fm, contr, seg); if (r) docListo(q, m, r, contr, fm); } catch (e) { console.error(e); toast('No se pudo hacer: ' + ((e && e.message) || 'probá de nuevo') + '.', { kind: 'error' }); docForm(q, m); } }

  /* ----- lo que falta para un documento ----- */
  function dirAprox(t) { return /\sal\s+\d+\b/i.test(t || ''); }
  function docRol(C, rol) { return parTit(C.r, rol === 'vendedor' ? 'v' : 'c'); }
  async function docForm(q, m, o) {
    o = o || {}; var F; try { F = await modTrae(m.id); } catch (e) { toast('No se pudo abrir el modelo: ' + e.message + '.', { kind: 'error' }); return; }
    var C = carp(q); if (!C) return; C.m = m; var sc = C.scan = docScan(F), V = Object.assign({}, C.V), S = Object.assign({}, C.S), INP = [], toc = false; C.V = V; C.S = S;
    function guarda() { if (!toc) return Promise.resolve(); toc = false; return carpSet(q, { V: V, S: S }); }
    function sal(fn) { return function () { Promise.resolve(guarda()).then(fn); }; }
    function auto(x) { var t = (DOC_K[x.k] || [])[1], c = V[x.k]; delete V[x.k]; var a = C.v(x.k); if (c !== undefined) V[x.k] = c; if (a === '' || a == null) a = t === 'c' ? defPct(x.d) : defLin(x.d) ? '' : x.d; return a; }
    function pinta(x, v) { var t = (DOC_K[x.k] || [])[1]; return v == null || v === '' || v === ' ' ? '' : /^[upma]$/.test(t) ? numTx(v) : t === 'c' ? String(v).replace('.', ',') : String(v); }
    /* un dato: se escribe y el resto que depende de él se acomoda solo */
    function campo(x) {
      var D = DOC_K[x.k] || [x.k.charAt(0).toUpperCase() + x.k.slice(1), 't'], t = D[1], ops = (m.ops || {})[x.k], v = V[x.k] != null && V[x.k] !== '' ? V[x.k] : auto(x), i, w, ay = D[3];
      if (ops) { i = el('select', {}, [''].concat(ops).map(function (o) { return el('option', { value: o, text: o || 'Elegí…' }); })); if (v && ops.indexOf(String(v)) < 0) i.append(el('option', { value: v, text: v })); i.value = v; }
      else if (t === 'e') i = el('select', {}, ay.map(function (o) { return el('option', { value: o, text: o.charAt(0).toUpperCase() + o.slice(1) }); })); else if (t === 's' && !window.ASE_MODE) i = el('select', {}, [el('option', { value: '', text: 'Elegí…' })].concat(G.asesores.filter(function (a) { return a.activo !== false || a.id === v; }).sort(function (a, b) { return aseFull(a).localeCompare(aseFull(b), 'es'); }).map(function (a) { return el('option', { value: a.id, text: aseFull(a) }); })));
      else if (t === 's') i = el('input', { type: 'text', value: aseName(v), readonly: true }); else if (t === 'x') i = el('textarea', { rows: 3 }); else i = el('input', { type: t === 'f' ? 'date' : t === 'h' ? 'time' : 'text', inputmode: /^[upmanc]$/.test(t) ? 'decimal' : null, autocomplete: 'off' });
      if (!(t === 's' && window.ASE_MODE)) i.value = pinta(x, v); if (t === 's' && !window.ASE_MODE) i.value = v || '';
      function lee() { var s = String(i.value).trim(); return /^[upmanc]$/.test(t) && s ? (numIn(s) == null ? s : numIn(s)) : s; }
      function cambio() { var n = lee(), a = auto(x); toc = true; if (n === '' && a !== '') V[x.k] = ' '; else if (n === '' || String(n) === String(a)) delete V[x.k]; else V[x.k] = n; INP.forEach(function (y) { if (y.x !== x && V[y.x.k] == null && document.activeElement !== y.i && !(y.t === 's' && window.ASE_MODE)) y.i.value = y.t === 's' ? auto(y.x) || '' : pinta(y.x, auto(y.x)); }); if (/^[upma]$/.test(t) && n !== '') i.value = numTx(n); pistas(); }
      i.addEventListener('change', cambio); INP.push({ x: x, i: i, t: t, cambio: cambio });
      var pre = /^[upm]$/.test(t) ? monDe(C, x.k) : t === 'c' ? '%' : ''; w = t === 'a' ? el('span', { class: 'g-money-in' }, (function () { var s = el('select', { 'aria-label': 'Moneda' }, ['$', 'U$S'].map(function (o) { return el('option', { value: o, text: o }); })); s.value = monDe(C, x.k); s.addEventListener('change', function () { V.moneda = s.value; toc = true; }); return s; })(), i) : pre ? el('span', { class: 'doc-in' + (pre === '%' ? ' der' : '') }, el('i', { text: pre }), i) : i;
      var f = fld(D[0] + (DOC_OPC.test(x.k) && !x.s0 ? ' (opcional)' : ''), w, x.k === 'direccion' && dirAprox(v) ? 'Poné el número exacto: viene aproximado, como en el aviso.' : null, t === 'x' ? 'w2' : ''); if (typeof ay === 'function') { var h = el('button', { type: 'button', class: 'chip doc-pis' }); h.addEventListener('click', function (e) { e.preventDefault(); var y = ay(C); if (y) { i.value = numTx(y[1]); cambio(); } }); f._pis = function () { var y = ay(C); h.hidden = !y || +V[x.k] > 0; if (y) h.textContent = y[0]; }; f.append(h); f._pis(); PIS.push(f._pis); } else if (t === 't' && Array.isArray(ay)) f.append(el('span', { class: 'onb-chips' }, ay.map(function (o) { return el('button', { type: 'button', class: 'chip doc-pis', text: o[0], onclick: function (e) { e.preventDefault(); i.value = o[1]; cambio(); } }); }))); return f;
    }
    var PIS = []; function pistas() { PIS.forEach(function (p) { p(); }); }
    var pre = [], fal = [], ok = []; sc.K.forEach(function (x) { if (DOC_CALC.test(x.k)) return; if (x.s && DOC_S[x.s]) return; if (/^(con fiador|por transferencia)$/.test(x.s || '') && !docSi(C, x.s)) return; var v = V[x.k] != null && V[x.k] !== '' && V[x.k] !== ' ' ? V[x.k] : auto(x); (v === '' || v == null ? fal : ok).push(x); });
    /* la dirección y la localidad se piden aunque el modelo las use juntas */
    if (sc.K.some(function (x) { return /^direccion/.test(x.k); })) { if (!C.v('direccion') || dirAprox(C.v('direccion'))) { ok = ok.filter(function (x) { return x.k !== 'direccion'; }); fal = fal.filter(function (x) { return x.k !== 'direccion'; }); fal.unshift({ k: 'direccion', d: '' }); } else if (!ok.some(function (x) { return x.k === 'direccion'; })) ok.unshift({ k: 'direccion', d: '' }); if (C.z !== 'CABA' && sc.K.some(function (x) { return /^direccion (completa|y)/.test(x.k); })) ['localidad', 'partido'].forEach(function (k) { if (!sc.K.some(function (x) { return x.k === k; })) (C.v(k) ? ok : fal).push({ k: k, d: '' }); }); }
    fal = fal.filter(function (x, i) { return fal.map(function (y) { return y.k; }).indexOf(x.k) === i; });
    fal.sort(function (a, b) { return (DOC_OPC.test(a.k) ? 1 : 0) - (DOC_OPC.test(b.k) ? 1 : 0); }); var nf = fal.filter(function (x) { return !DOC_OPC.test(x.k); }).length;
    var esCat = function (x) { return /^(circunscripcion|seccion|manzana|parcela|subparcela|partida|matricula)$/.test(x.k); }, cat = fal.filter(esCat); fal = fal.filter(function (x) { return !esCat(x); }); nf = fal.filter(function (x) { return !DOC_OPC.test(x.k); }).length;
    /* las personas, con lo que les falta para este documento */
    var pers = Object.keys(sc.P).filter(function (r) { return r === 'vendedor' || r === 'comprador'; }).map(function (rol) {
      var k = rol === 'vendedor' ? 'v' : 'c', L = C.P(k), pide = Object.keys(sc.P[rol]);
      function pon(N) { var P = Object.assign({}, C.r.partes || {}); if (!C.r.partes && C.d.reservaId) P = Object.assign({}, (gGet('reservas', C.d.reservaId) || {}).partes); P[k] = N; Promise.resolve(guarda()).then(function () { return carpSet(q, { P: P }); }).then(function () { docForm(q, m, o); }); }
      return parLado(C.r, k, pon, function () { docForm(q, m, o); }, function (x) { var f = pide.filter(function (y) { return !perVal(x, y, ''); }).map(function (y) { return DOC_PER[y]; }); return f.length ? 'Falta: ' + f.join(', ').toLowerCase().replace(/dni/g, 'DNI').replace(/cuit/g, 'CUIT') : ''; }, guarda);
    });
    if (sc.uno && C.P('v').length > 1) { var de = el('select', {}, C.P('v').map(function (x, i) { return el('option', { value: String(i), text: x.n || 'Propietario ' + (i + 1) }); })); de.value = String(+V.declara || 0); de.addEventListener('change', function () { V.declara = +de.value; toc = true; }); pers.push(fld('Quién declara', de)); }
    /* las cláusulas que se agregan según el caso (en el modelo de Word van en amarillo) */
    var cla = sc.S.filter(function (k) { return DOC_S[k] !== 0; }).map(function (k) {
      var D = DOC_S[k] || [k.charAt(0).toUpperCase() + k.slice(1), ''], c = el('input', { type: 'checkbox' }), suy = sc.K.filter(function (x) { return x.s === k; }), caja = el('div', { class: 'grid doc-suy' }); c.checked = docSi(C, k);
      function ver() { caja.replaceChildren.apply(caja, c.checked ? suy.map(function (x) { x.s0 = 1; return campo(x); }) : []); caja.hidden = !c.checked || !suy.length; } c.addEventListener('change', function () { S[k] = c.checked ? 1 : 0; toc = true; ver(); var f = c.checked && caja.querySelector('input, textarea'); if (f) f.focus(); }); ver();
      return el('div', { class: 'doc-cl' }, el('label', { class: 'check' }, c, el('span', {}, el('b', { text: D[0] }), D[1] ? el('span', { class: 'sm', text: D[1] }) : null)), caja);
    });
    var yaI = ok.map(function (x) { var D = DOC_K[x.k] || ['', ''], v = V[x.k] != null && V[x.k] !== '' ? V[x.k] : auto(x); return /^[upma]$/.test(D[1]) ? D[0].toLowerCase() + ' ' + monDe(C, x.k) + ' ' + numTx(v) : D[1] === 'c' ? D[0].toLowerCase() + ' ' + String(v).replace('.', ',') + '%' : ''; }).filter(Boolean).slice(0, 4), yaN = ok.length - yaI.length;
    var yaTx = yaI.length ? yaI.join(', ') + (yaN ? ' y ' + yaN + (yaN === 1 ? ' dato más' : ' datos más') : '') : ok.slice(0, 4).map(function (x) { return (DOC_K[x.k] || [x.k])[0].toLowerCase(); }).join(', ') + (ok.length > 4 ? ' y ' + (ok.length - 4) + ' más' : '');
    var fi = o.firma || docFirma(), ley = el('p', { class: 'sm' }); function leyVe() { ley.textContent = fi === 'papel' ? 'Lo que quede vacío sale con una línea para completarlo a mano.' : 'Antes de las firmas lleva la aclaración de que se firma por Contractia.'; }
    var seg = el('div', { class: 'seg doc-seg', role: 'group', 'aria-label': 'Cómo se firma' }, [['contractia', 'Por Contractia'], ['papel', 'En papel']].map(function (x) { var b = el('button', { type: 'button', class: 'st' + (fi === x[0] ? ' on' : ''), 'aria-pressed': String(fi === x[0]), text: x[1], onclick: function () { fi = o.firma = docFirma(x[0]); seg.querySelectorAll('button').forEach(function (y) { var on = y === b; y.classList.toggle('on', on); y.setAttribute('aria-pressed', String(on)); }); leyVe(); } }); return b; })); leyVe();
    function haz(fm) { return function () { INP.forEach(function (y) { if (document.activeElement === y.i) y.cambio(); }); Promise.resolve(guarda()).then(function () { docVa(q, m, fm, fi !== 'papel'); }); }; }
    function sec(t, n, c) { return el('section', { class: 'doc-s' + (c || '') }, t ? el('h4', { text: t }) : null, n); }
    if (m.av && C.z === 'PBA') pre.push(el('div', { class: 'banner-lite warn' }, el('span', { text: m.av })));
    showModal(m.n, el('div', { class: 'field doc-f' }, el('p', { class: 'sm doc-d1', text: C.dir + ' · ' + (C.z === 'CABA' ? 'CABA' : 'Provincia') }), pre, pers.length ? sec('', el('div', { class: 'par-g' }, pers)) : null,
      fal.length ? sec(nf === 0 ? 'Si hace falta' : nf === 1 ? 'Falta un dato' : 'Faltan ' + nf + ' datos', el('div', { class: 'grid' }, fal.map(campo)), o.ver ? ' ojo' : '') : null,
      cat.length ? sec('Datos de la escritura', [el('p', { class: 'sm', text: 'Están en el título de propiedad. Se cargan una vez y sirven para todos los documentos.' }), pplIA() && !pplSolo() ? el('div', {}, el('button', { type: 'button', class: 'btn sm-btn', onclick: sal(function () { pplParaDoc(q, m, o); }) }, icon('lupa', 16), 'Leerlos del título')) : null, el('div', { class: 'grid g3' }, cat.map(campo))]) : null,
      cla.length ? sec('Se agrega según el caso', el('div', { class: 'doc-cls' }, cla)) : null,
      ok.length ? el('details', { class: 'doc-s doc-ya' }, el('summary', {}, el('b', { text: 'Ya está cargado' }), el('span', { class: 'sm', text: yaTx })), el('div', { class: 'grid' }, ok.map(campo))) : null,
      sec('¿Cómo se firma?', [seg, ley])),
      [el('button', { type: 'button', class: 'btn ghost doc-at', text: 'Volver', onclick: sal(function () { docModal(q); }) }), el('button', { type: 'button', class: 'btn', onclick: haz('word') }, icon('word', 16), 'Word'), el('button', { type: 'button', class: 'btn primary', onclick: haz('pdf') }, icon('papel', 16), 'PDF')]).then(function () { guarda(); }); $('#modal').classList.add('wide', 'doc-w'); try { $('#modal').scrollTop = 0; $('#modalBody').scrollTop = 0; } catch (e) {}
  }

  function docSirve(C, x, todos) { if (x.z && x.z !== C.z) return false; if (todos) return true; if (x.op && x.op.indexOf(C.op) < 0) return false; if (x.f) { var f = [].concat(x.f); if (f.indexOf('Fondo de comercio') >= 0) return false; if (C.op === 'venta' && f.indexOf(C.f || 'Escritura') < 0) return false; } if (x.nd) return (C.P('v').length > 1 ? 2 : 1) === x.nd; return true; }
  async function reciboPdf(r, i) { try { var n = docNom('Recibo ' + (r.propiedad || '')), F = await zipLee(await reciboDoc(r, i).arrayBuffer()), p = await docPdf(F, { titulo: n }); saveFile(n + '.pdf', p.blob()); } catch (e) { toast('No se pudo hacer el PDF. Probá de nuevo.', { kind: 'error' }); } }
  async function facturaPdf(r) { try { var n = docNom('Datos para facturar ' + (r.propiedad || '')), F = await zipLee(await facturaDoc(r).arrayBuffer()), p = await docPdf(F, { titulo: n }); saveFile(n + '.pdf', p.blob()); } catch (e) { console.error(e); toast('No se pudo hacer el PDF. Probá de nuevo.', { kind: 'error' }); } }

  /* ----- una carpeta nueva, sin reserva cargada: una autorización, una reserva o un contrato ----- */
  function preg(t, n) { return el('div', { class: 'field' }, el('span', { text: t }), n); }
  function docNuevo(ini) {
    ini = ini || {}; var M = window.ASE_MODE, s = Object.assign({ g: 'autorizacion', op: 'venta', dir: '', loc: '', z: '', f: 'Escritura', tid: null, pr: null, mon: '' }, ini), box = el('div', { class: 'field' }), caps = capUnicas((M ? capsDe(M.asesorId) : capAct()).filter(function (p) { return p.dir || p.titulo; }));
    function chips(op, k, fn) { return el('div', { class: 'seg doc-seg n' + op.length, role: 'group' }, op.map(function (o) { return el('button', { type: 'button', class: 'st' + (s[k] === o[0] ? ' on' : ''), 'aria-pressed': String(s[k] === o[0]), text: o[1], onclick: function () { s[k] = o[0]; if (fn) fn(); ver(); } }); })); }
    function toma(p) { var v = (p.ops || []).filter(function (o) { return s.op === 'venta' ? /venta/i.test(o.op) : /alq|temp/i.test(o.op); })[0], it = listFind('localidades', p.loc); s.tid = p.tid; s.dir = dirLimpia(p.dir || p.titulo); s.loc = it ? it.n : p.loc || ''; s.z = (it && it.juris) || jurisDe(p.loc); if (!v && (p.ops || []).length) { v = p.ops[0]; s.op = /venta/i.test(v.op) ? 'venta' : /temp/i.test(v.op) ? 'temporario' : 'alquiler'; } if (v) { s.pr = v.precio || null; s.mon = v.mon || ''; } s.ase = capAse(p) || ''; }
    /* «Rawson 2100, Olivos» o «Ávalos 3200, CABA»: lo que se escribe después de la coma completa la localidad y la jurisdicción */
    function lugar() {
      var m = /^(.*\d.*?)\s*,\s*([^,\d]+)$/.exec(s.dir); if (!m) return; var x = m[2].trim(), it = locCanon(x);
      if (/^(caba|c\.? ?a\.? ?b\.? ?a\.?|capital( federal)?|ciudad( aut[oó]noma)?( de)?( buenos aires)?)$/i.test(x)) { s.dir = m[1]; s.z = 'CABA'; s.otra = false; if (s.loc && jurisDe(s.loc) !== 'CABA') s.loc = ''; }
      else if (it) { s.dir = m[1]; s.loc = it.n; s.z = it.juris; s.otra = false; } else if (/^(pba|gba|provincia.*|bs\.? ?as\.?|buenos aires)$/i.test(x)) { s.dir = m[1]; if (s.z !== 'PBA') s.loc = ''; s.z = 'PBA'; }
    }
    function sinErr() { var e = $('#docErr'); if (e) e.hidden = true; }
    function localidad() {
      if (s.otra) { var i = el('input', { type: 'text', value: s.loc, placeholder: 'Escribila', 'data-otra': '1' }); i.addEventListener('input', function () { s.loc = i.value.trim(); sinErr(); }); return i; }
      var l = locSel(s.z, s.loc, function (v) { s.loc = v; sinErr(); }, 'Elegí la localidad'), o = l.querySelector('option[value=__edit]'); if (o) o.textContent = 'Otra: la escribo';
      l.addEventListener('change', function (ev) { if (l.value !== '__edit') return; ev.stopImmediatePropagation(); s.loc = ''; s.otra = true; ver(); setTimeout(function () { var i = box.querySelector('[data-otra]'); if (i) i.focus(); }, 0); }, true); return l;
    }
    function ver() {
      var d = el('input', { type: 'text', value: s.dir, placeholder: 'Calle y número, piso, depto.', autocomplete: 'off', list: 'docCapDL' }), dl = el('datalist', { id: 'docCapDL' }, caps.map(function (p) { return el('option', { value: p.dir || p.titulo, text: [p.loc, capPrecioTxt(p)].filter(Boolean).join(' · ') }); }));
      d.addEventListener('change', function () { var p = caps.filter(function (x) { return (x.dir || x.titulo) === d.value; })[0]; if (p) toma(p); else { s.dir = d.value.trim(); s.tid = null; s.pr = null; lugar(); } ver(); });
      var z = el('select', {}, [el('option', { value: '', text: 'Elegí…' })].concat(DOC_Z.map(function (o) { return el('option', { value: o[0], text: o[0] === 'CABA' ? 'CABA' : 'Provincia de Bs. As.' }); }))); z.value = s.z; z.addEventListener('change', function () { s.z = z.value; s.loc = ''; s.otra = false; ver(); });
      box.replaceChildren(preg('¿Qué necesitás?', chips([['autorizacion', 'Autorización'], ['reserva', 'Reserva'], ['contrato', 'Contrato']], 'g', function () { if (s.g === 'contrato' && s.op === 'venta') s.op = 'alquiler'; })), preg('Operación', chips(s.g === 'contrato' ? [['alquiler', 'Alquiler'], ['temporario', 'Temporario'], ['venta', 'Venta']] : [['venta', 'Venta'], ['alquiler', 'Alquiler'], ['temporario', 'Temporario']], 'op')), fld('Propiedad', d, caps.length ? 'Empezá a escribir y elegila, si está publicada. Si no, escribí la dirección.' : null), dl,
        el('div', { class: 'grid' }, fld('Jurisdicción', z), s.z ? fld('Localidad o barrio', localidad()) : null), s.op === 'venta' && s.g !== 'autorizacion' ? fld('Forma de pago', (function () { var f = el('select', {}, DOC_F.map(function (o) { return el('option', { value: o[0], text: o[1] }); })); f.value = s.f; f.addEventListener('change', function () { s.f = f.value; }); return f; })()) : null, el('p', { class: 'hint err', hidden: true, id: 'docErr' }));
    }
    function sigue() {
      var e = $('#docErr'); function mal(t) { e.hidden = false; e.textContent = t; } if (!s.dir) return mal('Falta la dirección.'); if (!s.z) return mal('Falta la jurisdicción.'); if (s.z === 'PBA' && !s.loc) return mal('Falta la localidad.');
      var mis = function (t, d) { return s.tid ? +t === +s.tid : norm(dirLimpia(d || '')) === norm(dirLimpia(s.dir)); }, rr = s.g !== 'autorizacion' && G.reservas.filter(function (r) { return rActive(r) && (r.operacion || 'venta') === s.op && mis(r.tokko && (r.tokko.id != null ? r.tokko.id : r.tokko), r.propiedad); })[0]; if (rr) { docModal({ c: 'reservas', id: rr.id }); return; }
      var ya = PAP.L.filter(function (p) { return p.g === s.g && p.op === s.op && mis(p.tid, p.dir) && !papPas(p); })[0], usa = ya && ((ya.L || []).length || Object.keys(ya.H || {}).length || Object.keys(ya.F || {}).length); if (ya && !usa) { docModal({ c: 'papeles', id: ya.id }); return; }
      if (ya && !s.nueva) { var qn = ((ya.P || {}).c || []).map(function (x) { return x.n; }).filter(Boolean).join(' y '); showModal(s.g === 'autorizacion' ? 'Esta propiedad ya tiene una autorización' : 'Esta propiedad ya tiene una reserva empezada', el('p', { text: (qn ? 'Es de ' + qn + ', ' : 'Se empezó ') + haceTx(haceD(ya.t || ya.u || todayStr())) + '. ¿Seguís con esa o es otra?' }), [el('button', { type: 'button', class: 'btn ghost', text: 'Es otra', onclick: function () { s.nueva = 1; sigue(); } }), el('button', { type: 'button', class: 'btn primary', text: 'Seguir con esa', onclick: function () { docModal({ c: 'papeles', id: ya.id }); } })]); return; }
      var id = papCrea({ g: s.g, op: s.op, dir: s.dir, loc: s.loc, z: s.z, f: s.op === 'venta' ? (s.g === 'contrato' && s.f === 'Escritura' ? 'Boleto' : s.f) : '', tid: s.tid || null, pr: s.pr || null, mon: s.mon || '', ase: M ? M.asesorId : s.ase || '', P: s.P ? jc(s.P) : {}, opo: s.opo || '' }); papTrae(papDe(id)); docModal({ c: 'papeles', id: id });
    }
    papCarga().catch(function () {}); ver(); $('#modal').classList.remove('wide', 'doc-w'); showModal('Documento nuevo', box, [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Seguir', onclick: sigue })]);
  }
  /* lo que ya se sabe de la propiedad: el dueño y los datos del título de otra carpeta */
  function papTrae(p) {
    var vi = p.tid && PAP.L.filter(function (x) { return x !== p && +x.tid === +p.tid && ((x.P || {}).v || []).length; })[0], du = p.tid ? duenoDe(p.ase || '', p.tid) || duenoDe('', p.tid) : null;
    if (vi) { p.P.v = jc(vi.P.v); p.V = docHereda(vi.V); } else if (du && du.n && !(p.P.v || []).length) p.P.v = [papPers(du)];
  }
  function papPers(d) { return { n: d.n || '', t: d.t || '', m: d.m || '', dni: '', cuit: '', nac: '', fn: '', ec: '', dom: '' }; }
  /* desde una propiedad que se está cargando */
  async function docDeCarga(c) {
    try { await papCarga(); } catch (e) {} var ya = PAP.L.filter(function (x) { return x.car === c.id; })[0], o = c.ops || {}, ven = !!(o.v && o.v.on), y = (ven ? o.v : o.a) || {}, z = (c.zona || {}).n || '', it = listFind('localidades', z), pr = c.prop || {}, h = defPct(c.comis || '');
    var id = ya ? ya.id : papCrea({ g: 'autorizacion', car: c.id, op: ven ? 'venta' : 'alquiler', dir: carDir(c), loc: it ? it.n : z, z: (it && it.juris) || jurisDe(z + ' ' + ((c.zona || {}).sub || '')), f: 'Escritura', pr: +y.p || null, mon: y.m || '', ase: c.ase || '', P: pr.n ? { v: [papPers(pr)] } : {}, V: h ? { 'honorarios vendedor': h } : {} }); docModal({ c: 'papeles', id: id });
  }
  /* de un documento a otro de la misma propiedad pasan solo los datos de la propiedad y del cónyuge */
  function docHereda(V) { var o = {}; Object.keys(V || {}).forEach(function (k) { if (/^(circunscripcion|seccion|manzana|parcela|subparcela|partida|matricula|entre calles|unidad|direccion|localidad|partido|conyuge .*|sucesion|banco hipoteca)$/.test(k)) o[k] = V[k]; }); return o; }
  function papPas(p) { return G.reservas.some(function (r) { return r.papel === p.id || r.id === p.res; }); }
  function papAReserva(p) {
    var c = p.tid && capPorTid(p.tid), aid = c ? capAse(c) : '', C = carp({ c: 'papeles', id: p.id }), pr = +C.v('precio') || (+C.v('alquiler alq') || +C.v('alquiler') || 0) * (+C.v('meses') || 0) || null, m = +C.v('reserva') || +C.v('reserva alq') || null, f = C.emit(/reserva-|-alq-(viv|com|temp)/) || todayStr(), mon = p.op === 'venta' ? 'U$S' : C.V.moneda || p.mon || '$';
    var L = { v: { nos: !!c, ase: aid || '', pct: c ? +gConf.pctVend : null, inmob: '' }, c: { nos: true, ase: p.ase || '', pct: +gConf.pctComp, inmob: '', pctOtra: null } }; closeModal(null); if (view !== 'res') setView('res');
    openRes(null, { estado: 'pendiente', operacion: p.op, pago: p.op === 'venta' ? p.f || 'Escritura' : '', punta: puntaDe(L), propiedad: p.dir, localidad: p.loc, juris: p.z, precio: pr, precioMon: mon, meses: +C.v('meses') || null, alqMes: +C.v('alquiler alq') || +C.v('alquiler') || null, lados: L, asesorIds: rAseIds(L), tokko: c ? capLink(c, aid) : null, fecha: f, partes: jc(p.P), papel: p.id, pago_: { monto: m, moneda: mon, fecha: f, medio: 'efectivo', estado: 'oficina', recibio: '' } }); toast('Revisá los datos, la firma prevista y las puntas, y guardala.');
  }

  /* la noche del 22/12 las cláusulas tildadas se guardaron junto con el seguimiento de la reserva: se pasan a su lugar */
  var docRep = 0; function docRepara() {
    if (docRep || window.ASE_MODE || !gDb || !gReady.reservas || !gReady.cierres || !canGestion()) return; docRep = 1;
    ['reservas', 'cierres'].forEach(function (n) { G[n].forEach(function (r) { var d = r.docs, q = {}, m = {}, hay = 0; if (!d || typeof d !== 'object' || Array.isArray(d)) return; Object.keys(d).forEach(function (k) { if (d[k] === 1 || d[k] === 0) { m[k] = d[k]; hay = 1; } else q[k] = d[k]; }); if (hay) gUpd(n, r.id, { docs: q, docc: Object.assign(m, r.docc || {}) }); }); });
  }
  gRefresh = (function (o) { return function () { var r = o.apply(this, arguments); try { docRepara(); } catch (e) { console.error(e); } return r; }; })(gRefresh);

  /* ----- la sección Documentos ----- */
  G_VIEWS.doc = 'documentos';
  (function () { var g = document.querySelector('#views .vbtn[data-v="cie"]'); if (!g) return; var b = el('button', { type: 'button', class: 'vbtn', 'data-v': 'doc', 'aria-pressed': 'false' }, icon('papel', 20), el('span', { class: 'vl', text: 'Documentos' })); b.addEventListener('click', function () { setView('doc'); }); g.after(b); })();
  gRenderView = (function (o) { return function () { if (view !== 'doc') return o.apply(this, arguments); gF._lastV = view; docVista($('#gview')); try { cabeza(); ofiNavSync(); } catch (e) { console.error(e); } }; })(gRenderView);
  applyRoles = (function (o) { return function () { var r = o.apply(this, arguments), b = document.querySelector('#views .vbtn[data-v="doc"]'); if (b) b.hidden = !canGestion(); return r; }; })(applyRoles);
  function modOrd(a, b) {
    function n(L, v) { var i = L.indexOf(v); return i < 0 ? 9 : i; } function f(x) { return n(['Escritura', 'Boleto', 'Crédito', 'Emprendimiento'], [].concat(x.f || '')[0]); } function op(x) { return n(['venta', 'alquiler', 'temporario'], (x.op || [])[0]); }
    return n(['CABA', 'PBA'], a.z) - n(['CABA', 'PBA'], b.z) || (a.o || 9) - (b.o || 9) || op(a) - op(b) || f(a) - f(b) || a.n.localeCompare(b.n, 'es') || (a.nd || 0) - (b.nd || 0);
  }

  /* ----- los modelos: subir, bajar, corregir y volver a subir ----- */
  function docLlave() {
    var on = !!gConf.docAse; if (!MODI.L.length) return null;
    return el('div', { class: 'tk-act' }, el('div', {}, el('b', { text: on ? 'Los asesores hacen sus documentos desde su portal' : 'Los asesores todavía no lo ven' }), el('span', { class: 'sm', text: on ? 'En «Documentos», también desde el celular. Lo que hace cada uno lo ves acá, en «Operaciones» y en «Autorizaciones».' : 'Cuando lo habilites, cada uno va a poder hacer sus autorizaciones y reservas desde el portal. Ves acá todo lo que hacen.' })), el('button', { type: 'button', class: 'btn' + (on ? ' ghost' : ''), text: on ? 'Ocultárselo' : 'Habilitar para los asesores', onclick: function () { gSaveConf({ docAse: !on }); try { portalSync(); } catch (e) {} toast(on ? 'Los asesores ya no lo ven.' : 'Listo. Les aparece en su portal en unos segundos.'); gRenderView(); } }));
  }
  buildPortal = (function (o) { return function (a) { var P = o.apply(this, arguments); if (gConf.docAse) P.docOn = true; if (P.a && a.dni) P.a.dni = a.dni; return P; }; })(buildPortal);
  function modMeta(x) { var o = {}; ['id', 'n', 'g', 'z', 'o', 'op', 'f', 's', 'nd', 'ex', 'ops', 'an', 'av'].forEach(function (k) { if (x[k] != null && x[k] !== '') o[k] = x[k]; }); return o; }
  function modArch(x) { return docNom([x.z, x.n.replace(/ · /g, ' '), x.nd === 2 ? '2 o más dueños' : x.nd === 1 ? '1 dueño' : '', [].concat(x.f || []).length === 1 && x.g === 'respuesta' ? x.f : ''].filter(Boolean).join(' - ')); }
  async function modBaja(x) { try { var F = await modTrae(x.id); saveFile(modArch(x) + '.docx', await docZip(F, x.n, modMeta(x))); } catch (e) { toast('No se pudo bajar: ' + e.message + '.', { kind: 'error' }); } }
  async function modTodos() {
    var fin = tasBusy('Juntando los modelos…'), Z = {}, i = 0; try { for (; i < MODI.L.length; i++) { var x = MODI.L[i], n = modArch(x), k = n, j = 2; while (Z[k + '.docx']) k = n + ' ' + j++; Z[k + '.docx'] = new Uint8Array(await (await docZip(await modTrae(x.id), x.n, modMeta(x))).arrayBuffer()); } fin(); saveFile('Modelos de la oficina ' + todayStr() + '.zip', new Blob([zipHace(Z)], { type: 'application/zip' })); } catch (e) { fin(); toast('No se pudo bajar: ' + e.message + '.', { kind: 'error' }); }
  }
  /* cómo queda con datos de ejemplo */
  async function modMuestra(x) {
    var fin = tasBusy('Armando la muestra…'); try {
      var F = await modTrae(x.id), id = '_muestra', P = [{ n: 'Juan Ejemplo', dni: '12345678', cuit: '20123456786', nac: 'argentino', fn: '1980-05-14', ec: 'soltero/a', dom: 'Calle de Ejemplo 1234, Olivos', m: 'juan@ejemplo.com' }, { n: 'María Muestra', dni: '23456789', cuit: '27234567891', nac: 'argentina', fn: '1982-09-02', ec: 'casado/a en primeras nupcias', dom: 'Av. Muestra 567, Martínez', m: 'maria@ejemplo.com' }];
      PAP.L = PAP.L.filter(function (p) { return p.id !== id; }).concat([{ id: id, dir: 'Av. de Ejemplo 1500 Piso 3 Departamento B', loc: x.z === 'CABA' ? 'Belgrano' : 'Olivos', z: x.z || 'PBA', op: (x.op || ['venta'])[0], f: [].concat(x.f || 'Escritura')[0], P: { v: x.nd === 2 ? P : [P[0]], c: [P[1]] }, V: { precio: 150000, reserva: 3000, 'reserva alq': 500000, 'alquiler alq': 900000, alquiler: 900000, refuerzo: 7000, 'pago boleto': 45000, 'vence reserva': addDaysStr(todayStr(), 5), 'plazo boleto': 30, 'plazo escritura': 60, inicio: todayStr(), meses: 24, contraoferta: 158000 }, S: {}, L: [] }]);
      var C = carp({ c: 'papeles', id: id }); C.m = x; C.scan = docScan(F); var R = docArma(F, docResp(C, true)), p = await docPdf(R, { titulo: 'Muestra', pie: 'Muestra con datos de ejemplo' }); PAP.L = PAP.L.filter(function (y) { return y.id !== id; }); fin(); saveFile('Muestra - ' + modArch(x) + '.pdf', p.blob());
    } catch (e) { fin(); PAP.L = PAP.L.filter(function (y) { return y.id !== '_muestra'; }); console.error(e); toast('No se pudo armar la muestra: ' + e.message + '.', { kind: 'error' }); }
  }
  function modLey() { var t = el('textarea', { rows: 7 }); t.value = MODI.ley || DOC_LEY; showModal('Aclaración de Contractia', el('div', { class: 'field doc-ay' }, el('p', { class: 'sm', text: 'Va antes de las firmas en todo lo que se firma por Contractia. En papel no sale.' }), t), [el('button', { type: 'button', class: 'btn ghost', text: 'Volver al texto original', onclick: function () { t.value = DOC_LEY; } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { closeModal('si'); } })]).then(function (r) { if (r !== 'si') return; var v = t.value.trim(); modGuarda(function () { MODI.ley = v === DOC_LEY ? '' : v; }).then(function () { toast('Guardado para todos.'); }, modFalla); }); }
  function modFalla(e) { console.error(e); toast('No se guardó. Revisá la conexión y probá de nuevo.', { kind: 'error' }); }
  function modAyuda() {
    var M = ['comprador nombre', 'comprador dni', 'vendedor nombre', 'vendedor dni', 'direccion completa', 'direccion', 'localidad', 'precio letras', 'precio numero', 'reserva letras', 'reserva numero', 'fecha reserva', 'hoy dia', 'hoy mes', 'hoy anio', 'honorarios comprador', 'honorarios vendedor', 'asesor', 'asesor dni', '#comprador', 'nombre', 'dni', 'cuit', 'domicilio', '/', '?observaciones', 'observaciones', 'firmas comprador'];
    showModal('Cómo se marca un modelo', el('div', { class: 'field doc-ay' }, el('p', { text: 'En el Word, donde va un dato, escribí su nombre entre llaves dobles. Después de una barra va lo que tiene que quedar si falta: {{precio letras|________}}.' }), el('p', { text: 'Para que un tramo se repita por cada persona, encerralo entre {{#comprador}} y {{/}}. Para que un párrafo sea opcional, empezalo con {{?nombre de la cláusula}}. El lugar para firmar es {{firmas comprador}}.' }), el('p', { class: 'sm', text: 'Lo más fácil es bajar un modelo parecido, corregirlo en Word y volver a subirlo: la plataforma lo reconoce sola. Tocá una marca para copiarla:' }), el('div', { class: 'onb-chips' }, M.map(function (k) { return el('button', { type: 'button', class: 'chip', text: '{{' + k + '}}', onclick: function () { copyText('{{' + k + '}}'); } }); }))), [el('button', { type: 'button', class: 'btn primary', text: 'Listo', onclick: function () { closeModal(null); } })]);
  }
  function modEdita(x) {
    var n = el('input', { type: 'text', value: x.n }), g = el('select', {}, DOC_G.map(function (o) { return el('option', { value: o[0], text: o[1] }); })), z = el('select', {}, [['', 'Las dos'], ['CABA', 'CABA'], ['PBA', 'Provincia']].map(function (o) { return el('option', { value: o[0], text: o[1] }); })), O = Object.keys(OPS).map(function (k) { var c = el('input', { type: 'checkbox' }); c.checked = !x.op || x.op.indexOf(k) >= 0; return [k, c]; }), f = el('select', {}, [['', 'Cualquiera']].concat(DOC_F).map(function (o) { return el('option', { value: o[0], text: o[1] }); })); g.value = x.g || 'otros'; z.value = x.z || ''; f.value = typeof x.f === 'string' && DOC_F.some(function (y) { return y[0] === x.f; }) ? x.f : '';
    return showModal('Nombre y uso del modelo', el('div', { class: 'field' }, fld('Nombre', n), el('div', { class: 'grid' }, fld('Aparece en', g), fld('Jurisdicción', z)), el('div', { class: 'field' }, el('span', { text: 'Operación' }), el('div', { class: 'row-wrap' }, O.map(function (o) { return el('label', { class: 'check' }, o[1], el('span', { text: OPS[o[0]] })); }))), Array.isArray(x.f) || (x.f && !f.value) ? null : fld('Forma de pago', f, 'Solo para ventas.')), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { if (n.value.trim()) closeModal('si'); else n.focus(); } })]).then(function (r) {
      if (r !== 'si') return false; var N = { n: n.value.trim(), g: g.value, z: z.value, op: O.filter(function (o) { return o[1].checked; }).map(function (o) { return o[0]; }) }; if (!Array.isArray(x.f) && !(x.f && !DOC_F.some(function (y) { return y[0] === x.f; }))) N.f = f.value || '';
      return modGuarda(function (L) { L.forEach(function (y) { if (y.id === x.id) Object.assign(y, N); }); }).then(function () { gRenderView(); return true; }, modFalla);
    });
  }
  /* subir uno, varios o un .zip. Los que ya se conocen se reemplazan solos */
  function modSube(cual) {
    var f = el('input', { type: 'file', accept: '.docx,.zip,application/zip,application/vnd.openxmlformats-officedocument.wordprocessingml.document', multiple: cual ? null : true, hidden: true, id: 'modFile' }); document.body.append(f); f.addEventListener('change', function () { var A = Array.prototype.slice.call(f.files || []); f.remove(); if (A.length) modRecibe(A, cual); }); f.click();
  }
  async function modRecibe(A, cual) {
    var U = [], mal = [], nue = [], fin = tasBusy('Leyendo…'), sinM = [], N = [];
    function junta() { var P = N; N = []; return modGuarda(function (L) { P.forEach(function (me) { var x = L.filter(function (y) { return y.id === me.id; })[0]; if (x) { MODI.V[me.id] = x.t = isoLoc(); if (!me.av) delete x.av; } else L.push(me); }); }); }
    try {
      await modIdx(1); for (var i = 0; i < A.length; i++) { var u = new Uint8Array(await A[i].arrayBuffer()); if (/\.zip$/i.test(A[i].name)) { var Z = await zipLee(u.buffer); Object.keys(Z).forEach(function (n) { if (/\.docx$/i.test(n) && !/(^|\/)(~\$|\.|__MACOSX)/.test(n)) U.push([n.split('/').pop(), Z[n]]); }); } else if (/\.docx$/i.test(A[i].name)) U.push([A[i].name, u]); else mal.push(A[i].name + ' (tiene que ser .docx)'); }
      for (i = 0; i < U.length; i++) {
        fin(); fin = tasBusy('Subiendo ' + (i + 1) + ' de ' + U.length + '…'); var F; try { F = await zipLee(U[i][1].buffer.slice(U[i][1].byteOffset, U[i][1].byteOffset + U[i][1].byteLength)); if (!F['word/document.xml']) throw 0; } catch (e) { mal.push(U[i][0] + ' (no se pudo abrir)'); continue; }
        var me = cual ? modMeta(cual) : docMeta(F), n = U[i][0].replace(/\.docx$/i, '').replace(/\s*\(\d+\)$/, ''); if (!me) { me = { id: uid() + Date.now().toString(36), n: n, g: /autoriz/i.test(n) ? 'autorizacion' : /reserva/i.test(n) ? 'reserva' : /contrato/i.test(n) ? 'contrato' : 'otros', z: /caba/i.test(n) ? 'CABA' : /pba|provincia/i.test(n) ? 'PBA' : '', o: 9, op: /alquiler|locaci/i.test(n) ? ['alquiler'] : /venta|compra/i.test(n) ? ['venta'] : Object.keys(OPS) }; nue.push(me); }
        delete F._scan; var sc = docScan(F); if (!sc.K.length && !Object.keys(sc.P).length) sinM.push(me.n); delete F._scan; var b = await fileB64(await docZip(F, me.n, me)); if (b.length > 1e6) { mal.push(U[i][0] + ' (pesa demasiado: achicá las imágenes)'); continue; }
        if (gDb) await gDb.collection('modelos').doc(me.id).set({ n: me.n, d: b, t: new Date().toISOString(), por: meNameSafe() }); MODI.D[me.id] = modSuma(F, me); N.push(me); if (N.length === 20) await junta();
      } if (N.length) await junta();
    } catch (e) { console.error(e); mal.push((e && e.message) || 'Se cortó la conexión'); if (N.length) try { await junta(); } catch (e2) {} }
    fin(); gRenderView(); var ok = U.length - mal.length; if (ok > 0) toast(ok === 1 ? 'Modelo guardado.' : ok + ' modelos guardados.'); if (mal.length) toast('No entró: ' + mal.slice(0, 4).join(', ') + '.', { kind: 'error' }); if (sinM.length) toast('Sin ninguna marca: ' + sinM.slice(0, 3).join(', ') + '. Sale igual para todos.'); if (nue.length === 1 && ok) modEdita(nue[0]);
  }

  /* ----- en el portal del asesor ----- */
  aseSideItems = (function (o) { return function (a) { var L = o.apply(this, arguments); if (window.ASE_MODE && docAseOn()) { var i = L.map(function (x) { return x[0]; }).indexOf('tas'); L.splice(i < 0 ? L.length : i + 1, 0, ['doc', 'Documentos', 'papel']); } return L; }; })(aseSideItems);
  /* en «Mis captaciones», al lado del informe y del vencimiento */
  capRow = (function (o) { return function (p) { var n = o.apply(this, arguments), k = window.ASE_MODE && docAseOn() && p.estado !== 'baja' && n && n.querySelector && n.querySelector('.cap-ac'); if (k && !k.querySelector('.doc-cap')) k.append(el('button', { type: 'button', class: 'linkbtn doc-cap', text: 'Documentos', onclick: function () { docDeProp(p); } })); return n; }; })(capRow);
