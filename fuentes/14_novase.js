  /* ===================== Lo nuevo, contado una sola vez a cada asesor ===================== */
  var NOV_ASE = { id: '2026-12-22', t: 'Lo nuevo en tu portal', items: [
    ['sun', 'Inicio', 'Muestra tu comisión en camino y tres pasos para hoy. Cada uno tiene su botón.'],
    ['chat', 'Consultas', 'Le escribís por WhatsApp con un toque: el mensaje ya está armado. Si no avanza, te lo recuerda a los días.'],
    ['bell', 'Avisos en el celular', 'Activalos en Inicio, desde el teléfono, y te suena con cada consulta.'],
    ['calendar', 'Visitas', 'Las agendás desde la consulta y te quedan en el calendario de Google.'],
    ['home', 'Tus propietarios', 'Cada 15 días te arma el informe para mandarles. Cargá cuándo vencen tus autorizaciones y te avisa antes.'],
    ['target', 'Dueños directos', 'Guardalos desde el aviso con el favorito «★ Enviar a Juntos».']] };
  /* cuando la oficina habilita la base de relaciones */
  var NOV_REL = { id: 'rel1', t: 'Nuevo: tu base de relaciones', items: [
    ['agenda', 'Tu gente, en un lugar', 'Cargala desde la agenda del celular, con un archivo o de a uno.'],
    ['phone', 'Con quién hablar cada día', 'Cinco por día, con la excusa y el mensaje ya escritos: el cumpleaños, el día de su profesión o el alquiler que se le vence.'],
    ['filter', 'Filtros para elegir a quién', 'Por profesión, hijos, vivienda, zona, gustos o última charla.'],
    ['mega', 'Campañas por WhatsApp', 'Un mensaje para muchos, que sale de a uno y desde tu número.'],
    ['shield', 'Es tuya', 'La oficina ve cuántos contactos tenés, no quiénes son.']] };
  var NOV_OPO = { id: 'opo1', t: 'Oportunidades, con una ficha para cada uno', items: [
    ['agenda', 'Todo en su ficha', 'Tocá a cualquiera: ves qué busca o qué vende, en qué etapa está y cuándo volver a hablarle.'],
    ['edit', 'Lo que hablaron', 'Anotá cada charla, visita o nota. Queda la historia, con la fecha.'],
    ['calc', 'Su tasación', 'Asociale una que ya hiciste, empezala desde ahí o subí el ACM en PDF.'],
    ['send', 'Qué mandarle', 'Te propone las propiedades que le sirven y guarda cuáles le mandaste y qué le parecieron.']] };
  var NOV_RED = { id: 'red1', t: 'Nuevo: informes y placas para mandar', items: [
    ['home', 'Informe al propietario', 'Además del mensaje, un flyer o un PDF con la competencia, lo que se vendió cerca, el mercado y qué sigue.'],
    ['star', 'La competencia, con un toque', 'En un aviso, «★ Enviar a Juntos» también lo suma al informe de una propiedad tuya.'],
    ['redes', 'Para tus redes', 'Tus ventas, datos del mercado y noticias, con la imagen y el texto listos. Salen con tu nombre y tu foto.']] };
  var NOV_OPI = { id: 'opi1', t: 'Nuevo: los testimonios de tus clientes', items: [
    ['opi', 'Pedirlo es un toque', 'Al día siguiente de cada firma te aparece en Inicio, con el mensaje ya escrito.'],
    ['star', 'Contestan en un minuto', 'Abren un link con tu foto, ponen las estrellas y dos líneas. También lo pueden dejar en Google.'],
    ['redes', 'Te queda la placa', 'Con lo que dijo tu cliente, lista para tus redes.'],
    ['users', 'Empezá por los que ya cerraste', 'En «Testimonios» están tus operaciones anteriores: pedíselo a cada uno.']] };
  var NOV_NEG = { id: 'neg1', t: 'Nuevo: visitas y Mi negocio', items: [
    ['calendar', 'La visita, desde la consulta', 'Tocá «Visita» y agendala o, si ya fue, anotá qué le pareció. Te llega al calendario y, si tiene mail, también a la persona.'],
    ['trend', 'Mi negocio, de un vistazo', 'Cómo venís en el año, cómo vienen tus captaciones y qué te conviene hacer.'],
    ['target', 'Cuánto necesitás para vender', 'Cuántas reuniones, captaciones y visitas te llevan a una operación. Sale solo de lo que anotás.']] };
  var NOV_PLN = { id: 'pln1', t: 'Nuevo: tu plan del año', items: [
    ['calc', 'Cuánto querés ganar', 'Cargás tus gastos y lo que querés ahorrar, y te dice cuánto tenés que facturar. Eso lo ves solo vos.'],
    ['target', 'Qué hacer para llegar', 'Cuántas operaciones, captaciones, prelistings y contactos por semana, en tres escenarios.'],
    ['trend', 'Con tus números', 'Lo compara con lo que venís haciendo, y tu meta de cada semana sale de ahí.']] };
  var NOV_CAP = { id: 'cap1', t: 'Tus captaciones, con otra cara', items: [
    ['building', 'Todo de un vistazo', 'El precio contra la zona, cuántos la vieron, cuántos consultaron y cuántos la visitaron.'],
    ['target', 'Qué hacer ahora', 'Cada propiedad te dice lo más importante de hoy, con el botón para hacerlo.'],
    ['wallet', 'Cuánto te deja', 'Tu comisión si se vende y, si el comprador es tuyo, también esa parte.'],
    ['share', 'Compartir', 'Mandás la ficha con tus datos con un toque.']] };
  var NOV_BUS = { id: 'bus1', t: 'Nuevo: buscá propiedades para tus clientes', items: [
    ['search', 'Escribilo como te lo dijo', '«3 ambientes en Olivos hasta 200 mil, con cochera». O elegí los filtros.'],
    ['building', 'Todo junto', 'Las de la oficina, la Red Coldwell, la Red Tokko y Zonaprop, en una sola búsqueda.'],
    ['send', 'Se las mandás en un toque', 'Elegís las que le sirven y se arma el mensaje, con el link de cada ficha a tu nombre.'],
    ['user', 'Queda anotado', 'En Oportunidades ves cuáles le mandaste a cada uno. Desde su ficha, la búsqueda arranca con lo que quiere.']] };
  var NOV_OPE = { id: 'ope1', t: 'Tus operaciones, hasta la firma', items: [
    ['flag', 'Por dónde va cada una', 'De la reserva a la firma: cuántos días faltan, qué falta y cuánto cobrás.'],
    ['check', 'Se marca con un toque', 'Refuerzo, informes, garantía, escribanía: tocás el círculo y queda listo. La oficina lo ve al momento.'],
    ['send', 'Contarle al cliente', 'El mensaje sale armado con lo que ya está y lo que falta. Vos lo leés y lo mandás.'],
    ['chat', 'Todo con la oficina, ahí mismo', 'Avisás que la aceptaron, que cambió la fecha o que se firmó, y lo demás se anota en la operación.']] };
  var NOV_FIC = { id: 'fic1', t: 'Nuevo: la ficha de cada propiedad', items: [
    ['ficha', 'Lista para tus redes', 'Una por propiedad, con las fotos, los datos y tu teléfono. Para Instagram, los estados o un grupo de WhatsApp.'],
    ['edit', 'A tu gusto', 'Cambiás el diseño, el color, las fotos y los textos. Queda guardada como la dejaste.'],
    ['redes', 'Publicación, historia o carrusel', 'El texto para publicar ya está escrito. El carrusel también sale en PDF.'],
    ['vend', 'Y si se vende algo parecido cerca', 'Te avisa, con el mensaje para el propietario escrito. También sirve para las que tasaste.']] };
  function novAse() {
    var M = window.ASE_MODE, F = document.activeElement; if (!M || M.preview || !aseLive() || document.querySelector('dialog[open]') || !gOpen || gOpen.tab !== 'resumen' || (F && /^(INPUT|TEXTAREA|SELECT)$/.test(F.tagName))) return; /* a quien ya está en otra cosa no se lo interrumpe: se muestra la próxima vez */ if (lsGet('juntos-novase') !== NOV_ASE.id) { lsSet('juntos-novase', NOV_ASE.id); novMira(NOV_ASE); return; }
    if (lsGet('juntos-novfic') !== NOV_FIC.id && (M.portal && M.portal.cap || []).some(function (p) { return p.estado !== 'baja' && p.tid && p.foto; })) { lsSet('juntos-novfic', NOV_FIC.id); novMira(NOV_FIC, 'Ver las mías', diaIr('red')); return; }
    if (lsGet('juntos-novope') !== NOV_OPE.id && G.reservas.some(oprViva)) { lsSet('juntos-novope', NOV_OPE.id); novMira(NOV_OPE, 'Verlas', diaIr('ops')); return; }
    if (lsGet('juntos-novbus') !== NOV_BUS.id) { lsSet('juntos-novbus', NOV_BUS.id); novMira(NOV_BUS, 'Probarlo', diaIr('bus')); return; }
    if (lsGet('juntos-novcap') !== NOV_CAP.id && (M.portal && M.portal.cap || []).some(function (p) { return p.estado !== 'baja'; })) { lsSet('juntos-novcap', NOV_CAP.id); novMira(NOV_CAP, 'Verlas', diaIr('cap')); return; }
    if (lsGet('juntos-novpln') !== NOV_PLN.id) { lsSet('juntos-novpln', NOV_PLN.id); novMira(NOV_PLN, 'Armar mi plan', diaIr('neg', 'pla')); return; }
    if (lsGet('juntos-novneg') !== NOV_NEG.id) { lsSet('juntos-novneg', NOV_NEG.id); novMira(NOV_NEG, 'Ver Mi negocio', diaIr('neg')); return; }
    if (lsGet('juntos-novopo') !== NOV_OPO.id) { lsSet('juntos-novopo', NOV_OPO.id); novMira(NOV_OPO, 'Verlas', diaIr('opo')); return; }
    if (lsGet('juntos-novred') !== NOV_RED.id) { lsSet('juntos-novred', NOV_RED.id); novMira(NOV_RED, 'Ver las placas', diaIr('red')); return; }
    if (lsGet('juntos-novopi') !== NOV_OPI.id) { lsSet('juntos-novopi', NOV_OPI.id); novMira(NOV_OPI, 'Ver a quién pedirle', diaIr('opi')); return; }
    if (relAseOn() && lsGet('juntos-novrel') !== NOV_REL.id) { lsSet('juntos-novrel', NOV_REL.id); novMira(NOV_REL, 'Armar mi base', diaIr('rel')); }
  }
  function novMira(N, bt, fn) {
    showModal(N.t, el('div', { class: 'nva' }, N.items.map(function (x) { return el('div', { class: 'nva-l' }, el('span', { class: 'dia-i' }, icon(ICONS[x[0]] ? x[0] : 'check', 18)), el('div', { class: 'dia-x' }, el('b', { text: x[1] }), el('span', { class: 'sm', text: x[2] }))); })), [bt ? el('button', { type: 'button', class: 'btn ghost', text: 'Después', onclick: function () { closeModal(true); } }) : null, el('button', { type: 'button', class: 'btn primary', text: bt || 'Entendido', onclick: function () { closeModal(true); if (fn) fn(); } })].filter(Boolean));
  }
  aseModeStart = (function (o) { return function () { var r = o.apply(this, arguments); setTimeout(function () { try { novAse(); } catch (e) {} }, 3500); return r; }; })(aseModeStart);
  /* en la compu, los datos y la foto se abren tocando el nombre, arriba del menú */
  aseSideSync = (function (o) { return function () { var r = o.apply(this, arguments); try { var m = document.querySelector('#aseSide .ase-side-me'); if (m && !m.getAttribute('role') && aseLive()) { m.setAttribute('role', 'button'); m.tabIndex = 0; m.title = 'Tus datos y tu foto'; m.setAttribute('aria-label', 'Tus datos y tu foto'); m.append(icon('edit', 15)); } } catch (e) {} return r; }; })(aseSideSync);
  function sideMe(e) { var m = e.target && e.target.closest && e.target.closest('#aseSide .ase-side-me[role="button"]'), a = m && gGet('asesores', window.ASE_MODE && window.ASE_MODE.asesorId); if (!a || e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); perfilForm(a); }
  document.addEventListener('click', sideMe); document.addEventListener('keydown', sideMe);
