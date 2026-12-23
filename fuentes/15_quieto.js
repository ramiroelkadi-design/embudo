  /* ===================== Que la pantalla no se mueva sola =====================
     Cada vez que alguien guarda algo, la sección abierta se vuelve a dibujar. Acá se cuida lo que uno está haciendo: el cursor del buscador, el
     desplegable abierto, el botón que se está apretando, lo que se dejó desplegado y hasta dónde se corrieron las pestañas. */
  var QT = { sel: 0, ptr: 0, t: 0, r: 0, v: '' };
  document.addEventListener('pointerdown', function (e) { var t = e.target; QT.ptr = Date.now(); QT.sel = t && t.tagName === 'SELECT' && !t.disabled ? Date.now() : 0; }, true);
  ['pointerup', 'pointercancel', 'dragend', 'blur'].forEach(function (k) { window.addEventListener(k, function (e) { if (k !== 'blur' || e.target === window) QT.ptr = 0; }, true); });
  document.addEventListener('change', function (e) { if (e.target && e.target.tagName === 'SELECT') QT.sel = 0; }, true);
  function quietoEsp() {
    var a = document.activeElement, g = $('#gview'); if (QT.sel && Date.now() - QT.sel < 2e4 && a && a.tagName === 'SELECT' && g && g.contains(a)) return 700;
    return QT.ptr && Date.now() - QT.ptr < 2e3 ? 200 : 0;
  }
  function buscadorDe(g, h) { return Array.prototype.slice.call(g.querySelectorAll('input[type=search]')).filter(function (x) { return x.placeholder === h; })[0]; }
  /* vuelve a dibujar sin sacarle el cursor al buscador ni perder lo que se siguió escribiendo */
  keepFocusRender = function (fn) {
    var g = $('#gview'), a = document.activeElement, f = g && a && a.tagName === 'INPUT' && a.type === 'search' && g.contains(a) ? { v: a.value, p: a.selectionStart, h: a.placeholder } : null, r = fn(), n = f && buscadorDe(g, f.h);
    if (n && n !== a) try { if (n.value !== f.v) { n.value = f.v; n.dispatchEvent(new Event('input', { bubbles: true })); } if (document.activeElement !== n) n.focus({ preventScroll: true }); n.setSelectionRange(f.p, f.p); } catch (e) {}
    return r;
  };
  gRefresh = (function (o) { return function () {
    var d = quietoEsp(); if (d) { if (!QT.r) QT.r = setTimeout(function () { QT.r = 0; gRefresh(); }, d); return; }
    return o.apply(this, arguments);
  }; })(gRefresh);
  var QT_C = '.pst, .onb-chips, .kpis, .tabs, .g-months, .tbl-wrap, .mx-wrap, .g-table';
  gRenderView = (function (o) { return function () {
    var yo = this, A = arguments, g = $('#gview'), igual = QT.v === view && !!g, C = [], D = {}, d = igual ? quietoEsp() : 0;
    if (d) { if (!QT.t) QT.t = setTimeout(function () { QT.t = 0; gRenderView(); }, d); return; }
    if (igual) {
      g.querySelectorAll(QT_C).forEach(function (x, i) { if (x.scrollLeft > 4) C.push([i, x.className, x.scrollLeft]); });
      g.querySelectorAll('details').forEach(function (x) { var s = x.querySelector('summary'); if (s) D[s.textContent] = x.open; });
    }
    var r = igual ? keepFocusRender(function () { return o.apply(yo, A); }) : o.apply(yo, A); QT.v = view;
    if (igual) try {
      if (C.length) { var L = g.querySelectorAll(QT_C); C.forEach(function (c) { if (L[c[0]] && L[c[0]].className === c[1]) L[c[0]].scrollLeft = c[2]; }); }
      g.querySelectorAll('details').forEach(function (x) { var s = x.querySelector('summary'), k = s && s.textContent; if (k in D && x.open !== D[k]) x.open = D[k]; });
    } catch (e) { console.error(e); }
    return r;
  }; })(gRenderView);
