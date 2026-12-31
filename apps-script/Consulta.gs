/* Lo escribe armar.py a partir de fuentes/1_consultas.js: no cambiar acá. Qué hizo quien consultó, para el aviso al celular */
  function consLee(m) {
    var o = { t: '', std: '', v: 0, w: 0, b: '', corte: 0 }, fin = '¡Luego de contactarlo, pide que te califiquen', c, n;
    m = String(m || '').replace(/\s+/g, ' ').trim().replace(/\s*¡?\s*Luego de contactarlo,? pid[ea] que te califiquen.*$/i, '');
    for (n = fin.length; n > 5; n--) if (m.slice(-n) === fin.slice(0, n)) { m = m.slice(0, -n).trim(); break; }
    /* Proppit agrega el perfil de la persona; lo que escribió va después de «[Mensaje del cliente]» */
    if (/\[(Lead Plus|Datos verificados|Mensaje del cliente)\]|^- (Email verificado|Tel[eé]fono verificado|Tipo de operaci[oó]n)/i.test(m)) {
      c = /^(.*?)\[Mensaje del cliente\]\s*(.*?)(?:\s*\[Lead Plus\](.*))?$/i.exec(m); var pf = c ? c[1] + ' ' + (c[3] || '') : m, pr = /Presupuesto: (.*?)(?= - (?:Info|Ubicaciones)|$)/i.exec(pf), ub = /Ubicaciones: (.*)$/i.exec(pf), z = [];
      if (ub) ub[1].split(' / ').forEach(function (q) { q = q.replace(/\s*\(.*$/, '').replace(/[\s.\-]+$/, ''); if (q && z.indexOf(q) < 0) z.push(q); });
      o.b = [pr && pr[1].trim() ? 'presupuesto ' + pr[1].trim() : '', z.length ? 'zonas ' + z.slice(0, 4).join(', ') : ''].filter(Boolean).join('; '); if (!c) { o.corte = 1; m = ''; } else m = c[2];
    }
    m = m.replace(/^Pregunta:\s*/i, '').replace(/\?,\s*¿/g, '? ¿').trim();
    if (/^vio (el )?tel[eé]fono\W*$/i.test(m)) { o.v = 1; return o; } if (/^el interesado no dej[oó] (un |ning[uú]n )?mensaje\W*$/i.test(m)) return o;
    /* así avisan Argenprop y Proppit que la persona tocó el teléfono o el WhatsApp */
    if (c = /^el usuario (?:seleccionado )?ha consultado su (tel[eé]fono|whats\s?app)\W*$/i.exec(m)) { o[/^t/i.test(c[1]) ? 'v' : 'w'] = 1; return o; } if (/^el usuario ha pedido abrir una conversaci[oó]n de whats\s?app con usted\W*$/i.test(m)) { o.w = 1; return o; }
    [['c', /¡?\s*hola[\s!¡,.]*quiero que se comuniquen conmigo por est[ea] (?:.{0,60}? que vi en zonaprop\W*|\S+(?: en)?\s*$)/i], ['w', /¡?\s*hola[\s!¡,.]*vi en .{2,40}? est[ea] .{2,120}? y quiero m[aá]s informaci[oó]n por whatsapp\W*/i],
      ['c', /¡?\s*hola[\s!¡,.]*vi est[ea] .{2,40}? en .{2,40}? y quiero que me contacten\W*(?:gracias\W*)?/i], ['i', /me gustar[ií]a recibir m[aá]s informaci[oó]n (?:acerca de|sobre) (?:est[ae]|la) propiedad(?: con referencia \S+)?\W*/i], ['i', /^\W*hola[\s!¡,.]*quiero (?:saber m[aá]s|recibir m[aá]s informaci[oó]n) sobre esta propiedad\W*/i]].forEach(function (s) {
      if (!o.std && s[1].test(m)) { o.std = s[0]; m = m.replace(s[1], ' ').trim(); }
    });
    if (o.std && /^(hola|buen[oa]s?( d[ií]as?| tardes| noches)?|(muchas )?gracias|\W)*$/i.test(m)) m = '';
    if (m.replace(/\W/g, '').length > 1) o.t = m; return o;
  }
  /* cómo se cuenta. x: { m: mensaje, w: tocó WhatsApp, v: vio el teléfono } · sabe: si se pudo leer el mensaje en Tokko. Cuando no se sabe, lo dice: nunca se supone */
  function consQue(x, sabe, vieja) {
    var o = consLee(x.m), r = { k: '', l: '', s: '', t: o.t, b: o.b }; function es(k, l, s) { r.k = k; r.l = l; r.s = s || ''; return r; }
    if (o.t) return es('txt', 'Dejó una consulta');
    if (o.std) return es('std', { c: 'Pidió que se comuniquen', w: 'Pidió información por WhatsApp', i: 'Pidió más información' }[o.std], 'Es el texto automático del portal: no escribió una pregunta.');
    if (o.corte) return es('nd', 'El mensaje llegó cortado', 'El portal no mandó el resto.');
    if (o.w) x = { w: 1, v: x.v };
    if (x.w && x.v && !o.v) return es('wa', 'Vio el teléfono y tocó WhatsApp', 'No figura ninguna consulta escrita.');
    if (x.w && !o.v) return es('wa', 'Tocó el botón de WhatsApp', 'No dejó ninguna consulta escrita en el portal.');
    if (x.v || o.v) return es('tel', 'Solo vio el teléfono', 'No dejó ninguna consulta escrita.');
    /* sin el detalle, en las primeras horas todavía puede llegar; después ya no: en la bandeja de Tokko no hay nada de esa persona */
    return sabe ? es('no', 'No dejó ningún mensaje') : vieja ? es('nd', 'No figura ningún mensaje', 'El portal no mandó nada escrito.') : es('nd', 'Falta el detalle', 'Lo que escribió todavía no llegó. Se completa solo.');
  }
