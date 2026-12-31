/* El mercado: noticias e indicadores. Los usan la pantalla de la reunión, los informes a los propietarios y las placas para redes.
   Queda en tasbase/mercado, como texto: «not» se busca cada tres horas e «ind», dos veces por día. Lo que elige la oficina va en otros campos y no se toca. */
var MER_RSS_ = [
  { s: 'La Nación', u: 'https://www.lanacion.com.ar/arc/outboundfeeds/rss/category/propiedades/?outputType=xml' },
  { s: 'Ámbito', u: 'https://www.ambito.com/rss/pages/negocios.xml', solo: '/real-estate/' }
];
var MER_SI_ = /cr[eé]dito|hipotec|\buva\b|alquil|inquilin|escritur|precio|\bm2\b|m²|metro cuadrado|inmobiliari|inmueble|propiedad|departament|barrio|construc|edificio|desarroll|\bpozo\b|expensa|impuesto|ganancias|tasaci|rentab|vivienda|\bcasas?\b|real estate|comprar|vender|\bventas?\b/i;
var MER_NO_ = /veran|playa|balneario|\bcosta\b|brasil|uruguay|punta del este|miami|vacacion|famos|celebr|messi|futbol|actor\b|actriz|cantante|mansi[oó]n|^historias?:|decora|jard[ií]n|mascota|viaj|hotel|quincho|piscina|pileta|millonari/i;
var MER_DIAS_ = 12;

function mercado_() {
  if (cada_('merNot', 3)) { try { merNoticias_(); } catch (e) { console.warn('Noticias: ' + e.message); } }
  if (cada_('merInd', 12)) { try { merIndica_(); } catch (e) { console.warn('Indicadores: ' + e.message); } }
  if (cada_('merMay', 3)) { try { merMayor_(); } catch (e) { console.warn('Dólar mayorista: ' + e.message); } }
}
function merHoy_(d) { return Utilities.formatDate(d || new Date(), 'America/Argentina/Buenos_Aires', 'yyyy-MM-dd'); }
function merDoc_() { try { return doc_(pedir_(base_() + 'tasbase/mercado')) || {}; } catch (e) { return {}; } }
function merJson_(t, x) { try { return JSON.parse(t) || x; } catch (e) { return x; } }
/* saca el CDATA y pasa las entidades (&quot;, &#8220;, &#x27;) a su letra */
function merTexto_(t) {
  var N = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', ndash: '–', mdash: '—', hellip: '…', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', iquest: '¿', iexcl: '¡' };
  t = String(t || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'); for (var i = 0; i < 2; i++) t = t.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, function (m, k) { if (k.charAt(0) === '#') { var n = /^#x/i.test(k) ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10); return n > 31 && n < 65536 ? String.fromCharCode(n) : ' '; } return k in N ? N[k] : m; });
  return t.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}
