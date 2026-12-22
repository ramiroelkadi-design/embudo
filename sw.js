/* Juntos Gestión: avisos al celular y apertura rápida.
   · Avisos: los manda la tarea automática (apps-script/Avisos.gs), cifrados para cada teléfono.
   · Apertura: se muestra enseguida la última copia de la página y al mismo tiempo se baja la nueva. Si hay una versión distinta, la página se
     da cuenta sola (revisa al abrir) y se actualiza. Solo se guarda la página principal: los datos no pasan por acá. */
var CAJA = 'juntos-1', RAIZ = new URL(self.registration.scope).pathname;
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (K) { return Promise.all(K.map(function (k) { return k !== CAJA ? caches.delete(k) : null; })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u; if (r.mode !== 'navigate' || r.method !== 'GET') return; u = new URL(r.url); if (u.origin !== self.location.origin || (u.pathname !== RAIZ && u.pathname !== RAIZ + 'index.html')) return;
  e.respondWith((async function () {
    var c = await caches.open(CAJA), g = await c.match('inicio'), t = g ? Date.parse(g.headers.get('date') || '') : 0;
    var red = fetch(r).then(function (x) { if (x.ok && !x.redirected && /html/.test(x.headers.get('content-type') || '')) { var k = x.clone(); e.waitUntil(c.put('inicio', k)); } return x; });
    if (g && Date.now() - t < 7 * 864e5) { e.waitUntil(red.catch(function () {})); return g; }
    return red.catch(function (er) { if (g) return g; throw er; });
  })());
});
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data.json(); } catch (x) { d = { t: 'Juntos Gestión', b: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.t || 'Juntos Gestión', { body: d.b || '', icon: 'icon-192.png', badge: 'badge-96.png', tag: d.g || undefined, renotify: !!d.g, lang: 'es-AR', data: { u: d.u || '' } }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close(); var u = (e.notification.data || {}).u || '';
  e.waitUntil((async function () {
    var L = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (var i = 0; i < L.length; i++) if (L[i].url.indexOf(self.registration.scope) === 0) { try { await L[i].focus(); L[i].postMessage({ k: 'juntos-ir', u: u }); return; } catch (x) {} }
    await self.clients.openWindow('./' + (u ? '?ir=' + encodeURIComponent(u) : ''));
  })());
});
/* si el navegador cambia la dirección a la que llegan los avisos, la página la vuelve a guardar la próxima vez que se abre */
