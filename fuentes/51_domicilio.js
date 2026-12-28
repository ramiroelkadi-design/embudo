
  /* ===================== El domicilio de cada comparable =====================
     En el informe y en las listas cada comparable se nombra por su calle y altura; el título del aviso queda de subtítulo. Los avisos muchas veces no
     traen la calle clara y antes se guardaba el título como dirección: por eso tampoco se podía ubicar en el mapa. Acá se separa lo que es un domicilio
     de lo que es un título (compDir). Nunca se inventa: si no hay calle, se dice qué es y en qué localidad está, y el asesor ve «Falta el domicilio».
     dirOk: la dirección la escribió el asesor en «Editar», y se respeta tal cual. */
  var DOM_NO = {}; ('casa casas casita casona depto deptos dpto dto departamento departamentos dep chalet chalets chalecito ph phs duplex triplex loft monoambiente semipiso piso pisos penthouse torre torres edificio complejo housing cabana ' +
    'quinta country terreno terrenos lote lotes local locales oficina oficinas galpon deposito cochera cocheras garage baulera propiedad inmueble unidad unidades emprendimiento pozo venta ventas vendo vende vendida vendido alquiler alquilo compra ' +
    'permuta dueno duena directo particular inmobiliaria aviso oportunidad oferta inversion inversor retasado retasada rebajado reservado apto credito bancario profesional ambiente ambientes amb ambs dormitorio dormitorios dorm habitacion habitaciones bano banos toilette suite ' +
    'patio jardin fondo pileta piscina parrilla quincho terraza terrazas balcon balcones parque lavadero cocina living comedor cochera amenities seguridad vista vistas frente contrafrente lateral interno externo excelente excelentes hermoso hermosa hermosos hermosas lindo linda lindisimo lindisima bello bella ' +
    'bellisimo bellisima espectacular impecable increible unico unica divino divina precioso preciosa magnifico magnifica exclusivo exclusiva luminoso luminosa amplio amplia comodo comoda moderno moderna reciclado reciclada refaccionado refaccionar reformado reciclar estrenar estreno nuevo nueva antiguo antigua ' +
    'antiguedad clasico clasica categoria premium lujo super ideal muy mas gran posesion entrega inmediata construccion construido superficie sup cubiertos cubierta totales total precio valor usd uss us dolares pesos expensas exp ref referencia codigo cod id mls ano anos con sin para a en sobre por ' +
    'altura zona barrio ubicacion ubicado ubicada direccion domicilio esquina esq entre y/o o tel telefono whatsapp cel hoy desde hasta minutos metros mts m2 cuadras cuadra pasos cerca').split(' ').forEach(function (w) { DOM_NO[w] = 1; });
  var DOM_UNI = /^(m2?|m²|mts?|mtrs?|metros?|amb\w*|dorm\w*|hab\w*|anos?|usd|uss|u\$s|us\$|cub\w*|tot\w*|lotes?|unidades|cocheras?|banos?|pisos|x|%|cuadras?|km|kms|hs|mil|k|dolares|pesos|personas)\b/;
  function domPal(w) { return norm(w).replace(/^[«"'(¡¿]+|[»"'),;:!?]+$/g, ''); }
  /* la primera «calle y altura» que haya en un texto: se busca el número y se va hacia atrás hasta donde empieza la calle */
  function domBusca(tx, loc) {
    var W = String(tx || '').replace(/[|·•–—]/g, ' , ').replace(/\s-\s/g, ' , ').replace(/,/g, ', ').replace(/\s+/g, ' ').trim().split(' '), L = norm(loc || '').split(/[^a-zñ]+/).filter(function (x) { return x.length > 2; });
    for (var i = 1; i < W.length; i++) {
      var m = /^(?:n[°ºro.]*)?(\d{2,5})(?:\/\d{1,4})?[.,;:)!]*$/i.exec(W[i]); if (!m || +m[1] < 10) continue;
      if (!/[,;:)]$/.test(W[i]) && W[i + 1] && DOM_UNI.test(domPal(W[i + 1]))) continue;
      var j = i - 1, al = ''; if (/^(n|n°|nº|nro\.?|n\.°|altura)$/i.test(W[j])) j--; if (j > 0 && /^al$/i.test(W[j])) { al = 'al '; j--; }
      var S = [], corte = '';
      for (; j >= 0 && S.length < 6; j--) {
        var w = W[j], p = domPal(w); if (/[,;:)!?]$/.test(w) || w === ',') break; if (/^\d/.test(p) && !(/^\d{1,2}[°º]?$/.test(p) && S.length && /^de$/i.test(S[0]))) break;
        if (DOM_NO[p.replace(/\.$/, '')] || /[$%@#*]/.test(w) || !p) { corte = p; break; } S.unshift(w.replace(/^[«"'(¡¿]+/, ''));
      }
      while (S.length && /^(de|del|y|e|al)$/i.test(S[0])) { corte = W[j] ? domPal(W[j]) : ''; S.shift(); }
      if (/^(metros|mts|cuadras?|pasos|cerca|minutos|entre)$/.test(corte) || (corte === 'a' && j > 0)) continue;   /* «a pasos de Maipú 2000» no es el domicilio */
      while (S.length > 1 && L.indexOf(domPal(S[0])) >= 0 && !/^(de|del)$/i.test(S[1])) S.shift();   /* «Olivos Rawson 2300» */
      if (!S.some(function (x) { return /[a-zñ]{3,}/.test(domPal(x)) || /^\d/.test(x); })) continue; if (S.every(function (x) { return L.indexOf(domPal(x)) >= 0; })) continue; if (S.length === 1 && /^(calle|av|avda|avenida|pasaje|ruta)\.?$/i.test(S[0])) return S[0] + ' ' + m[1];
      return S.join(' ') + ' ' + al + m[1];
    }
    return '';
  }
  /* el domicilio de un comparable, o vacío si no se sabe */
  function compDir(c) {
    var d = String((c || {}).dir || '').replace(/\s+/g, ' ').trim(), T = String((c || {}).titulo || '').trim(), n = norm(d), a;
    if (d && (c.dirOk || c.src === 'manual')) return d;
    if (d) {
      a = domBusca(d, c.loc); if (a) return norm(dirLimpia(d)).indexOf(norm(a)) === 0 && !/[!¡|]/.test(d) && d.length <= 80 ? d : a;
      /* una calle sin altura o una esquina sirven, si no es el título ni la localidad */
      var P = n.split(/[^a-z0-9ñ.]+/).filter(Boolean), esq = /\s(y|e|esq\.?|esquina)\s/.test(' ' + n + ' '), Q = P.filter(function (w) { return !(esq && /^(esq\.?|esquina)$/.test(w)); });
      if (P.length <= 7 && (!T || norm(T).indexOf(n) < 0) && !Q.some(function (w) { return DOM_NO[w.replace(/\.$/, '')]; }) && /[a-zñ]{3}/.test(n) && !domEsLoc(n, c.loc) && !/[$!¡|]/.test(d)) return d;
    }
    return domBusca(T, c.loc);
  }
  function domEsLoc(n, loc) { var l = norm(loc || ''); if (l && (l.indexOf(n) >= 0 || n.indexOf(l) >= 0)) return true; try { return n.split(/\s*,\s*/).some(function (x) { return listItems('localidades').some(function (y) { return norm(y) === x; }); }); } catch (e) { return false; } }
  /* cómo se nombra: el domicilio; si no se sabe, qué es y dónde está */
  function compNom(c) { var d = compDir(c), l = String(c.loc || '').split(',')[0].trim(); if (d) return dirLimpia(d); return (c.tipo && c.tipo !== 'Otro' ? c.tipo : 'Propiedad') + (l ? ' en ' + l : ' sin domicilio informado'); }
  /* el título del aviso, para el subtítulo. Vacío si no hay, si es solo el precio o si repite el domicilio */
  function compTit(c) {
    var d = compDir(c), T = String(c.titulo || '').trim() || (c.dir && norm(dirLimpia(c.dir)).indexOf(norm(dirLimpia(d))) !== 0 || !d ? String(c.dir || '').trim() : '');
    T = T.replace(/\s+[|·–-]\s+(zonaprop|argenprop|mercado\s?libre|mercadolibre|properati|remax|re\/max|inmuebles?|tokko|coldwell)[^|]*$/i, '').replace(/\s+/g, ' ').trim();
    if (!/[a-zñ]{4}/.test(norm(T)) || /^(us\$|u\$s|usd|\$)\s*[\d.,]+$/i.test(T) || /^comparable \d+$/i.test(T)) return ''; if (d && norm(T).replace(/[^a-z0-9]/g, '') === norm(d).replace(/[^a-z0-9]/g, '')) return ''; return T;
  }
  /* un punto en el mapa solo si se sabe el domicilio (o si es una propiedad nuestra, que trae su ubicación): antes el título podía caer en el centro del barrio */
  function compPunto(c) { return c && c.lat != null && c.lng != null && (/^base/.test(c.src || '') || !!compDir(c)); }

  /* ----- ubicarlos en el mapa por su domicilio ----- */
  var DOM_GEO = {};
  function domConsulta(d) { return dirLimpia(d).split(/\s+Piso\s|\s·\s|,/i)[0].replace(/\s+(?:p\.?b\.?|dto\.?|dpto\.?|depto\.?|departamento|u\.?f\.?|unidad|entre|e\/).*$/i, '').replace(/\s+al\s+(\d)/i, ' $1').replace(/\s+(?:esq\.?|esquina)\s+/i, ' y ').replace(/(\d{2,5})\/\d+/, '$1').trim(); }
  async function domUbica(d, loc, s) {
    var q = domConsulta(d), l = String(loc || '').trim(), P = [[q, l]], g = null, k; if (!q) return null; if (l.indexOf(',') > 0) P.push([q, l.split(',')[0].trim()]);
    for (var i = 0; i < P.length && !g; i++) { k = norm(P[i].join('|')); g = DOM_GEO[k] || await geocode(P[i][0], P[i][1]); if (g) DOM_GEO[k] = g; if (g && s && s.lat != null && km(s, g) > 40) g = null; }
    return g;
  }
  /* ubica un comparable y lo guarda. Si mientras tanto le cambiaron el domicilio, no pisa nada */
  async function compUbica(tid, cid, callado) {
    function cual() { var t = gGet('tasaciones', tid); return [t, t && (t.comps || []).filter(function (x) { return x.id === cid; })[0]]; }
    var X = cual(), c = X[1], d = c && compDir(c); if (!d || c.lat != null) return false;
    var g = await domUbica(d, c.loc, (X[0].s || {})), Y = cual(); if (!g || !Y[1] || Y[1].lat != null || compDir(Y[1]) !== d) return false;
    tasUpdComp(Y[0], cid, { lat: g.lat, lng: g.lng }); if (!callado && compFuera(Y[0], g)) toast('Un comparable está fuera de la zona dibujada. Lo podés usar igual.');
    return true;
  }
  /* al corregir el domicilio, el punto anterior ya no vale */
  compForm = (function (o) { return function (t, pre, editId) {
    if (!pre) return o.apply(this, arguments); var p = Object.assign({}, pre), d = compDir(pre), T = compTit(pre); p.dir = d; if (T) p.titulo = T; return o.call(this, t, p, editId);
  }; })(compForm);
  tasManual = function (t, pre) { return compForm(t, pre, null); };
  tasUpdComp = (function (o) { return function (t, id, f) {
    var c = f && f.dir != null ? ((gGet('tasaciones', t.id) || t).comps || []).filter(function (x) { return x.id === id; })[0] : null, otro = c && (norm(compDir(Object.assign({}, c, f))) !== norm(compDir(c)) || norm(f.loc != null ? f.loc : c.loc) !== norm(c.loc));
    if (otro) f = Object.assign({}, f, { lat: null, lng: null }); var r = o.call(this, t, id, f); if (c && (otro || c.lat == null)) compUbica(t.id, id).then(function (y) { if (y) tasAseRefreshSafe(); }); return r;
  }; })(tasUpdComp);
  /* antes de armar el informe se ubican los que falten; los que no se encuentran se avisan */
  tasPdfOut = (function (o) { return async function (t) {
    var F = (t.comps || []).filter(function (c) { return c.incl !== false && compUsable(c) && c.lat == null && compDir(c); });
    if (F.length) { var fin = tasBusy('Ubicando los comparables en el mapa…'); try { for (var i = 0; i < F.length; i++) await compUbica(t.id, F[i].id, 1); } catch (e) { console.warn(e); } fin(); t = gGet('tasaciones', t.id) || t; }
    var r = await o.call(this, t), N = (t.comps || []).filter(function (c) { return c.incl !== false && compUsable(c); }), S = N.filter(function (c) { return !compPunto(c); });
    if (S.length) toast((S.length === 1 ? 'Un comparable no tiene' : S.length + ' comparables no tienen') + ' punto en el mapa: revisá la calle y la altura con «Editar».'); return r;
  }; })(tasPdfOut);
  /* para el informe: los números de los que no se pudieron ubicar */
  function mapaFaltan(comps) { var N = comps.map(function (c, i) { return compPunto(c) ? 0 : i + 1; }).filter(Boolean); return N.length ? (N.length === 1 ? 'No figura en el mapa, por no tener domicilio exacto: ' : 'No figuran en el mapa, por no tener domicilio exacto: ') + (N.length > 1 ? N.slice(0, -1).join(', ') + ' y ' : '') + N[N.length - 1] + '.' : ''; }
