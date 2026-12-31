  /* ===================== Conexión directa con Tokko: lo aprobado se carga solo =====================
     Entra una tarea automática (apps-script/Tokko.gs) con el usuario que se escribe acá. La clave se cierra en este navegador con la llave
     pública de esa tarea: en la base queda ilegible unos segundos y la abre solo ella. */
  ICONS.plug = '<path d="M9 2v6M15 2v6"/><path d="M6 8h12v3a6 6 0 0 1-12 0z"/><path d="M12 17v5"/>';
  function rob() { return gConf.tkRob || {}; }
  function robOn() { return !!rob().on; }
  function robTodo() { return robOn() && rob().modo === 'todo'; }
  /* en prueba pasa solo las propiedades cuya calle empieza con «Prueba Juntos» */
  function robVa(c) { var d = (c.ed ? (c.b || {}).dir : c.dir) || {}; return robOn() && (rob().modo === 'todo' || /^prueba juntos/i.test(d.calle || '')); }
  edPaseOn = (function (o) { return function () { return robTodo() || o.apply(this, arguments); }; })(edPaseOn);
  /* lo que la tarea automática tiene que hacer ya: lo mira cada minuto */
  function colaPon(o) {
    var db = tfDb(); if (!db || (window.ASE_MODE && !aseLive())) return Promise.resolve(false); var id = uid() + Date.now().toString(36);
    return db.collection('cola').doc(id).set(JSON.parse(JSON.stringify(Object.assign({ t: new Date().toISOString() }, o)))).then(function () { return true; }, function (e) { console.warn('cola', o.k, e && e.code); return false; });
  }
  function robPide(c, callado) {
    var f = c.rbE || c.rbNo || (c.tkMal || []).length ? carSet(c, { rbE: '', rbNo: 0, tkMal: [] }) : Promise.resolve();
    Promise.resolve(f).then(function () { return colaPon({ k: 'tk', id: c.id }); }); if (!callado) toast('Listo. Se carga en Tokko en un minuto.');
  }
  tkPasaYa = (function (o) { return function (tarea, id) { var c = gGet('cargas', id); if (c && robVa(c)) { robPide(c); return; } return o.apply(this, arguments); }; })(tkPasaYa);
  tkEmpuja = (function (o) { return function () { if (robTodo()) return; return o.apply(this, arguments); }; })(tkEmpuja);
  edPone = (function (o) { return function (c, f) { return o.apply(this, arguments).then(function (r) { if (r === 'si' && f.estado === 'aprobada' && window.ASE_MODE && robVa(c)) colaPon({ k: 'tk', id: c.id }); return r; }); }; })(edPone);
  edPasaAse = (function (o) { return async function () { var id = await o.apply(this, arguments), c = id && gGet('cargas', id); if (c && c.estado === 'aprobada' && robVa(c)) robPide(c, true); return id; }; })(edPasaAse);
  buildPortal = (function (o) { return function (a) { var P = o.apply(this, arguments); if (robOn()) P.conf = Object.assign({}, P.conf || {}, { tkRob: { on: 1, modo: rob().modo || '' } }); if (gConf.sinCopia) P.conf = Object.assign({}, P.conf || {}, { sinCopia: true }); return P; }; })(buildPortal);
  /* lo que necesita que alguien lo mire: puede estar repetida o Tokko no la aceptó */
  function robMira(c) { return !!((c.dup && !c.dupOk) || c.rbNo || c.rbE || (c.tkMal || []).length); }
  function robPasa(c) { return c.estado === 'aprobada' && edPasando(c) && c.pasa.k === 'robot' ? c.pasa.p || 'Pasando a Tokko' : ''; }
  carTagDe = (function (o) { return function (c) { var p = robPasa(c); return p ? ['soon', window.ASE_MODE ? 'Pasando a Tokko' : p] : !window.ASE_MODE && c.estado === 'aprobada' && robVa(c) ? (c.dup && !c.dupOk ? ['warn', 'Puede estar repetida'] : c.rbNo ? ['late', 'No se pudo pasar'] : ['soon', 'En camino a Tokko']) : o.apply(this, arguments); }; })(carTagDe);
  edTagDe = (function (o) { return function (c) { var p = robPasa(c); return p ? ['soon', window.ASE_MODE ? 'Pasando a Tokko' : p] : !window.ASE_MODE && c.estado === 'aprobada' && robVa(c) && !c.choque && !(c.tkMal || []).length ? (c.rbNo ? ['late', 'No se pudo pasar'] : ['soon', 'En camino a Tokko']) : o.apply(this, arguments); }; })(edTagDe);

  /* ----- el sobre: se cierra acá y lo abre solo la tarea automática ----- */
  function b64u(b) { var s = ''; new Uint8Array(b).forEach(function (x) { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function deB64u(t) { var s = atob(String(t).replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  async function robSobre(o) {
    var d = await gDb.collection('ajustes').doc('llaves').get(), L = (d && d.data && d.data()) || {}; if (!L.tk) throw new Error('La tarea automática todavía no arrancó. Probá en 15 minutos.');
    var W = crypto.subtle, T = new TextEncoder(), pub = await W.importKey('raw', deB64u(L.tk), { name: 'ECDH', namedCurve: 'P-256' }, false, []), k = await W.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    var x = await W.deriveBits({ name: 'ECDH', public: pub }, k.privateKey, 256), sal = crypto.getRandomValues(new Uint8Array(16)), h = await W.importKey('raw', x, 'HKDF', false, ['deriveBits']), m = new Uint8Array(await W.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info: T.encode('juntos-tokko') }, h, 224));
    var a = await W.importKey('raw', m.slice(0, 16), 'AES-GCM', false, ['encrypt']), c = await W.encrypt({ name: 'AES-GCM', iv: m.slice(16, 28) }, a, T.encode(JSON.stringify(o))); return { k: 'cred', e: b64u(await W.exportKey('raw', k.publicKey)), s: b64u(sal), d: b64u(c) };
  }
  var ROB_ESP = 0;   /* esperando que se pruebe el usuario */
  function robConecta() {
    var u = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', name: 'tk-u' }), p = el('input', { type: 'password', autocomplete: 'new-password', name: 'tk-p' }), msg = el('p', { class: 'hint err', hidden: true }), b = el('button', { type: 'button', class: 'btn primary', text: 'Conectar', onclick: va });
    async function va() {
      if (!u.value.trim() || !p.value) { (u.value.trim() ? p : u).focus(); return; } b.disabled = true; b.textContent = 'Guardando…';
      try { var o = await robSobre({ u: u.value.trim(), p: p.value }); p.value = ''; if (!(await colaPon(o))) throw new Error('No se pudo guardar. Revisá la conexión.'); ROB_ESP = Date.now(); closeModal(true); gRenderView(); setTimeout(function () { if (ROB_ESP) gRenderView(); }, 18e4); }
      catch (e) { msg.textContent = e.message; msg.hidden = false; b.disabled = false; b.textContent = 'Conectar'; }
    }
    p.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); va(); } });
    showModal('Conectar con Tokko', el('div', { class: 'field' }, el('p', { class: 'sm', text: 'Tiene que ser un usuario administrador, para poder cargar las propiedades de todos. Lo mejor es uno solo para la plataforma: Tokko permite una sesión por usuario, así que con el tuyo te la va a cerrar cada vez que cargue algo.' }), fld('Usuario', u), fld('Contraseña', p), el('p', { class: 'sm', text: 'La contraseña sale cifrada y no la puede ver nadie de la oficina. Si la cambiás en Tokko, hay que escribirla de nuevo acá.' }), msg),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), b]); setTimeout(function () { u.focus(); }, 40);
  }
  /* Tokko permite una sola sesión por usuario: si está conectado el de una persona, cada vez que la plataforma carga algo se cierra la suya */
  function robDeAlguien() {
    var n = norm(rob().u).replace(/[^a-z]/g, ''), mia = ''; if (!n) return false; try { mia = String(window.claude.standalone.email() || '').split('@')[0]; } catch (e) {}
    return n === norm(mia).replace(/[^a-z]/g, '') || G.asesores.some(function (a) { return norm(aseFull(a)).replace(/[^a-z]/g, '') === n; });
  }
  function robAparte() {
    showModal('Un usuario de Tokko para la plataforma', el('div', { class: 'field' }, el('p', { text: 'Tokko permite una sola sesión por usuario. Mientras use el tuyo, cada vez que la plataforma carga algo se cierra tu sesión.' }), el('ol', { class: 'rob-ol' }, ['En Tokko, creá un usuario administrador solo para esto. Por ejemplo, «Juntos Gestión».', 'Acá, tocá «Conectar ese usuario» y escribí su contraseña.', 'Listo: tu sesión de Tokko no se cierra más.'].map(function (t) { return el('li', { text: t }); }))),
      [el('button', { type: 'button', class: 'btn ghost', text: 'Ahora no', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Conectar ese usuario', onclick: function () { closeModal(null); setTimeout(robConecta, 0); } })]);
  }
  async function robCambia(todo) {
    if (todo && !(await confirmBox('¿Pasar a Tokko todo lo que se apruebe?', 'Las propiedades nuevas se crean cuando la oficina las aprueba, y los cambios y las bajas de cada asesor pasan en el momento. Ya probaste con una de prueba, ¿no?', 'Sí, pasar todo', false))) return;
    gSaveConf({ tkRob: Object.assign({}, rob(), { modo: todo ? 'todo' : 'prueba' }), tkSolo: false }); try { portalSync(); } catch (e) {} toast(todo ? 'Listo. Lo que se apruebe pasa solo.' : 'En prueba: pasa solo lo que empiece con «Prueba Juntos».'); if (todo) { var L = G.cargas.filter(function (c) { return c.estado === 'aprobada'; }); if (L.length) colaPon({ k: 'tk', id: L[0].id }); } gRenderView();
  }
  async function robCorta() { if (!(await confirmBox('¿Desconectar Tokko?', 'Se borra el usuario guardado. Lo que se apruebe va a quedar esperando.', 'Desconectar', true))) return; await colaPon({ k: 'cred', fuera: 1 }); gSaveConf({ tkRob: {} }); toast('Desconectada.'); gRenderView(); }
  /* cómo viene cada lectura (tkdatos/anda): lo ve quien conectó la cuenta */
  var ROB_A = {};
  gStart = (function (o) { return function (db) { var r = o.apply(this, arguments); if (db && !window.ASE_MODE && typeof usoEsDueno === 'function') setTimeout(function () { if (!usoEsDueno() || !canGestion()) return; db.collection('tkdatos').doc('anda').onSnapshot(function (d) { ROB_A = (d && d.data && d.data()) || {}; var n = document.querySelector('.rob-an'); if (n) n.replaceWith(robAnda()); n = document.querySelector('.apr-an'); if (n) n.replaceWith(aprAnda()); }, function () {}); }, 6000); return r; }; })(gStart);
  function robAnda() {
    var c = tkJson(ROB_A.con), e = tkJson(ROB_A.conE), q = c.q || {}, mal = e.t && (!c.t || e.t > c.t), tot = Object.keys(q).reduce(function (s, k) { return s + ((q[k][0] || [])[1] || 0); }, 0);
    return el('span', { class: 'sm rob-an', 'data-anda': JSON.stringify(ROB_A) }, mal ? 'Consultas: no se pudo leer la bandeja ' + ago(e.t) + '. ' + e.e : c.t ? 'Consultas: leídas ' + ago(c.t) + (tot ? '.' : ', y la bandeja vino vacía.') : '');
  }
  function robCard() {
    var R = rob(), due = typeof usoEsDueno === 'function' && usoEsDueno(), esp = ROB_ESP && Date.now() - ROB_ESP < 18e4, nueva = String(R.t || '') > new Date(ROB_ESP).toISOString() || String(R.eT || '') > new Date(ROB_ESP).toISOString(); if (esp && nueva) { ROB_ESP = 0; esp = false; if (R.on) toast('Listo: Tokko conectado.'); }
    if (!due && !R.on) return null; var t, s, b = [], mal = !!R.e && !esp;
    if (esp) { t = 'Probando el usuario…'; s = 'Tarda hasta un minuto. Podés seguir con otra cosa.'; }
    else if (!R.on) { t = 'Que Tokko se cargue solo'; s = 'Escribís un usuario de Tokko una sola vez. Las propiedades que se aprueban y los cambios pasan en un minuto, sin el botón y sin tener nada abierto.'; b.push(el('button', { type: 'button', class: 'btn primary', text: R.e ? 'Escribirlo de nuevo' : 'Conectar', onclick: robConecta })); }
    else {
      t = 'Tokko conectado'; s = 'Entra como ' + (R.u || 'tu usuario') + (R.t ? ' · último uso ' + ago(R.t) : '') + '. ' + (R.modo === 'todo' ? 'Lo que se aprueba pasa solo en un minuto.' : 'En prueba: pasa solo las propiedades cuya calle empieza con «Prueba Juntos».');
      if (due) { if (R.modo !== 'todo') b.push(el('button', { type: 'button', class: 'btn primary', text: 'Pasar todo', onclick: function () { robCambia(true); } })); b.push(moreBtn([{ label: 'Cambiar el usuario o la clave', fn: robConecta }, R.modo === 'todo' ? { label: 'Volver a modo prueba', fn: function () { robCambia(false); } } : null, { sep: true }, { label: 'Desconectar', danger: true, fn: robCorta }].filter(Boolean))); }
    }
    return el('div', { class: 'tk-act rob' + (R.on && !mal ? ' ok' : mal ? ' mal' : '') }, el('span', { class: 'rob-i', 'aria-hidden': 'true' }, icon(mal ? 'alert' : 'plug', 18)), el('div', {}, el('b', { text: t }), el('span', { class: 'sm', text: s }), mal ? el('span', { class: 'sm warn', text: R.e }) : null, R.on && !mal && due ? robAnda() : null, R.on && !mal && !esp && due && robDeAlguien() ? el('span', { class: 'sm' }, 'Usa tu mismo usuario: cuando carga algo, Tokko cierra tu sesión. ', el('button', { type: 'button', class: 'linkish', text: 'Cómo evitarlo', onclick: robAparte })) : null), b.length ? el('span', { class: 'row-wrap' }, b) : null);
  }
  carPaseLlave = (function (o) { return function () { return robOn() ? null : o.apply(this, arguments); }; })(carPaseLlave);
  cargaVista = (function (o) { return function () { var box = o.apply(this, arguments), r = robCard(); if (r) { if (robOn() && rob().modo === 'todo' && !rob().e) box.append(r); else box.prepend(r); } return box; }; })(cargaVista);

  /* ----- lo que hay que mirar: puede estar repetida, o Tokko no la aceptó ----- */
  function robAviso(c) {
    if (window.ASE_MODE || c.estado !== 'aprobada' || !robVa(c)) return null; var p = robPasa(c); if (p) return el('div', { class: 'banner-lite' }, el('span', { text: 'Pasando a Tokko: ' + p.toLowerCase() + '…' }));
    if (c.dup && !c.dupOk) return el('div', { class: 'banner-lite warn rob-d' }, el('div', {}, el('b', { text: 'En Tokko ya hay una en esa dirección' }), c.dup.map(function (d) { return el('p', {}, el('a', { href: 'https://www.tokkobroker.com/property/' + d.id + '/', target: '_blank', rel: 'noopener', text: d.n + ' ↗' }), d.e ? el('span', { class: 'sm', text: ' · ' + d.e }) : null); })), el('span', { class: 'row-wrap' }, el('button', { type: 'button', class: 'btn sm-btn', text: 'Es otra: cargarla', onclick: function () { carSet(c, { dupOk: true }).then(function () { robPide(gGet('cargas', c.id) || c); carFill(); }); } }), el('button', { type: 'button', class: 'btn sm-btn', text: 'Es la misma', onclick: function () { robEsLaMisma(c); } })));
    if (c.rbE) return el('div', { class: 'banner-lite warn' }, el('div', {}, el('b', { text: c.rbNo ? 'No se pudo pasar a Tokko' : 'Tokko no la tomó todavía' }), el('p', { text: c.rbE + (c.rbNo ? '' : ' Se vuelve a intentar solo.') })), el('button', { type: 'button', class: 'btn sm-btn', text: 'Probar de nuevo', onclick: function () { robPide(c); } }));
    return null;
  }
  async function robEsLaMisma(c) {
    var d = c.dup.length === 1 ? c.dup[0] : await showModal('¿Cuál es?', el('div', { class: 'g-links' }, c.dup.map(function (x) { return el('button', { type: 'button', class: 'g-link', onclick: function () { closeModal(x); } }, el('b', { text: x.n }), el('span', { class: 'sm', text: x.e || '' })); })), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } })]); if (!d) return;
    if (!(await confirmBox('¿Es la misma propiedad?', 'Esta carga se cierra y queda vinculada a la N.º ' + d.id + ', que ya está en Tokko. No se le cambia nada: para actualizarla, usá «Cambiar» en esa propiedad.', 'Sí, es la misma', false))) return;
    await carSet(c, { estado: 'tokko', tid: +d.id, tkT: new Date().toISOString(), tkPor: meName(), tkOk: true, tkMal: [], dup: null }); carFill(); toast('Listo: vinculada a la N.º ' + d.id + '.');
  }
  carRevisar = (function (o) { return function (c) { var k = o.apply(this, arguments), a = robAviso(c); if (a) k.prepend(a); return k; }; })(carRevisar);
  edRevisar = (function (o) { return function (c) { var k = o.apply(this, arguments), a = robAviso(c); if (a) k.prepend(a); return k; }; })(edRevisar);
