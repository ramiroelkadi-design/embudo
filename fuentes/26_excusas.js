  /* ===================== Base de relaciones: conocerlos mejor y tener de qué hablar =====================
     A qué se dedica, hijos, vivienda, gustos y otras fechas. Con eso se filtra y salen las excusas: el día de su profesión, el Día de la Madre, el
     alquiler que vence. Religión, política, salud y origen no se guardan: la ley 25.326 (art. 7) no deja armar registros con esos datos. */
  /* [clave, cómo se llama, cómo lo escriben, [[cuándo, qué se festeja]]]. Gana la primera que coincide. Sin fecha: no hay una clara, sirve para filtrar */
  var REL_P = [
    ['alu', 'Estudiante', /\bestudia/, [['09-21', 'Día del Estudiante']]],
    ['maj', 'Jardín de infantes', /\b(maestr[oa] jardiner|jardin (de infantes|maternal))/, [['05-28', 'Día de la Maestra Jardinera']]],
    ['cns', 'Construcción', /\b(maestr[oa] mayor|mmo\b|construc|albanil|obras?\b)/, []],
    ['vet', 'Veterinaria', /\bveterinari/, [['08-06', 'Día del Veterinario']]],
    ['agr', 'Agronomía', /\bagronom/, [['08-06', 'Día del Ingeniero Agrónomo']]],
    ['vis', 'Visitador médico', /\b(visitador|propaganda medica)/, []],
    ['med', 'Medicina', /\b(medic[oa]s?\b|medicina|cirujan|pediatr|cardiolog|traumatolog|ginecolog|obstetr|dermatolog|oftalmolog|neurolog|psiquiatr|anestesi|oncolog|urolog|otorrino|endocrin|gastroenter|neumonolog|infectolog|hematolog|reumatolog|nefrolog|neonatolog)/, [['12-03', 'Día del Médico']]],
    ['odo', 'Odontología', /\b(odontolog|dentista|ortodonc)/, [['10-03', 'Día del Odontólogo']]],
    ['psp', 'Psicopedagogía', /\bpsicopedagog/, [['09-17', 'Día del Psicopedagogo']]],
    ['psi', 'Psicología', /\b(psicolog|psicoanal)/, [['10-13', 'Día del Psicólogo']]],
    ['enf', 'Enfermería', /\benfermer/, [['05-12', 'Día Internacional de la Enfermería'], ['11-21', 'Día Nacional de la Enfermería']]],
    ['kin', 'Kinesiología', /\b(kinesiolog|fisioterap)/, [['04-13', 'Día del Kinesiólogo']]],
    ['nut', 'Nutrición', /\b(nutricion|dietist)/, [['08-11', 'Día del Nutricionista']]],
    ['far', 'Farmacia', /\bfarmac/, [['10-12', 'Día del Farmacéutico']]],
    ['bio', 'Bioquímica', /\bbioquimic/, [['06-15', 'Día del Bioquímico']]],
    ['fon', 'Fonoaudiología', /\bfonoaudiolog/, [['05-12', 'Día del Fonoaudiólogo']]],
    ['tso', 'Trabajo social', /\b(trabajador[a]? social|asistente social|trabajo social)/, [['12-10', 'Día del Trabajador Social']]],
    ['abo', 'Abogacía', /\b(abogad|abogacia)/, [['08-29', 'Día del Abogado']]],
    ['esc', 'Escribanía', /\b(escriban|notari[oa]\b)/, [['10-02', 'Día del Escribano']]],
    ['con', 'Contabilidad', /\b(contador|contadur|contable|contabil)/, [['12-17', 'Día del Contador']]],
    ['cst', 'Administración de consorcios', /\b(consorcio|administra\w* de edificio)/, []],
    ['eco', 'Economía y administración', /\b(economist|economia|administra\w* de empresa|lic\w*\.? en adm)/, [['06-02', 'Día del Graduado en Ciencias Económicas']]],
    ['enc', 'Encargado de edificio', /\b(encargad[oa] de(l)? edificio|porter[oa]\b|encargad[oa]$)/, [['10-02', 'Día del Encargado de Edificio']]],
    ['inm', 'Inmobiliario', /\b(inmobiliari|martiller|corredor[a]? public)/, [['10-11', 'Día del Martillero y Corredor Público']]],
    ['arq', 'Arquitectura', /\b(arquitect|arq\b)/, [['07-01', 'Día del Arquitecto']]],
    ['agm', 'Agrimensura', /\bagrimens/, []],
    ['ing', 'Ingeniería', /\b(ingenier|ing\b)/, [['06-16', 'Día del Ingeniero']]],
    ['geo', 'Geología', /\bgeolog/, [['06-09', 'Día del Geólogo']]],
    ['prf', 'Profesorado', /\b(profesor|profe\b)/, [['09-17', 'Día del Profesor']]],
    ['doc', 'Docencia', /\b(maestr[oa]s?\b|docen(te|cia)|director[a]? de (escuela|colegio|jardin)|preceptor)/, [['09-11', 'Día del Maestro']]],
    ['ent', 'Deporte y entrenamiento', /\b(personal trainer|entrenador|entrenamiento|preparador[a]? fisic|deportist)/, []],
    ['prg', 'Programación', /\b(programa(dor|cion)|desarrollador[a]? (web|de software|full|front|back)|developer|software)/, [['n256', 'Día del Programador']]],
    ['sis', 'Sistemas', /\b(sistemas|informatic|computacion|ciberseguridad|it\b)/, [['12-11', 'Día del Profesional Informático']]],
    ['dis', 'Diseño', /\b(disenador|diseno)/, [['10-24', 'Día del Diseñador']]],
    ['dec', 'Decoración', /\b(interiorist|decorador|decoracion)/, []],
    ['per', 'Periodismo', /\bperiodis/, [['06-07', 'Día del Periodista']]],
    ['loc', 'Locución', /\blocu(tor|cion)/, [['07-03', 'Día del Locutor']]],
    ['fot', 'Fotografía', /\bfotograf/, [['09-21', 'Día del Fotógrafo']]],
    ['mus', 'Música', /\b(music[oa]s?\b|guitarrist|cantante|pianist)/, [['01-23', 'Día Nacional del Músico']]],
    ['lit', 'Escritura', /\b(escritor|escritura)/, [['06-13', 'Día del Escritor']]],
    ['art', 'Arte y actuación', /\b(arte\b|artista|actor|actriz|actuacion|escultor|bailarin)/, []],
    ['bib', 'Bibliotecas', /\bbibliotec/, [['09-13', 'Día del Bibliotecario']]],
    ['pub', 'Publicidad y marketing', /\b(publicist|publicidad|publicitari|marketing|community)/, [['12-04', 'Día de la Publicidad']]],
    ['tra', 'Traducción', /\b(traduc|interprete)/, [['09-30', 'Día del Traductor']]],
    ['sec', 'Secretaría', /\bsecretari/, [['09-04', 'Día de la Secretaria']]],
    ['ecm', 'Empleado de comercio', /\bemplead[oa] de comercio/, [['09-26', 'Día del Empleado de Comercio']]],
    ['ban', 'Banco', /\b(banco\b|bancari)/, [['11-06', 'Día del Bancario']]],
    ['seg', 'Seguros', /\bsegur(os|idad social)\b/, []],
    ['che', 'Cocina', /\b(chef|cocin|pasteler)/, [['10-20', 'Día Internacional del Chef']]],
    ['gas', 'Gastronomía', /\b(gastronom|moz[oa]\b|sommelier|restaurant|bartender|barista|panader)/, [['08-02', 'Día del Gastronómico']]],
    ['pel', 'Peluquería', /\b(peluquer|barber|estilista)/, [['08-25', 'Día del Peluquero']]],
    ['est', 'Estética', /\b(cosmetolog|manicur|estetic|maquillador|masajist)/, []],
    ['mec', 'Mecánica', /\bmecanic/, [['02-24', 'Día del Mecánico']]],
    ['cam', 'Camionero', /\bcamioner/, [['12-15', 'Día del Camionero']]],
    ['tax', 'Taxi', /\btaxi/, [['05-07', 'Día del Taxista']]],
    ['trn', 'Transporte', /\b(transporte|transportist|chofer|remis|flete)/, []],
    ['crp', 'Carpintería', /\b(carpinter|ebanist)/, [['03-19', 'Día del Carpintero']]],
    ['ele', 'Electricidad', /\belectric/, []], ['plo', 'Plomería y gas', /\b(plomer|gasist|sanitarist)/, []], ['pin', 'Pintura', /\bpint(or|ura)/, []], ['cer', 'Cerrajería', /\bcerrajer/, []],
    ['jar', 'Jardinería y paisajismo', /\b(jardiner|paisajis|parquer)/, []],
    ['adu', 'Despachante de aduana', /\b(despachante|aduana)/, [['08-20', 'Día del Despachante de Aduana']]],
    ['via', 'Agencia de viajes', /\bagen(te|cia) de viaje/, [['04-27', 'Día del Agente de Viajes']]],
    ['tur', 'Turismo y hotelería', /\b(turismo|hoteler)/, []],
    ['bom', 'Bombero', /\bbomber/, [['06-02', 'Día del Bombero Voluntario']]],
    ['fza', 'Fuerzas de seguridad', /\b(fuerzas de seguridad|policia|militar\b|gendarme|prefectur|ejercito|comisari)/, []],
    ['avi', 'Aviación', /\b(piloto|aviador|aviacion|azafata|tripulante|aerolinea)/, []],
    ['jud', 'Poder Judicial', /\b(judicial|juez|jueza|juzgado|tribunal)/, [['11-16', 'Día del Empleado Judicial']]],
    ['est2', 'Empleado público', /\b(empleado publico|empleada publica|municipal|estatal|ministerio)/, [['06-27', 'Día del Trabajador del Estado']]],
    ['ges', 'Gestoría', /\bgestor/, []], ['rrh', 'Recursos humanos', /\b(recursos humanos|rr\.? ?hh)/, []],
    ['com', 'Comercio propio', /\b(comerciante|comercio propio|kiosc|ferreter|verduler|carnicer|libreri|local\b|negocio)/, []],
    ['emp', 'Empresa propia', /\b(empresa propia|empresari|emprend|duen[oa] de|soci[oa]\b)/, []],
    ['ger', 'Gerencia', /\b(gerente|gerencia|director[a]? (general|comercial|ejecutiv|de (ventas|compras|empresa|marketing|operaciones|finanzas|recursos))|ceo\b|jef[ae]\b)/, []],
    ['ven', 'Ventas', /\b(ventas|vendedor|viajante)/, []],
    ['jub', 'Jubilado o jubilada', /\b(jubilad|pensionad|retirad[oa])/, []],
    ['ama', 'Ama de casa', /\bama de casa/, []]];
  var REL_PQ = {}, REL_HI = { m: 'Mamás', p: 'Papás', n: 'Sin hijos' }, REL_HE = { c: 'Con hijos chicos', a: 'Con hijos adolescentes', g: 'Con hijos grandes' }, REL_VI = { d: 'Casa propia', a: 'Alquilan', v: 'Se les vence el alquiler' }, REL_ED = { 1: 'Menos de 35 años', 2: 'De 35 a 49 años', 3: 'De 50 a 64 años', 4: '65 años o más' };
  var REL_GU = ['Fútbol', 'Tenis', 'Pádel', 'Golf', 'Running', 'Náutica', 'Viajes', 'Cocina', 'Vinos', 'Música', 'Cine', 'Autos', 'Perro', 'Gato'];
  function relPDe(k) { return REL_P.filter(function (p) { return p[0] === k; })[0]; }
  /* de lo que escribió a la profesión: «Pediatra» y «médica clínica» son Medicina. Lo que no está en la lista queda como lo puso */
  function relPK(t) { var q = norm(t), i; if (!q) return ''; if (REL_PQ[q]) return REL_PQ[q]; for (i = 0; i < REL_P.length; i++) if (norm(REL_P[i][1]) === q) return (REL_PQ[q] = REL_P[i][0]); for (i = 0; i < REL_P.length; i++) if (REL_P[i][2].test(q)) return (REL_PQ[q] = REL_P[i][0]); return (REL_PQ[q] = '=' + q); }
  function relPN(k) { var p = relPDe(k), c; if (p) return p[1]; c = relTodos().filter(function (x) { return x.pf && relPK(x.pf) === k; })[0]; return c ? c.pf : k.slice(1); }
  /* las que hay en la base, de la que más tiene a la que menos */
  function relPs() { var N = {}; relTodos().forEach(function (c) { if (c.pf && !c.x) { var k = relPK(c.pf); N[k] = (N[k] || 0) + 1; } }); return Object.keys(N).sort(function (a, b) { return N[b] - N[a] || relPN(a).localeCompare(relPN(b), 'es'); }).map(function (k) { return [k, relPN(k), N[k]]; }); }
  /* «Ana contadora», «Plomero Juan», «Arq. López»: la profesión suele estar en el nombre con que se agenda. «Juan Escribano» puede ser el apellido: esas palabras cuentan solo adelante */
  function relProfNom(n) {
    var W = String(n || '').split(/\s+/), i, q; if (W.length < 2) return '';
    for (i = 0; i < W.length; i++) {
      q = norm(W[i]).replace(/[^a-z]/g, ''); if (/^(arq|ing|cdor|cdora)$/.test(q) && !i) return { arq: 'Arquitectura', ing: 'Ingeniería' }[q] || 'Contabilidad';
      if (/^(contador|escribano|carpintero|maestro|pintor|portero|barbero)$/.test(q) ? !i : /^(abogad[oa]|contadora|arquitect[oa]|ingenier[oa]|medic[oa]|pediatra|cardiolog[oa]|ginecolog[oa]|odontolog[oa]|dentista|psicolog[oa]|psiquiatra|kinesiolog[oa]|nutricionista|enfermer[oa]|veterinari[oa]|farmaceutic[oa]|escribana|electricista|plomer[oa]|gasista|carpintera|pintora|albanil|cerrajer[oa]|jardiner[oa]|paisajista|mecanic[oa]|peluquer[oa]|fotograf[oa]|periodista|docente|maestra|profesora?|profe|encargad[oa]|portera|martiller[oa]|chofer|remiser[oa]|taxista|camioner[oa]|disenadora?|programadora?|cociner[oa]|chef|secretaria|cosmetologa|manicura|masajista|traductora?|locutora?|gestora?|despachante)$/.test(q)) return cap(W[i].toLowerCase().replace(/[^\p{L}]/gu, ''));
    } return '';
  }
  /* esto no se guarda, ni como etiqueta */
  function relSens(t) { return /^(es )?(judi[oa]s?|catolic[oa]s?|evangelic[oa]s?|cristian[oa]s?|protestantes?|ortodox[oa]s?|hebre[oa]s?|musulman(a|es|as)?|islamic[oa]s?|testigos? de jehova|mormon(a|es)?|budistas?|umbanda|ate[oa]s?|agnostic[oa]s?|religios[oa]s?|peronistas?|kirchneristas?|macristas?|libertari[oa]s?|mileistas?|radicales|comunistas?|socialistas?|sindicalistas?|gays?|lesbianas?|bisexual(es)?|homosexual(es)?|trans|hiv|vih|cancer|diabetic[oa]s?|celiac[oa]s?|depresi(on|v[oa])|discapacitad[oa]s?|enferm[oa]s?|embarazad[oa]s?|gitan[oa]s?|indigenas?|negr[oa]s?)$/.test(norm(t)); }
  function relSensTx(t) { return '«' + t + '» no se puede guardar: la ley de datos personales no deja anotar religión, política, salud ni origen.'; }

  /* ---------- en palabras ---------- */
  function relHijosTx(c) { var E = { c: 'chicos', a: 'adolescentes', g: 'grandes' }; return !c.hi ? '' : c.hi === 'n' ? 'No tiene hijos' : (c.hi === 'm' ? 'Mamá' : 'Papá') + ((c.he || []).length ? ', hijos ' + relTx(['c', 'a', 'g'].filter(function (k) { return c.he.indexOf(k) >= 0; }).map(function (k) { return E[k]; })) : ''); }
  function relVence(c) { if (c.vi !== 'a' || !/^\d{4}-\d\d$/.test(c.vc || '')) return null; var f = c.vc + '-01', d = dayDiff(f); return { d: d, f: f, ini: addDaysStr(f, -90), ya: d <= 90 && d > -31, mes: MESES[+c.vc.slice(5) - 1] + (d > 330 || d < -31 ? ' de ' + c.vc.slice(0, 4) : '') }; }
  function relVivTx(c) { var v = relVence(c); return c.vi === 'd' ? 'Casa propia' : c.vi === 'a' ? 'Alquila' + (v ? (v.d < -31 ? ', se le venció en ' : ', se le vence en ') + v.mes : '') : ''; }
  function relEdad(c) { var y = +String(c.cu || '').slice(0, 4), h = todayStr(); return y > 1900 ? +h.slice(0, 4) - y - (h.slice(5) < String(c.cu).slice(5) ? 1 : 0) : 0; }
  function relEdadK(c) { var e = relEdad(c); return !e ? '' : e < 35 ? '1' : e < 50 ? '2' : e < 65 ? '3' : '4'; }
  /* lo que conviene tener a mano al hablarle */
  function relSabe(c) { return [c.pf, relHijosTx(c), relVivTx(c), (c.e || []).join(', ')].filter(Boolean).join(' · '); }

  /* ---------- los días para saludar ---------- */
  /* «MM-DD», «d3-10» (tercer domingo de octubre) o «n256» (el día 256 del año) */
  var REL_DC = {};
  function relDiaY(r, y) { var m = /^d(\d)-(\d\d)$/.exec(r), d; if (m) { d = new Date(y, +m[2] - 1, 1); d.setDate(1 + (7 - d.getDay()) % 7 + 7 * (+m[1] - 1)); } else if (r.charAt(0) === 'n') d = new Date(y, 0, +r.slice(1)); else return y + '-' + r; return dayStr(d); }
  function relDiaD(r) { var hoy = todayStr(), i, f, d; if (REL_DC.h !== hoy) REL_DC = { h: hoy }; if (!REL_DC[r]) { for (i = 0; i < 2; i++) { f = relDiaY(r, +hoy.slice(0, 4) + i); d = dayDiff(f); if (d >= -1) break; } REL_DC[r] = { f: f, d: d }; } return REL_DC[r]; }
  /* los que son para muchos: van como campaña. [clave, cuándo, qué es, uno, varios, el saludo, a quiénes, el botón] */
  var REL_DG = [
    ['mad', 'd3-10', 'Día de la Madre', 'mamá', 'mamás', 'Hola {nombre}, ¡feliz Día de la Madre! Que la pases muy lindo con los tuyos.', { h: ['m'] }, 'Saludarlas'],
    ['pad', 'd3-06', 'Día del Padre', 'papá', 'papás', 'Hola {nombre}, ¡feliz Día del Padre! Que la pases muy lindo con los tuyos.', { h: ['p'] }, 'Saludarlos'],
    ['nin', 'd3-08', 'Día del Niño', 'persona con hijos chicos', 'personas con hijos chicos', 'Hola {nombre}, ¿cómo estás? ¡Feliz Día del Niño para los chicos! Que lo pasen muy lindo.', { k: ['c'] }, 'Saludar'],
    ['ami', '07-20', 'Día del Amigo', 'amigo', 'amigos', 'Hola {nombre}, ¡feliz Día del Amigo! Un abrazo grande.', { g: ['ami'] }, 'Saludarlos'],
    ['vec', '06-11', 'Día del Vecino', 'vecino', 'vecinos', 'Hola {nombre}, ¡feliz Día del Vecino! Cualquier cosa que necesites en el barrio, contá conmigo.', { g: ['vec'] }, 'Saludarlos'],
    ['ani', '04-29', 'Día del Animal', 'persona con mascota', 'personas con mascota', 'Hola {nombre}, ¿cómo estás? Hoy es el Día del Animal: ¡un mimo para tu mascota!', 0, 'Saludar']];
  function relDiaDe(k) {
    var g = REL_DG.filter(function (x) { return x[0] === k; })[0], q; if (g) { q = relDiaD(g[1]); return { k: k, d: q.d, f: q.f, n: g[2], s: [g[3], g[4]], tx: g[5], F: g[6] || { e: relEtis().map(function (t) { return norm(t[0]); }).filter(function (t) { return /^(perr|gat|mascota)/.test(t); }) }, bt: g[7], marca: k === 'mad' || k === 'pad' ? k.charAt(0) : '' }; }
    var p = relPDe(k), D = p && p[3].map(function (x) { var y = relDiaD(x[0]); return { d: y.d, f: y.f, n: x[1] }; }).sort(function (a, b) { return a.d - b.d; })[0]; return D ? { k: k, d: D.d, f: D.f, n: D.n, s: ['persona', 'personas'], tx: ((REL.M.tx || {}).dp || REL_TX.dp[1]).replace(/\{dia\}/g, D.n), F: { p: [k] }, bt: 'Saludar', marca: '', prof: 1 } : null;
  }
  function relDiaL(D) { return D.k === 'ani' && !D.F.e.length ? [] : relFiltra(Object.assign(relF0(), D.F)); }
  /* todas las fechas de la base entre hoy + a y hoy + b: las de cada uno y las que comparten varios */
  function relAgenda(a, b) {
    var L = [], P = {}; function va(d) { return d >= a && d <= b; }
    relTodos().forEach(function (c) {
      if (c.x) return; var u = relAnual(c.cu), n = relAnual(c.an), k = c.pf ? relPK(c.pf) : ''; if (u && va(u.d)) L.push({ d: u.d, f: u.f, q: 'cu', c: c, ic: 'gift', t: 'Cumple años' }); if (n && n.a > 0 && va(n.d)) L.push({ d: n.d, f: n.f, q: 'an', c: c, ic: 'key', t: n.a === 1 ? 'Un año de la firma' : n.a + ' años de la firma' });
      if (c.p && va(dayDiff(c.p))) L.push({ d: dayDiff(c.p), f: c.p, q: 'p', c: c, ic: 'clock', t: c.pm || 'Quedaron en hablar' }); (c.fx || []).forEach(function (x) { var y = relAnual(x[0]); if (y && va(y.d)) L.push({ d: y.d, f: y.f, q: 'fx', c: c, ic: 'gift', t: cap(x[1]) }); }); if (k && relPDe(k)) (P[k] = P[k] || []).push(c);
    });
    Object.keys(P).forEach(function (k) { relPDe(k)[3].forEach(function (x) { var y = relDiaD(x[0]); if (va(y.d)) L.push({ d: y.d, f: y.f, q: 'dp', L: P[k], ic: 'gift', t: x[1], F: { p: [k] }, s: ['persona', 'personas'] }); }); });
    REL_DG.forEach(function (g) { var D = relDiaDe(g[0]), M = va(D.d) ? relDiaL(D) : []; if (M.length) L.push({ d: D.d, f: D.f, q: 'dg', L: M, ic: 'gift', t: D.n, F: D.F, s: D.s }); });
    return L.sort(function (x, y) { return x.d - y.d; });
  }
  function relPrimeros(L, m) { return relTx(L.slice(0, L.length > m ? m - 1 : m).map(function (c) { return relPri(c) || c.n; }).concat(L.length > m ? [(L.length - m + 1) + ' más'] : [])); }

  /* ---------- por qué hablarle hoy ---------- */
  function relArt(t) { t = String(t || '').trim(); var m = t.charAt(0).toLowerCase() + t.slice(1); return /^(el|la|los|las|su|un|una) /i.test(t) ? m : /^(cumple|aniversario|d[ií]a|casamiento|nacimiento)/i.test(t) ? 'el ' + m : /^(boda|fiesta|graduaci)/i.test(t) ? 'la ' + m : 'una fecha especial: ' + t; }
  function relFx(c) { var L = (c.fx || []).map(function (x) { var y = relAnual(x[0]); return y ? { d: y.d, f: y.f, t: x[1] } : null; }).filter(Boolean).sort(function (a, b) { return a.d - b.d; }); return L[0] || null; }
  /* si ese día lo comparten más de 8, no van de a uno a la lista: se ofrece la campaña */
  var REL_DP_MAX = 8;
  function relDpMuchos(k) { var q = REL.v + todayStr(); if (REL.dpk !== q) { REL.dpk = q; REL.dpn = {}; relTodos().forEach(function (c) { if (c.pf && !c.x) { var p = relPK(c.pf); REL.dpn[p] = (REL.dpn[p] || 0) + 1; } }); } return (REL.dpn[k] || 0) > REL_DP_MAX; }
  function relExcusa(c, e, hoy) {
    var f = relFx(c), k = c.pf ? relPK(c.pf) : '', p = k && relPDe(k) ? relDiaDe(k) : null, v = relVence(c);
    if (f && f.d <= 0 && !(e.u >= f.f)) return { k: 'fx', v: 750 + f.d, e: e, t: (f.d ? cap(relCuando(f.d)) + ' fue ' : 'Hoy es ') + relArt(f.t) };
    if (p && p.d <= 0 && !(e.u >= p.f) && !relDpMuchos(k)) return { k: 'dp', v: 690 + p.d, e: e, t: (p.d ? 'Ayer fue el ' : 'Hoy es el ') + p.n };
    /* el alquiler: desde tres meses antes y hasta que hablen. Entra en los de cada día, antes que el resto (menos de 600): así la lista no crece */
    if (v && v.ya && !(c.p > hoy) && !(e.lf >= v.ini) && !(e.u && haceD(e.u) < 14)) return { k: 'vc', v: 500 - v.d / 100, e: e, t: 'Se le vence el alquiler en ' + v.mes };
    return null;
  }
  function relFiesta(k) { return /^(cu|an|fx|dp)$/.test(k); }
  /* lo que cambia en el mensaje según la excusa */
  function relExVar(c) { var k = c.pf ? relPK(c.pf) : '', p = k && relPDe(k) ? relDiaDe(k) : null, f = relFx(c), v = relVence(c); return { dia: p ? p.n : 'día', fecha: f ? relArt(f.t) : 'una fecha especial', vence: v ? v.mes : 'unos meses' }; }
  /* la próxima, para la ficha */
  function relProxima(c) {
    var L = [], u = relAnual(c.cu), a = relAnual(c.an), f = relFx(c), k = c.pf ? relPK(c.pf) : '', p = k && relPDe(k) ? relDiaDe(k) : null, v = relVence(c); if (u) L.push([u.d, u.f, 'Cumpleaños']); if (a && a.a > 0) L.push([a.d, a.f, 'Aniversario de la firma']); if (f) L.push([f.d, f.f, cap(f.t)]); if (p) L.push([p.d, p.f, p.n]);
    if (v && v.d > 90) L.push([v.d - 90, v.ini, 'Se acerca el fin de su alquiler']); REL_DG.forEach(function (g) { if (g[0] === 'ani' ? (c.e || []).some(function (t) { return /^(perr|gat|mascota)/.test(norm(t)); }) : relPasa(c, Object.assign(relF0(), g[6]), '')) { var D = relDiaD(g[1]); L.push([D.d, D.f, g[2]]); } });
    L = L.filter(function (x) { return x[0] > 0; }).sort(function (x, y) { return x[0] - y[0]; })[0]; return L ? L[2] + ', ' + relElDia(L[1]) : '';
  }

  /* ---------- los días que son para muchos ---------- */
  function relDiaK(k) { var D = relDiaDe(k); if (!D) return null; var n = relDiaL(D).length; return { k: 'd:' + k, i: 'gift', t: D.n, s: n + ' ' + D.s[n === 1 ? 0 : 1] + ' de tu base', n: D.n + ' ' + D.f.slice(0, 4), F: D.F, dia: 1, dk: k + D.f, tx: function () { return D.tx; } }; }
  function relDiasDe(dias) { return REL_DG.map(function (g) { return relDiaDe(g[0]); }).concat(REL_P.filter(function (p) { return p[3].length && relDpMuchos(p[0]); }).map(function (p) { return relDiaDe(p[0]); })).filter(function (D) { return D.d >= 0 && D.d <= dias; }); }
  function relDiaYa(D) { return relKLista().some(function (k) { return k.dk === D.k + D.f; }); }
  /* los de hoy con gente para saludar, y el de la Madre o el del Padre unos días antes, para marcar quiénes son */
  function relDiasHoy() { return relDiasDe(0).map(function (D) { D.L = relDiaL(D); return D; }).filter(function (D) { return D.L.length && !relDiaYa(D); }); }
  function relDiasMarca() { return relDiasDe(7).filter(function (D) { return D.marca && REL.M.mk !== D.k + D.f && !relDiaYa(D) && (D.d > 0 || !relDiaL(D).length) && relTodos().some(function (c) { return !c.x && !c.hi; }); }); }
  /* los de hoy van arriba de todo; marcar quiénes son, después de la lista */
  function relDiasArriba() {
    return !aseLive() ? [] : relDiasHoy().map(function (D) { var n = D.L.length; return el('div', { class: 'tk-act rel-of' }, el('span', { class: 'dia-i t-o' }, icon('gift', 18)), el('div', {}, el('b', { text: 'Hoy es el ' + D.n }), el('span', { class: 'sm', text: 'Tenés ' + n + ' ' + D.s[n === 1 ? 0 : 1] + ' en tu base. El saludo ya está escrito.' })), el('button', { type: 'button', class: 'btn primary', text: n === 1 ? 'Saludar' : D.bt, onclick: function () { relNueva('d:' + D.k); } })); });
  }
  function relDiasAbajo() {
    return !aseLive() ? [] : relDiasMarca().map(function (D) { var n = relDiaL(D).length, dia = D.d === 0 ? 'Hoy' : D.d === 1 ? 'Mañana' : 'El domingo'; return el('div', { class: 'tk-act rel-of' }, el('span', { class: 'dia-i t-o' }, icon('gift', 18)), el('div', {}, el('b', { text: dia + ' es el ' + D.n }), el('span', { class: 'sm', text: n ? 'Marcaste ' + n + ' ' + D.s[n === 1 ? 0 : 1] + '. Fijate si falta alguien.' : 'Marcá quiénes son ' + D.s[1] + (D.d ? ' y ese día te queda el saludo escrito.' : ' y les mandás el saludo.') })), el('button', { type: 'button', class: 'btn', text: 'Marcar', onclick: function () { relMarca(D); } })); });
  }
  /* en el celular, al abrir una ventana el foco va arriba y no al primer campo: si no, salta el teclado y la tapa */
  function relQuieto(n) { if (esMovil()) { n.tabIndex = -1; n.setAttribute('autofocus', ''); n.classList.add('rel-qt'); } return n; }
  function relMarca(D) {
    if (!relPuede()) return; var v = D.marca, o = { ce: 0, co: 1, le: 2 }, A = relTodos().filter(function (c) { return !c.x && (!c.hi || c.hi === v); }).sort(function (a, b) { return (a.hi === v ? 0 : 1) - (b.hi === v ? 0 : 1) || (o[a.c] == null ? 3 : o[a.c]) - (o[b.c] == null ? 3 : o[b.c]) || (norm(a.n) < norm(b.n) ? -1 : 1); }), S = {}, q = '', ver = 80, caja = el('div', { class: 'rel-rl' }), ok = el('button', { type: 'button', class: 'btn primary', onclick: guarda });
    A.forEach(function (c) { if (c.hi === v) S[c.id] = 1; }); function cuenta() { var n = Object.keys(S).length; ok.textContent = n ? 'Guardar ' + n : 'Guardar'; }
    function pinta() { var W = A.filter(function (c) { return !q || norm(c.n).indexOf(norm(q)) >= 0; }); caja.replaceChildren.apply(caja, W.slice(0, ver).map(function (c) { var i = el('input', { type: 'checkbox', checked: S[c.id] ? true : null }); i.addEventListener('change', function () { if (i.checked) S[c.id] = 1; else delete S[c.id]; cuenta(); }); return el('label', { class: 'rel-ri' }, i, relAv(c), el('span', { class: 'rel-lx' }, el('b', { text: c.n }), el('span', { class: 'sm', text: [c.pf, relDe(REL_G, c.g), c.z].filter(Boolean).join(' · ') || c.t }))); }).concat(W.length > ver ? [el('button', { type: 'button', class: 'dia-ver', text: 'Ver más (' + (W.length - ver) + ')', onclick: function () { ver += 100; pinta(); } })] : W.length ? [] : [el('p', { class: 'hint', text: 'No hay nadie con ese nombre.' })])); cuenta(); }
    function guarda() { var L = A.filter(function (c) { return !!S[c.id] !== (c.hi === v); }).map(function (c) { return Object.assign(JSON.parse(JSON.stringify(c)), { hi: S[c.id] ? v : '', he: S[c.id] ? c.he : '' }); }), n = Object.keys(S).length; if (L.length) relGuarda(L); relMeta({ mk: D.k + D.f }); closeModal(true); relPinta(); toast(n ? 'Listo: ' + n + ' ' + D.s[n === 1 ? 0 : 1] + '. ' + (D.d ? 'El domingo te queda el saludo escrito.' : v === 'm' ? 'Ya las podés saludar.' : 'Ya los podés saludar.') : 'Guardado.'); }
    var b = A.length > 12 ? el('input', { type: 'search', class: 'g-search', placeholder: 'Buscar', 'aria-label': 'Buscar en la lista' }) : null; if (b) b.addEventListener('input', function () { q = b.value; pinta(); });
    showModal('¿Quiénes son ' + D.s[1] + '?', el('div', { class: 'field rel-rv' }, relQuieto(el('p', { class: 'sm', text: v === 'm' ? 'Tildá las que sepas. Queda en la ficha de cada una y sirve para filtrar.' : 'Tildá los que sepas. Queda en la ficha de cada uno y sirve para filtrar.' })), b, caja), [el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), ok]); pinta();
  }

  /* ---------- cargar lo que sabe: la misma parte en la ficha, después de una charla y al completar de a uno ---------- */
  function relMesIn(v) {
    var y0 = +todayStr().slice(0, 4), m = el('select', { 'aria-label': 'Mes', 'data-nosearch': '1' }, [el('option', { value: '', text: 'Mes' })].concat(MESES.map(function (x, i) { return el('option', { value: pad(i + 1), text: cap(x) }); }))), a = el('select', { 'aria-label': 'Año', 'data-nosearch': '1' }, [el('option', { value: '', text: 'Año' })].concat([0, 1, 2, 3, 4].map(function (i) { return el('option', { value: String(y0 + i), text: String(y0 + i) }); }))), q = /^(\d{4})-(\d\d)$/.exec(v || '') || [];
    if (q[1] && +q[1] < y0) a.insertBefore(el('option', { value: q[1], text: q[1] }), a.children[1]); m.value = q[2] || ''; a.value = q[1] || ''; m.addEventListener('change', function () { if (m.value && !a.value) a.value = String(y0 + (m.value < todayStr().slice(5, 7) ? 1 : 0)); });
    return { n: el('div', { class: 'rel-me2' }, m, a), v: function () { return m.value && a.value ? a.value + '-' + m.value : ''; } };
  }
  function relPLista() { var V = {}; REL_P.forEach(function (p) { V[norm(p[1])] = p[1]; }); relTodos().forEach(function (c) { if (c.pf && !V[norm(c.pf)]) V[norm(c.pf)] = c.pf; }); return Object.keys(V).sort().map(function (k) { return V[k]; }); }
  function relTags(v) { return String(v || '').split(',').map(function (x) { return x.trim().replace(/^#/, ''); }).filter(function (x, k, L) { return x && L.map(norm).indexOf(norm(x)) === k; }).slice(0, 12); }
  function relMasDe(c, o) {
    o = o || {}; var S = { hi: c.hi || '', he: (c.he || []).slice(), vi: c.vi || '' }, id = 'relPL' + (REL.sec++), pf = el('input', { type: 'text', value: c.pf || '', list: id, autocomplete: 'off', maxlength: 60, placeholder: 'Ej.: médica, comerciante' }), vm = relMesIn(c.vc), err = el('p', { class: 'hint err', hidden: true, role: 'alert' });
    var ed = el('div', { hidden: !/[mp]/.test(S.hi) || null }, preg('¿De qué edad son?', relChips([['c', 'Chicos'], ['a', 'Adolescentes'], ['g', 'Grandes']], function () { return S.he; }, function (k) { var p = S.he.indexOf(k); if (p < 0) S.he.push(k); else S.he.splice(p, 1); }))), ve = el('div', { hidden: S.vi !== 'a' || null }, preg('¿Cuándo se le vence el contrato?', vm.n));
    var et = el('input', { type: 'text', value: (c.e || []).join(', '), autocomplete: 'off', placeholder: 'Ej.: River, colegio, inversor', 'aria-label': 'Gustos y etiquetas' }), G = [], V = {}; relEtis().slice(0, 5).map(function (x) { return x[0]; }).concat(REL_GU).forEach(function (t) { if (!V[norm(t)] && G.length < 14) { V[norm(t)] = 1; G.push([norm(t), t]); } });
    var gu = relChips(G, function () { return relTags(et.value).map(norm); }, function (k) { var L = relTags(et.value), p = L.map(norm).indexOf(k); if (p < 0) L.push(G.filter(function (x) { return x[0] === k; })[0][1]); else L.splice(p, 1); et.value = L.join(', '); });
    et.addEventListener('input', function () { var L = relTags(et.value).map(norm); Array.prototype.forEach.call(gu.children, function (b, i) { var s = L.indexOf(G[i][0]) >= 0; b.classList.toggle('on', s); b.setAttribute('aria-pressed', String(s)); }); });
    var FX = [], fc = el('div', { class: 'rel-fxs' }), fm = el('button', { type: 'button', class: 'linkish', text: 'Sumar una fecha', onclick: function () { otra(['', '']).focus(); } }); function otra(x) { var d = relCumIn(x[0]), t = el('input', { type: 'text', value: x[1], maxlength: 60, placeholder: 'Ej.: aniversario de casados', 'aria-label': 'Qué se festeja' }); FX.push([d, t]); fc.append(el('div', { class: 'rel-fxl' }, d.n, t)); fm.hidden = FX.length > 2; return t; } (c.fx || []).forEach(otra);
    var P = o.sug ? relPs().slice(0, 4).map(function (x) { return x[1]; }).concat(['Medicina', 'Docencia', 'Abogacía', 'Contabilidad', 'Comercio propio', 'Jubilado o jubilada']).filter(function (x, i, L) { return L.indexOf(x) === i; }).slice(0, 7) : [];
    var ps = P.length ? relChips(P.map(function (x) { return [norm(x), x]; }), function () { return norm(pf.value); }, function (k) { pf.value = norm(pf.value) === k ? '' : P.filter(function (x) { return norm(x) === k; })[0]; }) : null;
    return { prof: function (t) { if (t && !pf.value.trim()) pf.value = t; }, n: el('div', { class: 'field rel-mm' }, fld('A qué se dedica', pf), ps, preg('¿Tiene hijos?', relChips([['m', 'Es mamá'], ['p', 'Es papá'], ['n', 'No tiene']], function () { return S.hi; }, function (k) { S.hi = S.hi === k ? '' : k; ed.hidden = !/[mp]/.test(S.hi); })), ed, preg('¿Dónde vive?', relChips([['d', 'Casa propia'], ['a', 'Alquila']], function () { return S.vi; }, function (k) { S.vi = S.vi === k ? '' : k; ve.hidden = S.vi !== 'a'; })), ve,
      preg('Gustos y etiquetas', el('div', { class: 'rel-gu' }, gu, et, el('span', { class: 'sm', text: 'Religión, política y salud no se anotan: la ley de datos personales no lo permite.' }))), o.corto ? null : preg('Otras fechas para saludarlo', el('div', { class: 'rel-gu' }, fc, fm)), err, el('datalist', { id: id }, relPLista().map(function (x) { return el('option', { value: x }); }))),
      /* false si hay algo para corregir */
      v: function () {
        var E = relTags(et.value), m = E.concat([pf.value]).filter(relSens)[0]; err.hidden = true; if (m) { err.textContent = relSensTx(m); err.hidden = false; err.scrollIntoView({ block: 'nearest' }); return false; }
        var X = { pf: pf.value.trim().slice(0, 60), hi: S.hi, he: /[mp]/.test(S.hi) ? S.he : '', vi: S.vi, vc: S.vi === 'a' ? vm.v() : '', e: E }; if (!o.corto) X.fx = FX.map(function (x) { var f = x[0].v(), t = x[1].value.trim(); return f && t ? [f, t] : null; }).filter(Boolean); return X;
      } };
  }
  /* de los que no sabe nada: primero los más cercanos */
  function relFaltan() { var o = { ce: 0, co: 1, le: 2 }, s = REL.salt || {}; return relTodos().filter(function (c) { return !c.x && c.c && !c.pf && !c.hi && !c.vi && !s[c.id]; }).sort(function (a, b) { return o[a.c] - o[b.c] || (norm(a.n) < norm(b.n) ? -1 : 1); }); }
  function relConoce(ids, i, fin) {
    if (!relPuede()) return; ids = ids || relFaltan().map(function (c) { return c.id; }); i = i || 0; while (i < ids.length && !REL.C[ids[i]]) i++; var c = REL.C[ids[i]], uno = ids.length === 1;
    if (!c) { closeModal(true); toast(ids.length ? 'Listo. Ya podés filtrar con esos datos.' : 'De todos sabés algo. Para sumar más, entrá a cada ficha.'); relPinta(); return; } var X = relMasDe(c, { sug: 1, corto: !uno }); function sig() { if (fin) setTimeout(fin, 60); else if (uno) relPinta(); else relConoce(ids, i + 1); }
    showModal('¿Qué sabés de ' + (relPri(c) || c.n) + '?' + (uno ? '' : ' · ' + (i + 1) + ' de ' + ids.length), el('div', { class: 'field rel-fo' }, relQuieto(el('div', { class: 'seg-q' }, relAv(c, 1), el('div', {}, el('div', { class: 'rel-nm' }, el('b', { text: c.n }), relTag(c)), el('span', { class: 'sm', text: [relDe(REL_G, c.g), c.z, c.no ? relCorta(c.no, 90) : ''].filter(Boolean).join(' · ') })))), X.n),
      [el('button', { type: 'button', class: 'btn ghost', text: uno ? 'Cancelar' : 'Seguir después', onclick: function () { closeModal(null); if (fin) setTimeout(fin, 60); else relPinta(); } }), uno ? null : el('button', { type: 'button', class: 'btn', text: 'No sé', onclick: function () { (REL.salt = REL.salt || {})[c.id] = 1; sig(); } }), el('button', { type: 'button', class: 'btn primary', text: uno ? 'Guardar' : 'Guardar y seguir', onclick: function () { var v = X.v(); if (!v) return; if (!v.pf && !v.hi && !v.vi) (REL.salt = REL.salt || {})[c.id] = 1; relGuarda([Object.assign(JSON.parse(JSON.stringify(REL.C[c.id])), v)]); if (uno) { closeModal(true); toast('Guardado.'); } sig(); } })].filter(Boolean));
  }

  /* ---------- cambiar a varios juntos ---------- */
  function relCambia(L) {
    var k = L.length, S = { c: '' }, tx = k === 1 ? '1 contacto' : k + ' contactos'; function sel(O) { return el('select', { 'data-nosearch': '1' }, [['', 'No cambiar']].concat(O).map(function (o) { return el('option', { value: o[0], text: o[1] }); })); } function inp(id) { return el('input', { type: 'text', list: id, autocomplete: 'off', placeholder: 'No cambiar' }); }
    var g = sel(REL_G), z = inp('relZ2'), pf = inp('relP2'), hi = sel([['m', 'Son mamás'], ['p', 'Son papás'], ['n', 'No tienen']]), vi = sel([['d', 'Casa propia'], ['a', 'Alquilan']]), e = el('input', { type: 'text', list: 'relE2', autocomplete: 'off', placeholder: 'Ej.: inversor' }), err = el('p', { class: 'hint err', hidden: true, role: 'alert' });
    function lista(id, V) { return el('datalist', { id: id }, V.map(function (x) { return el('option', { value: x }); })); }
    function va(A, tx) { relGuarda(A); REL.sel = null; relPinta(); undoToast(tx, function () { relGuarda(L); relPinta(); }); }
    function aplica() {
      var E = relTags(e.value), m = E.concat([pf.value]).filter(relSens)[0]; if (m) { err.textContent = relSensTx(m); err.hidden = false; return; } if (!S.c && !g.value && !z.value.trim() && !pf.value.trim() && !hi.value && !vi.value && !E.length) { err.textContent = 'Elegí qué cambiar.'; err.hidden = false; return; }
      closeModal(true); va(L.map(function (c) { var d = JSON.parse(JSON.stringify(c)); if (S.c) d.c = S.c; if (g.value) d.g = g.value; if (z.value.trim()) d.z = z.value.trim().slice(0, 60); if (pf.value.trim()) d.pf = pf.value.trim().slice(0, 60); if (hi.value) { d.hi = hi.value; if (hi.value === 'n') d.he = ''; } if (vi.value) { d.vi = vi.value; if (vi.value === 'd') d.vc = ''; } if (E.length) d.e = (d.e || []).concat(E.filter(function (t) { return (d.e || []).map(norm).indexOf(norm(t)) < 0; })).slice(0, 12); return d; }), 'Listo: cambiaste ' + tx + '.');
    }
    showModal('Cambiar ' + tx, el('div', { class: 'field rel-fo' }, preg('Qué tan cerca están', relChips(['ce', 'co', 'le'].map(function (q) { return [q, REL_C[q][1]]; }), function () { return S.c; }, function (q) { S.c = S.c === q ? '' : q; })), el('div', { class: 'grid' }, fld('De dónde los conocés', g), fld('Zona', z), fld('A qué se dedican', pf), fld('Hijos', hi), fld('Vivienda', vi), fld('Sumarles una etiqueta', e)), err, lista('relZ2', relZonas()), lista('relP2', relPLista()), lista('relE2', relEtis().map(function (x) { return x[0]; }))),
      [el('button', { type: 'button', class: 'btn ghost danger', text: 'Sacarlos de mi base', onclick: async function () { closeModal(null); if (!(await confirmBox('¿Sacar ' + tx + ' de tu base?', 'Se borran con su historia.', 'Sacar', true))) return; relBorra(L); REL.sel = null; relPinta(); undoToast('Listo: ' + tx + ' menos.', function () { relGuarda(L); relPinta(); }); } }), el('button', { type: 'button', class: 'btn ghost', text: 'Cancelar', onclick: function () { closeModal(null); } }), el('button', { type: 'button', class: 'btn primary', text: 'Aplicar', onclick: aplica })]);
  }

  /* ---------- ida y vuelta con Excel ---------- */
  function relHijosLee(t) { t = norm(t); var h = /\bmam/.test(t) || /\bmadre/.test(t) ? 'm' : /\bpap/.test(t) || /\bpadre/.test(t) ? 'p' : /^(no|0|sin|ninguno)\b/.test(t) ? 'n' : ''; return { hi: h, he: h === 'm' || h === 'p' ? [['c', /chic|nene|bebe/], ['a', /adolesc/], ['g', /grand|mayor/]].filter(function (x) { return x[1].test(t); }).map(function (x) { return x[0]; }) : [] }; }
  function relVivLee(t) { t = norm(t); return /alquil|inquilin/.test(t) ? 'a' : /propi|duen/.test(t) ? 'd' : ''; }
  function relVcLee(t) { var m = /^(\d{1,2})[\/\-](\d{4})$/.exec(String(t || '').trim()) || (/^(\d{4})-(\d\d)/.exec(String(t || '').trim()) || []).slice(0, 3), a = m.length === 3 ? (m[1].length === 4 ? [m[1], m[2]] : [m[2], m[1]]) : null; return a && +a[1] >= 1 && +a[1] <= 12 ? a[0] + '-' + pad(+a[1]) : ''; }
