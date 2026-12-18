/** Mapas base disponibles. Cada uno puede combinar varias capas de teselas. */

export const IDS_MAPA_BASE = ['calles', 'satelite'] as const;
export type IdMapaBase = (typeof IDS_MAPA_BASE)[number];

interface CapaTeselas {
  url: string;
  atribucion: string;
  maxNativeZoom: number;
}

export interface MapaBase {
  id: IdMapaBase;
  nombre: string;
  capas: CapaTeselas[];
}

const ENLACE = (url: string, texto: string) =>
  `<a href="${url}" target="_blank" rel="noopener noreferrer">${texto}</a>`;

export const MAPAS_BASE: Record<IdMapaBase, MapaBase> = {
  calles: {
    id: 'calles',
    nombre: 'Calles',
    capas: [
      {
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        atribucion: ENLACE(
          'https://www.openstreetmap.org/copyright',
          '&copy; OpenStreetMap contributors',
        ),
        maxNativeZoom: 19,
      },
    ],
  },
  satelite: {
    id: 'satelite',
    nombre: 'Satélite',
    capas: [
      // Imágenes satelitales de Esri World Imagery.
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        atribucion: `Imágenes: ${ENLACE('https://www.esri.com', 'Esri')}, Maxar, Earthstar Geographics y la comunidad de usuarios de GIS`,
        maxNativeZoom: 18,
      },
      // Nombres de lugares y límites encima de la imagen, para orientarse.
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        atribucion: '',
        maxNativeZoom: 18,
      },
    ],
  },
};

export function esIdMapaBase(valor: string | null): valor is IdMapaBase {
  return IDS_MAPA_BASE.some((id) => id === valor);
}
