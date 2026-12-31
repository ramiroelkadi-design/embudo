/* Lo usa el favorito «★ Enviar a Juntos». Sale de bmMain (index.html): se cambia allá y se arma con armar.py */
var juntosComp = function bmMain(B) {
    var d = document, VER = /^(?:ver|leer|mostrar)(?: la)? (?:más|mas)(?: (?:texto|info|informaci[oó]n|detalles?|descripci[oó]n|caracter[ií]sticas))?[ .…]*$|descripci[oó]n completa|^ver (?:la )?descripci[oó]n/;
    var AL = /alquil/i.test(location.href + ' ' + d.title), PR = AL ? /(US\$|U\$S|USD|u\$s|\$)\s*\d[\d.]{2,}(?![\d.]|\s*(?:de\s+)?expensas)/i : /(US\$|U\$S|USD|u\$s)\s*[\d.]{4,}/i, PRG = new RegExp(PR.source, 'gi');
    var R = /https?:\/\/[^"'\s()<>\\,]+?\.(?:jpe?g|webp|png)(?:\?[^"'\s()<>\\,]*)?/gi;
    var box = d.getElementById('jg-bm') || d.createElement('div');
    box.id = 'jg-bm';
    box.style.cssText = 'position:fixed;z-index:2147483647;top:16px;right:16px;background:#012169;color:#fff;font:600 14px/1.4 Arial,sans-serif;padding:14px 34px 14px 16px;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.35);max-width:360px;max-height:80vh;overflow:auto';
    d.body.appendChild(box);
    function btn(t, fn, light) { var b = d.createElement('button'); b.textContent = t; b.style.cssText = 'margin-top:10px;margin-right:6px;background:' + (light ? 'transparent' : '#fff') + ';color:' + (light ? '#fff' : '#012169') + ';border:' + (light ? '1px solid #fff' : '0') + ';border-radius:8px;padding:8px 12px;font:700 13px Arial;cursor:pointer'; b.onclick = fn; return b; }
    function panel(html, nodes) {
      box.innerHTML = '<div>Juntos Gestión</div><div style="font-weight:400">' + html + '</div>';
      var x = d.createElement('button'); x.textContent = '×'; x.style.cssText = 'position:absolute;top:6px;right:8px;background:none;border:0;color:#fff;font-size:18px;cursor:pointer'; x.onclick = function () { box.remove(); }; box.appendChild(x);
      (nodes || []).forEach(function (n) { box.appendChild(n); });
    }
    function copyBtn(s) { return btn('Copiar comparable', function () { var t = d.createElement('textarea'); t.value = s; d.body.appendChild(t); t.select(); var c = false; try { c = d.execCommand('copy'); } catch (e) {} t.remove(); if (c) this.textContent = '¡Copiado! Pegálo en la tasación'; else prompt('Copiá este texto:', s); }); }
    function send(o, label) {
      var s = JSON.stringify(o);
      if (!B) { panel(label + ' listo. Copialo y pegalo en la tasación.', [copyBtn(s)]); return; }
      panel('Enviando ' + label + '…');
      fetch('https://firestore.googleapis.com/v1/projects/' + B.p + '/databases/(default)/documents/buzon/' + B.t + '/items?key=' + B.k, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { d: { stringValue: s }, t: { timestampValue: new Date().toISOString() } } }) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); panel('✔ Enviado a tu tasación en Juntos Gestión: ' + label + '. Podés seguir buscando.'); setTimeout(function () { box.remove(); }, 3500); })
        .catch(function () { panel('No se pudo enviar. Copialo y pegalo en la tasación:', [copyBtn(s)]); });
    }
    function srcOf(i) { return i.currentSrc || i.src || i.getAttribute('data-src') || i.getAttribute('data-lazy') || ''; }
    function fotosDe(root) {
      var S = {}, F = [];
      function a(u) { if (u && /^https?:/.test(u) && !S[u] && F.length < 300) { S[u] = 1; F.push(u); } }
      (root.outerHTML.replace(/\\u002F/gi, '/').replace(/\\\//g, '/').match(R) || []).forEach(a);
      [].forEach.call(root.querySelectorAll('img'), function (i) { a(srcOf(i)); });
      return F;
    }
    function textoDe(root, max) {
      var t = (root.innerText || '') + '\n' + [].map.call(root.querySelectorAll('[class*=descrip],[id*=descrip],[class*=Descrip]'), function (e) { return e.textContent; }).join('\n');
      return t.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').slice(0, max);
    }
    /* para leer la descripción entera se tocan los «Ver más» del texto: nunca un link a otra página, ni nada si es una lista de avisos */
    function fuera(b) { var x = b && b.closest ? b.closest('a[href]') : null; return !!x && !/^\s*(#|javascript:)/i.test(x.getAttribute('href')); }
    var L = [], Z0 = [[], false]; try { Z0 = tarjetas(); } catch (e) {}
    if (Z0[0].length < 2 || Z0[1]) [].forEach.call(d.querySelectorAll('button,a,[role=button],span,div,p'), function (b) {
      if (b.children.length > 3) return; var t = (b.innerText || '').trim().toLowerCase();
      if (t.length > 40 || !VER.test(t) || fuera(b)) return; L.push(b);
    });
    L = L.filter(function (b) { return !L.some(function (o) { return o !== b && b.contains(o); }); }).slice(0, 6);
    if (!L.length) go(); else desplegar();
    function desplegar() {   /* mientras se despliega, ningún link ni ventana nueva responde */
      var ab = window.open, para = function (e) { if (fuera(e.target)) { e.preventDefault(); e.stopPropagation(); } };
      try { window.open = function () { return null; }; } catch (e) {} d.addEventListener('click', para, true);
      L.forEach(function (b) { try { b.click(); } catch (e) {} });
      setTimeout(function () { d.removeEventListener('click', para, true); try { window.open = ab; } catch (e) {} go(); }, 900);
    }
    function tarjetas() {
        var cards = [], cw = [], maxW = 0, big = false;
        [].forEach.call(d.querySelectorAll('img'), function (i) {
          var r = i.getBoundingClientRect(); if (r.width < 120 || r.height < 80) return; if (r.width > maxW) maxW = r.width;
          var p = i.parentElement, n = 0;
          while (p && p !== d.body && n < 9) { var t = p.innerText || ''; if (t.length > 60 && PR.test(t)) break; p = p.parentElement; n++; }
          if (!p || p === d.body || n >= 9) { if (r.width >= 450) big = true; return; }
          var np = ((p.innerText || '').match(PRG) || []).length; if (np > 4) { if (r.width >= 450) big = true; return; }
          if (cards.indexOf(p) < 0) { cards.push(p); cw.push(r.width); }
        });
        var sw = cw.slice().sort(function (x, y) { return x - y; }), med = sw.length ? sw[Math.floor(sw.length / 2)] : 0;
        if (med && maxW > med * 1.5 && maxW >= 450) big = true;
        return [cards.filter(function (c) { return !cards.some(function (o) { return o !== c && o.contains(c); }); }), big];
    }
    function go() {
      try {
        var Z = tarjetas(), cards = Z[0], big = Z[1], m = d.querySelector('meta[property="og:image"]'), M = d.querySelector('main') || d.body;
        var one = { k: 'juntos-comp', v: 5, id: '' + Date.now() + Math.random(), url: location.href, titulo: d.title, og: m ? m.content : '', fotos: fotosDe(d.documentElement), texto: textoDe(M, 20000) };
        if (cards.length < 2 || big) { var otros = {}; if (big) cards.forEach(function (c) { fotosDe(c).forEach(function (u) { otros[u] = 1; }); }); one.fotos = one.fotos.filter(function (u) { return !otros[u]; }); send(one, 'el aviso (' + one.fotos.length + ' imágenes)'); return; }
        var items = cards.slice(0, 40).map(function (c, k) {
          var t = textoDe(c, 4000), ref = (/(?:Referencia|Ref\.?|Código)\s*:?\s*([A-Z]{2,}[-\w]*\d{3,})/i.exec(t) || [])[1] || '';
          var a = [].filter.call(c.querySelectorAll('a[href]'), function (x) { return /^https?:/.test(x.href) && x.href.split('#')[0] !== location.href.split('#')[0]; })[0];
          return { url: a ? a.href : location.href.split('#')[0] + '#ref=' + (ref || 'n' + (k + 1)), titulo: (t.split('\n').filter(function (x) { return x.trim().length > 8; })[0] || ('Comparable ' + (k + 1))).trim().slice(0, 120), texto: t, fotos: fotosDe(c), precio: (t.match(PR) || [''])[0] };
        });
        var list = d.createElement('div'); list.style.cssText = 'margin-top:8px;font-weight:400;font-size:13px';
        var chk = items.map(function (it) {
          var l = d.createElement('label'); l.style.cssText = 'display:flex;gap:8px;align-items:flex-start;padding:6px 0;border-top:1px solid rgba(255,255,255,.2);cursor:pointer';
          var c = d.createElement('input'); c.type = 'checkbox'; c.checked = true; c.style.marginTop = '3px';
          var sp = d.createElement('span'); sp.textContent = it.titulo + (it.precio ? ' · ' + it.precio : ''); l.appendChild(c); l.appendChild(sp); list.appendChild(l); return c;
        });
        panel('Encontré ' + items.length + ' propiedades en esta página. Elegí cuáles sumar a la tasación:', [list,
          btn('Enviar seleccionadas', function () { var sel = items.filter(function (it, k) { return chk[k].checked; }); if (!sel.length) return; send({ k: 'juntos-comp', v: 5, multi: true, id: '' + Date.now() + Math.random(), url: location.href, titulo: d.title, items: sel.map(function (it) { return { url: it.url, titulo: it.titulo, texto: it.texto, fotos: it.fotos }; }) }, sel.length + (sel.length === 1 ? ' propiedad' : ' propiedades')); }),
          btn('Es un solo aviso', function () { send(one, 'el aviso (' + one.fotos.length + ' imágenes)'); }, true)]);
      } catch (e) { alert('No se pudo leer la página: ' + e.message); }
    }
  };
