  /* ===================== Fotos por link, avisos recibidos, dueños directos y comparables ya elegidos ===================== */
  function esImgLink(u) { return /\.(jpe?g|png|webp|avif)(\?|#|$)/i.test(u) || /mlstatic\.com\/D_|imgar\.zonapropcdn|zonapropcdn\.com\/avisos|argenprop\.com\/static-content|tokkobroker\.com\/pictures|googleusercontent|imgur/i.test(u); }
  function portalDe(u) { return /mercadolibre/i.test(u) ? 'Mercado Libre' : /zonaprop/i.test(u) ? 'Zonaprop' : /argenprop/i.test(u) ? 'Argenprop' : ''; }
  /* con un aviso no alcanza el link: Mercado Libre y Zonaprop no dejan que otro programa lo lea. El botón del navegador sí puede */
  function avisoCerrado(u, por) {
    var mov = tkMovil();
    showModal((por || 'Ese portal') + ' no deja leer el aviso por link', el('div', { class: 'field' }, el('p', { text: mov ? 'Desde el celular, abrí el aviso, mantené apretada cada foto, guardala y subila con «Subir fotos».' : 'Abrí el aviso y tocá «★ Enviar a Juntos» en la barra de favoritos: trae todas las fotos y los datos de una vez. Cuando te pregunte, elegí «Es la que estoy tasando».' }), mov ? null : el('p', { class: 'sm', text: 'Otra forma: en el aviso, clic derecho sobre una foto → «Copiar imagen», y pegala acá con Ctrl + V.' })),
      [mov ? null : el('button', { type: 'button', class: 'btn ghost', text: 'No tengo el botón', onclick: function () { closeModal(null); setTimeout(bookmarkletModal, 60); } }), el('a', { class: 'btn primary', href: u, target: '_blank', rel: 'noopener', onclick: function () { setTimeout(function () { closeModal(null); }, 60); } }, 'Abrir el aviso', icon('ext', 14))].filter(Boolean));
  }
  fotosEditor = (function (o) { return function (t, list, onChange) {
    list = (list || []).slice(); var MAX = 6, box = el('div', { class: 'tas-fed', tabindex: '-1' }), fi = el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true }), fp = el('input', { type: 'file', accept: 'application/pdf', hidden: true }), url = el('input', { type: 'url', placeholder: 'O pegá el link del aviso o de una foto' }), busy = el('span', { class: 'sm', hidden: true });
    function lleno() { if (list.length < MAX) return false; toast('Hasta ' + MAX + ' fotos por propiedad.'); return true; } function fin() { busy.hidden = true; onChange(list.slice()); draw(); } function anda(x) { busy.textContent = x; busy.hidden = false; }
    async function sube(fs) { fs = Array.prototype.slice.call(fs || []).filter(function (f) { return /^image\//.test(f.type); }).slice(0, Math.max(0, MAX - list.length)); if (!fs.length) { lleno(); return; } anda('Subiendo…'); for (var i = 0; i < fs.length; i++) { try { var r = await fotoUpload(t, fs[i]); if (r) list.push(r); } catch (e) { toast('No se pudo subir una de las fotos.', { kind: 'error' }); } } fin(); }
    fi.addEventListener('change', function () { var F = Array.prototype.slice.call(fi.files || []); fi.value = ''; sube(F); });
    fp.addEventListener('change', async function () { var f = (fp.files || [])[0]; fp.value = ''; if (!f) return; anda('Sacando fotos del PDF…'); try { var rs = await fotosPdfGuardar(t, f, Math.max(0, MAX - list.length)); list = list.concat(rs); toast(rs.length ? 'Saqué ' + rs.length + (rs.length === 1 ? ' foto' : ' fotos') + ' del PDF.' : 'No encontré fotos en ese PDF.', rs.length ? undefined : { kind: 'error' }); } catch (e) { toast('No se pudo leer el PDF.', { kind: 'error' }); } fin(); });
    async function link() {
      var v = url.value.trim(); if (!/^https?:\/\//.test(v)) { toast('Pegá un link que empiece con https://', { kind: 'error' }); return; } if (lleno()) return; var por = portalDe(v);
      if (esImgLink(v)) { anda('Abriendo la foto…'); var d = await imgDim(v); if (!d) { busy.hidden = true; toast('Esa foto no se puede abrir desde acá. Copiala del aviso y pegala con Ctrl + V, o subila.', { kind: 'error' }); return; } list.push(v); url.value = ''; fin(); return; }
      if (por === 'Mercado Libre' || por === 'Zonaprop') { avisoCerrado(v, por); return; }
      anda('Buscando las fotos del aviso…'); var F = []; try { F = await fotosDeAviso(v); } catch (e) {} F = F.filter(function (u) { return list.indexOf(u) < 0; }).slice(0, MAX - list.length); if (!F.length) { busy.hidden = true; avisoCerrado(v, por); return; } list = list.concat(F); url.value = ''; toast('Traje ' + F.length + (F.length === 1 ? ' foto' : ' fotos') + ' del aviso.'); fin();
    }
    url.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); link(); } });
    /* pegar una imagen copiada, o soltarla acá */
    function pega(e) { var F = Array.prototype.slice.call((e.clipboardData || e.dataTransfer || {}).files || []); if (F.some(function (f) { return /^image\//.test(f.type); })) { e.preventDefault(); if (!lleno()) sube(F); return true; } return false; }
    box.addEventListener('paste', pega); box.addEventListener('dragover', function (e) { e.preventDefault(); box.classList.add('sobre'); }); box.addEventListener('dragleave', function () { box.classList.remove('sobre'); });
    box.addEventListener('drop', function (e) { box.classList.remove('sobre'); if (pega(e)) return; var u = (e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain') || '').split('\n')[0].trim(); if (/^https?:/.test(u)) { e.preventDefault(); url.value = u; link(); } });
    box.__pega = pega;
    function draw() {
      var malas = list.filter(function (r) { return /^https?:/.test(r) && !esImgLink(r) && portalDe(r); });
      box.replaceChildren(el('div', { class: 'tas-fts' }, list.map(function (r, i) {
        return el('div', { class: 'tas-ft' }, fotoImg(r), el('button', { type: 'button', class: 'tas-ft-x', 'aria-label': 'Quitar la foto', text: '×', onclick: function () { list.splice(i, 1); onChange(list.slice()); draw(); } }), malas.indexOf(r) >= 0 ? el('span', { class: 'tas-ft-p mal', text: 'Es un aviso, no una foto' }) : i === 0 ? el('span', { class: 'tas-ft-p', text: 'Portada' }) : el('button', { type: 'button', class: 'tas-ft-p mk', text: 'Hacer portada', title: 'Usar como foto principal', onclick: function () { var x = list.splice(i, 1)[0]; list.unshift(x); onChange(list.slice()); draw(); } }));
      }), list.length < MAX ? el('button', { type: 'button', class: 'tas-ft add', onclick: function () { fi.click(); } }, icon('plus', 18), el('span', { text: 'Subir fotos' })) : null),
        malas.length ? el('div', { class: 'banner-lite warn' }, el('span', { text: malas.length === 1 ? 'Uno de los links es de un aviso, no de una foto: por eso no se ve.' : malas.length + ' de los links son de avisos, no de fotos: por eso no se ven.' }), el('span', { class: 'row-wrap' }, el('button', { type: 'button', class: 'btn sm-btn', text: 'Traer las fotos', onclick: function () { avisoCerrado(malas[0], portalDe(malas[0])); } }), el('button', { type: 'button', class: 'btn sm-btn ghost', text: malas.length === 1 ? 'Sacarlo' : 'Sacarlos', onclick: function () { list = list.filter(function (r) { return malas.indexOf(r) < 0; }); onChange(list.slice()); draw(); } }))) : null,
        el('div', { class: 'row-wrap' }, url, el('button', { type: 'button', class: 'btn sm-btn', text: 'Agregar', onclick: link }), el('button', { type: 'button', class: 'btn sm-btn', text: 'Sacar fotos de un PDF', onclick: function () { if (!lleno()) fp.click(); } }), busy), fi, fp);
    }
    draw(); return box;
  }; })(fotosEditor);
  /* Ctrl + V en cualquier parte de la primera pestaña de la tasación */
  document.addEventListener('paste', function (e) { var b = !$('#gp').hidden && gOpen && gOpen.t === 'tas' ? $('#gpBody .tas-fed') : null; if (!b || !b.__pega || (e.target.closest && e.target.closest('.tas-fed'))) return; b.__pega(e); });

  /* ----- la propiedad que se tasa: datos traídos de Tokko ----- */
  function tasDeCap(t, p) {
    var s = (gGet('tasaciones', t.id) || t).s || {}, f = {}; function pon(k, v) { if (v != null && v !== '' && (s[k] == null || s[k] === '')) f[k] = v; }
    pon('dir', dirCorta(p.dir || '').replace(/ · /g, ' ')); pon('loc', p.loc); pon('tipo', PROP_TIPOS.filter(function (x) { return norm(x) === norm(p.tipo || ''); })[0] || (/monoamb/i.test(p.tipo || '') ? 'Departamento' : '')); pon('amb', p.amb); pon('m2c', p.supCub || p.sup); pon('m2t', p.supTot); pon('antig', p.antig); if (p.lat != null && s.lat == null) { f.lat = p.lat; f.lng = p.lng; } if (!(s.fotos || []).length && ((p.fotos || []).length || p.foto)) f.fotos = (p.fotos && p.fotos.length ? p.fotos : [p.foto]).slice(0, 6); f.tid = +p.tid || null;
    setS(t, f, true); toast('Traje los datos de ' + dirPub(p.dir || '') + ' desde Tokko. Revisalos.');
  }
  function tasMias(t) { var M = window.ASE_MODE, L = (M ? (M.portal && M.portal.cap) || [] : t.ase ? capDe(t.ase, true) : G.captaciones).filter(function (p) { return p.dir || p.titulo; }); return capUnicas(L).sort(function (a, b) { return (a.estado === 'baja' ? 1 : 0) - (b.estado === 'baja' ? 1 : 0) || (String(b.alta) < String(a.alta) ? -1 : 1); }); }
  tasInm = (function (o) { return function (t) {
    var r = o.apply(this, arguments), s = t.s || {}, pane = $('#gpBody .g-pane'); if (!pane) return r;
    try {
      if (!s.dir && !s.tid) {
        var L = tasMias(t), d = el('datalist', { id: 'tasTkDL' }, L.slice(0, 300).map(function (p) { return el('option', { value: dirCorta(p.dir || p.titulo), text: [p.loc, p.tipo, capPrecioTxt(p)].filter(Boolean).join(' · ') }); })), i = el('input', { type: 'text', class: 'g-search', list: 'tasTkDL', placeholder: 'Escribí la calle', 'aria-label': 'Buscar entre las propiedades de Tokko' });
        i.addEventListener('input', function () { var v = norm(i.value), p = L.filter(function (x) { return norm(dirCorta(x.dir || x.titulo)) === v; })[0]; if (p) tasDeCap(t, p); }); if (L.length) pane.prepend(el('div', { class: 'tk-act tas-tk' }, el('div', {}, el('b', { text: '¿Ya está cargada en Tokko?' }), el('span', { class: 'sm', text: 'Elegila y se completan los datos, las fotos y la ubicación.' })), i, d));
      }
    } catch (e) {} return r;
  }; })(tasInm);
  /* los comparables arrancan elegidos: mismo tipo, zona y tamaño */
  function tasMejores(t) {
    var s = t.s || {}, m = +s.m2c || +s.m2t, L; if (!m || !s.tipo || !(s.loc || s.lat != null)) return []; L = tasCands(t).filter(function (c) { return +c.precio && (+c.m2c || +c.m2t); });
    return L.map(function (c) { var q = Math.abs((+c.m2c || +c.m2t) / m - 1) * 2.2 + (c.km == null ? 0.7 : Math.min(c.km, 3) * 0.4) + (+s.amb && +c.amb ? Math.abs(c.amb - s.amb) * 0.35 : 0.2) + ((c.fotos || []).length ? 0 : 0.35) + (c.estado === 'vendida' ? -0.25 : 0); return [q, c]; }).filter(function (x) { return !s.tid || String(x[1].key) !== 'atk' + s.tid; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 6).map(function (x) { return x[1]; });
  }
  tasComp = (function (o) { return function (t) {
    try { if (!(t.comps || []).length && !t.autoC && (!window.ASE_MODE || aseLive())) { var B = tasMejores(t); if (B.length >= 2) { gUpd('tasaciones', t.id, { autoC: 1 }); tasAdd(gGet('tasaciones', t.id) || t, B); undoToast('Elegí ' + B.length + ' de nuestra base, parecidas en zona y tamaño. Sacá las que no sirvan y sumá otras.', function () { gUpd('tasaciones', t.id, { comps: [] }); gFill(); }); return; } } } catch (e) { console.error(e); }
    return o.apply(this, arguments);
  }; })(tasComp);

  /* ----- dueños directos: el aviso queda guardado con su recordatorio ----- */
  OPO_EV = (function (E) { var o = { contactar: 'Dueño directo, para contactar', interes: 'Interesado, coordinar la reunión' }; Object.keys(E).forEach(function (k) { o[k] = E[k]; }); return o; })(OPO_EV);
  var DUE_RE = /due[ñn]o\s+(directo|vende|alquila)|(vende|alquila|publica)\s+(su\s+)?due[ñn]o|trato directo con (el |su )?(due[ñn]o|propietari)|anunciante\s*:?\s*particular|sin intermediarios|no (se aceptan? )?inmobiliarias/i;
  function telDeTexto(x) { var L = String(x || '').match(/(?:\+?54[\s.-]*)?(?:9[\s.-]*)?\(?0?(?:11|2\d{2,3}|3\d{2,3})\)?[\s.-]*(?:15[\s.-]*)?\d{3,4}[\s.-]*\d{4}(?!\d)/g) || []; for (var i = 0; i < L.length; i++) { var d = L[i].replace(/\D/g, '').replace(/^54/, '').replace(/^9/, '').replace(/^0/, ''); if (d.length >= 10 && d.length <= 13) return L[i].trim(); } return ''; }
  function avisoClave(u) { var m = /ML[A-Z]-?(\d{6,})/i.exec(u) || /-(\d{6,})\.html/.exec(u) || /--(\d{6,})/.exec(u) || /(\d{7,})/.exec(u); return m ? (portalDe(u) || 'otro').charAt(0).toLowerCase() + m[1] : ''; }
  function dueClaves(p) { var a = avisoClave(p.url || ''), m = /^(.*?)(\d{2,5})\b/.exec(norm(p.dir || '')), K = []; if (a) K.push('a_' + a); if (m && m[1].trim().length > 2) K.push('d_' + (m[1].replace(/^(av|avenida|calle)\.? /, '').replace(/[^a-z0-9]/g, '') + m[2]).slice(0, 60)); return K; }
  /* aviso si otro asesor ya lo está trabajando (solo se guarda quién y desde cuándo) */
  async function dueOtro(p) {
    var db = tfDb(), K = dueClaves(p), me = p.ase; if (!db) return null;
    for (var i = 0; i < K.length; i++) { try { var d = await db.collection('duenos').doc(K[i]).get(), ex = d && (typeof d.exists === 'function' ? d.exists() : d.exists), x = ex ? d.data() || {} : null; if (x && x.a && x.a !== me && haceD(x.t || '') <= 90) return x; } catch (e) {} } return null;
  }
  function dueMarca(p) { var db = tfDb(); if (!db) return; dueClaves(p).forEach(function (k) { try { Promise.resolve(db.collection('duenos').doc(k).set({ a: p.ase, n: aseName(p.ase), t: todayStr() })).catch(function () {}); } catch (e) {} }); }
  async function dueGuarda(o, c, aid) {
    c = c || {}; var tx = String(o.texto || '') + ' ' + String(o.titulo || ''), id = gNewId('prelistings'), alq = /alquil/i.test(o.titulo || '') && !/venta/i.test(o.titulo || ''), hoy = todayStr();
    var p = { fecha: hoy, ase: aid, dir: c.dir || '', loc: c.loc || '', propietario: '', tel: telDeTexto(tx), url: o.url, foto: (c.fotos || o.fotos || [])[0] || o.og || '', pide: c.precio || null, pideMon: c.mon || 'U$S', tprop: opoTipoKey(c.tipo || ''), etapa: 'contactar', resultado: 'seg', op: alq ? 'alquiler' : 'venta', val: 'sis', proximo: hoy, ultimo: '', hist: [], src: 'dueno', obs: [c.tipo, c.amb ? c.amb + ' amb.' : '', c.m2c ? c.m2c + ' m²' : ''].filter(Boolean).join(' · '), creado: new Date().toISOString(), creadoPor: meNameSafe() };
    var ya = G.prelistings.filter(function (x) { return x.ase === aid && x.url && avisoClave(x.url) === avisoClave(o.url); })[0]; if (ya) { toast('Ese dueño ya lo tenés guardado.'); return ya.id; }
    var otro = await dueOtro(p); if (otro && !(await confirmBox('Ya lo está trabajando ' + (otro.n || 'otro asesor'), 'Lo guardó ' + haceTx(haceD(otro.t)) + '. Hablalo antes de llamar, así el propietario no recibe dos llamados de la oficina.', 'Guardarlo igual', false))) return null;
    gSet('prelistings', id, p); if (!otro) dueMarca(p); toast('Dueño directo guardado: ' + (p.dir || 'sin dirección') + (p.tel ? '' : '. Falta el teléfono') + '. Te aparece hoy en Inicio.', { ms: 9000, action: { label: p.tel ? 'Ver' : 'Completar', fn: function () { dueForm(gGet('prelistings', id)); } } }); try { diaRepinta(); } catch (e) {} return id;
  }
  async function dueForm(p) {
    if (!p) return; var n = el('input', { type: 'text', value: p.propietario || '' }), t = el('input', { type: 'tel', value: p.tel || '' }), d = el('input', { type: 'text', value: p.dir || '' }), l = el('input', { type: 'text', value: p.loc || '' }), pr = el('input', { type: 'text', inputmode: 'numeric', value: p.pide ? fmtN(p.pide) : '' }), nt = el('textarea', { rows: 2 }); nt.value = p.obs || '';
    var r = await showModal('Dueño directo', el('div', { class: 'field' }, p.foto || p.url ? el('div', { class: 'seg-q' }, p.foto ? el('img', { src: p.foto, alt: '', referrerpolicy: 'no-referrer' }) : null, el('div', {}, el('b', { text: p.dir || 'Aviso' }), p.url ? el('a', { class: 'sm', href: p.url, target: '_blank', rel: 'noopener', text: 'Ver el aviso ↗' }) : null)) : null, el('div', { class: 'grid' }, fld('Nombre', n), fld('Teléfono', t)), el('div', { class: 'grid' }, fld('Dirección', d), fld('Localidad', l)), fld('Pide (' + (p.pideMon || 'U$S') + ')', pr), fld('Nota', nt)), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { closeModal(true); } })]);
    if (r) { gUpd('prelistings', p.id, { propietario: n.value.trim(), tel: t.value.trim(), dir: d.value.trim(), loc: l.value.trim(), pide: numIn(pr.value) || null, obs: nt.value.trim() }); toast('Guardado.'); diaRepinta(); }
  }
  async function dueLink(aid) {
    var u = el('input', { type: 'url', placeholder: 'https://…' }), t = el('input', { type: 'tel', placeholder: 'Teléfono' }), d = el('input', { type: 'text', placeholder: 'Calle y altura' }), l = el('input', { type: 'text', placeholder: 'Localidad' }), pr = el('input', { type: 'text', inputmode: 'numeric', placeholder: 'Cuánto pide' });
    var r = await showModal('Cargar un dueño directo', el('div', { class: 'field' }, el('p', { class: 'sm', text: 'Más rápido desde la computadora: en el aviso, tocá «★ Enviar a Juntos» y se carga solo.' }), el('div', { class: 'grid' }, fld('Dirección', d), fld('Localidad', l)), el('div', { class: 'grid' }, fld('Teléfono', t), fld('Precio en U$S', pr)), fld('Link del aviso', u)), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { if (!d.value.trim() && !u.value.trim()) { d.focus(); return; } closeModal(true); } })]);
    if (r) dueGuarda({ url: u.value.trim(), texto: t.value, titulo: '' }, { dir: d.value.trim(), loc: l.value.trim(), precio: numIn(pr.value) || null }, aid);
  }
  aseOpoTab = (function (o) { return function (a) {
    var r = o.apply(this, arguments);
    try { var pane = $('#gpBody .g-pane'), D = G.prelistings.filter(function (p) { return p.ase === a.id && p.etapa === 'contactar'; }), vivo = !window.ASE_MODE || aseLive(); if (pane && vivo) pane.prepend(el('div', { class: 'tk-act opo-a' }, el('div', {}, el('b', { text: D.length ? D.length + (D.length === 1 ? ' dueño directo para contactar' : ' dueños directos para contactar') : 'Dueños directos' }), el('span', { class: 'sm', text: 'En el aviso de un dueño, tocá «★ Enviar a Juntos»: queda acá con foto, precio y recordatorio.' })), el('span', { class: 'row-wrap' }, tkMovil() ? null : el('button', { type: 'button', class: 'btn ghost sm-btn', text: 'Instalar el botón', onclick: bookmarkletModal }), el('button', { type: 'button', class: 'btn sm-btn', text: 'Cargar a mano', onclick: function () { dueLink(a.id); } })))); } catch (e) {}
    return r;
  }; })(aseOpoTab);

  /* ----- qué es el aviso que llegó: la propiedad que se está tasando, un comparable o un dueño directo ----- */
  async function avisoQueEs(o, t, inm) {
    var s = (t && t.s) || {}, tit = (o.titulo || '').replace(/\s*[|·-]\s*(Mercado ?Libre|Zonaprop|Argenprop).*$/i, '').slice(0, 90);
    return showModal('¿Qué es este aviso?', el('div', { class: 'field' }, el('div', { class: 'seg-q' }, o.og || (o.fotos || [])[0] ? el('img', { src: o.og || o.fotos[0], alt: '', referrerpolicy: 'no-referrer', onerror: function (e) { e.target.remove(); } }) : null, el('div', {}, el('b', { text: tit || 'Aviso' }), el('span', { class: 'sm', text: portalDe(o.url) || 'Portal' }))),
      el('div', { class: 'av-que' }, inm ? el('button', { type: 'button', class: 'btn primary', text: 'Es la que estoy tasando' + (s.dir ? ' (' + s.dir + ')' : ''), onclick: function () { closeModal('inm'); } }) : null, t ? el('button', { type: 'button', class: 'btn' + (inm ? '' : ' primary'), text: 'Es un comparable' + (s.dir ? ' para ' + s.dir : ''), onclick: function () { closeModal('comp'); } }) : null, el('button', { type: 'button', class: 'btn' + (t ? '' : ' primary'), text: 'Es un dueño directo, para contactar', onclick: function () { closeModal('due'); } }))), [el('button', { type: 'button', class: 'btn ghost', text: 'No guardarlo', onclick: function () { closeModal(null); } })]);
  }
  var AV_ULT = {};   /* si llegan varios seguidos sin una tasación abierta, pregunta solo por el primero */
  function aseDelAviso(t) { var M = window.ASE_MODE; if (M) return M.asesorId; return t && t.ase || ''; }
  impRun = (function (o) { return async function () {
    if (impBusy || !impQ.length || !(gReady.tasaciones || (aseLive() && aseDb))) return o.apply(this, arguments); var queda = [], abierta = gOpen && gOpen.t === 'tas' && !$('#gp').hidden ? gGet('tasaciones', gOpen.id) : null; impBusy = true;
    try {
      while (impQ.length) {
        var x = impQ.shift(), t = abierta || (tasActiva() ? gGet('tasaciones', tasActiva()) : null), duenio = DUE_RE.test(String(x.texto || '').slice(0, 9000) + ' ' + (x.titulo || '')), inm = !!abierta && (gOpen.tab || 'inm') === 'inm', que = 'comp';
        if (inm || !abierta) { var igual = !inm && !duenio && t && AV_ULT.id === t.id && Date.now() - AV_ULT.t < 6e5; if (!abierta && !inm && duenio && window.ASE_MODE) que = 'due'; else if (!igual) que = await avisoQueEs(x, t, inm); if (!abierta && t && que === 'comp') AV_ULT = { id: t.id, t: Date.now() }; } if (!que) continue; if (que === 'comp') { queda.push(x); continue; }
        toast('Leyendo el aviso…'); var c = await compDeCopiado(x);
        if (que === 'due') { var aid = aseDelAviso(null) || await aseElegir('¿Para qué asesor es?'); if (aid) await dueGuarda(x, c, aid); continue; }
        var cur = (gGet('tasaciones', t.id) || t).s || {}, f = {}, viejas = (cur.fotos || []).filter(function (u) { return esImgLink(u) || !/^https?:/.test(u); }); [['dir', c.dir], ['loc', listItems('localidades').filter(function (l) { return norm(l) === norm(c.loc || ''); })[0] || c.loc], ['tipo', c.tipo], ['amb', c.amb], ['dorm', c.dorm], ['banos', c.banos], ['m2c', c.m2c], ['m2t', c.m2t], ['antig', c.antig]].forEach(function (k) { if (k[1] && (cur[k[0]] == null || cur[k[0]] === '')) f[k[0]] = k[1]; });
        var F = (c.fotos || []).filter(function (u) { return viejas.indexOf(u) < 0; }); f.fotos = viejas.concat(F).slice(0, 6); setS(t, f, true); toast(F.length ? 'Listo: ' + F.length + (F.length === 1 ? ' foto' : ' fotos') + ' y los datos del aviso.' : 'Traje los datos, pero el aviso no tenía fotos para copiar.', F.length ? undefined : { kind: 'error' });
      }
    } catch (e) { console.error(e); } finally { impBusy = false; }
    if (queda.length) { queda.forEach(function (q) { impQ.push(q); }); return o.apply(this, arguments); }
  }; })(impRun);
  function aseElegir(tit) { var A = G.asesores.filter(function (a) { return a.activo !== false; }).sort(function (a, b) { return aseFull(a).localeCompare(aseFull(b), 'es'); }), s = el('select', { 'aria-label': 'Asesor' }, [el('option', { value: '', text: 'Elegí…' })].concat(A.map(function (a) { return el('option', { value: a.id, text: aseFull(a) }); }))); return showModal(tit, el('div', { class: 'field' }, s), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Seguir', onclick: function () { if (s.value) closeModal(s.value); else s.focus(); } })]); }
