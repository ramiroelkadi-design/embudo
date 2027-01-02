
  /* ===================== Lo que se va sabiendo de cada aviso =====================
     La tarea de la competencia (apps-script/Compe.gs) mira todos los días lo que se publica cerca de las nuestras y anota dos cosas, que sirven para cualquier búsqueda:
       tasbase/bajas     qué avisos bajaron de precio, cuándo y cuánto pedían antes
       tasbase/salidas   qué dejó de publicarse, cuánto pedía y cuánto estuvo. Lo que sale rápido suele ser lo que estaba en precio
     Se leen una vez, cuando hacen falta. */
  var MEM = { b: {}, x: [], on: null };
  function memListo() {
    if (MEM.on && MEM.h && Date.now() - MEM.h > VEN_H) MEM.on = null; if (!MEM.on) MEM.h = Date.now(); if (!MEM.on) MEM.on = window.PRUEBA || !tfDb() ? null : Promise.all(['bajas', 'salidas'].map(function (k) { return tfDb().collection('tasbase').doc(k).get().then(function (d) { return dbEx(d) ? tkJson((d.data() || {}).j) : null; }); })).then(function (R) { MEM.b = R[0] || {}; MEM.x = R[1] || []; }, function () { MEM.on = null; });
    return Promise.race([MEM.on || Promise.resolve(), new Promise(function (r) { setTimeout(r, 4000); })]);
  }
  /* en una misma respuesta, lo que se sabe por Zonaprop sirve para la ficha de Tokko de la misma propiedad: el día que se publicó */
  function busCruza(j) { var R = (j && j.r) || {}, M = {}; ((R.zp || {}).L || []).forEach(function (x) { if (x.i && x.fe) M[x.i] = x.fe; }); ['cb', 'red', 'mis'].forEach(function (k) { ((R[k] || {}).L || []).forEach(function (x) { var f = x.i && M[x.i]; if (f && f !== x.fe) { if (x.fe && x.fe < f) x.fc = x.fe; x.fe = f; } }); }); return j; }
  busPide = (function (o) { return async function () { var j = await o.apply(this, arguments); try { busCruza(j); } catch (e) { console.warn('Fechas', e); } return j; }; })(busPide);
  /* a una parecida le suma cuándo bajó y cuánto pedía, si se sabe */
  function memPone(c) { var b = c && MEM.b[c.k]; if (b && !c.bj) { c.bj = b[0]; if (b[2] > c.p * 1.004 && b[2] < c.p * 2) c.p0 = b[2]; } return c; }
  tbuComp = (function (o) { return function (x) { var c = o.apply(this, arguments), b = c && MEM.b[c.key]; if (c && x.fc) c.fc = x.fc; if (b) { c.bj = b[0]; if (b[2] > c.precio * 1.004 && b[2] < c.precio * 2) c.p0 = b[2]; } return c; }; })(tbuComp);

  /* las parecidas que dejaron de publicarse cerca, llevadas a los metros de esta. Si la misma sigue publicada por otra inmobiliaria, no salió */
  function salCerca(S, r) {
    var te = S.t === 'Terreno', H = cpHom(S.mc, S.mt, te), V = {}, C = ((r && r.C) || []).concat((r && r.mis) || []), R = []; if (!H) return R; C.forEach(function (c) { V[c.k] = 1; }); if (window.PRUEBA) return salDemo(S, r);
    MEM.x.forEach(function (x) {
      var h = cpHom(x[8], x[9], te), q = cpCalle(x[4] || ''), p, km, z; if (V[x[0]] || x[14] !== S.op || x[6] !== S.t || !h || Math.abs(h / H - 1) > 0.36 || S.a && x[7] && Math.abs(x[7] - S.a) > 1 || haceD(x[1]) > 200) return; if (q && C.some(function (c) { return cpCalle(c.d) === q && Math.abs(cpHom(c.mc, c.mt, te) / h - 1) < 0.05; })) return;
      p = x[3] === (S.m || 'U$S') ? x[2] : !cpDolar() ? 0 : x[3] === 'U$S' ? x[2] * cpDolar() : x[2] / cpDolar(); if (!p) return; km = S.g && x[10] ? cpKm(S.g, [x[10], x[11]]) : null; if (km != null) { if (km > 2) return; } else { z = barDe(x[5]); if (!z || !barDe(S.z) || z.n !== barDe(S.z).n) return; }
      R.push({ eq: p / h * H, km: km, di: x[12] ? cpDias(x[12], x[1]) : null, f: x[1], d: x[4], p: x[2], m: x[3] });
    }); return R.sort(function (a, b) { return a.f < b.f ? 1 : -1; });
  }
  function salDemo(S, r) { var b = (r && r.q2) || +S.p || 0; return b ? [[0.93, 18, 4], [0.97, 41, 9], [0.9, 12, 13], [1.02, 77, 20], [0.95, 33, 26]].map(function (x, i) { return { eq: posRed(b * x[0]), km: 0.3 + i * 0.2, di: x[1], f: addDaysStr(todayStr(), -x[2]), d: ['Juan de Garay al 2400', 'Corrientes al 500', 'Ricardo Gutiérrez al 1300', 'Villate al 900', 'Salta al 2100'][i], p: posRed(b * x[0]), m: S.m || 'U$S' }; }) : []; }
  function bcSalidas(S, r) {
    var L = salCerca(S, r), al = S.op === 'a', E, D, m, dif; if (L.length < 3) return null; E = L.map(function (x) { return x.eq; }).sort(function (a, b) { return a - b; }); D = L.map(function (x) { return x.di; }).filter(function (d) { return d != null && d < 1095; }).sort(function (a, b) { return a - b; }); m = posRed(cpQ(E, 0.5)); dif = +S.p ? S.p / m - 1 : null;
    var ul = el('ul', { class: 'ven-l sal-l', hidden: true }, L.slice(0, 8).map(function (x) { return el('li', {}, el('span', { class: 'ven-i', 'aria-hidden': 'true' }, icon('ext', 15)), el('span', {}, el('b', { text: 'Pedía ' + posPl(x.p, x.m) }), el('span', { class: 'sm', text: [cpCalleTx(x.d), x.km != null ? cpDif({ t: 'x' }, { km: x.km })[0][0] : ''].filter(Boolean).join(' · ') }), el('span', { class: 'sm', text: [x.di != null && x.di < 1095 ? 'estuvo ' + senLapso(x.di) : '', 'salió ' + haceTx(haceD(x.f))].filter(Boolean).join(' · ') }))); }));
    return sect('Lo que salió de publicación', [el('p', { class: 'ven-f', text: 'Desde el ' + dmy(L[L.length - 1].f).slice(0, 5) + ' dejaron de publicarse ' + L.length + ' parecidas. El precio del medio era ' + posPl(m, S.m) + (al ? ' por mes' : '') + ', llevado a los metros de esta' + (dif == null ? '' : Math.abs(dif) < 0.03 ? ': casi lo mismo que pide esta' : ': esta pide ' + pctTxt(Math.abs(dif), 0) + (dif > 0 ? ' más' : ' menos')) + '.' + (D.length >= 3 ? ' La mitad estuvo menos de ' + senLapso(Math.round(cpQ(D, 0.5))) + '.' : '') }),
      el('button', { type: 'button', class: 'linkbtn sal-b', 'aria-expanded': 'false', text: 'Ver cuáles', onclick: function (ev) { ul.hidden = !ul.hidden; ev.currentTarget.textContent = ul.hidden ? 'Ver cuáles' : 'Cerrar la lista'; ev.currentTarget.setAttribute('aria-expanded', String(!ul.hidden)); } }), ul,
      el('p', { class: 'sm', text: 'Lo que sale rápido suele estar en precio. Igual, que un aviso salga no siempre es una ' + (al ? 'operación' : 'venta') + ': puede ser una pausa o un cambio de inmobiliaria.' })]);
  }
  /* va al lado de lo que se vendió: en la competencia, en «¿Está en precio?» y en la tasación */
  bcVendidos = (function (o) { return function (S, loc, r) { var a = o.apply(this, arguments), b = null; try { b = bcSalidas(S, r); } catch (e) { console.warn('Lo que salió', e); } return a && b ? el('div', { class: 'sal-d' }, a, b) : a || b; }; })(bcVendidos);
  venListo = (function (o) { return function () { return Promise.all([o.apply(this, arguments), memListo()]); }; })(venListo);
