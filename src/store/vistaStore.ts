import { create } from 'zustand';
import { esIdMapaBase, type IdMapaBase } from '../lib/mapasBase';
import { guardarPreferencia, leerPreferencia } from '../lib/preferencias';
import type { CaminoHastaRuta } from '../lib/comoLlegar';
import type { ResultadoCercania } from '../lib/rutaCercana';
import type { Coordenada } from '../types/rutas';

export interface Seleccion {
  id: string;
  /** Si es true, el mapa se ajusta a la ruta y abre su ventana. */
  enfocarMapa: boolean;
}

export interface RutaCercana extends ResultadoCercania {
  posicion: Coordenada;
}

type VistaMovil = 'mapa' | 'lista';

interface EstadoVista {
  seleccion: Seleccion | null;
  cercana: RutaCercana | null;
  /** Camino por carretera hasta la ruta cercana, solo si el usuario lo pidió. */
  camino: CaminoHastaRuta | null;
  vistaMovil: VistaMovil;
  panelFiltrosAbierto: boolean;
  mapaBase: IdMapaBase;
  ayudaVisible: boolean;
  mostrarRed: boolean;
  catalogoAbierto: boolean;
  abrirCatalogo: () => void;
  cerrarCatalogo: () => void;
  seleccionar: (id: string, enfocarMapa: boolean) => void;
  cerrarSeleccion: () => void;
  fijarCercana: (cercana: RutaCercana | null) => void;
  fijarCamino: (camino: CaminoHastaRuta | null) => void;
  fijarVistaMovil: (vista: VistaMovil) => void;
  abrirPanelFiltros: () => void;
  cerrarPanelFiltros: () => void;
  fijarMapaBase: (mapaBase: IdMapaBase) => void;
  fijarMostrarRed: (mostrar: boolean) => void;
  mostrarAyuda: () => void;
  ocultarAyuda: () => void;
}

const mapaBaseGuardado = leerPreferencia('mapa-base');

/** Estado de la interfaz que comparten el mapa, la tabla y los paneles. */
export const useVistaStore = create<EstadoVista>()((set) => ({
  seleccion: null,
  cercana: null,
  camino: null,
  vistaMovil: 'mapa',
  panelFiltrosAbierto: false,
  mapaBase: esIdMapaBase(mapaBaseGuardado) ? mapaBaseGuardado : 'calles',
  // La guía se muestra hasta que el usuario la cierra por primera vez.
  ayudaVisible: leerPreferencia('guia-vista') !== 'si',
  mostrarRed: leerPreferencia('mostrar-red') !== 'no',
  catalogoAbierto: false,
  abrirCatalogo: () => set({ catalogoAbierto: true }),
  cerrarCatalogo: () => set({ catalogoAbierto: false }),
  // Se crea un objeto nuevo en cada llamada para que el mapa reaccione aunque se repita la ruta.
  seleccionar: (id, enfocarMapa) => set({ seleccion: { id, enfocarMapa } }),
  cerrarSeleccion: () => set({ seleccion: null }),
  fijarCercana: (cercana) => set({ cercana, camino: null }),
  fijarCamino: (camino) => set({ camino }),
  fijarVistaMovil: (vistaMovil) => set({ vistaMovil }),
  abrirPanelFiltros: () => set({ panelFiltrosAbierto: true }),
  cerrarPanelFiltros: () => set({ panelFiltrosAbierto: false }),
  fijarMapaBase: (mapaBase) => {
    guardarPreferencia('mapa-base', mapaBase);
    set({ mapaBase });
  },
  fijarMostrarRed: (mostrarRed) => {
    guardarPreferencia('mostrar-red', mostrarRed ? 'si' : 'no');
    set({ mostrarRed });
  },
  mostrarAyuda: () => set({ ayudaVisible: true }),
  ocultarAyuda: () => {
    guardarPreferencia('guia-vista', 'si');
    set({ ayudaVisible: false });
  },
}));
