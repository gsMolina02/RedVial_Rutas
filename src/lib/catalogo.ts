import type { Coordenada, EstadoVial, EvaluacionVial, Obra, Ruta, TipoObra } from '../types/rutas';
import { enlaceSeguro } from './enlaces';
import { formatearKm, formatearNumero } from './formato';
import { PROVINCIAS_ECUADOR } from './provincias';
import { obraTieneCodigo, peorEstado } from './ruta';
import { normalizarTexto } from './texto';
import { leerZona, provinciaEnZona, zonaPorId } from './zonas';

/*
 * Catálogo de obras viales importado desde Excel. Cada fila es una obra o un tramo de una obra:
 * varias filas con el mismo código de obra son los tramos de esa obra. Las filas se unen al
 * tramo del visor de su código de vía y provincia, y su estado de la vía da el color del tramo.
 * Las filas con errores se omiten y se informan; las válidas se usan.
 */

export type ClaveColumna =
  | 'codigo_obra'
  | 'nombre'
  | 'tramo'
  | 'codigo_via'
  | 'longitud_km'
  | 'provincia'
  | 'zona'
  | 'estado_vial'
  | 'tramo_oficial'
  | 'via_oficial'
  | 'longitud_oficial'
  | 'clasificacion'
  | 'tipo_calzada'
  | 'carriles'
  | 'ancho'
  | 'tipo'
  | 'anio'
  | 'lat'
  | 'lng'
  | 'codigo_contrato'
  | 'link';

export interface ColumnaCatalogo {
  clave: ClaveColumna;
  /** Encabezado de la plantilla. */
  titulo: string;
  obligatoria: boolean;
  ayuda: string;
  /** Otros encabezados aceptados (se comparan sin tildes, mayúsculas ni signos). */
  alias: string[];
}

