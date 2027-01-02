import subprocess, sys
R='/home/claude/embudo'; S='/home/claude/tk_src/'
s=subprocess.run(['git','-C',R,'show','f5443a3:index.html'],capture_output=True,check=True).stdout.decode('utf-8')
def rep(a,b,n=1):
    global s
    c=s.count(a); assert c==n, ('esperaba %d y hay %d: '%(n,c))+a[:140]
    s=s.replace(a,b)
# Oportunidades: tocar la pestaña o el menú vuelve a la lista; al volver de una tasación se vuelve a la ficha
rep("onclick: function () { gOpen.tab = x[0]; gFill(); $('#gpBody').scrollTop = 0; }, text: x[1] });","onclick: function () { gOpen.tab = x[0]; gOpen.opo = ''; gFill(); $('#gpBody').scrollTop = 0; }, text: x[1] });")
rep("          else { gOpen.tab = x[0]; }\n","          else { gOpen.tab = x[0]; gOpen.opo = ''; }\n")
rep("o.backAse = { id: gOpen.id, tab: gOpen.tab };","o.backAse = { id: gOpen.id, tab: gOpen.tab, opo: gOpen.opo || '' };")
rep("if (gOpen && gOpen.backAse) openAse(gOpen.backAse.id, gOpen.backAse.tab); else closePanels(); });","if (gOpen && gOpen.backAse) aseVolver(gOpen.backAse); else closePanels(); });",2)
rep("if (window.ASE_MODE && gOpen && gOpen.backAse) { openAse(gOpen.backAse.id, gOpen.backAse.tab); return; }","if (window.ASE_MODE && gOpen && gOpen.backAse) { aseVolver(gOpen.backAse); return; }")
rep("onclick: function () { gOpen.tab = x.tab; gFill(); } }, el('span', { class: 'notif-dot' })","onclick: function () { if (x.opo) { var k = x.opo.split(':'); opoIr(k[0], k[1]); return; } gOpen.tab = x.tab; gFill(); } }, el('span', { class: 'notif-dot' })")
rep("  window.addEventListener('popstate', function (e) {\n    if (onbOpen","  window.addEventListener('popstate', function (e) {\n    if (opoAtras()) return;\n    if (onbOpen")
# el título de la sección no se vuelve a escribir si ya está: se llevaba el botón de ayuda
rep("      if (it && tt) tt.textContent = it[1];","      if (it && tt && !(tt.firstChild && tt.firstChild.nodeValue === it[1])) tt.textContent = it[1];")
# en Tokko «Monoambiente» es otro tipo, pero en la tasación es un departamento: comparados tal cual, nunca coincidían
rep("if (s.tipo && c.tipo && c.tipo !== s.tipo) return false;","if (s.tipo && c.tipo && hisTasTipo(c.tipo) !== hisTasTipo(s.tipo)) return false;",2)
# pestañas de Captaciones
rep("[['act', 'Publicadas', act.length], ['hist', 'Historial', bajas.length], ['vend', 'Vendidos', null], ['m2', 'Valores por m²', null]].map(function (t) {","capTabsLista(act.length, bajas.length).map(function (t) {")
# pestaña Consultas en el perfil del asesor
rep("aseCapAvail(a) ? ['cap', 'Captaciones'] : null, ['opo', 'Oportunidades']","aseCapAvail(a) ? ['cap', 'Captaciones'] : null, ['con', 'Consultas'], ['opo', 'Oportunidades']")
rep("    else if (gOpen.tab === 'cap') aseCapTab(a);\n    else if (gOpen.tab === 'ops')","    else if (gOpen.tab === 'cap') aseCapTab(a);\n    else if (gOpen.tab === 'con') aseConTab(a);\n    else if (gOpen.tab === 'ops')")
# ficha para la reunión con el asesor (solo la oficina)
rep("isNew ? null : [['resumen', 'Resumen'], ['ops', 'Planilla'],","isNew ? null : [['resumen', 'Resumen'], window.ASE_MODE || !canGestion() ? null : ['reu', 'Reunión'], ['ops', 'Planilla'],")
rep("    else if (gOpen.tab === 'con') aseConTab(a);\n","    else if (gOpen.tab === 'con') aseConTab(a);\n    else if (gOpen.tab === 'reu' && !window.ASE_MODE) aseReuTab(a);\n")
# Inicio del asesor: consultas y cargas con observaciones
rep("      L.sort(function (x, y) { return y[0] - x[0]; });\n      var sec = el('section', { class: 'g-card para-hoy ase-hoy' }","      try { var cs = consNuevasN(a.id); if (cs) L.push([2, cs === 1 ? 'Tenés 1 consulta nueva' : 'Tenés ' + cs + ' consultas nuevas', function () { gC.por = gC.q = gC.prop = ''; gOpen.sub = 'cons'; ir('con')(); }]); carDe(a.id).filter(function (c) { return c.estado === 'observada'; }).forEach(function (c) { L.push([2, 'La oficina pidió cambios en ' + (dirCorta(carDir(c)) || 'una propiedad'), function () { carAbrir(c.id, 'env'); }]); }); edLista(a.id).filter(function (c) { return c.estado === 'observada'; }).forEach(function (c) { L.push([2, 'La oficina observó tu cambio en ' + edTitulo(c), function () { carAbrir(c.id, 'env'); }]); }); } catch (e3) {}\n      L.sort(function (x, y) { return y[0] - x[0]; });\n      var sec = el('section', { class: 'g-card para-hoy ase-hoy' }")
rep("text: 'Dibujá la zona primero: con ella se filtran los comparables de nuestra base y se arman las búsquedas en los portales.'","text: 'Para afinar, dibujá la zona: con ella se filtran los avisos que encontraste, los comparables de nuestra base y las búsquedas en los portales.'")
# en el informe, una sola foto ocupa todo el lugar y dos se reparten: no quedan recuadros vacíos
rep("PW = 86, PH = 56, TW = (PW - 2) / 2, TH = 27;","PW = 86, PH = 56, TW = (PW - 2) / 2, TH = 27, nf = fs.length, HB = nf < 2 ? PH + 2 + TH : nf === 2 ? (PH + TH) / 2 : PH;")
rep("var big = fs[0] ? await imgBox(fs[0], PW, PH, true) : null, t1 = fs[1] ? await imgBox(fs[1], TW, TH, true) : null,","var big = fs[0] ? await imgBox(fs[0], PW, HB, true) : null, t1 = fs[1] ? await imgBox(fs[1], nf === 2 ? PW : TW, nf === 2 ? HB : TH, true) : null,")
rep("if (big) doc.addImage(big.d, 'JPEG', M, py, PW, PH); else { doc.setFillColor.apply(doc, SOFT); doc.rect(M, py, PW, PH, 'F'); F('light', 8, MUT); doc.text(c.url ? 'Fotos disponibles en el aviso' : 'Sin fotos', M + PW / 2, py + PH / 2, { align: 'center' }); }\n          [t1, t2].forEach(","if (big) doc.addImage(big.d, 'JPEG', M, py, PW, HB); else { doc.setFillColor.apply(doc, SOFT); doc.rect(M, py, PW, HB, 'F'); F('light', 8, MUT); doc.text(c.url ? 'Fotos disponibles en el aviso' : 'Sin fotos', M + PW / 2, py + HB / 2, { align: 'center' }); }\n          if (nf === 2) { if (t1) doc.addImage(t1.d, 'JPEG', M, py + HB + 2, PW, HB); else { doc.setFillColor.apply(doc, SOFT); doc.rect(M, py + HB + 2, PW, HB, 'F'); } } else if (nf > 2) [t1, t2].forEach(")
# copia local de la base: al volver a abrir la página se baja solo lo que cambió
rep("      dbi = fb.initializeFirestore(app, { ignoreUndefinedProperties: true });\n","""      copia = copiaOk && conCopia();
      try { dbi = fb.initializeFirestore(app, copia ? { ignoreUndefinedProperties: true, localCache: fb.persistentLocalCache({ tabManager: fb.persistentSingleTabManager({}) }) } : { ignoreUndefinedProperties: true }); }
      catch (e) { copia = false; dbi = fb.initializeFirestore(app, { ignoreUndefinedProperties: true }); }
""")
rep("  /* ----- base de datos: misma interfaz que dentro de Claude ----- */\n","""  /* ----- copia local de la base -----
     Si la página se vuelve a abrir dentro de la media hora, se baja solo lo que cambió (cada documento que se baja cuenta para el cupo). En iPhone y
     Safari no se usa, porque ahí a veces se corta sola. Se apaga para todos con «sinCopia» en los ajustes de gestión. */
  function conCopia() { try { return !window.__FB_MOCK && !!fb.persistentLocalCache && !!fb.persistentSingleTabManager && localStorage.getItem('juntos-sin-copia') !== '1' && /Chrome\\/|Firefox\\//.test(navigator.userAgent) && !/iPhone|iPad/.test(navigator.userAgent); } catch (e) { return false; } }
  /* primero llega lo guardado y enseguida lo del servidor. Se espera lo del servidor, así nada se decide con datos viejos; en el portal, si la conexión
     no contesta en 4 segundos, se muestra lo guardado */
  function oye(r, cb0, err) {
    /* mientras se recibe algo, la página no dibuja: lo anota y dibuja una sola vez al final (ver «Que responda al toque») */
    function cb(x) { if (window.__corta) window.__corta(); window.__llega = (window.__llega || 0) + 1; try { cb0(x); } finally { window.__llega--; } }
    if (!copia) return fb.onSnapshot(r, cb, err);
    var ya = false, ult = null, js = null, t = setTimeout(function () { if (!ya && ult && window.ASE_MODE && (ult.docs ? ult.docs.length : ult.exists())) { ya = true; pasa(ult); } }, 4000);
    function pasa(s) { if (!s.docs) js = JSON.stringify(s.data() || null); cb(s); }
    var fin = fb.onSnapshot(r, { includeMetadataChanges: true }, function (s) {
      if (!ya) { if (s.metadata.fromCache) { ult = s; return; } ya = true; clearTimeout(t); pasa(s); return; }
      if (s.docs ? s.docChanges().length : JSON.stringify(s.data() || null) !== js) pasa(s);
    }, err);
    return function () { clearTimeout(t); fin(); };
  }
  /* la copia la usa una sola pestaña: la primera que se abre. Las demás trabajan directo con el servidor. Compartida era peor: la segunda esperaba los
     datos de la primera, que de fondo el navegador la frena, y podía tardar más de 10 segundos */
  function copiaMia() {
    return new Promise(function (si) {
      var L = navigator.locks, t = setTimeout(si, 800); function ya() { clearTimeout(t); si(); } if (!L || !L.request) return ya();
      try { L.request('juntos-copia', { ifAvailable: true }, function (l) { copiaOk = !!l; ya(); return l ? new Promise(function () {}) : null; }).catch(ya); } catch (e) { ya(); }
    });
  }
  /* al salir, la copia se borra: en una computadora compartida no queda nada de quien la usó */
  function olvida() { return copia ? fb.terminate(dbi).then(function () { return fb.clearIndexedDbPersistence(dbi); }).catch(function () {}) : Promise.resolve(); }

  /* ----- base de datos: misma interfaz que dentro de Claude ----- */
""")
rep("var fb = null, dbi = null, auth = null, curUser = null, sharedAi = null;","var fb = null, dbi = null, auth = null, curUser = null, sharedAi = null, copia = false, copiaOk = false;")
rep("return (window.__FB_MOCK ? Promise.resolve(window.__FB_MOCK) : loadSdk()).then(function (m) {\n      fb = m;","return (window.__FB_MOCK ? Promise.resolve(window.__FB_MOCK) : Promise.all([loadSdk(), copiaMia()]).then(function (x) { return x[0]; })).then(function (m) {\n      fb = m;")
# si se cierra la sesión en otra pestaña, esta también sale y borra la copia
rep("          if (!u) { curUser = null; if (!done) setLogin('signin'); return; }\n","          if (!u) { curUser = null; if (!done) setLogin('signin'); else olvida().then(function () { location.reload(); }); return; }\n")
rep("onSnapshot: function (cb, err) { return fb.onSnapshot(r, cb, err); },","onSnapshot: function (cb, err) { return oye(r, cb, err); },")
rep("onSnapshot: function (cb, err) { return fb.onSnapshot(q, cb, err); }","onSnapshot: function (cb, err) { return oye(q, cb, err); }")
rep("onSnapshot: function (cb, err) { return fb.onSnapshot(ref(), cb, err); }","onSnapshot: function (cb, err) { return oye(ref(), cb, err); }")
rep("signOut: function () { if (fb && auth) fb.signOut(auth).then(function () { location.reload(); }); }","signOut: function () { if (fb && auth) fb.signOut(auth).then(olvida).then(function () { location.reload(); }); }")
rep("fb.signOut(auth).then(function () { location.reload(); }); };\n","fb.signOut(auth).then(olvida).then(function () { location.reload(); }); };\n")
# al ir a una sección del formulario, el título queda debajo de la barra de pasos y no tapado
rep("onclick: function () { s.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, el('span', { class: 'fs-n', text: String(i + 1) }), t);","onclick: function () { body.scrollTo({ top: body.scrollTop + s.getBoundingClientRect().top - body.getBoundingClientRect().top - bar.offsetHeight - 2, behavior: 'smooth' }); } }, el('span', { class: 'fs-n', text: String(i + 1) }), t);")
# la lista primero: las estadísticas del embudo arrancan cerradas
rep("open = tsv === '1' || (tsv !== '0' && !(window.matchMedia && matchMedia('(max-width: 760px)').matches));","open = tsv === '1';")
rep("el('span', { class: 'sm', text: ' · ' + r.n + (r.n === 1 ? ' comparable · ' : ' comparables · ') + dmy(String(t.creado || '').slice(0, 10)) })","el('span', { class: 'sm tas-nc', text: r.n + (r.n === 1 ? ' comparable · ' : ' comparables · ') + dmy(String(t.creado || '').slice(0, 10)) })")
# las partes de la operación, en la reserva y en el cierre
rep("    gBody([est, opSec, propSec(d, set, false), dinero, notas]);","    gBody([est, opSec, propSec(d, set, false), parSec(d, set), dinero, notas]);")
rep("    gBody([opSec, valSec, propSec(d, set, true), aseSec, factSec, notas]);","    gBody([opSec, valSec, propSec(d, set, true), parSec(d, set), aseSec, factSec, notas]);")
# módulos nuevos, antes del cierre
ancla="  document.querySelectorAll('[data-icon]').forEach(function (n) { n.replaceWith(icon(n.getAttribute('data-icon'), +n.getAttribute('data-size') || 18)); });\n"
# los datos que llegan juntos se dibujan una sola vez
rep("        gReady[n] = true; gRefresh();\n      }, function () { gReady[n] = true; gRefresh(); });","        gReady[n] = true; gRefreshS();\n      }, function () { gReady[n] = true; gRefreshS(); });")
rep("      gReady.ajustes = true;\n      gRefresh();\n    }, function () {});","      gReady.ajustes = true;\n      gRefreshS();\n    }, function () {});")
rep("  function gRefresh() {\n","  var gRefT = 0; function gRefreshS() { if (!gRefT) gRefT = setTimeout(function () { gRefT = 0; gRefresh(); }, 40); }\n  function gRefresh() {\n")
# lo que se eligió para mirar una vez (un mes del proyectado, las importadas) no queda puesto para la próxima
rep("if (gfs[k]) gF[k] = gfs[k]; }); } catch (e) {}","if (gfs[k] && !/^(proj:|revisar$)/.test(gfs[k])) gF[k] = gfs[k]; }); } catch (e) {}")
# la última nota entra entera en la tarjeta
rep("el('span', { class: 'ago', text: t ? 'Última nota ' + ago(t) : '' }),","el('span', { class: 'ago', title: t ? 'Última nota ' + ago(t) : null, text: t ? 'Nota ' + ago(t) : '' }),")
# el formato de los carteles no se mete en las etiquetas
rep("\n.warn { margin: 0; padding: 8px 10px;","\n.warn:where(:not(.tag)) { margin: 0; padding: 8px 10px;")
rep("el('select', { 'aria-label': 'Año' }","el('select', { class: 'btn', 'aria-label': 'Año' }")
# los avisos repetidos no son una pestaña: van al lado de la aclaración de los totales
rep("      tabs.append(b);\n","")
rep("el('button', { type: 'button', class: 'chip' + (gF.capDup ? ' on' : ''), 'aria-pressed': String(!!gF.capDup), title: 'La misma propiedad","el('button', { type: 'button', class: 'linkish', 'aria-pressed': String(!!gF.capDup), title: 'La misma propiedad")
rep("aunque esté publicada en varios avisos.' }));","aunque esté publicada en varios avisos.' }, ' ', b));")
# el favorito «★ Enviar a Juntos»: no abre pestañas y se actualiza solo
rep("    var d = document, VER = /^(ver|leer|mostrar)( la)? (más|mas)|descripción completa|ver descripci/;\n","    var d = document, VER = /^(?:ver|leer|mostrar)(?: la)? (?:más|mas)(?: (?:texto|info|informaci[oó]n|detalles?|descripci[oó]n|caracter[ií]sticas))?[ .…]*$|descripci[oó]n completa|^ver (?:la )?descripci[oó]n/;\n")
rep("""    var L = [];
    [].forEach.call(d.querySelectorAll('button,a,[role=button],span,div,p'), function (b) {
      if (b.children.length > 3) return; var t = (b.innerText || '').trim().toLowerCase();
      if (t.length > 40 || !VER.test(t)) return; var h = b.getAttribute('href'); if (h && !/^#|^javascript/.test(h)) return; L.push(b);
    });
    L = L.filter(function (b) { return !L.some(function (o) { return o !== b && b.contains(o); }); }).slice(0, 6);
    L.forEach(function (b) { try { b.click(); } catch (e) {} });
    setTimeout(go, L.length ? 900 : 0);
""","""    /* para leer la descripción entera se tocan los «Ver más» del texto: nunca un link a otra página, ni nada si es una lista de avisos */
    function fuera(b) { var x = b && b.closest ? b.closest('a[href]') : null; return !!x && !/^\\s*(#|javascript:)/i.test(x.getAttribute('href')); }
    var L = [], Z0 = [[], false]; try { Z0 = tarjetas(); } catch (e) {}
    if (Z0[0].length < 2 || Z0[1]) [].forEach.call(d.querySelectorAll('button,a,[role=button],span,div,p'), function (b) {
      if (b.children.length > 3) return; var t = (b.innerText || '').trim().toLowerCase();
      if (t.length > 40 || !VER.test(t) || fuera(b)) return; L.push(b);
    });
    L = L.filter(function (b) { return !L.some(function (o) { return o !== b && b.contains(o); }); }).slice(0, 6);
    if (!L.length) go(); else desplegar();
    function desplegar() {   /* mientras se despliega, ningún link ni ventana nueva responde */
      var ab = window.open, para = function (e) { if (fuera(e.target)) { e.preventDefault(); e.stopPropagation(); } };
      try { window.open = function () { return null; }; } catch (e) {} d.addEventListener('click', para, true);
      L.forEach(function (b) { try { b.click(); } catch (e) {} });
      setTimeout(function () { d.removeEventListener('click', para, true); try { window.open = ab; } catch (e) {} go(); }, 900);
    }
""")
rep("""    function go() {
      try {
        var cards = [], cw = [], maxW = 0, big = false;
""","""    function tarjetas() {
        var cards = [], cw = [], maxW = 0, big = false;
""")
rep("""        cards = cards.filter(function (c) { return !cards.some(function (o) { return o !== c && o.contains(c); }); });
        var m = d.querySelector('meta[property="og:image"]')""","""        return [cards.filter(function (c) { return !cards.some(function (o) { return o !== c && o.contains(c); }); }), big];
    }
    function go() {
      try {
        var Z = tarjetas(), cards = Z[0], big = Z[1], m = d.querySelector('meta[property="og:image"]')""")
