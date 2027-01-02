
  /* ===================== Comparables con un dato para confirmar =====================
     Los cierres los carga cada oficina de la red, y a veces un dato no cierra (Blue.gs lo marca, venDuda lo dice). El asesor decide: al sumarla ve qué es, puede corregirlo ahí mismo o preguntarle a
     quien la vendió. Si la suma como está, queda marcada en la tasación hasta que lo confirme. El aviso es para adentro: nunca sale en el informe. */
  function tbuRevisa(t, c) {
    var v = c.ven || {}, du = String(v.du || ''), al = tasAlq(gGet('tasaciones', t.id) || t), mt = /[sam]/.test(du), pr = /[mp]/.test(du), m0 = +v.h || 0, p0 = +v.p || 0, co = venContacto(v.te, v), av = el('p', { class: 'sm warn', role: 'status', hidden: true });
    function num(x, l) { var i = el('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', value: x ? fmtN(x, x % 1 ? 1 : 0) : '', 'aria-label': l }); return i; } var im = num(m0, 'm²'), ip = num(p0, 'Precio'); fmtMiles(ip); im.addEventListener('input', function () { av.hidden = true; });
    var cu = el('div', { class: 'field rv' }, el('p', {}, el('b', { text: compNom(c) }), v.as || v.of ? el('span', { class: 'sm', text: ' · ' + [v.as, c.publica].filter(Boolean).join(', ') }) : null), venDuda(v).map(function (x) { return el('p', { class: 'ven-du' }, icon('alert', 16), el('span', { text: x })); }),
      el('div', { class: 'grid' }, mt ? fld('m²', im, v.h ? null : 'Hacen falta para comparar.') : null, pr ? fld((al ? 'Se alquiló en, ' : 'Cerró en, ') + c.mon, ip) : null), el('p', { class: 'sm' }, co ? ['Si no estás seguro, preguntale antes a quien la ' + (al ? 'alquiló' : 'vendió') + '. ', co] : 'Si no estás seguro, preguntale antes a la oficina que la ' + (al ? 'alquiló' : 'vendió') + '.'), av);
    function suma() {
      var m = mt ? numIn(im.value) || 0 : m0, p = pr ? numIn(ip.value) || 0 : p0, x, toco; if (!m || !p) { av.hidden = false; av.textContent = m ? 'Falta el precio.' : 'Faltan los metros: sin eso no se puede comparar.'; (m ? ip : im).focus(); return; }
      toco = mt && Math.abs(m - m0) > 0.5 || pr && Math.abs(p - p0) > 1; x = tbuSinVen(c); x.m2c = m; x.precio = p; if (toco) delete x.duda; delete x.duM;
      closeModal(true); tasAdd(gGet('tasaciones', t.id) || t, [x]); toast(toco ? 'Sumada, con el dato corregido.' : 'Sumada. Queda marcada hasta que confirmes ese dato.');
    }
    showModal('Mirá este dato antes de sumarla', cu, [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Sumarla', onclick: suma })]);
  }
  /* si le cambian los metros o el precio, ya está: alguien lo revisó */
  tasUpdComp = (function (o) { return function (t, id, f) {
    var c = ((gGet('tasaciones', t.id) || t).comps || []).filter(function (x) { return x.id === id; })[0]; if (c && c.duda && f && ['m2c', 'm2t', 'precio'].some(function (k) { return f[k] !== undefined && (+f[k] || 0) !== (+c[k] || 0); })) f = Object.assign({}, f, { duda: '' }); return o.call(this, t, id, f);
  }; })(tasUpdComp);
  function dudas(t) { return (t.comps || []).filter(function (c) { return c.duda; }); }
  /* en la tabla de los elegidos: qué es, y cómo darlo por confirmado */
  tasComp = (function (o) { return function (t) {
    var r = o.apply(this, arguments); try { var y = gGet('tasaciones', t.id) || t, F = document.querySelectorAll('#gpBody .tas-tbl tbody tr'); (y.comps || []).forEach(function (c, i) {
      var n = c.duda && F[i] && F[i].querySelector('.tas-cn'); if (!n || n.querySelector('.ven-du')) return; n.append(el('span', { class: 'sm ven-du' }, icon('alert', 15), el('span', {}, el('b', { text: 'Para confirmar: ' }), venBaja(c.duda) + ' ', el('button', { type: 'button', class: 'linkbtn', text: 'Ya lo confirmé', onclick: function () { tasUpdComp(y, c.id, { duda: '' }); gFill(); } }))));
    }); } catch (e) { console.error('Para confirmar', e); } return r;
  }; })(tasComp);
  /* y en el resultado, antes de armar el informe */
  tasRes = (function (o) { return function (t) {
    var r = o.apply(this, arguments); try { var y = gGet('tasaciones', t.id) || t, L = dudas(y).filter(function (c) { return c.incl !== false; }), k = L.length && document.querySelector('#gpBody .g-pane .kpis'); if (k) k.after(el('div', { class: 'banner-lite ted-n' }, el('span', {}, (L.length === 1 ? 'Un comparable tiene' : L.length + ' comparables tienen') + ' un dato para confirmar: ' + L.map(compNom).slice(0, 3).join(', ') + (L.length > 3 ? ' y ' + (L.length - 3) + ' más' : '') + '. Cuenta' + (L.length === 1 ? '' : 'n') + ' en el valor. ', el('button', { type: 'button', class: 'linkbtn', text: L.length === 1 ? 'Verlo' : 'Verlos', onclick: function () { gOpen.tab = 'comp'; gFill(); setTimeout(function () { tbuIr('.tas-tbl'); }, 60); } })))); } catch (e) { console.error('Para confirmar', e); } return r;
  }; })(tasRes);
