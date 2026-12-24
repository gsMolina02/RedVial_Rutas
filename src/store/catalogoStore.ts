import { create } from 'zustand';
import {
  borrarCatalogoLocal,
  cargarCatalogoPublicado,
  guardarCatalogoLocal,
  leerCatalogoLocal,
  leerExcel,
  type ArchivoCatalogo,
} from '../lib/archivoCatalogo';

interface EstadoCatalogo {
  /** Catálogo publicado con la página (public/catalogo-obras.json). */
  publicado: ArchivoCatalogo | null;
  /** Catálogo importado en este navegador; reemplaza al publicado mientras exista. */
  local: ArchivoCatalogo | null;
  importando: boolean;
  error: string | null;
  /** El catálogo importado no cupo en el almacenamiento del navegador. */
  noGuardado: boolean;
  cargarPublicado: (url: string) => Promise<void>;
  importar: (archivo: File) => Promise<void>;
  quitarLocal: () => void;
}

export const useCatalogoStore = create<EstadoCatalogo>()((set) => ({
  publicado: null,
  local: leerCatalogoLocal(),
  importando: false,
  error: null,
  noGuardado: false,
  cargarPublicado: async (url) => {
    set({ publicado: await cargarCatalogoPublicado(url) });
  },
  importar: async (archivo) => {
    set({ importando: true, error: null });
    try {
      const catalogo = await leerExcel(archivo);
      const guardado = guardarCatalogoLocal(catalogo);
      set({ local: catalogo, importando: false, noGuardado: !guardado });
    } catch (error) {
      set({
        importando: false,
        error: error instanceof Error ? error.message : 'No se pudo importar el archivo.',
      });
    }
  },
  quitarLocal: () => {
    borrarCatalogoLocal();
    set({ local: null, error: null, noGuardado: false });
  },
}));

/** Catálogo en uso: el importado en este navegador o, si no hay, el publicado. */
export function catalogoEnUso(estado: Pick<EstadoCatalogo, 'publicado' | 'local'>): {
  catalogo: ArchivoCatalogo | null;
  origen: 'local' | 'publicado' | null;
} {
  if (estado.local) return { catalogo: estado.local, origen: 'local' };
  if (estado.publicado) return { catalogo: estado.publicado, origen: 'publicado' };
  return { catalogo: null, origen: null };
}
