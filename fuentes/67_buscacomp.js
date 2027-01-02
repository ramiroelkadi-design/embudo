
  /* ===================== Comparables del buscador: Red Tokko, Red Coldwell y Zonaprop, adentro de la tasación =====================
     Con lo que ya se cargó del inmueble (tipo, ambientes, superficie y zona) se arma la búsqueda, y lo encontrado se ordena por parecido: distancia, metros y ambientes.
     Cada uno se suma con un toque, ya con precio, metros y foto. Usa el mismo pedido que «Buscar propiedades» (65_buscador.js): no cambia nada en Tokko.
     Los márgenes (radio o zona dibujada, superficie y ambientes) son los de la tasación, los mismos de «Sugeridos de nuestra base».
     Al sumar una que está en Tokko, de su ficha se traen las demás fotos, los años, el estado y desde cuándo está cargada.
     Lo usa también «Con quién compite», del informe al propietario (68_infcompe.js). Ahí «t» no es una tasación guardada: trae __h, que dice cómo dibujar, sumar y sacar:
       { viva(), pinta(), suma(c, fila), saca(c, fila) } */
  var TBU = { id: '', est: '', mal: '', q: null, k: '', L: [], r: {}, red: '', ord: '', ver: 10, fue: false, cf: false, fold: false, n: 0 }, TBU_R = { cb: 'Red Coldwell', red: 'Red Tokko', zp: 'Zonaprop' };
  var TBU_T = { departamento: '2', monoambiente: '2', loft: '2', casa: '3', ph: '13', terreno: '1', lote: '1', local: '7', 'local comercial': '7', oficina: '5', cochera: '10', galpon: '24', deposito: '14', quinta: '4' };
  SRC_LBL.red = 'Buscador';
  
  /* ----- ubicar direcciones de a muchas, en un solo pedido: el servicio de direcciones del Estado (georef). Zonaprop no trae el punto en el mapa ----- */
  /* un barrio o una localidad, como lo escriba cada uno → la zona de Tokko. «Boulogne» es Boulogne Sur Mer */
  function tbuZona(L, n) { var k = norm(n).replace(/^(partido|barrio|localidad) de /, ''), Z = k ? busZona(L, k) : []; return Z.length || k.length < 5 ? Z : zonaBuscar(L, k).filter(function (z) { return z.k.indexOf(k + ' ') === 0; }).slice(0, 1); }
  function tbuAncha(z) { return z.id === 51400 || /^Todo el partido/.test(z.sub); }
  var GEO_PA = { 'jose clemente paz': 'José C. Paz' };
  function geoDonde(L, loc) {
    var z = tbuZona(L, String(loc || '').split(',')[0].trim())[0], s, p; if (!z) return null; if (z.reg === 'CABA') return { provincia: 'Ciudad Autónoma de Buenos Aires' };
    s = z.sub.split(', '); p = /^Todo el partido/.test(z.sub) ? z.n : (s.length > 2 ? s[s.length - 2] : s[0]).replace(/^Partido de /, ''); return { provincia: 'Buenos Aires', departamento: GEO_PA[norm(p)] || p };
  }
  function geoCorta(d) { var q = domConsulta(d || ''), m = /^(.{3,}?\s\d{2,5})(?!\d)(?!\s+(?:de\b|\d))/i.exec(q); return m ? m[1] : /\sy\s/.test(q) && !/\d{3}/.test(q) ? q : ''; }
  async function geoMuchas(D) {
    var R = D.map(function () { return null; }), P = [], I = [], L = await zonasTk(), c = new AbortController(), t, j;
    D.forEach(function (x, i) { var q = geoCorta(x.d), w = q && geoDonde(L, x.z); if (w) { I.push(i); P.push(Object.assign({ direccion: q, max: 1, aplanar: true }, w)); } }); if (!P.length) return R;
    t = setTimeout(function () { c.abort(); }, 6000); try { j = await (await fetch('https://apis.datos.gob.ar/georef/api/direcciones', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ direcciones: P }), signal: c.signal })).json(); } finally { clearTimeout(t); }
    ((j && j.resultados) || []).forEach(function (y, k) { var d = (y.direcciones || [])[0] || {}, la = +d.ubicacion_lat, lo = +d.ubicacion_lon; if (la < -30 && la > -40 && lo < -55 && lo > -65) R[I[k]] = { lat: Math.round(la * 1e6) / 1e6, lng: Math.round(lo * 1e6) / 1e6 }; }); return R;
  }
  /* y de a una: si no la encuentra, como antes */
  geocode = (function (o) { return function (dir, loc) { if (window.PRUEBA) return o(dir, loc); return geoMuchas([{ d: dir, z: loc }]).then(function (R) { return R[0] || o(dir, loc); }, function () { return o(dir, loc); }); }; })(geocode);
  async function tbuUbica(s) {
    var F = TBU.L.filter(function (c) { return c.lat == null && !c.sinU && compDir(c); }), R; if (!F.length || window.PRUEBA) return; try { R = await geoMuchas(F.map(function (c) { return { d: compDir(c), z: c.loc }; })); } catch (e) { console.warn('Ubicar los comparables', e); return; }
    F.forEach(function (c, i) { var g = R[i]; if (g && !(s.lat != null && km(s, g) > 40)) { c.lat = g.lat; c.lng = g.lng; } else c.sinU = 1; });
  }

  function tbuVer(t) { return t.__h ? 6 : 10; }   /* cuántas se ven de entrada */
  function tbuCual(t) { return t.__h ? t : gGet('tasaciones', t.id) || t; }
  function tbuTras(t) { if (t.__h) t.__h.pinta(); else gFill(); }
  function tbuViva(t) { return t.__h ? t.__h.viva() : !!(tbuCaja() && gOpen && gOpen.id === t.id); }
  function tbuDe(t) { if (TBU.id !== t.id) TBU = { id: t.id, est: '', mal: '', q: null, k: '', L: [], r: {}, red: '', ord: '', ver: tbuVer(t), fue: false, cf: false, fold: TBU.fold, n: TBU.n + 1 }; return TBU; }
  /* los barrios que toca el radio o la zona dibujada, según el mapa. El primero es el del inmueble */
  function tbuBar(t) { var c = t.cfg || {}, k = zonaPts(t).map(function (p) { return p[0].toFixed(3) + ',' + p[1].toFixed(3); }).join(';'); return k && c.barriosKey === k && (c.barrios || []).length ? c.barrios.slice() : TBU.id === t.id && TBU.bar ? [TBU.bar] : []; }
  function tbuNom(t) { var s = t.s || {}, B = tbuBar(t); if (s.loc && !B.some(function (b) { return norm(b) === norm(s.loc); })) B.unshift(s.loc); return B.slice(0, 8); }
  function tbuBarrio(s) { return Promise.race([revGeo([s.lat, s.lng]).then(function (g) { return (g && (g.barrio || g.loc)) || ''; }, function () { return ''; }), new Promise(function (r) { setTimeout(r, 8000, ''); })]); }
  /* dónde: las zonas que alguien puso a mano o, si no, la localidad del inmueble y esos barrios. Si dice «CABA» o un partido entero y el mapa sabe el barrio, vale el barrio */
  function tbuZonas(t, L) {
    var q = { z: [], zn: [] }, M = (t.cfg || {}).busz; if (M && M.length) { q.zn = M.slice(); q.z = M.map(function (z) { return z.id; }); return q; }
    var A = [], B = tbuBar(t), C = B.length ? tbuZona(L, B[0]) : []; tbuNom(t).forEach(function (n) { String(n).split(/,|\//).forEach(function (x) { A = A.concat(tbuZona(L, x.trim())); }); });
    if (C.length && !C.some(tbuAncha)) A = A.filter(function (z) { return !tbuAncha(z); }); A.forEach(function (z) { busSuma(q, z); }); return q;
  }
  function tbuQ(t, L) {
    var s = t.s || {}, cf = tasConf(t), Z = tbuZonas(t, L), q = { op: tasAlq(t) ? 'a' : 'v', tp: [], z: Z.z, zn: Z.zn }, T = TBU_T[norm(s.tipo || '')], m = +s.m2c || 0, mt = +s.m2t || 0, a = Math.round(+s.amb || 0), p = cf.m2p > 0 ? cf.m2p : 0.35;
    function ran(v) { return [Math.max(1, Math.floor(v * (1 - p))), Math.ceil(v * (1 + p))]; } if (T) q.tp.push(T);
    if (T === '1') { if (mt || m) q.tr = ran(mt || m); } else { if (a) q.am = [Math.max(1, a - Math.round(cf.amb || 0)), a + Math.round(cf.amb || 0)]; if (m) q.sc = ran(m); else if (mt) q.st = ran(mt); } if (q.op === 'a') q.m = 'ARS'; return q;
  }
  /* los portales escriben los tipos a su manera */
  function tbuTipo(t) { t = norm(t); return /terren|lote/.test(t) ? 'Terreno' : /^ph\b|horizontal/.test(t) ? 'PH' : /casa|chalet|quinta/.test(t) ? 'Casa' : /local/.test(t) ? 'Local' : /oficina|consultorio/.test(t) ? 'Oficina' : /cochera|garage/.test(t) ? 'Cochera' : /depart|apart|monoamb|loft|duplex|triplex|piso|penthouse/.test(t) ? 'Departamento' : 'Otro'; }
  /* de lo que contesta el buscador a un comparable de la tasación */
  function tbuComp(x, red, op) {
    var p = (x.P || []).filter(function (y) { return y[0] === op; })[0], ti = tbuTipo(x.t), te = ti === 'Terreno'; if (!p || !(x.sc || x.st || x.tr) || x.mia || x.i && capPorTid(x.i) || /coldwell.*juntos/i.test(x.em || '')) return null;
    return { key: busK(x), src: 'red', portal: TBU_R[red], url: x.u || busLink(x) || '', titulo: '', dir: x.d || '', loc: x.z || '', tipo: ti, amb: x.a || null, dorm: x.dr || null, banos: x.b || null, m2c: te ? null : x.sc || null, m2t: te ? x.tr || x.st || null : x.st || null, precio: p[2], mon: p[1], estado: 'publicada', antig: x.an != null ? x.an : null, exp: x.e || null, coch: x.c || null, publica: x.em || '', fecha: x.fe || '', lat: x.g ? x.g[0] : null, lng: x.g ? x.g[1] : null, fotos: x.f ? [x.f] : [], nota: '' };
  }
  /* la misma propiedad suele estar en dos redes, o en dos inmobiliarias: queda una */
  function tbuSuma(r, op) {
    var V = {}, D = {}; TBU.L.forEach(function (c) { V[c.key] = 1; D[tbuHuella(c)] = 1; });
    ['cb', 'red', 'zp'].forEach(function (k) { ((r[k] || {}).L || []).forEach(function (x) { var c = tbuComp(x, k, op), h; if (!c || V[c.key]) return; h = tbuHuella(c); if (D[h]) return; V[c.key] = D[h] = 1; TBU.L.push(c); }); });
  }
  function tbuHuella(c) { return norm(String(c.dir).replace(/\b(al|av\.?|avda\.?|avenida|calle|piso.*|departamento.*)\b/gi, '')).replace(/[^a-z0-9]/g, '') + '|' + c.precio + '|' + Math.round(c.m2t || c.m2c || 0); }
  /* la misma cuadra y los mismos metros: puede ser el inmueble que se está tasando, publicado por otra inmobiliaria */
  function tbuCalle(d) { var m = /^(.*?)\s(\d{2,5})$/.exec(norm(geoCorta(d))); return m ? [m[1].replace(/^(av|avda|avenida|calle|gral|general|dr|doctor|gdor|gobernador|cnel|coronel|int|intendente|pte|presidente)\.?\s+/, ''), Math.floor(+m[2] / 100)] : null; }
  function tbuMisma(s, c, a) { var b = a && tbuCalle(c.dir), k = +s.m2c && c.m2c ? 'm2c' : 'm2t'; return !!b && a[0] === b[0] && a[1] === b[1] && +s[k] > 0 && c[k] > 0 && Math.abs(c[k] / s[k] - 1) < 0.07; }
  /* qué tan parecida es, y si está adentro del radio o de la zona dibujada */
  function tbuMide(t) {
    var s = t.s || {}, cf = tasConf(t), Z = zonaOf(t), H = m2Hom(s.m2c, s.m2t, cf.coef), R = cf.radio > 0 ? cf.radio : 1.5, Y = {}, mia = tbuCalle(s.dir); (t.comps || []).forEach(function (c) { if (c.key) Y[c.key] = 1; if (c.url) Y['u' + avisoKey(c.url)] = 1; });
    return TBU.L.concat(tbuVend(t)).map(function (c) {
      var ve = c.estado === 'vendida', h = c.duM ? 0 : m2Hom(c.m2c, c.m2t, cf.coef), u = compUSD(c, cf), d = km(s, c), o = { c: c, km: d, ve: ve, den: ve ? true : Z ? c.lat == null || inPoly(c, Z) : d == null || d <= R, um: u && h ? u / h : null, u: u, ya: !!(Y[c.key] || c.url && Y['u' + avisoKey(c.url)]), mis: tbuMisma(s, c, mia) };
      o.pt = (d == null ? 1.15 : d / R) + (H && h ? Math.abs(h / H - 1) * 3 : 0.5) + (+s.amb && c.amb ? Math.abs(c.amb - s.amb) * 0.35 : 0.2) + (ve ? Math.min(1, haceD(c.fecha) / 700) - 0.5 : c.fotos.length ? 0 : 1) + (!ve && cpVieja({ fe: c.fecha, bj: c.bj }, todayStr(), c.op === 'a' || tasAlq(t)) ? 0.5 : 0) - (o.mis ? 9 : 0) + (c.duda ? 3 : 0); return o;   /* si puede ser la misma, conviene verla antes que nada */
    }).filter(function (o) { return !TBU.red || (TBU.red === 'ven' ? o.ve : !o.ve && o.c.portal === TBU_R[TBU.red]); }).sort(function (a, b) { var k = TBU.ord; return k === 'km' ? (a.km == null ? 99 : a.km) - (b.km == null ? 99 : b.km) : k === 'um' ? (a.um || 9e9) - (b.um || 9e9) : k === 'p' ? (a.u || 9e9) - (b.u || 9e9) : a.pt - b.pt; });
  }
  /* solo: arrancó sin que nadie lo pida (la tasación tiene pocos comparables). Si falla, no se avisa: queda el botón */
  async function tbuCorre(t, mas, solo) {
    t = tbuCual(t); tbuDe(t); var n = ++TBU.n, L, q, j, op = tasAlq(t) ? 'a' : 'v', F, pg = 0; function va() { return n === TBU.n && (t.__h ? t.__h.viva() : gOpen && gOpen.t === 'tas' && gOpen.id === t.id && gOpen.tab === 'comp'); }
    if (mas) { F = Object.keys(TBU_R).filter(tbuHay); if (!F.length) return; pg = Math.max.apply(null, F.map(function (k) { return TBU.r[k].p || 0; })) + 1; q = TBU.q; TBU.est = 'mas'; }
    else { TBU.est = 'bus'; tbuPinta(t); try { L = await zonasTk(); } catch (e) { if (n === TBU.n) { TBU.est = solo ? '' : 'mal'; TBU.mal = navigator.onLine === false ? 'off' : 'red'; tbuPinta(t); } return; } if (n !== TBU.n) return; TBU.Z = L; var s = t.s || {}; if (!(t.cfg || {}).busz && s.lat != null && !tbuBar(t).length && tbuZona(L, String(s.loc || '').split(',')[0]).every(tbuAncha)) { TBU.bar = await tbuBarrio(s); if (n !== TBU.n) return; } q = tbuQ(t, L); TBU.q = q; TBU.k = tbuClave(t); if (!q.tp.length || !q.z.length) { TBU.est = solo ? '' : 'falta'; TBU.cf = !solo; tbuPinta(t); return; } F = Object.keys(TBU_R); }
    tbuPinta(t); if (!solo && window.__usoHizo) window.__usoHizo('bco');
    var pv = mas || t.__h ? null : tbuVenZ(t, q); try { j = await busPide(F.join(','), pg, 0, q, 3); if (pv) await pv; } catch (e) { if (n !== TBU.n) return; console.warn('Comparables', e); TBU.est = mas ? 'ok' : solo ? '' : 'mal'; TBU.mal = e.k || 'red'; if (mas) toast('Tokko no contestó. Probá otra vez.', { kind: 'error' }); tbuPinta(t); return; }
    if (n !== TBU.n) return; if (j.u) { BUS.u = j.u; BUS.uo = j.uo; } if (!mas) { TBU.L = []; TBU.r = {}; TBU.ver = tbuVer(t); TBU.fue = false; TBU.red = ''; } Object.keys(j.r || {}).forEach(function (k) { var x = j.r[k]; if (mas && x.e) return; TBU.r[k] = { t: x.t || 0, p: x.p || 0, n: x.n || 0, e: x.e }; }); tbuSuma(j.r || {}, op); await tbuUbica(t.s || {}); if (n !== TBU.n) return; TBU.est = 'ok'; if (va()) { if (t.__h) t.__h.pinta(); else tbuEntra(t); }
  }
  /* lo encontrado entra arriba: lo que alguien está mirando más abajo no se mueve, y si está escribiendo en la tabla, esa parte no se vuelve a dibujar */
  function tbuEntra(t) {
    var b = tbuCaja(), a = document.activeElement, esc = a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && a.closest('#gpBody') && !a.closest('.tbu'), k = '', y = 0, n, s;
    if (b && b.getBoundingClientRect().bottom < 90) ['.tas-mapsec', '.tbu-fo', '.tas-tbl', '.tas-ext', '.tas-cands'].some(function (q) { var e = document.querySelector('#gpBody ' + q), r = e && e.getBoundingClientRect(); if (!r || !r.height || r.bottom < 90) return false; k = q; y = r.top; return true; });
    if (esc) tbuPinta(t); else tasAseRefreshSafe(); n = k && document.querySelector('#gpBody ' + k); if (!n) return;
    for (s = n.parentElement; s && s !== document.body && !(/auto|scroll/.test(getComputedStyle(s).overflowY) && s.scrollHeight > s.clientHeight + 2); s = s.parentElement); if (!s || s === document.body) s = document.scrollingElement; s.scrollTop += n.getBoundingClientRect().top - y;
  }
  function tbuHay(k) { var r = TBU.r[k]; return !!r && !r.e && (r.p || 0) + 1 < (r.n || 0); }
  /* con qué se buscó: si cambia, lo encontrado ya no vale. El radio y la zona dibujada no hacen falta: solo eligen entre lo encontrado */
  function tbuClave(t) { var s = t.s || {}, cf = tasConf(t); return JSON.stringify([t.op || '', s.tipo, s.amb, s.m2c, s.m2t, cf.amb, cf.m2p, (t.cfg || {}).busz ? t.cfg.busz.map(function (z) { return z.id; }) : norm(s.loc)]); }
  /* los barrios que toca el radio o la zona dibujada tardan unos segundos en saberse: si aparece otro, se ofrece sumarlo */
  function tbuFaltan(t) { var c = t.cfg || {}, Y = (TBU.q || {}).z || []; if (!TBU.Z || c.busz || !c.barriosKey) return []; return tbuZonas(t, TBU.Z).zn.filter(function (z) { return Y.indexOf(z.id) < 0; }); }
  function tbuCaja(t) { return document.querySelector('#gpBody .tbu'); }
  function tbuPinta(t) { if (t.__h) { if (TBU.id === t.id && t.__h.viva()) t.__h.pinta(); return; } var b = tbuCaja(), y = gGet('tasaciones', t.id) || t; if (b && gOpen && gOpen.id === t.id) { tbuFoco(); b.replaceWith(tbuCard(y)); } }
  /* si estaba escribiendo una zona cuando llegó el resultado, sigue donde estaba */
  function tbuFoco() { var a = document.activeElement; if (a && a.tagName === 'INPUT' && a.closest('.tbu-z')) TBU.foco = a.value; }
  function tbuCfg(t, f) { if (t.__h) { t.cfg = TBU.cfg = Object.assign({}, t.cfg, f); return; } var cur = gGet('tasaciones', t.id) || t; gUpd('tasaciones', t.id, { cfg: Object.assign({}, cur.cfg || {}, f) }); }
  function tbuDist(k) { return k == null ? '' : k < 0.095 ? 'a menos de 100 m' : k < 1 ? 'a ' + Math.round(k * 10) * 100 + ' m' : 'a ' + String(Math.round(k * 10) / 10).replace('.', ',') + ' km'; }

  /* con qué se busca, en un renglón */
  function tbuDice(t, cf, Z) {
    var s = t.s || {}, T = TBU_T[norm(s.tipo || '')], est = TBU.est, q = TBU.q || {}, D = [], a = Math.round(+s.amb || 0), da = Math.round(cf.amb || 0), m = +s.m2c || +s.m2t || 0, p = cf.m2p > 0 ? cf.m2p : 0.35, zn = est === 'ok' || est === 'mas' ? (q.zn || []).map(busZN) : (t.cfg || {}).busz ? t.cfg.busz.map(busZN) : tbuNom(t);
    if (s.tipo) D.push(s.tipo); if (a && T !== '1') D.push(da ? Math.max(1, a - da) + ' a ' + (a + da) + ' ambientes' : a + (a === 1 ? ' ambiente' : ' ambientes')); if (m) D.push(fmtN(Math.floor(m * (1 - p))) + ' a ' + fmtN(Math.ceil(m * (1 + p))) + ' m²' + (T === '1' ? ' de terreno' : +s.m2c ? ' cubiertos' : '')); if (zn.length) D.push(zn.slice(0, 4).join(', ') + (zn.length > 4 ? ' y ' + (zn.length - 4) + ' más' : '')); D.push(Z ? 'adentro de la zona dibujada' : s.lat != null ? 'hasta ' + String(cf.radio).replace('.', ',') + ' km' : ''); return D.filter(Boolean).join(' · ');
  }
  function tbuMal() { return { cuenta: window.ASE_MODE ? 'La cuenta de Tokko se desconectó. Avisale a la oficina para que la vuelva a conectar.' : 'La cuenta de Tokko se desconectó. Volvé a conectarla en Captaciones → «Cargar y cambiar».', nada: 'El buscador se está activando. Probá de nuevo en unos minutos.', off: 'No hay conexión a internet.' }[TBU.mal] || 'Tokko no contestó. Suele ser un momento: probá de nuevo.'; }
  function tbuSinZona(t) { return (tbuNom(t).length ? 'No encontré «' + tbuNom(t).join(', ') + '» en la lista de zonas de Tokko.' : 'No se pudo saber en qué barrio está.'); }

  /* ----- la tarjeta, arriba de todo en «Comparables» ----- */
  function tbuCard(t) {
    tbuDe(t); var s = t.s || {}, cf = tasConf(t), al = tasAlq(t), Z = zonaOf(t), est = TBU.est, T = TBU_T[norm(s.tipo || '')], falta = !T ? 'el tipo de propiedad' : !s.loc && s.lat == null ? 'la localidad' : !(+s.m2c || +s.m2t) ? 'los metros' : '', vieja = est === 'ok' && TBU.k !== tbuClave(t);
    if (vieja) { est = TBU.est = ''; TBU.L = []; TBU.r = {}; setTimeout(function () { tbuCorre(t); }, 0); }
    var dice = tbuDice(t, cf, Z);
    var bt = el('button', { type: 'button', class: 'btn' + (est === 'ok' || est === 'mas' ? '' : ' primary'), onclick: function () { if (falta) { gOpen.tab = 'inm'; gFill(); toast('Cargá ' + falta + ' del inmueble y volvé a «Comparables».'); return; } tbuCorre(t); } }, est === 'bus' ? el('span', { class: 'spin' }) : icon('search', 17), est === 'bus' ? 'Buscando…' : est === 'ok' || est === 'mas' ? 'Volver a buscar' : 'Buscar comparables'); if (est === 'bus') bt.disabled = true;
    var H = [el('div', { class: 'tbu-h' }, el('span', { class: 'tas-num', 'aria-hidden': 'true' }, icon('search', 14)), el('div', {}, el('h3', { text: al ? 'Buscá lo alquilado y lo publicado en la zona' : 'Buscá lo vendido y lo publicado en la zona' }), el('p', { class: 'sm', text: est === 'ok' || est === 'mas' ? dice : 'Trae ' + (al ? 'lo que se alquiló' : 'lo que se vendió') + (venHay() ? ' en toda la red Coldwell, de BlueSoft,' : ' en la oficina') + ' y lo que hoy se publica en la Red Tokko, la Red Coldwell y Zonaprop. Los sumás con un toque.' }), est === 'ok' || est === 'mas' ? null : el('p', { class: 'sm tbu-d', text: falta ? 'Primero cargá ' + falta + ' en «Inmueble».' : dice })), bt)];
    if (!falta) H.push(tbuAjuste(t, cf, Z, s));
    if (est === 'bus') H.push(el('p', { class: 'sm', role: 'status', text: 'Tarda unos segundos.' }));
    else if (est === 'falta') H.push(el('p', { class: 'sm warn', text: tbuSinZona(t) + ' Elegí la zona arriba y tocá «Buscar comparables».' }));
    else if (est === 'mal') H.push(el('p', { class: 'sm warn', text: tbuMal() + ' Mientras tanto podés traer avisos de los portales, más abajo.' }));
    else if (est === 'ok' || est === 'mas') H = H.concat(tbuLista(t, cf, Z));
    /* de nuestra base se cuentan solo las que sirven para comparar: con precio y metros */
    var B = []; try { B = falta ? [] : tasCands(t).filter(function (c) { return +c.precio && (+c.m2c || +c.m2t) && !(c.estado === 'vendida' && (est === 'ok' || est === 'mas')); }); } catch (e) { console.error(e); } var bv = B.filter(function (c) { return c.estado === 'vendida'; }).length;
    if (B.length) H.push(el('p', { class: 'sm' }, 'En nuestra base hay ' + (B.length === 1 ? 'una parecida' : B.length + ' parecidas') + (bv ? bv === B.length ? ', con el precio ' + (al ? 'del contrato' : 'de cierre') : ', ' + bv + ' con el precio ' + (al ? 'del contrato' : 'de cierre') : '') + '. ', el('button', { type: 'button', class: 'linkbtn', text: B.length === 1 ? 'Verla' : 'Verlas', onclick: function () { tbuIr('.tas-cands'); } })));
    return el('section', { class: 'tas-step tbu' }, H.filter(Boolean));
  }
  /* zonas y márgenes. Cambiarlos vuelve a buscar solo, si ya se había buscado */
  function tbuAjuste(t, cf, Z, s) {
    var d = el('details', { class: 'tbu-aj', open: TBU.cf ? true : null }, el('summary', { text: 'Cambiar la búsqueda' })), caja = el('div', { class: 'tbu-ac' }), zz = { z: [], zn: [] }; d.addEventListener('toggle', function () { TBU.cf = d.open; if (d.open && !caja.childNodes.length) arma(); });
    function num(l, k, sc, min, max) { var i = el('input', { type: 'text', inputmode: 'decimal', value: String(Math.round(cf[k] * sc * 100) / 100).replace('.', ',') }); i.addEventListener('change', function () { var v = numIn(i.value); if (v == null || v < min || v > max) { i.value = String(Math.round(cf[k] * sc * 100) / 100).replace('.', ','); return; } var o = {}; o[k] = v / sc; tbuCfg(t, o); tbuTras(t); }); return fld(l, i); }
    function arma() {
      var zo = el('div', { class: 'field tbu-z' }, el('span', { text: 'Zonas' }), el('p', { class: 'sm', text: 'Cargando…' })); caja.append(zo, num('Ambientes ±', 'amb', 1, 0, 5), num('Superficie ±%', 'm2p', 100, 5, 100)); if (!Z && s.lat != null) caja.append(num('Radio (km)', 'radio', 1, 0.2, 30));
      zonasTk().then(function (L) { var q0 = tbuZonas(t, L); zz.z = q0.z.slice(); zz.zn = q0.zn.slice(); zo.lastChild.replaceWith(busZonas(zz, function () { tbuCfg(t, { busz: zz.zn.length ? zz.zn.map(function (z) { return { id: z.id, n: z.n, sub: z.sub || '', c: z.c || 0 }; }) : null }); if (TBU.est) { clearTimeout(TBU.zt); TBU.zt = setTimeout(function () { if (tbuViva(t)) tbuCorre(t); }, 1100); } })); if (TBU.foco != null) { var fi = caja.querySelector('.tbu-z input'), fv = TBU.foco; TBU.foco = null; if (fi) { fi.value = fv; fi.focus({ preventScroll: true }); if (fv.length > 1) fi.dispatchEvent(new Event('input')); } } }, function () { zo.lastChild.textContent = 'No se pudo cargar la lista de zonas.'; });
      if ((t.cfg || {}).busz) caja.append(el('button', { type: 'button', class: 'linkbtn', text: 'Volver a las zonas del inmueble', onclick: function () { tbuCfg(t, { busz: null }); tbuTras(t); if (TBU.est) tbuCorre(t); } }));
    } if (TBU.cf) arma(); d.append(caja); return d;
  }
  function tbuLista(t, cf, Z) {
    var A = tbuMide(t), D = A.filter(function (o) { return o.den; }), F = A.filter(function (o) { return !o.den; }), V = TBU.fue ? D.concat(F) : D, H = [], N = {}, tot = 0, U = D.map(function (o) { return o.ve ? 0 : o.um; }).filter(Boolean).sort(function (a, b) { return a - b; }), ha = Object.keys(TBU_R).filter(tbuHay), lej = Z ? 'fuera de la zona dibujada' : 'a más de ' + String(cf.radio).replace('.', ',') + ' km', caidas = Object.keys(TBU_R).filter(function (k) { return (TBU.r[k] || {}).e; });
    TBU.L.forEach(function (c) { N[c.portal] = (N[c.portal] || 0) + 1; tot++; }); var vd = tbuVend(t), nv = vd.length; tot += nv;
    var av = caidas.length ? el('p', { class: 'sm warn', text: caidas.map(function (k) { return TBU_R[k]; }).join(' y ') + (caidas.length > 1 ? ' no contestaron' : ' no contestó') + '. Tocá «Volver a buscar» para probar otra vez.' }) : null;
    if (!tot) return [av || el('p', { class: 'hint', text: 'No encontré publicadas parecidas. Ampliá la superficie, los ambientes o las zonas en «Cambiar la búsqueda».' })];
    if (U.length > 5) { var c1 = U[Math.floor((U.length - 1) * 0.25)], c3 = U[Math.ceil((U.length - 1) * 0.75)]; H.push(el('p', { class: 'tbu-re' }, 'La mitad de las ' + U.length + ' parecidas pide entre ', el('b', { text: tasM2(cf, c1) }), ' y ', el('b', { text: tasM2(cf, c3) }), ' el m². Es lo que se pide, no lo que se paga.')); }
    var mj = tbuMejores(t, A); if (mj) H.push(mj);
    var or = el('select', { class: 'btn sm-btn', 'aria-label': 'Ordenar' }, [['', 'Las más parecidas'], ['km', 'Las más cercanas'], ['um', 'Por precio del m²'], ['p', 'Por precio']].map(function (x) { return el('option', { value: x[0], text: x[1] }); })); or.value = TBU.ord; or.addEventListener('change', function () { TBU.ord = or.value; tbuPinta(t); });
    H.push(el('div', { class: 'tbu-to' }, el('div', { class: 'onb-chips', role: 'group', 'aria-label': 'De dónde' }, [['', 'Todas']].concat(nv ? [['ven', cf.alq ? 'Alquiladas' : 'Vendidas']] : []).concat(Object.keys(TBU_R).filter(function (k) { return N[TBU_R[k]]; }).map(function (k) { return [k, TBU_R[k]]; })).map(function (x) { var on = TBU.red === x[0]; return el('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), text: x[1] + ' (' + (x[0] === 'ven' ? nv : x[0] ? N[x[1]] : tot) + ')', onclick: function () { TBU.red = x[0]; TBU.ver = tbuVer(t); tbuPinta(t); } }); })), or));
    if (av) H.push(av);
    /* en «Todas», primero las que ya se vendieron: dicen en cuánto se cerró de verdad. Después, lo que hoy se pide */
    var Du = V.filter(function (o) { return o.c.duda; }), nd = Du.length, S; if (nd) V = V.filter(function (o) { return !o.c.duda; }); if (nd && !TBU.red && !V.some(function (o) { return o.ve; })) V = V.concat(Du.slice(0, 2));   /* las que tienen un dato para confirmar van al final, aparte */
    S = !TBU.red && !TBU.ord ? V.filter(function (o) { return o.ve; }) : []; var hp = S.length && S.length < V.length; if (hp) { V = V.filter(function (o) { return !o.ve; }); H.push(el('h4', { class: 'tbu-gt', text: cf.alq ? 'Se alquilaron cerca' : 'Se vendieron cerca' }), el('div', { class: 'tbu-l' }, S.slice(0, 3).map(function (o) { return tbuFilaV(t, o, cf); }))); if (nv > Math.min(3, S.length)) H.push(el('button', { type: 'button', class: 'btn sm-btn tbu-gb', text: 'Ver las ' + nv + (cf.alq ? ' alquiladas' : ' vendidas') + (nd ? ' (' + nd + ' para confirmar)' : ''), onclick: function () { TBU.red = 'ven'; TBU.ver = Math.max(tbuVer(t), 15); tbuPinta(t); } })); H.push(el('h4', { class: 'tbu-gt', text: 'Hoy publicadas' })); }
    if (TBU.red === 'ven' && venHay()) H.push(el('p', { class: 'sm', text: 'Cierres de la red Coldwell Banker, de BlueSoft, y los de la oficina. ' + venAl() }));
    if (V.length) H.push(el('div', { class: 'tbu-l' }, V.slice(0, TBU.ver).map(function (o) { return o.ve ? tbuFilaV(t, o, cf) : tbuFila(t, o, cf); }))); else H.push(el('p', { class: 'hint', text: F.length ? 'Las que encontré están ' + lej + '.' : 'No hay de esta red.' }));
    if (TBU.red === 'ven' && nd) H.push(el('h4', { class: 'tbu-gt', text: 'Para confirmar antes de usarlas' }), el('p', { class: 'sm', text: 'Algún dato no cierra: cada una dice cuál. Preguntale a quien la ' + (cf.alq ? 'alquiló' : 'vendió') + ' o corregilo al sumarla.' }), el('div', { class: 'tbu-l' }, Du.map(function (o) { return tbuFilaV(t, o, cf); })));
    var P = []; if (V.length > TBU.ver) P.push(el('button', { type: 'button', class: 'btn', text: 'Ver más (quedan ' + (V.length - TBU.ver) + ')', onclick: function () { TBU.ver += 15; tbuPinta(t); } }));
    else if (ha.length) { var qd = ha.reduce(function (x, k) { return x + Math.max(0, TBU.r[k].t - (TBU.r[k].p + 1) * 24); }, 0); P.push(el('button', { type: 'button', class: 'btn', disabled: TBU.est === 'mas', text: TBU.est === 'mas' ? 'Buscando…' : 'Traer más avisos (quedan ' + fmtN(qd) + ')', onclick: function () { tbuCorre(t, 1); } })); }
    if (F.length) P.push(el('button', { type: 'button', class: 'btn ghost', text: TBU.fue ? 'Ocultar las que están ' + lej : 'Mostrar ' + (F.length === 1 ? 'una' : F.length) + ' ' + lej, onclick: function () { TBU.fue = !TBU.fue; if (TBU.fue) TBU.ver = Math.max(TBU.ver, D.length + 10); tbuPinta(t); } }));
    if (P.length) H.push(el('div', { class: 'row-wrap' }, P));
    var fz = tbuFaltan(t); if (fz.length) H.splice(1, 0, el('p', { class: 'sm' }, (Z ? 'La zona dibujada' : 'El radio') + ' también toca ' + hisLista(fz.map(function (z) { return z.n; })) + '. ', el('button', { type: 'button', class: 'linkbtn', text: 'Buscar también ahí', onclick: function () { tbuCorre(t); } }))); return H;
  }
  function tbuFila(t, o, cf) {
    var c = o.c, n1 = function (x) { return fmtN(x, x % 1 ? 1 : 0); }, A = cf.alq, D = [tbuDist(o.km), hisTasTipo(c.tipo) !== hisTasTipo((t.s || {}).tipo) ? c.tipo : '', c.amb ? c.amb + ' amb.' : '', c.banos ? c.banos + (c.banos === 1 ? ' baño' : ' baños') : '', c.m2c ? n1(c.m2c) + ' m² cub.' : '', c.m2t && c.m2t !== c.m2c ? n1(c.m2t) + ' m² tot.' : '', c.antig ? c.antig + (c.antig === 1 ? ' año' : ' años') : ''].filter(Boolean).join(' · ');
    return el('div', { class: 'tbu-f' + (o.ya ? ' ya' : ''), 'data-k': c.key }, c.fotos[0] ? fovMini(c.fotos[0], 'tas-cimg', 0, compNom(c), function () { tbuMira(t, o, cf); }) : el('span', { class: 'tas-cimg ph' }, icon('home', 18)),
      el('span', { class: 'tas-cmain his-c' }, el('b', { text: compNom(c) }), el('span', { class: 'his-l' }, el('span', { class: 'tag muted', text: c.portal }), o.mis ? el('span', { class: 'tag warn', text: 'Puede ser la misma' }) : null, c.publica ? el('span', { class: 'sm', text: c.publica }) : null), tedEdad(c, A), el('span', { class: 'sm' }, D, c.url ? [D ? ' · ' : '', el('a', { href: c.url, target: '_blank', rel: 'noopener', text: 'Ver el aviso' })] : null), o.mis ? el('span', { class: 'sm', text: 'Misma cuadra y mismos metros que ' + (t.__h ? 'esta propiedad.' : 'el inmueble que estás tasando.') }) : null),
      el('span', { class: 'tas-cp' }, el('b', {}, money(c.precio, c.mon), A ? el('small', { text: ' por mes' }) : null), el('span', { class: 'sm', text: o.um ? tasM2(cf, o.um) + ' el m²' : '' }), A && c.exp ? el('span', { class: 'sm', text: 'Expensas ' + money(c.exp, '$') }) : null),
      o.ya ? el('span', { class: 'tbu-ya' }, el('span', {}, icon('check', 15), 'Sumado'), el('button', { type: 'button', class: 'linkbtn', 'aria-label': 'Sacar ' + compNom(c), text: 'Sacar', onclick: function () { if (t.__h) t.__h.saca(c); else tbuSaca(t, c); } })) : el('button', { type: 'button', class: 'btn sm-btn', 'aria-label': 'Sumar ' + compNom(c), text: 'Sumar', onclick: function () { if (t.__h) { t.__h.suma(c); return; } tasAdd(gGet('tasaciones', t.id) || t, [Object.assign({}, c, { fotos: c.fotos.slice() })]); if (Date.now() - (TBU.tt || 0) > 9000) { TBU.tt = Date.now(); toast('Sumado a la tasación.', { action: { label: 'Ver los elegidos', fn: function () { tbuIr('.tas-tbl'); } } }); } } }));
  }
  function tbuSaca(t, c) {
    var cur = gGet('tasaciones', t.id) || t, prev = (cur.comps || []).slice(), k = c.url ? avisoKey(c.url) : ''; gUpd('tasaciones', t.id, { comps: prev.filter(function (x) { return !(x.key === c.key || k && x.url && avisoKey(x.url) === k); }) }); gFill();
    toast('Comparable borrado: ' + compNom(c) + '.', { action: { label: 'Deshacer', fn: function () { gUpd('tasaciones', t.id, { comps: prev }); gFill(); } } });
  }
  function tbuIr(q) { var n = document.querySelector('#gpBody ' + q), s = n && (n.closest('.g-sec') || n); if (s) s.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  /* ----- lo que dice la ficha de cada una que se sumó: las demás fotos, los años, el estado y desde cuándo está cargada. Solo completa lo que falta ----- */
  var TBU_F = { p: [], t: 0 }, TBU_CA = [[/^balc/, 1], [/terraza/, 1], [/^patio/, 1], [/^jard|^parque$/, 1], [/quincho/, 2], [/parrilla/, 2], [/pileta|piscina/, 1], [/baulera/, 3], [/dependencia/, 2], [/escritorio/, 3], [/vestidor/, 4], [/^suite/, 4], [/aire acond/, 3], [/losa radiante/, 3], [/ascensor/, 3], [/^sum$|usos multiples/, 3], [/gimnasio/, 3], [/segurid|vigilan/, 3], [/^hogar/, 4], [/vista al rio|vista panor/, 1], [/apto cred/, 2], [/apto prof/, 4]];
  function tbuCarac(c, d) {
    var L = [], co = norm(d.co || ''), di = norm(d.di || ''), V = []; if (d.ob) L.push('En construcción'); if (co && !(d.an === 0 && /estrenar/.test(co))) L.push(/^(a |reciclad|refaccionad)/.test(co) ? d.co.charAt(0).toUpperCase() + d.co.slice(1).toLowerCase() : 'Estado ' + d.co.toLowerCase());
    if (di) L.push(/^(contra)?frente/.test(di) ? 'Al ' + d.di.toLowerCase() : d.di.charAt(0).toUpperCase() + d.di.slice(1).toLowerCase() + (d.or ? ', orientación ' + d.or.toLowerCase() : '')); if (d.or && !(di && !/^(contra)?frente/.test(di))) L.push('Orientación ' + d.or.toLowerCase()); if (c.coch) L.push(c.coch + (+c.coch === 1 ? ' cochera' : ' cocheras'));
    (d.ca || []).forEach(function (x) { var k = norm(x), p = TBU_CA.filter(function (y) { return y[0].test(k); })[0]; if (p && !V.some(function (v) { return v[2] === p; })) V.push([p[1], V.length, p, x]); }); V.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).slice(0, 5).forEach(function (v) { L.push(v[3]); }); return L.join('\n');
  }
  function tbuDato(c, d) {
    var f = {}, ya = c.fotos || [], N = (d.f || []).filter(function (u) { return !ya.some(function (y) { return fotoKey(y) === fotoKey(u); }); }), t = c.desc ? '' : tbuCarac(c, d);
    if (N.length) f.fotos = ya.concat(N).slice(0, 6); if (c.antig == null && d.an != null) f.antig = d.an; if (!c.fecha && d.fe && d.fe <= todayStr()) f.fecha = d.fe; if (t) f.desc = t; return f;
  }
  async function tbuDetalles() {
    var P = TBU_F.p.splice(0, 8), I = [], T = [], j, D; if (!P.length) return; P.forEach(function (x) { if (I.indexOf(x[1]) < 0) I.push(x[1]); if (T.indexOf(x[0]) < 0) T.push(x[0]); });
    try { j = await busPide('fi', 0, 0, { i: I }); D = (j && j.fi) || {}; } catch (e) { console.warn('Fichas de los comparables', e); D = {}; }
    T.forEach(function (tid) {
      var t = gGet('tasaciones', tid), n = 0, C; if (!t) return; C = (t.comps || []).map(function (c) { var d = c.src === 'red' && D[String(c.key || '').slice(1)], f = d ? tbuDato(c, d) : {}; if (!Object.keys(f).length) return c; n++; return Object.assign({}, c, f); });
      if (n) { gUpd('tasaciones', tid, { comps: C }); if (gOpen && gOpen.id === tid && gOpen.tab === 'comp') tasAseRefreshSafe(); }
    }); if (TBU_F.p.length) TBU_F.t = setTimeout(tbuDetalles, 200);
  }
  tasAdd = (function (o) { return function (t, list) {
    var F = window.PRUEBA ? [] : (list || []).filter(function (c) { return c.src === 'red' && /^t\d+$/.test(c.key || ''); }); F.forEach(function (c) { c.fotosTry = true; TBU_F.p.push([t.id, +c.key.slice(1)]); }); var r = o.apply(this, arguments); if (F.length) { clearTimeout(TBU_F.t); TBU_F.t = setTimeout(tbuDetalles, 700); } return r;
  }; })(tasAdd);
  /* un link de ficha.info dice el número de la propiedad: con eso las fotos se traen de su ficha, también las de un link pegado a mano */
  function tbuDeLink(u) {
    var m = /ficha\.info\/p\/([a-zA-Z0-9]+)$/.exec(String(u || '').split(/[?#]/)[0]), A = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', s, a, b, i, w; if (!m || m[1].length > 26) return 0; s = m[1];
    function num(t) { return t.split('').reduce(function (n, c) { return n * 62 + A.indexOf(c); }, 0); } a = 'abcdefghij'.indexOf(s.charAt(0)); if (a < 1) return 0; i = num(s.slice(1, 1 + a)); b = 'abcdefghij'.indexOf(s.charAt(1 + a)); if (b < 1) return 0; w = num(s.slice(2 + a, 2 + a + b)); return s.slice(2 + a + b).replace(/a$/, '') === busB62(Math.floor(Math.abs(i - w) / 2)) ? i : 0;
  }
  fotosDeAviso = (function (o) { return async function (url) { var i = window.PRUEBA ? 0 : tbuDeLink(url), j; if (i) try { j = await busPide('fi', 0, 0, { i: [i] }); if ((((j || {}).fi || {})[i] || {}).f) return j.fi[i].f.slice(0, 6); } catch (e) { console.warn('Ficha', e); } return o.apply(this, arguments); }; })(fotosDeAviso);
  /* en el mapa de la zona, las encontradas también se ven y se suman tocándolas */
  tasMap = (function (o) { return function (box, t, cands, onPick, ctl) { var L = cands; if (cands && TBU.id === t.id && (TBU.est === 'ok' || TBU.est === 'mas')) L = cands.concat(tbuMide(t).filter(function (x) { return (x.den || TBU.fue) && !x.ya && x.c.lat != null; }).slice(0, 80).map(function (x) { return Object.assign({}, x.c); })); return o.call(this, box, t, L, onPick, ctl); }; })(tasMap);
  /* primero el buscador. Lo de los portales queda a un toque, para Mercado Libre, Argenprop y BlueSoft */
  tasComp = (function (o) { return function (t) {
    try { tbuFoco(); } catch (e) {} o.apply(this, arguments); try {
      t = gGet('tasaciones', t.id) || t; var p = document.querySelector('#gpBody .g-pane'), ms = p && p.querySelector('.tas-mapsec'), bm = p && p.querySelector('.tas-bm'), po = p && p.querySelector('.tas-portales'); if (!p || p.querySelector('.tbu')) return;
      var c = tbuCard(t); if (ms) ms.before(c); else p.prepend(c); var ba = p.querySelector('.tas-verif'); if (ba) p.prepend(ba);
      if (bm || po) { var d = el('details', { class: 'tas-step tbu-fo', open: TBU.fold || TBU.est === 'mal' ? true : null }, el('summary', {}, el('b', { text: 'Traer avisos de Mercado Libre' + (venHay() ? ' o Argenprop' : ', Argenprop o BlueSoft') }), el('span', { class: 'sm', text: 'Se abren en otra pestaña y se envían con «★ Enviar a Juntos».' }))); (bm || po).before(d); if (bm) d.append(bm); if (po) d.append(po); d.addEventListener('toggle', function () { TBU.fold = d.open; }); }
      /* con menos de cuatro comparables el valor es poco confiable: la búsqueda arranca sola */
      var s = t.s || {}; if (!TBU.est && !TBU.solo && navigator.onLine !== false && !(window.__FB_MOCK && !window.__busTest && !window.PRUEBA) && TBU_T[norm(s.tipo || '')] && (s.loc || s.lat != null) && (+s.m2c || +s.m2t) && (t.comps || []).filter(function (x) { return x.incl !== false; }).length < 4) { TBU.solo = 1; tbuCorre(t, 0, 1); }
    } catch (e) { console.error('Comparables del buscador', e); }
  }; })(tasComp);
