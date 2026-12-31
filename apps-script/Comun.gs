/* Generado a partir de la plataforma (index.html): no cambiar acá.
   Son las mismas funciones con las que la página arma una propiedad para Tokko y compara cómo está con cómo tiene que quedar.
   Así la conexión directa y la pantalla siempre dicen lo mismo. G: asesores, captaciones; gConf: ajustes de la oficina. */
function comun_(G, gConf) {
  var window = { ASE_MODE: null };
  function edPaseOn() { return true; }
  function edTexto(h) {
    h = String(h || ''); if (/<\/?[a-z][^>]*>/i.test(h)) h = h.replace(/\s*\n\s*/g, ' ').replace(/<li[^>]*>/gi, '• ').replace(/<br[^>]*>|<\/(p|div|li|h\d|tr|ul|ol)>/gi, '\n').replace(/<[^>]+>/g, '');
    return deHtml_(h).replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').split('\n').map(function (x) { return x.trim(); }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function dayStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function gGet(n, id) { for (var i = 0; i < G[n].length; i++) if (G[n][i].id === id) return G[n][i]; return null; }
  function fmtN(n, d) { if (n == null || !isFinite(n)) return '–'; return Number(n).toLocaleString('es-AR', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }); }
  function money(n, mon) { if (n == null || !isFinite(n)) return '–'; return (mon || 'U$S') + ' ' + fmtN(Math.round(n)); }
  function dmy(s) { if (!s) return ''; if (/T.*Z$/.test(s)) s = dayStr(new Date(s)); var p = String(s).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : s; }
  function aseFull(a) { return a ? (a.nombre || a.apodo || 'Sin nombre') : 'Sin asesor'; }
  function aseName(id) { return aseFull(gGet('asesores', id)); }
  var capIx = { arr: null, map: null, mail: {}, name: {}, memo: {} };
  function capIndex() {
    var mp = gConf.tokkoMap;
    if (capIx.arr === G.asesores && capIx.mp0 === mp && capIx.n === G.asesores.length) return capIx;
    var ix = { arr: G.asesores, mp0: mp, map: mp || {}, n: G.asesores.length, mail: {}, name: {}, memo: {} };
    G.asesores.forEach(function (x) { if (x.mail) ix.mail[String(x.mail).toLowerCase()] = x.id; var k1 = norm(aseFull(x) || ''), k2 = norm(x.nombre || ''); if (k1 && !ix.name[k1]) ix.name[k1] = x.id; if (k2 && !ix.name[k2]) ix.name[k2] = x.id; });
    capIx = ix; return ix;
  }
  function capAse(p) {
    var ix = capIndex(), map = ix.map;
    if (map[p.prod]) return map[p.prod];
    var key = (p.pmail || '') + '|' + (p.prod || '');
    if (!(key in ix.memo)) ix.memo[key] = (p.pmail && ix.mail[p.pmail]) || (p.prod && ix.name[norm(p.prod)]) || '';
    return ix.memo[key] || p.ase || '';
  }
  function dirLimpia(d) {
    d = String(d || '').replace(/\s+/g, ' ').replace(/\s*([,;])\s*/g, '$1 ').replace(/\s+n(?:ro)?[°º.]\s*(?=al\s+\d|\d)/i, ' ').replace(/(?:\s+(?:s\/n|0+))+(?=\s*(?:$|,|·|\sPiso\s))/gi, '')
      .replace(/[A-ZÁÉÍÓÚÜÑ]{4,}/g, function (w) { return /^[IVXLCDM]+$/.test(w) ? w : w.charAt(0) + w.slice(1).toLowerCase(); }).replace(/[\s,;]+$/, '').trim();
    return d.charAt(0).toUpperCase() + d.slice(1);
  }
  function dirCorta(d) { return dirLimpia(d).replace(/\s+Piso\s+/i, ' · Piso ').replace(/\s+Departamento\s+/i, ' ').trim(); }
  capAse = (function (o) { return function (p) { var m = p && p.aseM; return m && m.a && m.prod === (p.prod || '') ? m.a : o.apply(this, arguments); }; })(capAse);
  function capAseTk(p) { var ix = capIndex(); return ix.map[p.prod] || (p.pmail && ix.mail[p.pmail]) || (p.prod && ix.name[norm(p.prod)]) || ''; }
  var CAR_TIPOS = [['2', 'Departamento'], ['3', 'Casa'], ['13', 'PH'], ['1', 'Terreno'], ['31', 'Monoambiente'], ['5', 'Oficina'], ['7', 'Local'], ['10', 'Cochera'], ['14', 'Depósito'], ['24', 'Galpón'], ['4', 'Quinta'], ['15', 'Fondo de comercio'], ['8', 'Edificio comercial'], ['33', 'Edificio residencial'], ['9', 'Campo'], ['12', 'Nave industrial'], ['21', 'Isla']];
  function carTipoN(t) { var x = CAR_TIPOS.filter(function (y) { return y[0] === String(t); })[0]; return x ? x[1] : ''; }
  var CAR_COND = [['', 'Sin especificar'], ['Excellent', 'Excelente'], ['Very good', 'Muy bueno'], ['Good', 'Bueno'], ['Recicled', 'Reciclado'], ['Semi new', 'Seminuevo'], ['Used', 'Usado'], ['Regular', 'Regular'], ['To refurbish', 'A refaccionar'], ['Being refurbished', 'En reforma']];
  var CAR_SITU = [['', 'Sin especificar'], ['Empty', 'Vacía'], ['Owner', 'Vive el propietario'], ['Tenant', 'Con inquilino'], ['In use', 'Habitada'], ['Construction company', 'Constructora']];
  var CAR_ORI = [['', 'Sin especificar'], ['2', 'Norte'], ['1', 'Sur'], ['4', 'Este'], ['3', 'Oeste'], ['6', 'Noreste'], ['8', 'Noroeste'], ['5', 'Sudeste'], ['7', 'Suroeste']];
  var CAR_DISP = [['', 'Sin especificar'], ['2', 'Frente'], ['1', 'Contrafrente'], ['3', 'Interno'], ['4', 'Lateral'], ['5', 'Esquina']];
  var CAR_TAGS = [
    ['Servicios', 8, [[5, 'Electricidad'], [1, 'Agua corriente'], [3, 'Gas natural'], [2, 'Cloaca'], [4, 'Internet'], [8, 'Cable'], [6, 'Pavimento'], [7, 'Teléfono'], [1507, 'Wifi'], [1477, 'Gas envasado'], [1499, 'Energía trifásica'], [1628, 'Encargado']]],
    ['Ambientes', 10, [[12, 'Cocina'], [10, 'Balcón'], [22, 'Living comedor'], [20, 'Lavadero'], [14, 'Comedor diario'], [25, 'Terraza'], [23, 'Patio'], [19, 'Jardín'], [11, 'Baulera'], [26, 'Toilette'], [163, 'Escritorio'], [27, 'Vestidor'], [1516, 'Galería'], [15, 'Dependencia'], [18, 'Hall'], [87, 'Cocina americana'], [1555, 'Balcón terraza'], [1558, 'Playroom'], [192, 'Despensa'], [9, 'Altillo'], [24, 'Sótano'], [17, 'Oficina'], [1504, 'Baño de servicio'], [1523, 'Palier'], [168, 'Biblioteca']]],
    ['Comodidades', 12, [[28, 'Aire acondicionado'], [35, 'Parrilla'], [47, 'Apto profesional'], [46, 'Apto mascotas'], [51, 'Pileta'], [31, 'Calefacción'], [1390, 'Luminoso'], [41, 'SUM'], [33, 'Gimnasio'], [36, 'Quincho'], [40, 'Solarium'], [1524, 'Seguridad 24 hs'], [1547, 'Ascensor'], [42, 'Seguridad'], [29, 'Alarma'], [1603, 'Apto comercial'], [1512, 'Calefacción individual'], [101, 'Calefacción central'], [1514, 'Calefacción por radiadores'], [1692, 'Losa radiante'], [1513, 'Calefacción por aire'], [1533, 'Aire central'], [30, 'Amoblado'], [1505, 'Laundry'], [1526, 'Portería'], [1549, 'Palier privado'], [1551, 'Semipiso'], [1680, 'Piso'], [495, 'Parquet'], [123, 'Doble vidrio (DVH)'], [1503, 'Chimenea'], [1108, 'Puerta blindada'], [1544, 'Cochera fija'], [1030, 'Cochera subterránea'], [1816, 'Bicicletero'], [1800, 'Cowork'], [1534, 'Pileta climatizada'], [38, 'Sala de juegos'], [39, 'Sauna'], [34, 'Hidromasaje'], [32, 'Centro de deportes'], [1613, 'Cancha de tenis'], [1509, 'Juegos para niños'], [52, 'Riego automático'], [1585, 'Vista al río'], [1799, 'Barrio privado'], [1520, 'Club House'], [1582, 'Acceso movilidad reducida'], [1458, 'Terreno subdivisible']]]
  ];
  function carSinAmb(c) { return ['1', '9', '10', '12', '14', '24', '15', '21'].indexOf(String(c.tipo || '')) >= 0; }
  function carTieneTerreno(c) { return ['1', '3', '4', '9', '12', '14', '24', '13', '8', '33', '21'].indexOf(String(c.tipo || '')) >= 0; }
  function carDir(c) { var d = c.dir || {}; return [d.calle, d.nro].filter(Boolean).join(' ') + (d.piso ? ' Piso ' + d.piso : '') + (d.depto ? ' Departamento ' + d.depto : '') + (d.compl ? ' ' + d.compl : '') + (d.lote ? ' Lote ' + d.lote : ''); }
  function carDirPub(c) { var d = c.dir || {}; if (d.pub) return d.pub; if (!d.calle) return ''; var n = parseInt(d.nro, 10); return d.calle + (n >= 100 ? ' al ' + Math.floor(n / 100) * 100 : n ? ' ' + n : ''); }
  function carTituloAuto(c) {
    var o = c.ops || {}, op = o.v && o.v.on ? 'Venta' : o.a && o.a.on ? 'Alquiler' : '', amb = +c.amb, t = carTipoN(c.tipo);
    if (!t) return ''; return t + (amb && !carSinAmb(c) && c.tipo !== '31' ? ' ' + amb + ' ambientes' : '') + (op ? ' en ' + op.toLowerCase() : '') + (c.zona && c.zona.n ? ' en ' + c.zona.n : '');
  }
  function carTot(c) { var s = c.sup || {}; if (+s.tot) return +s.tot; return Math.round(((+s.cub || 0) + (+s.semi || 0) + (+s.desc || 0)) * 100) / 100 || null; }
  function carM2(v) { v = Math.round(+v * 100) / 100; return fmtN(v, (String(v).split('.')[1] || '').length); }
  function carMapa(c) {
    var s = c.sup || {}, d = c.dir || {}, o = c.ops || {}, L = [], a = gGet('asesores', c.ase) || {}, terr = c.tipo === '1' || c.tipo === '9';
    function n(v) { return v == null || v === '' || !isFinite(+v) ? '' : String(Math.round(+v * 100) / 100); }
    function p(campo, v, nom, texto) { if (v !== '' && v != null) L.push([campo, String(v), nom, texto || '']); }
    function nomDe(T, v) { return (T.filter(function (x) { return x[0] === v; })[0] || ['', ''])[1]; }
    p('room_amount', n(c.amb) || (c.tipo === '31' ? '1' : ''), 'Ambientes'); p('suite_amount', n(c.dor), 'Dormitorios'); p('bathroom_amount', n(c.ban), 'Baños'); p('toilet_amount', n(c.toi), 'Toilettes'); p('parking_lot_amount', n(c.coc), 'Cocheras');
    p('floors_amount', n(c.pla), 'Plantas'); p('floors_in_building', n(c.pis), 'Pisos del edificio'); p('appartments_per_floor', n(c.dpp), 'Deptos. por piso'); p('elevator_amount', n(c.asc), 'Ascensores');
    if (!terr) { p('roofed_surface', n(s.cub), 'Superficie cubierta'); p('semiroofed_surface', n(s.semi), 'Superficie semicubierta'); p('unroofed_surface', n(s.desc), 'Superficie descubierta'); p('total_surface', n(carTot(c)), 'Superficie total'); }
    if (carTieneTerreno(c)) { p('surface', n(s.terr), 'Superficie del terreno'); p('front_measure', n(s.fr), 'Frente'); p('depth_measure', n(s.fo), 'Fondo'); p('zonification', c.zonif || '', 'Zonificación'); }
    if (!terr && c.ant && c.ant.t) { if (c.ant.t === '1') p('age', n(c.ant.n), 'Antigüedad'); else p('age', c.ant.t, 'Antigüedad'); }
    if (!terr) { p('property_condition', c.cond || '', 'Condición', nomDe(CAR_COND, c.cond)); p('situation', c.situ || '', 'Ocupación', nomDe(CAR_SITU, c.situ)); p('disposition', c.disp || '', 'Disposición', nomDe(CAR_DISP, c.disp)); }
    p('orientation', c.ori || '', 'Orientación', nomDe(CAR_ORI, c.ori)); p('expenses', n(c.exp), 'Expensas'); if (o.v && o.v.on && c.apto && c.apto !== '0') p('credit_eligible', c.apto, 'Crédito hipotecario', c.apto === '1' ? 'Apto crédito' : 'No elegible');
    var notas = [c.comis ? 'Honorarios pactados: ' + c.comis : '', c.excl ? 'Exclusividad: ' + (c.excl === 'si' ? 'sí' : 'no') : '', c.vto ? 'Vence la autorización: ' + dmy(c.vto) : '', c.llave ? 'Llaves: ' + c.llave : '', c.nota || '', 'Cargada desde Juntos Gestión' + (c.ase ? ' por ' + aseFull(a) : '') + '.'].filter(Boolean).join('\n');
    p('internal_comments', notas, 'Notas internas');
    var pr = []; [['v', 1, 'Venta'], ['a', 2, 'Alquiler']].forEach(function (x) { var y = o[x[0]]; if (y && y.on && +y.p) pr.push({ op: x[1], cual: y.m === '$' ? 'secondary' : 'primary', p: Math.round(+y.p), mon: y.m === '$' ? 'ARS' : 'USD', nom: x[2] }); });
    var S = {}, prods = {}; G.captaciones.forEach(function (q) { if (c.ase && capAseTk(q) === c.ase) { if (q.prod) prods[q.prod] = 1; if (q.suc) S[q.suc] = (S[q.suc] || 0) + 1; } });
    var TN = {}; CAR_TAGS.forEach(function (g) { g[2].forEach(function (x) { TN[x[0]] = x[1]; }); });
    var vid = []; [c.video, c.tour].forEach(function (u) { var v = carVideo(u); if (v) vid.push(v); });
    return { id: c.id, publica: c.pubTk === 1 ? 1 : 0, address: carDir(c), dir: d, zona: c.zona || {}, tipo: String(c.tipo || ''), pub: carDirPub(c), titulo: c.titulo || carTituloAuto(c), desc: c.desc || '', campos: L, precios: pr, tags: (c.tags || []).map(function (t) { return [t, TN[t] || String(t)]; }), videos: vid, prop: c.prop || {},
      fotos: (c.fotos || []).map(function (f) { return { id: f.id, pl: f.pl ? 1 : 0 }; }), docs: [],   /* los papeles quedan en la plataforma */
      agente: c.ase ? { nombres: [aseFull(a), (a.nombre || '') + ' ' + (a.apellido || '')].concat(Object.keys(prods)), suc: Object.keys(S).sort(function (x, y) { return S[y] - S[x]; })[0] || '' } : null };
  }
  function carVideo(u) {
    u = String(u || '').trim(); if (!u) return null; var m;
    if ((m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{6,})/i.exec(u))) return { prov: 2, vid: m[1], nom: 'Video' };
    if ((m = /vimeo\.com\/(?:video\/)?(\d+)/i.exec(u))) return { prov: 1, vid: m[1], nom: 'Video' };
    if ((m = /matterport\.com\/show\/?\?(?:.*&)?m=([\w-]+)/i.exec(u))) return { prov: 3, vid: m[1], nom: 'Recorrido 3D' };
    if ((m = /kuula\.co\/(?:share|post)\/((?:collection\/)?[\w-]+)/i.exec(u))) return { prov: 12, vid: m[1], nom: 'Recorrido 360' };
    return { prov: 0, vid: u, nom: 'Video o recorrido (' + u + ')' };
  }
  var ED_EST = { 1: 'En tasación', 2: 'Disponible', 3: 'Reservada', 4: 'No disponible' };
  var ED_BAJA = [['retirada', 'El dueño ya no quiere {op}', 'retired'], ['otro', 'La {hizo} otra inmobiliaria o el dueño', 'other_sold'], ['vencida', 'Venció la autorización', 'retired'], ['otra', 'Otro motivo', 'retired']];
  function edMotivos(o) { var v = !!((o || {}).v || {}).on, a = !!((o || {}).a || {}).on, op = v && a ? 'vender ni alquilar' : a ? 'alquilar' : 'vender', h = v && a ? 'vendió o alquiló' : a ? 'alquiló' : 'vendió'; return ED_BAJA.map(function (x) { return [x[0], x[1].replace('{op}', op).replace('{hizo}', h), x[2]]; }); }
  function edMotivo(c) { var m = c.estM || {}; if (m.m === 'reserva') return 'Reservada'; var L = edMotivos((c.b || c).ops), x = L.filter(function (y) { return y[0] === m.m; })[0] || (m.r ? L.filter(function (y) { return y[2] === m.r; })[0] : null); return x ? x[1] : ''; }
  function edComent(c) { var m = c.estM || {}, x = String(m.x || '').trim(), t = edMotivo(c); return m.m === 'reserva' ? 'Reservada, desde Juntos Gestión' : m.m === 'vencida' ? t + (x ? '. ' + x : '') : x || t; }
  function edMov(c) {
    var b = c.b || {}, m = c.estM || {}, e = +c.est, k = m.m === 'reserva' && e !== 2 ? 'res' : !e || e === +b.est ? '' : e === 4 ? 'baja' : e === 2 ? 'pub' : '', o, x; if (!k) return null;
    o = { t: c.aprT || c.envT || c.creado || '', k: k, por: c.aprPor || c.creadoPor || '', c: c.id }; if (k === 'baja') o.m = m.m || ''; x = String((k === 'pub' ? c.com : m.x) || '').trim(); if (x) o.x = x.slice(0, 300); if (k === 'res' && c.rsvId) o.rs = c.rsvId; if (k === 'res' && c.rsv) o.d = c.rsv; return o;
  }
  function edMovF(cp, c) {
    var m = edMov(c), f = {}; if (!m) return f; f.hist = (cp.hist || []).filter(function (x) { return !m.c || x.c !== m.c; }).concat([m]).slice(-40);
    if (m.k === 'baja') { if (m.m && (!cp.resultado || cp.estado !== 'baja')) f.resultado = m.m; } else if (cp.resultado && (m.k === 'pub' || cp.estado !== 'baja')) f.resultado = ''; return f;
  }
  function edPideOk(c) { return +c.est === 2 && +((c.b || {}).est) !== 2; }
  var ED_COD = {
    cond: { excelente: 'Excellent', 'muy bueno': 'Very good', bueno: 'Good', reciclado: 'Recicled', 'semi nuevo': 'Semi new', seminuevo: 'Semi new', usado: 'Used', regular: 'Regular', 'a refaccionar': 'To refurbish', 'en reforma': 'Being refurbished' },
    situ: { vacia: 'Empty', propietario: 'Owner', inquilino: 'Tenant', habitada: 'In use', constructora: 'Construction company' },
    ori: { norte: '2', sur: '1', este: '4', oeste: '3', noreste: '6', noroeste: '8', sudeste: '5', suroeste: '7' },
    disp: { frente: '2', contrafrente: '1', interno: '3', lateral: '4', esquina: '5' }
  };
  var ED_RUTA = { room_amount: 'amb', suite_amount: 'dor', bathroom_amount: 'ban', toilet_amount: 'toi', parking_lot_amount: 'coc', floors_amount: 'pla', floors_in_building: 'pis', appartments_per_floor: 'dpp', elevator_amount: 'asc', roofed_surface: 'sup.cub', semiroofed_surface: 'sup.semi', unroofed_surface: 'sup.desc', total_surface: 'sup.tot', surface: 'sup.terr', front_measure: 'sup.fr', depth_measure: 'sup.fo', zonification: 'zonif', age: 'ant', property_condition: 'cond', situation: 'situ', disposition: 'disp', orientation: 'ori', expenses: 'exp', credit_eligible: 'apto' };
  var ED_VAC = { property_condition: '---', situation: '---', zonification: '' };
  var ED_SV = { elevator_amount: 1, floors_in_building: 1 };
  function edListo(c) { return edPaseOn() || /^prueba juntos/i.test(((c.b || {}).dir || {}).calle || ''); }
  function edDirDe(t) {
    var real = String(t || '').replace(/\s+/g, ' ').trim(), corta = real.split(/,|\s+(?:Piso|Departamento|Lote)\s/i)[0], m = /^(.*\S)\s+(\d{1,6})$/.exec(corta) || /^(.*?\S)\s+(\d{1,6})\b/.exec(corta);
    return { calle: m ? m[1] : corta, nro: m ? m[2] : '', piso: (/\bpiso\s+([\w-]+)/i.exec(real) || [])[1] || '', depto: (/\b(?:departamento|depto\.?|dto\.?|unidad)\s+([\w-]+)/i.exec(real) || [])[1] || '' };
  }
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
  function edCampos(o) { var M = {}; carMapa(o).campos.forEach(function (x) { if (x[0] !== 'internal_comments') M[x[0]] = x; }); return M; }
  function edVal(k, x) { return x ? x[1] : k in ED_VAC ? ED_VAC[k] : '0'; }
  function edVer(k, x) {
    if (!x || (x[1] === '0' && k !== 'age')) return 'Sin dato'; if (x[3]) return x[3]; var v = x[1];
    return k === 'age' ? (v === '0' ? 'A estrenar' : v === '-1' ? 'En construcción' : v + (v === '1' ? ' año' : ' años')) : /surface/.test(k) ? carM2(v) + ' m²' : /_measure$/.test(k) ? carM2(v) + ' m' : k === 'expenses' ? '$ ' + fmtN(+v) : v;
  }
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
  function edPlano(t) { return String(t == null ? '' : t).replace(/</g, '‹').replace(/>/g, '›').replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').trim(); }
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
  function edPend(c, cur) {
    var R = {}, X = {}, F = edFotoOps(c, cur); edDif(cur, c).forEach(function (x) { R[x.k] = x; }); edDif(c.b, cur).forEach(function (x) { X[x.k] = x; });
    return edDif(c.b, c).map(function (x) {
      var y = Object.assign({}, x), falta = x.k === 'fotos' ? F.n > 0 : (ED_SV[x.k] || x.k === 'ase') && (c.svOk || []).indexOf(x.k) >= 0 ? false : x.k === 'tags' ? x.mi.some(function (t) { return cur.tags.indexOf(t) < 0; }) || x.ni.some(function (t) { return cur.tags.indexOf(t) >= 0; }) : !!R[x.k];
      y.ya = !falta; y.cho = falta && ['fotos', 'tags'].indexOf(x.k) < 0 && X[x.k] ? X[x.k].d : ''; return y;
    });
  }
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
  function edFalta(c) {
    var E = [], o = c.ops || {}, b = c.b || {}, bo = b.ops || {};
    if (!(o.v && o.v.on) && !(o.a && o.a.on) && !b.otra) E.push(['dat', 'Elegí si se vende, se alquila o las dos']);
    [['v', 'venta'], ['a', 'alquiler']].forEach(function (x) { if (o[x[0]] && o[x[0]].on && !+o[x[0]].p && !(bo[x[0]] && bo[x[0]].on && !+bo[x[0]].p)) E.push(['dat', 'Falta el precio de ' + x[1]]); });
    if (+c.est === 4 && +b.est !== 4) { if (!(c.estM && c.estM.m)) E.push(['dat', 'Elegí por qué se da de baja']); else if (c.estM.m === 'otra' && !String(c.estM.x || '').trim()) E.push(['dat', 'Contá el motivo de la baja']); }
    if (b.titulo && !String(c.titulo || '').trim()) E.push(['txt', 'Falta el título']); if (b.desc && !String(c.desc || '').trim()) E.push(['txt', 'Falta la descripción']);
    if ((b.fotos || []).length && !(c.fotos || []).length) E.push(['fot', 'Tiene que quedar al menos una foto']);
    return { E: E, R: [] };
  }
  function edTitulo(c) { return dirCorta(carDir(c.b && c.b.dir ? c.b : c)) || 'Propiedad ' + c.ed; }
  function edLog(c) { return edDif(c.b, c).map(function (x) { var o = { k: x.k, s: x.s, n: x.n, a: String(x.a).slice(0, 9000), d: String(x.d).slice(0, 9000) }; if ((c.pis || {})[x.k]) o.p = c.pis[x.k]; return o; }); }
  var ED_FK = 'id reference_code status deleted_at address real_address fake_address floor apartment_door address_complement lot_number age room_amount suite_amount bathroom_amount toilet_amount parking_lot_amount floors_amount appartments_per_floor roofed_surface semiroofed_surface unroofed_surface total_surface surface front_measure depth_measure zonification expenses property_condition situation orientation disposition credit_eligible publication_title public_url'.split(' ');
  var MER_BC = { BNA: 'Nación', BANCOR: 'Bancor', BBVA: 'BBVA', ICBC: 'ICBC' };
  function merIndArma(dol, uva, inf, ia, rp) {
    function ser(L, k) { L = (Array.isArray(L) ? L : []).filter(function (x) { return x && x.fecha && isFinite(+x[k]) && +x[k] > 0; }); if (!L.length) return null; var u = L[L.length - 1], d0 = new Date(new Date(u.fecha + 'T12:00:00').getTime() - 30 * 864e5).toISOString().slice(0, 10), R = L.filter(function (x) { return x.fecha >= d0; }), a = R[0]; return { v: +u[k], f: u.fecha, d: a && a !== u ? (+u[k] / +a[k] - 1) * 100 : null, h: R.map(function (x) { return +x[k]; }) }; }
    var U = (Array.isArray(uva) ? uva : []).filter(function (x) { return x && +x.tna > 0; }).map(function (x) { var n = String(x.nombreComercial || x.entidad || '').replace(/^banco\s+(de\s+la\s+|de\s+)?/i, ''); return [MER_BC[n] || n, Math.round((+x.tna < 1 ? +x.tna * 100 : +x.tna) * 100) / 100]; }).sort(function (a, b) { return a[1] - b[1]; });
    var I = (Array.isArray(inf) ? inf : []).slice(-12), A = (Array.isArray(ia) ? ia : []).slice(-1)[0], ui = I[I.length - 1];
    return { dol: ser(dol, 'venta'), rp: ser(rp, 'valor'), uva: U.length ? U : null, inf: ui ? { v: +ui.valor, f: ui.fecha, ia: A ? +A.valor : null, h: I.map(function (x) { return +x.valor; }), h2: inf.slice(-36).map(function (x) { return +x.valor; }) } : null, t: new Date().toISOString() };
  }
  return { carMapa: carMapa, edFalta: edFalta, edDe: edDe, edPend: edPend, edPlan: edPlan, edDif: edDif, edLog: edLog, edTitulo: edTitulo, edPideOk: edPideOk, edMov: edMov, edComent: edComent, edMovF: edMovF, edResumen: edResumen, capAse: capAse, norm: norm, dirCorta: dirCorta, carDir: carDir, aseName: aseName, aseFull: aseFull, ED_FK: ED_FK, edListo: edListo, merIndArma: merIndArma };
}
/* títulos de los 12 encuentros de la inducción */
var ENC_T = ["Bienvenida y cultura Coldwell","Mi negocio y mi agenda","Prospección","Captación y publicación","ACM","Consultas y compradores","Negociación y cierre","Documentación y derecho","Derecho avanzado y marco legal","Alquileres","Marketing y marca personal","Simulación y plan de 90 días"];
