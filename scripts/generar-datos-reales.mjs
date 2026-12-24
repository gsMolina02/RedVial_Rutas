// Genera public/rutas.json con datos reales y públicos:
//   - Tramos: vías de la red estatal según OpenStreetMap (ODbL), divididas por provincia con los
//     límites provinciales de geoBoundaries (CC0). Requiere datos-fuente/segmentos-osm.json,
//     que produce "npm run datos:red-osm".
//   - Obras: procesos de contratación de entidades del MTOP/MIT publicados en los datos abiertos
//     del SERCOP (CC BY 3.0 EC), asociados a cada tramo por código de vía o nombre de vía y provincia.
//
// Uso: npm run datos:reales
// Las descargas se guardan en datos-fuente/ para no repetir peticiones al volver a ejecutar.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const CARPETA = 'datos-fuente';
const SEGMENTOS = `${CARPETA}/segmentos-osm.json`;
const PROVINCIAS_GEOJSON = `${CARPETA}/provincias-ecu.geojson`;
const CARPETA_SERCOP = `${CARPETA}/sercop`;
const SALIDA = 'public/rutas.json';

const API_GEOBOUNDARIES = 'https://www.geoboundaries.org/api/current/gbOpen/ECU/ADM1/';
const API_SERCOP = 'https://datosabiertos.compraspublicas.gob.ec/PLATAFORMA/api/search_ocds';
const PAGINA_SERCOP = 'https://datosabiertos.compraspublicas.gob.ec/PLATAFORMA/ocds/';
const AGENTE = 'visor-red-vial/0.1';
const ANIO_ACTUAL = new Date().getFullYear();

// Búsquedas en el SERCOP: las direcciones distritales del ministerio llevan "MTOP" en el nombre,
// y desde el cambio de nombre del ministerio, "MIT".
const BUSQUEDAS = [
  { termino: 'MTOP', desde: 2015 },
  { termino: 'MIT', desde: 2024 },
];

// Las 24 provincias (misma lista que src/lib/provincias.ts).
const PROVINCIAS = [
  'AZUAY',
  'BOLÍVAR',
  'CAÑAR',
  'CARCHI',
  'CHIMBORAZO',
  'COTOPAXI',
  'EL ORO',
  'ESMERALDAS',
  'GALÁPAGOS',
  'GUAYAS',
  'IMBABURA',
  'LOJA',
  'LOS RÍOS',
  'MANABÍ',
  'MORONA SANTIAGO',
  'NAPO',
  'ORELLANA',
  'PASTAZA',
  'PICHINCHA',
  'SANTA ELENA',
  'SANTO DOMINGO DE LOS TSÁCHILAS',
  'SUCUMBÍOS',
  'TUNGURAHUA',
  'ZAMORA CHINCHIPE',
];

/* ---------- Utilidades ---------- */

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9ñ]+/g, ' ')
    .trim();
}

const PROVINCIA_POR_CLAVE = new Map(PROVINCIAS.map((p) => [normalizar(p), p]));

/** Nombre canónico de la provincia a partir de un texto como "Santo Domingo de los Tsachilas". */
function provinciaCanonica(texto) {
  const clave = normalizar(texto);
  if (PROVINCIA_POR_CLAVE.has(clave)) return PROVINCIA_POR_CLAVE.get(clave);
  for (const [k, nombre] of PROVINCIA_POR_CLAVE) if (clave.includes(k)) return nombre;
  return null;
}

async function pedirJson(url, intentos = 10) {
  for (let intento = 1; intento <= intentos; intento += 1) {
    try {
      const respuesta = await fetch(url, { headers: { 'User-Agent': AGENTE } });
      const texto = await respuesta.text();
      if (respuesta.ok) return JSON.parse(texto);
      process.stdout.write(`  ${respuesta.status} en ${url}\n`);
      // 429: el servidor pide bajar el ritmo; se espera un minuto por intento.
      if (respuesta.status === 429) {
        await esperar(60000 * intento);
        continue;
      }
    } catch (error) {
      process.stdout.write(`  fallo (${error.message}) en ${url}\n`);
    }
    await esperar(3000 * 2 ** (intento - 1));
  }
  throw new Error(`No se pudo obtener ${url}`);
}

/* ---------- Provincias (geoBoundaries) ---------- */

