import { IDS_MAPA_BASE, MAPAS_BASE } from '../../lib/mapasBase';
import { useVistaStore } from '../../store/vistaStore';

/** Alterna entre el mapa de calles y la vista satelital, y muestra u oculta la red vial estatal. */
export function SelectorMapaBase({ hayRed }: { hayRed: boolean }) {
  const mapaBase = useVistaStore((s) => s.mapaBase);
  const fijarMapaBase = useVistaStore((s) => s.fijarMapaBase);
  const mostrarRed = useVistaStore((s) => s.mostrarRed);
  const fijarMostrarRed = useVistaStore((s) => s.fijarMostrarRed);
  return (
    <div className="flex flex-col items-end gap-2">
      <div role="group" aria-label="Tipo de mapa" className="flex">
        {IDS_MAPA_BASE.map((id, indice) => (
          <button
            key={id}
            type="button"
            aria-pressed={mapaBase === id}
            onClick={() => fijarMapaBase(id)}
            className={`h-9 border px-3 text-sm font-medium transition-colors ${indice > 0 ? '-ml-px' : ''} ${
              indice === 0 ? 'rounded-l' : 'rounded-r'
            } ${
              mapaBase === id
                ? 'relative border-acento bg-acento text-white'
                : 'border-borde-fuerte bg-superficie text-tinta hover:bg-hundido'
            }`}
          >
            {MAPAS_BASE[id].nombre}
          </button>
        ))}
      </div>
      {hayRed && (
        <label className="flex h-9 cursor-pointer items-center gap-2 rounded border border-borde-fuerte bg-superficie px-3 text-sm">
          <input
            type="checkbox"
            className="h-4 w-4 accent-acento"
            checked={mostrarRed}
            onChange={(e) => fijarMostrarRed(e.target.checked)}
          />
          Red vial estatal completa
        </label>
      )}
    </div>
  );
}
