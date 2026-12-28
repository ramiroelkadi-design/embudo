
  /* ===================== Usuario de prueba =====================
     Una copia aparte de la plataforma, con datos inventados, para simular todo como asesor o como oficina. No es un asesor más: no está en la
     nómina, no suma en los números y nada de lo que carga sale de esa copia. Los datos y el cartel están en prueba.js. */
  function pruVa(m, otra) { var u = location.pathname + (m ? '?prueba=' + m : ''); if (otra && !esMovil()) window.open(u, '_blank'); else location.href = u; }
  function pruInicia(db) {
    /* las cuentas de verdad no se tocan: dar de alta un ingreso o mandar el mail de la contraseña queda en la simulación, y «Cerrar sesión» sale de la prueba */
    window.__fbAlta = window.__fbReset = function () { return Promise.resolve(); };
    if (!window.ASE_MODE || window.ASE_MODE.ofi) { window.__fbCambiarPw = null; try { window.claude.standalone.signOut = function () { pruVa(''); }; } catch (e) {} }
    return new Promise(function (ok) {
      var sc = document.createElement('script'); sc.src = 'prueba.js?v=-';
      function mal(e) { console.error(e); showNote('No se pudieron preparar los datos de prueba. Revisá la conexión y volvé a cargar la página.', false); ok(false); }
      sc.onerror = function () { mal(new Error('prueba.js')); };
      sc.onload = function () {
        window.JuntosPrueba({ db: db, el: el, toast: toast, openMenu: openMenu, confirmBox: confirmBox, hoy: todayStr, masDias: addDaysStr, real: window.__pruReal, va: pruVa, turnos: guaTurnos, calc: applyCalc, slim: tkSlim, carDir: carDir, carDirPub: carDirPub, tipoN: carTipoN, edLog: edLog, edMovF: edMovF,
          TIPOS: CAR_TIPOS, COND: CAR_COND, SITU: CAR_SITU, ORI: CAR_ORI, DISP: CAR_DISP, TAGS: CAR_TAGS }).then(ok, mal);
      };
      document.head.append(sc);
    });
  }
  /* el botón «★ Enviar a Juntos»: con la prueba y la plataforma abiertas a la vez, el aviso lo toma la que usaste último; si en unos segundos no lo tomó, lo toma la otra */
  function buzClave() { return window.PRUEBA && window.ASE_MODE && !window.ASE_MODE.ofi ? 'juntos-buz-prueba' : 'juntos-buzon'; }
  var buzEsp = {};
  function buzOtra(col, d, toma) {
    var u = ''; try { u = localStorage.getItem('juntos-buz-ult') || ''; } catch (e) {} if (!u || u === (window.PRUEBA ? 'p' : 'r') || buzEsp[d.id] === 2) return false;
    if (!buzEsp[d.id]) { buzEsp[d.id] = 1; setTimeout(function () { buzEsp[d.id] = 2; col.doc(d.id).get().then(function (x) { if (dbEx(x)) { toma({ id: d.id, data: function () { return x.data(); } }); impRun(); } }).catch(function () {}); }, 4000); } return true;
  }
  (function () {
    function marca() { try { if (document.visibilityState === 'visible' && (window.PRUEBA || localStorage.getItem('juntos-buz-ult'))) localStorage.setItem('juntos-buz-ult', window.PRUEBA ? 'p' : 'r'); } catch (e) {} }
    marca(); window.addEventListener('focus', marca); document.addEventListener('visibilitychange', marca); if (window.PRUEBA) window.addEventListener('pagehide', function () { try { localStorage.setItem('juntos-buz-ult', 'r'); } catch (e) {} });
  })();
  /* en la prueba no se habla con Tokko ni con los teléfonos: lo que se aprueba lo publica prueba.js, y los mensajes salen sin número */
  if (window.PRUEBA) {
    pushEstado = function () { return 'no'; };
    tokkoSync = function () { return Promise.resolve({ total: capAct().length }); }; tokkoPage = fichaPide = function () { return Promise.reject(new Error('En el modo prueba no se consulta Tokko.')); };
    tokkoUna = tkAuto = tkVerifica = function () { return Promise.resolve(null); };
    robConecta = robCorta = robCambia = function () { toast('En el modo prueba no hace falta: lo que se aprueba aparece publicado solo.'); };
    waLink = (function (o) { return function (tel, msg) { return o.apply(this, arguments) ? 'https://wa.me/?text=' + encodeURIComponent(msg || '') : ''; }; })(waLink);
  }

  /* ----- desde la plataforma de verdad: ⋯ → «Usuario de prueba» ----- */
  /* deja armados los datos para el que entra con su propio ingreso: abre la prueba un momento, sin que se vea */
  async function pruPrepara() {
    function hay() { return gDb.collection('mundos/prueba/portal').doc('prueba').get().then(dbEx, function () { return true; }); }
    if (await hay()) return; var f = el('iframe', { src: location.pathname + '?prueba=oficina', title: 'Preparando la prueba', 'aria-hidden': 'true', tabindex: '-1', style: 'position:fixed;left:-3000px;top:0;width:1200px;height:800px;border:0' }); document.body.append(f);
    for (var i = 0; i < 60; i++) { await new Promise(function (r) { setTimeout(r, 1000); }); if (await hay()) break; } setTimeout(function () { f.remove(); }, 1500);
  }
  function pruModal() {
    var mail = gConf.pruMail || '', caja = el('div', { class: 'field' });
    function pinta() {
      caja.replaceChildren(mail ? el('div', { class: 'par-p' }, el('div', {}, el('b', { text: mail }), el('span', { class: 'sm', text: 'Entra directo a la prueba, como asesor.' })), el('button', { type: 'button', class: 'btn sm-btn', text: 'Quitar', onclick: quita })) : el('button', { type: 'button', class: 'linkish', text: 'Crear un usuario y una contraseña', onclick: alta }));
    }
    async function quita() {
      if (!(await confirmBox('¿Quitar ese ingreso?', mail + ' deja de poder entrar a la prueba. Los datos de prueba quedan.', 'Quitar', true))) { pruModal(); return; }
      try { await gDb.collection('accesos').doc(mail).delete(); await gSaveConf({ pruMail: '' }); toast('Listo.'); } catch (e) { toast('No se pudo. Probá de nuevo.', { kind: 'error' }); } pruModal();
    }
    function alta() {
      var m = el('input', { type: 'email', autocomplete: 'off', placeholder: 'Un mail que no uses en la plataforma' }), p = el('input', { type: 'password', autocomplete: 'new-password' }), er = el('p', { class: 'hint err', hidden: true }), b = el('button', { type: 'button', class: 'btn primary', text: 'Crear', onclick: va });
      function mal(t) { er.textContent = t; er.hidden = false; b.disabled = false; b.textContent = 'Crear'; }
      async function va() {
        var x = m.value.trim().toLowerCase(), w = p.value; er.hidden = true; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)) { mal('Revisá el mail.'); m.focus(); return; } if (w.length < 8) { mal('La contraseña tiene que tener 8 caracteres o más.'); p.focus(); return; } b.disabled = true; b.textContent = 'Creando…';
        try {
          if (x === miMail() || G.asesores.some(function (a) { return accesoMail(a) === x || a.accesoMail === x; })) { mal('Ese mail ya entra a la plataforma de verdad. Usá otro.'); return; }
          var ya = await gDb.collection('accesos').doc(x).get(); if (dbEx(ya) && !(ya.data() || {}).mundo) { mal('Ese mail ya entra a la plataforma de verdad. Usá otro.'); return; }
          var habia = false; try { await window.__fbAlta(x, w); } catch (e) { if (e && e.code === 'auth/email-already-in-use') habia = true; else throw e; }
          await gDb.collection('accesos').doc(x).set({ asesorId: 'prueba', nombre: 'Usuario de prueba', mundo: 'prueba', desde: new Date().toISOString() }); await gSaveConf({ pruMail: x }); p.value = ''; mail = x; pinta(); pruPrepara(); toast(habia ? 'Listo. Ese mail ya tenía contraseña: entra con esa.' : 'Listo. Ya puede entrar.');
        } catch (e) { mal(e && e.code === 'auth/weak-password' ? 'Elegí una contraseña más larga.' : e && e.code === 'auth/invalid-email' ? 'Revisá el mail.' : 'No se pudo crear. Probá de nuevo.'); }
      }
      caja.replaceChildren(el('div', { class: 'grid' }, fld('Mail', m, 'Sirve el tuyo con +prueba: nombre+prueba@gmail.com'), fld('Contraseña', p)), er, el('div', { class: 'row-wrap' }, el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: pinta }), b)); m.focus();
    }
    pinta();
    showModal('Usuario de prueba', el('div', { class: 'field pru-m' }, el('p', { text: 'Una copia de la plataforma con datos inventados. Podés cargar, mandar y borrar lo que quieras: no cuenta como asesor, no suma en los números, no le llega a nadie y no va a Tokko.' }),
      el('div', { class: 'row-wrap' }, el('button', { type: 'button', class: 'btn primary', onclick: function () { closeModal(null); pruVa('asesor', 1); } }, icon('user', 16), 'Entrar como asesor'), el('button', { type: 'button', class: 'btn', onclick: function () { closeModal(null); pruVa('oficina', 1); } }, icon('building', 16), 'Entrar como oficina')),
      el('p', { class: 'sm', text: 'Con las dos abiertas ves las dos puntas: lo que manda el asesor y lo que le contesta la oficina. De la oficina solo usa los modelos de documentos y la base de comparables, sin poder cambiarlos.' }), el('h4', { text: 'Para entrar desde otro lado o prestárselo a alguien' }), caja), [el('button', { type: 'button', class: 'btn ghost', text: 'Cerrar', onclick: function () { closeModal(null); } })]);
  }
  openMenu = (function (o) { return function (anchor, items) {
    if (anchor && anchor.id === 'more' && !window.ASE_MODE && !window.PRUEBA && gDb && canGestion() && !esRecep()) { items = items.slice(); var k = items.findIndex(function (x) { return x.sep; }); items.splice(k < 0 ? items.length : k, 0, { label: 'Usuario de prueba', fn: pruModal }); }
    /* en la prueba: sin lo que toca la cuenta o el equipo de verdad, ni traer un respaldo con datos reales */
    if (anchor && anchor.id === 'more' && window.PRUEBA) items = items.filter(function (x) { return !/^(Restaurar respaldo|Chat con IA|Avisos en este)/.test(x.label || ''); }).map(function (x) { return /^Cerrar sesión/.test(x.label || '') ? { label: 'Salir del modo prueba', fn: function () { pruVa(''); } } : x; });
    return o.apply(this, [anchor, items].concat(Array.prototype.slice.call(arguments, 2)));
  }; })(openMenu);
