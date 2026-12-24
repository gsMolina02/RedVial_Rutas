import { normalizarTexto } from './texto';

/**
 * Zonas administrativas de planificación del Ecuador (Decreto Ejecutivo 357 de 2010), las mismas
 * que organizan las subsecretarías zonales del MTOP/MIT.
 *
 * Las zonas 8 (Guayaquil, Durán y Samborondón) y 9 (Distrito Metropolitano de Quito) son cantones,
 * pero los tramos se agrupan por provincia: por eso Guayas aparece en las zonas 5 y 8, y Pichincha
 * en las zonas 2 y 9.
 */
export interface Zona {
  id: string;
  nombre: string;
  provincias: string[];
  nota?: string;
}

export const ZONAS: Zona[] = [
  { id: '1', nombre: 'Zona 1', provincias: ['CARCHI', 'ESMERALDAS', 'IMBABURA', 'SUCUMBÍOS'] },
  {
    id: '2',
    nombre: 'Zona 2',
    provincias: ['NAPO', 'ORELLANA', 'PICHINCHA'],
    nota: 'Pichincha sin el Distrito Metropolitano de Quito',
  },
  { id: '3', nombre: 'Zona 3', provincias: ['CHIMBORAZO', 'COTOPAXI', 'PASTAZA', 'TUNGURAHUA'] },
  { id: '4', nombre: 'Zona 4', provincias: ['MANABÍ', 'SANTO DOMINGO DE LOS TSÁCHILAS'] },
  {
    id: '5',
    nombre: 'Zona 5',
    provincias: ['BOLÍVAR', 'GALÁPAGOS', 'GUAYAS', 'LOS RÍOS', 'SANTA ELENA'],
    nota: 'Guayas sin Guayaquil, Durán ni Samborondón',
  },
  { id: '6', nombre: 'Zona 6', provincias: ['AZUAY', 'CAÑAR', 'MORONA SANTIAGO'] },
  { id: '7', nombre: 'Zona 7', provincias: ['EL ORO', 'LOJA', 'ZAMORA CHINCHIPE'] },
  {
    id: '8',
    nombre: 'Zona 8',
    provincias: ['GUAYAS'],
    nota: 'Guayaquil, Durán y Samborondón (provincia del Guayas)',
  },
  {
    id: '9',
    nombre: 'Zona 9',
    provincias: ['PICHINCHA'],
    nota: 'Distrito Metropolitano de Quito (provincia de Pichincha)',
  },
];

export function zonaPorId(id: string): Zona | undefined {
  return ZONAS.find((zona) => zona.id === id);
}

/** true si la provincia pertenece a la zona (sin distinguir tildes ni mayúsculas). */
export function provinciaEnZona(provincia: string | null, idZona: string): boolean {
  const zona = zonaPorId(idZona);
  if (!zona || provincia === null) return false;
  const buscada = normalizarTexto(provincia);
  return zona.provincias.some((p) => normalizarTexto(p) === buscada);
}

/**
 * Id de zona a partir de un texto del catálogo como "Zona 3", "ZONAL 3", "3" o "Z3".
 * Devuelve null si no se reconoce.
 */
export function leerZona(texto: string | null): string | null {
  if (texto === null) return null;
  const coincidencia = /^(?:z|zona|zonal)?\s*-?\s*([1-9])$/i.exec(texto.trim());
  return coincidencia?.[1] ?? null;
}
