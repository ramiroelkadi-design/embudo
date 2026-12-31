
  /* ===================== La cotización de las operaciones en pesos =====================
     Mientras Coldwell no pasa la definitiva, cada reserva vigente y cada cierre en pesos se cuenta con el dólar mayorista del día, a la venta: el mismo tipo de dólar que pasó en noviembre (2/11) y en diciembre (1/12) de 2026.
       tasbase/mercado.may   { v, f, t }: lo trae la tarea automática (merMay_, en Mercado.gs); si tiene más de doce horas, lo busca el navegador
     El valor de hoy se pone al leer (cotPone), sin escribir nada: queda guardado recién cuando alguien cambia algo de esa operación. gConf.cot también es el de hoy; el de Ajustes queda en cotAj, por si un día no hay ninguno.
     Una definitiva (cotOk) no se mueve más. Se carga en un cierre y se ofrece para todo su mes; los que se carguen después en ese mes ya la traen. Los cierres de antes de COT_DESDE vinieron de la planilla de liquidaciones,
     con la que usó la oficina: tampoco se mueven. Los gastos y las cuentas del asesor siguen con cotDia() (29_mercado.js), que es el oficial. */
  var COP = { v: 0, f: '', p: 0 }, COT_DESDE = '2026-12-01';
  function cotOpe() {
    var L = [merJ('may')]; try { L.push(JSON.parse(lsGet('juntos-may') || 'null')); } catch (e) {}
    return L.filter(function (x) { return x && +x.v > 0 && /^\d{4}-\d{2}-\d{2}$/.test(x.f || ''); }).sort(function (a, b) { return a.f + (a.t || '') < b.f + (b.t || '') ? 1 : -1; })[0] || null;
  }
  function cotTraeOpe() {
    var s = cotOpe(); if (document.hidden || Date.now() - COP.p < 36e5 || (s && s.t && Date.now() - new Date(s.t).getTime() < 12 * 36e5)) return; COP.p = Date.now();
    fetch('https://dolarapi.com/v1/dolares/mayorista').then(function (r) { return r.ok ? r.json() : null; }).then(function (x) { if (!x || !(+x.venta > 0)) return; lsSet('juntos-may', JSON.stringify({ v: +x.venta, f: dayStr(new Date(x.fechaActualizacion || Date.now())), t: new Date().toISOString() })); cotLlego(); }, function () {});
  }
  function cotConf() { if (!COP.v) return; if (+gConf.cot !== COP.v) gConf.cotAj = gConf.cot; gConf.cot = COP.v; }
  function cotLlego() {
    var h = cotOpe(); if (!h || (+h.v === COP.v && h.f === COP.f)) return; COP.v = +h.v; COP.f = h.f; lsSet('juntos-may', JSON.stringify({ v: COP.v, f: COP.f, t: h.t || '' })); cotConf(); G.cierres.forEach(cotPone); G.reservas.forEach(cotPone); window.__dv = (window.__dv || 0) + 1; gRefreshS();
  }
  gStart = (function (o) { return function (db) { var g = db && !window.ASE_MODE ? cotOpe() : null; if (g) { COP.v = +g.v; COP.f = g.f; }   /* la última que se vio en esta computadora, para no arrancar con otra */
    var r = o.apply(this, arguments); if (db && !window.ASE_MODE) { MER.fs.push(cotLlego); setTimeout(function () { try { merArranca(); cotLlego(); } catch (e) { console.error('Cotización', e); } }, 1500); setTimeout(cotTraeOpe, 9000); setInterval(cotTraeOpe, 20 * 6e4); } return r; }; })(gStart);

  function cotCie(x) { return 'moneda' in x || 'direccion' in x; }
  function cotFija(x) { return !!x.cotOk || (cotCie(x) && !!x.fecha && String(x.fecha) < COT_DESDE); }
  function cotMueve(x) { return (cotCie(x) ? x.moneda : x.precioMon) === '$' && !cotFija(x) && (cotCie(x) || !x.estado || rActive(x)); }
  cotProv = function (x, mon) { return mon === '$' && !cotFija(x); };
  function cotUsd(x, v) { function r(n) { return Math.round(n * 100) / 100; } return { brutoUSD: r((+x.bruto || 0) / v), netoUSD: r((+x.neto || 0) / v), facturadoUSD: r((+x.facturadoUSD || 0) * (+x.cot || v) / v) }; }
  function cotPone(x) { if (!COP.v || !cotMueve(x)) return x; if (cotCie(x) && x.bruto != null) Object.assign(x, cotUsd(x, COP.v)); x.cot = COP.v; return x; }
  gUpd = (function (o) { return function (n, id, f) {
    if ((n === 'cierres' || n === 'reservas') && f && !('cot' in f) && COP.v && !window.ASE_MODE) { var x = gGet(n, id), y = n === 'cierres' && x ? Object.assign({}, x, f) : null, m = y ? String(y.fecha || '').slice(0, 7) : '';
      /* se confirma una precarga, o cambia de mes: si ese mes ya tiene la definitiva, la toma */
      var dv = y && y.moneda === '$' && !y.cotOk && !y.borrador && m >= COT_DESDE.slice(0, 7) && (x.borrador || String(x.fecha || '').slice(0, 7) !== m) ? cotDelMes(m, id) : 0;
      if (dv) f = Object.assign({}, f, cotUsd(y, dv), cotDef(dv)); else if (x && cotMueve(x)) f = Object.assign({ cot: COP.v }, n === 'cierres' && x.bruto != null ? cotUsd(x, COP.v) : null, f); } return o.call(this, n, id, f);
  }; })(gUpd);

  /* ----- la definitiva: una por mes ----- */
  function cotDef(v) { return { cot: v, cotOk: true, cotOkPor: meName() || '', cotOkT: todayStr() }; }
  function cotDelMes(m, sin) { var c = G.cierres.filter(function (x) { return x.id !== sin && x.moneda === '$' && x.cotOk && +x.cot > 0 && String(x.fecha || '').slice(0, 7) === m; }).sort(function (a, b) { return String(a.cotOkT || '') < String(b.cotOkT || '') ? 1 : -1; })[0]; return c ? +c.cot : 0; }
  function cotMesTx(m) { return MESES[+m.slice(5, 7) - 1].toLowerCase(); }
  async function cotAlMes(id) {
    var c = gGet('cierres', id), m = c && c.cotOk ? String(c.fecha || '').slice(0, 7) : ''; if (!m) return; var v = +c.cot, L = G.cierres.filter(function (x) { return x.id !== id && x.moneda === '$' && String(x.fecha || '').slice(0, 7) === m && !cotFija(x); }), n = L.length; if (!n) return;
    if (!(await confirmBox('¿La misma para todo ' + cotMesTx(m) + '?', 'Coldwell pasa una por mes. ' + (n === 1 ? 'Hay otro cierre' : 'Hay otros ' + n + ' cierres') + ' en pesos de ' + cotMesTx(m) + ' con la provisoria: ' + hisLista(L.map(function (x) { return dirCorta(x.direccion || '') || 'sin dirección'; })) + '.', n === 1 ? 'Sí, ponerla' : 'Sí, en los ' + n, false))) return;
    var antes = L.map(function (x) { return x.id; }); gHold(function () { L.forEach(function (x) { gUpd('cierres', x.id, Object.assign(cotUsd(x, v), cotDef(v))); }); });
    toast('Listo: ' + cotMesTx(m) + ' quedó con ' + fmtN(v, 2) + '.', { action: { label: 'Deshacer', fn: function () { gHold(function () { antes.forEach(function (i) { gUpd('cierres', i, { cot: COP.v || v, cotOk: false, cotOkPor: '', cotOkT: '' }); }); }); } } });
  }
  /* un cierre nuevo en un mes que ya tiene la definitiva la trae puesta */
  function cotNuevo() {
    var g = gOpen, d = g && g.t === 'cie' && !g.id && !window.ASE_MODE ? g.draft : null; if (!d) return; var m = String(d.fecha || '').slice(0, 7), v = d.moneda === '$' && m >= COT_DESDE.slice(0, 7) ? cotDelMes(m) : 0;
    var r = d.reservaId && !g.cotR ? gGet('reservas', d.reservaId) : null; if (r) { g.cotR = 1; if (r.cotOk && +r.cot > 0) Object.assign(d, { cot: +r.cot, cotOk: true, cotOkPor: r.cotOkPor || '', cotOkT: r.cotOkT || '' }); }
    if (g.cotM && g.cotM !== m) { g.cotM = ''; Object.assign(d, { cot: COP.v || +gConf.cot, cotOk: false, cotOkPor: '', cotOkT: '' }); } if (v && !d.cotOk && g.cotNo !== m) { g.cotM = m; Object.assign(d, cotDef(v)); } else if (!d.cotOk && COP.v && d.moneda === '$') d.cot = COP.v;
  }
  gFill = (function (o) { return function () { try { cotNuevo(); } catch (e) { console.error('Cotización', e); } return o.apply(this, arguments); }; })(gFill);

  /* ----- el campo, en la reserva y en el cierre ----- */
  cotFld = function (d, set, label, hint, ph) {
    var cie = cotCie(d), m = cie ? String(d.fecha || '').slice(0, 7) : '', box = el('div', { class: 'g-cot' }), viejo = !d.cotOk && cotFija(d);
    function campo(val, a) { return inNum(val, function (f) { if (!(+f.v > 0)) { gFill(); return; } set(Object.assign(cie && d.calc === 'excel' && d.bruto != null ? cotUsd(d, f.v) : {}, viejo ? { cot: f.v } : cotDef(f.v))); if (cie && d.id && !viejo) cotAlMes(d.id); }, 'v', Object.assign({ 'aria-label': 'Cotización definitiva de Coldwell' }, a || {})); }
    function hoy() {
      box.replaceChildren(el('b', { class: 'cot-h', text: '$ ' + fmtN(COP.v, COP.v % 1 ? 2 : 0) }), el('span', { class: 'sm', text: 'Provisoria: dólar mayorista del ' + dmy(COP.f).slice(0, 5) + '. Se actualiza sola todos los días.' }),
        el('button', { type: 'button', class: 'linkbtn', text: 'Cargar la definitiva de Coldwell', onclick: function () { var i = campo(null, { placeholder: 'Ej.: 1.616' }); box.replaceChildren(i, el('span', { class: 'sm', text: 'Al cargarla queda fija.' }), el('button', { type: 'button', class: 'linkbtn', text: 'Cancelar', onclick: hoy })); i.focus(); } }));
    }
    if (d.cotOk || viejo) box.append(campo(d.cot), el('span', { class: 'sm ok-t', text: viejo ? 'La que usó la oficina para liquidar.' : 'Definitiva' + (gOpen && gOpen.cotM && gOpen.cotM === m ? ': la misma de los otros cierres de ' + cotMesTx(m) : (d.cotOkPor ? ', cargada por ' + d.cotOkPor : '') + (d.cotOkT ? ' el ' + dmy(d.cotOkT) : '')) + '.' }),
      viejo ? '' : el('button', { type: 'button', class: 'linkbtn', text: 'Volver a la de cada día', onclick: function () { if (gOpen) { gOpen.cotM = ''; gOpen.cotNo = m; } set({ cot: COP.v || +gConf.cot, cotOk: false, cotOkPor: '', cotOkT: '' }); } }));
    else if (COP.v) hoy(); else box.append(inNum(d.cot, set, 'cot', ph ? { placeholder: ph } : null), el('span', { class: 'sm', text: 'Provisoria: sirve de referencia hasta que Coldwell pase la del mes.' }));
    var n = el('div', { class: 'field cot-f' }, el('span', { text: label }), box, hint ? el('span', { class: 'sm', text: hint }) : null);   /* no es un label: tocar el texto apretaría el botón */
    n._re = function () { return cotFld(d, set, label, hint, ph); }; return n;
  };
  /* en un cierre nuevo, cambiar la fecha puede cambiar de mes: se rehace solo este campo, para no sacarle el cursor de la fecha */
  gSetter = (function (o) { return function (n, after) {
    return o.call(this, n, n !== 'cierres' ? after : function (f) { if (after) after(f); if (!gOpen || gOpen.id || gOpen.t !== 'cie' || !('fecha' in f)) return; cotNuevo(); var b = document.querySelector('#gp .cot-f'); if (b && b._re) b.replaceWith(b._re()); updCalcBox(); });
  }; })(gSetter);
