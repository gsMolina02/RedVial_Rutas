import { CircleHelp, FileSpreadsheet, SlidersHorizontal } from 'lucide-react';
import { describirFiltrosActivos } from '../lib/filtrosActivos';
import { useFiltrosStore } from '../store/filtrosStore';
import { useVistaStore } from '../store/vistaStore';
import { LogoVisor } from './LogoVisor';

export const ID_BOTON_FILTROS = 'boton-filtros';

interface Props {
  mostrarBotonFiltros: boolean;
}

/** Barra superior delgada con el título y, en móvil, el botón que abre los filtros. */
export function BarraSuperior({ mostrarBotonFiltros }: Props) {
  const abrirPanelFiltros = useVistaStore((s) => s.abrirPanelFiltros);
  const panelAbierto = useVistaStore((s) => s.panelFiltrosAbierto);
  const mostrarAyuda = useVistaStore((s) => s.mostrarAyuda);
  const abrirCatalogo = useVistaStore((s) => s.abrirCatalogo);
  const cantidadFiltros = useFiltrosStore((s) => describirFiltrosActivos(s.filtros).length);
  return (
    <header className="flex h-12 shrink-0 items-center gap-3 border-b border-borde bg-superficie px-4">
      <LogoVisor />
      <div className="min-w-0">
        <h1 className="truncate text-md font-semibold">Red vial estatal: rutas y obras</h1>
      </div>
      <p className="hidden truncate text-sm text-tinta-tenue md:block">
        Herramienta de visualización no oficial
      </p>
      {mostrarBotonFiltros && (
        <div className="ml-auto flex items-center gap-2">
          <button type="button" className="boton" onClick={abrirCatalogo}>
            <FileSpreadsheet size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Catálogo de obras</span>
            <span className="sr-only sm:hidden">Catálogo de obras</span>
          </button>
          <button type="button" className="boton" onClick={mostrarAyuda}>
            <CircleHelp size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Ayuda</span>
            <span className="sr-only sm:hidden">Ayuda</span>
          </button>
          <button
            id={ID_BOTON_FILTROS}
            type="button"
            className="boton lg:hidden"
            aria-controls="panel-filtros"
            aria-expanded={panelAbierto}
            onClick={abrirPanelFiltros}
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
            Filtros
            {cantidadFiltros > 0 && (
              <span className="rounded-full bg-acento px-1.5 text-xs font-semibold text-white">
                {cantidadFiltros}
              </span>
            )}
          </button>
        </div>
      )}
    </header>
  );
}
