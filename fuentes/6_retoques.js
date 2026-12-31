  /* ===================== Retoques de la revisión general (22/12) ===================== */
  /* El portal del asesor no trae las captaciones de toda la oficina: el m² de cada zona va con su perfil, así ve las mismas alertas que la oficina */
  buildPortal = (function (o) { return function (a) {
    var P = o.apply(this, arguments);
    try { var z = zonaM2(), m = {}; (P.cap || []).forEach(function (p) { var k = norm(p.loc || '') + '|' + (p.tipo || ''); if (z[k] != null) m[k] = Math.round(z[k]); }); P.zm = m; } catch (e) {}
    return P;
  }; })(buildPortal);
  function portalSolo() { var M = window.ASE_MODE; return M && !M.preview && M.portal ? M.portal : null; }
  zonaM2 = (function (o) { return function () { var P = portalSolo(); return P ? P.zm || {} : o.apply(this, arguments); }; })(zonaM2);
  capSrc = (function (o) { return function () { var P = portalSolo(); return P && P.cap ? P.cap : o.apply(this, arguments); }; })(capSrc);
  /* Tasación en el portal: arriba, la dirección que se está tasando */
  aseSideSync = (function (o) { return function () {
    var r = o.apply(this, arguments);
    try { if (window.ASE_MODE && gOpen && gOpen.t === 'tas') { var t = gRec(), h = $('#gpTitle'); if (t && h) h.textContent = (t.s && t.s.dir) || 'Tasación nueva'; } } catch (e) {}
    return r;
  }; })(aseSideSync);
  fillTas = (function (o) { return function () { var r = o.apply(this, arguments); try { var b = $('#gpT-res'); if (b && window.ASE_MODE && innerWidth < 600) b.textContent = 'Resultado'; } catch (e) {} return r; }; })(fillTas);
  tasRes = (function (o) { return function () { var r = o.apply(this, arguments); try { document.querySelectorAll('#gpBody > .g-pane > .row-wrap').forEach(function (x) { x.classList.add('tas-sig'); }); } catch (e) {} return r; }; })(tasRes);
  /* en el celular los datos numéricos van de a dos por renglón */
  tasInm = (function (o) { return function () { var r = o.apply(this, arguments); try { Array.prototype.slice.call(document.querySelectorAll('#gpBody .g-sec:first-child > .grid'), 1, 4).forEach(function (g) { g.classList.add('g2m'); }); } catch (e) {} return r; }; })(tasInm);
  /* Captaciones: Historial, Vendidos y Valores por m² muestran lo suyo arriba de todo; los totales y las advertencias quedan en Publicadas */
  renderCap = (function (o) { return function (box) {
    var r = o.apply(this, arguments);
    try {
      var t = gF.capTab || 'act', K = Array.prototype.slice.call(box.children), kp = K.filter(function (x) { return x.classList.contains('kpis'); })[0];
      if (['hist', 'vend', 'm2'].indexOf(t) >= 0 && kp && /^Valor del listing/.test(kp.textContent)) {
        if (t === 'hist') Array.prototype.forEach.call(kp.children, function (x) { if (!/^Bajas/.test(x.textContent)) x.hidden = true; }); else kp.hidden = true;
        var sig = kp.nextElementSibling; if (sig && sig.tagName === 'P') sig.hidden = true;
        K.forEach(function (x) { if (x.classList.contains('cap-rev') || (x.tagName === 'SECTION' && /^Advertencias/.test(x.textContent.trim()))) x.hidden = true; });
      }
      capTabVer(box);
    } catch (e) {}
    return r;
  }; })(renderCap);
  /* en el celular, la pestaña elegida siempre a la vista */
  function capTabVer(box) { setTimeout(function () { var f = box.querySelector('.onb-chips[role=tablist]'), b = f && f.querySelector('.chip.on'); if (b && f.scrollWidth > f.clientWidth + 2) f.scrollLeft = Math.max(0, b.offsetLeft - f.offsetLeft - (f.clientWidth - b.offsetWidth) / 2); }, 0); }
  /* Inicio de la oficina: las guardias sin cubrir van juntas en un renglón */
  paraHoy = (function (o) { return function () {
    var L = o.apply(this, arguments);
    try {
      var G0 = L.filter(function (x) { return /^Guardia sin cubrir: /.test(x.txt); }); if (G0.length < 2) return L;
      var D = {}, ord = []; G0.forEach(function (x) { var m = /^Guardia sin cubrir: (\S+ \S+) (.*)$/.exec(x.txt); if (!m) return; if (!D[m[1]]) { D[m[1]] = []; ord.push(m[1]); } D[m[1]].push(m[2].replace(/ hs$/, '')); });
      var uno = { n: Math.max.apply(null, G0.map(function (x) { return x.n; })), txt: G0.length + ' guardias sin cubrir de hoy a pasado mañana', sub: ord.map(function (d) { return d + ' ' + D[d].join(' y '); }).join(' · '), fn: G0[0].fn, btn: G0[0].btn };
      var i = L.indexOf(G0[0]); L = L.filter(function (x) { return G0.indexOf(x) < 0; }); L.splice(Math.min(i, L.length), 0, uno);
    } catch (e) {}
    return L;
  }; })(paraHoy);
  /* con una ventana abierta, los mensajes quedaban tapados atrás: van adentro de la ventana y, al cerrarla, vuelven a su lugar */
  toast = (function (o) { return function () { var b = $('#toasts'), d = $('#modal'), c = d && d.open ? d : document.body; if (b && b.parentNode !== c) c.append(b); return o.apply(this, arguments); }; })(toast);
  $('#modal').addEventListener('close', function () { var b = $('#toasts'); if (b && b.parentNode !== document.body) document.body.append(b); });
