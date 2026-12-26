/* ======================= Papeles de cada propiedad =======================
   Título, DNI, plano, autorización… Quedan en la plataforma (colección «legajos», una carpeta por propiedad) y no pasan a Tokko.
   Acá se hacen dos cosas: cuando una propiedad entra a Tokko, lo que se subió al cargarla pasa a su carpeta; y de cada papel queda una copia en el Drive de la oficina. */
var CARPETA_PAPELES = 'Papeles de las propiedades (Juntos Gestión)';
var LEG_NOM_ = { aut: 'Autorización', tit: 'Título', dni: 'DNI', plano: 'Plano', regl: 'Reglamento', exp: 'Expensas', imp: 'Impuestos y servicios', otro: 'Otro' };
function legLee_(id) { try { return doc_(pedir_(base_() + 'legajos/' + id)); } catch (e) { if (/NOT_FOUND|not found/i.test(e.message)) return null; throw e; } }
function legPon_(id, f) { var F = {}, k = Object.keys(f); k.forEach(function (q) { F[q] = enc_(f[q]); }); pedir_(base_() + 'legajos/' + id + '?' + k.map(function (q) { return 'updateMask.fieldPaths=' + q; }).join('&'), { method: 'patch', payload: JSON.stringify({ fields: F }) }); }
/* los archivos llevan el asesor: así cada uno ve solo los de sus propiedades */
function legArchAse_(docs, ase) {
  docs.forEach(function (x) {
    var W = []; for (var i = 0; i < (x.n || 1); i++) W.push({ update: { name: 'projects/' + PROJECT_ID + '/databases/(default)/documents/cararch/' + x.id + '_' + i, fields: { ase: enc_(ase) } }, updateMask: { fieldPaths: ['ase'] }, currentDocument: { exists: true } });
    try { pedir_(base_().replace(/\/documents\/$/, '/documents:commit'), { method: 'post', payload: JSON.stringify({ writes: W }) }); } catch (e) { console.warn('Papeles: ' + (x.nom || x.id) + ' no se encontró'); }
  });
}
/* la propiedad ya está en Tokko: lo que se subió al cargarla pasa a su carpeta. Si ya había algo, se suma */
function legPasa_(c, tid, dir) {
  var D = c.docs || []; if (!+tid || (!D.length && !(c.tit || []).length && !Object.keys(c.esc || {}).length)) return false;
  var id = 'tk' + (+tid), a = legLee_(id) || {}, ya = {}; (a.docs || []).forEach(function (x) { ya[x.id] = 1; }); var ase = a.ase || c.ase || '';
  legPon_(id, { tid: +tid, car: c.id, ase: ase, dir: a.dir || dir || '', docs: (a.docs || []).concat(D.filter(function (x) { return !ya[x.id]; })), lec: Object.assign({}, c.lec || {}, a.lec || {}), tit: (a.tit || []).length ? a.tit : c.tit || [], esc: Object.assign({}, c.esc || {}, a.esc || {}), u: new Date().toISOString(), por: 'Juntos Gestión' });
  legArchAse_(D, ase); legCola_(id); return true;
}
function legCola_(id) { pedir_(base_() + 'cola/leg' + id, { method: 'patch', payload: JSON.stringify({ fields: { k: enc_('leg'), id: enc_(id), t: enc_(new Date().toISOString()) } }) }); }
/* cambió de asesor: los papeles van con la propiedad */
function legAse_(id, ase, d) { d = d || legLee_(id); if (!d || !ase || d.ase === ase) return; legPon_(id, { ase: ase }); legArchAse_(d.docs || [], ase); }

