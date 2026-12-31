  /* ===================== Los datos de la propiedad en cada cierre =====================
     Un cierre es, después, un comparable: tiene que quedar con el domicilio, el tipo, los ambientes y los m². Sin eso no se puede guardar (una precarga sí,
     pero no se confirma). Si la captación es nuestra, se une y los datos salen de ahí; si es de otra inmobiliaria, se cargan a mano o con la ficha, y queda
     de quién era para poder preguntarle. En la reserva se pide lo mismo sin frenarla. Los cierres de antes no se bloquean: se avisa y se listan en Cierres.
     Los datos viven en «prop», como siempre; se suman dorm, banos, antig, url, y agNom y agTel (el agente de la otra inmobiliaria y su contacto de trabajo). */
  function hisAlq(d) { return (d.operacion || 'venta') !== 'venta'; }
  function hisEsRes(d) { return !('puntas' in d) && !d.direccion; }
  /* la captación no es nuestra: compramos (o alquilamos) algo de otra inmobiliaria, o referimos la operación */
  function hisOtra(d) { if (d.refOut) return true; if (capOf(d.tokko)) return false; return hisEsRes(d) ? !rLados(d).v.nos : d.puntas === 'comprador'; }
  function hisInmob(d) { var pr = d.prop || {}; if (d.refOut) return d.refOut.quien || d.otraParte || pr.inmob || ''; return (hisEsRes(d) ? rLados(d).v.inmob : d.compartida === 'directo' ? '' : d.otraParte) || pr.inmob || ''; }
  function hisDirecto(d) { return !hisEsRes(d) && !d.refOut && d.puntas === 'comprador' && d.compartida === 'directo'; }
  /* qué falta, según el tipo: [clave, cómo se llama] */
  function hisTipo(t) { t = norm(t || ''); return /terreno|lote|campo/.test(t) ? 'lote' : /casa|quinta|chalet/.test(t) ? 'casa' : /depart|\bph\b|duplex|loft|piso/.test(t) ? 'depto' : t ? 'otro' : ''; }
  function hisFaltaProp(x, alq) {
    var F = [], k = hisTipo(x.tipo), c = +x.m2c > 0, t = +x.m2t > 0; if (!k) F.push(['tipo', 'el tipo de propiedad']);
    if ((k === 'casa' || k === 'depto') && !(+x.amb > 0)) F.push(['amb', 'los ambientes']);
    if (k === 'lote') { if (!c && !t) F.push(['m2t', 'los m² del terreno']); } else if (k === 'casa' || k === 'depto') { if (!c) F.push(['m2c', 'los m² cubiertos']); if (k === 'casa' && !alq && !t) F.push(['m2t', 'los m² totales']); } else if (!c && !t) F.push(['m2c', 'los m²']);
    return F;
  }
  function hisFalta(d) {
    var F = [], dir = str(hisEsRes(d) ? d.propiedad : d.direccion); if (!dir) F.push(['dir', 'la dirección']); else if (!/\d|s\/n/i.test(dir)) F.push(['dir', 'la altura en la dirección']);
    if (!str(d.localidad)) F.push(['loc', 'la localidad']); F = F.concat(hisFaltaProp(propOf(d), hisAlq(d)));
    if (hisOtra(d) && !hisDirecto(d) && !hisInmob(d)) F.push(['inm', 'la inmobiliaria que la tenía']); return F;
  }
  /* para guardar el cierre de un alquiler hace falta, además, la duración: con el total del contrato solo no se sabe cuánto se paga por mes */
  function hisFaltaCie(d) { var F = hisFalta(d); if (d.operacion === 'alquiler' && !hisEsRes(d) && !d.sinDur && !(+d.meses > 0 || +d.duracion > 0)) F.push(['meses', 'la duración del contrato']); return F; }
  function hisLista(L) { L = L.map(function (x) { return typeof x === 'string' ? x : x[1]; }); return L.length > 1 ? L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1] : L[0] || ''; }

  /* ----- unirlo a nuestra captación ----- */
  function hisMatch(d) {
    if (hisEsRes(d) || hisOtra(d) || (d.tokko && d.tokko.id != null) || !fotoK(d.direccion)) return null; var p = cieCap(d); if (!p || String(d.capNo || '') === String(p.tid) || (d.capNos || []).indexOf(String(p.tid)) >= 0) return null;
    return p.cierre && p.cierre.id && p.cierre.id !== d.id && gGet('cierres', p.cierre.id) ? null : p;
  }
  function hisUne(d, p) {
    var f = capFill({ precio: d.valor, prop: d.prop }, p, capAse(p)), g = { tokko: f.tokko, prop: f.prop, capAse: capAse(p) || d.capAse || '' }; if (!str(d.localidad) && f.localidad) { g.localidad = f.localidad; g.juris = f.juris; }
    gSetter('cierres', function () { gFill(); })(g);
  }
  function hisCapTx(p) { return dirCorta(p.dir || p.titulo) + (p.loc ? ', ' + p.loc : '') + ' (' + [capAse(p) ? aseName(capAse(p)) : 'sin asesor', p.estado === 'baja' && p.baja ? 'dada de baja ' + (capAprox(p) ? 'hacia el ' : 'el ') + dmy(p.baja) : capPrecioTxt(p)].filter(Boolean).join(', ') + ')'; }

  /* ----- los controles, al guardar y al confirmar. Devuelven true si puede seguir ----- */
  function hisPasa(d, err) {
    var p = hisMatch(d), F; if (p) { hisPregunta(d, p); return false; }
    F = hisFaltaCie(d); if (F.length && !d.borrador) { hisMarca(F, true); err('No se puede guardar el cierre: ' + (F.length > 1 ? 'faltan ' : 'falta ') + hisLista(F) + '.'); return false; } return true;
  }
  async function hisPregunta(d, p) {
    var g = gOpen, si = await confirmBox('¿Es esta captación?', hisCapTx(p) + '. Si es la misma, el cierre queda unido y toma de ahí los datos, las fotos y la ubicación.', 'Sí, es esa', false);
    if (gOpen !== g || !g || g.draft !== d) return; if (si) hisUne(d, p); else d.capNo = String(p.tid); saveNewCie();
  }
  function hisConfirma(d) {
    var F = hisFaltaCie(d); if (!F.length) return true;
    hisMarca(F, true); toast('No se puede confirmar el cierre: ' + (F.length > 1 ? 'faltan ' : 'falta ') + hisLista(F) + '.', { kind: 'error' }); return false;
  }
  /* lo que se guarda: los datos completos, también los que venían de la captación, para que no dependan de que siga en Tokko */
  function hisFoto(o) { var pr = propOf(o), r = {}; Object.keys(pr).forEach(function (k) { if (pr[k] != null && pr[k] !== '') r[k] = pr[k]; }); return r; }
  /* pinta en rojo lo que falta y, si se pidió, va hasta el primero */
  var HIS_L = { tipo: /^Tipo$/, amb: /^Ambientes/, m2c: /^m² cubiertos/, m2t: /^m² totales/, dir: /^(Dirección|Propiedad)$/, loc: /^Localidad/, inm: /^Inmobiliaria que la tenía/, meses: /^Duración del contrato/ };
  function hisMarca(F, va) {
    var L = Array.prototype.slice.call(document.querySelectorAll('#gpBody .field')), P = null;
    F.forEach(function (x) { var f = L.filter(function (n) { var s = n.firstElementChild; return s && HIS_L[x[0]].test(s.textContent.trim()); })[0]; if (f) { f.classList.add('his-f'); if (!P) P = f; } });
    if (va && P) { var i = P.querySelector('input, select'); try { P.scrollIntoView({ block: 'center' }); if (i) i.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* ----- la ubicación del cierre, para que aparezca en el mapa y por cercanía ----- */
  async function hisUbica(id) {
    var c = gGet('cierres', id), p = c && capOf(c.tokko); if (!c || c.geo || (p && p.lat != null) || !/\d/.test(c.direccion || '') || window.ASE_MODE) return;
    var d = c.direccion, l = c.localidad || '', g = null; try { g = await domUbica(d, l); } catch (e) {} var x = gGet('cierres', id); if (g && x && x.direccion === d && (x.localidad || '') === l && !x.geo) gUpd('cierres', id, { geo: { lat: g.lat, lng: g.lng } });
  }
  gUpd = (function (o) { return function (n, id, f) {
    var c = n === 'cierres' && f && !window.ASE_MODE && ('direccion' in f || 'localidad' in f || f.borrador === false) ? gGet(n, id) : null, ot = c && (('direccion' in f && norm(f.direccion) !== norm(c.direccion)) || ('localidad' in f && norm(f.localidad) !== norm(c.localidad)));
    var de = c && c.direccion; if (ot && c.geo) f = Object.assign({}, f, { geo: null }); var r = o.call(this, n, id, f); if (c && (ot || f.borrador === false)) setTimeout(function () { hisUbica(id); }, 0); if (ot && 'direccion' in f) cieRenombra(id, de, f.direccion); return r;
  }; })(gUpd);

  /* ----- la sección «Datos de la propiedad» ----- */
  propSec = (function (o) { return function (d, set, isCie) {
    var s = o.apply(this, arguments); if (window.ASE_MODE) return s;
    try {
      var pr = propOf(d), F = isCie && (!d.id || d.borrador) ? hisFaltaCie(d) : hisFalta(d), otra = hisOtra(d), k = hisTipo(pr.tipo), cp = capOf(d.tokko), nuevo = isCie && !d.id, m = hisMatch(d), h = s.querySelector('.g-sec-h');
      function up(f) { set({ prop: Object.assign({}, d.prop || {}, f) }); }
      function campo(q, num, ph) { var i = el('input', { type: 'text', inputmode: num ? 'decimal' : null, value: pr[q] != null ? String(pr[q]).replace('.', num ? ',' : '.') : '', placeholder: ph || '', autocomplete: 'off' }); i.addEventListener('change', function () { var x = {}; x[q] = num ? numIn(i.value) : i.value.trim(); up(x); }); return i; }
      var foto = (pr.fotos || []).length || pr.url || (cp && (cp.foto || (cp.fotos || []).length)), B;
      if (F.length) B = el('div', { class: 'his-e mal' }, el('b', { text: (F.length > 1 ? 'Faltan ' : 'Falta ') + hisLista(F) + '.' }), el('span', { class: 'sm', text: !isCie ? 'No frena la reserva, pero el cierre los va a pedir.' : d.borrador ? 'Podés dejarlo en precarga. Para confirmarlo hay que completarlos.' : nuevo ? 'Son obligatorios: sin eso el cierre no se guarda.' : 'Completalo para que sirva como comparable en las tasaciones.' }));
      else B = el('div', { class: 'his-e' }, el('b', { text: 'Datos completos.' }), el('span', { class: 'sm', text: foto ? 'Sirve como comparable en las tasaciones.' : 'Si podés, sumá una foto o el link del aviso: hace mejor al comparable.' }));
      if (m) B.append(el('div', { class: 'his-m' }, el('span', { class: 'sm', text: 'Puede ser nuestra captación ' + hisCapTx(m) + '.' }), el('button', { type: 'button', class: 'btn sm-btn', text: 'Unirla y traer los datos', onclick: function () { hisUne(d, m); toast('Unido a la captación: los datos, las fotos y la ubicación salen de ahí.'); } })));
      if (h) h.after(B); else s.prepend(B);
      var G2 = [k === 'lote' ? null : fld('Dormitorios', campo('dorm', 1)), k === 'lote' ? null : fld('Baños', campo('banos', 1)), k === 'lote' ? null : fld('Antigüedad (años)', campo('antig', 1)), cp ? null : fld('Link del aviso', campo('url', 0, 'https://…'))].filter(Boolean), g1 = s.querySelector('.grid');
      if (G2.length && g1) g1.after(el('div', { class: 'grid' }, G2));
      if (isCie) hisFotoSec(s, d, up);
      if (otra) {
        var dir = hisDirecto(d), inm = hisInmob(d);
        s.append(el('div', { class: 'his-o' }, el('b', { text: 'De quién era la captación' }), dir ? el('p', { class: 'sm', text: 'Trato directo con el dueño, sin otra inmobiliaria.' }) : el('div', { class: 'grid' },
          d.refOut ? fld('Inmobiliaria que la tenía', el('input', { type: 'text', value: inm, disabled: true }), 'Es la que figura en «Referidos».') : fld('Inmobiliaria que la tenía', listSel('inmobiliarias', inm, function (v, it) {
            if (!isCie) { var L = JSON.parse(JSON.stringify(rLados(d))); delete L.legacy; L.v.inmob = v; set({ lados: L }); } else { var x = { otraParte: v }; if (it && it.red) x.compartida = 'red'; set(x); } setTimeout(function () { try { gFill(); } catch (e) {} }, 0);
          }, 'Elegí la inmobiliaria'), isCie ? 'Si fue directo con el dueño, elegilo en «La otra punta».' : null),
          fld('Agente (opcional)', campo('agNom', 0, 'Nombre y apellido')), fld('Su teléfono o mail de trabajo (opcional)', campo('agTel', 0))), dir ? null : el('p', { class: 'sm', text: 'Lo ven los asesores al tasar, para pedirle más datos. No cargues acá datos del dueño ni del cliente.' })));
      }
      if (F.length && isCie) setTimeout(function () { if (s.isConnected) hisMarca(F); }, 0);
    } catch (e) { console.error(e); } return s;
  }; })(propSec);
  /* al pasar de la reserva al cierre, viaja de quién fue la captación */
  openCie = (function (o) { return function (id, draft) {
    try { var r = !id && draft && draft.reservaId && !draft.capAse && gGet('reservas', draft.reservaId), L = r && !r.refOut && rLados(r); if (L && L.v.nos && L.v.ase) draft.capAse = L.v.ase; } catch (e) {} return o.apply(this, arguments);
  }; })(openCie);

  /* ----- las fotos que sube la oficina (tasfotos) -----
     Las leen los asesores solo si están elegidas para comparables (prop.fok) en un cierre confirmado, de venta o de alquiler: ahí la foto lleva com: 1, que es lo que miran las
     reglas. Las que se suben en el cierre quedan elegidas; las que vienen de la reserva y las de antes, no, hasta que la oficina las marque. */
  function hisTf(pr) { return ((pr || {}).fotos || []).filter(function (f) { return /^tf:/.test(f); }); }
  function hisFok(pr) { var k = (pr || {}).fok || []; return hisTf(pr).filter(function (f) { return k.indexOf(f) >= 0; }); }
  function hisFotoVa(pr) { var k = hisFok(pr); return ((pr || {}).fotos || []).filter(function (f) { return !/^tf:/.test(f) || k.indexOf(f) >= 0; }); }
  function hisTemp(c) { return /temp/i.test(c.operacion || ''); }
  function hisFotoPend(c) { return hisTemp(c) || capOf(c.tokko) ? 0 : hisTf(c.prop).length - hisFok(c.prop).length; }
  function hisFotoCom(c) { return c && !c.borrador && !hisTemp(c) ? hisFok(c.prop) : []; }
  function hisFotoDif(a, b) {
    var db = tfDb(); if (!db || window.ASE_MODE) return;
    function pon(L, v) { L.forEach(function (f) { db.collection('tasfotos').doc(f.slice(3)).update({ com: v }).catch(function (e) { console.warn(e); toast(v ? 'Una foto del cierre no se pudo mostrar a los asesores. Desmarcala y marcala de nuevo.' : 'Una foto del cierre no se pudo ocultar a los asesores. Marcala y desmarcala de nuevo.', { kind: 'error' }); }); }); }
    pon(b.filter(function (f) { return a.indexOf(f) < 0; }), 1); pon(a.filter(function (f) { return b.indexOf(f) < 0; }), 0);
  }
  function hisFotoMira(o) { return function (n, id) { if (n !== 'cierres' || window.ASE_MODE) return o.apply(this, arguments); var a = hisFotoCom(gGet(n, id)), r = o.apply(this, arguments); hisFotoDif(a, hisFotoCom(gGet(n, id))); return r; }; }
  gSet = hisFotoMira(gSet); gUpd = hisFotoMira(gUpd); gDel = hisFotoMira(gDel);
  /* en la sección de la propiedad: cuáles se usan */
  function hisFotoSec(s, d, up) {
    var pr = d.prop || {}, T = hisTf(pr), K = hisFok(pr), C = s.querySelectorAll('.ficha-f'); if (!T.length || !C.length || hisTemp(d)) return;
    (pr.fotos || []).forEach(function (f, i) {
      if (!C[i] || T.indexOf(f) < 0) return; var on = K.indexOf(f) >= 0;
      C[i].classList.add('his-fo'); C[i].append(el('button', { type: 'button', class: 'his-fb' + (on ? ' on' : ''), 'aria-pressed': String(on), title: on ? 'La ven los asesores y puede salir en el ACM. Tocá para que no.' : 'Hoy la ve solo la oficina. Tocá para usarla en las tasaciones.', text: on ? '✓ En el ACM' : 'Usar', onclick: function () { up({ fok: on ? K.filter(function (x) { return x !== f; }) : K.concat([f]) }); } }));
    });
    var n = T.length - K.length, q = el('div', { class: 'his-fn' + (n ? ' mal' : '') }, el('span', { class: 'sm', text: n ? (n === 1 ? 'Hay 1 foto que ve solo la oficina.' : 'Hay ' + n + ' fotos que ve solo la oficina.') + ' Marcá las de la propiedad para que los asesores las usen en el ACM. Las que muestren datos de un cliente, no.' : 'Estas fotos las ven los asesores al tasar y pueden salir en el ACM. Si alguna muestra datos de un cliente, desmarcala.' }),
      n > 1 ? el('button', { type: 'button', class: 'btn sm-btn', text: 'Usar todas', onclick: function () { up({ fok: T.slice() }); } }) : null);
    s.querySelector('.ficha-fotos').after(q);
  }

  /* ----- de quién fue la captación de cada vendida ----- */
  function hisEx(id) { var a = gGet('asesores', id); return a && a.activo === false ? 1 : 0; }
  /* o: ofi (nuestra), otra (de otra inmobiliaria) o dir (del dueño); n: nuestro asesor; q: quién hizo la operación. Sin clientes, comisiones ni nada privado */
  function hisOrigen(c, p) {
    var P = c ? cParts(c).map(function (x) { return x.id; }).filter(Boolean) : [], q = P.map(aseName).filter(Boolean), a = '';
    if (c && !p) p = capOf(c.tokko);
    if (c && !p && hisOtra(c)) { if (hisDirecto(c)) return { o: 'dir', q: hisLista(q) }; var pr = c.prop || {}; return { o: 'otra', inm: hisInmob(c), ag: pr.agNom || '', tel: pr.agTel || '', q: hisLista(q), ref: c.refOut ? 1 : 0, alq: hisAlq(c) ? 1 : 0 }; }
    if (p) a = capAse(p); if (!a && c) { var r = c.reservaId && gGet('reservas', c.reservaId), L = r && rLados(r); a = L && L.v.nos && L.v.ase || c.capAse || (P.length === 1 ? P[0] : ''); }
    return a && aseName(a) ? { o: 'ofi', n: aseName(a), ex: hisEx(a) } : p && p.prod ? { o: 'ofi', n: p.prod, ex: 1 } : { o: 'ofi', q: hisLista(q) };
  }
  function hisDeV(v) { return hisOrigen(v.cid ? gGet('cierres', v.cid) : null, v.pid ? gGet('captaciones', v.pid) : null); }
  function hisTx(x) {
    var yo = window.ASE_MODE ? aseName(window.ASE_MODE.asesorId) : '';
    if (x.o === 'ofi') return x.n ? (yo && x.n === yo ? 'Captación tuya' : 'Captación de ' + x.n + (x.ex ? ' (ya no está en la oficina)' : '')) : 'Captación de la oficina' + (x.q ? ' · operación de ' + x.q : '');
    if (x.o === 'dir') return 'Del dueño directo' + (x.q ? ' · operación de ' + x.q : '');
    return 'Captación de ' + (x.inm || 'otra inmobiliaria') + (x.ag ? ' · ' + x.ag : '') + (x.tel ? ' · ' + x.tel : '') + (x.q ? ' · ' + (x.ref ? 'la refirió ' : (x.alq ? 'el alquiler lo hizo ' : 'la compra la hizo ')) + x.q : '');
  }
  function hisLinea(x) {
    if (!x) return null; var t = String(x.tel || '').trim(), n = t.replace(/[^\d+]/g, ''), a = /^\S+@\S+\.\S+$/.test(t) ? 'mailto:' + t : n.length >= 8 ? 'tel:' + n : '';
    return el('span', { class: 'his-l' }, el('span', { class: 'tag ' + (x.o === 'ofi' ? 'blue' : 'muted'), text: x.o === 'ofi' ? 'De la oficina' : x.o === 'dir' ? 'Dueño directo' : 'De otra inmobiliaria' }), el('span', { class: 'sm' }, hisTx(x.o === 'otra' && a ? Object.assign({}, x, { tel: '', q: '' }) : x), x.o === 'otra' && a ? [' · ', el('a', { href: a, text: t }), x.q ? ' · ' + (x.ref ? 'la refirió ' : (x.alq ? 'el alquiler lo hizo ' : 'la compra la hizo ')) + x.q : ''] : null));
  }

  /* ----- las vendidas llegan a la tasación con todo lo que se sabe ----- */
  /* Tokko separa los monoambientes de los departamentos; para comparar son lo mismo */
  function hisTasTipo(t) { return /^(monoambiente|loft)$/i.test(String(t || '').trim()) ? 'Departamento' : t; }
  function hisLlena(c) {
      if (c.src !== 'base-v') return;
      try {
        var id = String(c.key).slice(1), cie = c.key.charAt(0) === 'c' ? gGet('cierres', id) : null, p = cie ? capOf(cie.tokko) : gGet('captaciones', id), pr = cie ? propOf(cie) : {};
        if (cie) { c.m2c = +pr.m2c || null; c.m2t = +pr.m2t || null; } else if (p) { c.m2c = +p.supCub || null; c.m2t = +p.supTot || +p.sup || null; }
        ['dorm', 'banos', 'antig'].forEach(function (k) { if (pr[k] != null && pr[k] !== '') c[k] = pr[k]; }); if (!c.desc && pr.carac) c.desc = Array.isArray(pr.carac) ? pr.carac.join('\n') : String(pr.carac); if (!c.url && /^https?:\/\/\S+$/.test(pr.url || '')) c.url = pr.url;
        /* de las fotos subidas a mano, solo las elegidas para comparables: una captura puede mostrar datos de un cliente */
        if (cie) { var ff = hisFotoVa(pr); if (ff.length || !p) c.fotos = ff.slice(0, 4); else c.fotos = []; }
        if (p) {
          if (p.lat != null && p.lng != null) { c.lat = p.lat; c.lng = p.lng; } if (!(c.fotos || []).length) c.fotos = (p.fotos && p.fotos.length ? p.fotos : p.foto ? [p.foto] : []).slice(0, 4);
          if (c.antig == null && p.antig != null) c.antig = p.antig; if (!c.desc) c.desc = p.desc || ''; if (p.titulo) c.titulo = p.titulo; if (!c.url && p.estado !== 'baja' && p.url) c.url = p.url; if (!c.dir) c.dir = p.dir || '';
        }
        c.cap = hisOrigen(cie, p); if (c.cap.o === 'otra') c.publica = c.cap.inm; else if (c.cap.o === 'dir') c.publica = 'Dueño directo';
      } catch (e) { console.error(e); }
  }
  tasBaseItems = (function (o) { return function () { var L = o.apply(this, arguments); if (!aseLive()) L.forEach(hisLlena); return L; }; })(tasBaseItems);
  /* en los ya sumados: el origen se busca en la base de hoy, así también lo muestran los de antes */
  var HIS_C = { t: 0, m: {} };
  function hisDeComp(c) { if (c.src !== 'base-v' || !c.key) return null; if (Date.now() - HIS_C.t > 1500) { HIS_C = { t: Date.now(), m: {} }; tasBaseItems().concat(alqBaseItems()).forEach(function (x) { if (x.cap) HIS_C.m[x.key] = x.cap; }); } return HIS_C.m[c.key] || c.cap || null; }
  /* una fila de «Sugeridos de nuestra base» */
  function tasCandFila(t, c, cf) {
    var u = compUSD(c, cf), h = m2Hom(c.m2c, c.m2t, cf.coef), v = c.src === 'base-v', A = cf.alq, F = [], n1 = function (x) { return String(x).replace('.', ','); };
    if (!compDir(c)) F.push('el domicilio'); F = F.concat(hisFaltaProp(c, !!A).map(function (x) { return x[1]; }));
    var D = [c.loc, c.tipo, c.amb ? c.amb + ' amb.' : '', c.dorm ? c.dorm + ' dorm.' : '', c.banos ? c.banos + (+c.banos === 1 ? ' baño' : ' baños') : '', c.m2c ? n1(c.m2c) + ' m² cub.' : '', c.m2t && +c.m2t !== +c.m2c ? n1(c.m2t) + ' m² tot.' : '', c.antig != null && c.antig !== '' ? (+c.antig ? c.antig + ' años' : 'a estrenar') : '', c.km != null ? 'a ' + c.km.toFixed(1).replace('.', ',') + ' km' : ''].filter(Boolean).join(' · ');
    return el('div', { class: 'tas-cand' }, (c.fotos || [])[0] ? fotoImg(c.fotos[0], 'tas-cimg') : el('span', { class: 'tas-cimg ph' }, icon('home', 18)),
      el('span', { class: 'tas-cmain his-c' }, el('b', { text: compNom(c) }), el('span', { class: 'his-l' }, el('span', { class: 'tag ' + (v ? 'ok' : 'soon'), text: v ? (A ? 'Alquilada' : 'Vendida') : 'Publicada' }), F.length ? el('span', { class: 'tag warn', text: (F.length > 1 ? 'Faltan ' : 'Falta ') + hisLista(F) }) : null),
        el('span', { class: 'sm', text: D }), c.nota ? el('span', { class: 'sm', text: c.nota }) : null, v ? hisLinea(c.cap) : null, c.url ? el('a', { class: 'sm', href: c.url, target: '_blank', rel: 'noopener', text: 'Ver el aviso' }) : null),
      el('span', { class: 'tas-cp' }, el('b', { text: u ? (A ? money(u, cf.mon) : usdK(u)) : '–' }), el('span', { class: 'sm', text: u && h ? tasM2(cf, u / h) + '/m²' : '' })),
      el('button', { type: 'button', class: 'btn sm-btn', text: 'Agregar', onclick: function () { tasAdd(t, [c]); } }));
  }

  /* ----- Cierres: los que quedaron sin datos, venta y alquiler por separado ----- */
  /* de noviembre de 2026 para atrás no se pide nada: lo que falte no se va a completar. No figura en los avisos, en los filtros ni en Inicio */
  function cieViejo(c) { var f = String(c.fecha || c.fechaReserva || '').slice(0, 10); return !!f && f < '2026-12-01'; }
  function cieSinLiq() { return cReal().filter(function (c) { return !c.liquidado && !c.sinFirma && !cieViejo(c); }).sort(function (a, b) { return String(a.fecha) < String(b.fecha) ? -1 : 1; }); }
  function hisSin(alq) { return cReal().filter(function (c) { return !cieViejo(c) && hisAlq(c) === !!alq && hisFalta(c).length; }); }
  cieRow = (function (o) { return function (c) {
    var n = o.apply(this, arguments); try { if (/^p[va]$/.test(gF.cieFalta || '') && !c.borrador) { var F = hisFalta(c), b = n.querySelector('.g-prop b'); if (F.length && b) b.after(el('span', { class: 'sm his-q', text: (F.length > 1 ? 'Faltan ' : 'Falta ') + hisLista(F) })); } } catch (e) {} return n;
  }; })(cieRow);