function merCampo_(x, c) { var m = new RegExp('<' + c + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + c + '>', 'i').exec(x); return m ? merTexto_(m[1]) : ''; }
/* La Nación vuelve a subir notas viejas: su link termina con la fecha de verdad (nid23122026) */
function merFecha_(u, pub) { var m = /nid(\d{2})(\d{2})(\d{4})\/?$/.exec(u); if (m) return m[3] + '-' + m[2] + '-' + m[1]; var d = new Date(pub); return isNaN(d) ? '' : merHoy_(d); }
function merLee_(xml, f) {
  var L = [], desde = merHoy_(new Date(Date.now() - MER_DIAS_ * 864e5)), hasta = merHoy_(new Date(Date.now() + 864e5)); (String(xml).match(/<item[\s>][\s\S]*?<\/item>/gi) || []).slice(0, 120).forEach(function (x) {
    var t = merCampo_(x, 'title'), u = merCampo_(x, 'link').split('?')[0], d = merFecha_(u, merCampo_(x, 'pubDate')); if (!t || !/^https:\/\//.test(u) || (f.solo && u.indexOf(f.solo) < 0) || !d || d < desde || d > hasta || !MER_SI_.test(t) || MER_NO_.test(t)) return;
    L.push({ i: huella_(u).replace(/[^A-Za-z0-9]/g, '').slice(0, 10), t: t.slice(0, 220), u: u, s: f.s, f: d });
  }); return L;
}
function merNoticias_() {
  var D = merDoc_(), antes = merJson_(D.not, []), V = {}, N = []; MER_RSS_.forEach(function (f) {
    try { var r = UrlFetchApp.fetch(f.u, { muteHttpExceptions: true, followRedirects: true, headers: { Accept: 'application/rss+xml, application/xml' } }); if (r.getResponseCode() !== 200) throw new Error('respondió ' + r.getResponseCode()); N = N.concat(merLee_(r.getContentText('UTF-8'), f)); } catch (e) { console.warn(f.s + ': ' + e.message); }
  });
  /* lo nuevo pisa a lo guardado (a veces corrigen el título); lo de más de 45 días se va */
  var viejo = merHoy_(new Date(Date.now() - 45 * 864e5)), L = N.concat(Array.isArray(antes) ? antes : []).filter(function (n) { if (!n || !n.i || V[n.i] || V[n.t] || n.f < viejo) return false; V[n.i] = V[n.t] = 1; return true; }).sort(function (a, b) { return a.f < b.f ? 1 : a.f > b.f ? -1 : 0; }).slice(0, 60);
  var j = JSON.stringify(L); if (N.length && j !== D.not) marcar_('mercado', { not: j, t: new Date().toISOString() }, 'tasbase'); return L.length;
}
function merApi_(r) { try { var x = UrlFetchApp.fetch('https://api.argentinadatos.com/v1/' + r, { muteHttpExceptions: true }); return x.getResponseCode() === 200 ? JSON.parse(x.getContentText('UTF-8')) : null; } catch (e) { return null; } }
/* se arma con la misma función que usa la página (Comun.gs). Si una parte no responde, queda la anterior */
function merIndica_() {
  var a = merJson_(merDoc_().ind, {}), x = comun_({ asesores: [], captaciones: [] }, {}).merIndArma(merApi_('cotizaciones/dolares/oficial'), merApi_('finanzas/creditos/hipotecariosUva'), merApi_('finanzas/indices/inflacion'), merApi_('finanzas/indices/inflacionInteranual'), merApi_('finanzas/indices/riesgo-pais')), n = 0;
  ['dol', 'uva', 'inf', 'rp'].forEach(function (k) { if (x[k]) n++; else if (a[k]) x[k] = a[k]; }); if (n) marcar_('mercado', { ind: JSON.stringify(x) }, 'tasbase'); return n;
}
/* el dólar mayorista del día, a la venta: con ese se cuentan las operaciones en pesos hasta que Coldwell pasa la definitiva (70_cotizacion.js). Si dolarapi no responde, el último de estos días */
function merMay_() {
  try { var r = UrlFetchApp.fetch('https://dolarapi.com/v1/dolares/mayorista', { muteHttpExceptions: true }), x = r.getResponseCode() === 200 ? JSON.parse(r.getContentText('UTF-8')) : null; if (x && +x.venta > 0) return { v: +x.venta, f: merHoy_(new Date(x.fechaActualizacion || Date.now())) }; } catch (e) { console.warn('dolarapi: ' + e.message); }
  for (var i = 0; i < 7; i++) { var d = merHoy_(new Date(Date.now() - i * 864e5)), y = merApi_('cotizaciones/dolares/mayorista/' + d.replace(/-/g, '/')); if (y && +y.venta > 0) return { v: +y.venta, f: d }; } return null;
}
function merMayor_() { var x = merMay_(); if (!x) return false; x.t = new Date().toISOString(); marcar_('mercado', { may: JSON.stringify(x) }, 'tasbase'); return true; }
/* para mirarlo a mano desde el editor */
function probarMercado() { console.log('Noticias guardadas: ' + merNoticias_() + '. Indicadores al día: ' + merIndica_() + ' de 4. Mayorista: ' + merMayor_() + '.'); }
