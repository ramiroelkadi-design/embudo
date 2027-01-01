  /* ===================== Carga de propiedades: el asesor la arma, la oficina la aprueba y pasa a Tokko ===================== */
  G.cargas = [];
  G_VIEWS.car = 'cargas';
  aseW = (function (o) { return function (n) { return o(n) || (n === 'cargas' && aseLive() && aseDb); }; })(aseW);
  aseModeStart = (function (o) { return function (db) {
    var r = o.apply(this, arguments), M = window.ASE_MODE; if (!M || M.preview || !db) return r;
    try { db.collection('cargas').where('ase', '==', M.asesorId).onSnapshot(function (sn) { G.cargas = sn.docs.map(function (d) { var x = clone(d.data() || {}); x.id = d.id; return x; }); carVirt(); gReady.cargas = true; tasAseRefreshSafe(); }, function () { gReady.cargas = true; }); } catch (e) {}
    return r;
  }; })(aseModeStart);
  var CAR_EST = { borrador: ['muted', 'Borrador'], revision: ['soon', 'En revisión'], observada: ['warn', 'Con observaciones'], aprobada: ['ok', 'Aprobada'], tokko: ['ok', 'En Tokko'] };
  function carTagDe(c) { return c.estado === 'revision' ? ['soon', window.ASE_MODE ? 'En la oficina' : 'Para aprobar'] : c.estado === 'aprobada' && (window.ASE_MODE || (gConf.tkSolo && !(c.tkMal || []).length)) ? ['soon', 'En camino a Tokko'] : CAR_EST[c.estado] || CAR_EST.borrador; }
  var CAR_TIPOS = [['2', 'Departamento'], ['3', 'Casa'], ['13', 'PH'], ['1', 'Terreno'], ['31', 'Monoambiente'], ['5', 'Oficina'], ['7', 'Local'], ['10', 'Cochera'], ['14', 'Depósito'], ['24', 'Galpón'], ['4', 'Quinta'], ['15', 'Fondo de comercio'], ['8', 'Edificio comercial'], ['33', 'Edificio residencial'], ['9', 'Campo'], ['12', 'Nave industrial'], ['21', 'Isla']];
  function carTipoN(t) { var x = CAR_TIPOS.filter(function (y) { return y[0] === String(t); })[0]; return x ? x[1] : ''; }
  var CAR_COND = [['', 'Sin especificar'], ['Excellent', 'Excelente'], ['Very good', 'Muy bueno'], ['Good', 'Bueno'], ['Recicled', 'Reciclado'], ['Semi new', 'Seminuevo'], ['Used', 'Usado'], ['Regular', 'Regular'], ['To refurbish', 'A refaccionar'], ['Being refurbished', 'En reforma']];
  var CAR_SITU = [['', 'Sin especificar'], ['Empty', 'Vacía'], ['Owner', 'Vive el propietario'], ['Tenant', 'Con inquilino'], ['In use', 'Habitada'], ['Construction company', 'Constructora']];
  var CAR_ORI = [['', 'Sin especificar'], ['2', 'Norte'], ['1', 'Sur'], ['4', 'Este'], ['3', 'Oeste'], ['6', 'Noreste'], ['8', 'Noroeste'], ['5', 'Sudeste'], ['7', 'Suroeste']];
  var CAR_DISP = [['', 'Sin especificar'], ['2', 'Frente'], ['1', 'Contrafrente'], ['3', 'Interno'], ['4', 'Lateral'], ['5', 'Esquina']];
  /* números de etiqueta de Tokko; primero las que más se usan */
  var CAR_TAGS = [
    ['Servicios', 8, [[5, 'Electricidad'], [1, 'Agua corriente'], [3, 'Gas natural'], [2, 'Cloaca'], [4, 'Internet'], [8, 'Cable'], [6, 'Pavimento'], [7, 'Teléfono'], [1507, 'Wifi'], [1477, 'Gas envasado'], [1499, 'Energía trifásica'], [1628, 'Encargado']]],
    ['Ambientes', 10, [[12, 'Cocina'], [10, 'Balcón'], [22, 'Living comedor'], [20, 'Lavadero'], [14, 'Comedor diario'], [25, 'Terraza'], [23, 'Patio'], [19, 'Jardín'], [11, 'Baulera'], [26, 'Toilette'], [163, 'Escritorio'], [27, 'Vestidor'], [1516, 'Galería'], [15, 'Dependencia'], [18, 'Hall'], [87, 'Cocina americana'], [1555, 'Balcón terraza'], [1558, 'Playroom'], [192, 'Despensa'], [9, 'Altillo'], [24, 'Sótano'], [17, 'Oficina'], [1504, 'Baño de servicio'], [1523, 'Palier'], [168, 'Biblioteca']]],
    ['Comodidades', 12, [[28, 'Aire acondicionado'], [35, 'Parrilla'], [47, 'Apto profesional'], [46, 'Apto mascotas'], [51, 'Pileta'], [31, 'Calefacción'], [1390, 'Luminoso'], [41, 'SUM'], [33, 'Gimnasio'], [36, 'Quincho'], [40, 'Solarium'], [1524, 'Seguridad 24 hs'], [1547, 'Ascensor'], [42, 'Seguridad'], [29, 'Alarma'], [1603, 'Apto comercial'], [1512, 'Calefacción individual'], [101, 'Calefacción central'], [1514, 'Calefacción por radiadores'], [1692, 'Losa radiante'], [1513, 'Calefacción por aire'], [1533, 'Aire central'], [30, 'Amoblado'], [1505, 'Laundry'], [1526, 'Portería'], [1549, 'Palier privado'], [1551, 'Semipiso'], [1680, 'Piso'], [495, 'Parquet'], [123, 'Doble vidrio (DVH)'], [1503, 'Chimenea'], [1108, 'Puerta blindada'], [1544, 'Cochera fija'], [1030, 'Cochera subterránea'], [1816, 'Bicicletero'], [1800, 'Cowork'], [1534, 'Pileta climatizada'], [38, 'Sala de juegos'], [39, 'Sauna'], [34, 'Hidromasaje'], [32, 'Centro de deportes'], [1613, 'Cancha de tenis'], [1509, 'Juegos para niños'], [52, 'Riego automático'], [1585, 'Vista al río'], [1799, 'Barrio privado'], [1520, 'Club House'], [1582, 'Acceso movilidad reducida'], [1458, 'Terreno subdivisible']]]
  ];
  var CAR_DOCS = {
    venta: [['aut', 'Autorización de venta firmada', 1], ['tit', 'Título o escritura', 1], ['dni', 'DNI de los titulares', 1], ['plano', 'Plano'], ['regl', 'Reglamento de copropiedad (si es PH)'], ['exp', 'Expensas'], ['imp', 'Impuestos y servicios'], ['otro', 'Otro (poder, sucesión, divorcio…)']],
    alquiler: [['aut', 'Autorización de alquiler firmada', 1], ['tit', 'Título o escritura', 1], ['dni', 'DNI de los titulares', 1], ['exp', 'Expensas'], ['imp', 'Impuestos y servicios'], ['regl', 'Reglamento de copropiedad'], ['otro', 'Otro (poder, sucesión…)']]
  };
  function carDocLista(c) { return CAR_DOCS[(c.ops || {}).v && (c.ops.v.on) ? 'venta' : 'alquiler']; }
  function carSinAmb(c) { return ['1', '9', '10', '12', '14', '24', '15', '21'].indexOf(String(c.tipo || '')) >= 0; }
  function carTieneTerreno(c) { return ['1', '3', '4', '9', '12', '14', '24', '13', '8', '33', '21'].indexOf(String(c.tipo || '')) >= 0; }
  function carEnEdificio(c) { return ['2', '31', '5', '10', '7'].indexOf(String(c.tipo || '')) >= 0; }
  function carDir(c) { var d = c.dir || {}; return [d.calle, d.nro].filter(Boolean).join(' ') + (d.piso ? ' Piso ' + d.piso : '') + (d.depto ? ' Departamento ' + d.depto : '') + (d.compl ? ' ' + d.compl : '') + (d.lote ? ' Lote ' + d.lote : ''); }
  function carDirPub(c) { var d = c.dir || {}; if (d.pub) return d.pub; if (!d.calle) return ''; var n = parseInt(d.nro, 10); return d.calle + (n >= 100 ? ' al ' + Math.floor(n / 100) * 100 : n ? ' ' + n : ''); }
  function carOpTxt(c) { var o = c.ops || {}; return [['v', 'Venta'], ['a', 'Alquiler']].filter(function (x) { return o[x[0]] && o[x[0]].on; }).map(function (x) { var y = o[x[0]]; return x[1] + (+y.p ? ' ' + money(+y.p, y.m) : ''); }).join(' · '); }
  function carTituloAuto(c) {
    var o = c.ops || {}, op = o.v && o.v.on ? 'Venta' : o.a && o.a.on ? 'Alquiler' : '', amb = +c.amb, t = carTipoN(c.tipo);
    if (!t) return ''; return t + (amb && !carSinAmb(c) && c.tipo !== '31' ? ' ' + amb + ' ambientes' : '') + (op ? ' en ' + op.toLowerCase() : '') + (c.zona && c.zona.n ? ' en ' + c.zona.n : '');
  }
  function carPuedeEditar(c) { if (!window.ASE_MODE) return canGestion() && c.estado !== 'tokko'; return aseLive() && ['borrador', 'observada'].concat(c.ed ? [] : ['revision']).indexOf(c.estado || 'borrador') >= 0; }
  function carTot(c) { var s = c.sup || {}; if (+s.tot) return +s.tot; return Math.round(((+s.cub || 0) + (+s.semi || 0) + (+s.desc || 0)) * 100) / 100 || null; }
  /* la lista de estados de Tokko trae todas las fichas (también las que están en tasación): si no figura, la borraron allá */
  function carNoEsta(c) { return c.estado === 'tokko' && +c.tid > 0 && !!c.tkT && !!TKD.estT && new Date(TKD.estT) - new Date(c.tkT) > 3e5 && Object.keys(TKD.est).length > 20 && !TKD.est[c.tid]; }
  function carM2(v) { v = Math.round(+v * 100) / 100; return fmtN(v, (String(v).split('.')[1] || '').length); }
  /* qué falta: lo obligatorio y lo recomendado */
  function carFalta(c) {
    var E = [], R = [], o = c.ops || {}, d = c.dir || {}, s = c.sup || {}, p = c.prop || {}, fo = (c.fotos || []).filter(function (f) { return !f.pl; }), T = {}; (c.docs || []).forEach(function (x) { if (!x.del) T[x.t] = 1; });
    if (!(o.v && o.v.on) && !(o.a && o.a.on)) E.push(['dat', 'Elegí si es venta, alquiler o las dos']);
    if (o.v && o.v.on && !+o.v.p) E.push(['dat', 'Falta el precio de venta']); if (o.a && o.a.on && !+o.a.p) E.push(['dat', 'Falta el precio de alquiler']);
    if (!c.ase && !window.ASE_MODE) E.push(['dat', 'Falta elegir el asesor (Mercado Libre usa su cupo de avisos)']);
    if (!c.tipo) E.push(['dat', 'Falta el tipo de propiedad']);
    if (!d.calle) E.push(['dat', 'Falta la calle']); if (!d.nro && !d.lote) E.push(['dat', 'Falta la altura (o el lote)']);
    if (!c.zona || !c.zona.id) E.push(['dat', 'Falta elegir la zona de la lista']);
    if (carEnEdificio(c) && c.tipo !== '7' && !d.piso && !d.depto) R.push(['dat', 'Piso y departamento']);
    if (c.tipo === '1' || c.tipo === '9') { if (!+s.terr) E.push(['car', 'Falta la superficie del terreno']); }
    else if (c.tipo && c.tipo !== '10' && c.tipo !== '15' && !+s.cub) E.push(['car', 'Falta la superficie cubierta']);
    if (c.tipo && !carSinAmb(c)) { if (!+c.amb && c.tipo !== '31') E.push(['car', 'Faltan los ambientes']); if (!+c.ban) R.push(['car', 'Baños']); if (!c.ant || !c.ant.t) R.push(['car', 'Antigüedad']); }
    if ((c.tags || []).length < 10) R.push(['car', 'Servicios, ambientes y comodidades: Zonaprop pide al menos 10 (hay ' + (c.tags || []).length + ')']);
    if (!String(c.titulo || '').trim()) E.push(['txt', 'Falta el título']);
    if (String(c.desc || '').trim().length < 80) E.push(['txt', 'Falta la descripción (al menos un par de renglones)']);
    if (!fo.length) E.push(['fot', 'Faltan las fotos']); else if (fo.length < 18 && !carSinAmb(c)) R.push(['fot', 'Más fotos: Zonaprop pide 18 para la nota más alta (hay ' + fo.length + ')']); else if (fo.length < 7) R.push(['fot', 'Más fotos: Zonaprop pide al menos 7 (hay ' + fo.length + ')']);
    if (!(c.fotos || []).some(function (f) { return f.pl; }) && c.tipo !== '1' && c.tipo !== '10') R.push(['fot', 'El plano']);
    if (!String(p.n || '').trim()) E.push(['doc', 'Falta el nombre del propietario']); if (!p.t && !p.m) E.push(['doc', 'Falta el teléfono o el mail del propietario']);
    carDocLista(c).forEach(function (x) { if (T[x[0]] || x[0] === 'otro' || x[0] === 'plano' || (x[0] === 'regl' && c.tipo !== '13')) return; (x[2] ? E : R).push(['doc', x[2] ? 'Falta: ' + (/^DNI/.test(x[1]) ? x[1] : x[1].toLowerCase()) : x[1].replace(/ \(.*$/, '')]); });
    return { E: E, R: R };
  }
  function carDe(aid) { return G.cargas.filter(function (c) { return !c.ed && (!aid || c.ase === aid); }).sort(function (a, b) { return String(a.actualizado || a.creado) < String(b.actualizado || b.creado) ? 1 : -1; }); }
  function carNueva(aid, base) {
    var id = gNewId('cargas'), M = window.ASE_MODE, now = new Date().toISOString();
    gSet('cargas', id, Object.assign({ ase: M ? M.asesorId : (aid || ''), estado: 'borrador', creado: now, creadoPor: meNameSafe(), ops: { v: { on: true, p: null, m: 'U$S' }, a: { on: false, p: null, m: '$' } }, dir: {}, sup: {}, tags: [], fotos: [], docs: [], prop: {}, obs: [] }, base || {}));
    carAbrir(id, 'dat'); return id;
  }
  function carAbrir(id, tab) {
    var o = { t: 'car', id: id, tab: tab || 'dat' };
    if (window.ASE_MODE) { gOpen = o; gFill(); gPageSync(); try { $('#gpBody').scrollTop = 0; window.scrollTo(0, 0); } catch (e) {} } else gPanelOpen(o);
  }
  function carVolver() {
    if (window.ASE_MODE) { gOpen = { t: 'ase', id: window.ASE_MODE.asesorId, tab: 'cap', draft: {} }; gFill(); gPageSync(); try { $('#gpBody').scrollTop = 0; window.scrollTo(0, 0); } catch (e) {} return; }
    if (gOpen && gOpen.backAse) { openAse(gOpen.backAse.id, gOpen.backAse.tab); return; }
    closePanels(); gF.capTab = 'carga'; if (view !== 'cap') setView('cap'); else gRenderView();
  }
  function carSet(c, f) { return gUpd('cargas', c.id, f); }

  /* ----- archivos: fotos comprimidas y papeles, guardados en partes. Las fotos se borran cuando la propiedad ya está en Tokko; los papeles quedan ----- */
  var CAR_PARTE = 900000, CAR_MAXF = 60;
  function carDataUrl(b) { return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = rej; fr.readAsDataURL(b); }); }
  async function carGuardar(c, id, data, clase) {
    var db = tfDb(), n = Math.ceil(data.length / CAR_PARTE) || 1;
    for (var i = 0; i < n; i++) {
      var parte = data.slice(i * CAR_PARTE, (i + 1) * CAR_PARTE);
      if (db) await db.collection('cararch').doc(id + '_' + i).set(Object.assign({ car: c.id, ase: c.ase || '', d: parte, i: i, n: n, t: new Date().toISOString() }, c.ases ? { ases: c.ases } : {}, clase ? { k: clase } : {}));
      else { try { localStorage.setItem('juntos-car-' + id + '_' + i, parte); } catch (e) { throw new Error('No hay espacio para guardar en este navegador.'); } }
    }
    return n;
  }
  var carCache = {};
  function carLeer(x) {
    if (!x) return Promise.resolve(null); if (x.u) return Promise.resolve(x.u); if (carCache[x.id]) return carCache[x.id];
    var db = tfDb(), n = x.n || 1, P = []; for (var i = 0; i < n; i++) (function (i) { P.push(db ? db.collection('cararch').doc(x.id + '_' + i).get().then(function (d) { var ex = d && (typeof d.exists === 'function' ? d.exists() : d.exists); return ex ? (d.data() || {}).d || '' : null; }) : Promise.resolve(localStorage.getItem('juntos-car-' + x.id + '_' + i))); })(i);
    var p = Promise.all(P).then(function (L) { return L.some(function (y) { return y == null; }) ? null : L.join(''); }, function () { return null; });
    carCache[x.id] = p; p.then(function (d) { if (!d) delete carCache[x.id]; }); return p;
  }
  function carBorrar(x) { if (!x || x.u) return; delete carCache[x.id]; var db = tfDb(), n = x.n || 1; for (var i = 0; i < n; i++) { try { if (db) db.collection('cararch').doc(x.id + '_' + i).delete().catch(function () {}); else localStorage.removeItem('juntos-car-' + x.id + '_' + i); } catch (e) {} } }
  async function carBlob(x) { var d = await carLeer(x); if (!d) return null; return (await fetch(d)).blob(); }
  async function carSubirFotos(c, files, prog) {
    var L = Array.prototype.slice.call(files || []).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name || ''); }), mal = 0, ok = 0;
    var ya = (gGet('cargas', c.id) || c).fotos || [], cola = [], tope = c.ed ? 90 : CAR_MAXF;
    if (ya.length + L.length > tope) { toast('Hasta ' + tope + ' fotos por propiedad: se suben las primeras ' + Math.max(0, tope - ya.length) + '.', { kind: 'error' }); L = L.slice(0, Math.max(0, tope - ya.length)); }
    async function vuelca() { if (!cola.length) return; var cur = gGet('cargas', c.id), L2 = cola; cola = []; if (cur) await carSet(cur, { fotos: (cur.fotos || []).concat(L2) }); }
    for (var i = 0; i < L.length; i++) {
      if (prog) prog(i, L.length);
      try {
        var d = await imgCompress(L[i], 1600, 0.82); if (d.length > 890000) d = await imgCompress(L[i], 1600, 0.7); if (d.length > 890000) d = await imgCompress(L[i], 1280, 0.68);
        var th = await imgCompress(L[i], 200, 0.5), id = 'p' + uid().slice(1), n = await carGuardar(c, id, d);
        if (!gGet('cargas', c.id)) return; cola.push({ id: id, n: n, th: th }); ok++; if (cola.length >= 4) await vuelca();
      } catch (e) { mal++; }
    }
    await vuelca();
    if (prog) prog(L.length, L.length);
    if (mal) toast(mal === 1 ? 'Una foto no se pudo leer (probá con JPG o PNG).' : mal + ' fotos no se pudieron leer (probá con JPG o PNG).', { kind: 'error' });
    return ok;
  }
  async function carVerDoc(x) { var b = await carBlob(x); if (!b) { toast('No se encontró el archivo.', { kind: 'error' }); return; } var u = URL.createObjectURL(b), w = window.open(u, '_blank'); if (!w) saveFile(x.nom || 'documento', b); }
  function carImg(f, cls) { return el('img', { class: cls || '', alt: '', src: f.th || f.u || '', draggable: 'false', loading: f.u ? 'lazy' : null, referrerpolicy: f.u ? 'no-referrer' : null }); }
  function carVerFoto(c, i) {
    var F = c.fotos || [], im = el('img', { alt: 'Foto ' + (i + 1), referrerpolicy: 'no-referrer' }), cap = el('span', { class: 'ayu-zoom-x' });
    function ver() { im.src = F[i].th; cap.textContent = (i + 1) + ' de ' + F.length + ' · Cerrar ×'; carLeer(F[i]).then(function (d) { if (d) im.src = d; }); }
    var ov = el('div', { class: 'ayu-zoom car-zoom', role: 'dialog', 'aria-label': 'Foto', onclick: function (e) { if (e.target === im && F.length > 1) { i = (i + 1) % F.length; ver(); return; } ov.remove(); document.removeEventListener('keydown', k); } }, im, cap);
    function k(e) { if (e.key === 'Escape') { ov.remove(); document.removeEventListener('keydown', k); } if (e.key === 'ArrowRight') { i = (i + 1) % F.length; ver(); } if (e.key === 'ArrowLeft') { i = (i + F.length - 1) % F.length; ver(); } }
    document.addEventListener('keydown', k); ver(); document.body.append(ov);
  }

  /* ----- zonas de Tokko (barrios y localidades) ----- */
  var ZT = null, ZT_ACC = {};   /* Tokko escribe varios sin tilde: se muestran bien (se guarda el número de zona de Tokko) */
  'Núñez|Agronomía|San Cristóbal|Villa Ortúzar|Villa Pueyrredón|Vélez Sarsfield|Botánico|Martínez|General San Martín|San Martín|José Clemente Paz|José León Suárez|Garín|Benavídez|Benavídez Chico|Exaltación de la Cruz|Belén de Escobar|Zárate|Luján|Morón|Tres de Febrero|Dique Luján|Troncos del Talar|Villa de Mayo|Rincón de Milberg|Esteban Echeverría|Presidente Perón|General Rodríguez|Pablo Nogués|Campo de Mayo|Capilla del Señor|Lomas de Zamora|Remedios de Escalada|Ciudad Jardín|El Palomar|Ramos Mejía|San Andrés'.split('|').forEach(function (n) { ZT_ACC[norm(n)] = n; });
  /* las demás, palabra por palabra: estos nombres salen en las placas y en los informes */
  var ZT_PAL = {};
  'Adrogué|Agustín|Álamos|Alférez|Álvarez|Andrés|Ángel|Angélica|Área|Asunción|Bahía|Bambú|Belén|Benavídez|Catán|Constitución|Cristóbal|Domínico|Echeverría|Energía|Estación|Exaltación|Fátima|Frigorífico|García|Garín|Gómez|González|Guazú|Güemes|Gutiérrez|Inés|Jagüel|Jardín|Jáuregui|Joaquín|José|León|López|Lucía|Luján|Mármol|María|Martín|Martínez|Máximo|Morón|Náutico|Nicolás|Nogués|Núñez|Ombú|Paraíso|Paraísos|Paraná|Perón|Petión|Podestá|Pueyrredón|Raíces|Ramón|Rincón|Río|Rocío|Rocíos|Rodríguez|Rolón|Sarandí|Sebastián|Simón|Suárez|Trébol|Triángulo|Tristán|Unión|Vélez|Vías|Zárate'.split('|').forEach(function (n) { ZT_PAL[norm(n)] = n; });
  function zonaLinda(n) {
    n = String(n || ''); var f = ZT_ACC[norm(n)]; if (f) return f;
    return n.replace(/[A-Za-zÀ-ÿ]+/g, function (p, i) { var a = ZT_PAL[norm(p)] || p; return /^[a-zà-ÿ]/.test(p) && (p.length > 3 || !i) ? a.charAt(0).toUpperCase() + a.slice(1) : a; }).replace(/ (De|Del) (La|Las|Los|El) /g, function (x) { return x.toLowerCase(); }).replace(/ (De|Del|Y) (?=\S)/g, function (x) { return x.toLowerCase(); }).replace(/ I[ivIV]+$/, function (x) { return x.toUpperCase(); });
  }
  function zonasTk() {
    if (!ZT) ZT = fetch('zonas-tokko.json').then(function (r) { if (!r.ok) throw new Error('zonas'); return r.json(); }).then(function (j) {
      var by = {}; j.z.forEach(function (z) { z[1] = zonaLinda(z[1]); by[z[0]] = z; });
      return j.z.map(function (z) { var p = by[z[2]], g = p && by[p[2]]; return { id: z[0], n: z[1], sub: [!p && z[3] !== 'CABA' ? 'Todo el partido' : p && p[1] !== z[1] ? p[1] : p ? 'Partido de ' + p[1] : '', g && g[1] !== (p && p[1]) ? g[1] : '', z[3]].filter(Boolean).join(', '), reg: z[3], k: norm(z[1]), nv: g ? 2 : p ? 1 : 0 }; });
    }).catch(function (e) { ZT = null; throw e; });
    return ZT;
  }
  function zonaBuscar(L, q) {
    q = norm(q); if (q.length < 2) return [];
    return L.filter(function (z) { return z.k.indexOf(q) >= 0 || norm(z.n + ' ' + z.sub).indexOf(q) >= 0; }).sort(function (a, b) { function s(z) { return (z.k === q ? 0 : z.k.indexOf(q) === 0 ? 1 : z.k.indexOf(q) >= 0 ? 2 : 3) * 10 + (z.nv === 1 || z.reg === 'CABA' ? 0 : 2) + (/countries|cerrado/i.test(z.sub) ? 3 : 0) + (/^Todo el/.test(z.sub) ? 1 : 0); } return s(a) - s(b) || a.n.length - b.n.length; }).slice(0, 9);
  }
  function zonaCampo(c, ro, onSet) {
    var z = c.zona || {}, inp = el('input', { type: 'text', value: z.n ? z.n + (z.sub ? ' · ' + z.sub : '') : '', placeholder: 'Escribí el barrio o la localidad', autocomplete: 'off', role: 'combobox', 'aria-expanded': 'false', disabled: ro || null }), box = el('div', { class: 'zt-list', hidden: true, role: 'listbox' }), L = null, sel = -1, R = [];
    function cerrar() { box.hidden = true; inp.setAttribute('aria-expanded', 'false'); sel = -1; }
    function elegir(x) { onSet({ id: x.id, n: x.n, sub: x.sub, reg: x.reg }); inp.value = x.n + ' · ' + x.sub; cerrar(); }
    function pintar() { box.replaceChildren.apply(box, R.length ? R.map(function (x, i) { return el('button', { type: 'button', role: 'option', class: i === sel ? 'on' : '', 'aria-selected': String(i === sel), onmousedown: function (e) { e.preventDefault(); elegir(x); } }, el('b', { text: x.n }), el('span', { class: 'sm', text: x.sub })); }) : [el('p', { class: 'sm', text: 'No la encontré. Probá con el nombre del partido o del barrio.' })]); box.hidden = false; inp.setAttribute('aria-expanded', 'true'); }
    inp.addEventListener('input', function () { zonasTk().then(function (all) { L = all; R = zonaBuscar(all, inp.value.split(' · ')[0]); if (norm(inp.value).length < 2) return cerrar(); sel = R.length ? 0 : -1; pintar(); }, function () { toast('No se pudo cargar la lista de zonas. Revisá la conexión.', { kind: 'error' }); }); });
    inp.addEventListener('keydown', function (e) { if (box.hidden) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : R.length - 1)) % (R.length || 1); pintar(); } else if (e.key === 'Enter') { e.preventDefault(); if (R[sel]) elegir(R[sel]); } else if (e.key === 'Escape') cerrar(); });
    inp.addEventListener('focus', function () { zonasTk().catch(function () {}); if (z.n) inp.select(); });
    inp.addEventListener('blur', function () { setTimeout(function () { cerrar(); var cur = gGet('cargas', c.id), y = (cur && cur.zona) || {}; inp.value = y.n ? y.n + (y.sub ? ' · ' + y.sub : '') : ''; }, 150); });
    return el('span', { class: 'zt' }, inp, box);
  }

  /* ----- formulario ----- */
  var carF = 0, carDif = false, carUp = {};
  function carFill() { carF++; carDif = false; try { gFill(); } finally { carF--; } }
  function carEscribe() { var a = document.activeElement; return !!(a && a.closest && a.closest('#gpBody .car-pane') && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !/^(checkbox|file)$/.test(a.type)); }
  document.addEventListener('focusout', function () { if (!carDif) return; setTimeout(function () { if (carDif && gOpen && gOpen.t === 'car' && !carEscribe()) carFill(); }, 120); });
  window.addEventListener('beforeunload', function (e) { if (Object.keys(carUp).length) { e.preventDefault(); e.returnValue = ''; } });
  function carUpTxt(id) { var u = carUp[id]; return u ? 'Subiendo ' + (u[0] + 1) + ' de ' + u[1] + '…' : ''; }
  var CAR_PASOS = [['dat', 'Datos'], ['car', 'Características'], ['txt', 'Descripción'], ['fot', 'Fotos'], ['doc', 'Propietario y papeles'], ['env', 'Revisar']];
  function cSel(opts, v, ro, fn) { var s = el('select', { disabled: ro || null }, opts.map(function (o) { return el('option', { value: o[0], text: o[1] }); })); s.value = v == null ? '' : String(v); s.addEventListener('change', function () { fn(s.value); }); return s; }
  function cTxt(v, ro, fn, at) { var i = el('input', Object.assign({ type: 'text', value: v == null ? '' : String(v), disabled: ro || null, autocomplete: 'off' }, at || {})); i.addEventListener('change', function () { var r = fn(i.value.trim()); i.value = typeof r === 'string' ? r : i.value.trim(); }); return i; }
  function carPubTxt(t) { return 'La exacta queda solo en Tokko. Si lo dejás vacío se publica «' + (t || 'la calle y la cuadra') + '».'; }
  function cNum(v, ro, fn, at) { var i = el('input', Object.assign({ type: 'text', inputmode: 'decimal', value: v == null || v === '' ? '' : String(v).replace('.', ','), disabled: ro || null, autocomplete: 'off' }, at || {})); i.addEventListener('change', function () { var n = numIn(i.value); i.value = n == null ? '' : String(n).replace('.', ','); fn(n); }); return i; }
  function cPrecio(v, ro, fn) { var i = cNum(v, ro, fn, { placeholder: 'Precio' }); fmtMiles(i); return i; }
  function carEsperaFoto(c) { return el('p', { class: 'hint', text: 'Todavía no hay fotos.' }); }
  function fillCar() {
    var c = gGet('cargas', gOpen.id), ed = !!c.ed, ofi = !window.ASE_MODE && canGestion(), ro = !carPuedeEditar(c), F = ed ? edFalta(c) : carFalta(c), PAS = ed ? edPasos(c) : CAR_PASOS, tab = c.estado === 'tokko' ? (gOpen.tab = 'env') : PAS.some(function (p) { return p[0] === gOpen.tab; }) ? gOpen.tab : (gOpen.tab = 'dat');
    function cab(c) { if (ed) { var g = c.estado === 'borrador' ? null : edTagDe(c); gHeadSet((c.estado === 'tokko' ? 'Cambio en ' : aprEs(c) ? '' : aprPidePub(c) ? 'Publicar ' : 'Cambiar ') + edTitulo(c), [g ? tag(g[0], g[1]) : null, el('span', { class: 'sm', text: ['Tokko N.º ' + c.ed, ofi ? (c.ase ? aseName(c.ase) : 'Sin asesor') : ''].filter(Boolean).join(' · ') })], null); return; } var e = carTagDe(c); gHeadSet([(c.dir || {}).calle, (c.dir || {}).nro].filter(Boolean).join(' ') || 'Propiedad nueva', [tag(e[0], e[1]), el('span', { class: 'sm', text: [carOpTxt(c), carTipoN(c.tipo), c.zona && c.zona.n, ofi ? (c.ase ? aseName(c.ase) : 'Sin asesor') : ''].filter(Boolean).join(' · ') })], null); }
    cab(c);
    function upd(k, o) { var cur = gGet('cargas', c.id) || c, f = {}; f[k] = Object.assign({}, cur[k] || {}, o); carSet(c, f); refresca(); }
    function pon(k) { return function (v) { var f = {}; f[k] = v; carSet(c, f); refresca(); }; }
    function refresca() {
      var cur = gGet('cargas', c.id); if (!cur) return; var n = barra(cur, ed ? edFalta(cur) : carFalta(cur)), x = pasos.scrollLeft; pasos.replaceWith(n); pasos = n; pasos.scrollLeft = x; cab(cur); if (ed) edPie(cur);
      var pu = $('#gpBody .car-pub'); if (pu) { var t = carDirPub(Object.assign({}, cur, { dir: Object.assign({}, cur.dir || {}, { pub: '' }) })); pu.placeholder = t || 'Av. Maipú al 2400'; var h = pu.parentNode.querySelector('.sm'); if (h) h.textContent = carPubTxt(t); }
    }
    function barra(c, F) {
      if (ed) { var Q = {}; edDif(c.b, c).forEach(function (x) { Q[x.s] = (Q[x.s] || 0) + 1; }); return el('nav', { class: 'form-steps car-pasos ed-pasos', 'aria-label': 'Qué cambiar' }, PAS.map(function (p) { var q = Q[p[0]], mal = F.E.some(function (x) { return x[0] === p[0]; }); return el('button', { type: 'button', class: 'fs-b' + (tab === p[0] ? ' on' : '') + (q ? ' ok' : ''), 'aria-current': tab === p[0] ? 'step' : null, onclick: function () { ir(p[0]); } }, mal ? el('i', { class: 'mal', title: 'Falta algo', text: '!' }) : q ? el('i', { title: q + (q === 1 ? ' cambio' : ' cambios'), text: String(q) }) : null, p[1]); })); }
      return el('nav', { class: 'form-steps car-pasos', 'aria-label': 'Pasos' }, CAR_PASOS.map(function (p, i) {
        var f = F.E.filter(function (x) { return x[0] === p[0]; }).length, listo = p[0] !== 'env' && !f;
        return el('button', { type: 'button', class: 'fs-b' + (tab === p[0] ? ' on' : '') + (listo ? ' ok' : ''), 'aria-current': tab === p[0] ? 'step' : null, onclick: function () { ir(p[0]); } }, el('i', {}, listo ? '✓' : String(i + 1)), p[1]);
      }));
    }
    function ir(t) { gOpen.tab = t; carFill(); try { $('#gpBody').scrollTop = 0; if (window.ASE_MODE) window.scrollTo(0, 0); } catch (x) {} }
    var pasos = barra(c, F), body = [], obs = (c.obs || []).slice(-1)[0];
    if (c.estado === 'observada' && obs) body.push(el('div', { class: 'banner-lite warn car-obs' }, el('div', {}, el('b', { text: 'La oficina pidió cambios' }), el('p', { text: obs.x }), el('span', { class: 'sm', text: [obs.por, obs.t ? dmy(obs.t) : ''].filter(Boolean).join(' · ') }))));
    if (ed && tab === 'dat') body.push(el('div', { class: 'car-sec' }, edEstado(c, ro, ofi)), carDatos(c, ro, ofi, upd, pon)); else if (ed && tab === 'fot') body.push(carFotos(c, ro), el('div', { class: 'car-sec' }, edSacadas(c, ro))); else if (ed && tab === 'doc') body.push(edDocs(c, ro, ofi, pon)); else if (ed && tab === 'env') body.push(edRevisar(c, F, ofi, ro, ir)); else if (tab === 'dat') body.push(carDatos(c, ro, ofi, upd, pon)); else if (tab === 'car') body.push(carCaract(c, ro, upd, pon)); else if (tab === 'txt') body.push(carTexto(c, ro, pon)); else if (tab === 'fot') body.push(carFotos(c, ro)); else if (tab === 'doc') body.push(carDocs(c, ro, upd, pon)); else body.push(carRevisar(c, F, ofi, ir));
    var i = CAR_PASOS.map(function (p) { return p[0]; }).indexOf(tab);
    var nav = ed ? (window.ASE_MODE ? el('div', { class: 'ed-pie' }, edBarra(c, tab)) : null) : tab === 'env' ? null : el('div', { class: 'car-nav' }, i ? el('button', { type: 'button', class: 'btn', text: 'Anterior', onclick: function () { ir(CAR_PASOS[i - 1][0]); } }) : el('span'), el('button', { type: 'button', class: 'btn' + (aprEs(c) ? '' : ' primary'), text: 'Siguiente: ' + CAR_PASOS[i + 1][1].replace(' y documentos', ''), onclick: function () { ir(CAR_PASOS[i + 1][0]); } }));
    gBody([el('div', { class: 'g-pane car-pane', 'data-id': c.id, 'data-tab': tab }, [el('div', { class: 'car-top' }, window.ASE_MODE ? el('button', { type: 'button', class: 'btn ghost sm-btn', onclick: carVolver }, icon('back', 15), 'Mis captaciones') : null, c.estado === 'tokko' || (tab === 'env' && aprEs(c)) ? null : pasos)].concat(body, [nav]))]);
    gFoot(ed && !window.ASE_MODE ? edBarra(c, tab) : aprEs(c) && tab !== 'env' ? aprVuelve() : []);
    try { var on = pasos.querySelector('.on'); if (on) pasos.scrollLeft = on.offsetLeft - (pasos.clientWidth - on.offsetWidth) / 2; } catch (x) {}
  }
  function carDatos(c, ro, ofi, upd, pon) {
    var o = c.ops || {}, d = c.dir || {}, k = el('div', { class: 'car-sec' });
    if (!ro && !d.calle) { var T = carTasLista(c); if (T.length) k.append(el('div', { class: 'tk-act' }, el('div', {}, el('b', { text: '¿Ya la tasaste?' }), el('span', { class: 'sm', text: 'Traé la dirección, los metros, los ambientes y las fotos de la tasación.' })), el('button', { type: 'button', class: 'btn', text: 'Traer de una tasación', onclick: function () { carDesdeTas(c, T); } }))); }
    function op(x, lbl, monDef) {
      var y = o[x] || {}, cb = el('input', { type: 'checkbox', disabled: ro || null }); cb.checked = !!y.on;
      var pr = cPrecio(y.p, ro, function (v) { set({ p: v }); }), mo = cSel([['U$S', 'U$S'], ['$', '$']], y.m || monDef, ro, function (v) { set({ m: v }); }); mo.setAttribute('aria-label', 'Moneda'); pr.setAttribute('aria-label', 'Precio de ' + lbl.toLowerCase());
      function set(f) { var cur = (gGet('cargas', c.id) || c).ops || {}, z = {}; z[x] = Object.assign({ m: monDef }, cur[x] || {}, f); upd('ops', z); }
      var caja = el('div', { class: 'car-op' + (y.on ? ' on' : '') }, el('label', { class: 'check' }, cb, el('b', { text: lbl })), el('span', { class: 'car-pre' }, mo, pr));
      cb.addEventListener('change', function () { set({ on: cb.checked }); carFill(); }); return caja;
    }
    k.append(sect('Operación y precio', [el('div', { class: 'car-ops' }, op('v', 'Venta', 'U$S'), op('a', 'Alquiler', '$')),
      el('div', { class: 'grid' }, c.ed && c.b && c.b.otra ? el('p', { class: 'sm full', text: 'También está en ' + c.b.otra.toLowerCase() + ': ese precio se cambia en la ficha de Tokko.' }) : null, fld('Expensas ($ por mes)', (function () { var i = cNum(c.exp, ro, pon('exp'), { placeholder: 'Si tiene' }); fmtMiles(i); return i; })()), o.v && o.v.on ? fld('Crédito hipotecario', cSel([['0', 'Sin especificar'], ['1', 'Apto crédito'], ['2', 'No apto']], c.apto || '0', ro, pon('apto'))) : null, ofi ? fld('Asesor que la captó', (function () { var s = aseSimpleSel(c.ase || '', pon('ase')); if (ro) s.disabled = true; return s; })()) : null)]));
    k.append(sect('Ubicación', [el('div', { class: 'grid' }, fld('Tipo de propiedad', cSel([['', 'Elegí…']].concat(CAR_TIPOS), c.tipo, ro, function (v) { carSet(c, { tipo: v }); carFill(); }), null, 'full'), fld('Zona', zonaCampo(c, ro, function (z) { carSet(c, { zona: z }); setTimeout(carFill, 0); }), 'Es la que usan los portales: elegila de la lista.')),
      el('div', { class: 'grid car-dir' }, fld('Calle', cTxt(d.calle, ro, function (v) { v = tituloDir(v); upd('dir', { calle: v }); return v; }, { placeholder: 'Av. Maipú' }), null, 'w2'), fld('Altura', cTxt(d.nro, ro, function (v) { upd('dir', { nro: v }); }, { inputmode: 'numeric' })), fld('Piso', cTxt(d.piso, ro, function (v) { upd('dir', { piso: v }); })), fld('Depto. / unidad', cTxt(d.depto, ro, function (v) { v = v.toUpperCase(); upd('dir', { depto: v }); return v; })), carTieneTerreno(c) ? fld('Lote', cTxt(d.lote, ro, function (v) { upd('dir', { lote: v }); })) : null, fld('Torre, barrio o aclaración', cTxt(d.compl, ro, function (v) { upd('dir', { compl: v }); }, { placeholder: 'Opcional' }), null, 'full')),
      fld('Dirección que se publica', cTxt(d.pub, ro, function (v) { upd('dir', { pub: v }); }, { class: 'car-pub', placeholder: carDirPub(Object.assign({}, c, { dir: Object.assign({}, d, { pub: '' }) })) || 'Av. Maipú al 2400' }), carPubTxt(carDirPub(Object.assign({}, c, { dir: Object.assign({}, d, { pub: '' }) }))))]));
    return k;
  }
  function tituloDir(s) { return String(s || '').replace(/\s+/g, ' ').trim().replace(/(^|\s)([a-záéíóúüñ])([^\s]*)/g, function (m, a, b, r, i) { var w = (b + r); return a + (i > 0 && /^(de|del|la|las|los|y|e)$/.test(w) ? w : b.toUpperCase() + r); }); }
  function carCaract(c, ro, upd, pon) {
    var s = c.sup || {}, k = el('div', { class: 'car-sec' }), sa = carSinAmb(c), ant = c.ant || {}, T = c.tags || [];
    if (!c.tipo) k.append(el('p', { class: 'hint', text: 'Primero elegí el tipo de propiedad en «Datos».' }));
    function m(l, key) { return fld(l + ' (m²)', cNum(s[key], ro, function (v) { var z = {}; z[key] = v; upd('sup', z); var t = k.querySelector('.car-tot'); if (t) t.placeholder = String(carTot(gGet('cargas', c.id)) || '').replace('.', ','); })); }
    k.append(sect('Superficies', [el('div', { class: 'grid' }, c.tipo === '1' || c.tipo === '9' ? null : m('Cubierta', 'cub'), c.tipo === '1' || c.tipo === '9' ? null : m('Semicubierta', 'semi'), c.tipo === '1' || c.tipo === '9' ? null : m('Descubierta', 'desc'), c.tipo === '1' || c.tipo === '9' ? null : fld('Total (m²)', cNum(s.tot, ro, function (v) { upd('sup', { tot: v }); }, { class: 'car-tot', placeholder: String(carTot(Object.assign({}, c, { sup: Object.assign({}, s, { tot: null }) })) || '').replace('.', ',') || 'Se suma sola' })), carTieneTerreno(c) ? m('Terreno', 'terr') : null, carTieneTerreno(c) ? fld('Frente (m)', cNum(s.fr, ro, function (v) { upd('sup', { fr: v }); })) : null, carTieneTerreno(c) ? fld('Fondo (m)', cNum(s.fo, ro, function (v) { upd('sup', { fo: v }); })) : null, c.tipo === '1' ? fld('Zonificación', cTxt(c.zonif, ro, pon('zonif'), { placeholder: 'USAB2, R2b1…' })) : null)], ro || c.ed || !pplIA() ? null : { right: el('button', { type: 'button', class: 'linkish', text: 'Leerlas del título o del plano', onclick: function () { pplMetros(c); } }) }));
    if (!(c.tipo === '1' || c.tipo === '9')) {
      function n(l, key) { return fld(l, cNum(c[key], ro, pon(key), c.ed && (key === 'pis' || key === 'asc') ? { inputmode: 'numeric', placeholder: 'No se ve', title: 'Tokko no le pasa este dato a la plataforma. Si lo dejás vacío, queda como está allá.' } : { inputmode: 'numeric' })); }
      k.append(sect('Distribución', [el('div', { class: 'grid car-num' }, sa || c.tipo === '31' ? null : n('Ambientes', 'amb'), sa || c.tipo === '31' ? null : n('Dormitorios', 'dor'), n('Baños', 'ban'), sa ? null : n('Toilettes', 'toi'), n('Cocheras', 'coc'), n('Plantas', 'pla'), carEnEdificio(c) || c.tipo === '13' ? n('Pisos del edificio', 'pis') : null, carEnEdificio(c) ? n('Deptos. por piso', 'dpp') : null, carEnEdificio(c) ? n('Ascensores', 'asc') : null)]));
      k.append(sect('Estado', [el('div', { class: 'grid' },
        fld('Antigüedad', el('span', { class: 'car-ant' }, cSel([['', 'Sin especificar'], ['0', 'A estrenar'], ['-1', 'En construcción'], ['1', 'Años']], ant.t, ro, function (v) { upd('ant', { t: v }); carFill(); }), ant.t === '1' ? cNum(ant.n, ro, function (v) { upd('ant', { n: v }); }, { placeholder: 'Años', 'aria-label': 'Años de antigüedad', inputmode: 'numeric' }) : null)),
        fld('Condición', cSel(CAR_COND, c.cond, ro, pon('cond'))), fld('Ocupación', cSel(CAR_SITU, c.situ, ro, pon('situ'))), fld('Orientación', cSel(CAR_ORI, c.ori, ro, pon('ori'))), carEnEdificio(c) ? fld('Disposición', cSel(CAR_DISP, c.disp, ro, pon('disp'))) : null)]));
    }
    k.append(sect('Servicios, ambientes y comodidades', [el('p', { class: 'sm', text: 'Tocá los que tenga. Son los filtros con los que buscan en los portales.' })].concat(CAR_TAGS.concat(c.ed && Object.keys(c.tagN || {}).length ? [['Otras', 99, Object.keys(c.tagN).map(function (t) { return [+t, c.tagN[t]]; })]] : []).map(function (g) {
      var abierto = (gOpen.mas || {})[g[0]], L = g[2].filter(function (x, i) { return abierto || i < g[1] || T.indexOf(x[0]) >= 0; });
      return el('div', { class: 'car-tags' }, el('b', { class: 'sm', text: g[0] }), el('div', { class: 'onb-chips' }, L.map(function (x) { var b = el('button', { type: 'button', class: 'chip' + (T.indexOf(x[0]) >= 0 ? ' on' : ''), 'aria-pressed': String(T.indexOf(x[0]) >= 0), disabled: ro || null, text: x[1], onclick: function () { var cur = ((gGet('cargas', c.id) || c).tags || []).slice(), i = cur.indexOf(x[0]); if (i >= 0) cur.splice(i, 1); else cur.push(x[0]); b.classList.toggle('on', i < 0); b.setAttribute('aria-pressed', String(i < 0)); pon('tags')(cur); } }); return b; }),
        !abierto && L.length < g[2].length ? el('button', { type: 'button', class: 'chip car-mas', text: 'Ver más', onclick: function () { gOpen.mas = Object.assign({}, gOpen.mas || {}); gOpen.mas[g[0]] = true; carFill(); } }) : null));
    }))));
    return k;
  }
  function carDatosIA(c) {
    var s = c.sup || {}, TN = {}; CAR_TAGS.forEach(function (g) { g[2].forEach(function (x) { TN[x[0]] = x[1]; }); });
    return ['Tipo: ' + carTipoN(c.tipo), 'Operación: ' + ((c.ops || {}).v && c.ops.v.on ? 'venta' : 'alquiler'), 'Zona: ' + ((c.zona || {}).n || '') + ' (' + ((c.zona || {}).sub || '') + ')', 'Calle: ' + ((c.dir || {}).calle || ''), +c.amb ? 'Ambientes: ' + c.amb : '', +c.dor ? 'Dormitorios: ' + c.dor : '', +c.ban ? 'Baños: ' + c.ban : '', +c.toi ? 'Toilettes: ' + c.toi : '', +c.coc ? 'Cocheras: ' + c.coc : '', +s.cub ? 'Superficie cubierta: ' + s.cub + ' m²' : '', +s.semi ? 'Semicubierta: ' + s.semi + ' m²' : '', +s.desc ? 'Descubierta: ' + s.desc + ' m²' : '', +s.terr ? 'Terreno: ' + s.terr + ' m²' : '', c.ant && c.ant.t ? 'Antigüedad: ' + (c.ant.t === '0' ? 'a estrenar' : c.ant.t === '-1' ? 'en construcción' : (c.ant.n || '') + ' años') : '', c.cond ? 'Estado: ' + (CAR_COND.filter(function (x) { return x[0] === c.cond; })[0] || ['', ''])[1] : '', c.ori ? 'Orientación: ' + (CAR_ORI.filter(function (x) { return x[0] === c.ori; })[0] || ['', ''])[1] : '', c.disp ? 'Disposición: ' + (CAR_DISP.filter(function (x) { return x[0] === c.disp; })[0] || ['', ''])[1] : '', (c.dir || {}).piso ? 'Piso: ' + c.dir.piso : '', +c.exp ? 'Expensas: $ ' + fmtN(c.exp) : '', c.apto === '1' ? 'Apto crédito hipotecario' : '', (c.tags || []).length ? 'Tiene: ' + c.tags.map(function (t) { return TN[t]; }).filter(Boolean).join(', ') : ''].filter(Boolean).join('\n');
  }
  function carTexto(c, ro, pon) {
    var auto = carTituloAuto(c), ti = cTxt(c.titulo, ro, pon('titulo'), { maxlength: 100, placeholder: auto || 'Departamento 3 ambientes en venta en Olivos' }), ta = el('textarea', { rows: 14, disabled: ro || null, placeholder: 'Contá lo mejor primero: qué la hace distinta, la luz, la ubicación. Después la distribución ambiente por ambiente, los servicios y la zona.' }), cn = el('span', { class: 'sm' }), nota = el('textarea', { rows: 2, placeholder: 'Ej.: reciclado en 2022, balcón corrido al frente, a dos cuadras del tren, se entrega en marzo', 'aria-label': 'Datos para la IA' });
    ta.value = c.desc || ''; function cuenta() { cn.textContent = ta.value.length + ' caracteres'; } cuenta(); ta.addEventListener('input', cuenta); ta.addEventListener('change', function () { pon('desc')(ta.value.trim()); });
    var ia = !ro && aiOK() ? el('div', { class: 'tk-act car-ia' }, el('div', {}, el('b', { text: 'Redactar con IA' }), el('span', { class: 'sm', text: 'Arma el título y la descripción con lo que ya cargaste. Sumá acá lo que no figura en las características:' }), nota), el('button', { type: 'button', class: 'btn', text: 'Redactar', onclick: async function () {
      if (!c.tipo) { toast('Primero cargá los datos y las características.', { kind: 'error' }); return; }
      if (ta.value.trim() && !(await confirmBox('¿Reemplazar la descripción?', 'Se cambia lo que está escrito por un texto nuevo.', 'Reemplazar', false))) return;
      var fin = tasBusy('Escribiendo la descripción…');
      try {
        var cur = gGet('cargas', c.id) || c, r = await aiRun('Escribí el título y la descripción de un aviso inmobiliario para portales de Argentina (Zonaprop, Argenprop, Mercado Libre). Español rioplatense, claro y concreto, sin mayúsculas sostenidas, sin emojis, sin frases hechas ("oportunidad única", "no te lo pierdas") y sin inventar nada que no esté en los datos. Título de hasta 80 caracteres. Descripción de 120 a 220 palabras en 3 a 5 párrafos cortos: primero lo más atractivo, después la distribución, después servicios y edificio, después la zona. No pongas la altura exacta de la calle, ni el precio, ni teléfonos, ni datos del propietario.\n\nDATOS\n' + carDatosIA(cur) + (nota.value.trim() ? '\nMás datos: ' + nota.value.trim() : '') + '\n\nRespondé solo un JSON: {"titulo":"…","descripcion":"…"}', null);
        var a = r.indexOf('{'), b = r.lastIndexOf('}'), o = JSON.parse(r.slice(a, b + 1)); if (!o.descripcion) throw new Error('vacío');
        await carSet(cur, { titulo: String(o.titulo || cur.titulo || '').slice(0, 100), desc: String(o.descripcion).trim() }); fin(); carFill(); toast('Listo. Revisala y corregí lo que haga falta.');
      } catch (e) { fin(); toast('No se pudo redactar. Probá de nuevo en un momento.', { kind: 'error' }); }
    } })) : null;
    return el('div', { class: 'car-sec' }, ia, sect('Título', [fld('Título del aviso', ti), !ro && auto && !c.titulo ? el('button', { type: 'button', class: 'btn sm-btn', text: 'Usar «' + auto + '»', onclick: function () { ti.value = auto; pon('titulo')(auto); carFill(); } }) : null]), sect('Descripción', [ta, el('p', { class: 'sm' }, cn, ' · El texto legal de la oficina lo agrega Tokko solo.')]),
      sect('Video y recorrido', [el('div', { class: 'grid' }, fld('Video de YouTube', cTxt(c.video, ro, pon('video'), { type: 'url', placeholder: 'https://youtu.be/…' }), null, 'full'), fld('Tour 360 (Kuula, Matterport…)', cTxt(c.tour, ro, pon('tour'), { type: 'url', placeholder: 'https://…' }), null, 'full'))]));
  }
  function carFotos(c, ro) {
    var F = c.fotos || [], inp = el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true }), msg = el('span', { class: 'sm car-upm', 'aria-live': 'polite', text: carUpTxt(c.id) }), arr = null;
    function guarda(L) { return carSet(c, { fotos: L }).then(function () { carFill(); }); }
    async function sube(files) { if (!files || !files.length || carUp[c.id]) return; zona.classList.add('subiendo'); await carSubirFotos(c, files, function (i, n) { if (i < n) carUp[c.id] = [i, n]; else delete carUp[c.id]; var m = $('#gpBody .car-pane[data-id="' + c.id + '"] .car-upm'); if (m) m.textContent = carUpTxt(c.id); }); delete carUp[c.id]; if (gOpen && gOpen.t === 'car' && gOpen.id === c.id && gOpen.tab === 'fot') carFill(); }
    inp.addEventListener('change', function () { sube(inp.files); });
    var zona = el('div', { class: 'car-drop' + (carUp[c.id] ? ' subiendo' : '') }, icon('camera', 26), el('div', {}, el('b', { text: 'Agregá las fotos' }), el('span', { class: 'sm', text: 'Todas juntas, desde el celular o la compu. También podés arrastrarlas acá.' }), msg), el('button', { type: 'button', class: 'btn primary', text: 'Elegir fotos', onclick: function () { inp.click(); } }), inp);
    ['dragover', 'dragenter'].forEach(function (k) { zona.addEventListener(k, function (e) { if (arr == null) { e.preventDefault(); zona.classList.add('sobre'); } }); }); ['dragleave', 'drop'].forEach(function (k) { zona.addEventListener(k, function () { zona.classList.remove('sobre'); }); });
    zona.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) { e.preventDefault(); sube(e.dataTransfer.files); } });
    function mover(i, j) { if (j < 0 || j >= F.length || i === j) return; var L = F.slice(), x = L.splice(i, 1)[0]; L.splice(j, 0, x); guarda(L); }
    var g = el('div', { class: 'car-fotos' }, F.map(function (f, i) {
      var t = el('div', { class: 'car-foto' + (f.pl ? ' pl' : ''), draggable: ro ? null : 'true' }, el('button', { type: 'button', class: 'car-fv', 'aria-label': 'Ver foto ' + (i + 1), onclick: function () { carVerFoto(c, i); } }, carImg(f)), i === 0 && !f.pl ? el('span', { class: 'car-port', text: 'Portada' }) : f.pl ? el('span', { class: 'car-port pl', text: 'Plano' }) : null,
        ro ? null : el('div', { class: 'car-fa' }, el('button', { type: 'button', title: 'Mover antes', 'aria-label': 'Mover antes', disabled: !i || null, text: '‹', onclick: function () { mover(i, i - 1); } }), el('button', { type: 'button', title: 'Poner de portada', 'aria-label': 'Poner de portada', disabled: !i || null, text: '★', onclick: function () { mover(i, 0); } }), el('button', { type: 'button', title: f.pl ? 'Es una foto' : 'Es el plano', 'aria-label': 'Marcar como plano', class: f.pl ? 'on' : '', text: 'Plano', onclick: function () { var L = F.slice(); L[i] = Object.assign({}, f, { pl: f.pl ? 0 : 1 }); guarda(L); } }), el('button', { type: 'button', title: 'Borrar', 'aria-label': 'Borrar la foto', text: '×', onclick: function () { var L = F.slice(); L.splice(i, 1); guarda(L); setTimeout(function () { undoToast('Foto borrada.', function () { var cur = gGet('cargas', c.id), M = (cur.fotos || []).slice(); M.splice(i, 0, f); guarda(M); }); }, 0); } }), el('button', { type: 'button', title: 'Mover después', 'aria-label': 'Mover después', disabled: i === F.length - 1 || null, text: '›', onclick: function () { mover(i, i + 1); } })));
      if (!ro) { t.addEventListener('dragstart', function (e) { arr = i; t.classList.add('arr'); try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); } catch (x) {} }); t.addEventListener('dragend', function () { arr = null; t.classList.remove('arr'); }); t.addEventListener('dragover', function (e) { if (arr != null) { e.preventDefault(); t.classList.add('dest'); } }); t.addEventListener('dragleave', function () { t.classList.remove('dest'); }); t.addEventListener('drop', function (e) { if (arr != null) { e.preventDefault(); var a = arr; arr = null; mover(a, i); } }); }
      return t;
    }));
    return el('div', { class: 'car-sec' }, ro ? null : zona, F.length ? el('p', { class: 'sm', text: F.length + (F.length === 1 ? ' foto' : ' fotos') + (ro ? '' : '. La primera es la portada. Para ordenarlas, arrastralas o usá las flechas; con ★ la foto pasa a la portada.') }) : carEsperaFoto(c), g);
  }
  function carDocs(c, ro, upd, pon) {
    var p = c.prop || {}, k = el('div', { class: 'car-sec' });
    /* primero los papeles: con ellos se completa casi todo lo demás */
    k.append(sect('Papeles', [pplCaja(pplCarga(c), { ro: ro }), ro || (window.ASE_MODE && !docAseOn()) ? null : el('div', { class: 'row-wrap ppl-aut' }, el('button', { type: 'button', class: 'btn sm-btn', onclick: function () { docDeCarga(gGet('cargas', c.id) || c); } }, icon('papel', 15), 'Hacer la autorización'), el('span', { class: 'sm', text: 'Sale completa con lo que cargaste acá, para firmar por Contractia o en papel.' }))]));
    k.append(sect('Propietario', [el('p', { class: 'sm', text: 'Queda como contacto en Tokko. No se publica.' }), el('div', { class: 'grid' }, fld('Nombre y apellido', cTxt(p.n, ro, function (v) { upd('prop', { n: v }); }), null, 'full'), fld('Celular', cTxt(p.t, ro, function (v) { upd('prop', { t: v }); }, { type: 'tel', placeholder: '11 5555 5555' })), fld('Mail', cTxt(p.m, ro, function (v) { v = v.toLowerCase(); upd('prop', { m: v }); return v; }, { type: 'email' }), null, 'full'))]));
    k.append(sect('Condiciones', [el('div', { class: 'grid' }, fld('Honorarios pactados', cTxt(c.comis, ro, pon('comis'), { placeholder: 'Ej.: 3% + IVA' })), fld('Vence la autorización', (function () { var i = el('input', { type: 'date', value: c.vto || '', disabled: ro || null }); i.addEventListener('change', function () { pon('vto')(i.value); }); return i; })()), fld('Exclusividad', cSel([['', 'Sin especificar'], ['si', 'Sí, exclusiva'], ['no', 'No']], c.excl, ro, pon('excl'))), fld('Llaves', cTxt(c.llave, ro, pon('llave'), { placeholder: 'En la oficina, las tiene el dueño…' }), null, 'full')), fld('Notas internas (no se publican)', (function () { var t = el('textarea', { rows: 2, disabled: ro || null }); t.value = c.nota || ''; t.addEventListener('change', function () { pon('nota')(t.value.trim()); }); return t; })())]));
    return k;
  }
  function carRevisar(c, F, ofi, ir) {
    var k = el('div', { class: 'car-sec' }), f0 = (c.fotos || [])[0], s = c.sup || {};
    k.append(el('div', { class: 'car-ficha' }, f0 ? el('div', { class: 'car-ff' }, carImg(f0)) : el('div', { class: 'car-ff ph' }, icon('home', 30)), el('div', {}, el('span', { class: 'sm', text: carOpTxt(c) || 'Sin precio' }), el('h3', { text: c.titulo || carTituloAuto(c) || 'Sin título' }), el('p', { class: 'sm', text: [carDirPub(c), c.zona && c.zona.n].filter(Boolean).join(', ') }), el('p', { text: [carTot(c) ? carM2(carTot(c)) + ' m² totales' : '', +s.cub ? carM2(s.cub) + ' m² cubiertos' : '', +s.terr ? carM2(s.terr) + ' m² de terreno' : '', c.tipo === '31' ? '1 amb.' : +c.amb ? c.amb + ' amb.' : '', +c.dor ? c.dor + ' dorm.' : '', +c.ban ? c.ban + (+c.ban === 1 ? ' baño' : ' baños') : '', +c.coc ? c.coc + (+c.coc === 1 ? ' cochera' : ' cocheras') : ''].filter(Boolean).join(' · ') }), el('span', { class: 'sm', text: (c.fotos || []).length + ' fotos'+ (c.estado === 'tokko' ? '' : ' · ' + pplVivos(c).length + (pplVivos(c).length === 1 ? ' papel' : ' papeles')) }))));
    if (F.E.length && c.estado !== 'tokko') k.append(sect('Falta completar', [lista(F.E, 'e')]));
    var TN = {}; CAR_TAGS.forEach(function (g) { g[2].forEach(function (x) { TN[x[0]] = x[1]; }); }); function nm(T, v) { return (T.filter(function (x) { return x[0] === String(v || ''); })[0] || ['', ''])[1]; }
    var o = c.ops || {}, p = c.prop || {}, D = [['Dirección exacta', dirCorta(carDir(c))], ['Se publica como', carDirPub(c)], ['Zona', c.zona ? [c.zona.n, c.zona.sub].filter(Boolean).join(', ') : ''], ['Expensas', +c.exp ? '$ ' + fmtN(c.exp) : ''], ['Crédito hipotecario', c.apto === '1' ? 'Apto' : c.apto === '2' ? 'No apto' : ''], ['Antigüedad', c.ant && c.ant.t ? (c.ant.t === '0' ? 'A estrenar' : c.ant.t === '-1' ? 'En construcción' : (c.ant.n || '?') + ' años') : ''], ['Condición', c.cond ? nm(CAR_COND, c.cond) : ''], ['Ocupación', c.situ ? nm(CAR_SITU, c.situ) : ''], ['Orientación', c.ori ? nm(CAR_ORI, c.ori) : ''], ['Disposición', c.disp ? nm(CAR_DISP, c.disp) : ''], ['Características', (c.tags || []).map(function (t) { return TN[t]; }).filter(Boolean).join(', ')],
      ['Propietario', [p.n, p.t, p.m].filter(Boolean).join(' · ')], ['Honorarios', c.comis], ['Exclusividad', c.excl === 'si' ? 'Sí' : c.excl === 'no' ? 'No' : ''], ['Vence la autorización', c.vto ? dmy(c.vto) : ''], ['Llaves', c.llave], ['Notas internas', c.nota]].filter(function (x) { return x[1]; });
    if (c.estado === 'tokko' && +c.tid) k.append(sect('Papeles', [pplAsync(pplProp(c.tid, { dir: dirCorta(carDir(c)), ase: c.ase || '', alq: !((c.ops || {}).v || {}).on }), {})]));
    else { var hp = pplCarga(c), dp = pplVivos(c), oj = pplOjo(hp); k.append(sect('Papeles', [dp.length ? el('div', { class: 'car-rd' }, dp.map(function (x) { return el('button', { type: 'button', class: 'btn sm-btn', onclick: function () { carVerDoc(x); } }, icon('file', 15), pplNom(x.t)); })) : el('p', { class: 'sm', text: 'Todavía no hay ninguno.' }), oj.length ? el('div', { class: 'banner-lite warn ppl-ojo' }, el('div', {}, el('b', { text: 'Para mirar' }), el('ul', {}, oj.map(function (t) { return el('li', { text: t }); })))) : null])); }
    if ((c.fotos || []).length && !c.limpio) k.append(sect('Fotos', [el('div', { class: 'car-tira' }, c.fotos.map(function (f, i) { return el('button', { type: 'button', 'aria-label': 'Ver foto ' + (i + 1), onclick: function () { carVerFoto(c, i); } }, carImg(f)); }))]));
    if (D.length) k.append(sect('Datos', [el('dl', { class: 'car-dl' }, D.map(function (x) { return el('div', {}, el('dt', { text: x[0] }), el('dd', { text: x[1] })); }))]));
    if (c.desc) k.append(sect('Descripción', [el('p', { class: 'car-dtx', text: c.desc })]));
    function lista(L, cls) { return el('ul', { class: 'car-falta ' + cls }, L.map(function (x) { return el('li', {}, el('button', { type: 'button', class: 'linkbtn', text: x[1], onclick: function () { ir(x[0]); } })); })); }
    if (F.R.length && (c.estado || 'borrador') !== 'tokko') k.append(sect('Suma puntos en los portales y evita demoras', [lista(F.R, 'r')]));
    var est = c.estado || 'borrador', acts = el('div', { class: 'row-wrap car-acts' }), pie = [];
    if (window.ASE_MODE) {
      if (aseLive() && (est === 'borrador' || est === 'observada')) acts.append(el('button', { type: 'button', class: 'btn primary', disabled: F.E.length ? true : null, onclick: function () { carSet(c, { estado: 'revision', envT: new Date().toISOString() }).then(function () { toast('Enviada. Cuando la oficina la apruebe, se publica.'); carVolver(); }); } }, icon('send', 16), est === 'observada' ? 'Volver a enviar a la oficina' : 'Enviar a la oficina'));
      if (est === 'revision') acts.append(el('p', { class: 'hint', text: 'Ya está en la oficina para revisar. Todavía podés corregir algo si hace falta.' }));
      if (est === 'aprobada') acts.append(el('p', { class: 'hint', text: 'Aprobada, en camino a Tokko. Te avisamos acá cuando esté publicada.' }));
      if (F.E.length && est !== 'revision') acts.append(el('p', { class: 'sm', text: 'Se puede enviar cuando no falte nada de la primera lista.' }));
      if (aseLive() && (est === 'borrador' || est === 'observada')) acts.append(el('button', { type: 'button', class: 'btn ghost', text: 'Borrar', onclick: function () { carEliminar(c); } }));
    } else if (ofi) {
      if (est !== 'aprobada' && est !== 'tokko') pie.push(el('button', { type: 'button', class: 'btn primary', text: 'Aprobar y publicar', title: 'Se crea en Tokko y queda disponible', onclick: function () { carAprueba(c, F, 1); } }), el('button', { type: 'button', class: 'btn', text: 'Aprobar sin publicar', title: 'Se crea en Tokko y queda en tasación', onclick: function () { carAprueba(c, F, 0); } }));
      if (est === 'revision' || est === 'aprobada') pie.push(el('button', { type: 'button', class: 'btn', text: 'Pedir una corrección', onclick: function () { carDevolver(c); } }));
      if (est === 'aprobada' && !robVa(c)) pie.unshift(el('button', { type: 'button', class: 'btn primary', onclick: function () { tkPasaYa('carga', c.id, true); } }, icon('ext', 15), 'Pasar a Tokko'));
      if (est === 'aprobada' && (!robVa(c) || c.rbNo)) pie.push(el('button', { type: 'button', class: 'btn ghost', text: 'La cargué a mano', title: 'Si ya la cargaste vos en Tokko, sin el botón', onclick: function () { carAMano(c); } }));
      pie.push(el('button', { type: 'button', class: 'btn ghost danger', text: est === 'tokko' ? 'Quitar de la lista' : 'Borrar', onclick: function () { carEliminar(c); } }));
    }
    if (est === 'tokko' && ofi && !c.tkOk && !c.vio && gConf.tokkoKey) { c.vio = 1; tkVerifica(c, c.tid).then(function (v) { if (v) carSet(c, { tkOk: true, tkMal: v.mal }).then(function () { if (gOpen && gOpen.id === c.id) carFill(); }); }, function () {}); }
    if (est === 'tokko') { var es = TKD.est[c.tid] || c.tkEst, ida = carNoEsta(c); k.prepend(el('div', { class: 'tk-act' }, el('div', {}, el('b', { text: ida ? 'Ya no está en Tokko' : 'Ya está en Tokko' + (es ? ': ' + ['', 'en tasación', 'disponible', 'reservada', 'no disponible'][es] : '') }), el('span', { class: 'sm', text: ['N.º ' + c.tid, c.tkPor ? 'la pasó ' + c.tkPor : '', c.tkT ? dmy(c.tkT) : ''].filter(Boolean).join(' · ') }), ida ? el('span', { class: 'sm warn', text: 'La ficha se borró allá.' + (ofi && !c.limpio ? ' Podés volver a pasarla.' : '') }) : null, !ida && (c.tkMal || []).length ? el('span', { class: 'sm warn', text: 'Quedó para completar a mano: ' + c.tkMal.join(', ') }) : null, !ida && !c.tkOk ? el('span', { class: 'sm warn', text: 'No llegó a terminar: puede faltar algo. Completala en Tokko, o borrala allá y volvé a pasarla.' }) : null), el('span', { class: 'row-wrap' }, ida ? null : el('a', { class: 'btn', href: 'https://www.tokkobroker.com/property/' + c.tid + '/', target: '_blank', rel: 'noopener', text: 'Abrir en Tokko ↗' }), ofi && (ida || !c.tkOk || /cortó a la mitad/.test((c.tkMal || []).join(' '))) && !c.limpio ? el('button', { type: 'button', class: 'btn', text: 'Volver a pasarla', onclick: async function () { if (!ida && !(await confirmBox('¿Volver a pasarla?', 'Se va a crear otra ficha en Tokko. Antes borrá allá la que quedó incompleta (N.º ' + c.tid + '), así no queda repetida.', 'Ya la borré, seguir', false))) return; carSet(c, { estado: 'aprobada', tid: null, tkOk: null, tkMal: [], tkEst: 0, pasa: null }).then(function () { carFill(); }); } }) : null))); }
    if (acts.childNodes.length) k.append(acts); if (pie.length) setTimeout(function () { if (gOpen && gOpen.t === 'car' && gOpen.id === c.id && gOpen.tab === 'env') gFoot(pie); }, 0);
    var obA = (c.obs || []).slice(0, c.estado === 'observada' ? -1 : undefined); if (obA.length) k.append(sect(c.estado === 'observada' ? 'Observaciones anteriores' : 'Observaciones', [el('div', { class: 'g-links' }, obA.reverse().map(function (o) { return el('div', { class: 'car-ob' }, el('p', { text: o.x }), el('span', { class: 'sm', text: [o.por, dmy(o.t)].filter(Boolean).join(' · ') })); }))]));
    return k;
  }
  /* aprobar es el único control de la oficina: de ahí en más va sola */
  async function carAprueba(c, F, pub) {
    if (F.E.length && !(await confirmBox('¿Aprobarla con datos pendientes?', 'Falta: ' + F.E.map(function (x) { return x[1].replace(/^Falta(n)?:? (elegir )?/, ''); }).join(', ') + '.', 'Aprobar igual', false))) return;
    await carSet(c, { estado: 'aprobada', aprT: new Date().toISOString(), aprPor: meName(), pubTk: pub }); carFill(); tkPasaYa('carga', c.id);
  }
  async function carAMano(c) {
    var i = el('input', { type: 'text', inputmode: 'numeric', placeholder: '15034284' });
    var v = await showModal('¿Ya está cargada en Tokko?', el('div', { class: 'field' }, el('p', { class: 'sm', text: 'Poné el número de la propiedad en Tokko (está en la dirección de la ficha, después de «property/»).' }), i), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { var n = +i.value.replace(/\D/g, ''); if (!n) { i.focus(); return; } closeModal(n); } })]);
    if (v) carSet(c, { estado: 'tokko', tid: v, tkT: new Date().toISOString(), tkPor: meName(), tkOk: true, tkMal: [] }).then(function () { carFill(); });
  }
  async function carDevolver(c) {
    var ta = el('textarea', { rows: 4, placeholder: 'Ej.: falta la firma de uno de los titulares en la autorización' });
    var v = await showModal('Pedir una corrección', el('div', { class: 'field' }, el('p', { class: 'sm', text: (c.ase ? aseName(c.ase) : 'El asesor') + ' lo recibe por mail y en su portal. Cuando lo corrige, vuelve acá para aprobar.' }), ta), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Pedirla', onclick: function () { if (!ta.value.trim()) { ta.focus(); return; } closeModal(ta.value.trim()); } })]);
    if (!v) return; var cur = gGet('cargas', c.id);
    carSet(c, { estado: 'observada', obs: (cur.obs || []).concat([{ x: v, por: meName(), t: new Date().toISOString() }]) }).then(function () { colaPon({ k: 'obs', id: c.id }); carFill(); toast('Listo. Le avisamos a ' + (c.ase ? aseName(c.ase) : 'quien la cargó') + '.'); });
  }
  async function carEliminar(c) {
    if (!(await confirmBox(c.estado === 'tokko' ? '¿Quitarla de la lista?' : '¿Borrar esta carga?', c.ed ? 'Se borra el registro de este cambio. En Tokko no se toca nada.' : c.estado === 'tokko' ? 'Deja de verse en esta lista. En Tokko no se toca nada, y los papeles quedan guardados con la propiedad.' : 'Se borran los datos, las fotos y los papeles que se subieron acá. En Tokko no se toca nada.', c.estado === 'tokko' ? 'Quitar' : 'Borrar', true))) return;
    if (c.ed) edBorraArch(c); else { if (c.estado === 'tokko' && (c.docs || []).length && !c.leg) { try { await legMuda(c); } catch (e) { toast('No se pudo guardar los papeles con la propiedad. Probá de nuevo.', { kind: 'error' }); return; } } (c.fotos || []).concat(c.estado === 'tokko' ? [] : c.docs || []).forEach(carBorrar); } carVolver(); gDel('cargas', c.id); toast(c.ed ? 'Listo.' : 'Carga borrada.'); setTimeout(function () { if (view === 'cap') gRenderView(); else if (window.ASE_MODE) carFill(); }, 50);
  }
  /* ----- traer los datos de una tasación ----- */
  function carTasLista(c) { return (G.tasaciones || []).filter(function (t) { return (t.s || {}).dir && (!c.ase || !t.ase || t.ase === c.ase); }).sort(function (a, b) { return String(b.actualizado || b.creado) < String(a.actualizado || a.creado) ? -1 : 1; }).slice(0, 12); }
  async function carDesdeTas(c, T) {
    var t = await showModal('Traer de una tasación', el('div', { class: 'g-links' }, T.map(function (t) { var s = t.s || {}; return el('button', { type: 'button', class: 'g-link', onclick: function () { closeModal(t); } }, el('b', { text: s.dir }), el('span', { class: 'sm', text: [s.loc, s.tipo, s.m2c ? s.m2c + ' m²' : '', dmy(String(t.creado || '').slice(0, 10))].filter(Boolean).join(' · ') })); })), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } })]);
    if (t) await carDeTas(c, t);
  }
  async function carDeTas(c, t) {
    var s = t.s || {}, f = { tasId: t.id }, m = /^(.*?[a-záéíóúüñ.]\s+)(\d{1,5})\b(.*)$/i.exec(String(s.dir || '')), d = {};
    if (m) { d.calle = tituloDir(m[1]); d.nro = m[2]; var u = /piso\s*(\w+)/i.exec(m[3]) || /\b(\d{1,2}|pb)\s*[°º]/i.exec(m[3]), v = /(?:depto|dpto|departamento|unidad|uf)\.?\s*(\w+)/i.exec(m[3]) || /[°º]\s*["']?(\w{1,3})/.exec(m[3]); if (u) d.piso = u[1].toUpperCase(); if (v) d.depto = v[1].toUpperCase(); } else d.calle = tituloDir(s.dir);
    f.dir = Object.assign({}, c.dir || {}, d);
    var ti = CAR_TIPOS.filter(function (x) { return norm(x[1]) === norm(s.tipo) || (/lote|terreno/i.test(s.tipo || '') && x[0] === '1') || (/local/i.test(s.tipo || '') && x[0] === '7'); })[0]; if (ti) f.tipo = ti[0];
    f.sup = Object.assign({}, c.sup || {}, {}); if (+s.m2c) f.sup.cub = +s.m2c; if (+s.m2t && f.tipo === '1') f.sup.terr = +s.m2t; else if (+s.m2t && +s.m2t > (+s.m2c || 0) && carTieneTerreno({ tipo: f.tipo })) f.sup.terr = +s.m2t; else if (+s.m2t) f.sup.tot = +s.m2t;
    if (+s.amb) f.amb = +s.amb; if (+s.dorm) f.dor = +s.dorm; if (+s.banos) f.ban = +s.banos; if (+s.coch) f.coc = +s.coch; if (s.antig != null && s.antig !== '') f.ant = +s.antig ? { t: '1', n: +s.antig } : { t: '0' };
    if (t.cliente) f.prop = Object.assign({ n: t.cliente }, c.prop || {});
    try { var Z = await zonasTk(), z = Z.filter(function (x) { return x.k === norm(s.loc); }).sort(function (a, b) { return a.nv - b.nv; }), z1 = z.filter(function (x) { return x.reg === 'CABA' || x.nv === 1; })[0] || z[0]; if (z1) f.zona = { id: z1.id, n: z1.n, sub: z1.sub, reg: z1.reg }; } catch (e) {}
    await carSet(c, f); carFill(); toast('Datos traídos de la tasación. Revisalos.');
    var refs = (s.fotos || []).filter(function (r) { return /^tf:/.test(r); }); if (!refs.length) return;
    var fin = tasBusy('Trayendo ' + refs.length + (refs.length === 1 ? ' foto…' : ' fotos…')); try { var FF = []; for (var i = 0; i < refs.length; i++) { var x = await fotoGet(refs[i]); if (x) FF.push(await (await fetch(x)).blob()); } await carSubirFotos(c, FF); } catch (e) {} fin(); carFill();
  }

  /* ----- listas ----- */
  function carCard(c, ofi) {
    var F = carFalta(c), e = carTagDe(c), f0 = (c.fotos || [])[0], es = c.estado === 'tokko' ? TKD.est[c.tid] || (carNoEsta(c) ? 0 : +c.tkEst) : 0, n = F.E.length;
    if (es === 2) e = ['ok', 'Publicada en Tokko']; else if (es === 1) e = ['soon', 'En Tokko, en tasación']; else if (carNoEsta(c)) e = ['late', 'Ya no está en Tokko'];
    var ob = c.estado === 'observada' ? (c.obs || []).slice(-1)[0] : null;
    return el('div', { class: 'car-card' }, el('button', { type: 'button', class: 'car-cb', onclick: function () { carAbrir(c.id, c.estado === 'borrador' ? (gOpen && gOpen.tab === 'x' ? 'dat' : 'dat') : 'env'); } },
      f0 && f0.th ? el('span', { class: 'car-ci' }, carImg(f0)) : c.foto0 ? el('span', { class: 'car-ci' }, el('img', { src: c.foto0, alt: '' })) : el('span', { class: 'car-ci ph' }, icon('home', 20)),
      el('span', { class: 'car-cm' }, el('b', { text: dirCorta(carDir(c)) || 'Sin dirección todavía' }), el('span', { class: 'sm', text: [carOpTxt(c), carTipoN(c.tipo), c.zona && c.zona.n].filter(Boolean).join(' · ') || 'Recién empezada' }), el('span', { class: 'sm', text: [ofi ? (c.ase ? aseName(c.ase) : 'Sin asesor') : '', (c.fotos || []).length + ' fotos', c.estado === 'tokko' ? '' : pplVivos(c).length + (pplVivos(c).length === 1 ? ' papel' : ' papeles'), c.actualizado ? ago(c.actualizado) : ''].filter(Boolean).join(' · ') }), ob ? el('span', { class: 'sm warn', text: 'Observación: ' + ob.x }) : null),
      el('span', { class: 'car-ce' }, tag(e[0], e[1]), c.estado !== 'tokko' && c.estado !== 'aprobada' ? el('span', { class: 'sm', text: n ? (n === 1 ? 'Falta 1 dato' : 'Faltan ' + n + ' datos') : 'Completa' }) : null)),
      ofi && c.estado === 'aprobada' && robVa(c) ? (robMira(c) ? el('button', { type: 'button', class: 'btn primary sm-btn', text: 'Ver', onclick: function () { carAbrir(c.id, 'env'); } }) : null) : ofi && c.estado === 'aprobada' ? el('button', { type: 'button', class: 'btn primary sm-btn', text: 'Pasar a Tokko', onclick: function () { tkPasaYa('carga', c.id, true); } }) : ofi && c.estado === 'revision' ? el('button', { type: 'button', class: 'btn primary sm-btn', text: 'Revisar', onclick: function () { carAbrir(c.id, 'env'); } }) : null);
  }
  function cargaVista() {
    function llaves() { box.append(carAseLlave()); var p = carPaseLlave(); if (p) box.append(p); }
    var L = carDe(''), LC = edLista(''), g = function (e) { return L.filter(function (c) { return (c.estado || 'borrador') === e; }); }, hechas = g('tokko').sort(function (a, b) { return String(a.tkT) < String(b.tkT) ? 1 : -1; });
    var box = el('div', { class: 'tk-pane' }, !window.ASE_MODE ? null : el('div', { class: 'tk-act' }, el('div', {}, el('b', { text: 'Una propiedad nueva' }), el('span', { class: 'sm', text: 'Se carga acá, con las fotos y los papeles, y de ahí pasa a Tokko.' })), el('button', { type: 'button', class: 'btn primary', text: '+ Cargar propiedad', onclick: function () { carNueva(''); } })), edBuscador());
    [['aprobada', gConf.tkSolo || robTodo() ? 'Cambios en camino a Tokko' : 'Cambios para pasar a Tokko'], ['observada', 'Cambios devueltos al asesor'], ['borrador', 'Cambios sin guardar']].forEach(function (x) { var S = LC.filter(function (c) { return c.estado === x[0]; }); if (S.length) box.append(el('section', { class: 'g-sec' }, el('h3', { class: 'g-sec-h', text: x[1] + ' (' + S.length + ')' }), el('div', { class: 'car-list' }, S.map(function (c) { return edCard(c, true); })))); });
    var LH = LC.filter(function (c) { return c.estado === 'tokko'; }), hist = LH.length ? el('details', { class: 'g-sec ed-hist' }, el('summary', {}, 'Cambios hechos (' + LH.length + ')'), el('div', { class: 'car-list' }, LH.slice(0, 30).map(function (c) { return edCard(c, true); }))) : null;
    if (!L.length) { if (hist) box.append(hist); box.append(el('p', { class: 'hint', text: 'Todavía no hay propiedades cargadas desde la plataforma.' })); llaves(); return box; }
    [['aprobada', gConf.tkSolo || robTodo() ? 'Propiedades nuevas en camino a Tokko' : 'Propiedades nuevas aprobadas, para pasar a Tokko'], ['observada', 'Propiedades nuevas devueltas al asesor'], ['borrador', 'Propiedades nuevas en preparación']].forEach(function (x) { var S = g(x[0]); if (S.length) box.append(el('section', { class: 'g-sec' }, el('h3', { class: 'g-sec-h', text: x[1] + ' (' + S.length + ')' }), el('div', { class: 'car-list' }, S.map(function (c) { return carCard(c, true); })))); });
    if (hechas.length) box.append(el('section', { class: 'g-sec' }, el('h3', { class: 'g-sec-h', text: 'Propiedades nuevas que ya están en Tokko (' + hechas.length + ')' }), el('div', { class: 'car-list' }, hechas.slice(0, 12).map(function (c) { return carCard(c, true); }))));
    if (hist) box.append(hist); llaves(); return box;
  }
  /* la oficina decide cuándo la usan los asesores desde su portal */
  function carAseOn() { var M = window.ASE_MODE; return !!(gConf.cargaAse || (M && M.portal && M.portal.cargaOn)); }
  buildPortal = (function (o) { return function (a) { var P = o.apply(this, arguments); if (gConf.cargaAse) P.cargaOn = true; return P; }; })(buildPortal);
  function carAseLlave() {
    var on = !!gConf.cargaAse;
    return el('div', { class: 'tk-act' }, el('div', {}, el('b', { text: on ? 'Los asesores cargan, cambian y dan de baja desde su portal' : 'Los asesores todavía no lo ven' }), el('span', { class: 'sm', text: on ? 'En Mis captaciones, también desde el celular. Las nuevas las aprobás vos: te llega el aviso y quedan en «Para aprobar». Los cambios y las bajas de las suyas los hacen sin pedir aprobación, y ves acá qué cambió cada uno.' : 'Cuando lo habilites, van a poder cargar propiedades nuevas (las aprobás vos) y cambiar o dar de baja las suyas, sin pedir aprobación.' })),
      el('button', { type: 'button', class: 'btn' + (on ? ' ghost' : ''), text: on ? 'Ocultárselo' : 'Habilitar para los asesores', onclick: function () { gSaveConf({ cargaAse: !on }); try { portalSync(); } catch (e) {} toast(on ? 'Los asesores ya no lo ven.' : 'Listo. Les aparece en su portal en unos segundos.'); gRenderView(); } }));
  }
  /* el pase de los cambios a Tokko: lo ve y lo prende solo Ramiro */
  function carPaseLlave() {
    if (typeof usoEsDueno !== 'function' || !usoEsDueno()) return null; if (!edPaseOn()) return null;   /* apagado: se conecta Tokko directo, o se prende desde «…» */
    return el('div', { class: 'tk-act' }, el('div', {}, el('b', { text: 'Los cambios pasan a Tokko con el favorito' }), el('span', { class: 'sm', text: 'Desde una computadora de la oficina, con «★ Juntos en Tokko». Esto lo ves solo vos.' })),
      el('button', { type: 'button', class: 'btn ghost', text: 'Apagar', onclick: carPaseCambia }));
  }
  async function carPaseCambia() {
    var on = edPaseOn();
    if (!on && !(await confirmBox('¿Prender el pase de los cambios a Tokko?', 'Los términos de Tokko no permiten usar herramientas propias en su sitio sin permiso. Prendelo si ya te autorizaron.', 'Prender', false))) return;
    gSaveConf(on ? { tkPase: false, tkSolo: false } : { tkPase: true }); toast(on ? 'Apagado. Los cambios se hacen a mano en la ficha.' : 'Listo. Los cambios ya se pueden pasar con el favorito.'); gRenderView();
  }
  /* a los 3 días de pasada a Tokko se borran de acá las fotos (ya están allá). Los papeles pasan a la carpeta de la propiedad y no se borran */
  var carLimpT = 0;
  function carLimpia() {
    if (window.ASE_MODE || !gDb || !canGestion() || !gReady.cargas || Date.now() - carLimpT < 36e5) return; carLimpT = Date.now();
    G.cargas.filter(function (c) { return !c.ed && c.estado === 'tokko' && +c.tid && (c.docs || []).length && !c.leg; }).slice(0, 5).forEach(function (c) { legMuda(c).catch(function (e) { console.warn('papeles', e); }); });
    edLimpia(); G.cargas.filter(function (c) { return !c.ed && c.estado === 'tokko' && c.tkOk && !c.limpio && c.tkT && Date.now() - new Date(c.tkT) > 3 * 864e5; }).slice(0, 5).forEach(function (c) { (c.fotos || []).forEach(carBorrar); gUpd('cargas', c.id, { limpio: true, foto0: ((c.fotos || [])[0] || {}).th || '', fotos: (c.fotos || []).map(function (f) { return { id: f.id, n: f.n, pl: f.pl || 0 }; }) }); });
  }
  gRefresh = (function (o) { return function () { var r = o.apply(this, arguments); try { carLimpia(); } catch (e) {} return r; }; })(gRefresh);

  /* ----- conexión con el resto de la plataforma ----- */
  gFill = (function (o) { return function () {
    if (!gOpen || gOpen.t !== 'car') return o.apply(this, arguments);
    if (window.ASE_MODE && !CAR_PASOS.some(function (p) { return p[0] === gOpen.tab; })) { gOpen = { t: 'ase', id: window.ASE_MODE.asesorId, tab: gOpen.tab, draft: {} }; var r = o.apply(this, arguments); gPageSync(); return r; }
    gDirty = false; var b = $('#gpBody'), keep = b ? b.scrollTop : 0;
    if (!gGet('cargas', gOpen.id)) { if (window.ASE_MODE && !gReady.cargas) return; carVolver(); return; }
    if (!carF && $('#gpBody .car-pane[data-id="' + gOpen.id + '"][data-tab="' + gOpen.tab + '"]') && (carEscribe() || $('#gpBody .car-foto.arr'))) { carDif = true; return; }
    fillCar(); if (b) b.scrollTop = keep;
    if (window.ASE_MODE) { try { aseSideSync(); document.querySelectorAll('#aseSide .side-nav .vbtn').forEach(function (v) { v.setAttribute('aria-pressed', String(/captaciones/i.test(v.textContent))); }); } catch (e) {} }
  }; })(gFill);
  gPageSync = (function (o) { return function () { var r = o.apply(this, arguments); if (gOpen && gOpen.t === 'car' && !$('#gp').hidden) { $('#gp').classList.add('page'); document.body.classList.add('gp-page'); var bk = $('#gpBackTxt'); if (bk) bk.textContent = gOpen.backAse ? 'Volver' : 'Captaciones'; } return r; }; })(gPageSync);
  aseCapAvail = (function (o) { return function (a) { return o.apply(this, arguments) || !(typeof esRecep === 'function' && esRecep()); }; })(aseCapAvail);
  aseCapTab = (function (o) { return function (a) {
    var r = o.apply(this, arguments);
    try {
      var pane = $('#gpBody .g-pane'); if (!pane) return r;
      var M = window.ASE_MODE, L = carDe(a.id); if (M) { var kp = pane.querySelector('.kpis'), gr = kp && kp.nextElementSibling; if (kp) pane.append(kp); if (gr && gr.querySelector('.bchart')) pane.append(gr); }   /* primero sus propiedades, después los números */
      if (M && !carAseOn() && !L.length) return r; var viv = L.filter(function (c) { return c.estado !== 'tokko' || TKD.est[c.tid] === 1 || (c.tkT && Date.now() - new Date(c.tkT) < 7 * 864e5); }), ORD = ['observada', 'borrador', 'revision', 'aprobada', 'tokko']; viv.sort(function (x, y) { return ORD.indexOf(x.estado) - ORD.indexOf(y.estado); });   /* primero lo que espera algo del asesor */
      var sec = el('section', { class: 'g-sec car-mias' }, el('div', { class: 'tk-act' }, el('div', {}, el('b', { text: M ? '¿Tomaste una propiedad nueva?' : 'Cargar una propiedad de ' + aseFull(a) }), el('span', { class: 'sm', text: M ? 'Cargala acá, con las fotos y los papeles. Cuando la oficina la aprueba, se publica.' : 'La completás acá y después se pasa a Tokko.' })), (!M || aseLive()) && (!M || carAseOn()) ? el('button', { type: 'button', class: 'btn primary', text: '+ Cargar propiedad', onclick: function () { carNueva(a.id); } }) : null),
        viv.length ? el('div', { class: 'car-list' }, M ? el('b', { class: 'sm', text: 'Las que estás cargando' }) : null, viv.map(function (c) { return carCard(c, false); })) : null, (function () { var CB = edLista(a.id).filter(function (c) { return c.estado !== 'tokko' || (c.tkT && Date.now() - new Date(c.tkT) < 7 * 864e5); }); return CB.length ? el('div', { class: 'car-list' }, el('b', { class: 'sm', text: M ? 'Tus últimos cambios' : 'Sus últimos cambios' }), CB.map(function (c) { return edCard(c, !M); })) : null; })());
      pane.prepend(sec);
      if (M && carAseOn() && (M.preview || aseLive())) edOtrasSec(a.id, pane);
    } catch (e) { console.error(e); }
    return r;
  }; })(aseCapTab);
  /* avisos en Inicio */
  paraHoy = (function (o) { return function () {
    var L = o.apply(this, arguments);
    try {
      if (!canGestion()) return L;
      G.cargas.filter(function (c) { return c.ed && c.estado === 'revision'; }).forEach(function (c) { L.unshift({ n: c.envT && Date.now() - new Date(c.envT) > 864e5 ? 3 : 2, txt: (!edPideOk(c) ? 'Cambio para aprobar: ' : +((c.b || {}).est) === 1 ? 'Propiedad para aprobar: ' : 'Para volver a publicar: ') + edTitulo(c), sub: (c.ase ? aseName(c.ase) : 'Sin asesor') + ' · ' + (c.ppu ? (carOpTxt(c) ? carOpTxt(c) + ' · ' : '') + 'la cargó en Tokko' : edResumen(c, 3)) + (c.envT ? ' · ' + (c.ppu ? 'llegó ' : 'enviado ') + ago(c.envT) : ''), fn: function () { carAbrir(c.id, 'env'); }, btn: 'Revisar' }); });
      G.cargas.filter(function (c) { return !c.ed && c.estado === 'revision'; }).forEach(function (c) { L.unshift({ n: c.envT && Date.now() - new Date(c.envT) > 864e5 ? 3 : 2, txt: 'Propiedad nueva para aprobar: ' + (dirCorta(carDir(c)) || 'sin dirección'), sub: (c.ase ? aseName(c.ase) : 'Sin asesor') + ' · ' + (carOpTxt(c) || '') + (c.envT ? ' · enviada ' + ago(c.envT) : ''), fn: function () { carAbrir(c.id, 'env'); }, btn: 'Revisar' }); });
      var solo = !!gConf.tkSolo || robTodo(); function toca(c) { return !solo || (c.tkMal || []).length || c.choque || Date.now() - new Date(c.aprT || 0) > 6e5; }   /* con el pase automático, solo avisa si algo quedó esperando */
      var ac = G.cargas.filter(function (c) { return c.ed && c.estado === 'aprobada' && toca(c) && !rsvMal(c); }); if (ac.length) L.unshift({ n: 2, txt: ac.length + (ac.length === 1 ? ' cambio para pasar a Tokko' : ' cambios para pasar a Tokko'), sub: ac.slice(0, 3).map(edTitulo).join(' · '), fn: function () { gF.capTab = 'carga'; setView('cap'); }, btn: 'Ver' });
      var ap = G.cargas.filter(function (c) { return !c.ed && c.estado === 'aprobada' && toca(c); }); if (ap.length) L.unshift({ n: 2, txt: ap.length + (ap.length === 1 ? ' propiedad aprobada para pasar a Tokko' : ' propiedades aprobadas para pasar a Tokko'), sub: ap.slice(0, 3).map(function (c) { return dirCorta(carDir(c)); }).join(' · '), fn: function () { gF.capTab = 'carga'; setView('cap'); }, btn: 'Ver' });
      L.sort(function (a, b) { return b.n - a.n; });
    } catch (e) {}
    return L;
  }; })(paraHoy);