rep("k: 'juntos-comp', v: 4,","k: 'juntos-comp', v: 5,",2)
rep("""  function bmCode(B) { return 'javascript:' + encodeURIComponent('(' + bmMain.toString() + ')(' + JSON.stringify(B || null) + ')'); }
""","""  /* el favorito busca la versión del momento en la plataforma (comparable.js, que sale de bmMain); si el portal no deja, usa la que lleva adentro */
  function bmLleva(B, u, f) {
    var ya = 0; function va(g) { if (ya) return; ya = 1; g(B); } function adentro() { va(f); } if (!u) return adentro(); setTimeout(adentro, 2500);
    try { fetch(u + '?' + Math.floor(Date.now() / 3e5)).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) { va(new Function(t + '\\n;return juntosComp;')()); }).catch(adentro); } catch (e) { adentro(); }
  }
  function bmUrl() { return /^https?:/.test(location.href) ? location.origin + location.pathname.replace(/[^\\/]*$/, '') + 'comparable.js' : ''; }
  function bmCode(B) { return 'javascript:' + encodeURIComponent('(' + bmLleva.toString() + ')(' + JSON.stringify(B || null) + ',' + JSON.stringify(bmUrl()) + ',' + bmMain.toString() + ')'); }
  /* los favoritos de antes del 22/12/2026 llevan el código viejo adentro: hay que cambiarlos una vez */
  function bmVista(v) { try { localStorage.setItem('juntos-bm-v', String(+v || 4)); if (+v >= 5) localStorage.setItem('juntos-bm-instalado', '1'); } catch (e) {} }
  function bmVieja() { return (+lsGet('juntos-bm-v') || 0) < 5 && !!(lsGet('juntos-bm-instalado') || lsGet('juntos-bm-v')); }
""")
rep("          try { col.doc(d.id).delete(); } catch (e) {}\n","          try { col.doc(d.id).delete(); } catch (e) {} if (o && o.k === 'juntos-comp') bmVista(o.v);\n")
rep("""  ok ? compacto() : completo();
  return box;
}
function bsCreds()""","""  function cambiar() {
    box.className = 'tas-step tas-bm'; var slot = el('span', { class: 'tas-bm-slot' }, el('span', { class: 'sm', text: 'Cargando botón…' })); bmAnchor().then(function (r) { slot.replaceChildren(r.a); });
    box.replaceChildren(el('div', { class: 'tas-step-h' }, el('span', { class: 'tas-num', text: '1' }), el('div', {}, el('h3', { text: 'Cambiá el botón de tus favoritos' }), el('p', { class: 'sm', text: 'El que tenés es anterior y a veces abre una pestaña de más. Se cambia una sola vez: el nuevo se actualiza solo.' }))),
      el('ol', { class: 'tas-bm-pasos' }, el('li', {}, el('b', { text: 'Borrá el viejo' }), ': clic derecho sobre «★ Enviar a Juntos» en la barra de favoritos y «Borrar».'), el('li', {}, el('b', { text: 'Arrastrá este' }), ' a la barra: ', slot)),
      el('div', { class: 'row-wrap tas-bm-acts' }, el('button', { type: 'button', class: 'btn', text: 'Ya lo cambié', onclick: function () { lsSet(BM_OK_KEY, '1'); lsSet('juntos-bm-v', '5'); compacto(); } })));
  }
  !movil && bmVieja() ? cambiar() : ok ? compacto() : completo();
  return box;
}
function bsCreds()""")
rep("text: 'Ya lo instalé', onclick: function () { lsSet(BM_OK_KEY, '1'); compacto(); } })","text: 'Ya lo instalé', onclick: function () { lsSet(BM_OK_KEY, '1'); lsSet('juntos-bm-v', '5'); compacto(); } })")
# textos más cortos y direcciones con las comas en su lugar
rep("aunque esté publicada en varios avisos.' }, ' ', b));","aunque esté publicada en varios avisos.' }, ' ', b));".replace("aunque esté publicada en varios avisos.","aunque tenga varios avisos."))
rep("'Los totales, el listing y las altas del mes cuentan cada propiedad una sola vez, ","'Cada propiedad se cuenta una sola vez, ")
rep("'Lo que cada inmobiliaria nos suele compartir, sobre el valor de la operación. Los asesores ven esta misma lista en su portal (pestaña Inmobiliarias), sin poder modificarla.'","'Lo que suele compartir cada una, sobre el valor de la operación. Los asesores la ven en su portal, sin poder cambiarla.'")
rep("var o = clone(d.data() || {}); o.id = d.id; return o; });\n        gReady[n] = true;","var o = clone(d.data() || {}); o.id = d.id; if (o.direccion) o.direccion = dirComas(o.direccion); if (o.propiedad) o.propiedad = dirComas(o.propiedad); return o; });\n        gReady[n] = true;")
rep("  function gStart(db) {\n","  function dirComas(d) { return typeof d === 'string' ? d.replace(/\\s*,\\s*/g, ', ').replace(/\\s{2,}/g, ' ').replace(/[,\\s]+$/, '') : d; }\n  function gStart(db) {\n")
rep("el('b', { text: s.dir || 'Sin dirección' }), el('span', { class: 'sm', text: [s.loc, s.tipo, s.amb ? s.amb + ' amb.' : ''","el('b', { text: s.dir ? dirLimpia(s.dir) : 'Sin dirección' }), el('span', { class: 'sm', text: [s.loc, s.tipo, s.amb ? s.amb + ' amb.' : ''")
# mes a mes del asesor: los montos entran arriba de cada barra también en el celular
rep("el('span', { class: 'bc-v', text: tot ? usdK(tot).replace('U$S ', '') : '' }),","el('span', { class: 'bc-v', text: tot ? String(Math.round(tot / 100) / 10).replace('.', ',') : '' }),")
rep("text: 'Mes a mes · ' + y }","text: 'Mes a mes · ' + y + ' · miles de U$S' }")
# los precios de otros portales quedan guardados al anotar un destacado: Ajustes no los borra
rep("costos: cst, mart:","costos: Object.assign(Object.keys(cs).filter(function (k) { return /^des_/.test(k); }).reduce(function (o, k) { o[k] = cs[k]; return o; }, {}), cst), mart:")
rep("fld('Destacado Zonaprop', cDes), fld('Superdestacado Zonaprop', cSup)","fld('Destacado Zonaprop, por mes', cDes), fld('Superdestacado Zonaprop, por mes', cSup)")
# las fechas: cuando el programa cambia el día (con «Mañana», por ejemplo), también cambia lo que se ve escrito
rep("    inp.addEventListener('change', sync); inp.addEventListener('input', sync);","    try { var PV = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); Object.defineProperty(inp, 'value', { configurable: true, get: function () { return PV.get.call(this); }, set: function (v) { PV.set.call(this, v); sync(); } }); } catch (e) {}\n    inp.addEventListener('change', sync); inp.addEventListener('input', sync);")
# la clave de la IA: qué usa, dónde se crea, y se prueba al guardarla
rep("'El chat usa una clave de la API de Anthropic (se crea en console.anthropic.com, se paga por uso y es distinta del plan de Claude).'","'La usan el asistente y la lectura de papeles, DNI, facturas y comparables. Se crea en platform.claude.com → API keys. Es aparte del plan de Claude: los planes Max y Ultra traen un crédito por mes que la cubre.'")
rep("[['claude-sonnet-5-5', 'Sonnet 5.5 (recomendado)'], ['claude-haiku-5-5', 'Haiku 5.5 (más económico)'], ['claude-opus-5-5', 'Opus 5.5 (el más caro)']]","[['claude-sonnet-5-6', 'Sonnet 5.6 (recomendado)'], ['claude-haiku-5-5', 'Haiku 5.5 (más económico)'], ['claude-opus-5-6', 'Opus 5.6 (el más caro)']]")
rep("    model.value = cur.model;\n    var shared","    model.value = { 'claude-sonnet-5-5': 'claude-sonnet-5-6', 'claude-opus-5-5': 'claude-opus-5-6' }[cur.model] || cur.model; if (!model.value) model.selectedIndex = 0;\n    var shared")
rep("var DEFAULT_MODEL = 'claude-sonnet-5-5';","var DEFAULT_MODEL = 'claude-sonnet-5-6';")
rep("showModal('Chat con IA: clave y modelo', body, [","showModal('Chat con IA: clave y modelo', body, [\n      el('a', { class: 'btn', href: 'https://platform.claude.com/settings/keys', target: '_blank', rel: 'noopener', text: 'Crear la clave' }),")
rep("function () { toast('Listo, se guardó la configuración del chat.'); }","iaPrueba")
rep("""    portalT = setTimeout(function () {
      G.asesores.forEach(function (a) {
        if (!a.acceso) return;
        var snap = buildPortal(a), js = JSON.stringify(snap);
        if (portalLast[a.id] === js) return;
        portalLast[a.id] = js; snap.t = new Date().toISOString();
        try { gDb.collection('portal').doc(a.id).set(JSON.parse(JSON.stringify(snap))).catch(function () { portalLast[a.id] = ''; }); } catch (e) {}
      });
    }, 2500);
  }""","""    portalT = setTimeout(function () { portalTodos(); }, 2500);
  }
  var portalTodos = null;   /* ver «Que responda al toque» */""")
