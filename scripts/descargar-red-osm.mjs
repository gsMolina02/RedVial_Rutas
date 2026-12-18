// Descarga de OpenStreetMap (Overpass API) las vías de Ecuador con código de la red vial
// estatal (ref E10, E35, E45A, ...) y genera public/red-vial-osm.json para la capa de referencia.
//
// Uso: npm run datos:red-osm
//      node scripts/descargar-red-osm.mjs respuesta.json   (procesa una respuesta de Overpass ya descargada)
// Los datos de OpenStreetMap están bajo licencia ODbL: © OpenStreetMap contributors.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

// Servidor principal y espejo; se prueban en orden con reintentos.
const SERVIDORES = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
const SALIDA = 'public/red-vial-osm.json';
// Segmentos con su nombre, para generar los tramos por provincia (scripts/generar-datos-reales.mjs).
const SALIDA_SEGMENTOS = 'datos-fuente/segmentos-osm.json';
// Tolerancia de simplificación en grados (unos 20 m): suficiente para ver la red completa.
const TOLERANCIA = 0.0002;
const TIPOS_EXCLUIDOS = new Set(['path', 'service', 'residential', 'footway', 'track']);
const PATRON_CODIGO = /^E\d+[A-Z]?$/;
const RADIO_TIERRA_KM = 6371.0088;

const consulta = `[out:json][timeout:180];
area["ISO3166-1"="EC"][admin_level=2]->.ec;
way["highway"]["ref"~"^E ?[0-9]"](area.ec);
out geom;`;

/** Códigos válidos de una etiqueta ref, por ejemplo "E35;E20" o "E 45A". */
function codigosDe(ref) {
  return ref
    .split(';')
    .map((parte) => parte.replace(/\s+/g, '').toUpperCase())
    .filter((codigo) => PATRON_CODIGO.test(codigo));
}

function distanciaKm(a, b) {
  const rad = (g) => (g * Math.PI) / 180;
  const h =
    Math.sin(rad(b[0] - a[0]) / 2) ** 2 +
    Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  return 2 * RADIO_TIERRA_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

function largoKm(linea) {
  let total = 0;
  for (let i = 1; i < linea.length; i += 1) total += distanciaKm(linea[i - 1], linea[i]);
  return total;
}

/** Ramer-Douglas-Peucker iterativo sobre pares [lat, lng]. */
function simplificar(puntos) {
  if (puntos.length <= 2) return puntos;
  const conservar = new Uint8Array(puntos.length);
  conservar[0] = 1;
  conservar[puntos.length - 1] = 1;
  const pendientes = [[0, puntos.length - 1]];
  while (pendientes.length > 0) {
    const [inicio, fin] = pendientes.pop();
    const [ay, ax] = puntos[inicio];
    const [by, bx] = puntos[fin];
    const dx = bx - ax;
    const dy = by - ay;
    const largo2 = dx * dx + dy * dy;
    let maximo = 0;
    let indice = -1;
    for (let i = inicio + 1; i < fin; i += 1) {
      const [py, px] = puntos[i];
      const t =
        largo2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / largo2));
      const d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
      if (d > maximo) {
        maximo = d;
        indice = i;
      }
    }
    if (indice !== -1 && maximo > TOLERANCIA) {
      conservar[indice] = 1;
      pendientes.push([inicio, indice], [indice, fin]);
    }
  }
  return puntos.filter((_, i) => conservar[i] === 1);
}

const redondear = (v) => Math.round(v * 1e5) / 1e5;

/** Pide la consulta a cada servidor, hasta 2 veces, y devuelve el primer JSON válido. */
async function consultarOverpass() {
  for (let intento = 1; intento <= 4; intento += 1) {
    for (const servidor of SERVIDORES) {
      process.stdout.write(`Consultando ${servidor} (intento ${intento})...\n`);
      try {
        const respuesta = await fetch(servidor, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'visor-red-vial/0.1',
          },
          body: new URLSearchParams({ data: consulta }),
        });
        if (respuesta.ok) return JSON.parse(await respuesta.text());
        process.stdout.write(`  respondió ${respuesta.status}\n`);
      } catch (error) {
        process.stdout.write(`  sin respuesta: ${error.message}\n`);
      }
    }
    // Espera progresiva: 15, 30 y 60 s. Overpass pide reintentar así cuando está saturado.
    if (intento < 4)
      await new Promise((resolver) => setTimeout(resolver, 15000 * 2 ** (intento - 1)));
  }
  process.stderr.write('Ningún servidor de Overpass respondió. Intente más tarde.\n');
  process.exit(1);
}

const archivoLocal = process.argv[2];
const { elements } = archivoLocal
  ? JSON.parse(readFileSync(archivoLocal, 'utf8'))
  : await consultarOverpass();

const vias = new Map();
const segmentos = [];
for (const via of elements) {
  if (via.type !== 'way' || !via.geometry || TIPOS_EXCLUIDOS.has(via.tags.highway)) continue;
  const completa = via.geometry.map((p) => [p.lat, p.lon]);
  // En doble calzada cada sentido es una vía "oneway": se cuenta la mitad para no duplicar.
  const factor = via.tags.oneway === 'yes' ? 0.5 : 1;
  const largo = largoKm(completa) * factor;
  const linea = simplificar(completa).map(([lat, lng]) => [redondear(lat), redondear(lng)]);
  const codigos = codigosDe(via.tags.ref);
  if (codigos.length > 0) {
    segmentos.push({ codigos, nombre: via.tags.name?.trim() || null, largo_km: largo, linea });
  }
  for (const codigo of codigos) {
    const actual = vias.get(codigo) ?? { codigo, longitud_km: 0, lineas: [], nombres: new Map() };
    actual.longitud_km += largo;
    actual.lineas.push(linea);
    // Nombres de la vía (etiqueta name), ponderados por longitud para quedarse con los principales.
    const nombre = via.tags.name?.trim();
    if (nombre) actual.nombres.set(nombre, (actual.nombres.get(nombre) ?? 0) + largo);
    vias.set(codigo, actual);
  }
}

const ordenadas = [...vias.values()]
  .map((v) => ({
    codigo: v.codigo,
    nombres: [...v.nombres]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([nombre]) => nombre),
    longitud_km: Math.round(v.longitud_km * 10) / 10,
    lineas: v.lineas,
  }))
  .sort((a, b) => a.codigo.localeCompare(b.codigo, 'es', { numeric: true }));

const resultado = {
  fuente: 'OpenStreetMap, vías de Ecuador con código de la red vial estatal (etiqueta ref)',
  licencia: '© OpenStreetMap contributors, ODbL',
  descargado: new Date().toISOString().slice(0, 10),
  vias: ordenadas,
};
writeFileSync(SALIDA, JSON.stringify(resultado));
mkdirSync('datos-fuente', { recursive: true });
writeFileSync(SALIDA_SEGMENTOS, JSON.stringify(segmentos));
const totalKm = ordenadas.reduce((suma, v) => suma + v.longitud_km, 0);
process.stdout.write(
  `Guardado ${SALIDA}: ${ordenadas.length} códigos de vía, ${Math.round(totalKm)} km aproximados.\n`,
);
