import type { Coordenada, EstadoRuta, EstadoVial, Obra, Ruta } from '../types/rutas';
import { enlaceSeguro } from './enlaces';

/** Una obra tiene código si codigo_contrato no está vacío ni es "SIN_CODIGO". */
export function obraTieneCodigo(obra: Obra): boolean {
  const codigo = obra.codigo_contrato?.trim();
  return codigo !== undefined && codigo !== '' && codigo.toUpperCase() !== 'SIN_CODIGO';
}

export function obraTieneEnlace(obra: Obra): boolean {
  return enlaceSeguro(obra.link) !== null;
}

/** Gravedad de cada estado de la vía, de menor a mayor. */
const GRAVEDAD: Record<EstadoVial, number> = { bueno: 0, precaucion: 1, deteriorada: 2 };

/** El estado más desfavorable de la lista, o null si está vacía. */
export function peorEstado(estados: Iterable<EstadoVial>): EstadoVial | null {
  let peor: EstadoVial | null = null;
  for (const estado of estados) {
    if (peor === null || GRAVEDAD[estado] > GRAVEDAD[peor]) peor = estado;
  }
  return peor;
}

/**
 * Estado de la ruta para el color: el estado de la vía según el catálogo de obras. Si el tramo
 * tiene varios segmentos evaluados, se usa el más desfavorable; sin evaluaciones, "sin-verificar".
 */
export function estadoRuta(ruta: Ruta): EstadoRuta {
  return peorEstado(ruta.evaluaciones.map((e) => e.estado)) ?? 'sin-verificar';
}

/** Obras con ubicación propia (coordenadas) de los tramos indicados, con su tramo. */
export function obrasUbicadas(rutas: Ruta[]): Array<{ obra: Obra; ruta: Ruta }> {
  return rutas.flatMap((ruta) =>
    ruta.obras.filter((obra) => obra.coordenada !== null).map((obra) => ({ obra, ruta })),
  );
}

export const ETIQUETA_ESTADO: Record<EstadoRuta, string> = {
  bueno: 'Bueno',
  precaucion: 'Con precaución',
  deteriorada: 'Deteriorada',
  'sin-verificar': 'Sin verificar',
};

/** Orden de los estados en la leyenda y en la tabla: del peor al mejor y al final sin verificar. */
export const ESTADOS_RUTA: EstadoRuta[] = ['deteriorada', 'precaucion', 'bueno', 'sin-verificar'];

/**
 * Puntos ordenados del tramo (origen, intermedios, destino) o null si falta
 * la coordenada del origen o del destino. Sin estos puntos la ruta no se dibuja.
 */
export function puntosDeRuta(ruta: Ruta): Coordenada[] | null {
  const origen = ruta.origen?.coordenada;
  const destino = ruta.destino?.coordenada;
  if (!origen || !destino) return null;
  return [origen, ...ruta.puntos_intermedios, destino];
}

/**
 * Líneas con las que se ubica la ruta: su geometría si la trae, o la línea entre origen,
 * intermedios y destino. null si no tiene ninguna de las dos.
 */
export function lineasDeRuta(ruta: Ruta): Coordenada[][] | null {
  if (ruta.geometria) return ruta.geometria;
  const puntos = puntosDeRuta(ruta);
  return puntos ? [puntos] : null;
}

export function tieneUbicacion(ruta: Ruta): boolean {
  return lineasDeRuta(ruta) !== null;
}
