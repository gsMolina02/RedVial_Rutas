import { useVistaStore } from '../store/vistaStore';

const VISTAS = [
  ['mapa', 'Mapa'],
  ['lista', 'Lista'],
] as const;

/** En móvil alterna entre el mapa y la lista; en escritorio ambos están siempre visibles. */
export function SelectorVistaMovil() {
  const vista = useVistaStore((s) => s.vistaMovil);
  const fijarVista = useVistaStore((s) => s.fijarVistaMovil);
  return (
    <div
      role="group"
      aria-label="Vista"
      className="flex shrink-0 border-b border-borde bg-superficie p-2 lg:hidden"
    >
      {VISTAS.map(([clave, texto], indice) => (
        <button
          key={clave}
          type="button"
          aria-pressed={vista === clave}
          onClick={() => fijarVista(clave)}
          className={`flex-1 border px-3 py-1 text-sm ${indice > 0 ? '-ml-px' : ''} ${
            vista === clave
              ? 'border-acento bg-acento text-white'
              : 'border-borde-fuerte bg-superficie text-tinta-suave'
          }`}
        >
          {texto}
        </button>
      ))}
    </div>
  );
}
