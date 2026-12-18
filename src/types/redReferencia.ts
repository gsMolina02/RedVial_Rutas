import type { Coordenada } from './rutas';

/** Una vía de la red vial estatal según OpenStreetMap, agrupada por código (E35, E45A...). */
export interface ViaReferencia {
  codigo: string;
  /** Nombres principales de la vía en OpenStreetMap (por ejemplo, "Panamericana Sur"). */
  nombres: string[];
  /** Longitud aproximada calculada sobre la geometría de OpenStreetMap. */
  longitudKm: number;
  lineas: Coordenada[][];
}

export interface RedReferencia {
  fuente: string;
  licencia: string;
  descargado: string;
  vias: ViaReferencia[];
}
