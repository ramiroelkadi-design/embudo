window.__JVER='-';
(function () {
  if (!window.FIREBASE_CONFIG || !window.fetch || window.__FB_MOCK && !window.__updTest) return;
  var marca = null, nueva = '', texto = null, textoT = 0, oculto = 0, aviso = null;
  function url() { return location.pathname + '?v=' + Date.now(); }
  /* primero se pregunta solo la fecha: bajar la página entera cada 5 minutos gastaba datos en el celular */
  function fecha() { return fetch(url(), { method: 'HEAD', cache: 'no-store' }).then(function (r) { return r.ok ? { m: r.headers.get('etag') || r.headers.get('last-modified') || '', f: Date.parse(r.headers.get('last-modified') || '') } : {}; }).catch(function () { return {}; }); }
  function leer() { return fetch(url(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : null; }).catch(function () { return null; }); }
  function libre() { var gp = document.getElementById('gp'), sh = document.querySelector('.sheet.open, #sheet:not([hidden])'), m = document.querySelector('dialog#modal[open]'), a = document.activeElement; return (!gp || gp.hidden) && !sh && !m && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)); }
  function pasando() { return Date.now() - (window.__tkUso || 0) < 60000; }
  function mostrar() { if (aviso) return; aviso = el('div', { class: 'upd-bar', role: 'status' }, el('span', { text: 'Hay una versión nueva de la plataforma.' }), el('button', { type: 'button', class: 'btn primary sm-btn', text: 'Actualizar', onclick: recarga })); document.body.append(aviso); }
  /* sw.js abre la última copia guardada: antes de recargar se deja ahí la versión nueva. Si aun así vuelve a abrir la vieja, no insiste */
  function recarga() {
    var ya = ''; try { ya = sessionStorage.getItem('juntos-rec') || ''; sessionStorage.setItem('juntos-rec', nueva + '|' + Date.now()); } catch (e) {} function va() { location.reload(); }
    if (!window.caches) return va(); var rep = ya.split('|')[0] === nueva && Date.now() - +ya.split('|')[1] < 120000;
    caches.open('juntos-1').then(function (c) { return rep || !texto || Date.now() - textoT > 60000 ? c.delete('inicio') : c.put('inicio', new Response(texto, { headers: { 'Content-Type': 'text/html; charset=utf-8', date: new Date().toUTCString() } })); }).then(va, va);
  }
  function insiste() { try { var x = (sessionStorage.getItem('juntos-rec') || '').split('|'); return x[0] === nueva && Date.now() - +x[1] < 120000; } catch (e) { return false; } }
  /* una pestaña que nadie mira no se recarga: cada recarga vuelve a leer toda la base */
  function aplicar() { if (document.hidden) return; if (libre() && !pasando() && !insiste()) recarga(); else mostrar(); }
  function revisar() {
    fecha().then(function (x) {
      if (x.m && x.m === marca) return; if (marca === null && x.m && x.f && Math.abs(x.f - Date.parse(document.lastModified)) < 1500) { marca = x.m; return; }
      return leer().then(function (t) { var v = t && /__JVER='(\w+)'/.exec(t); if (!v) return; marca = x.m || null; if (v[1] !== window.__JVER) { nueva = v[1]; texto = t; textoT = Date.now(); aplicar(); } });
    });
  }
  revisar(); setInterval(function () { if (!nueva) revisar(); }, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { oculto = Date.now(); return; } if (nueva) aplicar(); else if (Date.now() - oculto > 60000) revisar(); });
})();
