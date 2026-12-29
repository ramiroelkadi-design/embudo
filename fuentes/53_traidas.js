  /* ===================== Desde cuándo hay datos, y las captaciones que se trajeron de Tokko =====================
     La plataforma arrancó en diciembre de 2026 y la oficina venía de antes. Las no disponibles de Tokko entran solas al histórico (bajasTk_, en Codigo.gs), pero de la
     época de Remax no hay registro de lo que se captó y se dio de baja. Por eso cada proporción que mira captaciones o reservas caídas arranca donde los datos
     están completos (hdDesde), y hasta que ese período alcanza se usa lo habitual y se dice por qué.
       captaciones/{id}.tkB    vino de Tokko ya dada de baja. Es igual a «baja»: Tokko no dice el día, solo cuándo se tocó la ficha por última vez
       cierres/{id}.uni        la unión con su captación: quién, cuándo, qué se completó (k) y qué decía la captación (r), para poder deshacerla
       cierres/{id}.capNos     las captaciones que alguien dijo que no son */

  /* ----- desde cuándo está completo cada dato: c, las captaciones; r, las reservas (las caídas incluidas); m, si c es el comienzo con Tokko ----- */
  function hdDesde() {
    var M = window.ASE_MODE; if (M) return ((M.portal || {}).conf || {}).dd || {};
    return mientras('hddesde', function () {
      var o = {}, f = validDate(gConf.capDesde || ''); if (f) { o.c = f; o.m = 1; }
      else G.captaciones.forEach(function (p) { var v = String(p.primeraVez || '').slice(0, 10); if (v && !p.manual && !p.tkB && (!o.c || v < o.c)) o.c = v; });
      /* las reservas viejas se cargaron todas juntas: vale desde la primera que se cargó en su momento */
      G.reservas.forEach(function (r) { var k = String(r.creado || '').slice(0, 10), x = String(r.fecha || '').slice(0, 10); if (k && x && x <= k && dayDiff(k) - dayDiff(x) <= 7 && (!o.r || x < o.r)) o.r = x; });
      return o;
    });
  }
  buildPortal = (function (o) { return function (a) {
    var P = o.apply(this, arguments); try { if (P.conf) P.conf.dd = hdDesde(); (P.cierres || []).forEach(function (x) { var c = gGet('cierres', x.id); if (c && c.tokko && c.tokko.id != null) x.tk = c.tokko.id; }); /* las traídas viajan livianas: el perfil tiene un tamaño máximo */ (P.cap || []).forEach(function (p) { if (capAprox(p)) { p.desc = ''; p.fotos = (p.fotos || []).slice(0, 1); } }); } catch (e) { console.error('Desde cuándo', e); } return P;
  }; })(buildPortal);
  function capAlta(p) { return String(p.alta || p.primeraVez || '').slice(0, 10); }
  /* el primer mes con Tokko se cargó lo que cada uno ya tenía: esa fecha no es la de la captación */
  function hdMes() { var d = hdDesde(); return d.m ? addDaysStr(d.c, 30) : ''; }
  function capAntes(p) { var m = hdMes(); return !!m && capAlta(p) < m; }
  function capAprox(p) { return !!(p && p.tkB && p.estado === 'baja' && p.tkB === p.baja); }
  /* cuántos días estuvo publicada hasta salir, si las dos fechas son ciertas */
  function capDiasOk(p) { return capAntes(p) || capAprox(p) ? null : capAge(p); }
  /* las que vinieron de Tokko sin que se sepa qué pasó no piden un motivo */
  capResultado = (function (o) { return function (p) { var v = o.apply(this, arguments); return v === '' && capAprox(p) ? 'antes' : v; }; })(capResultado);
  /* cuántas captaciones son, de verdad: ni las que se cargaron en Tokko y nunca se publicaron, ni la misma vuelta a subir */
  function capCuenta(L) {
    var by = {}; L.forEach(function (p) { var k = capDirKey(p); if (k) (by[k] = by[k] || []).push(p); });
    return L.filter(function (p) {
      if (p.estado !== 'baja' || capExito(capResultado(p))) return true; if (p.tkB && !p.foto) return false; var hasta = addDaysStr(String(p.baja || todayStr()).slice(0, 10), 60);
      return !(by[capDirKey(p)] || []).some(function (q) { return q !== p && capMismoTipo(p, q) && (capAlta(q) > capAlta(p) || (capAlta(q) === capAlta(p) && +q.tid > +p.tid)) && capAlta(q) <= hasta; });
    });
  }
  function capMismoTipo(p, q) { return !p.tipo || !q.tipo || p.tipo === q.tipo; }
  /* por qué todavía no hay un número propio, en palabras. x: { p: 1 si el período elegido es corto, k: 'cv' o 'rc', d: desde cuándo se cuenta, h: cuándo alcanza, v: 1 si es por el registro y no por el asesor } */
  function hdPorque(x, al) {
    if (x.p) return 'En este período todavía no hay tiempo suficiente: miralo en los 12 meses.';
    if (x.k === 'rc') return x.d ? 'Las reservas que se caen se registran desde el ' + dmy(x.d) + ', así que el número propio aparece desde el ' + dmy(x.h) + '.' : 'Todavía no hay reservas registradas para sacar el número propio.';
    if (!x.d) return 'Todavía no hay captaciones registradas para sacar el número propio.';
    return (x.v ? 'Lo que se captó y se dio de baja antes del ' + dmy(x.d) + ' no quedó registrado' : 'Una captación tarda en ' + (al ? 'alquilarse' : 'venderse')) + ': el número propio aparece desde el ' + dmy(x.h) + '.';
  }
  function hdNota() {
    var d = hdDesde(), L = []; if (d.c) L.push('captaciones, desde el ' + dmy(d.c)); if (d.r) L.push('reservas caídas, desde el ' + dmy(d.r)); if (!L.length) return null;
    return el('p', { class: 'sm hd-n', text: 'Hay registro completo de ' + L.join('; ') + '. Lo anterior no entra en los porcentajes.' });
  }

  /* ===================== El embudo de cada asesor: venta y alquiler por separado, y porcentajes solo con el período completo ===================== */
  embudoDe = (function (o) { return function (aid, P, al) {
    if (al == null) return o.apply(this, arguments); P = P || embPer(); al = !!al; var inP = function (d) { d = String(d || ''); return P.m ? d.slice(0, 7) === P.y + '-' + pad2(P.m) : d.slice(0, 4) === String(P.y); }, z = function (x) { return ngAl(x) === al; };
    var src = capUnicas(window.ASE_MODE ? aseCapList({ id: aid }) || [] : capDe(aid, true)).filter(function (p) { return inP(capAlta(p)) && (al ? (p.ops || []).some(function (x) { return ngAl(x.op); }) : capVenta(p)); }), C = cReal().filter(function (c) { return cShare(c, aid) && z(c.operacion); });
    return { cac: (G.actividad || []).filter(function (x) { return x.ase === aid && x.tipo === 'cac' && inP(x.fecha) && z(x.op || (x.opo && (gGet('prelistings', x.opo) || {}).op)); }).length, tas: (G.prelistings || []).filter(function (t) { return t.ase === aid && inP(t.fecha) && z(t.op); }).length, cap: capCuenta(src).length,
      res: G.reservas.filter(function (r) { return (r.asesorIds || []).indexOf(aid) >= 0 && inP(r.fecha) && r.estado !== 'rechazada' && z(r.operacion); }).length, cie: C.filter(function (c) { return inP(c.fecha); }).length };
  }; })(embudoDe);
  /* qué pasos se pueden comparar en ese período: los dos lados tienen que estar completos */
  function embOk(P) {
    var d = hdDesde(), ini = P.m ? P.y + '-' + pad2(P.m) + '-01' : P.y + '-01-01', pre = mientras('embpre', function () { return (G.prelistings || []).reduce(function (m, p) { var f = String(p.fecha || '').slice(0, 10); return f && (!m || f < m) ? f : m; }, ''); });
    var c = !!d.c && ini >= (hdMes() || d.c), r = !!d.r && ini >= d.r; return { cap: c && !!pre && ini >= pre, res: c && r, cie: r };
  }
  embDiag = (function (o) { return function (e, k) {
    if (!k || (k.cap && k.res && k.cie) || (!e.cac && !e.tas)) return o.apply(this, arguments);
    if (k.cap && e.tas >= 3 && e.cap / e.tas < 0.3) return o.apply(this, arguments); return ['muted', 'Período con datos incompletos'];
  }; })(embDiag);
  function embChips(re) { var al = !!gF.embAl; return el('div', { class: 'onb-chips', role: 'group', 'aria-label': 'Operación' }, [['Venta', false], ['Alquiler', true]].map(function (x) { return el('button', { type: 'button', class: 'chip' + (al === x[1] ? ' on' : ''), 'aria-pressed': String(al === x[1]), text: x[0], onclick: function () { gF.embAl = x[1]; re(); } }); })); }
  function embNota(k) { return k.cap && k.res && k.cie ? '' : ' Donde falta, es porque el período tiene datos incompletos.'; }
  embudoTabla = function (list) {
    var P = embPer(), al = !!gF.embAl, K = embOk(P), Z = ['cac', 'tas', 'cap', 'res', 'cie'], tot = { cac: 0, tas: 0, cap: 0, res: 0, cie: 0 };
    var rows = list.filter(function (a) { return a.activo !== false; }).map(function (a) { var e = embudoDe(a.id, P, al); Z.forEach(function (k) { tot[k] += e[k]; }); return { a: a, e: e }; }).sort(function (x, y) { return (y.e.cie - x.e.cie) || (y.e.res - x.e.res) || (y.e.cap - x.e.cap); });
    function cell(e, k, pre) { return el('td', { class: 'num' }, el('b', { text: String(e[k]) }), pre && K[k] ? el('span', { class: 'sm emb-cv', text: ' ' + convTxt(e[pre], e[k]) }) : null); }
    function fila(e) { return [cell(e, 'cac'), cell(e, 'tas'), cell(e, 'cap', 'tas'), cell(e, 'res', 'cap'), cell(e, 'cie', 'res')]; }
    return el('div', {}, el('div', { class: 'row-wrap emb-head' }, el('button', { type: 'button', class: 'btn', onclick: function () { preForm(); } }, icon('plus', 16), 'Registrar prelisting'), el('p', { class: 'sm', style: 'flex:1;margin:0', text: 'Prelistings → captaciones → reservas → cierres ' + P.txt + '. El porcentaje es la conversión desde la etapa anterior.' + embNota(K) }), embChips(gRenderView),
        el('div', { class: 'views mini', role: 'group', 'aria-label': 'Período' }, [['mes', 'Este mes'], ['mesant', 'Mes anterior'], ['anio', 'Este año']].map(function (v) { return el('button', { type: 'button', class: 'vbtn', 'aria-pressed': String((gF.embP || 'anio') === v[0]), text: v[1], onclick: function () { gF.embP = v[0]; gKeepF(); gRenderView(); } }); }))),
      el('div', { class: 'mx-wrap' }, el('table', { class: 'g-rank emb-t' }, el('thead', {}, el('tr', {}, ['Asesor', 'Cara a cara', 'Prelistings', 'Captaciones', 'Reservas', 'Cierres', 'Dónde se traba'].map(function (h) { return el('th', { scope: 'col', text: h }); }))),
        el('tbody', {}, rows.map(function (x) { var dg = embDiag(x.e, K); return el('tr', {}, el('th', { scope: 'row' }, el('button', { type: 'button', class: 'mx-agent', onclick: function () { openAse(x.a.id); } }, aseAv(x.a.id), el('span', { text: aseFull(x.a) }))), fila(x.e), el('td', {}, el('span', { class: 'tag ' + dg[0], text: dg[1] }))); }),
          el('tr', { class: 'emb-tot' }, el('th', { scope: 'row', text: 'Oficina' }), fila(tot), el('td'))))), preSeguimiento());
  };
  embudoCard = function (a) {
    var y = new Date().getFullYear(), P = { y: y, m: 0, txt: 'en ' + y }, al = !!gF.embAl, K = embOk(P), e = embudoDe(a.id, P, al), dg = embDiag(e, K);
    return el('section', { class: 'g-sec emb-card' }, el('div', { class: 'row-wrap' }, el('h3', { class: 'g-sec-h', text: 'Embudo comercial ' + y }), embChips(gFill)),
      el('div', { class: 'emb-steps' }, [['Prelistings', 'tas'], ['Captaciones', 'cap', 'tas'], ['Reservas', 'res', 'cap'], ['Cierres', 'cie', 'res']].map(function (s) { var t = s[2] && K[s[1]] ? convTxt(e[s[2]], e[s[1]]) : '–'; return el('div', { class: 'emb-step' }, el('span', { class: 'sm', text: s[0] }), el('b', { text: String(e[s[1]]) }), el('span', { class: 'sm' + (s[2] ? ' emb-cv' : ''), text: t === '–' ? ' ' : t + ' de la etapa anterior' })); })),
      el('p', {}, el('span', { class: 'tag ' + dg[0], text: dg[1] })));
  };

  /* ===================== Unir cada cierre con su captación =====================
     Se une sola cuando no hay dudas: la misma calle, altura y piso, la misma localidad, el mismo asesor y la misma operación, con fechas y precio que cierran, y ninguna
     otra que pueda ser. Con cualquier duda se le muestra a la oficina para que elija. Que en Tokko figure no disponible nunca alcanza para darla por vendida. */
  function traDir(t) { var k = capDirKey({ dir: t }).split('#'); return k.length === 3 ? { c: k[0], n: k[1], u: k[2] } : null; }
  /* la misma calle escrita distinto: «J. B. Alberdi» y «Juan Bautista Alberdi» */
  function traCalle(t) { return (norm(t).split(',')[0].replace(/\d.*$/, '').replace(/[^a-zñ ]/g, ' ').trim().split(/\s+/).pop() || ''); }
  function traLoc(x) { var it = listFind('localidades', x); return norm(it ? it.n : x); }
  function traDudas(c, p) {
    var F = [], a = traDir(c.direccion), b = traDir(p.dir || ''), al = ngAl(c.operacion), f = String(c.fecha).slice(0, 10), q = capAse(p), r = String(c.fechaReserva || '').slice(0, 10) || f;
    if (a.c !== b.c) F.push('la calle está escrita distinto'); if (a.u !== b.u) F.push('el piso figura en una sola'); if (!str(c.localidad) || !p.loc || traLoc(c.localidad) !== traLoc(p.loc)) F.push('la localidad no coincide');
    if (!q) F.push('no tiene asesor'); else if (c.capAse ? c.capAse !== q : !cParts(c).some(function (x) { return x.id === q; })) F.push('figura a nombre de ' + aseName(q));
    if (p.av && p.av.on) F.push('tuvo producción audiovisual y unirla cambia la liquidación');
    if (p.estado !== 'baja') F.push('sigue publicada'); else if (p.baja && dayDiff(p.baja) < dayDiff(r) - 30) F.push('se dio de baja bastante antes'); if (/^(otro|retirada|vencida|otra)$/.test(p.resultado || '')) F.push('está cargada como «' + CAP_RES[p.resultado] + '»');
    if (!al) { var u = capPrecioUSD(p), v = +c.valor ? toUSD(+c.valor, c.moneda || 'U$S', c.cot) : 0; if (!u || !v) F.push('falta un precio para comparar'); else if (v / u < 0.7 || v / u > 1.1) F.push('el precio es muy distinto'); }
    else { var o = p.ops.filter(function (x) { return ngAl(x.op); })[0] || {}, m = +c.alqMes || (+c.valor && +c.meses ? c.valor / c.meses : 0); if (m && o.precio && o.mon === (c.moneda || 'U$S') && (m / o.precio < 0.6 || m / o.precio > 1.5)) F.push('el precio es muy distinto'); }
    return F;
  }
  function traMira() {
    return mientras('tramira', function () {
      var S = { si: [], duda: [] }; if (window.ASE_MODE || !gReady.cierres || !gReady.captaciones || !gReady.asesores || !gReady.reservas) return S;
      var usada = {}, by = {}, D = capDupMap(), veces = {}, X = [];
      G.cierres.forEach(function (c) { if (c.tokko && c.tokko.id != null) { var i = 'tk' + c.tokko.id; (D[i] ? D[i].all : [i]).forEach(function (x) { usada[x] = 1; }); } });
      G.captaciones.forEach(function (p) { if (capEsDup(p) || usada[p.id] || (p.cierre && p.cierre.id && gGet('cierres', p.cierre.id))) return; var d = traDir(p.dir || ''); if (d) (by[d.n] = by[d.n] || []).push(p); });
      cReal().forEach(function (c) {
        if ((c.tokko && c.tokko.id != null) || c.sinFirma || !c.fecha || hisOtra(c)) return; var a = traDir(c.direccion), f = String(c.fecha).slice(0, 10), al = ngAl(c.operacion), no = (c.capNos || []).concat(c.capNo || []).map(String), w = traCalle(c.direccion || ''); if (!a) return;
        var L = (by[a.n] || []).filter(function (p) { var b = traDir(p.dir); return (b.c === a.c || (w.length > 4 && traCalle(p.dir) === w)) && !(a.u && b.u && a.u !== b.u) && capAlta(p) <= f && no.indexOf(String(p.tid)) < 0 && (al ? p.ops.some(function (x) { return ngAl(x.op); }) : capVenta(p)) && (p.estado === 'baja' || haceD(f) < 60); }).map(function (p) { return { p: p, por: traDudas(c, p) }; });
        if (L.length) { X.push({ c: c, L: L.sort(function (x, y) { return x.por.length - y.por.length; }).slice(0, 5) }); L.forEach(function (x) { veces[x.p.id] = (veces[x.p.id] || 0) + 1; }); }
      });
      X.forEach(function (x) { if (x.L.length === 1 && !x.L[0].por.length && veces[x.L[0].p.id] === 1) S.si.push({ c: x.c, p: x.L[0].p }); else { x.L.forEach(function (y) { if (!y.por.length) y.por = [x.L.length > 1 ? 'hay más de una que puede ser' : 'también puede ser de otro cierre']; }); S.duda.push(x); } });
      S.duda.sort(function (x, y) { return String(x.c.fecha) < String(y.c.fecha) ? 1 : -1; }); return S;
    });
  }
  /* une y completa solo lo que falta: lo que cargó alguien no se toca */
  function traUne(c, p, sola) {
    var pr = Object.assign({}, c.prop || {}), x = capProp(p), k = {}, f, q = capAse(p); Object.keys(x).forEach(function (z) { if ((pr[z] == null || pr[z] === '') && x[z] != null && x[z] !== '') { if (z === 'pubMon' && !('pub' in k)) return; pr[z] = k[z] = x[z]; } });
    f = { tokko: capLink(p, q), prop: pr, uni: { t: new Date().toISOString(), por: sola ? '' : meName(), k: k, r: p.resultado || '' } }; if (!c.capAse && q) { f.capAse = q; f.uni.a = 1; }
    if (!str(c.localidad) && p.loc) { var it = listFind('localidades', p.loc); f.localidad = it ? it.n : p.loc; f.uni.l = 1; if (!c.juris) f.juris = (it && it.juris) || jurisDe(p.loc); }
    gUpd('cierres', c.id, f); capOnCierre(c.id, gGet('cierres', c.id));
  }
  function traSuelta(c) {
    var u = c.uni || {}, tid = c.tokko && c.tokko.id, p = capOf(c.tokko), pr = Object.assign({}, c.prop || {}), f; Object.keys(u.k || {}).forEach(function (z) { if (pr[z] === u.k[z]) delete pr[z]; });
    f = { tokko: null, prop: pr, uni: null, capNos: (c.capNos || []).concat(String(tid)) }; if (u.a) f.capAse = ''; if (u.l) f.localidad = '';
    gUpd('cierres', c.id, f); if (p && p.cierre && p.cierre.id === c.id) gUpd('captaciones', p.id, { cierre: null, resultado: u.r || null });
  }
  function traNo(c, L) { gUpd('cierres', c.id, { capNos: (c.capNos || []).concat(L.map(function (x) { return String(x.p.tid); })) }); }
  /* las que no tienen dudas se unen solas, cuando la oficina abre la plataforma y ya llegó todo */
  var TRA = { t: 0, v: -1 };
  function traSolas() {
    if (window.ASE_MODE || !gDb || !canGestion() || (typeof esRecep === 'function' && esRecep()) || gOpen || !gReady.ajustes) return; var S = traMira().si; if (!S.length) return;
    gHold(function () { S.slice(0, 200).forEach(function (x) { traUne(x.c, x.p, true); }); });
    toast(S.length === 1 ? 'Un cierre quedó unido a su captación.' : S.length + ' cierres quedaron unidos a su captación.', { ms: 9000, action: { label: 'Ver', fn: traVentana } });
  }
  gRefresh = (function (o) { return function () { var r = o.apply(this, arguments); if (!window.ASE_MODE && TRA.v !== window.__dv) { TRA.v = window.__dv; clearTimeout(TRA.t); TRA.t = setTimeout(function () { enOcio('traidas', function () { try { traSolas(); } catch (e) { console.error('Unir cierres', e); } }); }, 5000); } return r; }; })(gRefresh);

  /* ----- la ventana: las que hay que elegir y las que se unieron ----- */
  function traUnidas() { return cReal().filter(function (c) { return c.uni && c.tokko && c.tokko.id != null; }).sort(function (x, y) { return String(x.uni.t) < String(y.uni.t) ? 1 : -1; }); }
  function traCie(c) { return el('div', { class: 'tra-c' }, el('b', { text: dirCorta(c.direccion || '') + (c.localidad ? ', ' + c.localidad : '') }), el('span', { class: 'sm', text: [ngAl(c.operacion) ? 'Alquiler' : 'Venta', 'firma ' + dmy(c.fecha), ngAl(c.operacion) ? '' : money(+c.valor || null, c.moneda || 'U$S'), cParts(c).map(function (x) { return aseName(x.id); }).join(' y ')].filter(function (x) { return x && x !== '–'; }).join(' · ') })); }
  function traOpc(c, x, fin) {
    var p = x.p; return el('div', { class: 'tra-o' }, p.foto ? el('img', { src: p.foto, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : el('span', { class: 'ph' }, icon('home', 18)), el('div', { class: 'tra-x' }, el('b', { text: dirCorta(p.dir || p.titulo) + (p.loc ? ', ' + p.loc : '') }),
      el('span', { class: 'sm', text: [capPrecioTxt(p), p.estado === 'baja' ? 'baja ' + (capAprox(p) ? 'hacia el ' : 'el ') + dmy(p.baja) : 'publicada', capAse(p) ? aseName(capAse(p)) : ''].filter(Boolean).join(' · ') }), el('span', { class: 'sm warn', text: cap(hisLista(x.por)) + '.' })),
      el('button', { type: 'button', class: 'btn sm-btn', text: 'Es esta', onclick: function () { var n = gGet('cierres', c.id); if (n) traUne(n, gGet('captaciones', p.id) || p, false); toast('Unido: los datos, las fotos y la ubicación salen de ahí.'); fin(); } }));
  }
  function traVentana() {
    var box = el('div', { class: 'tra' }), ver = 40; function pinta() {
      var D = traMira().duda, U = traUnidas(); box.replaceChildren.apply(box, [
        D.length ? el('section', {}, el('h4', { text: 'Para elegir (' + D.length + ')' }), el('p', { class: 'sm', text: 'Puede ser la misma propiedad, pero algo no coincide.' }), D.slice(0, ver).map(function (x) { return el('div', { class: 'tra-g' }, traCie(x.c), x.L.map(function (y) { return traOpc(x.c, y, pinta); }), el('button', { type: 'button', class: 'linkbtn', text: x.L.length > 1 ? 'Ninguna es' : 'No es', onclick: function () { traNo(gGet('cierres', x.c.id) || x.c, x.L); pinta(); } })); })) : el('p', { class: 'sm', text: 'No queda ninguno para elegir.' }),
        U.length ? el('section', {}, el('h4', { text: 'Ya unidos (' + U.length + ')' }), U.slice(0, ver).map(function (c) { var p = capOf(c.tokko); return el('div', { class: 'tra-o' }, el('div', { class: 'tra-x' }, traCie(c), el('span', { class: 'sm', text: (c.uni.por ? 'Lo eligió ' + c.uni.por : 'Se unió solo') + ' el ' + dmy(c.uni.t) + (p ? ', con ' + dirCorta(p.dir || p.titulo) + (p.loc ? ', ' + p.loc : '') : '') + '.' })), el('button', { type: 'button', class: 'btn sm-btn', text: 'Deshacer', onclick: function () { traSuelta(gGet('cierres', c.id) || c); pinta(); } })); })) : null,
        Math.max(D.length, U.length) > ver ? el('button', { type: 'button', class: 'btn', text: 'Ver más', onclick: function () { ver += 60; pinta(); } }) : null].filter(Boolean));
    } pinta(); showModal('Cierres y sus captaciones', box, [el('button', { type: 'button', class: 'btn primary', text: 'Listo', onclick: function () { closeModal(true); gRenderView(); } })]);
  }
  renderCie = (function (o) { return function (box) {
    var r = o.apply(this, arguments); try {
      if (window.ASE_MODE || !canGestion()) return r; var n = traMira().duda.length, u = traUnidas().length; if (!n && !u) return r; var h = box.querySelector('.g-head'); if (!h) return r;
      h.after(el('div', { class: 'banner-lite tra-b' }, el('span', { text: n ? (n === 1 ? 'Hay 1 cierre que puede ser' : 'Hay ' + n + ' cierres que pueden ser') + ' de una captación nuestra.' : (u === 1 ? '1 cierre unido' : u + ' cierres unidos') + ' a su captación.' }), el('button', { type: 'button', class: 'btn sm-btn' + (n ? ' primary' : ''), text: n ? 'Elegir' : 'Ver', onclick: traVentana })));
    } catch (e) { console.error(e); } return r;
  }; })(renderCie);
  ofiItems = (function (o) { return function () {
    var L = o.apply(this, arguments); try { var n = canGestion() ? traMira().duda.length : 0; if (n) { L.push({ q: 'papeles', n: 1, t: n === 1 ? 'Un cierre para unir con su captación' : n + ' cierres para unir con su captación', s: 'Puede ser la misma propiedad, pero algo no coincide', btn: 'Elegir', fn: traVentana }); L.sort(function (a, b) { return b.n - a.n; }); } } catch (e) { console.error(e); } return L;
  }; })(ofiItems);
  /* en el cierre: con qué captación quedó unido, y cómo volver atrás */
  propSec = (function (o) { return function (d, set, isCie) {
    var s = o.apply(this, arguments); try {
      if (window.ASE_MODE || !isCie || !d.id) return s; var c = gGet('cierres', d.id), h = s.querySelector('.g-sec-h'), n = null; if (!c) return s;
      if (c.uni && c.tokko && c.tokko.id != null) n = el('div', { class: 'his-m' }, el('span', { class: 'sm', text: (c.uni.por ? 'Unido a su captación por ' + c.uni.por : 'Se unió solo a su captación') + ' el ' + dmy(c.uni.t) + '.' }), el('button', { type: 'button', class: 'btn sm-btn', text: 'Deshacer', onclick: function () { traSuelta(gGet('cierres', c.id) || c); toast('Listo: el cierre quedó sin captación.'); gFill(); } }));
      else if (!hisMatch(d) && traMira().duda.some(function (x) { return x.c.id === c.id; })) n = el('div', { class: 'his-m' }, el('span', { class: 'sm', text: 'Puede ser de una captación nuestra.' }), el('button', { type: 'button', class: 'btn sm-btn', text: 'Ver cuál', onclick: traVentana }));
      if (n) { if (h) h.after(n); else s.prepend(n); }
    } catch (e) { console.error(e); } return s;
  }; })(propSec);
