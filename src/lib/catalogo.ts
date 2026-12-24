import type { Coordenada, Obra, Ruta, TipoObra } from '../types/rutas';
import { enlaceSeguro } from './enlaces';
import { formatearNumero } from './formato';
import { PROVINCIAS_ECUADOR } from './provincias';
import { obraTieneCodigo } from './ruta';
import { normalizarTexto } from './texto';
import { leerZona, provinciaEnZona, zonaPorId } from './zonas';

/*
 * Catálogo de obras viales importado desde Excel. Cada fila es una obra; se une al tramo de su
 * código de vía y provincia. Las filas con errores se omiten y se informan; las válidas se usan.
 */

export type ClaveColumna =
  | 'codigo_obra'
  | 'nombre'
  | 'tramo'
  | 'codigo_via'
  | 'longitud_km'
  | 'provincia'
  | 'zona'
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
    ayuda: 'Código interno de la obra. No se puede repetir.',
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
    ayuda: 'Nombre del tramo, por ejemplo "Pelileo - Baños".',
    alias: ['nombre del tramo', 'nombre tramo'],
  },
  {
    clave: 'codigo_via',
    titulo: 'Código de vía',
    obligatoria: true,
    ayuda: 'Código de la vía estatal, por ejemplo E30 o E-30.',
    alias: ['codigo via', 'via', 'ruta'],
  },
  {
    clave: 'longitud_km',
    titulo: 'Longitud (km)',
    obligatoria: false,
    ayuda: 'Longitud de la obra en kilómetros.',
    alias: ['longitud km', 'longitud'],
  },
  {
    clave: 'provincia',
    titulo: 'Provincia',
    obligatoria: true,
    ayuda: 'Una de las 24 provincias del Ecuador.',
    alias: [],
  },
  {
    clave: 'zona',
    titulo: 'Zona',
    obligatoria: false,
    ayuda: 'Zona administrativa: "Zona 3" o solo "3".',
    alias: ['zona administrativa', 'zonal'],
  },
  {
    clave: 'tipo',
    titulo: 'Tipo de obra',
    obligatoria: false,
    ayuda: 'Puente, carretera, vía u otro.',
    alias: ['tipo'],
  },
  {
    clave: 'anio',
    titulo: 'Año',
    obligatoria: false,
    ayuda: 'Año de la obra, por ejemplo 2024.',
    alias: ['ano', 'anio'],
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
  codigo_via: string;
  longitud_km: number | null;
  provincia: string;
  zona: string | null;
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
}

type Celda = string | number | boolean | Date | null | undefined;

const normalizarEncabezado = (texto: string): string =>
  normalizarTexto(texto)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

function texto(celda: Celda): string | null {
  if (celda === null || celda === undefined) return null;
  const valor = (celda instanceof Date ? celda.toISOString().slice(0, 10) : String(celda)).trim();
  return valor === '' ? null : valor;
}

