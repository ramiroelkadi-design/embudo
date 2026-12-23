  /* ===================== El motor de los documentos: un Word con marcas, completo, en Word o en PDF =====================
     Un modelo es un Word de la oficina con marcas. Se completa sin tocar el resto, y el mismo resultado sale en PDF.
       {{precio letras|____}}                       un dato; lo de la derecha es lo que queda si falta (la línea para completar a mano)
       {{#comprador}} … {{/}}                       ese tramo se repite por cada persona, unidas con «y»; {{#vendedor 2}} deja lugar para dos
       {{?con inventario}} …                        el párrafo entero va solo si se elige; si termina en {{/?}}, solo ese tramo
       {{firmas comprador|NOMBRE/CARGO/MATRÍCULA}}  el lugar para firmar */
  var RELN = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', DIBN = 'http://schemas.openxmlformats.org/drawingml/2006/main', XSPN = 'http://www.w3.org/XML/1998/namespace';
  var DOC_RE = /\{\{\s*([#?\/]?)\s*([^{}|\u0000]*?)\s*(\|[^{}\u0000]*)?\}\}/g;
  function xmlLee(b) { return new DOMParser().parseFromString(typeof b === 'string' ? b : new TextDecoder().decode(b), 'application/xml'); }
  function xmlHace(x) { var s = new XMLSerializer().serializeToString(x); return new TextEncoder().encode(/^<\?xml/.test(s) ? s : '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + s); }
  function wHijos(n, t) { var L = []; for (var c = n && n.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && (!t || (c.localName === t && c.namespaceURI === WNS))) L.push(c); return L; }
  function wHijo(n, t) { return wHijos(n, t)[0] || null; }
  function wVal(n, a) { return (n && n.getAttributeNS(WNS, a || 'val')) || ''; }
  function wSi(n) { return n ? !/^(0|false|off|none)$/.test(wVal(n)) : undefined; }
  function wTodos(n, t) { return Array.prototype.slice.call(n.getElementsByTagNameNS(WNS, t)); }

  /* el párrafo en pedazos simples, sin los cortes que mete el corrector de Word */
  function docTrozos(p) {
    var L = [];
    function va(n) {
      wHijos(n).forEach(function (c) {
        var t = c.namespaceURI === WNS ? c.localName : '';
        if (t === 'r') { var rp = wHijo(c, 'rPr'); wHijos(c).forEach(function (h) { if (h === rp || h.localName === 'lastRenderedPageBreak') return; if (h.localName === 't' && h.namespaceURI === WNS) L.push({ r: rp, s: h.textContent }); else L.push({ r: rp, n: h }); }); }
        else if (/^(hyperlink|smartTag|ins|sdt|sdtContent|fldSimple)$/.test(t)) va(c);
        else if (!/^(pPr|proofErr|bookmarkStart|bookmarkEnd|del|sdtPr|sdtEndPr|permStart|permEnd|commentRangeStart|commentRangeEnd)$/.test(t)) L.push({ z: c });
      });
    } va(p); return L;
  }
  function docTexto(L) { return L.map(function (x) { return x.s != null ? x.s : '\u0000'; }).join(''); }
  /* separa cada marca en su propio pedazo */
  function docCorta(L) {
    var tx = docTexto(L), O = [], M = [], m; DOC_RE.lastIndex = 0; while ((m = DOC_RE.exec(tx))) M.push({ a: m.index, b: m.index + m[0].length, t: m[1], c: m[2], d: m[3] == null ? null : m[3].slice(1) });
    var a = 0, k = 0; L.forEach(function (x) {
      var n = x.s != null ? x.s.length : 1, b = a + n, i = a;
      if (x.s == null) { O.push(x); a = b; return; }
      while (i < b) { while (k < M.length && M[k].b <= i) k++; var q = M[k]; if (!q || q.a >= b) { O.push({ r: x.r, s: x.s.slice(i - a) }); i = b; } else if (q.a > i) { O.push({ r: x.r, s: x.s.slice(i - a, q.a - a) }); i = q.a; } else { if (!q.ya) { q.ya = 1; O.push({ r: x.r, m: q }); } i = Math.min(b, q.b); } }
      a = b;
    }); return O;
  }
  /* D: val(clave, lo que dice si falta, persona) · per(rol, mínimo) · si(cláusula) · firmas(texto) · antes: párrafos que van antes de la primera firma */
  function docArma(F, D) {
    var R = Object.assign({}, F), prim = true, doc = null;
    docxPartes(F).forEach(function (nom) {
      var x = xmlLee(F[nom]), hubo = false, esDoc = nom === 'word/document.xml';
      function nodo(t, a, H) { var e = x.createElementNS(WNS, 'w:' + t); Object.keys(a || {}).forEach(function (k) { e.setAttributeNS(WNS, 'w:' + k, a[k]); }); (H || []).forEach(function (h) { if (h) e.appendChild(h); }); return e; }
      function texto(s) { var t = nodo('t'); t.textContent = s; t.setAttributeNS(XSPN, 'xml:space', 'preserve'); return t; }
      function cierre(L, i, t) { var n = 0; for (var j = i; j < L.length; j++) if (L[j].m) { if (L[j].m.t === t) n++; else if (L[j].m.t === '/' && (t === '#' ? !L[j].m.c : L[j].m.c === '?' || L[j].m.c === '/?')) { n--; if (!n) return j; } } return -1; }
      function arma(L, per) {
        var O = [];
        function pon(x) { O.push(x); } function fin() { for (var i = O.length - 1; i >= 0; i--) { if (O[i].s) return O[i]; if (O[i].s == null) return {}; } return {}; }
        for (var i = 0; i < L.length; i++) {
          var q = L[i], m = q.m;
          if (!m) { if (q.s && fin().v && /^[\wÀ-ú(]/.test(q.s) && /[\wÀ-ú.)]$/.test(fin().s)) pon({ r: q.r, s: ' ' }); pon(q); continue; }
          if (m.t === '#') {
            var j = cierre(L, i, '#'); if (j < 0) continue; var k = m.c.match(/^(.*?)(?: (\d+))?$/), P = D.per(k[1], +k[2] || 1), C = L.slice(i + 1, j);
            P.forEach(function (y, n) { if (n) pon({ r: q.r && wHijo(q.r, 'b') ? q.r : q.r, s: n === P.length - 1 ? (P.length > 2 ? '; y ' : ' y ') : '; ' }); arma(C, y).forEach(pon); }); i = j; continue;
          }
          if (m.t === '?') { var h = cierre(L, i, '?'); if (h < 0) { if (!D.si(m.c)) return null; continue; } if (D.si(m.c)) (arma(L.slice(i + 1, h), per) || []).forEach(pon); i = h; continue; }
          if (m.t === '/') continue;
          var v = D.val(m.c, m.d || '', per, O.slice(-6).map(function (y) { return y.s || ''; }).join('').slice(-60)), fl = !v; if (fl) v = m.d == null ? '________________' : m.d; v = String(v);
          if (!fl && /[A-Za-zÀ-ú0-9°º.:,;]$/.test(fin().s || '') && /^[\wÀ-ú"“]/.test(v)) pon({ r: q.r, s: ' ' });
          v.split('\n').forEach(function (t, n) { if (n) pon({ r: q.r, n: nodo('br') }); pon({ r: q.r, s: t, v: !fl }); });
        } return O;
      }
      function vacio(p) { return p && p.localName === 'p' && !wHijos(p).some(function (c) { return c.localName !== 'pPr' && (c.textContent.trim() || c.getElementsByTagName('*').length > 3 && /drawing|pict|br/.test(new XMLSerializer().serializeToString(c))); }) && !(wHijo(p, 'pPr') && wHijo(wHijo(p, 'pPr'), 'sectPr')); }
      function otro(p, d) { p = p[d]; while (p && p.nodeType !== 1) p = p[d]; return p; }
      function firmas(p, spec) {
        var bod = p.parentNode, ant = otro(p, 'previousSibling'), sig, ref; while (vacio(ant)) { bod.removeChild(ant); ant = otro(p, 'previousSibling'); } while (vacio(sig = otro(p, 'nextSibling'))) bod.removeChild(sig);
        /* la letra de las firmas es la del párrafo de arriba */
        for (ref = ant; ref && !(ref.localName === 'p' && ref.textContent.trim()); ref = otro(ref, 'previousSibling')); var rr = ref ? docTrozos(ref).filter(function (y) { return y.s && y.s.trim(); })[0] : null, base = rr && rr.r;
        function let_(neg, sz) { var e = nodo('rPr'), f = base && wHijo(base, 'rFonts'), s = base && wHijo(base, 'sz'); if (f) e.appendChild(f.cloneNode(true)); if (neg) e.appendChild(nodo('b')); if (sz) { e.appendChild(nodo('sz', { val: sz })); e.appendChild(nodo('szCs', { val: sz })); } else if (s) e.appendChild(s.cloneNode(true)); return e; }
        function parr(t, o) { return nodo('p', null, [nodo('pPr', null, [o.kn ? nodo('keepNext') : null, nodo('keepLines'), o.bd ? nodo('pBdr', null, [nodo('top', { val: 'single', sz: '6', space: '4', color: '444444' })]) : null, nodo('spacing', { before: String(o.sb || 0), after: String(o.sa || 0), line: '240', lineRule: 'auto' }), nodo('ind', { left: String(o.il || 0), right: String(o.ir || 0), firstLine: '0' }), nodo('jc', { val: o.jc || 'center' })]), t ? nodo('r', null, [let_(o.b, o.sz), texto(t)]) : null]); }
        function clave(e) { for (; e && e.localName === 'p' && !vacio(e); e = null) { var pp = wHijo(e, 'pPr'); if (!pp) { pp = nodo('pPr'); e.insertBefore(pp, e.firstChild); } if (!wHijo(pp, 'keepNext')) { var ps = wHijo(pp, 'pStyle'); pp.insertBefore(nodo('keepNext'), ps ? ps.nextSibling : pp.firstChild); } else wHijo(pp, 'keepNext').removeAttributeNS(WNS, 'val'); } }
        var ri = ref && wHijo(wHijo(ref, 'pPr'), 'ind'), IL = +wVal(ri, 'left') || 0, IR = +wVal(ri, 'right') || 0; if (IL > 1200) IL = 0;
        if (prim) { (D.antes || []).forEach(function (t) { bod.insertBefore(parr(t, { jc: 'both', sz: '17', sb: 160, sa: 60, kn: 1, il: IL, ir: IR }), p); }); prim = false; } clave(ant);
        var sp = wTodos(x, 'sectPr').pop(), pg = wHijo(sp, 'pgSz'), mg = wHijo(sp, 'pgMar'), W = (+wVal(pg, 'w') || 11906) - (+wVal(mg, 'left') || 1440) - (+wVal(mg, 'right') || 1440) - IL - IR, filas = D.firmas(spec), nc = Math.max.apply(null, filas.map(function (f) { return f.length; }).concat([2])), c1 = Math.round(W * (nc > 2 ? .3 : .44)), c2 = Math.floor((W - nc * c1) / (nc - 1)), CO = []; for (var ic = 0; ic < nc; ic++) { if (ic) CO.push(c2); CO.push(c1); }
        function celda(w, f) { var H = !f ? [parr('', {})] : [parr(f.n || 'Firma', { bd: 1, sb: 1000, b: !!f.n, kn: 1 })].concat(f.l.map(function (t) { return parr(t, { sb: f.n ? 0 : 60 }); })); return nodo('tc', null, [nodo('tcPr', null, [nodo('tcW', { w: String(w), type: 'dxa' })])].concat(H)); }
        var tb = nodo('tbl', null, [nodo('tblPr', null, [nodo('tblW', { w: String(W), type: 'dxa' }), nodo('tblInd', { w: String(IL), type: 'dxa' }), nodo('tblLayout', { type: 'fixed' }), nodo('tblCellMar', null, [nodo('left', { w: '0', type: 'dxa' }), nodo('right', { w: '0', type: 'dxa' })])]), nodo('tblGrid', null, CO.map(function (w) { return nodo('gridCol', { w: String(w) }); }))].concat(filas.map(function (f) { return nodo('tr', null, [nodo('trPr', null, [nodo('cantSplit')])].concat(CO.map(function (w, i) { return celda(w, i % 2 ? null : f[i / 2]); }))); })));
        bod.insertBefore(tb, p); bod.insertBefore(parr('', { sz: '12' }), p); bod.removeChild(p);
      }
      wTodos(x, 'p').forEach(function (p) {
        if (p.textContent.indexOf('{{') < 0) return; var L = docTrozos(p), tx = docTexto(L), f = /\{\{\s*firmas\s+([^{}]*)\}\}/.exec(tx); hubo = true;
        if (f) { firmas(p, f[1].trim()); return; }
        var O = arma(docCorta(L), null); if (!O) { if (wHijo(p, 'pPr') && wHijo(wHijo(p, 'pPr'), 'sectPr')) O = []; else { p.parentNode.removeChild(p); return; } }
        wHijos(p).forEach(function (c) { if (!(c.localName === 'pPr' && c.namespaceURI === WNS)) p.removeChild(c); });
        for (var i = 0; i < O.length; i++) {
          var o = O[i]; if (o.z) { p.appendChild(o.z); continue; } if (o.s === '') continue;
          if (o.s != null) { var s = o.s; while (O[i + 1] && O[i + 1].s != null && (O[i + 1].r || null) === (o.r || null)) s += O[++i].s; p.appendChild(nodo('r', null, [o.r ? o.r.cloneNode(true) : null, texto(s)])); }
          else p.appendChild(nodo('r', null, [o.r ? o.r.cloneNode(true) : null, o.n.parentNode && o.n.ownerDocument === x ? o.n.cloneNode(true) : o.n]));
        }
      });
      if (hubo || esDoc) R[nom] = xmlHace(x); if (esDoc) doc = x;
    });
    R.doc = doc; return R;
  }
  /* los datos del modelo viajan adentro del Word, en «palabras clave»: si se baja, se corrige y se vuelve a subir, se lo reconoce */
  function docMeta(F) { try { var t = new TextDecoder().decode(F['docProps/core.xml']), m = /<cp:keywords>juntos:([\s\S]*?)<\/cp:keywords>/.exec(t); return m ? JSON.parse(new DOMParser().parseFromString('<a>' + m[1] + '</a>', 'application/xml').documentElement.textContent) : null; } catch (e) { return null; } }
  function xmlEsc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function docCore(tit, meta) { return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + xmlEsc(tit) + '</dc:title><dc:creator>Coldwell Banker Juntos</dc:creator>' + (meta ? '<cp:keywords>' + xmlEsc('juntos:' + JSON.stringify(meta)) + '</cp:keywords>' : '') + '<cp:lastModifiedBy>Coldwell Banker Juntos</cp:lastModifiedBy></cp:coreProperties>'; }
  function docZip(F, tit, meta) { var R = Object.assign({}, F); delete R.doc; delete R._scan; if (R['docProps/core.xml']) R['docProps/core.xml'] = docCore(tit, meta); return zipAprieta(R); }

  /* ----- el PDF: se dibuja el mismo Word, renglón por renglón. Alcanza para los modelos de la oficina: párrafos, numeración, tablas simples y membrete ----- */
  var LET = { J: { n: 'JuntosDoc', a: .952148, d: .268555, g: 0 }, H: { n: 'helvetica', a: .905273, d: .211914, g: .032715 }, T: { n: 'times', a: .891113, d: .216309, g: .04248 }, C: { n: 'courier', a: .83252, d: .300293, g: 0 } }, _letras = null;
  function letFam(f) { return /arial|helvet|liberation sans|verdana|tahoma|segoe|roboto|open sans/i.test(f) ? 'H' : /times|georgia|garamond|cambria|serif|book|palatino/i.test(f) && !/sans/i.test(f) ? 'T' : /courier|consol|mono/i.test(f) ? 'C' : 'J'; }
  function letTrae() { if (!_letras) { _letras = Promise.all(['n', 'b', 'i', 'bi'].map(function (k) { return fetch('letras/doc-' + k + '.ttf').then(function (r) { if (!r.ok) throw new Error('letra'); return r.arrayBuffer(); }).then(function (b) { var u = new Uint8Array(b), s = ''; for (var i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return [k, btoa(s)]; }); })); _letras.catch(function () { _letras = null; }); } return _letras; }
  function romano(n) { return [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']].reduce(function (s, p) { while (n >= p[0]) { s += p[1]; n -= p[0]; } return s; }, ''); }
  function numFmt(n, f) { return f === 'lowerLetter' ? String.fromCharCode(97 + (n - 1) % 26) : f === 'upperLetter' ? String.fromCharCode(65 + (n - 1) % 26) : f === 'lowerRoman' ? romano(n) : f === 'upperRoman' ? romano(n).toUpperCase() : f === 'none' ? '' : f === 'ordinal' ? n + 'º' : String(n); }

  async function docPdf(F, o) {
    o = o || {}; var JsPDF = await loadJsPDF(), L = await letTrae(), av = {}, TW = 20;
    function lee(n) { return F[n] ? xmlLee(F[n]) : null; }
    /* --- estilos --- */
    function rLee(n) {
      var r = {}; wHijos(n).forEach(function (c) {
        var t = c.localName, v = wVal(c); if (c.namespaceURI !== WNS) return;
        if (t === 'rFonts') { var f = c.getAttributeNS(WNS, 'ascii') || c.getAttributeNS(WNS, 'hAnsi'), th = c.getAttributeNS(WNS, 'asciiTheme') || c.getAttributeNS(WNS, 'hAnsiTheme'); if (th) r.f = tema[/major/.test(th) ? 'M' : 'm'] || 'Calibri'; else if (f) r.f = f; }
        else if (t === 'sz') r.sz = +v / 2; else if (t === 'b' || t === 'i' || t === 'caps' || t === 'smallCaps' || t === 'strike' || t === 'vanish') r[t] = wSi(c); else if (t === 'u') r.u = v !== 'none' && v !== ''; else if (t === 'color') r.col = v; else if (t === 'highlight') r.hl = v === 'none' ? '' : v; else if (t === 'vertAlign') r.va = v; else if (t === 'rStyle') r.st = v; else if (t === 'shd') r.shd = wVal(c, 'fill');
      }); return r;
    }
    function pLee(n) {
      var p = {}; wHijos(n).forEach(function (c) {
        var t = c.localName, v = wVal(c); if (c.namespaceURI !== WNS) return;
        if (t === 'jc') p.jc = v; else if (t === 'pStyle') p.st = v; else if (t === 'keepNext') p.kn = wSi(c); else if (t === 'keepLines') p.kl = wSi(c); else if (t === 'pageBreakBefore') p.pb = wSi(c); else if (t === 'widowControl') p.wc = wSi(c); else if (t === 'contextualSpacing') p.ctx = wSi(c);
        else if (t === 'spacing') { var b = wVal(c, 'before'), a = wVal(c, 'after'), l = wVal(c, 'line'); if (b !== '') p.sb = +b / TW; if (a !== '') p.sa = +a / TW; if (/^(1|true|on)$/.test(wVal(c, 'beforeAutospacing'))) p.sb = 14; if (/^(1|true|on)$/.test(wVal(c, 'afterAutospacing'))) p.sa = 14; if (l !== '') { p.ln = +l; p.lr = wVal(c, 'lineRule') || 'auto'; } }
        else if (t === 'ind') { var il = wVal(c, 'left') || wVal(c, 'start'), ir = wVal(c, 'right') || wVal(c, 'end'), fl = wVal(c, 'firstLine'), hg = wVal(c, 'hanging'); if (il !== '') p.il = +il / TW; if (ir !== '') p.ir = +ir / TW; if (hg !== '') p.fi = -hg / TW; else if (fl !== '') p.fi = +fl / TW; }
        else if (t === 'numPr') { p.nu = { id: wVal(wHijo(c, 'numId')), lv: +wVal(wHijo(c, 'ilvl')) || 0 }; }
        else if (t === 'tabs') p.tabs = wHijos(c, 'tab').map(function (q) { return { x: +wVal(q, 'pos') / TW, t: wVal(q) }; });
        else if (t === 'pBdr') { p.bd = {}; wHijos(c).forEach(function (q) { var k = wVal(q); if (k && k !== 'nil' && k !== 'none' && q.localName !== 'between') p.bd[q.localName] = { w: (+wVal(q, 'sz') || 4) / 8, s: +wVal(q, 'space') || 0, c: wVal(q, 'color') }; }); }
      }); return p;
    }
    function une() { var r = {}; for (var i = 0; i < arguments.length; i++) { var a = arguments[i]; for (var k in a) if (a[k] !== undefined) r[k] = a[k]; } return r; }
    var tema = { M: '', m: '' }; (function () { var k = Object.keys(F).filter(function (n) { return /^word\/theme\/theme\d*\.xml$/.test(n); })[0], x = k && lee(k); if (!x) return; [['majorFont', 'M'], ['minorFont', 'm']].forEach(function (q) { var e = x.getElementsByTagNameNS(DIBN, q[0])[0], l = e && e.getElementsByTagNameNS(DIBN, 'latin')[0]; if (l) tema[q[1]] = l.getAttribute('typeface') || ''; }); })();
    var EST = {}, BP = {}, BR = { sz: 10, f: 'Times New Roman' }, NORM = ''; (function () {
      var x = lee('word/styles.xml'); if (!x) return; var dd = wTodos(x, 'docDefaults')[0]; if (dd) { var a = wHijo(wHijo(dd, 'rPrDefault'), 'rPr'), b = wHijo(wHijo(dd, 'pPrDefault'), 'pPr'); if (a) BR = une(BR, rLee(a)); if (b) BP = pLee(b); }
      wTodos(x, 'style').forEach(function (s) { var id = wVal(s, 'styleId'); EST[id] = { b: wVal(wHijo(s, 'basedOn')), p: pLee(wHijo(s, 'pPr')), r: rLee(wHijo(s, 'rPr')) }; if (wVal(s, 'type') === 'paragraph' && /^(1|true|on)$/.test(wVal(s, 'default'))) NORM = id; });
    })();
    function estilo(id, k) { var C = [], n = 0; while (id && EST[id] && n++ < 12) { C.unshift(EST[id][k]); id = EST[id].b; } return une.apply(null, C); }
    /* --- numeración --- */
    var ABS = {}, NUM = {}, CNT = {}; (function () {
      var x = lee('word/numbering.xml'); if (!x) return; function niv(l) { return { s: +(wVal(wHijo(l, 'start')) || 1), f: wVal(wHijo(l, 'numFmt')), t: wVal(wHijo(l, 'lvlText')), su: wVal(wHijo(l, 'suff')) || 'tab', p: pLee(wHijo(l, 'pPr')), r: rLee(wHijo(l, 'rPr')), j: wVal(wHijo(l, 'lvlJc')) }; }
      wTodos(x, 'abstractNum').forEach(function (a) { var o = {}; wHijos(a, 'lvl').forEach(function (l) { o[+wVal(l, 'ilvl')] = niv(l); }); ABS[wVal(a, 'abstractNumId')] = o; });
      wTodos(x, 'num').forEach(function (n) { var o = { a: wVal(wHijo(n, 'abstractNumId')), v: {}, s: {} }; wHijos(n, 'lvlOverride').forEach(function (l) { var i = +wVal(l, 'ilvl'), q = wHijo(l, 'lvl'), s = wHijo(l, 'startOverride'); if (q) o.v[i] = niv(q); if (s) o.s[i] = +wVal(s); }); NUM[wVal(n, 'numId')] = o; });
    })();
    function numera(nu) {
      var n = NUM[nu.id]; if (!n || !ABS[n.a]) return null; var A = ABS[n.a], niv = function (i) { return n.v[i] || A[i] || { s: 1, f: 'decimal', t: '', p: {}, r: {} }; }, C = CNT[n.a] = CNT[n.a] || {}, l = niv(nu.lv);
      if (n.s[nu.lv] != null && !n.ya) { C[nu.lv] = null; l = une(l, { s: n.s[nu.lv] }); } n.ya = true; C[nu.lv] = C[nu.lv] == null ? l.s : C[nu.lv] + 1; for (var i = nu.lv + 1; i < 9; i++) delete C[i];
      var tx = l.f === 'bullet' ? '•' : l.t.replace(/%(\d)/g, function (_, d) { var q = niv(d - 1); return numFmt(C[d - 1] == null ? q.s : C[d - 1], q.f); }); return { t: tx, l: l };
    }
    /* --- hoja --- */
    var x = F.doc || lee('word/document.xml'), body = x.getElementsByTagNameNS(WNS, 'body')[0], sp = wHijo(body, 'sectPr') || wTodos(body, 'sectPr').pop(), pg = wHijo(sp, 'pgSz'), mg = wHijo(sp, 'pgMar');
    function mm(a, d) { var v = wVal(mg, a); return v === '' ? d : Math.abs(+v) / TW; }
    var PW = (+wVal(pg, 'w') || 11906) / TW, PH = (+wVal(pg, 'h') || 16838) / TW, ML = mm('left', 72) + mm('gutter', 0), MR = mm('right', 72), MT = mm('top', 72), MB = mm('bottom', 72), HD = mm('header', 36), FD = mm('footer', 36), CW = PW - ML - MR;
    var doc = new JsPDF({ unit: 'pt', format: [PW, PH], orientation: PW > PH ? 'landscape' : 'portrait', compress: true }); L.forEach(function (q) { var a = 'doc-' + q[0] + '.ttf'; doc.addFileToVFS(a, q[1]); doc.addFont(a, 'JuntosDoc', { n: 'normal', b: 'bold', i: 'italic', bi: 'bolditalic' }[q[0]]); });
    /* --- lo que cambia según con qué Word se hizo: desde 2013, un renglón justificado puede apretar un poco los espacios para que entre una palabra más --- */
    var AJ = lee('word/settings.xml'), cmp = AJ ? wTodos(AJ, 'compatSetting').filter(function (e) { return wVal(e, 'name') === 'compatibilityMode'; })[0] : null, APR = cmp && +wVal(cmp) >= 15 ? (o.apr == null ? .25 : o.apr) : 0, SUMA = !!(AJ && wTodos(AJ, 'doNotUseHTMLParagraphAutoSpacing').length), TAB = AJ && wTodos(AJ, 'defaultTabStop')[0] ? +wVal(wTodos(AJ, 'defaultTabStop')[0]) / TW || 36 : 36;
    /* --- medir --- */
    var MED = {}; function est(s) { return s.b && s.i ? 'bolditalic' : s.b ? 'bold' : s.i ? 'italic' : 'normal'; }
    function ancho(s, st) { var k = st.k + est(st)[0] + (st.i ? 'i' : ''), c = MED[k] = MED[k] || {}, w = c['$' + s]; if (w == null) { doc.setFont(LET[st.k].n, est(st)); w = c['$' + s] = doc.getStringUnitWidth(s, { fontSize: 1, doKerning: false }); } return w * st.sz; }
    var CP = { '\u2010': '-', '\u2011': '-', '\u2212': '-', '\uf0b7': '•', '\uf0a7': '•', '\u25cf': '•', '\u2002': ' ', '\u2003': ' ', '\u2009': ' ', '\u200b': '', '\ufeff': '', '\u2032': "'", '\u2033': '"', '\u2192': '-', '\u00ad': '' };
    function limpia(s) { return s.replace(/[\u2010\u2011\u2212\uf0b7\uf0a7\u25cf\u2002\u2003\u2009\u200b\ufeff\u2032\u2033\u2192\u00ad]/g, function (c) { return CP[c]; }).replace(/[^\u0020-\u017f\u2013-\u2026\u2030\u2039\u203a\u20ac\u2116\u2122]/g, function (c) { var d = c.normalize('NFKD').replace(/[^\u0020-\u00ff]/g, ''); return d || ''; }); }
    function forma(base, r) { var s = une(base, r.st ? estilo(r.st, 'r') : {}, r), k = letFam(s.f || ''), sz = s.sz || 10; if (s.va === 'superscript' || s.va === 'subscript') { s.up = s.va === 'superscript' ? sz * .33 : -sz * .14; sz *= .62; } return { k: k, sz: sz, b: !!s.b, i: !!s.i, u: !!s.u, t: !!s.strike, col: s.col && !/auto|windowText/i.test(s.col) ? s.col : '', hl: s.hl || (s.shd && !/^(auto|ffffff)$/i.test(s.shd) ? '#' + s.shd : ''), up: s.up || 0, may: !!s.caps || !!s.smallCaps, no: !!s.vanish }; }
    /* --- imágenes --- */
    var RELS = {}; function rel(parte, id) { if (!RELS[parte]) { RELS[parte] = {}; var n = parte.replace(/([^\/]+)$/, '_rels/$1.rels'), q = lee(n); if (q) Array.prototype.forEach.call(q.getElementsByTagName('Relationship'), function (r) { RELS[parte][r.getAttribute('Id')] = r.getAttribute('Target'); }); } return RELS[parte][id]; }
    function imgDe(n, parte) {
      var a = n.getElementsByTagNameNS(DIBN, 'blip')[0], ex = Array.prototype.filter.call(n.getElementsByTagName('*'), function (e) { return e.localName === 'extent'; })[0]; if (!a || !ex) { av['un dibujo'] = 1; return null; }
      var t = rel(parte, a.getAttributeNS(RELN, 'embed')), b = t && F['word/' + t.replace(/^\/?(word\/)?/, '')], tipo = /\.jpe?g$/i.test(t || '') ? 'JPEG' : /\.png$/i.test(t || '') ? 'PNG' : ''; if (!b || !tipo) { av['una imagen'] = 1; return null; }
      var an = n.localName === 'anchor' ? n : Array.prototype.filter.call(n.getElementsByTagName('*'), function (e) { return e.localName === 'anchor'; })[0], im = { b: b, k: t, t: tipo, w: +ex.getAttribute('cx') / 12700, h: +ex.getAttribute('cy') / 12700 };
      if (an) { im.an = {}; ['H', 'V'].forEach(function (d) { var e = wHijosL(an, 'position' + d)[0]; if (!e) return; var of = wHijosL(e, 'posOffset')[0], al = wHijosL(e, 'align')[0]; im.an[d] = { r: e.getAttribute('relativeFrom'), o: of ? +of.textContent / 12700 : 0, a: al ? al.textContent : '' }; }); } return im;
    }
    function wHijosL(n, t) { var R = []; for (var c = n.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && c.localName === t) R.push(c); return R; }
    /* --- un párrafo: sus renglones --- */
    function parr(p, parte, W) {
      var pp = pLee(wHijo(p, 'pPr')), ps = pp.st && EST[pp.st] ? pp.st : NORM, ep = estilo(ps, 'p'), nu = pp.nu || ep.nu, num = nu && nu.id !== '0' && nu.id !== '' ? numera(nu) : null, P = une(BP, ep, num ? num.l.p : {}, pp), base = une(BR, estilo(ps, 'r')), A = [], fl = [], il = P.il || 0, ir = P.ir || 0, fi = P.fi || 0;
      var mk = wHijo(wHijo(p, 'pPr'), 'rPr'), marca = forma(base, mk ? rLee(mk) : {});
      docTrozos(p).forEach(function (q) {
        var st = forma(base, q.r ? rLee(q.r) : {}); if (st.no) return;
        if (q.s != null) { var s = limpia(q.s); if (st.may) s = s.toUpperCase(); (s.match(/ +|-{4,}|[^ -]*-+(?=[^ -])|[^ ]+/g) || []).forEach(function (t) { if (t[0] === ' ') A.push({ t: 'e', s: t, st: st, w: ancho(t, st) }); else if (/^-{4,}$/.test(t)) t.split('').forEach(function (c) { A.push({ t: 'p', s: c, st: st, w: ancho(c, st), c: 1 }); }); else { var u = A[A.length - 1]; A.push({ t: 'p', s: t, st: st, w: ancho(t, st), j: u && u.t === 'p' && !u.c && !/-$/.test(u.s) }); } }); return; }
        var n = q.n || q.z, t = n.localName; if (t === 'tab') A.push({ t: 't', st: st }); else if (t === 'br' || t === 'cr') A.push({ t: wVal(n, 'type') === 'page' ? 'g' : 'l', st: st }); else if (t === 'noBreakHyphen') A.push({ t: 'p', s: '-', st: st, w: ancho('-', st), j: 1, c: 1 });
        else if (t === 'drawing' || t === 'AlternateContent' || t === 'pict') { var D = t === 'drawing' ? n : Array.prototype.filter.call(n.getElementsByTagName('*'), function (e) { return e.localName === 'drawing'; })[0], im = D ? imgDe(D, parte) : (av['un dibujo'] = 1, null); if (im) { if (im.an) fl.push(im); else A.push({ t: 'i', im: im, w: im.w, st: st }); } }
        else if (t === 'fldChar' || t === 'instrText') av['un campo automático'] = 1;
      });
      /* las palabras partidas en varias letras (mitad negrita) no se cortan */
      var G = []; A.forEach(function (a) { var u = G[G.length - 1]; if (a.t === 'p' && a.j && u && u.t === 'p') { u.P.push(a); u.w += a.w; } else G.push(a.t === 'p' ? { t: 'p', P: [a], w: a.w } : a); });
      while (G.length > 1 && (/^[et]$/.test(G[G.length - 1].t) || (G[G.length - 1].t === 'p' && /^\u00a0+$/.test(G[G.length - 1].P.map(function (q) { return q.s; }).join(''))))) G.pop();
      var jus = P.jc === 'both' || P.jc === 'distribute', LN = [], x0 = il + fi, X = x0, cur = [], tope = W - ir, lab = null, tabs = (P.tabs || []).filter(function (t) { return t.t !== 'clear'; });
      function proxTab(x) { var T = tabs.filter(function (t) { return t.x > x + .5; }).sort(function (a, b) { return a.x - b.x; })[0]; if (fi < 0 && x < il - .5 && (!T || T.x > il)) return { x: il, t: 'left' }; return T || { x: (Math.floor((x + .5) / TAB) + 1) * TAB, t: 'left' }; }
      if (num && num.t) { var ls = forma(base, une(mk ? rLee(mk) : {}, num.l.r)), lw = ancho(num.t, ls); if (num.l.j === 'right') { lab = { s: num.t, st: ls, x: x0 - lw }; X = x0; } else { lab = { s: num.t, st: ls, x: x0 }; X = x0 + lw; } X = num.l.su === 'space' ? X + ancho(' ', ls) : num.l.su === 'nothing' ? X : proxTab(X).x; }
      var ini = X;
      function cierra(ult) { while (cur.length && cur[cur.length - 1].t === 'e') cur.pop(); LN.push({ I: cur, x: ini, ult: ult, lab: lab }); lab = null; cur = []; ini = X = il; }
      function parte_(g) { /* más larga que el renglón: se corta donde entra */ g.P.forEach(function (a) { var r = a.s; while (r) { var n = r.length; while (n > 1 && X + ancho(r.slice(0, n), a.st) > tope + .1) n--; if (n === 1 && cur.length && X + ancho(r[0], a.st) > tope + .1) { cierra(false); continue; } var s = r.slice(0, n), w = ancho(s, a.st); cur.push({ t: 'p', P: [{ s: s, st: a.st, w: w }], w: w }); X += w; r = r.slice(n); if (r) cierra(false); } }); }
      G.forEach(function (g) {
        if (g.t === 'e') { cur.push(g); X += g.w; return; }
        if (g.t === 'l' || g.t === 'g') { cur.push({ t: 'z', st: g.st, w: 0 }); cierra(true); if (g.t === 'g') LN[LN.length - 1].sal = 1; return; }
        if (g.t === 't') { var T = proxTab(X), w = Math.max(0, T.x - X); if (T.x > tope && cur.length) { cierra(false); T = proxTab(X); w = T.x - X; } cur.push({ t: 't', w: w, al: T.t, st: g.st }); X += w; return; }
        if (X + g.w > tope + .1 && cur.some(function (c) { return c.t !== 'e'; }) && !(jus && APR && X + g.w - tope <= APR * cur.reduce(function (s, c) { return s + (c.t === 'e' ? c.w : 0); }, 0))) cierra(false);
        if (g.t === 'p' && ini + g.w > tope + .1 && g.w > tope - il) { parte_(g); return; }
        cur.push(g); X += g.w;
      }); cierra(true);
      LN.forEach(function (l) {
        var a = 0, d = 0, S = l.I.filter(function (i) { return i.t !== 'z' || l.I.length === 1; }).reduce(function (s, i) { return s.concat(i.t === 'p' ? i.P.map(function (q) { return q.st; }) : i.t === 'i' ? [{ im: i.im.h }] : [i.st]); }, l.lab ? [l.lab.st] : []); if (!S.length) S = [marca];
        S.forEach(function (s) { if (s.im) { a = Math.max(a, s.im); return; } var f = LET[s.k], z = s.up ? s.sz / .62 : s.sz; a = Math.max(a, f.a * z); d = Math.max(d, (f.d + f.g) * z); }); var h = a + d;
        if (P.ln) { if (P.lr === 'exact') { h = P.ln / TW; a = h - d; } else if (P.lr === 'atLeast') { if (P.ln / TW > h) { a += P.ln / TW - h; h = P.ln / TW; } } else { var q = h * P.ln / 240; a += q - h; h = q; } } l.a = a; l.h = h;
      });
      return { t: 'p', L: LN, P: P, W: W, fl: fl, est: ps, sb: P.sb || 0, sa: P.sa || 0, vac: !p.textContent.trim() };
    }
    /* --- dibujar --- */
    var HOJAS = [], ops = null, y = 0, TOPE = PH - MB, ARR = MT, HL = { yellow: '#ffff00', green: '#00ff00', cyan: '#00ffff', magenta: '#ff00ff', red: '#ff0000', blue: '#0000ff', lightGray: '#c0c0c0', darkYellow: '#808000' };
    function dibRenglon(O, l, B, X0, Y) {
      var P = B.P, tope = B.W - (P.ir || 0), I = l.I.slice(), w = I.reduce(function (s, i) { return s + i.w; }, 0), libre = tope - l.x - w, x = l.x, ut = I.map(function (i) { return i.t; }).lastIndexOf('t'), n = I.filter(function (i, k) { return i.t === 'e' && k > ut; }).length, ex = 0, jc = P.jc || 'left', by = Y + l.a;
      if (l.lab) O.push({ k: 't', s: l.lab.s, st: l.lab.st, x: X0 + l.lab.x, y: by });
      if ((jc === 'both' || jc === 'distribute') && n && (libre < 0 || !l.ult)) ex = libre / n; else if (ut < 0 && jc === 'center') x += libre / 2; else if (ut < 0 && (jc === 'right' || jc === 'end')) x += libre;
      I.forEach(function (i, k) {
        if (i.t === 't' && (i.al === 'right' || i.al === 'center')) { var r = 0; for (var j = k + 1; j < I.length && I[j].t !== 't'; j++) r += I[j].w; i = { t: 't', w: Math.max(0, i.w - (i.al === 'right' ? r : r / 2)), st: i.st }; }
        if (i.t === 'p') i.P.forEach(function (q) { O.push({ k: 't', s: q.s, st: q.st, x: X0 + x, y: by, w: q.w }); x += q.w; });
        else if (i.t === 'i') { O.push({ k: 'i', im: i.im, x: X0 + x, y: by - i.im.h }); x += i.w; }
        else { var g = i.w + (i.t === 'e' && k > ut ? ex : 0); if (g && i.st && (i.st.u || i.st.hl)) O.push({ k: 'g', st: i.st, x: X0 + x, y: by, w: g }); if (i.t === 'e' && O.length && O[O.length - 1].k === 't') O[O.length - 1].e = 1; x += g; }
      });
    }
    function dibAnclas(O, B, X0, Y) { B.fl.forEach(function (im) { var h = im.an.H || { r: 'column', o: 0 }, v = im.an.V || { r: 'paragraph', o: 0 }, bx = h.r === 'page' ? [0, PW] : h.r === 'margin' ? [ML, CW] : h.r === 'leftMargin' ? [0, ML] : h.r === 'rightMargin' ? [PW - MR, MR] : [X0, B.W], by = v.r === 'page' ? [0, PH] : v.r === 'margin' ? [MT, PH - MT - MB] : v.r === 'topMargin' ? [0, MT] : v.r === 'bottomMargin' ? [PH - MB, MB] : [Y, 0]; O.push({ k: 'i', im: im, x: h.a === 'center' ? bx[0] + (bx[1] - im.w) / 2 : h.a === 'right' ? bx[0] + bx[1] - im.w : bx[0] + h.o, y: v.a === 'center' ? by[0] + (by[1] - im.h) / 2 : v.a === 'bottom' ? by[0] + by[1] - im.h : by[0] + v.o, f: 1 }); }); }
    function dibBordes(O, B, X0, y1, y2) { var b = B.P.bd; if (!b) return; var a = X0 + (B.P.il || 0) + Math.min(0, B.P.fi || 0), z = X0 + B.W - (B.P.ir || 0); if (b.top) O.push({ k: 'l', x: a, y: y1 - b.top.s, x2: z, y2: y1 - b.top.s, w: b.top.w, c: b.top.c }); if (b.bottom) O.push({ k: 'l', x: a, y: y2 + b.bottom.s, x2: z, y2: y2 + b.bottom.s, w: b.bottom.w, c: b.bottom.c }); if (b.left) O.push({ k: 'l', x: a - b.left.s, y: y1, x2: a - b.left.s, y2: y2, w: b.left.w, c: b.left.c }); if (b.right) O.push({ k: 'l', x: z + b.right.s, y: y1, x2: z + b.right.s, y2: y2, w: b.right.w, c: b.right.c }); }
    /* el espacio entre dos párrafos es el mayor de los dos, salvo que el Word pida sumarlos. Devuelve lo que falta agregar después del anterior */
    function entre(a, b, sb) { return !a ? sb : b.P.ctx && a.est === b.est ? (a.P.ctx ? -a.sa : 0) : SUMA ? sb : Math.max(0, sb - a.sa); }
    /* un grupo de párrafos seguidos, en un lugar fijo: celdas, encabezado y pie. Devuelve el alto */
    function fijo(O, Bs, X0, Y) { var y0 = Y, ant = null; Bs.forEach(function (B) { if (B.t === 'x') { Y += dibTabla(O, B, X0, Y); ant = null; return; } Y += entre(ant, B, B.sb); var y1 = Y; dibAnclas(O, B, X0, Y); B.L.forEach(function (l) { dibRenglon(O, l, B, X0, Y); Y += l.h; }); dibBordes(O, B, X0, y1, Y); Y += B.sa; ant = B; }); return Y - y0; }
    /* --- tablas --- */
    function bord(n) { var o = {}; wHijos(n).forEach(function (q) { var v = wVal(q); if (v) o[q.localName] = v === 'nil' || v === 'none' ? null : { w: (+wVal(q, 'sz') || 4) / 8, c: wVal(q, 'color') }; }); return o; }
    function tabla(t, parte, W) {
      var tp = wHijo(t, 'tblPr'), G = wHijos(wHijo(t, 'tblGrid'), 'gridCol').map(function (g) { return +wVal(g, 'w') / TW; }), tw = wHijo(tp, 'tblW'), cm = wHijo(tp, 'tblCellMar'), se = wVal(wHijo(tp, 'tblStyle')), bt = une(bord(estTb(se)), bord(wHijo(tp, 'tblBorders'))), jc = wVal(wHijo(tp, 'jc')), ti = wHijo(tp, 'tblInd');
      function mar(c, k, d) { var e = c && (wHijo(c, k) || wHijo(c, k === 'left' ? 'start' : k === 'right' ? 'end' : k)); return e ? +wVal(e, 'w') / TW : d; } var cl = mar(cm, 'left', 5.4), cr = mar(cm, 'right', 5.4), ct = mar(cm, 'top', 0), cb = mar(cm, 'bottom', 0), FI = [];
      var sum = G.reduce(function (a, b) { return a + b; }, 0) || W; if (tw && wVal(tw, 'type') === 'pct') { var des = W * +wVal(tw, 'w') / 5000; G = G.map(function (g) { return g * des / sum; }); sum = des; } if (!G.length) { var nc = wHijos(wHijo(t, 'tr'), 'tc').length || 1; for (var i = 0; i < nc; i++) G.push(W / nc); sum = W; }
      wHijos(t, 'tr').forEach(function (r) {
        var k = 0, C = wHijos(r, 'tc').map(function (c) { var q = wHijo(c, 'tcPr'), gs = +wVal(wHijo(q, 'gridSpan')) || 1, w = 0; for (var i = 0; i < gs; i++) w += G[k + i] || 0; var x = G.slice(0, k).reduce(function (a, b) { return a + b; }, 0); k += gs; var cmm = wHijo(q, 'tcMar'), sh = wHijo(q, 'shd'), f = sh ? wVal(sh, 'fill') : '', o = { x: x, w: w, l: mar(cmm, 'left', cl), r: mar(cmm, 'right', cr), t: mar(cmm, 'top', ct), b: mar(cmm, 'bottom', cb), bo: bord(wHijo(q, 'tcBorders')), f: f && !/^(auto|ffffff)$/i.test(f) ? f : '', va: wVal(wHijo(q, 'vAlign')) }; if (wHijo(q, 'vMerge') && wVal(wHijo(q, 'vMerge')) !== 'restart') o.B = []; else o.B = bloques(c, parte, Math.max(10, w - o.l - o.r)); o.h = fijo([], o.B, 0, 0) + o.t + o.b; return o; });
        var hh = wHijo(wHijo(r, 'trPr'), 'trHeight'), al = C.reduce(function (m, c) { return Math.max(m, c.h); }, 0); if (hh) al = wVal(hh, 'hRule') === 'exact' ? +wVal(hh) / TW : Math.max(al, +wVal(hh) / TW); FI.push({ C: C, h: al });
      }); return { t: 'x', F: FI, w: sum, x: jc === 'center' ? (W - sum) / 2 : jc === 'right' ? W - sum : ti ? +wVal(ti, 'w') / TW : -cl, bt: bt };
    }
    function estTb(id) { if (!id) return null; var x = lee('word/styles.xml'), s = x && wTodos(x, 'style').filter(function (e) { return wVal(e, 'styleId') === id; })[0]; return s ? wHijo(wHijo(s, 'tblPr'), 'tblBorders') : null; }
    function dibFila(O, T, i, X0, Y) {
      var f = T.F[i], n = T.F.length; f.C.forEach(function (c, j) {
        var a = X0 + T.x + c.x, z = a + c.w, b = Y + f.h; if (c.f) O.push({ k: 'r', x: a, y: Y, w: c.w, h: f.h, c: c.f }); fijo(O, c.B, a + c.l, Y + c.t + (c.va === 'center' ? (f.h - c.h) / 2 : c.va === 'bottom' ? f.h - c.h : 0));
        function lin(k, k2, x1, y1, x2, y2) { var q = c.bo[k] !== undefined ? c.bo[k] : T.bt[k2]; if (q) O.push({ k: 'l', x: x1, y: y1, x2: x2, y2: y2, w: q.w, c: q.c }); } lin('top', i ? 'insideH' : 'top', a, Y, z, Y); lin('bottom', i === n - 1 ? 'bottom' : 'insideH', a, b, z, b); lin('left', j ? 'insideV' : 'left', a, Y, a, b); lin('right', j === f.C.length - 1 ? 'right' : 'insideV', z, Y, z, b);
      });
    }
    function dibTabla(O, T, X0, Y) { var h = 0; T.F.forEach(function (f, i) { dibFila(O, T, i, X0, Y + h); h += f.h; }); return h; }
    function bloques(n, parte, W) { var R = []; wHijos(n).forEach(function (c) { if (c.namespaceURI !== WNS) return; if (c.localName === 'p') R.push(parr(c, parte, W)); else if (c.localName === 'tbl') R.push(tabla(c, parte, W)); else if (c.localName === 'sdt') R = R.concat(bloques(wHijo(c, 'sdtContent'), parte, W)); }); return R; }
    /* --- membrete --- */
    function parteRef(t) { var r = wHijos(sp, t).filter(function (e) { return (wVal(e, 'type') || 'default') === 'default'; })[0], q = r && rel('word/document.xml', r.getAttributeNS(RELN, 'id')); return q ? 'word/' + q.replace(/^\/?(word\/)?/, '') : ''; }
    var ENC = [], cab = parteRef('headerReference'), pie = parteRef('footerReference'), CNT0 = CNT;
    if (cab && F[cab]) { var hx = lee(cab), hb = bloques(hx.documentElement, cab, CW), hh = fijo(ENC, hb, ML, HD); if (HD + hh > MT) ARR = HD + hh; }
    if (pie && F[pie]) { var px = lee(pie), pb = bloques(px.documentElement, pie, CW), ph = fijo([], pb, 0, 0), py = PH - FD - ph; fijo(ENC, pb, ML, py); if (py < TOPE) TOPE = py; }
    CNT = {}; Object.keys(NUM).forEach(function (k) { delete NUM[k].ya; });
    /* --- el texto, hoja por hoja --- */
    function hoja() { ops = []; HOJAS.push(ops); y = ARR; } hoja();
    var BL = bloques(body, 'word/document.xml', CW), ant = null;
    function alto(B) { return B.t === 'x' ? B.F.reduce(function (s, f) { return s + f.h; }, 0) : B.sb + B.L.reduce(function (s, l) { return s + l.h; }, 0) + B.sa; }
    function primero(B) { if (B.t === 'x') return B.F.length ? B.F[0].h : 0; var n = B.P.kl ? B.L.length : B.P.wc === false ? 1 : Math.min(2, B.L.length); if (B.L.length === 3 && B.P.wc !== false) n = 3; return B.sb + B.L.slice(0, n).reduce(function (s, l) { return s + l.h; }, 0); }
    while (BL.length && BL[BL.length - 1].t === 'p' && BL[BL.length - 1].vac && !BL[BL.length - 1].fl.length) BL.pop();
    BL.forEach(function (B, bi) {
      if (B.t === 'x') { B.F.forEach(function (f, i) { if (y + f.h > TOPE + .5 && y > ARR + 1) hoja(); dibFila(ops, B, i, ML, y); y += f.h; }); ant = null; return; }
      if (B.P.pb && y > ARR) hoja(); if (B.vac && B.L.some(function (l) { return l.sal; }) && HOJAS.length > 1 && !ops.length) { ant = null; return; }
      if (B.P.kn) { var h = alto(B), j = bi + 1; while (BL[j] && BL[j].t === 'p' && BL[j].P.kn) h += alto(BL[j++]); if (BL[j]) h += primero(BL[j]); if (y + h > TOPE + .5 && y > ARR + 1 && h < TOPE - ARR) hoja(); }
      var arriba = y <= ARR + .1 && HOJAS.length > 1, sb = arriba ? 0 : entre(ant, B, B.sb), LN = B.L, k = 0, wc = B.P.wc !== false, y1;
      if (!arriba && y + Math.max(0, sb) + (B.vac ? 0 : primero(B) - B.sb) > TOPE + .5) { if (B.vac) { ant = B; return; } hoja(); sb = 0; } else if (B.P.kl && y + sb + alto(B) - B.sb - B.sa > TOPE + .5 && alto(B) < TOPE - ARR) { hoja(); sb = 0; }
      y += sb; y1 = y; dibAnclas(ops, B, ML, y);
      while (k < LN.length) {
        var e = k, yy = y; while (e < LN.length && yy + LN[e].h <= TOPE + .5) { yy += LN[e].h; e++; if (LN[e - 1].sal) break; }
        if (e === k) { if (y <= ARR + .1) e = k + 1; else { hoja(); y1 = y; continue; } }
        if (wc && e < LN.length && !LN[e - 1].sal) { if (LN.length - e === 1 && e - k > 2) e--; else if (e - k === 1 && k === 0 && LN.length > 1 && y > ARR + 1) { hoja(); y1 = y; continue; } }
        for (; k < e; k++) { dibRenglon(ops, LN[k], B, ML, y); y += LN[k].h; }
        if (k < LN.length || LN[k - 1].sal) { dibBordes(ops, B, ML, y1, y); hoja(); y1 = y; if (k >= LN.length) y1 = null; }
      } if (y1 != null) dibBordes(ops, B, ML, y1, y); y += B.sa; ant = B;
    });
    /* --- al PDF --- */
    function color(c, f) { c = String(c || '').replace('#', ''); if (!/^[0-9a-f]{6}$/i.test(c)) c = '000000'; doc[f](parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)); }
    function pinta(O) {
      O.filter(function (q) { return q.k === 'i'; }).forEach(function (q) { try { doc.addImage(q.im.b, q.im.t, q.x, q.y, q.im.w, q.im.h, q.im.k, 'FAST'); } catch (e) { av['una imagen'] = 1; } });
      O.forEach(function (q) { if (q.k === 'r') { color(q.c, 'setFillColor'); doc.rect(q.x, q.y, q.w, q.h, 'F'); } else if ((q.k === 't' || q.k === 'g') && q.st.hl) { var f = LET[q.st.k]; color(HL[q.st.hl] || q.st.hl, 'setFillColor'); doc.rect(q.x, q.y - f.a * q.st.sz, q.w || ancho(q.s, q.st), (f.a + f.d) * q.st.sz, 'F'); } });
      O.forEach(function (q) {
        if (q.k === 'l') { color(q.c, 'setDrawColor'); doc.setLineWidth(q.w); doc.line(q.x, q.y, q.x2, q.y2); return; }
        if (q.k !== 't' && q.k !== 'g') return; var s = q.st, w = q.w || (q.s ? ancho(q.s, s) : 0);
        if (q.k === 't') { doc.setFont(LET[s.k].n, est(s)); doc.setFontSize(s.sz); color(s.col, 'setTextColor'); doc.text(q.s + (q.e ? ' ' : ''), q.x, q.y - s.up); }
        if (s.u || s.t) { color(s.col, 'setDrawColor'); doc.setLineWidth(Math.max(.4, s.sz * .05)); if (s.u) doc.line(q.x, q.y + s.sz * .11, q.x + w, q.y + s.sz * .11); if (s.t) doc.line(q.x, q.y - s.sz * .25, q.x + w, q.y - s.sz * .25); }
      });
    }
    var im = ENC.filter(function (q) { return q.k === 'i' && q.y > PH / 2; }).map(function (q) { return q.y; }).sort(function (a, b) { return a - b; })[0], hueco = (im || PH) - TOPE, yp = hueco >= 10 ? TOPE + hueco / 2 + 2.4 : PH - 7;
    HOJAS.forEach(function (O, i) { if (i) doc.addPage([PW, PH], PW > PH ? 'landscape' : 'portrait'); pinta(ENC); pinta(O); if (o.pie) { doc.setFont('JuntosDoc', 'normal'); doc.setFontSize(7.5); doc.setTextColor(90, 98, 115); doc.text(o.pie + ' · Página ' + (i + 1) + ' de ' + HOJAS.length, PW / 2, yp, { align: 'center' }); } });
    doc.setProperties({ title: o.titulo || '', author: 'Coldwell Banker Juntos', creator: 'Juntos Gestión' }); try { doc.setLanguage('es-AR'); } catch (e) {}
    return { doc: doc, hojas: HOJAS.length, avisos: Object.keys(av), blob: function () {
      var u = new Uint8Array(doc.output('arraybuffer')), A = '(Identity-H)', B = '(Identity)  '; /* jsPDF escribe mal el nombre del juego de letras y algunos lectores se quejan */
      for (var i = u.indexOf(40); i >= 0; i = u.indexOf(40, i + 1)) { var j = 0; while (j < 12 && u[i + j] === A.charCodeAt(j)) j++; if (j === 12) for (j = 0; j < 12; j++) u[i + j] = B.charCodeAt(j); } return new Blob([u], { type: 'application/pdf' });
    } };
  }
