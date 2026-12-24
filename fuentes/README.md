# Fuentes de la plataforma

`index.html` y `prueba.js` no se escriben a mano: se arman con lo que hay acá.

- `armar.py` toma `git show f5443a3:index.html` como base, le aplica los cambios y le suma los módulos (`1_consultas.js` … `38_opiniones.js`), los estilos (`estilos*.css`, `angosta.css`), la ayuda (`ayuda_nueva.py`) y las novedades (`prueba.py`).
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
- `38_opiniones.js` son las opiniones de clientes. Cada pedido es `opiniones/{clave de 22 letras}`: el cliente la abre sin usuario, sabiendo la clave, y la contesta una sola vez (ver `firestore.rules`). El documento no lleva apellido completo ni teléfono, que quedan en `dia/{asesor}.opi`; `tarjetas/{asesor}` es lo que ve el cliente de su asesor (nombre, foto chica y dónde dejar la opinión en Google).
- `cliente/opinion.html` es el molde de la página que ve el cliente. `armar.py` la deja lista en `clientes/`, que se publica en `cbjuntos.web.app` (Firebase Hosting, `.github/workflows/clientes.yml`). Se pide a todos por igual, no se ofrece nada a cambio y el link a Google aparece con cualquier puntaje: son las reglas de Google y así tiene que quedar.
- La tipografía de la marca no está en el repositorio: se sube desde «Pantalla para la reunión» → «Más opciones» y queda en `tasbase/letras`. Si no está, sale con Poppins.