export const COLUMNAS_CATALOGO: ColumnaCatalogo[] = [
  {
    clave: 'codigo_obra',
    titulo: 'Código de obra',
    obligatoria: false,
    ayuda: 'Código interno de la obra. Repítalo en cada fila si la obra tiene varios tramos.',
    alias: ['codigo obra', 'cod obra', 'codigo'],
  },
  {
    clave: 'nombre',
    titulo: 'Nombre de obra',
    obligatoria: true,
    ayuda: 'Nombre o descripción corta de la obra.',
    alias: ['nombre obra', 'obra', 'nombre'],
  },
  {
    clave: 'tramo',
    titulo: 'Tramo',
    obligatoria: false,
    ayuda: 'Nombre del tramo de la obra, por ejemplo "Pelileo - Baños".',
    alias: ['nombre del tramo', 'nombre tramo'],
  },
  {
    clave: 'codigo_via',
    titulo: 'Código de vía',
    obligatoria: true,
    ayuda:
      'Código de la vía estatal, por ejemplo E30. Varias vías se separan con "/". Si no se conoce, escriba SIN_DATO; si la obra no es una vía, NO_APLICA.',
    alias: ['codigo via', 'via', 'ruta', 'red vial ubicacion', 'red vial'],
  },
  {
    clave: 'longitud_km',
    titulo: 'Longitud (km)',
    obligatoria: false,
    ayuda: 'Longitud de la obra o del tramo en kilómetros.',
    alias: ['longitud km', 'longitud'],
  },
  {
    clave: 'provincia',
    titulo: 'Provincia',
    obligatoria: false,
    ayuda:
      'Una de las 24 provincias del Ecuador. Sin provincia, la obra se une al tramo solo si su vía está en una sola provincia.',
    alias: ['provincia mit'],
  },
  {
    clave: 'zona',
    titulo: 'Zona',
    obligatoria: false,
    ayuda: 'Zona administrativa: "Zona 3" o solo "3".',
    alias: ['zona administrativa', 'zonal', 'zona mit'],
  },
  {
    clave: 'estado_vial',
    titulo: 'Estado de la vía',
    obligatoria: false,
    ayuda:
      'BUENO, CIRCULE CON PRECAUCIÓN o DETERIORADA (REGULAR se muestra como deteriorada). Si no se conoce, SIN_VERIFICAR.',
    alias: ['estado vial', 'estado de la via'],
  },
  {
    clave: 'tramo_oficial',
    titulo: 'Tramo oficial MIT',
    obligatoria: false,
    ayuda: 'Nombre del tramo oficial del MIT al que corresponde el estado de la vía.',
    alias: ['tramo oficial mit', 'tramo oficial'],
  },
  {
    clave: 'via_oficial',
    titulo: 'Código de vía MIT',
    obligatoria: false,
    ayuda: 'Código de vía del tramo oficial. Si existe, se usa en lugar de "Código de vía".',
    alias: ['rve mit', 'codigo via mit', 'via mit'],
  },
  {
    clave: 'longitud_oficial',
    titulo: 'Longitud oficial MIT (km)',
    obligatoria: false,
    ayuda: 'Longitud del tramo oficial en kilómetros.',
    alias: ['longitud mit km', 'longitud mit', 'longitud oficial'],
  },
  {
    clave: 'clasificacion',
    titulo: 'Clasificación vial',
    obligatoria: false,
    ayuda: 'Por ejemplo ARTERIAL o COLECTORA.',
    alias: ['clasificacion vial', 'clasificacion'],
  },
  {
    clave: 'tipo_calzada',
    titulo: 'Tipo de calzada',
    obligatoria: false,
    ayuda: 'Por ejemplo PAVIMENTO FLEXIBLE, PAVIMENTO RÍGIDO o LASTRE.',
    alias: ['tipo calzada'],
  },
  {
    clave: 'carriles',
    titulo: 'Número de carriles',
    obligatoria: false,
    ayuda: 'Número entero, por ejemplo 2.',
    alias: ['numero carriles', 'numero de carriles', 'carriles'],
  },
  {
    clave: 'ancho',
    titulo: 'Ancho de calzada (m)',
    obligatoria: false,
    ayuda: 'Ancho de la calzada en metros.',
    alias: ['ancho calzada', 'ancho de calzada', 'ancho'],
  },
  {
    clave: 'tipo',
    titulo: 'Tipo de obra',
    obligatoria: false,
    ayuda: 'Puente, carretera, vía u otro. Si falta, se deduce del nombre de la obra.',
    alias: ['tipo'],
  },
  {
    clave: 'anio',
    titulo: 'Año',
    obligatoria: false,
    ayuda: 'Año de la obra o de su contrato, por ejemplo 2024.',
    alias: ['ano', 'anio', 'ano contrato historico', 'ano contrato'],
  },
  {
    clave: 'lat',
    titulo: 'Latitud',
    obligatoria: false,
    ayuda: 'Ubicación de la obra en grados decimales, por ejemplo -1.3967.',
    alias: ['lat'],
  },
  {
    clave: 'lng',
    titulo: 'Longitud geográfica',
    obligatoria: false,
    ayuda: 'Ubicación de la obra en grados decimales, por ejemplo -78.4239.',
    alias: ['lng', 'lon'],
  },
  {
    clave: 'codigo_contrato',
    titulo: 'Código de contrato',
    obligatoria: false,
    ayuda: 'Opcional. Si coincide con un contrato del SERCOP, se unen en una sola obra.',
    alias: ['codigo contrato', 'contrato'],
  },
  {
    clave: 'link',
    titulo: 'Enlace',
    obligatoria: false,
    ayuda: 'Opcional. Enlace de respaldo que empiece por https://.',
    alias: ['link', 'url', 'enlace de respaldo'],
  },
];

/** Texto con el que terminan las celdas de la fila de ayuda de la plantilla. */
export const FIN_FILA_AYUDA = '(Borre esta fila.)';

/** Máximo de filas aceptadas, para no bloquear el navegador con archivos enormes. */
export const MAXIMO_FILAS = 20000;

export interface ObraCatalogo {
  /** Número de fila en la hoja (la primera fila de datos después del encabezado es la 2). */
  fila: number;
  codigo_obra: string | null;
  nombre: string;
  tramo: string | null;
  /** Códigos de vía estatal de la fila (puede haber varios, como "E35 / E50"). */
  vias: string[];
  longitud_km: number | null;
  provincia: string | null;
  zona: string | null;
  estado_vial: EstadoVial | null;
  tramo_oficial: string | null;
  longitud_oficial_km: number | null;
  clasificacion: string | null;
  tipo_calzada: string | null;
  carriles: number | null;
  ancho_m: number | null;
  tipo: TipoObra | null;
  anio: number | null;
  coordenada: Coordenada | null;
  codigo_contrato: string | null;
  link: string | null;
}

export interface LecturaCatalogo {
  obras: ObraCatalogo[];
  /** Filas omitidas o problemas del archivo. */
  errores: string[];
  /** Datos que se aceptaron con alguna observación. */
  avisos: string[];
  filasLeidas: number;
  /** Obras distintas (por código de obra) entre las filas válidas. */
  obrasDistintas: number;
  /** Filas que no son de la red vial estatal y no se muestran. */
  excluidas: { noAplica: number; otraRed: number };
}