rep("var rows = list.slice(0, gF.capAll ? 3000 : 80).map(capRow);","var rows = list.slice(0, gF.capAll ? 3000 : isMobile() ? 40 : 80).map(capRow);")
mod=''.join(open(S+f,encoding='utf-8').read() for f in ['1_consultas.js','2_cargas.js','3_puente.js','4_cambios.js','6_retoques.js','7_dia.js','8_oficina.js','9_robot.js','10_mas.js','11_captar.js','12_avisos.js','13_partes.js','14_novase.js','15_quieto.js','16_docx.js','17_documentos.js','19_papeles.js','20_ia.js','21_destacados.js','22_relaciones.js','23_sumar.js','24_campanas.js','25_inversion.js','26_excusas.js','27_oportunidades.js','28_oportficha.js','29_mercado.js','30_qr.js','31_pantalla.js','32_reunion.js','33_piezas.js','34_redes.js','35_informe.js','36_cierre.js','38_opiniones.js','39_practica.js','41_visitas.js','42_negocio.js','43_planilla.js','44_clases.js','45_guaind.js','46_pasos.js','47_plan.js','48_reservar.js','49_ingreso.js','50_clientes.js','51_domicilio.js','52_historico.js','53_traidas.js','54_inicio.js','55_seguimiento.js','56_resolver.js','57_ajusta.js','58_autoriz.js','59_team.js','60_fotos.js','61_mensual.js','62_unir.js','63_alquileres.js','64_tarjeta.js','65_buscador.js','67_buscacomp.js','68_infcompe.js','69_operacion.js','70_cotizacion.js','71_misops.js','72_publicada.js','73_proyeccion.js','66_emprendimientos.js','74_aprobar.js','75_precio.js','76_competencia.js','77_enprecio.js','78_tasprecio.js','79_barrios.js','80_cuadra.js','81_vendidos.js','82_senales.js','83_memoria.js','84_tasedad.js','85_tasvend.js','86_fotos.js','87_confirmar.js','88_cerca.js','89_fichas.js','90_fichaed.js','18_prueba.js','40_agil.js'])
rep(ancla, mod+ancla)
# en la ficha del asesor, la oficina ve «Mi negocio» y la reunión en una sola solapa
rep("F.quien = inp('text', rec.quien, 'Nombre'); F.con = sel(T.con, rec.con);\n      body.push(el('div', { class: 'grid' }, fld('Con quién', F.quien), fld('Tipo de contacto', F.con)));","F.quien = inp('text', rec.quien, 'Nombre'); F.con = sel(T.con, rec.con); F.op = sel({ venta: 'Una venta', alquiler: 'Un alquiler' }, rec.op); var fop = fld('Es por', F.op); fop.hidden = F.con.value !== 'prop'; F.con.addEventListener('change', function () { fop.hidden = F.con.value !== 'prop'; });\n      body.push(el('div', { class: 'grid' }, fld('Con quién', F.quien), fld('Tipo de contacto', F.con)), fop);")
rep('    var dias = rows.filter(function (x) { return x.dias != null && x.dias >= 0; }), dProm = dias.length ? Math.round(dias.reduce(function (t, x) { return t + x.dias; }, 0) / dias.length) : null;','    /* venta y alquiler por separado: un alquiler se firma en días y bajaba el promedio */\n    var dOp = function (al) { var L = rows.filter(function (x) { return x.dias != null && x.dias >= 0 && ngAl((x.o || {}).operacion) === al; }); return { n: L.length, d: L.length ? Math.round(L.reduce(function (t, x) { return t + x.dias; }, 0) / L.length) : null }; }, dV = dOp(false), dA = dOp(true);')
rep("      kpi('Tiempo promedio de operación', dProm != null ? dProm + ' días' : '–', dias.length ? 'De la reserva a la firma (' + dias.length + ' operaciones)' : 'Se calcula con la fecha de reserva y de firma'),","      kpi('De la reserva a la firma', dV.d != null ? dV.d + ' días' : '–', (dV.n ? 'Promedio de ' + dV.n + (dV.n === 1 ? ' venta' : ' ventas') : 'En ventas, se calcula con la fecha de reserva y de firma') + (dA.n ? '. En alquileres, ' + dA.d + ' días' : '')),")
rep('    var efect = exito.length + fallo.length ? exito.length / (exito.length + fallo.length) : null;\n    var dias = exito.map(capAge).filter(function (x) { return x != null; }), aj = exito.map(',"    /* venta y alquiler por separado */\n    var exV = exito.filter(function (p) { return capResultado(p) !== 'alquilada'; }), exA = exito.length - exV.length, faV = fallo.filter(capVenta).length, efect = exV.length + faV ? exV.length / (exV.length + faV) : null, diA = exito.filter(function (p) { return exV.indexOf(p) < 0; }).map(capAge).filter(function (x) { return x != null; });\n    var dias = exV.map(capAge).filter(function (x) { return x != null; }), aj = exV.map(")
rep('    var ages = act.map(capAge).filter(function (x) { return x != null; });\n    var byM','    var ages = ventas.map(capAge).filter(function (x) { return x != null; });\n    var byM')
rep("      kpi('Vendidas o alquiladas', String(exito.length), efect != null ? 'Efectividad ' + pctTxt(efect, 0) + ' de las bajas con resultado' : 'Desde que hay historial'),\n      kpi('Días hasta vender', dias.length ? Math.round(avg(dias)) + ' días' : '–', ages.length ? 'Las publicadas llevan ' + Math.round(avg(ages)) + ' días en promedio' : ''),","      kpi('Vendidas', String(exV.length), (efect != null ? 'Efectividad ' + pctTxt(efect, 0) + ' de las bajas con resultado' : 'Desde que hay historial') + (exA ? '. Alquiladas, ' + exA : '')),\n      kpi('Días hasta vender', dias.length ? Math.round(avg(dias)) + ' días' : '–', (ages.length ? 'Las que están en venta llevan ' + Math.round(avg(ages)) + ' días en promedio' : '') + (diA.length ? '. Hasta alquilar, ' + Math.round(avg(diA)) + ' días' : '')),")
rep("'Si no sabés qué poner, completá la planilla «Mis números»: abajo de la hoja 4 están estos datos. ', obArch('t1')","'Si no sabés qué poner, ' + (M ? 'calculalo en «Mi plan» con tus gastos: ahí se puede completar esto solo.' : 'sale de lo que calculó el asesor en «Mi plan».')")
rep("canGestion() ? null : ['reu', 'Reunión'],","canGestion() ? null : ['reu', 'Negocio y reunión'],")
rep("['opo', 'Oportunidades'], ['neg', window.ASE_MODE ? 'Mi negocio' : 'Negocio'],","['opo', 'Oportunidades'], window.ASE_MODE || !canGestion() ? ['neg', window.ASE_MODE ? 'Mi negocio' : 'Negocio'] : null,")
# documentos: la sección propia, la forma «Emprendimiento» y los accesos desde cada lugar
rep("var GEST_V = ['res', 'cie', 'ase', 'cc', 'cap', 'tas', 'gua', 'inm', 'ayu'];","var GEST_V = ['res', 'cie', 'doc', 'ase', 'rel', 'opi', 'cc', 'cap', 'bus', 'tas', 'gua', 'inm', 'ayu'];")
rep("    else if (gOpen.tab === 'con') aseConTab(a);\n","    else if (gOpen.tab === 'con') aseConTab(a);\n    else if (gOpen.tab === 'doc') aseDocTab(a);\n    else if (gOpen.tab === 'rel') aseRelTab(a);\n    else if (gOpen.tab === 'red') aseRedTab(a);\n    else if (gOpen.tab === 'opi') aseOpiTab(a);\n    else if (gOpen.tab === 'bus') aseBusTab(a);\n")
rep("el('td', {}, tag(x.cls, x.est), x.docs ? el('span', { class: 'sm', text: ' ' + x.docs + ' docs' }) : null),","el('td', {}, tag(x.cls, x.est), x.docs ? el('span', { class: 'sm', text: ' ' + x.docs + ' docs' }) : null, opiCelda(x)),")
rep(".concat(['Escritura', 'Crédito', 'Boleto'].map(function (x) { return el('option', { value: x, text: x }); }))",".concat(DOC_F.map(function (x) { return el('option', { value: x[0], text: x[1] }); }))")
# una ventana larga arranca arriba: el foco iba al primer link, que en las novedades está al final
rep("if (d.showModal) { if (!d.open) d.showModal(); } else d.setAttribute('open', '');","if (d.showModal) { if (!d.open) { d.showModal(); var mb = $('#modalBody'); if (d.scrollTop || mb.scrollTop) { d.scrollTop = 0; mb.scrollTop = 0; var mt = $('#modalTitle'); mt.tabIndex = -1; mt.style.outline = 'none'; mt.focus({ preventScroll: true }); } } } else d.setAttribute('open', '');")
# «Uso de la plataforma»: el registro y la pantalla son nuevos (37_uso.js), en el mismo lugar
i=s.index(" /* ===================== Uso de la plataforma por los asesores (solo lo ve el dueño) ===================== */"); j=s.index("gRenderView = (function (o) { return function () { if (view === 'uso')"); s=s[:i]+open(S+'37_uso.js',encoding='utf-8').read()+s[j:]
# el set() de la base ignoraba {merge:true}: sin esto, sumar un dato pisaría el documento entero
rep("      set: function (d) { try { if (window.__usoAcc) window.__usoAcc(r.path); } catch (e) {} return fb.setDoc(r, d); },","      set: function (d, o) { try { if (window.__usoAcc) window.__usoAcc(r.path); } catch (e) {} return o && o.merge ? fb.setDoc(r, d, { merge: true }) : fb.setDoc(r, d); },")
# el perfil se actualiza solo desde la oficina: si el asesor está cargando una propiedad, no lo saca de ahí
rep("      if (!gOpen || (gOpen.t !== 'ase' && gOpen.t !== 'tas')) gOpen = { t: 'ase', id: M.asesorId, tab: 'resumen', draft: {} };","      if (!gOpen || (gOpen.t !== 'ase' && gOpen.t !== 'tas' && gOpen.t !== 'car' && gOpen.t !== 'emp')) gOpen = { t: 'ase', id: M.asesorId, tab: 'resumen', draft: {} };")
# «+ Audiovisual» no abría nada: las advertencias declaraban otra función con el mismo nombre
rep("  function avForm(tidFijo, onDone) {","  function advForm(tidFijo, onDone) {")
rep("slot.append(avForm(p.tid, function () {}));","slot.append(advForm(p.tid, function () {}));")
rep("open ? avForm(null, function () { gF.avOpen = false; }) : null,","open ? advForm(null, function () { gF.avOpen = false; }) : null,")
# consultas a la base con más de un filtro
rep("      get: function () { return fb.getDocs(q); },\n","      where: function (f, op, v) { return mkQuery(fb.query(q, fb.where(f, op, v))); },\n      get: function () { return fb.getDocs(q); },\n")
# las guardias quedan con fecha de cambio: la tarea automática lee solo lo que cambió
rep("if (db) return db.collection('guardias').doc(id).set(JSON.parse(JSON.stringify(data)))","if (db) return db.collection('guardias').doc(id).set(JSON.parse(JSON.stringify(Object.assign({}, data, { actualizado: new Date().toISOString() }))))")
# ----- retoques de la revisión general -----
# el asesor veía una comisión proyectada distinta a la de la oficina: en su portal vale la parte que le toca, que ya viene calculada
rep("    var k = o(Object.assign({}, r, { comEst: null }));","    var k = o(window.ASE_MODE ? r : Object.assign({}, r, { comEst: null }));")
rep("      var ps = capDe(a.id), v = listingUSD(ps), n = ps.filter(","      var ps = aseCapList(a), v = listingUSD(ps), n = ps.filter(")
# textos del portal en segunda persona
rep("'Lo que le corresponde según su split'","ro ? 'Lo que te corresponde según tu split' : 'Lo que le corresponde según su split'")
rep("text: 'No tiene reservas activas.' }","text: ro ? 'No tenés reservas activas.' : 'No tiene reservas activas.' }")
rep("'Debería ir en ' + usdK(s.esper) : 'Cargalo en Datos')","'Debería ir en ' + usdK(s.esper) : window.ASE_MODE ? 'Todavía sin cargar: pedíselo a la oficina' : 'Cargalo en Datos')")
rep("'Suma de los precios de venta de sus ' + n + ' propiedades publicadas'","'Suma de los precios de venta de ' + (window.ASE_MODE ? 'tus ' : 'sus ') + n + ' propiedades publicadas'")
rep("return ['muted', 'Sin datos de actividad: no carga reuniones ni prelistings'];","return ['muted', window.ASE_MODE ? 'Todavía no cargaste reuniones ni prelistings' : 'Sin datos de actividad: no carga reuniones ni prelistings'];")
rep("text: 'Debe: lo que se le cobra al asesor o lo que la oficina ya le pagó. Haber: liquidaciones a favor del asesor o pagos que hizo.' }","text: window.ASE_MODE ? 'Debe: lo que te cobra la oficina o lo que ya te pagó. Haber: lo que te liquidó o los pagos que hiciste.' : 'Debe: lo que se le cobra al asesor o lo que la oficina ya le pagó. Haber: liquidaciones a favor del asesor o pagos que hizo.' }")
rep("m.resCae ? m.resCae + ' caídas' : ''","m.resCae ? m.resCae + (m.resCae === 1 ? ' caída' : ' caídas') : ''")
# en Mis operaciones ese número también suma las pendientes: que no se llame igual que el de Inicio
rep("      kpi('Proyectado', usdK(s.real + aCob), usdK(s.real) + ' cobrado · '","      kpi('Proyectado con las pendientes', usdK(s.real + aCob), usdK(s.real) + ' cobrado · '")
# el aviso de propietarios ya está en «Para hoy y esta semana»
rep("      if (due.length && pane) pane.prepend(el('div', { class: 'banner-lite warn pre-ban' }","      if (due.length && pane && !window.ASE_MODE) pane.prepend(el('div', { class: 'banner-lite warn pre-ban' }")
# tasaciones del asesor
rep("' comparables no se pueden usar') + ' hasta que tenga precio, m² y fotos.'","' comparables no se pueden usar') + ' hasta que ' + (nMal === 1 ? 'tenga' : 'tengan') + ' precio, m² y fotos.'")
rep("onclick: function () { openAse(ba.id, ba.tab); } }, icon('back', 14), 'Volver a ' + aseFull(aa))","onclick: function () { aseVolver(ba); } }, icon('back', 14), ba.opo ? 'Volver a su ficha' : window.ASE_MODE ? (ba.tab === 'tas' ? 'Volver a mis tasaciones' : 'Volver') : 'Volver a ' + aseFull(aa))")
rep("    gBody([el('div', { class: 'g-pane' },\n      el('div', { class: 'row-wrap' }, el('p', { class: 'sm', style: 'flex:1', text: window.ASE_MODE ? 'Tus análisis","    gBody([el('div', { class: 'g-pane tas-tab' },\n      el('div', { class: 'row-wrap' }, el('p', { class: 'sm', style: 'flex:1', text: window.ASE_MODE ? 'Tus análisis")
rep("      el('div', { class: 'row-wrap' }, el('button', { type: 'button', class: 'btn primary', text: 'Siguiente: comparables'","      el('div', { class: 'row-wrap tas-sig' }, el('button', { type: 'button', class: 'btn primary', text: 'Siguiente: comparables'")
# el COTI no existe más desde mayo de 2025 (RG ARCA 5697/2025): sale de la lista de papeles del informe
rep(", 'COTI (si el valor de venta es mayor al del nomenclador de AFIP).'],","],")
# guardias en el celular del asesor: el sábado a la tarde no hay turno
rep("            rows.map(function (tr) { var td = tr.children[di + 1]; if (!td) return null;","            rows.map(function (tr) { var td = tr.children[di + 1]; if (!td || td.classList.contains('gua-na')) return null;")
# «· después de asesores…» sin porcentaje adelante
rep("(s.pctNeto != null ? pctTxt(s.pctNeto) + ' del bruto' : '') + ' · después de asesores, martillero, franquicia e impuestos'","s.pctNeto != null ? pctTxt(s.pctNeto) + ' del bruto · después de asesores, martillero, franquicia e impuestos' : 'Después de asesores, martillero, franquicia e impuestos'")
# meses sin movimiento: sin «0 · 0 · 0» encimado
rep("el('span', { class: 'bc-v', text: x.car + ' · ' + x.ent + ' · ' + x.inc })","el('span', { class: 'bc-v', text: x.car + x.ent + x.inc ? x.car + ' · ' + x.ent + ' · ' + x.inc : '' })")
# tarjetas de asesores: un poco más anchas, para que los montos entren en un renglón
rep("      body = el('div', { class: 'onb-grid' }, list.map(function (a) { return aseCard(a, stats[a.id], y); }));","      body = el('div', { class: 'onb-grid ase-grid' }, list.map(function (a) { return aseCard(a, stats[a.id], y); }));")
rep("act.length + ' activas · ' + nMes + ' cargadas este mes'","act.length + ' activas · ' + nMes + (nMes === 1 ? ' cargada este mes' : ' cargadas este mes')")
# el valor del listing ya tiene su tarjeta
rep("ventas.length + ' en venta · valor ' + usdK(valor))","ventas.length + ' en venta' + (act.length > ventas.length ? ' · ' + (act.length - ventas.length) + ' en alquiler' : ''))")
# actualización automática: cada página lleva su versión; se recarga recién cuando la persona vuelve a mirarla y nunca en medio de un pase a Tokko
_a=s.index("(function () { if (!window.FIREBASE_CONFIG || !window.fetch || window.__FB_MOCK && !window.__updTest) return;"); _b=s.index("/* ===================== Localidades y barrios por jurisdicción")
s=s[:_a]+open(S+'5_version.js',encoding='utf-8').read().strip()+"\n"+s[_b:]
# seguimiento de operaciones (69_operacion.js): cuando llega lo marcado cambian solo las tarjetas, y la planilla ya no repite los papeles que faltan
rep("G.resseg = sn.docs.map(function (d) { var x = clone(d.data() || {}); x.id = d.id; return x; }); gReady.resseg = true; tasAseRefresh(); }","G.resseg = sn.docs.map(function (d) { var x = clone(d.data() || {}); x.id = d.id; return x; }); gReady.resseg = true; oprLlego(); }")
rep("tag(x.cls, x.est), x.docs ? el('span', { class: 'sm', text: ' ' + x.docs + ' docs' }) : null, opiCelda(x)","tag(x.cls, x.est), opiCelda(x)")
# elegir la captación en una reserva o en un cierre: en un alquiler, el precio publicado es el mensual (el total sale con los meses).
# Si se cambia una captación por otra no quedan datos de la anterior. Escribiendo la dirección también aparecen las dadas de baja en el último año que no tienen reserva
rep("    var v = capVenta(p) || p.ops[0] || {}, it = listFind('localidades', p.loc);\n","    var v = capVenta(p) || p.ops[0] || {}, it = listFind('localidades', p.loc), al = /alquiler/i.test(v.op || '') && !/temp/i.test(v.op), q = d.tokko && d.tokko.id != null && String(d.tokko.id) !== String(p.tid) ? capOf(d.tokko) : null, w = q ? capVenta(q) || (q.ops || [])[0] || {} : {}, libre = function (k) { return !+d[k] || (+w.precio && +d[k] === +w.precio) || (q && k === 'precio' && +d.alqMes && +d.meses && Math.abs(d.precio - d.alqMes * d.meses) < 1); };\n")
rep("prop: Object.assign(capProp(p), d.prop || {}) };","prop: Object.assign(capProp(p), q ? {} : d.prop || {}) };")
rep("    if (v.precio && !+d.precio) { f.precio = v.precio; f.precioMon = v.mon; }\n    if (v.op && /alquiler/i.test(v.op)) f.operacion = 'alquiler';\n","""    if (v.precio && al) { if (libre('alqMes')) { f.alqMes = v.precio; f.precioMon = v.mon; f.precio = +d.meses ? Math.round(v.precio * d.meses * 100) / 100 : null; } }
    else if (v.precio && libre('precio')) { f.precio = v.precio; f.precioMon = v.mon; if (q && +d.alqMes) { f.alqMes = null; f.meses = null; } }
    if (al) f.operacion = 'alquiler'; else if (q && v.op) f.operacion = /temp/i.test(v.op) ? 'temporario' : 'venta';
""")
rep("f = capFill({ precio: d.valor, prop: d.prop }, p, who), g = { tokko: f.tokko, prop: f.prop, capAse: who };","f = capFill({ precio: d.valor, prop: d.prop, tokko: d.tokko, alqMes: d.alqMes, meses: d.meses }, p, who), g = { tokko: f.tokko, prop: f.prop, capAse: who };")
rep("      if (!p) { S({ tokko: null }); return; }\n      var who = capAse(p) || aid,","      var antes = d.id ? Object.assign({}, d) : null; if (!p) { S({ tokko: null }); cieCambia(antes); return; }\n      var who = capAse(p) || aid,")
rep("      S(g); toast('Vinculada a ' + (p.dir || p.ref) + ': completé la propiedad.');","      S(g); cieCambia(antes); toast('Vinculada a ' + (p.dir || p.ref) + ': completé la propiedad.');")
rep("s.addEventListener('change', function () { var r = s.value ? gGet('reservas', s.value) : null; set({ reservaId: s.value || null, fechaReserva: r ? r.fecha || '' : d.fechaReserva || '' }); gFill(); });","s.addEventListener('change', function () { var r = s.value ? gGet('reservas', s.value) : null, va = d.reservaId || '', id = d.id; set({ reservaId: s.value || null, fechaReserva: r ? r.fecha || '' : va ? '' : d.fechaReserva || '' }); if (id) cieReserva(id, va, s.value); gFill(); });")
rep("el('time', { text: x.t ? dmy(String(x.t).slice(0, 10)) + (String(x.t).length > 10 ? ' ' + String(x.t).slice(11, 16) : '') : '–' })","el('time', { text: x.t ? pasoT(x.t, true) : '–' })")
rep("'Comprobante de recepción enviado el ' + dmy(String(p.comprobante.t).slice(0, 10))","'Comprobante de recepción enviado el ' + pasoT(p.comprobante.t)")
rep("'Comprobante de entrega enviado el ' + dmy(String(p.comprobanteEnt.t).slice(0, 10))","'Comprobante de entrega enviado el ' + pasoT(p.comprobanteEnt.t)")
rep("  function pagoLog(p) {\n","  /* el día y la hora de acá: se guardan en hora universal */\n  function pasoT(t, hora) { t = String(t || ''); var x = t.length > 10 ? new Date(t) : null; if (!x || isNaN(x)) return dmy(t.slice(0, 10)); return dmy(dayStr(x)) + (hora ? ' ' + pad(x.getHours()) + ':' + pad(x.getMinutes()) : ''); }\n  function pagoLog(p) {\n")
rep("      if (f.precio && !+d.valor) { g.valor = f.precio; g.moneda = f.precioMon; }\n","      if (f.precioMon) { g.moneda = f.precioMon; if ('alqMes' in f) g.alqMes = f.alqMes; if (f.precio || !('alqMes' in f)) g.valor = f.precio; else if (+d.valor && d.tokko && String(d.tokko.id) !== String(p.tid)) g.valor = null; } if (f.operacion && f.operacion !== (d.operacion || 'venta')) g.operacion = f.operacion;\n")
rep("    if (!capAct().length) return;\n    var dl = el('datalist', { id: 'gCapDL' }, capAct().map(function (p) { return el('option', { value: p.dir || p.titulo, text: [p.loc, capPrecioTxt(p), p.prod].filter(Boolean).join(' · ') }); }));","""    var lim = addDaysStr(todayStr(), -366), L = capAct().concat(G.captaciones.filter(function (p) { return p.estado === 'baja' && String(p.baja || '') >= lim && !capRes(p) && !(p.cierre && p.cierre.id); }).sort(function (x, y) { return String(x.baja) < String(y.baja) ? 1 : -1; })); if (!L.length) return;
    var dl = el('datalist', { id: 'gCapDL' }, L.map(function (p) { return el('option', { value: p.dir || p.titulo, text: [p.loc, capPrecioTxt(p), p.prod, p.estado === 'baja' ? 'ya no está publicada, baja ' + dmy(p.baja) : ''].filter(Boolean).join(' · ') }); }));""")
