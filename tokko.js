/* Asistente «Juntos en Tokko». Lo abre el favorito «★ Juntos en Tokko» dentro de www.tokkobroker.com,
   con la sesión de Tokko de quien lo usa. No guarda usuarios, contraseñas ni claves.

   Qué hace:
   1. Crea en Tokko una propiedad NUEVA con lo que se cargó y aprobó en Juntos Gestión.
   2. Pasa a una propiedad que ya está en Tokko los cambios que la oficina aprobó, campo por campo.
   3. Trae a Juntos Gestión las estadísticas de los portales y el detalle de las consultas (solo lectura).

   CANDADOS: todo lo que escribe pasa por una de estas dos puertas.
   · escribir(): solo acepta direcciones de la ficha que se creó en esta misma pasada (NUEVA).
   · escribirED(): solo acepta la propiedad y los campos del cambio aprobado que se está pasando. Las direcciones permitidas se
     arman a partir de ese cambio y cualquier otra se corta: otra propiedad, otro campo, borrar la ficha.
   Las lecturas también van por una lista cerrada. */
(function () {
  'use strict';
  if (window.__juntosTokko) { window.__juntosTokko.abrir(); return; }
  var SRC = (document.currentScript && document.currentScript.src) || '', BASE = SRC.split('?')[0].replace(/[^/]*$/, ''), APP = '';
  try { APP = new URL(SRC).origin; } catch (e) {}
  var WEB = 'https://www.tokkobroker.com', H = location.hostname, EN_TOKKO = /(^|\.)tokkobroker\.com$/.test(H), EN_WWW = H === 'www.tokkobroker.com';

  /* ---------- pantalla ---------- */
  function el(t, p) {
    var e = document.createElement(t); p = p || {};
    Object.keys(p).forEach(function (k) { var v = p[k]; if (v == null || v === false) return; if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v; else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); });
    for (var i = 2; i < arguments.length; i++) (function add(c) { if (c == null || c === false) return; if (Array.isArray(c)) { c.forEach(add); return; } e.append(c.nodeType ? c : document.createTextNode(String(c))); })(arguments[i]);
    return e;
  }
  var CSS = ':host{all:initial}*{box-sizing:border-box}.p{position:fixed;top:14px;right:14px;z-index:2147483000;width:390px;max-width:calc(100vw - 28px);max-height:calc(100vh - 28px);display:flex;flex-direction:column;background:#fff;color:#142036;border:1px solid #d9dfea;border-radius:14px;box-shadow:0 18px 50px rgba(1,33,105,.28);font:14px/1.45 Inter,system-ui,-apple-system,"Segoe UI",sans-serif}'
    + '.h{display:flex;align-items:center;gap:10px;padding:12px 14px;background:#012169;color:#fff;border-radius:13px 13px 0 0}.h b{flex:1;font-size:15px}.h button{border:0;background:none;color:#fff;font-size:20px;line-height:1;cursor:pointer;padding:4px 8px;border-radius:8px}.h button:hover{background:rgba(255,255,255,.16)}'
    + '.b{padding:14px;overflow:auto;display:grid;gap:12px}.b p{margin:0}.sm{font-size:12.5px;color:#4a5875}h3{margin:0;font-size:13px;color:#3f4c66}'
    + '.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:38px;padding:8px 14px;border:1px solid #c9d2e3;border-radius:10px;background:#fff;color:#142036;font:600 14px/1.2 inherit;font-family:inherit;cursor:pointer;text-decoration:none}.btn:hover{border-color:#012169}.btn.pr{background:#012169;border-color:#012169;color:#fff}.btn[disabled]{opacity:.5;cursor:default}.fl{display:flex;flex-wrap:wrap;gap:8px}'
    + '.c{display:grid;grid-template-columns:56px 1fr;gap:10px;align-items:center;width:100%;text-align:left;padding:8px;border:1px solid #d9dfea;border-radius:12px;background:#fff;font:inherit;color:inherit;cursor:pointer}.c:hover{border-color:#012169}.c img,.c i{width:56px;height:46px;border-radius:8px;object-fit:cover;background:#eef2f8;display:block}.c b{display:block}.f{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;font-size:13.5px}.f span:nth-child(odd){color:#4a5875}'
    + '.av{padding:10px 12px;border-radius:10px;background:#fff1d6;color:#5e3d00;font-size:13.5px}.er{padding:10px 12px;border-radius:10px;background:#fbe9e7;color:#8f1d16;font-size:13.5px}.ok{padding:10px 12px;border-radius:10px;background:#e2f3ea;color:#185a37;font-size:13.5px}'
    + 'ol{list-style:none;margin:0;padding:0;display:grid;gap:7px}li{display:grid;grid-template-columns:20px 1fr auto;gap:8px;align-items:center;font-size:13.5px;color:#4a5875}li.on{color:#142036;font-weight:600}li.li{color:#142036}li.mal{color:#8a4b00}li i{width:18px;height:18px;border-radius:50%;border:2px solid #c9d2e3;display:grid;place-items:center;font:700 11px/1 inherit;font-style:normal}li.li i{background:#1f6b43;border-color:#1f6b43;color:#fff}li.mal i{background:#e39a1b;border-color:#e39a1b;color:#fff}li.on i{border-color:#012169;border-right-color:transparent;animation:g .8s linear infinite}@keyframes g{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){li.on i{animation:none}}'
    + '.ba{height:8px;border-radius:99px;background:#e6ecfa;overflow:hidden}.ba i{display:block;height:100%;width:0;background:#012169;transition:width .2s}ul{margin:0;padding-left:18px}label.ck{display:flex;gap:8px;align-items:flex-start;font-size:13.5px}:focus-visible{outline:3px solid #1f69ff;outline-offset:2px}';
  var host = el('div', { id: 'juntos-tokko' }), raiz = host.attachShadow({ mode: 'open' }), cuerpo = el('div', { class: 'b', 'aria-live': 'polite' }), ocupado = false;
  raiz.append(el('style', { text: CSS }), el('section', { class: 'p', role: 'dialog', 'aria-label': 'Juntos en Tokko' }, el('div', { class: 'h' }, el('b', { text: 'Juntos en Tokko' }), el('button', { type: 'button', 'aria-label': 'Cerrar', title: 'Cerrar', text: '×', onclick: function () { if (ocupado) { nota('Esperá a que termine: si cerrás ahora queda a medias.'); return; } host.hidden = true; host.style.display = 'none'; } })), cuerpo));
  document.documentElement.append(host);
  function pinta() { var L = [].concat.apply([], arguments).filter(Boolean); cuerpo.replaceChildren.apply(cuerpo, L); cuerpo.scrollTop = 0; }
  function nota(t) { var n = cuerpo.querySelector('.av.tmp'); if (n) n.remove(); cuerpo.prepend(el('p', { class: 'av tmp', text: t })); }
  function abrir() { host.hidden = false; host.style.display = ''; if (!ocupado) conectar(); }
  window.__juntosTokko = { abrir: abrir };
  window.addEventListener('beforeunload', function (e) { if (ocupado) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- hablar con la plataforma ---------- */
  var plat = null, EST = null, pend = {}, nr = 0, lat = null;
  function espera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function pide(k, datos, ms) {
    return new Promise(function (ok, mal) {
      var r = ++nr, m = Object.assign({ jg: 'tk', k: k, r: r }, datos || {}), fin = Date.now() + (ms || 30000), t;
      function manda() { try { plat.postMessage(m, APP); } catch (e) {} }
      function corta(e) { clearTimeout(t); clearInterval(v); delete pend[r]; mal(e); }
      var v = setInterval(function () { if (plat && plat.closed) corta(new Error('Se cerró la pestaña de Juntos Gestión.')); }, 700);
      t = setTimeout(function () { corta(new Error('La plataforma no contesta. Fijate que siga abierta.')); }, ms || 30000);
      pend[r] = function (x) { if (x.k === 'espera') { if (Date.now() + 1200 < fin) setTimeout(manda, 1200); return; } clearTimeout(t); clearInterval(v); delete pend[r]; if (x.error) mal(new Error(x.error)); else ok(x); };
      manda();
    });
  }
  window.addEventListener('message', function (ev) {
    var m = ev.data; if (ev.origin !== APP || !m || m.jg !== 'tk') return;
    if (m.k === 'lista-app') { if (!EST) { plat = ev.source; saluda(40000); } return; }
    if (m.k === 'tarea') { try { ev.source.postMessage({ jg: 'tk', k: 'late' }, APP); } catch (e) {} EST = Object.assign(EST || {}, m); plat = ev.source; (m.ids || []).forEach(function (i) { EXIST[i] = 1; if (i > MAXID) MAXID = i; }); if (m.tarea === 'cola') { cola(); return; } host.hidden = false; host.style.display = ''; if (ocupado || enCola) { if (m.tarea === 'cambio') prox = m.id; nota('Terminá esto y después seguimos con lo otro.'); } else sigue(); return; }
    if (m.r && pend[m.r]) pend[m.r](m);
  });
  function toma(x) { EST = x; EXIST = {}; MAXID = 0; (x.ids || []).forEach(function (i) { EXIST[i] = 1; if (i > MAXID) MAXID = i; }); }
  async function saluda(ms) {
    try { var x = await pide('hola', {}, ms); toma(x); clearInterval(lat); lat = setInterval(function () { try { plat.postMessage({ jg: 'tk', k: 'late' }, APP); } catch (e) {} }, 4000); sigue(); return true; }
    catch (e) { return e; }
  }
  async function conectar() {
    if (!EN_TOKKO) { pinta(el('p', { text: 'Este botón funciona dentro de Tokko.' }), el('p', { class: 'sm', text: 'Abrí Tokko, entrá con tu usuario y tocá el favorito ahí.' }), el('a', { class: 'btn pr', href: WEB + '/properties/', target: '_blank', rel: 'opener', text: 'Abrir Tokko' })); return; }
    if (!EN_WWW) { pinta(el('p', { text: 'Un paso más: vamos a la pantalla de Propiedades de Tokko.' }), el('p', { class: 'sm', text: 'Cuando termine de cargar, tocá otra vez el favorito «★ Juntos en Tokko».' }), el('button', { type: 'button', class: 'btn pr', text: 'Ir a Propiedades', onclick: function () { location.href = WEB + '/properties/'; } })); return; }
    pinta(el('p', { text: 'Conectando con Juntos Gestión…' }));
    var u = null; try { u = await leer('/api3/users/me', 'json'); } catch (e) {}
    if (!u || !u.user_data) { pinta(el('p', { class: 'av', text: 'Primero entrá a Tokko con tu usuario y contraseña. Después tocá otra vez el favorito.' })); return; }
    var e1 = null;
    if (plat || (window.opener && !window.opener.closed)) { plat = plat || window.opener; e1 = await saluda(6000); if (e1 === true) return; }
    pinta(el('p', { text: 'Falta conectar con Juntos Gestión.' }), e1 && /permiso/.test(e1.message) ? el('p', { class: 'er', text: e1.message }) : null, el('p', { class: 'sm', text: 'Se abre la plataforma en otra pestaña. Dejala abierta mientras trabajás acá.' }), el('button', { type: 'button', class: 'btn pr', text: 'Abrir Juntos Gestión', onclick: function () { plat = window.open(BASE + '#tokko', '_blank'); pinta(el('p', { text: 'Esperando a la plataforma…' }), el('p', { class: 'sm', text: 'Si te pide entrar, entrá con tu usuario. Después volvé a esta pestaña.' })); } }));
  }

  /* ---------- lecturas: lista cerrada ---------- */
  var LEER = [/^\/api3\/users\/me$/, /^\/portals\/api\/v1\/publication\/\?portal_id=\d+&limit=\d+&offset=\d+$/, /^\/portals\/\d+\/publication\/\d+\/stats_detail\/$/, /^\/marketing\/webcontact\/(assigned|new)\/\?$/, /^\/marketing\/more_webcontact_(assigned|new)\/\?last_id=\d+$/, /^\/search\/\?searchword=[^&]+$/, /^\/(user|branch)\/list_json\?default=0$/, /^\/multiuploader\/property\/\d+\/photo\/list$/, /^\/property\/\d+\/$/, /^\/company\/lead\/status$/];
  async function leer(u, tipo) {
    if (!LEER.some(function (r) { return r.test(u); })) throw new Error('Consulta no permitida.');
    for (var i = 0; ; i++) {
      var r = await fetch(u, { credentials: 'same-origin', redirect: 'follow' }).catch(function () { return null; });
      if (r && r.ok && !/\/(login|not_connected)/.test(r.url)) return tipo === 'json' ? r.json() : r.text();
      if (r && (r.status === 401 || r.status === 403 || /\/(login|not_connected)/.test(r.url))) throw new Error('Tokko cerró la sesión. Volvé a entrar y tocá otra vez el favorito.');
      if (i >= 3) throw new Error('Tokko no contesta (' + (r ? r.status : 'sin conexión') + ').');
      await espera(r && r.status === 429 ? 4000 * (i + 1) : 900 * (i + 1));
    }
  }
  function csrf() { var m = /(?:^|;\s*)csrftoken=([^;]+)/.exec(document.cookie); return m ? decodeURIComponent(m[1]) : ''; }

  /* ---------- candado y escritura: solo en la ficha recién creada ---------- */
  var NUEVA = 0, EXIST = {}, MAXID = 0;
  function candado(u) {
    if (!NUEVA || EXIST[NUEVA] || NUEVA <= MAXID) throw new Error('Candado: no hay una ficha nueva.');
    var m = /^\/property\/(\d+)\/(?:\?|update_publication_title\?|add_remove_tag\?|set_cover\?|set_is_blueprint\?|set_picture_order\?|add_contact\?)/.exec(u) || /^\/multiuploader\/property\/(\d+)\/photo\/upload$/.exec(u) || /^\/properties\/reservation\/(?:verify|save)_change\?property_id=(\d+)&value=2$/.exec(u) || /^\/api3\/files\/entities\/property\/(\d+)\/upload-init\/$/.exec(u);
    if (!m || +m[1] !== NUEVA) throw new Error('Candado: esa dirección no es de la ficha nueva.');
  }
  async function manda(u, o) {
    o = Object.assign({ credentials: 'same-origin' }, o || {}); o.headers = Object.assign({ 'X-Requested-With': 'XMLHttpRequest', 'X-CSRFToken': csrf() }, o.headers || {});
    var r = await fetch(u, o); if (/\/(login|not_connected)/.test(r.url)) throw new Error('Tokko cerró la sesión. Volvé a entrar y tocá otra vez el favorito.'); if (!r.ok) throw new Error('Tokko contestó ' + r.status); return r;
  }
  function escribir(u, o) { candado(u); return manda(u, o); }
  function forma(o) { var f = new URLSearchParams(); Object.keys(o).forEach(function (k) { f.append(k, o[k]); }); return f; }
  async function campo(k, v) { if (!/^[a-z_]+$/.test(k)) throw new Error('Campo raro'); var r = await escribir('/property/' + NUEVA + '/?' + k + '=:)', { method: 'POST', body: forma({ value: llano(v) }) }), t = (await r.text()).trim(); if (t && t.length < 300 && !/^</.test(t)) throw new Error(t.replace(/^"|"$/g, '')); }
  function llano(t) { return String(t == null ? '' : t).replace(/</g, '‹').replace(/>/g, '›'); }   /* Tokko toma lo que va entre < y > como código y lo borra */
  function html(t) { return llano(t).replace(/&/g, '&amp;').replace(/\r?\n/g, '<br />'); }

  /* ---------- buscador general de Tokko: propiedades en cualquier estado y contactos por nombre, mail o teléfono ---------- */
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function dig(t) { return String(t || '').replace(/\D/g, ''); }
  async function buscar(q) {
    var D = new DOMParser().parseFromString(await leer('/search/?searchword=' + encodeURIComponent(q), 'text'), 'text/html'), P = [], C = [];
    D.querySelectorAll('.searchcontact').forEach(function (n) {
      function x(s) { var e = n.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }
      var p = /open_property_display\((\d+)\)/.exec(n.getAttribute('onclick') || ''), u = n.querySelector('#hdnUrl'), k = /^\/contact\/(\d+)\/$/.exec((u && u.getAttribute('value')) || '');
      if (p) P.push({ id: +p[1], nom: x('.searchprofiledata-name'), est: x('.autocomplete_propstatus') }); else if (k) C.push({ id: k[1], nom: x('.searchprofiledata-name'), dat: x('.searchprofiledata-code') });
    });
    return { P: P, C: C };
  }
  /* propietario: si ya está como contacto en Tokko (mismo mail o celular) se usa ese; si no, se crea */
  var CNUEVO = '';
  async function contacto(p) {
    var tel = dig(p.t).slice(-8), mail = String(p.m || '').trim().toLowerCase(), qs = [mail, tel].filter(function (x) { return x && x.length >= 6; }); CNUEVO = '';
    for (var i = 0; i < qs.length; i++) {
      var R = null; try { R = await buscar(qs[i]); } catch (e) { if (/sesión/.test(e.message)) throw e; }
      var L = ((R && R.C) || []).filter(function (c) { return c.dat.split('|').some(function (d) { return (mail && d.toLowerCase().split(/\s+/).indexOf(mail) >= 0) || (tel.length === 8 && dig(d).slice(-8) === tel); }); });
      if (L.length) return { id: L[0].id, nom: L[0].nom, ya: true };
    }
    var d = dig(p.t); if (d && d.indexOf('54') !== 0) d = '549' + d.replace(/^0/, '').replace(/^(11)15(\d{8})$/, '$1$2'); 
    var r = await manda('/contact/add/?quickadd=true&name=' + encodeURIComponent(p.n || 'Propietario') + '&email=' + encodeURIComponent(mail) + '&phone=&cellphone=' + encodeURIComponent(d ? '+' + d : '')), id = (/\d{4,}/.exec(await r.text()) || [])[0];
    if (!id) throw new Error('No se pudo cargar el propietario como contacto.'); CNUEVO = id; return { id: id, nom: p.n, ya: false };
  }
  /* fichas que ya están en esa dirección, en cualquier estado. igual: puede ser la misma unidad */
  async function repetida(M) {
    var d = M.dir || {}, nro = dig(d.nro), pal = norm(d.calle).split(' ').filter(function (w) { return w.length > 1 && !/^(av|avda|avenida|calle|pasaje|pje|bv|boulevard|general|gral|doctor|dr|de|del|la|las|los|el|y|al)$/.test(w); });
    if (!nro || !pal.length) return [];
    function uni(t) { var k = norm(t), a = /\bpiso (\w+)/.exec(k), b = /\b(?:departamento|depto|dto|unidad) (\w+)/.exec(k); return [a ? a[1] : '', b ? b[1] : '']; }
    var yo = [norm(d.piso), norm(d.depto)];
    return (await buscar(d.calle + ' ' + nro)).P.filter(function (p) { var k = ' ' + norm(p.nom) + ' '; return k.indexOf(' ' + nro + ' ') >= 0 && pal.every(function (w) { return k.indexOf(' ' + w + ' ') >= 0; }); })
      .map(function (p) { var u = uni(p.nom); p.igual = !((yo[0] && u[0] && yo[0] !== u[0]) || (yo[1] && u[1] && yo[1] !== u[1])); return p; });
  }
  /* única función que crea: siempre agrega una ficha nueva */
  async function crear(M, cid) {
    if (NUEVA) throw new Error('Ya se creó una ficha en esta pasada.');
    if (!MAXID) throw new Error('Falta la lista de propiedades que ya están en Tokko. Cerrá y volvé a tocar el favorito.');
    var d = M.dir || {}, q = [['address', M.address], ['street', d.calle], ['street_number', dig(d.nro)], ['floor', d.piso], ['apartment_door', d.depto], ['address_complement', d.compl], ['lot_number', d.lote], ['type', M.tipo], ['division', M.zona.id], ['contact', cid], ['publication_title', llano(M.titulo)], ['fake_address', M.pub], ['fa_suggestion', 'true'], ['ptt_suggestion', 'true']].filter(function (x) { return x[1] != null && x[1] !== ''; }).map(function (x) { return x[0] + '=' + encodeURIComponent(x[1]); }).join('&');
    var r = await fetch('/property/add_execute/?' + q, { credentials: 'same-origin' }), m = /\/property\/(\d+)/.exec(r.url), id = m ? +m[1] : 0;
    if (!id) throw new Error('Tokko no creó la propiedad' + (r.ok ? '.' : ' (' + r.status + ').'));
    if (EXIST[id] || id <= MAXID) throw new Error('Tokko devolvió una propiedad que ya existía (N.º ' + id + '). No se modificó nada.');
    NUEVA = id; return id;
  }
  async function foto(f, i, data) {
    var b = await (await fetch(data)).blob(), fd = new FormData(); fd.append('property_photo_files[]', b, 'foto-' + String(i + 1).padStart(2, '0') + '.jpg');
    var r = await escribir('/multiuploader/property/' + NUEVA + '/photo/upload', { method: 'POST', body: fd }), j = await r.json(), x = (j.files || [])[0]; if (!x || !x.id || x.error) throw new Error('No se subió'); return x.id;
  }
  async function archivo(nom, data) {
    var b = await (await fetch(data)).blob(), J = { 'Content-Type': 'application/json' };
    var r = await escribir('/api3/files/entities/property/' + NUEVA + '/upload-init/', { method: 'POST', headers: J, body: JSON.stringify({ name: nom, content_type: b.type || 'application/pdf', size: b.size }) }), j = await r.json(), id = j.file_item && j.file_item.id, U = j.part_upload_urls || [], ps = j.part_size || b.size;
    if (!id || !U.length) throw new Error('Tokko no aceptó el archivo');
    for (var i = 0; i < U.length; i++) { var w = await fetch(typeof U[i] === 'string' ? U[i] : U[i].url, { method: 'PUT', credentials: 'include', body: b.slice(i * ps, (i + 1) * ps) }); if (!w.ok) throw new Error('Se cortó la subida'); }
    await manda('/api3/files/items/' + encodeURIComponent(id) + '/upload-complete/', { method: 'POST', headers: J, body: '{}' });
  }
  async function listaTk(que) { var t = await leer('/' + que + '/list_json?default=0', 'text'), L = [], re = /['"]_?(\d+)['"]\s*:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g, m; while ((m = re.exec(t))) L.push({ id: m[1], n: (m[2] != null ? m[2] : m[3]).replace(/\\u([0-9a-f]{4})/gi, function (x, h) { return String.fromCharCode(parseInt(h, 16)); }).replace(/\\(.)/g, '$1') }); return L; }
/* mismo nombre; si no, el que tenga el mismo nombre de pila y todas las palabras del más corto («Juan Grasso» y «Juan Fernando Grasso»), siempre que sea uno solo */
  function busca(L, nombres) {
    function pal(t) { return norm(t).split(' ').filter(function (w) { return w.length > 1; }); }
    var i, k, x; for (i = 0; i < nombres.length; i++) { k = norm(nombres[i]); if (!k) continue; x = L.filter(function (y) { return norm(y.n) === k; }); if (x.length === 1) return x[0]; }
    for (i = 0; i < nombres.length; i++) { var a = pal(nombres[i]); if (a.length < 2) continue; x = L.filter(function (y) { var b = pal(y.n), c = a.length <= b.length ? a : b, d = c === a ? b : a; return c.length > 1 && c[0] === d[0] && c.every(function (w) { return d.indexOf(w) >= 0; }); }); if (x.length === 1) return x[0]; }
    return null;
  }

  /* ---------- segundo candado: cambios aprobados en una propiedad que ya está en Tokko ---------- */
  var ED = null, CAMPOS = {}; 'type division_and_zipcode internal_comments room_amount suite_amount bathroom_amount toilet_amount parking_lot_amount floors_amount floors_in_building appartments_per_floor elevator_amount roofed_surface semiroofed_surface unroofed_surface total_surface surface front_measure depth_measure zonification age property_condition situation disposition orientation expenses credit_eligible'.split(' ').forEach(function (k) { CAMPOS[k] = 1; });
  function abreED(M) {
    var i = +M.tid, B = '/property/' + i + '/', X = {}, R = [], RS = '/properties/reservation/'; ED = null;
    if (!i || !EXIST[i]) throw new Error('Esa propiedad no está en la lista de la plataforma. Cerrá y volvé a tocar el favorito.');
    M.pasos.forEach(function (s) {
      if (s.t === 'campo' && CAMPOS[s.c]) X[B + '?' + s.c + '=:)'] = 1; else if (s.t === 'desc') X[B + '?description=:)'] = 1; else if (s.t === 'titulo') X[tituloU(i, s.v)] = 1;
      else if (s.t === 'op' && /^OP-[12]-(primary|secondary)$/.test(s.q) && /^\d+$/.test(s.v)) X[B + '?' + s.q + '=' + s.v] = 1; else if (s.t === 'op' && /^OP-[12]-ENA$/.test(s.q) && /^(true|false)$/.test(s.v)) X[B + '?' + s.q + '=' + s.v] = 1;
      else if (s.t === 'tag' && /^(add|remove)$/.test(s.ac)) X[B + 'add_remove_tag?tag=' + (+s.id) + '&action=' + s.ac] = 1;
      else if (s.t === 'dir') X['/api3/properties/' + i + '/address/'] = 1;
      else if (s.t === 'vidB') X['/property/delete_property_video?property_id=' + i + '&video_pk=' + (+s.pk)] = 1; else if (s.t === 'vidA') X['/property/add_property_video'] = 1;
      else if (s.t === 'doc') X['/api3/files/entities/property/' + i + '/upload-init/'] = 1;
      else if (s.t === 'ase') { X[B + '?lead_receiver_user_same_producer=:)'] = 1; X[B + '?branch=:)'] = 1; }
      else if (s.t === 'est' && [1, 2, 4].indexOf(+s.v) >= 0) { X[RS + 'verify_change?property_id=' + i + '&value=' + (+s.v)] = 1; X[+s.v === 4 ? RS + 'new_property_concreted' : RS + 'save_change?property_id=' + i + '&value=' + (+s.v)] = 1; }
      else if (s.t === 'fotos') { X['/multiuploader/property/' + i + '/photo/upload'] = 1; R.push([new RegExp('^/property/' + i + '/(?:set_cover\\?picture_id=(\\d+)|set_is_blueprint\\?is_blueprint=(?:true|false)&picture_id=(\\d+)|set_picture_order\\?order=\\d+&picture_id=(\\d+)&from_upload=)$'), 'mia']); if (s.borra.length) R.push([/^\/multiuploader\/property\/photo\/delete\?id=(\d+)$/, 'borra']); }
      else throw new Error('Candado: hay un paso que no se puede hacer (' + s.t + ').');
    });
    ED = { id: i, X: X, R: R, mia: {}, borra: {} };   /* mia: fotos de esta propiedad; borra: las que se aprobó sacar */
  }
  function escribirED(u, o) {
    var ok = ED && (ED.X[u] === 1 || ED.R.some(function (r) { var m = r[0].exec(u), id = m && (m[1] || m[2] || m[3]); return !!id && ED[r[1]][id] === 1; }));
    if (!ok) throw new Error('Candado: eso no está en el cambio aprobado.'); return manda(u, o);
  }
  function tituloU(i, v) { return '/property/' + i + '/update_publication_title?title=' + encodeURIComponent(llano(v).trim().slice(0, 100)); }
  function dicho(t) { return ((/message['"]?\s*:\s*(['"])(.*?)\1/.exec(t) || [])[2] || '').replace(/<[^>]+>/g, ' ').trim(); }
  async function campoED(k, v) { var r = await escribirED('/property/' + ED.id + '/?' + k + '=:)', { method: 'POST', body: forma({ value: k === 'division_and_zipcode' ? v : llano(v) }) }), t = (await r.text()).trim(); if (k !== 'division_and_zipcode' && t && t.length < 300 && !/^</.test(t)) throw new Error(t.replace(/^"|"$/g, '')); }
  async function fotosDe(i) { return (await leer('/multiuploader/property/' + i + '/photo/list', 'json')).map(function (x) { var d = x.data || {}; return { id: +x.id, u: d.url || x.url || x.file, pl: /action-active/.test(d.is_blueprint || '') }; }); }
  function marcaFotos(L) { L.forEach(function (x) { ED.mia[x.id] = 1; }); return L; }
  /* primero sube las nuevas; si alguna falla no borra ninguna. Después saca, ordena, marca planos y portada */
  async function fotosED(s, DAT, nf, av) {
    var i = ED.id, L = marcaFotos(await fotosDe(i)), nue = {}, falla = 0, k, id;
    for (k = 0; k < s.agrega.length; k++) {
      var a = s.agrega[k]; av('subiendo ' + (k + 1) + ' de ' + s.agrega.length);
      for (var n = 0; n < 2 && !nue[a.id]; n++) { try { if (!DAT[a.id]) throw new Error('sin foto'); var b = await (await fetch(DAT[a.id])).blob(), fd = new FormData(); fd.append('property_photo_files[]', b, 'foto-' + String(L.length + k + 1).padStart(2, '0') + '.jpg'); var j = await (await escribirED('/multiuploader/property/' + i + '/photo/upload', { method: 'POST', body: fd })).json(), x = (j.files || [])[0]; if (x && x.id && !x.error) { nue[a.id] = +x.id; ED.mia[x.id] = 1; } } catch (e) { if (/Candado/.test(e.message)) throw e; } }
      if (!nue[a.id]) falla++;
    }
    if (s.agrega.length) { L = marcaFotos(await fotosDe(i)); Object.keys(nue).forEach(function (q) { var y = L.filter(function (z) { return z.id === nue[q]; })[0]; if (y) nf[q] = y.u; }); }
    if (falla) throw new Error(falla === 1 ? 'Una foto no se pudo subir' : falla + ' fotos no se pudieron subir');
    var sac = {}; s.borra.forEach(function (u) { sac[u] = 1; }); sac = L.filter(function (y) { return sac[y.u]; });
    if (sac.length && sac.length >= L.length) throw new Error('No puede quedar sin fotos');
    for (k = 0; k < sac.length; k++) { av('sacando ' + (k + 1) + ' de ' + sac.length); ED.borra[sac[k].id] = 1; await escribirED('/multiuploader/property/photo/delete?id=' + sac[k].id); }
    if (sac.length) L = await fotosDe(i);
    function num(q) { if (q.charAt(0) === '#') return nue[q.slice(1)] || 0; var y = L.filter(function (z) { return z.u === q; })[0]; return y ? y.id : 0; }
    if (s.orden) {
      var quiero = s.orden.map(num).filter(Boolean); quiero = quiero.concat(L.map(function (y) { return y.id; }).filter(function (q) { return quiero.indexOf(q) < 0; }));
      for (var v = 0; v < 2 && L.map(function (y) { return y.id; }).join() !== quiero.join(); v++) { for (k = 0; k < quiero.length; k++) { av('ordenando ' + (k + 1) + ' de ' + quiero.length); await escribirED('/property/' + i + '/set_picture_order?order=' + (k + v) + '&picture_id=' + quiero[k] + '&from_upload='); } L = await fotosDe(i); }
      if (L.map(function (y) { return y.id; }).join() !== quiero.join()) throw new Error('El orden de las fotos no quedó igual');
    }
    var PL = s.pl.map(function (y) { return [num(y.u), y.v]; }).concat(s.agrega.filter(function (y) { return y.pl; }).map(function (y) { return [nue[y.id], 1]; }));
    for (k = 0; k < PL.length; k++) if (PL[k][0]) await escribirED('/property/' + i + '/set_is_blueprint?is_blueprint=' + (PL[k][1] ? 'true' : 'false') + '&picture_id=' + PL[k][0]);
    if (s.port && (id = num(s.port))) await escribirED('/property/' + i + '/set_cover?picture_id=' + id);
  }
  /* un paso del cambio */
  async function pasoED(s, DAT, nf, av) {
    var i = ED.id, B = '/property/' + i + '/', J = { 'Content-Type': 'application/json' }, r, t;
    if (s.t === 'op') { await escribirED(B + '?' + s.q + '=' + s.v); return; }
    if (s.t === 'campo') return campoED(s.c, s.v);
    if (s.t === 'tag') { await escribirED(B + 'add_remove_tag?tag=' + (+s.id) + '&action=' + s.ac); return; }
    if (s.t === 'titulo') { t = await (await escribirED(tituloU(i, s.v))).text(); if (/success['"]?\s*:\s*false/i.test(t)) throw new Error(dicho(t) || 'Tokko no aceptó el título'); try { r = JSON.parse(t).publication_title; } catch (e) { r = null; } if (r != null && norm(r) !== norm(llano(s.v).trim().slice(0, 100))) throw new Error('Tokko no guardó el título'); return; }
    if (s.t === 'desc') { var fd = new FormData(); fd.append('value', html(s.v)); await escribirED(B + '?description=:)', { method: 'POST', body: fd }); return; }
    if (s.t === 'dir') {   /* se manda la dirección completa: lo que no cambia va como está en la ficha */
      var D = new DOMParser().parseFromString(await leer(B, 'text'), 'text/html'), o = {}; D.querySelectorAll('#modal_address_inputs_container input[name]').forEach(function (x) { o[x.getAttribute('name')] = x.getAttribute('data-init') || x.getAttribute('value') || ''; });
      if (!('address' in o)) throw new Error('No se pudo leer la dirección de la ficha'); Object.keys(s.v).forEach(function (k) { if (k !== 'address' || s.v[k]) o[k] = s.v[k]; }); r = await (await escribirED('/api3/properties/' + i + '/address/', { method: 'POST', headers: J, body: JSON.stringify(o) })).json(); if (r && r.error) throw new Error(String(r.error)); return;
    }
    if (s.t === 'vidB') { await escribirED('/property/delete_property_video?property_id=' + i + '&video_pk=' + (+s.pk)); return; }
    if (s.t === 'vidA') { if (!s.prov) throw new Error('Tokko no reconoce ese enlace'); await escribirED('/property/add_property_video', { method: 'POST', body: forma({ property_id: i, title: s.n, video_id: s.vid, provider: s.prov, description: '' }) }); return; }
    if (s.t === 'fotos') return fotosED(s, DAT, nf, av);
    if (s.t === 'doc') {
      if (!DAT[s.id]) throw new Error('No se encontró el archivo'); var b = await (await fetch(DAT[s.id])).blob(), j = await (await escribirED('/api3/files/entities/property/' + i + '/upload-init/', { method: 'POST', headers: J, body: JSON.stringify({ name: s.nom, content_type: b.type || 'application/pdf', size: b.size }) })).json(), id = j.file_item && j.file_item.id, U = j.part_upload_urls || [], ps = j.part_size || b.size;
      if (!id || !U.length) throw new Error('Tokko no aceptó el archivo'); for (var k = 0; k < U.length; k++) { var w = await fetch(typeof U[k] === 'string' ? U[k] : U[k].url, { method: 'PUT', credentials: 'include', body: b.slice(k * ps, (k + 1) * ps) }); if (!w.ok) throw new Error('Se cortó la subida'); }
      await manda('/api3/files/items/' + encodeURIComponent(id) + '/upload-complete/', { method: 'POST', headers: J, body: '{}' }); return;
    }
    if (s.t === 'ase') { var u = busca(await listaTk('user'), s.nombres); if (!u) throw new Error('No encontré ese asesor en Tokko'); await campoED('lead_receiver_user_same_producer', u.id); var su = busca(await listaTk('branch'), [s.suc, u.n]); if (su) await campoED('branch', su.id); return; }
    if (s.t === 'est') {
      var RS = '/properties/reservation/'; t = await (await escribirED(RS + 'verify_change?property_id=' + i + '&value=' + (+s.v))).text(); if (/option['"]?\s*:\s*['"]error/.test(t)) throw new Error(dicho(t) || 'Tokko no dejó cambiar el estado');
      t = await (await (+s.v === 4 ? escribirED(RS + 'new_property_concreted', { method: 'POST', body: forma({ property_id: i, concreted_options: s.r, comment: s.x }) }) : escribirED(RS + 'save_change?property_id=' + i + '&value=' + (+s.v)))).text(); if (/option['"]?\s*:\s*['"]error/.test(t)) throw new Error(dicho(t) || 'Tokko no dejó cambiar el estado'); return;
    }
    throw new Error('Paso desconocido');
  }
  var GR = { op: 'pre', campo: 'dat', dir: 'dat', tag: 'tag', titulo: 'txt', desc: 'txt', vidB: 'txt', vidA: 'txt', fotos: 'fot', doc: 'doc', ase: 'ase', est: 'est' }, GN = [['lee', 'Archivos preparados'], ['pre', 'Precio'], ['dat', 'Datos'], ['tag', 'Servicios y comodidades'], ['txt', 'Textos y video'], ['fot', 'Fotos'], ['doc', 'Documentos'], ['ase', 'Asesor'], ['est', 'Estado'], ['ver', 'Control']];
  async function cambiar(M) {
    if (ocupado) return false; ocupado = true; NUEVA = 0;
    var mal = [], nom = [], malDoc = [], por = [], nf = {}, DAT = {}, AR = [], hay = { ver: 1 };
    M.pasos.forEach(function (s) { hay[GR[s.t]] = 1; if (s.t === 'fotos') s.agrega.forEach(function (a) { AR.push(a.id); }); if (s.t === 'doc') AR.push(s.id); }); if (AR.length) hay.lee = 1;
    var P = pasos(GN.filter(function (g) { return hay[g[0]]; })), g = '', malG = {};
    pinta(el('b', { text: M.dir }), P.n, el('p', { class: 'sm', text: 'Dejá abiertas las dos pestañas hasta que termine.' }));
    try {
      await pide('empieza', { id: M.id });
      for (var z = 0; z < AR.length; z++) { P.on('lee', (z + 1) + ' de ' + AR.length); try { DAT[AR[z]] = (await pide('arch', { id: M.id, a: AR[z] }, 60000)).d; } catch (e) { if (plat.closed) throw e; } } if (AR.length) P.fin('lee', AR.some(function (a) { return !DAT[a]; }), '');
      abreED(M);
      for (var k = 0; k < M.pasos.length; k++) {
        var s = M.pasos[k], h = GR[s.t]; if (h !== g) { if (g) P.fin(g, malG[g], malG[g] || ''); g = h; } P.on(g, '');
        for (var n = 0; ; n++) { try { await pasoED(s, DAT, nf, function (t) { P.on(g, t); }); break; } catch (e) { if (/Candado|sesión/.test(e.message)) throw e; if (n >= 1 || s.t === 'fotos' || s.t === 'est' || s.t === 'vidA' || s.t === 'doc') { mal.push(s.t === 'campo' ? s.c : s.t === 'ase' ? 'ase' : s.t); if (nom.indexOf(s.n) < 0) nom.push(s.n); if (s.t === 'doc') malDoc.push(s.n); por.push(s.n + ': ' + e.message); malG[g] = 'revisar'; break; } await espera(1000); } }
      }
      if (g) P.fin(g, malG[g], malG[g] || ''); P.on('ver'); ED = null; var v = null; try { v = await pide('cambio-fin', { id: M.id, mal: mal, nom: nom, malDoc: malDoc, nf: nf }, 40000); } catch (e) {}
      var q = v ? v.mal : nom; P.fin('ver', !v || q.length || v.sinVer, ''); ocupado = false;
      pinta(!q.length && v && !v.sinVer ? el('p', { class: 'ok' }, el('b', { text: 'Listo. ' }), M.dir + ' ya quedó cambiada en Tokko.') : el('div', { class: 'av' }, el('p', { text: q.length ? 'En ' + M.dir + ' quedó sin pasar: ' + q.join(', ') + '.' : 'Se pasó, pero no se pudo controlar. Fijate en la ficha que haya quedado bien.' }), por.length ? el('ul', {}, por.slice(0, 6).map(function (x) { return el('li', { style: 'display:list-item', text: x }); })) : null),
        el('div', { class: 'fl' }, el('a', { class: 'btn', href: '/property/' + M.tid + '/', target: '_blank', rel: 'noopener', text: 'Abrir la ficha' }), volver('Seguir')));
      setTimeout(sigueProx, 300); return !q.length;
    } catch (e) {
      ED = null; ocupado = false; if (Object.keys(nf).length || nom.length) { try { await pide('cambio-fin', { id: M.id, mal: mal, nom: nom.concat(['Quedó a medias']), malDoc: malDoc, nf: nf }, 40000); } catch (e2) {} } else { try { await pide('corta', { id: M.id, e: e.message }, 8000); } catch (e3) {} }
      pinta(el('p', { class: 'er', text: e.message }), el('p', { class: 'sm', text: 'Si llegó a cambiar algo, al volver a pasarlo se hace solo lo que falta.' }), el('div', { class: 'fl' }, volver())); setTimeout(sigueProx, 300); return false;
    }
  }
  /* desde la lista, o cuando algo cambió en Tokko después del pedido */
  async function verCambio(c, directo) {
    pinta(el('p', { text: 'Mirando cómo está ahora en Tokko…' })); var x;
    try { x = await pide('cambio', { id: c.id }, 45000); } catch (e) { pinta(el('p', { class: 'er', text: e.message }), volver()); return; }
    if (x.listo) { pinta(el('p', { class: 'ok', text: 'Eso ya estaba así en Tokko: el cambio quedó cerrado.' }), volver('Seguir')); return; }
    var M = x.m, ch = M.items.filter(function (y) { return y.cho; }); if (directo && !ch.length) return cambiar(M);
    pinta(el('b', { text: M.dir }), el('div', { class: 'f' }, M.items.map(function (y) { return fila(y.n, y.a && y.k !== 'desc' ? y.a + ' → ' + y.d : y.d); })),
      ch.length ? el('div', { class: 'av' }, el('p', { text: 'Alguien cambió esto en Tokko después del pedido:' }), el('ul', {}, ch.map(function (y) { return el('li', { style: 'display:list-item', text: y.n + ': ahora dice ' + y.cho }); }))) : null,
      el('p', { class: 'sm', text: 'Se cambia solo esto, y solo en esta propiedad.' }), el('div', { class: 'fl' }, el('button', { type: 'button', class: 'btn pr', text: ch.length ? 'Pasar igual' : 'Cambiar en Tokko', onclick: function () { cambiar(M); } }), volver()));
  }
  /* estado de las consultas que se marcaron en la plataforma. Tercer candado: solo los contactos de esa lista */
  var LEADS = {};
  function escribirLead(ids, st) { if (!ids.length || !/^\d+$/.test(st) || ids.some(function (i) { return LEADS[i] !== 1; })) throw new Error('Candado: esa consulta no está en la lista.'); return manda('/contacts/set_lead_status', { method: 'POST', body: forma({ ids: JSON.stringify(ids.map(Number)), status_id: st }) }); }
  async function pasaLeads() {
    var L = (await pide('leads', {}, 20000)).L || [], id = {}, g = {}, ok = []; if (!L.length) return 0;
    var E = await leer('/company/lead/status', 'json'); (Array.isArray(E) ? E : Object.keys(E).map(function (k) { return E[k]; })).forEach(function (s) { id[norm(s.name)] = String(s.id); }); LEADS = {};
    L.forEach(function (x) { var i = id[norm(x.e)]; if (i && /^\d+$/.test(x.c)) { LEADS[x.c] = 1; (g[i] = g[i] || []).push(x.c); } });
    for (var k in g) for (var a = 0; a < g[k].length; a += 40) { var T = g[k].slice(a, a + 40); try { await escribirLead(T, k); ok = ok.concat(T); } catch (e) { if (/Candado|sesión/.test(e.message)) throw e; } }
    LEADS = {}; await pide('leads-fin', { ok: ok }, 20000); return ok.length;
  }
  async function verLeads() {
    if (ocupado) return; ocupado = true; pinta(el('p', { text: 'Pasando el estado de las consultas…' })); var n = 0, e1 = ''; try { n = await pasaLeads(); } catch (e) { e1 = e.message; } ocupado = false;
    pinta(e1 ? el('p', { class: 'er', text: e1 }) : el('p', { class: 'ok' }, el('b', { text: 'Listo. ' }), n + (n === 1 ? ' consulta actualizada' : ' consultas actualizadas') + ' en Tokko.'), el('div', { class: 'fl' }, volver('Seguir')));
  }
  /* pase automático: hace de a uno todo lo aprobado y queda esperando */
  var visto = {}, enCola = false, masCola = false, hechos = [], prox = '';
  function sigueProx() { var id = prox; prox = ''; if (id && !EST.solo && !enCola && !ocupado) { EST.tarea = ''; EST.id = ''; verCambio({ id: id }, true); } }
  async function cola() {
    if (enCola || ocupado) { masCola = true; return; } enCola = true;
    try {
      for (var vuelta = 0; vuelta < 60; vuelta++) {
        masCola = false; var E = await pide('hola', {}, 15000); toma(E); if (!E.solo) break;
        var c = (E.cambios || []).filter(function (y) { return !y.choque && !visto[y.id + y.t]; })[0], p = c ? null : (E.cargas || []).filter(function (y) { return !visto[y.id + y.t]; })[0]; if (!c && !p) { if (masCola) continue; if (E.leads) { try { var nl = await pasaLeads(); if (nl) hechos.unshift(nl + (nl === 1 ? ' consulta actualizada' : ' consultas actualizadas')); } catch (e) { hechos.unshift(e.message); } } break; }
        if (c) {
          visto[c.id + c.t] = 1; pinta(el('p', { text: 'Mirando ' + c.dir + '…' })); var x = null; try { x = await pide('cambio', { id: c.id }, 45000); } catch (e) { hechos.unshift(c.dir + ': ' + e.message); continue; }
          if (x.listo) { hechos.unshift(c.dir + ': ya estaba'); continue; } if (x.m.items.some(function (y) { return y.cho; })) { try { await pide('cambio-fin', { id: c.id, choque: true, mal: ['ase', 'docs', 'elevator_amount', 'floors_in_building'], malDoc: [], nom: [], nf: {} }, 40000); } catch (e) {} hechos.unshift(c.dir + ': cambió algo en Tokko, hay que revisarlo'); continue; }
          hechos.unshift(c.dir + (await cambiar(x.m) ? ': cambiada' : ': quedó algo sin pasar'));
        } else {
          visto[p.id + p.t] = 1; pinta(el('p', { text: 'Preparando ' + p.dir + '…' })); var M = null, D = null; try { M = (await pide('carga', { id: p.id })).m; D = await repetida(M); } catch (e) {}
          if (!M || !D || D.some(function (y) { return y.igual; })) { hechos.unshift(p.dir + ': puede estar repetida, creala desde la lista'); continue; } var es = await pasar(p, M); hechos.unshift(p.dir + (es === 2 ? ': publicada' : es ? ': creada, en tasación' : ': no se pudo crear'));
        }
      }
    } catch (e) { hechos.unshift(e.message); }
    enCola = false; if (masCola) { cola(); return; } inicio();
  }

  /* ---------- pantallas ---------- */
  function sigue() {
    var t = EST.tarea, id = EST.id; EST.tarea = ''; EST.id = '';
    if (t === 'stats') { traer(); return; }
    if (t === 'cambio' && id) { verCambio({ id: id }, true); return; }
    if (EST.solo && ((EST.cambios || []).length || (EST.cargas || []).length || EST.leads || t === 'cola')) { cola(); return; }
    if (t === 'carga' && id) { var c = (EST.cargas || []).filter(function (x) { return x.id === id; })[0]; if (c) { detalle(c); return; } }
    inicio();
  }
  function hace(t) { if (!t) return 'todavía no se trajeron'; var d = Math.floor((Date.now() - new Date(t)) / 864e5); return d < 1 ? 'actualizadas hoy' : d === 1 ? 'actualizadas ayer' : 'actualizadas hace ' + d + ' días'; }
  function inicio() {
    var L = EST.cargas || [], K = EST.cambios || [], ck = el('input', { type: 'checkbox' }); ck.checked = !!EST.solo; ck.addEventListener('change', function () { var v = ck.checked; EST.solo = v; pide('solo', { v: v }).then(function () { if (v) cola(); else inicio(); }, function (e) { nota(e.message); }); });
    pinta(el('label', { class: 'ck' }, ck, el('span', {}, el('b', { text: 'Pasar solo lo que se aprueba' }), el('span', { class: 'sm', style: 'display:block', text: EST.solo ? 'Dejá esta pestaña abierta: lo que la oficina apruebe se pasa sin tocar nada.' : 'Mientras esta pestaña esté abierta, lo que la oficina apruebe se pasa sin tocar nada.' }))),
      hechos.length ? el('div', { class: 'sm' }, el('b', { text: 'Lo último' }), el('ul', {}, hechos.slice(0, 5).map(function (x) { return el('li', { style: 'display:list-item', text: x }); }))) : null,
      K.length ? el('h3', { text: 'Cambios aprobados' }) : null, K.map(function (c) { return el('button', { type: 'button', class: 'c', onclick: function () { verCambio(c); } }, c.th ? el('img', { src: c.th, alt: '', referrerpolicy: 'no-referrer' }) : el('i'), el('span', {}, el('b', { text: c.dir }), el('span', { class: 'sm', text: [c.res, c.ase].filter(Boolean).join(' · ') }))); }),
      el('h3', { text: 'Propiedades nuevas aprobadas' }),
      L.length ? L.map(function (c) { return el('button', { type: 'button', class: 'c', onclick: function () { detalle(c); } }, c.th ? el('img', { src: c.th, alt: '' }) : el('i'), el('span', {}, el('b', { text: c.dir || 'Sin dirección' }), el('span', { class: 'sm', text: [c.op, c.tipo, c.zona, c.ase].filter(Boolean).join(' · ') }))); }) : el('p', { class: 'sm', text: 'No hay ninguna aprobada.' + (EST.rev ? ' Hay ' + EST.rev + ' para revisar en la plataforma.' : ' Se cargan en Juntos Gestión → Captaciones → Cargar y cambiar.') }),
      EST.leads ? [el('h3', { text: 'Estado de las consultas' }), el('p', { class: 'sm', text: EST.leads + (EST.leads === 1 ? ' consulta que marcaron' : ' consultas que marcaron') + ' en la plataforma todavía figura distinta en Tokko.' }), el('div', { class: 'fl' }, el('button', { type: 'button', class: 'btn', text: 'Pasar a Tokko', onclick: verLeads }))] : null,
      el('h3', { text: 'Estadísticas y consultas' }), el('p', { class: 'sm', text: 'Visualizaciones de Zonaprop y Mercado Libre, consejos de Zonaprop y el mensaje de cada consulta: ' + hace(EST.stT) + '.' }),
      el('div', { class: 'fl' }, el('button', { type: 'button', class: 'btn' + (L.length ? '' : ' pr'), text: 'Traer a la plataforma', onclick: traer })));
  }
  function fila(a, b) { return b ? [el('span', { text: a }), el('span', { text: b })] : null; }
  async function detalle(c) {
    pinta(el('p', { text: 'Preparando los datos…' })); var M, D = null;
    try { M = (await pide('carga', { id: c.id })).m; } catch (e) { pinta(el('p', { class: 'er', text: e.message }), volver()); return; }
    try { D = await repetida(M); } catch (e) {}
    var dup = (D || []).filter(function (x) { return x.igual; }), otras = (D || []).filter(function (x) { return !x.igual; }), ck = el('input', { type: 'checkbox' }), go = el('button', { type: 'button', class: 'btn pr', text: 'Crear en Tokko', disabled: dup.length ? true : null, onclick: function () { pasar(c, M); } });
    ck.addEventListener('change', function () { go.disabled = !ck.checked; });
    pinta(el('b', { text: c.dir }), el('div', { class: 'f' }, fila('Tipo', c.tipo), fila('Operación', c.op), fila('Zona', M.zona.n), fila('Se publica como', M.pub), fila('Asesor', c.ase), fila('Propietario', M.prop.n), fila('Fotos', String(M.fotos.length)), fila('Documentos', String(M.docs.length))),
      c.falta && c.falta.length ? el('p', { class: 'av', text: 'Se aprobó con datos pendientes: ' + c.falta.join('; ') + '.' }) : null,
      dup.length ? el('div', { class: 'av' }, el('p', { text: 'En Tokko ya hay ' + (dup.length === 1 ? 'una propiedad' : dup.length + ' propiedades') + ' en esa dirección. Fijate si no es la misma antes de seguir.' }), yaEsta(dup), el('label', { class: 'ck' }, ck, el('span', { text: 'Es otra propiedad: crear igual' }))) : null,
      otras.length ? el('div', { class: 'sm' }, el('p', { text: 'En esa dirección hay ' + (otras.length === 1 ? 'otra unidad:' : 'otras unidades:') }), yaEsta(otras)) : null,
      !D ? el('p', { class: 'sm', text: 'No se pudo revisar si la dirección ya está en Tokko. Buscala antes de crearla.' }) : null,
      el('p', { class: 'sm', text: 'Se crea una ficha nueva' + (M.publica ? ' y queda disponible' : ', en tasación') + '. Las que ya están en Tokko no se tocan.' }), el('div', { class: 'fl' }, go, volver()));
  }
  function yaEsta(L) { return el('ul', {}, L.slice(0, 6).map(function (x) { return el('li', { style: 'display:list-item' }, el('a', { href: '/property/' + x.id + '/', target: '_blank', rel: 'noopener', text: x.nom }), x.est ? ' · ' + x.est : ''); })); }
  function volver(t) { return el('button', { type: 'button', class: 'btn', text: t || 'Volver', onclick: function () { saluda(8000).then(function (x) { if (x !== true) inicio(); }); } }); }
  function pasos(L) {
    var N = {}, ol = el('ol', {}, L.map(function (x) { var i = el('i'), s = el('span', { class: 'sm' }), li = el('li', {}, i, el('span', { text: x[1] }), s); N[x[0]] = { li: li, i: i, s: s }; return li; }));
    return { n: ol, on: function (k, t) { N[k].li.className = 'on'; N[k].i.textContent = ''; N[k].s.textContent = t || ''; }, fin: function (k, mal, t) { N[k].li.className = mal ? 'mal' : 'li'; N[k].i.textContent = mal ? '!' : '✓'; N[k].s.textContent = t || ''; } };
  }
  async function pasar(c, M) {
    if (ocupado) return; ocupado = true; NUEVA = 0;
    var mal = [], sinSubir = [], DAT = {}, P = pasos([['pre', 'Fotos y documentos preparados'], ['prop', 'Propietario'], ['crea', 'Ficha nueva'], ['dat', 'Datos y precio'], ['tag', 'Características'], ['txt', 'Descripción'], M.fotos.length ? ['fot', 'Fotos'] : null, M.docs.length ? ['doc', 'Documentos'] : null, M.agente ? ['ase', 'Asesor'] : null, ['ver', 'Control'], M.publica ? ['pub', 'Publicar'] : null].filter(Boolean));
    pinta(el('b', { text: c.dir }), P.n, el('p', { class: 'sm', text: 'Dejá abiertas las dos pestañas, esta y la de Juntos Gestión, hasta que termine.' }));
    async function cada(k, L, fn) { var m0 = mal.length; for (var i = 0; i < L.length; i++) { P.on(k, (i + 1) + ' de ' + L.length); for (var n = 0; ; n++) { try { await fn(L[i], i); break; } catch (e) { if (/Candado|sesión/.test(e.message)) throw e; if (n >= 1) { mal.push(L[i].nom || L[i][2] || L[i][1] || String(L[i])); break; } await espera(1200); } } } P.fin(k, mal.length > m0, mal.length > m0 ? (mal.length - m0) + ' sin cargar' : ''); }
    try {
      await pide('empieza', { id: c.id });
      M.fotos.forEach(function (f, i) { f.nom = 'Foto ' + (i + 1); });   /* todo a memoria antes de crear nada: así, si se corta la plataforma, la ficha igual se completa */
      var AR = M.fotos.concat(M.docs); if (AR.length) for (var z = 0; z < AR.length; z++) { P.on('pre', (z + 1) + ' de ' + AR.length); try { DAT[AR[z].id] = (await pide('arch', { id: c.id, a: AR[z].id }, 60000)).d; } catch (e) { if (plat.closed) throw e; } } P.fin('pre', AR.some(function (x) { return !DAT[x.id]; }), '');
      P.on('prop'); var ct = await contacto(M.prop); P.fin('prop', false, ct.ya ? 'ya estaba' : '');
      P.on('crea'); await crear(M, ct.id); var avisada = false; try { await pide('creada', { id: c.id, tid: NUEVA }, 15000); avisada = true; } catch (e) {} P.fin('crea', false, 'N.º ' + NUEVA);
      await cada('dat', M.campos.concat(M.precios.map(function (p) { p.nom2 = p.nom; p.nom = 'Precio de ' + p.nom.toLowerCase(); return p; })), async function (x) {
        if (Array.isArray(x)) return campo(x[0], x[0] === 'internal_comments' ? x[1] : x[1]);
        await escribir('/property/' + NUEVA + '/?OP-' + (+x.op) + '-' + (x.cual === 'secondary' ? 'secondary' : 'primary') + '=' + (+x.p)); await escribir('/property/' + NUEVA + '/?OP-' + (+x.op) + '-ENA=true');
      });
      if (M.tags.length) await cada('tag', M.tags, function (t) { return escribir('/property/' + NUEVA + '/add_remove_tag?tag=' + (+t[0]) + '&action=add'); }); else P.fin('tag', false, 'sin cargar');
      var TX = [{ nom: 'Descripción', f: function () { var fd = new FormData(); fd.append('value', html(M.desc)); return escribir('/property/' + NUEVA + '/?description=:)', { method: 'POST', body: fd }); } }, { nom: 'Título', f: function () { return escribir(tituloU(NUEVA, M.titulo)); } }];
      M.videos.forEach(function (v) { TX.push({ nom: v.nom, f: async function () { if (!v.prov) throw new Error('a mano'); candado('/property/' + NUEVA + '/?'); await manda('/property/add_property_video', { method: 'POST', body: forma({ property_id: NUEVA, title: M.titulo || v.nom, video_id: v.vid, provider: v.prov, description: '' }) }); } }); });
      await cada('txt', TX.filter(function (x) { return x.nom !== 'Descripción' || M.desc; }), function (x) { return x.f(); });
      if (M.fotos.length) {
        var ids = [];
        await cada('fot', M.fotos, async function (f, i) { if (!DAT[f.id]) throw new Error('sin foto'); ids.push([await foto(f, i, DAT[f.id]), f.pl]); });
        var por = ids.filter(function (x) { return !x[1]; })[0]; if (por) { try { await escribir('/property/' + NUEVA + '/set_cover?picture_id=' + (+por[0])); } catch (e) { mal.push('Foto de portada'); } }
        for (var i = 0; i < ids.length; i++) if (ids[i][1]) { try { await escribir('/property/' + NUEVA + '/set_is_blueprint?is_blueprint=true&picture_id=' + (+ids[i][0])); } catch (e) { mal.push('Marcar el plano'); } }
      }
      if (M.docs.length) await cada('doc', M.docs, async function (d) { if (!DAT[d.id]) throw new Error('sin archivo'); d.d = DAT[d.id]; if (sinSubir.indexOf(d) < 0) sinSubir.push(d); await archivo(d.nom, d.d); sinSubir.splice(sinSubir.indexOf(d), 1); });
      if (M.agente) { P.on('ase'); try { var U = busca(await listaTk('user'), M.agente.nombres); if (!U) throw new Error('sin'); await campo('lead_receiver_user_same_producer', U.id); if (CNUEVO && ct.id === CNUEVO) { try { await manda('/contact/' + CNUEVO + '/?agent=' + (+U.id)); } catch (e) { mal.push('Asesor del propietario'); } } try { var B = busca(await listaTk('branch'), [M.agente.suc, U.n]); if (B) await campo('branch', B.id); } catch (e) { mal.push('Sucursal'); } P.fin('ase', false, U.n); } catch (e) { if (/Candado/.test(e.message)) throw e; mal.push('Asesor (' + M.agente.nombres[0] + ')'); P.fin('ase', true, 'elegilo en Tokko'); } }
      P.on('ver'); await espera(1500); var v = null; try { v = (await pide('verifica', { id: c.id, tid: NUEVA }, 25000)).v; } catch (e) {}
      if (v) v.mal.forEach(function (x) { if (mal.indexOf(x) < 0 && !(/^Fotos \(/.test(x) && mal.some(function (y) { return /^Foto \d/.test(y); }))) mal.push(x); });
      P.fin('ver', !v || v.mal.length, v ? v.ok + ' datos bien' : 'miralo en Tokko');
      var est = 1; if (M.publica) { if (mal.length || !v) P.fin('pub', true, 'quedó en tasación'); else { P.on('pub'); try { await aDisponible(); est = 2; P.fin('pub', false, ''); } catch (e) { if (/Candado/.test(e.message)) throw e; P.fin('pub', true, e.message); } } }
      try { if (!avisada) { await pide('creada', { id: c.id, tid: NUEVA }, 15000); avisada = true; } await pide('lista', { id: c.id, mal: mal, est: est }, 15000); } catch (e) {} ocupado = false; final(c, mal, sinSubir, est === 2);
      if (!avisada) cuerpo.append(el('p', { class: 'av', text: 'Juntos Gestión estaba cerrada y no se enteró. Abrila y en esta propiedad tocá «La cargué a mano» con el N.º ' + NUEVA + '.' }));
      return est;
    } catch (e) {
      ocupado = false; var t = NUEVA ? 'Se cortó a la mitad: ' + e.message + ' La ficha N.º ' + NUEVA + ' quedó creada en Tokko, sin publicar. Completala ahí, o borrala en Tokko y volvé a pasarla desde la plataforma.' : 'No se creó nada en Tokko: ' + e.message;
      if (NUEVA) { try { await pide('lista', { id: c.id, mal: ['Se cortó a la mitad: revisá todo'].concat(mal), est: 1 }, 5000); } catch (x) {} }
      cuerpo.append(el('p', { class: 'er', text: t }), el('div', { class: 'fl' }, NUEVA ? el('a', { class: 'btn pr', href: '/property/' + NUEVA + '/', target: '_blank', rel: 'noopener', text: 'Abrir la ficha' }) : null, volver())); cuerpo.scrollTop = 1e6;
    }
  }
  function bajar(L) { return el('button', { type: 'button', class: 'btn', text: 'Bajar los documentos que faltan', onclick: async function (ev) { var b = ev.currentTarget; b.disabled = true; for (var i = 0; i < L.length; i++) { var k = el('a', { href: L[i].d, download: L[i].nom }); raiz.append(k); k.click(); k.remove(); await espera(400); } b.disabled = false; } }); }
  async function aDisponible() {
    var RS = '/properties/reservation/', Q = '?property_id=' + NUEVA + '&value=2', L = ['verify_change', 'save_change'];
    for (var i = 0; i < 2; i++) { var t = await (await escribir(RS + L[i] + Q)).text(); if (/option['"]?\s*:\s*['"]error/.test(t)) throw new Error(dicho(t) || 'Tokko no dejó publicarla'); }
  }
  function final(c, mal, sinSubir, disp) {
    var id = NUEVA, st = el('div', {}), dis = disp ? null : el('button', { type: 'button', class: 'btn pr', text: 'Pasar a Disponible', onclick: async function () {
      dis.disabled = true; dis.textContent = 'Guardando…';
      try {
        await aDisponible();
        try { await pide('lista', { id: c.id, mal: mal, est: 2 }); } catch (e) {}
        final(c, mal, sinSubir, true);
      } catch (e) { dis.disabled = false; dis.textContent = 'Pasar a Disponible'; st.replaceChildren(el('p', { class: 'er', text: e.message })); }
    } });
    pinta(el('p', { class: 'ok' }, el('b', { text: 'Lista. ' }), c.dir + ' ya está en Tokko, N.º ' + id + ', ' + (disp ? 'en Disponible. Los portales se eligen en la ficha.' : 'en Tasación (todavía no se publica).')),
      mal.length ? el('div', { class: 'av' }, el('p', { text: 'Para completar a mano en Tokko:' }), el('ul', {}, mal.map(function (x) { return el('li', { style: 'display:list-item', text: x }); })), sinSubir && sinSubir.length ? el('p', { class: 'sm', text: 'Los documentos se arrastran a la pestaña «Archivos» de la ficha.' }) : null) : null,
      el('div', { class: 'fl' }, dis, el('a', { class: 'btn' + (disp ? ' pr' : ''), href: '/property/' + id + '/', target: '_blank', rel: 'noopener', text: 'Abrir la ficha' }), sinSubir && sinSubir.length ? bajar(sinSubir) : null, volver('Seguir')), st);
  }

  /* ---------- estadísticas y consultas: solo lectura ---------- */
  async function enTandas(L, n, fn) { var i = 0; async function uno() { while (i < L.length) { var k = i++; await fn(L[k], k); } } var T = []; for (var j = 0; j < n; j++) T.push(uno()); await Promise.all(T); }
  function n0(v) { v = parseFloat(v); return isFinite(v) ? Math.round(v * 10) / 10 : 0; }
  function consejos(q) {
    var S = {}; ((q && q.validations) || []).forEach(function (v) {
      if (/^(ok|complete|success)/i.test(v.status || '')) return; var t = String(v.suggestion || v.message || ''), m;
      if ((m = /m[ií]nimo (\d+) fotos/i.exec(t))) S['Sumar fotos (pide ' + m[1] + ' o más)'] = 1; else if ((m = /m[ií]nimo (\d+) caracter/i.exec(t))) S['Sumar características (pide ' + m[1] + ' o más)'] = 1;
      else if (/fuera del promedio/i.test(t)) S['El precio está fuera del promedio de la zona'] = 1; else if (/por debajo del de avisos/i.test(t)) S['El precio está por debajo de avisos parecidos'] = 1; else if (/por (encima|arriba) del/i.test(t)) S['El precio está por encima de avisos parecidos'] = 1;
      else if (/altura de la direcci/i.test(t)) S['Completar la altura'] = 1; else if (/ubicaci[oó]n \(a nivel barrio\)/i.test(t)) S['Completar el barrio'] = 1; else if (t) S[t.slice(0, 90)] = 1;
    }); return Object.keys(S).slice(0, 4);
  }
  async function traer() {
    if (ocupado) return; ocupado = true; var bar = el('i'), tx = el('p', { text: 'Leyendo las publicaciones…' });
    pinta(tx, el('div', { class: 'ba' }, bar), el('p', { class: 'sm', text: (+EST.exN ? 'Tarda un par de minutos.' : 'La primera vez tarda unos cinco minutos; después, un par.') + ' Podés seguir en otra pestaña. Solo lee: en Tokko no cambia nada.' }));
    function av(p, t) { bar.style.width = Math.round(p * 100) + '%'; if (t) tx.textContent = t; }
    try {
      var R = {}, PUB = [], fallo = 0, PT = [[4, 'z'], [1, 'm']];
      await Promise.all(PT.map(async function (pt) {
        for (var off = 0; off < 2000; off += 100) {
          var j = await leer('/portals/api/v1/publication/?portal_id=' + pt[0] + '&limit=100&offset=' + off, 'json'), O = j.objects || [];
          O.forEach(function (o) { if (o.property_id && o.has_stats) PUB.push({ k: pt[1], por: pt[0], id: o.id, tid: o.property_id, o: o }); }); if (O.length < 100) break;
        }
      }));
      var hechas = 0;
      await enTandas(PUB, 5, async function (p) {
        try {
          var s = (await leer('/portals/' + p.por + '/publication/' + p.id + '/stats_detail/', 'json')).stats || {}, v = s.views || {}, i = s.interested || {}, e = s.exposure || {}, x = { v: n0(v.total), i: n0(i.total), w: n0(i.whatsapp_contacts) }, u = [].concat(p.o.url || [])[0];
          if (p.k === 'z') { x.e = n0(e.total); x.f = n0(i.form_contacts); x.s = n0(i.seen_phone_contacts); x.pf = String(s.performance || ''); x.sv = n0(v.segment); x.si = n0(i.segment); var c = consejos(p.o.quality); if (c.length) x.c = c; if (p.o.quality && p.o.quality.quality_percentage != null) x.q = Math.round(p.o.quality.quality_percentage); }
          if (p.o.starred && !/^simple$/i.test(p.o.starred)) x.n = String(p.o.starred).slice(0, 20); if (u && /^https?:\/\//.test(u)) x.u = u;
          var r = R[p.tid] = R[p.tid] || {}; if (!r[p.k] || r[p.k].v < x.v) r[p.k] = x;
        } catch (e2) { if (/sesión/.test(e2.message)) throw e2; fallo++; if (fallo > PUB.length * 0.3 + 5) throw new Error('Tokko no está entregando las estadísticas. Probá más tarde.'); }
        hechas++; av(0.65 * hechas / PUB.length, 'Visualizaciones: ' + hechas + ' de ' + PUB.length);
      });
      if (PUB.length) { var g = await pide('stats', { j: R }, 60000); EST.stT = g.stT; }
      av(0.66, 'Consultas: mensaje y propiedad de cada una…');
      var X = await consultas(function (n, d) { av(0.66 + 0.3 * Math.min(1, n / 130), 'Consultas: ' + d); });
      for (var b = 0; b < X.length; b += 300) await pide('exactas', { L: X.slice(b, b + 300) }, 60000);
      av(1); ocupado = false;
      pinta(el('p', { class: 'ok' }, el('b', { text: 'Listo. ' }), Object.keys(R).length + ' propiedades con estadísticas' + (X.length ? ' y ' + X.length + (X.length === 1 ? ' consulta nueva' : ' consultas nuevas') : '') + '. Ya se ven en la plataforma.'), fallo ? el('p', { class: 'sm', text: fallo + ' publicaciones no devolvieron datos. Se completan la próxima vez.' }) : null, el('div', { class: 'fl' }, volver('Seguir')));
    } catch (e) { ocupado = false; pinta(el('p', { class: 'er', text: e.message || 'No se pudo.' }), el('div', { class: 'fl' }, el('button', { type: 'button', class: 'btn pr', text: 'Probar de nuevo', onclick: traer }), volver())); }
  }
  var PORT = { zonaprop: 1, argenprop: 1, mercadolibre: 1, 'mercado libre': 1, proppit: 1, 'red tokko broker': 1 };
  function leeConsulta(n) {
    var w = (/(\d+)$/.exec(n.id) || [])[1], nm = n.querySelector('.webcontact_name'), f = null, tid = 0, tg = [], o = { w: w };
    n.querySelectorAll('li[title]').forEach(function (l) { var m = /^(\d\d)\/(\d\d)\/(\d{4}) (\d\d:\d\d)/.exec(l.getAttribute('title')); if (m && !f) f = m[3] + '-' + m[2] + '-' + m[1] + 'T' + m[4]; });
    if (!w || !f) return null; o.f = f; if (nm) { o.c = (/^\d+$/.exec(nm.getAttribute('title') || '') || [''])[0]; o.n = nm.textContent.trim(); }
    var im = /open_property_display\((\d+)\)/.exec(n.innerHTML); if (im) o.p = +im[1]; var ad = n.querySelector('.web_contact_lead_address'); if (ad) o.d = ad.textContent.trim();
    n.querySelectorAll('.webcontact_tag_list div').forEach(function (d) { tg.push(d.textContent.trim()); }); tg.forEach(function (t) { if (!o.o && PORT[t.toLowerCase()]) o.o = t; if (/whatsapp/i.test(t)) o.wa = 1; if (/tel[eé]fono/i.test(t)) o.v = 1; });
    var ms = n.querySelector('.webcontact_msg'); if (ms) { ms = ms.cloneNode(true); ms.querySelectorAll('a').forEach(function (x) { x.remove(); }); ms.querySelectorAll('br').forEach(function (x) { x.replaceWith(' '); }); var t = ms.textContent.replace(/\s+/g, ' ').replace(/^\s*\[[^\]]*\]\s*/, '').replace(/El interesado no dej[oó] un mensaje/i, '').trim(); if (t.length > 2) o.m = t.slice(0, 400); }
    var ag = n.querySelector('.li_agent_webcontact .class_user_tooltip'); if (ag) o.ag = ag.textContent.trim(); return o;
  }
  /* de la más nueva a la más vieja, hasta la última que ya estaba en la plataforma */
  async function consultas(av) {
    var out = {}, tope = +EST.exMax || 0, pag = 0, D = new DOMParser();
    for (var q = 0; q < 2; q++) {
      var cola = q ? 'new' : 'assigned', last = 0;
      for (var k = 0; k < 200; k++) {
        var t = await leer(k ? '/marketing/more_webcontact_' + cola + '/?last_id=' + last : '/marketing/webcontact/' + cola + '/?', 'text'), N = D.parseFromString(t, 'text/html').querySelectorAll('[id^=webcontact_container_]'), min = 0, nuevas = 0;
        N.forEach(function (n) { var o = leeConsulta(n), w = +((/(\d+)$/.exec(n.id) || [])[1] || 0); if (w && (!min || w < min)) min = w; if (o && +o.w > tope) { if (!out[o.w]) nuevas++; out[o.w] = o; } });
        pag++; var c = Object.keys(out).length; av(pag, c + (c === 1 ? ' nueva' : ' nuevas'));
        if (N.length < 20 || !min || (last && min >= last) || (tope && !nuevas)) break; last = min; await espera(150);
      }
    }
    return Object.keys(out).map(function (w) { return out[w]; });
  }

  conectar();
})();
