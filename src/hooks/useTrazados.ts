import { useEffect, useMemo, useState } from 'react';
import { crearAlmacenLocal } from '../lib/cacheTrazados';
import { ColaOSRM } from '../lib/colaOSRM';
import { tieneUbicacion } from '../lib/ruta';
import { OSRM_URL_PUBLICA, crearTrazador } from '../lib/trazarRuta';
import type { Ruta, Trazado } from '../types/rutas';

/** Un único trazador por página: comparte la cola (1 petición por segundo) y la caché. */
const trazarRuta = crearTrazador({
  cola: new ColaOSRM(1000),
  almacen: crearAlmacenLocal(),
  pedir: (url, opciones) => fetch(url, opciones),
  urlBase: OSRM_URL_PUBLICA,
  tiempoMaximoMs: 15000,
  maxFallosSeguidos: 3,
  estaEnLinea: () => navigator.onLine,
});

export interface ProgresoTrazado {
  total: number;
  completados: number;
  aproximados: number;
}

/** Pide el trazado por calles de cada ruta con ubicación e informa el progreso. */
export function useTrazados(rutas: Ruta[]): {
  trazados: Record<string, Trazado>;
  progreso: ProgresoTrazado;
} {
  const [trazados, setTrazados] = useState<Record<string, Trazado>>({});

  useEffect(() => {
    let activo = true;
    for (const ruta of rutas) {
      void trazarRuta(ruta)?.then((trazado) => {
        if (activo) setTrazados((previo) => ({ ...previo, [ruta.id]: trazado }));
      });
    }
    return () => {
      activo = false;
    };
  }, [rutas]);

  const progreso = useMemo(() => {
    const resultado: ProgresoTrazado = { total: 0, completados: 0, aproximados: 0 };
    for (const ruta of rutas) {
      if (!tieneUbicacion(ruta)) continue;
      resultado.total += 1;
      const trazado = trazados[ruta.id];
      if (trazado) resultado.completados += 1;
      if (trazado?.fuente === 'aproximado') resultado.aproximados += 1;
    }
    return resultado;
  }, [rutas, trazados]);

  return { trazados, progreso };
}
