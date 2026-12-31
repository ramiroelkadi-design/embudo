  /* ===================== Qué dice Tokko de lo que salió, y la dirección de verdad =====================
     Lo que Tokko publica viene con la altura redondeada («Washington al 3600») y la oficina carga la exacta («Washington 3691 1° A»): comparándolas tal cual casi nada coincidía.
     Una vez por hora la tarea automática deja dos documentos que lee solo la oficina (dirsTk_ y motLeeTk_, en Codigo.gs y Tokko.gs):
       tkdatos/dirs      { tid: dirección real }, de todas las propiedades
       tkdatos/motivos   { tid: { m, f, op, p, mon } }, lo que se eligió en Tokko al pasarla a «No disponible»
     m = 'nos', «Nosotros vendimos/alquilamos la propiedad», es el único que se toma como cierto: la da por vendida o alquilada. Los demás son solo una pista, porque
     «El cliente ya no quiere…» también es el que se manda al reservar y el que quedó en varias que se alquilaron. */
  var UNI = { d: {}, m: {}, ok: 0 };
  function uniOir(db) {
    ['dirs', 'motivos'].forEach(function (k) {
      function listo() { UNI.ok |= k === 'dirs' ? 1 : 2; }
      db.collection('tkdatos').doc(k).onSnapshot(function (d) {
        var ex = d && (typeof d.exists === 'function' ? d.exists() : d.exists), j = ex ? tkJson((d.data() || {}).j) || {} : {}; if (k === 'dirs') UNI.d = j; else UNI.m = j; listo(); window.__dv = (window.__dv || 0) + 1; try { portalSyncAll(); } catch (e) {} gRefreshS();
      }, function () { listo(); });
    });
  }
  gStart = (function (o) { return function (db) { var r = o.apply(this, arguments); if (db && !window.ASE_MODE) try { uniOir(db); } catch (e) { UNI.ok = 3; } return r; }; })(gStart);
  function uniMot(p) { return (p && UNI.m[p.tid] && UNI.m[p.tid].m) ? UNI.m[p.tid] : null; }
  var UNI_MOT = { nos: 'la vendimos o alquilamos nosotros', otro: 'la vendió o alquiló alguien más', cli: 'el cliente ya no quiere vender o alquilar' };
  function uniMotTx(p) { var m = uniMot(p); return m ? 'En Tokko dice: ' + (UNI_MOT[m.m] || m.x || 'otro motivo') + (m.f ? ' (' + dmy(m.f) + ')' : '') + '.' : ''; }
  /* con «la vendimos nosotros» no hace falta elegir qué pasó. Lo que eligió alguien acá, o una reserva, manda */
  function uniExito(p) { if (window.ASE_MODE) return p.tkn || ''; var m = p.estado === 'baja' ? uniMot(p) : null; return m && m.m === 'nos' ? (/venta/i.test(m.op) ? 'vendida' : /alq/i.test(m.op) ? 'alquilada' : capVenta(p) ? 'vendida' : 'alquilada') : ''; }
  capResultado = (function (o) { return function (p) { var v = o.apply(this, arguments); return v === '' || v === 'antes' ? uniExito(p) || v : v; }; })(capResultado);
  buildPortal = (function (o) { return function (a) { var P = o.apply(this, arguments); try { (P.cap || []).forEach(function (p) { var x = p.estado === 'baja' && !p.resultado ? uniExito(p) : ''; if (x) p.tkn = x; else delete p.tkn; }); } catch (e) { console.error('Motivo de Tokko', e); } return P; }; })(buildPortal);
  capRow = (function (o) { return function (p) {
    var n = o.apply(this, arguments); try { if (window.ASE_MODE || !n || !n.querySelector || p.estado !== 'baja' || p.resultado || rsvEsta(p)) return n; var t = uniMotTx(p), m = n.querySelector('.g-cap-main'); if (t && m) m.append(el('span', { class: 'sm', text: t })); } catch (e) { console.error(e); } return n;
  }; })(capRow);

  /* ----- comparar dos direcciones escritas distinto ----- */
  var UNI_TIT = /\b(av|avda|avenida|calle|pje|pasaje|gral|general|cnel|coronel|dr|doctor|pte|presidente|int|intendente|ing|ingeniero|tte|teniente|alte|almirante|sgto|sargento|cap|capitan|prof|profesor|de|del|al|n|nro|no|num)\b/g;
  function uniDir(t) {
    return mientras('unidir|' + t, function () {
      var s = norm(t).replace(/['’`´]/g, ''), m = /^(\d{1,2}(?: de)? [a-z][a-z. ]*?|[^\d]*?)\s*[°º#]*\s*(\d{1,5})(?=\D|$)([\s\S]*)$/.exec(s), x = { k: [], n: 0, p: '', d: '', al: /\bal\s+\d/.test(s) }, r = '';
      if (m && /[a-z]{3}/.test(m[1])) { x.n = +m[2]; r = m[3]; s = m[1]; } else { m = /^([^,(]*)/.exec(s); s = m ? m[1] : s; }
      x.k = s.split(',')[0].replace(/[.\-\/°º]/g, ' ').replace(UNI_TIT, ' ').replace(/[^a-z0-9ñ ]/g, ' ').replace(/y/g, 'i').trim().split(/\s+/).filter(Boolean);
      m = /\bpiso\s*(\d{1,2}|pb)\b/.exec(r) || /(?:^|[\s,\/])(\d{1,2})\s*(?:°|º|er\b|ero\b|ro\b|do\b|to\b|mo\b|vo\b|no\b)\.?/.exec(r) || /\b(pb)\b/.exec(r) || /^\s*,?\s*(\d{1,2})\s*["“]?[a-z]["”]?\s*$/.exec(r); if (m) x.p = m[1].replace(/^0+(?=\d)/, '');
      m = /\b(?:departamento|depto|dpto|dto|unidad|uf)\.?\s*["“]?([a-z0-9]{1,3})\b/.exec(r) || /(?:\d\s*(?:°|º|er|ero|ro|do|to|mo|vo|no)|\bpb)\.?\s*(?:piso)?\s*["“]?([a-z]|\d{1,3})["”]?\s*(?:$|,)/.exec(r) || /^\s*,?\s*\d{1,2}\s*["“]?([a-z])["”]?\s*$/.exec(r); if (m) x.d = m[1].replace(/^0+(?=\d)/, '');
      return x;
    });
  }
  function uniCerca(a, b) { var i, j, D = [], p; for (j = 0; j <= b.length; j++) D[j] = j; for (i = 1; i <= a.length; i++) { p = D[0]; D[0] = i; for (j = 1; j <= b.length; j++) { var q = D[j]; D[j] = Math.min(D[j] + 1, D[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } } return D[b.length]; }
  /* 2: la misma calle, aunque una lleve iniciales o le falte el nombre; 1: casi igual, puede ser un error de tipeo; 0: otra */
  function uniCalle(a, b) {
    var A = a.k, B = b.k; if (!A.length || !B.length) return 0; var ua = A[A.length - 1], ub = B[B.length - 1], C = A.length <= B.length ? A : B, L = C === A ? B : A; if (ua !== ub) return ua.length > 6 && uniCerca(ua, ub) <= 2 && A[0] === B[0] ? 1 : 0;
    return C.slice(0, -1).every(function (x) { return L.slice(0, -1).some(function (y) { return x === y || (Math.min(x.length, y.length) <= 3 && (x.indexOf(y) === 0 || y.indexOf(x) === 0)); }); }) ? 2 : 0;
  }
  function uniReal(p) { return UNI.d[p.tid] || p.dir || p.titulo || ''; }
  /* 2: la misma altura; 1: la misma cuadra, y una de las dos está redondeada; 0: otra; -1: falta en una */
  function uniAlt(a, b) { if (!a.n || !b.n) return -1; if (a.n === b.n) return a.al || b.al ? 1 : 2; return (a.n % 100 === 0 || b.n % 100 === 0) && Math.floor(a.n / 100) === Math.floor(b.n / 100) ? 1 : 0; }
  function uniUnidad(a, b) { return (a.p && b.p && a.p !== b.p) || (a.d && b.d && a.d !== b.d) ? 0 : a.p && b.p && (a.d || '') === (b.d || '') ? 2 : 1; }
  /* 3: es el mismo precio publicado; 2: cierra; 1: no se puede comparar; 0: es otro */
  function uniPrecio(x, p) {
    var L = [], mon = x.mon || 'U$S', al = x.al, S = []; (p.precios || []).map(function (y) { return y.ops; }).concat([p.ops]).forEach(function (o) { (o || []).forEach(function (y) { if (+y.precio && ngAl(y.op) === al) L.push(y); }); });
    if (!L.length) return 1; if (+x.pub && L.some(function (y) { return Math.abs(y.precio / x.pub - 1) < 0.005 && y.mon === (x.pubMon || mon); })) return 3; if (!+x.v && !+x.mes) return 1;
    if (!al) { L.forEach(function (y) { S.push(toUSD(+x.v, mon, x.cot) / toUSD(+y.precio, y.mon)); }); return S.some(function (r) { return r >= 0.8 && r <= 1.04; }) ? 2 : S.some(function (r) { return r >= 0.68 && r <= 1.15; }) ? 1 : 0; }
    L = L.filter(function (y) { return y.mon === mon; }); if (!L.length) return 1; var M = +x.mes ? [+x.mes] : +x.meses ? [x.v / x.meses] : [12, 24, 36].map(function (n) { return x.v / n; }).concat([+x.v]);
    L.forEach(function (y) { M.forEach(function (m) { S.push(m / y.precio); }); }); return S.some(function (r) { return r >= 0.85 && r <= 1.08; }) ? 2 : S.some(function (r) { return r >= 0.6 && r <= 1.5; }) ? 1 : 0;
  }
  function uniJuris(l) { if (!str(l)) return ''; var it = listFind('localidades', l); return (it && it.juris) || (JURIS_CABA.test(l) ? 'CABA' : ''); }
  /* de quién era: si el asesor se fue, Tokko la deja a nombre de otro, pero la sucursal sigue diciendo de quién era */
  function uniDe(p) { var a = capAse(p); if (a || !p.suc) return a; return (G.asesores.filter(function (x) { return norm(aseFull(x)) === norm(p.suc); })[0] || {}).id || ''; }
  function uniDias(a, b) { return Math.round((new Date(String(a).slice(0, 10) + 'T12:00:00') - new Date(String(b).slice(0, 10) + 'T12:00:00')) / 864e5); }
  /* una operación (x: dir, loc, al, v, mon, mes, meses, cot, pub, pubMon, ases, ase, r: día de la reserva, f: día de la firma) contra una captación.
     null si no puede ser; si no, { p, por: las dudas, s: cuánto coincide }. Sin dudas quiere decir que se puede unir sola */
  function uniVe(x, p) {
    var a = uniDir(x.dir || ''), b = uniDir(uniReal(p)), ca = uniCalle(a, b); if (!ca || !(x.al ? (p.ops || []).some(function (o) { return ngAl(o.op); }) : capVenta(p))) return null;
    var h = uniAlt(a, b), u = uniUnidad(a, b), pr = uniPrecio(x, p), q = uniDe(p), suya = q ? (x.ase ? x.ase === q : x.ases.indexOf(q) >= 0) : null, F = [], ja = uniJuris(x.loc), jb = uniJuris(p.loc), m = uniMot(p); if (!h || !u || (ja && jb && ja !== jb)) return null;
    if (pr === 0 && !(h === 2 && u === 2)) return null; if (h < 0 && !(suya && pr >= 2)) return null; if (ca === 1 && pr < 2) return null; if (h === 1 && suya === false && pr < 3) return null; if (x.f || !capAntes(p) ? capAlta(p) > (x.f || x.r || '9') : uniDias(capAlta(p), x.r) > 60) return null;   /* las de la carga inicial son de antes */
    if (ca === 1) F.push('la calle está escrita distinto'); if (h < 0) F.push('falta la altura'); if (h === 1 && pr < 2) F.push('la altura está redondeada'); if (h === 2 && u === 1 && pr < 2) F.push('el piso figura en una sola');
    if (suya === false) F.push('figura a nombre de ' + aseName(q)); else if (suya == null && pr < 3 && !(m && m.m === 'nos' && pr === 2)) F.push('no se sabe de qué asesor era');
    if (pr === 0) F.push('el precio es muy distinto');
    if (p.av && p.av.on && !x.res) F.push('tuvo producción audiovisual y unirla cambia la liquidación');
    if (p.estado !== 'baja') F.push('sigue publicada');
    else if (p.baja) { if (x.r && uniDias(p.baja, x.r) < -45) F.push('se dio de baja bastante antes'); else if (x.f && !x.res && uniDias(p.baja, x.f) > 75) F.push('se dio de baja bastante después'); }
    if (/^(otro|retirada|vencida|otra)$/.test(p.resultado || '')) F.push('está cargada como «' + CAP_RES[p.resultado] + '»');
    return { p: p, por: F, s: h * 4 + ca * 3 + u * 2 + pr * 3 + (suya ? 4 : 0) + (m && m.m === 'nos' ? 2 : 0) - F.length };
  }
  function uniDeCie(c) { var r = (c.reservaId && gGet('reservas', c.reservaId)) || G.reservas.filter(function (y) { return y.cierreId === c.id; })[0], pr = c.prop || {}, al = ngAl(c.operacion); return { dir: c.direccion, loc: c.localidad, al: al, v: c.valor, mon: c.moneda || 'U$S', mes: c.alqMes, meses: c.meses, cot: c.cot, pub: pr.pub, pubMon: pr.pubMon, ases: cParts(c).map(function (y) { return y.id; }), ase: c.capAse || '', f: String(c.fecha || '').slice(0, 10), r: String(c.fechaReserva || (r && r.fecha) || addDaysStr(String(c.fecha).slice(0, 10), al ? -45 : -90)).slice(0, 10) }; }
  function uniDeRes(r) { var L = rLados(r), pr = r.prop || {}; return { res: 1, dir: r.propiedad, loc: r.localidad, al: ngAl(r.operacion), v: r.precio, mon: r.precioMon || 'U$S', mes: r.alqMes, meses: r.meses, cot: r.cot, pub: pr.pub, pubMon: pr.pubMon, ases: (r.asesorIds || []).slice(), ase: r.lados && L.v.nos ? L.v.ase || '' : '', r: String(r.fecha || '').slice(0, 10), f: '' }; }

  /* ===================== Las reservas y su captación =====================
     Igual que los cierres. Una reserva y su cierre son la misma operación: si uno ya está unido, el otro va con la misma. Unirla no toca Tokko: solo se unen solas las que ya salieron.
       reservas/{id}.uni      quién la unió y cuándo, para deshacerla;  reservas/{id}.capNos   las que alguien dijo que no son */
  function uniMiraRes() {
    return mientras('unimirares', function () {
      var S = { si: [], duda: [] }; if (!uniListo()) return S; var usada = {}, X = [], veces = {}, D = capDupMap();
      G.reservas.forEach(function (r) { if (r.tokko && r.tokko.id != null && r.estado !== 'caida' && r.estado !== 'rechazada') { var i = 'tk' + r.tokko.id; (D[i] ? D[i].all : [i]).forEach(function (y) { usada[y] = 1; }); } });
      G.reservas.forEach(function (r) {
        if ((r.tokko && r.tokko.id != null) || !r.fecha || r.refOut || (r.lados || r.punta ? !rLados(r).v.nos : 0)) return; var no = (r.capNos || []).concat(r.capNo || []).map(String), c = r.cierreId && gGet('cierres', r.cierreId), t = c && capOf(c.tokko);
        if (t) { if (no.indexOf(String(t.tid)) < 0 && (t.estado === 'baja' || !rActive(r))) S.si.push({ c: r, p: t }); return; } if (c && c.puntas === 'comprador') return;
        var x = uniDeRes(r), viva = r.estado !== 'caida' && r.estado !== 'rechazada', L = G.captaciones.filter(function (p) { return !capEsDup(p) && no.indexOf(String(p.tid)) < 0 && !(viva && (usada[p.id] || (p.cierre && p.cierre.id && p.cierre.id !== r.cierreId))) && (!p.baja || p.estado !== 'baja' || uniDias(p.baja, r.fecha) > -120); }).map(function (p) { return uniVe(x, p); }).filter(Boolean).sort(function (y, z) { return z.s - y.s; }).slice(0, 5);
        if (!L.length || (!rActive(r) && r.estado !== 'cerrada' && (L.length > 1 || L[0].por.length))) return; if (rActive(r)) L.forEach(function (y) { if (y.p.estado !== 'baja') y.por.push('al unirla sale de los portales'); }); X.push({ c: r, L: L }); if (viva) L.forEach(function (y) { veces[y.p.id] = (veces[y.p.id] || 0) + 1; });
      });
      X.forEach(function (x) { if (x.L.length === 1 && !x.L[0].por.length && (veces[x.L[0].p.id] || 0) <= 1) S.si.push({ c: x.c, p: x.L[0].p }); else { x.L.forEach(function (y) { if (!y.por.length) y.por = [x.L.length > 1 ? 'hay más de una que puede ser' : 'también puede ser de otra reserva']; }); if (rActive(x.c) || !cieViejo(x.c)) S.duda.push(x); } });
      S.duda.sort(function (x, y) { return String(x.c.fecha) < String(y.c.fecha) ? 1 : -1; }); return S;
    });
  }
  /* las direcciones tienen que haber llegado: sin ellas, dos de la misma cuadra se confunden */
  function uniListo() { return !window.ASE_MODE && (UNI.ok & 1) && gReady.cierres && gReady.captaciones && gReady.asesores && gReady.reservas; }
  function uniUneRes(r, p, sola) {
    var q = capAse(p), f = { tokko: capLink(p, q), uni: { t: new Date().toISOString(), por: sola ? '' : meName() } }, ya = RSV_V[p.tid]; if (!r.capAse && q) { f.capAse = q; f.uni.a = 1; } if (!str(r.localidad) && p.loc) { var it = listFind('localidades', p.loc); f.localidad = it ? it.n : p.loc; f.uni.l = 1; }
    if (p.estado === 'baja' && !ya) { RSV_V[p.tid] = 1; setTimeout(function () { delete RSV_V[p.tid]; }, 1500); }   /* ya está fuera de los portales: no hay nada para pasar a Tokko */
    gUpd('reservas', r.id, f);
  }
  function uniSueltaRes(r) { var u = r.uni || {}, f = { tokko: null, uni: null, capNos: (r.capNos || []).concat(String(r.tokko && r.tokko.id)) }; if (u.a) f.capAse = ''; if (u.l) f.localidad = ''; gUpd('reservas', r.id, f); }
  function uniUnidasRes() { return G.reservas.filter(function (r) { return r.uni && r.tokko && r.tokko.id != null; }).sort(function (x, y) { return String(x.uni.t) < String(y.uni.t) ? 1 : -1; }); }
  /* en Tokko dice que la vendimos o alquilamos nosotros y acá no hay ni cierre ni reserva: falta cargarla */
  /* alguien eligió acá «Vendida por nosotros» o «Alquilada por nosotros», en el último año */
  function uniMano(p) { return /^(vendida|alquilada)$/.test(p.resultado || '') && p.baja && !capAprox(p) && uniDias(todayStr(), p.baja) <= 365; }
  function uniFaltan() {
    return mientras('unifaltan', function () {
      if (!uniListo() || !(UNI.ok & 2)) return []; var D = {}; traMira().duda.concat(uniMiraRes().duda).forEach(function (x) { x.L.forEach(function (y) { D[y.p.id] = 1; }); }); traMira().si.concat(uniMiraRes().si).forEach(function (x) { D[x.p.id] = 1; });
      return capUnicas(G.captaciones).filter(function (p) { return p.estado === 'baja' && !cieViejo({ fecha: p.baja }) && !p.sinCie && !D[p.id] && (p.resultado ? uniMano(p) : (uniMot(p) || {}).m === 'nos') && !(p.cierre && p.cierre.id) && !capRes(p) && !G.cierres.some(function (c) { return c.tokko && +c.tokko.id === +p.tid; }); }).sort(function (a, b) { return String(a.baja) < String(b.baja) ? 1 : -1; });
    });
  }

  /* al cargar una reserva o un cierre nuevo, la captación se encuentra aunque en Tokko la altura esté redondeada */
  function uniUna(x, f) { var L = G.captaciones.filter(function (p) { return !capEsDup(p) && (!f || f(p)); }).map(function (p) { return uniVe(x, p); }).filter(function (y) { return y && y.por.every(function (t) { return t === 'sigue publicada'; }); }); return L.length === 1 ? L[0].p : null; }
  rsvMatch = (function (o) { return function (d) { var p = o.apply(this, arguments); if (p || d.tokko || window.ASE_MODE || !rLados(d).v.nos || !str(d.propiedad)) return p; return uniUna(Object.assign(uniDeRes(d), { r: d.fecha || todayStr() }), function (q) { return +q.tid && q.estado !== 'baja' && !rsvHay(q); }); }; })(rsvMatch);
  cieCap = (function (o) { return function (c) { var p = o.apply(this, arguments); if (p || window.ASE_MODE || (c.tokko && c.tokko.id != null) || c.puntas === 'comprador' || !str(c.direccion) || !c.fecha) return p; return uniUna(uniDeCie(c), function (q) { return !(q.cierre && q.cierre.id && q.cierre.id !== c.id) && (c.capNos || []).concat(c.capNo || []).map(String).indexOf(String(q.tid)) < 0; }); }; })(cieCap);

  /* ----- la ventana: cierres, reservas y las que faltan cargar ----- */
  function uniResTx(r) { return el('div', { class: 'tra-c' }, el('b', { text: dirCorta(r.propiedad || '') + (r.localidad ? ', ' + r.localidad : '') }), el('span', { class: 'sm', text: ['Reserva de ' + (ngAl(r.operacion) ? 'alquiler' : 'venta') + ' ' + rEst(r).name.toLowerCase(), dmy(r.fecha), r.precio && !ngAl(r.operacion) ? money(+r.precio, r.precioMon || 'U$S') : '', aseNames(r.asesorIds)].filter(Boolean).join(' · ') })); }
  function uniSecs(pinta) {
    var D = uniMiraRes().duda, U = uniUnidasRes(), F = uniFaltan(), B = [];
    if (F.length) B.push(el('section', {}, el('h4', { text: 'Falta cargar el cierre (' + F.length + ')' }), el('p', { class: 'sm', text: 'Figuran vendidas o alquiladas por nosotros, pero no tienen ni reserva ni cierre.' }), F.map(function (p) {
      var m = uniMot(p) || {}; return el('div', { class: 'tra-o' }, p.foto ? el('img', { src: p.foto, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }) : el('span', { class: 'ph' }, icon('home', 18)), el('div', { class: 'tra-x' }, el('b', { text: dirCorta(uniReal(p)) + (p.loc ? ', ' + p.loc : '') }), el('span', { class: 'sm', text: [(p.resultado || uniExito(p)) === 'vendida' ? 'Vendida' : 'Alquilada', m.p ? money(m.p, m.mon) : capPrecioTxt(p).replace(/^(Venta|Alquiler) /, ''), m.f ? dmy(m.f) : 'baja ' + dmy(p.baja), uniDe(p) ? aseName(uniDe(p)) : ''].filter(Boolean).join(' · ') })),
        el('button', { type: 'button', class: 'btn sm-btn', text: 'Cargar', onclick: function () { closeModal(true); setTimeout(function () { rsvCarga(p); }, 0); } }), el('button', { type: 'button', class: 'linkbtn', text: 'No hace falta', onclick: function () { gUpd('captaciones', p.id, { sinCie: 1 }); pinta(); } }));
    })));
    if (D.length) B.push(el('section', {}, el('h4', { text: 'Reservas para elegir (' + D.length + ')' }), D.map(function (x) {
      return el('div', { class: 'tra-g' }, uniResTx(x.c), x.L.map(function (y) { return traOpc(x.c, y, pinta, function (r, p) { uniUneRes(r, p, false); }); }), el('button', { type: 'button', class: 'linkbtn', text: x.L.length > 1 ? 'Ninguna es' : 'No es', onclick: function () { var r = gGet('reservas', x.c.id) || x.c; gUpd('reservas', r.id, { capNos: (r.capNos || []).concat(x.L.map(function (y) { return String(y.p.tid); })) }); pinta(); } }));
    })));
    if (U.length) B.push(el('section', { class: 'tra-u' }, el('h4', { text: 'Reservas ya unidas (' + U.length + ')' }), U.map(function (r) { var p = capOf(r.tokko); return el('div', { class: 'tra-o' }, el('div', { class: 'tra-x' }, uniResTx(r), el('span', { class: 'sm', text: (r.uni.por ? 'La eligió ' + r.uni.por : 'Se unió sola') + ' el ' + dmy(r.uni.t) + (p ? ', con ' + dirCorta(uniReal(p)) + (p.loc ? ', ' + p.loc : '') : '') + '.' })), el('button', { type: 'button', class: 'btn sm-btn', text: 'Deshacer', onclick: function () { uniSueltaRes(gGet('reservas', r.id) || r); pinta(); } })); })));
    return B;
  }

  /* ===================== Un cierre que quedó con la captación o con la reserva de otra operación =====================
     Al cambiarla en el cierre, la anterior queda libre y la nueva pasa a tener el cierre. Lo que ya está en la cuenta del asesor no cambia de importe, solo de dirección. */
  function cieCambia(a) {   /* a: el cierre como estaba antes */
    var c = a && a.id && !window.ASE_MODE ? gGet('cierres', a.id) : null; if (!c) return; var v = capOf(a.tokko), n = capOf(c.tokko); if ((v && v.id) === (n && n.id)) return;
    if (c.uni) gUpd('cierres', c.id, { uni: null }); if (v && v.cierre && v.cierre.id === c.id) gUpd('captaciones', v.id, { cierre: null, resultado: (a.uni && a.uni.r) || null }); if (n) capOnCierre(c.id, gGet('cierres', c.id) || c);
  }
  function cieRenombra(id, de, a) { if (!str(de) || !str(a) || de === a) return; G.movimientos.forEach(function (m) { var t = String(m.detalle || ''); if (m.cierreId === id && t.indexOf(de) >= 0) gUpd('movimientos', m.id, { detalle: t.split(de).join(a) }); }); }
  function resSuelta(a, tx) { gUpd('reservas', a.id, { cierreId: null, cerradaEl: '', reabiertaT: new Date().toISOString(), estado: a.estado !== 'cerrada' ? a.estado : a.estadoPrev && a.estadoPrev !== 'cerrada' ? a.estadoPrev : 'aceptada', historial: gLog(a, tx) }); }
  function cieReserva(id, va, vn) {   /* va: la reserva que tenía; vn: la que se eligió */
    var c = gGet('cierres', id), a = va && va !== vn && gGet('reservas', va), b = vn && va !== vn && gGet('reservas', vn); if (!c || window.ASE_MODE) return;
    if (b) gUpd('reservas', b.id, c.borrador ? { cierreId: id } : { cierreId: id, estado: 'cerrada', estadoPrev: b.estado || 'aceptada', cerradaEl: c.fecha || todayStr(), historial: gLog(b, 'Pasó a cierre (firma ' + dmy(c.fecha) + ')') });
    if (!a || (a.cierreId && a.cierreId !== id)) return;
    resSuelta(a, 'Se separó del cierre de ' + (dirCorta(c.direccion || '') || 'otra propiedad'));
    toast('La reserva de ' + (dirCorta(a.propiedad || '') || 'esa propiedad') + ' volvió a estar aceptada.', { action: { label: 'Ver', fn: function () { openRes(a.id); } } });
  }
  /* al borrar un cierre, su captación y su reserva quedan libres. Si se deshace, vuelven como estaban */
  var CIE_BORR = {};
  delRec = (function (o) { return async function (n, rec) {
    var a = n === 'cierres' && rec && !window.ASE_MODE ? Object.assign({}, rec) : null, x = await o.apply(this, arguments); if (!a || gGet('cierres', a.id)) return x;
    var p = capOf(a.tokko), r = a.reservaId && gGet('reservas', a.reservaId), b = CIE_BORR[a.id] = {};
    if (p && p.cierre && p.cierre.id === a.id) { b.p = { id: p.id, f: { cierre: p.cierre, resultado: p.resultado || null } }; gUpd('captaciones', p.id, { cierre: null, resultado: (a.uni && a.uni.r) || null }); }
    if (r && r.cierreId === a.id) { b.r = { id: r.id, f: { cierreId: a.id, estado: r.estado, cerradaEl: r.cerradaEl || '' } }; resSuelta(r, 'Se borró el cierre'); }
    render(); return x;
  }; })(delRec);
  gSet = (function (o) { return function (n, id) { var y = o.apply(this, arguments), b = n === 'cierres' && CIE_BORR[id]; if (b) { delete CIE_BORR[id]; if (b.p) gUpd('captaciones', b.p.id, b.p.f); if (b.r) gUpd('reservas', b.r.id, b.r.f); } return y; }; })(gSet);
