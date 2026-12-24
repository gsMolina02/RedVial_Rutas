import { z } from 'zod';
import {
  ESTADOS_CRUCE,
  FUENTES_OBRA,
  TIPOS_OBRA,
  type Coordenada,
  type DatosRutas,
  type Extremo,
  type Obra,
  type Ruta,
} from '../types/rutas';

/* ---------- Esquema de rutas.json ---------- */

const MENSAJE_LATITUD = 'la latitud debe estar entre -90 y 90';
const MENSAJE_LONGITUD = 'la longitud geográfica debe estar entre -180 y 180';

const latitud = z.number().min(-90, MENSAJE_LATITUD).max(90, MENSAJE_LATITUD);
const longitudGeografica = z.number().min(-180, MENSAJE_LONGITUD).max(180, MENSAJE_LONGITUD);
const textoOpcional = z.string().nullish();

const esquemaExtremo = z
  .object({ nombre: textoOpcional, lat: latitud.nullish(), lng: longitudGeografica.nullish() })
  .refine((e) => (e.lat == null) === (e.lng == null), {
    message: 'lat y lng deben venir juntas o faltar las dos',
    path: ['lng'],
  });

const esquemaPunto = z.object({ lat: latitud, lng: longitudGeografica });

/** Línea de la geometría: pares [lat, lng]. */
const esquemaLinea = z
  .array(z.tuple([latitud, longitudGeografica]))
  .min(2, 'cada línea necesita al menos 2 puntos');

const esquemaObra = z
  .object({
    codigo_obra: textoOpcional,
    nombre: textoOpcional,
    descripcion: textoOpcional,
    anio: z.number().int('el año debe ser un número entero').nullish(),
    tipo: z.enum(TIPOS_OBRA).nullish(),
    estado_obra: textoOpcional,
    monto_contrato: z.number().nonnegative('el monto no puede ser negativo').nullish(),
    contratista: textoOpcional,
    codigo_contrato: textoOpcional,
    estado_cruce: z.enum(ESTADOS_CRUCE).nullish(),
    link: textoOpcional,
    zona: textoOpcional,
    longitud_km: z.number().nonnegative('la longitud no puede ser negativa').nullish(),
    lat: latitud.nullish(),
    lng: longitudGeografica.nullish(),
    fuente: z.enum(FUENTES_OBRA).nullish(),
  })
  .refine((o) => (o.lat == null) === (o.lng == null), {
    message: 'lat y lng deben venir juntas o faltar las dos',
    path: ['lng'],
  });

const esquemaRuta = z.object({
  id: z.string().refine((id) => id.trim() !== '', 'el id no puede estar vacío'),
  provincia: textoOpcional,
  nombre: textoOpcional,
  codigo_via: textoOpcional,
  longitud_km: z.number().nonnegative('la longitud no puede ser negativa').nullish(),
  longitud_fuente: z.enum(['OFICIAL', 'OSM']).nullish(),
  origen: esquemaExtremo.nullish(),
  destino: esquemaExtremo.nullish(),
  puntos_intermedios: z.array(esquemaPunto).nullish(),
  obras: z.array(esquemaObra).nullish(),
  geometria: z.array(esquemaLinea).nullish(),
});

const esquemaDatos = z.object({
  actualizado: textoOpcional,
  fuente: textoOpcional,
  rutas: z.array(esquemaRuta),
});

/* ---------- Mensajes en español ---------- */

const NOMBRES_TIPO: Record<string, string> = {
  number: 'un número',
  string: 'un texto',
  array: 'una lista',
  object: 'un objeto',
  boolean: 'un valor verdadero/falso',
  null: 'null',
  nan: 'NaN',
};

const nombreTipo = (tipo: string): string => NOMBRES_TIPO[tipo] ?? tipo;

const mapaErrores: z.ZodErrorMap = (problema, contexto) => {
  if (problema.code === z.ZodIssueCode.invalid_type) {
    if (problema.received === 'undefined') return { message: 'falta este campo obligatorio' };
    return {
      message: `se esperaba ${nombreTipo(problema.expected)} y se recibió ${nombreTipo(problema.received)}`,
    };
  }
  if (problema.code === z.ZodIssueCode.invalid_enum_value) {
    return {
      message: `valor "${String(problema.received)}" no permitido; valores aceptados: ${problema.options.join(', ')}`,
    };
  }
  return { message: contexto.defaultError };
};

/** Id crudo de la ruta en la posición indicada, para dar contexto al mensaje. */
function idCrudo(crudo: unknown, indice: number): string | null {
  const rutas = (crudo as { rutas?: unknown } | null)?.rutas;
  if (!Array.isArray(rutas)) return null;
  const id = (rutas[indice] as { id?: unknown } | null)?.id;
  return typeof id === 'string' && id.trim() !== '' ? id : null;
}

const SEGMENTOS_LISTA: Record<string, string> = {
  obras: 'obra',
  puntos_intermedios: 'punto intermedio',
  geometria: 'línea',
};

