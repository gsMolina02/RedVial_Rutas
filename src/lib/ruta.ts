import type { Coordenada, EstadoRuta, Obra, Ruta } from '../types/rutas';
import { enlaceSeguro } from './enlaces';

/** Una obra tiene código si codigo_contrato no está vacío ni es "SIN_CODIGO". */
export function obraTieneCodigo(obra: Obra): boolean {
  const codigo = obra.codigo_contrato?.trim();
  return codigo !== undefined && codigo !== '' && codigo.toUpperCase() !== 'SIN_CODIGO';
}

export function obraTieneEnlace(obra: Obra): boolean {
  return enlaceSeguro(obra.link) !== null;
}

/**
 * Estado de la ruta para el color: si alguna obra tiene código, "con-codigo";
 * si tiene obras pero ninguna con código, "sin-codigo"; si no tiene obras, "sin-obras".
 */
export function estadoRuta(ruta: Ruta): EstadoRuta {
  if (ruta.obras.length === 0) return 'sin-obras';
  return ruta.obras.some(obraTieneCodigo) ? 'con-codigo' : 'sin-codigo';
}

/** Obras con ubicación propia (coordenadas) de los tramos indicados, con su tramo. */
export function obrasUbicadas(rutas: Ruta[]): Array<{ obra: Obra; ruta: Ruta }> {
  return rutas.flatMap((ruta) =>
    ruta.obras.filter((obra) => obra.coordenada !== null).map((obra) => ({ obra, ruta })),
  );
}

export const ETIQUETA_ESTADO: Record<EstadoRuta, string> = {
  'con-codigo': 'Con obras (con contrato)',
  'sin-codigo': 'Con obras (sin contrato)',
  'sin-obras': 'Sin obras registradas',
};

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
