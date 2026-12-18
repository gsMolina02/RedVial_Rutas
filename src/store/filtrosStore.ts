import { create } from 'zustand';
import { FILTROS_INICIALES, type Filtros } from '../types/filtros';
import { filtrosAQueryString, leerFiltrosDeUrl } from '../lib/urlFiltros';

interface EstadoFiltros {
  filtros: Filtros;
  actualizar: <K extends keyof Filtros>(clave: K, valor: Filtros[K]) => void;
  alternarProvincia: (provincia: string) => void;
  reemplazar: (filtros: Filtros) => void;
  limpiar: () => void;
}

/** Estado de los filtros. El valor inicial se lee de la query string para poder compartir vistas. */
export const useFiltrosStore = create<EstadoFiltros>()((set) => ({
  filtros: leerFiltrosDeUrl(window.location.search),
  actualizar: (clave, valor) =>
    set((estado) => ({ filtros: { ...estado.filtros, [clave]: valor } })),
  alternarProvincia: (provincia) =>
    set(({ filtros }) => ({
      filtros: {
        ...filtros,
        provincias: filtros.provincias.includes(provincia)
          ? filtros.provincias.filter((p) => p !== provincia)
          : [...filtros.provincias, provincia],
      },
    })),
  reemplazar: (filtros) => set({ filtros }),
  limpiar: () => set({ filtros: FILTROS_INICIALES }),
}));

/** Refleja cada cambio de filtros en la URL sin crear entradas nuevas en el historial. */
export function sincronizarFiltrosConUrl(): () => void {
  return useFiltrosStore.subscribe((estado, previo) => {
    if (estado.filtros === previo.filtros) return;
    const consulta = filtrosAQueryString(estado.filtros);
    const { pathname, hash } = window.location;
    window.history.replaceState(
      window.history.state,
      '',
      `${pathname}${consulta ? `?${consulta}` : ''}${hash}`,
    );
  });
}
