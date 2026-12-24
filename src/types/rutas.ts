/**
 * Tipos de dominio. rutas.json se valida con Zod (lib/validarDatos.ts) y se
 * normaliza a estas estructuras: los campos ausentes quedan como null.
 */

export const TIPOS_OBRA = ['PUENTE', 'CARRETERA', 'VIA', 'AEROPUERTO', 'OTRO'] as const;
export type TipoObra = (typeof TIPOS_OBRA)[number];

export const ESTADOS_CRUCE = ['VERIFICADO', 'ALTA', 'MEDIA', 'REVISAR', 'SIN_CODIGO'] as const;
export type EstadoCruce = (typeof ESTADOS_CRUCE)[number];

/** De dónde viene la obra: contratos del SERCOP o el catálogo de obras importado desde Excel. */
export const FUENTES_OBRA = ['SERCOP', 'CATALOGO'] as const;
export type FuenteObra = (typeof FUENTES_OBRA)[number];

/**
 * Estado de la vía según el catálogo de obras del MTOP/MIT. "REGULAR" del catálogo se muestra
 * como "deteriorada".
 */
export const ESTADOS_VIALES = ['bueno', 'precaucion', 'deteriorada'] as const;
export type EstadoVial = (typeof ESTADOS_VIALES)[number];

/** Segmento oficial de un tramo con su estado, tomado del catálogo de obras. */
export interface EvaluacionVial {
  /** Nombre del tramo oficial del MIT (o el tramo del catálogo si no lo trae). */
  segmento: string;
  codigo_via: string | null;
  estado: EstadoVial;
  longitud_km: number | null;
  clasificacion: string | null;
  tipo_calzada: string | null;
  carriles: number | null;
  ancho_m: number | null;
  codigo_obra: string | null;
}

export interface Coordenada {
  lat: number;
  lng: number;
}

/** Origen o destino de un tramo. Puede tener nombre sin coordenadas. */
export interface Extremo {
  nombre: string | null;
  coordenada: Coordenada | null;
}

export interface Obra {
  /** Código de la obra en el catálogo; el SERCOP no publica este código. */
  codigo_obra: string | null;
  nombre: string | null;
  descripcion: string | null;
  anio: number | null;
  tipo: TipoObra | null;
  estado_obra: string | null;
  monto_contrato: number | null;
  contratista: string | null;
  codigo_contrato: string | null;
  estado_cruce: EstadoCruce | null;
  link: string | null;
  /** Zona administrativa indicada por el catálogo (por ejemplo, "Zona 3"). */
  zona: string | null;
  /** Longitud de la obra en km, si el catálogo la informa. */
  longitud_km: number | null;
  /** Ubicación puntual de la obra (por ejemplo, un puente), si se conoce. */
  coordenada: Coordenada | null;
  fuente: FuenteObra | null;
  /** Estado de la vía donde está la obra, si el catálogo lo informa. */
  estado_vial: EstadoVial | null;
}

export interface Ruta {
  id: string;
  provincia: string | null;
  nombre: string | null;
  codigo_via: string | null;
  longitud_km: number | null;
  /** true si la longitud se calculó sobre OpenStreetMap y no es la oficial. */
  longitudAproximada: boolean;
  origen: Extremo | null;
  destino: Extremo | null;
  puntos_intermedios: Coordenada[];
  obras: Obra[];
  /** Recorrido conocido del tramo (por ejemplo, de OpenStreetMap). Si existe, no se consulta OSRM. */
  geometria: Coordenada[][] | null;
  /** Estado de la vía por segmento oficial, desde el catálogo de obras. */
  evaluaciones: EvaluacionVial[];
  /**
   * Obras del catálogo que están en la vía de este tramo pero sin provincia indicada: se
   * muestran aparte porque no se sabe en qué tramo de la vía están.
   */
  obras_via: Obra[];
}

export interface DatosRutas {
  actualizado: string | null;
  fuente: string | null;
  rutas: Ruta[];
}

/**
 * Estado que define el color de la ruta en el mapa y en la tabla: el estado de la vía, o
 * "sin-verificar" si el catálogo no lo informa.
 */
export type EstadoRuta = EstadoVial | 'sin-verificar';

/**
 * Origen de la geometría dibujada:
 * - osrm: recorrido por calles devuelto por OSRM.
 * - aproximado: OSRM falló; línea recta entre los puntos conocidos.
 * - pendiente: aún en cola; línea recta provisional.
 * - osm: recorrido incluido en rutas.json (geometría de OpenStreetMap).
 */
export type FuenteTrazado = 'osrm' | 'aproximado' | 'pendiente' | 'osm';

export interface Trazado {
  fuente: FuenteTrazado;
  /** Una o varias líneas (un tramo de OpenStreetMap puede tener segmentos separados). */
  lineas: Coordenada[][];
  /** Distancia del recorrido de OSRM en km; null si no hay trazado de OSRM. */
  distanciaOsrmKm: number | null;
  /** true si la distancia de OSRM difiere más de 25 % de la longitud oficial. */
  revisar: boolean;
}
