  /* ===================== Los datos de los asesores, desde la planilla de la oficina =====================
     Se elige el Excel, se toma la primera hoja con nombre y documento, se compara con cada perfil y se muestra solo lo que falta o es distinto.
     Lo que falta viene tildado; lo distinto lo decide quien carga. Nada cambia hasta tocar «Cargar». */
  var APL = [['ingreso', 'Ingreso', /^(aniversario|ingreso|fecha de (alta|ingreso))/, 'fe'], ['contrato', 'Último contrato', /contrato/, 'fe'], ['nacimiento', 'Cumpleaños', /nacimiento|^cumple/, 'na'], ['dni', 'DNI', /^(d\.? ?n\.? ?i|documento)/, 'dn'], ['cuit', 'CUIT', /^c\.? ?u\.? ?i\.? ?[tl]/, 'cu'], ['iva', 'IVA', /impositiva|\biva\b/, 'iv'],
    ['tel', 'Teléfono', /^(celular|cel\b|movil)/, 'te'], ['mail', 'Mail', /^(e-?mail|mail|correo)$/, 'ma'], ['mailPers', 'Mail personal', /(mail|correo) personal/, 'ma'], ['domicilio', 'Domicilio', /^(domicilio|direccion)/, ''], ['cp', 'Código postal', /^(c\.? ?p\b|codigo postal)/, ''], ['locDom', 'Localidad', /^localidad/, ''], ['instagram', 'Instagram', /^instagram/, 'ig'], ['profesion', 'Profesión', /^profesion/, '']];
  /* al pasar a Coldwell todos firmaron de nuevo: un contrato anterior a esa fecha quedó viejo en la planilla y no se toma */
  var APL_CB = '2026-08-24';
  function aplDig(x) { return String(x || '').replace(/\D/g, ''); }
  /* el último número del CUIT sale de los otros diez */
  function cuitVale(c) { c = aplDig(c); if (c.length !== 11) return false; var v = 11 - [5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce(function (t, p, i) { return t + p * +c.charAt(i); }, 0) % 11; return (v === 11 ? 0 : v === 10 ? 9 : v) === +c.charAt(10); }
  /* las hojas de un .xlsx en el orden en que se ven, sin las ocultas */
  async function xlsxHojas(buf) {
    var F = await zipLee(buf), T = new TextDecoder(), P = new DOMParser(), xml = function (k) { return P.parseFromString(T.decode(F[k]), 'text/xml'); }, tag1 = function (x, t) { return [].slice.call(x.getElementsByTagName(t)); };
    var S = F['xl/sharedStrings.xml'] ? tag1(xml('xl/sharedStrings.xml'), 'si').map(function (x) { return tag1(x, 't').filter(function (t) { return t.parentNode.nodeName !== 'rPh'; }).map(function (t) { return t.textContent; }).join(''); }) : [], R = {};
    tag1(xml('xl/_rels/workbook.xml.rels'), 'Relationship').forEach(function (r) { R[r.getAttribute('Id')] = r.getAttribute('Target').replace(/^\/?(xl\/)?/, 'xl/'); });
    return tag1(xml('xl/workbook.xml'), 'sheet').filter(function (s) { return !/hidden/i.test(s.getAttribute('state') || '') && F[R[s.getAttribute('r:id')]]; }).map(function (s) {
      return { n: s.getAttribute('name') || '', R: tag1(xml(R[s.getAttribute('r:id')]), 'row').map(function (r) {
        var o = []; tag1(r, 'c').forEach(function (c) { var L = (/^[A-Z]+/.exec(c.getAttribute('r') || '') || [''])[0], j = 0, i; for (i = 0; i < L.length; i++) j = j * 26 + L.charCodeAt(i) - 64; j = L ? j - 1 : o.length; var t = c.getAttribute('t'), v = c.getElementsByTagName(t === 'inlineStr' ? 't' : 'v')[0], x = v ? v.textContent : ''; o[j] = t === 's' ? S[+x] || '' : t === 'e' ? '' : /^-?\d+(\.\d+)?E\+?\d+$/i.test(x) ? String(Math.round(+x)) : x; });
        for (var q = 0; q < o.length; q++) if (o[q] == null) o[q] = ''; return o; }) };
    });
  }
  function aplVal(f, x) {
    x = String(x == null ? '' : x).replace(/\s+/g, ' ').trim(); if (!x || /^[-–—.\/]+$/.test(x)) return ''; var d = aplDig(x), y = new Date().getFullYear(), i;
    if (f === 'fe' || f === 'na') { i = /^\d{4,5}(\.\d+)?$/.test(x) ? new Date(Date.UTC(1899, 11, 30) + Math.floor(+x) * 864e5).toISOString().slice(0, 10) : (window.__fechaParse && window.__fechaParse(x)) || ''; return i && +i.slice(0, 4) >= 1920 && +i.slice(0, 4) <= (f === 'na' ? y - 16 : y + 1) ? i : ''; } /* un cumpleaños sin el año queda con el año en curso: ese no se toma */
    if (f === 'dn') return d.length === 7 || d.length === 8 ? dniFmt(d) : ''; if (f === 'cu') return d.length === 11 ? cuitFmt(d) : '';
    if (f === 'iv') { x = norm(x); return /monotrib/.test(x) ? 'mono' : /^resp.* inscri|^ri$/.test(x) ? 'ri' : ''; }
    if (f === 'te') { d = d.replace(/^549?(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, ''); return d.length === 10 && d.slice(0, 2) === '11' ? '11 ' + d.slice(2, 6) + '-' + d.slice(6) : d.length >= 8 ? x : ''; }
    if (f === 'ma') { x = x.toLowerCase().replace(/ /g, ''); return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(x) ? x : ''; }
    if (f === 'ig') return x.replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[\/?].*$/, '').replace(/ /g, '').toLowerCase();
    return x;
  }
  function aplLee(H) {
    for (var h = 0; h < H.length; h++) for (var R = H[h].R, i = 0; i < Math.min(R.length, 10); i++) {
      var M = {}, N = {}; R[i].forEach(function (c, j) { c = norm(c); if (!c || c.length > 40) return; if (/^nombres?$/.test(c)) { if (N.n == null) N.n = j; } else if (/^apellidos?$/.test(c)) { if (N.a == null) N.a = j; } else if (/^(nombre y apellido|apellido y nombre|asesor|agente)$/.test(c)) { if (N.n == null) N.n = j; } else APL.some(function (a) { return M[a[0]] == null && a[2].test(c) && ((M[a[0]] = j), true); }); });
      if (N.n == null || (M.dni == null && M.cuit == null && M.mail == null) || Object.keys(M).length < 3) continue;
      return { hoja: H[h].n, G: R.slice(i + 1).map(function (r) {
        var de = function (j) { return j == null ? '' : String(r[j] == null ? '' : r[j]).replace(/\s+/g, ' ').trim(); }, g = { nom: de(N.n), ape: de(N.a), v: {} };
        APL.forEach(function (a) { g.v[a[0]] = aplVal(a[3], de(M[a[0]])); }); var m = /\s*\(([A-Z]?\d{4}[A-Z]{0,3})\)/i.exec(g.v.domicilio); if (m) { g.v.cp = g.v.cp || m[1].toUpperCase(); g.v.domicilio = g.v.domicilio.replace(m[0], '').trim(); }
        if (g.v.locDom && norm(g.v.domicilio).slice(-norm(g.v.locDom).length - 1) === ' ' + norm(g.v.locDom)) g.v.domicilio = g.v.domicilio.slice(0, -g.v.locDom.length).replace(/[\s,]+$/, ''); return g;
      }).filter(function (g) { return g.nom && !/^\d+$/.test(g.nom) && (g.ape || g.nom.indexOf(' ') > 0); }) };
    }
    return null;
  }
  /* de quién es cada renglón: por CUIT, por DNI, por el mail de la oficina o por el nombre; si hay duda, no se elige */
  function aplQuien(g) {
    var uno = function (t) { var L = G.asesores.filter(t); return L.length === 1 ? L[0] : null; }, W = norm(g.nom + ' ' + g.ape).split(' '), ap = norm(g.ape).split(' '), n1 = norm(g.nom).split(' ');
    var nom = function (a) { return norm(aseFull(a)).split(' ').some(function (x) { return x.length > 2 && W.indexOf(x) >= 0; }); }; /* un número igual no alcanza: algo del nombre tiene que coincidir */
    return (g.v.cuit && uno(function (a) { return aplDig(a.cuit) === aplDig(g.v.cuit) && nom(a); })) || (g.v.dni && uno(function (a) { return aplDig(a.dni) === aplDig(g.v.dni) && nom(a); })) || (g.v.mail && uno(function (a) { return norm(a.mail) === g.v.mail && nom(a); })) ||
      uno(function (a) { var w = norm(aseFull(a)).split(' '); return w.length > 1 && w.every(function (x) { return W.indexOf(x) >= 0; }); }) || (g.ape && uno(function (a) { var w = norm(aseFull(a)).split(' '); return ap.every(function (x) { return w.indexOf(x) >= 0; }) && n1.some(function (x) { return x.length > 2 && w.indexOf(x) >= 0; }); })) || null;
  }
  function aplMuestra(k, v) { return !v ? '' : /^\d{4}-\d\d-\d\d$/.test(v) ? dmy(v) : k === 'iva' ? (v === 'ri' ? 'Responsable inscripto' : 'Monotributista') : k === 'dni' ? dniFmt(v) : String(v); }
  function aplAbrir() {
    if (window.ASE_MODE) return; var f = el('input', { type: 'file', accept: '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', hidden: true }); document.body.append(f);
    f.addEventListener('change', async function () {
      var a = f.files && f.files[0], D = null; f.remove(); if (!a) return; var fin = tasBusy('Leyendo la planilla…'); try { D = aplLee(await xlsxHojas(await a.arrayBuffer())); } catch (e) {} fin();
      if (!D || !D.G.length) { toast('No encontré una hoja con el nombre y el documento de cada asesor. Tiene que ser un Excel (.xlsx) con los títulos arriba.', { kind: 'error' }); return; } aplVer(D);
    }); f.click();
  }
  function aplVer(D) {
    var L = [], sin = [], ido = [], ya = {};
    D.G.forEach(function (g) {
      var a = aplQuien(g); if (!a) { if (g.v.ingreso) sin.push((g.nom + ' ' + g.ape).trim()); return; } if (a.activo === false) { ido.push(aseFull(a)); return; } if (ya[a.id]) return; ya[a.id] = 1;
      APL.forEach(function (c) { var y = g.v[c[0]], x = a[c[0]] || ''; if (c[0] === 'contrato' && y < APL_CB) return; if (!y || (x && (c[3] === 'te' ? aplDig(x).slice(-10) === aplDig(y).slice(-10) : c[3] === 'dn' || c[3] === 'cu' ? aplDig(x) === aplDig(y) : c[3] ? norm(x) === norm(y) : norm(x).replace(/[^a-z0-9]/g, '') === norm(y).replace(/[^a-z0-9]/g, '')))) return; var mal = c[0] === 'cuit' && !cuitVale(y); L.push({ a: a, k: c[0], t: c[1], x: x, y: y, mal: mal, on: !x && !mal }); });
    });
    var no = aseActive().filter(function (a) { return !ya[a.id]; }).map(aseFull), ir = el('button', { type: 'button', class: 'btn primary' });
    function pie() { var n = L.filter(function (x) { return x.on; }).length; ir.textContent = n ? 'Cargar ' + n + (n === 1 ? ' dato' : ' datos') : 'Elegí qué cargar'; ir.disabled = !n; }
    function grupo(t, s, X) {
      if (!X.length) return null; var O = []; X.forEach(function (x) { if (O.indexOf(x.a) < 0) O.push(x.a); }); O.sort(function (p, q) { return aseFull(p).localeCompare(aseFull(q), 'es'); });
      var cs = [], tod = el('button', { type: 'button', class: 'linkbtn', onclick: function () { var on = !X.every(function (x) { return x.on; }); X.forEach(function (x, i) { x.on = on; cs[i].checked = on; }); pinta(); pie(); } }); function pinta() { tod.textContent = X.every(function (x) { return x.on; }) ? 'Destildar todos' : 'Tildar todos'; } pinta();
      return el('section', { class: 'apl-g' }, el('div', { class: 'apl-h' }, el('h4', { text: t }), tod), s ? el('p', { class: 'sm', text: s }) : null, O.map(function (a) {
        return el('div', { class: 'apl-a' }, el('b', { text: aseFull(a) }), el('div', {}, X.map(function (x, i) {
          if (x.a !== a) return null; var c = el('input', { type: 'checkbox' }); c.checked = x.on; cs[i] = c; c.addEventListener('change', function () { x.on = c.checked; pinta(); pie(); });
          return el('label', { class: 'check' }, c, el('span', {}, el('span', { class: 'apl-k', text: x.t + ' ' }), x.x ? el('s', { text: aplMuestra(x.k, x.x) }) : null, x.x ? ' → ' : null, el('b', { text: aplMuestra(x.k, x.y) }), x.mal ? el('span', { class: 'apl-m', text: 'Revisalo: el último número no coincide con los otros.' }) : null));
        })));
      }));
    }
    var fa = L.filter(function (x) { return !x.x; }), di = L.filter(function (x) { return x.x; });
    ir.addEventListener('click', function () {
      var P = {}, ant = [], n = 0; L.forEach(function (x) { if (x.on) { (P[x.a.id] = P[x.a.id] || []).push(x); n++; } });
      Object.keys(P).forEach(function (id) { var cur = gGet('asesores', id); if (!cur) return; var f = {}, v = { historial: cur.historial || [] }; P[id].forEach(function (x) { v[x.k] = cur[x.k] || ''; f[x.k] = x.y; }); f.historial = gLog(cur, 'Con la planilla: ' + P[id].map(function (x) { return x.t + (x.x ? ' ' + aplMuestra(x.k, x.x) + ' → ' + aplMuestra(x.k, x.y) : ''); }).join(', ')); ant.push([id, v]); gUpd('asesores', id, f); });
      closeModal(true); render(); toast((n === 1 ? 'Se cargó un dato' : 'Se cargaron ' + n + ' datos') + ' en ' + (ant.length === 1 ? 'un perfil' : ant.length + ' perfiles') + '.', { action: { label: 'Deshacer', fn: function () { ant.forEach(function (x) { gUpd('asesores', x[0], x[1]); }); render(); } } });
    }); pie();
    showModal('Completar los datos de los asesores', el('div', { class: 'apl' }, el('p', { class: 'sm', text: 'De la hoja «' + D.hoja + '».' + (L.length ? '' : ' Los perfiles ya tienen todo lo que dice.') }), grupo('Falta en la plataforma', '', fa), grupo('Es distinto', 'Tildá los que estén bien en la planilla. Los demás quedan como están.', di),
      sin.length || ido.length || no.length ? el('section', { class: 'apl-g apl-n' }, el('h4', { text: 'Para mirar' }), sin.length ? el('p', { class: 'sm', text: 'Sin perfil en la plataforma: ' + sin.join(', ') + '.' }) : null, ido.length ? el('p', { class: 'sm', text: 'Dados de baja en la plataforma: ' + ido.join(', ') + '.' }) : null, no.length ? el('p', { class: 'sm', text: 'No están en la planilla: ' + no.join(', ') + '.' }) : null) : null),
      [el('button', { type: 'button', class: 'btn ghost', text: L.length ? 'Cancelar' : 'Cerrar', onclick: function () { closeModal(null); } }), L.length ? ir : null].filter(Boolean));
  }
  renderAse = (function (o) { return function (box) {
    var r = o.apply(this, arguments);
    try { if (!window.ASE_MODE && (esRecep() || canGestion()) && gReady.asesores && G.asesores.length) { var h = (box || $('#gview')).querySelector('.g-actions'); if (h && !h.querySelector('.apl-b')) h.insertBefore(el('button', { type: 'button', class: 'btn apl-b', onclick: aplAbrir }, icon('file', 16), 'Completar con Excel'), h.firstChild); } } catch (e) {}
    return r;
  }; })(renderAse);
