
  /* ===================== Fotos de la oficina =====================
     Las de los asesores están en su ficha (asesores/{id}.foto). Las de quienes trabajan en la oficina van juntas en equipo/fotos, una por persona, con la
     clave de PERS (rami, eri, vero, andrea, conie). Las lee solo la oficina: los asesores no llegan a esa colección. */
  var fotEq = {};
  function fotDe(k) { var f = fotEq[k]; return typeof f === 'string' && /^data:image\//.test(f) ? f : ''; }
  function fotPon(o) { fotEq = o || {}; try { render(); if (gRenderView && view === 'hoy') gRenderView(); } catch (e) { console.warn(e); } }
  avatar = (function (o) { return function (name) { var n = o.apply(this, arguments), f = name && fotDe({ Rami: 'rami', Eri: 'eri', Vero: 'vero' }[name]); if (f) { n.textContent = ''; n.classList.add('con-foto'); n.append(el('img', { src: f, alt: '' })); } return n; }; })(avatar);
  function fotChip(k) { var f = fotDe(k); return f ? el('img', { class: 'fot-c', src: f, alt: '' }) : null; }
  function fotModal() {
    var N = {}, L = el('div', { class: 'fot-l' });
    function pinta() {
      L.replaceChildren.apply(L, PERS.map(function (p) {
        var f = N[p[0]] || fotDe(p[0]), fi = el('input', { type: 'file', accept: 'image/*', hidden: true, 'aria-label': 'Foto de ' + p[1] });
        fi.addEventListener('change', async function () { var x = fi.files[0]; fi.value = ''; if (!x) return; try { N[p[0]] = await perfilRecorta(x); pinta(); } catch (e) { toast('No se pudo leer esa foto. Probá con otra.', { kind: 'error' }); } });
        return el('div', { class: 'pf-f' }, el('span', { class: 'pf-i' }, f ? el('img', { src: f, alt: 'Foto de ' + p[1] }) : icon('user', 34)), el('div', {}, el('b', { text: p[1] }), el('button', { type: 'button', class: 'btn sm-btn', text: f ? 'Cambiar la foto' : 'Subir una foto', onclick: function () { fi.click(); } })), fi);
      }));
    }
    pinta();
    showModal('Fotos de la oficina', el('div', { class: 'field' }, el('p', { class: 'hint', text: 'Se ven en el Inicio, en Reclutamiento y en Onboarding. Las de los asesores están en la ficha de cada uno.' }), L), [
      el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }),
      el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: async function () {
        if (!Object.keys(N).length || !eqColl) { closeModal(null); return; }
        try { await eqColl.doc('fotos').set(N, { merge: true }); fotPon(Object.assign({}, fotEq, N)); closeModal(true); toast('Fotos guardadas'); } catch (e) { console.warn(e); toast('No se pudieron guardar las fotos. Probá de nuevo.', { kind: 'error' }); }
      } })]);
  }
  openMenu = (function (o) { return function (anchor, items) {
    if (anchor && anchor.id === 'more' && !window.ASE_MODE && eqColl && canGestion()) { items = items.slice(); var k = items.findIndex(function (x) { return x.sep; }); items.splice(k < 0 ? items.length : k, 0, { label: 'Fotos de la oficina', fn: fotModal }); }
    return o.apply(this, [anchor, items].concat(Array.prototype.slice.call(arguments, 2)));
  }; })(openMenu);
