# Datos del mercado del mes

`mercado.json` lo lee la plataforma de la oficina (rama `main`, `fuentes/29_mercado.js`, función `merNueTrae`). Cuando el mes es más nuevo que el que está usando, le aparece en Inicio a la oficina para revisarlo. **Nada cambia en la plataforma hasta que alguien lo mira y lo guarda.**

Lo actualiza una vez por mes una tarea programada de Claude. Esta rama no se junta con `main` y tiene solo estos tres archivos.

## Qué va en cada campo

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
