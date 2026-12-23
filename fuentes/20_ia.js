  /* ===================== La clave de la IA: si deja de funcionar, se dice qué pasa y lo ve quien la puede cambiar ===================== */
  var IA_TX = { clave: ['La clave de la IA no funciona', 'Cargá otra en ⋯ → «Chat con IA: clave y modelo».'], saldo: ['La IA se quedó sin saldo', 'Se recarga en platform.claude.com → Billing.'] };
  function iaTx(k) { return window.ASE_MODE ? 'La IA de la oficina no está funcionando: avisale a la oficina.' : IA_TX[k].join('. '); }
  /* queda anotado para Inicio. En el usuario de prueba y en el portal del asesor no se escribe nada */
  function iaAnota(k) { if (window.PRUEBA || window.ASE_MODE || !gReady.ajustes || !canGestion() || (gConf.iaMal || '') === k) return; gSaveConf({ iaMal: k }); }
  function iaFalla(e) { return e && e.code === 'bad_key' ? 'clave' : /credit balance/i.test((e && e.message) || '') ? 'saldo' : ''; }
  if (window.claude && window.claude.aiRaw) window.claude.aiRaw = (function (o) {
    return function () { return o.apply(this, arguments).then(function (r) { iaAnota(''); return r; }, function (e) { var k = iaFalla(e); if (k) { iaAnota(k); e.ia = k; e.message = iaTx(k); } throw e; }); };
  })(window.claude.aiRaw);
  /* al guardar una clave se prueba en el momento. Los asesores usan una copia: se actualiza con la nueva */
  async function iaPrueba() {
    var fin = tasBusy('Probando la clave…'), k;
    try {
      await window.claude.aiRaw({ max_tokens: 20, messages: [{ role: 'user', content: 'Respondé solo: ok' }] }); if (gConf.acmIaAse && window.claude.aiShareAse && !window.PRUEBA) { try { await window.claude.aiShareAse(true); } catch (e0) {} }
      fin(); toast('Listo: la IA funciona.');
    } catch (e) { fin(); k = e && e.ia; toast(k === 'clave' ? 'Anthropic no acepta esa clave. Copiala de nuevo, completa, o creá otra.' : k === 'saldo' ? 'La clave está bien, pero esa cuenta no tiene saldo. ' + IA_TX.saldo[1] : 'Se guardó, pero no se pudo probar: ' + ((e && e.message) || 'sin conexión') + '.', { kind: 'error', ms: 14000 }); }
  }
  ofiItems = (function (o) { return function () { var L = o.apply(this, arguments), k = gConf.iaMal; if (k && IA_TX[k] && canGestion()) L.unshift({ q: 'aprob', n: 3, t: IA_TX[k][0], s: 'Hasta que se arregle no se leen papeles, DNI ni facturas, y el asistente no responde.', btn: k === 'clave' ? 'Cargar otra' : 'Ver cómo', fn: showAi }); return L; }; })(ofiItems);