type Celda = string | number | boolean | Date | null | undefined;

/** Texto comparable: sin tildes ni mayúsculas, y con espacios en lugar de signos. */
function clave(valor: string): string {
  return normalizarTexto(valor)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Valores que el catálogo usa para decir que no hay dato. */
const SIN_DATO = new Set(['sin dato', 'sin datos', 'por validar', 'sin verificar', 's d', 'nd']);
const NO_APLICA = new Set(['no aplica', 'n a', 'na']);

function texto(celda: Celda): string | null {
  if (celda === null || celda === undefined) return null;
  const valor = (celda instanceof Date ? celda.toISOString().slice(0, 10) : String(celda)).trim();
  return valor === '' ? null : valor;
}

/** Texto con dato: null si está vacío o es SIN_DATO, POR_VALIDAR, NO_APLICA... */
function textoConDato(celda: Celda): string | null {
  const valor = texto(celda);
  if (valor === null) return null;
  const k = clave(valor);
  return SIN_DATO.has(k) || NO_APLICA.has(k) ? null : valor;
}

/** Nombres del catálogo escritos con guiones bajos: "VIA_LOJA_CATAMAYO" -> "VIA LOJA CATAMAYO". */
function legible(valor: string | null): string | null {
  if (valor === null) return null;
  const resultado = valor.replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
  return resultado === '' ? null : resultado;
}

/** Número desde Excel: acepta números y textos como "12,5" o "1.234,5"; SIN_DATO es null. */
function numero(celda: Celda): number | null | 'invalido' {
  if (celda === null || celda === undefined || celda === '') return null;
  if (typeof celda === 'number') return Number.isFinite(celda) ? celda : 'invalido';
  if (textoConDato(celda) === null) return null;
  let valor = String(celda).trim().replace(/\s/g, '');
  if (valor === '') return null;
  if (valor.includes(',') && valor.includes('.'))
    valor = valor.replace(/\./g, '').replace(',', '.');
  else valor = valor.replace(',', '.');
  const resultado = Number(valor);
  return Number.isFinite(resultado) ? resultado : 'invalido';
}

/** "E-30", "e 30", "E30" -> "E30". null si no tiene la forma de un código de vía estatal. */
export function normalizarCodigoVia(valor: string | null): string | null {
  if (valor === null) return null;
  const codigo = valor.toUpperCase().replace(/[\s-]/g, '');
  return /^E\d{1,3}[A-Z]?$/.test(codigo) ? codigo : null;
}

export type LecturaVias =
  | { tipo: 'vias'; vias: string[] }
  | { tipo: 'sin-dato' }
  | { tipo: 'no-aplica' }
  | { tipo: 'otra-red' }
  | { tipo: 'invalido'; texto: string };

/** Lee "E35", "E35 / E50", "SIN_DATO", "NO_APLICA" o "RED VIAL LOCAL". */
export function leerVias(valor: string | null): LecturaVias {
  if (valor === null) return { tipo: 'sin-dato' };
  const k = clave(valor);
  if (SIN_DATO.has(k)) return { tipo: 'sin-dato' };
  if (NO_APLICA.has(k)) return { tipo: 'no-aplica' };
  if (k.startsWith('red vial')) return { tipo: 'otra-red' };
  // "E582 / RED VIAL URBANA": se toma la vía estatal y se ignora la otra red.
  const partes = valor
    .split(/[/;,]/)
    .map((p) => p.trim())
    .filter((p) => p !== '' && !clave(p).startsWith('red vial'));
  const vias = partes.map(normalizarCodigoVia);
  if (vias.length === 0 || vias.some((v) => v === null)) return { tipo: 'invalido', texto: valor };
  return { tipo: 'vias', vias: [...new Set(vias as string[])] };
}

/** Nombres abreviados que usa el catálogo. */
const ALIAS_PROVINCIA: Record<string, string> = {
  zamora: 'ZAMORA CHINCHIPE',
  'santo domingo': 'SANTO DOMINGO DE LOS TSÁCHILAS',
};

function provinciaCanonica(valor: string): string | null {
  const buscada = normalizarTexto(valor).replace(/\s+/g, ' ').trim();
  return (
    PROVINCIAS_ECUADOR.find((p) => normalizarTexto(p) === buscada) ??
    ALIAS_PROVINCIA[buscada] ??
    null
  );
}

/**
 * Estado de la vía del catálogo: BUENO, CIRCULE CON PRECAUCIÓN y REGULAR (deteriorada).
 * null si no hay dato; undefined si el texto no se reconoce.
 */
export function leerEstadoVial(valor: string | null): EstadoVial | null | undefined {
  if (valor === null) return null;
  const k = clave(valor);
  if (SIN_DATO.has(k) || NO_APLICA.has(k)) return null;
  if (k === 'bueno' || k === 'buena') return 'bueno';
  if (k.includes('precaucion')) return 'precaucion';
  if (['regular', 'malo', 'mala', 'deteriorada', 'deteriorado'].includes(k)) return 'deteriorada';
  return undefined;
}

function tipoDeObra(valor: string | null): TipoObra | null {
  if (valor === null) return null;
  const t = normalizarTexto(valor).replace(/_/g, ' ');
  if (t.includes('puente')) return 'PUENTE';
  if (t.includes('aeropuerto')) return 'AEROPUERTO';
  if (t.includes('carretera') || t.includes('troncal')) return 'CARRETERA';
  if (/\bvias?\b|\bvial\b/.test(t)) return 'VIA';
  return 'OTRO';
}

/** Busca la fila de encabezados (la primera con al menos dos columnas reconocidas). */
function ubicarEncabezados(
  filas: Celda[][],
): { indiceFila: number; columnas: Map<ClaveColumna, number> } | null {
  for (let i = 0; i < Math.min(filas.length, 10); i += 1) {
    const columnas = new Map<ClaveColumna, number>();
    (filas[i] ?? []).forEach((celda, indice) => {
      const valor = texto(celda);
      if (valor === null) return;
      const encabezado = clave(valor);
      const columna = COLUMNAS_CATALOGO.find(
        (c) =>
          clave(c.titulo) === encabezado || c.alias.some((alias) => clave(alias) === encabezado),
      );
      if (columna && !columnas.has(columna.clave)) columnas.set(columna.clave, indice);
    });
    if (columnas.size >= 2) return { indiceFila: i, columnas };
  }
  return null;
}

/** Valida las filas de la primera hoja del Excel y las convierte en obras del catálogo. */
export function leerCatalogo(filas: Celda[][]): LecturaCatalogo {
  const errores: string[] = [];
  const avisos: string[] = [];
  const excluidas = { noAplica: 0, otraRed: 0 };
  const vacia = (mensaje: string): LecturaCatalogo => ({
    obras: [],
    errores: [mensaje],
    avisos,
    filasLeidas: 0,
    obrasDistintas: 0,
    excluidas,
  });
  const encabezados = ubicarEncabezados(filas);
  if (!encabezados) {
    return vacia(
      'No se encontraron los encabezados del catálogo. Use la plantilla: la primera fila debe tener "Nombre de obra", "Código de vía" y las demás columnas.',
    );
  }
  const { indiceFila, columnas } = encabezados;
  const faltantes = COLUMNAS_CATALOGO.filter((c) => c.obligatoria && !columnas.has(c.clave));
  if (faltantes.length > 0) {
    return vacia(
      `Faltan columnas obligatorias: ${faltantes.map((c) => `"${c.titulo}"`).join(', ')}.`,
    );
  }

  const datos = filas.slice(indiceFila + 1);
  if (datos.length > MAXIMO_FILAS) {
    return vacia(
      `El archivo tiene ${formatearNumero(datos.length)} filas; el máximo es ${formatearNumero(MAXIMO_FILAS)}.`,
    );
  }

  const obras: ObraCatalogo[] = [];
  const nombresPorCodigo = new Map<string, { nombre: string; fila: number }>();
  const estadosDesconocidos = new Set<string>();
  let filasLeidas = 0;

  datos.forEach((celdas, desplazamiento) => {
    const fila = indiceFila + desplazamiento + 2;
    const valor = (k: ClaveColumna): Celda => {
      const indice = columnas.get(k);
      return indice === undefined ? null : celdas[indice];
    };
    if (celdas.every((celda) => texto(celda) === null)) return;
    // Fila de ayuda de la plantilla que no se borró.
    if (celdas.some((celda) => texto(celda)?.endsWith(FIN_FILA_AYUDA))) return;
    filasLeidas += 1;
    const problemas: string[] = [];

    const nombre = legible(texto(valor('nombre')));
    if (nombre === null) problemas.push('falta el nombre de obra');

    // La vía del tramo oficial del MIT es más precisa que la de la obra.
    const viaOficial = leerVias(texto(valor('via_oficial')));
    const viaObra = leerVias(texto(valor('codigo_via')));
    const lecturaVias = viaOficial.tipo === 'vias' ? viaOficial : viaObra;
    if (lecturaVias.tipo === 'invalido') {
      problemas.push(
        `el código de vía "${lecturaVias.texto}" no es válido (ejemplo: E30, o SIN_DATO si no se conoce)`,
      );
    }

    const provinciaTexto = textoConDato(valor('provincia'));
    const provincia = provinciaTexto === null ? null : provinciaCanonica(provinciaTexto);
    if (provinciaTexto !== null && provincia === null)
      problemas.push(`la provincia "${provinciaTexto}" no existe`);

    const numeroPositivo = (k: ClaveColumna, campo: string): number | null => {
      const n = numero(valor(k));
      if (n === 'invalido' || (typeof n === 'number' && n < 0)) {
        problemas.push(`${campo} debe ser un número positivo`);
        return null;
      }
      return n;
    };
    const longitud = numeroPositivo('longitud_km', 'la longitud');
    const longitudOficial = numeroPositivo('longitud_oficial', 'la longitud oficial');
    const carriles = numeroPositivo('carriles', 'el número de carriles');
    const ancho = numeroPositivo('ancho', 'el ancho de calzada');

    const anio = numero(valor('anio'));
    if (
      anio === 'invalido' ||
      (typeof anio === 'number' && (!Number.isInteger(anio) || anio < 1900 || anio > 2100))
    ) {
      problemas.push('el año debe ser un número entero entre 1900 y 2100');
    }

    const lat = numero(valor('lat'));
    const lng = numero(valor('lng'));
    let coordenada: Coordenada | null = null;
    if (lat === 'invalido' || lng === 'invalido') {
      problemas.push('la latitud y la longitud geográfica deben ser números');
    } else if ((lat === null) !== (lng === null)) {
      problemas.push('la latitud y la longitud geográfica deben venir juntas');
    } else if (lat !== null && lng !== null) {
      if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        problemas.push('la latitud o la longitud geográfica están fuera de rango');
      } else {
        coordenada = { lat, lng };
        if (lat < -5.1 || lat > 1.7 || lng < -92.1 || lng > -75.1) {
          avisos.push(
            `Fila ${fila}: la ubicación (${lat}, ${lng}) está fuera del Ecuador; revise si latitud y longitud están invertidas.`,
          );
        }
      }
    }

    const zonaTexto = textoConDato(valor('zona'));
    const zona = leerZona(zonaTexto);
    if (zonaTexto !== null && zona === null)
      problemas.push(`la zona "${zonaTexto}" no es válida (use "Zona 1" a "Zona 9")`);

    const estadoTexto = texto(valor('estado_vial'));
    let estado = leerEstadoVial(estadoTexto);
    if (estado === undefined) {
      if (estadoTexto) estadosDesconocidos.add(estadoTexto);
      estado = null;
    }

    if (problemas.length > 0 || nombre === null) {
      errores.push(`Fila ${fila}: ${problemas.join('; ')}. La fila no se importó.`);
      return;
    }

    // Aeropuertos, oficinas y otras obras que no son de la red vial estatal.
    if (lecturaVias.tipo === 'no-aplica') {
      excluidas.noAplica += 1;
      return;
    }
    if (lecturaVias.tipo === 'otra-red') {
      excluidas.otraRed += 1;
      return;
    }

    const codigoObra = texto(valor('codigo_obra'));
    if (codigoObra !== null) {
      const k = codigoObra.toUpperCase();
      const previo = nombresPorCodigo.get(k);
      if (previo === undefined) nombresPorCodigo.set(k, { nombre, fila });
      else if (normalizarTexto(previo.nombre) !== normalizarTexto(nombre)) {
        avisos.push(
          `Fila ${fila}: el código de obra "${codigoObra}" ya se usa en la fila ${previo.fila} con otro nombre ("${previo.nombre}").`,
        );
      }
    }

    if (zona !== null && provincia !== null && !provinciaEnZona(provincia, zona)) {
      avisos.push(
        `Fila ${fila}: ${provincia} no pertenece a la ${zonaPorId(zona)?.nombre ?? `zona ${zona}`}; se conserva la zona indicada.`,
      );
    }
    const linkTexto = texto(valor('link'));
    const link = enlaceSeguro(linkTexto);
    if (linkTexto !== null && link === null) {
      avisos.push(`Fila ${fila}: el enlace no empieza por https:// y no se usará.`);
    }

    obras.push({
      fila,
      codigo_obra: codigoObra,
      nombre,
      tramo: legible(textoConDato(valor('tramo'))),
      vias: lecturaVias.tipo === 'vias' ? lecturaVias.vias : [],
      longitud_km: longitud,
      provincia,
      zona: zona === null ? null : (zonaPorId(zona)?.nombre ?? null),
      estado_vial: estado,
      tramo_oficial: textoConDato(valor('tramo_oficial')),
      longitud_oficial_km: longitudOficial,
      clasificacion: textoConDato(valor('clasificacion')),
      tipo_calzada: textoConDato(valor('tipo_calzada')),
      carriles: carriles === null ? null : Math.round(carriles),
      ancho_m: ancho,
      tipo: tipoDeObra(textoConDato(valor('tipo'))) ?? tipoDeObra(nombre),
      anio: typeof anio === 'number' ? anio : null,
      coordenada,
      codigo_contrato: textoConDato(valor('codigo_contrato')),
      link,
    });
  });

  for (const estado of estadosDesconocidos) {
    avisos.push(
      `El estado de la vía "${estado}" no se reconoce; esas filas se muestran como sin verificar.`,
    );
  }
  if (filasLeidas === 0)
    errores.push('El catálogo no tiene filas con datos debajo de los encabezados.');
  const obrasDistintas = new Set(obras.map(claveObra)).size;
  return { obras, errores, avisos, filasLeidas, obrasDistintas, excluidas };
}

