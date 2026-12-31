  /* ===================== Dónde está publicada cada propiedad =====================
     Los links los trae la tarea automática de la «Difusión» de Tokko (pubPasada_, en Portales.gs): quedan en publi/{tid}, y en la captación va el resumen (pb: n links, g cuántos
     de los tres grandes, e con error, a con una advertencia, p en proceso). La ventana los pide recién al abrirla. Desde ahí sale el informe inicial para el propietario: el mensaje con
     los links o un PDF en el que se tocan. infx.{tid}.ini es el día en que se lo mandó; ti y si, el texto y los próximos pasos que escribió el asesor. */
  var PUB_G = ['Zonaprop', 'Argenprop', 'Mercado Libre'], PUB_O = ['Clarín Inmuebles', 'Buscainmueble', 'Properati', 'MetroProp', 'Terrenos y Quintas', 'iCasas', 'Trovit', 'Mitula', 'Nuroa', 'Nestoria'], PUB_M = {}, PUB_SI = ['Te aviso de cada visita y te cuento qué dijeron.', 'Cada 15 días te mando un informe con las vistas, las consultas y las visitas.', 'Si querés cambiar algo del aviso, avisame y lo corregimos.'];
  function pubOrden(L) { return L.map(function (x, i) { var g = PUB_G.concat(PUB_O).indexOf(x.n); return [x, g < 0 ? 50 + i : g]; }).sort(function (a, b) { return a[1] - b[1]; }).map(function (x) { return x[0]; }); }
  function pubDoc(d) { var x = dbEx(d) ? d.data() || {} : {}, L = []; try { L = JSON.parse(x.j || '[]'); } catch (e) {} return { t: x.t || '', L: pubOrden(Array.isArray(L) ? L : []) }; }
  async function pubTrae(tid) { if (!PUB_M[tid]) PUB_M[tid] = pubDoc(await tfDb().collection('publi').doc(String(tid)).get()); return PUB_M[tid]; }
  /* lo que contesta el portal, sin mandar a nadie a Tokko: los datos se corrigen desde acá */
  function pubEr(t) { return String(t || '').replace(/\s+en Tokko\b/g, '').replace(/\b(\d+) (imagen|foto)\(e?s\)/g, function (_, n, q) { return n + ' ' + (n === '1' ? q : q === 'foto' ? 'fotos' : 'imágenes'); }).replace(/\by que el pin.{0,40}$/, function (x) { return /[.]$/.test(x) ? x : 'y el punto en el mapa.'; }); }
  /* que se mire ahora: la tarea lo ve en un minuto */
  function pubMira(tid) {
    return new Promise(function (listo) {
      var t0 = (PUB_M[tid] || {}).t || '', fin = null, no = null, T = setTimeout(function () { sale(null); }, 18e4); function sale(x) { if (fin) return; fin = 1; clearTimeout(T); if (no) try { no(); } catch (e) {} listo(x); }
      no = tfDb().collection('publi').doc(String(tid)).onSnapshot(function (d) { var x = pubDoc(d); if (x.t && x.t !== t0) { PUB_M[tid] = x; sale(x); } }, function () { sale(null); }); colaPon({ k: 'pub', id: 'tk' + tid }).then(function (si) { if (!si) sale(null); });
    });
  }
  function pubTx(p) { var b = p.pb; return !b ? '' : b.n ? 'En ' + b.n + (b.n === 1 ? ' portal' : ' portales') : 'Se está publicando'; }
  function pubBoton(aid, p) {
    var t = p.tid && p.estado !== 'baja' ? pubTx(p) : ''; if (!t) return null;
    return el('button', { type: 'button', class: 'pub-b', title: 'Ver el aviso en cada portal', onclick: function (ev) { ev.stopPropagation(); pubForm(aid, p); } }, icon('ext', 14), el('span', { text: t }), p.pb.e ? el('span', { class: 'w', text: p.pb.e === 1 ? 'uno no salió' : p.pb.e + ' no salieron' }) : null);
  }

  /* ----- lo que se le manda al propietario ----- */
  function pubMsg(d, L, x, todos) {
    var n = pri(d.due.n || ''), U = L.filter(function (l) { return l.u; }), A = todos ? U : U.filter(function (l) { return PUB_G.indexOf(l.n) >= 0; }), R = U.filter(function (l) { return A.indexOf(l) < 0; }).map(function (l) { return l.n; }); if (!A.length) { A = U; R = []; }
    return 'Hola' + (n ? ' ' + n : '') + ', ¿cómo estás? Tu propiedad de ' + d.dir + ' ya está publicada. Te paso ' + (A.length === 1 ? 'el link' : 'los links') + ' para que la veas:\n\n' + A.map(function (l) { return '*' + l.n + '*\n' + l.u; }).join('\n\n') + (R.length ? '\n\nTambién está en ' + hisLista(R) + '.' : '') + '\n\nSi ves algo para corregir, avisame. Cada 15 días te cuento cómo viene: cuánta gente la vio, quién consultó y qué dijeron en las visitas.';
  }
  async function pubPDF(d, x, q, L) {
    var p = d.p, F = []; for (var i = 1; i < 7; i++) { var u = fotosDe(p, i); if (u.length) F.push(u); }
    return infPDF(d, Object.assign({}, x, { __ini: 1, __pub: L.filter(function (l) { return l.u; }), sg: x.si || PUB_SI.join('\n'), nt: x.ti || '', no: [] }), q, F);
  }

  /* ----- la ventana ----- */
  function pubForm(aid, p, alProp) {
    var d = infDatos(aid, p), x = infX(aid, p.tid), q = piQuien(gGet('asesores', aid) || {}), host = el('div', { class: 'pub' }), M = window.ASE_MODE, manda = !!M && aseLive() && !rsvHay(p), vis = 1, movil = esMovil();   /* se lo manda el asesor: el propietario es su cliente */
    function acc() { var A = $('#modalActions'); A.replaceChildren.apply(A, Array.prototype.slice.call(arguments).filter(Boolean)); }
    function bt(t, fn, c, ic) { return el('button', { type: 'button', class: 'btn' + (c ? ' ' + c : ''), onclick: fn }, ic ? icon(ic, 17) : null, t); }
    function link(l, gr) { return el('a', { class: 'pub-l' + (gr ? ' g' : ''), href: l.u, target: '_blank', rel: 'noopener' }, el('b', { text: l.n }), l.s === 'a' ? el('span', { class: 'w', text: 'Con una observación' }) : gr ? el('span', { class: 'sm', text: l.f ? 'Desde el ' + dmy(l.f).slice(0, 5) : 'Ver el aviso' }) : null, icon('ext', gr ? 17 : 14)); }
    function pinta(R) {
      if (!vis) return; var L = R.L, U = L.filter(function (l) { return l.u; }), G = U.filter(function (l) { return PUB_G.indexOf(l.n) >= 0; }), O = U.filter(function (l) { return G.indexOf(l) < 0; }), E = L.filter(function (l) { return l.s === 'e'; }), NO = L.filter(function (l) { return l.s === 'n'; }), W = U.filter(function (l) { return l.s === 'a' && l.e; }), P = L.filter(function (l) { return !l.u && l.s === 'p'; });
      var fr = el('p', { class: 'pub-t' }, el('b', { text: U.length ? 'Está en ' + U.length + (U.length === 1 ? ' portal.' : ' portales.') : 'Todavía no aparece en ningún portal.' }), ' ' + (U.length ? 'Tocá uno para ver cómo quedó.' : 'Después de aprobarla tarda desde unos minutos hasta unas horas.'));
      var re = el('button', { type: 'button', class: 'linkbtn', text: 'Volver a mirar', onclick: function () { re.disabled = true; re.textContent = 'Mirando en los portales. Tarda un minuto.'; pubMira(p.tid).then(function (n) { if (!vis) return; if (n) { pinta(n); toast('Listo: están actualizados.'); } else { re.disabled = false; re.textContent = 'Volver a mirar'; toast('No hubo respuesta. Probá de nuevo en un rato.'); } }); } });
      host.replaceChildren.apply(host, [fr, G.length ? el('div', { class: 'pub-g' }, G.map(function (l) { return link(l, 1); })) : null, O.length ? el('div', { class: 'pub-o' }, O.map(function (l) { return link(l); })) : null,
        P.length ? el('p', { class: 'sm', text: 'Falta que salga en ' + hisLista(P.map(function (l) { return l.n; })) + '.' }) : null,
        E.length ? el('div', { class: 'pub-e' }, el('b', { text: E.length === 1 ? 'En uno no salió' : 'En ' + E.length + ' no salió' }), E.map(function (l) { return el('p', {}, el('b', { text: l.n + '. ' }), pubEr(l.e) || 'El portal no dijo por qué.'); }), M ? el('span', { class: 'sm', text: 'Si es un dato de la propiedad, corregilo en «Cambiar precio o datos».' }) : null) : null,
        W.length ? el('div', { class: 'pub-e a' }, el('b', { text: 'Para mejorar' }), W.map(function (l) { return el('p', {}, el('b', { text: l.n + '. ' }), pubEr(l.e)); })) : null, NO.length ? el('p', { class: 'sm', text: hisLista(NO.map(function (l) { return l.n; })) + (NO.length === 1 ? ' no recibe' : ' no reciben') + ' este tipo de propiedad.' }) : null,
        el('p', { class: 'sm pub-m' }, R.t ? 'Se miró ' + ago(R.t) + '. ' : '', re), p.url ? el('p', { class: 'sm' }, M ? 'La ficha con tus datos, para compartir: ' : 'La ficha con los datos del asesor: ', el('a', { href: p.url, target: '_blank', rel: 'noopener', text: 'abrirla' }), '.') : null].filter(Boolean));
      acc(U.length ? bt('Copiar los links', function () { copyText(U.map(function (l) { return l.n + ': ' + l.u; }).join('\n')); }) : null, U.length && manda ? bt(x.ini ? 'Mandárselo de nuevo al propietario' : 'Mandárselo al propietario', function () { duenio(R); }, 'primary', 'send') : bt('Listo', function () { closeModal(true); }, U.length ? '' : 'primary'));
      if (alProp && U.length && manda) { alProp = 0; duenio(R); }
    }
    /* el informe inicial: mensaje o PDF */
    function duenio(R) {
      var due = d.due, que = x.qi || 'm', todos = false, T = null, v = 0, cu = el('div', { class: 'pub-f' }), est = el('p', { class: 'sm', role: 'status', hidden: true }), nom = el('input', { type: 'text', value: due.n || '', placeholder: 'Nombre' }), tel = el('input', { type: 'tel', value: due.t || '', placeholder: 'Celular del propietario' }), ta = el('textarea', { rows: 12, 'aria-label': 'Mensaje' }), ac = el('textarea', { rows: 3, 'aria-label': 'Mensaje que lo acompaña' }), U = R.L.filter(function (l) { return l.u; });
      function arma() { d.due = due; ta.value = pubMsg(d, R.L, x, todos); var n = pri(nom.value); ac.value = 'Hola' + (n ? ' ' + n : '') + ', ¿cómo estás? Tu propiedad de ' + d.dir + ' ya está publicada. Te paso el informe con los links de todos los portales: tocás cada uno y ves el aviso.'; }
      function guarda() { if (tel.value.trim() !== (due.t || '') || nom.value.trim() !== (due.n || '')) { due = { n: nom.value.trim(), t: tel.value.trim(), m: due.m || '' }; diaPon(aid, 'due', p.tid, due); } } nom.addEventListener('change', function () { guarda(); arma(); }); tel.addEventListener('change', guarda);
      function dice(t) { est.hidden = !t; est.textContent = t || ''; } function pon(f) { Object.assign(x, f); infXPon(aid, p.tid, f); }
      function listo(k) { guarda(); pon({ ini: todayStr(), qi: k }); var antes = (diaDe(aid).inf || {})[p.tid] || null; diaPon(aid, 'inf', p.tid, { f: todayStr(), q: 'i' }); vis = 0; closeModal(true); undoToast('Anotado: le mandaste los links. En 15 días te recuerdo el próximo informe.', function () { pon({ ini: '' }); diaPon(aid, 'inf', p.tid, antes); diaRepinta(); }); diaRepinta(); }
      function chat(k, tx) { return el('a', { class: 'btn primary', href: '#', target: '_blank', rel: 'noopener', onclick: function (ev) { guarda(); ev.currentTarget.setAttribute('href', waLink(tel.value, tx()) || 'https://wa.me/?text=' + encodeURIComponent(tx())); setTimeout(function () { listo(k); }, 50); } }, icon('chat', 17), k === 'm' ? 'Mandar por WhatsApp' : 'Abrir el chat'); }
      var vo = bt('Volver', function () { v++; pinta(R); }, 'ghost');
      function vMsg() { var ck = el('input', { type: 'checkbox', checked: todos || null }); ck.addEventListener('change', function () { todos = ck.checked; arma(); }); cu.replaceChildren(fld('Mensaje', ta), U.length > 3 ? el('label', { class: 'check' }, ck, 'Poner los links de los ' + U.length + ' portales') : ''); acc(vo, bt('Copiar', function () { copyText(ta.value); listo('m'); }), chat('m', function () { return ta.value; })); }
      function vPdf() {
        var bl = null, nm = 'Publicación ' + d.dir, si = el('textarea', { rows: 4, maxlength: 600 }), ti = el('textarea', { rows: 2, maxlength: 400, placeholder: 'Algo tuyo para el propietario, si querés' }), pv = el('p', { class: 'sm', role: 'status', text: 'Armando el PDF…' }); si.value = x.si || PUB_SI.join('\n'); ti.value = x.ti || '';
        si.addEventListener('change', function () { pon({ si: si.value.trim() === PUB_SI.join('\n') ? '' : si.value.trim() }); hace(); }); ti.addEventListener('change', function () { pon({ ti: ti.value.trim() }); hace(); });
        function hace() { clearTimeout(T); bl = null; pv.textContent = 'Armando el PDF…'; T = setTimeout(async function () { var n = ++v; try { var b = await pubPDF(d, x, q, R.L); if (n !== v || !vis) return; bl = b; pv.replaceChildren('Listo. ', el('button', { type: 'button', class: 'linkbtn', text: 'Verlo', onclick: function () { var u = URL.createObjectURL(bl); window.open(u, '_blank'); setTimeout(function () { URL.revokeObjectURL(u); }, 6e4); } })); } catch (e) { console.error(e); if (n === v) pv.textContent = 'No se pudo armar el PDF. Revisá la conexión.'; } }, 200); }
        function ya(fn) { return function () { if (!bl) { toast('Esperá un segundo: se está armando el PDF.'); return; } fn(); }; }
        cu.replaceChildren(pv, preg('Qué sigue, un paso por renglón', si), fld('Una nota tuya', ti), fld('Mensaje que lo acompaña', ac), est); dice('');
        if (movil) acc(vo, bt('Descargar', ya(function () { saveFile(nm + '.pdf', bl); })), bt('Compartir', ya(function () { piManda(bl, nm, ac.value).then(function (r) { if (r === 'si') listo('p'); else if (r === 'baja') dice('El PDF quedó en tus descargas y el mensaje, copiado.'); }); }), 'primary', 'share'));
        else acc(vo, bt('Descargar', ya(function () { saveFile(nm + '.pdf', bl); dice('Quedó en Descargas. Abrí el chat y arrastralo.'); })), chat('p', function () { return ac.value; })); hace();
      }
      function va() { v++; if (que === 'm') vMsg(); else vPdf(); }
      arma(); host.replaceChildren(el('div', { class: 'field' }, relChips([['m', 'Mensaje con los links'], ['p', 'PDF']], function () { return que; }, function (k) { que = k; va(); }), el('div', { class: 'grid' }, fld('Propietario', nom), fld('Celular', tel)), cu)); va();
    }
    host.replaceChildren(el('p', { class: 'hint', text: 'Buscando los avisos…' })); showModal(dirCorta(p.dir || p.titulo || ''), host, [bt('Listo', function () { closeModal(true); })]); $('#modal').addEventListener('close', function () { vis = 0; }, { once: true });
    pubTrae(p.tid).then(pinta, function (e) { console.error('Avisos en los portales', e); if (vis) host.replaceChildren(el('p', { class: 'hint', text: 'No se pudieron traer. Revisá la conexión y probá de nuevo.' })); });
  }

  /* ----- en la tarjeta y en la lista de la oficina ----- */
  cptTags = (function (o) { return function (k) { var n = o.apply(this, arguments), t = cptQuieta(k); if (!t) return n; n = n || el('div', { class: 'cpt-t' }); n.prepend(el('span', { class: 'tag warn cpt-q' }, icon('clock', 12), t)); return n; }; })(cptTags);
  /* hace mucho que no pasa nada: un aviso chico, sin retar. En alquiler, antes que en venta. Las visitas se cuentan solo si el asesor las anota */
  function cptQuieta(k) {
    var c = k.c, o = c.o, al = !c.v; if (k.rv || !c.listo || k.nue.length || k.prox) return ''; var hoy = todayStr(), a60 = addDaysStr(hoy, -60), sc = c.sinC >= (al ? 10 : 21) ? c.sinC : 0, V = c.H.map(function (h) { return h.fecha; }).sort().pop(), sv = V ? haceD(V) : o.dias;
    var anota = c.H.length > 0 || G.actividad.some(function (v) { return v.tipo === 'visita' && v.ase === k.aid && v.fecha >= a60 && v.fecha <= hoy; }); if (!anota || sv < (al ? 15 : 30)) sv = 0; if (!sc && !sv) return '';
    return sc && sv ? autN(Math.min(sc, sv)) + ' sin consultas ni visitas' : sc ? autN(sc) + ' sin consultas' : autN(sv) + ' sin visitas';
  }
  cptCorto = (function (o) { return function (k) { var n = o.apply(this, arguments), t = cptQuieta(k); if (t) n.append(el('span', { class: 'q' }, icon('clock', 13), t)); return n; }; })(cptCorto);
  capTarjeta = (function (o) { return function (p) { var n = o.apply(this, arguments); try { var b = pubBoton(window.ASE_MODE.asesorId, p), s = n.querySelector('.cpt-n > .sm'); if (b && s) s.after(b); } catch (e) { console.error('Portales', e); } return n; }; })(capTarjeta);
  capRow = (function (o) { return function (p) { var n = o.apply(this, arguments); try { if (!window.ASE_MODE && n && n.classList && n.classList.contains('cap-f') && p.pb) { var c = n.querySelector('.cap-co'), b = pubBoton(capAse(p) || '', p); if (c && b) c.append(b); }
    /* en la ficha del asesor los renglones son otros */
    else if (!window.ASE_MODE && n && n.querySelector && p.pb && p.estado !== 'baja') { var g = n.querySelector('.g-cap-main'), ac = n.querySelector('.cap-ac'), b2 = g && pubBoton(capAse(p) || '', p); if (b2) { if (ac && ac.parentNode === g) ac.before(b2); else g.append(b2); } } } catch (e) { console.error('Portales', e); } return n; }; })(capRow);
  cptMas = (function (o) { return function (k) { var L = o.apply(this, arguments); if (k.p.pb && k.p.tid) L.unshift({ label: 'Dónde está publicada', fn: function () { pubForm(k.aid, k.p); } }); return L; }; })(cptMas);

  /* ----- en Inicio: apenas sale en los portales, mandarle los links al propietario ----- */
  diaItems = (function (o) { return function (a) {
    var L = o.apply(this, arguments), n = 0; try { if (aseLive()) aseCapList(a).forEach(function (p) {
      var b = p.pb, f; if (n > 2 || !b || !(b.g > 1) || p.estado === 'baja' || rsvHay(p) || rsvPend(p) || empDe(p.tid)) return; f = estDe(p).dias; if (f > 12 || infX(a.id, p.tid).ini || infUlt(a.id, p.tid)) return; n++;   /* las de un emprendimiento van juntas, por su lista */
      L.push({ n: 80, ico: 'send', tono: 'o', t: 'Ya se publicó ' + dirCorta(p.dir || p.titulo || ''), s: 'Está en ' + b.n + ' portales. Mandale los links al propietario: el mensaje ya está escrito.', btn: 'Mandar', fn: function () { pubForm(a.id, p, 1); } });
    }); } catch (e) { console.error('Portales en Inicio', e); } return L;
  }; })(diaItems);
