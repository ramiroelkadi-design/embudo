# Lo que las tareas programadas le dejan a la plataforma

Esta rama no se junta con `main`. Tiene dos archivos que lee la plataforma de la oficina, y los que sirven para controlarlos:

- `mercado.json`: los números del mercado del último mes. Se actualiza el 27 de cada mes. Control: `python3 revisar.py`.
- `compartir.json`: noticias, consejos y temas de la zona para las redes de los asesores. Se actualiza de lunes a sábado. Control: `python3 revisar_compartir.py`.

## `mercado.json`

Lo lee `merNueTrae` (rama `main`, `fuentes/29_mercado.js`). Cuando el mes es más nuevo que el que está usando, le aparece en Inicio a la oficina para revisarlo. **Nada cambia en la plataforma hasta que alguien lo mira y lo guarda.**

Los números van sin separador de miles y con punto decimal. Los porcentajes, como número: `3.4` es 3,4%; con menos si bajó. Lo que no se publicó va `null`.

| Campo | Qué es | De dónde sale |
|---|---|---|
| `mes` | el mes de los datos, `AAAA-MM` | |
| `zn` | GBA Norte, departamentos: `v` m² en venta en dólares · `m` cambio en el mes · `a` cambio en 12 meses · `d2` y `d3` valor del departamento medio de 2 y 3 ambientes, en dólares · `l2` alquiler medio de 2 ambientes, en pesos · `la` cuánto subieron los alquileres en 12 meses · `r` rentabilidad bruta anual | Zonaprop Index, informe de GBA Norte |
| `cb` | lo mismo para la Ciudad de Buenos Aires | Zonaprop Index, informe de CABA |
| `z` | m² en venta por barrio o localidad: `["Olivos", 3322]` | los dos informes |
| `pa` | m² en venta por partido de zona norte | informe de GBA Norte, «precios según municipio» |
| `baj` | `d` porcentaje de avisos en venta de la Ciudad que bajó de precio en los últimos seis meses · `p` baja promedio | informe de CABA, «anuncios con retasación a la baja» |
| `inf` | inflación de los últimos 12 meses | el mismo informe de CABA, o INDEC |
| `neg` | `v` diferencia promedio entre el precio publicado y el de cierre en la Ciudad · `mes` de qué mes es (sale con unos dos meses de atraso) | Índice M2 Real, UCEMA |
| `esc` | compraventas en la Ciudad: `n` en el mes · `a` contra el mismo mes del año anterior · `h` con hipoteca · `ha` con hipoteca, contra un año antes · `p` monto medio en dólares · `pa` monto medio en dólares, contra un año antes · `ac` acumulado del año · `aca` acumulado, contra el año anterior. En la Provincia: `v` en el mes · `va` contra un año antes | Colegio de Escribanos de la Ciudad y Colegio de Escribanos de la Provincia |
| `fuentes` | los links que se usaron | |
| `nota` | una frase corta para la oficina, solo si hay algo que mirar | |

`python3 revisar.py` controla la forma, los rangos y qué cambió contra el mes anterior.

## `compartir.json`

Lo lee `ideTrae` (el mismo archivo). A los asesores les aparece en «Para tus redes», arriba de todo: la plataforma dibuja la placa y ellos la publican con su nombre. La oficina puede ocultar cualquiera desde ⋯ → «Noticias y datos del mercado».

`ideas` va con las más nuevas primero, y se guardan las últimas 60. Cada una:

| Campo | Qué es |
|---|---|
| `i` | id: `AAMMDD-número` del día en que se agregó |
| `f` | el día en que se agregó, `AAAA-MM-DD` |
| `k` | `noticia`, `consejo`, `pregunta` o `zona` |
| `e` | de qué es, corto: «Créditos», «Para vender», «Olivos» |
| `t` | título de la placa, de 12 a 90 letras, con palabras propias |
| `c` | una frase para la placa, hasta 140 letras |
| `x` | el texto de la publicación, de 150 a 900 letras, sin link ni hashtags |
| `h` | de 2 a 5 temas para los hashtags, sin `#` y con espacios: «Crédito Hipotecario» |
| `s`, `u`, `n` | medio, link y fecha de la nota. En los consejos y las preguntas van vacíos |
| `p` | opcional, en las `noticia`: qué significa para un propietario. `v`, para quien está vendiendo; `a`, para quien tiene una propiedad en alquiler. Una oración de 25 a 170 letras en cada uno, y solo el que corresponda. Si no le sirve a un propietario, `{}` |
| `z` | opcional, en las `noticia`: `cb` si es de la Ciudad, `zn` si es de zona norte o de la Provincia, vacío si vale para todos |

`p` y `z` los usa la plataforma (`notPara`, en `fuentes/88_cerca.js`) para elegir las noticias que entran en los informes a los propietarios y en los mensajes: a cada uno, las de su zona y según si vende o alquila. Sin ellos, usa una línea general según el tema.
