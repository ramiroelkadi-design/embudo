/* Juntos Gestión · modo prueba.
   Se baja solo cuando la página se abre con ?prueba=asesor o ?prueba=oficina (⋯ → «Usuario de prueba»). Arma los datos inventados, muestra el
   cartel y hace de Tokko: lo que se aprueba aparece publicado. Todo vive en una copia aparte de la base (mundos/prueba): nada de esto suma en
   los números de la oficina, ni sale por mail, ni llega a Tokko. Personas, teléfonos y operaciones son inventados. */
window.JuntosPrueba = async function (X) {
  'use strict';
  var VER = 5, YO = 'prueba', MODO = window.PRUEBA, M = window.ASE_MODE, db = X.db, el = X.el, Q = Math.random().toString(36).slice(2);
  var hoy = X.hoy(), anio = +hoy.slice(0, 4);
  var COLS = ['asesores', 'candidatos', 'reservas', 'cierres', 'movimientos', 'captaciones', 'guardias', 'tasaciones', 'prelistings', 'actividad', 'consultas', 'llamados', 'cargas', 'cararch', 'legajos', 'destacados', 'papeles', 'retiros', 'resseg', 'dia', 'propis', 'negocio', 'tkfichas', 'tkdatos', 'planes', 'equipo', 'portal', 'duenos', 'dispositivos', 'cola', 'adjuntos', 'tasfotos', 'ajustes', 'honorarios', 'uso', 'accesos', 'relaciones', 'relaciones/prueba/contactos', 'relaciones/prueba/campanas'];

  /* ---------- fechas y ayudas ---------- */
  function D(n) { return X.masDias(hoy, n); }
  function T(n, h) { return D(n) + 'T' + (h || '10:00'); }
  function I(n, h) { return new Date(T(n, h) + ':00').toISOString(); }
  function loc(ms) { var d = new Date(Date.now() - ms); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); }
  /* el enésimo día con ese turno abierto: saltea domingos, feriados y días cerrados */
  function habil(n, t) { var k = 0, d = 0; while (k < n && d < 90) { d++; if (X.turnos(D(d)).indexOf(t || 'm') >= 0) k++; } return D(d); }
  function lab(n) { while (n < 400 && X.turnos(D(n)).indexOf('t') < 0) n++; return D(n); }   /* si cae en fin de semana o feriado, el día hábil que sigue */
  function ex(d) { return !!d && (typeof d.exists === 'function' ? d.exists() : !!d.exists); }
  function espera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function jota(t) { try { return JSON.parse(t || '{}') || {}; } catch (e) { return {}; } }
  function ref(c, id) { return db.collection(c).doc(id); }
  var SEM = 11; function azar() { SEM = (SEM * 1103515245 + 12345) % 2147483648; return SEM / 2147483648; }
  function foto(k) {
    var P = [['#cfe0f2', '#f2ede4', '#c98f5a'], ['#dfe8df', '#f4f0ea', '#7a8c6c'], ['#e9e2d6', '#f7f4ef', '#9a7b5b'], ['#d9e3ee', '#f3f0ec', '#6d87a6']][k % 4], c = String(k % 2 ?
      '<rect width="800" height="560" fill="' + P[0] + '"/><path d="M0 430H800V560H0Z" fill="#8fae7c"/><path d="M150 250L400 110L650 250V450H150Z" fill="' + P[1] + '"/><path d="M130 262L400 100L670 262" fill="none" stroke="' + P[2] + '" stroke-width="22"/><rect x="360" y="330" width="80" height="120" fill="#6b4f36"/><rect x="210" y="300" width="100" height="80" fill="#cfe6fb" stroke="#fff" stroke-width="8"/><rect x="490" y="300" width="100" height="80" fill="#cfe6fb" stroke="#fff" stroke-width="8"/>' :
      '<rect width="800" height="560" fill="' + P[1] + '"/><rect y="330" width="800" height="230" fill="#b89c7d"/><rect x="60" y="60" width="300" height="230" rx="6" fill="#eaf4ff" stroke="#fff" stroke-width="12"/><path d="M210 60V290M60 175H360" stroke="#fff" stroke-width="8"/><rect x="420" y="250" width="320" height="110" rx="22" fill="' + P[2] + '"/><rect x="420" y="205" width="320" height="70" rx="20" fill="' + P[2] + '"/><rect x="170" y="390" width="260" height="26" rx="8" fill="#6b4f36"/>');
    return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560" width="800" height="560">' + c + '</svg>');
  }

  function hoja(t) {   /* un papel de ejemplo, para abrir desde la carga */
    var r = ''; for (var i = 0; i < 14; i++) r += '<rect x="80" y="' + (220 + i * 44) + '" width="' + (i % 5 === 4 ? 260 : 540 - i % 3 * 40) + '" height="12" rx="4" fill="#d9dee8"/>';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 990" width="700" height="990"><rect width="700" height="990" fill="#fff"/><text x="80" y="120" font-family="Arial" font-size="28" font-weight="700" fill="#1f2a44">' + t + '</text><text x="80" y="164" font-family="Arial" font-size="18" fill="#6d28d9">Documento inventado, para practicar</text>' + r + '</svg>');
  }

  /* ---------- la gente y las propiedades ---------- */
  var ASE = { prueba: 'Usuario de Prueba', a1: 'Carla Suárez', a2: 'Oscar Paz', a3: 'Pilar Mota', a4: 'Félix Herrera', a5: 'Marcos Ríos' };
  var SPL = { prueba: 0.45, a1: 0.5, a2: 0.6, a3: 0.5, a4: 0.45, a5: 0.55 };
  var ZON = { Olivos: [25836, 'Vicente López, GBA Norte', 'GBA Norte'], Florida: [25820, 'Vicente López, GBA Norte', 'GBA Norte'], 'La Lucila': [25829, 'Vicente López, GBA Norte', 'GBA Norte'], Munro: [25833, 'Vicente López, GBA Norte', 'GBA Norte'], Belgrano: [24682, 'CABA', 'CABA'], Recoleta: [24681, 'CABA', 'CABA'], Palermo: [24728, 'CABA', 'CABA'] };
  /* número, calle, altura, piso, depto., zona, tipo, asesor, venta o alquiler, precio, m², ambientes, dormitorios, días publicada, consultas por día × 10 */
  var PRO = [
    [99000001, 'Rawson', '2100', '3', 'B', 'Olivos', '2', 'prueba', 'v', 142000, 48, 3, 2, 22, 4], [99000002, 'Ricardo Gutiérrez', '1450', '', '', 'Olivos', '13', 'prueba', 'v', 198000, 95, 4, 3, 64, 1],
    [99000003, 'España', '1520', '', '', 'Florida', '3', 'prueba', 'v', 385000, 210, 6, 4, 131, 1], [99000004, 'Av. Cabildo', '2450', '6', 'A', 'Belgrano', '2', 'prueba', 'a', 980000, 58, 3, 2, 9, 7],
    [99000005, 'Bonpland', '2230', '', '', 'Palermo', '31', 'a1', 'a', 650000, 30, 1, 0, 90, 5], [99000006, 'Av. Callao', '1066', '1', 'C', 'Recoleta', '2', 'a2', 'a', 1150000, 64, 3, 2, 15, 8],
    [99000007, 'Gascón', '520', '2', 'D', 'Palermo', '2', 'a1', 'v', 119000, 44, 2, 1, 33, 3], [99000008, 'Av. Maipú', '2480', '7', '', 'Olivos', '5', 'a2', 'v', 98000, 40, 1, 0, 61, 1],
    [99000009, 'Martín Haedo', '3310', '', '', 'Florida', '13', 'a3', 'v', 176000, 88, 4, 3, 40, 3], [99000010, 'Debenedetti', '880', '', '', 'La Lucila', '3', 'a5', 'v', 420000, 240, 6, 4, 75, 1], [99000011, 'Vélez Sarsfield', '4120', '1', 'A', 'Munro', '2', 'a3', 'v', 89000, 41, 2, 1, 12, 5]];
  var DUE = { 99000001: ['Marta Gómez', '11 5555 0101'], 99000002: ['Ernesto Vidal', '11 5555 0102'], 99000003: ['Familia Ocampo', '11 5555 0103'], 99000004: ['Lucía Ferro', '11 5555 0104'] };
  function nomDe(L, v) { return (L.filter(function (x) { return x[0] === String(v == null ? '' : v); })[0] || ['', ''])[1]; }
  function carDePro(p) {
    var z = ZON[p[5]], t = nomDe(X.TIPOS, p[6]), al = p[8] === 'a', amb = p[11] > 1 ? p[11] + ' ambientes' : '', o = { on: true, p: p[9], m: al ? '$' : 'U$S' }, no = { on: false, p: null, m: al ? 'U$S' : '$' };
    return { est: 2, tipo: p[6], ops: { v: al ? no : o, a: al ? o : no }, exp: p[6] === '3' || p[6] === '13' ? null : 95000 + p[10] * 900, apto: al ? '0' : '1', zona: { id: z[0], n: p[5], sub: z[1], reg: z[2] }, dir: { calle: p[1], nro: p[2], piso: p[3], depto: p[4] }, sup: { cub: p[10], semi: p[3] ? 4 : null, terr: p[6] === '3' ? Math.round(p[10] * 1.4) : null },
      amb: p[11], dor: p[12], ban: p[10] > 90 ? 2 : 1, toi: null, coc: p[10] > 60 ? 1 : null, pla: null, dpp: null, ant: { t: '1', n: 28 }, cond: 'Very good', situ: 'Empty', ori: '6', disp: p[3] ? '2' : '', tags: [5, 1, 3, 2, 12, 22, 28, 46], titulo: [t, amb].filter(Boolean).join(' ') + ' en ' + (al ? 'alquiler' : 'venta') + ' en ' + p[5],
      desc: t + (amb ? ' de ' + amb : '') + ' en ' + p[5] + ', luminoso y en muy buen estado.\n\nLiving comedor amplio, cocina equipada' + (p[12] ? ' y ' + p[12] + (p[12] === 1 ? ' dormitorio' : ' dormitorios') + ' con placard' : '') + '.\n\nA pocas cuadras del transporte. Aviso inventado, para practicar.', fotos: [0, 1, 2, 3].map(function (k) { return { id: 'f' + k, u: foto(p[0] + k) + '#' + p[0] + k, th: foto(p[0] + k), pl: 0 }; }), ase: p[7] };
  }
  /* la ficha como la entrega Tokko, a partir de lo que se carga en la plataforma */
  function ficha(c, tid, j0) {
    var d = c.dir || {}, o = c.ops || {}, s = c.sup || {}, z = c.zona || {}, a = c.ant || {}, cub = +s.cub || 0, semi = +s.semi || 0, des = +s.desc || 0, TN = {}, dir = X.carDir(c); X.TAGS.forEach(function (g) { g[2].forEach(function (x) { TN[x[0]] = x[1]; }); });
    function op(k, id, n) { var y = o[k] || {}; return y.on ? [{ operation_id: id, operation_type: n, prices: [{ currency: y.m === '$' ? 'ARS' : 'USD', price: +y.p || 0, period: 0, is_promotional: false }] }] : []; }
    var par = String(c.desc || '').split('\n').filter(Boolean).map(function (x) { return '<p>' + x.replace(/</g, '&lt;') + '</p>'; }).join('');
    return { id: +tid, reference_code: 'PRU' + String(tid).slice(-5), status: +c.est || 2, type: { id: +c.tipo || 2, name: X.tipoN(c.tipo) || 'Departamento' }, address: dir, real_address: dir, fake_address: X.carDirPub(c), floor: d.piso || '', apartment_door: d.depto || '', address_complement: d.compl || '', lot_number: d.lote || '', zonification: c.zonif || '',
      property_condition: c.cond ? nomDe(X.COND, c.cond) : '---', situation: c.situ ? nomDe(X.SITU, c.situ) : '---', orientation: c.ori ? nomDe(X.ORI, c.ori) : '---', disposition: c.disp ? nomDe(X.DISP, c.disp) : '---', credit_eligible: c.apto === '1' ? 'Apto crédito' : c.apto === '2' ? 'No elegible' : 'No especificado', operations: op('v', 1, 'Venta').concat(op('a', 2, 'Alquiler')),
      tags: (c.tags || []).map(function (t) { return { id: +t, name: TN[t] || (c.tagN || {})[t] || 'Otro', type: 1 }; }), publication_title: c.titulo || '', description: c.desc || '', description_only: par, rich_description: par, videos: (j0 || {}).videos || [], location: { id: +z.id || 25836, name: z.n || 'Olivos', full_location: ['Argentina'].concat(String(z.sub || '').split(', ').reverse(), [z.n]).join(' | ') },
      photos: (c.fotos || []).map(function (f, i) { var u = f.u || f.th || foto(i); return { image: u, thumb: f.th || u, original: u, is_blueprint: !!f.pl, is_front_cover: i === 0, order: i, description: null }; }), producer: { id: 1, name: ASE[c.ase] || '', email: c.ase + '@example.com' }, branch: { id: 1, name: 'Coldwell Banker Juntos' }, created_at: (j0 || {}).created_at || new Date().toISOString().slice(0, 19), deleted_at: new Date().toISOString().slice(0, 19), public_url: '',
      geo_lat: '-34.51', geo_long: '-58.49', internal_data: { internal_comments: c.nota || '', commission: '', property_owners: [] }, room_amount: +c.amb || 0, suite_amount: +c.dor || 0, bathroom_amount: +c.ban || 0, toilet_amount: +c.toi || 0, parking_lot_amount: +c.coc || 0, floors_amount: +c.pla || 0, appartments_per_floor: +c.dpp || 0, age: a.t === '1' ? +a.n || 1 : a.t === '-1' ? -1 : 0, expenses: +c.exp || 0,
      roofed_surface: cub.toFixed(2), semiroofed_surface: semi.toFixed(2), unroofed_surface: des.toFixed(2), total_surface: (+s.tot || cub + semi + des).toFixed(2), surface: (+s.terr || 0).toFixed(2), front_measure: (+s.fr || 0).toFixed(2), depth_measure: (+s.fo || 0).toFixed(2) };
  }
  /* la captación, como la deja la sincronización con Tokko */
  function capta(j, ase, prev) {
    var s = X.slim(j), ops = s.ops, pr = ((prev || {}).precios || []).slice(), ult = pr[pr.length - 1]; if (!ult || JSON.stringify(ult.ops) !== JSON.stringify(ops)) pr.push({ f: X.hoy(), ops: ops });
    return Object.assign({}, prev || {}, s, { prod: ASE[ase] || '', pmail: ase + '@example.com', ase: ase, primeraVez: (prev || {}).primeraVez || X.hoy(), ultimaVez: X.hoy(), alta: (prev || {}).alta || X.hoy(), precios: pr, antig: j.age > 0 ? j.age : null, estado: j.status === 4 ? 'baja' : 'activa', baja: j.status === 4 ? X.hoy() : '', lat: null, lng: null });
  }

  /* ---------- los datos ---------- */
  function semilla(real) {
    var S = {}, ini = D(-75), N = 0; function p(k, o) { S[k] = o; }
    /* asesores y candidatos */
    p('asesores/prueba', { nombre: ASE.prueba, ingreso: ini, split: SPL.prueba, activo: true, acceso: true, mail: 'prueba@example.com', tel: '11 5555 0100', iva: 'mono', candidatoId: 'prueba', dni: '30111222', nacimiento: '1990-' + D(12).slice(5), objetivos: (function (o) { o[anio] = 30000; o[anio + 1] = 45000; return o; })({}) });
    [['a1', D(-400)], ['a2', D(-900)], ['a3', D(-210)], ['a4', D(-32)], ['a5', D(-620)]].forEach(function (x, i) { p('asesores/' + x[0], { nombre: ASE[x[0]], ingreso: x[1], split: SPL[x[0]], activo: true, mail: x[0] + '@example.com', tel: '11 5555 02' + (10 + i), iva: i % 2 ? 'ri' : 'mono', candidatoId: x[0] === 'a4' ? 'a4' : '', nacimiento: '198' + i + '-' + D(20 + i * 40).slice(5), objetivos: (function (o) { o[anio] = [42000, 60000, 36000, 25000, 48000][i]; return o; })({}) }); });
    var F = [], FE = [], q; for (q = -45; q < 80; q++) if ([2, 4].indexOf(new Date(D(q) + 'T12:00:00').getDay()) >= 0 && X.turnos(D(q)).indexOf('t') >= 0) F.push(D(q));
    q = F.filter(function (f) { return f < hoy; }).length; FE = F.slice(Math.max(0, q - 5)).slice(0, 12);
    function hechas(L) { var o = {}; L.forEach(function (x) { var i = x.indexOf(':'); o['ob_' + x.slice(i + 1)] = FE[+x.slice(0, i) - 1]; }); return o; }
    var ob = hechas(['1:i1', '1:i2', '1:ac0', '1:en1', '1:i3', '2:ac1', '2:t1', '2:en2', '2:ob1', '2:ob2', '3:ac2', '3:tk1', '3:b2', '3:en3', '3:pp2', '4:ac3', '4:p4', '4:p6', '4:en4', '5:ac4', '5:acm', '5:en5']);
    p('candidatos/prueba', Object.assign({ nombre: ASE.prueba, estado: 'se-suma', responsable: 'Vero', email: 'prueba@example.com', telefono: '11 5555 0100', obInicio: FE[0], incorporadoEl: ini, creado: D(-100), obGrupo: 'g1' }, ob));
    p('candidatos/a4', Object.assign({ nombre: ASE.a4, estado: 'se-suma', responsable: 'Eri', email: 'a4@example.com', obInicio: FE[0], incorporadoEl: D(-32), creado: D(-60), obGrupo: 'g1' }, hechas(['1:i1', '1:i2', '1:ac0', '1:en1', '1:i3', '2:ac1', '2:t1', '2:en2', '3:ac2', '3:tk1', '3:en3', '5:en5'])));
    [['Julieta Márquez', 'coordinar', 'Referido Asesores', 2], ['Tomás Aguirre', 'agendada', 'Talentum', 3], ['Rocío Bianchi', 'realizada', 'Referido Coldwell', 1], ['Nicolás Prado', 'coordinar-ingreso', 'Talentum', 4], ['Valeria Soto', 'mas-adelante', 'Otro', 40], ['Iván Costa', 'descartado', 'Talentum', 0]].forEach(function (c, i) {
      p('candidatos/k' + i, Object.assign({ nombre: c[0], estado: c[1], origen: c[2], inmobiliaria: ['Re/Max', 'Independiente', 'Toribio'][i % 3], telefono: '11 5555 03' + (10 + i), email: 'candidato' + i + '@example.com', responsable: ['Eri', 'Vero', 'Rami'][i % 3], creado: I(-30 + i * 4), proximoContacto: c[3] ? D(c[3]) : '' }, c[1] === 'agendada' ? { entrevistas: [{ f: T(3, '11:00'), modo: 'presencial' }], entrevista: T(3, '11:00') } : {}, c[1] === 'descartado' ? { motivo: 'No es el momento' } : {}, /realizada|ingreso/.test(c[1]) ? { entrevistadoEl: I(-5) } : {}));
    });
    /* propiedades, con su ficha */
    PRO.forEach(function (x) {
      var j = ficha(carDePro(x), x[0], { created_at: T(-x[13]) + ':00' }), al = x[8] === 'a', o = [{ op: al ? 'Alquiler' : 'Venta', mon: al ? '$' : 'U$S', precio: x[9] }], pr = [{ f: D(-x[13]), ops: x[0] === 99000003 ? [{ op: 'Venta', mon: 'U$S', precio: 410000 }] : o }]; if (x[0] === 99000003) pr.push({ f: D(-40), ops: o });
      p('captaciones/tk' + x[0], Object.assign(capta(j, x[7], { precios: pr }), { alta: D(-x[13]), primeraVez: D(-x[13]) })); p('tkfichas/' + x[0], { ase: x[7], st: 2, t: I(0, '06:00'), j: JSON.stringify(j) });
    });
    /* una que ya vendió, para ver lo que le dejó */
    (function () { var x = [99000031, 'Zapiola', '2100', '1', '', 'Belgrano', '2', YO, 'v', 99000, 40, 2, 1, 170, 0], j = ficha(carDePro(x), x[0], { created_at: T(-170) + ':00' }); j.status = 4; p('captaciones/tk' + x[0], Object.assign(capta(j, YO, { precios: [{ f: D(-170), ops: [{ op: 'Venta', mon: 'U$S', precio: 99000 }] }] }), { alta: D(-170), primeraVez: D(-170), estado: 'baja', baja: D(-49) })); })();
    var E = {}; PRO.forEach(function (x, i) { var v = Math.round(x[13] * (6 + x[14] * 4)); E[x[0]] = { z: { e: v * 11, v: v, i: Math.round(x[14] * x[13] / 14), f: i % 4, w: Math.round(x[14] * x[13] / 25), s: 1, pf: ['Bajo', 'Medio', 'Alto'][Math.min(2, Math.floor(x[14] / 3))], sv: 240 + i * 20, si: 8 }, m: { v: Math.round(v * 0.7), i: Math.round(x[14] * x[13] / 30), w: Math.round(x[14] * x[13] / 30) } }; });
    /* avisos destacados: uno por terminar, uno pedido y uno que solo figura en Tokko */
    [99000003, 99000005, 99000010].forEach(function (t) { E[t].z.n = 'Super Destacado'; }); function des(k, t, ase, est, x) { var y = PRO.filter(function (z) { return z[0] === t; })[0]; p('destacados/' + k, Object.assign({ ase: ase, aseNom: ASE[ase], tid: t, prop: X.carDir(carDePro(y)).split(',')[0], tipo: 'nuevo', p: 'z', n: 'super', ref: '', deTid: null, deProp: '', nota: '', estado: est, creado: I(-27), por: ASE[ase] }, x)); }
    des('d1', 99000003, YO, 'activo', { desde: D(-26), hasta: D(4), respT: I(-26), respPor: 'Vero', movs: [] }); des('d2', 99000005, 'a1', 'activo', { desde: D(-9), hasta: D(21), respT: I(-9), respPor: 'Vero', movs: [] }); des('d3', 99000009, 'a3', 'pendiente', { n: 'dest', creado: I(0, '08:40'), nota: 'El dueño quiere darle un empujón antes de las fiestas.' });
    p('tkdatos/stats', { t: I(-1, '14:20'), por: 'Modo prueba', j: JSON.stringify(E) }); p('tkdatos/estados', { t: I(0, '06:00'), j: JSON.stringify(PRO.reduce(function (m, x) { m[x[0]] = 2; return m; }, {})) });
    /* consultas */
    var NOM = ['Virginia Robles', 'Damián Ibarra', 'Alejandra Núñez', 'Sofía Peralta', 'Lucas Bustos', 'Fernando Lago', 'Mercedes Quiroga', 'Laura Benítez', 'Iván Barrios', 'Juan Manuel Vera', 'Paula Godoy', 'Esteban Luna'], POR = ['Zonaprop', 'Mercadolibre', 'Argenprop', 'Zonaprop', 'Proppit'], C = {};
    var MEN = ['Hola, ¿sigue disponible? Me gustaría coordinar una visita.', '¿Es apta crédito? Gracias.', 'Buenas tardes, quisiera saber las expensas.', '¿Aceptan permuta por un departamento más chico?', 'Me interesa. ¿Puedo verla el sábado?'];
    function cons(x, f, msg, quien) {
      N++; var id = String(88000000 + N), k = f.slice(0, 7) + '_' + x[7], pt = POR[Math.floor(azar() * POR.length)], c = C[k] = C[k] || { ase: x[7], mes: f.slice(0, 7), t: new Date().toISOString(), i: {}, ex: {} }, dir = X.carDir(carDePro(x));
      c.i[id] = JSON.stringify({ n: quien || NOM[Math.floor(azar() * NOM.length)], t: '+549115555' + String(1000 + N), m: azar() < 0.6 ? 'persona' + N + '@example.com' : '', f: f, p: [pt], st: 'Pendiente contactar', ag: ASE[x[7]], op: x[8] === 'a' ? 'Alquiler' : 'Venta', ty: nomDe(X.TIPOS, x[6]), z: x[5], tid: x[0], d: dir });
      if (msg) c.ex[String(77000000 + N)] = JSON.stringify({ c: id, p: x[0], d: dir, f: f, m: msg, o: pt });
    }
    for (var d = 84; d >= 1; d--) PRO.forEach(function (x) { if (x[13] < d) return; var q = x[14] / 10, n = Math.floor(q) + (azar() < q % 1 ? 1 : 0); while (n--) cons(x, D(-d) + 'T' + String(9 + Math.floor(azar() * 12)).padStart(2, '0') + ':' + String(10 + Math.floor(azar() * 49)), azar() < 0.3 ? MEN[Math.floor(azar() * MEN.length)] : ''); });
    cons(PRO[3], loc(35 * 6e4), MEN[0], 'Paula Godoy'); cons(PRO[0], loc(140 * 6e4), MEN[1], 'Damián Ibarra'); cons(PRO[1], loc(19 * 36e5), '', 'Mercedes Quiroga');
    Object.keys(C).forEach(function (k) { p('consultas/' + k, C[k]); });
    p('llamados/l1', { f: T(-1, '11:40'), tipo: 'llamo', q: 'prop', n: 'Graciela Montes', tel: '11 5555 0401', d: 'Rawson 2100 · Piso 3 B', tid: 99000001, msg: 'Quiere verla el fin de semana.', ase: YO, gua: '', por: 'Conie', s: '' });
    p('llamados/l2', { f: T(-3, '16:05'), tipo: 'vino', q: 'vende', n: 'Alberto Sosa', tel: '11 5555 0402', d: 'Paraná 1800', tid: 0, msg: 'Quiere tasar su casa.', ase: 'a3', gua: '', por: 'Conie', s: '' });
    /* reservas */
    function lado(a, pct, inm) { return { nos: !!a, ase: a || '', pct: pct, inmob: inm || '' }; }
    function pago(m, mon, f, est) { return { id: 'p' + (++N), tipo: 'reserva', monto: m, moneda: mon, fecha: f, medio: 'efectivo', estado: est || 'oficina' }; }
    var PER = { v: [{ n: 'Nora Castillo', dni: '23456789', cuit: '27234567891', nac: 'argentina', fn: '1972-09-02', ec: 'casado/a en primeras nupcias', dom: 'Av. Libertador 2300, Olivos', m: 'nora@example.com', t: '11 5555 0501' }], c: [{ n: 'Julián Pérez', dni: '12345678', cuit: '20123456786', nac: 'argentino', fn: '1980-05-14', ec: 'soltero/a', dom: 'Calle de Ejemplo 1234, Olivos', m: 'julian@example.com', t: '11 5555 0502' }] };
    p('reservas/r1', { estado: 'aceptada', operacion: 'venta', pago: 'Escritura', propiedad: 'Av. Libertador 2300 Piso 4 Departamento A', localidad: 'Olivos', juris: 'PBA', precio: 185000, precioMon: 'U$S', fecha: D(-16), estadoEl: I(-14), fechaFirma: lab(9), asesorIds: [YO], punta: 'ambas', lados: { v: lado(YO, 0.03), c: lado(YO, 0.04) }, pagos: [pago(5000, 'U$S', D(-16))], partes: PER, docs: { proforma: 'Pedida' }, creado: I(-16) });
    p('reservas/r2', { estado: 'pendiente', operacion: 'venta', pago: 'Boleto', propiedad: 'Ricardo Gutiérrez 1450', localidad: 'Olivos', juris: 'PBA', precio: 190000, precioMon: 'U$S', fecha: D(-1), vence: D(5), fechaFirma: lab(35), asesorIds: [YO], punta: 'vendedor', lados: { v: lado(YO, 0.03), c: Object.assign(lado('', 0.04, 'Inmobiliaria del Norte'), { pctOtra: 0.02 }) }, pagos: [pago(3000, 'U$S', D(-1), 'asesor')], tokko: { id: 99000002 }, creado: I(-1) });
    p('reservas/r3', { estado: 'aceptada', operacion: 'alquiler', propiedad: 'Av. Cabildo 1800 Piso 2 Departamento F', localidad: 'Belgrano', juris: 'CABA', precio: 21600000, precioMon: '$', cot: 1535, alqMes: 900000, meses: 24, fecha: D(-8), estadoEl: I(-7), fechaFirma: lab(4), asesorIds: [YO], punta: 'ambas', lados: { v: lado(YO, 0.0415), c: lado(YO, 0.0415) }, pagos: [pago(300000, '$', D(-8))], creado: I(-8) });
    p('reservas/r4', { estado: 'aceptada', operacion: 'venta', propiedad: 'Av. Maipú 1200 Piso 5', localidad: 'Olivos', juris: 'PBA', precio: 210000, precioMon: 'U$S', fecha: D(-22), estadoEl: I(-20), fechaFirma: lab(14), asesorIds: ['a1', 'a3'], punta: 'ambas', lados: { v: lado('a1', 0.03), c: lado('a3', 0.04) }, pagos: [pago(6000, 'U$S', D(-22), 'banco')], creado: I(-22) });
    p('reservas/r5', { estado: 'pendiente', operacion: 'venta', propiedad: 'Debenedetti 880', localidad: 'La Lucila', juris: 'PBA', precio: 400000, precioMon: 'U$S', fecha: D(-2), vence: D(3), fechaFirma: lab(45), asesorIds: ['a5'], punta: 'vendedor', lados: { v: lado('a5', 0.03), c: Object.assign(lado('', 0.04, 'Propiedades del Río'), { pctOtra: 0.02 }) }, pagos: [pago(8000, 'U$S', D(-2))], tokko: { id: 99000010 }, creado: I(-2) });
    p('reservas/r6', { estado: 'caida', operacion: 'venta', propiedad: 'Gascón 520 Piso 2 Departamento D', localidad: 'Palermo', juris: 'CABA', precio: 112000, precioMon: 'U$S', fecha: D(-40), estadoEl: I(-30), motivoBaja: 'El comprador no quiso avanzar', asesorIds: ['a1'], punta: 'vendedor', lados: { v: lado('a1', 0.03), c: lado('', 0.04, 'Inmobiliaria del Norte') }, pagos: [pago(2000, 'U$S', D(-40), 'entregado')], creado: I(-40) });
    /* cierres: días, dirección, zona, jurisdicción, operación, valor, puntas, quiénes, liquidado */
    [[18, 'Juan B. Alberdi 1350', 'Olivos', 'PBA', 'venta', 128000, 'ambas', [[YO, 1]], 0], [49, 'Zapiola 2100 Piso 1', 'Belgrano', 'CABA', 'venta', 96000, 'vendedor', [[YO, 1]], 1], [10, 'Corrientes 510', 'Olivos', 'PBA', 'venta', 150000, 'ambas', [['a2', 1]], 0], [27, 'Uriarte 1900', 'Palermo', 'CABA', 'venta', 175000, 'comprador', [['a1', 1]], 1], [44, 'Monteverde 3200', 'Olivos', 'PBA', 'venta', 230000, 'ambas', [['a2', 0.5], ['a5', 0.5]], 1], [73, 'Roca 1100', 'Florida', 'PBA', 'venta', 142000, 'vendedor', [['a3', 1]], 1],
      [96, 'Juramento 2900', 'Belgrano', 'CABA', 'venta', 310000, 'comprador', [['a2', 1]], 1], [118, 'Hipólito Yrigoyen 900', 'Florida', 'PBA', 'venta', 118000, 'ambas', [['a5', 1]], 1], [150, 'Arenales 2400', 'Recoleta', 'CABA', 'venta', 265000, 'vendedor', [['a1', 1]], 1], [185, 'Las Heras 1700', 'La Lucila', 'PBA', 'venta', 350000, 'ambas', [['a2', 1]], 1], [220, 'Mitre 640', 'Munro', 'PBA', 'venta', 84000, 'ambas', [['a5', 1]], 1], [262, 'Costa Rica 4500', 'Palermo', 'CABA', 'venta', 155000, 'vendedor', [['a1', 1]], 1]].forEach(function (c, i) {
      var f = D(-c[0]); p('cierres/c' + i, X.calc({ fecha: f, fechaReserva: D(-c[0] - 38), operacion: c[4], puntas: c[6], compartida: 'no', direccion: c[1], localidad: c[2], juris: c[3], moneda: 'U$S', valor: c[5], pctVend: 0.03, pctComp: 0.04, asesores: c[7].map(function (a) { return { id: a[0], parte: a[1], split: SPL[a[0]] }; }), anio: +f.slice(0, 4), mes: +f.slice(5, 7), liquidado: !!c[8], liquidadoEl: c[8] ? D(-c[0] + 3) : '', facturado: !!c[8], bluesoft: c[8] ? { t: D(-c[0] + 2), por: 'Andrea' } : null, creado: I(-c[0]) }));
    });
    [['liquidacion', -46, 'U$S', 1296, 'Zapiola 2100 Piso 1 · comisión U$S 1.296', 'c1'], ['pago-of', -46, 'U$S', 1296, 'Pago de la liquidación · Zapiola 2100 Piso 1', 'c1'], ['fotos', -20, '$', 45000, 'Rawson 2100'], ['superdestacado', -26, '$', 58000, 'España 1520'], ['otro-cargo', -14, '$', 22000, 'Cartel'], ['pago-as', -5, '$', 45000, 'Transferencia']].forEach(function (m, i) { p('movimientos/m' + i, Object.assign({ asesorId: YO, concepto: m[0], fecha: D(m[1]), moneda: m[2], monto: m[3], detalle: m[4], creado: I(m[1]) }, m[5] ? { cierreId: m[5] } : {})); });
    /* guardias: unas tomadas y otras libres */
    [[1, 'm', 'a1'], [1, 't', 'a2'], [2, 'm', 'a3'], [2, 't', YO], [4, 'm', 'a5'], [5, 'm', 'a2'], [5, 't', 'a1'], [8, 'm', 'a3']].forEach(function (g) { var f = habil(g[0], g[1]); p('guardias/' + f + '_' + g[1], { fecha: f, turno: g[1], aseId: g[2], nombre: ASE[g[2]], creado: I(-4) }); });
    /* lo que anota el asesor */
    p('dia/' + YO, { ase: YO, t: I(-2), vto: { 99000001: D(68), 99000003: D(13) }, inf: { 99000002: { f: D(-6) } } });
    p('propis/' + YO, { ase: YO, j: JSON.stringify(Object.keys(DUE).reduce(function (m, k) { m[k] = { n: DUE[k][0], t: DUE[k][1], m: '' }; return m; }, {})) });
    [['visita', -2, { hora: '17:00', prop: 'Rawson 2100 · Piso 3 B', tid: 99000001, quien: 'Sofía Peralta', tel: '11 5555 0601', res: 'int', conf: '' }], ['visita', -9, { hora: '11:30', prop: 'Rawson 2100 · Piso 3 B', tid: 99000001, quien: 'Lucas Bustos', tel: '11 5555 0602', res: 'caro', conf: '' }], ['visita', 1, { hora: '16:30', prop: 'Ricardo Gutiérrez 1450', tid: 99000002, quien: 'Paula Godoy', tel: '11 5555 0603', res: 'pend', conf: '' }],
      ['busqueda', -11, { quien: 'Esteban Luna', tel: '11 5555 0604', op: 'compra', tprop: 'Depto', zona: 'Olivos, Florida', amb: '3 amb.', pres: 150000, presMon: 'U$S', estado: 'activa', etapa: 'enviando', proximo: D(1) }], ['cac', -1, { quien: 'Marta Gómez', con: 'prop' }], ['cac', -4, { quien: 'Ernesto Vidal', con: 'prop' }]].forEach(function (a, i) { p('actividad/v' + i, Object.assign({ tipo: a[0], ase: YO, fecha: D(a[1]), creado: I(Math.min(a[1], 0)), creadoPor: ASE.prueba }, a[2])); });
    p('prelistings/p1', { ase: YO, fecha: D(-13), dir: 'Paraná 2140', loc: 'Olivos', propietario: 'Elena Ruiz', tel: '11 5555 0701', resultado: 'seg', valor: 130000, valMon: 'U$S', pide: 150000, pideMon: 'U$S', proximo: D(0) });
    p('tasaciones/t1', { ase: YO, creado: I(-13), creadoPor: ASE.prueba, cfg: {}, cliente: 'Elena Ruiz', s: { dir: 'Paraná 2140', loc: 'Olivos', tipo: 'Departamento', amb: 3, m2c: 62, m2t: 70 }, comps: [['Rawson 2300', 140000, 60, 64, 'publicada'], ['Salta 2200', 150000, 63, 70, 'publicada'], ['Ugarte 1900', 128000, 58, 60, 'vendida'], ['Corrientes 740', 137000, 61, 66, 'vendida'], ['Catamarca 1980', 146000, 64, 72, 'publicada']].map(function (c, i) { return { id: 'c' + i, src: 'texto', incl: true, aj: 0, dir: c[0], loc: 'Olivos', tipo: 'Departamento', amb: 3, precio: c[1], mon: 'U$S', m2c: c[2], m2t: c[3], estado: c[4], fotos: [foto(i)] }; }) });
    p('negocio/' + YO, { ase: YO, onb: { ac2: I(-30) }, horasSem: 40, semanas: 46, gastos: 250000, gastosMon: '$', deseado: 24000, deseadoMon: 'U$S', cacSem: 5, conSem: 25, inv: { p: { 99000001: JSON.stringify({ g: [{ i: 'g1', c: 'cartel', m: 38000, mon: '$', f: D(-52), n: '' }, { i: 'g2', c: 'redes', m: 25, mon: 'U$S', f: D(-12), n: 'Instagram, una semana' }], h: [{ i: 'h1', q: 'Reunión con el propietario por el precio', m: 90, f: D(-9) }], x: {} }), 99000031: JSON.stringify({ g: [{ i: 'g3', c: 'cartel', m: 34000, mon: '$', f: D(-165), n: '' }], h: [{ i: 'h2', q: 'Fotos y video', m: 120, f: D(-168) }], x: { tas: 180, vis: 540 } }) } } });
    /* la base de relaciones: gente inventada, con distintas historias para que se vea cómo trabaja */
    (function () {
      var C = {}, n = 0, K = {}; function dm(k) { return D(k).slice(5); } function me(k) { return D(k).slice(0, 7); }
      function c(nom, ce, g, z, h, x) { var id = 'm' + (++n); C[id] = JSON.stringify(Object.assign({ n: nom, t: '11 5555 7' + String(100 + n), c: ce, g: g, z: z, f: D(-70), h: (h || []).map(function (q) { return [T(q[0], '11:' + (10 + n % 45)), q[1]].concat(q[2] ? [q[2]] : []); }) }, x || {})); K[nom] = id; }
      c('Marta Pereyra', 'ce', 'cli', 'Olivos', [[-95, 'h'], [-33, 'h', 'La hija busca un 2 ambientes en Florida']], { cu: '1964-' + dm(0), an: (anio - 2) + '-' + dm(9), at: 'Rawson 1840', no: 'Le compró el departamento a la hija. Juega al bridge los jueves.', e: ['recomienda'], pf: 'Docente jubilada', hi: 'm', he: ['g'], vi: 'd' });
      c('Joaquín Ledesma', 'ce', 'ami', 'Martínez', [[-40, 'h', 'Quiere mudarse a una casa cuando nazca el bebé']], { p: D(0), pm: 'ver si ya vendió el auto y arranca con la casa', q: ['c'], cu: '1988-' + dm(41), pf: 'Contador', vi: 'a', vc: me(190), e: ['River'] });
      c('Silvina Roca', 'ce', 'fam', 'Olivos', [[-36, 'h']], { cu: '1979-' + dm(6), a: 'Sil', pf: 'Psicóloga', hi: 'm', he: ['a'], vi: 'd', fx: [['0000-' + dm(0), 'Aniversario de casados']] }); c('Hernán Quiroga', 'ce', 'cli', 'Florida', [[-12, 'h', 'Me pasó a la hermana, que alquila en marzo'], [-12, 'd']], { an: (anio - 1) + '-' + dm(17), at: 'Warnes 1720', q: ['i'], e: ['inversor', 'recomienda', 'Golf'], pf: 'Empresario', hi: 'p', he: ['g'], vi: 'd' });
      c('Lucía Sotelo', 'ce', 'ami', 'Belgrano', [[-3, 'v', 'Café en Maipú']], { cu: '1986-' + dm(120), pf: 'Arquitecta', vi: 'a', vc: me(260), e: ['Tenis'] }); c('Ricardo Peralta', 'ce', 'cli', 'La Lucila', [[-58, 'h']], { an: (anio - 3) + '-' + dm(-1), at: 'Debenedetti 640', d: 'Debenedetti 640', q: ['v'], pf: 'Ingeniero', hi: 'p', he: ['g'], vi: 'd' });
      c('Nora Bianchi', 'ce', 'fam', 'Munro', [[-21, 'h']], { cu: '1957-' + dm(19), pf: 'Jubilada', hi: 'm', he: ['g'] }); c('Tomás Villar', 'ce', 'tra', 'Palermo', [[-29, 'h', 'Cambió de trabajo, gana mejor']], { e: ['ex compañeros', 'Running'], pf: 'Programador', vi: 'a', vc: me(400) }); c('Gabriela Montero', 'ce', 'vec', 'Olivos', [[-8, 'w']], { rf: 'm1', o: 'rec', q: ['a'], pf: 'Kinesióloga', hi: 'm', he: ['c'] });
      c('Federico Lanús', 'co', 'tra', 'Vicente López', [[-75, 'h']], { e: ['ex compañeros'], q: ['i'], pf: 'Abogado', hi: 'p', he: ['c'] }); c('Carolina Ibáñez', 'co', 'clu', 'Olivos', [[-20, 'h']], { e: ['colegio'], cu: '1984-' + dm(3), pf: 'Médica pediatra', hi: 'm', he: ['c'], vi: 'd' }); c('Marcelo Rivas', 'co', 'vec', 'Olivos', [[-64, 'w']], { d: 'Ugarte 2210', q: ['v'], pf: 'Tiene una librería', vi: 'd' }); c('Patricia Domenech', 'co', 'vec', 'Olivos', [], { d: 'Ugarte 2280', pf: 'Maestra', hi: 'm', he: ['a'], vi: 'd' });
      c('Jorge Aranda', 'co', 'enc', 'Olivos', [[-15, 'h', 'Avisó que se vacía el 4° B']], { no: 'Encargado de Maipú 2400. Está de 8 a 12.', e: ['encargados'], pf: 'Encargado' }); c('Verónica Salinas', 'co', 'clu', 'Florida', [[-10, 'c', 'Pedir recomendados']], { e: ['colegio', 'Tenis'], pf: 'Médica', hi: 'm', he: ['c'] }); c('Diego Funes', 'co', 'tra', 'Belgrano', [], { e: ['ex compañeros'], pf: 'Músico', vi: 'a', vc: me(62) }); c('Paula Arrieta', 'co', 'cli', 'Palermo', [[-48, 'h'], [-10, 'c', 'Pedir recomendados']], { an: (anio - 1) + '-' + dm(64), at: 'Gascón 620', pf: 'Diseñadora gráfica', vi: 'd', e: ['Perro'] });
      c('Eduardo Miranda', 'co', 'pro', 'Olivos', [[-90, 'h', 'Vende cuando salga la sucesión']], { d: 'Corrientes 410', q: ['v'], p: D(12), pm: 'preguntar por la sucesión', pf: 'Abogado' }); c('Ana Laura Cuenca', 'co', 'ami', 'San Isidro', [[-9, 'c', 'Pedir recomendados'], [-8, 'r', 'La hermana busca alquilar']], { cu: '1991-' + dm(26), pf: 'Nutricionista' }); c('Sergio Valdez', 'co', 'enc', 'Florida', [], { no: 'Tiene la ferretería de San Martín al 2100', e: ['comercios'], pf: 'Comercio propio' });
      c('Claudia Nieto', 'co', 'vec', 'Munro', [[-61, 's'], [-59, 's']]); c('Guillermo Paz', 'co', 'col', 'Vicente López', [[-26, 'h']]); c('Romina Acuña', 'co', 'bus', 'Olivos', [[-34, 'h']], { q: ['c'], rf: 'm4', o: 'rec', pf: 'Enfermera', vi: 'a', vc: me(130) }); c('Esteban Luna', 'co', 'bus', 'Florida', [], { t: '11 5555 0604', q: ['c'], o: 'opo' });
      c('Mariano Cortés', 'le', 'bus', 'Olivos', [], { q: ['c'], o: 'con' }); c('Liliana Prieto', 'le', 'vec', 'La Lucila', [[-130, 'w']], { d: 'Rosales 2600' }); c('Oscar Menéndez', 'le', 'vec', 'Olivos', []); c('Teresa Galván', 'le', 'clu', 'Martínez', [[-40, 'c', 'Lo que se vendió en su zona']]); c('Pablo Escudero', 'le', 'tra', 'Belgrano', []); c('Inés Robledo', 'le', 'vec', 'Florida', [[-44, 'x']], { x: 1 });
      c('Damián Ferreyra', '', '', '', [], { o: 'tel', f: D(-1) }); c('Sandra Ojeda', '', '', '', [], { o: 'tel', f: D(-1) }); c('Walter Ríos', '', '', '', [], { o: 'tel', f: D(-1) });
      p('relaciones/' + YO + '/contactos/b0', { c: C, t: I(-1) });
      function S(L, cod, d) { return L.reduce(function (o, x) { o[K[x]] = cod + T(d, '18:20'); return o; }, {}); }
      p('relaciones/' + YO + '/campanas/k1', { n: 'Pedir recomendados', tx: 'Hola {nombre}, ¿cómo estás? Estoy sumando clientes nuevos y me sirve mucho que me recomienden. ¿Conocés a alguien que esté pensando en vender, comprar o alquilar? Pasame el dato y yo lo llamo.', f: I(-10), d: D(-10), L: ['Verónica Salinas', 'Paula Arrieta', 'Ana Laura Cuenca', 'Marcelo Rivas', 'Guillermo Paz', 'Carolina Ibáñez', 'Federico Lanús'].map(function (x) { return K[x]; }), S: Object.assign(S(['Verónica Salinas', 'Paula Arrieta'], 's', -10), S(['Ana Laura Cuenca'], 'r', -8)), of: '', pres: true, t: I(-8) });
      p('relaciones/' + YO, { ase: YO, t: I(-1), fil: [{ n: 'Vecinos de Olivos', f: { q: '', c: [], g: ['vec'], z: ['olivos'], e: [], i: [], u: '', cu: '', x: '' } }] });
      /* los números de los demás, como los ve la oficina */
      [['a1', 86, 22, 40, 24, 52, 4, 41, 9], ['a2', 143, 31, 70, 42, 101, 6, 60, 14], ['a3', 38, 9, 20, 9, 11, 1, 0, 0], ['a5', 61, 12, 30, 19, 20, 2, 25, 3]].forEach(function (x) { var h = {}; for (var i = 0; i < 28; i++) if (i % 7 < 5 && x[6]) h[D(-i)] = 1 + (i * x[1]) % x[6]; p('negocio/' + x[0], { ase: x[0], base: JSON.stringify({ n: x[1], ce: x[2], co: x[3], le: x[4], ct: x[1] - 4, dia: x[5], rf: 2, h: h, k: [x[7], x[8]], of: x[0] === 'a1' ? { ofe1: [41, 9] } : {}, u: D(x[0] === 'a3' ? -9 : 0) }) }); });
    })();
    /* propiedades nuevas en camino */
    function nueva(k, ase, est, x) { var z = ZON[x.z]; p('cargas/' + k, Object.assign({ ase: ase, estado: est, creado: I(-2), actualizado: I(-1), creadoPor: ASE[ase], ops: { v: { on: true, p: x.p, m: 'U$S' }, a: { on: false, p: null, m: '$' } }, tipo: x.t, dir: x.d, zona: { id: z[0], n: x.z, sub: z[1], reg: z[2] }, sup: x.s, amb: x.a, dor: x.a - 1, ban: 1, tags: [5, 1, 3, 2, 12, 22], ant: { t: '1', n: 20 }, titulo: x.n, desc: x.n + ', muy luminoso.\n\nAviso inventado, para practicar.', fotos: [1, 2, 3].map(function (i) { return { id: 'x' + k + i, u: foto(i + 1) + '#' + k + i, th: foto(i + 1) }; }), docs: (x.h || []).map(function (h, i) { p('cararch/d' + k + i + '_0', { car: k, ase: ase, d: hoja(h[1]), i: 0, n: 1, t: I(-1) }); return { id: 'd' + k + i, n: 1, t: h[0], nom: h[1] + '.svg', kb: 3 }; }), prop: { n: 'Rubén Acosta', t: '11 5555 0801', m: '' }, comis: '3% + IVA', excl: 'si', obs: [] }, x.x || {})); }
    /* lo que se leyó de los papeles */
    var AC = { n: 'Rubén Darío Acosta', dni: '14222333', cuit: '20142223334', nac: 'argentino', fn: '1961-05-14', dom: 'Calle de Ejemplo 860, Olivos' }, MP = { n: 'Marta Pereyra', dni: '16333444', nac: 'argentina' }, LD = { t: I(-1), tipo: 'dni', per: [AC] };
    function LT(dir, sup, uf) { var o = { t: I(-1), tipo: 'titulo', per: [{ n: AC.n, dni: AC.dni, nac: 'argentino' }, MP], inm: { dir: dir, circunscripcion: 'III', seccion: 'B', manzana: '45', parcela: '12a', partida: '110-023456', matricula: '33.456' }, sup: sup, esc: { num: '125', f: D(-3200) } }; if (uf) o.inm.unidad = uf; return o; }
    /* los papeles de una que ya está publicada */
    (function (t) { var d = [['aut', 'Autorización de venta'], ['tit', 'Título'], ['dni', 'DNI']].map(function (h, i) { p('cararch/dl' + i + '_0', { car: 'tk' + t, ase: YO, d: hoja(h[1]), i: 0, n: 1, t: I(-60) }); return { id: 'dl' + i, n: 1, t: h[0], nom: h[1] + '.svg', kb: 3, f: I(-60), por: ASE.prueba }; }), P = Object.assign({}, AC, { n: DUE[t][0], t: DUE[t][1] }), x = LT('Rawson 2100', { cub: 58 }, 'UF 8'); x.per = [{ n: P.n, dni: P.dni }]; p('legajos/tk' + t, { tid: t, dir: 'Rawson 2100 - Piso 3 B', ase: YO, docs: d, lec: { dl1: x, dl2: { t: I(-60), tipo: 'dni', per: [P] } }, tit: [P], esc: { circunscripcion: 'III', seccion: 'B', manzana: '45', parcela: '12a', partida: '110-023456', matricula: '33.456', unidad: 'UF 8' }, u: I(-60), por: ASE.prueba }); })(99000001);
    var TI = ['tit', 'Título'], DN = ['dni', 'DNI']; nueva('g1', YO, 'borrador', { z: 'Olivos', t: '2', p: 121000, d: { calle: 'Salta', nro: '2250', piso: '2', depto: 'C' }, s: { cub: 45, semi: 3 }, a: 2, n: 'Departamento 2 ambientes en venta en Olivos' });
    nueva('g2', YO, 'observada', { z: 'Florida', t: '13', p: 169000, d: { calle: 'Warnes', nro: '1840', piso: '', depto: '' }, s: { cub: 82, terr: 90 }, a: 4, n: 'PH 4 ambientes en venta en Florida', h: [TI, DN], x: { lec: { dg20: LT('Warnes 1840', { cub: 78.4, semi: 6, terr: 90 }, 'UF 2'), dg21: LD }, obs: [{ t: I(-1), por: 'Eri', x: 'Falta la autorización firmada y una foto del frente.' }] } });
    nueva('g3', 'a3', 'revision', { z: 'Munro', t: '3', p: 235000, d: { calle: 'Armenia', nro: '2870', piso: '', depto: '' }, s: { cub: 140, terr: 210 }, a: 5, n: 'Casa 5 ambientes en venta en Munro', h: [['aut', 'Autorización de venta'], TI, DN], x: { envT: I(-1), lec: { dg30: { t: I(-1), tipo: 'autorizacion', aut: { fir: 1, quien: ['Rubén Darío Acosta'], f: D(-4), vto: D(86), hon: '3% + IVA', excl: 'si' } }, dg31: LT('Armenia 2870', { cub: 138, terr: 210 }, ''), dg32: LD } } });
    /* oficina */
    p('planes/induccion', { v: 1, grupos: [{ id: 'g1', nombre: 'Grupo de prueba', fechas: FE, dias: [2, 4], desde: '15:00', hasta: '18:00' }], links: {} });
    ['Eri', 'Vero', 'Rami'].forEach(function (n) { p('equipo/' + n, { email: n.toLowerCase() + '@example.com' }); });
    var G = { inmobiliarias: [{ n: 'Inmobiliaria del Norte', comp: 2 }, { n: 'Propiedades del Río', comp: 2 }, { n: 'Casa Central', comp: 0 }] }; if (real) Object.keys(real).forEach(function (k) { if (/^(inmobiliarias|estac|razon|domicilio|pie|legal|cot|pctVend|pctComp|costos|feriados|resena)$/.test(k)) G[k] = real[k]; }); G.costos = Object.assign({ destacado: { monto: 32000, moneda: '$' }, superdestacado: { monto: 58000, moneda: '$' } }, G.costos || {});
    p('ajustes/inmob', { lista: G.inmobiliarias, t: new Date().toISOString() });
    p('ajustes/gestion', Object.assign(G, { iibbMig: true, fixIrigoyen: 1, tokkoKey: 'prueba', tokkoT: new Date().toISOString(), tokkoN: PRO.length, cargaAse: true, docAse: true, desAse: true, relAse: true, invAse: true, relK: [{ id: 'ofe1', n: 'Tasaciones de verano', tx: 'Hola {nombre}, ¿cómo estás? En enero la oficina hace tasaciones sin cargo. {dato} Si querés saber cuánto vale la tuya, te reservo un turno.', c: ['ce', 'co'], g: [], h: D(20), f: I(-3), por: 'Vero' }], tkRob: { on: 1, modo: 'todo', u: 'usuario de prueba', t: new Date().toISOString() }, ultimoRespaldo: hoy, pruV: VER, pruF: hoy }));
    return S;
  }
  async function enTandas(L, n, f) { for (var i = 0; i < L.length; i += n) await Promise.all(L.slice(i, i + n).map(f)); }
  async function limpia() {
    for (var i = 0; i < COLS.length; i += 6) await Promise.all(COLS.slice(i, i + 6).map(async function (c) { 
      var s = await db.collection(c).get(), L = s.docs.map(function (d) { return d.id; });
      if (c === 'candidatos') await enTandas(L, 10, async function (id) { var n = await ref(c, id).collection('notas').get(); await Promise.all(n.docs.map(function (d) { return ref(c, id).collection('notas').doc(d.id).delete(); })); });
      await enTandas(L, 25, function (id) { return ref(c, id).delete(); });
    }));
  }
  async function siembra() {
    var real = null; try { real = await X.real('ajustes', 'gestion'); var ri = await X.real('ajustes', 'inmob'); if (ri && Array.isArray(ri.lista) && ri.lista.length) real = Object.assign({}, real, { inmobiliarias: ri.lista }); } catch (e) {}
    var S = semilla(real), K = Object.keys(S).filter(function (k) { return k !== 'ajustes/gestion'; });
    await enTandas(K, 20, function (k) { var i = k.lastIndexOf('/'); return ref(k.slice(0, i), k.slice(i + 1)).set(JSON.parse(JSON.stringify(S[k]))); });
    await ref('ajustes', 'gestion').set(JSON.parse(JSON.stringify(S['ajustes/gestion'])));   /* va último: si se corta a la mitad, la próxima vez se arma de nuevo */
  }

  /* ---------- lo que hace Tokko: lo aprobado aparece publicado ---------- */
  var EN = {};
  async function pasa(c) {
    if (EN[c.id] || (c.pasa && c.pasa.q !== Q && Date.now() - new Date(c.pasa.t || 0) < 25000)) return; EN[c.id] = 1; var R = ref('cargas', c.id);
    try {
      await espera(1500 + Math.random() * 900); await R.set({ pasa: { k: 'robot', t: new Date().toISOString(), p: c.ed ? 'Guardando los cambios' : 'Creando la ficha', q: Q } }, { merge: true }); await espera(3000);
      var s = await R.get(), d = ex(s) && s.data(); if (!d || d.estado !== 'aprobada' || !d.pasa || d.pasa.q !== Q) return;
      var tid = d.ed ? +d.ed : 99100000 + Math.floor(Date.now() / 1000) % 800000, f0 = d.ed ? await ref('tkfichas', String(tid)).get() : null, j0 = f0 && ex(f0) ? jota((f0.data() || {}).j) : null, c0 = d.ed ? await ref('captaciones', 'tk' + tid).get() : null, est = d.ed ? +d.est || 2 : 2;
      var j = ficha(Object.assign({}, d, { est: est }), tid, j0), cap = capta(j, d.ase || '', c0 && ex(c0) ? c0.data() : null), now = new Date().toISOString();
      await ref('tkfichas', String(tid)).set({ ase: d.ase || '', st: est, t: now, j: JSON.stringify(j) }); await ref('captaciones', 'tk' + tid).set(JSON.parse(JSON.stringify(cap)));
      var e0 = await ref('tkdatos', 'estados').get(), ej = jota(ex(e0) ? (e0.data() || {}).j : ''); ej[tid] = est; await ref('tkdatos', 'estados').set({ t: now, j: JSON.stringify(ej) });
      var P = d.ase && await ref('portal', d.ase).get(); if (P && ex(P)) { var L = ((P.data() || {}).cap || []).filter(function (x) { return +x.tid !== tid; }); L.unshift(JSON.parse(JSON.stringify(Object.assign({ id: 'tk' + tid }, cap)))); await ref('portal', d.ase).set({ cap: L, t: now }, { merge: true }); }
      if (!d.ed && (d.docs || []).length) await ref('legajos', 'tk' + tid).set(JSON.parse(JSON.stringify({ tid: tid, car: c.id, ase: d.ase || '', dir: cap.dir || '', docs: d.docs, lec: d.lec || {}, tit: d.tit || [], esc: d.esc || {}, u: now, por: 'Juntos Gestión' })));
      if (d.ed && d.ase) { var g0 = await ref('legajos', 'tk' + tid).get(); if (ex(g0) && (g0.data() || {}).ase !== d.ase) await ref('legajos', 'tk' + tid).update({ ase: d.ase }); }
      await R.set(Object.assign({ estado: 'tokko', tid: tid, tkT: now, tkPor: 'Juntos Gestión', tkOk: true, tkMal: [], pasa: null }, d.ed ? { log: X.edLog(d), choque: null } : { tkEst: 2, leg: 1 }), { merge: true });
      if (!M || d.ase === M.asesorId) X.toast(d.ed ? 'Tokko de prueba: el cambio ya está publicado.' : 'Tokko de prueba: la propiedad ya está publicada.');
    } catch (e) { console.error('Tokko de prueba', e); } finally { delete EN[c.id]; }
  }
  function robot() { db.collection('cargas').where('estado', '==', 'aprobada').onSnapshot(function (s) { s.docs.forEach(function (d) { pasa(Object.assign({}, d.data() || {}, { id: d.id })); }); }, function () {}); }

  /* ---------- simular que entra algo ---------- */
  async function consulta() {
    var s = await db.collection('captaciones').where('ase', '==', YO).get(), L = s.docs.map(function (d) { return d.data() || {}; }).filter(function (c) { return c.estado !== 'baja'; }); if (!L.length) { X.toast('El usuario de prueba no tiene propiedades publicadas.'); return; }
    var c = L[Math.floor(Math.random() * L.length)], N = ['Romina Salas', 'Gustavo Peña', 'Micaela Torres', 'Hernán Oliva', 'Cecilia Funes'], P = ['Zonaprop', 'Mercadolibre', 'Argenprop'], f = loc(0), mes = f.slice(0, 7), id = String(89000000 + Math.floor(Math.random() * 900000)), w = String(78000000 + Math.floor(Date.now() / 1000) % 900000), po = P[Math.floor(Math.random() * 3)], i = {}, x = {};
    i[id] = JSON.stringify({ n: N[Math.floor(Math.random() * N.length)], t: '+549115555' + String(2000 + Math.floor(Math.random() * 7000)), m: '', f: f, p: [po], st: 'Pendiente contactar', ag: ASE.prueba, op: ((c.ops || [])[0] || {}).op || 'Venta', ty: c.tipo || '', z: c.loc || '', tid: c.tid, d: c.dir || '' });
    x[w] = JSON.stringify({ c: id, p: c.tid, d: c.dir || '', f: f, m: 'Hola, ¿sigue disponible? Me gustaría coordinar una visita.', o: po });
    await ref('consultas', mes + '_' + YO).set({ ase: YO, mes: mes, t: new Date().toISOString(), i: i, ex: x }, { merge: true }); if (!M) X.toast('Le entró una consulta al usuario de prueba.');
  }

  /* ---------- el cartel ---------- */
  function estilo() {
    /* el cartel cuelga del borde de arriba: abajo van los botones de los formularios y, en el celular, el menú */
    document.head.append(el('style', { text: 'body::after{content:"";position:fixed;inset:0;border:3px solid #7c3aed;pointer-events:none;z-index:9000}' +
      '#pru{position:fixed;left:50%;transform:translateX(-50%);top:env(safe-area-inset-top,0px);z-index:9001;display:inline-flex;align-items:center;gap:5px;padding:4px 14px 5px;border:0;border-radius:0 0 11px 11px;background:#6d28d9;color:#fff;font:600 12.5px/1.2 var(--f-ui,inherit);white-space:nowrap;cursor:pointer}#pru::before{content:"";position:absolute;inset:0 -14px -9px}#pru:hover{background:#5b21b6}#pru:focus-visible{outline:3px solid #c4b5fd;outline-offset:2px}#pru span{font-weight:500;opacity:.9}' +
      'body:not(.ase-mode){padding-top:32px}#gp .panel-head{padding-top:30px!important}@media (max-width:899px){#pru{padding:3px 12px 4px;font-size:12px}#pru::before{inset:0 -10px}#pru span{display:none}body:not(.ase-mode){padding-top:30px}#gp .panel-head{padding-top:28px!important}}@media print{#pru,body::after{display:none!important}}' +
      '#pruTapa{position:fixed;inset:0;z-index:9500;display:grid;place-content:center;justify-items:center;gap:14px;padding:24px;background:var(--bg,#f3f4f8);color:var(--ink,#0f172a);text-align:center}#pruTapa b{font-size:19px}#pruTapa p{margin:0;max-width:44ch}#pruTapa i{width:34px;height:34px;border:4px solid #ddd6fe;border-top-color:#6d28d9;border-radius:50%;animation:prug 1s linear infinite}@keyframes prug{to{transform:rotate(360deg)}}' }));
  }
  function tapa(t, s) { var x = document.getElementById('pruTapa'); if (!t) { if (x) x.remove(); return; } if (!x) { x = el('div', { id: 'pruTapa', role: 'status' }); document.body.append(x); } x.replaceChildren(el('i', { 'aria-hidden': 'true' }), el('b', { text: t }), el('p', { text: s || '' })); }
  function cartel() {
    var ase = MODO === 'asesor', b = el('button', { type: 'button', id: 'pru', 'aria-haspopup': 'menu' }, ase ? 'Prueba: asesor' : 'Prueba: oficina', el('span', { text: '· datos inventados' }), ' ▾');
    b.addEventListener('click', function () {
      var ofi = !M || M.ofi; X.openMenu(b, [ofi ? { label: ase ? 'Ver como oficina' : 'Ver como asesor', fn: function () { X.va(ase ? 'oficina' : 'asesor'); } } : null, { label: 'Simular una consulta', fn: function () { consulta().catch(function (e) { console.error(e); X.toast('No se pudo. Probá de nuevo.', { kind: 'error' }); }); } }, ofi ? { label: 'Empezar de cero', fn: deCero } : null, { sep: true }, { label: ofi ? 'Salir del modo prueba' : 'Cerrar sesión', fn: function () { if (ofi) X.va(''); else window.claude.standalone.signOut(); } }].filter(Boolean));
    }); document.body.append(b); var t = document.title; if (!/^PRUEBA/.test(t)) document.title = 'PRUEBA · ' + t; try { new MutationObserver(function () { if (!/^PRUEBA/.test(document.title)) document.title = 'PRUEBA · ' + document.title; }).observe(document.querySelector('title'), { childList: true }); } catch (e) {}
  }
  async function deCero() {
    if (!(await X.confirmBox('¿Empezar de cero?', 'Se borra lo que cargaste en la prueba y vuelven los datos de ejemplo, con fechas de hoy. No toca nada de la oficina.', 'Empezar de cero', true))) return;
    sessionStorage.setItem('pru-vuelve', MODO); sessionStorage.removeItem('pru-n'); sessionStorage.setItem('pru-cero', '1'); location.replace(location.pathname + '?prueba=oficina');
  }
  /* los teléfonos y las fichas son inventados: un toque de más no le escribe ni llama a nadie */
  function frena(ev) {
    var a = ev.target && ev.target.closest && ev.target.closest('a[href]'); if (!a) return; var h = a.getAttribute('href') || '';
    if (/wa\.me\/\+?\d/.test(h)) a.setAttribute('href', h.replace(/wa\.me\/\+?\d+/, 'wa.me/')); else if (/^tel:/i.test(h)) { ev.preventDefault(); if (ev.eventPhase === 3 || ev.bubbles) X.toast('Es un número inventado: no se llama a nadie.'); } else if (/tokkobroker\.com/i.test(h)) { ev.preventDefault(); X.toast('En el modo prueba no hay fichas de Tokko.'); }
  }
  document.addEventListener('click', function (ev) { frena(ev); }, false);
  var op = window.open; window.open = function (u) { var a = Array.prototype.slice.call(arguments); if (/wa\.me\/\+?\d/.test(String(u || ''))) a[0] = String(u).replace(/wa\.me\/\+?\d+/, 'wa.me/'); return op.apply(window, a); };

  /* ---------- arranque ---------- */
  estilo();
  var g = await ref('ajustes', 'gestion').get(), G0 = ex(g) ? g.data() || {} : {}, falta = G0.pruV !== VER, cero = sessionStorage.getItem('pru-cero');
  if (MODO === 'asesor') {
    var P0 = await ref('portal', YO).get();
    if (falta || !ex(P0)) {
      if (!M.ofi) {   /* con el ingreso propio: los datos los arma la oficina al crearlo */
        tapa('Preparando los datos de prueba…', 'La primera vez tarda unos segundos.'); for (var z = 0; z < 40; z++) { await espera(1500); if (ex(await ref('portal', YO).get())) { location.reload(); return false; } }
        tapa('El usuario de prueba todavía no está listo', 'Pedile a la oficina que entre una vez desde ⋯ → «Usuario de prueba».'); setInterval(async function () { try { if (ex(await ref('portal', YO).get())) location.reload(); } catch (e) {} }, 6000); return false; }
      var n = +sessionStorage.getItem('pru-n') || 0; if (n > 1) { sessionStorage.removeItem('pru-n'); tapa('No se pudieron preparar los datos', 'Revisá la conexión y volvé a entrar desde ⋯ → «Usuario de prueba».'); return false; }
      tapa('Preparando los datos de prueba…', 'La primera vez tarda unos segundos.'); sessionStorage.setItem('pru-n', String(n + 1)); sessionStorage.setItem('pru-vuelve', 'asesor'); location.replace(location.pathname + '?prueba=oficina'); return false;
    }
    sessionStorage.removeItem('pru-n');
  } else {
    if (falta || cero) { tapa('Preparando los datos de prueba…', 'Tarda unos segundos.'); await limpia(); await siembra(); sessionStorage.removeItem('pru-cero'); } else await ref('ajustes', 'gestion').set({ tokkoT: new Date().toISOString() }, { merge: true });
    /* el perfil del asesor lo arma la oficina, como en la plataforma de verdad: se espera a que esté y se vuelve */
    var vu = sessionStorage.getItem('pru-vuelve'); sessionStorage.removeItem('pru-vuelve');
    if (vu === 'asesor') { tapa('Preparando los datos de prueba…', 'Ya casi.'); (async function () { for (var i = 0; i < 60; i++) { await espera(500); var d = await ref('portal', YO).get(); if (ex(d)) { await espera(400); location.replace(location.pathname + '?prueba=asesor'); return; } } tapa(''); X.toast('El perfil del asesor tarda más de lo normal. Probá de nuevo en un momento.', { kind: 'error' }); })(); }
    /* al empezar de cero también se espera el perfil: si se sale antes, quien entra con el ingreso propio lo encuentra sin armar */
    else if (falta || cero) { tapa('Preparando los datos de prueba…', 'Ya casi.'); (async function () { try { for (var i = 0; i < 40; i++) { await espera(500); if (ex(await ref('portal', YO).get())) break; } } catch (e) {} tapa(''); })(); } else tapa('');
  }
  cartel(); robot();
  var viejo = !falta && !cero && G0.pruF ? Math.round((new Date(hoy) - new Date(G0.pruF)) / 864e5) : 0;
  if (viejo > 7 && (!M || M.ofi)) setTimeout(function () { X.toast('Los datos de ejemplo son de hace ' + viejo + ' días.', { action: { label: 'Empezar de cero', fn: deCero } }); }, 2500);
  return true;
};
