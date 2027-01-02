# Modo prueba: una copia aparte de la base, con datos inventados (mundos/prueba). Se ejecuta desde armar.py, con «s» y «rep» a mano.
# El arranque decide a qué copia va cada cosa; los datos, el cartel y lo que simula a Tokko están en prueba.js, que se baja solo en este modo.
rep("""  var cfg = window.FIREBASE_CONFIG;
  var SDK_VERSION""","""  /* ----- modo prueba: todo se lee y se guarda en una copia aparte de la base, con datos inventados -----
     Se entra desde ⋯ → «Usuario de prueba» (?prueba=asesor o ?prueba=oficina) o con un ingreso propio. De la base de verdad se leen solo los modelos
     de documentos y los comparables. Lo que se guarda en el navegador también va aparte. */
  var PRU = (/[?&]prueba=(asesor|oficina)\\b/.exec(location.search) || [])[1] || '', PRU_VER = { modelos: 1, tasbase: 1, induccion: 1 }, PRU_IGUAL = { buzonKeys: 1, buzon: 1 };
  window.PRUEBA = PRU;
  if (PRU) try {
    (function () {
      var P = Storage.prototype, LS = window.localStorage, L = /^(firebase|firestore|embudo-ai|juntos-(theme|pw-mail|login-mail|sin-copia|side|bm-|buz))/; function k(o, n) { return o === LS && !L.test(n) ? 'prueba:' + n : n; }
      ['getItem', 'setItem', 'removeItem'].forEach(function (f) { var o = P[f]; P[f] = function (n) { var a = Array.prototype.slice.call(arguments); a[0] = k(this, String(n)); return o.apply(this, a); }; });
    })();
  } catch (e) {}
  function donde(n) { var r = String(n).split('/')[0]; return PRU && !PRU_VER[r] && !PRU_IGUAL[r] ? 'mundos/prueba/' + n : n; }
  function noPru() { return Promise.reject(new Error('Estás en el modo prueba: eso no se cambia desde acá.')); }
  var cfg = window.FIREBASE_CONFIG;
  var SDK_VERSION""")
rep("  function conCopia() { try { return !window.__FB_MOCK","  function conCopia() { try { return !PRU && !window.__FB_MOCK")
rep("  function copiaMia() {\n","  function copiaMia() {\n    if (PRU) return Promise.resolve();\n")
# quién es: la oficina puede entrar como asesor de prueba; el usuario de prueba entra siempre a la copia
rep("then(function (s) { if (s.exists()) sharedAi = s.data(); return 'staff'; }, function () {","then(function (s) { if (s.exists()) sharedAi = s.data(); if (PRU === 'asesor') window.ASE_MODE = { asesorId: 'prueba', email: em, ofi: 1 }; return 'staff'; }, function () {")
rep("if (s.exists()) { window.ASE_MODE = { asesorId: (s.data() || {}).asesorId, email: em };","if (s.exists()) { var pm = !!(s.data() || {}).mundo; if (pm !== (PRU === 'asesor') || (PRU && !pm)) { location.replace(location.pathname + (pm ? '?prueba=asesor' : '')); return new Promise(function () {}); } window.ASE_MODE = { asesorId: (s.data() || {}).asesorId, email: em };")
rep("  var dbApi = { collection: function (name) { return mkColl(name); } };","""  /* en el modo prueba, lo que se comparte con la base de verdad se puede leer y no cambiar */
  function soloVer(c) { var o = Object.assign({}, c); o.doc = function (id) { var d = c.doc(id); return Object.assign({}, d, { set: noPru, update: noPru, delete: noPru }); }; return o; }
  var dbApi = { collection: function (name) { var c = mkColl(donde(name)); return PRU && PRU_VER[String(name).split('/')[0]] ? soloVer(c) : c; } };
  /* para armar la copia: algunos ajustes de la oficina, solo leer */
  window.__pruReal = function (col, id) { return fb.getDoc(fb.doc(dbi, col, id)).then(function (d) { return d.exists() ? d.data() : null; }); };""")
rep("  window.__usoPut = function (id, d) { return","  window.__usoPut = function (id, d) { if (PRU) return Promise.resolve(); return")
for f in ("window.__honPut = function (id, d) { return fb.setDoc(fb.doc(dbi, 'honorarios', id), d); }","window.__honDel = function (id) { return fb.deleteDoc(fb.doc(dbi, 'honorarios', id)); }","window.__honLista = function () { return fb.getDocs(fb.collection(dbi, 'honorarios')); }"):
    rep(f,f.replace("dbi, 'honorarios'","dbi, donde('honorarios')"))