rep("var p = capAct().filter(function (x) { return (x.dir || x.titulo) === v; })[0]; if (p && p !== last) { last = p; onPick(p); }","var p = L.filter(function (x) { return (x.dir || x.titulo) === v; })[0]; if (p && p !== last) { last = p; onPick(p); }")
# estilos: al final de la hoja principal
i=s.index('</style>'); css=open(S+'estilos.css',encoding='utf-8').read()+open(S+'estilos2.css',encoding='utf-8').read()+open(S+'estilos3.css',encoding='utf-8').read()+open(S+'pantalla.css',encoding='utf-8').read(); assert '<style' not in s[i-3000:i]
# con un registro abierto al costado, las listas usan las filas cortas del celular: se copian esas reglas bajo «gv-chica»
def _reglas(css):
    import re as _re
    css=_re.sub(r'/\*.*?\*/','',css,flags=_re.S); out=[]; k=0; n=len(css); med=None; pila=0
    while k<n:
        m=_re.compile(r'\s*([^{}]*)([{}])').match(css,k)
        if not m: break
        k=m.end(); t=m.group(1).strip()
        if m.group(2)=='}': med=None; continue
        if t.startswith('@media'): med=t; continue
        if t.startswith('@'): # keyframes y demás: se saltean enteros
            q=1
            while q and k<n: q+=1 if css[k]=='{' else -1 if css[k]=='}' else 0; k+=1
            continue
        j=css.index('}',k); out.append((med,t,css[k:j].strip())); k=j+1
    return out
def _partes(sel):
    out=[]; q=0; b=''
    for c in sel:
        q+=c in '([' ; q-=c in ')]'
        if c==',' and not q: out.append(b); b=''
        else: b+=c
    return [x.strip() for x in out+[b]]
_pat=('.cap-','.g-tr[data-focus','.g-table:has','.inm-tr','.cc-all','.ase-grid','.lla-r','.f-c','.f-btn','.f-x','.tas-nc','.mini-','.cs-row'); _ch=[]
for med,sel,cu in _reglas(open(S+'estilos3.css',encoding='utf-8').read()):
    if med not in ('@media (max-width: 899px)','@media (max-width: 760px)'): continue
    L=[x for x in _partes(sel) if any(z in x for z in _pat)]
    if not L: continue
    _ch.append(', '.join(x.replace('body:not(.ase-mode)','body.gv-chica:not(.ase-mode)',1) if x.startswith('body:not(.ase-mode)') else 'body.gv-chica '+x for x in L)+' { '+cu+' }')
