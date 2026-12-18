import { useEffect, useState } from 'react';
import { cargarDatos } from '../lib/cargarDatos';
import type { DatosRutas } from '../types/rutas';

export type EstadoCarga =
  | { tipo: 'cargando' }
  | { tipo: 'error'; errores: string[] }
  | { tipo: 'listo'; datos: DatosRutas };

/** Carga rutas.json desde /public una sola vez. */
export function useDatos(url = `${import.meta.env.BASE_URL}rutas.json`): EstadoCarga {
  const [estado, setEstado] = useState<EstadoCarga>({ tipo: 'cargando' });
  useEffect(() => {
    let activo = true;
    void cargarDatos(url).then((resultado) => {
      if (!activo) return;
      setEstado(
        resultado.ok
          ? { tipo: 'listo', datos: resultado.datos }
          : { tipo: 'error', errores: resultado.errores },
      );
    });
    return () => {
      activo = false;
    };
  }, [url]);
  return estado;
}
