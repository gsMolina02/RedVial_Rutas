import type { RedReferencia } from '../types/redReferencia';
import type { Ruta, TipoObra } from '../types/rutas';
import { TIPOS_OBRA } from '../types/rutas';
import { normalizarTexto } from './aplicarFiltros';

/** Datos de una vía elegida en el filtro "Código de vía", para mostrarlos en su ficha. */
export interface ResumenVia {
  codigo: string;
  /** Nombres de OpenStreetMap, o los nombres de los tramos cargados si la vía no está en la red. */
  nombres: string[];
  longitudOsmKm: number | null;
  tramos: number;
  /** Suma de longitud_km de los tramos cargados con este código; null si ninguno la tiene. */
  longitudOficialKm: number | null;
  obras: number;
  anios: number[];
  tipos: TipoObra[];
}

/** Reúne lo que se sabe de una vía: nombre y longitud de OSM, y tramos y obras de rutas.json. */
export function resumirVia(codigo: string, rutas: Ruta[], red: RedReferencia | null): ResumenVia {
  const buscado = normalizarTexto(codigo);
  const tramos = rutas.filter((ruta) => normalizarTexto(ruta.codigo_via ?? '') === buscado);
  const via = red?.vias.find((v) => normalizarTexto(v.codigo) === buscado) ?? null;
  const obras = tramos.flatMap((ruta) => ruta.obras);
  const longitudes = tramos.flatMap((ruta) =>
    ruta.longitud_km === null ? [] : [ruta.longitud_km],
  );
  const tipos = new Set(obras.flatMap((obra) => (obra.tipo === null ? [] : [obra.tipo])));

  return {
    codigo,
    nombres: via?.nombres.length
      ? via.nombres
      : tramos.flatMap((ruta) => (ruta.nombre ? [ruta.nombre] : [])).slice(0, 3),
    longitudOsmKm: via?.longitudKm ?? null,
    tramos: tramos.length,
    longitudOficialKm: longitudes.length > 0 ? longitudes.reduce((a, b) => a + b, 0) : null,
    obras: obras.length,
    anios: [...new Set(obras.flatMap((obra) => (obra.anio === null ? [] : [obra.anio])))].sort(
      (a, b) => a - b,
    ),
    tipos: TIPOS_OBRA.filter((tipo) => tipos.has(tipo)),
  };
}
