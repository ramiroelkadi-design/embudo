
  /* ===================== Las señales de cada propiedad =====================
     El precio contra lo que compite (75_precio.js), junto con lo que pasó con el aviso: cuánto hace que está, si bajó, cuántos consultan, cuánto se ve y qué dijeron los que la visitaron.
     Una sola de esas cosas dice poco; juntas, ayudan a saber si es el precio o es otra cosa. Es para el asesor y para la oficina: al propietario no se le manda. */

  /* cuánto más pide que el precio del medio de lo que compite, con las que hace meses que no se venden pesando menos. null: no se buscó todavía o hay pocas */
  function cpDifMed(p) { var x = p && p.tid && p.estado !== 'baja' ? cpDe(capAse(p) || '', p.tid) : null, o = x && cpOp(p); return x && x.n >= 8 && x.q2 && o && +o.precio && (x.m || 'U$S') === (o.mon || 'U$S') ? +o.precio / x.q2 - 1 : null; }
  /* las bajas de precio: cuándo fue la última y cuánto bajó en total. d: null si nunca bajó */
  function senBajas(p, al) {
    var H = (p.precios || []).map(function (h) { var q = (h.ops || []).filter(function (x) { return +x.precio && (al ? /alq/i.test(x.op) && !/temp/i.test(x.op) : /venta/i.test(x.op)); })[0]; return q ? { f: String(h.f || '').slice(0, 10), v: +q.precio, m: q.mon || '' } : null; }).filter(Boolean), u = H[H.length - 1], f = '', i;
    if (u) { H = H.filter(function (h) { return h.m === u.m; }); for (i = 1; i < H.length; i++) if (H[i].f && H[i].v < H[i - 1].v * 0.995) f = H[i].f; } return f ? { d: Math.max(0, haceD(f)), pc: 1 - u.v / Math.max.apply(null, H.map(function (h) { return h.v; })) } : { d: null, pc: 0 };
  }
  function senLapso(d) { var s = Math.round(d / 7), m = Math.round(d / 30.4); return d < 14 ? d + (d === 1 ? ' día' : ' días') : d < 60 ? s + ' semanas' : m < 24 ? m + ' meses' : 'más de 2 años'; }
  /* la lectura. pa: qué parte de lo que compite pide menos · dif: cuánto más pide que el precio del medio · dias publicada (mas: por lo menos) · bd días desde la última baja · c30 consultas del mes (hay: si se saben) · v/sv vistas e i/si interesados contra los parecidos, de Zonaprop · vis visitas, caro, ofe */
  function senLee(x) {
    var L = [], alta = x.pa >= 0.65, baja = x.pa <= 0.35, nueva = x.dias < 30, recien = x.bd != null && x.bd <= 30, menos = +x.si >= 1.6 && x.i < x.si * 0.5, frio = x.dias >= 45 && !recien && (x.hay && x.c30 <= 1 || x.caro >= 2 || menos) || x.dias >= 150 && x.bd == null && !(x.hay && x.c30 >= 4), mov = x.hay && x.c30 >= 4, t;
    L.push(['clock', (x.dias < 1 ? 'Se publicó hoy' : 'Lleva ' + (x.mas && !/^más/.test(senLapso(x.dias)) ? 'más de ' : '') + senLapso(x.dias) + ' publicada') + (x.bd != null ? '. ' + (x.pc >= 0.01 ? 'Bajó ' + pctTxt(x.pc, 0) + ' en total; la última vez, ' : 'Bajó el precio ') + (x.bd < 2 ? 'ayer u hoy' : 'hace ' + senLapso(x.bd)) + '.' : x.dias >= 60 ? (x.mas ? ' y en ese tiempo no bajó el precio.' : ' y no bajó el precio.') : '.')]);
    if (x.hay && x.dias >= 14) L.push(['inbox', (x.c30 ? (x.c30 === 1 ? 'Entró una consulta' : 'Entraron ' + x.c30 + ' consultas') + ' en el último mes.' : 'En el último mes no entraron consultas.') + (menos ? ' En Zonaprop, las parecidas reciben más.' : +x.si >= 1.6 && x.i > x.si * 1.3 ? ' En Zonaprop recibe más que las parecidas.' : '')]);
    if (+x.sv && x.dias >= 14) { if (x.v < x.sv * 0.7) L.push(['eye', 'En Zonaprop la ven menos que a las parecidas.']); else if (x.v > x.sv * 1.3) L.push(['eye', 'En Zonaprop la ven más que a las parecidas.']); }
    if (x.vis) L.push(['user', (x.vis === 1 ? 'La visitó una persona' : 'La visitaron ' + x.vis + ' personas') + (x.caro ? (x.vis === 1 ? ' y le pareció cara' : x.caro === 1 ? ': a una le pareció cara' : ': a ' + x.caro + ' les pareció cara') : '') + (x.ofe ? (x.caro ? ', y ' : x.vis === 1 ? ' y ' : ': ') + (x.ofe === 1 ? (x.vis === 1 ? 'quiere ofertar' : 'una quiere ofertar') : x.ofe + ' quieren ofertar') : '') + '.']);
    t = x.ofe ? 'Hay alguien con ganas de ofertar: conviene esperar esa oferta antes de tocar el precio.'
      : recien && !baja ? 'Bajó hace poco: dale unas semanas antes de sacar conclusiones.'
      : alta && x.dif >= 0.6 ? (mov ? 'Pide mucho más que las parecidas y aun así tiene movimiento: puede ser de otra categoría que las que se comparan.' : 'Pide mucho más que las parecidas. Antes de hablar del precio, conviene revisar que los metros estén bien cargados, y si es de otra categoría: por el edificio, la vista o las terminaciones.')   /* tanta diferencia casi nunca es solo el precio */
      : alta ? (nueva ? 'Arranca entre las más caras. Si en un mes no hay movimiento, lo primero para revisar es el precio.' : frio ? 'Todo apunta al precio: pide más que la mayoría y tiene poco movimiento.' : mov ? 'Pide más que la mayoría y aun así tiene movimiento. Si no llegan ofertas, es el precio.' : 'Pide más que la mayoría: vale la pena conversarlo con el propietario.')
      : baja ? (nueva ? 'Arranca con un precio competitivo.' : frio ? 'El precio no parece ser el problema: conviene empezar por la portada, el título y las fotos.' : 'El precio es competitivo para lo que hay hoy.')
      : frio ? 'El precio está en línea, pero tiene poco movimiento. Conviene empezar por la portada y las fotos; si no cambia, mirar el precio.' : 'El precio está en línea con lo que compite.';
    return { t: t, L: L };
  }
  function senDe(aid, p, r, precio) {
    if (!(r && r.n >= 6) || p.estado === 'baja' || rsvHay(p)) return null; var o = estDe(p), z = o.z || {}, H = visHechas(visDe(aid, p.tid)), al = !capVenta(p), b = senBajas(p, al);
    function cu(re) { return H.filter(function (v) { return re.test(v.res); }).length; }
    return senLee({ pa: cpParte(r, precio), dif: r.q2 ? precio / r.q2 - 1 : 0, dias: o.dias, mas: capAntes(p), bd: b.d, pc: b.pc, hay: consAll().length > 0 || !!(window.ASE_MODE && CONS.listo && !CONS.err), c30: o.c30, v: +z.v || 0, sv: +z.sv || 0, i: +z.i || 0, si: +z.si || 0, vis: H.length, caro: cu(/^caro$/), ofe: cu(/^ofert/) });
  }
  function senBloque(aid, p, r, precio) {
    var S; try { S = senDe(aid, p, r, precio); } catch (e) { console.warn('Las señales', e); } return S ? sect('Qué dicen las señales', [el('p', { class: 'sen-t', text: S.t }), el('ul', { class: 'sen-l' }, S.L.map(function (x) { return el('li', {}, icon(x[0], 17), el('span', { text: x[1] })); })), window.ASE_MODE ? el('p', { class: 'sm', text: 'Esto es para vos: al propietario no se le manda.' }) : null].filter(Boolean)) : null;
  }
  /* en la lista de la oficina, lo mismo: manda lo que compite, no el promedio de las nuestras en esa zona */
  capSalud = (function (o) { return function (p) {
    var L = o.apply(this, arguments), d; try { d = cpDifMed(p); if (d != null) { L = L.filter(function (s) { return !/sobre el m² de la zona$/.test(s[1]); }); if (d >= 0.1) L.push(['warn', d >= 0.6 ? 'Muy arriba de lo que compite' : 'Pide ' + Math.round(d * 100) + '% más que lo que compite']); } } catch (e) {} return L;
  }; })(capSalud);