export interface IntegracionCatalogo {
  rutas: Ruta[];
  /** Obras (por código) unidas a al menos un tramo. */
  integradas: number;
  /** De ellas, obras unidas deduciendo la provincia porque su vía está en una sola. */
  deducidas: number;
  /** Obras del catálogo que coincidieron con un contrato del SERCOP y se unieron en una sola. */
  fusionadas: number;
  /** Obras de una vía del visor sin provincia: se muestran aparte en todos los tramos de la vía. */
  enVia: number;
  /** Tramos del visor con al menos un segmento con estado de la vía. */
  tramosEvaluados: number;
  /** Obras que no se pudieron ubicar en ningún tramo, con el motivo. */
  sinTramo: string[];
}

function claveObra(o: ObraCatalogo): string {
  return o.codigo_obra?.toUpperCase() ?? `fila-${o.fila}`;
}

const claveProvincia = (provincia: string | null): string => normalizarTexto(provincia ?? '');

/** Une las filas de una misma obra en un tramo (o en una vía) en una sola obra. */
function obraDesdeFilas(filas: ObraCatalogo[], provinciaDeducida: boolean): Obra {
  const primera = filas[0]!;
  const tramos = filas
    .map((f) => {
      const nombre = f.tramo_oficial ?? f.tramo;
      if (nombre === null) return null;
      return f.longitud_km === null ? nombre : `${nombre} (${formatearKm(f.longitud_km)})`;
    })
    .filter((t): t is string => t !== null);
  const unicos = [...new Set(tramos)];
  const partes: string[] = [];
  if (unicos.length > 0)
    partes.push(`${unicos.length === 1 ? 'Tramo' : 'Tramos'}: ${unicos.join('; ')}.`);
  if (provinciaDeducida)
    partes.push(
      'Provincia deducida: el catálogo no la indica y la vía está en una sola provincia.',
    );
  const longitudes = filas.map((f) => f.longitud_km);
  return {
    codigo_obra: primera.codigo_obra,
    nombre: primera.nombre,
    descripcion: partes.length > 0 ? partes.join(' ') : null,
    anio: filas.find((f) => f.anio !== null)?.anio ?? null,
    tipo: primera.tipo,
    estado_obra: null,
    monto_contrato: null,
    contratista: null,
    codigo_contrato: filas.find((f) => f.codigo_contrato !== null)?.codigo_contrato ?? null,
    estado_cruce: null,
    link: filas.find((f) => f.link !== null)?.link ?? null,
    zona: filas.find((f) => f.zona !== null)?.zona ?? null,
    // Se suma solo si todas las filas tienen longitud; si no, el detalle queda en los tramos.
    longitud_km: longitudes.every((l) => l !== null)
      ? Math.round(longitudes.reduce<number>((a, l) => a + (l ?? 0), 0) * 100) / 100
      : null,
    coordenada: filas.find((f) => f.coordenada !== null)?.coordenada ?? null,
    fuente: 'CATALOGO',
    estado_vial: peorEstado(filas.flatMap((f) => (f.estado_vial ? [f.estado_vial] : []))),
  };
}

