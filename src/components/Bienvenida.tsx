import { X } from 'lucide-react';
import { useVistaStore } from '../store/vistaStore';

const PASOS = [
  [
    'Filtre',
    'Elija un código de vía, busque por nombre de obra o elija una zona administrativa. Las listas se ajustan entre sí y en "Más filtros" puede afinar por provincia, año o tipo de obra.',
  ],
  [
    'Explore',
    'Haga clic en una ruta del mapa o de la lista para ver sus obras, montos y enlaces de respaldo.',
  ],
  ['Ubíquese', 'Con "Ruta más cercana" el mapa le muestra la ruta más próxima a usted.'],
] as const;

/** Guía breve para quien entra por primera vez. Se puede volver a abrir con el botón "Ayuda". */
export function Bienvenida() {
  const visible = useVistaStore((s) => s.ayudaVisible);
  const ocultar = useVistaStore((s) => s.ocultarAyuda);
  if (!visible) return null;

  return (
    <section
      aria-labelledby="titulo-bienvenida"
      className="relative shrink-0 border-b border-borde bg-acento-claro px-4 py-3"
    >
      <h2 id="titulo-bienvenida" className="pr-10 font-semibold text-acento-oscuro">
        Cómo usar este visor
      </h2>
      <ol className="mt-2 grid gap-x-6 gap-y-2 sm:grid-cols-3">
        {PASOS.map(([titulo, texto], indice) => (
          <li key={titulo} className="flex gap-2 text-sm">
            <span
              aria-hidden="true"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-acento text-xs font-semibold text-white"
            >
              {indice + 1}
            </span>
            <span>
              <strong className="font-semibold">{titulo}.</strong> {texto}
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-3">
        <button type="button" className="boton-primario" onClick={ocultar}>
          Entendido
        </button>
      </div>
      <button
        type="button"
        onClick={ocultar}
        aria-label="Cerrar guía"
        className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded text-acento-oscuro hover:bg-white"
      >
        <X size={18} aria-hidden="true" />
      </button>
    </section>
  );
}
