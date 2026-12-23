# Fuentes de la plataforma

`index.html` y `prueba.js` no se escriben a mano: se arman con lo que hay acá.

- `armar.py` toma `git show f5443a3:index.html` como base, le aplica los cambios y le suma los módulos (`1_consultas.js` … `25_inversion.js`), los estilos (`estilos*.css`, `angosta.css`), la ayuda (`ayuda_nueva.py`) y las novedades (`prueba.py`).
- `prueba.js` es el mundo del usuario de prueba: datos inventados y lo que haría Tokko.
- `apps-script/Comun.gs` sale de las funciones de `index.html` que se usan de los dos lados.
- Las rutas de `armar.py` (`/home/claude/tk_src`, `/home/claude/embudo`) son las del lugar donde se arma: si cambia, se corrigen ahí.
- `22_relaciones.js`, `23_sumar.js` y `24_campanas.js` son la base de relaciones. Los contactos están en `relaciones/{asesor}` y los lee solo ese asesor (ver `firestore.rules`). La oficina ve los números, que se publican en `negocio/{asesor}.base`.
- `25_inversion.js` es lo que invierte cada asesor en cada propiedad (`negocio/{asesor}.inv`) y la ventana «Qué ven los asesores».
