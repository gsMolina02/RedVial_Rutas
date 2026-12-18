import type { Coordenada } from '../types/rutas';
import { ColaOSRM } from './colaOSRM';
import { OSRM_URL_PUBLICA, construirUrlOsrm, interpretarRespuestaOsrm } from './trazarRuta';

/** Camino por carretera desde la ubicación del usuario hasta la ruta más cercana. */
export interface CaminoHastaRuta {
  linea: Coordenada[];
  distanciaKm: number;
  /** Tiempo estimado por OSRM en minutos; null si no lo informa. */
  duracionMin: number | null;
}

export type Pedir = (url: string, opciones: { signal: AbortSignal }) => Promise<Response>;

/** Extrae camino, distancia y duración de la respuesta de OSRM; null si no es válida. */
export function interpretarCamino(json: unknown): CaminoHastaRuta | null {
  const geometria = interpretarRespuestaOsrm(json);
  if (!geometria) return null;
  const ruta = (json as { routes: Array<{ duration?: unknown }> }).routes[0];
  const duracion = typeof ruta?.duration === 'number' ? ruta.duration / 60 : null;
  return {
    linea: geometria.coordenadas,
    distanciaKm: geometria.distanciaKm,
    duracionMin: duracion,
  };
}

/** Comparte el límite de 1 petición por segundo con un uso explícito y puntual. */
const cola = new ColaOSRM(1000);

/**
 * Pide a OSRM el camino en auto entre origen y destino. Solo se llama cuando el usuario
 * lo confirma, porque envía su ubicación al servidor público de OSRM.
 */
export async function pedirCamino(
  origen: Coordenada,
  destino: Coordenada,
  pedir: Pedir = (url, opciones) => fetch(url, opciones),
  urlBase = OSRM_URL_PUBLICA,
  tiempoMaximoMs = 15000,
): Promise<CaminoHastaRuta> {
  return cola.encolar(async () => {
    const control = new AbortController();
    const temporizador = setTimeout(() => control.abort(), tiempoMaximoMs);
    try {
      const respuesta = await pedir(construirUrlOsrm(urlBase, [origen, destino]), {
        signal: control.signal,
      });
      if (!respuesta.ok) throw new Error(`OSRM respondió ${respuesta.status}`);
      const camino = interpretarCamino(await respuesta.json());
      if (!camino) throw new Error('OSRM no encontró un camino por carretera');
      return camino;
    } finally {
      clearTimeout(temporizador);
    }
  });
}
