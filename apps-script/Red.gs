/* ===================== Cuántas veces se sale a la red =====================
   Google deja 20.000 salidas por día a todo el proyecto, y si se pasan no anda nada hasta el día siguiente: ni las consultas. Por eso se cuentan, y lo que puede esperar (BlueSoft, los números
   por barrio, la competencia) se frena antes de llegar. Todo lo que sale a la red pasa por UF_.
     uf (propiedad)   { h: { hora: [consultas, pasada de cada diez minutos, buscador, lo demás] } } de las últimas 24 horas. Va también a tkdatos/anda, una vez por hora */
var UFN_ = 0, UFV_ = null, UF_K_ = ['C', 'S', 'W', 'O'], UF_ = {
  fetch: function (u, o) { UFN_++; try { return o ? UrlFetchApp.fetch(u, o) : UrlFetchApp.fetch(u); } catch (e) { ufTope_(e); throw e; } },
  fetchAll: function (L) { UFN_ += L.length; try { return UrlFetchApp.fetchAll(L); } catch (e) { ufTope_(e); throw e; } }
};
/* si Google avisa que se llegó al tope, lo que puede esperar para por tres horas */
function ufTope_(e) { if (/demasiadas veces|too many times/i.test(String(e && e.message || e))) try { CacheService.getScriptCache().put('ufTope', '1', 10800); } catch (x) {} }
/* al terminar cada tarea, lo que usó */
function ufSuma_(k) { var n = UFN_, c; if (!n) return; UFN_ = 0; try { c = CacheService.getScriptCache(); c.put('uf' + k, String((+c.get('uf' + k) || 0) + n), 21600); } catch (e) {} }
/* cada diez minutos pasa a la cuenta de las últimas 24 horas */
function ufCuenta_() {
  var c = CacheService.getScriptCache(), H = Math.floor(Date.now() / 36e5), J = ufLee_(), V = J.h[H] || [0, 0, 0, 0], nueva = !J.h[H], s = [0, 0, 0, 0];
  UF_K_.forEach(function (k, i) { var n = +c.get('uf' + k) || 0; if (n) { c.remove('uf' + k); V[i] += n; } }); J.h[H] = V; Object.keys(J.h).forEach(function (h) { if (+h <= H - 24) delete J.h[h]; else J.h[h].forEach(function (n, i) { s[i] += n; }); });
  PropertiesService.getScriptProperties().setProperty('uf', JSON.stringify(J)); UFV_ = s[0] + s[1] + s[2] + s[3]; if (nueva) rbAnda_('uf', { t: new Date().toISOString(), n: UFV_, c: s[0], s: s[1], w: s[2], o: s[3], h: Object.keys(J.h).length, tope: c.get('ufTope') ? 1 : 0 });
}
function ufLee_() { var J = null; try { J = JSON.parse(PropertiesService.getScriptProperties().getProperty('uf') || 'null'); } catch (e) {} return J && J.h ? J : { h: {} }; }
/* ¿conviene frenar? max: hasta cuántas en 24 horas puede empezar esta tarea */
function ufPara_(max) {
  try { if (CacheService.getScriptCache().get('ufTope')) return true; } catch (e) {}
  if (UFV_ == null) { var J = ufLee_(), d = Math.floor(Date.now() / 36e5) - 24; UFV_ = Object.keys(J.h).reduce(function (s, h) { return +h <= d ? s : s + J.h[h].reduce(function (a, b) { return a + b; }, 0); }, 0); }
  return UFV_ + UFN_ > max;
}
