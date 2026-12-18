import type { Ruta } from '../types/rutas';
import { obraTieneCodigo, obraTieneEnlace, tieneUbicacion } from './ruta';

export interface ResumenRutas {
  totalRutas: number;
  visibles: number;
  conUbicacion: number;
  longitudKm: number;
  obras: number;
  obrasConCodigo: number;
  obrasConEnlace: number;
}

/** Cifras del resumen superior, calculadas sobre las rutas visibles. */
export function calcularResumen(visibles: Ruta[], totalRutas: number): ResumenRutas {
  const resumen: ResumenRutas = {
    totalRutas,
    visibles: visibles.length,
    conUbicacion: 0,
    longitudKm: 0,
    obras: 0,
    obrasConCodigo: 0,
    obrasConEnlace: 0,
  };
  for (const ruta of visibles) {
    if (tieneUbicacion(ruta)) resumen.conUbicacion += 1;
    resumen.longitudKm += ruta.longitud_km ?? 0;
    resumen.obras += ruta.obras.length;
    resumen.obrasConCodigo += ruta.obras.filter(obraTieneCodigo).length;
    resumen.obrasConEnlace += ruta.obras.filter(obraTieneEnlace).length;
  }
  return resumen;
}