rep("fb.query(fb.collection(dbi, 'uso'), fb.where('fecha', '>=', desde))","fb.query(fb.collection(dbi, donde('uso')), fb.where('fecha', '>=', desde))")
rep("      if (o.shared) {\n","      if (o.shared) {\n        if (PRU) return noPru();\n")
rep("      if (!fb || !dbi) return Promise.reject(new Error('sin conexión'));\n      var c = aiConfig()","      if (PRU) return noPru();\n      if (!fb || !dbi) return Promise.reject(new Error('sin conexión'));\n      var c = aiConfig()")
# el arranque espera a que estén los datos
rep("    if (window.ASE_MODE) { gStarted = true; aseModeStart(db); return; }\n    if (!gStarted)","    if (window.PRUEBA && !(await pruInicia(db))) return;\n    if (window.ASE_MODE) { gStarted = true; aseModeStart(db); return; }\n    if (!gStarted)")
# el botón «★ Enviar a Juntos» sirve también en la prueba: es el mismo de siempre
rep("try { tk = localStorage.getItem('juntos-buzon'); } catch (e) {}\n    if (tk) return tk;","try { tk = localStorage.getItem(buzClave()); } catch (e) {}\n    if (tk) return tk;")
rep("    try { localStorage.setItem('juntos-buzon', tk); } catch (e) {}\n    return tk;","    try { localStorage.setItem(buzClave(), tk); } catch (e) {}\n    return tk;")
rep("    var tk = null; try { tk = localStorage.getItem('juntos-buzon'); } catch (e) {}\n    if (!tk) return;\n    buzonOn = true;","    var tk = null; try { tk = localStorage.getItem(buzClave()); } catch (e) {}\n    if (!tk) return;\n    buzonOn = true;")
rep("        (sn.docs || []).forEach(function (d) {\n          var key = 'juntos-imp-' + d.id;","        (sn.docs || []).forEach(function toma(d) {\n          if (buzOtra(col, d, toma)) return;\n          var key = 'juntos-imp-' + d.id;")
# la ficha de una publicada sale de la copia
rep("    var p = (window.ASE_MODE ? tfDb().collection('tkfichas')","    var p = (window.ASE_MODE || window.PRUEBA ? tfDb().collection('tkfichas')")
# ayuda y novedades
rep("  { id: 'adm-resp', a: 'adm', tema: 'General',","""  { id: 'adm-pru', a: 'adm', tema: 'General', t: '¿Cómo pruebo la plataforma como si fuera un asesor?', img: 'adm-pru',
    r: 'En ⋯ → «Usuario de prueba». Es una copia aparte, con datos inventados: el usuario de prueba no cuenta como asesor y nada de lo que hagas suma en los números ni le llega a nadie.',
    p: ['«Entrar como asesor» abre su portal. «Entrar como oficina» abre la otra punta: ahí aprobás lo que mandó el asesor, y él lo ve al instante.', 'Lo que se aprueba aparece publicado a los pocos segundos, como si lo hubiera hecho Tokko. Tu Tokko no se toca.', 'Arriba queda un cartel violeta. Tocándolo pasás de una punta a la otra, simulás que entra una consulta, empezás de cero o salís.', 'Para entrar desde otro teléfono o prestárselo a alguien, creale un mail y una contraseña en el mismo lugar. Con ese ingreso solo se entra a la prueba.'],
    tips: ['No salen mails, avisos al celular ni invitaciones al calendario. WhatsApp se abre con el mensaje escrito, sin destinatario.', 'Los modelos de documentos y la base de comparables son los de la oficina, sin poder cambiarlos.', 'Es una sola copia para toda la oficina: si otro la está usando, ven lo mismo.'] },
  { id: 'adm-resp', a: 'adm', tema: 'General',""")
