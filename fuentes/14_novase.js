  /* ===================== Lo nuevo, contado una sola vez a cada asesor ===================== */
  var NOV_ASE = { id: '2026-12-22', t: 'Lo nuevo en tu portal', items: [
    ['sun', 'Inicio', 'Muestra a quién contactar y qué tenés hoy. Cada línea tiene su botón.'],
    ['chat', 'Consultas', 'Le escribís por WhatsApp con un toque: el mensaje ya está armado. Si no avanza, te lo recuerda a los días.'],
    ['bell', 'Avisos en el celular', 'Activalos en Inicio, desde el teléfono, y te suena con cada consulta.'],
    ['calendar', 'Visitas', 'Las agendás desde la consulta y te quedan en el calendario de Google.'],
    ['home', 'Tus propietarios', 'Cada 15 días te arma el informe para mandarles. Cargá cuándo vencen tus autorizaciones y te avisa antes.'],
    ['target', 'Dueños directos', 'Guardalos desde el aviso con el favorito «★ Enviar a Juntos».']] };
  function novAse() {
    var M = window.ASE_MODE; if (!M || M.preview || !aseLive() || lsGet('juntos-novase') === NOV_ASE.id || document.querySelector('dialog[open]')) return; lsSet('juntos-novase', NOV_ASE.id);
    showModal(NOV_ASE.t, el('div', { class: 'nva' }, NOV_ASE.items.map(function (x) { return el('div', { class: 'nva-l' }, el('span', { class: 'dia-i' }, icon(ICONS[x[0]] ? x[0] : 'check', 18)), el('div', { class: 'dia-x' }, el('b', { text: x[1] }), el('span', { class: 'sm', text: x[2] }))); })), [el('button', { type: 'button', class: 'btn primary', text: 'Entendido', onclick: function () { closeModal(true); } })]);
  }
  aseModeStart = (function (o) { return function () { var r = o.apply(this, arguments); setTimeout(function () { try { novAse(); } catch (e) {} }, 3500); return r; }; })(aseModeStart);
  /* en la compu, los datos y la foto se abren tocando el nombre, arriba del menú */
  aseSideSync = (function (o) { return function () { var r = o.apply(this, arguments); try { var m = document.querySelector('#aseSide .ase-side-me'); if (m && !m.getAttribute('role') && aseLive()) { m.setAttribute('role', 'button'); m.tabIndex = 0; m.title = 'Tus datos y tu foto'; m.setAttribute('aria-label', 'Tus datos y tu foto'); m.append(icon('edit', 15)); } } catch (e) {} return r; }; })(aseSideSync);
  function sideMe(e) { var m = e.target && e.target.closest && e.target.closest('#aseSide .ase-side-me[role="button"]'), a = m && gGet('asesores', window.ASE_MODE && window.ASE_MODE.asesorId); if (!a || e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); perfilForm(a); }
  document.addEventListener('click', sideMe); document.addEventListener('keydown', sideMe);
