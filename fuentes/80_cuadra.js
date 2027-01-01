
  /* ===================== Qué hay cerca =====================
     Estaciones, plazas, supermercados, colegios, hospitales y shoppings de la Ciudad y zona norte (OpenStreetMap) y, en la Ciudad, el ruido de la cuadra y las obras nuevas (Buenos Aires Data).
     Son datos públicos que junta la tarea «La cuadra» (herramientas/cuadra.py) en cuadra.json. Se baja recién cuando hace falta: pesa unos 250 KB. Sirve para el aviso, para una tasación
     y para contestarle a quien la visita. Las distancias son en línea recta. */
  var CUA = { p: null, d: null }, CUA_Q = [['e', 't', 'Tren', 2600], ['e', 's', 'Subte', 1800], ['p', '', 'Plaza', 1500], ['s', '', 'Supermercado', 1500], ['c', '', 'Colegio', 1500], ['h', '', 'Hospital', 3500], ['m', '', 'Shopping', 3000]];
  var CUA_SU = /\b(coto|carrefour|jumbo|disco|vea|dia|chango ?mas|makro|vital|diarco|maxiconsumo|yaguar|libertad|walmart)\b/;
  function cuaTrae() { if (!CUA.p) CUA.p = fetch('cuadra.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { CUA.d = d; return d; }).catch(function (e) { CUA.p = null; throw e; }); return CUA.p; }
  function cuaM(m) { return m < 95 ? 'a menos de una cuadra' : m < 1450 ? 'a ' + Math.round(m / 100) + (Math.round(m / 100) === 1 ? ' cuadra' : ' cuadras') : 'a ' + String(Math.round(m / 100) / 10).replace('.', ',') + ' km'; }
  /* lo más cerca de cada cosa: [[qué, nombre, metros, más]] */
  function cuaCerca(d, g) {
    var R = [], kx = Math.cos(g[0] * Math.PI / 180); function m(x) { var a = (x[0] / 1e5 - g[0]) * 110574, b = (x[1] / 1e5 - g[1]) * 111320 * kx; return Math.sqrt(a * a + b * b); }
    CUA_Q.forEach(function (q) { var L = (d[q[0]] || []).filter(function (x) { return !q[1] || x[3] === q[1]; }).map(function (x) { return [m(x), x]; }).filter(function (x) { return x[0] <= q[3]; }).sort(function (a, b) { return a[0] - b[0]; }); if (!L.length) return; var v = L[0], x = v[1]; if (q[0] === 'p') { var gr = L.filter(function (y) { return y[1][3] >= 1; })[0]; if (gr && gr[0] < Math.max(600, v[0] * 2.5)) v = gr; x = v[1]; }
      /* de los supermercados se nombra la cadena conocida que esté a menos de diez cuadras: el nombre de un autoservicio no le dice nada a nadie */
      var m0 = v[0], ca; if (q[0] === 's') { ca = L.filter(function (y) { return y[0] < 1000 && CUA_SU.test(norm(y[1][2])); })[0]; if (ca) v = ca; x = ca ? ca[1] : [0, 0, '']; }
      R.push({ k: q[0] + q[1], n: q[2], t: x[2], m: v[0], m0: m0, x: q[0] === 'e' && x[4] && !/^subte/i.test(x[4]) && norm(x[2]).indexOf(norm(x[4])) < 0 ? x[4] : '', mas: q[0] === 'c' || q[0] === 's' ? L.filter(function (y) { return y[0] < 800; }).length : 0 }); }); return R;
  }
  /* ruido: el promedio de la cuadra, de día y de noche, y cómo se compara con el resto de la Ciudad */
  function cuaRuido(d, g) {
    var r = d.r; if (!r || g[0] <= r.s || g[0] >= r.n || g[1] <= r.o || g[1] >= r.e) return null; var f = Math.floor((r.n - g[0]) / (r.n - r.s) * r.f), c = Math.floor((g[1] - r.o) / (r.e - r.o) * r.c); function v(k) { var S = 0, n = 0; for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) { var h = (r[k] || '').charCodeAt((f + i) * r.c + c + j) - 48; if (h > 0 && !(i && j)) { S += h + 30; n++; } } return n ? Math.round(S / n) : 0; } var a = v('dd'), b = v('nn'); if (!a) return null;
    var q = r.qd || [62, 68, 72, 76]; return { d: a, n: b, t: a < q[0] ? 'es de las cuadras más tranquilas de la Ciudad' : a < q[1] ? 'es más tranquila que la mayoría' : a <= q[2] ? 'es como la mayoría de las cuadras de la Ciudad' : a <= q[3] ? 'es más ruidosa que la mayoría' : 'es de las más ruidosas de la Ciudad' };
  }
  /* permisos de obra y de demolición de los últimos dos años, a menos de tres cuadras: un edificio nuevo cerca es competencia, y a veces ruido */
  function cuaObras(d, g) { var kx = Math.cos(g[0] * Math.PI / 180); return (d.o || []).map(function (x) { var a = (x[0] / 1e5 - g[0]) * 110574, b = (x[1] / 1e5 - g[1]) * 111320 * kx; return { m: Math.sqrt(a * a + b * b), d: x[2], f: x[3], s: x[4] }; }).filter(function (x) { return x.m < 300; }).sort(function (a, b) { return a.m - b.m; }); }
  function cuaTexto(L) { return L.filter(function (x) { return x.k !== 'h'; }).map(function (x) { return (x.k === 'et' ? 'Estación ' + x.t + (x.x ? ' (' + x.x + ')' : '') : x.k === 'es' ? 'Subte, estación ' + x.t + (x.x ? ' (' + x.x + ')' : '') : x.k === 'c' ? 'Colegios: ' + (x.mas > 1 ? x.mas + ' a menos de 8 cuadras' : x.t) : x.t || 'Supermercado') + (x.k === 'c' && x.mas > 1 ? '' : ', ' + cuaM(x.m)); }).join('\n• '); }
  /* en una frase, para los informes. Si no llega a tiempo, el informe sale igual */
  async function cuaFrase(g) {
    if (!g || !(+g[0])) return ''; try { var D = await Promise.race([cuaTrae(), new Promise(function (r) { setTimeout(r, 7000, null); })]), L = D ? cuaCerca(D, g).filter(function (x) { return x.k !== 'h'; }) : []; if (L.length < 2) return '';
      L = L.map(function (x) { return x.k === 'et' ? 'la estación ' + x.t + ', ' + cuaM(x.m) : x.k === 'es' ? 'el subte en ' + x.t + (x.x ? ' (línea ' + x.x.replace(/^l[ií]nea\s+/i, '') + ')' : '') + ', ' + cuaM(x.m) : x.k === 'c' ? (x.mas > 1 ? x.mas + ' colegios a menos de 8 cuadras' : 'un colegio ' + cuaM(x.m)) : x.k === 's' ? 'supermercado ' + cuaM(x.m0) : x.t + ', ' + cuaM(x.m); }); return 'Cerca tiene ' + L.slice(0, -1).join('; ') + ' y ' + L[L.length - 1] + '.'; } catch (e) { return ''; }
  }
  function bcCuadra(g, o) {
    o = o || {}; if (!g || !(+g[0]) || !(+g[1])) return null; var caja = el('div', { class: 'cua' }), d = el('details', { class: 'ep-cd' }, el('summary', { text: 'Qué hay cerca' }), caja), ya = 0, k = g.join();
    async function va() {
      caja.replaceChildren(el('p', { class: 'sm', role: 'status', text: 'Buscando…' })); try { var D = await cuaTrae(), L = cuaCerca(D, g), r = cuaRuido(D, g), O = cuaObras(D, g); if (!L.length && !r) { caja.replaceChildren(el('p', { class: 'sm', text: 'Por ahora están la Ciudad y zona norte.' })); return; }
        caja.replaceChildren.apply(caja, [el('ul', { class: 'cua-l' }, L.map(function (x) { return el('li', {}, el('span', { class: 'sm', text: x.n }), el('span', {}, el('b', { text: x.t || 'El más cercano' }), (x.x ? ' (' + x.x + ')' : '') + ', ' + cuaM(x.m) + (x.mas > 2 ? '. Hay ' + x.mas + ' a menos de 8 cuadras' : ''))); })), r ? el('p', {}, el('b', { text: 'Ruido: ' }), r.t + '. En promedio, ' + r.d + ' decibeles de día' + (r.n ? ' y ' + r.n + ' de noche' : '') + '.') : null,
          O.length ? el('p', {}, el('b', { text: 'Obras: ' }), (O.length === 1 ? 'hay una con permiso' : 'hay ' + O.length + ' con permiso') + ' de los últimos dos años a menos de tres cuadras' + (function () { var n = O.filter(function (x) { return x.s === 'd'; }).length; return n && O.length > 1 ? ', ' + (n === 1 ? 'una de demolición' : n + ' de demolición') : ''; })() + '. La más cercana, ' + O[0].d + ', ' + cuaM(O[0].m) + '.') : null, el('p', { class: 'sm', text: 'En línea recta. © colaboradores de OpenStreetMap' + (r || O.length ? '; ruido y obras, Buenos Aires Data' : '') + '. Confirmalo antes de publicarlo.' }),
          L.length ? el('div', { class: 'row-wrap' }, el('button', { type: 'button', class: 'btn sm-btn', text: 'Copiar para el aviso', onclick: function () { copyText('Cerca de todo:\n• ' + cuaTexto(L)); } })) : null].filter(Boolean)); ya = 1;
      } catch (e) { console.warn('Qué hay cerca', e); caja.replaceChildren(el('p', { class: 'sm', text: 'No se pudo cargar. Probá de nuevo.' }), el('button', { type: 'button', class: 'btn sm-btn', text: 'Probar de nuevo', onclick: va })); }
    } d.addEventListener('toggle', function () { CUA.ab = d.open ? k : ''; if (d.open && !ya) va(); }); if (CUA.ab === k) { d.open = true; } return d;
  }
