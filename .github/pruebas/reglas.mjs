// Prueba de firestore.rules contra el emulador: qué puede y qué no puede hacer cada uno. Corre antes de publicar las reglas
// (.github/workflows/reglas-firestore.yml). Los mails son inventados; los de verdad no están en el repositorio.
const P = 'demo-juntos', RAIZ = `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080'}/v1/projects/${P}/databases/(default)/documents`;
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid, email) => { const t = Math.floor(Date.now() / 1000); return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: 'https://securetoken.google.com/' + P, aud: P, sub: uid, user_id: uid, email, email_verified: true, auth_time: t, iat: t, exp: t + 3600, firebase: { sign_in_provider: 'password', identities: {} } })}.`; };
const val = v => v === null ? { nullValue: null } : typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : { mapValue: { fields: campos(v) } };
const campos = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));
const QUIEN = { admin: 'owner', oficina: token('of', 'oficina@prueba.test'), recepcion: token('re', 'recepcion@prueba.test'), ana: token('ua', 'ana@prueba.test'), beto: token('ub', 'beto@prueba.test'), ajeno: token('ux', 'ajeno@prueba.test'), prueba: token('up', 'Oficina+prueba@prueba.test'), nadie: '' };
async function pide(quien, met, ruta, cuerpo) { const r = await fetch(RAIZ + ruta, { method: met, headers: Object.assign({ 'Content-Type': 'application/json' }, QUIEN[quien] ? { Authorization: 'Bearer ' + QUIEN[quien] } : {}), body: cuerpo ? JSON.stringify(cuerpo) : undefined }); const t = await r.text(); if (!r.ok && r.status !== 403 && r.status !== 404) throw new Error(met + ' ' + ruta + ' → ' + r.status + ' ' + t.slice(0, 200)); return r.status; }
const poner = (q, ruta, o) => pide(q, 'PATCH', '/' + ruta, { fields: campos(o) }), leer = (q, ruta) => pide(q, 'GET', '/' + ruta), sacar = (q, ruta) => pide(q, 'DELETE', '/' + ruta);
const cambiar = (q, ruta, o) => pide(q, 'PATCH', '/' + ruta + '?' + Object.keys(o).map((k) => 'updateMask.fieldPaths=' + k).join('&'), { fields: campos(o) });
const lista = (q, col, ase) => pide(q, 'POST', ':runQuery', { structuredQuery: Object.assign({ from: [{ collectionId: col }] }, ase ? { where: { fieldFilter: { field: { fieldPath: 'ase' }, op: 'EQUAL', value: { stringValue: ase } } } } : {}) });
let n = 0, mal = 0;
async function debe(que, puede, hace) { const s = await hace(), ok = (s !== 403) === puede; n++; if (!ok) mal++; console.log((ok ? 'ok   ' : 'MAL  ') + (puede ? 'puede     ' : 'no puede  ') + que + (ok ? '' : '  (respondió ' + s + ')')); }

// punto de partida, cargado como administrador
const base = { 'accesos/ana@prueba.test': { asesorId: 'a1' }, 'accesos/beto@prueba.test': { asesorId: 'b1' }, 'publi/100': { ase: 'a1', j: '[]' }, 'publi/200': { ase: 'b1', j: '[]' }, 'captaciones/tk100': { ase: 'a1' }, 'captaciones/tk200': { ase: 'b1' }, 'tkfichas/100': { ase: 'a1', st: 2, j: '{}' }, 'tkfichas/101': { ase: 'a1', st: 4, j: '{}' }, 'tkfichas/102': { ase: 'a1', j: '{}' }, 'tkfichas/103': { ase: 'a1', st: 1, j: '{}' }, 'tkfichas/200': { ase: 'b1', st: 2, j: '{}' },
  'consultas/c1': { ase: 'a1', i: { x: '1' } }, 'reservas/r1': { ase: 'a1' }, 'cierres/z1': { x: 1 }, 'honorarios/2026': { x: 1 }, 'uso/a1_2026-12-22': { asesorId: 'a1', fecha: '2026-12-22' }, 'ajustes/gestion': { x: 1 }, 'captaciones/k1': { ase: 'a1' }, 'guardias/g1': { aseId: 'a1' } };
const pon = async () => { for (const k in base) await poner('admin', k, base[k]); };
await pon();
const nueva = (e, x) => Object.assign({ ase: 'a1', estado: e, dir: { calle: 'Rawson' } }, x || {}), camb = (ed, e, est, x) => Object.assign({ ase: 'a1', estado: e, ed, est, sinOk: 1 }, x || {});
let i = 0; const alta = (q, o) => () => poner(q, 'cargas/n' + (++i), o);
const cambia = (antes, q, o) => async () => { const id = 'cargas/m' + (++i); await poner('admin', id, antes); return poner(q, id, o); };
const borra = (antes, q) => async () => { const id = 'cargas/d' + (++i); await poner('admin', id, antes); return sacar(q, id); };
const mira = (antes, q) => async () => { const id = 'cargas/l' + (++i); await poner('admin', id, antes); return leer(q, id); };

console.log('\n— Propiedades nuevas');
await debe('el asesor arma un borrador', true, alta('ana', nueva('borrador')));
await debe('el asesor la manda a la oficina', true, cambia(nueva('borrador'), 'ana', nueva('revision')));
await debe('el asesor crea una ya aprobada', false, alta('ana', nueva('aprobada')));
await debe('el asesor aprueba su borrador', false, cambia(nueva('borrador'), 'ana', nueva('aprobada')));
await debe('el asesor aprueba la que mandó', false, cambia(nueva('revision'), 'ana', nueva('aprobada')));
await debe('el asesor la hace pasar por un cambio para aprobarla', false, cambia(nueva('borrador'), 'ana', camb(100, 'aprobada', 2)));
await debe('el asesor toca una que ya aprobó la oficina', false, cambia(nueva('aprobada'), 'ana', nueva('borrador')));
await debe('el asesor toca una que ya está en Tokko', false, cambia(nueva('tokko'), 'ana', nueva('borrador')));
await debe('el asesor corrige una observada', true, cambia(nueva('observada'), 'ana', nueva('revision')));
await debe('la oficina aprueba', true, cambia(nueva('revision'), 'oficina', nueva('aprobada', { pubTk: 1 })));

console.log('\n— Cambios en las que ya están en Tokko');
await debe('el asesor guarda un cambio en una suya publicada', true, alta('ana', camb(100, 'aprobada', 2)));
await debe('el asesor da de baja una suya', true, alta('ana', camb(100, 'aprobada', 4, { estMot: 'retirada' })));
await debe('el asesor la vuelve a tasación', true, alta('ana', camb(100, 'aprobada', 1)));
await debe('el asesor cambia una suya en tasación sin publicarla', true, alta('ana', camb(103, 'aprobada', 1)));
await debe('el asesor publica directo una en tasación', false, alta('ana', camb(103, 'aprobada', 2)));
await debe('el asesor pide publicarla', true, alta('ana', camb(103, 'revision', 2)));
await debe('el asesor vuelve a publicar directo una dada de baja', false, alta('ana', camb(101, 'aprobada', 2)));
await debe('el asesor pide volver a publicarla', true, alta('ana', camb(101, 'revision', 2)));
await debe('el asesor manda un cambio directo sin decir el estado, con la ficha publicada', true, alta('ana', { ase: 'a1', estado: 'aprobada', ed: 100 }));
await debe('el asesor manda un cambio directo sin decir el estado, con la ficha dada de baja', false, alta('ana', { ase: 'a1', estado: 'aprobada', ed: 101 }));
await debe('el asesor cambia una suya con la copia vieja (sin estado)', true, alta('ana', camb(102, 'aprobada', 2)));
await debe('el asesor cambia una de otro', false, alta('ana', camb(200, 'aprobada', 2)));
await debe('el asesor da de baja una de otro', false, alta('ana', camb(200, 'aprobada', 4)));
await debe('el asesor cambia una que no existe', false, alta('ana', camb(999, 'aprobada', 2)));
await debe('el asesor guarda a nombre de otro', false, alta('ana', camb(200, 'aprobada', 2, { ase: 'b1' })));
await debe('el asesor pasa su borrador de cambio a directo', true, cambia(camb(100, 'borrador', 2), 'ana', camb(100, 'aprobada', 2)));
await debe('el asesor desvía un cambio a una de otro', false, cambia(camb(100, 'borrador', 2), 'ana', camb(200, 'aprobada', 2)));
await debe('el asesor modifica un cambio que todavía no se pasó', true, cambia(camb(100, 'aprobada', 2), 'ana', camb(100, 'borrador', 2)));
await debe('el asesor cambia uno que ya se pasó', false, cambia(camb(100, 'tokko', 2), 'ana', camb(100, 'borrador', 2)));
await debe('otro asesor toca ese cambio', false, cambia(camb(100, 'borrador', 2), 'beto', camb(100, 'borrador', 2)));
await debe('el asesor borra su borrador', true, borra(camb(100, 'borrador', 2), 'ana'));
await debe('el asesor borra uno aprobado', false, borra(camb(100, 'aprobada', 2), 'ana'));
await debe('otro asesor lo lee', false, mira(camb(100, 'borrador', 2), 'beto'));
await debe('el asesor lee el suyo', true, mira(camb(100, 'borrador', 2), 'ana'));
await debe('el asesor pide la lista de las suyas', true, () => lista('ana', 'cargas', 'a1'));
await debe('el asesor pide la lista de las de otro', false, () => lista('ana', 'cargas', 'b1'));
await debe('el asesor pide todas', false, () => lista('ana', 'cargas'));

console.log('\n— Fichas y consultas de Tokko');
await debe('el asesor lee los avisos de su propiedad', true, () => leer('ana', 'publi/100')); await debe('los de la de otro', false, () => leer('ana', 'publi/200')); await debe('no los escribe', false, () => poner('ana', 'publi/100', { ase: 'a1', j: '[1]' }));
await debe('pide que se miren los de la suya', true, () => poner('ana', 'cola/pb1', { k: 'pub', id: 'tk100', t: 'x' })); await debe('no los de la de otro', false, () => poner('ana', 'cola/pb2', { k: 'pub', id: 'tk200', t: 'x' }));
await debe('el asesor lee su ficha', true, () => leer('ana', 'tkfichas/100'));
await debe('el asesor lee la de otro', false, () => leer('ana', 'tkfichas/200'));
await debe('el asesor escribe su ficha', false, () => poner('ana', 'tkfichas/101', { ase: 'a1', st: 2 }));
await debe('el asesor lista las suyas', true, () => lista('ana', 'tkfichas', 'a1'));
await debe('el asesor anota una consulta suya', true, () => poner('ana', 'consultas/c1', { ase: 'a1', i: { x: '1' }, s: { x: { e: 'Evolucionando' } } }));
await debe('el asesor cambia lo que vino de Tokko', false, () => poner('ana', 'consultas/c1', { ase: 'a1', i: { x: '2' } }));
await debe('otro asesor anota esa consulta', false, () => poner('beto', 'consultas/c1', { ase: 'a1', i: { x: '1' }, s: {} }));

console.log('\n— Inicio, llamados, dueños directos y avisos');
const hoyT = new Date().toISOString().slice(0, 10), viejoT = new Date(Date.now() - 100 * 864e5).toISOString().slice(0, 10), nuevoT = new Date(Date.now() - 20 * 864e5).toISOString().slice(0, 10);
for (const [k, v] of Object.entries({ 'dia/a1': { ase: 'a1' }, 'dia/b1': { ase: 'b1' }, 'propis/a1': { ase: 'a1', j: '{}' }, 'propis/b1': { ase: 'b1', j: '{}' }, 'llamados/l1': { ase: 'a1', n: 'Marta', s: '' }, 'llamados/l2': { ase: 'b1', n: 'Luis', s: '' }, 'duenos/viejo': { a: 'b1', n: 'Beto', t: viejoT }, 'duenos/nuevo': { a: 'b1', n: 'Beto', t: nuevoT }, 'duenos/propio': { a: 'a1', n: 'Ana', t: nuevoT },
  'cargas/mia': { ase: 'a1', estado: 'aprobada' }, 'cargas/suya': { ase: 'b1', estado: 'aprobada' }, 'retiros/mio': { ase: 'a1', estado: 'pendiente' }, 'retiros/suyo': { ase: 'b1', estado: 'pendiente' }, 'dispositivos/tb': { a: 'b1', s: 'x' }, 'dispositivos/tr': { a: 'of:conie', s: 'x' }, 'dispositivos/ta': { a: 'a1', s: 'x' }, 'ajustes/llaves': { tk: 'x', push: 'y' }, 'cola/z': { k: 'cred', d: 'x' } })) await poner('admin', k, v);
await debe('el asesor lee su día', true, () => leer('ana', 'dia/a1'));
await debe('el asesor guarda en su día', true, () => poner('ana', 'dia/a1', { ase: 'a1', vto: { 100: '2027-01-01' } }));
await debe('el asesor lee el día de otro', false, () => leer('ana', 'dia/b1'));
await debe('el asesor guarda en el día de otro', false, () => poner('ana', 'dia/b1', { ase: 'b1' }));
await debe('el asesor lee los propietarios de las suyas', true, () => leer('ana', 'propis/a1'));
await debe('el asesor lee los propietarios de otro', false, () => leer('ana', 'propis/b1'));
await debe('el asesor cambia los propietarios', false, () => poner('ana', 'propis/a1', { ase: 'a1', j: '{"1":{}}' }));
await debe('recepción lee los propietarios', false, () => leer('recepcion', 'propis/a1'));
await debe('recepción carga un llamado', true, () => poner('recepcion', 'llamados/l3', { ase: 'a1', n: 'Eva', s: '' }));
await debe('recepción ve todos los llamados', true, () => lista('recepcion', 'llamados'));
await debe('el asesor ve sus llamados', true, () => lista('ana', 'llamados', 'a1'));
await debe('el asesor ve los de otro', false, () => lista('ana', 'llamados', 'b1'));
await debe('el asesor anota el seguimiento de uno suyo', true, () => poner('ana', 'llamados/l1', { ase: 'a1', n: 'Marta', s: '{"e":"h"}' }));
await debe('el asesor cambia los datos de uno suyo', false, () => poner('ana', 'llamados/l1', { ase: 'a1', n: 'Otra', s: '' }));
await debe('el asesor se pasa uno de otro', false, () => poner('ana', 'llamados/l2', { ase: 'a1', n: 'Luis', s: '' }));
await debe('el asesor crea un llamado', false, () => poner('ana', 'llamados/l9', { ase: 'a1', n: 'X', s: '' }));
await debe('el asesor se fija si un dueño ya lo trabaja otro', true, () => leer('ana', 'duenos/nuevo'));
await debe('el asesor pide la lista entera de dueños', false, () => lista('ana', 'duenos'));
await debe('el asesor marca uno nuevo', true, () => poner('ana', 'duenos/x1', { a: 'a1', n: 'Ana', t: hoyT }));
await debe('el asesor marca uno a nombre de otro', false, () => poner('ana', 'duenos/x2', { a: 'b1', n: 'Beto', t: hoyT }));
await debe('el asesor guarda ahí datos de más', false, () => poner('ana', 'duenos/x3', { a: 'a1', n: 'Ana', t: hoyT, tel: '11' }));
await debe('el asesor se queda con uno que otro guardó hace poco', false, () => poner('ana', 'duenos/nuevo', { a: 'a1', n: 'Ana', t: hoyT }));
await debe('el asesor toma uno de hace más de 90 días', true, () => poner('ana', 'duenos/viejo', { a: 'a1', n: 'Ana', t: hoyT }));
await debe('el asesor renueva el suyo', true, () => poner('ana', 'duenos/propio', { a: 'a1', n: 'Ana', t: hoyT }));
// los emprendimientos: los manejan los que tienen unidades ahí
const emp = (x) => Object.assign({ n: 'Terrazas', dir: 'Rawson 100', u: { 100: { a: 'a1' } }, ases: ['a1'], creadoAse: 'a1', list: [] }, x || {}), dos = emp({ u: { 100: { a: 'a1' }, 200: { a: 'b1' } }, ases: ['a1', 'b1'] }), ofe = emp({ ...dos, creadoAse: '' });
const enEmp = (antes, hace) => async () => { const id = 'emprend/x' + (++i); await poner('admin', id, antes); return hace(id); };
const listaEmp = (q, ase) => pide(q, 'POST', ':runQuery', { structuredQuery: { from: [{ collectionId: 'emprend' }], where: { fieldFilter: { field: { fieldPath: 'ases' }, op: 'ARRAY_CONTAINS', value: { stringValue: ase } } } } });
console.log('\n— Emprendimientos');
await debe('el asesor arma uno', true, () => poner('ana', 'emprend/e1', emp())); await debe('el asesor arma uno a nombre de otro', false, () => poner('ana', 'emprend/e2', emp({ creadoAse: 'b1' }))); await debe('el asesor arma uno sin él', false, () => poner('ana', 'emprend/e3', emp({ ases: ['b1'] })));
await debe('el asesor lo lee', true, enEmp(emp(), (id) => leer('ana', id))); await debe('otro asesor lee uno que no lleva', false, enEmp(emp(), (id) => leer('beto', id))); await debe('el otro lo lee si lleva una unidad', true, enEmp(dos, (id) => leer('beto', id)));
await debe('el asesor pide los suyos', true, () => listaEmp('ana', 'a1')); await debe('el asesor pide los de otro', false, () => listaEmp('ana', 'b1')); await debe('el asesor pide todos', false, () => lista('ana', 'emprend'));
await debe('el asesor suma una unidad', true, enEmp(emp(), (id) => cambiar('ana', id, { u: { 100: { a: 'a1' }, 103: { a: 'a1' } }, ases: ['a1'] }))); await debe('el que lleva una unidad anota la lista', true, enEmp(dos, (id) => cambiar('beto', id, { list: [{ x: '1 precio' }] }))); await debe('otro asesor lo toca', false, enEmp(emp(), (id) => cambiar('beto', id, { n: 'Otro' })));
await debe('un asesor saca al otro', false, enEmp(dos, (id) => cambiar('beto', id, { ases: ['b1'] }))); await debe('un asesor se lo adueña', false, enEmp(dos, (id) => cambiar('beto', id, { creadoAse: 'b1' }))); await debe('un asesor le borra el nombre', false, enEmp(dos, (id) => cambiar('beto', id, { n: '' })));
await debe('el que lo armó lo separa', true, enEmp(dos, (id) => sacar('ana', id))); await debe('el otro lo separa', false, enEmp(dos, (id) => sacar('beto', id))); await debe('un asesor separa el que armó la oficina', false, enEmp(ofe, (id) => sacar('ana', id)));
await debe('la oficina arma, cambia y separa', true, async () => { const id = 'emprend/of1', a = await poner('oficina', id, ofe), c = await cambiar('oficina', id, { n: 'Otro' }), d = await sacar('oficina', id); return [a, c, d].find((x) => x === 403) || 200; });
await debe('recepción lee emprendimientos', false, enEmp(ofe, (id) => leer('recepcion', id))); await debe('el usuario de prueba lee los de verdad', false, enEmp(ofe, (id) => leer('prueba', id)));

// el buscador de Tokko: cada uno deja su pedido y nadie lo lee
const bus = { k: 'k'.repeat(30), q: '{"op":"v"}', f: 'mis,red', p: 0, ase: 'a1', nom: 'Ana' };
await debe('el asesor deja su búsqueda', true, () => poner('ana', 'busca/a1', bus)); await debe('y la pisa con otra', true, () => poner('ana', 'busca/a1', { ...bus, p: 1 }));
await debe('el asesor deja una búsqueda en el lugar de otro', false, () => poner('ana', 'busca/b1', { ...bus, ase: 'b1' })); await debe('el asesor busca a nombre de otro', false, () => poner('ana', 'busca/a1', { ...bus, ase: 'b1' }));
await debe('una búsqueda con datos de más', false, () => poner('ana', 'busca/a1', { ...bus, x: 'y' })); await debe('una búsqueda enorme', false, () => poner('ana', 'busca/a1', { ...bus, q: 'x'.repeat(2000) })); await debe('una búsqueda con un número corto', false, () => poner('ana', 'busca/a1', { ...bus, k: 'abc' }));
await debe('el asesor lee búsquedas', false, () => leer('ana', 'busca/a1')); await debe('la oficina deja la suya', true, () => poner('oficina', 'busca/of_of', { ...bus, ase: '' })); await debe('recepción deja la suya', true, () => poner('recepcion', 'busca/of_re', { ...bus, ase: '' }));
await debe('recepción deja una en el lugar de otro', false, () => poner('recepcion', 'busca/a1', bus)); await debe('alguien sin acceso deja una búsqueda', false, () => poner('ajeno', 'busca/ux', { ...bus, ase: 'ux' })); await debe('el usuario de prueba busca en el Tokko de verdad', false, () => poner('prueba', 'busca/prueba', { ...bus, ase: 'prueba' }));
await debe('el asesor pide pasar una suya', true, () => poner('ana', 'cola/c1', { k: 'tk', id: 'mia', t: hoyT }));
await debe('el asesor pide pasar una de otro', false, () => poner('ana', 'cola/c2', { k: 'tk', id: 'suya', t: hoyT }));
await debe('el asesor avisa que mandó una suya', true, () => poner('ana', 'cola/c3', { k: 'apr', id: 'mia', t: hoyT }));
await debe('el asesor avisa que reservó una suya', true, () => poner('ana', 'cola/c3r', { k: 'rsv', id: 'mia', t: hoyT }));
await debe('el asesor avisa que reservó una de otro', false, () => poner('ana', 'cola/c3s', { k: 'rsv', id: 'suya', t: hoyT }));
await debe('el asesor avisa un retiro suyo', true, () => poner('ana', 'cola/c4', { k: 'ret', id: 'mio', t: hoyT }));
await debe('el asesor avisa el retiro de otro', false, () => poner('ana', 'cola/c5', { k: 'ret', id: 'suyo', t: hoyT }));
await debe('el asesor le manda un aviso a otro teléfono', false, () => poner('ana', 'cola/c6', { k: 'push', a: 'b1', ti: 'x', t: hoyT }));
await debe('el asesor manda un usuario de Tokko', false, () => poner('ana', 'cola/c7', { k: 'cred', d: 'x', t: hoyT }));
await debe('el asesor lee la cola', false, () => leer('ana', 'cola/z'));
await debe('recepción avisa un llamado', true, () => poner('recepcion', 'cola/r1', { k: 'push', a: 'a1', ti: 'Llamó Marta', t: hoyT }));
await debe('recepción manda un usuario de Tokko', false, () => poner('recepcion', 'cola/r2', { k: 'cred', d: 'x', t: hoyT }));
await debe('recepción lee la cola', false, () => leer('recepcion', 'cola/z'));
await debe('la oficina conecta Tokko', true, () => poner('oficina', 'cola/o1', { k: 'cred', d: 'x', t: hoyT }));
await debe('el asesor activa los avisos en su teléfono', true, () => poner('ana', 'dispositivos/ta2', { a: 'a1', s: 'x' }));
await debe('el asesor activa los avisos de otro', false, () => poner('ana', 'dispositivos/ta3', { a: 'b1', s: 'x' }));
await debe('el asesor activa los de la oficina', false, () => poner('ana', 'dispositivos/ta4', { a: 'of:rami', s: 'x' }));
await debe('el asesor mira el teléfono de otro', false, () => leer('ana', 'dispositivos/tb'));
await debe('el asesor apaga el suyo', true, () => sacar('ana', 'dispositivos/ta'));
await debe('el asesor apaga el de otro', false, () => sacar('ana', 'dispositivos/tb'));
await debe('recepción activa el suyo', true, () => poner('recepcion', 'dispositivos/tr2', { a: 'of:conie', s: 'x' }));
await debe('recepción mira el de un asesor', false, () => leer('recepcion', 'dispositivos/tb'));
await debe('el asesor lee la clave pública de los avisos', true, () => leer('ana', 'ajustes/llaves'));
await debe('el asesor cambia la clave pública', false, () => poner('ana', 'ajustes/llaves', { tk: 'x', push: 'z' }));
for (const c of ['dia/a1', 'propis/a1', 'llamados/l1', 'duenos/nuevo', 'cola/z', 'dispositivos/tb']) await debe('sin iniciar sesión lee ' + c.split('/')[0], false, () => leer('nadie', c));

console.log('\n— Documentos');
for (const [k, v] of Object.entries({ 'modelos/_indice': { L: [] }, 'modelos/m1': { n: 'Reserva', d: 'x' }, 'papeles/mia': { ase: 'a1', u: hoyT + 'T10:00', dir: 'Calle 1' }, 'papeles/suya': { ase: 'b1', u: hoyT + 'T10:00', dir: 'Calle 2' } })) await poner('oficina', k, v);
await debe('la oficina sube un modelo', true, () => poner('oficina', 'modelos/m2', { n: 'Boleto', d: 'x' }));
await debe('el asesor lee los modelos', true, () => leer('ana', 'modelos/m1'));
await debe('el asesor lee la lista de modelos', true, () => leer('ana', 'modelos/_indice'));
await debe('el asesor cambia un modelo', false, () => poner('ana', 'modelos/m1', { n: 'Otra cosa', d: 'y' }));
await debe('el asesor borra un modelo', false, () => sacar('ana', 'modelos/m1'));
await debe('recepción lee los modelos', false, () => leer('recepcion', 'modelos/m1'));
await debe('la oficina ve todas las carpetas', true, () => lista('oficina', 'papeles'));
await debe('el asesor ve las suyas', true, () => lista('ana', 'papeles', 'a1'));
await debe('el asesor ve las de otro', false, () => lista('ana', 'papeles', 'b1'));
await debe('el asesor pide todas', false, () => lista('ana', 'papeles'));
await debe('el asesor abre una de otro', false, () => leer('ana', 'papeles/suya'));
await debe('el asesor arma una suya', true, () => poner('ana', 'papeles/n1', { ase: 'a1', u: hoyT + 'T11:00', dir: 'Calle 3' }));
await debe('el asesor arma una a nombre de otro', false, () => poner('ana', 'papeles/n2', { ase: 'b1', u: hoyT + 'T11:00', dir: 'Calle 4' }));
await debe('el asesor cambia la suya', true, () => poner('ana', 'papeles/mia', { ase: 'a1', u: hoyT + 'T12:00', dir: 'Calle 1' }));
await debe('el asesor le pasa la suya a otro', false, () => poner('ana', 'papeles/mia', { ase: 'b1', u: hoyT + 'T12:00', dir: 'Calle 1' }));
await debe('el asesor se queda con una de otro', false, () => poner('ana', 'papeles/suya', { ase: 'a1', u: hoyT + 'T12:00', dir: 'Calle 2' }));
await debe('el asesor borra una de otro', false, () => sacar('ana', 'papeles/suya'));
await debe('el asesor borra la suya', true, () => sacar('ana', 'papeles/n1'));
await debe('recepción abre una carpeta', false, () => leer('recepcion', 'papeles/mia'));
for (const c of ['modelos/m1', 'papeles/mia']) { await debe('alguien sin acceso lee ' + c.split('/')[0], false, () => leer('ajeno', c)); await debe('sin iniciar sesión lee ' + c.split('/')[0], false, () => leer('nadie', c)); }

console.log('\n— Papeles de las propiedades');
for (const [k, v] of Object.entries({ 'captaciones/tk100': { ase: 'a1' }, 'captaciones/tk500': { ase: 'b1' }, 'captaciones/tk501': { ase: 'b1', aseM: { a: 'a1' } }, 'legajos/tk100': { ase: 'a1', tid: 100, dir: 'Calle 1' }, 'legajos/tk500': { ase: 'b1', tid: 500, dir: 'Calle 2' }, 'cargas/lb': { ase: 'a1', estado: 'borrador' }, 'cargas/lt': { ase: 'a1', estado: 'tokko' },
  'cararch/dm_0': { ase: 'a1', car: 'lb', k: 'doc', d: 'x' }, 'cararch/dt_0': { ase: 'a1', car: 'lt', k: 'doc', d: 'x' }, 'cararch/dl_0': { ase: 'a1', car: 'tk100', k: 'doc', d: 'x' }, 'cararch/ft_0': { ase: 'a1', car: 'lt', d: 'x' }, 'cararch/ds_0': { ase: 'b1', car: 'tk500', k: 'doc', d: 'x' } })) await poner('admin', k, v);
await debe('el asesor abre los de una suya', true, () => leer('ana', 'legajos/tk100'));
await debe('el asesor pregunta por una suya que todavía no tiene', true, () => leer('ana', 'legajos/tk501'));
await debe('el asesor abre los de otro', false, () => leer('ana', 'legajos/tk500'));
await debe('el asesor ve la lista de los suyos', true, () => lista('ana', 'legajos', 'a1'));
await debe('el asesor pide todos', false, () => lista('ana', 'legajos'));
await debe('el asesor suma un papel a una suya', true, () => poner('ana', 'legajos/tk100', { ase: 'a1', tid: 100, dir: 'Calle 1', u: hoyT }));
await debe('el asesor empieza la carpeta de una que le pasó la oficina', true, () => poner('ana', 'legajos/tk501', { ase: 'a1', tid: 501, dir: 'Calle 3' }));
await debe('el asesor empieza la carpeta de una de otro', false, () => poner('beto', 'legajos/tk100b', { ase: 'b1', tid: 100, dir: 'Calle 1' }));
await poner('admin', 'captaciones/tk502', { ase: 'b1' }); await debe('el asesor empieza la carpeta de una ajena', false, () => poner('ana', 'legajos/tk502', { ase: 'a1', tid: 502, dir: 'Calle 4' }));
await poner('admin', 'tkfichas/503', { ase: 'a1', st: 1, j: '{}' }); await debe('el asesor empieza la de una suya sin publicar', true, () => poner('ana', 'legajos/tk503', { ase: 'a1', tid: 503, dir: 'Calle 5' }));
await debe('el asesor le pasa la carpeta a otro', false, () => poner('ana', 'legajos/tk100', { ase: 'b1', tid: 100 }));
await debe('el asesor borra la carpeta', false, () => sacar('ana', 'legajos/tk100'));
await debe('la oficina ve los papeles de todos', true, () => leer('oficina', 'legajos/tk500'));
await debe('recepción ve los papeles', false, () => leer('recepcion', 'legajos/tk100'));
await debe('alguien sin acceso ve los papeles', false, () => leer('ajeno', 'legajos/tk100')); await debe('sin iniciar sesión ve los papeles', false, () => leer('nadie', 'legajos/tk100')); await debe('el usuario de prueba ve los papeles', false, () => leer('prueba', 'legajos/tk100'));
await debe('el asesor baja un papel suyo', true, () => leer('ana', 'cararch/dl_0')); await debe('el asesor baja un papel de otro', false, () => leer('ana', 'cararch/ds_0')); await debe('recepción baja un papel', false, () => leer('recepcion', 'cararch/dl_0'));
await debe('el asesor quita un papel mientras carga la propiedad', true, () => sacar('ana', 'cararch/dm_0')); await debe('el asesor borra un papel de una que ya está en Tokko', false, () => sacar('ana', 'cararch/dt_0')); await debe('el asesor borra un papel de la carpeta', false, () => sacar('ana', 'cararch/dl_0')); await debe('el asesor borra una foto suya', true, () => sacar('ana', 'cararch/ft_0'));
await debe('el asesor sube un papel suyo', true, () => poner('ana', 'cararch/dn_0', { ase: 'a1', car: 'tk100', k: 'doc', d: 'x' })); await debe('el asesor cambia un papel ya subido', false, () => poner('ana', 'cararch/dl_0', { ase: 'a1', car: 'tk100', k: 'doc', d: 'y' }));
await debe('el asesor pide la copia de los suyos', true, () => poner('ana', 'cola/cl1', { k: 'leg', id: 'tk100', t: hoyT })); await debe('el asesor pide la copia de los de otro', false, () => poner('ana', 'cola/cl2', { k: 'leg', id: 'tk500', t: hoyT }));

console.log('\n— Destacados en los portales');
for (const [k, v] of Object.entries({ 'destacados/p1': { ase: 'a1', tid: 100, estado: 'pendiente', tipo: 'nuevo' }, 'destacados/p2': { ase: 'a1', tid: 100, estado: 'pendiente', tipo: 'nuevo' }, 'destacados/v1': { ase: 'a1', tid: 100, estado: 'activo', hasta: '2027-01-20' }, 'destacados/o1': { ase: 'b1', tid: 500, estado: 'pendiente', tipo: 'nuevo' } })) await poner('admin', k, v);
const pideD = (x) => ({ ase: 'a1', tid: 100, tipo: 'nuevo', p: 'z', n: 'super', estado: 'pendiente', ...x });
await debe('el asesor pide destacar una suya', true, () => poner('ana', 'destacados/n1', pideD({})));
await debe('el asesor pide destacar una que le pasó la oficina', true, () => poner('ana', 'destacados/n2', pideD({ tid: 501 })));
await debe('el asesor pide destacar una de otro', false, () => poner('ana', 'destacados/n3', pideD({ tid: 500 })));
await debe('el asesor pide a nombre de otro', false, () => poner('ana', 'destacados/n4', pideD({ ase: 'b1', tid: 500 })));
await debe('el asesor lo deja puesto sin la oficina', false, () => poner('ana', 'destacados/n5', pideD({ estado: 'activo' })));
await debe('el asesor lo pide con fecha puesta por él', false, () => poner('ana', 'destacados/n6', pideD({ hasta: '2028-01-01' })));
await debe('el asesor cancela lo que pidió', true, () => cambiar('ana', 'destacados/p1', { estado: 'cancelado', actualizado: hoyT }));
await debe('el asesor se lo aprueba solo', false, () => cambiar('ana', 'destacados/p2', { estado: 'activo' }));
await debe('el asesor estira la fecha de uno puesto', false, () => cambiar('ana', 'destacados/v1', { hasta: '2028-01-01' }));
await debe('el asesor ve los suyos', true, () => lista('ana', 'destacados', 'a1')); await debe('el asesor ve los de todos', false, () => lista('ana', 'destacados')); await debe('el asesor borra uno', false, () => sacar('ana', 'destacados/v1'));
await debe('la oficina lo deja puesto', true, () => cambiar('oficina', 'destacados/p2', { estado: 'activo', hasta: '2027-01-23' })); await debe('recepción ve los pedidos', false, () => leer('recepcion', 'destacados/v1')); await debe('sin iniciar sesión ve los pedidos', false, () => leer('nadie', 'destacados/v1'));
await debe('el asesor avisa de lo que pidió', true, () => poner('ana', 'cola/cd1', { k: 'des', id: 'n1', t: hoyT })); await debe('el asesor avisa de lo de otro', false, () => poner('ana', 'cola/cd2', { k: 'des', id: 'o1', t: hoyT }));

console.log('\n— Fotos de los cierres');
for (const [k, v] of Object.entries({ 'tasfotos/fc': { ase: '', tas: 'op-z1', com: 1, d: 'x' }, 'tasfotos/fr': { ase: '', tas: 'op-r1', d: 'x' }, 'tasfotos/fo': { ase: '', tas: 'op-z1', com: 0, d: 'x' }, 'tasfotos/fb': { ase: 'b1', tas: 't1', d: 'x' } })) await poner('admin', k, v);
await debe('el asesor ve la foto elegida de un cierre', true, () => leer('ana', 'tasfotos/fc'));
await debe('el asesor ve una que la oficina no eligió', false, () => leer('ana', 'tasfotos/fr'));
await debe('el asesor ve una que la oficina ocultó', false, () => leer('ana', 'tasfotos/fo'));
await debe('el asesor ve la de otro asesor', false, () => leer('ana', 'tasfotos/fb'));
await debe('el asesor lista las fotos', false, () => lista('ana', 'tasfotos'));
await debe('el asesor elige una por su cuenta', false, () => cambiar('ana', 'tasfotos/fr', { com: 1 }));
await debe('el asesor borra la foto de un cierre', false, () => sacar('ana', 'tasfotos/fc'));
await debe('alguien sin acceso ve la foto', false, () => leer('ajeno', 'tasfotos/fc'));
await debe('la oficina la elige', true, () => cambiar('oficina', 'tasfotos/fr', { com: 1 }));

console.log('\n— Usuario de prueba');
for (const [k, v] of Object.entries({ 'accesos/oficina+prueba@prueba.test': { asesorId: 'prueba', mundo: 'prueba' }, 'mundos/prueba/reservas/r1': { x: 1 }, 'mundos/prueba/candidatos/k1/notas/n1': { x: 1 }, 'mundos/otro/reservas/r1': { x: 1 }, 'portal/prueba': { x: 1 }, 'portal/a1': { x: 1 }, 'tasbase/base': { x: 1 },
  'ajustes/iaAse': { x: 1 }, 'tasaciones/tp': { ase: 'prueba' }, 'cargas/cp': { ase: 'prueba', estado: 'borrador' } })) await poner('admin', k, v);
await debe('lee en su copia', true, () => leer('prueba', 'mundos/prueba/reservas/r1'));
await debe('guarda en su copia', true, () => poner('prueba', 'mundos/prueba/cargas/c1', { ase: 'prueba', estado: 'aprobada' }));
await debe('lista su copia', true, () => leer('prueba', 'mundos/prueba/cargas'));
await debe('lee una nota de su copia', true, () => leer('prueba', 'mundos/prueba/candidatos/k1/notas/n1'));
await debe('borra en su copia', true, () => sacar('prueba', 'mundos/prueba/cargas/c1'));
await debe('lee otra copia', false, () => leer('prueba', 'mundos/otro/reservas/r1'));
for (const c of ['modelos/m1', 'tasbase/base', 'ajustes/iaAse', 'accesos/oficina+prueba@prueba.test']) await debe('lee ' + c.split('/').slice(0, c[1] === 'j' ? 2 : 1).join('/'), true, () => leer('prueba', c));
for (const c of ['modelos/m1', 'tasbase/base', 'ajustes/iaAse', 'accesos/oficina+prueba@prueba.test']) await debe('cambia ' + c.split('/').slice(0, c[1] === 'j' ? 2 : 1).join('/'), false, () => poner('prueba', c, { x: 2 }));
for (const c of ['reservas/r1', 'cierres/z1', 'captaciones/k1', 'ajustes/gestion', 'ajustes/llaves', 'honorarios/2026', 'uso/a1_2026-12-22', 'guardias/g1', 'portal/prueba', 'portal/a1', 'tasaciones/tp', 'cargas/cp', 'tkfichas/100', 'consultas/c1', 'papeles/suya', 'accesos/ana@prueba.test'])
  await debe('lee de verdad ' + c, false, () => leer('prueba', c));
for (const [c, v] of [['cargas/xp', { ase: 'prueba', estado: 'borrador' }], ['tasaciones/xp', { ase: 'prueba' }], ['guardias/xp', { aseId: 'prueba' }], ['retiros/xp', { ase: 'prueba' }], ['papeles/xp', { ase: 'prueba' }], ['cola/xp', { k: 'avd', id: 'x', t: hoyT }], ['dispositivos/xp', { a: 'prueba', s: 'x' }], ['uso/prueba_2026-12-22', { asesorId: 'prueba', fecha: '2026-12-22' }], ['dia/prueba', { x: 1 }], ['actividad/xp', { ase: 'prueba' }]])
  await debe('guarda de verdad en ' + c.split('/')[0], false, () => poner('prueba', c, v));
await debe('conecta el botón de los portales', true, () => poner('prueba', 'buzonKeys/bp', { ase: 'prueba' }));
await debe('conecta el botón a nombre de otro', false, () => poner('prueba', 'buzonKeys/bq', { ase: 'a1' }));
await debe('la oficina entra a la copia de prueba', true, () => leer('oficina', 'mundos/prueba/reservas/r1'));
await debe('la oficina guarda en la copia de prueba', true, () => poner('oficina', 'mundos/prueba/ajustes/gestion', { x: 1 }));
for (const q of ['ana', 'recepcion', 'ajeno', 'nadie']) await debe(q + ' entra a la copia de prueba', false, () => leer(q, 'mundos/prueba/reservas/r1'));
await debe('un asesor se pasa solo a la prueba', false, () => poner('ana', 'accesos/ana@prueba.test', { asesorId: 'a1', mundo: 'prueba' }));

console.log('\n— Base de relaciones');
for (const [k, v] of Object.entries({ 'relaciones/a1': { ase: 'a1', pd: 5 }, 'relaciones/b1': { ase: 'b1' }, 'relaciones/a1/contactos/b0': { t: 'x' }, 'relaciones/b1/contactos/b0': { t: 'x' }, 'relaciones/a1/campanas/k1': { n: 'x' }, 'relaciones/a1/copias/0_0': { t: 'x' }, 'negocio/a1': { ase: 'a1', base: '{}' }, 'mundos/prueba/relaciones/prueba/contactos/b0': { t: 'x' } })) await poner('admin', k, v);
for (const c of ['relaciones/a1', 'relaciones/a1/contactos/b0', 'relaciones/a1/contactos', 'relaciones/a1/campanas/k1', 'relaciones/a1/copias']) await debe('el asesor lee ' + c.replace('a1', 'la suya'), true, () => leer('ana', c));
for (const c of ['relaciones/b1', 'relaciones/b1/contactos/b0', 'relaciones/b1/contactos', 'relaciones']) await debe('el asesor lee ' + c.replace('b1', 'la de otro'), false, () => leer('ana', c));
for (const [c, v] of [['relaciones/a1', { ase: 'a1', pd: 8 }], ['relaciones/a1/contactos/b1', { t: 'y' }], ['relaciones/a1/campanas/k2', { n: 'y' }], ['relaciones/a1/copias/1_0', { t: 'y' }]]) await debe('el asesor guarda ' + c.replace('a1', 'la suya'), true, () => poner('ana', c, v));
for (const c of ['relaciones/b1', 'relaciones/b1/contactos/b1', 'relaciones/b1/campanas/k2']) await debe('el asesor guarda ' + c.replace('b1', 'la de otro'), false, () => poner('ana', c, { t: 'y' }));
await debe('el asesor borra una campaña suya', true, () => sacar('ana', 'relaciones/a1/campanas/k2')); await debe('el asesor borra algo de otro', false, () => sacar('ana', 'relaciones/b1/contactos/b0'));
for (const q of ['oficina', 'recepcion', 'ajeno', 'nadie', 'prueba']) for (const c of ['relaciones/a1', 'relaciones/a1/contactos/b0', 'relaciones/a1/contactos', 'relaciones/a1/copias/0_0']) await debe(q + ' lee ' + c, false, () => leer(q, c));
for (const q of ['oficina', 'recepcion', 'prueba']) await debe(q + ' guarda en la base de un asesor', false, () => poner(q, 'relaciones/a1/contactos/b0', { t: 'z' }));
await debe('la oficina lee los números', true, () => leer('oficina', 'negocio/a1'));
await debe('el usuario de prueba usa la suya', true, () => leer('prueba', 'mundos/prueba/relaciones/prueba/contactos/b0')); await debe('el usuario de prueba guarda en la suya', true, () => poner('prueba', 'mundos/prueba/relaciones/prueba/campanas/k1', { n: 'x' }));

console.log('\n— Opiniones de clientes');
const K = 'abcdefghij0123456789', resp = (x) => ({ estado: 'r', r: Object.assign({ e: 5, x: 'Muy buena atención', p: 'si', nm: 'Juan P.', f: '2026-12-24T10:00:00.000Z' }, x || {}) }); let u = 0;
const opi = (antes, hace) => async () => { const id = 'opiniones/' + K + 'z' + (++u); await poner('admin', id, Object.assign({ ase: 'a1', estado: 'p', n: 'Juan', t: '2026-12-23' }, antes || {})); return hace(id); };
await debe('el asesor pide una', true, () => poner('ana', 'opiniones/' + K + 'a', { ase: 'a1', estado: 'p', n: 'Juan' }));
await debe('el asesor pide una con una clave corta', false, () => poner('ana', 'opiniones/corta', { ase: 'a1', estado: 'p', n: 'Juan' }));
await debe('el asesor pide una a nombre de otro', false, () => poner('ana', 'opiniones/' + K + 'b', { ase: 'b1', estado: 'p', n: 'Juan' }));
await debe('el asesor carga una que le mandaron por WhatsApp', true, () => poner('ana', 'opiniones/' + K + 'c', Object.assign({ ase: 'a1', via: 'wa' }, resp())));
await debe('el asesor inventa una como si viniera del link', false, () => poner('ana', 'opiniones/' + K + 'd', Object.assign({ ase: 'a1' }, resp())));
await debe('el cliente abre su link', true, opi(null, (id) => leer('nadie', id)));
await debe('alguien lista las opiniones', false, () => lista('nadie', 'opiniones')); await debe('el asesor lista las suyas', true, () => lista('ana', 'opiniones', 'a1')); await debe('el asesor lista las de otro', false, () => lista('ana', 'opiniones', 'b1'));
await debe('el cliente contesta', true, opi(null, (id) => cambiar('nadie', id, resp())));
await debe('el cliente contesta solo con las estrellas', true, opi(null, (id) => cambiar('nadie', id, { estado: 'r', r: { e: 4, p: 'no', f: 'x' } })));
await debe('el cliente contesta dos veces', false, opi(resp(), (id) => cambiar('nadie', id, resp({ e: 1 }))));
await debe('el cliente pone seis estrellas', false, opi(null, (id) => cambiar('nadie', id, resp({ e: 6 }))));
await debe('el cliente manda un texto enorme', false, opi(null, (id) => cambiar('nadie', id, resp({ x: 'a'.repeat(1501) }))));
await debe('el cliente agrega otra cosa', false, opi(null, (id) => cambiar('nadie', id, Object.assign({ xp: 'x' }, resp()))));
await debe('el cliente la pasa a otro asesor', false, opi(null, (id) => cambiar('nadie', id, Object.assign({ ase: 'b1' }, resp()))));
await debe('el cliente avisa que fue a Google', true, opi(resp(), (id) => cambiar('nadie', id, { gg: '2026-12-24T10:01:00.000Z' })));
await debe('el cliente borra', false, opi(null, (id) => sacar('nadie', id))); await debe('el cliente crea una', false, () => poner('nadie', 'opiniones/' + K + 'e', { ase: 'a1', estado: 'p' }));
await debe('el asesor elige la frase para publicar', true, opi(resp(), (id) => cambiar('ana', id, { xp: 'Muy buena atención', gr: '2026-12-24' })));
await debe('el asesor le cambia lo que escribió', false, opi(resp(), (id) => cambiar('ana', id, resp({ x: 'Otra cosa' })))); await debe('el asesor la hace pasar por propia', false, opi(resp({ e: 1 }), (id) => cambiar('ana', id, { via: 'wa' })));
await debe('el asesor contesta por el cliente como si fuera el link', false, opi(null, (id) => cambiar('ana', id, { r: resp().r }))); await debe('el asesor contesta por el cliente y se lo adjudica', false, opi(null, (id) => cambiar('ana', id, Object.assign({ gr: 'x' }, resp()))));
await debe('el asesor carga lo que le contestó por WhatsApp', true, opi(null, (id) => cambiar('ana', id, Object.assign({ via: 'wa' }, resp()))));
await debe('el asesor borra la que mandó un cliente', false, opi(resp({ e: 1 }), (id) => sacar('ana', id))); await debe('el asesor cancela un pedido', true, opi(null, (id) => sacar('ana', id)));
await debe('el asesor corrige una que cargó él', true, opi(Object.assign({ via: 'wa' }, resp()), (id) => cambiar('ana', id, resp({ x: 'Con la coma' })))); await debe('otro asesor la toca', false, opi(resp(), (id) => cambiar('beto', id, { xp: 'x' })));
await debe('la oficina la ve y la oculta', true, opi(resp(), (id) => cambiar('oficina', id, { oc: 1 })));
await debe('el asesor guarda su tarjeta', true, () => poner('ana', 'tarjetas/a1', { n: 'Ana', f: '', g: '' })); await debe('el asesor guarda la de otro', false, () => poner('ana', 'tarjetas/b1', { n: 'x' })); await debe('el asesor guarda de más en su tarjeta', false, () => poner('ana', 'tarjetas/a1', { n: 'Ana', mail: 'x' }));
await debe('el cliente ve la tarjeta', true, () => leer('nadie', 'tarjetas/a1')); await debe('el cliente la cambia', false, () => poner('nadie', 'tarjetas/a1', { n: 'x' }));

console.log('\n— Lo demás');
for (const c of ['reservas/r1', 'cierres/z1', 'captaciones/k1', 'ajustes/gestion', 'honorarios/2026', 'uso/a1_2026-12-22']) await debe('el asesor lee ' + c.split('/')[0], false, () => leer('ana', c));
for (const c of ['reservas/r1', 'cierres/z1', 'captaciones/k1', 'cargas/n1', 'tkfichas/100', 'honorarios/2026', 'uso/a1_2026-12-22']) await debe('recepción lee ' + c.split('/')[0], false, () => leer('recepcion', c));
for (const c of ['reservas/r1', 'cierres/z1', 'captaciones/k1', 'ajustes/gestion', 'cargas/n1', 'tkfichas/100']) await debe('la oficina lee ' + c.split('/')[0], true, () => leer('oficina', c));
for (const c of ['honorarios/2026', 'uso/a1_2026-12-22']) await debe('la oficina lee ' + c.split('/')[0], false, () => leer('oficina', c));
for (const c of ['tkfichas/100', 'cargas/n1', 'guardias/g1', 'accesos/ana@prueba.test', 'reservas/r1']) { await debe('alguien sin acceso lee ' + c.split('/')[0], false, () => leer('ajeno', c)); await debe('sin iniciar sesión lee ' + c.split('/')[0], false, () => leer('nadie', c)); }
console.log(`\n${n} pruebas, ${mal} mal`);
process.exit(mal ? 1 : 0);
