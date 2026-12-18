import { Map as IconoMapa, X } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { crearFichaRuta } from '../lib/fichaRuta';
import { tieneUbicacion } from '../lib/ruta';
import { trazadoInicial } from '../lib/trazarRuta';
import { useVistaStore } from '../store/vistaStore';
import type { Ruta, Trazado } from '../types/rutas';

interface Props {
  rutas: Ruta[];
  trazados: Record<string, Trazado>;
}

/**
 * Ficha de la ruta seleccionada en la lista. Reutiliza el mismo constructor DOM que la
 * ventana del mapa, de modo que la página puede usarse por completo sin el mapa.
 */
export function DetalleRuta({ rutas, trazados }: Props) {
  const seleccion = useVistaStore((s) => s.seleccion);
  const seleccionar = useVistaStore((s) => s.seleccionar);
  const cerrarSeleccion = useVistaStore((s) => s.cerrarSeleccion);
  const fijarVistaMovil = useVistaStore((s) => s.fijarVistaMovil);
  const contenedor = useRef<HTMLDivElement>(null);

  const ruta = seleccion ? rutas.find((r) => r.id === seleccion.id) : undefined;
  const inicial = useMemo(() => (ruta ? trazadoInicial(ruta) : null), [ruta]);
  const trazado = ruta ? (trazados[ruta.id] ?? null) : null;

  useEffect(() => {
    if (!contenedor.current || !ruta) return;
    contenedor.current.replaceChildren(crearFichaRuta(ruta, trazado ?? inicial));
  }, [ruta, inicial, trazado]);

  return (
    <aside
      aria-label="Ficha de la ruta"
      className="max-h-[50%] shrink-0 overflow-y-auto border-t border-borde bg-superficie lg:max-h-none lg:w-96 lg:border-l lg:border-t-0"
    >
      {ruta ? (
        <div className="px-4 py-3">
          <div className="mb-2 flex gap-2">
            {tieneUbicacion(ruta) && (
              <button
                type="button"
                className="boton"
                onClick={() => {
                  fijarVistaMovil('mapa');
                  seleccionar(ruta.id, true);
                }}
              >
                <IconoMapa size={16} aria-hidden="true" />
                Ver en el mapa
              </button>
            )}
            <button
              type="button"
              className="boton ml-auto px-2"
              onClick={cerrarSeleccion}
              aria-label="Cerrar ficha"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <div ref={contenedor} />
        </div>
      ) : (
        <p className="px-4 py-3 text-sm text-tinta-suave">
          Seleccione un tramo de la lista para ver su ficha con las obras y contratos.
        </p>
      )}
    </aside>
  );
}
