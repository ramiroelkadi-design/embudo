
  /* ===================== Los vendidos de la red Coldwell Banker, de BlueSoft =====================
     La plataforma entra a BlueSoft con la cuenta que la oficina tiene guardada en Tasaciones y trae los valores de cierre (apps-script/Blue.gs). Solo lee. Lo prende la oficina, una vez, desde acá. */
  function blu() { return gConf.blu || {}; }
  var BLU_ESP = 0;
  function bluCard() {
    var B = blu(), due = window.PRUEBA || typeof usoEsDueno === 'function' && usoEsDueno(), on = +B.on === 1, c = bsCreds(), nueva = BLU_ESP && [B.t, B.eT].some(function (x) { return x && x > new Date(BLU_ESP).toISOString(); }), esp = BLU_ESP && !nueva && Date.now() - BLU_ESP < 18e4, b = [], t, s; if (!due || window.ASE_MODE) return null;
    if (nueva) { BLU_ESP = 0; if (on) toast('Listo: BlueSoft conectado.'); }
    if (esp) { t = 'Entrando a BlueSoft…'; s = 'Tarda hasta un minuto. Podés seguir con otra cosa.'; }
    else if (!on) { t = 'Los vendidos de Coldwell Banker, de BlueSoft'; s = 'Trae los valores de cierre de toda la red: en cuánto se vendió cada una, en cuánto estaba publicada y cuánto tardó. Se actualiza solo, todos los días.'; b.push(el('button', { type: 'button', class: 'btn primary', text: 'Conectar BlueSoft', onclick: bluConecta })); }
    else { t = 'BlueSoft conectado'; s = (+B.f ? 'Trayendo los vendidos: van ' + (B.m || 0) + ' meses y faltan ' + B.f + '.' : 'Trae los valores de cierre de toda la red, todos los días.') + (B.t ? ' Último uso ' + ago(B.t) + '.' : ''); b.push(moreBtn([{ label: 'Cambiar el usuario o la clave', fn: bluesoftCfg }, { label: 'Entrar de nuevo', fn: bluPide }, { sep: true }, { label: 'Desconectar', danger: true, fn: async function () { if (!(await confirmBox('¿Desconectar BlueSoft?', 'Los vendidos que ya se trajeron quedan, pero no se actualizan más.', 'Desconectar', true))) return; await colaPon({ k: 'blu', fuera: 1 }); gSaveConf({ blu: {} }); toast('Desconectado.'); gRenderView(); } }])); }
    var mal = !!B.e && !esp; return el('div', { class: 'tk-act rob blu' + (on && !mal ? ' ok' : mal ? ' mal' : '') }, el('span', { class: 'rob-i', 'aria-hidden': 'true' }, icon(mal ? 'alert' : 'plug', 18)), el('div', {}, el('b', { text: t }), el('span', { class: 'sm', text: s }), mal ? el('span', { class: 'sm warn', text: B.e }) : null, mal && !(c.u && c.p) ? el('button', { type: 'button', class: 'linkish', text: 'Cargar el usuario', onclick: bluesoftCfg }) : null), b.length ? el('span', { class: 'row-wrap' }, b) : null);
  }
  function bluPide() { BLU_ESP = Date.now(); colaPon({ k: 'blu' }).then(function (si) { if (!si) { BLU_ESP = 0; toast('No se pudo avisar. Revisá la conexión.', { kind: 'error' }); } gRenderView(); }); gRenderView(); setTimeout(function () { if (BLU_ESP) gRenderView(); }, 18e4); }
  async function bluConecta() {
    var c = bsCreds(); if (!c.u || !c.p) { toast('Primero cargá el usuario y la contraseña de BlueSoft.'); bluesoftCfg(); return; }
    if (!(await confirmBox('¿Conectar BlueSoft?', 'La plataforma va a entrar con el usuario «' + c.u + '», el que está guardado en Tasaciones, para leer los valores de cierre una vez por día. En BlueSoft no cambia nada.', 'Conectar', false))) return; bluPide();
  }
  cargaVista = (function (o) { return function () { var box = o.apply(this, arguments), r = bluCard(); if (r) { if (+blu().on === 1 && !blu().e) box.append(r); else box.prepend(r); } return box; }; })(cargaVista);