/** Segmentos con estado de la vía de las filas unidas a un tramo, sin repetir segmentos. */
function evaluacionesDesdeFilas(filas: ObraCatalogo[], ruta: Ruta): EvaluacionVial[] {
  const porSegmento = new Map<string, EvaluacionVial>();
  for (const f of filas) {
    if (f.estado_vial === null) continue;
    const segmento = f.tramo_oficial ?? f.tramo ?? f.nombre;
    const k = clave(segmento);
    const previa = porSegmento.get(k);
    porSegmento.set(k, {
      segmento: previa?.segmento ?? segmento,
      codigo_via: f.vias.find((v) => v === ruta.codigo_via?.toUpperCase()) ?? f.vias[0] ?? null,
      estado: peorEstado([f.estado_vial, ...(previa ? [previa.estado] : [])]) ?? f.estado_vial,
      longitud_km: previa?.longitud_km ?? f.longitud_oficial_km ?? f.longitud_km,
      clasificacion: previa?.clasificacion ?? f.clasificacion,
      tipo_calzada: previa?.tipo_calzada ?? f.tipo_calzada,
      carriles: previa?.carriles ?? f.carriles,
      ancho_m: previa?.ancho_m ?? f.ancho_m,
      codigo_obra: previa?.codigo_obra ?? f.codigo_obra,
    });
  }
  return [...porSegmento.values()];
}