/* ---------- la copia en Drive ---------- */
function legDir_(id) { if (!id) return null; try { var f = DriveApp.getFolderById(id); return f.isTrashed() ? null : f; } catch (e) { return null; } }
function legRaiz_() { var pr = PropertiesService.getScriptProperties(), f = legDir_(pr.getProperty('legRaiz')); if (!f) { f = DriveApp.createFolder(CARPETA_PAPELES); pr.setProperty('legRaiz', f.getId()); } return f; }
function legNom_(x) { var t = LEG_NOM_[x.t] || 'Sin clasificar', n = String(x.nom || 'archivo').replace(/[\\\/:*?"<>|]+/g, ' ').trim(); return normTxt_(n).indexOf(normTxt_(t)) === 0 ? n : t + ' - ' + n; }
function legDrive_(id) {
  if (!/^tk\d+$/.test(String(id))) return 0; var ca = CacheService.getScriptCache(), k = 'leg' + id, t0 = Date.now(), hechos = 0; if (ca.get(k)) return 0; ca.put(k, '1', 330);   // otra pasada la está copiando y al final vuelve a mirar
  try {
    for (var v = 0; v < 4; v++) {
      var d = legLee_(id); if (!d) return hechos; var dv = d.dv || {}, D = (d.docs || []).filter(function (x) { return !x.del; }), viv = {}, n = 0; D.forEach(function (x) { viv[x.id] = 1; });
      var falta = D.filter(function (x) { return !dv[x.id]; }), otro = D.filter(function (x) { return dv[x.id] && dv[x.id].t !== (x.t || ''); }), sobra = Object.keys(dv).filter(function (q) { return !viv[q]; }); if (!falta.length && !otro.length && !sobra.length) return hechos;
      var dir = legDir_(d.dvc); if (!dir && falta.length) dir = legRaiz_().createFolder(String(d.dir || 'Propiedad').replace(/[\\\/:*?"<>|]+/g, ' ').trim() + ' (N.º ' + d.tid + ')');
      falta.forEach(function (x) { if (Date.now() - t0 > 200000) return; try { dv[x.id] = { f: dir.createFile(rbArch_(x, legNom_(x))).getId(), t: x.t || '' }; n++; } catch (e) { console.warn('Papeles, ' + (d.dir || id) + ': ' + (x.nom || x.id) + ': ' + e.message); } });
      otro.forEach(function (x) { try { DriveApp.getFileById(dv[x.id].f).setName(legNom_(x)); } catch (e) {} dv[x.id].t = x.t || ''; n++; });
      sobra.forEach(function (q) { try { DriveApp.getFileById(dv[q].f).setTrashed(true); } catch (e) {} delete dv[q]; n++; });   // se quitó en la plataforma: la copia va a la papelera
      if (!n) return hechos; hechos += n; legPon_(id, { dv: dv, dvc: dir ? dir.getId() : d.dvc || '', dvT: new Date().toISOString() });
    } return hechos;
  } finally { ca.remove(k); }
}
/* una vez por día: lo que quedó sin pasar a su carpeta, los cambios de asesor y las copias que falten */
function legRepaso_() {
  var pr = PropertiesService.getScriptProperties(), hoy = avHoy_(), t0 = Date.now(), n = 0; if (avMin_() < 390 || pr.getProperty('legRepaso') === hoy) return; pr.setProperty('legRepaso', hoy);
  try { opoCopia_(); } catch (e) { console.warn('Oportunidades: ' + e.message); }
  try { firCopia_(); } catch (e) { console.warn('Firmados: ' + e.message); }
  listaCruda_('cargas').forEach(function (c) { if (c.ed || !+c.tid || c.leg || !(c.docs || []).length) return; try { if (legPasa_(c, c.tid, legTit_(c))) rbSet_(c, { leg: 1 }); } catch (e) { console.warn('Papeles: ' + e.message); } });
  var L = listaCruda_('legajos'); if (!L.length) return; var A = {}, r = pedir_(base_().replace(/\/documents\/$/, '/documents:runQuery'), { method: 'post', payload: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'captaciones' }], select: { fields: [{ fieldPath: 'ase' }, { fieldPath: 'aseM' }, { fieldPath: 'prod' }] } } }) }); (Array.isArray(r) ? r : []).forEach(function (x) { if (x.document) { var o = doc_(x.document), m = o.aseM; A[o.id] = (m && m.a && m.prod === (o.prod || '') ? m.a : o.ase) || ''; } });   // si la oficina la asignó a mano, vale eso
  L.forEach(function (d) { try { if (A[d.id] && A[d.id] !== d.ase) legAse_(d.id, A[d.id], d); } catch (e) { console.warn('Papeles: ' + e.message); } });
  L.forEach(function (d) { var dv = d.dv || {}; if (Date.now() - t0 < 180000 && (d.docs || []).some(function (x) { return !x.del && !dv[x.id]; })) { try { n += legDrive_(d.id); } catch (e) { console.warn('Papeles, copia de ' + (d.dir || d.id) + ': ' + e.message); } } }); if (n) console.log('Papeles copiados a Drive: ' + n);
}
/* ---------- lo que se sube a la ficha de una oportunidad (un ACM, la escritura, un plano): también queda copia en Drive ---------- */
function opoCopia_() {
  var pr = PropertiesService.getScriptProperties(), t0 = Date.now(), n = 0, ayer = Utilities.formatDate(new Date(Date.now() - 4 * 864e5), 'UTC', "yyyy-MM-dd'T'HH:mm"), raiz = null;
  ['prelistings', 'actividad'].forEach(function (col) {
    buscar_(col, [['archT', '>=', ayer]]).forEach(function (o) {
      var dv = o.archDv || {}, L = (o.arch || []).filter(function (y) { return y && !y.u && y.id && !dv[y.id]; }); if (!L.length || Date.now() - t0 > 150000) return;
      try {
        raiz = raiz || legDir_(pr.getProperty('opoRaiz')); if (!raiz) { raiz = DriveApp.createFolder('Archivos de Oportunidades (Juntos Gestión)'); pr.setProperty('opoRaiz', raiz.getId()); }
        var dir = legDir_(o.archDir) || raiz.createFolder(String([o.dir, o.propietario || o.quien].filter(Boolean).join(' - ') || 'Sin nombre').replace(/[\\\/:*?"<>|]+/g, ' ').slice(0, 90).trim()), h = 0;
        L.forEach(function (y) { try { dv[y.id] = dir.createFile(rbArch_(y, String(y.nom || 'archivo').replace(/[\\\/:*?"<>|]+/g, ' ').trim())).getId(); h++; } catch (e) { console.warn('Oportunidades, ' + (y.nom || y.id) + ': ' + e.message); } });
        if (h) { pedir_(base_() + col + '/' + o.id + '?updateMask.fieldPaths=archDv&updateMask.fieldPaths=archDir&currentDocument.exists=true', { method: 'patch', payload: JSON.stringify({ fields: { archDv: enc_(dv), archDir: enc_(dir.getId()) } }) }); n += h; }
      } catch (e) { console.warn('Oportunidades, copia: ' + e.message); }
    });
  });
  if (n) console.log('Archivos de oportunidades copiados a Drive: ' + n);
}
/* ---------- los documentos firmados de cada operación (reserva, aceptación, refuerzo…): copia en Drive, una carpeta por operación ----------
   La autorización de una propiedad publicada ya se copia con sus papeles. Lo que se quita en la plataforma va a la papelera de Drive. */
function firCopia_() {
  var pr = PropertiesService.getScriptProperties(), t0 = Date.now(), n = 0, raiz = null, desde = Utilities.formatDate(new Date(Date.now() - 4 * 864e5), 'UTC', "yyyy-MM-dd'T'HH:mm");
  buscar_('papeles', [['firT', '>=', desde]]).forEach(function (o) {
    var F = o.F || {}, dv = o.firDv || {}, V = Object.keys(F).filter(function (id) { return !F[id].z && !(F[id].p === 'aut' && o.tid); }), falta = V.filter(function (id) { return !dv[id]; }), sobra = Object.keys(dv).filter(function (id) { return dv[id] && V.indexOf(id) < 0; }); if ((!falta.length && !sobra.length) || Date.now() - t0 > 150000) return;
    try {
      raiz = raiz || legDir_(pr.getProperty('firRaiz')); if (!raiz) { raiz = DriveApp.createFolder('Documentos firmados (Juntos Gestión)'); pr.setProperty('firRaiz', raiz.getId()); }
      var q = ((o.P || {}).c || []).map(function (y) { return y.n; }).filter(Boolean).join(' y '), dir = legDir_(o.firDir) || raiz.createFolder(String([o.dir, q].filter(Boolean).join(' - ') || 'Sin dirección').replace(/[\\\/:*?"<>|\s]+/g, ' ').slice(0, 90).trim()), h = 0;
      falta.forEach(function (id) { try { dv[id] = dir.createFile(rbArch_({ id: id, n: F[id].n, nom: F[id].nom }, String(F[id].nom || 'Documento firmado.pdf').replace(/[\\\/:*?"<>|]+/g, ' ').trim())).getId(); h++; } catch (e) { console.warn('Firmados, ' + (F[id].nom || id) + ': ' + e.message); } });
      sobra.forEach(function (id) { try { DriveApp.getFileById(dv[id]).setTrashed(true); } catch (e) {} delete dv[id]; h++; });
      if (h) { pedir_(base_() + 'papeles/' + o.id + '?updateMask.fieldPaths=firDv&updateMask.fieldPaths=firDir&currentDocument.exists=true', { method: 'patch', payload: JSON.stringify({ fields: { firDv: enc_(dv), firDir: enc_(dir.getId()) } }) }); n += h; }
    } catch (e) { console.warn('Firmados, copia: ' + e.message); }
  });
  if (n) console.log('Documentos firmados copiados a Drive: ' + n);
}
function legTit_(c) { var d = c.dir || {}; return [[d.calle, d.nro].filter(Boolean).join(' '), [d.piso ? 'Piso ' + d.piso : '', d.depto || ''].filter(Boolean).join(' ')].filter(Boolean).join(' - ') || c.titulo || ''; }
