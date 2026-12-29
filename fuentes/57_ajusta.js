  /* ===================== Pantallas chicas de notebook =====================
     Una tabla que no entra en su lugar se achica sola, hasta donde haga falta: primero los márgenes y los títulos en dos renglones, después los textos largos
     en varios renglones y después todo. Si ni así entra, cada fila pasa a ser una ficha con el nombre de cada dato arriba. Los importes no se parten hasta el tercer paso. Donde entra, no cambia nada; en el celular
     (menos de 900) tampoco, porque ahí las tablas ya se muestran de otra forma. Los estilos están en notebook.css. */
  (function () {
    if (!window.ResizeObserver || !window.MutationObserver) return;
    var P = ['aj1', 'aj2', 'aj3', 'aj4'];
    function ajusta(w) {
      var t = w.querySelector(':scope > table'), W = w.clientWidth; if (!t || !W || w.__ajW === W && w.__ajT === t) return; w.__ajW = W; w.__ajT = t;
      P.forEach(function (c) { t.classList.remove(c); }); if (window.innerWidth < 900) return;
      for (var i = 0; i < P.length && w.scrollWidth > W + 1; i++) {
        if (i === 1) t.querySelectorAll('td, th').forEach(function (c) { c.classList.toggle('aj-l', c.textContent.trim().length > 14); });
        if (i === 3) {
          if (!t.classList.contains('g-rank')) return;
          var H = Array.prototype.map.call(t.querySelectorAll('thead tr:last-child > *'), function (h) { return h.textContent.trim(); });
          t.querySelectorAll('tbody tr').forEach(function (r) { Array.prototype.forEach.call(r.children, function (c, k) { if (H[k] && !c.hasAttribute('data-l')) c.setAttribute('data-l', H[k]); }); });
          t.classList.remove('aj1', 'aj2', 'aj3');
        }
        t.classList.add(P[i]);
      }
    }
    var RO = new ResizeObserver(function (L) { L.forEach(function (e) { try { ajusta(e.target); } catch (x) { console.error(x); } }); });
    function busca(b) { b.querySelectorAll('.mx-wrap > table, .ind-tw > table, .g-rank').forEach(function (t) { var w = t.parentElement; if (w.__aj) return; w.__aj = 1; RO.observe(w); }); }
    ['#gview', '#gpBody', '#modal', '#onb'].forEach(function (q) { var b = $(q); if (!b) return; busca(b); new MutationObserver(function () { busca(b); }).observe(b, { childList: true, subtree: true }); });
  })();
