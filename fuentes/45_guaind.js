  /* ===================== Guardias y la inducción =====================
     Quien está haciendo la inducción no se anota en guardias hasta completar los 12 encuentros. Si ya tiene experiencia, la oficina lo habilita antes
     con un tilde, que queda en el candidato: obGua = { t: cuándo, por: quién }. Al asesor le viaja en su portal (sinGua = cuántos encuentros le faltan)
     y firestore.rules mira ese mismo dato, así que no alcanza con tener la página abierta de antes. La tarea automática también (sinGuardia_), para no
     mandarle los avisos de turnos libres. El plan corto, el de los que ya tienen experiencia, no tiene encuentros: ahí no hay nada que esperar. */
  function guaFaltan(c) {
    if (!c || c.estado !== 'se-suma' || c.obFin || c.obTipo === 'exp' || c.obRes === 'off') return 0;
    var n = 0; for (var i = 1; i <= 12; i++) if (!c['ob_en' + i]) n++; return n;
  }
  /* cuántos encuentros le faltan a este asesor para poder anotarse; 0 = ya puede */
  var GI = { c: null, t: 0, M: {} };
  function guaInd(a) {
    if (!a) return 0; var P = window.ASE_MODE; if (P) return +((P.portal || {}).sinGua) || 0;
    if (GI.c !== cands || Date.now() - GI.t > 200) GI = { c: cands, t: Date.now(), M: {} };
    if (!(a.id in GI.M)) { var c = aseCand(a); GI.M[a.id] = c && !c.obGua ? guaFaltan(c) : 0; } return GI.M[a.id];
  }
  aseGuardiaOK = (function (o) { return function (a, f) { return o.apply(this, arguments) && !guaInd(a); }; })(aseGuardiaOK);
  buildPortal = (function (o) { return function (a) { var P = o.apply(this, arguments), n = guaInd(a); if (n) P.sinGua = n; return P; }; })(buildPortal);
  function guaPorque(a, f) { return a.activo === false ? ['Está dado de baja', 'dado de baja'] : asePausado(a, f) ? ['Está en pausa', 'en pausa'] : ['Está en la inducción', 'en la inducción']; }

  /* ----- la oficina: habilitar antes de tiempo ----- */
  function guaHab(c, si) {
    var antes = c.obGua || '', n = c.nombre || 'El asesor'; function pon(v) { GI.c = null; patch(c.id, { obGua: v }); guaRefresh(); if (gOpen && gOpen.t === 'ase' && gOpen.tab === 'onb') setTimeout(gFill, 0); }
    pon(si ? { t: new Date().toISOString(), por: meName() } : ''); undoToast(si ? n + ' ya puede anotarse en guardias.' : n + ' se va a poder anotar cuando complete los 12 encuentros.', function () { pon(antes); });
  }
  function guaTilde(c) {
    var i = el('input', { type: 'checkbox', 'aria-label': (c.nombre || 'El asesor') + ' puede anotarse en guardias' }); i.checked = !!c.obGua; i.disabled = esRecep(); i.addEventListener('change', function () { guaHab(c, i.checked); });
    return el('label', { class: 'check gua-ti' }, i, 'Puede anotarse en guardias');
  }
  function guaDice(c) {
    var g = c.obGua, n = guaFaltan(c), v = 12 - n, va = v ? 'Lleva ' + v + ' de 12 encuentros. ' : '';
    return g ? 'Lo habilitó ' + (g.por || 'la oficina') + ' el ' + dmy(g.t).slice(0, 5) + ', sin esperar a los 12 encuentros.' : va + 'Se habilita solo al completar los 12.';
  }
  /* en la ficha del onboarding y en la del asesor */
  function guaCampo(c) { return guaFaltan(c) ? el('div', { class: 'field gua-ca' }, el('span', { text: 'Guardias' }), guaTilde(c), el('p', { class: 'hint', text: guaDice(c) })) : null; }
  aseOnb = (function (f) { return function (a) {
    var r = f.apply(this, arguments); try { var c = window.ASE_MODE ? null : aseCand(a), P = c && guaFaltan(c) && document.querySelector('#gpBody .g-pane.ao'); if (P) P.prepend(el('section', { class: 'g-sec g-card gua-en' }, el('h3', { class: 'g-sec-h', text: 'Guardias' }), el('div', {}, guaTilde(c), el('p', { class: 'sm', text: guaDice(c) })))); } catch (e) { console.error(e); } return r;
  }; })(aseOnb);
  /* en Guardias: todos los que están en la inducción, juntos */
  renderGua = (function (o) { return function (box) {
    var r = o.apply(this, arguments); try {
      var L = G.asesores.filter(function (a) { return a.activo !== false; }).map(function (a) { return [a, aseCand(a)]; }).filter(function (x) { return guaFaltan(x[1]); }).sort(function (x, y) { return aseFull(x[0]).localeCompare(aseFull(y[0]), 'es'); }); if (!L.length) return r;
      var s = el('section', { class: 'g-sec g-card gua-indu' }, el('h3', { class: 'g-sec-h', text: 'Asesores en la inducción' }), el('p', { class: 'sm', text: 'No se pueden anotar hasta completar los 12 encuentros. Si alguno ya tiene experiencia, habilitalo acá.' }),
        el('div', { class: 'g-links' }, L.map(function (x) { return el('div', { class: 'gua-rec' }, el('span', {}, el('button', { type: 'button', class: 'linkbtn', text: aseFull(x[0]), onclick: function () { openAse(x[0].id, 'onb'); } }), el('span', { class: 'sm', text: guaDice(x[1]) })), guaTilde(x[1])); })));
      var t = box.querySelector('.gua-wrap'), S = t && t.closest('section'); if (S) S.after(s); else box.append(s);
    } catch (e) { console.error(e); } return r;
  }; })(renderGua);

  /* ----- el asesor: por qué todavía no, y cuándo ----- */
  aseGuardTab = (function (o) { return function (a) {
    var r = o.apply(this, arguments); try {
      var n = guaInd(a), P = document.querySelector('#gpBody .g-pane'); if (!n || !P) return r; var M = window.ASE_MODE, v = 12 - n, p = P.querySelector(':scope > p.sm');
      if (p) p.replaceWith(el('div', { class: 'banner-lite warn gua-esp' }, el('span', {}, el('b', { text: M ? 'Todavía no te podés anotar. ' : 'Todavía no se puede anotar. ' }), M ? 'Las guardias se habilitan cuando completes los 12 encuentros de la inducción' + (v ? '. Vas ' + v + ' de 12.' : '.') : 'Está en la inducción. ' + guaDice(aseCand(a)))));
      if (!M && aseCand(a)) { var e = P.querySelector('.gua-esp'); if (e) e.append(guaTilde(aseCand(a))); }
      var x = P.querySelector('.empty-st'); if (x) x.replaceChildren(el('b', { text: M ? 'Todavía no tenés guardias' : 'Todavía no tiene guardias' }), el('p', { class: 'sm', text: M ? 'Cuando termines la inducción vas a elegir tus turnos en la grilla de arriba.' : 'Cuando termine la inducción va a elegir sus turnos.' }));
      P.querySelectorAll('.gua-props').forEach(function (s) { if (!guaPropuestasPara(a.id).length) s.remove(); });
    } catch (e) { console.error(e); } return r;
  }; })(aseGuardTab);
