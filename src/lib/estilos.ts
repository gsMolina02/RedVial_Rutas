import type { PathOptions } from 'leaflet';
import type { EstadoRuta, FuenteTrazado } from '../types/rutas';
import type { IdMapaBase } from './mapasBase';
import { COLORES } from './tokens';

/**
 * Grosor de línea como segunda pista visual además del color: los tramos sin verificar son más
 * finos y los deteriorados más gruesos.
 */
function grosor(estado: EstadoRuta, resaltada: boolean): number {
  const base = estado === 'sin-verificar' ? 3 : estado === 'deteriorada' ? 5 : 4;
  return base + (resaltada ? 2 : 0);
}

/** Estilo de la línea de la ruta. Los trazados que no vienen de OSRM se dibujan punteados. */
export function estiloLinea(
  estado: EstadoRuta,
  fuente: FuenteTrazado,
  resaltada: boolean,
): PathOptions {
  return {
    color: COLORES.estado[estado],
    weight: grosor(estado, resaltada),
    opacity: fuente === 'pendiente' ? 0.55 : 0.95,
    dashArray: fuente === 'osrm' || fuente === 'osm' ? undefined : '8 6',
    lineCap: 'round',
    lineJoin: 'round',
  };
}

/** Borde blanco bajo la línea para separarla de las calles del mapa base. */
export function estiloBorde(estado: EstadoRuta, resaltada: boolean): PathOptions {
  return {
    color: COLORES.superficie,
    weight: grosor(estado, resaltada) + 3,
    opacity: 0.9,
    lineCap: 'round',
    lineJoin: 'round',
  };
}

/** Círculo de origen (relleno) o destino (hueco). */
export function estiloExtremo(estado: EstadoRuta, esOrigen: boolean): PathOptions {
  return {
    color: COLORES.estado[estado],
    weight: 2,
    fillColor: esOrigen ? COLORES.estado[estado] : COLORES.superficie,
    fillOpacity: 1,
  };
}

/** Estilo de una vía de la red de referencia según el mapa base. */
export function estiloRedReferencia(
  mapaBase: IdMapaBase,
  resaltada: boolean,
  atenuada: boolean,
): PathOptions {
  const satelite = mapaBase === 'satelite';
  return {
    color: COLORES.referencia[mapaBase],
    weight: resaltada ? 5 : satelite ? 3 : 2.5,
    opacity: resaltada ? 0.95 : atenuada ? 0.35 : satelite ? 0.9 : 0.6,
    lineCap: 'round',
    lineJoin: 'round',
  };
}

/** Borde oscuro bajo la red de referencia; solo sobre el satélite, para separarla de la imagen. */
export function estiloBordeRedReferencia(resaltada: boolean, atenuada: boolean): PathOptions {
  return {
    color: COLORES.referencia.borde,
    weight: (resaltada ? 5 : 3) + 2,
    opacity: atenuada ? 0.2 : 0.55,
    lineCap: 'round',
    lineJoin: 'round',
  };
}
