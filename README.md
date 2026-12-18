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

   Un proceso que no menciona ni código ni nombre de vía no se asocia a ningún tramo. El código de contrato es el código del proceso en el SERCOP y el enlace abre su ficha pública.

Las descargas quedan en `datos-fuente/`; al volver a ejecutar el script solo se piden las páginas que falten.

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
- `tipo` admite `PUENTE`, `CARRETERA`, `VIA` y `AEROPUERTO`. `estado_cruce` admite `VERIFICADO`, `ALTA`, `MEDIA`, `REVISAR` y `SIN_CODIGO`.

Si el archivo tiene errores, la página no se queda en blanco: muestra la lista completa de problemas, por ejemplo `Ruta 12 (id "e45a-...") / origen / lat: la latitud debe estar entre -90 y 90`.

## Supuestos

- **Color de la ruta.** "Con obras con código" si al menos una obra tiene un código distinto de `SIN_CODIGO`. "Con obras sin código" si tiene obras y ninguna tiene código. "Sin obras" en otro caso. Una ruta mixta se pinta como "con código", pero sigue apareciendo al filtrar `SIN_CODIGO`.
- **Filtros de obra.** Año, tipo, código de contrato y enlace se aplican a una misma obra. Por ejemplo, "2018 + SIN_CODIGO" exige una obra de 2018 sin código, no una obra de 2018 y otra sin código. "Sin enlace" significa que la ruta tiene al menos una obra sin enlace válido.
- **Código de contrato vacío o null.** Se trata igual que `SIN_CODIGO`.
- **Enlaces.** Solo se aceptan si empiezan por `https://`. Cualquier otro valor se muestra como "Enlace no aceptado" y cuenta como "sin enlace".
- **Buscador.** Busca en el nombre del tramo, el contratista y el código de contrato, sin distinguir mayúsculas ni tildes.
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
- **Contratos asociados automáticamente.** La asociación por texto puede fallar: un proceso puede mencionar una vía sin intervenirla, y muchos procesos no nombran la vía y quedan sin asociar. Las coincidencias "Revisar" deben confirmarse en la ficha del SERCOP. El buscador del SERCOP no siempre informa el monto, el contratista ni el estado de la obra; en ese caso se muestra "Sin información".
- **No son los datos oficiales del MIT.** Los tramos no coinciden con la división oficial de 378 tramos ni con sus longitudes oficiales. Si consigue ese archivo, reemplace `public/rutas.json`.
