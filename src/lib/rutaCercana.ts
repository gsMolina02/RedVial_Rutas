import type { Coordenada, Ruta, Trazado } from '../types/rutas';
import { distanciaAPolilinea, type PuntoMasProximo } from './haversine';
import { lineasDeRuta } from './ruta';

export interface ResultadoCercania extends PuntoMasProximo {
  rutaId: string;
}

/**
 * Ruta más cercana a la posición, medida en línea recta (haversine) hasta el punto
 * más próximo de su trazado actual. Se calcula solo en el navegador.
 */
export function buscarRutaCercana(
  posicion: Coordenada,
  rutas: Ruta[],
  trazados: Record<string, Trazado>,
): ResultadoCercania | null {
  let mejor: ResultadoCercania | null = null;
  for (const ruta of rutas) {
    const lineas = trazados[ruta.id]?.lineas ?? lineasDeRuta(ruta) ?? [];
    for (const linea of lineas) {
      const proximo = distanciaAPolilinea(posicion, linea);
      if (proximo && (mejor === null || proximo.distanciaKm < mejor.distanciaKm)) {
        mejor = { rutaId: ruta.id, ...proximo };
      }
    }
  }
  return mejor;
}
