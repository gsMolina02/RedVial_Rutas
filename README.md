# Visor de la red vial estatal: rutas y obras

Herramienta de visualización **no oficial** para consultar los tramos de la red vial estatal de Ecuador y las obras y contratos asociados. Los datos se leen de un archivo estático `public/rutas.json`. No hay backend ni base de datos.

El `rutas.json` incluido se genera con datos públicos reales (ver "Datos"). Si tiene el archivo oficial del MIT con sus tramos y obras, puede reemplazarlo respetando el mismo formato.

## Uso

Requisitos: Node.js 18.18 o superior y npm.

```bash
npm install        # instala las dependencias exactas de package-lock.json
npm run dev        # servidor de desarrollo en http://localhost:5173
npm run build      # comprueba tipos y genera el sitio estático en dist/
npm run preview    # sirve dist/ localmente
npm run test       # pruebas con Vitest
npm run lint       # ESLint y verificación de que no haya emojis
npm run format     # Prettier
npm run datos:red-osm   # descarga la red vial de OpenStreetMap
npm run datos:reales    # genera public/rutas.json con tramos y contratos reales
npm run datos:catalogo -- catalogo.xlsx   # publica el catálogo de obras (public/catalogo-obras.json)
npm run datos:catalogo -- --quitar        # quita el catálogo publicado
```

El contenido de `dist/` funciona desde cualquier servidor estático y desde cualquier subcarpeta, porque la base es relativa. `rutas.json` se copia a `dist/` y se puede reemplazar ahí mismo sin volver a compilar.

## Estructura

```
public/rutas.json          tramos y obras (generado por scripts/generar-datos-reales.mjs)
public/red-vial-osm.json   red vial completa para la capa de referencia
src/types/                 tipos de dominio y de filtros
src/lib/                   lógica sin interfaz: validarDatos, cargarDatos, aplicarFiltros,
                           trazarRuta, colaOSRM, cacheTrazados, haversine, fichaRuta, formato...
src/store/                 estado con Zustand (filtros sincronizados con la URL, vista)
src/hooks/                 carga de datos, trazados de OSRM, estado de conexión
src/components/            componentes de interfaz; src/components/mapa/ para Leaflet
scripts/                   descarga y generación de datos, verificación de emojis
datos-fuente/              descargas en caché (no se publica)
```

## Datos

`public/rutas.json` se genera con `npm run datos:reales` a partir de tres fuentes públicas:

