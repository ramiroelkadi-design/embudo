// Prueba de firestore.rules contra el emulador: qué puede y qué no puede hacer cada uno. Corre antes de publicar las reglas
// (.github/workflows/reglas-firestore.yml). Los mails son inventados; los de verdad no están en el repositorio.
const P = 'demo-juntos', RAIZ = `http://${process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080'}/v1/projects/${P}/databases/(default)/documents`;
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (uid, email) => { const t = Math.floor(Date.now() / 1000); return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ iss: 'https://securetoken.google.com/' + P, aud: P, sub: uid, user_id: uid, email, email_verified: true, auth_time: t, iat: t, exp: t + 3600, firebase: { sign_in_provider: 'password', identities: {} } })}.`; };
const val = v => v === null ? { nullValue: null } : typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { integerValue: String(v) } : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : { mapValue: { fields: campos(v) } };
const campos = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));
const QUIEN = { admin: 'owner', oficina: token('of', 'oficina@prueba.test'), recepcion: token('re', 'recepcion@prueba.test'), ana: token('ua', 'ana@prueba.test'), beto: token('ub', 'beto@prueba.test'), ajeno: token('ux', 'ajeno@prueba.test'), nadie: '' };
async function pide(quien, met, ruta, cuerpo) { const r = await fetch(RAIZ + ruta, { method: met, headers: Object.assign({ 'Content-Type': 'application/json' }, QUIEN[quien] ? { Authorization: 'Bearer ' + QUIEN[quien] } : {}), body: cuerpo ? JSON.stringify(cuerpo) : undefined }); const t = await r.text(); if (!r.ok && r.status !== 403 && r.status !== 404) throw new Error(met + ' ' + ruta + ' → ' + r.status + ' ' + t.slice(0, 200)); return r.status; }
const poner = (q, ruta, o) => pide(q, 'PATCH', '/' + ruta, { fields: campos(o) }), leer = (q, ruta) => pide(q, 'GET', '/' + ruta), sacar = (q, ruta) => pide(q, 'DELETE', '/' + ruta);
const lista = (q, col, ase) => pide(q, 'POST', ':runQuery', { structuredQuery: Object.assign({ from: [{ collectionId: col }] }, ase ? { where: { fieldFilter: { field: { fieldPath: 'ase' }, op: 'EQUAL', value: { stringValue: ase } } } } : {}) });
let n = 0, mal = 0;
async function debe(que, puede, hace) { const s = await hace(), ok = (s !== 403) === puede; n++; if (!ok) mal++; console.log((ok ? 'ok   ' : 'MAL  ') + (puede ? 'puede     ' : 'no puede  ') + que + (ok ? '' : '  (respondió ' + s + ')')); }

// punto de partida, cargado como administrador
const base = { 'accesos/ana@prueba.test': { asesorId: 'a1' }, 'accesos/beto@prueba.test': { asesorId: 'b1' }, 'tkfichas/100': { ase: 'a1', st: 2, j: '{}' }, 'tkfichas/101': { ase: 'a1', st: 4, j: '{}' }, 'tkfichas/102': { ase: 'a1', j: '{}' }, 'tkfichas/103': { ase: 'a1', st: 1, j: '{}' }, 'tkfichas/200': { ase: 'b1', st: 2, j: '{}' },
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
await debe('el asesor lee su ficha', true, () => leer('ana', 'tkfichas/100'));
await debe('el asesor lee la de otro', false, () => leer('ana', 'tkfichas/200'));
await debe('el asesor escribe su ficha', false, () => poner('ana', 'tkfichas/101', { ase: 'a1', st: 2 }));
await debe('el asesor lista las suyas', true, () => lista('ana', 'tkfichas', 'a1'));
await debe('el asesor anota una consulta suya', true, () => poner('ana', 'consultas/c1', { ase: 'a1', i: { x: '1' }, s: { x: { e: 'Evolucionando' } } }));
await debe('el asesor cambia lo que vino de Tokko', false, () => poner('ana', 'consultas/c1', { ase: 'a1', i: { x: '2' } }));
await debe('otro asesor anota esa consulta', false, () => poner('beto', 'consultas/c1', { ase: 'a1', i: { x: '1' }, s: {} }));

console.log('\n— Lo demás');
for (const c of ['reservas/r1', 'cierres/z1', 'captaciones/k1', 'ajustes/gestion', 'honorarios/2026', 'uso/a1_2026-12-22']) await debe('el asesor lee ' + c.split('/')[0], false, () => leer('ana', c));
for (const c of ['reservas/r1', 'cierres/z1', 'captaciones/k1', 'cargas/n1', 'tkfichas/100', 'honorarios/2026', 'uso/a1_2026-12-22']) await debe('recepción lee ' + c.split('/')[0], false, () => leer('recepcion', c));
for (const c of ['reservas/r1', 'cierres/z1', 'captaciones/k1', 'ajustes/gestion', 'cargas/n1', 'tkfichas/100']) await debe('la oficina lee ' + c.split('/')[0], true, () => leer('oficina', c));
for (const c of ['honorarios/2026', 'uso/a1_2026-12-22']) await debe('la oficina lee ' + c.split('/')[0], false, () => leer('oficina', c));
for (const c of ['tkfichas/100', 'cargas/n1', 'guardias/g1', 'accesos/ana@prueba.test', 'reservas/r1']) { await debe('alguien sin acceso lee ' + c.split('/')[0], false, () => leer('ajeno', c)); await debe('sin iniciar sesión lee ' + c.split('/')[0], false, () => leer('nadie', c)); }
console.log(`\n${n} pruebas, ${mal} mal`);
process.exit(mal ? 1 : 0);
