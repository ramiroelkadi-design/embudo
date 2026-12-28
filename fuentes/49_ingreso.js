  /* ===================== Ingreso de asesores nuevos =====================
     Los pasos que hace la oficina (Vero) cuando entra alguien: datos, contrato, altas, piezas. Son aparte del plan de onboarding, que es lo que hace el
     asesor: no viajan en su portal. Se tildan a mano. En el candidato queda, por paso, pi_{id} = la fecha en que se hizo o 'na' (no aplica), y
     pip_{id} = quién lo marcó. Para que un paso se tilde solo el día de mañana, alcanza con escribir esos dos campos. Los id no se cambian. */
  var ING = [
    ['Datos y documentación', [
      ['datos', 'Pedir los datos personales', 'Nombre completo, DNI, fecha de nacimiento, CUIT, condición tributaria, domicilio completo, mail personal y perfil de Instagram'],
      ['dni', 'Pedir la foto del DNI, frente y dorso', 'Cargarla en Drive › Documentación Agentes'],
      ['mono', 'Pedir la inscripción al monotributo', 'Cargarla en Drive › Documentación Agentes. Si al cuarto mes no está, reclamarla']]],
    ['Contrato', [
      ['firma', 'Coordinar la firma del contrato', 'Fecha y hora. Enviar el evento de calendario a la Broker y al asesor'],
      ['kit', 'Armar el contrato y el kit de bienvenida'],
      ['contrato', 'Firmar el contrato', 'Sacar la foto con la Broker']]],
    ['Bienvenida', [
      ['grupos', 'Sumar a los 3 grupos de WhatsApp', 'Explicar cómo funciona cada uno'],
      ['present', 'Presentar en el grupo General', 'Compartir su foto'],
      ['recorrida', 'Recorrer la oficina', 'Explicar cómo funciona cada espacio']]],
    ['Altas y accesos', [
      ['jg', 'Crear su perfil en Juntos Gestión', 'Completar la solapa Datos'],
      ['cb', 'Crear su perfil en Coldwell Banker'],
      ['pasos', 'Anunciar el portal de aplicaciones de Coldwell Banker', 'Mail «JUNTOS - Los primeros pasos!»'],
      ['cal', 'Calendarizar el onboarding, fecha por fecha', 'Con los eventos de calendario'],
      ['tokko', 'Crear su perfil en Tokko', 'Mail «JUNTOS - 😊 Startup Tokko Broker»'],
      ['foto', 'Coordinar la foto profesional', 'Mail «JUNTOS - Whatsapp para coordinar foto profesional»'],
      ['drive', 'Dar acceso al OneDrive de la oficina', 'Mail «JUNTOS - Acceso a Drive - Banco de Documentos»']]],
    ['Piezas, portales y web', [
      ['pie', 'Diseñar el pie de mail', 'Mail «JUNTOS - Pie de Mail + guía de configuración»'],
      ['tdig', 'Diseñar la tarjeta digital', 'Compartirla por WhatsApp'],
      ['timp', 'Diseñar la tarjeta impresa', 'Mail «JUNTOS - Tarjeta personal para imprenta»'],
      ['zp', 'Dar de alta los usuarios de ZonaProp y Contractia', 'Mail «JUNTOS - Tus usuarios de ZonaProp y Contractia»'],
      ['web', 'Dar de alta su perfil en la web de Juntos', 'Vincularlo con el usuario de Tokko. Pedirle la frase de presentación'],
      ['landing', 'Publicar su perfil web', 'Mail «JUNTOS - Tu propia landing page personalizada»']]]
  ];
  var ING_L = ING.reduce(function (L, g) { return L.concat(g[1]); }, []), ingTabla = false, ingSolo = false, ingDraw = null;
  function ingInfo(c) {
    var o = { falta: [], hechos: 0, tot: 0, usa: false };
    ING_L.forEach(function (p) { var v = c['pi_' + p[0]]; if (v) o.usa = true; if (v === 'na') return; o.tot++; if (v) o.hechos++; else o.falta.push(p); });
    o.pct = o.tot ? Math.round(o.hechos * 100 / o.tot) : 100; o.listo = !o.falta.length; return o;
  }
  /* quiénes: los que están en «Coordinar ingreso» o en «Se incorporó» con el onboarding abierto. Si el onboarding se finalizó y la lista estaba empezada,
     sigue hasta completarla. No están los que no continuaron ni los que tienen el onboarding desactivado */
  function ingVa(c) {
    if (!c) return false; if (c.estado === 'coordinar-ingreso') return true;
    if (c.estado !== 'se-suma' || c.obRes === 'abandono' || c.obRes === 'off') return false;
    if (!c.obFin) return true; var o = ingInfo(c); return o.usa && !o.listo;
  }
  function ingGente() { return cands.filter(ingVa).map(function (c) { return { c: c, o: ingInfo(c) }; }).sort(function (a, b) { return b.o.falta.length - a.o.falta.length || (a.c.nombre || '').localeCompare(b.c.nombre || '', 'es'); }); }
  function ingEtapa(c) { return c.estado === 'coordinar-ingreso' ? 'Coordinar ingreso' : 'Se incorporó'; }
  function ingN(o) { return o.hechos + ' de ' + o.tot; }
  function ingFaltan(n) { return n === 1 ? 'Falta 1' : 'Faltan ' + n; }
  function ingPon(c, id, v) { var f = {}; f['pi_' + id] = v; f['pip_' + id] = v ? meName() : ''; patch(c.id, f); }
  function ingTilde(c, p, nom) {
    var v = c['pi_' + p[0]] || '', i = el('input', { type: 'checkbox', checked: !!v && v !== 'na', disabled: v === 'na', 'data-focus': 'ing:' + (nom ? 't' : 'm') + ':' + c.id + ':' + p[0], onchange: function (e) { ingPon(c, p[0], e.target.checked ? todayStr() : ''); } });
    if (nom) i.setAttribute('aria-label', (c.nombre || 'Sin nombre') + ': ' + p[1]); return i;
  }

  /* ----- la lista de una persona ----- */
  function ingAbrir(id) {
    var box = el('div', { class: 'ind-m ing-m' });
    function draw() {
      var c = get(id); if (!c) return; var o = ingInfo(c), ae = document.activeElement, k = ae && box.contains(ae) ? ae.getAttribute('data-focus') : null, mb = $('#modalBody'), y = mb.scrollTop;
      var solo = el('input', { type: 'checkbox', checked: ingSolo, 'data-focus': 'ing:solo', onchange: function (e) { ingSolo = e.target.checked; draw(); } });
      box.replaceChildren.apply(box, [el('div', { class: 'ing-top' }, bar(o.pct, 0, 'Avance del ingreso'), el('p', { class: 'ing-n' }, el('b', { text: ingN(o) + ' pasos hechos' }), el('label', { class: 'check' }, solo, 'Ver solo lo que falta')))].concat(ING.map(function (g) {
        var L = g[1].filter(function (p) { return !ingSolo || !c['pi_' + p[0]]; }); if (!L.length) return null;
        return el('section', { class: 'ind-s' }, el('h4', { text: g[0] }), el('ul', { class: 'ing-l' }, L.map(function (p) {
          var v = c['pi_' + p[0]] || '', na = v === 'na', q = c['pip_' + p[0]];
          return el('li', { class: na ? 'na' : v ? 'ok' : '' }, el('label', {}, ingTilde(c, p), el('span', {}, el('span', { class: 'ing-t', text: p[1] }), p[2] ? el('span', { class: 'sm', text: p[2] }) : null, v ? el('span', { class: 'sm ing-q', text: na ? 'No aplica' : 'Hecho el ' + fmtDay(v) + (q ? ' · ' + q : '') }) : null)),
            v && !na ? null : el('button', { type: 'button', class: 'linkbtn', 'data-focus': 'ing:na:' + p[0], 'aria-label': (na ? 'Volver a activar: ' : 'No aplica: ') + p[1], text: na ? 'Activar' : 'No aplica', onclick: function () { ingPon(c, p[0], na ? '' : 'na'); } }));
        })));
      })).concat([o.listo && ingSolo ? el('p', { class: 'hint', text: 'No falta nada.' }) : null]).filter(Boolean));
      mb.scrollTop = y; if (k) { var n = [].filter.call(box.querySelectorAll('[data-focus]'), function (x) { return x.getAttribute('data-focus') === k; })[0]; if (n) n.focus({ preventScroll: true }); }
    }
    var c0 = get(id); if (!c0) return; draw(); $('#modal').classList.add('wide');
    showModal('Ingreso de ' + (c0.nombre || 'Sin nombre'), box, [el('button', { type: 'button', class: 'btn primary', text: 'Listo', onclick: function () { closeModal(null); } })]).then(function () { ingDraw = null; $('#modal').classList.remove('wide'); });
    ingDraw = draw;
  }
  render = (function (f) { return function () { var r = f.apply(this, arguments); if (ingDraw) try { ingDraw(); } catch (e) { console.error(e); } return r; }; })(render);

  /* ----- en Onboarding, arriba de todo: qué falta de cada uno ----- */
  function ingCard(x) {
    var c = x.c, o = x.o, n = o.falta.length;
    return el('article', { class: 'card ob-card ing-c' }, el('button', { type: 'button', class: 'card-main', 'data-focus': 'ing:c:' + c.id, onclick: function () { ingAbrir(c.id); } },
      el('span', { class: 'ob-top' }, el('span', { class: 'card-name', text: c.nombre || 'Sin nombre' }), el('span', { class: 'tag today', text: ingFaltan(n) })),
      el('span', { class: 'card-meta', text: ingEtapa(c) + ' · ' + ingN(o) + ' pasos hechos' }), bar(o.pct, 0, 'Avance del ingreso'),
      el('span', { class: 'ing-f' }, o.falta.slice(0, 4).map(function (p) { return el('span', { text: p[1] }); }), n > 4 ? el('span', { class: 'sm', text: 'y ' + (n - 4) + ' más' }) : null)));
  }
  function ingMatriz(P) {
    return el('div', { class: 'ind-tw ing-tw' }, el('table', { class: 'ind-tb' }, el('caption', { class: 'sr', text: 'Pasos del ingreso de cada asesor nuevo' }),
      el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: 'Paso' }), P.map(function (x) { return el('th', { scope: 'col' }, el('button', { type: 'button', class: 'linkbtn', 'data-focus': 'ing:h:' + x.c.id, text: x.c.nombre || 'Sin nombre', onclick: function () { ingAbrir(x.c.id); } }), el('span', { class: 'sm', text: ingFaltan(x.o.falta.length) })); }))),
      ING.map(function (g) { return el('tbody', {}, el('tr', { class: 'ing-g' }, el('th', { scope: 'rowgroup', colspan: String(P.length + 1), text: g[0] })), g[1].map(function (p) {
        return el('tr', {}, el('th', { scope: 'row', title: p[2] || '', text: p[1] }), P.map(function (x) { var v = x.c['pi_' + p[0]]; return el('td', { class: v && v !== 'na' ? 'si' : '' }, v === 'na' ? el('span', { class: 'sm', text: 'No aplica' }) : el('label', { title: v ? 'Hecho el ' + fmtDay(v) + (x.c['pip_' + p[0]] ? ' · ' + x.c['pip_' + p[0]] : '') : 'Sin hacer' }, ingTilde(x.c, p, true))); }));
      })); })));
  }
  function ingSec() {
    var G0 = ingGente(), P = G0.filter(function (x) { return !x.o.listo; }), F = G0.filter(function (x) { return x.o.listo; }); if (!G0.length) return null;
    return el('section', { class: 'g-card ing' }, el('div', { class: 'ind-h' }, el('div', {}, el('h3', { class: 'g-h3', text: 'Ingreso de asesores nuevos' }), el('p', { class: 'hint', text: P.length ? 'Lo que tiene que hacer la oficina con cada uno. El asesor no lo ve.' : 'Está todo hecho.' })),
        P.length ? el('button', { type: 'button', class: 'btn', 'data-focus': 'ing:vista', text: ingTabla ? 'Ver por asesor' : 'Ver todos los pasos', onclick: function () { ingTabla = !ingTabla; renderOnb(); } }) : null),
      !P.length ? null : ingTabla ? ingMatriz(P) : el('div', { class: 'onb-grid' }, P.map(ingCard)),
      F.length ? el('p', { class: 'ing-ok' }, el('span', { class: 'sm', text: 'Ingreso completo:' }), F.map(function (x) { return el('button', { type: 'button', class: 'linkbtn', 'data-focus': 'ing:c:' + x.c.id, text: x.c.nombre || 'Sin nombre', onclick: function () { ingAbrir(x.c.id); } }); })) : null);
  }
  renderOnb = (function (f) { return function () {
    var ae = document.activeElement, k = ae && ae.getAttribute ? ae.getAttribute('data-focus') : null, w = document.querySelector('#onb .ing-tw'), x = w ? w.scrollLeft : 0, r = f.apply(this, arguments);
    try { var s = ingSec(); if (s) { $('#onb').prepend(s); w = s.querySelector('.ing-tw'); if (w) w.scrollLeft = x; if (k && k.indexOf('ing:') === 0 && !$('#modal').open) { var n = keyedNode(k); if (n) n.focus({ preventScroll: true }); } } } catch (e) { console.error(e); } return r;
  }; })(renderOnb);

  /* ----- el mismo acceso desde la ficha del onboarding y la del candidato ----- */
  function ingBoton(c) { var o = ingInfo(c); return el('button', { type: 'button', class: 'btn ing-b', onclick: function () { ingAbrir(c.id); } }, icon('check', 16), 'Ingreso: ' + (o.listo ? 'completo' : ingN(o) + ' pasos hechos')); }
  obPlanTab = (function (f) { return function (c) { var r = f.apply(this, arguments); if (ingVa(c)) r.prepend(el('div', { class: 'ing-bw' }, ingBoton(c))); return r; }; })(obPlanTab);
  renderMeta = (function (f) { return function (c) {
    var r = f.apply(this, arguments), v = $('#sheet .ing-bw'); if (v) v.remove(); if (!isNew && ingVa(c)) $('#seg').parentNode.append(el('div', { class: 'ing-bw' }, ingBoton(c))); return r;
  }; })(renderMeta);