rep("'adm-mer', 'adm-nov', 'adm-resp'] };","'adm-mer', 'adm-pru', 'adm-nov', 'adm-resp'] };")
rep("var NOVEDADES = [","""var NOVEDADES = [
    { id: '2027-01-02bmodel', t: 'Los modelos de documentos, revisados y de acuerdo entre sí', items: [
    ['Se carga una sola vez', 'El plazo, el ajuste, el índice y los honorarios que figuran en la autorización pasan solos a la reserva, la aceptación y el contrato de esa propiedad.'],
    ['Lo que es opcional no molesta', 'El motivo de la devolución, el inventario o el plazo para devolver el depósito salen solo si se completan.'],
    ['Opciones nuevas', 'Desistimiento con o sin honorarios, alquiler en efectivo o por transferencia, seguro de caución, saldo en cuotas y firma del cónyuge en la aceptación.'],
    ['Honorarios en alquileres de Provincia', 'Quedan para completar: los define el asesor en cada caso.'],
    ['Por Contractia', 'El documento dice que se firma de manera electrónica. En papel sigue diciendo cuántos ejemplares se firman.']] },
    { id: '2027-01-02afichas', t: 'Una ficha por propiedad, y un aviso cuando se vende algo parecido cerca', items: [
    ['La ficha de cada propiedad, lista para compartir', 'En «Para tus redes», cada asesor tiene una por propiedad, con las fotos, los datos y su teléfono. La cambia a su gusto y la comparte.'],
    ['Publicación, historia, carrusel o PDF', 'Hay cinco diseños y cuatro colores. El texto para publicar ya sale escrito, en tres versiones.'],
    ['También de cero', 'Para algo que todavía no está en Tokko: se cargan los datos y las fotos, y queda con las demás.'],
    ['Se vendió una parecida cerca', 'Cuando otra oficina de la red cierra algo parecido a una captación o a una tasación, al asesor le aparece en Inicio, con el mensaje para el dueño ya escrito.'],
    ['Ventas y noticias, en los informes', 'El mensaje, el flyer y el PDF del propietario pueden llevar lo que se vendió cerca y una noticia que le sirva. El informe de la tasación también suma noticias.'],
    ['Las de la oficina', 'En ⋯ → «Placas para redes» están las mismas fichas, con los datos de la oficina.']] },
    { id: '2027-01-01bvend', t: 'Lo que se vendió en toda la red Coldwell, adentro de las tasaciones', items: [
    ['Una sola búsqueda', '«Buscar comparables» trae lo vendido en la red y lo que hoy se publica. Ya no hace falta entrar a BlueSoft.'],
    ['Las que más sirven, de un toque', 'Propone una selección ya hecha: primero las vendidas y después las publicadas hace poco. Con «Sumarlas» quedan elegidas.'],
    ['Las fotos, sin salir de acá', 'Se toca la foto de una vendida o de una publicada y se ve en grande, con las demás que haya, cómo es y los números.'],
    ['Quién la vendió', 'Cada venta dice en cuánto cerró, cuánto pedía, cuánto tardó y qué oficina la cerró. Si se sabe qué asesor fue, con «Consultarle» se le escribe.'],
    ['Si un dato no cierra, te avisa', 'Algunas ventas vienen con metros o precios raros. Se ven igual y dicen qué hay que confirmar. El mensaje al colega ya pregunta por eso.'],
    ['Lo que no se vende pesa menos', 'En el resultado, las que llevan más de seis meses publicadas cuentan menos. Se puede cambiar en cada tasación.'],
    ['También en tus captaciones', 'Al tocar «… parecidas piden menos», abajo está lo que se vendió cerca y el precio probable de cierre.']] },
    { id: '2027-01-01aprecio', t: '¿Está en precio? La competencia de cada propiedad, al día', items: [
    ['Cada captación dice si está en precio', 'Cuántas parecidas piden menos hoy. Al tocarlo, el gráfico, las más parecidas y qué se movió en la zona. Se busca solo, todos los días.'],
    ['Las que no se venden pesan menos', 'Cada parecida dice desde cuándo está publicada. Las que llevan más de seis meses suelen estar caras: cuentan menos en el precio del medio.'],
    ['Qué dicen las señales', 'Junta el precio con el tiempo publicada, las bajas, las consultas, las vistas y las visitas, para ver si es el precio o es otra cosa.'],
    ['Para hablar con el propietario', 'Se mueve el precio y se ve qué pasa. El mensaje ya sale escrito y el informe suma el gráfico.'],
    ['¿Está en precio?', 'En «Buscar propiedades»: un cliente pregunta si lo que piden está bien y se le contesta en un minuto, con mensaje y PDF. Suma la cuota con crédito.'],
    ['Las tasaciones', 'Muestran dónde queda el precio sugerido entre lo que se publica. El informe lleva esa página, con qué pasa si se pide 5, 10 o 15% más.'],
    ['Números por barrio', 'En «Para tus redes»: cuánto se pide en cada barrio, por tipo y ambientes, con las placas y un informe en PDF para mandar.'],
    ['Para tu base de relaciones', 'La campaña «Cuánto se pide en su barrio» le manda a cada uno los precios del suyo. Y en la ficha de cada contacto hay algo para contarle.'],
    ['Qué hay cerca', 'La estación, la plaza, los colegios y lo demás, con las cuadras, para el aviso y para la tasación. En la Ciudad, también el ruido y las obras.']] },
    { id: '2026-12-31paprob', t: 'Captaciones: aprobar todo en un solo lugar', items: [
    ['«Para aprobar»', 'Una pestaña con todo lo que espera el visto de la oficina: lo que se carga acá y lo que quedó en Tokko en tasación con «Para publicar».'],
    ['Los papeles, a la vista', 'Se leen ahí mismo, sin bajarlos ni entrar a Tokko, con los datos al lado para comparar.'],
    ['Aprobada, sale sola', 'En un minuto queda disponible en Tokko y en los portales.'],
    ['Si falta algo', 'Al asesor le llega por mail lo que hay que corregir. Cuando lo arregla, vuelve sola a la oficina.'],
    ['Los asesores', 'Las que tienen en tasación ahora se mandan a aprobar desde «Mis captaciones».']] },
    { id: '2026-12-31oproy', t: 'Mis operaciones: lo que se cobró y lo que viene', items: [
    ['El año en un solo gráfico', 'Cada mes contra su objetivo: lo que ya se firmó y lo que está reservado para los que vienen.'],
    ['El acumulado', 'En qué porcentaje del año va, en cuál tendría que ir, y si un mes flojo se compensó con otros.'],
    ['Los gastos del mes', 'El asesor que cargó sus gastos en «Mi plan» ve si lo que entra le alcanza. La oficina no los ve.'],
    ['Las reservas sin fecha', 'Se les puede poner un mes aproximado para que entren en la cuenta.'],
    ['También en la reunión con cada asesor', 'Está arriba de todo en «Negocio y reunión», en «Mi negocio» del asesor y en la hoja que se imprime.']] },
    { id: '2026-12-31nlinks', t: 'Captaciones: los links de todos los portales', items: [
    ['Cómo quedó en cada uno', 'Debajo de la dirección, «En 17 portales» abre Zonaprop, Argenprop, Mercado Libre y los demás. Si en uno no salió, dice por qué.'],
    ['Los links, para el propietario', 'Cuando se publica una propiedad, en Inicio aparece el mensaje escrito con los links. También sale en PDF.'],
    ['Cuántos días le quedan a la autorización', 'En cada tarjeta, para cuando el propietario pregunte. No va en su informe.'],
    ['Si hace mucho que no pasa nada', 'Un cartelito naranja dice cuántos días lleva sin consultas ni visitas.']] },
    { id: '2026-12-31mcons', t: 'Consultas: lo que escribió cada persona, sin entrar a Tokko', items: [
    ['El mensaje, en la plataforma', 'Llega solo, en un minuto o dos. Si no escribió nada, también lo dice.'],
    ['Se completaron las que faltaban', 'Desde el 20 de diciembre los mensajes no llegaban. Ya están.']] },
    { id: '2026-12-31lmisops', t: 'Mis operaciones, más corta y más clara', items: [
    ['Las que están en curso', 'Vienen plegadas: días para la firma, por dónde va, qué hacer ahora y cuánto se cobra. Un toque abre la tarjeta entera.'],
    ['Las que ya se firmaron', 'Ventas y alquileres por separado, con los doce meses. Se toca un mes o un tipo para ver solo eso, y cada operación para ver la cuenta.'],
    ['La planilla sigue estando', 'Con todas las columnas, y ahora se ordena tocando el título de cada una. La oficina la ve en la ficha del asesor.']] },
    { id: '2026-12-31kpend', t: 'Cierres: lo que falta se pide desde diciembre de 2026', items: [
    ['De noviembre para atrás, nada', 'BlueSoft, fecha de firma, fecha de reserva, datos de la propiedad y duración del contrato ya no se piden. No figuran en los avisos ni en Inicio.'],
    ['Falta liquidar', 'Muestra los de todos los meses, también cuando cambia el año.']] },
    { id: '2026-12-31jcotiza', t: 'La cotización provisoria se actualiza sola', items: [
    ['Todos los días', 'Las reservas y los cierres en pesos usan el dólar mayorista del día, hasta que se carga la definitiva de Coldwell.'],
    ['La definitiva, una vez por mes', 'Se carga en un cierre y te ofrece ponerla en todos los de ese mes. Los que cargues después ya la traen.'],
    ['Alquileres de Capital', 'Al cargarlos propone 4,15% del propietario y nada del inquilino. Se puede cambiar.']] },
    { id: '2026-12-31ioper', t: 'Las operaciones en curso, hasta la firma', items: [
    ['Una tarjeta por reserva', 'En el portal del asesor, en «Mis operaciones»: por dónde va, cuántos días faltan, cuánto cobra y qué conviene hacer ahora. Reemplaza a la planilla con desplegables.'],
    ['Se marca con un toque', 'Venta y alquiler llevan cada uno lo suyo. Lo mismo está adentro de cada reserva: lo que marca uno lo ve el otro.'],
    ['El asesor avisa y vos resolvés', 'Que la aceptaron, que se firmó, que cambió la fecha o que se cayó: te aparece en Inicio con el botón para resolverlo.'],
    ['Notas de los dos lados', 'Lo que anota el asesor llega a la campanita, y lo que anotás vos, a sus Avisos.'],
    ['Para su cliente', 'Tiene un mensaje armado con lo que ya está y lo que falta. Lo manda él, desde su WhatsApp.'],
    ['Cargar una reserva', 'Las captaciones que ya no están publicadas aparecen también al escribir la dirección. En los alquileres, el precio publicado va al alquiler por mes.']] },
    { id: '2026-12-31hcompite', t: 'Informe al propietario: la competencia se busca ahí mismo', items: [
    ['Busca sola', 'En «PDF detallado» → «Con quién compite», al tocar «Elegir» trae las parecidas que están publicadas en la zona: Red Tokko, Red Coldwell y Zonaprop.'],
    ['Se suman con un toque', 'Van al PDF con la foto, el precio y el link al aviso. Entran hasta nueve.'],
    ['Avisa si cambiaron el precio', 'En el informe siguiente, al volver a buscar, muestra cuánto pedía antes cada una.'],
    ['También en alquiler', 'El informe de una propiedad en alquiler ahora puede traer con quién compite y lo que se alquiló cerca.']] },
    { id: '2026-12-31gcomp', t: 'Tasaciones: los comparables se buscan ahí mismo', items: [
    ['Un solo botón', '«Buscar comparables» usa el tipo, los ambientes, los metros y la zona del inmueble, y busca en la Red Tokko, la Red Coldwell y Zonaprop.'],
    ['Se suman con un toque', 'Con precio, metros y foto. De los que están en Tokko se completan solos las demás fotos, los años y desde cuándo están cargados.'],
    ['Avisa si puede ser la misma', 'Cuando otra inmobiliaria ya publica una en la misma cuadra y con los mismos metros.'],
    ['Los otros portales siguen', 'Mercado Libre, Argenprop y BlueSoft están plegados un poco más abajo, con «★ Enviar a Juntos».']] },
    { id: '2026-12-31femp', t: 'Emprendimientos: varias unidades, manejadas juntas', items: [
    ['La lista del constructor', 'La subís (Excel, PDF, foto o texto pegado), ves el antes y el después de cada unidad y se cambian todos los precios juntos.'],
    ['Las que ya no están', 'Si la lista las marca como vendidas, quedan propuestas para dar de baja. Las que no publicaste se cargan con los datos ya copiados.'],
    ['Varias a la vez', 'Tildás las que quieras: precio por porcentaje, textos, expensas, servicios o la baja.'],
    ['Dónde', 'En Captaciones → «Emprendimientos», y arriba de las captaciones de cada asesor. En Tokko, cada unidad sigue siendo una publicación aparte.']] },
    { id: '2026-12-31ebus', t: 'Buscar propiedades, sin salir de la plataforma', items: [
    ['Todo en una búsqueda', 'Las de la oficina, la Red Coldwell, la Red Tokko y Zonaprop. Está en el menú, debajo de Captaciones.'],
    ['Escribiendo o con filtros', '«Casa en Martínez con pileta, hasta 600 mil», o zona, tipo, ambientes, precio, crédito y todo lo que tiene que tener.'],
    ['Para mandar', 'Elegís varias y se arma el mensaje con el link de cada ficha.'],
    ['Los asesores', 'La tienen en su portal. Cuando buscan para un cliente, queda anotado qué le mandaron, y la ficha sale con los datos de cada uno.']] },
    { id: '2026-12-31cap', t: 'Las captaciones de cada asesor, con otro diseño', items: [
    ['Una tarjeta por propiedad', 'En el portal del asesor: el precio contra la zona, las vistas, consultas y visitas en una sola línea, y su comisión si se vende.'],
    ['Lo que conviene hacer', 'Cada una muestra lo más importante de hoy, con su botón: responder, contar una visita, mandar el informe o renovar la autorización.'],
    ['Con muchas propiedades', 'Se pueden ver en lista y filtrar las que tienen algo para hacer.'],
    ['Para verlo', 'En Asesores, abrí uno y tocá «Ver como lo ve».']] },
    { id: '2026-12-30zzalq', t: 'Los alquileres, en el histórico y para tasar', items: [
    ['Tasación de alquiler', 'Al empezar una tasación se elige venta o alquiler. Compara con los contratos que cerró la oficina y con los avisos, y el informe sale con lo que se paga por mes.'],
    ['Llevados a hoy', 'Los contratos en pesos de meses anteriores se actualizan con la inflación, así se pueden comparar con lo que se publica ahora.'],
    ['Vendidos y alquilados', 'En Captaciones, ventas y alquileres por separado, con el valor por m² de cada uno.'],
    ['La duración del contrato', 'Para saber cuánto se paga por mes hace falta: en Cierres → «Alquileres sin duración» se completan todos en una sola pantalla.']] },
    { id: '2026-12-30zuni', t: 'Las reservas y los cierres encuentran su captación', items: [
    ['Se unen solos', 'Aunque en Tokko la altura esté redondeada, el asesor ya no esté o la propiedad figure No disponible. Si algo no coincide, elegís cuál es en Cierres → «Ver».'],
    ['Lo que dice Tokko', 'Si al darla de baja se eligió «Nosotros vendimos/alquilamos», pasa a vendida o alquilada, también en el informe del mes, y avisa si falta cargar el cierre.']] },
    { id: '2026-12-30zinf', t: 'El informe del mes, para mandar al grupo', items: [
    ['Un PDF para el teléfono', 'En el menú, «Informe del mes»: captaciones una por una, consultas por semana y por mes, las propiedades más consultadas, cierres, el m² publicado y el de cierre, escrituras y noticias que se abren tocándolas. Elegís el mes, las partes y las noticias.'],
    ['Las láminas, más claras', 'La de escrituras dice qué mes se compara con cuál y la del m², que es el publicado. Si no elegís noticias, van las que más sirven y no las últimas.']] },
    { id: '2026-12-30zfly', t: 'El flyer del cierre cuenta más', items: [
    ['De dónde salió', 'De quién fue la captación y de quién la búsqueda, en la imagen y en el texto para el grupo. Si la otra parte vino de afuera, no se la nombra.'],
    ['El barrio', 'Además de la localidad, el partido. Si el cierre dice solo «CABA», busca el barrio por la captación, la reserva o la dirección.']] },
    { id: '2026-12-30team', t: 'Los teams: lo que le queda a cada uno', items: [
    ['Cada uno con lo suyo', 'Al junior de un team se le muestra solo su porcentaje en Mi negocio, Mi plan, el Inicio, sus operaciones y su liquidación. Lo de la oficina no cambia.'],
    ['Los team leaders', 'La parte que les dejan los juniors se ve aparte, en Asesores, eligiendo el team. No suma a lo que facturó cada uno ni al ranking.'],
    ['Los porcentajes', 'En Asesores, eligiendo el team, «Porcentajes del team»: quién es team leader y cuánto le queda a cada junior.']] },
    { id: '2026-12-30aut', t: 'Días publicada y vencimiento, según la autorización', items: [
    ['Desde que se firmó', 'En cada captación, los días se cuentan desde la fecha de la autorización. Si falta, dice «en Tokko» y se cuentan desde que se cargó ahí.'],
    ['Cuánto le queda', 'Cuántos días faltan para que venza o, si se renueva sola, para que se renueve. Las firmadas por Contractia que están en Tokko se leen solas a la madrugada.'],
    ['Si falta alguna', 'Con «Cargar la autorización» se sube la firmada y se completan las fechas, o se ponen a mano.']] },
    { id: '2026-12-29zzcal', t: 'La visita se agenda en un calendario', items: [
    ['El mes a la vista', 'Al tocar «Visita» en una consulta, el día se elige en un calendario. «Hoy» y «Mañana» siguen a un toque.'],
    ['Las otras visitas', 'Los días que el asesor ya tiene una visita llevan un punto. Al elegirlos dice a qué hora y dónde.']] },
    { id: '2026-12-30zdolar', t: 'El dólar del plan de cada asesor', items: [
    ['Gastos y objetivo', 'En «Mi plan», «Tu hora» y lo que invierten en cada propiedad, los pesos se pasan a dólares con el oficial del día en que hace la cuenta, con su fecha a la vista. Al fijar el objetivo queda fijo, y toma el nuevo solo si cambia sus números.'],
    ['Las operaciones siguen igual', 'Reservas y cierres usan su propia cotización o la de Ajustes, que se cambia a mano.']] },
    { id: '2026-12-29resol', t: 'Resolver desde el Inicio y objetivos en una pantalla', items: [
    ['Resolver sin salir del Inicio', 'Fechas de firma, comprobantes, dinero, retiros, liquidaciones, autorizaciones, contratos, guardias, llamados y candidatos se terminan desde «Para resolver». Tocá el título para ver más.'],
    ['Objetivos del año', 'En Asesores, la vista «Objetivos»: todos los asesores, con lo que facturaron en ventas y en alquileres. Escribís el número y pasás al siguiente.']] },
    { id: '2026-12-29seg', t: 'Seguimiento de cada asesor', items: [
    ['A quién darle una mano, y con qué', 'En Inicio, «Asesores para acompañar». En Asesores, la vista «Seguimiento» con todos. Sale sola de los datos.'],
    ['Escribirle', 'Abre WhatsApp con el mensaje ya escrito según lo que necesita. Lo revisás y lo mandás vos; queda anotado.'],
    ['Ya hablé', 'Dos toques para dejar la charla anotada y, si querés, cuándo volver a hablar. Todos en la oficina ven quién habló, cuándo y de qué. El asesor no lo ve.'],
    ['Qué cambió desde entonces', 'Reservas, captaciones, reuniones y visitas desde la última charla.']] },
    { id: '2026-12-29quehizo', t: 'Qué hizo cada persona que consultó', items: [
    ['Se ve de un vistazo', 'Cada consulta dice si dejó una consulta escrita, si mandó el texto automático del portal, si tocó el botón de WhatsApp o si solo vio el teléfono. Está en Consultas, en Inicio, en los seguimientos y en el aviso al celular.'],
    ['Entre comillas, solo sus palabras', 'Lo que agregan los portales ya no aparece como si lo hubiera escrito la persona. Si Tokko no pasó el detalle, lo dice.']] },
    { id: '2026-12-29inicio', t: 'El Inicio nuevo de los asesores', items: [
    ['Su comisión en camino', 'Lo que le queda de cada reserva aceptada y cuándo se firma, también las del año que viene, que antes no sumaban. Ventas y alquileres por separado. Las que falta que acepten van aparte.'],
    ['Tres pasos para hoy', 'Lo más urgente, la última consulta y un propietario para captar. Todo lo demás sigue abajo, plegado.'],
    ['Cuánto le quedaría', 'En los propietarios que ya tasó, según esa tasación, el honorario de la oficina y su porcentaje. Si falta alguno de esos datos, no aparece.']] },
    { id: '2026-12-29bajas', t: 'Porcentajes con datos completos', items: [
    ['Captaciones que se venden y reservas que se cierran', 'Daban más de lo real, porque faltaba registro de lo que se dio de baja o se cayó antes. Ahora se cuentan solo desde que está todo, y venta y alquiler por separado. Hasta que alcance se usa lo habitual, y dice desde cuándo aparece el número propio.'],
    ['Las no disponibles de Tokko, en el historial', 'Entran solas, con la etiqueta «Traída de Tokko». La fecha de baja es aproximada. De la época anterior a Tokko no hay registro.'],
    ['Se unen a su cierre', 'Si coincide todo, solas. Si hay alguna duda, la oficina elige en Cierres. Siempre se puede deshacer.'],
    ['También en el embudo y en los días hasta vender', 'El embudo separa venta y alquiler, y donde faltan datos no muestra porcentaje. Los días no cuentan las que se cargaron al empezar con Tokko.']] },
    { id: '2026-12-28zzhis', t: 'Cada cierre, con los datos de la propiedad', items: [
    ['Son obligatorios', 'Dirección, localidad, tipo, ambientes y m², según qué sea. Si es de otra inmobiliaria, también cuál. Sin eso el cierre no se guarda. Una precarga sí, pero no se confirma.'],
    ['Si la captación es nuestra, se une', 'Al guardar, si hay una captación con esa dirección, pregunta si es la misma y trae los datos, las fotos y la ubicación.'],
    ['Las fotos, para el ACM', 'Las que subís en el cierre las ven los asesores al tasar y salen en el informe. Las que vienen de la reserva y las de cierres anteriores se eligen con «Usar», una por una o todas: están en el filtro «Ventas con fotos por elegir».'],
    ['En la reserva ya avisa', 'Dice qué va a faltar para el cierre, sin frenarla.'],
    ['Las vendidas, con todo el detalle', 'En las tasaciones se ven los m², los ambientes, la foto y de quién fue la captación: qué asesor de la oficina o qué otra inmobiliaria, con su contacto si está cargado. Eso no sale en el informe.'],
    ['Los de antes, para completar', 'En Cierres hay dos filtros, uno de ventas y otro de alquileres, con los que tienen datos por completar.']
    ] },
    { id: '2026-12-28zzdom', t: 'Tasaciones: cada comparable, por su domicilio', items: [
    ['Primero la calle y la altura', 'En el informe y en las listas, cada comparable se nombra por su domicilio, aunque sea aproximado. El título del aviso queda abajo.'],
    ['Todos en el mapa', 'El mapa del informe marca cada comparable con el número de su ficha, según su domicilio.'],
    ['Si el aviso no trae la calle', 'Aparece «Falta el domicilio». Cargalo con «Editar» y se ubica solo.']
    ] },
    { id: '2026-12-28zvin', t: 'Oportunidades: elegir o crear el cliente', items: [
    ['El que ya está, se elige', 'Al cargar un prelisting o una búsqueda, el nombre se busca entre los clientes que el asesor ya tiene, con su teléfono y su mail.'],
    ['El nuevo, con el nombre alcanza', 'Queda también en su base de relaciones, y el teléfono o el mail se completan después desde cualquiera de los dos lados.'],
    ['Sin repetidos', 'Si el nombre se parece o el teléfono ya está, pregunta si es la misma persona. Los contactos de cada asesor los sigue viendo solo él.']
    ] },
    { id: '2026-12-28zing', t: 'El ingreso de cada asesor nuevo, paso a paso', items: [
    ['Los 22 pasos de la oficina', 'En Onboarding, arriba: datos, contrato, bienvenida, altas, piezas y web. Se tildan a mano y queda la fecha y quién lo hizo.'],
    ['Lo que falta, a la vista', 'Cada asesor nuevo muestra cuántos pasos lleva y cuáles siguen. «Ver todos los pasos» los pone a todos en una tabla.'],
    ['Aparecen solos', 'Los que están en «Coordinar ingreso» y los que se incorporaron y siguen en onboarding. El asesor no ve esta lista.']
    ] },
    { id: '2026-12-28res', t: 'Reservar y dar de baja, desde la plataforma', items: [
    ['El asesor la marca reservada', 'En sus captaciones, con «Reservar». Sale de los portales, llega el aviso a la oficina y queda en Captaciones → «Reservadas», para cargar los datos.'],
    ['O sale sola al cargar la reserva', 'Al guardar una reserva sobre una captación nuestra, pasa a reservada y sale de los portales. En Tokko queda «No disponible».'],
    ['Si la reserva se cae', 'Te pregunta si vuelve a los portales. No se publica sola.'],
    ['Las bajas, con su motivo', 'Las da el asesor o la oficina, y también llega el aviso.'],
    ['Todo queda en el historial', 'Cada propiedad tiene sus «Movimientos»: reservada, dada de baja o publicada de nuevo, con la fecha y quién fue.']
    ] },
    { id: '2026-12-26plan', t: 'Del objetivo a lo que hay que hacer cada semana', items: [
    ['El objetivo, desarmado', 'En la ficha de cada asesor, «Negocio y reunión» → «Su plan»: cuántas operaciones, reservas, captaciones, prelistings, búsquedas, visitas y contactos por semana necesita para llegar.'],
    ['Tres escenarios', 'Conservador, esperado y optimista: cambian el Ticket Promedio, los honorarios y cuántas operaciones son a doble punta. Parten de sus ventas o, si tiene pocas, del promedio de la oficina.'],
    ['Contra lo que viene haciendo', 'Al lado de cada número, su ritmo de hoy. Los contactos por semana pasan a ser su meta.'],
    ['Cuántas visitas para una reserva', 'En «Efectividad», con venta y alquiler por separado. Cada número arranca en lo habitual y se va ajustando con lo que anota cada uno.'],
    ['El Excel «Mis números», adentro', 'El asesor carga gastos y ahorros en «Mi negocio» → «Mi plan» y de ahí sale su objetivo. Es privado: la oficina recibe solo el objetivo, y lo confirma desde Inicio.']
    ] },
    { id: '2026-12-26pas', t: 'Los documentos, paso a paso', items: [
    ['Cada operación, en orden', 'Reserva, aceptación, notificación, refuerzo y notificación del refuerzo. Ves en qué paso está cada una y qué falta. Las autorizaciones están aparte.'],
    ['Lo firmado queda guardado', 'En cada paso subís el documento firmado: el PDF o fotos de las hojas, que se juntan en uno solo.'],
    ['Se asigna a la propiedad o a la operación', 'Lo que se arma suelto se asigna con un toque. El asesor y la oficina ven los mismos pasos.'],
    ['Segunda reserva y contraoferta', '«Hacer otra que la reemplaza» deja sin efecto la anterior y aclara que el dinero es el mismo. Si hay contraoferta, cambian los pasos.'],
    ['Si hay un inquilino', 'Las reservas tienen una opción más: sujeta a que el inquilino desocupe.']
    ] },
    { id: '2026-12-24zvis', t: 'Las visitas y el negocio de cada asesor', items: [
    ['La visita, desde la consulta', 'El asesor toca «Visita» en la consulta, en la ficha de la persona o en la captación. La agenda o, si ya fue, anota qué le pareció.'],
    ['Con invitación al calendario', 'Al asesor le llega en un minuto. Si el cliente tiene mail, le sale una invitación a nombre del asesor, con la dirección, el día y la hora. Las respuestas le llegan al asesor.'],
    ['Queda en la propiedad', 'Al abrir una captación ves cuántas visitas tuvo y, en «Ver quiénes», quién fue y qué le pareció.'],
    ['Negocio y reunión, en una sola pantalla', 'En la ficha de cada asesor: cómo viene en el año, sus captaciones una por una, cuántas reuniones y visitas necesita para cerrar, de dónde salen sus oportunidades y cómo va su base.'],
    ['Los acuerdos, siempre al costado', 'Recorrés los temas y con «Acordar» sumás lo que haya que hacer. El asesor lo ve en su Inicio. «Imprimir» arma el PDF.'],
    ['De dónde sale cada oportunidad', 'Al cargarla se elige si vino de su base, de un recomendado, de un aviso o de la guardia. Así se ve qué le trae más negocio a cada uno.'],
    ['Los datos de los asesores, con tu Excel', 'En Asesores, «Completar con Excel» compara la planilla de la oficina con cada perfil y carga lo que falta: DNI, CUIT, fechas y domicilio. Lo distinto lo elegís vos.'],
    ['Al cliente le escribe solo su asesor', 'En Consultas y en Oportunidades, la oficina ya no tiene los botones para escribirle o llamarlo. Ves todo igual y podés dejar notas. Si una consulta no es de nadie, los botones siguen.'],
    ['La inducción, con o sin invitaciones', 'Al poner las fechas elegís si a cada uno le llegan los encuentros al calendario o si quedan solo en la plataforma.'],
    ['Las presentaciones, para los asesores', 'Cada asesor ve la de un encuentro cuando ese encuentro termina, nunca antes. Se suben en Onboarding, con el botón «Presentaciones».'],
    ['Las guardias, después de la inducción', 'Los asesores nuevos se anotan recién cuando completan los 12 encuentros. Al que ya tiene experiencia lo habilitás con un tilde, en Guardias o en su ficha.']
    ] },
    { id: '2026-12-24zmer', t: 'Noticias y datos que llegan solos', items: [
    ['Algo para compartir, casi todos los días', 'De lunes a sábado, los asesores encuentran en «Para tus redes» noticias, un consejo o algo de la zona, con la placa y el texto listos. En ⋯ → «Noticias y datos del mercado» los ves y ocultás los que no te gusten.'],
    ['Los números del mes', 'Cerca del 27 llegan el m², los alquileres y las escrituras, con sus fuentes. Te aparecen en Inicio: los mirás, guardás y salen en la reunión, los informes y las placas.'],
    ['Sin gastar crédito de IA', 'Las dos cosas las busca Claude por su cuenta, aparte de la plataforma.'],
    ['La reunión, en PDF para el celular', '«Guardar en PDF» lo arma parado, para leer en el teléfono, o acostado, para la compu. «Reunión de equipo» ahora está también en el menú.'],
    ['Objeciones para todo el año', 'Son 52, una por semana, con ideas para responder. Podés elegir la de esta semana y sumar las que les dicen a ustedes.'],
    ['«Opiniones» ahora es «Testimonios»', 'Cambia el nombre en el menú, en el mensaje al cliente y en las placas. Al cliente le escribe siempre su asesor: la oficina ve a quién falta pedirle y le avisa.'],
    ['Todo contesta más rápido', 'Abrir la plataforma, pasar de una sección a otra y apretar un botón. Se nota sobre todo en el celular.']
    ] },
    { id: '2026-12-24opi', t: 'Los testimonios de los clientes', items: [
    ['Se piden en un toque', 'Al día siguiente de cada firma, al asesor le aparece en Inicio el mensaje para pedirle un testimonio al cliente. Antes salía a la semana, y en los alquileres no salía.'],
    ['El cliente contesta en un minuto', 'Abre un link con la foto del asesor, pone las estrellas, escribe dos líneas y elige si se puede publicar. Después puede dejarlo en Google, con su texto ya copiado.'],
    ['Una placa con cada uno', 'Con lo que dijo, quién y el texto para publicar. La arma el asesor para sus redes, y la oficina para las suyas.'],
    ['«Testimonios», en el menú', 'Lo que llegó, a quién falta pedirle y cómo viene cada asesor. Al que no lo pidió le avisás con un toque. Los últimos salen en la pantalla de la reunión.'],
    ['Si alguien no quedó conforme', 'Aparece en rojo en Inicio, para avisarle al asesor y que lo llame ese día.']
    ] },
    { id: '2026-12-24reu', t: 'La reunión, los informes, los cierres y las redes', items: [
    ['Pantalla para la reunión', 'Rediseñada, con veinte láminas que se arman solas. Suma el m² por zona, las escrituras, los créditos, las noticias, quiénes buscan comprar, qué propiedades necesitan un cliente, lo que viene, dónde vendimos y una objeción por semana para practicar.'],
    ['Preparar la reunión', 'En ⋯ → «Pantalla para la reunión» elegís las láminas, el orden y sumás las tuyas. Se presenta, se deja en una tele o se guarda en PDF.'],
    ['Informe al propietario', 'Además del mensaje, el asesor manda un flyer o un PDF con lo que quiera sumar: con quién compite, lo que se vendió cerca, su propuesta de precio, el mercado, noticias, próximos pasos y fotos.'],
    ['La competencia, con un toque', 'Desde un aviso, «★ Enviar a Juntos» también lo suma al informe de una propiedad.'],
    ['Para tus redes', 'Una sección nueva en el portal de los asesores, con datos del mercado y noticias: la imagen, firmada por cada uno, y el texto para publicar. La oficina arma las suyas en ⋯ → «Placas para redes».'],
    ['El flyer del cierre', 'Con el asesor, la propiedad, los días en el mercado, los m² y a cuánto se publicó y cerró, y el texto para felicitar en el grupo. Aparece en Inicio con cada cierre nuevo. El asesor tiene su placa de «Vendida» en «Para tus redes».'],
    ['Noticias y datos del mercado', 'Las noticias, el dólar y los créditos se actualizan solos. El m² y las escrituras, una vez por mes: la IA los busca y vos los revisás.']
    ] },
    { id: '2026-12-23zzzopo', t: 'Oportunidades: una ficha para cada cliente y cada propietario', items: [
    ['La ficha', 'Tocando a cualquiera se abre todo lo suyo: qué busca o qué vende, con detalle, en qué etapa está, cuándo volver a hablarle y para qué.'],
    ['La historia', 'Charlas, notas, reuniones, visitas y cómo salieron, propiedades que le mandaron, tasaciones y cambios de etapa, con fecha y quién lo anotó.'],
    ['Tasaciones y ACM', 'Se asocia una hecha en la plataforma, se empieza una con los datos ya puestos, o se sube el archivo o el link. Compara lo que pide el dueño con lo tasado.'],
    ['Qué mandarle', 'A quien busca le propone las de la oficina que le sirven, arma el WhatsApp y guarda qué le mandaron y qué le pareció. Al dueño, le cuenta cuántas personas buscan algo así.'],
    ['Reuniones con propietarios', 'Se agendan desde la ficha, le llegan al calendario al asesor y después le pregunta cómo le fue.'],
    ['Todo enlazado', 'Desde la ficha se hace la autorización y se empieza la carga de la propiedad con sus datos. Desde Consultas, un toque la suma a Oportunidades.'],
    ['Para la oficina', 'El buscador las encuentra, le podés dejar una nota al asesor y pasarle una ficha a otro con todo lo que tiene.']
    ] },
    { id: '2026-12-23zzexc', t: 'Base de relaciones: filtros y excusas para hablar', items: [
    ['Más filtros', 'Por profesión, hijos y su edad, si es dueño o alquila, edad y gustos. Se combinan entre sí y sirven también para las campañas.'],
    ['La excusa sale sola', 'El día de la profesión de cada uno, el alquiler que se le vence en los próximos tres meses y las fechas que anote el asesor aparecen en «Hoy», con el mensaje escrito.'],
    ['Los días para muchos', 'El Día de la Madre, del Padre, del Niño, del Amigo, del Vecino y del Animal se ofrecen como campaña para quienes corresponde.'],
    ['Cargarlo es rápido', 'La profesión se toma del archivo o del nombre con que lo tienen agendado. El resto se completa de a uno, a varios juntos o después de cada charla.'],
    ['Lo que no se guarda', 'Religión, política, salud y origen: la ley 25.326 no permite armar registros con esos datos.'],
    ['Tus campañas', 'Cuando les proponés una, ahora también podés elegir mamás, papás, dueños o inquilinos.']
    ] },
    { id: '2026-12-23zinv', t: 'Lo que invierte cada asesor en cada propiedad', items: [
    ['Horas y gastos', 'En cada captación: el tiempo que lleva, los gastos y lo que le queda si la vende. Las horas se calculan con las visitas, las consultas y los informes que ya están en la plataforma, y se pueden corregir.'],
    ['Los gastos', 'Los cargos de la cuenta corriente entran solos. El cartel, las redes o lo que pagó por su cuenta lo suma él.'],
    ['Cuánto vale su hora', 'Lo que quiere ganar en el año más sus gastos, dividido las horas que trabaja. Con eso ve lo que le cuesta cada visita o cada tasación. Está en «Mi negocio».'],
    ['Vos también lo ves', 'En la ficha de cada asesor, en «Negocio y reunión» → «Su hora»: en qué propiedades pone su tiempo y cuánto le dejaron las que vendió.'],
    ['Qué ven los asesores', 'En ⋯ hay un lugar nuevo con todas las funciones que se habilitan. Esta y la base de relaciones arrancan apagadas.']
    ] },
    { id: '2026-12-23zrel', t: 'Base de relaciones de los asesores', items: [
    ['Qué es', 'Cada asesor carga a la gente que conoce. La plataforma le dice con quién hablar cada día, con el mensaje escrito, y le recuerda los cumpleaños y los aniversarios de cada firma.'],
    ['Cargarla es rápido', 'Desde la agenda del celular, con un archivo del iPhone, de Google o de Excel, pegando una lista, o trayendo a los que ya están en la plataforma.'],
    ['Filtros y campañas', 'Por cercanía, zona, grupo, etiqueta o última charla. El mensaje sale por WhatsApp de a uno, desde su número, y queda quién respondió.'],
    ['Qué ve la oficina', 'En «Relaciones»: cuántos contactos y cuántas charlas tiene cada uno, sin los nombres. Ahí también les proponés campañas para todos.'],
    ['Falta de tu lado', 'Probarla con el usuario de prueba y tocar «Habilitar para los asesores».']
    ] },
    { id: '2026-12-23zdes', t: 'Destacados en los portales', items: [
    ['Dónde', 'En Captaciones → «Destacados»: qué propiedades están destacadas, de quién son y hasta cuándo.'],
    ['Los pide el asesor', 'Desde su portal, para una propiedad suya. Le llega a Vero por mail y en Inicio, con el enlace para ponerlo en Tokko.'],
    ['El costo', 'Al tocar «Hecho» se carga en la cuenta corriente del asesor. Antes de terminar avisa, para seguir un mes más.'],
    ['Falta de tu lado', 'Cargar el precio de cada tipo y tocar «Habilitar para los asesores».']
    ] },
    { id: '2026-12-23pap', t: 'Los papeles de cada propiedad', items: [
    ['Quedan acá', 'El título, los DNI y la autorización se guardan en la plataforma y no pasan a Tokko. Los ven la oficina y el asesor de esa propiedad. Queda una copia en Drive.'],
    ['Se leen solos', 'Subís todo junto y toma los dueños, los metros, los datos de la escritura y el vencimiento. Se muestran para confirmar.'],
    ['Sirven para los documentos', 'La autorización, la reserva y el boleto salen con esos datos.'],
    ['Avisa lo que no cierra', 'Una hipoteca, un DNI que falta, metros distintos o una autorización que firmó uno solo de los dueños.']
    ] },
    { id: '2026-12-23pru', t: 'Usuario de prueba', items: [
    ['Probar como asesor', 'En ⋯ → «Usuario de prueba»: una copia de la plataforma con datos inventados. No cuenta como asesor, no suma en los números, no manda mails y no llega a Tokko.'],
    ['Las dos puntas', 'Se puede abrir como asesor y como oficina a la vez, para ver qué pasa de cada lado.']
    ] },""")
import hashlib as _hl
_pj=open(S+'prueba.js',encoding='utf-8').read(); open(R+'/prueba.js','w',encoding='utf-8').write(_pj)
rep("'prueba.js?v=-'","'prueba.js?v=%s'"%_hl.sha1(_pj.encode()).hexdigest()[:10])