1. **Tramos:** vías de Ecuador con código de la red estatal (etiqueta `ref` E10, E35, E45A...) en OpenStreetMap (ODbL), divididas por provincia con los límites de [geoBoundaries](https://www.geoboundaries.org) (CC0). Cada tramo es "código de vía + provincia" e incluye su recorrido real, así que no necesita OSRM. Su longitud es aproximada y así se indica en la ficha.
2. **Obras y contratos:** procesos de contratación de las direcciones del MTOP/MIT publicados en los [datos abiertos del SERCOP](https://datosabiertos.compraspublicas.gob.ec) (CC BY 3.0 EC), desde 2015. Solo se toman procesos de obra vial (vía, puente, calzada, asfalto, rehabilitación, señalización...).
3. **Asociación de contratos a tramos:** es automática.
   - **Alta:** el proceso menciona el código de vía (por ejemplo, "E35") y la entidad es de la provincia del tramo.
   - **Revisar:** el proceso no menciona el código, pero sí el nombre de la vía (por ejemplo, "Narupa Loreto") y es de la provincia del tramo.
   - **Verificada:** una asociación "Revisar" que se comprobó a mano. Las decisiones (confirmar o descartar cada contrato en un tramo, con su motivo) están en `scripts/correcciones-asociaciones.json` y el generador las aplica en cada ejecución.

   Los segmentos cuyo punto medio cae fuera de los límites provinciales (estuarios, costa, fronteras) se asignan a la provincia de otro de sus vértices o, si ninguno cae dentro, a la provincia con el límite más cercano.

   Un proceso que no menciona ni código ni nombre de vía no se asocia a ningún tramo. El código de contrato es el código del proceso en el SERCOP y el enlace abre su ficha pública.

Las descargas quedan en `datos-fuente/`; al volver a ejecutar el script solo se piden las páginas que falten.

## Catálogo de obras (Excel)

El botón "Catálogo de obras" abre una ventana para cargar un catálogo de obras viales sin modificar el código:

1. **Descargar plantilla**: un Excel con las columnas Código de obra, Nombre de obra, Tramo, Código de vía, Longitud (km), Provincia, Zona, Estado de la vía, Tramo oficial MIT, Código de vía MIT, Longitud oficial MIT (km), Clasificación vial, Tipo de calzada, Número de carriles, Ancho de calzada (m), Tipo de obra, Año, Latitud, Longitud geográfica, Código de contrato y Enlace. Son obligatorias Nombre de obra y Código de vía. También se aceptan los encabezados del catálogo del MTOP/MIT (`CODIGO_OBRA`, `NOMBRE_OBRA`, `NOMBRE_TRAMO`, `RED VIAL_ubicación`, `ESTADO_VIAL`, `TRAMO_OFICIAL_MIT`, `RVE_MIT`, `PROVINCIA_MIT`, `ZONA_MIT`...) y sus valores `SIN_DATO`, `POR_VALIDAR`, `SIN_VERIFICAR` y `NO_APLICA`.
2. **Importar Excel**: el archivo (.xlsx, hasta 10 MB y 20.000 filas) se lee en el navegador y no se envía a ningún servidor. Cada fila se valida; las filas con errores se omiten y se explica el motivo (por ejemplo, `Fila 4: la provincia "X" no existe`). El catálogo importado se guarda en ese navegador y reemplaza al publicado mientras exista.
3. **Publicar para todos**: `npm run datos:catalogo -- catalogo.xlsx` guarda las filas en `public/catalogo-obras.json`; la página las valida al cargar con las mismas reglas. Después se publica la nueva versión.

Varias filas con el mismo código de obra son los tramos de una misma obra. Cada obra se une al tramo de su código de vía y provincia; si no trae provincia y su vía está en una sola provincia, se deduce (y se indica en la ficha); si la vía cruza varias provincias, se muestra aparte, en "Otras obras de la vía", sin afirmar en qué tramo está. Las filas `NO_APLICA` (aeropuertos, oficinas) y de otras redes (`RED VIAL LOCAL`, `RURAL`...) no se muestran. Si tiene el mismo código de contrato que una obra del SERCOP de ese tramo, se muestran como una sola obra (sin duplicados). Las obras con latitud y longitud se dibujan en el mapa: los puentes como cuadrados oscuros y las demás obras como círculos claros.

El catálogo publicado (`public/catalogo-obras.json`) proviene del Excel de catálogo de obras y estado vial entregado por la revisión del proyecto.

**Estado de la vía.** El color de cada tramo es el estado de la vía según el catálogo: Bueno (`BUENO`), Con precaución (`CIRCULE CON PRECAUCIÓN`) y Deteriorada (`REGULAR`). Si un tramo del visor contiene varios segmentos oficiales evaluados, se pinta con el más desfavorable y la ficha detalla cada segmento (longitud, clasificación, calzada, carriles y ancho). Los tramos sin evaluación se muestran como "Sin verificar".

## Zonas administrativas

El filtro "Zona administrativa" usa las 9 zonas de planificación (Decreto Ejecutivo 357 de 2010), las mismas que organizan las subsecretarías zonales del MTOP/MIT. Los tramos se agrupan por provincia, por lo que Pichincha aparece en las zonas 2 y 9 (Distrito Metropolitano de Quito) y Guayas en las zonas 5 y 8 (Guayaquil, Durán y Samborondón).

## Filtros sincronizados

Las listas de código de vía, zona y provincia muestran cuántos tramos quedarían con cada opción y con los demás filtros aplicados. Al elegir una zona, la lista de vías ofrece solo las que pasan por ella; al elegir una vía, las provincias y zonas cuentan solo sus tramos. Los filtros también se guardan en la dirección de la página para compartir una vista.

## Exportar obras

El botón "Exportar obras" de la tabla descarga un archivo CSV con las obras de los tramos filtrados (si hay filtros de año, tipo, código o enlace, solo las obras que los cumplen). Usa punto y coma y coma decimal para abrirse directamente en Excel en español. El archivo se genera en el navegador; no se envía nada a ningún servidor.

## Red vial estatal completa (capa de referencia)

Además de los tramos de `rutas.json`, el mapa muestra la red vial estatal completa como contexto: 64 códigos de vía (E10, E15, E35, E45A, ...) y unos 9.966 km. Esta capa se puede ocultar con la casilla "Red vial estatal completa". Al hacer clic en una vía se ve su código y su longitud aproximada, y un botón filtra los tramos con ese código.

- **Fuente:** OpenStreetMap, vías de Ecuador con etiqueta `ref` que empieza por "E". Licencia ODbL (© OpenStreetMap contributors). El MIT no publica la red como archivo descargable abierto.
- **Archivo:** `public/red-vial-osm.json` (1 MB). Para actualizarlo, ejecute `npm run datos:red-osm`. Si el servidor de Overpass está saturado, descargue la respuesta con otra herramienta y pásela como argumento: `node scripts/descargar-red-osm.mjs respuesta.json`.
- Esta capa no trae provincias, obras ni contratos: es solo contexto. Los tramos con obras están en `rutas.json`.

## Formato de rutas.json

Es el formato acordado (`actualizado`, `fuente`, `rutas[]` con `obras[]`). Además:

- `origen`, `destino`, `puntos_intermedios`, `codigo_via` y todos los campos de obra pueden faltar o ser `null`. En pantalla se muestran como "Sin información".
- Una ruta sin `lat`/`lng` en el origen **y** en el destino aparece en la lista con la marca "Sin ubicación" y no se dibuja.
- `lat` y `lng` de un mismo punto deben venir juntas.
- `tipo` admite `PUENTE`, `CARRETERA`, `VIA`, `AEROPUERTO` y `OTRO`. `estado_cruce` admite `VERIFICADO`, `ALTA`, `MEDIA`, `REVISAR` y `SIN_CODIGO`.
- Campos opcionales de obra: `codigo_obra`, `zona`, `longitud_km`, `lat` y `lng` (ubicación puntual) y `fuente` (`SERCOP` o `CATALOGO`).

Si el archivo tiene errores, la página no se queda en blanco: muestra la lista completa de problemas, por ejemplo `Ruta 12 (id "e45a-...") / origen / lat: la latitud debe estar entre -90 y 90`.

## Supuestos

- **Color de la ruta.** Es el estado de la vía del catálogo de obras: Bueno (azul), Con precaución (ámbar), Deteriorada (granate, línea más gruesa) y Sin verificar (gris, línea más fina). `REGULAR` se muestra como "Deteriorada". Con varios segmentos evaluados se usa el más desfavorable. "Sin verificar" significa que el catálogo no informa el estado, no que la vía esté bien o mal. Las obras siguen en la columna "Obras" y en el filtro "Con/Sin obras registradas".
- **Filtros de obra.** Nombre de obra, año, tipo, código de contrato y enlace se aplican a una misma obra, y la ficha, los conteos y la exportación muestran solo las obras que los cumplen. Por ejemplo, "2018 + SIN_CODIGO" exige una obra de 2018 sin código, no una obra de 2018 y otra sin código. "Sin enlace" significa que la ruta tiene al menos una obra sin enlace válido.
- **Código de contrato vacío o null.** Se trata igual que `SIN_CODIGO`.
- **Enlaces.** Solo se aceptan si empiezan por `https://`. Cualquier otro valor se muestra como "Enlace no aceptado" y cuenta como "sin enlace".
- **Buscadores.** "Nombre de obra" busca en el nombre y el código de la obra, sin necesitar datos del contrato. "Buscar" (en Más filtros) busca en el nombre del tramo, el contratista y el código de contrato. Ninguno distingue mayúsculas ni tildes.
- **Resumen superior.** Las cifras se calculan sobre las rutas visibles con los filtros actuales.
- **Ruta más cercana.** Se mide en línea recta (haversine) hasta el punto más próximo del trazado dibujado. Si una ruta aún no tiene trazado por calles, se usa la línea recta entre sus puntos.

## Limitaciones

- **Servicios públicos.** El servidor público de OSRM (`router.project-osrm.org`) y las teselas de OpenStreetMap (`tile.openstreetmap.org`) son solo para uso moderado y no ofrecen garantías de disponibilidad. Sus políticas prohíben el uso intensivo. **Para producción conviene un servidor OSRM propio o un proveedor de rutas y teselas con clave.** Las URL están en `src/lib/trazarRuta.ts` (`OSRM_URL_PUBLICA`) y en `src/lib/mapasBase.ts`.
- **Mapa satelital.** La vista "Satélite" usa Esri World Imagery con una capa de nombres de lugares encima. Las condiciones de Esri permiten un uso limitado con atribución; para uso intensivo o comercial se necesita una cuenta de ArcGIS o un proveedor con clave. Los mapas base están definidos en `src/lib/mapasBase.ts`.
- **Tiempo del primer trazado.** La cola envía como máximo 1 petición por segundo. Con 378 tramos, el primer trazado completo tarda unos 6 a 7 minutos. Mientras tanto, cada ruta se muestra con una línea provisional tenue. En las visitas siguientes se usa la caché.
- **La caché vive en localStorage** (unos 5 MB por sitio). Las geometrías se simplifican (tolerancia de unos 5 m) para que quepan. Si el espacio se agota, las rutas que no quepan se vuelven a pedir en la próxima visita. La clave incluye un hash de las coordenadas: si cambian los puntos de una ruta, se vuelve a trazar.
- **OSRM no conoce los códigos de vía.** El recorrido puede seguir otra carretera. Si la distancia de OSRM difiere más de 25 % de `longitud_km`, la ruta se marca "Revisar trazado" y se muestran ambas distancias. Añadir `puntos_intermedios` sobre la vía correcta suele corregirlo.
- **Sin conexión o con OSRM caído.** Tras 3 fallos seguidos del servidor, o si el navegador está sin conexión, se deja de consultar OSRM durante la sesión. Las rutas se dibujan con línea recta punteada y la marca "Trazado aproximado (sin OSRM)". Al recargar con conexión se vuelve a intentar.
- **Geolocalización.** Solo funciona en HTTPS o en `localhost`. Para buscar la ruta más cercana, la posición se usa solo en el navegador. Únicamente si el usuario pulsa "Cómo llegar" y confirma el aviso, se envía al servidor público de OSRM para calcular el camino en auto (distancia y tiempo estimado). No se guarda en la página.
- **Accesibilidad del mapa.** Las líneas del mapa no reciben foco con el teclado. La tabla de resultados y el panel de ficha ofrecen la misma información y permiten usar la página sin el mapa.
- **Modo oscuro.** No se incluye. El enunciado lo dejaba como opcional, y garantizar el contraste sobre las teselas claras de OpenStreetMap habría requerido otro mapa base.
- **Red de OpenStreetMap.** La puede editar cualquier persona: puede haber vías sin código, códigos desactualizados o tramos que no coinciden con la codificación oficial del MIT. La longitud es aproximada (en doble calzada se cuenta un solo sentido) y no debe usarse en lugar de la longitud oficial.
- **Contratos asociados automáticamente.** La asociación por texto puede fallar: un proceso puede mencionar una vía sin intervenirla, y muchos procesos no nombran la vía y quedan sin asociar. Las coincidencias "Revisar" deben confirmarse en la ficha del SERCOP y registrarse en `scripts/correcciones-asociaciones.json`. El buscador del SERCOP no siempre informa el monto, el contratista ni el estado de la obra; en ese caso se muestra "Sin información".
- **No son los datos oficiales del MIT.** Los tramos no coinciden con la división oficial de 378 tramos ni con sus longitudes oficiales. Si consigue ese archivo, reemplace `public/rutas.json`.
