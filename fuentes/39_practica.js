  /* ===================== Objeciones para practicar: una por semana en la pantalla de la reunión =====================
     Son 52, una para cada semana del año. Las escribió Claude: son las típicas del oficio, con tres ideas para responder. La oficina suma las propias en reunion/{id}
     { k: 'obj', q, o: qué dice, r: [ideas], por, creado }: salen de a una por semana, desde la siguiente a la que se cargó, y después sigue la lista. En ajustes/gestion.reunion.pra
     queda la que se eligió a mano para una semana, { w, i }.
       q  v propietario que vende · c comprador · p propietario que alquila · i quien busca alquilar */
  var PRA_Q = { v: ['Un propietario te dice', 'Quien vende'], c: ['Un comprador te dice', 'Quien compra'], p: ['Un propietario que alquila te dice', 'Dueño que alquila'], i: ['Alguien que busca alquilar te dice', 'Quien busca alquilar'] };
  /* las últimas doce son las primeras que hubo: van al final para que después de la del cartel arranquen las nuevas */
  var PRACT = [
    ['v', 'Traeme un comprador y te firmo', ['Sin la autorización no la podés publicar: contáselo así de simple.', 'Contale qué hacés la primera semana, paso por paso.', 'Proponé un plazo corto y una fecha para revisar juntos cómo viene.']],
    ['c', 'Me gusta, pero quiero ver más', ['«¿Qué te falta ver para decidir?»', 'Que la compare con las que ya vio: qué tiene y qué no.', 'Proponé dos más, elegidas por lo que te dijo, y una fecha.']],
    ['v', 'Mi vecino la vendió mucho más cara', ['Pedile la dirección y fijate si está el dato de cierre.', 'Comparen estado, metros, piso y cochera, una cosa por vez.', '«¿La miramos al lado de tres que se vendieron este año?»']],
    ['p', 'Tengo miedo de que no me paguen', ['Preguntá si ya le pasó: ahí está lo que más le preocupa.', 'Contale cómo se miran los ingresos y qué garantías hay.', 'Explicá qué se hace si hay un atraso, antes de que lo pregunte.']],
    ['v', 'No tengo apuro', ['Preguntá qué va a hacer cuando venda: ahí aparece el plazo de verdad.', 'Un aviso que lleva meses pierde fuerza, aunque no haya apuro.', 'Acordá el precio y el día en que lo van a revisar.']],
    ['c', '¿Por qué tengo que pagar comisión si compro?', ['Contá qué hacés por él: papeles, negociación y acompañarlo hasta la escritura.', 'Decilo en la primera charla, no en la reserva.', 'Dale el número completo de la compra, con todos los gastos.']],
    ['v', 'Ya tuve una mala experiencia con una inmobiliaria', ['Pedile que te cuente y no lo interrumpas.', 'Preguntá qué tendría que pasar esta vez para que quede conforme.', 'Anotalo y dejalo como compromiso: cada cuánto le informás y por dónde.']],
    ['c', 'Voy a esperar a que bajen', ['Preguntá cuánto tendría que bajar para que compre.', 'Mostrale cómo se movió el valor en el último año.', 'Hablen de lo que cambia mientras espera: el alquiler, el crédito, la que le gustó.']],
    ['v', 'El precio no se toca', ['No lo discutas el primer día: acordá qué van a mirar para saber si está bien.', 'Muchas vistas y pocas consultas suele ser precio.', 'Volvé a los 20 días con los números, y que decida él.']],
    ['v', 'Publicala sin precio', ['Muchos filtran por precio: sin el dato, ni la ven.', 'Quien llama solo para preguntar cuánto sale, muchas veces no llega.', 'Si es por discreción, buscá qué prefiere no mostrar. La dirección, por ejemplo.']],
    ['c', 'No quiero dejar una reserva sin saber si aceptan', ['La reserva es justamente para preguntarle en serio al dueño.', 'Si no acepta, se devuelve: mostrale dónde lo dice.', 'Leé el documento con él antes de que firme.']],
    ['v', 'Bajame la comisión y te la doy hoy', ['Agradecé la confianza y volvé a lo que incluye el servicio.', 'Preguntá si es por el costo o porque no ve la diferencia.', 'Si algo se conversa, que sea a cambio de algo: plazo, precio o exclusividad.']],
    ['p', 'Prefiero dejarla vacía', ['Hagan la cuenta de un año: expensas, impuestos y lo que no entra.', 'Preguntá qué le pasó antes: casi siempre hay una mala experiencia.', 'Proponé condiciones claras: plazo, ajuste y garantía.']],
    ['c', 'La vi más barata en otra inmobiliaria', ['Pedile el aviso y chequealo: puede estar vencido.', 'Hablá con el dueño hoy mismo para confirmar el precio.', 'Contestale rápido y con el dato, aunque no te favorezca.']],
    ['v', 'Todas las inmobiliarias hacen lo mismo', ['No lo discutas: preguntá qué esperaba de la anterior y no tuvo.', 'Mostrale un informe de verdad: visitas, consultas y qué dijeron.', 'Elegí una sola cosa que hagas distinto y contala con un ejemplo.']],
    ['v', 'La familia todavía no se puso de acuerdo', ['Preguntá quiénes deciden y ofrecé una reunión con todos.', 'Llevá la tasación por escrito: con un papel adelante se discute mejor.', 'Averiguá en qué están los papeles, si hay una sucesión.']],
    ['c', '¿Cuánto baja el dueño?', ['No adelantes una rebaja que no te autorizaron.', '«¿Cuánto estarías dispuesto a ofrecer hoy?»', 'Llevá la charla a una oferta por escrito.']],
    ['v', 'No quiero ordenar para las fotos', ['Mostrale dos avisos parecidos: uno ordenado y otro no.', 'Dale una lista corta: mesadas libres, camas hechas y luces prendidas.', 'Es una mañana de trabajo, y las fotos quedan hasta que se venda.']],
    ['i', 'No tengo garantía propietaria', ['Contale qué otras garantías acepta el dueño.', 'Pedile los recibos antes de la visita, así nadie pierde tiempo.', 'Presentale al dueño el caso completo: trabajo, ingresos y referencias.']],
    ['v', '¿Por qué tan baja la tasación?', ['No la defiendas: abrí los comparables y recórranlos juntos.', 'Preguntá cuál le parece que no corresponde y por qué.', 'Si aparece un dato nuevo, ajustala: suma confianza.']],
    ['c', 'Tengo que consultarlo con mi familia', ['Ofrecé una segunda visita con todos.', '«¿Qué es lo primero que les vas a contar?» Ahí aparece la duda.', 'Mandale un resumen con fotos, medidas y gastos para que lo muestre.']],
    ['v', 'Me dijeron que con crédito no conviene vender', ['Preguntá qué le preocupa: suele ser el tiempo, o que se caiga.', 'Explicá los pasos: preaprobación, tasación del banco y escritura.', 'Aceptar crédito suma compradores. Pedí la preaprobación antes de reservar.']],
    ['c', '¿Seguro que los papeles están bien?', ['Contale qué se revisó y qué falta, sin vueltas.', 'Ofrecé que los mire su escribano o su abogado antes de reservar.', 'Si hay algo pendiente, que quede por escrito y con un plazo.']],
    ['v', 'Si no se vende en un mes, la saco', ['Preguntá por qué un mes: puede haber una fecha atrás.', 'Contale cuánto están tardando las parecidas.', 'Mostrale por escrito qué van a hacer en esas cuatro semanas.']],
    ['v', 'Primero quiero arreglarla', ['Preguntá cuánto va a gastar y cuánto espera recuperar.', 'Pintura, luz y limpieza suelen rendir. Una cocina nueva, no siempre.', 'Ofrecé mostrarla como está mientras decide, y ver qué dicen.']],
    ['c', 'Las expensas son muy altas', ['Mostrá qué incluyen: agua, seguridad, encargado, espacios comunes.', 'Comparen el gasto total por mes con otra opción, no solo las expensas.', 'Tené la última liquidación a mano antes de la visita.']],
    ['v', 'Si me hacen una oferta baja, ni me la cuentes', ['Explicale que le vas a pasar todas: decidir es de él.', 'Una oferta baja también dice cómo se ve la propiedad desde afuera.', 'Definan antes hasta dónde conversaría y con qué condiciones.']],
    ['p', 'La quiero alquilar más cara', ['Mostrale a cuánto se alquilaron las parecidas, no a cuánto se publican.', 'Un mes vacía suele costar más que esa diferencia.', 'Acordá una fecha para revisar el valor si no hay visitas.']],
    ['c', 'No me dan el crédito por todo lo que necesito', ['Preguntá cuánto le aprobaron y con cuánto cuenta.', 'Rearmá la búsqueda con ese número: zona, metros o estado.', 'Sugerile consultar en otro banco: las condiciones cambian.']],
    ['v', '¿Y si la alquilo hasta que suba?', ['Hagan la cuenta juntos: el alquiler menos los gastos, contra lo que haría con la plata.', 'Preguntá qué necesita resolver: una renta, tiempo o una mudanza.', 'También se puede vender alquilada, pero cambia quién la compra.']],
    ['v', 'Las visitas las hago yo', ['Preguntá qué quiere cuidar: la casa, el horario o qué se cuenta.', 'Con el dueño adelante, el comprador no dice lo que piensa.', 'Ofrecé hacer juntos las primeras y pasarle qué dijo cada uno.']],
    ['c', 'Quiero una a estrenar', ['Preguntá qué busca en lo nuevo: no hacer arreglos, garantía, espacios comunes.', 'Mostrale también una usada en buen estado y vean la diferencia de precio.', 'Comparen metros de verdad: cubiertos, descubiertos y comunes.']],
    ['v', 'Los papeles te los doy cuando haya comprador', ['Un papel que falta puede frenar la venta cuando ya hay una reserva.', 'Con una copia simple de la escritura se adelanta mucho.', 'Explicá quién los va a ver y para qué.']],
    ['i', 'Es mucha plata para entrar', ['Armale la lista completa: mes, depósito, garantía y gastos.', 'Separá lo que se paga una sola vez de lo que se devuelve.', 'Antes de prometer un pago en partes, preguntale al dueño.']],
    ['v', 'No quiero visitas los fines de semana', ['Preguntá qué día y horario le queda cómodo y armen una franja fija.', 'Muchos compradores solo pueden el sábado: contáselo.', 'Ofrecé juntar las visitas en dos horas, así no le toman el día.']],
    ['c', 'Me encanta, pero no tiene cochera', ['Preguntá cuánto usa el auto y dónde lo deja hoy.', 'Averiguá cuánto sale una cochera cerca, para alquilar o comprar.', 'Que compare el total: esta más una cochera, contra otra que ya la tiene.']],
    ['v', 'Prefiero a alguien del barrio', ['Contale qué vendiste cerca y en cuánto tiempo.', 'Mencioná algo de la cuadra que solo sabe quien la conoce.', 'Ofrecé que hable con un cliente tuyo de la zona.']],
    ['c', 'Te ofrezco mucho menos, ¿la tomás?', ['Preguntá cómo llegó a ese número.', 'Que lo ponga por escrito, con forma de pago y plazos.', 'Una oferta seria, con reserva, pesa más que una rebaja grande.']],
    ['v', 'Sacala de los portales, que no se enteren', ['Preguntá de quién se quiere cuidar: a veces alcanza con no poner la dirección.', 'Contale por dónde te llegan las consultas y cuántas se perderían.', 'Ofrecé empezar por tu base de clientes, con una fecha para decidir.']],
    ['c', 'Te llamo yo', ['«Dale. ¿Qué día te viene bien que te escriba, por las dudas?»', 'Dejale algo para pensar: una pregunta o una propiedad nueva.', 'Anotá la fecha en Oportunidades y cumplila.']],
    ['v', 'La quiero publicar más cara y después bajamos', ['Las primeras semanas son las de más visitas: con un precio alto se pierden.', 'Mostrale parecidas que tuvieron que bajar y cuánto tardaron.', 'Acordá una fecha para revisar el precio si no hay consultas.']],
    ['v', 'Otra inmobiliaria me dijo que vale más', ['Preguntá con qué comparables llegó a ese número.', 'Separá lo que se pide de lo que se pagó.', '«¿Buscás el número más alto o el que te hace vender?»']],
    ['v', 'No quiero dar la exclusividad', ['Preguntá qué le preocupa: casi siempre es quedar atado.', 'Con varias inmobiliarias, el mismo aviso aparece a distintos precios.', 'Ofrecé un plazo corto, un plan por escrito y un informe cada 15 días.']],
    ['v', 'Cobran mucha comisión', ['Contá qué incluye: fotos, portales, visitas, filtro de interesados y papeles.', 'Quien no defiende sus honorarios tampoco va a defender tu precio.', 'Comparen lo que le queda en la mano, no el porcentaje.']],
    ['v', 'La vendo yo por mi cuenta', ['Reconocé que se puede y preguntá cómo viene.', 'Hablá del tiempo, de a quién hace pasar y de los papeles.', '«Si en 30 días no salió, ¿lo vemos juntos?»']],
    ['v', 'Lo quiero pensar', ['«Claro. ¿Qué te gustaría pensar: el precio, el momento o con quién?»', 'Resumí en dos líneas lo que ya acordaron.', 'No cortes sin día y hora para volver a hablar.']],
    ['c', 'Primero tengo que vender la mía', ['Ofrecé tasarla esta semana.', 'Contale cómo se encadenan las dos operaciones.', 'Si encontró la que quiere, una reserva sujeta a la venta, con plazo claro.']],
    ['c', 'Está cara', ['«¿Comparada con cuál?»', 'Mostrale una vendida parecida, no una publicada.', 'Si le gusta, que lo diga con una reserva: es la forma de saber qué acepta el dueño.']],
    ['v', 'Prefiero esperar a que mejore el mercado', ['Preguntá qué cambia para su familia si espera un año.', 'Contale cuántas escrituras se firman todos los meses.', 'Proponé estar listo: tasación hecha y papeles al día.']],
    ['v', 'Ya la tengo con otra inmobiliaria', ['Preguntá hasta cuándo es la autorización.', 'No hables mal del colega.', 'Pedí permiso para llamarlo ese día, y agendalo.']],
    ['c', 'Mandame la información por WhatsApp', ['Mandásela y preguntá una sola cosa: «¿es para vivir o para invertir?»', 'Ofrecé dos horarios para verla.', 'Si no contesta, llamalo al día siguiente.']],
    ['v', 'No quiero cartel', ['El cartel les avisa a los vecinos, y los vecinos recomiendan.', 'Ofrecé ponerlo dos semanas y ver qué pasa.', 'Si es por discreción, busquen juntos otra forma.']]
  ];
  function praSem(iso) { return Math.floor((parseDay(String(iso).slice(0, 10)) - new Date(2024, 0, 1)) / 6048e5); }
  function praForma(x, i, w) { return { i: i, q: x[0], o: x[1], r: x[2], w: w }; }
  /* las propias, con la semana que le toca a cada una */
  function praPropias() { var t = 0; return (REU.O || []).slice().sort(function (a, b) { return String(a.creado) < String(b.creado) ? -1 : 1; }).map(function (x) { t = Math.max(t, praSem(dayStr(new Date(x.creado)))) + 1; return { i: x.id, q: x.q, o: x.o, r: x.r || [], w: t, mia: x }; }); }
  function praTodas() { var s = reuSem(), n = PRACT.length; return praPropias().concat(PRACT.map(function (x, k) { return praForma(x, 'b' + k, s + ((k - s % n) + n) % n); })); }
  function praDe(w) {
    var e = reuConf().pra || {}, M = praPropias(), x = e.w === w && (M.filter(function (y) { return y.i === e.i; })[0] || (/^b\d+$/.test(e.i || '') && PRACT[+e.i.slice(1)] && praForma(PRACT[+e.i.slice(1)], e.i, w)));
    return x || M.filter(function (y) { return y.w === w; })[0] || praForma(PRACT[w % PRACT.length], 'b' + (w % PRACT.length), w);
  }
  /* elegir la de esta semana, ver las que siguen y sumar las propias */
  function praVer(fin) {
    var d = $('#modal'), host = el('div', { class: 'pr-w' }), t = 'v', sale = 0; d.classList.add('wide');
    function pie(L) { var a = $('#modalActions'); a.replaceChildren.apply(a, L); }
    function listo() { return el('button', { type: 'button', class: 'btn primary', text: 'Listo', onclick: function () { closeModal(true); } }); }
    function pinta() {
      pie([listo()]); var s = reuSem(), hoy = praDe(s), T = praTodas(), n = {}, prox = [1, 2, 3].map(function (k) { return praDe(s + k); }); T.forEach(function (x) { n[x.q] = (n[x.q] || 0) + 1; }); var mias = T.filter(function (x) { return x.mia; });
      function cuando(x) { return x.i === hoy.i ? 'Esta semana' : x.i === prox[0].i ? 'La que viene' : x.i === prox[1].i ? 'En dos semanas' : x.i === prox[2].i ? 'En tres semanas' : ''; }
      function orden(x) { var k = [hoy.i].concat(prox.map(function (y) { return y.i; })).indexOf(x.i); return k < 0 ? 9 : k; }
      function fila(x) {
        var c = cuando(x), a = el('details', { class: 'pr-1' + (x.i === hoy.i ? ' on' : '') }, el('summary', {}, el('span', { class: 'pr-o', text: '«' + x.o + '»' }), c ? el('span', { class: 'tag' + (x.i === hoy.i ? ' blue' : ''), text: c }) : null), el('ul', {}, x.r.map(function (y) { return el('li', { text: y }); })),
          el('div', { class: 'g-row' }, x.i === hoy.i ? null : el('button', { type: 'button', class: 'btn sm-btn', text: 'Usarla esta semana', onclick: function () { reuPon({ pra: { w: s, i: x.i } }); toast('Listo: esta semana sale esa.'); pinta(); } }), x.mia ? el('button', { type: 'button', class: 'btn sm-btn ghost', text: 'Editar', onclick: function () { alta(x.mia); } }) : null, x.mia ? el('button', { type: 'button', class: 'linkbtn', text: 'Borrar', onclick: function () { borra(x.mia); } }) : null)); return a;
      }
      var V = t === 'm' ? mias : T.filter(function (x) { return t === 'a' ? /[pi]/.test(x.q) : x.q === t; });
      host.replaceChildren(el('div', { class: 'pr-h' }, el('p', { class: 'sm', text: 'Cambia sola todas las semanas y alcanza para un año sin repetir. Podés elegir otra para esta semana y sumar las que les dicen a ustedes.' }), el('button', { type: 'button', class: 'btn sm-btn primary', onclick: function () { alta(null); } }, icon('plus', 15), 'Sumar una')),
        pest([['v', 'Venden', n.v], ['c', 'Compran', n.c], ['a', 'Alquilan', (n.p || 0) + (n.i || 0)], ['m', 'Nuestras', mias.length || null]], t, function (k) { t = k; pinta(); }),
        V.length ? el('div', { class: 'pr-l' }, V.slice().sort(function (a, b) { return orden(a) - orden(b); }).map(fila)) : el('p', { class: 'hint pad', text: 'Todavía no sumaron ninguna. ¿Qué les dijeron esta semana que les costó responder?' }));
    }
    function borra(x) { var c = clone(x); REU.O = REU.O.filter(function (y) { return y.id !== x.id; }); gW(gDb.collection('reunion').doc(x.id).delete()); pinta(); undoToast('Borrada.', function () { REU.O.push(x); delete c.id; gW(gDb.collection('reunion').doc(x.id).set(c)); pinta(); }); }
    function alta(x) {
      var S = { q: x ? x.q : /[vc]/.test(t) ? t : '' }, o = el('input', { type: 'text', maxlength: 80, value: x ? x.o : '', placeholder: 'Con sus palabras: «Me lo ofrecieron por menos»' }), R = [0, 1, 2].map(function (k) { return el('textarea', { rows: 2, maxlength: 140, 'aria-label': 'Idea ' + (k + 1), placeholder: ['Una pregunta para entender qué le preocupa', 'Un dato o un ejemplo', 'El próximo paso'][k], text: x ? (x.r || [])[k] || '' : '' }); }), q = el('div'), av = el('p', { class: 'hint err', role: 'alert', hidden: true });
      function pq() { q.replaceChildren(preg('¿Quién lo dice?', relChips(Object.keys(PRA_Q).map(function (k) { return [k, PRA_Q[k][1]]; }), function () { return S.q; }, function (k) { S.q = k; av.hidden = true; pq(); }))); } pq(); [o].concat(R).forEach(function (y) { y.addEventListener('input', function () { av.hidden = true; }); });
      host.replaceChildren(el('div', { class: 'field pr-f' }, el('b', { text: x ? 'Editar la objeción' : 'Una objeción de ustedes' }), q, fld('Qué dice', o), fld('Ideas para responder', el('div', { class: 'pr-r' }, R)), av)); pie([el('button', { type: 'button', class: 'btn ghost', text: 'Volver', onclick: pinta }), el('button', { type: 'button', class: 'btn primary', text: 'Guardar', onclick: function () {
        function mal(m, i) { av.textContent = m; av.hidden = false; if (i) i.focus(); } var L = R.map(function (y) { return y.value.trim(); }).filter(Boolean), tx = o.value.trim().replace(/^[«"“]+|[»"”]+$/g, ''); if (!S.q) return mal('Elegí quién lo dice.'); if (tx.length < 4) return mal('Falta qué dice.', o); if (!L.length) return mal('Sumá al menos una idea para responder.', R[0]);
        var y = { k: 'obj', q: S.q, o: tx, r: L, por: x ? x.por || '' : meNameSafe(), creado: x ? x.creado : new Date().toISOString() }, id = x ? x.id : 'o' + Date.now().toString(36); REU.O = (REU.O || []).filter(function (z) { return z.id !== id; }).concat([Object.assign({ id: id }, y)]); gW(gDb.collection('reunion').doc(id).set(y)); t = 'm'; pinta();
        if (x) toast('Guardada.'); else { var w = praPropias().filter(function (z) { return z.i === id; })[0].w - reuSem(); toast('Guardada: sale ' + (w === 1 ? 'la semana que viene' : 'en ' + w + ' semanas') + '.', { ms: 9000, action: { label: 'Usarla esta semana', fn: function () { reuPon({ pra: { w: reuSem(), i: id } }); if (host.isConnected) pinta(); } } }); }
      } })]); (S.q ? o : q.querySelector('button')).focus();
    }
    var p = showModal('Objeciones para practicar', host, [listo()]); pinta(); return p.then(function () { if (sale++) return; d.classList.remove('wide'); if (fin) fin(); });
  }
