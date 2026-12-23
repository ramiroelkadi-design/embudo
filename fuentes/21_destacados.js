  /* ===================== Destacados en los portales =====================
     El asesor elige qué propiedad destacar y en qué portal. Le llega a quien se ocupa (Vero), que lo pone en Tokko y toca «Hecho»: queda con su fecha de fin y el
     costo va a la cuenta corriente. Un registro por destacado: pendiente → activo → terminado (o rechazado, cancelado). Seguir, pasar o sacar uno que ya está son
     pedidos que apuntan a él con «ref». Lo que está destacado de verdad lo dicen las visualizaciones que se traen de Tokko cada día. */
  G.destacados = [];
  ICONS.star = '<path d="m12 3 2.700 5.600 6.100.800-4.500 4.200 1.100 6.100L12 16.800l-5.400 2.900 1.100-6.100L3.200 9.400l6.100-.800z"/>';
  aseW = (function (o) { return function (n) { return o(n) || (n === 'destacados' && aseLive() && aseDb); }; })(aseW);
  aseModeStart = (function (o) { return function (db) {
    var r = o.apply(this, arguments), M = window.ASE_MODE; if (!M || M.preview || !db) return r;
    try { db.collection('destacados').where('ase', '==', M.asesorId).onSnapshot(function (sn) { G.destacados = sn.docs.map(function (d) { var x = clone(d.data() || {}); x.id = d.id; return x; }); gReady.destacados = true; tasAseRefreshSafe(); }, function () { gReady.destacados = true; }); } catch (e) {}
    return r;
  }; })(aseModeStart);
  var DES_P = [['z', 'Zonaprop'], ['m', 'Mercado Libre'], ['a', 'Argenprop']];
  var DES_N = { z: [['super', 'Súper destacado'], ['dest', 'Destacado']], m: [['oro', 'Oro'], ['pre', 'Oro Premium']], a: [['super', 'Súper destacado'], ['dest', 'Destacado']] };
  function desDe(L, k) { var x = (L || []).filter(function (y) { return y[0] === k; })[0]; return x ? x[1] : ''; }
  function desNn(x) { return desDe(DES_N[x.p], x.n) || 'Destacado'; }
  function desTx(x) { return desNn(x) + ' en ' + (desDe(DES_P, x.p) || 'los portales'); }
  function desTl(x) { return desTx(x).replace(/^./, function (c) { return c.toLowerCase(); }).replace(/^oro/, 'aviso Oro'); }
  /* los precios de Zonaprop son los de Ajustes de gestión; los de otros portales quedan con el último que se usó */
  function desClave(x) { return x.p === 'z' ? (x.n === 'super' ? 'superdestacado' : 'destacado') : 'des_' + x.p + '_' + x.n; }
  function desCosto(x) { var c = (gConf.costos || {})[desClave(x)]; return c && +c.monto ? { m: +c.monto, mon: c.moneda || '$' } : null; }
  function desAct(tid) { return G.destacados.filter(function (x) { return x.estado === 'activo' && (tid == null || +x.tid === +tid); }); }
  function desPide(tid) { return G.destacados.filter(function (x) { return x.estado === 'pendiente' && (tid == null || +x.tid === +tid || +x.deTid === +tid); }); }
  function desFin(x) { return x.hasta ? dayDiff(x.hasta) : 999; }
  function desMes(f) { var d = new Date(f + 'T12:00:00'), k = d.getDate(); d.setMonth(d.getMonth() + 1); if (d.getDate() !== k) d.setDate(0); return isoLoc(d).slice(0, 10); }
  /* lo que figura en Tokko: [portal, tipo]. «Plata» es el aviso común de Mercado Libre */
  function desReal(p) { var s = p && statsDe(p), O = [], z = ((s || {}).z || {}).n || '', m = ((s || {}).m || {}).n || ''; if (/super/i.test(z)) O.push({ p: 'z', n: 'super' }); else if (/destac/i.test(z)) O.push({ p: 'z', n: 'dest' }); if (/premium/i.test(m)) O.push({ p: 'm', n: 'pre' }); else if (/oro/i.test(m)) O.push({ p: 'm', n: 'oro' }); return O; }
  /* todo lo destacado de una propiedad: lo anotado acá y lo que solo figura en Tokko (los datos de Tokko son de una vez por día: si se sacó después, no cuenta) */
  function desSaco(tid, r) { var t = statsT(); return G.destacados.some(function (x) { return x.p === r.p && ((x.estado === 'terminado' && x.finT > t && +x.tid === +tid) || (x.respT > t && /^(activo|hecho|terminado)$/.test(x.estado) && ((x.tipo === 'pasa' && +x.deTid === +tid) || (x.tipo === 'saca' && +x.tid === +tid)))); }); }
  function desTodo(p) { var A = desAct(p.tid); return A.concat(desReal(p).filter(function (r) { return !A.some(function (x) { return x.p === r.p; }) && !desSaco(p.tid, r); }).map(function (r) { return { p: r.p, n: r.n, tid: +p.tid, prop: dirCorta(p.dir || p.titulo || ''), ase: window.ASE_MODE ? window.ASE_MODE.asesorId : capAse(p) || '', suelto: 1 }; })); }
  function desK(x) { return x.id || 't' + x.tid + x.p; }
  /* las publicadas de un asesor, y lo que tiene destacado (también en una que ya se dio de baja: ese lugar queda libre) */
  function desSuyas(aid) { var M = window.ASE_MODE; return (M ? ((M.portal || {}).cap || []) : capUnicas(capAct())).filter(function (p) { return p.estado !== 'baja' && (M || capAse(p) === aid); }); }
  function desMios(aid, no) { if (!aid) return []; var L = desAct().filter(function (x) { return x.ase === aid; }); desSuyas(aid).forEach(function (p) { desTodo(p).forEach(function (x) { if (x.suelto) L.push(x); }); }); return L.filter(function (x) { return +x.tid !== +no && !desPide(x.tid).length; }); }
  function desAbre(tid, t) { return el('a', { class: 'btn sm-btn', href: 'https://www.tokkobroker.com/property/' + (+tid) + '/#tab5', target: '_blank', rel: 'noopener' }, t || 'Abrir en Tokko', icon('ext', 14)); }
  function desNuevoId() { return gNewId('destacados'); }
  /* se guarda y se le avisa a quien se ocupa */
  function desManda(d) { var id = desNuevoId(); Promise.resolve(gSet('destacados', id, d)).then(function () { colaPon({ k: 'des', id: id }); }); desRep(); }
  function desRep() { setTimeout(function () { try { if (window.ASE_MODE) gFill(); else gRenderView(); } catch (e) {} }, 150); }

  /* los asesores lo ven cuando la oficina lo habilita */
  function desAseOn() { var M = window.ASE_MODE; return !!(gConf.desAse || (M && M.portal && M.portal.desOn)); }
  buildPortal = (function (o) { return function (a) { var P = o.apply(this, arguments); if (gConf.desAse) { P.desOn = true; if (desInc()) P.conf = Object.assign({}, P.conf || {}, { desInc: desInc() }); } return P; }; })(buildPortal);
  /* los de Zonaprop que cada asesor tiene sin cargo: cuentan los más viejos */
  function desInc() { return Math.max(0, Math.floor(+gConf.desInc || 0)); }
  function desLibreDe(x) {
    if (!desInc() || x.p !== 'z' || !x.ase) return false; var L = desAct().filter(function (y) { return y.ase === x.ase && y.p === 'z' && y.id !== x.id; }); desSuyas(x.ase).forEach(function (p) { desTodo(p).forEach(function (y) { if (y.suelto && y.p === 'z' && desK(y) !== desK(x)) L.push(y); }); });
    return (x.id || x.suelto ? L.filter(function (y) { return (y.desde || '') < (x.desde || '') || ((y.desde || '') === (x.desde || '') && desK(y) < desK(x)); }) : L).length < desInc();
  }
  function desQuien() { var L = quienDe('dest').map(function (q) { return desDe(PERS, q); }).filter(Boolean); return L.length ? L.join(' y ') : 'la oficina'; }
  function desLlave() {
    var on = !!gConf.desAse, q = desQuien();
    return el('div', { class: 'tk-act' }, el('div', {}, el('b', { text: on ? 'Los asesores piden sus destacados desde su portal' : 'Los asesores todavía no lo ven' }), el('span', { class: 'sm', text: on ? 'En «Mis captaciones», con «Destacar». El pedido le llega a ' + q + ' por mail y queda acá.' : 'Cuando lo habilites, cada uno va a poder pedir destacados para sus propiedades. El pedido le llega a ' + q + ' por mail y queda acá.' })),
      el('button', { type: 'button', class: 'btn' + (on ? ' ghost' : ''), text: on ? 'Ocultárselo' : 'Habilitar para los asesores', onclick: function () { gSaveConf({ desAse: !on }); try { portalSync(); } catch (e) {} toast(on ? 'Los asesores ya no lo ven.' : 'Listo. Les aparece en su portal en unos segundos.'); gRenderView(); } }));
  }
  /* cuánto sale cada uno por mes */
  function desPrecios() {
    var L = []; DES_P.forEach(function (p) { DES_N[p[0]].forEach(function (n) { var x = { p: p[0], n: n[0] }, c = desCosto(x); if (c) L.push(desTx(x) + ' ' + money(c.m, c.mon)); }); });
    return el('div', { class: 'tk-act' }, el('div', {}, el('b', { text: 'Precio por mes' }), el('span', { class: 'sm', text: L.length ? L.join(' · ') + (desInc() ? '. Cada asesor tiene ' + desInc() + ' de Zonaprop sin cargo.' : '') : 'Sin cargar. Con el precio puesto, el asesor lo ve antes de pedirlo y el cargo sale solo.' })), el('button', { type: 'button', class: 'btn', text: L.length ? 'Cambiar' : 'Cargar precios', onclick: desPone }));
  }
  async function desPone() {
    var I = [], C = gConf.costos || {}, inc = el('input', { type: 'number', min: 0, max: 20, step: 1, inputmode: 'numeric', value: desInc() || '', placeholder: 'Ninguno' }), box = el('div', { class: 'des-pr' }, DES_P.map(function (p) { return el('div', {}, el('b', { text: p[1] }), DES_N[p[0]].map(function (n) {
      var x = { p: p[0], n: n[0] }, c = desCosto(x), m = el('select', { 'aria-label': 'Moneda' }, ['$', 'U$S'].map(function (y) { return el('option', { value: y, text: y }); })), i = el('input', { type: 'text', inputmode: 'decimal', 'aria-label': n[1] + ' en ' + p[1], placeholder: 'Sin costo cargado' }); if (c) { m.value = c.mon; i.value = String(c.m).replace('.', ','); } I.push([desClave(x), m, i]); return el('label', { class: 'field' }, el('span', { text: n[1] }), el('span', { class: 'g-money-in' }, m, i)); }), p[0] === 'z' ? el('label', { class: 'field des-in' }, el('span', { text: 'Cuántos tiene cada asesor sin cargo' }), inc) : null); }));
    if (!(await showModal('Precio por mes de cada destacado', box, [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { closeModal(true); } })]))) return;
    C = Object.assign({}, C); I.forEach(function (q) { var v = numIn(q[2].value); C[q[0]] = v > 0 ? { monto: v, moneda: q[1].value } : { monto: null, moneda: q[1].value }; }); gSaveConf({ costos: C, desInc: Math.max(0, Math.floor(+inc.value || 0)) }); try { portalSync(); } catch (e) {} toast('Precios guardados.'); desRep();
  }

  /* ----- pedir: lo usa el asesor, y la oficina en su nombre ----- */
  async function desForm(p, ini) {
    var M = window.ASE_MODE, aid = M ? M.asesorId : capAse(p) || '', dir = dirCorta(p.dir || p.titulo || 'la propiedad'), pe = desPide(p.tid)[0], ya = desTodo(p)[0]; if (pe && !ini) { if (M) desVe(pe); else { gF.capTab = 'dest'; setView('cap'); } return; } if (ya && !ini) { desSigue(ya, p); return; }
    var mios = desMios(aid, p.tid), s = Object.assign({ tipo: 'nuevo', p: 'z', n: 'super', ref: mios[0] ? desK(mios[0]) : '' }, ini || {}), box = el('div', { class: 'field des-f' }), nota = el('textarea', { rows: 2, placeholder: 'Opcional' });
    function seg(L, k, fn) { return el('div', { class: 'seg doc-seg n' + L.length, role: 'group' }, L.map(function (o) { return el('button', { type: 'button', class: 'st' + (s[k] === o[0] ? ' on' : ''), 'aria-pressed': String(s[k] === o[0]), text: o[1], onclick: function () { s[k] = o[0]; if (fn) fn(); ver(); } }); })); }
    function ver() {
      var r = s.tipo === 'pasa' ? mios.filter(function (x) { return desK(x) === s.ref; })[0] : null, x = r || s, c = desCosto(x), sel = null;
      if (s.tipo === 'pasa') { sel = el('select', {}, mios.map(function (y) { return el('option', { value: desK(y), text: y.prop + ' · ' + desTl(y) + (y.hasta ? ', hasta el ' + dmy(y.hasta).slice(0, 5) : '') }); })); sel.value = s.ref; sel.addEventListener('change', function () { s.ref = sel.value; ver(); }); }
      box.replaceChildren.apply(box, [
        mios.length ? seg([['nuevo', 'Uno nuevo'], ['pasa', 'Pasar el de otra']], 'tipo') : null,
        sel ? fld('Cuál', sel) : null, sel ? null : preg('Portal', seg(DES_P, 'p', function () { s.n = DES_N[s.p][0][0]; })), sel ? null : preg('Tipo de aviso', seg(DES_N[s.p], 'n')),
        el('p', { class: 'sm', text: sel ? 'Deja de estar destacada ' + (r ? r.prop : 'la otra') + ' y pasa a ' + dir + (r && r.hasta ? ', con la misma fecha de fin.' : '.') : desLibreDe({ ase: aid, p: s.p }) ? (M ? 'Entra en los que tenés sin cargo.' : 'Entra en los que tiene sin cargo.') : c ? 'Sale ' + money(c.m, c.mon) + ' por mes. ' + (M ? 'Se carga en tu cuenta corriente cuando la oficina lo pone.' : 'Se carga en su cuenta corriente cuando queda puesto.') : M ? 'Tiene un costo por mes, que va a tu cuenta corriente. La oficina te lo confirma antes de ponerlo.' : 'El costo se carga cuando queda puesto.' }),
        fld('Comentario', nota)].filter(Boolean));
    }
    ver(); var r = await showModal('Destacar ' + dir, box, [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), M ? null : el('button', { type: 'button', class: 'btn', text: 'Ya está puesto', onclick: function () { closeModal('ya'); } }), el('button', { type: 'button', class: 'btn primary', text: M ? 'Pedirlo' : 'Dejarlo pedido', onclick: function () { closeModal('pide'); } })].filter(Boolean)); if (!r) return;
    if (M && !aseLive()) { toast('Es una vista previa: no se guarda nada.'); return; } var de = s.tipo === 'pasa' ? mios.filter(function (x) { return desK(x) === s.ref; })[0] : null;
    var d = { ase: aid, aseNom: aid ? aseName(aid) : '', tid: +p.tid, prop: dir, tipo: de ? 'pasa' : 'nuevo', p: de ? de.p : s.p, n: de ? de.n : s.n, ref: de ? de.id || '' : '', deTid: de ? +de.tid : null, deProp: de ? de.prop : '', nota: nota.value.trim(), estado: 'pendiente', creado: new Date().toISOString(), por: meNameSafe() };
    if (r === 'ya') { desHecho(Object.assign({ id: '' }, d)); return; } desManda(d); toast(M ? 'Pedido enviado. Te avisamos cuando esté puesto.' : 'Quedó pedido.');
  }
  /* un pedido que todavía no se respondió */
  async function desVe(x) {
    var ok = await showModal('Pedido en curso', el('div', { class: 'field des-f' }, el('p', { text: desQue(x) + '.' }), el('p', { class: 'sm', text: 'Pedido ' + ago(x.creado) + '. ' + (window.ASE_MODE ? 'Cuando la oficina lo ponga te llega el aviso.' : 'Falta ponerlo en Tokko.') })), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar el pedido', onclick: function () { closeModal('no'); } }), el('button', { type: 'button', class: 'btn primary', text: 'Cerrar', onclick: function () { closeModal(null); } })]);
    if (ok === 'no') { gUpd('destacados', x.id, { estado: 'cancelado' }); toast('Pedido cancelado.'); desRep(); }
  }
  function desQue(x) { var t = desTl(x); return x.tipo === 'sigue' ? 'Seguir un mes más con el ' + t : x.tipo === 'saca' ? 'Sacar el ' + t : x.tipo === 'pasa' ? 'Pasar el ' + t + ' de ' + (x.deProp || 'otra') + ' a ' + x.prop : desTx(x); }
  /* una que ya está destacada: seguir, sacarla o sumarle otro */
  async function desSigue(x, p) {
    var M = window.ASE_MODE, c = desCosto(x), r = await showModal(x.prop, el('div', { class: 'field des-f' }, el('p', { text: desTx(x) + (x.hasta ? ', hasta el ' + dmy(x.hasta) : '') + '.' }),
      el('p', { class: 'sm', text: (!M || x.suelto ? '' : (desLibreDe(x) ? 'Es de los que tenés sin cargo. ' : c ? 'Seguir un mes más sale ' + money(c.m, c.mon) + ' y va a tu cuenta corriente. ' : 'Seguir un mes más va a tu cuenta corriente. ') + 'Si no pedís nada, termina ese día. ') + 'Para pasarlo a otra propiedad, ' + (M ? 'tocá «Destacar» en la otra.' : 'elegí «Destacar en los portales» en la otra.') })),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Sacarlo', onclick: function () { closeModal('saca'); } }), el('button', { type: 'button', class: 'btn', text: 'Otro destacado', onclick: function () { closeModal('otro'); } }), x.suelto && M ? null : el('button', { type: 'button', class: 'btn primary', text: x.suelto ? 'Anotar la fecha' : M ? 'Seguir' : 'Seguir un mes', onclick: function () { closeModal(x.suelto ? 'anota' : 'sigue'); } })].filter(Boolean));
    if (!r) return; if (r === 'otro') { desForm(p, { tipo: 'nuevo', p: x.p === 'z' && x.n === 'super' ? 'm' : 'z', n: x.p === 'z' && x.n === 'super' ? 'oro' : 'super' }); return; }
    if (!M) { desHecho(r === 'anota' ? desAnota(x) : desPed(r, x)); return; } if (!aseLive()) { toast('Es una vista previa: no se guarda nada.'); return; }
    desManda({ ase: M.asesorId, aseNom: meNameSafe(), tid: +x.tid, prop: x.prop, tipo: r, p: x.p, n: x.n, ref: x.id || '', deTid: null, deProp: '', nota: '', estado: 'pendiente', creado: new Date().toISOString(), por: meNameSafe() }); toast('Pedido enviado a la oficina.');
  }
  /* la que tenía destacada se dio de baja: a cuál la pasa */
  async function desLibre(x) {
    var L = desSuyas(x.ase).filter(function (p) { return !desTodo(p).some(function (y) { return y.p === x.p; }) && !desPide(p.tid).length; }); if (!L.length) { toast('No tenés otra publicada para pasarlo.'); return; }
    var r = await showModal('¿A cuál lo pasamos?', el('div', { class: 'field des-f' }, el('p', { class: 'sm', text: desTx(x) + ', hasta el ' + dmy(x.hasta) + '.' }), el('div', { class: 'des-o' }, L.map(function (p) { return el('button', { type: 'button', class: 'finder-it con-f', onclick: function () { closeModal(p); } }, mini(p.foto), el('span', {}, el('b', { text: dirCorta(p.dir || p.titulo || '') }))); }))), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } })]); if (r) desForm(r, { tipo: 'pasa', ref: desK(x) });
  }

  /* ----- la oficina: quedó puesto (o sacado) en Tokko ----- */
  async function desHecho(x) {
    var ref = x.ref ? gGet('destacados', x.ref) : null, saca = x.tipo === 'saca', sigue = x.tipo === 'sigue', pasa = x.tipo === 'pasa', hoy = todayStr(), nom = (x.aseNom || aseName(x.ase) || '').split(' ')[0], c = desCosto(x), prev = {};
    var desde = el('input', { type: 'date', value: hoy }), hasta = el('input', { type: 'date', value: sigue ? desMes(ref && ref.hasta > hoy ? ref.hasta : hoy) : pasa && ref && ref.hasta ? ref.hasta : desMes(hoy) }), cob = el('input', { type: 'checkbox' }), mon = el('select', { 'aria-label': 'Moneda' }, ['$', 'U$S'].map(function (y) { return el('option', { value: y, text: y }); })), imp = el('input', { type: 'text', inputmode: 'decimal', 'aria-label': 'Costo' });
    var gratis = !pasa && !saca && desLibreDe(sigue && ref ? ref : x.suelto ? x : { ase: x.ase, p: x.p }); cob.checked = !!x.ase && !pasa && !saca && !gratis; if (c) { imp.value = String(c.m).replace('.', ','); mon.value = c.mon; } var wi = el('span', { class: 'g-money-in' }, mon, imp); function v() { wi.hidden = !cob.checked; } cob.addEventListener('change', v); v(); desde.addEventListener('change', function () { if (desde.value && !sigue && !pasa) hasta.value = desMes(desde.value); });
    var err = el('p', { class: 'hint err', hidden: true, role: 'alert' }), ok = await showModal(saca ? '¿Ya lo sacaste en Tokko?' : sigue ? 'Seguir un mes más' : '¿Ya quedó puesto en Tokko?', el('div', { class: 'field des-f' }, el('p', { text: (x.prop ? x.prop + ' · ' : '') + (saca ? desTx(x) : desQue(x)) + (x.aseNom ? ' · ' + x.aseNom : '') }), saca ? null : el('div', { class: 'grid' }, sigue ? null : fld('Desde', desde), fld('Hasta', hasta)),
      saca || !x.ase ? null : el('div', { class: 'des-c' }, el('label', { class: 'check' }, cob, el('span', { text: 'Cargarlo en la cuenta corriente de ' + (nom || 'su asesor') })), wi, gratis ? el('p', { class: 'sm', text: 'Entra en los que tiene sin cargo.' }) : null), saca || x.ase ? null : el('p', { class: 'sm', text: 'La propiedad no tiene asesor: el costo no se carga a nadie.' }), err), [el('button', { type: 'button', class: 'btn ghost', text: 'Todavía no', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Hecho', onclick: function () {
        if (!saca && !hasta.value) { err.textContent = 'Poné hasta cuándo queda.'; err.hidden = false; return; } if (!saca && cob.checked && !(numIn(imp.value) > 0)) { err.textContent = 'Poné el costo, o destildá la cuenta corriente.'; err.hidden = false; imp.focus(); return; } closeModal(true); } })]);
    if (!ok) return; var now = new Date().toISOString(), R = { respT: now, respPor: meNameSafe(), resp: '' }, id = x.id, movs = [], toca = function (q, f) { var a = gGet('destacados', q); if (a && !prev[q]) prev[q] = JSON.parse(JSON.stringify(a)); gUpd('destacados', q, f); };
    if (!saca && cob.checked) {
      var m = numIn(imp.value), z = x.p === 'z', mid = gNewId('movimientos'), per = 'del ' + dmy(sigue ? (ref && ref.hasta > hoy ? ref.hasta : hoy) : desde.value || hoy).slice(0, 5) + ' al ' + dmy(hasta.value).slice(0, 5);
      gSet('movimientos', mid, { asesorId: x.ase, concepto: z ? desClave(x) : 'otro-cargo', fecha: hoy, moneda: mon.value, monto: Math.round(m * 100) / 100, cantidad: null, unitario: null, detalle: (z ? '' : desTx(x) + ' · ') + x.prop + ' · ' + per, destacado: ref && sigue ? ref.id : id || '', creado: now, creadoPor: meName() }); movs = [mid];
      if (!c) { var K = {}; K[desClave(x)] = { monto: m, moneda: mon.value }; gSaveConf({ costos: Object.assign({}, gConf.costos || {}, K) }); }
    }
    if (saca) { if (ref) toca(ref.id, { estado: 'terminado', fin: hoy, finT: now }); if (id) toca(id, Object.assign({ estado: 'hecho' }, R)); }
    else if (sigue) { if (ref) toca(ref.id, { hasta: hasta.value, movs: (ref.movs || []).concat(movs) }); if (id) toca(id, Object.assign({ estado: 'hecho', hasta: hasta.value }, R)); }
    else { if (pasa && ref) toca(ref.id, { estado: 'terminado', fin: hoy, finT: now, paso: +x.tid }); desAct(x.tid).forEach(function (y) { if (y.p === x.p && y.id !== id) toca(y.id, { estado: 'terminado', fin: hoy, finT: now }); }); var f = Object.assign({ estado: 'activo', desde: desde.value || hoy, hasta: hasta.value, movs: movs }, R); if (id) toca(id, f); else { id = desNuevoId(); var nv = Object.assign({}, x, f, { creado: now, por: meNameSafe() }); if (nv.suelto) nv.anot = 1; delete nv.id; delete nv.suelto; gSet('destacados', id, nv); prev[id] = 0; } }
    toast(saca ? 'Listo: ya no figura como destacada.' : 'Listo' + (movs.length ? ', y cargado en la cuenta de ' + (nom || 'su asesor') : '') + '.', { action: { label: 'Deshacer', fn: function () { movs.forEach(function (q) { gDel('movimientos', q); }); Object.keys(prev).forEach(function (q) { if (prev[q]) { var y = Object.assign({}, prev[q]); delete y.id; gSet('destacados', q, y); } else gDel('destacados', q); }); desRep(); } } }); desRep();
  }
  /* las que ya estaban puestas en Tokko, todas de una vez */
  async function desTodas(L) {
    var hoy = todayStr(), h = el('input', { type: 'date', value: desMes(hoy) }), cob = el('input', { type: 'checkbox' }), err = el('p', { class: 'hint err', hidden: true, role: 'alert' }), G0 = {}; L.forEach(function (x) { if (desLibreDe(x)) G0[desK(x)] = 1; });
    var ok = await showModal('Anotar las ' + L.length, el('div', { class: 'field des-f' }, el('p', { class: 'sm', text: 'Quedan con la misma fecha de fin. Después cambiás la de cada una en su «…».' }), fld('Hasta', h), el('label', { class: 'check' }, cob, el('span', { text: 'Cargarle un mes a cada asesor en su cuenta corriente' + (desInc() ? ', sin contar los que tiene sin cargo' : '') })), err), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Anotarlas', onclick: function () {
      var f = L.filter(function (x) { return !desCosto(x) && !desLibreDe(x); })[0]; if (!h.value) { err.textContent = 'Poné hasta cuándo quedan.'; err.hidden = false; return; } if (cob.checked && f) { err.textContent = 'Falta el precio de ' + desTl(f) + '. Se carga abajo, en «Precio por mes».'; err.hidden = false; return; } closeModal(true); } })]);
    if (!ok) return; var now = new Date().toISOString(), D = [], V = [], fin = tasBusy('Anotando…');
    await Promise.all(L.map(function (x) {
      var id = desNuevoId(), c = cob.checked && x.ase && !G0[desK(x)] && desCosto(x), mv = c ? gNewId('movimientos') : ''; D.push(id); if (mv) V.push(mv);
      return Promise.all([gSet('destacados', id, { ase: x.ase || '', aseNom: x.ase ? aseName(x.ase) : '', tid: +x.tid, prop: x.prop, tipo: 'nuevo', p: x.p, n: x.n, ref: '', deTid: null, deProp: '', nota: '', estado: 'activo', desde: hoy, hasta: h.value, movs: mv ? [mv] : [], anot: 1, creado: now, por: meNameSafe(), respT: now, respPor: meNameSafe(), resp: '' }),
        mv ? gSet('movimientos', mv, { asesorId: x.ase, concepto: x.p === 'z' ? desClave(x) : 'otro-cargo', fecha: hoy, moneda: c.mon, monto: c.m, cantidad: null, unitario: null, detalle: (x.p === 'z' ? '' : desTx(x) + ' · ') + x.prop + ' · del ' + dmy(hoy).slice(0, 5) + ' al ' + dmy(h.value).slice(0, 5), destacado: id, creado: now, creadoPor: meName() }) : null]);
    })); fin();
    toast(D.length + ' anotadas, hasta el ' + dmy(h.value).slice(0, 5) + (V.length ? ', con ' + V.length + ' cargos' : '') + '.', { action: { label: 'Deshacer', fn: function () { V.forEach(function (q) { gDel('movimientos', q); }); D.forEach(function (q) { gDel('destacados', q); }); desRep(); } } }); desRep();
  }
  function desAnota(x) { return Object.assign({ id: '', tipo: 'nuevo', aseNom: x.ase ? aseName(x.ase) : '' }, x); }
  async function desNo(x) {
    var t = el('textarea', { rows: 2, placeholder: 'Ej.: no quedan súper destacados este mes' }), ok = await showModal('No se puede', el('div', { class: 'field des-f' }, el('p', { text: (x.tipo === 'pasa' ? '' : x.prop + ' · ') + desQue(x) }), fld('Mensaje para ' + ((x.aseNom || '').split(' ')[0] || 'el asesor'), t)), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Enviar', onclick: function () { closeModal(true); } })]);
    if (ok) { gUpd('destacados', x.id, { estado: 'rechazado', resp: t.value.trim(), respT: new Date().toISOString(), respPor: meNameSafe() }); toast('Le avisamos a ' + ((x.aseNom || '').split(' ')[0] || 'su asesor') + '.'); desRep(); }
  }
  async function desFecha(x) { var i = el('input', { type: 'date', value: x.hasta || '' }), ok = await showModal('Hasta cuándo queda', el('div', { class: 'field des-f' }, el('p', { text: x.prop + ' · ' + desTx(x) }), fld('Hasta', i)), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { closeModal(true); } })]); if (ok && i.value) { gUpd('destacados', x.id, { hasta: i.value }); desRep(); } }

  /* ----- la pestaña de la oficina ----- */
  function desPed(tipo, x) { return { id: '', ref: x.id, tipo: tipo, ase: x.ase, aseNom: x.aseNom || aseName(x.ase), tid: x.tid, prop: x.prop, p: x.p, n: x.n }; }
  function desVista() {
    var P = desPide().sort(function (a, b) { return a.creado < b.creado ? -1 : 1; }), A = [], S = [], n = {}; capUnicas(capAct()).forEach(function (p) { desTodo(p).forEach(function (x) { (x.suelto ? S : A).push([x, p]); var k = desTx(x); n[k] = (n[k] || 0) + 1; }); });
    desAct().forEach(function (x) { if (!A.some(function (y) { return y[0].id === x.id; })) A.push([x, capPorTid(x.tid)]); }); A.sort(function (a, b) { return String(a[0].hasta || '9') < String(b[0].hasta || '9') ? -1 : 1; }); S.sort(function (a, b) { return aseName(a[0].ase).localeCompare(aseName(b[0].ase), 'es'); });
    function fila(x, p, sub, tg, bt) { return el('div', { class: 'par-p des-r' }, mini(p && p.foto), el('div', {}, el('b', { text: x.prop || 'Propiedad' }), el('span', { class: 'sm', text: sub }), x.nota ? el('span', { class: 'sm', text: '«' + x.nota + '»' }) : null), tg ? el('span', { class: 'tag ' + tg[0], text: tg[1] }) : null, el('span', { class: 'des-b' }, bt)); }
    function hecho(x, t) { return el('button', { type: 'button', class: 'btn sm-btn' + (t === 'Anotar' ? '' : ' primary'), text: t || 'Hecho', onclick: function () { desHecho(x); } }); }
    var res = Object.keys(n).sort(function (a, b) { return n[b] - n[a]; }).map(function (k) { return n[k] + ' ' + (n[k] === 1 ? k.toLowerCase() : k.toLowerCase().replace(/^súper destacado/, 'súper destacados').replace(/^destacado/, 'destacados')).replace(/zonaprop/, 'Zonaprop').replace(/mercado libre/, 'Mercado Libre').replace(/argenprop/, 'Argenprop'); }).join(' · ');
    return el('div', { class: 'tk-pane des-v' },
      P.length ? el('section', { class: 'g-sec' }, el('h3', { class: 'g-sec-h', text: P.length === 1 ? '1 pedido para poner en Tokko' : P.length + ' pedidos para poner en Tokko' }), el('div', { class: 'doc-ls' }, P.map(function (x) {
        return fila(x, capPorTid(x.tid), [x.tipo === 'pasa' ? 'Pasarle el ' + desTl(x) + ' de ' + (x.deProp || 'otra') : desQue(x), x.aseNom || aseName(x.ase), ago(x.creado)].filter(Boolean).join(' · '), null, [x.tipo === 'pasa' ? desAbre(x.deTid, 'Sacarlo de ' + (x.deProp || 'la otra')) : null, desAbre(x.tid, x.tipo === 'pasa' ? 'Ponerlo en esta' : ''), hecho(x), el('button', { type: 'button', class: 'btn sm-btn ghost', text: 'No se puede', onclick: function () { desNo(x); } })]);
      }))) : null,
      el('section', { class: 'g-sec' }, el('h3', { class: 'g-sec-h', text: 'Destacadas ahora' }), el('p', { class: 'sm', text: (res ? res + '. ' : '') + 'En Tokko se ponen y se sacan en la ficha de la propiedad, pestaña «Difusión».' }),
        A.length ? el('div', { class: 'doc-ls' }, A.map(function (y) {
          var x = y[0], p = y[1], d = desFin(x), pend = desPide(x.tid).length, real = p && statsT() > (x.respT || x.desde || '') && dayDiff(x.desde || todayStr()) <= -2 && !desReal(p).some(function (r) { return r.p === x.p; }), baja = !p || p.estado === 'baja';
          var tg = baja ? ['late', 'Ya no está publicada'] : real ? ['warn', 'En Tokko no figura'] : d < 0 ? ['late', 'Terminó el ' + dmy(x.hasta).slice(0, 5)] : d <= 5 ? ['warn', d === 0 ? 'Termina hoy' : d === 1 ? 'Termina mañana' : 'Termina en ' + d + ' días'] : null;
          return fila(x, p, [desTx(x), x.aseNom || aseName(x.ase), x.hasta ? 'hasta el ' + dmy(x.hasta).slice(0, 5) : ''].filter(Boolean).join(' · '), tg, [tg && !pend ? el('button', { type: 'button', class: 'btn sm-btn', text: 'Ya lo saqué', onclick: function () { desHecho(desPed('saca', x)); } }) : null, tg && !pend && !baja && !real ? hecho(desPed('sigue', x), 'Sigue un mes') : null, moreBtn([{ label: 'Sigue un mes más', fn: function () { desHecho(desPed('sigue', x)); } }, { label: 'Ya lo saqué', fn: function () { desHecho(desPed('saca', x)); } }, { label: 'Cambiar la fecha', fn: function () { desFecha(x); } }, { sep: true }, { label: 'Abrir en Tokko', fn: function () { window.open('https://www.tokkobroker.com/property/' + (+x.tid) + '/#tab5', '_blank', 'noopener'); } }])]);
        })) : el('p', { class: 'sm', text: 'Todavía no hay ninguna con fecha.' })),
      S.length ? el('section', { class: 'g-sec' }, el('details', { class: 'doc-g des-s', open: A.length ? null : true }, el('summary', {}, el('b', { text: 'Figuran destacadas en Tokko, sin fecha acá' }), el('span', { class: 'n', text: String(S.length) })), el('div', { class: 'des-to' }, el('p', { class: 'sm', text: 'Las que se pusieron directo en Tokko. Al anotarlas quedan con su fecha de fin y avisan antes de terminar.' }), S.length > 1 ? el('button', { type: 'button', class: 'btn primary', text: 'Anotar las ' + S.length, onclick: function () { desTodas(S.map(function (y) { return y[0]; })); } }) : null), el('div', { class: 'doc-ls' }, S.map(function (y) { var x = y[0]; return fila(x, y[1], [desTx(x), x.ase ? aseName(x.ase) : 'Sin asesor'].join(' · '), null, [hecho(desAnota(x), 'Anotar')]); })))) : null,
      el('div', { class: 'des-aj' }, desPrecios(), desLlave()));
  }
  CAP_TK.push('dest');
  capTabsLista = (function (o) { return function () { var L = o.apply(this, arguments), i = L.map(function (t) { return t[0]; }).indexOf('carga'); if (canGestion()) L.splice(i < 0 ? L.length : i + 1, 0, ['dest', 'Destacados', desPide().length || null]); return L; }; })(capTabsLista);
  /* la estrella al lado de la dirección */
  capFila = (function (o) { return function (p) { var n = o.apply(this, arguments); try { var D = desTodo(p), b = n.querySelector('.cap-m b'); if (D.length && b) b.append(el('span', { class: 'des-e', title: D.map(desTx).join(' y '), role: 'img', 'aria-label': D.map(desTx).join(' y ') }, icon('star', 13))); } catch (e) {} return n; }; })(capFila);

  /* ----- el asesor: en cada una de las suyas, en Inicio y en Avisos ----- */
  capRow = (function (o) { return function (p) {
    var n = o.apply(this, arguments), M = window.ASE_MODE, mn = M && desAseOn() && p.estado !== 'baja' && n && n.querySelector && n.querySelector('.g-cap-main'); if (!mn) return n;
    try {
      var D = desTodo(p), pe = desPide(p.tid)[0], k = n.querySelector('.cap-ac'); if (D.length || pe) mn.insertBefore(el('span', { class: 'row-wrap des-t' }, D.map(function (x) { return el('span', { class: 'tag ' + (desFin(x) <= 5 ? 'warn' : 'soon') }, icon('star', 12), desTx(x) + (x.hasta ? ' hasta el ' + dmy(x.hasta).slice(0, 5) : '')); }), pe ? el('span', { class: 'tag muted', text: pe.tipo === 'nuevo' ? 'Destacado pedido' : pe.tipo === 'pasa' && +pe.tid !== +p.tid ? 'Pediste pasarlo a otra' : 'Pedido a la oficina' }) : null), k || null);
      if (k && !k.querySelector('.des-b1')) k.append(el('button', { type: 'button', class: 'linkbtn des-b1', text: pe ? 'Ver el pedido' : D.length ? 'Cambiar el destacado' : 'Destacar', onclick: function (ev) { ev.stopPropagation(); desForm(p); } }));
    } catch (e) { console.error(e); } return n;
  }; })(capRow);
  diaItems = (function (o) { return function (a) {
    var L = o.apply(this, arguments); if (window.ASE_MODE && !desAseOn()) return L;
    try { desAct().filter(function (x) { return x.ase === a.id && desFin(x) <= 5 && desFin(x) >= -3 && !desPide(x.tid).length; }).forEach(function (x) { var d = desFin(x), p = capPorTid(x.tid); if (p && p.estado !== 'baja') L.push({ n: d <= 2 ? 80 : 62, ico: 'star', tono: 'o', t: (d < 0 ? 'Terminó' : 'Termina' + (d === 0 ? ' hoy' : d === 1 ? ' mañana' : '')) + ' el destacado de ' + x.prop, s: desTx(x) + (d > 1 ? ', hasta el ' + dmy(x.hasta).slice(0, 5) : '') + '. ¿Lo seguís un mes más?', btn: 'Elegir', fn: function () { desSigue(x, p); } }); });
      desAct().filter(function (x) { var p = capPorTid(x.tid); return x.ase === a.id && desFin(x) > 2 && p && p.estado === 'baja' && !desPide(x.tid).length; }).forEach(function (x) { L.push({ n: 64, ico: 'star', tono: 'o', t: 'Te quedó libre un destacado', s: x.prop + ' ya no está publicada: podés pasarlo a otra, hasta el ' + dmy(x.hasta).slice(0, 5) + '.', btn: 'Elegir', fn: function () { desLibre(x); } }); }); L.sort(function (x, y) { return y.n - x.n; }); } catch (e) {}
    return L;
  }; })(diaItems);
  aseAvisos = (function (o) { return function (aid) {
    var L = o.apply(this, arguments); if (window.ASE_MODE && !desAseOn()) return L;
    try {
      var lim = new Date(Date.now() - 45 * 864e5).toISOString(); G.destacados.filter(function (x) { return x.ase === aid && x.respT > lim && !x.anot; }).forEach(function (x) { L.push({ id: 'de' + x.id + x.estado, t: x.respT, txt: x.estado === 'rechazado' ? 'No se pudo: ' + desQue(x).replace(/^./, function (c) { return c.toLowerCase(); }) : x.tipo === 'saca' ? 'Se sacó el destacado de ' + x.prop : (x.tipo === 'sigue' ? 'Sigue destacada ' : 'Ya está destacada ') + x.prop, sub: x.estado === 'rechazado' ? x.resp || 'Hablalo con la oficina.' : x.tipo === 'saca' ? '' : desTx(x) + (x.hasta ? ', hasta el ' + dmy(x.hasta) : ''), tab: 'cap' }); });
      L.sort(function (a, b) { return a.t < b.t ? 1 : -1; });
    } catch (e) {} return L;
  }; })(aseAvisos);

  /* ----- Inicio de la oficina ----- */
  QUE.push(['dest', 'Destacados en los portales']); QUIEN.dest = ['vero'];
  ofiItems = (function (o) { return function () {
    var L = o.apply(this, arguments);
    try {
      if (canGestion()) {
        var ir = function () { gF.capTab = 'dest'; setView('cap'); }, P = desPide(); if (P.length === 1) L.push({ q: 'dest', n: 3, t: P[0].tipo === 'nuevo' ? 'Destacar ' + P[0].prop : desQue(P[0]), s: [P[0].tipo === 'nuevo' ? desTx(P[0]) : P[0].tipo === 'pasa' ? '' : P[0].prop, P[0].aseNom, ago(P[0].creado)].filter(Boolean).join(' · '), btn: 'Ver', fn: ir }); else if (P.length) L.push({ q: 'dest', n: 3, t: P.length + ' pedidos de destacados', s: P.slice(0, 3).map(function (x) { return x.prop; }).join(', '), btn: 'Ver', fn: ir });
        var V = desAct().filter(function (x) { return desFin(x) <= 3 && !desPide(x.tid).length; }); if (V.length) L.push({ q: 'dest', n: V.some(function (x) { return desFin(x) <= 0; }) ? 3 : 2, t: V.length === 1 ? (desFin(V[0]) < 0 ? 'Terminó' : 'Termina') + ' el destacado de ' + V[0].prop : V.length + ' destacados que terminan', s: V.length === 1 ? [desTx(V[0]), V[0].aseNom, 'hasta el ' + dmy(V[0].hasta).slice(0, 5)].filter(Boolean).join(' · ') : V.slice(0, 3).map(function (x) { return x.prop; }).join(', '), btn: 'Ver', fn: ir });
      }
    } catch (e) { console.error(e); } return L;
  }; })(ofiItems);
