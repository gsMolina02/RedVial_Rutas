import { X } from 'lucide-react';
import { describirFiltrosActivos } from '../lib/filtrosActivos';
import { useFiltrosStore } from '../store/filtrosStore';

/** Etiquetas con los filtros aplicados; cada una se quita con un clic. */
export function FiltrosActivos() {
  const filtros = useFiltrosStore((s) => s.filtros);
  const reemplazar = useFiltrosStore((s) => s.reemplazar);
  const limpiar = useFiltrosStore((s) => s.limpiar);
  const activos = describirFiltrosActivos(filtros);
  if (activos.length === 0) return null;

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-borde bg-superficie px-4 py-2">
      <span className="text-sm text-tinta-suave">Filtrando por:</span>
      <ul className="contents">
        {activos.map((activo) => (
          <li key={activo.clave}>
            <button
              type="button"
              onClick={() => reemplazar(activo.quitar(filtros))}
              className="inline-flex h-7 items-center gap-1 rounded-full border border-acento bg-acento-claro pl-3 pr-2 text-sm text-acento-oscuro hover:bg-white"
              aria-label={`Quitar filtro: ${activo.texto}`}
            >
              {activo.texto}
              <X size={14} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={limpiar}
        className="text-sm font-medium text-acento underline underline-offset-2"
      >
        Quitar todos
      </button>
    </div>
  );
}