async function obtenerProvincias() {
  if (!existsSync(PROVINCIAS_GEOJSON)) {
    process.stdout.write('Descargando límites provinciales de geoBoundaries...\n');
    const meta = await pedirJson(API_GEOBOUNDARIES);
    const geojson = await pedirJson(meta.simplifiedGeometryGeoJSON);
    writeFileSync(PROVINCIAS_GEOJSON, JSON.stringify(geojson));
  }
  const geojson = JSON.parse(readFileSync(PROVINCIAS_GEOJSON, 'utf8'));
  return geojson.features.map((f) => {
    const poligonos =
      f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    const todos = poligonos.flat(2);
    return {
      nombre: provinciaCanonica(f.properties.shapeName),
      original: f.properties.shapeName,
      poligonos,
      caja: {
        minLng: Math.min(...todos.map((p) => p[0])),
        maxLng: Math.max(...todos.map((p) => p[0])),
        minLat: Math.min(...todos.map((p) => p[1])),
        maxLat: Math.max(...todos.map((p) => p[1])),
      },
    };
  });
}

/** Punto en polígono por cruce de rayos; anillo exterior menos huecos. */
function dentroDeAnillo(lng, lat, anillo) {
  let dentro = false;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i, i += 1) {
    const [xi, yi] = anillo[i];
    const [xj, yj] = anillo[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

function provinciaDePunto(provincias, lat, lng) {
  for (const p of provincias) {
    const c = p.caja;
    if (lng < c.minLng || lng > c.maxLng || lat < c.minLat || lat > c.maxLat) continue;
    for (const [exterior, ...huecos] of p.poligonos) {
      if (dentroDeAnillo(lng, lat, exterior) && !huecos.some((h) => dentroDeAnillo(lng, lat, h))) {
        return p.nombre;
      }
    }
  }
  return null;
}

/**
 * Provincia de un segmento: la de su punto medio; si cae fuera de todas (estuarios, costa,
 * fronteras), la del primer vértice que esté dentro de alguna; si ninguno lo está, la
 * provincia con el vértice de límite más cercano al punto medio.
 */
function provinciaDeSegmento(provincias, linea) {
  const [lat, lng] = linea[Math.floor(linea.length / 2)];
  const directa = provinciaDePunto(provincias, lat, lng);
  if (directa) return directa;
  for (const [latV, lngV] of linea) {
    const provincia = provinciaDePunto(provincias, latV, lngV);
    if (provincia) return provincia;
  }
  let mejor = null;
  let menor = Infinity;
  for (const p of provincias) {
    for (const [exterior] of p.poligonos) {
      for (const [x, y] of exterior) {
        const d = (x - lng) ** 2 + (y - lat) ** 2;
        if (d < menor) {
          menor = d;
          mejor = p.nombre;
        }
      }
    }
  }
  return mejor;
}

/* ---------- Tramos por vía y provincia ---------- */

function construirTramos(provincias) {
  const segmentos = JSON.parse(readFileSync(SEGMENTOS, 'utf8'));
  const tramos = new Map();
  for (const segmento of segmentos) {
    const provincia = provinciaDeSegmento(provincias, segmento.linea);
    for (const codigo of segmento.codigos) {
      const clave = `${codigo}|${provincia ?? ''}`;
      const tramo = tramos.get(clave) ?? {
        codigo,
        provincia,
        largo: 0,
        lineas: [],
        nombres: new Map(),
      };
      tramo.largo += segmento.largo_km;
      tramo.lineas.push(segmento.linea);
      if (segmento.nombre) {
        tramo.nombres.set(
          segmento.nombre,
          (tramo.nombres.get(segmento.nombre) ?? 0) + segmento.largo_km,
        );
      }
      tramos.set(clave, tramo);
    }
  }
  return [...tramos.values()].map((t) => ({
    ...t,
    nombres: [...t.nombres].sort((a, b) => b[1] - a[1]).map(([nombre]) => nombre),
  }));
}

/* ---------- Contratos (SERCOP) ---------- */

async function descargarSercop() {
  mkdirSync(CARPETA_SERCOP, { recursive: true });
  const registros = new Map();
  for (const { termino, desde } of BUSQUEDAS) {
    for (let anio = desde; anio <= ANIO_ACTUAL; anio += 1) {
      for (let pagina = 1; ; pagina += 1) {
        const archivo = `${CARPETA_SERCOP}/${termino}-${anio}-${pagina}.json`;
        let datos;
        if (existsSync(archivo)) {
          datos = JSON.parse(readFileSync(archivo, 'utf8'));
        } else {
          const url = `${API_SERCOP}?year=${anio}&search=${encodeURIComponent(termino)}&page=${pagina}`;
          datos = await pedirJson(url);
          writeFileSync(archivo, JSON.stringify(datos));
          await esperar(2000); // Uso moderado: una petición cada 2 segundos.
        }
        for (const registro of datos.data ?? []) registros.set(registro.ocid, registro);
        process.stdout.write(`SERCOP ${termino} ${anio}: página ${pagina} de ${datos.pages}\r`);
        if (!datos.pages || pagina >= datos.pages) break;
      }
      process.stdout.write('\n');
    }
  }
  return [...registros.values()];
}

const PATRON_ENTIDAD = /\bmtop\b|\bmit\b|ministerio de transporte|ministerio de infraestructura/;
const PATRON_OBRA_VIAL =
  /\b(via|vias|vial|viales|carretera|carreteras|puente|puentes|calzada|asfalt\w*|rehabilitacion|talud\w*|derrumbe\w*|alcantarill\w*|senaliz\w*|tramo|tramos|bacheo|pavimento|troncal|panamericana|paso lateral)\b/;
const PATRON_CODIGO = /\be\s?-?\s?(\d{1,3}[a-c]?)\b/g;
const PREFIJOS_NOMBRE =
  /^(via|avenida|av|carretera|troncal de la|troncal del|troncal|calle|autopista|paso lateral de|paso lateral|ruta del|ruta de la)\s+/;

/** Partes distintivas de los nombres de un tramo (por ejemplo "narupa loreto"). */
function nombresDistintivos(nombres) {
  return nombres
    .slice(0, 6)
    .map((nombre) => normalizar(nombre).replace(PREFIJOS_NOMBRE, ''))
    .filter((nucleo) => nucleo.split(' ').length >= 2 && nucleo.length >= 10);
}

function tipoDeObra(texto) {
  if (/\bpuentes?\b/.test(texto)) return 'PUENTE';
  if (/\baeropuerto\b/.test(texto)) return 'AEROPUERTO';
  if (/\bcarreteras?\b|\btroncal\b|\bpanamericana\b/.test(texto)) return 'CARRETERA';
  return 'VIA';
}

function recortar(texto, maximo) {
  const limpio = String(texto ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  return limpio.length > maximo ? `${limpio.slice(0, maximo - 3).trimEnd()}...` : limpio;
}

function crearObra(registro, coincidencia) {
  const monto = Number(registro.amount);
  const descripcion = [
    recortar(registro.description, 600),
    `Entidad: ${registro.buyer}.`,
    registro.internal_type ? `Tipo de proceso: ${registro.internal_type}.` : '',
    `Asociado a este tramo ${coincidencia}.`,
  ]
    .filter(Boolean)
    .join(' ');
  return {
    nombre: recortar(registro.description || registro.title, 140) || null,
    descripcion,
    anio: Number.isInteger(registro.year) ? registro.year : null,
    tipo: tipoDeObra(normalizar(registro.description)),
    estado_obra: null,
    monto_contrato: Number.isFinite(monto) && registro.amount !== null ? monto : null,
    contratista: registro.suppliers || null,
    codigo_contrato: registro.ocid.replace(/^ocds-[a-z0-9]+-/, ''),
    estado_cruce: coincidencia.startsWith('por código') ? 'ALTA' : 'REVISAR',
    link: `${PAGINA_SERCOP}${encodeURIComponent(registro.ocid)}`,
    fuente: 'SERCOP',
  };
}

/** Asocia cada proceso vial a los tramos de su provincia por código de vía o por nombre. */
function asociarContratos(tramos, registros) {
  const porClave = new Map(tramos.map((t) => [`${t.codigo}|${t.provincia}`, t]));
  const codigosConocidos = new Set(tramos.map((t) => t.codigo));
  const distintivos = new Map(tramos.map((t) => [t, nombresDistintivos(t.nombres)]));
  let viales = 0;
  let asociados = 0;

  for (const registro of registros) {
    if (!PATRON_ENTIDAD.test(normalizar(registro.buyer))) continue;
    const texto = normalizar(`${registro.title ?? ''} ${registro.description ?? ''}`);
    if (!PATRON_OBRA_VIAL.test(texto)) continue;
    viales += 1;

    const provincias = new Set(
      [provinciaCanonica(registro.region), provinciaCanonica(registro.buyer)].filter(Boolean),
    );
    const codigos = new Set(
      [...texto.matchAll(PATRON_CODIGO)]
        .map((m) => `E${m[1].toUpperCase()}`)
        .filter((codigo) => codigosConocidos.has(codigo)),
    );

    const destinos = new Map();
    for (const codigo of codigos) {
      for (const provincia of provincias) {
        const tramo = porClave.get(`${codigo}|${provincia}`);
        if (tramo) destinos.set(tramo, `por código de vía ${codigo} y provincia ${provincia}`);
      }
    }
    if (destinos.size === 0) {
      for (const tramo of tramos) {
        if (!provincias.has(tramo.provincia)) continue;
        const nombre = distintivos.get(tramo).find((n) => ` ${texto} `.includes(` ${n} `));
        if (nombre) destinos.set(tramo, `por nombre de vía ("${nombre}") y provincia; revisar`);
      }
    }
    for (const [tramo, coincidencia] of destinos) {
      tramo.obras ??= [];
      tramo.obras.push(crearObra(registro, coincidencia));
    }
    if (destinos.size > 0) asociados += 1;
  }
  return { viales, asociados };
}

/* ---------- Correcciones manuales ---------- */

const CORRECCIONES = new URL('./correcciones-asociaciones.json', import.meta.url);

/** Aplica scripts/correcciones-asociaciones.json: confirma (VERIFICADO) o descarta asociaciones. */
function aplicarCorrecciones(tramos) {
  if (!existsSync(CORRECCIONES)) return { confirmadas: 0, descartadas: 0 };
  const { confirmar = [], descartar = [] } = JSON.parse(readFileSync(CORRECCIONES, 'utf8'));
  const coincide = (regla, tramo, obra) =>
    regla.codigo_contrato === obra.codigo_contrato &&
    (!regla.codigo_via || regla.codigo_via === tramo.codigo) &&
    (!regla.provincia || regla.provincia === tramo.provincia);
  let confirmadas = 0;
  let descartadas = 0;
  for (const tramo of tramos) {
    if (!tramo.obras) continue;
    tramo.obras = tramo.obras.filter((obra) => {
      if (descartar.some((regla) => coincide(regla, tramo, obra))) {
        descartadas += 1;
        return false;
      }
      return true;
    });
    for (const obra of tramo.obras) {
      if (confirmar.some((regla) => coincide(regla, tramo, obra))) {
        obra.estado_cruce = 'VERIFICADO';
        obra.descripcion = obra.descripcion.replace(
          /; revisar\.$/,
          '; asociación revisada manualmente.',
        );
        confirmadas += 1;
      }
    }
  }
  return { confirmadas, descartadas };
}

/* ---------- Salida ---------- */

const slug = (texto) => normalizar(texto).replace(/\s+/g, '-');

function titulo(texto) {
  return texto.toLowerCase().replace(/(^|\s)\S/g, (l) => l.toUpperCase());
}

mkdirSync(CARPETA, { recursive: true });
if (!existsSync(SEGMENTOS)) {
  process.stderr.write(`Falta ${SEGMENTOS}. Ejecute antes "npm run datos:red-osm".\n`);
  process.exit(1);
}

const provincias = await obtenerProvincias();
const sinNombre = provincias.filter((p) => !p.nombre).map((p) => p.original);
if (sinNombre.length > 0)
  process.stdout.write(`Provincias sin equivalencia: ${sinNombre.join(', ')}\n`);

const tramos = construirTramos(provincias);
const registros = await descargarSercop();
const { viales, asociados } = asociarContratos(tramos, registros);
const { confirmadas, descartadas } = aplicarCorrecciones(tramos);

const rutas = tramos
  .sort(
    (a, b) =>
      a.codigo.localeCompare(b.codigo, 'es', { numeric: true }) ||
      (a.provincia ?? '').localeCompare(b.provincia ?? '', 'es'),
  )
  .map((t) => ({
    id: `${t.codigo.toLowerCase()}-${t.provincia ? slug(t.provincia) : 'sin-provincia'}`,
    provincia: t.provincia,
    nombre: t.nombres[0] ?? `Vía ${t.codigo}${t.provincia ? ` en ${titulo(t.provincia)}` : ''}`,
    codigo_via: t.codigo,
    longitud_km: Math.round(t.largo * 100) / 100,
    longitud_fuente: 'OSM',
    geometria: t.lineas,
    obras: (t.obras ?? []).sort((a, b) => (b.anio ?? 0) - (a.anio ?? 0)),
  }));

writeFileSync(
  SALIDA,
  JSON.stringify({
    actualizado: new Date().toISOString().slice(0, 10),
    fuente:
      'Tramos: OpenStreetMap (ODbL) por provincia según geoBoundaries (CC0). Obras: datos abiertos del SERCOP (CC BY 3.0 EC), asociadas automáticamente por código o nombre de vía y provincia, con revisión manual de los casos dudosos.',
    rutas,
  }),
);

const conObras = rutas.filter((r) => r.obras.length > 0).length;
process.stdout.write(
  `Guardado ${SALIDA}: ${rutas.length} tramos, ${conObras} con obras. ` +
    `Procesos del SERCOP: ${registros.length} descargados, ${viales} viales del MTOP/MIT, ${asociados} asociados a tramos. Correcciones manuales: ${confirmadas} confirmadas, ${descartadas} descartadas.\n`,
);
