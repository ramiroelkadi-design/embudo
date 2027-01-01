/* Lo escribe armar.py a partir de fuentes/75_precio.js: no cambiar acá. Dónde queda un precio entre las parecidas */
  /* >>> la cuenta. La usa también la tarea automática (apps-script/Compara.gs, que lo escribe armar.py): no depende de nada de la página
     Una parecida: { k: clave, i: número en Tokko, r: red, d: dirección, z: zona, t: tipo, a: ambientes, b: baños, c: cocheras, mc: m² cubiertos, mt: m² totales, p: precio, m: moneda, an: años, e: expensas, f: foto, u: link, em: inmobiliaria, g: [lat, lng] }
     La propiedad que se mira (S) usa los mismos nombres, con g y p si los tiene. */
  var CP_TI = [['Terreno', /terren|lote/], ['PH', /^ph\b|horizontal/], ['Casa', /casa|chalet|quinta/], ['Local', /local/], ['Oficina', /oficina|consultorio/], ['Cochera', /cochera|garage/], ['Depósito', /deposito/], ['Galpón', /galpon/], ['Departamento', /depart|apart|monoamb|loft|duplex|triplex|piso|penthouse/]];
  /* qué tan parecida: diferencia de ambientes, de metros y kilómetros. Se empieza por lo más parecido y se abre si hay pocas */
  var CP_NIV = [[0, 0.2, 1], [0, 0.3, 1.5], [1, 0.36, 1.5], [1, 0.36, 3]], CP_MIN = 5, CP_BIEN = 12, CP_VER = 7;
  function cpNorm(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
  function cpTipo(t) { t = cpNorm(t); for (var i = 0; i < CP_TI.length; i++) if (CP_TI[i][1].test(t)) return CP_TI[i][0]; return 'Otro'; }
  /* de lo que contesta el buscador de Tokko a una parecida. Las nuestras no cuentan */
  function cpLee(x, r, op) {
    var p = (x.P || []).filter(function (y) { return y[0] === op; })[0], t = cpTipo(x.t), te = t === 'Terreno', mc = te ? 0 : +x.sc || 0, mt = te ? +x.tr || +x.st || 0 : +x.st || 0; if (!p || !(mc || mt) || x.mia || /coldwell.*juntos/i.test(x.em || '')) return null;
    var o = { k: x.i ? 't' + x.i : 'z' + (x.zi || x.d), r: r, d: x.d || '', z: x.z || '', t: t, p: +p[2], m: p[1] }; [['i', x.i], ['a', x.a], ['b', x.b], ['c', x.c], ['mc', mc], ['mt', mt], ['e', x.e], ['f', x.f], ['u', x.u], ['em', x.em], ['fe', x.fe], ['fc', x.fc], ['bj', x.bj], ['rs', x.rs]].forEach(function (y) { if (y[1]) o[y[0]] = y[1]; }); if (x.an != null) o.an = +x.an; if (x.g) o.g = x.g; return o;
  }
  /* los metros que valen: los descubiertos cuentan la mitad. En un terreno, los del lote */
  function cpHom(mc, mt, te) { mc = +mc || 0; mt = +mt || 0; return te ? mt || mc : !mc ? mt : mt > mc ? mc + (mt - mc) * 0.5 : mc; }
  function cpKm(a, b) { var R = Math.PI / 180, x = Math.sin((b[0] - a[0]) * R / 2), y = Math.sin((b[1] - a[1]) * R / 2); return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a[0] * R) * Math.cos(b[0] * R) * y * y)); }
  /* la misma propiedad suele estar en dos redes o en dos inmobiliarias: vale una sola vez */
  function cpHuella(c) { return (cpCalle(c.d) || cpNorm(c.d).replace(/\b(al|av\.?|avda\.?|avenida|calle|piso.*|departamento.*)\b/g, '').replace(/[^a-z0-9]/g, '')) + '|' + c.p + '|' + Math.round(c.mt || c.mc || 0); }
  /* calle y cuadra: «Av. Maipú 2431» y «Maipu al 2400» son la misma */
  function cpCalle(d) { var m = /^(.*?)\s(?:al\s)?(\d{2,5})(?:\D|$)/.exec(cpNorm(d).replace(/[.,]/g, ' ').replace(/\s+/g, ' ')); return m ? m[1].replace(/^(av|avda|avenida|calle|gral|general|dr|doctor|gdor|gobernador|cnel|coronel|int|intendente|pte|presidente)\s+/, '') + ' ' + Math.floor(+m[2] / 100) : ''; }
  function cpMisma(S, c) { var a = cpCalle(S.d || ''), q = +S.mc && c.mc ? 'mc' : 'mt'; return !!a && a === cpCalle(c.d) && +S[q] > 0 && c[q] > 0 && Math.abs(c[q] / S[q] - 1) < 0.07; }
  /* cuánto vale cada una como referencia. Un aviso que lleva meses sin venderse ni bajar pide un precio que nadie pagó: pesa menos. El que bajó hace poco vuelve a contar desde ese día, y el que
     se reservó encontró comprador: pesa más. fe: desde cuándo está; bj: el día que bajó; rs: 1 si está reservada. hoy: 'aaaa-mm-dd' */
  function cpDias(f, hoy) { return f ? Math.max(0, Math.round((Date.parse(hoy + 'T12:00:00Z') - Date.parse(String(f).slice(0, 10) + 'T12:00:00Z')) / 864e5)) : null; }
  function cpHace(c, hoy) { return cpDias(c.bj && (!c.fe || c.bj > c.fe) ? c.bj : c.fe, hoy); }
  /* un alquiler envejece al doble de velocidad: a los tres meses ya es mucho. al: 1 si es de alquiler */
  function cpVieja(c, hoy, al) { var d = cpHace(c, hoy); return !c.rs && d != null && d > (al ? 90 : 180) && d < 1095; }   /* una cargada hace más de tres años pudo haber salido y vuelto: no se afirma que lleve todo ese tiempo sin venderse */
  function cpPeso(c, hoy, al) { var d = cpHace(c, hoy), x = al ? d * 2 : d, f = c.fc && !c.bj ? cpDias(c.fc, hoy) : 0; if (x <= 90 && f > (al ? 90 : 180) && f < 1095 && !c.rs) return 0.7;   /* se volvió a publicar hace poco, pero la ficha es de antes */ return c.rs ? 1.5 : d == null ? 0.7 : d >= 1095 ? 0.4 : x <= 90 ? 1 : x <= 180 ? 0.7 : x <= 365 ? 0.4 : 0.2; }
  /* el precio que deja q del peso por debajo. Con todos los pesos iguales es lo mismo que cpQ */
  function cpQw(M, q) { var L = M.slice().sort(function (a, b) { return a.eq - b.eq; }), T = 0, s = 0, i, X = []; L.forEach(function (o) { T += o.w; }); if (L.length < 2) return L.length ? L[0].eq : 0; L.forEach(function (o) { X.push((s + o.w / 2) / T); s += o.w; }); if (q <= X[0]) return L[0].eq; for (i = 1; i < L.length; i++) if (q <= X[i]) return L[i - 1].eq + (L[i].eq - L[i - 1].eq) * (q - X[i - 1]) / (X[i] - X[i - 1]); return L[L.length - 1].eq; }
  function cpQ(E, q) { var n = E.length; if (!n) return 0; var i = (n - 1) * q, a = Math.floor(i), b = Math.ceil(i); return E[a] + (E[b] - E[a]) * (i - a); }
  /* la misma propiedad puede llegar por Tokko y por Zonaprop. En Zonaprop se sabe qué día se publicó el aviso; en Tokko, qué día se cargó la ficha, que puede ser de mucho antes: queda como dato (fc) */
  function cpCruza(L) { var M = {}; L.forEach(function (c) { if (c.i && c.r === 'zp' && c.fe) M[c.i] = c.fe; }); L.forEach(function (c) { var f = c.i && c.r !== 'zp' && M[c.i]; if (f && f !== c.fe) { if (c.fe && c.fe < f) c.fc = c.fe; c.fe = f; } }); return L; }
  /* arma todo. dol: el dólar, para juntar las que están en pesos con las que están en dólares. Devuelve null si no hay con qué comparar */
  function cpArma(S, L, dol, hoy) {
    var te = S.t === 'Terreno', H = cpHom(S.mc, S.mt, te), V = {}, D = {}, A = [], mis = [], lv, M, E, med; if (!H) return null; if (S.k) V[S.k] = 1;   /* la que se mira no cuenta contra sí misma */
    cpCruza(L || []).forEach(function (c) {
      var h = cpHom(c.mc, c.mt, te), x = c.m === S.m ? c.p : !dol ? 0 : c.m === 'U$S' ? c.p * dol : c.p / dol, hu = cpHuella(c), o, r, am, i; if (!h || !x || V[c.k] || D[hu]) return; V[c.k] = D[hu] = 1; if (S.t && c.t !== S.t && S.t !== 'Otro') return;
      o = {}; Object.keys(c).forEach(function (k) { o[k] = c[k]; }); o.eq = Math.round(x / h * H); o.km = S.g && c.g ? Math.round(cpKm(S.g, c.g) * 100) / 100 : null; if (cpMisma(S, c)) { mis.push(o); return; }
      r = Math.abs(h / H - 1); am = +S.a && c.a && !te ? Math.abs(c.a - S.a) : 0; o.lv = 9; for (i = CP_NIV.length - 1; i >= 0; i--) if (am <= CP_NIV[i][0] && r <= CP_NIV[i][1] && (o.km == null ? i > 0 || !S.g : o.km <= CP_NIV[i][2])) o.lv = i; if (o.lv > 8) return;
      o.pt = (o.km == null ? 0.8 : o.km / 1.5) + r * 3 + am * 0.35 + (+S.an && c.an != null ? Math.min(0.5, Math.abs(c.an - S.an) / 60) : 0.25) + (c.f ? 0 : 0.6); A.push(o);
    });
    for (lv = 0; lv < CP_NIV.length; lv++) { M = A.filter(function (o) { return o.lv <= lv; }); if (M.length >= CP_BIEN) break; } lv = Math.min(lv, CP_NIV.length - 1);
    E = M.map(function (o) { return o.eq; }).sort(function (a, b) { return a - b; }); med = cpQ(E, 0.5); function sano(v) { return v > med * 0.35 && v < med * 2.8; } M = M.filter(function (o) { return sano(o.eq); }); E = E.filter(sano); if (E.length < CP_MIN) return mis.length ? { n: 0, E: [], C: [], mis: mis } : null;
    hoy = hoy || new Date().toISOString().slice(0, 10); var al = S.op === 'a'; M.forEach(function (o) { o.w = cpPeso(o, hoy, al); if (cpVieja(o, hoy, al)) o.pt += 0.5; });   /* entre las más parecidas, primero las que compiten de verdad */ var vj = M.filter(function (o) { return cpVieja(o, hoy, al); }).length, cf = M.filter(function (o) { return o.fe; }).length, O = M.slice().sort(function (a, b) { return a.eq - b.eq; });
    M.sort(function (a, b) { return a.pt - b.pt; }); return { n: E.length, lv: lv, H: H, E: E, W: O.map(function (o) { return o.w; }), C: M, mis: mis, q1: cpQw(M, 0.25), q2: cpQw(M, 0.5), q3: cpQw(M, 0.75), qs: cpQ(E, 0.5), vj: vj, cf: cf, rs: M.filter(function (o) { return o.rs; }).length };
  }
  /* con qué se busca: primero lo más parecido; «ancho», si hay pocas. ti: el tipo en Tokko; z: las zonas */
  function cpPide(S, ti, z, ancho) {
    var q = { op: S.op, tp: [+ti], z: z }, k = ancho ? 0.36 : 0.22, te = S.t === 'Terreno', m = te ? +S.mt || +S.mc : +S.mc || +S.mt; q[te ? 'tr' : +S.mc ? 'sc' : 'st'] = [Math.max(1, Math.floor(m * (1 - k))), Math.ceil(m * (1 + k))];
    if (+S.a && !te) q.am = ancho ? [Math.max(1, S.a - 1), +S.a + 1] : [+S.a, +S.a]; if (S.op === 'a') q.m = 'ARS'; return q;
  }
  /* dónde queda un precio: [cuántas piden menos, cuántas lo mismo, cuántas más] */
  function cpEn(E, x) { var me = 0, ma = 0; E.forEach(function (v) { if (v < x * 0.995) me++; else if (v > x * 1.005) ma++; }); return [me, E.length - me - ma, ma]; }
  /* la parte de las que piden menos, con lo que pesa cada una: de 0 a 1 */
  function cpParte(r, x) { var me = 0, t = 0; (r.E || []).forEach(function (v, i) { var w = (r.W || [])[i] || 1; if (v < x * 0.995) { me += w; t += w; } else if (v > x * 1.005) t += w; }); return t ? me / t : 0.5; }
  /* en palabras, cuántas hace mucho que están */
  function cpViejas(r) { return !r.vj || !r.cf || r.cf < r.n * 0.4 ? '' : (r.vj === 1 ? 'Una lleva' : r.vj + ' llevan') + ' más de ' + (r.op === 'a' ? 'tres' : 'seis') + ' meses publicada' + (r.vj === 1 ? '' : 's') + ' y no se ' + (r.op === 'a' ? 'alquil' : 'vend') + (r.op === 'a' ? (r.vj === 1 ? 'ó' : 'aron') : (r.vj === 1 ? 'ió' : 'ieron')) + ': ' + (r.vj === 1 ? 'suele ser un precio alto y pesa menos' : 'suelen ser precios altos y pesan menos') + ' en el precio del medio.'; }
  function cpLugar(W, q) { var n = W[0] + W[2], r = q != null ? q : n ? W[0] / n : 0.5; return r < 0.15 ? 'Entre las más baratas' : r < 0.42 ? 'Más barata que la mayoría' : r <= 0.58 ? 'En el medio' : r <= 0.85 ? 'Más cara que la mayoría' : 'Entre las más caras'; }
  function cpNum(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  /* en palabras: «De 48 parecidas, 16 piden menos y 32 piden más.» */
  function cpCuenta(W) {
    var n = W[0] + W[1] + W[2]; function pide(k, t) { return k + (k === 1 ? ' pide ' : ' piden ') + t; } if (!n) return '';
    return !W[0] && !W[1] ? 'Las ' + n + ' parecidas piden más.' : !W[2] && !W[1] ? 'Las ' + n + ' parecidas piden menos.' : 'De ' + n + ' parecidas, ' + (W[0] ? pide(W[0], 'menos') : 'ninguna pide menos') + (W[1] && W[1] > n * 0.08 ? ', ' + pide(W[1], 'lo mismo') : '') + (W[2] ? ' y ' + pide(W[2], 'más') : ' y ninguna pide más') + '.';
  }
  /* qué tiene distinto: [qué, 1 si juega a favor de ella, -1 si juega en contra, 0 si es un dato] */
  function cpDif(S, c) {
    var R = [], te = S.t === 'Terreno', x, a, b; function n(v) { return v % 1 ? cpNum(Math.round(v)) : cpNum(v); }
    if (c.km != null) R.push([c.km < 0.095 ? 'a menos de una cuadra' : c.km < 1.05 ? 'a ' + Math.max(1, Math.round(c.km * 10)) + (Math.round(c.km * 10) <= 1 ? ' cuadra' : ' cuadras') : 'a ' + String(Math.round(c.km * 10) / 10).replace('.', ',') + ' km', 0]);
    if (!te && +S.a && c.a && c.a !== +S.a) { x = c.a - S.a; R.push([Math.abs(x) + (Math.abs(x) === 1 ? ' ambiente ' : ' ambientes ') + (x > 0 ? 'más' : 'menos'), x > 0 ? 1 : -1]); }
    a = te ? +S.mt || +S.mc : +S.mc || +S.mt; b = te ? c.mt || c.mc : +S.mc ? c.mc : c.mt; if (a && b) { x = b - a; R.push(Math.abs(x) < Math.max(1, a * 0.025) ? ['mismos metros', 0] : [n(Math.abs(x)) + ' m² ' + (!te && +S.mc && (c.mt || S.mt) ? 'cubiertos ' : '') + (x > 0 ? 'más' : 'menos'), x > 0 ? 1 : -1]); }
    if (!te && +S.mc && c.mc && c.mt) { a = Math.max(0, (+S.mt || 0) - S.mc); b = Math.max(0, c.mt - c.mc); x = b - a; if (Math.abs(x) >= 3 && (+S.mt || b >= 4)) R.push([n(Math.abs(x)) + ' m² al aire libre ' + (x > 0 ? 'más' : 'menos'), x > 0 ? 1 : -1]); }
    if (!te && +S.b && c.b && c.b !== +S.b) { x = c.b - S.b; R.push([Math.abs(x) + (Math.abs(x) === 1 ? ' baño ' : ' baños ') + (x > 0 ? 'más' : 'menos'), x > 0 ? 1 : -1]); }
    if (!te && S.t !== 'Cochera' && S.c != null && !!c.c !== !!+S.c) R.push(c.c ? ['con cochera', 1] : ['no dice cochera', -1]);
    if (!te && S.an != null && S.an !== '' && c.an != null) { x = c.an - S.an; if (c.an === 0 && +S.an > 2) R.push(['a estrenar', 1]); else if (Math.abs(x) >= 5) R.push([Math.abs(x) + ' años ' + (x > 0 ? 'más vieja' : 'más nueva'), x > 0 ? -1 : 1]); }
    return R;
  }
  /* qué cambió desde la vez anterior. A: { clave: [precio, moneda, desde cuándo se ve] }. T: por red, { todo: 1 si se trajeron todas, min: el número más viejo que se trajo, max: el más nuevo que se había visto }
     b: bajó, s: subió, n: recién publicada, x: ya no está. Solo de las que se parecen de verdad */
  function cpMueve(A, C, T, hoy) {
    var R = [], Y = {}; function num(k) { return +String(k).slice(1) || 0; } function mv(q, c, pa) { var o = { q: q, k: c.k, d: c.d, z: c.z, p: c.p, m: c.m, eq: c.eq, f: hoy }; if (pa) o.pa = pa; ['a', 'mc', 'mt', 'km', 'u', 'i', 'fo'].forEach(function (k) { if (c[k] != null) o[k] = c[k]; }); if (c.f && !o.fo) o.fo = c.f; R.push(o); }
    C.forEach(function (c) { var v = A[c.k], t = T[c.r] || {}; Y[c.k] = 1; if (c.lv > 1) return; if (v) { if (v[1] === c.m && v[0] && c.p < v[0] * 0.992 && c.p > v[0] * 0.5) mv('b', c, v[0]); else if (v[1] === c.m && v[0] && c.p > v[0] * 1.008 && c.p < v[0] * 2) mv('s', c, v[0]); } else if (t.max && num(c.k) > t.max) mv('n', c); });
    Object.keys(A).forEach(function (k) { var v = A[k], t = T[v[3]] || {}; if (Y[k] || v[4] > 1 || !(t.todo || t.min && num(k) > t.min)) return; var q = cpCalle(v[5]); if (q && C.some(function (c) { return cpCalle(c.d) === q && c.m === v[1] && Math.abs(c.p / v[0] - 1) < 0.04 && (!v[6] || Math.abs(c.eq / v[6] - 1) < 0.04); })) return;   /* sigue publicada, pero llega por otra red */
      mv('x', { k: k, d: v[5] || '', z: '', p: v[0], m: v[1], eq: v[6] || null }); });
    return R;
  }