/** Agrupa filas por obra, conservando el orden del catálogo. */
function agrupar(filas: ObraCatalogo[]): ObraCatalogo[][] {
  const grupos = new Map<string, ObraCatalogo[]>();
  for (const f of filas) {
    const k = claveObra(f);
    grupos.set(k, [...(grupos.get(k) ?? []), f]);
  }
  return [...grupos.values()];
}

/**
 * Une las obras del catálogo a los tramos por código de vía y provincia:
 * - con provincia: a los tramos de su vía en esa provincia;
 * - sin provincia: si la vía está en una sola provincia, a ese tramo (provincia deducida); si
 *   está en varias, se muestra aparte en los tramos de la vía, sin afirmar en cuál está.
 * Si una obra tiene el mismo código de contrato que una obra del SERCOP del tramo, se unen en
 * una sola para no duplicarla. Las filas con estado de la vía dan el estado del tramo.
 */
export function integrarCatalogo(rutas: Ruta[], obras: ObraCatalogo[]): IntegracionCatalogo {
  if (obras.length === 0) {
    return {
      rutas,
      integradas: 0,
      deducidas: 0,
      fusionadas: 0,
      enVia: 0,
      tramosEvaluados: 0,
      sinTramo: [],
    };
  }

  const tramosPorVia = new Map<string, Ruta[]>();
  for (const ruta of rutas) {
    const via = ruta.codigo_via?.toUpperCase();
    if (via) tramosPorVia.set(via, [...(tramosPorVia.get(via) ?? []), ruta]);
  }

  const filasPorTramo = new Map<string, Array<{ fila: ObraCatalogo; deducida: boolean }>>();
  const agregarATramo = (ruta: Ruta, fila: ObraCatalogo, deducida: boolean) =>
    filasPorTramo.set(ruta.id, [...(filasPorTramo.get(ruta.id) ?? []), { fila, deducida }]);
  const filasPorVia = new Map<string, ObraCatalogo[]>();
  const motivos = new Map<string, { obra: ObraCatalogo; motivo: string }>();
  const ubicadas = new Set<string>();

  for (const fila of obras) {
    const candidatos = fila.vias.flatMap((via) => tramosPorVia.get(via) ?? []);
    const vias = fila.vias.join(' / ');
    if (fila.provincia !== null) {
      const enProvincia = candidatos.filter(
        (r) => claveProvincia(r.provincia) === claveProvincia(fila.provincia),
      );
      if (enProvincia.length > 0) {
        for (const r of enProvincia) agregarATramo(r, fila, false);
        ubicadas.add(claveObra(fila));
      } else {
        motivos.set(claveObra(fila), {
          obra: fila,
          motivo:
            fila.vias.length === 0
              ? 'no indica el código de vía'
              : `no hay un tramo de la vía ${vias} en ${fila.provincia} en el visor`,
        });
      }
      continue;
    }
    if (candidatos.length === 0) {
      motivos.set(claveObra(fila), {
        obra: fila,
        motivo:
          fila.vias.length === 0
            ? 'no indica el código de vía ni la provincia'
            : `la vía ${vias} no está entre los tramos del visor`,
      });
      continue;
    }
    ubicadas.add(claveObra(fila));
    const provincias = new Set(candidatos.map((r) => claveProvincia(r.provincia)));
    if (provincias.size === 1) {
      for (const r of candidatos) agregarATramo(r, fila, true);
    } else {
      for (const via of fila.vias) {
        if (tramosPorVia.has(via)) filasPorVia.set(via, [...(filasPorVia.get(via) ?? []), fila]);
      }
    }
  }

  const obrasVia = new Map<string, Obra[]>();
  for (const [via, filas] of filasPorVia) {
    obrasVia.set(
      via,
      agrupar(filas).map((g) => obraDesdeFilas(g, false)),
    );
  }

  const integradas = new Set<string>();
  const deducidas = new Set<string>();
  const fusionadas = new Set<string>();
  let tramosEvaluados = 0;

  const resultado = rutas.map((ruta) => {
    const delTramo = filasPorTramo.get(ruta.id) ?? [];
    const via = ruta.codigo_via?.toUpperCase() ?? '';
    const existentes = [...ruta.obras];
    const nuevas: Obra[] = [];
    for (const grupo of agrupar(delTramo.map((d) => d.fila))) {
      const k = claveObra(grupo[0]!);
      const deducida = delTramo.some((d) => d.deducida && claveObra(d.fila) === k);
      integradas.add(k);
      if (deducida) deducidas.add(k);
      const desdeCatalogo = obraDesdeFilas(grupo, deducida);
      const contrato = desdeCatalogo.codigo_contrato?.toUpperCase();
      const indice = contrato
        ? existentes.findIndex(
            (e) => obraTieneCodigo(e) && e.codigo_contrato?.toUpperCase() === contrato,
          )
        : -1;
      if (indice >= 0) {
        fusionadas.add(k);
        const previa = existentes[indice]!;
        existentes[indice] = {
          ...previa,
          codigo_obra: desdeCatalogo.codigo_obra,
          nombre: desdeCatalogo.nombre,
          anio: desdeCatalogo.anio ?? previa.anio,
          tipo: desdeCatalogo.tipo ?? previa.tipo,
          link: previa.link ?? desdeCatalogo.link,
          zona: desdeCatalogo.zona,
          longitud_km: desdeCatalogo.longitud_km,
          coordenada: desdeCatalogo.coordenada,
          fuente: 'CATALOGO',
          estado_vial: desdeCatalogo.estado_vial,
        };
      } else {
        nuevas.push(desdeCatalogo);
      }
    }
    const evaluaciones = evaluacionesDesdeFilas(
      delTramo.map((d) => d.fila),
      ruta,
    );
    if (evaluaciones.length > 0 || ruta.evaluaciones.length > 0) tramosEvaluados += 1;
    const obrasDelTramo = [...nuevas, ...existentes];
    const codigosDelTramo = new Set(obrasDelTramo.map((o) => o.codigo_obra?.toUpperCase()));
    const enLaVia = (obrasVia.get(via) ?? []).filter(
      (o) => !codigosDelTramo.has(o.codigo_obra?.toUpperCase()),
    );
    if (delTramo.length === 0 && enLaVia.length === 0) return ruta;
    return {
      ...ruta,
      obras: obrasDelTramo,
      evaluaciones: [...ruta.evaluaciones, ...evaluaciones],
      obras_via: [...ruta.obras_via, ...enLaVia],
    };
  });

  const enVia = new Set(
    [...filasPorVia.values()]
      .flat()
      .map(claveObra)
      .filter((k) => !integradas.has(k)),
  );
  const sinTramo = [...motivos.values()]
    .filter(({ obra }) => !ubicadas.has(claveObra(obra)))
    .map(
      ({ obra, motivo }) =>
        `${obra.codigo_obra ?? `Fila ${obra.fila}`} ("${obra.nombre}"): ${motivo}.`,
    );
  return {
    rutas: resultado,
    integradas: integradas.size,
    deducidas: deducidas.size,
    fusionadas: fusionadas.size,
    enVia: enVia.size,
    tramosEvaluados,
    sinTramo,
  };
}