/** Número desde Excel: acepta números y textos como "12,5" o "1.234,5". */
function numero(celda: Celda): number | null | 'invalido' {
  if (celda === null || celda === undefined || celda === '') return null;
  if (typeof celda === 'number') return Number.isFinite(celda) ? celda : 'invalido';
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

function provinciaCanonica(valor: string): string | null {
  const buscada = normalizarTexto(valor);
  return PROVINCIAS_ECUADOR.find((p) => normalizarTexto(p) === buscada) ?? null;
}

function tipoDeObra(valor: string | null): TipoObra | null {
  if (valor === null) return null;
  const t = normalizarTexto(valor);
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
      const encabezado = normalizarEncabezado(valor);
      const columna = COLUMNAS_CATALOGO.find(
        (c) =>
          normalizarEncabezado(c.titulo) === encabezado ||
          c.alias.some((alias) => normalizarEncabezado(alias) === encabezado),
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
  const encabezados = ubicarEncabezados(filas);
  if (!encabezados) {
    return {
      obras: [],
      errores: [
        'No se encontraron los encabezados del catálogo. Use la plantilla: la primera fila debe tener "Nombre de obra", "Código de vía", "Provincia" y las demás columnas.',
      ],
      avisos,
      filasLeidas: 0,
    };
  }
  const { indiceFila, columnas } = encabezados;
  const faltantes = COLUMNAS_CATALOGO.filter((c) => c.obligatoria && !columnas.has(c.clave));
  if (faltantes.length > 0) {
    return {
      obras: [],
      errores: [
        `Faltan columnas obligatorias: ${faltantes.map((c) => `"${c.titulo}"`).join(', ')}.`,
      ],
      avisos,
      filasLeidas: 0,
    };
  }

  const datos = filas.slice(indiceFila + 1);
  if (datos.length > MAXIMO_FILAS) {
    return {
      obras: [],
      errores: [
        `El archivo tiene ${formatearNumero(datos.length)} filas; el máximo es ${formatearNumero(MAXIMO_FILAS)}.`,
      ],
      avisos,
      filasLeidas: 0,
    };
  }

  const obras: ObraCatalogo[] = [];
  const codigosVistos = new Map<string, number>();
  let filasLeidas = 0;

  datos.forEach((celdas, desplazamiento) => {
    const fila = indiceFila + desplazamiento + 2;
    const valor = (clave: ClaveColumna): Celda => {
      const indice = columnas.get(clave);
      return indice === undefined ? null : celdas[indice];
    };
    if (celdas.every((celda) => texto(celda) === null)) return;
    // Fila de ayuda de la plantilla que no se borró.
    if (celdas.some((celda) => texto(celda)?.endsWith(FIN_FILA_AYUDA))) return;
    filasLeidas += 1;
    const problemas: string[] = [];

    const nombre = texto(valor('nombre'));
    if (nombre === null) problemas.push('falta el nombre de obra');

    const viaTexto = texto(valor('codigo_via'));
    const codigoVia = normalizarCodigoVia(viaTexto);
    if (viaTexto === null) problemas.push('falta el código de vía');
    else if (codigoVia === null)
      problemas.push(`el código de vía "${viaTexto}" no es válido (ejemplo: E30)`);

    const provinciaTexto = texto(valor('provincia'));
    const provincia = provinciaTexto === null ? null : provinciaCanonica(provinciaTexto);
    if (provinciaTexto === null) problemas.push('falta la provincia');
    else if (provincia === null) problemas.push(`la provincia "${provinciaTexto}" no existe`);

    const longitud = numero(valor('longitud_km'));
    if (longitud === 'invalido' || (typeof longitud === 'number' && longitud < 0)) {
      problemas.push('la longitud debe ser un número positivo');
    }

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

    const zonaTexto = texto(valor('zona'));
    const zona = leerZona(zonaTexto);
    if (zonaTexto !== null && zona === null)
      problemas.push(`la zona "${zonaTexto}" no es válida (use "Zona 1" a "Zona 9")`);

    const codigoObra = texto(valor('codigo_obra'));
    if (codigoObra !== null) {
      const previa = codigosVistos.get(codigoObra.toUpperCase());
      if (previa !== undefined)
        problemas.push(`el código de obra "${codigoObra}" ya se usa en la fila ${previa}`);
    }

    if (problemas.length > 0 || nombre === null || codigoVia === null || provincia === null) {
      errores.push(`Fila ${fila}: ${problemas.join('; ')}. La fila no se importó.`);
      return;
    }
    if (codigoObra !== null) codigosVistos.set(codigoObra.toUpperCase(), fila);

    if (zona !== null && !provinciaEnZona(provincia, zona)) {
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
      tramo: texto(valor('tramo')),
      codigo_via: codigoVia,
      longitud_km: typeof longitud === 'number' ? longitud : null,
      provincia,
      zona: zona === null ? null : (zonaPorId(zona)?.nombre ?? null),
      tipo: tipoDeObra(texto(valor('tipo'))),
      anio: typeof anio === 'number' ? anio : null,
      coordenada,
      codigo_contrato: texto(valor('codigo_contrato')),
      link,
    });
  });

  if (filasLeidas === 0)
    errores.push('El catálogo no tiene filas con datos debajo de los encabezados.');
  return { obras, errores, avisos, filasLeidas };
}

export interface IntegracionCatalogo {
  rutas: Ruta[];
  /** Obras del catálogo que se unieron a un tramo. */
  integradas: number;
  /** Obras del catálogo que coincidieron con un contrato del SERCOP y se unieron en una sola. */
  fusionadas: number;
  /** Obras sin tramo de su vía en su provincia. */
  sinTramo: string[];
}

function obraDesdeCatalogo(o: ObraCatalogo): Obra {
  return {
    codigo_obra: o.codigo_obra,
    nombre: o.nombre,
    descripcion: o.tramo ? `Tramo: ${o.tramo}.` : null,
    anio: o.anio,
    tipo: o.tipo,
    estado_obra: null,
    monto_contrato: null,
    contratista: null,
    codigo_contrato: o.codigo_contrato,
    estado_cruce: null,
    link: o.link,
    zona: o.zona,
    longitud_km: o.longitud_km,
    coordenada: o.coordenada,
    fuente: 'CATALOGO',
  };
}

/**
 * Une las obras del catálogo a los tramos por código de vía y provincia. Si una obra tiene el
 * mismo código de contrato que una obra del SERCOP del tramo, se unen en una sola para no
 * duplicarla: se conservan los datos del contrato y se agregan los del catálogo.
 */
export function integrarCatalogo(rutas: Ruta[], obras: ObraCatalogo[]): IntegracionCatalogo {
  if (obras.length === 0) return { rutas, integradas: 0, fusionadas: 0, sinTramo: [] };
  const clave = (via: string | null, provincia: string | null) =>
    `${(via ?? '').toUpperCase()}|${normalizarTexto(provincia ?? '')}`;
  const porTramo = new Map<string, ObraCatalogo[]>();
  const claves = new Set(rutas.map((r) => clave(r.codigo_via, r.provincia)));
  const sinTramo: string[] = [];
  for (const obra of obras) {
    const k = clave(obra.codigo_via, obra.provincia);
    if (!claves.has(k)) {
      sinTramo.push(
        `Fila ${obra.fila} ("${obra.nombre}"): no hay un tramo de la vía ${obra.codigo_via} en ${obra.provincia}.`,
      );
      continue;
    }
    porTramo.set(k, [...(porTramo.get(k) ?? []), obra]);
  }

  let integradas = 0;
  let fusionadas = 0;
  const resultado = rutas.map((ruta) => {
    const delTramo = porTramo.get(clave(ruta.codigo_via, ruta.provincia));
    if (!delTramo) return ruta;
    const existentes = [...ruta.obras];
    const nuevas: Obra[] = [];
    for (const o of delTramo) {
      integradas += 1;
      const contrato = o.codigo_contrato?.toUpperCase();
      const indice = contrato
        ? existentes.findIndex(
            (e) => obraTieneCodigo(e) && e.codigo_contrato?.toUpperCase() === contrato,
          )
        : -1;
      const desdeCatalogo = obraDesdeCatalogo(o);
      if (indice >= 0) {
        fusionadas += 1;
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
        };
      } else {
        nuevas.push(desdeCatalogo);
      }
    }
    return { ...ruta, obras: [...nuevas, ...existentes] };
  });
  return { rutas: resultado, integradas, fusionadas, sinTramo };
}