assert len(_ch)>40
_an=open(S+'angosta.css',encoding='utf-8').read().strip().split('\n'); _ca=[x for x in _an if '.top' in x or '.hd-' in x or '.tira' in x]; _li=[x for x in _an if x not in _ca]; assert _ca and _li
css+="/* lista angosta (un registro abierto al costado, o una tableta) */\n@media (min-width: 761px) {\n  "+'\n  '.join(_ch+_li)+"\n}\n@media (min-width: 900px) {\n  "+'\n  '.join(_ca)+"\n}\n"
css+=open(S+'notebook.css',encoding='utf-8').read()
s=s[:i]+css+s[i:]
import os
if os.path.exists(S+'extras.py'): exec(open(S+'extras.py',encoding='utf-8').read())
# el flyer del cierre, apenas se guarda o se confirma
rep("    toast('Cierre guardado: ' + usd(o.brutoUSD) + ' de comisión bruta.');","    toast('Cierre guardado: ' + usd(o.brutoUSD) + ' de comisión bruta.', o.borrador ? {} : { ms: 14000, action: { label: 'Armar el flyer', fn: function () { cieVentana(id); } } });")
rep("function go() { set(f); toast('Cierre confirmado: ya suma a la facturación.'); }","function go() { set(f); toast('Cierre confirmado: ya suma a la facturación.', c ? { ms: 14000, action: { label: 'Armar el flyer', fn: function () { cieVentana(c.id); } } } : {}); }")
# fechas guardadas con hora de Greenwich: después de las 21 mostraban el día siguiente. «Ayer» va por día de calendario, no por 24 horas
rep("  function dmy(s) { if (!s) return ''; var p = ","  function dmy(s) { if (!s) return ''; if (/T.*Z$/.test(s)) s = dayStr(new Date(s)); var p = ")
rep("if (h < 24) return 'hace ' + Math.round(h) + ' h'; var d = Math.round(h / 24);","if (h < 24) return 'hace ' + Math.round(h) + ' h'; var d = haceD(t);")
# los datos del asesor: el CUIT se verifica, un ingreso muy adelante se marca y un año de dos cifras no manda un cumpleaños al futuro
rep("fld('CUIT', inText(d.cuit, set, 'cuit')),","fld('CUIT', inText(d.cuit, set, 'cuit'), d.cuit && !cuitVale(d.cuit) ? 'Revisalo: el último número no coincide con los otros.' : null),")
rep("fld('Cumpleaños', inDate(d.nacimiento, set, 'nacimiento'),","fld('Cumpleaños', inDate(d.nacimiento, set, 'nacimiento', { max: todayStr() }),")
rep("d.ingreso ? 'Antigüedad: ' + antig(d.ingreso)","d.ingreso && dayDiff(d.ingreso) > 120 ? 'Revisá el año: falta mucho para esa fecha.' : d.ingreso ? 'Antigüedad: ' + antig(d.ingreso)")
rep("      if (v === null) { tx.classList.add('bad');","      if (v && inp.max && v > inp.max && !/\\d{4}/.test(tx.value)) v = (+v.slice(0, 4) - 100) + v.slice(4);\n      if (v === null) { tx.classList.add('bad');")
# las fechas de la inducción: se elige si a cada uno le llegan los encuentros al calendario (Avisos.gs saltea los grupos con sinCal)
rep("desde: str(g.desde) || '15:00', hasta: str(g.hasta) || '18:00' };\n    }).filter(Boolean) };","desde: str(g.desde) || '15:00', hasta: str(g.hasta) || '18:00', sinCal: !!g.sinCal };\n    }).filter(Boolean) };")
rep("    nom.addEventListener('input', function () { nom.dataset.tocado = '1'; }); ini.addEventListener('change', armar);","""    var inv = el('input', { type: 'checkbox' }), invT = el('p', { class: 'sm' }), salio = !!g && !g.sinCal; inv.checked = !(g && g.sinCal);
    function dInv() { invT.textContent = inv.checked ? 'A cada uno le llega la invitación de los encuentros que faltan, en una hora como mucho.' + (g && g.sinCal ? ' Si ya los tienen agendados, les van a quedar repetidos.' : ' Si ya los agendaste a mano, destildalo.') : 'Las fechas quedan solo en la plataforma. Si después cambiás una, avisales vos.' + (salio ? ' Las invitaciones que ya salieron se cancelan, y les llega el aviso.' : ''); } inv.addEventListener('change', dInv); dInv();
    nom.addEventListener('input', function () { nom.dataset.tocado = '1'; }); ini.addEventListener('change', armar);""")
rep("return el('label', { class: 'check' }, cb, c.nombre || 'Sin nombre'); }))) : null,\n      prev);","return el('label', { class: 'check' }, cb, c.nombre || 'Sin nombre'); }))) : null,\n      el('div', { class: 'field ind-inv' }, el('span', { text: 'Calendario' }), el('label', { class: 'check' }, inv, 'Mandarles los encuentros a su calendario'), invT),\n      prev);")
rep("desde: de.value || '15:00', hasta: a.value || '18:00' };\n      obInd.grupos = g ?","desde: de.value || '15:00', hasta: a.value || '18:00', sinCal: !inv.checked };\n      obInd.grupos = g ?")
rep("saveInd(); toast(g ? 'Fechas actualizadas.' : 'Listo: del ' + indDia(S.f[0]) + ' al ' + indDia(S.f[11]) + '.');","saveInd(); toast((g ? 'Fechas actualizadas.' : 'Listo: del ' + indDia(S.f[0]) + ' al ' + indDia(S.f[11]) + '.') + (d.sinCal ? ' Quedan solo en la plataforma.' : window.PRUEBA ? ' En la práctica no sale ninguna invitación.' : S.f[11] < todayStr() ? '' : ' Las invitaciones salen en una hora como mucho.'));")
rep("indHora(g) + (sg ? '' : ' · terminó el ' + indDia(g.fechas[11])) })","indHora(g) + (sg ? g.sinCal ? ' · sin invitaciones al calendario' : '' : ' · terminó el ' + indDia(g.fechas[11])) })")
rep("saveInd(); indAbrir(gid, n); } }))),\n        P.length ? null :","saveInd(); indAbrir(gid, n); } })), claAviso(n)),\n        P.length ? null :")
rep("obPlanDoc = f; obInd = sanInd(ind); render(); }, function () {});","obPlanDoc = f; obInd = sanInd(ind); render(); obLeido('p'); }, function () { obLeido('p'); });")
rep("      loading = false;\n      cands.forEach(function (c) {\n        if ((c.estado === 'realizada'","      loading = false; obLeido('c');\n      cands.forEach(function (c) {\n        if ((c.estado === 'realizada'")
# el título de la página en las secciones que se sumaron después
rep("inm: 'Inmobiliarias', ayu: 'Ayuda', uso: 'Uso de la plataforma'","inm: 'Inmobiliarias', doc: 'Documentos', rel: 'Relaciones', opi: 'Testimonios', bus: 'Buscar propiedades', ayu: 'Ayuda', uso: 'Uso de la plataforma'")
# guardias: quien está en la inducción no se anota (45_guaind.js)
rep("toast('No se pudo guardar la guardia. Revisá las reglas de Firestore.', { kind: 'error' })","toast('No se pudo guardar la guardia. Actualizá la página y probá de nuevo.', { kind: 'error' })")
rep("'Los días 5 y 20 de cada mes te llega un mail con las guardias que siguen libres.'] },","'Los días 5 y 20 de cada mes te llega un mail con las guardias que siguen libres.', 'Si estás en la inducción, te vas a poder anotar cuando completes los 12 encuentros, salvo que la oficina te habilite antes.'] },")
rep("'Las guardias empiezan cuando terminás la inducción.'","'Las guardias empiezan cuando completás los 12 encuentros, salvo que la oficina te habilite antes.'")
rep("'Podés asignar un asesor directamente desde el desplegable del turno.',","'Podés asignar un asesor directamente desde el desplegable del turno.', '«Asesores en la inducción»: no se pueden anotar hasta completar los 12 encuentros. Al que ya tiene experiencia, habilitalo con el tilde «Puede anotarse en guardias». También está en su ficha, en Onboarding.',")
rep("nodes.push(el('span', { class: 'sm', text: meA.activo === false ? 'Dado de baja' : 'En pausa' }));","nodes.push(el('span', { class: 'sm', text: guaInd(meA) && meA.activo !== false && !asePausado(meA, f) ? 'Libre' : meA.activo === false ? 'Dado de baja' : 'En pausa' }));")
rep(".map(function (a) { return el('option', { value: a.id, text: aseFull(a) }); })));\n        s.value = g ? g.aseId : '';",".map(function (a) { return el('option', { value: a.id, text: aseFull(a) }); })).concat(past ? [] : G.asesores.filter(function (a) { return a.activo !== false && guaInd(a) && !(g && g.aseId === a.id); }).map(function (a) { return el('option', { value: a.id, disabled: true, text: aseFull(a) + ' (en la inducción)' }); })));\n        s.value = g ? g.aseId : '';")
rep("if (conf) nodes.push(el('span', { class: 'sm gua-warn', text: gA.activo === false ? 'Está dado de baja' : 'Está en pausa' }));","if (conf) nodes.push(el('span', { class: 'sm gua-warn', text: guaPorque(gA, f)[0] }));")
rep("text: 'Estas guardias están anotadas a asesores en pausa o dados de baja.' }","text: 'Estas guardias están anotadas a asesores en pausa, dados de baja o que todavía no terminaron la inducción.' }")
rep("aseName(g.aseId) + (a.activo === false ? ' (dado de baja)' : ' (en pausa)') })), el('button',","aseName(g.aseId) + ' (' + guaPorque(a, g.fecha)[1] + ')' })), el('button',")
rep("function () { patch(c.id, { obTipo: s.value }); toast('Plan cambiado. Lo que ya estaba tildado se mantiene.'); }); return s; })()),\n      fechas,","function () { patch(c.id, { obTipo: s.value }); toast('Plan cambiado. Lo que ya estaba tildado se mantiene.'); }); return s; })()),\n      fechas, guaCampo(c),")
# al asesor le llegan solos (o se los agendó la oficina): bajarlos otra vez se los repetía
rep("bAca, o.grupo && !o.est ? el('button'","bAca, !M && o.grupo && !o.est ? el('button'")
rep("M ? 'Sumar los 12 a mi calendario' : 'Descargar el calendario'","'Descargar el calendario'")
rep("'«Sumar los 12 a mi calendario» descarga las fechas para Google, Outlook o el celular.'","'Más abajo están las fechas de los 12 encuentros. La oficina también te los manda al calendario.', 'Cuando termina cada encuentro, ahí mismo aparece el botón «Presentación» para repasarlo.'")
rep("la plataforma arma las 12 fechas y saltea feriados.', 'El día del encuentro,","la plataforma arma las 12 fechas y saltea feriados.', 'Al guardarlas, a cada uno le llegan los encuentros al calendario. Si ya los agendaste a mano, destildá «Mandarles los encuentros a su calendario»: las fechas quedan solo en la plataforma.', 'El día del encuentro,")
rep("'En «Presentaciones» están las 12 juntas, y ahí se cambian sus links.'","'En «Presentaciones» están las 12. «Abrir» es para dar la clase. Con «Subir el PDF» le queda al asesor en «Mi onboarding», y se le habilita sola cuando termina ese encuentro.'")
for _c in ("dmy(String(t.creado || '').slice(0, 10))","dmy(x.t.slice(0, 10))"): assert s.count(_c); s=s.replace(_c,_c.replace("String(","",1).replace(").slice(0, 10))",")") if 'String' in _c else "dmy(x.t)")
if os.path.exists(S+'ayuda_nueva.py'): exec(open(S+'ayuda_nueva.py',encoding='utf-8').read())
exec(open(S+'prueba.py',encoding='utf-8').read())
# las reservadas no son bajas sin éxito, y se pueden buscar en el historial (48_reservar.js)
rep("var r = capResultado(p); return r && !capExito(r); });","var r = capResultado(p); return r && r !== 'reservada' && !capExito(r); });")
rep("['_sin', 'Sin motivo cargado']]","['_sin', 'Sin motivo cargado'], ['reservada', 'Reservadas']]")
# tasación: los comparables fuera de la zona dibujada se suman igual; es solo un aviso para el asesor (28/12/2026)
rep("var zz = zonaOf(cc), fuera = zz && !inPoly(g, zz); var cs = (cc.comps || []).map(function (x) { return x.id === cid ? Object.assign({}, x, g, fuera ? { incl: false, fuera: true } : {}) : x; }); if (fuera) toast('Un comparable quedó fuera de la zona dibujada: lo dejé sin usar.');","var cs = (cc.comps || []).map(function (x) { return x.id === cid ? Object.assign({}, x, g) : x; }); if (compFuera(cc, g)) toast('Un comparable está fuera de la zona dibujada. Lo podés usar igual.');")
rep("  function compAvisoTag(t, c) {","""  /* fuera de la zona dibujada: es solo un aviso para el asesor. El comparable cuenta igual y el informe no lo menciona (si hay alguno afuera, no nombra ni dibuja la zona) */
  function compFuera(t, c) { var z = zonaOf(t); return !!(z && c && c.lat != null && !inPoly(c, z)); }
  function zonaInf(t) { return (t.comps || []).some(function (c) { return c.incl !== false && compFuera(t, c); }) ? null : zonaOf(t); }
  function compAvisoTag(t, c) {""")