/** Convierte una ruta de Zod (['rutas', 2, 'obras', 0, 'anio']) en texto legible. */
function describirUbicacion(ruta: Array<string | number>, crudo: unknown): string {
  const partes: string[] = [];
  let i = 0;
  if (ruta[0] === 'rutas' && typeof ruta[1] === 'number') {
    const id = idCrudo(crudo, ruta[1]);
    partes.push(`Ruta ${ruta[1] + 1}${id ? ` (id "${id}")` : ''}`);
    i = 2;
  }
  for (; i < ruta.length; i += 1) {
    const segmento = String(ruta[i]);
    const siguiente = ruta[i + 1];
    if (typeof siguiente === 'number' && SEGMENTOS_LISTA[segmento]) {
      partes.push(`${SEGMENTOS_LISTA[segmento]} ${siguiente + 1}`);
      i += 1;
    } else {
      partes.push(segmento);
    }
  }
  return partes.length > 0 ? partes.join(' / ') : 'Archivo';
}

/** Ids repetidos, revisados sobre los datos crudos para detectarlos aunque haya otros errores. */
function buscarIdsDuplicados(crudo: unknown): string[] {
  const rutas = (crudo as { rutas?: unknown } | null)?.rutas;
  if (!Array.isArray(rutas)) return [];
  const vistos = new Map<string, number>();
  const errores: string[] = [];
  rutas.forEach((ruta, indice) => {
    const id = (ruta as { id?: unknown } | null)?.id;
    if (typeof id !== 'string') return;
    const previo = vistos.get(id);
    if (previo === undefined) vistos.set(id, indice);
    else errores.push(`Ruta ${indice + 1}: el id "${id}" ya se usa en la ruta ${previo + 1}`);
  });
  return errores;
}

/* ---------- Normalización ---------- */

function limpiar(texto: string | null | undefined): string | null {
  const valor = texto?.trim();
  return valor ? valor : null;
}

type ExtremoCrudo = z.infer<typeof esquemaExtremo>;
type ObraCruda = z.infer<typeof esquemaObra>;
type RutaCruda = z.infer<typeof esquemaRuta>;

function normalizarExtremo(extremo: ExtremoCrudo | null | undefined): Extremo | null {
  if (!extremo) return null;
  const coordenada: Coordenada | null =
    extremo.lat != null && extremo.lng != null ? { lat: extremo.lat, lng: extremo.lng } : null;
  return { nombre: limpiar(extremo.nombre), coordenada };
}

function normalizarObra(obra: ObraCruda): Obra {
  return {
    codigo_obra: limpiar(obra.codigo_obra),
    nombre: limpiar(obra.nombre),
    descripcion: limpiar(obra.descripcion),
    anio: obra.anio ?? null,
    tipo: obra.tipo ?? null,
    estado_obra: limpiar(obra.estado_obra),
    monto_contrato: obra.monto_contrato ?? null,
    contratista: limpiar(obra.contratista),
    codigo_contrato: limpiar(obra.codigo_contrato),
    estado_cruce: obra.estado_cruce ?? null,
    link: limpiar(obra.link),
    zona: limpiar(obra.zona),
    longitud_km: obra.longitud_km ?? null,
    coordenada: obra.lat != null && obra.lng != null ? { lat: obra.lat, lng: obra.lng } : null,
    fuente: obra.fuente ?? null,
    estado_vial: null,
  };
}

function normalizarRuta(ruta: RutaCruda): Ruta {
  return {
    id: ruta.id,
    provincia: limpiar(ruta.provincia),
    nombre: limpiar(ruta.nombre),
    codigo_via: limpiar(ruta.codigo_via),
    longitud_km: ruta.longitud_km ?? null,
    longitudAproximada: ruta.longitud_fuente === 'OSM',
    origen: normalizarExtremo(ruta.origen),
    destino: normalizarExtremo(ruta.destino),
    puntos_intermedios: ruta.puntos_intermedios ?? [],
    obras: (ruta.obras ?? []).map(normalizarObra),
    geometria: ruta.geometria?.length
      ? ruta.geometria.map((linea) => linea.map(([lat, lng]) => ({ lat, lng })))
      : null,
    evaluaciones: [],
    obras_via: [],
  };
}

/* ---------- API ---------- */

export type ResultadoValidacion =
  { ok: true; datos: DatosRutas } | { ok: false; errores: string[] };

/** Valida el contenido de rutas.json y lo normaliza. Devuelve todos los errores encontrados. */
export function validarDatos(crudo: unknown): ResultadoValidacion {
  const resultado = esquemaDatos.safeParse(crudo, { errorMap: mapaErrores });
  const errores = [
    ...(resultado.success
      ? []
      : resultado.error.issues.map(
          (problema) => `${describirUbicacion(problema.path, crudo)}: ${problema.message}`,
        )),
    ...buscarIdsDuplicados(crudo),
  ];
  if (!resultado.success || errores.length > 0) return { ok: false, errores };
  return {
    ok: true,
    datos: {
      actualizado: limpiar(resultado.data.actualizado),
      fuente: limpiar(resultado.data.fuente),
      rutas: resultado.data.rutas.map(normalizarRuta),
    },
  };
}
