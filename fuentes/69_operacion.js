
  /* ===================== Las operaciones en curso, de la reserva a la firma =====================
     Una tarjeta por reserva, hermana de la de las captaciones (64_tarjeta.js): por dónde va, cuánto se cobra cuando se firma y qué conviene hacer ahora.
     Los papeles se tildan como una lista de pendientes; el estado intermedio se elige tocando el nombre. Venta y alquiler llevan papeles distintos.
     Se lee con el segGet de siempre: lo que marca el asesor está en resseg, lo de la oficina en la reserva (docs y docsT), y vale lo último. Claves que se sumaron:
       docInq, garantia y contrato (alquiler) · cred, otra, mud, inq y tram, lo que condiciona una venta (antes, adRefComp y adRefVend: se siguen leyendo)
       novs lo que se fue anotando [{t, x}] (la base no acepta listas adentro de listas)
       acepto y firmo 'si' · fnueva la fecha de firma · cayo por qué: lo que el asesor le avisa a la oficina, hasta que lo resuelve o lo descarta
       cliv y clic cuándo le contó al cliente cómo viene */
  /* n nombre · o [valor, cómo se dice, 0 falta, 1 en marcha, 2 listo, 3 no lleva] · t qué hacer cuando falta y cuando está en marcha · b los botones de cada caso
     c cómo se le cuenta al cliente: falta, en marcha, listo (cc si el mensaje es para quien compra o alquila, cv para el propietario) · no a quién no se le cuenta
     co si condiciona la firma · q cómo se pregunta · l la clave y el valor de antes · al lo que cambia en un alquiler */
  var OPR_P = {
    refuerzo: { n: 'Refuerzo', o: [['Pendiente', 'Falta acordarlo', 0], ['Pactado', 'Ya tiene fecha', 1], ['Recibido', 'Recibido', 2], ['N/A', 'No lleva', 3]], t: ['Acordá cuándo entregan el refuerzo.', 'El refuerzo ya tiene fecha.'], b: [[['Pactado', 'Ya tiene fecha'], ['Recibido', 'Ya lo entregaron'], ['N/A', 'No lleva']], [['Recibido', 'Ya lo entregaron']]], c: ['El refuerzo de la reserva', 'El refuerzo, que ya tiene fecha', 'El refuerzo, recibido'] },
    informes: { n: 'Informes de dominio e inhibición', o: [['A pedir', 'Falta pedirlos', 0], ['Pedidos', 'Pedidos', 1], ['Consultar', 'Hay algo para consultar', 1], ['Presentados', 'Listos', 2], ['N/A', 'No hacen falta', 3]], t: ['Pedí los informes de dominio e inhibición.', 'Los informes están pedidos.'], b: [[['Pedidos', 'Ya los pedí'], ['Presentados', 'Ya están']], [['Presentados', 'Ya llegaron']]], c: ['Los informes de dominio e inhibición', 'Los informes de dominio e inhibición, que ya están pedidos', 'Los informes de dominio e inhibición'],
      al: { n: 'Informes', t: ['Pedí los informes del inquilino y de la garantía.', 'Los informes están pedidos.'], c: ['Los informes', 'Los informes, que ya están pedidos', 'Los informes'] } },
    parcelario: { n: 'Estado parcelario', o: [['A pedir', 'Falta pedirlo', 0], ['Pedido', 'Pedido', 1], ['Consultar', 'Hay algo para consultar', 1], ['Presentado', 'Listo', 2], ['N/A', 'No lleva', 3]], t: ['Pedí el estado parcelario.', 'El estado parcelario está pedido.'], b: [[['Pedido', 'Ya lo pedí'], ['Presentado', 'Ya está'], ['N/A', 'No lleva']], [['Presentado', 'Ya llegó']]], c: ['El estado parcelario', 'El estado parcelario, que ya está pedido', 'El estado parcelario'] },
    docEscribania: { n: 'Documentación para la escribanía', o: [['A entregar', 'Falta entregarla', 0], ['En proceso', 'En proceso', 1], ['Consultar', 'Hay algo para consultar', 1], ['Entregada', 'Entregada', 2], ['N/A', 'No hace falta', 3]], t: ['Llevá la documentación a la escribanía.', 'La documentación para la escribanía está en proceso.'], b: [[['Entregada', 'Ya la entregué'], ['En proceso', 'Está en proceso']], [['Entregada', 'Ya la entregué']]], c: ['La documentación para la escribanía', 'La documentación para la escribanía, en proceso', 'La documentación, entregada en la escribanía'] },
    proforma: { n: 'Proforma de gastos', o: [['Pedir', 'Falta pedirla', 0], ['Pedida', 'Pedida', 1], ['Entregada', 'Ya está', 2], ['N/A', 'No hace falta', 3]], t: ['Pedile la proforma de gastos a la escribanía.', 'La proforma de gastos está pedida.'], b: [[['Pedida', 'Ya la pedí'], ['Entregada', 'Ya la tengo']], [['Entregada', 'Ya la tengo']]], c: ['La proforma de gastos de la escribanía', 'La proforma de gastos, que ya está pedida', 'La proforma de gastos de la escribanía'] },
    docInq: { n: 'Documentación del inquilino', o: [['A pedir', 'Falta pedirla', 0], ['Pedida', 'Pedida', 1], ['Completa', 'Completa', 2], ['N/A', 'No hace falta', 3]], t: ['Pedile la documentación al inquilino.', 'La documentación del inquilino está pedida.'], b: [[['Pedida', 'Ya la pedí'], ['Completa', 'Ya está completa']], [['Completa', 'Ya está completa']]], c: ['La documentación del inquilino', 'La documentación del inquilino, que ya está pedida', 'La documentación del inquilino'], cc: ['Que me pases tu documentación', 'Que me pases la documentación que te pedí', 'Tu documentación'] },
    garantia: { n: 'Garantía', o: [['A presentar', 'Falta presentarla', 0], ['En revisión', 'En revisión', 1], ['Aprobada', 'Aprobada', 2], ['N/A', 'No lleva', 3]], t: ['Falta que el inquilino presente la garantía.', 'La garantía está en revisión.'], b: [[['En revisión', 'La están revisando'], ['Aprobada', 'Está aprobada'], ['N/A', 'No lleva']], [['Aprobada', 'Está aprobada']]], c: ['La garantía', 'La garantía, que está en revisión', 'La garantía, aprobada'], cc: ['Que presentes la garantía', 'La garantía, que está en revisión', 'La garantía, aprobada'] },
    contrato: { n: 'Contrato', o: [['A armar', 'Falta armarlo', 0], ['Enviado', 'Enviado para revisar', 1], ['Listo', 'Listo para firmar', 2], ['N/A', 'No lo hacemos nosotros', 3]], t: ['Falta armar el contrato.', 'El contrato está enviado para revisar.'], b: [[['Enviado', 'Lo mandé para revisar'], ['Listo', 'Está listo']], [['Listo', 'Está listo']]], c: ['El contrato', 'El contrato, que lo están revisando', 'El contrato, listo para firmar'] },
    cred: { n: 'Crédito del comprador', co: 1, q: 'Un crédito', l: ['adRefComp', 'Crédito'], o: [['Pendiente', 'Falta que lo aprueben', 1], ['Cumplido', 'Aprobado', 2], ['N/A', 'No hay', 3]], t: ['', 'Depende de que le aprueben el crédito al comprador.'], b: [[], [['Cumplido', 'Ya se lo aprobaron']]], c: ['', 'La aprobación del crédito del comprador', 'El crédito del comprador, aprobado'], cc: ['', 'La aprobación de tu crédito', 'Tu crédito, aprobado'] },
    otra: { n: 'La otra propiedad del comprador', co: 1, q: 'Vender otra propiedad', l: ['adRefComp', 'Venta de inmueble'], o: [['Pendiente', 'Tiene que venderla antes', 1], ['Cumplido', 'Vendida', 2], ['N/A', 'No hay', 3]], t: ['', 'Depende de que el comprador venda su otra propiedad.'], b: [[], [['Cumplido', 'Ya la vendió']]], c: ['', 'Que el comprador venda su otra propiedad', 'La otra propiedad del comprador, vendida'], cc: ['', 'La venta de tu otra propiedad', 'Tu otra propiedad, vendida'] },
    mud: { n: 'Mudanza del propietario', co: 1, q: 'Una mudanza', l: ['adRefVend', 'Reubicación'], o: [['Pendiente', 'Falta que tenga adónde ir', 1], ['Cumplido', 'Resuelta', 2], ['N/A', 'No hay', 3]], t: ['', 'Depende de que el propietario tenga adónde mudarse.'], b: [[], [['Cumplido', 'Ya lo resolvió']]], c: ['', 'La mudanza del propietario', 'La mudanza del propietario, resuelta'], cv: ['', 'Que tengas resuelta la mudanza', 'Tu mudanza, resuelta'] },
    inq: { n: 'Salida del inquilino', co: 1, q: 'Un inquilino', l: ['adRefVend', 'Inquilino'], o: [['Pendiente', 'Falta que desocupe', 1], ['Cumplido', 'Ya desocupó', 2], ['N/A', 'No hay', 3]], t: ['', 'Depende de que el inquilino desocupe la propiedad.'], b: [[], [['Cumplido', 'Ya desocupó']]], c: ['', 'Que el inquilino desocupe la propiedad', 'La propiedad, desocupada'] },
    tram: { n: 'Trámite del propietario', co: 1, q: 'Un trámite', l: ['adRefVend', 'Trámite'], no: 'c', o: [['Pendiente', 'Falta que salga', 1], ['Cumplido', 'Ya salió', 2], ['N/A', 'No hay', 3]], t: ['', 'Depende de un trámite del propietario.'], b: [[], [['Cumplido', 'Ya salió']]], c: ['', 'Tu trámite', 'Tu trámite, resuelto'] },
    sucesion: { n: 'Sucesión', co: 1, q: 'Una sucesión', no: 'c', o: [['Falta declaratoria', 'Falta la declaratoria', 0], ['Falta orden de inscripción', 'Falta la orden de inscripción', 0], ['Desarchivando', 'Desarchivando el expediente', 1], ['Listo para tracto', 'Lista para el tracto', 2], ['N/A', 'No hay', 3]], t: ['Seguí el trámite de la sucesión.', 'Están desarchivando el expediente de la sucesión.'], b: [[['Listo para tracto', 'Ya está lista'], ['Desarchivando', 'Lo están desarchivando']], [['Listo para tracto', 'Ya está lista']]], c: ['El trámite de la sucesión', 'El trámite de la sucesión, en marcha', 'La sucesión, lista'] }
  };
  var OPR_V = ['refuerzo', 'informes', 'parcelario', 'docEscribania', 'proforma'], OPR_A = ['docInq', 'garantia', 'informes', 'contrato'], OPR_CO = ['cred', 'otra', 'mud', 'inq', 'tram', 'sucesion'], OPR_U = {}, OPR_N = { n: 0, k: '' };
  Object.keys(OPR_P).forEach(function (k) { OPR_P[k].o.forEach(function (o) { if (o[2] >= 2) DOC_OK[o[0]] = SEG_OK[o[0]] = 1; }); });

  /* ----- leer ----- */
  function oprU(id) { return OPR_U[id] = OPR_U[id] || { ab: '', nota: '', q: {}, ver: null }; }
  function oprAl(r) { return ngAl(r.operacion); }
  function oprSi(r, k) { return segGet(r, k) === 'si'; }
  function oprCie(r) { return r.cierreId ? gGet('cierres', r.cierreId) : null; }
  function oprViva(r) { var c = oprCie(r); return rActive(r) && !(c && !c.borrador); }
  function oprCua(r, k) { var t = (r.docsT || {})[k] || ''; (G.resseg || []).forEach(function (s) { if (s.res === r.id && ((s.t || {})[k] || '') > t) t = s.t[k]; }); return t; }
  function oprV(r, k) { var P = OPR_P[k], v = segGet(r, k), w; if (!v && P.l) { w = segGet(r, P.l[0]); if (w) v = w === P.l[1] ? 'Pendiente' : 'N/A'; } return v; }
  /* 0 falta, 1 en marcha, 2 listo, 3 no lleva, -1 no se preguntó todavía */
  function oprE(r, k) { var P = OPR_P[k], v = oprV(r, k), o; if (!v) return k === 'parcelario' && (r.juris || jurisDe(r.localidad)) === 'CABA' ? 3 : P.co ? -1 : 0; o = P.o.filter(function (y) { return y[0] === v; })[0]; return o ? o[2] : SEG_OK[v] ? 2 : 1; }
  function oprPreg(r) { return !oprAl(r) && OPR_CO.every(function (k) { return oprE(r, k) < 0; }); }
  function oprIt(r, k) {
    var P = OPR_P[k], v = oprV(r, k), e = oprE(r, k), o = P.o.filter(function (y) { return y[0] === v; })[0]; if (P.al && oprAl(r)) P = Object.assign({}, P, P.al); if (e < 0) e = 3;
    return { k: k, P: P, v: v, e: e, n: P.n, t: o ? o[1] : v || (e === 3 ? k === 'parcelario' ? 'No lleva en CABA' : 'No hay' : P.o[0][1]) };
  }
  /* todo lo que lleva la operación, incluido lo que ya se dijo que no hace falta */
  function oprLista(r) { return (oprAl(r) ? OPR_A : oprPreg(r) ? OPR_V : OPR_V.concat(OPR_CO)).map(function (k) { return oprIt(r, k); }); }
  /* el refuerzo y la garantía tienen su lugar en el camino: no se cuentan como papeles */
  function oprCuenta(r) { var L = oprLista(r).filter(function (x) { return x.e !== 3 && x.k !== 'refuerzo' && x.k !== 'garantia'; }); return [L.filter(function (x) { return x.e === 2; }).length, L.length]; }
  function oprAvance(r) { var L = oprLista(r).filter(function (x) { return x.e !== 3; }); return L.length ? Math.round(100 * L.reduce(function (s, x) { return s + (x.e === 2 ? 1 : x.e === 1 ? 0.4 : 0); }, 0) / L.length) : 100; }
  function oprToco(r) { return (oprAl(r) ? OPR_A : OPR_V.concat(OPR_CO)).some(function (k) { return !!oprV(r, k); }); }
  /* los pendientes que miran Inicio y la oficina: los que alguien marcó y no están listos */
  docsPend = function (r) { var n = 0, any = false; (oprAl(r) ? OPR_A : OPR_V.slice(1).concat(OPR_CO)).forEach(function (k) { if (!oprV(r, k)) return; any = true; if (oprE(r, k) < 2) n++; }); return any ? n : null; };
  /* la fecha que vale: si el asesor avisó otra, en su portal ya es la nueva (acá, en Inicio y en la planilla), aunque la oficina no la haya cambiado */
  function oprFf(r) { return (window.ASE_MODE ? segGet(r, 'fnueva') : '') || String(r.fechaFirma || '').slice(0, 10); }
  function oprFechas() { if (aseLive()) G.reservas.forEach(function (r) { var n = segGet(r, 'fnueva'); if (n && n !== r.fechaFirma) r.fechaFirma = n; }); }
  function oprDd(r) { var f = oprFf(r); return f ? dayDiff(f) : null; }
  function oprDia(f) { return parseDay(String(f).slice(0, 10)).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', ''); }
  /* lo que cobra el asesor cuando se firma: la misma cuenta que la planilla */
  function oprPlata(r, a) { var sh = 1 / ((r.asesorIds || []).length || 1), b = window.ASE_MODE && r.comEst != null ? +r.comEst : (rComEst(r) || 0) * sh; return b * (quedaAt(a, r.fecha || r.fechaFirma) || 0); }
  /* a quién representa el asesor: si la reserva es de dos, cada uno tiene su cliente (ngLado, en 42_negocio.js) */
  function oprLados(r) { var M = window.ASE_MODE, q = ngLado(r, M ? M.asesorId : (r.asesorIds || [])[0]); return [['c', oprAl(r) ? 'Inquilino' : 'Comprador'], ['v', 'Propietario']].filter(function (x) { return q.indexOf(x[0]) >= 0; }); }

  /* ----- guardar: varias cosas juntas, en una sola escritura; se ve al toque y lo que se tocó queda enfocado ----- */
  function oprVista() { var M = window.ASE_MODE; if (M && M.preview) { toast('Es la vista previa: lo marca el asesor desde su portal.'); return true; } return false; }
  function oprHuella() { return JSON.stringify((G.resseg || []).map(function (s) { return [s.id, s.t]; }).sort()); }
  function oprPon(r, F, sin) {
    if (oprVista()) return false; var now = new Date().toISOString(), M = window.ASE_MODE, K = Object.keys(F), v, t;
    if (M) {
      var id = r.id + '_' + M.asesorId, c = gGet('resseg', id) || {}, x; v = Object.assign({}, c.v); t = Object.assign({}, c.t); K.forEach(function (k) { v[k] = F[k]; t[k] = now; }); x = { ase: M.asesorId, res: r.id, v: v, t: t, por: meNameSafe() };
      gSet('resseg', id, x); c = gGet('resseg', id); if (c) { c.v = v; c.t = t; } else G.resseg.push(Object.assign({ id: id }, x)); OPR_N.k = oprHuella(); oprFechas();
    } else { v = Object.assign({}, r.docs); t = Object.assign({}, r.docsT); K.forEach(function (k) { v[k] = F[k]; t[k] = now; }); gUpd('reservas', r.id, { docs: v, docsT: t }); r.docs = v; r.docsT = t; }
    if (!sin) oprPinta(r.id); return true;
  }
  function oprUna(r, k, v, sin) { var f = {}; f[k] = v; return oprPon(r, f, sin); }
  function oprPinta(id) {
    var a = document.activeElement, f = a && a.closest && a.closest('[data-opr]') ? a.getAttribute('data-f') : '', q = function (n, s) { return n.querySelector(s); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-opr]'), function (n) {
      if (n.getAttribute('data-opr') !== id) return; var r = gGet('reservas', id); if (!r) return; var m = n.__hace(r), d0 = q(n, '[data-pas]'), d1 = q(m, '[data-pas]'), f0 = q(n, '.cpt-f img'), f1 = q(m, '.cpt-f img'), b0 = q(n, '.opr-ba i'), b1 = q(m, '.opr-ba i');
      if (f0 && f1) f1.replaceWith(f0); if (d0 && d1) d1.replaceChildren.apply(d1, Array.prototype.slice.call(d0.childNodes)); if (b0 && b1 && b0.style.width !== b1.style.width) { var w = b1.style.width; b1.style.width = b0.style.width; requestAnimationFrame(function () { requestAnimationFrame(function () { b1.style.width = w; }); }); }
      n.replaceWith(m); if (f) { var e = Array.prototype.filter.call(m.querySelectorAll('[data-f]'), function (x) { return x.getAttribute('data-f') === f; })[0]; if (e) e.focus({ preventScroll: true }); }
    });
  }
  /* cuando la base confirma lo que el asesor acaba de marcar no hay nada que volver a dibujar; si lo marcó desde otro aparato, cambian solo las tarjetas */
  function oprLlego() { var k = oprHuella(); if (k === OPR_N.k) return; OPR_N.k = k; if (!document.querySelector('.opr-sec')) { tasAseRefresh(); return; } var a = document.activeElement; if (a && a.closest && a.closest('.opr-an')) return; G.reservas.forEach(function (r) { oprPinta(r.id); }); }
  /* un toque en el círculo: listo. Otro toque: vuelve atrás */
  function oprMarca(r, x) {
    var U = oprU(r.id), P = x.P, d = P.o.filter(function (o) { return x.e >= 2 ? o[2] < 2 : o[2] === 2; })[0][0], antes = x.v; U.ab = ''; U.pop = x.e >= 2 ? '' : x.k; if (!oprUna(r, x.k, d)) return; setTimeout(function () { U.pop = ''; }, 500);
    if (x.e >= 2) undoToast(x.n + ': vuelve a quedar pendiente.', function () { oprUna(r, x.k, antes); });
  }

  /* ----- qué conviene hacer ahora: una sola cosa ----- */
  function oprSigue(r) {
    var M = window.ASE_MODE, dd = oprDd(r), pe = r.estado === 'pendiente', fn = segGet(r, 'fnueva'), ca = segGet(r, 'cayo'), n = M ? '' : aseNames(r.asesorIds) || 'El asesor', g = !M && canGestion();
    var va = function (k, v, t) { return function () { if (oprUna(r, k, v) && t) toast(t); }; }, avi = function (b, no, k) { return M ? [[no, va(k, '')]] : g ? [b, ['Descartar el aviso', va(k, '')]] : []; };
    if (ca) return { i: 'flag', c: 'res', t: M ? 'La oficina ya sabe que ' + (pe ? 'no la aceptaron' : 'se cayó') + ' y se ocupa.' : n + ' avisó: ' + ca + '.', b: avi([pe ? 'Pasarla a rechazada' : 'Pasarla a caída', function () { resEstado(Object.assign({}, r, { motivoBaja: ca }), pe ? 'rechazada' : 'caida'); }], 'No, sigue en pie', 'cayo') };
    if (!pe && oprSi(r, 'firmo')) return { i: 'check', c: 'res', t: M ? 'La oficina ya sabe que se firmó y está por cargar el cierre.' : n + ' avisó que ya se firmó.', b: avi(['Cargar el cierre', function () { var c = oprCie(r); if (c) openCie(c.id); else cierreDesdeReserva(r); }], 'No, todavía no', 'firmo') };
    if (pe && oprSi(r, 'acepto')) return { i: 'check', c: 'res', t: M ? 'La oficina ya sabe que la aceptaron y la está por confirmar.' : n + ' avisó que aceptaron la reserva.', b: avi(['Pasarla a aceptada', function () { resEstado(r, 'aceptada'); }], 'No, todavía no', 'acepto') };
    if (pe) return { i: 'clock', t: 'Falta que acepten la reserva.' + (r.vence ? (dayDiff(r.vence) < 0 ? ' Venció ' : ' Vence ') + relElDia(r.vence) + '.' : ''), b: M ? [['Ya la aceptaron', va('acepto', 'si', 'Listo, la oficina ya lo ve.')], ['No la aceptaron', function () { oprCayo(r); }]] : [] };
    if (!M && fn && fn >= todayStr() && fn !== String(r.fechaFirma || '').slice(0, 10)) return { i: 'calendar', c: 'res', t: n + ' avisó que la firma ' + (r.fechaFirma ? 'pasa al ' : 'es el ') + oprDia(fn) + '.', b: avi(['Usar esa fecha', function () { gUpd('reservas', r.id, { fechaFirma: fn, historial: gLog(r, 'La firma pasa al ' + dmy(fn) + ', según avisó ' + n) }); toast('La firma quedó para el ' + oprDia(fn) + '.'); gFill(); }], '', 'fnueva') };
    if (dd != null && dd <= 0) return { i: 'flag', c: 'hace', t: dd ? 'La firma estaba prevista para el ' + oprDia(oprFf(r)) + '. ¿Se firmó?' : 'Hoy es la firma.' + (M ? ' ¡Éxitos!' : ''), b: M ? [['Ya se firmó', va('firmo', 'si', '¡Felicitaciones! La oficina ya lo ve.')], ['Cambió la fecha', function () { oprFecha(r); }]] : [] };
    if (oprPreg(r)) return { i: 'idea', q: 1, t: '¿Algo condiciona esta firma?', b: [] };
    var L = oprLista(r), x = L.filter(function (y) { return y.e === 0; })[0]; if (!x && dd == null) return { i: 'calendar', t: '¿Cuándo se firma?', b: M ? [['Poner la fecha', function () { oprFecha(r); }]] : [] }; x = x || L.filter(function (y) { return y.e === 1; })[0];
    if (!x) return { i: 'star', c: 'listo', t: 'Está todo listo para la firma del ' + oprDia(oprFf(r)) + '.', b: M ? [['Contarle al cliente', function () { oprCliente(r); }]] : [] };
    if (x.v === 'Consultar') return { i: 'chat', e: 1, t: x.n + ': quedó algo para consultar.', b: [['Anotar qué es', function () { oprAnota(r); }], ['Ya está resuelto', function () { oprMarca(r, x); }]] };
    return { i: x.e ? 'clock' : 'idea', e: x.e, t: x.P.t[x.e], b: x.P.b[x.e].map(function (b) { return [b[1], function () { if (b[0] === x.P.o.filter(function (o) { return o[2] === 2; })[0][0]) oprMarca(r, x); else oprUna(r, x.k, b[0]); }]; }) };
  }
  function oprTira(r) {
    var s = oprSigue(r), U = oprU(r.id); if (!s.q) return el('div', { class: 'cpt-s opr-s ' + (s.c || '') }, el('i', {}, icon(s.i, 16)), el('span', { text: s.t }), s.b.length ? el('span', { class: 'opr-bs' }, s.b.map(function (b, i) { return el('button', { type: 'button', class: 'btn sm-btn' + (i ? '' : ' primary'), 'data-f': 'b' + i, text: b[0], onclick: b[1] }); })) : null);
    /* se pregunta una sola vez, y cada respuesta pasa a ser un renglón de la lista */
    var hay = OPR_CO.some(function (k) { return U.q[k]; });
    return el('div', { class: 'cpt-s opr-s opr-q' }, el('i', {}, icon('idea', 16)), el('span', {}, el('b', { text: s.t }), ' Marcá lo que haya y queda en la lista.'),
      el('div', { class: 'opr-ch', role: 'group', 'aria-label': s.t }, OPR_CO.map(function (k) { var on = !!U.q[k]; return el('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), 'data-f': 'q-' + k, text: OPR_P[k].q, onclick: function () { U.q[k] = !on; oprPinta(r.id); } }); }),
        el('button', { type: 'button', class: 'btn sm-btn primary', 'data-f': 'q-ok', text: hay ? 'Listo' : 'Nada de eso', onclick: function () { var F = {}; OPR_CO.forEach(function (k) { F[k] = U.q[k] ? OPR_P[k].o[0][0] : 'N/A'; }); if (oprPon(r, F, 1)) { U.q = {}; oprPinta(r.id); } } })));
  }

  /* ----- la lista ----- */
  function oprFila(r, x) {
    var U = oprU(r.id), ab = U.ab === x.k;
    return el('div', { class: 'opr-i k' + x.e + (ab ? ' ab' : '') + (U.pop === x.k ? ' pop' : '') },
      el('button', { type: 'button', class: 'opr-t', role: 'checkbox', 'aria-checked': x.e >= 2 ? 'true' : x.e ? 'mixed' : 'false', 'aria-label': x.n, 'data-f': 't-' + x.k, onclick: function () { oprMarca(r, x); } }, el('i', {}, x.e === 2 ? icon('check', 15) : null)),
      el('button', { type: 'button', class: 'opr-x', 'aria-expanded': String(ab), 'data-f': 'x-' + x.k, onclick: function () { U.ab = ab ? '' : x.k; oprPinta(r.id); } }, el('b', { text: x.n }), el('span', { text: x.t }), icon('chev', 16)),
      ab ? el('div', { class: 'opr-ch', role: 'group', 'aria-label': 'Cómo está: ' + x.n }, x.P.o.map(function (o, i) { var on = o[0] === x.v; return el('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), 'aria-pressed': String(on), 'data-f': 'o-' + x.k + i, text: o[1], onclick: function () { U.ab = ''; U.pop = o[2] === 2 ? x.k : ''; oprUna(r, x.k, o[0]); setTimeout(function () { U.pop = ''; }, 500); } }); })) : null);
  }
  function oprPapeles(r) {
    var U = oprU(r.id), L = oprLista(r), no = L.filter(function (x) { return x.e === 3; }), pa = no.filter(function (x) { return !x.P.co; }), na = no.length - pa.length === OPR_CO.length, tx = (pa.length ? 'No lleva: ' + hisLista(pa.map(function (x) { return x.n.toLowerCase(); })) + '. ' : '') + (na ? 'Nada condiciona la firma. ' : '');
    return [el('div', { class: 'opr-l' }, L.filter(function (x) { return x.e !== 3 || U.nl; }).map(function (x) { return oprFila(r, x); })),
      no.length ? el('p', { class: 'sm opr-no' }, U.nl ? null : tx, el('button', { type: 'button', class: 'linkbtn', 'data-f': 'nl', text: U.nl ? 'Ocultar lo que no lleva' : tx ? 'Cambiar' : 'Ver lo que no lleva', onclick: function () { U.nl = !U.nl; U.ab = ''; oprPinta(r.id); } })) : null];
  }

  /* ----- lo que se fue anotando: lo escriben el asesor y la oficina, y lo ven los dos ----- */
  function oprMias(r) { var M = window.ASE_MODE, s = M ? gGet('resseg', r.id + '_' + M.asesorId) : null, L = M ? s && s.v && s.v.novs : (r.docs || {}).novs; return Array.isArray(L) ? L : []; }
  function oprNovs(r) {
    var L = [], M = window.ASE_MODE, n0 = segGet(r, 'nota'), de = function (A, q, m) { (Array.isArray(A) ? A : []).forEach(function (n) { if (n && n.x) L.push({ t: n.t, x: n.x, q: n.q || q, mia: m }); }); };
    if (M) { de(oprMias(r), 'vos', true); de((r.docs || {}).novs, 'la oficina'); de(r.novsA, ''); } else { de(oprMias(r), 'la oficina', true); (G.resseg || []).forEach(function (s) { if (s.res === r.id && s.v) de(s.v.novs, aseName(s.ase) || s.por || 'el asesor'); }); }
    L.sort(function (a, b) { return a.t < b.t ? 1 : -1; }); if (n0) L.push({ t: '', x: n0, q: '' }); return L;
  }
  function oprAnota(r) { var U = oprU(r.id); U.anota = U.on = true; oprPinta(r.id); var n = Array.prototype.filter.call(document.querySelectorAll('[data-opr]'), function (x) { return x.getAttribute('data-opr') === r.id; })[0], t = n && n.querySelector('.opr-an textarea'); if (t) { t.focus(); if (esMovil()) t.scrollIntoView({ block: 'center' }); } }
  function oprNotas(r, siempre) {
    var U = oprU(r.id), L = oprNovs(r), H = [], M = window.ASE_MODE;
    if (U.anota || siempre) {
      var i = el('textarea', { rows: 2, maxlength: 400, 'data-f': 'nota', 'aria-label': 'Anotar algo de esta operación', placeholder: M ? 'Contá qué pasó. Lo ve también la oficina.' : 'Contá qué pasó. Lo ve también el asesor.' }); i.value = U.nota; i.addEventListener('input', function () { U.nota = i.value; });
      var va = function () { var t = i.value.trim(); if (!t) { i.focus(); return; } if (!oprUna(r, 'novs', oprMias(r).concat([{ t: new Date().toISOString(), x: t }]).slice(-40), 1)) return; U.nota = ''; U.anota = false; oprPinta(r.id); toast(M ? 'Anotado. La oficina ya lo ve.' : 'Anotado. El asesor ya lo ve.'); };
      i.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); va(); } });
      H.push(el('div', { class: 'opr-an' }, i, el('button', { type: 'button', class: 'btn sm-btn primary', text: 'Guardar', onclick: va }), siempre ? null : el('button', { type: 'button', class: 'btn sm-btn ghost', text: 'Cancelar', onclick: function () { U.anota = false; oprPinta(r.id); } })));
    }
    if (L.length) H.push(el('ul', { class: 'opr-nv' }, (U.todas ? L : L.slice(0, 2)).map(function (n) {
      return el('li', {}, el('span', { class: 'sm', text: [n.t ? dmy(isoLoc(new Date(n.t)).slice(0, 10)).slice(0, 5) : 'Antes', n.q].filter(Boolean).join(', ') }), el('span', { text: n.x }), n.mia && !(M && M.preview) ? el('button', { type: 'button', class: 'opr-bo', 'aria-label': 'Borrar esta nota', title: 'Borrar', onclick: function () { var A = oprMias(r); oprUna(r, 'novs', A.filter(function (y) { return y.t !== n.t; })); undoToast('Nota borrada.', function () { oprUna(r, 'novs', A); }); } }, icon('x', 14)) : null);
    })));
    if (L.length > 2) H.push(el('button', { type: 'button', class: 'linkbtn', 'data-f': 'nt', text: U.todas ? 'Ver menos' : 'Ver las ' + L.length + ' notas', onclick: function () { U.todas = !U.todas; oprPinta(r.id); } })); return H.length ? el('div', { class: 'opr-n' }, H) : null;
  }

  /* ----- lo que el asesor le avisa a la oficina ----- */
  function oprCanc() { return el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }); }
  function oprFecha(r) {
    var f = oprFf(r), i = el('input', { type: 'date', min: todayStr(), value: f && f >= todayStr() ? f : '' });
    showModal(f ? 'Nueva fecha de firma' : 'Fecha de firma', el('div', { class: 'field' }, fld('Día', i), el('p', { class: 'sm', text: 'La oficina lo ve al momento y la cambia en la reserva.' })), [oprCanc(), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () { if (!i.value) { i.focus(); return; } var v = i.value; closeModal(true); if (oprPon(r, { fnueva: v, firmo: '' })) toast('La firma queda para el ' + oprDia(v) + '. La oficina ya lo ve.'); } })]);
  }
  function oprCayo(r) {
    var pe = r.estado === 'pendiente', m = '', d = el('textarea', { rows: 2, maxlength: 300, placeholder: pe ? 'Si querés, contá por qué.' : 'Si querés, contá un poco más.' });
    showModal(pe ? 'No la aceptaron' : '¿Por qué se cayó?', el('div', { class: 'field' }, pe ? null : relChips(caidaMots(r).map(function (x) { return [x, x]; }), function () { return m; }, function (x) { m = x; }), fld('Detalle', d), el('p', { class: 'sm', text: 'La oficina lo ve al momento y se ocupa de la reserva y del dinero.' })), [oprCanc(), el('button', { type: 'button', class: 'btn primary', text: 'Avisar a la oficina', onclick: function () {
      var t = d.value.trim(); if (!pe && !m && !t) { toast('Elegí un motivo o contá qué pasó.'); return; } closeModal(true); if (oprPon(r, { cayo: pe ? 'No la aceptaron' + (t ? ': ' + t : '') : [m || 'Se cayó', t].filter(Boolean).join(' · '), firmo: '', acepto: '' })) toast('Listo, la oficina ya lo ve.'); } })]);
  }

  /* ----- contarle al cliente: el mensaje sale armado con lo que está marcado ----- */
  function oprMsg(r, l) {
    var al = oprAl(r), ya = ['La reserva, aceptada'], fa = [], f = oprFf(r), d = dirCorta(r.propiedad || '').split(' · ')[0], q = 'Hola, te cuento cómo viene ' + (al ? 'el alquiler' : l === 'c' ? 'la compra' : 'la venta') + ' de ' + d + '.', ve = r.vence && dayDiff(r.vence) >= 0 ? oprDia(r.vence) : '';
    if (r.estado === 'pendiente') return l === 'c' ? q + '\n\nYa presentamos la reserva y esperamos la respuesta del propietario.' + (ve ? ' Tiene tiempo hasta el ' + ve + '.' : '') + '\n\nApenas conteste te aviso.' : 'Hola, hay una reserva por ' + d + (al ? +r.alqMes ? ', de ' + money(+r.alqMes, r.precioMon || '$') + ' por mes' : '' : +r.precio ? ', de ' + money(+r.precio, r.precioMon || 'U$S') : '') + '.' + (ve ? ' Vence el ' + ve + '.' : '') + '\n\n¿Cuándo te queda bien que lo hablemos?';
    oprLista(r).forEach(function (x) { if (x.e === 3 || x.P.no === l) return; (x.e === 2 ? ya : fa).push(((l === 'c' ? x.P.cc : x.P.cv) || x.P.c)[x.e]); });
    return q + '\n\n*Ya está:*\n' + ya.map(function (t) { return '• ' + t; }).join('\n') + (fa.length ? '\n\n*Falta:*\n' + fa.map(function (t) { return '• ' + t; }).join('\n') : '\n\nEstá todo listo para firmar.') + '\n\n' + (f >= todayStr() ? 'La firma está prevista para el ' + oprDia(f) + '. ' : '') + 'Cualquier duda, escribime.';
  }
  function oprCliente(r) {
    var S = oprLados(r), l = S[0][0], M = window.ASE_MODE, ta = el('textarea', { rows: 13, class: 'opr-msg' }), pi = el('p', { class: 'sm' }), va = function () { var u = segGet(r, 'cli' + l); ta.value = oprMsg(r, l); pi.textContent = (r.estado === 'pendiente' ? '' : 'Sale armado con lo que marcaste. ') + 'Cambiá lo que quieras antes de mandarlo.' + (u ? ' La última vez le escribiste ' + haceTx(haceD(isoLoc(new Date(u)).slice(0, 10))) + '.' : ''); }; va();
    var listo = function () { if (!(M && M.preview)) oprUna(r, 'cli' + l, new Date().toISOString()); };
    showModal('Contarle al cliente cómo viene', el('div', { class: 'field' }, S.length > 1 ? relChips(S, function () { return l; }, function (k) { l = k; va(); }) : null, fld('Mensaje para ' + (S.length > 1 ? 'mandar' : 'el ' + S[0][1].toLowerCase()), ta), pi), [el('button', { type: 'button', class: 'btn', text: 'Copiar', onclick: function () { copyText(ta.value); listo(); closeModal(true); } }), el('a', { class: 'btn primary', href: '#', target: '_blank', rel: 'noopener', onclick: function (ev) { if (M && M.preview) { ev.preventDefault(); oprVista(); return; } ev.currentTarget.setAttribute('href', 'https://wa.me/?text=' + encodeURIComponent(ta.value)); setTimeout(function () { listo(); closeModal(true); }, 60); } }, icon('chat', 17), 'Elegir el chat')]);
  }
  /* cuánto cambió desde la última vez que le contó */
  function oprNuevo(r) { var c = oprLados(r).map(function (x) { return segGet(r, 'cli' + x[0]); }).filter(Boolean).sort().pop(); if (!c || r.estado === 'pendiente') return 0; return oprLista(r).filter(function (x) { return (x.e === 1 || x.e === 2) && oprCua(r, x.k) > c; }).length + (r.estadoEl > c ? 1 : 0) + (segGet(r, 'fnueva') && oprCua(r, 'fnueva') > c ? 1 : 0); }

  /* ----- la tarjeta ----- */
  function oprCorta(f) { return dmy(String(f).slice(0, 10)).slice(0, 5); }
  /* con foto, la foto; si la propiedad no es nuestra, lo que falta para la firma */
  function oprFoto(r) {
    var p = capDeX(r), F = p ? fotosDe(p) : [], n = oprDd(r), t = n == null ? 'Sin fecha de firma' : n > 1 ? 'días para la firma' : n === 1 ? 'Mañana es la firma' : n === 0 ? 'Hoy es la firma' : 'La firma era ' + relElDia(oprFf(r));
    return F[0] ? el('div', { class: 'cpt-f' }, cptFoto(F[0], esMovil()), n != null && n >= 0 ? el('span', { class: 'cpt-d', text: n > 1 ? 'Firma en ' + n + ' días' : t }) : null) : el('div', { class: 'cpt-f opr-dd' }, n > 1 ? el('b', { text: String(n) }) : icon(n == null ? 'calendar' : 'flag', 30), el('span', { text: t }));
  }
  function oprNodo(cls, b, t, s) { return el('div', { class: 'cpt-p ' + cls }, el('b', {}, b), el('span', { text: t }), s ? el('span', { class: 's', text: s }) : null); }
  function oprCamino(r) {
    var al = oprAl(r), ac = r.estado === 'aceptada', k = oprCuenta(r), g = oprIt(r, al ? 'garantia' : 'refuerzo'), dd = oprDd(r), f = oprFf(r), i = retInfo(r), P = r.pagos || [], rf = P.filter(function (p) { return p.tipo === 'refuerzo' && +p.monto; })[0], p0 = P.filter(function (p) { return p.tipo !== 'refuerzo' && +p.monto; })[0];
    var a = r.estadoEl && ac ? isoLoc(new Date(r.estadoEl)).slice(0, 10) : '', d = a && r.fecha ? Math.round((parseDay(a) - parseDay(String(r.fecha).slice(0, 10))) / 864e5) : null, re = !al && rf && g.e === 2;
    return el('div', { class: 'cpt-r', role: 'group', 'aria-label': 'Por dónde va' }, oprNodo('ya', r.fecha ? oprCorta(r.fecha) : icon('check', 20), 'Reserva', p0 ? money(p0.monto, p0.moneda) : i.monto || ''),
      oprNodo(ac ? 'ya' : '', a ? oprCorta(a) : icon(ac ? 'check' : 'clock', 20), ac ? 'Aceptada' : 'Respuesta', !ac ? r.vence ? 'vence ' + relFecha(r.vence) : 'pendiente' : d == null || d < 0 ? '' : d === 0 ? 'el mismo día' : d === 1 ? 'al otro día' : 'en ' + d + ' días'),
      oprNodo(g.e >= 2 ? 'ya' : g.e ? 'med' : '', re && rf.fecha ? oprCorta(rf.fecha) : icon(g.e >= 2 ? 'check' : 'clock', 20), al ? 'Garantía' : 'Refuerzo', re ? money(rf.monto, rf.moneda) : g.e ? g.t.toLowerCase() : 'pendiente'),
      oprNodo(k[0] === k[1] ? 'ya' : k[0] ? 'med' : '', k[1] ? k[0] + ' de ' + k[1] : icon('check', 20), 'Papeles', k[1] ? k[0] === k[1] ? 'completos' : 'listos' : 'no lleva'),
      oprNodo('fin' + (dd != null && dd <= 0 ? ' ya' : ''), f ? oprCorta(f) : icon('flag', 21), 'Firma', dd == null ? 'sin fecha' : dd > 1 ? 'en ' + dd + ' días' : dd === 1 ? 'mañana' : dd === 0 ? 'hoy' : 'era la prevista'));
  }
  function oprPlatas(r, a) {
    var M = window.ASE_MODE, al = oprAl(r), m = oprPlata(r, a), i = retInfo(r), pd = G.retiros.filter(function (x) { return x.res === r.id && retAbiertos(x); })[0], q = ngLado(r, a.id);
    var cu = !i.nuestra ? '' : pd ? { pendiente: 'Pedido a la oficina', reprogramado: 'Te propusieron otro día', confirmado: 'Listo para retirar' }[pd.estado] || pd.estado : { asesor: M ? 'Lo tenés vos' : 'Lo tiene el asesor', oficina: 'En la oficina', retirado: 'En la oficina', banco: 'En el banco', entregado: 'Ya se retiró' }[i.cust] || '';
    return el('div', { class: 'cpt-v' }, m > 1 ? el('span', { class: 'sm', text: M ? 'Cuando se firme, cobrás' : 'Cuando se firme, cobra' }) : null, el('div', { class: 'cpt-pr' }, el('b', { text: m > 1 ? usd(Math.round(m)) : r.precio ? money(r.precio, r.precioMon || 'U$S') : '' })),
      el('span', { class: 'sm', text: (al ? 'Alquiler' : 'Venta') + (r.precio && m > 1 ? ' de ' + money(r.precio, r.precioMon || 'U$S') + (al ? ' en total' : '') : '') + '. ' + (q === 'vc' ? 'Las dos partes son ' + (M ? 'tuyas' : 'suyas') + '.' : (M ? 'Representás al ' : 'Representa al ') + (q === 'v' ? 'propietario' : al ? 'inquilino' : 'comprador') + '.') }),
      cu ? el('div', { class: 'cpt-g opr-g' }, el('span', { class: 'i' }, el('span', { text: 'Dinero de la reserva' }), el('b', { text: cu })), pd ? el('span', { class: 'sm', text: 'Para el ' + retCuando(pd) }) : null, !M ? null : i.cust === 'asesor' ? el('span', { class: 'sm', text: 'Cuando puedas, llevalo a la oficina.' }) : pd ? el('button', { type: 'button', class: 'linkbtn', text: 'Ver el pedido', onclick: function () { var s = document.querySelector('#gpBody .ret-sec'); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }) : RET_OK_CUST[i.cust] ? el('button', { type: 'button', class: 'linkbtn', text: 'Pedir retiro o cambio', onclick: function () { if (!oprVista()) retForm(r.id); } }) : null) : null);
  }
  function oprMas(r) {
    var ac = r.estado === 'aceptada', si = function (f) { return function () { if (!oprVista()) f(); }; };
    return [ac ? { label: oprFf(r) ? 'Cambió la fecha de firma' : 'Poner la fecha de firma', fn: si(function () { oprFecha(r); }) } : { label: 'Ya la aceptaron', fn: si(function () { if (oprUna(r, 'acepto', 'si')) toast('Listo, la oficina ya lo ve.'); }) }, ac ? { label: 'Ya se firmó', fn: si(function () { if (oprUna(r, 'firmo', 'si')) toast('¡Felicitaciones! La oficina ya lo ve.'); }) } : null, { sep: true }, { label: ac ? 'Se cayó' : 'No la aceptaron', fn: si(function () { oprCayo(r); }) }].filter(Boolean);
  }
  function oprPie(r) {
    var M = window.ASE_MODE, U = oprU(r.id), nv = M ? oprNuevo(r) : 0, d = function () { docModal({ c: 'reservas', id: r.id }); }, m = M ? cptAc('dots', 'Más', null, 'cpt-mas') : null, c = M ? cptAc('send', 'Contarle al cliente', function () { oprCliente(r); }) : null, B;
    if (m) { m.setAttribute('aria-haspopup', 'menu'); m.setAttribute('aria-label', 'Otras opciones de ' + dirCorta(r.propiedad || '')); m.addEventListener('click', function () { openMenu(m, oprMas(r)); }); } if (nv) c.append(el('span', { class: 'opr-nu', text: nv === 1 ? '1 novedad' : nv + ' novedades', title: 'Lo que cambió desde la última vez que le escribiste' }));
    B = [c, docAseOn() || !M ? cptAc('file', 'Documentos', d) : null, cptAc('edit', 'Anotar algo', function () { if (U.anota) { U.anota = false; oprPinta(r.id); } else oprAnota(r); }), m, M ? null : cptAc('ext', 'Abrir la reserva', function () { openRes(r.id); })].filter(Boolean); B.forEach(function (b, i) { b.setAttribute('data-f', 'a' + i); });
    return el('div', { class: 'cpt-z' }, el('div', { class: 'cpt-a' }, B), docAseOn() || !M ? el('div', { class: 'opr-d', 'data-pas': r.id }) : null);
  }
  /* ----- plegada: lo justo para saber cómo viene. Con más de una vienen así; un toque la abre y queda abierta ----- */
  function oprModo() { return OPR_N.v || (OPR_N.v = lsGet('juntos-opr') === 'ta' ? 'ta' : 'li'); }
  function oprAb(r) { var U = oprU(r.id); return U.on == null ? OPR_N.n < 2 || oprModo() === 'ta' : U.on; }
  function oprAbre(r, si) { var U = oprU(r.id); U.on = si; if (si) U.ver = true; oprPinta(r.id); if (si) pasEnRes(); }
  function oprPleg(r, a) {
    var s = oprSigue(r), n = oprDd(r), al = oprAl(r), m = oprPlata(r, a), M = window.ASE_MODE, es = r.estado !== 'aceptada', d = dirCorta(r.propiedad || '') || 'Sin dirección', f = oprFf(r);
    var t = es ? [icon('clock', 22), 'En espera'] : n == null ? [icon('calendar', 22), 'Sin fecha'] : n > 1 ? [el('b', { text: String(n) }), 'días'] : [icon('flag', 22), n === 1 ? 'Mañana' : n === 0 ? 'Hoy' : 'Era el ' + oprCorta(f)];
    var b = el('button', { type: 'button', class: 'cpt-ab', 'aria-expanded': 'false', 'aria-label': 'Ver todo de ' + d, 'data-f': 'abre' }, icon('chev', 18));
    var c = el('article', { class: 'opr opl' + (es ? ' esp' : ''), 'data-opr': r.id, onclick: function () { oprAbre(r, true); } }, el('div', { class: 'opl-d' }, t[0], el('span', { text: t[1] })),
      el('div', { class: 'opl-n' }, el('h4', { text: d }), el('span', { class: 'sm', text: (al ? 'Alquiler' : 'Venta') + (r.localidad ? ' en ' + r.localidad : '') + (f && !es ? ', firma el ' + oprCorta(f) : '') })),
      el('div', { class: 'opl-s' }, el('span', { class: 'opl-c', 'aria-hidden': 'true' }, Array.prototype.map.call(oprCamino(r).children, function (x) { return el('i', { class: x.className.replace('cpt-p', '').trim() }); })), el('span', { text: s.t })),
      el('div', { class: 'opl-p' }, el('b', { text: m > 1 ? usd(Math.round(m)) : r.precio ? money(r.precio, r.precioMon || 'U$S') : '' }), m > 1 ? el('span', { class: 'sm', text: M ? 'cobrás al firmar' : 'cobra al firmar' }) : null), b);
    c.__hace = function (x) { return oprCard(x, a); }; return c;
  }
  function oprCard(r, a) {
    if (!oprAb(r)) return oprPleg(r, a); var U = oprU(r.id), al = oprAl(r), dd = oprDd(r), ver = U.ver == null ? U.ver = r.estado === 'aceptada' && (OPR_N.n <= 2 || (dd != null && dd <= 15)) : U.ver, ot = r.conN || (r.asesorIds || []).filter(function (x) { return x !== a.id; }).map(aseName).filter(Boolean).join(' y ');
    var c = el('article', { class: 'cpt opr', 'data-opr': r.id }, oprFoto(r), el('div', { class: 'cpt-m' }, el('div', { class: 'cpt-n' }, el('h4', { text: dirCorta(r.propiedad || '') || 'Sin dirección' }), el('span', { class: 'sm', text: (al ? 'Alquiler' : 'Venta') + (r.localidad ? ' en ' + r.localidad : '') + (ot ? ', con ' + ot : '') })), oprCamino(r)), oprPlatas(r, a), oprTira(r),
      el('div', { class: 'opr-p' }, el('button', { type: 'button', class: 'opr-h', 'aria-expanded': String(!!ver), 'data-f': 'ver', onclick: function () { U.ver = !ver; oprPinta(r.id); } }, el('b', { text: 'Lo que hace falta para firmar' }), el('span', { class: 'opr-ba', 'aria-hidden': 'true' }, el('i', { style: 'width:' + oprAvance(r) + '%' })), icon('chev', 18)), ver ? oprPapeles(r) : null, oprNotas(r)), oprPie(r), OPR_N.n > 1 ? el('button', { type: 'button', class: 'cpt-ab opl-x', 'aria-expanded': 'true', 'aria-label': 'Plegar ' + dirCorta(r.propiedad || ''), 'data-f': 'abre', onclick: function () { oprAbre(r, false); } }, el('span', { text: 'Plegar' }), icon('chev', 18)) : null);
    c.__hace = function (x) { return oprCard(x, a); }; return c;
  }
  /* las que el asesor marcó reservadas en su captación (48_reservar.js) y la oficina todavía no cargó: un renglón, para que sepa que el aviso llegó */
  function oprEspera(a) { var V = {}; return !window.ASE_MODE ? [] : aseCapList(a).map(function (p) { var u = !V[p.tid] && (V[p.tid] = 1) && rsvPend(p); return u ? el('div', { class: 'cpt-s opr-es' }, el('i', {}, icon('clock', 16)), el('span', {}, el('b', { text: dirCorta(p.dir || p.titulo || '') }), '. Avisaste ' + haceTx(haceD(u.t)) + ' que se reservó. Cuando la oficina cargue los datos, la seguís desde acá.')) : null; }).filter(Boolean); }
  function oprSec(a) {
    var M = window.ASE_MODE, L = G.reservas.filter(function (x) { return (x.asesorIds || []).indexOf(a.id) >= 0 && oprViva(x); }).sort(function (x, y) { return (oprFf(x) || '9999') < (oprFf(y) || '9999') ? -1 : 1; }), V = L.filter(function (x) { return !oprAl(x); }), Q = L.filter(oprAl), H = [el('div', { class: 'cpt-ct' }, el('h3', { text: 'Operaciones en curso' }), L.length > 1 ? el('div', { class: 'seg cpt-sg', role: 'group', 'aria-label': 'Cómo verlas' }, [['li', 'Resumen'], ['ta', 'Completas']].map(function (x) { var on = oprModo() === x[0]; return el('button', { type: 'button', class: 'st' + (on ? ' on' : ''), 'aria-pressed': String(on), text: x[1], onclick: function () { OPR_N.v = x[0]; lsSet('juntos-opr', x[0]); L.forEach(function (r) { oprU(r.id).on = null; }); gFill(); } }); })) : null)]; OPR_N.n = L.length; OPR_N.k = oprHuella();
    var W = oprEspera(a); if (!L.length) return el('section', { class: 'g-sec opr-sec' }, H, W.length ? W : el('p', { class: 'cpt-ca', text: M ? 'Cuando tengas una reserva, acá vas a ver por dónde va, qué falta para firmar y cuánto cobrás.' : 'No tiene reservas en curso.' }));
    var suma = function (X) { return X.reduce(function (t, r) { return t + oprPlata(r, a); }, 0); }, grupo = function (X, uno, mas) { var t = suma(X); return !X.length ? [] : [el('div', { class: 'opl-h' }, el('b', { text: X.length === 1 ? uno : X.length + ' ' + mas }), t > 1 ? el('span', {}, X.length === 1 ? 'Cuando se firme, ' : 'Cuando se firmen, ', M ? 'cobrás ' : 'cobra ', el('b', { text: usd(Math.round(t)) })) : null)].concat(X.map(function (r) { return oprCard(r, a); })); };
    H.push(el('p', { class: 'cpt-ca', text: (L.length > 1 ? 'Tocá una para ver qué falta. ' : '') + (M ? 'Lo que marcás acá, la oficina lo ve al momento.' : 'Lo que marcás acá, el asesor lo ve al momento.') }));
    return el('section', { class: 'g-sec opr-sec' }, H, W, grupo(V, 'Una venta', 'ventas'), grupo(Q, 'Un alquiler', 'alquileres'));
  }
  /* en «Mis operaciones» va arriba de todo, y reemplaza a la planilla de seguimiento y a la lista de documentos: dicen lo mismo, junto */
  aseOps = (function (o) { return function (a) { var x = o.apply(this, arguments); try { var P = $('#gpBody .g-pane'); if (P) { var s = oprSec(a), rt = P.querySelector('.ret-sec'); P.querySelectorAll('.seg-sec, .pas-mis').forEach(function (n) { n.remove(); }); P.prepend(s); if (rt) s.after(rt); pasEnRes(); } } catch (e) { console.error('Operaciones en curso', e); } return x; }; })(aseOps);

  /* ----- si la llevan dos asesores, cada uno ve también lo que marcó el otro (menos lo que le escribió a su cliente) ----- */
  buildPortal = (function (o) { return function (a) {
    var P = o.apply(this, arguments); try { (P.reservas || []).forEach(function (x) {
      var r = gGet('reservas', x.id), O = r ? (r.asesorIds || []).filter(function (i) { return i !== a.id; }) : [], nv = []; if (!O.length) return; x.conN = O.map(aseName).filter(Boolean).join(' y '); x.docs = x.docs || {}; x.docsT = x.docsT || {};
      (G.resseg || []).forEach(function (s) { if (s.res !== r.id || O.indexOf(s.ase) < 0 || !s.v) return; Object.keys(s.v).forEach(function (k) { if (k === 'novs') { (s.v.novs || []).forEach(function (n) { nv.push({ t: n.t, x: n.x, q: pri(aseName(s.ase)) }); }); return; } var t = (s.t || {})[k] || ''; if (!/^cli/.test(k) && t > (x.docsT[k] || '')) { x.docs[k] = s.v[k]; x.docsT[k] = t; } }); }); if (nv.length) x.novsA = nv;
    }); } catch (e) { console.error(e); } return P;
  }; })(buildPortal);

  /* ----- la oficina: lo mismo, adentro de la reserva ----- */
  function oprPanel(r) { var s = oprSigue(r), n = el('div', { class: 'opr-pa', 'data-opr': r.id }, s.c === 'res' || s.q ? oprTira(r) : null, oprPapeles(r), oprNotas(r, 1)); n.__hace = oprPanel; return n; }
  gFill = (function (o) { return function () {
    oprFechas(); var x = o.apply(this, arguments); try { var s = !window.ASE_MODE && gOpen && gOpen.t === 'res' && gOpen.id && document.querySelector('#gpBody .seg-res'), r = s && gGet('reservas', gOpen.id); if (s && r && !s.querySelector('.opr-pa')) s.replaceChildren(el('h3', { class: 'g-sec-h', text: 'Seguimiento de la operación' }), el('p', { class: 'sm', text: 'Lo comparten con el asesor: lo que marca uno lo ve el otro.' }), oprPanel(r)); } catch (e) { console.error('Seguimiento', e); } return x;
  }; })(gFill);
  /* si la oficina cambia la fecha, la que había avisado el asesor ya está resuelta */
  gUpd = (function (o) { return function (n, id, f) { if (n === 'reservas' && f && 'fechaFirma' in f && !window.ASE_MODE) { var r = gGet('reservas', id); if (r && segGet(r, 'fnueva')) { f.docs = Object.assign({}, r.docs, f.docs, { fnueva: '' }); f.docsT = Object.assign({}, r.docsT, f.docsT, { fnueva: new Date().toISOString() }); } } return o.apply(this, arguments); }; })(gUpd);

  /* lo que avisa el asesor aparece en el Inicio de la oficina hasta que se resuelve; las notas, en la campanita */
  function oprAvisos(r) {
    var fn = segGet(r, 'fnueva'), d = r.propiedad || 'sin dirección', ca = segGet(r, 'cayo'), pe = r.estado === 'pendiente';
    return ca ? [3, (pe ? 'No la aceptaron: ' : 'Se cayó: ') + d, ca, 'cayo'] : pe ? oprSi(r, 'acepto') ? [3, 'Aceptaron la reserva: ' + d, 'Pasala a aceptada.', 'acepto'] : null : oprSi(r, 'firmo') ? [3, 'Ya se firmó: ' + d, 'Falta cargar el cierre.', 'firmo'] : fn && fn >= todayStr() && fn !== String(r.fechaFirma || '').slice(0, 10) ? [2, 'Cambia la firma: ' + d, 'Pasa al ' + dmy(fn) + '.', 'fnueva'] : null;
  }
  paraHoy = (function (o) { return function () {
    var L = o.apply(this, arguments); try { if (!window.ASE_MODE && canGestion()) { G.reservas.forEach(function (r) {
      var x = oprViva(r) && oprAvisos(r); if (!x) return; if (x[3] === 'firmo') L = L.filter(function (y) { return y.txt !== 'Firma prevista vencida: ' + r.propiedad && y.txt !== 'Confirmar cierre: ' + r.propiedad; }); L.push({ n: x[0], txt: x[1], sub: 'Lo avisó ' + aseNames(r.asesorIds) + '. ' + x[2], fn: function () { setView('res'); openRes(r.id); }, btn: 'Abrir' });
    }); L.sort(function (a, b) { return b.n - a.n; }); } } catch (e) { console.error(e); } return L;
  }; })(paraHoy);
  ofiQue = (function (o) { return function (t) { return /^(Aceptaron la reserva|No la aceptaron|Se cayó|Cambia la firma|Ya se firmó): /.test(t) ? 'papeles' : o.apply(this, arguments); }; })(ofiQue);
  /* si ya avisó que se firmó, no hace falta recordar que se firma en unos días */
  ofiItems = (function (o) { return function () { var L = o.apply(this, arguments); try { G.reservas.forEach(function (r) { if (rActive(r) && oprSi(r, 'firmo')) { var d = ': ' + dirCorta(r.propiedad || ''); L = L.filter(function (x) { return !/^Firma prevista el /.test(x.t) || String(x.t).slice(-d.length) !== d; }); } }); } catch (e) {} return L; }; })(ofiItems);
  NOTIF_T.push(['operacion', 'Operaciones: lo que anotan y avisan los asesores']);
  notifItems = (function (o) { return function () {
    var L = o.apply(this, arguments), c = gConf.notif, lim = new Date(Date.now() - 30 * 864e5).toISOString(); if (c && c.operacion && !notifPara('operacion', notifKey())) return L;
    try { (G.resseg || []).forEach(function (s) {
      var r = gGet('reservas', s.res), v = s.v || {}, q = aseName(s.ase) || 'Un asesor', d = r && dirCorta(r.propiedad || ''), x = function (id, t, a, b) { if (t && t > lim) L.push({ tipo: 'operacion', id: 'op:' + s.id + ':' + id, t: t, txt: a, sub: b, open: function () { setView('res'); openRes(r.id); } }); }; if (!r) return;
      (Array.isArray(v.novs) ? v.novs : []).forEach(function (n) { x(n.t, n.t, q + ' anotó en ' + d, n.x); }); [['acepto', 'avisó que aceptaron la reserva'], ['firmo', 'avisó que se firmó'], ['cayo', 'avisó que ' + (r.estado === 'pendiente' || r.estado === 'rechazada' ? 'no la aceptaron' : 'se cayó')], ['fnueva', 'cambió la fecha de firma']].forEach(function (k) { if (v[k[0]]) x(k[0], (s.t || {})[k[0]], q + ' ' + k[1], d + (k[0] === 'fnueva' ? ', al ' + dmy(v.fnueva) : '')); });
    }); L.sort(function (a, b) { return a.t < b.t ? 1 : -1; }); } catch (e) { console.error(e); } return L;
  }; })(notifItems);
  /* y lo que anota la oficina, en los Avisos del asesor */
  aseAvisos = (function (o) { return function (aid) {
    var L = o.apply(this, arguments), lim = new Date(Date.now() - 45 * 864e5).toISOString(); try { G.reservas.forEach(function (r) { if ((r.asesorIds || []).indexOf(aid) < 0) return; (Array.isArray((r.docs || {}).novs) ? r.docs.novs : []).forEach(function (n) { if (n.t > lim) L.push({ id: 'on' + r.id + n.t, t: n.t, txt: 'La oficina anotó algo en ' + dirCorta(r.propiedad || ''), sub: n.x, tab: 'ops' }); }); }); L.sort(function (a, b) { return a.t < b.t ? 1 : -1; }); } catch (e) { console.error(e); } return L;
  }; })(aseAvisos);
  /* en el Inicio del asesor, con la firma cerca: lo que falta, y un botón que lleva a la tarjeta */
  function oprIr(id) { return function () { var U = oprU(id); U.on = U.ver = true; diaIr('ops')(); setTimeout(function () { var n = Array.prototype.filter.call(document.querySelectorAll('.opr[data-opr]'), function (x) { return x.getAttribute('data-opr') === id; })[0]; if (n) n.scrollIntoView({ block: 'start' }); }, 60); }; }
  diaItems = (function (o) { return function (a) {
    var L = o.apply(this, arguments); try { G.reservas.forEach(function (r) {
      var d = dirCorta(r.propiedad || ''), dd = oprDd(r), s, k, t; if ((r.asesorIds || []).indexOf(a.id) < 0 || r.estado !== 'aceptada' || !oprViva(r) || dd == null || dd > 15) return; s = oprSigue(r); k = L.filter(function (x) { return x.ico === 'key' && String(x.t).slice(-d.length) === d; })[0]; t = s.c === 'res' || dd <= 0 || s.c === 'listo' ? s.t : oprToco(r) ? s.t : 'Marcá lo que ya tenés y te digo qué falta para firmar.';
      if (k) { k.s = t; k.fn = oprIr(r.id); } else if (dd < 0 && dd >= -10 && s.c !== 'res') L.push({ n: 87, ico: 'key', tono: 'a', t: '¿Se firmó ' + d + '?', s: 'Estaba prevista para el ' + oprDia(oprFf(r)) + '.', btn: 'Contar', fn: oprIr(r.id) }); else if (dd > 5 && (!oprToco(r) || s.e === 0 || s.q)) L.push({ n: 56, ico: 'key', tono: 'o', t: 'Firma en ' + dd + ' días: ' + d, s: t, btn: 'Ver', fn: oprIr(r.id) });
    }); } catch (e) { console.error('Operaciones en Inicio', e); } return L;
  }; })(diaItems);
