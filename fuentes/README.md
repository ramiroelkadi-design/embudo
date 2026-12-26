# Fuentes de la plataforma

`index.html` y `prueba.js` no se escriben a mano: se arman con lo que hay acá.

- `armar.py` toma `git show f5443a3:index.html` como base, le aplica los cambios y le suma los módulos (`1_consultas.js` … `46_pasos.js`), los estilos (`estilos*.css`, `angosta.css`), la ayuda (`ayuda_nueva.py`) y las novedades (`prueba.py`).
- `prueba.js` es el mundo del usuario de prueba: datos inventados y lo que haría Tokko.
- `apps-script/Comun.gs` sale de las funciones de `index.html` que se usan de los dos lados.
- Las rutas de `armar.py` (`/home/claude/tk_src`, `/home/claude/embudo`) son las del lugar donde se arma: si cambia, se corrigen ahí.
- `22_relaciones.js`, `23_sumar.js` y `24_campanas.js` son la base de relaciones. Los contactos están en `relaciones/{asesor}` y los lee solo ese asesor (ver `firestore.rules`). La oficina ve los números, que se publican en `negocio/{asesor}.base`.
- `26_excusas.js` suma profesión, hijos, vivienda, gustos y otras fechas a cada contacto, los filtros que salen de ahí y los días para saludar (`REL_P` son las profesiones y sus fechas; `REL_DG`, los días que se ofrecen como campaña). No se guarda religión, política, salud ni origen (ley 25.326, art. 7): `relSens` los rechaza.
- `27_oportunidades.js` y `28_oportficha.js` son «Oportunidades»: la lista y la ficha de cada cliente (`actividad`, tipo `busqueda`) y de cada propietario (`prelistings`). La historia va en `hist[]`, para qué es el próximo contacto en `proxQ`, lo que se le mandó en `props[]`, las tasaciones en `tass[]` y los archivos en `arch[]` (el contenido, en partes, en `cararch` con `k: 'opo'`). Todo cambio pasa por `opoPon`, que guarda y ofrece deshacer.
- `25_inversion.js` es lo que invierte cada asesor en cada propiedad (`negocio/{asesor}.inv`) y la ventana «Qué ven los asesores».
- `29_mercado.js` son las noticias y los datos del mercado (`tasbase/mercado`): los del mes (`of`, los revisa la oficina; si no hay, quedan los de `MER0`), el dólar, los créditos y la inflación (`ind`) y las noticias (`not`). `apps-script/Mercado.gs` busca las noticias cada tres horas y los indicadores cada doce; `merIndArma` se usa de los dos lados.
- `31_pantalla.js` y `32_reunion.js` son «Pantalla para la reunión»: el diseño de cada lámina, y los datos, la ventana para prepararla y la presentación. Lo que se elige queda en `ajustes/gestion.reunion` y las láminas propias en `reunion/{id}`.
- `33_piezas.js` dibuja las imágenes para mandar (flyers y placas), `30_qr.js` los códigos, `34_redes.js` es «Para tus redes» y `35_informe.js` el informe al propietario en mensaje, flyer o PDF (lo que se elige queda en `dia/{asesor}.infx`).
- `36_cierre.js` es el flyer de cada cierre, para felicitar en el grupo, y la placa de «Vendida» de cada asesor. `cierres/{id}.feli` guarda cuándo se felicitó.
- `37_uso.js` cuenta el uso de la plataforma en `uso/{asesor}_{día}`: una entrada nueva solo si pasaron más de 30 minutos sin tocar nada, y la última vez es la última en que se tocó algo (una pestaña abierta no suma). Lo ve solo Ramiro.
- `40_agil.js` va último y es lo que hace que la página conteste al tocarla: los cálculos pesados se hacen una vez por pasada (`unaVez`), lo que llega de la base se junta y se dibuja de una (`piPide`), lo que no se ve corre en los ratos libres (`enOcio`) y al tocar una sección primero se marca y después se arma (`navVa`). Los portales se publican solo si cambiaron: la huella de cada uno queda en `tkdatos/portales`.
- `38_opiniones.js` son los testimonios de clientes (en pantalla, «Testimonios»; en el código y en la base quedó `opiniones`). Cada pedido es `opiniones/{clave de 22 letras}`: el cliente la abre sin usuario, sabiendo la clave, y la contesta una sola vez (ver `firestore.rules`). El documento no lleva apellido completo ni teléfono, que quedan en `dia/{asesor}.opi`; `tarjetas/{asesor}` es lo que ve el cliente de su asesor (nombre, foto chica y dónde dejar la opinión en Google).
- `cliente/opinion.html` es el molde de la página que ve el cliente. `armar.py` la deja lista en `clientes/`, que se publica en `cbjuntos.web.app` (Firebase Hosting, `.github/workflows/clientes.yml`). Se pide a todos por igual, no se ofrece nada a cambio y el link a Google aparece con cualquier puntaje: son las reglas de Google y así tiene que quedar.
- `39_practica.js` son las objeciones para practicar en la reunión: 52, una por semana, más las que suma la oficina (`reunion/{id}` con `k: 'obj'`).
- Lo que dejan las tareas programadas está en la rama `datos` (`mercado.json` una vez por mes y `compartir.json` de lunes a sábado; ver su `LEEME.md`). Lo leen `merNueTrae` e `ideTrae`, en `29_mercado.js`.
- La reunión se guarda en PDF sin pasar por la impresión (`reuPDF`, en `32_reunion.js`): cada lámina se dibuja como SVG con sus estilos. Por eso en `pantalla.css` no hay que mezclar un atajo con `var()` y otra propiedad del mismo grupo en la misma regla (`background: … var()` con `background-clip`): el navegador los devuelve vacíos.
- La tipografía de la marca no está en el repositorio: se sube desde «Pantalla para la reunión» → «Más opciones» y queda en `tasbase/letras`. Si no está, sale con Poppins.
- `41_visitas.js` son las visitas (`actividad`, tipo `visita`): se agendan o se anotan desde la consulta, la ficha de la persona o la captación. La invitación al cliente sale a nombre del asesor y solo si él la deja marcada (`visCliente_`, en `Avisos.gs`).
- `42_negocio.js` es «Mi negocio» y, en la oficina, «Negocio y reunión», con los temas, las notas y los acuerdos.
- `43_planilla.js` es «Completar con Excel», en Asesores: compara la planilla de la oficina con cada perfil y carga lo que falta. Lo distinto lo elige quien carga.
- `44_clases.js` son las presentaciones de la inducción (`induccion/{n}`): cada asesor ve la de un encuentro cuando ese encuentro termina, según las fechas de su grupo. Las reglas miran esas mismas fechas.
- `45_guaind.js` no deja que se anote en guardias quien está en la inducción, hasta completar los 12 encuentros o hasta que la oficina lo habilite (`candidatos/{id}.obGua`). Al asesor le viaja como `portal/{asesor}.sinGua`, y es lo que miran las reglas y la tarea automática.
- `46_pasos.js` son los documentos de cada operación, paso a paso (reserva, aceptación, notificación, refuerzo…). Cada operación tiene una carpeta (`papeles/{id}`; la de una reserva es `papeles/r-{reserva}`) con lo que se armó (`H`), lo firmado (`F`, con el contenido en `cararch`) y las marcas (`E`). La ven la oficina y los asesores de esa operación (`ase`, `ases`). `17_documentos.js` completa los modelos; las dos opciones que se suman a todas las reservas (segunda reserva, inquilino) están en `MAS_T`. Lo firmado se copia una vez por día a Drive (`firCopia_`, en `Papeles.gs`).
- La oficina no le escribe ni llama a los clientes de los asesores: ve todo, pero los botones de contacto están solo en el portal de cada uno (`consDeOtro`, en `1_consultas.js`). Quedan en la oficina los de las consultas sin asesor y los de «Llamados».

## Para publicar un cambio

1. Se edita acá, no en `index.html`, y se arma con `armar.py`.
2. Al subir a `main`, GitHub publica solo: la página (GitHub Pages), las reglas de Firestore (`reglas-firestore.yml`), las tareas automáticas (`apps-script.yml`) y las páginas para clientes (`clientes.yml`).
3. Una novedad que cambia lo que ve la gente lleva su línea en `NOVEDADES` (`prueba.py`) y en la Ayuda (`ayuda_nueva.py`).
4. Cada función nueva tiene que andar también en el usuario de prueba (`prueba.js`), en celular y con las reglas de Firestore.

El repositorio es público: acá no van mails, contraseñas, claves, datos de clientes ni los modelos de documentos de la oficina.
