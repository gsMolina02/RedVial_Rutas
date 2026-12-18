import { useEffect, useState } from 'react';
import { cargarRedReferencia } from '../lib/cargarRedReferencia';
import type { RedReferencia } from '../types/redReferencia';

/** Carga una sola vez la red vial de referencia; null mientras carga o si no está disponible. */
export function useRedReferencia(
  url = `${import.meta.env.BASE_URL}red-vial-osm.json`,
): RedReferencia | null {
  const [red, setRed] = useState<RedReferencia | null>(null);
  useEffect(() => {
    let activo = true;
    void cargarRedReferencia(url).then((resultado) => {
      if (activo && resultado.ok) setRed(resultado.red);
    });
    return () => {
      activo = false;
    };
  }, [url]);
  return red;
}