rep("c.fuera ? el('span', { class: 'tag warn', text: 'Fuera de la zona' })","compFuera(t, c) ? el('span', { class: 'tag warn', title: 'Está fuera de la zona que dibujaste. Se usa igual y no figura en el informe.', text: 'Fuera de la zona' })")
rep("(zonaOf(t) ? 'ubicadas dentro de la zona delimitada en el mapa'","(zonaInf(t) ? 'ubicadas dentro de la zona delimitada en el mapa'")
rep("var zonaTxt = zonaOf(t) ? 'la zona delimitada en el mapa' : s.loc ? s.loc : 'la zona';","var zonaTxt = zonaInf(t) ? 'la zona delimitada en el mapa' : s.loc && !zonaOf(t) ? s.loc : 'la zona';")
rep("var zonaTxt = zonaOf(t) ? 'la zona delimitada en el mapa' : s.loc || 'la zona';","var zonaTxt = zonaInf(t) ? 'la zona delimitada en el mapa' : s.loc && !zonaOf(t) ? s.loc : 'la zona';")
rep("await staticMap(pts, zonaOf(t),","await staticMap(pts, zonaInf(t),")
rep("await staticMap(mpts, zonaOf(t),","await staticMap(mpts, zonaInf(t),")
# tasación: cada comparable se nombra por su domicilio y el título del aviso queda de subtítulo; todos van al mapa (51_domicilio.js)
rep('"titulo":"","direccion":"calle y altura si aparece"','"titulo":"título del aviso","direccion":"calle y altura, aunque sea aproximada (ej.: Rawson 2300 o Rawson al 2300); si no hay altura, la calle o la esquina. Nunca el título del aviso ni el domicilio de la inmobiliaria; null si no figura"')
rep("titulo: x.titulo || '', dir: x.direccion || x.titulo || '',","titulo: x.titulo || '', dir: compDir({ dir: x.direccion, titulo: x.titulo, loc: x.localidad }),")
rep("c.dir = String(o.titulo || '').split(/[|·\\-–]/)[0].trim().slice(0, 80);","c.dir = compDir({ titulo: o.titulo });")
rep("pend: false, incl: !falta, aj: prevC.aj || 0 }); delete mg.id;","pend: false, incl: !falta, aj: prevC.aj || 0 }); delete mg.id; if (!mg.dir) delete mg.dir;")
rep("src: 'base-a', dir: p.dir || p.titulo, loc: p.loc,","src: 'base-a', dir: p.dir || p.titulo, titulo: p.titulo || '', loc: p.loc,",2)
rep("['key', 'src', 'dir', 'loc', 'tipo',","['key', 'src', 'dir', 'titulo', 'loc', 'tipo',")
rep("if (c.lat == null && c.dir) { var cid = comps[comps.length - list.length + i].id; geocode(c.dir, c.loc).then(function (g) { if (!g) return; var cc = gGet('tasaciones', t.id); if (!cc) return; var cs = (cc.comps || []).map(function (x) { return x.id === cid ? Object.assign({}, x, g) : x; }); if (compFuera(cc, g)) toast('Un comparable está fuera de la zona dibujada. Lo podés usar igual.'); gUpd('tasaciones', t.id, { comps: cs }); }); }","if (c.lat == null) compUbica(t.id, comps[comps.length - list.length + i].id).then(function (y) { if (y) tasAseRefreshSafe(); });")
# en pantalla
rep("el('b', { text: c.dir || c.titulo || 'Sin dirección' }), el('span', { class: 'sm', text: [c.portal, c.loc,","el('b', { text: compNom(c) }), compTit(c) ? el('span', { class: 'sm', text: compTit(c) }) : null, el('span', { class: 'sm', text: [c.portal, c.loc,")
rep("rel: 'noopener', text: c.dir || c.titulo || 'Ver aviso' }) : el('b', { text: c.dir || '–' }), compFuera(t, c)","rel: 'noopener', text: compNom(c) }) : el('b', { text: compNom(c) }), compTit(c) ? el('span', { class: 'sm', text: compTit(c) }) : null, compDir(c) ? null : el('span', { class: 'tag warn', title: 'El aviso no trae la calle. Cargala con «Editar», aunque la altura sea aproximada: así sale en el informe y en el mapa.', text: 'Falta el domicilio' }), compFuera(t, c)")
rep("el('span', { class: 'tas-cmain' }, el('b', { text: c.dir || '–' })","el('span', { class: 'tas-cmain' }, el('b', { text: compNom(c) })")
rep("'Comparable borrado: ' + (c.dir || c.titulo || 'sin dirección') + '.'","'Comparable borrado: ' + compNom(c) + '.'")
rep("'Comparable agregado: ') + (c.dir || c.titulo || 'aviso')","'Comparable agregado: ') + compNom(c)")
rep("text: (x.c.dir || x.c.titulo || '–') + (x.c.estado","text: compNom(x.c) + (x.c.estado")
rep("(t.comps || []).forEach(function (c) { if (c.lat != null) L.marker([c.lat, c.lng], { icon: dot(L, '#012169'), title: c.dir }).addTo(m).bindPopup('<b>' + esc(c.dir || 'Comparable')","(t.comps || []).forEach(function (c) { if (compPunto(c)) L.marker([c.lat, c.lng], { icon: dot(L, '#012169'), title: compNom(c) }).addTo(m).bindPopup('<b>' + esc(compNom(c))")
rep("fld('Dirección', inp('dir', 'Calle y altura')), el('div', { class: 'grid' }, fld('Localidad o barrio', inp('loc')), fld('Tipo', tipo)),","fld('Dirección', inp('dir', 'Calle y altura, aunque sea aproximada'), 'Encabeza su ficha en el informe y lo ubica en el mapa.'), fld('Título del aviso', inp('titulo', 'Opcional: sale abajo del domicilio')), el('div', { class: 'grid' }, fld('Localidad o barrio', inp('loc')), fld('Tipo', tipo)),")
rep("    if (!d.sem) delete d.sem;\n    if (editId)","    if (!d.sem) delete d.sem;\n    if (d.dir) d.dirOk = 1; else delete d.dirOk;\n    if (editId)")
# en las tres versiones del informe
rep("doc.splitTextToSize((c.dir || c.titulo || '–') + (c.loc ? ', ' + c.loc : ''), 66)[0]","doc.splitTextToSize(compNom(c) + (c.loc && compDir(c) ? ', ' + c.loc : ''), 66)[0]")
rep("(b.c.dir || b.c.titulo || '')","compNom(b.c)")
rep("(c.dir || c.titulo || '-'), c.tipo || '-'","compNom(c), c.tipo || '-'")
rep("'.  ' + (c.dir || c.titulo || 'Comparable') + (c.loc ? ', ' + c.loc : '')","'.  ' + compNom(c) + (c.loc && compDir(c) ? ', ' + c.loc : '')")
rep("doc.splitTextToSize(c.dir || c.titulo || '—', col.w - 3)[0]","doc.splitTextToSize(compNom(c), col.w - 3)[0]")
rep("doc.splitTextToSize(c.dir || c.titulo || 'Comparable', CW - 62)[0]","doc.splitTextToSize(compNom(c), CW - 62)[0]")
rep("          var py = top + 13, fs = (c.fotos || []).slice(0, 3), PW = 86,","          var tit = compTit(c); if (tit) { F('light', 8, INK); var tl1 = doc.splitTextToSize(tit, CW - 11); doc.text(tl1[0] + (tl1.length > 1 ? '…' : ''), M + 11, top + 11.9); }\n          var py = top + (tit ? 16 : 13), fs = (c.fotos || []).slice(0, 3), PW = 86,")
rep("return { lat: c.lat, lng: c.lng, n: i + 1,","return { lat: compPunto(c) ? c.lat : null, lng: c.lng, n: i + 1,",2)
rep("lx += doc.getTextWidth(l[0]) + 10; });\n        y += 10;","lx += doc.getTextWidth(l[0]) + 10; });\n        y += 4.5; F('light', 7, MUT); doc.text(['Cada punto se ubica según el domicilio del aviso, que puede ser aproximado.', mapaFaltan(comps)].filter(Boolean).join(' '), M, y, { maxWidth: CW });\n        y += 9;")
# dos comparables en la misma cuadra: los puntos se corren para que se lean los dos números
rep("    pts.forEach(function (p) { if (p.lat == null) return; var q = P(p); g.beginPath();","    var puestos = subj && subj.lat != null ? [P(subj)] : [];\n    pts.forEach(function (p) { if (p.lat == null) return; var q = P(p), q0 = q; for (var v = 0; v < 24 && puestos.some(function (u) { return Math.abs(u[0] - q[0]) < 19 && Math.abs(u[1] - q[1]) < 19 && Math.hypot(u[0] - q[0], u[1] - q[1]) < 19; }); v++) { var an = v * Math.PI / 4, ra = 20 * (1 + Math.floor(v / 8)); q = [q0[0] + Math.cos(an) * ra, q0[1] + Math.sin(an) * ra]; } puestos.push(q); g.beginPath();")
# cierres: los datos de la propiedad son obligatorios, y las vendidas llegan a la tasación con todo el detalle y de quién fue la captación (52_historico.js)
rep("poné la fecha de la oferta aceptada.', '#gCieFRes');\n    var o = applyCalc(clone(d));","poné la fecha de la oferta aceptada.', '#gCieFRes');\n    if (!hisPasa(d, err)) return;\n    var o = applyCalc(clone(d)); o.prop = hisFoto(o);")
rep("    try { capOnCierre(id, o); } catch (e) {}\n","    try { capOnCierre(id, o); } catch (e) {}\n    hisUbica(id);\n")
rep("text: 'Confirmar cierre', onclick: function () {\n","text: 'Confirmar cierre', onclick: function () {\n            if (!hisConfirma(d)) return;\n")
rep("var u = compUSD(c), h = m2Hom(c.m2c, c.m2t, cf.coef);\n        return el('div', { class: 'tas-cand' },","return tasCandFila(t, c, cf); var u, h;\n        return el('div', { class: 'tas-cand' },")
rep("c.amb ? c.amb + ' amb.' : '', c.nota].filter(Boolean).join(' · ') })))),","c.amb ? c.amb + ' amb.' : '', c.nota].filter(Boolean).join(' · ') }), hisLinea(hisDeComp(c))))),")
rep("'antig', 'desc', 'publica', 'pubPrecio'].forEach","'antig', 'dorm', 'banos', 'cap', 'desc', 'publica', 'pubPrecio'].forEach")
rep("    if (gF.cieFalta && !faltas[gF.cieFalta].length) gF.cieFalta = '';","    faltas.pv = hisSin(false); faltas.pa = hisSin(true); faltas.pf = cReal().filter(function (c) { return hisFotoPend(c) > 0; });\n    if (gF.cieFalta && !faltas[gF.cieFalta].length) gF.cieFalta = '';")
rep("var faltaBar = faltas.firma.length || faltas.reserva.length ?","var faltaBar = faltas.firma.length || faltas.reserva.length || faltas.pv.length || faltas.pa.length || faltas.pf.length ?")
rep("[['firma', 'Sin fecha de firma'], ['reserva', 'Sin fecha de reserva']].filter","[['firma', 'Sin fecha de firma'], ['reserva', 'Sin fecha de reserva'], ['pv', 'Ventas con datos por completar'], ['pa', 'Alquileres con datos por completar'], ['pf', 'Ventas con fotos por elegir']].filter")
rep("(gF.cieFalta === 'firma' ? 'Sin fecha de firma · todos los años' : 'Sin fecha de reserva · desde 2026')","({ firma: 'Sin fecha de firma · todos los años', reserva: 'Sin fecha de reserva · desde 2026', pv: 'Ventas con datos de la propiedad por completar · todos los años', pa: 'Alquileres con datos de la propiedad por completar · todos los años', pf: 'Ventas con fotos que todavía no ven los asesores · todos los años' })[gF.cieFalta]")
rep("fuente: cp ? 'propia' : c.puntas === 'comprador' ? 'busqueda'","fuente: cp ? 'propia' : c.puntas === 'comprador' || c.refOut ? 'busqueda'")
rep("el('td', { class: 'sm', text: FUENTE[v.fuente] || '' }));","el('td', { class: 'sm' }, FUENTE[v.fuente] || '', el('span', { class: 'sm his-q', text: hisTx(hisDeV(v)) })));")
# las fotos que se suben desde el cierre quedan elegidas para los comparables; las de la reserva, no (52_historico.js)
rep("pr.ficha = { t: todayStr(), por: meNameSafe(), src: modo };","pr.ficha = { t: todayStr(), por: meNameSafe(), src: modo }; if (isCie) pr.fok = fotos.slice(0, 6);")
# las estadísticas de Captaciones, solo con lo que tiene registro (53_traidas.js): las que vinieron de Tokko ya dadas de baja no tienen fecha cierta ni motivo
rep("var m = map[r]; return m ? el('span', { class: 'tag ' + m[0], text: m[1] }) : null;","map.antes = ['muted', 'Traída de Tokko']; var m = map[r]; return m ? el('span', { class: 'tag ' + m[0], text: m[1] }) : null;")
rep("var aid = capAse(p), age = capAge(p), ro = !!window.ASE_MODE, baja = p.estado === 'baja';","var aid = capAse(p), ro = !!window.ASE_MODE, baja = p.estado === 'baja', age = baja ? capDiasOk(p) : capAge(p);")
rep("text: baja ? 'Baja ' + dmy(p.baja) : p.alta ?","text: baja ? (capAprox(p) ? 'Baja hacia el ' : 'Baja ') + dmy(p.baja) : p.alta ?")
rep("kpi('Tomadas en ' + y, String(tomY), all.filter(function (p) { return String(p.alta || p.primeraVez).slice(0, 7) === mk; }).length + ' este mes'),","kpi('Cargadas en ' + y, String(tomY), all.filter(function (p) { return String(p.alta || p.primeraVez).slice(0, 7) === mk; }).length + ' este mes' + (all.some(function (p) { return capAntes(p) && String(p.alta).slice(0, 4) === y; }) ? '. Es la fecha de carga en Tokko' : '')),")
rep("kpi('Bajas en ' + y, String(bajY.length), exY + ' vendidas o alquiladas por nosotros'),","kpi('Bajas en ' + y, String(bajY.length), exY + ' vendidas o alquiladas por nosotros' + (bajY.some(capAprox) ? '. Algunas, con fecha aproximada' : '')),")
rep("if (p.estado === 'baja' && String(p.baja).slice(0, 7) === m.k) m.b++;","if (p.estado === 'baja' && !capAprox(p) && String(p.baja).slice(0, 7) === m.k) m.b++;")
rep("['_sin', 'Sin motivo cargado'], ['reservada', 'Reservadas']]","['_sin', 'Sin motivo cargado'], ['antes', 'Traídas de Tokko'], ['reservada', 'Reservadas']]")
rep("return r && r !== 'reservada' && !capExito(r); });\n","return r && r !== 'reservada' && r !== 'antes' && !capExito(r); }), sinM = bajas.filter(function (p) { return /^(antes)?$/.test(capResultado(p)); }).length;\n")
rep("efect = exV.length + faV ? exV.length / (exV.length + faV) : null, diA = exito.filter(function (p) { return exV.indexOf(p) < 0; }).map(capAge)","efect = exV.length + faV && sinM <= (exito.length + fallo.length) * 0.1 ? exV.length / (exV.length + faV) : null, /* con bajas sin motivo, daría más de lo que es */ diA = exito.filter(function (p) { return exV.indexOf(p) < 0; }).map(capDiasOk)")
rep("var dias = exV.map(capAge).filter","var dias = exV.map(capDiasOk).filter")
rep("kpi('Tomadas en ' + y, String(tomY), 'Incluye las que ya se dieron de baja'),","kpi('Cargadas en ' + y, String(tomY), 'Por la fecha en que se cargaron en Tokko. Incluye las que ya se dieron de baja'),")
rep("' de las bajas con resultado' : 'Desde que hay historial')","' de las bajas con resultado' : sinM ? 'Sin porcentaje: ' + sinM + (sinM === 1 ? ' baja no tiene' : ' bajas no tienen') + ' motivo' : 'Desde que hay historial')")
rep("bajas.filter(function (p) { return !capResultado(p); }).length + ' bajas sin motivo cargado')","sinM + (sinM === 1 ? ' baja' : ' bajas') + ' sin motivo cargado')")
rep("' publicadas en Tokko · ' + aseCapList(a).filter(function (p) { return String(p.alta || p.primeraVez).slice(0, 4) === yy; }).length + ' tomadas en ' + yy","' publicadas en Tokko · ' + aseCapList(a).filter(function (p) { return String(p.alta || p.primeraVez).slice(0, 4) === yy; }).length + ' cargadas en ' + yy")
rep("var cp = capOf(c.tokko); if (cp && fr) {","var cp = capOf(c.tokko); if (cp && fr && !capAntes(cp)) {")
rep("var dias = cp ? Math.max(0,","var dias = cp && !capAntes(cp) ? Math.max(0,")
rep("neg: p.cierre && p.cierre.neg != null ? p.cierre.neg : null, dias: capAge(p),","neg: p.cierre && p.cierre.neg != null ? p.cierre.neg : null, dias: capDiasOk(p),")
# Mis operaciones: el porcentaje del asesor es el del día de la reserva, igual que al cargar el cierre y que en Inicio (54_inicio.js)
rep("ase: b * (splitAt(a, r.fechaFirma) || 0)","ase: b * (splitAt(a, r.fecha || r.fechaFirma) || 0)")
# el dólar de hoy en lo que gasta y quiere ganar el asesor (cotDia, en 29_mercado.js); las operaciones siguen con el suyo o el de Ajustes
rep("gastosA = toUSD(+C.gastos || 0, C.gastosMon || '$') * 12","gastosA = cotHora(C, C.gastos, C.gastosMon || '$') * 12")
rep("(toUSD(+C.deseado, C.deseadoMon || 'U$S') + gastosA)","(cotHora(C, C.deseado, C.deseadoMon || 'U$S') + gastosA)")
rep("gSet('negocio', a.id, d); closeModal(true); toast('Guardado.'); preRefresh();","cotHoraPone(gGet('negocio', a.id), d); gSet('negocio', a.id, d); closeModal(true); toast('Guardado.'); preRefresh();")
rep("cursos, regalos a clientes, fotos.'),","cursos, regalos a clientes, fotos. Lo que pongas en pesos queda con el dólar del día en que lo guardás.'),")
rep("fld('Dólar de referencia ($)', cot)),","fld('Dólar de referencia ($)', cot, 'Las operaciones en pesos usan el mayorista de cada día. Este queda por si un día no se consigue. Los gastos y el plan de los asesores usan el oficial del día en que hacen la cuenta.')),")
# el ícono navideño vuelve al normal el 2 de enero (lo hace una tarea programada, sobre la página ya publicada): si se arma después, que no lo pise
# el aviso al celular cuenta la consulta con las mismas palabras que la pantalla (1_consultas.js)
_q=open(S+'1_consultas.js',encoding='utf-8').read(); _q=_q[_q.index('  function consLee('):_q.index('  /* <<< */')]
open(R+'/apps-script/Consulta.gs','w',encoding='utf-8').write("/* Lo escribe armar.py a partir de fuentes/1_consultas.js: no cambiar acá. Qué hizo quien consultó, para el aviso al celular */\n"+_q)
# los días publicada que se ven en Captaciones salen de la autorización (58_autoriz.js); los topes de cada aviso siguen con la fecha de Tokko
rep("out.push(['muted', dias + ' días publicada']);","out.push(['muted', autTx(capAse(p), p).d]);")
rep("(capAge(x.p) || 0) + ' días publicada' })","autTx(capAse(x.p), x.p).d })")
# los teams (59_team.js): lo que cobra el team sigue siendo el split; en todo lo que «le queda» al asesor va solo su parte
rep("list.forEach(function (c) { cParts(c).forEach(function (x) { if (x.id === a.id) gan += cBruto(c) * (x.parte != null ? +x.parte : 1 / cParts(c).length) * (+x.split || 0); }); });","list.forEach(function (c) { cParts(c).forEach(function (x) { if (x.id === a.id) gan += cBruto(c) * (x.parte != null ? +x.parte : 1 / cParts(c).length) * quedaEn(c, x); }); });")
rep("pipeA += me.usd; ganA += me.neto; }","pipeA += me.usd; ganA += me.mio; }")
rep("pipeP += me.usd; ganP += me.neto; }","pipeP += me.usd; ganP += me.mio; }")
rep("if (x.id === aid) com += cBruto(c) * (x.parte != null ? +x.parte : 1 / cParts(c).length) * (+x.split || 0); });","if (x.id === aid) com += cBruto(c) * (x.parte != null ? +x.parte : 1 / cParts(c).length) * quedaEn(c, x); });")
rep("ase: b * (splitAt(a, r.fecha || r.fechaFirma) || 0)","ase: b * (quedaAt(a, r.fecha || r.fechaFirma) || 0)")
rep("ase: b * (me && me.split != null ? +me.split : 0) - (+c.abao ? (c.moneda === '$' ? +c.abao / (+c.cot || 1) : +c.abao) / 2 * sh : 0),","ase: me ? b * quedaEn(c, me) - (+c.abao ? (c.moneda === '$' ? +c.abao / (+c.cot || 1) : +c.abao) / 2 * sh : 0) * quedaF(c, me) : 0,")
rep("usdv = cBruto(c) * sh * (me.split != null ? +me.split : 0) - (+c.abao ? (c.moneda === '$' ? +c.abao / (+c.cot || 1) : +c.abao) / 2 * sh : 0);","usdv = cBruto(c) * sh * quedaEn(c, me) - (+c.abao ? (c.moneda === '$' ? +c.abao / (+c.cot || 1) : +c.abao) / 2 * sh : 0) * quedaF(c, me);")
rep("' · neto ' + usdK(me.neto) : '')","' · neto ' + usdK(me.mio) : '')")
rep("team: a.team || null, split: splitAt(a), objetivoUSD","team: a.team || null, teamLeader: !!a.lid, loQueLeQueda: quedaAt(a), splitDelTeam: a.team ? splitAt(a) : null, objetivoUSD")
rep("el('td', { text: splitAt(a) != null ? pctTxt(splitAt(a), 0) : '–' }),","el('td', { text: splitAt(a) != null ? pctTxt(quedaAt(a), 0) + (quedaAt(a) < splitAt(a) ? ' (team ' + pctTxt(splitAt(a), 0) + ')' : '') : '–' }),")
rep("var sp = splitAt(a), ns = nextSplit(a);\n    var sub = [antig(a.ingreso), sp != null ? 'Split ' + pctTxt(sp, 0) + (ns ? ' (' + pctTxt(+ns.split, 0) + ' desde ' + dmy(ns.desde) + ')' : '') : null].filter(Boolean).join(' · ');","var sub = [antig(a.ingreso), quedaTx(a)].filter(Boolean).join(' · ');")
rep("'Lo que te corresponde según tu split' : 'Lo que le corresponde según su split')","'Lo que te corresponde según tu split' : 'Lo que le corresponde según su split') + (a.team && a.lid ? '. Solo de ' + (ro ? 'tus' : 'sus') + ' operaciones: la parte de los juniors va aparte' : '')")
# al cargar el cierre queda fijo lo que le toca a cada uno
rep("return { id: p.id, parte: Math.round(p.parte * 10000) / 10000, split: sp != null ? sp : 0.5 }; })","return conQueda(a, r.fecha || ff, { id: p.id, parte: Math.round(p.parte * 10000) / 10000, split: sp != null ? sp : 0.5 }); })")
rep("return { id: id, parte: 1 / r.asesorIds.length, split: sp != null ? sp : 0.5 }; }) };","return conQueda(a, r.fecha || ff, { id: id, parte: 1 / r.asesorIds.length, split: sp != null ? sp : 0.5 }); }) };")
rep("var np = parts.concat([{ id: addSel.value, split: sp != null ? sp : 0.5 }]);","var np = parts.concat([conQueda(a, (d.reservaId && (gGet('reservas', d.reservaId) || {}).fecha) || d.fecha, { id: addSel.value, split: sp != null ? sp : 0.5 })]);")
rep("g.asesores = [{ id: id, parte: 1, split: sp0 != null ? sp0 : 0.5 }]; }","g.asesores = [conQueda(gGet('asesores', id), (d.reservaId && (gGet('reservas', d.reservaId) || {}).fecha) || d.fecha, { id: id, parte: 1, split: sp0 != null ? sp0 : 0.5 })]; }")
rep("g.asesores = [{ id: who, parte: 1, split: sp0 != null ? sp0 : 0.5 }];","g.asesores = [conQueda(gGet('asesores', who), (d.reservaId && (gGet('reservas', d.reservaId) || {}).fecha) || d.fecha, { id: who, parte: 1, split: sp0 != null ? sp0 : 0.5 })];")
rep("asesores: R.ase ? [{ id: R.ase, parte: 1, split: sp != null ? sp : 0.5 }] : draft.asesores","asesores: R.ase ? [conQueda(a, r.fecha || draft.fecha, { id: R.ase, parte: 1, split: sp != null ? sp : 0.5 })] : draft.asesores")
rep("return el('div', { class: 'g-arow' },","var qx = quedaEn(d, x), jr = qx < (+x.split || 0) || x.queda != null; return el('div', { class: 'g-arow' + (jr ? ' con-q' : '') },")
rep("fld('Split %', inNum(x.split, function (f) { var np = parts.map(clone); np[k].split = f.v; setParts(np); }, 'v', { 'aria-label': 'Split de ' + aseName(x.id) }, 100), null, 'sm-f'),","fld(jr ? 'Team %' : 'Split %', inNum(x.split, function (f) { var np = parts.map(clone); np[k].split = f.v; setParts(np); }, 'v', { 'aria-label': 'Split de ' + aseName(x.id) }, 100), null, 'sm-f'),\n        jr ? fld('Le queda %', inNum(qx, function (f) { var np = parts.map(clone); np[k].queda = f.v; setParts(np); }, 'v', { 'aria-label': 'Cuánto le queda a ' + aseName(x.id) }, 100), null, 'sm-f') : null,")
rep("(suma 100%). Split: el porcentaje que cobra el asesor.' })]","(suma 100%). Split: el porcentaje que cobra el asesor.' + (parts.some(function (x) { return quedaEn(d, x) < (+x.split || 0); }) ? ' En un junior: lo que cobra el team y lo que le queda a él. La diferencia es de los team leaders.' : '') })]")
rep("k.parts.forEach(function (p) { row(aseName(p.id) + ' · split ' + pctTxt(p.split, 0), null, p.neto); if (p.abao) { row('   menos su mitad de ABAO', null, p.abao, 'det', true); row('Le queda a ' + aseName(p.id), null, p.netoLiq != null ? p.netoLiq : p.neto - p.abao, 'ase-queda'); } });","k.parts.forEach(function (p) { row(aseName(p.id) + ' · ' + (p.lid > 0 ? 'le queda ' : 'split ') + pctTxt(p.queda, 0), null, p.mio); if (p.miAbao) { row('   menos su ' + (p.lid > 0 ? 'parte' : 'mitad') + ' de ABAO', null, p.miAbao, 'det', true); row('Le queda a ' + aseName(p.id), null, p.miLiq, 'ase-queda'); } if (p.lid > 0) { row('Team leaders · ' + pctTxt(p.split - p.queda, 0) + ', sin repartir', null, p.lid); if (p.miAbao) row('   con su parte de ABAO descontada', null, p.lidLiq, 'det'); } });")
rep("row(aseName(x.id) + ' · ' + pctTxt(+x.split || 0, 0) + (cParts(d).length > 1 ? ' de ' + pctTxt(a.parte, 0) : ''), a.bruto); if (a.abao) { row('   menos su mitad de ABAO', a.abao, 'det', true); if (!a.av) row('Le queda a ' + aseName(x.id), a.bruto - a.abao, 'ase-queda'); } });","row(aseName(x.id) + ' · ' + pctTxt(quedaEn(d, x), 0) + (cParts(d).length > 1 ? ' de ' + pctTxt(a.parte, 0) : ''), a.bruto); if (a.abao) { row('   menos su ' + (a.lid ? 'parte' : 'mitad') + ' de ABAO', a.abao, 'det', true); if (!a.av) row('Le queda a ' + aseName(x.id), a.bruto - a.abao, 'ase-queda'); } if (a.lid) { row('Team leaders · ' + pctTxt((+x.split || 0) - quedaEn(d, x), 0) + (cParts(d).length > 1 ? ' de ' + pctTxt(a.parte, 0) : '') + ', sin repartir', a.lid); if (Math.abs(a.lid - a.lidLiq) > 0.005) row('   con sus descuentos', a.lidLiq, 'det'); } });")
rep("' de ' + money(k.av.costo, mon) + ')', k.av.aseAV)","' de ' + money(k.av.costo, mon) + ((k.agBy[k.av.ase] || {}).lid ? ', repartida con los team leaders' : '') + ')', (k.agBy[k.av.ase] || {}).av != null ? k.agBy[k.av.ase].av : k.av.aseAV)")
rep("L.push('• Split ' + pctTxt(+me.split || 0, 0)","L.push('• Split ' + pctTxt(quedaEn(d, me), 0)")
rep("if (ab.abao) L.push('• Menos tu mitad del ABAO: − ' + m(ab.abao));","if (ab.abao) L.push('• Menos tu ' + (ab.lid ? 'parte' : 'mitad') + ' del ABAO: − ' + m(ab.abao));")
rep("L.push('FACTURACIÓN'); if (a.iva === 'ri')","L.push('FACTURACIÓN'); if (ab.lid) L.push('Consultá con la oficina cómo se factura lo del team.'); else if (a.iva === 'ri')")
rep("+ ' · split ' + pctTxt(+x.split || 0, 0), m: g.bruto }];","+ ' · split ' + pctTxt(quedaEn(c, x), 0), m: g.bruto }];")
rep("if (g.abao) L.push({ c: 'ABAO (su mitad)', m: -g.abao });","if (g.abao) L.push({ c: g.lid ? 'ABAO (su parte)' : 'ABAO (su mitad)', m: -g.abao });")
rep("['Split', null, pctTxt(k.sp, 0)], ['Comisión del asesor', k.com]];","['Split', null, pctTxt(k.sp, 0)], ['Comisión del asesor', k.com]]; if (k.lid) rows.push(['Aparte, para los team leaders', null, money(k.lid, k.mon)]);")
rep("pl += p.l.neto; n++; }","pl += p.l.neto + (p.l.lid || 0); n++; }")
rep("el('td', { text: money(r.l.neto, r.l.mon) }),","el('td', {}, money(r.l.neto, r.l.mon), r.l.lid ? el('span', { class: 'sm', text: ' + ' + money(r.l.lid, r.l.mon) + ' de los team leaders' }) : null),")
rep("sr(aseName(a.id) + ' (factura C, ' + pctTxt(s0.parte * s0.split, 0) + ')'","sr(aseName(a.id) + ' (factura C, ' + pctTxt(s0.parte * s0.split, 0) + ((d.asesores || []).some(function (y) { return y.id === a.id && quedaF(d, y) < 1; }) ? ' de todo el team' : '') + ')'")
# al portal, solo lo suyo
rep("split: me.split != null ? +me.split : null }], liquidado:","split: me.split != null ? quedaEn(c, me) : null }], liquidado:")
# la ficha: qué es en el team y cuánto le queda
rep("'team' in f || 'splits' in f","'team' in f || 'lid' in f || 'queda' in f || 'splits' in f")
rep("fld('Split %', inNum(d.split, set, 'split', null, 100), splits.length ? 'Hasta el primer cambio programado.' : 'Lo que cobra el asesor de cada comisión.')),","fld(d.team ? 'Lo que cobra el team %' : 'Split %', inNum(d.split, set, 'split', null, 100), splits.length ? 'Hasta el primer cambio programado.' : d.team ? 'De cada comisión, sea de quien sea la operación.' : 'Lo que cobra el asesor de cada comisión.')),\n        d.team ? el('div', { class: 'grid' }, fld('En el team', inSel(d.lid ? 'l' : d.lid === false || d.queda != null ? 'j' : '', [['', 'Sin definir'], ['l', 'Team leader'], ['j', 'Junior']], function (f) { set({ lid: f.v === 'l' ? true : f.v === 'j' ? false : null }); }, 'v'), d.lid ? 'De sus operaciones le queda todo lo del team.' : null), d.lid ? null : fld('Le queda %', inNum(d.queda, set, 'queda', { placeholder: 'Ej.: 45' }, 100), 'De cada comisión suya. La diferencia con lo del team es de los team leaders.')) : null,")
rep("splits.map(function (x, k) { return el('div', { class: 'g-split-row' },","splits.map(function (x, k) { return el('div', { class: 'g-split-row' + (d.team && !d.lid ? ' con-q' : '') },")
rep("ns[k].split = f.v; setSplits(ns); }, 'v', null, 100)), el('button',","ns[k].split = f.v; setSplits(ns); }, 'v', null, 100)), d.team && !d.lid ? fld('Le queda %', inNum(x.queda, function (f) { var ns = splits.map(clone); ns[k].queda = f.v; setSplits(ns); }, 'v', null, 100)) : null, el('button',")
rep("setSplits(splits.concat([{ desde: nx + '-01-01', split: splitAt(d) }]));","var nq = d.team ? quedaPct(d) : null; setSplits(splits.concat([Object.assign({ desde: nx + '-01-01', split: splitAt(d) }, nq != null ? { queda: nq } : {})]));")
rep("split: 'split', splits: 'cambios de split',","split: 'split', lid: 'team leader', queda: 'lo que le queda', splits: 'cambios de split',")
rep("if (k === 'split' || k === 'pctVend'","if (k === 'split' || k === 'queda' || k === 'pctVend'")
# las fotos de quienes trabajan en la oficina (60_fotos.js)
rep("if (o.email) t[d.id] = o.email; });\n      team = t;","if (d.id === 'fotos') { if (typeof fotPon === 'function') fotPon(o); return; } if (o.email) t[d.id] = o.email; });\n      team = t;")
rep("gF.hoyP = x[0]; gRenderView(); } }, x[1],","gF.hoyP = x[0]; gRenderView(); } }, fotChip(x[0]), x[1],")
# un PNG con el fondo recortado quedaba con fondo negro
rep("c.width = c.height = 400; c.getContext('2d').drawImage(i, (i.width - n) / 2,","c.width = c.height = 400; var g2 = c.getContext('2d'); g2.fillStyle = '#e7ebf1'; g2.fillRect(0, 0, 400, 400); g2.drawImage(i, (i.width - n) / 2,")
# la cotización de las operaciones en pesos (70_cotizacion.js)
rep("if (o.propiedad) o.propiedad = dirComas(o.propiedad); return o; });\n        gReady[n] = true; gRefreshS();","if (o.propiedad) o.propiedad = dirComas(o.propiedad); return n === 'cierres' || n === 'reservas' ? cotPone(o) : o; });\n        gReady[n] = true; gRefreshS();")
rep("gConf = Object.assign(JSON.parse(JSON.stringify(GCONF_DEF)), d.data() || {}); } });\n      var _rs","gConf = Object.assign(JSON.parse(JSON.stringify(GCONF_DEF)), d.data() || {}); cotConf(); } });\n      var _rs")
rep("cotFld(d, set, 'Cotización del dólar', 'Para pasar la comisión a dólares. Vacío: usa la de Ajustes.', gConf.cot ? fmtN(+gConf.cot) : '')","cotFld(d, set, 'Cotización del dólar', 'Para pasar la comisión a dólares.', gConf.cot ? fmtN(+gConf.cot) : '')")
rep("var cot = el('input', { type: 'text', inputmode: 'decimal', value: String(c.cot || '') });","var cot = el('input', { type: 'text', inputmode: 'decimal', value: String(c.cotAj || c.cot || '') });")
rep("cot: numIn(cot.value) || c.cot, estac:","cot: numIn(cot.value) || c.cotAj || c.cot, estac:")
exec(open(S+'alquileres.py',encoding='utf-8').read())
# la planilla de operaciones del asesor es otra (71_misops.js)
_i=s.index("  function aseOps(a, s, y) {\n"); _j=s.index("  function aseDatos(a, d, isNew) {\n",_i); s=s[:_i]+"  function aseOps(a, s, y) { opcPane(a, y); }\n"+s[_j:]
# de noviembre de 2026 para atrás no se piden los datos que faltan (cieViejo, en 52_historico.js)
rep("firma: G.cierres.filter(cFaltaF), reserva: G.cierres.filter(function (c) { return !c.sinFirma && String(c.fecha || '') >= '2026' && cFaltaR(c); }) };","firma: G.cierres.filter(function (c) { return cFaltaF(c) && !cieViejo(c); }), reserva: G.cierres.filter(function (c) { return !c.sinFirma && !cieViejo(c) && cFaltaR(c); }), liq: cieSinLiq() };")
rep("faltas.pf = cReal().filter(function (c) { return hisFotoPend(c) > 0; });","faltas.pf = cReal().filter(function (c) { return !cieViejo(c) && hisFotoPend(c) > 0; });")
_i=s.index("({ firma: 'Sin fecha de firma · todos los años'"); _j=s.index("})[gF.cieFalta]",_i)
s=s[:_i]+"({ firma: 'Sin fecha de firma', reserva: 'Sin fecha de reserva', pv: 'Ventas con datos de la propiedad por completar', pa: 'Alquileres con datos de la propiedad por completar', pf: 'Cierres con fotos que todavía no ven los asesores', liq: 'Cierres sin liquidar' })[gF.cieFalta] + ' · desde diciembre de 2026'"+s[_j+len("})[gF.cieFalta]"):]
rep("c.sinFirma || !c.fecha ? tag('late', 'Sin fecha de firma') : null, !c.fechaReserva && !c.refOut && !c.sinFirma && String(c.fecha || '') >= '2026' ? tag('late', 'Sin fecha de reserva') : null,","(c.sinFirma || !c.fecha) && !cieViejo(c) ? tag('late', 'Sin fecha de firma') : null, !c.fechaReserva && !c.refOut && !c.sinFirma && !cieViejo(c) ? tag('late', 'Sin fecha de reserva') : null,")
rep("return cReal().filter(function (c) { return !c.bluesoft && (String(c.creado || '').slice(0, 10) >= lim || String(c.fecha || '') >= lim); })","return cReal().filter(function (c) { return !c.bluesoft && !cieViejo(c) && (String(c.creado || '').slice(0, 10) >= lim || String(c.fecha || '') >= lim); })")
rep("out.liq = cReal().filter(function (c) { return yearOf(c.fecha) === y && !c.liquidado && !c.sinFirma; }).sort(function (a, b) { return String(a.fecha) < String(b.fecha) ? -1 : 1; });","out.liq = cieSinLiq();")
rep("sinLiq = cReal().filter(function (c) { return yearOf(c.fecha) === y && !c.liquidado && !c.sinFirma; });","sinLiq = cieSinLiq();")
rep("var L = cReal().filter(function (c) { return String(c.creado || '').slice(0, 10) >= lim; }).sort(function (a, b) { return String(b.creado) < String(a.creado) ? -1 : 1; });\n      if (!L.length) return;\n      var falta","var L = cReal().filter(function (c) { return !cieViejo(c) && String(c.creado || '').slice(0, 10) >= lim; }).sort(function (a, b) { return String(b.creado) < String(a.creado) ? -1 : 1; });\n      if (!L.length) return;\n      var falta")
# «Uso» y «Mis honorarios» se ponen en el menú cuando entra Ramiro, aunque la pantalla de ingreso haya estado abierta un rato largo (antes se buscaba solo el primer minuto)
rep("  var n = 0, t = setInterval(function () { poner(); if (++n > 40) clearInterval(t); }, 1500);","  var n = 0, t = setInterval(function () { poner(); if (usoEntro() && ++n > 40) clearInterval(t); }, 1500);",2)
# «Salir de la vista previa»: un segundo toque, ya afuera, no tiene que cerrar la sesión
rep("asePreviewEnd(); return; } if (window.claude && window.claude.standalone) window.claude.standalone.signOut();","asePreviewEnd(); return; } if (window.ASE_MODE && window.claude && window.claude.standalone) window.claude.standalone.signOut();")
# leer las autorizaciones, igual en la página y en la tarea automática (58_autoriz.js)
_q=open(S+'58_autoriz.js',encoding='utf-8').read(); _q=_q[_q.index('  /* descomprime'):_q.index('  /* <<< */')]
open(R+'/apps-script/Autoriz.gs','w',encoding='utf-8').write("/* Lo escribe armar.py a partir de fuentes/58_autoriz.js: no cambiar acá. Cómo se leen las autorizaciones firmadas */\n"+_q)
# dónde queda un precio entre las parecidas: la misma cuenta en la página y en la tarea automática (75_precio.js)
_q=open(S+'75_precio.js',encoding='utf-8').read(); _q=_q[_q.index('  /* >>> la cuenta'):_q.index('  /* <<< */')]
open(R+'/apps-script/Compara.gs','w',encoding='utf-8').write("/* Lo escribe armar.py a partir de fuentes/75_precio.js: no cambiar acá. Dónde queda un precio entre las parecidas */\n"+_q)
# la lista de la oficina también se ordena por cuán caras están contra lo parecido (76_competencia.js)
rep("if (sortK === 'precio') return (capPrecioUSD(b) || 0) - (capPrecioUSD(a) || 0);","if (sortK === 'precio') return (capPrecioUSD(b) || 0) - (capPrecioUSD(a) || 0); if (sortK === 'cara' && tab !== 'hist') return cpRan(b) - cpRan(a);")
rep("['precio', 'Precio'], ['ase', 'Asesor']], sortK,","['precio', 'Precio'], ['ase', 'Asesor']].concat(tab === 'hist' ? [] : [['cara', 'Más caras que lo parecido']]), sortK,")
# la página «Dónde queda el precio» del informe de tasación (78_tasprecio.js)
rep("chk('fichas', 'Fichas con fotos'), chk('eleg',","chk('fichas', 'Fichas con fotos'), chk('lug', 'Dónde queda el precio'), chk('eleg',")
rep("      /* ---------- 7. Por qué elegirnos y condiciones ---------- */","      if (op.lug !== false) await barListo(); if (op.lug !== false) y = posAcm(t, r, { doc: doc, M: M, CW: CW, NAVY: NAVY, ACC: ACC, INK: INK, MUT: MUT, SOFT: SOFT, F: F, cap: cap, para: para, hair: hair, h2: h2, h3: h3, money: money, newPage: newPage }) || y; if (op.not) y = await notAcm(t, { doc: doc, M: M, CW: CW, W: W, NAVY: NAVY, ACC: ACC, INK: INK, MUT: MUT, F: F, cap: cap, para: para, hair: hair, h2: h2, LH: LH, newPage: newPage }) || y;\n      /* ---------- 7. Por qué elegirnos y condiciones ---------- */")
# qué hay cerca, en una frase, en los datos del inmueble del informe de tasación (80_cuadra.js)
rep("      if (s.obs) y = para(s.obs, M, y + 2, CW, 9, MUT) + 2;\n      if (op.que && y < 222) {","      if (s.obs) y = para(s.obs, M, y + 2, CW, 9, MUT) + 2;\n      var cerca = op.cer === false || s.lat == null ? '' : await cuaFrase([s.lat, s.lng]); if (cerca) y = para(cerca, M, y + 2, CW, 9, MUT) + 2;\n      if (op.que && y < 222) {")
rep("chk('lug', 'Dónde queda el precio'), chk('eleg',","chk('lug', 'Dónde queda el precio'), chk('cer', 'Qué hay cerca'), chk('eleg',")
import datetime
if datetime.date.today()>=datetime.date(2027,1,2): s=s.replace('href="apple-touch-icon-xmas.png"','href="apple-touch-icon.png"')
# dos funciones con el mismo nombre en los módulos: la última tapa a la otra sin avisar
import re as _re
_fn=_re.findall(r'^  (?:async )?function (\w+)\(',mod,_re.M); _rp=sorted({f for f in _fn if _fn.count(f)>1}); print('repetidas en los módulos:',_rp)
import hashlib
_v=hashlib.sha1(s.encode('utf-8')).hexdigest()[:12]; assert s.count("window.__JVER='-'")==1
s=s.replace("window.__JVER='-'","window.__JVER='"+_v+"'")
open(R+'/index.html','w',encoding='utf-8').write(s); print('armado', len(s))
_i=s.index("  function bmMain(B) {"); _j=s.index("\n  }\n",_i)+4
open(R+'/comparable.js','w',encoding='utf-8').write("/* Lo usa el favorito «★ Enviar a Juntos». Sale de bmMain (index.html): se cambia allá y se arma con armar.py */\nvar juntosComp = "+s[_i:_j].strip()+";\n")
# la página que abre el cliente para dejar su opinión: un solo archivo, con la letra (Poppins, licencia OFL) y el logo adentro
import base64
def _b64(f): return base64.b64encode(open(f,'rb').read()).decode()
PUBLICA='https://cbjuntos.web.app/'
_o=open(S+'cliente/opinion.html',encoding='utf-8').read()
for _a,_b in (('__LETRAS__',''.join("@font-face { font-family: Poppins; font-weight: %d; font-display: swap; src: url(data:font/woff2;base64,%s) format('woff2'); }\n"%(w,_b64(S+'cliente/poppins-latin-%d-normal.woff2'%w)) for w in (400,600,700))),('__LOGO__','data:image/png;base64,'+_b64(R+'/logo-juntos-blanco.png')),('__BASE__',PUBLICA)): assert _o.count(_a)==1; _o=_o.replace(_a,_b)
os.makedirs(R+'/clientes',exist_ok=True); open(R+'/clientes/opinion.html','w',encoding='utf-8').write(_o)
